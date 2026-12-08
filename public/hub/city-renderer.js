// 32-Bit High-Quality Raster PNG Renderer for Arcade City District Panorama,
// Size-Tiered Land Plots, Player-Owned House Exteriors, 24-Hour Construction Sites,
// Interior Room Backdrops, and Household Furniture Sprites. (Zero SVG.)

const CITY_ASSET_VER = "11";
const FURN_VER = "13";

const VALID_PLOT_SIZES = new Set(["small", "medium", "large", "mansion"]);
const VALID_HOUSE_STYLES = new Set(["cottage", "tonglau", "zen", "modern", "cyber", "manor", "castle"]);

export function getCityPanoramaUrl() {
  return `/hub/assets/city/city_panorama.png?v=${CITY_ASSET_VER}`;
}

export function getHouseExteriorUrl(style, { status = "complete", size = "small" } = {}) {
  if (status === "building") {
    return `/hub/assets/city/house_building.png?v=${CITY_ASSET_VER}`;
  }
  if (style === "empty_for_sale") {
    const safeSize = VALID_PLOT_SIZES.has(size) ? size : "small";
    return `/hub/assets/city/plot_for_sale_${safeSize}.png?v=${CITY_ASSET_VER}`;
  }
  if (style === "owned_empty") {
    return `/hub/assets/city/plot_owned_ready.png?v=${CITY_ASSET_VER}`;
  }
  const safeStyle = VALID_HOUSE_STYLES.has(style) ? style : "cottage";
  return `/hub/assets/city/house_${safeStyle}.png?v=${CITY_ASSET_VER}`;
}

export function getHouseRoomUrl(style) {
  if (style === "zen") return `/hub/assets/city/room_zen.png?v=${CITY_ASSET_VER}`;
  if (style === "modern" || style === "cyber") return `/hub/assets/city/room_modern.png?v=${CITY_ASSET_VER}`;
  if (style === "manor" || style === "castle") return `/hub/assets/city/room_royal.png?v=${CITY_ASSET_VER}`;
  return `/hub/assets/city/room_cozy.png?v=${CITY_ASSET_VER}`;
}

/**
 * Renders a crisp 32-bit static PNG image for a house exterior, land plot, or 24-hour construction site.
 */
export function renderHouseExteriorImg(style, { status = "complete", size = "small", alt = "House" } = {}) {
  const src = getHouseExteriorUrl(style, { status, size });
  const safeAlt = String(alt || style).replace(/"/g, "&quot;");
  return `<img class="city-house-img" src="${src}" alt="${safeAlt}" loading="lazy" decoding="async" />`;
}

// =========================================================================
// 32-BIT HOUSEHOLD FURNITURE SPRITES (Real Static Transparent 128x128 PNGs)
// =========================================================================
export function getFurnitureDataUrl(itemId) {
  const safeId = String(itemId || "").replace(/[^a-z0-9_]/gi, "");
  return `/hub/assets/furniture/${safeId}.png?v=${FURN_VER}`;
}

const HOUSE_XL_ITEMS = new Set([
  "furn_piano",
  "furn_home_theater",
  "furn_pool_table",
  "furn_jacuzzi",
  "furn_koi_bridge",
  "furn_canopy_bed",
  "furn_bunkbed",
  "furn_hologram_table",
  "furn_kitchen",
  "furn_double_fridge"
]);

const HOUSE_LG_ITEMS = new Set([
  "furn_sofa",
  "furn_bed",
  "furn_tv",
  "furn_aquarium",
  "furn_bathtub",
  "furn_table",
  "furn_wardrobe",
  "furn_bookshelf",
  "furn_fireplace",
  "furn_arcade",
  "furn_vending",
  "furn_jukebox",
  "furn_jellyfish_tank",
  "furn_boba_bar",
  "furn_foosball",
  "furn_lego_city",
  "furn_cat_tree",
  "furn_chandelier",
  "furn_popcorn_cart"
]);

const HOUSE_MD_ITEMS = new Set([
  "furn_desk",
  "furn_coffee_table",
  "furn_fridge",
  "furn_washing_machine",
  "furn_dishwasher",
  "furn_mirror",
  "furn_gaming_chair",
  "furn_massage_chair",
  "furn_beanbag",
  "furn_telescope",
  "furn_gachapon",
  "furn_shoe_rack",
  "furn_record_player",
  "furn_lamp"
]);

/**
 * Returns realistic physical scale & grid footprint for an item placed inside a player-owned house.
 * Statement pieces (Grand Concert Piano, Home Theater, Pool Table, Kitchen) render substantially
 * larger than compact tabletop/floor accents (Potted Plant, Clock, Robot Vacuum).
 */
export function getHouseItemScaleProfile(itemId, slot = "furniture") {
  if (itemId === "furn_rug") {
    return { sizeClass: "rug", widthPx: 146, heightPx: 68, span2: false, badge: "RUG" };
  }
  if (HOUSE_XL_ITEMS.has(itemId) || slot === "vehicle") {
    return { sizeClass: "xl", widthPx: 172, heightPx: 136, span2: true, badge: "XL" };
  }
  if (HOUSE_LG_ITEMS.has(itemId)) {
    return { sizeClass: "lg", widthPx: 132, heightPx: 108, span2: false, badge: "L" };
  }
  if (HOUSE_MD_ITEMS.has(itemId) || slot === "pet") {
    return { sizeClass: "md", widthPx: 96, heightPx: 88, span2: false, badge: "M" };
  }
  return { sizeClass: "sm", widthPx: 64, heightPx: 64, span2: false, badge: "S" };
}

export function renderFurnitureSprite(itemId, name = "") {
  const safeAlt = String(name || itemId).replace(/"/g, "&quot;");
  const src = getFurnitureDataUrl(itemId);
  return `
    <div class="sprite-stage">
      <div class="stage-aura"></div>
      <img class="sprite-img-pixel" src="${src}" alt="${safeAlt}" loading="lazy" decoding="async" />
      <div class="stage-sheen"></div>
    </div>`;
}
