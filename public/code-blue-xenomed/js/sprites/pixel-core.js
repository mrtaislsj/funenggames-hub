// 32-Bit Semi-Realistic Offscreen Pixel-Buffer Engine (96x96 & 128x128) — ZERO SVG, ZERO Emoji

export const SPRITE_SIZE = 96;

const BAYER_4X4 = [
  [0, 8, 2, 10],
  [12, 4, 14, 6],
  [3, 11, 1, 9],
  [15, 7, 13, 5]
];

export function bayerThreshold(x, y) {
  return (BAYER_4X4[y & 3][x & 3] + 0.5) / 16;
}

export function hexToRgb(hex) {
  const n = typeof hex === "number" ? hex : parseInt(String(hex).replace("#", ""), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

export function clamp(v, lo, hi) {
  return v < lo ? lo : v > hi ? hi : v;
}

export function lerp(a, b, t) {
  return a + (b - a) * t;
}

export const RAMPS = {
  gold: ["#2a1402", "#522806", "#7e440c", "#ad6714", "#d6901c", "#f4ba2a", "#ffd858", "#fff09a", "#ffffff"],
  silver: ["#141b26", "#263345", "#3e5068", "#5b708a", "#7f96b0", "#a8bdd4", "#cfe0f0", "#ebf4fc", "#ffffff"],
  titanium: ["#12161f", "#242a38", "#3a4254", "#545e73", "#737e94", "#95a0b5", "#bac3d4", "#dde3ed", "#f7f9fc"],
  carbon: ["#080a0f", "#131722", "#1e2536", "#2b354d", "#3c4966", "#506082", "#6c7fa6", "#95a8cc"],
  crimson: ["#24040a", "#4a0915", "#7a1024", "#a81832", "#d42442", "#f23b57", "#ff6b81", "#ffa8b5", "#ffe4e8"],
  cyan: ["#021a26", "#04364d", "#085a7d", "#0e85b3", "#18b4e3", "#3cd6ff", "#80ebff", "#c4f7ff", "#ffffff"],
  emerald: ["#041f14", "#0a3d28", "#11613f", "#1a8a58", "#26b372", "#42d991", "#7cf0b8", "#bcfadc", "#eafff5"],
  amethyst: ["#1a072e", "#341059", "#521c8a", "#742cb8", "#9744e0", "#b96bff", "#d69eff", "#ecd0ff", "#faf0ff"],
  amber: ["#2b0f02", "#542206", "#853a0c", "#b85814", "#e37b1e", "#fa9f34", "#ffc35c", "#ffe29c", "#fff7db"],
  glass: ["#091c2e", "#133654", "#215780", "#367db0", "#5aa8db", "#8fd0f7", "#c7ebff", "#eff9ff", "#ffffff"],
  wood: ["#1c0e06", "#381c0c", "#592f16", "#7a4422", "#9e5c31", "#bd7644", "#d99662", "#f0ba8a"],
  ocean: ["#041428", "#08284e", "#0e437a", "#1662a8", "#2285d4", "#3ba9f2", "#6ecaff", "#aee4ff", "#e8f8ff"],
  skin: ["#3b1d12", "#663420", "#8f4e32", "#b86d4b", "#d9906c", "#f0b492", "#fad2b8", "#fff0e3"],
  obsidian: ["#05060b", "#0f1220", "#1b2136", "#2a3350", "#3d4a70", "#586896", "#7f92c2", "#b5c4eb"]
};

const PARSED_RAMPS = Object.fromEntries(
  Object.entries(RAMPS).map(([k, arr]) => [k, arr.map(hexToRgb)])
);

export function sampleRamp(rampKey, t, x = 0, y = 0, dither = true) {
  const arr = Array.isArray(rampKey) ? rampKey : PARSED_RAMPS[rampKey] || PARSED_RAMPS.silver;
  const clamped = clamp(t, 0, 1);
  const scaled = clamped * (arr.length - 1);
  const idx = Math.floor(scaled);
  const frac = scaled - idx;
  if (!dither || idx >= arr.length - 1) return arr[Math.min(idx, arr.length - 1)];
  return frac > bayerThreshold(x, y) ? arr[idx + 1] : arr[idx];
}

export class PixelSurface {
  constructor(w = SPRITE_SIZE, h = SPRITE_SIZE) {
    this.w = w;
    this.h = h;
    this.data = new Uint8ClampedArray(w * h * 4);
  }

  px(x, y, rgb, a = 255) {
    const ix = x | 0;
    const iy = y | 0;
    if (ix < 0 || iy < 0 || ix >= this.w || iy >= this.h || a <= 0) return;
    const o = (iy * this.w + ix) * 4;
    if (a >= 255 || this.data[o + 3] === 0) {
      this.data[o] = rgb[0];
      this.data[o + 1] = rgb[1];
      this.data[o + 2] = rgb[2];
      this.data[o + 3] = a;
      return;
    }
    const sa = a / 255;
    const da = this.data[o + 3] / 255;
    const outA = sa + da * (1 - sa);
    if (outA <= 0) return;
    this.data[o] = (rgb[0] * sa + this.data[o] * da * (1 - sa)) / outA;
    this.data[o + 1] = (rgb[1] * sa + this.data[o + 1] * da * (1 - sa)) / outA;
    this.data[o + 2] = (rgb[2] * sa + this.data[o + 2] * da * (1 - sa)) / outA;
    this.data[o + 3] = outA * 255;
  }

  pxHex(x, y, hex, a = 255) {
    this.px(x, y, hexToRgb(hex), a);
  }

  shadeEllipsoid(nx, ny, rampKey, x, y, { spec = 0.28, rim = 0.18, dither = true } = {}) {
    const r2 = nx * nx + ny * ny;
    const nz = Math.sqrt(Math.max(0.01, 1 - Math.min(1, r2)));
    let lit = (nx * -0.52 + ny * -0.68 + nz * 0.54) * 0.55 + 0.45;
    if (r2 > 0.62 && nx > 0.15 && ny > 0.1) lit += rim * (r2 - 0.62) * 2.2;
    const ndh = Math.max(0, nx * -0.35 + ny * -0.5 + nz * 0.79);
    lit += Math.pow(ndh, 14) * spec;
    return sampleRamp(rampKey, lit, x, y, dither);
  }

  fillEllipse(cx, cy, rx, ry, rampOrFn, opts = {}) {
    const minX = Math.max(0, Math.floor(cx - rx - 1));
    const maxX = Math.min(this.w - 1, Math.ceil(cx + rx + 1));
    const minY = Math.max(0, Math.floor(cy - ry - 1));
    const maxY = Math.min(this.h - 1, Math.ceil(cy + ry + 1));
    const isFn = typeof rampOrFn === "function";
    const alpha = opts.alpha ?? 255;
    for (let y = minY; y <= maxY; y++) {
      const ny = (y - cy) / ry;
      for (let x = minX; x <= maxX; x++) {
        const nx = (x - cx) / rx;
        if (nx * nx + ny * ny <= 1) {
          const col = isFn ? rampOrFn(x, y, nx, ny) : this.shadeEllipsoid(nx, ny, rampOrFn, x, y, opts);
          if (col) this.px(x, y, col, alpha);
        }
      }
    }
  }

  fillRect(x0, y0, w, h, rampOrFn, opts = {}) {
    const minX = Math.max(0, Math.floor(x0));
    const maxX = Math.min(this.w - 1, Math.floor(x0 + w - 1));
    const minY = Math.max(0, Math.floor(y0));
    const maxY = Math.min(this.h - 1, Math.floor(y0 + h - 1));
    const isFn = typeof rampOrFn === "function";
    const alpha = opts.alpha ?? 255;
    for (let y = minY; y <= maxY; y++) {
      const v = h > 1 ? (y - y0) / (h - 1) : 0;
      for (let x = minX; x <= maxX; x++) {
        const u = w > 1 ? (x - x0) / (w - 1) : 0;
        const col = isFn ? rampOrFn(x, y, u, v) : sampleRamp(rampOrFn, 0.9 - (u * 0.4 + v * 0.48), x, y);
        if (col) this.px(x, y, col, alpha);
      }
    }
  }

  fillRoundRect(x0, y0, w, h, rad, rampOrFn, opts = {}) {
    const r = Math.min(rad, w / 2, h / 2);
    const minX = Math.max(0, Math.floor(x0));
    const maxX = Math.min(this.w - 1, Math.floor(x0 + w - 1));
    const minY = Math.max(0, Math.floor(y0));
    const maxY = Math.min(this.h - 1, Math.floor(y0 + h - 1));
    const isFn = typeof rampOrFn === "function";
    const alpha = opts.alpha ?? 255;
    for (let y = minY; y <= maxY; y++) {
      const v = h > 1 ? (y - y0) / (h - 1) : 0;
      for (let x = minX; x <= maxX; x++) {
        const u = w > 1 ? (x - x0) / (w - 1) : 0;
        let dx = 0, dy = 0;
        if (x < x0 + r) dx = x0 + r - x;
        else if (x > x0 + w - 1 - r) dx = x - (x0 + w - 1 - r);
        if (y < y0 + r) dy = y0 + r - y;
        else if (y > y0 + h - 1 - r) dy = y - (y0 + h - 1 - r);
        if (dx * dx + dy * dy <= r * r + 0.2) {
          const bevel = Math.min(x - x0, x0 + w - 1 - x, y - y0, y0 + h - 1 - y);
          let t = 0.86 - (u * 0.35 + v * 0.45);
          if (bevel <= 1) t += y - y0 <= 1 || x - x0 <= 1 ? 0.16 : -0.22;
          const col = isFn ? rampOrFn(x, y, u, v) : sampleRamp(rampOrFn, t, x, y);
          if (col) this.px(x, y, col, alpha);
        }
      }
    }
  }

  fillPoly(pts, rampOrFn, opts = {}) {
    if (!pts || pts.length < 3) return;
    let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
    for (const [px, py] of pts) {
      if (px < minX) minX = px;
      if (px > maxX) maxX = px;
      if (py < minY) minY = py;
      if (py > maxY) maxY = py;
    }
    const yStart = Math.max(0, Math.floor(minY));
    const yEnd = Math.min(this.h - 1, Math.ceil(maxY));
    const isFn = typeof rampOrFn === "function";
    const alpha = opts.alpha ?? 255;
    const spanX = Math.max(1, maxX - minX);
    const spanY = Math.max(1, maxY - minY);
    for (let y = yStart; y <= yEnd; y++) {
      const nodes = [];
      let j = pts.length - 1;
      for (let i = 0; i < pts.length; i++) {
        const yi = pts[i][1], yj = pts[j][1];
        if ((yi < y + 0.5 && yj >= y + 0.5) || (yj < y + 0.5 && yi >= y + 0.5)) {
          nodes.push(pts[i][0] + ((y + 0.5 - yi) / (yj - yi)) * (pts[j][0] - pts[i][0]));
        }
        j = i;
      }
      nodes.sort((a, b) => a - b);
      for (let i = 0; i < nodes.length - 1; i += 2) {
        const x0 = Math.max(0, Math.floor(nodes[i]));
        const x1 = Math.min(this.w - 1, Math.ceil(nodes[i + 1]));
        const v = (y - minY) / spanY;
        for (let x = x0; x <= x1; x++) {
          const u = (x - minX) / spanX;
          const col = isFn ? rampOrFn(x, y, u, v) : sampleRamp(rampOrFn, 0.88 - u * 0.35 - v * 0.45, x, y);
          if (col) this.px(x, y, col, alpha);
        }
      }
    }
  }

  thickLine(x0, y0, x1, y1, radius, rampOrFn, opts = {}) {
    const dist = Math.hypot(x1 - x0, y1 - y0);
    const steps = Math.max(1, Math.ceil(dist * 1.5));
    const isFn = typeof rampOrFn === "function";
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const cx = lerp(x0, x1, t);
      const cy = lerp(y0, y1, t);
      const r = typeof radius === "function" ? radius(t) : radius;
      if (r <= 0.7) {
        const col = isFn ? rampOrFn(cx | 0, cy | 0, t, 0.5) : sampleRamp(rampOrFn, 0.78 - t * 0.22, cx | 0, cy | 0);
        this.px(cx, cy, col, opts.alpha ?? 255);
      } else {
        this.fillEllipse(cx, cy, r, r, isFn ? (x, y, nx, ny) => rampOrFn(x, y, t, ny) : rampOrFn, opts);
      }
    }
  }

  drawGlassGlare(x0, y0, w, h, alpha = 105) {
    for (let y = Math.floor(y0); y < Math.floor(y0 + h); y++) {
      for (let x = Math.floor(x0); x < Math.floor(x0 + w); x++) {
        const d = (x - x0) + (y - y0) * 0.75;
        if ((d > w * 0.18 && d < w * 0.34) || (d > w * 0.42 && d < w * 0.48)) {
          this.px(x, y, [255, 255, 255], alpha);
        }
      }
    }
  }

  drawSparkle(cx, cy, r = 4, hex = "#fff09a") {
    const rgb = hexToRgb(hex);
    this.px(cx, cy, [255, 255, 255], 255);
    for (let i = 1; i <= r; i++) {
      const a = Math.round(255 * (1 - i / (r + 1)));
      this.px(cx + i, cy, rgb, a);
      this.px(cx - i, cy, rgb, a);
      this.px(cx, cy + i, rgb, a);
      this.px(cx, cy - i, rgb, a);
    }
  }

  addOutline(darkMul = 0.28) {
    const copy = new Uint8ClampedArray(this.data);
    const w = this.w, h = this.h;
    const dirs = [[-1, 0], [1, 0], [0, -1], [0, 1]];
    for (let y = 1; y < h - 1; y++) {
      for (let x = 1; x < w - 1; x++) {
        const o = (y * w + x) * 4;
        if (copy[o + 3] > 20) continue;
        let r = 0, g = 0, b = 0, c = 0;
        for (const [dx, dy] of dirs) {
          const no = ((y + dy) * w + (x + dx)) * 4;
          if (copy[no + 3] > 160) {
            r += copy[no]; g += copy[no + 1]; b += copy[no + 2]; c++;
          }
        }
        if (c > 0) {
          this.data[o] = Math.max(8, Math.round((r / c) * darkMul));
          this.data[o + 1] = Math.max(8, Math.round((g / c) * darkMul));
          this.data[o + 2] = Math.max(12, Math.round((b / c) * darkMul));
          this.data[o + 3] = 235;
        }
      }
    }
  }

  addContactShadow(cx = 48, cy = 83, rx = 30, ry = 7, maxAlpha = 115) {
    const minX = Math.max(0, Math.floor(cx - rx - 1));
    const maxX = Math.min(this.w - 1, Math.ceil(cx + rx + 1));
    const minY = Math.max(0, Math.floor(cy - ry - 1));
    const maxY = Math.min(this.h - 1, Math.ceil(cy + ry + 1));
    for (let y = minY; y <= maxY; y++) {
      const ny = (y - cy) / ry;
      for (let x = minX; x <= maxX; x++) {
        const nx = (x - cx) / rx;
        const d2 = nx * nx + ny * ny;
        if (d2 <= 1) {
          const o = (y * this.w + x) * 4;
          if (this.data[o + 3] === 0) {
            this.data[o] = 5;
            this.data[o + 1] = 10;
            this.data[o + 2] = 22;
            this.data[o + 3] = Math.round(maxAlpha * Math.pow(1 - d2, 1.4));
          }
        }
      }
    }
  }

  toCanvas() {
    const c = document.createElement("canvas");
    c.width = this.w;
    c.height = this.h;
    const ctx = c.getContext("2d");
    ctx.imageSmoothingEnabled = false;
    const img = ctx.createImageData(this.w, this.h);
    img.data.set(this.data);
    ctx.putImageData(img, 0, 0);
    return c;
  }
}
