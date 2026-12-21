// Lightweight High-DPI 2D Canvas Thumbnail Baker + IntersectionObserver Lazy Loader
// Renders crisp 2D previews for Furniture, Greenhouse Flora & Shop Collectibles with ZERO extra WebGL contexts.
// Zero vector markup, zero emojis.

import { parseGreenhousePlantToken } from "../../greenhouse/gh-species.js";
import { drawSpeciesThumbnail } from "../../greenhouse/gh-flora3d.js";
import { getFurnitureDataUrl } from "../../hub/city-renderer.js";

function hashAccent(idStr) {
  const pal = ["#38bdf8", "#fbbf24", "#34d399", "#f472b6", "#a78bfa", "#fb923c"];
  let h = 0;
  const s = String(idStr || "");
  for (let i = 0; i < s.length; i += 1) h = (h * 31 + s.charCodeAt(i)) >>> 0;
  return pal[h % pal.length];
}

function paintProceduralFallback2D(canvas, item) {
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  const w = canvas.width;
  const h = canvas.height;
  ctx.clearRect(0, 0, w, h);

  const accent = hashAccent(item?.id);
  const bg = ctx.createLinearGradient(0, 0, 0, h);
  bg.addColorStop(0, "#1e293b");
  bg.addColorStop(1, "#0f172a");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  // Isometric pedestal & 3D silhouette prism
  const cx = w * 0.5;
  const cy = h * 0.56;
  const r = w * 0.28;

  ctx.fillStyle = "rgba(255,255,255,0.12)";
  ctx.beginPath();
  ctx.ellipse(cx, cy + r * 0.65, r * 0.95, r * 0.36, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = accent;
  ctx.beginPath();
  ctx.moveTo(cx, cy - r * 0.85);
  ctx.lineTo(cx + r * 0.78, cy - r * 0.38);
  ctx.lineTo(cx, cy + r * 0.08);
  ctx.lineTo(cx - r * 0.78, cy - r * 0.38);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = "rgba(0,0,0,0.22)";
  ctx.beginPath();
  ctx.moveTo(cx, cy + r * 0.08);
  ctx.lineTo(cx + r * 0.78, cy - r * 0.38);
  ctx.lineTo(cx + r * 0.78, cy + r * 0.42);
  ctx.lineTo(cx, cy + r * 0.86);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = "rgba(255,255,255,0.18)";
  ctx.beginPath();
  ctx.moveTo(cx, cy + r * 0.08);
  ctx.lineTo(cx - r * 0.78, cy - r * 0.38);
  ctx.lineTo(cx - r * 0.78, cy + r * 0.42);
  ctx.lineTo(cx, cy + r * 0.86);
  ctx.closePath();
  ctx.fill();
}

export class CatalogThumbObserver2D {
  constructor() {
    this._pending = new Map();
    if (typeof IntersectionObserver === "function") {
      this._io = new IntersectionObserver(
        (entries) => {
          for (const ent of entries) {
            if (!ent.isIntersecting) continue;
            const item = this._pending.get(ent.target);
            if (item) {
              this._pending.delete(ent.target);
              this._io.unobserve(ent.target);
              this._renderNow(ent.target, item);
            }
          }
        },
        { rootMargin: "80px" }
      );
    } else {
      this._io = null;
    }
  }

  createThumbElement(item, cssSize = 52) {
    const box = document.createElement("div");
    box.className = "h3d-thumb-box";
    box.style.width = `${cssSize}px`;
    box.style.height = `${cssSize}px`;

    const canvas = document.createElement("canvas");
    const dpr = typeof window !== "undefined" ? Math.min(window.devicePixelRatio || 1, 2) : 1;
    canvas.width = Math.round(cssSize * dpr);
    canvas.height = Math.round(cssSize * dpr);
    canvas.style.width = `${cssSize}px`;
    canvas.style.height = `${cssSize}px`;
    box.appendChild(canvas);

    if (this._io) {
      this._pending.set(canvas, item);
      this._io.observe(canvas);
    } else {
      this._renderNow(canvas, item);
    }
    return box;
  }

  _renderNow(canvas, item) {
    const id = String(item?.id || "");
    const ghSpecies = parseGreenhousePlantToken(id);
    if (ghSpecies) {
      try {
        drawSpeciesThumbnail(canvas, ghSpecies, 3);
        return;
      } catch (_) {
        // fallback below
      }
    }

    if (id.startsWith("furn_")) {
      const img = new Image();
      img.decoding = "async";
      img.onload = () => {
        const ctx = canvas.getContext("2d");
        if (!ctx) return;
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        const pad = Math.round(canvas.width * 0.08);
        ctx.drawImage(img, pad, pad, canvas.width - pad * 2, canvas.height - pad * 2);
      };
      img.onerror = () => paintProceduralFallback2D(canvas, item);
      img.src = getFurnitureDataUrl(id);
      return;
    }

    paintProceduralFallback2D(canvas, item);
  }

  dispose() {
    if (this._io) {
      this._io.disconnect();
      this._io = null;
    }
    this._pending.clear();
  }
}
