// Procedural PBR Texture Generator (albedo / normal+roughness+height / emissive masks).
// Everything is generated at runtime from tileable noise - no image downloads.
// Terrain layers are packed into two THREE.DataArrayTexture stacks (albedo, NRH) so the
// splat shader samples 8 materials with only 2 sampler units (iPad friendly).
// Strictly ZERO emojis and ZERO SVG.

import * as THREE from "three";

const _cache = new Map();
let _anisotropy = 8;
let _terrainSize = 512;

export function configureTextureQuality({ anisotropy = 8, terrainSize = 512 } = {}) {
  _anisotropy = Math.max(1, anisotropy);
  _terrainSize = terrainSize;
}

/* ------------------------------------------------------------------------- */
/* Tileable noise                                                            */
/* ------------------------------------------------------------------------- */

function makeHash(seed) {
  return (x, y) => {
    let h = (Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263) + Math.imul(seed | 0, 1442695041)) | 0;
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    h ^= h >>> 16;
    return (h >>> 0) / 4294967296;
  };
}

function wrap(i, p) {
  return ((i % p) + p) % p;
}

function tnoise(hash, x, y, px, py) {
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const fx = x - ix;
  const fy = y - iy;
  const ux = fx * fx * (3 - 2 * fx);
  const uy = fy * fy * (3 - 2 * fy);
  const x0 = wrap(ix, px);
  const y0 = wrap(iy, py);
  const x1 = (x0 + 1) % px;
  const y1 = (y0 + 1) % py;
  const a = hash(x0, y0);
  const b = hash(x1, y0);
  const c = hash(x0, y1);
  const d = hash(x1, y1);
  return a + (b - a) * ux + (c - a) * uy + (a - b - c + d) * ux * uy;
}

function tfbm(hash, u, v, period, oct, gain = 0.5) {
  let sum = 0;
  let amp = 0.5;
  let norm = 0;
  let p = period;
  for (let o = 0; o < oct; o += 1) {
    sum += tnoise(hash, u * p, v * p, p, p) * amp;
    norm += amp;
    amp *= gain;
    p *= 2;
  }
  return sum / norm;
}

let W_F1 = 0;
let W_F2 = 0;
let W_ID = 0;
let W_DX = 0;
let W_DY = 0;
function tworley(hash, u, v, period) {
  const x = u * period;
  const y = v * period;
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  let f1 = 9;
  let f2 = 9;
  for (let dy = -1; dy <= 1; dy += 1) {
    for (let dx = -1; dx <= 1; dx += 1) {
      const cx = ix + dx;
      const cy = iy + dy;
      const wx = wrap(cx, period);
      const wy = wrap(cy, period);
      const fpx = cx + hash(wx, wy);
      const fpy = cy + hash(wy + 71, wx + 13);
      const ddx = fpx - x;
      const ddy = fpy - y;
      const d = Math.hypot(ddx, ddy);
      if (d < f1) {
        f2 = f1;
        f1 = d;
        W_ID = hash(wx * 7 + 3, wy * 11 + 5);
        W_DX = ddx;
        W_DY = ddy;
      } else if (d < f2) {
        f2 = d;
      }
    }
  }
  W_F1 = f1;
  W_F2 = f2;
}

const ss = (a, b, x) => {
  const t = Math.max(0, Math.min(1, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
const mix = (a, b, t) => a + (b - a) * t;

/* ------------------------------------------------------------------------- */
/* Layer builder                                                             */
/* ------------------------------------------------------------------------- */

function buildLayer(S, fn, normalStrength) {
  const albedo = new Uint8Array(S * S * 4);
  const nrh = new Uint8Array(S * S * 4);
  const hgt = new Float32Array(S * S);
  const rgh = new Float32Array(S * S);
  const o = { r: 0, g: 0, b: 0, e: 0, h: 0, ro: 0.8 };
  for (let y = 0; y < S; y += 1) {
    const v = y / S;
    for (let x = 0; x < S; x += 1) {
      const u = x / S;
      o.e = 0;
      fn(u, v, o);
      const i = y * S + x;
      albedo[i * 4] = Math.max(0, Math.min(255, o.r * 255));
      albedo[i * 4 + 1] = Math.max(0, Math.min(255, o.g * 255));
      albedo[i * 4 + 2] = Math.max(0, Math.min(255, o.b * 255));
      albedo[i * 4 + 3] = Math.max(0, Math.min(255, o.e * 255));
      hgt[i] = o.h;
      rgh[i] = o.ro;
    }
  }
  const k = normalStrength * (S / 256);
  for (let y = 0; y < S; y += 1) {
    const ym = ((y - 1 + S) % S) * S;
    const yp = ((y + 1) % S) * S;
    const yr = y * S;
    for (let x = 0; x < S; x += 1) {
      const xm = (x - 1 + S) % S;
      const xp = (x + 1) % S;
      const dx = (hgt[yr + xp] - hgt[yr + xm]) * k;
      const dy = (hgt[yp + x] - hgt[ym + x]) * k;
      const inv = 1 / Math.hypot(dx, dy, 1);
      const i = (yr + x) * 4;
      nrh[i] = (-dx * inv * 0.5 + 0.5) * 255;
      nrh[i + 1] = (-dy * inv * 0.5 + 0.5) * 255;
      nrh[i + 2] = Math.max(0, Math.min(1, rgh[yr + x])) * 255;
      nrh[i + 3] = Math.max(0, Math.min(1, hgt[yr + x])) * 255;
    }
  }
  return { albedo, nrh };
}

const H = [1, 2, 3, 4, 5, 6, 7, 8].map((s) => makeHash(s * 7919));

const LAYERS = [
  // 0 Emerald savanna turf: woven blades, clover, golden sun patches
  {
    id: "savannaTurf",
    strength: 3.2,
    fn(u, v, o) {
      const lf = tfbm(H[0], u, v, 4, 4);
      const golden = ss(0.56, 0.74, lf);
      const b1 = tnoise(H[1], u * 96, v * 22, 96, 22);
      const b2 = tnoise(H[2], u * 24, v * 88, 24, 88);
      const blade = Math.pow(Math.max(b1, b2), 3);
      tworley(H[3], u, v, 12);
      const clover = (1 - ss(0.12, 0.24, W_F1)) * (W_ID < 0.33 ? 1 : 0);
      const fine = tfbm(H[4], u, v, 32, 3);
      let r = mix(0.2, 0.34, lf);
      let g = mix(0.42, 0.6, lf);
      let b = mix(0.12, 0.17, lf);
      r = mix(r, 0.64, golden * 0.55);
      g = mix(g, 0.6, golden * 0.4);
      b = mix(b, 0.2, golden * 0.4);
      r += blade * 0.1;
      g += blade * 0.16;
      b += blade * 0.04;
      r = mix(r, 0.28, clover * 0.8);
      g = mix(g, 0.66, clover * 0.8);
      b = mix(b, 0.22, clover * 0.8);
      const dark = 0.82 + fine * 0.3;
      o.r = r * dark;
      o.g = g * dark;
      o.b = b * dark;
      o.h = 0.3 * lf + 0.45 * blade + 0.25 * clover;
      o.ro = 0.86 - blade * 0.1;
    }
  },
  // 1 Mossy peat banks
  {
    id: "peatMoss",
    strength: 3.6,
    fn(u, v, o) {
      const lf = tfbm(H[0], u, v, 5, 5);
      const moss = ss(0.44, 0.6, tfbm(H[3], u, v, 8, 4));
      const wet = ss(0.6, 0.74, tfbm(H[4], u, v, 3, 3));
      const fine = tfbm(H[1], u, v, 32, 3);
      const k = (0.78 + fine * 0.34) * (1 - wet * 0.32);
      o.r = mix(0.24, 0.28, moss) * k;
      o.g = mix(0.17, 0.4, moss) * k;
      o.b = mix(0.1, 0.14, moss) * k;
      o.h = lf * 0.4 + moss * 0.35 + fine * 0.25;
      o.ro = 0.9 - wet * 0.55;
    }
  },
  // 2 Cracked volcanic basalt with magma vein emissive mask
  {
    id: "basalt",
    strength: 5.5,
    fn(u, v, o) {
      tworley(H[0], u, v, 6);
      const edge = W_F2 - W_F1;
      const crack = 1 - ss(0.02, 0.085, edge);
      const id = W_ID;
      const fine = tfbm(H[1], u, v, 24, 4);
      const ash = ss(0.56, 0.72, tfbm(H[2], u, v, 6, 3));
      const k = 0.82 + id * 0.32;
      let r = 0.13 * k;
      let g = 0.12 * k;
      let b = 0.13 * k;
      r = mix(r, 0.38, ash * 0.55);
      g = mix(g, 0.35, ash * 0.55);
      b = mix(b, 0.33, ash * 0.55);
      r = mix(r, 0.06, crack);
      g = mix(g, 0.03, crack);
      b = mix(b, 0.03, crack);
      o.r = r * (0.86 + fine * 0.28);
      o.g = g * (0.86 + fine * 0.28);
      o.b = b * (0.86 + fine * 0.28);
      o.e = crack * (0.45 + 0.55 * tfbm(H[3], u, v, 4, 3));
      o.h = 0.72 * (1 - crack) + fine * 0.28;
      o.ro = 0.78 - fine * 0.3 + ash * 0.15;
    }
  },
  // 3 Rippled white sand with shell flecks
  {
    id: "whiteSand",
    strength: 2.6,
    fn(u, v, o) {
      const warp = tfbm(H[0], u, v, 4, 3);
      const rip = 0.5 + 0.5 * Math.sin((v * 12 + warp * 2.2) * Math.PI * 2);
      const fleck = tnoise(H[1], u * 256, v * 256, 256, 256) > 0.94 ? 1 : 0;
      const fine = tfbm(H[2], u, v, 48, 2);
      const k = 0.88 + rip * 0.1 + fine * 0.06;
      o.r = Math.min(1, 0.88 * k + fleck * 0.1);
      o.g = Math.min(1, 0.82 * k + fleck * 0.12);
      o.b = Math.min(1, 0.66 * k + fleck * 0.16);
      o.h = rip * 0.6 + warp * 0.3 + fine * 0.1;
      o.ro = 0.92;
    }
  },
  // 4 Weathered limestone flagstones with moss grout & cyan rune circuit mask
  {
    id: "limestoneFlag",
    strength: 4.2,
    fn(u, v, o) {
      tworley(H[0], u, v, 5);
      const grout = 1 - ss(0.03, 0.08, W_F2 - W_F1);
      const id = W_ID;
      const f1 = W_F1;
      const ang = Math.atan2(W_DY, W_DX);
      const fine = tfbm(H[1], u, v, 32, 4);
      const moss = grout * ss(0.38, 0.6, tfbm(H[2], u, v, 6, 3));
      const k = (0.84 + id * 0.24) * (0.86 + fine * 0.24);
      let r = 0.72 * k;
      let g = 0.7 * k;
      let b = 0.62 * k;
      r = mix(r, 0.4, grout);
      g = mix(g, 0.38, grout);
      b = mix(b, 0.33, grout);
      r = mix(r, 0.3, moss);
      g = mix(g, 0.46, moss);
      b = mix(b, 0.18, moss);
      let rune = 0;
      if (id < 0.32) {
        const ring = 1 - ss(0.012, 0.03, Math.abs(f1 - 0.22));
        const spokes = f1 > 0.08 && f1 < 0.36 ? 1 - ss(0.0, 0.035, Math.abs(Math.sin(ang * 3)) * f1) : 0;
        const dot = 1 - ss(0.03, 0.05, f1);
        rune = Math.max(ring, spokes, dot) * (1 - grout);
      }
      o.r = mix(r, 0.36, rune * 0.6);
      o.g = mix(g, 0.52, rune * 0.6);
      o.b = mix(b, 0.6, rune * 0.6);
      o.e = rune;
      o.h = 0.8 * (1 - grout) + fine * 0.2 - rune * 0.18;
      o.ro = 0.76;
    }
  },
  // 5 Dusty ochre dirt trail with pebbles
  {
    id: "dirtTrail",
    strength: 3.8,
    fn(u, v, o) {
      const lf = tfbm(H[0], u, v, 6, 4);
      tworley(H[1], u, v, 18);
      const peb = 1 - ss(0.16, 0.3, W_F1);
      const pid = W_ID;
      const fine = tfbm(H[2], u, v, 40, 3);
      const k = 0.8 + lf * 0.36;
      o.r = mix(0.6 * k, 0.66 * (0.8 + pid * 0.3), peb * 0.8);
      o.g = mix(0.47 * k, 0.6 * (0.8 + pid * 0.3), peb * 0.8);
      o.b = mix(0.3 * k, 0.5 * (0.8 + pid * 0.3), peb * 0.8);
      o.h = lf * 0.4 + peb * 0.5 + fine * 0.1;
      o.ro = 0.88;
    }
  },
  // 6 Glossy mud with tire streaks
  {
    id: "mud",
    strength: 3.0,
    fn(u, v, o) {
      const lf = tfbm(H[0], u, v, 5, 4);
      const streak = tnoise(H[1], u * 6, v * 40, 6, 40);
      const k = 0.72 + lf * 0.42;
      o.r = 0.32 * k;
      o.g = 0.21 * k;
      o.b = 0.12 * k;
      o.h = lf * 0.6 + streak * 0.4;
      o.ro = 0.32 + lf * 0.36;
    }
  },
  // 7 Layered cliff rock (triplanar in shader)
  {
    id: "cliffRock",
    strength: 4.8,
    fn(u, v, o) {
      const warp = tfbm(H[0], u, v, 4, 4);
      const strata = 0.5 + 0.5 * Math.sin((v * 10 + warp * 1.6) * Math.PI * 2);
      tworley(H[1], u, v, 4);
      const crack = 1 - ss(0.02, 0.07, W_F2 - W_F1);
      const fine = tfbm(H[2], u, v, 32, 3);
      const k = 0.8 + fine * 0.3;
      o.r = mix(mix(0.42, 0.56, strata) * k, 0.18, crack * 0.8);
      o.g = mix(mix(0.38, 0.5, strata) * k, 0.16, crack * 0.8);
      o.b = mix(mix(0.33, 0.43, strata) * k, 0.14, crack * 0.8);
      o.h = strata * 0.45 + fine * 0.3 + (1 - crack) * 0.25;
      o.ro = 0.86;
    }
  }
];

export const TERRAIN_LAYER_IDS = LAYERS.map((l) => l.id);

function makeArrayTexture(data, S, L, srgb) {
  const tex = new THREE.DataArrayTexture(data, S, S, L);
  tex.format = THREE.RGBAFormat;
  tex.type = THREE.UnsignedByteType;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.generateMipmaps = true;
  tex.anisotropy = _anisotropy;
  tex.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.needsUpdate = true;
  return tex;
}

export function getTerrainTextureArrays() {
  const key = `terrainArrays:${_terrainSize}`;
  if (_cache.has(key)) return _cache.get(key);
  const S = _terrainSize;
  const L = LAYERS.length;
  const albedoAll = new Uint8Array(S * S * 4 * L);
  const nrhAll = new Uint8Array(S * S * 4 * L);
  for (let l = 0; l < L; l += 1) {
    const { albedo, nrh } = buildLayer(S, LAYERS[l].fn, LAYERS[l].strength);
    albedoAll.set(albedo, l * S * S * 4);
    nrhAll.set(nrh, l * S * S * 4);
  }
  const result = {
    albedo: makeArrayTexture(albedoAll, S, L, true),
    nrh: makeArrayTexture(nrhAll, S, L, false),
    size: S,
    layers: L
  };
  _cache.set(key, result);
  return result;
}

/* ------------------------------------------------------------------------- */
/* 2D detail textures for assets (multiply vertex colors) + bump maps         */
/* ------------------------------------------------------------------------- */

function canvasFromFn(S, fn, alpha = false) {
  const c = document.createElement("canvas");
  c.width = S;
  c.height = S;
  const ctx = c.getContext("2d");
  const img = ctx.createImageData(S, S);
  const bump = document.createElement("canvas");
  bump.width = S;
  bump.height = S;
  const bctx = bump.getContext("2d");
  const bimg = bctx.createImageData(S, S);
  const o = { v: 1, h: 0.5, a: 1 };
  for (let y = 0; y < S; y += 1) {
    for (let x = 0; x < S; x += 1) {
      o.a = 1;
      fn(x / S, y / S, o);
      const i = (y * S + x) * 4;
      const val = Math.max(0, Math.min(255, o.v * 255));
      img.data[i] = val;
      img.data[i + 1] = val;
      img.data[i + 2] = val;
      img.data[i + 3] = alpha ? Math.max(0, Math.min(255, o.a * 255)) : 255;
      const hv = Math.max(0, Math.min(255, o.h * 255));
      bimg.data[i] = hv;
      bimg.data[i + 1] = hv;
      bimg.data[i + 2] = hv;
      bimg.data[i + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  bctx.putImageData(bimg, 0, 0);
  return { canvas: c, bumpCanvas: bump };
}

function toTex(canvas, srgb = true, repeat = true) {
  const t = new THREE.CanvasTexture(canvas);
  if (repeat) {
    t.wrapS = THREE.RepeatWrapping;
    t.wrapT = THREE.RepeatWrapping;
  }
  t.anisotropy = _anisotropy;
  t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  t.needsUpdate = true;
  return t;
}

const DETAIL_FNS = {
  bark(u, v, o) {
    const fib = tnoise(H[0], u * 14, v * 3, 14, 3) * 0.5 + tnoise(H[1], u * 40, v * 6, 40, 6) * 0.5;
    tworley(H[2], u, v, 5);
    const knot = 1 - ss(0.05, 0.16, W_F1);
    o.v = 0.58 + fib * 0.38 - knot * 0.25;
    o.h = fib * 0.8 + (1 - knot) * 0.2;
  },
  leaf(u, v, o) {
    tworley(H[0], u, v, 9);
    const blob = 1 - W_F1;
    const fine = tfbm(H[1], u, v, 16, 3);
    o.v = 0.62 + blob * 0.32 + fine * 0.14;
    o.h = blob * 0.75 + fine * 0.25;
  },
  stone(u, v, o) {
    const f = tfbm(H[0], u, v, 6, 5);
    tworley(H[1], u, v, 5);
    const crack = 1 - ss(0.02, 0.07, W_F2 - W_F1);
    o.v = 0.66 + f * 0.36 - crack * 0.3;
    o.h = f * 0.7 + (1 - crack) * 0.3;
  },
  wood(u, v, o) {
    const plank = Math.abs(Math.sin(v * 4 * Math.PI));
    const seam = 1 - ss(0.0, 0.08, plank);
    const grain = tnoise(H[0], u * 4, v * 64, 4, 64);
    o.v = 0.64 + grain * 0.3 - seam * 0.35;
    o.h = grain * 0.6 + (1 - seam) * 0.4;
  },
  coral(u, v, o) {
    tworley(H[0], u, v, 22);
    const pore = 1 - ss(0.08, 0.2, W_F1);
    const f = tfbm(H[1], u, v, 8, 3);
    o.v = 0.78 + f * 0.24 - pore * 0.28;
    o.h = 1 - pore * 0.8;
  },
  marble(u, v, o) {
    const w = tfbm(H[0], u, v, 4, 5);
    const vein = 1 - ss(0.0, 0.07, Math.abs(Math.sin((u * 3 + v * 2 + w * 3.2) * Math.PI * 2)));
    const f = tfbm(H[1], u, v, 24, 3);
    o.v = 0.9 + f * 0.1 - vein * 0.32;
    o.h = f * 0.6 + (1 - vein) * 0.4;
  },
  metal(u, v, o) {
    const brush = tnoise(H[0], u * 220, v * 4, 220, 4);
    o.v = 0.84 + brush * 0.16;
    o.h = brush;
  },
  cloth(u, v, o) {
    const weave = (Math.sin(u * 128 * Math.PI) * Math.sin(v * 128 * Math.PI)) * 0.5 + 0.5;
    const f = tfbm(H[1], u, v, 8, 3);
    o.v = 0.8 + weave * 0.12 + f * 0.1;
    o.h = weave;
  }
};

export function getDetailTextures(kind, S = 256) {
  const key = `detail:${kind}:${S}`;
  if (_cache.has(key)) return _cache.get(key);
  const { canvas, bumpCanvas } = canvasFromFn(S, DETAIL_FNS[kind] || DETAIL_FNS.stone);
  const out = { map: toTex(canvas, true), bumpMap: toTex(bumpCanvas, false) };
  _cache.set(key, out);
  return out;
}

/* ------------------------------------------------------------------------- */
/* Sprite / UI-in-world textures                                             */
/* ------------------------------------------------------------------------- */

export function getGrassBladeTexture() {
  const key = "grassBlade";
  if (_cache.has(key)) return _cache.get(key);
  const W = 128;
  const Hh = 256;
  const c = document.createElement("canvas");
  c.width = W;
  c.height = Hh;
  const ctx = c.getContext("2d");
  const rnd = makeHash(99);
  for (let i = 0; i < 9; i += 1) {
    const baseX = 14 + (i / 8) * (W - 28) + (rnd(i, 1) - 0.5) * 10;
    const tipX = baseX + (rnd(i, 2) - 0.5) * 46;
    const tipY = 6 + rnd(i, 3) * 70;
    const w = 7 + rnd(i, 4) * 6;
    const grad = ctx.createLinearGradient(0, Hh, 0, tipY);
    grad.addColorStop(0, "rgb(96,108,92)");
    grad.addColorStop(0.55, "rgb(198,214,180)");
    grad.addColorStop(1, "rgb(255,255,232)");
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(baseX - w, Hh);
    ctx.quadraticCurveTo(baseX - w * 0.5, (Hh + tipY) * 0.5, tipX, tipY);
    ctx.quadraticCurveTo(baseX + w * 0.6, (Hh + tipY) * 0.5, baseX + w, Hh);
    ctx.closePath();
    ctx.fill();
  }
  const t = toTex(c, true, false);
  t.wrapS = THREE.ClampToEdgeWrapping;
  t.wrapT = THREE.ClampToEdgeWrapping;
  _cache.set(key, t);
  return t;
}

// 6 tiles @64px: 0 soft orb, 1 leaf, 2 heart (pixel), 3 music note (pixel), 4 star sparkle, 5 dust puff
export const PARTICLE_TILES = { orb: 0, leaf: 1, heart: 2, note: 3, star: 4, dust: 5 };
export const PARTICLE_TILE_COUNT = 6;

function drawPixelBitmap(ctx, ox, oy, rows, scale) {
  for (let y = 0; y < rows.length; y += 1) {
    for (let x = 0; x < rows[y].length; x += 1) {
      const ch = rows[y][x];
      if (ch === ".") continue;
      ctx.fillStyle = ch === "W" ? "#ffffff" : ch === "S" ? "#d8d8d8" : "#9a9a9a";
      ctx.fillRect(ox + x * scale, oy + y * scale, scale, scale);
    }
  }
}

export function getParticleAtlasTexture() {
  const key = "particleAtlas";
  if (_cache.has(key)) return _cache.get(key);
  const T = 64;
  const c = document.createElement("canvas");
  c.width = T * PARTICLE_TILE_COUNT;
  c.height = T;
  const ctx = c.getContext("2d");
  // 0 orb
  let g = ctx.createRadialGradient(32, 32, 0, 32, 32, 30);
  g.addColorStop(0, "rgba(255,255,255,1)");
  g.addColorStop(0.35, "rgba(255,255,255,0.75)");
  g.addColorStop(1, "rgba(255,255,255,0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, T, T);
  // 1 leaf
  ctx.save();
  ctx.translate(T + 32, 32);
  ctx.rotate(-0.6);
  ctx.fillStyle = "#e8f0e0";
  ctx.beginPath();
  ctx.ellipse(0, 0, 22, 10, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "#a0a898";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-20, 0);
  ctx.lineTo(20, 0);
  ctx.stroke();
  ctx.restore();
  // 2 heart / 3 note (pixel bitmaps, no glyphs)
  ctx.imageSmoothingEnabled = false;
  drawPixelBitmap(ctx, T * 2 + 4, 8, [
    ".WW...WW.",
    "WWWW.WWWW",
    "WWWWWWWWW",
    "WWWWWWWWW",
    ".WWWWWWW.",
    "..WWWWW..",
    "...WWW...",
    "....W...."
  ], 6);
  drawPixelBitmap(ctx, T * 3 + 10, 4, [
    "....WWWW",
    "....WSSW",
    "....W..W",
    "....W..W",
    "....W..W",
    ".WWWW.WW",
    "WWWWWWWW",
    "WWWW.WW.",
    ".WW....."
  ], 6);
  // 4 star sparkle
  ctx.save();
  ctx.translate(T * 4 + 32, 32);
  g = ctx.createRadialGradient(0, 0, 0, 0, 0, 30);
  g.addColorStop(0, "rgba(255,255,255,1)");
  g.addColorStop(0.2, "rgba(255,255,255,0.6)");
  g.addColorStop(1, "rgba(255,255,255,0)");
  ctx.fillStyle = g;
  ctx.beginPath();
  for (let i = 0; i < 8; i += 1) {
    const a = (i / 8) * Math.PI * 2;
    const r = i % 2 === 0 ? 30 : 7;
    ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  ctx.closePath();
  ctx.fill();
  ctx.restore();
  // 5 dust puff
  const dh = makeHash(5);
  for (let i = 0; i < 7; i += 1) {
    const px = T * 5 + 18 + dh(i, 1) * 28;
    const py = 18 + dh(i, 2) * 28;
    const pr = 9 + dh(i, 3) * 10;
    g = ctx.createRadialGradient(px, py, 0, px, py, pr);
    g.addColorStop(0, "rgba(255,255,255,0.55)");
    g.addColorStop(1, "rgba(255,255,255,0)");
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(px, py, pr, 0, Math.PI * 2);
    ctx.fill();
  }
  const t = toTex(c, true, false);
  _cache.set(key, t);
  return t;
}

export function getContactShadowTexture() {
  const key = "contactShadow";
  if (_cache.has(key)) return _cache.get(key);
  const c = document.createElement("canvas");
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext("2d");
  const g = ctx.createRadialGradient(64, 64, 4, 64, 64, 62);
  g.addColorStop(0, "rgba(0,0,0,0.78)");
  g.addColorStop(0.45, "rgba(0,0,0,0.42)");
  g.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  const t = toTex(c, false, false);
  _cache.set(key, t);
  return t;
}

// 2-frame pixel-art face atlas (open / blink). Drawn on a transparent canvas.
export function getTrainerFaceTexture() {
  const key = "trainerFace";
  if (_cache.has(key)) return _cache.get(key);
  const c = document.createElement("canvas");
  c.width = 64;
  c.height = 32;
  const ctx = c.getContext("2d");
  ctx.imageSmoothingEnabled = false;
  const px = (x, y, col, w = 1, h = 1) => {
    ctx.fillStyle = col;
    ctx.fillRect(x, y, w, h);
  };
  for (let f = 0; f < 2; f += 1) {
    const ox = f * 32;
    if (f === 0) {
      // eyes: dark iris with white highlight
      px(ox + 8, 12, "#1b1530", 4, 6);
      px(ox + 20, 12, "#1b1530", 4, 6);
      px(ox + 8, 12, "#3b2f6b", 4, 2);
      px(ox + 20, 12, "#3b2f6b", 4, 2);
      px(ox + 9, 13, "#ffffff", 2, 2);
      px(ox + 21, 13, "#ffffff", 2, 2);
    } else {
      px(ox + 8, 16, "#1b1530", 4, 1);
      px(ox + 20, 16, "#1b1530", 4, 1);
    }
    // blush
    px(ox + 5, 19, "rgba(244,114,182,0.75)", 3, 2);
    px(ox + 24, 19, "rgba(244,114,182,0.75)", 3, 2);
    // smile
    px(ox + 14, 21, "#7c2d12", 4, 1);
    px(ox + 13, 20, "#7c2d12", 1, 1);
    px(ox + 18, 20, "#7c2d12", 1, 1);
  }
  const t = new THREE.CanvasTexture(c);
  t.magFilter = THREE.NearestFilter;
  t.minFilter = THREE.NearestFilter;
  t.generateMipmaps = false;
  t.colorSpace = THREE.SRGBColorSpace;
  t.repeat.set(0.5, 1);
  _cache.set(key, t);
  return t;
}

export function getSafariBallCamoTexture() {
  const key = "safariCamo";
  if (_cache.has(key)) return _cache.get(key);
  const c = document.createElement("canvas");
  c.width = 256;
  c.height = 128;
  const ctx = c.getContext("2d");
  ctx.fillStyle = "#4d7c0f";
  ctx.fillRect(0, 0, 256, 128);
  const h = makeHash(42);
  for (let i = 0; i < 26; i += 1) {
    ctx.fillStyle = i % 3 === 0 ? "#a3a635" : "#2f5208";
    ctx.beginPath();
    const x = h(i, 1) * 256;
    const y = h(i, 2) * 64;
    ctx.ellipse(x, y, 10 + h(i, 3) * 16, 6 + h(i, 4) * 9, h(i, 5) * 3, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = "#f8fafc";
  ctx.fillRect(0, 64, 256, 64);
  const t = toTex(c, true, false);
  _cache.set(key, t);
  return t;
}

export function getBannerTexture(label, hex) {
  const key = `banner:${label}:${hex}`;
  if (_cache.has(key)) return _cache.get(key);
  const c = document.createElement("canvas");
  c.width = 128;
  c.height = 256;
  const ctx = c.getContext("2d");
  ctx.fillStyle = hex;
  ctx.fillRect(0, 0, 128, 256);
  ctx.fillStyle = "rgba(255,255,255,0.18)";
  for (let y = 0; y < 256; y += 6) ctx.fillRect(0, y, 128, 2);
  ctx.fillStyle = "#fef3c7";
  ctx.fillRect(8, 8, 112, 6);
  ctx.fillRect(8, 216, 112, 6);
  // simple pixel safari-ball emblem
  ctx.imageSmoothingEnabled = false;
  ctx.fillStyle = "#081020";
  ctx.beginPath();
  ctx.arc(64, 92, 34, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#4ade80";
  ctx.beginPath();
  ctx.arc(64, 92, 30, Math.PI, 0);
  ctx.fill();
  ctx.fillStyle = "#f8fafc";
  ctx.beginPath();
  ctx.arc(64, 92, 30, 0, Math.PI);
  ctx.fill();
  ctx.fillStyle = "#081020";
  ctx.fillRect(34, 89, 60, 6);
  ctx.beginPath();
  ctx.arc(64, 92, 9, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#f8fafc";
  ctx.beginPath();
  ctx.arc(64, 92, 5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#fef3c7";
  ctx.font = "bold 18px sans-serif";
  ctx.textAlign = "center";
  ctx.fillText(label, 64, 170, 116);
  // notched tail
  ctx.globalCompositeOperation = "destination-out";
  ctx.beginPath();
  ctx.moveTo(0, 256);
  ctx.lineTo(64, 228);
  ctx.lineTo(128, 256);
  ctx.closePath();
  ctx.fill();
  const t = toTex(c, true, false);
  _cache.set(key, t);
  return t;
}

export function getSignTexture(label) {
  const key = `sign:${label}`;
  if (_cache.has(key)) return _cache.get(key);
  const c = document.createElement("canvas");
  c.width = 256;
  c.height = 96;
  const ctx = c.getContext("2d");
  ctx.fillStyle = "#8a5a2b";
  ctx.fillRect(0, 0, 256, 96);
  ctx.fillStyle = "rgba(0,0,0,0.18)";
  for (let y = 0; y < 96; y += 12) ctx.fillRect(0, y, 256, 2);
  ctx.strokeStyle = "#5b3716";
  ctx.lineWidth = 8;
  ctx.strokeRect(4, 4, 248, 88);
  ctx.fillStyle = "#fff7e0";
  ctx.font = "bold 38px sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(label, 128, 50, 230);
  const t = toTex(c, true, false);
  _cache.set(key, t);
  return t;
}

export function disposeTextureCache() {
  for (const v of _cache.values()) {
    if (v?.isTexture) v.dispose();
    else if (v && typeof v === "object") {
      for (const t of Object.values(v)) if (t?.isTexture) t.dispose();
    }
  }
  _cache.clear();
}
