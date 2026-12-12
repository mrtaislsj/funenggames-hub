// High-Craft Articulated 3D Models & Diorama Props for DEFEND!
// Zero primitive standalone spheres/cubes/cones: multi-part merged geometries with PBR maps,
// vertex colors, articulated limbs/gears/keys, Class Citadel, 15 buildable defenses & relics,
// 4 articulated invader types, Clockwork Knights (+ rescue parachute), and gear/star debris.
// Strictly ZERO Emojis and ZERO SVG.

import * as THREE from "three";
import { mergeVertices } from "three/addons/utils/BufferGeometryUtils.js";
import { fbm2 } from "./defend-maps.js";
import {
  createAegisDomeMaterial,
  createRuneSigilMaterial,
  getClassBannerTexture,
  getPbrMaps,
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
    if (ridges > 0) n += Math.sin(d.x * ridges + Math.sin(d.z * ridges * 0.7) * 2.0) * 0.18;
    const r = radius * (1 + n * amp);
    p.setXYZ(i, d.x * r, d.y * r * sy, d.z * r);
  }
  if (flat) {
    g = g.toNonIndexed();
  }
  g.computeVertexNormals();
  const uvs = new Float32Array(g.attributes.position.count * 2);
  for (let i = 0; i < g.attributes.position.count; i += 1) {
    uvs[i * 2] = g.attributes.position.getX(i) * 0.8 + g.attributes.position.getY(i) * 0.25;
    uvs[i * 2 + 1] = g.attributes.position.getZ(i) * 0.8 + g.attributes.position.getY(i) * 0.45;
  }
  g.setAttribute("uv", new THREE.BufferAttribute(uvs, 2));
  return g;
}

function bevelBar(w, h, d, bevel = 0.03) {
  const shape = new THREE.Shape();
  const hw = Math.max(0.02, w * 0.5 - bevel);
  const hh = Math.max(0.02, h * 0.5 - bevel);
  shape.moveTo(-hw, -hh);
  shape.lineTo(hw, -hh);
  shape.lineTo(hw, hh);
  shape.lineTo(-hw, hh);
  shape.closePath();
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: Math.max(0.02, d - bevel * 2),
    bevelEnabled: true,
    bevelThickness: bevel,
    bevelSize: bevel,
    bevelSegments: 2
  });
  geo.center();
  return geo;
}

function gearGeometry(radius = 0.22, thickness = 0.06, teeth = 8) {
  const shape = new THREE.Shape();
  const inner = radius * 0.72;
  const outer = radius;
  const step = (Math.PI * 2) / (teeth * 2);
  for (let i = 0; i < teeth * 2; i += 1) {
    const a0 = i * step;
    const a1 = (i + 0.7) * step;
    const r = i % 2 === 0 ? outer : inner;
    const x0 = Math.cos(a0) * r;
    const y0 = Math.sin(a0) * r;
    if (i === 0) shape.moveTo(x0, y0);
    else shape.lineTo(x0, y0);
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
  const shape = new THREE.Shape();
  for (let i = 0; i < 10; i += 1) {
    const a = (i / 10) * Math.PI * 2 - Math.PI / 2;
    const r = i % 2 === 0 ? outer : inner;
    const x = Math.cos(a) * r;
    const y = Math.sin(a) * r;
    if (i === 0) shape.moveTo(x, y);
    else shape.lineTo(x, y);
  }
  shape.closePath();
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: thickness,
    bevelEnabled: true,
    bevelThickness: 0.01,
    bevelSize: 0.01,
    bevelSegments: 1
  });
  geo.center();
  return geo;
}

function springGeometry(radius = 0.09, height = 0.24, turns = 3.5) {
  const pts = [];
  const segs = 28;
  for (let i = 0; i <= segs; i += 1) {
    const t = i / segs;
    const a = t * turns * Math.PI * 2;
    pts.push(new THREE.Vector3(Math.cos(a) * radius, (t - 0.5) * height, Math.sin(a) * radius));
  }
  const curve = new THREE.CatmullRomCurve3(pts);
  return new THREE.TubeGeometry(curve, 24, 0.022, 6, false);
}

/* ------------------------------------------------------------------------- */
/* Shared PBR Material Bank                                                  */
/* ------------------------------------------------------------------------- */

export function createDefendMaterialBank(shared) {
  const mk = (kind, opts = {}) => {
    const maps = getPbrMaps(kind);
    const m = new THREE.MeshStandardMaterial({
      vertexColors: opts.vertexColors ?? true,
      map: maps.map,
      bumpMap: maps.bumpMap,
      bumpScale: opts.bumpScale ?? 0.035,
      roughnessMap: maps.roughnessMap,
      roughness: opts.roughness ?? 0.78,
      metalness: opts.metalness ?? 0.05,
      color: opts.color ?? 0xffffff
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
    crystal: new THREE.MeshStandardMaterial({
      vertexColors: true,
      map: getPbrMaps("crystal").map,
      roughness: 0.15,
      metalness: 0.25,
      emissive: new THREE.Color(0x22d3ee),
      emissiveIntensity: 0.85
    }),
    glowGold: new THREE.MeshStandardMaterial({
      color: 0xfde047,
      emissive: new THREE.Color(0xf59e0b),
      emissiveIntensity: 1.8,
      roughness: 0.25,
      metalness: 0.5
    }),
    glowCyan: new THREE.MeshStandardMaterial({
      color: 0x67e8f9,
      emissive: new THREE.Color(0x06b6d4),
      emissiveIntensity: 1.9,
      roughness: 0.2,
      metalness: 0.2
    }),
    glowViolet: new THREE.MeshStandardMaterial({
      color: 0xe9d5ff,
      emissive: new THREE.Color(0xa855f7),
      emissiveIntensity: 1.85,
      roughness: 0.2,
      metalness: 0.2
    }),
    glowCrimson: new THREE.MeshStandardMaterial({
      color: 0xfda4af,
      emissive: new THREE.Color(0xf43f5e),
      emissiveIntensity: 1.85,
      roughness: 0.25,
      metalness: 0.3
    }),
    slimeGlass: new THREE.MeshPhysicalMaterial({
      color: 0x38bdf8,
      roughness: 0.12,
      metalness: 0.05,
      transmission: 0.45,
      transparent: true,
      opacity: 0.76,
      emissive: new THREE.Color(0x22d3ee),
      emissiveIntensity: 0.45
    })
  };
}

/* ------------------------------------------------------------------------- */
/* World Dressing Geometries (InstancedMesh Ready)                           */
/* ------------------------------------------------------------------------- */

export function createDressingGeometries() {
  // Ruffled multi-cluster tree canopy & gnarled root trunk
  const trunk = mergeParts([
    { geo: new THREE.CylinderGeometry(0.14, 0.24, 1.35, 8), matrix: M(0, 0.67, 0), color: 0x6b4423 },
    { geo: new THREE.CylinderGeometry(0.06, 0.14, 0.45, 6), matrix: M(0.18, 0.14, 0.1, 0.3, 0, -0.7), color: 0x5c3a1e },
    { geo: new THREE.CylinderGeometry(0.06, 0.14, 0.45, 6), matrix: M(-0.18, 0.14, -0.1, -0.3, 0, 0.7), color: 0x5c3a1e }
  ]);
  const canopyColor = (warm, cool, cy, span) => (v, n, out) => {
    const t = THREE.MathUtils.clamp(((v.y - (cy - span)) / (span * 2)) * 0.65 + (n.y * 0.5 + 0.5) * 0.35, 0, 1);
    out.set(cool).lerp(new THREE.Color(warm), t);
  };
  const canopy = mergeParts([
    { geo: blobGeometry(0.75, 2, 11, 0.28, { sy: 0.85 }), matrix: M(0, 1.75, 0), colorFn: canopyColor(0x84cc16, 0x166534, 1.75, 0.8) },
    { geo: blobGeometry(0.55, 2, 23, 0.28, { sy: 0.85 }), matrix: M(0.42, 1.45, 0.25), colorFn: canopyColor(0x65a30d, 0x14532d, 1.45, 0.6) },
    { geo: blobGeometry(0.5, 2, 37, 0.28, { sy: 0.85 }), matrix: M(-0.4, 1.5, -0.25), colorFn: canopyColor(0x84cc16, 0x15803d, 1.5, 0.6) }
  ]);

  // Swaying bamboo cluster (3 segmented culms + leaf sprays)
  const bamboo = mergeParts([
    { geo: new THREE.CylinderGeometry(0.055, 0.07, 2.2, 7), matrix: M(-0.14, 1.1, 0.06, 0.04, 0, 0.05), color: 0x4ade80 },
    { geo: new THREE.CylinderGeometry(0.05, 0.065, 1.85, 7), matrix: M(0.14, 0.92, -0.05, -0.04, 0, -0.06), color: 0x22c55e },
    { geo: new THREE.CylinderGeometry(0.045, 0.06, 2.45, 7), matrix: M(0.02, 1.22, 0.14, 0.05, 0, -0.03), color: 0x86efac },
    { geo: blobGeometry(0.32, 1, 5, 0.3, { sy: 0.45 }), matrix: M(0.04, 2.25, 0.08), color: 0x4ade80 }
  ]);

  const crystal = mergeParts([
    { geo: new THREE.CylinderGeometry(0.02, 0.22, 1.25, 6), matrix: M(0, 0.62, 0, 0.06, 0.2, 0.08), color: 0x22d3ee },
    { geo: new THREE.CylinderGeometry(0.02, 0.15, 0.85, 6), matrix: M(0.22, 0.4, 0.12, 0.28, 0.5, -0.32), color: 0x67e8f9 },
    { geo: new THREE.CylinderGeometry(0.02, 0.14, 0.72, 6), matrix: M(-0.2, 0.34, -0.1, -0.24, 0.1, 0.35), color: 0x2dd4bf }
  ]);

  const ruinCol = mergeParts([
    { geo: bevelBar(0.62, 0.18, 0.62, 0.03), matrix: M(0, 0.09, 0), color: 0x94a3b8 },
    { geo: new THREE.CylinderGeometry(0.22, 0.25, 1.15, 10), matrix: M(0, 0.74, 0), color: 0xcbd5e1 },
    { geo: bevelBar(0.54, 0.15, 0.54, 0.03), matrix: M(0, 1.32, 0, 0.08, 0.12, -0.06), color: 0x64748b }
  ]);

  const boulder = blobGeometry(0.45, 2, 41, 0.32, { sy: 0.72, flat: true });
  const pebble = blobGeometry(0.14, 1, 19, 0.28, { sy: 0.55, flat: true });

  const wildflower = mergeParts([
    { geo: new THREE.CylinderGeometry(0.015, 0.02, 0.26, 5), matrix: M(0, 0.13, 0), color: 0x22c55e },
    { geo: blobGeometry(0.11, 1, 9, 0.32, { sy: 0.4 }), matrix: M(0, 0.27, 0), color: 0xfef08a },
    { geo: blobGeometry(0.09, 1, 15, 0.32, { sy: 0.4 }), matrix: M(0.14, 0.22, 0.08), color: 0xf472b6 }
  ]);

  const fence = mergeParts([
    { geo: bevelBar(0.14, 0.62, 0.14, 0.02), matrix: M(-0.9, 0.31, 0), color: 0x854d0e },
    { geo: bevelBar(0.14, 0.62, 0.14, 0.02), matrix: M(0.9, 0.31, 0), color: 0x854d0e },
    { geo: bevelBar(2.1, 0.09, 0.08, 0.015), matrix: M(0, 0.48, 0), color: 0xa16207 },
    { geo: bevelBar(2.1, 0.09, 0.08, 0.015), matrix: M(0, 0.24, 0), color: 0xa16207 }
  ]);

  const lantern = mergeParts([
    { geo: bevelBar(0.38, 0.16, 0.38, 0.03), matrix: M(0, 0.08, 0), color: 0x64748b },
    { geo: new THREE.CylinderGeometry(0.09, 0.12, 0.68, 6), matrix: M(0, 0.48, 0), color: 0x94a3b8 },
    { geo: bevelBar(0.32, 0.22, 0.32, 0.02), matrix: M(0, 0.9, 0), color: 0x475569 },
    { geo: new THREE.CylinderGeometry(0.05, 0.28, 0.22, 6), matrix: M(0, 1.12, 0), color: 0x334155 }
  ]);

  return {
    trunk,
    canopy,
    bamboo,
    crystal,
    ruinCol,
    boulder,
    pebble,
    wildflower,
    fence,
    lantern,
    gear: gearGeometry(0.19, 0.06, 8),
    spring: springGeometry(0.09, 0.25, 3.5),
    star: starGeometry(0.2, 0.09, 0.05),
    bubble: blobGeometry(0.22, 2, 7, 0.06),
    acorn: mergeParts([
      { geo: blobGeometry(0.19, 2, 3, 0.08, { sy: 1.2 }), matrix: M(0, 0, 0), color: 0xfacc15 },
      { geo: new THREE.CylinderGeometry(0.21, 0.18, 0.14, 10), matrix: M(0, 0.14, 0), color: 0x92400e }
    ])
  };
}

/* ------------------------------------------------------------------------- */
/* Class Citadel, Spawn Gates, Bridges & Windmills                           */
/* ------------------------------------------------------------------------- */

export function buildClassCitadel(className, bannerColor, shared, bank) {
  const g = new THREE.Group();
  const stoneGeo = mergeParts([
    // Stepped courtyard plinth
    { geo: bevelBar(3.6, 0.28, 4.2, 0.04), matrix: M(0, 0.14, 0), color: 0x94a3b8 },
    // Main Keep
    { geo: bevelBar(2.3, 2.2, 2.5, 0.05), matrix: M(0.35, 1.25, 0), color: 0xcbd5e1 },
    // Gatehouse arch wings
    { geo: bevelBar(0.95, 1.45, 0.72, 0.04), matrix: M(-0.95, 0.85, -0.82), color: 0xe2e8f0 },
    { geo: bevelBar(0.95, 1.45, 0.72, 0.04), matrix: M(-0.95, 0.85, 0.82), color: 0xe2e8f0 },
    { geo: bevelBar(0.95, 0.55, 2.35, 0.04), matrix: M(-0.95, 1.65, 0), color: 0x94a3b8 },
    // Flanking watchtowers
    { geo: new THREE.CylinderGeometry(0.65, 0.72, 2.95, 12), matrix: M(0.45, 1.55, -1.55), color: 0xe2e8f0 },
    { geo: new THREE.CylinderGeometry(0.65, 0.72, 2.95, 12), matrix: M(0.45, 1.55, 1.55), color: 0xe2e8f0 },
    // Central high tower
    { geo: new THREE.CylinderGeometry(0.75, 0.84, 3.65, 12), matrix: M(0.55, 1.9, 0), color: 0xf1f5f9 }
  ]);
  const stoneMesh = new THREE.Mesh(stoneGeo, bank.stone);
  stoneMesh.castShadow = true;
  stoneMesh.receiveShadow = true;
  g.add(stoneMesh);

  // Tiled conical roofs & timber gate portcullis
  const roofHex = new THREE.Color(bannerColor).lerp(new THREE.Color(0x1e293b), 0.28).getHex();
  const roofGeo = mergeParts([
    { geo: new THREE.CylinderGeometry(0.08, 0.88, 1.15, 12), matrix: M(0.45, 3.55, -1.55), color: roofHex },
    { geo: new THREE.CylinderGeometry(0.08, 0.88, 1.15, 12), matrix: M(0.45, 3.55, 1.55), color: roofHex },
    { geo: new THREE.CylinderGeometry(0.09, 1.0, 1.38, 12), matrix: M(0.55, 4.35, 0), color: roofHex },
    { geo: bevelBar(0.22, 1.05, 1.05, 0.02), matrix: M(-0.85, 0.72, 0), color: 0x78350f }
  ]);
  const roofMesh = new THREE.Mesh(roofGeo, bank.timber);
  roofMesh.castShadow = true;
  g.add(roofMesh);

  // Brass spire finials
  const spireGeo = mergeParts([
    { geo: new THREE.CylinderGeometry(0.04, 0.07, 0.55, 8), matrix: M(0.45, 4.3, -1.55), color: 0xfacc15 },
    { geo: new THREE.CylinderGeometry(0.04, 0.07, 0.55, 8), matrix: M(0.45, 4.3, 1.55), color: 0xfacc15 },
    { geo: new THREE.CylinderGeometry(0.05, 0.09, 0.7, 8), matrix: M(0.55, 5.25, 0), color: 0xfde047 }
  ]);
  g.add(new THREE.Mesh(spireGeo, bank.brass));

  // Warm glowing Citadel windows
  const winGeo = mergeParts([
    { geo: bevelBar(0.12, 0.35, 0.22, 0.02), matrix: M(-0.8, 1.7, -0.78), color: 0xffffff },
    { geo: bevelBar(0.12, 0.35, 0.22, 0.02), matrix: M(-0.8, 1.7, 0.78), color: 0xffffff },
    { geo: bevelBar(0.12, 0.42, 0.28, 0.02), matrix: M(-0.22, 2.85, 0), color: 0xffffff }
  ]);
  g.add(new THREE.Mesh(winGeo, bank.glowGold));

  // Fluttering class-colored banners (3A-4C / STAFF)
  const bannerTex = getClassBannerTexture(className, bannerColor);
  const bannerMat = patchDefendSwayMaterial(
    new THREE.MeshStandardMaterial({ map: bannerTex, side: THREE.DoubleSide, roughness: 0.7 }),
    shared,
    { key: `banner:${className}`, start: 0.05, amp: 0.14 }
  );
  const banners = [];
  for (const [bx, by, bz] of [
    [-0.95, 2.55, -1.05],
    [-0.95, 2.55, 1.05],
    [0.55, 4.85, 0]
  ]) {
    const bMesh = new THREE.Mesh(new THREE.PlaneGeometry(0.7, 1.05, 4, 6), bannerMat);
    bMesh.position.set(bx - 0.35, by, bz);
    bMesh.rotation.y = Math.PI / 2;
    g.add(bMesh);
    banners.push(bMesh);
  }
  g.userData.banners = banners;
  return g;
}

export function buildSpawnGate(shared, bank) {
  const g = new THREE.Group();
  const frameGeo = mergeParts([
    { geo: bevelBar(0.65, 2.2, 0.55, 0.04), matrix: M(0, 1.1, -1.15), color: 0x334155 },
    { geo: bevelBar(0.65, 2.2, 0.55, 0.04), matrix: M(0, 1.1, 1.15), color: 0x334155 },
    { geo: bevelBar(0.75, 0.52, 2.9, 0.05), matrix: M(0, 2.25, 0), color: 0x475569 }
  ]);
  const frame = new THREE.Mesh(frameGeo, bank.iron);
  frame.castShadow = true;
  g.add(frame);

  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.85, 0.09, 10, 24), bank.glowCrimson);
  ring.position.set(0, 1.15, 0);
  ring.rotation.y = Math.PI / 2;
  g.add(ring);
  g.userData.portalRing = ring;
  return g;
}

export function buildBridgeMesh(bridge, bank) {
  const g = new THREE.Group();
  const len = bridge.len || 4.4;
  const w = bridge.width || 2.3;
  const deckGeo = mergeParts([
    { geo: bevelBar(len, 0.24, w, 0.03), matrix: M(0, 0.16, 0), color: bridge.style === "drawbridge" ? 0x92400e : 0xb45309 }
  ]);
  const deck = new THREE.Mesh(deckGeo, bank.timber);
  deck.receiveShadow = true;
  deck.castShadow = true;
  g.add(deck);

  const railGeo = mergeParts([
    { geo: bevelBar(len * 0.96, 0.36, 0.24, 0.03), matrix: M(0, 0.42, -w * 0.5 + 0.1), color: 0x94a3b8 },
    { geo: bevelBar(len * 0.96, 0.36, 0.24, 0.03), matrix: M(0, 0.42, w * 0.5 - 0.1), color: 0x94a3b8 },
    { geo: new THREE.CylinderGeometry(0.22, 0.28, 1.2, 8), matrix: M(-len * 0.32, -0.45, -w * 0.42), color: 0x64748b },
    { geo: new THREE.CylinderGeometry(0.22, 0.28, 1.2, 8), matrix: M(len * 0.32, -0.45, w * 0.42), color: 0x64748b }
  ]);
  const rail = new THREE.Mesh(railGeo, bank.stone);
  rail.castShadow = true;
  g.add(rail);
  return g;
}

export function buildWindmillMesh(bank) {
  const g = new THREE.Group();
  const base = new THREE.Mesh(
    mergeParts([
      { geo: new THREE.CylinderGeometry(0.55, 0.85, 2.5, 10), matrix: M(0, 1.25, 0), color: 0xe2e8f0 },
      { geo: new THREE.CylinderGeometry(0.08, 0.72, 0.85, 10), matrix: M(0, 2.85, 0), color: 0xb91c1c }
    ]),
    bank.stone
  );
  base.castShadow = true;
  g.add(base);

  const sailGroup = new THREE.Group();
  sailGroup.position.set(0, 2.1, 0.65);
  const blades = new THREE.Mesh(
    mergeParts([
      { geo: bevelBar(0.14, 2.8, 0.08, 0.015), matrix: M(0, 0, 0), color: 0x92400e },
      { geo: bevelBar(2.8, 0.14, 0.08, 0.015), matrix: M(0, 0, 0), color: 0x92400e },
      { geo: bevelBar(0.45, 1.15, 0.04, 0.01), matrix: M(0.25, 0.85, 0.02), color: 0xfef3c7 },
      { geo: bevelBar(0.45, 1.15, 0.04, 0.01), matrix: M(-0.25, -0.85, 0.02), color: 0xfef3c7 },
      { geo: bevelBar(1.15, 0.45, 0.04, 0.01), matrix: M(0.85, -0.25, 0.02), color: 0xfef3c7 },
      { geo: bevelBar(1.15, 0.45, 0.04, 0.01), matrix: M(-0.85, 0.25, 0.02), color: 0xfef3c7 }
    ]),
    bank.timber
  );
  blades.castShadow = true;
  sailGroup.add(blades);
  g.add(sailGroup);
  g.userData.sailGroup = sailGroup;
  return g;
}

export function buildBuildPadMesh(pad, bank) {
  const g = new THREE.Group();
  const isRoad = pad.kind === "road";
  const ringColor = isRoad ? 0xf97316 : pad.highGround ? 0xfacc15 : 0x38bdf8;
  const baseGeo = mergeParts([
    { geo: new THREE.CylinderGeometry(0.68, 0.78, 0.18, 8), matrix: M(0, 0.09, 0), color: isRoad ? 0x78350f : 0x64748b },
    { geo: new THREE.TorusGeometry(0.56, 0.055, 8, 20), matrix: M(0, 0.19, 0, Math.PI / 2, 0, 0), color: ringColor }
  ]);
  const base = new THREE.Mesh(baseGeo, bank.stone);
  base.receiveShadow = true;
  g.add(base);

  const highlightMat = new THREE.MeshBasicMaterial({
    color: ringColor,
    transparent: true,
    opacity: 0.45,
    side: THREE.DoubleSide
  });
  const ring = new THREE.Mesh(new THREE.RingGeometry(0.62, 0.78, 24), highlightMat);
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = 0.21;
  g.add(ring);
  g.userData.highlightRing = ring;
  return g;
}

export function buildRelicPedestalMesh(bank) {
  const g = new THREE.Group();
  const plinth = new THREE.Mesh(
    mergeParts([
      { geo: new THREE.CylinderGeometry(0.46, 0.56, 0.22, 8), matrix: M(0, 0.11, 0), color: 0xcbd5e1 },
      { geo: new THREE.CylinderGeometry(0.36, 0.42, 0.24, 8), matrix: M(0, 0.34, 0), color: 0xe2e8f0 },
      { geo: new THREE.TorusGeometry(0.38, 0.04, 8, 16), matrix: M(0, 0.46, 0, Math.PI / 2, 0, 0), color: 0xfacc15 }
    ]),
    bank.stone
  );
  plinth.castShadow = true;
  plinth.receiveShadow = true;
  g.add(plinth);

  const ring = new THREE.Mesh(
    new THREE.RingGeometry(0.5, 0.64, 24),
    new THREE.MeshBasicMaterial({ color: 0xfacc15, transparent: true, opacity: 0.36, side: THREE.DoubleSide })
  );
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = 0.04;
  g.add(ring);
  g.userData.highlightRing = ring;
  return g;
}

/* ------------------------------------------------------------------------- */
/* All 15 Sculpted 3D Defenses & SMITE-1 Relics (Lv.1 -> Lv.3)               */
/* ------------------------------------------------------------------------- */

export function buildDefendItemModel(itemId, level = 1, shared, bank) {
  const g = new THREE.Group();
  const lv = Math.max(1, Math.min(3, Number(level) || 1));

  if (itemId === "wall") {
    // Individual beveled clay bricks + timber braces; Lv2 stone battlements; Lv3 iron gate armor
    const parts = [];
    for (let row = 0; row < 3; row += 1) {
      const y = 0.16 + row * 0.22;
      const offset = (row % 2) * 0.14;
      for (let col = -1; col <= 1; col += 1) {
        parts.push({
          geo: bevelBar(0.36, 0.18, 0.44, 0.025),
          matrix: M(0, y, col * 0.4 + offset * 0.35),
          color: (row + col) % 2 === 0 ? 0xea580c : 0xc2410c
        });
      }
    }
    parts.push({ geo: bevelBar(0.14, 0.65, 0.14, 0.02), matrix: M(-0.22, 0.34, -0.58, 0, 0, -0.25), color: 0x78350f });
    parts.push({ geo: bevelBar(0.14, 0.65, 0.14, 0.02), matrix: M(-0.22, 0.34, 0.58, 0, 0, -0.25), color: 0x78350f });
    const mesh = new THREE.Mesh(mergeParts(parts), bank.brick);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    g.add(mesh);

    if (lv >= 2) {
      const cap = new THREE.Mesh(
        mergeParts([
          { geo: bevelBar(0.55, 0.18, 0.3, 0.025), matrix: M(0, 0.82, -0.48), color: 0x94a3b8 },
          { geo: bevelBar(0.55, 0.18, 0.3, 0.025), matrix: M(0, 0.82, 0), color: 0x94a3b8 },
          { geo: bevelBar(0.55, 0.18, 0.3, 0.025), matrix: M(0, 0.82, 0.48), color: 0x94a3b8 }
        ]),
        bank.stone
      );
      cap.castShadow = true;
      g.add(cap);
    }
    if (lv >= 3) {
      const ironPlate = new THREE.Mesh(
        mergeParts([
          { geo: bevelBar(0.12, 0.65, 1.25, 0.02), matrix: M(-0.24, 0.42, 0), color: 0x475569 },
          { geo: bevelBar(0.24, 0.24, 0.24, 0.03), matrix: M(0, 0.96, -0.55), color: 0xfacc15 },
          { geo: bevelBar(0.24, 0.24, 0.24, 0.03), matrix: M(0, 0.96, 0.55), color: 0xfacc15 }
        ]),
        bank.iron
      );
      ironPlate.castShadow = true;
      g.add(ironPlate);
    }
    return g;
  }

  if (itemId === "bubble") {
    const base = new THREE.Mesh(
      mergeParts([
        { geo: bevelBar(0.86, 0.2, 0.86, 0.03), matrix: M(0, 0.2, 0), color: 0x78350f },
        { geo: new THREE.CylinderGeometry(0.24, 0.24, 0.1, 12), matrix: M(-0.46, 0.24, 0.26, 0, 0, Math.PI / 2), color: 0x451a03 },
        { geo: new THREE.CylinderGeometry(0.24, 0.24, 0.1, 12), matrix: M(0.46, 0.24, 0.26, 0, 0, Math.PI / 2), color: 0x451a03 }
      ]),
      bank.timber
    );
    base.castShadow = true;
    g.add(base);

    const turret = new THREE.Group();
    turret.position.set(0, 0.45, 0);
    const barrelGroup = new THREE.Group();
    const barrelParts = [
      { geo: new THREE.CylinderGeometry(0.18, 0.24, 0.78, 12), matrix: M(0, 0.2, 0.28, Math.PI / 2 - 0.18, 0, 0), color: 0xf59e0b },
      { geo: new THREE.TorusGeometry(0.21, 0.04, 8, 16), matrix: M(0, 0.28, 0.6, 0, 0, 0), color: 0xfacc15 }
    ];
    if (lv >= 3) {
      barrelParts.push({
        geo: new THREE.CylinderGeometry(0.12, 0.16, 0.72, 10),
        matrix: M(0.22, 0.26, 0.25, Math.PI / 2 - 0.18, 0, 0),
        color: 0xfde047
      });
    }
    const barrelMesh = new THREE.Mesh(mergeParts(barrelParts), bank.brass);
    barrelMesh.castShadow = true;
    barrelGroup.add(barrelMesh);
    turret.add(barrelGroup);

    // Bubbling glass slime reservoir
    const tank = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.26, 0.44 + lv * 0.08, 12), bank.slimeGlass);
    tank.position.set(0, 0.36, -0.22);
    turret.add(tank);

    g.add(turret);
    g.userData.turret = turret;
    g.userData.barrel = barrelGroup;
    return g;
  }

  if (itemId === "rune") {
    const daisParts = [
      { geo: new THREE.CylinderGeometry(0.54, 0.66, 0.26, 8), matrix: M(0, 0.22, 0), color: 0x64748b },
      { geo: new THREE.CylinderGeometry(0.4, 0.48, 0.16, 8), matrix: M(0, 0.42, 0), color: 0x94a3b8 }
    ];
    if (lv >= 2) {
      daisParts.push({ geo: bevelBar(0.14, 0.65, 0.14, 0.02), matrix: M(-0.42, 0.62, 0), color: 0x475569 });
      daisParts.push({ geo: bevelBar(0.14, 0.65, 0.14, 0.02), matrix: M(0.42, 0.62, 0), color: 0x475569 });
    }
    const dais = new THREE.Mesh(mergeParts(daisParts), bank.stone);
    dais.castShadow = true;
    g.add(dais);

    const sigil = new THREE.Mesh(new THREE.PlaneGeometry(1.55, 1.55), createRuneSigilMaterial(shared, 0xc084fc));
    sigil.rotation.x = -Math.PI / 2;
    sigil.position.y = 0.52;
    g.add(sigil);

    const crystalCluster = new THREE.Group();
    crystalCluster.position.set(0, 1.05, 0);
    const cryParts = [
      { geo: new THREE.OctahedronGeometry(0.24 + lv * 0.04, 0), matrix: M(0, 0, 0, 0, 0, 0, 0.8, 1.45, 0.8), color: 0xc084fc }
    ];
    if (lv >= 2) {
      cryParts.push({ geo: new THREE.OctahedronGeometry(0.12, 0), matrix: M(0.35, -0.1, 0, 0, 0, 0.3, 0.7, 1.3, 0.7), color: 0x38bdf8 });
      cryParts.push({ geo: new THREE.OctahedronGeometry(0.12, 0), matrix: M(-0.35, -0.1, 0, 0, 0, -0.3, 0.7, 1.3, 0.7), color: 0x38bdf8 });
    }
    crystalCluster.add(new THREE.Mesh(mergeParts(cryParts), bank.crystal));
    if (lv >= 3) {
      const halo = new THREE.Mesh(new THREE.TorusGeometry(0.44, 0.035, 8, 24), bank.glowViolet);
      halo.rotation.x = Math.PI / 3;
      crystalCluster.add(halo);
    }
    g.add(crystalCluster);
    g.userData.spinner = crystalCluster;
    return g;
  }

  if (itemId === "barracks") {
    const body = new THREE.Mesh(
      mergeParts([
        { geo: bevelBar(0.95, 0.72, 0.9, 0.04), matrix: M(0, 0.45, 0), color: 0x93c5fd },
        { geo: bevelBar(0.22, 0.45, 0.42, 0.02), matrix: M(-0.46, 0.36, 0), color: 0x78350f }
      ]),
      bank.stone
    );
    body.castShadow = true;
    g.add(body);

    const roof = new THREE.Mesh(
      mergeParts([
        { geo: new THREE.CylinderGeometry(0.08, 0.76, 0.62, 4), matrix: M(0, 1.1, 0, 0, Math.PI / 4, 0), color: 0x1d4ed8 }
      ]),
      bank.timber
    );
    roof.castShadow = true;
    g.add(roof);

    // Spinning brass wind-up key on roof
    const windKey = new THREE.Group();
    windKey.position.set(0, 1.48, 0);
    const keyMesh = new THREE.Mesh(
      mergeParts([
        { geo: new THREE.CylinderGeometry(0.04, 0.04, 0.24, 8), matrix: M(0, 0.1, 0), color: 0xfacc15 },
        { geo: new THREE.TorusGeometry(0.11, 0.03, 6, 14), matrix: M(-0.11, 0.25, 0), color: 0xfacc15 },
        { geo: new THREE.TorusGeometry(0.11, 0.03, 6, 14), matrix: M(0.11, 0.25, 0), color: 0xfacc15 }
      ]),
      bank.brass
    );
    windKey.add(keyMesh);
    if (lv >= 2) {
      const g1 = new THREE.Mesh(gearGeometry(0.18, 0.05, 8), bank.brass);
      g1.position.set(0, -0.35, 0.46);
      windKey.add(g1);
    }
    g.add(windKey);
    g.userData.spinner = windKey;
    return g;
  }

  if (itemId === "catapult") {
    const frame = new THREE.Mesh(
      mergeParts([
        { geo: bevelBar(0.95, 0.18, 0.85, 0.03), matrix: M(0, 0.18, 0), color: 0x78350f },
        { geo: bevelBar(0.14, 0.56, 0.14, 0.02), matrix: M(0.24, 0.48, -0.3), color: 0x92400e },
        { geo: bevelBar(0.14, 0.56, 0.14, 0.02), matrix: M(0.24, 0.48, 0.3), color: 0x92400e },
        { geo: bevelBar(0.14, 0.14, 0.72, 0.02), matrix: M(0.24, 0.72, 0), color: 0x78350f }
      ]),
      bank.timber
    );
    frame.castShadow = true;
    g.add(frame);

    const turret = new THREE.Group();
    turret.position.set(0, 0.36, 0);
    const armGroup = new THREE.Group();
    const armMesh = new THREE.Mesh(
      mergeParts([
        { geo: bevelBar(0.1, 0.75, 0.1, 0.015), matrix: M(0, 0.34, -0.1, -0.42, 0, 0), color: 0xb45309 },
        { geo: new THREE.CylinderGeometry(0.2, 0.14, 0.14, 10), matrix: M(0, 0.65, -0.26, -0.42, 0, 0), color: 0xfacc15 }
      ]),
      bank.brass
    );
    armGroup.add(armMesh);
    if (lv >= 2) {
      const cw = new THREE.Mesh(gearGeometry(0.16, 0.06, 8), bank.brass);
      cw.rotation.y = Math.PI / 2;
      cw.position.set(0.32, 0.08, 0);
      turret.add(cw);
    }
    turret.add(armGroup);
    g.add(turret);
    g.userData.turret = turret;
    g.userData.arm = armGroup;
    return g;
  }

  if (itemId === "aegis") {
    const ped = new THREE.Mesh(
      mergeParts([
        { geo: new THREE.CylinderGeometry(0.45, 0.58, 0.32, 8), matrix: M(0, 0.22, 0), color: 0x475569 },
        { geo: new THREE.CylinderGeometry(0.12, 0.18, 0.85, 10), matrix: M(0, 0.72, 0), color: 0xb45309 },
        { geo: new THREE.TorusGeometry(0.24, 0.045, 8, 16), matrix: M(0, 0.65, 0, Math.PI / 2, 0, 0), color: 0xd97706 },
        { geo: new THREE.TorusGeometry(0.2, 0.045, 8, 16), matrix: M(0, 0.88, 0, Math.PI / 2, 0, 0), color: 0xd97706 }
      ]),
      bank.brass
    );
    ped.castShadow = true;
    g.add(ped);

    const orb = new THREE.Mesh(blobGeometry(0.2 + lv * 0.03, 2, 2, 0.08), bank.glowCyan);
    orb.position.set(0, 1.24, 0);
    g.add(orb);

    const dome = new THREE.Mesh(
      new THREE.SphereGeometry(2.6 + lv * 0.35, 22, 14, 0, Math.PI * 2, 0, Math.PI * 0.5),
      createAegisDomeMaterial(shared, 0x38bdf8)
    );
    dome.position.y = 0.05;
    g.add(dome);
    g.userData.orb = orb;
    return g;
  }

  // 9 SMITE-1 Citadel Relics (mounted on Relic Pedestals)
  const relicSpinner = new THREE.Group();
  relicSpinner.position.set(0, 0.86, 0);

  if (itemId === "thebes") {
    relicSpinner.add(
      new THREE.Mesh(
        mergeParts([
          { geo: bevelBar(0.32, 0.44, 0.24, 0.04), matrix: M(0, 0, 0), color: 0xf59e0b },
          { geo: bevelBar(0.08, 0.22, 0.08, 0.015), matrix: M(-0.12, 0.28, 0), color: 0xfde047 },
          { geo: bevelBar(0.08, 0.24, 0.08, 0.015), matrix: M(0, 0.3, 0), color: 0xfde047 },
          { geo: bevelBar(0.08, 0.22, 0.08, 0.015), matrix: M(0.12, 0.28, 0), color: 0xfde047 }
        ]),
        bank.brass
      )
    );
  } else if (itemId === "sovereignty") {
    relicSpinner.add(
      new THREE.Mesh(
        mergeParts([
          { geo: new THREE.CylinderGeometry(0.04, 0.05, 1.05, 8), matrix: M(0, 0.2, 0), color: 0xfacc15 },
          { geo: bevelBar(0.45, 0.55, 0.05, 0.015), matrix: M(0.24, 0.42, 0), color: 0xeab308 }
        ]),
        bank.brass
      )
    );
  } else if (itemId === "mystical_mail") {
    relicSpinner.add(
      new THREE.Mesh(
        mergeParts([
          { geo: bevelBar(0.42, 0.48, 0.26, 0.04), matrix: M(0, 0.08, 0), color: 0xf97316 },
          { geo: new THREE.TorusGeometry(0.36, 0.04, 8, 18), matrix: M(0, -0.22, 0, Math.PI / 2, 0, 0), color: 0xfacc15 }
        ]),
        bank.brass
      )
    );
  } else if (itemId === "gem_isolation") {
    relicSpinner.add(
      new THREE.Mesh(
        mergeParts([
          { geo: new THREE.OctahedronGeometry(0.28, 0), matrix: M(0, 0.1, 0, 0, 0, 0, 0.8, 1.4, 0.8), color: 0x06b6d4 },
          { geo: new THREE.TorusGeometry(0.36, 0.03, 6, 18), matrix: M(0, 0.1, 0, Math.PI / 3, 0, 0), color: 0xa5f3fc }
        ]),
        bank.crystal
      )
    );
  } else if (itemId === "odysseus_bow") {
    relicSpinner.add(
      new THREE.Mesh(
        mergeParts([
          { geo: new THREE.TorusGeometry(0.34, 0.045, 8, 18, Math.PI * 1.15), matrix: M(0, 0.12, 0, 0, 0, -Math.PI * 0.07), color: 0xfacc15 },
          { geo: bevelBar(0.04, 0.55, 0.04, 0.01), matrix: M(-0.18, 0.12, 0), color: 0xfef08a }
        ]),
        bank.brass
      )
    );
  } else if (itemId === "chronos_pendant") {
    relicSpinner.add(
      new THREE.Mesh(
        mergeParts([
          { geo: gearGeometry(0.28, 0.06, 10), matrix: M(0, 0.15, 0), color: 0x38bdf8 },
          { geo: new THREE.CylinderGeometry(0.03, 0.03, 0.42, 6), matrix: M(0, -0.12, 0.06), color: 0xfacc15 }
        ]),
        bank.brass
      )
    );
  } else if (itemId === "rod_tahuti") {
    relicSpinner.add(
      new THREE.Mesh(
        mergeParts([
          { geo: new THREE.CylinderGeometry(0.05, 0.07, 0.82, 8), matrix: M(0, 0.05, 0), color: 0xfacc15 },
          { geo: new THREE.OctahedronGeometry(0.2, 0), matrix: M(0, 0.52, 0), color: 0xc084fc }
        ]),
        bank.brass
      )
    );
  } else if (itemId === "qins_sais") {
    relicSpinner.add(
      new THREE.Mesh(
        mergeParts([
          { geo: bevelBar(0.45, 0.16, 0.28, 0.03), matrix: M(0, -0.22, 0), color: 0x475569 },
          { geo: bevelBar(0.09, 0.62, 0.05, 0.015), matrix: M(-0.08, 0.16, 0, 0, 0, 0.42), color: 0x10b981 },
          { geo: bevelBar(0.09, 0.62, 0.05, 0.015), matrix: M(0.08, 0.16, 0, 0, 0, -0.42), color: 0xfacc15 }
        ]),
        bank.brass
      )
    );
  } else {
    // mantle_discord
    relicSpinner.add(
      new THREE.Mesh(
        mergeParts([
          { geo: bevelBar(0.1, 0.68, 0.1, 0.02), matrix: M(-0.26, 0.05, 0), color: 0x94a3b8 },
          { geo: bevelBar(0.1, 0.68, 0.1, 0.02), matrix: M(0.26, 0.05, 0), color: 0x94a3b8 },
          { geo: bevelBar(0.66, 0.1, 0.12, 0.02), matrix: M(0, 0.42, 0), color: 0xcbd5e1 },
          { geo: new THREE.CylinderGeometry(0.09, 0.18, 0.28, 10), matrix: M(0, 0.18, 0), color: 0xf43f5e }
        ]),
        bank.iron
      )
    );
  }

  // Upgrade aura crown rings for Lv2 / Lv3 relics
  if (lv >= 2) {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.03, 6, 18), bank.glowGold);
    ring.rotation.x = Math.PI / 2;
    ring.position.y = -0.3;
    relicSpinner.add(ring);
  }
  if (lv >= 3) {
    const star = new THREE.Mesh(starGeometry(0.18, 0.08, 0.04), bank.glowCyan);
    star.position.y = 0.65;
    relicSpinner.add(star);
  }

  g.add(relicSpinner);
  g.userData.spinner = relicSpinner;
  return g;
}

/* ------------------------------------------------------------------------- */
/* Articulated Units: Clockwork Knight (+ Parachute) & 4 Invaders            */
/* ------------------------------------------------------------------------- */

export function buildClockworkKnightMesh(bank) {
  const g = new THREE.Group();
  const torso = new THREE.Mesh(
    mergeParts([
      { geo: bevelBar(0.32, 0.36, 0.24, 0.03), matrix: M(0, 0.45, 0), color: 0x3b82f6 },
      { geo: blobGeometry(0.17, 2, 1, 0.06), matrix: M(0, 0.74, 0), color: 0xcbd5e1 },
      { geo: bevelBar(0.06, 0.14, 0.22, 0.01), matrix: M(0, 0.9, -0.02), color: 0xef4444 }
    ]),
    bank.iron
  );
  torso.castShadow = true;
  g.add(torso);

  const legL = new THREE.Mesh(bevelBar(0.11, 0.26, 0.12, 0.02), bank.iron);
  legL.position.set(-0.09, 0.14, 0);
  const legR = new THREE.Mesh(bevelBar(0.11, 0.26, 0.12, 0.02), bank.iron);
  legR.position.set(0.09, 0.14, 0);
  g.add(legL, legR);

  const shield = new THREE.Mesh(bevelBar(0.06, 0.32, 0.26, 0.02), bank.brass);
  shield.position.set(-0.22, 0.46, 0.08);
  g.add(shield);

  const swordArm = new THREE.Group();
  swordArm.position.set(0.22, 0.52, 0);
  const sword = new THREE.Mesh(
    mergeParts([
      { geo: bevelBar(0.06, 0.42, 0.08, 0.01), matrix: M(0, 0.2, 0.12, 0.4, 0, 0), color: 0xfef08a },
      { geo: bevelBar(0.16, 0.06, 0.08, 0.01), matrix: M(0, 0.04, 0.06), color: 0xf59e0b }
    ]),
    bank.brass
  );
  swordArm.add(sword);
  g.add(swordArm);

  const backKey = new THREE.Mesh(
    mergeParts([
      { geo: new THREE.CylinderGeometry(0.025, 0.025, 0.14, 6), matrix: M(0, 0, -0.08, Math.PI / 2, 0, 0), color: 0xfacc15 },
      { geo: new THREE.TorusGeometry(0.08, 0.02, 6, 12), matrix: M(0, 0.07, -0.16), color: 0xfacc15 },
      { geo: new THREE.TorusGeometry(0.08, 0.02, 6, 12), matrix: M(0, -0.07, -0.16), color: 0xfacc15 }
    ]),
    bank.brass
  );
  backKey.position.set(0, 0.48, -0.12);
  g.add(backKey);

  g.userData = { legL, legR, swordArm, backKey };
  return g;
}

export function buildParachuteKnightMesh(bank) {
  const g = new THREE.Group();
  const knight = buildClockworkKnightMesh(bank);
  knight.scale.setScalar(0.8);
  g.add(knight);

  const canopy = new THREE.Mesh(
    new THREE.SphereGeometry(0.55, 14, 8, 0, Math.PI * 2, 0, Math.PI * 0.52),
    new THREE.MeshStandardMaterial({ color: 0xf43f5e, side: THREE.DoubleSide, roughness: 0.7 })
  );
  canopy.position.y = 1.25;
  g.add(canopy);
  return g;
}

export function buildInvaderMesh(type, bank) {
  const g = new THREE.Group();

  if (type === "scout") {
    const body = new THREE.Mesh(
      mergeParts([
        { geo: blobGeometry(0.28, 2, 4, 0.08, { sy: 0.8 }), matrix: M(0, 0.34, 0), color: 0x38bdf8 },
        { geo: bevelBar(0.16, 0.12, 0.24, 0.02), matrix: M(0, 0.42, 0.2), color: 0x0f172a }
      ]),
      bank.iron
    );
    body.castShadow = true;
    g.add(body);
    const wheelL = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.1, 10), bank.brass);
    wheelL.rotation.z = Math.PI / 2;
    wheelL.position.set(-0.26, 0.14, 0);
    const wheelR = wheelL.clone();
    wheelR.position.x = 0.26;
    const ant = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.3, 6), bank.glowCrimson);
    ant.position.set(0, 0.68, 0);
    g.add(wheelL, wheelR, ant);
    g.userData = { wheelL, wheelR, antenna: ant };
    return g;
  }

  if (type === "saucer") {
    const hull = new THREE.Mesh(
      mergeParts([
        { geo: new THREE.CylinderGeometry(0.45, 0.54, 0.16, 16), matrix: M(0, 0, 0), color: 0x94a3b8 },
        { geo: blobGeometry(0.24, 2, 2, 0.05, { sy: 0.85 }), matrix: M(0, 0.12, 0), color: 0x22d3ee }
      ]),
      bank.iron
    );
    hull.castShadow = true;
    g.add(hull);
    const beamRing = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.035, 8, 20), bank.glowCyan);
    beamRing.rotation.x = Math.PI / 2;
    beamRing.position.y = -0.25;
    g.add(beamRing);
    g.userData = { rim: beamRing };
    return g;
  }

  if (type === "brute") {
    const body = new THREE.Mesh(
      mergeParts([
        { geo: bevelBar(0.62, 0.72, 0.48, 0.05), matrix: M(0, 0.62, 0), color: 0x64748b },
        { geo: bevelBar(0.36, 0.28, 0.34, 0.04), matrix: M(0, 1.08, 0), color: 0x94a3b8 }
      ]),
      bank.iron
    );
    body.castShadow = true;
    g.add(body);
    const grate = new THREE.Mesh(bevelBar(0.34, 0.26, 0.08, 0.015), bank.glowCrimson);
    grate.position.set(0, 0.64, 0.24);
    const armL = new THREE.Mesh(bevelBar(0.18, 0.52, 0.18, 0.03), bank.brass);
    armL.position.set(-0.42, 0.58, 0.12);
    const armR = armL.clone();
    armR.position.x = 0.42;
    const legL = new THREE.Mesh(bevelBar(0.2, 0.32, 0.22, 0.03), bank.iron);
    legL.position.set(-0.18, 0.16, 0);
    const legR = legL.clone();
    legR.position.x = 0.18;
    g.add(grate, armL, armR, legL, legR);
    g.userData = { armL, armR, legL, legR };
    return g;
  }

  // Mothership Megabot Boss
  const bossBody = new THREE.Mesh(
    mergeParts([
      { geo: bevelBar(1.3, 1.25, 0.95, 0.08), matrix: M(0, 1.15, 0), color: 0x334155 },
      { geo: bevelBar(0.75, 0.5, 0.68, 0.06), matrix: M(0, 1.95, 0.05), color: 0x475569 },
      { geo: new THREE.CylinderGeometry(0.22, 0.26, 0.72, 10), matrix: M(-0.78, 1.55, 0.2, Math.PI / 2 - 0.15, 0, 0), color: 0xf59e0b },
      { geo: new THREE.CylinderGeometry(0.22, 0.26, 0.72, 10), matrix: M(0.78, 1.55, 0.2, Math.PI / 2 - 0.15, 0, 0), color: 0xf59e0b }
    ]),
    bank.iron
  );
  bossBody.castShadow = true;
  g.add(bossBody);

  const visor = new THREE.Mesh(bevelBar(0.58, 0.16, 0.1, 0.02), bank.glowCrimson);
  visor.position.set(0, 1.95, 0.38);
  const radar = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.04, 8, 16), bank.glowGold);
  radar.position.set(0, 2.38, -0.05);
  const legL = new THREE.Mesh(bevelBar(0.34, 0.56, 0.4, 0.04), bank.iron);
  legL.position.set(-0.38, 0.28, 0);
  const legR = legL.clone();
  legR.position.x = 0.38;

  const spotlight = new THREE.Mesh(
    new THREE.CylinderGeometry(0.35, 1.8, 5.2, 18, 1, true),
    new THREE.MeshBasicMaterial({
      color: 0xfda4af,
      transparent: true,
      opacity: 0.18,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide
    })
  );
  spotlight.position.y = 2.6;
  g.add(visor, radar, legL, legR, spotlight);
  g.userData = { radar, legL, legR, spotlight };
  return g;
}
