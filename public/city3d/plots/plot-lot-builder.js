// 3D Plot Lot Builders: On-Sale Staked Lots, Owned Ready-to-Build Lots & 24-Hour Construction Scaffolds
// Zero vector markup, zero emojis.

import * as THREE from "three";
import { createTiledBoxGeometry } from "../../shared3d/geometry/world-uv.js";
import { createStyledPbrMaterial } from "../../shared3d/textures/pbr-bank.js";

export function buildForSalePlotLot(plot, layout) {
  const group = new THREE.Group();
  group.name = `ForSaleLot_${plot.id}`;

  const padW = layout.padW;
  const padD = layout.padD;

  const curbMat = createStyledPbrMaterial("limestone_wall", { sharedKey: "lot_curb", roughness: 0.65 });
  const turfMat = createStyledPbrMaterial("turf_grass", { sharedKey: "lot_turf", roughness: 0.8 });
  const gravelMat = createStyledPbrMaterial("gravel_pad", { sharedKey: "lot_gravel", roughness: 0.85 });
  const stakeMat = createStyledPbrMaterial("walnut_wood", { sharedKey: "lot_stake", roughness: 0.55 });
  const brassMat = createStyledPbrMaterial("brushed_brass", { sharedKey: "lot_brass", roughness: 0.25, metalness: 0.85 });

  // Stone lot plinth + manicured turf + center gravel pad
  const plinth = new THREE.Mesh(createTiledBoxGeometry(padW, 0.18, padD, 1.5), curbMat);
  plinth.position.y = 0.09;
  plinth.receiveShadow = true;
  const turf = new THREE.Mesh(createTiledBoxGeometry(padW - 0.5, 0.08, padD - 0.5, 1.6), turfMat);
  turf.position.y = 0.2;
  turf.receiveShadow = true;
  const gravel = new THREE.Mesh(createTiledBoxGeometry(padW * 0.58, 0.05, padD * 0.54, 1.2), gravelMat);
  gravel.position.y = 0.25;
  gravel.receiveShadow = true;
  group.add(plinth, turf, gravel);

  // Timber-and-brass corner stakes + taut golden boundary cord
  const hx = padW * 0.5 - 0.42;
  const hz = padD * 0.5 - 0.42;
  const corners = [
    [-hx, -hz],
    [hx, -hz],
    [hx, hz],
    [-hx, hz]
  ];
  for (const [cx, cz] of corners) {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.085, 0.92, 10), stakeMat);
    post.position.set(cx, 0.62, cz);
    post.castShadow = true;
    const cap = new THREE.Mesh(new THREE.SphereGeometry(0.095, 10, 10), brassMat);
    cap.position.set(cx, 1.1, cz);
    group.add(post, cap);
  }

  const cordSegments = [
    [0, -hz, padW - 0.84, 0.035],
    [0, hz, padW - 0.84, 0.035],
    [-hx, 0, 0.035, padD - 0.84],
    [hx, 0, 0.035, padD - 0.84]
  ];
  for (const [sx, sz, sw, sd] of cordSegments) {
    const cord = new THREE.Mesh(new THREE.BoxGeometry(sw, 0.035, sd), brassMat);
    cord.position.set(sx, 0.82, sz);
    group.add(cord);
  }

  // Pulsing golden ground highlight ring
  const ringMat = new THREE.MeshBasicMaterial({
    color: "#ffd65c",
    transparent: true,
    opacity: 0.55,
    side: THREE.DoubleSide,
    depthWrite: false
  });
  const pulseRing = new THREE.Mesh(new THREE.RingGeometry(1.55, 1.88, 32), ringMat);
  pulseRing.rotation.x = -Math.PI * 0.5;
  pulseRing.position.y = 0.29;
  group.add(pulseRing);

  // Sculpted 3D A-Frame "FOR SALE" Signpost at street frontage
  const signGroup = new THREE.Group();
  signGroup.position.set(0, 0.24, padD * 0.34);
  const legGeo = new THREE.BoxGeometry(0.1, 1.35, 0.1);
  const sboardMat = createStyledPbrMaterial(null, { color: "#faf1dc", roughness: 0.45 });
  const crestMat = createStyledPbrMaterial(null, { color: "#c94038", roughness: 0.4 });

  for (const lx of [-0.46, 0.46]) {
    const legF = new THREE.Mesh(legGeo, stakeMat);
    legF.position.set(lx, 0.62, 0.22);
    legF.rotation.x = -0.18;
    legF.castShadow = true;
    const legB = new THREE.Mesh(legGeo, stakeMat);
    legB.position.set(lx, 0.62, -0.22);
    legB.rotation.x = 0.18;
    legB.castShadow = true;
    signGroup.add(legF, legB);
  }
  const topBar = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 1.16, 10), brassMat);
  topBar.rotation.z = Math.PI * 0.5;
  topBar.position.y = 1.26;
  const boardF = new THREE.Mesh(new THREE.BoxGeometry(1.06, 0.68, 0.06), sboardMat);
  boardF.position.set(0, 0.82, 0.14);
  boardF.rotation.x = -0.18;
  const headerBand = new THREE.Mesh(new THREE.BoxGeometry(0.96, 0.18, 0.08), crestMat);
  headerBand.position.set(0, 0.98, 0.16);
  headerBand.rotation.x = -0.18;
  signGroup.add(topBar, boardF, headerBand);
  group.add(signGroup);

  group.userData.animateLot = (time) => {
    const pulse = 0.88 + 0.12 * Math.sin(time * 2.8 + plot.number);
    pulseRing.scale.setScalar(pulse);
    ringMat.opacity = 0.36 + 0.26 * (0.5 + 0.5 * Math.sin(time * 2.8 + plot.number));
  };
  return group;
}

export function buildOwnedEmptyPlotLot(plot, layout) {
  const group = buildForSalePlotLot(plot, layout);
  group.name = `OwnedEmptyLot_${plot.id}`;

  // Architect blueprint table & stacked timber pallets signaling ready-to-build
  const woodMat = createStyledPbrMaterial("oak_parquet", { sharedKey: "lot_plank", roughness: 0.55 });
  const bluePaperMat = createStyledPbrMaterial(null, { color: "#2c6cb8", roughness: 0.5 });

  const table = new THREE.Group();
  table.position.set(-0.9, 0.26, -0.3);
  const top = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.1, 0.95), woodMat);
  top.position.y = 0.78;
  top.castShadow = true;
  const sheet = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.03, 0.72), bluePaperMat);
  sheet.position.y = 0.84;
  table.add(top, sheet);
  for (const [lx, lz] of [[-0.62, -0.36], [0.62, -0.36], [-0.62, 0.36], [0.62, 0.36]]) {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.76, 0.1), woodMat);
    leg.position.set(lx, 0.38, lz);
    table.add(leg);
  }

  // Stacked lumber bundle
  const stack = new THREE.Group();
  stack.position.set(1.15, 0.26, -0.45);
  for (let r = 0; r < 3; r += 1) {
    for (let c = 0; c < 3; c += 1) {
      const beam = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.14, 1.45), woodMat);
      beam.position.set((c - 1) * 0.25, 0.08 + r * 0.15, 0);
      beam.castShadow = true;
      stack.add(beam);
    }
  }

  group.add(table, stack);
  return group;
}

export function buildUnderConstructionLot(plot, layout) {
  const group = new THREE.Group();
  group.name = `BuildingLot_${plot.id}`;

  const padW = layout.padW;
  const padD = layout.padD;
  const curbMat = createStyledPbrMaterial("limestone_wall", { sharedKey: "lot_curb" });
  const gravelMat = createStyledPbrMaterial("gravel_pad", { sharedKey: "lot_gravel" });
  const timberMat = createStyledPbrMaterial("oak_parquet", { sharedKey: "lot_plank" });
  const craneYellowMat = createStyledPbrMaterial(null, { color: "#e8a82e", roughness: 0.35, metalness: 0.4 });
  const brickMat = createStyledPbrMaterial("brick_hearth", { sharedKey: "lot_brick" });

  const plinth = new THREE.Mesh(createTiledBoxGeometry(padW, 0.22, padD, 1.5), curbMat);
  plinth.position.y = 0.11;
  plinth.receiveShadow = true;
  const pad = new THREE.Mesh(createTiledBoxGeometry(padW - 0.6, 0.08, padD - 0.6, 1.4), gravelMat);
  pad.position.y = 0.24;
  group.add(plinth, pad);

  // Rising half-built masonry core + 2-storey timber scaffold cage
  const bw = padW * 0.56;
  const bd = padD * 0.52;
  const core = new THREE.Mesh(createTiledBoxGeometry(bw * 0.86, 2.2, bd * 0.86, 1.1), brickMat);
  core.position.y = 1.35;
  core.castShadow = true;
  group.add(core);

  const hx = bw * 0.5;
  const hz = bd * 0.5;
  for (const sx of [-hx, hx]) {
    for (const sz of [-hz, hz]) {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 3.8, 8), timberMat);
      post.position.set(sx, 2.15, sz);
      post.castShadow = true;
      group.add(post);
    }
  }
  for (const sy of [1.6, 3.1]) {
    const deck = new THREE.Mesh(new THREE.BoxGeometry(bw + 0.4, 0.1, bd + 0.4), timberMat);
    deck.position.y = sy;
    group.add(deck);
  }

  // Animated Mini-Tower Crane
  const craneMast = new THREE.Mesh(new THREE.BoxGeometry(0.38, 5.4, 0.38), craneYellowMat);
  craneMast.position.set(hx + 0.75, 2.9, -hz * 0.5);
  craneMast.castShadow = true;
  const craneJibPivot = new THREE.Group();
  craneJibPivot.position.set(hx + 0.75, 5.6, -hz * 0.5);
  const jib = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.28, 0.28), craneYellowMat);
  jib.position.x = -1.4;
  const hookCable = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 1.6, 6), curbMat);
  hookCable.position.set(-2.6, -0.85, 0);
  const hookBlock = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.32, 0.45), brickMat);
  hookBlock.position.set(-2.6, -1.68, 0);
  craneJibPivot.add(jib, hookCable, hookBlock);
  group.add(craneMast, craneJibPivot);

  group.userData.animateLot = (time) => {
    craneJibPivot.rotation.y = Math.sin(time * 0.55 + plot.number) * 0.55;
  };
  return group;
}
