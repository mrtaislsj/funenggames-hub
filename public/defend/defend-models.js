// High-Craft Articulated 3D Models for DEFEND! (AoE2 Troops x OSRS Metals & Weapons)
// - 4 AoE2 production buildings with OSRS metal crests (Bronze -> Dragon)
// - 5 sculpted OSRS weapons (Dagger, Scimitar, Longsword, Mace, Battleaxe) + polearms, bows, crossbows, hand cannons
// - Articulated infantry, cavalry (horse / camel / Battle Elephant), ranged troops, and siege engines
//   (Battering Ram, Scorpion, Mangonel, Siege Tower, packable Trebuchet)
// - 4-stage destructible AoE2 Castle Keep (pristine, light, heavy, critical) + repair scaffolding
// - Alien / Robot invaders incl. the new Siege Walker
// Geometries are cached and shared (flagged userData.shared) so spawning troops is cheap.
// Strictly ZERO Emojis and ZERO SVG.

import * as THREE from "three";
import { mergeVertices } from "three/addons/utils/BufferGeometryUtils.js";
import { fbm2 } from "./defend-maps.js";
import {
  getClassBannerTexture,
  getDamageCrackTexture,
  getMetalCrestTexture,
  getOsrsGoldTrimMaterial,
  getOsrsMetalMaterial,
  getPbrMaps,
  getTatteredBannerTexture,
  patchDefendPropMaterial,
  patchDefendSwayMaterial
} from "./defend-textures.js";

const _q = new THREE.Quaternion();
const _e = new THREE.Euler();
const _v = new THREE.Vector3();

export function M(x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = sx, sz = sx) {
  _e.set(rx, ry, rz);
  _q.setFromEuler(_e);
  return new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), _q.clone(), new THREE.Vector3(sx, sy, sz));
}

export function mergeParts(parts) {
  const prepared = [];
  let total = 0;
  for (const p of parts) {
    let g = p.geo.index ? p.geo.toNonIndexed() : p.geo.clone();
    if (p.matrix) g.applyMatrix4(p.matrix);
    if (!g.attributes.normal) g.computeVertexNormals();
    const n = g.attributes.position.count;
    total += n;
    prepared.push({ g, p, n });
  }
  const pos = new Float32Array(total * 3);
  const nor = new Float32Array(total * 3);
  const uv = new Float32Array(total * 2);
  const col = new Float32Array(total * 3);
  const vp = new THREE.Vector3();
  const vn = new THREE.Vector3();
  const cc = new THREE.Color();
  let off = 0;
  for (const { g, p, n } of prepared) {
    pos.set(g.attributes.position.array, off * 3);
    nor.set(g.attributes.normal.array, off * 3);
    if (g.attributes.uv) uv.set(g.attributes.uv.array.subarray(0, n * 2), off * 2);
    if (!p.colorFn) cc.set(p.color ?? 0xffffff);
    for (let i = 0; i < n; i += 1) {
      if (p.colorFn) {
        vp.fromBufferAttribute(g.attributes.position, i);
        vn.fromBufferAttribute(g.attributes.normal, i);
        p.colorFn(vp, vn, cc);
      }
      col[(off + i) * 3] = cc.r;
      col[(off + i) * 3 + 1] = cc.g;
      col[(off + i) * 3 + 2] = cc.b;
    }
    off += n;
    g.dispose();
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  out.setAttribute("normal", new THREE.BufferAttribute(nor, 3));
  out.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
  out.setAttribute("color", new THREE.BufferAttribute(col, 3));
  out.computeBoundingSphere();
  out.computeBoundingBox();
  return out;
}

export function blobGeometry(radius, detail, seed, amp, { sy = 1, flat = false } = {}) {
  let g = new THREE.IcosahedronGeometry(radius, detail);
  g.deleteAttribute("uv");
  g.deleteAttribute("normal");
  g = mergeVertices(g);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i += 1) {
    _v.fromBufferAttribute(p, i);
    const d = _v.clone().normalize();
    const n = fbm2(d.x * 2.3 + seed * 1.7 + d.y * 1.9, d.z * 2.3 - seed * 0.9 - d.y * 1.3, 3) - 0.5;
    const r = radius * (1 + n * amp);
    p.setXYZ(i, d.x * r, d.y * r * sy, d.z * r);
  }
  if (flat) g = g.toNonIndexed();
  g.computeVertexNormals();
  const uvs = new Float32Array(g.attributes.position.count * 2);
  for (let i = 0; i < g.attributes.position.count; i += 1) {
    uvs[i * 2] = g.attributes.position.getX(i) * 0.8 + g.attributes.position.getY(i) * 0.25;
    uvs[i * 2 + 1] = g.attributes.position.getZ(i) * 0.8 + g.attributes.position.getY(i) * 0.45;
  }
  g.setAttribute("uv", new THREE.BufferAttribute(uvs, 2));
  return g;
}

export function bevelBar(w, h, d, bevel = 0.03) {
  const shape = new THREE.Shape();
  const hw = Math.max(0.01, w * 0.5 - bevel);
  const hh = Math.max(0.01, h * 0.5 - bevel);
  shape.moveTo(-hw, -hh);
  shape.lineTo(hw, -hh);
  shape.lineTo(hw, hh);
  shape.lineTo(-hw, hh);
  shape.closePath();
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: Math.max(0.01, d - bevel * 2),
    bevelEnabled: true,
    bevelThickness: bevel,
    bevelSize: bevel,
    bevelSegments: 2
  });
  geo.center();
  return geo;
}

function prismGeometry(w, h, d) {
  // Gabled roof prism (triangle extruded along z)
  const shape = new THREE.Shape();
  shape.moveTo(-w * 0.5, 0);
  shape.lineTo(w * 0.5, 0);
  shape.lineTo(0, h);
  shape.closePath();
  const geo = new THREE.ExtrudeGeometry(shape, { depth: d, bevelEnabled: true, bevelThickness: 0.03, bevelSize: 0.03, bevelSegments: 1 });
  geo.translate(0, 0, -d * 0.5);
  return geo;
}

function gearGeometry(radius = 0.22, thickness = 0.06, teeth = 8) {
  const shape = new THREE.Shape();
  const inner = radius * 0.72;
  const step = (Math.PI * 2) / (teeth * 2);
  for (let i = 0; i < teeth * 2; i += 1) {
    const r = i % 2 === 0 ? radius : inner;
    const a0 = i * step;
    const a1 = (i + 0.7) * step;
    if (i === 0) shape.moveTo(Math.cos(a0) * r, Math.sin(a0) * r);
    else shape.lineTo(Math.cos(a0) * r, Math.sin(a0) * r);
    shape.lineTo(Math.cos(a1) * r, Math.sin(a1) * r);
  }
  shape.closePath();
  const hole = new THREE.Path();
  hole.absarc(0, 0, radius * 0.26, 0, Math.PI * 2, true);
  shape.holes.push(hole);
  const geo = new THREE.ExtrudeGeometry(shape, { depth: thickness, bevelEnabled: true, bevelThickness: 0.012, bevelSize: 0.012, bevelSegments: 1 });
  geo.center();
  return geo;
}

function starGeometry(outer = 0.2, inner = 0.09, thickness = 0.05) {
  const shape = new THREE.Shape();
  for (let i = 0; i < 10; i += 1) {
    const a = (i / 10) * Math.PI * 2 - Math.PI / 2;
    const r = i % 2 === 0 ? outer : inner;
    if (i === 0) shape.moveTo(Math.cos(a) * r, Math.sin(a) * r);
    else shape.lineTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  shape.closePath();
  const geo = new THREE.ExtrudeGeometry(shape, { depth: thickness, bevelEnabled: true, bevelThickness: 0.01, bevelSize: 0.01, bevelSegments: 1 });
  geo.center();
  return geo;
}

function springGeometry(radius = 0.09, height = 0.24, turns = 3.5) {
  const pts = [];
  for (let i = 0; i <= 28; i += 1) {
    const t = i / 28;
    const a = t * turns * Math.PI * 2;
    pts.push(new THREE.Vector3(Math.cos(a) * radius, (t - 0.5) * height, Math.sin(a) * radius));
  }
  return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 24, 0.022, 6, false);
}

/* ------------------------------------------------------------------------- */
/* Shared caches                                                              */
/* ------------------------------------------------------------------------- */

const GEO_CACHE = new Map();
function cg(key, fn) {
  if (!GEO_CACHE.has(key)) {
    const g = fn();
    if (g && g.isBufferGeometry) {
      g.userData.shared = true;
    } else if (g) {
      for (const v of Object.values(g)) if (v && v.isBufferGeometry) v.userData.shared = true;
    }
    GEO_CACHE.set(key, g);
  }
  return GEO_CACHE.get(key);
}

function add(parent, child) {
  parent.add(child);
  return child;
}

function hideMat() {
  if (!MAT_CACHE.has("__hide")) MAT_CACHE.set("__hide", new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.82 }));
  return MAT_CACHE.get("__hide");
}

const MAT_CACHE = new Map();
function plainMat(hex, roughness = 0.8, metalness = 0, emissive = 0, emissiveIntensity = 0) {
  const key = `${hex}:${roughness}:${metalness}:${emissive}:${emissiveIntensity}`;
  if (!MAT_CACHE.has(key)) {
    MAT_CACHE.set(
      key,
      new THREE.MeshStandardMaterial({
        color: hex,
        roughness,
        metalness,
        emissive: new THREE.Color(emissive),
        emissiveIntensity
      })
    );
  }
  return MAT_CACHE.get(key);
}

const SKIN = 0xf2c9a0;
const TIMBER = 0x7c4a1e;
const LEATHER = 0x6b4226;

function mesh(geo, mat, cast = true) {
  const m = new THREE.Mesh(geo, mat);
  m.castShadow = cast;
  return m;
}

/* ------------------------------------------------------------------------- */
/* Material bank                                                              */
/* ------------------------------------------------------------------------- */

export function createDefendMaterialBank(shared) {
  const mk = (kind, opts = {}) => {
    const maps = getPbrMaps(kind);
    const m = new THREE.MeshStandardMaterial({
      vertexColors: true,
      map: maps.map,
      bumpMap: maps.bumpMap,
      bumpScale: opts.bumpScale ?? 0.035,
      roughnessMap: maps.roughnessMap,
      roughness: opts.roughness ?? 0.78,
      metalness: opts.metalness ?? 0.05
    });
    return opts.sway
      ? patchDefendSwayMaterial(m, shared, { key: opts.key || kind, start: opts.swayStart ?? 0.3, amp: opts.swayAmp ?? 0.05 })
      : patchDefendPropMaterial(m, shared, opts.key || kind);
  };
  return {
    stone: mk("stone", { roughness: 0.86, bumpScale: 0.045, key: "stone" }),
    brick: mk("brick", { roughness: 0.85, bumpScale: 0.05, key: "brick" }),
    timber: mk("timber", { roughness: 0.82, bumpScale: 0.04, key: "timber" }),
    brass: mk("brass", { roughness: 0.3, metalness: 0.78, bumpScale: 0.02, key: "brass" }),
    iron: mk("iron", { roughness: 0.42, metalness: 0.75, bumpScale: 0.025, key: "iron" }),
    leaf: mk("leaf", { roughness: 0.74, bumpScale: 0.03, sway: true, swayStart: 0.4, swayAmp: 0.045, key: "leaf" }),
    bamboo: mk("timber", { roughness: 0.65, bumpScale: 0.025, sway: true, swayStart: 0.15, swayAmp: 0.08, key: "bamboo" }),
    hide: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.82, metalness: 0 }),
    crystal: new THREE.MeshStandardMaterial({
      vertexColors: true,
      map: getPbrMaps("crystal").map,
      roughness: 0.15,
      metalness: 0.25,
      emissive: new THREE.Color(0x22d3ee),
      emissiveIntensity: 0.85
    }),
    glowGold: plainMat(0xfde047, 0.25, 0.5, 0xf59e0b, 1.8),
    glowCyan: plainMat(0x67e8f9, 0.2, 0.2, 0x06b6d4, 1.9),
    glowViolet: plainMat(0xe9d5ff, 0.2, 0.2, 0xa855f7, 1.85),
    glowCrimson: plainMat(0xfda4af, 0.25, 0.3, 0xf43f5e, 1.85),
    torch: plainMat(0xffedd5, 0.3, 0, 0xf97316, 2.6)
  };
}

/* ------------------------------------------------------------------------- */
/* World dressing & FX geometries                                             */
/* ------------------------------------------------------------------------- */

export function createDressingGeometries() {
  const canopyColor = (warm, cool, cy, span) => (v, n, out) => {
    const t = THREE.MathUtils.clamp(((v.y - (cy - span)) / (span * 2)) * 0.65 + (n.y * 0.5 + 0.5) * 0.35, 0, 1);
    out.set(cool).lerp(new THREE.Color(warm), t);
  };
  return {
    trunk: mergeParts([
      { geo: new THREE.CylinderGeometry(0.14, 0.24, 1.35, 8), matrix: M(0, 0.67, 0), color: 0x6b4423 },
      { geo: new THREE.CylinderGeometry(0.06, 0.14, 0.45, 6), matrix: M(0.18, 0.14, 0.1, 0.3, 0, -0.7), color: 0x5c3a1e },
      { geo: new THREE.CylinderGeometry(0.06, 0.14, 0.45, 6), matrix: M(-0.18, 0.14, -0.1, -0.3, 0, 0.7), color: 0x5c3a1e }
    ]),
    canopy: mergeParts([
      { geo: blobGeometry(0.75, 2, 11, 0.28, { sy: 0.85 }), matrix: M(0, 1.75, 0), colorFn: canopyColor(0x84cc16, 0x166534, 1.75, 0.8) },
      { geo: blobGeometry(0.55, 2, 23, 0.28, { sy: 0.85 }), matrix: M(0.42, 1.45, 0.25), colorFn: canopyColor(0x65a30d, 0x14532d, 1.45, 0.6) },
      { geo: blobGeometry(0.5, 2, 37, 0.28, { sy: 0.85 }), matrix: M(-0.4, 1.5, -0.25), colorFn: canopyColor(0x84cc16, 0x15803d, 1.5, 0.6) }
    ]),
    bamboo: mergeParts([
      { geo: new THREE.CylinderGeometry(0.055, 0.07, 2.2, 7), matrix: M(-0.14, 1.1, 0.06, 0.04, 0, 0.05), color: 0x4ade80 },
      { geo: new THREE.CylinderGeometry(0.05, 0.065, 1.85, 7), matrix: M(0.14, 0.92, -0.05, -0.04, 0, -0.06), color: 0x22c55e },
      { geo: new THREE.CylinderGeometry(0.045, 0.06, 2.45, 7), matrix: M(0.02, 1.22, 0.14, 0.05, 0, -0.03), color: 0x86efac },
      { geo: blobGeometry(0.32, 1, 5, 0.3, { sy: 0.45 }), matrix: M(0.04, 2.25, 0.08), color: 0x4ade80 }
    ]),
    crystal: mergeParts([
      { geo: new THREE.CylinderGeometry(0.02, 0.22, 1.25, 6), matrix: M(0, 0.62, 0, 0.06, 0.2, 0.08), color: 0x22d3ee },
      { geo: new THREE.CylinderGeometry(0.02, 0.15, 0.85, 6), matrix: M(0.22, 0.4, 0.12, 0.28, 0.5, -0.32), color: 0x67e8f9 },
      { geo: new THREE.CylinderGeometry(0.02, 0.14, 0.72, 6), matrix: M(-0.2, 0.34, -0.1, -0.24, 0.1, 0.35), color: 0x2dd4bf }
    ]),
    ruinCol: mergeParts([
      { geo: bevelBar(0.62, 0.18, 0.62, 0.03), matrix: M(0, 0.09, 0), color: 0x94a3b8 },
      { geo: new THREE.CylinderGeometry(0.22, 0.25, 1.15, 10), matrix: M(0, 0.74, 0), color: 0xcbd5e1 },
      { geo: bevelBar(0.54, 0.15, 0.54, 0.03), matrix: M(0, 1.32, 0, 0.08, 0.12, -0.06), color: 0x64748b }
    ]),
    boulder: blobGeometry(0.45, 2, 41, 0.32, { sy: 0.72, flat: true }),
    pebble: blobGeometry(0.14, 1, 19, 0.28, { sy: 0.55, flat: true }),
    wildflower: mergeParts([
      { geo: new THREE.CylinderGeometry(0.015, 0.02, 0.26, 5), matrix: M(0, 0.13, 0), color: 0x22c55e },
      { geo: blobGeometry(0.11, 1, 9, 0.32, { sy: 0.4 }), matrix: M(0, 0.27, 0), color: 0xfef08a },
      { geo: blobGeometry(0.09, 1, 15, 0.32, { sy: 0.4 }), matrix: M(0.14, 0.22, 0.08), color: 0xf472b6 }
    ]),
    fence: mergeParts([
      { geo: bevelBar(0.14, 0.62, 0.14, 0.02), matrix: M(-0.9, 0.31, 0), color: 0x854d0e },
      { geo: bevelBar(0.14, 0.62, 0.14, 0.02), matrix: M(0.9, 0.31, 0), color: 0x854d0e },
      { geo: bevelBar(2.1, 0.09, 0.08, 0.015), matrix: M(0, 0.48, 0), color: 0xa16207 },
      { geo: bevelBar(2.1, 0.09, 0.08, 0.015), matrix: M(0, 0.24, 0), color: 0xa16207 }
    ]),
    lantern: mergeParts([
      { geo: bevelBar(0.38, 0.16, 0.38, 0.03), matrix: M(0, 0.08, 0), color: 0x64748b },
      { geo: new THREE.CylinderGeometry(0.09, 0.12, 0.68, 6), matrix: M(0, 0.48, 0), color: 0x94a3b8 },
      { geo: bevelBar(0.32, 0.22, 0.32, 0.02), matrix: M(0, 0.9, 0), color: 0x475569 },
      { geo: new THREE.CylinderGeometry(0.05, 0.28, 0.22, 6), matrix: M(0, 1.12, 0), color: 0x334155 }
    ]),
    gear: gearGeometry(0.19, 0.06, 8),
    spring: springGeometry(0.09, 0.25, 3.5),
    star: starGeometry(0.2, 0.09, 0.05),
    arrow: mergeParts([
      { geo: new THREE.CylinderGeometry(0.018, 0.018, 0.62, 5), matrix: M(0, 0, 0, Math.PI / 2, 0, 0), color: 0x92400e },
      { geo: new THREE.OctahedronGeometry(0.05, 0), matrix: M(0, 0, 0.33, 0, 0, 0, 0.7, 0.7, 1.6), color: 0xcbd5e1 },
      { geo: bevelBar(0.1, 0.012, 0.12, 0.004), matrix: M(0, 0, -0.27), color: 0xf8fafc }
    ]),
    boulder3d: blobGeometry(0.32, 1, 13, 0.3, { flat: true }),
    smoke: blobGeometry(0.5, 1, 29, 0.25),
    ember: new THREE.OctahedronGeometry(0.06, 0),
    stoneChunk: blobGeometry(0.16, 0, 5, 0.35, { flat: true }),
    flame: mergeParts([
      { geo: blobGeometry(0.32, 1, 3, 0.25, { sy: 1.9 }), matrix: M(0, 0.5, 0), color: 0xf97316 },
      { geo: blobGeometry(0.2, 1, 9, 0.25, { sy: 2.1 }), matrix: M(0.05, 0.62, 0.04), color: 0xfde047 }
    ])
  };
}

/* ------------------------------------------------------------------------- */
/* Spawn gates, bridges, windmills, pads                                     */
/* ------------------------------------------------------------------------- */

export function buildSpawnGate(bank) {
  const g = new THREE.Group();
  const frame = mesh(
    mergeParts([
      { geo: bevelBar(0.8, 2.8, 0.7, 0.05), matrix: M(0, 1.4, -1.6), color: 0x334155 },
      { geo: bevelBar(0.8, 2.8, 0.7, 0.05), matrix: M(0, 1.4, 1.6), color: 0x334155 },
      { geo: bevelBar(0.95, 0.6, 3.9, 0.06), matrix: M(0, 2.9, 0), color: 0x475569 }
    ]),
    bank.iron
  );
  g.add(frame);
  const ring = mesh(new THREE.TorusGeometry(1.15, 0.11, 10, 28), bank.glowCrimson, false);
  ring.position.set(0, 1.45, 0);
  ring.rotation.y = Math.PI / 2;
  g.add(ring);
  g.userData.portalRing = ring;
  return g;
}

export function buildBridgeMesh(bridge, bank) {
  const g = new THREE.Group();
  const len = bridge.len || 7;
  const w = bridge.width || 3.7;
  const deck = mesh(mergeParts([{ geo: bevelBar(len, 0.28, w, 0.04), matrix: M(0, 0.16, 0), color: bridge.style === "drawbridge" ? 0x92400e : 0xb45309 }]), bank.timber);
  deck.receiveShadow = true;
  g.add(deck);
  const rail = mesh(
    mergeParts([
      { geo: bevelBar(len * 0.96, 0.42, 0.3, 0.04), matrix: M(0, 0.48, -w * 0.5 + 0.12), color: 0x94a3b8 },
      { geo: bevelBar(len * 0.96, 0.42, 0.3, 0.04), matrix: M(0, 0.48, w * 0.5 - 0.12), color: 0x94a3b8 },
      { geo: new THREE.CylinderGeometry(0.3, 0.38, 1.4, 8), matrix: M(-len * 0.32, -0.5, -w * 0.42), color: 0x64748b },
      { geo: new THREE.CylinderGeometry(0.3, 0.38, 1.4, 8), matrix: M(len * 0.32, -0.5, w * 0.42), color: 0x64748b },
      { geo: new THREE.CylinderGeometry(0.3, 0.38, 1.4, 8), matrix: M(-len * 0.32, -0.5, w * 0.42), color: 0x64748b },
      { geo: new THREE.CylinderGeometry(0.3, 0.38, 1.4, 8), matrix: M(len * 0.32, -0.5, -w * 0.42), color: 0x64748b }
    ]),
    bank.stone
  );
  g.add(rail);
  return g;
}

export function buildWindmillMesh(bank) {
  const g = new THREE.Group();
  g.add(
    mesh(
      mergeParts([
        { geo: new THREE.CylinderGeometry(0.75, 1.1, 3.2, 10), matrix: M(0, 1.6, 0), color: 0xe2e8f0 },
        { geo: new THREE.CylinderGeometry(0.1, 0.95, 1.1, 10), matrix: M(0, 3.65, 0), color: 0xb91c1c }
      ]),
      bank.stone
    )
  );
  const sail = new THREE.Group();
  sail.position.set(0, 2.7, 0.85);
  sail.add(
    mesh(
      mergeParts([
        { geo: bevelBar(0.18, 3.6, 0.1, 0.02), matrix: M(0, 0, 0), color: 0x92400e },
        { geo: bevelBar(3.6, 0.18, 0.1, 0.02), matrix: M(0, 0, 0), color: 0x92400e },
        { geo: bevelBar(0.55, 1.45, 0.05, 0.01), matrix: M(0.3, 1.05, 0.03), color: 0xfef3c7 },
        { geo: bevelBar(0.55, 1.45, 0.05, 0.01), matrix: M(-0.3, -1.05, 0.03), color: 0xfef3c7 },
        { geo: bevelBar(1.45, 0.55, 0.05, 0.01), matrix: M(1.05, -0.3, 0.03), color: 0xfef3c7 },
        { geo: bevelBar(1.45, 0.55, 0.05, 0.01), matrix: M(-1.05, 0.3, 0.03), color: 0xfef3c7 }
      ]),
      bank.timber
    )
  );
  g.add(sail);
  g.userData.sailGroup = sail;
  return g;
}

export function buildBuildPadMesh(pad, bank) {
  const g = new THREE.Group();
  const ringColor = pad.highGround ? 0xfacc15 : pad.rear ? 0xa855f7 : 0x38bdf8;
  const base = mesh(
    mergeParts([
      { geo: new THREE.CylinderGeometry(1.45, 1.6, 0.2, 10), matrix: M(0, 0.1, 0), color: 0x64748b },
      { geo: new THREE.TorusGeometry(1.32, 0.07, 8, 26), matrix: M(0, 0.21, 0, Math.PI / 2, 0, 0), color: ringColor }
    ]),
    bank.stone,
    false
  );
  base.receiveShadow = true;
  g.add(base);
  const ring = new THREE.Mesh(
    new THREE.RingGeometry(1.5, 1.78, 32),
    new THREE.MeshBasicMaterial({ color: ringColor, transparent: true, opacity: 0.42, side: THREE.DoubleSide, depthWrite: false })
  );
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = 0.23;
  g.add(ring);
  g.userData.highlightRing = ring;
  return g;
}

/* ------------------------------------------------------------------------- */
/* 4 AoE2 Production Buildings                                                */
/* ------------------------------------------------------------------------- */

function addCrest(group, tier, label, x, y, z, rotY = -Math.PI / 2) {
  const crest = new THREE.Mesh(
    new THREE.PlaneGeometry(0.55, 0.72),
    new THREE.MeshStandardMaterial({ map: getMetalCrestTexture(tier, label), roughness: 0.6, side: THREE.DoubleSide })
  );
  crest.position.set(x, y, z);
  crest.rotation.y = rotY;
  group.add(crest);
  return crest;
}

export function buildAoe2BuildingMesh(type, metalTier = 1, lineId = "", shared, bank) {
  const g = new THREE.Group();
  const metal = getOsrsMetalMaterial(metalTier);
  const gold = getOsrsGoldTrimMaterial();
  const roofColor = { barracks: 0x9a3412, stable: 0x7c2d12, archery_range: 0x166534, siege_workshop: 0x334155 }[type] || 0x7c2d12;

  if (type === "barracks") {
    g.add(mesh(mergeParts([{ geo: bevelBar(2.3, 0.3, 2.1, 0.05), matrix: M(0, 0.15, 0), color: 0x94a3b8 }]), bank.stone));
    g.add(mesh(mergeParts([{ geo: bevelBar(1.95, 1.15, 1.75, 0.05), matrix: M(0.1, 0.87, 0), color: 0xd6a77a }]), bank.brick));
    g.add(
      mesh(
        mergeParts([
          { geo: new THREE.CylinderGeometry(0.12, 1.55, 0.95, 4), matrix: M(0.1, 1.92, 0, 0, Math.PI / 4, 0), color: roofColor },
          { geo: bevelBar(0.12, 0.7, 0.55, 0.02), matrix: M(-0.88, 0.7, 0), color: 0x451a03 }
        ]),
        bank.timber
      )
    );
    // Weapon rack with three OSRS blades in the building's metal
    const rack = new THREE.Group();
    rack.position.set(-1.0, 0.3, 0.75);
    rack.add(mesh(mergeParts([{ geo: bevelBar(0.08, 0.7, 0.7, 0.01), matrix: M(0, 0.35, 0), color: TIMBER }]), bank.timber));
    for (let i = 0; i < 3; i += 1) {
      const blade = buildOsrsWeaponMesh(["scimitar", "longsword", "battleaxe"][i], metalTier);
      blade.position.set(-0.08, 0.12, -0.22 + i * 0.22);
      blade.rotation.z = 0.12;
      blade.scale.setScalar(1.1);
      rack.add(blade);
    }
    g.add(rack);
    g.add(mesh(mergeParts([{ geo: bevelBar(0.06, 0.12, 1.8, 0.01), matrix: M(-0.88, 1.38, 0) }]), metal));
    addCrest(g, metalTier, "barracks", -1.0, 1.1, -0.45);
  } else if (type === "stable") {
    g.add(mesh(mergeParts([{ geo: bevelBar(2.6, 0.24, 2.0, 0.05), matrix: M(0.25, 0.12, 0), color: 0x94a3b8 }]), bank.stone));
    g.add(mesh(mergeParts([{ geo: bevelBar(1.6, 0.95, 1.8, 0.04), matrix: M(0.45, 0.72, 0), color: 0xa16207 }]), bank.timber));
    g.add(mesh(mergeParts([{ geo: prismGeometry(1.9, 0.75, 2.0), matrix: M(0.45, 1.2, 0, 0, Math.PI / 2, 0), color: roofColor }]), bank.timber));
    // Corral fence + hay bales
    const corral = [];
    for (let i = 0; i < 4; i += 1) corral.push({ geo: bevelBar(0.1, 0.55, 0.1, 0.015), matrix: M(-0.95, 0.4, -0.85 + i * 0.57), color: 0x854d0e });
    corral.push({ geo: bevelBar(0.06, 0.08, 1.8, 0.01), matrix: M(-0.95, 0.55, 0), color: 0xa16207 });
    corral.push({ geo: bevelBar(0.06, 0.08, 1.8, 0.01), matrix: M(-0.95, 0.32, 0), color: 0xa16207 });
    g.add(mesh(mergeParts(corral), bank.timber));
    g.add(
      mesh(
        mergeParts([
          { geo: blobGeometry(0.22, 1, 3, 0.15, { sy: 0.7 }), matrix: M(-0.45, 0.38, 0.6), color: 0xeab308 },
          { geo: blobGeometry(0.2, 1, 7, 0.15, { sy: 0.7 }), matrix: M(-0.4, 0.36, -0.55), color: 0xca8a04 }
        ]),
        bank.hide
      )
    );
    g.add(mesh(mergeParts([{ geo: bevelBar(0.1, 0.1, 2.0, 0.015), matrix: M(0.45, 1.97, 0) }]), metal));
    addCrest(g, metalTier, "stable", -0.37, 0.95, 0);
  } else if (type === "archery_range") {
    g.add(mesh(mergeParts([{ geo: bevelBar(2.4, 0.22, 2.2, 0.05), matrix: M(0, 0.11, 0), color: 0x94a3b8 }]), bank.stone));
    const posts = [];
    for (const [px, pz] of [[0.55, -0.8], [0.55, 0.8], [1.05, -0.8], [1.05, 0.8]]) posts.push({ geo: bevelBar(0.12, 1.25, 0.12, 0.02), matrix: M(px, 0.85, pz), color: 0x854d0e });
    posts.push({ geo: bevelBar(0.9, 0.5, 1.75, 0.03), matrix: M(0.8, 0.45, 0), color: 0x9a6a3c });
    g.add(mesh(mergeParts(posts), bank.timber));
    g.add(mesh(mergeParts([{ geo: prismGeometry(1.2, 0.55, 2.0), matrix: M(0.8, 1.45, 0, 0, Math.PI / 2, 0), color: roofColor }]), bank.timber));
    for (const tz of [-0.55, 0.55]) {
      const target = new THREE.Group();
      target.position.set(-0.75, 0.62, tz);
      target.add(mesh(mergeParts([{ geo: bevelBar(0.08, 0.5, 0.08, 0.01), matrix: M(0.1, -0.2, 0, 0, 0, 0.25), color: TIMBER }]), bank.timber));
      target.add(
        mesh(
          mergeParts([
            { geo: new THREE.CylinderGeometry(0.32, 0.32, 0.08, 16), matrix: M(0, 0.1, 0, 0, 0, Math.PI / 2), color: 0xf8fafc },
            { geo: new THREE.CylinderGeometry(0.22, 0.22, 0.09, 16), matrix: M(-0.005, 0.1, 0, 0, 0, Math.PI / 2), color: 0xdc2626 },
            { geo: new THREE.CylinderGeometry(0.1, 0.1, 0.1, 12), matrix: M(-0.01, 0.1, 0, 0, 0, Math.PI / 2), color: 0xfacc15 }
          ]),
          bank.hide
        )
      );
      g.add(target);
    }
    g.add(mesh(mergeParts([{ geo: bevelBar(0.95, 0.08, 0.1, 0.01), matrix: M(0.8, 1.22, -0.88) }]), metal));
    addCrest(g, metalTier, "archery", 0.33, 1.05, 0);
  } else {
    // Siege Workshop & Castle
    g.add(mesh(mergeParts([{ geo: bevelBar(2.5, 0.28, 2.2, 0.05), matrix: M(0, 0.14, 0), color: 0x94a3b8 }]), bank.stone));
    g.add(mesh(mergeParts([{ geo: bevelBar(1.7, 1.3, 1.9, 0.05), matrix: M(0.35, 0.93, 0), color: 0xcbd5e1 }]), bank.stone));
    g.add(mesh(mergeParts([{ geo: prismGeometry(2.0, 0.8, 2.1), matrix: M(0.35, 1.58, 0, 0, Math.PI / 2, 0), color: roofColor }]), bank.timber));
    const crane = new THREE.Group();
    crane.position.set(-0.75, 0.28, -0.7);
    crane.add(
      mesh(
        mergeParts([
          { geo: bevelBar(0.14, 2.0, 0.14, 0.02), matrix: M(0, 1.0, 0), color: 0x854d0e },
          { geo: bevelBar(1.4, 0.12, 0.12, 0.02), matrix: M(-0.45, 1.95, 0, 0, 0, -0.18), color: 0x854d0e },
          { geo: new THREE.CylinderGeometry(0.01, 0.01, 0.8, 4), matrix: M(-1.05, 1.62, 0), color: 0x1f2937 }
        ]),
        bank.timber
      )
    );
    g.add(crane);
    const wheel = mesh(gearGeometry(0.48, 0.12, 10), metal);
    wheel.position.set(-0.55, 0.85, 0.85);
    g.add(wheel);
    g.userData.spinner = wheel;
    g.add(mesh(mergeParts([{ geo: bevelBar(0.1, 0.1, 2.1, 0.015), matrix: M(0.35, 2.36, 0) }]), metal));
    addCrest(g, metalTier, "siege", -0.52, 1.1, 0);
  }
  if (Number(metalTier) >= 7) {
    // Dragon tier: gold trim banding
    add(g, mesh(new THREE.TorusGeometry(1.25, 0.04, 6, 30), gold, false)).rotation.x = Math.PI / 2;
    g.children[g.children.length - 1].position.y = 0.32;
  }
  g.traverse((o) => {
    if (o.isMesh) {
      o.castShadow = true;
      o.receiveShadow = true;
    }
  });
  return g;
}

/* ------------------------------------------------------------------------- */
/* 5 OSRS Weapons + polearm / bow / crossbow / javelin / hand cannon         */
/* ------------------------------------------------------------------------- */

function weaponGeos(weaponId) {
  return cg(`weapon:${weaponId}`, () => {
    if (weaponId === "dagger") {
      return {
        blade: mergeParts([{ geo: bevelBar(0.055, 0.24, 0.016, 0.005), matrix: M(0, 0.17, 0) }]),
        hilt: mergeParts([
          { geo: bevelBar(0.13, 0.03, 0.035, 0.008), matrix: M(0, 0.04, 0), color: 0xfacc15 },
          { geo: new THREE.CylinderGeometry(0.018, 0.02, 0.1, 6), matrix: M(0, -0.02, 0), color: LEATHER }
        ])
      };
    }
    if (weaponId === "scimitar") {
      const s = new THREE.Shape();
      s.moveTo(-0.025, 0);
      s.quadraticCurveTo(0.1, 0.22, 0.04, 0.48);
      s.lineTo(-0.02, 0.45);
      s.quadraticCurveTo(0.04, 0.22, -0.055, 0.02);
      s.closePath();
      const blade = new THREE.ExtrudeGeometry(s, { depth: 0.016, bevelEnabled: true, bevelThickness: 0.004, bevelSize: 0.004, bevelSegments: 1 });
      blade.translate(0, 0.05, -0.008);
      return {
        blade: mergeParts([{ geo: blade }]),
        hilt: mergeParts([
          { geo: bevelBar(0.15, 0.03, 0.04, 0.008), matrix: M(0, 0.045, 0), color: 0xfacc15 },
          { geo: new THREE.CylinderGeometry(0.02, 0.022, 0.12, 6), matrix: M(0, -0.025, 0), color: LEATHER }
        ])
      };
    }
    if (weaponId === "longsword") {
      return {
        blade: mergeParts([
          { geo: bevelBar(0.075, 0.62, 0.02, 0.006), matrix: M(0, 0.4, 0) },
          { geo: new THREE.CylinderGeometry(0.001, 0.038, 0.08, 4), matrix: M(0, 0.74, 0, 0, Math.PI / 4, 0) }
        ]),
        hilt: mergeParts([
          { geo: bevelBar(0.24, 0.035, 0.045, 0.01), matrix: M(0, 0.07, 0), color: 0xfacc15 },
          { geo: new THREE.CylinderGeometry(0.022, 0.024, 0.2, 6), matrix: M(0, -0.04, 0), color: LEATHER },
          { geo: blobGeometry(0.03, 0, 1, 0), matrix: M(0, -0.15, 0), color: 0xfacc15 }
        ])
      };
    }
    if (weaponId === "mace") {
      return {
        blade: mergeParts([
          { geo: blobGeometry(0.085, 1, 4, 0.08), matrix: M(0, 0.48, 0) },
          { geo: new THREE.OctahedronGeometry(0.05, 0), matrix: M(0.085, 0.48, 0, 0, 0, 0, 1.4, 0.6, 0.6) },
          { geo: new THREE.OctahedronGeometry(0.05, 0), matrix: M(-0.085, 0.48, 0, 0, 0, 0, 1.4, 0.6, 0.6) },
          { geo: new THREE.OctahedronGeometry(0.05, 0), matrix: M(0, 0.48, 0.085, 0, 0, 0, 0.6, 0.6, 1.4) },
          { geo: new THREE.OctahedronGeometry(0.05, 0), matrix: M(0, 0.57, 0, 0, 0, 0, 0.6, 1.4, 0.6) }
        ]),
        hilt: mergeParts([{ geo: new THREE.CylinderGeometry(0.022, 0.026, 0.48, 6), matrix: M(0, 0.2, 0), color: TIMBER }])
      };
    }
    if (weaponId === "battleaxe") {
      const half = new THREE.Shape();
      half.moveTo(0, -0.1);
      half.quadraticCurveTo(0.2, -0.16, 0.22, 0);
      half.quadraticCurveTo(0.2, 0.16, 0, 0.1);
      half.closePath();
      const headR = new THREE.ExtrudeGeometry(half, { depth: 0.02, bevelEnabled: true, bevelThickness: 0.005, bevelSize: 0.005, bevelSegments: 1 });
      headR.translate(0.02, 0.62, -0.01);
      const headL = headR.clone();
      headL.applyMatrix4(new THREE.Matrix4().makeScale(-1, 1, 1));
      return {
        blade: mergeParts([{ geo: headR }, { geo: headL }]),
        hilt: mergeParts([{ geo: new THREE.CylinderGeometry(0.022, 0.026, 0.82, 6), matrix: M(0, 0.33, 0), color: TIMBER }])
      };
    }
    if (weaponId === "polearm") {
      return {
        blade: mergeParts([
          { geo: new THREE.CylinderGeometry(0.001, 0.04, 0.26, 4), matrix: M(0, 1.28, 0, 0, Math.PI / 4, 0) },
          { geo: bevelBar(0.16, 0.12, 0.016, 0.004), matrix: M(0.08, 1.12, 0) }
        ]),
        hilt: mergeParts([{ geo: new THREE.CylinderGeometry(0.02, 0.022, 1.3, 6), matrix: M(0, 0.5, 0), color: TIMBER }])
      };
    }
    return weaponGeos("scimitar");
  });
}

export function buildOsrsWeaponMesh(weaponId = "scimitar", metalTier = 1) {
  const geos = weaponGeos(weaponId);
  const g = new THREE.Group();
  g.add(mesh(geos.blade, getOsrsMetalMaterial(metalTier)));
  g.add(mesh(geos.hilt, plainVertexMat()));
  if (Number(metalTier) >= 7) {
    const trim = mesh(cg("dragonTrim", () => new THREE.TorusGeometry(0.035, 0.01, 4, 10)), getOsrsGoldTrimMaterial(), false);
    trim.rotation.x = Math.PI / 2;
    trim.position.y = 0.09;
    g.add(trim);
  }
  return g;
}

let _vertexMat = null;
function plainVertexMat() {
  if (!_vertexMat) _vertexMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.75, metalness: 0.15 });
  return _vertexMat;
}

function rangedWeaponMesh(kind, metalTier) {
  const metal = getOsrsMetalMaterial(metalTier);
  const g = new THREE.Group();
  if (kind === "bow") {
    add(g, mesh(cg("bowArc", () => new THREE.TorusGeometry(0.26, 0.02, 5, 14, Math.PI)), plainMat(TIMBER, 0.7), true)).rotation.z = -Math.PI / 2;
    g.add(mesh(cg("bowString", () => new THREE.CylinderGeometry(0.004, 0.004, 0.52, 3)), plainMat(0xf8fafc, 0.6), false));
    add(g, mesh(cg("bowGrip", () => bevelBar(0.05, 0.08, 0.05, 0.01)), metal)).position.x = 0.26;
  } else if (kind === "crossbow") {
    g.add(mesh(cg("xbStock", () => bevelBar(0.06, 0.06, 0.55, 0.01)), plainMat(TIMBER, 0.7)));
    const arc = mesh(cg("xbArc", () => new THREE.TorusGeometry(0.22, 0.02, 5, 12, Math.PI)), metal);
    arc.rotation.x = -Math.PI / 2;
    arc.position.z = 0.24;
    g.add(arc);
  } else if (kind === "javelin") {
    add(g, mesh(cg("javShaft", () => new THREE.CylinderGeometry(0.014, 0.014, 0.85, 5)), plainMat(TIMBER, 0.7))).rotation.x = Math.PI / 2;
    const tip = mesh(cg("javTip", () => new THREE.CylinderGeometry(0.001, 0.03, 0.14, 4)), metal);
    tip.rotation.x = Math.PI / 2;
    tip.position.z = 0.48;
    g.add(tip);
  } else if (kind === "cannon") {
    const tube = mesh(cg("hcTube", () => new THREE.CylinderGeometry(0.04, 0.05, 0.62, 8)), metal);
    tube.rotation.x = Math.PI / 2;
    tube.position.z = 0.15;
    g.add(tube);
    add(g, mesh(cg("hcStock", () => bevelBar(0.06, 0.08, 0.3, 0.01)), plainMat(TIMBER, 0.7))).position.z = -0.18;
  } else {
    g.add(mesh(cg("sling", () => new THREE.TorusGeometry(0.1, 0.012, 4, 10)), plainMat(LEATHER, 0.8)));
  }
  return g;
}

/* ------------------------------------------------------------------------- */
/* Articulated AoE2 troops                                                    */
/* ------------------------------------------------------------------------- */

function humanoid({ metalTier, cloth = 0xb91c1c, light = false, plume = false, eagle = false }) {
  const metal = getOsrsMetalMaterial(metalTier);
  const g = new THREE.Group();
  const torso = mesh(cg("h_torso", () => bevelBar(0.34, 0.38, 0.24, 0.04)), light ? plainMat(LEATHER, 0.8) : metal);
  torso.position.y = 0.52;
  g.add(torso);
  const tabard = mesh(cg("h_tabard", () => bevelBar(0.36, 0.2, 0.26, 0.03)), plainMat(cloth, 0.85));
  tabard.position.y = 0.36;
  g.add(tabard);
  const head = mesh(cg("h_head", () => blobGeometry(0.13, 1, 2, 0.04)), plainMat(SKIN, 0.7));
  head.position.y = 0.82;
  g.add(head);
  if (eagle) {
    const crest = mesh(
      cg("h_eagle", () =>
        mergeParts([
          { geo: blobGeometry(0.16, 1, 4, 0.08, { sy: 0.7 }), matrix: M(0, 0.9, -0.02), color: 0xfacc15 },
          { geo: bevelBar(0.05, 0.3, 0.12, 0.01), matrix: M(0, 1.05, -0.12, -0.5, 0, 0), color: 0x16a34a },
          { geo: bevelBar(0.05, 0.26, 0.1, 0.01), matrix: M(0.08, 1.02, -0.1, -0.4, 0, -0.3), color: 0xdc2626 }
        ])
      ),
      plainVertexMat()
    );
    g.add(crest);
  } else {
    const helm = mesh(cg("h_helm", () => blobGeometry(0.155, 1, 2, 0.03, { sy: 0.85 })), metal);
    helm.position.y = 0.87;
    g.add(helm);
    if (plume) {
      const pl = mesh(cg("h_plume", () => bevelBar(0.05, 0.12, 0.26, 0.015)), plainMat(cloth, 0.8));
      pl.position.set(0, 1.03, -0.02);
      g.add(pl);
    }
  }
  const legGeo = cg("h_leg", () => bevelBar(0.11, 0.28, 0.12, 0.02));
  const legL = new THREE.Group();
  legL.position.set(-0.09, 0.3, 0);
  add(legL, mesh(legGeo, light ? plainMat(0x3f2a1a, 0.85) : metal)).position.y = -0.14;
  const legR = new THREE.Group();
  legR.position.set(0.09, 0.3, 0);
  add(legR, mesh(legGeo, light ? plainMat(0x3f2a1a, 0.85) : metal)).position.y = -0.14;
  g.add(legL, legR);
  const armGeo = cg("h_arm", () => bevelBar(0.09, 0.26, 0.09, 0.02));
  const leftArm = new THREE.Group();
  leftArm.position.set(-0.22, 0.64, 0);
  add(leftArm, mesh(armGeo, metal)).position.y = -0.12;
  const rightArm = new THREE.Group();
  rightArm.position.set(0.22, 0.64, 0);
  add(rightArm, mesh(armGeo, metal)).position.y = -0.12;
  g.add(leftArm, rightArm);
  return { g, legL, legR, leftArm, rightArm, metal };
}

function attachShield(arm, metalTier) {
  const sh = mesh(cg("h_shield", () => bevelBar(0.06, 0.36, 0.3, 0.02)), getOsrsMetalMaterial(metalTier));
  sh.position.set(-0.05, -0.18, 0.1);
  arm.add(sh);
  if (Number(metalTier) >= 7) {
    const boss = mesh(cg("h_shieldBoss", () => blobGeometry(0.05, 0, 3, 0)), getOsrsGoldTrimMaterial(), false);
    boss.position.set(-0.09, -0.18, 0.1);
    arm.add(boss);
  }
}

function attachMeleeWeapon(arm, weaponId, metalTier) {
  const w = buildOsrsWeaponMesh(weaponId, metalTier);
  w.position.set(0, -0.26, 0.04);
  w.rotation.x = weaponId === "polearm" ? 0.15 : 1.1;
  if (weaponId === "polearm") w.position.y = -0.6;
  arm.add(w);
  return w;
}

function quadruped(kind, metalTier) {
  const g = new THREE.Group();
  const metal = getOsrsMetalMaterial(metalTier);
  const spec = {
    horse: { color: 0x7c4a2b, body: [0.34, 0.75, 1.65], legLen: 0.52, legW: 0.08, bodyY: 0.78, neck: true },
    camel: { color: 0xc8a165, body: [0.34, 0.75, 1.7], legLen: 0.72, legW: 0.08, bodyY: 1.0, neck: true, hump: true },
    elephant: { color: 0x8b8f96, body: [0.62, 0.85, 1.35], legLen: 0.62, legW: 0.18, bodyY: 1.15, elephant: true }
  }[kind];
  const body = mesh(
    cg(`q_body_${kind}`, () => {
      const parts = [{ geo: blobGeometry(spec.body[0], 1, 3, 0.06), matrix: M(0, spec.bodyY, 0, 0, 0, 0, 1, spec.body[1], spec.body[2]), color: spec.color }];
      if (spec.neck) {
        parts.push({ geo: bevelBar(0.16, 0.5, 0.2, 0.04), matrix: M(0, spec.bodyY + 0.32, 0.52, 0.55, 0, 0), color: spec.color });
        parts.push({ geo: bevelBar(0.15, 0.18, 0.36, 0.04), matrix: M(0, spec.bodyY + 0.55, 0.78, 0.15, 0, 0), color: spec.color });
        parts.push({ geo: bevelBar(0.04, 0.24, 0.18, 0.01), matrix: M(0, spec.bodyY + 0.5, 0.45, 0.5, 0, 0), color: 0x1f130b });
      }
      if (spec.hump) parts.push({ geo: blobGeometry(0.22, 1, 5, 0.1, { sy: 0.8 }), matrix: M(0, spec.bodyY + 0.3, -0.08), color: spec.color });
      if (spec.elephant) {
        parts.push({ geo: blobGeometry(0.36, 1, 6, 0.06), matrix: M(0, spec.bodyY + 0.2, 0.72), color: spec.color });
        parts.push({ geo: new THREE.CylinderGeometry(0.06, 0.11, 0.8, 7), matrix: M(0, spec.bodyY - 0.25, 1.0, 0.25, 0, 0), color: spec.color });
        parts.push({ geo: new THREE.CylinderGeometry(0.01, 0.04, 0.42, 5), matrix: M(0.16, spec.bodyY - 0.05, 0.98, 1.2, 0, 0), color: 0xf8fafc });
        parts.push({ geo: new THREE.CylinderGeometry(0.01, 0.04, 0.42, 5), matrix: M(-0.16, spec.bodyY - 0.05, 0.98, 1.2, 0, 0), color: 0xf8fafc });
        parts.push({ geo: blobGeometry(0.22, 1, 9, 0.1, { sy: 0.3 }), matrix: M(0.34, spec.bodyY + 0.25, 0.65, 0, 0, 0.4), color: 0x9ca3af });
        parts.push({ geo: blobGeometry(0.22, 1, 9, 0.1, { sy: 0.3 }), matrix: M(-0.34, spec.bodyY + 0.25, 0.65, 0, 0, -0.4), color: 0x9ca3af });
      }
      return mergeParts(parts);
    }),
    null
  );
  body.material = hideMat();
  g.add(body);
  // OSRS metal barding / howdah plating
  const barding = mesh(
    cg(`q_bard_${kind}`, () =>
      spec.elephant
        ? mergeParts([
            { geo: bevelBar(0.95, 0.5, 0.9, 0.05), matrix: M(0, spec.bodyY + 0.75, -0.05) },
            { geo: bevelBar(1.05, 0.08, 1.0, 0.02), matrix: M(0, spec.bodyY + 0.5, -0.05) }
          ])
        : mergeParts([
            { geo: blobGeometry(spec.body[0] * 1.06, 1, 3, 0.02, { sy: 0.55 }), matrix: M(0, spec.bodyY + 0.08, 0, 0, 0, 0, 1.02, 1, spec.body[2] * 0.82) },
            { geo: bevelBar(0.2, 0.16, 0.3, 0.03), matrix: M(0, spec.bodyY + 0.58, 0.8, 0.15, 0, 0) }
          ])
    ),
    metal
  );
  g.add(barding);
  const legs = [];
  const legGeo = cg(`q_leg_${kind}`, () => bevelBar(spec.legW, spec.legLen, spec.legW, 0.02));
  const legMat = plainMat(spec.color, 0.85);
  const zx = spec.elephant ? 0.38 : 0.42;
  for (const [lx, lz] of [[-0.17, zx], [0.17, zx], [-0.17, -zx], [0.17, -zx]]) {
    const pivot = new THREE.Group();
    pivot.position.set(lx * (spec.elephant ? 1.6 : 1), spec.bodyY - 0.1, lz);
    const leg = mesh(legGeo, legMat);
    leg.position.y = -spec.legLen * 0.5;
    pivot.add(leg);
    g.add(pivot);
    legs.push(pivot);
  }
  return { g, legs, riderY: spec.elephant ? spec.bodyY + 1.05 : spec.bodyY + 0.42 };
}

export function buildTroopMesh(stats, bank) {
  const tier = stats.metalTier || 1;
  const age = stats.ageIndex || 0;
  const line = stats.lineId;
  const root = new THREE.Group();
  const ud = { role: stats.role, lineId: line, legs: [], quadLegs: [], weaponArm: null, bowArm: null };

  if (stats.role === "siege") {
    const sg = buildSiegeMesh(line, tier, bank);
    root.add(sg);
    Object.assign(ud, sg.userData);
    root.userData = ud;
    return root;
  }

  let riderParent = root;
  let riderOffset = 0;
  if (stats.mount) {
    const q = quadruped(stats.mount, tier);
    root.add(q.g);
    ud.quadLegs = q.legs;
    riderParent = new THREE.Group();
    riderParent.position.y = q.riderY - 0.3;
    riderParent.scale.setScalar(stats.mount === "elephant" ? 0.85 : 0.95);
    root.add(riderParent);
    riderOffset = 1;
  }

  const clothByBuilding = { barracks: 0xb91c1c, stable: 0x1d4ed8, archery_range: 0x15803d };
  const h = humanoid({
    metalTier: tier,
    cloth: clothByBuilding[stats.building] || 0xb91c1c,
    light: stats.role === "ranged" && !stats.mount && line !== "hand_cannoneer" ? true : line === "eagle",
    plume: age >= 1 && line !== "eagle",
    eagle: line === "eagle"
  });
  riderParent.add(h.g);
  if (riderOffset) {
    h.legL.rotation.x = -1.1;
    h.legR.rotation.x = -1.1;
    h.legL.rotation.z = 0.35;
    h.legR.rotation.z = -0.35;
  } else {
    ud.legs = [h.legL, h.legR];
  }

  if (stats.projectile) {
    const kind =
      line === "skirmisher" ? "javelin" : line === "hand_cannoneer" ? "cannon" : line === "slinger" ? "sling" : line === "archer" && age >= 1 ? "crossbow" : "bow";
    const rw = rangedWeaponMesh(kind, tier);
    rw.position.set(0, -0.26, 0.12);
    if (kind === "bow") rw.rotation.y = Math.PI / 2;
    h.rightArm.add(rw);
    h.rightArm.rotation.x = -1.2;
    h.leftArm.rotation.x = -1.0;
    ud.bowArm = h.rightArm;
    if (line === "skirmisher") attachShield(h.leftArm, tier);
  } else {
    const weaponId = stats.weaponForm === "polearm" ? "polearm" : stats.weaponId || "scimitar";
    attachMeleeWeapon(h.rightArm, weaponId, tier);
    if (weaponId !== "longsword" && weaponId !== "battleaxe" && weaponId !== "polearm") attachShield(h.leftArm, tier);
    ud.weaponArm = h.rightArm;
  }
  root.scale.setScalar(stats.mount === "elephant" ? 1.05 : 1.15);
  root.traverse((o) => {
    if (o.isMesh) o.castShadow = true;
  });
  root.userData = ud;
  return root;
}

/* ------------------------------------------------------------------------- */
/* Siege engines                                                              */
/* ------------------------------------------------------------------------- */

function wheel(radius, metal) {
  const w = new THREE.Group();
  add(w, mesh(cg(`wheel:${radius}`, () => new THREE.CylinderGeometry(radius, radius, 0.1, 12)), plainMat(0x5b3a1a, 0.8))).rotation.z = Math.PI / 2;
  add(w, mesh(cg(`wheelRim:${radius}`, () => new THREE.TorusGeometry(radius, 0.025, 4, 14)), metal)).rotation.y = Math.PI / 2;
  return w;
}

function buildSiegeMesh(line, tier, bank) {
  const g = new THREE.Group();
  const metal = getOsrsMetalMaterial(tier);
  const ud = { wheels: [] };
  const addWheels = (positions, r) => {
    for (const [x, y, z] of positions) {
      const w = wheel(r, metal);
      w.position.set(x, y, z);
      g.add(w);
      ud.wheels.push(w);
    }
  };

  if (line === "battering_ram") {
    g.add(
      mesh(
        cg("ram_house", () =>
          mergeParts([
            { geo: bevelBar(0.9, 0.12, 1.7, 0.02), matrix: M(0, 0.32, 0), color: 0x7c4a1e },
            { geo: bevelBar(0.1, 0.6, 0.1, 0.02), matrix: M(0.4, 0.62, 0.75), color: 0x5b3a1a },
            { geo: bevelBar(0.1, 0.6, 0.1, 0.02), matrix: M(-0.4, 0.62, 0.75), color: 0x5b3a1a },
            { geo: bevelBar(0.1, 0.6, 0.1, 0.02), matrix: M(0.4, 0.62, -0.75), color: 0x5b3a1a },
            { geo: bevelBar(0.1, 0.6, 0.1, 0.02), matrix: M(-0.4, 0.62, -0.75), color: 0x5b3a1a },
            { geo: bevelBar(0.62, 0.06, 1.8, 0.02), matrix: M(0.24, 1.05, 0, 0, 0, -0.62), color: 0x92400e },
            { geo: bevelBar(0.62, 0.06, 1.8, 0.02), matrix: M(-0.24, 1.05, 0, 0, 0, 0.62), color: 0x92400e }
          ])
        ),
        bank.timber
      )
    );
    g.add(mesh(cg("ram_plates", () => mergeParts([{ geo: bevelBar(0.04, 0.3, 1.6, 0.01), matrix: M(0.45, 1.05, 0, 0, 0, -0.62) }, { geo: bevelBar(0.04, 0.3, 1.6, 0.01), matrix: M(-0.45, 1.05, 0, 0, 0, 0.62) }])), metal));
    const ram = new THREE.Group();
    ram.position.set(0, 0.62, 0);
    add(ram, mesh(cg("ram_log", () => new THREE.CylinderGeometry(0.11, 0.12, 1.9, 8)), plainMat(0x6b4423, 0.8))).rotation.x = Math.PI / 2;
    const head = mesh(cg("ram_head", () => blobGeometry(0.17, 1, 3, 0.1, { sy: 1 })), metal);
    head.position.z = 1.02;
    ram.add(head);
    g.add(ram);
    ud.ramHead = ram;
    const flags = new THREE.Group();
    flags.position.set(0, 1.5, -0.6);
    for (let i = 0; i < 3; i += 1) {
      const f = mesh(cg("ram_flag", () => bevelBar(0.02, 0.22, 0.16, 0.005)), plainMat(0xfacc15, 0.6, 0, 0xf59e0b, 0.4), false);
      f.position.set(-0.2 + i * 0.2, 0, 0);
      f.visible = false;
      flags.add(f);
    }
    g.add(flags);
    ud.garrisonFlags = flags.children;
    addWheels([[0.5, 0.22, 0.55], [-0.5, 0.22, 0.55], [0.5, 0.22, -0.55], [-0.5, 0.22, -0.55]], 0.22);
  } else if (line === "scorpion") {
    g.add(mesh(cg("sc_frame", () => mergeParts([{ geo: bevelBar(0.7, 0.12, 1.1, 0.02), matrix: M(0, 0.35, 0), color: 0x7c4a1e }, { geo: bevelBar(0.12, 0.45, 0.12, 0.02), matrix: M(0, 0.6, 0), color: 0x5b3a1a }])), bank.timber));
    const arm = new THREE.Group();
    arm.position.set(0, 0.85, 0);
    arm.add(mesh(cg("sc_stock", () => bevelBar(0.1, 0.1, 1.1, 0.02)), plainMat(0x7c4a1e, 0.8)));
    add(arm, mesh(cg("sc_bow", () => new THREE.TorusGeometry(0.42, 0.035, 5, 14, Math.PI)), metal)).rotation.x = -Math.PI / 2;
    arm.children[1].position.z = 0.35;
    add(arm, mesh(cg("sc_bolt", () => new THREE.CylinderGeometry(0.02, 0.02, 0.9, 5)), metal)).rotation.x = Math.PI / 2;
    g.add(arm);
    ud.arm = arm;
    addWheels([[0.42, 0.2, 0.35], [-0.42, 0.2, 0.35], [0.42, 0.2, -0.35], [-0.42, 0.2, -0.35]], 0.2);
  } else if (line === "mangonel") {
    g.add(mesh(cg("mg_frame", () => mergeParts([{ geo: bevelBar(0.8, 0.14, 1.3, 0.02), matrix: M(0, 0.35, 0), color: 0x7c4a1e }, { geo: bevelBar(0.1, 0.55, 0.1, 0.02), matrix: M(0.3, 0.68, 0.1), color: 0x5b3a1a }, { geo: bevelBar(0.1, 0.55, 0.1, 0.02), matrix: M(-0.3, 0.68, 0.1), color: 0x5b3a1a }, { geo: new THREE.CylinderGeometry(0.12, 0.12, 0.62, 10), matrix: M(0, 0.48, 0.1, 0, 0, Math.PI / 2), color: 0x92400e }])), bank.timber));
    const arm = new THREE.Group();
    arm.position.set(0, 0.5, 0.1);
    add(arm, mesh(cg("mg_beam", () => bevelBar(0.1, 1.1, 0.1, 0.02)), plainMat(0x7c4a1e, 0.8))).position.y = 0.5;
    const bucket = mesh(cg("mg_bucket", () => blobGeometry(0.15, 1, 2, 0.05, { sy: 0.6 })), metal);
    bucket.position.y = 1.05;
    arm.add(bucket);
    arm.rotation.x = -1.2;
    g.add(arm);
    ud.arm = arm;
    ud.armRest = -1.2;
    addWheels([[0.48, 0.22, 0.45], [-0.48, 0.22, 0.45], [0.48, 0.22, -0.45], [-0.48, 0.22, -0.45]], 0.22);
  } else if (line === "siege_tower") {
    g.add(mesh(cg("st_body", () => mergeParts([{ geo: bevelBar(1.1, 2.5, 1.1, 0.04), matrix: M(0, 1.45, 0), color: 0x92400e }, { geo: bevelBar(1.3, 0.14, 1.3, 0.03), matrix: M(0, 2.75, 0), color: 0x7c4a1e }])), bank.timber));
    g.add(mesh(cg("st_plates", () => mergeParts([{ geo: bevelBar(1.14, 0.1, 1.14, 0.01), matrix: M(0, 0.9, 0) }, { geo: bevelBar(1.14, 0.1, 1.14, 0.01), matrix: M(0, 1.8, 0) }, { geo: bevelBar(0.05, 0.9, 0.6, 0.01), matrix: M(0, 2.2, 0.57) }])), metal));
    addWheels([[0.58, 0.25, 0.4], [-0.58, 0.25, 0.4], [0.58, 0.25, -0.4], [-0.58, 0.25, -0.4]], 0.25);
  } else {
    // Trebuchet: packable timber frame + swinging counterweight arm
    g.add(mesh(cg("tb_base", () => mergeParts([{ geo: bevelBar(0.16, 0.16, 2.6, 0.02), matrix: M(0.45, 0.25, 0), color: 0x7c4a1e }, { geo: bevelBar(0.16, 0.16, 2.6, 0.02), matrix: M(-0.45, 0.25, 0), color: 0x7c4a1e }, { geo: bevelBar(1.05, 0.14, 0.16, 0.02), matrix: M(0, 0.25, 1.1), color: 0x7c4a1e }, { geo: bevelBar(1.05, 0.14, 0.16, 0.02), matrix: M(0, 0.25, -1.1), color: 0x7c4a1e }])), bank.timber));
    const frame = new THREE.Group();
    frame.position.y = 0.3;
    frame.add(mesh(cg("tb_frame", () => mergeParts([{ geo: bevelBar(0.12, 2.0, 0.12, 0.02), matrix: M(0.45, 0.95, 0.35, -0.32, 0, 0), color: 0x5b3a1a }, { geo: bevelBar(0.12, 2.0, 0.12, 0.02), matrix: M(0.45, 0.95, -0.35, 0.32, 0, 0), color: 0x5b3a1a }, { geo: bevelBar(0.12, 2.0, 0.12, 0.02), matrix: M(-0.45, 0.95, 0.35, -0.32, 0, 0), color: 0x5b3a1a }, { geo: bevelBar(0.12, 2.0, 0.12, 0.02), matrix: M(-0.45, 0.95, -0.35, 0.32, 0, 0), color: 0x5b3a1a }])), bank.timber));
    const arm = new THREE.Group();
    arm.position.set(0, 1.85, 0);
    add(arm, mesh(cg("tb_arm", () => bevelBar(0.12, 0.12, 3.2, 0.02)), plainMat(0x6b4423, 0.8))).position.z = 0.55;
    const cw = mesh(cg("tb_cw", () => bevelBar(0.55, 0.5, 0.5, 0.04)), metal);
    cw.position.set(0, -0.3, -1.0);
    arm.add(cw);
    const sling = mesh(cg("tb_sling", () => blobGeometry(0.12, 1, 7, 0.05, { sy: 0.6 })), plainMat(LEATHER, 0.8));
    sling.position.set(0, 0, 2.1);
    arm.add(sling);
    frame.add(arm);
    g.add(frame);
    ud.frame = frame;
    ud.arm = arm;
    addWheels([[0.55, 0.2, 0.9], [-0.55, 0.2, 0.9], [0.55, 0.2, -0.9], [-0.55, 0.2, -0.9]], 0.2);
  }
  g.traverse((o) => {
    if (o.isMesh) o.castShadow = true;
  });
  g.userData = ud;
  return g;
}

/* ------------------------------------------------------------------------- */
/* Parachuting soldier (non-violent defeat)                                  */
/* ------------------------------------------------------------------------- */

export function buildParachuteSoldierMesh() {
  const g = new THREE.Group();
  const h = humanoid({ metalTier: 1, cloth: 0x1d4ed8 });
  h.g.scale.setScalar(0.8);
  g.add(h.g);
  const canopy = mesh(
    cg("chute", () => new THREE.SphereGeometry(0.55, 14, 8, 0, Math.PI * 2, 0, Math.PI * 0.52)),
    new THREE.MeshStandardMaterial({ color: 0xf43f5e, side: THREE.DoubleSide, roughness: 0.7 }),
    false
  );
  canopy.position.y = 1.35;
  g.add(canopy);
  return g;
}

/* ------------------------------------------------------------------------- */
/* Alien / Robot invaders                                                     */
/* ------------------------------------------------------------------------- */

export function buildInvaderMesh(type, bank) {
  const g = new THREE.Group();
  if (type === "scout") {
    g.add(mesh(cg("inv_scout", () => mergeParts([{ geo: blobGeometry(0.3, 2, 4, 0.08, { sy: 0.8 }), matrix: M(0, 0.36, 0), color: 0x38bdf8 }, { geo: bevelBar(0.18, 0.12, 0.26, 0.02), matrix: M(0, 0.44, 0.22), color: 0x0f172a }])), bank.iron));
    const wl = mesh(cg("inv_wheel", () => new THREE.CylinderGeometry(0.15, 0.15, 0.1, 10)), bank.brass);
    wl.rotation.z = Math.PI / 2;
    wl.position.set(-0.28, 0.15, 0);
    const wr = wl.clone();
    wr.position.x = 0.28;
    const ant = mesh(cg("inv_ant", () => new THREE.CylinderGeometry(0.02, 0.02, 0.3, 6)), bank.glowCrimson);
    ant.position.set(0, 0.72, 0);
    g.add(wl, wr, ant);
    g.userData = { wheelL: wl, wheelR: wr, antenna: ant };
  } else if (type === "saucer") {
    g.add(mesh(cg("inv_saucer", () => mergeParts([{ geo: new THREE.CylinderGeometry(0.5, 0.6, 0.18, 16), matrix: M(0, 0, 0), color: 0x94a3b8 }, { geo: blobGeometry(0.26, 2, 2, 0.05, { sy: 0.85 }), matrix: M(0, 0.13, 0), color: 0x22d3ee }])), bank.iron));
    const ring = mesh(cg("inv_beam", () => new THREE.TorusGeometry(0.36, 0.04, 8, 20)), bank.glowCyan, false);
    ring.rotation.x = Math.PI / 2;
    ring.position.y = -0.28;
    g.add(ring);
    g.userData = { rim: ring };
  } else if (type === "brute") {
    g.add(mesh(cg("inv_brute", () => mergeParts([{ geo: bevelBar(0.66, 0.76, 0.5, 0.05), matrix: M(0, 0.66, 0), color: 0x64748b }, { geo: bevelBar(0.38, 0.3, 0.36, 0.04), matrix: M(0, 1.14, 0), color: 0x94a3b8 }])), bank.iron));
    const grate = mesh(cg("inv_grate", () => bevelBar(0.36, 0.28, 0.08, 0.015)), bank.glowCrimson, false);
    grate.position.set(0, 0.68, 0.26);
    const armGeo = cg("inv_barm", () => bevelBar(0.2, 0.55, 0.2, 0.03));
    const armL = mesh(armGeo, bank.brass);
    armL.position.set(-0.45, 0.62, 0.12);
    const armR = mesh(armGeo, bank.brass);
    armR.position.set(0.45, 0.62, 0.12);
    const legGeo = cg("inv_bleg", () => bevelBar(0.22, 0.34, 0.24, 0.03));
    const legL = mesh(legGeo, bank.iron);
    legL.position.set(-0.19, 0.17, 0);
    const legR = mesh(legGeo, bank.iron);
    legR.position.set(0.19, 0.17, 0);
    g.add(grate, armL, armR, legL, legR);
    g.userData = { armL, armR, legL, legR };
  } else if (type === "siege_walker") {
    g.add(mesh(cg("inv_sw_body", () => mergeParts([{ geo: blobGeometry(0.6, 1, 8, 0.08, { sy: 0.6 }), matrix: M(0, 1.15, 0), color: 0x475569 }, { geo: bevelBar(0.9, 0.2, 0.9, 0.04), matrix: M(0, 0.95, 0), color: 0x334155 }])), bank.iron));
    const cannon = mesh(cg("inv_sw_gun", () => new THREE.CylinderGeometry(0.1, 0.14, 0.9, 10)), bank.brass);
    cannon.rotation.x = Math.PI / 2;
    cannon.position.set(0, 1.25, 0.55);
    g.add(cannon);
    const eye = mesh(cg("inv_sw_eye", () => bevelBar(0.4, 0.1, 0.08, 0.01)), bank.glowViolet, false);
    eye.position.set(0, 1.35, 0.52);
    g.add(eye);
    const legs = [];
    const legGeo = cg("inv_sw_leg", () => bevelBar(0.12, 1.0, 0.12, 0.02));
    for (const [lx, lz] of [[0.5, 0.45], [-0.5, 0.45], [0.5, -0.45], [-0.5, -0.45]]) {
      const pivot = new THREE.Group();
      pivot.position.set(lx, 0.95, lz);
      const leg = mesh(legGeo, bank.iron);
      leg.position.y = -0.48;
      leg.rotation.z = lx > 0 ? -0.3 : 0.3;
      pivot.add(leg);
      g.add(pivot);
      legs.push(pivot);
    }
    g.userData = { walkerLegs: legs, cannon };
  } else {
    g.add(mesh(cg("inv_boss", () => mergeParts([{ geo: bevelBar(1.3, 1.25, 0.95, 0.08), matrix: M(0, 1.15, 0), color: 0x334155 }, { geo: bevelBar(0.75, 0.5, 0.68, 0.06), matrix: M(0, 1.95, 0.05), color: 0x475569 }, { geo: new THREE.CylinderGeometry(0.22, 0.26, 0.72, 10), matrix: M(-0.78, 1.55, 0.2, Math.PI / 2 - 0.15, 0, 0), color: 0xf59e0b }, { geo: new THREE.CylinderGeometry(0.22, 0.26, 0.72, 10), matrix: M(0.78, 1.55, 0.2, Math.PI / 2 - 0.15, 0, 0), color: 0xf59e0b }])), bank.iron));
    const visor = mesh(cg("inv_boss_visor", () => bevelBar(0.58, 0.16, 0.1, 0.02)), bank.glowCrimson, false);
    visor.position.set(0, 1.95, 0.38);
    const radar = mesh(cg("inv_boss_radar", () => new THREE.TorusGeometry(0.28, 0.04, 8, 16)), bank.glowGold, false);
    radar.position.set(0, 2.38, -0.05);
    const legGeo = cg("inv_boss_leg", () => bevelBar(0.34, 0.56, 0.4, 0.04));
    const legL = mesh(legGeo, bank.iron);
    legL.position.set(-0.38, 0.28, 0);
    const legR = mesh(legGeo, bank.iron);
    legR.position.set(0.38, 0.28, 0);
    const spotlight = new THREE.Mesh(
      cg("inv_boss_spot", () => new THREE.CylinderGeometry(0.35, 1.8, 5.2, 18, 1, true)),
      new THREE.MeshBasicMaterial({ color: 0xfda4af, transparent: true, opacity: 0.18, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide })
    );
    spotlight.position.y = 2.6;
    g.add(visor, radar, legL, legR, spotlight);
    g.scale.setScalar(1.3);
    g.userData = { radar, legL, legR, spotlight };
  }
  return g;
}

/* ------------------------------------------------------------------------- */
/* 4-Stage Destructible AoE2 Castle Keep                                      */
/* ------------------------------------------------------------------------- */

export function buildDestructibleCitadel(className, bannerColor, shared, bank) {
  const g = new THREE.Group();
  const rand = (() => {
    let s = 12345;
    return () => {
      s = (s * 16807) % 2147483647;
      return s / 2147483647;
    };
  })();

  // Core masonry (always visible)
  const core = mesh(
    mergeParts([
      { geo: bevelBar(7.6, 0.32, 8.0, 0.06), matrix: M(0, 0.16, 0), color: 0x94a3b8 },
      { geo: bevelBar(5.4, 2.0, 0.6, 0.05), matrix: M(0.1, 1.3, -2.9), color: 0xd4d4d8 },
      { geo: bevelBar(5.4, 2.0, 0.6, 0.05), matrix: M(0.1, 1.3, 2.9), color: 0xd4d4d8 },
      { geo: bevelBar(0.6, 2.0, 5.4, 0.05), matrix: M(2.75, 1.3, 0), color: 0xd4d4d8 },
      { geo: bevelBar(0.6, 2.0, 1.7, 0.05), matrix: M(-2.6, 1.3, 2.0), color: 0xd4d4d8 },
      { geo: bevelBar(2.7, 3.8, 2.9, 0.06), matrix: M(0.6, 2.2, 0), color: 0xe4e4e7 },
      { geo: bevelBar(1.15, 3.0, 1.0, 0.05), matrix: M(-2.95, 1.6, -0.95), color: 0xd4d4d8 },
      { geo: bevelBar(1.15, 3.0, 1.0, 0.05), matrix: M(-2.95, 1.6, 0.95), color: 0xd4d4d8 },
      { geo: bevelBar(1.15, 0.8, 0.95, 0.05), matrix: M(-2.95, 2.7, 0), color: 0xc4c4c8 },
      { geo: new THREE.CylinderGeometry(0.8, 0.9, 4.0, 12), matrix: M(-2.7, 2.1, -2.9), color: 0xe4e4e7 },
      { geo: new THREE.CylinderGeometry(0.8, 0.9, 4.0, 12), matrix: M(-2.7, 2.1, 2.9), color: 0xe4e4e7 },
      { geo: new THREE.CylinderGeometry(0.8, 0.9, 4.0, 12), matrix: M(2.8, 2.1, -2.9), color: 0xe4e4e7 },
      { geo: new THREE.CylinderGeometry(0.8, 0.9, 4.0, 12), matrix: M(2.8, 2.1, 2.9), color: 0xe4e4e7 }
    ]),
    bank.stone
  );
  core.receiveShadow = true;
  g.add(core);

  // Breachable west curtain wall segment (removed at critical damage)
  const breachWall = mesh(mergeParts([{ geo: bevelBar(0.6, 2.0, 1.7, 0.05), matrix: M(-2.6, 1.3, -2.0), color: 0xd4d4d8 }]), bank.stone);
  g.add(breachWall);
  const breachRubble = mesh(
    mergeParts([
      { geo: bevelBar(0.6, 0.6, 1.7, 0.05), matrix: M(-2.6, 0.6, -2.0, 0, 0, 0.05), color: 0xa1a1aa },
      { geo: blobGeometry(0.35, 0, 3, 0.4, { flat: true }), matrix: M(-3.1, 0.35, -2.3), color: 0xa1a1aa },
      { geo: blobGeometry(0.3, 0, 5, 0.4, { flat: true }), matrix: M(-3.3, 0.3, -1.7), color: 0x9ca3af },
      { geo: blobGeometry(0.25, 0, 9, 0.4, { flat: true }), matrix: M(-2.2, 0.28, -1.6), color: 0xa1a1aa },
      { geo: bevelBar(0.12, 1.2, 0.12, 0.02), matrix: M(-2.6, 1.0, -2.4, 0.4, 0, 0.3), color: 0x5b3a1a }
    ]),
    bank.stone
  );
  breachRubble.visible = false;
  g.add(breachRubble);

  // Portcullis gate (iron)
  const portcullis = mesh(mergeParts([{ geo: bevelBar(0.12, 1.7, 1.0, 0.02), matrix: M(-3.55, 1.0, 0) }]), bank.iron);
  g.add(portcullis);

  // Crenellation sets for damage stages
  const crenSpots = [];
  for (let i = 0; i < 9; i += 1) {
    const x = -2.2 + i * 0.6;
    crenSpots.push([x, 2.45, -2.9], [x, 2.45, 2.9]);
  }
  for (let i = 0; i < 8; i += 1) crenSpots.push([2.75, 2.45, -2.1 + i * 0.6]);
  for (let i = 0; i < 4; i += 1) {
    const x = -0.6 + i * 0.6;
    crenSpots.push([x, 4.2, -1.35], [x, 4.2, 1.35]);
  }
  for (const [tx, tz] of [[-2.7, -2.9], [-2.7, 2.9], [2.8, -2.9], [2.8, 2.9]]) {
    for (let k = 0; k < 6; k += 1) {
      const a = (k / 6) * Math.PI * 2;
      crenSpots.push([tx + Math.cos(a) * 0.72, 4.25, tz + Math.sin(a) * 0.72]);
    }
  }
  const crenGeo = bevelBar(0.32, 0.36, 0.32, 0.03);
  const makeCren = (filterFn, jitter) =>
    mesh(
      mergeParts(
        crenSpots
          .map((p, idx) => ({ p, idx }))
          .filter(({ idx }) => filterFn(idx))
          .map(({ p }) => ({
            geo: crenGeo,
            matrix: M(p[0], p[1] - (jitter ? rand() * 0.12 : 0), p[2], jitter ? (rand() - 0.5) * 0.3 : 0, rand() * 0.2, jitter ? (rand() - 0.5) * 0.3 : 0),
            color: jitter ? 0xb4b4b8 : 0xd4d4d8
          }))
      ),
      bank.stone
    );
  const crenFull = makeCren(() => true, false);
  const crenChipped = makeCren((i) => i % 3 !== 0, true);
  const crenRuined = makeCren((i) => i % 5 === 0 || i % 7 === 0, true);
  crenChipped.visible = false;
  crenRuined.visible = false;
  g.add(crenFull, crenChipped, crenRuined);

  // Exposed timber beams for heavy damage
  const beams = mesh(
    mergeParts([
      { geo: bevelBar(4.8, 0.14, 0.14, 0.02), matrix: M(0.1, 2.32, -2.9, 0, 0, 0.03), color: 0x5b3a1a },
      { geo: bevelBar(4.8, 0.14, 0.14, 0.02), matrix: M(0.1, 2.32, 2.9, 0, 0, -0.04), color: 0x5b3a1a },
      { geo: bevelBar(0.14, 0.14, 2.6, 0.02), matrix: M(0.6, 4.1, 0, 0.05, 0, 0), color: 0x5b3a1a },
      { geo: blobGeometry(0.28, 0, 4, 0.4, { flat: true }), matrix: M(-1.2, 0.3, -3.5), color: 0xa1a1aa },
      { geo: blobGeometry(0.22, 0, 8, 0.4, { flat: true }), matrix: M(1.4, 0.25, 3.5), color: 0x9ca3af }
    ]),
    bank.timber
  );
  beams.visible = false;
  g.add(beams);

  // Tiled roofs with golden trim; NW tower roof can collapse
  const roofHex = new THREE.Color(bannerColor).lerp(new THREE.Color(0x1e293b), 0.3).getHex();
  const roofs = mesh(
    mergeParts([
      { geo: new THREE.CylinderGeometry(0.08, 1.05, 1.3, 12), matrix: M(-2.7, 4.75, 2.9), color: roofHex },
      { geo: new THREE.CylinderGeometry(0.08, 1.05, 1.3, 12), matrix: M(2.8, 4.75, -2.9), color: roofHex },
      { geo: new THREE.CylinderGeometry(0.08, 1.05, 1.3, 12), matrix: M(2.8, 4.75, 2.9), color: roofHex },
      { geo: new THREE.CylinderGeometry(0.1, 2.1, 1.6, 4), matrix: M(0.6, 4.9, 0, 0, Math.PI / 4, 0), color: roofHex }
    ]),
    bank.timber
  );
  g.add(roofs);
  const nwRoof = mesh(mergeParts([{ geo: new THREE.CylinderGeometry(0.08, 1.05, 1.3, 12), matrix: M(0, 0, 0), color: roofHex }]), bank.timber);
  nwRoof.position.set(-2.7, 4.75, -2.9);
  g.add(nwRoof);
  const goldTrim = new THREE.Group();
  for (const [tx, tz] of [[-2.7, -2.9], [-2.7, 2.9], [2.8, -2.9], [2.8, 2.9]]) {
    const ring = mesh(new THREE.TorusGeometry(0.98, 0.05, 6, 24), getOsrsGoldTrimMaterial(), false);
    ring.rotation.x = Math.PI / 2;
    ring.position.set(tx, 4.12, tz);
    goldTrim.add(ring);
  }
  g.add(goldTrim);

  // Crack & scorch decals (light and heavy)
  const decalMat = (heavy) =>
    new THREE.MeshStandardMaterial({ map: getDamageCrackTexture(heavy), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, roughness: 0.9 });
  const decalsLight = new THREE.Group();
  const decalsHeavy = new THREE.Group();
  const decalSpots = [
    { x: -0.76, y: 2.6, z: 0, ry: -Math.PI / 2, w: 2.2, h: 2.4 },
    { x: -3.53, y: 1.8, z: -0.95, ry: -Math.PI / 2, w: 0.95, h: 1.8 },
    { x: 0.1, y: 1.3, z: -3.21, ry: Math.PI, w: 3.0, h: 1.6 },
    { x: 0.1, y: 1.3, z: 3.21, ry: 0, w: 3.0, h: 1.6 },
    { x: -3.53, y: 1.8, z: 0.95, ry: -Math.PI / 2, w: 0.95, h: 1.8 }
  ];
  decalSpots.forEach((d, i) => {
    const pl = new THREE.Mesh(new THREE.PlaneGeometry(d.w, d.h), decalMat(false));
    pl.position.set(d.x, d.y, d.z);
    pl.rotation.y = d.ry;
    decalsLight.add(pl);
    if (i < 4) {
      const ph = new THREE.Mesh(new THREE.PlaneGeometry(d.w * 0.9, d.h * 0.9), decalMat(true));
      ph.position.set(d.x + (d.ry === -Math.PI / 2 ? -0.01 : 0), d.y - 0.1, d.z + (d.ry === 0 ? 0.01 : d.ry === Math.PI ? -0.01 : 0));
      ph.rotation.y = d.ry;
      decalsHeavy.add(ph);
    }
  });
  decalsLight.visible = false;
  decalsHeavy.visible = false;
  g.add(decalsLight, decalsHeavy);

  // Fluttering class banners (intact + tattered)
  const intactTex = getClassBannerTexture(className, bannerColor);
  const tatteredTex = getTatteredBannerTexture(className, bannerColor);
  const bannerMat = patchDefendSwayMaterial(new THREE.MeshStandardMaterial({ map: intactTex, side: THREE.DoubleSide, roughness: 0.7, alphaTest: 0.4, transparent: true }), shared, {
    key: `keepBanner:${className}`,
    start: 0.05,
    amp: 0.16
  });
  const banners = [];
  for (const [bx, by, bz] of [[-3.6, 2.6, -1.0], [-3.6, 2.6, 1.0], [0.6, 6.35, 0], [2.8, 5.75, 2.9]]) {
    const pole = mesh(cg("keepPole", () => new THREE.CylinderGeometry(0.03, 0.03, 1.5, 6)), bank.brass);
    const bg = new THREE.Group();
    bg.position.set(bx, by, bz);
    pole.position.set(0, 0.2, 0);
    bg.add(pole);
    const flag = new THREE.Mesh(new THREE.PlaneGeometry(0.75, 1.1, 4, 6), bannerMat);
    flag.position.set(-0.4, 0.3, 0);
    flag.rotation.y = Math.PI / 2;
    bg.add(flag);
    g.add(bg);
    banners.push(bg);
  }

  // Warm torches
  const torches = [];
  for (const [tx, ty, tz] of [[-3.6, 1.7, -0.55], [-3.6, 1.7, 0.55], [-3.0, 2.9, -2.9], [-3.0, 2.9, 2.9]]) {
    const t = mesh(cg("torch", () => blobGeometry(0.1, 1, 3, 0.2, { sy: 1.5 })), bank.torch, false);
    t.position.set(tx, ty, tz);
    g.add(t);
    torches.push(t);
  }

  // Miniature garrisoned archers on the battlements
  const archers = [];
  for (const [ax, az] of [[-1.6, -2.9], [0.4, -2.9], [-1.6, 2.9], [0.4, 2.9]]) {
    const h = humanoid({ metalTier: 3, cloth: new THREE.Color(bannerColor).getHex(), light: true });
    const bow = rangedWeaponMesh("bow", 2);
    bow.position.set(0, -0.26, 0.12);
    bow.rotation.y = Math.PI / 2;
    h.rightArm.add(bow);
    h.rightArm.rotation.x = -1.2;
    h.g.position.set(ax, 2.3, az);
    h.g.rotation.y = -Math.PI / 2;
    h.g.scale.setScalar(0.85);
    g.add(h.g);
    archers.push(h);
  }

  // Repair scaffolding (shown when healed / reinforced)
  const scaffold = mesh(
    mergeParts([
      { geo: new THREE.CylinderGeometry(0.05, 0.05, 3.2, 6), matrix: M(-3.95, 1.6, -2.6), color: 0xa16207 },
      { geo: new THREE.CylinderGeometry(0.05, 0.05, 3.2, 6), matrix: M(-3.95, 1.6, -1.2), color: 0xa16207 },
      { geo: new THREE.CylinderGeometry(0.05, 0.05, 3.2, 6), matrix: M(-3.95, 1.6, 1.2), color: 0xa16207 },
      { geo: new THREE.CylinderGeometry(0.05, 0.05, 3.2, 6), matrix: M(-3.95, 1.6, 2.6), color: 0xa16207 },
      { geo: bevelBar(0.5, 0.06, 5.6, 0.01), matrix: M(-3.75, 1.1, 0), color: 0xca8a04 },
      { geo: bevelBar(0.5, 0.06, 5.6, 0.01), matrix: M(-3.75, 2.3, 0), color: 0xca8a04 },
      { geo: bevelBar(0.06, 0.06, 2.0, 0.01), matrix: M(-3.95, 1.7, -1.9, 0.6, 0, 0), color: 0xa16207 },
      { geo: bevelBar(0.06, 0.06, 2.0, 0.01), matrix: M(-3.95, 1.7, 1.9, -0.6, 0, 0), color: 0xa16207 }
    ]),
    bank.timber
  );
  scaffold.visible = false;
  g.add(scaffold);

  g.traverse((o) => {
    if (o.isMesh && o.castShadow !== false) {
      o.castShadow = true;
      o.receiveShadow = true;
    }
  });

  g.userData = {
    breachWall,
    breachRubble,
    crenFull,
    crenChipped,
    crenRuined,
    beams,
    nwRoof,
    goldTrim,
    decalsLight,
    decalsHeavy,
    banners,
    bannerMat,
    intactTex,
    tatteredTex,
    torches,
    archers,
    scaffold,
    smokeAnchors: [
      [-2.7, 4.6, -2.9],
      [2.8, 5.2, 2.9],
      [0.6, 5.6, 0],
      [-2.7, 4.6, 2.9]
    ],
    flameAnchors: [
      [-2.7, 4.2, -2.9],
      [2.8, 4.3, -2.9],
      [0.6, 4.3, 0.4],
      [-2.7, 4.2, 2.9],
      [-2.6, 1.3, -2.0],
      [2.8, 4.3, 2.9]
    ],
    hammerAnchors: [
      [-3.75, 1.2, -1.8],
      [-3.75, 2.4, 0.9],
      [-3.75, 1.2, 1.9]
    ]
  };
  return g;
}
