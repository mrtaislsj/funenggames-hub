// High-Production 16-Bit / 32-Bit Isometric Pixel-Art Sprite & Room Diorama Renderer (ZERO SVG)
import { getFurnitureDataUrl } from "../hub/city-renderer.js";
import { RASTER_ITEMS } from "../hub/item-manifest.js";
import { ShopSprites } from "../shop-sprites.js?v=5";
import { parseEquippedPokemonId } from "../safari/safari-roster.js";
import { POH_FLOORS, POH_WALLPAPERS } from "./poh-catalog.js";
import { parseGreenhousePlantToken } from "../greenhouse/gh-species.js";
import { parseSnowmanTrophyToken } from "../snowman/data/sm-themes.js";

function _drawIsoSnowmanTrophy(ctx, x, y, flip, theme, tick) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(flip, 1);

  // Marble & brass pedestal
  ctx.fillStyle = "#cbd5e1";
  ctx.fillRect(-16, -12, 32, 12);
  ctx.fillStyle = "#e2e8f0";
  ctx.fillRect(-14, -22, 28, 10);
  ctx.fillStyle = "#eab308";
  ctx.fillRect(-17, -25, 34, 3);

  // 3-tier snowman sculpture
  ctx.fillStyle = "#cfe4fa";
  ctx.beginPath();
  ctx.arc(0, -34, 12, 0, Math.PI * 2);
  ctx.arc(0, -49, 9, 0, Math.PI * 2);
  ctx.arc(0, -61, 7, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#f4f9ff";
  ctx.beginPath();
  ctx.arc(-2, -35, 9, 0, Math.PI * 2);
  ctx.arc(-2, -50, 7, 0, Math.PI * 2);
  ctx.arc(-1, -62, 5, 0, Math.PI * 2);
  ctx.fill();

  // Scarf & hat
  ctx.fillStyle = theme.scarfPrimary || "#c9384a";
  ctx.fillRect(-8, -56, 16, 4);
  ctx.fillRect(3, -53, 4, 8);
  ctx.fillStyle = theme.hatPrimary || "#242c47";
  ctx.fillRect(-10, -69, 20, 3);
  ctx.fillRect(-7, -79, 14, 10);
  ctx.fillStyle = theme.hatBand || "#d94b5a";
  ctx.fillRect(-7, -71, 14, 2);

  // Carrot nose & eyes
  ctx.fillStyle = "#1c2647";
  ctx.fillRect(-3, -63, 2, 2);
  ctx.fillRect(2, -63, 2, 2);
  ctx.fillStyle = "#f97316";
  ctx.fillRect(0, -60, 6, 2);

  // Twinkling starlight ring
  const pulse = 0.55 + Math.sin(tick * 0.16) * 0.25;
  ctx.strokeStyle = theme.glowHex || "#ffcf70";
  ctx.globalAlpha = pulse;
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.ellipse(0, -48, 19, 8, 0.2, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}

// Skyline Greenhouse potted plant (procedural canvas, zero SVG): vessel + foliage + species bloom
function _drawIsoGreenhousePlant(ctx, x, y, flip, sp, tick) {
  const sway = Math.sin(tick * 0.08 + sp.id) * 2;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(flip, 1);
  // Vessel
  if (sp.vessel === "wardian") {
    ctx.fillStyle = "#7c5a2b";
    ctx.fillRect(-18, -6, 36, 6);
    ctx.fillStyle = "rgba(186, 230, 253, 0.28)";
    ctx.strokeStyle = "#d4a940";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-16, -6);
    ctx.lineTo(-16, -48);
    ctx.lineTo(0, -60);
    ctx.lineTo(16, -48);
    ctx.lineTo(16, -6);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (sp.vessel === "orb") {
    ctx.strokeStyle = "#d4a940";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, -64);
    ctx.lineTo(0, -78);
    ctx.stroke();
    const glow = ctx.createRadialGradient(0, -34, 2, 0, -34, 26);
    glow.addColorStop(0, sp.glowHex || sp.primaryHex);
    glow.addColorStop(1, "rgba(30, 27, 75, 0)");
    ctx.globalAlpha = 0.45 + Math.sin(tick * 0.1) * 0.15;
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(0, -34, 28, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
    ctx.fillStyle = "rgba(165, 243, 252, 0.22)";
    ctx.strokeStyle = "rgba(224, 242, 254, 0.8)";
    ctx.beginPath();
    ctx.arc(0, -34, 20, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else {
    ctx.fillStyle = "#9a3412";
    ctx.beginPath();
    ctx.moveTo(-14, -20);
    ctx.lineTo(14, -20);
    ctx.lineTo(10, 0);
    ctx.lineTo(-10, 0);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "#c2410c";
    ctx.fillRect(-16, -24, 32, 6);
  }
  // Stem + leaves
  const baseY = sp.vessel === "orb" ? -24 : -20;
  const topY = sp.vessel === "orb" ? -42 : -50;
  ctx.strokeStyle = sp.leafHex;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(0, baseY);
  ctx.quadraticCurveTo(sway, (baseY + topY) / 2, sway * 1.5, topY);
  ctx.stroke();
  ctx.fillStyle = sp.leafHex;
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.ellipse(side * 8 + sway * 0.5, (baseY + topY) / 2 + 4, 8, 3.5, side * 0.5, 0, Math.PI * 2);
    ctx.fill();
  }
  // Bloom
  const bx = sway * 1.5;
  const by = topY;
  const petals = Math.max(5, Math.min(12, sp.petalCount || 6));
  ctx.fillStyle = sp.primaryHex;
  for (let i = 0; i < petals; i += 1) {
    const a = (i / petals) * Math.PI * 2;
    ctx.beginPath();
    ctx.ellipse(bx + Math.cos(a) * 6, by + Math.sin(a) * 4, 5, 3, a, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = sp.secondaryHex;
  ctx.beginPath();
  ctx.arc(bx, by, 3, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

export const ISO_TILE_W = 92;
export const ISO_TILE_H = 46;
export const GRID_SIZE = 5;

const WALL_MAP = Object.fromEntries(POH_WALLPAPERS.map((w) => [w.id, w]));
const FLOOR_MAP = Object.fromEntries(POH_FLOORS.map((f) => [f.id, f]));

const _imgCache = new Map();
function getSpriteImg(id) {
  if (!id) return null;
  if (_imgCache.has(id)) return _imgCache.get(id);
  const safariPoke = parseEquippedPokemonId(id);
  if (safariPoke) {
    const img = new Image();
    img.decoding = "async";
    img.onerror = () => {
      img.onerror = null;
      img.src = safariPoke.urls.fallbackPngUrl;
    };
    img.src = safariPoke.urls.animUrl;
    _imgCache.set(id, img);
    return img;
  }
  const src = String(id).startsWith("furn_")
    ? getFurnitureDataUrl(id)
    : ShopSprites.getDataUrl(id) || RASTER_ITEMS[id]?.src || null;
  if (!src) return null;
  const img = new Image();
  img.decoding = "async";
  img.src = src;
  _imgCache.set(id, img);
  return img;
}

export function isoToScreen(gx, gy, ox, oy) {
  return {
    x: ox + (gx - gy) * (ISO_TILE_W / 2),
    y: oy + (gx + gy) * (ISO_TILE_H / 2)
  };
}

export function screenToIso(sx, sy, ox, oy) {
  const dx = sx - ox;
  const dy = sy - oy;
  const gx = (dx / (ISO_TILE_W / 2) + dy / (ISO_TILE_H / 2)) / 2;
  const gy = (dy / (ISO_TILE_H / 2) - dx / (ISO_TILE_W / 2)) / 2;
  return { gx, gy };
}

export function resolveSkyMode(skySetting = "auto") {
  if (skySetting && skySetting !== "auto") return skySetting;
  const hr = new Date().getHours();
  if (hr >= 6 && hr < 17) return "day";
  if (hr >= 17 && hr < 20) return "sunset";
  return "night";
}

// Crisp mini 16-bit Pixel UI Icon Canvas (NO SVG!)
const UI_ICON_GRIDS = {
  hammer: [
    "....GGGG....",
    "...GGGGGG...",
    "...GGddGG...",
    ".....MM.....",
    ".....MM.....",
    ".....MM.....",
    ".....MM.....",
    ".....MM.....",
    ".....MM.....",
    "............"
  ],
  rotate: [
    "...CCCCCC...",
    "..CC....CC..",
    ".CC......CC.",
    ".CC.........",
    ".CC...CCCC..",
    "..CC....CC..",
    "...CCCCCC...",
    "............"
  ],
  door: [
    "..MMMMMMMM..",
    ".MMmmmmmmMM.",
    ".MMmGGGGmMM.",
    ".MMmmmmmmMM.",
    ".MMmmGGmmMM.",
    ".MMmmmmmmMM.",
    ".MMmmmmmmMM.",
    ".MMmmmmmmMM.",
    ".MMMMMMMMMM."
  ],
  star: [
    "....GGGG....",
    "....GGGG....",
    ".GGGGGGGGGG.",
    "..GGGGGGGG..",
    "...GGGGGG...",
    "..GGG..GGG..",
    ".GG......GG."
  ],
  map: [
    ".CCCCCCCCCC.",
    ".C..C..C..C.",
    ".CCCCCCCCCC.",
    ".C..C..C..C.",
    ".CCCCCCCCCC.",
    ".C..C..C..C.",
    ".CCCCCCCCCC."
  ],
  sound: [
    "....CC......",
    "..CCCC..CC..",
    ".CCCCC...CC.",
    ".CCCCC.C.CC.",
    ".CCCCC...CC.",
    "..CCCC..CC..",
    "....CC......"
  ]
};

export function createPixelIconEl(name, scale = 2) {
  const grid = UI_ICON_GRIDS[name] || UI_ICON_GRIDS.star;
  const h = grid.length;
  const w = grid[0].length;
  const c = document.createElement("canvas");
  c.width = w * scale;
  c.height = h * scale;
  c.style.width = `${w * scale}px`;
  c.style.height = `${h * scale}px`;
  c.style.imageRendering = "pixelated";
  const ctx = c.getContext("2d");
  ctx.imageSmoothingEnabled = false;
  const pal = { G: "#ffd659", d: "#b45309", M: "#a16207", m: "#713f12", C: "#38bdf8" };
  for (let y = 0; y < h; y += 1) {
    for (let x = 0; x < w; x += 1) {
      const col = pal[grid[y][x]];
      if (col) {
        ctx.fillStyle = col;
        ctx.fillRect(x * scale, y * scale, scale, scale);
      }
    }
  }
  return c;
}

// =========================================================================
// 2.5D ISOMETRIC CUTAWAY DIORAMA BACKDROP (Walls, Animated HK Windows, Light Shafts & Floors)
// =========================================================================
export function drawIsometricRoomBackdrop(ctx, w, h, ox, oy, roomState, neighbors = {}, tick = 0) {
  ctx.imageSmoothingEnabled = false;
  const wallTheme = WALL_MAP[roomState.wallpaper] || WALL_MAP.wall_mahogany;
  const floorTheme = FLOOR_MAP[roomState.floor] || FLOOR_MAP.floor_oak_parquet;
  const skyMode = resolveSkyMode(roomState.sky);

  // Outer vignette void background
  const bg = ctx.createLinearGradient(0, 0, 0, h);
  bg.addColorStop(0, skyMode === "night" ? "#060919" : skyMode === "sunset" ? "#1e1026" : "#0b1428");
  bg.addColorStop(1, "#050711");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  // Subtle ambient pixel stars in outer diorama void
  ctx.fillStyle = "rgba(186, 230, 253, 0.35)";
  for (let i = 0; i < 24; i += 1) {
    const sx = ((i * 197 + 41) % w);
    const sy = ((i * 113 + 17) % (h * 0.6));
    if ((tick + i) % 45 < 34) ctx.fillRect(sx, sy, 2, 2);
  }

  const wallH = 148;
  const topCorner = isoToScreen(0, 0, ox, oy);
  const leftCorner = isoToScreen(0, GRID_SIZE, ox, oy);
  const rightCorner = isoToScreen(GRID_SIZE, 0, ox, oy);
  const frontCorner = isoToScreen(GRID_SIZE, GRID_SIZE, ox, oy);

  // --- LEFT BACK WALL (along gx = 0, gy: 0 -> 5) ---
  ctx.save();
  const lwGrad = ctx.createLinearGradient(leftCorner.x, topCorner.y - wallH, topCorner.x, topCorner.y);
  lwGrad.addColorStop(0, wallTheme.top);
  lwGrad.addColorStop(1, wallTheme.bot);
  ctx.fillStyle = lwGrad;
  ctx.beginPath();
  ctx.moveTo(topCorner.x, topCorner.y - wallH);
  ctx.lineTo(leftCorner.x, leftCorner.y - wallH);
  ctx.lineTo(leftCorner.x, leftCorner.y);
  ctx.lineTo(topCorner.x, topCorner.y);
  ctx.closePath();
  ctx.fill();
  // Shade left wall slightly darker for 2.5D depth
  ctx.fillStyle = "rgba(0, 0, 0, 0.14)";
  ctx.fill();

  // Left Wall Wainscoting Panel
  ctx.fillStyle = wallTheme.bot;
  ctx.beginPath();
  ctx.moveTo(topCorner.x, topCorner.y - 42);
  ctx.lineTo(leftCorner.x, leftCorner.y - 42);
  ctx.lineTo(leftCorner.x, leftCorner.y);
  ctx.lineTo(topCorner.x, topCorner.y);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = wallTheme.trim;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(topCorner.x, topCorner.y - 42);
  ctx.lineTo(leftCorner.x, leftCorner.y - 42);
  ctx.stroke();

  // Recessed Isometric Hong Kong Sky Window on Left Wall (gy = 1.4 -> 3.2)
  const wA = isoToScreen(0, 1.4, ox, oy);
  const wB = isoToScreen(0, 3.2, ox, oy);
  _drawIsoWindow(ctx, wA, wB, 114, 52, skyMode, wallTheme.trim, tick);

  // Optional West Doorway if room neighbor exists at left
  if (neighbors.west) {
    const dA = isoToScreen(0, 3.5, ox, oy);
    const dB = isoToScreen(0, 4.5, ox, oy);
    _drawIsoDoorway(ctx, dA, dB, 92, wallTheme.trim);
  }
  ctx.restore();

  // --- RIGHT BACK WALL (along gy = 0, gx: 0 -> 5) ---
  ctx.save();
  const rwGrad = ctx.createLinearGradient(topCorner.x, topCorner.y - wallH, rightCorner.x, rightCorner.y);
  rwGrad.addColorStop(0, wallTheme.top);
  rwGrad.addColorStop(1, wallTheme.bot);
  ctx.fillStyle = rwGrad;
  ctx.beginPath();
  ctx.moveTo(topCorner.x, topCorner.y - wallH);
  ctx.lineTo(rightCorner.x, rightCorner.y - wallH);
  ctx.lineTo(rightCorner.x, rightCorner.y);
  ctx.lineTo(topCorner.x, topCorner.y);
  ctx.closePath();
  ctx.fill();

  // Right Wall Wainscoting
  ctx.fillStyle = wallTheme.bot;
  ctx.beginPath();
  ctx.moveTo(topCorner.x, topCorner.y - 42);
  ctx.lineTo(rightCorner.x, rightCorner.y - 42);
  ctx.lineTo(rightCorner.x, rightCorner.y);
  ctx.lineTo(topCorner.x, topCorner.y);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = wallTheme.trim;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(topCorner.x, topCorner.y - 42);
  ctx.lineTo(rightCorner.x, rightCorner.y - 42);
  ctx.stroke();

  // Optional North Doorway if room neighbor exists at north
  if (neighbors.north) {
    const dA = isoToScreen(2.0, 0, ox, oy);
    const dB = isoToScreen(3.0, 0, ox, oy);
    _drawIsoDoorway(ctx, dA, dB, 92, wallTheme.trim);
  } else {
    // Second HK skyline window on right wall
    const rwA = isoToScreen(1.5, 0, ox, oy);
    const rwB = isoToScreen(3.3, 0, ox, oy);
    _drawIsoWindow(ctx, rwA, rwB, 114, 52, skyMode, wallTheme.trim, tick + 12);
  }
  ctx.restore();

  // Cutaway Wall Thickness Top & Outer Rim
  ctx.fillStyle = "#1e1410";
  ctx.strokeStyle = wallTheme.trim;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(leftCorner.x, leftCorner.y - wallH);
  ctx.lineTo(topCorner.x, topCorner.y - wallH);
  ctx.lineTo(rightCorner.x, rightCorner.y - wallH);
  ctx.stroke();

  // --- TEXTURED ISOMETRIC FLOOR TILES (5x5 Grid) ---
  for (let gx = 0; gx < GRID_SIZE; gx += 1) {
    for (let gy = 0; gy < GRID_SIZE; gy += 1) {
      const p0 = isoToScreen(gx, gy, ox, oy);
      const p1 = isoToScreen(gx + 1, gy, ox, oy);
      const p2 = isoToScreen(gx + 1, gy + 1, ox, oy);
      const p3 = isoToScreen(gx, gy + 1, ox, oy);

      const checker = (gx + gy) % 2 === 0;
      ctx.fillStyle = checker ? floorTheme.c1 : floorTheme.c2;
      ctx.beginPath();
      ctx.moveTo(p0.x, p0.y);
      ctx.lineTo(p1.x, p1.y);
      ctx.lineTo(p2.x, p2.y);
      ctx.lineTo(p3.x, p3.y);
      ctx.closePath();
      ctx.fill();

      // Subtle floor tile bevel / grain lines
      ctx.strokeStyle = "rgba(0, 0, 0, 0.16)";
      ctx.lineWidth = 1;
      ctx.stroke();

      if (roomState.floor === "floor_oak_parquet") {
        ctx.fillStyle = "rgba(255, 235, 190, 0.08)";
        ctx.fillRect(Math.round(p0.x - 10), Math.round(p0.y + 16), 20, 2);
      } else if (roomState.floor === "floor_starlight_deck" && (gx + gy * 3 + tick) % 19 === 0) {
        ctx.fillStyle = "rgba(103, 232, 249, 0.65)";
        ctx.fillRect(Math.round(p0.x), Math.round(p0.y + 20), 2, 2);
      }
    }
  }

  // Thick 3D Diorama Slab Base Under Front Edges
  const slabH = 18;
  ctx.fillStyle = "#3f2618";
  ctx.beginPath();
  ctx.moveTo(leftCorner.x, leftCorner.y);
  ctx.lineTo(frontCorner.x, frontCorner.y);
  ctx.lineTo(frontCorner.x, frontCorner.y + slabH);
  ctx.lineTo(leftCorner.x, leftCorner.y + slabH);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = "#26160e";
  ctx.beginPath();
  ctx.moveTo(frontCorner.x, frontCorner.y);
  ctx.lineTo(rightCorner.x, rightCorner.y);
  ctx.lineTo(rightCorner.x, rightCorner.y + slabH);
  ctx.lineTo(frontCorner.x, frontCorner.y + slabH);
  ctx.closePath();
  ctx.fill();

  // Diagonal Animated Sunbeams / Moonlight Shafts onto Floor from Left Window
  ctx.save();
  ctx.globalAlpha = skyMode === "night" ? 0.09 : 0.14;
  ctx.fillStyle = skyMode === "sunset" ? "#fdba74" : skyMode === "night" ? "#93c5fd" : "#fef08a";
  ctx.beginPath();
  ctx.moveTo(wA.x, wA.y - 48);
  ctx.lineTo(wB.x, wB.y - 48);
  const f1 = isoToScreen(2.6, 3.8, ox, oy);
  const f2 = isoToScreen(2.2, 1.8, ox, oy);
  ctx.lineTo(f1.x, f1.y);
  ctx.lineTo(f2.x, f2.y);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // South / East Doorway Indicators along floor edge if adjacent rooms exist
  if (neighbors.south) {
    const sPt = isoToScreen(2.5, 4.95, ox, oy);
    _drawFloorDoorMat(ctx, sPt.x, sPt.y, "SOUTH ROOM");
  }
  if (neighbors.east) {
    const ePt = isoToScreen(4.95, 2.5, ox, oy);
    _drawFloorDoorMat(ctx, ePt.x, ePt.y, "EAST ROOM");
  }
}

function _drawIsoWindow(ctx, pA, pB, topOff, botOff, skyMode, trimCol, tick) {
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(pA.x, pA.y - topOff);
  ctx.lineTo(pB.x, pB.y - topOff);
  ctx.lineTo(pB.x, pB.y - botOff);
  ctx.lineTo(pA.x, pA.y - botOff);
  ctx.closePath();
  ctx.clip();

  const minY = Math.min(pA.y, pB.y) - topOff;
  const maxY = Math.max(pA.y, pB.y) - botOff;
  const sky = ctx.createLinearGradient(0, minY, 0, maxY);
  if (skyMode === "day") {
    sky.addColorStop(0, "#0284c7");
    sky.addColorStop(1, "#bae6fd");
  } else if (skyMode === "sunset") {
    sky.addColorStop(0, "#7c2d12");
    sky.addColorStop(0.55, "#ea580c");
    sky.addColorStop(1, "#fde047");
  } else {
    sky.addColorStop(0, "#090d24");
    sky.addColorStop(1, "#1e1b4b");
  }
  ctx.fillStyle = sky;
  ctx.fillRect(Math.min(pA.x, pB.x) - 4, minY, Math.abs(pB.x - pA.x) + 8, maxY - minY);

  // Hong Kong Lion Rock / Harbour Skyline Silhouette
  ctx.fillStyle = skyMode === "night" ? "#020617" : "rgba(15, 23, 42, 0.35)";
  const midX = (pA.x + pB.x) / 2;
  const baseY = (pA.y + pB.y) / 2 - botOff + 8;
  ctx.fillRect(midX - 38, baseY - 26, 12, 26);
  ctx.fillRect(midX - 18, baseY - 34, 14, 34);
  ctx.fillRect(midX + 4, baseY - 22, 16, 22);
  ctx.fillRect(midX + 24, baseY - 30, 12, 30);

  if (skyMode === "day") {
    const cx = midX - 28 + ((tick * 0.4) % 56);
    ctx.fillStyle = "rgba(255,255,255,0.8)";
    ctx.fillRect(Math.round(cx), minY + 14, 22, 6);
  } else if (skyMode === "night") {
    ctx.fillStyle = "#fde047";
    ctx.fillRect(Math.round(midX - 14), baseY - 26, 2, 2);
    ctx.fillRect(Math.round(midX - 34), baseY - 18, 2, 2);
    ctx.fillRect(Math.round(midX + 10), baseY - 14, 2, 2);
  }

  ctx.restore();

  // Window wooden frame & cross muntins
  ctx.strokeStyle = trimCol;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(pA.x, pA.y - topOff);
  ctx.lineTo(pB.x, pB.y - topOff);
  ctx.lineTo(pB.x, pB.y - botOff);
  ctx.lineTo(pA.x, pA.y - botOff);
  ctx.closePath();
  ctx.stroke();

  const mx = (pA.x + pB.x) / 2;
  const myTop = (pA.y + pB.y) / 2 - topOff;
  const myBot = (pA.y + pB.y) / 2 - botOff;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(mx, myTop);
  ctx.lineTo(mx, myBot);
  ctx.stroke();
}

function _drawIsoDoorway(ctx, pA, pB, height, trimCol) {
  ctx.fillStyle = "#1c1008";
  ctx.beginPath();
  ctx.moveTo(pA.x, pA.y - height);
  ctx.lineTo(pB.x, pB.y - height);
  ctx.lineTo(pB.x, pB.y);
  ctx.lineTo(pA.x, pA.y);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = "#090d1a";
  ctx.beginPath();
  ctx.moveTo(pA.x + (pB.x - pA.x) * 0.12, pA.y - height + 8);
  ctx.lineTo(pB.x - (pB.x - pA.x) * 0.12, pB.y - height + 8);
  ctx.lineTo(pB.x - (pB.x - pA.x) * 0.12, pB.y);
  ctx.lineTo(pA.x + (pB.x - pA.x) * 0.12, pA.y);
  ctx.closePath();
  ctx.fill();

  ctx.strokeStyle = trimCol;
  ctx.lineWidth = 2;
  ctx.stroke();
}

function _drawFloorDoorMat(ctx, x, y, label) {
  ctx.fillStyle = "rgba(56, 189, 248, 0.25)";
  ctx.beginPath();
  ctx.ellipse(x, y, 22, 11, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "#38bdf8";
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.font = "bold 8px Nunito, sans-serif";
  ctx.fillStyle = "#bae6fd";
  ctx.textAlign = "center";
  ctx.fillText(label, x, y + 3);
}

// =========================================================================
// 2.5D DIRECTIONAL PIXEL FURNITURE SPRITES (rot: 0, 1, 2, 3) + ANIMATIONS
// =========================================================================
export function drawPohHotspotPedestal(ctx, sx, sy, label, isSelected, hasItem) {
  ctx.save();
  ctx.fillStyle = isSelected ? "rgba(250, 204, 21, 0.35)" : "rgba(56, 189, 248, 0.2)";
  ctx.strokeStyle = isSelected ? "#fde047" : "#38bdf8";
  ctx.lineWidth = isSelected ? 2.5 : 1.5;
  ctx.beginPath();
  ctx.moveTo(sx, sy - 16);
  ctx.lineTo(sx + 30, sy);
  ctx.lineTo(sx, sy + 16);
  ctx.lineTo(sx - 30, sy);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  if (!hasItem) {
    ctx.fillStyle = isSelected ? "#fef08a" : "#bae6fd";
    ctx.fillRect(Math.round(sx - 6), Math.round(sy - 1), 12, 2);
    ctx.fillRect(Math.round(sx - 1), Math.round(sy - 6), 2, 12);
  }
  ctx.font = "bold 9px Nunito, sans-serif";
  ctx.textAlign = "center";
  ctx.fillStyle = "#090d1e";
  ctx.fillText(label, sx + 1, sy + 24);
  ctx.fillStyle = isSelected ? "#fde047" : "#e2e8f0";
  ctx.fillText(label, sx, sy + 23);
  ctx.restore();
}

export function drawPohItem(ctx, itemId, sx, sy, rot = 0, tick = 0, isInteracting = false, name = "") {
  const x = Math.round(sx);
  const y = Math.round(sy);
  const flip = rot === 1 || rot === 2 ? -1 : 1; // 4-way orientation flip & angle variation
  const rear = rot === 2 || rot === 3;

  // Soft directional isometric contact shadow
  ctx.save();
  ctx.fillStyle = "rgba(4, 8, 22, 0.45)";
  ctx.beginPath();
  ctx.ellipse(x + 4, y + 3, 28, 13, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  if (itemId === "furn_piano") {
    _drawIsoGrandPiano(ctx, x, y, flip, rear, tick, isInteracting);
    return;
  }
  if (itemId === "furn_jellyfish_tank" || itemId === "furn_aquarium") {
    _drawIsoJellyfishTube(ctx, x, y, flip, tick);
    return;
  }
  if (itemId === "furn_koi_bridge") {
    _drawIsoKoiPondBridge(ctx, x, y, flip, tick);
    return;
  }
  if (itemId === "furn_hologram_table") {
    _drawIsoHoloprojector(ctx, x, y, flip, tick);
    return;
  }
  if (itemId === "furn_rug") {
    _drawIsoVelvetRug(ctx, x, y, flip);
    return;
  }
  const ghSpecies = parseGreenhousePlantToken(itemId);
  if (ghSpecies) {
    _drawIsoGreenhousePlant(ctx, x, y, flip, ghSpecies, tick);
    return;
  }
  const smTheme = parseSnowmanTrophyToken(itemId);
  if (smTheme) {
    _drawIsoSnowmanTrophy(ctx, x, y, flip, smTheme, tick);
    return;
  }

  // All other Furniture, Vehicles, UFOs & Pets: crisp 32-bit sprite mounted with 4-way orientation & pedestal
  const img = getSpriteImg(itemId);
  if (img && img.complete && img.naturalWidth > 0) {
    ctx.save();
    ctx.translate(x, y);
    // Lively hover/hop bounce for UFOs, Kirby, Mythical Pets & all Safari Pokemon
    const safariPoke = parseEquippedPokemonId(itemId);
    const isPoke = Boolean(safariPoke) || ShopSprites.isPokemon(itemId);
    const isHover = isPoke || itemId.includes("saucer") || itemId.includes("ufo") || itemId.includes("kirby") || itemId.includes("phoenix") || itemId.includes("leviathan");
    const bob = isPoke
      ? -Math.abs(Math.round(Math.sin(tick * 0.32) * 5))
      : isHover
        ? Math.round(Math.sin(tick * 0.25) * 4) - 6
        : 0;
    const scaleX = flip;
    const isHeroBig =
      itemId.includes("mothership") ||
      itemId.includes("yacht") ||
      itemId.includes("kirby") ||
      itemId.includes("mecha") ||
      itemId.includes("shinkansen") ||
      itemId.includes("ferry") ||
      itemId.includes("galleon");
    const maxBox = safariPoke ? 68 : isHeroBig ? 104 : 84;
    const nw = img.naturalWidth || maxBox;
    const nh = img.naturalHeight || maxBox;
    const aspectScale = maxBox / Math.max(nw, nh);
    const drawW = Math.max(24, Math.round(nw * aspectScale));
    const drawH = Math.max(24, Math.round(nh * aspectScale));

    if (rear) {
      // Back-angle rim tint so all 4 rotations feel visually distinct
      ctx.filter = "brightness(0.92)";
    }
    ctx.scale(scaleX, 1);
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(img, -drawW / 2, -drawH + 10 + bob, drawW, drawH);
    ctx.restore();

    if (safariPoke?.isShiny) {
      const spX = Math.round(x + Math.sin(tick * 0.22) * 16);
      const spY = Math.round(y - drawH * 0.72 + Math.cos(tick * 0.25) * 6);
      ctx.save();
      ctx.fillStyle = "#fde047";
      ctx.fillRect(spX - 4, spY, 9, 2);
      ctx.fillRect(spX, spY - 4, 2, 9);
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(spX - 1, spY - 1, 3, 3);
      ctx.restore();
    }

    // Animated UFO tractor beam / pet sparkle
    if (itemId.includes("saucer") || itemId.includes("ufo")) {
      ctx.save();
      ctx.globalAlpha = 0.22 + Math.sin(tick * 0.3) * 0.08;
      ctx.fillStyle = "#fde047";
      ctx.beginPath();
      ctx.moveTo(x - 10, y - 22);
      ctx.lineTo(x + 10, y - 22);
      ctx.lineTo(x + 22, y + 6);
      ctx.lineTo(x - 22, y + 6);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
    return;
  }

  // Fallback pixel crate while image loads
  ctx.fillStyle = "#b45309";
  ctx.fillRect(x - 16, y - 26, 32, 26);
  ctx.strokeStyle = "#fde047";
  ctx.strokeRect(x - 16, y - 26, 32, 26);
}

function _drawIsoGrandPiano(ctx, x, y, flip, rear, tick, isInteracting) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(flip, 1);

  // 3 golden tapered legs
  ctx.fillStyle = "#d97706";
  ctx.fillRect(-24, -12, 4, 16);
  ctx.fillRect(20, -14, 4, 16);
  ctx.fillRect(0, -2, 4, 15);

  // Glossy Ebony Curved Grand Piano Body
  ctx.fillStyle = "#090d16";
  ctx.beginPath();
  ctx.moveTo(-28, -16);
  ctx.lineTo(-6, -34);
  ctx.lineTo(26, -24);
  ctx.lineTo(28, -10);
  ctx.lineTo(2, 2);
  ctx.lineTo(-28, -10);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = "#fbbf24";
  ctx.lineWidth = 1.5;
  ctx.stroke();

  // Open Grand Lid & Gold Prop Stick
  const lidLift = isInteracting ? Math.sin(tick * 0.5) * 1.5 : 0;
  ctx.fillStyle = "#1e293b";
  ctx.beginPath();
  ctx.moveTo(-24, -22);
  ctx.lineTo(-2, -52 + lidLift);
  ctx.lineTo(26, -36 + lidLift);
  ctx.lineTo(24, -24);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = "#f59e0b";
  ctx.stroke();
  // Gold prop stick
  ctx.fillStyle = "#fde047";
  ctx.fillRect(14, -36 + lidLift, 2, 16);

  // Exposed Ivory & Ebony Keyboard (shown on front orientations)
  if (!rear) {
    ctx.fillStyle = "#f8fafc";
    ctx.beginPath();
    ctx.moveTo(-22, -12);
    ctx.lineTo(2, -1);
    ctx.lineTo(6, -5);
    ctx.lineTo(-18, -16);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "#0f172a";
    for (let k = -16; k <= -2; k += 4) {
      ctx.fillRect(k, -14 + Math.round((k + 16) * 0.45), 2, 2);
    }
    // Sheet music stand
    ctx.fillStyle = "#fef3c7";
    ctx.fillRect(-10, -25, 12, 8);
  }

  // Tufted Piano Bench
  ctx.fillStyle = "#78350f";
  ctx.fillRect(-18, 2, 16, 8);
  ctx.fillStyle = "#991b1b";
  ctx.fillRect(-18, 0, 16, 4);

  ctx.restore();
}

function _drawIsoJellyfishTube(ctx, x, y, flip, tick) {
  ctx.save();
  ctx.translate(x, y);

  // Ambient cyan/magenta floor glow
  ctx.fillStyle = "rgba(34, 211, 238, 0.26)";
  ctx.beginPath();
  ctx.ellipse(0, 2, 26, 12, 0, 0, Math.PI * 2);
  ctx.fill();

  // Brass octagonal base & top cap
  ctx.fillStyle = "#1e293b";
  ctx.fillRect(-16, -8, 32, 12);
  ctx.fillStyle = "#eab308";
  ctx.fillRect(-16, -10, 32, 3);

  // Glowing translucent water column
  const wg = ctx.createLinearGradient(-14, -76, 14, -8);
  wg.addColorStop(0, "#0e7490");
  wg.addColorStop(0.5, "#1d4ed8");
  wg.addColorStop(1, "#581c87");
  ctx.fillStyle = wg;
  ctx.fillRect(-14, -78, 28, 68);

  // Glass rim highlights
  ctx.fillStyle = "rgba(186, 230, 253, 0.42)";
  ctx.fillRect(-12, -76, 4, 64);
  ctx.fillRect(8, -76, 2, 64);

  // 2 Animated bobbing pixel Moon Jellyfish
  const jb1 = Math.round(Math.sin(tick * 0.2) * 5);
  const jb2 = Math.round(Math.cos(tick * 0.24) * 5);
  // Pink jellyfish
  ctx.fillStyle = "#f472b6";
  ctx.beginPath();
  ctx.arc(-4 * flip, -54 + jb1, 6, Math.PI, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#fbcfe8";
  ctx.fillRect(-7 * flip, -54 + jb1, 2, 8);
  ctx.fillRect(-3 * flip, -54 + jb1, 2, 9);
  // Cyan jellyfish
  ctx.fillStyle = "#22d3ee";
  ctx.beginPath();
  ctx.arc(5 * flip, -34 + jb2, 5, Math.PI, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#cffafe";
  ctx.fillRect(3 * flip, -34 + jb2, 2, 7);
  ctx.fillRect(6 * flip, -34 + jb2, 2, 6);

  // Rising air bubbles
  ctx.fillStyle = "#ffffff";
  for (let b = 0; b < 4; b += 1) {
    const by = -14 - ((tick * 2 + b * 16) % 58);
    const bx = ((b * 7 - 9) % 18) * flip;
    ctx.fillRect(Math.round(bx), Math.round(by), 2, 2);
  }

  // Top cap
  ctx.fillStyle = "#1e293b";
  ctx.fillRect(-16, -84, 32, 8);
  ctx.fillStyle = "#22d3ee";
  ctx.fillRect(-14, -79, 28, 2);

  ctx.restore();
}

function _drawIsoKoiPondBridge(ctx, x, y, flip, tick) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(flip, 1);

  // Stone Basin Rim
  ctx.fillStyle = "#64748b";
  ctx.beginPath();
  ctx.ellipse(0, 0, 44, 22, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#0ea5e9";
  ctx.beginPath();
  ctx.ellipse(0, -1, 38, 18, 0, 0, Math.PI * 2);
  ctx.fill();

  // Rippling water highlights
  const rip = Math.round(Math.sin(tick * 0.25) * 4);
  ctx.strokeStyle = "rgba(186, 230, 253, 0.55)";
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.ellipse(-10 + rip, 4, 9, 4, 0, 0, Math.PI * 2);
  ctx.stroke();

  // Swimming Koi Fish (Orange & White)
  const kx = Math.round(Math.sin(tick * 0.14) * 16);
  const ky = Math.round(Math.cos(tick * 0.14) * 7);
  ctx.fillStyle = "#f97316";
  ctx.fillRect(kx - 4, ky + 4, 8, 4);
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(kx - 1, ky + 4, 3, 4);

  // Arched Crimson Cedar Footbridge
  ctx.fillStyle = "#b91c1c";
  ctx.beginPath();
  ctx.moveTo(-26, 2);
  ctx.quadraticCurveTo(0, -24, 26, -8);
  ctx.lineTo(26, -2);
  ctx.quadraticCurveTo(0, -16, -26, 8);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = "#fde047";
  ctx.fillRect(-24, -4, 3, 9);
  ctx.fillRect(0, -18, 3, 9);
  ctx.fillRect(22, -13, 3, 9);

  // Glowing Japanese Stone Lantern beside pond
  ctx.fillStyle = "#94a3b8";
  ctx.fillRect(-38, -22, 8, 18);
  ctx.fillStyle = "#fde047";
  ctx.fillRect(-36, -19, 4, 5);
  ctx.fillStyle = "#64748b";
  ctx.beginPath();
  ctx.moveTo(-42, -22); ctx.lineTo(-34, -30); ctx.lineTo(-26, -22);
  ctx.fill();

  ctx.restore();
}

function _drawIsoHoloprojector(ctx, x, y, flip, tick) {
  ctx.save();
  ctx.translate(x, y);

  // Titanium octagonal base
  ctx.fillStyle = "#334155";
  ctx.beginPath();
  ctx.ellipse(0, 0, 26, 13, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#0f172a";
  ctx.beginPath();
  ctx.ellipse(0, -5, 22, 11, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#22d3ee";
  ctx.beginPath();
  ctx.ellipse(0, -6, 14, 7, 0, 0, Math.PI * 2);
  ctx.fill();

  // Holographic upward light cone
  ctx.fillStyle = "rgba(34, 211, 238, 0.18)";
  ctx.beginPath();
  ctx.moveTo(-12, -8);
  ctx.lineTo(12, -8);
  ctx.lineTo(28, -56);
  ctx.lineTo(-28, -56);
  ctx.closePath();
  ctx.fill();

  // Rotating 3D Wireframe Planet / Ring Hologram
  const cy = -44 + Math.round(Math.sin(tick * 0.22) * 3);
  ctx.strokeStyle = "#67e8f9";
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.arc(0, cy, 13, 0, Math.PI * 2);
  ctx.stroke();

  // Spinning meridian ellipse
  const rx = Math.max(2, Math.abs(Math.cos(tick * 0.15)) * 13);
  ctx.beginPath();
  ctx.ellipse(0, cy, rx, 13, 0, 0, Math.PI * 2);
  ctx.stroke();

  // Orbiting tilted golden holo-ring
  ctx.strokeStyle = "#fde047";
  ctx.beginPath();
  ctx.ellipse(0, cy, 22, 6, 0.25 * flip, 0, Math.PI * 2);
  ctx.stroke();

  // Scanlines
  ctx.fillStyle = "rgba(255, 255, 255, 0.35)";
  const scanY = -62 + ((tick * 2) % 44);
  ctx.fillRect(-18, scanY, 36, 1);

  ctx.restore();
}

function _drawIsoVelvetRug(ctx, x, y, flip) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(flip, 1);
  ctx.fillStyle = "#991b1b";
  ctx.beginPath();
  ctx.moveTo(0, -24);
  ctx.lineTo(48, 0);
  ctx.lineTo(0, 24);
  ctx.lineTo(-48, 0);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = "#fbbf24";
  ctx.lineWidth = 2.5;
  ctx.stroke();
  ctx.fillStyle = "#b91c1c";
  ctx.beginPath();
  ctx.moveTo(0, -14);
  ctx.lineTo(28, 0);
  ctx.lineTo(0, 14);
  ctx.lineTo(-28, 0);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}
