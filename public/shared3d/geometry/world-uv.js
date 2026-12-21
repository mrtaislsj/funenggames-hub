// World-Space Box UV Projection & Multi-Part Architectural Geometry Helpers
// Zero vector markup, zero emojis. Built for Three.js r170.

import * as THREE from "three";

/**
 * Projects crisp world-proportional box UVs onto any BufferGeometry so walls, curbs,
 * cobblestones, floors, wainscot panels, planks, and roofs tile uniformly without stretching.
 */
export function applyWorldBoxUVs(geometry, metersPerTile = 1.5, scaleVec = null) {
  if (!geometry || !geometry.attributes || !geometry.attributes.position) return geometry;
  if (!geometry.attributes.normal) {
    geometry.computeVertexNormals();
  }
  const pos = geometry.attributes.position;
  const norm = geometry.attributes.normal;
  const count = pos.count;
  const uvs = new Float32Array(count * 2);
  const inv = 1 / Math.max(0.05, Number(metersPerTile) || 1.5);
  const sx = scaleVec ? scaleVec.x : 1;
  const sy = scaleVec ? scaleVec.y : 1;
  const sz = scaleVec ? scaleVec.z : 1;

  for (let i = 0; i < count; i += 1) {
    const px = pos.getX(i) * sx;
    const py = pos.getY(i) * sy;
    const pz = pos.getZ(i) * sz;
    const nx = Math.abs(norm.getX(i));
    const ny = Math.abs(norm.getY(i));
    const nz = Math.abs(norm.getZ(i));

    let u = 0;
    let v = 0;
    if (ny >= nx && ny >= nz) {
      u = px * inv;
      v = pz * inv;
    } else if (nx >= ny && nx >= nz) {
      u = pz * inv;
      v = py * inv;
    } else {
      u = px * inv;
      v = py * inv;
    }
    uvs[i * 2] = u;
    uvs[i * 2 + 1] = v;
  }
  geometry.setAttribute("uv", new THREE.BufferAttribute(uvs, 2));
  return geometry;
}

export function createTiledBoxGeometry(w, h, d, metersPerTile = 1.2) {
  const geo = new THREE.BoxGeometry(w, h, d);
  return applyWorldBoxUVs(geo, metersPerTile);
}

export function createGableRoofGeometry(width, height, depth, overhang = 0.25, metersPerTile = 1.1) {
  const hw = width * 0.5 + overhang;
  const hd = depth * 0.5 + overhang;
  const shape = new THREE.Shape();
  shape.moveTo(-hw, 0);
  shape.lineTo(0, height);
  shape.lineTo(hw, 0);
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: hd * 2,
    bevelEnabled: true,
    bevelThickness: 0.04,
    bevelSize: 0.04,
    bevelSegments: 2
  });
  geo.translate(0, 0, -hd);
  geo.computeVertexNormals();
  return applyWorldBoxUVs(geo, metersPerTile);
}

export function createTurnedPedestalGeometry(radiusBottom = 0.22, radiusTop = 0.18, height = 0.72, segments = 16) {
  const pts = [
    new THREE.Vector2(0.001, 0),
    new THREE.Vector2(radiusBottom, 0),
    new THREE.Vector2(radiusBottom * 1.04, height * 0.08),
    new THREE.Vector2(radiusBottom * 0.76, height * 0.16),
    new THREE.Vector2(radiusBottom * 0.62, height * 0.48),
    new THREE.Vector2(radiusTop * 0.82, height * 0.82),
    new THREE.Vector2(radiusTop * 1.08, height * 0.92),
    new THREE.Vector2(radiusTop, height),
    new THREE.Vector2(0.001, height)
  ];
  const geo = new THREE.LatheGeometry(pts, segments);
  geo.computeVertexNormals();
  return geo;
}

export function createArchFrameGeometry(outerW, outerH, archR, innerW, depth = 0.28, metersPerTile = 1.0) {
  const hw = outerW * 0.5;
  const ihw = Math.min(hw - 0.12, innerW * 0.5);
  const springY = Math.max(0.4, outerH - archR - 0.24);

  const shape = new THREE.Shape();
  shape.moveTo(-hw, 0);
  shape.lineTo(hw, 0);
  shape.lineTo(hw, outerH);
  shape.lineTo(-hw, outerH);
  shape.closePath();

  const hole = new THREE.Path();
  hole.moveTo(-ihw, 0.02);
  hole.lineTo(ihw, 0.02);
  hole.lineTo(ihw, springY);
  hole.absarc(0, springY, ihw, 0, Math.PI, false);
  hole.lineTo(-ihw, 0.02);
  shape.holes.push(hole);

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelThickness: 0.025,
    bevelSize: 0.025,
    bevelSegments: 2,
    curveSegments: 14
  });
  geo.translate(0, 0, -depth * 0.5);
  geo.computeVertexNormals();
  return applyWorldBoxUVs(geo, metersPerTile);
}

/**
 * Safely disposes all non-shared geometries, materials, and non-shared textures under root.
 */
export function disposeObject3D(root) {
  if (!root) return;
  root.traverse((obj) => {
    if (obj.geometry && !obj.geometry.userData?.sharedAsset) {
      obj.geometry.dispose();
    }
    const mats = Array.isArray(obj.material) ? obj.material : obj.material ? [obj.material] : [];
    for (const mat of mats) {
      if (!mat || mat.userData?.sharedAsset) continue;
      const texKeys = ["map", "bumpMap", "normalMap", "roughnessMap", "metalnessMap", "emissiveMap", "alphaMap"];
      for (const k of texKeys) {
        const tex = mat[k];
        if (tex && !tex.userData?.sharedAsset && typeof tex.dispose === "function") {
          tex.dispose();
        }
      }
      if (typeof mat.dispose === "function") {
        mat.dispose();
      }
    }
  });
}
