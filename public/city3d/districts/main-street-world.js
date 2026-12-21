// 3D Main Street Promenade, Town Fountain Plaza, Harbour Boardwalk, Instanced Street Furniture & Atmosphere
// Zero vector markup, zero emojis.

import * as THREE from "three";
import { applyWorldBoxUVs, createTiledBoxGeometry } from "../../shared3d/geometry/world-uv.js";
import { createStyledPbrMaterial } from "../../shared3d/textures/pbr-bank.js";
import {
  createCausticWaterMaterial,
  createSkyDomeMesh,
  createVolumetricBeamMaterial,
  updateSkyDomeForTime
} from "../../shared3d/shaders/atmosphere-shaders.js";
import { CITY_PLOT_LAYOUT } from "../city3d-layout.js";

export { CITY_PLOT_LAYOUT };

export function buildMainStreetWorld({ timeOfDay = "morning", ambientTrafficCount = 8 } = {}) {
  const root = new THREE.Group();
  root.name = "MainStreetWorld";

  // 1. Sky Scattering Dome
  const skyDome = createSkyDomeMesh(250);
  updateSkyDomeForTime(skyDome, timeOfDay);
  root.add(skyDome);

  // 2. Materials (cached shared PBR sets)
  const cobbleMat = createStyledPbrMaterial("cobblestone", {
    sharedKey: "ms_cobble",
    roughness: 0.54,
    clearcoat: 0.24,
    clearcoatRoughness: 0.36,
    bumpScale: 0.04
  });
  const sidewalkMat = createStyledPbrMaterial("flagstone", {
    sharedKey: "ms_sidewalk",
    roughness: 0.62,
    bumpScale: 0.025
  });
  const curbMat = createStyledPbrMaterial("limestone_wall", {
    sharedKey: "ms_curb",
    color: "#dfd4c0",
    roughness: 0.66
  });
  const grassMat = createStyledPbrMaterial("turf_grass", {
    sharedKey: "ms_grass",
    roughness: 0.84,
    bumpScale: 0.03
  });
  const ironMat = createStyledPbrMaterial(null, {
    sharedKey: "ms_iron",
    color: "#2b3342",
    roughness: 0.38,
    metalness: 0.72
  });
  const brassMat = createStyledPbrMaterial("brushed_brass", {
    sharedKey: "ms_brass",
    roughness: 0.28,
    metalness: 0.82
  });
  const woodBenchMat = createStyledPbrMaterial("walnut_wood", {
    sharedKey: "ms_bench_wood",
    roughness: 0.48
  });

  // 3. Base Meadow Terrain, Cobblestone Promenade & Raised Sidewalks
  const meadow = new THREE.Mesh(createTiledBoxGeometry(156, 0.5, 92, 4.0), grassMat);
  meadow.position.set(0, -0.26, -4);
  meadow.receiveShadow = true;
  root.add(meadow);

  const mainRoad = new THREE.Mesh(createTiledBoxGeometry(126, 0.14, 9.2, 2.2), cobbleMat);
  mainRoad.position.set(-1, 0.02, 0);
  mainRoad.receiveShadow = true;
  root.add(mainRoad);

  // North-South Conservatory Cross-Avenue through Town Plaza
  const crossRoad = new THREE.Mesh(createTiledBoxGeometry(11.6, 0.15, 36, 2.2), cobbleMat);
  crossRoad.position.set(-0.5, 0.025, -4);
  crossRoad.receiveShadow = true;
  root.add(crossRoad);

  // Raised Flagstone Sidewalks & Beveled Limestone Curbs
  const northWalk = new THREE.Mesh(createTiledBoxGeometry(126, 0.24, 3.6, 1.8), sidewalkMat);
  northWalk.position.set(-1, 0.12, -6.4);
  northWalk.receiveShadow = true;
  const southWalk = new THREE.Mesh(createTiledBoxGeometry(126, 0.24, 3.6, 1.8), sidewalkMat);
  southWalk.position.set(-1, 0.12, 6.4);
  southWalk.receiveShadow = true;
  root.add(northWalk, southWalk);

  const northCurb = new THREE.Mesh(createTiledBoxGeometry(126, 0.28, 0.34, 1.2), curbMat);
  northCurb.position.set(-1, 0.14, -4.65);
  const southCurb = new THREE.Mesh(createTiledBoxGeometry(126, 0.28, 0.34, 1.2), curbMat);
  southCurb.position.set(-1, 0.14, 4.65);
  root.add(northCurb, southCurb);

  // Harbour Waterfront Promenade & Shimmering Sea Channel (South Vista)
  const seawall = new THREE.Mesh(createTiledBoxGeometry(156, 1.4, 2.4, 2.0), curbMat);
  seawall.position.set(0, 0.15, 25.5);
  seawall.receiveShadow = true;
  root.add(seawall);

  const seaWaterMat = createCausticWaterMaterial({
    deepHex: "#175273",
    shallowHex: "#49bdd1",
    opacity: 0.9
  });
  const seaPlane = new THREE.Mesh(new THREE.PlaneGeometry(180, 48, 36, 12), seaWaterMat);
  seaPlane.rotation.x = -Math.PI * 0.5;
  seaPlane.position.set(0, -0.35, 50);
  root.add(seaPlane);

  // Pedestrian Limestone Crosswalk Stripes
  const stripeGeo = createTiledBoxGeometry(0.68, 0.04, 2.8, 1.0);
  const crosswalkXs = [-32, -10, 9.5, 34];
  for (const cx of crosswalkXs) {
    for (let s = -1; s <= 1; s += 1) {
      const stripe = new THREE.Mesh(stripeGeo, curbMat);
      stripe.position.set(cx, 0.085, s * 2.75);
      stripe.receiveShadow = true;
      root.add(stripe);
    }
  }

  // 4. Central Town Fountain Plaza
  const plazaGroup = new THREE.Group();
  plazaGroup.position.set(-0.5, 0.08, 0);
  const plazaPadGeo = applyWorldBoxUVs(new THREE.CylinderGeometry(6.2, 6.4, 0.18, 32), 1.8);
  const plazaPad = new THREE.Mesh(plazaPadGeo, sidewalkMat);
  plazaPad.receiveShadow = true;
  plazaGroup.add(plazaPad);

  const basinRim = new THREE.Mesh(
    applyWorldBoxUVs(new THREE.CylinderGeometry(2.85, 3.05, 0.68, 28, 1, true), 1.2),
    curbMat
  );
  basinRim.position.y = 0.38;
  basinRim.castShadow = true;
  const basinFloor = new THREE.Mesh(new THREE.CylinderGeometry(2.8, 2.8, 0.14, 24), curbMat);
  basinFloor.position.y = 0.12;
  plazaGroup.add(basinRim, basinFloor);

  const fountainWater = new THREE.Mesh(
    new THREE.CircleGeometry(2.74, 28),
    createCausticWaterMaterial({ deepHex: "#1c6e8c", shallowHex: "#77ecf2", opacity: 0.86 })
  );
  fountainWater.rotation.x = -Math.PI * 0.5;
  fountainWater.position.y = 0.58;
  plazaGroup.add(fountainWater);

  // 3-tier sculpted stone & brass fountain spire
  const tier1 = new THREE.Mesh(new THREE.CylinderGeometry(0.52, 0.72, 1.15, 16), curbMat);
  tier1.position.y = 0.65;
  tier1.castShadow = true;
  const bowl1 = new THREE.Mesh(new THREE.CylinderGeometry(1.35, 0.52, 0.32, 20), brassMat);
  bowl1.position.y = 1.28;
  bowl1.castShadow = true;
  const tier2 = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.38, 0.85, 14), curbMat);
  tier2.position.y = 1.72;
  const finial = new THREE.Mesh(new THREE.SphereGeometry(0.32, 16, 14), brassMat);
  finial.position.y = 2.26;
  plazaGroup.add(tier1, bowl1, tier2, finial);
  root.add(plazaGroup);

  // 5. Instanced Ornate Streetlamps + Lantern Glow Bulbs + Volumetric Night Cones
  const lampCoords = [
    [-44, -5.0], [-33, -5.0], [-21.5, -5.0], [-10.5, -5.0], [9.5, -5.0], [21.5, -5.0], [34.5, -5.0], [47, -5.0],
    [-44, 5.0], [-31.5, 5.0], [-18.5, 5.0], [-8.5, 5.0], [8.5, 5.0], [21.5, 5.0], [36.5, 5.0], [51, 5.0]
  ];
  const poleGeo = new THREE.CylinderGeometry(0.08, 0.14, 3.6, 10);
  poleGeo.userData.sharedAsset = true;
  const bulbGeo = new THREE.OctahedronGeometry(0.24, 1);
  bulbGeo.userData.sharedAsset = true;

  const lampBulbMat = new THREE.MeshStandardMaterial({
    color: "#ffe6a3",
    emissive: new THREE.Color("#ffae42"),
    emissiveIntensity: 0.4,
    roughness: 0.2
  });

  const polesInst = new THREE.InstancedMesh(poleGeo, ironMat, lampCoords.length);
  polesInst.castShadow = true;
  const bulbsInst = new THREE.InstancedMesh(bulbGeo, lampBulbMat, lampCoords.length);

  const coneMat = createVolumetricBeamMaterial("#ffc978", 0.14);
  const coneGeo = new THREE.ConeGeometry(1.9, 3.5, 16, 1, true);
  const lanternConesGroup = new THREE.Group();
  const streetPointLights = [];

  const dummy = new THREE.Object3D();
  lampCoords.forEach(([lx, lz], idx) => {
    dummy.position.set(lx, 1.9, lz);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.setScalar(1);
    dummy.updateMatrix();
    polesInst.setMatrixAt(idx, dummy.matrix);

    dummy.position.set(lx, 3.82, lz);
    dummy.updateMatrix();
    bulbsInst.setMatrixAt(idx, dummy.matrix);

    const cone = new THREE.Mesh(coneGeo, coneMat);
    cone.position.set(lx, 2.0, lz);
    lanternConesGroup.add(cone);

    // Sparse warm point lights every 3rd lamp for rich nocturnal cobble pools without GPU overload
    if (idx % 3 === 0) {
      const pl = new THREE.PointLight("#ffb65c", 0, 16, 1.8);
      pl.position.set(lx, 3.6, lz);
      root.add(pl);
      streetPointLights.push(pl);
    }
  });
  polesInst.instanceMatrix.needsUpdate = true;
  bulbsInst.instanceMatrix.needsUpdate = true;
  root.add(polesInst, bulbsInst, lanternConesGroup);

  // 6. Instanced Iron Bollards & Park Benches
  const bollardCoords = [
    [-8.2, -4.8], [7.2, -4.8], [-8.2, 4.8], [7.2, 4.8],
    [-33.5, -4.8], [-30.5, -4.8], [32.5, -4.8], [35.5, -4.8]
  ];
  const bollardGeo = new THREE.CylinderGeometry(0.09, 0.11, 0.72, 10);
  const bollardsInst = new THREE.InstancedMesh(bollardGeo, ironMat, bollardCoords.length);
  bollardCoords.forEach(([bx, bz], i) => {
    dummy.position.set(bx, 0.52, bz);
    dummy.updateMatrix();
    bollardsInst.setMatrixAt(i, dummy.matrix);
  });
  bollardsInst.instanceMatrix.needsUpdate = true;
  root.add(bollardsInst);

  const benchSpots = [
    [-5.8, -4.2, 0.55],
    [4.8, -4.2, -0.55],
    [-5.8, 4.2, 2.58],
    [4.8, 4.2, -2.58],
    [-18.0, 23.8, Math.PI],
    [18.0, 23.8, Math.PI]
  ];
  for (const [bx, bz, brot] of benchSpots) {
    const bench = new THREE.Group();
    bench.position.set(bx, 0.24, bz);
    bench.rotation.y = brot;
    const seat = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.09, 0.52), woodBenchMat);
    seat.position.y = 0.36;
    seat.castShadow = true;
    const back = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.42, 0.08), woodBenchMat);
    back.position.set(0, 0.64, -0.22);
    back.rotation.x = -0.14;
    back.castShadow = true;
    const legL = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.38, 0.48), ironMat);
    legL.position.set(-0.72, 0.18, 0);
    const legR = legL.clone();
    legR.position.x = 0.72;
    bench.add(seat, back, legL, legR);
    root.add(bench);
  }

  // 7. Wind-Swaying Boulevard Trees & Distant Hillside Coastal Skyline
  const trunkMat = createStyledPbrMaterial("walnut_wood", { sharedKey: "ms_trunk", roughness: 0.75 });
  const canopyMatA = createStyledPbrMaterial(null, {
    sharedKey: "ms_canopy_a",
    color: "#4f8e52",
    roughness: 0.74,
    foliageSway: 0.65
  });
  const canopyMatB = createStyledPbrMaterial(null, {
    sharedKey: "ms_canopy_b",
    color: "#69a85b",
    roughness: 0.74,
    foliageSway: 0.75
  });

  const treeSpots = [
    [-45, -8.2], [-33.2, -8.2], [-21.8, -8.2], [-9.2, -10.5], [8.8, -10.5], [21.8, -8.2], [35.5, -8.2],
    [-45, 8.2], [-31.8, 8.2], [-16.5, 8.2], [7.2, 8.8], [21.6, 8.2], [37.0, 8.2], [53.8, 8.8],
    [-26, -24], [18, -24], [34, -24], [-34, 23], [2, 23], [32, 23]
  ];
  treeSpots.forEach(([tx, tz], idx) => {
    const tree = new THREE.Group();
    tree.position.set(tx, 0.15, tz);
    const s = 0.88 + (idx % 3) * 0.14;
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.16 * s, 0.24 * s, 1.9 * s, 8), trunkMat);
    trunk.position.y = 0.95 * s;
    trunk.castShadow = true;
    const cMat = idx % 2 === 0 ? canopyMatA : canopyMatB;
    const puff1 = new THREE.Mesh(new THREE.DodecahedronGeometry(1.15 * s, 1), cMat);
    puff1.position.set(0, 2.35 * s, 0);
    puff1.castShadow = true;
    const puff2 = new THREE.Mesh(new THREE.DodecahedronGeometry(0.82 * s, 1), cMat);
    puff2.position.set(0.55 * s, 2.05 * s, 0.35 * s);
    const puff3 = new THREE.Mesh(new THREE.DodecahedronGeometry(0.78 * s, 1), cMat);
    puff3.position.set(-0.5 * s, 2.1 * s, -0.3 * s);
    tree.add(trunk, puff1, puff2, puff3);
    root.add(tree);
  });

  // Distant Rolling Coastal Hills (North Backdrop)
  const hillMat = createStyledPbrMaterial(null, {
    sharedKey: "ms_hills",
    color: "#4a7362",
    roughness: 0.92
  });
  const hillSpecs = [
    [-52, -46, 26, 13],
    [-18, -50, 32, 16],
    [22, -48, 30, 14.5],
    [56, -45, 25, 12]
  ];
  for (const [hx, hz, hr, hh] of hillSpecs) {
    const hill = new THREE.Mesh(new THREE.ConeGeometry(hr, hh, 18), hillMat);
    hill.position.set(hx, hh * 0.42 - 1, hz);
    root.add(hill);
  }

  // 8. Circling Seabirds & Ambient Strolling Town Silhouettes (10-Layer Living Depth)
  const birdsGroup = new THREE.Group();
  const birdMat = new THREE.MeshBasicMaterial({ color: "#f8fafc", side: THREE.DoubleSide });
  const wingGeo = new THREE.PlaneGeometry(0.38, 0.14);
  const birds = [];
  for (let b = 0; b < 7; b += 1) {
    const bird = new THREE.Group();
    const lw = new THREE.Mesh(wingGeo, birdMat);
    lw.position.x = -0.18;
    const rw = new THREE.Mesh(wingGeo, birdMat);
    rw.position.x = 0.18;
    bird.add(lw, rw);
    birdsGroup.add(bird);
    birds.push({
      group: bird,
      lw,
      rw,
      radius: 16 + b * 4.2,
      height: 13 + (b % 3) * 2.4,
      speed: 0.24 + (b % 4) * 0.05,
      phase: b * 1.15
    });
  }
  root.add(birdsGroup);

  const walkersGroup = new THREE.Group();
  const walkerColors = ["#5279a8", "#b86b52", "#5d8f72", "#7d68a8", "#c49a45"];
  const walkers = [];
  const count = Math.max(0, Math.min(10, ambientTrafficCount));
  for (let w = 0; w < count; w += 1) {
    const g = new THREE.Group();
    const wMat = createStyledPbrMaterial(null, {
      color: walkerColors[w % walkerColors.length],
      roughness: 0.65
    });
    const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.16, 0.48, 6, 10), wMat);
    body.position.y = 0.44;
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.15, 10, 10), curbMat);
    head.position.y = 0.96;
    g.add(body, head);
    const laneZ = w % 2 === 0 ? -6.3 : 6.3;
    const startX = -46 + (w / Math.max(1, count)) * 92;
    g.position.set(startX, 0.24, laneZ);
    walkersGroup.add(g);
    walkers.push({
      group: g,
      dir: w % 2 === 0 ? 1 : -1,
      speed: 1.05 + (w % 3) * 0.22,
      laneZ,
      phase: w * 1.7
    });
  }
  root.add(walkersGroup);

  function applyTimeOfDay(presetKey, preset) {
    updateSkyDomeForTime(skyDome, presetKey);
    const glow = preset.lampGlow;
    lampBulbMat.emissiveIntensity = 0.25 + glow * 1.65;
    lanternConesGroup.visible = glow > 0.25;
    coneMat.uniforms.uOpacity.value = Math.min(0.2, glow * 0.14);
    for (const pl of streetPointLights) {
      pl.intensity = glow > 0.25 ? glow * 5.2 : 0;
    }
  }

  function update(dt, time) {
    for (let i = 0; i < birds.length; i += 1) {
      const b = birds[i];
      const ang = time * b.speed + b.phase;
      b.group.position.set(Math.cos(ang) * b.radius, b.height + Math.sin(time * 0.9 + b.phase) * 0.6, Math.sin(ang) * b.radius * 0.65 - 4);
      b.group.rotation.y = -ang;
      const flap = Math.sin(time * 7.5 + b.phase) * 0.48;
      b.lw.rotation.z = flap;
      b.rw.rotation.z = -flap;
    }

    for (let i = 0; i < walkers.length; i += 1) {
      const w = walkers[i];
      w.group.position.x += w.dir * w.speed * dt;
      if (w.group.position.x > 52) w.dir = -1;
      if (w.group.position.x < -52) w.dir = 1;
      w.group.position.y = 0.24 + Math.abs(Math.sin(time * 5.2 + w.phase)) * 0.035;
    }
  }

  applyTimeOfDay(timeOfDay, { lampGlow: timeOfDay === "night" ? 1.35 : timeOfDay === "sunset" ? 0.82 : 0.12 });

  return {
    root,
    skyDome,
    fountainEmitter: { kind: "fountain", x: -0.5, y: 0.7, z: 0 },
    streetAmbientEmitter: { kind: "street_ambient", x: 0, y: 2, z: 0, spanX: 88, spanZ: 34 },
    applyTimeOfDay,
    update
  };
}
