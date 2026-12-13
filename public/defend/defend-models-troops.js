// Articulated Hierarchical Tabletop Miniature Rigs for DEFEND! allied forces.
// - Every unit stands directly on the terrain inside a crisp hollow ground halo circle line (green = ally, gold = champion).
// - Humanoids: root -> body -> pelvis -> spine -> neck -> head, shoulder -> elbow -> wrist, hip -> knee -> ankle,
//   plus cape and plume pivots for secondary spring motion.
// - Cavalry: sculpted multi-joint warhorse / camel / battle elephant rigs (neck, head, ears, segmented tail,
//   4 legs hip -> knee/hock -> fetlock/hoof) carrying a posting rider.
// - Siege: timber-and-iron engines with spoked wheels, torsion-rope coils, throwing arms and a siege engineer.
// - Beveled ExtrudeGeometry OSRS weapons (Dagger, Shortsword, Scimitar, Longsword, Mace, Warhammer, Battleaxe,
//   Halberd, Lance) swapped dynamically by OSRS metal tier and active weapon.
// Geometry is cached in a shared pool; materials come from the cached PBR atlas pool in defend-materials.js.
// Strictly ZERO Emojis and ZERO SVG.

import * as THREE from "three";
import { M, mergeParts, latheProfile, extrudeProfile, bevelBar, attachInkOutlineToGroup } from "./defend-models.js";
import { getChampionNameplateTexture } from "./defend-textures.js";
import {
  getCanopyMaterial,
  getEquineCoatMaterial,
  getGoldTrimMaterial,
  getGroundHaloMaterial,
  getHeraldicClothMaterial,
  getHoofMaterial,
  getLeatherMaterial,
  getManeMaterial,
  getMiniatureBaseMaterial,
  getOsrsMetalMaterial,
  getRopeMaterial,
  getShieldCrestMaterial,
  getSkinMaterial,
  getTimberMaterial,
  getWeaponTrailMaterial,
  metalHexForTier
} from "./defend-materials.js";

export const BASE_H = 0;
const PI = Math.PI;

/* ------------------------------------------------------------------------- */
/* Shared rig helpers (also used by defend-models-enemies.js)                 */
/* ------------------------------------------------------------------------- */

const GEO = new Map();
export function cg(key, fn) {
  if (!GEO.has(key)) {
    const g = fn();
    if (g && g.isBufferGeometry) g.userData.shared = true;
    else if (g) for (const v of Object.values(g)) if (v && v.isBufferGeometry) v.userData.shared = true;
    GEO.set(key, g);
  }
  return GEO.get(key);
}

export function joint(parent, x = 0, y = 0, z = 0) {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  parent.add(g);
  return g;
}

export function part(parent, geo, mat, main = false, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) {
  const m = new THREE.Mesh(geo, mat);
  m.position.set(x, y, z);
  m.rotation.set(rx, ry, rz);
  m.castShadow = main;
  m.receiveShadow = false;
  m.userData.noOutline = !main;
  parent.add(m);
  return m;
}

// Tapered limb hanging from a joint at y = 0 down to y = -len (profile ordered bottom -> top for outward normals).
export function limbGeo(r0, r1, len, seg = 8) {
  return latheProfile(
    [
      [0.0005, -len],
      [r1 * 0.7, -len * 0.99],
      [r1, -len * 0.88],
      [(r0 + r1) * 0.52, -len * 0.5],
      [r0, -len * 0.12],
      [r0 * 0.75, -len * 0.02],
      [0.0005, 0]
    ],
    seg
  );
}

// extrudeProfile() recenters geometry; restore the authored 2D coordinates.
export function extrudeAt(pts, depth = 0.04, bevel = 0.01, curveSegments = 6) {
  const g = extrudeProfile(pts, depth, bevel, curveSegments);
  let minx = Infinity;
  let maxx = -Infinity;
  let miny = Infinity;
  let maxy = -Infinity;
  for (const [x, y] of pts) {
    minx = Math.min(minx, x);
    maxx = Math.max(maxx, x);
    miny = Math.min(miny, y);
    maxy = Math.max(maxy, y);
  }
  g.translate((minx + maxx) / 2, (miny + maxy) / 2, 0);
  return g;
}

export function planarUV(geo, axis = "z", v0 = 0, v1 = 1) {
  geo.computeBoundingBox();
  const b = geo.boundingBox;
  const p = geo.attributes.position;
  const uv = new Float32Array(p.count * 2);
  const dx = Math.max(1e-6, b.max.x - b.min.x);
  const dy = Math.max(1e-6, b.max.y - b.min.y);
  const dz = Math.max(1e-6, b.max.z - b.min.z);
  for (let i = 0; i < p.count; i += 1) {
    const x = p.getX(i);
    const y = p.getY(i);
    const z = p.getZ(i);
    let u;
    let v;
    if (axis === "x") {
      u = (z - b.min.z) / dz;
      v = (y - b.min.y) / dy;
    } else if (axis === "y") {
      u = (x - b.min.x) / dx;
      v = (z - b.min.z) / dz;
    } else {
      u = (x - b.min.x) / dx;
      v = (y - b.min.y) / dy;
    }
    uv[i * 2] = u;
    uv[i * 2 + 1] = v0 + v * (v1 - v0);
  }
  geo.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
  return geo;
}

function curveZ(geo, k) {
  const p = geo.attributes.position;
  for (let i = 0; i < p.count; i += 1) p.setZ(i, p.getZ(i) - k * p.getX(i) * p.getX(i));
  geo.computeVertexNormals();
  return geo;
}

export function helixGeo(radius = 0.05, height = 0.22, turns = 6, tube = 0.016) {
  const pts = [];
  const n = Math.round(turns * 10);
  for (let i = 0; i <= n; i += 1) {
    const t = i / n;
    const a = t * turns * PI * 2;
    pts.push(new THREE.Vector3(Math.cos(a) * radius, (t - 0.5) * height, Math.sin(a) * radius));
  }
  return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), n, tube, 5, false);
}

export function tubeGeo(points, tube = 0.012, seg = 16, radial = 5) {
  return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points.map(([x, y, z]) => new THREE.Vector3(x, y, z))), seg, tube, radial, false);
}

const mp = (parts) => mergeParts(parts);

export function buildMiniatureBase(radius = 0.34, styleOrTeam = "ally") {
  const team = styleOrTeam === "enemy" || styleOrTeam === "scorched" ? "enemy" : styleOrTeam === "champion" ? "champion" : "ally";
  // Hollow ground halo circle line (zero solid pad, zero interior triangles).
  // RingGeometry maps UVs radially to outerR (UV radius 0.5); the crisp painted ring sits at 0.435 / 0.5 = 0.87 of outerR.
  const outerR = radius / 0.87;
  const innerR = outerR * 0.72;
  const geo = cg(`groundHalo:${radius.toFixed(3)}`, () => {
    const ring = new THREE.RingGeometry(innerR, outerR, 48, 1);
    ring.rotateX(-PI / 2);
    return ring;
  });
  const m = new THREE.Mesh(geo, getGroundHaloMaterial(team));
  m.position.y = 0.035;
  m.castShadow = false;
  m.receiveShadow = false;
  m.renderOrder = 2;
  m.userData.noOutline = true;
  m.userData.isBase = true;
  return m;
}

export function finalizeRig(root, rig, inkPush = 0.017) {
  // Performance: small parts never receive ink outlines (< 0.10) and only large silhouettes cast shadows (>= 0.13).
  root.traverse((o) => {
    if (!o.isMesh || !o.castShadow) return;
    if (!o.geometry.boundingSphere) o.geometry.computeBoundingSphere();
    const r = o.geometry.boundingSphere.radius * Math.max(o.scale.x, o.scale.y, o.scale.z);
    if (r < 0.1) {
      o.castShadow = false;
      o.userData.noOutline = true;
    } else if (r < 0.13) {
      o.userData.inkOnly = true;
    }
  });
  attachInkOutlineToGroup(root, inkPush);
  rig.flashMeshes = [];
  root.traverse((o) => {
    if (!o.isMesh || o.userData.isInkOutline) return;
    if (o.userData.inkOnly) o.castShadow = false;
    o.userData.unitShadow = o.castShadow;
    if (o.castShadow || o.userData.inkOnly) {
      o.userData.baseMat = o.material;
      rig.flashMeshes.push(o);
    } else {
      if (!o.geometry.boundingSphere) o.geometry.computeBoundingSphere();
      const glow = (o.material && o.material.emissiveIntensity) > 0.8;
      if (!glow && o.geometry.boundingSphere.radius < 0.05) o.userData.lodDetail = true;
    }
  });
  rig.root = root;
  root.userData = rig;
  return root;
}

/* ------------------------------------------------------------------------- */
/* Beveled OSRS weapon library                                                */
/* ------------------------------------------------------------------------- */

const HAFTED = new Set(["mace", "warhammer", "battleaxe", "polearm", "lance"]);

function weaponGeos(id) {
  return cg(`wpn4:${id}`, () => {
    const pommel = latheProfile([[0.0005, -0.03], [0.03, -0.022], [0.034, 0], [0.02, 0.02], [0.0005, 0.026]], 8);
    const grip = (len, r = 0.021) => latheProfile([[r * 0.95, -len], [r * 1.05, -len * 0.5], [r * 0.95, 0]], 8);
    const guard = (w, h = 0.03, d = 0.032) => extrudeAt([[-w, -h / 2], [w, -h / 2], [w * 1.1, h / 2], [-w * 1.1, h / 2]], d, 0.008);
    const haft = (y0, y1, r = 0.023) => latheProfile([[r * 0.9, y0], [r * 1.1, y0 + 0.08], [r, (y0 + y1) / 2], [r * 0.85, y1]], 8);
    const collar = (y, r = 0.03) => latheProfile([[r, y - 0.015], [r * 1.15, y], [r, y + 0.015]], 8);
    if (id === "dagger") {
      return {
        blade: mp([{ geo: extrudeAt([[0, 0.27], [0.03, 0.09], [0.024, 0.02], [-0.024, 0.02], [-0.03, 0.09]], 0.014, 0.004) }]),
        grip: grip(0.08),
        fit: mp([{ geo: guard(0.07), matrix: M(0, 0.01, 0) }, { geo: pommel, matrix: M(0, -0.1, 0) }]),
        length: 0.3
      };
    }
    if (id === "shortsword") {
      return {
        blade: mp([{ geo: extrudeAt([[0, 0.44], [0.032, 0.36], [0.03, 0.03], [-0.03, 0.03], [-0.032, 0.36]], 0.016, 0.005) }]),
        grip: grip(0.1),
        fit: mp([{ geo: guard(0.09), matrix: M(0, 0.012, 0) }, { geo: pommel, matrix: M(0, -0.125, 0) }]),
        length: 0.46
      };
    }
    if (id === "longsword") {
      return {
        blade: mp([
          { geo: extrudeAt([[0, 0.8], [0.042, 0.66], [0.037, 0.03], [-0.037, 0.03], [-0.042, 0.66]], 0.018, 0.006) },
          { geo: bevelBar(0.012, 0.5, 0.026, 0.004), matrix: M(0, 0.32, 0) }
        ]),
        grip: grip(0.17, 0.022),
        fit: mp([
          { geo: guard(0.15), matrix: M(0, 0.012, 0) },
          { geo: pommel, matrix: M(-0.17, 0.012, 0, 0, 0, 0, 0.6) },
          { geo: pommel, matrix: M(0.17, 0.012, 0, 0, 0, 0, 0.6) },
          { geo: pommel, matrix: M(0, -0.195, 0, 0, 0, 0, 1.2) }
        ]),
        length: 0.82
      };
    }
    if (id === "mace") {
      const flange = extrudeAt([[0, -0.07], [0.085, -0.04], [0.095, 0.02], [0.06, 0.07], [0, 0.08]], 0.016, 0.004);
      const parts = [{ geo: latheProfile([[0.0005, 0.38], [0.04, 0.39], [0.065, 0.46], [0.045, 0.54], [0.0005, 0.56]], 10) }];
      for (let k = 0; k < 6; k += 1) parts.push({ geo: flange, matrix: M(0, 0.47, 0, 0, (k * PI) / 3, 0) });
      return {
        blade: mp(parts),
        grip: haft(-0.12, 0.4),
        fit: mp([{ geo: pommel, matrix: M(0, -0.13, 0) }, { geo: collar(0.37) }]),
        length: 0.56
      };
    }
    if (id === "warhammer") {
      return {
        blade: mp([
          { geo: bevelBar(0.075, 0.075, 0.2, 0.014), matrix: M(0, 0.53, 0.03) },
          { geo: latheProfile([[0.03, 0], [0.0005, 0.13]], 6), matrix: M(0, 0.53, -0.07, -PI / 2, 0, 0) },
          { geo: latheProfile([[0.022, 0], [0.0005, 0.1]], 6), matrix: M(0, 0.57, 0) }
        ]),
        grip: haft(-0.14, 0.5),
        fit: mp([{ geo: pommel, matrix: M(0, -0.15, 0) }, { geo: collar(0.47) }]),
        length: 0.66
      };
    }
    if (id === "battleaxe") {
      const half = new THREE.Shape();
      half.moveTo(0, -0.11);
      half.quadraticCurveTo(0.22, -0.18, 0.25, 0);
      half.quadraticCurveTo(0.22, 0.18, 0, 0.11);
      half.closePath();
      const headR = new THREE.ExtrudeGeometry(half, { depth: 0.022, bevelEnabled: true, bevelThickness: 0.006, bevelSize: 0.006, bevelSegments: 2, curveSegments: 8 });
      headR.translate(0.02, 0.62, -0.011);
      const headL = headR.clone();
      headL.applyMatrix4(new THREE.Matrix4().makeScale(-1, 1, 1));
      const nonL = headL.index ? headL.toNonIndexed() : headL;
      // mirrored geometry flips winding: reverse triangle order so faces stay outward
      const pos = nonL.attributes.position;
      for (let i = 0; i < pos.count; i += 3) {
        const x = pos.getX(i + 1);
        const y = pos.getY(i + 1);
        const z = pos.getZ(i + 1);
        pos.setXYZ(i + 1, pos.getX(i + 2), pos.getY(i + 2), pos.getZ(i + 2));
        pos.setXYZ(i + 2, x, y, z);
      }
      nonL.deleteAttribute("normal");
      nonL.computeVertexNormals();
      return {
        blade: mp([{ geo: headR }, { geo: nonL }, { geo: latheProfile([[0.03, 0], [0.004, 0.16]], 6), matrix: M(0, 0.72, 0) }]),
        grip: haft(-0.14, 0.74),
        fit: mp([{ geo: pommel, matrix: M(0, -0.15, 0) }, { geo: collar(0.5) }, { geo: collar(0.74) }]),
        length: 0.88
      };
    }
    if (id === "polearm") {
      const tip = extrudeAt([[0, 0.26], [0.042, 0.06], [0.02, -0.05], [-0.02, -0.05], [-0.042, 0.06]], 0.016, 0.005);
      const axe = extrudeAt([[0, -0.06], [0.14, -0.1], [0.16, 0.03], [0.11, 0.1], [0, 0.06]], 0.016, 0.005);
      return {
        blade: mp([{ geo: tip, matrix: M(0, 1.2, 0) }, { geo: axe, matrix: M(0.03, 1.06, 0) }]),
        grip: haft(-0.22, 1.16, 0.021),
        fit: mp([{ geo: collar(1.12, 0.026) }, { geo: collar(-0.2, 0.026) }]),
        length: 1.48
      };
    }
    if (id === "lance") {
      return {
        blade: mp([
          { geo: latheProfile([[0.11, 0.02], [0.028, 0.15]], 10) },
          { geo: latheProfile([[0.02, 1.28], [0.032, 1.32], [0.0005, 1.5]], 8) }
        ]),
        grip: latheProfile([[0.02, -0.32], [0.032, -0.2], [0.03, 0.0], [0.024, 0.6], [0.014, 1.3]], 8),
        fit: mp([{ geo: collar(-0.05, 0.034) }, { geo: collar(-0.3, 0.024) }]),
        length: 1.5
      };
    }
    // Scimitar (default)
    const s = new THREE.Shape();
    s.moveTo(-0.025, 0);
    s.quadraticCurveTo(0.115, 0.22, 0.055, 0.52);
    s.lineTo(-0.025, 0.47);
    s.quadraticCurveTo(0.038, 0.23, -0.055, 0.02);
    s.closePath();
    const blade = new THREE.ExtrudeGeometry(s, { depth: 0.018, bevelEnabled: true, bevelThickness: 0.005, bevelSize: 0.005, bevelSegments: 2, curveSegments: 10 });
    blade.translate(0, 0.03, -0.009);
    return {
      blade: mp([{ geo: blade }]),
      grip: grip(0.1),
      fit: mp([{ geo: extrudeAt([[-0.09, -0.018], [0.09, -0.018], [0.11, 0.02], [-0.07, 0.02]], 0.034, 0.008), matrix: M(0, 0.012, 0) }, { geo: pommel, matrix: M(0, -0.125, 0) }]),
      length: 0.56
    };
  });
}

export function buildOsrsWeaponMesh(weaponId = "scimitar", metalTier = 1) {
  const id = weaponId || "scimitar";
  const geos = weaponGeos(id);
  const g = new THREE.Group();
  part(g, geos.blade, getOsrsMetalMaterial(metalTier), true);
  part(g, geos.grip, HAFTED.has(id) ? getTimberMaterial("dark", "grain") : getLeatherMaterial("dark"));
  part(g, geos.fit, Number(metalTier) >= 6 ? getGoldTrimMaterial() : getOsrsMetalMaterial("black"));
  g.userData.weaponId = id;
  g.userData.length = geos.length;
  return g;
}

function trailMesh(parent, length, hex, x) {
  const geo = cg(`trail:${length.toFixed(2)}`, () => {
    const r = new THREE.RingGeometry(0.16, 0.18 + length, 18, 1, PI / 2, 1.95);
    r.rotateY(PI / 2);
    return r;
  });
  const m = new THREE.Mesh(geo, getWeaponTrailMaterial(hex));
  m.position.set(x, 0.265, 0.02);
  m.visible = false;
  m.castShadow = false;
  m.userData.noOutline = true;
  m.renderOrder = 4;
  parent.add(m);
  return m;
}

/* ------------------------------------------------------------------------- */
/* Ranged weapons (recurve bow with flexing string, crossbow, javelin, sling,  */
/* flared handgonne) and back quiver                                          */
/* ------------------------------------------------------------------------- */

const BOW_TIP_Y = 0.3;
const BOW_TIP_Z = -0.03;
const BOW_REST_Z = -0.03;

function buildBow(metalTier) {
  const g = new THREE.Group();
  part(
    g,
    cg("bowLimb", () =>
      tubeGeo(
        [
          [0, -BOW_TIP_Y, BOW_TIP_Z],
          [0, -0.25, 0.03],
          [0, -0.12, 0.065],
          [0, 0, 0.07],
          [0, 0.12, 0.065],
          [0, 0.25, 0.03],
          [0, BOW_TIP_Y, BOW_TIP_Z]
        ],
        0.014,
        22,
        5
      )
    ),
    getTimberMaterial("dark", "grain"),
    true
  );
  part(g, cg("bowGrip", () => latheProfile([[0.019, -0.05], [0.023, 0], [0.019, 0.05]], 8)), getLeatherMaterial("brown"), false, 0, 0, 0.07);
  part(g, cg("bowNocks", () => mp([{ geo: latheProfile([[0.016, 0], [0.004, 0.03]], 6), matrix: M(0, BOW_TIP_Y - 0.01, BOW_TIP_Z) }, { geo: latheProfile([[0.016, 0], [0.004, 0.03]], 6), matrix: M(0, -BOW_TIP_Y + 0.01, BOW_TIP_Z, PI, 0, 0) }])), getOsrsMetalMaterial(metalTier));
  const strGeo = cg("bowStringUnit", () => latheProfile([[0.0035, 0], [0.0035, 1]], 4));
  const rope = getRopeMaterial();
  const upper = part(g, strGeo, rope);
  const lower = part(g, strGeo, rope);
  const nock = joint(g, 0, 0, BOW_REST_Z);
  const arrow = new THREE.Group();
  part(arrow, cg("arrowShaftZ", () => mp([{ geo: latheProfile([[0.006, 0], [0.006, 0.56]], 5), matrix: M(0, 0, 0, PI / 2, 0, 0) }, { geo: extrudeAt([[0, 0], [0.025, 0.02], [0.025, 0.08], [0, 0.07]], 0.003, 0.001), matrix: M(0, 0, 0.0, PI / 2, 0, 0) }])), getTimberMaterial("pale", "grain"));
  part(arrow, cg("arrowHeadZ", () => latheProfile([[0.018, 0], [0.0005, 0.07]], 6).rotateX(PI / 2).translate(0, 0, 0.56)), getOsrsMetalMaterial(metalTier));
  nock.add(arrow);
  arrow.visible = false;
  const bow = { group: g, upper, lower, nock, arrow, tipY: BOW_TIP_Y, tipZ: BOW_TIP_Z, restZ: BOW_REST_Z, draw: 0 };
  setBowString(bow, 0, 0);
  return bow;
}

export function setBowString(bow, draw, vib = 0) {
  const nz = bow.restZ - 0.24 * draw + vib;
  bow.nock.position.z = nz;
  const segs = [[bow.upper, bow.tipY], [bow.lower, -bow.tipY]];
  for (const [mesh, ty] of segs) {
    const dy = ty;
    const dz = bow.tipZ - nz;
    const len = Math.hypot(dy, dz);
    mesh.position.set(0, 0, nz);
    mesh.rotation.set(Math.atan2(dz, dy), 0, 0);
    mesh.scale.set(1, len, 1);
  }
}

function buildCrossbow(metalTier) {
  const outer = new THREE.Group();
  const g = joint(outer);
  g.rotation.x = PI / 2;
  part(g, cg("xbStock", () => mp([{ geo: bevelBar(0.05, 0.05, 0.52, 0.012), matrix: M(0, 0, 0.1) }, { geo: bevelBar(0.04, 0.09, 0.12, 0.01), matrix: M(0, -0.05, -0.12) }])), getTimberMaterial("oak", "grain"), true);
  part(g, cg("xbProd", () => tubeGeo([[-0.24, 0, 0.3], [-0.12, 0, 0.355], [0, 0, 0.37], [0.12, 0, 0.355], [0.24, 0, 0.3]], 0.016, 14, 5)), getOsrsMetalMaterial(metalTier), true);
  part(g, cg("xbString", () => tubeGeo([[-0.24, 0, 0.3], [0, 0, 0.12], [0.24, 0, 0.3]], 0.004, 8, 3)), getRopeMaterial());
  part(g, cg("xbBolt", () => latheProfile([[0.007, 0], [0.007, 0.26], [0.016, 0.27], [0.0005, 0.32]], 5).rotateX(PI / 2).translate(0, 0.03, 0.08)), getOsrsMetalMaterial("black"));
  return outer;
}

function buildHandgonne(metalTier) {
  const outer = new THREE.Group();
  const g = joint(outer);
  g.rotation.x = PI / 2;
  part(g, cg("hcBarrel", () => latheProfile([[0.045, -0.06], [0.04, 0.12], [0.036, 0.3], [0.058, 0.36], [0.05, 0.4]], 12).rotateX(PI / 2).translate(0, 0, 0.12)), getOsrsMetalMaterial(Number(metalTier) <= 2 ? "bronze" : metalTier), true);
  part(g, cg("hcTiller", () => bevelBar(0.05, 0.06, 0.5, 0.012).translate(0, -0.02, -0.12)), getTimberMaterial("dark", "grain"), true);
  return outer;
}

function buildJavelin(metalTier) {
  const g = new THREE.Group();
  part(g, cg("javShaftY", () => latheProfile([[0.012, -0.32], [0.014, 0.0], [0.011, 0.5]], 6)), getTimberMaterial("pale", "grain"), true);
  part(g, cg("javTipY", () => extrudeAt([[0, 0.66], [0.026, 0.54], [0.012, 0.49], [-0.012, 0.49], [-0.026, 0.54]], 0.01, 0.003)), getOsrsMetalMaterial(metalTier));
  return g;
}

function buildSling() {
  const g = new THREE.Group();
  part(g, cg("slingCord", () => mp([{ geo: tubeGeo([[0, 0, 0], [0.02, -0.12, 0.01], [0, -0.24, 0.02]], 0.005, 10, 3) }, { geo: latheProfile([[0.0005, -0.3], [0.035, -0.28], [0.03, -0.24], [0.0005, -0.23]], 8) }])), getLeatherMaterial("tan"));
  return g;
}

function buildQuiver(spine, clothHex) {
  const q = joint(spine, 0.06, 0.15, -0.135);
  q.rotation.set(0.15, 0, -0.35);
  part(q, cg("quiverBody", () => mp([{ geo: latheProfile([[0.0005, -0.17], [0.04, -0.165], [0.045, 0.1], [0.05, 0.12]], 10) }, { geo: latheProfile([[0.052, 0.1], [0.056, 0.12], [0.052, 0.14]], 10) }])), getLeatherMaterial("brown"), true);
  part(
    q,
    cg("quiverShafts", () => {
      const parts = [];
      for (let k = 0; k < 6; k += 1) {
        const a = (k / 6) * PI * 2;
        parts.push({ geo: latheProfile([[0.005, 0], [0.005, 0.24]], 4), matrix: M(Math.cos(a) * 0.022, -0.06 + (k % 3) * 0.015, Math.sin(a) * 0.022) });
      }
      return mp(parts);
    }),
    getTimberMaterial("pale", "grain")
  );
  part(
    q,
    cg("quiverFletch", () => {
      const vane = extrudeAt([[0, 0], [0.022, 0.015], [0.022, 0.07], [0, 0.06]], 0.003, 0.001);
      const parts = [];
      for (let k = 0; k < 6; k += 1) {
        const a = (k / 6) * PI * 2;
        for (let v = 0; v < 3; v += 1) parts.push({ geo: vane, matrix: M(Math.cos(a) * 0.022, 0.12 + (k % 3) * 0.015, Math.sin(a) * 0.022, 0, (v * 2 * PI) / 3 + a, 0) });
      }
      return mp(parts);
    }),
    getHeraldicClothMaterial(clothHex, { layout: "plain", trim: "silver" })
  );
  return q;
}

/* ------------------------------------------------------------------------- */
/* Shields                                                                    */
/* ------------------------------------------------------------------------- */

function shieldGeo(shape) {
  return cg(`shield4:${shape}`, () => {
    let g;
    if (shape === "round") {
      g = latheProfile([[0.0005, -0.014], [0.17, -0.014], [0.18, 0.0], [0.168, 0.012], [0.08, 0.026], [0.0005, 0.03]], 18);
      g.rotateX(PI / 2);
      planarUV(g, "z");
      return g;
    }
    const pts =
      shape === "heater"
        ? [[-0.15, 0.2], [0.15, 0.2], [0.15, 0.04], [0.12, -0.08], [0.06, -0.18], [0, -0.23], [-0.06, -0.18], [-0.12, -0.08], [-0.15, 0.04]]
        : [[-0.15, 0.2], [0.15, 0.2], [0.14, -0.04], [0, -0.24], [-0.14, -0.04]];
    g = extrudeAt(pts, 0.024, 0.01, 4);
    g = g.index ? g.toNonIndexed() : g;
    planarUV(g, "z");
    curveZ(g, 1.6);
    return g;
  });
}

function attachShield(wrist, metalTier, { shape = "kite", hex, emblem, emblemHex, side = 1 }) {
  const holder = joint(wrist, side * 0.04, 0.07, 0.03);
  holder.rotation.y = side * 0.55;
  part(holder, shieldGeo(shape), getShieldCrestMaterial(hex, { emblem, emblemHex, shape }), true);
  part(holder, cg("shieldBoss", () => latheProfile([[0.045, 0], [0.04, 0.02], [0.02, 0.04], [0.0005, 0.045]], 10).rotateX(PI / 2).translate(0, 0.02, 0.03)), getOsrsMetalMaterial(metalTier));
  return holder;
}

/* ------------------------------------------------------------------------- */
/* Articulated humanoid rig                                                   */
/* ------------------------------------------------------------------------- */

function helmGeo(style) {
  return cg(`helm4:${style}`, () => {
    if (style === "great" || style === "royal") {
      return mp([
        { geo: latheProfile([[0.0005, -0.088], [0.102, -0.088], [0.104, 0.05], [0.094, 0.09], [0.04, 0.105], [0.0005, 0.108]], 14) },
        { geo: bevelBar(0.018, 0.17, 0.03, 0.006), matrix: M(0, 0.0, 0.1) }
      ]);
    }
    if (style === "kettle") {
      return latheProfile([[0.0005, -0.006], [0.162, -0.006], [0.164, 0.008], [0.1, 0.02], [0.096, 0.07], [0.07, 0.1], [0.0005, 0.112]], 14);
    }
    if (style === "hood") {
      return mp([
        { geo: latheProfile([[0.06, -0.11], [0.112, -0.07], [0.114, 0.03], [0.098, 0.09], [0.05, 0.13], [0.0005, 0.155]], 12, 0.75, PI * 2 - 1.5), matrix: M(0, 0, -0.012, -0.12, 0, 0, 1, 1, 1.1) },
        { geo: latheProfile([[0.2, -0.17], [0.17, -0.12], [0.08, -0.09]], 12), matrix: M(0, 0, 0) }
      ]);
    }
    if (style === "eagle") {
      return mp([
        { geo: latheProfile([[0.095, -0.03], [0.1, 0.03], [0.085, 0.08], [0.0005, 0.11]], 12), matrix: M(0, 0.0, 0) },
        { geo: extrudeAt([[-0.04, 0], [0.04, 0], [0.02, 0.05], [0, 0.14], [-0.02, 0.05]], 0.05, 0.012), matrix: M(0, 0.06, 0.1, PI / 2 + 0.6, 0, 0) }
      ]);
    }
    if (style === "engineer") {
      return mp([
        { geo: latheProfile([[0.098, -0.02], [0.1, 0.03], [0.075, 0.09], [0.0005, 0.108]], 12) },
        { geo: latheProfile([[0.105, -0.025], [0.13, -0.02], [0.105, -0.01]], 12), matrix: M(0, 0, 0.02) }
      ]);
    }
    // Barbute with front T-opening
    return mp([
      { geo: latheProfile([[0.093, -0.078], [0.098, -0.02], [0.099, 0.04], [0.086, 0.086], [0.045, 0.11], [0.0005, 0.118]], 14, 0.42, PI * 2 - 0.84) },
      { geo: bevelBar(0.016, 0.12, 0.02, 0.005), matrix: M(0, -0.02, 0.092) }
    ]);
  });
}

const G = {
  skirt: () => cg("hSkirt", () => latheProfile([[0.126, -0.17], [0.123, -0.1], [0.113, -0.02], [0.106, 0.03]], 14)),
  belt: () =>
    cg("hBelt", () =>
      mp([
        { geo: latheProfile([[0.113, -0.005], [0.118, 0.008], [0.118, 0.034], [0.11, 0.045]], 14) },
        { geo: bevelBar(0.05, 0.042, 0.016, 0.006), matrix: M(0, 0.02, 0.117) },
        { geo: bevelBar(0.06, 0.07, 0.04, 0.012), matrix: M(-0.1, -0.02, 0.06, 0, 0.6, 0) }
      ])
    ),
  thigh: (armored) =>
    cg(`hThigh:${armored}`, () =>
      armored
        ? mp([{ geo: limbGeo(0.064, 0.05, 0.17) }, { geo: latheProfile([[0.04, 0], [0.036, 0.018], [0.02, 0.032], [0.0005, 0.036]], 8), matrix: M(0, -0.165, 0.034, PI / 2, 0, 0) }])
        : limbGeo(0.06, 0.047, 0.17)
    ),
  shin: (armored) =>
    cg(`hShin:${armored}`, () =>
      armored ? mp([{ geo: limbGeo(0.052, 0.04, 0.16) }, { geo: bevelBar(0.014, 0.12, 0.02, 0.005), matrix: M(0, -0.08, 0.045) }]) : limbGeo(0.048, 0.037, 0.16)
    ),
  boot: () =>
    cg("hBoot", () =>
      mp([
        { geo: latheProfile([[0.045, -0.03], [0.048, 0.0], [0.046, 0.02]], 8) },
        { geo: bevelBar(0.075, 0.045, 0.15, 0.016), matrix: M(0, -0.022, 0.035) },
        { geo: latheProfile([[0.0005, 0], [0.036, 0.004], [0.03, 0.03], [0.0005, 0.04]], 8), matrix: M(0, -0.022, 0.1, PI / 2, 0, 0, 1, 1, 0.8) }
      ])
    ),
  cuirass: () =>
    cg("hCuirass", () => {
      const pauldron = latheProfile([[0.08, 0], [0.078, 0.025], [0.055, 0.055], [0.0005, 0.066]], 10);
      return mp([
        { geo: latheProfile([[0.12, -0.01], [0.13, 0.02], [0.15, 0.08], [0.168, 0.15], [0.175, 0.22], [0.15, 0.285], [0.07, 0.32], [0.05, 0.325]], 16), matrix: M(0, 0, 0, 0, 0, 0, 1, 1, 0.8) },
        { geo: pauldron, matrix: M(0.19, 0.245, 0, 0, 0, -0.55) },
        { geo: pauldron, matrix: M(-0.19, 0.245, 0, 0, 0, 0.55) },
        { geo: pauldron, matrix: M(0.205, 0.212, 0, 0, 0, -0.85, 0.85) },
        { geo: pauldron, matrix: M(-0.205, 0.212, 0, 0, 0, 0.85, 0.85) },
        { geo: latheProfile([[0.075, 0.29], [0.08, 0.31], [0.055, 0.335]], 12) }
      ]);
    }),
  jerkin: () =>
    cg("hJerkin", () => {
      const pad = latheProfile([[0.065, 0], [0.06, 0.02], [0.03, 0.04], [0.0005, 0.045]], 8);
      return mp([
        { geo: latheProfile([[0.115, -0.01], [0.125, 0.03], [0.142, 0.1], [0.155, 0.2], [0.135, 0.28], [0.06, 0.315], [0.045, 0.32]], 14), matrix: M(0, 0, 0, 0, 0, 0, 1, 1, 0.8) },
        { geo: pad, matrix: M(0.175, 0.255, 0, 0, 0, -0.6) },
        { geo: pad, matrix: M(-0.175, 0.255, 0, 0, 0, 0.6) }
      ]);
    }),
  tabard: () =>
    cg("hTabard", () => {
      const g = extrudeAt([[-0.105, -0.21], [0.105, -0.21], [0.125, 0.16], [-0.125, 0.16]], 0.012, 0.004, 2);
      g.applyMatrix4(M(0, 0.0, 0.148, -0.05, 0, 0));
      return planarUV(g.index ? g.toNonIndexed() : g, "z");
    }),
  head: () =>
    cg("hHead", () =>
      mp([
        { geo: latheProfile([[0.0005, -0.07], [0.03, -0.068], [0.06, -0.05], [0.082, -0.01], [0.088, 0.035], [0.075, 0.08], [0.04, 0.1], [0.0005, 0.105]], 14) },
        { geo: latheProfile([[0.036, -0.12], [0.04, -0.06]], 10) },
        { geo: bevelBar(0.022, 0.035, 0.03, 0.008), matrix: M(0, 0.005, 0.085) }
      ])
    ),
  upperArm: () => cg("hUArm", () => mp([{ geo: limbGeo(0.047, 0.04, 0.15) }, { geo: latheProfile([[0.044, -0.155], [0.05, -0.145], [0.044, -0.13]], 10) }])),
  forearm: () =>
    cg("hFArm", () =>
      mp([
        { geo: limbGeo(0.04, 0.033, 0.12) },
        { geo: latheProfile([[0.035, -0.128], [0.047, -0.11], [0.043, -0.085]], 10) },
        { geo: latheProfile([[0.0005, -0.172], [0.03, -0.166], [0.037, -0.148], [0.031, -0.13], [0.0005, -0.126]], 8) }
      ])
    ),
  plume: () =>
    cg("hPlume", () => extrudeAt([[0, 0], [0.05, 0.1], [0.04, 0.2], [-0.06, 0.26], [-0.2, 0.2], [-0.12, 0.12], [-0.04, 0.04]], 0.03, 0.01, 4)),
  crown: () =>
    cg("hCrown", () => {
      const parts = [{ geo: new THREE.TorusGeometry(0.105, 0.018, 6, 18), matrix: M(0, 0.1, 0, PI / 2, 0, 0) }];
      for (let k = 0; k < 6; k += 1) {
        const a = (k / 6) * PI * 2;
        parts.push({ geo: latheProfile([[0.02, 0], [0.0005, 0.06]], 5), matrix: M(Math.sin(a) * 0.105, 0.11, Math.cos(a) * 0.105) });
      }
      return mp(parts);
    }),
  feathers: () =>
    cg("hFeathers", () => {
      const f = extrudeAt([[-0.025, 0], [0.025, 0], [0.04, 0.24], [0, 0.3], [-0.04, 0.24]], 0.02, 0.006, 3);
      return mp([
        { geo: f, matrix: M(0, 0.08, -0.06, -0.45, 0, 0) },
        { geo: f, matrix: M(0.07, 0.07, -0.05, -0.4, 0, -0.35, 0.9) },
        { geo: f, matrix: M(-0.07, 0.07, -0.05, -0.4, 0, 0.35, 0.9) }
      ]);
    }),
  capeSeg: (i) =>
    cg(`hCape:${i}`, () => {
      const w = 0.3 + i * 0.05;
      const g = extrudeAt([[-w / 2, -0.21], [w / 2, -0.21], [w / 2 - 0.02, 0], [-w / 2 + 0.02, 0]], 0.014, 0.004, 2);
      return planarUV(g.index ? g.toNonIndexed() : g, "z", i === 0 ? 0.5 : 0, i === 0 ? 1 : 0.5);
    }),
  scabbard: () =>
    cg("hScabbard", () => latheProfile([[0.0005, -0.36], [0.014, -0.35], [0.022, -0.3], [0.024, -0.02], [0.026, 0.0]], 8).applyMatrix4(M(0.125, -0.02, 0.03, 0.35, 0, 0.25)))
};

export function buildHumanoid(opts = {}) {
  const {
    metalTier = 1,
    armored = true,
    cloth = 0xb91c1c,
    emblem = "chevron",
    emblemHex = 0xfacc15,
    trim = "gold",
    helm = "barbute",
    plume = false,
    plumeHex = null,
    cape = false,
    capeHex = 0xfacc15,
    withBase = true,
    baseStyle = "grass",
    quiver = false,
    scabbard = false,
    apron = false
  } = opts;
  const metal = getOsrsMetalMaterial(metalTier);
  const leather = getLeatherMaterial("brown");
  const leatherDark = getLeatherMaterial("dark");
  const clothPlain = getHeraldicClothMaterial(cloth, { layout: "plain", trim });
  const clothCrest = getHeraldicClothMaterial(cloth, { layout: "crest", emblem, emblemHex, trim });
  const root = new THREE.Group();
  const rig = {
    kind: "humanoid",
    pelvisY: 0.4,
    spineY: 0.03,
    capeSegs: [],
    dropItems: [],
    style: "slash",
    hasShield: false,
    twoHanded: false,
    mounted: false,
    stride: 0.95,
    bow: null
  };
  if (withBase) {
    rig.base = buildMiniatureBase(0.34, "ally");
    root.add(rig.base);
  }
  const body = joint(root, 0, withBase ? BASE_H : 0, 0);
  rig.body = body;
  const pelvis = joint(body, 0, rig.pelvisY, 0);
  rig.pelvis = pelvis;
  part(pelvis, G.skirt(), apron ? getLeatherMaterial("apron") : clothPlain, true);
  part(pelvis, G.belt(), leather);
  if (scabbard) {
    part(pelvis, G.scabbard(), leatherDark);
    const hilt = new THREE.Group();
    const fit = weaponGeos("shortsword");
    part(hilt, fit.fit, getOsrsMetalMaterial("black"));
    part(hilt, fit.grip, leatherDark);
    hilt.position.set(0.125, 0.0, 0.03);
    hilt.rotation.set(0.35, 0, 0.25);
    hilt.scale.setScalar(0.85);
    pelvis.add(hilt);
  }

  const legMat = armored ? metal : leatherDark;
  for (const side of [1, -1]) {
    const hip = joint(pelvis, side * 0.085, -0.03, 0);
    part(hip, G.thigh(armored), legMat, true);
    const knee = joint(hip, 0, -0.17, 0);
    part(knee, G.shin(armored), legMat, true);
    const ankle = joint(knee, 0, -0.16, 0);
    part(ankle, G.boot(), leatherDark, true);
    if (side > 0) Object.assign(rig, { hipL: hip, kneeL: knee, ankleL: ankle });
    else Object.assign(rig, { hipR: hip, kneeR: knee, ankleR: ankle });
  }

  const spine = joint(pelvis, 0, rig.spineY, 0);
  rig.spine = spine;
  part(spine, armored ? G.cuirass() : G.jerkin(), armored ? metal : leather, true);
  part(spine, G.tabard(), apron ? getLeatherMaterial("apron") : clothCrest, true);
  if (quiver) rig.quiver = buildQuiver(spine, cloth);

  const neck = joint(spine, 0, 0.31, 0);
  const head = joint(neck, 0, 0.065, 0);
  rig.neck = neck;
  rig.head = head;
  part(head, G.head(), getSkinMaterial(), true);
  if (helm === "hood") part(head, helmGeo("hood"), clothPlain, true);
  else if (helm === "engineer") part(head, helmGeo("engineer"), leather, true);
  else if (helm === "eagle") {
    part(head, helmGeo("eagle"), getGoldTrimMaterial(), true);
    part(head, G.feathers(), getHeraldicClothMaterial(emblemHex, { layout: "plain", trim }), false);
  } else {
    part(head, helmGeo(helm), metal, true);
    if (helm === "great" || helm === "royal") part(head, cg("visorSlit", () => bevelBar(0.15, 0.014, 0.02, 0.004)), leatherDark, false, 0, 0.02, 0.1);
    if (helm === "royal") part(head, G.crown(), getGoldTrimMaterial(), false);
  }
  if (plume) {
    const pp = joint(head, 0, helm === "kettle" ? 0.105 : 0.11, -0.01);
    pp.rotation.y = PI / 2;
    part(pp, G.plume(), getHeraldicClothMaterial(plumeHex ?? cloth, { layout: "plain", trim }), false);
    rig.plume = pp;
  }

  const armMat = armored ? metal : clothPlain;
  const foreMat = armored ? metal : leather;
  for (const side of [1, -1]) {
    const sh = joint(spine, side * 0.185, 0.265, 0);
    part(sh, G.upperArm(), armMat, true);
    const el = joint(sh, 0, -0.15, 0);
    part(el, G.forearm(), foreMat, true);
    const wr = joint(el, 0, -0.148, 0);
    if (side > 0) Object.assign(rig, { shL: sh, elL: el, wrL: wr });
    else Object.assign(rig, { shR: sh, elR: el, wrR: wr });
  }

  if (cape) {
    const capeMat = getHeraldicClothMaterial(capeHex, { layout: "plain", trim: "gold" });
    const cp = joint(spine, 0, 0.29, -0.118);
    let parent = cp;
    for (let i = 0; i < 2; i += 1) {
      const seg = joint(parent, 0, i === 0 ? 0 : -0.205, 0);
      part(seg, G.capeSeg(i), capeMat, true);
      rig.capeSegs.push(seg);
      parent = seg;
    }
  }
  rig.root = root;
  return rig;
}

function poseRider(rig) {
  rig.mounted = true;
  rig.hipL.rotation.set(-1.25, 0, 0.48);
  rig.hipR.rotation.set(-1.25, 0, -0.48);
  rig.kneeL.rotation.x = 1.35;
  rig.kneeR.rotation.x = 1.35;
  rig.ankleL.rotation.x = -0.25;
  rig.ankleR.rotation.x = -0.25;
}

function equipMelee(rig, weaponId, tier, { shield = null, trailHex }) {
  const w = buildOsrsWeaponMesh(weaponId, tier);
  rig.wrR.add(w);
  rig.weapon = w;
  rig.dropItems.push(w);
  rig.weaponId = weaponId;
  rig.twoHanded = ["longsword", "battleaxe", "polearm"].includes(weaponId);
  rig.style = weaponId === "polearm" || weaponId === "dagger" ? "thrust" : weaponId === "lance" ? "lance" : "slash";
  if (weaponId === "lance") w.rotation.x = PI;
  if (shield && !rig.twoHanded) {
    rig.shield = attachShield(rig.wrL, tier, shield);
    rig.hasShield = true;
    rig.dropItems.push(rig.shield);
  }
  rig.trail = trailMesh(rig.spine, Math.min(1.2, (w.userData.length || 0.5) * 0.9 + 0.15), trailHex, -0.185);
  return w;
}

function equipRanged(rig, kind, tier, { shield = null } = {}) {
  rig.style = kind;
  if (kind === "bow") {
    rig.bow = buildBow(tier);
    rig.wrL.add(rig.bow.group);
    rig.dropItems.push(rig.bow.group);
  } else if (kind === "crossbow" || kind === "gun") {
    const w = kind === "crossbow" ? buildCrossbow(tier) : buildHandgonne(tier);
    rig.wrR.add(w);
    rig.weapon = w;
    rig.dropItems.push(w);
    rig.twoHanded = true;
  } else if (kind === "javelin") {
    const w = buildJavelin(tier);
    rig.wrR.add(w);
    rig.weapon = w;
    rig.dropItems.push(w);
  } else if (kind === "sling") {
    const w = buildSling();
    rig.wrR.add(w);
    rig.weapon = w;
    rig.dropItems.push(w);
  }
  if (shield) {
    rig.shield = attachShield(rig.wrL, tier, shield);
    rig.hasShield = true;
    rig.dropItems.push(rig.shield);
  }
}

/* ------------------------------------------------------------------------- */
/* Sculpted multi-joint quadrupeds (warhorse, camel, battle elephant)          */
/* ------------------------------------------------------------------------- */

const QUAD = {
  horse: { chassisY: 0.56, legF: [0.25, 0.2, 0.09], legH: [0.26, 0.21, 0.09], rF: [0.066, 0.043, 0.032], rH: [0.088, 0.05, 0.032], hoofR: 0.045, legX: 0.105, legZF: 0.33, legZH: -0.36, body: [0.82, 1, 1], neckRX: 0.6, headRX: -1.53, stride: 1.9, gallop: 2.6, riderY: 0.37, baseR: 0.62 },
  camel: { chassisY: 0.74, legF: [0.33, 0.3, 0.1], legH: [0.34, 0.3, 0.1], rF: [0.06, 0.04, 0.03], rH: [0.075, 0.045, 0.03], hoofR: 0.06, legX: 0.11, legZF: 0.34, legZH: -0.36, body: [0.8, 0.95, 1.02], neckRX: 1.05, headRX: -2.25, stride: 2.1, gallop: 3.0, riderY: 0.58, baseR: 0.64, hump: true },
  elephant: { chassisY: 0.66, legF: [0.3, 0.26, 0.08], legH: [0.3, 0.26, 0.08], rF: [0.13, 0.11, 0.1], rH: [0.14, 0.11, 0.1], hoofR: 0.12, legX: 0.2, legZF: 0.42, legZH: -0.42, body: [1.45, 1.55, 1.25], stride: 1.5, gallop: 9, riderY: 0.86, baseR: 0.88, elephant: true }
};

function quadBodyGeo(kind) {
  const q = QUAD[kind];
  return cg(`qBody4:${kind}`, () => {
    const prof = [[0.0005, -0.52], [0.12, -0.5], [0.2, -0.42], [0.235, -0.3], [0.215, -0.1], [0.22, 0.1], [0.24, 0.28], [0.2, 0.42], [0.1, 0.5], [0.0005, 0.52]];
    const [sx, sy, sz] = q.body;
    const parts = [{ geo: latheProfile(prof, 18), matrix: M(0, 0.14 * sy, 0, PI / 2, 0, 0, sx, sz, sy) }];
    const blob = new THREE.SphereGeometry(0.15, 12, 10);
    parts.push({ geo: blob, matrix: M(0.09 * sx, 0.16 * sy, -0.32 * sz, 0, 0, 0, 0.7 * sx, 1.05 * sy, 1.0 * sz) });
    parts.push({ geo: blob, matrix: M(-0.09 * sx, 0.16 * sy, -0.32 * sz, 0, 0, 0, 0.7 * sx, 1.05 * sy, 1.0 * sz) });
    parts.push({ geo: blob, matrix: M(0.1 * sx, 0.12 * sy, 0.3 * sz, 0, 0, 0, 0.6 * sx, 0.95 * sy, 0.8 * sz) });
    parts.push({ geo: blob, matrix: M(-0.1 * sx, 0.12 * sy, 0.3 * sz, 0, 0, 0, 0.6 * sx, 0.95 * sy, 0.8 * sz) });
    if (q.hump) parts.push({ geo: new THREE.SphereGeometry(0.17, 12, 10), matrix: M(0, 0.39, -0.05, 0, 0, 0, 0.85, 0.9, 1.15) });
    return mp(parts);
  });
}

function bodySection(kind, y0, y1, scale, phiStart, phiLength, seg = 14) {
  const q = QUAD[kind];
  const prof = [[0.2, -0.42], [0.235, -0.3], [0.215, -0.1], [0.22, 0.1], [0.24, 0.28], [0.2, 0.42]].filter(([, y]) => y >= y0 - 1e-6 && y <= y1 + 1e-6);
  const g = latheProfile(prof.map(([r, y]) => [r * scale, y]), seg, phiStart, phiLength);
  const [sx, sy, sz] = q.body;
  g.applyMatrix4(M(0, 0.14 * sy, 0, PI / 2, 0, 0, sx * 1.02, sz, sy));
  return g;
}

function buildQuadruped(parent, kind, opts) {
  const q = QUAD[kind];
  const { coat = "bay", metalTier = 1, barding = false, caparison = true, clothHex = 0x1d4ed8, emblem = "cross", emblemHex = 0xfacc15, trim = "gold" } = opts;
  const coatMat = getEquineCoatMaterial(coat);
  const maneMat = getManeMaterial(coat === "chestnut" ? 0xd8b46a : coat === "royal_white" ? 0xf1e7c8 : coat === "camel" ? 0x8c6a3e : 0x1c1410);
  const metal = getOsrsMetalMaterial(metalTier);
  const leather = getLeatherMaterial("dark");
  const out = { kind, legs: [], tailSegs: [], ears: [], trunk: [], q };
  const chassis = joint(parent, 0, q.chassisY, 0);
  out.chassis = chassis;
  out.chassisY = q.chassisY;
  part(chassis, quadBodyGeo(kind), coatMat, true);
  if (caparison && !q.elephant) {
    part(chassis, cg(`caparison:${kind}`, () => {
      const g = bodySection(kind, -0.42, 0.28, 1.06, 0.35, PI * 2 - 0.7, 16);
      g.applyMatrix4(new THREE.Matrix4().makeTranslation(0, -0.02, 0));
      return g;
    }), getHeraldicClothMaterial(clothHex, { layout: "caparison", emblem, emblemHex, trim }), true);
  }
  if (barding && !q.elephant) {
    part(chassis, cg(`barding:${kind}`, () => mp([{ geo: bodySection(kind, 0.1, 0.42, 1.1, 0.9, PI * 2 - 1.8) }, { geo: bodySection(kind, -0.42, -0.1, 1.09, 1.3, PI * 2 - 2.6) }])), metal, true);
  }
  if (!q.elephant) {
    part(
      chassis,
      cg(`saddle:${kind}`, () =>
        mp([
          { geo: latheProfile([[0.25, -0.15], [0.26, 0], [0.25, 0.15]], 10, PI - 0.85, 1.7), matrix: M(0, q.hump ? 0.31 : 0.14 * QUAD[kind].body[1], 0, PI / 2, 0, 0) },
          { geo: latheProfile([[0.05, 0], [0.04, 0.06], [0.0005, 0.08]], 8), matrix: M(0, q.riderY - 0.02, 0.15) },
          { geo: extrudeAt([[-0.11, 0], [0.11, 0], [0.09, 0.07], [-0.09, 0.07]], 0.03, 0.01), matrix: M(0, q.riderY - 0.04, -0.15) },
          { geo: bevelBar(0.02, 0.26, 0.04, 0.005), matrix: M(0.235, q.riderY - 0.18, 0.0) },
          { geo: bevelBar(0.02, 0.26, 0.04, 0.005), matrix: M(-0.235, q.riderY - 0.18, 0.0) }
        ])
      ),
      getLeatherMaterial("brown"),
      true
    );
  } else {
    // Timber howdah with heraldic canopy
    part(chassis, cg("howdah", () => mp([{ geo: bevelBar(0.62, 0.08, 0.7, 0.02), matrix: M(0, 0.72, -0.05) }, { geo: bevelBar(0.62, 0.22, 0.05, 0.015), matrix: M(0, 0.84, 0.28) }, { geo: bevelBar(0.62, 0.22, 0.05, 0.015), matrix: M(0, 0.84, -0.38) }, { geo: bevelBar(0.05, 0.22, 0.7, 0.015), matrix: M(0.3, 0.84, -0.05) }, { geo: bevelBar(0.05, 0.22, 0.7, 0.015), matrix: M(-0.3, 0.84, -0.05) }])), getTimberMaterial("oak", "plank"), true);
    part(chassis, cg("howdahCloth", () => planarUV(bodySection("elephant", -0.3, 0.28, 1.04, 1.0, PI * 2 - 2.0, 14), "x")), getHeraldicClothMaterial(clothHex, { layout: "crest", emblem, emblemHex, trim }), true);
  }

  // Neck, head, ears, bridle (or elephant head, ears and trunk)
  if (!q.elephant) {
    const neck = joint(chassis, 0, 0.27 * q.body[1], 0.36 * q.body[2]);
    neck.rotation.x = q.neckRX;
    out.neck = neck;
    out.neckRX = q.neckRX;
    const nl = kind === "camel" ? 0.52 : 0.42;
    part(neck, cg(`neck:${kind}`, () => latheProfile([[0.0005, -0.03], [0.12, -0.02], [0.115, nl * 0.28], [0.09, nl * 0.7], [0.075, nl * 0.95], [0.0005, nl]], 12).applyMatrix4(M(0, 0, 0, 0, 0, 0, 0.9, 1, 1.2))), coatMat, true);
    part(neck, cg(`mane:${kind}`, () => {
      const parts = [{ geo: bevelBar(0.035, nl * 0.9, 0.05, 0.012), matrix: M(0, nl * 0.48, -0.1) }];
      for (let k = 0; k < 5; k += 1) parts.push({ geo: new THREE.SphereGeometry(0.03, 8, 6), matrix: M(0, 0.06 + k * nl * 0.18, -0.115) });
      return mp(parts);
    }), maneMat, false);
    if (barding) part(neck, cg(`crinet:${kind}`, () => latheProfile([[0.125, 0.0], [0.12, nl * 0.28], [0.098, nl * 0.7]], 10, PI / 2, PI).applyMatrix4(M(0, 0, 0, 0, 0, 0, 0.95, 1, 1.25))), metal, false);
    const head = joint(neck, 0, nl - 0.03, 0);
    head.rotation.x = q.headRX;
    out.head = head;
    out.headRX = q.headRX;
    part(head, cg(`head:${kind}`, () => mp([{ geo: latheProfile([[0.0005, -0.3], [0.055, -0.295], [0.07, -0.25], [0.075, -0.12], [0.09, -0.03], [0.08, 0.03], [0.0005, 0.055]], 12), matrix: M(0, 0, 0, 0, 0, 0, 0.72, kind === "camel" ? 1.1 : 1, 1) }, { geo: new THREE.SphereGeometry(0.085, 10, 8), matrix: M(0, -0.04, -0.015, 0, 0, 0, 0.7, 1, 0.9) }])), coatMat, true);
    part(head, cg("bridle", () => mp([{ geo: new THREE.TorusGeometry(0.066, 0.007, 4, 14), matrix: M(0, -0.2, 0, PI / 2, 0, 0, 0.75, 1, 1) }, { geo: new THREE.TorusGeometry(0.085, 0.007, 4, 14), matrix: M(0, -0.01, 0, PI / 2, 0, 0, 0.75, 1, 1) }, { geo: new THREE.SphereGeometry(0.014, 6, 5), matrix: M(0.056, -0.06, 0.03) }, { geo: new THREE.SphereGeometry(0.014, 6, 5), matrix: M(-0.056, -0.06, 0.03) }])), leather, false);
    if (barding) part(head, cg("chanfron", () => extrudeAt([[-0.045, -0.25], [0.045, -0.25], [0.06, -0.02], [0.04, 0.03], [-0.04, 0.03], [-0.06, -0.02]], 0.012, 0.004).translate(0, 0, 0.06)), metal, false);
    for (const side of [1, -1]) {
      const ear = joint(head, side * 0.035, 0.035, 0.035);
      ear.rotation.x = 0.93;
      ear.rotation.z = -side * 0.15;
      part(ear, cg("ear", () => latheProfile([[0.0005, 0], [0.022, 0.005], [0.02, 0.04], [0.0005, 0.085]], 6).applyMatrix4(M(0, 0, 0, 0, 0, 0, 1, 1, 0.6))), coatMat, false);
      out.ears.push(ear);
    }
  } else {
    const head = joint(chassis, 0, 0.42, 0.72);
    out.head = head;
    out.headRX = 0;
    out.neck = head;
    out.neckRX = 0;
    part(head, cg("eleHead", () => mp([{ geo: new THREE.SphereGeometry(0.28, 14, 12), matrix: M(0, 0, 0, 0, 0, 0, 0.9, 1, 0.95) }, { geo: new THREE.SphereGeometry(0.03, 6, 5), matrix: M(0.17, 0.04, 0.19) }, { geo: new THREE.SphereGeometry(0.03, 6, 5), matrix: M(-0.17, 0.04, 0.19) }])), coatMat, true);
    part(head, cg("eleTusks", () => {
      const tusk = tubeGeo([[0, 0, 0], [0, -0.1, 0.08], [0, -0.14, 0.22], [0, -0.06, 0.34]], 0.022, 10, 6);
      return mp([{ geo: tusk, matrix: M(0.12, -0.12, 0.15) }, { geo: tusk, matrix: M(-0.12, -0.12, 0.15) }]);
    }), getLeatherMaterial("ivory"), false);
    part(head, cg("eleChanfron", () => extrudeAt([[-0.12, -0.15], [0.12, -0.15], [0.15, 0.12], [-0.15, 0.12]], 0.02, 0.008).translate(0, 0.06, 0.26)), metal, false);
    for (const side of [1, -1]) {
      const ear = joint(head, side * 0.22, 0.05, -0.02);
      ear.rotation.y = side * 0.35;
      part(ear, cg("eleEar", () => extrudeAt([[0, 0.12], [0.24, 0.16], [0.3, -0.05], [0.18, -0.26], [0.03, -0.16]], 0.025, 0.01)), coatMat, true, 0, 0, 0, 0, side > 0 ? 0 : PI, 0);
      out.ears.push(ear);
    }
    let tp = joint(head, 0, -0.12, 0.24);
    tp.rotation.x = 0.35;
    for (let i = 0; i < 3; i += 1) {
      const len = 0.2 - i * 0.02;
      part(tp, cg(`trunk:${i}`, () => limbGeo(0.075 - i * 0.018, 0.06 - i * 0.018, len, 10)), coatMat, true);
      out.trunk.push(tp);
      tp = joint(tp, 0, -len + 0.01, 0);
      tp.rotation.x = 0.25;
    }
  }

  // Segmented flowing tail
  let tParent = joint(chassis, 0, (q.elephant ? 0.3 : 0.28) * q.body[1], -0.51 * q.body[2]);
  for (let i = 0; i < 3; i += 1) {
    const L = q.elephant ? 0.12 : 0.16 + i * 0.01;
    const seg = i === 0 ? tParent : joint(tParent, 0, -(q.elephant ? 0.11 : 0.15 + (i - 1) * 0.01), 0);
    seg.rotation.x = i === 0 ? 0.55 : 0.15;
    const w = q.elephant ? 0.02 : 0.045 + i * 0.012;
    part(seg, cg(`tail:${kind}:${i}`, () => latheProfile([[0.0005, -L], [w, -L * 0.9], [w * 0.9, -L * 0.4], [w * 0.65, 0], [0.0005, 0.002]], 8)), q.elephant ? coatMat : maneMat, i === 2);
    out.tailSegs.push(seg);
    tParent = seg;
  }

  // 4 multi-jointed legs: hip -> knee/hock -> fetlock -> hoof   (order FL, FR, HL, HR)
  const hoofMat = getHoofMaterial();
  for (const [lx, lz, front] of [[q.legX, q.legZF, true], [-q.legX, q.legZF, true], [q.legX, q.legZH, false], [-q.legX, q.legZH, false]]) {
    const L = front ? q.legF : q.legH;
    const r = front ? q.rF : q.rH;
    const hip = joint(chassis, lx, -0.02, lz);
    part(hip, cg(`qUp:${kind}:${front}`, () => limbGeo(r[0], r[1], L[0], 9)), coatMat, true);
    const knee = joint(hip, 0, -L[0], 0);
    part(knee, cg(`qLow:${kind}:${front}`, () => limbGeo(r[1] * 0.9, r[2], L[1], 8)), coatMat, true);
    const fetlock = joint(knee, 0, -L[1], 0);
    part(fetlock, cg(`qHoof:${kind}`, () => latheProfile([[0.0005, -L[2]], [q.hoofR, -L[2]], [q.hoofR * 0.92, -L[2] * 0.5], [q.hoofR * 0.72, 0], [0.0005, 0.002]], 10)), hoofMat, false);
    out.legs.push({ hip, knee, fetlock, front, side: Math.sign(lx) });
  }

  const riderPivot = joint(chassis, 0, q.riderY, q.elephant ? -0.05 : -0.02);
  out.riderPivot = riderPivot;
  out.riderY = q.riderY;
  return out;
}

/* ------------------------------------------------------------------------- */
/* Troop factory                                                              */
/* ------------------------------------------------------------------------- */

const CATEGORY_CLOTH = { infantry: 0xb91c1c, cavalry: 0x1d4ed8, archers: 0x15803d, siege: 0x92400e };
const CATEGORY_EMBLEM = { infantry: "chevron", cavalry: "cross", archers: "bend", siege: "tower" };
const HORSE_COATS = ["bay", "chestnut", "steel_grey", "black"];

function heraldry(stats, opts) {
  const age = stats.ageIndex || 0;
  return {
    cloth: CATEGORY_CLOTH[stats.category] || 0xb91c1c,
    emblem: CATEGORY_EMBLEM[stats.category] || "chevron",
    emblemHex: new THREE.Color(opts.bannerColor || "#facc15").getHex(),
    trim: age >= 2 ? "gold" : "silver"
  };
}

export function buildTroopMesh(stats, bank, opts = {}) {
  void bank;
  if (stats.isChampion || stats.role === "champion") return buildChampionMesh(stats, opts.championLabel || "CHAMPION", opts.bannerColor || "#facc15");
  if (stats.role === "siege") return buildSiegeRig(stats, opts);
  if (stats.mount) {
    const cav = buildCavalryRig(stats, opts, false);
    return finalizeRig(cav.root, cav, 0.017);
  }

  const tier = stats.metalTier || 1;
  const age = stats.ageIndex || 0;
  const line = stats.lineId;
  const H = heraldry(stats, opts);
  const ranged = Boolean(stats.projectile);
  const kind = line === "skirmisher" ? "javelin" : line === "hand_cannoneer" ? "gun" : line === "slinger" ? "sling" : line === "archer" && age >= 1 ? "crossbow" : "bow";
  const armored = !ranged ? line !== "eagle" : line === "hand_cannoneer" || (kind === "crossbow" && age >= 2);
  const helm = line === "eagle" ? "eagle" : ranged ? (kind === "gun" || kind === "crossbow" ? "kettle" : "hood") : ["kettle", "barbute", "great"][age];
  const rig = buildHumanoid({
    metalTier: tier,
    armored,
    ...H,
    helm,
    plume: !ranged && age >= 1 && line !== "eagle",
    cape: !ranged && age >= 2 && line === "swordsman",
    capeHex: H.cloth,
    baseStyle: "grass",
    quiver: kind === "bow" || kind === "crossbow",
    scabbard: ranged && kind !== "gun"
  });
  if (ranged) {
    equipRanged(rig, kind, tier, { shield: kind === "javelin" ? { shape: "round", hex: H.cloth, emblem: H.emblem, emblemHex: H.emblemHex, side: 1 } : null });
  } else {
    const weaponId = stats.weaponForm === "polearm" ? "polearm" : stats.weaponId === "mace" && age >= 1 ? "warhammer" : stats.weaponId || "scimitar";
    const shape = line === "eagle" ? "round" : age >= 2 ? "heater" : "kite";
    equipMelee(rig, weaponId, tier, { shield: { shape, hex: H.cloth, emblem: H.emblem, emblemHex: H.emblemHex, side: 1 }, trailHex: metalHexForTier(tier) });
  }
  const scale = 1.15;
  rig.root.scale.setScalar(scale);
  rig.stride = 0.95 * scale;
  rig.attackPost = ranged ? 0.55 : 0.5;
  return finalizeRig(rig.root, rig, 0.017);
}

function buildCavalryRig(stats, opts, royal) {
  const tier = stats.metalTier || 1;
  const age = stats.ageIndex || 0;
  const line = stats.lineId;
  const mount = royal ? "horse" : stats.mount || "horse";
  const H = royal
    ? { cloth: new THREE.Color(opts.bannerColor || "#facc15").getHex(), emblem: "crown", emblemHex: 0xfacc15, trim: "gold" }
    : heraldry(stats, opts);
  const seed = Math.abs(Math.round(Number(opts.seed) || 0));
  const coat = royal ? "royal_white" : mount === "camel" ? "camel" : mount === "elephant" ? "elephant" : HORSE_COATS[seed % HORSE_COATS.length];
  const root = new THREE.Group();
  const q = QUAD[mount];
  const base = buildMiniatureBase(q.baseR, "ally");
  root.add(base);
  const body = joint(root, 0, BASE_H, 0);
  const horse = buildQuadruped(body, mount, {
    coat,
    metalTier: tier,
    barding: royal || line === "knight" || (line === "camel" && age >= 1),
    caparison: true,
    clothHex: H.cloth,
    emblem: H.emblem,
    emblemHex: H.emblemHex,
    trim: H.trim
  });
  const isArcher = line === "cav_archer";
  const rider = buildHumanoid({
    metalTier: tier,
    armored: royal || line === "knight" || (line !== "cav_archer" && age >= 1) || line === "elephant",
    ...H,
    helm: royal ? "royal" : line === "knight" ? (age >= 1 ? "great" : "barbute") : isArcher ? "hood" : "kettle",
    plume: royal || (line === "knight" && age >= 1),
    plumeHex: royal ? 0xfacc15 : null,
    cape: royal,
    capeHex: 0xfacc15,
    withBase: false,
    quiver: isArcher
  });
  horse.riderPivot.add(rider.root);
  rider.root.position.y = -0.37;
  rider.root.scale.setScalar(mount === "elephant" ? 0.86 : 0.95);
  poseRider(rider);
  const shield = { shape: royal ? "heater" : line === "knight" ? "kite" : "round", hex: H.cloth, emblem: H.emblem, emblemHex: H.emblemHex, side: 1 };
  if (isArcher) equipRanged(rider, "bow", tier);
  else if (line === "knight") equipMelee(rider, "lance", tier, { shield, trailHex: metalHexForTier(tier) });
  else if (line === "elephant") equipMelee(rider, "polearm", tier, { trailHex: metalHexForTier(tier) });
  else equipMelee(rider, stats.weaponId || "scimitar", tier, { shield, trailHex: royal ? 0xfacc15 : metalHexForTier(tier) });
  const rig = {
    kind: "cavalry",
    body,
    base,
    horse,
    rider,
    style: line === "elephant" ? "trample" : rider.style,
    stride: q.stride,
    gallopSpeed: q.gallop,
    dropItems: rider.dropItems,
    attackPost: 0.6
  };
  const scale = royal ? 1.38 : mount === "elephant" ? 1.06 : 1.12;
  root.scale.setScalar(scale);
  rig.stride = q.stride * scale;
  rig.scale = scale;
  rig.root = root;
  return rig;
}

export function buildChampionMesh(stats, championLabel = "CHAMPION", bannerColor = "#facc15") {
  const rig = buildCavalryRig({ ...stats, lineId: "royal_champion", mount: "horse", ageIndex: 2 }, { bannerColor }, true);
  const root = rig.root;
  const aura = new THREE.Mesh(
    cg("champAura4", () => new THREE.RingGeometry(0.72, 0.76, 48)),
    getCachedAuraMaterial()
  );
  aura.rotation.x = -PI / 2;
  aura.position.y = 0.038;
  aura.castShadow = false;
  aura.userData.noOutline = true;
  root.add(aura);
  rig.auraRing = aura;
  const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: getChampionNameplateTexture(championLabel, bannerColor), transparent: true, depthTest: false }));
  sprite.scale.set(2.85, 0.57, 1);
  sprite.position.set(0, 2.35, 0);
  sprite.renderOrder = 25;
  root.add(sprite);
  rig.nameplate = sprite;
  rig.nameplateLabel = championLabel;
  rig.isChampion = true;
  rig.role = "champion";
  return finalizeRig(root, rig, 0.015);
}

let _auraMat = null;
function getCachedAuraMaterial() {
  if (!_auraMat) _auraMat = new THREE.MeshBasicMaterial({ color: 0xfacc15, transparent: true, opacity: 0.55, side: THREE.DoubleSide, depthWrite: false });
  return _auraMat;
}

/* ------------------------------------------------------------------------- */
/* Siege engines (spoked wheels, torsion coils, throwing arms) + engineer      */
/* ------------------------------------------------------------------------- */

export function buildWheel(r, metalId = "black") {
  const g = new THREE.Group();
  part(
    g,
    cg(`wheel4:${r}`, () => {
      const parts = [
        { geo: new THREE.TorusGeometry(r, 0.032, 6, 20), matrix: M(0, 0, 0, 0, PI / 2, 0) },
        { geo: latheProfile([[0.055, -0.075], [0.07, -0.03], [0.07, 0.03], [0.055, 0.075]], 10), matrix: M(0, 0, 0, 0, 0, -PI / 2) }
      ];
      for (let k = 0; k < 8; k += 1) {
        const a = (k / 8) * PI * 2;
        parts.push({ geo: bevelBar(0.03, r * 0.92, 0.03, 0.006), matrix: M(0, Math.cos(a) * r * 0.48, Math.sin(a) * r * 0.48, a, 0, 0) });
      }
      return mp(parts);
    }),
    getTimberMaterial("oak", "grain"),
    true
  );
  part(g, cg(`tire4:${r}`, () => new THREE.TorusGeometry(r + 0.014, 0.017, 5, 22).rotateY(PI / 2)), getOsrsMetalMaterial(metalId));
  return g;
}

function buildEngineer(tier, H) {
  const rig = buildHumanoid({ metalTier: tier, armored: false, cloth: CATEGORY_CLOTH.siege, emblem: "tower", emblemHex: H.emblemHex, trim: H.trim, helm: "engineer", withBase: false, apron: true });
  const mallet = buildOsrsWeaponMesh("warhammer", "iron");
  mallet.scale.setScalar(0.75);
  rig.wrR.add(mallet);
  rig.weapon = mallet;
  rig.dropItems.push(mallet);
  rig.style = "crank";
  return rig;
}

function buildSiegeRig(stats, opts) {
  const tier = stats.metalTier || 1;
  const line = stats.lineId;
  const H = heraldry(stats, opts);
  const metal = getOsrsMetalMaterial(tier);
  const plank = getTimberMaterial("oak", "plank");
  const darkPlank = getTimberMaterial("dark", "plank");
  const grain = getTimberMaterial("dark", "grain");
  const rope = getRopeMaterial();
  const baseR = { battering_ram: 0.95, scorpion: 0.78, mangonel: 0.88, siege_tower: 0.88, trebuchet: 1.2 }[line] || 0.88;
  const root = new THREE.Group();
  const base = buildMiniatureBase(baseR, "ally");
  root.add(base);
  const body = joint(root, 0, BASE_H, 0);
  const chassis = joint(body, 0, 0, 0);
  const rig = { kind: "siege", line, body, base, chassis, wheels: [], wheelR: 0.22, dropItems: [], style: line, attackPost: 0.9 };
  const addWheels = (positions, r) => {
    rig.wheelR = r + 0.014;
    for (const [x, z] of positions) {
      const w = buildWheel(r);
      w.position.set(x, r, z);
      body.add(w);
      rig.wheels.push(w);
    }
  };

  if (line === "battering_ram") {
    const canopy = [[-0.5, 0], [-0.5, 0.55], [0, 0.96], [0.5, 0.55], [0.5, 0], [0.38, 0], [0.38, 0.48], [0, 0.8], [-0.38, 0.48], [-0.38, 0]];
    part(chassis, cg("ram4House", () => mp([{ geo: bevelBar(0.92, 0.1, 1.75, 0.02), matrix: M(0, 0.34, 0) }, { geo: extrudeAt(canopy, 1.72, 0.025), matrix: M(0, 0.38, 0) }])), plank, true);
    part(chassis, cg("ram4Plates", () => mp([{ geo: bevelBar(0.04, 0.36, 1.6, 0.01), matrix: M(0.28, 1.16, 0, 0, 0, 0.69) }, { geo: bevelBar(0.04, 0.36, 1.6, 0.01), matrix: M(-0.28, 1.16, 0, 0, 0, -0.69) }])), metal, true);
    part(chassis, cg("ram4Hides", () => mp([{ geo: bevelBar(0.03, 0.36, 1.55, 0.01), matrix: M(0.47, 0.62, 0) }, { geo: bevelBar(0.03, 0.36, 1.55, 0.01), matrix: M(-0.47, 0.62, 0) }])), getLeatherMaterial("tan"), true);
    part(chassis, cg("ram4Chains", () => mp([{ geo: tubeGeo([[0, 1.1, 0.45], [0, 0.9, 0.42], [0, 0.72, 0.4]], 0.012, 6, 4) }, { geo: tubeGeo([[0, 1.1, -0.45], [0, 0.9, -0.42], [0, 0.72, -0.4]], 0.012, 6, 4) }])), getOsrsMetalMaterial("black"));
    const ram = joint(chassis, 0, 0.66, 0);
    part(ram, cg("ram4Log", () => latheProfile([[0.11, -0.95], [0.12, 0.0], [0.115, 0.95]], 10).rotateX(PI / 2)), grain, true);
    part(ram, cg("ram4Head", () => latheProfile([[0.15, 0.95], [0.19, 1.05], [0.13, 1.2], [0.04, 1.28]], 10).rotateX(PI / 2)), metal, true);
    rig.ramHead = ram;
    const flags = joint(chassis, 0, 1.36, -0.55);
    rig.garrisonFlags = [];
    for (let i = 0; i < 3; i += 1) {
      const f = joint(flags, -0.22 + i * 0.22, 0, 0);
      part(f, cg("flagPole", () => latheProfile([[0.01, 0], [0.008, 0.32]], 5)), grain);
      part(f, cg("flagCloth", () => planarUV(extrudeAt([[0, 0.14], [0.2, 0.14], [0.2, 0.3], [0, 0.3]], 0.006, 0.002, 2), "z")), getHeraldicClothMaterial(H.cloth, { layout: "crest", emblem: H.emblem, emblemHex: H.emblemHex, trim: H.trim }));
      f.visible = false;
      rig.garrisonFlags.push(f);
    }
    addWheels([[0.52, 0.55], [-0.52, 0.55], [0.52, -0.55], [-0.52, -0.55]], 0.22);
    rig.attackPost = 0.8;
  } else if (line === "scorpion") {
    part(chassis, cg("sc4Frame", () => mp([{ geo: bevelBar(0.7, 0.1, 1.0, 0.02), matrix: M(0, 0.34, 0) }, { geo: bevelBar(0.84, 0.08, 0.1, 0.02), matrix: M(0, 0.3, 0.35) }, { geo: bevelBar(0.84, 0.08, 0.1, 0.02), matrix: M(0, 0.3, -0.35) }])), plank, true);
    part(chassis, cg("sc4Post", () => latheProfile([[0.1, 0.38], [0.075, 0.5], [0.07, 0.68]], 10)), grain, true);
    const turret = joint(chassis, 0, 0.7, 0);
    part(turret, cg("sc4Plate", () => bevelBar(0.3, 0.06, 0.3, 0.012)), getOsrsMetalMaterial("black"));
    const arm = joint(turret, 0, 0.09, 0);
    part(arm, cg("sc4Stock", () => bevelBar(0.1, 0.1, 1.1, 0.02).translate(0, 0, 0.05)), darkPlank, true);
    part(arm, cg("sc4Coils", () => mp([{ geo: helixGeo(0.045, 0.24, 6, 0.016), matrix: M(0.15, 0, 0.34) }, { geo: helixGeo(0.045, 0.24, 6, 0.016), matrix: M(-0.15, 0, 0.34) }])), rope, false);
    part(arm, cg("sc4Fit", () => mp([{ geo: bevelBar(0.44, 0.05, 0.12, 0.01), matrix: M(0, 0.14, 0.34) }, { geo: bevelBar(0.44, 0.05, 0.12, 0.01), matrix: M(0, -0.14, 0.34) }])), metal, true);
    part(arm, cg("sc4Prods", () => mp([{ geo: bevelBar(0.035, 0.04, 0.42, 0.008), matrix: M(0.33, 0, 0.24, 0, -0.95, 0) }, { geo: bevelBar(0.035, 0.04, 0.42, 0.008), matrix: M(-0.33, 0, 0.24, 0, 0.95, 0) }])), grain, true);
    part(arm, cg("sc4String", () => tubeGeo([[0.5, 0, 0.1], [0, 0.03, -0.38], [-0.5, 0, 0.1]], 0.006, 8, 3)), rope);
    const bolt = joint(arm, 0, 0.065, -0.3);
    part(bolt, cg("sc4Bolt", () => mp([{ geo: latheProfile([[0.018, 0], [0.018, 0.85]], 6), matrix: M(0, 0, 0, PI / 2, 0, 0) }, { geo: latheProfile([[0.035, 0.85], [0.0005, 1.0]], 6), matrix: M(0, 0, 0, PI / 2, 0, 0) }])), metal);
    rig.turret = turret;
    rig.arm = arm;
    rig.bolt = bolt;
    addWheels([[0.43, 0.35], [-0.43, 0.35], [0.43, -0.35], [-0.43, -0.35]], 0.2);
  } else if (line === "mangonel") {
    const truss = extrudeAt([[-0.45, 0], [-0.08, 0.56], [0.08, 0.56], [0.45, 0], [0.31, 0], [0, 0.42], [-0.31, 0]], 0.1, 0.015);
    part(chassis, cg("mg4Frame", () => mp([{ geo: bevelBar(0.84, 0.12, 1.35, 0.02), matrix: M(0, 0.34, 0) }, { geo: truss, matrix: M(0.32, 0.4, 0.05, 0, PI / 2, 0) }, { geo: truss, matrix: M(-0.32, 0.4, 0.05, 0, PI / 2, 0) }, { geo: bevelBar(0.74, 0.1, 0.1, 0.02), matrix: M(0, 0.98, 0.05) }])), plank, true);
    part(chassis, cg("mg4Torsion", () => helixGeo(0.09, 0.56, 9, 0.024).rotateZ(-PI / 2).translate(0, 0.5, -0.25)), rope, true);
    const windlass = joint(chassis, 0.46, 0.46, -0.45);
    part(windlass, cg("mg4Gear", () => {
      const shape = new THREE.Shape();
      const teeth = 10;
      for (let i = 0; i < teeth * 2; i += 1) {
        const r = i % 2 === 0 ? 0.13 : 0.1;
        const a = (i / (teeth * 2)) * PI * 2;
        if (i === 0) shape.moveTo(Math.cos(a) * r, Math.sin(a) * r);
        else shape.lineTo(Math.cos(a) * r, Math.sin(a) * r);
      }
      shape.closePath();
      const g = new THREE.ExtrudeGeometry(shape, { depth: 0.04, bevelEnabled: true, bevelThickness: 0.008, bevelSize: 0.008, bevelSegments: 1 });
      g.center();
      g.rotateY(PI / 2);
      return mp([{ geo: g }, { geo: bevelBar(0.03, 0.03, 0.2, 0.006), matrix: M(0.06, 0.1, 0, 0, PI / 2, 0) }]);
    }), getOsrsMetalMaterial("black"), true);
    rig.windlass = windlass;
    const arm = joint(chassis, 0, 0.5, -0.25);
    part(arm, cg("mg4Beam", () => bevelBar(0.1, 1.12, 0.1, 0.02).translate(0, 0.55, 0)), grain, true);
    part(arm, cg("mg4Bucket", () => latheProfile([[0.02, 0], [0.16, 0.04], [0.18, 0.14], [0.15, 0.15], [0.13, 0.05]], 12).translate(0, 1.06, 0)), metal, true);
    part(arm, cg("mg4Stone", () => new THREE.IcosahedronGeometry(0.11, 1).translate(0, 1.18, 0)), getMiniatureBaseMaterial("cobblestone"));
    arm.rotation.x = -1.2;
    rig.arm = arm;
    rig.armRest = -1.2;
    addWheels([[0.5, 0.45], [-0.5, 0.45], [0.5, -0.45], [-0.5, -0.45]], 0.22);
    rig.attackPost = 1.2;
  } else if (line === "siege_tower") {
    part(chassis, cg("st4Body", () => mp([{ geo: extrudeAt([[-0.56, 0], [0.56, 0], [0.44, 2.4], [-0.44, 2.4]], 1.08, 0.035), matrix: M(0, 0.25, 0) }, { geo: bevelBar(1.12, 0.14, 1.12, 0.03), matrix: M(0, 2.66, 0) }])), plank, true);
    part(chassis, cg("st4Hides", () => mp([{ geo: bevelBar(0.03, 1.4, 0.95, 0.01), matrix: M(0.53, 1.0, 0, 0, 0, 0.05) }, { geo: bevelBar(0.03, 1.4, 0.95, 0.01), matrix: M(-0.53, 1.0, 0, 0, 0, -0.05) }])), getLeatherMaterial("tan"), true);
    part(chassis, cg("st4Bands", () => mp([{ geo: bevelBar(1.12, 0.08, 1.14, 0.012), matrix: M(0, 0.95, 0) }, { geo: bevelBar(1.02, 0.08, 1.14, 0.012), matrix: M(0, 1.85, 0) }])), metal, true);
    part(chassis, cg("st4Merlons", () => mp([[0.46, 0.46], [-0.46, 0.46], [0.46, -0.46], [-0.46, -0.46]].map(([x, z]) => ({ geo: bevelBar(0.2, 0.22, 0.2, 0.02), matrix: M(x, 2.84, z) })))), darkPlank, true);
    part(chassis, cg("st4Opening", () => bevelBar(0.6, 0.62, 0.02, 0.005)), getLeatherMaterial("dark"), false, 0, 2.12, 0.565);
    const bridge = joint(chassis, 0, 1.8, 0.58);
    part(bridge, cg("st4Bridge", () => bevelBar(0.62, 0.64, 0.05, 0.012).translate(0, 0.32, 0)), darkPlank, true);
    rig.drawbridge = bridge;
    addWheels([[0.6, 0.4], [-0.6, 0.4], [0.6, -0.4], [-0.6, -0.4]], 0.25);
  } else {
    // Trebuchet
    const aTruss = extrudeAt([[-0.85, 0], [-0.1, 1.85], [0.1, 1.85], [0.85, 0], [0.66, 0], [0, 1.56], [-0.66, 0]], 0.12, 0.018);
    part(chassis, cg("tb4Base", () => mp([{ geo: bevelBar(0.16, 0.16, 2.6, 0.02), matrix: M(0.46, 0.25, 0) }, { geo: bevelBar(0.16, 0.16, 2.6, 0.02), matrix: M(-0.46, 0.25, 0) }, { geo: bevelBar(1.08, 0.14, 0.16, 0.02), matrix: M(0, 0.25, 1.1) }, { geo: bevelBar(1.08, 0.14, 0.16, 0.02), matrix: M(0, 0.25, -1.1) }])), plank, true);
    const frame = joint(chassis, 0, 0.3, 0);
    part(frame, cg("tb4Frame", () => mp([{ geo: aTruss, matrix: M(0.45, 0.0, 0, 0, PI / 2, 0) }, { geo: aTruss, matrix: M(-0.45, 0.0, 0, 0, PI / 2, 0) }])), darkPlank, true);
    const arm = joint(frame, 0, 1.82, 0);
    part(arm, cg("tb4Arm", () => bevelBar(0.12, 0.12, 3.2, 0.02).translate(0, 0, 0.55)), grain, true);
    part(arm, cg("tb4Cw", () => mp([{ geo: extrudeAt([[-0.26, -0.26], [0.26, -0.26], [0.2, 0.24], [-0.2, 0.24]], 0.5, 0.03) }, { geo: bevelBar(0.06, 0.4, 0.06, 0.01), matrix: M(0, 0.3, 0) }]).translate(0, -0.32, -1.0)), metal, true);
    part(arm, cg("tb4Sling", () => mp([{ geo: tubeGeo([[0, 0, 2.15], [0, -0.25, 2.12], [0, -0.42, 2.05]], 0.008, 8, 3) }, { geo: latheProfile([[0.01, 0], [0.13, 0.03], [0.14, 0.11]], 10), matrix: M(0, -0.5, 2.05) }])), rope);
    rig.frame = frame;
    rig.arm = arm;
    addWheels([[0.56, 0.9], [-0.56, 0.9], [0.56, -0.9], [-0.56, -0.9]], 0.2);
    rig.attackPost = 1.6;
  }

  const engineer = buildEngineer(Math.min(tier, 3), H);
  engineer.root.position.set(baseR * 0.78, 0, 0.15);
  engineer.root.scale.setScalar(0.92);
  body.add(engineer.root);
  rig.engineer = engineer;
  rig.dropItems.push(...engineer.dropItems);
  rig.stride = 0.95 * 0.92;
  return finalizeRig(root, rig, 0.019);
}

/* ------------------------------------------------------------------------- */
/* Parachuting soldier                                                        */
/* ------------------------------------------------------------------------- */

export function buildParachuteSoldierMesh(isChampion = false) {
  const g = new THREE.Group();
  const rig = buildHumanoid({
    metalTier: isChampion ? 7 : 2,
    armored: true,
    cloth: isChampion ? 0xfacc15 : 0x1d4ed8,
    emblem: isChampion ? "crown" : "cross",
    helm: isChampion ? "royal" : "barbute",
    withBase: false
  });
  rig.root.scale.setScalar(isChampion ? 0.95 : 0.8);
  rig.shL.rotation.set(-2.6, 0, 0.3);
  rig.shR.rotation.set(-2.6, 0, -0.3);
  rig.kneeL.rotation.x = 0.4;
  rig.kneeR.rotation.x = 0.2;
  g.add(rig.root);
  const canopy = new THREE.Mesh(
    cg("chute4", () => latheProfile([[0.58, 0], [0.52, 0.22], [0.34, 0.42], [0.03, 0.52]], 18)),
    getCanopyMaterial(isChampion ? 0xfacc15 : 0xf43f5e)
  );
  canopy.position.y = 1.32;
  g.add(canopy);
  g.add(
    new THREE.Mesh(
      cg("chuteLines4", () => mp([0, 1, 2, 3].map((k) => ({ geo: tubeGeo([[Math.cos((k * PI) / 2) * 0.55, 1.32, Math.sin((k * PI) / 2) * 0.55], [0, 0.85, 0]], 0.004, 4, 3) })))),
      getRopeMaterial()
    )
  );
  return g;
}
