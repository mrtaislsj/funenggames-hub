// Class Playground - High-Craft Multi-Part 3D Outdoor World Asset & Street-Furniture Library
// Provides 16 distinct biome-themed architectural, town, village, harbor, desert, gothic, volcanic, and glade landmarks
// plus flagstone road ribbons so every arena district feels richly populated, varied, and lived-in.
// Strictly ZERO emojis, ZERO SVG, and ZERO external trademarked game references.

import * as THREE from "three";
import { createFlamePlume, createGroundLightPool } from "./pg-arena-fx.js";

export function addWishingWell(b, x, z, { stoneMatName = "limestone", roofMatName = "terracotta" } = {}) {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  const stone = b.mat(stoneMatName);
  const wood = b.mat("nordicTimber");
  const roofMat = b.mat(roofMatName);
  const iron = b.mat("wroughtIron");

  const base = new THREE.Mesh(b.track(b.applyUVs(new THREE.CylinderGeometry(1.18, 1.28, 0.92, 16, 1, true), 1.4)), stone);
  base.position.y = 0.46;
  base.castShadow = true;
  const coping = new THREE.Mesh(b.track(new THREE.TorusGeometry(1.18, 0.14, 8, 20).rotateX(Math.PI / 2)), stone);
  coping.position.y = 0.92;
  const waterDisc = new THREE.Mesh(
    b.track(new THREE.CircleGeometry(1.06, 16).rotateX(-Math.PI / 2)),
    b.track(new THREE.MeshStandardMaterial({ color: 0x0ea5e9, roughness: 0.15, metalness: 0.1 }))
  );
  waterDisc.position.y = 0.55;
  g.add(base, coping, waterDisc);

  for (const sx of [-1.04, 1.04]) {
    const post = new THREE.Mesh(b.track(b.makeBeveledBox(0.18, 1.85, 0.18, 0.02, 1.2)), wood);
    post.position.set(sx, 1.65, 0);
    post.castShadow = true;
    g.add(post);
  }
  const axle = new THREE.Mesh(b.track(new THREE.CylinderGeometry(0.08, 0.08, 2.25, 10).rotateZ(Math.PI / 2)), wood);
  axle.position.y = 2.15;
  const crank = new THREE.Mesh(b.track(b.makeBeveledBox(0.08, 0.42, 0.08, 0.01, 0.8)), iron);
  crank.position.set(1.22, 2.0, 0);
  const rope = new THREE.Mesh(
    b.track(new THREE.CylinderGeometry(0.025, 0.025, 0.95, 6)),
    b.track(new THREE.MeshStandardMaterial({ color: 0xc29b61, roughness: 0.9 }))
  );
  rope.position.y = 1.65;
  const bucket = new THREE.Mesh(b.track(new THREE.CylinderGeometry(0.18, 0.14, 0.28, 10)), wood);
  bucket.position.y = 1.15;
  g.add(axle, crank, rope, bucket);

  for (const sz of [-1, 1]) {
    const slope = new THREE.Mesh(b.track(b.makeBeveledBox(2.65, 0.14, 1.15, 0.02, 1.4)), roofMat);
    slope.position.set(0, 2.75, sz * 0.44);
    slope.rotation.x = sz * 0.52;
    slope.castShadow = true;
    g.add(slope);
  }

  b.group.add(g);
  b.addCollider(x, z, 1.3, 1.3, 2.8);
  b.addCover(x, z, 2.4);
  return g;
}

export function addSupplyWagon(b, x, z, rotY = 0, { covered = true, clothName = "stripedWarm" } = {}) {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  g.rotation.y = rotY;
  const wood = b.mat("timberPlank");
  const darkWood = b.mat("nordicTimber");
  const iron = b.mat("wroughtIron");

  const bed = new THREE.Mesh(b.track(b.makeBeveledBox(1.85, 0.22, 3.3, 0.03, 1.4)), wood);
  bed.position.y = 0.72;
  bed.castShadow = true;
  g.add(bed);

  for (const sx of [-0.86, 0.86]) {
    const sideRail = new THREE.Mesh(b.track(b.makeBeveledBox(0.12, 0.54, 3.25, 0.02, 1.4)), darkWood);
    sideRail.position.set(sx, 1.06, 0);
    sideRail.castShadow = true;
    g.add(sideRail);
  }
  for (const sz of [-1.58, 1.58]) {
    const endRail = new THREE.Mesh(b.track(b.makeBeveledBox(1.75, 0.48, 0.12, 0.02, 1.3)), darkWood);
    endRail.position.set(0, 1.04, sz);
    g.add(endRail);
  }

  // 4 Spoked Wooden Wheels with Iron Rims
  const rimGeo = b.track(new THREE.TorusGeometry(0.46, 0.055, 7, 16).rotateY(Math.PI / 2));
  const hubGeo = b.track(new THREE.CylinderGeometry(0.1, 0.1, 0.18, 10).rotateZ(Math.PI / 2));
  const spokeGeo = b.track(new THREE.CylinderGeometry(0.025, 0.025, 0.88, 6));
  for (const sx of [-0.98, 0.98]) {
    for (const sz of [-1.05, 1.05]) {
      const wheel = new THREE.Group();
      wheel.position.set(sx, 0.51, sz);
      wheel.add(new THREE.Mesh(rimGeo, iron), new THREE.Mesh(hubGeo, darkWood));
      for (let k = 0; k < 4; k += 1) {
        const sp = new THREE.Mesh(spokeGeo, wood);
        sp.rotation.x = (k / 4) * Math.PI;
        wheel.add(sp);
      }
      g.add(wheel);
    }
  }

  // Front pulling shafts
  for (const sx of [-0.45, 0.45]) {
    const shaft = new THREE.Mesh(b.track(b.makeBeveledBox(0.1, 0.1, 1.45, 0.01, 1.0)), darkWood);
    shaft.position.set(sx, 0.58, 2.25);
    shaft.rotation.x = 0.16;
    g.add(shaft);
  }

  if (covered) {
    const hood = new THREE.Mesh(
      b.track(b.applyUVs(new THREE.CylinderGeometry(0.95, 0.95, 3.1, 14, 1, false, 0, Math.PI).rotateZ(Math.PI / 2).rotateY(Math.PI / 2), 1.6)),
      b.mat(clothName, { side: THREE.DoubleSide })
    );
    hood.position.y = 1.32;
    hood.castShadow = true;
    g.add(hood);
  } else {
    const hayMat = b.track(new THREE.MeshStandardMaterial({ color: 0xeab308, roughness: 0.86 }));
    for (const [hx, hy, hz] of [[-0.36, 1.15, -0.5], [0.36, 1.15, 0.4], [0, 1.52, -0.05]]) {
      const bale = new THREE.Mesh(b.track(new THREE.CylinderGeometry(0.38, 0.38, 0.85, 10).rotateZ(Math.PI / 2)), hayMat);
      bale.position.set(hx, hy, hz);
      g.add(bale);
    }
  }

  b.group.add(g);
  const cos = Math.abs(Math.cos(rotY));
  const sin = Math.abs(Math.sin(rotY));
  b.addCollider(x, z, cos * 1.1 + sin * 1.9, sin * 1.1 + cos * 1.9, 2.3);
  b.addCover(x, z, 2.8);
  return g;
}

export function addBlacksmithForgeProps(b, x, z, rotY = 0) {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  g.rotation.y = rotY;
  const iron = b.mat("wroughtIron");
  const wood = b.mat("oakBark");
  const plank = b.mat("timberPlank");
  const stone = b.mat("charredAshlar");

  // Oak stump + horned iron anvil
  const stump = new THREE.Mesh(b.track(new THREE.CylinderGeometry(0.42, 0.48, 0.62, 12)), wood);
  stump.position.set(-0.7, 0.31, 0);
  const anvilBase = new THREE.Mesh(b.track(b.makeBeveledBox(0.48, 0.34, 0.32, 0.03, 0.8)), iron);
  anvilBase.position.set(-0.7, 0.78, 0);
  const anvilTop = new THREE.Mesh(b.track(b.makeBeveledBox(0.72, 0.18, 0.34, 0.02, 0.8)), iron);
  anvilTop.position.set(-0.68, 0.98, 0);
  const horn = new THREE.Mesh(b.track(new THREE.ConeGeometry(0.13, 0.38, 8).rotateZ(-Math.PI / 2)), iron);
  horn.position.set(-0.18, 0.97, 0);
  anvilTop.castShadow = true;

  // Quenching water barrel
  const barrel = new THREE.Mesh(b.track(new THREE.CylinderGeometry(0.38, 0.34, 0.86, 12)), plank);
  barrel.position.set(0.65, 0.43, 0.45);
  barrel.castShadow = true;

  // Glowing coal hearth brazier
  const hearth = new THREE.Mesh(b.track(b.makeBeveledBox(1.15, 0.76, 1.05, 0.04, 1.2)), stone);
  hearth.position.set(0.55, 0.38, -0.58);
  hearth.castShadow = true;
  const coals = new THREE.Mesh(b.track(new THREE.CylinderGeometry(0.38, 0.42, 0.14, 10)), b.mat("lavaCrust"));
  coals.position.set(0.55, 0.8, -0.58);
  const flame = createFlamePlume({ width: 0.55, height: 0.75, seed: x + z, track: (o) => b.track(o) });
  flame.position.set(0.55, 0.84, -0.58);

  g.add(stump, anvilBase, anvilTop, horn, barrel, hearth, coals, flame);
  b.group.add(g);
  b.addCollider(x, z, 1.35, 1.25, 1.5);
  b.addCover(x, z, 2.3);
  return g;
}

export function addHeroStatueMonument(b, x, z, rotY = 0, { stoneMatName = "marble", obelisk = false, glowHex = "#38bdf8" } = {}) {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  g.rotation.y = rotY;
  const stone = b.mat(stoneMatName);
  const brass = b.mat("brass");

  const step1 = new THREE.Mesh(b.track(b.makeBeveledBox(2.6, 0.28, 2.6, 0.04, 1.6)), stone);
  step1.position.y = 0.14;
  const step2 = new THREE.Mesh(b.track(b.makeBeveledBox(1.85, 0.95, 1.85, 0.04, 1.5)), stone);
  step2.position.y = 0.74;
  step2.castShadow = true;
  const plaque = new THREE.Mesh(b.track(b.makeBeveledBox(0.95, 0.42, 0.08, 0.01, 0.8)), brass);
  plaque.position.set(0, 0.76, 0.94);
  g.add(step1, step2, plaque);

  if (obelisk) {
    const shaft = new THREE.Mesh(b.track(new THREE.CylinderGeometry(0.28, 0.52, 2.85, 4)), stone);
    shaft.position.y = 2.62;
    shaft.rotation.y = Math.PI / 4;
    shaft.castShadow = true;
    const tip = new THREE.Mesh(
      b.track(new THREE.ConeGeometry(0.4, 0.65, 4)),
      b.track(new THREE.MeshStandardMaterial({ color: new THREE.Color(glowHex), emissive: new THREE.Color(glowHex), emissiveIntensity: 1.1, roughness: 0.25 }))
    );
    tip.position.y = 4.35;
    tip.rotation.y = Math.PI / 4;
    g.add(shaft, tip);
  } else {
    const torso = new THREE.Mesh(b.track(new THREE.CapsuleGeometry(0.36, 0.72, 6, 12)), stone);
    torso.position.y = 1.96;
    torso.castShadow = true;
    const head = new THREE.Mesh(b.track(new THREE.SphereGeometry(0.26, 12, 10)), stone);
    head.position.y = 2.68;
    const crest = new THREE.Mesh(b.track(new THREE.ConeGeometry(0.14, 0.36, 6)), brass);
    crest.position.set(0, 2.98, -0.05);
    const shield = new THREE.Mesh(b.track(b.makeBeveledBox(0.56, 0.82, 0.12, 0.03, 0.9)), brass);
    shield.position.set(-0.44, 1.92, 0.22);
    shield.rotation.y = -0.35;
    const sword = new THREE.Mesh(b.track(b.makeBeveledBox(0.08, 1.35, 0.04, 0.01, 0.8)), brass);
    sword.position.set(0.42, 2.45, 0.18);
    g.add(torso, head, crest, shield, sword);
  }

  for (const sx of [-1.15, 1.15]) {
    for (const sz of [-1.15, 1.15]) {
      const bollard = new THREE.Mesh(b.track(new THREE.CylinderGeometry(0.08, 0.1, 0.68, 8)), brass);
      bollard.position.set(sx, 0.48, sz);
      g.add(bollard);
    }
  }

  b.group.add(g);
  b.addCollider(x, z, 1.32, 1.32, 3.8);
  b.addCover(x, z, 2.6);
  return g;
}

export function addParkGazebo(b, x, z, { stoneMatName = "whiteLimestone", roofMatName = "copperVerdigris" } = {}) {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  const stone = b.mat(stoneMatName);
  const roofMat = b.mat(roofMatName);
  const brass = b.mat("brass");

  const dais = new THREE.Mesh(b.track(b.applyUVs(new THREE.CylinderGeometry(2.85, 3.1, 0.26, 8), 1.8)), stone);
  dais.position.y = 0.13;
  dais.receiveShadow = true;
  g.add(dais);
  b.addFlatPlatform(x, z, 2.6, 2.6, 0.26, "cobblestone");

  const colGeo = b.track(new THREE.CylinderGeometry(0.14, 0.17, 2.75, 10));
  for (let i = 0; i < 6; i += 1) {
    const a = (i / 6) * Math.PI * 2;
    const px = Math.cos(a) * 2.45;
    const pz = Math.sin(a) * 2.45;
    const col = new THREE.Mesh(colGeo, stone);
    col.position.set(px, 1.62, pz);
    col.castShadow = true;
    g.add(col);
    b.addCollider(x + px, z + pz, 0.24, 0.24, 3.0);
  }

  const roof = new THREE.Mesh(b.track(b.applyUVs(new THREE.ConeGeometry(3.25, 1.55, 8), 1.6)), roofMat);
  roof.position.y = 3.75;
  roof.castShadow = true;
  const finial = new THREE.Mesh(b.track(new THREE.CylinderGeometry(0.05, 0.1, 0.65, 8)), brass);
  finial.position.y = 4.72;
  const lantern = new THREE.Mesh(
    b.track(new THREE.SphereGeometry(0.2, 10, 8)),
    b.track(new THREE.MeshStandardMaterial({ color: 0xfff3c4, emissive: 0xf59e0b, emissiveIntensity: 1.6 }))
  );
  lantern.position.y = 2.85;
  const pool = createGroundLightPool({ colorHex: "#fbbf24", radius: 2.6, opacity: 0.26, y: 0.28, track: (o) => b.track(o) });
  pool.mesh.position.y = 0.28;
  g.add(roof, finial, lantern, pool.mesh);

  b.group.add(g);
  b.addCover(x, z, 3.2);
  return g;
}

export function addArcheryRange(b, x, z, rotY = 0) {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  g.rotation.y = rotY;
  const wood = b.mat("timberPlank");
  const darkWood = b.mat("nordicTimber");

  const ringCols = [
    [0.68, 0xfef3c7],
    [0.50, 0x0284c7],
    [0.33, 0xdc2626],
    [0.16, 0xfacc15]
  ];

  for (const sx of [-1.25, 1.25]) {
    const tGrp = new THREE.Group();
    tGrp.position.set(sx, 0, 0);
    for (const lx of [-0.42, 0.42]) {
      const leg = new THREE.Mesh(b.track(b.makeBeveledBox(0.1, 1.75, 0.1, 0.01, 1.0)), darkWood);
      leg.position.set(lx, 0.84, 0.12);
      leg.rotation.z = -lx * 0.25;
      leg.rotation.x = -0.18;
      tGrp.add(leg);
    }
    const backLeg = new THREE.Mesh(b.track(b.makeBeveledBox(0.1, 1.75, 0.1, 0.01, 1.0)), darkWood);
    backLeg.position.set(0, 0.82, -0.45);
    backLeg.rotation.x = 0.35;
    tGrp.add(backLeg);

    for (let i = 0; i < ringCols.length; i += 1) {
      const [rad, hex] = ringCols[i];
      const disc = new THREE.Mesh(
        b.track(new THREE.CylinderGeometry(rad, rad, 0.08, 18).rotateX(Math.PI / 2)),
        b.track(new THREE.MeshStandardMaterial({ color: hex, roughness: 0.72 }))
      );
      disc.position.set(0, 1.18, 0.18 + i * 0.025);
      disc.castShadow = i === 0;
      tGrp.add(disc);
    }
    // Embedded arrow shaft
    const arrow = new THREE.Mesh(b.track(new THREE.CylinderGeometry(0.016, 0.016, 0.62, 6).rotateX(Math.PI / 2)), wood);
    arrow.position.set(0.06, 1.22, 0.52);
    tGrp.add(arrow);
    g.add(tGrp);
  }

  b.group.add(g);
  const cos = Math.abs(Math.cos(rotY));
  const sin = Math.abs(Math.sin(rotY));
  b.addCollider(x, z, cos * 2.0 + sin * 0.75, sin * 2.0 + cos * 0.75, 1.85);
  b.addCover(x, z, 2.5);
  return g;
}

export function addCampfireRing(b, x, z, { snow = false } = {}) {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  const rock = b.mat(snow ? "manorStone" : "craggyRock");
  const logMat = b.mat("oakBark");
  const iron = b.mat("wroughtIron");

  const stoneGeo = b.track(new THREE.DodecahedronGeometry(0.24, 0));
  for (let i = 0; i < 9; i += 1) {
    const a = (i / 9) * Math.PI * 2;
    const st = new THREE.Mesh(stoneGeo, rock);
    st.position.set(Math.cos(a) * 0.86, 0.14, Math.sin(a) * 0.86);
    st.scale.set(1.1, 0.7, 0.95);
    g.add(st);
  }

  const flame = createFlamePlume({ width: 0.75, height: 1.05, seed: x * 0.7 + z, track: (o) => b.track(o) });
  flame.position.y = 0.12;
  const glow = createGroundLightPool({ colorHex: "#fb923c", radius: 3.4, opacity: 0.36, y: 0.03, track: (o) => b.track(o) });
  g.add(flame, glow.mesh);

  // Cooking tripod + iron pot
  for (let i = 0; i < 3; i += 1) {
    const a = (i / 3) * Math.PI * 2;
    const pole = new THREE.Mesh(b.track(new THREE.CylinderGeometry(0.03, 0.04, 1.85, 6)), iron);
    pole.position.set(Math.cos(a) * 0.42, 0.86, Math.sin(a) * 0.42);
    pole.rotation.z = Math.cos(a) * 0.28;
    pole.rotation.x = -Math.sin(a) * 0.28;
    g.add(pole);
  }
  const pot = new THREE.Mesh(b.track(new THREE.SphereGeometry(0.3, 12, 10)), iron);
  pot.position.y = 0.76;
  g.add(pot);

  // 3 Split-log benches arranged around the fire
  const logGeo = b.track(new THREE.CylinderGeometry(0.22, 0.24, 1.85, 10).rotateZ(Math.PI / 2));
  for (let i = 0; i < 3; i += 1) {
    const a = (i / 3) * Math.PI * 2 + 0.4;
    const bench = new THREE.Mesh(logGeo, logMat);
    bench.position.set(Math.cos(a) * 2.1, 0.22, Math.sin(a) * 2.1);
    bench.rotation.y = -a + Math.PI / 2;
    bench.castShadow = true;
    g.add(bench);
  }

  b.group.add(g);
  b.addCollider(x, z, 1.05, 1.05, 1.7);
  b.addCover(x, z, 2.5);
  return g;
}

export function addWayfinderSignpost(b, x, z, rotY = 0) {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  g.rotation.y = rotY;
  const stone = b.mat("limestone");
  const wood = b.mat("timberPlank");
  const darkWood = b.mat("nordicTimber");

  const plinth = new THREE.Mesh(b.track(b.makeBeveledBox(0.68, 0.36, 0.68, 0.03, 1.0)), stone);
  plinth.position.y = 0.18;
  const post = new THREE.Mesh(b.track(b.makeBeveledBox(0.18, 2.85, 0.18, 0.02, 1.2)), darkWood);
  post.position.y = 1.6;
  post.castShadow = true;
  g.add(plinth, post);

  for (const [sy, ry, sx] of [[2.55, 0.3, 0.48], [2.22, -0.75, -0.45], [1.9, 1.15, 0.42]]) {
    const board = new THREE.Mesh(b.track(b.makeBeveledBox(1.15, 0.22, 0.07, 0.015, 1.0)), wood);
    board.position.set(Math.cos(ry) * sx, sy, -Math.sin(ry) * sx);
    board.rotation.y = ry;
    board.castShadow = true;
    g.add(board);
  }
  const lantern = new THREE.Mesh(
    b.track(new THREE.SphereGeometry(0.13, 8, 6)),
    b.track(new THREE.MeshStandardMaterial({ color: 0xfef3c7, emissive: 0xf59e0b, emissiveIntensity: 1.5 }))
  );
  lantern.position.set(0, 2.75, 0.24);
  g.add(lantern);

  b.group.add(g);
  b.addCollider(x, z, 0.45, 0.45, 2.9);
  return g;
}

export function addFlowerPergola(b, x, z, rotY = 0) {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  g.rotation.y = rotY;
  const wood = b.mat("nordicTimber");
  const vine = b.mat("topiaryHedge");

  for (const sx of [-1.45, 1.45]) {
    for (const sz of [-1.25, 1.25]) {
      const post = new THREE.Mesh(b.track(b.makeBeveledBox(0.2, 2.75, 0.2, 0.02, 1.2)), wood);
      post.position.set(sx, 1.38, sz);
      post.castShadow = true;
      g.add(post);
      const wx = x + sx * Math.cos(rotY) + sz * Math.sin(rotY);
      const wz = z - sx * Math.sin(rotY) + sz * Math.cos(rotY);
      b.addCollider(wx, wz, 0.24, 0.24, 2.8);
    }
    const beam = new THREE.Mesh(b.track(b.makeBeveledBox(0.18, 0.2, 3.1, 0.02, 1.2)), wood);
    beam.position.set(sx, 2.78, 0);
    g.add(beam);
  }
  for (let rz = -1.35; rz <= 1.35; rz += 0.54) {
    const rafter = new THREE.Mesh(b.track(b.makeBeveledBox(3.45, 0.12, 0.12, 0.015, 1.2)), wood);
    rafter.position.set(0, 2.92, rz);
    rafter.castShadow = true;
    g.add(rafter);
  }
  const garland = new THREE.Mesh(b.track(b.makeBeveledBox(3.15, 0.34, 2.75, 0.1, 1.4)), vine);
  garland.position.y = 3.06;
  garland.castShadow = true;
  g.add(garland);

  const bloomCols = [0xf472b6, 0xfacc15, 0xf87171, 0xc084fc];
  const bloomGeo = b.track(new THREE.SphereGeometry(0.14, 8, 6));
  for (let i = 0; i < 8; i += 1) {
    const bm = new THREE.Mesh(
      bloomGeo,
      b.track(new THREE.MeshStandardMaterial({ color: bloomCols[i % 4], roughness: 0.55 }))
    );
    bm.position.set(-1.2 + (i % 4) * 0.8, 2.95 + (i % 2) * 0.22, i < 4 ? -1.25 : 1.25);
    g.add(bm);
  }

  b.group.add(g);
  b.addFoliageZone(x, z, 2.2);
  return g;
}

export function addLogChoppingStation(b, x, z, rotY = 0) {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  g.rotation.y = rotY;
  const bark = b.mat("oakBark");
  const wood = b.mat("timberPlank");
  const iron = b.mat("wroughtIron");

  const logGeo = b.track(new THREE.CylinderGeometry(0.2, 0.21, 1.75, 10).rotateZ(Math.PI / 2));
  for (const [ly, lz] of [[0.2, -0.45], [0.2, -0.02], [0.2, 0.41], [0.54, -0.24], [0.54, 0.2], [0.86, -0.02]]) {
    const lg = new THREE.Mesh(logGeo, bark);
    lg.position.set(-0.55, ly, lz);
    lg.castShadow = true;
    g.add(lg);
  }

  const stump = new THREE.Mesh(b.track(new THREE.CylinderGeometry(0.42, 0.48, 0.68, 12)), bark);
  stump.position.set(0.95, 0.34, 0.15);
  stump.castShadow = true;
  const handle = new THREE.Mesh(b.track(new THREE.CylinderGeometry(0.03, 0.035, 0.78, 8)), wood);
  handle.position.set(1.06, 0.94, 0.15);
  handle.rotation.z = -0.45;
  const blade = new THREE.Mesh(b.track(b.makeBeveledBox(0.24, 0.18, 0.05, 0.01, 0.6)), iron);
  blade.position.set(0.92, 0.72, 0.15);
  blade.rotation.z = 0.25;
  g.add(stump, handle, blade);

  b.group.add(g);
  b.addCollider(x, z, 1.45, 0.85, 1.2);
  b.addCover(x, z, 2.2);
  return g;
}

export function addAmphoraBazaarCluster(b, x, z, rotY = 0) {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  g.rotation.y = rotY;
  const clay = b.mat("terracotta");
  const carpet = b.mat("bazaarCarpet");
  const wood = b.mat("timberPlank");

  const pts = [[0, 0], [0.22, 0.04], [0.38, 0.42], [0.26, 0.78], [0.16, 0.96], [0.22, 1.06]].map(([px, py]) => new THREE.Vector2(px, py));
  const jarGeo = b.track(new THREE.LatheGeometry(pts, 14));
  for (const [jx, jz, sc] of [[-0.55, -0.35, 1.0], [0.05, -0.55, 0.82], [-0.75, 0.35, 0.72]]) {
    const jar = new THREE.Mesh(jarGeo, clay);
    jar.position.set(jx, 0, jz);
    jar.scale.setScalar(sc);
    jar.castShadow = true;
    g.add(jar);
  }

  // Woven spice baskets with vibrant saffron & crimson spice cones
  const spiceCols = [0xf59e0b, 0xdc2626, 0x7c3aed];
  for (let i = 0; i < 3; i += 1) {
    const bx = 0.45 + (i % 2) * 0.55;
    const bz = -0.15 + i * 0.48;
    const basket = new THREE.Mesh(b.track(new THREE.CylinderGeometry(0.32, 0.24, 0.42, 12)), wood);
    basket.position.set(bx, 0.21, bz);
    const mound = new THREE.Mesh(
      b.track(new THREE.ConeGeometry(0.28, 0.24, 12)),
      b.track(new THREE.MeshStandardMaterial({ color: spiceCols[i], roughness: 0.82 }))
    );
    mound.position.set(bx, 0.5, bz);
    g.add(basket, mound);
  }

  const roll = new THREE.Mesh(b.track(new THREE.CylinderGeometry(0.18, 0.18, 1.45, 12).rotateX(Math.PI / 2)), carpet);
  roll.position.set(-0.2, 0.18, 0.55);
  roll.rotation.y = 0.35;
  g.add(roll);

  b.group.add(g);
  b.addCollider(x, z, 1.15, 1.05, 1.2);
  b.addCover(x, z, 2.1);
  return g;
}

export function addNordicFishRack(b, x, z, rotY = 0) {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  g.rotation.y = rotY;
  const wood = b.mat("nordicTimber");
  const brass = b.mat("brass");

  for (const sx of [-1.15, 1.15]) {
    for (const sz of [-0.48, 0.48]) {
      const leg = new THREE.Mesh(b.track(b.makeBeveledBox(0.12, 2.05, 0.12, 0.015, 1.0)), wood);
      leg.position.set(sx, 0.96, sz * 0.55);
      leg.rotation.x = sz * 0.42;
      leg.castShadow = true;
      g.add(leg);
    }
  }
  const ridge = new THREE.Mesh(b.track(b.CylinderGeometry ? new THREE.CylinderGeometry(0.06, 0.06, 2.65, 8).rotateZ(Math.PI / 2) : b.makeBeveledBox(2.65, 0.1, 0.1, 0.01, 1.0)), wood);
  ridge.position.y = 1.85;
  g.add(ridge);

  const fishMat = b.track(new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.35, roughness: 0.42 }));
  const fishGeo = b.track(new THREE.ConeGeometry(0.11, 0.52, 6));
  for (let fx = -0.85; fx <= 0.85; fx += 0.42) {
    const fish = new THREE.Mesh(fishGeo, fishMat);
    fish.position.set(fx, 1.42, 0);
    g.add(fish);
  }

  // Painted Viking round shield totem post beside the rack
  const post = new THREE.Mesh(b.track(b.makeBeveledBox(0.2, 2.35, 0.2, 0.02, 1.1)), wood);
  post.position.set(1.65, 1.18, 0);
  const shield = new THREE.Mesh(
    b.track(new THREE.CylinderGeometry(0.46, 0.46, 0.08, 16).rotateX(Math.PI / 2)),
    b.track(new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.55 }))
  );
  shield.position.set(1.65, 1.55, 0.14);
  const boss = new THREE.Mesh(b.track(new THREE.SphereGeometry(0.11, 10, 8)), brass);
  boss.position.set(1.65, 1.55, 0.2);
  g.add(post, shield, boss);

  b.group.add(g);
  const cos = Math.abs(Math.cos(rotY));
  const sin = Math.abs(Math.sin(rotY));
  b.addCollider(x, z, cos * 1.7 + sin * 0.7, sin * 1.7 + cos * 0.7, 2.1);
  b.addCover(x, z, 2.3);
  return g;
}

export function addClockworkStreetLamp(b, x, z, rotY = 0) {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  g.rotation.y = rotY;
  const iron = b.mat("wroughtIron");
  const brass = b.mat("brass");
  const copper = b.mat("copperVerdigris");

  const base = new THREE.Mesh(b.track(new THREE.CylinderGeometry(0.26, 0.38, 0.65, 10)), iron);
  base.position.y = 0.32;
  const shaft = new THREE.Mesh(b.track(new THREE.CylinderGeometry(0.09, 0.13, 2.85, 10)), iron);
  shaft.position.y = 1.95;
  shaft.castShadow = true;
  const dialHousing = new THREE.Mesh(b.track(new THREE.CylinderGeometry(0.46, 0.46, 0.22, 18).rotateX(Math.PI / 2)), brass);
  dialHousing.position.y = 3.25;
  const face = new THREE.Mesh(
    b.track(new THREE.CircleGeometry(0.38, 18)),
    b.track(new THREE.MeshStandardMaterial({ color: 0xfefce8, emissive: 0xfef08a, emissiveIntensity: 0.55, roughness: 0.3 }))
  );
  face.position.set(0, 3.25, 0.12);
  const faceBack = face.clone();
  faceBack.rotation.y = Math.PI;
  faceBack.position.z = -0.12;
  const gear = new THREE.Mesh(b.track(new THREE.TorusGeometry(0.28, 0.045, 6, 12)), copper);
  gear.position.set(0.38, 2.65, 0);
  const globe = new THREE.Mesh(
    b.track(new THREE.SphereGeometry(0.18, 10, 8)),
    b.track(new THREE.MeshStandardMaterial({ color: 0xfff7d6, emissive: 0xf59e0b, emissiveIntensity: 1.7 }))
  );
  globe.position.y = 3.88;
  g.add(base, shaft, dialHousing, face, faceBack, gear, globe);

  b.animators.push((_dt, t) => {
    gear.rotation.z = t * 1.4;
  });

  b.group.add(g);
  b.addCollider(x, z, 0.42, 0.42, 3.6);
  return g;
}

export function addGothicMemorialCryptlet(b, x, z, rotY = 0) {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  g.rotation.y = rotY;
  const stone = b.mat("manorStone");
  const iron = b.mat("wroughtIron");

  const plinth = new THREE.Mesh(b.track(b.makeBeveledBox(1.65, 0.42, 1.65, 0.03, 1.4)), stone);
  plinth.position.y = 0.21;
  const pillar = new THREE.Mesh(b.track(b.makeBeveledBox(0.86, 1.75, 0.86, 0.04, 1.4)), stone);
  pillar.position.y = 1.28;
  pillar.castShadow = true;
  const spire = new THREE.Mesh(b.track(new THREE.ConeGeometry(0.62, 0.95, 4)), stone);
  spire.position.y = 2.62;
  spire.rotation.y = Math.PI / 4;

  // Wrought-iron corner pickets
  const picketGeo = b.track(new THREE.CylinderGeometry(0.03, 0.03, 1.05, 6));
  for (const sx of [-0.95, 0.95]) {
    for (const sz of [-0.95, 0.95]) {
      const pk = new THREE.Mesh(picketGeo, iron);
      pk.position.set(sx, 0.52, sz);
      g.add(pk);
    }
  }
  const lantern = new THREE.Mesh(
    b.track(new THREE.OctahedronGeometry(0.16, 0)),
    b.track(new THREE.MeshStandardMaterial({ color: 0xa5f3fc, emissive: 0x38bdf8, emissiveIntensity: 1.8 }))
  );
  lantern.position.set(0, 1.42, 0.54);
  const pool = createGroundLightPool({ colorHex: "#38bdf8", radius: 2.2, opacity: 0.25, y: 0.03, track: (o) => b.track(o) });
  g.add(plinth, pillar, spire, lantern, pool.mesh);

  b.group.add(g);
  b.addCollider(x, z, 1.0, 1.0, 2.8);
  b.addCover(x, z, 2.1);
  return g;
}

export function addCrystalToadstoolCluster(b, x, z, seed = 1) {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  const stone = b.mat("manorStone");
  const cyanMat = b.track(new THREE.MeshStandardMaterial({ color: 0x22d3ee, emissive: 0x0891b2, emissiveIntensity: 1.15, roughness: 0.18 }));
  const violetMat = b.track(new THREE.MeshStandardMaterial({ color: 0xc084fc, emissive: 0x7e22ce, emissiveIntensity: 1.15, roughness: 0.18 }));
  const stemMat = b.track(new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.65 }));

  const rock = new THREE.Mesh(b.track(new THREE.DodecahedronGeometry(0.75, 1)), stone);
  rock.position.y = 0.35;
  rock.scale.set(1.2, 0.65, 1.05);
  g.add(rock);

  for (let i = 0; i < 4; i += 1) {
    const a = (i / 4) * Math.PI * 2 + seed * 0.7;
    const h = 1.05 + (i % 2) * 0.55;
    const spire = new THREE.Mesh(b.track(new THREE.ConeGeometry(0.22, h, 5)), i % 2 === 0 ? cyanMat : violetMat);
    spire.position.set(Math.cos(a) * 0.42, h * 0.5 + 0.15, Math.sin(a) * 0.42);
    spire.rotation.z = Math.cos(a) * 0.22;
    spire.rotation.x = -Math.sin(a) * 0.22;
    spire.castShadow = true;
    g.add(spire);
  }

  for (const [mx, mz, sc] of [[-0.68, 0.42, 0.75], [0.65, -0.35, 0.55]]) {
    const st = new THREE.Mesh(b.track(new THREE.CylinderGeometry(0.08 * sc, 0.12 * sc, 0.55 * sc, 8)), stemMat);
    st.position.set(mx, 0.27 * sc, mz);
    const cp = new THREE.Mesh(b.track(new THREE.SphereGeometry(0.36 * sc, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.55)), sc > 0.6 ? violetMat : cyanMat);
    cp.position.set(mx, 0.52 * sc, mz);
    g.add(st, cp);
  }

  b.group.add(g);
  b.addCollider(x, z, 0.95, 0.95, 1.9);
  b.addCover(x, z, 2.0);
  return g;
}

export function addFlagstonePathRibbon(b, points = [], { matName = "cobble", width = 2.6, y = 0.022 } = {}) {
  if (!points || points.length < 2) return;
  const mat = b.mat(matName);
  for (let i = 0; i < points.length - 1; i += 1) {
    const [x0, z0] = points[i];
    const [x1, z1] = points[i + 1];
    const dx = x1 - x0;
    const dz = z1 - z0;
    const len = Math.hypot(dx, dz);
    if (len < 0.4) continue;
    const seg = new THREE.Mesh(b.track(b.makeBeveledBox(width, 0.05, len + width * 0.35, 0.015, 1.9)), mat);
    seg.position.set((x0 + x1) * 0.5, y, (z0 + z1) * 0.5);
    seg.rotation.y = Math.atan2(dx, dz);
    seg.receiveShadow = true;
    b.group.add(seg);
  }
}
