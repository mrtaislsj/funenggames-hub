// Pure Math Enlarged Tabletop Diorama Maps for DEFEND! (ZERO Three.js, ZERO DOM, ZERO Emojis, ZERO SVG).
// 7 detailed battlefields rotate weekly (Monday 00:00 HKT) and are shared by every class.
// Each map: ~1.8x enlarged 62 x 44 terrain, multi-lane roads + flank routes, bridges, high-ground
// archer cliffs, 16 procedurally placed build pads, and deterministic HD-2D world dressing.

export const MAP_SCALE = 1.82;
export const MAP_HALF_X = 31;
export const MAP_HALF_Z = 22;
export const WATER_LEVEL = -0.22;
export const PADS_PER_MAP = 16;

function smoothstep(e0, e1, x) {
  const t = Math.max(0, Math.min(1, (x - e0) / (e1 - e0)));
  return t * t * (3 - 2 * t);
}

function mulberry32(seed) {
  let a = seed >>> 0;
  return function rand() {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function hash2(ix, iz) {
  let h = Math.imul(ix | 0, 374761393) + Math.imul(iz | 0, 668265263);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

export function valueNoise2(x, z) {
  const ix = Math.floor(x);
  const iz = Math.floor(z);
  const fx = x - ix;
  const fz = z - iz;
  const ux = fx * fx * (3 - 2 * fx);
  const uz = fz * fz * (3 - 2 * fz);
  const a = hash2(ix, iz);
  const b = hash2(ix + 1, iz);
  const c = hash2(ix, iz + 1);
  const d = hash2(ix + 1, iz + 1);
  return a + (b - a) * ux + (c - a) * uz + (a - b - c + d) * ux * uz;
}

export function fbm2(x, z, octaves = 3) {
  let amp = 0.5;
  let freq = 1;
  let sum = 0;
  let norm = 0;
  for (let i = 0; i < octaves; i += 1) {
    sum += valueNoise2(x * freq, z * freq) * amp;
    norm += amp;
    amp *= 0.5;
    freq *= 2.03;
  }
  return sum / norm;
}

function roundedRectSdf(x, z, cx, cz, hw, hd, rr = 1.1) {
  const qx = Math.abs(x - cx) - (hw - rr);
  const qz = Math.abs(z - cz) - (hd - rr);
  return Math.hypot(Math.max(qx, 0), Math.max(qz, 0)) + Math.min(Math.max(qx, qz), 0) - rr;
}

function catmull(p0, p1, p2, p3, t) {
  const t2 = t * t;
  const t3 = t2 * t;
  return 0.5 * (2 * p1 + (-p0 + p2) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t2 + (-p0 + 3 * p1 - 3 * p2 + p3) * t3);
}

function sampleSpline(pts, step = 0.9) {
  const out = [];
  for (let i = 0; i < pts.length - 1; i += 1) {
    const p0 = pts[Math.max(0, i - 1)];
    const p1 = pts[i];
    const p2 = pts[i + 1];
    const p3 = pts[Math.min(pts.length - 1, i + 2)];
    const segLen = Math.hypot(p2[0] - p1[0], p2[1] - p1[1]);
    const n = Math.max(3, Math.ceil(segLen / step));
    for (let k = 0; k < n; k += 1) {
      const t = k / n;
      out.push([catmull(p0[0], p1[0], p2[0], p3[0], t), catmull(p0[1], p1[1], p2[1], p3[1], t)]);
    }
  }
  out.push(pts[pts.length - 1].slice());
  return out;
}

function distToPolyline(x, z, pts) {
  let best = 1e9;
  for (let i = 0; i < pts.length - 1; i += 1) {
    const ax = pts[i][0];
    const az = pts[i][1];
    const bx = pts[i + 1][0];
    const bz = pts[i + 1][1];
    const dx = bx - ax;
    const dz = bz - az;
    const len2 = dx * dx + dz * dz || 1;
    const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / len2));
    const d = Math.hypot(x - (ax + dx * t), z - (az + dz * t));
    if (d < best) best = d;
  }
  return best;
}

/* ------------------------------------------------------------------------- */
/* Base map authoring (compact units, scaled by MAP_SCALE at load)            */
/* ------------------------------------------------------------------------- */

const BASE_MAPS = {
  river_valley: {
    name: "Twin-Bridge River Valley",
    theme: "day_meadow",
    bannerColor: "#38bdf8",
    bannerHex: 0x38bdf8,
    skyHex: 0x9cd8ff,
    fogHex: 0xbfe7ff,
    fogDensity: 0.0085,
    sunColor: 0xfff4cf,
    hemiSky: 0xdbeafe,
    hemiGround: 0x2e6437,
    isNight: false,
    hasWater: true,
    citadel: { x: 12.2, z: 0 },
    spawnGates: [{ x: -14.2, z: -4.2 }, { x: -14.2, z: 4.2 }],
    laneControls: [
      [[-14.2, -4.2], [-9.5, -4.2], [-4.5, -4.2], [0, -4.2], [4.5, -4.0], [8.5, -1.8], [12.2, 0]],
      [[-14.2, 4.2], [-9.5, 4.2], [-4.5, 4.2], [0, 4.2], [4.5, 4.0], [8.5, 1.8], [12.2, 0]]
    ],
    riverX: 0,
    riverWidth: 2.3,
    bridges: [{ x: 0, z: -4.2, len: 4.4, width: 2.3, style: "stone" }, { x: 0, z: 4.2, len: 4.4, width: 2.3, style: "stone" }],
    plateaus: [
      { x: -6.5, z: -8.6, hw: 3.2, hd: 2.0, h: 1.2 },
      { x: -6.5, z: 8.6, hw: 3.2, hd: 2.0, h: 1.2 },
      { x: 6.2, z: -7.8, hw: 3.0, hd: 2.1, h: 1.3 },
      { x: 6.2, z: 7.8, hw: 3.0, hd: 2.1, h: 1.3 }
    ],
    modifier: { id: "twin_bridges", title: "Twin-Bridge Choke", desc: "Arched stone bridges funnel ground robots while Saucer Drones fly over the river." },
    dressStyle: "meadow"
  },
  ember_pass: {
    name: "Mount Ember Pass",
    theme: "volcanic",
    bannerColor: "#f97316",
    bannerHex: 0xf97316,
    skyHex: 0xfdba74,
    fogHex: 0x7c2d12,
    fogDensity: 0.0105,
    sunColor: 0xffedd5,
    hemiSky: 0xfed7aa,
    hemiGround: 0x3b1d12,
    isNight: false,
    hasWater: false,
    citadel: { x: 12.4, z: 0 },
    spawnGates: [{ x: -14.2, z: 0 }],
    laneControls: [
      [[-14.2, 0], [-10.0, -4.6], [-4.5, -5.8], [0, -5.5], [4.5, -4.8], [8.5, -2.0], [12.2, 0]],
      [[-14.2, 0], [-10.0, 4.6], [-4.5, 5.8], [0, 5.5], [4.5, 4.8], [8.5, 2.0], [12.2, 0]]
    ],
    magmaZones: [{ x: -1.5, z: -1.2, r: 1.6 }, { x: 2.2, z: 1.4, r: 1.4 }, { x: -11.5, z: -8.6, r: 1.4 }],
    plateaus: [
      { x: 0, z: 0, hw: 4.2, hd: 2.2, h: 1.75 },
      { x: 5.5, z: -8.8, hw: 3.0, hd: 1.9, h: 1.4 },
      { x: 5.5, z: 8.8, hw: 3.0, hd: 1.9, h: 1.4 }
    ],
    modifier: { id: "high_ground_range", title: "Ember Vantage (+40% Cliff Range)", desc: "Archers perched on Mount Ember cliffs gain +40% range instead of the usual +25%.", rangeMult: 1.4 },
    dressStyle: "volcanic"
  },
  bamboo_grove: {
    name: "Whispering Bamboo Grove",
    theme: "forest",
    bannerColor: "#22c55e",
    bannerHex: 0x22c55e,
    skyHex: 0xbbf7d0,
    fogHex: 0x99f6e4,
    fogDensity: 0.0095,
    sunColor: 0xfef9c3,
    hemiSky: 0xdcfce7,
    hemiGround: 0x1e4620,
    isNight: false,
    hasWater: true,
    citadel: { x: 12.2, z: 0 },
    spawnGates: [{ x: -14.2, z: 2.5 }],
    laneControls: [
      [[-14.2, 2.5], [-9.5, -4.5], [-4.2, 3.2], [1.0, -4.2], [6.2, 2.8], [12.2, 0]],
      [[-14.2, 2.5], [-11, 9.6], [-4, 9.8], [3, 9.8], [8, 5], [12.2, 0]]
    ],
    pools: [{ x: -9.5, z: 5.0, r: 1.8 }, { x: 1.5, z: 5.2, r: 2.0 }],
    plateaus: [
      { x: -6.8, z: -9.0, hw: 4.0, hd: 1.8, h: 1.05 },
      { x: 4.5, z: -9.0, hw: 3.8, hd: 1.8, h: 1.35 }
    ],
    modifier: { id: "bamboo_scout_slow", title: "Dense Bamboo (-20% Scout Speed)", desc: "Swaying bamboo groves entangle fast Sprocket Scouts, slowing them by 20%.", scoutSpeedMult: 0.8 },
    dressStyle: "bamboo"
  },
  crystal_cavern: {
    name: "Crystal Cavern Terrace",
    theme: "cavern",
    bannerColor: "#2dd4bf",
    bannerHex: 0x2dd4bf,
    skyHex: 0x164e63,
    fogHex: 0x0f172a,
    fogDensity: 0.011,
    sunColor: 0xa5f3fc,
    hemiSky: 0x67e8f9,
    hemiGround: 0x1e293b,
    isNight: true,
    hasWater: true,
    citadel: { x: 12.2, z: 0 },
    spawnGates: [{ x: -14.2, z: -4.8 }, { x: -14.2, z: 4.8 }],
    laneControls: [
      [[-14.2, -4.8], [-8.5, -5.2], [-3.0, -2.5], [2.5, -2.2], [7.8, -1.6], [12.2, 0]],
      [[-14.2, 4.8], [-8.5, 5.2], [-3.0, 2.5], [2.5, 2.2], [7.8, 1.6], [12.2, 0]]
    ],
    pools: [{ x: -1.5, z: -8.0, r: 2.2 }, { x: -1.5, z: 8.0, r: 2.2 }],
    plateaus: [
      { x: -6.0, z: 0, hw: 2.0, hd: 1.4, h: 1.25 },
      { x: 5.6, z: -7.6, hw: 2.8, hd: 1.8, h: 1.3 },
      { x: 5.6, z: 7.6, hw: 2.8, hd: 1.8, h: 1.3 }
    ],
    modifier: { id: "crystal_rune_chain", title: "Crystal Refraction (+1 Arrow Chain)", desc: "Luminous crystals refract every arrow hit into a second nearby robot for 60% damage.", chainMult: 0.6 },
    dressStyle: "crystal"
  },
  windmill_highlands: {
    name: "Sunlit Windmill Highlands",
    theme: "highlands",
    bannerColor: "#facc15",
    bannerHex: 0xfacc15,
    skyHex: 0xa5e3ff,
    fogHex: 0xdbeafe,
    fogDensity: 0.0075,
    sunColor: 0xfff7d6,
    hemiSky: 0xe0f2fe,
    hemiGround: 0x3b7137,
    isNight: false,
    hasWater: false,
    citadel: { x: 12.2, z: 0 },
    spawnGates: [{ x: -14.2, z: -3.5 }],
    laneControls: [
      [[-14.2, -3.5], [-9.2, -3.5], [-5.2, 3.6], [0.8, 3.6], [4.8, -3.5], [8.8, -1.5], [12.2, 0]],
      [[-14.2, -3.5], [-11, 6], [-5, 10.4], [2, 10.4], [8.2, 10.2], [10.6, 4], [12.2, 0]]
    ],
    windmills: [{ x: -7.5, z: -8.2 }, { x: 0.5, z: -8.2 }, { x: 4.2, z: 6.8 }],
    plateaus: [
      { x: -7.5, z: -8.2, hw: 2.4, hd: 1.8, h: 1.2 },
      { x: 0.5, z: -8.2, hw: 2.4, hd: 1.8, h: 1.35 },
      { x: 4.2, z: 6.8, hw: 2.2, hd: 1.6, h: 1.2 }
    ],
    modifier: { id: "windmill_gust", title: "Highland Gale Gusts", desc: "Rotating windmills trigger wind gusts every 9s that push invaders backward.", intervalSec: 9.0, pushbackDist: 2.4 },
    dressStyle: "windmill"
  },
  clockwork_ruins: {
    name: "Sunken Clockwork Ruins",
    theme: "ruins",
    bannerColor: "#a855f7",
    bannerHex: 0xa855f7,
    skyHex: 0xc4b5fd,
    fogHex: 0x94a3b8,
    fogDensity: 0.009,
    sunColor: 0xfef3c7,
    hemiSky: 0xddd6fe,
    hemiGround: 0x334155,
    isNight: false,
    hasWater: true,
    citadel: { x: 12.2, z: 0 },
    spawnGates: [{ x: -14.2, z: -5.0 }, { x: -14.2, z: 5.0 }],
    laneControls: [
      [[-14.2, -5.0], [-8.5, -5.0], [-3.0, -3.5], [1.2, 0], [5.8, 0], [12.2, 0]],
      [[-14.2, 5.0], [-8.5, 5.0], [-3.0, 3.5], [1.2, 0], [5.8, 0], [12.2, 0]]
    ],
    moatX: 5.4,
    moatWidth: 3.2,
    bridges: [{ x: 5.4, z: 0, len: 5.0, width: 2.5, style: "drawbridge" }],
    plateaus: [
      { x: -8.0, z: 0, hw: 2.2, hd: 1.6, h: 1.25 },
      { x: 1.0, z: -7.8, hw: 2.8, hd: 1.8, h: 1.25 },
      { x: 1.0, z: 7.8, hw: 2.8, hd: 1.8, h: 1.25 }
    ],
    modifier: { id: "drawbridge_choke", title: "Drawbridge Funnel (+20% Boulder Splash)", desc: "The single drawbridge funnels invaders, boosting siege boulder splash by 20% near the moat.", chokeSplashMult: 1.2 },
    dressStyle: "ruins"
  },
  starlight_ridge: {
    name: "Starlight Observatory Ridge",
    theme: "starlight",
    bannerColor: "#818cf8",
    bannerHex: 0x818cf8,
    skyHex: 0x1e1b4b,
    fogHex: 0x0f172a,
    fogDensity: 0.0105,
    sunColor: 0xc7d2fe,
    hemiSky: 0x818cf8,
    hemiGround: 0x1e1b4b,
    isNight: true,
    hasWater: false,
    citadel: { x: 12.2, z: 0 },
    spawnGates: [{ x: -14.2, z: 0 }],
    laneControls: [
      [[-14.2, 0], [-9.8, 0], [-5.2, -5.6], [1.0, -5.6], [5.2, 0], [8.6, 0], [12.2, 0]],
      [[-14.2, 0], [-9.8, 0], [-5.2, 5.6], [1.0, 5.6], [5.2, 0], [8.6, 0], [12.2, 0]]
    ],
    plateaus: [
      { x: -2.0, z: 0, hw: 2.6, hd: 1.8, h: 1.55 },
      { x: 5.5, z: -8.4, hw: 2.8, hd: 1.8, h: 1.35 },
      { x: 5.5, z: 8.4, hw: 2.8, hd: 1.8, h: 1.35 }
    ],
    modifier: { id: "starlight_starfall", title: "Observatory Starfall", desc: "While an Archery Range stands, a glowing starfall strikes clustered invaders every 7s.", intervalSec: 7.0, baseDamage: 45, radius: 3.0 },
    dressStyle: "starlight"
  }
};

function scaleBaseMap(id, raw) {
  const S = MAP_SCALE;
  const R = 1.6;
  const sp = (p) => ({ ...p, x: p.x * S, z: p.z * S });
  return {
    ...raw,
    id,
    citadel: sp(raw.citadel),
    spawnGates: raw.spawnGates.map(sp),
    laneControls: raw.laneControls.map((lane) => lane.map(([x, z]) => [x * S, z * S])),
    riverX: raw.riverX !== undefined ? raw.riverX * S : undefined,
    riverWidth: raw.riverWidth ? raw.riverWidth * 1.55 : undefined,
    moatX: raw.moatX !== undefined ? raw.moatX * S : undefined,
    moatWidth: raw.moatWidth ? raw.moatWidth * 1.5 : undefined,
    bridges: (raw.bridges || []).map((b) => ({ ...b, x: b.x * S, z: b.z * S, len: b.len * 1.6, width: b.width * 1.6 })),
    plateaus: (raw.plateaus || []).map((p) => ({ ...p, x: p.x * S, z: p.z * S, hw: p.hw * R, hd: p.hd * R })),
    magmaZones: (raw.magmaZones || []).map((m) => ({ ...m, x: m.x * S, z: m.z * S, r: m.r * R })),
    pools: (raw.pools || []).map((p) => ({ ...p, x: p.x * S, z: p.z * S, r: p.r * R })),
    windmills: (raw.windmills || []).map(sp),
    hasMagma: Boolean(raw.magmaZones && raw.magmaZones.length)
  };
}

export const DEFEND_MAPS = {};
for (const [id, raw] of Object.entries(BASE_MAPS)) {
  const scaled = scaleBaseMap(id, raw);
  scaled.lanes = scaled.laneControls.map((ctrl) => sampleSpline(ctrl, 0.9));
  scaled.airLane = sampleSpline(
    [[scaled.spawnGates[0].x - 0.5, 0], [-12, 0], [8, 0], [scaled.citadel.x, scaled.citadel.z]],
    1.2
  );
  scaled.pads = [];
  scaled.padsById = {};
  DEFEND_MAPS[id] = scaled;
}

export function getMapById(mapId) {
  return DEFEND_MAPS[mapId] || DEFEND_MAPS.river_valley;
}

/* ------------------------------------------------------------------------- */
/* Terrain queries                                                            */
/* ------------------------------------------------------------------------- */

function isOnBridge(map, x, z) {
  if (!map.bridges) return null;
  for (const b of map.bridges) {
    if (Math.abs(x - b.x) <= b.len * 0.5 + 0.2 && Math.abs(z - b.z) <= b.width * 0.5 + 0.2) return b;
  }
  return null;
}

export function getMapRoadDist(mapId, x, z) {
  const map = getMapById(mapId);
  let d = 1e9;
  for (const lane of map.lanes) {
    const ld = distToPolyline(x, z, lane);
    if (ld < d) d = ld;
  }
  return d;
}

function plateauHeightAt(map, x, z) {
  let plateauH = 0;
  for (const pl of map.plateaus || []) {
    const sd = roundedRectSdf(x, z, pl.x, pl.z, pl.hw, pl.hd, 1.1);
    if (sd < 2.4) {
      const w = 1 - smoothstep(-0.3, 0.55, sd);
      plateauH = Math.max(plateauH, pl.h * w);
    }
  }
  return plateauH;
}

export function isOnPlateau(mapId, x, z) {
  const map = getMapById(mapId);
  for (const pl of map.plateaus || []) {
    if (roundedRectSdf(x, z, pl.x, pl.z, pl.hw, pl.hd, 1.1) < -0.4) return true;
  }
  return false;
}

export function getMapHeight(mapId, x, z, roadDistOpt) {
  const map = getMapById(mapId);
  let h =
    Math.sin(x * 0.095 + 0.4) * Math.cos(z * 0.105) * 0.2 +
    (fbm2(x * 0.09 + 2.1, z * 0.09 - 1.4, 3) - 0.5) * 0.3;

  const dCit = Math.hypot(x - map.citadel.x, z - map.citadel.z);
  h *= smoothstep(3.5, 9.0, dCit);
  for (const g of map.spawnGates) {
    h *= smoothstep(1.5, 4.5, Math.hypot(x - g.x, z - g.z));
  }

  h += plateauHeightAt(map, x, z);

  const roadDist = roadDistOpt ?? getMapRoadDist(mapId, x, z);
  if (roadDist < 2.4) {
    const rw = 1 - smoothstep(1.1, 2.4, roadDist);
    h *= 1 - rw * 0.88;
  }

  let waterDepth = 0;
  if (map.riverX !== undefined) {
    const curveX = map.riverX + Math.sin(z * 0.14) * 1.1;
    const dRiver = Math.abs(x - curveX);
    const half = map.riverWidth * 0.5;
    if (dRiver < half + 1.6) waterDepth = Math.max(waterDepth, (1 - smoothstep(half * 0.5, half + 1.4, dRiver)) * 0.95);
  }
  if (map.moatX !== undefined) {
    const dMoat = Math.abs(x - map.moatX);
    const half = map.moatWidth * 0.5;
    if (dMoat < half + 1.5) waterDepth = Math.max(waterDepth, (1 - smoothstep(half * 0.45, half + 1.4, dMoat)) * 1.0);
  }
  for (const p of map.pools || []) {
    const dp = Math.hypot(x - p.x, z - p.z);
    if (dp < p.r + 1.4) waterDepth = Math.max(waterDepth, (1 - smoothstep(p.r * 0.4, p.r + 1.4, dp)) * 0.9);
  }

  const bridge = isOnBridge(map, x, z);
  if (bridge) {
    const arch = Math.max(0, 1 - Math.pow((x - bridge.x) / (bridge.len * 0.52), 2));
    return Math.max(h, 0.14 + arch * (bridge.style === "drawbridge" ? 0.1 : 0.4));
  }

  if (waterDepth > 0) h -= waterDepth;

  for (const m of map.magmaZones || []) {
    const dm = Math.hypot(x - m.x, z - m.z);
    if (dm < m.r + 1.2) h -= (1 - smoothstep(m.r * 0.45, m.r + 1.2, dm)) * 0.4;
  }

  for (const pad of map.pads) {
    if (pad.highGround) continue;
    const dp = Math.hypot(x - pad.x, z - pad.z);
    if (dp < 1.8) h = Math.max(h, (1 - smoothstep(0.9, 1.8, dp)) * 0.14);
  }

  return h;
}

/**
 * 8-channel splat weights:
 * 0 grass, 1 moss peat, 2 basalt/magma, 3 limestone flagstones, 4 cobble road, 5 timber, 6 starlit slate, 7 cliff rock.
 * Optional hOpt / slopeOpt / roadDistOpt allow the renderer to skip redundant terrain queries.
 */
export function getMapSplatWeights(mapId, x, z, hOpt, slopeOpt, roadDistOpt) {
  const map = getMapById(mapId);
  const w = [0, 0, 0, 0, 0, 0, 0, 0];
  const roadDist = roadDistOpt ?? getMapRoadDist(mapId, x, z);
  const h = hOpt ?? getMapHeight(mapId, x, z, roadDist);
  let slope = slopeOpt;
  if (slope === undefined) {
    const eps = 0.35;
    const gx = (getMapHeight(mapId, x + eps, z) - getMapHeight(mapId, x - eps, z)) / (2 * eps);
    const gz = (getMapHeight(mapId, x, z + eps) - getMapHeight(mapId, x, z - eps)) / (2 * eps);
    slope = Math.hypot(gx, gz);
  }
  const dCit = Math.hypot(x - map.citadel.x, z - map.citadel.z);

  if (map.theme === "volcanic") {
    w[2] = 0.72;
    w[1] = 0.12;
    w[7] = 0.16;
  } else if (map.theme === "forest") {
    w[0] = 0.42;
    w[1] = 0.58;
  } else if (map.theme === "cavern") {
    w[3] = 0.45;
    w[6] = 0.4;
    w[1] = 0.15;
  } else if (map.theme === "starlight") {
    w[6] = 0.68;
    w[3] = 0.32;
  } else if (map.theme === "ruins") {
    w[1] = 0.45;
    w[3] = 0.4;
    w[0] = 0.15;
  } else {
    w[0] = 0.78;
    w[1] = fbm2(x * 0.14 + 5.1, z * 0.14 - 3.7, 2) * 0.22;
  }

  if (dCit < 9.5) w[3] = Math.max(w[3], (1 - smoothstep(6.0, 9.5, dCit)) * 1.4);
  if (roadDist < 2.0) w[4] += (1 - smoothstep(1.0, 2.0, roadDist)) * 2.2;
  if (isOnBridge(map, x, z)) w[5] += 3.0;
  if (slope > 0.45) w[7] += smoothstep(0.45, 1.1, slope) * 3.5;
  if (h < WATER_LEVEL) w[1] += 1.6;

  let sum = 0;
  for (let i = 0; i < 8; i += 1) sum += w[i];
  if (sum <= 0.0001) return [1, 0, 0, 0, 0, 0, 0, 0];
  for (let i = 0; i < 8; i += 1) w[i] /= sum;
  return w;
}

/* ------------------------------------------------------------------------- */
/* 16 deterministic build pads per map                                        */
/* ------------------------------------------------------------------------- */

function generatePads(map) {
  const accepted = [];
  const tryAdd = (x, z, tag) => {
    if (accepted.length >= PADS_PER_MAP) return;
    if (Math.abs(x) > MAP_HALF_X - 2.2 || Math.abs(z) > MAP_HALF_Z - 2.2) return;
    if (getMapRoadDist(map.id, x, z) < 2.5) return;
    if (Math.hypot(x - map.citadel.x, z - map.citadel.z) < 7.5) return;
    for (const g of map.spawnGates) if (Math.hypot(x - g.x, z - g.z) < 5.5) return;
    for (const m of map.magmaZones || []) if (Math.hypot(x - m.x, z - m.z) < m.r + 1.8) return;
    for (const wm of map.windmills || []) if (Math.hypot(x - wm.x, z - wm.z) < 2.6) return;
    if (isOnBridge(map, x, z)) return;
    if (getMapHeight(map.id, x, z) < WATER_LEVEL + 0.2) return;
    for (const p of accepted) if (Math.hypot(x - p.x, z - p.z) < 3.8) return;
    accepted.push({ x, z, tag });
  };

  // Rear siege pads beside the Keep (ideal for Trebuchets)
  tryAdd(map.citadel.x - 9, -8.5, "rear");
  tryAdd(map.citadel.x - 9, 8.5, "rear");
  // High-ground archer cliffs (center first, then off-center ledges)
  for (const pl of map.plateaus || []) {
    const before = accepted.length;
    for (const [ox, oz] of [[0, 0], [pl.hw * 0.72, 0], [-pl.hw * 0.72, 0], [0, pl.hd * 0.55], [0, -pl.hd * 0.55]]) {
      if (accepted.length > before) break;
      tryAdd(pl.x + ox, pl.z + oz, "cliff");
    }
  }
  // Frontline & flank pads flanking every lane
  const fracs = [0.62, 0.46, 0.76, 0.32, 0.54, 0.22, 0.86];
  for (const f of fracs) {
    for (const lane of map.lanes) {
      const i = Math.min(lane.length - 2, Math.max(1, Math.floor(lane.length * f)));
      const [lx, lz] = lane[i];
      const [nx, nz] = lane[i + 1];
      const len = Math.hypot(nx - lx, nz - lz) || 1;
      const px = -(nz - lz) / len;
      const pz = (nx - lx) / len;
      tryAdd(lx + px * 3.6, lz + pz * 3.6, "front");
      tryAdd(lx - px * 3.6, lz - pz * 3.6, "front");
    }
  }
  // Grid fallback
  for (let gx = -24; gx <= 16 && accepted.length < PADS_PER_MAP; gx += 4) {
    for (let gz = -16; gz <= 16 && accepted.length < PADS_PER_MAP; gz += 4) tryAdd(gx, gz, "grid");
  }

  accepted.sort((a, b) => a.x - b.x || a.z - b.z);
  return accepted.map((p, idx) => ({
    id: `pad_${idx + 1}`,
    x: Math.round(p.x * 100) / 100,
    z: Math.round(p.z * 100) / 100,
    highGround: isOnPlateau(map.id, p.x, p.z),
    rear: p.tag === "rear"
  }));
}

for (const map of Object.values(DEFEND_MAPS)) {
  map.pads = generatePads(map);
  map.padsById = Object.fromEntries(map.pads.map((p) => [p.id, p]));
}

/* ------------------------------------------------------------------------- */
/* Deterministic world dressing                                               */
/* ------------------------------------------------------------------------- */

export function generateMapProps(mapId) {
  const map = getMapById(mapId);
  const rand = mulberry32(mapId.split("").reduce((acc, ch) => (acc * 31 + ch.charCodeAt(0)) >>> 0, 1337));

  const isClear = (x, z, minPadDist = 2.8, minRoadDist = 2.6) => {
    if (Math.abs(x) > MAP_HALF_X - 1.2 || Math.abs(z) > MAP_HALF_Z - 1.2) return false;
    if (getMapRoadDist(mapId, x, z) < minRoadDist) return false;
    if (Math.hypot(x - map.citadel.x, z - map.citadel.z) < 9.5) return false;
    for (const p of map.pads) if (Math.hypot(x - p.x, z - p.z) < minPadDist) return false;
    for (const wm of map.windmills || []) if (Math.hypot(x - wm.x, z - wm.z) < 3.0) return false;
    for (const g of map.spawnGates) if (Math.hypot(x - g.x, z - g.z) < 3.5) return false;
    if (getMapHeight(mapId, x, z) < WATER_LEVEL + 0.05) return false;
    return true;
  };

  const scatter = (target, attempts, minPad, minRoad, extra = () => ({})) => {
    const out = [];
    for (let a = 0; a < attempts && out.length < target; a += 1) {
      const x = (rand() * 2 - 1) * (MAP_HALF_X - 1.3);
      const z = (rand() * 2 - 1) * (MAP_HALF_Z - 1.3);
      if (!isClear(x, z, minPad, minRoad)) continue;
      out.push({ x, z, y: getMapHeight(mapId, x, z), scale: 0.8 + rand() * 0.5, rotY: rand() * Math.PI * 2, ...extra() });
    }
    return out;
  };

  const sparse = map.dressStyle === "volcanic" || map.dressStyle === "starlight";
  const trees = scatter(sparse ? 22 : 48, 520, 2.9, 2.8);
  const bamboos = ["bamboo", "meadow", "courtyard"].includes(map.dressStyle) ? scatter(map.dressStyle === "bamboo" ? 80 : 20, 600, 2.2, 2.2) : [];
  const crystals = ["crystal", "starlight"].includes(map.dressStyle) ? scatter(map.dressStyle === "crystal" ? 44 : 24, 500, 2.4, 2.3) : [];
  const ruins = ["ruins", "starlight"].includes(map.dressStyle) ? scatter(map.dressStyle === "ruins" ? 26 : 10, 360, 2.6, 2.6) : [];
  const boulders = scatter(40, 400, 2.2, 2.2);
  const wildflowers = scatter(150, 800, 1.8, 2.0, () => ({ hueIdx: Math.floor(rand() * 4) }));

  const pebbles = [];
  for (const lane of map.lanes) {
    for (let i = 1; i < lane.length - 1; i += 2) {
      const [lx, lz] = lane[i];
      const [nx, nz] = lane[i + 1];
      const len = Math.hypot(nx - lx, nz - lz) || 1;
      const px = -(nz - lz) / len;
      const pz = (nx - lx) / len;
      const side = rand() > 0.5 ? 1 : -1;
      const ox = lx + px * side * (1.7 + rand() * 0.5);
      const oz = lz + pz * side * (1.7 + rand() * 0.5);
      const oy = getMapHeight(mapId, ox, oz);
      if (oy > WATER_LEVEL) pebbles.push({ x: ox, z: oz, y: oy, scale: 0.7 + rand() * 0.7, rotY: rand() * Math.PI * 2 });
    }
  }

  const lanterns = [];
  for (const g of map.spawnGates) {
    for (const dz of [-2.2, 2.2]) lanterns.push({ x: g.x + 1.8, z: g.z + dz, y: getMapHeight(mapId, g.x + 1.8, g.z + dz) });
  }

  const fences = [];
  for (let fx = -26; fx <= 16; fx += 4.5) {
    for (const fz of [-20.4, 20.4]) {
      if (isClear(fx, fz, 2.2, 2.4)) fences.push({ x: fx, z: fz, y: getMapHeight(mapId, fx, fz), rotY: 0 });
    }
  }

  return { trees, bamboos, crystals, ruins, boulders, wildflowers, pebbles, lanterns, fences };
}
