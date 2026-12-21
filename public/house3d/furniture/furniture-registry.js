// Unified 3D Furniture, Greenhouse Flora & Shop Collectible Registry
// Resolves 100% of FURNITURE_ITEMS (56), Skyline Greenhouse species (100), SHOP_ITEMS (125) & Safari Pokemon.
// Zero vector markup, zero emojis.

import { parseGreenhousePlantToken } from "../../greenhouse/gh-species.js";
import { FURNITURE_BUILDERS_A } from "./furniture-builders-a.js";
import { FURNITURE_BUILDERS_B } from "./furniture-builders-b.js";
import { buildCollectible3D } from "./collectibles-3d.js";
import { buildGreenhousePottedPlant3D } from "../flora/greenhouse-potted3d.js";

export const ALL_FURNITURE_BUILDERS = Object.freeze({
  ...FURNITURE_BUILDERS_A,
  ...FURNITURE_BUILDERS_B
});

export const ALL_56_FURNITURE_IDS = Object.freeze(Object.keys(ALL_FURNITURE_BUILDERS));

const XL_FOOTPRINT_IDS = new Set([
  "furn_piano",
  "furn_home_theater",
  "furn_pool_table",
  "furn_jacuzzi",
  "furn_koi_bridge",
  "furn_canopy_bed",
  "furn_hologram_table",
  "furn_rug"
]);

const LG_FOOTPRINT_IDS = new Set([
  "furn_sofa",
  "furn_bed",
  "furn_bunkbed",
  "furn_tv",
  "furn_kitchen",
  "furn_bathtub",
  "furn_aquarium",
  "furn_table",
  "furn_fireplace",
  "furn_boba_bar",
  "furn_lego_city",
  "furn_foosball",
  "furn_double_fridge",
  "furn_wardrobe",
  "furn_bookshelf"
]);

export function hasDedicatedFurnitureBuilder(itemId) {
  return Boolean(ALL_FURNITURE_BUILDERS[itemId]);
}

export function getItemFootprint3D(itemId, itemMeta = {}) {
  const id = String(itemId || "");
  if (id === "furn_rug") {
    return { radius: 0.95, halfW: 1.2, halfD: 0.85, isRug: true, defaultSurface: "floor" };
  }
  if (XL_FOOTPRINT_IDS.has(id) || itemMeta?.slot === "vehicle" || itemMeta?.category === "vehicles") {
    return { radius: 1.05, halfW: 1.05, halfD: 0.95, isRug: false, defaultSurface: "floor" };
  }
  if (LG_FOOTPRINT_IDS.has(id)) {
    return { radius: 0.78, halfW: 0.82, halfD: 0.62, isRug: false, defaultSurface: "floor" };
  }
  if (parseGreenhousePlantToken(id)) {
    return { radius: 0.42, halfW: 0.4, halfD: 0.4, isRug: false, defaultSurface: "floor" };
  }
  return { radius: 0.52, halfW: 0.52, halfD: 0.48, isRug: false, defaultSurface: "floor" };
}

export function buildHouseItem3D(itemId, itemMeta = {}) {
  const id = String(itemId || "").trim();
  if (!id) return null;

  if (ALL_FURNITURE_BUILDERS[id]) {
    const group = ALL_FURNITURE_BUILDERS[id]();
    group.userData.itemId = id;
    return group;
  }

  if (parseGreenhousePlantToken(id)) {
    const floraGroup = buildGreenhousePottedPlant3D(id);
    floraGroup.userData.itemId = id;
    return floraGroup;
  }

  const colGroup = buildCollectible3D(id, itemMeta);
  colGroup.userData.itemId = id;
  return colGroup;
}
