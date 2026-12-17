// Class Playground - Massive Multi-Level Medieval-Fantasy Arena Blueprints (Part A: Arenas 1 to 6)
// 1. cobblestone_square — Grand Cobblestone Square (130m x 130m, Physical PBR Ultra)
// 2. riverbank_pasture  — Riverbank Pasture (130m x 130m, AAA Anime Cel-Toon)
// 3. twilight_abbey     — Twilight Bog & Abbey (130m x 130m, Gothic Chiaroscuro)
// 4. frontier_monastery — Frontier Ruined Monastery (120m x 120m, Sunlit Daylight GI)
// 5. volcanic_jungle    — Volcanic Jungle Rim (130m x 130m, Volcanic Atmospheric HDR)
// 6. canopy_village     — Canopy Treetop Village (125m x 125m, AAA Anime Cel-Toon)
// Strictly ZERO emojis, ZERO SVG, and ZERO external trademarked game references.

import * as THREE from "three";
import {
  createFlamePlume,
  createGroundLightPool,
  createSteamPlume,
  enhanceMoltenLavaMaterial
} from "./pg-arena-fx.js";
import {
  addFestiveBuntingSpan,
  addInstancedFoliageField,
  addLotusLilyPads,
  buildAbbeyCandleAltar,
  buildFallenBellMonument,
  buildGuildNoticeboard,
  buildMarketFlowerCart,
  buildUpgradedExteriorHorizon,
  buildUpgradedSplineTree,
  buildUpgradedStoneArchway,
  buildUpgradedTieredFountain,
  buildVolcanicGuardianTotem
} from "./pg-arena-props.js";
import {
  addBouncyMushroomPad,
  addClimbableLadder,
  addCobbleBoostLane,
  addEnterableBuilding,
  addGrandStaircase,
  addHingedDoor,
  addSecretRotatingWall,
  addTeleportLever,
  addVaultShortcut,
  addZiplineShortcut,
  furnishInterior,
  getOpticalGlassMaterial
} from "./pg-interiors3d.js";
import {
  applyWindSway,
  createAnimatedWaterMaterial,
  getArenaMaterial,
  makeDisplacedBoulderGeo,
  makeSmoothFoliageGeo,
  makeTaperedCurveTrunkGeo
} from "./pg-arenas3d.js";
import { addFlagstonePathRibbon } from "./pg-world-assets.js";

/* ========================================================================= */
/* 1. Grand Cobblestone Square (130m x 130m | Default: pbr_ultra)            */
/* ========================================================================= */

export function buildCobblestoneSquare(b) {
  b.buildGround("cobble", { meters: 2.2, warmHex: "#fff4d2", coolHex: "#cbd5e1", macroStrength: 0.16 });
  b.buildPerimeterWalls("limestone", { height: 3.6 });
  b.group.add(buildUpgradedExteriorHorizon({ groundHex: "#668955", ridgeHex: "#4d6b58", farHex: "#829fb6", biome: "castle", innerRadius: 96 }));

  const stone = getArenaMaterial("limestone");
  const marble = getArenaMaterial("marble");
  const brass = getArenaMaterial("brass");
  const darkWood = getArenaMaterial("nordicTimber");

  // Walkable central marble & brass compass medallion at (0, 0) + Grand Gilded Fountain at (0, -9.5)
  const compassDais = new THREE.Mesh(b.track(new THREE.CylinderGeometry(4.2, 4.5, 0.12, 32)), marble);
  compassDais.position.y = 0.06;
  compassDais.receiveShadow = true;
  const compassRing = new THREE.Mesh(b.track(new THREE.TorusGeometry(3.85, 0.08, 8, 32).rotateX(Math.PI / 2)), brass);
  compassRing.position.y = 0.13;
  b.group.add(compassDais, compassRing);
  b.addSurfaceZone(0, 0, 4.2, 4.2, "cobblestone");

  const fountain = buildUpgradedTieredFountain({ radius: 3.1, gilded: true });
  fountain.group.position.set(0, 0, -10.5);
  b.group.add(fountain.group);
  b.addCollider(0, -10.5, 3.15, 3.15, 2.9);
  b.addCover(0, -10.5, 4.2);
  b.animators.push((dt, t) => fountain.update(dt, t));
  b.addEffectZone((px, py, pz) => {
    const d = Math.hypot(px, pz + 10.5);
    if (d >= 3.2 && d <= 4.9 && py < 0.7) {
      return { triggerBoost: true, boostMult: 1.38, boostDur: 2.4, label: "FOUNTAIN MIST BOOST!", kind: "boost" };
    }
    return null;
  });

  // Town Newsstand Kiosk & Guild Noticeboard in Central Market Plaza
  const kioskRoof = new THREE.Mesh(b.track(new THREE.ConeGeometry(2.3, 1.35, 6)), getArenaMaterial("stripedWarm"));
  kioskRoof.position.set(9.5, 3.05, -2.5);
  const kioskCounter = new THREE.Mesh(b.track(b.makeBeveledBox(2.6, 1.05, 2.2, 0.03, 1.3)), darkWood);
  kioskCounter.position.set(9.5, 0.52, -2.5);
  kioskCounter.castShadow = true;
  b.group.add(kioskRoof, kioskCounter);
  b.addCollider(9.5, -2.5, 1.35, 1.15, 2.8);
  b.addCover(9.5, -2.5, 2.4);

  buildMarketFlowerCart(b, -9.8, -2.5, 0.22);
  buildGuildNoticeboard(b, 8.5, 10.5, Math.PI - 0.2);

  // 8 Striped Silk Market Stalls + Festive Bunting Garlands
  for (const [sx, sz, ry, cloth] of [
    [-14, -14, 0.35, "stripedWarm"], [14, -14, -0.35, "stripedCool"],
    [-14, 12, -0.3, "stripedCool"], [14, 12, 0.3, "stripedWarm"],
    [-22, -4, 1.57, "stripedWarm"], [22, -4, -1.57, "stripedCool"],
    [-10, 20, 0.1, "stripedWarm"], [10, 20, -0.1, "stripedCool"]
  ]) {
    b.addMarketStall(sx, sz, ry, cloth);
  }
  addFestiveBuntingSpan(b, [-18, 3.6, -15], [0, 3.4, -10.5]);
  addFestiveBuntingSpan(b, [18, 3.6, -15], [0, 3.4, -10.5]);
  addFestiveBuntingSpan(b, [-14, 3.5, 12], [14, 3.5, 12]);

  // Express Cobblestone Lanes radiating to all 3 districts
  addCobbleBoostLane(b, { x0: -52, z0: 0, x1: -10, z1: 0, width: 3.4, label: "WEST BANK AVENUE BOOST" });
  addCobbleBoostLane(b, { x0: 10, z0: 0, x1: 52, z1: 0, width: 3.4, label: "EASTGATE AVENUE BOOST" });
  addCobbleBoostLane(b, { x0: 0, z0: 14, x1: 0, z1: 54, width: 3.6, label: "SOUTHGATE ROAD BOOST" });

  // DISTRICT 2 (NORTH): Palace Courtyard Gatehouse, Twin Watchtowers & 3-Level Palace Castle!
  const palaceGate = buildUpgradedStoneArchway({ width: 7.2, height: 5.8, depth: 1.8, portcullis: false, lanterns: true });
  palaceGate.position.set(0, 0, -26.5);
  b.group.add(palaceGate);
  b.addCollider(-3.0, -26.5, 0.75, 0.95, 5.6);
  b.addCollider(3.0, -26.5, 0.75, 0.95, 5.6);
  addHingedDoor(b, b.group, { x: 0, y: 0, z: -26.5, width: 3.8, height: 3.4, ironGate: true, startOpen: true });

  // Courtyard walls flanking the gatehouse + Twin Watchtowers
  for (const sx of [-1, 1]) {
    b.addBoxProp(14, 3.4, 1.1, stone, sx * 11.5, 1.7, -26.5, { cover: true });
    const tower = addEnterableBuilding(b, {
      cx: sx * 20,
      cz: -28,
      w: 7.2,
      d: 7.2,
      wallMatName: "limestone",
      roofKind: "crenellated",
      roofWalkable: true,
      roofOpenings: [{ minX: sx * 20 - 1.1, maxX: sx * 20 + 1.1, minZ: -29.2, maxZ: -27.2 }],
      stories: [
        { floorY: 0, height: 3.9, floorLabel: "1F", doors: { south: [{ offset: 3.6, width: 2.1, hinged: true }] } }
      ]
    });
    addClimbableLadder(b, tower.storyGroups["1F"], { x: sx * 20, z: -28.2, yBottom: 0, yTop: 3.9, rotY: 0 });
  }

  // Grand Palace Hall (1F Throne Gallery -> 2F Balcony Corridor -> 3F Rooftop Ramparts)
  const palaceStairHole = { minX: -11.5, maxX: -7.8, minZ: -46.8, maxZ: -40.2 };
  const palaceRoofHole = { minX: 8.6, maxX: 11.0, minZ: -45.5, maxZ: -43.0 };
  const palace = addEnterableBuilding(b, {
    cx: 0,
    cz: -44,
    w: 28,
    d: 18,
    wallMatName: "limestone",
    trimMatName: "nordicTimber",
    floorMatName: "marble",
    roofKind: "crenellated",
    roofWalkable: true,
    roofOpenings: [palaceRoofHole],
    stories: [
      {
        floorY: 0,
        height: 4.0,
        floorLabel: "1F",
        surface: "cobblestone",
        doors: {
          south: [{ offset: 14, width: 3.4, hinged: true }],
          east: [{ offset: 9, width: 2.2, hinged: true }],
          west: [{ offset: 9, width: 2.2, hinged: true }]
        }
      },
      {
        floorY: 4.0,
        height: 3.8,
        floorLabel: "2F",
        surface: "timber",
        floorMatName: "timberPlank",
        floorHoles: [palaceStairHole],
        doors: { south: [{ offset: 14, width: 3.2 }] },
        stainedGlass: true,
        windowHex: "#fbbf24"
      }
    ]
  });
  // Palace South 2F Exterior Balcony overlooking Courtyard
  b.addBoxProp(9.5, 0.28, 3.4, stone, 0, 3.88, -33.3, { collide: false });
  b.addFlatPlatform(0, -33.3, 4.7, 1.7, 4.0, "cobblestone");
  addGrandStaircase(b, palace.storyGroups["1F"], { cx: -9.6, cz: -43.5, width: 2.8, length: 5.8, y0: 0, y1: 4.0, axis: "z", dir: -1, matName: "marble" });
  addClimbableLadder(b, palace.storyGroups["2F"], { x: 9.8, z: -44.2, yBottom: 4.0, yTop: 7.8, rotY: 0 });
  addZiplineShortcut(b, { x0: 0, y0: 7.8, z0: -35.2, x1: 12, y1: 0, z1: -6, label: "Zipline from Palace Ramparts (E)" });

  furnishInterior(b, palace.interiorGroups["1F"], [
    { kind: "rug", x: 0, y: 0, z: -43, w: 6.2, d: 12.5 },
    { kind: "throne", x: 0, y: 0, z: -50.2, rotY: 0 },
    { kind: "feast_table", x: 6.8, y: 0, z: -43.5, w: 6.0, rotY: Math.PI / 2 },
    { kind: "armor_rack", x: -4.6, y: 0, z: -50.5 },
    { kind: "armor_rack", x: 4.6, y: 0, z: -50.5 },
    { kind: "hearth", x: 12.2, y: 0, z: -44, rotY: -Math.PI / 2 }
  ]);
  furnishInterior(b, palace.interiorGroups["2F"], [
    { kind: "rug", x: 2.5, y: 4.0, z: -44, w: 10, d: 4.5 },
    { kind: "bookshelf", x: 0, y: 4.0, z: -52.1, w: 4.4 },
    { kind: "table", x: 4.5, y: 4.0, z: -44 },
    { kind: "armor_rack", x: -4.2, y: 4.0, z: -36.2 }
  ]);

  // DISTRICT 3A (WEST & SW): West Bank (1F + B1 Treasure Vault), Blue-Moon Inn (1F+2F) & Stained-Glass Chapel!
  const bankVaultStairHole = { minX: -45.2, maxX: -41.8, minZ: -6.8, maxZ: -0.8 };
  const westBank = addEnterableBuilding(b, {
    cx: -40,
    cz: -2,
    w: 16,
    d: 18,
    wallMatName: "limestone",
    floorMatName: "marble",
    roofMatName: "terracotta",
    roofKind: "gable",
    stories: [
      {
        floorY: -4.2,
        height: 3.8,
        floorLabel: "B1",
        surface: "crypt",
        wallMatName: "manorStone",
        floorMatName: "cobble",
        lit: true,
        lightHex: "#fbbf24"
      },
      {
        floorY: 0,
        height: 4.1,
        floorLabel: "1F",
        surface: "cobblestone",
        floorHoles: [bankVaultStairHole],
        buildSlab: true,
        doors: { east: [{ offset: 9, width: 2.8, hinged: true }], south: [{ offset: 8, width: 2.2, hinged: true }] }
      }
    ]
  });
  addGrandStaircase(b, null, { cx: -43.5, cz: -3.8, width: 2.4, length: 5.4, y0: -4.2, y1: 0, axis: "z", dir: 1, matName: "limestone" });
  // Iron vault gate inside B1 Bank Vault!
  buildSegmentedVaultGate(b, westBank.storyGroups["B1"], -39.5, -4.2, -2.0, 16.5);
  furnishInterior(b, westBank.interiorGroups["1F"], [
    { kind: "bank_booth", x: -38.5, y: 0, z: -8.2, w: 7.2, rotY: 0 },
    { kind: "rug", x: -37.5, y: 0, z: -2.0, w: 6.5, d: 7.5 }
  ]);
  furnishInterior(b, westBank.interiorGroups["B1"], [
    { kind: "treasure_chest", x: -35.5, y: -4.2, z: -7.5 },
    { kind: "treasure_chest", x: -35.5, y: -4.2, z: -2.0 },
    { kind: "treasure_chest", x: -35.5, y: -4.2, z: 3.5 },
    { kind: "armor_rack", x: -38.0, y: -4.2, z: 5.0 }
  ]);

  // SW Hearth Inn (1F Tavern + 2F Guest Rooms)
  const innHole = { minX: -42.8, maxX: -39.8, minZ: 33.2, maxZ: 39.2 };
  const inn = addEnterableBuilding(b, {
    cx: -36,
    cz: 36,
    w: 17,
    d: 15,
    wallMatName: "limestone",
    trimMatName: "nordicTimber",
    floorMatName: "timberPlank",
    roofMatName: "terracotta",
    chimney: true,
    stories: [
      {
        floorY: 0,
        height: 3.9,
        floorLabel: "1F",
        doors: { north: [{ offset: 8.5, width: 2.3, hinged: true }], east: [{ offset: 7.5, width: 2.2, hinged: true }] }
      },
      {
        floorY: 3.9,
        height: 3.5,
        floorLabel: "2F",
        floorHoles: [innHole]
      }
    ]
  });
  addGrandStaircase(b, inn.storyGroups["1F"], { cx: -41.3, cz: 36.2, width: 2.3, length: 5.4, y0: 0, y1: 3.9, axis: "z", dir: -1, matName: "timberPlank" });
  furnishInterior(b, inn.interiorGroups["1F"], [
    { kind: "hearth", x: -36, y: 0, z: 42.3, rotY: Math.PI },
    { kind: "feast_table", x: -33.2, y: 0, z: 35.5, w: 5.2 },
    { kind: "shop_counter", x: -32.0, y: 0, z: 40.2, w: 3.6, rotY: Math.PI }
  ]);
  furnishInterior(b, inn.interiorGroups["2F"], [
    { kind: "bed", x: -32.0, y: 3.9, z: 32.0, color: 0xb91c1c },
    { kind: "bed", x: -32.0, y: 3.9, z: 40.2, color: 0x1d4ed8, rotY: Math.PI },
    { kind: "rug", x: -35.5, y: 3.9, z: 36.0, w: 4.5, d: 5.5 }
  ]);

  // South Chapel (Stained-Glass Light Shafts, Pews & Gilded Altar)
  const chapel = addEnterableBuilding(b, {
    cx: -10,
    cz: 42,
    w: 14,
    d: 18,
    wallMatName: "limestone",
    floorMatName: "marble",
    roofMatName: "copperVerdigris",
    roofKind: "spire",
    stories: [
      {
        floorY: 0,
        height: 4.6,
        floorLabel: "1F",
        stainedGlass: true,
        windowHex: "#60a5fa",
        doors: { north: [{ offset: 7, width: 2.6, hinged: true }] }
      }
    ]
  });
  furnishInterior(b, chapel.interiorGroups["1F"], [
    { kind: "rug", x: -10, y: 0, z: 42, w: 3.2, d: 13.0 },
    { kind: "altar", x: -10, y: 0, z: 48.2, rotY: Math.PI },
    { kind: "pew", x: -13.2, y: 0, z: 39.5, w: 3.0 },
    { kind: "pew", x: -6.8, y: 0, z: 39.5, w: 3.0 },
    { kind: "pew", x: -13.2, y: 0, z: 43.5, w: 3.0 },
    { kind: "pew", x: -6.8, y: 0, z: 43.5, w: 3.0 },
    { kind: "stained_shaft", x: -14.2, y: 0, z: 41.5, colorHex: "#38bdf8" },
    { kind: "stained_shaft", x: -5.8, y: 0, z: 44.5, colorHex: "#f59e0b" }
  ]);

  // DISTRICT 3B (SE): Arcane Staff Shop, General Store & Raised East Parapet Walkway!
  const staffShop = addEnterableBuilding(b, {
    cx: 28,
    cz: 34,
    w: 14,
    d: 13,
    wallMatName: "limestone",
    roofMatName: "terracotta",
    stories: [{ floorY: 0, height: 3.8, floorLabel: "1F", doors: { north: [{ offset: 7, width: 2.2, hinged: true }], west: [{ offset: 6.5, width: 2.2, hinged: true }] } }]
  });
  furnishInterior(b, staffShop.interiorGroups["1F"], [
    { kind: "shop_counter", x: 28, y: 0, z: 37.8, w: 4.8, rotY: Math.PI, wares: "staves" },
    { kind: "rug", x: 28, y: 0, z: 33.5, w: 5.5, d: 4.5 }
  ]);

  const genStore = addEnterableBuilding(b, {
    cx: 44,
    cz: 16,
    w: 13,
    d: 14,
    wallMatName: "limestone",
    roofMatName: "timberPlank",
    stories: [{ floorY: 0, height: 3.8, floorLabel: "1F", doors: { west: [{ offset: 7, width: 2.3, hinged: true }] } }]
  });
  furnishInterior(b, genStore.interiorGroups["1F"], [
    { kind: "shop_counter", x: 47.2, y: 0, z: 16, w: 5.0, rotY: -Math.PI / 2 }
  ]);

  // Raised East & West Perimeter Parapet Walkways (y = 3.2) + Tactical Shortcuts
  for (const sx of [-1, 1]) {
    const px = sx * 61.5;
    const walkway = new THREE.Mesh(b.track(b.makeBeveledBox(4.2, 3.2, 42, 0.04, 1.8)), stone);
    walkway.position.set(px, 1.6, -12);
    walkway.receiveShadow = true;
    b.group.add(walkway);
    b.addFlatPlatform(px, -12, 2.1, 21, 3.2, "cobblestone");
    b.addCollider(px, -12, 2.15, 21.1, 3.1);
    addGrandStaircase(b, b.group, { cx: px - sx * 0.4, cz: 11.8, width: 2.8, length: 5.6, y0: 0, y1: 3.2, axis: "z", dir: -1, matName: "limestone" });
  }

  addVaultShortcut(b, { x: 14, z: 32, rotY: Math.PI / 2, kind: "fence" });
  addVaultShortcut(b, { x: -22, z: 22, rotY: 0, kind: "fence" });
  for (const [bx, bz] of [[-24, -14], [24, -14], [-22, 16], [20, 26], [36, -18], [-50, 18]]) {
    b.addBarrelCrateCluster(bx, bz, bx * 0.1);
  }
  for (const [lx, lz] of [[-8, -18], [8, -18], [-8, 8], [8, 8], [-24, 0], [24, 0], [0, 28]]) {
    b.addLanternPost(lx, lz, { iron: true, dashShrine: Math.abs(lx) === 24 });
  }
  for (const [tx, tz, s] of [[34, -36, 1], [48, -28, 2], [-48, -36, 3], [46, 44, 4]]) {
    const tr = buildUpgradedSplineTree({ kind: "oak", seed: 10 + s, height: 5.4 });
    tr.group.position.set(tx, 0, tz);
    b.group.add(tr.group);
    b.addCollider(tx, tz, 0.65, 0.65, 5);
    b.addFoliageZone(tx, tz, 2.8);
  }

  b.addAmbientWildlife({ kind: "birds", count: 12, radius: 38, yMin: 8.5, yMax: 14.5, colorHex: "#f8fafc", secondaryHex: "#cbd5e1", seed: 11 });
  b.addBiomeParticles({ kind: "pollen", count: 95, colorHex: "#fef08a", secondaryHex: "#fffbeb", yMin: 0.4, yMax: 6.2, size: 0.15 });

  return b.buildResult({
    top: "#3f7ec8",
    horizon: "#d4e6f5",
    bottom: "#70786c",
    fog: "#cfdceb",
    fogDensity: 0.0042,
    sunCol: "#fff3d6",
    sunI: 1.86,
    hemiTop: "#d8eeff",
    hemiBot: "#7a6d59",
    hemiI: 0.84,
    cloudOpacity: 0.42
  });
}

function buildSegmentedVaultGate(b, parent, gx, y, cz, spanZ) {
  const iron = getArenaMaterial("wroughtIron");
  const barGeo = b.track(new THREE.CylinderGeometry(0.035, 0.035, 3.6, 7));
  for (let oz = -spanZ * 0.44; oz <= spanZ * 0.44; oz += 0.55) {
    if (Math.abs(oz) < 1.15) continue;
    const bar = new THREE.Mesh(barGeo, iron);
    bar.position.set(gx, y + 1.8, cz + oz);
    parent.add(bar);
  }
  b.addFloorCollider(gx, cz - 4.4, 0.22, 3.1, y, y + 3.6, "B1");
  b.addFloorCollider(gx, cz + 4.4, 0.22, 3.1, y, y + 3.6, "B1");
  addHingedDoor(b, parent, { x: gx, y, z: cz, width: 2.1, height: 2.8, rotY: Math.PI / 2, ironGate: true, floorLabel: "B1" });
}

/* ========================================================================= */
/* 2. Riverbank Pasture (130m x 130m | Default: aaa_cel_toon)                */
/* ========================================================================= */

export function buildRiverbankPasture(b) {
  b.buildGround("meadowGrass", { meters: 2.6, warmHex: "#e6f5b0", coolHex: "#a7d7a9", macroStrength: 0.22 });
  b.buildPerimeterWalls("limestone", { height: 2.6 });
  b.group.add(buildUpgradedExteriorHorizon({ groundHex: "#5d8c4a", ridgeHex: "#46704e", farHex: "#7fa4bd", biome: "castle", innerRadius: 96 }));

  const stone = getArenaMaterial("limestone");
  const wood = getArenaMaterial("timberPlank");
  const darkWood = getArenaMaterial("nordicTimber");

  // Meandering N-S Crystal River (x = 4, width = 9.2m) with Hopping Fish Splash Rings & Animated Waterwheel!
  const riverX = 4.0;
  const riverHalfW = 4.6;
  const riverBed = new THREE.Mesh(b.track(b.applyUVs(new THREE.BoxGeometry(riverHalfW * 2 + 1.2, 0.2, 130), 2.0)), getArenaMaterial("riverbedPebble"));
  riverBed.position.set(riverX, -0.52, 0);
  const riverMat = createAnimatedWaterMaterial({ colorHex: "#2596be", opacity: 0.78, repeat: 9 });
  const riverWater = new THREE.Mesh(b.track(new THREE.PlaneGeometry(riverHalfW * 2, 130).rotateX(-Math.PI / 2)), riverMat);
  riverWater.position.set(riverX, -0.08, 0);
  b.group.add(riverBed, riverWater);
  b.addDepthRect(riverX, 0, riverHalfW, 64, -0.44, 0.75);
  b.addSurfaceZone(riverX, 0, riverHalfW, 64, "water");
  b.addEffectZone((px, py, pz) => {
    if (py > -0.03) return null;
    if (Math.abs(px - riverX) < riverHalfW - 0.2) {
      return { speedMult: 0.72, pushZ: 1.45, label: "RIVER SHALLOWS CURRENT", kind: "water" };
    }
    return null;
  });

  // Grand Central Arched Bridge (playable above at y=1.85 AND shallow riverbank underpass paths alongside!) + North & South Footbridges
  b.addArchedBridge(riverX, 0, 14.5, 4.4, { axis: "x", stone: true, height: 1.75 });
  b.addArchedBridge(riverX, -36, 12.5, 3.2, { axis: "x", stone: false, height: 1.25 });
  b.addArchedBridge(riverX, 38, 12.5, 3.2, { axis: "x", stone: false, height: 1.25 });
  addLotusLilyPads(b, [
    [riverX - 2.2, 14, 0.85], [riverX + 2.0, 16, 0.7], [riverX - 1.8, -18, 0.9], [riverX + 2.4, -22, 0.75]
  ]);

  // Animated Riverside Waterwheel + Hopping Fish Rings
  const wheelGrp = new THREE.Group();
  wheelGrp.position.set(riverX - 4.3, 1.45, -14);
  const wheelRim = new THREE.Mesh(b.track(new THREE.TorusGeometry(2.1, 0.16, 8, 24).rotateY(Math.PI / 2)), darkWood);
  wheelGrp.add(wheelRim);
  const paddleGeo = b.track(b.makeBeveledBox(0.62, 0.14, 0.9, 0.02, 1.0));
  for (let i = 0; i < 10; i += 1) {
    const a = (i / 10) * Math.PI * 2;
    const pd = new THREE.Mesh(paddleGeo, wood);
    pd.position.set(0, Math.sin(a) * 2.1, Math.cos(a) * 2.1);
    pd.rotation.x = -a;
    wheelGrp.add(pd);
  }
  b.group.add(wheelGrp);
  const fishRingMat = b.track(new THREE.MeshBasicMaterial({ color: 0xe0f2fe, transparent: true, opacity: 0.55, side: THREE.DoubleSide, depthWrite: false }));
  const fishRings = [
    new THREE.Mesh(b.track(new THREE.RingGeometry(0.2, 0.34, 18).rotateX(-Math.PI / 2)), fishRingMat),
    new THREE.Mesh(b.track(new THREE.RingGeometry(0.2, 0.34, 18).rotateX(-Math.PI / 2)), fishRingMat)
  ];
  fishRings[0].position.set(riverX + 0.8, -0.04, 22);
  fishRings[1].position.set(riverX - 1.1, -0.04, -26);
  b.group.add(fishRings[0], fishRings[1]);
  b.animators.push((_dt, t) => {
    riverMat.map.offset.y = (-t * 0.16) % 1;
    riverMat.bumpMap.offset.x = (t * 0.05) % 1;
    wheelGrp.rotation.x = t * 0.95;
    fishRings.forEach((fr, idx) => {
      const u = (t * 0.65 + idx * 0.5) % 1;
      fr.scale.setScalar(0.5 + u * 3.8);
    });
  });

  // DISTRICT 1 (WEST): 4-Level Castle (B1 Cellar + Secret Tunnel, 1F Kitchen/Dining, 2F Study/Spinning Wheel/Balcony, 3F Bank)
  const castleStair12 = { minX: -43.5, maxX: -40.2, minZ: -8.5, maxZ: -2.0 };
  const castleLadder23 = { minX: -27.5, maxX: -25.2, minZ: -13.5, maxZ: -11.2 };
  const cellarTrapHole = { minX: -42.5, maxX: -40.5, minZ: 4.5, maxZ: 6.5 };
  const castle = addEnterableBuilding(b, {
    cx: -34,
    cz: -3,
    w: 22,
    d: 25,
    wallMatName: "limestone",
    trimMatName: "nordicTimber",
    floorMatName: "timberPlank",
    roofKind: "crenellated",
    roofWalkable: true,
    chimney: true,
    stories: [
      {
        floorY: -4.2,
        height: 3.8,
        floorLabel: "B1",
        surface: "crypt",
        wallMatName: "manorStone",
        floorMatName: "cobble",
        doors: { east: [{ offset: 12.5, width: 2.6 }] }
      },
      {
        floorY: 0,
        height: 3.9,
        floorLabel: "1F",
        floorHoles: [cellarTrapHole],
        buildSlab: true,
        doors: {
          east: [{ offset: 12.5, width: 3.2, hinged: true }],
          north: [{ offset: 11, width: 2.2, hinged: true }],
          south: [{ offset: 11, width: 2.2, hinged: true }]
        }
      },
      {
        floorY: 3.9,
        height: 3.8,
        floorLabel: "2F",
        floorHoles: [castleStair12],
        doors: { east: [{ offset: 12.5, width: 3.0 }] }
      },
      {
        floorY: 7.7,
        height: 3.6,
        floorLabel: "3F",
        floorHoles: [castleLadder23]
      }
    ]
  });

  // Walk-out 2F East Castle Balcony
  b.addBoxProp(3.6, 0.24, 8.5, stone, -21.2, 3.78, -3, { collide: false });
  b.addFlatPlatform(-21.2, -3, 1.8, 4.2, 3.9, "cobblestone");
  // Courtyard curtain wall & gate in front of castle
  const cyGate = buildUpgradedStoneArchway({ width: 5.8, height: 4.8, depth: 1.4, lanterns: true });
  cyGate.position.set(-14.5, 0, -3);
  cyGate.rotation.y = Math.PI / 2;
  b.group.add(cyGate);

  addGrandStaircase(b, castle.storyGroups["1F"], { cx: -41.8, cz: -5.2, width: 2.5, length: 5.6, y0: 0, y1: 3.9, axis: "z", dir: -1, matName: "limestone" });
  addClimbableLadder(b, castle.storyGroups["2F"], { x: -26.4, z: -12.4, yBottom: 3.9, yTop: 7.7, rotY: 0 });
  addClimbableLadder(b, null, { x: -41.5, z: 5.5, yBottom: -4.2, yTop: 0, trapdoor: true, label: "Kitchen Cellar Trapdoor (E)" });

  // Secret B1 Cellar Tunnel leading from Castle Cellar (-23, -3) out to Riverside Exit (-8.2, -10.2)!
  const tunnelGrp = new THREE.Group();
  b.registerBasementGroup(tunnelGrp);
  const tunFloor = new THREE.Mesh(b.track(b.makeBeveledBox(17.5, 0.25, 12.0, 0.02, 1.8)), getArenaMaterial("cobble"));
  tunFloor.position.set(-14.5, -4.32, -6.5);
  tunnelGrp.add(tunFloor);
  b.addBasementBoxWalls(tunnelGrp, -14.5, -6.5, 17.2, 11.8, -4.2, 3.8, "manorStone", { openWest: true, lightHex: "#f59e0b" });
  b.addFlatPlatform(-14.5, -6.5, 8.8, 5.9, -4.2, "crypt");
  addSecretRotatingWall(b, tunnelGrp, { x: -23.0, y: -4.2, z: -3.0, width: 2.5, height: 3.4, rotY: Math.PI / 2, label: "Push Loose Cellar Wall (E)", floorLabel: "B1" });
  addClimbableLadder(b, null, { x: -8.2, z: -10.2, yBottom: -4.2, yTop: 0, trapdoor: true, label: "Secret Riverbank Hatch (E)" });

  furnishInterior(b, castle.interiorGroups["1F"], [
    { kind: "hearth", x: -38, y: 0, z: 8.2, rotY: Math.PI },
    { kind: "feast_table", x: -30, y: 0, z: -8.5, w: 6.2 },
    { kind: "rug", x: -30, y: 0, z: -2.0, w: 6.0, d: 8.0 }
  ]);
  furnishInterior(b, castle.interiorGroups["2F"], [
    { kind: "spinning_wheel", x: -31, y: 3.9, z: 5.8 },
    { kind: "bookshelf", x: -34, y: 3.9, z: -14.4, w: 4.8 },
    { kind: "table", x: -33, y: 3.9, z: -10.5 },
    { kind: "bed", x: -38, y: 3.9, z: 5.5, color: 0x059669 }
  ]);
  furnishInterior(b, castle.interiorGroups["3F"], [
    { kind: "bank_booth", x: -34, y: 7.7, z: -11.5, w: 6.4 },
    { kind: "treasure_chest", x: -39, y: 7.7, z: 4.5 }
  ]);
  furnishInterior(b, castle.interiorGroups["B1"], [
    { kind: "treasure_chest", x: -36, y: -4.2, z: -9.5 }
  ]);

  // Axe Shop, General Store & SW Stone Church + Graveyard
  const axeShop = addEnterableBuilding(b, {
    cx: -14, cz: -26, w: 11, d: 10, wallMatName: "limestone", roofMatName: "timberPlank",
    stories: [{ floorY: 0, height: 3.6, floorLabel: "1F", doors: { east: [{ offset: 5, width: 2.1, hinged: true }] } }]
  });
  furnishInterior(b, axeShop.interiorGroups["1F"], [{ kind: "shop_counter", x: -16.5, y: 0, z: -26, w: 3.8, rotY: Math.PI / 2 }]);

  const genStore = addEnterableBuilding(b, {
    cx: -14, cz: -42, w: 12, d: 11, wallMatName: "limestone", roofMatName: "terracotta",
    stories: [{ floorY: 0, height: 3.6, floorLabel: "1F", doors: { south: [{ offset: 6, width: 2.2, hinged: true }] } }]
  });
  furnishInterior(b, genStore.interiorGroups["1F"], [{ kind: "shop_counter", x: -14, y: 0, z: -45, w: 4.2 }]);

  const church = addEnterableBuilding(b, {
    cx: -24, cz: 36, w: 14, d: 18, wallMatName: "limestone", floorMatName: "cobble", roofMatName: "manorStone", roofKind: "spire",
    stories: [{ floorY: 0, height: 4.4, floorLabel: "1F", stainedGlass: true, windowHex: "#fde047", doors: { north: [{ offset: 7, width: 2.4, hinged: true }] } }]
  });
  furnishInterior(b, church.interiorGroups["1F"], [
    { kind: "altar", x: -24, y: 0, z: 42.5, rotY: Math.PI },
    { kind: "pew", x: -27, y: 0, z: 34.5, w: 2.8 },
    { kind: "pew", x: -21, y: 0, z: 34.5, w: 2.8 },
    { kind: "stained_shaft", x: -24, y: 0, z: 38.5, colorHex: "#fde047" }
  ]);
  for (const [gx, gz] of [[-12, 32], [-10, 38], [-13, 44], [-8, 42]]) {
    b.addBoxProp(0.85, 1.35, 0.32, stone, gx, 0.67, gz, { cover: true });
  }

  // DISTRICT 2 (NW HILL): 3-Floor Windmill with Giant Rotating Wooden Lattice Sails!
  const millHole1 = { minX: -45.2, maxX: -42.8, minZ: -45.5, maxZ: -43.2 };
  const millHole2 = { minX: -41.5, maxX: -39.2, minZ: -45.5, maxZ: -43.2 };
  const mill = addEnterableBuilding(b, {
    cx: -42, cz: -42, w: 12, d: 12,
    wallMatName: "whiteLimestone", trimMatName: "nordicTimber", roofMatName: "terracotta", roofKind: "spire",
    stories: [
      { floorY: 0, height: 3.8, floorLabel: "1F", doors: { south: [{ offset: 6, width: 2.2, hinged: true }] } },
      { floorY: 3.8, height: 3.6, floorLabel: "2F", floorHoles: [millHole1] },
      { floorY: 7.4, height: 3.4, floorLabel: "3F", floorHoles: [millHole2] }
    ]
  });
  addClimbableLadder(b, mill.storyGroups["1F"], { x: -44, z: -44.2, yBottom: 0, yTop: 3.8, rotY: 0 });
  addClimbableLadder(b, mill.storyGroups["2F"], { x: -40.4, z: -44.2, yBottom: 3.8, yTop: 7.4, rotY: 0 });

  // Giant 4-blade rotating wooden windmill sails mounted on south facade at y = 9.2
  const sailsPivot = new THREE.Group();
  sailsPivot.position.set(-42, 9.2, -35.6);
  const sailHub = new THREE.Mesh(b.track(new THREE.CylinderGeometry(0.45, 0.52, 0.9, 12).rotateX(Math.PI / 2)), darkWood);
  sailsPivot.add(sailHub);
  const clothSailMat = getArenaMaterial("stripedWarm", { side: THREE.DoubleSide });
  for (let i = 0; i < 4; i += 1) {
    const armGrp = new THREE.Group();
    armGrp.rotation.z = (i / 4) * Math.PI * 2;
    const spar = new THREE.Mesh(b.track(b.makeBeveledBox(0.24, 6.8, 0.22, 0.02, 1.2)), darkWood);
    spar.position.y = 3.4;
    const lattice = new THREE.Mesh(b.track(new THREE.PlaneGeometry(1.45, 5.2)), clothSailMat);
    lattice.position.set(0.78, 3.8, 0.06);
    lattice.rotation.y = 0.16;
    armGrp.add(spar, lattice);
    sailsPivot.add(armGrp);
  }
  b.group.add(sailsPivot);
  b.animators.push((_dt, t) => {
    sailsPivot.rotation.z = -t * 0.68;
  });

  // DISTRICT 3 (EAST): Split-Rail Cow Pasture, Hay Bales & Concealing Golden Wheat Field!
  b.addWoodenFence(18, -8, 52, -8);
  b.addWoodenFence(18, 34, 52, 34);
  b.addWoodenFence(52, -8, 52, 34);
  b.addWoodenFence(18, -8, 18, 8);
  b.addWoodenFence(18, 18, 18, 34);
  addVaultShortcut(b, { x: 34, z: -8, rotY: 0, kind: "fence" });
  addVaultShortcut(b, { x: 34, z: 34, rotY: 0, kind: "fence" });

  // Golden Hay Bales & Swaying Wheat Field (x = 20..50, z = -48..-16)
  const hayMat = b.track(new THREE.MeshStandardMaterial({ color: 0xeab308, roughness: 0.85 }));
  const hayGeo = b.track(new THREE.CylinderGeometry(0.75, 0.75, 1.35, 14).rotateZ(Math.PI / 2));
  for (const [hx, hz, ry] of [[28, 6, 0.3], [38, 14, -0.5], [44, 24, 0.8], [26, 24, -0.2], [36, -28, 0.4]]) {
    const bale = new THREE.Mesh(hayGeo, hayMat);
    bale.position.set(hx, 0.68, hz);
    bale.rotation.y = ry;
    bale.castShadow = true;
    b.group.add(bale);
    b.addCollider(hx, hz, 0.85, 0.85, 1.5);
    b.addCover(hx, hz, 2.2);
  }
  const wheatGeo = b.track(new THREE.CylinderGeometry(0.03, 0.05, 1.28, 5).translate(0, 0.64, 0));
  const wheatMat = b.track(applyWindSway(new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.78 }), { amp: 0.1, freq: 2.2, yBias: 0.05 }));
  const m4 = new THREE.Matrix4();
  for (let wx = 22; wx <= 48; wx += 1.4) {
    for (let wz = -44; wz <= -18; wz += 1.4) {
      m4.makeRotationY((wx + wz) * 0.7).setPosition(wx + Math.sin(wz) * 0.3, 0, wz + Math.cos(wx) * 0.3);
      b.addInstanced("wheat_stalk", wheatGeo, wheatMat, m4, { castShadow: false });
    }
  }
  b.addFoliageZone(35, -31, 14.5);

  for (const [tx, tz, kind, s] of [[-6, -22, "willow", 1], [14, -14, "willow", 2], [15, 22, "oak", 3], [46, -46, "oak", 4], [-48, 22, "oak", 5], [28, 48, "oak", 6]]) {
    const tr = buildUpgradedSplineTree({ kind, seed: 30 + s, height: 5.8 });
    tr.group.position.set(tx, 0, tz);
    b.group.add(tr.group);
    b.addCollider(tx, tz, 0.65, 0.65, 5);
    b.addFoliageZone(tx, tz, kind === "willow" ? 3.8 : 2.6);
  }
  addFlagstonePathRibbon(b, [[-22, -3], [-4, 0], [18, 0], [18, 13]], { matName: "cobble", width: 2.8 });
  addFlagstonePathRibbon(b, [[-14, -3], [-14, -22], [-42, -34]], { matName: "cobble", width: 2.5 });
  addFlagstonePathRibbon(b, [[-14, -3], [-24, 25]], { matName: "cobble", width: 2.5 });
  addInstancedFoliageField(b, { count: 240, areaHalf: 60, seed: 202, avoidFn: (x, z) => Math.abs(x - riverX) < 6.5 || (x < -20 && Math.abs(z + 3) < 15) });
  b.addWildflowerField(120, 205, (x, z) => Math.abs(x - riverX) < 7);
  b.addAmbientWildlife({ kind: "butterflies", count: 14, radius: 34, yMin: 0.9, yMax: 3.4, colorHex: "#fef08a", secondaryHex: "#f472b6", seed: 22 });
  b.addBiomeParticles({ kind: "pollen", count: 90, colorHex: "#fef9c3", secondaryHex: "#bbf7d0", yMin: 0.3, yMax: 5.2, size: 0.14 });

  return b.buildResult({
    top: "#3b82f6",
    horizon: "#d9f2e6",
    bottom: "#5c7c54",
    fog: "#d8ecd6",
    fogDensity: 0.0038,
    sunCol: "#fff5d6",
    sunI: 1.88,
    hemiTop: "#e0f2fe",
    hemiBot: "#6b8058",
    hemiI: 0.86,
    cloudOpacity: 0.45
  });
}

/* ========================================================================= */
/* 3. Twilight Bog & Abbey (130m x 130m | Default: gothic_chiaroscuro)       */
/* ========================================================================= */

export function buildTwilightAbbey(b) {
  b.buildGround("mudSludge", { meters: 2.5, yTop: -0.34, warmHex: "#2c3e35", coolHex: "#1b2636", macroStrength: 0.2 });
  b.buildPerimeterWalls("manorStone", { height: 3.4 });
  b.group.add(buildUpgradedExteriorHorizon({ groundHex: "#1e2d2b", ridgeHex: "#192334", farHex: "#28364f", waterHex: "#122634", biome: "abbey", innerRadius: 96 }));

  const swampWaterMat = createAnimatedWaterMaterial({ colorHex: "#163b48", opacity: 0.84, repeat: 10, foamTint: "#67e8f9", deepTint: "#081722", waveAmp: 0.02 });
  const marshPlane = new THREE.Mesh(b.track(new THREE.PlaneGeometry(128, 128).rotateX(-Math.PI / 2)), swampWaterMat);
  marshPlane.position.y = -0.16;
  b.group.add(marshPlane);
  b.addDepthRect(0, 8, 60, 52, -0.34, 0.5);
  b.addSurfaceZone(0, 8, 60, 52, "water");
  b.animators.push((_dt, t) => {
    swampWaterMat.map.offset.x = (t * 0.018) % 1;
    swampWaterMat.bumpMap.offset.y = (t * 0.024) % 1;
  });

  // Sagging Elevated Timber Boardwalks traversing the misty bog (y = 0.18)
  const plank = getArenaMaterial("nordicTimber");
  const boardwalkSpecs = [
    [0, 6, 8.0, 54],       // N-S Main Spine from Abbey Hill to South Boat Dock
    [-16, 6, 32, 5.4],     // West branch to Timber Village & Swamp Inn
    [18, 14, 36, 5.4],     // East branch to Hollow-Tree Grotto & Barrows Mounds
    [0, 48, 14, 8.0]       // South Swamp Boat Dock!
  ];
  for (const [bx, bz, bw, bd] of boardwalkSpecs) {
    const deck = new THREE.Mesh(b.track(b.makeBeveledBox(bw, 0.22, bd, 0.03, 1.6)), plank);
    deck.position.set(bx, 0.08, bz);
    deck.receiveShadow = true;
    deck.castShadow = true;
    b.group.add(deck);
    b.addFlatPlatform(bx, bz, bw * 0.5, bd * 0.5, 0.2, "timber");
  }
  // Moored wooden swamp skiff at South Boat Dock
  b.addBoxProp(2.4, 0.65, 5.8, plank, 5.5, -0.05, 52, { cover: true });

  // DISTRICT 1 (NORTH HILL): Towering 3-Floor Gothic Abbey / Slayer Tower!
  const hill = new THREE.Mesh(b.track(b.makeBeveledBox(42, 0.55, 32, 0.08, 2.2)), getArenaMaterial("manorStone"));
  hill.position.set(0, -0.05, -42);
  b.group.add(hill);
  b.addFlatPlatform(0, -42, 21, 16, 0.22, "cobblestone");

  const abbeyStair12 = { minX: -9.5, maxX: -6.2, minZ: -44.5, maxZ: -38.0 };
  const abbeyLad23 = { minX: 6.5, maxX: 8.8, minZ: -46.5, maxZ: -44.2 };
  const abbey = addEnterableBuilding(b, {
    cx: 0, cz: -41, w: 22, d: 20,
    wallMatName: "manorStone", trimMatName: "wroughtIron", floorMatName: "cobble", roofMatName: "manorStone", roofKind: "spire",
    stories: [
      {
        floorY: 0.22, height: 4.2, floorLabel: "1F", surface: "crypt", stainedGlass: true, windowHex: "#a855f7", lightHex: "#c084fc",
        doors: { south: [{ offset: 11, width: 3.4, hinged: true, portcullis: true }], east: [{ offset: 10, width: 2.2, hinged: true }], west: [{ offset: 10, width: 2.2, hinged: true }] }
      },
      { floorY: 4.42, height: 3.9, floorLabel: "2F", floorHoles: [abbeyStair12], stainedGlass: true, windowHex: "#38bdf8" },
      { floorY: 8.32, height: 3.6, floorLabel: "3F", floorHoles: [abbeyLad23], openSides: { south: true } }
    ]
  });
  addGrandStaircase(b, abbey.storyGroups["1F"], { cx: -7.8, cz: -41.2, width: 2.5, length: 5.8, y0: 0.22, y1: 4.42, axis: "z", dir: -1, matName: "manorStone" });
  addClimbableLadder(b, abbey.storyGroups["2F"], { x: 7.6, z: -45.2, yBottom: 4.42, yTop: 8.32, rotY: 0 });
  buildAbbeyCandleAltar(b, 0, -47.5);
  buildFallenBellMonument(b, 0, -34.5);
  addZiplineShortcut(b, { x0: 0, y0: 8.32, z0: -31.5, x1: 0, y1: 0.2, z1: 6, label: "Zipline from Abbey Belfry (E)" });

  furnishInterior(b, abbey.interiorGroups["1F"], [
    { kind: "rug", x: 0, y: 0.22, z: -41, w: 4.8, d: 13.5 },
    { kind: "stained_shaft", x: -6.5, y: 0.22, z: -42, colorHex: "#a855f7" },
    { kind: "stained_shaft", x: 6.5, y: 0.22, z: -42, colorHex: "#38bdf8" }
  ]);
  furnishInterior(b, abbey.interiorGroups["2F"], [
    { kind: "armor_rack", x: -5, y: 4.42, z: -47 },
    { kind: "armor_rack", x: 5, y: 4.42, z: -47 },
    { kind: "bookshelf", x: 0, y: 4.42, z: -49.5, w: 4.6 }
  ]);

  // DISTRICT 2 (WEST VILLAGE & EAST GROTTO): Swamp Inn (1F + B1 Secret Tunnel to Boat Dock) & Hollow-Tree Nature Grotto!
  const innTrap = { minX: -39.2, maxX: -37.2, minZ: 8.2, maxZ: 10.2 };
  const swampInn = addEnterableBuilding(b, {
    cx: -35, cz: 6, w: 15, d: 14,
    wallMatName: "nordicTimber", trimMatName: "manorStone", floorMatName: "timberPlank", roofMatName: "manorStone", chimney: true,
    stories: [
      { floorY: -4.2, height: 3.7, floorLabel: "B1", surface: "crypt", wallMatName: "manorStone", floorMatName: "cobble", doors: { south: [{ offset: 7.5, width: 2.8 }] } },
      { floorY: 0.2, height: 3.8, floorLabel: "1F", floorHoles: [innTrap], buildSlab: true, doors: { east: [{ offset: 7, width: 2.3, hinged: true }] } }
    ]
  });
  addClimbableLadder(b, null, { x: -38.2, z: 9.2, yBottom: -4.2, yTop: 0.2, trapdoor: true, label: "Inn Smuggler Trapdoor (E)" });
  // Secret B1 tunnel from Inn (z = 13) to South Swamp Boat Dock (-3.5, 47.5)!
  const dockTun = new THREE.Group();
  b.registerBasementGroup(dockTun);
  const tunMesh = new THREE.Mesh(b.track(b.makeBeveledBox(42, 0.26, 38, 0.02, 1.8)), getArenaMaterial("cobble"));
  tunMesh.position.set(-21, -4.32, 32);
  dockTun.add(tunMesh);
  b.addBasementBoxWalls(dockTun, -21, 32, 41.8, 37.8, -4.2, 3.8, "manorStone", { openNorth: true, lightHex: "#38bdf8" });
  b.addFlatPlatform(-21, 32, 20.8, 18.8, -4.2, "crypt");
  addClimbableLadder(b, null, { x: -3.5, z: 47.5, yBottom: -4.2, yTop: 0.2, trapdoor: true, label: "Boat Dock Secret Hatch (E)" });
  furnishInterior(b, swampInn.interiorGroups["1F"], [
    { kind: "hearth", x: -35, y: 0.2, z: 11.8, rotY: Math.PI },
    { kind: "feast_table", x: -33.5, y: 0.2, z: 5.2, w: 4.8 }
  ]);

  // Hollow-Tree Nature Grotto (cx = 26, cz = -4) anchored cleanly to ground
  const grottoDome = new THREE.Mesh(b.track(makeSmoothFoliageGeo(309, 6.2, 4.4, 6.2, 18, 12)), getArenaMaterial("oakBark"));
  grottoDome.position.set(26, 0.05, -4);
  b.group.add(grottoDome);
  b.addFlatPlatform(26, -4, 5.2, 5.2, 0.24, "grass");
  b.addSpeedRunePad(26, -4, "#4ade80", "NATURE GROTTO BLESSING!");

  // DISTRICT 3 (SE): 4 Barrows-Style Burial Mounds + 2 Enterable B1 Crypt Vaults!
  const moundCoords = [[22, 26, true], [42, 26, false], [22, 44, false], [42, 44, true]];
  for (const [mx, mz, hasCrypt] of moundCoords) {
    const mound = new THREE.Mesh(b.track(makeDisplacedBoulderGeo(Math.round(mx + mz), 7.2, 2.8, 7.2, 2)), getArenaMaterial("gladeMoss"));
    mound.position.set(mx, 0.4, mz);
    mound.receiveShadow = true;
    b.group.add(mound);
    b.addRadialHill(mx, mz, 3.4, 7.4, 2.35, "grass");
    b.addFlatPlatform(mx, mz, 3.4, 3.4, 2.35, "grass");
    addGrandStaircase(b, b.group, { cx: mx, cz: mz - 5.2, width: 2.2, length: 4.2, y0: 0.1, y1: 2.35, axis: "z", dir: 1, matName: "manorStone" });

    if (hasCrypt) {
      const crypt = addEnterableBuilding(b, {
        cx: mx, cz: mz, w: 12, d: 12, wallMatName: "manorStone", floorMatName: "cobble", plinth: false,
        stories: [{ floorY: -4.2, height: 3.6, floorLabel: "B1", surface: "crypt", lightHex: "#38bdf8" }]
      });
      crypt.roofGroup.visible = false;
      addClimbableLadder(b, null, { x: mx, z: mz + 0.5, yBottom: -4.2, yTop: 2.35, trapdoor: true, label: "Descend Barrows Crypt (E)" });
      furnishInterior(b, crypt.interiorGroups["B1"], [
        { kind: "sarcophagus", x: mx, y: -4.2, z: mz - 2.2 },
        { kind: "treasure_chest", x: mx + 3.5, y: -4.2, z: mz + 2.8 }
      ]);
    }
  }

  for (const [tx, tz, s] of [[-16, -18, 1], [16, -18, 2], [-46, -24, 3], [46, -22, 4], [-22, 32, 5], [-46, 38, 6], [12, 34, 7]]) {
    const tr = buildUpgradedSplineTree({ kind: s % 2 === 0 ? "dead" : "willow", seed: 50 + s, height: 6.2 });
    tr.group.position.set(tx, -0.1, tz);
    b.group.add(tr.group);
    b.addCollider(tx, tz, 0.7, 0.7, 5);
    b.addFoliageZone(tx, tz, 3.2);
  }
  for (const [lx, lz] of [[-4, -14], [4, -14], [-4, 18], [4, 18], [-18, 6], [18, 14]]) {
    b.addLanternPost(lx, lz, { iron: true, dashShrine: Math.abs(lz) === 18 });
  }
  b.addGroundMist({ count: 24, areaHalf: 56, y: 0.25, colorHex: "#7dd3fc", opacity: 0.22, seed: 303 });
  b.addAmbientWildlife({ kind: "bats", count: 14, radius: 32, yMin: 5.5, yMax: 13.0, colorHex: "#1e1b4b", secondaryHex: "#4c1d95", seed: 33 });
  b.addBiomeParticles({ kind: "fireflies", count: 120, colorHex: "#67e8f9", secondaryHex: "#a7f3d0", yMin: 0.3, yMax: 5.4, size: 0.2 });

  return b.buildResult({
    top: "#0f172a",
    horizon: "#24344d",
    bottom: "#111827",
    fog: "#1c263b",
    fogDensity: 0.0058,
    sunCol: "#cfe2ff",
    sunI: 1.56,
    hemiTop: "#89a3c4",
    hemiBot: "#2b3952",
    hemiI: 0.92,
    exposure: 0.92,
    bloomStrength: 0.34,
    bloomThreshold: 0.96,
    stars: 0.85
  });
}

/* ========================================================================= */
/* 4. Frontier Ruined Monastery (120m x 120m | Default: sunlit_arch_gi)      */
/* ========================================================================= */

export function buildFrontierMonastery(b) {
  b.buildGround("cobble", { meters: 2.4, warmHex: "#fde68a", coolHex: "#cbd5e1", macroStrength: 0.2 });
  b.buildPerimeterWalls("limestone", { height: 3.2 });
  b.group.add(buildUpgradedExteriorHorizon({ groundHex: "#7c8a5e", ridgeHex: "#666b5e", farHex: "#93adc2", biome: "castle", innerRadius: 88 }));

  const stone = getArenaMaterial("limestone");
  const charred = getArenaMaterial("charredAshlar");
  const wood = getArenaMaterial("timberPlank");

  // Wide East-West Frontier Dry Ditch at z = -8 (visible shallow mud trench + stone curbs, never sinking under ground!)
  const ditchTrench = new THREE.Mesh(b.track(b.makeBeveledBox(118, 0.14, 6.4, 0.03, 2.0)), getArenaMaterial("mudSludge"));
  ditchTrench.position.set(0, -0.02, -8);
  ditchTrench.receiveShadow = true;
  b.group.add(ditchTrench);
  for (const czCurb of [-11.35, -4.65]) {
    const curb = new THREE.Mesh(b.track(b.makeBeveledBox(118, 0.32, 0.45, 0.03, 1.8)), charred);
    curb.position.set(0, 0.14, czCurb);
    b.group.add(curb);
  }
  b.addDepthRect(0, -8, 58, 3.0, -0.06, 0.5);
  b.addSurfaceZone(0, -8, 58, 3.2, "mud");
  for (const px of [-32, 0, 32]) {
    const plankSpan = new THREE.Mesh(b.track(b.makeBeveledBox(4.2, 0.24, 8.6, 0.03, 1.5)), wood);
    plankSpan.position.set(px, 0.12, -8);
    plankSpan.castShadow = true;
    b.group.add(plankSpan);
    b.addFlatPlatform(px, -8, 2.1, 4.3, 0.24, "timber");
  }

  // DISTRICT 1 (SE): Sunlit 2-Floor Monastery, Cloister Arches & Herb Garden!
  const monStair = { minX: 11.2, maxX: 14.2, minZ: 22.0, maxZ: 28.0 };
  const monastery = addEnterableBuilding(b, {
    cx: 22, cz: 26, w: 24, d: 20,
    wallMatName: "limestone", trimMatName: "whiteLimestone", floorMatName: "marble", roofMatName: "terracotta",
    stories: [
      {
        floorY: 0, height: 4.1, floorLabel: "1F", stainedGlass: true, windowHex: "#fbbf24",
        doors: { north: [{ offset: 12, width: 3.2, hinged: true }], west: [{ offset: 10, width: 2.8, hinged: true }] }
      },
      { floorY: 4.1, height: 3.6, floorLabel: "2F", floorHoles: [monStair], stainedGlass: true, windowHex: "#fde68a" }
    ]
  });
  addGrandStaircase(b, monastery.storyGroups["1F"], { cx: 12.7, cz: 25.0, width: 2.4, length: 5.4, y0: 0, y1: 4.1, axis: "z", dir: 1, matName: "marble" });
  furnishInterior(b, monastery.interiorGroups["1F"], [
    { kind: "altar", x: 22, y: 0, z: 33.2, rotY: Math.PI },
    { kind: "pew", x: 18, y: 0, z: 24, w: 3.2 },
    { kind: "pew", x: 26, y: 0, z: 24, w: 3.2 },
    { kind: "stained_shaft", x: 22, y: 0, z: 29, colorHex: "#fde047" }
  ]);
  furnishInterior(b, monastery.interiorGroups["2F"], [
    { kind: "bookshelf", x: 28, y: 4.1, z: 34.5, w: 5.0 },
    { kind: "rug", x: 22, y: 4.1, z: 26, w: 7.5, d: 6.5 }
  ]);

  // Sunlit Cloister Fountain & Herb Garden Beds west of Monastery
  const cloisterFountain = buildUpgradedTieredFountain({ stoneMat: stone, radius: 2.2 });
  cloisterFountain.group.position.set(2, 0, 26);
  b.group.add(cloisterFountain.group);
  b.addCollider(2, 26, 2.25, 2.25, 2.5);
  b.animators.push((dt, t) => cloisterFountain.update(dt, t));
  for (const [hx, hz] of [[2, 15], [2, 37], [-8, 26]]) {
    b.addSculptedHedge(hx, hz, 4.6, 1.35, 1.8, { flowers: true });
  }

  // DISTRICT 2 (WEST): Furnace Forge Shed, Lever Gatehouse & B1 Underground Lever Cellar beneath Ditch!
  const forge = addEnterableBuilding(b, {
    cx: -34, cz: 24, w: 14, d: 13,
    wallMatName: "limestone", roofMatName: "charredAshlar", chimney: true,
    stories: [{ floorY: 0, height: 3.8, floorLabel: "1F", doors: { east: [{ offset: 6.5, width: 2.6, hinged: true }] } }]
  });
  furnishInterior(b, forge.interiorGroups["1F"], [
    { kind: "hearth", x: -39, y: 0, z: 24, rotY: Math.PI / 2 },
    { kind: "armor_rack", x: -34, y: 0, z: 19.5 }
  ]);

  const gateTrap = { minX: -35.2, maxX: -33.2, minZ: -25.2, maxZ: -23.2 };
  addEnterableBuilding(b, {
    cx: -34, cz: -24, w: 13, d: 13,
    wallMatName: "charredAshlar", roofKind: "crenellated", roofWalkable: true,
    stories: [{ floorY: 0, height: 3.9, floorLabel: "1F", floorHoles: [gateTrap], buildSlab: true, doors: { south: [{ offset: 6.5, width: 2.4, hinged: true }], east: [{ offset: 6.5, width: 2.4 }] } }]
  });
  addTeleportLever(b, { x: -37.5, y: 0, z: -26.5, destX: 28, destY: 3.9, destZ: -36, label: "Pull Frontier Warp Lever (E)" });

  // B1 Underground Lever Cellar linking Gatehouse (-34, -24) beneath Ditch to Cloister Courtyard (6, 20)!
  const cellarGrp = new THREE.Group();
  b.registerBasementGroup(cellarGrp);
  const celFloor = new THREE.Mesh(b.track(b.makeBeveledBox(52, 0.26, 8, 0.02, 1.8)), getArenaMaterial("cobble"));
  celFloor.position.set(-14, -4.32, -2);
  celFloor.rotation.y = -0.78;
  cellarGrp.add(celFloor);
  b.addBasementBoxWalls(cellarGrp, -14, -2, 50, 50, -4.2, 3.8, "charredAshlar", { lightHex: "#f59e0b" });
  b.addFlatPlatform(-14, -2, 26, 26, -4.2, "crypt");
  addClimbableLadder(b, null, { x: -34.2, z: -24.2, yBottom: -4.2, yTop: 0, trapdoor: true, label: "Gatehouse Cellar Trapdoor (E)" });
  addClimbableLadder(b, null, { x: 6.0, z: 18.0, yBottom: -4.2, yTop: 0, trapdoor: true, label: "Cloister Cellar Trapdoor (E)" });

  // DISTRICT 3 (NORTH): Charred Stone Ruin Colonnades, Rubble Barricades & Climbable Ruined Watchtower!
  for (const [ax, az, ry] of [[-14, -30, 0], [0, -36, 0.2], [12, -28, -0.2]]) {
    const arch = buildUpgradedStoneArchway({ width: 5.6, height: 4.8, depth: 1.2, stoneMat: charred, gothic: true, ivy: true });
    arch.position.set(ax, 0, az);
    arch.rotation.y = ry;
    b.group.add(arch);
    b.addCover(ax, az, 3.2);
  }
  const watchtower = addEnterableBuilding(b, {
    cx: 28, cz: -36, w: 10, d: 10,
    wallMatName: "charredAshlar", roofKind: "crenellated", roofWalkable: true,
    roofOpenings: [{ minX: 26.8, maxX: 29.2, minZ: -39.2, maxZ: -37.0 }],
    stories: [{ floorY: 0, height: 3.9, floorLabel: "1F", doors: { south: [{ offset: 5, width: 2.4 }] } }]
  });
  addClimbableLadder(b, watchtower.storyGroups["1F"], { x: 28, z: -38.0, yBottom: 0, yTop: 3.9, rotY: 0 });
  b.addBrazier(-14, -22, { boostRing: true });
  b.addBrazier(14, -22, { boostRing: true });
  addVaultShortcut(b, { x: -16, z: -8, rotY: 0, kind: "crumbling_wall", label: "Leap Ditch Narrowing (E)" });

  b.addSunbeams([[22, 5.2, 26, -0.28], [2, 4.8, 26, -0.3], [-14, 5.0, -30, -0.26]], "#fff3c4", 0.11);
  b.addAmbientWildlife({ kind: "birds", count: 10, radius: 36, yMin: 7.5, yMax: 13.5, colorHex: "#fef3c7", secondaryHex: "#cbd5e1", seed: 44 });
  b.addBiomeParticles({ kind: "glints", count: 95, colorHex: "#fde68a", secondaryHex: "#ffffff", yMin: 0.4, yMax: 6.0, size: 0.15 });

  return b.buildResult({
    top: "#2f74c4",
    horizon: "#e2ecf5",
    bottom: "#85745e",
    fog: "#d8e4f0",
    fogDensity: 0.0036,
    sunCol: "#fff2cc",
    sunI: 2.02,
    hemiTop: "#e0f2fe",
    hemiBot: "#a38768",
    hemiI: 0.92,
    cloudOpacity: 0.35
  });
}

/* ========================================================================= */
/* 5. Volcanic Jungle Rim (130m x 130m | Default: volcanic_hdr)              */
/* ========================================================================= */

export function buildVolcanicJungle(b) {
  b.buildGround("jungleSand", { meters: 2.5, warmHex: "#fde68a", coolHex: "#57534e", macroStrength: 0.22 });
  b.buildPerimeterWalls("basalt", { height: 3.2 });
  b.group.add(buildUpgradedExteriorHorizon({ groundHex: "#1e4620", ridgeHex: "#27272a", farHex: "#451a03", waterHex: "#0e7490", biome: "volcano", innerRadius: 96 }));

  const basalt = getArenaMaterial("basalt");
  const wood = getArenaMaterial("timberPlank");

  // DISTRICT 1 (SOUTH & EAST): Tropical Ocean Surf, Eastern Bamboo Pier & Whitewashed Banana Plantation!
  const seaMat = createAnimatedWaterMaterial({ colorHex: "#0ea5e9", opacity: 0.82, repeat: 8 });
  const sea = new THREE.Mesh(b.track(new THREE.PlaneGeometry(128, 24).rotateX(-Math.PI / 2)), seaMat);
  sea.position.set(0, -0.08, 52);
  b.group.add(sea);
  b.addDepthRect(0, 52, 62, 11, -0.4, 0.8);
  b.addSurfaceZone(0, 52, 62, 11, "water");

  // Eastern Bamboo Fishing Pier extending over surf (x = 42, z = 46)
  const pier = new THREE.Mesh(b.track(b.makeBeveledBox(6.4, 0.24, 22, 0.03, 1.5)), wood);
  pier.position.set(42, 0.52, 46);
  pier.castShadow = true;
  b.group.add(pier);
  b.addFlatPlatform(42, 46, 3.2, 11, 0.64, "timber");
  b.addRamp(38.8, 45.2, 31, 35.5, "z", 0, 0.64, "timber");

  // Banana Plantation enclosed by whitewashed fences + vault shortcuts (x = 14..46, z = 6..30)
  b.addWoodenFence(14, 6, 46, 6);
  b.addWoodenFence(14, 30, 46, 30);
  b.addWoodenFence(46, 6, 46, 30);
  addVaultShortcut(b, { x: 30, z: 6, rotY: 0, kind: "fence", label: "Vault Plantation Fence (E)" });
  addVaultShortcut(b, { x: 30, z: 30, rotY: 0, kind: "fence", label: "Vault Plantation Fence (E)" });
  for (let px = 18; px <= 42; px += 8) {
    for (let pz = 11; pz <= 26; pz += 7.5) {
      const palm = buildUpgradedSplineTree({ kind: "palm", seed: px * 3 + pz, height: 6.2 });
      palm.group.position.set(px, 0, pz);
      b.group.add(palm.group);
      b.addCollider(px, pz, 0.45, 0.45, 5);
      b.addFoliageZone(px, pz, 2.8);
    }
  }

  // DISTRICT 2 (NORTH-CENTRAL): Terraced Basalt Jungle Ridge & Smoking Volcanic Crater Rim (y = 2.8)!
  const craterX = -6;
  const craterZ = -20;
  const rimTerrace = new THREE.Mesh(b.track(new THREE.CylinderGeometry(15, 22, 2.8, 24)), basalt);
  rimTerrace.position.set(craterX, 1.4, craterZ);
  rimTerrace.receiveShadow = true;
  rimTerrace.castShadow = true;
  const calderaPit = new THREE.Mesh(b.track(new THREE.CylinderGeometry(5.5, 4.2, 0.35, 20)), getArenaMaterial("lavaCrust"));
  calderaPit.position.set(craterX, 2.7, craterZ);
  b.group.add(rimTerrace, calderaPit);
  b.addRadialHill(craterX, craterZ, 14.5, 22.0, 2.8, "lava_rock");
  b.addFlatPlatform(craterX, craterZ, 13.5, 13.5, 2.8, "lava_rock");
  addGrandStaircase(b, b.group, { cx: craterX, cz: craterZ + 17.5, width: 4.2, length: 8.2, y0: 0, y1: 2.8, axis: "z", dir: -1, matName: "basalt" });
  addGrandStaircase(b, b.group, { cx: craterX + 17.5, cz: craterZ, width: 3.6, length: 8.2, y0: 0, y1: 2.8, axis: "x", dir: -1, matName: "basalt" });

  buildVolcanicGuardianTotem(b, craterX - 8, craterZ + 12, 0.3);
  buildVolcanicGuardianTotem(b, craterX + 8, craterZ + 12, -0.3);
  b.addLavaCrater(craterX - 18, craterZ - 14, 3.2, 2.4, 0.3);
  b.addLavaCrater(22, -26, 3.4, 2.4, -0.4);
  b.addSteamGeyser(-28, 8);
  b.addSteamGeyser(10, -4);
  const craterSmoke = createSteamPlume({ count: 12, height: 7.5, spread: 1.4, baseSize: 1.4, endSize: 4.2, colorHex: "#57534e", opacity: 0.42, speed: 0.55, track: (o) => b.track(o) });
  craterSmoke.group.position.set(craterX, 3.0, craterZ);
  b.group.add(craterSmoke.group);
  b.animators.push(craterSmoke.update);

  // DISTRICT 3 (B1 SUBTERRANEAN VOLCANIC DUNGEON, y = -4.6): Crater Rope, Lava River, Obsidian Portal & Dragon-Den!
  addClimbableLadder(b, null, {
    x: craterX, z: craterZ + 2.2, yBottom: -4.6, yTop: 2.8, rope: true,
    label: "Crater Rope to Volcanic Dungeon (E)"
  });

  const dungeon = new THREE.Group();
  b.registerBasementGroup(dungeon);
  const cavW = 54;
  const cavD = 48;
  const cavFloor = new THREE.Mesh(b.track(b.makeBeveledBox(cavW, 0.35, cavD, 0.04, 2.2)), basalt);
  cavFloor.position.set(-10, -4.78, -4);
  cavFloor.receiveShadow = true;
  dungeon.add(cavFloor);
  b.addFlatPlatform(-10, -4, cavW * 0.5, cavD * 0.5, -4.6, "lava_rock");

  // Subterranean Cavern Perimeter Rock Walls + Magma Sconces
  b.addBasementBoxWalls(dungeon, -10, -4, cavW, cavD, -4.6, 4.2, "basalt", { lightHex: "#f97316" });

  // Flowing Underground Molten Lava River + Bouncy Basalt Stepping Stones!
  const lavaBase = getArenaMaterial("lavaCrust");
  const moltenMat = b.track(enhanceMoltenLavaMaterial(lavaBase.clone()));
  const lavaRiver = new THREE.Mesh(b.track(new THREE.PlaneGeometry(52, 6.2).rotateX(-Math.PI / 2)), moltenMat);
  lavaRiver.position.set(-10, -4.54, -4);
  dungeon.add(lavaRiver);
  for (const sx of [-24, -14, -4, 6]) {
    const pad = new THREE.Mesh(b.track(new THREE.CylinderGeometry(1.55, 1.75, 0.36, 12)), basalt);
    pad.position.set(sx, -4.44, -4);
    dungeon.add(pad);
    b.addEffectZone((px, py, pz) => {
      if (Math.abs(py + 4.6) < 0.9 && Math.hypot(px - sx, pz + 4) < 1.65) {
        return { triggerBoost: true, boostMult: 1.45, boostDur: 2.2, triggerHop: true, jumpVel: 6.4, label: "MAGMA STEPPING STONE HOP!", kind: "boost" };
      }
      return null;
    });
  }

  // Gold Ore Veins, Glowing Obsidian Arched Portal Alcove & Vaulted Dragon-Den Stone Ribs!
  const goldMat = getArenaMaterial("brass");
  for (const [gx, gz] of [[-32, -18], [-28, 12], [12, -18]]) {
    const oreRock = new THREE.Mesh(b.track(makeDisplacedBoulderGeo(Math.round(Math.abs(gx * 7 + gz)), 1.6, 1.3, 1.5, 1)), basalt);
    oreRock.position.set(gx, -4.0, gz);
    const vein = new THREE.Mesh(b.track(new THREE.DodecahedronGeometry(0.65, 0)), goldMat);
    vein.position.set(gx + 0.4, -3.7, gz + 0.3);
    dungeon.add(oreRock, vein);
  }
  const obsPortal = buildUpgradedStoneArchway({ width: 5.4, height: 4.4, depth: 1.1, stoneMat: basalt, gothic: true });
  obsPortal.position.set(10, -4.6, -22);
  const portalPane = new THREE.Mesh(b.track(new THREE.PlaneGeometry(3.2, 3.6)), getOpticalGlassMaterial("#a855f7", { stained: true, emissiveIntensity: 1.4 }));
  portalPane.position.set(0, 2.0, 0);
  obsPortal.add(portalPane);
  dungeon.add(obsPortal);

  // Dragon-Den Chamber Stone Ribs + Hoard Chests (south side of B1 cavern)
  const ribGeo = b.track(new THREE.TorusGeometry(6.5, 0.42, 8, 18, Math.PI));
  for (const rz of [4, 9, 14]) {
    const rib = new THREE.Mesh(ribGeo, getArenaMaterial("limestone"));
    rib.position.set(-10, -4.6, rz);
    dungeon.add(rib);
  }
  furnishInterior(b, dungeon, [
    { kind: "treasure_chest", x: -12, y: -4.6, z: 14 },
    { kind: "treasure_chest", x: -8, y: -4.6, z: 14 }
  ]);

  // Secret Dungeon Push-Wall Shortcut emerging at West Jungle Waterfall Cave (-36, 18)!
  addSecretRotatingWall(b, dungeon, { x: -34, y: -4.6, z: 14, width: 2.6, height: 3.4, wallMatName: "basalt", label: "Push Loose Cavern Rock (E)", floorLabel: "B1" });
  addClimbableLadder(b, null, { x: -35, z: 17.5, yBottom: -4.6, yTop: 0, rope: true, label: "Waterfall Cavern Rope (E)" });

  addFlagstonePathRibbon(b, [[42, 31], [14, 18], [-6, -2]], { matName: "basalt", width: 2.6 });
  addFlagstonePathRibbon(b, [[-6, 18], [-34, 18]], { matName: "basalt", width: 2.4 });
  addInstancedFoliageField(b, { kind: "fern", count: 160, areaHalf: 56, seed: 505, avoidFn: (x, z) => z > 38 || Math.hypot(x - craterX, z - craterZ) < 23 });
  b.addBiomeParticles({ kind: "embers", count: 130, colorHex: "#fb923c", secondaryHex: "#fde047", yMin: 0.2, yMax: 8.5, size: 0.18 });

  return b.buildResult({
    top: "#1e1b2e",
    horizon: "#7c2d12",
    bottom: "#1c1917",
    fog: "#2d1d1c",
    fogDensity: 0.0048,
    sunCol: "#ffedd5",
    sunI: 1.78,
    hemiTop: "#fdba74",
    hemiBot: "#292524",
    hemiI: 0.72,
    exposure: 0.94,
    bloomStrength: 0.46,
    bloomThreshold: 0.92
  });
}

/* ========================================================================= */
/* 6. Canopy Treetop Village (125m x 125m | Default: aaa_cel_toon)           */
/* ========================================================================= */

export function buildCanopyVillage(b) {
  b.buildGround("meadowGrass", { meters: 2.5, warmHex: "#d9f99d", coolHex: "#86efac", macroStrength: 0.22 });
  b.buildPerimeterWalls("nordicTimber", { height: 3.2 });
  b.group.add(buildUpgradedExteriorHorizon({ groundHex: "#3f6e36", ridgeHex: "#2d5438", farHex: "#69968d", innerRadius: 92 }));

  const bark = getArenaMaterial("oakBark");
  const plank = getArenaMaterial("timberPlank");
  const darkWood = getArenaMaterial("nordicTimber");
  const foliageMat = getArenaMaterial("topiaryHedge");

  // DISTRICT 1 (CENTER): Colossal Buttressed Grand Tree with 3-Floor Walk-In Interior!
  // 1F Hollow Root Hall (y=0) -> 2F Tavern / Fruit-Bar Loft (y=4.5) -> 3F Upper Glider Terrace (y=8.8)
  const grandStairHole = { minX: -5.5, maxX: -2.2, minZ: -9.5, maxZ: -3.2 };
  const grandLadHole = { minX: 2.8, maxX: 5.0, minZ: -9.5, maxZ: -7.2 };
  const grandTree = addEnterableBuilding(b, {
    cx: 0, cz: -6, w: 18, d: 18,
    wallMatName: "oakBark", trimMatName: "nordicTimber", floorMatName: "timberPlank", roofMatName: "topiaryHedge", roofKind: "crenellated",
    roofWalkable: true,
    roofOpenings: [grandLadHole],
    stories: [
      {
        floorY: 0, height: 4.5, floorLabel: "1F",
        doors: {
          south: [{ offset: 9, width: 3.4, hinged: true }],
          north: [{ offset: 9, width: 3.0 }],
          east: [{ offset: 9, width: 2.8 }],
          west: [{ offset: 9, width: 2.8 }]
        }
      },
      {
        floorY: 4.5, height: 4.3, floorLabel: "2F", floorHoles: [grandStairHole],
        doors: {
          north: [{ offset: 9, width: 3.0 }],
          south: [{ offset: 9, width: 3.0 }],
          east: [{ offset: 9, width: 3.0 }],
          west: [{ offset: 9, width: 3.0 }]
        }
      }
    ]
  });
  // Colossal flared exterior root buttresses & soaring leafy crown above 3F Glider Terrace!
  for (let i = 0; i < 6; i += 1) {
    const a = (i / 6) * Math.PI * 2 + 0.4;
    const rootGeo = b.track(makeTaperedCurveTrunkGeo([
      [Math.cos(a) * 14.5, 0, -6 + Math.sin(a) * 14.5],
      [Math.cos(a) * 10.5, 2.8, -6 + Math.sin(a) * 10.5],
      [Math.cos(a) * 8.6, 5.5, -6 + Math.sin(a) * 8.6]
    ], 1.15, 0.45, 8, 10));
    const rm = new THREE.Mesh(rootGeo, bark);
    rm.castShadow = true;
    b.group.add(rm);
  }
  const crownCanopy = new THREE.Mesh(b.track(makeSmoothFoliageGeo(601, 16, 6.5, 16, 20, 12)), foliageMat);
  crownCanopy.position.set(0, 15.2, -6);
  grandTree.roofGroup.add(crownCanopy);

  addGrandStaircase(b, grandTree.storyGroups["1F"], { cx: -3.8, cz: -6.4, width: 2.5, length: 5.8, y0: 0, y1: 4.5, axis: "z", dir: -1, matName: "timberPlank" });
  addClimbableLadder(b, grandTree.storyGroups["2F"], { x: 3.9, z: -8.3, yBottom: 4.5, yTop: 8.8, rotY: 0, label: "Climb to Glider Terrace (E)" });

  // Wooden Canopy Glider prop on 3F Terrace + Zipline down to Ball Pitch!
  const gliderWing = new THREE.Mesh(b.track(b.makeBeveledBox(6.8, 0.14, 2.2, 0.02, 1.4)), getArenaMaterial("stripedWarm"));
  gliderWing.position.set(0, 9.8, -2.0);
  grandTree.roofGroup.add(gliderWing);
  addZiplineShortcut(b, { x0: 0, y0: 8.8, z0: 2.2, x1: 0, y1: 0, z1: 30, label: "Glider Zipline to Ball Pitch (E)" });

  furnishInterior(b, grandTree.interiorGroups["1F"], [
    { kind: "rug", x: 2, y: 0, z: -6, w: 6, d: 6 },
    { kind: "treasure_chest", x: 5.5, y: 0, z: -11 }
  ]);
  furnishInterior(b, grandTree.interiorGroups["2F"], [
    { kind: "shop_counter", x: 4.5, y: 4.5, z: -3.0, w: 4.5, rotY: Math.PI },
    { kind: "feast_table", x: 1.5, y: 4.5, z: -10.5, w: 5.0 },
    { kind: "rug", x: 0, y: 4.5, z: -6, w: 8, d: 8 }
  ]);

  // DISTRICT 2: 4 Orthogonal Satellite Canopy Treehouses (y = 4.5) linked by Walkable Rope-and-Plank Bridges!
  const satCoords = [[-32, -6], [32, -6], [-32, -34], [32, -34]];
  for (const [tx, tz] of satCoords) {
    const trunk = new THREE.Mesh(b.track(new THREE.CylinderGeometry(2.4, 3.4, 4.5, 12)), bark);
    trunk.position.set(tx, 2.25, tz);
    trunk.castShadow = true;
    b.group.add(trunk);
    b.addCollider(tx, tz, 2.5, 2.5, 4.4);
    addEnterableBuilding(b, {
      cx: tx, cz: tz, w: 10, d: 10,
      wallMatName: "timberPlank", trimMatName: "nordicTimber", roofMatName: "topiaryHedge", plinth: false,
      stories: [{
        floorY: 4.5, height: 3.5, floorLabel: "2F",
        openSides: { east: tx < 0, west: tx > 0, north: tz > -15, south: tz < -15 }
      }]
    });
  }

  // Orthogonal Rope-and-Plank Bridges with Safe Side-Rail Colliders
  const buildRopeBridge = (x0, z0, x1, z1, y = 4.5) => {
    const dx = x1 - x0;
    const dz = z1 - z0;
    const len = Math.hypot(dx, dz);
    const cx = (x0 + x1) * 0.5;
    const cz = (z0 + z1) * 0.5;
    const alongX = Math.abs(dx) >= Math.abs(dz);
    const yaw = alongX ? Math.PI / 2 : 0;
    const span = new THREE.Mesh(b.track(b.makeBeveledBox(3.0, 0.18, len + 0.4, 0.02, 1.5)), plank);
    span.position.set(cx, y - 0.08, cz);
    span.rotation.y = yaw;
    span.castShadow = true;
    b.group.add(span);
    for (const side of [-1.42, 1.42]) {
      const rx = alongX ? cx : cx + side;
      const rz = alongX ? cz + side : cz;
      const rope = new THREE.Mesh(b.track(b.makeBeveledBox(0.1, 0.95, len + 0.2, 0.01, 1.2)), darkWood);
      rope.position.set(rx, y + 0.48, rz);
      rope.rotation.y = yaw;
      b.group.add(rope);
      b.addFloorCollider(rx, rz, alongX ? len * 0.5 : 0.14, alongX ? 0.14 : len * 0.5, y, y + 1.05, "2F", { minimap: false });
    }
    b.addFlatPlatform(cx, cz, alongX ? len * 0.5 + 0.3 : 1.4, alongX ? 1.4 : len * 0.5 + 0.3, y, "timber");
  };
  buildRopeBridge(-9, -6, -27, -6, 4.5);
  buildRopeBridge(9, -6, 27, -6, 4.5);
  buildRopeBridge(-32, -11, -32, -29, 4.5);
  buildRopeBridge(32, -11, 32, -29, 4.5);
  buildRopeBridge(-27, -34, 27, -34, 4.5);

  addFlagstonePathRibbon(b, [[0, 3], [0, 24]], { matName: "timberPlank", width: 2.8 });
  addFlagstonePathRibbon(b, [[-18, 4], [0, 8], [18, 4]], { matName: "timberPlank", width: 2.4 });

  // Giant Spotted Red Bouncy Mushrooms launching from 1F straight up to 2F Treehouse Decks!
  for (const [mx, mz] of [[-18, 4], [18, 4], [-38, -18], [38, -18], [0, -24]]) {
    addBouncyMushroomPad(b, { x: mx, y: 0, z: mz, scale: 1.45, jumpVel: 11.8, label: "SPOTTED TOADSTOOL LAUNCH!" });
  }

  // DISTRICT 3 (SOUTH): Miniature Walled Ball-Game Pitch & Twisting Hollow Root Tunnels!
  const pitchLines = new THREE.Mesh(b.track(new THREE.RingGeometry(4.2, 4.45, 32).rotateX(-Math.PI / 2)), getArenaMaterial("whiteLimestone"));
  pitchLines.position.set(0, 0.03, 36);
  b.group.add(pitchLines);
  b.addWoodenFence(-24, 24, -6, 24);
  b.addWoodenFence(6, 24, 24, 24);
  b.addWoodenFence(-24, 48, 24, 48);
  for (const gx of [-22, 22]) {
    const goal = new THREE.Mesh(b.track(b.makeBeveledBox(0.35, 3.6, 4.8, 0.03, 1.2)), darkWood);
    goal.position.set(gx, 1.8, 36);
    b.group.add(goal);
  }
  b.addSpeedRunePad(0, 36, "#86efac", "CANOPY BALL PITCH SPRINT!");

  // Twisting Hollow Root Tunnels flanking the pitch
  for (const rx of [-36, 36]) {
    const archRoot = new THREE.Mesh(b.track(new THREE.TorusGeometry(3.2, 0.85, 10, 18, Math.PI)), bark);
    archRoot.position.set(rx, 0, 34);
    archRoot.castShadow = true;
    b.group.add(archRoot);
    b.addFoliageZone(rx, 34, 3.6);
  }

  b.addSunbeams([[-12, 6, 12, -0.3], [14, 6, 14, -0.28], [0, 6.5, 36, -0.32]], "#fef9c3", 0.1);
  addInstancedFoliageField(b, { count: 220, areaHalf: 56, seed: 606, avoidFn: (x, z) => Math.abs(x) < 25 && z > 22 && z < 49 });
  b.addAmbientWildlife({ kind: "birds", count: 12, radius: 36, yMin: 9.0, yMax: 15.0, colorHex: "#bbf7d0", secondaryHex: "#fef08a", seed: 66 });
  b.addBiomeParticles({ kind: "pollen", count: 110, colorHex: "#bef264", secondaryHex: "#fef08a", yMin: 0.4, yMax: 7.5, size: 0.16 });

  return b.buildResult({
    top: "#2563eb",
    horizon: "#d1fae5",
    bottom: "#3f6212",
    fog: "#bfd9c4",
    fogDensity: 0.004,
    sunCol: "#fff7d6",
    sunI: 1.9,
    hemiTop: "#dcfce7",
    hemiBot: "#4d7c0f",
    hemiI: 0.88,
    cloudOpacity: 0.4
  });
}
