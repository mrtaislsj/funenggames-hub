// Class Playground - 512x512 Multi-Octave FBM PBR Material Bank, Parametric Props & 12 High-Craft 3D Arenas
// Zero crude primitives, world-space box UVs (applyWorldBoxUVs), InstancedMesh batching,
// multi-layered exterior horizons blended into FogExp2, and continuous idle environmental animations.
// Strictly ZERO emojis, ZERO SVG, and ZERO external trademarked game references.

import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { PG_ARENA_HALF, PLAYGROUND_ARENA_BY_ID } from "./pg-modes.js";

/* ========================================================================= */
/* Deterministic Noise, FBM & 512x512 Procedural PBR Texture Bank            */
/* ========================================================================= */

function makeRng(seed) {
  let s = (seed >>> 0) || 1;
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function makeValueNoise(seed, period = 16) {
  const rng = makeRng(seed);
  const g = new Float32Array(period * period);
  for (let i = 0; i < g.length; i += 1) g[i] = rng();
  const at = (x, y) => g[(((y % period) + period) % period) * period + (((x % period) + period) % period)];
  return (x, y) => {
    const xi = Math.floor(x);
    const yi = Math.floor(y);
    let fx = x - xi;
    let fy = y - yi;
    fx = fx * fx * (3 - 2 * fx);
    fy = fy * fy * (3 - 2 * fy);
    const a = at(xi, yi);
    const b = at(xi + 1, yi);
    const c = at(xi, yi + 1);
    const d = at(xi + 1, yi + 1);
    return a + (b - a) * fx + (c - a) * fy + (a - b - c + d) * fx * fy;
  };
}

function fbm(n, x, y, oct = 4) {
  let a = 0.5;
  let f = 1;
  let s = 0;
  for (let i = 0; i < oct; i += 1) {
    s += a * n(x * f, y * f);
    a *= 0.5;
    f *= 2;
  }
  return s / (1 - Math.pow(0.5, oct));
}

function createCanvas(w, h) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  return c;
}

function canvasTexture(canvas, { srgb = true, repeat = 1 } = {}) {
  const t = new THREE.CanvasTexture(canvas);
  t.wrapS = THREE.RepeatWrapping;
  t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(repeat, repeat);
  t.anisotropy = 4;
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.needsUpdate = true;
  return t;
}

const TEX_SIZE = 512;
const textureSets = new Map();

function bakeSet(key, painter, decorate = null, size = TEX_SIZE) {
  const dC = createCanvas(size, size);
  const bC = createCanvas(size, size);
  const rC = createCanvas(size, size);
  const dX = dC.getContext("2d");
  const bX = bC.getContext("2d");
  const rX = rC.getContext("2d");
  const dI = dX.createImageData(size, size);
  const bI = bX.createImageData(size, size);
  const rI = rX.createImageData(size, size);
  let seed = 0;
  for (let i = 0; i < key.length; i += 1) seed = (seed * 31 + key.charCodeAt(i)) >>> 0;
  const n1 = makeValueNoise(seed + 1, 16);
  const n2 = makeValueNoise(seed + 7, 16);
  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      const u = (x / size) * 16;
      const v = (y / size) * 16;
      const out = painter(u, v, n1, n2, x, y, size);
      const o = (y * size + x) * 4;
      dI.data[o] = Math.max(0, Math.min(255, out[0]));
      dI.data[o + 1] = Math.max(0, Math.min(255, out[1]));
      dI.data[o + 2] = Math.max(0, Math.min(255, out[2]));
      dI.data[o + 3] = 255;
      const h = Math.max(0, Math.min(255, out[3] * 255));
      bI.data[o] = bI.data[o + 1] = bI.data[o + 2] = h;
      bI.data[o + 3] = 255;
      const r = Math.max(0, Math.min(255, out[4] * 255));
      rI.data[o] = rI.data[o + 1] = rI.data[o + 2] = r;
      rI.data[o + 3] = 255;
    }
  }
  dX.putImageData(dI, 0, 0);
  bX.putImageData(bI, 0, 0);
  rX.putImageData(rI, 0, 0);
  if (decorate) decorate(dX, bX, rX, size);
  return {
    map: canvasTexture(dC),
    bumpMap: canvasTexture(bC, { srgb: false }),
    roughnessMap: canvasTexture(rC, { srgb: false })
  };
}

function drawAshlarMortar(d, b, r, s, { rows = 4, cols = 2, seed = 314, lightShift = 18, mortarCol = "rgba(68,62,54,0.62)", mossBottom = false } = {}) {
  const h = s / rows;
  const w = s / cols;
  const rng = makeRng(seed);
  for (let row = 0; row < rows; row += 1) {
    const off = (row % 2) * (w * 0.5);
    for (let col = -1; col <= cols; col += 1) {
      const x = off + col * w;
      const y = row * h;
      const shade = (rng() - 0.5) * lightShift;
      d.fillStyle = shade >= 0 ? `rgba(255,250,240,${shade / 220})` : `rgba(22,24,28,${-shade / 200})`;
      d.fillRect(x + 2, y + 2, w - 4, h - 4);
      const rv = Math.round(138 + rng() * 58);
      r.fillStyle = `rgb(${rv},${rv},${rv})`;
      r.fillRect(x + 3, y + 3, w - 6, h - 6);
      d.strokeStyle = "rgba(255,252,244,0.18)";
      d.lineWidth = 2;
      d.beginPath();
      d.moveTo(x + 2, y + h - 3);
      d.lineTo(x + 2, y + 2);
      d.lineTo(x + w - 3, y + 2);
      d.stroke();
    }
  }
  for (const [ctx, col, lw] of [
    [d, mortarCol, 3.2],
    [b, "#1c1c1c", 4.5],
    [r, "#e2e2e2", 3.5]
  ]) {
    ctx.strokeStyle = col;
    ctx.lineWidth = lw;
    for (let row = 0; row <= rows; row += 1) {
      const y = row * h;
      if (ctx === d && mossBottom && row >= rows - 2) {
        ctx.strokeStyle = "rgba(56,78,44,0.58)";
      }
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(s, y);
      ctx.stroke();
      if (row < rows) {
        const off = (row % 2) * (w * 0.5);
        for (let k = 0; k < cols + 1; k += 1) {
          const x = (off + k * w) % s;
          ctx.beginPath();
          ctx.moveTo(x, y);
          ctx.lineTo(x, y + h);
          ctx.stroke();
        }
      }
    }
  }
}

const PAINTERS = {
  cobble: () =>
    bakeSet(
      "cobble",
      (u, v, n1, n2) => {
        const f = fbm(n1, u * 1.3, v * 1.3, 5);
        const micro = n2(u * 6.5, v * 6.5);
        const warm = fbm(n2, u * 0.7, v * 0.7, 3);
        return [
          114 + f * 36 + warm * 14 + micro * 8,
          115 + f * 34 + warm * 10 + micro * 8,
          118 + f * 32 - warm * 6 + micro * 8,
          0.48 + f * 0.25 + micro * 0.1,
          0.66 + f * 0.18
        ];
      },
      (d, b, r, s) => {
        const rows = 8;
        const cols = 6;
        const ch = s / rows;
        const cw = s / cols;
        const rng = makeRng(1103);
        for (let j = 0; j < rows; j += 1) {
          const off = (j % 2) * (cw * 0.5);
          for (let i = -1; i <= cols; i += 1) {
            const cx = off + i * cw + (rng() - 0.5) * 4;
            const cy = j * ch + (rng() - 0.5) * 3;
            const tint = (rng() - 0.5) * 26;
            const rr = Math.round(120 + tint);
            const gg = Math.round(118 + tint * 0.9);
            const bb = Math.round(115 + tint * 0.8);
            d.fillStyle = `rgba(${rr},${gg},${bb},0.34)`;
            d.beginPath();
            d.roundRect(cx + 3, cy + 3, cw - 6, ch - 6, 8);
            d.fill();
            d.strokeStyle = "rgba(38,40,42,0.72)";
            d.lineWidth = 3.6;
            d.stroke();
            b.fillStyle = "rgba(218,218,218,0.46)";
            b.beginPath();
            b.roundRect(cx + 4, cy + 4, cw - 8, ch - 8, 7);
            b.fill();
            b.strokeStyle = "#181818";
            b.lineWidth = 5;
            b.stroke();
            r.strokeStyle = "#e6e6e6";
            r.lineWidth = 4;
            r.beginPath();
            r.roundRect(cx + 3, cy + 3, cw - 6, ch - 6, 8);
            r.stroke();
          }
        }
      }
    ),
  limestone: () =>
    bakeSet(
      "limestone",
      (u, v, n1, n2) => {
        const f = fbm(n1, u * 0.9, v * 0.9, 5);
        const vein = Math.max(0, fbm(n2, u * 1.4, v * 0.7, 4) - 0.56) * 1.4;
        return [
          196 + f * 22 - vein * 18,
          189 + f * 20 - vein * 15,
          174 + f * 18 - vein * 14,
          0.54 + f * 0.18,
          0.62 + f * 0.16
        ];
      },
      (d, b, r, s) => drawAshlarMortar(d, b, r, s, { rows: 5, cols: 3, seed: 314, mossBottom: true })
    ),
  whiteLimestone: () =>
    bakeSet(
      "whiteLimestone",
      (u, v, n1, n2) => {
        const f = fbm(n1, u * 0.85, v * 0.85, 5);
        const micro = n2(u * 4.5, v * 4.5);
        return [
          224 + f * 18 + micro * 6,
          222 + f * 17 + micro * 6,
          214 + f * 16 + micro * 5,
          0.56 + f * 0.16,
          0.52 + f * 0.16
        ];
      },
      (d, b, r, s) => drawAshlarMortar(d, b, r, s, { rows: 5, cols: 3, seed: 441, mortarCol: "rgba(136,134,126,0.45)" })
    ),
  charredAshlar: () =>
    bakeSet(
      "charredAshlar",
      (u, v, n1, n2, _x, y, s) => {
        const f = fbm(n1, u * 1.1, v * 1.1, 5);
        const soot = Math.max(0, fbm(n2, u * 0.7, v * 0.7, 4) - 0.42) * 1.6;
        const baseSoot = Math.pow(Math.max(0, (y / s - 0.55) / 0.45), 1.3) * 0.45;
        const dark = Math.min(0.75, soot * 0.42 + baseSoot);
        return [
          (124 + f * 28) * (1 - dark) + 28 * dark,
          (118 + f * 24) * (1 - dark) + 26 * dark,
          (114 + f * 22) * (1 - dark) + 25 * dark,
          0.44 + f * 0.28,
          0.78 + f * 0.14
        ];
      },
      (d, b, r, s) => drawAshlarMortar(d, b, r, s, { rows: 6, cols: 3, seed: 591, mortarCol: "rgba(22,18,16,0.72)" })
    ),
  manorStone: () =>
    bakeSet(
      "manorStone",
      (u, v, n1, n2) => {
        const f = fbm(n1, u * 1.0, v * 1.0, 5);
        const moss = Math.max(0, fbm(n2, u * 0.65, v * 0.65, 4) - 0.54) * 2.1;
        return [
          96 + f * 26 - moss * 26,
          104 + f * 26 + moss * 14,
          112 + f * 24 - moss * 22,
          0.46 + f * 0.26,
          0.72 + f * 0.16
        ];
      },
      (d, b, r, s) => drawAshlarMortar(d, b, r, s, { rows: 5, cols: 3, seed: 622, mossBottom: true })
    ),
  sandstone: () =>
    bakeSet(
      "sandstone",
      (u, v, n1, n2) => {
        const f = fbm(n1, u * 0.85, v * 0.85, 5);
        const strata = Math.sin((v * 2.4 + f * 1.8) * Math.PI) * 0.5 + 0.5;
        const grain = n2(u * 7, v * 7);
        return [
          208 + f * 24 - strata * 14 + grain * 8,
          172 + f * 20 - strata * 12 + grain * 6,
          118 + f * 18 - strata * 10 + grain * 5,
          0.5 + strata * 0.18 + f * 0.16,
          0.74 + f * 0.14
        ];
      },
      (d, b, r, s) => drawAshlarMortar(d, b, r, s, { rows: 5, cols: 3, seed: 711, mortarCol: "rgba(116,84,50,0.52)" })
    ),
  basalt: () =>
    bakeSet(
      "basalt",
      (u, v, n1, n2) => {
        const f = fbm(n1, u * 1.25, v * 1.25, 5);
        const crack = Math.pow(1 - Math.min(1, Math.abs(fbm(n2, u * 1.6, v * 1.6, 4) - 0.5) * 5.2), 2.4);
        return [
          42 + f * 22 - crack * 22,
          40 + f * 20 - crack * 20,
          44 + f * 22 - crack * 18,
          0.52 + f * 0.24 - crack * 0.34,
          0.72 + f * 0.18 + crack * 0.14
        ];
      }
    ),
  meadowGrass: () =>
    bakeSet(
      "meadowGrass",
      (u, v, n1, n2) => {
        const f = fbm(n1, u * 1.0, v * 1.0, 5);
        const clover = fbm(n2, u * 2.6, v * 2.6, 4);
        const blade = n2(u * 8.5, v * 8.5);
        return [
          62 + f * 34 + clover * 12 + blade * 8,
          122 + f * 44 + clover * 18 + blade * 10,
          48 + f * 22 + blade * 6,
          0.42 + clover * 0.28 + blade * 0.18,
          0.84 + blade * 0.1
        ];
      },
      (d, b, _r, s) => {
        const rng = makeRng(212);
        d.lineCap = "round";
        for (let i = 0; i < 420; i += 1) {
          const x = rng() * s;
          const y = rng() * s;
          const len = 4 + rng() * 7;
          const tilt = (rng() - 0.5) * 4;
          d.strokeStyle = i % 3 === 0 ? "rgba(138,196,92,0.34)" : "rgba(44,92,38,0.32)";
          d.lineWidth = 1.1;
          d.beginPath();
          d.moveTo(x, y);
          d.lineTo(x + tilt, y - len);
          d.stroke();
          b.strokeStyle = "rgba(210,210,210,0.28)";
          b.lineWidth = 1.2;
          b.beginPath();
          b.moveTo(x, y);
          b.lineTo(x + tilt, y - len);
          b.stroke();
        }
      }
    ),
  gladeMoss: () =>
    bakeSet(
      "gladeMoss",
      (u, v, n1, n2) => {
        const f = fbm(n1, u * 1.1, v * 1.1, 5);
        const spore = Math.max(0, fbm(n2, u * 2.2, v * 2.2, 4) - 0.62) * 2.2;
        return [
          36 + f * 24 + spore * 24,
          68 + f * 34 + spore * 48,
          64 + f * 30 + spore * 56,
          0.4 + f * 0.3,
          0.82 + f * 0.12
        ];
      }
    ),
  jungleSand: () =>
    bakeSet(
      "jungleSand",
      (u, v, n1, n2) => {
        const f = fbm(n1, u * 0.9, v * 0.9, 5);
        const grain = n2(u * 8, v * 8);
        return [
          158 + f * 34 + grain * 10,
          134 + f * 28 + grain * 8,
          96 + f * 20 + grain * 6,
          0.46 + f * 0.22 + grain * 0.12,
          0.86 + grain * 0.08
        ];
      }
    ),
  desertSand: () =>
    bakeSet(
      "desertSand",
      (u, v, n1, n2) => {
        const f = fbm(n1, u * 0.6, v * 0.6, 4);
        const ripple = Math.sin((u * 2.2 + v * 0.7 + f * 2.4) * Math.PI) * 0.5 + 0.5;
        const grain = n2(u * 9, v * 9);
        return [
          216 + ripple * 22 + f * 14,
          184 + ripple * 18 + f * 12,
          126 + ripple * 14 + f * 10,
          0.42 + ripple * 0.34 + grain * 0.08,
          0.78 + (1 - ripple) * 0.14
        ];
      }
    ),
  alpineSnow: () =>
    bakeSet(
      "alpineSnow",
      (u, v, n1, n2) => {
        const drift = fbm(n1, u * 0.55, v * 0.55, 5);
        const crisp = n2(u * 8.5, v * 8.5);
        const glint = crisp > 0.88 ? 16 : 0;
        return [
          224 + drift * 22 + glint,
          234 + drift * 18 + glint,
          246 + drift * 10 + glint,
          0.45 + drift * 0.34 + crisp * 0.06,
          0.56 + drift * 0.2 - (glint > 0 ? 0.25 : 0)
        ];
      }
    ),
  timberPlank: () =>
    bakeSet(
      "timberPlank",
      (u, v, n1, n2) => {
        const warp = fbm(n1, u * 0.25, v * 1.4, 4) * 5;
        const grain = 0.5 + 0.5 * Math.sin((v * 2.2 + warp) * Math.PI);
        const fine = n2(u * 0.9, v * 7);
        const k = grain * 0.65 + fine * 0.35;
        return [112 + k * 46, 76 + k * 32, 46 + k * 20, 0.44 + k * 0.22, 0.68 + (1 - k) * 0.18];
      },
      (d, b, r, s) => {
        const planks = 6;
        const ph = s / planks;
        const rng = makeRng(804);
        for (let i = 0; i < planks; i += 1) {
          const y = i * ph;
          const tint = (rng() - 0.5) * 20;
          d.fillStyle = tint >= 0 ? `rgba(220,175,120,${tint / 210})` : `rgba(42,24,12,${-tint / 200})`;
          d.fillRect(0, y + 2, s, ph - 4);
          d.strokeStyle = "rgba(32,20,10,0.72)";
          d.lineWidth = 2.8;
          d.beginPath();
          d.moveTo(0, y);
          d.lineTo(s, y);
          d.stroke();
          b.strokeStyle = "#181818";
          b.lineWidth = 4;
          b.beginPath();
          b.moveTo(0, y);
          b.lineTo(s, y);
          b.stroke();
          r.strokeStyle = "#dcdcdc";
          r.lineWidth = 3;
          r.beginPath();
          r.moveTo(0, y);
          r.lineTo(s, y);
          r.stroke();
          for (const nx of [s * 0.12, s * 0.5, s * 0.88]) {
            d.fillStyle = "rgba(44,46,50,0.75)";
            d.beginPath();
            d.arc(nx, y + ph * 0.5, 3, 0, Math.PI * 2);
            d.fill();
          }
        }
      }
    ),
  nordicTimber: () =>
    bakeSet(
      "nordicTimber",
      (u, v, n1, n2) => {
        const warp = fbm(n1, u * 0.3, v * 1.2, 4) * 5;
        const grain = 0.5 + 0.5 * Math.sin((v * 2.0 + warp) * Math.PI);
        const fine = n2(u * 1.1, v * 6.5);
        const k = grain * 0.6 + fine * 0.4;
        return [82 + k * 38, 56 + k * 26, 38 + k * 18, 0.42 + k * 0.24, 0.72 + (1 - k) * 0.16];
      },
      (d, b, r, s) => {
        const planks = 6;
        const ph = s / planks;
        for (let i = 0; i <= planks; i += 1) {
          const y = i * ph;
          d.strokeStyle = "rgba(22,16,12,0.75)";
          d.lineWidth = 3;
          d.beginPath();
          d.moveTo(0, y);
          d.lineTo(s, y);
          d.stroke();
          b.strokeStyle = "#161616";
          b.lineWidth = 4.2;
          b.beginPath();
          b.moveTo(0, y);
          b.lineTo(s, y);
          b.stroke();
          r.strokeStyle = "#d8d8d8";
          r.lineWidth = 3;
          r.beginPath();
          r.moveTo(0, y);
          r.lineTo(s, y);
          r.stroke();
        }
      }
    ),
  oakBark: () =>
    bakeSet("oakBark", (u, v, n1, n2) => {
      const f = fbm(n1, u * 2.4, v * 0.65, 5);
      const ridge = Math.pow(0.5 + 0.5 * Math.sin((u * 3.2 + f * 1.6) * Math.PI), 1.6);
      const micro = n2(u * 7, v * 2.4);
      return [
        68 + ridge * 32 + micro * 10,
        52 + ridge * 24 + micro * 8,
        38 + ridge * 16 + micro * 6,
        0.3 + ridge * 0.5 + micro * 0.14,
        0.86 + (1 - ridge) * 0.1
      ];
    }),
  palmBark: () =>
    bakeSet("palmBark", (u, v, n1, n2) => {
      const f = fbm(n1, u * 1.2, v * 0.7, 4);
      const fiber = n2(u * 6.5, v * 1.4);
      const ringWave = Math.pow(0.5 + 0.5 * Math.sin((v * 2.6 + f * 0.8) * Math.PI * 2), 2.1);
      return [
        98 + f * 28 - ringWave * 24 + fiber * 12,
        78 + f * 22 - ringWave * 20 + fiber * 10,
        56 + f * 16 - ringWave * 16 + fiber * 8,
        0.38 + ringWave * 0.44 + fiber * 0.14,
        0.82 + (1 - ringWave) * 0.12
      ];
    }),
  topiaryHedge: () =>
    bakeSet(
      "topiaryHedge",
      (u, v, n1, n2) => {
        const f = fbm(n1, u * 1.8, v * 1.8, 5);
        const leaf = fbm(n2, u * 4.5, v * 4.5, 3);
        return [
          36 + f * 26 + leaf * 16,
          88 + f * 38 + leaf * 24,
          38 + f * 20 + leaf * 12,
          0.32 + leaf * 0.48 + f * 0.18,
          0.78 + leaf * 0.14
        ];
      },
      (d, b, _r, s) => {
        const rng = makeRng(912);
        for (let i = 0; i < 650; i += 1) {
          const x = rng() * s;
          const y = rng() * s;
          const rad = 2.5 + rng() * 4.5;
          d.fillStyle = i % 2 === 0 ? "rgba(74,142,66,0.38)" : "rgba(26,64,28,0.4)";
          d.beginPath();
          d.ellipse(x, y, rad, rad * 0.65, rng() * Math.PI, 0, Math.PI * 2);
          d.fill();
          b.fillStyle = i % 2 === 0 ? "rgba(224,224,224,0.38)" : "rgba(72,72,72,0.35)";
          b.beginPath();
          b.ellipse(x, y, rad, rad * 0.65, 0, 0, Math.PI * 2);
          b.fill();
        }
      }
    ),
  terracotta: () =>
    bakeSet("terracotta", (u, v, n1, n2) => {
      const f = fbm(n1, u * 1.0, v * 1.0, 5);
      const pore = n2(u * 8, v * 8);
      return [176 + f * 30 - (1 - pore) * 8, 92 + f * 22 - (1 - pore) * 6, 58 + f * 15, 0.48 + f * 0.24, 0.78 + f * 0.12];
    }),
  marble: () =>
    bakeSet("marble", (u, v, n1, n2) => {
      const w = fbm(n1, u * 0.55, v * 0.55, 4);
      const vein = Math.pow(1 - Math.min(1, Math.abs(Math.sin((u * 0.55 + v * 0.35 + w * 2.2) * Math.PI)) * 2.4), 2.4);
      const fine = n2(u * 3, v * 3) * 0.08;
      return [226 - vein * 54 + fine * 30, 222 - vein * 42 + fine * 28, 214 - vein * 48 + fine * 24, 0.58 - vein * 0.08 + fine, 0.24 + vein * 0.2];
    }),
  wroughtIron: () =>
    bakeSet("wroughtIron", (u, v, n1, n2) => {
      const f = fbm(n1, u * 1.2, v * 1.2, 5);
      const micro = n2(u * 6, v * 6);
      return [34 + f * 18 + micro * 6, 38 + f * 18 + micro * 6, 44 + f * 20 + micro * 6, 0.46 + f * 0.2, 0.36 + f * 0.2];
    }),
  brass: () =>
    bakeSet("brass", (u, v, n1, n2) => {
      const brush = n1(u * 0.35, v * 14) * 0.55 + n2(u * 1.8, v * 28) * 0.45;
      const k = 0.8 + brush * 0.25;
      return [212 * k, 168 * k, 78 * k, 0.52 + brush * 0.14, 0.25 + brush * 0.16];
    }),
  stripedWarm: () =>
    bakeSet(
      "stripedWarm",
      (u, v, n1) => {
        const weave = n1(u * 12, v * 12) * 14;
        const stripe = Math.floor(u * 0.75) % 2 === 0;
        return stripe ? [198 + weave, 58 + weave, 46 + weave, 0.48, 0.82] : [244 - weave, 232 - weave, 206 - weave, 0.54, 0.84];
      }
    ),
  stripedCool: () =>
    bakeSet(
      "stripedCool",
      (u, v, n1) => {
        const weave = n1(u * 12, v * 12) * 14;
        const stripe = Math.floor(u * 0.75) % 2 === 0;
        return stripe ? [34 + weave, 118 + weave, 152 + weave, 0.48, 0.82] : [242 - weave, 226 - weave, 188 - weave, 0.54, 0.84];
      }
    )
};

export function getTextureSet(name) {
  if (!textureSets.has(name)) {
    const fn = PAINTERS[name] || PAINTERS.limestone;
    textureSets.set(name, fn());
  }
  return textureSets.get(name);
}

const SURFACE_PROPS = {
  cobble: { metalness: 0.03, roughness: 0.78, bumpScale: 0.9 },
  limestone: { metalness: 0.02, roughness: 0.72, bumpScale: 0.65 },
  whiteLimestone: { metalness: 0.02, roughness: 0.64, bumpScale: 0.55 },
  charredAshlar: { metalness: 0.03, roughness: 0.86, bumpScale: 1.05 },
  manorStone: { metalness: 0.03, roughness: 0.8, bumpScale: 0.9 },
  sandstone: { metalness: 0.02, roughness: 0.8, bumpScale: 0.85 },
  basalt: { metalness: 0.04, roughness: 0.78, bumpScale: 1.2 },
  meadowGrass: { metalness: 0, roughness: 0.88, bumpScale: 0.7 },
  gladeMoss: { metalness: 0, roughness: 0.86, bumpScale: 0.85 },
  jungleSand: { metalness: 0, roughness: 0.9, bumpScale: 0.8 },
  desertSand: { metalness: 0, roughness: 0.84, bumpScale: 0.75 },
  alpineSnow: { metalness: 0.02, roughness: 0.58, bumpScale: 0.45 },
  timberPlank: { metalness: 0.03, roughness: 0.74, bumpScale: 0.75 },
  nordicTimber: { metalness: 0.03, roughness: 0.76, bumpScale: 0.8 },
  oakBark: { metalness: 0, roughness: 0.9, bumpScale: 1.25 },
  palmBark: { metalness: 0, roughness: 0.88, bumpScale: 1.2 },
  topiaryHedge: { metalness: 0, roughness: 0.84, bumpScale: 1.1 },
  terracotta: { metalness: 0.02, roughness: 0.78, bumpScale: 0.7 },
  marble: { metalness: 0.06, roughness: 0.24, bumpScale: 0.24 },
  wroughtIron: { metalness: 0.76, roughness: 0.4, bumpScale: 0.48 },
  brass: { metalness: 0.88, roughness: 0.3, bumpScale: 0.36 },
  stripedWarm: { metalness: 0, roughness: 0.85, bumpScale: 0.3 },
  stripedCool: { metalness: 0, roughness: 0.85, bumpScale: 0.3 }
};

const arenaMats = new Map();

export function getArenaMaterial(name, extra = null) {
  const key = `${name}|${extra ? JSON.stringify(extra) : ""}`;
  if (arenaMats.has(key)) return arenaMats.get(key);
  const set = getTextureSet(name);
  const props = SURFACE_PROPS[name] || SURFACE_PROPS.limestone;
  const mat = new THREE.MeshStandardMaterial({
    map: set.map,
    bumpMap: set.bumpMap,
    roughnessMap: set.roughnessMap,
    bumpScale: props.bumpScale,
    metalness: props.metalness,
    roughness: props.roughness,
    ...(extra || {})
  });
  mat.userData.shared = true;
  arenaMats.set(key, mat);
  return mat;
}

let waterCausticSet = null;
export function getWaterCausticSet() {
  if (waterCausticSet) return waterCausticSet;
  const s = 512;
  const c = createCanvas(s, s);
  const bc = createCanvas(s, s);
  const x = c.getContext("2d");
  const bx = bc.getContext("2d");
  const img = x.createImageData(s, s);
  const bImg = bx.createImageData(s, s);
  const n1 = makeValueNoise(9101, 16);
  const n2 = makeValueNoise(9209, 16);
  for (let py = 0; py < s; py += 1) {
    for (let px = 0; px < s; px += 1) {
      const u = (px / s) * 16;
      const v = (py / s) * 16;
      const w1 = n1(u, v);
      const w2 = n2(u * 2 + 1.3, v * 2 + 0.7);
      const rA = Math.pow(1 - Math.min(1, Math.abs(w1 - 0.5) * 3.4), 2.4);
      const rB = Math.pow(1 - Math.min(1, Math.abs(w2 - 0.5) * 3.2), 2.2);
      const caustic = Math.min(1, rA * 0.68 + rB * 0.52);
      const o = (py * s + px) * 4;
      img.data[o] = Math.round(32 + caustic * 185);
      img.data[o + 1] = Math.round(132 + caustic * 115);
      img.data[o + 2] = Math.round(160 + caustic * 92);
      img.data[o + 3] = Math.round(190 + caustic * 62);
      const bh = Math.round((0.5 + (w1 - 0.5) * 0.6 + (w2 - 0.5) * 0.4) * 255);
      bImg.data[o] = bImg.data[o + 1] = bImg.data[o + 2] = bh;
      bImg.data[o + 3] = 255;
    }
  }
  x.putImageData(img, 0, 0);
  bx.putImageData(bImg, 0, 0);
  waterCausticSet = {
    map: canvasTexture(c, { srgb: true, repeat: 4 }),
    bumpMap: canvasTexture(bc, { srgb: false, repeat: 5 })
  };
  return waterCausticSet;
}

export function createAnimatedWaterMaterial({ colorHex = "#2d8fa8", opacity = 0.84, repeat = 4 } = {}) {
  const base = getWaterCausticSet();
  const map = base.map.clone();
  const bumpMap = base.bumpMap.clone();
  map.repeat.set(repeat, repeat);
  bumpMap.repeat.set(repeat * 1.4, repeat * 1.4);
  map.needsUpdate = true;
  bumpMap.needsUpdate = true;
  return new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(colorHex),
    map,
    bumpMap,
    bumpScale: 0.14,
    roughness: 0.12,
    metalness: 0.08,
    clearcoat: 0.85,
    clearcoatRoughness: 0.12,
    reflectivity: 0.92,
    transparent: true,
    opacity,
    envMapIntensity: 1.5
  });
}

/**
 * World/meter-scale box (triplanar) UV projection so walls, curbs, bridge planks,
 * ramparts, docks, market stalls, cliff blocks, and terrain borders never stretch.
 */
export function applyWorldBoxUVs(geometry, metersPerTile = 1.8) {
  const g = geometry.index ? geometry.toNonIndexed() : geometry;
  if (!g.attributes.normal) g.computeVertexNormals();
  const pos = g.attributes.position;
  const nor = g.attributes.normal;
  const uv = new Float32Array(pos.count * 2);
  const inv = 1 / Math.max(0.05, metersPerTile);
  for (let i = 0; i < pos.count; i += 1) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const ax = Math.abs(nor.getX(i));
    const ay = Math.abs(nor.getY(i));
    const az = Math.abs(nor.getZ(i));
    let u;
    let v;
    if (ay >= ax && ay >= az) {
      u = x * inv;
      v = z * inv;
    } else if (ax >= az) {
      u = z * inv;
      v = y * inv;
    } else {
      u = x * inv;
      v = y * inv;
    }
    uv[i * 2] = u;
    uv[i * 2 + 1] = v;
  }
  g.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
  if (g !== geometry) geometry.dispose();
  return g;
}

/* ========================================================================= */
/* High-Craft Parametric Geometry Builders (Zero Crude Primitives)           */
/* ========================================================================= */

function makeBeveledBoxGeo(w, h, d, bevel = 0.04, metersPerTile = 1.8) {
  const shape = new THREE.Shape();
  const hw = Math.max(0.04, w * 0.5 - bevel);
  const hh = Math.max(0.04, h * 0.5 - bevel);
  shape.moveTo(-hw, -hh);
  shape.lineTo(hw, -hh);
  shape.lineTo(hw, hh);
  shape.lineTo(-hw, hh);
  shape.closePath();
  const depth = Math.max(0.04, d - bevel * 2);
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelThickness: bevel,
    bevelSize: bevel,
    bevelSegments: 2,
    curveSegments: 2
  });
  geo.translate(0, 0, -depth * 0.5);
  return applyWorldBoxUVs(geo, metersPerTile);
}

function makeTaperedCurveTrunkGeo(pts, rBottom = 0.34, rTop = 0.1, radialSeg = 10, tubularSeg = 14) {
  const curve = new THREE.CatmullRomCurve3(pts.map(([x, y, z]) => new THREE.Vector3(x, y, z)));
  const geo = new THREE.TubeGeometry(curve, tubularSeg, 1, radialSeg, false);
  const pos = geo.attributes.position;
  const ringCount = radialSeg + 1;
  const center = new THREE.Vector3();
  const v = new THREE.Vector3();
  for (let i = 0; i <= tubularSeg; i += 1) {
    const t = i / tubularSeg;
    curve.getPointAt(t, center);
    const rad = rBottom + (rTop - rBottom) * Math.pow(t, 0.82);
    for (let j = 0; j < ringCount; j += 1) {
      const idx = i * ringCount + j;
      v.fromBufferAttribute(pos, idx).sub(center).multiplyScalar(rad).add(center);
      pos.setXYZ(idx, v.x, v.y, v.z);
    }
  }
  geo.computeVertexNormals();
  return applyWorldBoxUVs(geo, 1.4);
}

function makeDisplacedBoulderGeo(seed = 1, rx = 1, ry = 0.75, rz = 0.9, detail = 2) {
  const g = new THREE.IcosahedronGeometry(1, detail);
  const n = makeValueNoise(seed * 41 + 9, 16);
  const pos = g.attributes.position;
  const v = new THREE.Vector3();
  for (let i = 0; i < pos.count; i += 1) {
    v.fromBufferAttribute(pos, i);
    const d = 0.78 + fbm(n, v.x * 1.9 + 3, v.z * 1.9 + v.y * 1.3 + 3, 3) * 0.44;
    v.multiplyScalar(d);
    v.x *= rx;
    v.y *= ry;
    v.z *= rz;
    if (v.y < -ry * 0.35) v.y = -ry * 0.35;
    pos.setXYZ(i, v.x, v.y, v.z);
  }
  const nonIdx = g.toNonIndexed();
  g.dispose();
  nonIdx.computeVertexNormals();
  return applyWorldBoxUVs(nonIdx, 1.5);
}

export function buildCrystalClusterGeo(seed = 1, count = 5, scale = 1) {
  const rng = makeRng(seed * 97 + 13);
  const parts = [];
  for (let i = 0; i < count; i += 1) {
    const main = i === 0;
    const rad = (main ? 0.18 : 0.09 + rng() * 0.08) * scale;
    const sh = (main ? 0.85 : 0.38 + rng() * 0.42) * scale;
    const tip = (main ? 0.32 : 0.14 + rng() * 0.16) * scale;
    const shaft = new THREE.CylinderGeometry(rad * 0.82, rad, sh, 6, 1, false).translate(0, sh * 0.5, 0);
    const cone = new THREE.ConeGeometry(rad * 0.82, tip, 6, 1, false).translate(0, sh + tip * 0.5, 0);
    const merged = mergeGeometries([shaft.toNonIndexed(), cone.toNonIndexed()], false);
    shaft.dispose();
    cone.dispose();
    const ang = (i / Math.max(1, count - 1)) * Math.PI * 2 + rng() * 0.4;
    const tilt = main ? 0.06 + rng() * 0.08 : 0.24 + rng() * 0.36;
    const off = main ? 0 : (0.12 + rng() * 0.15) * scale;
    merged.rotateY(rng() * Math.PI);
    merged.rotateX(tilt);
    merged.rotateY(ang);
    merged.translate(Math.cos(ang) * off, -0.04 * scale, Math.sin(ang) * off);
    parts.push(merged);
  }
  const cluster = mergeGeometries(parts, false);
  parts.forEach((p) => p.dispose());
  cluster.computeVertexNormals();
  return cluster;
}

export function buildTieredFountain({ stoneMat = null, radius = 2.6, waterHex = "#349ab8" } = {}) {
  const mat = stoneMat || getArenaMaterial("limestone");
  const grp = new THREE.Group();
  const basePts = [
    [radius, 0], [radius, 0.42], [radius * 0.96, 0.52], [radius * 0.84, 0.52],
    [radius * 0.82, 0.2], [0.5, 0.2], [0.46, 0.95], [1.18, 1.05], [1.22, 1.24],
    [1.06, 1.24], [1.02, 1.12], [0.28, 1.12], [0.22, 1.85], [0.55, 1.92],
    [0.58, 2.08], [0.45, 2.08], [0.16, 2.0], [0.12, 2.45], [0, 2.58]
  ].map(([x, y]) => new THREE.Vector2(x, y));
  const basinGeo = applyWorldBoxUVs(new THREE.LatheGeometry(basePts, 28), 1.6);
  const basin = new THREE.Mesh(basinGeo, mat);
  basin.castShadow = true;
  basin.receiveShadow = true;
  grp.add(basin);

  const waterMat = createAnimatedWaterMaterial({ colorHex: waterHex, opacity: 0.86, repeat: 2 });
  const w1 = new THREE.Mesh(new THREE.CylinderGeometry(radius * 0.82, radius * 0.82, 0.04, 24), waterMat);
  w1.position.y = 0.43;
  const w2 = new THREE.Mesh(new THREE.CylinderGeometry(1.04, 1.04, 0.04, 20), waterMat);
  w2.position.y = 1.18;
  grp.add(w1, w2);

  // Parabolic rising water jet plumes
  const drops = [];
  const dropGeo = new THREE.SphereGeometry(0.055, 8, 6);
  const dropMat = new THREE.MeshStandardMaterial({
    color: 0xdff6ff,
    emissive: 0x38bdf8,
    emissiveIntensity: 0.35,
    roughness: 0.12,
    transparent: true,
    opacity: 0.85
  });
  for (let i = 0; i < 18; i += 1) {
    const m = new THREE.Mesh(dropGeo, dropMat);
    grp.add(m);
    drops.push({ mesh: m, phase: i / 18, ang: (i / 18) * Math.PI * 2 });
  }

  return {
    group: grp,
    update(dt, t) {
      waterMat.map.offset.x = (t * 0.06) % 1;
      waterMat.map.offset.y = (t * 0.04) % 1;
      waterMat.bumpMap.offset.x = (-t * 0.08) % 1;
      for (const d of drops) {
        const u = (t * 1.1 + d.phase) % 1;
        const r = u * 0.82;
        const h = 2.55 + Math.sin(u * Math.PI) * 0.9 - u * 1.4;
        d.mesh.position.set(Math.cos(d.ang) * r, h, Math.sin(d.ang) * r);
        d.mesh.scale.setScalar(0.75 + Math.sin(u * Math.PI) * 0.5);
      }
    }
  };
}

export function buildStoneArchway({ width = 4.6, height = 4.2, depth = 1.1, stoneMat = null, portcullis = false, gothic = false } = {}) {
  const mat = stoneMat || getArenaMaterial("limestone");
  const grp = new THREE.Group();
  const pillarW = 0.85;
  const openHalf = width * 0.5 - pillarW;
  const springY = height - openHalf - 0.5;

  const pillarGeo = makeBeveledBoxGeo(pillarW, springY, depth, 0.04, 1.5);
  for (const sx of [-1, 1]) {
    const p = new THREE.Mesh(pillarGeo, mat);
    p.position.set(sx * (width * 0.5 - pillarW * 0.5), springY * 0.5, 0);
    p.castShadow = true;
    p.receiveShadow = true;
    grp.add(p);
  }

  // Beveled extruded arch span
  const archShape = new THREE.Shape();
  const outerR = width * 0.5;
  const innerR = openHalf;
  if (gothic) {
    archShape.moveTo(-outerR, 0);
    archShape.lineTo(-outerR, outerR * 0.72);
    archShape.quadraticCurveTo(-outerR * 0.55, outerR * 1.12, 0, outerR * 1.24);
    archShape.quadraticCurveTo(outerR * 0.55, outerR * 1.12, outerR, outerR * 0.72);
    archShape.lineTo(outerR, 0);
    archShape.lineTo(innerR, 0);
    archShape.quadraticCurveTo(innerR * 0.55, innerR * 0.86, 0, innerR * 1.02);
    archShape.quadraticCurveTo(-innerR * 0.55, innerR * 0.86, -innerR, 0);
    archShape.closePath();
  } else {
    archShape.absarc(0, 0, outerR, 0, Math.PI, false);
    archShape.lineTo(-innerR, 0);
    archShape.absarc(0, 0, innerR, Math.PI, 0, true);
    archShape.closePath();
  }
  const archGeo = applyWorldBoxUVs(
    new THREE.ExtrudeGeometry(archShape, { depth: depth - 0.06, bevelEnabled: true, bevelThickness: 0.03, bevelSize: 0.03, bevelSegments: 2, curveSegments: 14 }),
    1.5
  );
  archGeo.translate(0, 0, -(depth - 0.06) * 0.5);
  const arch = new THREE.Mesh(archGeo, mat);
  arch.position.y = springY;
  arch.castShadow = true;
  arch.receiveShadow = true;
  grp.add(arch);

  // Carved keystone & battlement coping
  const key = new THREE.Mesh(makeBeveledBoxGeo(0.55, 0.7, depth + 0.14, 0.03, 1.2), mat);
  key.position.set(0, springY + (gothic ? outerR * 1.12 : outerR - 0.25), 0);
  key.castShadow = true;
  grp.add(key);

  if (portcullis) {
    const ironMat = getArenaMaterial("wroughtIron");
    const barGeo = new THREE.CylinderGeometry(0.038, 0.038, height * 0.58, 8);
    const barCount = Math.max(3, Math.floor((innerR * 2) / 0.48));
    for (let i = 0; i < barCount; i += 1) {
      const bx = -innerR + 0.3 + (i / Math.max(1, barCount - 1)) * (innerR * 2 - 0.6);
      const b = new THREE.Mesh(barGeo, ironMat);
      b.position.set(bx, height * 0.68, 0);
      b.castShadow = true;
      grp.add(b);
    }
    const crossGeo = new THREE.CylinderGeometry(0.035, 0.035, innerR * 2, 8).rotateZ(Math.PI / 2);
    for (const cy of [height * 0.45, height * 0.65]) {
      const c = new THREE.Mesh(crossGeo, ironMat);
      c.position.y = cy;
      grp.add(c);
    }
  }
  return grp;
}

export function buildSplineTree({ kind = "oak", seed = 1, height = 5.4, snowCap = false } = {}) {
  const grp = new THREE.Group();
  const rng = makeRng(seed * 73 + 17);
  const barkMat = getArenaMaterial(kind === "palm" ? "palmBark" : "oakBark");

  if (kind === "palm") {
    const leanX = (rng() - 0.5) * 1.2;
    const leanZ = (rng() - 0.5) * 1.2;
    const trunkGeo = makeTaperedCurveTrunkGeo(
      [[0, 0, 0], [leanX * 0.3, height * 0.35, leanZ * 0.3], [leanX * 0.75, height * 0.72, leanZ * 0.75], [leanX, height, leanZ]],
      0.24,
      0.11,
      9,
      14
    );
    const trunk = new THREE.Mesh(trunkGeo, barkMat);
    trunk.castShadow = true;
    trunk.receiveShadow = true;
    grp.add(trunk);

    const frondMat = new THREE.MeshStandardMaterial({ color: 0x3f8f3b, roughness: 0.68, side: THREE.DoubleSide });
    const frondShape = new THREE.Shape();
    frondShape.moveTo(0, 0);
    frondShape.quadraticCurveTo(0.42, 0.95, 0.14, 2.25);
    frondShape.lineTo(0, 2.55);
    frondShape.lineTo(-0.14, 2.25);
    frondShape.quadraticCurveTo(-0.42, 0.95, 0, 0);
    const frondGeo = new THREE.ShapeGeometry(frondShape, 8);
    // Arch frond gracefully downward
    const fp = frondGeo.attributes.position;
    for (let i = 0; i < fp.count; i += 1) {
      const y = fp.getY(i);
      const t = y / 2.55;
      fp.setZ(i, -t * t * 0.95);
    }
    frondGeo.computeVertexNormals();
    const crown = new THREE.Group();
    crown.position.set(leanX, height - 0.05, leanZ);
    for (let i = 0; i < 8; i += 1) {
      const f = new THREE.Mesh(frondGeo, frondMat);
      f.rotation.y = (i / 8) * Math.PI * 2 + (rng() - 0.5) * 0.2;
      f.rotation.x = 0.85 + (i % 2) * 0.25;
      f.castShadow = true;
      crown.add(f);
    }
    grp.add(crown);
    return { group: grp, canopy: crown };
  }

  const trunkPts = [[0, 0, 0], [(rng() - 0.5) * 0.35, height * 0.32, (rng() - 0.5) * 0.35], [(rng() - 0.5) * 0.45, height * 0.62, (rng() - 0.5) * 0.45]];
  const trunk = new THREE.Mesh(makeTaperedCurveTrunkGeo(trunkPts, kind === "buttress" ? 0.95 : 0.32, kind === "buttress" ? 0.55 : 0.16, 10, 12), barkMat);
  trunk.castShadow = true;
  trunk.receiveShadow = true;
  grp.add(trunk);

  // Flared root buttresses for large oaks / giant canopy trees
  const rootCount = kind === "buttress" ? 5 : 3;
  for (let i = 0; i < rootCount; i += 1) {
    const a = (i / rootCount) * Math.PI * 2 + rng() * 0.3;
    const rootSpan = kind === "buttress" ? 1.85 : 0.72;
    const rootH = kind === "buttress" ? 1.8 : 0.65;
    const rMesh = new THREE.Mesh(
      makeTaperedCurveTrunkGeo([[Math.cos(a) * rootSpan, 0, Math.sin(a) * rootSpan], [Math.cos(a) * (rootSpan * 0.45), rootH * 0.55, Math.sin(a) * (rootSpan * 0.45)], [0, rootH, 0]], kind === "buttress" ? 0.34 : 0.13, 0.08, 7, 8),
      barkMat
    );
    rMesh.castShadow = true;
    grp.add(rMesh);
  }

  // Primary crooked limbs
  const limbCount = kind === "dead" ? 4 : 3;
  const topOrigin = trunkPts[trunkPts.length - 1];
  for (let i = 0; i < limbCount; i += 1) {
    const a = (i / limbCount) * Math.PI * 2 + rng() * 0.5;
    const reach = (kind === "dead" ? 1.45 : 1.15) + rng() * 0.4;
    const endY = topOrigin[1] + (kind === "dead" ? 1.1 : 1.0) + rng() * 0.5;
    const limb = new THREE.Mesh(
      makeTaperedCurveTrunkGeo(
        [topOrigin, [topOrigin[0] + Math.cos(a) * reach * 0.5, topOrigin[1] + 0.6, topOrigin[2] + Math.sin(a) * reach * 0.5], [topOrigin[0] + Math.cos(a) * reach, endY, topOrigin[2] + Math.sin(a) * reach]],
        0.15,
        0.04,
        7,
        8
      ),
      barkMat
    );
    limb.castShadow = true;
    grp.add(limb);
  }

  if (kind === "dead") {
    return { group: grp, canopy: null };
  }

  const canopy = new THREE.Group();
  canopy.position.set(topOrigin[0], topOrigin[1] + 0.65, topOrigin[2]);
  grp.add(canopy);

  if (kind === "pine") {
    const pineMat = new THREE.MeshStandardMaterial({ color: 0x264e36, roughness: 0.82, bumpMap: getTextureSet("topiaryHedge").bumpMap, bumpScale: 0.65 });
    const snowMat = snowCap ? getArenaMaterial("alpineSnow") : null;
    for (let t = 0; t < 4; t += 1) {
      const r = 1.65 - t * 0.32;
      const tierPts = [
        [0, 1.35, 0], [r * 0.42, 0.85, 0], [r * 0.78, 0.42, 0], [r, 0.05, 0], [r * 0.92, -0.05, 0], [0, 0.12, 0]
      ].map(([x, y]) => new THREE.Vector2(x, y));
      const tierGeo = applyWorldBoxUVs(new THREE.LatheGeometry(tierPts, 14), 1.4);
      const tier = new THREE.Mesh(tierGeo, pineMat);
      tier.position.y = t * 0.95 - 0.3;
      tier.castShadow = true;
      tier.receiveShadow = true;
      canopy.add(tier);
      if (snowMat) {
        const capPts = [[0, 1.38, 0], [r * 0.42, 0.88, 0], [r * 0.74, 0.47, 0], [r * 0.56, 0.4, 0], [0, 0.95, 0]].map(([x, y]) => new THREE.Vector2(x, y));
        const cap = new THREE.Mesh(applyWorldBoxUVs(new THREE.LatheGeometry(capPts, 12), 1.4), snowMat);
        cap.position.y = tier.position.y;
        canopy.add(cap);
      }
    }
    return { group: grp, canopy };
  }

  const leafHex = kind === "willow" ? 0x4b7f52 : kind === "buttress" ? 0x34743e : 0x3e8037;
  const leafMat = new THREE.MeshStandardMaterial({
    color: leafHex,
    roughness: 0.76,
    bumpMap: getTextureSet("topiaryHedge").bumpMap,
    bumpScale: 0.55
  });
  const lobeCount = kind === "buttress" ? 7 : 5;
  for (let i = 0; i < lobeCount; i += 1) {
    const a = (i / lobeCount) * Math.PI * 2 + rng() * 0.4;
    const rad = i === 0 ? 1.45 : 1.05 + rng() * 0.35;
    const lobeGeo = makeDisplacedBoulderGeo(seed * 13 + i, rad, rad * 0.72, rad, 2);
    const lobe = new THREE.Mesh(lobeGeo, leafMat);
    if (i > 0) {
      lobe.position.set(Math.cos(a) * 0.95, (rng() - 0.3) * 0.55, Math.sin(a) * 0.95);
    } else {
      lobe.position.y = 0.55;
    }
    lobe.castShadow = true;
    lobe.receiveShadow = true;
    canopy.add(lobe);
  }

  // Translucent swaying leaf-curtain ribbons for Whispering Willow Manor
  const curtains = [];
  if (kind === "willow") {
    const curtainMat = new THREE.MeshStandardMaterial({
      color: 0x6ea86c,
      roughness: 0.72,
      transparent: true,
      opacity: 0.78,
      side: THREE.DoubleSide
    });
    const stripGeo = new THREE.PlaneGeometry(0.45, 2.75, 2, 6);
    stripGeo.translate(0, -1.35, 0);
    for (let i = 0; i < 16; i += 1) {
      const a = (i / 16) * Math.PI * 2 + rng() * 0.2;
      const dist = 1.45 + (i % 2) * 0.35;
      const s = new THREE.Mesh(stripGeo, curtainMat);
      s.position.set(Math.cos(a) * dist, 0.35, Math.sin(a) * dist);
      s.rotation.y = a + Math.PI * 0.5;
      canopy.add(s);
      curtains.push({ mesh: s, phase: rng() * Math.PI * 2 });
    }
  }
  return { group: grp, canopy, curtains };
}

function buildGiantToadstool({ colorKind = "cyan", scale = 1, seed = 1 } = {}) {
  const grp = new THREE.Group();
  const palette = {
    cyan: { cap: "#155e75", glow: "#22d3ee", spots: "#a5f3fc" },
    magenta: { cap: "#831843", glow: "#f472b6", spots: "#fbcfe8" },
    violet: { cap: "#4c1d95", glow: "#a78bfa", spots: "#ddd6fe" }
  }[colorKind] || { cap: "#155e75", glow: "#22d3ee", spots: "#a5f3fc" };

  const rng = makeRng(seed * 37);
  const stemH = 2.6 * scale;
  const lean = (rng() - 0.5) * 0.55 * scale;
  const stemGeo = makeTaperedCurveTrunkGeo([[0, 0, 0], [lean * 0.4, stemH * 0.5, -lean * 0.25], [lean, stemH, 0]], 0.26 * scale, 0.16 * scale, 10, 12);
  const stemMat = new THREE.MeshStandardMaterial({ color: 0xdbeafe, roughness: 0.65 });
  const stem = new THREE.Mesh(stemGeo, stemMat);
  stem.castShadow = true;
  grp.add(stem);

  const capPts = [
    [0, 0.82 * scale], [0.55 * scale, 0.78 * scale], [1.15 * scale, 0.48 * scale],
    [1.48 * scale, 0.1 * scale], [1.44 * scale, 0], [0.22 * scale, 0.08 * scale]
  ].map(([x, y]) => new THREE.Vector2(x, y));
  const capGeo = applyWorldBoxUVs(new THREE.LatheGeometry(capPts, 24), 1.4);
  const capMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(palette.cap),
    emissive: new THREE.Color(palette.glow),
    emissiveIntensity: 0.55,
    roughness: 0.42
  });
  const cap = new THREE.Mesh(capGeo, capMat);
  cap.position.set(lean, stemH - 0.12 * scale, 0);
  cap.castShadow = true;
  grp.add(cap);

  // Glowing gill ring & spots (triggers selective UnrealBloomPass)
  const glowMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(palette.spots),
    emissive: new THREE.Color(palette.glow),
    emissiveIntensity: 1.55,
    roughness: 0.25
  });
  const gillRing = new THREE.Mesh(new THREE.CylinderGeometry(1.36 * scale, 0.24 * scale, 0.06 * scale, 20), glowMat);
  gillRing.position.set(lean, stemH - 0.12 * scale, 0);
  grp.add(gillRing);

  const spotGeo = new THREE.SphereGeometry(0.14 * scale, 8, 6);
  for (let i = 0; i < 7; i += 1) {
    const a = (i / 7) * Math.PI * 2 + rng() * 0.4;
    const r = (0.45 + rng() * 0.65) * scale;
    const sp = new THREE.Mesh(spotGeo, glowMat);
    sp.scale.set(1.1, 0.45, 1.1);
    sp.position.set(lean + Math.cos(a) * r, stemH + (0.62 - r * 0.36) * scale, Math.sin(a) * r);
    grp.add(sp);
  }
  return { group: grp, glowMat };
}

export function buildExteriorHorizon({ groundHex = "#5d824b", ridgeHex = "#48684e", farHex = "#6c879e", waterHex = null, snowPeaks = false } = {}) {
  const grp = new THREE.Group();
  // Outer surrounding apron beneath arena
  const apron = new THREE.Mesh(
    new THREE.RingGeometry(24, 180, 48).rotateX(-Math.PI / 2),
    new THREE.MeshStandardMaterial({ color: new THREE.Color(waterHex || groundHex), roughness: waterHex ? 0.18 : 0.92, metalness: waterHex ? 0.2 : 0 })
  );
  apron.position.y = -0.35;
  apron.receiveShadow = true;
  grp.add(apron);

  // Multi-layered rolling hill & mountain ridge rings blended smoothly into FogExp2
  const layers = [
    { r: 46, count: 16, hMin: 4.5, hMax: 8.5, col: ridgeHex, w: 12 },
    { r: 82, count: 20, hMin: 9.5, hMax: 18, col: farHex, w: 19 }
  ];
  layers.forEach((layer, li) => {
    const rng = makeRng(409 + li * 77);
    const mat = new THREE.MeshStandardMaterial({ color: new THREE.Color(layer.col), roughness: 0.92, flatShading: true });
    const snowMat = snowPeaks ? getArenaMaterial("alpineSnow") : null;
    for (let i = 0; i < layer.count; i += 1) {
      const a = (i / layer.count) * Math.PI * 2 + rng() * 0.2;
      const h = layer.hMin + rng() * (layer.hMax - layer.hMin);
      const geo = makeDisplacedBoulderGeo(800 + li * 50 + i, layer.w, h, layer.w * 0.85, 1);
      const m = new THREE.Mesh(geo, mat);
      m.position.set(Math.cos(a) * layer.r, -1.2, Math.sin(a) * layer.r);
      m.rotation.y = a + rng() * 0.8;
      grp.add(m);
      if (snowMat && li === 1 && h > 13) {
        const cap = new THREE.Mesh(makeDisplacedBoulderGeo(950 + i, layer.w * 0.42, h * 0.35, layer.w * 0.4, 1), snowMat);
        cap.position.set(Math.cos(a) * layer.r, h * 0.48, Math.sin(a) * layer.r);
        grp.add(cap);
      }
    }
  });
  return grp;
}

/* ========================================================================= */
/* Arena Builder, AABB Sliding Colliders & Platform Elevation                */
/* ========================================================================= */

class ArenaBuilder {
  constructor(arenaId) {
    this.meta = PLAYGROUND_ARENA_BY_ID[arenaId];
    this.group = new THREE.Group();
    this.colliders = []; // { minX, maxX, minZ, maxZ, maxY }
    this.platforms = []; // { minX, maxX, minZ, maxZ, topY, rampAxis?, y0?, y1?, x0?, x1?, z0?, z1? }
    this.surfaceZones = []; // { minX, maxX, minZ, maxZ, surface }
    this.coverZones = []; // { x, z, r }
    this.animators = [];
    this.instancedBuckets = new Map();
    this.disposables = [];
  }

  track(obj) {
    this.disposables.push(obj);
    return obj;
  }

  addCollider(cx, cz, hw, hd, maxY = 4) {
    this.colliders.push({ minX: cx - hw, maxX: cx + hw, minZ: cz - hd, maxZ: cz + hd, maxY });
  }

  addCover(x, z, r = 2.2) {
    this.coverZones.push({ x, z, r });
  }

  addSurfaceZone(cx, cz, hw, hd, surface) {
    this.surfaceZones.push({ minX: cx - hw, maxX: cx + hw, minZ: cz - hd, maxZ: cz + hd, surface });
  }

  addFlatPlatform(cx, cz, hw, hd, topY, surface = "timber") {
    this.platforms.push({ minX: cx - hw, maxX: cx + hw, minZ: cz - hd, maxZ: cz + hd, topY });
    this.addSurfaceZone(cx, cz, hw, hd, surface);
  }

  addRamp(minX, maxX, minZ, maxZ, axis, y0, y1, surface = "timber") {
    this.platforms.push({ minX, maxX, minZ, maxZ, rampAxis: axis, y0, y1 });
    this.addSurfaceZone((minX + maxX) * 0.5, (minZ + maxZ) * 0.5, (maxX - minX) * 0.5, (maxZ - minZ) * 0.5, surface);
  }

  addBoxProp(w, h, d, mat, x, y, z, { collide = true, cover = false, bevel = 0.04, meters = 1.6, rotY = 0, castShadow = true } = {}) {
    const geo = makeBeveledBoxGeo(w, h, d, bevel, meters);
    this.track(geo);
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(x, y, z);
    mesh.rotation.y = rotY;
    mesh.castShadow = castShadow;
    mesh.receiveShadow = true;
    this.group.add(mesh);
    if (collide) {
      const cos = Math.abs(Math.cos(rotY));
      const sin = Math.abs(Math.sin(rotY));
      const hw = (w * cos + d * sin) * 0.5;
      const hd = (w * sin + d * cos) * 0.5;
      this.addCollider(x, z, hw, hd, y + h * 0.5);
    }
    if (cover) this.addCover(x, z, Math.max(w, d) * 0.5 + 1.3);
    return mesh;
  }

  addInstanced(bucketKey, geo, mat, matrix, { castShadow = true, receiveShadow = true } = {}) {
    let b = this.instancedBuckets.get(bucketKey);
    if (!b) {
      b = { geo, mat, matrices: [], castShadow, receiveShadow };
      this.instancedBuckets.set(bucketKey, b);
    }
    b.matrices.push(matrix.clone());
  }

  finalizeInstances() {
    for (const b of this.instancedBuckets.values()) {
      if (!b.matrices.length) continue;
      const im = new THREE.InstancedMesh(b.geo, b.mat, b.matrices.length);
      im.castShadow = b.castShadow;
      im.receiveShadow = b.receiveShadow;
      b.matrices.forEach((m, idx) => im.setMatrixAt(idx, m));
      im.instanceMatrix.needsUpdate = true;
      this.group.add(im);
    }
  }

  buildGround(matName, { half = PG_ARENA_HALF + 2, meters = 2.6 } = {}) {
    const geo = applyWorldBoxUVs(new THREE.BoxGeometry(half * 2, 0.6, half * 2), meters);
    this.track(geo);
    const mesh = new THREE.Mesh(geo, getArenaMaterial(matName));
    mesh.position.y = -0.3;
    mesh.receiveShadow = true;
    this.group.add(mesh);
    return mesh;
  }

  buildPerimeterWalls(matName, { height = 2.6, half = PG_ARENA_HALF } = {}) {
    const mat = getArenaMaterial(matName);
    const len = half * 2 + 1.2;
    const hGeo = makeBeveledBoxGeo(len, height, 1.1, 0.05, 1.8);
    const vGeo = makeBeveledBoxGeo(1.1, height, len, 0.05, 1.8);
    this.track(hGeo);
    this.track(vGeo);
    for (const sz of [-1, 1]) {
      const w = new THREE.Mesh(hGeo, mat);
      w.position.set(0, height * 0.5, sz * half);
      w.castShadow = true;
      w.receiveShadow = true;
      this.group.add(w);
    }
    for (const sx of [-1, 1]) {
      const w = new THREE.Mesh(vGeo, mat);
      w.position.set(sx * half, height * 0.5, 0);
      w.castShadow = true;
      w.receiveShadow = true;
      this.group.add(w);
    }
  }

  addMarketStall(x, z, rotY = 0, clothKind = "stripedWarm") {
    const grp = new THREE.Group();
    grp.position.set(x, 0, z);
    grp.rotation.y = rotY;
    const wood = getArenaMaterial("timberPlank");
    const postGeo = makeBeveledBoxGeo(0.14, 2.35, 0.14, 0.02, 1.2);
    for (const sx of [-1.25, 1.25]) {
      for (const sz of [-0.75, 0.75]) {
        const p = new THREE.Mesh(postGeo, wood);
        p.position.set(sx, 1.18, sz);
        p.castShadow = true;
        grp.add(p);
      }
    }
    const counter = new THREE.Mesh(makeBeveledBoxGeo(2.6, 0.92, 0.9, 0.03, 1.4), wood);
    counter.position.set(0, 0.46, 0.25);
    counter.castShadow = true;
    counter.receiveShadow = true;
    grp.add(counter);

    // Gently curved vertex-animated striped awning
    const awningGeo = applyWorldBoxUVs(new THREE.PlaneGeometry(2.9, 2.0, 10, 6), 1.2);
    awningGeo.rotateX(-Math.PI * 0.42);
    const pos = awningGeo.attributes.position;
    const baseY = new Float32Array(pos.count);
    for (let i = 0; i < pos.count; i += 1) {
      const py = pos.getY(i) + Math.cos((pos.getX(i) / 1.45) * Math.PI * 0.5) * 0.16;
      pos.setY(i, py);
      baseY[i] = py;
    }
    awningGeo.computeVertexNormals();
    const awning = new THREE.Mesh(awningGeo, getArenaMaterial(clothKind, { side: THREE.DoubleSide }));
    awning.position.set(0, 2.35, 0);
    awning.castShadow = true;
    grp.add(awning);

    this.animators.push((_dt, t) => {
      const p = awningGeo.attributes.position;
      for (let i = 0; i < p.count; i += 1) {
        const x0 = p.getX(i);
        p.setY(i, baseY[i] + Math.sin(t * 2.4 + x0 * 2.2 + x) * 0.035);
      }
      p.needsUpdate = true;
    });

    this.group.add(grp);
    const cos = Math.abs(Math.cos(rotY));
    const sin = Math.abs(Math.sin(rotY));
    this.addCollider(x, z, 1.35 * cos + 0.85 * sin, 1.35 * sin + 0.85 * cos, 2.6);
    this.addCover(x, z, 2.4);
  }

  addBrazier(x, z) {
    const grp = new THREE.Group();
    grp.position.set(x, 0, z);
    const iron = getArenaMaterial("wroughtIron");
    const bowlPts = [[0.14, 0], [0.22, 0.52], [0.52, 0.65], [0.56, 0.85], [0.46, 0.85], [0.16, 0.6], [0, 0.6]].map(([a, b]) => new THREE.Vector2(a, b));
    const bowl = new THREE.Mesh(applyWorldBoxUVs(new THREE.LatheGeometry(bowlPts, 14), 1.0), iron);
    bowl.castShadow = true;
    grp.add(bowl);

    const emberMat = new THREE.MeshStandardMaterial({
      color: 0xff6b1a,
      emissive: 0xff5a00,
      emissiveIntensity: 1.9,
      roughness: 0.4
    });
    const embers = new THREE.Mesh(new THREE.SphereGeometry(0.36, 10, 8), emberMat);
    embers.scale.set(1, 0.45, 1);
    embers.position.y = 0.72;
    grp.add(embers);

    const sparkGeo = new THREE.OctahedronGeometry(0.045, 0);
    const sparks = [];
    for (let i = 0; i < 6; i += 1) {
      const sp = new THREE.Mesh(sparkGeo, emberMat);
      grp.add(sp);
      sparks.push({ mesh: sp, ph: i / 6, ang: i * 1.1 });
    }
    this.animators.push((_dt, t) => {
      emberMat.emissiveIntensity = 1.65 + Math.sin(t * 7 + x) * 0.35;
      for (const s of sparks) {
        const u = (t * 0.75 + s.ph) % 1;
        s.mesh.position.set(Math.cos(t * 2 + s.ang) * (0.12 + u * 0.18), 0.78 + u * 1.35, Math.sin(t * 2 + s.ang) * (0.12 + u * 0.18));
        s.mesh.scale.setScalar(1 - u * 0.8);
      }
    });
    this.group.add(grp);
    this.addCollider(x, z, 0.58, 0.58, 1.0);
  }

  addArchedBridge(cx, cz, span, width, { axis = "x", stone = false, height = 1.25 } = {}) {
    const grp = new THREE.Group();
    grp.position.set(cx, 0, cz);
    if (axis === "z") grp.rotation.y = Math.PI / 2;
    const mat = getArenaMaterial(stone ? "limestone" : "timberPlank");
    const segs = 12;
    const segLen = span / segs;
    for (let i = 0; i < segs; i += 1) {
      const u = (i + 0.5) / segs;
      const x = (u - 0.5) * span;
      const archY = Math.sin(u * Math.PI) * height;
      const slope = Math.cos(u * Math.PI) * Math.PI * (height / span);
      const plank = new THREE.Mesh(makeBeveledBoxGeo(segLen + 0.08, 0.18, width, 0.025, 1.4), mat);
      plank.position.set(x, archY, 0);
      plank.rotation.z = Math.atan(slope);
      plank.castShadow = true;
      plank.receiveShadow = true;
      grp.add(plank);
    }
    // Side parapets / posts
    const postGeo = makeBeveledBoxGeo(0.16, 0.85, 0.16, 0.02, 1.0);
    for (const sz of [-width * 0.48, width * 0.48]) {
      for (let i = 0; i <= 4; i += 1) {
        const u = i / 4;
        const x = (u - 0.5) * span;
        const archY = Math.sin(u * Math.PI) * height;
        const p = new THREE.Mesh(postGeo, mat);
        p.position.set(x, archY + 0.44, sz);
        p.castShadow = true;
        grp.add(p);
      }
    }
    this.group.add(grp);

    // Continuous walkable ramp sections across bridge
    const surface = stone ? "cobblestone" : "timber";
    const halfW = width * 0.5;
    if (axis === "x") {
      this.addRamp(cx - span * 0.5, cx, cz - halfW, cz + halfW, "x", 0.08, height + 0.08, surface);
      this.addRamp(cx, cx + span * 0.5, cz - halfW, cz + halfW, "x", height + 0.08, 0.08, surface);
    } else {
      this.addRamp(cx - halfW, cx + halfW, cz - span * 0.5, cz, "z", 0.08, height + 0.08, surface);
      this.addRamp(cx - halfW, cx + halfW, cz, cz + span * 0.5, "z", height + 0.08, 0.08, surface);
    }
  }

  buildResult(mood) {
    this.finalizeInstances();
    const bound = (this.meta?.boundsHalf || PG_ARENA_HALF) - 0.8;
    const defaultSurface = this.meta?.surface || "cobblestone";

    const getGroundY = (x, z, curY = 0) => {
      let best = 0;
      for (const p of this.platforms) {
        if (x >= p.minX && x <= p.maxX && z >= p.minZ && z <= p.maxZ) {
          let y = p.topY ?? 0;
          if (p.rampAxis === "x") {
            const t = Math.max(0, Math.min(1, (x - p.minX) / Math.max(0.01, p.maxX - p.minX)));
            y = p.y0 + (p.y1 - p.y0) * t;
          } else if (p.rampAxis === "z") {
            const t = Math.max(0, Math.min(1, (z - p.minZ) / Math.max(0.01, p.maxZ - p.minZ)));
            y = p.y0 + (p.y1 - p.y0) * t;
          }
          if (y <= curY + 0.95 && y > best) best = y;
        }
      }
      return best;
    };

    const getSurfaceAt = (x, z, y = 0) => {
      for (let i = this.surfaceZones.length - 1; i >= 0; i -= 1) {
        const s = this.surfaceZones[i];
        if (x >= s.minX && x <= s.maxX && z >= s.minZ && z <= s.maxZ) {
          return s.surface;
        }
      }
      if (y > 0.35 && defaultSurface === "grass") return "timber";
      return defaultSurface;
    };

    const resolveMovement = (prev, next, radius = 0.38) => {
      let x = Math.max(-bound, Math.min(bound, next.x));
      let z = Math.max(-bound, Math.min(bound, next.z));
      const curY = prev.y || 0;
      for (let pass = 0; pass < 2; pass += 1) {
        for (const c of this.colliders) {
          if (curY >= c.maxY - 0.15) continue;
          const cx = Math.max(c.minX, Math.min(c.maxX, x));
          const cz = Math.max(c.minZ, Math.min(c.maxZ, z));
          const dx = x - cx;
          const dz = z - cz;
          const d2 = dx * dx + dz * dz;
          if (d2 < radius * radius) {
            if (d2 > 1e-6) {
              const d = Math.sqrt(d2);
              const push = radius - d;
              x += (dx / d) * push;
              z += (dz / d) * push;
            } else {
              const left = Math.abs(x - c.minX);
              const right = Math.abs(c.maxX - x);
              const top = Math.abs(z - c.minZ);
              const bot = Math.abs(c.maxZ - z);
              const minD = Math.min(left, right, top, bot);
              if (minD === left) x = c.minX - radius;
              else if (minD === right) x = c.maxX + radius;
              else if (minD === top) z = c.minZ - radius;
              else z = c.maxZ + radius;
            }
          }
        }
      }
      x = Math.max(-bound, Math.min(bound, x));
      z = Math.max(-bound, Math.min(bound, z));
      const targetY = getGroundY(x, z, curY);
      return { x, y: targetY, z };
    };

    const isNearCover = (x, z) => {
      for (const c of this.coverZones) {
        const dx = x - c.x;
        const dz = z - c.z;
        if (dx * dx + dz * dz <= c.r * c.r) return true;
      }
      return false;
    };

    return {
      arenaId: this.meta.id,
      group: this.group,
      mood,
      resolveMovement,
      getGroundY,
      getSurfaceAt,
      isNearCover,
      update: (dt, t) => {
        for (const fn of this.animators) fn(dt, t);
      },
      dispose: () => {
        this.disposables.forEach((d) => d.dispose && d.dispose());
      }
    };
  }
}

/* ========================================================================= */
/* 12 High-Craft Arenas                                                      */
/* ========================================================================= */

function buildCobblestoneSquare(b) {
  b.buildGround("cobble", { meters: 2.2 });
  b.buildPerimeterWalls("limestone", { height: 2.9 });
  b.group.add(buildExteriorHorizon({ groundHex: "#6f8e5d", ridgeHex: "#55715c", farHex: "#87a3b8" }));

  const fountain = buildTieredFountain({ radius: 2.5 });
  b.group.add(fountain.group);
  b.addCollider(0, 0, 2.55, 2.55, 2.6);
  b.addCover(0, 0, 3.6);
  b.animators.push((dt, t) => fountain.update(dt, t));

  // North & South portcullis gatehouses
  for (const [gx, gz, ry] of [[0, -22.2, 0], [0, 22.2, Math.PI]]) {
    const gate = buildStoneArchway({ width: 6.2, height: 5.2, depth: 1.5, portcullis: true });
    gate.position.set(gx, 0, gz);
    gate.rotation.y = ry;
    b.group.add(gate);
    b.addCollider(gx - 2.6, gz, 0.65, 0.85, 5);
    b.addCollider(gx + 2.6, gz, 0.65, 0.85, 5);
  }

  // Market stalls with billowing striped cloth awnings
  b.addMarketStall(-9.5, -8.5, 0.35, "stripedWarm");
  b.addMarketStall(9.5, -8.5, -0.35, "stripedCool");
  b.addMarketStall(-9.5, 8.5, -0.35, "stripedCool");
  b.addMarketStall(9.5, 8.5, 0.35, "stripedWarm");

  // Flanking cobblestone alleyway pillars & ornamental crates
  const stoneMat = getArenaMaterial("limestone");
  const woodMat = getArenaMaterial("timberPlank");
  for (const [px, pz] of [[-16.5, -14], [-16.5, 0], [-16.5, 14], [16.5, -14], [16.5, 0], [16.5, 14]]) {
    b.addBoxProp(2.2, 2.6, 2.2, stoneMat, px, 1.3, pz, { cover: true });
  }
  for (const [cx, cz] of [[-4.8, -14.5], [4.8, 14.5], [-13.5, 3.2], [13.5, -3.2]]) {
    b.addBoxProp(1.2, 1.0, 1.2, woodMat, cx, 0.5, cz, { cover: true });
  }

  return b.buildResult({
    top: "#4682c8",
    horizon: "#d8eaf8",
    bottom: "#70786c",
    fog: "#cfdceb",
    fogDensity: 0.008,
    sunCol: "#fff3d6",
    sunI: 2.25,
    hemiTop: "#d8eeff",
    hemiBot: "#7a6d59",
    hemiI: 0.92
  });
}

function buildRiverbankPasture(b) {
  b.buildGround("meadowGrass", { meters: 2.6 });
  b.group.add(buildExteriorHorizon({ groundHex: "#5d8e48", ridgeHex: "#466e46", farHex: "#84a39a" }));

  // Meandering river channel running north-south with scrolling caustics & arched timber bridge
  const waterMat = createAnimatedWaterMaterial({ colorHex: "#2e9bb0", opacity: 0.85, repeat: 6 });
  const riverGeo = new THREE.PlaneGeometry(5.2, 52, 8, 24).rotateX(-Math.PI / 2);
  const rp = riverGeo.attributes.position;
  for (let i = 0; i < rp.count; i += 1) {
    const z = rp.getZ(i);
    rp.setX(i, rp.getX(i) + Math.sin(z * 0.14) * 1.4);
  }
  riverGeo.computeVertexNormals();
  const river = new THREE.Mesh(riverGeo, waterMat);
  river.position.y = 0.04;
  river.receiveShadow = true;
  b.group.add(river);
  b.addSurfaceZone(0, 0, 2.5, 24, "water");
  b.animators.push((_dt, t) => {
    waterMat.map.offset.y = (-t * 0.16) % 1;
    waterMat.bumpMap.offset.x = (t * 0.09) % 1;
  });

  // Arched timber footbridge over center
  b.addArchedBridge(0, 0, 9.2, 3.2, { axis: "x", stone: false, height: 1.45 });

  // Low dry-stone walls & golden hay bales
  const stoneMat = getArenaMaterial("limestone");
  for (const [wx, wz, rot] of [[-11, -6, 0], [11, -6, 0], [-11, 6, 0], [11, 6, 0], [-7, -15, 0.3], [7, 15, 0.3]]) {
    b.addBoxProp(4.6, 1.15, 0.75, stoneMat, wx, 0.58, wz, { rotY: rot, cover: true });
  }
  const hayMat = new THREE.MeshStandardMaterial({ color: 0xdfb144, roughness: 0.9, bumpMap: getTextureSet("desertSand").bumpMap, bumpScale: 0.7 });
  const hayGeo = applyWorldBoxUVs(new THREE.CylinderGeometry(0.78, 0.78, 1.35, 16).rotateZ(Math.PI / 2), 1.2);
  b.track(hayGeo);
  for (const [hx, hz, ry] of [[-14, -13, 0.4], [-12.5, -14.2, -0.3], [14, 12, 0.8], [13.5, -13, 0.2], [-14.5, 11.5, 1.1]]) {
    const h = new THREE.Mesh(hayGeo, hayMat);
    h.position.set(hx, 0.78, hz);
    h.rotation.y = ry;
    h.castShadow = true;
    h.receiveShadow = true;
    b.group.add(h);
    b.addCollider(hx, hz, 0.85, 0.85, 1.5);
    b.addCover(hx, hz, 2.0);
  }

  // Swaying oak trees & shoreline reeds
  const trees = [];
  for (let i = 0; i < 8; i += 1) {
    const pts = [[-18, -16], [-18, 2], [-17, 16], [18, -16], [18, 2], [17, 16], [-7.5, 16.5], [7.5, -16.5]][i];
    const tObj = buildSplineTree({ kind: "oak", seed: i + 10, height: 4.8 + (i % 3) * 0.7 });
    tObj.group.position.set(pts[0], 0, pts[1]);
    b.group.add(tObj.group);
    b.addCollider(pts[0], pts[1], 0.55, 0.55, 4);
    b.addCover(pts[0], pts[1], 2.3);
    trees.push(tObj);
  }
  b.animators.push((_dt, t) => {
    trees.forEach((tr, idx) => {
      if (tr.canopy) tr.canopy.rotation.z = Math.sin(t * 1.4 + idx) * 0.03;
    });
  });

  // Instanced shoreline reeds
  const reedGeo = new THREE.CylinderGeometry(0.025, 0.045, 1.15, 5).translate(0, 0.57, 0);
  const reedMat = new THREE.MeshStandardMaterial({ color: 0x5c8f43, roughness: 0.8 });
  b.track(reedGeo);
  const rng = makeRng(202);
  const m4 = new THREE.Matrix4();
  for (let i = 0; i < 64; i += 1) {
    const z = (rng() - 0.5) * 44;
    const side = i % 2 === 0 ? -1 : 1;
    const x = Math.sin(z * 0.14) * 1.4 + side * (2.5 + rng() * 0.6);
    m4.makeRotationZ((rng() - 0.5) * 0.28).setPosition(x, 0, z);
    b.addInstanced("reeds", reedGeo, reedMat, m4, { castShadow: false });
  }

  return b.buildResult({
    top: "#3e85d6",
    horizon: "#d9f0dc",
    bottom: "#617a4d",
    fog: "#d8ecd6",
    fogDensity: 0.007,
    sunCol: "#fff0c4",
    sunI: 2.35,
    hemiTop: "#e2f5ff",
    hemiBot: "#647244",
    hemiI: 0.95
  });
}

function buildTwilightAbbey(b) {
  // Reflective dark bog water base + weathered wooden boardwalks + gothic ruined abbey
  const waterMat = createAnimatedWaterMaterial({ colorHex: "#1a3c48", opacity: 0.92, repeat: 7 });
  const bogGeo = new THREE.PlaneGeometry(56, 56).rotateX(-Math.PI / 2);
  b.track(bogGeo);
  const bog = new THREE.Mesh(bogGeo, waterMat);
  bog.position.y = -0.06;
  bog.receiveShadow = true;
  b.group.add(bog);
  b.addSurfaceZone(0, 0, 25, 25, "water");
  b.animators.push((_dt, t) => {
    waterMat.map.offset.x = (t * 0.03) % 1;
    waterMat.bumpMap.offset.y = (t * 0.04) % 1;
  });

  b.group.add(buildExteriorHorizon({ groundHex: "#1e2e2a", ridgeHex: "#16242c", farHex: "#243048", waterHex: "#162d38" }));

  // Central mossy abbey courtyard stone island + radiating timber boardwalks
  const stoneMat = getArenaMaterial("manorStone");
  const plankMat = getArenaMaterial("timberPlank");
  const centerSlab = new THREE.Mesh(makeBeveledBoxGeo(13, 0.34, 13, 0.04, 1.8), stoneMat);
  centerSlab.position.y = -0.05;
  centerSlab.receiveShadow = true;
  b.group.add(centerSlab);
  b.addSurfaceZone(0, 0, 6.5, 6.5, "cobblestone");

  for (const [bx, bz, bw, bd] of [
    [0, -14, 3.2, 16], [0, 14, 3.2, 16], [-14, 0, 16, 3.2], [14, 0, 16, 3.2],
    [-14, -14, 15, 2.8], [14, 14, 15, 2.8], [-14, 14, 2.8, 15], [14, -14, 2.8, 15]
  ]) {
    const deck = new THREE.Mesh(makeBeveledBoxGeo(bw, 0.24, bd, 0.03, 1.6), plankMat);
    deck.position.set(bx, 0.02, bz);
    deck.receiveShadow = true;
    deck.castShadow = true;
    b.group.add(deck);
    b.addFlatPlatform(bx, bz, bw * 0.5, bd * 0.5, 0.14, "timber");
  }

  // Crumbling gothic abbey arches & crooked wrought-iron gates
  for (const [ax, az, ry] of [[0, -5.8, 0], [0, 5.8, Math.PI], [-5.8, 0, Math.PI / 2], [5.8, 0, -Math.PI / 2]]) {
    const arch = buildStoneArchway({ width: 5.2, height: 4.5, depth: 0.9, stoneMat, gothic: true, portcullis: ax === 0 });
    arch.position.set(ax, 0.1, az);
    arch.rotation.y = ry;
    b.group.add(arch);
    if (ax === 0) {
      b.addCollider(ax - 2.1, az, 0.55, 0.55, 4.5);
      b.addCollider(ax + 2.1, az, 0.55, 0.55, 4.5);
    } else {
      b.addCollider(ax, az - 2.1, 0.55, 0.55, 4.5);
      b.addCollider(ax, az + 2.1, 0.55, 0.55, 4.5);
    }
    b.addCover(ax, az, 2.6);
  }

  // Gnarled dead bog trees
  for (const [tx, tz, s] of [[-10, -10, 1], [10, -10, 2], [-10, 10, 3], [10, 10, 4], [-19, -4, 5], [19, 4, 6]]) {
    const dt = buildSplineTree({ kind: "dead", seed: s + 40, height: 4.4 });
    dt.group.position.set(tx, -0.1, tz);
    b.group.add(dt.group);
    b.addCollider(tx, tz, 0.45, 0.45, 4);
  }

  // Drifting glowing fireflies (UnrealBloomPass)
  const ffGeo = new THREE.SphereGeometry(0.065, 6, 5);
  const ffMat = new THREE.MeshStandardMaterial({ color: 0xeaff96, emissive: 0xbef264, emissiveIntensity: 2.1 });
  const flies = [];
  const rng = makeRng(309);
  for (let i = 0; i < 36; i += 1) {
    const f = new THREE.Mesh(ffGeo, ffMat);
    const x0 = (rng() - 0.5) * 38;
    const z0 = (rng() - 0.5) * 38;
    const y0 = 0.8 + rng() * 2.2;
    b.group.add(f);
    flies.push({ mesh: f, x0, y0, z0, ph: rng() * 12, sp: 0.7 + rng() * 0.9 });
  }
  b.animators.push((_dt, t) => {
    for (const f of flies) {
      f.mesh.position.set(
        f.x0 + Math.sin(t * f.sp + f.ph) * 1.4,
        f.y0 + Math.sin(t * 1.6 + f.ph) * 0.45,
        f.z0 + Math.cos(t * f.sp * 0.9 + f.ph) * 1.4
      );
    }
  });

  return b.buildResult({
    top: "#0e152e",
    horizon: "#2b3a5c",
    bottom: "#151f2b",
    fog: "#1c263b",
    fogDensity: 0.022,
    sunCol: "#9cb6ff",
    sunI: 1.05,
    hemiTop: "#5a74ad",
    hemiBot: "#243038",
    hemiI: 0.65
  });
}

function buildFrontierMonastery(b) {
  b.buildGround("charredAshlar", { meters: 2.4 });
  b.buildPerimeterWalls("charredAshlar", { height: 2.7 });
  b.group.add(buildExteriorHorizon({ groundHex: "#42322b", ridgeHex: "#31241f", farHex: "#5c4338" }));

  const stoneMat = getArenaMaterial("charredAshlar");
  // Broken monastery colonnades & ruined arches
  for (let i = -2; i <= 2; i += 1) {
    if (i === 0) continue;
    for (const sx of [-7.5, 7.5]) {
      b.addBoxProp(1.2, 3.6 + (Math.abs(i) % 2) * 1.1, 1.2, stoneMat, sx, 1.8, i * 5.2, { cover: true });
    }
  }
  for (const [ax, az, ry] of [[0, -11, 0], [0, 11, Math.PI]]) {
    const arch = buildStoneArchway({ width: 5.8, height: 4.5, depth: 1.1, stoneMat, gothic: true });
    arch.position.set(ax, 0, az);
    arch.rotation.y = ry;
    b.group.add(arch);
    b.addCollider(ax - 2.35, az, 0.6, 0.65, 4.5);
    b.addCollider(ax + 2.35, az, 0.6, 0.65, 4.5);
    b.addCover(ax, az, 2.8);
  }

  // Scattered ruined rubble clusters
  const rng = makeRng(418);
  for (let i = 0; i < 12; i += 1) {
    const a = (i / 12) * Math.PI * 2 + 0.25;
    const rad = 11.5 + (i % 3) * 2.8;
    const rx = Math.cos(a) * rad;
    const rz = Math.sin(a) * rad;
    const rGeo = makeDisplacedBoulderGeo(400 + i, 1.1 + rng() * 0.5, 0.8 + rng() * 0.4, 1.0 + rng() * 0.5, 1);
    b.track(rGeo);
    const rock = new THREE.Mesh(rGeo, stoneMat);
    rock.position.set(rx, 0.35, rz);
    rock.castShadow = true;
    rock.receiveShadow = true;
    b.group.add(rock);
    b.addCollider(rx, rz, 1.0, 1.0, 1.4);
    b.addCover(rx, rz, 2.1);
  }

  // Flickering warm ember braziers
  for (const [bx, bz] of [[0, 0], [-4.5, -5.5], [4.5, -5.5], [-4.5, 5.5], [4.5, 5.5]]) {
    b.addBrazier(bx, bz);
  }

  return b.buildResult({
    top: "#33222b",
    horizon: "#a45a3d",
    bottom: "#36251f",
    fog: "#4a332b",
    fogDensity: 0.015,
    sunCol: "#ffb278",
    sunI: 1.75,
    hemiTop: "#9e7568",
    hemiBot: "#3b2720",
    hemiI: 0.72
  });
}

function buildVolcanicJungle(b) {
  b.buildGround("jungleSand", { meters: 2.2 });
  b.group.add(buildExteriorHorizon({ groundHex: "#3a2e22", ridgeHex: "#241d1c", farHex: "#3b231d" }));

  const basaltMat = getArenaMaterial("basalt");
  const magmaMat = new THREE.MeshStandardMaterial({
    color: 0xff5500,
    emissive: 0xff4500,
    emissiveIntensity: 2.1,
    roughness: 0.35
  });
  b.animators.push((_dt, t) => {
    magmaMat.emissiveIntensity = 1.85 + Math.sin(t * 3.1) * 0.45;
  });

  // Glowing magma fissure vents & volcanic crater perimeter cliffs
  for (const [fx, fz, rot] of [[-5, -5, 0.6], [5.5, 4.5, -0.5], [-6, 7.5, 1.1], [6.5, -7, -1.0]]) {
    const vent = new THREE.Mesh(applyWorldBoxUVs(new THREE.BoxGeometry(3.8, 0.14, 0.75), 1.0), magmaMat);
    vent.position.set(fx, 0.04, fz);
    vent.rotation.y = rot;
    b.group.add(vent);
  }

  // Arched lava-tube tunnels (walk-through cover!)
  for (const [ax, az, ry] of [[0, -9.5, 0], [0, 9.5, Math.PI]]) {
    const tubeArch = buildStoneArchway({ width: 5.4, height: 4.0, depth: 3.4, stoneMat: basaltMat });
    tubeArch.position.set(ax, 0, az);
    tubeArch.rotation.y = ry;
    b.group.add(tubeArch);
    b.addCollider(ax - 2.2, az, 0.6, 1.7, 4.0);
    b.addCollider(ax + 2.2, az, 0.6, 1.7, 4.0);
    b.addCover(ax, az, 2.8);
  }

  // Basalt crater rim boulders
  for (let i = 0; i < 16; i += 1) {
    const a = (i / 16) * Math.PI * 2;
    const rad = i % 2 === 0 ? 22.5 : 14.5;
    if (rad < 20 && i % 4 !== 1) continue;
    const rx = Math.cos(a) * rad;
    const rz = Math.sin(a) * rad;
    const rGeo = makeDisplacedBoulderGeo(500 + i, 2.4, 2.0 + (i % 3) * 0.8, 2.2, 1);
    b.track(rGeo);
    const rock = new THREE.Mesh(rGeo, basaltMat);
    rock.position.set(rx, 0.6, rz);
    rock.castShadow = true;
    rock.receiveShadow = true;
    b.group.add(rock);
    b.addCollider(rx, rz, 1.8, 1.8, 2.8);
    b.addCover(rx, rz, 2.6);
  }

  // Ringed-trunk palms & broad tropical ferns
  const palms = [];
  for (let i = 0; i < 8; i += 1) {
    const a = (i / 8) * Math.PI * 2 + 0.35;
    const rad = 11.5 + (i % 2) * 5.2;
    const px = Math.cos(a) * rad;
    const pz = Math.sin(a) * rad;
    const p = buildSplineTree({ kind: "palm", seed: 50 + i, height: 5.0 + (i % 3) * 0.6 });
    p.group.position.set(px, 0, pz);
    b.group.add(p.group);
    b.addCollider(px, pz, 0.45, 0.45, 4);
    palms.push(p);
  }
  b.animators.push((_dt, t) => {
    palms.forEach((p, idx) => {
      if (p.canopy) p.canopy.rotation.z = Math.sin(t * 1.7 + idx) * 0.05;
    });
  });

  return b.buildResult({
    top: "#291822",
    horizon: "#94462c",
    bottom: "#241614",
    fog: "#2d1d1c",
    fogDensity: 0.014,
    sunCol: "#ffab68",
    sunI: 1.85,
    hemiTop: "#946458",
    hemiBot: "#361e18",
    hemiI: 0.72
  });
}

function buildCanopyVillage(b) {
  b.buildGround("gladeMoss", { meters: 2.5 });
  b.group.add(buildExteriorHorizon({ groundHex: "#2f5734", ridgeHex: "#24472c", farHex: "#557d6c" }));

  const barkMat = getArenaMaterial("oakBark");
  const plankMat = getArenaMaterial("timberPlank");

  // Colossal buttressed ancient tree trunks supporting elevated circular timber platforms
  const deckNodes = [
    { x: 0, z: 0, r: 4.4, y: 2.3 },
    { x: -10.5, z: -6.5, r: 3.4, y: 2.3 },
    { x: 10.5, z: -6.5, r: 3.4, y: 2.3 },
    { x: 0, z: 11.2, r: 3.6, y: 2.3 }
  ];

  for (let i = 0; i < deckNodes.length; i += 1) {
    const n = deckNodes[i];
    const trunk = buildSplineTree({ kind: "buttress", seed: 600 + i, height: 7.5 });
    trunk.group.position.set(n.x, 0, n.z);
    b.group.add(trunk.group);
    b.addCollider(n.x, n.z, 1.05, 1.05, 7);

    // Elevated octagonal timber deck around trunk
    const deckGeo = applyWorldBoxUVs(new THREE.CylinderGeometry(n.r, n.r * 0.96, 0.28, 12), 1.6);
    b.track(deckGeo);
    const deck = new THREE.Mesh(deckGeo, plankMat);
    deck.position.set(n.x, n.y - 0.14, n.z);
    deck.castShadow = true;
    deck.receiveShadow = true;
    b.group.add(deck);
    b.addFlatPlatform(n.x, n.z, n.r * 0.9, n.r * 0.9, n.y, "timber");
    b.addCover(n.x, n.z, 2.6);
  }

  // Connecting elevated timber walkways + access ramps from ground
  const links = [
    [0, 0, -10.5, -6.5],
    [0, 0, 10.5, -6.5],
    [0, 0, 0, 11.2]
  ];
  for (const [x0, z0, x1, z1] of links) {
    const dx = x1 - x0;
    const dz = z1 - z0;
    const len = Math.hypot(dx, dz) - 3.6;
    const mx = (x0 + x1) * 0.5;
    const mz = (z0 + z1) * 0.5;
    const ry = Math.atan2(dx, dz);
    const bridgeGeo = makeBeveledBoxGeo(2.3, 0.24, len, 0.03, 1.5);
    b.track(bridgeGeo);
    const bridge = new THREE.Mesh(bridgeGeo, plankMat);
    bridge.position.set(mx, 2.18, mz);
    bridge.rotation.y = ry;
    bridge.castShadow = true;
    bridge.receiveShadow = true;
    b.group.add(bridge);
    const cos = Math.abs(Math.cos(ry));
    const sin = Math.abs(Math.sin(ry));
    b.addFlatPlatform(mx, mz, (2.3 * cos + len * sin) * 0.5, (2.3 * sin + len * cos) * 0.5, 2.3, "timber");
  }

  // Two gentle ground-to-canopy timber ramps (plus safe drop-down edges anywhere!)
  const rampL = new THREE.Mesh(makeBeveledBoxGeo(7.6, 0.24, 2.6, 0.03, 1.5), plankMat);
  rampL.position.set(-16.2, 1.15, -6.5);
  rampL.rotation.z = Math.atan2(2.3, 7.6);
  rampL.castShadow = true;
  b.group.add(rampL);
  b.addRamp(-20, -12.6, -7.8, -5.2, "x", 0.05, 2.3, "timber");

  const rampR = new THREE.Mesh(makeBeveledBoxGeo(7.6, 0.24, 2.6, 0.03, 1.5), plankMat);
  rampR.position.set(16.2, 1.15, -6.5);
  rampR.rotation.z = -Math.atan2(2.3, 7.6);
  rampR.castShadow = true;
  b.group.add(rampR);
  b.addRamp(12.6, 20, -7.8, -5.2, "x", 2.3, 0.05, "timber");

  // Clustered glowing woodland mushrooms on forest floor
  for (const [mx, mz, col] of [[-5, 5, "cyan"], [5.5, 4, "violet"], [-6, -13, "cyan"], [6, -13, "magenta"]]) {
    const shroom = buildGiantToadstool({ colorKind: col, scale: 0.65, seed: mx + 30 });
    shroom.group.position.set(mx, 0, mz);
    b.group.add(shroom.group);
    b.addCollider(mx, mz, 0.45, 0.45, 1.8);
  }

  return b.buildResult({
    top: "#3b7668",
    horizon: "#bfd9c4",
    bottom: "#355238",
    fog: "#bfd9c4",
    fogDensity: 0.011,
    sunCol: "#fff1cb",
    sunI: 2.1,
    hemiTop: "#c8ebd8",
    hemiBot: "#425438",
    hemiI: 0.9
  });
}

function buildWhitestoneCitadel(b) {
  b.buildGround("whiteLimestone", { meters: 2.2 });
  b.buildPerimeterWalls("whiteLimestone", { height: 3.1 });
  b.group.add(buildExteriorHorizon({ groundHex: "#6f9a66", ridgeHex: "#5b7d70", farHex: "#8fb0cf" }));

  const stoneMat = getArenaMaterial("whiteLimestone");
  const hedgeMat = getArenaMaterial("topiaryHedge");

  const fountain = buildTieredFountain({ stoneMat: getArenaMaterial("marble"), radius: 2.3 });
  b.group.add(fountain.group);
  b.addCollider(0, 0, 2.35, 2.35, 2.5);
  b.animators.push((dt, t) => fountain.update(dt, t));

  // Multi-corridor trimmed topiary hedge maze
  const hedges = [
    [-8.5, -8.5, 7.2, 1.35], [8.5, -8.5, 7.2, 1.35],
    [-8.5, 8.5, 7.2, 1.35], [8.5, 8.5, 7.2, 1.35],
    [-12.5, 0, 1.35, 8.5], [12.5, 0, 1.35, 8.5],
    [0, -13.5, 8.2, 1.35], [0, 13.5, 8.2, 1.35],
    [-17.5, -13.5, 1.35, 6.2], [17.5, 13.5, 1.35, 6.2]
  ];
  for (const [hx, hz, hw, hd] of hedges) {
    b.addBoxProp(hw, 2.1, hd, hedgeMat, hx, 1.05, hz, { cover: true, bevel: 0.08, meters: 1.4 });
  }

  // Carved white limestone archways
  for (const [ax, az, ry] of [[0, -7.2, 0], [0, 7.2, Math.PI]]) {
    const arch = buildStoneArchway({ width: 4.8, height: 4.2, depth: 0.95, stoneMat });
    arch.position.set(ax, 0, az);
    arch.rotation.y = ry;
    b.group.add(arch);
    b.addCollider(ax - 1.9, az, 0.5, 0.55, 4);
    b.addCollider(ax + 1.9, az, 0.5, 0.55, 4);
  }

  return b.buildResult({
    top: "#4a91dc",
    horizon: "#dcecf8",
    bottom: "#8b9b88",
    fog: "#dbe9f6",
    fogDensity: 0.007,
    sunCol: "#fff8e8",
    sunI: 2.35,
    hemiTop: "#e6f4ff",
    hemiBot: "#858f7e",
    hemiI: 0.96
  });
}

function buildSunstoneOasis(b) {
  b.buildGround("desertSand", { meters: 2.6 });
  b.buildPerimeterWalls("sandstone", { height: 2.6 });
  b.group.add(buildExteriorHorizon({ groundHex: "#d8b47c", ridgeHex: "#b68b58", farHex: "#d9b98c" }));

  const sandStone = getArenaMaterial("sandstone");
  // Central turquoise oasis pool with shimmering caustics
  const poolMat = createAnimatedWaterMaterial({ colorHex: "#24b8c8", opacity: 0.86, repeat: 3 });
  const pool = new THREE.Mesh(new THREE.CylinderGeometry(3.4, 3.2, 0.1, 28), poolMat);
  pool.position.set(0, 0.04, 0);
  b.group.add(pool);
  b.addSurfaceZone(0, 0, 3.3, 3.3, "water");
  b.animators.push((_dt, t) => {
    poolMat.map.offset.x = (t * 0.05) % 1;
    poolMat.map.offset.y = (t * 0.04) % 1;
  });

  // Sandstone archways & stepped bazaar terraces
  for (const [ax, az, ry] of [[0, -10.5, 0], [0, 10.5, Math.PI], [-10.5, 0, Math.PI / 2], [10.5, 0, -Math.PI / 2]]) {
    const arch = buildStoneArchway({ width: 5.0, height: 4.4, depth: 1.0, stoneMat: sandStone });
    arch.position.set(ax, 0, az);
    arch.rotation.y = ry;
    b.group.add(arch);
    if (ax === 0) {
      b.addCollider(ax - 2.0, az, 0.55, 0.6, 4.4);
      b.addCollider(ax + 2.0, az, 0.55, 0.6, 4.4);
    } else {
      b.addCollider(ax, az - 2.0, 0.6, 0.55, 4.4);
      b.addCollider(ax, az + 2.0, 0.6, 0.55, 4.4);
    }
    b.addCover(ax, az, 2.5);
  }

  // Colorful striped market canopies & fluted terracotta jars
  b.addMarketStall(-14.5, -13, 0.4, "stripedWarm");
  b.addMarketStall(14.5, -13, -0.4, "stripedCool");
  b.addMarketStall(-14.5, 13, -0.4, "stripedCool");
  b.addMarketStall(14.5, 13, 0.4, "stripedWarm");

  const jarPts = [[0, 0], [0.24, 0], [0.42, 0.42], [0.36, 0.85], [0.18, 1.05], [0.24, 1.18], [0.15, 1.18]].map(([x, y]) => new THREE.Vector2(x, y));
  const jarGeo = applyWorldBoxUVs(new THREE.LatheGeometry(jarPts, 16), 0.9);
  const jarMat = getArenaMaterial("terracotta");
  b.track(jarGeo);
  for (const [jx, jz] of [[-5.6, -5.2], [5.6, 5.2], [-6.2, 5.6], [6.2, -5.6]]) {
    for (let k = 0; k < 2; k += 1) {
      const jar = new THREE.Mesh(jarGeo, jarMat);
      jar.position.set(jx + k * 0.72, 0, jz + (k % 2) * 0.4);
      jar.scale.setScalar(0.95 + k * 0.15);
      jar.castShadow = true;
      b.group.add(jar);
    }
    b.addCollider(jx + 0.35, jz + 0.2, 0.8, 0.7, 1.2);
    b.addCover(jx, jz, 1.8);
  }

  // Palm shade around oasis
  for (const [px, pz, s] of [[-4.8, -3.5, 1], [4.8, -3.5, 2], [-4.8, 3.5, 3], [4.8, 3.5, 4]]) {
    const p = buildSplineTree({ kind: "palm", seed: 70 + s, height: 5.1 });
    p.group.position.set(px, 0, pz);
    b.group.add(p.group);
    b.addCollider(px, pz, 0.42, 0.42, 4);
  }

  return b.buildResult({
    top: "#3a89d9",
    horizon: "#f7dfb9",
    bottom: "#bd8d52",
    fog: "#f3dec1",
    fogDensity: 0.008,
    sunCol: "#fff0c4",
    sunI: 2.45,
    hemiTop: "#ffefc8",
    hemiBot: "#a87e4c",
    hemiI: 0.92
  });
}

function buildWillowManor(b) {
  b.buildGround("meadowGrass", { meters: 2.6 });
  b.group.add(buildExteriorHorizon({ groundHex: "#243a34", ridgeHex: "#1c2d38", farHex: "#31425c" }));

  const manorMat = getArenaMaterial("manorStone");
  const cobbleMat = getArenaMaterial("cobble");
  const ironMat = getArenaMaterial("wroughtIron");

  // Cobblestone manor paths
  const p1 = new THREE.Mesh(makeBeveledBoxGeo(3.4, 0.08, 44, 0.02, 1.8), cobbleMat);
  p1.position.y = 0.02;
  p1.receiveShadow = true;
  const p2 = new THREE.Mesh(makeBeveledBoxGeo(44, 0.08, 3.4, 0.02, 1.8), cobbleMat);
  p2.position.y = 0.02;
  p2.receiveShadow = true;
  b.group.add(p1, p2);
  b.addSurfaceZone(0, 0, 1.7, 22, "cobblestone");
  b.addSurfaceZone(0, 0, 22, 1.7, "cobblestone");

  // Crooked Gothic Manor facade along north edge with warm glowing windows
  b.addBoxProp(14, 6.2, 3.2, manorMat, 0, 3.1, -21, { cover: true });
  const winMat = new THREE.MeshStandardMaterial({ color: 0xffe49e, emissive: 0xffa730, emissiveIntensity: 1.55 });
  const winGeo = makeBeveledBoxGeo(1.1, 1.7, 0.16, 0.02, 1.0);
  for (const wx of [-4.2, 0, 4.2]) {
    const w = new THREE.Mesh(winGeo, winMat);
    w.position.set(wx, 3.2, -19.35);
    b.group.add(w);
  }

  // Wrought-iron garden gates & walls
  for (const [gx, gz, ry] of [[0, 18, Math.PI], [-16, 0, Math.PI / 2], [16, 0, -Math.PI / 2]]) {
    const gate = buildStoneArchway({ width: 4.8, height: 4.0, depth: 0.8, stoneMat: manorMat, portcullis: true, gothic: true });
    gate.position.set(gx, 0, gz);
    gate.rotation.y = ry;
    b.group.add(gate);
    if (gx === 0) {
      b.addCollider(gx - 1.9, gz, 0.5, 0.5, 4);
      b.addCollider(gx + 1.9, gz, 0.5, 0.5, 4);
    } else {
      b.addCollider(gx, gz - 1.9, 0.5, 0.5, 4);
      b.addCollider(gx, gz + 1.9, 0.5, 0.5, 4);
    }
    b.addCover(gx, gz, 2.5);
  }
  // Iron fence segments
  for (const [fx, fz, w, d] of [[-9, 18, 9, 0.4], [9, 18, 9, 0.4]]) {
    b.addBoxProp(w, 1.8, d, ironMat, fx, 0.9, fz, { cover: true });
  }

  // Gnarled weeping willows with swaying leaf curtains concealing crouching hiders
  const willows = [];
  for (const [wx, wz, s] of [[-8.5, -8.5, 1], [8.5, -8.5, 2], [-8.5, 8.5, 3], [8.5, 8.5, 4], [-14, -14, 5], [14, 14, 6]]) {
    const w = buildSplineTree({ kind: "willow", seed: 80 + s, height: 4.6 });
    w.group.position.set(wx, 0, wz);
    b.group.add(w.group);
    b.addCollider(wx, wz, 0.52, 0.52, 4);
    b.addCover(wx, wz, 3.1); // generous cover radius under willow curtains!
    willows.push(w);
  }
  b.animators.push((_dt, t) => {
    willows.forEach((w, idx) => {
      if (w.curtains) {
        w.curtains.forEach((c) => {
          c.mesh.rotation.x = Math.sin(t * 1.4 + c.phase + idx) * 0.1;
        });
      }
    });
  });

  return b.buildResult({
    top: "#161d38",
    horizon: "#394c66",
    bottom: "#1d2a2d",
    fog: "#253342",
    fogDensity: 0.017,
    sunCol: "#adc4ff",
    sunI: 1.25,
    hemiTop: "#6d88b8",
    hemiBot: "#2c3d35",
    hemiI: 0.72
  });
}

function buildStarlightGlade(b) {
  b.buildGround("gladeMoss", { meters: 2.6 });
  b.group.add(buildExteriorHorizon({ groundHex: "#1c2838", ridgeHex: "#191c3a", farHex: "#2d2858" }));

  // Giant bioluminescent toadstools (cyan, magenta, violet)
  const shroomSpecs = [
    [0, 0, "cyan", 1.35],
    [-9, -8, "magenta", 1.15],
    [9, -8, "violet", 1.15],
    [-9, 8, "violet", 1.15],
    [9, 8, "cyan", 1.15],
    [-16, 0, "magenta", 0.95],
    [16, 0, "cyan", 0.95],
    [0, -15, "violet", 1.05],
    [0, 15, "magenta", 1.05]
  ];
  const glowMats = [];
  shroomSpecs.forEach(([sx, sz, col, sc], i) => {
    const sh = buildGiantToadstool({ colorKind: col, scale: sc, seed: 90 + i });
    sh.group.position.set(sx, 0, sz);
    b.group.add(sh.group);
    b.addCollider(sx, sz, 0.48 * sc, 0.48 * sc, 3.5);
    b.addCover(sx, sz, 2.4 * sc);
    glowMats.push(sh.glowMat);
  });

  // Crystalline footbridges & faceted crystal boulder clusters
  const crystalMat = new THREE.MeshPhysicalMaterial({
    color: 0x67e8f9,
    emissive: 0x22d3ee,
    emissiveIntensity: 0.95,
    roughness: 0.16,
    metalness: 0.08,
    flatShading: true
  });
  for (const [cx, cz, ry] of [[-5, 0, 0], [5, 0, 0]]) {
    const bridge = new THREE.Mesh(makeBeveledBoxGeo(4.8, 0.25, 2.2, 0.04, 1.4), crystalMat);
    bridge.position.set(cx, 0.25, cz);
    bridge.rotation.y = ry;
    b.group.add(bridge);
    b.addFlatPlatform(cx, cz, 2.4, 1.1, 0.38, "cobblestone");
  }

  const cGeo = buildCrystalClusterGeo(77, 5, 1.5);
  b.track(cGeo);
  for (const [rx, rz] of [[-13, -13], [13, -13], [-13, 13], [13, 13], [-4.5, -10], [4.5, 10]]) {
    const cm = new THREE.Mesh(cGeo, crystalMat);
    cm.position.set(rx, 0, rz);
    cm.castShadow = true;
    b.group.add(cm);
    b.addCollider(rx, rz, 0.95, 0.95, 2.0);
    b.addCover(rx, rz, 2.1);
  }

  // Drifting luminous spore motes
  const sporeGeo = new THREE.SphereGeometry(0.06, 6, 5);
  const sporeMat = new THREE.MeshStandardMaterial({ color: 0xa5f3fc, emissive: 0x38bdf8, emissiveIntensity: 2.0 });
  const motes = [];
  const rng = makeRng(990);
  for (let i = 0; i < 40; i += 1) {
    const m = new THREE.Mesh(sporeGeo, sporeMat);
    b.group.add(m);
    motes.push({ mesh: m, x0: (rng() - 0.5) * 40, y0: 0.6 + rng() * 3.0, z0: (rng() - 0.5) * 40, ph: rng() * 10 });
  }
  b.animators.push((_dt, t) => {
    glowMats.forEach((gm, idx) => {
      gm.emissiveIntensity = 1.35 + Math.sin(t * 2.2 + idx) * 0.35;
    });
    for (const m of motes) {
      m.mesh.position.set(m.x0 + Math.sin(t * 0.7 + m.ph) * 1.1, m.y0 + Math.sin(t * 1.4 + m.ph) * 0.5, m.z0 + Math.cos(t * 0.6 + m.ph) * 1.1);
    }
  });

  return b.buildResult({
    top: "#0b0c28",
    horizon: "#23255a",
    bottom: "#13172e",
    fog: "#171738",
    fogDensity: 0.017,
    sunCol: "#96b8ff",
    sunI: 0.95,
    hemiTop: "#6472c8",
    hemiBot: "#243b42",
    hemiI: 0.68
  });
}

function buildFrostfjordHarbor(b) {
  // Northern snowy pine shore (z < 2) + icy fjord harbor water (z > 2) with piers & moored longships
  b.buildGround("alpineSnow", { meters: 2.6 });
  b.group.add(buildExteriorHorizon({ groundHex: "#c6d6e6", ridgeHex: "#6f869c", farHex: "#8da4bc", snowPeaks: true }));

  const waterMat = createAnimatedWaterMaterial({ colorHex: "#205f84", opacity: 0.88, repeat: 6 });
  const harbor = new THREE.Mesh(new THREE.PlaneGeometry(54, 24).rotateX(-Math.PI / 2), waterMat);
  harbor.position.set(0, 0.06, 13.5);
  b.group.add(harbor);
  b.addSurfaceZone(0, 13.5, 25, 11.5, "water");
  b.animators.push((_dt, t) => {
    waterMat.map.offset.x = (t * 0.05) % 1;
    waterMat.bumpMap.offset.y = (t * 0.06) % 1;
  });

  const timber = getArenaMaterial("nordicTimber");
  const snow = getArenaMaterial("alpineSnow");

  // Frosted wooden piers extending over harbor
  for (const px of [-9, 0, 9]) {
    b.addBoxProp(3.4, 0.35, 13, timber, px, 0.35, 8.2, { collide: false, bevel: 0.03, meters: 1.5 });
    b.addFlatPlatform(px, 8.2, 1.7, 6.5, 0.54, "timber");
  }
  b.addBoxProp(26, 0.35, 3.0, timber, 0, 0.35, 2.0, { collide: false, bevel: 0.03, meters: 1.5 });
  b.addFlatPlatform(0, 2.0, 13, 1.5, 0.54, "timber");

  // Moored wooden longships accessible via gangplanks
  const ships = [];
  for (const [sx, sz] of [[-9, 17.5], [9, 17.5]]) {
    const shipGrp = new THREE.Group();
    shipGrp.position.set(sx, 0.32, sz);
    const hull = new THREE.Mesh(makeBeveledBoxGeo(3.6, 0.9, 8.2, 0.14, 1.6), timber);
    hull.castShadow = true;
    shipGrp.add(hull);
    const prow = new THREE.Mesh(makeTaperedCurveTrunkGeo([[0, 0.2, 3.6], [0, 1.4, 4.4], [0, 2.1, 4.1]], 0.22, 0.07, 8, 10), timber);
    shipGrp.add(prow);
    const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.15, 4.8, 10), timber);
    mast.position.y = 2.6;
    mast.castShadow = true;
    shipGrp.add(mast);
    b.group.add(shipGrp);
    ships.push({ grp: shipGrp, ph: sx });
    b.addFlatPlatform(sx, sz, 1.7, 3.9, 0.8, "timber");
    // Gangplank connecting pier to longship
    b.addBoxProp(1.6, 0.16, 3.2, timber, sx, 0.65, 13.8, { collide: false, bevel: 0.02, meters: 1.2 });
    b.addFlatPlatform(sx, 13.8, 0.8, 1.6, 0.75, "timber");
  }
  b.animators.push((_dt, t) => {
    ships.forEach((s) => {
      s.grp.position.y = 0.32 + Math.sin(t * 1.4 + s.ph) * 0.07;
      s.grp.rotation.z = Math.sin(t * 1.1 + s.ph) * 0.035;
    });
  });

  // Nordic timber longhouses with snow roofs & warm windows
  const glowMat = new THREE.MeshStandardMaterial({ color: 0xffe49e, emissive: 0xffa630, emissiveIntensity: 1.5 });
  for (const [lx, lz] of [[-10, -14.5], [10, -14.5]]) {
    b.addBoxProp(6.8, 2.8, 4.8, timber, lx, 1.4, lz, { cover: true });
    const roof = new THREE.Mesh(makeBeveledBoxGeo(7.6, 1.3, 5.6, 0.12, 1.6), snow);
    roof.position.set(lx, 3.2, lz);
    roof.castShadow = true;
    b.group.add(roof);
    const win = new THREE.Mesh(makeBeveledBoxGeo(1.1, 0.9, 0.14, 0.02, 1.0), glowMat);
    win.position.set(lx, 1.4, lz + 2.42);
    b.group.add(win);
  }

  // Snow-blanketed pine trees & shoreline bonfires
  for (const [px, pz, s] of [[-18, -8, 1], [18, -8, 2], [-18, -18, 3], [18, -18, 4], [0, -18, 5]]) {
    const pine = buildSplineTree({ kind: "pine", seed: 100 + s, height: 5.2, snowCap: true });
    pine.group.position.set(px, 0, pz);
    b.group.add(pine.group);
    b.addCollider(px, pz, 0.55, 0.55, 4);
    b.addCover(px, pz, 2.3);
  }
  b.addBrazier(-4.5, -2.5);
  b.addBrazier(4.5, -2.5);

  return b.buildResult({
    top: "#5579a8",
    horizon: "#d8e6f2",
    bottom: "#7b8a99",
    fog: "#cad8e8",
    fogDensity: 0.009,
    sunCol: "#eef6ff",
    sunI: 2.1,
    hemiTop: "#dceeff",
    hemiBot: "#738294",
    hemiI: 0.95
  });
}

function buildClockworkCourtyard(b) {
  b.buildGround("cobble", { meters: 2.2 });
  b.buildPerimeterWalls("limestone", { height: 2.8 });
  b.group.add(buildExteriorHorizon({ groundHex: "#668b58", ridgeHex: "#4e6d5e", farHex: "#87a3ba" }));

  // Sparkling east-west river spanned by twin parallel arched stone bridges for figure-eight looping
  const riverMat = createAnimatedWaterMaterial({ colorHex: "#2d92b4", opacity: 0.85, repeat: 5 });
  const river = new THREE.Mesh(new THREE.PlaneGeometry(50, 5.4).rotateX(-Math.PI / 2), riverMat);
  river.position.set(0, 0.04, 0);
  b.group.add(river);
  b.addSurfaceZone(0, 0, 24, 2.6, "water");
  b.animators.push((_dt, t) => {
    riverMat.map.offset.x = (t * 0.12) % 1;
    riverMat.bumpMap.offset.y = (t * 0.08) % 1;
  });

  b.addArchedBridge(-9.5, 0, 9.2, 3.2, { axis: "z", stone: true, height: 1.3 });
  b.addArchedBridge(9.5, 0, 9.2, 3.2, { axis: "z", stone: true, height: 1.3 });

  // Tall stone clocktower on north plaza with rotating brass clock hands
  const stoneMat = getArenaMaterial("limestone");
  const brassMat = getArenaMaterial("brass");
  b.addBoxProp(3.8, 9.2, 3.8, stoneMat, 0, 4.6, -13.5, { cover: true });
  const roofPts = [[0, 2.8], [2.4, 0], [0, 0]].map(([x, y]) => new THREE.Vector2(x, y));
  const spire = new THREE.Mesh(applyWorldBoxUVs(new THREE.LatheGeometry(roofPts, 4), 1.4), getArenaMaterial("wroughtIron"));
  spire.position.set(0, 9.2, -13.5);
  spire.rotation.y = Math.PI / 4;
  spire.castShadow = true;
  b.group.add(spire);

  const dial = new THREE.Mesh(new THREE.CylinderGeometry(1.18, 1.18, 0.14, 24).rotateX(Math.PI / 2), getArenaMaterial("marble"));
  dial.position.set(0, 7.1, -11.55);
  const dialRim = new THREE.Mesh(new THREE.TorusGeometry(1.22, 0.09, 8, 28), brassMat);
  dialRim.position.set(0, 7.1, -11.52);
  const hourHand = new THREE.Mesh(makeBeveledBoxGeo(0.11, 0.62, 0.08, 0.01, 1), brassMat);
  hourHand.geometry.translate(0, 0.25, 0);
  hourHand.position.set(0, 7.1, -11.42);
  const minHand = new THREE.Mesh(makeBeveledBoxGeo(0.08, 0.92, 0.08, 0.01, 1), brassMat);
  minHand.geometry.translate(0, 0.4, 0);
  minHand.position.set(0, 7.1, -11.38);
  b.group.add(dial, dialRim, hourHand, minHand);
  b.animators.push((_dt, t) => {
    minHand.rotation.z = -t * 0.85;
    hourHand.rotation.z = -t * 0.12;
  });

  // Trimmed riverside hedges & market stalls
  const hedgeMat = getArenaMaterial("topiaryHedge");
  for (const [hx, hz] of [[-17, -6], [17, -6], [-17, 6], [17, 6], [0, 12]]) {
    b.addBoxProp(4.2, 1.9, 1.35, hedgeMat, hx, 0.95, hz, { cover: true, bevel: 0.08, meters: 1.4 });
  }
  b.addMarketStall(-11, 13.5, 0.2, "stripedWarm");
  b.addMarketStall(11, 13.5, -0.2, "stripedCool");

  return b.buildResult({
    top: "#4284ce",
    horizon: "#d8e6f2",
    bottom: "#6a7468",
    fog: "#d6e2ee",
    fogDensity: 0.008,
    sunCol: "#fff3d6",
    sunI: 2.3,
    hemiTop: "#dceeff",
    hemiBot: "#706b5c",
    hemiI: 0.92
  });
}

const ARENA_BUILDERS = {
  cobblestone_square: buildCobblestoneSquare,
  riverbank_pasture: buildRiverbankPasture,
  twilight_abbey: buildTwilightAbbey,
  frontier_monastery: buildFrontierMonastery,
  volcanic_jungle: buildVolcanicJungle,
  canopy_village: buildCanopyVillage,
  whitestone_citadel: buildWhitestoneCitadel,
  sunstone_oasis: buildSunstoneOasis,
  willow_manor: buildWillowManor,
  starlight_glade: buildStarlightGlade,
  frostfjord_harbor: buildFrostfjordHarbor,
  clockwork_courtyard: buildClockworkCourtyard
};

export function buildArenaScene(arenaId) {
  const safeId = ARENA_BUILDERS[arenaId] ? arenaId : "cobblestone_square";
  const builder = new ArenaBuilder(safeId);
  return ARENA_BUILDERS[safeId](builder);
}
