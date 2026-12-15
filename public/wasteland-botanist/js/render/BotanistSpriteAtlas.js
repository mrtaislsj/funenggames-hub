// BotanistSpriteAtlas.js - Pure HTML5 Canvas 32-Bit Procedural Pixel-Art Icons & Sprites
// Strict Zero-SVG, Zero-Emoji module

function px(ctx, x, y, w, h, color) {
  ctx.fillStyle = color;
  ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
}

export function drawBrandCrest(canvas) {
  if (!canvas) return;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  const w = canvas.width;
  const h = canvas.height;
  ctx.clearRect(0, 0, w, h);

  // Dark obsidian backing
  px(ctx, 0, 0, w, h, "#07130e");
  // Copper outer frame
  px(ctx, 2, 2, w - 4, 2, "#f59e0b");
  px(ctx, 2, h - 4, w - 4, 2, "#b45309");
  px(ctx, 2, 2, 2, h - 4, "#d97706");
  px(ctx, w - 4, 2, 2, h - 4, "#92400e");

  // Geodesic glass dome silhouette
  ctx.fillStyle = "#064e3b";
  ctx.beginPath();
  ctx.arc(w / 2, 28, 13, Math.PI, 0);
  ctx.fill();

  ctx.strokeStyle = "#34d399";
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(w / 2, 28, 13, Math.PI, 0);
  ctx.stroke();

  // Dome ribs
  px(ctx, w / 2 - 1, 15, 2, 13, "#6ee7b7");
  px(ctx, w / 2 - 7, 18, 1, 10, "#10b981");
  px(ctx, w / 2 + 6, 18, 1, 10, "#10b981");

  // Glowing golden sprout inside dome
  px(ctx, w / 2 - 1, 21, 2, 8, "#a3e635");
  px(ctx, w / 2 - 5, 20, 4, 3, "#34d399");
  px(ctx, w / 2 + 1, 19, 4, 3, "#fde047");

  // Terracotta soil base
  px(ctx, 7, 28, w - 14, 6, "#78350f");
  px(ctx, 7, 28, w - 14, 2, "#d97706");
  px(ctx, 10, 35, w - 20, 3, "#059669");
}

export function createIconCanvas(kind, size = 18, palette = null) {
  if (typeof document === "undefined") return null;
  const c = document.createElement("canvas");
  c.width = size;
  c.height = size;
  c.className = "pixel-icon";
  const ctx = c.getContext("2d");
  if (!ctx) return c;

  const s = size / 16;
  const plot = (x, y, w, h, col) => px(ctx, x * s, y * s, Math.max(1, w * s), Math.max(1, h * s), col);

  if (kind === "water") {
    plot(7, 1, 2, 3, "#7dd3fc");
    plot(6, 4, 4, 3, "#38bdf8");
    plot(4, 7, 8, 5, "#0284c7");
    plot(5, 12, 6, 3, "#0369a1");
    plot(5, 8, 2, 3, "#e0f2fe");
  } else if (kind === "soil") {
    plot(3, 9, 10, 5, "#78350f");
    plot(4, 8, 8, 2, "#b45309");
    plot(7, 4, 2, 5, "#4ade80");
    plot(4, 3, 3, 2, "#34d399");
    plot(9, 2, 3, 2, "#a3e635");
  } else if (kind === "seed_credit") {
    plot(4, 3, 8, 10, "#ca8a04");
    plot(5, 2, 6, 12, "#eab308");
    plot(6, 4, 4, 8, "#fde047");
    plot(7, 5, 2, 6, "#15803d");
  } else if (kind === "latch_locked") {
    plot(5, 2, 6, 4, "#d97706");
    plot(6, 3, 4, 3, "#0b1410");
    plot(3, 6, 10, 8, "#b45309");
    plot(4, 7, 8, 6, "#f59e0b");
    plot(7, 9, 2, 3, "#1c1917");
  } else if (kind === "latch_open") {
    plot(8, 1, 5, 4, "#34d399");
    plot(9, 2, 3, 3, "#0b1410");
    plot(3, 6, 10, 8, "#059669");
    plot(4, 7, 8, 6, "#34d399");
    plot(7, 9, 2, 3, "#ecfdf5");
  } else if (kind === "heirloom") {
    const colA = palette?.[0] || "#34d399";
    const colB = palette?.[1] || "#fde047";
    plot(6, 2, 4, 3, colB);
    plot(4, 5, 8, 7, colA);
    plot(5, 12, 6, 2, "#065f46");
    plot(6, 6, 3, 3, "#ffffff");
  }

  return c;
}
