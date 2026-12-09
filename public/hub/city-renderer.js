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

// =========================================================================
// SIMS / RUNESCAPE POH 2.5D ARCHITECTURAL ROOM LAYOUTS & CANVAS BACKDROP
// =========================================================================
const POH_ROOM_ANCHORS = {
  4: [
    { x: 24, y: 45, zone: "Back-Left Wall" },
    { x: 52, y: 43, zone: "Back Center" },
    { x: 78, y: 47, zone: "Back-Right Wall" },
    { x: 50, y: 74, zone: "Center Rug" }
  ],
  6: [
    { x: 20, y: 45, zone: "Back-Left Wall" },
    { x: 48, y: 42, zone: "Back Center" },
    { x: 76, y: 45, zone: "Back-Right Wall" },
    { x: 24, y: 72, zone: "Left Lounge" },
    { x: 52, y: 75, zone: "Center Rug" },
    { x: 80, y: 72, zone: "Right Corner" }
  ],
  9: [
    { x: 18, y: 43, zone: "Back-Left Wall" },
    { x: 40, y: 41, zone: "Window Bay" },
    { x: 62, y: 41, zone: "Back Center" },
    { x: 83, y: 44, zone: "Back-Right Wall" },
    { x: 16, y: 63, zone: "Left Alcove" },
    { x: 48, y: 62, zone: "Main Floor" },
    { x: 82, y: 63, zone: "Right Alcove" },
    { x: 32, y: 81, zone: "Front-Left Rug" },
    { x: 68, y: 81, zone: "Front-Right Rug" }
  ],
  12: [
    { x: 15, y: 42, zone: "Back-Left Wall" },
    { x: 38, y: 40, zone: "Window Bay" },
    { x: 62, y: 40, zone: "Grand Mantel" },
    { x: 85, y: 42, zone: "Back-Right Wall" },
    { x: 16, y: 58, zone: "West Wing" },
    { x: 39, y: 57, zone: "Upper Center" },
    { x: 61, y: 57, zone: "Upper Lounge" },
    { x: 84, y: 58, zone: "East Wing" },
    { x: 18, y: 78, zone: "Front-West" },
    { x: 40, y: 80, zone: "Grand Rug Left" },
    { x: 62, y: 80, zone: "Grand Rug Right" },
    { x: 83, y: 78, zone: "Front-East" }
  ]
};

export function getPohRoomAnchors(slotCount = 4) {
  return POH_ROOM_ANCHORS[slotCount] || POH_ROOM_ANCHORS[9];
}

/**
 * Draws a rich Sims / RuneScape POH 2.5D architectural cutaway interior onto a Canvas (ZERO SVG).
 */
export function drawPohInteriorCanvas(canvas, style = "cottage") {
  if (!canvas) return;
  const ctx = canvas.getContext("2d");
  const w = (canvas.width = 960);
  const h = (canvas.height = 460);

  const themes = {
    cottage: { wallTop: "#e6d3b3", wallBot: "#c7a67b", wainscot: "#7c4d2b", floorA: "#b57c47", floorB: "#9e6837", rug: "#991b1b", rugTrim: "#fbbf24" },
    tonglau: { wallTop: "#d9ead3", wallBot: "#b6d7a8", wainscot: "#5b4636", floorA: "#d8cbb8", floorB: "#b8a892", rug: "#1e40af", rugTrim: "#facc15" },
    zen: { wallTop: "#f3ead8", wallBot: "#dfd1b4", wainscot: "#6b4423", floorA: "#c8b57d", floorB: "#b5a066", rug: "#166534", rugTrim: "#fde047" },
    modern: { wallTop: "#e2e8f0", wallBot: "#cbd5e1", wainscot: "#334155", floorA: "#94a3b8", floorB: "#7d8fa6", rug: "#0f766e", rugTrim: "#38bdf8" },
    cyber: { wallTop: "#1e1b4b", wallBot: "#312e81", wainscot: "#0f172a", floorA: "#1e293b", floorB: "#0f172a", rug: "#581c87", rugTrim: "#22d3ee" },
    manor: { wallTop: "#ede0d4", wallBot: "#d5bdaf", wainscot: "#582f0e", floorA: "#9c6644", floorB: "#7f4f24", rug: "#7f1d1d", rugTrim: "#f59e0b" },
    castle: { wallTop: "#cbd5e1", wallBot: "#94a3b8", wainscot: "#475569", floorA: "#64748b", floorB: "#475569", rug: "#581c87", rugTrim: "#fbbf24" }
  };
  const t = themes[style] || themes.cottage;

  ctx.clearRect(0, 0, w, h);

  // Outer dark architectural cutaway frame
  ctx.fillStyle = "#0b1020";
  ctx.fillRect(0, 0, w, h);

  // Back Wall (trapezoid top to baseboard)
  const wallLeft = 74;
  const wallRight = w - 74;
  const wallTopY = 26;
  const wallBotY = 196;

  const wg = ctx.createLinearGradient(0, wallTopY, 0, wallBotY);
  wg.addColorStop(0, t.wallTop);
  wg.addColorStop(1, t.wallBot);
  ctx.fillStyle = wg;
  ctx.fillRect(wallLeft, wallTopY, wallRight - wallLeft, wallBotY - wallTopY);

  // Subtle wallpaper / stone vertical stripes
  ctx.fillStyle = "rgba(0,0,0,0.04)";
  for (let x = wallLeft; x < wallRight; x += 28) {
    ctx.fillRect(x, wallTopY, 12, wallBotY - wallTopY);
  }

  // Left angled cutaway wall
  ctx.fillStyle = t.wallBot;
  ctx.beginPath();
  ctx.moveTo(12, 8);
  ctx.lineTo(wallLeft, wallTopY);
  ctx.lineTo(wallLeft, wallBotY);
  ctx.lineTo(12, h - 18);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = "rgba(0,0,0,0.16)";
  ctx.fill();

  // Right angled cutaway wall
  ctx.fillStyle = t.wallBot;
  ctx.beginPath();
  ctx.moveTo(w - 12, 8);
  ctx.lineTo(wallRight, wallTopY);
  ctx.lineTo(wallRight, wallBotY);
  ctx.lineTo(w - 12, h - 18);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = "rgba(0,0,0,0.22)";
  ctx.fill();

  // Wainscoting & Crown Molding on Back Wall
  ctx.fillStyle = t.wainscot;
  ctx.fillRect(wallLeft, wallBotY - 38, wallRight - wallLeft, 38);
  ctx.fillStyle = "rgba(255,255,255,0.18)";
  ctx.fillRect(wallLeft, wallBotY - 40, wallRight - wallLeft, 4);
  ctx.fillStyle = t.wainscot;
  ctx.fillRect(wallLeft, wallTopY, wallRight - wallLeft, 8);

  // Two Sunlit Architectural Windows on Back Wall
  for (const wx of [245, 595]) {
    ctx.fillStyle = t.wainscot;
    ctx.fillRect(wx - 6, 52, 132, 92);
    const sky = ctx.createLinearGradient(0, 58, 0, 138);
    sky.addColorStop(0, style === "cyber" ? "#1d4ed8" : "#38bdf8");
    sky.addColorStop(1, style === "cyber" ? "#9333ea" : "#bae6fd");
    ctx.fillStyle = sky;
    ctx.fillRect(wx, 58, 120, 80);
    // Clouds / City silhouette outside window
    ctx.fillStyle = "rgba(255,255,255,0.75)";
    ctx.fillRect(wx + 16, 74, 34, 10);
    ctx.fillRect(wx + 74, 86, 28, 8);
    // Window muntins
    ctx.fillStyle = t.wainscot;
    ctx.fillRect(wx + 58, 58, 4, 80);
    ctx.fillRect(wx, 96, 120, 4);
  }

  // Perspective Hardwood Floor Trapezoid
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(wallLeft, wallBotY);
  ctx.lineTo(wallRight, wallBotY);
  ctx.lineTo(w - 12, h - 14);
  ctx.lineTo(12, h - 14);
  ctx.closePath();
  ctx.clip();

  const floorH = h - 14 - wallBotY;
  const rows = 10;
  for (let r = 0; r < rows; r++) {
    const y0 = wallBotY + (floorH * r) / rows;
    const y1 = wallBotY + (floorH * (r + 1)) / rows;
    ctx.fillStyle = r % 2 === 0 ? t.floorA : t.floorB;
    ctx.fillRect(0, y0, w, y1 - y0 + 1);
  }

  // Perspective floorboard plank lines
  ctx.strokeStyle = "rgba(20, 12, 6, 0.22)";
  ctx.lineWidth = 1.5;
  for (let i = 0; i <= 14; i++) {
    const topX = wallLeft + ((wallRight - wallLeft) * i) / 14;
    const botX = 12 + ((w - 24) * i) / 14;
    ctx.beginPath();
    ctx.moveTo(topX, wallBotY);
    ctx.lineTo(botX, h - 14);
    ctx.stroke();
  }

  // Woven Center Living-Room Rug (Perspective Trapezoid)
  ctx.fillStyle = t.rug;
  ctx.beginPath();
  ctx.moveTo(270, 268);
  ctx.lineTo(w - 270, 268);
  ctx.lineTo(w - 185, 412);
  ctx.lineTo(185, 412);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = t.rugTrim;
  ctx.lineWidth = 4;
  ctx.stroke();

  // Warm sunbeams across floor
  ctx.fillStyle = "rgba(255, 245, 200, 0.08)";
  ctx.beginPath();
  ctx.moveTo(245, wallBotY);
  ctx.lineTo(365, wallBotY);
  ctx.lineTo(430, h - 14);
  ctx.lineTo(220, h - 14);
  ctx.closePath();
  ctx.fill();

  ctx.restore();

  // Baseboard shadow along wall-floor seam
  ctx.fillStyle = "rgba(0,0,0,0.32)";
  ctx.fillRect(wallLeft, wallBotY, wallRight - wallLeft, 5);
}
