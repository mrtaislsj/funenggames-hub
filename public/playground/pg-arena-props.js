// Class Playground - High-Craft Parametric 3D Models, Vegetation, Civic Architecture,
// Biome Exterior Horizons & Per-Arena Hero Landmark Builders.
// Zero crude primitives, world-space box UVs, alpha-painted foliage textures, and 60 FPS iPad budget.
// Strictly ZERO emojis, ZERO SVG, and ZERO external asset downloads.

import * as THREE from "three";
import {
  createFlamePlume,
  createGroundLightPool,
  createSteamPlume,
  getGlowOrbTexture,
  getSmokePuffTexture,
  scaleDetailCount
} from "./pg-arena-fx.js";
import {
  applyWindSway,
  applyWorldBoxUVs,
  createAnimatedWaterMaterial,
  getArenaMaterial,
  getTextureSet,
  makeBeveledBoxGeo,
  makeDisplacedBoulderGeo,
  makeSmoothFoliageGeo,
  makeTaperedCurveTrunkGeo
} from "./pg-arenas3d.js";

function makePropRng(seed) {
  let s = (seed >>> 0) || 1;
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function makeCanvas(w, h) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  return c;
}

/* ========================================================================= */
/* Alpha-Painted Willow Leaf-Curtain & Heraldic Pennant Canvas Textures      */
/* ========================================================================= */

let willowCurtainTex = null;
function getWillowCurtainTexture() {
  if (willowCurtainTex) return willowCurtainTex;
  const c = makeCanvas(256, 512);
  const x = c.getContext("2d");
  const rng = makePropRng(904);

  // Delicate hanging vine stems + hundreds of narrow pointed willow leaves with natural air gaps
  for (let s = 0; s < 9; s += 1) {
    const sx0 = 18 + (s / 8) * 220 + (rng() - 0.5) * 10;
    x.strokeStyle = "rgba(74, 112, 62, 0.85)";
    x.lineWidth = 2.2;
    x.beginPath();
    x.moveTo(sx0, 0);
    const len = 370 + rng() * 130;
    for (let y = 0; y <= len; y += 24) {
      const wave = Math.sin(y * 0.025 + s) * 7;
      x.lineTo(sx0 + wave, y);
    }
    x.stroke();

    const leafSteps = Math.floor(len / 18);
    for (let k = 1; k < leafSteps; k += 1) {
      const ly = k * 18 + rng() * 6;
      const lx = sx0 + Math.sin(ly * 0.025 + s) * 7;
      for (const side of [-1, 1]) {
        if (rng() < 0.18) continue;
        x.save();
        x.translate(lx, ly);
        x.rotate(side * (0.42 + rng() * 0.35));
        const shade = Math.round(135 + rng() * 58);
        x.fillStyle = `rgba(${Math.round(shade * 0.62)}, ${shade}, ${Math.round(shade * 0.56)}, 0.94)`;
        x.beginPath();
        x.moveTo(0, 0);
        x.quadraticCurveTo(side * 6.5, 11, side * 2, 26);
        x.quadraticCurveTo(-side * 2.5, 12, 0, 0);
        x.fill();
        x.restore();
      }
    }
  }
  willowCurtainTex = new THREE.CanvasTexture(c);
  willowCurtainTex.colorSpace = THREE.SRGBColorSpace;
  return willowCurtainTex;
}

const pennantTexCache = new Map();
export function getHeraldicPennantTexture(primaryHex, accentHex = "#fef3c7") {
  const key = `${primaryHex}|${accentHex}`;
  if (pennantTexCache.has(key)) return pennantTexCache.get(key);
  const c = makeCanvas(256, 128);
  const x = c.getContext("2d");
  x.fillStyle = primaryHex;
  x.fillRect(0, 0, 256, 128);

  // Woven fabric grain + bold heraldic chevron & border trim
  x.fillStyle = "rgba(0,0,0,0.08)";
  for (let py = 0; py < 128; py += 4) x.fillRect(0, py, 256, 1.5);

  x.fillStyle = accentHex;
  x.fillRect(0, 0, 256, 11);
  x.fillRect(0, 117, 256, 11);
  x.beginPath();
  x.moveTo(16, 14);
  x.lineTo(106, 64);
  x.lineTo(16, 114);
  x.lineTo(44, 114);
  x.lineTo(134, 64);
  x.lineTo(44, 14);
  x.closePath();
  x.fill();

  // Golden sun-diamond emblem in field
  x.beginPath();
  x.moveTo(175, 42);
  x.lineTo(197, 64);
  x.lineTo(175, 86);
  x.lineTo(153, 64);
  x.closePath();
  x.fill();

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  pennantTexCache.set(key, tex);
  return tex;
}

/* ========================================================================= */
/* Upgraded Multi-Layered Trees & Lush Instanced Foliage                     */
/* ========================================================================= */

export function buildUpgradedSplineTree({ kind = "oak", seed = 1, height = 5.4, snowCap = false } = {}) {
  const grp = new THREE.Group();
  const rng = makePropRng(seed * 73 + 17);
  const barkMat = getArenaMaterial(kind === "palm" ? "palmBark" : "oakBark");

  if (kind === "palm") {
    const leanX = (rng() - 0.5) * 1.25;
    const leanZ = (rng() - 0.5) * 1.25;
    const trunkGeo = makeTaperedCurveTrunkGeo(
      [[0, 0, 0], [leanX * 0.3, height * 0.35, leanZ * 0.3], [leanX * 0.75, height * 0.72, leanZ * 0.75], [leanX, height, leanZ]],
      0.26,
      0.115,
      10,
      15
    );
    const trunk = new THREE.Mesh(trunkGeo, barkMat);
    trunk.castShadow = true;
    trunk.receiveShadow = true;
    grp.add(trunk);

    const crown = new THREE.Group();
    crown.position.set(leanX, height - 0.04, leanZ);

    // Fibrous crown bulb + clustered coconuts beneath fronds
    const husk = new THREE.Mesh(new THREE.SphereGeometry(0.22, 8, 6), barkMat);
    husk.scale.set(1, 1.2, 1);
    crown.add(husk);
    const cocoMat = new THREE.MeshStandardMaterial({ color: 0x5c3a1e, roughness: 0.78 });
    const cocoGeo = new THREE.SphereGeometry(0.115, 8, 6);
    for (let c = 0; c < 4; c += 1) {
      const ca = (c / 4) * Math.PI * 2 + 0.4;
      const coco = new THREE.Mesh(cocoGeo, cocoMat);
      coco.position.set(Math.cos(ca) * 0.17, -0.14, Math.sin(ca) * 0.17);
      coco.scale.set(0.95, 1.18, 0.95);
      crown.add(coco);
    }

    const frondMatOuter = applyWindSway(
      new THREE.MeshStandardMaterial({ color: 0x3b8c36, roughness: 0.64, side: THREE.DoubleSide }),
      { amp: 0.12, freq: 1.9, yBias: 0.08 }
    );
    const frondMatInner = applyWindSway(
      new THREE.MeshStandardMaterial({ color: 0x58ab42, roughness: 0.6, side: THREE.DoubleSide }),
      { amp: 0.1, freq: 2.1, yBias: 0.08 }
    );

    // Sculpted pinnate palm frond with V-rib crease & graceful arch
    const frondShape = new THREE.Shape();
    frondShape.moveTo(0, 0);
    frondShape.quadraticCurveTo(0.48, 0.92, 0.18, 2.28);
    frondShape.lineTo(0, 2.68);
    frondShape.lineTo(-0.18, 2.28);
    frondShape.quadraticCurveTo(-0.48, 0.92, 0, 0);
    const frondGeo = new THREE.ShapeGeometry(frondShape, 10);
    const fp = frondGeo.attributes.position;
    for (let i = 0; i < fp.count; i += 1) {
      const x = fp.getX(i);
      const y = fp.getY(i);
      const t = y / 2.68;
      fp.setZ(i, -t * t * 1.05 + Math.abs(x) * 0.18);
    }
    frondGeo.computeVertexNormals();

    for (let i = 0; i < 9; i += 1) {
      const f = new THREE.Mesh(frondGeo, frondMatOuter);
      f.rotation.y = (i / 9) * Math.PI * 2 + (rng() - 0.5) * 0.18;
      f.rotation.x = 0.88 + (i % 2) * 0.22;
      f.castShadow = true;
      crown.add(f);
    }
    for (let i = 0; i < 4; i += 1) {
      const f = new THREE.Mesh(frondGeo, frondMatInner);
      f.scale.setScalar(0.72);
      f.rotation.y = (i / 4) * Math.PI * 2 + 0.35;
      f.rotation.x = 0.48;
      f.castShadow = true;
      crown.add(f);
    }
    grp.add(crown);
    return { group: grp, canopy: crown };
  }

  const trunkPts = [
    [0, 0, 0],
    [(rng() - 0.5) * 0.36, height * 0.32, (rng() - 0.5) * 0.36],
    [(rng() - 0.5) * 0.46, height * 0.62, (rng() - 0.5) * 0.46]
  ];
  const trunk = new THREE.Mesh(
    makeTaperedCurveTrunkGeo(trunkPts, kind === "buttress" ? 0.98 : 0.34, kind === "buttress" ? 0.56 : 0.16, 10, 13),
    barkMat
  );
  trunk.castShadow = true;
  trunk.receiveShadow = true;
  grp.add(trunk);

  // Flared root buttresses (compact on potted/ornamental trees so roots never poke out of planters!)
  const isCompact = height < 3.8 && kind !== "buttress";
  const rootCount = kind === "buttress" ? 6 : isCompact ? 0 : 4;
  for (let i = 0; i < rootCount; i += 1) {
    const a = (i / rootCount) * Math.PI * 2 + rng() * 0.28;
    const rootSpan = kind === "buttress" ? 1.95 : 0.72;
    const rootH = kind === "buttress" ? 1.9 : 0.68;
    const rMesh = new THREE.Mesh(
      makeTaperedCurveTrunkGeo(
        [
          [Math.cos(a) * rootSpan, 0, Math.sin(a) * rootSpan],
          [Math.cos(a) * (rootSpan * 0.44), rootH * 0.55, Math.sin(a) * (rootSpan * 0.44)],
          [0, rootH, 0]
        ],
        kind === "buttress" ? 0.36 : 0.14,
        0.08,
        7,
        8
      ),
      barkMat
    );
    rMesh.castShadow = true;
    grp.add(rMesh);
  }

  if (kind === "buttress" || kind === "dead") {
    const shelfMat = new THREE.MeshStandardMaterial({
      color: kind === "dead" ? 0x5eead4 : 0xd97706,
      emissive: kind === "dead" ? 0x0d9488 : 0x451a03,
      emissiveIntensity: kind === "dead" ? 0.65 : 0.15,
      roughness: 0.7
    });
    const shelfGeo = new THREE.CylinderGeometry(0.18, 0.12, 0.045, 10, 1, false, 0, Math.PI);
    const trunkR = kind === "buttress" ? 0.74 : 0.24;
    for (let s = 0; s < 3; s += 1) {
      const sa = s * 2.1 + rng() * 0.5;
      const sh = new THREE.Mesh(shelfGeo, shelfMat);
      sh.position.set(Math.cos(sa) * trunkR, 0.85 + s * 0.42, Math.sin(sa) * trunkR);
      sh.rotation.y = -sa + Math.PI * 0.5;
      grp.add(sh);
    }
  }

  // Primary & secondary crooked limbs
  const limbCount = kind === "dead" ? 5 : 4;
  const topOrigin = trunkPts[trunkPts.length - 1];
  for (let i = 0; i < limbCount; i += 1) {
    const a = (i / limbCount) * Math.PI * 2 + rng() * 0.45;
    const reach = (kind === "dead" ? 1.55 : 1.25) + rng() * 0.42;
    const endY = topOrigin[1] + (kind === "dead" ? 1.2 : 1.05) + rng() * 0.5;
    const endPt = [topOrigin[0] + Math.cos(a) * reach, endY, topOrigin[2] + Math.sin(a) * reach];
    const limb = new THREE.Mesh(
      makeTaperedCurveTrunkGeo(
        [topOrigin, [topOrigin[0] + Math.cos(a) * reach * 0.5, topOrigin[1] + 0.62, topOrigin[2] + Math.sin(a) * reach * 0.5], endPt],
        0.16,
        0.045,
        7,
        8
      ),
      barkMat
    );
    limb.castShadow = true;
    grp.add(limb);

    if (kind === "dead") {
      const twigA = a + (i % 2 === 0 ? 0.65 : -0.65);
      const twig = new THREE.Mesh(
        makeTaperedCurveTrunkGeo(
          [
            [topOrigin[0] + Math.cos(a) * reach * 0.55, topOrigin[1] + 0.68, topOrigin[2] + Math.sin(a) * reach * 0.55],
            [endPt[0] + Math.cos(twigA) * 0.55, endY + 0.48, endPt[2] + Math.sin(twigA) * 0.55]
          ],
          0.07,
          0.02,
          6,
          5
        ),
        barkMat
      );
      twig.castShadow = true;
      grp.add(twig);
    }
  }

  if (kind === "dead") {
    return { group: grp, canopy: null };
  }

  const canopy = new THREE.Group();
  canopy.position.set(topOrigin[0], topOrigin[1] + 0.65, topOrigin[2]);
  grp.add(canopy);

  if (kind === "pine") {
    const pineDark = applyWindSway(
      new THREE.MeshStandardMaterial({ color: 0x1e4631, roughness: 0.82, bumpMap: getTextureSet("topiaryHedge").bumpMap, bumpScale: 0.7 }),
      { amp: 0.055, freq: 1.5, yBias: -0.1 }
    );
    const pineBright = applyWindSway(
      new THREE.MeshStandardMaterial({ color: 0x2d6142, roughness: 0.78, bumpMap: getTextureSet("topiaryHedge").bumpMap, bumpScale: 0.65 }),
      { amp: 0.06, freq: 1.55, yBias: -0.1 }
    );
    const snowMat = snowCap ? getArenaMaterial("alpineSnow") : null;

    // 5-tier scalloped star-lobed conifer boughs with drooping tips
    for (let t = 0; t < 5; t += 1) {
      const r = 1.78 - t * 0.3;
      const hTier = 1.25 - t * 0.08;
      const tierGeo = new THREE.ConeGeometry(r, hTier, 16, 3, false);
      const pos = tierGeo.attributes.position;
      for (let k = 0; k < pos.count; k += 1) {
        const vx = pos.getX(k);
        const vy = pos.getY(k);
        const vz = pos.getZ(k);
        const rad = Math.hypot(vx, vz);
        if (rad > 0.05) {
          const ang = Math.atan2(vz, vx);
          const boughLobe = 1 + 0.16 * Math.cos(ang * 7 + t * 1.3);
          const droop = -Math.pow(rad / r, 2) * 0.18;
          pos.setXYZ(k, vx * boughLobe, vy + droop, vz * boughLobe);
        }
      }
      tierGeo.computeVertexNormals();
      const tier = new THREE.Mesh(applyWorldBoxUVs(tierGeo, 1.4), t % 2 === 0 ? pineDark : pineBright);
      tier.position.y = t * 0.82 + 0.25;
      tier.castShadow = true;
      tier.receiveShadow = true;
      canopy.add(tier);

      if (snowMat) {
        const capGeo = new THREE.ConeGeometry(r * 0.82, hTier * 0.56, 14, 2, false);
        const cp = capGeo.attributes.position;
        for (let k = 0; k < cp.count; k += 1) {
          const vx = cp.getX(k);
          const vy = cp.getY(k);
          const vz = cp.getZ(k);
          const rad = Math.hypot(vx, vz);
          if (rad > 0.04) {
            const ang = Math.atan2(vz, vx);
            const lobe = 1 + 0.18 * Math.cos(ang * 7 + t * 1.3);
            cp.setXYZ(k, vx * lobe, vy, vz * lobe);
          }
        }
        capGeo.computeVertexNormals();
        const cap = new THREE.Mesh(applyWorldBoxUVs(capGeo, 1.4), snowMat);
        cap.position.y = tier.position.y + hTier * 0.24;
        cap.rotation.y = 0.08;
        canopy.add(cap);
      }
    }
    return { group: grp, canopy };
  }

  // Smooth, leafy PBR-textured canopy puffs with harmonious natural shading (zero flat-shaded polygon facets!)
  const hedgeSet = getTextureSet("topiaryHedge");
  const palettes = {
    oak: [0xc5e3b8, 0xd9f2cb, 0xecfce0],
    buttress: [0xb4dbb0, 0xcbe8c3, 0xe1f7d8],
    willow: [0xc4e0c2, 0xd7edd4, 0xeaf7e6]
  };
  const pal = palettes[kind] || palettes.oak;
  const leafMats = pal.map((hex) =>
    applyWindSway(
      new THREE.MeshStandardMaterial({
        color: hex,
        map: hedgeSet.map,
        normalMap: hedgeSet.normalMap,
        normalScale: new THREE.Vector2(0.85, 0.85),
        roughnessMap: hedgeSet.roughnessMap,
        roughness: 0.78
      }),
      { amp: 0.075, freq: 1.72, yBias: -0.3 }
    )
  );

  const lobeCount = kind === "buttress" ? 9 : 7;
  for (let i = 0; i < lobeCount; i += 1) {
    const a = ((i - 1) / Math.max(1, lobeCount - 1)) * Math.PI * 2 + rng() * 0.28;
    const isTop = i === 0;
    const isUpper = i % 2 === 1;
    const rad = isTop ? (kind === "buttress" ? 1.72 : 1.48) : (kind === "buttress" ? 1.24 : 1.04) + rng() * 0.24;
    const lobeGeo = makeSmoothFoliageGeo(seed * 17 + i, rad, rad * 0.76, rad, 22, 15);
    const matIdx = isTop ? 2 : isUpper ? 1 : 0;
    const lobe = new THREE.Mesh(lobeGeo, leafMats[matIdx]);
    if (!isTop) {
      const spread = (kind === "buttress" ? 1.18 : 0.84) * (isUpper ? 0.88 : 1.0);
      lobe.position.set(Math.cos(a) * spread, (isUpper ? 0.34 : 0.04) + (rng() - 0.5) * 0.22, Math.sin(a) * spread);
    } else {
      lobe.position.y = 0.56;
    }
    lobe.castShadow = true;
    lobe.receiveShadow = true;
    canopy.add(lobe);
  }

  // Hanging epiphytic jungle/canopy vines on giant buttress trees
  if (kind === "buttress") {
    const vineMat = applyWindSway(
      new THREE.MeshStandardMaterial({ color: 0x4d8b46, roughness: 0.8 }),
      { amp: 0.11, freq: 1.55, yBias: -2.2 }
    );
    const vineGeo = new THREE.CylinderGeometry(0.025, 0.015, 2.2, 5);
    vineGeo.translate(0, -1.1, 0);
    for (let v = 0; v < 8; v += 1) {
      const va = (v / 8) * Math.PI * 2 + 0.25;
      const vm = new THREE.Mesh(vineGeo, vineMat);
      vm.position.set(Math.cos(va) * 1.55, 0.05, Math.sin(va) * 1.55);
      canopy.add(vm);
    }
  }

  // Alpha-painted cascading willow leaf curtains for Whispering Willow Manor
  const curtains = [];
  if (kind === "willow") {
    const curtainMat = applyWindSway(
      new THREE.MeshStandardMaterial({
        map: getWillowCurtainTexture(),
        roughness: 0.68,
        transparent: true,
        alphaTest: 0.18,
        side: THREE.DoubleSide
      }),
      { amp: 0.15, freq: 1.65, yBias: -2.6 }
    );
    const stripGeo = new THREE.PlaneGeometry(0.88, 2.95, 2, 6);
    stripGeo.translate(0, -1.45, 0);
    for (let i = 0; i < 16; i += 1) {
      const a = (i / 16) * Math.PI * 2 + rng() * 0.18;
      const dist = 1.48 + (i % 2) * 0.38;
      const s = new THREE.Mesh(stripGeo, curtainMat);
      s.position.set(Math.cos(a) * dist, 0.38, Math.sin(a) * dist);
      s.rotation.y = a + Math.PI * 0.5;
      canopy.add(s);
      curtains.push({ mesh: s, phase: rng() * Math.PI * 2 });
    }
  }

  return { group: grp, canopy, curtains };
}

export function addInstancedFoliageField(builder, { kind = "grass", count = 110, seed = 404, areaHalf = 21, avoidFn = null } = {}) {
  const finalCount = scaleDetailCount(count, 24);
  const rng = makePropRng(seed);
  const m4 = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const pos = new THREE.Vector3();
  const sc = new THREE.Vector3();
  const euler = new THREE.Euler();

  if (kind === "fern") {
    // Multi-frond arching tropical jungle fern tuft
    const frondShape = new THREE.Shape();
    frondShape.moveTo(0, 0);
    frondShape.quadraticCurveTo(0.18, 0.34, 0.08, 0.78);
    frondShape.lineTo(0, 0.92);
    frondShape.lineTo(-0.08, 0.78);
    frondShape.quadraticCurveTo(-0.18, 0.34, 0, 0);
    const fGeo = builder.track(new THREE.ShapeGeometry(frondShape, 6));
    const fp = fGeo.attributes.position;
    for (let i = 0; i < fp.count; i += 1) {
      const y = fp.getY(i);
      const u = y / 0.92;
      fp.setZ(i, u * u * 0.42);
    }
    fGeo.rotateX(0.62);
    fGeo.computeVertexNormals();
    const fernMat = builder.track(
      applyWindSway(
        new THREE.MeshStandardMaterial({ color: 0x2d7a36, roughness: 0.72, side: THREE.DoubleSide }),
        { amp: 0.065, freq: 1.9, yBias: 0.02 }
      )
    );
    for (let i = 0; i < finalCount; i += 1) {
      const x = (rng() * 2 - 1) * areaHalf;
      const z = (rng() * 2 - 1) * areaHalf;
      if (avoidFn && avoidFn(x, z)) continue;
      const baseYaw = rng() * Math.PI * 2;
      const s = 0.8 + rng() * 0.55;
      for (let f = 0; f < 4; f += 1) {
        euler.set(0, baseYaw + (f * Math.PI) / 2, 0);
        q.setFromEuler(euler);
        pos.set(x, 0.02, z);
        sc.set(s, s, s);
        m4.compose(pos, q, sc);
        builder.addInstanced("jungle_fern", fGeo, fernMat, m4, { castShadow: false });
      }
    }
    return;
  }

  // Lush 3-blade meadow grass tuft
  const bladeShape = new THREE.Shape();
  bladeShape.moveTo(-0.055, 0);
  bladeShape.lineTo(0.055, 0);
  bladeShape.quadraticCurveTo(0.03, 0.24, 0, 0.44);
  bladeShape.quadraticCurveTo(-0.03, 0.24, -0.055, 0);
  const bGeo = builder.track(new THREE.ShapeGeometry(bladeShape, 4));
  bGeo.computeVertexNormals();
  const grassMatA = builder.track(
    applyWindSway(
      new THREE.MeshStandardMaterial({ color: 0x4c9438, roughness: 0.78, side: THREE.DoubleSide }),
      { amp: 0.055, freq: 2.15, yBias: 0.02 }
    )
  );
  const grassMatB = builder.track(
    applyWindSway(
      new THREE.MeshStandardMaterial({ color: 0x62ab44, roughness: 0.76, side: THREE.DoubleSide }),
      { amp: 0.055, freq: 2.15, yBias: 0.02 }
    )
  );

  for (let i = 0; i < finalCount; i += 1) {
    const x = (rng() * 2 - 1) * areaHalf;
    const z = (rng() * 2 - 1) * areaHalf;
    if (avoidFn && avoidFn(x, z)) continue;
    const baseYaw = rng() * Math.PI * 2;
    const s = 0.78 + rng() * 0.65;
    const bucket = i % 2 === 0 ? "grass_tuft_a" : "grass_tuft_b";
    const mat = i % 2 === 0 ? grassMatA : grassMatB;
    for (let k = 0; k < 2; k += 1) {
      euler.set((rng() - 0.5) * 0.18, baseYaw + k * (Math.PI * 0.5), 0);
      q.setFromEuler(euler);
      pos.set(x, 0, z);
      sc.set(s, s, s);
      m4.compose(pos, q, sc);
      builder.addInstanced(bucket, bGeo, mat, m4, { castShadow: false });
    }
  }
}

/* ========================================================================= */
/* Upgraded Tiered Fountain, Archways & Biome Exterior Horizons              */
/* ========================================================================= */

export function buildUpgradedTieredFountain({ stoneMat = null, radius = 2.6, waterHex = "#349ab8", gilded = false } = {}) {
  const mat = stoneMat || getArenaMaterial("limestone");
  const trimMat = getArenaMaterial(gilded ? "brass" : "copperVerdigris");
  const brassMat = getArenaMaterial("brass");
  const grp = new THREE.Group();

  // Molded octagonal plinth apron + sculpted 3-tier lathe basin
  const apron = new THREE.Mesh(applyWorldBoxUVs(new THREE.CylinderGeometry(radius + 0.22, radius + 0.28, 0.14, 16), 1.6), mat);
  apron.position.y = 0.07;
  apron.receiveShadow = true;
  grp.add(apron);

  const basePts = [
    [radius, 0.1], [radius, 0.48], [radius * 0.96, 0.58], [radius * 0.83, 0.58],
    [radius * 0.81, 0.22], [0.56, 0.22], [0.5, 0.98], [1.24, 1.08], [1.28, 1.28],
    [1.1, 1.28], [1.06, 1.15], [0.32, 1.15], [0.24, 1.92], [0.6, 2.0],
    [0.64, 2.16], [0.48, 2.16], [0.18, 2.06], [0.14, 2.52], [0, 2.68]
  ].map(([x, y]) => new THREE.Vector2(x, y));
  const basinGeo = applyWorldBoxUVs(new THREE.LatheGeometry(basePts, 32), 1.6);
  const basin = new THREE.Mesh(basinGeo, mat);
  basin.castShadow = true;
  basin.receiveShadow = true;
  grp.add(basin);

  // Crown finial + 4 carved metallic water-spout gargoyles/dolphins on middle tier
  const finial = new THREE.Mesh(new THREE.OctahedronGeometry(0.16, 1), gilded ? brassMat : trimMat);
  finial.scale.set(0.85, 1.5, 0.85);
  finial.position.y = 2.74;
  grp.add(finial);

  const spoutGeo = makeBeveledBoxGeo(0.22, 0.18, 0.34, 0.03, 0.8);
  for (let i = 0; i < 4; i += 1) {
    const a = (i / 4) * Math.PI * 2;
    const sp = new THREE.Mesh(spoutGeo, gilded ? brassMat : trimMat);
    sp.position.set(Math.cos(a) * 1.18, 1.26, Math.sin(a) * 1.18);
    sp.rotation.y = -a + Math.PI * 0.5;
    sp.castShadow = true;
    grp.add(sp);
  }

  const waterMat = createAnimatedWaterMaterial({ colorHex: waterHex, opacity: 0.86, repeat: 2 });
  const w1 = new THREE.Mesh(new THREE.CylinderGeometry(radius * 0.82, radius * 0.82, 0.04, 28), waterMat);
  w1.position.y = 0.49;
  const w2 = new THREE.Mesh(new THREE.CylinderGeometry(1.08, 1.08, 0.04, 24), waterMat);
  w2.position.y = 1.22;
  const w3 = new THREE.Mesh(new THREE.CylinderGeometry(0.47, 0.47, 0.03, 18), waterMat);
  w3.position.y = 2.11;
  grp.add(w1, w2, w3);

  // Concentric expanding splash ripple rings on lower basin + crown water jet droplets + soft mist sprite
  const rippleMat = new THREE.MeshBasicMaterial({ color: 0xe0f8ff, transparent: true, opacity: 0.45, side: THREE.DoubleSide, depthWrite: false });
  const rippleGeo = new THREE.RingGeometry(0.45, 0.53, 28).rotateX(-Math.PI / 2);
  const ripples = [];
  for (let r = 0; r < 3; r += 1) {
    const rm = new THREE.Mesh(rippleGeo, rippleMat);
    rm.position.y = 0.52;
    grp.add(rm);
    ripples.push({ mesh: rm, phase: r / 3 });
  }

  const drops = [];
  const dropGeo = new THREE.SphereGeometry(0.055, 8, 6);
  const dropMat = new THREE.MeshStandardMaterial({
    color: 0xe0f8ff,
    emissive: 0x38bdf8,
    emissiveIntensity: 0.45,
    roughness: 0.1,
    transparent: true,
    opacity: 0.88
  });
  for (let i = 0; i < 24; i += 1) {
    const m = new THREE.Mesh(dropGeo, dropMat);
    grp.add(m);
    drops.push({ mesh: m, phase: (i % 12) / 12, ang: (i / 24) * Math.PI * 2, tier: i < 16 ? 0 : 1 });
  }

  const mistSprite = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: getSmokePuffTexture(),
      color: 0xe0f2fe,
      transparent: true,
      opacity: 0.28,
      depthWrite: false
    })
  );
  mistSprite.position.y = 0.85;
  mistSprite.scale.set(radius * 1.65, 1.35, 1);
  grp.add(mistSprite);

  return {
    group: grp,
    update(_dt, t) {
      waterMat.map.offset.x = (t * 0.06) % 1;
      waterMat.map.offset.y = (t * 0.04) % 1;
      waterMat.bumpMap.offset.x = (-t * 0.08) % 1;
      for (const rp of ripples) {
        const u = (t * 0.72 + rp.phase) % 1;
        const sc = 0.9 + u * (radius * 0.65);
        rp.mesh.scale.setScalar(sc);
      }
      for (const d of drops) {
        const u = (t * 1.18 + d.phase) % 1;
        if (d.tier === 0) {
          const r = u * 0.92;
          const h = 2.72 + Math.sin(u * Math.PI) * 0.95 - u * 1.5;
          d.mesh.position.set(Math.cos(d.ang) * r, h, Math.sin(d.ang) * r);
        } else {
          const spoutAng = (Math.floor(d.ang / (Math.PI * 0.5)) * Math.PI) / 2;
          const r = 1.24 + u * (radius * 0.62 - 1.24);
          const h = 1.24 + Math.sin(u * Math.PI) * 0.28 - u * 0.72;
          d.mesh.position.set(Math.cos(spoutAng) * r, h, Math.sin(spoutAng) * r);
        }
        d.mesh.scale.setScalar(0.7 + Math.sin(u * Math.PI) * 0.55);
      }
      mistSprite.material.rotation = t * 0.18;
      mistSprite.material.opacity = 0.22 + 0.08 * Math.sin(t * 1.6);
    }
  };
}

export function buildUpgradedStoneArchway({
  width = 4.6,
  height = 4.2,
  depth = 1.1,
  stoneMat = null,
  portcullis = false,
  gothic = false,
  moorish = false,
  ivy = false,
  lanterns = true
} = {}) {
  const mat = stoneMat || getArenaMaterial("limestone");
  const ironMat = getArenaMaterial("wroughtIron");
  const grp = new THREE.Group();
  const pillarW = 0.88;
  const openHalf = width * 0.5 - pillarW;
  const springY = height - openHalf - 0.5;

  const plinthGeo = makeBeveledBoxGeo(pillarW + 0.28, 0.36, depth + 0.28, 0.04, 1.4);
  const pillarGeo = makeBeveledBoxGeo(pillarW, springY - 0.5, depth, 0.04, 1.5);
  const fluteGeo = makeBeveledBoxGeo(pillarW * 0.42, springY - 0.72, depth + 0.12, 0.03, 1.2);
  const capGeo = makeBeveledBoxGeo(pillarW + 0.26, 0.26, depth + 0.24, 0.04, 1.4);

  for (const sx of [-1, 1]) {
    const px = sx * (width * 0.5 - pillarW * 0.5);
    const plinth = new THREE.Mesh(plinthGeo, mat);
    plinth.position.set(px, 0.18, 0);
    const p = new THREE.Mesh(pillarGeo, mat);
    p.position.set(px, 0.36 + (springY - 0.5) * 0.5, 0);
    const fl = new THREE.Mesh(fluteGeo, mat);
    fl.position.set(px, 0.36 + (springY - 0.5) * 0.5, 0);
    const cap = new THREE.Mesh(capGeo, mat);
    cap.position.set(px, springY - 0.07, 0);
    for (const m of [plinth, p, fl, cap]) {
      m.castShadow = true;
      m.receiveShadow = true;
      grp.add(m);
    }
  }

  const archShape = new THREE.Shape();
  const outerR = width * 0.5;
  const innerR = openHalf;
  if (gothic) {
    archShape.moveTo(-outerR, 0);
    archShape.lineTo(-outerR, outerR * 0.74);
    archShape.quadraticCurveTo(-outerR * 0.55, outerR * 1.14, 0, outerR * 1.26);
    archShape.quadraticCurveTo(outerR * 0.55, outerR * 1.14, outerR, outerR * 0.74);
    archShape.lineTo(outerR, 0);
    archShape.lineTo(innerR, 0);
    archShape.quadraticCurveTo(innerR * 0.55, innerR * 0.86, 0, innerR * 1.03);
    archShape.quadraticCurveTo(-innerR * 0.55, innerR * 0.86, -innerR, 0);
    archShape.closePath();
  } else {
    archShape.absarc(0, 0, outerR, 0, Math.PI, false);
    archShape.lineTo(-innerR, 0);
    archShape.absarc(0, 0, innerR, Math.PI, 0, true);
    archShape.closePath();
  }

  const archGeo = applyWorldBoxUVs(
    new THREE.ExtrudeGeometry(archShape, {
      depth: depth - 0.06,
      bevelEnabled: true,
      bevelThickness: 0.04,
      bevelSize: 0.04,
      bevelSegments: 2,
      curveSegments: 18
    }),
    1.5
  );
  archGeo.translate(0, 0, -(depth - 0.06) * 0.5);
  const arch = new THREE.Mesh(archGeo, mat);
  arch.position.y = springY;
  arch.castShadow = true;
  arch.receiveShadow = true;
  grp.add(arch);

  if (!gothic) {
    const voussoirGeo = makeBeveledBoxGeo(0.32, 0.44, depth + 0.11, 0.025, 1.2);
    const midR = (outerR + innerR) * 0.5;
    for (let i = 1; i <= 7; i += 1) {
      if (i === 4) continue;
      const ang = (i / 8) * Math.PI;
      const v = new THREE.Mesh(voussoirGeo, moorish && i % 2 === 1 ? getArenaMaterial("bazaarCarpet") : mat);
      v.position.set(Math.cos(ang) * midR, springY + Math.sin(ang) * midR, 0);
      v.rotation.z = ang - Math.PI * 0.5;
      v.castShadow = true;
      grp.add(v);
    }
  }

  // Moorish turquoise & gold geometric tile spandrel medallions
  if (moorish) {
    const tileMat = new THREE.MeshStandardMaterial({ color: 0x0ea5e9, emissive: 0x0369a1, emissiveIntensity: 0.25, roughness: 0.35 });
    const brassMat = getArenaMaterial("brass");
    for (const sx of [-1, 1]) {
      const med = new THREE.Mesh(new THREE.OctahedronGeometry(0.22, 0), tileMat);
      med.scale.set(1, 1, 0.35);
      med.position.set(sx * (outerR * 0.68), springY + outerR * 0.58, depth * 0.5 + 0.02);
      const rim = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.03, 6, 12), brassMat);
      rim.position.copy(med.position);
      grp.add(med, rim);
    }
  }

  const key = new THREE.Mesh(makeBeveledBoxGeo(0.6, 0.8, depth + 0.2, 0.035, 1.2), mat);
  key.position.set(0, springY + (gothic ? outerR * 1.13 : outerR - 0.18), 0);
  key.castShadow = true;
  grp.add(key);

  if (ivy) {
    const ivyMat = getArenaMaterial("topiaryHedge");
    for (const [ix, iy, sc] of [[-outerR * 0.72, springY + 0.55, 0.46], [outerR * 0.68, springY + 0.85, 0.38], [-outerR * 0.85, 1.2, 0.35]]) {
      const clump = new THREE.Mesh(makeDisplacedBoulderGeo(Math.round(Math.abs(ix * 31 + iy * 17)), sc * 1.1, sc * 0.85, depth * 0.62, 1), ivyMat);
      clump.position.set(ix, iy, 0);
      grp.add(clump);
    }
  }

  if (lanterns) {
    const lanternGlassMat = new THREE.MeshStandardMaterial({
      color: 0xffebb3,
      emissive: 0xff9f2e,
      emissiveIntensity: 1.55,
      roughness: 0.2
    });
    const armGeo = makeBeveledBoxGeo(0.08, 0.08, 0.4, 0.015, 0.8);
    const braceGeo = new THREE.TorusGeometry(0.14, 0.018, 6, 12, Math.PI);
    const cageGeo = new THREE.CylinderGeometry(0.135, 0.105, 0.3, 6);
    const capLanternGeo = new THREE.ConeGeometry(0.175, 0.14, 6);
    const haloTex = getGlowOrbTexture();

    for (const sx of [-1, 1]) {
      const px = sx * (width * 0.5 - pillarW * 0.5);
      const arm = new THREE.Mesh(armGeo, ironMat);
      arm.position.set(px, springY - 0.34, depth * 0.5 + 0.18);
      const scroll = new THREE.Mesh(braceGeo, ironMat);
      scroll.rotation.y = Math.PI * 0.5;
      scroll.position.set(px, springY - 0.22, depth * 0.5 + 0.16);
      const glass = new THREE.Mesh(cageGeo, lanternGlassMat);
      glass.position.set(px, springY - 0.52, depth * 0.5 + 0.32);
      const roof = new THREE.Mesh(capLanternGeo, ironMat);
      roof.position.set(px, springY - 0.33, depth * 0.5 + 0.32);
      const halo = new THREE.Sprite(
        new THREE.SpriteMaterial({
          map: haloTex,
          color: 0xffb347,
          transparent: true,
          opacity: 0.48,
          blending: THREE.AdditiveBlending,
          depthWrite: false
        })
      );
      halo.position.copy(glass.position);
      halo.scale.set(0.85, 0.85, 1);
      grp.add(arm, scroll, glass, roof, halo);
    }
  }

  if (portcullis) {
    const barGeo = new THREE.CylinderGeometry(0.042, 0.042, height * 0.58, 8);
    const spikeGeo = new THREE.ConeGeometry(0.06, 0.18, 6);
    const barCount = Math.max(3, Math.floor((innerR * 2) / 0.44));
    for (let i = 0; i < barCount; i += 1) {
      const bx = -innerR + 0.26 + (i / Math.max(1, barCount - 1)) * (innerR * 2 - 0.52);
      const b = new THREE.Mesh(barGeo, ironMat);
      b.position.set(bx, height * 0.68, 0);
      b.castShadow = true;
      const sp = new THREE.Mesh(spikeGeo, ironMat);
      sp.position.set(bx, height * 0.39 - 0.06, 0);
      sp.rotation.x = Math.PI;
      grp.add(b, sp);
    }
    const crossGeo = new THREE.CylinderGeometry(0.04, 0.04, innerR * 2, 8).rotateZ(Math.PI / 2);
    for (const cy of [height * 0.46, height * 0.66, height * 0.84]) {
      const c = new THREE.Mesh(crossGeo, ironMat);
      c.position.y = cy;
      grp.add(c);
    }
  }
  return grp;
}

export function buildUpgradedExteriorHorizon({
  groundHex = "#5d824b",
  ridgeHex = "#48684e",
  farHex = "#6c879e",
  waterHex = null,
  snowPeaks = false,
  biome = "default",
  innerRadius = 24
} = {}) {
  const grp = new THREE.Group();
  const scale = Math.max(1, innerRadius / 32);
  const outerApron = Math.max(195, innerRadius + 230);
  const apron = new THREE.Mesh(
    new THREE.RingGeometry(innerRadius, outerApron, 52).rotateX(-Math.PI / 2),
    new THREE.MeshStandardMaterial({
      color: new THREE.Color(waterHex || groundHex),
      roughness: waterHex ? 0.16 : 0.92,
      metalness: waterHex ? 0.22 : 0
    })
  );
  apron.position.y = -0.35;
  apron.receiveShadow = true;
  grp.add(apron);

  const rNear = Math.max(46, innerRadius + 22);
  const rFar = Math.max(86, innerRadius + 74);
  const layers = [
    { r: rNear, count: 20, hMin: 5.5 * scale, hMax: 10.5 * scale, col: ridgeHex, w: 13.5 * scale },
    { r: rFar, count: 24, hMin: 11.5 * scale, hMax: 23.0 * scale, col: farHex, w: 22.0 * scale }
  ];
  layers.forEach((layer, li) => {
    const rng = makePropRng(409 + li * 77);
    const mat = new THREE.MeshStandardMaterial({ color: new THREE.Color(layer.col), roughness: 0.9 });
    const snowMat = snowPeaks ? getArenaMaterial("alpineSnow") : null;
    for (let i = 0; i < layer.count; i += 1) {
      const a = (i / layer.count) * Math.PI * 2 + rng() * 0.18;
      const h = layer.hMin + rng() * (layer.hMax - layer.hMin);
      const geo = makeDisplacedBoulderGeo(800 + li * 50 + i, layer.w, h, layer.w * 0.86, 2);
      const m = new THREE.Mesh(geo, mat);
      m.position.set(Math.cos(a) * layer.r, -1.2, Math.sin(a) * layer.r);
      m.rotation.y = a + rng() * 0.8;
      grp.add(m);
      if (snowMat && li === 1 && h > 13.5 * scale) {
        const cap = new THREE.Mesh(makeDisplacedBoulderGeo(950 + i, layer.w * 0.45, h * 0.38, layer.w * 0.42, 2), snowMat);
        cap.position.set(Math.cos(a) * layer.r, h * 0.5, Math.sin(a) * layer.r);
        grp.add(cap);
      }
    }
  });

  // Biome-specific distant architectural & natural horizon landmarks
  const silMat = new THREE.MeshStandardMaterial({ color: new THREE.Color(farHex).multiplyScalar(0.82), roughness: 0.88 });
  const rLandmark = Math.max(68, innerRadius + 46);
  if (biome === "castle") {
    for (const ang of [0.55, 2.35, 4.15]) {
      const cx = Math.cos(ang) * rLandmark;
      const cz = Math.sin(ang) * rLandmark;
      const keep = new THREE.Mesh(new THREE.BoxGeometry(8 * scale, 14 * scale, 8 * scale), silMat);
      keep.position.set(cx, 7 * scale, cz);
      grp.add(keep);
      for (const [tx, tz] of [[-4 * scale, -4 * scale], [4 * scale, 4 * scale]]) {
        const tur = new THREE.Mesh(new THREE.CylinderGeometry(1.5 * scale, 1.6 * scale, 17 * scale, 10), silMat);
        tur.position.set(cx + tx, 8.5 * scale, cz + tz);
        const spire = new THREE.Mesh(new THREE.ConeGeometry(2.0 * scale, 5.0 * scale, 10), silMat);
        spire.position.set(cx + tx, 19.5 * scale, cz + tz);
        grp.add(tur, spire);
      }
    }
  } else if (biome === "volcano") {
    const volcMat = new THREE.MeshStandardMaterial({ color: 0x261816, roughness: 0.92 });
    const calderaMat = new THREE.MeshStandardMaterial({ color: 0xff6b1a, emissive: 0xff4500, emissiveIntensity: 2.2 });
    const vDist = Math.max(88, innerRadius + 58);
    const cone = new THREE.Mesh(new THREE.CylinderGeometry(8 * scale, 36 * scale, 34 * scale, 20, 1), volcMat);
    cone.position.set(-vDist * 0.55, 15.5 * scale, -vDist * 0.85);
    const glowRim = new THREE.Mesh(new THREE.TorusGeometry(7.6 * scale, 1.2 * scale, 8, 20).rotateX(Math.PI / 2), calderaMat);
    glowRim.position.set(-vDist * 0.55, 32.5 * scale, -vDist * 0.85);
    grp.add(cone, glowRim);
  } else if (biome === "abbey") {
    for (const ang of [1.1, 3.8]) {
      const spire = new THREE.Mesh(new THREE.CylinderGeometry(0.45 * scale, 3.0 * scale, 24 * scale, 6), silMat);
      spire.position.set(Math.cos(ang) * (rLandmark - 4), 11 * scale, Math.sin(ang) * (rLandmark - 4));
      grp.add(spire);
    }
  }
  return grp;
}

/* ========================================================================= */
/* Biome-Specific Hero Props & Architectural Landmarks                       */
/* ========================================================================= */

export function addWroughtIronFence(builder, x0, z0, x1, z1, { height = 1.85, stoneMatName = "manorStone" } = {}) {
  const ironMat = getArenaMaterial("wroughtIron");
  const stoneMat = getArenaMaterial(stoneMatName);
  const dx = x1 - x0;
  const dz = z1 - z0;
  const len = Math.hypot(dx, dz);
  const ry = Math.atan2(dx, dz);
  const mx = (x0 + x1) * 0.5;
  const mz = (z0 + z1) * 0.5;

  const grp = new THREE.Group();
  grp.position.set(mx, 0, mz);
  grp.rotation.y = ry;

  // Low carved stone curb + end masonry piers
  const curb = new THREE.Mesh(builder.track(makeBeveledBoxGeo(0.36, 0.28, len, 0.03, 1.4)), stoneMat);
  curb.position.y = 0.14;
  curb.receiveShadow = true;
  grp.add(curb);

  const pierGeo = builder.track(makeBeveledBoxGeo(0.58, height + 0.18, 0.58, 0.04, 1.2));
  const capGeo = builder.track(new THREE.SphereGeometry(0.22, 10, 8));
  for (const endZ of [-len * 0.5, len * 0.5]) {
    const pier = new THREE.Mesh(pierGeo, stoneMat);
    pier.position.set(0, (height + 0.18) * 0.5, endZ);
    pier.castShadow = true;
    const ball = new THREE.Mesh(capGeo, stoneMat);
    ball.position.set(0, height + 0.34, endZ);
    grp.add(pier, ball);
  }

  // Horizontal forged rails + vertical iron pickets with spear finials
  const railGeo = builder.track(makeBeveledBoxGeo(0.08, 0.07, Math.max(0.2, len - 0.5), 0.01, 1.0));
  for (const hy of [0.42, height - 0.24]) {
    const r = new THREE.Mesh(railGeo, ironMat);
    r.position.y = hy;
    grp.add(r);
  }

  const picketCount = Math.max(3, Math.floor((len - 0.8) / 0.38));
  const barGeo = builder.track(new THREE.CylinderGeometry(0.026, 0.026, height - 0.3, 6));
  const tipGeo = builder.track(new THREE.ConeGeometry(0.052, 0.16, 4));
  for (let i = 0; i < picketCount; i += 1) {
    const pz = -((len - 0.9) * 0.5) + (i / Math.max(1, picketCount - 1)) * (len - 0.9);
    const bar = new THREE.Mesh(barGeo, ironMat);
    bar.position.set(0, 0.28 + (height - 0.3) * 0.5, pz);
    bar.castShadow = true;
    const tip = new THREE.Mesh(tipGeo, ironMat);
    tip.position.set(0, height + 0.05, pz);
    grp.add(bar, tip);
  }

  builder.group.add(grp);
  const cos = Math.abs(Math.cos(ry));
  const sin = Math.abs(Math.sin(ry));
  builder.addCollider(mx, mz, (0.4 * cos + len * sin) * 0.5, (0.4 * sin + len * cos) * 0.5, height + 0.2);
  builder.addCover(mx, mz, Math.max(2.2, len * 0.4));
}

export function addFestiveBuntingSpan(builder, p0, p1, { colors = ["#f59e0b", "#0ea5e9", "#ef4444", "#fde047"], sag = 0.55 } = {}) {
  const [x0, y0, z0] = p0;
  const [x1, y1, z1] = p1;
  const pts = [];
  const steps = 12;
  for (let i = 0; i <= steps; i += 1) {
    const u = i / steps;
    pts.push([
      x0 + (x1 - x0) * u,
      y0 + (y1 - y0) * u - Math.sin(u * Math.PI) * sag,
      z0 + (z1 - z0) * u
    ]);
  }
  const ropeMat = getArenaMaterial("nordicTimber");
  const rope = new THREE.Mesh(builder.track(makeTaperedCurveTrunkGeo(pts, 0.022, 0.022, 5, 14)), ropeMat);
  builder.group.add(rope);

  const flagShape = new THREE.Shape();
  flagShape.moveTo(-0.16, 0);
  flagShape.lineTo(0.16, 0);
  flagShape.lineTo(0, -0.36);
  flagShape.closePath();
  const flagGeo = builder.track(new THREE.ShapeGeometry(flagShape, 2));
  const mats = colors.map((hex) =>
    builder.track(
      applyWindSway(
        new THREE.MeshStandardMaterial({ color: new THREE.Color(hex), roughness: 0.72, side: THREE.DoubleSide }),
        { amp: 0.06, freq: 2.8, yBias: -0.4 }
      )
    )
  );
  const yaw = Math.atan2(x1 - x0, z1 - z0) + Math.PI * 0.5;
  for (let i = 1; i < steps; i += 1) {
    const [fx, fy, fz] = pts[i];
    const f = new THREE.Mesh(flagGeo, mats[i % mats.length]);
    f.position.set(fx, fy - 0.01, fz);
    f.rotation.y = yaw;
    builder.group.add(f);
  }
}

export function buildMarketFlowerCart(builder, x, z, rotY = 0) {
  const grp = new THREE.Group();
  grp.position.set(x, 0, z);
  grp.rotation.y = rotY;
  const wood = getArenaMaterial("timberPlank");
  const darkWood = getArenaMaterial("nordicTimber");
  const iron = getArenaMaterial("wroughtIron");
  const cloth = getArenaMaterial("stripedWarm", { side: THREE.DoubleSide });
  const foliage = getArenaMaterial("topiaryHedge");

  // Cart bed, slatted side rails & front handles
  const bed = new THREE.Mesh(builder.track(makeBeveledBoxGeo(2.3, 0.16, 1.38, 0.025, 1.2)), wood);
  bed.position.y = 0.68;
  bed.castShadow = true;
  grp.add(bed);
  for (const sz of [-0.64, 0.64]) {
    const side = new THREE.Mesh(builder.track(makeBeveledBoxGeo(2.26, 0.28, 0.08, 0.015, 1.0)), wood);
    side.position.set(0, 0.88, sz);
    grp.add(side);
    const handle = new THREE.Mesh(builder.track(new THREE.CylinderGeometry(0.035, 0.035, 0.85, 6).rotateZ(Math.PI / 2)), darkWood);
    handle.position.set(1.48, 0.66, sz * 0.75);
    grp.add(handle);
  }
  const propLeg = new THREE.Mesh(builder.track(makeBeveledBoxGeo(0.1, 0.65, 0.1, 0.015, 0.8)), darkWood);
  propLeg.position.set(1.05, 0.33, 0);
  grp.add(propLeg);

  // Spoked wooden wheels with iron rims
  const rimGeo = builder.track(new THREE.TorusGeometry(0.42, 0.048, 8, 20));
  const tireGeo = builder.track(new THREE.TorusGeometry(0.45, 0.018, 6, 20));
  const spokeGeo = builder.track(new THREE.CylinderGeometry(0.02, 0.02, 0.82, 6));
  for (const wz of [-0.74, 0.74]) {
    const wGrp = new THREE.Group();
    wGrp.position.set(-0.35, 0.45, wz);
    wGrp.add(new THREE.Mesh(rimGeo, darkWood), new THREE.Mesh(tireGeo, iron));
    for (let s = 0; s < 4; s += 1) {
      const sp = new THREE.Mesh(spokeGeo, wood);
      sp.rotation.z = (s * Math.PI) / 4;
      wGrp.add(sp);
    }
    grp.add(wGrp);
  }

  // Overflowing flower bouquet crates + miniature striped canopy
  const bloomColors = [0xf43f5e, 0xfacc15, 0xa855f7, 0xfb923c, 0x38bdf8];
  const bloomGeo = builder.track(new THREE.DodecahedronGeometry(0.11, 0));
  for (let bx = -0.68; bx <= 0.68; bx += 0.68) {
    const mound = new THREE.Mesh(builder.track(makeSmoothFoliageGeo(Math.round((bx + 2) * 31), 0.36, 0.25, 0.54, 14, 10)), foliage);
    mound.position.set(bx, 0.88, 0);
    grp.add(mound);
    for (let k = 0; k < 5; k += 1) {
      const bm = new THREE.Mesh(
        bloomGeo,
        builder.track(new THREE.MeshStandardMaterial({ color: bloomColors[(k + Math.round(bx + 2)) % 5], roughness: 0.55 }))
      );
      bm.position.set(bx + ((k % 2) - 0.5) * 0.24, 1.04 + (k % 2) * 0.05, (k - 2) * 0.19);
      grp.add(bm);
    }
  }

  const poleGeo = builder.track(new THREE.CylinderGeometry(0.032, 0.032, 1.25, 6));
  for (const [px, pz] of [[-0.98, -0.58], [0.98, -0.58], [-0.98, 0.58], [0.98, 0.58]]) {
    const p = new THREE.Mesh(poleGeo, darkWood);
    p.position.set(px, 1.38, pz);
    grp.add(p);
  }
  const roof = new THREE.Mesh(builder.track(makeBeveledBoxGeo(2.35, 0.12, 1.52, 0.03, 1.1)), cloth);
  roof.position.y = 2.02;
  roof.castShadow = true;
  grp.add(roof);

  builder.group.add(grp);
  builder.addCollider(x, z, 1.25, 0.85, 2.1);
  builder.addCover(x, z, 2.2);
}

export function buildGuildNoticeboard(builder, x, z, rotY = 0) {
  const grp = new THREE.Group();
  grp.position.set(x, 0, z);
  grp.rotation.y = rotY;
  const darkWood = getArenaMaterial("nordicTimber");
  const wood = getArenaMaterial("timberPlank");
  const brass = getArenaMaterial("brass");

  const postGeo = builder.track(makeBeveledBoxGeo(0.16, 2.35, 0.16, 0.02, 1.0));
  for (const sx of [-0.95, 0.95]) {
    const p = new THREE.Mesh(postGeo, darkWood);
    p.position.set(sx, 1.18, 0);
    p.castShadow = true;
    grp.add(p);
  }
  const board = new THREE.Mesh(builder.track(makeBeveledBoxGeo(1.82, 1.12, 0.12, 0.02, 1.2)), wood);
  board.position.y = 1.52;
  board.castShadow = true;
  const roofL = new THREE.Mesh(builder.track(makeBeveledBoxGeo(2.24, 0.1, 0.52, 0.02, 1.0)), darkWood);
  roofL.position.set(0, 2.34, 0.16);
  roofL.rotation.x = 0.35;
  const roofR = new THREE.Mesh(builder.track(makeBeveledBoxGeo(2.24, 0.1, 0.52, 0.02, 1.0)), darkWood);
  roofR.position.set(0, 2.34, -0.16);
  roofR.rotation.x = -0.35;
  grp.add(board, roofL, roofR);

  // Pinned parchment flyers & crimson wax seals
  const paperMat = builder.track(new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.85 }));
  const sealMat = builder.track(new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.4 }));
  const paperGeo = builder.track(new THREE.PlaneGeometry(0.36, 0.46));
  const sealGeo = builder.track(new THREE.CylinderGeometry(0.035, 0.035, 0.02, 8).rotateX(Math.PI / 2));
  for (const [fx, fy, rot] of [[-0.52, 1.58, 0.06], [0.02, 1.5, -0.05], [0.54, 1.6, 0.04]]) {
    const flyer = new THREE.Mesh(paperGeo, paperMat);
    flyer.position.set(fx, fy, 0.07);
    flyer.rotation.z = rot;
    const seal = new THREE.Mesh(sealGeo, sealMat);
    seal.position.set(fx + 0.08, fy - 0.14, 0.08);
    grp.add(flyer, seal);
  }
  const bell = new THREE.Mesh(builder.track(new THREE.ConeGeometry(0.11, 0.18, 10)), brass);
  bell.position.set(1.08, 2.05, 0);
  grp.add(bell);

  builder.group.add(grp);
  builder.addCollider(x, z, 1.08, 0.35, 2.4);
  builder.addCover(x, z, 1.9);
}

export function addLotusLilyPads(builder, coords = []) {
  const padMat = builder.track(new THREE.MeshStandardMaterial({ color: 0x2d733e, roughness: 0.64 }));
  const petalMat = builder.track(
    new THREE.MeshStandardMaterial({ color: 0xfbcfe8, emissive: 0xf472b6, emissiveIntensity: 0.28, roughness: 0.45 })
  );
  const coreMat = builder.track(new THREE.MeshStandardMaterial({ color: 0xfacc15, emissive: 0xf59e0b, emissiveIntensity: 0.45 }));
  const padGeo = builder.track(new THREE.CylinderGeometry(0.6, 0.58, 0.032, 18, 1, false, 0.22, Math.PI * 1.86));
  const petalGeo = builder.track(new THREE.ConeGeometry(0.075, 0.22, 5));
  const pads = [];

  coords.forEach(([lx, lz], idx) => {
    const grp = new THREE.Group();
    grp.position.set(lx, -0.048, lz);
    grp.rotation.y = idx * 1.3;
    const pad = new THREE.Mesh(padGeo, padMat);
    pad.receiveShadow = true;
    grp.add(pad);

    if (idx % 2 === 0) {
      const lotus = new THREE.Group();
      lotus.position.set(0.08, 0.03, 0.05);
      for (let p = 0; p < 7; p += 1) {
        const a = (p / 7) * Math.PI * 2;
        const pet = new THREE.Mesh(petalGeo, petalMat);
        pet.position.set(Math.cos(a) * 0.09, 0.06, Math.sin(a) * 0.09);
        pet.rotation.z = -Math.cos(a) * 0.68;
        pet.rotation.x = Math.sin(a) * 0.68;
        lotus.add(pet);
      }
      const core = new THREE.Mesh(builder.track(new THREE.SphereGeometry(0.055, 8, 6)), coreMat);
      core.position.y = 0.06;
      lotus.add(core);
      grp.add(lotus);
    }
    builder.group.add(grp);
    pads.push({ grp, baseY: -0.048, ph: idx * 1.15 });
  });

  builder.animators.push((_dt, t) => {
    for (const p of pads) {
      p.grp.position.y = p.baseY + Math.sin(t * 1.6 + p.ph) * 0.015;
      p.grp.rotation.z = Math.sin(t * 1.2 + p.ph) * 0.035;
    }
  });
}

export function buildAbbeyCandleAltar(builder, x, y, z) {
  const grp = new THREE.Group();
  grp.position.set(x, y, z);
  const stoneMat = getArenaMaterial("manorStone");
  const clothMat = getArenaMaterial("bazaarCarpet");

  const plinth = new THREE.Mesh(builder.track(makeBeveledBoxGeo(2.4, 0.24, 1.35, 0.03, 1.3)), stoneMat);
  plinth.position.y = 0.12;
  const block = new THREE.Mesh(builder.track(makeBeveledBoxGeo(1.95, 0.74, 0.96, 0.04, 1.3)), stoneMat);
  block.position.y = 0.6;
  block.castShadow = true;
  const runner = new THREE.Mesh(builder.track(makeBeveledBoxGeo(0.75, 0.78, 1.02, 0.02, 1.0)), clothMat);
  runner.position.y = 0.61;
  grp.add(plinth, block, runner);

  // Flickering wax ritual candles + glowing halos
  const waxMat = builder.track(new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.6 }));
  const flameMat = builder.track(new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xfbbf24, emissiveIntensity: 2.2 }));
  const candleGeo = builder.track(new THREE.CylinderGeometry(0.045, 0.055, 0.28, 8));
  const flameGeo = builder.track(new THREE.ConeGeometry(0.035, 0.11, 6));

  for (const [cx, cz, hSc] of [[-0.68, -0.22, 1.0], [-0.52, 0.2, 0.75], [0.68, 0.18, 1.1], [0.54, -0.24, 0.82]]) {
    const c = new THREE.Mesh(candleGeo, waxMat);
    c.scale.y = hSc;
    c.position.set(cx, 0.97 + 0.14 * hSc, cz);
    const fl = new THREE.Mesh(flameGeo, flameMat);
    fl.position.set(cx, 0.97 + 0.28 * hSc + 0.05, cz);
    grp.add(c, fl);
  }

  const pool = createGroundLightPool({ colorHex: "#fbbf24", radius: 2.5, opacity: 0.26, y: 0.025, track: (o) => builder.track(o) });
  grp.add(pool.mesh);

  builder.group.add(grp);
  builder.addCollider(x, z, 1.15, 0.68, y + 1.25);
  builder.addCover(x, z, 2.1);
}

export function buildFallenBellMonument(builder, x, z) {
  const grp = new THREE.Group();
  grp.position.set(x, 0, z);
  const stoneMat = getArenaMaterial("charredAshlar");
  const brassMat = getArenaMaterial("brass");
  const darkWood = getArenaMaterial("nordicTimber");
  const ironMat = getArenaMaterial("wroughtIron");

  // Shattered stone plinth & charred timber bell-yoke beam
  const rubbleBase = new THREE.Mesh(builder.track(makeDisplacedBoulderGeo(499, 1.35, 0.36, 1.25, 1)), stoneMat);
  rubbleBase.position.y = 0.12;
  rubbleBase.receiveShadow = true;
  const yoke = new THREE.Mesh(builder.track(makeBeveledBoxGeo(1.85, 0.28, 0.32, 0.03, 1.1)), darkWood);
  yoke.position.set(-0.22, 1.18, -0.15);
  yoke.rotation.z = 0.38;
  yoke.rotation.y = 0.4;
  yoke.castShadow = true;
  grp.add(rubbleBase, yoke);

  // Monumental bronze bell with crown loops & forged iron clapper
  const bellPts = [
    [0, 1.34], [0.24, 1.3], [0.5, 0.96], [0.66, 0.38], [0.88, 0.06],
    [0.8, 0], [0.58, 0.35], [0.4, 0.88], [0, 1.14]
  ].map(([rx, ry]) => new THREE.Vector2(rx, ry));
  const bell = new THREE.Mesh(builder.track(applyWorldBoxUVs(new THREE.LatheGeometry(bellPts, 24), 1.0)), brassMat);
  bell.position.set(0.05, 0.62, 0);
  bell.rotation.z = 1.06;
  bell.rotation.y = 0.4;
  bell.castShadow = true;
  const clapper = new THREE.Mesh(builder.track(new THREE.SphereGeometry(0.14, 10, 8)), ironMat);
  clapper.position.set(0.55, 0.34, 0.22);
  grp.add(bell, clapper);

  const smoke = createSteamPlume({
    count: 7,
    height: 2.5,
    spread: 0.28,
    baseSize: 0.45,
    endSize: 1.35,
    colorHex: "#78716c",
    opacity: 0.3,
    speed: 0.42,
    driftX: 0.18,
    track: (o) => builder.track(o)
  });
  smoke.group.position.set(0, 0.85, 0);
  grp.add(smoke.group);
  builder.animators.push(smoke.update);

  builder.group.add(grp);
  builder.addCollider(x, z, 1.05, 1.05, 1.55);
  builder.addCover(x, z, 2.2);
}

export function buildVolcanicGuardianTotem(builder, x, z, rotY = 0) {
  const grp = new THREE.Group();
  grp.position.set(x, 0, z);
  grp.rotation.y = rotY;
  const basaltMat = getArenaMaterial("basalt");
  const emberMat = builder.track(new THREE.MeshStandardMaterial({ color: 0xffd166, emissive: 0xff5500, emissiveIntensity: 2.1 }));

  // Tiered carved totem body + overhanging brow ridge + geometric carved fangs
  const plinth = new THREE.Mesh(builder.track(makeBeveledBoxGeo(1.32, 0.38, 1.32, 0.04, 1.2)), basaltMat);
  plinth.position.y = 0.19;
  const pillar = new THREE.Mesh(builder.track(makeBeveledBoxGeo(1.02, 2.75, 1.02, 0.05, 1.3)), basaltMat);
  pillar.position.y = 1.72;
  pillar.castShadow = true;
  const brow = new THREE.Mesh(builder.track(makeBeveledBoxGeo(1.26, 0.24, 0.36, 0.03, 1.0)), basaltMat);
  brow.position.set(0, 2.42, 0.44);
  const jaw = new THREE.Mesh(builder.track(makeBeveledBoxGeo(1.16, 0.22, 0.3, 0.03, 1.0)), basaltMat);
  jaw.position.set(0, 1.56, 0.42);
  grp.add(plinth, pillar, brow, jaw);

  for (const ex of [-0.24, 0.24]) {
    const eye = new THREE.Mesh(builder.track(new THREE.OctahedronGeometry(0.11, 0)), emberMat);
    eye.position.set(ex, 2.16, 0.52);
    grp.add(eye);
  }
  const mouthGlow = new THREE.Mesh(builder.track(makeBeveledBoxGeo(0.56, 0.16, 0.08, 0.01, 0.8)), emberMat);
  mouthGlow.position.set(0, 1.78, 0.5);
  grp.add(mouthGlow);

  // Crown fire-bowl with volumetric shader flame
  const crownBowl = new THREE.Mesh(builder.track(new THREE.CylinderGeometry(0.52, 0.36, 0.26, 10)), basaltMat);
  crownBowl.position.y = 3.22;
  const flame = createFlamePlume({ width: 0.76, height: 1.15, seed: x * 3.1, track: (o) => builder.track(o) });
  flame.position.y = 3.28;
  grp.add(crownBowl, flame);

  builder.group.add(grp);
  builder.addCollider(x, z, 0.65, 0.65, 3.4);
  builder.addCover(x, z, 2.1);
}

export function buildCanopyTreehouseCrown(builder, x, y, z, radius, clothKind = "stripedWarm") {
  const grp = new THREE.Group();
  grp.position.set(x, y, z);
  const darkWood = getArenaMaterial("nordicTimber");
  const clothMat = getArenaMaterial(clothKind, { side: THREE.DoubleSide });
  const glowMat = builder.track(new THREE.MeshStandardMaterial({ color: 0xfef08a, emissive: 0xf59e0b, emissiveIntensity: 1.5 }));

  // Elevated canopy pavilion canopy roof & warm lantern garland wrapping the upper trunk above player head height
  const roofH = 1.65;
  const roof = new THREE.Mesh(builder.track(new THREE.ConeGeometry(radius * 0.72, roofH, 10, 1, true)), clothMat);
  roof.position.y = 3.15;
  roof.castShadow = true;
  const finial = new THREE.Mesh(builder.track(new THREE.CylinderGeometry(0.95, 1.05, 0.24, 10)), darkWood);
  finial.position.y = 3.85;
  grp.add(roof, finial);

  const strutGeo = builder.track(new THREE.CylinderGeometry(0.055, 0.055, 2.45, 6));
  const orbGeo = builder.track(new THREE.SphereGeometry(0.11, 8, 6));
  for (let i = 0; i < 5; i += 1) {
    const a = (i / 5) * Math.PI * 2;
    const st = new THREE.Mesh(strutGeo, darkWood);
    st.position.set(Math.cos(a) * (radius * 0.56), 1.25, Math.sin(a) * (radius * 0.56));
    const orb = new THREE.Mesh(orbGeo, glowMat);
    orb.position.set(Math.cos(a) * (radius * 0.68), 2.28, Math.sin(a) * (radius * 0.68));
    grp.add(st, orb);
  }
  builder.group.add(grp);
}

export function buildGothicManorLandmark(builder, zPos = -21) {
  const manorMat = getArenaMaterial("manorStone");
  const darkWood = getArenaMaterial("nordicTimber");
  const ironMat = getArenaMaterial("wroughtIron");
  const winMat = builder.track(new THREE.MeshStandardMaterial({ color: 0xffe8a3, emissive: 0xffa730, emissiveIntensity: 1.65 }));
  const grp = new THREE.Group();
  grp.position.set(0, 0, zPos);

  // Main manor hall + projecting central gable tower + corner quoins
  builder.addBoxProp(15.2, 6.4, 3.6, manorMat, 0, 3.2, zPos, { cover: true });
  const centerBay = new THREE.Mesh(builder.track(makeBeveledBoxGeo(4.4, 7.6, 1.15, 0.04, 1.5)), manorMat);
  centerBay.position.set(0, 3.8, 1.95);
  centerBay.castShadow = true;
  grp.add(centerBay);

  const mainRoof = new THREE.Mesh(builder.track(new THREE.ConeGeometry(9.4, 3.4, 4)), darkWood);
  mainRoof.position.set(0, 7.9, 0);
  mainRoof.rotation.y = Math.PI / 4;
  mainRoof.scale.set(1.26, 1, 0.46);
  const spireRoof = new THREE.Mesh(builder.track(new THREE.ConeGeometry(3.2, 2.8, 4)), darkWood);
  spireRoof.position.set(0, 8.95, 1.95);
  spireRoof.rotation.y = Math.PI / 4;
  grp.add(mainRoof, spireRoof);

  // Tall stone chimney + billowing twilight hearth smoke
  const chimney = new THREE.Mesh(builder.track(makeBeveledBoxGeo(1.05, 3.6, 1.05, 0.03, 1.2)), manorMat);
  chimney.position.set(5.2, 8.1, -0.4);
  grp.add(chimney);
  const smoke = createSteamPlume({
    count: 9,
    height: 3.6,
    spread: 0.42,
    baseSize: 0.55,
    endSize: 1.95,
    colorHex: "#cbd5e1",
    opacity: 0.34,
    speed: 0.36,
    driftX: 0.25,
    track: (o) => builder.track(o)
  });
  smoke.group.position.set(5.2, 9.9, -0.4);
  grp.add(smoke.group);
  builder.animators.push(smoke.update);

  // Wrought-iron Juliet balcony + gothic arched glowing mullioned windows
  const balcFloor = new THREE.Mesh(builder.track(makeBeveledBoxGeo(2.8, 0.18, 0.85, 0.02, 1.0)), manorMat);
  balcFloor.position.set(0, 2.85, 2.82);
  const balcRail = new THREE.Mesh(builder.track(makeBeveledBoxGeo(2.7, 0.72, 0.08, 0.015, 0.8)), ironMat);
  balcRail.position.set(0, 3.28, 3.2);
  grp.add(balcFloor, balcRail);

  const winGeo = builder.track(makeBeveledBoxGeo(1.18, 1.95, 0.16, 0.02, 1.0));
  const mullGeo = builder.track(makeBeveledBoxGeo(0.08, 2.0, 0.2, 0.01, 0.8));
  for (const [wx, wy, wz] of [[-4.8, 3.35, 1.82], [4.8, 3.35, 1.82], [-4.8, 1.35, 1.82], [4.8, 1.35, 1.82], [0, 4.45, 2.55]]) {
    const w = new THREE.Mesh(winGeo, winMat);
    w.position.set(wx, wy, wz);
    const m = new THREE.Mesh(mullGeo, ironMat);
    m.position.set(wx, wy, wz + 0.02);
    grp.add(w, m);
  }
  builder.group.add(grp);
}
