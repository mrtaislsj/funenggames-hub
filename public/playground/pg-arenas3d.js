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

function buildNormalAndAoFromHeight(dX, bX, size, normalStrength = 2.4, aoStrength = 0.55) {
  const dImg = dX.getImageData(0, 0, size, size);
  const bImg = bX.getImageData(0, 0, size, size);
  const nC = createCanvas(size, size);
  const nX = nC.getContext("2d");
  const nImg = nX.createImageData(size, size);
  const dd = dImg.data;
  const bd = bImg.data;
  const nd = nImg.data;
  const mask = size - 1;
  const hAt = (x, y) => bd[(((y & mask) * size) + (x & mask)) * 4] / 255;

  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      const tl = hAt(x - 1, y - 1);
      const t = hAt(x, y - 1);
      const tr = hAt(x + 1, y - 1);
      const l = hAt(x - 1, y);
      const c = hAt(x, y);
      const r = hAt(x + 1, y);
      const bl = hAt(x - 1, y + 1);
      const b = hAt(x, y + 1);
      const br = hAt(x + 1, y + 1);

      const gx = (tr + 2 * r + br) - (tl + 2 * l + bl);
      const gy = (bl + 2 * b + br) - (tl + 2 * t + tr);
      let nx = -gx * normalStrength;
      let ny = -gy * normalStrength;
      let nz = 1.0;
      const invLen = 1 / Math.hypot(nx, ny, nz);
      nx *= invLen;
      ny *= invLen;
      nz *= invLen;

      const o = (y * size + x) * 4;
      nd[o] = Math.round((nx * 0.5 + 0.5) * 255);
      nd[o + 1] = Math.round((ny * 0.5 + 0.5) * 255);
      nd[o + 2] = Math.round((nz * 0.5 + 0.5) * 255);
      nd[o + 3] = 255;

      // Bake subtle crevice ambient occlusion + raised edge micro-highlight into albedo
      const avg = (tl + t + tr + l + r + bl + b + br) * 0.125;
      const diff = c - avg;
      if (diff < -0.008) {
        const shade = Math.max(0.52, 1 + diff * aoStrength * 2.2);
        dd[o] = Math.round(dd[o] * shade);
        dd[o + 1] = Math.round(dd[o + 1] * shade);
        dd[o + 2] = Math.round(dd[o + 2] * shade);
      } else if (diff > 0.015) {
        const lift = Math.min(18, diff * 42);
        dd[o] = Math.min(255, Math.round(dd[o] + lift));
        dd[o + 1] = Math.min(255, Math.round(dd[o + 1] + lift));
        dd[o + 2] = Math.min(255, Math.round(dd[o + 2] + lift));
      }
    }
  }
  dX.putImageData(dImg, 0, 0);
  nX.putImageData(nImg, 0, 0);
  return nC;
}

function bakeSet(key, painter, decorate = null, { size = TEX_SIZE, normalStrength = 2.4, aoStrength = 0.55, hasEmissive = false } = {}) {
  const dC = createCanvas(size, size);
  const bC = createCanvas(size, size);
  const rC = createCanvas(size, size);
  const eC = hasEmissive ? createCanvas(size, size) : null;
  const dX = dC.getContext("2d");
  const bX = bC.getContext("2d");
  const rX = rC.getContext("2d");
  const eX = eC ? eC.getContext("2d") : null;
  const dI = dX.createImageData(size, size);
  const bI = bX.createImageData(size, size);
  const rI = rX.createImageData(size, size);
  const eI = eX ? eX.createImageData(size, size) : null;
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
      if (eI) {
        eI.data[o] = Math.max(0, Math.min(255, out[5] || 0));
        eI.data[o + 1] = Math.max(0, Math.min(255, out[6] || 0));
        eI.data[o + 2] = Math.max(0, Math.min(255, out[7] || 0));
        eI.data[o + 3] = 255;
      }
    }
  }
  dX.putImageData(dI, 0, 0);
  bX.putImageData(bI, 0, 0);
  rX.putImageData(rI, 0, 0);
  if (eX && eI) eX.putImageData(eI, 0, 0);
  if (decorate) decorate(dX, bX, rX, size, eX);
  const nC = buildNormalAndAoFromHeight(dX, bX, size, normalStrength, aoStrength);
  return {
    map: canvasTexture(dC),
    bumpMap: canvasTexture(bC, { srgb: false }),
    normalMap: canvasTexture(nC, { srgb: false }),
    roughnessMap: canvasTexture(rC, { srgb: false }),
    emissiveMap: eC ? canvasTexture(eC, { srgb: true }) : null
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
        const micro = n2(u * 5.5, v * 5.5);
        const vein = Math.max(0, fbm(n2, u * 1.3, v * 0.8, 4) - 0.52) * 18;
        return [
          184 + f * 22 + micro * 7 - vein,
          181 + f * 21 + micro * 7 - vein * 0.9,
          172 + f * 19 + micro * 6 - vein * 0.8,
          0.56 + f * 0.18 + micro * 0.05,
          0.56 + f * 0.18
        ];
      },
      (d, b, r, s) => drawAshlarMortar(d, b, r, s, { rows: 5, cols: 3, seed: 441, mortarCol: "rgba(96,94,86,0.62)", mossBottom: true })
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
        const ripple = Math.sin((u * 2.4 + v * 0.75 + f * 2.4) * Math.PI) * 0.5 + 0.5;
        const grain = n2(u * 9, v * 9);
        return [
          186 + ripple * 24 + f * 14 + grain * 6,
          152 + ripple * 20 + f * 12 + grain * 5,
          102 + ripple * 15 + f * 10 + grain * 4,
          0.4 + ripple * 0.38 + grain * 0.08,
          0.8 + (1 - ripple) * 0.14
        ];
      }
    ),
  alpineSnow: () =>
    bakeSet(
      "alpineSnow",
      (u, v, n1, n2) => {
        const drift = fbm(n1, u * 0.6, v * 0.6, 5);
        const wind = Math.sin((u * 1.4 + v * 0.5 + drift * 2.1) * Math.PI) * 0.5 + 0.5;
        const crisp = n2(u * 8.5, v * 8.5);
        return [
          178 + drift * 24 + wind * 12 + crisp * 6,
          192 + drift * 22 + wind * 12 + crisp * 6,
          212 + drift * 18 + wind * 10 + crisp * 5,
          0.42 + drift * 0.32 + wind * 0.14 + crisp * 0.06,
          0.66 + drift * 0.18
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
        return stripe ? [34 + weave, 118 + weave, 152 + weave, 0.48, 0.82] : [232 - weave, 216 - weave, 182 - weave, 0.54, 0.84];
      }
    ),
  lavaCrust: () =>
    bakeSet(
      "lavaCrust",
      (u, v, n1, n2) => {
        const warp = fbm(n1, u * 0.9, v * 0.9, 4) * 2.2;
        const cellA = Math.abs(fbm(n2, u * 1.4 + warp, v * 1.4 - warp, 4) - 0.5);
        const cellB = Math.abs(fbm(n1, u * 2.1 - warp * 0.6, v * 2.1 + warp * 0.6, 3) - 0.5);
        const crack = Math.max(
          Math.pow(Math.max(0, 1 - cellA * 6.2), 1.8),
          Math.pow(Math.max(0, 1 - cellB * 7.5), 2.0) * 0.75
        );
        const rock = fbm(n1, u * 3.5, v * 3.5, 3);
        const r = (26 + rock * 22) * (1 - crack) + (255) * crack;
        const g = (22 + rock * 18) * (1 - crack) + (115 + crack * 110) * crack;
        const b = (24 + rock * 18) * (1 - crack) + (18 + crack * 30) * crack;
        return [
          r,
          g,
          b,
          0.62 + rock * 0.22 - crack * 0.48,
          0.84 * (1 - crack) + 0.22 * crack,
          crack * 255,
          Math.pow(crack, 1.35) * 165,
          Math.pow(crack, 2.0) * 36
        ];
      },
      null,
      { normalStrength: 3.1, aoStrength: 0.4, hasEmissive: true }
    ),
  glacierIce: () =>
    bakeSet(
      "glacierIce",
      (u, v, n1, n2) => {
        const deep = fbm(n1, u * 0.8, v * 0.8, 5);
        const fracA = Math.pow(Math.max(0, 1 - Math.abs(fbm(n2, u * 1.7, v * 1.7, 4) - 0.5) * 9.5), 2.2);
        const fracB = Math.pow(Math.max(0, 1 - Math.abs(fbm(n1, u * 3.1 + 2, v * 3.1 + 1, 3) - 0.5) * 11), 2.4);
        const crack = Math.min(1, fracA + fracB * 0.7);
        const frost = Math.max(0, fbm(n2, u * 4.5, v * 4.5, 3) - 0.62) * 1.8;
        return [
          96 + deep * 52 + crack * 92 + frost * 44,
          164 + deep * 48 + crack * 72 + frost * 36,
          202 + deep * 38 + crack * 48 + frost * 26,
          0.58 - crack * 0.28 + frost * 0.18,
          0.09 + frost * 0.34 + crack * 0.16
        ];
      },
      (d, b, _r, s) => {
        const rng = makeRng(7741);
        d.strokeStyle = "rgba(224, 248, 255, 0.52)";
        b.strokeStyle = "rgba(45, 45, 45, 0.65)";
        for (let i = 0; i < 36; i += 1) {
          let px = rng() * s;
          let py = rng() * s;
          let ang = rng() * Math.PI * 2;
          d.lineWidth = 1.4 + rng() * 1.4;
          b.lineWidth = 2.4;
          d.beginPath();
          b.beginPath();
          d.moveTo(px, py);
          b.moveTo(px, py);
          for (let seg = 0; seg < 4; seg += 1) {
            ang += (rng() - 0.5) * 0.85;
            const step = 18 + rng() * 34;
            px += Math.cos(ang) * step;
            py += Math.sin(ang) * step;
            d.lineTo(px, py);
            b.lineTo(px, py);
          }
          d.stroke();
          b.stroke();
        }
      },
      { normalStrength: 2.6, aoStrength: 0.35 }
    ),
  mudSludge: () =>
    bakeSet(
      "mudSludge",
      (u, v, n1, n2) => {
        const clod = fbm(n1, u * 1.4, v * 1.4, 5);
        const puddle = clod < 0.44 ? 1 : 0;
        const fine = n2(u * 6, v * 6);
        return [
          puddle ? 46 + clod * 20 : 68 + clod * 34 + fine * 8,
          puddle ? 35 + clod * 16 : 51 + clod * 26 + fine * 6,
          puddle ? 26 + clod * 12 : 36 + clod * 18 + fine * 5,
          puddle ? 0.25 : 0.42 + clod * 0.36 + fine * 0.1,
          puddle ? 0.14 : 0.78 + fine * 0.14
        ];
      },
      null,
      { normalStrength: 2.8 }
    ),
  riverbedPebble: () =>
    bakeSet(
      "riverbedPebble",
      (u, v, n1, n2) => {
        const f = fbm(n1, u * 1.5, v * 1.5, 5);
        const moss = Math.max(0, fbm(n2, u * 1.1, v * 1.1, 4) - 0.52) * 1.8;
        return [
          72 + f * 36 - moss * 16,
          76 + f * 34 + moss * 18,
          74 + f * 30 - moss * 12,
          0.38 + f * 0.28,
          0.42 + f * 0.24
        ];
      },
      (d, b, _r, s) => {
        const rng = makeRng(3319);
        for (let i = 0; i < 320; i += 1) {
          const x = rng() * s;
          const y = rng() * s;
          const rx = 5 + rng() * 10;
          const ry = 4 + rng() * 8;
          const rot = rng() * Math.PI;
          const tone = Math.round(68 + rng() * 58);
          const warm = Math.round((rng() - 0.5) * 22);
          d.fillStyle = `rgba(${tone + warm},${tone},${tone - warm},0.68)`;
          d.beginPath();
          d.ellipse(x, y, rx, ry, rot, 0, Math.PI * 2);
          d.fill();
          d.strokeStyle = "rgba(22,26,28,0.55)";
          d.lineWidth = 1.5;
          d.stroke();
          b.fillStyle = "rgba(220,220,220,0.52)";
          b.beginPath();
          b.ellipse(x, y, rx - 1, ry - 1, rot, 0, Math.PI * 2);
          b.fill();
        }
      },
      { normalStrength: 2.9 }
    ),
  bazaarCarpet: () =>
    bakeSet(
      "bazaarCarpet",
      (u, v, n1) => {
        const weave = (n1(u * 18, v * 18) - 0.5) * 18;
        const bx = Math.abs((u % 4) - 2);
        const by = Math.abs((v % 4) - 2);
        const border = u < 1.3 || u > 14.7;
        const diamond = bx + by < 1.35;
        const inner = bx + by < 0.65;
        const col = border
          ? [214 + weave, 162 + weave, 54 + weave]
          : inner
            ? [28 + weave, 138 + weave, 148 + weave]
            : diamond
              ? [226 + weave, 180 + weave, 68 + weave]
              : [156 + weave, 36 + weave, 42 + weave];
        return [col[0], col[1], col[2], 0.48 + (weave / 90), 0.84];
      },
      null,
      { normalStrength: 1.6 }
    ),
  copperVerdigris: () =>
    bakeSet("copperVerdigris", (u, v, n1, n2) => {
      const f = fbm(n1, u * 1.2, v * 1.2, 5);
      const streak = fbm(n2, u * 3.2, v * 0.6, 4);
      return [
        58 + f * 34 + streak * 16,
        128 + f * 38 + streak * 22,
        116 + f * 32 + streak * 18,
        0.5 + streak * 0.2,
        0.44 + f * 0.24
      ];
    }),
  craggyRock: () =>
    bakeSet(
      "craggyRock",
      (u, v, n1, n2) => {
        // Natural weathered granite & slate rock with angular fissures, quartz flecks & moss pockets (ZERO bricks!)
        const strata = fbm(n1, u * 0.95, v * 1.35 + Math.sin(u * 0.7) * 0.35, 5);
        const micro = fbm(n2, u * 4.8, v * 4.8, 3);
        const ridgeA = Math.abs(fbm(n2, u * 1.6 + 2.1, v * 1.6 + 0.7, 4) - 0.5);
        const ridgeB = Math.abs(fbm(n1, u * 2.7 + 4.3, v * 2.3 + 1.9, 3) - 0.5);
        const crack = Math.pow(Math.max(0, 1 - Math.min(ridgeA, ridgeB) * 14), 2.1);
        const lichen = Math.max(0, fbm(n2, u * 1.15 + 5, v * 1.15 + 3, 4) - 0.61) * 2.1;
        const base = 76 + strata * 54 + micro * 16;
        const r = (base + 4) * (1 - crack * 0.58) * (1 - lichen * 0.28) + 74 * lichen * 0.35;
        const g = (base + 2) * (1 - crack * 0.58) * (1 - lichen * 0.12) + 106 * lichen * 0.42;
        const b = (base - 2) * (1 - crack * 0.55) * (1 - lichen * 0.32) + 64 * lichen * 0.28;
        const h = Math.max(0.05, 0.52 + strata * 0.3 + micro * 0.1 - crack * 0.42);
        const rough = Math.min(0.96, 0.74 + micro * 0.14 + crack * 0.08 + lichen * 0.08);
        return [r, g, b, h, rough];
      },
      null,
      { normalStrength: 3.1, aoStrength: 0.44 }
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
  brass: { metalness: 0.88, roughness: 0.3, bumpScale: 0.36, normalScale: 0.7 },
  stripedWarm: { metalness: 0, roughness: 0.85, bumpScale: 0.3, normalScale: 0.55 },
  stripedCool: { metalness: 0, roughness: 0.85, bumpScale: 0.3, normalScale: 0.55 },
  lavaCrust: { metalness: 0.06, roughness: 0.76, bumpScale: 1.1, normalScale: 1.35, emissive: 0xff5500, emissiveIntensity: 1.85 },
  glacierIce: { metalness: 0.08, roughness: 0.11, bumpScale: 0.45, normalScale: 0.95 },
  mudSludge: { metalness: 0.02, roughness: 0.62, bumpScale: 0.85, normalScale: 1.15 },
  riverbedPebble: { metalness: 0.02, roughness: 0.55, bumpScale: 0.95, normalScale: 1.25 },
  bazaarCarpet: { metalness: 0.02, roughness: 0.86, bumpScale: 0.35, normalScale: 0.65 },
  copperVerdigris: { metalness: 0.52, roughness: 0.46, bumpScale: 0.45, normalScale: 0.75 },
  craggyRock: { metalness: 0.03, roughness: 0.84, bumpScale: 1.15, normalScale: 1.35 }
};

const arenaMats = new Map();

export function getArenaMaterial(name, extra = null) {
  const key = `${name}|${extra ? JSON.stringify(extra) : ""}`;
  if (arenaMats.has(key)) return arenaMats.get(key);
  const set = getTextureSet(name);
  const props = SURFACE_PROPS[name] || SURFACE_PROPS.limestone;
  const nScale = props.normalScale ?? Math.min(1.35, (props.bumpScale || 0.7) * 1.15);
  const matOpts = {
    map: set.map,
    normalMap: set.normalMap,
    normalScale: new THREE.Vector2(nScale, nScale),
    roughnessMap: set.roughnessMap,
    metalness: props.metalness,
    roughness: props.roughness,
    ...(props.emissive !== undefined ? { emissive: new THREE.Color(props.emissive), emissiveIntensity: props.emissiveIntensity ?? 1 } : {}),
    ...(set.emissiveMap ? { emissiveMap: set.emissiveMap } : {}),
    ...(extra || {})
  };
  const mat = name === "glacierIce"
    ? new THREE.MeshPhysicalMaterial({
        ...matOpts,
        clearcoat: 0.92,
        clearcoatRoughness: 0.1,
        reflectivity: 0.95,
        transparent: true,
        opacity: 0.93
      })
    : new THREE.MeshStandardMaterial(matOpts);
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

export const WIND_TIME_UNIFORM = { value: 0 };

export function applyWindSway(material, { amp = 0.08, freq = 1.85, yBias = 0.15, spatial = 0.55 } = {}) {
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uWindTime = WIND_TIME_UNIFORM;
    shader.vertexShader = `uniform float uWindTime;\n${shader.vertexShader}`.replace(
      "#include <begin_vertex>",
      `#include <begin_vertex>
      vec4 pgWorldPos = modelMatrix * vec4(transformed, 1.0);
      float pgSwayMask = clamp((transformed.y - (${yBias.toFixed(3)})) * 0.85, 0.0, 1.8);
      float pgGust = sin(uWindTime * ${freq.toFixed(3)} + pgWorldPos.x * ${spatial.toFixed(3)} + pgWorldPos.z * ${(spatial * 0.82).toFixed(3)});
      float pgGust2 = cos(uWindTime * ${(freq * 0.73).toFixed(3)} - pgWorldPos.z * ${(spatial * 0.9).toFixed(3)});
      transformed.x += pgGust * ${amp.toFixed(4)} * pgSwayMask;
      transformed.z += pgGust2 * ${(amp * 0.65).toFixed(4)} * pgSwayMask;`
    );
  };
  material.customProgramCacheKey = () => `pg_wind_${amp}_${freq}_${yBias}`;
  return material;
}

let softParticleTex = null;
export function getSoftParticleTexture() {
  if (softParticleTex) return softParticleTex;
  const c = createCanvas(64, 64);
  const x = c.getContext("2d");
  const g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0, "rgba(255,255,255,1)");
  g.addColorStop(0.38, "rgba(255,255,255,0.72)");
  g.addColorStop(1, "rgba(255,255,255,0)");
  x.fillStyle = g;
  x.fillRect(0, 0, 64, 64);
  softParticleTex = new THREE.CanvasTexture(c);
  softParticleTex.colorSpace = THREE.SRGBColorSpace;
  return softParticleTex;
}

let sunbeamGradTex = null;
function getSunbeamTexture() {
  if (sunbeamGradTex) return sunbeamGradTex;
  const c = createCanvas(128, 256);
  const x = c.getContext("2d");
  const img = x.createImageData(128, 256);
  for (let py = 0; py < 256; py += 1) {
    const ny = py / 255;
    const vFade = Math.sin(Math.pow(ny, 0.75) * Math.PI);
    for (let px = 0; px < 128; px += 1) {
      const nx = (px / 127) * 2 - 1;
      const hFade = Math.pow(Math.max(0, 1 - nx * nx), 1.85);
      const a = Math.round(vFade * hFade * 255);
      const o = (py * 128 + px) * 4;
      img.data[o] = 255;
      img.data[o + 1] = 248;
      img.data[o + 2] = 220;
      img.data[o + 3] = a;
    }
  }
  x.putImageData(img, 0, 0);
  sunbeamGradTex = new THREE.CanvasTexture(c);
  sunbeamGradTex.colorSpace = THREE.SRGBColorSpace;
  return sunbeamGradTex;
}

export function createAnimatedWaterMaterial({ colorHex = "#2d8fa8", opacity = 0.84, repeat = 4, foamTint = "#dcf8ff" } = {}) {
  const base = getWaterCausticSet();
  const map = base.map.clone();
  const bumpMap = base.bumpMap.clone();
  map.repeat.set(repeat, repeat);
  bumpMap.repeat.set(repeat * 1.4, repeat * 1.4);
  map.needsUpdate = true;
  bumpMap.needsUpdate = true;
  const mat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(colorHex),
    map,
    bumpMap,
    bumpScale: 0.16,
    roughness: 0.11,
    metalness: 0.08,
    clearcoat: 0.88,
    clearcoatRoughness: 0.1,
    reflectivity: 0.94,
    transparent: true,
    opacity,
    envMapIntensity: 1.55
  });
  const foamCol = new THREE.Color(foamTint);
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uWaterTime = WIND_TIME_UNIFORM;
    shader.uniforms.uFoamColor = { value: foamCol };
    shader.fragmentShader = `uniform float uWaterTime;\nuniform vec3 uFoamColor;\n${shader.fragmentShader}`.replace(
      "#include <map_fragment>",
      `#include <map_fragment>
      #ifdef USE_MAP
        vec2 pgUv2 = vMapUv * 1.37 + vec2(-uWaterTime * 0.035, uWaterTime * 0.028);
        vec4 pgCaustic2 = texture2D(map, pgUv2);
        float pgNet = clamp(( sampledDiffuseColor.g + pgCaustic2.g ) * 0.62, 0.0, 1.0);
        diffuseColor.rgb = mix(diffuseColor.rgb, uFoamColor, pow(pgNet, 3.2) * 0.34);
      #endif`
    );
  };
  mat.customProgramCacheKey = () => `pg_water_caustic_${foamTint}`;
  return mat;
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

export function buildStoneArchway({ width = 4.6, height = 4.2, depth = 1.1, stoneMat = null, portcullis = false, gothic = false, lanterns = true } = {}) {
  const mat = stoneMat || getArenaMaterial("limestone");
  const ironMat = getArenaMaterial("wroughtIron");
  const grp = new THREE.Group();
  const pillarW = 0.86;
  const openHalf = width * 0.5 - pillarW;
  const springY = height - openHalf - 0.5;

  const plinthGeo = makeBeveledBoxGeo(pillarW + 0.24, 0.34, depth + 0.24, 0.04, 1.4);
  const pillarGeo = makeBeveledBoxGeo(pillarW, springY - 0.5, depth, 0.04, 1.5);
  const fluteGeo = makeBeveledBoxGeo(pillarW * 0.42, springY - 0.72, depth + 0.1, 0.03, 1.2);
  const capGeo = makeBeveledBoxGeo(pillarW + 0.22, 0.24, depth + 0.2, 0.04, 1.4);
  for (const sx of [-1, 1]) {
    const px = sx * (width * 0.5 - pillarW * 0.5);
    const plinth = new THREE.Mesh(plinthGeo, mat);
    plinth.position.set(px, 0.17, 0);
    const p = new THREE.Mesh(pillarGeo, mat);
    p.position.set(px, 0.34 + (springY - 0.5) * 0.5, 0);
    const fl = new THREE.Mesh(fluteGeo, mat);
    fl.position.set(px, 0.34 + (springY - 0.5) * 0.5, 0);
    const cap = new THREE.Mesh(capGeo, mat);
    cap.position.set(px, springY - 0.08, 0);
    for (const m of [plinth, p, fl, cap]) {
      m.castShadow = true;
      m.receiveShadow = true;
      grp.add(m);
    }
  }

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
    new THREE.ExtrudeGeometry(archShape, { depth: depth - 0.06, bevelEnabled: true, bevelThickness: 0.035, bevelSize: 0.035, bevelSegments: 2, curveSegments: 16 }),
    1.5
  );
  archGeo.translate(0, 0, -(depth - 0.06) * 0.5);
  const arch = new THREE.Mesh(archGeo, mat);
  arch.position.y = springY;
  arch.castShadow = true;
  arch.receiveShadow = true;
  grp.add(arch);

  if (!gothic) {
    const voussoirGeo = makeBeveledBoxGeo(0.32, 0.42, depth + 0.1, 0.025, 1.2);
    const midR = (outerR + innerR) * 0.5;
    for (let i = 1; i <= 7; i += 1) {
      if (i === 4) continue;
      const ang = (i / 8) * Math.PI;
      const v = new THREE.Mesh(voussoirGeo, mat);
      v.position.set(Math.cos(ang) * midR, springY + Math.sin(ang) * midR, 0);
      v.rotation.z = ang - Math.PI * 0.5;
      v.castShadow = true;
      grp.add(v);
    }
  }
  const key = new THREE.Mesh(makeBeveledBoxGeo(0.58, 0.76, depth + 0.18, 0.035, 1.2), mat);
  key.position.set(0, springY + (gothic ? outerR * 1.12 : outerR - 0.2), 0);
  key.castShadow = true;
  grp.add(key);

  if (lanterns) {
    const lanternGlassMat = new THREE.MeshStandardMaterial({
      color: 0xffe4a0,
      emissive: 0xff9f2e,
      emissiveIntensity: 1.35,
      roughness: 0.25
    });
    const armGeo = makeBeveledBoxGeo(0.08, 0.08, 0.36, 0.015, 0.8);
    const cageGeo = new THREE.CylinderGeometry(0.13, 0.1, 0.28, 6);
    const capLanternGeo = new THREE.ConeGeometry(0.16, 0.12, 6);
    for (const sx of [-1, 1]) {
      const px = sx * (width * 0.5 - pillarW * 0.5);
      const arm = new THREE.Mesh(armGeo, ironMat);
      arm.position.set(px, springY - 0.35, depth * 0.5 + 0.16);
      const glass = new THREE.Mesh(cageGeo, lanternGlassMat);
      glass.position.set(px, springY - 0.52, depth * 0.5 + 0.3);
      const roof = new THREE.Mesh(capLanternGeo, ironMat);
      roof.position.set(px, springY - 0.34, depth * 0.5 + 0.3);
      grp.add(arm, glass, roof);
    }
  }

  if (portcullis) {
    const barGeo = new THREE.CylinderGeometry(0.04, 0.04, height * 0.58, 8);
    const spikeGeo = new THREE.ConeGeometry(0.055, 0.16, 6);
    const barCount = Math.max(3, Math.floor((innerR * 2) / 0.46));
    for (let i = 0; i < barCount; i += 1) {
      const bx = -innerR + 0.28 + (i / Math.max(1, barCount - 1)) * (innerR * 2 - 0.56);
      const b = new THREE.Mesh(barGeo, ironMat);
      b.position.set(bx, height * 0.68, 0);
      b.castShadow = true;
      const sp = new THREE.Mesh(spikeGeo, ironMat);
      sp.position.set(bx, height * 0.39 - 0.06, 0);
      sp.rotation.x = Math.PI;
      grp.add(b, sp);
    }
    const crossGeo = new THREE.CylinderGeometry(0.038, 0.038, innerR * 2, 8).rotateZ(Math.PI / 2);
    for (const cy of [height * 0.46, height * 0.66, height * 0.84]) {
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

    const frondMat = applyWindSway(
      new THREE.MeshStandardMaterial({ color: 0x3f8f3b, roughness: 0.68, side: THREE.DoubleSide }),
      { amp: 0.11, freq: 1.9, yBias: 0.1 }
    );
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
    const pineMat = applyWindSway(
      new THREE.MeshStandardMaterial({ color: 0x264e36, roughness: 0.82, bumpMap: getTextureSet("topiaryHedge").bumpMap, bumpScale: 0.65 }),
      { amp: 0.055, freq: 1.5, yBias: -0.1 }
    );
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
  const leafMat = applyWindSway(
    new THREE.MeshStandardMaterial({
      color: leafHex,
      roughness: 0.76,
      bumpMap: getTextureSet("topiaryHedge").bumpMap,
      bumpScale: 0.55
    }),
    { amp: 0.075, freq: 1.7, yBias: -0.3 }
  );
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
    const curtainMat = applyWindSway(
      new THREE.MeshStandardMaterial({
        color: 0x6ea86c,
        roughness: 0.72,
        transparent: true,
        opacity: 0.78,
        side: THREE.DoubleSide
      }),
      { amp: 0.14, freq: 1.65, yBias: -2.6 }
    );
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

let mushroomCapTexCache = new Map();
function getMushroomCapTexture(capHex, spotHex, glowHex) {
  const key = `${capHex}|${spotHex}`;
  if (mushroomCapTexCache.has(key)) return mushroomCapTexCache.get(key);
  const s = 256;
  const c = createCanvas(s, s);
  const x = c.getContext("2d");
  const g = x.createRadialGradient(s * 0.5, s * 0.5, 8, s * 0.5, s * 0.5, s * 0.52);
  g.addColorStop(0, capHex);
  g.addColorStop(0.75, capHex);
  g.addColorStop(1, glowHex);
  x.fillStyle = g;
  x.fillRect(0, 0, s, s);
  x.strokeStyle = "rgba(255,255,255,0.08)";
  for (let i = 0; i < 64; i += 1) {
    const a = (i / 64) * Math.PI * 2;
    x.lineWidth = 1.4;
    x.beginPath();
    x.moveTo(s * 0.5, s * 0.5);
    x.lineTo(s * 0.5 + Math.cos(a) * s * 0.5, s * 0.5 + Math.sin(a) * s * 0.5);
    x.stroke();
  }
  const rng = makeRng(key.length * 911 + 31);
  for (let i = 0; i < 42; i += 1) {
    const a = rng() * Math.PI * 2;
    const r = 18 + rng() * (s * 0.38);
    const rx = 3 + rng() * 7;
    const ry = 2.5 + rng() * 5.5;
    x.fillStyle = spotHex;
    x.globalAlpha = 0.35 + rng() * 0.45;
    x.beginPath();
    x.ellipse(s * 0.5 + Math.cos(a) * r, s * 0.5 + Math.sin(a) * r, rx, ry, a, 0, Math.PI * 2);
    x.fill();
  }
  x.globalAlpha = 1;
  const tex = canvasTexture(c, { srgb: true, repeat: 1 });
  mushroomCapTexCache.set(key, tex);
  return tex;
}

function buildGiantToadstool({ colorKind = "cyan", scale = 1, seed = 1 } = {}) {
  const grp = new THREE.Group();
  const palette = {
    cyan: { cap: "#154e63", glow: "#22d3ee", spots: "#bae6fd", gill: "#67e8f9", stem: "#e2e8f0" },
    magenta: { cap: "#701a45", glow: "#ec4899", spots: "#fbcfe8", gill: "#f9a8d4", stem: "#f1e8ef" },
    violet: { cap: "#3b1b70", glow: "#8b5cf6", spots: "#ddd6fe", gill: "#c4b5fd", stem: "#eae6f5" }
  }[colorKind] || { cap: "#154e63", glow: "#22d3ee", spots: "#bae6fd", gill: "#67e8f9", stem: "#e2e8f0" };

  const rng = makeRng(seed * 37 + 11);
  const buildSingleMushroom = (sc, offX, offZ, tiltX, tiltZ) => {
    const sub = new THREE.Group();
    sub.position.set(offX, 0, offZ);
    const stemH = 2.35 * sc;
    const stemGeo = makeTaperedCurveTrunkGeo(
      [[0, 0, 0], [tiltX * 0.35, stemH * 0.45, tiltZ * 0.35], [tiltX, stemH, tiltZ]],
      0.28 * sc,
      0.14 * sc,
      12,
      14
    );
    const stemMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color(palette.stem),
      roughness: 0.74,
      normalMap: getTextureSet("oakBark").normalMap,
      normalScale: new THREE.Vector2(0.28, 0.28)
    });
    const stem = new THREE.Mesh(stemGeo, stemMat);
    stem.castShadow = true;
    stem.receiveShadow = true;
    sub.add(stem);

    const skirtPts = [
      [0.15 * sc, 0.08 * sc], [0.24 * sc, 0.02 * sc], [0.3 * sc, -0.08 * sc], [0.26 * sc, -0.1 * sc], [0.15 * sc, 0]
    ].map(([x, y]) => new THREE.Vector2(x, y));
    const skirt = new THREE.Mesh(new THREE.LatheGeometry(skirtPts, 16), stemMat);
    skirt.position.set(tiltX * 0.72, stemH * 0.72, tiltZ * 0.72);
    sub.add(skirt);

    const capR = 1.42 * sc;
    const capPts = [
      [0, 0.76 * sc],
      [0.36 * sc, 0.73 * sc],
      [0.78 * sc, 0.56 * sc],
      [1.14 * sc, 0.31 * sc],
      [capR, 0.05 * sc],
      [capR * 0.97, -0.02 * sc],
      [capR * 0.88, 0.02 * sc]
    ].map(([x, y]) => new THREE.Vector2(x, y));
    const capGeo = new THREE.LatheGeometry(capPts, 28);
    const cp = capGeo.attributes.position;
    const uv = new Float32Array(cp.count * 2);
    for (let i = 0; i < cp.count; i += 1) {
      const vx = cp.getX(i);
      const vy = cp.getY(i);
      const vz = cp.getZ(i);
      const radRatio = Math.hypot(vx, vz) / Math.max(0.01, capR);
      const ang = Math.atan2(vz, vx);
      const ruffle = Math.sin(ang * 7 + seed) * 0.045 * sc * Math.pow(radRatio, 2);
      cp.setY(i, vy + ruffle);
      uv[i * 2] = 0.5 + (vx / (capR * 2.05));
      uv[i * 2 + 1] = 0.5 + (vz / (capR * 2.05));
    }
    capGeo.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
    capGeo.computeVertexNormals();

    const capMat = new THREE.MeshStandardMaterial({
      map: getMushroomCapTexture(palette.cap, palette.spots, palette.glow),
      normalMap: getTextureSet("gladeMoss").normalMap,
      normalScale: new THREE.Vector2(0.35, 0.35),
      emissive: new THREE.Color(palette.glow),
      emissiveIntensity: 0.22,
      roughness: 0.48
    });
    const capHead = new THREE.Group();
    capHead.position.set(tiltX, stemH - 0.1 * sc, tiltZ);
    sub.add(capHead);

    const cap = new THREE.Mesh(capGeo, capMat);
    cap.castShadow = true;
    cap.receiveShadow = true;
    capHead.add(cap);

    const gillMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color(palette.gill),
      emissive: new THREE.Color(palette.glow),
      emissiveIntensity: 0.8,
      roughness: 0.45,
      side: THREE.DoubleSide
    });
    const gillCone = new THREE.Mesh(
      new THREE.CylinderGeometry(0.18 * sc, capR * 0.9, 0.18 * sc, 24, 1, true),
      gillMat
    );
    gillCone.position.set(0, 0.08 * sc, 0);
    capHead.add(gillCone);

    const finGeo = new THREE.PlaneGeometry(capR * 0.74, 0.16 * sc);
    finGeo.translate(capR * 0.52, 0, 0);
    for (let gIdx = 0; gIdx < 18; gIdx += 1) {
      const fin = new THREE.Mesh(finGeo, gillMat);
      fin.position.set(0, 0.08 * sc, 0);
      fin.rotation.y = (gIdx / 18) * Math.PI * 2;
      capHead.add(fin);
    }
    return { sub, gillMat, capHead };
  };

  const mainLeanX = (rng() - 0.5) * 0.42 * scale;
  const mainLeanZ = (rng() - 0.5) * 0.42 * scale;
  const main = buildSingleMushroom(scale, 0, 0, mainLeanX, mainLeanZ);
  grp.add(main.sub);

  const mossMat = getArenaMaterial("gladeMoss");
  const mound = new THREE.Mesh(makeDisplacedBoulderGeo(seed + 71, 0.55 * scale, 0.22 * scale, 0.55 * scale, 1), mossMat);
  mound.position.y = 0.05;
  grp.add(mound);

  for (let bIdx = 0; bIdx < 3; bIdx += 1) {
    const a = (bIdx / 3) * Math.PI * 2 + rng() * 0.6;
    const dist = (0.42 + rng() * 0.24) * scale;
    const bSc = (0.28 + rng() * 0.14) * scale;
    const baby = buildSingleMushroom(bSc, Math.cos(a) * dist, Math.sin(a) * dist, Math.cos(a) * 0.16 * scale, Math.sin(a) * 0.16 * scale);
    grp.add(baby.sub);
  }

  return { group: grp, glowMat: main.gillMat, capHead: main.capHead };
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
    this.platforms = []; // { minX, maxX, minZ, maxZ, topY, rampAxis?, y0?, y1? }
    this.depthZones = []; // (x, z) => number | null
    this.effectZones = []; // (x, y, z, t) => patch | null
    this.weatherFn = null; // (t) => weatherPatch | null
    this.surfaceZones = []; // { minX, maxX, minZ, maxZ, surface }
    this.coverZones = []; // { x, z, r }
    this.foliageZones = []; // { x, z, r }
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

  addFoliageZone(x, z, r = 2.2) {
    this.foliageZones.push({ x, z, r });
    this.coverZones.push({ x, z, r: Math.max(r, 2.2) });
  }

  addSurfaceZone(cx, cz, hw, hd, surface) {
    this.surfaceZones.push({ minX: cx - hw, maxX: cx + hw, minZ: cz - hd, maxZ: cz + hd, surface });
  }

  addDepthZone(fn) {
    this.depthZones.push(fn);
  }

  addDepthRect(cx, cz, hw, hd, floorY = -0.44, slopeBand = 0.55) {
    this.depthZones.push((x, z) => {
      const dx = Math.abs(x - cx) - hw;
      const dz = Math.abs(z - cz) - hd;
      const outside = Math.max(dx, dz);
      if (outside >= 0) return null;
      const blend = Math.min(1, -outside / Math.max(0.05, slopeBand));
      return floorY * blend;
    });
  }

  addDepthCircle(cx, cz, radius, floorY = -0.44, slopeBand = 0.7) {
    this.depthZones.push((x, z) => {
      const d = Math.hypot(x - cx, z - cz);
      if (d >= radius) return null;
      const blend = Math.min(1, (radius - d) / Math.max(0.05, slopeBand));
      return floorY * blend;
    });
  }

  addEffectZone(fn) {
    this.effectZones.push(fn);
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

  buildGround(matName, { half = PG_ARENA_HALF + 2, meters = 2.6, yTop = 0 } = {}) {
    const geo = applyWorldBoxUVs(new THREE.BoxGeometry(half * 2, 0.6, half * 2), meters);
    this.track(geo);
    const mesh = new THREE.Mesh(geo, getArenaMaterial(matName));
    mesh.position.y = yTop - 0.3;
    mesh.receiveShadow = true;
    this.group.add(mesh);
    return mesh;
  }

  buildPerimeterWalls(matName, { height = 2.6, half = PG_ARENA_HALF } = {}) {
    const mat = getArenaMaterial(matName);
    const len = half * 2 + 1.2;
    const hGeo = makeBeveledBoxGeo(len, height, 1.1, 0.05, 1.8);
    const vGeo = makeBeveledBoxGeo(1.1, height, len, 0.05, 1.8);
    const capH = makeBeveledBoxGeo(len + 0.22, 0.22, 1.32, 0.04, 1.6);
    const capV = makeBeveledBoxGeo(1.32, 0.22, len + 0.22, 0.04, 1.6);
    this.track(hGeo);
    this.track(vGeo);
    this.track(capH);
    this.track(capV);
    for (const sz of [-1, 1]) {
      const w = new THREE.Mesh(hGeo, mat);
      w.position.set(0, height * 0.5, sz * half);
      w.castShadow = true;
      w.receiveShadow = true;
      const c = new THREE.Mesh(capH, mat);
      c.position.set(0, height + 0.08, sz * half);
      c.castShadow = true;
      this.group.add(w, c);
    }
    for (const sx of [-1, 1]) {
      const w = new THREE.Mesh(vGeo, mat);
      w.position.set(sx * half, height * 0.5, 0);
      w.castShadow = true;
      w.receiveShadow = true;
      const c = new THREE.Mesh(capV, mat);
      c.position.set(sx * half, height + 0.08, 0);
      c.castShadow = true;
      this.group.add(w, c);
    }
  }

  addSculptedHedge(x, z, w, h, d, { rotY = 0, curbMatName = "limestone" } = {}) {
    const grp = new THREE.Group();
    grp.position.set(x, 0, z);
    grp.rotation.y = rotY;
    const curbMat = getArenaMaterial(curbMatName);
    const hedgeMat = getArenaMaterial("topiaryHedge");

    const curb = new THREE.Mesh(this.track(makeBeveledBoxGeo(w + 0.24, 0.24, d + 0.24, 0.04, 1.4)), curbMat);
    curb.position.y = 0.12;
    curb.receiveShadow = true;
    curb.castShadow = true;

    const core = new THREE.Mesh(this.track(makeBeveledBoxGeo(w, h - 0.16, d, 0.14, 1.3)), hedgeMat);
    core.position.y = 0.2 + (h - 0.16) * 0.5;
    core.castShadow = true;
    core.receiveShadow = true;
    grp.add(curb, core);

    const span = Math.max(w, d);
    const alongX = w >= d;
    const lobeCount = Math.max(2, Math.round(span / 1.45));
    const lobeR = Math.min(w, d) * 0.44;
    for (let i = 0; i < lobeCount; i += 1) {
      const t = lobeCount === 1 ? 0 : (i / (lobeCount - 1) - 0.5) * (span - lobeR * 1.4);
      const lobe = new THREE.Mesh(this.track(makeDisplacedBoulderGeo(Math.round(Math.abs(x * 13 + z * 7)) + i, lobeR * 1.15, 0.34, lobeR * 1.15, 1)), hedgeMat);
      lobe.position.set(alongX ? t : 0, h - 0.02, alongX ? 0 : t);
      lobe.castShadow = true;
      grp.add(lobe);
    }
    this.group.add(grp);

    const cos = Math.abs(Math.cos(rotY));
    const sin = Math.abs(Math.sin(rotY));
    this.addCollider(x, z, (w * cos + d * sin) * 0.5 + 0.06, (w * sin + d * cos) * 0.5 + 0.06, h + 0.2);
    this.addCover(x, z, Math.max(w, d) * 0.5 + 1.35);
    this.foliageZones.push({ x, z, r: Math.min(w, d) * 0.5 + 0.85 });
    return grp;
  }

  addMarketStall(x, z, rotY = 0, clothKind = "stripedWarm") {
    const grp = new THREE.Group();
    grp.position.set(x, 0, z);
    grp.rotation.y = rotY;
    const wood = getArenaMaterial("timberPlank");
    const terracotta = getArenaMaterial("terracotta");
    const iron = getArenaMaterial("wroughtIron");
    const clothMat = getArenaMaterial(clothKind, { side: THREE.DoubleSide });

    const postGeo = this.track(makeBeveledBoxGeo(0.15, 2.45, 0.15, 0.02, 1.2));
    const braceGeo = this.track(makeBeveledBoxGeo(0.1, 0.58, 0.1, 0.015, 1.0));
    for (const sx of [-1.28, 1.28]) {
      for (const sz of [-0.78, 0.78]) {
        const p = new THREE.Mesh(postGeo, wood);
        p.position.set(sx, 1.22, sz);
        p.castShadow = true;
        grp.add(p);
      }
      const br = new THREE.Mesh(braceGeo, wood);
      br.position.set(sx * 0.84, 2.1, 0.78);
      br.rotation.z = sx > 0 ? 0.72 : -0.72;
      grp.add(br);
    }

    const counter = new THREE.Mesh(this.track(makeBeveledBoxGeo(2.68, 0.94, 0.96, 0.035, 1.4)), wood);
    counter.position.set(0, 0.47, 0.24);
    counter.castShadow = true;
    counter.receiveShadow = true;
    const counterTop = new THREE.Mesh(this.track(makeBeveledBoxGeo(2.82, 0.1, 1.08, 0.025, 1.4)), wood);
    counterTop.position.set(0, 0.96, 0.24);
    counterTop.castShadow = true;
    grp.add(counter, counterTop);

    const crateGeo = this.track(makeBeveledBoxGeo(0.62, 0.26, 0.52, 0.02, 1.0));
    const goodsColors = [0xd97706, 0xdc2626, 0x65a30d];
    for (let cIdx = -1; cIdx <= 1; cIdx += 1) {
      const cr = new THREE.Mesh(crateGeo, wood);
      cr.position.set(cIdx * 0.76, 1.12, 0.24);
      cr.rotation.x = 0.16;
      cr.castShadow = true;
      const goodMat = new THREE.MeshStandardMaterial({ color: goodsColors[cIdx + 1], roughness: 0.65 });
      const good = new THREE.Mesh(new THREE.SphereGeometry(0.19, 8, 6), goodMat);
      good.scale.set(1.25, 0.65, 1.05);
      good.position.set(cIdx * 0.76, 1.23, 0.25);
      grp.add(cr, good);
    }
    const sideJar = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.28, 0.68, 12), terracotta);
    sideJar.position.set(1.58, 0.34, 0.35);
    sideJar.castShadow = true;
    grp.add(sideJar);

    const lanternGlass = new THREE.Mesh(
      new THREE.CylinderGeometry(0.11, 0.09, 0.24, 6),
      new THREE.MeshStandardMaterial({ color: 0xffe59e, emissive: 0xff9e2c, emissiveIntensity: 1.4 })
    );
    lanternGlass.position.set(-1.28, 2.02, 0.92);
    const lanternCap = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.1, 6), iron);
    lanternCap.position.set(-1.28, 2.18, 0.92);
    grp.add(lanternGlass, lanternCap);

    const awningGeo = applyWorldBoxUVs(new THREE.PlaneGeometry(3.05, 2.15, 10, 6), 1.2);
    this.track(awningGeo);
    awningGeo.rotateX(-Math.PI * 0.42);
    const pos = awningGeo.attributes.position;
    const baseY = new Float32Array(pos.count);
    for (let i = 0; i < pos.count; i += 1) {
      const py = pos.getY(i) + Math.cos((pos.getX(i) / 1.52) * Math.PI * 0.5) * 0.18;
      pos.setY(i, py);
      baseY[i] = py;
    }
    awningGeo.computeVertexNormals();
    const awning = new THREE.Mesh(awningGeo, clothMat);
    awning.position.set(0, 2.42, 0);
    awning.castShadow = true;
    const valance = new THREE.Mesh(this.track(makeBeveledBoxGeo(3.02, 0.24, 0.05, 0.015, 1.0)), clothMat);
    valance.position.set(0, 2.12, 1.02);
    grp.add(awning, valance);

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
    this.addCollider(x, z, 1.45 * cos + 0.9 * sin, 1.45 * sin + 0.9 * cos, 2.6);
    this.addCover(x, z, 2.5);
  }

  addBrazier(x, z, { boostRing = false } = {}) {
    const grp = new THREE.Group();
    grp.position.set(x, 0, z);
    const iron = getArenaMaterial("wroughtIron");
    const stone = getArenaMaterial("limestone");
    const plinth = new THREE.Mesh(this.track(new THREE.CylinderGeometry(0.46, 0.54, 0.18, 12)), stone);
    plinth.position.y = 0.09;
    plinth.receiveShadow = true;
    grp.add(plinth);

    const bowlPts = [[0.16, 0.16], [0.24, 0.56], [0.54, 0.7], [0.58, 0.9], [0.46, 0.9], [0.16, 0.64], [0, 0.64]].map(([a, b]) => new THREE.Vector2(a, b));
    const bowl = new THREE.Mesh(this.track(applyWorldBoxUVs(new THREE.LatheGeometry(bowlPts, 14), 1.0)), iron);
    bowl.castShadow = true;
    grp.add(bowl);

    const emberMat = new THREE.MeshStandardMaterial({
      color: 0xff6b1a,
      emissive: 0xff5a00,
      emissiveIntensity: 1.85,
      roughness: 0.4
    });
    const embers = new THREE.Mesh(new THREE.SphereGeometry(0.36, 10, 8), emberMat);
    embers.scale.set(1, 0.45, 1);
    embers.position.y = 0.78;
    grp.add(embers);

    if (boostRing) {
      const warmRing = new THREE.Mesh(
        this.track(new THREE.RingGeometry(1.55, 1.75, 28).rotateX(-Math.PI / 2)),
        new THREE.MeshBasicMaterial({ color: 0xf59e0b, transparent: true, opacity: 0.48, side: THREE.DoubleSide })
      );
      warmRing.position.y = 0.03;
      grp.add(warmRing);
      this.addEffectZone((px, py, pz) => {
        if (Math.hypot(px - x, pz - z) <= 1.85 && py < 0.8) {
          return { triggerBoost: true, boostMult: 1.4, boostDur: 2.8, label: "BONFIRE WARMTH BOOST", kind: "boost" };
        }
        return null;
      });
    }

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
        s.mesh.position.set(Math.cos(t * 2 + s.ang) * (0.12 + u * 0.18), 0.82 + u * 1.35, Math.sin(t * 2 + s.ang) * (0.12 + u * 0.18));
        s.mesh.scale.setScalar(1 - u * 0.8);
      }
    });
    this.group.add(grp);
    this.addCollider(x, z, 0.58, 0.58, 1.1);
  }

  addArchedBridge(cx, cz, span, width, { axis = "x", stone = false, height = 1.25 } = {}) {
    const grp = new THREE.Group();
    grp.position.set(cx, 0, cz);
    if (axis === "z") grp.rotation.y = Math.PI / 2;
    const mat = getArenaMaterial(stone ? "limestone" : "timberPlank");
    const trimMat = getArenaMaterial(stone ? "marble" : "nordicTimber");
    const segs = 14;
    const segLen = span / segs;

    for (let i = 0; i < segs; i += 1) {
      const u = (i + 0.5) / segs;
      const x = (u - 0.5) * span;
      const archY = Math.sin(u * Math.PI) * height;
      const slope = Math.cos(u * Math.PI) * Math.PI * (height / span);
      const ang = Math.atan(slope);
      const plank = new THREE.Mesh(this.track(makeBeveledBoxGeo(segLen + 0.1, 0.2, width, 0.025, 1.4)), mat);
      plank.position.set(x, archY, 0);
      plank.rotation.z = ang;
      plank.castShadow = true;
      plank.receiveShadow = true;
      grp.add(plank);

      for (const sz of [-width * 0.44, width * 0.44]) {
        const rib = new THREE.Mesh(this.track(makeBeveledBoxGeo(segLen + 0.12, 0.24, 0.22, 0.02, 1.2)), trimMat);
        rib.position.set(x, archY - 0.16, sz);
        rib.rotation.z = ang;
        rib.castShadow = true;
        grp.add(rib);
      }
    }

    const pierGeo = this.track(makeBeveledBoxGeo(0.55, 1.2, 0.55, 0.03, 1.2));
    const postGeo = this.track(makeBeveledBoxGeo(0.16, 0.82, 0.16, 0.02, 1.0));
    for (const sz of [-width * 0.48, width * 0.48]) {
      for (const endX of [-span * 0.5, span * 0.5]) {
        const pier = new THREE.Mesh(pierGeo, trimMat);
        pier.position.set(endX, 0.32, sz);
        pier.castShadow = true;
        grp.add(pier);
      }
      const railPts = [];
      for (let i = 0; i <= 6; i += 1) {
        const u = i / 6;
        const x = (u - 0.5) * span;
        const archY = Math.sin(u * Math.PI) * height;
        railPts.push([x, archY + 0.86, sz]);
        const p = new THREE.Mesh(postGeo, trimMat);
        p.position.set(x, archY + 0.44, sz);
        p.castShadow = true;
        grp.add(p);
      }
      const rail = new THREE.Mesh(this.track(makeTaperedCurveTrunkGeo(railPts, 0.075, 0.075, 8, 14)), trimMat);
      rail.castShadow = true;
      grp.add(rail);
    }
    this.group.add(grp);

    const surface = stone ? "cobblestone" : "timber";
    const halfW = width * 0.5;
    if (axis === "x") {
      this.addRamp(cx - span * 0.5, cx, cz - halfW, cz + halfW, "x", 0.06, height + 0.1, surface);
      this.addRamp(cx, cx + span * 0.5, cz - halfW, cz + halfW, "x", height + 0.1, 0.06, surface);
    } else {
      this.addRamp(cx - halfW, cx + halfW, cz - span * 0.5, cz, "z", 0.06, height + 0.1, surface);
      this.addRamp(cx - halfW, cx + halfW, cz, cz + span * 0.5, "z", height + 0.1, 0.06, surface);
    }
  }

  addLanternPost(x, z, { iron = true, height = 3.1, dashShrine = false } = {}) {
    const grp = new THREE.Group();
    grp.position.set(x, 0, z);
    const postMat = getArenaMaterial(iron ? "wroughtIron" : "nordicTimber");
    const stoneMat = getArenaMaterial("limestone");
    const base = new THREE.Mesh(this.track(new THREE.CylinderGeometry(0.22, 0.28, 0.36, 10)), stoneMat);
    base.position.y = 0.18;
    const pole = new THREE.Mesh(this.track(new THREE.CylinderGeometry(0.065, 0.095, height - 0.5, 10)), postMat);
    pole.position.y = 0.36 + (height - 0.5) * 0.5;
    pole.castShadow = true;
    const arm = new THREE.Mesh(this.track(makeBeveledBoxGeo(0.52, 0.08, 0.08, 0.015, 0.8)), postMat);
    arm.position.set(0.2, height - 0.18, 0);
    const glassMat = new THREE.MeshStandardMaterial({
      color: dashShrine ? 0xa5f3fc : 0xffe49e,
      emissive: dashShrine ? 0x22d3ee : 0xff9f2e,
      emissiveIntensity: 1.4,
      roughness: 0.2
    });
    const lantern = new THREE.Mesh(this.track(new THREE.CylinderGeometry(0.15, 0.11, 0.34, 6)), glassMat);
    lantern.position.set(0.4, height - 0.4, 0);
    const roof = new THREE.Mesh(this.track(new THREE.ConeGeometry(0.2, 0.16, 6)), postMat);
    roof.position.set(0.4, height - 0.18, 0);
    grp.add(base, pole, arm, lantern, roof);

    if (dashShrine) {
      const ring = new THREE.Mesh(
        this.track(new THREE.RingGeometry(1.25, 1.48, 26).rotateX(-Math.PI / 2)),
        new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.56, side: THREE.DoubleSide })
      );
      ring.position.y = 0.03;
      grp.add(ring);
      this.addEffectZone((px, py, pz) => {
        if (Math.hypot(px - x, pz - z) <= 1.55 && py < 0.8) {
          return { triggerBoost: true, boostMult: 1.45, boostDur: 3.0, label: "LANTERN DASH BOOST", kind: "boost" };
        }
        return null;
      });
    }
    this.group.add(grp);
    this.addCollider(x, z, 0.26, 0.26, height);
  }

  addBarrelCrateCluster(x, z, rotY = 0) {
    const grp = new THREE.Group();
    grp.position.set(x, 0, z);
    grp.rotation.y = rotY;
    const wood = getArenaMaterial("timberPlank");
    const iron = getArenaMaterial("wroughtIron");
    const barrelPts = [[0, 0], [0.28, 0], [0.35, 0.25], [0.37, 0.46], [0.35, 0.67], [0.28, 0.92], [0, 0.92]].map(([a, b]) => new THREE.Vector2(a, b));
    const barrelGeo = this.track(applyWorldBoxUVs(new THREE.LatheGeometry(barrelPts, 14), 1.0));
    const hoopGeo = this.track(new THREE.TorusGeometry(0.355, 0.018, 6, 16).rotateX(Math.PI / 2));

    for (const [bx, bz] of [[-0.38, 0.18], [0.34, 0.32]]) {
      const brl = new THREE.Mesh(barrelGeo, wood);
      brl.position.set(bx, 0, bz);
      brl.castShadow = true;
      brl.receiveShadow = true;
      grp.add(brl);
      for (const hy of [0.22, 0.7]) {
        const hp = new THREE.Mesh(hoopGeo, iron);
        hp.position.set(bx, hy, bz);
        grp.add(hp);
      }
    }
    const crate = new THREE.Mesh(this.track(makeBeveledBoxGeo(0.86, 0.82, 0.86, 0.03, 1.1)), wood);
    crate.position.set(0.28, 0.41, -0.38);
    crate.rotation.y = 0.25;
    crate.castShadow = true;
    crate.receiveShadow = true;
    const topCrate = new THREE.Mesh(this.track(makeBeveledBoxGeo(0.58, 0.56, 0.58, 0.025, 1.0)), wood);
    topCrate.position.set(0.24, 1.1, -0.36);
    topCrate.rotation.y = -0.35;
    topCrate.castShadow = true;
    grp.add(crate, topCrate);
    this.group.add(grp);
    this.addCollider(x, z, 0.92, 0.92, 1.5);
    this.addCover(x, z, 1.9);
  }

  addPennantPole(x, z, bannerHex = "#f59e0b") {
    const grp = new THREE.Group();
    grp.position.set(x, 0, z);
    const wood = getArenaMaterial("nordicTimber");
    const brass = getArenaMaterial("brass");
    const base = new THREE.Mesh(this.track(new THREE.CylinderGeometry(0.2, 0.26, 0.3, 10)), getArenaMaterial("limestone"));
    base.position.y = 0.15;
    const pole = new THREE.Mesh(this.track(new THREE.CylinderGeometry(0.055, 0.08, 4.4, 10)), wood);
    pole.position.y = 2.2;
    pole.castShadow = true;
    const finial = new THREE.Mesh(this.track(new THREE.SphereGeometry(0.11, 10, 8)), brass);
    finial.position.y = 4.46;
    grp.add(base, pole, finial);

    const flagShape = new THREE.Shape();
    flagShape.moveTo(0, 0);
    flagShape.lineTo(1.45, 0.22);
    flagShape.lineTo(0, 0.56);
    flagShape.closePath();
    const flagGeo = this.track(new THREE.ShapeGeometry(flagShape, 8));
    const flagMat = applyWindSway(
      new THREE.MeshStandardMaterial({ color: new THREE.Color(bannerHex), roughness: 0.72, side: THREE.DoubleSide }),
      { amp: 0.09, freq: 2.8, yBias: -0.2 }
    );
    const flag = new THREE.Mesh(flagGeo, flagMat);
    flag.position.set(0.05, 3.72, 0);
    flag.castShadow = true;
    grp.add(flag);
    this.animators.push((_dt, t) => {
      flag.rotation.y = Math.sin(t * 2.6 + x * 0.5) * 0.28;
    });
    this.group.add(grp);
    this.addCollider(x, z, 0.22, 0.22, 4.4);
  }

  addStoneBench(x, z, rotY = 0, matName = "limestone") {
    const grp = new THREE.Group();
    grp.position.set(x, 0, z);
    grp.rotation.y = rotY;
    const mat = getArenaMaterial(matName);
    const seat = new THREE.Mesh(this.track(makeBeveledBoxGeo(2.1, 0.14, 0.62, 0.03, 1.3)), mat);
    seat.position.y = 0.52;
    seat.castShadow = true;
    seat.receiveShadow = true;
    grp.add(seat);
    for (const lx of [-0.76, 0.76]) {
      const leg = new THREE.Mesh(this.track(makeBeveledBoxGeo(0.24, 0.48, 0.54, 0.03, 1.1)), mat);
      leg.position.set(lx, 0.24, 0);
      leg.castShadow = true;
      grp.add(leg);
    }
    this.group.add(grp);
    const cos = Math.abs(Math.cos(rotY));
    const sin = Math.abs(Math.sin(rotY));
    this.addCollider(x, z, 1.08 * cos + 0.34 * sin, 1.08 * sin + 0.34 * cos, 0.65);
  }

  addGardenUrn(x, z, matName = "marble") {
    const grp = new THREE.Group();
    grp.position.set(x, 0, z);
    const mat = getArenaMaterial(matName);
    const hedgeMat = getArenaMaterial("topiaryHedge");
    const pts = [[0, 0], [0.34, 0], [0.36, 0.14], [0.22, 0.22], [0.18, 0.45], [0.44, 0.72], [0.48, 0.88], [0.4, 0.92], [0.34, 0.82]].map(([a, b]) => new THREE.Vector2(a, b));
    const urn = new THREE.Mesh(this.track(applyWorldBoxUVs(new THREE.LatheGeometry(pts, 16), 1.0)), mat);
    urn.castShadow = true;
    const shrub = new THREE.Mesh(this.track(makeDisplacedBoulderGeo(Math.round(Math.abs(x * 19 + z * 11)), 0.44, 0.52, 0.44, 1)), hedgeMat);
    shrub.position.y = 1.05;
    shrub.castShadow = true;
    grp.add(urn, shrub);
    this.group.add(grp);
    this.addCollider(x, z, 0.48, 0.48, 1.5);
  }

  addWoodenFence(x0, z0, x1, z1) {
    const wood = getArenaMaterial("timberPlank");
    const dx = x1 - x0;
    const dz = z1 - z0;
    const len = Math.hypot(dx, dz);
    const posts = Math.max(2, Math.round(len / 2.2) + 1);
    const ry = Math.atan2(dx, dz);
    const postGeo = this.track(makeBeveledBoxGeo(0.16, 1.05, 0.16, 0.02, 1.0));
    for (let i = 0; i < posts; i += 1) {
      const u = i / (posts - 1);
      const p = new THREE.Mesh(postGeo, wood);
      p.position.set(x0 + dx * u, 0.52, z0 + dz * u);
      p.rotation.y = ry;
      p.castShadow = true;
      this.group.add(p);
    }
    const railGeo = this.track(makeBeveledBoxGeo(0.1, 0.12, len, 0.015, 1.4));
    for (const hy of [0.42, 0.82]) {
      const r = new THREE.Mesh(railGeo, wood);
      r.position.set((x0 + x1) * 0.5, hy, (z0 + z1) * 0.5);
      r.rotation.y = ry;
      r.castShadow = true;
      this.group.add(r);
    }
    const mx = (x0 + x1) * 0.5;
    const mz = (z0 + z1) * 0.5;
    const cos = Math.abs(Math.cos(ry));
    const sin = Math.abs(Math.sin(ry));
    this.addCollider(mx, mz, (0.18 * cos + len * sin) * 0.5, (0.18 * sin + len * cos) * 0.5, 1.1);
  }

  addDirectionSignpost(x, z, rotY = 0) {
    const grp = new THREE.Group();
    grp.position.set(x, 0, z);
    grp.rotation.y = rotY;
    const wood = getArenaMaterial("nordicTimber");
    const plank = getArenaMaterial("timberPlank");
    const post = new THREE.Mesh(this.track(new THREE.CylinderGeometry(0.08, 0.11, 2.3, 8)), wood);
    post.position.y = 1.15;
    post.castShadow = true;
    const boardA = new THREE.Mesh(this.track(makeBeveledBoxGeo(1.05, 0.24, 0.07, 0.015, 1.0)), plank);
    boardA.position.set(0.32, 1.92, 0.08);
    boardA.rotation.y = 0.22;
    const boardB = new THREE.Mesh(this.track(makeBeveledBoxGeo(0.92, 0.22, 0.07, 0.015, 1.0)), plank);
    boardB.position.set(-0.28, 1.62, -0.08);
    boardB.rotation.y = -0.35;
    grp.add(post, boardA, boardB);
    this.group.add(grp);
    this.addCollider(x, z, 0.24, 0.24, 2.3);
  }

  addWildflowerField(count, seed, avoidFn = null) {
    const rng = makeRng(seed);
    const stemGeo = this.track(new THREE.CylinderGeometry(0.02, 0.035, 0.34, 5).translate(0, 0.17, 0));
    const bloomGeo = this.track(new THREE.DodecahedronGeometry(0.085, 0).translate(0, 0.36, 0));
    const stemMat = applyWindSway(new THREE.MeshStandardMaterial({ color: 0x437c34, roughness: 0.82 }), { amp: 0.04, freq: 2.2, yBias: 0.02 });
    const bloomMats = [
      applyWindSway(new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.6 }), { amp: 0.04, freq: 2.2, yBias: 0.02 }),
      applyWindSway(new THREE.MeshStandardMaterial({ color: 0xf472b6, roughness: 0.6 }), { amp: 0.04, freq: 2.2, yBias: 0.02 }),
      applyWindSway(new THREE.MeshStandardMaterial({ color: 0x60a5fa, roughness: 0.6 }), { amp: 0.04, freq: 2.2, yBias: 0.02 })
    ];
    const m4 = new THREE.Matrix4();
    for (let i = 0; i < count; i += 1) {
      const x = (rng() - 0.5) * 42;
      const z = (rng() - 0.5) * 42;
      if (avoidFn && avoidFn(x, z)) continue;
      m4.makeRotationY(rng() * Math.PI * 2).setPosition(x, 0, z);
      this.addInstanced("wf_stem", stemGeo, stemMat, m4, { castShadow: false });
      this.addInstanced(`wf_bloom_${i % 3}`, bloomGeo, bloomMats[i % 3], m4, { castShadow: false });
    }
  }

  addCattailReeds(count, seed, posFn) {
    const rng = makeRng(seed);
    const stalkGeo = this.track(new THREE.CylinderGeometry(0.022, 0.04, 1.25, 6).translate(0, 0.62, 0));
    const headGeo = this.track(new THREE.CylinderGeometry(0.048, 0.048, 0.26, 7).translate(0, 1.05, 0));
    const stalkMat = applyWindSway(new THREE.MeshStandardMaterial({ color: 0x4f863b, roughness: 0.78 }), { amp: 0.075, freq: 1.95, yBias: 0.05 });
    const headMat = applyWindSway(new THREE.MeshStandardMaterial({ color: 0x5c361c, roughness: 0.9 }), { amp: 0.075, freq: 1.95, yBias: 0.05 });
    const m4 = new THREE.Matrix4();
    for (let i = 0; i < count; i += 1) {
      const [x, y, z] = posFn(i, rng);
      m4.makeRotationZ((rng() - 0.5) * 0.24).setPosition(x, y, z);
      this.addInstanced("reed_stalk", stalkGeo, stalkMat, m4, { castShadow: false });
      if (i % 2 === 0) {
        this.addInstanced("reed_head", headGeo, headMat, m4, { castShadow: false });
      }
    }
  }

  addLavaCrater(x, z, rx = 2.2, rz = 1.6, rotY = 0, burnDur = 2.0) {
    const grp = new THREE.Group();
    grp.position.set(x, 0, z);
    grp.rotation.y = rotY;
    const basalt = getArenaMaterial("basalt");
    const lavaBase = getArenaMaterial("lavaCrust");
    const lavaMat = lavaBase.clone();
    lavaMat.map = lavaBase.map.clone();
    lavaMat.map.needsUpdate = true;
    if (lavaBase.emissiveMap) {
      lavaMat.emissiveMap = lavaBase.emissiveMap.clone();
      lavaMat.emissiveMap.needsUpdate = true;
    }

    const rimCount = 12;
    for (let i = 0; i < rimCount; i += 1) {
      const a = (i / rimCount) * Math.PI * 2;
      const rock = new THREE.Mesh(this.track(makeDisplacedBoulderGeo(Math.round(Math.abs(x * 17 + z * 23)) + i, 0.44, 0.3 + (i % 2) * 0.12, 0.4, 1)), basalt);
      rock.position.set(Math.cos(a) * rx, 0.1, Math.sin(a) * rz);
      rock.rotation.y = a;
      rock.castShadow = true;
      grp.add(rock);
    }

    const poolGeo = this.track(new THREE.CylinderGeometry(1, 0.92, 0.12, 24));
    poolGeo.scale(rx * 0.92, 1, rz * 0.92);
    const pool = new THREE.Mesh(poolGeo, lavaMat);
    pool.position.y = 0.03;
    grp.add(pool);

    const emberMat = new THREE.MeshStandardMaterial({ color: 0xff9e2c, emissive: 0xff5500, emissiveIntensity: 1.9 });
    const sparkGeo = this.track(new THREE.OctahedronGeometry(0.055, 0));
    const sparks = [];
    for (let i = 0; i < 6; i += 1) {
      const sp = new THREE.Mesh(sparkGeo, emberMat);
      grp.add(sp);
      sparks.push({ mesh: sp, ph: i / 6, ang: i * 1.05 });
    }
    this.animators.push((_dt, t) => {
      lavaMat.emissiveIntensity = 1.6 + Math.sin(t * 3.4 + x) * 0.38;
      lavaMat.map.offset.x = (t * 0.025) % 1;
      if (lavaMat.emissiveMap) lavaMat.emissiveMap.offset.x = (t * 0.025) % 1;
      for (const s of sparks) {
        const u = (t * 0.65 + s.ph) % 1;
        s.mesh.position.set(Math.cos(s.ang + t) * rx * 0.55, 0.12 + u * 1.4, Math.sin(s.ang + t) * rz * 0.55);
        s.mesh.scale.setScalar(1 - u * 0.78);
      }
    });
    this.group.add(grp);

    const cos = Math.cos(-rotY);
    const sin = Math.sin(-rotY);
    this.addEffectZone((px, py, pz) => {
      if (py > 0.55) return null;
      const dx = px - x;
      const dz = pz - z;
      const lx = dx * cos - dz * sin;
      const lz = dx * sin + dz * cos;
      if ((lx * lx) / ((rx * 0.88) ** 2) + (lz * lz) / ((rz * 0.88) ** 2) <= 1) {
        return { triggerBurn: true, burnDur, label: "LAVA BURN - STATIC!", kind: "burn" };
      }
      return null;
    });
  }

  addCinderFissure(x, z, len = 3.6, rotY = 0) {
    this.addLavaCrater(x, z, len * 0.5, 0.72, rotY, 1.6);
  }

  addSteamGeyser(x, z) {
    const grp = new THREE.Group();
    grp.position.set(x, 0, z);
    const basalt = getArenaMaterial("basalt");
    const conePts = [[0.78, 0], [0.58, 0.34], [0.36, 0.52], [0.24, 0.52], [0.18, 0.2]].map(([a, b]) => new THREE.Vector2(a, b));
    const cone = new THREE.Mesh(this.track(applyWorldBoxUVs(new THREE.LatheGeometry(conePts, 14), 1.0)), basalt);
    cone.castShadow = true;
    grp.add(cone);

    const puffMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, transparent: true, opacity: 0.62, roughness: 0.9 });
    const puffGeo = this.track(new THREE.SphereGeometry(0.28, 8, 6));
    const puffs = [];
    for (let i = 0; i < 5; i += 1) {
      const p = new THREE.Mesh(puffGeo, puffMat);
      grp.add(p);
      puffs.push({ mesh: p, ph: i / 5 });
    }
    this.animators.push((_dt, t) => {
      const active = Math.sin(t * 1.3 + x) > -0.2;
      for (const p of puffs) {
        const u = (t * 0.9 + p.ph) % 1;
        p.mesh.visible = active;
        p.mesh.position.set(Math.sin(t * 3 + p.ph * 6) * 0.18 * u, 0.48 + u * 2.4, Math.cos(t * 2.5 + p.ph * 6) * 0.18 * u);
        p.mesh.scale.setScalar(0.65 + u * 1.45);
      }
    });
    this.group.add(grp);

    this.addEffectZone((px, py, pz, t) => {
      if (Math.hypot(px - x, pz - z) <= 1.35 && py < 1.2 && Math.sin(t * 1.3 + x) > -0.2) {
        return { triggerBoost: true, boostMult: 1.55, boostDur: 2.6, triggerHop: true, label: "STEAM GEYSER LAUNCH!", kind: "boost" };
      }
      return null;
    });
  }

  addShoreFoamRing(cx, cz, innerR, outerR, y = -0.048) {
    const foamMat = new THREE.MeshBasicMaterial({
      color: 0xe6fbff,
      transparent: true,
      opacity: 0.42,
      depthWrite: false,
      side: THREE.DoubleSide
    });
    const ring = new THREE.Mesh(this.track(new THREE.RingGeometry(innerR, outerR, 40).rotateX(-Math.PI / 2)), foamMat);
    ring.position.set(cx, y, cz);
    this.group.add(ring);
    this.animators.push((_dt, t) => {
      foamMat.opacity = 0.34 + Math.sin(t * 2.1 + cx) * 0.1;
      ring.scale.setScalar(1 + Math.sin(t * 1.7) * 0.014);
    });
  }

  addSunbeams(beams = [], colorHex = "#fff4c8", opacity = 0.095) {
    const mat = new THREE.MeshBasicMaterial({
      map: getSunbeamTexture(),
      color: new THREE.Color(colorHex),
      transparent: true,
      opacity,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide
    });
    const planeGeo = this.track(new THREE.PlaneGeometry(3.6, 10.5));
    for (let i = 0; i < beams.length; i += 1) {
      const [bx, by, bz, tiltZ = -0.32] = beams[i];
      const holder = new THREE.Group();
      holder.position.set(bx, by, bz);
      holder.rotation.z = tiltZ;
      holder.rotation.x = 0.14;
      const pA = new THREE.Mesh(planeGeo, mat);
      const pB = new THREE.Mesh(planeGeo, mat);
      pB.rotation.y = Math.PI * 0.5;
      holder.add(pA, pB);
      this.group.add(holder);
    }
    this.animators.push((_dt, t) => {
      mat.opacity = opacity * (0.82 + Math.sin(t * 0.85) * 0.18);
    });
  }

  addBiomeParticles({ kind = "pollen", count = 76, colorHex = "#fde68a", areaHalf = 21, yMin = 0.35, yMax = 4.6, size = 0.16 } = {}) {
    const rng = makeRng(kind.length * 977 + count * 13);
    const positions = new Float32Array(count * 3);
    const seeds = new Float32Array(count * 3);
    for (let i = 0; i < count; i += 1) {
      positions[i * 3] = (rng() * 2 - 1) * areaHalf;
      positions[i * 3 + 1] = yMin + rng() * (yMax - yMin);
      positions[i * 3 + 2] = (rng() * 2 - 1) * areaHalf;
      seeds[i * 3] = rng() * Math.PI * 2;
      seeds[i * 3 + 1] = 0.55 + rng() * 0.85;
      seeds[i * 3 + 2] = (rng() - 0.5) * 2;
    }
    const geo = this.track(new THREE.BufferGeometry());
    const posAttr = new THREE.BufferAttribute(positions, 3);
    geo.setAttribute("position", posAttr);
    const additive = kind === "embers" || kind === "fireflies" || kind === "spores" || kind === "glints";
    const mat = new THREE.PointsMaterial({
      map: getSoftParticleTexture(),
      color: new THREE.Color(colorHex),
      size,
      transparent: true,
      opacity: kind === "snow" ? 0.84 : additive ? 0.88 : 0.62,
      blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending,
      depthWrite: false,
      sizeAttenuation: true
    });
    this.track(mat);
    const pts = new THREE.Points(geo, mat);
    this.group.add(pts);

    const spanY = Math.max(0.5, yMax - yMin);
    const spanXZ = areaHalf * 2;
    this.animators.push((dt, t) => {
      const arr = posAttr.array;
      for (let i = 0; i < count; i += 1) {
        const i3 = i * 3;
        const ph = seeds[i3];
        const sp = seeds[i3 + 1];
        if (kind === "snow") {
          arr[i3 + 1] -= dt * (0.75 * sp);
          arr[i3] += Math.sin(t * 1.2 + ph) * dt * 0.55;
          arr[i3 + 2] += Math.cos(t * 1.0 + ph) * dt * 0.4;
          if (arr[i3 + 1] < yMin) arr[i3 + 1] += spanY;
        } else if (kind === "embers" || kind === "spores") {
          const rise = kind === "embers" ? 1.15 : 0.48;
          arr[i3 + 1] += dt * rise * sp;
          arr[i3] += Math.sin(t * 1.8 + ph) * dt * 0.45;
          arr[i3 + 2] += Math.cos(t * 1.5 + ph) * dt * 0.45;
          if (arr[i3 + 1] > yMax) arr[i3 + 1] -= spanY;
        } else if (kind === "sand") {
          arr[i3] += dt * 3.2 * sp;
          arr[i3 + 1] += Math.sin(t * 2.4 + ph) * dt * 0.28;
          if (arr[i3] > areaHalf) arr[i3] -= spanXZ;
        } else {
          // pollen, fireflies, glints
          arr[i3] += Math.sin(t * 0.9 * sp + ph) * dt * 0.48;
          arr[i3 + 1] += Math.sin(t * 1.4 * sp + ph * 1.3) * dt * 0.25;
          arr[i3 + 2] += Math.cos(t * 0.85 * sp + ph) * dt * 0.48;
        }
      }
      posAttr.needsUpdate = true;
    });
  }

  addSpeedFungus(x, z, colorKind = "cyan", scale = 0.82, seed = 1, { bouncy = false, jumpVel = 7.8 } = {}) {
    const shroom = buildGiantToadstool({ colorKind, scale, seed });
    shroom.group.position.set(x, 0, z);
    const ringHex = colorKind === "magenta" ? 0xf472b6 : colorKind === "violet" ? 0xa78bfa : 0x22d3ee;
    const sporeRing = new THREE.Mesh(
      this.track(new THREE.RingGeometry(1.25 * scale + 0.35, 1.45 * scale + 0.38, 28).rotateX(-Math.PI / 2)),
      new THREE.MeshBasicMaterial({ color: ringHex, transparent: true, opacity: 0.55, side: THREE.DoubleSide })
    );
    sporeRing.position.y = 0.03;
    shroom.group.add(sporeRing);
    this.group.add(shroom.group);
    this.addCollider(x, z, 0.34 * scale, 0.34 * scale, 2.2 * scale);
    this.addCover(x, z, 1.8 * scale + 0.6);

    let bouncePulse = 0;
    this.animators.push((dt, t) => {
      shroom.glowMat.emissiveIntensity = 0.76 + Math.sin(t * 2.4 + seed) * 0.24 + (bouncePulse > 0 ? 0.55 : 0);
      sporeRing.scale.setScalar(1 + Math.sin(t * 3.0 + seed) * 0.06);
      if (bouncePulse > 0 && shroom.capHead) {
        bouncePulse = Math.max(0, bouncePulse - dt * 2.6);
        const w = Math.sin((1 - bouncePulse) * Math.PI * 3.2) * bouncePulse;
        shroom.capHead.scale.set(1 + w * 0.28, 1 - w * 0.34, 1 + w * 0.28);
      } else if (shroom.capHead) {
        shroom.capHead.scale.set(1, 1, 1);
      }
    });

    const boostR = 1.45 * scale + 0.5;
    this.addEffectZone((px, py, pz) => {
      if (Math.hypot(px - x, pz - z) <= boostR && py < 1.35) {
        if (bouncy) {
          if (bouncePulse <= 0.15) bouncePulse = 1.0;
          return {
            triggerBoost: true,
            boostMult: 1.48,
            boostDur: 3.5,
            triggerHop: true,
            triggerBounce: true,
            jumpVel,
            label: "BOUNCY TOADSTOOL LAUNCH!",
            kind: "boost"
          };
        }
        return { triggerBoost: true, boostMult: 1.48, boostDur: 3.5, label: "SPORE SPEED BOOST!", kind: "boost" };
      }
      return null;
    });
  }

  addSpeedRunePad(x, z, colorHex = "#38bdf8", label = "RUNE HASTE BOOST!") {
    const grp = new THREE.Group();
    grp.position.set(x, 0.02, z);
    const stone = getArenaMaterial("marble");
    const disc = new THREE.Mesh(this.track(new THREE.CylinderGeometry(1.25, 1.35, 0.08, 24)), stone);
    disc.receiveShadow = true;
    const ringMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color(colorHex),
      emissive: new THREE.Color(colorHex),
      emissiveIntensity: 1.35,
      roughness: 0.3
    });
    const outer = new THREE.Mesh(this.track(new THREE.RingGeometry(0.92, 1.12, 24).rotateX(-Math.PI / 2)), ringMat);
    outer.position.y = 0.05;
    const inner = new THREE.Mesh(this.track(new THREE.RingGeometry(0.36, 0.54, 6).rotateX(-Math.PI / 2)), ringMat);
    inner.position.y = 0.055;
    grp.add(disc, outer, inner);
    this.animators.push((_dt, t) => {
      inner.rotation.z = t * 1.6;
    });
    this.group.add(grp);

    this.addEffectZone((px, py, pz) => {
      if (Math.hypot(px - x, pz - z) <= 1.3 && py < 0.8) {
        return { triggerBoost: true, boostMult: 1.45, boostDur: 3.0, label, kind: "boost" };
      }
      return null;
    });
  }

  addSpringVaultPad(x, z, label = "SPRING VAULT DASH!") {
    const grp = new THREE.Group();
    grp.position.set(x, 0, z);
    const wood = getArenaMaterial("timberPlank");
    const brass = getArenaMaterial("brass");
    const base = new THREE.Mesh(this.track(new THREE.CylinderGeometry(0.98, 1.08, 0.14, 18)), brass);
    base.position.y = 0.07;
    const top = new THREE.Mesh(this.track(new THREE.CylinderGeometry(0.84, 0.84, 0.1, 18)), wood);
    top.position.y = 0.22;
    top.castShadow = true;
    const rim = new THREE.Mesh(
      this.track(new THREE.RingGeometry(0.62, 0.78, 18).rotateX(-Math.PI / 2)),
      new THREE.MeshStandardMaterial({ color: 0xfacc15, emissive: 0xf59e0b, emissiveIntensity: 1.25 })
    );
    rim.position.y = 0.28;
    grp.add(base, top, rim);
    this.animators.push((_dt, t) => {
      top.position.y = 0.21 + Math.sin(t * 4.2 + x) * 0.03;
      rim.position.y = top.position.y + 0.055;
    });
    this.group.add(grp);

    this.addEffectZone((px, py, pz) => {
      if (Math.hypot(px - x, pz - z) <= 1.08 && py < 0.8) {
        return { triggerBoost: true, boostMult: 1.56, boostDur: 2.3, triggerHop: true, label, kind: "boost" };
      }
      return null;
    });
  }

  addSlowPuddle(x, z, rx = 2.1, rz = 1.7, { kind = "mud", label = "STICKY MUD - SLOWED", mult = 0.62 } = {}) {
    const matName = kind === "snow" ? "alpineSnow" : kind === "sand" ? "desertSand" : "mudSludge";
    const mat = kind === "sap"
      ? new THREE.MeshPhysicalMaterial({ color: 0xd97706, roughness: 0.14, clearcoat: 0.9, transparent: true, opacity: 0.86 })
      : kind === "mist"
        ? new THREE.MeshStandardMaterial({ color: 0x7dd3fc, emissive: 0x0284c7, emissiveIntensity: 0.55, transparent: true, opacity: 0.42 })
        : getArenaMaterial(matName);
    const geo = this.track(new THREE.CylinderGeometry(1, 0.96, kind === "snow" ? 0.22 : 0.06, 22));
    geo.scale(rx, 1, rz);
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(x, kind === "snow" ? 0.08 : 0.025, z);
    mesh.receiveShadow = true;
    this.group.add(mesh);
    if (kind === "mud" || kind === "sap") {
      this.addSurfaceZone(x, z, rx * 0.85, rz * 0.85, "mud");
    }

    this.addEffectZone((px, py, pz) => {
      if (py > 0.45) return null;
      const nx = (px - x) / rx;
      const nz = (pz - z) / rz;
      if (nx * nx + nz * nz <= 1) {
        return { speedMult: mult, label, kind: "slow", triggerSlow: true };
      }
      return null;
    });
  }

  addWindGustLane(cx, cz, len, width, dirYaw, { pushSpeed = 2.4, boostMult = 1.36, label = "WIND GUST LANE" } = {}) {
    const grp = new THREE.Group();
    grp.position.set(cx, 0, cz);
    grp.rotation.y = dirYaw;
    const ribbonMat = new THREE.MeshBasicMaterial({ color: 0xbae6fd, transparent: true, opacity: 0.42, side: THREE.DoubleSide });
    const ribbonGeo = this.track(new THREE.PlaneGeometry(0.18, 1.9).rotateX(-Math.PI / 2));
    const ribbons = [];
    for (let i = 0; i < 6; i += 1) {
      const r = new THREE.Mesh(ribbonGeo, ribbonMat);
      grp.add(r);
      ribbons.push({ mesh: r, lane: ((i % 3) - 1) * (width * 0.3), ph: i / 6, y: 0.22 + (i % 2) * 0.28 });
    }
    this.animators.push((_dt, t) => {
      for (const r of ribbons) {
        const u = (t * 1.15 + r.ph) % 1;
        r.mesh.position.set(r.lane, r.y, (u - 0.5) * len);
      }
    });
    this.group.add(grp);

    const vx = Math.sin(dirYaw) * pushSpeed;
    const vz = Math.cos(dirYaw) * pushSpeed;
    const cos = Math.cos(-dirYaw);
    const sin = Math.sin(-dirYaw);
    this.addEffectZone((px, py, pz) => {
      if (py > 2.6) return null;
      const dx = px - cx;
      const dz = pz - cz;
      const lx = dx * cos - dz * sin;
      const lz = dx * sin + dz * cos;
      if (Math.abs(lx) <= width * 0.5 && Math.abs(lz) <= len * 0.5) {
        return { pushX: vx, pushZ: vz, speedMult: boostMult, label, kind: "boost" };
      }
      return null;
    });
  }

  addClockworkGear(cx, cz, radius = 3.6, angularVel = 0.75) {
    const grp = new THREE.Group();
    grp.position.set(cx, 0.04, cz);
    const brass = getArenaMaterial("brass");
    const iron = getArenaMaterial("wroughtIron");

    const teeth = 16;
    const outerR = radius;
    const rootR = radius - 0.34;
    const innerR = radius * 0.66;
    const gearShape = new THREE.Shape();
    for (let i = 0; i < teeth; i += 1) {
      const a0 = (i / teeth) * Math.PI * 2;
      const a1 = a0 + (0.22 / teeth) * Math.PI * 2;
      const a2 = a0 + (0.5 / teeth) * Math.PI * 2;
      const a3 = a0 + (0.72 / teeth) * Math.PI * 2;
      const p0x = Math.cos(a0) * rootR;
      const p0y = Math.sin(a0) * rootR;
      if (i === 0) gearShape.moveTo(p0x, p0y);
      else gearShape.lineTo(p0x, p0y);
      gearShape.lineTo(Math.cos(a1) * outerR, Math.sin(a1) * outerR);
      gearShape.lineTo(Math.cos(a2) * outerR, Math.sin(a2) * outerR);
      gearShape.lineTo(Math.cos(a3) * rootR, Math.sin(a3) * rootR);
    }
    gearShape.closePath();
    const hole = new THREE.Path();
    hole.absarc(0, 0, innerR, 0, Math.PI * 2, true);
    gearShape.holes.push(hole);

    const rimGeo = this.track(
      applyWorldBoxUVs(new THREE.ExtrudeGeometry(gearShape, { depth: 0.14, bevelEnabled: true, bevelThickness: 0.02, bevelSize: 0.02, bevelSegments: 1 }), 1.4)
    );
    rimGeo.rotateX(Math.PI / 2);
    rimGeo.translate(0, 0.12, 0);
    const rimMesh = new THREE.Mesh(rimGeo, brass);
    rimMesh.receiveShadow = true;
    grp.add(rimMesh);

    const pit = new THREE.Mesh(this.track(new THREE.CylinderGeometry(innerR, innerR, 0.06, 24)), iron);
    pit.position.y = 0.01;
    grp.add(pit);

    const spokeGeo = this.track(makeBeveledBoxGeo(innerR * 1.95, 0.1, 0.36, 0.02, 1.2));
    for (let s = 0; s < 3; s += 1) {
      const sp = new THREE.Mesh(spokeGeo, brass);
      sp.position.y = 0.07;
      sp.rotation.y = (s / 3) * Math.PI;
      grp.add(sp);
    }

    const hub = new THREE.Mesh(this.track(new THREE.CylinderGeometry(0.82, 0.9, 0.16, 18)), brass);
    hub.position.y = 0.09;
    const coreMat = new THREE.MeshStandardMaterial({ color: 0xfef08a, emissive: 0xf59e0b, emissiveIntensity: 1.35, roughness: 0.25 });
    const core = new THREE.Mesh(this.track(new THREE.CylinderGeometry(0.48, 0.48, 0.19, 16)), coreMat);
    core.position.y = 0.1;
    grp.add(hub, core);

    this.animators.push((_dt, t) => {
      grp.rotation.y = t * angularVel;
    });
    this.group.add(grp);

    this.addEffectZone((px, py, pz) => {
      if (py > 0.5) return null;
      const dx = px - cx;
      const dz = pz - cz;
      const d = Math.hypot(dx, dz);
      if (d <= outerR) {
        const tx = angularVel * dz * 1.15;
        const tz = -angularVel * dx * 1.15;
        if (d <= 0.95) {
          return {
            pushX: tx,
            pushZ: tz,
            triggerBoost: true,
            boostMult: 1.46,
            boostDur: 2.6,
            label: "CLOCKWORK GEAR OVERDRIVE!",
            kind: "boost"
          };
        }
        return { pushX: tx, pushZ: tz, label: "SPINNING CLOCKWORK GEAR", kind: "water" };
      }
      return null;
    });
  }

  buildResult(mood) {
    this.finalizeInstances();
    const bound = (this.meta?.boundsHalf || PG_ARENA_HALF) - 0.8;
    const defaultSurface = this.meta?.surface || "cobblestone";

    const getGroundY = (x, z, curY = 0) => {
      let base = 0;
      for (const dzFn of this.depthZones) {
        const dy = dzFn(x, z);
        if (dy !== null && dy < base) base = dy;
      }
      let best = base;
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
          if (s.surface === "water" && y > 0.05) continue;
          return s.surface;
        }
      }
      if (y > 0.35 && defaultSurface === "grass") return "timber";
      return defaultSurface;
    };

    const isInFoliage = (x, z) => {
      for (const f of this.foliageZones) {
        const dx = x - f.x;
        const dz = z - f.z;
        if (dx * dx + dz * dz <= f.r * f.r) return true;
      }
      return false;
    };

    const sampleEffects = (x, y, z, t) => {
      const out = {
        speedMult: 1,
        pushX: 0,
        pushZ: 0,
        slippery: 0,
        triggerBurn: false,
        burnDur: 2.0,
        triggerBoost: false,
        boostMult: 1,
        boostDur: 0,
        triggerHop: false,
        triggerBounce: false,
        jumpVel: 5.4,
        triggerSlow: false,
        inFoliage: y < 0.75 && isInFoliage(x, z),
        label: "",
        kind: "",
        fogDensity: mood.fogDensity,
        fogHex: mood.fog
      };
      if (this.weatherFn) {
        const w = this.weatherFn(t);
        if (w) {
          if (w.fogDensity !== undefined) out.fogDensity = w.fogDensity;
          if (w.fogHex) out.fogHex = w.fogHex;
          if (w.speedMult) out.speedMult *= w.speedMult;
          if (w.pushX) out.pushX += w.pushX;
          if (w.pushZ) out.pushZ += w.pushZ;
          if (w.label) {
            out.label = w.label;
            out.kind = w.kind || "storm";
          }
        }
      }
      for (const fn of this.effectZones) {
        const p = fn(x, y, z, t);
        if (!p) continue;
        if (p.speedMult !== undefined) {
          out.speedMult = p.speedMult > 1 ? Math.max(out.speedMult, p.speedMult) : out.speedMult * p.speedMult;
        }
        if (p.pushX) out.pushX += p.pushX;
        if (p.pushZ) out.pushZ += p.pushZ;
        if (p.slippery) {
          const sv = typeof p.slippery === "number" ? p.slippery : 0.75;
          out.slippery = Math.max(out.slippery, sv);
        }
        if (p.triggerBurn) {
          out.triggerBurn = true;
          out.burnDur = Math.max(out.burnDur, p.burnDur || 2.0);
        }
        if (p.triggerBoost) {
          out.triggerBoost = true;
          out.boostMult = Math.max(out.boostMult, p.boostMult || 1.45);
          out.boostDur = Math.max(out.boostDur, p.boostDur || 3.0);
        }
        if (p.triggerHop) out.triggerHop = true;
        if (p.triggerBounce) out.triggerBounce = true;
        if (p.jumpVel) out.jumpVel = Math.max(out.jumpVel, p.jumpVel);
        if (p.triggerSlow) out.triggerSlow = true;
        if (p.label) {
          out.label = p.label;
          out.kind = p.kind || out.kind;
        }
      }
      return out;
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
      sampleEffects,
      isNearCover,
      isInFoliage,
      update: (dt, t) => {
        WIND_TIME_UNIFORM.value = t;
        for (const fn of this.animators) fn(dt, t);
      },
      dispose: () => {
        this.disposables.forEach((d) => d.dispose && d.dispose());
      }
    };
  }
}

/* ========================================================================= */
/* 11 High-Craft Interactive Arenas                                          */
/* ========================================================================= */

function buildCobblestoneSquare(b) {
  b.buildGround("cobble", { meters: 2.1 });
  b.buildPerimeterWalls("limestone", { height: 3.0 });
  b.group.add(buildExteriorHorizon({ groundHex: "#6f8e5d", ridgeHex: "#55715c", farHex: "#87a3b8" }));

  const stoneMat = getArenaMaterial("limestone");
  const woodMat = getArenaMaterial("timberPlank");

  // Central tiered fountain + refreshing mist speed-boost ring around outer splash apron
  const fountain = buildTieredFountain({ radius: 2.5 });
  b.group.add(fountain.group);
  b.addCollider(0, 0, 2.55, 2.55, 2.6);
  b.addCover(0, 0, 3.6);
  b.animators.push((dt, t) => fountain.update(dt, t));
  const mistRing = new THREE.Mesh(
    b.track(new THREE.RingGeometry(2.85, 3.95, 32).rotateX(-Math.PI / 2)),
    new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.34, side: THREE.DoubleSide })
  );
  mistRing.position.y = 0.025;
  b.group.add(mistRing);
  b.addEffectZone((px, py, pz) => {
    const d = Math.hypot(px, pz);
    if (d >= 2.65 && d <= 4.05 && py < 0.6) {
      return { triggerBoost: true, boostMult: 1.36, boostDur: 2.2, label: "FOUNTAIN MIST BOOST!", kind: "boost" };
    }
    return null;
  });

  // North & South fluted portcullis gatehouses
  for (const [gx, gz, ry] of [[0, -22.2, 0], [0, 22.2, Math.PI]]) {
    const gate = buildStoneArchway({ width: 6.2, height: 5.2, depth: 1.5, portcullis: true, lanterns: true });
    gate.position.set(gx, 0, gz);
    gate.rotation.y = ry;
    b.group.add(gate);
    b.addCollider(gx - 2.6, gz, 0.65, 0.85, 5);
    b.addCollider(gx + 2.6, gz, 0.65, 0.85, 5);
  }

  // Stocked market stalls + shared decorative props (pennants, barrels/crates, benches, urns, lanterns)
  b.addMarketStall(-9.5, -8.5, 0.35, "stripedWarm");
  b.addMarketStall(9.5, -8.5, -0.35, "stripedCool");
  b.addMarketStall(-9.5, 8.5, -0.35, "stripedCool");
  b.addMarketStall(9.5, 8.5, 0.35, "stripedWarm");

  for (const [px, pz] of [[-16.5, -14], [-16.5, 0], [-16.5, 14], [16.5, -14], [16.5, 0], [16.5, 14]]) {
    b.addBoxProp(2.1, 2.7, 2.1, stoneMat, px, 1.35, pz, { cover: true });
    const cap = new THREE.Mesh(b.track(makeBeveledBoxGeo(2.38, 0.22, 2.38, 0.04, 1.4)), stoneMat);
    cap.position.set(px, 2.78, pz);
    cap.castShadow = true;
    b.group.add(cap);
  }

  // Unique flower cart & guild noticeboard + shared decor
  b.addBoxProp(2.2, 0.22, 1.3, woodMat, -5.2, 0.65, -15.5, { cover: true });
  for (const wx of [-5.9, -4.5]) {
    const wheel = new THREE.Mesh(b.track(new THREE.TorusGeometry(0.38, 0.06, 8, 16)), woodMat);
    wheel.position.set(wx, 0.42, -14.82);
    b.group.add(wheel);
  }
  b.addGardenUrn(-5.5, -15.5, "terracotta");
  b.addGardenUrn(5.5, 15.5, "terracotta");
  b.addBarrelCrateCluster(-13.2, -4.2, 0.3);
  b.addBarrelCrateCluster(13.2, 4.2, -0.4);
  b.addBarrelCrateCluster(5.2, -15.2, 0.8);
  b.addBarrelCrateCluster(-5.2, 15.2, -0.6);
  b.addStoneBench(-6.2, 0, Math.PI / 2);
  b.addStoneBench(6.2, 0, -Math.PI / 2);
  for (const [lx, lz] of [[-4.8, -4.8], [4.8, -4.8], [-4.8, 4.8], [4.8, 4.8]]) {
    b.addLanternPost(lx, lz, { iron: true });
  }
  for (const [fx, fz, col] of [[-12.5, -18.5, "#f59e0b"], [12.5, -18.5, "#0ea5e9"], [-12.5, 18.5, "#0ea5e9"], [12.5, 18.5, "#f59e0b"]]) {
    b.addPennantPole(fx, fz, col);
  }

  // Shared Interactive Obstacles: 4 Market Spring-Vault Pads, 2 Cobble Mud Puddles, 2 Alley Wind-Draft Lanes
  for (const [sx, sz] of [[-8.5, 0], [8.5, 0], [0, -8.5], [0, 8.5]]) {
    b.addSpringVaultPad(sx, sz, "MARKET VAULT DASH!");
  }
  b.addSlowPuddle(-13.2, 8.5, 2.2, 1.7, { kind: "mud", label: "COBBLE MUD - SLOWED", mult: 0.64 });
  b.addSlowPuddle(13.2, -8.5, 2.2, 1.7, { kind: "mud", label: "COBBLE MUD - SLOWED", mult: 0.64 });
  b.addWindGustLane(-19.8, 0, 14, 2.6, 0, { pushSpeed: 2.3, boostMult: 1.38, label: "ALLEY TAILWIND!" });
  b.addWindGustLane(19.8, 0, 14, 2.6, Math.PI, { pushSpeed: 2.3, boostMult: 1.38, label: "ALLEY TAILWIND!" });
  b.addBiomeParticles({ kind: "pollen", count: 64, colorHex: "#fef08a", yMin: 0.4, yMax: 4.2, size: 0.13 });

  return b.buildResult({
    top: "#4682c8",
    horizon: "#d4e6f5",
    bottom: "#70786c",
    fog: "#cfdceb",
    fogDensity: 0.008,
    sunCol: "#fff3d6",
    sunI: 1.85,
    hemiTop: "#d8eeff",
    hemiBot: "#7a6d59",
    hemiI: 0.82
  });
}

function buildRiverbankPasture(b) {
  // Recessed pebbled riverbed at y = -0.52 + carved meandering grassy banks on both sides!
  b.buildGround("riverbedPebble", { meters: 2.0, yTop: -0.52 });
  b.group.add(buildExteriorHorizon({ groundHex: "#5d8e48", ridgeHex: "#466e46", farHex: "#84a39a" }));

  const grassMat = getArenaMaterial("meadowGrass");
  const riverHalfW = 2.85;
  const bankGeo = b.track(new THREE.PlaneGeometry(54, 54, 56, 48).rotateX(-Math.PI / 2));
  const bp = bankGeo.attributes.position;
  for (let i = 0; i < bp.count; i += 1) {
    const vx = bp.getX(i);
    const vz = bp.getZ(i);
    const rcx = Math.sin(vz * 0.14) * 1.4;
    const dist = Math.abs(vx - rcx);
    if (dist < riverHalfW - 0.55) {
      bp.setY(i, -0.88);
    } else if (dist < riverHalfW + 0.35) {
      const t = (dist - (riverHalfW - 0.55)) / 0.9;
      bp.setY(i, -0.88 + t * t * (3 - 2 * t) * 0.88);
    } else {
      bp.setY(i, 0);
    }
  }
  bankGeo.computeVertexNormals();
  applyWorldBoxUVs(bankGeo, 2.5);
  const banks = new THREE.Mesh(bankGeo, grassMat);
  banks.receiveShadow = true;
  b.group.add(banks);

  // Translucent flowing river water surface at y = -0.06 so players visibly wade knee-deep!
  const waterMat = createAnimatedWaterMaterial({ colorHex: "#2596ad", opacity: 0.72, repeat: 6 });
  const riverGeo = b.track(new THREE.PlaneGeometry(5.6, 54, 8, 28).rotateX(-Math.PI / 2));
  const rp = riverGeo.attributes.position;
  for (let i = 0; i < rp.count; i += 1) {
    const z = rp.getZ(i);
    rp.setX(i, rp.getX(i) + Math.sin(z * 0.14) * 1.4);
  }
  riverGeo.computeVertexNormals();
  const river = new THREE.Mesh(riverGeo, waterMat);
  river.position.y = -0.06;
  river.receiveShadow = true;
  b.group.add(river);
  b.addSurfaceZone(0, 0, 3.8, 24, "water");

  // Physical river depth (-0.44m) + water slowdown (0.58x) + southward downstream current!
  b.addDepthZone((x, z) => {
    const cx = Math.sin(z * 0.14) * 1.4;
    const d = Math.abs(x - cx);
    if (d >= riverHalfW) return null;
    return -0.44 * Math.min(1, (riverHalfW - d) / 0.7);
  });
  b.addEffectZone((px, py, pz) => {
    if (py > -0.04) return null; // Dry when crossing the arched bridge!
    const cx = Math.sin(pz * 0.14) * 1.4;
    if (Math.abs(px - cx) < riverHalfW - 0.1) {
      return {
        speedMult: 0.58,
        pushZ: 2.38,
        pushX: Math.cos(pz * 0.14) * 0.34,
        label: "RIVER CURRENT - SLOWED",
        kind: "water"
      };
    }
    return null;
  });

  // Positive offset.y scrolls UV features toward v=0 (+Z South), matching physical pushZ (+2.38 South)!
  b.animators.push((_dt, t) => {
    waterMat.map.offset.y = (t * 0.24) % 1;
    waterMat.bumpMap.offset.y = (t * 0.18) % 1;
    waterMat.bumpMap.offset.x = Math.sin(t * 0.6) * 0.04;
  });

  // Architectural arched timber bridge over center + unique rotating wooden waterwheel!
  b.addArchedBridge(0, 0, 9.6, 3.4, { axis: "x", stone: false, height: 1.45 });

  const woodMat = getArenaMaterial("timberPlank");
  const darkWood = getArenaMaterial("nordicTimber");
  const stoneMat = getArenaMaterial("limestone");
  const wheelHouseX = Math.sin(-11 * 0.14) * 1.4 - 3.6;
  b.addBoxProp(2.4, 2.4, 2.4, stoneMat, wheelHouseX - 1.1, 1.2, -11, { cover: true });
  const millRoof = new THREE.Mesh(b.track(new THREE.ConeGeometry(2.1, 1.4, 4)), darkWood);
  millRoof.position.set(wheelHouseX - 1.1, 3.1, -11);
  millRoof.rotation.y = Math.PI / 4;
  millRoof.castShadow = true;
  b.group.add(millRoof);
  const wheelGrp = new THREE.Group();
  wheelGrp.position.set(wheelHouseX + 0.35, 0.75, -11);
  const wheelRim = new THREE.Mesh(b.track(new THREE.TorusGeometry(1.25, 0.1, 8, 20).rotateY(Math.PI / 2)), darkWood);
  wheelGrp.add(wheelRim);
  for (let p = 0; p < 8; p += 1) {
    const ang = (p / 8) * Math.PI * 2;
    const paddle = new THREE.Mesh(b.track(makeBeveledBoxGeo(0.45, 0.12, 0.38, 0.015, 1.0)), woodMat);
    paddle.position.set(0, Math.sin(ang) * 1.25, Math.cos(ang) * 1.25);
    paddle.rotation.x = -ang;
    wheelGrp.add(paddle);
  }
  b.group.add(wheelGrp);
  b.animators.push((_dt, t) => {
    wheelGrp.rotation.x = t * 1.45;
  });

  // Dry-stone walls, banded hay bales, split-rail fences, stone well, wildflowers & cattail reeds
  for (const [wx, wz, rot] of [[-11, -5.5, 0], [11, -5.5, 0], [-11, 6.5, 0], [11, 6.5, 0], [-8, 15.5, 0.25], [8, -15.5, 0.25]]) {
    b.addBoxProp(4.6, 1.15, 0.78, stoneMat, wx, 0.58, wz, { rotY: rot, cover: true });
  }
  b.addWoodenFence(-21, -19, -13, -19);
  b.addWoodenFence(13, 19, 21, 19);
  b.addDirectionSignpost(-5.5, 3.2, 0.4);
  b.addDirectionSignpost(5.5, -3.2, -2.6);

  const hayMat = new THREE.MeshStandardMaterial({ color: 0xd4a438, roughness: 0.88, normalMap: getTextureSet("desertSand").normalMap });
  const hayGeo = b.track(applyWorldBoxUVs(new THREE.CylinderGeometry(0.78, 0.78, 1.35, 16).rotateZ(Math.PI / 2), 1.2));
  for (const [hx, hz, ry] of [[-14.5, -13, 0.4], [-13, -14.4, -0.3], [14.5, 12, 0.8], [14, -12.5, 0.2], [-14.8, 12, 1.1]]) {
    const h = new THREE.Mesh(hayGeo, hayMat);
    h.position.set(hx, 0.78, hz);
    h.rotation.y = ry;
    h.castShadow = true;
    h.receiveShadow = true;
    b.group.add(h);
    b.addCollider(hx, hz, 0.85, 0.85, 1.5);
    b.addCover(hx, hz, 2.0);
  }

  const trees = [];
  for (let i = 0; i < 8; i += 1) {
    const pts = [[-18.5, -15.5], [-18.5, 2], [-17.5, 16.5], [18.5, -15.5], [18.5, 2], [17.5, 16.5], [-8.5, -17.5], [8.5, 17.5]][i];
    const tObj = buildSplineTree({ kind: "oak", seed: i + 10, height: 4.9 + (i % 3) * 0.65 });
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

  b.addCattailReeds(68, 202, (i, rng) => {
    const z = (rng() - 0.5) * 44;
    const side = i % 2 === 0 ? -1 : 1;
    const x = Math.sin(z * 0.14) * 1.4 + side * (2.65 + rng() * 0.55);
    return [x, -0.08, z];
  });
  for (const rz of [-15, -7, 7, 15]) {
    const rx = Math.sin(rz * 0.14) * 1.4;
    b.addFoliageZone(rx - 3.0, rz, 2.2);
    b.addFoliageZone(rx + 3.0, rz, 2.2);
  }
  b.addWildflowerField(90, 277, (x, z) => Math.abs(x - Math.sin(z * 0.14) * 1.4) < 4.2);
  b.addSunbeams([[-6.5, 4.6, -8, -0.26], [6.5, 4.6, 8, -0.26], [0, 5.0, 0, -0.24]], "#fff6cc", 0.09);
  b.addBiomeParticles({ kind: "pollen", count: 84, colorHex: "#fef9c3", yMin: 0.35, yMax: 4.5, size: 0.15 });

  // Shared Obstacles: 2 Meadow Tailwind Lanes, 2 Spring Vault Pads, 2 Muddy Shoals, 2 Woodland Speed Fungi
  b.addWindGustLane(-14.5, 0, 13, 2.8, 0, { pushSpeed: 2.3, boostMult: 1.42, label: "MEADOW TAILWIND!" });
  b.addWindGustLane(14.5, 0, 13, 2.8, Math.PI, { pushSpeed: 2.3, boostMult: 1.42, label: "MEADOW TAILWIND!" });
  b.addSpringVaultPad(-7.2, 0, "HAY-SPRING VAULT!");
  b.addSpringVaultPad(7.2, 0, "HAY-SPRING VAULT!");
  b.addSlowPuddle(-4.2, -9.5, 2.0, 1.8, { kind: "mud", label: "RIVERBANK MUD - SLOWED", mult: 0.64 });
  b.addSlowPuddle(4.5, 9.5, 2.0, 1.8, { kind: "mud", label: "RIVERBANK MUD - SLOWED", mult: 0.64 });
  b.addSpeedFungus(-16.2, -7.2, "cyan", 0.72, 21);
  b.addSpeedFungus(16.2, 7.2, "violet", 0.72, 22);

  return b.buildResult({
    top: "#3e85d6",
    horizon: "#d5ecda",
    bottom: "#617a4d",
    fog: "#d4e8d2",
    fogDensity: 0.007,
    sunCol: "#fff0c4",
    sunI: 1.9,
    hemiTop: "#dff3ff",
    hemiBot: "#647244",
    hemiI: 0.84
  });
}

function buildTwilightAbbey(b) {
  // Submerged dark silt/pebble bog bed at y = -0.52 + translucent swirling bog pond at y = -0.07!
  b.buildGround("riverbedPebble", { meters: 2.2, yTop: -0.52 });
  const waterMat = createAnimatedWaterMaterial({ colorHex: "#183e4c", opacity: 0.78, repeat: 7 });
  const bogGeo = b.track(new THREE.PlaneGeometry(56, 56).rotateX(-Math.PI / 2));
  const bog = new THREE.Mesh(bogGeo, waterMat);
  bog.position.y = -0.07;
  bog.receiveShadow = true;
  b.group.add(bog);
  b.addSurfaceZone(0, 0, 25, 25, "water");

  // Physical pond depth (-0.42m) + static bog water wading slowdown (0.55x, zero current tow!)
  b.addDepthRect(0, 0, 25, 25, -0.42, 0.35);
  b.addEffectZone((_px, py) => {
    if (py > 0.02) return null; // Dry on stone abbey island & timber boardwalks!
    return {
      speedMult: 0.55,
      label: "BOG WATER - SLOWED",
      kind: "water"
    };
  });

  b.animators.push((_dt, t) => {
    waterMat.map.offset.x = Math.sin(t * 0.38) * 0.02;
    waterMat.map.offset.y = Math.cos(t * 0.32) * 0.02;
    waterMat.bumpMap.offset.y = Math.sin(t * 0.45) * 0.025;
  });

  b.group.add(buildExteriorHorizon({ groundHex: "#1e2e2a", ridgeHex: "#16242c", farHex: "#243048", waterHex: "#162d38" }));

  // Central mossy abbey courtyard stone island + radiating timber boardwalks with submerged pilings
  const stoneMat = getArenaMaterial("manorStone");
  const plankMat = getArenaMaterial("timberPlank");
  const darkWood = getArenaMaterial("nordicTimber");
  const centerSlab = new THREE.Mesh(b.track(makeBeveledBoxGeo(13, 0.74, 13, 0.04, 1.8)), stoneMat);
  centerSlab.position.y = -0.21;
  centerSlab.receiveShadow = true;
  b.group.add(centerSlab);
  b.addFlatPlatform(0, 0, 6.5, 6.5, 0.16, "cobblestone");

  const pilingGeo = b.track(new THREE.CylinderGeometry(0.11, 0.13, 0.76, 8));
  for (const [bx, bz, bw, bd] of [
    [0, -14, 3.2, 16], [0, 14, 3.2, 16], [-14, 0, 16, 3.2], [14, 0, 16, 3.2],
    [-14, -14, 15, 2.8], [14, 14, 15, 2.8], [-14, 14, 2.8, 15], [14, -14, 2.8, 15]
  ]) {
    const deck = new THREE.Mesh(b.track(makeBeveledBoxGeo(bw, 0.22, bd, 0.03, 1.6)), plankMat);
    deck.position.set(bx, 0.06, bz);
    deck.receiveShadow = true;
    deck.castShadow = true;
    b.group.add(deck);
    b.addFlatPlatform(bx, bz, bw * 0.5, bd * 0.5, 0.17, "timber");
    for (const sx of [-bw * 0.4, bw * 0.4]) {
      for (const sz of [-bd * 0.4, bd * 0.4]) {
        const pile = new THREE.Mesh(pilingGeo, darkWood);
        pile.position.set(bx + sx, -0.28, bz + sz);
        b.group.add(pile);
      }
    }
  }

  // Crumbling gothic abbey arches with lanterns & ruined center altar
  for (const [ax, az, ry] of [[0, -5.8, 0], [0, 5.8, Math.PI], [-5.8, 0, Math.PI / 2], [5.8, 0, -Math.PI / 2]]) {
    const arch = buildStoneArchway({ width: 5.2, height: 4.5, depth: 0.9, stoneMat, gothic: true, portcullis: ax === 0, lanterns: true });
    arch.position.set(ax, 0.16, az);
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

  // Unique Celtic stone crosses, tombstones, floating lily pads & cattail reeds
  for (const [cx, cz] of [[-4.2, -4.2], [4.2, -4.2], [-4.2, 4.2], [4.2, 4.2]]) {
    b.addBoxProp(0.45, 1.45, 0.24, stoneMat, cx, 0.88, cz, { cover: true });
    const crossArm = new THREE.Mesh(b.track(makeBeveledBoxGeo(0.92, 0.24, 0.22, 0.02, 1.0)), stoneMat);
    crossArm.position.set(cx, 1.22, cz);
    const halo = new THREE.Mesh(b.track(new THREE.TorusGeometry(0.28, 0.05, 6, 14)), stoneMat);
    halo.position.set(cx, 1.22, cz);
    b.group.add(crossArm, halo);
  }
  const lilyMat = new THREE.MeshStandardMaterial({ color: 0x2f6f3e, roughness: 0.7 });
  const lilyGeo = b.track(new THREE.CylinderGeometry(0.55, 0.55, 0.03, 14));
  for (const [lx, lz] of [[-8.5, -5.5], [8.5, 5.5], [-6.5, 9.5], [6.5, -9.5], [-18, -8], [18, 8]]) {
    const pad = new THREE.Mesh(lilyGeo, lilyMat);
    pad.position.set(lx, -0.05, lz);
    b.group.add(pad);
  }
  b.addCattailReeds(48, 331, (i, rng) => {
    const a = (i / 48) * Math.PI * 2;
    const r = 7.4 + (rng() * 12);
    return [Math.cos(a) * r, -0.45, Math.sin(a) * r];
  });

  // Gnarled dead bog trees
  for (const [tx, tz, s] of [[-10, -10, 1], [10, -10, 2], [-10, 10, 3], [10, 10, 4], [-19, -4, 5], [19, 4, 6]]) {
    const dt = buildSplineTree({ kind: "dead", seed: s + 40, height: 4.4 });
    dt.group.position.set(tx, -0.45, tz);
    b.group.add(dt.group);
    b.addCollider(tx, tz, 0.45, 0.45, 4);
  }

  // Shared Obstacles: 4 Moonlit Abbey Speed Runes on boardwalk junctions, 3 Bubbling Peat Traps, 2 Glowing Bog Speed Fungi
  for (const [rx, rz] of [[0, -14], [0, 14], [-14, 0], [14, 0]]) {
    const runeGrp = new THREE.Mesh(
      b.track(new THREE.RingGeometry(0.75, 1.05, 22).rotateX(-Math.PI / 2)),
      new THREE.MeshStandardMaterial({ color: 0x7dd3fc, emissive: 0x38bdf8, emissiveIntensity: 1.35 })
    );
    runeGrp.position.set(rx, 0.19, rz);
    b.group.add(runeGrp);
    b.addEffectZone((px, py, pz) => {
      if (Math.hypot(px - rx, pz - rz) <= 1.25 && py > 0.02) {
        return { triggerBoost: true, boostMult: 1.46, boostDur: 3.0, label: "MOONLIT RUNE HASTE!", kind: "boost" };
      }
      return null;
    });
  }
  b.addSlowPuddle(-8.5, -8.5, 2.2, 2.2, { kind: "mud", label: "QUAGMIRE PEAT - SLOWED", mult: 0.46 });
  b.addSlowPuddle(8.5, 8.5, 2.2, 2.2, { kind: "mud", label: "QUAGMIRE PEAT - SLOWED", mult: 0.46 });
  b.addSlowPuddle(0, 0, 2.1, 2.1, { kind: "mist", label: "ABBEY CHILL MIST - SLOWED", mult: 0.65 });
  b.addSpeedFungus(-18.5, -18.5, "cyan", 0.82, 31, { bouncy: true, jumpVel: 6.9 });
  b.addSpeedFungus(18.5, 18.5, "violet", 0.82, 32, { bouncy: true, jumpVel: 6.9 });
  for (const [fx, fz] of [[-9.5, 5.5], [9.5, -5.5], [-5.5, -9.5], [5.5, 9.5]]) {
    b.addFoliageZone(fx, fz, 2.2);
  }
  b.addBiomeParticles({ kind: "fireflies", count: 72, colorHex: "#d9f99d", yMin: 0.45, yMax: 3.6, size: 0.18 });

  // Drifting glowing fireflies
  const ffGeo = b.track(new THREE.SphereGeometry(0.06, 6, 5));
  const ffMat = new THREE.MeshStandardMaterial({ color: 0xeaff96, emissive: 0xbef264, emissiveIntensity: 1.85 });
  const flies = [];
  const rng = makeRng(309);
  for (let i = 0; i < 36; i += 1) {
    const f = new THREE.Mesh(ffGeo, ffMat);
    b.group.add(f);
    flies.push({ mesh: f, x0: (rng() - 0.5) * 38, y0: 0.8 + rng() * 2.2, z0: (rng() - 0.5) * 38, ph: rng() * 12, sp: 0.7 + rng() * 0.9 });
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
    fogDensity: 0.021,
    sunCol: "#9cb6ff",
    sunI: 1.1,
    hemiTop: "#5a74ad",
    hemiBot: "#243038",
    hemiI: 0.68
  });
}

function buildFrontierMonastery(b) {
  b.buildGround("charredAshlar", { meters: 2.3 });
  b.buildPerimeterWalls("charredAshlar", { height: 2.8 });
  b.group.add(buildExteriorHorizon({ groundHex: "#42322b", ridgeHex: "#31241f", farHex: "#5c4338" }));

  const stoneMat = getArenaMaterial("charredAshlar");
  const brassMat = getArenaMaterial("brass");

  // Broken monastery colonnades & gothic arches
  for (let i = -2; i <= 2; i += 1) {
    if (i === 0) continue;
    for (const sx of [-7.5, 7.5]) {
      const h = 3.6 + (Math.abs(i) % 2) * 1.1;
      b.addBoxProp(1.25, h, 1.25, stoneMat, sx, h * 0.5, i * 5.2, { cover: true });
      const cap = new THREE.Mesh(b.track(makeBeveledBoxGeo(1.55, 0.24, 1.55, 0.03, 1.2)), stoneMat);
      cap.position.set(sx, h + 0.1, i * 5.2);
      b.group.add(cap);
    }
  }
  for (const [ax, az, ry] of [[0, -11, 0], [0, 11, Math.PI]]) {
    const arch = buildStoneArchway({ width: 5.8, height: 4.5, depth: 1.1, stoneMat, gothic: true, lanterns: true });
    arch.position.set(ax, 0, az);
    arch.rotation.y = ry;
    b.group.add(arch);
    b.addCollider(ax - 2.35, az, 0.6, 0.65, 4.5);
    b.addCollider(ax + 2.35, az, 0.6, 0.65, 4.5);
    b.addCover(ax, az, 2.8);
  }

  // Unique landmark: Fallen bronze monastery bell at nave center + shared crates/pennants
  const bellPts = [[0, 1.25], [0.22, 1.22], [0.48, 0.92], [0.64, 0.36], [0.84, 0.05], [0.76, 0], [0.56, 0.34], [0.38, 0.85], [0, 1.1]].map(([x, y]) => new THREE.Vector2(x, y));
  const bell = new THREE.Mesh(b.track(applyWorldBoxUVs(new THREE.LatheGeometry(bellPts, 18), 1.0)), brassMat);
  bell.position.set(0, 0.55, 0);
  bell.rotation.z = 1.08;
  bell.rotation.y = 0.4;
  bell.castShadow = true;
  b.group.add(bell);
  b.addCollider(0, 0, 0.95, 0.95, 1.4);
  b.addCover(0, 0, 2.0);

  b.addBarrelCrateCluster(-14.5, -14.5, 0.4);
  b.addBarrelCrateCluster(14.5, 14.5, -0.5);
  b.addPennantPole(-10.5, -17.5, "#dc2626");
  b.addPennantPole(10.5, 17.5, "#dc2626");

  // Scattered natural craggy granite boulders (ZERO brick/masonry lines!)
  const rockMat = getArenaMaterial("craggyRock");
  const rng = makeRng(418);
  for (let i = 0; i < 12; i += 1) {
    const a = (i / 12) * Math.PI * 2 + 0.25;
    const rad = 12.0 + (i % 3) * 2.6;
    const rx = Math.cos(a) * rad;
    const rz = Math.sin(a) * rad;
    const rGeo = b.track(makeDisplacedBoulderGeo(400 + i, 1.1 + rng() * 0.5, 0.8 + rng() * 0.4, 1.0 + rng() * 0.5, 1));
    const rock = new THREE.Mesh(rGeo, rockMat);
    rock.position.set(rx, 0.35, rz);
    rock.castShadow = true;
    rock.receiveShadow = true;
    b.group.add(rock);
    b.addCollider(rx, rz, 1.0, 1.0, 1.4);
    b.addCover(rx, rz, 2.1);
  }

  // Flickering warm ember braziers (2 with warmth boost rings!)
  b.addBrazier(-4.5, -5.5, { boostRing: true });
  b.addBrazier(4.5, 5.5, { boostRing: true });
  b.addBrazier(4.5, -5.5);
  b.addBrazier(-4.5, 5.5);

  // Unique + Shared Obstacles: 4 Hot Cinder Fissures (1.6s burn-stun), 2 Cloister Wind Drafts, 3 Ash Slows, 2 Spring Vaults
  b.addCinderFissure(-11.5, -5.2, 3.6, 0.4);
  b.addCinderFissure(11.5, 5.2, 3.6, -0.4);
  b.addCinderFissure(-11.5, 5.2, 3.4, -0.5);
  b.addCinderFissure(11.5, -5.2, 3.4, 0.5);
  b.addWindGustLane(0, -11, 6.5, 3.0, 0, { pushSpeed: 2.5, boostMult: 1.42, label: "CLOISTER DRAFT BOOST!" });
  b.addWindGustLane(0, 11, 6.5, 3.0, Math.PI, { pushSpeed: 2.5, boostMult: 1.42, label: "CLOISTER DRAFT BOOST!" });
  b.addSlowPuddle(-16.5, 0, 2.2, 2.0, { kind: "mud", label: "DEEP ASH DRIFT - SLOWED", mult: 0.65 });
  b.addSlowPuddle(16.5, 0, 2.2, 2.0, { kind: "mud", label: "DEEP ASH DRIFT - SLOWED", mult: 0.65 });
  b.addSlowPuddle(0, 17.5, 2.2, 1.7, { kind: "mud", label: "DEEP ASH DRIFT - SLOWED", mult: 0.65 });
  b.addSpringVaultPad(-3.8, 0, "RUBBLE SPRING VAULT!");
  b.addSpringVaultPad(3.8, 0, "RUBBLE SPRING VAULT!");
  b.addBiomeParticles({ kind: "embers", count: 78, colorHex: "#fb923c", yMin: 0.25, yMax: 4.8, size: 0.16 });

  return b.buildResult({
    top: "#33222b",
    horizon: "#a45a3d",
    bottom: "#36251f",
    fog: "#4a332b",
    fogDensity: 0.015,
    sunCol: "#ffb278",
    sunI: 1.68,
    hemiTop: "#9e7568",
    hemiBot: "#3b2720",
    hemiI: 0.72
  });
}

function buildVolcanicJungle(b) {
  b.buildGround("jungleSand", { meters: 2.2 });
  b.group.add(buildExteriorHorizon({ groundHex: "#3a2e22", ridgeHex: "#241d1c", farHex: "#3b231d" }));

  const basaltMat = getArenaMaterial("basalt");

  // Replaced old orange planks with 5 recessed bubbling molten lava craters (2.0s burn-stun static hazard!)
  b.addLavaCrater(-5.6, -5.2, 2.35, 1.55, 0.55, 2.0);
  b.addLavaCrater(5.8, 4.8, 2.35, 1.55, -0.5, 2.0);
  b.addLavaCrater(-6.4, 7.6, 2.2, 1.5, 1.1, 2.0);
  b.addLavaCrater(6.6, -7.2, 2.2, 1.5, -1.0, 2.0);
  b.addLavaCrater(0, 0, 1.85, 1.85, 0, 2.0);

  // 3 Pressurized erupting steam geysers + 3 Glowing Jungle Speed Fungi + 2 Volcanic Mud Bogs
  b.addSteamGeyser(-9.8, 0);
  b.addSteamGeyser(9.8, 0);
  b.addSteamGeyser(0, -15.5);
  b.addSpeedFungus(-13.5, -8.5, "magenta", 0.78, 51);
  b.addSpeedFungus(13.5, 8.5, "cyan", 0.78, 52);
  b.addSpeedFungus(0, 15.8, "violet", 0.82, 53);
  b.addSlowPuddle(-11.5, 10.5, 2.1, 1.7, { kind: "mud", label: "VOLCANIC TAR MUD - SLOWED", mult: 0.58 });
  b.addSlowPuddle(11.5, -10.5, 2.1, 1.7, { kind: "mud", label: "VOLCANIC TAR MUD - SLOWED", mult: 0.58 });

  // Arched basalt lava-tube tunnels
  for (const [ax, az, ry] of [[0, -9.5, 0], [0, 9.5, Math.PI]]) {
    const tubeArch = buildStoneArchway({ width: 5.4, height: 4.0, depth: 3.2, stoneMat: basaltMat, lanterns: true });
    tubeArch.position.set(ax, 0, az);
    tubeArch.rotation.y = ry;
    b.group.add(tubeArch);
    b.addCollider(ax - 2.2, az, 0.6, 1.6, 4.0);
    b.addCollider(ax + 2.2, az, 0.6, 1.6, 4.0);
    b.addCover(ax, az, 2.8);
  }

  // Unique landmarks: Obsidian crystal spires & carved volcanic stone totem pillars
  const obsidianMat = new THREE.MeshPhysicalMaterial({ color: 0x1e1b2e, emissive: 0x7c2d12, emissiveIntensity: 0.45, roughness: 0.14, metalness: 0.25, clearcoat: 0.9, flatShading: true });
  const spireGeo = b.track(buildCrystalClusterGeo(512, 5, 1.8));
  for (const [ox, oz] of [[-15.5, -15.5], [15.5, -15.5], [-15.5, 15.5], [15.5, 15.5]]) {
    const sp = new THREE.Mesh(spireGeo, obsidianMat);
    sp.position.set(ox, 0, oz);
    sp.castShadow = true;
    b.group.add(sp);
    b.addCollider(ox, oz, 1.0, 1.0, 2.4);
    b.addCover(ox, oz, 2.2);
  }
  const emberEyeMat = new THREE.MeshStandardMaterial({ color: 0xffb703, emissive: 0xff5500, emissiveIntensity: 1.8 });
  for (const [tx, tz, ry] of [[-3.8, -9.5, 0], [3.8, 9.5, Math.PI]]) {
    b.addBoxProp(0.95, 2.9, 0.95, basaltMat, tx, 1.45, tz, { rotY: ry, cover: true });
    for (const ex of [-0.2, 0.2]) {
      const eye = new THREE.Mesh(b.track(new THREE.SphereGeometry(0.09, 8, 6)), emberEyeMat);
      eye.position.set(tx + ex, 2.15, tz + (ry === 0 ? 0.48 : -0.48));
      b.group.add(eye);
    }
  }

  // Basalt crater rim boulders & ringed-trunk coconut palms
  for (let i = 0; i < 16; i += 1) {
    const a = (i / 16) * Math.PI * 2;
    const rad = i % 2 === 0 ? 22.5 : 18.2;
    if (rad < 20 && i % 4 !== 1) continue;
    const rx = Math.cos(a) * rad;
    const rz = Math.sin(a) * rad;
    const rock = new THREE.Mesh(b.track(makeDisplacedBoulderGeo(500 + i, 2.3, 1.9 + (i % 3) * 0.7, 2.1, 1)), basaltMat);
    rock.position.set(rx, 0.6, rz);
    rock.castShadow = true;
    rock.receiveShadow = true;
    b.group.add(rock);
    b.addCollider(rx, rz, 1.75, 1.75, 2.8);
    b.addCover(rx, rz, 2.5);
  }

  const palms = [];
  for (let i = 0; i < 10; i += 1) {
    const a = (i / 10) * Math.PI * 2 + 0.32;
    const rad = 12.2 + (i % 2) * 5.0;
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
  b.addBiomeParticles({ kind: "embers", count: 96, colorHex: "#ff6b1a", yMin: 0.2, yMax: 5.4, size: 0.18 });

  return b.buildResult({
    top: "#291822",
    horizon: "#94462c",
    bottom: "#241614",
    fog: "#2d1d1c",
    fogDensity: 0.014,
    sunCol: "#ffab68",
    sunI: 1.72,
    hemiTop: "#946458",
    hemiBot: "#361e18",
    hemiI: 0.72
  });
}

function buildCanopyVillage(b) {
  b.buildGround("gladeMoss", { meters: 2.4 });
  b.group.add(buildExteriorHorizon({ groundHex: "#2f5734", ridgeHex: "#24472c", farHex: "#557d6c" }));

  const plankMat = getArenaMaterial("timberPlank");
  const darkWood = getArenaMaterial("nordicTimber");
  const barkMat = getArenaMaterial("oakBark");

  // Colossal buttressed ancient tree trunks supporting elevated circular timber platforms with posts
  const deckNodes = [
    { x: 0, z: 0, r: 4.5, y: 2.3 },
    { x: -10.5, z: -6.5, r: 3.5, y: 2.3 },
    { x: 10.5, z: -6.5, r: 3.5, y: 2.3 },
    { x: 0, z: 11.2, r: 3.7, y: 2.3 }
  ];

  const railPostGeo = b.track(makeBeveledBoxGeo(0.14, 0.72, 0.14, 0.02, 1.0));
  for (let i = 0; i < deckNodes.length; i += 1) {
    const n = deckNodes[i];
    const trunk = buildSplineTree({ kind: "buttress", seed: 600 + i, height: 7.6 });
    trunk.group.position.set(n.x, 0, n.z);
    b.group.add(trunk.group);
    b.addCollider(n.x, n.z, 1.05, 1.05, 7);

    const deckGeo = b.track(applyWorldBoxUVs(new THREE.CylinderGeometry(n.r, n.r * 0.95, 0.3, 12), 1.6));
    const deck = new THREE.Mesh(deckGeo, plankMat);
    deck.position.set(n.x, n.y - 0.15, n.z);
    deck.castShadow = true;
    deck.receiveShadow = true;
    b.group.add(deck);
    b.addFlatPlatform(n.x, n.z, n.r * 0.9, n.r * 0.9, n.y, "timber");
    b.addCover(n.x, n.z, 2.6);

    for (let p = 0; p < 8; p += 1) {
      const a = (p / 8) * Math.PI * 2;
      const post = new THREE.Mesh(railPostGeo, darkWood);
      post.position.set(n.x + Math.cos(a) * (n.r - 0.2), n.y + 0.34, n.z + Math.sin(a) * (n.r - 0.2));
      b.group.add(post);
    }
  }

  // Connecting elevated timber walkways + hanging sky lanterns + sky-bridge wind drafts!
  const links = [
    [0, 0, -10.5, -6.5],
    [0, 0, 10.5, -6.5],
    [0, 0, 0, 11.2]
  ];
  const lanternMat = new THREE.MeshStandardMaterial({ color: 0xfef08a, emissive: 0xf59e0b, emissiveIntensity: 1.35 });
  for (const [x0, z0, x1, z1] of links) {
    const dx = x1 - x0;
    const dz = z1 - z0;
    const len = Math.hypot(dx, dz) - 3.6;
    const mx = (x0 + x1) * 0.5;
    const mz = (z0 + z1) * 0.5;
    const ry = Math.atan2(dx, dz);
    const bridge = new THREE.Mesh(b.track(makeBeveledBoxGeo(2.35, 0.24, len, 0.03, 1.5)), plankMat);
    bridge.position.set(mx, 2.18, mz);
    bridge.rotation.y = ry;
    bridge.castShadow = true;
    bridge.receiveShadow = true;
    b.group.add(bridge);
    const cos = Math.abs(Math.cos(ry));
    const sin = Math.abs(Math.sin(ry));
    b.addFlatPlatform(mx, mz, (2.35 * cos + len * sin) * 0.5, (2.35 * sin + len * cos) * 0.5, 2.3, "timber");

    const hang = new THREE.Mesh(b.track(new THREE.CylinderGeometry(0.14, 0.11, 0.3, 6)), lanternMat);
    hang.position.set(mx, 1.82, mz);
    b.group.add(hang);
  }

  // Ground-to-canopy timber ramps
  const rampL = new THREE.Mesh(b.track(makeBeveledBoxGeo(7.6, 0.24, 2.6, 0.03, 1.5)), plankMat);
  rampL.position.set(-16.2, 1.15, -6.5);
  rampL.rotation.z = Math.atan2(2.3, 7.6);
  rampL.castShadow = true;
  b.group.add(rampL);
  b.addRamp(-20, -12.6, -7.8, -5.2, "x", 0.05, 2.3, "timber");

  const rampR = new THREE.Mesh(b.track(makeBeveledBoxGeo(7.6, 0.24, 2.6, 0.03, 1.5)), plankMat);
  rampR.position.set(16.2, 1.15, -6.5);
  rampR.rotation.z = -Math.atan2(2.3, 7.6);
  rampR.castShadow = true;
  b.group.add(rampR);
  b.addRamp(12.6, 20, -7.8, -5.2, "x", 2.3, 0.05, "timber");

  // Unique & Shared Decor: Hollow mossy fallen logs, supply barrels, signposts, wildflowers
  const hollowLog = new THREE.Mesh(b.track(applyWorldBoxUVs(new THREE.CylinderGeometry(0.62, 0.68, 4.2, 12, 1, true).rotateZ(Math.PI / 2), 1.4)), barkMat);
  hollowLog.position.set(-9.5, 0.58, 12.5);
  hollowLog.rotation.y = 0.45;
  hollowLog.castShadow = true;
  b.group.add(hollowLog);
  b.addCover(-9.5, 12.5, 2.4);
  b.addBarrelCrateCluster(9.5, 13.5, -0.4);
  b.addDirectionSignpost(-13.5, -11.5, 0.6);
  b.addDirectionSignpost(13.5, -11.5, -0.6);
  b.addWildflowerField(80, 614, (x, z) => Math.hypot(x, z) < 5.2);

  // 6 Realistic Bouncy & Speed Woodland Fungi (bouncy ones launch players right up onto the 2.3m canopy decks!)
  b.addSpeedFungus(-5.2, 5.2, "cyan", 0.9, 61, { bouncy: true, jumpVel: 8.4 });
  b.addSpeedFungus(5.5, 4.4, "violet", 0.9, 62, { bouncy: true, jumpVel: 8.4 });
  b.addSpeedFungus(-6.5, -10.8, "cyan", 0.88, 63, { bouncy: true, jumpVel: 8.4 });
  b.addSpeedFungus(6.5, -10.8, "magenta", 0.88, 64, { bouncy: true, jumpVel: 8.4 });
  b.addSpeedFungus(-16.5, 4.5, "violet", 0.78, 65);
  b.addSpeedFungus(16.5, 4.5, "magenta", 0.78, 66);

  b.addSlowPuddle(0, -7.5, 2.2, 1.8, { kind: "sap", label: "STICKY TREE SAP - SLOWED", mult: 0.58 });
  b.addSlowPuddle(-11.5, 4.2, 2.0, 1.7, { kind: "sap", label: "STICKY TREE SAP - SLOWED", mult: 0.58 });
  b.addSlowPuddle(11.5, 4.2, 2.0, 1.7, { kind: "sap", label: "STICKY TREE SAP - SLOWED", mult: 0.58 });
  b.addSpringVaultPad(-15.5, -14.5, "CANOPY SPRING VAULT!");
  b.addSpringVaultPad(15.5, -14.5, "CANOPY SPRING VAULT!");
  b.addWindGustLane(0, -17.5, 14, 2.8, Math.PI / 2, { pushSpeed: 2.3, boostMult: 1.38, label: "FOREST BREEZE BOOST!" });
  b.addSunbeams([[-5.5, 4.8, -3.5, -0.3], [5.5, 4.8, 4.0, -0.3], [0, 5.2, -9.5, -0.26]], "#fef08a", 0.095);
  b.addBiomeParticles({ kind: "spores", count: 84, colorHex: "#67e8f9", yMin: 0.3, yMax: 5.2, size: 0.17 });

  return b.buildResult({
    top: "#3b7668",
    horizon: "#b8d4be",
    bottom: "#355238",
    fog: "#b8d4be",
    fogDensity: 0.011,
    sunCol: "#fff1cb",
    sunI: 1.78,
    hemiTop: "#c8ebd8",
    hemiBot: "#425438",
    hemiI: 0.8
  });
}

function buildWhitestoneCitadel(b) {
  b.buildGround("whiteLimestone", { meters: 2.1 });
  b.buildPerimeterWalls("whiteLimestone", { height: 3.1 });
  b.group.add(buildExteriorHorizon({ groundHex: "#6f9a66", ridgeHex: "#5b7d70", farHex: "#8fb0cf" }));

  const stoneMat = getArenaMaterial("whiteLimestone");
  const marbleMat = getArenaMaterial("marble");
  const hedgeMat = getArenaMaterial("topiaryHedge");

  // Central marble fountain + refreshing mist boost ring
  const fountain = buildTieredFountain({ stoneMat: marbleMat, radius: 2.3 });
  b.group.add(fountain.group);
  b.addCollider(0, 0, 2.35, 2.35, 2.5);
  b.addCover(0, 0, 3.4);
  b.animators.push((dt, t) => fountain.update(dt, t));
  b.addEffectZone((px, py, pz) => {
    const d = Math.hypot(px, pz);
    if (d >= 2.45 && d <= 3.7 && py < 0.6) {
      return { triggerBoost: true, boostMult: 1.38, boostDur: 2.2, label: "CITADEL FOUNTAIN BOOST!", kind: "boost" };
    }
    return null;
  });

  // Dense 24-segment multi-ring symmetrical Topiary Hedge Maze (sculpted leafy hedges on stone curbs, >= 3.2m corridors!)
  const mazeWalls = [
    // Inner ring quadrants (leaves 4 cardinal gateways + 4 corner diagonals)
    [-6.6, -5.6, 5.2, 1.2], [6.6, -5.6, 5.2, 1.2],
    [-6.6, 5.6, 5.2, 1.2], [6.6, 5.6, 5.2, 1.2],
    [-8.6, -1.9, 1.2, 3.8], [-8.6, 1.9, 1.2, 3.8], // Wait: leave 3.2m gap at z=0!
    // Mid-ring maze corridors & chicane turns
    [-10.2, -10.4, 7.6, 1.2], [10.2, -10.4, 7.6, 1.2],
    [-10.2, 10.4, 7.6, 1.2], [10.2, 10.4, 7.6, 1.2],
    [-13.5, -5.2, 1.2, 5.8], [13.5, -5.2, 1.2, 5.8],
    [-13.5, 5.2, 1.2, 5.8], [13.5, 5.2, 1.2, 5.8],
    // Outer ring labyrinth baffles & stealth pockets
    [0, -15.2, 8.6, 1.2], [0, 15.2, 8.6, 1.2],
    [-15.2, 0, 1.2, 6.4], [15.2, 0, 1.2, 6.4],
    [-18.6, -11.5, 1.2, 7.4], [18.6, -11.5, 1.2, 7.4],
    [-18.6, 11.5, 1.2, 7.4], [18.6, 11.5, 1.2, 7.4],
    [-11.5, -19.2, 6.8, 1.2], [11.5, -19.2, 6.8, 1.2],
    [-11.5, 19.2, 6.8, 1.2], [11.5, 19.2, 6.8, 1.2]
  ];
  // Adjust inner west/east arms so z=0 has a clean 3.4m East-West avenue
  mazeWalls[4] = [-8.6, -3.5, 1.2, 3.6];
  mazeWalls[5] = [-8.6, 3.5, 1.2, 3.6];
  mazeWalls.push([8.6, -3.5, 1.2, 3.6], [8.6, 3.5, 1.2, 3.6]);

  for (const [hx, hz, hw, hd] of mazeWalls) {
    b.addSculptedHedge(hx, hz, hw, 2.15, hd, { curbMatName: "whiteLimestone" });
  }

  // 4 Carved white limestone gateway archways framing the main avenues
  for (const [ax, az, ry] of [[0, -6.2, 0], [0, 6.2, Math.PI], [-15.2, -15.2, Math.PI / 4], [15.2, 15.2, Math.PI / 4]]) {
    const arch = buildStoneArchway({ width: 4.6, height: 4.1, depth: 0.9, stoneMat, lanterns: true });
    arch.position.set(ax, 0, az);
    arch.rotation.y = ry;
    b.group.add(arch);
    if (ry === 0 || ry === Math.PI) {
      b.addCollider(ax - 1.85, az, 0.5, 0.5, 4);
      b.addCollider(ax + 1.85, az, 0.5, 0.5, 4);
    }
  }

  // Unique & Shared Decor: Marble sun-dial obelisks, spiral topiary trees, marble urns, stone benches, pennants
  for (const [ox, oz] of [[-15.2, 15.2], [15.2, -15.2]]) {
    const obelisk = new THREE.Mesh(b.track(new THREE.CylinderGeometry(0.18, 0.48, 3.4, 4)), marbleMat);
    obelisk.position.set(ox, 1.7, oz);
    obelisk.castShadow = true;
    b.group.add(obelisk);
    b.addCollider(ox, oz, 0.55, 0.55, 3.4);
  }
  for (const [ux, uz] of [[-4.2, -4.2], [4.2, -4.2], [-4.2, 4.2], [4.2, 4.2]]) {
    b.addGardenUrn(ux, uz, "marble");
  }
  b.addStoneBench(0, -10.8, 0, "whiteLimestone");
  b.addStoneBench(0, 10.8, Math.PI, "whiteLimestone");
  b.addPennantPole(-21, -21, "#0284c7");
  b.addPennantPole(21, -21, "#eab308");
  b.addPennantPole(-21, 21, "#eab308");
  b.addPennantPole(21, 21, "#0284c7");

  // Shared + Unique Obstacles: 2 Slippery Polished Marble Avenues, 4 Garden Speed Runes, 2 Wet Soil Slows
  for (const mz of [-10.4, 10.4]) {
    const strip = new THREE.Mesh(b.track(makeBeveledBoxGeo(4.2, 0.05, 3.2, 0.02, 1.6)), marbleMat);
    strip.position.set(0, 0.02, mz > 0 ? 12.6 : -12.6);
    strip.receiveShadow = true;
    b.group.add(strip);
    const sz = mz > 0 ? 12.6 : -12.6;
    b.addEffectZone((px, py, pz) => {
      if (Math.abs(px) <= 2.2 && Math.abs(pz - sz) <= 1.7 && py < 0.4) {
        return { slippery: 0.62, speedMult: 1.15, label: "POLISHED MARBLE - SLIPPERY!", kind: "ice" };
      }
      return null;
    });
  }
  b.addSpeedRunePad(-11.2, 0, "#38bdf8", "GARDEN RUNE HASTE!");
  b.addSpeedRunePad(11.2, 0, "#38bdf8", "GARDEN RUNE HASTE!");
  b.addSpeedRunePad(0, -19.2, "#facc15", "GARDEN RUNE HASTE!");
  b.addSpeedRunePad(0, 19.2, "#facc15", "GARDEN RUNE HASTE!");
  b.addSlowPuddle(-19.5, 0, 1.9, 2.2, { kind: "mud", label: "GARDEN SOIL - SLOWED", mult: 0.64 });
  b.addSlowPuddle(19.5, 0, 1.9, 2.2, { kind: "mud", label: "GARDEN SOIL - SLOWED", mult: 0.64 });
  b.addSunbeams([[0, 4.8, 0, -0.24], [-8.5, 4.6, -8.5, -0.26], [8.5, 4.6, 8.5, -0.26]], "#fffbeb", 0.075);
  b.addBiomeParticles({ kind: "pollen", count: 60, colorHex: "#fef3c7", yMin: 0.4, yMax: 4.4, size: 0.12 });

  // Calibrated sunlit limestone lighting — crisp shadows & zero whiteout bloom!
  return b.buildResult({
    top: "#3b82c8",
    horizon: "#c9deef",
    bottom: "#7b8c78",
    fog: "#cddfed",
    fogDensity: 0.0065,
    sunCol: "#fff4dc",
    sunI: 1.48,
    hemiTop: "#d4e8f8",
    hemiBot: "#737d6d",
    hemiI: 0.68,
    exposure: 0.88,
    bloomStrength: 0.16,
    bloomThreshold: 1.25
  });
}

function buildSunstoneOasis(b) {
  // Recessed oasis pebbled bed at y = -0.52 + desert sand ground sculpted smoothly down around the central oasis pond!
  b.buildGround("riverbedPebble", { meters: 1.8, yTop: -0.52 });
  b.buildPerimeterWalls("sandstone", { height: 2.7 });
  b.group.add(buildExteriorHorizon({ groundHex: "#c9a36b", ridgeHex: "#a87e4d", farHex: "#caa87c" }));

  const sandMat = getArenaMaterial("desertSand");
  const sandStone = getArenaMaterial("sandstone");
  const pondR = 4.15;
  const duneGeo = b.track(new THREE.PlaneGeometry(52, 52, 52, 52).rotateX(-Math.PI / 2));
  const dp = duneGeo.attributes.position;
  for (let i = 0; i < dp.count; i += 1) {
    const vx = dp.getX(i);
    const vz = dp.getZ(i);
    const r = Math.hypot(vx, vz);
    if (r < pondR - 0.65) {
      // Depress sand mesh well below -0.52 riverbedPebble floor so zero coplanar Z-fighting ever occurs!
      dp.setY(i, -0.92);
    } else if (r < pondR + 0.35) {
      const u = (r - (pondR - 0.65)) / 1.0;
      dp.setY(i, -0.92 + u * u * (3 - 2 * u) * 0.92);
    } else {
      dp.setY(i, 0);
    }
  }
  duneGeo.computeVertexNormals();
  applyWorldBoxUVs(duneGeo, 2.5);
  const dunes = new THREE.Mesh(duneGeo, sandMat);
  dunes.receiveShadow = true;
  b.group.add(dunes);

  // Carved sandstone pool curb segments + translucent turquoise oasis water at y = -0.06
  const curbRim = new THREE.Mesh(b.track(new THREE.TorusGeometry(pondR + 0.15, 0.16, 8, 32).rotateX(Math.PI / 2)), sandStone);
  curbRim.position.y = 0.04;
  curbRim.receiveShadow = true;
  b.group.add(curbRim);

  const poolMat = createAnimatedWaterMaterial({ colorHex: "#1aa6b8", opacity: 0.74, repeat: 3 });
  const pool = new THREE.Mesh(b.track(new THREE.CircleGeometry(pondR, 40).rotateX(-Math.PI / 2)), poolMat);
  pool.position.set(0, -0.06, 0);
  b.group.add(pool);
  b.addShoreFoamRing(0, 0, pondR - 0.36, pondR - 0.03, -0.048);
  b.addSurfaceZone(0, 0, pondR, pondR, "water");

  // Physical oasis depth (-0.44m) + static pool wading slowdown (0.58x, zero current tow!)
  b.addDepthCircle(0, 0, pondR, -0.44, 0.75);
  b.addEffectZone((px, py, pz) => {
    const d = Math.hypot(px, pz);
    if (d < pondR - 0.1 && py < 0.02) {
      return {
        speedMult: 0.58,
        label: "OASIS SHALLOWS - SLOWED",
        kind: "water"
      };
    }
    return null;
  });

  b.animators.push((_dt, t) => {
    poolMat.map.offset.x = Math.sin(t * 0.42) * 0.02;
    poolMat.map.offset.y = Math.cos(t * 0.36) * 0.02;
    poolMat.bumpMap.offset.x = Math.cos(t * 0.52) * 0.025;
  });

  // Periodic Sandstorm Weather System: 28s cycle (0..18s calm -> 18..20.5s warning -> 20.5..28s full sandstorm!)
  const dustGeo = b.track(new THREE.PlaneGeometry(0.85, 0.12));
  const dustMat = new THREE.MeshBasicMaterial({ color: 0xe6be8a, transparent: true, opacity: 0, side: THREE.DoubleSide });
  const dustStreaks = [];
  const dRng = makeRng(818);
  for (let i = 0; i < 64; i += 1) {
    const m = new THREE.Mesh(dustGeo, dustMat);
    b.group.add(m);
    dustStreaks.push({
      mesh: m,
      x0: (dRng() - 0.5) * 44,
      y0: 0.35 + dRng() * 3.4,
      z0: (dRng() - 0.5) * 44,
      sp: 14 + dRng() * 10
    });
  }

  const getStormIntensity = (t) => {
    const cyc = t % 28;
    if (cyc < 18) return { phase: "clear", k: 0 };
    if (cyc < 20.5) return { phase: "warn", k: (cyc - 18) / 2.5 * 0.35 };
    if (cyc < 26.5) return { phase: "storm", k: Math.min(1, 0.35 + (cyc - 20.5) * 0.65) };
    return { phase: "fade", k: Math.max(0, 1 - (cyc - 26.5) / 1.5) };
  };

  b.animators.push((_dt, t) => {
    const st = getStormIntensity(t);
    dustMat.opacity = st.k * 0.62;
    for (const d of dustStreaks) {
      d.mesh.visible = st.k > 0.04;
      if (!d.mesh.visible) continue;
      const wx = ((d.x0 + t * d.sp + 24) % 48) - 24;
      d.mesh.position.set(wx, d.y0 + Math.sin(t * 4 + d.z0) * 0.15, d.z0);
    }
  });

  b.weatherFn = (t) => {
    const st = getStormIntensity(t);
    if (st.phase === "clear") return null;
    if (st.phase === "warn") {
      return {
        fogDensity: 0.008 + st.k * 0.035,
        fogHex: "#dfbe8f",
        label: "SANDSTORM INCOMING!",
        kind: "storm"
      };
    }
    return {
      fogDensity: 0.008 + st.k * 0.056,
      fogHex: "#c99658",
      speedMult: 1 - st.k * 0.28,
      pushX: 1.45 * st.k,
      label: "SANDSTORM - LOW VISION & SLOWED",
      kind: "storm"
    };
  };

  // Sandstone Moorish archways + Woven Bazaar Carpet Speed Runners underneath!
  const carpetMat = getArenaMaterial("bazaarCarpet");
  for (const [ax, az, ry] of [[0, -10.5, 0], [0, 10.5, Math.PI], [-10.5, 0, Math.PI / 2], [10.5, 0, -Math.PI / 2]]) {
    const arch = buildStoneArchway({ width: 5.0, height: 4.4, depth: 1.0, stoneMat: sandStone, lanterns: true });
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

    const carpet = new THREE.Mesh(b.track(makeBeveledBoxGeo(2.4, 0.05, 4.8, 0.015, 1.6)), carpetMat);
    carpet.position.set(ax, 0.025, az);
    carpet.rotation.y = ry;
    carpet.receiveShadow = true;
    b.group.add(carpet);
    b.addEffectZone((px, py, pz) => {
      if (Math.hypot(px - ax, pz - az) <= 2.1 && py < 0.5) {
        return { triggerBoost: true, boostMult: 1.44, boostDur: 2.6, label: "MAGIC CARPET HASTE!", kind: "boost" };
      }
      return null;
    });
  }

  // Stocked Bazaar Stalls, Carved Sandstone Obelisks, Amphora Clusters, Oasis Palms & Quicksand Traps
  b.addMarketStall(-14.5, -13, 0.4, "stripedWarm");
  b.addMarketStall(14.5, -13, -0.4, "stripedCool");
  b.addMarketStall(-14.5, 13, -0.4, "stripedCool");
  b.addMarketStall(14.5, 13, 0.4, "stripedWarm");

  for (const [ox, oz] of [[-18.5, 0], [18.5, 0], [0, -18.5], [0, 18.5]]) {
    const ob = new THREE.Mesh(b.track(new THREE.CylinderGeometry(0.22, 0.58, 3.8, 4)), sandStone);
    ob.position.set(ox, 1.9, oz);
    ob.castShadow = true;
    b.group.add(ob);
    b.addCollider(ox, oz, 0.62, 0.62, 3.8);
    b.addPennantPole(ox * 0.85, oz * 0.85, "#f59e0b");
  }

  const jarPts = [[0, 0], [0.24, 0], [0.42, 0.42], [0.36, 0.85], [0.18, 1.05], [0.24, 1.18], [0.15, 1.18]].map(([x, y]) => new THREE.Vector2(x, y));
  const jarGeo = b.track(applyWorldBoxUVs(new THREE.LatheGeometry(jarPts, 16), 0.9));
  const jarMat = getArenaMaterial("terracotta");
  for (const [jx, jz] of [[-6.4, -6.0], [6.4, 6.0], [-6.8, 6.2], [6.8, -6.2]]) {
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

  for (const [px, pz, s] of [[-5.2, -4.2, 1], [5.2, -4.2, 2], [-5.2, 4.2, 3], [5.2, 4.2, 4], [-17, -6.5, 5], [17, 6.5, 6]]) {
    const p = buildSplineTree({ kind: "palm", seed: 70 + s, height: 5.1 });
    p.group.position.set(px, 0, pz);
    b.group.add(p.group);
    b.addCollider(px, pz, 0.42, 0.42, 4);
  }

  // 3 Swirling Quicksand Sink Traps + 2 Spring Vault Pads
  b.addSlowPuddle(-9.5, -9.5, 2.3, 2.3, { kind: "mud", label: "QUICKSAND - SINKING SLOW!", mult: 0.5 });
  b.addSlowPuddle(9.5, 9.5, 2.3, 2.3, { kind: "mud", label: "QUICKSAND - SINKING SLOW!", mult: 0.5 });
  b.addSlowPuddle(-9.5, 9.5, 2.1, 2.1, { kind: "mud", label: "QUICKSAND - SINKING SLOW!", mult: 0.52 });
  b.addSpringVaultPad(9.5, -9.5, "BAZAAR SPRING VAULT!");
  b.addBiomeParticles({ kind: "sand", count: 80, colorHex: "#fcd34d", yMin: 0.25, yMax: 3.4, size: 0.14 });

  // Calibrated desert sun & zero whiteout bloom!
  return b.buildResult({
    top: "#347ec8",
    horizon: "#e2c69c",
    bottom: "#a67942",
    fog: "#dec39c",
    fogDensity: 0.008,
    sunCol: "#ffe9bc",
    sunI: 1.54,
    hemiTop: "#f2dfba",
    hemiBot: "#946d3e",
    hemiI: 0.7,
    exposure: 0.9,
    bloomStrength: 0.18,
    bloomThreshold: 1.25
  });
}

function buildWillowManor(b) {
  b.buildGround("meadowGrass", { meters: 2.5 });
  b.group.add(buildExteriorHorizon({ groundHex: "#243a34", ridgeHex: "#1c2d38", farHex: "#31425c" }));

  const manorMat = getArenaMaterial("manorStone");
  const cobbleMat = getArenaMaterial("cobble");
  const ironMat = getArenaMaterial("wroughtIron");
  const darkWood = getArenaMaterial("nordicTimber");

  // Cobblestone manor paths + central carved sundial plinth
  const p1 = new THREE.Mesh(b.track(makeBeveledBoxGeo(3.4, 0.08, 44, 0.02, 1.8)), cobbleMat);
  p1.position.y = 0.02;
  p1.receiveShadow = true;
  const p2 = new THREE.Mesh(b.track(makeBeveledBoxGeo(44, 0.08, 3.4, 0.02, 1.8)), cobbleMat);
  p2.position.y = 0.02;
  p2.receiveShadow = true;
  b.group.add(p1, p2);
  b.addSurfaceZone(0, 0, 1.7, 22, "cobblestone");
  b.addSurfaceZone(0, 0, 22, 1.7, "cobblestone");

  const sundial = new THREE.Mesh(b.track(new THREE.CylinderGeometry(0.45, 0.58, 1.15, 12)), manorMat);
  sundial.position.y = 0.58;
  sundial.castShadow = true;
  b.group.add(sundial);
  b.addCollider(0, 0, 0.6, 0.6, 1.3);

  // Gothic Manor facade along north edge with steep pitched roof, chimney & warm mullioned windows
  b.addBoxProp(14.4, 6.2, 3.4, manorMat, 0, 3.1, -21, { cover: true });
  const manorRoof = new THREE.Mesh(b.track(new THREE.ConeGeometry(8.8, 3.2, 4)), darkWood);
  manorRoof.position.set(0, 7.7, -21);
  manorRoof.rotation.y = Math.PI / 4;
  manorRoof.scale.set(1.25, 1, 0.45);
  b.group.add(manorRoof);
  const winMat = new THREE.MeshStandardMaterial({ color: 0xffe49e, emissive: 0xffa730, emissiveIntensity: 1.45 });
  const winGeo = b.track(makeBeveledBoxGeo(1.15, 1.75, 0.16, 0.02, 1.0));
  for (const wx of [-4.4, 0, 4.4]) {
    const w = new THREE.Mesh(winGeo, winMat);
    w.position.set(wx, 3.2, -19.28);
    b.group.add(w);
  }

  // Wrought-iron garden gates, sculpted manor hedges, benches, urns & wildflowers
  for (const [gx, gz, ry] of [[0, 18, Math.PI], [-16, 0, Math.PI / 2], [16, 0, -Math.PI / 2]]) {
    const gate = buildStoneArchway({ width: 4.8, height: 4.0, depth: 0.85, stoneMat: manorMat, portcullis: true, gothic: true, lanterns: true });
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
  for (const [fx, fz, w, d] of [[-9, 18, 8.6, 0.4], [9, 18, 8.6, 0.4]]) {
    b.addBoxProp(w, 1.8, d, ironMat, fx, 0.9, fz, { cover: true });
  }
  b.addSculptedHedge(-5.2, -14.5, 4.4, 1.85, 1.2, { curbMatName: "manorStone" });
  b.addSculptedHedge(5.2, -14.5, 4.4, 1.85, 1.2, { curbMatName: "manorStone" });
  b.addStoneBench(-4.8, 3.2, 0, "manorStone");
  b.addStoneBench(4.8, -3.2, Math.PI, "manorStone");
  b.addGardenUrn(-3.2, -17.2, "manorStone");
  b.addGardenUrn(3.2, -17.2, "manorStone");
  b.addWildflowerField(70, 882, (x, z) => Math.abs(x) < 2.5 || Math.abs(z) < 2.5);

  // Gnarled weeping willows with swaying leaf curtains concealing crouching hiders
  const willows = [];
  for (const [wx, wz, s] of [[-8.5, -8.5, 1], [8.5, -8.5, 2], [-8.5, 8.5, 3], [8.5, 8.5, 4], [-14.5, -13.5, 5], [14.5, 13.5, 6]]) {
    const w = buildSplineTree({ kind: "willow", seed: 80 + s, height: 4.7 });
    w.group.position.set(wx, 0, wz);
    b.group.add(w.group);
    b.addCollider(wx, wz, 0.52, 0.52, 4);
    b.addFoliageZone(wx, wz, 2.45);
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

  // Shared + Unique Obstacles: 4 Glowing Lantern Dash Shrines, 3 Spectral Chill Mist Patches, 2 Mud Puddles, 2 Speed Fungi
  b.addLanternPost(-5.5, 0, { iron: true, dashShrine: true });
  b.addLanternPost(5.5, 0, { iron: true, dashShrine: true });
  b.addLanternPost(0, -6.5, { iron: true, dashShrine: true });
  b.addLanternPost(0, 6.5, { iron: true, dashShrine: true });

  b.addSlowPuddle(-12.5, 4.5, 2.3, 2.0, { kind: "mist", label: "SPECTRAL MIST - CHILLED SLOW", mult: 0.6 });
  b.addSlowPuddle(12.5, -4.5, 2.3, 2.0, { kind: "mist", label: "SPECTRAL MIST - CHILLED SLOW", mult: 0.6 });
  b.addSlowPuddle(0, 12.5, 2.2, 1.8, { kind: "mist", label: "SPECTRAL MIST - CHILLED SLOW", mult: 0.6 });
  b.addSlowPuddle(-14.5, 13.5, 2.0, 1.7, { kind: "mud", label: "MANOR BOG MUD - SLOWED", mult: 0.64 });
  b.addSpeedFungus(14.5, -13.5, "violet", 0.82, 91, { bouncy: true, jumpVel: 6.9 });
  b.addSpeedFungus(-18.5, 0, "cyan", 0.8, 92, { bouncy: true, jumpVel: 6.9 });
  b.addBiomeParticles({ kind: "fireflies", count: 74, colorHex: "#bef264", yMin: 0.4, yMax: 3.8, size: 0.17 });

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

function buildFrostfjordHarbor(b) {
  // Northern snowy pine shore (z < 1.8) + fractured slippery Glacier Ice Harbor (z > 1.8)!
  b.buildGround("alpineSnow", { meters: 2.5 });
  b.group.add(buildExteriorHorizon({ groundHex: "#9fb5cb", ridgeHex: "#5d738a", farHex: "#7b93ab", snowPeaks: true }));

  const iceMat = getArenaMaterial("glacierIce");
  const timber = getArenaMaterial("nordicTimber");
  const lightWood = getArenaMaterial("timberPlank");
  const snow = getArenaMaterial("alpineSnow");
  const stone = getArenaMaterial("manorStone");
  const iron = getArenaMaterial("wroughtIron");

  // Glistening fractured glacier ice sheet across the fjord basin (slippery momentum physics!)
  const harborIce = new THREE.Mesh(b.track(applyWorldBoxUVs(new THREE.BoxGeometry(52, 0.16, 24.5), 3.0)), iceMat);
  harborIce.position.set(0, 0.0, 13.4);
  harborIce.receiveShadow = true;
  b.group.add(harborIce);
  b.addSurfaceZone(0, 13.4, 25, 11.8, "ice");
  b.addEffectZone((_px, py, pz) => {
    if (pz > 1.6 && py < 0.25) {
      return { slippery: 1.0, speedMult: 1.22, label: "GLACIER ICE - VERY SLIPPERY!", kind: "ice" };
    }
    return null;
  });

  // Frosted wooden piers with shore entry ramps + mooring bollards extending over the frozen harbor
  const bollardGeo = b.track(new THREE.CylinderGeometry(0.14, 0.17, 0.58, 10));
  for (const px of [-9.5, 0, 9.5]) {
    b.addBoxProp(3.4, 0.34, 12.6, timber, px, 0.32, 8.0, { collide: false, bevel: 0.03, meters: 1.5 });
    b.addFlatPlatform(px, 8.0, 1.7, 6.3, 0.5, "timber");
    // Sloped shore-to-pier boarding ramp so players glide smoothly onto the wooden piers
    const shoreRamp = new THREE.Mesh(b.track(makeBeveledBoxGeo(3.2, 0.16, 1.9, 0.02, 1.2)), lightWood);
    shoreRamp.position.set(px, 0.24, -0.35);
    shoreRamp.rotation.x = -Math.atan2(0.48, 1.9);
    shoreRamp.receiveShadow = true;
    b.group.add(shoreRamp);
    b.addRamp(px - 1.6, px + 1.6, -1.3, 0.6, "z", 0.02, 0.5, "timber");
    for (const bz of [4.2, 13.5]) {
      const bol = new THREE.Mesh(bollardGeo, iron);
      bol.position.set(px + 1.35, 0.72, bz);
      b.group.add(bol);
    }
  }
  b.addBoxProp(26.5, 0.34, 3.0, timber, 0, 0.32, 1.8, { collide: false, bevel: 0.03, meters: 1.5 });
  b.addFlatPlatform(0, 1.8, 13.2, 1.5, 0.5, "timber");

  // 2 Curved Clinker-Built Viking Dragon Longships frozen into the harbor ice (with round shields & furled sail!)
  const shieldColors = [0xdc2626, 0xf59e0b, 0x0284c7, 0xf8fafc];
  const shieldGeo = b.track(new THREE.CylinderGeometry(0.34, 0.34, 0.07, 14).rotateZ(Math.PI / 2));
  const bossGeo = b.track(new THREE.SphereGeometry(0.1, 8, 6));
  for (const [sx, sz] of [[-9.5, 17.6], [9.5, 17.6]]) {
    const shipGrp = new THREE.Group();
    shipGrp.position.set(sx, 0.28, sz);

    // Tapered clinker hull (central keel + curved bow/stern quarters)
    const midHull = new THREE.Mesh(b.track(makeBeveledBoxGeo(3.3, 0.88, 5.4, 0.18, 1.5)), timber);
    midHull.castShadow = true;
    shipGrp.add(midHull);
    for (const dir of [-1, 1]) {
      const endCone = new THREE.Mesh(b.track(new THREE.ConeGeometry(1.65, 2.5, 4).rotateX(dir * Math.PI * 0.5).rotateZ(Math.PI * 0.25)), timber);
      endCone.scale.set(1.0, 1.0, 0.54);
      endCone.position.set(0, 0.06, dir * 3.6);
      endCone.castShadow = true;
      shipGrp.add(endCone);
    }

    // Sweeping carved dragon-head prow + coiled tail stern
    const prowNeck = new THREE.Mesh(
      b.track(makeTaperedCurveTrunkGeo([[0, 0.2, 3.8], [0, 1.45, 4.85], [0, 2.35, 4.55], [0, 2.55, 4.95]], 0.24, 0.1, 8, 12)),
      timber
    );
    const snout = new THREE.Mesh(b.track(makeBeveledBoxGeo(0.24, 0.22, 0.52, 0.03, 0.8)), timber);
    snout.position.set(0, 2.52, 5.15);
    const sternTail = new THREE.Mesh(
      b.track(makeTaperedCurveTrunkGeo([[0, 0.2, -3.8], [0, 1.35, -4.7], [0, 1.95, -4.25]], 0.22, 0.08, 8, 10)),
      timber
    );
    shipGrp.add(prowNeck, snout, sternTail);

    // Painted round Viking shields along port & starboard gunwales
    for (const side of [-1.68, 1.68]) {
      for (let k = -2; k <= 2; k += 1) {
        const shMat = new THREE.MeshStandardMaterial({ color: shieldColors[Math.abs(k + (side > 0 ? 1 : 0)) % 4], roughness: 0.65 });
        const sh = new THREE.Mesh(shieldGeo, shMat);
        sh.position.set(side, 0.36, k * 1.12);
        const boss = new THREE.Mesh(bossGeo, iron);
        boss.position.set(side + (side > 0 ? 0.04 : -0.04), 0.36, k * 1.12);
        shipGrp.add(sh, boss);
      }
    }

    // Mast, cross-yardarm & furled striped wool sail
    const mast = new THREE.Mesh(b.track(new THREE.CylinderGeometry(0.11, 0.16, 5.0, 10)), timber);
    mast.position.y = 2.65;
    mast.castShadow = true;
    const yard = new THREE.Mesh(b.track(new THREE.CylinderGeometry(0.07, 0.07, 3.8, 8).rotateZ(Math.PI / 2)), lightWood);
    yard.position.y = 3.85;
    const furledSail = new THREE.Mesh(
      b.track(applyWorldBoxUVs(new THREE.CylinderGeometry(0.24, 0.24, 3.6, 10).rotateZ(Math.PI / 2), 1.2)),
      getArenaMaterial(sx < 0 ? "stripedWarm" : "stripedCool")
    );
    furledSail.position.set(0, 3.68, 0.12);
    shipGrp.add(mast, yard, furledSail);

    b.group.add(shipGrp);
    b.addFlatPlatform(sx, sz, 1.75, 4.1, 0.78, "timber");
    // Sloped pier-to-ship gangplank (z = 12.6 -> 14.5, y = 0.5 -> 0.78)
    const pierPlank = new THREE.Mesh(b.track(makeBeveledBoxGeo(1.75, 0.14, 2.5, 0.02, 1.2)), lightWood);
    pierPlank.position.set(sx, 0.64, 13.55);
    pierPlank.rotation.x = -Math.atan2(0.28, 2.3);
    pierPlank.castShadow = true;
    pierPlank.receiveShadow = true;
    b.group.add(pierPlank);
    b.addRamp(sx - 0.88, sx + 0.88, 12.4, 14.6, "z", 0.5, 0.78, "timber");

    // Sloped ice-to-ship side boarding gangplank so skaters on the ice can run straight aboard!
    const inDir = sx < 0 ? 1 : -1;
    const icePlank = new THREE.Mesh(b.track(makeBeveledBoxGeo(3.2, 0.14, 1.65, 0.02, 1.2)), lightWood);
    icePlank.position.set(sx + inDir * 2.85, 0.43, sz);
    icePlank.rotation.z = inDir * Math.atan2(0.7, 3.0);
    icePlank.castShadow = true;
    icePlank.receiveShadow = true;
    b.group.add(icePlank);
    if (sx < 0) {
      b.addRamp(sx + 1.4, sx + 4.3, sz - 0.85, sz + 0.85, "x", 0.78, 0.08, "timber");
    } else {
      b.addRamp(sx - 4.3, sx - 1.4, sz - 0.85, sz + 0.85, "x", 0.08, 0.78, "timber");
    }
    b.animators.push((_dt, t) => {
      shipGrp.rotation.z = Math.sin(t * 1.15 + sx) * 0.018;
    });
  }

  // 2 Gabled A-Frame Viking Longhouses with pitched snow roofs, crossed dragon ridgebeams & smoking stone chimneys!
  const glowMat = new THREE.MeshStandardMaterial({ color: 0xffe49e, emissive: 0xff9f2e, emissiveIntensity: 1.35 });
  const gableShape = new THREE.Shape();
  gableShape.moveTo(-2.95, 0);
  gableShape.lineTo(0, 1.95);
  gableShape.lineTo(2.95, 0);
  gableShape.closePath();
  const roofGeo = b.track(applyWorldBoxUVs(new THREE.ExtrudeGeometry(gableShape, { depth: 7.8, bevelEnabled: true, bevelThickness: 0.06, bevelSize: 0.06, bevelSegments: 1 }), 1.8));
  roofGeo.rotateY(Math.PI / 2);
  roofGeo.translate(-3.9, 0, 0);

  for (const [lx, lz] of [[-10.5, -14.5], [10.5, -14.5]]) {
    const lhGrp = new THREE.Group();
    lhGrp.position.set(lx, 0, lz);
    // Stone foundation plinth + log walls
    const found = new THREE.Mesh(b.track(makeBeveledBoxGeo(7.3, 0.45, 5.2, 0.04, 1.6)), stone);
    found.position.y = 0.22;
    lhGrp.add(found);
    b.addBoxProp(6.9, 2.5, 4.8, timber, lx, 1.5, lz, { cover: true });

    // Steep pitched snow-draped A-frame gable roof + dark timber ridgebeam & crossed gable finials
    const roof = new THREE.Mesh(roofGeo, snow);
    roof.position.y = 2.68;
    roof.castShadow = true;
    roof.receiveShadow = true;
    const ridge = new THREE.Mesh(b.track(makeBeveledBoxGeo(8.2, 0.2, 0.22, 0.02, 1.2)), timber);
    ridge.position.y = 4.66;
    lhGrp.add(roof, ridge);
    for (const endX of [-3.95, 3.95]) {
      for (const tilt of [-0.62, 0.62]) {
        const horn = new THREE.Mesh(b.track(makeBeveledBoxGeo(0.12, 0.95, 0.12, 0.015, 0.8)), timber);
        horn.position.set(endX, 4.82, 0);
        horn.rotation.x = tilt;
        lhGrp.add(horn);
      }
    }

    // Timber porch + mullioned glowing windows + stone chimney
    const porch = new THREE.Mesh(b.track(makeBeveledBoxGeo(1.8, 2.1, 0.85, 0.03, 1.2)), timber);
    porch.position.set(0, 1.05, 2.55);
    const chimney = new THREE.Mesh(b.track(makeBeveledBoxGeo(0.85, 2.4, 0.85, 0.03, 1.2)), stone);
    chimney.position.set(2.1, 4.1, -1.1);
    lhGrp.add(porch, chimney);
    for (const wx of [-2.0, 2.0]) {
      const win = new THREE.Mesh(b.track(makeBeveledBoxGeo(1.05, 0.88, 0.14, 0.02, 1.0)), glowMat);
      win.position.set(wx, 1.55, 2.42);
      const mullV = new THREE.Mesh(b.track(makeBeveledBoxGeo(0.08, 0.92, 0.18, 0.01, 0.8)), timber);
      mullV.position.set(wx, 1.55, 2.43);
      lhGrp.add(win, mullV);
    }
    b.group.add(lhGrp);
  }

  // Unique & Shared Decor: Outer fjord icebergs, wooden A-frame fish-drying racks, cargo barrels, pennants, snow pines
  for (const [ix, iz, sc] of [[-19.5, 19.5, 1.3], [19.5, 19.5, 1.4], [0, 21.5, 1.15]]) {
    const berg = new THREE.Mesh(b.track(makeDisplacedBoulderGeo(700 + Math.round(Math.abs(ix)), 1.9 * sc, 1.7 * sc, 1.7 * sc, 1)), iceMat);
    berg.position.set(ix, 0.55, iz);
    berg.castShadow = true;
    b.group.add(berg);
    b.addCollider(ix, iz, 1.6 * sc, 1.5 * sc, 2.4);
    b.addCover(ix, iz, 2.4);
  }
  b.addWoodenFence(-19.5, -3.5, -14.2, -3.5);
  b.addBarrelCrateCluster(-4.8, 1.8, 0.25);
  b.addBarrelCrateCluster(4.8, 1.8, -0.35);
  b.addPennantPole(-13.5, 1.8, "#0284c7");
  b.addPennantPole(13.5, 1.8, "#f59e0b");
  b.addLanternPost(-2.2, 1.8, { iron: false });
  b.addLanternPost(2.2, 1.8, { iron: false });

  for (const [px, pz, s] of [[-18.5, -8.5, 1], [18.5, -8.5, 2], [-18.5, -18.5, 3], [18.5, -18.5, 4], [0, -18.5, 5], [0, -11.5, 6]]) {
    const pine = buildSplineTree({ kind: "pine", seed: 100 + s, height: 5.3, snowCap: true });
    pine.group.position.set(px, 0, pz);
    b.group.add(pine.group);
    b.addCollider(px, pz, 0.55, 0.55, 4);
    b.addCover(px, pz, 2.3);
  }

  // Interactive Obstacles: 2 Warm Bonfire Boost Rings, 2 Cross-Fjord Wind Gusts on the ice, 3 Deep Snowdrifts, 2 Pier Spring Pads
  b.addBrazier(-4.8, -3.2, { boostRing: true });
  b.addBrazier(4.8, -3.2, { boostRing: true });
  b.addWindGustLane(-16.5, 10.5, 11, 3.0, Math.PI / 2, { pushSpeed: 2.6, boostMult: 1.35, label: "FJORD BLIZZARD GUST!" });
  b.addWindGustLane(16.5, 10.5, 11, 3.0, -Math.PI / 2, { pushSpeed: 2.6, boostMult: 1.35, label: "FJORD BLIZZARD GUST!" });
  b.addSlowPuddle(-10.5, -6.8, 2.4, 1.8, { kind: "snow", label: "DEEP SNOWDRIFT - SLOWED", mult: 0.64 });
  b.addSlowPuddle(10.5, -6.8, 2.4, 1.8, { kind: "snow", label: "DEEP SNOWDRIFT - SLOWED", mult: 0.64 });
  b.addSlowPuddle(0, -6.8, 2.2, 1.7, { kind: "snow", label: "DEEP SNOWDRIFT - SLOWED", mult: 0.64 });
  b.addSpringVaultPad(-9.5, -1.2, "PIER SPRING LAUNCH!");
  b.addSpringVaultPad(9.5, -1.2, "PIER SPRING LAUNCH!");
  b.addBiomeParticles({ kind: "snow", count: 112, colorHex: "#f1f5f9", yMin: 0.2, yMax: 6.2, size: 0.17 });

  // Calibrated crisp alpine lighting — zero snow whiteout bloom!
  return b.buildResult({
    top: "#3f6594",
    horizon: "#bfd0e0",
    bottom: "#6e7f91",
    fog: "#b8cadc",
    fogDensity: 0.0085,
    sunCol: "#e8f2ff",
    sunI: 1.42,
    hemiTop: "#cde0f2",
    hemiBot: "#627285",
    hemiI: 0.68,
    exposure: 0.88,
    bloomStrength: 0.16,
    bloomThreshold: 1.25
  });
}

function makeClockDialTexture() {
  const s = 256;
  const c = createCanvas(s, s);
  const x = c.getContext("2d");
  x.fillStyle = "#f4ebd6";
  x.beginPath();
  x.arc(128, 128, 124, 0, Math.PI * 2);
  x.fill();
  x.strokeStyle = "#78531b";
  x.lineWidth = 8;
  x.stroke();
  x.strokeStyle = "#334155";
  x.lineWidth = 3;
  x.beginPath();
  x.arc(128, 128, 96, 0, Math.PI * 2);
  x.stroke();
  const numerals = ["XII", "I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X", "XI"];
  x.fillStyle = "#1e293b";
  x.font = "900 22px Georgia, serif";
  x.textAlign = "center";
  x.textBaseline = "middle";
  for (let i = 0; i < 12; i += 1) {
    const a = (i / 12) * Math.PI * 2 - Math.PI / 2;
    x.fillText(numerals[i], 128 + Math.cos(a) * 78, 128 + Math.sin(a) * 78);
    x.beginPath();
    x.moveTo(128 + Math.cos(a) * 102, 128 + Math.sin(a) * 102);
    x.lineTo(128 + Math.cos(a) * 116, 128 + Math.sin(a) * 116);
    x.stroke();
  }
  return canvasTexture(c, { srgb: true, repeat: 1 });
}

function buildClockworkCourtyard(b) {
  // Split North & South Cobblestone Plazas flanking a recessed stone-lined canal (y = -0.52)!
  b.buildGround("riverbedPebble", { meters: 1.9, yTop: -0.52 });
  b.buildPerimeterWalls("limestone", { height: 2.9 });
  b.group.add(buildExteriorHorizon({ groundHex: "#668b58", ridgeHex: "#4e6d5e", farHex: "#87a3ba" }));

  const cobbleMat = getArenaMaterial("cobble");
  const stoneMat = getArenaMaterial("limestone");
  const brassMat = getArenaMaterial("brass");
  const copperMat = getArenaMaterial("copperVerdigris");

  // North Plaza (z < -2.75) & South Plaza (z > 2.75) + carved canal retaining curbs
  const canalHalfW = 2.75;
  for (const sz of [-1, 1]) {
    const plaza = new THREE.Mesh(b.track(applyWorldBoxUVs(new THREE.BoxGeometry(52, 0.56, 22.5), 2.1)), cobbleMat);
    plaza.position.set(0, -0.28, sz * (canalHalfW + 11.25));
    plaza.receiveShadow = true;
    const curb = new THREE.Mesh(b.track(makeBeveledBoxGeo(52, 0.62, 0.42, 0.04, 1.6)), stoneMat);
    curb.position.set(0, -0.22, sz * canalHalfW);
    curb.receiveShadow = true;
    b.group.add(plaza, curb);
  }

  // Translucent east-flowing canal water at y = -0.06
  const riverMat = createAnimatedWaterMaterial({ colorHex: "#2188ab", opacity: 0.72, repeat: 5 });
  const river = new THREE.Mesh(b.track(new THREE.PlaneGeometry(50, canalHalfW * 2).rotateX(-Math.PI / 2)), riverMat);
  river.position.set(0, -0.06, 0);
  b.group.add(river);
  b.addSurfaceZone(0, 0, 24, canalHalfW, "water");

  // Physical canal depth (-0.44m) + slowdown (0.58x) + strong eastward canal current (vx: +2.55)!
  b.addDepthRect(0, 0, 25, canalHalfW, -0.44, 0.4);
  b.addEffectZone((px, py, pz) => {
    if (py > -0.04) return null; // Dry when crossing the twin stone bridges!
    if (Math.abs(pz) < canalHalfW - 0.08) {
      return {
        speedMult: 0.58,
        pushX: 2.55,
        label: "CANAL CURRENT - SLOWED",
        kind: "water"
      };
    }
    return null;
  });

  b.animators.push((_dt, t) => {
    riverMat.map.offset.x = (-t * 0.24) % 1;
    riverMat.bumpMap.offset.y = (t * 0.08) % 1;
  });

  // Twin parallel arched stone balustrade bridges
  b.addArchedBridge(-9.5, 0, 9.6, 3.4, { axis: "z", stone: true, height: 1.32 });
  b.addArchedBridge(9.5, 0, 9.6, 3.4, { axis: "z", stone: true, height: 1.32 });

  // Ornate Stone Clocktower with corner buttresses, swinging brass pendulum, Roman-numeral dial & copper-verdigris spire!
  b.addBoxProp(4.0, 9.2, 4.0, stoneMat, 0, 4.6, -14.2, { cover: true });
  for (const sx of [-2.05, 2.05]) {
    for (const sz of [-16.25, -12.15]) {
      b.addBoxProp(0.65, 8.6, 0.65, stoneMat, sx, 4.3, sz, { collide: false });
    }
  }
  const cornice = new THREE.Mesh(b.track(makeBeveledBoxGeo(4.75, 0.36, 4.75, 0.05, 1.5)), stoneMat);
  cornice.position.set(0, 9.25, -14.2);
  const roofPts = [[0, 3.2], [2.55, 0], [0, 0]].map(([x, y]) => new THREE.Vector2(x, y));
  const spire = new THREE.Mesh(b.track(applyWorldBoxUVs(new THREE.LatheGeometry(roofPts, 4), 1.4)), copperMat);
  spire.position.set(0, 9.4, -14.2);
  spire.rotation.y = Math.PI / 4;
  spire.castShadow = true;
  const finial = new THREE.Mesh(b.track(new THREE.SphereGeometry(0.24, 10, 8)), brassMat);
  finial.position.set(0, 12.68, -14.2);
  b.group.add(cornice, spire, finial);

  // Visible swinging brass pendulum beneath clock face
  const pendPivot = new THREE.Group();
  pendPivot.position.set(0, 5.2, -12.1);
  const pendRod = new THREE.Mesh(b.track(new THREE.CylinderGeometry(0.04, 0.04, 2.2, 8)), brassMat);
  pendRod.position.y = -1.1;
  const pendBob = new THREE.Mesh(b.track(new THREE.CylinderGeometry(0.42, 0.42, 0.14, 18).rotateX(Math.PI / 2)), brassMat);
  pendBob.position.y = -2.2;
  pendPivot.add(pendRod, pendBob);
  b.group.add(pendPivot);

  const dialMat = new THREE.MeshStandardMaterial({ map: makeClockDialTexture(), roughness: 0.45 });
  const dial = new THREE.Mesh(b.track(new THREE.CylinderGeometry(1.26, 1.26, 0.14, 28).rotateX(Math.PI / 2)), dialMat);
  dial.position.set(0, 7.25, -12.12);
  const dialRim = new THREE.Mesh(b.track(new THREE.TorusGeometry(1.3, 0.1, 8, 28)), brassMat);
  dialRim.position.set(0, 7.25, -12.08);
  const hourHand = new THREE.Mesh(b.track(makeBeveledBoxGeo(0.11, 0.64, 0.08, 0.01, 1)), brassMat);
  hourHand.geometry.translate(0, 0.25, 0);
  hourHand.position.set(0, 7.25, -11.98);
  const minHand = new THREE.Mesh(b.track(makeBeveledBoxGeo(0.08, 0.96, 0.08, 0.01, 1)), brassMat);
  minHand.geometry.translate(0, 0.42, 0);
  minHand.position.set(0, 7.25, -11.94);
  b.group.add(dial, dialRim, hourHand, minHand);
  b.animators.push((_dt, t) => {
    minHand.rotation.z = -t * 0.85;
    hourHand.rotation.z = -t * 0.12;
    pendPivot.rotation.z = Math.sin(t * 2.4) * 0.34;
  });

  // 2 Giant Rotating 3D Toothed Brass Floor Gears (rotational carry + Overdrive center cog!)
  b.addClockworkGear(-8.2, 11.2, 3.4, 0.72);
  b.addClockworkGear(8.2, -11.2, 3.4, -0.72);

  // Shared + Unique Obstacles & Decor: Steam Vents, Speed Runes, Mud Puddles, Sculpted Hedges, Stalls, Benches, Lanterns, Pennants
  b.addSteamGeyser(-5.2, -13.5);
  b.addSteamGeyser(5.2, -13.5);
  b.addSpeedRunePad(0, 11.2, "#facc15", "CHRONO RUNE HASTE!");
  b.addSlowPuddle(-16.5, 11.5, 2.0, 1.7, { kind: "mud", label: "GREASE PUDDLE - SLOWED", mult: 0.64 });
  b.addSlowPuddle(16.5, -11.5, 2.0, 1.7, { kind: "mud", label: "GREASE PUDDLE - SLOWED", mult: 0.64 });

  for (const [hx, hz] of [[-17, -6], [17, -6], [-17, 6], [17, 6]]) {
    b.addSculptedHedge(hx, hz, 4.2, 1.95, 1.3, { curbMatName: "limestone" });
  }
  b.addMarketStall(-14.5, 16.5, 0.25, "stripedWarm");
  b.addMarketStall(14.5, 16.5, -0.25, "stripedCool");
  b.addBarrelCrateCluster(-18.5, -15.5, 0.3);
  b.addBarrelCrateCluster(18.5, 15.5, -0.4);
  b.addStoneBench(0, -6.5, 0, "limestone");
  b.addStoneBench(0, 17.5, Math.PI, "limestone");
  for (const [lx, lz] of [[-6.2, -3.5], [6.2, -3.5], [-6.2, 3.5], [6.2, 3.5]]) {
    b.addLanternPost(lx, lz, { iron: true });
  }
  b.addPennantPole(-4.5, -18.5, "#facc15");
  b.addPennantPole(4.5, -18.5, "#0284c7");
  b.addBiomeParticles({ kind: "glints", count: 68, colorHex: "#fde047", yMin: 0.5, yMax: 5.0, size: 0.14 });

  return b.buildResult({
    top: "#4284ce",
    horizon: "#d2e2f0",
    bottom: "#6a7468",
    fog: "#cbd9e6",
    fogDensity: 0.008,
    sunCol: "#fff3d6",
    sunI: 1.82,
    hemiTop: "#dceeff",
    hemiBot: "#706b5c",
    hemiI: 0.8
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
  frostfjord_harbor: buildFrostfjordHarbor,
  clockwork_courtyard: buildClockworkCourtyard
};

export function buildArenaScene(arenaId) {
  const safeId = ARENA_BUILDERS[arenaId] ? arenaId : "cobblestone_square";
  const builder = new ArenaBuilder(safeId);
  return ARENA_BUILDERS[safeId](builder);
}
