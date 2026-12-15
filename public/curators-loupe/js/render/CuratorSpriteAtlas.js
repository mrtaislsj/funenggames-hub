// CuratorSpriteAtlas.js - Procedural 32-Bit Pixel-Art Offscreen Sprite Generator
// Strict Zero-SVG, Zero-Emoji module

const SPRITE_CACHE = new Map();

function makePixelCanvas(gridW, gridH) {
  if (typeof document === "undefined") return null;
  const c = document.createElement("canvas");
  c.width = gridW;
  c.height = gridH;
  return c;
}

function px(ctx, x, y, w, h, color) {
  ctx.fillStyle = color;
  ctx.fillRect(x, y, w, h);
}

function drawCirclePixels(ctx, cx, cy, r, color) {
  ctx.fillStyle = color;
  for (let y = Math.floor(cy - r); y <= Math.ceil(cy + r); y += 1) {
    for (let x = Math.floor(cx - r); x <= Math.ceil(cx + r); x += 1) {
      const dx = x - cx;
      const dy = y - cy;
      if (dx * dx + dy * dy <= r * r) {
        ctx.fillRect(x, y, 1, 1);
      }
    }
  }
}

function buildCrestSprite() {
  const c = makePixelCanvas(24, 24);
  if (!c) return null;
  const g = c.getContext("2d");

  // Outer gilded shield silhouette
  px(g, 4, 2, 16, 13, "#9a6b19");
  px(g, 5, 15, 14, 3, "#9a6b19");
  px(g, 7, 18, 10, 2, "#9a6b19");
  px(g, 9, 20, 6, 2, "#9a6b19");

  px(g, 5, 3, 14, 11, "#f7d574");
  px(g, 6, 14, 12, 3, "#d9a438");
  px(g, 8, 17, 8, 2, "#d9a438");
  px(g, 10, 19, 4, 2, "#d9a438");

  // Royal crimson velvet interior
  px(g, 6, 4, 12, 10, "#6d1324");
  px(g, 7, 14, 10, 2, "#520d1a");
  px(g, 9, 16, 6, 2, "#520d1a");

  // 32-bit magnifying loupe emblem inside crest
  drawCirclePixels(g, 11, 9, 4.2, "#f7d574");
  drawCirclePixels(g, 11, 9, 2.8, "#38bdf8");
  px(g, 9, 7, 2, 1, "#ffffff");
  // Diagonal loupe handle
  px(g, 14, 12, 2, 2, "#f59e0b");
  px(g, 15, 13, 2, 2, "#b45309");

  // Top ruby crown jewel
  px(g, 10, 1, 4, 2, "#fef08a");
  px(g, 11, 1, 2, 2, "#f43f5e");
  return c;
}

function buildCredibilitySprite() {
  const c = makePixelCanvas(16, 16);
  if (!c) return null;
  const g = c.getContext("2d");
  px(g, 3, 2, 10, 8, "#d9a438");
  px(g, 4, 10, 8, 2, "#b45309");
  px(g, 6, 12, 4, 2, "#92400e");
  px(g, 4, 3, 8, 6, "#10b981");
  px(g, 5, 9, 6, 2, "#059669");
  px(g, 5, 4, 3, 2, "#a7f3d0");
  px(g, 7, 6, 2, 4, "#fef08a");
  return c;
}

function buildSovereignSprite() {
  const c = makePixelCanvas(16, 16);
  if (!c) return null;
  const g = c.getContext("2d");
  drawCirclePixels(g, 7.5, 7.5, 6.4, "#92400e");
  drawCirclePixels(g, 7.5, 7.5, 5.4, "#f59e0b");
  drawCirclePixels(g, 7.5, 7.5, 4.1, "#fde047");
  px(g, 5, 4, 2, 1, "#ffffff");
  px(g, 7, 5, 2, 6, "#b45309");
  px(g, 6, 6, 4, 1, "#b45309");
  px(g, 6, 9, 4, 1, "#b45309");
  return c;
}

function buildWaxSealSprite() {
  const c = makePixelCanvas(16, 16);
  if (!c) return null;
  const g = c.getContext("2d");
  // Gold ribbon tails
  px(g, 4, 11, 3, 4, "#d9a438");
  px(g, 9, 11, 3, 4, "#b45309");
  // Crimson wax rosette
  drawCirclePixels(g, 7.5, 7, 5.6, "#4c0519");
  drawCirclePixels(g, 7.5, 7, 4.6, "#be123c");
  drawCirclePixels(g, 7.5, 7, 3.1, "#e11d48");
  px(g, 5, 4, 2, 1, "#fda4af");
  px(g, 7, 5, 2, 4, "#fef08a");
  return c;
}

function buildUvLampSprite() {
  const c = makePixelCanvas(20, 20);
  if (!c) return null;
  const g = c.getContext("2d");
  // Brass handle
  px(g, 3, 12, 4, 5, "#92400e");
  px(g, 4, 11, 4, 5, "#d9a438");
  px(g, 6, 8, 5, 5, "#f7d574");
  // Quartz UV emitter head
  px(g, 9, 5, 5, 6, "#6b21a8");
  px(g, 11, 6, 4, 4, "#c084fc");
  px(g, 13, 7, 2, 2, "#faf5ff");
  // UV fluorescence rays
  px(g, 15, 4, 3, 1, "#d8b4fe");
  px(g, 16, 8, 3, 1, "#e9d5ff");
  px(g, 15, 12, 3, 1, "#c084fc");
  return c;
}

function buildXrayPrismSprite() {
  const c = makePixelCanvas(20, 20);
  if (!c) return null;
  const g = c.getContext("2d");
  // Brass frame
  px(g, 3, 3, 14, 14, "#9a6b19");
  px(g, 4, 4, 12, 12, "#083344");
  // Cyan X-ray lattice & diamond core
  px(g, 5, 9, 10, 2, "#06b6d4");
  px(g, 9, 5, 2, 10, "#06b6d4");
  drawCirclePixels(g, 9.5, 9.5, 3.2, "#22d3ee");
  drawCirclePixels(g, 9.5, 9.5, 1.6, "#ecfeff");
  // Corner rivets
  px(g, 3, 3, 2, 2, "#fef08a");
  px(g, 15, 3, 2, 2, "#fef08a");
  px(g, 3, 15, 2, 2, "#fef08a");
  px(g, 15, 15, 2, 2, "#fef08a");
  return c;
}

function buildBrassLoupeSprite() {
  const c = makePixelCanvas(20, 20);
  if (!c) return null;
  const g = c.getContext("2d");
  // Mahogany & brass handle
  px(g, 13, 13, 5, 5, "#451a03");
  px(g, 12, 12, 4, 4, "#b45309");
  px(g, 11, 11, 3, 3, "#f7d574");
  // Achromatic lens ring
  drawCirclePixels(g, 8, 8, 6.2, "#9a6b19");
  drawCirclePixels(g, 8, 8, 5.1, "#f7d574");
  drawCirclePixels(g, 8, 8, 3.8, "#0ea5e9");
  drawCirclePixels(g, 7.5, 7.5, 2.6, "#bae6fd");
  px(g, 5, 5, 2, 2, "#ffffff");
  return c;
}

function buildVelvetLockSprite(isOpen = false) {
  const c = makePixelCanvas(20, 20);
  if (!c) return null;
  const g = c.getContext("2d");
  // Shackle
  if (isOpen) {
    px(g, 6, 2, 8, 2, "#fde047");
    px(g, 12, 4, 2, 5, "#d9a438");
    px(g, 6, 4, 2, 2, "#fde047");
  } else {
    px(g, 6, 3, 8, 2, "#f7d574");
    px(g, 6, 5, 2, 4, "#d9a438");
    px(g, 12, 5, 2, 4, "#d9a438");
  }
  // Body
  px(g, 4, 8, 12, 10, "#9a6b19");
  px(g, 5, 9, 10, 8, isOpen ? "#065f46" : "#8f1d2c");
  // Keyhole / gem
  px(g, 9, 11, 2, 4, isOpen ? "#6ee7b7" : "#fef08a");
  return c;
}

function buildDirectSealSprite() {
  const c = makePixelCanvas(20, 20);
  if (!c) return null;
  const g = c.getContext("2d");
  // Balance pillar & beam
  px(g, 9, 3, 2, 13, "#f7d574");
  px(g, 5, 16, 10, 2, "#d9a438");
  px(g, 3, 6, 14, 2, "#fef08a");
  // Twin balance pans
  px(g, 2, 11, 5, 2, "#34d399");
  px(g, 13, 11, 5, 2, "#34d399");
  px(g, 4, 8, 1, 3, "#d9a438");
  px(g, 15, 8, 1, 3, "#d9a438");
  return c;
}

const BUILDERS = {
  crest: buildCrestSprite,
  credibility: buildCredibilitySprite,
  sovereign: buildSovereignSprite,
  waxSeal: buildWaxSealSprite,
  uvLight: buildUvLampSprite,
  xrayOverlay: buildXrayPrismSprite,
  loupePrecision: buildBrassLoupeSprite,
  lockClosed: () => buildVelvetLockSprite(false),
  lockOpen: () => buildVelvetLockSprite(true),
  directSeal: buildDirectSealSprite
};

export function getSpriteCanvas(key) {
  if (SPRITE_CACHE.has(key)) return SPRITE_CACHE.get(key);
  const fn = BUILDERS[key];
  if (!fn) return null;
  const sprite = fn();
  if (sprite) SPRITE_CACHE.set(key, sprite);
  return sprite;
}

export function drawSpriteToCanvas(targetCanvas, key) {
  if (!targetCanvas) return;
  const src = getSpriteCanvas(key);
  if (!src) return;
  const ctx = targetCanvas.getContext("2d");
  ctx.imageSmoothingEnabled = false;
  ctx.clearRect(0, 0, targetCanvas.width, targetCanvas.height);
  ctx.drawImage(src, 0, 0, targetCanvas.width, targetCanvas.height);
}

export function createPixelIconCanvas(key, displayPx = 22) {
  if (typeof document === "undefined") return null;
  const src = getSpriteCanvas(key);
  const c = document.createElement("canvas");
  c.width = src ? src.width : 20;
  c.height = src ? src.height : 20;
  c.className = "pixel-icon";
  c.style.width = `${displayPx}px`;
  c.style.height = `${displayPx}px`;
  c.setAttribute("aria-hidden", "true");
  if (src) {
    const ctx = c.getContext("2d");
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(src, 0, 0);
  }
  return c;
}

export function mountPixelIcon(container, key, displayPx = 22) {
  if (!container) return;
  container.textContent = "";
  const icon = createPixelIconCanvas(key, displayPx);
  if (icon) container.appendChild(icon);
}
