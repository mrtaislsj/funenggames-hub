// Shared 32-Bit Mega Shop Sprite Registry & Live Animation Engine (window.ShopSprites)
// Preserves authentic animated Pokémon GIFs & existing real-life car cutouts while
// rendering all other Mega Shop items natively on 96x96 HTML5 Canvas offscreen pixel buffers.
import { PixelSurface, SPRITE_SIZE } from "./sprites/sprites-core.js";
import { CREATURE_RENDERERS } from "./sprites/sprites-creatures.js";
import { TECH_PLUSH_RENDERERS } from "./sprites/sprites-tech-plush.js";
import { VEHICLE_RENDERERS } from "./sprites/sprites-vehicles.js";
import { TROPHY_RENDERERS } from "./sprites/sprites-trophies.js?v=2";
import { RASTER_ITEMS } from "./hub/item-manifest.js";

// Existing real-life car PNGs preserved per user preference
export const PRESERVED_CAR_IDS = new Set([
  "peugeot_206",
  "peugeot_308",
  "hk_minibus",
  "mini_cooper",
  "tesla_model_3",
  "tesla_model_y",
  "bmw_m3",
  "bmw_i8",
  "cybertruck",
  "lotus_elise",
  "lotus_evija",
  "aston_vantage",
  "aston_valkyrie",
  "rr_ghost",
  "rr_phantom",
  "bugatti_veyron",
  "bugatti_chiron",
  "pagani_huayra",
  "pagani_zonda_r",
  "delorean_dmc",
  "koenigsegg_jesko",
  "porsche_mission_x"
]);

const SWIM_IDS = new Set([
  "bag_goldfish", "clownfish", "rainbow_guppy", "pufferfish", "electric_eel",
  "seahorse_squad", "hammerhead", "manta_ray", "great_white", "oarfish",
  "coelacanth", "megalodon", "axolotl_pink", "crystal_axolotl_king"
]);

const HOVER_IDS = new Set([
  "mini_ufo_drone", "flying_saucer", "alien_mothership", "hoverboard_neo",
  "orbital_yacht", "golden_galleon", "pegasus_chariot", "drone_camera_4k",
  "golden_toilet", "planet_mars", "cosmic_kirby", "celestial_leviathan",
  "phoenix_solar", "jade_dragon", "philosopher_gem", "chronos_orrery"
]);

const TECH_IDS = new Set([
  "nokia_3310", "tamagotchi", "airpods", "switch_lite", "ipad_mini", "ipad_air",
  "iphone_16", "iphone_16_pro_max", "ipad_pro_13", "macbook_air", "macbook_pro_m4",
  "vision_pro", "polaroid_cam", "mechanical_keeb", "steam_deck_oled",
  "smart_glasses_ar", "cyber_watch_ultra", "iphone_duo_gold", "quantum_pc_rig"
]);

const ALL_RENDERERS = {
  ...CREATURE_RENDERERS,
  ...TECH_PLUSH_RENDERERS,
  ...VEHICLE_RENDERERS,
  ...TROPHY_RENDERERS
};

const _canvasCache = new Map();
const _dataUrlCache = new Map();
const _carImgCache = new Map();

export function isPokemon(itemId) {
  return RASTER_ITEMS[itemId]?.kind === "sprite-anim";
}

export function isPreservedCar(itemId) {
  return PRESERVED_CAR_IDS.has(itemId) && Boolean(RASTER_ITEMS[itemId]?.src);
}

export function hasNativeSprite(itemId) {
  return Boolean(ALL_RENDERERS[itemId]);
}

export function shouldUseCanvasSprite(itemId) {
  if (!itemId || String(itemId).startsWith("furn_")) return false;
  if (isPokemon(itemId) || isPreservedCar(itemId)) return false;
  return Boolean(ALL_RENDERERS[itemId]);
}

function getCarImage(itemId, onLoad) {
  if (_carImgCache.has(itemId)) {
    const img = _carImgCache.get(itemId);
    if (img.complete && img.naturalWidth > 0 && onLoad) onLoad(img);
    return img;
  }
  const src = RASTER_ITEMS[itemId]?.src;
  if (!src || typeof Image === "undefined") return null;
  const img = new Image();
  img.decoding = "async";
  if (onLoad) img.onload = () => onLoad(img);
  img.src = src;
  _carImgCache.set(itemId, img);
  return img;
}

export function getCachedCanvas(itemId) {
  if (_canvasCache.has(itemId)) return _canvasCache.get(itemId);
  const fn = ALL_RENDERERS[itemId];
  if (!fn || typeof document === "undefined") return null;
  const surface = new PixelSurface(SPRITE_SIZE, SPRITE_SIZE);
  fn(surface);
  const canvas = surface.toCanvas();
  _canvasCache.set(itemId, canvas);
  return canvas;
}

export function getDataUrl(itemId) {
  if (!itemId) return null;
  if (isPokemon(itemId) || isPreservedCar(itemId)) {
    return RASTER_ITEMS[itemId]?.src || null;
  }
  if (_dataUrlCache.has(itemId)) return _dataUrlCache.get(itemId);
  const c = getCachedCanvas(itemId);
  if (!c || typeof c.toDataURL !== "function") return RASTER_ITEMS[itemId]?.src || null;
  const url = c.toDataURL("image/png");
  _dataUrlCache.set(itemId, url);
  return url;
}

function drawSparkleOverlay(ctx, x, y, size, color, alpha) {
  ctx.save();
  ctx.globalAlpha = Math.max(0, Math.min(1, alpha));
  ctx.fillStyle = color;
  ctx.fillRect(Math.round(x - size), Math.round(y), Math.round(size * 2 + 1), 1);
  ctx.fillRect(Math.round(x), Math.round(y - size), 1, Math.round(size * 2 + 1));
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(Math.round(x), Math.round(y), 1, 1);
  ctx.restore();
}

export function renderToCanvas(itemId, canvas, animated = false, opts = {}) {
  if (!canvas) return { stop() {} };
  const ctx = canvas.getContext("2d");
  if (!ctx) return { stop() {} };
  const tier = Number(opts.tier || 1);
  const w = canvas.width || SPRITE_SIZE;
  const h = canvas.height || SPRITE_SIZE;

  const isCar = isPreservedCar(itemId);
  const baseCanvas = isCar ? null : getCachedCanvas(itemId);
  let carImg = isCar ? getCarImage(itemId, () => { if (!animated) drawFrame(0); }) : null;

  function drawFrame(tSec) {
    ctx.clearRect(0, 0, w, h);
    ctx.imageSmoothingEnabled = false;

    // Optional dark showroom pedestal glow when animated in inspection stage
    if (animated) {
      const grad = ctx.createRadialGradient(w * 0.5, h * 0.62, 6, w * 0.5, h * 0.58, w * 0.46);
      const aura =
        tier >= 7 ? "rgba(0, 240, 255, 0.24)"
          : tier === 6 ? "rgba(251, 191, 36, 0.22)"
            : tier === 5 ? "rgba(255, 42, 133, 0.20)"
              : "rgba(56, 189, 248, 0.16)";
      grad.addColorStop(0, aura);
      grad.addColorStop(1, "rgba(0, 0, 0, 0)");
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);
    }

    let dx = 0;
    let dy = 0;
    let sx = 1;
    let sy = 1;

    if (animated) {
      if (HOVER_IDS.has(itemId)) {
        dy = Math.sin(tSec * 2.8) * (h * 0.045);
      } else if (SWIM_IDS.has(itemId)) {
        dx = Math.sin(tSec * 2.1) * (w * 0.035);
        dy = Math.cos(tSec * 3.0) * (h * 0.025);
      } else if (isCar) {
        dy = Math.sin(tSec * 14) * 0.7;
      } else if (TECH_IDS.has(itemId)) {
        dy = Math.sin(tSec * 2.2) * (h * 0.018);
      } else {
        // Gentle breathing squash & stretch for creatures/plushies/trophies
        const breath = Math.sin(tSec * 3.0) * 0.022;
        sx = 1 + breath;
        sy = 1 - breath;
      }
    }

    const pad = animated ? w * 0.08 : 0;
    const drawW = (w - pad * 2) * sx;
    const drawH = (h - pad * 2) * sy;
    const drawX = (w - drawW) / 2 + dx;
    const drawY = (h - drawH) / 2 + dy;

    if (isCar && carImg && carImg.complete && carImg.naturalWidth > 0) {
      const ar = carImg.naturalWidth / carImg.naturalHeight;
      let cw = drawW;
      let ch = drawH;
      if (ar > 1) ch = cw / ar;
      else cw = ch * ar;
      ctx.drawImage(carImg, (w - cw) / 2 + dx, (h - ch) / 2 + dy, cw, ch);
    } else if (baseCanvas) {
      ctx.drawImage(baseCanvas, drawX, drawY, drawW, drawH);
    } else {
      const fallback = getCachedCanvas(itemId);
      if (fallback) ctx.drawImage(fallback, drawX, drawY, drawW, drawH);
    }

    if (!animated) return;

    // Live contextual particles (bubbles for swimmers, headlights for cars, sparkles for Tier 4+)
    if (SWIM_IDS.has(itemId)) {
      for (let i = 0; i < 5; i++) {
        const phase = (tSec * 0.7 + i * 0.21) % 1;
        const bx = w * (0.2 + ((i * 19) % 60) / 100) + Math.sin(tSec * 3 + i) * 4;
        const by = h * (0.85 - phase * 0.72);
        ctx.fillStyle = "rgba(174, 228, 255, 0.72)";
        ctx.fillRect(Math.round(bx), Math.round(by), 3, 3);
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(Math.round(bx), Math.round(by), 1, 1);
      }
    } else if (isCar) {
      const glint = 0.45 + 0.55 * Math.abs(Math.sin(tSec * 3.5));
      drawSparkleOverlay(ctx, w * 0.24, h * 0.56, 5, "#aee4ff", glint);
      drawSparkleOverlay(ctx, w * 0.76, h * 0.52, 4, "#fff09a", 1 - glint * 0.5);
    } else if (TECH_IDS.has(itemId)) {
      const sweep = ((tSec * 0.8) % 1.4) - 0.2;
      drawSparkleOverlay(ctx, w * (0.3 + sweep * 0.4), h * (0.35 + sweep * 0.2), 4, "#7eeaff", 0.85);
    }

    if (tier >= 4 || HOVER_IDS.has(itemId)) {
      const count = tier >= 6 ? 8 : 5;
      const col = tier >= 7 ? "#7eeaff" : tier === 6 ? "#ffd858" : "#ff8fc7";
      for (let i = 0; i < count; i++) {
        const ang = tSec * 1.1 + (i / count) * Math.PI * 2;
        const rx = w * 0.36;
        const ry = h * 0.32;
        const px = w * 0.5 + Math.cos(ang) * rx;
        const py = h * 0.48 + Math.sin(ang) * ry;
        const pulse = 0.35 + 0.65 * Math.abs(Math.sin(tSec * 3.2 + i * 1.3));
        drawSparkleOverlay(ctx, px, py, tier >= 6 ? 4 : 3, col, pulse);
      }
    }
  }

  drawFrame(0);
  if (!animated || typeof requestAnimationFrame !== "function") {
    return { stop() {} };
  }

  let rafId = 0;
  let stopped = false;
  const start = typeof performance !== "undefined" ? performance.now() : Date.now();
  const loop = (now) => {
    if (stopped) return;
    drawFrame(((now || Date.now()) - start) / 1000);
    rafId = requestAnimationFrame(loop);
  };
  rafId = requestAnimationFrame(loop);
  return {
    stop() {
      stopped = true;
      if (rafId && typeof cancelAnimationFrame === "function") cancelAnimationFrame(rafId);
    }
  };
}

export const ShopSprites = {
  SPRITE_SIZE,
  PRESERVED_CAR_IDS,
  ALL_IDS: Object.keys(ALL_RENDERERS),
  isPokemon,
  isPreservedCar,
  hasNativeSprite,
  shouldUseCanvasSprite,
  getCachedCanvas,
  getDataUrl,
  renderToCanvas
};

if (typeof window !== "undefined") {
  window.ShopSprites = ShopSprites;
}

export default ShopSprites;
