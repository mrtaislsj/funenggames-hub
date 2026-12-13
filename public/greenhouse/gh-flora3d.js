// Skyline Greenhouse - Procedural flora, vessels & canvas PBR texture bank.
// Every plant is assembled from shared prototype geometries, then merged per material bucket and
// cached by (speciesId, stage, wilted) so identical plants share GPU buffers. Strictly ZERO emojis and ZERO SVG.

import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { GREENHOUSE_RARITIES, SEED_PACKETS, WING_BY_ID } from "./gh-species.js";

/* ========================================================================= */
/* Noise + canvas texture bank                                               */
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

const TEX_SIZE = 256;
const textureSets = new Map();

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

/**
 * painter(u, v, n1, n2) -> [r, g, b, height(0..1), roughness(0..1)] ; decorate(dCtx, bCtx, rCtx, size)
 */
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
      const out = painter(u, v, n1, n2, x, y);
      const o = (y * size + x) * 4;
      dI.data[o] = out[0];
      dI.data[o + 1] = out[1];
      dI.data[o + 2] = out[2];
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
  return { map: canvasTexture(dC), bumpMap: canvasTexture(bC, { srgb: false }), roughnessMap: canvasTexture(rC, { srgb: false }) };
}

const PAINTERS = {
  brass: () =>
    bakeSet(
      "brass",
      (u, v, n1, n2) => {
        // Brushed metallic grain + warm verdigris/dark bronze patina in crevices (512x512, roughness 0.22-0.55)
        const brush = n1(u * 0.35, v * 14) * 0.55 + n2(u * 1.8, v * 28) * 0.45;
        const patinaField = fbm(n2, u * 0.65, v * 0.65, 4);
        const darkCrevice = Math.max(0, patinaField - 0.58) * 1.9;
        const verdigris = Math.max(0, patinaField - 0.72) * 2.6;
        const k = 0.8 + brush * 0.26;
        const r = (206 * k) * (1 - darkCrevice * 0.48) * (1 - verdigris * 0.55) + 78 * verdigris;
        const g = (162 * k) * (1 - darkCrevice * 0.42) * (1 - verdigris * 0.25) + 146 * verdigris;
        const b = (78 * k) * (1 - darkCrevice * 0.4) * (1 - verdigris * 0.2) + 118 * verdigris;
        const rough = Math.min(0.55, Math.max(0.22, 0.23 + brush * 0.14 + darkCrevice * 0.16 + verdigris * 0.14));
        return [r, g, b, 0.52 + brush * 0.14 - darkCrevice * 0.1, rough];
      },
      null,
      512
    ),
  iron: () =>
    bakeSet(
      "iron",
      (u, v, n1, n2) => {
        // Hammered Victorian Brunswick green-black wrought iron with aged bronze patina (512x512)
        const f = fbm(n1, u * 1.1, v * 1.1, 5);
        const micro = n2(u * 6.5, v * 6.5);
        const patina = Math.max(0, fbm(n2, u * 0.5, v * 0.5, 4) - 0.56) * 2.1;
        return [
          22 + f * 16 + micro * 5 + patina * 36,
          36 + f * 20 + micro * 5 + patina * 30,
          31 + f * 16 + micro * 4 + patina * 15,
          0.46 + f * 0.18 + micro * 0.08,
          0.38 + f * 0.2 + patina * 0.16
        ];
      },
      (d, b, r, s) => {
        const step = s / 8;
        d.strokeStyle = "rgba(8,14,11,0.52)";
        b.strokeStyle = "#2e2e2e";
        r.strokeStyle = "#b8b8b8";
        for (const ctx of [d, b, r]) {
          ctx.lineWidth = ctx === b ? 3.2 : 2.2;
          ctx.beginPath();
          ctx.moveTo(0, s * 0.16);
          ctx.lineTo(s, s * 0.16);
          ctx.moveTo(0, s * 0.84);
          ctx.lineTo(s, s * 0.84);
          ctx.stroke();
        }
        for (let i = 0; i < 8; i += 1) {
          for (const yy of [s * 0.09, s * 0.91]) {
            const xx = i * step + step / 2;
            d.fillStyle = "rgba(64,84,72,0.78)";
            d.beginPath();
            d.arc(xx, yy, 5.2, 0, Math.PI * 2);
            d.fill();
            b.fillStyle = "#c8c8c8";
            b.beginPath();
            b.arc(xx, yy, 5.6, 0, Math.PI * 2);
            b.fill();
          }
        }
      },
      512
    ),
  terracotta: () =>
    bakeSet(
      "terracotta",
      (u, v, n1, n2, _x, y) => {
        // Porous kiln-fired terracotta clay with subtle white mineral water-ring efflorescence near pot rims (512x512)
        const f = fbm(n1, u * 0.95, v * 0.95, 5);
        const pore = n2(u * 8.5, v * 8.5);
        const ny = y / 512;
        const rimRing = Math.exp(-Math.pow((ny - 0.22) / 0.075, 2)) * (0.45 + fbm(n2, u * 1.4, v * 1.8, 3) * 0.75);
        const bodyBloom = Math.max(0, fbm(n2, u * 0.45, v * 0.65, 4) - 0.62) * 1.7;
        const eff = Math.min(0.72, rimRing * 0.42 + bodyBloom * 0.38);
        const throwRing = Math.sin(v * 9 + f * 1.8) * 0.035;
        return [
          (174 + f * 32 + throwRing * 170 - (1 - pore) * 8) * (1 - eff) + 232 * eff,
          (88 + f * 22 - (1 - pore) * 6) * (1 - eff) + 224 * eff,
          (55 + f * 15 - (1 - pore) * 4) * (1 - eff) + 210 * eff,
          0.5 + f * 0.22 + throwRing + pore * 0.1,
          0.78 + f * 0.12 + eff * 0.08
        ];
      },
      (d, b, _r, s) => {
        // Fine porous clay micro-pits
        const rng = makeRng(412);
        for (let i = 0; i < 280; i += 1) {
          const px = rng() * s;
          const py = rng() * s;
          const rad = 0.7 + rng() * 1.3;
          d.fillStyle = "rgba(92,40,22,0.28)";
          d.beginPath();
          d.arc(px, py, rad, 0, Math.PI * 2);
          d.fill();
          b.fillStyle = "rgba(55,55,55,0.45)";
          b.beginPath();
          b.arc(px, py, rad, 0, Math.PI * 2);
          b.fill();
        }
      },
      512
    ),
  teak: () =>
    bakeSet("teak", (u, v, n1, n2) => {
      const warp = fbm(n1, u * 0.3, v * 0.08, 4) * 6;
      const grain = 0.5 + 0.5 * Math.sin((u * 1.6 + warp) * Math.PI);
      const fine = n2(u * 6, v * 0.5);
      const k = grain * 0.6 + fine * 0.4;
      return [96 + k * 60, 56 + k * 38, 28 + k * 22, 0.4 + k * 0.25, 0.5 + (1 - k) * 0.25];
    }),
  soil: () =>
    bakeSet(
      "soil",
      (u, v, n1, n2) => {
        // Multi-layered rich dark organic potting loam + humus clumps (512x512)
        const base = fbm(n1, u * 1.15, v * 1.15, 5);
        const clump = fbm(n2, u * 3.1, v * 3.1, 4);
        const grain = n1(u * 7.5, v * 7.5);
        const rich = base * 0.58 + clump * 0.3 + grain * 0.12;
        return [
          38 + rich * 36,
          26 + rich * 23,
          17 + rich * 14,
          0.22 + clump * 0.45 + grain * 0.2,
          0.88 + clump * 0.08
        ];
      },
      (d, b, r, s) => {
        const rng = makeRng(99);
        // Subtle organic humus clumps & fine root fibers
        d.lineCap = "round";
        for (let i = 0; i < 180; i += 1) {
          const x = rng() * s;
          const y = rng() * s;
          const len = 4 + rng() * 11;
          const ang = rng() * Math.PI * 2;
          d.strokeStyle = i % 2 ? "rgba(74,52,32,0.34)" : "rgba(28,18,12,0.42)";
          d.lineWidth = 0.9 + rng() * 1.1;
          d.beginPath();
          d.moveTo(x, y);
          d.quadraticCurveTo(x + Math.cos(ang + 0.4) * len * 0.5, y + Math.sin(ang + 0.4) * len * 0.5, x + Math.cos(ang) * len, y + Math.sin(ang) * len);
          d.stroke();
        }
        for (let i = 0; i < 110; i += 1) {
          const x = rng() * s;
          const y = rng() * s;
          const rad = 2.2 + rng() * 4.5;
          d.fillStyle = rng() < 0.55 ? "rgba(30,20,14,0.35)" : "rgba(66,46,30,0.28)";
          d.beginPath();
          d.arc(x, y, rad, 0, Math.PI * 2);
          d.fill();
          b.fillStyle = "rgba(185,185,185,0.28)";
          b.beginPath();
          b.arc(x, y, rad, 0, Math.PI * 2);
          b.fill();
        }
        // Tiny soft-edged circular perlite & vermiculite grains (1-2px dots, never streaks)
        for (let i = 0; i < 240; i += 1) {
          const x = rng() * s;
          const y = rng() * s;
          const rad = 0.9 + rng() * 1.3;
          const g = d.createRadialGradient(x, y, 0, x, y, rad * 1.3);
          if (rng() < 0.82) {
            g.addColorStop(0, "rgba(222,216,204,0.72)");
            g.addColorStop(1, "rgba(222,216,204,0)");
          } else {
            g.addColorStop(0, "rgba(154,132,96,0.68)");
            g.addColorStop(1, "rgba(154,132,96,0)");
          }
          d.fillStyle = g;
          d.beginPath();
          d.arc(x, y, rad * 1.3, 0, Math.PI * 2);
          d.fill();
          b.fillStyle = "rgba(235,235,235,0.65)";
          b.beginPath();
          b.arc(x, y, rad, 0, Math.PI * 2);
          b.fill();
          r.fillStyle = "rgba(228,228,228,0.6)";
          r.beginPath();
          r.arc(x, y, rad, 0, Math.PI * 2);
          r.fill();
        }
      },
      512
    ),
  palmBark: () =>
    bakeSet(
      "palmBark",
      (u, v, n1, n2) => {
        // Fibrous ringed palm trunk bark with horizontal leaf-scar bands
        const f = fbm(n1, u * 1.2, v * 0.7, 4);
        const fiber = n2(u * 6.5, v * 1.4);
        const ringWave = Math.pow(0.5 + 0.5 * Math.sin((v * 2.4 + f * 0.8) * Math.PI * 2), 2.2);
        const ridge = ringWave * 0.35;
        return [
          96 + f * 30 - ridge * 28 + fiber * 12,
          76 + f * 24 - ridge * 24 + fiber * 10,
          56 + f * 18 - ridge * 18 + fiber * 8,
          0.42 + ridge * 0.42 + fiber * 0.14,
          0.8 + (1 - ridge) * 0.12
        ];
      },
      null,
      256
    ),
  stone: () =>
    bakeSet(
      "stone",
      (u, v, n1, n2) => {
        const f = fbm(n1, u * 0.9, v * 0.9, 5);
        const moss = Math.max(0, fbm(n2, u * 0.5, v * 0.5, 4) - 0.55) * 2.6;
        const m = Math.min(1, moss);
        return [
          104 + f * 40 - m * 40,
          106 + f * 38 + m * 10,
          100 + f * 34 - m * 50,
          0.4 + f * 0.4 + m * 0.15,
          0.75 + f * 0.2
        ];
      },
      (d, b, r, s) => {
        // Flagstone mortar joints
        const rows = 4;
        const h = s / rows;
        d.strokeStyle = "rgba(30,32,28,0.75)";
        b.strokeStyle = "#111";
        for (const ctx of [d, b]) {
          ctx.lineWidth = 3;
          for (let i = 0; i <= rows; i += 1) {
            ctx.beginPath();
            ctx.moveTo(0, i * h);
            ctx.lineTo(s, i * h);
            ctx.stroke();
            const off = i % 2 ? s / 4 : 0;
            for (let k = 0; k < 3; k += 1) {
              const x = off + (k * s) / 2;
              ctx.beginPath();
              ctx.moveTo(x % s, i * h);
              ctx.lineTo(x % s, i * h + h);
              ctx.stroke();
            }
          }
        }
      }
    ),
  limestone: () =>
    bakeSet(
      "limestone",
      (u, v, n1, n2) => {
        const f = fbm(n1, u * 0.8, v * 0.8, 5);
        const vein = Math.max(0, fbm(n2, u * 1.3, v * 0.6, 4) - 0.56) * 1.5;
        return [
          202 + f * 20 - vein * 18,
          195 + f * 18 - vein * 15,
          181 + f * 16 - vein * 16,
          0.56 + f * 0.16 - vein * 0.06,
          0.56 + f * 0.18 + vein * 0.1
        ];
      },
      (d, b, r, s) => {
        // Honed warm cream-gray limestone ashlar paving with beveled mortar joints (512x512)
        const rows = 4;
        const h = s / rows;
        const rng = makeRng(314);
        for (let row = 0; row < rows; row += 1) {
          const off = (row % 2) * (s / 4);
          for (let col = -1; col < 3; col += 1) {
            const x = off + col * (s / 2);
            const y = row * h;
            const shade = (rng() - 0.5) * 15;
            d.fillStyle = shade >= 0 ? `rgba(255,250,240,${shade / 240})` : `rgba(82,74,60,${-shade / 240})`;
            d.fillRect(x + 2, y + 2, s / 2 - 4, h - 4);
            // Per-slab roughness variation (0.50-0.72)
            const rv = Math.round(132 + rng() * 52);
            r.fillStyle = `rgb(${rv},${rv},${rv})`;
            r.fillRect(x + 3, y + 3, s / 2 - 6, h - 6);
            // Subtle beveled top-left highlight & bottom-right shadow
            d.strokeStyle = "rgba(255,252,244,0.22)";
            d.lineWidth = 2;
            d.beginPath();
            d.moveTo(x + 2, y + h - 3);
            d.lineTo(x + 2, y + 2);
            d.lineTo(x + s / 2 - 3, y + 2);
            d.stroke();
          }
        }
        // Natural limestone micro-pitting
        for (let p = 0; p < 220; p += 1) {
          const px = rng() * s;
          const py = rng() * s;
          const rad = 0.8 + rng() * 1.5;
          d.fillStyle = "rgba(110,102,88,0.26)";
          d.beginPath();
          d.arc(px, py, rad, 0, Math.PI * 2);
          d.fill();
          b.fillStyle = "rgba(70,70,70,0.45)";
          b.beginPath();
          b.arc(px, py, rad, 0, Math.PI * 2);
          b.fill();
        }
        d.strokeStyle = "rgba(116,108,96,0.48)";
        b.strokeStyle = "#3a3a3a";
        r.strokeStyle = "#dcdcdc";
        for (const ctx of [d, b, r]) {
          ctx.lineWidth = ctx === b ? 3.5 : 2.6;
          for (let row = 0; row <= rows; row += 1) {
            const y = row * h;
            ctx.beginPath();
            ctx.moveTo(0, y);
            ctx.lineTo(s, y);
            ctx.stroke();
            if (row < rows) {
              const off = (row % 2) * (s / 4);
              for (let k = 0; k < 3; k += 1) {
                const x = (off + k * (s / 2)) % s;
                ctx.beginPath();
                ctx.moveTo(x, y);
                ctx.lineTo(x, y + h);
                ctx.stroke();
              }
            }
          }
        }
      },
      512
    ),
  tile: () => PAINTERS.limestone(),
  herringbone: () =>
    bakeSet(
      "herringbone",
      (u, v, n1, n2) => {
        const f = fbm(n1, u * 1.15, v * 1.15, 5);
        const w = fbm(n2, u * 0.55, v * 0.55, 3);
        return [
          166 + f * 24 + w * 10,
          128 + f * 18 + w * 8,
          100 + f * 14 + w * 6,
          0.54 + f * 0.18,
          0.6 + f * 0.16
        ];
      },
      (d, b, r, s) => {
        // Refined warm herringbone terracotta-sandstone walkway (512x512)
        const cols = 8;
        const rows = 8;
        const cw = s / cols;
        const ch = s / rows;
        const rng = makeRng(707);
        const paintBrick = (bx, by, bw, bh) => {
          const tint = (rng() - 0.5) * 20;
          d.fillStyle = tint > 0 ? `rgba(232,202,172,${tint / 170})` : `rgba(92,58,40,${-tint / 170})`;
          d.fillRect(bx + 1.5, by + 1.5, bw - 3, bh - 3);
          const rv = Math.round(135 + rng() * 58);
          r.fillStyle = `rgb(${rv},${rv},${rv})`;
          r.fillRect(bx + 2, by + 2, bw - 4, bh - 4);
          d.strokeStyle = "rgba(100,82,66,0.48)";
          d.lineWidth = 2;
          d.strokeRect(bx + 0.8, by + 0.8, bw - 1.6, bh - 1.6);
          b.strokeStyle = "#3a3a3a";
          b.lineWidth = 3;
          b.strokeRect(bx + 0.8, by + 0.8, bw - 1.6, bh - 1.6);
          r.strokeStyle = "#e0e0e0";
          r.lineWidth = 2.4;
          r.strokeRect(bx + 0.8, by + 0.8, bw - 1.6, bh - 1.6);
        };
        for (let j = 0; j < rows; j += 1) {
          for (let i = 0; i < cols; i += 1) {
            const horiz = (i + j) % 2 === 0;
            const x = i * cw;
            const y = j * ch;
            if (horiz) {
              paintBrick(x, y, cw, ch * 0.5);
              paintBrick(x, y + ch * 0.5, cw, ch * 0.5);
            } else {
              paintBrick(x, y, cw * 0.5, ch);
              paintBrick(x + cw * 0.5, y, cw * 0.5, ch);
            }
          }
        }
      },
      512
    ),
  dwarfWall: () =>
    bakeSet(
      "dwarfWall",
      (u, v, n1, n2, _x, y) => {
        // Carved weathered cream-gray limestone blocks with subtle moss crevices (no green-white stripes)
        const f = fbm(n1, u * 1.05, v * 1.05, 5);
        const micro = n2(u * 4.5, v * 4.5);
        const baseDamp = Math.pow(Math.max(0, (y / 512 - 0.68) / 0.32), 1.6);
        const moss = Math.min(0.65, Math.max(0, fbm(n2, u * 0.9, v * 0.9, 4) - 0.54) * 1.9 + baseDamp * 0.42);
        return [
          176 + f * 24 - moss * 52 + micro * 6,
          169 + f * 22 - moss * 14 + micro * 5,
          154 + f * 18 - moss * 56 + micro * 4,
          0.5 + f * 0.24 + micro * 0.08,
          0.74 + f * 0.14 + moss * 0.08
        ];
      },
      (d, b, r, s) => {
        const rows = 6;
        const h = s / rows;
        const rng = makeRng(519);
        for (let j = 0; j < rows; j += 1) {
          const y = j * h;
          const off = (j % 2) * (s / 6);
          for (let i = -1; i < 4; i += 1) {
            const x = off + i * (s / 3);
            const sh = (rng() - 0.5) * 20;
            d.fillStyle = sh > 0 ? `rgba(244,235,218,${sh / 185})` : `rgba(82,74,62,${-sh / 185})`;
            d.fillRect(x + 2, y + 2, s / 3 - 4, h - 4);
            // Bevel highlight on top edge of each carved block
            d.strokeStyle = "rgba(255,250,240,0.24)";
            d.lineWidth = 2;
            d.beginPath();
            d.moveTo(x + 2, y + 3);
            d.lineTo(x + s / 3 - 3, y + 3);
            d.stroke();
          }
          // Subtle recessed mortar + moss crevice tuck along lower courses
          for (const [ctx, col, lw] of [
            [d, j >= 4 ? "rgba(56,74,46,0.52)" : "rgba(74,68,58,0.54)", 3.2],
            [b, "#202020", 4.6],
            [r, "#e6e6e6", 3.6]
          ]) {
            ctx.strokeStyle = col;
            ctx.lineWidth = lw;
            ctx.beginPath();
            ctx.moveTo(0, y);
            ctx.lineTo(s, y);
            ctx.stroke();
            for (let i = 0; i < 4; i += 1) {
              const xx = (off + i * (s / 3)) % s;
              ctx.beginPath();
              ctx.moveTo(xx, y);
              ctx.lineTo(xx, y + h);
              ctx.stroke();
            }
          }
        }
      },
      512
    ),
  marble: () =>
    bakeSet("marble", (u, v, n1, n2) => {
      const w = fbm(n1, u * 0.55, v * 0.55, 4);
      const vein = Math.pow(1 - Math.min(1, Math.abs(Math.sin((u * 0.55 + v * 0.35 + w * 2.2) * Math.PI)) * 2.4), 2.4);
      const fine = n2(u * 3, v * 3) * 0.08;
      return [
        226 - vein * 54 + fine * 30,
        222 - vein * 42 + fine * 28,
        212 - vein * 48 + fine * 24,
        0.58 - vein * 0.08 + fine,
        0.22 + vein * 0.2
      ];
    }),
  slate: () =>
    bakeSet(
      "slate",
      (u, v, n1, n2) => {
        // Honed charcoal-blue architectural slate with subtle mineral veining (zero noisy speckles)
        const f = fbm(n1, u * 0.85, v * 0.85, 5);
        const w = fbm(n2, u * 0.6, v * 0.6, 4);
        const vein = Math.pow(1 - Math.min(1, Math.abs(Math.sin((u * 0.45 + v * 0.25 + w * 2.0) * Math.PI)) * 3.2), 3.0);
        return [
          40 + f * 18 + vein * 22,
          47 + f * 20 + vein * 26,
          62 + f * 24 + vein * 30,
          0.48 + f * 0.2 - vein * 0.06,
          0.5 + f * 0.16 - vein * 0.08
        ];
      },
      (d, b, r, s) => {
        const rows = 4;
        const h = s / rows;
        const rng = makeRng(811);
        for (let j = 0; j < rows; j += 1) {
          const off = (j % 2) * (s / 4);
          for (let i = -1; i < 3; i += 1) {
            const x = off + i * (s / 2);
            const y = j * h;
            const shade = (rng() - 0.5) * 14;
            d.fillStyle = shade >= 0 ? `rgba(140,165,198,${shade / 240})` : `rgba(14,18,28,${-shade / 200})`;
            d.fillRect(x + 2, y + 2, s / 2 - 4, h - 4);
            // Varied per-tile roughness (0.45-0.74) for natural specular reflections
            const rv = Math.round(115 + rng() * 74);
            r.fillStyle = `rgb(${rv},${rv},${rv})`;
            r.fillRect(x + 3, y + 3, s / 2 - 6, h - 6);
          }
        }
        for (const [ctx, col, lw] of [[d, "rgba(18,22,32,0.68)", 2.8], [b, "#1e1e1e", 4.0], [r, "#e4e4e4", 3.0]]) {
          ctx.strokeStyle = col;
          ctx.lineWidth = lw;
          for (let j = 0; j <= rows; j += 1) {
            ctx.beginPath();
            ctx.moveTo(0, j * h);
            ctx.lineTo(s, j * h);
            ctx.stroke();
            if (j < rows) {
              const off = (j % 2) * (s / 4);
              for (let i = 0; i < 3; i += 1) {
                const xx = (off + i * (s / 2)) % s;
                ctx.beginPath();
                ctx.moveTo(xx, j * h);
                ctx.lineTo(xx, j * h + h);
                ctx.stroke();
              }
            }
          }
        }
      },
      512
    )
};

export function getTextureSet(name) {
  if (!textureSets.has(name)) {
    const fn = PAINTERS[name] || PAINTERS.stone;
    textureSets.set(name, fn());
  }
  return textureSets.get(name);
}

const SURFACE_PROPS = {
  brass: { metalness: 0.85, roughness: 0.36, bumpScale: 0.48 },
  iron: { metalness: 0.62, roughness: 0.44, bumpScale: 0.68 },
  terracotta: { metalness: 0.02, roughness: 0.78, bumpScale: 0.9 },
  teak: { metalness: 0.03, roughness: 0.62, bumpScale: 0.65 },
  soil: { metalness: 0, roughness: 0.92, bumpScale: 1.45 },
  palmBark: { metalness: 0, roughness: 0.86, bumpScale: 1.25 },
  stone: { metalness: 0.02, roughness: 0.82, bumpScale: 1.3 },
  limestone: { metalness: 0.02, roughness: 0.68, bumpScale: 0.6 },
  tile: { metalness: 0.02, roughness: 0.68, bumpScale: 0.6 },
  herringbone: { metalness: 0.02, roughness: 0.72, bumpScale: 0.65 },
  dwarfWall: { metalness: 0.02, roughness: 0.78, bumpScale: 1.15 },
  marble: { metalness: 0.06, roughness: 0.24, bumpScale: 0.25 },
  slate: { metalness: 0.06, roughness: 0.62, bumpScale: 0.65 }
};

const surfaceMats = new Map();

/** Cached MeshStandardMaterial with procedural diffuse + bump + roughness maps. */
export function getSurfaceMaterial(name, repeat = 1, extra = null) {
  const key = `${name}|${repeat}|${extra ? JSON.stringify(extra) : ""}`;
  if (surfaceMats.has(key)) return surfaceMats.get(key);
  const set = getTextureSet(name);
  const props = SURFACE_PROPS[name] || SURFACE_PROPS.stone;
  let map = set.map;
  let bumpMap = set.bumpMap;
  let roughnessMap = set.roughnessMap;
  if (repeat !== 1) {
    map = map.clone();
    bumpMap = bumpMap.clone();
    roughnessMap = roughnessMap.clone();
    for (const t of [map, bumpMap, roughnessMap]) {
      t.repeat.set(repeat, repeat);
      t.needsUpdate = true;
    }
  }
  const mat = new THREE.MeshStandardMaterial({
    map,
    bumpMap,
    roughnessMap,
    bumpScale: props.bumpScale,
    metalness: props.metalness,
    roughness: props.roughness,
    ...(extra || {})
  });
  surfaceMats.set(key, mat);
  return mat;
}

const glassMats = new Map();
export function getGlassMaterial(tintHex = "#e8f6ff", opacity = 0.16) {
  const key = `${tintHex}|${opacity}`;
  if (glassMats.has(key)) return glassMats.get(key);
  const mat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(tintHex),
    metalness: 0.04,
    roughness: 0.06,
    clearcoat: 0.7,
    clearcoatRoughness: 0.08,
    reflectivity: 0.9,
    transparent: true,
    opacity,
    depthWrite: false,
    side: THREE.DoubleSide,
    envMapIntensity: 1.65
  });
  mat.userData.shared = true;
  glassMats.set(key, mat);
  return mat;
}

let condensationTex = null;
/** RGBA condensation + droplet streak texture for glass overlays. */
export function getCondensationTexture() {
  if (condensationTex) return condensationTex;
  const s = 256;
  const c = createCanvas(s, s);
  const x = c.getContext("2d");
  x.fillStyle = "rgba(230,240,245,0.22)";
  x.fillRect(0, 0, s, s);
  const rng = makeRng(4242);
  for (let i = 0; i < 520; i += 1) {
    const px = rng() * s;
    const py = rng() * s;
    const r = 0.6 + rng() * rng() * 4.5;
    x.fillStyle = "rgba(255,255,255,0.55)";
    x.beginPath();
    x.ellipse(px, py, r, r * 1.15, 0, 0, Math.PI * 2);
    x.fill();
    x.fillStyle = "rgba(255,255,255,0.95)";
    x.beginPath();
    x.arc(px - r * 0.3, py - r * 0.35, r * 0.3, 0, Math.PI * 2);
    x.fill();
  }
  // Clear trickle streaks where drops have run down
  x.globalCompositeOperation = "destination-out";
  for (let i = 0; i < 18; i += 1) {
    const px = rng() * s;
    const w = 1.5 + rng() * 2.5;
    x.fillStyle = "rgba(0,0,0,0.7)";
    x.fillRect(px, rng() * s * 0.5, w, s);
  }
  x.globalCompositeOperation = "source-over";
  condensationTex = canvasTexture(c, { srgb: true });
  return condensationTex;
}

let waterCausticTex = null;
let waterRippleBumpTex = null;
/** Seamless tileable 256x256 animated water caustic light network + ripple bump map. */
export function getWaterCausticTexture() {
  if (waterCausticTex) return waterCausticTex;
  const s = 256;
  const c = createCanvas(s, s);
  const bc = createCanvas(s, s);
  const x = c.getContext("2d");
  const bx = bc.getContext("2d");
  const img = x.createImageData(s, s);
  const bImg = bx.createImageData(s, s);
  const n1 = makeValueNoise(9101, 8);
  const n2 = makeValueNoise(9209, 8);
  for (let py = 0; py < s; py += 1) {
    for (let px = 0; px < s; px += 1) {
      const u = (px / s) * 8;
      const v = (py / s) * 8;
      const w1 = n1(u, v);
      const w2 = n2(u * 2 + 1.3, v * 2 + 0.7);
      const ridgeA = Math.pow(1 - Math.min(1, Math.abs(w1 - 0.5) * 3.4), 2.4);
      const ridgeB = Math.pow(1 - Math.min(1, Math.abs(w2 - 0.5) * 3.2), 2.2);
      const caustic = Math.min(1, ridgeA * 0.68 + ridgeB * 0.52);
      const o = (py * s + px) * 4;
      img.data[o] = Math.round(28 + caustic * 185);
      img.data[o + 1] = Math.round(118 + caustic * 130);
      img.data[o + 2] = Math.round(138 + caustic * 115);
      img.data[o + 3] = Math.round(185 + caustic * 68);
      const bh = Math.round((0.5 + (w1 - 0.5) * 0.6 + (w2 - 0.5) * 0.4) * 255);
      bImg.data[o] = bImg.data[o + 1] = bImg.data[o + 2] = bh;
      bImg.data[o + 3] = 255;
    }
  }
  x.putImageData(img, 0, 0);
  bx.putImageData(bImg, 0, 0);
  waterCausticTex = canvasTexture(c, { srgb: true, repeat: 2 });
  waterRippleBumpTex = canvasTexture(bc, { srgb: false, repeat: 3 });
  return waterCausticTex;
}

export function getWaterRippleBumpTexture() {
  if (!waterRippleBumpTex) getWaterCausticTexture();
  return waterRippleBumpTex;
}

/**
 * World/mesh-scale box (triplanar) UV projection so rectangular beds, curbs, dwarf walls,
 * benches, and pedestals never stretch textures along long faces.
 */
export function applyWorldBoxUVs(geometry, metersPerTile = 1.6) {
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
/* Faceted 3D hexagonal crystal clusters & physical gem materials            */
/* ========================================================================= */

function makeSingleHexCrystalGeo(radius = 0.05, shaftH = 0.22, tipH = 0.09) {
  const shaft = new THREE.CylinderGeometry(radius * 0.86, radius, shaftH, 6, 1, false).translate(0, shaftH * 0.5, 0);
  const tip = new THREE.ConeGeometry(radius * 0.86, tipH, 6, 1, false).translate(0, shaftH + tipH * 0.5, 0);
  const parts = [shaft.toNonIndexed(), tip.toNonIndexed()];
  shaft.dispose();
  tip.dispose();
  const merged = mergeGeometries(parts, false);
  parts.forEach((p) => p.dispose());
  // Flat-faceted bevel normals so every hexagonal face catches crisp specular highlights
  merged.computeVertexNormals();
  return merged;
}

/** Multi-faceted hexagonal quartz/amethyst/citrine crystal cluster (non-indexed flat facets). */
export function buildCrystalClusterGeo(seed = 1, count = 4, scale = 1) {
  const rng = makeRng(seed * 97 + 13);
  const parts = [];
  for (let i = 0; i < count; i += 1) {
    const main = i === 0;
    const rad = (main ? 0.068 : 0.036 + rng() * 0.026) * scale;
    const sh = (main ? 0.34 : 0.16 + rng() * 0.18) * scale;
    const tip = (main ? 0.12 : 0.06 + rng() * 0.06) * scale;
    const g = makeSingleHexCrystalGeo(rad, sh, tip);
    const ang = (i / Math.max(1, count - 1)) * Math.PI * 2 + rng() * 0.5;
    const tilt = main ? 0.08 + rng() * 0.08 : 0.26 + rng() * 0.34;
    const off = main ? 0 : (0.04 + rng() * 0.055) * scale;
    g.rotateY(rng() * Math.PI);
    g.rotateX(tilt);
    g.rotateY(ang);
    g.translate(Math.cos(ang) * off, -0.02 * scale, Math.sin(ang) * off);
    parts.push(g);
  }
  const cluster = mergeGeometries(parts, false);
  parts.forEach((p) => p.dispose());
  cluster.computeVertexNormals();
  cluster.userData.shared = true;
  return cluster;
}

const crystalMats = new Map();
const CRYSTAL_PALETTE = {
  aqua: { color: "#69d8eb", emissive: "#1b7a96", attenuation: "#38b6d4" },
  amethyst: { color: "#b185f5", emissive: "#4f2a8c", attenuation: "#8b5cf6" },
  citrine: { color: "#f2c96b", emissive: "#7c5214", attenuation: "#e0a534" },
  quartz: { color: "#d6ebff", emissive: "#3a6e96", attenuation: "#9ec9ef" }
};
export function getCrystalMaterial(kind = "aqua") {
  if (crystalMats.has(kind)) return crystalMats.get(kind);
  const spec = CRYSTAL_PALETTE[kind] || CRYSTAL_PALETTE.aqua;
  const mat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(spec.color),
    emissive: new THREE.Color(spec.emissive),
    emissiveIntensity: 0.92,
    roughness: 0.15,
    metalness: 0.05,
    transmission: 0.55,
    thickness: 0.42,
    ior: 1.45,
    attenuationColor: new THREE.Color(spec.attenuation),
    attenuationDistance: 0.55,
    flatShading: true,
    envMapIntensity: 1.8
  });
  mat.userData.shared = true;
  mat.userData.baseEmissive = 0.92;
  crystalMats.set(kind, mat);
  return mat;
}

/* 512x512 Botanical leaf & petal venation + cellular mottling maps (multiplied by vertex colors) */
let veinTex = null;
let veinBumpTex = null;
let petalTex = null;
let petalBumpTex = null;
function getVeinTexture() {
  if (veinTex) return veinTex;
  const W = 256;
  const H = 512;
  const c = createCanvas(W, H);
  const bc = createCanvas(W, H);
  const x = c.getContext("2d");
  const bx = bc.getContext("2d");

  // Base-to-tip chlorophyll tonal gradient + subtle cellular mottling
  const vg = x.createLinearGradient(0, H, 0, 0);
  vg.addColorStop(0, "#a7ba9f");
  vg.addColorStop(0.32, "#dfecd7");
  vg.addColorStop(0.82, "#fbfef6");
  vg.addColorStop(1, "#eef8df");
  x.fillStyle = vg;
  x.fillRect(0, 0, W, H);
  bx.fillStyle = "#7a7a7a";
  bx.fillRect(0, 0, W, H);

  // Subtle cellular chlorophyll mottling
  const nCell = makeValueNoise(6151, 16);
  const cellImg = x.getImageData(0, 0, W, H);
  const bImg = bx.getImageData(0, 0, W, H);
  for (let py = 0; py < H; py += 1) {
    for (let px = 0; px < W; px += 1) {
      const m = fbm(nCell, (px / W) * 14, (py / H) * 28, 3);
      const delta = (m - 0.5) * 22;
      const o = (py * W + px) * 4;
      cellImg.data[o] = Math.max(0, Math.min(255, cellImg.data[o] + delta * 0.7));
      cellImg.data[o + 1] = Math.max(0, Math.min(255, cellImg.data[o + 1] + delta));
      cellImg.data[o + 2] = Math.max(0, Math.min(255, cellImg.data[o + 2] + delta * 0.5));
      const bh = Math.max(0, Math.min(255, 122 + (m - 0.5) * 34));
      bImg.data[o] = bImg.data[o + 1] = bImg.data[o + 2] = bh;
    }
  }
  x.putImageData(cellImg, 0, 0);
  bx.putImageData(bImg, 0, 0);

  const hg = x.createLinearGradient(0, 0, W, 0);
  hg.addColorStop(0, "rgba(46,72,40,0.24)");
  hg.addColorStop(0.5, "rgba(255,255,255,0)");
  hg.addColorStop(1, "rgba(46,72,40,0.24)");
  x.fillStyle = hg;
  x.fillRect(0, 0, W, H);

  // Tapered midrib + arched primary lateral veins + fine secondary veinlets
  for (const [ctx, midCol, latCol, secCol] of [
    [x, "rgba(246,253,228,0.95)", "rgba(236,249,214,0.75)", "rgba(226,244,204,0.42)"],
    [bx, "#f2f2f2", "#cccccc", "#9e9e9e"]
  ]) {
    ctx.lineCap = "round";
    ctx.strokeStyle = midCol;
    ctx.lineWidth = 6.2;
    ctx.beginPath();
    ctx.moveTo(W / 2, H);
    ctx.lineTo(W / 2, 10);
    ctx.stroke();

    for (let i = 0; i < 14; i += 1) {
      const y = H - 22 - i * 34;
      for (const s of [-1, 1]) {
        const cx1 = W / 2 + s * 56;
        const cy1 = y - 18;
        const ex = W / 2 + s * (W * 0.47);
        const ey = y - 58;
        ctx.strokeStyle = latCol;
        ctx.lineWidth = 2.6 - (i / 14) * 0.9;
        ctx.beginPath();
        ctx.moveTo(W / 2, y);
        ctx.quadraticCurveTo(cx1, cy1, ex, ey);
        ctx.stroke();
        // Secondary branching veinlets
        ctx.strokeStyle = secCol;
        ctx.lineWidth = 1.1;
        for (const t of [0.42, 0.72]) {
          const bx0 = (1 - t) * (1 - t) * (W / 2) + 2 * (1 - t) * t * cx1 + t * t * ex;
          const by0 = (1 - t) * (1 - t) * y + 2 * (1 - t) * t * cy1 + t * t * ey;
          ctx.beginPath();
          ctx.moveTo(bx0, by0);
          ctx.quadraticCurveTo(bx0 + s * 14, by0 - 14, bx0 + s * 24, by0 - 26);
          ctx.stroke();
        }
      }
    }
  }
  veinTex = canvasTexture(c);
  veinTex.wrapS = veinTex.wrapT = THREE.ClampToEdgeWrapping;
  veinBumpTex = canvasTexture(bc, { srgb: false });
  veinBumpTex.wrapS = veinBumpTex.wrapT = THREE.ClampToEdgeWrapping;
  return veinTex;
}
function getPetalTexture() {
  if (petalTex) return petalTex;
  const S = 512;
  const c = createCanvas(S, S);
  const bc = createCanvas(S, S);
  const x = c.getContext("2d");
  const bx = bc.getContext("2d");
  const bg = x.createLinearGradient(0, S, 0, 0);
  bg.addColorStop(0, "#cfc9c0");
  bg.addColorStop(0.24, "#f0eee9");
  bg.addColorStop(0.75, "#fcfbfa");
  bg.addColorStop(1, "#ffffff");
  x.fillStyle = bg;
  x.fillRect(0, 0, S, S);
  bx.fillStyle = "#808080";
  bx.fillRect(0, 0, S, S);

  // Delicate velvety radial petal venation & silk striations
  for (let i = 0; i < 34; i += 1) {
    const t = (i / 33) * 2 - 1;
    const xx = S / 2 + t * (S * 0.44);
    const tipX = S / 2 + t * (S * 0.5);
    x.strokeStyle = i % 3 === 0 ? "rgba(0,0,0,0.085)" : "rgba(0,0,0,0.045)";
    x.lineWidth = i % 3 === 0 ? 2.2 : 1.2;
    x.beginPath();
    x.moveTo(S / 2, S);
    x.quadraticCurveTo(xx, S * 0.54, tipX, 0);
    x.stroke();

    bx.strokeStyle = i % 3 === 0 ? "#a6a6a6" : "#929292";
    bx.lineWidth = i % 3 === 0 ? 2.6 : 1.4;
    bx.beginPath();
    bx.moveTo(S / 2, S);
    bx.quadraticCurveTo(xx, S * 0.54, tipX, 0);
    bx.stroke();
  }
  petalTex = canvasTexture(c);
  petalTex.wrapS = petalTex.wrapT = THREE.ClampToEdgeWrapping;
  petalBumpTex = canvasTexture(bc, { srgb: false });
  petalBumpTex.wrapS = petalBumpTex.wrapT = THREE.ClampToEdgeWrapping;
  return petalTex;
}

/* ========================================================================= */
/* Shared plant materials (subsurface-like botanical sheen + selective glow) */
/* ========================================================================= */

const MAT = {};
function plantMaterials() {
  if (MAT.leaf) return MAT;
  const vt = getVeinTexture();
  const pt = getPetalTexture();
  MAT.leaf = new THREE.MeshPhysicalMaterial({
    vertexColors: true,
    map: vt,
    bumpMap: veinBumpTex,
    bumpScale: 0.18,
    roughness: 0.42,
    metalness: 0.01,
    sheen: 0.36,
    sheenRoughness: 0.62,
    sheenColor: new THREE.Color("#b6e89c"),
    clearcoat: 0.08,
    clearcoatRoughness: 0.42,
    envMapIntensity: 0.9,
    side: THREE.DoubleSide
  });
  MAT.petal = new THREE.MeshPhysicalMaterial({
    vertexColors: true,
    map: pt,
    bumpMap: petalBumpTex,
    bumpScale: 0.11,
    roughness: 0.38,
    metalness: 0.01,
    sheen: 0.48,
    sheenRoughness: 0.5,
    sheenColor: new THREE.Color("#ffffff"),
    clearcoat: 0.06,
    clearcoatRoughness: 0.35,
    envMapIntensity: 0.98,
    side: THREE.DoubleSide
  });
  MAT.stamen = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.3,
    emissive: new THREE.Color("#ffd363"),
    emissiveIntensity: 1.25
  });
  for (const m of Object.values(MAT)) m.userData.shared = true;
  return MAT;
}
const glowMats = new Map();
function glowMaterial(hex) {
  if (glowMats.has(hex)) return glowMats.get(hex);
  const m = new THREE.MeshPhysicalMaterial({
    vertexColors: true,
    map: getPetalTexture(),
    bumpMap: petalBumpTex,
    bumpScale: 0.09,
    roughness: 0.38,
    sheen: 0.4,
    sheenRoughness: 0.55,
    emissive: new THREE.Color(hex),
    emissiveIntensity: 1.48,
    side: THREE.DoubleSide
  });
  m.userData.shared = true;
  m.userData.baseEmissive = 1.48;
  glowMats.set(hex, m);
  return m;
}

/** O(1) per-frame sinusoidal emissive breathing for Wing 4 bioluminescent blooms & crystal veins. */
export function pulseGlowMaterials(t) {
  let idx = 0;
  for (const m of glowMats.values()) {
    m.emissiveIntensity = (m.userData.baseEmissive || 1.48) * (0.88 + 0.22 * Math.sin(t * 1.85 + idx * 0.9));
    idx += 1;
  }
  for (const m of crystalMats.values()) {
    m.emissiveIntensity = (m.userData.baseEmissive || 0.92) * (0.86 + 0.24 * Math.sin(t * 1.35 + idx * 1.1));
    idx += 1;
  }
}

/* ========================================================================= */
/* Prototype geometries                                                      */
/* ========================================================================= */

function finalize(geo) {
  let g = geo.index ? geo.toNonIndexed() : geo;
  if (g !== geo) geo.dispose();
  for (const name of Object.keys(g.attributes)) {
    if (name !== "position" && name !== "normal" && name !== "uv") g.deleteAttribute(name);
  }
  if (!g.attributes.normal) g.computeVertexNormals();
  if (!g.attributes.uv) {
    g.setAttribute("uv", new THREE.Float32BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2));
  }
  g.setAttribute("color", new THREE.Float32BufferAttribute(new Float32Array(g.attributes.position.count * 3).fill(1), 3));
  return g;
}

/** Parametric blade (petal / leaf). Base at origin, grows +Y, inner face curls toward -Z. */
function makeBlade({ width = 0.45, cup = 0.15, curl = 0.1, fold = 0, profile = "round", segU = 6, segV = 8 }) {
  const pos = [];
  const uvs = [];
  const idx = [];
  const wfn = {
    round: (v) => Math.pow(Math.sin(Math.PI * Math.pow(v, 0.62)), 0.7),
    point: (v) => Math.sin(Math.PI * v) * (1 - 0.25 * v),
    ray: (v) => Math.pow(Math.sin(Math.PI * Math.pow(v, 0.45)), 0.6),
    leaf: (v) => Math.sin(Math.PI * Math.pow(v, 0.8)),
    heart: (v) => Math.sin(Math.PI * Math.pow(v, 1.3)) * 1.1
  }[profile];
  for (let j = 0; j <= segV; j += 1) {
    const v = j / segV;
    const w = wfn(v) * width;
    for (let i = 0; i <= segU; i += 1) {
      const u = i / segU;
      const du = (u - 0.5) * 2;
      const x = (u - 0.5) * w;
      const z = -cup * du * du * w + curl * v * v - fold * Math.abs(du) * w;
      pos.push(x, v, z);
      uvs.push(u, v);
    }
  }
  for (let j = 0; j < segV; j += 1) {
    for (let i = 0; i < segU; i += 1) {
      const a = j * (segU + 1) + i;
      const b = a + 1;
      const c = a + segU + 1;
      const d = c + 1;
      idx.push(a, c, b, b, c, d);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return finalize(g);
}

const PROTO = {};
function protos() {
  if (PROTO.leaf) return PROTO;
  PROTO.petalRound = makeBlade({ width: 0.62, cup: 0.22, curl: 0.1, profile: "round" });
  PROTO.petalPoint = makeBlade({ width: 0.42, cup: 0.16, curl: 0.14, fold: 0.05, profile: "point" });
  PROTO.petalRay = makeBlade({ width: 0.17, cup: 0.06, curl: 0.08, profile: "ray", segU: 2 });
  PROTO.petalBell = makeBlade({ width: 0.72, cup: 0.34, curl: 0.22, profile: "round" });
  // Explicit V-folded central midrib crease & graceful lateral arch on leaves
  PROTO.leaf = makeBlade({ width: 0.5, cup: 0.06, curl: 0.24, fold: 0.19, profile: "leaf" });
  PROTO.heart = makeBlade({ width: 0.64, cup: 0.08, curl: 0.18, fold: 0.15, profile: "heart" });
  PROTO.blade = makeBlade({ width: 0.13, cup: 0.03, curl: 0.36, fold: 0.12, profile: "point", segU: 4, segV: 6 });
  PROTO.sphere = finalize(new THREE.SphereGeometry(1, 10, 8));
  PROTO.pod = finalize(new THREE.SphereGeometry(0.5, 8, 6).translate(0, 0.5, 0));
  PROTO.cyl = finalize(new THREE.CylinderGeometry(1, 1, 1, 7, 1).translate(0, 0.5, 0));
  PROTO.cap = finalize(new THREE.SphereGeometry(1, 12, 5, 0, Math.PI * 2, 0, Math.PI / 2));
  PROTO.disc = finalize(new THREE.CircleGeometry(1, 14).rotateX(-Math.PI / 2));
  PROTO.ico = finalize(new THREE.IcosahedronGeometry(1, 1));
  const pts = [
    [0.0, 0], [0.35, 0.02], [0.55, 0.15], [0.62, 0.4], [0.5, 0.7], [0.42, 0.85], [0.55, 0.97], [0.62, 1.0]
  ].map(([x, y]) => new THREE.Vector2(x, y));
  PROTO.pitcher = finalize(new THREE.LatheGeometry(pts, 10));
  return PROTO;
}

/* ========================================================================= */
/* Assembly helpers                                                          */
/* ========================================================================= */

const V3 = THREE.Vector3;
const _ca = new THREE.Color();
const _cb = new THREE.Color();
const _dummy = new THREE.Object3D();

function TRS(px, py, pz, rx = 0, ry = 0, rz = 0, sx = 1, sy = sx, sz = sx) {
  return new THREE.Matrix4().compose(
    new V3(px, py, pz),
    new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz, "YXZ")),
    new V3(sx, sy, sz)
  );
}

function paint(g, a, b) {
  const col = g.attributes.color;
  const uv = g.attributes.uv;
  _ca.copy(a);
  _cb.copy(b || a);
  for (let i = 0; i < col.count; i += 1) {
    const t = Math.max(0, Math.min(1, uv.getY(i)));
    col.setXYZ(i, _ca.r + (_cb.r - _ca.r) * t, _ca.g + (_cb.g - _ca.g) * t, _ca.b + (_cb.b - _ca.b) * t);
  }
}

function add(bucket, proto, M, a, b) {
  const g = proto.clone();
  paint(g, a, b);
  g.applyMatrix4(M);
  bucket.push(g);
}

function ring(bucket, M, proto, n, open, len, wScale, a, b, twist = 0, rng = null, jitter = 0) {
  for (let i = 0; i < n; i += 1) {
    const ang = twist + (i * Math.PI * 2) / n;
    const o = open + (rng ? (rng() - 0.5) * jitter : 0);
    add(bucket, proto, M.clone().multiply(TRS(0, 0, 0, o, ang, 0, len * wScale, len, len)), a, b);
  }
}

function tube(bucket, points, radius, a, b, seg = 10) {
  const curve = new THREE.CatmullRomCurve3(points);
  const g = finalize(new THREE.TubeGeometry(curve, seg, radius, 5, false));
  // Tube uv.x runs along the length; remap to uv.y for gradient painting
  const uv = g.attributes.uv;
  for (let i = 0; i < uv.count; i += 1) uv.setXY(i, uv.getY(i), uv.getX(i));
  paint(g, a, b);
  bucket.push(g);
  return curve;
}

function placeAlong(bucket, proto, p, dir, sx, sy, sz, a, b, roll = 0) {
  _dummy.position.copy(p);
  _dummy.up.set(0, 1, 0);
  const t = p.clone().add(dir.lengthSq() < 1e-6 ? new V3(0.001, 0, 1) : dir);
  if (Math.abs(dir.clone().normalize().y) > 0.999) t.x += 0.001;
  _dummy.lookAt(t);
  _dummy.rotateX(Math.PI / 2);
  if (roll) _dummy.rotateY(roll);
  _dummy.scale.set(sx, sy, sz);
  _dummy.updateMatrix();
  add(bucket, proto, _dummy.matrix.clone(), a, b);
}

function mixColor(a, b, t) {
  return a.clone().lerp(b, t);
}

function wiltColor(c) {
  const hsl = {};
  c.getHSL(hsl);
  const out = new THREE.Color().setHSL(hsl.h * 0.8 + 0.08 * 0.2, hsl.s * 0.35, hsl.l * 0.82);
  return out.lerp(new THREE.Color("#8a7a52"), 0.18);
}

/* ========================================================================= */
/* Flowers by shape                                                          */
/* ========================================================================= */

function bud(ctx, bk, M, size) {
  const P = protos();
  ring(bk.petal, M, P.petalPoint, 5, 0.12, size * 0.75, 1, ctx.c.leaf, mixColor(ctx.c.leaf, ctx.c.pri, 0.75), 0.3);
  add(bk.leaf, P.sphere, M.clone().multiply(TRS(0, 0.0, 0, 0, 0, 0, size * 0.18)), ctx.c.leaf, ctx.c.leaf);
}

function stamens(ctx, bk, M, n, r, h, col) {
  const P = protos();
  const filCol = mixColor(ctx.c.leaf, col, 0.45);
  // Central pistil + stigma
  add(bk.leaf, P.cyl, M.clone().multiply(TRS(0, 0, 0, 0, 0, 0, 0.0045, h * 1.12, 0.0045)), ctx.c.leaf, filCol);
  add(bk.stamen, P.sphere, M.clone().multiply(TRS(0, h * 1.14, 0, 0, 0, 0, 0.014, 0.01, 0.014)), col, col);
  // Slender angled filament stems + glowing pollen anthers
  for (let i = 0; i < n; i += 1) {
    const a = (i / n) * Math.PI * 2;
    const x = Math.cos(a) * r;
    const z = Math.sin(a) * r;
    const tilt = Math.atan2(r, Math.max(0.02, h));
    const flen = Math.hypot(r, h);
    add(bk.leaf, P.cyl, M.clone().multiply(TRS(0, 0, 0, tilt, Math.atan2(x, z), 0, 0.0032, flen, 0.0032)), filCol, col);
    add(bk.stamen, P.sphere, M.clone().multiply(TRS(x, h, z, 0, a, 0, 0.013, 0.009, 0.009)), col, col);
  }
}

/** Generic flower head; M is the head frame (+Y = facing). */
function flower(ctx, bk, M, size, kind = ctx.sp.shape) {
  if (ctx.bud) {
    bud(ctx, bk, M, size);
    return;
  }
  const P = protos();
  const { pri, sec, stamen, leaf, leafDark } = ctx.c;
  const rng = ctx.rng;
  const n = Math.max(4, ctx.sp.petalCount || 6);
  // Green calyx sepals cradling the underside of open blooms
  if (kind !== "mushroom" && kind !== "pitcher") {
    ring(bk.leaf, M.clone().multiply(TRS(0, -size * 0.03, 0)), P.petalPoint, 5, 1.54, size * 0.46, 0.72, leafDark || leaf, leaf, 0.31);
  }
  switch (kind) {
    case "daisy": {
      ring(bk.petal, M, P.petalRay, n, 1.38, size, 1, mixColor(pri, sec, 0.25), pri, 0, rng, 0.15);
      ring(bk.petal, M, P.petalRay, Math.round(n * 0.7), 1.18, size * 0.85, 1, mixColor(pri, sec, 0.3), pri, 0.2, rng, 0.15);
      add(bk.petal, P.sphere, M.clone().multiply(TRS(0, 0.01, 0, 0, 0, 0, size * 0.32, size * 0.16, size * 0.32)), sec, mixColor(sec, stamen, 0.3));
      stamens(ctx, bk, M, 12, size * 0.26, size * 0.06, stamen);
      break;
    }
    case "cup": {
      ring(bk.petal, M, P.petalRound, Math.min(n, 7), 0.55, size, 1, mixColor(sec, pri, 0.4), pri, 0, rng, 0.12);
      ring(bk.petal, M, P.petalRound, 3, 0.3, size * 0.85, 1, mixColor(sec, pri, 0.5), pri, 0.5);
      for (let i = 0; i < 6; i += 1) {
        const a = (i / 6) * Math.PI * 2;
        add(bk.leaf, P.cyl, M.clone().multiply(TRS(Math.cos(a) * size * 0.06, 0, Math.sin(a) * size * 0.06, 0, 0, 0, 0.004, size * 0.45, 0.004)), sec, stamen);
        add(bk.stamen, P.sphere, M.clone().multiply(TRS(Math.cos(a) * size * 0.06, size * 0.45, Math.sin(a) * size * 0.06, 0, 0, 0, 0.014)), stamen, stamen);
      }
      break;
    }
    case "bell": {
      ring(bk.petal, M, P.petalBell, 5, 0.32, size, 1, mixColor(pri, sec, 0.35), pri, 0, rng, 0.08);
      add(bk.stamen, P.sphere, M.clone().multiply(TRS(0, size * 0.55, 0, 0, 0, 0, 0.012)), stamen, stamen);
      break;
    }
    case "star": {
      ring(bk.petal, M, P.petalPoint, Math.max(5, n), 1.42, size, 0.9, mixColor(pri, sec, 0.2), pri, 0, rng, 0.08);
      ring(bk.petal, M, P.petalRay, 22, 1.05, size * 0.5, 0.6, sec, mixColor(sec, pri, 0.4), 0.1);
      add(bk.petal, P.sphere, M.clone().multiply(TRS(0, 0.0, 0, 0, 0, 0, size * 0.14)), sec, sec);
      stamens(ctx, bk, M, 5, size * 0.07, size * 0.18, stamen);
      break;
    }
    case "lotus": {
      ring(bk.petal, M, P.petalPoint, Math.max(8, Math.round(n * 0.6)), 0.85, size, 1, mixColor(pri, sec, 0.15), pri, 0, rng, 0.1);
      ring(bk.petal, M, P.petalPoint, Math.max(6, Math.round(n * 0.45)), 0.45, size * 0.85, 1, mixColor(pri, sec, 0.25), pri, 0.3, rng, 0.1);
      add(bk.petal, P.cyl, M.clone().multiply(TRS(0, 0, 0, 0, 0, 0, size * 0.16, size * 0.18, size * 0.16)), sec, mixColor(sec, stamen, 0.5));
      stamens(ctx, bk, M, 10, size * 0.18, size * 0.12, stamen);
      break;
    }
    case "orchid": {
      // 3 sepals + 2 broad petals + cupped lip, facing +Y
      for (const a of [0, 2.094, 4.188]) add(bk.petal, P.petalPoint, M.clone().multiply(TRS(0, 0, 0, 1.3, a, 0, size * 0.75, size, size)), mixColor(pri, sec, 0.15), pri);
      for (const a of [1.05, 5.23]) add(bk.petal, P.petalRound, M.clone().multiply(TRS(0, 0, 0, 1.2, a, 0, size * 1.05, size * 0.95, size)), pri, mixColor(pri, sec, 0.2));
      add(bk.petal, P.petalBell, M.clone().multiply(TRS(0, 0, 0, 1.0, Math.PI, 0, size * 0.7, size * 0.7, size * 0.9)), sec, mixColor(sec, pri, 0.3));
      add(bk.stamen, P.sphere, M.clone().multiply(TRS(0, size * 0.12, 0, 0, 0, 0, size * 0.08)), stamen, stamen);
      break;
    }
    case "pom": {
      const rows = [
        [11, 1.4, 1],
        [10, 1.1, 0.94],
        [9, 0.8, 0.86],
        [7, 0.52, 0.74],
        [5, 0.25, 0.6]
      ];
      rows.forEach(([cnt, open, k], r) => {
        ring(bk.petal, M, P.petalRound, cnt, open, size * k * 0.75, 0.9, mixColor(sec, pri, 0.3 + r * 0.12), mixColor(pri, sec, r * 0.08), r * 0.37, rng, 0.12);
      });
      break;
    }
    case "trumpet": {
      ring(bk.petal, M, P.petalRound, 5, 0.75, size, 1, mixColor(sec, pri, 0.3), pri, 0);
      add(bk.petal, P.cyl, M.clone().multiply(TRS(0, -size * 0.3, 0, 0, 0, 0, size * 0.06, size * 0.35, size * 0.06)), sec, pri);
      break;
    }
    case "floret": {
      ring(bk.petal, M, P.petalRound, 4, 0.95, size, 1, mixColor(pri, sec, 0.3), pri, rng() * 2);
      break;
    }
    default: {
      ring(bk.petal, M, P.petalRound, Math.min(n, 6), 0.9, size, 1, mixColor(pri, sec, 0.3), pri, 0);
      add(bk.stamen, P.sphere, M.clone().multiply(TRS(0, 0.0, 0, 0, 0, 0, size * 0.12)), stamen, stamen);
    }
  }
}

/* ========================================================================= */
/* Whole-plant builders                                                      */
/* ========================================================================= */

function baseLeaves(ctx, count, len, tilt, y = 0.02, proto = null) {
  const P = protos();
  const pr = proto || P.leaf;
  for (let i = 0; i < count; i += 1) {
    const a = (i / count) * Math.PI * 2 + ctx.rng() * 0.6;
    const l = len * (0.8 + ctx.rng() * 0.35);
    add(ctx.base.leaf, pr, TRS(0, y + i * 0.01, 0, tilt + (ctx.rng() - 0.5) * 0.25, a, 0, l * 0.9, l, l), ctx.c.leafDark, ctx.c.leaf);
  }
}

function mainStem(ctx, H, lean = 0.05, radius = 0.014) {
  const r = ctx.rng;
  const pts = [
    new V3(0, 0, 0),
    new V3(lean * 0.4 * (r() - 0.5), H * 0.35, lean * 0.4 * (r() - 0.5)),
    new V3(lean * (r() - 0.5), H * 0.7, lean * (r() - 0.5)),
    new V3(0, H, 0)
  ];
  tube(ctx.base.leaf, pts, radius, ctx.c.leafDark, ctx.c.leaf, 10);
  // Two stem leaves
  const P = protos();
  for (let i = 0; i < 2; i += 1) {
    const p = pts[1].clone().lerp(pts[2], 0.3 + i * 0.4);
    add(ctx.base.leaf, P.leaf, TRS(p.x, p.y, p.z, 1.0, i * Math.PI + r() * 0.6, 0, H * 0.22, H * 0.28, H * 0.28), ctx.c.leafDark, ctx.c.leaf);
  }
  return pts;
}

const SHAPE_BUILDERS = {
  daisy(ctx, s) {
    const H = 0.78 * s;
    baseLeaves(ctx, 4, 0.22 * s, 1.15);
    mainStem(ctx, H, 0.06);
    flower(ctx, ctx.head, new THREE.Matrix4(), 0.17 * s);
    return H;
  },
  cup(ctx, s) {
    const H = 0.62 * s;
    baseLeaves(ctx, 4, 0.24 * s, 1.0, 0.02, protos().blade);
    mainStem(ctx, H, 0.05);
    flower(ctx, ctx.head, new THREE.Matrix4(), 0.15 * s);
    return H;
  },
  bell(ctx, s) {
    const H = 0.72 * s;
    baseLeaves(ctx, 5, 0.2 * s, 1.1);
    const curve = tube(ctx.base.leaf, [new V3(0, 0, 0), new V3(0.02, H * 0.5, 0), new V3(0.08 * s, H * 0.92, 0), new V3(0.2 * s, H * 0.86, 0.02)], 0.012, ctx.c.leafDark, ctx.c.leaf);
    for (let i = 0; i < 3; i += 1) {
      const p = curve.getPoint(0.55 + i * 0.2);
      const M = TRS(p.x, p.y - 0.02, p.z, Math.PI, i * 1.7, 0.15);
      flower(ctx, ctx.base, M, (0.1 - i * 0.012) * s, "bell");
    }
    return H;
  },
  spike(ctx, s) {
    const H = 0.92 * s;
    baseLeaves(ctx, 6, 0.24 * s, 0.8, 0.02, protos().blade);
    mainStem(ctx, H, 0.03, 0.012);
    const N = Math.max(10, ctx.sp.petalCount || 12);
    for (let k = 0; k < N; k += 1) {
      const t = k / N;
      const y = H * (0.45 + 0.55 * t);
      const a = k * 2.4;
      const r = 0.03 * s * (1 - t * 0.5);
      const M = TRS(Math.cos(a) * r, y, Math.sin(a) * r, 1.1, -a + Math.PI / 2, 0);
      flower(ctx, ctx.base, M, 0.05 * s * (1 - t * 0.45), "floret");
    }
    add(ctx.base.petal, protos().pod, TRS(0, H, 0, 0, 0, 0, 0.025 * s, 0.07 * s, 0.025 * s), ctx.c.leaf, ctx.c.pri);
    return H;
  },
  rosette(ctx, s) {
    const P = protos();
    const { pri, sec } = ctx.c;
    const layers = [
      [7, 1.25, 0.26],
      [6, 0.9, 0.22],
      [5, 0.55, 0.16]
    ];
    layers.forEach(([n, tilt, len], li) => {
      for (let i = 0; i < n; i += 1) {
        const a = (i / n) * Math.PI * 2 + li * 0.45;
        const l = len * s;
        add(ctx.base.leaf, P.heart, TRS(0, 0.01 + li * 0.015, 0, tilt, a, 0, l * 0.85, l, l), pri, mixColor(pri, sec, 0.55));
      }
    });
    if (!ctx.bud) {
      const H = 0.28 * s;
      tube(ctx.base.leaf, [new V3(0, 0, 0), new V3(0.01, H * 0.6, 0), new V3(0, H, 0)], 0.008, ctx.c.leaf, ctx.c.leaf, 6);
      for (let k = 0; k < 6; k += 1) {
        add(ctx.base.petal, P.sphere, TRS(Math.cos(k) * 0.015, H * (0.75 + k * 0.05), Math.sin(k) * 0.015, 0, 0, 0, 0.014 * s), sec, sec);
      }
    }
    return 0.2 * s;
  },
  fern(ctx, s) {
    const P = protos();
    const fronds = 7;
    for (let f = 0; f < fronds; f += 1) {
      const a = (f / fronds) * Math.PI * 2 + ctx.rng() * 0.4;
      const L = (0.45 + ctx.rng() * 0.15) * s;
      const dir = new V3(Math.cos(a), 0, Math.sin(a));
      const pts = [
        new V3(0, 0, 0),
        dir.clone().multiplyScalar(L * 0.15).setY(L * 0.45),
        dir.clone().multiplyScalar(L * 0.5).setY(L * 0.7),
        dir.clone().multiplyScalar(L * 0.85).setY(L * 0.55),
        dir.clone().multiplyScalar(L * 1.05).setY(L * 0.3)
      ];
      const curve = tube(ctx.base.leaf, pts, 0.006, ctx.c.leafDark, ctx.c.pri, 8);
      const leaflets = ctx.bud ? 5 : 9;
      for (let k = 1; k <= leaflets; k += 1) {
        const t = 0.15 + (k / leaflets) * 0.82;
        const p = curve.getPoint(t);
        const tan = curve.getTangent(t);
        const side = new V3().crossVectors(tan, new V3(0, 1, 0)).normalize();
        const sz = (0.11 * (1 - t * 0.55)) * s;
        for (const sgn of [1, -1]) {
          const d = side.clone().multiplyScalar(sgn).add(new V3(0, -0.25, 0)).add(tan.clone().multiplyScalar(0.35));
          placeAlong(ctx.base.leaf, P.leaf, p, d, sz * 0.55, sz, sz, ctx.c.pri, mixColor(ctx.c.pri, ctx.c.sec, 0.25));
        }
      }
    }
    return 0.35 * s;
  },
  vine(ctx, s) {
    const P = protos();
    const H = 0.85 * s;
    add(ctx.base.leaf, P.cyl, TRS(0, 0, 0, 0, 0, 0, 0.008, H * 1.05, 0.008), new THREE.Color("#7a5232"), new THREE.Color("#a0744a"));
    const pts = [];
    const turns = 2.6;
    for (let i = 0; i <= 14; i += 1) {
      const t = i / 14;
      const a = t * turns * Math.PI * 2;
      pts.push(new V3(Math.cos(a) * 0.05 * s, t * H, Math.sin(a) * 0.05 * s));
    }
    const curve = tube(ctx.base.leaf, pts, 0.007, ctx.c.leafDark, ctx.c.leaf, 28);
    for (let k = 1; k < 10; k += 1) {
      const t = k / 10;
      const p = curve.getPoint(t);
      const out = new V3(p.x, 0, p.z).normalize().add(new V3(0, 0.3, 0));
      placeAlong(ctx.base.leaf, P.heart, p, out, 0.08 * s, 0.1 * s, 0.1 * s, ctx.c.leafDark, ctx.c.leaf);
    }
    for (let k = 0; k < 3; k += 1) {
      const t = 0.45 + k * 0.22;
      const p = curve.getPoint(t);
      const out = new V3(p.x, 0, p.z).normalize();
      const yaw = Math.atan2(out.x, out.z);
      flower(ctx, ctx.base, TRS(p.x + out.x * 0.03, p.y, p.z + out.z * 0.03, Math.PI / 2 - 0.3, yaw, 0), 0.075 * s, "trumpet");
    }
    return H;
  },
  succulent(ctx, s) {
    const P = protos();
    const { pri, sec } = ctx.c;
    [
      [9, 1.15, 0.2],
      [7, 0.8, 0.15],
      [5, 0.45, 0.1],
      [3, 0.15, 0.06]
    ].forEach(([n, tilt, len], li) => {
      for (let i = 0; i < n; i += 1) {
        const a = (i / n) * Math.PI * 2 + li * 0.5;
        const l = len * s;
        add(ctx.base.leaf, P.pod, TRS(0, 0.01 + li * 0.012, 0, tilt, a, 0, l * 0.42, l, l * 0.24), pri, mixColor(pri, sec, 0.7));
      }
    });
    if (!ctx.bud) {
      const H = 0.3 * s;
      tube(ctx.base.leaf, [new V3(0, 0.03, 0), new V3(0.03, H * 0.6, 0), new V3(0.05, H, 0)], 0.006, ctx.c.leaf, ctx.c.leaf, 6);
      flower(ctx, ctx.base, TRS(0.05, H, 0), 0.05 * s, "star");
    }
    return 0.15 * s;
  },
  moss(ctx, s) {
    const P = protos();
    const { pri, sec } = ctx.c;
    add(ctx.base.leaf, P.ico, TRS(0, 0.04 * s, 0, 0, 0, 0, 0.24 * s, 0.13 * s, 0.24 * s), mixColor(pri, ctx.c.leafDark, 0.3), pri);
    add(ctx.base.leaf, P.ico, TRS(0.1 * s, 0.03 * s, 0.06 * s, 0, 1, 0, 0.12 * s, 0.08 * s, 0.12 * s), pri, mixColor(pri, sec, 0.3));
    add(ctx.base.leaf, P.ico, TRS(-0.09 * s, 0.03 * s, -0.07 * s, 0, 2, 0, 0.13 * s, 0.07 * s, 0.13 * s), pri, mixColor(pri, sec, 0.2));
    const n = ctx.bud ? 4 : 10;
    for (let i = 0; i < n; i += 1) {
      const a = i * 2.39;
      const r = 0.12 * s * Math.sqrt((i + 1) / n);
      const h = (0.1 + ctx.rng() * 0.08) * s;
      const y0 = 0.1 * s;
      add(ctx.base.leaf, P.cyl, TRS(Math.cos(a) * r, y0, Math.sin(a) * r, 0, 0, (ctx.rng() - 0.5) * 0.3, 0.003, h, 0.003), pri, sec);
      add(ctx.base.petal, P.pod, TRS(Math.cos(a) * r, y0 + h, Math.sin(a) * r, 0, 0, 0, 0.014 * s, 0.03 * s, 0.014 * s), sec, sec);
    }
    return 0.15 * s;
  },
  bamboo(ctx, s) {
    const P = protos();
    const { pri, sec } = ctx.c;
    [
      [0, 0, 1.1],
      [0.06, 0.04, 0.9],
      [-0.05, 0.05, 0.75]
    ].forEach(([x, z, k]) => {
      const H = 0.95 * s * k;
      const segs = 5;
      for (let i = 0; i < segs; i += 1) {
        const y = (i / segs) * H;
        add(ctx.base.leaf, P.cyl, TRS(x, y, z, 0, 0, 0, 0.022, H / segs - 0.004, 0.022), mixColor(pri, sec, 0.3), pri);
        add(ctx.base.leaf, P.sphere, TRS(x, y + H / segs, z, 0, 0, 0, 0.027, 0.008, 0.027), sec, sec);
      }
      for (let j = 0; j < 4; j += 1) {
        const y = H * (0.6 + j * 0.12);
        add(ctx.base.leaf, P.blade, TRS(x, y, z, 1.0 + ctx.rng() * 0.3, j * 1.9 + ctx.rng(), 0, 0.12 * s, 0.22 * s, 0.22 * s), ctx.c.leafDark, ctx.c.leaf);
      }
    });
    return 0.9 * s;
  },
  fruit(ctx, s) {
    const P = protos();
    const H = 0.6 * s;
    baseLeaves(ctx, 3, 0.18 * s, 1.0);
    const pts = mainStem(ctx, H, 0.08);
    for (let b = 0; b < 3; b += 1) {
      const a = b * 2.1;
      const p0 = pts[1].clone().lerp(pts[2], b * 0.4);
      const p1 = p0.clone().add(new V3(Math.cos(a) * 0.16 * s, 0.1 * s, Math.sin(a) * 0.16 * s));
      tube(ctx.base.leaf, [p0, p0.clone().lerp(p1, 0.5).add(new V3(0, 0.03, 0)), p1], 0.007, ctx.c.leafDark, ctx.c.leaf, 5);
      add(ctx.base.leaf, P.leaf, TRS(p1.x, p1.y, p1.z, 0.9, a, 0, 0.1 * s, 0.14 * s, 0.14 * s), ctx.c.leafDark, ctx.c.leaf);
      if (ctx.bud) {
        flower(ctx, ctx.base, TRS(p1.x, p1.y, p1.z), 0.04 * s, "floret");
      } else {
        const fr = 0.045 * s;
        add(ctx.base.petal, P.sphere, TRS(p1.x, p1.y - fr * 1.1, p1.z, 0, 0, 0, fr, fr * 0.95, fr), mixColor(ctx.c.pri, new THREE.Color("#000"), 0.25), ctx.c.pri);
        ring(ctx.base.leaf, TRS(p1.x, p1.y - fr * 0.15, p1.z, Math.PI), P.petalPoint, 5, 1.2, fr * 0.8, 0.8, ctx.c.leafDark, ctx.c.leaf);
      }
    }
    if (!ctx.bud) flower(ctx, ctx.head, new THREE.Matrix4(), 0.06 * s, "floret");
    return H;
  },
  orchid(ctx, s) {
    const P = protos();
    for (let i = 0; i < 3; i += 1) {
      add(ctx.base.leaf, P.leaf, TRS(0, 0.02, 0, 1.25, i * 2.2, 0, 0.16 * s, 0.26 * s, 0.26 * s), ctx.c.leafDark, ctx.c.leaf);
    }
    const H = 0.68 * s;
    const curve = tube(ctx.base.leaf, [new V3(0, 0, 0), new V3(0.02, H * 0.6, 0), new V3(0.1 * s, H, 0), new V3(0.24 * s, H * 0.95, 0.02)], 0.009, ctx.c.leafDark, ctx.c.leaf);
    for (let i = 0; i < 3; i += 1) {
      const p = curve.getPoint(0.5 + i * 0.22);
      flower(ctx, ctx.base, TRS(p.x + 0.01, p.y - 0.03, p.z + 0.03, Math.PI / 2 - 0.2, 0.3 * i, 0), (0.09 - i * 0.008) * s, "orchid");
    }
    return H;
  },
  lotus(ctx, s) {
    const P = protos();
    for (let i = 0; i < 3; i += 1) {
      const a = i * 2.1 + 0.4;
      add(ctx.base.leaf, P.disc, TRS(Math.cos(a) * 0.14 * s, 0.015 + i * 0.004, Math.sin(a) * 0.14 * s, 0, a, 0, 0.13 * s, 1, 0.13 * s), ctx.c.leafDark, ctx.c.leaf);
    }
    const H = 0.42 * s;
    mainStem(ctx, H, 0.03, 0.012);
    flower(ctx, ctx.head, new THREE.Matrix4(), 0.17 * s, "lotus");
    return H;
  },
  mushroom(ctx, s) {
    const P = protos();
    const { pri, sec } = ctx.c;
    const count = ctx.bud ? 3 : 5;
    for (let i = 0; i < count; i += 1) {
      const a = i * 2.4;
      const r = i === 0 ? 0 : 0.07 * s + ctx.rng() * 0.04 * s;
      const h = (i === 0 ? 0.32 : 0.12 + ctx.rng() * 0.14) * s * (ctx.bud ? 0.6 : 1);
      const capR = (i === 0 ? 0.12 : 0.05 + ctx.rng() * 0.04) * s * (ctx.bud ? 0.6 : 1);
      const x = Math.cos(a) * r;
      const z = Math.sin(a) * r;
      const tilt = (ctx.rng() - 0.5) * 0.25;
      add(ctx.base.leaf, P.cyl, TRS(x, 0, z, tilt, 0, 0, capR * 0.18, h, capR * 0.18), mixColor(sec, new THREE.Color("#ffffff"), 0.4), sec);
      const top = new V3(x, h, z);
      add(ctx.base.petal, P.cap, TRS(top.x, top.y, top.z, tilt, 0, 0, capR, capR * 0.55, capR), mixColor(pri, sec, 0.35), pri);
      add(ctx.base.stamen, P.disc, TRS(top.x, top.y - 0.001, top.z, Math.PI + tilt, 0, 0, capR * 0.95, 1, capR * 0.95), sec, sec);
    }
    return 0.3 * s;
  },
  pitcher(ctx, s) {
    const P = protos();
    baseLeaves(ctx, 4, 0.2 * s, 1.0);
    const n = ctx.bud ? 2 : 3;
    for (let i = 0; i < n; i += 1) {
      const a = i * 2.2 + 0.3;
      const d = new V3(Math.cos(a), 0, Math.sin(a));
      const end = d.clone().multiplyScalar(0.16 * s).setY(0.2 * s + i * 0.06 * s);
      tube(ctx.base.leaf, [new V3(0, 0.02, 0), d.clone().multiplyScalar(0.08 * s).setY(0.22 * s), end.clone().add(new V3(0, 0.06 * s, 0)), end], 0.005, ctx.c.leafDark, ctx.c.leaf, 8);
      const h = (0.2 + i * 0.03) * s * (ctx.bud ? 0.6 : 1);
      add(ctx.base.petal, P.pitcher, TRS(end.x, end.y - h, end.z, 0, 0, 0, h * 0.42, h, h * 0.42), mixColor(ctx.c.leaf, ctx.c.pri, 0.5), ctx.c.pri);
      add(ctx.base.petal, P.petalRound, TRS(end.x, end.y, end.z, -0.6, a + Math.PI, 0, h * 0.4, h * 0.38, h * 0.4), ctx.c.pri, ctx.c.sec);
      add(ctx.base.stamen, P.sphere, TRS(end.x, end.y - h * 0.15, end.z, 0, 0, 0, h * 0.22, h * 0.03, h * 0.22), ctx.c.sec, ctx.c.sec);
    }
    return 0.4 * s;
  },
  tree(ctx, s) {
    const P = protos();
    const bark = new THREE.Color("#6b4426");
    const barkL = new THREE.Color("#8b5e3c");
    const H = 0.7 * s;
    tube(ctx.base.leaf, [new V3(0, 0, 0), new V3(0.02, H * 0.4, 0), new V3(-0.015, H * 0.75, 0.01), new V3(0, H, 0)], 0.03 * s, bark, barkL, 8);
    const crowns = [[0, H * 1.08, 0, 0.2]];
    for (let b = 0; b < 4; b += 1) {
      const a = b * 1.57 + 0.4;
      const p0 = new V3(0, H * (0.55 + b * 0.08), 0);
      const p1 = new V3(Math.cos(a) * 0.2 * s, H * (0.8 + b * 0.05), Math.sin(a) * 0.2 * s);
      tube(ctx.base.leaf, [p0, p0.clone().lerp(p1, 0.5).add(new V3(0, 0.04, 0)), p1], 0.012 * s, bark, barkL, 5);
      crowns.push([p1.x, p1.y + 0.04, p1.z, 0.13]);
    }
    for (const [x, y, z, r] of crowns) {
      add(ctx.base.leaf, P.ico, TRS(x, y, z, ctx.rng(), ctx.rng() * 3, 0, r * s, r * s * 0.8, r * s), ctx.c.leafDark, ctx.c.leaf);
    }
    if (!ctx.bud) {
      for (let k = 0; k < 12; k += 1) {
        const c = crowns[k % crowns.length];
        const th = ctx.rng() * Math.PI * 2;
        const ph = ctx.rng() * 1.2;
        const r = c[3] * s * 0.95;
        add(ctx.base.petal, P.sphere, TRS(c[0] + Math.cos(th) * Math.sin(ph) * r, c[1] + Math.cos(ph) * r * 0.8, c[2] + Math.sin(th) * Math.sin(ph) * r, 0, 0, 0, 0.022 * s), ctx.c.pri, ctx.c.sec);
      }
    }
    return H;
  },
  star(ctx, s) {
    const H = 0.55 * s;
    baseLeaves(ctx, 5, 0.2 * s, 1.1);
    mainStem(ctx, H, 0.04);
    flower(ctx, ctx.head, new THREE.Matrix4(), 0.18 * s, "star");
    return H;
  },
  pom(ctx, s) {
    const H = 0.62 * s;
    baseLeaves(ctx, 5, 0.2 * s, 1.05);
    mainStem(ctx, H, 0.05);
    flower(ctx, ctx.head, new THREE.Matrix4(), 0.16 * s, "pom");
    return H;
  }
};

function buildSprout(ctx) {
  const P = protos();
  const shape = ctx.sp.shape;
  if (shape === "moss") {
    add(ctx.base.leaf, P.ico, TRS(0, 0.02, 0, 0, 0, 0, 0.09, 0.04, 0.09), ctx.c.leafDark, ctx.c.pri);
    return 0.05;
  }
  if (shape === "mushroom") {
    for (let i = 0; i < 3; i += 1) {
      const a = i * 2.1;
      add(ctx.base.leaf, P.cyl, TRS(Math.cos(a) * 0.03, 0, Math.sin(a) * 0.03, 0, 0, 0, 0.006, 0.06, 0.006), ctx.c.sec, ctx.c.sec);
      add(ctx.base.petal, P.cap, TRS(Math.cos(a) * 0.03, 0.06, Math.sin(a) * 0.03, 0, 0, 0, 0.022, 0.016, 0.022), ctx.c.pri, ctx.c.pri);
    }
    return 0.08;
  }
  const H = 0.17;
  tube(ctx.base.leaf, [new V3(0, 0, 0), new V3(0.01, H * 0.5, 0), new V3(-0.005, H, 0)], 0.007, ctx.c.leafDark, ctx.c.leaf, 6);
  add(ctx.base.leaf, P.leaf, TRS(0, H, 0, 1.05, 0, 0, 0.07, 0.09, 0.09), ctx.c.leafDark, ctx.c.leaf);
  add(ctx.base.leaf, P.leaf, TRS(0, H, 0, 1.05, Math.PI, 0, 0.07, 0.09, 0.09), ctx.c.leafDark, ctx.c.leaf);
  add(ctx.base.leaf, P.leaf, TRS(0, H, 0, 0.3, Math.PI / 2, 0, 0.03, 0.05, 0.05), ctx.c.leafDark, ctx.c.leaf);
  return H;
}

function buildSeed(ctx) {
  const P = protos();
  add(ctx.base.leaf, P.sphere, TRS(0, 0.005, 0, 0.3, 0, 0.4, 0.028, 0.018, 0.04), new THREE.Color("#5b3a1e"), new THREE.Color("#8a5a2b"));
  tube(ctx.base.leaf, [new V3(0.01, 0.01, 0), new V3(0.02, 0.045, 0), new V3(0.005, 0.06, 0.01)], 0.004, ctx.c.leafDark, ctx.c.leaf, 4);
  add(ctx.base.leaf, P.leaf, TRS(0.005, 0.06, 0.01, 0.8, 0.4, 0, 0.02, 0.025, 0.025), ctx.c.leafDark, ctx.c.leaf);
  return 0.06;
}

/* ========================================================================= */
/* Plant cache + public builders                                             */
/* ========================================================================= */

const plantCache = new Map();

function mergeBuckets(buckets) {
  const out = {};
  for (const [name, list] of Object.entries(buckets)) {
    if (!list.length) continue;
    const merged = mergeGeometries(list, false);
    list.forEach((g) => g.dispose());
    if (merged) {
      merged.computeBoundingSphere();
      out[name] = merged;
    }
  }
  return out;
}

function getPlantGeometry(species, stage, wilted) {
  const key = `${species.id}:${stage}:${wilted ? 1 : 0}`;
  if (plantCache.has(key)) return plantCache.get(key);
  const rng = makeRng(species.id * 977 + stage * 31);
  let c = {
    leaf: new THREE.Color(species.leafHex || "#4d8f3a"),
    pri: new THREE.Color(species.primaryHex || "#f472b6"),
    sec: new THREE.Color(species.secondaryHex || "#ffffff"),
    stamen: new THREE.Color("#ffd75e")
  };
  c.leafDark = c.leaf.clone().multiplyScalar(0.55);
  if (wilted) {
    c = Object.fromEntries(Object.entries(c).map(([k, v]) => [k, wiltColor(v)]));
  }
  const ctx = {
    sp: species,
    rng,
    c,
    bud: stage === 2,
    base: { leaf: [], petal: [], stamen: [] },
    head: { leaf: [], petal: [], stamen: [] }
  };
  let headY = 0;
  if (stage <= 0) headY = buildSeed(ctx);
  else if (stage === 1) headY = buildSprout(ctx);
  else {
    const s = (species.bloomScale || 1) * (stage === 2 ? 0.74 : 1);
    const fn = SHAPE_BUILDERS[species.shape] || SHAPE_BUILDERS.daisy;
    headY = fn(ctx, s);
  }
  const entry = { base: mergeBuckets(ctx.base), head: mergeBuckets(ctx.head), headY };
  plantCache.set(key, entry);
  return entry;
}

function materialForBucket(name, species) {
  const M = plantMaterials();
  if (name === "leaf") return M.leaf;
  if (name === "stamen") return species.glowHex ? glowMaterial("#fff3b0") : M.stamen;
  return species.glowHex ? glowMaterial(species.glowHex) : M.petal;
}

const AQUATIC_SPECIES_IDS = new Set([26, 28, 50, 74, 98, 99]);
const STIFF_SHAPES = {
  tree: 0.3,
  cactus: 0.22,
  succulent: 0.28,
  moss: 0.18,
  mushroom: 0.34,
  fern: 0.82,
  pitcher: 0.75,
  lotus: 0.65,
  spike: 0.85
};

let bubbleTex = null;
let bubbleMat = null;
function getBubbleMaterial() {
  if (bubbleMat) return bubbleMat;
  const c = createCanvas(32, 32);
  const x = c.getContext("2d");
  const g = x.createRadialGradient(12, 11, 1, 16, 16, 15);
  g.addColorStop(0, "rgba(255,255,255,0.95)");
  g.addColorStop(0.45, "rgba(185,244,255,0.45)");
  g.addColorStop(0.85, "rgba(160,235,255,0.75)");
  g.addColorStop(1, "rgba(160,235,255,0)");
  x.fillStyle = g;
  x.fillRect(0, 0, 32, 32);
  bubbleTex = canvasTexture(c);
  bubbleMat = new THREE.PointsMaterial({
    map: bubbleTex,
    size: 0.028,
    transparent: true,
    opacity: 0.82,
    depthWrite: false,
    blending: THREE.AdditiveBlending
  });
  bubbleMat.userData.shared = true;
  return bubbleMat;
}

/**
 * Build a plant group. Geometry is cached/shared; only lightweight Object3D wrappers are new.
 * @returns {THREE.Group}
 */
export function buildPlantMesh(species, stage = 3, { health = 100, water = 100 } = {}) {
  const group = new THREE.Group();
  group.name = "plant";
  if (!species) return group;
  const st = Math.max(0, Math.min(3, Number(stage) || 0));
  const wilted = Number(health) < 40 || Number(water) <= 0;
  const geo = getPlantGeometry(species, st, wilted);
  const sway = new THREE.Group();
  const headPivot = new THREE.Group();
  headPivot.position.y = geo.headY;
  for (const [name, g] of Object.entries(geo.base)) {
    const m = new THREE.Mesh(g, materialForBucket(name, species));
    m.castShadow = true;
    m.receiveShadow = true;
    sway.add(m);
  }
  for (const [name, g] of Object.entries(geo.head)) {
    const m = new THREE.Mesh(g, materialForBucket(name, species));
    m.castShadow = true;
    m.receiveShadow = true;
    headPivot.add(m);
  }
  sway.add(headPivot);
  group.add(sway);

  // Rising oxygen micro-bubbles + shimmering aquatic disc for Marimo Moss & aquatic species
  let bubbles = null;
  if (st >= 1 && (AQUATIC_SPECIES_IDS.has(species.id) || (species.shape === "moss" && species.vessel === "wardian"))) {
    const bCount = 10;
    const bPos = new Float32Array(bCount * 3);
    const bSeeds = [];
    const bRng = makeRng(species.id * 131 + 17);
    for (let i = 0; i < bCount; i += 1) {
      bSeeds.push({
        a: bRng() * Math.PI * 2,
        r: 0.03 + bRng() * 0.14,
        phase: bRng(),
        spd: 0.22 + bRng() * 0.25
      });
    }
    const bGeo = new THREE.BufferGeometry();
    bGeo.setAttribute("position", new THREE.BufferAttribute(bPos, 3));
    const bPts = new THREE.Points(bGeo, getBubbleMaterial());
    bPts.frustumCulled = false;
    group.add(bPts);
    bubbles = { geo: bGeo, seeds: bSeeds };
  }

  const flex = STIFF_SHAPES[species.shape] ?? 1.12;
  group.userData.plant = {
    speciesId: species.id,
    stage: st,
    wilted,
    flex,
    bubbles,
    sway,
    headPivot,
    phase: (species.id * 1.37 + Math.random() * 6.28) % 6.28,
    droop: wilted ? 0.35 : 0,
    wobble: 0
  };
  return group;
}

/** Trigger a squash-and-stretch wobble (e.g. after tending). */
export function pokePlant(group) {
  const ud = group && group.userData && group.userData.plant;
  if (ud) ud.wobble = 1;
}

/** Per-frame multi-frequency breeze sway, species stiffness, tend wobble, droop & aquatic bubbles. */
export function updatePlant(group, t, { health = 100, water = 100, wobble = 0, dt = 0.016, wind = 1 } = {}) {
  const ud = group && group.userData && group.userData.plant;
  if (!ud) return;
  if (wobble > ud.wobble) ud.wobble = wobble;
  const wilting = Number(health) < 40 || Number(water) <= 0;
  const target = wilting ? 0.35 : 0;
  ud.droop += (target - ud.droop) * Math.min(1, dt * 2);
  const amp = 0.036 * wind * (ud.flex ?? 1);
  const swZ = Math.sin(t * 1.25 + ud.phase) * amp + Math.sin(t * 2.45 + ud.phase * 1.7) * amp * 0.38;
  const swX = Math.cos(t * 1.05 + ud.phase * 0.8) * amp * 0.62 + Math.sin(t * 2.9 + ud.phase * 2.1) * amp * 0.24;
  const flutter = Math.sin(t * 3.8 + ud.phase * 2.3) * amp * 0.42;
  ud.sway.rotation.z = swZ;
  ud.sway.rotation.x = swX + ud.droop * 0.35;
  ud.headPivot.rotation.x = ud.droop * 0.9 + swX * 0.95 + flutter * 0.6;
  ud.headPivot.rotation.z = swZ * 0.72 + flutter;

  if (ud.bubbles) {
    const arr = ud.bubbles.geo.attributes.position.array;
    for (let i = 0; i < ud.bubbles.seeds.length; i += 1) {
      const b = ud.bubbles.seeds[i];
      const u = (b.phase + t * b.spd) % 1;
      const wob = Math.sin(t * 3.2 + i * 1.4) * 0.014;
      arr[i * 3] = Math.cos(b.a) * b.r + wob;
      arr[i * 3 + 1] = 0.02 + u * 0.56;
      arr[i * 3 + 2] = Math.sin(b.a) * b.r - wob;
    }
    ud.bubbles.geo.attributes.position.needsUpdate = true;
  }

  if (ud.wobble > 0.001) {
    ud.wobble = Math.max(0, ud.wobble - dt * 1.4);
    const w = ud.wobble;
    const sq = 1 + Math.sin((1 - w) * 24) * 0.2 * w;
    ud.sway.scale.set(1 / Math.sqrt(sq), sq, 1 / Math.sqrt(sq));
  } else if (ud.sway.scale.y !== 1) {
    ud.sway.scale.set(1, 1, 1);
  }
}

/* ========================================================================= */
/* Vessels                                                                   */
/* ========================================================================= */

const VGEO = {};
function vesselGeos() {
  if (VGEO.pot) return VGEO;
  // Fluted terracotta pot with rolled collar rim + matching drainage saucer
  const pts = [
    [0.0, 0.02], [0.205, 0.02], [0.218, 0.045], [0.275, 0.31], [0.305, 0.32], [0.33, 0.345], [0.334, 0.41], [0.305, 0.422], [0.288, 0.37], [0.0, 0.36]
  ].map(([x, y]) => new THREE.Vector2(x, y));
  const potLathe = new THREE.LatheGeometry(pts, 32);
  // Subtle vertical fluting along the pot body
  const pPos = potLathe.attributes.position;
  for (let i = 0; i < pPos.count; i += 1) {
    const vx = pPos.getX(i);
    const vy = pPos.getY(i);
    const vz = pPos.getZ(i);
    const r = Math.hypot(vx, vz);
    if (vy > 0.05 && vy < 0.315 && r > 0.16) {
      const ang = Math.atan2(vz, vx);
      const flute = 1 + Math.cos(ang * 16) * 0.018 * Math.sin(((vy - 0.05) / 0.265) * Math.PI);
      pPos.setX(i, vx * flute);
      pPos.setZ(i, vz * flute);
    }
  }
  potLathe.computeVertexNormals();
  const saucerPts = [
    [0.0, 0.0], [0.245, 0.0], [0.275, 0.038], [0.262, 0.044], [0.235, 0.014], [0.0, 0.014]
  ].map(([x, y]) => new THREE.Vector2(x, y));
  VGEO.pot = mergeGeometries([potLathe, new THREE.LatheGeometry(saucerPts, 28)], false);
  potLathe.dispose();
  // Domed organic soil mound + scattered 3D perlite/pebbles
  const potDome = new THREE.SphereGeometry(0.286, 20, 8, 0, Math.PI * 2, 0, Math.PI * 0.36);
  potDome.scale(1, 0.24, 1);
  potDome.translate(0, 0.342, 0);
  VGEO.potSoil = potDome;
  const pebbles = [];
  const pRng = makeRng(808);
  for (let i = 0; i < 14; i += 1) {
    const a = pRng() * Math.PI * 2;
    const rad = 0.06 + pRng() * 0.18;
    const s = 0.012 + pRng() * 0.014;
    const g = new THREE.DodecahedronGeometry(s, 0);
    g.scale(1.2, 0.55, 1);
    g.rotateY(pRng() * 3);
    g.translate(Math.cos(a) * rad, 0.368 - rad * rad * 0.08, Math.sin(a) * rad);
    pebbles.push(g);
  }
  VGEO.potPebbles = mergeGeometries(pebbles, false);
  pebbles.forEach((g) => g.dispose());

  // Hexagonal Victorian Wardian Glass Terrarium with solid 3D brass mullions & rafters
  VGEO.jarBase = new THREE.CylinderGeometry(0.43, 0.46, 0.11, 6).translate(0, 0.055, 0);
  VGEO.jarGlass = new THREE.CylinderGeometry(0.39, 0.39, 0.82, 6, 1, true).translate(0, 0.52, 0);
  VGEO.jarRoof = new THREE.ConeGeometry(0.405, 0.34, 6, 1, true).translate(0, 1.1, 0);
  const frameBars = [];
  const barR = 0.012;
  for (let i = 0; i < 6; i += 1) {
    const a = (i / 6) * Math.PI * 2 + Math.PI / 6;
    const a2 = ((i + 1) / 6) * Math.PI * 2 + Math.PI / 6;
    const cx = Math.cos(a) * 0.392;
    const cz = Math.sin(a) * 0.392;
    const nx = Math.cos(a2) * 0.392;
    const nz = Math.sin(a2) * 0.392;
    // Vertical corner mullion
    frameBars.push(new THREE.CylinderGeometry(barR, barR, 0.84, 6).translate(cx, 0.52, cz));
    // Lower & eaves horizontal bars
    for (const hy of [0.115, 0.93]) {
      const len = Math.hypot(nx - cx, nz - cz);
      const bar = new THREE.CylinderGeometry(barR, barR, len, 6);
      bar.rotateZ(Math.PI / 2);
      bar.rotateY(-Math.atan2(nz - cz, nx - cx));
      bar.translate((cx + nx) / 2, hy, (cz + nz) / 2);
      frameBars.push(bar);
    }
    // Roof rafter to apex
    const apexY = 1.27;
    const dx = -cx;
    const dy = apexY - 0.93;
    const dz = -cz;
    const rLen = Math.hypot(dx, dy, dz);
    const raf = new THREE.CylinderGeometry(barR * 0.9, barR, rLen, 6);
    const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(dx, dy, dz).normalize());
    raf.applyQuaternion(q);
    raf.translate(cx * 0.5, 0.93 + dy * 0.5, cz * 0.5);
    frameBars.push(raf);
  }
  frameBars.push(new THREE.SphereGeometry(0.036, 10, 8).translate(0, 1.28, 0));
  frameBars.push(new THREE.TorusGeometry(0.032, 0.008, 6, 14).translate(0, 1.33, 0));
  VGEO.jarBrassFrame = mergeGeometries(frameBars, false);
  frameBars.forEach((g) => g.dispose());
  const jarDome = new THREE.SphereGeometry(0.365, 16, 7, 0, Math.PI * 2, 0, Math.PI * 0.34);
  jarDome.scale(1, 0.22, 1);
  jarDome.translate(0, 0.1, 0);
  VGEO.jarSoil = jarDome;

  // Bioluminescent Crystal Planter Orb with attached 4-rib brass meridian cage & tripod cradle
  VGEO.orb = new THREE.SphereGeometry(0.36, 24, 16, 0, Math.PI * 2, 0.68, Math.PI - 0.68).translate(0, 0.4, 0);
  const orbCrownY = 0.4 + 0.36 * Math.cos(0.68);
  const orbCrownR = 0.36 * Math.sin(0.68);
  const orbBrassParts = [
    new THREE.TorusGeometry(orbCrownR, 0.017, 8, 30).rotateX(Math.PI / 2).translate(0, orbCrownY, 0),
    new THREE.TorusGeometry(0.312, 0.016, 8, 30).rotateX(Math.PI / 2).translate(0, 0.27, 0),
    new THREE.CylinderGeometry(0.22, 0.26, 0.048, 20).translate(0, 0.024, 0)
  ];
  // 4 curved brass meridian ribs structurally joining the cradle ring (y=0.27) up to the top crown ring
  for (let i = 0; i < 4; i += 1) {
    const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
    const ca = Math.cos(a);
    const sa = Math.sin(a);
    const ribPts = [];
    for (let s = 0; s <= 10; s += 1) {
      const phi = 1.94 - (s / 10) * (1.94 - 0.68);
      const r = 0.366 * Math.sin(phi);
      const y = 0.4 + 0.366 * Math.cos(phi);
      ribPts.push(new THREE.Vector3(ca * r, y, sa * r));
    }
    orbBrassParts.push(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(ribPts), 14, 0.011, 6, false));
    // Brass finial bead at the rim-rib solder joint
    orbBrassParts.push(new THREE.SphereGeometry(0.022, 8, 6).translate(ca * orbCrownR, orbCrownY, sa * orbCrownR));
  }
  // 3 tripod legs joining base to cradle
  for (let i = 0; i < 3; i += 1) {
    const a = (i / 3) * Math.PI * 2;
    const leg = new THREE.CylinderGeometry(0.012, 0.016, 0.32, 8).translate(0, 0.16, 0);
    leg.rotateZ(Math.cos(a) * -0.25);
    leg.rotateX(Math.sin(a) * 0.25);
    leg.translate(Math.cos(a) * 0.22, 0, Math.sin(a) * 0.22);
    orbBrassParts.push(leg);
  }
  VGEO.orbBrass = mergeGeometries(orbBrassParts.map((g) => (g.index ? g.toNonIndexed() : g)), false);
  orbBrassParts.forEach((g) => g.dispose());
  const orbDome = new THREE.SphereGeometry(0.295, 18, 8, 0, Math.PI * 2, 0, Math.PI * 0.38);
  orbDome.scale(1, 0.26, 1);
  orbDome.translate(0, 0.165, 0);
  VGEO.orbSoil = orbDome;
  VGEO.orbCrystals = buildCrystalClusterGeo(44, 4, 0.42);
  for (const g of Object.values(VGEO)) g.userData.shared = true;
  return VGEO;
}

const VESSEL_INFO = {
  terracotta: { soilY: 0.37, plantScale: 1.0 },
  wardian: { soilY: 0.125, plantScale: 0.74 },
  orb: { soilY: 0.19, plantScale: 0.82 }
};

let pebbleMat = null;
let crystalMat = null;

/** Build a vessel group. Returns { group, soilY, plantScale, type }. */
export function buildVessel(type = "terracotta", { tintHex = "#e8f6ff", glowHex = "#7cf7ff" } = {}) {
  const G = vesselGeos();
  const t = VESSEL_INFO[type] ? type : "terracotta";
  const group = new THREE.Group();
  group.name = `vessel-${t}`;
  const soil = getSurfaceMaterial("soil");
  if (!pebbleMat) {
    pebbleMat = new THREE.MeshStandardMaterial({ color: 0xd8d0c0, roughness: 0.75, metalness: 0.02 });
    pebbleMat.userData.shared = true;
  }
  if (t === "terracotta") {
    const pot = new THREE.Mesh(G.pot, getSurfaceMaterial("terracotta", 1, { side: THREE.DoubleSide }));
    pot.castShadow = true;
    pot.receiveShadow = true;
    const soilM = new THREE.Mesh(G.potSoil, soil);
    soilM.receiveShadow = true;
    group.add(pot, soilM, new THREE.Mesh(G.potPebbles, pebbleMat));
  } else if (t === "wardian") {
    const brass = getSurfaceMaterial("brass");
    const base = new THREE.Mesh(G.jarBase, getSurfaceMaterial("slate"));
    base.castShadow = true;
    base.receiveShadow = true;
    const frame = new THREE.Mesh(G.jarBrassFrame, brass);
    frame.castShadow = true;
    const glass = new THREE.Mesh(G.jarGlass, getGlassMaterial(tintHex, 0.18));
    const roof = new THREE.Mesh(G.jarRoof, getGlassMaterial(tintHex, 0.22));
    glass.renderOrder = 2;
    roof.renderOrder = 2;
    const soilM = new THREE.Mesh(G.jarSoil, soil);
    soilM.receiveShadow = true;
    group.add(base, frame, glass, roof, soilM);
  } else {
    const brass = getSurfaceMaterial("brass");
    const orb = new THREE.Mesh(G.orb, getGlassMaterial("#cfe9ff", 0.2));
    orb.renderOrder = 2;
    const cage = new THREE.Mesh(G.orbBrass, brass);
    cage.castShadow = true;
    const crA = new THREE.Mesh(G.orbCrystals, getCrystalMaterial("aqua"));
    crA.position.set(0.15, 0.19, 0.06);
    const crB = new THREE.Mesh(G.orbCrystals, getCrystalMaterial("amethyst"));
    crB.position.set(-0.14, 0.185, -0.08);
    crB.rotation.y = 2.1;
    crB.scale.setScalar(0.85);
    group.add(orb, cage, new THREE.Mesh(G.orbSoil, soil), crA, crB);
  }
  return { group, type: t, ...VESSEL_INFO[t] };
}

/* ========================================================================= */
/* Shared ambient conservatory greenery & hanging baskets (for InstancedMesh)*/
/* ========================================================================= */

let _ambientAssets = null;
export function getAmbientFoliageAssets() {
  if (_ambientAssets) return _ambientAssets;
  const P = protos();
  const M = plantMaterials();
  const cDark = new THREE.Color("#184e2a");
  const cMid = new THREE.Color("#2f7e41");
  const cTip = new THREE.Color("#7ec868");
  const cTipWarm = new THREE.Color("#b4d66c");
  const cPalmDark = new THREE.Color("#1a5832");
  const cPalmMid = new THREE.Color("#338246");
  const cPalmTip = new THREE.Color("#88c963");
  const cIvyDark = new THREE.Color("#194b2b");
  const cIvyTip = new THREE.Color("#5cad56");
  const cHostaBase = new THREE.Color("#184f32");
  const cHostaEdge = new THREE.Color("#8fd168");

  // Helper: build an arching pinnate frond along a parabolic CatmullRomCurve3 rachis with paired leaflets
  const pushPinnateFrond = (bucket, yaw, baseY, len, archH, droopY, pairs, leafletLen, leafletW, colA, colB, colTip) => {
    const sx = Math.sin(yaw);
    const cz = Math.cos(yaw);
    const rx = Math.cos(yaw);
    const rz = -Math.sin(yaw);
    const pts = [
      new V3(0, baseY, 0),
      new V3(sx * len * 0.34, baseY + archH, cz * len * 0.34),
      new V3(sx * len * 0.72, baseY + archH * 0.82, cz * len * 0.72),
      new V3(sx * len, baseY + droopY, cz * len)
    ];
    const curve = tube(bucket, pts, 0.014, colA, colB, 8);
    for (let i = 1; i <= pairs; i += 1) {
      const u = 0.14 + (i / (pairs + 0.6)) * 0.84;
      const pt = curve.getPoint(u);
      const tan = curve.getTangent(u);
      const env = Math.sin(Math.PI * Math.pow(u, 0.75));
      const lLen = leafletLen * (0.38 + env * 0.68);
      const cLeaf = mixColor(colB, colTip, u * 0.85);
      for (const side of [-1, 1]) {
        const dir = new V3(
          tan.x * 0.48 + rx * side * 0.85,
          tan.y * 0.35 - 0.32 - u * 0.28,
          tan.z * 0.48 + rz * side * 0.85
        ).normalize();
        placeAlong(bucket, P.blade, pt, dir, lLen * leafletW, lLen, lLen * 0.9, colA, cLeaf, side * 0.32);
      }
    }
  };

  // 1. Lush Layered Boston Sword-Fern Clump (arching pinnate fronds in 2 tiers)
  const fernParts = [];
  const fRng = makeRng(1201);
  for (let tier = 0; tier < 2; tier += 1) {
    const count = tier === 0 ? 9 : 6;
    for (let i = 0; i < count; i += 1) {
      const ang = (i / count) * Math.PI * 2 + tier * 0.35 + (fRng() - 0.5) * 0.22;
      const len = (tier === 0 ? 0.86 : 0.62) + fRng() * 0.18;
      const arch = tier === 0 ? 0.38 : 0.48;
      const droop = tier === 0 ? 0.04 : 0.22;
      pushPinnateFrond(fernParts, ang, 0.04, len, arch, droop, 8, 0.22, 0.52, cDark, cMid, cTip);
    }
  }
  const fernGeo = mergeGeometries(fernParts, false);
  fernParts.forEach((g) => g.dispose());
  fernGeo.userData.shared = true;

  // 2. Sculpted Ringed Curved Palm Trunk (1.0m unit height, scaled per tree) + Arching Pinnate Palm Crown
  const trunkPts = [
    new V3(0, 0, 0),
    new V3(0.04, 0.34, 0.02),
    new V3(0.08, 0.68, 0.04),
    new V3(0.06, 1.0, 0.03)
  ];
  const trunkCurve = new THREE.CatmullRomCurve3(trunkPts);
  const trunkSegs = 14;
  const radSegs = 9;
  const tPos = [];
  const tUv = [];
  const tIdx = [];
  for (let j = 0; j <= trunkSegs; j += 1) {
    const v = j / trunkSegs;
    const p = trunkCurve.getPoint(v);
    // Tapered trunk with subtle bulbous root flare and periodic leaf-scar rings
    const ringBump = 1 + Math.pow(0.5 + 0.5 * Math.sin(v * Math.PI * 2 * 7), 3) * 0.08;
    const rad = (0.165 * (1 - v * 0.38) + Math.pow(Math.max(0, 1 - v * 4), 2) * 0.055) * ringBump;
    for (let i = 0; i <= radSegs; i += 1) {
      const u = i / radSegs;
      const a = u * Math.PI * 2;
      tPos.push(p.x + Math.cos(a) * rad, p.y, p.z + Math.sin(a) * rad);
      tUv.push(u * 2, v * 4);
    }
  }
  for (let j = 0; j < trunkSegs; j += 1) {
    for (let i = 0; i < radSegs; i += 1) {
      const a = j * (radSegs + 1) + i;
      const b = a + 1;
      const c = a + radSegs + 1;
      const d = c + 1;
      tIdx.push(a, b, c, b, d, c);
    }
  }
  const palmTrunkGeo = new THREE.BufferGeometry();
  palmTrunkGeo.setAttribute("position", new THREE.Float32BufferAttribute(tPos, 3));
  palmTrunkGeo.setAttribute("uv", new THREE.Float32BufferAttribute(tUv, 2));
  palmTrunkGeo.setIndex(tIdx);
  palmTrunkGeo.computeVertexNormals();
  palmTrunkGeo.userData.shared = true;

  // Bulbous green crownshaft + 8 graceful arching pinnate fronds (individual drooping leaflets + chlorophyll gradient)
  const palmParts = [];
  const pRng = makeRng(2202);
  add(palmParts, P.pod, TRS(0, -0.05, 0, 0, 0, 0, 0.24, 0.42, 0.24), cDark, cPalmMid);
  for (let k = 0; k < 9; k += 1) {
    const upper = k >= 6;
    const yaw = (k / (upper ? 3 : 6)) * Math.PI * 2 + (upper ? 0.52 : 0) + (pRng() - 0.5) * 0.22;
    const len = (upper ? 1.15 : 1.55) + pRng() * 0.25;
    const archH = upper ? 0.92 : 0.64;
    const droopY = upper ? 0.28 : -0.18;
    pushPinnateFrond(palmParts, yaw, upper ? 0.26 : 0.2, len, archH, droopY, 10, 0.46, 0.48, cPalmDark, cPalmMid, k % 3 === 0 ? cTipWarm : cPalmTip);
  }
  const palmGeo = mergeGeometries(palmParts, false);
  palmParts.forEach((g) => g.dispose());
  palmGeo.userData.shared = true;

  // 3. Broadleaf Hosta Understory Rosette (cupped veined leaves with emerald center & chartreuse tips)
  const hostaParts = [];
  const hRng = makeRng(4404);
  for (let tier = 0; tier < 2; tier += 1) {
    const cnt = tier === 0 ? 8 : 5;
    for (let i = 0; i < cnt; i += 1) {
      const ang = (i / cnt) * Math.PI * 2 + tier * 0.42 + (hRng() - 0.5) * 0.2;
      const tilt = (tier === 0 ? 1.15 : 0.68) + (hRng() - 0.5) * 0.14;
      const len = (tier === 0 ? 0.56 : 0.42) + hRng() * 0.1;
      add(hostaParts, P.heart, TRS(0, 0.03, 0, tilt, ang, 0, len * 0.85, len, len * 0.85), cHostaBase, cHostaEdge);
    }
  }
  const hostaGeo = mergeGeometries(hostaParts, false);
  hostaParts.forEach((g) => g.dispose());
  hostaGeo.userData.shared = true;

  // 4. Velvety Moss Cushion Mound (organic displaced dome with rich moss vertex colors)
  const mossNoise = makeValueNoise(5505, 8);
  const mossBase = finalize(new THREE.IcosahedronGeometry(0.42, 2));
  const mPos = mossBase.attributes.position;
  const mCol = mossBase.attributes.color;
  const cMossLow = new THREE.Color("#1f4e26");
  const cMossHigh = new THREE.Color("#63a342");
  for (let i = 0; i < mPos.count; i += 1) {
    const x = mPos.getX(i);
    const y = mPos.getY(i);
    const z = mPos.getZ(i);
    const n = fbm(mossNoise, x * 4 + 4, z * 4 + 4, 3);
    const ny = Math.max(0, y * 0.48 + 0.04) * (0.78 + n * 0.5);
    mPos.setXYZ(i, x * (0.9 + n * 0.24), ny, z * (0.9 + n * 0.24));
    const t = Math.min(1, ny / 0.24);
    mCol.setXYZ(i, cMossLow.r + (cMossHigh.r - cMossLow.r) * t, cMossLow.g + (cMossHigh.g - cMossLow.g) * t, cMossLow.b + (cMossHigh.b - cMossLow.b) * t);
  }
  mossBase.computeVertexNormals();
  mossBase.userData.shared = true;

  // 5. Smooth River Pebble Cluster (for bed edges & Cloudforest rockery)
  const pebParts = [];
  const pebRng = makeRng(6606);
  const cPebA = new THREE.Color("#7f827c");
  const cPebB = new THREE.Color("#b4afa2");
  for (let i = 0; i < 6; i += 1) {
    const a = (i / 6) * Math.PI * 2 + pebRng() * 0.4;
    const rad = i === 0 ? 0 : 0.12 + pebRng() * 0.14;
    const sc = 0.055 + pebRng() * 0.05;
    add(pebParts, P.sphere, TRS(Math.cos(a) * rad, sc * 0.42, Math.sin(a) * rad, 0, pebRng() * 3, 0, sc * 1.25, sc * 0.52, sc * 0.95), cPebA, cPebB);
  }
  const pebbleClusterGeo = mergeGeometries(pebParts, false);
  pebParts.forEach((g) => g.dispose());
  pebbleClusterGeo.userData.shared = true;

  // 6. Flowering Exterior Shrub Cluster (lush layered leaves + warm blossom puffs)
  const shrubLeafParts = [];
  const shrubBloomParts = [];
  const sRng = makeRng(7707);
  const cBlmA = new THREE.Color("#e86f8c");
  const cBlmB = new THREE.Color("#ffd7a8");
  for (let i = 0; i < 14; i += 1) {
    const a = (i / 14) * Math.PI * 2 + sRng() * 0.3;
    const r = 0.18 + sRng() * 0.35;
    const h = 0.22 + sRng() * 0.34;
    add(shrubLeafParts, P.heart, TRS(Math.cos(a) * r, h, Math.sin(a) * r, 0.8 + sRng() * 0.4, a, 0, 0.42, 0.48, 0.42), cDark, cTip);
    if (i % 2 === 0) {
      add(shrubBloomParts, P.sphere, TRS(Math.cos(a) * (r + 0.14), h + 0.26, Math.sin(a) * (r + 0.14), 0, 0, 0, 0.11 + sRng() * 0.04), cBlmA, cBlmB);
    }
  }
  const shrubLeafGeo = mergeGeometries(shrubLeafParts, false);
  const shrubBloomGeo = mergeGeometries(shrubBloomParts, false);
  shrubLeafParts.forEach((g) => g.dispose());
  shrubBloomParts.forEach((g) => g.dispose());
  shrubLeafGeo.userData.shared = true;
  shrubBloomGeo.userData.shared = true;

  // 7. Cascading Ceiling Ivy Vine Cluster (grows downward from y=0)
  const ivyParts = [];
  const iRng = makeRng(3303);
  for (let s = 0; s < 4; s += 1) {
    const len = 1.15 + iRng() * 0.95;
    const ox = (iRng() - 0.5) * 0.26;
    const oz = (iRng() - 0.5) * 0.26;
    const pts = [
      new V3(ox, 0, oz),
      new V3(ox + (iRng() - 0.5) * 0.16, -len * 0.45, oz + (iRng() - 0.5) * 0.16),
      new V3(ox + (iRng() - 0.5) * 0.22, -len, oz + (iRng() - 0.5) * 0.22)
    ];
    const curve = tube(ivyParts, pts, 0.01, cIvyDark, cIvyTip, 7);
    const leaves = 7 + Math.floor(iRng() * 4);
    for (let l = 1; l <= leaves; l += 1) {
      const u = l / (leaves + 1);
      const pt = curve.getPoint(u);
      const yaw = l * 2.3 + s;
      const sc = 0.16 * (1 - u * 0.35);
      add(ivyParts, P.heart, TRS(pt.x, pt.y, pt.z, 1.25, yaw, 0, sc, sc, sc), cIvyDark, cIvyTip);
    }
  }
  const ivyGeo = mergeGeometries(ivyParts, false);
  ivyParts.forEach((g) => g.dispose());
  ivyGeo.userData.shared = true;

  // 4. Hanging Fern Basket (foliage geometry + separate brass bowl & vertical iron chain geometry)
  const basketFoliage = [];
  for (let i = 0; i < 12; i += 1) {
    const ang = (i / 12) * Math.PI * 2;
    const droop = 1.28 + (i % 3) * 0.22;
    const len = 0.48 + (i % 2) * 0.14;
    add(basketFoliage, P.leaf, TRS(Math.sin(ang) * 0.12, -0.02, Math.cos(ang) * 0.12, droop, ang, 0, len * 0.4, len, len), cDark, cTip);
  }
  for (let i = 0; i < 6; i += 1) {
    const ang = (i / 6) * Math.PI * 2 + 0.25;
    add(basketFoliage, P.heart, TRS(Math.sin(ang) * 0.18, -0.08, Math.cos(ang) * 0.18, 1.85, ang, 0, 0.24, 0.42, 0.24), cIvyDark, cIvyTip);
  }
  const basketLeafGeo = mergeGeometries(basketFoliage, false);
  basketFoliage.forEach((g) => g.dispose());
  basketLeafGeo.userData.shared = true;

  const metalParts = [
    // Brass hemispherical wire bowl + rim
    new THREE.SphereGeometry(0.26, 16, 8, 0, Math.PI * 2, Math.PI * 0.5, Math.PI * 0.5),
    new THREE.TorusGeometry(0.26, 0.018, 6, 24).rotateX(Math.PI / 2),
    // Central vertical suspension chain rod up to y = +1.35m + 3 angled hanger chains
    new THREE.CylinderGeometry(0.011, 0.011, 0.9, 6).translate(0, 0.95, 0),
    new THREE.TorusGeometry(0.035, 0.01, 6, 12).translate(0, 0.5, 0)
  ];
  for (let i = 0; i < 3; i += 1) {
    const a = (i / 3) * Math.PI * 2;
    const sx = Math.cos(a) * 0.25;
    const sz = Math.sin(a) * 0.25;
    const dx = -sx;
    const dy = 0.48;
    const dz = -sz;
    const len = Math.hypot(dx, dy, dz);
    const strut = new THREE.CylinderGeometry(0.008, 0.008, len, 5);
    strut.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new V3(0, 1, 0), new V3(dx, dy, dz).normalize()));
    strut.translate(sx * 0.5, dy * 0.5, sz * 0.5);
    metalParts.push(strut);
  }
  const basketMetalGeo = mergeGeometries(metalParts.map((g) => (g.index ? g.toNonIndexed() : g)), false);
  metalParts.forEach((g) => g.dispose());
  basketMetalGeo.userData.shared = true;

  _ambientAssets = {
    leafMat: M.leaf,
    petalMat: M.petal,
    barkMat: getSurfaceMaterial("palmBark"),
    potGeo: vesselGeos().pot,
    fernGeo,
    palmGeo,
    palmTrunkGeo,
    hostaGeo,
    mossCushionGeo: mossBase,
    pebbleClusterGeo,
    shrubLeafGeo,
    shrubBloomGeo,
    ivyGeo,
    basketLeafGeo,
    basketMetalGeo
  };
  return _ambientAssets;
}

/* ========================================================================= */
/* 2D canvas botanical cards                                                 */
/* ========================================================================= */

function hexA(hex, a) {
  const c = new THREE.Color(hex);
  return `rgba(${Math.round(c.r * 255)},${Math.round(c.g * 255)},${Math.round(c.b * 255)},${a})`;
}

function roundRect(x, X, Y, W, H, r) {
  x.beginPath();
  x.moveTo(X + r, Y);
  x.arcTo(X + W, Y, X + W, Y + H, r);
  x.arcTo(X + W, Y + H, X, Y + H, r);
  x.arcTo(X, Y + H, X, Y, r);
  x.arcTo(X, Y, X + W, Y, r);
  x.closePath();
}

function petal2d(x, cx, cy, ang, len, wid, fill) {
  x.save();
  x.translate(cx, cy);
  x.rotate(ang);
  x.fillStyle = fill;
  x.beginPath();
  x.moveTo(0, 0);
  x.quadraticCurveTo(wid, -len * 0.45, 0, -len);
  x.quadraticCurveTo(-wid, -len * 0.45, 0, 0);
  x.fill();
  x.restore();
}

/**
 * Crisp 2D botanical card for Herbarium + satchel.
 * opts.silhouette draws an undiscovered dark silhouette.
 */
export function drawSpeciesThumbnail(canvas, species, stage = 3, opts = {}) {
  if (!canvas || !species) return;
  const x = canvas.getContext("2d");
  const W = canvas.width;
  const H = canvas.height;
  const sil = Boolean(opts.silhouette);
  const wing = WING_BY_ID[species.wing] || WING_BY_ID[1];
  const rar = GREENHOUSE_RARITIES[species.rarity] || GREENHOUSE_RARITIES.common;
  const col = (hex) => (sil ? "#1e293b" : hex);
  x.clearRect(0, 0, W, H);
  // Card background
  const bg = x.createLinearGradient(0, 0, 0, H);
  if (species.wing === 4) {
    bg.addColorStop(0, "#0b1030");
    bg.addColorStop(1, "#1d1650");
  } else {
    bg.addColorStop(0, sil ? "#2b3444" : "#f8f1dc");
    bg.addColorStop(1, sil ? "#1a212d" : hexA(wing.glassTint, 1));
  }
  roundRect(x, 1, 1, W - 2, H - 2, W * 0.08);
  x.fillStyle = bg;
  x.fill();
  if (species.wing === 4 && !sil) {
    const rng = makeRng(species.id);
    x.fillStyle = "rgba(255,255,255,0.7)";
    for (let i = 0; i < 18; i += 1) x.fillRect(rng() * W, rng() * H * 0.6, 1.2, 1.2);
  }
  x.lineWidth = Math.max(2, W * 0.03);
  x.strokeStyle = sil ? "#475569" : rar.hex;
  x.stroke();

  const s = W / 100;
  const st = Math.max(0, Math.min(3, stage));
  const grow = st === 3 ? 1 : st === 2 ? 0.75 : st === 1 ? 0.45 : 0.2;
  const baseY = H * 0.78;
  const cx = W / 2;
  const leaf = col(species.leafHex || "#4d8f3a");
  const pri = col(species.primaryHex);
  const sec = col(species.secondaryHex);

  // Vessel
  x.save();
  if (species.vessel === "wardian") {
    x.strokeStyle = sil ? "#334155" : "#c9a24a";
    x.lineWidth = 1.6 * s;
    x.fillStyle = sil ? "rgba(30,41,59,0.6)" : "rgba(220,240,255,0.25)";
    x.beginPath();
    x.moveTo(cx - 26 * s, baseY);
    x.lineTo(cx - 26 * s, baseY - 50 * s);
    x.lineTo(cx, baseY - 66 * s);
    x.lineTo(cx + 26 * s, baseY - 50 * s);
    x.lineTo(cx + 26 * s, baseY);
    x.closePath();
    x.fill();
    x.stroke();
    x.fillStyle = sil ? "#334155" : "#b8913c";
    x.fillRect(cx - 30 * s, baseY, 60 * s, 8 * s);
  } else if (species.vessel === "orb") {
    x.fillStyle = sil ? "rgba(30,41,59,0.6)" : "rgba(200,230,255,0.2)";
    x.strokeStyle = sil ? "#334155" : "#c9a24a";
    x.lineWidth = 1.6 * s;
    x.beginPath();
    x.arc(cx, baseY - 14 * s, 24 * s, 0.25 * Math.PI, 0.75 * Math.PI, false);
    x.arc(cx, baseY - 14 * s, 24 * s, 0.75 * Math.PI, 2.25 * Math.PI, false);
    x.fill();
    x.stroke();
    x.fillStyle = sil ? "#334155" : "#b8913c";
    x.fillRect(cx - 14 * s, baseY + 8 * s, 28 * s, 5 * s);
  } else {
    const g = x.createLinearGradient(cx - 22 * s, 0, cx + 22 * s, 0);
    g.addColorStop(0, col("#9a4a2a"));
    g.addColorStop(0.5, col("#c96e43"));
    g.addColorStop(1, col("#8a3f22"));
    x.fillStyle = g;
    x.beginPath();
    x.moveTo(cx - 20 * s, baseY - 2 * s);
    x.lineTo(cx + 20 * s, baseY - 2 * s);
    x.lineTo(cx + 15 * s, baseY + 16 * s);
    x.lineTo(cx - 15 * s, baseY + 16 * s);
    x.closePath();
    x.fill();
    x.fillStyle = col("#b85d37");
    x.fillRect(cx - 23 * s, baseY - 6 * s, 46 * s, 6 * s);
  }
  x.restore();

  if (!sil && species.glowHex) {
    const halo = x.createRadialGradient(cx, baseY - 40 * s, 2, cx, baseY - 40 * s, 40 * s);
    halo.addColorStop(0, hexA(species.glowHex, 0.55));
    halo.addColorStop(1, hexA(species.glowHex, 0));
    x.fillStyle = halo;
    x.fillRect(0, 0, W, H);
  }

  const topY = baseY - 52 * s * grow;
  const drawStem = (tx, ty, w = 2.2) => {
    x.strokeStyle = leaf;
    x.lineWidth = w * s;
    x.lineCap = "round";
    x.beginPath();
    x.moveTo(cx, baseY - 4 * s);
    x.quadraticCurveTo(cx + 6 * s, (baseY + ty) / 2, tx, ty);
    x.stroke();
  };
  const leaves = (n, len, spread = 1.1) => {
    for (let i = 0; i < n; i += 1) {
      const a = -spread + (i / Math.max(1, n - 1)) * spread * 2;
      petal2d(x, cx, baseY - 4 * s, a, len * s * grow, 7 * s, leaf);
    }
  };
  if (st === 0) {
    x.fillStyle = col("#6b4426");
    x.beginPath();
    x.ellipse(cx, baseY - 4 * s, 5 * s, 3.5 * s, 0.3, 0, Math.PI * 2);
    x.fill();
    return;
  }
  if (st === 1) {
    drawStem(cx, baseY - 18 * s);
    petal2d(x, cx, baseY - 18 * s, -1.0, 12 * s, 6 * s, leaf);
    petal2d(x, cx, baseY - 18 * s, 1.0, 12 * s, 6 * s, leaf);
    return;
  }
  const radial = (px, py, n, len, wid, fill, rot = 0) => {
    for (let i = 0; i < n; i += 1) petal2d(x, px, py, rot + (i / n) * Math.PI * 2, len, wid, fill);
  };
  const dot = (px, py, r, fill) => {
    x.fillStyle = fill;
    x.beginPath();
    x.arc(px, py, r, 0, Math.PI * 2);
    x.fill();
  };
  const bud2 = st === 2;
  switch (species.shape) {
    case "daisy":
    case "star":
    case "cup":
    case "pom":
    case "lotus":
    default: {
      leaves(3, 26, 1.2);
      drawStem(cx, topY);
      if (bud2) {
        petal2d(x, cx, topY + 4 * s, 0, 14 * s, 6 * s, pri);
        break;
      }
      const shape = species.shape;
      if (shape === "daisy") {
        radial(cx, topY, species.petalCount || 14, 16 * s, 3 * s, pri);
        dot(cx, topY, 6 * s, sec);
      } else if (shape === "star") {
        radial(cx, topY, Math.max(5, species.petalCount || 5), 18 * s, 6 * s, pri, 0.3);
        radial(cx, topY, 14, 8 * s, 1.2 * s, sec);
        dot(cx, topY, 3.5 * s, sec);
      } else if (shape === "cup") {
        for (let i = -2; i <= 2; i += 1) petal2d(x, cx, topY + 8 * s, i * 0.35, 20 * s, 8 * s, i % 2 ? sec : pri);
        petal2d(x, cx, topY + 8 * s, 0, 22 * s, 9 * s, pri);
      } else if (shape === "pom") {
        for (let r = 0; r < 4; r += 1) radial(cx, topY, 10, (16 - r * 3.4) * s, 5 * s, r % 2 ? sec : pri, r * 0.3);
      } else if (shape === "lotus") {
        for (let i = -3; i <= 3; i += 1) petal2d(x, cx, topY + 8 * s, i * 0.32, 22 * s, 6 * s, i % 2 ? pri : sec);
        x.fillStyle = leaf;
        x.beginPath();
        x.ellipse(cx - 18 * s, baseY - 6 * s, 14 * s, 3 * s, 0, 0, Math.PI * 2);
        x.fill();
      } else {
        radial(cx, topY, 6, 14 * s, 6 * s, pri);
        dot(cx, topY, 4 * s, sec);
      }
      break;
    }
    case "bell": {
      leaves(3, 22);
      x.strokeStyle = leaf;
      x.lineWidth = 2.2 * s;
      x.beginPath();
      x.moveTo(cx, baseY - 4 * s);
      x.quadraticCurveTo(cx, topY - 6 * s, cx + 22 * s, topY + 4 * s);
      x.stroke();
      for (let i = 0; i < 3; i += 1) {
        const bx = cx + (4 + i * 8) * s;
        const by = topY + (2 + i * 4) * s;
        x.fillStyle = i % 2 ? sec : pri;
        x.beginPath();
        x.moveTo(bx - 3 * s, by);
        x.quadraticCurveTo(bx - 7 * s, by + 10 * s, bx - 6 * s, by + 13 * s);
        x.lineTo(bx + 6 * s, by + 13 * s);
        x.quadraticCurveTo(bx + 7 * s, by + 10 * s, bx + 3 * s, by);
        x.closePath();
        x.fill();
      }
      break;
    }
    case "spike": {
      leaves(4, 22, 0.8);
      drawStem(cx, topY - 6 * s, 1.8);
      for (let i = 0; i < 9; i += 1) dot(cx + (i % 2 ? 3 : -3) * s, topY + i * 3.8 * s, (4 - i * 0.2) * s, i % 3 === 0 ? sec : pri);
      break;
    }
    case "rosette":
    case "succulent": {
      const fat = species.shape === "succulent" ? 10 : 7;
      for (let r = 0; r < 3; r += 1) radial(cx, baseY - 10 * s, 8, (26 - r * 7) * s * grow, fat * s, r % 2 ? sec : pri, r * 0.4 + Math.PI);
      for (let r = 0; r < 2; r += 1) radial(cx, baseY - 10 * s, 6, (22 - r * 8) * s * grow, fat * 0.8 * s, r ? pri : leaf, r * 0.5);
      break;
    }
    case "fern": {
      x.strokeStyle = leaf;
      x.lineWidth = 1.6 * s;
      for (let f = 0; f < 6; f += 1) {
        const a = -1.2 + f * 0.48;
        const ex = cx + Math.sin(a) * 38 * s * grow;
        const ey = baseY - Math.cos(a) * 40 * s * grow;
        x.beginPath();
        x.moveTo(cx, baseY - 4 * s);
        x.quadraticCurveTo(cx + Math.sin(a) * 18 * s, ey - 6 * s, ex, ey);
        x.stroke();
        for (let k = 1; k < 7; k += 1) {
          const t = k / 7;
          const px = cx + (ex - cx) * t;
          const py = baseY - 4 * s + (ey - baseY) * t - Math.sin(t * Math.PI) * 6 * s;
          petal2d(x, px, py, a - 1.2, 7 * s * (1 - t * 0.4), 2.5 * s, pri);
          petal2d(x, px, py, a + 1.2, 7 * s * (1 - t * 0.4), 2.5 * s, pri);
        }
      }
      break;
    }
    case "vine": {
      x.strokeStyle = col("#8b5e3c");
      x.lineWidth = 1.5 * s;
      x.beginPath();
      x.moveTo(cx, baseY);
      x.lineTo(cx, topY - 8 * s);
      x.stroke();
      x.strokeStyle = leaf;
      x.lineWidth = 2 * s;
      x.beginPath();
      for (let i = 0; i <= 30; i += 1) {
        const t = i / 30;
        const px = cx + Math.sin(t * 16) * 6 * s;
        const py = baseY - t * (baseY - topY + 6 * s);
        if (i === 0) x.moveTo(px, py);
        else x.lineTo(px, py);
      }
      x.stroke();
      for (let i = 1; i < 7; i += 1) petal2d(x, cx + (i % 2 ? 8 : -8) * s, baseY - i * 7 * s * grow, i % 2 ? 1.2 : -1.2, 9 * s, 5 * s, leaf);
      if (!bud2) for (let i = 0; i < 2; i += 1) radial(cx + (i ? 10 : -10) * s, topY + i * 10 * s, 5, 7 * s, 4 * s, pri);
      break;
    }
    case "moss": {
      for (let i = 0; i < 5; i += 1) dot(cx + (i - 2) * 7 * s, baseY - 8 * s - (i % 2) * 3 * s, 10 * s, i % 2 ? pri : leaf);
      if (!bud2) {
        x.strokeStyle = sec;
        x.lineWidth = 1 * s;
        for (let i = 0; i < 7; i += 1) {
          const px = cx + (i - 3) * 5 * s;
          x.beginPath();
          x.moveTo(px, baseY - 14 * s);
          x.lineTo(px + 1 * s, baseY - 28 * s);
          x.stroke();
          dot(px + 1 * s, baseY - 29 * s, 1.8 * s, sec);
        }
      }
      break;
    }
    case "bamboo": {
      for (let k = 0; k < 3; k += 1) {
        const bx = cx + (k - 1) * 9 * s;
        const h = (55 - k * 8) * s * grow;
        x.fillStyle = k % 2 ? sec : pri;
        x.fillRect(bx - 2.5 * s, baseY - h, 5 * s, h);
        x.fillStyle = col("#3f5f1a");
        for (let n = 1; n < 5; n += 1) x.fillRect(bx - 3 * s, baseY - (h * n) / 5, 6 * s, 1.2 * s);
        petal2d(x, bx, baseY - h, -0.9, 14 * s, 3 * s, leaf);
        petal2d(x, bx, baseY - h * 0.8, 1.0, 14 * s, 3 * s, leaf);
      }
      break;
    }
    case "fruit": {
      leaves(5, 24, 1.3);
      drawStem(cx, topY);
      for (let i = 0; i < 4; i += 1) {
        const fx = cx + (i - 1.5) * 10 * s;
        const fy = topY + 10 * s + (i % 2) * 8 * s;
        if (!bud2) {
          dot(fx, fy, 5.5 * s, pri);
          dot(fx - 1.6 * s, fy - 1.6 * s, 1.6 * s, sil ? "#1e293b" : "rgba(255,255,255,0.6)");
        } else radial(fx, fy, 5, 4 * s, 2 * s, sec);
      }
      break;
    }
    case "orchid": {
      for (let i = 0; i < 2; i += 1) petal2d(x, cx, baseY - 4 * s, i ? 1.3 : -1.3, 24 * s, 7 * s, leaf);
      x.strokeStyle = leaf;
      x.lineWidth = 1.8 * s;
      x.beginPath();
      x.moveTo(cx, baseY - 4 * s);
      x.quadraticCurveTo(cx - 4 * s, topY - 8 * s, cx + 18 * s, topY);
      x.stroke();
      if (!bud2) {
        for (let i = 0; i < 2; i += 1) {
          const fx = cx + (4 + i * 12) * s;
          const fy = topY + (-4 + i * 8) * s;
          radial(fx, fy, 5, 11 * s, 6 * s, pri, 0.3);
          dot(fx, fy + 3 * s, 3.5 * s, sec);
        }
      }
      break;
    }
    case "mushroom": {
      for (let i = 0; i < 3; i += 1) {
        const mx = cx + (i - 1) * 14 * s;
        const h = (i === 1 ? 36 : 20) * s * grow;
        const r = (i === 1 ? 15 : 9) * s * grow;
        x.fillStyle = sec;
        x.fillRect(mx - r * 0.18, baseY - h, r * 0.36, h);
        x.fillStyle = pri;
        x.beginPath();
        x.ellipse(mx, baseY - h, r, r * 0.6, 0, Math.PI, 0);
        x.fill();
      }
      break;
    }
    case "pitcher": {
      leaves(3, 20, 1.3);
      for (let i = 0; i < 2; i += 1) {
        const px = cx + (i ? 14 : -14) * s;
        const py = baseY - 30 * s * grow;
        x.fillStyle = pri;
        x.beginPath();
        x.moveTo(px - 5 * s, py);
        x.quadraticCurveTo(px - 9 * s, py + 22 * s, px, py + 24 * s);
        x.quadraticCurveTo(px + 9 * s, py + 22 * s, px + 5 * s, py);
        x.closePath();
        x.fill();
        x.fillStyle = sec;
        x.fillRect(px - 6 * s, py - 1.5 * s, 12 * s, 3 * s);
      }
      break;
    }
    case "tree": {
      x.fillStyle = col("#6b4426");
      x.fillRect(cx - 3 * s, topY + 10 * s, 6 * s, baseY - topY - 10 * s);
      for (let i = 0; i < 5; i += 1) dot(cx + Math.cos(i * 1.26) * 12 * s, topY + 4 * s + Math.sin(i * 1.26) * 8 * s, 12 * s * grow, leaf);
      if (!bud2) for (let i = 0; i < 7; i += 1) dot(cx + Math.cos(i * 2.1) * 14 * s, topY + 4 * s + Math.sin(i * 1.7) * 10 * s, 2.6 * s, pri);
      break;
    }
  }
  if (sil) {
    x.fillStyle = "#94a3b8";
    x.font = `900 ${Math.round(18 * s)}px system-ui, sans-serif`;
    x.textAlign = "center";
    x.textBaseline = "middle";
    x.fillText("???", cx, H * 0.42);
  }
}

/** Foil seed packet icon. */
export function drawSeedPacketIcon(canvas, tier = "meadow") {
  if (!canvas) return;
  const p = SEED_PACKETS[tier] || SEED_PACKETS.meadow;
  const x = canvas.getContext("2d");
  const W = canvas.width;
  const H = canvas.height;
  x.clearRect(0, 0, W, H);
  const pw = W * 0.7;
  const ph = H * 0.84;
  const px = (W - pw) / 2;
  const py = H * 0.1;
  const g = x.createLinearGradient(px, py, px + pw, py + ph);
  g.addColorStop(0, p.foilHex);
  g.addColorStop(0.45, p.hex);
  g.addColorStop(0.55, p.foilHex);
  g.addColorStop(1, p.hex);
  x.fillStyle = g;
  x.beginPath();
  // Crimped zig-zag top
  const teeth = 7;
  x.moveTo(px, py + ph * 0.08);
  for (let i = 0; i <= teeth; i += 1) {
    const tx = px + (pw * i) / teeth;
    x.lineTo(tx, i % 2 ? py : py + ph * 0.08);
  }
  x.lineTo(px + pw, py + ph - 6);
  x.quadraticCurveTo(px + pw, py + ph, px + pw - 6, py + ph);
  x.lineTo(px + 6, py + ph);
  x.quadraticCurveTo(px, py + ph, px, py + ph - 6);
  x.closePath();
  x.fill();
  x.strokeStyle = "rgba(20,20,30,0.55)";
  x.lineWidth = Math.max(1, W * 0.025);
  x.stroke();
  // Shine
  x.fillStyle = "rgba(255,255,255,0.35)";
  x.beginPath();
  x.moveTo(px + pw * 0.12, py + ph * 0.15);
  x.lineTo(px + pw * 0.28, py + ph * 0.15);
  x.lineTo(px + pw * 0.12, py + ph * 0.8);
  x.closePath();
  x.fill();
  // Emblem window
  const ex = W / 2;
  const ey = py + ph * 0.5;
  const er = pw * 0.26;
  x.fillStyle = "rgba(255,250,235,0.92)";
  x.beginPath();
  x.arc(ex, ey, er, 0, Math.PI * 2);
  x.fill();
  const flowerCol = tier === "celestial" ? "#8b5cf6" : tier === "cloudforest" ? "#14b8a6" : tier === "hybrid" ? "#ec4899" : "#65a30d";
  for (let i = 0; i < 5; i += 1) petal2d(x, ex, ey, (i / 5) * Math.PI * 2, er * 0.85, er * 0.32, flowerCol);
  x.fillStyle = "#facc15";
  x.beginPath();
  x.arc(ex, ey, er * 0.24, 0, Math.PI * 2);
  x.fill();
  if (tier === "celestial") {
    x.fillStyle = "#fde68a";
    for (let i = 0; i < 4; i += 1) x.fillRect(px + pw * (0.2 + i * 0.2), py + ph * (0.22 + (i % 2) * 0.55), 2, 2);
  }
  // Label band
  x.fillStyle = "rgba(15,23,42,0.75)";
  x.fillRect(px + 2, py + ph * 0.8, pw - 4, ph * 0.12);
}
