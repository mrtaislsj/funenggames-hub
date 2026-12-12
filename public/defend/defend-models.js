// High-Craft Tabletop Miniature 3D Models for DEFEND! (Padless War Council Overhaul)
// - Sculpted LatheGeometry helms, turrets, shields, war drums, barrels, domes & coins
// - Beveled ExtrudeGeometry curved OSRS scimitars, battleaxes, greatswords, warhammers, crenellations,
//   gothic arches, warhorse barding, elephant tusks/howdahs, and timber trebuchet trusses
// - Procedural PBR textures + Fresnel rim highlights + inverted-hull (THREE.BackSide) dark ink outlines
// - Multi-jointed hip/knee stride, shoulder/elbow slash & bow draw, 4-leg gallop, and flowing golden cape
// - Weekly Top-Contributor Royal Paladin Hero with crisp Canvas floating nameplate
// - 7 Unique Map-Specific Enemy Faction miniature families & Wave 15 Final Bosses
// - 4-Stage Destructible Ally Castle Keep with active watchtower archers, rooftop Scorpions/Trebuchet,
//   arcane portcullis gatehouse ring, and timber repair scaffolding with builder hammers
// Strictly ZERO Emojis and ZERO SVG.

import * as THREE from "three";
import { mergeVertices } from "three/addons/utils/BufferGeometryUtils.js";
import { fbm2 } from "./defend-maps.js";
import {
  getChampionNameplateTexture,
  getClassBannerTexture,
  getDamageCrackTexture,
  getInkOutlineMaterial,
  getOsrsGoldTrimMaterial,
  getOsrsMetalMaterial,
  getPbrMaps,
  getTatteredBannerTexture,
  patchDefendPropMaterial,
  patchDefendSwayMaterial,
  patchMiniatureRimMaterial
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

/* ------------------------------------------------------------------------- */
/* Sculpted LatheGeometry, Beveled ExtrudeGeometry & Organic Blob Builders    */
/* ------------------------------------------------------------------------- */

export function latheProfile(points, segments = 16, phiStart = 0, phiLength = Math.PI * 2) {
  const v2 = points.map(([r, y]) => new THREE.Vector2(Math.max(0.001, r), y));
  const geo = new THREE.LatheGeometry(v2, segments, phiStart, phiLength);
  geo.computeVertexNormals();
  return geo;
}

export function extrudeProfile(pts, depth = 0.08, bevel = 0.018, curveSegments = 8) {
  const shape = new THREE.Shape();
  pts.forEach(([x, y], i) => {
    if (i === 0) shape.moveTo(x, y);
    else shape.lineTo(x, y);
  });
  shape.closePath();
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: Math.max(0.005, depth),
    bevelEnabled: bevel > 0,
    bevelThickness: bevel,
    bevelSize: bevel,
    bevelSegments: 2,
    curveSegments
  });
  geo.center();
  geo.computeVertexNormals();
  return geo;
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
  const hw = Math.max(0.01, w * 0.5 - bevel);
  const hh = Math.max(0.01, h * 0.5 - bevel);
  return extrudeProfile(
    [
      [-hw, -hh],
      [hw, -hh],
      [hw, hh],
      [-hw, hh]
    ],
    Math.max(0.01, d - bevel * 2),
    bevel
  );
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
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: thickness,
    bevelEnabled: true,
    bevelThickness: 0.012,
    bevelSize: 0.012,
    bevelSegments: 1
  });
  geo.center();
  return geo;
}

function starGeometry(outer = 0.2, inner = 0.09, thickness = 0.05) {
  const pts = [];
  for (let i = 0; i < 10; i += 1) {
    const a = (i / 10) * Math.PI * 2 - Math.PI / 2;
    const r = i % 2 === 0 ? outer : inner;
    pts.push([Math.cos(a) * r, Math.sin(a) * r]);
  }
  return extrudeProfile(pts, thickness, 0.01);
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
/* Shared Caches, Fresnel Miniature Materials & Inverted-Hull Ink Outlines    */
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

const MAT_CACHE = new Map();
function miniMat(hex, roughness = 0.72, metalness = 0.08, emissive = 0, emissiveIntensity = 0) {
  const key = `mini:${hex}:${roughness}:${metalness}:${emissive}:${emissiveIntensity}`;
  if (!MAT_CACHE.has(key)) {
    const m = new THREE.MeshStandardMaterial({
      color: hex,
      roughness,
      metalness,
      emissive: new THREE.Color(emissive),
      emissiveIntensity
    });
    patchMiniatureRimMaterial(m, {
      key,
      rimHex: 0xfff5d6,
      rimStrength: emissiveIntensity > 0.6 ? 0.12 : 0.25,
      rimPower: 2.5
    });
    MAT_CACHE.set(key, m);
  }
  return MAT_CACHE.get(key);
}

function hideMat() {
  if (!MAT_CACHE.has("__hide")) {
    const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.76, metalness: 0.04 });
    patchMiniatureRimMaterial(m, { key: "vertexHide", rimHex: 0xfff1cc, rimStrength: 0.24, rimPower: 2.6 });
    MAT_CACHE.set("__hide", m);
  }
  return MAT_CACHE.get("__hide");
}

let _vertexMat = null;
function plainVertexMat() {
  if (!_vertexMat) {
    _vertexMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.7, metalness: 0.18 });
    patchMiniatureRimMaterial(_vertexMat, { key: "vertexPlain", rimHex: 0xfff4d4, rimStrength: 0.26, rimPower: 2.5 });
  }
  return _vertexMat;
}

const SKIN = 0xf2c9a0;
const TIMBER = 0x7c4a1e;
const LEATHER = 0x6b4226;

function mesh(geo, mat, cast = true, outlinePush = 0) {
  const m = new THREE.Mesh(geo, mat);
  m.castShadow = cast;
  if (outlinePush > 0) {
    const ink = new THREE.Mesh(geo, getInkOutlineMaterial(0x090e1c, outlinePush));
    ink.castShadow = false;
    ink.receiveShadow = false;
    ink.userData.isInkOutline = true;
    m.add(ink);
  }
  return m;
}

export function attachInkOutlineToGroup(root, push = 0.02) {
  const targets = [];
  root.traverse((o) => {
    if (o.isMesh && !o.userData.isInkOutline && !o.userData.noOutline && o.castShadow !== false) {
      targets.push(o);
    }
  });
  const inkMat = getInkOutlineMaterial(0x090e1c, push);
  for (const t of targets) {
    const ink = new THREE.Mesh(t.geometry, inkMat);
    ink.castShadow = false;
    ink.receiveShadow = false;
    ink.userData.isInkOutline = true;
    t.add(ink);
  }
  return root;
}

/* ------------------------------------------------------------------------- */
/* Material Bank                                                              */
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
    stone: mk("stone", { roughness: 0.85, bumpScale: 0.045, key: "stone" }),
    brick: mk("brick", { roughness: 0.84, bumpScale: 0.05, key: "brick" }),
    timber: mk("timber", { roughness: 0.8, bumpScale: 0.04, key: "timber" }),
    brass: mk("brass", { roughness: 0.28, metalness: 0.82, bumpScale: 0.02, key: "brass" }),
    iron: mk("iron", { roughness: 0.38, metalness: 0.78, bumpScale: 0.025, key: "iron" }),
    leaf: mk("leaf", { roughness: 0.74, bumpScale: 0.03, sway: true, swayStart: 0.4, swayAmp: 0.045, key: "leaf" }),
    bamboo: mk("timber", { roughness: 0.65, bumpScale: 0.025, sway: true, swayStart: 0.15, swayAmp: 0.08, key: "bamboo" }),
    hide: hideMat(),
    crystal: new THREE.MeshStandardMaterial({
      vertexColors: true,
      map: getPbrMaps("crystal").map,
      roughness: 0.15,
      metalness: 0.25,
      emissive: new THREE.Color(0x22d3ee),
      emissiveIntensity: 0.85
    }),
    glowGold: miniMat(0xfde047, 0.22, 0.55, 0xf59e0b, 1.85),
    glowCyan: miniMat(0x67e8f9, 0.2, 0.2, 0x06b6d4, 1.9),
    glowViolet: miniMat(0xe9d5ff, 0.2, 0.2, 0xa855f7, 1.85),
    glowCrimson: miniMat(0xfda4af, 0.24, 0.3, 0xf43f5e, 1.85),
    glowEmerald: miniMat(0x86efac, 0.22, 0.2, 0x22c55e, 1.85),
    torch: miniMat(0xffedd5, 0.3, 0, 0xf97316, 2.6)
  };
}

/* ------------------------------------------------------------------------- */
/* World Dressing, Projectiles & Celebration Coin Geometries                  */
/* ------------------------------------------------------------------------- */

export function createDressingGeometries() {
  const canopyColor = (warm, cool, cy, span) => (v, n, out) => {
    const t = THREE.MathUtils.clamp(((v.y - (cy - span)) / (span * 2)) * 0.65 + (n.y * 0.5 + 0.5) * 0.35, 0, 1);
    out.set(cool).lerp(new THREE.Color(warm), t);
  };
  return {
    trunk: mergeParts([
      { geo: latheProfile([[0.25, 0], [0.19, 0.45], [0.15, 1.0], [0.13, 1.38]], 9), matrix: M(0, 0, 0), color: 0x6b4423 },
      { geo: extrudeProfile([[-0.08, 0], [0.08, 0], [0.03, 0.42], [-0.03, 0.42]], 0.1, 0.02), matrix: M(0.18, 0.14, 0.1, 0.3, 0, -0.7), color: 0x5c3a1e },
      { geo: extrudeProfile([[-0.08, 0], [0.08, 0], [0.03, 0.42], [-0.03, 0.42]], 0.1, 0.02), matrix: M(-0.18, 0.14, -0.1, -0.3, 0, 0.7), color: 0x5c3a1e }
    ]),
    canopy: mergeParts([
      { geo: blobGeometry(0.76, 2, 11, 0.28, { sy: 0.85 }), matrix: M(0, 1.75, 0), colorFn: canopyColor(0x84cc16, 0x166534, 1.75, 0.8) },
      { geo: blobGeometry(0.56, 2, 23, 0.28, { sy: 0.85 }), matrix: M(0.42, 1.45, 0.25), colorFn: canopyColor(0x65a30d, 0x14532d, 1.45, 0.6) },
      { geo: blobGeometry(0.5, 2, 37, 0.28, { sy: 0.85 }), matrix: M(-0.4, 1.5, -0.25), colorFn: canopyColor(0x84cc16, 0x15803d, 1.5, 0.6) }
    ]),
    bamboo: mergeParts([
      { geo: latheProfile([[0.07, 0], [0.058, 0.7], [0.068, 0.74], [0.054, 1.45], [0.064, 1.49], [0.05, 2.2]], 7), matrix: M(-0.14, 0, 0.06, 0.04, 0, 0.05), color: 0x4ade80 },
      { geo: latheProfile([[0.065, 0], [0.055, 0.9], [0.062, 0.94], [0.048, 1.85]], 7), matrix: M(0.14, 0, -0.05, -0.04, 0, -0.06), color: 0x22c55e },
      { geo: latheProfile([[0.06, 0], [0.052, 1.1], [0.058, 1.15], [0.045, 2.45]], 7), matrix: M(0.02, 0, 0.14, 0.05, 0, -0.03), color: 0x86efac },
      { geo: blobGeometry(0.32, 1, 5, 0.3, { sy: 0.45 }), matrix: M(0.04, 2.25, 0.08), color: 0x4ade80 }
    ]),
    crystal: mergeParts([
      { geo: latheProfile([[0.22, 0], [0.19, 0.95], [0.01, 1.3]], 6), matrix: M(0, 0, 0, 0.06, 0.2, 0.08), color: 0x22d3ee },
      { geo: latheProfile([[0.15, 0], [0.13, 0.64], [0.01, 0.88]], 6), matrix: M(0.22, 0, 0.12, 0.28, 0.5, -0.32), color: 0x67e8f9 },
      { geo: latheProfile([[0.14, 0], [0.12, 0.54], [0.01, 0.74]], 6), matrix: M(-0.2, 0, -0.1, -0.24, 0.1, 0.35), color: 0x2dd4bf }
    ]),
    ruinCol: mergeParts([
      { geo: bevelBar(0.62, 0.18, 0.62, 0.03), matrix: M(0, 0.09, 0), color: 0x94a3b8 },
      { geo: latheProfile([[0.26, 0], [0.22, 0.2], [0.21, 0.95], [0.25, 1.15]], 10), matrix: M(0, 0.16, 0), color: 0xcbd5e1 },
      { geo: bevelBar(0.54, 0.15, 0.54, 0.03), matrix: M(0, 1.34, 0, 0.08, 0.12, -0.06), color: 0x64748b }
    ]),
    boulder: blobGeometry(0.45, 2, 41, 0.32, { sy: 0.72, flat: true }),
    pebble: blobGeometry(0.14, 1, 19, 0.28, { sy: 0.55, flat: true }),
    wildflower: mergeParts([
      { geo: latheProfile([[0.02, 0], [0.015, 0.26]], 5), matrix: M(0, 0, 0), color: 0x22c55e },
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
      { geo: latheProfile([[0.13, 0], [0.09, 0.68]], 6), matrix: M(0, 0.16, 0), color: 0x94a3b8 },
      { geo: bevelBar(0.32, 0.22, 0.32, 0.02), matrix: M(0, 0.9, 0), color: 0x475569 },
      { geo: latheProfile([[0.28, 0], [0.16, 0.15], [0.03, 0.24]], 6), matrix: M(0, 1.01, 0), color: 0x334155 }
    ]),
    gear: gearGeometry(0.19, 0.06, 8),
    spring: springGeometry(0.09, 0.25, 3.5),
    star: starGeometry(0.2, 0.09, 0.05),
    coin: mergeParts([
      {
        geo: latheProfile(
          [
            [0.01, -0.03],
            [0.19, -0.03],
            [0.21, -0.015],
            [0.21, 0.015],
            [0.19, 0.03],
            [0.01, 0.03]
          ],
          14
        ),
        matrix: M(0, 0, 0, Math.PI / 2, 0, 0),
        color: 0xfacc15
      },
      { geo: starGeometry(0.11, 0.05, 0.07), matrix: M(0, 0, 0), color: 0xfef08a }
    ]),
    arrow: mergeParts([
      { geo: latheProfile([[0.018, -0.31], [0.018, 0.31]], 6), matrix: M(0, 0, 0, Math.PI / 2, 0, 0), color: 0x92400e },
      {
        geo: extrudeProfile(
          [
            [0, 0.09],
            [0.045, -0.04],
            [0, -0.015],
            [-0.045, -0.04]
          ],
          0.02,
          0.005
        ),
        matrix: M(0, 0, 0.33, Math.PI / 2, 0, 0),
        color: 0xe2e8f0
      },
      { geo: bevelBar(0.1, 0.014, 0.12, 0.004), matrix: M(0, 0, -0.27), color: 0xf8fafc }
    ]),
    boulder3d: blobGeometry(0.32, 1, 13, 0.3, { flat: true }),
    smoke: blobGeometry(0.5, 1, 29, 0.25),
    ember: starGeometry(0.065, 0.03, 0.03),
    stoneChunk: blobGeometry(0.16, 0, 5, 0.35, { flat: true }),
    flame: mergeParts([
      { geo: blobGeometry(0.32, 1, 3, 0.25, { sy: 1.9 }), matrix: M(0, 0.5, 0), color: 0xf97316 },
      { geo: blobGeometry(0.2, 1, 9, 0.25, { sy: 2.1 }), matrix: M(0.05, 0.62, 0.04), color: 0xfde047 }
    ])
  };
}

/* ------------------------------------------------------------------------- */
/* Spawn Gates, Arched Bridges & Windmills                                    */
/* ------------------------------------------------------------------------- */

export function buildSpawnGate(bank) {
  const g = new THREE.Group();
  const archPts = [
    [-2.05, 0],
    [-1.3, 0],
    [-1.3, 1.9],
    [-0.75, 2.55],
    [0.75, 2.55],
    [1.3, 1.9],
    [1.3, 0],
    [2.05, 0],
    [2.05, 2.85],
    [1.1, 3.35],
    [-1.1, 3.35],
    [-2.05, 2.85]
  ];
  const frame = mesh(
    mergeParts([
      { geo: extrudeProfile(archPts, 0.78, 0.06), matrix: M(0, 1.65, 0, 0, Math.PI / 2, 0), color: 0x334155 },
      { geo: latheProfile([[0.32, 0], [0.25, 0.35], [0.04, 0.72]], 8), matrix: M(0, 3.3, -1.65), color: 0x475569 },
      { geo: latheProfile([[0.32, 0], [0.25, 0.35], [0.04, 0.72]], 8), matrix: M(0, 3.3, 1.65), color: 0x475569 }
    ]),
    bank.iron
  );
  g.add(frame);
  const ring = mesh(new THREE.TorusGeometry(1.18, 0.11, 10, 28), bank.glowCrimson, false);
  ring.position.set(0, 1.48, 0);
  ring.rotation.y = Math.PI / 2;
  ring.userData.noOutline = true;
  g.add(ring);
  g.userData.portalRing = ring;
  return g;
}

export function buildBridgeMesh(bridge, bank) {
  const g = new THREE.Group();
  const len = bridge.len || 7;
  const w = bridge.width || 3.7;
  const deck = mesh(
    mergeParts([
      { geo: bevelBar(len, 0.28, w, 0.04), matrix: M(0, 0.16, 0), color: bridge.style === "drawbridge" ? 0x92400e : 0xb45309 }
    ]),
    bank.timber
  );
  deck.receiveShadow = true;
  g.add(deck);
  const pilings = [];
  for (const [px, pz] of [
    [-len * 0.32, -w * 0.42],
    [len * 0.32, w * 0.42],
    [-len * 0.32, w * 0.42],
    [len * 0.32, -w * 0.42]
  ]) {
    pilings.push({
      geo: latheProfile([[0.38, -1.2], [0.33, -0.3], [0.3, 0.22]], 10),
      matrix: M(px, 0, pz),
      color: 0x64748b
    });
  }
  const rail = mesh(
    mergeParts([
      { geo: bevelBar(len * 0.96, 0.42, 0.3, 0.04), matrix: M(0, 0.48, -w * 0.5 + 0.12), color: 0x94a3b8 },
      { geo: bevelBar(len * 0.96, 0.42, 0.3, 0.04), matrix: M(0, 0.48, w * 0.5 - 0.12), color: 0x94a3b8 },
      ...pilings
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
        { geo: latheProfile([[1.12, 0], [1.0, 0.4], [0.82, 2.6], [0.76, 3.2]], 12), matrix: M(0, 0, 0), color: 0xe2e8f0 },
        { geo: latheProfile([[0.96, 0], [0.68, 0.55], [0.06, 1.15]], 12), matrix: M(0, 3.18, 0), color: 0xb91c1c }
      ]),
      bank.stone
    )
  );
  const sail = new THREE.Group();
  sail.position.set(0, 2.7, 0.88);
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

/* ------------------------------------------------------------------------- */
/* 5 Sculpted OSRS Weapons (Beveled ExtrudeGeometry + Lathe Pommels)          */
/* ------------------------------------------------------------------------- */

function weaponGeos(weaponId) {
  return cg(`weapon3:${weaponId}`, () => {
    const pommel = latheProfile([[0.01, -0.03], [0.034, 0], [0.012, 0.03]], 8);
    const grip = latheProfile([[0.022, -0.08], [0.026, 0], [0.021, 0.08]], 8);
    if (weaponId === "dagger") {
      const blade = extrudeProfile(
        [
          [0, 0.28],
          [0.034, 0.07],
          [0.024, 0],
          [-0.024, 0],
          [-0.034, 0.07]
        ],
        0.016,
        0.005
      );
      blade.translate(0, 0.18, 0);
      return {
        blade: mergeParts([{ geo: blade }]),
        hilt: mergeParts([
          { geo: extrudeProfile([[-0.08, -0.015], [0.08, -0.015], [0.06, 0.018], [-0.06, 0.018]], 0.03, 0.007), matrix: M(0, 0.045, 0), color: 0xfacc15 },
          { geo: grip, matrix: M(0, -0.02, 0, 0, 0, 0, 0.85, 0.7, 0.85), color: LEATHER },
          { geo: pommel, matrix: M(0, -0.09, 0), color: 0xfacc15 }
        ])
      };
    }
    if (weaponId === "scimitar") {
      const s = new THREE.Shape();
      s.moveTo(-0.025, 0);
      s.quadraticCurveTo(0.115, 0.22, 0.055, 0.52);
      s.lineTo(-0.025, 0.47);
      s.quadraticCurveTo(0.038, 0.23, -0.055, 0.02);
      s.closePath();
      const blade = new THREE.ExtrudeGeometry(s, {
        depth: 0.018,
        bevelEnabled: true,
        bevelThickness: 0.005,
        bevelSize: 0.005,
        bevelSegments: 2
      });
      blade.translate(0, 0.05, -0.009);
      return {
        blade: mergeParts([{ geo: blade }]),
        hilt: mergeParts([
          { geo: extrudeProfile([[-0.09, -0.018], [0.09, -0.018], [0.11, 0.02], [-0.07, 0.02]], 0.034, 0.008), matrix: M(0, 0.045, 0), color: 0xfacc15 },
          { geo: grip, matrix: M(0, -0.03, 0), color: LEATHER },
          { geo: pommel, matrix: M(0, -0.12, 0), color: 0xfacc15 }
        ])
      };
    }
    if (weaponId === "longsword") {
      const blade = extrudeProfile(
        [
          [0, 0.74],
          [0.044, 0.58],
          [0.038, 0],
          [-0.038, 0],
          [-0.044, 0.58]
        ],
        0.02,
        0.006
      );
      blade.translate(0, 0.42, 0);
      return {
        blade: mergeParts([{ geo: blade }]),
        hilt: mergeParts([
          { geo: extrudeProfile([[-0.14, -0.02], [0.14, -0.02], [0.16, 0.025], [-0.16, 0.025]], 0.04, 0.009), matrix: M(0, 0.06, 0), color: 0xfacc15 },
          { geo: grip, matrix: M(0, -0.045, 0, 0, 0, 0, 1.05, 1.35, 1.05), color: LEATHER },
          { geo: pommel, matrix: M(0, -0.165, 0, 0, 0, 0, 1.2), color: 0xfacc15 }
        ])
      };
    }
    if (weaponId === "mace") {
      const flange = extrudeProfile(
        [
          [0, -0.08],
          [0.095, -0.05],
          [0.11, 0.02],
          [0.07, 0.085],
          [0, 0.095]
        ],
        0.022,
        0.006
      );
      const parts = [{ geo: latheProfile([[0.035, -0.09], [0.065, 0], [0.03, 0.11]], 10), matrix: M(0, 0.5, 0) }];
      for (let k = 0; k < 4; k += 1) {
        parts.push({ geo: flange, matrix: M(0, 0.5, 0, 0, (k * Math.PI) / 2, 0) });
      }
      return {
        blade: mergeParts(parts),
        hilt: mergeParts([
          { geo: latheProfile([[0.026, 0], [0.022, 0.46]], 8), matrix: M(0, 0, 0), color: TIMBER },
          { geo: pommel, matrix: M(0, -0.02, 0), color: 0xfacc15 }
        ])
      };
    }
    if (weaponId === "battleaxe") {
      const half = new THREE.Shape();
      half.moveTo(0, -0.11);
      half.quadraticCurveTo(0.22, -0.18, 0.25, 0);
      half.quadraticCurveTo(0.22, 0.18, 0, 0.11);
      half.closePath();
      const headR = new THREE.ExtrudeGeometry(half, {
        depth: 0.022,
        bevelEnabled: true,
        bevelThickness: 0.006,
        bevelSize: 0.006,
        bevelSegments: 2
      });
      headR.translate(0.02, 0.62, -0.011);
      const headL = headR.clone();
      headL.applyMatrix4(new THREE.Matrix4().makeScale(-1, 1, 1));
      const spike = latheProfile([[0.03, 0], [0.004, 0.16]], 6);
      return {
        blade: mergeParts([{ geo: headR }, { geo: headL }, { geo: spike, matrix: M(0, 0.72, 0) }]),
        hilt: mergeParts([{ geo: latheProfile([[0.026, -0.08], [0.022, 0.74]], 8), matrix: M(0, 0, 0), color: TIMBER }])
      };
    }
    if (weaponId === "polearm") {
      const tip = extrudeProfile(
        [
          [0, 0.26],
          [0.042, 0.06],
          [0.02, -0.05],
          [-0.02, -0.05],
          [-0.042, 0.06]
        ],
        0.016,
        0.005
      );
      const axe = extrudeProfile(
        [
          [0, -0.06],
          [0.14, -0.1],
          [0.16, 0.03],
          [0.11, 0.1],
          [0, 0.06]
        ],
        0.016,
        0.005
      );
      return {
        blade: mergeParts([
          { geo: tip, matrix: M(0, 1.24, 0) },
          { geo: axe, matrix: M(0.03, 1.08, 0) }
        ]),
        hilt: mergeParts([{ geo: latheProfile([[0.023, -0.15], [0.02, 1.15]], 7), matrix: M(0, 0, 0), color: TIMBER }])
      };
    }
    return weaponGeos("scimitar");
  });
}

export function buildOsrsWeaponMesh(weaponId = "scimitar", metalTier = 1) {
  const geos = weaponGeos(weaponId);
  const g = new THREE.Group();
  g.add(mesh(geos.blade, getOsrsMetalMaterial(metalTier), true, 0.01));
  g.add(mesh(geos.hilt, plainVertexMat(), true));
  if (Number(metalTier) >= 7) {
    const trim = mesh(cg("dragonTrim", () => new THREE.TorusGeometry(0.038, 0.011, 5, 12)), getOsrsGoldTrimMaterial(), false);
    trim.rotation.x = Math.PI / 2;
    trim.position.y = 0.09;
    trim.userData.noOutline = true;
    g.add(trim);
  }
  return g;
}

function rangedWeaponMesh(kind, metalTier) {
  const metal = getOsrsMetalMaterial(metalTier);
  const g = new THREE.Group();
  if (kind === "bow") {
    add(g, mesh(cg("bowArc", () => new THREE.TorusGeometry(0.26, 0.022, 6, 16, Math.PI)), miniMat(TIMBER, 0.65))).rotation.z = -Math.PI / 2;
    const str = mesh(cg("bowString", () => latheProfile([[0.004, -0.26], [0.004, 0.26]], 4)), miniMat(0xf8fafc, 0.5), false);
    str.userData.noOutline = true;
    g.add(str);
    add(g, mesh(cg("bowGrip", () => bevelBar(0.05, 0.08, 0.05, 0.01)), metal)).position.x = 0.26;
  } else if (kind === "crossbow") {
    g.add(mesh(cg("xbStock", () => bevelBar(0.06, 0.06, 0.55, 0.012)), miniMat(TIMBER, 0.68)));
    const arc = mesh(cg("xbArc", () => new THREE.TorusGeometry(0.23, 0.022, 6, 14, Math.PI)), metal);
    arc.rotation.x = -Math.PI / 2;
    arc.position.z = 0.24;
    g.add(arc);
  } else if (kind === "javelin") {
    add(g, mesh(cg("javShaft", () => latheProfile([[0.014, -0.42], [0.014, 0.42]], 6)), miniMat(TIMBER, 0.7))).rotation.x = Math.PI / 2;
    const tip = mesh(cg("javTip", () => latheProfile([[0.032, 0], [0.002, 0.16]], 6)), metal);
    tip.rotation.x = Math.PI / 2;
    tip.position.z = 0.44;
    g.add(tip);
  } else if (kind === "cannon") {
    const tube = mesh(
      cg("hcTube", () => latheProfile([[0.048, -0.28], [0.04, 0.16], [0.064, 0.28], [0.058, 0.34]], 10)),
      metal
    );
    tube.rotation.x = Math.PI / 2;
    tube.position.z = 0.15;
    g.add(tube);
    add(g, mesh(cg("hcStock", () => bevelBar(0.065, 0.085, 0.32, 0.014)), miniMat(TIMBER, 0.7))).position.z = -0.18;
  } else {
    g.add(mesh(cg("sling", () => new THREE.TorusGeometry(0.1, 0.014, 5, 12)), miniMat(LEATHER, 0.8)));
  }
  return g;
}

/* ------------------------------------------------------------------------- */
/* Multi-Jointed Sculpted Humanoid & Quadruped Miniatures                     */
/* ------------------------------------------------------------------------- */

function helmGeometry(style = "barbute") {
  return cg(`helm:${style}`, () => {
    if (style === "royal") {
      return mergeParts([
        { geo: latheProfile([[0.158, 0], [0.166, 0.12], [0.142, 0.22], [0.03, 0.28]], 14), matrix: M(0, 0, 0) },
        {
          geo: extrudeProfile(
            [
              [-0.14, 0],
              [-0.1, 0.1],
              [-0.05, 0.03],
              [0, 0.13],
              [0.05, 0.03],
              [0.1, 0.1],
              [0.14, 0]
            ],
            0.22,
            0.01
          ),
          matrix: M(0, 0.21, 0),
          color: 0xfacc15
        }
      ]);
    }
    if (style === "kettle") {
      return latheProfile([[0.22, 0.02], [0.155, 0.05], [0.145, 0.15], [0.02, 0.2]], 12);
    }
    return latheProfile([[0.15, -0.02], [0.162, 0.08], [0.135, 0.18], [0.02, 0.22]], 12);
  });
}

function kiteShieldGeo() {
  return cg("kiteShield", () =>
    extrudeProfile(
      [
        [-0.15, 0.2],
        [0.15, 0.2],
        [0.14, -0.04],
        [0, -0.24],
        [-0.14, -0.04]
      ],
      0.034,
      0.012
    )
  );
}

function roundShieldGeo() {
  return cg("roundShield", () =>
    latheProfile(
      [
        [0.01, 0.05],
        [0.055, 0.045],
        [0.175, 0.015],
        [0.185, 0],
        [0.175, -0.012]
      ],
      14
    )
  );
}

function humanoid({ metalTier, cloth = 0xb91c1c, light = false, plume = false, eagle = false, royal = false }) {
  const metal = getOsrsMetalMaterial(metalTier);
  const gold = getOsrsGoldTrimMaterial();
  const g = new THREE.Group();

  // Sculpted breastplate + pauldrons + tabard
  const cuirassGeo = cg("h_cuirass", () =>
    mergeParts([
      {
        geo: extrudeProfile(
          [
            [-0.17, -0.17],
            [0.17, -0.17],
            [0.19, 0.14],
            [0.11, 0.2],
            [-0.11, 0.2],
            [-0.19, 0.14]
          ],
          0.22,
          0.032
        ),
        matrix: M(0, 0.53, 0)
      },
      { geo: latheProfile([[0.095, 0], [0.08, 0.06], [0.02, 0.09]], 8), matrix: M(-0.21, 0.64, 0, 0, 0, 0.45) },
      { geo: latheProfile([[0.095, 0], [0.08, 0.06], [0.02, 0.09]], 8), matrix: M(0.21, 0.64, 0, 0, 0, -0.45) }
    ])
  );
  g.add(mesh(cuirassGeo, light ? miniMat(LEATHER, 0.78) : metal));

  const tabard = mesh(
    cg("h_tabard3", () =>
      extrudeProfile(
        [
          [-0.15, 0.12],
          [0.15, 0.12],
          [0.17, -0.12],
          [-0.17, -0.12]
        ],
        0.24,
        0.022
      )
    ),
    miniMat(cloth, 0.8)
  );
  tabard.position.y = 0.35;
  g.add(tabard);

  const head = mesh(cg("h_head3", () => latheProfile([[0.07, -0.11], [0.125, -0.03], [0.122, 0.07], [0.03, 0.12]], 12)), miniMat(SKIN, 0.68));
  head.position.y = 0.82;
  g.add(head);

  if (eagle) {
    const crest = mesh(
      cg("h_eagle3", () =>
        mergeParts([
          { geo: latheProfile([[0.16, 0], [0.14, 0.12], [0.04, 0.18]], 10), matrix: M(0, 0.84, -0.01), color: 0xfacc15 },
          { geo: extrudeProfile([[-0.03, 0], [0.03, 0], [0.05, 0.28], [0, 0.34], [-0.05, 0.28]], 0.03, 0.008), matrix: M(0, 1.0, -0.11, -0.48, 0, 0), color: 0x16a34a },
          { geo: extrudeProfile([[-0.025, 0], [0.025, 0], [0.04, 0.24], [0, 0.3], [-0.04, 0.24]], 0.03, 0.008), matrix: M(0.08, 0.98, -0.09, -0.4, 0, -0.32), color: 0xdc2626 },
          { geo: extrudeProfile([[-0.025, 0], [0.025, 0], [0.04, 0.24], [0, 0.3], [-0.04, 0.24]], 0.03, 0.008), matrix: M(-0.08, 0.98, -0.09, -0.4, 0, 0.32), color: 0x38bdf8 }
        ])
      ),
      plainVertexMat()
    );
    g.add(crest);
  } else {
    const helm = mesh(helmGeometry(royal ? "royal" : light ? "kettle" : "barbute"), royal ? metal : metal);
    helm.position.y = 0.82;
    g.add(helm);
    if (royal) {
      const crown = mesh(cg("royalCrownRing", () => new THREE.TorusGeometry(0.145, 0.022, 6, 14)), gold);
      crown.rotation.x = Math.PI / 2;
      crown.position.y = 0.96;
      g.add(crown);
    }
    if (plume || royal) {
      const pl = mesh(
        cg("h_plume3", () =>
          extrudeProfile(
            [
              [0, 0],
              [0.14, 0.08],
              [0.18, -0.04],
              [0.06, -0.14],
              [-0.08, -0.06]
            ],
            0.045,
            0.012
          )
        ),
        miniMat(royal ? 0xfacc15 : cloth, 0.72)
      );
      pl.rotation.y = Math.PI / 2;
      pl.position.set(0, 1.07, -0.05);
      g.add(pl);
    }
  }

  // Multi-jointed hip + knee legs
  const thighGeo = cg("h_thigh", () => bevelBar(0.11, 0.16, 0.12, 0.022));
  const shinGeo = cg("h_shin", () => bevelBar(0.1, 0.16, 0.12, 0.02));
  const legMat = light ? miniMat(0x3f2a1a, 0.85) : metal;

  const buildLeg = (x) => {
    const hip = new THREE.Group();
    hip.position.set(x, 0.31, 0);
    add(hip, mesh(thighGeo, legMat)).position.y = -0.08;
    const knee = new THREE.Group();
    knee.position.set(0, -0.15, 0);
    add(knee, mesh(shinGeo, legMat)).position.y = -0.08;
    hip.add(knee);
    g.add(hip);
    return { hip, knee };
  };
  const legL = buildLeg(-0.095);
  const legR = buildLeg(0.095);

  // Multi-jointed shoulder + elbow arms
  const upperArmGeo = cg("h_uarm", () => bevelBar(0.09, 0.15, 0.09, 0.02));
  const forearmGeo = cg("h_farm", () => bevelBar(0.085, 0.15, 0.085, 0.018));
  const buildArm = (x) => {
    const shoulder = new THREE.Group();
    shoulder.position.set(x, 0.65, 0);
    add(shoulder, mesh(upperArmGeo, metal)).position.y = -0.07;
    const elbow = new THREE.Group();
    elbow.position.set(0, -0.14, 0);
    add(elbow, mesh(forearmGeo, metal)).position.y = -0.07;
    shoulder.add(elbow);
    g.add(shoulder);
    return { shoulder, elbow };
  };
  const armL = buildArm(-0.23);
  const armR = buildArm(0.23);

  return {
    g,
    legL: legL.hip,
    kneeL: legL.knee,
    legR: legR.hip,
    kneeR: legR.knee,
    leftArm: armL.shoulder,
    elbowL: armL.elbow,
    rightArm: armR.shoulder,
    elbowR: armR.elbow,
    metal
  };
}

function attachShield(elbowGroup, metalTier, { royal = false, round = false } = {}) {
  const sh = mesh(round ? roundShieldGeo() : kiteShieldGeo(), getOsrsMetalMaterial(metalTier));
  if (round) {
    sh.rotation.z = Math.PI / 2;
  } else {
    sh.rotation.y = -Math.PI / 2;
  }
  sh.position.set(-0.06, -0.06, 0.11);
  elbowGroup.add(sh);
  if (royal || Number(metalTier) >= 7) {
    const boss = mesh(cg("shBoss", () => starGeometry(0.075, 0.035, 0.025)), getOsrsGoldTrimMaterial(), false);
    boss.rotation.y = -Math.PI / 2;
    boss.position.set(-0.085, -0.05, 0.11);
    boss.userData.noOutline = true;
    elbowGroup.add(boss);
  }
}

function attachMeleeWeapon(elbowGroup, weaponId, metalTier) {
  const w = buildOsrsWeaponMesh(weaponId, metalTier);
  w.position.set(0, -0.12, 0.05);
  w.rotation.x = weaponId === "polearm" ? 0.15 : 1.08;
  if (weaponId === "polearm") w.position.y = -0.45;
  elbowGroup.add(w);
  return w;
}

function quadruped(kind, metalTier, { royal = false } = {}) {
  const g = new THREE.Group();
  const metal = getOsrsMetalMaterial(metalTier);
  const gold = getOsrsGoldTrimMaterial();
  const spec = {
    horse: { color: royal ? 0xf8fafc : 0x7c4a2b, body: [0.34, 0.76, 1.68], legLen: 0.52, legW: 0.085, bodyY: 0.78, neck: true },
    camel: { color: 0xc8a165, body: [0.34, 0.76, 1.72], legLen: 0.72, legW: 0.082, bodyY: 1.0, neck: true, hump: true },
    elephant: { color: 0x8b8f96, body: [0.64, 0.86, 1.38], legLen: 0.62, legW: 0.18, bodyY: 1.15, elephant: true }
  }[kind];

  const body = mesh(
    cg(`q3_body_${kind}_${royal ? 1 : 0}`, () => {
      const parts = [
        {
          geo: blobGeometry(spec.body[0], 2, 3, 0.05),
          matrix: M(0, spec.bodyY, 0, 0, 0, 0, 1, spec.body[1], spec.body[2]),
          color: spec.color
        }
      ];
      if (spec.neck) {
        parts.push({
          geo: extrudeProfile([[-0.08, -0.24], [0.08, -0.24], [0.065, 0.26], [-0.065, 0.26]], 0.2, 0.04),
          matrix: M(0, spec.bodyY + 0.32, 0.52, 0.55, 0, 0),
          color: spec.color
        });
        parts.push({
          geo: extrudeProfile([[-0.075, -0.09], [0.075, -0.09], [0.055, 0.1], [-0.055, 0.1]], 0.36, 0.035),
          matrix: M(0, spec.bodyY + 0.55, 0.78, 0.16, 0, 0),
          color: spec.color
        });
        parts.push({
          geo: bevelBar(0.045, 0.26, 0.18, 0.01),
          matrix: M(0, spec.bodyY + 0.5, 0.44, 0.5, 0, 0),
          color: royal ? 0xfacc15 : 0x1f130b
        });
      }
      if (spec.hump) {
        parts.push({ geo: blobGeometry(0.23, 1, 5, 0.1, { sy: 0.82 }), matrix: M(0, spec.bodyY + 0.3, -0.08), color: spec.color });
      }
      if (spec.elephant) {
        parts.push({ geo: blobGeometry(0.37, 2, 6, 0.05), matrix: M(0, spec.bodyY + 0.2, 0.72), color: spec.color });
        parts.push({ geo: latheProfile([[0.05, 0], [0.09, 0.45], [0.12, 0.82]], 8), matrix: M(0, spec.bodyY - 0.62, 1.02, 0.25, 0, 0), color: spec.color });
        const tuskPts = [
          [0, 0],
          [0.04, 0.02],
          [0.08, 0.22],
          [0.03, 0.44],
          [-0.01, 0.42],
          [0.03, 0.2]
        ];
        parts.push({ geo: extrudeProfile(tuskPts, 0.035, 0.01), matrix: M(0.17, spec.bodyY - 0.06, 1.0, 1.15, 0.2, 0), color: 0xfefce8 });
        parts.push({ geo: extrudeProfile(tuskPts, 0.035, 0.01), matrix: M(-0.17, spec.bodyY - 0.06, 1.0, 1.15, -0.2, 0), color: 0xfefce8 });
        parts.push({ geo: extrudeProfile([[-0.18, -0.2], [0.18, -0.14], [0.2, 0.18], [-0.14, 0.22]], 0.04, 0.012), matrix: M(0.35, spec.bodyY + 0.24, 0.64, 0, 0.4, 0.15), color: 0x9ca3af });
        parts.push({ geo: extrudeProfile([[-0.18, -0.2], [0.18, -0.14], [0.2, 0.18], [-0.14, 0.22]], 0.04, 0.012), matrix: M(-0.35, spec.bodyY + 0.24, 0.64, 0, -0.4, -0.15), color: 0x9ca3af });
      }
      return mergeParts(parts);
    }),
    hideMat()
  );
  g.add(body);

  // Sculpted OSRS Barding / Howdah
  const barding = mesh(
    cg(`q3_bard_${kind}`, () =>
      spec.elephant
        ? mergeParts([
            {
              geo: extrudeProfile(
                [
                  [-0.48, -0.24],
                  [0.48, -0.24],
                  [0.54, 0.24],
                  [-0.54, 0.24]
                ],
                0.88,
                0.04
              ),
              matrix: M(0, spec.bodyY + 0.76, -0.05)
            },
            { geo: bevelBar(1.1, 0.09, 1.02, 0.02), matrix: M(0, spec.bodyY + 0.5, -0.05) }
          ])
        : mergeParts([
            {
              geo: extrudeProfile(
                [
                  [-0.36, -0.18],
                  [-0.32, 0.18],
                  [0.32, 0.18],
                  [0.36, -0.18]
                ],
                0.96,
                0.032
              ),
              matrix: M(0, spec.bodyY + 0.04, -0.02)
            },
            {
              geo: extrudeProfile(
                [
                  [-0.1, -0.08],
                  [0.1, -0.08],
                  [0.07, 0.09],
                  [-0.07, 0.09]
                ],
                0.3,
                0.022
              ),
              matrix: M(0, spec.bodyY + 0.59, 0.8, 0.16, 0, 0)
            }
          ])
    ),
    metal
  );
  g.add(barding);

  if (royal) {
    const caparison = mesh(
      cg("royalCaparison", () => bevelBar(0.76, 0.34, 1.06, 0.025)),
      gold
    );
    caparison.position.set(0, spec.bodyY - 0.02, -0.02);
    g.add(caparison);
  }

  // 4 multi-jointed legs (upper + lower hock)
  const legs = [];
  const knees = [];
  const upperGeo = cg(`q3_uleg_${kind}`, () => bevelBar(spec.legW, spec.legLen * 0.54, spec.legW, 0.018));
  const lowerGeo = cg(`q3_lleg_${kind}`, () => bevelBar(spec.legW * 0.88, spec.legLen * 0.52, spec.legW * 0.88, 0.016));
  const legMat = miniMat(spec.color, 0.82);
  const zx = spec.elephant ? 0.38 : 0.43;
  for (const [lx, lz] of [
    [-0.17, zx],
    [0.17, zx],
    [-0.17, -zx],
    [0.17, -zx]
  ]) {
    const hip = new THREE.Group();
    hip.position.set(lx * (spec.elephant ? 1.6 : 1), spec.bodyY - 0.1, lz);
    add(hip, mesh(upperGeo, legMat)).position.y = -spec.legLen * 0.26;
    const hock = new THREE.Group();
    hock.position.set(0, -spec.legLen * 0.5, 0);
    add(hock, mesh(lowerGeo, legMat)).position.y = -spec.legLen * 0.25;
    hip.add(hock);
    g.add(hip);
    legs.push(hip);
    knees.push(hock);
  }
  return { g, legs, knees, riderY: spec.elephant ? spec.bodyY + 1.05 : spec.bodyY + 0.43 };
}

/* ------------------------------------------------------------------------- */
/* Troops & Weekly Top-Contributor Royal Paladin Hero Champion                */
/* ------------------------------------------------------------------------- */

export function buildChampionMesh(stats, championLabel = "CHAMPION", bannerColor = "#facc15") {
  const tier = stats.metalTier || 1;
  const gold = getOsrsGoldTrimMaterial();
  const root = new THREE.Group();
  const ud = {
    role: "champion",
    lineId: "royal_champion",
    isChampion: true,
    legs: [],
    knees: [],
    quadLegs: [],
    quadKnees: [],
    weaponArm: null,
    weaponElbow: null,
    capeSegs: [],
    auraRing: null,
    nameplate: null
  };

  const q = quadruped("horse", tier, { royal: true });
  root.add(q.g);
  ud.quadLegs = q.legs;
  ud.quadKnees = q.knees;

  const riderParent = new THREE.Group();
  riderParent.position.y = q.riderY - 0.3;
  root.add(riderParent);

  const clothHex = new THREE.Color(bannerColor || "#facc15").getHex();
  const h = humanoid({ metalTier: tier, cloth: clothHex, royal: true });
  riderParent.add(h.g);
  h.legL.rotation.x = -1.08;
  h.legR.rotation.x = -1.08;
  h.kneeL.rotation.x = 0.85;
  h.kneeR.rotation.x = 0.85;
  h.legL.rotation.z = 0.34;
  h.legR.rotation.z = -0.34;

  // Flowing multi-segment articulated golden cape
  let capeParent = h.g;
  const capeMat = miniMat(0xfacc15, 0.35, 0.45, 0xd97706, 0.35);
  for (let s = 0; s < 3; s += 1) {
    const seg = new THREE.Group();
    seg.position.set(0, s === 0 ? 0.66 : -0.23, s === 0 ? -0.14 : -0.02);
    const w = 0.34 + s * 0.06;
    const plate = mesh(
      cg(`capeSeg:${s}`, () => bevelBar(w, 0.25, 0.035, 0.01)),
      capeMat
    );
    plate.position.y = -0.12;
    seg.add(plate);
    if (s === 0) seg.rotation.x = 0.38;
    capeParent.add(seg);
    capeParent = seg;
    ud.capeSegs.push(seg);
  }

  const weaponId = stats.weaponId || "scimitar";
  const wMesh = attachMeleeWeapon(h.elbowR, weaponId, tier);
  wMesh.scale.setScalar(1.22);
  attachShield(h.elbowL, tier, { royal: true });
  ud.weaponArm = h.rightArm;
  ud.weaponElbow = h.elbowR;

  // Golden champion ground aura ring
  const aura = new THREE.Mesh(
    cg("champAura", () => new THREE.RingGeometry(0.75, 0.96, 28)),
    new THREE.MeshBasicMaterial({
      color: 0xfacc15,
      transparent: true,
      opacity: 0.55,
      side: THREE.DoubleSide,
      depthWrite: false
    })
  );
  aura.rotation.x = -Math.PI / 2;
  aura.position.y = 0.06;
  aura.userData.noOutline = true;
  root.add(aura);
  ud.auraRing = aura;

  // Crisp HTML5 Canvas floating nameplate sprite
  const spriteMat = new THREE.SpriteMaterial({
    map: getChampionNameplateTexture(championLabel, bannerColor),
    transparent: true,
    depthTest: false
  });
  const sprite = new THREE.Sprite(spriteMat);
  sprite.scale.set(2.85, 0.57, 1);
  sprite.position.set(0, 2.35, 0);
  sprite.renderOrder = 25;
  root.add(sprite);
  ud.nameplate = sprite;
  ud.nameplateLabel = championLabel;

  root.scale.setScalar(1.38);
  attachInkOutlineToGroup(root, 0.017);
  root.userData = ud;
  return root;
}

export function buildTroopMesh(stats, bank, opts = {}) {
  if (stats.isChampion || stats.role === "champion") {
    return buildChampionMesh(stats, opts.championLabel || "CHAMPION", opts.bannerColor || "#facc15");
  }
  const tier = stats.metalTier || 1;
  const age = stats.ageIndex || 0;
  const line = stats.lineId;
  const root = new THREE.Group();
  const ud = {
    role: stats.role,
    lineId: line,
    legs: [],
    knees: [],
    quadLegs: [],
    quadKnees: [],
    weaponArm: null,
    weaponElbow: null,
    bowArm: null,
    bowElbow: null
  };

  if (stats.role === "siege") {
    const sg = buildSiegeMesh(line, tier, bank);
    root.add(sg);
    Object.assign(ud, sg.userData);
    attachInkOutlineToGroup(root, 0.019);
    root.userData = ud;
    return root;
  }

  let riderParent = root;
  let riderOffset = 0;
  if (stats.mount) {
    const q = quadruped(stats.mount, tier);
    root.add(q.g);
    ud.quadLegs = q.legs;
    ud.quadKnees = q.knees;
    riderParent = new THREE.Group();
    riderParent.position.y = q.riderY - 0.3;
    riderParent.scale.setScalar(stats.mount === "elephant" ? 0.86 : 0.95);
    root.add(riderParent);
    riderOffset = 1;
  }

  const clothByCategory = { infantry: 0xb91c1c, cavalry: 0x1d4ed8, archers: 0x15803d };
  const h = humanoid({
    metalTier: tier,
    cloth: clothByCategory[stats.category] || 0xb91c1c,
    light: stats.role === "ranged" && !stats.mount && line !== "hand_cannoneer" ? true : line === "eagle",
    plume: age >= 1 && line !== "eagle",
    eagle: line === "eagle"
  });
  riderParent.add(h.g);
  if (riderOffset) {
    h.legL.rotation.x = -1.08;
    h.legR.rotation.x = -1.08;
    h.kneeL.rotation.x = 0.82;
    h.kneeR.rotation.x = 0.82;
    h.legL.rotation.z = 0.35;
    h.legR.rotation.z = -0.35;
  } else {
    ud.legs = [h.legL, h.legR];
    ud.knees = [h.kneeL, h.kneeR];
  }

  if (stats.projectile) {
    const kind =
      line === "skirmisher"
        ? "javelin"
        : line === "hand_cannoneer"
          ? "cannon"
          : line === "slinger"
            ? "sling"
            : line === "archer" && age >= 1
              ? "crossbow"
              : "bow";
    const rw = rangedWeaponMesh(kind, tier);
    rw.position.set(0, -0.13, 0.12);
    if (kind === "bow") rw.rotation.y = Math.PI / 2;
    h.elbowR.add(rw);
    h.rightArm.rotation.x = -1.15;
    h.elbowR.rotation.x = -0.2;
    h.leftArm.rotation.x = -0.95;
    ud.bowArm = h.rightArm;
    ud.bowElbow = h.elbowR;
    if (line === "skirmisher") attachShield(h.elbowL, tier, { round: true });
  } else {
    const weaponId = stats.weaponForm === "polearm" ? "polearm" : stats.weaponId || "scimitar";
    attachMeleeWeapon(h.elbowR, weaponId, tier);
    if (weaponId !== "longsword" && weaponId !== "battleaxe" && weaponId !== "polearm") {
      attachShield(h.elbowL, tier, { round: line === "eagle" || line === "scout_cav" });
    }
    ud.weaponArm = h.rightArm;
    ud.weaponElbow = h.elbowR;
  }
  root.scale.setScalar(stats.mount === "elephant" ? 1.06 : 1.15);
  attachInkOutlineToGroup(root, 0.017);
  root.userData = ud;
  return root;
}

/* ------------------------------------------------------------------------- */
/* Sculpted Siege Engines (Spoked Wheels + Extruded Timber Trusses)           */
/* ------------------------------------------------------------------------- */

function spokedWheel(radius, metal) {
  const w = new THREE.Group();
  const rim = mesh(
    cg(`spWheel:${radius}`, () =>
      mergeParts([
        { geo: new THREE.TorusGeometry(radius, 0.035, 6, 16), matrix: M(0, 0, 0, 0, Math.PI / 2, 0), color: 0x5b3a1a },
        { geo: latheProfile([[0.055, -0.07], [0.065, 0], [0.055, 0.07]], 8), matrix: M(0, 0, 0, 0, 0, Math.PI / 2), color: 0x3f2a1a },
        { geo: bevelBar(0.05, radius * 1.85, 0.04, 0.008), matrix: M(0, 0, 0), color: 0x7c4a1e },
        { geo: bevelBar(0.05, 0.04, radius * 1.85, 0.008), matrix: M(0, 0, 0), color: 0x7c4a1e }
      ])
    ),
    plainVertexMat()
  );
  w.add(rim);
  add(w, mesh(cg(`spWheelTire:${radius}`, () => new THREE.TorusGeometry(radius + 0.012, 0.018, 5, 16)), metal)).rotation.y = Math.PI / 2;
  return w;
}

function buildSiegeMesh(line, tier, bank) {
  const g = new THREE.Group();
  const metal = getOsrsMetalMaterial(tier);
  const ud = { wheels: [] };
  const addWheels = (positions, r) => {
    for (const [x, y, z] of positions) {
      const w = spokedWheel(r, metal);
      w.position.set(x, y, z);
      g.add(w);
      ud.wheels.push(w);
    }
  };

  if (line === "battering_ram") {
    const canopyPts = [
      [-0.5, 0],
      [-0.5, 0.55],
      [0, 0.96],
      [0.5, 0.55],
      [0.5, 0],
      [0.38, 0],
      [0.38, 0.48],
      [0, 0.8],
      [-0.38, 0.48],
      [-0.38, 0]
    ];
    g.add(
      mesh(
        cg("ram3_house", () =>
          mergeParts([
            { geo: bevelBar(0.92, 0.12, 1.75, 0.02), matrix: M(0, 0.32, 0), color: 0x7c4a1e },
            { geo: extrudeProfile(canopyPts, 1.72, 0.025), matrix: M(0, 0.82, 0), color: 0x92400e }
          ])
        ),
        bank.timber
      )
    );
    g.add(
      mesh(
        cg("ram3_plates", () =>
          mergeParts([
            { geo: bevelBar(0.04, 0.32, 1.65, 0.01), matrix: M(0.46, 1.05, 0, 0, 0, -0.62) },
            { geo: bevelBar(0.04, 0.32, 1.65, 0.01), matrix: M(-0.46, 1.05, 0, 0, 0, 0.62) }
          ])
        ),
        metal
      )
    );
    const ram = new THREE.Group();
    ram.position.set(0, 0.62, 0);
    add(ram, mesh(cg("ram3_log", () => latheProfile([[0.12, -0.95], [0.11, 0.95]], 10)), miniMat(0x6b4423, 0.78))).rotation.x = Math.PI / 2;
    const head = mesh(cg("ram3_head", () => latheProfile([[0.15, -0.14], [0.19, 0.04], [0.12, 0.2], [0.03, 0.28]], 10)), metal);
    head.rotation.x = Math.PI / 2;
    head.position.z = 1.02;
    ram.add(head);
    g.add(ram);
    ud.ramHead = ram;

    const flags = new THREE.Group();
    flags.position.set(0, 1.52, -0.6);
    for (let i = 0; i < 3; i += 1) {
      const f = mesh(cg("ram_flag", () => bevelBar(0.02, 0.22, 0.16, 0.005)), miniMat(0xfacc15, 0.5, 0.2, 0xf59e0b, 0.4), false);
      f.position.set(-0.2 + i * 0.2, 0, 0);
      f.visible = false;
      f.userData.noOutline = true;
      flags.add(f);
    }
    g.add(flags);
    ud.garrisonFlags = flags.children;
    addWheels(
      [
        [0.52, 0.22, 0.55],
        [-0.52, 0.22, 0.55],
        [0.52, 0.22, -0.55],
        [-0.52, 0.22, -0.55]
      ],
      0.22
    );
  } else if (line === "scorpion") {
    g.add(
      mesh(
        cg("sc3_frame", () =>
          mergeParts([
            { geo: bevelBar(0.72, 0.12, 1.12, 0.02), matrix: M(0, 0.35, 0), color: 0x7c4a1e },
            { geo: latheProfile([[0.13, 0], [0.09, 0.46]], 8), matrix: M(0, 0.38, 0), color: 0x5b3a1a }
          ])
        ),
        bank.timber
      )
    );
    const arm = new THREE.Group();
    arm.position.set(0, 0.86, 0);
    arm.add(mesh(cg("sc3_stock", () => bevelBar(0.11, 0.11, 1.15, 0.02)), miniMat(0x7c4a1e, 0.78)));
    const bow = mesh(cg("sc3_bow", () => new THREE.TorusGeometry(0.44, 0.038, 6, 16, Math.PI)), metal);
    bow.rotation.x = -Math.PI / 2;
    bow.position.z = 0.36;
    arm.add(bow);
    add(arm, mesh(cg("sc3_bolt", () => latheProfile([[0.022, -0.45], [0.022, 0.38], [0.002, 0.52]], 6)), metal)).rotation.x = Math.PI / 2;
    g.add(arm);
    ud.arm = arm;
    addWheels(
      [
        [0.43, 0.2, 0.35],
        [-0.43, 0.2, 0.35],
        [0.43, 0.2, -0.35],
        [-0.43, 0.2, -0.35]
      ],
      0.2
    );
  } else if (line === "mangonel") {
    const truss = extrudeProfile(
      [
        [-0.45, 0],
        [-0.08, 0.56],
        [0.08, 0.56],
        [0.45, 0],
        [0.31, 0],
        [0, 0.42],
        [-0.31, 0]
      ],
      0.1,
      0.015
    );
    g.add(
      mesh(
        cg("mg3_frame", () =>
          mergeParts([
            { geo: bevelBar(0.84, 0.14, 1.35, 0.02), matrix: M(0, 0.35, 0), color: 0x7c4a1e },
            { geo: truss, matrix: M(0.32, 0.65, 0.05, 0, Math.PI / 2, 0), color: 0x5b3a1a },
            { geo: truss, matrix: M(-0.32, 0.65, 0.05, 0, Math.PI / 2, 0), color: 0x5b3a1a },
            { geo: latheProfile([[0.12, -0.32], [0.12, 0.32]], 10), matrix: M(0, 0.48, 0.1, 0, 0, Math.PI / 2), color: 0x92400e }
          ])
        ),
        bank.timber
      )
    );
    const arm = new THREE.Group();
    arm.position.set(0, 0.5, 0.1);
    add(arm, mesh(cg("mg3_beam", () => bevelBar(0.1, 1.12, 0.1, 0.02)), miniMat(0x7c4a1e, 0.78))).position.y = 0.5;
    const bucket = mesh(cg("mg3_bucket", () => latheProfile([[0.02, 0], [0.16, 0.04], [0.18, 0.14], [0.15, 0.15], [0.13, 0.05]], 12)), metal);
    bucket.position.y = 1.04;
    arm.add(bucket);
    arm.rotation.x = -1.2;
    g.add(arm);
    ud.arm = arm;
    ud.armRest = -1.2;
    addWheels(
      [
        [0.5, 0.22, 0.45],
        [-0.5, 0.22, 0.45],
        [0.5, 0.22, -0.45],
        [-0.5, 0.22, -0.45]
      ],
      0.22
    );
  } else if (line === "siege_tower") {
    g.add(
      mesh(
        cg("st3_body", () =>
          mergeParts([
            {
              geo: extrudeProfile(
                [
                  [-0.56, -1.2],
                  [0.56, -1.2],
                  [0.44, 1.2],
                  [-0.44, 1.2]
                ],
                1.08,
                0.035
              ),
              matrix: M(0, 1.45, 0),
              color: 0x92400e
            },
            { geo: bevelBar(1.24, 0.16, 1.24, 0.03), matrix: M(0, 2.72, 0), color: 0x7c4a1e }
          ])
        ),
        bank.timber
      )
    );
    g.add(
      mesh(
        cg("st3_plates", () =>
          mergeParts([
            { geo: bevelBar(1.12, 0.1, 1.12, 0.012), matrix: M(0, 0.9, 0) },
            { geo: bevelBar(1.02, 0.1, 1.02, 0.012), matrix: M(0, 1.8, 0) },
            { geo: bevelBar(0.05, 0.9, 0.62, 0.012), matrix: M(0, 2.2, 0.56) }
          ])
        ),
        metal
      )
    );
    addWheels(
      [
        [0.6, 0.25, 0.4],
        [-0.6, 0.25, 0.4],
        [0.6, 0.25, -0.4],
        [-0.6, 0.25, -0.4]
      ],
      0.25
    );
  } else {
    // Sculpted A-Frame Timber Truss Trebuchet
    const aTruss = extrudeProfile(
      [
        [-0.85, 0],
        [-0.1, 1.85],
        [0.1, 1.85],
        [0.85, 0],
        [0.66, 0],
        [0, 1.56],
        [-0.66, 0]
      ],
      0.12,
      0.018
    );
    g.add(
      mesh(
        cg("tb3_base", () =>
          mergeParts([
            { geo: bevelBar(0.16, 0.16, 2.6, 0.02), matrix: M(0.46, 0.25, 0), color: 0x7c4a1e },
            { geo: bevelBar(0.16, 0.16, 2.6, 0.02), matrix: M(-0.46, 0.25, 0), color: 0x7c4a1e },
            { geo: bevelBar(1.08, 0.14, 0.16, 0.02), matrix: M(0, 0.25, 1.1), color: 0x7c4a1e },
            { geo: bevelBar(1.08, 0.14, 0.16, 0.02), matrix: M(0, 0.25, -1.1), color: 0x7c4a1e }
          ])
        ),
        bank.timber
      )
    );
    const frame = new THREE.Group();
    frame.position.y = 0.3;
    frame.add(
      mesh(
        cg("tb3_frame", () =>
          mergeParts([
            { geo: aTruss, matrix: M(0.45, 0.92, 0, 0, Math.PI / 2, 0), color: 0x5b3a1a },
            { geo: aTruss, matrix: M(-0.45, 0.92, 0, 0, Math.PI / 2, 0), color: 0x5b3a1a }
          ])
        ),
        bank.timber
      )
    );
    const arm = new THREE.Group();
    arm.position.set(0, 1.82, 0);
    add(arm, mesh(cg("tb3_arm", () => bevelBar(0.12, 0.12, 3.2, 0.02)), miniMat(0x6b4423, 0.78))).position.z = 0.55;
    const cw = mesh(
      cg("tb3_cw", () =>
        extrudeProfile(
          [
            [-0.26, -0.26],
            [0.26, -0.26],
            [0.2, 0.24],
            [-0.2, 0.24]
          ],
          0.5,
          0.03
        )
      ),
      metal
    );
    cw.position.set(0, -0.32, -1.0);
    arm.add(cw);
    const sling = mesh(cg("tb3_sling", () => latheProfile([[0.01, 0], [0.13, 0.03], [0.14, 0.11]], 10)), miniMat(LEATHER, 0.8));
    sling.position.set(0, 0, 2.1);
    arm.add(sling);
    frame.add(arm);
    g.add(frame);
    ud.frame = frame;
    ud.arm = arm;
    addWheels(
      [
        [0.56, 0.2, 0.9],
        [-0.56, 0.2, 0.9],
        [0.56, 0.2, -0.9],
        [-0.56, 0.2, -0.9]
      ],
      0.2
    );
  }
  g.userData = ud;
  return g;
}

/* ------------------------------------------------------------------------- */
/* Parachuting Soldier (Royal Golden Chute for Champion)                      */
/* ------------------------------------------------------------------------- */

export function buildParachuteSoldierMesh(isChampion = false) {
  const g = new THREE.Group();
  const h = humanoid({ metalTier: isChampion ? 7 : 2, cloth: isChampion ? 0xfacc15 : 0x1d4ed8, royal: isChampion });
  h.g.scale.setScalar(isChampion ? 0.95 : 0.8);
  g.add(h.g);
  const canopy = mesh(
    cg("chuteLathe", () =>
      latheProfile(
        [
          [0.58, 0],
          [0.52, 0.22],
          [0.34, 0.42],
          [0.03, 0.52]
        ],
        16
      )
    ),
    miniMat(isChampion ? 0xfacc15 : 0xf43f5e, 0.6, isChampion ? 0.4 : 0.05),
    false
  );
  canopy.material.side = THREE.DoubleSide;
  canopy.position.y = 1.32;
  canopy.userData.noOutline = true;
  g.add(canopy);
  return g;
}

/* ------------------------------------------------------------------------- */
/* 7 Map-Specific Sculpted Enemy Factions & Wave 15 Final Bosses              */
/* ------------------------------------------------------------------------- */

export function buildInvaderMesh(invOrType, bank) {
  const spec =
    typeof invOrType === "string"
      ? {
          type: invOrType,
          factionStyle: "amphibious",
          primaryHex: 0x0ea5e9,
          secondaryHex: 0xb45309,
          glowHex: 0x38bdf8,
          isFinalBoss: false
        }
      : invOrType;

  const type = spec.type || "scout";
  const style = spec.factionStyle || "amphibious";
  const primMat = miniMat(spec.primaryHex || 0x475569, 0.36, 0.72);
  const secMat = miniMat(spec.secondaryHex || 0xb45309, 0.4, 0.65);
  const glowMat = miniMat(spec.glowHex || 0x38bdf8, 0.2, 0.2, spec.glowHex || 0x38bdf8, 1.9);
  const g = new THREE.Group();

  if (type === "scout") {
    const hull = mesh(
      cg(`inv3_scout_${style}`, () => {
        const parts = [
          {
            geo: latheProfile([[0.05, 0], [0.3, 0.08], [0.32, 0.28], [0.22, 0.46], [0.03, 0.54]], 12),
            matrix: M(0, 0.14, 0)
          }
        ];
        if (style === "biomech" || style === "prism") {
          parts.push({
            geo: extrudeProfile([[0, 0], [0.22, 0.18], [0.06, 0.36], [-0.04, 0.18]], 0.05, 0.01),
            matrix: M(0, 0.56, -0.06, 0, Math.PI / 2, 0)
          });
        } else if (style === "airship" || style === "cosmic") {
          parts.push({
            geo: extrudeProfile([[-0.38, 0], [0.38, 0], [0.22, 0.08], [-0.22, 0.08]], 0.18, 0.015),
            matrix: M(0, 0.4, -0.05)
          });
        }
        return mergeParts(parts);
      }),
      primMat
    );
    g.add(hull);
    const visor = mesh(cg("inv3_sc_vis", () => bevelBar(0.24, 0.1, 0.1, 0.02)), glowMat, false);
    visor.position.set(0, 0.42, 0.25);
    visor.userData.noOutline = true;
    const wl = spokedWheel(0.16, secMat);
    wl.position.set(-0.3, 0.16, 0);
    const wr = spokedWheel(0.16, secMat);
    wr.position.set(0.3, 0.16, 0);
    const ant = mesh(cg("inv3_ant", () => latheProfile([[0.035, 0], [0.018, 0.26], [0.05, 0.32]], 8)), glowMat, false);
    ant.position.set(0, 0.66, 0);
    ant.userData.noOutline = true;
    g.add(visor, wl, wr, ant);
    g.userData = { wheelL: wl, wheelR: wr, antenna: ant };
  } else if (type === "saucer") {
    const body = mesh(
      cg(`inv3_saucer_${style}`, () => {
        const parts = [
          {
            geo: latheProfile([[0.12, -0.14], [0.58, -0.03], [0.62, 0.03], [0.34, 0.14], [0.24, 0.28], [0.02, 0.34]], 16),
            matrix: M(0, 0, 0)
          }
        ];
        if (style === "airship" || style === "amphibious") {
          parts.push({
            geo: extrudeProfile([[0, -0.1], [0.28, -0.14], [0.24, 0.18], [0, 0.1]], 0.04, 0.01),
            matrix: M(0, 0.08, -0.45, 0, Math.PI / 2, 0)
          });
        }
        return mergeParts(parts);
      }),
      primMat
    );
    g.add(body);
    const dome = mesh(cg("inv3_sc_dome", () => latheProfile([[0.25, 0], [0.22, 0.14], [0.02, 0.24]], 12)), glowMat, false);
    dome.position.y = 0.12;
    dome.userData.noOutline = true;
    const ring = mesh(cg("inv3_beam", () => new THREE.TorusGeometry(0.38, 0.042, 8, 20)), glowMat, false);
    ring.rotation.x = Math.PI / 2;
    ring.position.y = -0.26;
    ring.userData.noOutline = true;
    g.add(dome, ring);
    g.userData = { rim: ring };
  } else if (type === "brute") {
    const torso = mesh(
      cg(`inv3_brute_${style}`, () =>
        mergeParts([
          {
            geo: extrudeProfile(
              [
                [-0.32, -0.34],
                [0.32, -0.34],
                [0.42, 0.28],
                [0.24, 0.42],
                [-0.24, 0.42],
                [-0.42, 0.28]
              ],
              0.48,
              0.045
            ),
            matrix: M(0, 0.72, 0)
          },
          { geo: latheProfile([[0.22, 0], [0.24, 0.16], [0.16, 0.28], [0.03, 0.33]], 10), matrix: M(0, 1.08, 0.02) }
        ])
      ),
      primMat
    );
    g.add(torso);
    const core = mesh(cg("inv3_br_core", () => starGeometry(0.18, 0.09, 0.1)), glowMat, false);
    core.position.set(0, 0.76, 0.26);
    core.userData.noOutline = true;

    const armGeo = cg(`inv3_barm_${style}`, () =>
      mergeParts([
        { geo: bevelBar(0.2, 0.44, 0.2, 0.03), matrix: M(0, -0.18, 0) },
        {
          geo: extrudeProfile([[-0.1, 0], [0.1, 0], [0.15, -0.22], [0.04, -0.14], [-0.04, -0.14], [-0.15, -0.22]], 0.12, 0.015),
          matrix: M(0, -0.42, 0.04)
        }
      ])
    );
    const armL = new THREE.Group();
    armL.position.set(-0.48, 0.92, 0.06);
    armL.add(mesh(armGeo, secMat));
    const armR = new THREE.Group();
    armR.position.set(0.48, 0.92, 0.06);
    armR.add(mesh(armGeo, secMat));

    const legGeo = cg("inv3_bleg", () => bevelBar(0.22, 0.36, 0.24, 0.032));
    const legL = new THREE.Group();
    legL.position.set(-0.2, 0.36, 0);
    add(legL, mesh(legGeo, secMat)).position.y = -0.18;
    const legR = new THREE.Group();
    legR.position.set(0.2, 0.36, 0);
    add(legR, mesh(legGeo, secMat)).position.y = -0.18;

    g.add(core, armL, armR, legL, legR);
    g.userData = { armL, armR, legL, legR };
  } else if (type === "siege_walker") {
    g.add(
      mesh(
        cg(`inv3_sw_${style}`, () =>
          mergeParts([
            { geo: latheProfile([[0.52, 0], [0.62, 0.18], [0.46, 0.44], [0.12, 0.56]], 12), matrix: M(0, 0.92, 0) },
            { geo: bevelBar(0.88, 0.18, 0.88, 0.035), matrix: M(0, 0.9, 0) }
          ])
        ),
        primMat
      )
    );
    const cannon = mesh(
      cg("inv3_sw_gun", () => latheProfile([[0.15, -0.45], [0.11, 0.28], [0.17, 0.42], [0.15, 0.48]], 10)),
      secMat
    );
    cannon.rotation.x = Math.PI / 2;
    cannon.position.set(0, 1.24, 0.52);
    g.add(cannon);
    const eye = mesh(cg("inv3_sw_eye", () => bevelBar(0.38, 0.1, 0.08, 0.015)), glowMat, false);
    eye.position.set(0, 1.38, 0.48);
    eye.userData.noOutline = true;
    g.add(eye);
    const legs = [];
    const legGeo = cg("inv3_sw_leg", () =>
      extrudeProfile(
        [
          [-0.08, 0],
          [0.08, 0],
          [0.14, -0.45],
          [0.05, -0.96],
          [-0.05, -0.96],
          [-0.04, -0.45]
        ],
        0.12,
        0.018
      )
    );
    for (const [lx, lz] of [
      [0.48, 0.44],
      [-0.48, 0.44],
      [0.48, -0.44],
      [-0.48, -0.44]
    ]) {
      const pivot = new THREE.Group();
      pivot.position.set(lx, 0.94, lz);
      const leg = mesh(legGeo, secMat);
      if (lx < 0) leg.scale.x = -1;
      pivot.add(leg);
      g.add(pivot);
      legs.push(pivot);
    }
    g.userData = { walkerLegs: legs, cannon };
  } else {
    // Towering Faction Vanguard / Wave 15 Final Boss
    const bossHull = mesh(
      cg(`inv3_boss_${style}`, () => {
        const parts = [
          {
            geo: extrudeProfile(
              [
                [-0.64, -0.56],
                [0.64, -0.56],
                [0.78, 0.44],
                [0.44, 0.68],
                [-0.44, 0.68],
                [-0.78, 0.44]
              ],
              0.92,
              0.07
            ),
            matrix: M(0, 1.24, 0)
          },
          { geo: latheProfile([[0.42, 0], [0.46, 0.25], [0.3, 0.5], [0.06, 0.6]], 12), matrix: M(0, 1.84, 0.04) },
          { geo: latheProfile([[0.26, -0.36], [0.2, 0.24], [0.28, 0.36]], 10), matrix: M(-0.84, 1.62, 0.22, Math.PI / 2 - 0.14, 0, 0) },
          { geo: latheProfile([[0.26, -0.36], [0.2, 0.24], [0.28, 0.36]], 10), matrix: M(0.84, 1.62, 0.22, Math.PI / 2 - 0.14, 0, 0) }
        ];
        if (style === "biomech") {
          // Shogun Cyber-Mantis scythe crests
          const scythe = extrudeProfile([[0, 0], [0.65, 0.42], [0.85, 0.1], [0.35, -0.12]], 0.08, 0.02);
          parts.push({ geo: scythe, matrix: M(0.75, 1.85, 0.2, 0.2, -0.4, 0.3) });
          parts.push({ geo: scythe, matrix: M(-0.75, 1.85, 0.2, 0.2, Math.PI + 0.4, -0.3) });
        } else if (style === "airship") {
          // Sky-Galleon dirigible envelope dorsal hull
          parts.push({ geo: latheProfile([[0.05, -1.1], [0.52, -0.5], [0.56, 0.5], [0.05, 1.1]], 14), matrix: M(0, 2.55, -0.1, Math.PI / 2, 0, 0) });
        } else if (style === "prism" || style === "cosmic") {
          // Floating prism / astral crown spires
          parts.push({ geo: latheProfile([[0.22, 0], [0.16, 0.6], [0.01, 0.95]], 6), matrix: M(-0.62, 2.05, -0.15, -0.15, 0, 0.28) });
          parts.push({ geo: latheProfile([[0.22, 0], [0.16, 0.6], [0.01, 0.95]], 6), matrix: M(0.62, 2.05, -0.15, -0.15, 0, -0.28) });
        } else {
          // Dread-Walker / Vulcan / Chronos shoulder smokestacks & gear halo
          parts.push({ geo: gearGeometry(0.55, 0.1, 10), matrix: M(0, 1.65, -0.54) });
        }
        return mergeParts(parts);
      }),
      primMat
    );
    g.add(bossHull);

    const visor = mesh(cg("inv3_boss_vis", () => bevelBar(0.62, 0.16, 0.12, 0.02)), glowMat, false);
    visor.position.set(0, 2.05, 0.42);
    visor.userData.noOutline = true;
    const radar = mesh(cg("inv3_boss_rad", () => new THREE.TorusGeometry(0.36, 0.048, 8, 20)), glowMat, false);
    radar.position.set(0, 2.52, -0.04);
    radar.userData.noOutline = true;

    const legGeo = cg("inv3_boss_leg", () => bevelBar(0.36, 0.62, 0.42, 0.045));
    const legL = new THREE.Group();
    legL.position.set(-0.4, 0.62, 0);
    add(legL, mesh(legGeo, secMat)).position.y = -0.31;
    const legR = new THREE.Group();
    legR.position.set(0.4, 0.62, 0);
    add(legR, mesh(legGeo, secMat)).position.y = -0.31;

    const spotlight = new THREE.Mesh(
      cg("inv3_boss_spot", () => new THREE.CylinderGeometry(0.4, 2.0, 5.4, 18, 1, true)),
      new THREE.MeshBasicMaterial({
        color: spec.glowHex || 0xfda4af,
        transparent: true,
        opacity: spec.isFinalBoss ? 0.24 : 0.16,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        side: THREE.DoubleSide
      })
    );
    spotlight.position.y = 2.7;
    spotlight.userData.noOutline = true;
    g.add(visor, radar, legL, legR, spotlight);
    g.scale.setScalar(spec.isFinalBoss ? 1.52 : 1.28);
    g.userData = { radar, legL, legR, spotlight };
  }

  attachInkOutlineToGroup(g, type === "megabot" ? 0.014 : 0.018);
  return g;
}

/* ------------------------------------------------------------------------- */
/* 4-Stage Destructible AoE2 Castle Keep + Active Garrison + Scaffolding      */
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

  // Flared LatheGeometry watchtowers + beveled ExtrudeGeometry Gothic gatehouse arch + Keep citadel
  const towerDrum = latheProfile(
    [
      [1.02, 0],
      [0.9, 0.45],
      [0.82, 3.65],
      [0.94, 3.92],
      [0.94, 4.15]
    ],
    14
  );
  const gateArch = extrudeProfile(
    [
      [-1.55, 0],
      [-0.82, 0],
      [-0.82, 1.55],
      [-0.44, 2.1],
      [0.44, 2.1],
      [0.82, 1.55],
      [0.82, 0],
      [1.55, 0],
      [1.55, 3.05],
      [-1.55, 3.05]
    ],
    1.18,
    0.055
  );

  const core = mesh(
    mergeParts([
      { geo: bevelBar(7.8, 0.34, 8.2, 0.06), matrix: M(0, 0.17, 0), color: 0x94a3b8 },
      { geo: bevelBar(5.4, 2.05, 0.62, 0.05), matrix: M(0.1, 1.32, -2.9), color: 0xd4d4d8 },
      { geo: bevelBar(5.4, 2.05, 0.62, 0.05), matrix: M(0.1, 1.32, 2.9), color: 0xd4d4d8 },
      { geo: bevelBar(0.62, 2.05, 5.4, 0.05), matrix: M(2.75, 1.32, 0), color: 0xd4d4d8 },
      { geo: bevelBar(0.62, 2.05, 1.7, 0.05), matrix: M(-2.6, 1.32, 2.0), color: 0xd4d4d8 },
      { geo: bevelBar(2.8, 3.9, 3.0, 0.06), matrix: M(0.6, 2.25, 0), color: 0xe4e4e7 },
      { geo: gateArch, matrix: M(-3.0, 1.65, 0, 0, Math.PI / 2, 0), color: 0xd4d4d8 },
      { geo: towerDrum, matrix: M(-2.7, 0.16, -2.9), color: 0xe4e4e7 },
      { geo: towerDrum, matrix: M(-2.7, 0.16, 2.9), color: 0xe4e4e7 },
      { geo: towerDrum, matrix: M(2.8, 0.16, -2.9), color: 0xe4e4e7 },
      { geo: towerDrum, matrix: M(2.8, 0.16, 2.9), color: 0xe4e4e7 }
    ]),
    bank.stone
  );
  core.receiveShadow = true;
  g.add(core);

  // Breachable west curtain wall segment (collapses at critical stage)
  const breachWall = mesh(
    mergeParts([{ geo: bevelBar(0.62, 2.05, 1.7, 0.05), matrix: M(-2.6, 1.32, -2.0), color: 0xd4d4d8 }]),
    bank.stone
  );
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

  // Iron portcullis lattice + glowing arcane shockwave threshold sigil
  const portParts = [{ geo: bevelBar(0.08, 0.1, 1.45, 0.015), matrix: M(-3.55, 1.75, 0) }];
  for (let b = -3; b <= 3; b += 1) {
    portParts.push({ geo: bevelBar(0.06, 1.65, 0.06, 0.01), matrix: M(-3.55, 1.05, b * 0.21) });
  }
  const portcullis = mesh(mergeParts(portParts), bank.iron);
  g.add(portcullis);

  const portcullisRuneRing = new THREE.Mesh(
    new THREE.RingGeometry(0.95, 1.32, 6),
    new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.42,
      side: THREE.DoubleSide,
      depthWrite: false
    })
  );
  portcullisRuneRing.rotation.x = -Math.PI / 2;
  portcullisRuneRing.position.set(-4.0, 0.22, 0);
  portcullisRuneRing.userData.noOutline = true;
  g.add(portcullisRuneRing);

  // Beveled extruded merlon crenellations
  const crenSpots = [];
  for (let i = 0; i < 9; i += 1) {
    const x = -2.2 + i * 0.6;
    crenSpots.push([x, 2.5, -2.9], [x, 2.5, 2.9]);
  }
  for (let i = 0; i < 8; i += 1) crenSpots.push([2.75, 2.5, -2.1 + i * 0.6]);
  for (let i = 0; i < 4; i += 1) {
    const x = -0.6 + i * 0.6;
    crenSpots.push([x, 4.3, -1.38], [x, 4.3, 1.38]);
  }
  for (const [tx, tz] of [
    [-2.7, -2.9],
    [-2.7, 2.9],
    [2.8, -2.9],
    [2.8, 2.9]
  ]) {
    for (let k = 0; k < 6; k += 1) {
      const a = (k / 6) * Math.PI * 2;
      crenSpots.push([tx + Math.cos(a) * 0.78, 4.42, tz + Math.sin(a) * 0.78]);
    }
  }
  const crenGeo = extrudeProfile(
    [
      [-0.16, -0.18],
      [0.16, -0.18],
      [0.16, 0.12],
      [0, 0.2],
      [-0.16, 0.12]
    ],
    0.3,
    0.025
  );
  const makeCren = (filterFn, jitter) =>
    mesh(
      mergeParts(
        crenSpots
          .map((p, idx) => ({ p, idx }))
          .filter(({ idx }) => filterFn(idx))
          .map(({ p }) => ({
            geo: crenGeo,
            matrix: M(
              p[0],
              p[1] - (jitter ? rand() * 0.12 : 0),
              p[2],
              jitter ? (rand() - 0.5) * 0.3 : 0,
              rand() * 0.2,
              jitter ? (rand() - 0.5) * 0.3 : 0
            ),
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

  // Exposed timber beams at heavy damage
  const beams = mesh(
    mergeParts([
      { geo: bevelBar(4.8, 0.14, 0.14, 0.02), matrix: M(0.1, 2.34, -2.9, 0, 0, 0.03), color: 0x5b3a1a },
      { geo: bevelBar(4.8, 0.14, 0.14, 0.02), matrix: M(0.1, 2.34, 2.9, 0, 0, -0.04), color: 0x5b3a1a },
      { geo: bevelBar(0.14, 0.14, 2.6, 0.02), matrix: M(0.6, 4.15, 0, 0.05, 0, 0), color: 0x5b3a1a },
      { geo: blobGeometry(0.28, 0, 4, 0.4, { flat: true }), matrix: M(-1.2, 0.3, -3.5), color: 0xa1a1aa },
      { geo: blobGeometry(0.22, 0, 8, 0.4, { flat: true }), matrix: M(1.4, 0.25, 3.5), color: 0x9ca3af }
    ]),
    bank.timber
  );
  beams.visible = false;
  g.add(beams);

  // Sculpted LatheGeometry pagoda-flared roofs + golden rings
  const roofHex = new THREE.Color(bannerColor).lerp(new THREE.Color(0x1e293b), 0.3).getHex();
  const towerSpire = latheProfile(
    [
      [1.12, 0],
      [0.84, 0.38],
      [0.48, 0.88],
      [0.04, 1.38]
    ],
    14
  );
  const roofs = mesh(
    mergeParts([
      { geo: towerSpire, matrix: M(-2.7, 4.3, 2.9), color: roofHex },
      { geo: towerSpire, matrix: M(2.8, 4.3, -2.9), color: roofHex },
      { geo: towerSpire, matrix: M(2.8, 4.3, 2.9), color: roofHex },
      { geo: latheProfile([[2.15, 0], [1.45, 0.65], [0.1, 1.65]], 4), matrix: M(0.6, 4.2, 0, 0, Math.PI / 4, 0), color: roofHex }
    ]),
    bank.timber
  );
  g.add(roofs);
  const nwRoof = mesh(mergeParts([{ geo: towerSpire, matrix: M(0, 0, 0), color: roofHex }]), bank.timber);
  nwRoof.position.set(-2.7, 4.3, -2.9);
  g.add(nwRoof);

  const goldTrim = new THREE.Group();
  for (const [tx, tz] of [
    [-2.7, -2.9],
    [-2.7, 2.9],
    [2.8, -2.9],
    [2.8, 2.9]
  ]) {
    const ring = mesh(new THREE.TorusGeometry(1.0, 0.05, 6, 24), getOsrsGoldTrimMaterial(), false);
    ring.rotation.x = Math.PI / 2;
    ring.position.set(tx, 4.28, tz);
    ring.userData.noOutline = true;
    goldTrim.add(ring);
  }
  g.add(goldTrim);

  // Crack & scorch decals
  const decalMat = (heavy) =>
    new THREE.MeshStandardMaterial({
      map: getDamageCrackTexture(heavy),
      transparent: true,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      roughness: 0.9
    });
  const decalsLight = new THREE.Group();
  const decalsHeavy = new THREE.Group();
  const decalSpots = [
    { x: -0.82, y: 2.6, z: 0, ry: -Math.PI / 2, w: 2.2, h: 2.4 },
    { x: -3.6, y: 1.8, z: -0.95, ry: -Math.PI / 2, w: 0.95, h: 1.8 },
    { x: 0.1, y: 1.3, z: -3.22, ry: Math.PI, w: 3.0, h: 1.6 },
    { x: 0.1, y: 1.3, z: 3.22, ry: 0, w: 3.0, h: 1.6 },
    { x: -3.6, y: 1.8, z: 0.95, ry: -Math.PI / 2, w: 0.95, h: 1.8 }
  ];
  decalSpots.forEach((d, i) => {
    const pl = new THREE.Mesh(new THREE.PlaneGeometry(d.w, d.h), decalMat(false));
    pl.position.set(d.x, d.y, d.z);
    pl.rotation.y = d.ry;
    pl.userData.noOutline = true;
    decalsLight.add(pl);
    if (i < 4) {
      const ph = new THREE.Mesh(new THREE.PlaneGeometry(d.w * 0.9, d.h * 0.9), decalMat(true));
      ph.position.set(d.x + (d.ry === -Math.PI / 2 ? -0.01 : 0), d.y - 0.1, d.z + (d.ry === 0 ? 0.01 : d.ry === Math.PI ? -0.01 : 0));
      ph.rotation.y = d.ry;
      ph.userData.noOutline = true;
      decalsHeavy.add(ph);
    }
  });
  decalsLight.visible = false;
  decalsHeavy.visible = false;
  g.add(decalsLight, decalsHeavy);

  // Fluttering class banners
  const intactTex = getClassBannerTexture(className, bannerColor);
  const tatteredTex = getTatteredBannerTexture(className, bannerColor);
  const bannerMat = patchDefendSwayMaterial(
    new THREE.MeshStandardMaterial({
      map: intactTex,
      side: THREE.DoubleSide,
      roughness: 0.7,
      alphaTest: 0.4,
      transparent: true
    }),
    shared,
    { key: `keepBanner:${className}`, start: 0.05, amp: 0.16 }
  );
  const banners = [];
  for (const [bx, by, bz] of [
    [-3.6, 2.85, -1.0],
    [-3.6, 2.85, 1.0],
    [0.6, 6.1, 0],
    [2.8, 5.85, 2.9]
  ]) {
    const pole = mesh(cg("keepPole", () => latheProfile([[0.032, -0.75], [0.032, 0.75]], 6)), bank.brass);
    const bg = new THREE.Group();
    bg.position.set(bx, by, bz);
    pole.position.set(0, 0.2, 0);
    bg.add(pole);
    const flag = new THREE.Mesh(new THREE.PlaneGeometry(0.78, 1.12, 4, 6), bannerMat);
    flag.position.set(-0.4, 0.3, 0);
    flag.rotation.y = Math.PI / 2;
    flag.userData.noOutline = true;
    bg.add(flag);
    g.add(bg);
    banners.push(bg);
  }

  // Warm torches
  const torches = [];
  for (const [tx, ty, tz] of [
    [-3.65, 1.75, -0.95],
    [-3.65, 1.75, 0.95],
    [-3.55, 3.0, -2.9],
    [-3.55, 3.0, 2.9]
  ]) {
    const t = mesh(cg("torch", () => blobGeometry(0.11, 1, 3, 0.2, { sy: 1.55 })), bank.torch, false);
    t.position.set(tx, ty, tz);
    t.userData.noOutline = true;
    g.add(t);
    torches.push(t);
  }

  // Active Keep Garrison 1: 4 Corner Watchtower Archers (stationed on the 4 watchtower balconies)
  const watchtowerArchers = [];
  const towerBalconies = [
    [-3.45, 4.3, -2.9],
    [-3.45, 4.3, 2.9],
    [2.05, 4.3, -2.9],
    [2.05, 4.3, 2.9]
  ];
  for (const [ax, ay, az] of towerBalconies) {
    const h = humanoid({ metalTier: 4, cloth: new THREE.Color(bannerColor).getHex(), light: true, plume: true });
    const bow = rangedWeaponMesh("bow", 4);
    bow.position.set(0, -0.13, 0.12);
    bow.rotation.y = Math.PI / 2;
    h.elbowR.add(bow);
    h.rightArm.rotation.x = -1.18;
    h.g.position.set(ax, ay, az);
    h.g.rotation.y = -Math.PI / 2;
    h.g.scale.setScalar(0.84);
    h.g.visible = false;
    g.add(h.g);
    watchtowerArchers.push(h);
  }

  // Active Keep Garrison 2: 2 Rooftop Battlement Scorpions (Siege Tier >= 2)
  const rooftopScorpions = [];
  for (const [sx, sy, sz] of [
    [-2.55, 2.32, -1.35],
    [-2.55, 2.32, 1.35]
  ]) {
    const sc = buildSiegeMesh("scorpion", 5, bank);
    sc.position.set(sx, sy, sz);
    sc.rotation.y = -Math.PI / 2;
    sc.scale.setScalar(0.76);
    sc.visible = false;
    g.add(sc);
    rooftopScorpions.push(sc);
  }

  // Active Keep Garrison 3: Upper Keep Battlement Trebuchet (Siege Tier >= 5)
  const rooftopTrebuchet = buildSiegeMesh("trebuchet", 6, bank);
  rooftopTrebuchet.position.set(0.6, 4.18, 0);
  rooftopTrebuchet.rotation.y = -Math.PI / 2;
  rooftopTrebuchet.scale.setScalar(0.62);
  rooftopTrebuchet.visible = false;
  g.add(rooftopTrebuchet);

  // Full Timber Repair Scaffolding + Swinging Builder Hammers (shown during 1h rebuild & repairs)
  const scaffold = new THREE.Group();
  scaffold.add(
    mesh(
      mergeParts([
        { geo: latheProfile([[0.055, 0], [0.05, 3.5]], 6), matrix: M(-4.05, 0, -2.8), color: 0xa16207 },
        { geo: latheProfile([[0.055, 0], [0.05, 3.5]], 6), matrix: M(-4.05, 0, -1.2), color: 0xa16207 },
        { geo: latheProfile([[0.055, 0], [0.05, 3.5]], 6), matrix: M(-4.05, 0, 1.2), color: 0xa16207 },
        { geo: latheProfile([[0.055, 0], [0.05, 3.5]], 6), matrix: M(-4.05, 0, 2.8), color: 0xa16207 },
        { geo: latheProfile([[0.055, 0], [0.05, 3.2]], 6), matrix: M(-1.8, 0, -3.55), color: 0xa16207 },
        { geo: latheProfile([[0.055, 0], [0.05, 3.2]], 6), matrix: M(1.6, 0, -3.55), color: 0xa16207 },
        { geo: latheProfile([[0.055, 0], [0.05, 3.2]], 6), matrix: M(-1.8, 0, 3.55), color: 0xa16207 },
        { geo: latheProfile([[0.055, 0], [0.05, 3.2]], 6), matrix: M(1.6, 0, 3.55), color: 0xa16207 },
        { geo: bevelBar(0.55, 0.07, 5.9, 0.01), matrix: M(-3.85, 1.15, 0), color: 0xca8a04 },
        { geo: bevelBar(0.55, 0.07, 5.9, 0.01), matrix: M(-3.85, 2.4, 0), color: 0xca8a04 },
        { geo: bevelBar(4.2, 0.07, 0.5, 0.01), matrix: M(-0.1, 1.5, -3.45), color: 0xca8a04 },
        { geo: bevelBar(4.2, 0.07, 0.5, 0.01), matrix: M(-0.1, 1.5, 3.45), color: 0xca8a04 },
        { geo: bevelBar(0.06, 0.06, 2.1, 0.01), matrix: M(-4.05, 1.75, -2.0, 0.6, 0, 0), color: 0xa16207 },
        { geo: bevelBar(0.06, 0.06, 2.1, 0.01), matrix: M(-4.05, 1.75, 2.0, -0.6, 0, 0), color: 0xa16207 }
      ]),
      bank.timber
    )
  );
  const builderHammers = [];
  const hammerGeo = cg("builderHammer", () =>
    mergeParts([
      { geo: latheProfile([[0.025, 0], [0.02, 0.42]], 6), matrix: M(0, 0, 0), color: TIMBER },
      { geo: bevelBar(0.1, 0.1, 0.24, 0.018), matrix: M(0, 0.42, 0), color: 0xfacc15 }
    ])
  );
  for (const [hx, hy, hz] of [
    [-3.75, 1.35, -1.8],
    [-3.75, 2.55, 0.9],
    [-0.2, 1.7, -3.35]
  ]) {
    const hm = new THREE.Group();
    hm.position.set(hx, hy, hz);
    hm.add(mesh(hammerGeo, plainVertexMat()));
    scaffold.add(hm);
    builderHammers.push(hm);
  }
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
    portcullis,
    portcullisRuneRing,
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
    archers: watchtowerArchers,
    watchtowerArchers,
    rooftopScorpions,
    rooftopTrebuchet,
    scaffold,
    builderHammers,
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
      [-0.2, 1.65, -3.3]
    ]
  };
  return g;
}
