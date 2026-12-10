// Shared 32-Bit AAA Realistic Mega Shop Sprite Engine (window.ShopSprites)
// ------------------------------------------------------------------------
// - Preserves authentic animated Pokémon GIFs & existing real-life car cutouts.
// - For all other Mega Shop items, loads the realistic transparent PNG from
//   RASTER_ITEMS and runs a crisp 32-bit AAA Pixel-Art Quantizer (72×72 grid,
//   unsharp micro-detail pop, 4×4 Bayer ordered dither, 5-bit arcade color
//   depth, clean alpha snap, and 1px dark-ink silhouette outline) so every item
//   is both photorealistically detailed AND authentically 16-bit/32-bit AAA-grade.

import { PixelSurface, SPRITE_SIZE } from "./sprites/sprites-core.js";
import { CREATURE_RENDERERS } from "./sprites/sprites-creatures.js";
import { TECH_PLUSH_RENDERERS } from "./sprites/sprites-tech-plush.js";
import { VEHICLE_RENDERERS } from "./sprites/sprites-vehicles.js";
import { TROPHY_RENDERERS } from "./sprites/sprites-trophies.js?v=2";
import { RASTER_ITEMS } from "./hub/item-manifest.js";

// Existing real-life car PNGs preserved untouched per user preference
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

const PIXEL_GRID = 72; // Crisp AAA 32-bit pixel grid (high realism + authentic pixel art)
const BAYER_4X4 = [
  [0, 8, 2, 10],
  [12, 4, 14, 6],
  [3, 11, 1, 9],
  [15, 7, 13, 5]
];

const _fallbackCanvasCache = new Map();
const _quantizedCanvasCache = new Map();
const _quantizedUrlCache = new Map();
const _imgPromiseCache = new Map();
const _rawImgCache = new Map();

export const BESPOKE_PIXEL_IDS = new Set([
  "siumai",
  "bag_goldfish",
  "cardboard_fort",
  "rusty_trolley",
  "whoopee_cushion",
  "plastic_tricycle",
  "nokia_3310",
  "tamagotchi",
  "banana_kart",
  "electric_eel",
  "capybara",
  "iphone_16_pro_max",
  "planet_mars"
]);

export function isBespokePixelArt(itemId) {
  return BESPOKE_PIXEL_IDS.has(itemId) && Boolean(RASTER_ITEMS[itemId]?.src);
}

export function isPokemon(itemId) {
  return RASTER_ITEMS[itemId]?.kind === "sprite-anim";
}

export function isPreservedCar(itemId) {
  return PRESERVED_CAR_IDS.has(itemId) && Boolean(RASTER_ITEMS[itemId]?.src);
}

export function hasNativeSprite(itemId) {
  return Boolean(RASTER_ITEMS[itemId]?.src || ALL_RENDERERS[itemId]);
}

export function shouldUseCanvasSprite(itemId) {
  if (!itemId || String(itemId).startsWith("furn_")) return false;
  if (isPokemon(itemId) || isPreservedCar(itemId) || isBespokePixelArt(itemId)) return false;
  return Boolean(RASTER_ITEMS[itemId]?.src || ALL_RENDERERS[itemId]);
}

function clampByte(v) {
  return v < 0 ? 0 : v > 255 ? 255 : v | 0;
}

/**
 * Converts a realistic transparent PNG into a crisp AAA 32-bit pixel-art sprite:
 * - High-quality aspect-fit downscale to 72×72 pixel grid
 * - Unsharp detail pop + subtle arcade saturation boost
 * - 4×4 Bayer ordered micro-dither + 32-bit 5-bit/channel quantization
 * - Crisp alpha threshold + 1px dark-tinted arcade outline
 */
function quantizeImageTo32BitCanvas(img) {
  const G = PIXEL_GRID;
  const work = document.createElement("canvas");
  work.width = G;
  work.height = G;
  const wctx = work.getContext("2d", { willReadFrequently: true });
  if (!wctx) return null;

  const natW = img.naturalWidth || img.width || G;
  const natH = img.naturalHeight || img.height || G;
  const pad = 2; // Leave room for crisp 1px outer ink outline
  const maxBox = G - pad * 2;
  const ar = natW / natH;
  let dw = maxBox;
  let dh = maxBox;
  if (ar > 1) dh = Math.max(1, Math.round(maxBox / ar));
  else dw = Math.max(1, Math.round(maxBox * ar));
  const dx = Math.floor((G - dw) / 2);
  const dy = Math.floor((G - dh) / 2);

  wctx.imageSmoothingEnabled = true;
  wctx.imageSmoothingQuality = "high";
  wctx.drawImage(img, dx, dy, dw, dh);

  const imgData = wctx.getImageData(0, 0, G, G);
  const src = imgData.data;
  const out = new Uint8ClampedArray(src.length);

  // 1. Unsharp micro-contrast + arcade vibrancy + Bayer 32-bit quantization
  for (let y = 0; y < G; y += 1) {
    for (let x = 0; x < G; x += 1) {
      const idx = (y * G + x) * 4;
      const a = src[idx + 3];
      if (a < 88) {
        out[idx + 3] = 0;
        continue;
      }

      // 4-neighbor average for crisp unsharp detail pop
      let nR = 0, nG = 0, nB = 0, nCount = 0;
      const neighbors = [
        [x - 1, y], [x + 1, y], [x, y - 1], [x, y + 1]
      ];
      for (const [nx, ny] of neighbors) {
        if (nx >= 0 && nx < G && ny >= 0 && ny < G) {
          const nIdx = (ny * G + nx) * 4;
          if (src[nIdx + 3] >= 88) {
            nR += src[nIdx];
            nG += src[nIdx + 1];
            nB += src[nIdx + 2];
            nCount += 1;
          }
        }
      }

      let r = src[idx];
      let g = src[idx + 1];
      let b = src[idx + 2];

      if (nCount > 0) {
        const sharp = 0.28;
        r = r + (r - nR / nCount) * sharp;
        g = g + (g - nG / nCount) * sharp;
        b = b + (b - nB / nCount) * sharp;
      }

      // Gentle 32-bit arcade vibrancy boost
      const luma = 0.299 * r + 0.587 * g + 0.114 * b;
      const sat = 1.12;
      r = luma + (r - luma) * sat;
      g = luma + (g - luma) * sat;
      b = luma + (b - luma) * sat;

      // 4×4 Bayer micro-dither + crisp 32-bit color stepping (step = 10 -> ~26 levels/channel)
      const bayer = (BAYER_4X4[y & 3][x & 3] / 16 - 0.5) * 9.5;
      const step = 10;
      out[idx] = clampByte(Math.round((r + bayer) / step) * step);
      out[idx + 1] = clampByte(Math.round((g + bayer) / step) * step);
      out[idx + 2] = clampByte(Math.round((b + bayer) / step) * step);
      out[idx + 3] = 255;
    }
  }

  // 2. Crisp 1px dark-tinted pixel-art silhouette outline on transparent neighbors
  const finalData = new Uint8ClampedArray(out);
  for (let y = 0; y < G; y += 1) {
    for (let x = 0; x < G; x += 1) {
      const idx = (y * G + x) * 4;
      if (out[idx + 3] > 0) continue;

      let touchR = 0, touchG = 0, touchB = 0, touches = 0;
      const dirs = [[-1, 0], [1, 0], [0, -1], [0, 1]];
      for (const [ox, oy] of dirs) {
        const nx = x + ox;
        const ny = y + oy;
        if (nx >= 0 && nx < G && ny >= 0 && ny < G) {
          const nIdx = (ny * G + nx) * 4;
          if (out[nIdx + 3] === 255) {
            touchR += out[nIdx];
            touchG += out[nIdx + 1];
            touchB += out[nIdx + 2];
            touches += 1;
          }
        }
      }
      if (touches > 0) {
        // Dark-tinted hue-matched outline (authentic AAA 32-bit sprite ink!)
        finalData[idx] = clampByte((touchR / touches) * 0.22);
        finalData[idx + 1] = clampByte((touchG / touches) * 0.22);
        finalData[idx + 2] = clampByte((touchB / touches) * 0.28 + 10);
        finalData[idx + 3] = 228;
      }
    }
  }

  imgData.data.set(finalData);
  wctx.putImageData(imgData, 0, 0);
  return work;
}

function loadRawImage(itemId) {
  if (_rawImgCache.has(itemId)) return _rawImgCache.get(itemId);
  const src = RASTER_ITEMS[itemId]?.src;
  if (!src || typeof Image === "undefined") return null;
  const img = new Image();
  img.decoding = "async";
  img.src = src;
  _rawImgCache.set(itemId, img);
  return img;
}

export function getQuantizedCanvasAsync(itemId) {
  if (_quantizedCanvasCache.has(itemId)) {
    return Promise.resolve(_quantizedCanvasCache.get(itemId));
  }
  if (_imgPromiseCache.has(itemId)) {
    return _imgPromiseCache.get(itemId);
  }
  const src = RASTER_ITEMS[itemId]?.src;
  if (!src || typeof Image === "undefined" || typeof document === "undefined") {
    return Promise.resolve(getFallbackCanvas(itemId));
  }

  const p = new Promise((resolve) => {
    const img = loadRawImage(itemId);
    const finish = () => {
      try {
        const q = quantizeImageTo32BitCanvas(img);
        if (q) {
          _quantizedCanvasCache.set(itemId, q);
          try {
            _quantizedUrlCache.set(itemId, q.toDataURL("image/png"));
          } catch {
            // ignore
          }
          resolve(q);
          return;
        }
      } catch {
        // fallback below
      }
      resolve(getFallbackCanvas(itemId));
    };

    if (img && img.complete && img.naturalWidth > 0) {
      finish();
    } else if (img) {
      img.addEventListener("load", finish, { once: true });
      img.addEventListener("error", () => resolve(getFallbackCanvas(itemId)), { once: true });
    } else {
      resolve(getFallbackCanvas(itemId));
    }
  });

  _imgPromiseCache.set(itemId, p);
  return p;
}

function getFallbackCanvas(itemId) {
  if (_fallbackCanvasCache.has(itemId)) return _fallbackCanvasCache.get(itemId);
  const fn = ALL_RENDERERS[itemId];
  if (!fn || typeof document === "undefined") return null;
  const surface = new PixelSurface(SPRITE_SIZE, SPRITE_SIZE);
  fn(surface);
  const canvas = surface.toCanvas();
  _fallbackCanvasCache.set(itemId, canvas);
  return canvas;
}

export function getCachedCanvas(itemId) {
  if (_quantizedCanvasCache.has(itemId)) return _quantizedCanvasCache.get(itemId);
  if (RASTER_ITEMS[itemId]?.src && !isPokemon(itemId) && !isPreservedCar(itemId)) {
    void getQuantizedCanvasAsync(itemId);
  }
  return getFallbackCanvas(itemId);
}

export function getDataUrl(itemId) {
  if (!itemId) return null;
  if (isPokemon(itemId) || isPreservedCar(itemId) || isBespokePixelArt(itemId)) {
    return RASTER_ITEMS[itemId]?.src || null;
  }
  if (_quantizedUrlCache.has(itemId)) {
    return _quantizedUrlCache.get(itemId);
  }
  // Return realistic PNG immediately while queuing background 32-bit quantization
  if (RASTER_ITEMS[itemId]?.src) {
    void getQuantizedCanvasAsync(itemId);
    return RASTER_ITEMS[itemId].src;
  }
  const c = getFallbackCanvas(itemId);
  if (!c || typeof c.toDataURL !== "function") return null;
  return c.toDataURL("image/png");
}

/**
 * Automatically upgrades any <img data-pixelize-item="..."> in the DOM to its
 * cached AAA 32-bit realistic pixel-art sprite as soon as its source PNG loads.
 */
function upgradePixelImgElement(imgEl) {
  if (!imgEl || imgEl.dataset.pixelizedDone === "1") return;
  const itemId = imgEl.dataset.pixelizeItem;
  if (!itemId || !shouldUseCanvasSprite(itemId)) return;

  if (_quantizedUrlCache.has(itemId)) {
    imgEl.src = _quantizedUrlCache.get(itemId);
    imgEl.dataset.pixelizedDone = "1";
    return;
  }

  imgEl.dataset.pixelizedDone = "pending";
  void getQuantizedCanvasAsync(itemId).then(() => {
    const qUrl = _quantizedUrlCache.get(itemId);
    if (qUrl && imgEl.dataset.pixelizeItem === itemId) {
      imgEl.src = qUrl;
      imgEl.dataset.pixelizedDone = "1";
    }
  });
}

export function upgradePixelImages(root = typeof document !== "undefined" ? document : null) {
  if (!root || typeof root.querySelectorAll !== "function") return;
  const imgs = root.querySelectorAll("img[data-pixelize-item]:not([data-pixelized-done='1'])");
  imgs.forEach(upgradePixelImgElement);
  const liveCanvases = root.querySelectorAll("canvas[data-live-sprite]:not([data-live-mounted='1'])");
  liveCanvases.forEach((cvs) => {
    const id = cvs.dataset.liveSprite;
    if (!id) return;
    cvs.dataset.liveMounted = "1";
    renderToCanvas(id, cvs, true, { tier: Number(cvs.dataset.liveTier || 7) });
  });
}

if (typeof window !== "undefined" && typeof MutationObserver !== "undefined") {
  let scheduled = false;
  const scheduleUpgrade = () => {
    if (scheduled) return;
    scheduled = true;
    requestAnimationFrame(() => {
      scheduled = false;
      upgradePixelImages(document);
    });
  };
  const mo = new MutationObserver(scheduleUpgrade);
  if (document.body) {
    mo.observe(document.body, { childList: true, subtree: true });
    scheduleUpgrade();
  } else {
    window.addEventListener("DOMContentLoaded", () => {
      if (document.body) {
        mo.observe(document.body, { childList: true, subtree: true });
        scheduleUpgrade();
      }
    }, { once: true });
  }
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

function drawMythicalPrismScene(ctx, w, h, tSec) {
  const cx = w * 0.5;
  const bob = Math.sin(tSec * 2.2) * (h * 0.032);
  const cy = h * 0.49 + bob;
  const R = Math.min(w, h) * 0.31;

  ctx.save();

  // 1. Volumetric Divine Celestial Halo Behind Prism
  ctx.save();
  ctx.globalCompositeOperation = "lighter";
  const hueShift = (tSec * 45) % 360;
  const aura = ctx.createRadialGradient(cx, cy, R * 0.1, cx, cy, R * 1.48);
  aura.addColorStop(0, "rgba(255, 255, 255, 0.65)");
  aura.addColorStop(0.28, `hsla(${hueShift}, 95%, 65%, 0.42)`);
  aura.addColorStop(0.62, `hsla(${(hueShift + 110) % 360}, 90%, 58%, 0.22)`);
  aura.addColorStop(1, "rgba(0, 0, 0, 0)");
  ctx.fillStyle = aura;
  ctx.beginPath();
  ctx.arc(cx, cy, R * 1.48, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // 2. Counter-Rotating Golden Sacred Alchemy Ring & Runes
  for (let ringIdx = 0; ringIdx < 2; ringIdx += 1) {
    const rot = tSec * (ringIdx === 0 ? 0.55 : -0.82);
    const rx = R * (ringIdx === 0 ? 1.18 : 0.94);
    const ry = rx * (ringIdx === 0 ? 0.34 : 0.28);
    ctx.save();
    ctx.translate(cx, cy + R * 0.08);
    ctx.rotate(ringIdx === 0 ? -0.18 : 0.22);
    ctx.strokeStyle = ringIdx === 0 ? "rgba(253, 224, 71, 0.72)" : "rgba(103, 232, 249, 0.75)";
    ctx.lineWidth = Math.max(1.4, w * 0.012);
    ctx.beginPath();
    ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
    ctx.stroke();

    // Orbiting magic rune nodes on ring
    for (let k = 0; k < 4; k += 1) {
      const a = rot + (k * Math.PI) / 2;
      const nx = Math.cos(a) * rx;
      const ny = Math.sin(a) * ry;
      ctx.fillStyle = ringIdx === 0 ? "#fef08a" : "#ffffff";
      ctx.beginPath();
      ctx.arc(nx, ny, Math.max(2, w * 0.018), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  // 3. Winged Aether Crest / Crown Finials flanking the Crystal
  for (const dir of [-1, 1]) {
    ctx.save();
    ctx.translate(cx + dir * R * 0.62, cy - R * 0.12);
    ctx.rotate(dir * (0.28 + Math.sin(tSec * 2.8) * 0.08));
    const wingGrad = ctx.createLinearGradient(0, -R * 0.55, dir * R * 0.5, R * 0.3);
    wingGrad.addColorStop(0, "#fef08a");
    wingGrad.addColorStop(0.55, "#f59e0b");
    wingGrad.addColorStop(1, "#78350f");
    ctx.fillStyle = wingGrad;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(dir * R * 0.35, -R * 0.45, dir * R * 0.56, -R * 0.58);
    ctx.quadraticCurveTo(dir * R * 0.42, -R * 0.12, dir * R * 0.24, R * 0.18);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = "#fef9c3";
    ctx.lineWidth = 1.2;
    ctx.stroke();
    ctx.restore();
  }

  // 4. Multi-Faceted Iridescent Octahedral Prism Crystal (Aether Heart)
  const apex = [cx, cy - R * 1.05];
  const nadir = [cx, cy + R * 1.08];
  const leftPt = [cx - R * 0.72, cy - R * 0.04];
  const rightPt = [cx + R * 0.72, cy - R * 0.04];
  const midL = [cx - R * 0.26, cy + R * 0.04];
  const midR = [cx + R * 0.26, cy + R * 0.04];

  const shimmer = (offset) => (Math.sin(tSec * 2.6 + offset) * 0.5 + 0.5);
  const facets = [
    // Upper left crown facet (electric cyan -> ice pearl)
    { pts: [apex, leftPt, midL], c1: "#a5f3fc", c2: "#0284c7", op: 0.96 },
    // Upper center prism facet (celestial white -> prism violet)
    { pts: [apex, midL, midR], c1: "#ffffff", c2: `hsl(${(210 + shimmer(0) * 60).toFixed(0)}, 92%, 72%)`, op: 0.98 },
    // Upper right crown facet (magenta-rose -> royal violet)
    { pts: [apex, midR, rightPt], c1: "#f9a8d4", c2: "#9333ea", op: 0.95 },
    // Lower left pavilion facet (deep amethyst -> aqua)
    { pts: [leftPt, midL, nadir], c1: "#c084fc", c2: "#312e81", op: 0.96 },
    // Lower center pavilion facet (solar gold -> prism rose)
    { pts: [midL, midR, nadir], c1: `hsl(${(320 + shimmer(1.6) * 50).toFixed(0)}, 95%, 74%)`, c2: "#fbbf24", op: 0.95 },
    // Lower right pavilion facet (ruby-crimson -> gold)
    { pts: [midR, rightPt, nadir], c1: "#fb7185", c2: "#4c1d95", op: 0.96 }
  ];

  for (const f of facets) {
    const p0 = f.pts[0];
    const p2 = f.pts[2];
    const grad = ctx.createLinearGradient(p0[0], p0[1], p2[0], p2[1]);
    grad.addColorStop(0, f.c1);
    grad.addColorStop(1, f.c2);
    ctx.fillStyle = grad;
    ctx.globalAlpha = f.op;
    ctx.beginPath();
    ctx.moveTo(f.pts[0][0], f.pts[0][1]);
    ctx.lineTo(f.pts[1][0], f.pts[1][1]);
    ctx.lineTo(f.pts[2][0], f.pts[2][1]);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = "rgba(255, 255, 255, 0.78)";
    ctx.lineWidth = Math.max(1, w * 0.008);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;

  // Inner Glowing White-Hot Aether Heart Star
  const heartPulse = 0.75 + 0.25 * Math.sin(tSec * 4.5);
  const coreGrad = ctx.createRadialGradient(cx, cy - R * 0.04, 1, cx, cy - R * 0.04, R * 0.42 * heartPulse);
  coreGrad.addColorStop(0, "#ffffff");
  coreGrad.addColorStop(0.45, "rgba(165, 243, 252, 0.85)");
  coreGrad.addColorStop(1, "rgba(165, 243, 252, 0)");
  ctx.fillStyle = coreGrad;
  ctx.beginPath();
  ctx.arc(cx, cy - R * 0.04, R * 0.42, 0, Math.PI * 2);
  ctx.fill();

  // Outer Dark-Indigo Crisp Silhouette Trim
  ctx.strokeStyle = "#1e1b4b";
  ctx.lineWidth = Math.max(1.4, w * 0.014);
  ctx.beginPath();
  ctx.moveTo(apex[0], apex[1]);
  ctx.lineTo(rightPt[0], rightPt[1]);
  ctx.lineTo(nadir[0], nadir[1]);
  ctx.lineTo(leftPt[0], leftPt[1]);
  ctx.closePath();
  ctx.stroke();

  // 5. Continuous Rising Magic Particles & Orbiting Arcane Stars
  const magicColors = ["#7eeaff", "#f472b6", "#fde047", "#c084fc", "#ffffff"];
  for (let i = 0; i < 18; i += 1) {
    const life = (tSec * 0.68 + i * 0.055) % 1;
    const angle = i * 2.39996 + tSec * 0.9; // golden-angle spiral fountain
    const spread = Math.sin(life * Math.PI) * R * 1.15;
    const px = cx + Math.cos(angle) * spread;
    const py = cy + R * 0.65 - life * (R * 2.1);
    const alpha = Math.sin(life * Math.PI) * 0.95;
    const col = magicColors[i % magicColors.length];
    const sz = Math.max(2, Math.round((w * 0.024) * (1 - life * 0.45)));
    drawSparkleOverlay(ctx, px, py, sz, col, alpha);
  }

  // Orbiting Celestial Glints
  for (let j = 0; j < 6; j += 1) {
    const ang = tSec * 1.5 + (j / 6) * Math.PI * 2;
    const px = cx + Math.cos(ang) * R * 1.08;
    const py = cy + Math.sin(ang * 1.5) * R * 0.68;
    const pAlpha = 0.45 + 0.55 * Math.abs(Math.sin(tSec * 3.8 + j * 1.4));
    drawSparkleOverlay(ctx, px, py, Math.max(3, Math.round(w * 0.032)), magicColors[(j + 1) % magicColors.length], pAlpha);
  }

  ctx.restore();
}

export function renderToCanvas(itemId, canvas, animated = false, opts = {}) {
  if (!canvas) return { stop() {} };
  const ctx = canvas.getContext("2d");
  if (!ctx) return { stop() {} };
  const tier = Number(opts.tier || 1);
  const w = canvas.width || SPRITE_SIZE;
  const h = canvas.height || SPRITE_SIZE;

  if (itemId === "philosopher_gem") {
    const drawPrismFrame = (tSec) => {
      ctx.clearRect(0, 0, w, h);
      drawMythicalPrismScene(ctx, w, h, tSec);
    };
    drawPrismFrame(0);
    if (!animated || typeof requestAnimationFrame !== "function") {
      return { stop() {} };
    }
    let rafId = 0;
    let stopped = false;
    const start = typeof performance !== "undefined" ? performance.now() : Date.now();
    const loop = (now) => {
      if (stopped) return;
      drawPrismFrame(((now || Date.now()) - start) / 1000);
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

  const isCar = isPreservedCar(itemId);
  const isBespoke = isBespokePixelArt(itemId);
  let baseCanvas = (isCar || isBespoke) ? null : (_quantizedCanvasCache.get(itemId) || null);
  let rawImg = (isCar || isBespoke || !baseCanvas) ? loadRawImage(itemId) : null;

  if (!isCar && !isBespoke && !baseCanvas && RASTER_ITEMS[itemId]?.src) {
    void getQuantizedCanvasAsync(itemId).then((q) => {
      if (q) {
        baseCanvas = q;
        if (!animated) drawFrame(0);
      }
    });
  } else if ((isCar || isBespoke) && rawImg && !rawImg.complete) {
    rawImg.addEventListener("load", () => { if (!animated) drawFrame(0); }, { once: true });
  }

  function drawFrame(tSec) {
    ctx.clearRect(0, 0, w, h);
    ctx.imageSmoothingEnabled = isCar;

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

    if (baseCanvas) {
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(baseCanvas, drawX, drawY, drawW, drawH);
    } else if (rawImg && rawImg.complete && rawImg.naturalWidth > 0) {
      const ar = rawImg.naturalWidth / rawImg.naturalHeight;
      let cw = drawW;
      let ch = drawH;
      if (ar > 1) ch = cw / ar;
      else cw = ch * ar;
      ctx.drawImage(rawImg, (w - cw) / 2 + dx, (h - ch) / 2 + dy, cw, ch);
    } else {
      const fallback = getFallbackCanvas(itemId);
      if (fallback) {
        ctx.imageSmoothingEnabled = false;
        ctx.drawImage(fallback, drawX, drawY, drawW, drawH);
      }
    }

    if (!animated) return;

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
  getQuantizedCanvasAsync,
  getDataUrl,
  upgradePixelImages,
  renderToCanvas
};

if (typeof window !== "undefined") {
  window.ShopSprites = ShopSprites;
}

export default ShopSprites;
