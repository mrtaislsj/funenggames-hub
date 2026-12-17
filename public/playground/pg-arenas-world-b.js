// Class Playground - Massive Multi-Level Medieval-Fantasy Arena Blueprints (Part B: Arenas 7 to 12)
// 7.  whitestone_citadel  — White-Stone Hedge Citadel (140m x 140m, AAA Anime Cel-Toon)
// 8.  sunstone_oasis      — Sunstone Oasis Bazaar (130m x 130m, Physical PBR Ultra)
// 9.  willow_manor        — Whispering Willow Manor (120m x 120m, Gothic Chiaroscuro)
// 10. frostfjord_harbor   — Frostfjord Timber Harbor (130m x 130m, Physical PBR Ultra)
// 11. clockwork_courtyard — Clockwork Castle Courtyard (135m x 135m, Cinematic Bokeh HDR)
// 12. starlight_glade     — Starlight Mushroom Glade (115m x 115m, Cinematic Bokeh HDR — Restored #12!)
// Strictly ZERO emojis, ZERO SVG, and ZERO external trademarked game references.

import * as THREE from "three";
import { createGroundLightPool } from "./pg-arena-fx.js";
import {
  addFestiveBuntingSpan,
  addInstancedFoliageField,
  addLotusLilyPads,
  addWroughtIronFence,
  buildUpgradedExteriorHorizon,
  buildUpgradedSplineTree,
  buildUpgradedStoneArchway,
  buildUpgradedTieredFountain
} from "./pg-arena-props.js";
import {
  addBoardableVikingLongship,
  addBouncyMushroomPad,
  addClimbableLadder,
  addCobbleBoostLane,
  addEnterableBuilding,
  addGrandStaircase,
  addSecretRotatingWall,
  addTeleportLever,
  addVaultShortcut,
  addZiplineShortcut,
  furnishInterior,
  getOpticalGlassMaterial
} from "./pg-interiors3d.js";
import {
  buildCrystalClusterGeo,
  createAnimatedWaterMaterial,
  getArenaMaterial,
  makeDisplacedBoulderGeo
} from "./pg-arenas3d.js";
import { addFlagstonePathRibbon } from "./pg-world-assets.js";

/* ========================================================================= */
/* 7. White-Stone Hedge Citadel (140m x 140m | Default: aaa_cel_toon)        */
/* ========================================================================= */

export function buildWhitestoneCitadel(b) {
  b.buildGround("cobble", { meters: 2.3, warmHex: "#f8fafc", coolHex: "#dbeafe", macroStrength: 0.14 });
  b.buildPerimeterWalls("whiteLimestone", { height: 3.8 });
  b.group.add(buildUpgradedExteriorHorizon({ groundHex: "#5f8d58", ridgeHex: "#496d5e", farHex: "#87a9c4", biome: "castle", innerRadius: 102 }));

  const whiteStone = getArenaMaterial("whiteLimestone");
  const marble = getArenaMaterial("marble");

  // Central Plaza Marble Fountain & Radial White-Stone Express Lanes + Crumbling-Wall Agility Shortcuts
  const fountain = buildUpgradedTieredFountain({ stoneMat: marble, radius: 2.9, waterHex: "#38bdf8" });
  fountain.group.position.set(0, 0, -8);
  b.group.add(fountain.group);
  b.addCollider(0, -8, 2.95, 2.95, 2.8);
  b.animators.push((dt, t) => fountain.update(dt, t));

  addCobbleBoostLane(b, { x0: -56, z0: -8, x1: -8, z1: -8, matName: "whiteLimestone", label: "CITADEL WEST BOULEVARD" });
  addCobbleBoostLane(b, { x0: 0, z0: 0, x1: 0, z1: 56, matName: "whiteLimestone", label: "WHITE KNIGHTS' CAUSEWAY" });

  // Dividing garden wall with Crumbling-Wall Agility Shortcuts!
  b.addBoxProp(22, 2.2, 0.9, whiteStone, 28, 1.1, -6, { cover: true });
  b.addBoxProp(0.9, 2.2, 24, whiteStone, 14, 1.1, -22, { cover: true });
  addVaultShortcut(b, { x: 42, z: -6, rotY: 0, kind: "crumbling_wall", label: "Squeeze Crumbling Citadel Wall (E)" });
  addVaultShortcut(b, { x: 14, z: -38, rotY: Math.PI / 2, kind: "crumbling_wall", label: "Squeeze Crumbling Park Wall (E)" });

  // DISTRICT 1 (NE): Sprawling Topiary Hedge Maze Park & Stone-Curbed Duck Pond!
  const hedgeSegments = [
    [24, -18, 12, 2.1, 1.5], [42, -18, 12, 2.1, 1.5], [33, -26, 1.5, 2.1, 14],
    [24, -36, 10, 2.1, 1.5], [48, -32, 1.5, 2.1, 16], [36, -48, 24, 2.1, 1.5]
  ];
  for (const [hx, hz, hw, hh, hd] of hedgeSegments) {
    b.addSculptedHedge(hx, hz, hw, hh, hd, { curbMatName: "whiteLimestone", flowers: true });
  }
  const pondMat = createAnimatedWaterMaterial({ colorHex: "#22a6c9", opacity: 0.84, repeat: 4 });
  const pond = new THREE.Mesh(b.track(new THREE.CircleGeometry(7.5, 28).rotateX(-Math.PI / 2)), pondMat);
  pond.position.set(38, -0.05, -36);
  const pondCurb = new THREE.Mesh(b.track(new THREE.TorusGeometry(7.6, 0.35, 8, 28).rotateX(Math.PI / 2)), whiteStone);
  pondCurb.position.set(38, 0.12, -36);
  b.group.add(pond, pondCurb);
  b.addDepthCircle(38, -36, 7.3, -0.38, 0.7);
  b.addSurfaceZone(38, -36, 7.2, 7.2, "water");
  addLotusLilyPads(b, [[36, -35, 0.9], [40, -37, 0.8], [38, -33, 0.75]]);

  // DISTRICT 2 (SW): 4-Level White Knights' Castle (1F Courtyard/Range -> 2F Crest Hall -> 3F Council -> 4F Watchtower)!
  const wkStair12 = { minX: -41.5, maxX: -38.2, minZ: 22.0, maxZ: 28.5 };
  const wkStair23 = { minX: -24.5, maxX: -21.2, minZ: 22.0, maxZ: 28.5 };
  const wkLad34 = { minX: -40.5, maxX: -38.0, minZ: 32.0, maxZ: 34.5 };
  const wkCastle = addEnterableBuilding(b, {
    cx: -32, cz: 26, w: 26, d: 24,
    wallMatName: "whiteLimestone", trimMatName: "marble", floorMatName: "marble",
    roofKind: "crenellated", roofWalkable: true,
    roofOpenings: [wkLad34],
    stories: [
      {
        floorY: 0, height: 3.9, floorLabel: "1F", surface: "cobblestone",
        doors: { north: [{ offset: 13, width: 3.6, hinged: true }], east: [{ offset: 12, width: 2.8, hinged: true }] }
      },
      { floorY: 3.9, height: 3.8, floorLabel: "2F", floorHoles: [wkStair12], stainedGlass: true, windowHex: "#38bdf8" },
      { floorY: 7.7, height: 3.8, floorLabel: "3F", floorHoles: [wkStair23], stainedGlass: true, windowHex: "#fbbf24" }
    ]
  });
  addGrandStaircase(b, wkCastle.storyGroups["1F"], { cx: -39.8, cz: 25.2, width: 2.5, length: 5.6, y0: 0, y1: 3.9, axis: "z", dir: 1, matName: "whiteLimestone" });
  addGrandStaircase(b, wkCastle.storyGroups["2F"], { cx: -22.8, cz: 25.2, width: 2.5, length: 5.6, y0: 3.9, y1: 7.7, axis: "z", dir: -1, matName: "whiteLimestone" });
  addClimbableLadder(b, wkCastle.storyGroups["3F"], { x: -39.2, z: 33.2, yBottom: 7.7, yTop: 11.5, rotY: 0, label: "Climb to 4F Watchtower (E)" });
  addZiplineShortcut(b, { x0: -32, y0: 11.5, z0: 14.5, x1: -6, y1: 0, z1: -4, label: "Zipline from 4F Watchtower (E)" });

  furnishInterior(b, wkCastle.interiorGroups["1F"], [
    { kind: "armor_rack", x: -26, y: 0, z: 18 },
    { kind: "armor_rack", x: -38, y: 0, z: 18 },
    { kind: "feast_table", x: -30, y: 0, z: 31, w: 6.4 }
  ]);
  furnishInterior(b, wkCastle.interiorGroups["2F"], [
    { kind: "rug", x: -32, y: 3.9, z: 26, w: 10, d: 8 },
    { kind: "throne", x: -32, y: 3.9, z: 34, rotY: Math.PI }
  ]);
  furnishInterior(b, wkCastle.interiorGroups["3F"], [
    { kind: "feast_table", x: -32, y: 7.7, z: 26, w: 6.0 },
    { kind: "bookshelf", x: -32, y: 7.7, z: 36.8, w: 5.5 }
  ]);

  // DISTRICT 3 (SE & NW): 2-Floor Party Room, East & West Banks, and B1 Dwarven Mine Cavern!
  const partyStair = { minX: 28.5, maxX: 31.5, minZ: 28.0, maxZ: 34.0 };
  const partyRoom = addEnterableBuilding(b, {
    cx: 36, cz: 30, w: 18, d: 16,
    wallMatName: "whiteLimestone", floorMatName: "bazaarCarpet", roofMatName: "terracotta",
    stories: [
      { floorY: 0, height: 3.9, floorLabel: "1F", surface: "rug", doors: { west: [{ offset: 8, width: 2.8, hinged: true }], north: [{ offset: 9, width: 2.6, hinged: true }] } },
      { floorY: 3.9, height: 3.5, floorLabel: "2F", floorHoles: [partyStair] }
    ]
  });
  addGrandStaircase(b, partyRoom.storyGroups["1F"], { cx: 30.0, cz: 31.0, width: 2.4, length: 5.4, y0: 0, y1: 3.9, axis: "z", dir: -1, matName: "marble" });
  furnishInterior(b, partyRoom.interiorGroups["1F"], [
    { kind: "treasure_chest", x: 38, y: 0, z: 30 },
    { kind: "feast_table", x: 38, y: 0, z: 25, w: 5.0 }
  ]);
  addTeleportLever(b, { x: 42, y: 0, z: 35, destX: 38, destY: 0, destZ: -26, label: "Pull Party Balloon Lever (E)" });

  // West Bank & East Bank + B1 Mine Ladder Cavern!
  const westBank = addEnterableBuilding(b, {
    cx: -44, cz: -24, w: 15, d: 14, wallMatName: "whiteLimestone", floorMatName: "marble", roofMatName: "terracotta",
    stories: [{ floorY: 0, height: 3.9, floorLabel: "1F", doors: { south: [{ offset: 7.5, width: 2.6, hinged: true }] } }]
  });
  furnishInterior(b, westBank.interiorGroups["1F"], [{ kind: "bank_booth", x: -44, y: 0, z: -28, w: 7.5 }]);

  const eastBank = addEnterableBuilding(b, {
    cx: 14, cz: 32, w: 14, d: 14, wallMatName: "whiteLimestone", floorMatName: "marble", roofMatName: "terracotta",
    stories: [{ floorY: 0, height: 3.9, floorLabel: "1F", doors: { west: [{ offset: 7, width: 2.6, hinged: true }] } }]
  });
  furnishInterior(b, eastBank.interiorGroups["1F"], [{ kind: "bank_booth", x: 17.5, y: 0, z: 32, w: 6.5, rotY: -Math.PI / 2 }]);

  // B1 Mine Ladder Cavern linking East Bank Plaza (22, 18) to Outer Mine Entrance (54, 6)!
  const mineGrp = new THREE.Group();
  b.registerBasementGroup(mineGrp);
  const mineFloor = new THREE.Mesh(b.track(b.makeBeveledBox(40, 0.3, 18, 0.03, 2.0)), getArenaMaterial("craggyRock"));
  mineFloor.position.set(38, -4.35, 12);
  mineGrp.add(mineFloor);
  b.addBasementBoxWalls(mineGrp, 38, 12, 39.8, 17.8, -4.2, 3.8, "craggyRock", { lightHex: "#fbbf24" });
  b.addFlatPlatform(38, 12, 19.8, 8.8, -4.2, "crypt");
  furnishInterior(b, mineGrp, [{ kind: "treasure_chest", x: 38, y: -4.2, z: 14 }]);
  addClimbableLadder(b, null, { x: 22, z: 18, yBottom: -4.2, yTop: 0, trapdoor: true, label: "Dwarven Mine Ladder (E)" });
  addClimbableLadder(b, null, { x: 54, z: 6, yBottom: -4.2, yTop: 0, trapdoor: true, label: "Outer Mine Shaft Ladder (E)" });

  b.addAmbientWildlife({ kind: "birds", count: 14, radius: 44, yMin: 8.5, yMax: 15.5, colorHex: "#ffffff", secondaryHex: "#bae6fd", seed: 77 });
  b.addBiomeParticles({ kind: "petals", count: 95, colorHex: "#fbcfe8", secondaryHex: "#fef08a", yMin: 0.4, yMax: 6.5, size: 0.17 });

  return b.buildResult({
    top: "#3b82f6",
    horizon: "#e0f2fe",
    bottom: "#64748b",
    fog: "#dbe9f6",
    fogDensity: 0.0036,
    sunCol: "#fff9e6",
    sunI: 1.9,
    hemiTop: "#f0f9ff",
    hemiBot: "#78716c",
    hemiI: 0.88,
    cloudOpacity: 0.38
  });
}

/* ========================================================================= */
/* 8. Sunstone Oasis Bazaar (130m x 130m | Default: pbr_ultra)               */
/* ========================================================================= */

export function buildSunstoneOasis(b) {
  b.buildGround("desertSand", { meters: 2.8, warmHex: "#fde68a", coolHex: "#e7b98a", macroStrength: 0.22 });
  b.buildPerimeterWalls("sandstone", { height: 3.5 });
  b.group.add(buildUpgradedExteriorHorizon({ groundHex: "#d6a76c", ridgeHex: "#b8844c", farHex: "#d8b894", innerRadius: 96 }));

  const sandstone = getArenaMaterial("sandstone");
  const carpet = getArenaMaterial("bazaarCarpet");

  // Periodic shimmering desert sandstorm gusts
  b.weatherFn = (t) => {
    const wave = Math.sin(t * 0.14);
    if (wave > 0.72) {
      return { fogDensity: 0.011, fogHex: "#e6c294", pushX: 1.45, label: "DESERT SANDSTORM TAILWIND", kind: "storm" };
    }
    return null;
  };

  // DISTRICT 1 (CENTER): Silk-Awning Bazaar Rows, Scimitar & Kebab Shops + Walkable 2F Rooftop Parapet Runs!
  for (const [sx, sz, ry, cl] of [
    [-10, 6, 0.25, "stripedWarm"], [10, 6, -0.25, "stripedCool"],
    [-10, 20, -0.2, "stripedCool"], [10, 20, 0.2, "stripedWarm"],
    [-10, -10, 0.3, "stripedWarm"], [10, -10, -0.3, "stripedCool"]
  ]) {
    b.addMarketStall(sx, sz, ry, cl);
  }
  const bazaarRunner = new THREE.Mesh(b.track(b.makeBeveledBox(5.2, 0.06, 42, 0.01, 2.2)), carpet);
  bazaarRunner.position.set(0, 0.03, 6);
  b.group.add(bazaarRunner);
  b.addSurfaceZone(0, 6, 2.6, 21, "rug");

  // Kebab Shop (west) & Scimitar Shop (east) with Walkable 2F Rooftops + Overhead Plank Bridge!
  for (const [sx, waresLbl] of [[-24, "kebab"], [24, "scimitar"]]) {
    const shop = addEnterableBuilding(b, {
      cx: sx, cz: 0, w: 14, d: 14,
      wallMatName: "sandstone", trimMatName: "terracotta", floorMatName: "bazaarCarpet",
      roofKind: "crenellated", roofWalkable: true,
      stories: [{ floorY: 0, height: 3.8, floorLabel: "1F", surface: "rug", doors: { [sx < 0 ? "east" : "west"]: [{ offset: 7, width: 2.6, hinged: true }] } }]
    });
    addGrandStaircase(b, b.group, { cx: sx, cz: 9.8, width: 2.4, length: 5.4, y0: 0, y1: 3.8, axis: "z", dir: -1, matName: "sandstone" });
    furnishInterior(b, shop.interiorGroups["1F"], [
      { kind: "shop_counter", x: sx + (sx < 0 ? -3.5 : 3.5), y: 0, z: 0, w: 5.0, rotY: sx < 0 ? Math.PI / 2 : -Math.PI / 2 },
      ...(waresLbl === "scimitar" ? [{ kind: "armor_rack", x: sx, y: 0, z: -4.5 }] : [{ kind: "hearth", x: sx, y: 0, z: -5.2, rotY: 0 }])
    ]);
  }
  // Overhead Rooftop Assassin Plank Span across the Bazaar!
  const skyPlank = new THREE.Mesh(b.track(b.makeBeveledBox(34, 0.2, 2.4, 0.02, 1.6)), getArenaMaterial("timberPlank"));
  skyPlank.position.set(0, 3.72, -3.5);
  skyPlank.castShadow = true;
  b.group.add(skyPlank);
  b.addFlatPlatform(0, -3.5, 17, 1.2, 3.82, "timber");

  // DISTRICT 2 (NORTH): Domed Desert Palace (1F Courtyard/Throne -> 2F Domed Galleries -> B1 Treasure Vault)!
  const palArch = buildUpgradedStoneArchway({ width: 6.4, height: 5.4, depth: 1.4, stoneMat: sandstone, moorish: true, lanterns: true });
  palArch.position.set(0, 0, -24);
  b.group.add(palArch);

  const palStair = { minX: -10.5, maxX: -7.5, minZ: -42.5, maxZ: -36.5 };
  const palTrap = { minX: 7.5, maxX: 9.5, minZ: -43.5, maxZ: -41.5 };
  const palace = addEnterableBuilding(b, {
    cx: 0, cz: -40, w: 26, d: 18,
    wallMatName: "sandstone", trimMatName: "brass", floorMatName: "marble", roofMatName: "copperVerdigris", roofKind: "dome",
    stories: [
      { floorY: -4.2, height: 3.7, floorLabel: "B1", surface: "crypt", wallMatName: "sandstone", floorMatName: "marble", lightHex: "#38bdf8" },
      { floorY: 0, height: 4.0, floorLabel: "1F", floorHoles: [palTrap], buildSlab: true, doors: { south: [{ offset: 13, width: 3.6, hinged: true }] } },
      { floorY: 4.0, height: 3.8, floorLabel: "2F", floorHoles: [palStair], stainedGlass: true, windowHex: "#38bdf8" }
    ]
  });
  addGrandStaircase(b, palace.storyGroups["1F"], { cx: -9.0, cz: -39.5, width: 2.5, length: 5.6, y0: 0, y1: 4.0, axis: "z", dir: 1, matName: "sandstone" });
  addClimbableLadder(b, null, { x: 8.5, z: -42.5, yBottom: -4.2, yTop: 0, trapdoor: true, label: "Palace Treasure Vault Hatch (E)" });
  furnishInterior(b, palace.interiorGroups["1F"], [
    { kind: "throne", x: 0, y: 0, z: -46.2 },
    { kind: "rug", x: 0, y: 0, z: -40, w: 8, d: 10 }
  ]);
  furnishInterior(b, palace.interiorGroups["B1"], [
    { kind: "treasure_chest", x: -5, y: -4.2, z: -42 },
    { kind: "treasure_chest", x: 0, y: -4.2, z: -44 },
    { kind: "treasure_chest", x: 5, y: -4.2, z: -42 }
  ]);

  // DISTRICT 3 (EAST OASIS, SW BANK & SOUTH SHANTAY PASS + SECRET B1 QUICKSAND CAVE):
  const swBank = addEnterableBuilding(b, {
    cx: -38, cz: 26, w: 15, d: 14, wallMatName: "sandstone", floorMatName: "marble", roofKind: "crenellated",
    stories: [{ floorY: 0, height: 3.8, floorLabel: "1F", doors: { east: [{ offset: 7, width: 2.6, hinged: true }] } }]
  });
  furnishInterior(b, swBank.interiorGroups["1F"], [{ kind: "bank_booth", x: -41, y: 0, z: 26, w: 6.5, rotY: Math.PI / 2 }]);

  // South Shantay Pass Gatehouse
  const passArch = buildUpgradedStoneArchway({ width: 7.0, height: 5.4, depth: 1.8, stoneMat: sandstone, moorish: true, portcullis: false, lanterns: true });
  passArch.position.set(0, 0, 48);
  b.group.add(passArch);
  addEnterableBuilding(b, {
    cx: -12, cz: 48, w: 10, d: 10, wallMatName: "sandstone", roofMatName: "stripedWarm",
    stories: [{ floorY: 0, height: 3.5, floorLabel: "1F", doors: { east: [{ offset: 5, width: 2.2, hinged: true }] } }]
  });

  // Sparkling Turquoise Oasis Pool (cx = 38, cz = 26) + Palms + Secret Quicksand Cave Tunnel!
  const oasisMat = createAnimatedWaterMaterial({ colorHex: "#06b6d4", opacity: 0.84, repeat: 4 });
  const oasis = new THREE.Mesh(b.track(new THREE.CircleGeometry(10.5, 32).rotateX(-Math.PI / 2)), oasisMat);
  oasis.position.set(38, -0.06, 26);
  b.group.add(oasis);
  b.addDepthCircle(38, 26, 10.2, -0.4, 0.9);
  b.addSurfaceZone(38, 26, 9.8, 9.8, "water");
  b.addShoreFoamRing(38, 26, 9.6, 10.4);
  for (const [px, pz, s] of [[28, 20, 1], [48, 20, 2], [32, 36, 3], [46, 35, 4], [40, 14, 5]]) {
    const palm = buildUpgradedSplineTree({ kind: "palm", seed: 80 + s, height: 6.4 });
    palm.group.position.set(px, 0, pz);
    b.group.add(palm.group);
    b.addCollider(px, pz, 0.45, 0.45, 5);
    b.addFoliageZone(px, pz, 2.8);
  }

  // Secret B1 Quicksand Cave Tunnel from West Dunes (-40, -18) -> Oasis Well (36, 12)!
  const sandCave = new THREE.Group();
  b.registerBasementGroup(sandCave);
  const caveFloor = new THREE.Mesh(b.track(b.makeBeveledBox(84, 0.3, 38, 0.03, 2.0)), sandstone);
  caveFloor.position.set(-2, -4.35, -3);
  sandCave.add(caveFloor);
  b.addBasementBoxWalls(sandCave, -2, -3, 83.8, 37.8, -4.2, 3.8, "sandstone", { lightHex: "#38bdf8" });
  b.addFlatPlatform(-2, -3, 41.8, 18.8, -4.2, "sand");
  addClimbableLadder(b, null, { x: -40, z: -18, yBottom: -4.2, yTop: 0, rope: true, label: "Quicksand Cave Rope (E)" });
  addClimbableLadder(b, null, { x: 36, z: 12, yBottom: -4.2, yTop: 0, rope: true, label: "Oasis Well Ladder (E)" });
  addFlagstonePathRibbon(b, [[0, 46], [0, -30]], { matName: "sandstone", width: 3.2 });
  addFlagstonePathRibbon(b, [[-30, 26], [0, 18], [26, 22]], { matName: "sandstone", width: 2.6 });

  b.addBiomeParticles({ kind: "pollen", count: 110, colorHex: "#fde68a", secondaryHex: "#fed7aa", yMin: 0.2, yMax: 5.5, size: 0.15 });

  return b.buildResult({
    top: "#1d6fb8",
    horizon: "#fae3c3",
    bottom: "#b88a54",
    fog: "#f3dec1",
    fogDensity: 0.0042,
    sunCol: "#fff4d2",
    sunI: 2.04,
    hemiTop: "#fef3c7",
    hemiBot: "#b4834e",
    hemiI: 0.88,
    cloudOpacity: 0.24
  });
}

/* ========================================================================= */
/* 9. Whispering Willow Manor (120m x 120m | Default: gothic_chiaroscuro)    */
/* ========================================================================= */

export function buildWillowManor(b) {
  b.buildGround("gladeMoss", { meters: 2.5, warmHex: "#3b5249", coolHex: "#1e293b", macroStrength: 0.22 });
  b.buildPerimeterWalls("manorStone", { height: 3.4 });
  b.group.add(buildUpgradedExteriorHorizon({ groundHex: "#1e293b", ridgeHex: "#172033", farHex: "#26344d", biome: "abbey", innerRadius: 88 }));

  const manorStone = getArenaMaterial("manorStone");

  // Iron-Fenced Estate Forecourt & 8 Massive Swaying Weeping Willows!
  addWroughtIronFence(b, -44, 42, -8, 42);
  addWroughtIronFence(b, 8, 42, 44, 42);
  for (const [wx, wz, s] of [
    [-22, 18, 1], [22, 18, 2], [-38, 28, 3], [38, 28, 4],
    [-42, -16, 5], [42, -16, 6], [-26, -42, 7], [26, -42, 8]
  ]) {
    const wil = buildUpgradedSplineTree({ kind: "willow", seed: 90 + s, height: 6.4 });
    wil.group.position.set(wx, 0, wz);
    b.group.add(wil.group);
    b.addCollider(wx, wz, 0.72, 0.72, 5);
    b.addFoliageZone(wx, wz, 4.3);
  }

  // SW Piranha Fountain, West Compost Garden & East Gnarled Dead-Tree Orchard!
  const pFountain = buildUpgradedTieredFountain({ stoneMat: manorStone, radius: 2.5, waterHex: "#14b8a6" });
  pFountain.group.position.set(-30, 0, 30);
  b.group.add(pFountain.group);
  b.addCollider(-30, 30, 2.55, 2.55, 2.6);
  b.animators.push((dt, t) => pFountain.update(dt, t));

  b.addWoodenFence(-48, -8, -32, -8);
  b.addWoodenFence(-48, 10, -32, 10);
  addVaultShortcut(b, { x: -40, z: 10, rotY: 0, kind: "fence", label: "Vault Compost Fence (E)" });
  for (const [dx, dz, s] of [[30, 6, 1], [40, 2, 2], [34, 16, 3], [44, 14, 4]]) {
    const dead = buildUpgradedSplineTree({ kind: "dead", seed: 110 + s, height: 5.4 });
    dead.group.position.set(dx, 0, dz);
    b.group.add(dead.group);
    b.addCollider(dx, dz, 0.55, 0.55, 4.5);
    b.addCover(dx, dz, 2.2);
  }

  // CENTRAL-NORTH: 3-Floor Haunted Gothic Manor + 2 Separate B1 Basements!
  // 1F Checkered Marble Foyer + Kitchen + Secret Candle-Sconce Wall -> 2F Haunted Library -> 3F Scientist's Attic Lab!
  const manorStair12 = { minX: -3.2, maxX: 3.2, minZ: -21.5, maxZ: -15.0 };
  const manorLad23 = { minX: 6.8, maxX: 9.2, minZ: -25.5, maxZ: -23.2 };
  const westSecretHole = { minX: -10.8, maxX: -8.8, minZ: -24.5, maxZ: -22.5 };
  const eastCryptHole = { minX: 8.5, maxX: 10.5, minZ: -12.5, maxZ: -10.5 };
  const manor = addEnterableBuilding(b, {
    cx: 0, cz: -18, w: 26, d: 22,
    wallMatName: "manorStone", trimMatName: "wroughtIron", floorMatName: "marble", roofMatName: "manorStone",
    roofKind: "spire", chimney: true,
    stories: [
      {
        floorY: 0, height: 4.1, floorLabel: "1F", floorHoles: [westSecretHole, eastCryptHole], buildSlab: true,
        stainedGlass: true, windowHex: "#a7f3d0",
        doors: {
          south: [{ offset: 13, width: 3.4, hinged: true }],
          east: [{ offset: 11, width: 2.3, hinged: true }],
          west: [{ offset: 11, width: 2.3, hinged: true }]
        }
      },
      { floorY: 4.1, height: 3.9, floorLabel: "2F", floorMatName: "timberPlank", floorHoles: [manorStair12], stainedGlass: true, windowHex: "#c084fc" },
      { floorY: 8.0, height: 3.8, floorLabel: "3F", floorMatName: "timberPlank", floorHoles: [manorLad23], stainedGlass: true, windowHex: "#38bdf8" }
    ]
  });

  addGrandStaircase(b, manor.storyGroups["1F"], { cx: 0, cz: -18.2, width: 3.4, length: 5.8, y0: 0, y1: 4.1, axis: "z", dir: -1, matName: "marble" });
  addClimbableLadder(b, manor.storyGroups["2F"], { x: 8.0, z: -24.3, yBottom: 4.1, yTop: 8.0, rotY: 0, label: "Climb to Scientist's Attic Lab (E)" });

  // Interior partition in West Study hiding the Secret Rotating Candle-Sconce Wall!
  b.addBoxProp(0.5, 4.0, 7.2, manorStone, -6.5, 2.0, -25.0, { collide: true });
  addSecretRotatingWall(b, manor.storyGroups["1F"], {
    x: -6.5, y: 0, z: -20.2, width: 2.4, height: 3.6, rotY: Math.PI / 2,
    wallMatName: "manorStone", disguise: "sconce", label: "Pull Unlit Candle Sconce (E)"
  });

  furnishInterior(b, manor.interiorGroups["1F"], [
    { kind: "hearth", x: 0, y: 0, z: -27.6, rotY: 0 },
    { kind: "feast_table", x: 7.5, y: 0, z: -22.5, w: 5.2 },
    { kind: "rug", x: 0, y: 0, z: -11.5, w: 6.5, d: 6.5 }
  ]);
  furnishInterior(b, manor.interiorGroups["2F"], [
    { kind: "bookshelf", x: -7.5, y: 4.1, z: -27.8, w: 5.5 },
    { kind: "bookshelf", x: 7.5, y: 4.1, z: -27.8, w: 5.5 },
    { kind: "bed", x: -8.5, y: 4.1, z: -12.0, color: 0x581c87 },
    { kind: "rug", x: 0, y: 4.1, z: -14.0, w: 7.5, d: 6.0 }
  ]);
  // 3F Professor's Attic Alchemical Lab with Crackling Brass Coils & Glass Flasks!
  furnishInterior(b, manor.interiorGroups["3F"], [
    { kind: "alchemical_lab", x: 0, y: 8.0, z: -22.5 },
    { kind: "bookshelf", x: -8.5, y: 8.0, z: -18.0, w: 4.4, rotY: Math.PI / 2 }
  ]);

  // Separate Basement #1 (WEST): Lever-Gated Secret Cellar Maze -> Escapes to Compost Garden (-38, -4.5)!
  const westB1 = new THREE.Group();
  b.registerBasementGroup(westB1);
  const wFloor = new THREE.Mesh(b.track(b.makeBeveledBox(36, 0.28, 26, 0.03, 1.8)), getArenaMaterial("cobble"));
  wFloor.position.set(-24, -4.34, -14);
  westB1.add(wFloor);
  b.addBasementBoxWalls(westB1, -24, -14, 35.8, 25.8, -4.2, 3.8, "manorStone", { lightHex: "#a7f3d0" });
  b.addFlatPlatform(-24, -14, 17.8, 12.8, -4.2, "crypt");
  addClimbableLadder(b, null, { x: -9.8, z: -23.5, yBottom: -4.2, yTop: 0, trapdoor: true, label: "Secret Study Cellar Ladder (E)" });
  addClimbableLadder(b, null, { x: -38.0, z: -4.5, yBottom: -4.2, yTop: 0, trapdoor: true, label: "Compost Garden Escape Hatch (E)" });
  addTeleportLever(b, { x: -20, y: -4.2, z: -14, destX: 0, destY: 8.0, destZ: -16, label: "Pull Attic Warp Lever (E)" });

  // Separate Basement #2 (EAST): Isolated Vampire Coffin Crypt!
  const eastB1 = new THREE.Group();
  b.registerBasementGroup(eastB1);
  const eFloor = new THREE.Mesh(b.track(b.makeBeveledBox(14, 0.28, 14, 0.03, 1.8)), manorStone);
  eFloor.position.set(10, -4.34, -14);
  eastB1.add(eFloor);
  b.addBasementBoxWalls(eastB1, 10, -14, 13.8, 13.8, -4.2, 3.8, "manorStone", { lightHex: "#c084fc" });
  b.addFlatPlatform(10, -14, 6.8, 6.8, -4.2, "crypt");
  addFlagstonePathRibbon(b, [[0, 42], [0, -6]], { matName: "cobble", width: 3.0 });
  addFlagstonePathRibbon(b, [[-30, 26], [0, 16], [30, 12]], { matName: "cobble", width: 2.5 });
  addClimbableLadder(b, null, { x: 9.5, z: -11.5, yBottom: -4.2, yTop: 0, trapdoor: true, label: "Vampire Crypt Stairs (E)" });
  furnishInterior(b, eastB1, [
    { kind: "sarcophagus", x: 11, y: -4.2, z: -16.5 },
    { kind: "treasure_chest", x: 13.5, y: -4.2, z: -11.0 }
  ]);

  for (const [lx, lz] of [[-6, 12], [6, 12], [-18, 0], [18, 0], [0, 32]]) {
    b.addLanternPost(lx, lz, { iron: true, dashShrine: lz === 32 });
  }
  b.addGroundMist({ count: 22, areaHalf: 52, y: 0.22, colorHex: "#a7f3d0", opacity: 0.2, seed: 909 });
  b.addAmbientWildlife({ kind: "bats", count: 12, radius: 30, yMin: 5.0, yMax: 12.5, colorHex: "#1e1b4b", secondaryHex: "#6d28d9", seed: 99 });
  b.addBiomeParticles({ kind: "fireflies", count: 110, colorHex: "#a7f3d0", secondaryHex: "#38bdf8", yMin: 0.3, yMax: 5.5, size: 0.19 });

  return b.buildResult({
    top: "#0f172a",
    horizon: "#233549",
    bottom: "#111827",
    fog: "#212d3d",
    fogDensity: 0.0056,
    sunCol: "#dbeafe",
    sunI: 1.56,
    hemiTop: "#89a3c4",
    hemiBot: "#2b3952",
    hemiI: 0.90,
    exposure: 0.96,
    bloomStrength: 0.34,
    bloomThreshold: 0.95,
    stars: 0.88
  });
}

/* ========================================================================= */
/* 10. Frostfjord Timber Harbor (130m x 130m | Default: pbr_ultra)           */
/* ========================================================================= */

export function buildFrostfjordHarbor(b) {
  b.buildGround("alpineSnow", { meters: 2.6, warmHex: "#f8fafc", coolHex: "#bae6fd", macroStrength: 0.18 });
  b.buildPerimeterWalls("nordicTimber", { height: 3.2 });
  b.group.add(buildUpgradedExteriorHorizon({ groundHex: "#cbd5e1", ridgeHex: "#475569", farHex: "#7c93ab", waterHex: "#0f3a57", snowPeaks: true, innerRadius: 96 }));

  const plank = getArenaMaterial("timberPlank");
  const iceMat = getArenaMaterial("glacierIce");

  // DISTRICT 1 (NORTH/SOUTH HARBOR): Fjord Sea, Slippery Glacier Ice Floes, 3 Extended Timber Piers & 2 Boardable Viking Longships!
  const fjordWaterMat = createAnimatedWaterMaterial({ colorHex: "#0c4a6e", opacity: 0.86, repeat: 9, foamTint: "#e0f2fe", deepTint: "#082f49" });
  const fjordSea = new THREE.Mesh(b.track(new THREE.PlaneGeometry(128, 46).rotateX(-Math.PI / 2)), fjordWaterMat);
  fjordSea.position.set(0, -0.1, 38);
  b.group.add(fjordSea);
  b.addDepthRect(0, 38, 62, 22, -0.38, 0.8);
  b.addSurfaceZone(0, 38, 62, 22, "water");

  // Slippery Fractured Glacier Ice Sheets across the harbor shallows!
  for (const [ix, iz, iw, id] of [[-42, 28, 16, 14], [0, 44, 18, 12], [42, 28, 16, 14]]) {
    const floe = new THREE.Mesh(b.track(b.makeBeveledBox(iw, 0.22, id, 0.05, 2.0)), iceMat);
    floe.position.set(ix, 0.02, iz);
    floe.receiveShadow = true;
    b.group.add(floe);
    b.addFlatPlatform(ix, iz, iw * 0.5, id * 0.5, 0.14, "ice");
    b.addEffectZone((px, py, pz) => {
      if (py < 0.5 && Math.abs(px - ix) <= iw * 0.5 && Math.abs(pz - iz) <= id * 0.5) {
        return { slippery: 0.96, speedMult: 1.18, label: "GLACIER ICE SKATE!", kind: "ice" };
      }
      return null;
    });
  }

  // 3 Extended Frosted Timber Piers (x = -28, 0, 28) at walkable dock height y = 0.48 with pilings
  for (const px of [-28, 0, 28]) {
    const pier = new THREE.Mesh(b.track(b.makeBeveledBox(5.6, 0.24, 26, 0.03, 1.6)), plank);
    pier.position.set(px, 0.36, 27);
    pier.castShadow = true;
    pier.receiveShadow = true;
    b.group.add(pier);
    b.addFlatPlatform(px, 27, 2.8, 13, 0.48, "timber");
    b.addRamp(px - 2.6, px + 2.6, 11.5, 14.5, "z", 0, 0.48, "timber");
  }

  // 2 Full-Scale Moored Viking Dragon Longships (walkable decks, shield gunwales & climbable 2F Crow's Nests!)
  addBoardableVikingLongship(b, { cx: -16, cz: 34, deckY: 0.95, rotY: 0, pierX: -25.2, pierZ: 31, pierY: 0.48, sailStripe: "stripedWarm" });
  addBoardableVikingLongship(b, { cx: 16, cz: 34, deckY: 0.95, rotY: 0, pierX: 25.2, pierZ: 31, pierY: 0.48, sailStripe: "stripedCool" });

  // Fish Market Stalls & Crackling Shoreline Bonfires
  b.addMarketStall(-14, 10, 0.2, "stripedCool");
  b.addMarketStall(14, 10, -0.2, "stripedWarm");
  b.addBrazier(-8, 12, { boostRing: true });
  b.addBrazier(8, 12, { boostRing: true });

  // DISTRICT 2 (CENTRAL VILLAGE): Grand Nordic Timber Longhall!
  const longhall = addEnterableBuilding(b, {
    cx: 0, cz: -24, w: 26, d: 18,
    wallMatName: "nordicTimber", trimMatName: "timberPlank", floorMatName: "timberPlank", roofMatName: "nordicTimber",
    chimney: true,
    stories: [{
      floorY: 0, height: 4.4, floorLabel: "1F",
      doors: {
        south: [{ offset: 13, width: 3.6, hinged: true }],
        north: [{ offset: 13, width: 2.8, hinged: true }],
        east: [{ offset: 9, width: 2.2 }]
      }
    }]
  });
  furnishInterior(b, longhall.interiorGroups["1F"], [
    { kind: "hearth", x: 0, y: 0, z: -24, rotY: 0 },
    { kind: "feast_table", x: -7.5, y: 0, z: -24, w: 9.5, rotY: Math.PI / 2 },
    { kind: "feast_table", x: 7.5, y: 0, z: -24, w: 9.5, rotY: Math.PI / 2 },
    { kind: "throne", x: 0, y: 0, z: -30.8, rotY: 0 },
    { kind: "rug", x: 0, y: 0, z: -18.5, w: 5.5, d: 5.5 }
  ]);
  addVaultShortcut(b, { x: 15.5, z: -24, rotY: Math.PI / 2, kind: "fence", label: "Squeeze Longhall Pipe Alley (E)" });

  // DISTRICT 3 (FLANKING LODGES & B1 CELLARS): Warrior's Lodge (B1 Sparring Pit), Navigator's Portal House (B1 Maze) & Workshops!
  const warHole = { minX: -37.2, maxX: -35.2, minZ: -23.2, maxZ: -21.2 };
  const warLodge = addEnterableBuilding(b, {
    cx: -36, cz: -22, w: 14, d: 14,
    wallMatName: "nordicTimber", floorMatName: "timberPlank", roofMatName: "nordicTimber",
    stories: [
      { floorY: -4.2, height: 3.7, floorLabel: "B1", surface: "timber", wallMatName: "nordicTimber", floorMatName: "timberPlank" },
      { floorY: 0, height: 3.9, floorLabel: "1F", floorHoles: [warHole], buildSlab: true, doors: { east: [{ offset: 7, width: 2.4, hinged: true }] } }
    ]
  });
  addClimbableLadder(b, null, { x: -36.2, z: -22.2, yBottom: -4.2, yTop: 0, trapdoor: true, label: "Warrior's Sparring Pit Trapdoor (E)" });
  furnishInterior(b, warLodge.interiorGroups["1F"], [{ kind: "armor_rack", x: -39, y: 0, z: -26 }]);
  furnishInterior(b, warLodge.interiorGroups["B1"], [{ kind: "armor_rack", x: -32, y: -4.2, z: -22 }]);

  const navHole = { minX: 35.2, maxX: 37.2, minZ: -23.2, maxZ: -21.2 };
  const navHouse = addEnterableBuilding(b, {
    cx: 36, cz: -22, w: 14, d: 14,
    wallMatName: "nordicTimber", floorMatName: "timberPlank", roofMatName: "nordicTimber",
    stories: [
      { floorY: -4.2, height: 3.7, floorLabel: "B1", surface: "crypt", wallMatName: "manorStone", floorMatName: "cobble", lightHex: "#38bdf8" },
      { floorY: 0, height: 3.9, floorLabel: "1F", floorHoles: [navHole], buildSlab: true, doors: { west: [{ offset: 7, width: 2.4, hinged: true }] } }
    ]
  });
  addClimbableLadder(b, null, { x: 36.2, z: -22.2, yBottom: -4.2, yTop: 0, trapdoor: true, label: "Navigator's Portal Maze Hatch (E)" });
  furnishInterior(b, navHouse.interiorGroups["1F"], [{ kind: "bookshelf", x: 36, y: 0, z: -27.8, w: 4.5 }]);
  // Directional Teleport Levers inside Navigator's B1 Mini-Maze!
  addTeleportLever(b, { x: 32, y: -4.2, z: -25, destX: 0, destY: 0.85, destZ: 34, label: "North Pier Portal Lever (E)" });
  addTeleportLever(b, { x: 40, y: -4.2, z: -19, destX: -16, destY: 6.65, destZ: 34, label: "Crow's Nest Portal Lever (E)" });

  for (const [px, pz, s] of [[-50, -44, 1], [-22, -46, 2], [22, -46, 3], [50, -44, 4], [-50, 4, 5], [50, 4, 6]]) {
    const pine = buildUpgradedSplineTree({ kind: "pine", seed: 100 + s, height: 6.0, snowCap: true });
    pine.group.position.set(px, 0, pz);
    b.group.add(pine.group);
    b.addCollider(px, pz, 0.6, 0.6, 5);
    b.addCover(px, pz, 2.5);
  }
  addFlagstonePathRibbon(b, [[0, -14], [0, 12]], { matName: "cobble", width: 3.2 });
  addFlagstonePathRibbon(b, [[-28, 12], [28, 12]], { matName: "cobble", width: 2.8 });
  addFlagstonePathRibbon(b, [[-28, -22], [0, -10], [28, -22]], { matName: "cobble", width: 2.5 });
  b.addBiomeParticles({ kind: "snow", count: 150, colorHex: "#f8fafc", secondaryHex: "#bae6fd", yMin: 0.2, yMax: 7.5, size: 0.19 });

  return b.buildResult({
    top: "#1e3a5f",
    horizon: "#bfd0e0",
    bottom: "#64748b",
    fog: "#b8cadc",
    fogDensity: 0.0045,
    sunCol: "#e8f2ff",
    sunI: 1.52,
    hemiTop: "#cde0f2",
    hemiBot: "#627285",
    hemiI: 0.72,
    exposure: 0.9,
    bloomStrength: 0.22,
    bloomThreshold: 1.16,
    stars: 0.45,
    aurora: 0.92
  });
}

/* ========================================================================= */
/* 11. Clockwork Castle Courtyard (135m x 135m | Default: cinematic_bokeh)   */
/* ========================================================================= */

export function buildClockworkCourtyard(b) {
  b.buildGround("cobble", { meters: 2.2, warmHex: "#fff4d6", coolHex: "#cbd5e1", macroStrength: 0.15 });
  b.buildPerimeterWalls("limestone", { height: 3.5 });
  b.group.add(buildUpgradedExteriorHorizon({ groundHex: "#628755", ridgeHex: "#4b6b5d", farHex: "#85a2ba", biome: "castle", innerRadius: 98 }));

  const stone = getArenaMaterial("limestone");
  const brass = getArenaMaterial("brass");
  const copper = getArenaMaterial("copperVerdigris");

  // Reflective East-Flowing Stone-Curbed Canal (z = -2) & Twin Parallel Arched Stone Bridges!
  const canalHalfW = 3.6;
  const canalMat = createAnimatedWaterMaterial({ colorHex: "#1d85a8", opacity: 0.8, repeat: 9 });
  const canal = new THREE.Mesh(b.track(new THREE.PlaneGeometry(132, canalHalfW * 2).rotateX(-Math.PI / 2)), canalMat);
  canal.position.set(0, -0.06, -2);
  b.group.add(canal);
  b.addDepthRect(0, -2, 65, canalHalfW, -0.44, 0.5);
  b.addSurfaceZone(0, -2, 65, canalHalfW, "water");
  b.addArchedBridge(-16, -2, 13.5, 4.2, { axis: "z", stone: true, height: 1.45 });
  b.addArchedBridge(16, -2, 13.5, 4.2, { axis: "z", stone: true, height: 1.45 });
  b.animators.push((_dt, t) => {
    canalMat.map.offset.x = (-t * 0.2) % 1;
  });

  // DISTRICT 1 (NE): Bustling Market Square (Bakery/Silk/Gem Stalls), Market Bank & East Stained-Glass Church!
  for (const [sx, sz, ry, cl] of [
    [6, -24, 0.25, "stripedWarm"], [22, -24, -0.25, "stripedCool"],
    [6, -38, -0.2, "stripedCool"], [22, -38, 0.2, "stripedWarm"]
  ]) {
    b.addMarketStall(sx, sz, ry, cl);
  }
  b.addClockworkGear(14, -31, 3.8, 0.72);
  b.addClockworkGear(-14, 14, 3.8, -0.72);
  addFestiveBuntingSpan(b, [6, 3.4, -24], [22, 3.4, -24]);

  const mktBank = addEnterableBuilding(b, {
    cx: 42, cz: -30, w: 15, d: 15, wallMatName: "limestone", floorMatName: "marble", roofMatName: "terracotta",
    stories: [{ floorY: 0, height: 3.9, floorLabel: "1F", doors: { west: [{ offset: 7.5, width: 2.6, hinged: true }] } }]
  });
  furnishInterior(b, mktBank.interiorGroups["1F"], [{ kind: "bank_booth", x: 45, y: 0, z: -30, w: 7.0, rotY: -Math.PI / 2 }]);

  const eastChurch = addEnterableBuilding(b, {
    cx: 46, cz: 16, w: 14, d: 18, wallMatName: "limestone", floorMatName: "marble", roofMatName: "copperVerdigris", roofKind: "spire",
    stories: [{ floorY: 0, height: 4.5, floorLabel: "1F", stainedGlass: true, windowHex: "#fbbf24", doors: { west: [{ offset: 9, width: 2.6, hinged: true }] } }]
  });
  furnishInterior(b, eastChurch.interiorGroups["1F"], [
    { kind: "altar", x: 46, y: 0, z: 22.5, rotY: Math.PI },
    { kind: "pew", x: 46, y: 0, z: 14, w: 5.0 },
    { kind: "stained_shaft", x: 46, y: 0, z: 18, colorHex: "#fde047" }
  ]);

  // DISTRICT 2 (WEST & SW): West Keep Castle, Lever Cottage & Manicured Zoo Courtyard with Animated Animals!
  const casStair = { minX: -44.5, maxX: -41.5, minZ: -31.5, maxZ: -25.5 };
  const casLad = { minX: -32.5, maxX: -30.2, minZ: -35.5, maxZ: -33.2 };
  const ardyCastle = addEnterableBuilding(b, {
    cx: -38, cz: -28, w: 20, d: 20,
    wallMatName: "limestone", floorMatName: "marble", roofKind: "crenellated", roofWalkable: true,
    roofOpenings: [casLad],
    stories: [
      { floorY: 0, height: 3.9, floorLabel: "1F", doors: { east: [{ offset: 10, width: 3.2, hinged: true }] } },
      { floorY: 3.9, height: 3.8, floorLabel: "2F", floorHoles: [casStair] }
    ]
  });
  addGrandStaircase(b, ardyCastle.storyGroups["1F"], { cx: -43.0, cz: -28.5, width: 2.4, length: 5.4, y0: 0, y1: 3.9, axis: "z", dir: 1, matName: "limestone" });
  addClimbableLadder(b, ardyCastle.storyGroups["2F"], { x: -31.4, z: -34.3, yBottom: 3.9, yTop: 7.7, rotY: 0 });
  furnishInterior(b, ardyCastle.interiorGroups["1F"], [{ kind: "throne", x: -44, y: 0, z: -28, rotY: Math.PI / 2 }, { kind: "armor_rack", x: -38, y: 0, z: -35 }]);
  furnishInterior(b, ardyCastle.interiorGroups["2F"], [{ kind: "treasure_chest", x: -36, y: 3.9, z: -24 }, { kind: "treasure_chest", x: -36, y: 3.9, z: -32 }]);

  // Lever Cottage
  addEnterableBuilding(b, {
    cx: -48, cz: 10, w: 10, d: 10, wallMatName: "limestone", roofMatName: "terracotta",
    stories: [{ floorY: 0, height: 3.6, floorLabel: "1F", doors: { east: [{ offset: 5, width: 2.2, hinged: true }] } }]
  });
  addTeleportLever(b, { x: -49, y: 0, z: 10, destX: 16, destY: 8.2, destZ: 34, label: "Pull Clocktower Balcony Lever (E)" });

  // SW Manicured Zoo Courtyard with Iron-Barred Enclosures & Animated Stylized Monkeys & Tropical Birds!
  for (const [zx, zz, tint] of [[-32, 34, 0x92400e], [-14, 34, 0x0ea5e9]]) {
    addWroughtIronFence(b, zx - 6, zz - 6, zx + 6, zz - 6);
    addWroughtIronFence(b, zx - 6, zz + 6, zx + 6, zz + 6);
    addWroughtIronFence(b, zx - 6, zz - 6, zx - 6, zz + 6);
    addWroughtIronFence(b, zx + 6, zz - 6, zx + 6, zz + 6);
    const critterMat = b.track(new THREE.MeshStandardMaterial({ color: tint, roughness: 0.55 }));
    const critters = [];
    for (let c = 0; c < 3; c += 1) {
      const grp = new THREE.Group();
      const body = new THREE.Mesh(b.track(new THREE.CapsuleGeometry(0.24, 0.28, 5, 10)), critterMat);
      body.position.y = 0.42;
      const head = new THREE.Mesh(b.track(new THREE.SphereGeometry(0.2, 10, 8)), critterMat);
      head.position.set(0, 0.78, 0.08);
      grp.add(body, head);
      b.group.add(grp);
      critters.push({ grp, ph: c * 2.1, r: 2.2 + c * 0.6 });
    }
    b.animators.push((_dt, t) => {
      for (const cr of critters) {
        const a = t * 1.35 + cr.ph;
        cr.grp.position.set(zx + Math.cos(a) * cr.r, Math.abs(Math.sin(t * 4.5 + cr.ph)) * 0.42, zz + Math.sin(a) * cr.r);
        cr.grp.rotation.y = -a;
      }
    });
  }

  // DISTRICT 3 (SE): Towering 3-Floor Clock Tower (Interlocking Real-Time Brass Gears, Pendulum, 3F Balcony & B1 Gear-Crypt Tunnel)!
  const ctLad12 = { minX: 11.5, maxX: 13.8, minZ: 38.5, maxZ: 40.8 };
  const ctLad23 = { minX: 18.2, maxX: 20.5, minZ: 38.5, maxZ: 40.8 };
  const ctTrapB1 = { minX: 11.5, maxX: 13.5, minZ: 31.5, maxZ: 33.5 };
  const clockTower = addEnterableBuilding(b, {
    cx: 16, cz: 36, w: 14, d: 14,
    wallMatName: "limestone", trimMatName: "brass", floorMatName: "timberPlank", roofMatName: "copperVerdigris", roofKind: "spire",
    stories: [
      { floorY: -4.2, height: 3.7, floorLabel: "B1", surface: "crypt", wallMatName: "manorStone", floorMatName: "cobble", doors: { north: [{ offset: 7, width: 2.8 }] } },
      { floorY: 0, height: 4.1, floorLabel: "1F", floorHoles: [ctTrapB1], buildSlab: true, doors: { north: [{ offset: 7, width: 2.8, hinged: true }] } },
      { floorY: 4.1, height: 4.1, floorLabel: "2F", floorHoles: [ctLad12] },
      { floorY: 8.2, height: 3.8, floorLabel: "3F", floorHoles: [ctLad23], openSides: { north: true } }
    ]
  });
  addClimbableLadder(b, clockTower.storyGroups["1F"], { x: 12.6, z: 39.6, yBottom: 0, yTop: 4.1, rotY: 0 });
  addClimbableLadder(b, clockTower.storyGroups["2F"], { x: 19.3, z: 39.6, yBottom: 4.1, yTop: 8.2, rotY: 0 });
  addClimbableLadder(b, null, { x: 12.5, z: 32.5, yBottom: -4.2, yTop: 0, trapdoor: true, label: "Clocktower Gear-Crypt Hatch (E)" });
  addZiplineShortcut(b, { x0: 16, y0: 8.2, z0: 29.2, x1: 14, y1: 0, z1: -16, label: "Zipline across Canal (E)" });

  // Interlocking Real-Time Turning Brass Gears & Swinging Pendulum inside Clock Tower!
  const gearA = new THREE.Mesh(b.track(new THREE.TorusGeometry(1.65, 0.22, 8, 20)), brass);
  gearA.position.set(14.5, 6.2, 36);
  const gearB = new THREE.Mesh(b.track(new THREE.TorusGeometry(1.25, 0.18, 8, 16)), copper);
  gearB.position.set(17.4, 6.2, 36);
  clockTower.storyGroups["2F"].add(gearA, gearB);

  const pendPivot = new THREE.Group();
  pendPivot.position.set(16, 4.0, 36);
  const pendRod = new THREE.Mesh(b.track(new THREE.CylinderGeometry(0.05, 0.05, 2.7, 8)), brass);
  pendRod.position.y = -1.35;
  const pendBob = new THREE.Mesh(b.track(new THREE.CylinderGeometry(0.55, 0.55, 0.16, 18).rotateX(Math.PI / 2)), brass);
  pendBob.position.y = -2.7;
  pendPivot.add(pendRod, pendBob);
  clockTower.storyGroups["1F"].add(pendPivot);

  // Exterior North Clock Dial & Sweeping Brass Hands on 3F!
  const dialRing = new THREE.Mesh(b.track(new THREE.TorusGeometry(1.8, 0.14, 8, 28)), brass);
  dialRing.position.set(16, 10.2, 28.85);
  const handMin = new THREE.Mesh(b.track(b.makeBeveledBox(0.12, 1.45, 0.1, 0.01, 1)), brass);
  handMin.geometry.translate(0, 0.58, 0);
  handMin.position.set(16, 10.2, 28.78);
  const handHr = new THREE.Mesh(b.track(b.makeBeveledBox(0.16, 0.95, 0.1, 0.01, 1)), copper);
  handHr.geometry.translate(0, 0.36, 0);
  handHr.position.set(16, 10.2, 28.74);
  b.group.add(dialRing, handMin, handHr);

  b.animators.push((_dt, t) => {
    gearA.rotation.z = t * 1.25;
    gearB.rotation.z = -t * 1.65;
    pendPivot.rotation.z = Math.sin(t * 2.3) * 0.34;
    handMin.rotation.z = -t * 0.82;
    handHr.rotation.z = -t * 0.11;
  });

  // B1 Damp Stone Gear-Crypt Tunnel beneath the Canal to Market Square (16, -14)!
  const cryptTun = new THREE.Group();
  b.registerBasementGroup(cryptTun);
  const cFloor = new THREE.Mesh(b.track(b.makeBeveledBox(8.4, 0.28, 45, 0.03, 1.8)), stone);
  cFloor.position.set(16, -4.34, 6.8);
  cryptTun.add(cFloor);
  b.addBasementBoxWalls(cryptTun, 16, 6.8, 8.2, 44.6, -4.2, 3.8, "manorStone", { openSouth: true, lightHex: "#f59e0b" });
  b.addFlatPlatform(16, 6.8, 4.0, 22.4, -4.2, "crypt");
  addClimbableLadder(b, null, { x: 16, z: -13, yBottom: -4.2, yTop: 0, trapdoor: true, label: "Market Square Canal Crypt Hatch (E)" });

  b.addSteamGeyser(6, 28, { brassCollar: true });
  b.addSteamGeyser(26, 28, { brassCollar: true });
  b.addAmbientWildlife({ kind: "birds", count: 12, radius: 40, yMin: 8.0, yMax: 14.5, colorHex: "#fef9c3", secondaryHex: "#e2e8f0", seed: 111 });
  b.addBiomeParticles({ kind: "glints", count: 105, colorHex: "#fde047", secondaryHex: "#fffbeb", yMin: 0.4, yMax: 6.5, size: 0.16 });

  return b.buildResult({
    top: "#3b82ce",
    horizon: "#d6e4f2",
    bottom: "#6a7468",
    fog: "#cbd9e6",
    fogDensity: 0.004,
    sunCol: "#fff3d6",
    sunI: 1.86,
    hemiTop: "#dceeff",
    hemiBot: "#706b5c",
    hemiI: 0.84,
    cloudOpacity: 0.4
  });
}

/* ========================================================================= */
/* 12. Starlight Mushroom Glade (115m x 115m | Default: cinematic_bokeh)     */
/* ========================================================================= */

export function buildStarlightGlade(b) {
  b.buildGround("gladeMoss", { meters: 2.4, warmHex: "#38bdf8", coolHex: "#312e81", macroStrength: 0.24 });
  b.buildPerimeterWalls("manorStone", { height: 3.2 });
  b.group.add(buildUpgradedExteriorHorizon({ groundHex: "#172554", ridgeHex: "#1e1b4b", farHex: "#312e81", waterHex: "#083344", innerRadius: 86 }));

  const stone = getArenaMaterial("manorStone");
  const marble = getArenaMaterial("marble");
  const cyanCrystal = getOpticalGlassMaterial("#22d3ee", { stained: true, emissiveIntensity: 0.95 });
  const violetCrystal = getOpticalGlassMaterial("#c084fc", { stained: true, emissiveIntensity: 0.95 });

  // DISTRICT 1 (CENTER): Pulsing Glowing Mushroom Fairy Ring at (0, 0) & Luminous Cyan Stream!
  const fairyGlow = createGroundLightPool({ colorHex: "#38bdf8", radius: 5.5, opacity: 0.48, y: 0.03, track: (o) => b.track(o) });
  const outerRing = new THREE.Mesh(
    b.track(new THREE.RingGeometry(4.1, 4.45, 36).rotateX(-Math.PI / 2)),
    b.track(new THREE.MeshBasicMaterial({ color: 0x67e8f9, transparent: true, opacity: 0.72, side: THREE.DoubleSide }))
  );
  outerRing.position.y = 0.04;
  b.group.add(fairyGlow.mesh, outerRing);
  const shroomStemGeo = b.track(new THREE.CylinderGeometry(0.08, 0.11, 0.36, 8));
  const shroomCapGeo = b.track(new THREE.SphereGeometry(0.24, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.55));
  const shroomCapMat = b.track(new THREE.MeshStandardMaterial({ color: 0xf8fafc, emissive: 0x38bdf8, emissiveIntensity: 1.4, roughness: 0.3 }));
  for (let i = 0; i < 14; i += 1) {
    const a = (i / 14) * Math.PI * 2;
    const rx = Math.cos(a) * 4.25;
    const rz = Math.sin(a) * 4.25;
    const st = new THREE.Mesh(shroomStemGeo, marble);
    st.position.set(rx, 0.18, rz);
    const cp = new THREE.Mesh(shroomCapGeo, shroomCapMat);
    cp.position.set(rx, 0.35, rz);
    b.group.add(st, cp);
  }
  b.addEffectZone((px, py, pz) => {
    if (py < 0.9 && Math.hypot(px, pz) <= 4.4) {
      return { triggerBoost: true, boostMult: 1.48, boostDur: 3.0, label: "FAIRY RING STARLIGHT HASTE!", kind: "boost" };
    }
    return null;
  });

  // Luminous Cyan Stream bisecting the glade at z = 12 + 3 Crystal-Veined Arched Stone Bridges!
  const streamMat = createAnimatedWaterMaterial({ colorHex: "#06b6d4", opacity: 0.85, repeat: 8, foamTint: "#a5f3fc", deepTint: "#164e63" });
  const stream = new THREE.Mesh(b.track(new THREE.PlaneGeometry(112, 6.4).rotateX(-Math.PI / 2)), streamMat);
  stream.position.set(0, -0.06, 12);
  b.group.add(stream);
  b.addDepthRect(0, 12, 55, 3.2, -0.4, 0.6);
  b.addSurfaceZone(0, 12, 55, 3.2, "water");
  for (const bx of [-26, 0, 26]) {
    b.addArchedBridge(bx, 12, 11.5, 3.8, { axis: "z", stone: true, height: 1.35 });
  }
  b.animators.push((_dt, t) => {
    streamMat.map.offset.x = (t * 0.16) % 1;
    outerRing.rotation.z = t * 0.45;
  });

  // DISTRICT 2: Giant Iridescent Bouncy Toadstools, 2-Tier Canopy Mushroom Walkways (y = 4.4) & Starlight Pavilion!
  const canopyDecks = [[-22, 32], [0, 34], [22, 32]];
  for (const [dx, dz] of canopyDecks) {
    const stalk = new THREE.Mesh(b.track(new THREE.CylinderGeometry(1.4, 2.1, 4.4, 14)), marble);
    stalk.position.set(dx, 2.2, dz);
    const capDeck = new THREE.Mesh(b.track(new THREE.CylinderGeometry(6.2, 5.4, 0.45, 22)), cyanCrystal);
    capDeck.position.set(dx, 4.2, dz);
    b.group.add(stalk, capDeck);
    b.addCollider(dx, dz, 1.8, 1.8, 4.3);
    b.addFlatPlatform(dx, dz, 5.6, 5.6, 4.42, "cobblestone");
  }
  // Crystal plank bridges connecting the 3 elevated 2F Toadstool Canopy Walkways!
  for (const mx of [-11, 11]) {
    const span = new THREE.Mesh(b.track(b.makeBeveledBox(12, 0.22, 2.8, 0.03, 1.5)), marble);
    span.position.set(mx, 4.32, 33);
    b.group.add(span);
    b.addFlatPlatform(mx, 33, 6.0, 1.4, 4.42, "cobblestone");
  }
  addZiplineShortcut(b, { x0: 0, y0: 4.42, z0: 28.5, x1: 0, y1: 0, z1: -12, label: "Starlight Zipline to Fairy Ring (E)" });

  // Iridescent Bouncy Giant Toadstools across the Glade!
  addBouncyMushroomPad(b, { x: -32, y: 0, z: 24, scale: 1.45, jumpVel: 11.6, capHex: "#06b6d4", spotHex: "#e0f2fe", glowHex: "#22d3ee", label: "CYAN TOADSTOOL LAUNCH!" });
  addBouncyMushroomPad(b, { x: 32, y: 0, z: 24, scale: 1.45, jumpVel: 11.6, capHex: "#a855f7", spotHex: "#fae8ff", glowHex: "#e879f9", label: "AMETHYST TOADSTOOL LAUNCH!" });
  b.addSpeedFungus(-14, -6, "cyan", 1.05, 12, { bouncy: true, jumpVel: 8.4 });
  b.addSpeedFungus(14, -6, "magenta", 1.05, 13, { bouncy: true, jumpVel: 8.4 });
  b.addSpeedFungus(-16, 22, "violet", 0.95, 14, { bouncy: true, jumpVel: 8.4 });
  b.addSpeedFungus(16, 22, "cyan", 0.95, 15, { bouncy: true, jumpVel: 8.4 });

  // DISTRICT 3 (NORTH): Enterable Hollow Crystal Tree Bank Alcove (1F + 2F), Standing Stones & B1 Glowing Geode Grotto!
  const cryStair = { minX: -33.5, maxX: -30.5, minZ: -26.5, maxZ: -20.5 };
  const crystalTree = addEnterableBuilding(b, {
    cx: -28, cz: -24, w: 16, d: 16,
    wallMatName: "manorStone", trimMatName: "marble", floorMatName: "marble", roofMatName: "gladeMoss", roofKind: "dome",
    stories: [
      { floorY: 0, height: 4.1, floorLabel: "1F", stainedGlass: true, windowHex: "#22d3ee", lightHex: "#38bdf8", doors: { south: [{ offset: 8, width: 3.0, hinged: true }], east: [{ offset: 8, width: 2.6 }] } },
      { floorY: 4.1, height: 3.7, floorLabel: "2F", floorHoles: [cryStair], stainedGlass: true, windowHex: "#e879f9" }
    ]
  });
  addGrandStaircase(b, crystalTree.storyGroups["1F"], { cx: -32.0, cz: -23.5, width: 2.4, length: 5.4, y0: 0, y1: 4.1, axis: "z", dir: 1, matName: "marble" });
  furnishInterior(b, crystalTree.interiorGroups["1F"], [
    { kind: "bank_booth", x: -26, y: 0, z: -29, w: 6.5 },
    { kind: "stained_shaft", x: -26, y: 0, z: -24, colorHex: "#22d3ee" }
  ]);
  furnishInterior(b, crystalTree.interiorGroups["2F"], [
    { kind: "treasure_chest", x: -26, y: 4.1, z: -26 }
  ]);

  // NE Mossy Standing-Stone & Optical Crystal Ring (cx = 28, cz = -24)
  for (let i = 0; i < 7; i += 1) {
    const a = (i / 7) * Math.PI * 2;
    const sx = 28 + Math.cos(a) * 8.5;
    const sz = -24 + Math.sin(a) * 8.5;
    const monolith = new THREE.Mesh(b.track(makeDisplacedBoulderGeo(220 + i, 1.1, 3.2, 0.85, 1)), stone);
    monolith.position.set(sx, 1.5, sz);
    monolith.rotation.y = -a;
    monolith.castShadow = true;
    const cluster = new THREE.Mesh(b.track(buildCrystalClusterGeo(30 + i, 5, 1.35)), i % 2 === 0 ? cyanCrystal : violetCrystal);
    cluster.position.set(sx * 0.96 + 28 * 0.04, 0, sz * 0.96 - 24 * 0.04);
    b.group.add(monolith, cluster);
    b.addCollider(sx, sz, 1.1, 1.1, 3.4);
    b.addCover(sx, sz, 2.2);
  }

  // B1 Glowing Geode Grotto Tunnel linking Standing Stones (28, -24) beneath Stream to South Glade (18, 26)!
  const geodeGrotto = new THREE.Group();
  b.registerBasementGroup(geodeGrotto);
  const gFloor = new THREE.Mesh(b.track(b.makeBeveledBox(22, 0.3, 56, 0.03, 2.0)), stone);
  gFloor.position.set(23, -4.35, 1);
  geodeGrotto.add(gFloor);
  b.addBasementBoxWalls(geodeGrotto, 23, 1, 22.2, 56.2, -4.2, 3.8, "manorStone", { lightHex: "#38bdf8" });
  b.addFlatPlatform(23, 1, 11, 28, -4.2, "crypt");
  for (let gi = 0; gi < 10; gi += 1) {
    const gz = -22 + gi * 5.2;
    const gx = 23 + (gi % 2 === 0 ? -7.5 : 7.5);
    const cry = new THREE.Mesh(b.track(buildCrystalClusterGeo(80 + gi, 6, 1.85)), gi % 2 === 0 ? cyanCrystal : violetCrystal);
    cry.position.set(gx, -4.2, gz);
    geodeGrotto.add(cry);
  }
  furnishInterior(b, geodeGrotto, [{ kind: "treasure_chest", x: 23, y: -4.2, z: 2 }]);
  addClimbableLadder(b, null, { x: 28, z: -24, yBottom: -4.2, yTop: 0, trapdoor: true, label: "Crystal Geode Grotto Stairs (E)" });
  addClimbableLadder(b, null, { x: 18, z: 26, yBottom: -4.2, yTop: 0, trapdoor: true, label: "South Geode Grotto Hatch (E)" });

  addFlagstonePathRibbon(b, [[0, 4.5], [0, 8], [-26, 8], [-28, -15]], { matName: "marble", width: 2.5 });
  addFlagstonePathRibbon(b, [[0, 8], [26, 8], [28, -16]], { matName: "marble", width: 2.5 });
  b.addGroundMist({ count: 20, areaHalf: 48, y: 0.24, colorHex: "#38bdf8", opacity: 0.2, seed: 1212 });
  b.addAmbientWildlife({ kind: "butterflies", count: 16, radius: 34, yMin: 1.0, yMax: 4.5, colorHex: "#67e8f9", secondaryHex: "#f0abfc", seed: 120 });
  b.addBiomeParticles({ kind: "fireflies", count: 140, colorHex: "#38bdf8", secondaryHex: "#e879f9", yMin: 0.3, yMax: 6.8, size: 0.21 });

  return b.buildResult({
    top: "#0f172a",
    horizon: "#1e1b4b",
    bottom: "#090d16",
    fog: "#18223d",
    fogDensity: 0.0048,
    sunCol: "#bae6fd",
    sunI: 1.38,
    hemiTop: "#818cf8",
    hemiBot: "#0f172a",
    hemiI: 0.72,
    exposure: 0.95,
    bloomStrength: 0.38,
    bloomThreshold: 0.94,
    stars: 0.95,
    aurora: 0.96
  });
}
