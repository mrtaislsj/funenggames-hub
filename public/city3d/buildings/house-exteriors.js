// Dedicated Multi-Part 3D House Exterior Builders for All 7 HOUSE_BLUEPRINTS
// Styles: cottage, tonglau, zen, modern, cyber, manor, castle + Porch Skyline Greenhouse Potted Flora!
// Zero vector markup, zero emojis.

import * as THREE from "three";
import { createArchFrameGeometry, createGableRoofGeometry, createTiledBoxGeometry } from "../../shared3d/geometry/world-uv.js";
import { createStyledPbrMaterial } from "../../shared3d/textures/pbr-bank.js";
import { SPECIES_BY_ID } from "../../greenhouse/gh-species.js";
import { buildPlantMesh, buildVessel } from "../../greenhouse/gh-flora3d.js";

function addGlowingWindow(parent, x, y, z, w, h, frameMat, windowMat, rotY = 0) {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  g.rotation.y = rotY;
  const frame = new THREE.Mesh(new THREE.BoxGeometry(w + 0.14, h + 0.14, 0.14), frameMat);
  const pane = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.17), windowMat);
  const mullionV = new THREE.Mesh(new THREE.BoxGeometry(0.05, h, 0.19), frameMat);
  const mullionH = new THREE.Mesh(new THREE.BoxGeometry(w, 0.05, 0.19), frameMat);
  const sill = new THREE.Mesh(new THREE.BoxGeometry(w + 0.24, 0.08, 0.24), frameMat);
  sill.position.set(0, -h * 0.5 - 0.05, 0.04);
  g.add(frame, pane, mullionV, mullionH, sill);
  parent.add(g);
}

function addPorchGreenhousePlants(parent, speciesIds = [], porchZ = 2.6) {
  if (!Array.isArray(speciesIds) || speciesIds.length === 0) return;
  const offsets = [
    [-1.15, porchZ],
    [1.15, porchZ],
    [-1.95, porchZ - 0.25],
    [1.95, porchZ - 0.25]
  ];
  speciesIds.slice(0, 4).forEach((spId, idx) => {
    const sp = SPECIES_BY_ID[Number(spId)];
    if (!sp) return;
    const holder = new THREE.Group();
    const [px, pz] = offsets[idx];
    holder.position.set(px, 0.22, pz);
    holder.scale.setScalar(0.56);
    try {
      const pot = buildVessel(idx % 2 === 0 ? "terracotta" : "wardian");
      const plant = buildPlantMesh(sp, 3, { health: 100, water: 100 });
      plant.position.y = 0.34;
      holder.add(pot, plant);
      parent.add(holder);
    } catch (_) {
      // ignore if headless test environment lacks canvas
    }
  });
}

export function buildPurchasedHouseExterior(plot, layout) {
  const style = plot.house?.style || "cottage";
  const group = new THREE.Group();
  group.name = `HouseExterior_${plot.id}_${style}`;

  const padW = layout.padW;
  const padD = layout.padD;

  const stoneMat = createStyledPbrMaterial("limestone_wall", { sharedKey: "hx_stone", roughness: 0.62 });
  const turfMat = createStyledPbrMaterial("turf_grass", { sharedKey: "hx_turf", roughness: 0.82 });
  const pathMat = createStyledPbrMaterial("flagstone", { sharedKey: "hx_path", roughness: 0.58 });
  const oakMat = createStyledPbrMaterial("oak_parquet", { sharedKey: "hx_oak", roughness: 0.5 });
  const walnutMat = createStyledPbrMaterial("walnut_wood", { sharedKey: "hx_walnut", roughness: 0.44 });
  const roofTerraMat = createStyledPbrMaterial("terracotta_tile", { sharedKey: "hx_terra", roughness: 0.54 });
  const brickMat = createStyledPbrMaterial("brick_hearth", { sharedKey: "hx_brick", roughness: 0.72 });
  const marbleMat = createStyledPbrMaterial("white_marble", { sharedKey: "hx_marble", roughness: 0.22, clearcoat: 0.4 });
  const brassMat = createStyledPbrMaterial("brushed_brass", { sharedKey: "hx_brass", roughness: 0.25, metalness: 0.84 });

  const windowGlowMat = new THREE.MeshStandardMaterial({
    color: "#fff0c4",
    emissive: new THREE.Color("#ffb74d"),
    emissiveIntensity: 0.42,
    roughness: 0.18
  });

  // Yard Plinth, Manicured Lawn & Flagstone Front Walkway
  const yardPlinth = new THREE.Mesh(createTiledBoxGeometry(padW, 0.2, padD, 1.5), stoneMat);
  yardPlinth.position.y = 0.1;
  yardPlinth.receiveShadow = true;
  const lawn = new THREE.Mesh(createTiledBoxGeometry(padW - 0.4, 0.06, padD - 0.4, 1.6), turfMat);
  lawn.position.y = 0.21;
  lawn.receiveShadow = true;
  const walkway = new THREE.Mesh(createTiledBoxGeometry(1.65, 0.08, padD * 0.48, 1.2), pathMat);
  walkway.position.set(0, 0.23, padD * 0.24);
  walkway.receiveShadow = true;
  group.add(yardPlinth, lawn, walkway);

  let chimneyEmitter = null;
  let porchZ = 2.4;

  if (style === "cottage") {
    // Cozy Storybook Cottage: half-timbered limestone, pitched terracotta roof, stone chimney & flower boxes
    const body = new THREE.Mesh(createTiledBoxGeometry(5.2, 2.9, 4.4, 1.3), stoneMat);
    body.position.set(0, 1.65, -0.35);
    body.castShadow = true;
    body.receiveShadow = true;
    const roof = new THREE.Mesh(createGableRoofGeometry(5.4, 1.75, 4.6, 0.35), roofTerraMat);
    roof.position.set(0, 3.1, -0.35);
    roof.castShadow = true;

    const chimney = new THREE.Mesh(createTiledBoxGeometry(0.75, 2.4, 0.75, 0.8), brickMat);
    chimney.position.set(1.75, 3.75, -1.1);
    chimney.castShadow = true;
    chimneyEmitter = { dx: 1.75, dy: 5.05, dz: -1.1 };

    const doorFrame = new THREE.Mesh(createArchFrameGeometry(1.45, 2.05, 0.55, 0.96, 0.26), walnutMat);
    doorFrame.position.set(0, 0.22, 1.88);
    const doorSlab = new THREE.Mesh(new THREE.BoxGeometry(0.96, 1.9, 0.14), oakMat);
    doorSlab.position.set(0, 1.18, 1.86);

    addGlowingWindow(group, -1.55, 1.75, 1.86, 0.92, 0.95, walnutMat, windowGlowMat);
    addGlowingWindow(group, 1.55, 1.75, 1.86, 0.92, 0.95, walnutMat, windowGlowMat);

    // Picket fence along front corners
    for (const side of [-1, 1]) {
      for (let p = 0; p < 4; p += 1) {
        const picket = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.68, 0.08), stoneMat);
        picket.position.set(side * (1.35 + p * 0.55), 0.56, padD * 0.44);
        group.add(picket);
      }
    }
    porchZ = 2.45;
    group.add(body, roof, chimney, doorFrame, doorSlab);
  } else if (style === "tonglau") {
    // HK Tong Lau Townhouse: 3-storey pastel heritage shophouse with cantilevered iron-railed balconies
    const jadeWallMat = createStyledPbrMaterial("limestone_wall", { color: "#cbe2c8", roughness: 0.58 });
    const ground = new THREE.Mesh(createTiledBoxGeometry(4.8, 2.4, 4.4, 1.3), stoneMat);
    ground.position.set(0, 1.4, -0.3);
    ground.castShadow = true;
    const upper = new THREE.Mesh(createTiledBoxGeometry(4.9, 3.4, 4.8, 1.3), jadeWallMat);
    upper.position.set(0, 4.3, -0.1);
    upper.castShadow = true;
    const parapet = new THREE.Mesh(createTiledBoxGeometry(5.15, 0.52, 5.05, 1.1), roofTerraMat);
    parapet.position.set(0, 6.22, -0.1);

    // Heritage cantilevered balcony slabs & iron rails
    const ironMat = createStyledPbrMaterial(null, { color: "#273832", roughness: 0.4, metalness: 0.7 });
    for (const by of [2.72, 4.45]) {
      const slab = new THREE.Mesh(new THREE.BoxGeometry(4.7, 0.16, 0.85), stoneMat);
      slab.position.set(0, by, 2.45);
      const rail = new THREE.Mesh(new THREE.BoxGeometry(4.65, 0.62, 0.08), ironMat);
      rail.position.set(0, by + 0.38, 2.82);
      group.add(slab, rail);
      addGlowingWindow(group, -1.3, by + 0.85, 2.32, 0.9, 1.05, walnutMat, windowGlowMat);
      addGlowingWindow(group, 1.3, by + 0.85, 2.32, 0.9, 1.05, walnutMat, windowGlowMat);
    }
    const shopDoor = new THREE.Mesh(new THREE.BoxGeometry(1.35, 2.05, 0.2), walnutMat);
    shopDoor.position.set(0, 1.24, 1.92);
    porchZ = 2.55;
    group.add(ground, upper, parapet, shopDoor);
  } else if (style === "zen") {
    // Kyoto Zen Courtyard House: curved tiled eaves, shoji paper glow, cedar posts & stone lantern
    const slateTileMat = createStyledPbrMaterial("terracotta_tile", { color: "#3d4959", roughness: 0.48 });
    const shojiMat = new THREE.MeshStandardMaterial({
      color: "#fbf2dc",
      emissive: new THREE.Color("#f6c87a"),
      emissiveIntensity: 0.38,
      roughness: 0.65
    });
    const deck = new THREE.Mesh(createTiledBoxGeometry(7.2, 0.36, 5.4, 1.2), walnutMat);
    deck.position.set(0, 0.38, -0.35);
    const hall = new THREE.Mesh(createTiledBoxGeometry(6.2, 2.7, 4.4, 1.2), stoneMat);
    hall.position.set(0, 1.9, -0.35);
    hall.castShadow = true;

    const mainRoof = new THREE.Mesh(createGableRoofGeometry(7.2, 1.65, 5.2, 0.45), slateTileMat);
    mainRoof.position.set(0, 3.25, -0.35);
    mainRoof.castShadow = true;

    for (const sx of [-1.75, 0, 1.75]) {
      const shoji = new THREE.Mesh(new THREE.BoxGeometry(1.35, 1.95, 0.14), shojiMat);
      shoji.position.set(sx, 1.65, 1.88);
      const lattice = new THREE.Mesh(new THREE.BoxGeometry(1.42, 2.02, 0.16), walnutMat);
      lattice.position.set(sx, 1.65, 1.85);
      group.add(lattice, shoji);
    }
    // Stone garden lantern (toro)
    const lantern = new THREE.Group();
    lantern.position.set(-2.6, 0.22, 2.35);
    const lPost = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.18, 0.78, 8), stoneMat);
    lPost.position.y = 0.39;
    const lBox = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.32, 0.36), windowGlowMat);
    lBox.position.y = 0.92;
    const lCap = new THREE.Mesh(new THREE.ConeGeometry(0.42, 0.28, 6), slateTileMat);
    lCap.position.y = 1.22;
    lantern.add(lPost, lBox, lCap);
    porchZ = 2.65;
    group.add(deck, hall, mainRoof, lantern);
  } else if (style === "modern") {
    // Sunny Modern Villa: cantilevered white volumes, walnut wood slats, glass curtain walls & roof deck
    const glassCurtainMat = createStyledPbrMaterial(null, {
      color: "#bce7f5",
      roughness: 0.08,
      transmission: 0.62,
      ior: 1.5,
      transparent: true,
      opacity: 0.76,
      styleOverride: 1
    });
    const volLow = new THREE.Mesh(createTiledBoxGeometry(7.4, 2.8, 5.2, 1.6), marbleMat);
    volLow.position.set(-0.3, 1.6, -0.3);
    volLow.castShadow = true;
    const volTop = new THREE.Mesh(createTiledBoxGeometry(5.2, 2.5, 4.6, 1.6), walnutMat);
    volTop.position.set(0.85, 4.2, -0.1);
    volTop.castShadow = true;

    const glassWall = new THREE.Mesh(new THREE.BoxGeometry(3.6, 2.2, 0.16), glassCurtainMat);
    glassWall.position.set(-1.3, 1.5, 2.32);
    addGlowingWindow(group, 0.9, 4.2, 2.22, 2.8, 1.5, brassMat, windowGlowMat);

    const door = new THREE.Mesh(new THREE.BoxGeometry(1.25, 2.2, 0.18), walnutMat);
    door.position.set(1.5, 1.32, 2.32);
    porchZ = 2.8;
    group.add(volLow, volTop, glassWall, door);
  } else if (style === "cyber") {
    // Cyber Neon Loft Tower: dark titanium penthouse, cyan & magenta neon ribs, floating holo-ring
    const cyberMat = createStyledPbrMaterial("starlight_deck", { sharedKey: "hx_cyber", roughness: 0.25, metalness: 0.55 });
    const cyanNeon = new THREE.MeshStandardMaterial({
      color: "#5ceeff",
      emissive: new THREE.Color("#1ad9f2"),
      emissiveIntensity: 1.25
    });
    const pinkNeon = new THREE.MeshStandardMaterial({
      color: "#ff7bc4",
      emissive: new THREE.Color("#e63595"),
      emissiveIntensity: 1.2
    });
    const baseTower = new THREE.Mesh(createTiledBoxGeometry(8.4, 3.4, 6.2, 1.5), cyberMat);
    baseTower.position.set(0, 1.9, -0.4);
    baseTower.castShadow = true;
    const loft = new THREE.Mesh(createTiledBoxGeometry(6.2, 3.2, 5.0, 1.5), cyberMat);
    loft.position.set(0, 5.1, -0.4);
    loft.castShadow = true;

    const strip1 = new THREE.Mesh(new THREE.BoxGeometry(8.55, 0.14, 6.35), cyanNeon);
    strip1.position.set(0, 3.55, -0.4);
    const strip2 = new THREE.Mesh(new THREE.BoxGeometry(6.35, 0.14, 5.15), pinkNeon);
    strip2.position.set(0, 6.68, -0.4);

    const holoRing = new THREE.Mesh(new THREE.TorusGeometry(1.45, 0.08, 10, 28), cyanNeon);
    holoRing.rotation.x = Math.PI * 0.5;
    holoRing.position.set(0, 7.35, -0.4);

    addGlowingWindow(group, -2.1, 2.0, 2.72, 1.5, 1.4, brassMat, windowGlowMat);
    addGlowingWindow(group, 2.1, 2.0, 2.72, 1.5, 1.4, brassMat, windowGlowMat);
    addGlowingWindow(group, 0, 5.1, 2.12, 3.2, 1.5, brassMat, windowGlowMat);
    porchZ = 3.15;
    group.add(baseTower, loft, strip1, strip2, holoRing);
  } else if (style === "manor") {
    // Emerald Garden Manor: twin-wing Georgian estate, columned portico, manicured hedges & chimney
    const wingCenter = new THREE.Mesh(createTiledBoxGeometry(5.2, 4.6, 5.4, 1.4), stoneMat);
    wingCenter.position.set(0, 2.5, -0.4);
    wingCenter.castShadow = true;
    const wingL = new THREE.Mesh(createTiledBoxGeometry(2.6, 3.6, 4.8, 1.4), stoneMat);
    wingL.position.set(-3.7, 2.0, -0.3);
    wingL.castShadow = true;
    const wingR = wingL.clone();
    wingR.position.x = 3.7;

    const roofC = new THREE.Mesh(createGableRoofGeometry(5.4, 1.7, 5.6, 0.3), roofTerraMat);
    roofC.position.set(0, 4.8, -0.4);
    const roofL = new THREE.Mesh(createGableRoofGeometry(2.8, 1.25, 5.0, 0.25), roofTerraMat);
    roofL.position.set(-3.7, 3.8, -0.3);
    const roofR = roofL.clone();
    roofR.position.x = 3.7;

    // Classical Portico Columns
    for (const cx of [-1.1, 1.1]) {
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 2.8, 12), marbleMat);
      col.position.set(cx, 1.6, 2.65);
      col.castShadow = true;
      group.add(col);
    }
    const porticoPed = new THREE.Mesh(createGableRoofGeometry(2.8, 0.85, 1.2, 0.15), marbleMat);
    porticoPed.position.set(0, 3.05, 2.5);

    const chimney = new THREE.Mesh(createTiledBoxGeometry(0.82, 2.3, 0.82, 0.9), brickMat);
    chimney.position.set(2.1, 5.6, -1.2);
    chimneyEmitter = { dx: 2.1, dy: 6.85, dz: -1.2 };

    addGlowingWindow(group, -3.7, 2.0, 2.12, 1.1, 1.25, marbleMat, windowGlowMat);
    addGlowingWindow(group, 3.7, 2.0, 2.12, 1.1, 1.25, marbleMat, windowGlowMat);
    addGlowingWindow(group, -1.45, 3.6, 2.32, 0.95, 1.1, marbleMat, windowGlowMat);
    addGlowingWindow(group, 1.45, 3.6, 2.32, 0.95, 1.1, marbleMat, windowGlowMat);

    const hedgeMat = createStyledPbrMaterial("turf_grass", { color: "#2d6b3f", roughness: 0.8 });
    for (const hx of [-2.8, 2.8]) {
      const hedge = new THREE.Mesh(createTiledBoxGeometry(2.4, 0.72, 0.65, 0.8), hedgeMat);
      hedge.position.set(hx, 0.58, 3.45);
      hedge.castShadow = true;
      group.add(hedge);
    }
    porchZ = 3.25;
    group.add(wingCenter, wingL, wingR, roofC, roofL, roofR, porticoPed, chimney);
  } else {
    // castle: Grand Starlight Castle — 4 crenellated turrets, conical sapphire/gold spires & royal keep
    const spireMat = createStyledPbrMaterial("terracotta_tile", { color: "#345494", roughness: 0.42 });
    const keep = new THREE.Mesh(createTiledBoxGeometry(7.8, 5.4, 6.4, 1.5), stoneMat);
    keep.position.set(0, 2.9, -0.5);
    keep.castShadow = true;

    const turretOffsets = [
      [-4.1, -3.6],
      [4.1, -3.6],
      [-4.1, 2.6],
      [4.1, 2.6]
    ];
    for (const [tx, tz] of turretOffsets) {
      const tower = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 1.28, 6.4, 16), stoneMat);
      tower.position.set(tx, 3.4, tz);
      tower.castShadow = true;
      const spire = new THREE.Mesh(new THREE.ConeGeometry(1.52, 2.4, 16), spireMat);
      spire.position.set(tx, 7.8, tz);
      spire.castShadow = true;
      const pennant = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.85, 6), brassMat);
      pennant.rotation.z = -Math.PI * 0.5;
      pennant.position.set(tx + 0.42, 9.15, tz);
      group.add(tower, spire, pennant);
    }

    const gateArch = new THREE.Mesh(createArchFrameGeometry(3.4, 3.6, 1.2, 2.1, 0.85), marbleMat);
    gateArch.position.set(0, 0.22, 2.85);
    const roseWindow = new THREE.Mesh(new THREE.CircleGeometry(1.05, 20), windowGlowMat);
    roseWindow.position.set(0, 4.45, 2.74);
    addGlowingWindow(group, -2.2, 3.2, 2.74, 0.9, 1.35, brassMat, windowGlowMat);
    addGlowingWindow(group, 2.2, 3.2, 2.74, 0.9, 1.35, brassMat, windowGlowMat);
    porchZ = 3.55;
    group.add(keep, gateArch, roseWindow);
  }

  // Outdoor Skyline Greenhouse potted plants displayed proudly on the owner's porch!
  addPorchGreenhousePlants(group, plot.house?.outdoorFloraIds || [], porchZ);

  group.userData.windowGlowMat = windowGlowMat;
  group.userData.chimneyOffset = chimneyEmitter;
  return group;
}
