// Procedural PBR Texture Synthesis Bank & Physical Material Factory
// Pre-baked once on demand and cached across Street <-> House transitions (zero per-frame getImageData).
// Zero vector markup, zero emojis.

import * as THREE from "three";
import { attachMultiStyleShader } from "../shaders/atmosphere-shaders.js";

const TEX_SIZE = 256;
const _texCache = new Map();
const _matCache = new Map();

function makeRng(seed) {
  let s = (seed >>> 0) || 1;
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function makeNoise2D(seed, period = 16) {
  const rng = makeRng(seed);
  const grid = new Float32Array(period * period);
  for (let i = 0; i < grid.length; i += 1) grid[i] = rng();
  const sampleGrid = (gx, gy) => {
    const x = ((gx % period) + period) % period;
    const y = ((gy % period) + period) % period;
    return grid[y * period + x];
  };
  return (x, y) => {
    const xi = Math.floor(x);
    const yi = Math.floor(y);
    let fx = x - xi;
    let fy = y - yi;
    fx = fx * fx * (3 - 2 * fx);
    fy = fy * fy * (3 - 2 * fy);
    const a = sampleGrid(xi, yi);
    const b = sampleGrid(xi + 1, yi);
    const c = sampleGrid(xi, yi + 1);
    const d = sampleGrid(xi + 1, yi + 1);
    return a + (b - a) * fx + (c - a) * fy + (a - b - c + d) * fx * fy;
  };
}

function fbm2(noise, x, y, octaves = 3) {
  let amp = 0.5;
  let freq = 1.0;
  let sum = 0;
  let norm = 0;
  for (let i = 0; i < octaves; i += 1) {
    sum += amp * noise(x * freq, y * freq);
    norm += amp;
    amp *= 0.5;
    freq *= 2.0;
  }
  return sum / (norm || 1);
}

function clampByte(v) {
  return v < 0 ? 0 : v > 255 ? 255 : v | 0;
}

function mixRgb(a, b, t) {
  const k = t < 0 ? 0 : t > 1 ? 1 : t;
  return [
    a[0] + (b[0] - a[0]) * k,
    a[1] + (b[1] - a[1]) * k,
    a[2] + (b[2] - a[2]) * k
  ];
}

function createSharedCanvasTexture(canvas, srgb = true) {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = 4;
  if (srgb) tex.colorSpace = THREE.SRGBColorSpace;
  tex.userData = { sharedAsset: true };
  tex.needsUpdate = true;
  return tex;
}

function bakePbrSet(key, painter, size = TEX_SIZE) {
  if (typeof document === "undefined") {
    return { map: null, bumpMap: null, roughnessMap: null };
  }
  const cAlb = document.createElement("canvas");
  const cBmp = document.createElement("canvas");
  const cRgh = document.createElement("canvas");
  cAlb.width = cBmp.width = cRgh.width = size;
  cAlb.height = cBmp.height = cRgh.height = size;

  const xAlb = cAlb.getContext("2d");
  const xBmp = cBmp.getContext("2d");
  const xRgh = cRgh.getContext("2d");
  const iAlb = xAlb.createImageData(size, size);
  const iBmp = xBmp.createImageData(size, size);
  const iRgh = xRgh.createImageData(size, size);

  let seed = 2166136261;
  for (let i = 0; i < key.length; i += 1) {
    seed = Math.imul(seed ^ key.charCodeAt(i), 16777619) >>> 0;
  }
  const n1 = makeNoise2D(seed + 11, 16);
  const n2 = makeNoise2D(seed + 97, 16);

  for (let py = 0; py < size; py += 1) {
    const v = py / size;
    for (let px = 0; px < size; px += 1) {
      const u = px / size;
      const out = painter(u, v, n1, n2);
      const idx = (py * size + px) * 4;
      iAlb.data[idx] = clampByte(out[0]);
      iAlb.data[idx + 1] = clampByte(out[1]);
      iAlb.data[idx + 2] = clampByte(out[2]);
      iAlb.data[idx + 3] = 255;

      const h = clampByte(out[3] * 255);
      iBmp.data[idx] = iBmp.data[idx + 1] = iBmp.data[idx + 2] = h;
      iBmp.data[idx + 3] = 255;

      const r = clampByte(out[4] * 255);
      iRgh.data[idx] = iRgh.data[idx + 1] = iRgh.data[idx + 2] = r;
      iRgh.data[idx + 3] = 255;
    }
  }
  xAlb.putImageData(iAlb, 0, 0);
  xBmp.putImageData(iBmp, 0, 0);
  xRgh.putImageData(iRgh, 0, 0);

  return {
    map: createSharedCanvasTexture(cAlb, true),
    bumpMap: createSharedCanvasTexture(cBmp, false),
    roughnessMap: createSharedCanvasTexture(cRgh, false)
  };
}

const TEXTURE_RECIPES = {
  cobblestone: (u, v, n1, n2) => {
    const rows = 6;
    const cols = 6;
    const row = Math.floor(v * rows);
    const stag = (row % 2) * 0.5;
    const cu = (u * cols + stag) % 1;
    const cv = (v * rows) % 1;
    const warp = (n1(u * 16, v * 16) - 0.5) * 0.14;
    const dx = Math.abs(cu + warp - 0.5) * 2;
    const dy = Math.abs(cv - warp - 0.5) * 2;
    const edge = Math.max(dx, dy);
    const mortar = edge > 0.84;
    const stoneId = n2(Math.floor(u * cols + stag) * 2.1, row * 3.7);
    const grain = fbm2(n1, u * 24, v * 24, 3);
    if (mortar) {
      const mCol = mixRgb([58, 64, 72], [78, 88, 76], grain);
      return [mCol[0], mCol[1], mCol[2], 0.15, 0.92];
    }
    const baseA = mixRgb([102, 110, 126], [138, 130, 120], stoneId);
    const col = mixRgb(baseA, [164, 158, 149], grain * 0.55);
    const dome = 1 - edge * edge * 0.55;
    return [col[0], col[1], col[2], 0.35 + dome * 0.6, 0.44 + grain * 0.25];
  },

  flagstone: (u, v, n1, n2) => {
    const gx = (u * 3) % 1;
    const gy = (v * 3) % 1;
    const seam = gx < 0.045 || gx > 0.955 || gy < 0.045 || gy > 0.955;
    const grain = fbm2(n1, u * 16, v * 16, 3);
    const tint = n2(Math.floor(u * 3) * 3.1, Math.floor(v * 3) * 5.3);
    if (seam) return [124, 115, 102, 0.18, 0.88];
    const col = mixRgb([224, 212, 192], [202, 188, 166], tint * 0.6 + grain * 0.4);
    return [col[0], col[1], col[2], 0.62 + grain * 0.25, 0.56 + grain * 0.2];
  },

  limestone_wall: (u, v, n1, n2) => {
    const row = Math.floor(v * 8);
    const stag = (row % 2) * 0.5;
    const bx = (u * 4 + stag) % 1;
    const by = (v * 8) % 1;
    const mortar = bx < 0.035 || by < 0.07;
    const grain = fbm2(n1, u * 16, v * 16, 3);
    const blockVar = n2(Math.floor(u * 4 + stag) * 2.3, row * 2.9);
    if (mortar) return [192, 180, 160, 0.24, 0.88];
    const col = mixRgb([242, 231, 212], [216, 199, 173], blockVar * 0.5 + grain * 0.5);
    return [col[0], col[1], col[2], 0.55 + grain * 0.35, 0.62 + grain * 0.2];
  },

  terracotta_tile: (u, v, n1) => {
    const wave = Math.abs(Math.sin(u * Math.PI * 8));
    const lap = (v * 8) % 1;
    const pit = fbm2(n1, u * 24, v * 24, 3);
    const shade = wave * 0.7 + (1 - lap) * 0.3;
    const col = mixRgb([164, 74, 48], [218, 114, 79], shade * 0.75 + pit * 0.25);
    return [col[0], col[1], col[2], 0.25 + shade * 0.7, 0.48 + pit * 0.28];
  },

  oak_parquet: (u, v, n1, n2) => {
    const cellX = Math.floor(u * 4);
    const cellY = Math.floor(v * 4);
    const flip = (cellX + cellY) % 2 === 0;
    const lu = (u * 4) % 1;
    const lv = (v * 4) % 1;
    const strip = Math.floor((flip ? lu : lv) * 3);
    const seam = lu < 0.025 || lv < 0.025 || ((flip ? lu : lv) * 3) % 1 < 0.05;
    const grainCoord = flip ? [u * 8, v * 48] : [u * 48, v * 8];
    const grain = fbm2(n1, grainCoord[0], grainCoord[1], 3);
    const boardTone = n2(cellX * 3 + strip, cellY * 5);
    if (seam) return [92, 56, 30, 0.18, 0.76];
    const col = mixRgb([162, 106, 58], [202, 144, 88], grain * 0.65 + boardTone * 0.35);
    return [col[0], col[1], col[2], 0.52 + grain * 0.35, 0.28 + (1 - grain) * 0.22];
  },

  walnut_wood: (u, v, n1) => {
    const ring = Math.sin(u * 22 + fbm2(n1, u * 12, v * 28, 3) * 5.0) * 0.5 + 0.5;
    const col = mixRgb([76, 42, 24], [126, 74, 44], ring);
    return [col[0], col[1], col[2], 0.45 + ring * 0.4, 0.24 + (1 - ring) * 0.22];
  },

  white_marble: (u, v, n1) => {
    const gx = (u * 2) % 1;
    const gy = (v * 2) % 1;
    const seam = gx < 0.02 || gy < 0.02;
    const turb = fbm2(n1, u * 12, v * 12, 4);
    const vein = Math.pow(Math.abs(Math.sin((u + v) * 9 + turb * 6.5)), 0.35);
    if (seam) return [176, 184, 196, 0.25, 0.55];
    const col = mixRgb([184, 194, 210], [244, 246, 250], vein);
    return [col[0], col[1], col[2], 0.7 + vein * 0.25, 0.14 + (1 - vein) * 0.18];
  },

  tatami_weave: (u, v, n1) => {
    const border = u < 0.06 || u > 0.94;
    const weave = Math.sin(v * Math.PI * 64) * 0.5 + 0.5;
    const noise = fbm2(n1, u * 16, v * 32, 2);
    if (border) {
      const brocade = ((Math.floor(u * 48) + Math.floor(v * 48)) % 2) * 0.4;
      const bCol = mixRgb([28, 86, 54], [74, 146, 92], brocade);
      return [bCol[0], bCol[1], bCol[2], 0.55, 0.65];
    }
    const col = mixRgb([176, 158, 102], [208, 190, 130], weave * 0.65 + noise * 0.35);
    return [col[0], col[1], col[2], 0.4 + weave * 0.45, 0.66 + noise * 0.18];
  },

  garage_checker: (u, v, n1) => {
    const cx = Math.floor(u * 4);
    const cy = Math.floor(v * 4);
    const dark = (cx + cy) % 2 === 1;
    const lx = (u * 4) % 1;
    const ly = (v * 4) % 1;
    const seam = lx < 0.03 || ly < 0.03;
    const speck = fbm2(n1, u * 32, v * 32, 2);
    if (seam) return [72, 82, 98, 0.22, 0.6];
    const col = dark
      ? mixRgb([32, 42, 60], [52, 64, 86], speck)
      : mixRgb([228, 234, 242], [244, 248, 252], speck);
    return [col[0], col[1], col[2], 0.72, 0.18 + speck * 0.14];
  },

  starlight_deck: (u, v, n1) => {
    const lx = (u * 4) % 1;
    const ly = (v * 4) % 1;
    const glowSeam = lx < 0.035 || ly < 0.035;
    const brushed = fbm2(n1, u * 40, v * 8, 2);
    if (glowSeam) return [52, 212, 238, 0.85, 0.15];
    const col = mixRgb([24, 32, 56], [42, 54, 88], brushed);
    return [col[0], col[1], col[2], 0.55 + brushed * 0.2, 0.22 + brushed * 0.16];
  },

  brushed_brass: (u, v, n1) => {
    const streak = fbm2(n1, u * 48, v * 6, 2);
    const col = mixRgb([184, 134, 48], [238, 196, 102], streak);
    return [col[0], col[1], col[2], 0.5 + streak * 0.25, 0.2 + (1 - streak) * 0.18];
  },

  fabric_velvet: (u, v, n1) => {
    const weave = (Math.sin(u * Math.PI * 48) * Math.sin(v * Math.PI * 48)) * 0.5 + 0.5;
    const nap = fbm2(n1, u * 20, v * 20, 3);
    const col = mixRgb([178, 168, 186], [228, 222, 236], weave * 0.4 + nap * 0.6);
    return [col[0], col[1], col[2], 0.35 + weave * 0.45, 0.76 + nap * 0.16];
  },

  woven_rug: (u, v, n1) => {
    const dx = Math.abs(u - 0.5) * 2;
    const dy = Math.abs(v - 0.5) * 2;
    const d = Math.max(dx, dy);
    const border = d > 0.78 && d < 0.9;
    const diamond = Math.abs(u - 0.5) + Math.abs(v - 0.5) < 0.28;
    const weave = fbm2(n1, u * 32, v * 32, 2);
    let base = [156, 36, 44];
    if (border || diamond) base = [234, 184, 68];
    const col = mixRgb(base, [250, 230, 190], weave * 0.22);
    return [col[0], col[1], col[2], 0.4 + weave * 0.45, 0.82];
  },

  brick_hearth: (u, v, n1, n2) => {
    const row = Math.floor(v * 10);
    const stag = (row % 2) * 0.5;
    const bx = (u * 5 + stag) % 1;
    const by = (v * 10) % 1;
    if (bx < 0.06 || by < 0.11) return [208, 198, 182, 0.18, 0.9];
    const tone = n2(Math.floor(u * 5 + stag) * 3.1, row * 2.7);
    const pit = fbm2(n1, u * 24, v * 24, 3);
    const col = mixRgb([146, 56, 40], [188, 84, 58], tone * 0.6 + pit * 0.4);
    return [col[0], col[1], col[2], 0.52 + pit * 0.35, 0.72 + pit * 0.18];
  },

  turf_grass: (u, v, n1, n2) => {
    const blades = fbm2(n1, u * 32, v * 32, 3);
    const patch = fbm2(n2, u * 8, v * 8, 2);
    const col = mixRgb([66, 126, 58], [116, 178, 88], blades * 0.65 + patch * 0.35);
    return [col[0], col[1], col[2], 0.3 + blades * 0.6, 0.78 + (1 - blades) * 0.15];
  },

  gravel_pad: (u, v, n1) => {
    const peb = fbm2(n1, u * 36, v * 36, 3);
    const col = mixRgb([144, 138, 128], [198, 190, 176], peb);
    return [col[0], col[1], col[2], 0.25 + peb * 0.7, 0.82];
  }
};

export function getPbrTextureSet(key) {
  const safeKey = TEXTURE_RECIPES[key] ? key : "limestone_wall";
  if (_texCache.has(safeKey)) return _texCache.get(safeKey);
  const baked = bakePbrSet(safeKey, TEXTURE_RECIPES[safeKey]);
  _texCache.set(safeKey, baked);
  return baked;
}

/**
 * Builds a MeshPhysicalMaterial hooked into the multi-style shader pipeline.
 * When `sharedKey` is provided, caches and tags the material as `sharedAsset: true`.
 */
export function createStyledPbrMaterial(textureKey, options = {}) {
  const cacheKey = options.sharedKey || "";
  if (cacheKey && _matCache.has(cacheKey)) {
    return _matCache.get(cacheKey);
  }
  const set = textureKey ? getPbrTextureSet(textureKey) : null;
  const mat = new THREE.MeshPhysicalMaterial({
    color: options.color || "#ffffff",
    map: set?.map || null,
    bumpMap: set?.bumpMap || null,
    bumpScale: options.bumpScale ?? 0.025,
    roughnessMap: set?.roughnessMap || null,
    roughness: options.roughness ?? 0.65,
    metalness: options.metalness ?? 0.04,
    clearcoat: options.clearcoat ?? 0.0,
    clearcoatRoughness: options.clearcoatRoughness ?? 0.25,
    sheen: options.sheen ?? 0.0,
    sheenRoughness: options.sheenRoughness ?? 0.5,
    sheenColor: options.sheenColor ? new THREE.Color(options.sheenColor) : undefined,
    iridescence: options.iridescence ?? 0.0,
    transmission: options.transmission ?? 0.0,
    ior: options.ior ?? 1.48,
    thickness: options.thickness ?? 0.0,
    transparent: Boolean(options.transparent || (options.transmission ?? 0) > 0),
    opacity: options.opacity ?? 1.0,
    emissive: options.emissive ? new THREE.Color(options.emissive) : new THREE.Color(0x000000),
    emissiveIntensity: options.emissiveIntensity ?? 0.0,
    side: options.side ?? THREE.FrontSide
  });

  attachMultiStyleShader(mat, {
    foliageSway: options.foliageSway || 0,
    styleOverride: options.styleOverride ?? -1
  });

  if (cacheKey) {
    mat.userData = { ...(mat.userData || {}), sharedAsset: true };
    _matCache.set(cacheKey, mat);
  }
  return mat;
}
