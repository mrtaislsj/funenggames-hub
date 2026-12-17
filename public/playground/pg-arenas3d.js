// Class Playground - 512x512 Multi-Octave FBM PBR Material Bank, Parametric Props & 12 High-Craft 3D Arenas
// Zero crude primitives, world-space box UVs (applyWorldBoxUVs), InstancedMesh batching,
// multi-layered exterior horizons blended into FogExp2, and continuous idle environmental animations.
// Strictly ZERO emojis, ZERO SVG, and ZERO external trademarked game references.

import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { PG_ARENA_HALF, PLAYGROUND_ARENA_BY_ID } from "./pg-modes.js";
import {
  WIND_TIME_UNIFORM,
  createAmbientFlock,
  createBiomeParticleSystem,
  createFlamePlume,
  createGroundLightPool,
  createGroundMistLayer,
  createMacroVariedGroundMaterial,
  createSteamPlume,
  enhanceMoltenLavaMaterial,
  enhanceWaterMaterial,
  getGlowOrbTexture,
  getSmokePuffTexture
} from "./pg-arena-fx.js";
import {
  buildUpgradedExteriorHorizon,
  buildUpgradedSplineTree,
  buildUpgradedStoneArchway,
  buildUpgradedTieredFountain,
  getHeraldicPennantTexture
} from "./pg-arena-props.js";
import { attachPlaygroundStyleShader } from "./pg-render-styles.js";
import { floorLabelFromY } from "./pg-interiors3d.js";
import {
  addAmphoraBazaarCluster,
  addArcheryRange,
  addBlacksmithForgeProps,
  addCampfireRing,
  addClockworkStreetLamp,
  addCrystalToadstoolCluster,
  addFlowerPergola,
  addGothicMemorialCryptlet,
  addHeroStatueMonument,
  addLogChoppingStation,
  addNordicFishRack,
  addParkGazebo,
  addSupplyWagon,
  addWayfinderSignpost,
  addWishingWell
} from "./pg-world-assets.js";
import {
  buildCanopyVillage,
  buildCobblestoneSquare,
  buildFrontierMonastery,
  buildRiverbankPasture,
  buildTwilightAbbey,
  buildVolcanicJungle
} from "./pg-arenas-world-a.js";
import {
  buildClockworkCourtyard,
  buildFrostfjordHarbor,
  buildStarlightGlade,
  buildSunstoneOasis,
  buildWhitestoneCitadel,
  buildWillowManor
} from "./pg-arenas-world-b.js";

export { WIND_TIME_UNIFORM };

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
  cobble: { metalness: 0.04, roughness: 0.68, bumpScale: 0.9, kind: "wet_stone", physical: { clearcoat: 0.36, clearcoatRoughness: 0.34 } },
  limestone: { metalness: 0.02, roughness: 0.72, bumpScale: 0.65, kind: "stone" },
  whiteLimestone: { metalness: 0.03, roughness: 0.58, bumpScale: 0.55, kind: "wet_stone", physical: { clearcoat: 0.25, clearcoatRoughness: 0.38 } },
  charredAshlar: { metalness: 0.03, roughness: 0.86, bumpScale: 1.05, kind: "stone" },
  manorStone: { metalness: 0.03, roughness: 0.8, bumpScale: 0.9, kind: "stone" },
  sandstone: { metalness: 0.02, roughness: 0.78, bumpScale: 0.85, kind: "stone" },
  basalt: { metalness: 0.05, roughness: 0.72, bumpScale: 1.2, kind: "basalt", physical: { clearcoat: 0.48, clearcoatRoughness: 0.26 } },
  meadowGrass: { metalness: 0, roughness: 0.86, bumpScale: 0.7, kind: "foliage" },
  gladeMoss: { metalness: 0, roughness: 0.82, bumpScale: 0.85, kind: "foliage", physical: { sheen: 0.45, sheenRoughness: 0.5, sheenColor: 0x38bdf8 } },
  jungleSand: { metalness: 0, roughness: 0.88, bumpScale: 0.8, kind: "sand" },
  desertSand: { metalness: 0, roughness: 0.82, bumpScale: 0.75, kind: "sand", physical: { sheen: 0.35, sheenRoughness: 0.6, sheenColor: 0xfde68a } },
  alpineSnow: { metalness: 0.02, roughness: 0.52, bumpScale: 0.45, kind: "snow", physical: { sheen: 0.82, sheenRoughness: 0.38, sheenColor: 0xe0f2fe, clearcoat: 0.22, clearcoatRoughness: 0.35 } },
  timberPlank: { metalness: 0.03, roughness: 0.72, bumpScale: 0.75, kind: "wood" },
  nordicTimber: { metalness: 0.03, roughness: 0.74, bumpScale: 0.8, kind: "wood" },
  oakBark: { metalness: 0, roughness: 0.9, bumpScale: 1.25, kind: "wood" },
  palmBark: { metalness: 0, roughness: 0.88, bumpScale: 1.2, kind: "wood" },
  topiaryHedge: { metalness: 0, roughness: 0.82, bumpScale: 1.1, kind: "foliage" },
  terracotta: { metalness: 0.03, roughness: 0.68, bumpScale: 0.7, kind: "wet_stone", physical: { clearcoat: 0.32, clearcoatRoughness: 0.36 } },
  marble: { metalness: 0.08, roughness: 0.18, bumpScale: 0.24, kind: "marble", physical: { clearcoat: 0.88, clearcoatRoughness: 0.09, reflectivity: 0.95 } },
  wroughtIron: { metalness: 0.82, roughness: 0.34, bumpScale: 0.48, kind: "metal", physical: { anisotropy: 0.55, clearcoat: 0.2 } },
  brass: { metalness: 0.91, roughness: 0.24, bumpScale: 0.36, normalScale: 0.7, kind: "metal", physical: { anisotropy: 0.72, clearcoat: 0.38, clearcoatRoughness: 0.16 } },
  stripedWarm: { metalness: 0, roughness: 0.82, bumpScale: 0.3, normalScale: 0.55, kind: "cloth", physical: { sheen: 0.88, sheenRoughness: 0.42, sheenColor: 0xfef3c7 } },
  stripedCool: { metalness: 0, roughness: 0.82, bumpScale: 0.3, normalScale: 0.55, kind: "cloth", physical: { sheen: 0.88, sheenRoughness: 0.42, sheenColor: 0xe0f2fe } },
  lavaCrust: { metalness: 0.06, roughness: 0.74, bumpScale: 1.1, normalScale: 1.35, emissive: 0xff5500, emissiveIntensity: 1.95, kind: "lava" },
  glacierIce: { metalness: 0.08, roughness: 0.09, bumpScale: 0.45, normalScale: 0.95, kind: "ice", physical: { clearcoat: 0.94, clearcoatRoughness: 0.08, iridescence: 0.62, iridescenceIOR: 1.33, reflectivity: 0.96, transparent: true, opacity: 0.93 } },
  mudSludge: { metalness: 0.04, roughness: 0.42, bumpScale: 0.85, normalScale: 1.15, kind: "wet_stone", physical: { clearcoat: 0.75, clearcoatRoughness: 0.2 } },
  riverbedPebble: { metalness: 0.03, roughness: 0.48, bumpScale: 0.95, normalScale: 1.25, kind: "wet_stone", physical: { clearcoat: 0.65, clearcoatRoughness: 0.22 } },
  bazaarCarpet: { metalness: 0.02, roughness: 0.84, bumpScale: 0.35, normalScale: 0.65, kind: "cloth", physical: { sheen: 0.92, sheenRoughness: 0.38, sheenColor: 0xfde68a } },
  copperVerdigris: { metalness: 0.58, roughness: 0.42, bumpScale: 0.45, normalScale: 0.75, kind: "metal", physical: { anisotropy: 0.48, clearcoat: 0.28 } },
  craggyRock: { metalness: 0.03, roughness: 0.84, bumpScale: 1.15, normalScale: 1.35, kind: "stone" }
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
  let mat;
  if (name === "glacierIce" || name === "marble") {
    mat = new THREE.MeshPhysicalMaterial({
      ...matOpts,
      clearcoat: name === "glacierIce" ? 0.92 : 0.82,
      clearcoatRoughness: 0.1,
      ...(name === "glacierIce" ? { transparent: true, opacity: 0.93 } : {})
    });
  } else {
    mat = new THREE.MeshStandardMaterial(matOpts);
  }
  mat.userData.shared = true;
  mat.userData.pgSurfaceKind = props.kind || "stone";
  attachPlaygroundStyleShader(mat, { isFoliage: props.kind === "foliage" });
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

export function createAnimatedWaterMaterial({
  colorHex = "#2d8fa8",
  opacity = 0.84,
  repeat = 4,
  foamTint = "#dcf8ff",
  deepTint = "#0e3b52",
  waveAmp = 0.032
} = {}) {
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
    bumpScale: 0.18,
    roughness: 0.09,
    metalness: 0.08,
    clearcoat: 0.92,
    clearcoatRoughness: 0.08,
    reflectivity: 0.96,
    transparent: true,
    opacity,
    envMapIntensity: 1.68
  });
  return enhanceWaterMaterial(mat, { foamTint, deepTint, waveAmp });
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

export function makeBeveledBoxGeo(w, h, d, bevel = 0.04, metersPerTile = 1.8) {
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

export function makeTaperedCurveTrunkGeo(pts, rBottom = 0.34, rTop = 0.1, radialSeg = 10, tubularSeg = 14) {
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

export function makeDisplacedBoulderGeo(seed = 1, rx = 1, ry = 0.75, rz = 0.9, detail = 2) {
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
  const nonIdx = (g.index ? g.toNonIndexed() : g);
  g.dispose();
  nonIdx.computeVertexNormals();
  return applyWorldBoxUVs(nonIdx, 1.5);
}

export function makeSmoothFoliageGeo(seed = 1, rx = 1, ry = 0.78, rz = 1, widthSeg = 22, heightSeg = 15) {
  const g = new THREE.SphereGeometry(1, widthSeg, heightSeg);
  const n = makeValueNoise(seed * 37 + 19, 16);
  const pos = g.attributes.position;
  const uv = g.attributes.uv;
  const v = new THREE.Vector3();
  const tileU = Math.max(1, Math.round(rx * 1.8));
  const tileV = Math.max(1, Math.round(ry * 1.6));
  for (let i = 0; i < pos.count; i += 1) {
    v.fromBufferAttribute(pos, i);
    // Quantize lookup so UV-seam vertices share identical 3D displacement with zero seam crack
    const qx = Math.round(v.x * 1000) / 1000;
    const qy = Math.round(v.y * 1000) / 1000;
    const qz = Math.round(v.z * 1000) / 1000;
    const puff = 0.86 + fbm(n, qx * 1.65 + 4.2, qz * 1.65 + qy * 1.15 + 4.2, 3) * 0.24;
    v.multiplyScalar(puff);
    v.x *= rx;
    v.y *= ry;
    v.z *= rz;
    if (v.y < -ry * 0.58) {
      v.y = -ry * 0.58 + (v.y + ry * 0.58) * 0.35;
    }
    pos.setXYZ(i, v.x, v.y, v.z);
    uv.setXY(i, uv.getX(i) * tileU, uv.getY(i) * tileV);
  }
  g.computeVertexNormals();
  return g;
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
    const merged = mergeGeometries([(shaft.index ? shaft.toNonIndexed() : shaft), (cone.index ? cone.toNonIndexed() : cone)], false);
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

export function buildTieredFountain(opts = {}) {
  return buildUpgradedTieredFountain(opts);
}

export function buildStoneArchway(opts = {}) {
  return buildUpgradedStoneArchway(opts);
}

export function buildSplineTree(opts = {}) {
  return buildUpgradedSplineTree(opts);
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

export function buildExteriorHorizon(opts = {}) {
  return buildUpgradedExteriorHorizon(opts);
}

/* ========================================================================= */
/* Arena Builder, AABB Sliding Colliders & Platform Elevation                */
/* ========================================================================= */

class ArenaBuilder {
  constructor(arenaId) {
    this.meta = PLAYGROUND_ARENA_BY_ID[arenaId];
    this.arenaHalf = this.meta?.boundsHalf || PG_ARENA_HALF;
    this.rootGroup = new THREE.Group();
    this.overworldGroup = new THREE.Group();
    this.connectorGroup = new THREE.Group();
    this.basementRoot = new THREE.Group();
    this.basementRoot.visible = false;
    this.rootGroup.add(this.overworldGroup, this.connectorGroup, this.basementRoot);
    // All standard b.group.add(...) calls populate overworldGroup automatically
    this.group = this.overworldGroup;

    this.colliders = []; // { minX, maxX, minZ, maxZ, minY, maxY, disabled }
    this.platforms = []; // { minX, maxX, minZ, maxZ, topY, rampAxis?, y0?, y1?, holes? }
    this.depthZones = []; // (x, z) => number | null
    this.effectZones = []; // (x, y, z, t) => patch | null
    this.weatherFn = null; // (t) => weatherPatch | null
    this.surfaceZones = []; // { minX, maxX, minZ, maxZ, surface, yRef? }
    this.coverZones = []; // { x, z, r }
    this.foliageZones = []; // { x, z, r }
    this.cutawayVolumes = []; // { minX, maxX, minZ, maxZ, layers: [{ floorY, group }] }
    this.cullClusters = []; // { group, x, y, z, radius }
    this.trapdoorBeacons = []; // { x, y, z }
    this.interactables = []; // { x, y, z, radius, kind, getLabel, onTrigger }
    this.minimapWalls = []; // { floor, minX, maxX, minZ, maxZ }
    this.minimapMarkers = []; // { floor, x, z, kind }
    this.pendingWorldSfx = "";
    this.animators = [];
    this.instancedBuckets = new Map();
    this.disposables = [];
  }

  track(obj) {
    this.disposables.push(obj);
    return obj;
  }

  mat(name, extra = null) {
    return getArenaMaterial(name, extra);
  }

  makeBeveledBox(w, h, d, bevel = 0.04, meters = 1.6) {
    return makeBeveledBoxGeo(w, h, d, bevel, meters);
  }

  applyUVs(geo, meters = 1.6) {
    return applyWorldBoxUVs(geo, meters);
  }

  queueSfx(kind) {
    this.pendingWorldSfx = kind;
  }

  registerBasementGroup(grp) {
    this.basementRoot.add(grp);
    return grp;
  }

  registerCutawayVolume(vol) {
    this.cutawayVolumes.push(vol);
  }

  registerCullCluster(group, x, y, z, radius = 48) {
    this.cullClusters.push({ group, x, y, z, radius });
  }

  registerTrapdoorBeacon(x, y, z) {
    this.trapdoorBeacons.push({ x, y, z });
  }

  addInteractable(spec) {
    this.interactables.push(spec);
    return spec;
  }

  addMinimapMarker(floor, x, z, kind) {
    this.minimapMarkers.push({ floor: floor || "1F", x, z, kind });
  }

  addCollider(cx, cz, hw, hd, maxY = 4, minY = -0.5) {
    const col = { minX: cx - hw, maxX: cx + hw, minZ: cz - hd, maxZ: cz + hd, minY, maxY, disabled: false };
    this.colliders.push(col);
    if (hw >= 0.45 || hd >= 0.45) {
      this.minimapWalls.push({ floor: floorLabelFromY(minY + 0.3), minX: col.minX, maxX: col.maxX, minZ: col.minZ, maxZ: col.maxZ });
    }
    return col;
  }

  addFloorCollider(cx, cz, hw, hd, minY = 0, maxY = 3.9, floorLabel = "1F", { minimap = true } = {}) {
    const col = { minX: cx - hw, maxX: cx + hw, minZ: cz - hd, maxZ: cz + hd, minY, maxY, disabled: false };
    this.colliders.push(col);
    if (minimap) {
      this.minimapWalls.push({ floor: floorLabel, minX: col.minX, maxX: col.maxX, minZ: col.minZ, maxZ: col.maxZ });
    }
    return col;
  }

  addCover(x, z, r = 2.2) {
    this.coverZones.push({ x, z, r });
  }

  addFoliageZone(x, z, r = 2.2) {
    this.foliageZones.push({ x, z, r });
    this.coverZones.push({ x, z, r: Math.max(r, 2.2) });
  }

  addSurfaceZone(cx, cz, hw, hd, surface, yRef = null) {
    this.surfaceZones.push({ minX: cx - hw, maxX: cx + hw, minZ: cz - hd, maxZ: cz + hd, surface, yRef });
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

  addFlatPlatform(cx, cz, hw, hd, topY, surface = "timber", { holes = [] } = {}) {
    this.platforms.push({ minX: cx - hw, maxX: cx + hw, minZ: cz - hd, maxZ: cz + hd, topY, holes });
    this.addSurfaceZone(cx, cz, hw, hd, surface, topY);
  }

  addRamp(minX, maxX, minZ, maxZ, axis, y0, y1, surface = "timber") {
    this.platforms.push({ minX, maxX, minZ, maxZ, rampAxis: axis, y0, y1 });
    this.addSurfaceZone((minX + maxX) * 0.5, (minZ + maxZ) * 0.5, (maxX - minX) * 0.5, (maxZ - minZ) * 0.5, surface, (y0 + y1) * 0.5);
  }

  addRadialHill(cx, cz, innerR, outerR, topY, surface = "cobblestone") {
    this.platforms.push({
      minX: cx - outerR,
      maxX: cx + outerR,
      minZ: cz - outerR,
      maxZ: cz + outerR,
      radialHill: { cx, cz, innerR, outerR, topY }
    });
    this.addSurfaceZone(cx, cz, outerR, outerR, surface, topY * 0.5);
  }

  addBasementBoxWalls(grp, cx, cz, w, d, floorY = -4.2, height = 3.8, wallMatName = "manorStone", {
    lightHex = "#fbbf24", openNorth = false, openSouth = false, openWest = false, openEast = false
  } = {}) {
    const mat = getArenaMaterial(wallMatName);
    const t = 0.55;
    const midY = floorY + height * 0.5;
    const walls = [];
    if (!openNorth) walls.push([w, height, t, cx, midY, cz - d * 0.5]);
    if (!openSouth) walls.push([w, height, t, cx, midY, cz + d * 0.5]);
    if (!openWest) walls.push([t, height, d, cx - w * 0.5, midY, cz]);
    if (!openEast) walls.push([t, height, d, cx + w * 0.5, midY, cz]);
    for (const [ww, wh, wd, wx, wy, wz] of walls) {
      const m = new THREE.Mesh(this.track(this.makeBeveledBox(ww, wh, wd, 0.03, 1.8)), mat);
      m.position.set(wx, wy, wz);
      m.receiveShadow = true;
      grp.add(m);
      this.addFloorCollider(wx, wz, ww * 0.5, wd * 0.5, floorY, floorY + height, "B1", { minimap: true });
    }
    const glowMat = this.track(new THREE.MeshBasicMaterial({ color: new THREE.Color(lightHex) }));
    const sconceGeo = this.track(new THREE.SphereGeometry(0.18, 8, 6));
    const sconcePts = [
      [cx - w * 0.42, floorY + 2.3, cz - d * 0.32],
      [cx + w * 0.42, floorY + 2.3, cz - d * 0.32],
      [cx - w * 0.42, floorY + 2.3, cz + d * 0.32],
      [cx + w * 0.42, floorY + 2.3, cz + d * 0.32]
    ];
    for (const [sx, sy, sz] of sconcePts) {
      const orb = new THREE.Mesh(sconceGeo, glowMat);
      orb.position.set(sx, sy, sz);
      grp.add(orb);
    }
    const pLight = new THREE.PointLight(new THREE.Color(lightHex), 1.65, Math.max(w, d) * 0.9, 1.4);
    pLight.position.set(cx, floorY + height - 0.5, cz);
    grp.add(pLight);
  }

  populateRichEnvironment() {
    const id = this.meta?.id || "cobblestone_square";
    let seed = 1337;
    for (let i = 0; i < id.length; i += 1) seed = (Math.imul(seed, 31) + id.charCodeAt(i)) >>> 0;
    const rng = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296);

    const biomeTreeKind = {
      cobblestone_square: "oak",
      riverbank_pasture: "oak",
      twilight_abbey: "willow",
      frontier_monastery: "oak",
      volcanic_jungle: "palm",
      canopy_village: "oak",
      whitestone_citadel: "oak",
      sunstone_oasis: "palm",
      willow_manor: "willow",
      frostfjord_harbor: "pine",
      clockwork_courtyard: "oak",
      starlight_glade: "willow"
    }[id] || "oak";

    const isSnow = id === "frostfjord_harbor";
    const isDesert = id === "sunstone_oasis";
    const isVolcano = id === "volcanic_jungle";
    const isGothic = id === "twilight_abbey" || id === "willow_manor";
    const isGlade = id === "starlight_glade";
    const isNight = isGothic || isGlade;
    const isTown = id === "cobblestone_square" || id === "whitestone_citadel" || id === "clockwork_courtyard";
    const rockMat = getArenaMaterial(isVolcano ? "basalt" : isDesert ? "sandstone" : isNight ? "manorStone" : "craggyRock");

    const placed = [];
    const maxR = this.arenaHalf - 5.5;

    const isMarsh = id === "twilight_abbey";
    const getBaseY = (x, z) => {
      if (!isMarsh) return 0;
      let y = 0;
      for (const dzFn of this.depthZones) {
        const dy = dzFn(x, z);
        if (dy !== null && dy < y) y = dy;
      }
      return y;
    };

    const isSpotClear = (x, z, pad = 3.2, allowShallowBog = isMarsh) => {
      if (Math.abs(x) > maxR || Math.abs(z) > maxR) return false;
      if (Math.hypot(x, z) < 7.2) return false;
      for (const sp of this.meta?.spawns || []) {
        const sx = sp.x ?? sp[0] ?? 0;
        const sz = sp.z ?? sp[1] ?? 0;
        if (Math.hypot(x - sx, z - sz) < 4.6) return false;
      }
      if (!allowShallowBog) {
        for (const dzFn of this.depthZones) {
          const dy = dzFn(x, z);
          if (dy !== null && dy < -0.04) return false;
        }
      }
      for (const it of this.interactables) {
        if (Math.abs((it.y || 0)) < 1.5 && Math.hypot(x - it.x, z - it.z) < 4.8) return false;
      }
      for (const p of this.platforms) {
        if ((p.topY ?? 0) < -1.0) continue;
        if (x >= p.minX - 1.8 && x <= p.maxX + 1.8 && z >= p.minZ - 1.8 && z <= p.maxZ + 1.8) return false;
      }
      for (const c of this.colliders) {
        if (c.minY !== undefined && c.minY > 1.2) continue;
        if (c.maxY !== undefined && c.maxY < -0.5) continue;
        if (x >= c.minX - pad && x <= c.maxX + pad && z >= c.minZ - pad && z <= c.maxZ + pad) return false;
      }
      for (const q of placed) {
        if (Math.hypot(x - q.x, z - q.z) < pad + q.r) return false;
      }
      return true;
    };

    const tryPlaceFeature = (pad, fn) => {
      for (let k = 0; k < 45; k += 1) {
        const fx = (rng() * 2 - 1) * (maxR - 2);
        const fz = (rng() * 2 - 1) * (maxR - 2);
        if (isSpotClear(fx, fz, pad)) {
          fn(fx, fz, rng() * Math.PI * 2);
          placed.push({ x: fx, z: fz, r: pad });
          return true;
        }
      }
      return false;
    };

    // 1. Place 14–18 Signature Multi-Part Hero Landmarks tailored to each arena's biome!
    if (isTown || id === "frontier_monastery" || id === "riverbank_pasture") {
      tryPlaceFeature(4.2, (x, z) => addParkGazebo(this, x, z, { stoneMatName: id === "whitestone_citadel" ? "whiteLimestone" : "limestone" }));
      tryPlaceFeature(3.4, (x, z) => addWishingWell(this, x, z));
      tryPlaceFeature(3.4, (x, z, ry) => addHeroStatueMonument(this, x, z, ry));
      tryPlaceFeature(3.4, (x, z, ry) => addHeroStatueMonument(this, x, z, ry));
      tryPlaceFeature(3.6, (x, z, ry) => addSupplyWagon(this, x, z, ry, { covered: true, clothName: "stripedWarm" }));
      tryPlaceFeature(3.6, (x, z, ry) => addSupplyWagon(this, x, z, ry, { covered: false }));
      tryPlaceFeature(3.4, (x, z, ry) => addArcheryRange(this, x, z, ry));
      tryPlaceFeature(3.2, (x, z, ry) => addBlacksmithForgeProps(this, x, z, ry));
      tryPlaceFeature(3.6, (x, z, ry) => addFlowerPergola(this, x, z, ry));
      tryPlaceFeature(3.6, (x, z, ry) => addFlowerPergola(this, x, z, ry));
      tryPlaceFeature(3.0, (x, z, ry) => addLogChoppingStation(this, x, z, ry));
      tryPlaceFeature(2.8, (x, z, ry) => addAmphoraBazaarCluster(this, x, z, ry));
      if (id === "clockwork_courtyard") {
        for (let k = 0; k < 5; k += 1) tryPlaceFeature(2.4, (x, z, ry) => addClockworkStreetLamp(this, x, z, ry));
      }
    } else if (isDesert) {
      tryPlaceFeature(3.4, (x, z) => addWishingWell(this, x, z, { stoneMatName: "sandstone", roofMatName: "stripedWarm" }));
      tryPlaceFeature(3.4, (x, z, ry) => addHeroStatueMonument(this, x, z, ry, { stoneMatName: "sandstone", obelisk: true, glowHex: "#f59e0b" }));
      tryPlaceFeature(3.4, (x, z, ry) => addHeroStatueMonument(this, x, z, ry, { stoneMatName: "sandstone", obelisk: true, glowHex: "#38bdf8" }));
      for (let k = 0; k < 4; k += 1) tryPlaceFeature(3.2, (x, z, ry) => addAmphoraBazaarCluster(this, x, z, ry));
      for (let k = 0; k < 3; k += 1) tryPlaceFeature(3.6, (x, z, ry) => addSupplyWagon(this, x, z, ry, { covered: true, clothName: k % 2 ? "stripedCool" : "stripedWarm" }));
      tryPlaceFeature(3.4, (x, z) => addCampfireRing(this, x, z));
      tryPlaceFeature(3.2, (x, z, ry) => addArcheryRange(this, x, z, ry));
    } else if (isSnow) {
      for (let k = 0; k < 4; k += 1) tryPlaceFeature(3.2, (x, z, ry) => addNordicFishRack(this, x, z, ry));
      for (let k = 0; k < 3; k += 1) tryPlaceFeature(3.5, (x, z) => addCampfireRing(this, x, z, { snow: true }));
      for (let k = 0; k < 2; k += 1) tryPlaceFeature(3.0, (x, z, ry) => addLogChoppingStation(this, x, z, ry));
      tryPlaceFeature(3.6, (x, z, ry) => addSupplyWagon(this, x, z, ry, { covered: false }));
      tryPlaceFeature(3.2, (x, z, ry) => addBlacksmithForgeProps(this, x, z, ry));
      tryPlaceFeature(3.4, (x, z, ry) => addHeroStatueMonument(this, x, z, ry, { stoneMatName: "manorStone", obelisk: true, glowHex: "#38bdf8" }));
    } else if (isGothic) {
      for (let k = 0; k < 5; k += 1) tryPlaceFeature(3.0, (x, z, ry) => addGothicMemorialCryptlet(this, x, z, ry));
      tryPlaceFeature(3.4, (x, z) => addWishingWell(this, x, z, { stoneMatName: "manorStone", roofMatName: "nordicTimber" }));
      tryPlaceFeature(3.6, (x, z, ry) => addSupplyWagon(this, x, z, ry, { covered: false }));
      tryPlaceFeature(3.4, (x, z) => addCampfireRing(this, x, z));
      tryPlaceFeature(3.0, (x, z, ry) => addLogChoppingStation(this, x, z, ry));
      tryPlaceFeature(4.0, (x, z) => addParkGazebo(this, x, z, { stoneMatName: "manorStone", roofMatName: "manorStone" }));
    } else if (isVolcano) {
      for (let k = 0; k < 3; k += 1) tryPlaceFeature(3.4, (x, z) => addCampfireRing(this, x, z));
      for (let k = 0; k < 2; k += 1) tryPlaceFeature(3.4, (x, z, ry) => addHeroStatueMonument(this, x, z, ry, { stoneMatName: "basalt", obelisk: true, glowHex: "#f97316" }));
      for (let k = 0; k < 2; k += 1) tryPlaceFeature(3.0, (x, z, ry) => addLogChoppingStation(this, x, z, ry));
      for (let k = 0; k < 2; k += 1) tryPlaceFeature(3.0, (x, z, ry) => addAmphoraBazaarCluster(this, x, z, ry));
      tryPlaceFeature(3.2, (x, z, ry) => addArcheryRange(this, x, z, ry));
    } else if (isGlade || id === "canopy_village") {
      for (let k = 0; k < 6; k += 1) tryPlaceFeature(2.8, (x, z) => addCrystalToadstoolCluster(this, x, z, k + 1));
      for (let k = 0; k < 2; k += 1) tryPlaceFeature(3.6, (x, z, ry) => addFlowerPergola(this, x, z, ry));
      tryPlaceFeature(4.0, (x, z) => addParkGazebo(this, x, z, { stoneMatName: "marble", roofMatName: "gladeMoss" }));
      tryPlaceFeature(3.4, (x, z) => addCampfireRing(this, x, z));
      tryPlaceFeature(3.4, (x, z, ry) => addArcheryRange(this, x, z, ry));
    }

    // Add 4 Wooden Wayfinder Signposts near crossroads in every arena!
    for (let k = 0; k < 4; k += 1) {
      tryPlaceFeature(2.4, (x, z, ry) => addWayfinderSignpost(this, x, z, ry));
    }

    // 2. Fill remaining open plazas, courtyards & lanes with 56 varied trees, hedges, boulders, market stalls, crates & lamps!
    let placedCount = 0;
    for (let attempt = 0; attempt < 420 && placedCount < 56; attempt += 1) {
      const gx = (rng() * 2 - 1) * maxR;
      const gz = (rng() * 2 - 1) * maxR;
      const roll = rng();

      if (roll < 0.28) {
        if (!isSpotClear(gx, gz, 3.5)) continue;
        const by = getBaseY(gx, gz);
        const tKind = isGothic && rng() > 0.5 ? "dead" : biomeTreeKind;
        const tr = buildUpgradedSplineTree({ kind: tKind, seed: Math.floor(rng() * 9000), height: 4.8 + rng() * 2.3, snowCap: isSnow });
        tr.group.position.set(gx, by, gz);
        this.group.add(tr.group);
        this.addCollider(gx, gz, 0.65, 0.65, 4.6);
        this.addFoliageZone(gx, gz, 2.8);
        placed.push({ x: gx, z: gz, r: 3.3 });
        placedCount += 1;
      } else if (roll < 0.44) {
        if (!isSpotClear(gx, gz, 2.8, false)) continue;
        this.addBarrelCrateCluster(gx, gz, rng() * Math.PI * 2);
        placed.push({ x: gx, z: gz, r: 2.5 });
        placedCount += 1;
      } else if (roll < 0.60) {
        if (!isSpotClear(gx, gz, 3.0)) continue;
        const by = getBaseY(gx, gz);
        const bw = 1.5 + rng() * 1.4;
        const bh = 1.1 + rng() * 1.2;
        const bd = 1.4 + rng() * 1.3;
        const boulder = new THREE.Mesh(this.track(makeDisplacedBoulderGeo(attempt + 71, bw, bh, bd, 1)), rockMat);
        boulder.position.set(gx, by + bh * 0.44, gz);
        boulder.rotation.y = rng() * Math.PI * 2;
        boulder.castShadow = true;
        boulder.receiveShadow = true;
        this.group.add(boulder);
        this.addCollider(gx, gz, bw * 0.72, bd * 0.72, bh + 0.5);
        this.addCover(gx, gz, Math.max(bw, bd) + 1.2);
        placed.push({ x: gx, z: gz, r: 2.7 });
        placedCount += 1;
      } else if (roll < 0.75) {
        if (!isSpotClear(gx, gz, 3.4)) continue;
        if (!isDesert && !isVolcano && !isSnow) {
          this.addSculptedHedge(gx, gz, 3.4 + rng() * 2.2, 1.35, 1.4, { flowers: !isNight });
        } else if (isDesert) {
          addAmphoraBazaarCluster(this, gx, gz, rng() * Math.PI * 2);
        } else if (isSnow) {
          addNordicFishRack(this, gx, gz, rng() * Math.PI * 2);
        } else {
          addCrystalToadstoolCluster(this, gx, gz, attempt);
        }
        placed.push({ x: gx, z: gz, r: 3.0 });
        placedCount += 1;
      } else if (roll < 0.88) {
        if (!isSpotClear(gx, gz, 3.5)) continue;
        if (isTown || isDesert) {
          this.addMarketStall(gx, gz, rng() * Math.PI * 2, rng() > 0.5 ? "stripedWarm" : "stripedCool");
        } else if (isGlade) {
          addCrystalToadstoolCluster(this, gx, gz, attempt + 30);
        } else if (isGothic) {
          addGothicMemorialCryptlet(this, gx, gz, rng() * Math.PI * 2);
        } else {
          addLogChoppingStation(this, gx, gz, rng() * Math.PI * 2);
        }
        placed.push({ x: gx, z: gz, r: 3.2 });
        placedCount += 1;
      } else {
        if (!isSpotClear(gx, gz, 3.0)) continue;
        this.addLanternPost(gx, gz, { iron: isNight || isTown });
        placed.push({ x: gx, z: gz, r: 2.8 });
        placedCount += 1;
      }
    }

    // 3. Scatter 220 instanced low ground tufts / pebbles / wildflowers to break up any flat ground
    const tuftGeo = this.track(new THREE.ConeGeometry(0.18, 0.34, 5));
    tuftGeo.translate(0, 0.16, 0);
    const tuftColor = isSnow ? 0xe0f2fe : isDesert ? 0xd4a373 : isVolcano ? 0x57534e : isGlade ? 0x38bdf8 : isNight ? 0x2d4a3e : 0x4d7c3f;
    const tuftMat = this.track(new THREE.MeshStandardMaterial({
      color: tuftColor,
      roughness: 0.85,
      ...(isGlade ? { emissive: 0x0ea5e9, emissiveIntensity: 0.7 } : {})
    }));
    const dummy = new THREE.Object3D();
    for (let i = 0; i < 220; i += 1) {
      const tx = (rng() * 2 - 1) * (this.arenaHalf - 3);
      const tz = (rng() * 2 - 1) * (this.arenaHalf - 3);
      let blocked = false;
      for (const dzFn of this.depthZones) {
        const dy = dzFn(tx, tz);
        if (dy !== null && dy < -0.05) { blocked = true; break; }
      }
      if (blocked) continue;
      dummy.position.set(tx, 0, tz);
      dummy.rotation.set(0, rng() * Math.PI * 2, (rng() - 0.5) * 0.25);
      const sc = 0.65 + rng() * 0.95;
      dummy.scale.set(sc, sc * (0.7 + rng() * 0.6), sc);
      dummy.updateMatrix();
      this.addInstanced("autoGroundTufts", tuftGeo, tuftMat, dummy.matrix, { castShadow: false, receiveShadow: true });
    }
  }

  carveGroundBasins() {
    if (!this._groundMesh || !this.depthZones.length) return;
    const geo = this._groundMesh.geometry;
    const pos = geo.attributes.position;
    if (!pos) return;
    const baseTop = this._groundYTop ?? 0;
    let modified = false;
    for (let i = 0; i < pos.count; i += 1) {
      const vx = pos.getX(i);
      const vz = pos.getZ(i);
      let y = baseTop;
      for (const dzFn of this.depthZones) {
        const dy = dzFn(vx, vz);
        if (dy !== null && dy < y) y = dy;
      }
      if (y !== baseTop) {
        pos.setY(i, y - baseTop);
        modified = true;
      }
    }
    if (modified) {
      pos.needsUpdate = true;
      geo.computeVertexNormals();
    }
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

  buildGround(matName, { half = this.arenaHalf + 3, meters = 2.6, yTop = 0, warmHex = "#fff5d6", coolHex = "#cbd5e1", macroStrength = 0.16 } = {}) {
    const segs = 92;
    const planeGeo = new THREE.PlaneGeometry(half * 2, half * 2, segs, segs);
    planeGeo.rotateX(-Math.PI / 2);
    const pos = planeGeo.attributes.position;
    const uv = planeGeo.attributes.uv;
    const inv = 1 / Math.max(0.05, meters);
    for (let i = 0; i < pos.count; i += 1) {
      uv.setXY(i, pos.getX(i) * inv, pos.getZ(i) * inv);
    }
    this.track(planeGeo);
    const baseMat = getArenaMaterial(matName);
    const mat = macroStrength > 0
      ? createMacroVariedGroundMaterial(baseMat, { warmHex, coolHex, strength: macroStrength, track: (o) => this.track(o) })
      : baseMat;
    const mesh = new THREE.Mesh(planeGeo, mat);
    mesh.position.y = yTop;
    mesh.receiveShadow = true;
    this.group.add(mesh);

    // Sub-crust bedrock box safely below all river/fjord/ocean basins (-0.85m)
    const crustGeo = this.track(new THREE.BoxGeometry(half * 2, 0.5, half * 2));
    const crust = new THREE.Mesh(crustGeo, baseMat);
    crust.position.y = yTop - 1.1;
    this.group.add(crust);

    this._groundMesh = mesh;
    this._groundYTop = yTop;
    return mesh;
  }

  buildPerimeterWalls(matName, { height = 3.2, half = this.arenaHalf } = {}) {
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

  addSculptedHedge(x, z, w, h, d, { rotY = 0, curbMatName = "limestone", flowers = false } = {}) {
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
    const roseGeo = flowers ? this.track(new THREE.DodecahedronGeometry(0.085, 0)) : null;
    const roseMat = flowers ? this.track(new THREE.MeshStandardMaterial({ color: 0xf43f5e, roughness: 0.55 })) : null;
    for (let i = 0; i < lobeCount; i += 1) {
      const t = lobeCount === 1 ? 0 : (i / (lobeCount - 1) - 0.5) * (span - lobeR * 1.4);
      const lobe = new THREE.Mesh(this.track(makeSmoothFoliageGeo(Math.round(Math.abs(x * 13 + z * 7)) + i, lobeR * 1.15, 0.36, lobeR * 1.15, 16, 11)), hedgeMat);
      lobe.position.set(alongX ? t : 0, h - 0.02, alongX ? 0 : t);
      lobe.castShadow = true;
      grp.add(lobe);
      if (flowers) {
        for (const side of [-1, 1]) {
          const rose = new THREE.Mesh(roseGeo, roseMat);
          rose.position.set(
            alongX ? t + side * 0.18 : side * (w * 0.48),
            h * 0.62 + (i % 2) * 0.24,
            alongX ? side * (d * 0.48) : t + side * 0.18
          );
          grp.add(rose);
        }
      }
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
    const darkWood = getArenaMaterial("nordicTimber");
    const terracotta = getArenaMaterial("terracotta");
    const iron = getArenaMaterial("wroughtIron");
    const clothMat = getArenaMaterial(clothKind, { side: THREE.DoubleSide });

    const postGeo = this.track(makeBeveledBoxGeo(0.15, 2.45, 0.15, 0.02, 1.2));
    const braceGeo = this.track(makeBeveledBoxGeo(0.1, 0.58, 0.1, 0.015, 1.0));
    for (const sx of [-1.28, 1.28]) {
      for (const sz of [-0.78, 0.78]) {
        const p = new THREE.Mesh(postGeo, darkWood);
        p.position.set(sx, 1.22, sz);
        p.castShadow = true;
        grp.add(p);
      }
      const br = new THREE.Mesh(braceGeo, darkWood);
      br.position.set(sx * 0.84, 2.1, 0.78);
      br.rotation.z = sx > 0 ? 0.72 : -0.72;
      grp.add(br);
    }

    const counter = new THREE.Mesh(this.track(makeBeveledBoxGeo(2.68, 0.94, 0.96, 0.035, 1.4)), wood);
    counter.position.set(0, 0.47, 0.24);
    counter.castShadow = true;
    counter.receiveShadow = true;
    const counterTop = new THREE.Mesh(this.track(makeBeveledBoxGeo(2.84, 0.1, 1.1, 0.025, 1.4)), darkWood);
    counterTop.position.set(0, 0.96, 0.24);
    counterTop.castShadow = true;
    grp.add(counter, counterTop);

    // Stocked wooden display crates with stacked fruit pyramids & rolled cloth bolts
    const crateGeo = this.track(makeBeveledBoxGeo(0.64, 0.24, 0.54, 0.02, 1.0));
    const fruitGeo = this.track(new THREE.SphereGeometry(0.085, 8, 6));
    const boltGeo = this.track(new THREE.CylinderGeometry(0.085, 0.085, 0.48, 10).rotateX(Math.PI / 2));
    const goodsColors = [0xf59e0b, 0xdc2626, 0x65a30d];
    for (let cIdx = -1; cIdx <= 1; cIdx += 1) {
      const cx = cIdx * 0.78;
      const cr = new THREE.Mesh(crateGeo, wood);
      cr.position.set(cx, 1.11, 0.24);
      cr.rotation.x = 0.14;
      cr.castShadow = true;
      grp.add(cr);
      const goodMat = this.track(new THREE.MeshStandardMaterial({ color: goodsColors[cIdx + 1], roughness: 0.52 }));
      if (cIdx === 0) {
        // Rolled dyed textile bolts
        for (const ox of [-0.12, 0.12]) {
          const bolt = new THREE.Mesh(boltGeo, clothMat);
          bolt.position.set(cx + ox, 1.24, 0.24);
          grp.add(bolt);
        }
      } else {
        // Stacked pyramid of market apples / citrus
        for (const [fx, fy, fz] of [[-0.12, 1.2, 0.16], [0.12, 1.2, 0.16], [0, 1.2, 0.32], [0, 1.31, 0.22]]) {
          const fr = new THREE.Mesh(fruitGeo, goodMat);
          fr.position.set(cx + fx, fy, fz);
          grp.add(fr);
        }
      }
    }

    const jarPts = [[0, 0], [0.16, 0], [0.28, 0.28], [0.22, 0.56], [0.13, 0.68], [0.17, 0.76]].map(([a, b]) => new THREE.Vector2(a, b));
    const sideJar = new THREE.Mesh(this.track(applyWorldBoxUVs(new THREE.LatheGeometry(jarPts, 14), 0.9)), terracotta);
    sideJar.position.set(1.58, 0, 0.35);
    sideJar.castShadow = true;
    grp.add(sideJar);

    const lanternGlass = new THREE.Mesh(
      this.track(new THREE.CylinderGeometry(0.11, 0.09, 0.24, 6)),
      this.track(new THREE.MeshStandardMaterial({ color: 0xffebb3, emissive: 0xff9e2c, emissiveIntensity: 1.65 }))
    );
    lanternGlass.position.set(-1.28, 2.02, 0.92);
    const lanternCap = new THREE.Mesh(this.track(new THREE.ConeGeometry(0.15, 0.11, 6)), iron);
    lanternCap.position.set(-1.28, 2.18, 0.92);
    const halo = new THREE.Sprite(
      this.track(
        new THREE.SpriteMaterial({
          map: getGlowOrbTexture(),
          color: 0xffb347,
          transparent: true,
          opacity: 0.46,
          blending: THREE.AdditiveBlending,
          depthWrite: false
        })
      )
    );
    halo.position.copy(lanternGlass.position);
    halo.scale.set(0.78, 0.78, 1);
    grp.add(lanternGlass, lanternCap, halo);

    const awningGeo = applyWorldBoxUVs(new THREE.PlaneGeometry(3.08, 2.18, 10, 6), 1.2);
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
    const valance = new THREE.Mesh(this.track(makeBeveledBoxGeo(3.04, 0.24, 0.05, 0.015, 1.0)), clothMat);
    valance.position.set(0, 2.12, 1.02);
    grp.add(awning, valance);

    this.animators.push((_dt, t) => {
      const p = awningGeo.attributes.position;
      for (let i = 0; i < p.count; i += 1) {
        const x0 = p.getX(i);
        p.setY(i, baseY[i] + Math.sin(t * 2.4 + x0 * 2.2 + x) * 0.036);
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
    const plinth = new THREE.Mesh(this.track(new THREE.CylinderGeometry(0.5, 0.58, 0.2, 12)), stone);
    plinth.position.y = 0.1;
    plinth.receiveShadow = true;
    grp.add(plinth);

    const bowlPts = [[0.18, 0.18], [0.25, 0.56], [0.56, 0.72], [0.6, 0.92], [0.48, 0.92], [0.18, 0.64], [0, 0.64]].map(([a, b]) => new THREE.Vector2(a, b));
    const bowl = new THREE.Mesh(this.track(applyWorldBoxUVs(new THREE.LatheGeometry(bowlPts, 16), 1.0)), iron);
    bowl.castShadow = true;
    grp.add(bowl);

    // Forged wrought-iron cage ribs around the fire basket
    const ribGeo = this.track(makeBeveledBoxGeo(0.06, 0.34, 0.08, 0.01, 0.6));
    for (let r = 0; r < 6; r += 1) {
      const a = (r / 6) * Math.PI * 2;
      const rib = new THREE.Mesh(ribGeo, iron);
      rib.position.set(Math.cos(a) * 0.56, 0.88, Math.sin(a) * 0.56);
      rib.rotation.y = -a;
      grp.add(rib);
    }

    const emberMat = this.track(
      new THREE.MeshStandardMaterial({
        color: 0xff6b1a,
        emissive: 0xff5a00,
        emissiveIntensity: 1.95,
        roughness: 0.4
      })
    );
    const embers = new THREE.Mesh(this.track(new THREE.SphereGeometry(0.38, 10, 8)), emberMat);
    embers.scale.set(1, 0.42, 1);
    embers.position.y = 0.78;
    grp.add(embers);

    // Volumetric procedural shader flame + warm flickering ground light-pool decal
    const flame = createFlamePlume({ width: 0.82, height: 1.25, seed: x * 1.7 + z, track: (o) => this.track(o) });
    flame.position.y = 0.82;
    const lightPool = createGroundLightPool({ colorHex: "#ff8c24", radius: 2.6, opacity: 0.34, track: (o) => this.track(o) });
    grp.add(flame, lightPool.mesh);

    if (boostRing) {
      const warmRing = new THREE.Mesh(
        this.track(new THREE.RingGeometry(1.55, 1.78, 32).rotateX(-Math.PI / 2)),
        this.track(new THREE.MeshBasicMaterial({ color: 0xf59e0b, transparent: true, opacity: 0.54, side: THREE.DoubleSide }))
      );
      warmRing.position.y = 0.032;
      grp.add(warmRing);
      this.addEffectZone((px, py, pz) => {
        if (Math.hypot(px - x, pz - z) <= 1.85 && py < 0.8) {
          return { triggerBoost: true, boostMult: 1.4, boostDur: 2.8, label: "BONFIRE WARMTH BOOST", kind: "boost" };
        }
        return null;
      });
    }

    const sparkGeo = this.track(new THREE.OctahedronGeometry(0.038, 0));
    const sparks = [];
    for (let i = 0; i < 6; i += 1) {
      const sp = new THREE.Mesh(sparkGeo, emberMat);
      grp.add(sp);
      sparks.push({ mesh: sp, ph: i / 6, ang: i * 1.1 });
    }
    this.animators.push((_dt, t) => {
      const flick = Math.sin(t * 7.5 + x) * 0.5 + Math.cos(t * 11.2 + z) * 0.5;
      emberMat.emissiveIntensity = 1.75 + flick * 0.35;
      lightPool.mat.opacity = 0.3 + flick * 0.07;
      for (const s of sparks) {
        const u = (t * 0.82 + s.ph) % 1;
        s.mesh.position.set(Math.cos(t * 2.2 + s.ang) * (0.1 + u * 0.22), 0.88 + u * 1.55, Math.sin(t * 2.2 + s.ang) * (0.1 + u * 0.22));
        s.mesh.scale.setScalar(1 - u * 0.82);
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
    const base = new THREE.Mesh(this.track(new THREE.CylinderGeometry(0.24, 0.32, 0.4, 12)), stoneMat);
    base.position.y = 0.2;
    const collar = new THREE.Mesh(this.track(new THREE.TorusGeometry(0.11, 0.03, 6, 12).rotateX(Math.PI / 2)), postMat);
    collar.position.y = 0.42;
    const pole = new THREE.Mesh(this.track(new THREE.CylinderGeometry(0.062, 0.095, height - 0.5, 10)), postMat);
    pole.position.y = 0.38 + (height - 0.5) * 0.5;
    pole.castShadow = true;
    const arm = new THREE.Mesh(this.track(makeBeveledBoxGeo(0.56, 0.075, 0.075, 0.015, 0.8)), postMat);
    arm.position.set(0.22, height - 0.18, 0);
    const scroll = new THREE.Mesh(this.track(new THREE.TorusGeometry(0.16, 0.02, 6, 12, Math.PI)), postMat);
    scroll.position.set(0.18, height - 0.34, 0);

    const glowHex = dashShrine ? "#22d3ee" : "#ffaa33";
    const glassMat = this.track(
      new THREE.MeshStandardMaterial({
        color: dashShrine ? 0xcffafe : 0xffebb3,
        emissive: new THREE.Color(glowHex),
        emissiveIntensity: 1.65,
        roughness: 0.18
      })
    );
    const lantern = new THREE.Mesh(this.track(new THREE.CylinderGeometry(0.155, 0.115, 0.35, 6)), glassMat);
    lantern.position.set(0.42, height - 0.41, 0);
    const roof = new THREE.Mesh(this.track(new THREE.ConeGeometry(0.22, 0.17, 6)), postMat);
    roof.position.set(0.42, height - 0.18, 0);
    const halo = new THREE.Sprite(
      this.track(
        new THREE.SpriteMaterial({
          map: getGlowOrbTexture(),
          color: new THREE.Color(glowHex),
          transparent: true,
          opacity: 0.52,
          blending: THREE.AdditiveBlending,
          depthWrite: false
        })
      )
    );
    halo.position.copy(lantern.position);
    halo.scale.set(0.95, 0.95, 1);

    const pool = createGroundLightPool({
      colorHex: glowHex,
      radius: dashShrine ? 2.4 : 2.1,
      opacity: dashShrine ? 0.34 : 0.22,
      track: (o) => this.track(o)
    });
    pool.mesh.position.x = 0.25;
    grp.add(base, collar, pole, arm, scroll, lantern, roof, halo, pool.mesh);

    if (dashShrine) {
      const ring = new THREE.Mesh(
        this.track(new THREE.RingGeometry(1.25, 1.5, 32).rotateX(-Math.PI / 2)),
        this.track(new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.62, side: THREE.DoubleSide }))
      );
      ring.position.y = 0.032;
      const innerRune = new THREE.Mesh(
        this.track(new THREE.RingGeometry(0.75, 0.88, 6).rotateX(-Math.PI / 2)),
        this.track(new THREE.MeshBasicMaterial({ color: 0xa5f3fc, transparent: true, opacity: 0.52, side: THREE.DoubleSide }))
      );
      innerRune.position.y = 0.036;
      grp.add(ring, innerRune);
      this.animators.push((_dt, t) => {
        innerRune.rotation.z = t * 1.4;
      });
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
    const base = new THREE.Mesh(this.track(new THREE.CylinderGeometry(0.22, 0.28, 0.32, 12)), getArenaMaterial("limestone"));
    base.position.y = 0.16;
    const pole = new THREE.Mesh(this.track(new THREE.CylinderGeometry(0.055, 0.082, 4.45, 10)), wood);
    pole.position.y = 2.22;
    pole.castShadow = true;
    const finial = new THREE.Mesh(this.track(new THREE.ConeGeometry(0.11, 0.28, 8)), brass);
    finial.position.y = 4.56;
    grp.add(base, pole, finial);

    // Subdivided swallowtail/tapered heraldic cloth flag with genuine horizontal wave ripple
    const flagGeo = this.track(new THREE.PlaneGeometry(1.55, 0.64, 10, 3));
    flagGeo.translate(0.78, 0, 0);
    const fp = flagGeo.attributes.position;
    for (let i = 0; i < fp.count; i += 1) {
      const fx = fp.getX(i);
      const fy = fp.getY(i);
      const taper = 1 - (fx / 1.55) * 0.58;
      fp.setY(i, fy * taper);
    }
    flagGeo.computeVertexNormals();

    const flagMat = this.track(
      applyWindSway(
        new THREE.MeshStandardMaterial({
          map: getHeraldicPennantTexture(bannerHex),
          roughness: 0.68,
          side: THREE.DoubleSide
        }),
        { amp: 0.11, freq: 3.1, yBias: -0.5 }
      )
    );
    const flag = new THREE.Mesh(flagGeo, flagMat);
    flag.position.set(0.05, 3.95, 0);
    flag.castShadow = true;
    grp.add(flag);
    this.animators.push((_dt, t) => {
      flag.rotation.y = Math.sin(t * 2.4 + x * 0.5) * 0.26;
    });
    this.group.add(grp);
    this.addCollider(x, z, 0.22, 0.22, 4.5);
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
    const shrub = new THREE.Mesh(this.track(makeSmoothFoliageGeo(Math.round(Math.abs(x * 19 + z * 11)), 0.46, 0.54, 0.46, 16, 12)), hedgeMat);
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
    const spread = this.arenaHalf * 1.75;
    for (let i = 0; i < count; i += 1) {
      const x = (rng() - 0.5) * spread;
      const z = (rng() - 0.5) * spread;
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
    const lavaMat = this.track(enhanceMoltenLavaMaterial(lavaBase.clone()));
    lavaMat.map = lavaBase.map.clone();
    lavaMat.map.needsUpdate = true;
    if (lavaBase.emissiveMap) {
      lavaMat.emissiveMap = lavaBase.emissiveMap.clone();
      lavaMat.emissiveMap.needsUpdate = true;
    }

    const rimCount = 14;
    for (let i = 0; i < rimCount; i += 1) {
      const a = (i / rimCount) * Math.PI * 2;
      const rock = new THREE.Mesh(
        this.track(makeDisplacedBoulderGeo(Math.round(Math.abs(x * 17 + z * 23)) + i, 0.46, 0.32 + (i % 2) * 0.14, 0.42, 1)),
        basalt
      );
      rock.position.set(Math.cos(a) * rx, 0.11, Math.sin(a) * rz);
      rock.rotation.y = a;
      rock.castShadow = true;
      grp.add(rock);
    }

    const poolGeo = this.track(new THREE.CylinderGeometry(1, 0.92, 0.13, 28, 1));
    poolGeo.scale(rx * 0.93, 1, rz * 0.93);
    const pool = new THREE.Mesh(poolGeo, lavaMat);
    pool.position.y = 0.035;
    grp.add(pool);

    const flame = createFlamePlume({
      width: Math.min(rx, rz) * 0.72,
      height: 0.95,
      seed: x * 2.3 + z,
      coreHex: "#fff7ed",
      midHex: "#f97316",
      tipHex: "#b91c1c",
      track: (o) => this.track(o)
    });
    flame.position.y = 0.08;
    const glowPool = createGroundLightPool({
      colorHex: "#ff5a00",
      radius: Math.max(rx, rz) * 1.45,
      opacity: 0.38,
      track: (o) => this.track(o)
    });
    grp.add(flame, glowPool.mesh);

    const emberMat = this.track(new THREE.MeshStandardMaterial({ color: 0xffb703, emissive: 0xff5500, emissiveIntensity: 2.1 }));
    const sparkGeo = this.track(new THREE.OctahedronGeometry(0.052, 0));
    const sparks = [];
    for (let i = 0; i < 7; i += 1) {
      const sp = new THREE.Mesh(sparkGeo, emberMat);
      grp.add(sp);
      sparks.push({ mesh: sp, ph: i / 7, ang: i * 1.05 });
    }
    this.animators.push((_dt, t) => {
      lavaMat.emissiveIntensity = 1.65 + Math.sin(t * 3.4 + x) * 0.38;
      lavaMat.map.offset.x = (t * 0.028) % 1;
      if (lavaMat.emissiveMap) lavaMat.emissiveMap.offset.x = (t * 0.028) % 1;
      for (const s of sparks) {
        const u = (t * 0.68 + s.ph) % 1;
        s.mesh.position.set(Math.cos(s.ang + t) * rx * 0.55, 0.12 + u * 1.55, Math.sin(s.ang + t) * rz * 0.55);
        s.mesh.scale.setScalar(1 - u * 0.8);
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

  addSteamGeyser(x, z, { brassCollar = false } = {}) {
    const grp = new THREE.Group();
    grp.position.set(x, 0, z);
    const ventMat = getArenaMaterial(brassCollar ? "brass" : "basalt");
    const conePts = [[0.82, 0], [0.6, 0.34], [0.38, 0.54], [0.24, 0.54], [0.18, 0.18]].map(([a, b]) => new THREE.Vector2(a, b));
    const cone = new THREE.Mesh(this.track(applyWorldBoxUVs(new THREE.LatheGeometry(conePts, 16), 1.0)), ventMat);
    cone.castShadow = true;
    const throatGlow = new THREE.Mesh(
      this.track(new THREE.CircleGeometry(0.22, 14).rotateX(-Math.PI / 2)),
      this.track(new THREE.MeshStandardMaterial({ color: 0xfef08a, emissive: brassCollar ? 0x38bdf8 : 0xf97316, emissiveIntensity: 1.6 }))
    );
    throatGlow.position.y = 0.42;
    grp.add(cone, throatGlow);

    const plume = createSteamPlume({
      count: 10,
      height: 3.1,
      spread: 0.34,
      baseSize: 0.55,
      endSize: 1.85,
      colorHex: "#f1f5f9",
      opacity: 0.55,
      speed: 1.05,
      activeFn: (t) => Math.sin(t * 1.3 + x) > -0.2,
      track: (o) => this.track(o)
    });
    plume.group.position.y = 0.48;
    grp.add(plume.group);
    this.animators.push(plume.update);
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

  addBiomeParticles(opts = {}) {
    const pts = createBiomeParticleSystem({ ...opts, track: (o) => this.track(o) });
    this.group.add(pts);
    return pts;
  }

  addGroundMist(opts = {}) {
    const mist = createGroundMistLayer({ ...opts, track: (o) => this.track(o) });
    this.group.add(mist.group);
    this.animators.push(mist.update);
    return mist;
  }

  addAmbientWildlife(opts = {}) {
    const flock = createAmbientFlock({ ...opts, track: (o) => this.track(o) });
    this.group.add(flock.group);
    this.animators.push(flock.update);
    return flock;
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
    const brass = getArenaMaterial("brass");
    const disc = new THREE.Mesh(this.track(new THREE.CylinderGeometry(1.26, 1.38, 0.09, 28)), stone);
    disc.receiveShadow = true;
    const bezel = new THREE.Mesh(this.track(new THREE.TorusGeometry(1.24, 0.045, 8, 28).rotateX(Math.PI / 2)), brass);
    bezel.position.y = 0.045;
    const ringMat = this.track(
      new THREE.MeshStandardMaterial({
        color: new THREE.Color(colorHex),
        emissive: new THREE.Color(colorHex),
        emissiveIntensity: 1.55,
        roughness: 0.22
      })
    );
    const outer = new THREE.Mesh(this.track(new THREE.RingGeometry(0.9, 1.1, 8).rotateX(-Math.PI / 2)), ringMat);
    outer.position.y = 0.055;
    const inner = new THREE.Mesh(this.track(new THREE.RingGeometry(0.36, 0.56, 6).rotateX(-Math.PI / 2)), ringMat);
    inner.position.y = 0.062;
    const gem = new THREE.Mesh(this.track(new THREE.OctahedronGeometry(0.18, 0)), ringMat);
    gem.scale.set(1, 0.55, 1);
    gem.position.y = 0.08;
    const pool = createGroundLightPool({ colorHex, radius: 1.85, opacity: 0.28, y: 0.01, track: (o) => this.track(o) });
    grp.add(disc, bezel, outer, inner, gem, pool.mesh);
    this.animators.push((_dt, t) => {
      inner.rotation.z = t * 1.8;
      outer.rotation.z = -t * 0.9;
      gem.rotation.y = t * 2.2;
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
    const iron = getArenaMaterial("wroughtIron");
    const base = new THREE.Mesh(this.track(new THREE.CylinderGeometry(1.0, 1.12, 0.12, 20)), brass);
    base.position.y = 0.06;

    // Coiled 3D helical metallic launch spring underneath the piston plate
    const coilPts = [];
    for (let i = 0; i <= 28; i += 1) {
      const u = i / 28;
      const a = u * Math.PI * 6;
      coilPts.push(new THREE.Vector3(Math.cos(a) * 0.42, 0.08 + u * 0.16, Math.sin(a) * 0.42));
    }
    const coil = new THREE.Mesh(this.track(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(coilPts), 28, 0.035, 6, false)), iron);

    const top = new THREE.Mesh(this.track(new THREE.CylinderGeometry(0.86, 0.86, 0.09, 20)), wood);
    top.position.y = 0.25;
    top.castShadow = true;
    const glowMat = this.track(new THREE.MeshStandardMaterial({ color: 0xfef08a, emissive: 0xf59e0b, emissiveIntensity: 1.45 }));
    const rim = new THREE.Mesh(this.track(new THREE.RingGeometry(0.58, 0.78, 20).rotateX(-Math.PI / 2)), glowMat);
    rim.position.y = 0.305;
    const chevron = new THREE.Mesh(this.track(new THREE.RingGeometry(0.18, 0.34, 3).rotateX(-Math.PI / 2)), glowMat);
    chevron.position.y = 0.31;
    grp.add(base, coil, top, rim, chevron);
    this.animators.push((_dt, t) => {
      const bounce = Math.sin(t * 4.4 + x) * 0.04;
      top.position.y = 0.25 + bounce;
      rim.position.y = top.position.y + 0.052;
      chevron.position.y = top.position.y + 0.056;
      coil.scale.y = Math.max(0.5, 1 + bounce * 3.5);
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
    const grp = new THREE.Group();
    grp.position.set(x, 0, z);
    const matName = kind === "snow" ? "alpineSnow" : kind === "sand" ? "desertSand" : "mudSludge";
    const mat = kind === "sap"
      ? this.track(new THREE.MeshPhysicalMaterial({ color: 0xd97706, emissive: 0x92400e, emissiveIntensity: 0.22, roughness: 0.12, clearcoat: 0.95, transparent: true, opacity: 0.88 }))
      : kind === "mist"
        ? this.track(new THREE.MeshStandardMaterial({ color: 0x7dd3fc, emissive: 0x0284c7, emissiveIntensity: 0.65, transparent: true, opacity: 0.38 }))
        : getArenaMaterial(matName);

    // Organic wavy perimeter puddle mesh instead of a rigid cylinder
    const geo = this.track(new THREE.CylinderGeometry(1, 1.02, kind === "snow" ? 0.24 : 0.06, 26));
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i += 1) {
      const vx = pos.getX(i);
      const vz = pos.getZ(i);
      const ang = Math.atan2(vz, vx);
      const wave = 1 + 0.09 * Math.sin(ang * 5 + x) + 0.06 * Math.cos(ang * 3 + z);
      pos.setX(i, vx * rx * wave);
      pos.setZ(i, vz * rz * wave);
    }
    geo.computeVertexNormals();
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.y = kind === "snow" ? 0.09 : 0.025;
    mesh.receiveShadow = true;
    grp.add(mesh);

    if (kind === "mist") {
      const wisp = new THREE.Sprite(
        this.track(
          new THREE.SpriteMaterial({
            map: getSmokePuffTexture(),
            color: 0xbae6fd,
            transparent: true,
            opacity: 0.42,
            depthWrite: false
          })
        )
      );
      wisp.position.y = 0.42;
      wisp.scale.set(rx * 1.8, 1.1, 1);
      grp.add(wisp);
      this.animators.push((_dt, t) => {
        wisp.material.rotation = t * 0.25 + x;
        wisp.material.opacity = 0.32 + 0.12 * Math.sin(t * 1.8 + z);
      });
    } else if (kind === "mud" || kind === "sap") {
      const bubGeo = this.track(new THREE.SphereGeometry(0.075, 8, 6));
      const bubs = [];
      for (let b = 0; b < 4; b += 1) {
        const bm = new THREE.Mesh(bubGeo, mat);
        grp.add(bm);
        bubs.push({ mesh: bm, ph: b / 4, ang: b * 1.65 });
      }
      this.animators.push((_dt, t) => {
        for (const b of bubs) {
          const u = (t * 0.65 + b.ph) % 1;
          b.mesh.position.set(Math.cos(b.ang) * rx * 0.48, 0.04 + Math.sin(u * Math.PI) * 0.07, Math.sin(b.ang) * rz * 0.48);
          b.mesh.scale.setScalar(Math.sin(u * Math.PI) * 1.25);
        }
      });
    }

    this.group.add(grp);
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
    const ribbonMat = this.track(
      new THREE.MeshBasicMaterial({
        color: 0xe0f2fe,
        transparent: true,
        opacity: 0.48,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        side: THREE.DoubleSide
      })
    );
    const ribbonGeo = this.track(new THREE.PlaneGeometry(0.14, 2.4, 1, 6).rotateX(-Math.PI / 2));
    const rp = ribbonGeo.attributes.position;
    for (let i = 0; i < rp.count; i += 1) {
      const z0 = rp.getZ(i);
      rp.setX(i, rp.getX(i) + Math.sin(z0 * 2.2) * 0.14);
    }
    const ribbons = [];
    for (let i = 0; i < 8; i += 1) {
      const r = new THREE.Mesh(ribbonGeo, ribbonMat);
      grp.add(r);
      ribbons.push({ mesh: r, lane: ((i % 4) - 1.5) * (width * 0.24), ph: i / 8, y: 0.22 + (i % 3) * 0.24 });
    }
    this.animators.push((_dt, t) => {
      for (const r of ribbons) {
        const u = (t * 1.35 + r.ph) % 1;
        r.mesh.position.set(r.lane + Math.sin(u * Math.PI * 2) * 0.16, r.y, (u - 0.5) * len);
        r.mesh.scale.set(1, 1, Math.sin(u * Math.PI) * 1.15);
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
    const holder = new THREE.Group();
    holder.position.set(cx, 0.04, cz);
    const grp = new THREE.Group();
    holder.add(grp);
    const brass = getArenaMaterial("brass");
    const copper = getArenaMaterial("copperVerdigris");
    const iron = getArenaMaterial("wroughtIron");

    const buildToothedRing = (teeth, outerR, rootR, innerR, depth) => {
      const shape = new THREE.Shape();
      for (let i = 0; i < teeth; i += 1) {
        const a0 = (i / teeth) * Math.PI * 2;
        const a1 = a0 + (0.22 / teeth) * Math.PI * 2;
        const a2 = a0 + (0.5 / teeth) * Math.PI * 2;
        const a3 = a0 + (0.72 / teeth) * Math.PI * 2;
        const p0x = Math.cos(a0) * rootR;
        const p0y = Math.sin(a0) * rootR;
        if (i === 0) shape.moveTo(p0x, p0y);
        else shape.lineTo(p0x, p0y);
        shape.lineTo(Math.cos(a1) * outerR, Math.sin(a1) * outerR);
        shape.lineTo(Math.cos(a2) * outerR, Math.sin(a2) * outerR);
        shape.lineTo(Math.cos(a3) * rootR, Math.sin(a3) * rootR);
      }
      shape.closePath();
      const hole = new THREE.Path();
      hole.absarc(0, 0, innerR, 0, Math.PI * 2, true);
      shape.holes.push(hole);
      const g = this.track(
        applyWorldBoxUVs(new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: true, bevelThickness: 0.02, bevelSize: 0.02, bevelSegments: 1 }), 1.4)
      );
      g.rotateX(Math.PI / 2);
      return g;
    };

    const outerR = radius;
    const innerR = radius * 0.66;
    const rimGeo = buildToothedRing(18, outerR, radius - 0.34, innerR, 0.14);
    rimGeo.translate(0, 0.12, 0);
    const rimMesh = new THREE.Mesh(rimGeo, brass);
    rimMesh.receiveShadow = true;
    grp.add(rimMesh);

    // Raised brass rivets around gear rim
    const rivetGeo = this.track(new THREE.SphereGeometry(0.055, 6, 5));
    for (let r = 0; r < 12; r += 1) {
      const a = (r / 12) * Math.PI * 2;
      const rv = new THREE.Mesh(rivetGeo, brass);
      rv.position.set(Math.cos(a) * (innerR + 0.22), 0.14, Math.sin(a) * (innerR + 0.22));
      grp.add(rv);
    }

    const pit = new THREE.Mesh(this.track(new THREE.CylinderGeometry(innerR, innerR, 0.06, 28)), iron);
    pit.position.y = 0.01;
    holder.add(pit);

    const spokeGeo = this.track(makeBeveledBoxGeo(innerR * 1.95, 0.1, 0.34, 0.02, 1.2));
    for (let s = 0; s < 3; s += 1) {
      const sp = new THREE.Mesh(spokeGeo, brass);
      sp.position.y = 0.07;
      sp.rotation.y = (s / 3) * Math.PI;
      grp.add(sp);
    }

    // Counter-rotating inner copper-verdigris escapement cog + glowing overdrive core
    const subGearGeo = buildToothedRing(10, radius * 0.44, radius * 0.34, radius * 0.22, 0.12);
    subGearGeo.translate(0, 0.15, 0);
    const subGear = new THREE.Mesh(subGearGeo, copper);
    holder.add(subGear);

    const hub = new THREE.Mesh(this.track(new THREE.CylinderGeometry(0.62, 0.72, 0.18, 18)), brass);
    hub.position.y = 0.1;
    const coreMat = this.track(new THREE.MeshStandardMaterial({ color: 0xfef08a, emissive: 0xf59e0b, emissiveIntensity: 1.55, roughness: 0.2 }));
    const core = new THREE.Mesh(this.track(new THREE.CylinderGeometry(0.42, 0.42, 0.22, 16)), coreMat);
    core.position.y = 0.11;
    holder.add(hub, core);

    this.animators.push((_dt, t) => {
      grp.rotation.y = t * angularVel;
      subGear.rotation.y = -t * angularVel * 1.6;
    });
    this.group.add(holder);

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
    this.carveGroundBasins();
    this.populateRichEnvironment();
    this.finalizeInstances();
    const bound = this.arenaHalf - 0.85;
    const defaultSurface = this.meta?.surface || "cobblestone";
    let lastPlayerPos = { x: 0, y: 0, z: 0 };

    const getGroundY = (x, z, curY = 0) => {
      let terrainY = 0;
      for (const dzFn of this.depthZones) {
        const dy = dzFn(x, z);
        if (dy !== null && dy < terrainY) terrainY = dy;
      }

      // Collect all walkable floor candidates at (x, z), including outdoor terrain (when not deep underground) and stacked slabs/ramps
      let best = null;
      let lowest = terrainY;

      // Outdoor terrain is valid unless player is already down inside B1 (< -1.25) where a B1 floor slab exists
      let hasBasementSlabHere = false;
      for (const p of this.platforms) {
        if (x < p.minX || x > p.maxX || z < p.minZ || z > p.maxZ) continue;
        if (p.holes && p.holes.length) {
          let inHole = false;
          for (const h of p.holes) {
            if (x >= h.minX && x <= h.maxX && z >= h.minZ && z <= h.maxZ) {
              inHole = true;
              break;
            }
          }
          if (inHole) continue;
        }
        let y = p.topY ?? 0;
        if (p.radialHill) {
          const rh = p.radialHill;
          const dist = Math.hypot(x - rh.cx, z - rh.cz);
          if (dist >= rh.outerR) continue;
          if (dist <= rh.innerR) y = rh.topY;
          else y = rh.topY * (1 - (dist - rh.innerR) / Math.max(0.05, rh.outerR - rh.innerR));
        } else if (p.rampAxis === "x") {
          const t = Math.max(0, Math.min(1, (x - p.minX) / Math.max(0.01, p.maxX - p.minX)));
          y = p.y0 + (p.y1 - p.y0) * t;
        } else if (p.rampAxis === "z") {
          const t = Math.max(0, Math.min(1, (z - p.minZ) / Math.max(0.01, p.maxZ - p.minZ)));
          y = p.y0 + (p.y1 - p.y0) * t;
        }
        if (y < -1.2) hasBasementSlabHere = true;
        if (y < lowest) lowest = y;
        if (y <= curY + 1.2 && (best === null || y > best)) {
          best = y;
        }
      }

      if (!(curY < -1.25 && hasBasementSlabHere)) {
        if (terrainY <= curY + 1.2 && (best === null || terrainY > best)) {
          best = terrainY;
        }
      }

      return best !== null ? best : lowest;
    };

    const getSurfaceAt = (x, z, y = 0) => {
      if (y < -1.35) {
        for (let i = this.surfaceZones.length - 1; i >= 0; i -= 1) {
          const s = this.surfaceZones[i];
          if (s.yRef !== null && s.yRef !== undefined && Math.abs(s.yRef - y) > 1.6) continue;
          if (x >= s.minX && x <= s.maxX && z >= s.minZ && z <= s.maxZ) return s.surface;
        }
        return "crypt";
      }
      for (let i = this.surfaceZones.length - 1; i >= 0; i -= 1) {
        const s = this.surfaceZones[i];
        if (s.yRef !== null && s.yRef !== undefined && Math.abs(s.yRef - y) > 1.8) continue;
        if (x >= s.minX && x <= s.maxX && z >= s.minZ && z <= s.maxZ) {
          if (s.surface === "water" && y > 0.05) continue;
          return s.surface;
        }
      }
      if (y > 0.35 && defaultSurface === "grass") return "timber";
      return defaultSurface;
    };

    const isInFoliage = (x, z, y = 0) => {
      if (Math.abs(y) > 1.2) return false;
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
        inFoliage: y >= -0.3 && y < 0.85 && isInFoliage(x, z, y),
        label: "",
        kind: "",
        fogDensity: y < -1.35 ? Math.max(mood.fogDensity, 0.0085) : mood.fogDensity,
        fogHex: y < -1.35 ? "#121622" : mood.fog
      };
      if (this.weatherFn && y >= -1.0) {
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
          if (c.disabled) continue;
          if (curY >= c.maxY - 0.15) continue;
          if (c.minY !== undefined && curY + 1.65 <= c.minY) continue;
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

    const updateVisibilityAndCutaways = (px, py, pz) => {
      lastPlayerPos = { x: px, y: py, z: pz };
      const inBasement = py < -1.35;
      this.overworldGroup.visible = !inBasement;
      this.basementRoot.visible = inBasement;

      let isIndoors = inBasement;
      if (!inBasement) {
        for (const vol of this.cutawayVolumes) {
          const inside = px >= vol.minX && px <= vol.maxX && pz >= vol.minZ && pz <= vol.maxZ;
          for (const layer of vol.layers) {
            const hideLayer = inside && py < layer.floorY - 0.65;
            layer.group.visible = !hideLayer;
            if (hideLayer) isIndoors = true;
          }
        }
        for (const cl of this.cullClusters) {
          const d2 = (px - cl.x) ** 2 + (pz - cl.z) ** 2;
          cl.group.visible = d2 <= cl.radius * cl.radius;
        }
      }
      return { isIndoors, inBasement, floorLabel: floorLabelFromY(py) };
    };

    const findNearestInteractable = (px, py, pz, clock = 0) => {
      let best = null;
      let bestDist = Infinity;
      for (const it of this.interactables) {
        if (Math.abs(py - it.y) > 2.25) continue;
        const d = Math.hypot(px - it.x, pz - it.z);
        if (d <= it.radius && d < bestDist) {
          bestDist = d;
          best = it;
        }
      }
      if (!best) return null;
      return {
        item: best,
        label: typeof best.getLabel === "function" ? best.getLabel(clock) : String(best.label || "Interact (E)"),
        kind: best.kind || "door"
      };
    };

    return {
      arenaId: this.meta.id,
      boundsHalf: this.arenaHalf,
      group: this.rootGroup,
      mood,
      resolveMovement,
      getGroundY,
      getSurfaceAt,
      sampleEffects,
      isNearCover,
      isInFoliage,
      updateVisibilityAndCutaways,
      findNearestInteractable,
      consumeWorldSfx: () => {
        const s = this.pendingWorldSfx;
        this.pendingWorldSfx = "";
        return s;
      },
      minimapData: {
        boundsHalf: this.arenaHalf,
        walls: this.minimapWalls,
        markers: this.minimapMarkers
      },
      colliders: this.colliders,
      update: (dt, t) => {
        WIND_TIME_UNIFORM.value = t;
        for (const fn of this.animators) fn(dt, t, lastPlayerPos);
      },
      dispose: () => {
        this.disposables.forEach((d) => d.dispose && d.dispose());
      }
    };
  }
}

/* ========================================================================= */
/* ========================================================================= */
/* 12 Massive Multi-Level Walk-In 3D Arenas                                  */
/* ========================================================================= */

export const ARENA_BUILDERS = {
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
  clockwork_courtyard: buildClockworkCourtyard,
  starlight_glade: buildStarlightGlade
};

export function buildArenaScene(arenaId) {
  const safeId = ARENA_BUILDERS[arenaId] ? arenaId : "cobblestone_square";
  const builder = new ArenaBuilder(safeId);
  return ARENA_BUILDERS[safeId](builder);
}
