// 32-Bit High-Quality Raster PNG Renderer for Arcade City District Panorama,
// Size-Tiered Land Plots, Player-Owned House Exteriors, 24-Hour Construction Sites,
// Interior Room Backdrops, and Household Furniture Sprites. (Zero SVG.)

const CITY_ASSET_VER = "11";
const FURN_VER = "12";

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
