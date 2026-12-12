// Node-only verification for the Safari terrain model (no browser, no three.js).
// Usage: node scripts/verify-safari-terrain.mjs
// Checks: height sanity, deterministic layout, flood-fill reachability of every
// feeder / encounter patch / bike enclave / mesa top, and one-way ledge rules.

import {
  ACRO_RAILS,
  ENCOUNTER_PATCHES,
  FEEDER_SPOTS,
  LEDGES,
  MACH_SLOPES,
  MESAS,
  SPAWN,
  WORLD_HALF,
  buildColliderIndex,
  evaluateMove,
  generateWorldLayout,
  getTerrainHeight,
  getWalkHeight,
  setActiveBiome,
  MAGMA_POOLS
} from "../public/safari/safari-terrain.js";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";

// No argument: run the full gate once per weekly biome in separate processes.
const BIOME_ARG = process.argv[2];
if (!BIOME_ARG) {
  let bad = 0;
  for (const b of ["savanna", "wetlands", "crater", "lagoon", "ruins"]) {
    try {
      process.stdout.write(execFileSync(process.execPath, [fileURLToPath(import.meta.url), b], { encoding: "utf8" }));
    } catch (e) {
      bad += 1;
      process.stdout.write(String(e.stdout || e.message));
    }
  }
  console.log(bad ? `SAFARI_TERRAIN_ALL_FAILED biomes=${bad}` : "SAFARI_TERRAIN_ALL_OK biomes=5");
  process.exit(bad ? 1 : 0);
}
setActiveBiome(BIOME_ARG);

const failures = [];
const fail = (msg) => failures.push(msg);
if (BIOME_ARG === "crater" && MAGMA_POOLS.length < 5) fail(`Crater has only ${MAGMA_POOLS.length} magma pools`);

// 1. Determinism
const layoutA = generateWorldLayout();
const layoutB = generateWorldLayout();
if (JSON.stringify(layoutA) !== JSON.stringify(layoutB)) fail("Layout is not deterministic");
const index = buildColliderIndex(layoutA.colliders);

// 2. Height sanity
for (let x = -WORLD_HALF - 6; x <= WORLD_HALF + 6; x += 0.5) {
  for (let z = -WORLD_HALF - 6; z <= WORLD_HALF + 6; z += 0.5) {
    const h = getWalkHeight(x, z);
    if (!Number.isFinite(h)) {
      fail(`Non-finite height at ${x},${z}`);
      break;
    }
  }
}

// 3. Flood fill
const STEP = 0.3;
const N = Math.floor((WORLD_HALF * 2) / STEP) + 1;
const toX = (i) => -WORLD_HALF + i * STEP;
const cellOf = (x, z) => [Math.round((x + WORLD_HALF) / STEP), Math.round((z + WORLD_HALF) / STEP)];
const NEIGH = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];

function canStep(px, pz, nx, nz, footOnly) {
  const r = evaluateMove(px, pz, nx, nz, "foot", index);
  if (r.ok) return true;
  if (footOnly) return false;
  if (r.reason === "rail") return evaluateMove(px, pz, nx, nz, "acro", index).ok;
  if (r.reason === "slope") return evaluateMove(px, pz, nx, nz, "mach", index).ok;
  return false;
}

function flood(startX, startZ, { footOnly = false, stopAt = null } = {}) {
  const seen = new Uint8Array(N * N);
  const [si, sj] = cellOf(startX, startZ);
  const queue = new Int32Array(N * N);
  let head = 0;
  let tail = 0;
  seen[si + sj * N] = 1;
  queue[tail++] = si + sj * N;
  while (head < tail) {
    const id = queue[head++];
    const i = id % N;
    const j = (id - i) / N;
    const px = toX(i);
    const pz = toX(j);
    if (stopAt && Math.hypot(px - stopAt.x, pz - stopAt.z) < stopAt.r) return { seen, found: true };
    for (const [di, dj] of NEIGH) {
      const ni = i + di;
      const nj = j + dj;
      if (ni < 0 || nj < 0 || ni >= N || nj >= N) continue;
      const nid = ni + nj * N;
      if (seen[nid]) continue;
      if (!canStep(px, pz, toX(ni), toX(nj), footOnly)) continue;
      seen[nid] = 1;
      queue[tail++] = nid;
    }
  }
  return { seen, found: false };
}

function reachedNear(seen, x, z, radius) {
  const [ci, cj] = cellOf(x, z);
  const rc = Math.ceil(radius / STEP);
  for (let i = ci - rc; i <= ci + rc; i += 1) {
    for (let j = cj - rc; j <= cj + rc; j += 1) {
      if (i < 0 || j < 0 || i >= N || j >= N) continue;
      if (Math.hypot(toX(i) - x, toX(j) - z) > radius) continue;
      if (seen[i + j * N]) return true;
    }
  }
  return false;
}

if (index.hits(SPAWN.x, SPAWN.z)) fail("Spawn point is inside a collider");

const t0 = Date.now();
const all = flood(SPAWN.x, SPAWN.z).seen;
const foot = flood(SPAWN.x, SPAWN.z, { footOnly: true }).seen;
let reachableCells = 0;
for (let k = 0; k < all.length; k += 1) reachableCells += all[k];

for (const f of FEEDER_SPOTS) {
  if (!reachedNear(foot, f.x, f.z, 2.4)) fail(`Feeder unreachable on foot: ${f.id}`);
}
for (const p of ENCOUNTER_PATCHES) {
  const set = p.enclave ? all : foot;
  if (!reachedNear(set, p.x, p.z, 1.4)) fail(`Encounter patch unreachable (${p.enclave ? "bikes" : "foot"}): ${p.biome} @ ${p.x},${p.z}`);
}
for (const r of ACRO_RAILS) {
  if (!reachedNear(all, r.enclaveCenter.x, r.enclaveCenter.z, 1.4)) fail(`Acro enclave unreachable: ${r.id}`);
}
for (const s of MACH_SLOPES) {
  if (!reachedNear(all, s.enclaveCenter.x, s.enclaveCenter.z, 1.4)) fail(`Mach enclave unreachable: ${s.id}`);
}
for (const m of MESAS) {
  if (!reachedNear(foot, m.x, m.z, 1.6)) fail(`Mesa top unreachable on foot: ${m.id}`);
  const topH = getTerrainHeight(m.x + 0.9, m.z + 0.9);
  if (topH < m.h * 0.6) fail(`Mesa ${m.id} top is not elevated (${topH.toFixed(2)})`);
  // Negative check: walking straight up a cliff face (away from any stairs) must be blocked.
  const sides = [
    { side: "+x", ox: m.hw, oz: 0, dx: -1, dz: 0 },
    { side: "-x", ox: -m.hw, oz: 0, dx: 1, dz: 0 },
    { side: "+z", ox: 0, oz: m.hd, dx: 0, dz: -1 },
    { side: "-z", ox: 0, oz: -m.hd, dx: 0, dz: 1 }
  ].filter((s) => !m.stairs.some((st) => st.tier === 1 && st.side === s.side));
  const s = sides[0];
  let blocked = false;
  let x = m.x + s.ox - s.dx * 1.2;
  let z = m.z + s.oz - s.dz * 1.2;
  for (let k = 0; k < 30; k += 1) {
    const nx = x + s.dx * 0.08;
    const nz = z + s.dz * 0.08;
    if (!evaluateMove(x, z, nx, nz, "foot", null).ok) { blocked = true; break; }
    x = nx;
    z = nz;
  }
  if (!blocked) fail(`Mesa ${m.id} cliff (${s.side}) can be walked straight up`);
}

// 4. Ledges: drop allowed, climb blocked, way back up exists
for (const l of LEDGES) {
  const mx = (l.ax + l.bx) * 0.5;
  const mz = (l.az + l.bz) * 0.5;
  const upX = mx - l.nx * 1.0;
  const upZ = mz - l.nz * 1.0;
  const lowX = mx + l.nx * 0.9;
  const lowZ = mz + l.nz * 0.9;
  const drop = getTerrainHeight(upX, upZ) - getTerrainHeight(lowX, lowZ);
  if (drop < 0.35) fail(`Ledge ${l.id} drop too small (${drop.toFixed(2)})`);

  const climb = evaluateMove(mx + l.nx * 0.35, mz + l.nz * 0.35, mx - l.nx * 0.1, mz - l.nz * 0.1, "foot", index);
  if (climb.ok) fail(`Ledge ${l.id} allows climbing up`);
  const hop = evaluateMove(mx - l.nx * 0.1, mz - l.nz * 0.1, mx + l.nx * 0.12, mz + l.nz * 0.12, "foot", index);
  if (!hop.ok || !hop.ledgeHop) fail(`Ledge ${l.id} does not allow hopping down`);

  if (!reachedNear(all, upX, upZ, 1.0)) fail(`Ledge ${l.id} upper side unreachable from spawn`);
  const back = flood(lowX, lowZ, { stopAt: { x: SPAWN.x, z: SPAWN.z, r: 0.6 } });
  if (!back.found) fail(`Ledge ${l.id} traps the player (no way back up)`);
}

const secs = ((Date.now() - t0) / 1000).toFixed(1);
if (failures.length) {
  console.log(`SAFARI_TERRAIN_FAILED [${BIOME_ARG}] (${failures.length})`);
  for (const f of failures) console.log(" - " + f);
  process.exit(1);
}
console.log(
  `SAFARI_TERRAIN_OK [${BIOME_ARG}] props=${layoutA.props.length} decor=${layoutA.decor.length} colliders=${layoutA.colliders.length} magma=${MAGMA_POOLS.length} reachableCells=${reachableCells} ledges=${LEDGES.length} mesas=${MESAS.length} t=${secs}s`
);
