// 32-Bit Semi-Realistic Offscreen Pixel-Buffer Graphics Engine (96x96 / 128x128)
// Pure HTML5 Canvas / ImageData — ZERO SVG, ZERO Emoji

export const SPRITE_SIZE = 96;

// 4x4 Ordered Bayer Dithering Matrix (0..15 normalized to 0..1)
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

// Rich 8-10 shade 32-bit material color ramps (darkest shadow -> brightest specular highlight)
export const RAMPS = {
  gold: ["#2a1402", "#522806", "#7e440c", "#ad6714", "#d6901c", "#f4ba2a", "#ffd858", "#fff09a", "#ffffff"],
  silver: ["#181e28", "#2d3748", "#475569", "#64748b", "#8a9bb0", "#b2c2d4", "#d5e1ee", "#eef4fa", "#ffffff"],
  titanium: ["#16181e", "#2b2f38", "#424854", "#5c6370", "#7a8290", "#9aa1ae", "#bcc2cd", "#dce0e8", "#f6f8fb"],
  carbon: ["#090b0f", "#141820", "#202632", "#2d3545", "#3d475c", "#505d75", "#6a7994", "#94a3b8"],
  crimson: ["#24040a", "#4a0915", "#7a1024", "#a81832", "#d42442", "#f23b57", "#ff6b81", "#ffa8b5", "#ffe4e8"],
  ocean: ["#041428", "#08284e", "#0e437a", "#1662a8", "#2285d4", "#3ba9f2", "#6ecaff", "#aee4ff", "#e8f8ff"],
  sharkGray: ["#121a24", "#223040", "#35485c", "#4d647c", "#69829c", "#8aa4bd", "#b0c6dc", "#d6e4f2", "#f2f8ff"],
  emerald: ["#041f14", "#0a3d28", "#11613f", "#1a8a58", "#26b372", "#42d991", "#7cf0b8", "#bcfadc", "#eafff5"],
  amethyst: ["#1a072e", "#341059", "#521c8a", "#742cb8", "#9744e0", "#b96bff", "#d69eff", "#ecd0ff", "#faf0ff"],
  amber: ["#2b0f02", "#542206", "#853a0c", "#b85814", "#e37b1e", "#fa9f34", "#ffc35c", "#ffe29c", "#fff7db"],
  coral: ["#2b0b08", "#571710", "#8a271c", "#bd3a2a", "#e6533e", "#ff775e", "#ffa38f", "#ffd0c4", "#fff0ec"],
  pinkPlush: ["#300a1e", "#5c163a", "#8c265a", "#bd3e7d", "#e362a0", "#fa8bc0", "#ffb3d8", "#ffd9ec", "#fff2f8"],
  warmCream: ["#332414", "#5c4328", "#85643f", "#ad875b", "#cfa97c", "#e8c89e", "#f7e0be", "#fff1d9", "#fffbf2"],
  wood: ["#1c0e06", "#381c0c", "#592f16", "#7a4422", "#9e5c31", "#bd7644", "#d99662", "#f0ba8a"],
  bronze: ["#211106", "#42240e", "#693b18", "#915426", "#b87138", "#d99152", "#f0b478", "#ffd8ad"],
  cyanGlow: ["#021c29", "#053952", "#085d82", "#0c88b8", "#14b8e8", "#38d9ff", "#7eeaff", "#c2f6ff", "#ffffff"],
  alienGreen: ["#07210a", "#104215", "#1c6b22", "#2c9932", "#43c446", "#6de66a", "#a3f79e", "#d4fcd2", "#f2fff2"],
  glass: ["#0a1d2e", "#143754", "#225780", "#387eb0", "#5ca8db", "#8fd0f7", "#c7ebff", "#eff9ff", "#ffffff"],
  obsidian: ["#05050a", "#10111c", "#1d2033", "#2d324d", "#41486b", "#5c6691", "#828ec2", "#b3beeb"],
  furBrown: ["#1c0e06", "#381d0e", "#573019", "#784628", "#9c5f3b", "#bf7c52", "#dc9d72", "#f2c29d"],
  furOrange: ["#290d03", "#521d08", "#823210", "#b34b1a", "#de6826", "#f7893b", "#ffad61", "#ffd29e"],
  bluePlush: ["#081633", "#122c61", "#1e4591", "#2e62bf", "#4582e6", "#6ea5ff", "#9ec5ff", "#cfe3ff", "#edf5ff"],
  whitePearl: ["#2a3142", "#485269", "#697591", "#8d9ab8", "#b3bfd9", "#d2dcf0", "#e9effa", "#f7faff", "#ffffff"]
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

  inBounds(x, y) {
    return x >= 0 && y >= 0 && x < this.w && y < this.h;
  }

  px(x, y, rgb, a = 255) {
    const ix = x | 0;
    const iy = y | 0;
    if (ix < 0 || iy < 0 || ix >= this.w || iy >= this.h || a <= 0) return;
    const o = (iy * this.w + ix) * 4;
    const r = rgb[0];
    const g = rgb[1];
    const b = rgb[2];
    if (a >= 255 || this.data[o + 3] === 0) {
      this.data[o] = r;
      this.data[o + 1] = g;
      this.data[o + 2] = b;
      this.data[o + 3] = a;
      return;
    }
    const sa = a / 255;
    const da = this.data[o + 3] / 255;
    const outA = sa + da * (1 - sa);
    if (outA <= 0) return;
    this.data[o] = (r * sa + this.data[o] * da * (1 - sa)) / outA;
    this.data[o + 1] = (g * sa + this.data[o + 1] * da * (1 - sa)) / outA;
    this.data[o + 2] = (b * sa + this.data[o + 2] * da * (1 - sa)) / outA;
    this.data[o + 3] = outA * 255;
  }

  pxHex(x, y, hex, a = 255) {
    this.px(x, y, hexToRgb(hex), a);
  }

  getAlpha(x, y) {
    const ix = x | 0;
    const iy = y | 0;
    if (ix < 0 || iy < 0 || ix >= this.w || iy >= this.h) return 0;
    return this.data[(iy * this.w + ix) * 4 + 3];
  }

  // 3D Sphere / Ellipsoid shading helper with key light (-0.52, -0.68, 0.52), rim light, and specular
  shadeEllipsoid(nx, ny, rampKey, x, y, { spec = 0.25, rim = 0.16, dither = true, fabric = false } = {}) {
    const r2 = nx * nx + ny * ny;
    const nz = Math.sqrt(Math.max(0.01, 1 - Math.min(1, r2)));
    let lit = nx * -0.52 + ny * -0.68 + nz * 0.54;
    lit = lit * 0.55 + 0.45;
    // Rim highlight on lower-right edge
    if (r2 > 0.62 && nx > 0.15 && ny > 0.1) {
      lit += rim * (r2 - 0.62) * 2.2;
    }
    // Specular reflection
    const hx = -0.35;
    const hy = -0.5;
    const hz = 0.79;
    const ndh = Math.max(0, nx * hx + ny * hy + nz * hz);
    lit += Math.pow(ndh, 14) * spec;
    if (fabric) {
      // Subtle plush weave texture
      lit += (((x * 3 + y * 5) & 3) - 1.5) * 0.035;
    }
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
    const dir = opts.dir || "diag";
    for (let y = minY; y <= maxY; y++) {
      const v = h > 1 ? (y - y0) / (h - 1) : 0;
      for (let x = minX; x <= maxX; x++) {
        const u = w > 1 ? (x - x0) / (w - 1) : 0;
        let col;
        if (isFn) {
          col = rampOrFn(x, y, u, v);
        } else {
          const t =
            dir === "v"
              ? 0.85 - v * 0.65
              : dir === "h"
                ? 0.85 - u * 0.65
                : 0.9 - (u * 0.45 + v * 0.45);
          col = sampleRamp(rampOrFn, t, x, y, opts.dither !== false);
        }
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
        let dx = 0;
        let dy = 0;
        if (x < x0 + r) dx = x0 + r - x;
        else if (x > x0 + w - 1 - r) dx = x - (x0 + w - 1 - r);
        if (y < y0 + r) dy = y0 + r - y;
        else if (y > y0 + h - 1 - r) dy = y - (y0 + h - 1 - r);
        if (dx * dx + dy * dy <= r * r + 0.2) {
          let col;
          if (isFn) col = rampOrFn(x, y, u, v);
          else {
            const bevel = Math.min(x - x0, x0 + w - 1 - x, y - y0, y0 + h - 1 - y);
            let t = 0.85 - (u * 0.35 + v * 0.45);
            if (bevel <= 1) t += y - y0 <= 1 || x - x0 <= 1 ? 0.16 : -0.22;
            col = sampleRamp(rampOrFn, t, x, y, opts.dither !== false);
          }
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
          const col = isFn
            ? rampOrFn(x, y, u, v)
            : sampleRamp(rampOrFn, 0.88 - u * 0.35 - v * 0.45, x, y, opts.dither !== false);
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
        const col = isFn ? rampOrFn(cx | 0, cy | 0, t, 0.5) : sampleRamp(rampOrFn, 0.75 - t * 0.25, cx | 0, cy | 0);
        this.px(cx, cy, col, opts.alpha ?? 255);
      } else {
        this.fillEllipse(cx, cy, r, r, isFn ? (x, y, nx, ny) => rampOrFn(x, y, t, ny) : rampOrFn, opts);
      }
    }
  }

  quadCurve(x0, y0, cx, cy, x1, y1, radiusFn, rampOrFn, opts = {}) {
    const est = Math.hypot(cx - x0, cy - y0) + Math.hypot(x1 - cx, y1 - cy);
    const steps = Math.max(8, Math.ceil(est * 1.4));
    const isFn = typeof rampOrFn === "function";
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const mt = 1 - t;
      const x = mt * mt * x0 + 2 * mt * t * cx + t * t * x1;
      const y = mt * mt * y0 + 2 * mt * t * cy + t * t * y1;
      const r = typeof radiusFn === "function" ? radiusFn(t) : radiusFn;
      this.fillEllipse(x, y, r, r, isFn ? (px, py, nx, ny) => rampOrFn(px, py, t, ny) : rampOrFn, opts);
    }
  }

  drawGlassGlare(x0, y0, w, h, alpha = 115) {
    for (let y = Math.floor(y0); y < Math.floor(y0 + h); y++) {
      for (let x = Math.floor(x0); x < Math.floor(x0 + w); x++) {
        const d = (x - x0) + (y - y0) * 0.75;
        if ((d > w * 0.18 && d < w * 0.34) || (d > w * 0.42 && d < w * 0.48)) {
          this.px(x, y, [255, 255, 255], alpha);
        }
      }
    }
  }

  drawSparkle(cx, cy, r = 4, hex = "#fff7b0") {
    const rgb = hexToRgb(hex);
    this.px(cx, cy, [255, 255, 255], 255);
    for (let i = 1; i <= r; i++) {
      const a = Math.round(255 * (1 - i / (r + 1)));
      this.px(cx + i, cy, rgb, a);
      this.px(cx - i, cy, rgb, a);
      this.px(cx, cy + i, rgb, a);
      this.px(cx, cy - i, rgb, a);
    }
    if (r >= 3) {
      this.px(cx + 1, cy + 1, rgb, 150);
      this.px(cx - 1, cy - 1, rgb, 150);
      this.px(cx + 1, cy - 1, rgb, 150);
      this.px(cx - 1, cy + 1, rgb, 150);
    }
  }

  // Dark-to-mid 32-bit pixel outline pass (samples neighbor colors and darkens them for realistic anti-cartoon edges)
  addOutline(darkMul = 0.32) {
    const copy = new Uint8ClampedArray(this.data);
    const w = this.w;
    const h = this.h;
    const dirs = [[-1, 0], [1, 0], [0, -1], [0, 1]];
    for (let y = 1; y < h - 1; y++) {
      for (let x = 1; x < w - 1; x++) {
        const o = (y * w + x) * 4;
        if (copy[o + 3] > 20) continue;
        let rSum = 0, gSum = 0, bSum = 0, cnt = 0;
        for (const [dx, dy] of dirs) {
          const no = ((y + dy) * w + (x + dx)) * 4;
          if (copy[no + 3] > 160) {
            rSum += copy[no];
            gSum += copy[no + 1];
            bSum += copy[no + 2];
            cnt++;
          }
        }
        if (cnt > 0) {
          this.data[o] = Math.max(8, Math.round((rSum / cnt) * darkMul));
          this.data[o + 1] = Math.max(8, Math.round((gSum / cnt) * darkMul));
          this.data[o + 2] = Math.max(12, Math.round((bSum / cnt) * darkMul));
          this.data[o + 3] = 235;
        }
      }
    }
  }

  // Grounded soft contact shadow rendered BEHIND existing opaque pixels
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
          if (this.data[o + 3] < 240) {
            const sa = Math.round(maxAlpha * Math.pow(1 - d2, 1.4));
            const existingA = this.data[o + 3];
            if (existingA === 0) {
              this.data[o] = 6;
              this.data[o + 1] = 10;
              this.data[o + 2] = 20;
              this.data[o + 3] = sa;
            }
          }
        }
      }
    }
  }

  toCanvas() {
    const canvas = document.createElement("canvas");
    canvas.width = this.w;
    canvas.height = this.h;
    const ctx = canvas.getContext("2d");
    ctx.imageSmoothingEnabled = false;
    const imgData = ctx.createImageData(this.w, this.h);
    imgData.data.set(this.data);
    ctx.putImageData(imgData, 0, 0);
    return canvas;
  }
}
