// High-craft procedural 3D assets for the HD-2D Safari diorama.
// Multi-part models are merged into single vertex-colored geometries and drawn with
// THREE.InstancedMesh (one draw call per model type), sharing procedural detail textures.
// Includes: crossed-blade tall grass, ruffled oaks, cypresses, obsidian spires, amber crystals,
// coconut palms, brain & staghorn corals, fluted marble columns, rune obelisks, boulders,
// post-and-rail fences, carved archways with banners, signposts, Pokeblock Feeder Shrines,
// Acro balance rails, Mach ramp boards, carved stairs, ledge lips, kerbs, wildflowers, lotus,
// reeds, starfish, ferns, rubble, lava pools, contact shadows, light shafts, particle pools.
// Strictly ZERO emojis and ZERO SVG.

import * as THREE from "three";
import { mergeVertices } from "three/addons/utils/BufferGeometryUtils.js";
import {
  ACRO_RAILS,
  BIOME_CENTERS,
  ENCOUNTER_PATCHES,
  JUMP_ISLANDS,
  LEDGES,
  MACH_SLOPES,
  MAGMA_POOLS,
  STAIR_BOXES,
  WATER_LEVEL,
  WORLD_HALF,
  fbm2,
  getActiveBiome,
  getBiomeAtPosition,
  getTerrainHeight,
  getWalkHeight,
  isInsideAcroRail,
  mulberry32,
  trailDistance
} from "./safari-terrain.js";
import {
  getBannerTexture,
  getContactShadowTexture,
  getDetailTextures,
  getGrassBladeTexture,
  getParticleAtlasTexture,
  getSignTexture,
  PARTICLE_TILE_COUNT
} from "./safari-textures.js";
import {
  createDriftPointsMaterial,
  createLightShaftMaterial,
  createMagmaMaterial,
  createPoolPointsMaterial,
  patchGrassMaterial,
  patchStandardMaterial,
  patchPropMaterial,
  patchSwayMaterial
} from "./safari-shaders.js";

/* ------------------------------------------------------------------------- */
/* Geometry helpers                                                          */
/* ------------------------------------------------------------------------- */

const _m = new THREE.Matrix4();
const _q = new THREE.Quaternion();
const _e = new THREE.Euler();
const _v = new THREE.Vector3();
const _s = new THREE.Vector3();
const _c = new THREE.Color();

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

// Smooth noise-displaced blob (ruffled canopies, boulders, coral)
export function blobGeometry(radius, detail, seed, amp, { sy = 1, ridges = 0, flat = false } = {}) {
  let g = new THREE.IcosahedronGeometry(radius, detail);
  g.deleteAttribute("uv");
  g.deleteAttribute("normal");
  g = mergeVertices(g);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i += 1) {
    _v.fromBufferAttribute(p, i);
    const d = _v.clone().normalize();
    let n = fbm2(d.x * 2.3 + seed * 1.7 + d.y * 1.9, d.z * 2.3 - seed * 0.9 - d.y * 1.3, 3) - 0.5;
    if (ridges > 0) n += Math.sin(d.x * ridges + Math.sin(d.z * ridges * 0.7) * 2.0 + d.y * ridges * 0.5) * 0.18;
    const r = radius * (1 + n * amp);
    p.setXYZ(i, d.x * r, d.y * r * sy, d.z * r);
  }
  if (flat) {
    g = g.toNonIndexed();
    g.computeVertexNormals();
  } else {
    g.computeVertexNormals();
  }
  const uvs = new Float32Array(g.attributes.position.count * 2);
  for (let i = 0; i < g.attributes.position.count; i += 1) {
    uvs[i * 2] = g.attributes.position.getX(i) * 0.9 + g.attributes.position.getY(i) * 0.3;
    uvs[i * 2 + 1] = g.attributes.position.getZ(i) * 0.9 + g.attributes.position.getY(i) * 0.5;
  }
  g.setAttribute("uv", new THREE.BufferAttribute(uvs, 2));
  return g;
}

function bendGeometry(g, fn) {
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i += 1) {
    _v.fromBufferAttribute(p, i);
    fn(_v);
    p.setXYZ(i, _v.x, _v.y, _v.z);
  }
  g.computeVertexNormals();
  return g;
}

const hex = (h) => new THREE.Color(h);
const canopyColor = (warm, cool, cy, span) => (v, n, out) => {
  const up = THREE.MathUtils.clamp((v.y - (cy - span)) / (span * 2), 0, 1);
  const light = THREE.MathUtils.clamp(n.y * 0.5 + 0.5, 0, 1);
  out.copy(cool).lerp(warm, up * 0.6 + light * 0.4);
};

/* ------------------------------------------------------------------------- */
/* Model geometries                                                          */
/* ------------------------------------------------------------------------- */

function oakGeometries(lite = false) {
  const trunk = bendGeometry(new THREE.CylinderGeometry(0.16, 0.34, 2.4, 9, 6), (v) => {
    const t = (v.y + 1.2) / 2.4;
    v.x += Math.sin(t * 2.4) * 0.16;
    v.z += Math.cos(t * 1.7) * 0.06;
    v.y += 1.2;
  });
  const parts = [{ geo: trunk, color: 0x6b4a2f }];
  for (let i = 0; i < 4; i += 1) {
    const a = (i / 4) * Math.PI * 2 + 0.4;
    parts.push({ geo: new THREE.CylinderGeometry(0.05, 0.16, 0.7, 6), matrix: M(Math.cos(a) * 0.28, 0.16, Math.sin(a) * 0.28, Math.sin(a) * 1.1, 0, -Math.cos(a) * 1.1), color: 0x5a3d26 });
  }
  for (let i = 0; i < 3; i += 1) {
    const a = (i / 3) * Math.PI * 2;
    parts.push({ geo: new THREE.CylinderGeometry(0.04, 0.09, 1.0, 6), matrix: M(Math.cos(a) * 0.3 + 0.2, 2.1, Math.sin(a) * 0.3, Math.sin(a) * 0.9, 0, -Math.cos(a) * 0.9), color: 0x5e412a });
  }
  const trunkGeo = mergeParts(parts);

  const warm = hex(0x9bd94a);
  const cool = hex(0x1f5a2c);
  const clusters = lite
    ? [[0.2, 2.9, 0, 1.05], [-0.6, 2.6, 0.3, 0.8], [0.7, 2.6, -0.3, 0.8], [0.1, 3.5, 0.1, 0.7]]
    : [[0.2, 2.85, 0, 1.0], [-0.72, 2.55, 0.35, 0.78], [0.78, 2.6, -0.32, 0.8], [0.0, 2.55, -0.8, 0.72], [-0.2, 2.55, 0.85, 0.7], [0.1, 3.5, 0.1, 0.72], [0.55, 3.25, 0.45, 0.55]];
  const cParts = clusters.map((c, i) => ({
    geo: blobGeometry(c[3], lite ? 0 : 1, i * 3.1 + 1, 0.42, { sy: 0.82 }),
    matrix: M(c[0], c[1], c[2]),
    colorFn: canopyColor(warm, cool, 2.9, 0.9)
  }));
  return { trunk: trunkGeo, canopy: mergeParts(cParts) };
}

function cypressGeometries(lite = false) {
  const trunk = bendGeometry(new THREE.CylinderGeometry(0.12, 0.42, 3.0, 8, 5), (v) => {
    v.y += 1.5;
    v.x += Math.sin(v.y * 1.3) * 0.05;
  });
  const parts = [{ geo: trunk, color: 0x5b5544 }];
  for (let i = 0; i < 5; i += 1) {
    const a = (i / 5) * Math.PI * 2;
    parts.push({ geo: new THREE.ConeGeometry(0.09, 0.45, 6), matrix: M(Math.cos(a) * 0.62, 0.2, Math.sin(a) * 0.62), color: 0x6d6a52 });
  }
  const trunkGeo = mergeParts(parts);
  const warm = hex(0x7fbf6a);
  const cool = hex(0x173f33);
  const tiers = lite ? [[2.4, 0.95, 1.3], [3.5, 0.7, 1.1]] : [[2.2, 1.0, 1.25], [3.0, 0.85, 1.2], [3.8, 0.62, 1.1], [4.4, 0.38, 0.9]];
  const cParts = tiers.map((t, i) => ({
    geo: blobGeometry(t[1], lite ? 0 : 1, i * 2.3 + 7, 0.35, { sy: t[2] }),
    matrix: M(Math.sin(i) * 0.12, t[0], Math.cos(i) * 0.1),
    colorFn: canopyColor(warm, cool, 3.2, 1.4)
  }));
  if (!lite) {
    for (let i = 0; i < 6; i += 1) {
      const a = (i / 6) * Math.PI * 2;
      cParts.push({ geo: new THREE.ConeGeometry(0.05, 0.9, 4), matrix: M(Math.cos(a) * 0.82, 1.55, Math.sin(a) * 0.82, Math.PI), color: 0x8a9a7a });
    }
  }
  return { trunk: trunkGeo, canopy: mergeParts(cParts) };
}

function spireGeometry() {
  const parts = [];
  const mk = (r, h, x, z, tilt, seed) => {
    const g = new THREE.ConeGeometry(r, h, 5, 3);
    bendGeometry(g, (v) => {
      const k = fbm2(v.x * 3 + seed, v.z * 3 + v.y, 2) - 0.5;
      v.x += k * r * 0.5;
      v.z += k * r * 0.4;
      v.y += h * 0.5;
    });
    return { geo: g, matrix: M(x, 0, z, tilt, seed, tilt * 0.6), colorFn: (vv, n, out) => out.set(0x1d1626).lerp(hex(0x4c3a5e), Math.max(0, n.y) * 0.6) };
  };
  parts.push(mk(0.55, 2.8, 0, 0, 0.05, 1));
  parts.push(mk(0.32, 1.7, 0.5, 0.25, 0.25, 2));
  parts.push(mk(0.26, 1.2, -0.42, -0.3, -0.3, 3));
  const g = mergeParts(parts);
  g.computeVertexNormals();
  return g;
}

function crystalGeometries() {
  const parts = [];
  const shards = [[0, 0, 0, 0.22, 1.25], [0.3, 0, 0.1, 0.15, 0.85, 0.4], [-0.28, 0, 0.12, 0.14, 0.75, -0.45], [0.05, 0, -0.3, 0.13, 0.7, 0.3, 0.5], [-0.12, 0, 0.32, 0.1, 0.55, -0.2, -0.5]];
  for (const s of shards) {
    const body = new THREE.CylinderGeometry(s[3], s[3] * 1.1, s[4], 6);
    const tip = new THREE.ConeGeometry(s[3], s[3] * 1.8, 6);
    const tiltX = s[5] || 0;
    const tiltZ = s[6] || 0;
    parts.push({ geo: body, matrix: M(s[0], s[4] * 0.5, s[2], tiltX, 0, tiltZ), color: 0xffffff });
    const m = M(s[0], s[4] * 0.5, s[2], tiltX, 0, tiltZ).multiply(M(0, s[4] * 0.5 + s[3] * 0.9, 0));
    parts.push({ geo: tip, matrix: m, color: 0xffffff });
  }
  const crystal = mergeParts(parts);
  crystal.computeVertexNormals();
  const rock = mergeParts([{ geo: blobGeometry(0.55, 1, 4, 0.5, { sy: 0.45, flat: true }), matrix: M(0, 0.05, 0), color: 0x2a2026 }]);
  return { crystal, rock };
}

function palmGeometries() {
  const parts = [];
  const segs = 9;
  for (let i = 0; i < segs; i += 1) {
    const t = i / segs;
    const g = new THREE.CylinderGeometry(0.16 - t * 0.05, 0.19 - t * 0.05, 0.42, 8);
    const x = Math.sin(t * 1.4) * 0.9;
    const y = 0.21 + i * 0.4;
    parts.push({ geo: g, matrix: M(x, y, 0, 0, 0, -Math.cos(t * 1.4) * 0.28), color: i % 2 ? 0x8b6b45 : 0x7a5a38 });
  }
  const top = { x: Math.sin(1.4) * 0.9, y: 0.21 + segs * 0.4 };
  for (let i = 0; i < 3; i += 1) {
    const a = (i / 3) * Math.PI * 2;
    parts.push({ geo: new THREE.SphereGeometry(0.13, 8, 6), matrix: M(top.x + Math.cos(a) * 0.16, top.y - 0.12, Math.sin(a) * 0.16), color: 0x5b3a1a });
  }
  const trunk = mergeParts(parts);
  const fronds = [];
  for (let i = 0; i < 8; i += 1) {
    const a = (i / 8) * Math.PI * 2;
    const g = new THREE.PlaneGeometry(0.5, 2.0, 1, 8);
    bendGeometry(g, (v) => {
      const t = (v.y + 1.0) / 2.0;
      v.x *= 1 - t * 0.75;
      v.z = -t * t * 0.95;
      v.y = t * 2.0;
    });
    fronds.push({
      geo: g,
      matrix: M(top.x, top.y + 0.05, 0, 0, a, 0).multiply(M(0, 0, 0, -1.1, 0, 0)),
      colorFn: (v, n, out) => out.set(0x2f7a2a).lerp(hex(0x9be15d), THREE.MathUtils.clamp(v.length() / 2.2, 0, 1))
    });
  }
  return { trunk, fronds: mergeParts(fronds) };
}

function brainCoralGeometry() {
  return mergeParts([{ geo: blobGeometry(0.62, 3, 9, 0.18, { sy: 0.7, ridges: 18 }), matrix: M(0, 0.25, 0), colorFn: (v, n, out) => out.set(0xf472b6).lerp(hex(0xfb923c), THREE.MathUtils.clamp(v.y + 0.3, 0, 1)) }]);
}

function staghornGeometry() {
  const parts = [];
  const rnd = mulberry32(77);
  const branch = (x, y, z, dir, len, r, depth) => {
    const g = new THREE.CylinderGeometry(r * 0.6, r, len, 6);
    g.translate(0, len * 0.5, 0);
    _q.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir);
    const m = new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), _q.clone(), new THREE.Vector3(1, 1, 1));
    parts.push({ geo: g, matrix: m, colorFn: (v, n, out) => out.set(0xc084fc).lerp(hex(0xfde68a), THREE.MathUtils.clamp((y + v.y) / 1.4, 0, 1)) });
    if (depth <= 0) return;
    const end = new THREE.Vector3(x, y, z).addScaledVector(dir, len);
    for (let i = 0; i < 2; i += 1) {
      const nd = dir.clone().add(new THREE.Vector3((rnd() - 0.5) * 1.3, 0.3, (rnd() - 0.5) * 1.3)).normalize();
      branch(end.x, end.y, end.z, nd, len * 0.72, r * 0.65, depth - 1);
    }
  };
  for (let i = 0; i < 3; i += 1) {
    const a = (i / 3) * Math.PI * 2;
    branch(0, 0, 0, new THREE.Vector3(Math.cos(a) * 0.4, 1, Math.sin(a) * 0.4).normalize(), 0.55, 0.09, 2);
  }
  return mergeParts(parts);
}

function columnGeometry() {
  const shaft = new THREE.CylinderGeometry(0.42, 0.46, 2.6, 20, 6);
  const rnd = mulberry32(5);
  bendGeometry(shaft, (v) => {
    const a = Math.atan2(v.z, v.x);
    const flute = 1 - Math.max(0, Math.cos(a * 10)) * 0.07;
    v.x *= flute;
    v.z *= flute;
    v.y += 1.3 + 0.35;
    if (v.y > 2.6) v.y -= (Math.sin(a * 2 + 1.3) * 0.5 + 0.5) * 0.6 + rnd() * 0.08;
  });
  return mergeParts([
    { geo: new THREE.BoxGeometry(1.15, 0.22, 1.15), matrix: M(0, 0.11, 0), color: 0xd8d2c4 },
    { geo: new THREE.CylinderGeometry(0.55, 0.6, 0.16, 20), matrix: M(0, 0.3, 0), color: 0xe2ddd0 },
    { geo: shaft, colorFn: (v, n, out) => out.set(0xe8e2d4).lerp(hex(0x8aa070), THREE.MathUtils.clamp(1.0 - v.y / 1.2, 0, 1) * 0.35) },
    { geo: new THREE.BoxGeometry(0.5, 0.32, 0.42), matrix: M(0.75, 0.16, 0.3, 0.2, 0.6, 0.3), color: 0xd4cdbd },
    { geo: new THREE.BoxGeometry(0.34, 0.24, 0.3), matrix: M(-0.62, 0.12, -0.5, 0.4, 1.1, 0.1), color: 0xcfc8b8 }
  ]);
}

export function boulderGeometry(mossy, seed = 3) {
  return mergeParts([{
    geo: blobGeometry(0.85, 2, seed, 0.45, { sy: 0.62 }),
    matrix: M(0, 0.32, 0),
    colorFn: (v, n, out) => {
      out.set(mossy ? 0x8a8a80 : 0x2b2428);
      if (mossy) out.lerp(hex(0x4f8a34), THREE.MathUtils.smoothstep(n.y, 0.45, 0.85) * 0.85);
      else out.lerp(hex(0x5a4a44), THREE.MathUtils.smoothstep(n.y, 0.6, 0.95) * 0.4);
    }
  }]);
}

function fenceGeometry(len = 2.4) {
  const parts = [];
  for (const z of [-len * 0.5, len * 0.5]) {
    parts.push({ geo: new THREE.BoxGeometry(0.16, 1.05, 0.16), matrix: M(0, 0.52, z), color: 0x8a5a2b });
    parts.push({ geo: new THREE.ConeGeometry(0.12, 0.16, 4), matrix: M(0, 1.12, z, 0, Math.PI / 4), color: 0x6e4520 });
  }
  parts.push({ geo: new THREE.BoxGeometry(0.08, 0.1, len), matrix: M(0.02, 0.82, 0), color: 0xa06b37 });
  parts.push({ geo: new THREE.BoxGeometry(0.08, 0.1, len), matrix: M(0.02, 0.45, 0), color: 0x9a6532 });
  return mergeParts(parts);
}

function kerbGeometry() {
  const g = new THREE.BoxGeometry(0.5, 0.2, 0.32, 2, 1, 2);
  bendGeometry(g, (v) => {
    v.y += 0.06;
    if (v.y > 0.1) {
      v.x *= 0.88;
      v.z *= 0.82;
    }
  });
  return mergeParts([{ geo: g, colorFn: (v, n, out) => out.set(0xb5ad9c).lerp(hex(0x6f7f4a), THREE.MathUtils.smoothstep(n.y, 0.6, 1) * 0.25) }]);
}

function flowerGeometries() {
  const stems = [];
  const heads = [];
  const rnd = mulberry32(11);
  for (let i = 0; i < 7; i += 1) {
    const a = rnd() * Math.PI * 2;
    const r = rnd() * 0.32;
    const h = 0.28 + rnd() * 0.24;
    const x = Math.cos(a) * r;
    const z = Math.sin(a) * r;
    stems.push({ geo: new THREE.CylinderGeometry(0.012, 0.016, h, 4), matrix: M(x, h * 0.5, z), color: 0x3f7f2a });
    stems.push({ geo: new THREE.PlaneGeometry(0.1, 0.05), matrix: M(x + 0.04, h * 0.35, z, -1.2, a, 0), color: 0x4f9a35 });
    const petals = new THREE.CircleGeometry(0.075, 5);
    heads.push({ geo: petals, matrix: M(x, h, z, -Math.PI / 2 + 0.3, 0, a), color: 0xffffff });
    heads.push({ geo: new THREE.SphereGeometry(0.028, 6, 4), matrix: M(x, h + 0.015, z), color: 0xfde047 });
  }
  return { stems: mergeParts(stems), heads: mergeParts(heads) };
}

function lotusGeometry() {
  const pad = new THREE.CircleGeometry(0.42, 18, 0.25, Math.PI * 2 - 0.5);
  const parts = [{ geo: pad, matrix: M(0, 0, 0, -Math.PI / 2), colorFn: (v, n, out) => out.set(0x2f7d3a).lerp(hex(0x6fbf4f), THREE.MathUtils.clamp(v.length() / 0.42, 0, 1) * 0.5) }];
  for (let ring = 0; ring < 2; ring += 1) {
    for (let i = 0; i < 6; i += 1) {
      const a = (i / 6) * Math.PI * 2 + ring * 0.5;
      const petal = new THREE.SphereGeometry(0.09, 8, 6);
      petal.scale(0.7, 1.4, 0.35);
      parts.push({ geo: petal, matrix: M(Math.cos(a) * (0.07 + ring * 0.04), 0.1 + ring * 0.03, Math.sin(a) * (0.07 + ring * 0.04), 0.55 - ring * 0.25, -a + Math.PI / 2, 0), colorFn: (v, n, out) => out.set(0xfbcfe8).lerp(hex(0xec4899), THREE.MathUtils.clamp(0.2 - v.y * 2, 0, 1)) });
    }
  }
  parts.push({ geo: new THREE.SphereGeometry(0.05, 8, 6), matrix: M(0, 0.12, 0), color: 0xfde047 });
  return mergeParts(parts);
}

function reedGeometry() {
  const parts = [];
  const rnd = mulberry32(21);
  for (let i = 0; i < 6; i += 1) {
    const x = (rnd() - 0.5) * 0.4;
    const z = (rnd() - 0.5) * 0.4;
    const h = 0.9 + rnd() * 0.6;
    parts.push({ geo: new THREE.CylinderGeometry(0.01, 0.025, h, 4), matrix: M(x, h * 0.5, z, (rnd() - 0.5) * 0.15, 0, (rnd() - 0.5) * 0.15), color: 0x5f8f3a });
    if (i % 2 === 0) parts.push({ geo: new THREE.CylinderGeometry(0.035, 0.035, 0.2, 6), matrix: M(x, h * 0.85, z), color: 0x6b3f1f });
  }
  return mergeParts(parts);
}

function starfishGeometry() {
  const shape = new THREE.Shape();
  for (let i = 0; i <= 10; i += 1) {
    const a = (i / 10) * Math.PI * 2;
    const r = i % 2 === 0 ? 0.24 : 0.09;
    if (i === 0) shape.moveTo(Math.cos(a) * r, Math.sin(a) * r);
    else shape.lineTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  const g = new THREE.ExtrudeGeometry(shape, { depth: 0.04, bevelEnabled: true, bevelSize: 0.02, bevelThickness: 0.02, bevelSegments: 1 });
  return mergeParts([{ geo: g, matrix: M(0, 0.03, 0, -Math.PI / 2), color: 0xfb923c }]);
}

export function fernGeometry() {
  const parts = [];
  for (let i = 0; i < 6; i += 1) {
    const a = (i / 6) * Math.PI * 2;
    const g = new THREE.PlaneGeometry(0.22, 0.75, 1, 5);
    bendGeometry(g, (v) => {
      const t = (v.y + 0.375) / 0.75;
      v.x *= 1 - t * 0.8;
      v.z = -t * t * 0.35;
      v.y = t * 0.6;
    });
    parts.push({ geo: g, matrix: M(0, 0, 0, 0, a, 0).multiply(M(0, 0, 0, -0.5, 0, 0)), colorFn: (v, n, out) => out.set(0x2f6b2a).lerp(hex(0x84cc16), THREE.MathUtils.clamp(v.length() / 0.7, 0, 1)) });
  }
  return mergeParts(parts);
}

function rubbleGeometry(color) {
  const parts = [];
  const rnd = mulberry32(31);
  for (let i = 0; i < 4; i += 1) {
    parts.push({ geo: new THREE.BoxGeometry(0.2 + rnd() * 0.25, 0.12 + rnd() * 0.15, 0.18 + rnd() * 0.2), matrix: M((rnd() - 0.5) * 0.6, 0.06, (rnd() - 0.5) * 0.6, rnd(), rnd() * 3, rnd() * 0.5), color });
  }
  return mergeParts(parts);
}

export function createGrassTuftGeometry() {
  const parts = [];
  for (let i = 0; i < 3; i += 1) {
    const g = new THREE.PlaneGeometry(0.62, 0.9, 1, 3);
    bendGeometry(g, (v) => {
      v.y += 0.45;
      const t = v.y / 0.9;
      v.z += t * t * 0.14;
    });
    parts.push({ geo: g, matrix: M(0, 0, 0, 0, (i / 3) * Math.PI, 0), color: 0xffffff });
  }
  const merged = mergeParts(parts);
  const n = merged.attributes.normal;
  for (let i = 0; i < n.count; i += 1) n.setXYZ(i, 0, 1, 0);
  return merged;
}

/* ------------------------------------------------------------------------- */
/* Materials                                                                 */
/* ------------------------------------------------------------------------- */

function detailMat(shared, kind, { key, roughness = 0.85, metalness = 0, bumpScale = 1.2, sway = null, flatShading = false, side = THREE.FrontSide, repeat = 1 } = {}) {
  const tex = getDetailTextures(kind);
  const mat = new THREE.MeshStandardMaterial({
    vertexColors: true,
    map: tex.map,
    bumpMap: tex.bumpMap,
    bumpScale,
    roughness,
    metalness,
    flatShading,
    side
  });
  if (repeat !== 1) {
    mat.map = tex.map.clone();
    mat.map.repeat.set(repeat, repeat);
    mat.map.needsUpdate = true;
  }
  if (sway) return patchSwayMaterial(mat, shared, { key: `${key}`, start: sway.start, amp: sway.amp });
  return patchPropMaterial(mat, shared, key);
}

/* ------------------------------------------------------------------------- */
/* Dynamic particle pool (CPU)                                               */
/* ------------------------------------------------------------------------- */

export class ParticlePool {
  constructor(scene, shared, { capacity = 256, additive = false } = {}) {
    this.capacity = capacity;
    const geo = new THREE.BufferGeometry();
    this.pos = new Float32Array(capacity * 3);
    this.col = new Float32Array(capacity * 3);
    this.size = new Float32Array(capacity);
    this.alpha = new Float32Array(capacity);
    this.tile = new Float32Array(capacity);
    const mk = (arr, n) => new THREE.BufferAttribute(arr, n).setUsage(THREE.DynamicDrawUsage);
    geo.setAttribute("position", mk(this.pos, 3));
    geo.setAttribute("aColor", mk(this.col, 3));
    geo.setAttribute("aSize", mk(this.size, 1));
    geo.setAttribute("aAlpha", mk(this.alpha, 1));
    geo.setAttribute("aTile", mk(this.tile, 1));
    this.vel = new Float32Array(capacity * 3);
    this.life = new Float32Array(capacity);
    this.maxLife = new Float32Array(capacity);
    this.s0 = new Float32Array(capacity);
    this.s1 = new Float32Array(capacity);
    this.a0 = new Float32Array(capacity);
    this.grav = new Float32Array(capacity);
    this.drag = new Float32Array(capacity);
    this.cursor = 0;
    this.alive = 0;
    this.points = new THREE.Points(geo, createPoolPointsMaterial(shared, { map: getParticleAtlasTexture(), tiles: PARTICLE_TILE_COUNT, additive }));
    this.points.frustumCulled = false;
    this.points.renderOrder = 6;
    scene.add(this.points);
  }

  emit({ x, y, z, vx = 0, vy = 0, vz = 0, life = 1, size = 0.3, sizeEnd = null, color = [1, 1, 1], tile = 0, gravity = 0, drag = 0, alpha = 1 }) {
    const i = this.cursor;
    this.cursor = (this.cursor + 1) % this.capacity;
    this.pos[i * 3] = x;
    this.pos[i * 3 + 1] = y;
    this.pos[i * 3 + 2] = z;
    this.vel[i * 3] = vx;
    this.vel[i * 3 + 1] = vy;
    this.vel[i * 3 + 2] = vz;
    this.col[i * 3] = color[0];
    this.col[i * 3 + 1] = color[1];
    this.col[i * 3 + 2] = color[2];
    this.life[i] = life;
    this.maxLife[i] = life;
    this.s0[i] = size;
    this.s1[i] = sizeEnd ?? size;
    this.a0[i] = alpha;
    this.grav[i] = gravity;
    this.drag[i] = drag;
    this.tile[i] = tile;
    this.alive = Math.min(this.capacity, this.alive + 1);
  }

  update(dt) {
    let any = false;
    for (let i = 0; i < this.capacity; i += 1) {
      if (this.life[i] <= 0) {
        if (this.alpha[i] !== 0) {
          this.alpha[i] = 0;
          any = true;
        }
        continue;
      }
      any = true;
      this.life[i] -= dt;
      const k = Math.max(0, 1 - this.drag[i] * dt);
      this.vel[i * 3] *= k;
      this.vel[i * 3 + 1] = this.vel[i * 3 + 1] * k - this.grav[i] * dt;
      this.vel[i * 3 + 2] *= k;
      this.pos[i * 3] += this.vel[i * 3] * dt;
      this.pos[i * 3 + 1] += this.vel[i * 3 + 1] * dt;
      this.pos[i * 3 + 2] += this.vel[i * 3 + 2] * dt;
      const t = 1 - Math.max(0, this.life[i]) / this.maxLife[i];
      this.size[i] = this.s0[i] + (this.s1[i] - this.s0[i]) * t;
      this.alpha[i] = this.a0[i] * Math.min(1, t * 8) * (1 - t);
    }
    if (any) {
      const a = this.points.geometry.attributes;
      a.position.needsUpdate = true;
      a.aColor.needsUpdate = true;
      a.aSize.needsUpdate = true;
      a.aAlpha.needsUpdate = true;
      a.aTile.needsUpdate = true;
    }
  }
}

/* ------------------------------------------------------------------------- */
/* Feeder shrine & obelisk (animated groups)                                 */
/* ------------------------------------------------------------------------- */

const FLAVOR_HEX = [0xef4444, 0x3b82f6, 0xec4899, 0x22c55e, 0xfacc15];

function buildFeederShrine(shared) {
  const grp = new THREE.Group();
  const stoneMat = detailMat(shared, "stone", { key: "shrineStone", roughness: 0.82 });
  const pedestal = mergeParts([
    { geo: new THREE.CylinderGeometry(0.78, 0.92, 0.3, 8), matrix: M(0, 0.15, 0), color: 0x9a9384 },
    { geo: new THREE.CylinderGeometry(0.46, 0.56, 0.75, 8), matrix: M(0, 0.67, 0), color: 0xb0a998 },
    { geo: new THREE.CylinderGeometry(0.68, 0.5, 0.18, 8), matrix: M(0, 1.12, 0), color: 0xa39c8b }
  ]);
  const ped = new THREE.Mesh(pedestal, stoneMat);
  ped.castShadow = true;
  ped.receiveShadow = true;
  grp.add(ped);

  const pts = [];
  for (let i = 0; i <= 8; i += 1) {
    const t = i / 8;
    pts.push(new THREE.Vector2(0.18 + Math.sin(t * Math.PI * 0.5) * 0.48, t * 0.28));
  }
  const basin = new THREE.Mesh(
    mergeParts([{ geo: new THREE.LatheGeometry(pts, 16), colorFn: (v, n, out) => out.set(0x8c8574).lerp(hex(0x5c564a), n.y > 0.2 ? 0.5 : 0) }]),
    stoneMat
  );
  basin.material.side = THREE.DoubleSide;
  basin.position.y = 1.2;
  grp.add(basin);

  const berryParts = [];
  for (let i = 0; i < 9; i += 1) {
    const a = (i / 9) * Math.PI * 2;
    const r = 0.12 + (i % 3) * 0.1;
    berryParts.push({ geo: new THREE.SphereGeometry(0.07, 8, 6), matrix: M(Math.cos(a) * r, 0.18 + (i % 2) * 0.04, Math.sin(a) * r), color: FLAVOR_HEX[i % 5] });
  }
  const berries = new THREE.Mesh(mergeParts(berryParts), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.3 }));
  berries.position.y = 1.2;
  grp.add(berries);

  const crystals = [];
  for (let i = 0; i < 5; i += 1) {
    const mat = new THREE.MeshStandardMaterial({ color: FLAVOR_HEX[i], emissive: FLAVOR_HEX[i], emissiveIntensity: 1.4, roughness: 0.15, metalness: 0.1 });
    const c = new THREE.Mesh(new THREE.OctahedronGeometry(0.13, 0), mat);
    c.scale.set(1, 1.7, 1);
    grp.add(c);
    crystals.push(c);
  }

  const rings = [];
  for (let i = 0; i < 3; i += 1) {
    const mat = new THREE.MeshBasicMaterial({ color: 0xf9a8d4, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide });
    const ring = new THREE.Mesh(new THREE.RingGeometry(0.35, 0.45, 32), mat);
    ring.rotation.x = -Math.PI / 2;
    grp.add(ring);
    rings.push(ring);
  }

  return {
    group: grp,
    update(t, active) {
      const speed = active ? 1.8 : 0.7;
      for (let i = 0; i < crystals.length; i += 1) {
        const a = t * speed * 0.8 + (i / crystals.length) * Math.PI * 2;
        crystals[i].position.set(Math.cos(a) * 0.9, 1.75 + Math.sin(t * 2 + i) * 0.1, Math.sin(a) * 0.9);
        crystals[i].rotation.y = t * 2 + i;
        crystals[i].material.emissiveIntensity = active ? 3.2 + Math.sin(t * 6 + i) * 0.8 : 1.3;
      }
      for (let i = 0; i < rings.length; i += 1) {
        const ph = (t * (active ? 0.55 : 0.28) + i / rings.length) % 1;
        rings[i].position.y = 1.4 + ph * 1.8;
        const sc = 0.8 + ph * (active ? 2.0 : 1.2);
        rings[i].scale.set(sc, sc, sc);
        rings[i].material.opacity = (1 - ph) * (active ? 0.85 : 0.3);
        rings[i].material.color.setHex(active ? FLAVOR_HEX[i + 1] : 0xf9a8d4);
      }
    }
  };
}

function buildObelisk(shared) {
  const grp = new THREE.Group();
  const stoneMat = detailMat(shared, "stone", { key: "obeliskStone", roughness: 0.7 });
  const base = new THREE.Mesh(
    mergeParts([
      { geo: new THREE.CylinderGeometry(0.95, 1.05, 0.22, 8), matrix: M(0, 0.11, 0), color: 0x6b7280 },
      { geo: new THREE.CylinderGeometry(0.7, 0.8, 0.16, 8), matrix: M(0, 0.3, 0), color: 0x7c8494 }
    ]),
    stoneMat
  );
  base.castShadow = true;
  base.receiveShadow = true;
  grp.add(base);
  const floatGrp = new THREE.Group();
  grp.add(floatGrp);
  const pillar = new THREE.Mesh(
    mergeParts([
      { geo: new THREE.CylinderGeometry(0.3, 0.46, 2.4, 4, 1), matrix: M(0, 1.2, 0, 0, Math.PI / 4), color: 0x3b4252 },
      { geo: new THREE.ConeGeometry(0.3, 0.4, 4), matrix: M(0, 2.6, 0, 0, Math.PI / 4), color: 0x434c5e }
    ]),
    stoneMat
  );
  pillar.castShadow = true;
  floatGrp.add(pillar);
  const runeMat = new THREE.MeshStandardMaterial({ color: 0x0e7490, emissive: 0x22d3ee, emissiveIntensity: 2.6, roughness: 0.3 });
  for (let i = 0; i < 4; i += 1) {
    const a = (i / 4) * Math.PI * 2;
    const strip = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.6, 0.02), runeMat);
    strip.position.set(Math.sin(a) * 0.29, 1.25, Math.cos(a) * 0.29);
    strip.rotation.y = a;
    floatGrp.add(strip);
  }
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.85, 0.035, 6, 48), runeMat);
  ring.rotation.x = Math.PI / 2;
  ring.position.y = 1.3;
  floatGrp.add(ring);
  const phase = Math.random() * 10;
  return {
    group: grp,
    update(t) {
      floatGrp.position.y = 0.35 + Math.sin(t * 1.3 + phase) * 0.12;
      ring.rotation.z = t * 0.8;
      ring.rotation.x = Math.PI / 2 + Math.sin(t * 0.6 + phase) * 0.18;
      runeMat.emissiveIntensity = 2.2 + Math.sin(t * 2.4 + phase) * 0.7;
    }
  };
}

function buildArchway(shared, arch) {
  const grp = new THREE.Group();
  const woodMat = detailMat(shared, "wood", { key: "archWood", roughness: 0.78 });
  const half = arch.halfOpen;
  const parts = [];
  for (const sx of [-half, half]) {
    parts.push({ geo: new THREE.BoxGeometry(0.42, 3.1, 0.42), matrix: M(sx, 1.55, 0), color: 0x7a4b24 });
    parts.push({ geo: new THREE.BoxGeometry(0.62, 0.22, 0.62), matrix: M(sx, 0.11, 0), color: 0x5e3a1b });
    parts.push({ geo: new THREE.BoxGeometry(0.58, 0.18, 0.58), matrix: M(sx, 3.12, 0), color: 0x5e3a1b });
    for (let k = 0; k < 3; k += 1) parts.push({ geo: new THREE.BoxGeometry(0.46, 0.06, 0.46), matrix: M(sx, 0.7 + k * 0.8, 0), color: 0x9a6532 });
  }
  parts.push({ geo: new THREE.BoxGeometry(half * 2 + 1.2, 0.34, 0.5), matrix: M(0, 3.32, 0), color: 0x8a5a2b });
  parts.push({ geo: new THREE.BoxGeometry(half * 2 + 0.2, 0.2, 0.36), matrix: M(0, 2.78, 0), color: 0x9a6532 });
  parts.push({ geo: new THREE.BoxGeometry(half * 2 + 1.5, 0.12, 0.62), matrix: M(0, 3.62, 0.18, 0.5, 0, 0), color: 0x9b2c2c });
  parts.push({ geo: new THREE.BoxGeometry(half * 2 + 1.5, 0.12, 0.62), matrix: M(0, 3.62, -0.18, -0.5, 0, 0), color: 0x9b2c2c });
  const frame = new THREE.Mesh(mergeParts(parts), woodMat);
  frame.castShadow = true;
  frame.receiveShadow = true;
  grp.add(frame);
  const biomeHex = { wetlands: "#0f766e", crater: "#b45309", lagoon: "#0369a1", ruins: "#4338ca" }[arch.biome] || "#15803d";
  const bannerTex = getBannerTexture(arch.label, biomeHex);
  // Cloth banners hang from the beam; sway grows toward the free bottom edge.
  const bannerMat = patchStandardMaterial(
    new THREE.MeshStandardMaterial({ map: bannerTex, side: THREE.DoubleSide, alphaTest: 0.4, roughness: 0.9 }),
    {
      key: "banner",
      uniforms: { uSfTime: shared.uTime },
      vertexBegin: `
        float sfK = clamp(-position.y / 1.45, 0.0, 1.0);
        transformed.z += sin(uSfTime * 2.1 + position.x * 2.0 + modelMatrix[3].x) * 0.12 * sfK * sfK;
        transformed.x += sin(uSfTime * 1.4 + modelMatrix[3].z) * 0.04 * sfK;`
    }
  );
  for (const sx of [-0.85, 0.85]) {
    const g = new THREE.PlaneGeometry(0.72, 1.45, 1, 6);
    g.translate(0, -0.725, 0);
    const b = new THREE.Mesh(g, bannerMat);
    b.position.set(sx, 2.66, 0.05);
    b.castShadow = true;
    grp.add(b);
  }
  return grp;
}

function buildSignpost(shared, label) {
  const grp = new THREE.Group();
  const woodMat = detailMat(shared, "wood", { key: "signWood" });
  const body = new THREE.Mesh(
    mergeParts([
      { geo: new THREE.BoxGeometry(0.13, 1.45, 0.13), matrix: M(0, 0.72, 0), color: 0x6e4520 },
      { geo: new THREE.BoxGeometry(1.12, 0.46, 0.08), matrix: M(0, 1.3, 0), color: 0x8a5a2b },
      { geo: new THREE.BoxGeometry(1.2, 0.06, 0.12), matrix: M(0, 1.55, 0), color: 0x5e3a1b }
    ]),
    woodMat
  );
  body.castShadow = true;
  grp.add(body);
  const lblMat = new THREE.MeshStandardMaterial({ map: getSignTexture(label), roughness: 0.85 });
  for (const side of [1, -1]) {
    const p = new THREE.Mesh(new THREE.PlaneGeometry(1.02, 0.38), lblMat);
    p.position.set(0, 1.3, 0.045 * side);
    if (side < 0) p.rotation.y = Math.PI;
    grp.add(p);
  }
  return grp;
}

/* ------------------------------------------------------------------------- */
/* Instanced batch builder                                                   */
/* ------------------------------------------------------------------------- */

function makeInstanced(scene, geo, mat, items, { cast = true, receive = true, colorFn = null, yOffset = 0, sinkY = 0 } = {}) {
  if (!items.length) return null;
  const mesh = new THREE.InstancedMesh(geo, mat, items.length);
  for (let i = 0; i < items.length; i += 1) {
    const it = items[i];
    const y = (it.y ?? getTerrainHeight(it.x, it.z)) + yOffset - sinkY * (it.scale || 1);
    _m.compose(_v.set(it.x, y, it.z), _q.setFromEuler(_e.set(it.rx || 0, it.rot || 0, it.rz || 0)), _s.set(it.sx ?? it.scale ?? 1, it.sy ?? it.scale ?? 1, it.sz ?? it.scale ?? 1));
    mesh.setMatrixAt(i, _m);
    if (colorFn) {
      colorFn(it, _c, i);
      mesh.setColorAt(i, _c);
    }
  }
  mesh.instanceMatrix.needsUpdate = true;
  if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  mesh.castShadow = cast;
  mesh.receiveShadow = receive;
  mesh.computeBoundingSphere();
  scene.add(mesh);
  return mesh;
}

/* ------------------------------------------------------------------------- */
/* World asset builder                                                       */
/* ------------------------------------------------------------------------- */

const GRASS_TINT = {
  savanna: [0.46, 0.8, 0.3],
  wetlands: [0.34, 0.72, 0.56],
  crater: [0.82, 0.58, 0.3],
  lagoon: [0.3, 0.78, 0.66],
  ruins: [0.66, 0.74, 0.84]
};

export function buildSafariWorldAssets({ scene, shared, layout, quality }) {
  const rnd = mulberry32(4242);
  const meshes = [];
  const animated = [];
  const feeders = [];
  const lightEmitters = [];
  const add = (m) => {
    if (m) meshes.push(m);
    return m;
  };

  /* ---- Tall grass ---- */
  const grassMax = quality.grassCount;
  const tufts = [];
  for (const p of ENCOUNTER_PATCHES) {
    const n = Math.round((grassMax * 0.72) / ENCOUNTER_PATCHES.length);
    let tries = 0;
    let placed = 0;
    while (placed < n && tries < n * 4) {
      tries += 1;
      const a = rnd() * Math.PI * 2;
      const r = Math.sqrt(rnd()) * p.r;
      const x = p.x + Math.cos(a) * r;
      const z = p.z + Math.sin(a) * r;
      if (isInsideAcroRail(x, z)) continue;
      const edge = 1 - THREE.MathUtils.smoothstep(r / p.r, 0.75, 1.0);
      tufts.push({ x, z, rot: rnd() * Math.PI, scale: (0.95 + rnd() * 0.55) * (0.65 + edge * 0.35), biome: getActiveBiome(), enclave: p.enclave, patch: true });
      placed += 1;
    }
  }
  let fillerTries = 0;
  const fillerTarget = grassMax - tufts.length;
  let fillerPlaced = 0;
  while (fillerPlaced < fillerTarget && fillerTries < fillerTarget * 6) {
    fillerTries += 1;
    const x = (rnd() * 2 - 1) * (WORLD_HALF + 2);
    const z = (rnd() * 2 - 1) * (WORLD_HALF + 2);
    if (trailDistance(x, z) < 1.6) continue;
    if (isInsideAcroRail(x, z)) continue;
    const h = getTerrainHeight(x, z);
    const biome = getBiomeAtPosition(Math.max(-WORLD_HALF, Math.min(WORLD_HALF, x)), Math.max(-WORLD_HALF, Math.min(WORLD_HALF, z)));
    if (h < WATER_LEVEL + 0.05 && biome !== "wetlands") continue;
    if (h < WATER_LEVEL - 0.15) continue;
    if (biome === "crater" && rnd() < 0.55) continue;
    if (biome === "lagoon" && rnd() < 0.5) continue;
    tufts.push({ x, z, rot: rnd() * Math.PI, scale: 0.5 + rnd() * 0.42, biome, patch: false });
    fillerPlaced += 1;
  }
  // Ledge-lip grass fringe
  for (const l of LEDGES) {
    for (let s = 0.8; s < l.len - 0.8; s += 0.45) {
      const x = l.ax + l.tx * s - l.nx * 0.35;
      const z = l.az + l.tz * s - l.nz * 0.35;
      tufts.push({ x, z, rot: rnd() * Math.PI, scale: 0.45 + rnd() * 0.2, biome: getActiveBiome(), patch: false });
    }
  }
  for (let i = tufts.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rnd() * (i + 1));
    [tufts[i], tufts[j]] = [tufts[j], tufts[i]];
  }
  const grassGeo = createGrassTuftGeometry();
  const grassMat = patchGrassMaterial(
    new THREE.MeshStandardMaterial({ map: getGrassBladeTexture(), alphaTest: 0.45, side: THREE.DoubleSide, roughness: 0.82, vertexColors: true }),
    shared
  );
  const grassMesh = add(
    makeInstanced(scene, grassGeo, grassMat, tufts, {
      cast: false,
      receive: true,
      yOffset: -0.03,
      colorFn: (it, out) => {
        const t = GRASS_TINT[it.biome] || GRASS_TINT.savanna;
        const v = 0.85 + rnd() * 0.3;
        out.setRGB(t[0] * v * (it.enclave ? 1.12 : 1), t[1] * v * (it.enclave ? 1.12 : 1), t[2] * v);
      }
    })
  );
  const grassTotal = tufts.length;

  /* ---- Trees & hero flora ---- */
  const byKind = (kind) => layout.props.filter((p) => p.kind === kind);
  const borderOf = (kind) => layout.border.filter((p) => p.kind === kind);

  const oak = oakGeometries(false);
  const oakLite = oakGeometries(true);
  const barkMat = detailMat(shared, "bark", { key: "bark", roughness: 0.9, bumpScale: 2.0 });
  const leafMat = detailMat(shared, "leaf", { key: "oakLeaf", roughness: 0.75, sway: { start: 2.0, amp: 0.045 } });
  const canopyTint = (it, out) => out.setHSL(0.27 + (rnd() - 0.5) * 0.05, 0.25 + rnd() * 0.15, 0.82 + rnd() * 0.18);
  const oaks = byKind("tree");
  add(makeInstanced(scene, oak.trunk, barkMat, oaks, {}));
  add(makeInstanced(scene, oak.canopy, leafMat, oaks, { colorFn: (it, out) => out.setRGB(0.9 + rnd() * 0.2, 0.9 + rnd() * 0.2, 0.85 + rnd() * 0.15) }));
  const oakB = borderOf("tree");
  add(makeInstanced(scene, oakLite.trunk, barkMat, oakB, { cast: false }));
  add(makeInstanced(scene, oakLite.canopy, leafMat, oakB, { cast: false, colorFn: (it, out) => out.setRGB(0.8 + rnd() * 0.2, 0.85 + rnd() * 0.2, 0.8) }));

  const cyp = cypressGeometries(false);
  const cypLite = cypressGeometries(true);
  const cypLeaf = detailMat(shared, "leaf", { key: "cypLeaf", roughness: 0.8, sway: { start: 2.0, amp: 0.035 } });
  const cyps = byKind("cypress");
  add(makeInstanced(scene, cyp.trunk, barkMat, cyps, {}));
  add(makeInstanced(scene, cyp.canopy, cypLeaf, cyps, {}));
  const cypB = borderOf("cypress");
  add(makeInstanced(scene, cypLite.trunk, barkMat, cypB, { cast: false }));
  add(makeInstanced(scene, cypLite.canopy, cypLeaf, cypB, { cast: false }));

  const spireGeo = spireGeometry();
  const obsidianMat = detailMat(shared, "stone", { key: "obsidian", roughness: 0.22, metalness: 0.15, bumpScale: 0.6 });
  add(makeInstanced(scene, spireGeo, obsidianMat, byKind("spire"), {}));
  add(makeInstanced(scene, spireGeo, obsidianMat, borderOf("spire"), { cast: false }));

  const crys = crystalGeometries();
  const amberMat = patchPropMaterial(new THREE.MeshStandardMaterial({ color: 0xffb347, emissive: 0xff8a00, emissiveIntensity: 2.2, roughness: 0.12, metalness: 0.05, vertexColors: true }), shared, "amber");
  const rockMat = detailMat(shared, "stone", { key: "crystalRock", roughness: 0.6 });
  const crystalsL = byKind("crystal");
  add(makeInstanced(scene, crys.crystal, amberMat, crystalsL, { cast: false }));
  add(makeInstanced(scene, crys.rock, rockMat, crystalsL, {}));
  for (const c of crystalsL) lightEmitters.push({ x: c.x, y: getTerrainHeight(c.x, c.z) + 1.0, z: c.z, color: 0xff9a2e, intensity: 4.5, distance: 6 });

  const palm = palmGeometries();
  const palmTrunkMat = detailMat(shared, "bark", { key: "palmBark", roughness: 0.85 });
  const frondMat = detailMat(shared, "leaf", { key: "frond", roughness: 0.7, side: THREE.DoubleSide, sway: { start: 3.0, amp: 0.09 } });
  const palms = byKind("palm");
  add(makeInstanced(scene, palm.trunk, palmTrunkMat, palms, {}));
  add(makeInstanced(scene, palm.fronds, frondMat, palms, {}));
  const palmB = borderOf("palm");
  add(makeInstanced(scene, palm.trunk, palmTrunkMat, palmB, { cast: false }));
  add(makeInstanced(scene, palm.fronds, frondMat, palmB, { cast: false }));

  const coralMat = detailMat(shared, "coral", { key: "coral", roughness: 0.75 });
  add(makeInstanced(scene, brainCoralGeometry(), coralMat, byKind("brainCoral"), { sinkY: 0.12 }));
  add(makeInstanced(scene, staghornGeometry(), patchSwayMaterial(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.7 }), shared, { key: "staghorn", start: 0.4, amp: 0.05 }), byKind("staghorn"), {}));

  const marbleMat = detailMat(shared, "marble", { key: "marble", roughness: 0.55 });
  const colGeo = columnGeometry();
  add(makeInstanced(scene, colGeo, marbleMat, byKind("column"), {}));
  add(makeInstanced(scene, colGeo, marbleMat, borderOf("column"), { cast: false }));

  for (const o of byKind("obelisk")) {
    const ob = buildObelisk(shared);
    ob.group.position.set(o.x, getTerrainHeight(o.x, o.z), o.z);
    ob.group.rotation.y = o.rot;
    scene.add(ob.group);
    meshes.push(ob.group);
    animated.push(ob);
    lightEmitters.push({ x: o.x, y: getTerrainHeight(o.x, o.z) + 1.6, z: o.z, color: 0x22d3ee, intensity: 5, distance: 7.5 });
  }

  const stoneMat = detailMat(shared, "stone", { key: "boulder", roughness: 0.88, bumpScale: 1.6 });
  const mossy = boulderGeometry(true, 3);
  const basaltB = boulderGeometry(false, 8);
  const boulders = byKind("boulder");
  add(makeInstanced(scene, mossy, stoneMat, boulders.filter((b) => b.biome !== "crater"), { sinkY: 0.1 }));
  add(makeInstanced(scene, basaltB, stoneMat, boulders.filter((b) => b.biome === "crater").concat(borderOf("boulder")), { sinkY: 0.1 }));

  /* ---- Feeder shrines ---- */
  for (const p of layout.props.filter((pp) => pp.kind === "feeder")) {
    const sh = buildFeederShrine(shared);
    sh.group.position.set(p.x, getTerrainHeight(p.x, p.z), p.z);
    scene.add(sh.group);
    meshes.push(sh.group);
    feeders.push({ spot: { id: p.feederId, biome: p.biome, x: p.x, z: p.z }, shrine: sh });
    lightEmitters.push({ x: p.x, y: getTerrainHeight(p.x, p.z) + 1.8, z: p.z, color: 0xf472b6, intensity: 3.5, distance: 5.5, feeder: p.biome });
  }

  /* ---- Archways, fences, signposts ---- */
  for (const a of layout.archways) {
    const g = buildArchway(shared, a);
    g.position.set(a.x, getTerrainHeight(a.x, a.z), a.z);
    g.rotation.y = a.rot;
    scene.add(g);
    meshes.push(g);
  }
  const fenceMat = detailMat(shared, "wood", { key: "fence", roughness: 0.82 });
  add(makeInstanced(scene, fenceGeometry(2.4), fenceMat, layout.fences, {}));
  for (const s of layout.signposts) {
    const g = buildSignpost(shared, s.label || "SAFARI");
    g.position.set(s.x, getTerrainHeight(s.x, s.z), s.z);
    g.rotation.y = s.rot || 0;
    scene.add(g);
    meshes.push(g);
  }

  /* ---- Acro balance rails ---- */
  const railMat = patchPropMaterial(new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.35, metalness: 0.05 }), shared, "acroRail");
  const railGlow = new THREE.MeshStandardMaterial({ color: 0x0891b2, emissive: 0x22d3ee, emissiveIntensity: 2.4 });
  const postMat = detailMat(shared, "stone", { key: "railPost" });
  const beams = [];
  const glows = [];
  const posts = [];
  for (const r of ACRO_RAILS) {
    const cx = (r.xMin + r.xMax) * 0.5;
    const offsets = [-1.6, 0, 1.6];
    for (const ox of offsets) {
      const x = cx + ox;
      for (let z = r.zMin + 0.35; z < r.zMax - 0.3; z += 1.4) {
        const zc = Math.min(r.zMax - 0.3, z + 0.7);
        const top = getWalkHeight(x, zc) - 0.03;
        beams.push({ x, y: top - 0.09, z: zc, rot: 0, sx: 1, sy: 1, sz: 1 });
        glows.push({ x: x + 0.13, y: top - 0.09, z: zc, rot: 0 });
        glows.push({ x: x - 0.13, y: top - 0.09, z: zc, rot: 0 });
        const ground = getTerrainHeight(x, z);
        const h = Math.max(0.2, top - 0.18 - ground);
        posts.push({ x, y: ground, z, rot: 0, sx: 1, sy: h, sz: 1 });
      }
    }
  }
  const beamGeo = new THREE.BoxGeometry(0.24, 0.18, 1.42);
  add(makeInstanced(scene, beamGeo, railMat, beams, {}));
  add(makeInstanced(scene, new THREE.BoxGeometry(0.02, 0.05, 1.38), railGlow, glows, { cast: false }));
  const postGeo = new THREE.CylinderGeometry(0.1, 0.13, 1, 8);
  postGeo.translate(0, 0.5, 0);
  add(makeInstanced(scene, mergeParts([{ geo: postGeo, color: 0x9ca3af }]), postMat, posts, {}));

  /* ---- Mach ramp timber side boards ---- */
  const boards = [];
  for (const s of MACH_SLOPES) {
    for (const bx of [s.xMin - 0.15, s.xMax + 0.15]) {
      for (let z = s.zMin + 0.5; z < s.zMax; z += 1.0) {
        const inner = bx < s.xMin ? s.xMin + 0.3 : s.xMax - 0.3;
        boards.push({ x: bx, y: getTerrainHeight(inner, z) + 0.08, z, rot: 0 });
      }
    }
  }
  add(makeInstanced(scene, mergeParts([{ geo: new THREE.BoxGeometry(0.16, 0.38, 1.02), color: 0x7a4b24 }]), fenceMat, boards, {}));

  /* ---- Carved stone stairs ---- */
  const steps = [];
  const cheeks = [];
  for (const sb of STAIR_BOXES) {
    const stepLen = sb.len / sb.steps;
    const rotY = Math.atan2(sb.dirX, sb.dirZ);
    for (let i = 0; i < sb.steps; i += 1) {
      const along = (i + 0.5) * stepLen;
      const cx = sb.topX + sb.dirX * along;
      const cz = sb.topZ + sb.dirZ * along;
      const top = getTerrainHeight(cx, cz) + 0.03;
      const hgt = 0.7;
      steps.push({ x: cx, y: top - hgt * 0.5, z: cz, rot: rotY, sx: sb.halfW * 2 - 0.1, sy: hgt, sz: stepLen * 1.02 });
      for (const side of [-1, 1]) {
        const lx = cx + -sb.dirZ * (sb.halfW + 0.05) * side;
        const lz = cz + sb.dirX * (sb.halfW + 0.05) * side;
        cheeks.push({ x: lx, y: top - 0.25, z: lz, rot: rotY, sx: 0.22, sy: 0.9, sz: stepLen * 1.04 });
      }
    }
  }
  const stepMat = detailMat(shared, "stone", { key: "stairs", roughness: 0.85, bumpScale: 1.4 });
  add(makeInstanced(scene, mergeParts([{ geo: new THREE.BoxGeometry(1, 1, 1), colorFn: (v, n, out) => out.set(0xb8b0a0).lerp(hex(0x7f8f5a), n.y > 0.5 ? 0.15 : 0) }]), stepMat, steps, {}));
  add(makeInstanced(scene, mergeParts([{ geo: new THREE.BoxGeometry(1, 1, 1), color: 0x9a9284 }]), stepMat, cheeks, {}));

  /* ---- Ledge lips ---- */
  const lips = [];
  for (const l of LEDGES) {
    const rotY = Math.atan2(l.tx, l.tz);
    for (let s = 0.5; s < l.len - 0.4; s += 0.92) {
      const x = l.ax + l.tx * s - l.nx * 0.12;
      const z = l.az + l.tz * s - l.nz * 0.12;
      const upper = getTerrainHeight(x - l.nx * 0.3, z - l.nz * 0.3);
      lips.push({ x, y: upper - 0.3, z, rot: rotY, sx: 0.42, sy: 0.66, sz: 0.94 });
    }
  }
  add(makeInstanced(scene, mergeParts([{ geo: new THREE.BoxGeometry(1, 1, 1, 1, 1, 1), colorFn: (v, n, out) => out.set(0x8f877a).lerp(hex(0x5f8a3a), n.y > 0.5 ? 0.45 : 0) }]), stepMat, lips, {}));

  /* ---- Jump-only sanctuary stepping stones, cliff rim blocks & glowing hop rings ---- */
  const jumpPlinths = [];
  const jumpRimBlocks = [];
  const hopRingsCyan = [];
  const hopRingsAmber = [];
  for (const ji of JUMP_ISLANDS) {
    const isAcroHop = ji.mode === "acro_jump";
    const ringTarget = isAcroHop ? hopRingsAmber : hopRingsCyan;
    const centerTop = getTerrainHeight(ji.x, ji.z);
    ringTarget.push({ x: ji.x, y: centerTop + 0.03, z: ji.z, rot: 0, sx: ji.r - 0.32, sy: ji.r - 0.32, sz: 1 });
    lightEmitters.push({
      x: ji.x,
      y: centerTop + 1.2,
      z: ji.z,
      color: isAcroHop ? 0xf97316 : 0x2dd4bf,
      intensity: 3.0,
      distance: 6.5
    });
    const rimCount = Math.max(14, Math.round(ji.r * 5));
    for (let i = 0; i < rimCount; i += 1) {
      const a = (i / rimCount) * Math.PI * 2;
      const rx = ji.x + Math.cos(a) * (ji.r - 0.16);
      const rz = ji.z + Math.sin(a) * (ji.r - 0.16);
      const ry = getTerrainHeight(ji.x + Math.cos(a) * (ji.r - 0.45), ji.z + Math.sin(a) * (ji.r - 0.45));
      jumpRimBlocks.push({ x: rx, y: ry - ji.h * 0.48, z: rz, rot: -a + Math.PI * 0.5, sx: 0.72, sy: ji.h * 0.98, sz: 0.42 });
    }
    for (const st of ji.stones) {
      const stTop = getTerrainHeight(st.x, st.z);
      const hgt = st.h + 0.35;
      jumpPlinths.push({ x: st.x, y: stTop - hgt * 0.5 + 0.02, z: st.z, rot: 0, sx: st.r * 0.94, sy: hgt, sz: st.r * 0.94 });
      ringTarget.push({ x: st.x, y: stTop + 0.035, z: st.z, rot: 0, sx: st.r * 0.76, sy: st.r * 0.76, sz: 1 });
    }
  }
  const plinthGeo = mergeParts([
    {
      geo: new THREE.CylinderGeometry(1, 1.08, 1, 10),
      colorFn: (v, n, out) => out.set(0xa8a29e).lerp(hex(0x65a30d), n.y > 0.5 ? 0.32 : 0)
    }
  ]);
  add(makeInstanced(scene, plinthGeo, stepMat, jumpPlinths, {}));
  add(
    makeInstanced(
      scene,
      mergeParts([{ geo: new THREE.BoxGeometry(1, 1, 1), colorFn: (v, n, out) => out.set(0x8a8275).lerp(hex(0x4d7c0f), n.y > 0.5 ? 0.35 : 0) }]),
      stepMat,
      jumpRimBlocks,
      {}
    )
  );
  const ringGeo = new THREE.TorusGeometry(1, 0.045, 6, 28);
  ringGeo.rotateX(-Math.PI / 2);
  const cyanHopMat = new THREE.MeshStandardMaterial({ color: 0x14b8a6, emissive: 0x2dd4bf, emissiveIntensity: 2.1, roughness: 0.3 });
  const amberHopMat = new THREE.MeshStandardMaterial({ color: 0xea580c, emissive: 0xfb923c, emissiveIntensity: 2.4, roughness: 0.3 });
  add(makeInstanced(scene, ringGeo, cyanHopMat, hopRingsCyan, { cast: false }));
  add(makeInstanced(scene, ringGeo, amberHopMat, hopRingsAmber, { cast: false }));

  /* ---- Decor ---- */
  const decor = (kind) => layout.decor.filter((d) => d.kind === kind);
  add(makeInstanced(scene, kerbGeometry(), stepMat, decor("kerb"), { cast: false }));
  add(makeInstanced(scene, mergeParts([{ geo: blobGeometry(0.09, 0, 2, 0.5, { sy: 0.6, flat: true }), color: 0x9b9384 }]), stepMat, decor("pebble"), { cast: false }));

  const flowers = flowerGeometries();
  const stemMat = patchSwayMaterial(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8, side: THREE.DoubleSide }), shared, { key: "stems", start: 0.0, amp: 0.12 });
  const headMat = patchSwayMaterial(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6, side: THREE.DoubleSide }), shared, { key: "heads", start: 0.0, amp: 0.12 });
  const FLOWER_HUES = [0xf472b6, 0xfacc15, 0xffffff, 0xa78bfa, 0xfb7185, 0x60a5fa];
  const fl = decor("flowers");
  add(makeInstanced(scene, flowers.stems, stemMat, fl, { cast: false }));
  add(makeInstanced(scene, flowers.heads, headMat, fl, { cast: false, colorFn: (it, out) => out.setHex(FLOWER_HUES[Math.floor(it.hue * FLOWER_HUES.length) % FLOWER_HUES.length]) }));

  const lotusMat = patchSwayMaterial(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.55, side: THREE.DoubleSide }), shared, { key: "lotus", start: -1, amp: 0.02 });
  add(makeInstanced(scene, lotusGeometry(), lotusMat, decor("lotus").map((d) => ({ ...d, y: WATER_LEVEL + 0.015 })), { cast: false }));
  add(makeInstanced(scene, reedGeometry(), patchSwayMaterial(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8 }), shared, { key: "reeds", start: 0.2, amp: 0.1 }), decor("reeds"), { cast: false }));
  add(makeInstanced(scene, starfishGeometry(), patchPropMaterial(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6 }), shared, "starfish"), decor("starfish"), { cast: false }));
  add(makeInstanced(scene, fernGeometry(), patchSwayMaterial(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.75, side: THREE.DoubleSide }), shared, { key: "fern", start: 0.1, amp: 0.1 }), decor("fern"), { cast: false }));
  add(makeInstanced(scene, rubbleGeometry(0xd8d2c4), marbleMat, decor("rubble"), { cast: false }));
  add(makeInstanced(scene, rubbleGeometry(0x2b2428), obsidianMat, decor("ashRock"), { cast: false }));

  /* ---- Lava pools ---- */
  const magmaMat = createMagmaMaterial(shared);
  for (const p of MAGMA_POOLS) {
    const rimY = getTerrainHeight(p.x + p.r, p.z);
    const disc = new THREE.Mesh(new THREE.CircleGeometry(p.r + 0.15, 40), magmaMat);
    disc.rotation.x = -Math.PI / 2;
    disc.position.set(p.x, rimY - 0.1, p.z);
    scene.add(disc);
    meshes.push(disc);
    const rim = new THREE.Mesh(
      mergeParts([{ geo: bendGeometry(new THREE.TorusGeometry(p.r + 0.2, 0.3, 8, 28), (v) => { v.z *= 0.6 + (fbm2(v.x * 2, v.y * 2, 2) - 0.5) * 0.8; }), matrix: M(0, 0, 0, Math.PI / 2), color: 0x221a1c }]),
      obsidianMat
    );
    rim.position.set(p.x, rimY - 0.05, p.z);
    rim.castShadow = true;
    rim.receiveShadow = true;
    scene.add(rim);
    meshes.push(rim);
    lightEmitters.push({ x: p.x, y: rimY + 0.8, z: p.z, color: 0xff6a1a, intensity: 9, distance: 10, magma: true });
  }

  /* ---- Contact shadows (soft AO decals) ---- */
  const aoItems = [];
  for (const p of layout.props) {
    if (p.kind === "signpost") continue;
    const base = { tree: 1.9, cypress: 1.6, spire: 1.3, crystal: 1.0, palm: 1.4, brainCoral: 1.2, staghorn: 0.9, column: 1.3, obelisk: 1.6, boulder: 1.5, feeder: 1.7, archPost: 0.7 }[p.kind] || 1.0;
    const s = base * (p.scale || 1);
    aoItems.push({ x: p.x, z: p.z, y: getTerrainHeight(p.x, p.z) + 0.035, rot: 0, sx: s, sy: 1, sz: s });
  }
  const aoMat = new THREE.MeshBasicMaterial({ map: getContactShadowTexture(), transparent: true, depthWrite: false, opacity: 0.85, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  const aoGeo = new THREE.PlaneGeometry(1, 1);
  aoGeo.rotateX(-Math.PI / 2);
  const ao = makeInstanced(scene, aoGeo, aoMat, aoItems, { cast: false, receive: false });
  if (ao) ao.renderOrder = 1;
  add(ao);

  /* ---- Light shafts ---- */
  const shafts = [];
  const activeBiome = getActiveBiome();
  const shaftDefs = [
    { biome: "savanna", color: 0xfff1b8, n: 11, intensity: 0.22 },
    { biome: "wetlands", color: 0xd9fff0, n: 9, intensity: 0.2 },
    { biome: "lagoon", color: 0xc4f5ff, n: 11, intensity: 0.24 },
    { biome: "ruins", color: 0xb8c8ff, n: 9, intensity: 0.26 },
    { biome: "crater", color: 0xffb070, n: 6, intensity: 0.16 }
  ].filter((sd) => sd.biome === activeBiome);
  for (const sd of shaftDefs) {
    const mat = createLightShaftMaterial(shared, sd.color, sd.intensity);
    for (let i = 0; i < sd.n; i += 1) {
      const x = (rnd() * 2 - 1) * (WORLD_HALF - 4);
      const z = (rnd() * 2 - 1) * (WORLD_HALF - 4);
      const sh = new THREE.Mesh(new THREE.PlaneGeometry(2.4 + rnd() * 1.6, 10), mat);
      sh.position.set(x, getTerrainHeight(x, z) + 4.6, z);
      sh.rotation.set(0, 0.25, -0.42);
      sh.renderOrder = 7;
      scene.add(sh);
      meshes.push(sh);
      shafts.push(sh);
    }
  }

  /* ---- GPU ambient particles ---- */
  const atlas = getParticleAtlasTexture();
  const drift = [];
  const addDrift = (biome, count0, opts, colorFn, sizeMin, sizeMax) => {
    if (biome !== activeBiome) return;
    // One biome fills the whole reserve, so spread ~3x the particles across the full map.
    const count = Math.round(count0 * 3);
    const geo = new THREE.BufferGeometry();
    const pos = new Float32Array(count * 3);
    const ph = new Float32Array(count);
    const sz = new Float32Array(count);
    const col = new Float32Array(count * 3);
    for (let i = 0; i < count; i += 1) {
      const x = (rnd() * 2 - 1) * (WORLD_HALF + 2);
      const z = (rnd() * 2 - 1) * (WORLD_HALF + 2);
      pos[i * 3] = x;
      pos[i * 3 + 1] = getTerrainHeight(x, z) + opts.yMin + rnd() * opts.yRange;
      pos[i * 3 + 2] = z;
      ph[i] = rnd();
      sz[i] = sizeMin + rnd() * (sizeMax - sizeMin);
      const c = colorFn(i);
      col[i * 3] = c[0];
      col[i * 3 + 1] = c[1];
      col[i * 3 + 2] = c[2];
    }
    geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    geo.setAttribute("aPhase", new THREE.BufferAttribute(ph, 1));
    geo.setAttribute("aSize", new THREE.BufferAttribute(sz, 1));
    geo.setAttribute("aColor", new THREE.BufferAttribute(col, 3));
    const pts = new THREE.Points(geo, createDriftPointsMaterial(shared, { map: atlas, tiles: PARTICLE_TILE_COUNT, ...opts, yMin: -2, yRange: opts.yRange + 4 }));
    pts.frustumCulled = false;
    pts.renderOrder = 8;
    scene.add(pts);
    meshes.push(pts);
    drift.push(pts);
  };
  const pd = quality.particleScale;
  addDrift("savanna", Math.round(60 * pd), { tile: 1, rise: 0.05, drift: 1.4, yMin: 0.6, yRange: 2.2, opacity: 0.95 }, (i) => [[1, 0.75, 0.9], [1, 0.95, 0.5], [0.7, 0.85, 1]][i % 3], 0.28, 0.42);
  addDrift("savanna", Math.round(70 * pd), { tile: 0, rise: 0.25, drift: 0.9, yMin: 0.3, yRange: 3.5, opacity: 0.75 }, () => [1, 1, 0.95], 0.08, 0.14);
  addDrift("wetlands", Math.round(110 * pd), { tile: 0, rise: 0.08, drift: 0.8, yMin: 0.3, yRange: 2.2, additive: true, twinkle: 1 }, () => [2.6, 2.8, 0.9], 0.12, 0.22);
  addDrift("wetlands", Math.round(26 * pd), { tile: 5, rise: 0.04, drift: 2.2, yMin: 0.0, yRange: 1.2, opacity: 0.28 }, () => [0.9, 1, 0.97], 2.2, 3.6);
  addDrift("crater", Math.round(140 * pd), { tile: 0, rise: 1.2, drift: 0.5, yMin: 0.0, yRange: 5, additive: true, twinkle: 0.6 }, () => [3.2, 1.1, 0.25], 0.08, 0.16);
  addDrift("crater", Math.round(90 * pd), { tile: 5, rise: -0.35, drift: 0.9, yMin: 0.0, yRange: 5, opacity: 0.4 }, () => [0.45, 0.42, 0.42], 0.18, 0.32);
  addDrift("lagoon", Math.round(80 * pd), { tile: 0, rise: 0.5, drift: 0.7, yMin: 0.0, yRange: 1.6, opacity: 0.7 }, () => [1, 1, 1], 0.06, 0.12);
  addDrift("ruins", Math.round(110 * pd), { tile: 4, rise: 0.15, drift: 1.0, yMin: 0.3, yRange: 3.4, additive: true, twinkle: 1 }, () => [0.6, 2.0, 2.6], 0.16, 0.3);
  addDrift("ruins", Math.round(50 * pd), { tile: 1, rise: -0.4, drift: 1.4, yMin: 0.0, yRange: 4.5, opacity: 0.85 }, () => [0.85, 0.9, 0.98], 0.2, 0.32);

  return {
    meshes,
    feeders,
    lightEmitters,
    grassMesh,
    grassTotal,
    grassGeo,
    grassMat,
    setGrassFraction(f) {
      if (grassMesh) grassMesh.count = Math.max(1, Math.floor(grassTotal * Math.max(0.1, Math.min(1, f))));
    },
    setShaftsVisible(flag) {
      for (const s of shafts) s.visible = flag;
    },
    update(t, { activeFeederBiome = null, feederActive = false } = {}) {
      for (const a of animated) a.update(t);
      for (const f of feeders) f.shrine.update(t, feederActive && activeFeederBiome === f.spot.biome);
    }
  };
}
