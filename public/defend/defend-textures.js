// Procedural PBR Texture Generator & Custom GLSL Shaders for DEFEND!
// Generates tileable albedoMap, bumpMap, roughnessMap (anisotropy=8, RepeatWrapping),
// 8-layer DataArrayTexture terrain stacks, plus custom GLSL Water, Magma, Rune Sigil,
// Aegis Hex Shield Dome, Volumetric Light Shafts, and Cloud Shadow terrain shaders.
// Strictly ZERO Emojis and ZERO SVG.

import * as THREE from "three";

const _cache = new Map();
let _anisotropy = 8;
let _terrainSize = 256;

export function configureDefendTextureQuality({ anisotropy = 8, terrainSize = 256 } = {}) {
  _anisotropy = Math.max(1, Math.min(8, anisotropy));
  _terrainSize = terrainSize;
}

/* ------------------------------------------------------------------------- */
/* Tileable procedural noise                                                 */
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
const H = [1, 2, 3, 4, 5, 6, 7, 8].map((s) => makeHash(s * 7919));

/* ------------------------------------------------------------------------- */
/* 8-Layer Terrain DataArrayTexture (albedo+emissive, normal+rough+height)   */
/* ------------------------------------------------------------------------- */

function buildTerrainLayer(S, fn, normalStrength) {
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

const TERRAIN_LAYERS = [
  // 0 Woven grass turf with clover micro-details
  {
    id: "grassTurf",
    strength: 3.4,
    fn(u, v, o) {
      const lf = tfbm(H[0], u, v, 4, 4);
      const sun = ss(0.54, 0.74, lf);
      const b1 = tnoise(H[1], u * 80, v * 20, 80, 20);
      const b2 = tnoise(H[2], u * 22, v * 80, 22, 80);
      const blade = Math.pow(Math.max(b1, b2), 2.8);
      tworley(H[3], u, v, 10);
      const clover = (1 - ss(0.11, 0.23, W_F1)) * (W_ID < 0.36 ? 1 : 0);
      const fine = tfbm(H[4], u, v, 28, 3);
      let r = mix(0.18, 0.31, lf);
      let g = mix(0.45, 0.65, lf);
      let b = mix(0.14, 0.2, lf);
      r = mix(r, 0.55, sun * 0.4);
      g = mix(g, 0.66, sun * 0.35);
      r += blade * 0.08;
      g += blade * 0.15;
      r = mix(r, 0.24, clover * 0.75);
      g = mix(g, 0.72, clover * 0.75);
      b = mix(b, 0.25, clover * 0.75);
      const shade = 0.84 + fine * 0.28;
      o.r = r * shade;
      o.g = g * shade;
      o.b = b * shade;
      o.h = 0.3 * lf + 0.45 * blade + 0.25 * clover;
      o.ro = 0.85 - blade * 0.1;
    }
  },
  // 1 Mossy forest peat
  {
    id: "mossPeat",
    strength: 3.6,
    fn(u, v, o) {
      const lf = tfbm(H[0], u, v, 5, 4);
      const moss = ss(0.42, 0.62, tfbm(H[3], u, v, 8, 4));
      const wet = ss(0.58, 0.74, tfbm(H[4], u, v, 3, 3));
      const fine = tfbm(H[1], u, v, 32, 3);
      const k = (0.78 + fine * 0.32) * (1 - wet * 0.28);
      o.r = mix(0.21, 0.22, moss) * k;
      o.g = mix(0.18, 0.44, moss) * k;
      o.b = mix(0.11, 0.16, moss) * k;
      o.h = lf * 0.4 + moss * 0.35 + fine * 0.25;
      o.ro = 0.88 - wet * 0.5;
    }
  },
  // 2 Striated volcanic basalt with magma vein emissive mask
  {
    id: "basalt",
    strength: 5.2,
    fn(u, v, o) {
      tworley(H[0], u, v, 6);
      const crack = 1 - ss(0.02, 0.085, W_F2 - W_F1);
      const fine = tfbm(H[1], u, v, 24, 4);
      const strata = 0.5 + 0.5 * Math.sin((u * 8 + v * 4 + fine * 1.4) * Math.PI * 2);
      const k = 0.78 + W_ID * 0.3 + strata * 0.12;
      o.r = mix(0.16 * k, 0.05, crack) * (0.85 + fine * 0.28);
      o.g = mix(0.14 * k, 0.03, crack) * (0.85 + fine * 0.28);
      o.b = mix(0.15 * k, 0.03, crack) * (0.85 + fine * 0.28);
      o.e = crack * (0.45 + 0.55 * tfbm(H[3], u, v, 4, 3));
      o.h = 0.72 * (1 - crack) + fine * 0.28;
      o.ro = 0.76 - fine * 0.26;
    }
  },
  // 3 Carved limestone flagstones with moss grout & cyan rune circuit mask
  {
    id: "limestoneFlag",
    strength: 4.2,
    fn(u, v, o) {
      tworley(H[0], u, v, 5);
      const grout = 1 - ss(0.03, 0.08, W_F2 - W_F1);
      const id = W_ID;
      const f1 = W_F1;
      const ang = Math.atan2(W_DY, W_DX);
      const fine = tfbm(H[1], u, v, 28, 3);
      const moss = grout * ss(0.4, 0.62, tfbm(H[2], u, v, 6, 3));
      const k = (0.84 + id * 0.22) * (0.86 + fine * 0.22);
      let r = 0.7 * k;
      let g = 0.69 * k;
      let b = 0.63 * k;
      r = mix(r, 0.38, grout);
      g = mix(g, 0.37, grout);
      b = mix(b, 0.34, grout);
      r = mix(r, 0.26, moss);
      g = mix(g, 0.45, moss);
      b = mix(b, 0.19, moss);
      let rune = 0;
      if (id < 0.28) {
        const ring = 1 - ss(0.012, 0.03, Math.abs(f1 - 0.22));
        const spokes = f1 > 0.08 && f1 < 0.34 ? 1 - ss(0.0, 0.035, Math.abs(Math.sin(ang * 3)) * f1) : 0;
        rune = Math.max(ring, spokes) * (1 - grout);
      }
      o.r = mix(r, 0.36, rune * 0.6);
      o.g = mix(g, 0.56, rune * 0.6);
      o.b = mix(b, 0.68, rune * 0.6);
      o.e = rune;
      o.h = 0.8 * (1 - grout) + fine * 0.2 - rune * 0.15;
      o.ro = 0.72;
    }
  },
  // 4 Cobblestone & dirt road with beveled pebbles
  {
    id: "cobbleRoad",
    strength: 4.0,
    fn(u, v, o) {
      const lf = tfbm(H[0], u, v, 6, 4);
      tworley(H[1], u, v, 10);
      const cobble = 1 - ss(0.24, 0.42, W_F1);
      const fine = tfbm(H[2], u, v, 36, 3);
      const k = 0.82 + lf * 0.3;
      const ck = 0.76 + W_ID * 0.28;
      o.r = mix(0.56 * k, 0.68 * ck, cobble * 0.75);
      o.g = mix(0.44 * k, 0.59 * ck, cobble * 0.75);
      o.b = mix(0.29 * k, 0.48 * ck, cobble * 0.75);
      o.h = lf * 0.3 + cobble * 0.55 + fine * 0.15;
      o.ro = 0.84 - cobble * 0.15;
    }
  },
  // 5 Weathered timber planks (bridges)
  {
    id: "timberPlank",
    strength: 4.4,
    fn(u, v, o) {
      const plankRow = Math.floor(v * 6);
      const gapV = Math.min(Math.abs(v * 6 - plankRow), Math.abs(v * 6 - (plankRow + 1)));
      const seam = 1 - ss(0.02, 0.06, gapV);
      const grain = tfbm(H[0], u * 2.5 + plankRow * 0.37, v * 18, 8, 3);
      const fine = tnoise(H[1], u * 16, v * 96, 16, 96);
      const k = (0.78 + grain * 0.34) * (1 - seam * 0.55);
      o.r = 0.52 * k;
      o.g = 0.34 * k;
      o.b = 0.19 * k;
      o.h = (1 - seam * 0.75) * (0.6 + grain * 0.25 + fine * 0.15);
      o.ro = 0.78 + seam * 0.15;
    }
  },
  // 6 Starlit observatory obsidian slate
  {
    id: "starlightSlate",
    strength: 3.6,
    fn(u, v, o) {
      tworley(H[0], u, v, 6);
      const grout = 1 - ss(0.025, 0.065, W_F2 - W_F1);
      const fine = tfbm(H[1], u, v, 24, 3);
      const fleck = tnoise(H[2], u * 96, v * 96, 96, 96) > 0.9 ? 1 : 0;
      const k = (0.8 + W_ID * 0.25) * (0.85 + fine * 0.25);
      o.r = mix(0.14 * k, 0.08, grout) + fleck * 0.25;
      o.g = mix(0.16 * k, 0.09, grout) + fleck * 0.28;
      o.b = mix(0.28 * k, 0.16, grout) + fleck * 0.45;
      o.e = fleck * 0.65;
      o.h = 0.78 * (1 - grout) + fine * 0.22;
      o.ro = 0.52 + grout * 0.35;
    }
  },
  // 7 Layered cliff rock strata (triplanar in shader)
  {
    id: "cliffRock",
    strength: 4.8,
    fn(u, v, o) {
      const warp = tfbm(H[0], u, v, 4, 4);
      const strata = 0.5 + 0.5 * Math.sin((v * 10 + warp * 1.6) * Math.PI * 2);
      tworley(H[1], u, v, 4);
      const crack = 1 - ss(0.02, 0.07, W_F2 - W_F1);
      const fine = tfbm(H[2], u, v, 28, 3);
      const k = 0.82 + fine * 0.28;
      o.r = mix(mix(0.41, 0.55, strata) * k, 0.18, crack * 0.75);
      o.g = mix(mix(0.37, 0.49, strata) * k, 0.16, crack * 0.75);
      o.b = mix(mix(0.32, 0.42, strata) * k, 0.14, crack * 0.75);
      o.h = strata * 0.45 + fine * 0.3 + (1 - crack) * 0.25;
      o.ro = 0.85;
    }
  }
];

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

export function getDefendTerrainTextureArrays() {
  const key = `terrainArrays:${_terrainSize}`;
  if (_cache.has(key)) return _cache.get(key);
  const S = _terrainSize;
  const L = TERRAIN_LAYERS.length;
  const albedoAll = new Uint8Array(S * S * 4 * L);
  const nrhAll = new Uint8Array(S * S * 4 * L);
  for (let l = 0; l < L; l += 1) {
    const { albedo, nrh } = buildTerrainLayer(S, TERRAIN_LAYERS[l].fn, TERRAIN_LAYERS[l].strength);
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
/* Procedural PBR Material Texture Sets (albedoMap + bumpMap + roughnessMap) */
/* ------------------------------------------------------------------------- */

const PBR_GENERATORS = {
  brick(u, v, o) {
    const row = Math.floor(v * 6);
    const shift = (row % 2) * 0.5;
    const bu = (u * 3 + shift) % 1;
    const bv = (v * 6) % 1;
    const mortar = 1 - ss(0.04, 0.1, Math.min(bu, 1 - bu, bv, 1 - bv));
    const grain = tfbm(H[0], u, v, 16, 3);
    const tone = 0.78 + tnoise(H[1], Math.floor(u * 3 + shift) + 1, row + 1, 12, 12) * 0.25;
    o.v = mix((0.76 + grain * 0.2) * tone, 0.54, mortar);
    o.h = (1 - mortar * 0.85) * (0.65 + grain * 0.35);
    o.ro = mix(0.82, 0.95, mortar);
  },
  timber(u, v, o) {
    const plank = Math.floor(u * 4);
    const seam = 1 - ss(0.02, 0.055, Math.min((u * 4) % 1, 1 - ((u * 4) % 1)));
    const grain = tfbm(H[0], u * 16 + plank * 0.7, v * 2.5, 16, 3);
    o.v = (0.7 + grain * 0.28) * (1 - seam * 0.45);
    o.h = (1 - seam * 0.75) * (0.55 + grain * 0.45);
    o.ro = 0.76 + seam * 0.16;
  },
  stone(u, v, o) {
    tworley(H[0], u, v, 5);
    const seam = 1 - ss(0.02, 0.07, W_F2 - W_F1);
    const fine = tfbm(H[1], u, v, 24, 3);
    o.v = mix(0.75 + W_ID * 0.2, 0.48, seam) * (0.86 + fine * 0.24);
    o.h = (1 - seam * 0.7) * (0.6 + fine * 0.4);
    o.ro = 0.8 + seam * 0.14;
  },
  brass(u, v, o) {
    const brush = tnoise(H[0], u * 4, v * 64, 4, 64);
    const fine = tfbm(H[1], u, v, 16, 2);
    o.v = 0.86 + brush * 0.12 + fine * 0.04;
    o.h = 0.5 + brush * 0.3 + fine * 0.2;
    o.ro = 0.26 + brush * 0.16;
  },
  iron(u, v, o) {
    const brush = tfbm(H[0], u, v, 18, 3);
    const rx = ((u * 4) % 1) - 0.5;
    const rz = ((v * 4) % 1) - 0.5;
    const rivet = 1 - ss(0.14, 0.24, Math.hypot(rx, rz));
    o.v = 0.76 + brush * 0.18 + rivet * 0.12;
    o.h = 0.45 + brush * 0.25 + rivet * 0.3;
    o.ro = 0.38 - rivet * 0.12 + brush * 0.14;
  },
  leaf(u, v, o) {
    tworley(H[0], u, v, 8);
    const blob = 1 - W_F1;
    const fine = tfbm(H[1], u, v, 16, 3);
    o.v = 0.68 + blob * 0.24 + fine * 0.12;
    o.h = blob * 0.7 + fine * 0.3;
    o.ro = 0.72;
  },
  crystal(u, v, o) {
    tworley(H[0], u, v, 6);
    const facet = 1 - ss(0.02, 0.09, W_F2 - W_F1);
    o.v = 0.82 + W_ID * 0.18 - facet * 0.14;
    o.h = 0.75 - facet * 0.45;
    o.ro = 0.14 + facet * 0.25;
  }
};

function makePbrTex(canvas, srgb = false) {
  const t = new THREE.CanvasTexture(canvas);
  t.wrapS = THREE.RepeatWrapping;
  t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = _anisotropy;
  t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  t.needsUpdate = true;
  return t;
}

export function getPbrMaps(kind = "stone") {
  const key = `pbr:${kind}`;
  if (_cache.has(key)) return _cache.get(key);
  const fn = PBR_GENERATORS[kind] || PBR_GENERATORS.stone;
  const S = 128;

  const alb = document.createElement("canvas");
  const bmp = document.createElement("canvas");
  const rgh = document.createElement("canvas");
  alb.width = bmp.width = rgh.width = S;
  alb.height = bmp.height = rgh.height = S;

  const actx = alb.getContext("2d");
  const bctx = bmp.getContext("2d");
  const rctx = rgh.getContext("2d");
  const aImg = actx.createImageData(S, S);
  const bImg = bctx.createImageData(S, S);
  const rImg = rctx.createImageData(S, S);
  const o = { v: 1, h: 0.5, ro: 0.7 };

  for (let y = 0; y < S; y += 1) {
    for (let x = 0; x < S; x += 1) {
      fn(x / S, y / S, o);
      const i = (y * S + x) * 4;
      const av = Math.max(0, Math.min(255, o.v * 255));
      const hv = Math.max(0, Math.min(255, o.h * 255));
      const rv = Math.max(0, Math.min(255, o.ro * 255));
      aImg.data[i] = aImg.data[i + 1] = aImg.data[i + 2] = av;
      aImg.data[i + 3] = 255;
      bImg.data[i] = bImg.data[i + 1] = bImg.data[i + 2] = hv;
      bImg.data[i + 3] = 255;
      rImg.data[i] = rImg.data[i + 1] = rImg.data[i + 2] = rv;
      rImg.data[i + 3] = 255;
    }
  }
  actx.putImageData(aImg, 0, 0);
  bctx.putImageData(bImg, 0, 0);
  rctx.putImageData(rImg, 0, 0);

  const maps = {
    map: makePbrTex(alb, true),
    bumpMap: makePbrTex(bmp, false),
    roughnessMap: makePbrTex(rgh, false)
  };
  _cache.set(key, maps);
  return maps;
}

export function getContactShadowTexture() {
  if (_cache.has("contactShadow")) return _cache.get("contactShadow");
  const c = document.createElement("canvas");
  c.width = 64;
  c.height = 64;
  const ctx = c.getContext("2d");
  const g = ctx.createRadialGradient(32, 32, 3, 32, 32, 30);
  g.addColorStop(0, "rgba(6, 12, 22, 0.55)");
  g.addColorStop(0.55, "rgba(6, 12, 22, 0.24)");
  g.addColorStop(1, "rgba(6, 12, 22, 0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 64, 64);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.needsUpdate = true;
  _cache.set("contactShadow", t);
  return t;
}

export function getClassBannerTexture(className = "4A", colorHex = "#38bdf8") {
  const key = `banner:${className}:${colorHex}`;
  if (_cache.has(key)) return _cache.get(key);
  const c = document.createElement("canvas");
  c.width = 128;
  c.height = 192;
  const ctx = c.getContext("2d");
  ctx.fillStyle = colorHex;
  ctx.fillRect(0, 0, 128, 192);
  // Gold heraldic border
  ctx.strokeStyle = "#fde047";
  ctx.lineWidth = 8;
  ctx.strokeRect(8, 8, 112, 176);
  // Shield chevron
  ctx.fillStyle = "rgba(8, 15, 36, 0.72)";
  ctx.beginPath();
  ctx.moveTo(22, 38);
  ctx.lineTo(106, 38);
  ctx.lineTo(106, 114);
  ctx.lineTo(64, 152);
  ctx.lineTo(22, 114);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = "#facc15";
  ctx.lineWidth = 4;
  ctx.stroke();

  ctx.fillStyle = "#f8fafc";
  ctx.font = "900 34px Nunito, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(String(className).toUpperCase().slice(0, 5), 64, 92);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = _anisotropy;
  tex.needsUpdate = true;
  _cache.set(key, tex);
  return tex;
}

/* ------------------------------------------------------------------------- */
/* Custom GLSL Shaders (Terrain Splat, Water, Magma, Runes, Aegis, Shafts)   */
/* ------------------------------------------------------------------------- */

export const DEFEND_GLSL_NOISE = /* glsl */ `
float dfHash(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}
float dfNoise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(dfHash(i), dfHash(i + vec2(1.0, 0.0)), u.x),
             mix(dfHash(i + vec2(0.0, 1.0)), dfHash(i + vec2(1.0, 1.0)), u.x), u.y);
}
float dfFbm(vec2 p) {
  float s = 0.0;
  float a = 0.5;
  for (int i = 0; i < 4; i++) {
    s += a * dfNoise(p);
    p *= 2.03;
    a *= 0.5;
  }
  return s;
}
float dfCloudShadow(vec2 xz, float t) {
  vec2 p = xz * 0.055 + vec2(t * 0.022, t * 0.011);
  float c = dfFbm(p);
  return mix(1.0, 0.58, smoothstep(0.45, 0.66, c));
}
`;

export function patchDefendStandardMaterial(material, opts = {}) {
  const {
    key = "base",
    uniforms = {},
    vertexHeader = "",
    vertexBegin = "",
    fragmentHeader = "",
    fragmentMap = null,
    fragmentRoughness = null,
    fragmentNormal = null,
    fragmentEmissive = "",
    cloudShadows = true
  } = opts;

  material.onBeforeCompile = (shader) => {
    for (const k of Object.keys(uniforms)) shader.uniforms[k] = uniforms[k];
    shader.uniforms.uDfTime = shader.uniforms.uDfTime || uniforms.uDfTime;

    shader.vertexShader = shader.vertexShader
      .replace(
        "#include <common>",
        `#include <common>
         uniform float uDfTime;
         varying vec3 vDfWorld;
         varying vec3 vDfWNormal;
         ${DEFEND_GLSL_NOISE}
         ${vertexHeader}`
      )
      .replace("#include <begin_vertex>", `#include <begin_vertex>\n${vertexBegin}`)
      .replace(
        "#include <project_vertex>",
        `{
           vec4 dfWp = vec4(transformed, 1.0);
           vec3 dfN = objectNormal;
           #ifdef USE_INSTANCING
             dfWp = instanceMatrix * dfWp;
             dfN = mat3(instanceMatrix) * dfN;
           #endif
           dfWp = modelMatrix * dfWp;
           vDfWorld = dfWp.xyz;
           vDfWNormal = normalize(mat3(modelMatrix) * dfN);
         }
         #include <project_vertex>`
      );

    let fs = shader.fragmentShader.replace(
      "#include <common>",
      `#include <common>
       uniform float uDfTime;
       varying vec3 vDfWorld;
       varying vec3 vDfWNormal;
       ${DEFEND_GLSL_NOISE}
       ${fragmentHeader}`
    );
    fs = fs.replace(
      "#include <clipping_planes_fragment>",
      `#include <clipping_planes_fragment>
       vec3 dfEmissive = vec3(0.0);
       float dfRough = -1.0;
       vec3 dfNormalW = vec3(0.0);
       float dfCloud = 1.0;`
    );
    if (fragmentMap !== null) fs = fs.replace("#include <map_fragment>", fragmentMap);
    if (fragmentRoughness !== null) fs = fs.replace("#include <roughnessmap_fragment>", fragmentRoughness);
    if (fragmentNormal !== null) fs = fs.replace("#include <normal_fragment_maps>", fragmentNormal);
    fs = fs.replace(
      "#include <emissivemap_fragment>",
      `#include <emissivemap_fragment>
       ${fragmentEmissive}
       totalEmissiveRadiance += dfEmissive;`
    );
    fs = fs.replace(
      "#include <aomap_fragment>",
      `${cloudShadows ? "dfCloud = dfCloudShadow(vDfWorld.xz, uDfTime);" : ""}
       reflectedLight.directDiffuse *= dfCloud;
       reflectedLight.directSpecular *= dfCloud;
       #include <aomap_fragment>`
    );
    shader.fragmentShader = fs;
  };
  material.customProgramCacheKey = () => `df:${key}`;
  return material;
}

export function patchDefendSwayMaterial(material, shared, { key, start = 0.35, amp = 0.06 } = {}) {
  return patchDefendStandardMaterial(material, {
    key: `sway:${key}`,
    uniforms: { uDfTime: shared.uTime },
    vertexBegin: `
      {
        vec3 dfIP = vec3(0.0);
        #ifdef USE_INSTANCING
          dfIP = (modelMatrix * instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0)).xyz;
        #else
          dfIP = (modelMatrix * vec4(0.0, 0.0, 0.0, 1.0)).xyz;
        #endif
        float dfSw = max(position.y - ${start.toFixed(3)}, 0.0) * ${amp.toFixed(4)};
        float dfG = 0.65 + 0.55 * dfNoise(dfIP.xz * 0.08 + uDfTime * 0.3);
        transformed.x += sin(uDfTime * 1.6 + dfIP.x * 0.35 + dfIP.z * 0.25) * dfSw * dfG;
        transformed.z += cos(uDfTime * 1.3 + dfIP.z * 0.3) * dfSw * 0.6 * dfG;
      }`
  });
}

export function patchDefendPropMaterial(material, shared, key) {
  return patchDefendStandardMaterial(material, { key: `prop:${key}`, uniforms: { uDfTime: shared.uTime } });
}

export function createDefendTerrainMaterial({ arrays, shared, texScale = 0.42, waterLevel = -0.22, hasWater = false }) {
  const mat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1, metalness: 0 });
  const uniforms = {
    uDfTime: shared.uTime,
    uAlbedoArr: { value: arrays.albedo },
    uNrhArr: { value: arrays.nrh },
    uTexScale: { value: texScale },
    uWaterLevel: { value: waterLevel },
    uHasWater: { value: hasWater ? 1.0 : 0.0 }
  };
  return patchDefendStandardMaterial(mat, {
    key: "defendTerrainSplat",
    uniforms,
    vertexHeader: `
      attribute vec4 aSplatA;
      attribute vec4 aSplatB;
      varying vec4 vSplatA;
      varying vec4 vSplatB;`,
    vertexBegin: `vSplatA = aSplatA; vSplatB = aSplatB;`,
    fragmentHeader: `
      uniform sampler2DArray uAlbedoArr;
      uniform sampler2DArray uNrhArr;
      uniform float uTexScale;
      uniform float uWaterLevel;
      uniform float uHasWater;
      varying vec4 vSplatA;
      varying vec4 vSplatB;
      float dfCaustic(vec2 xz, float t) {
        vec2 p = mod(xz * 1.1, 6.28318) - 250.0;
        vec2 i = p;
        float c = 1.0;
        float inten = 0.005;
        for (int n = 0; n < 4; n++) {
          float tt = t * 0.6 * (1.0 - (3.5 / float(n + 1)));
          i = p + vec2(cos(tt - i.x) + sin(tt + i.y), sin(tt - i.y) + cos(tt + i.x));
          c += 1.0 / length(vec2(p.x / (sin(i.x + tt) / inten), p.y / (cos(i.y + tt) / inten)));
        }
        c /= 4.0;
        c = 1.17 - pow(c, 1.4);
        return clamp(pow(abs(c), 8.0), 0.0, 1.5);
      }`,
    fragmentMap: `
      vec2 dfUv = vDfWorld.xz * uTexScale;
      float dfW[8];
      dfW[0] = vSplatA.x; dfW[1] = vSplatA.y; dfW[2] = vSplatA.z; dfW[3] = vSplatA.w;
      dfW[4] = vSplatB.x; dfW[5] = vSplatB.y; dfW[6] = vSplatB.z; dfW[7] = vSplatB.w;
      vec4 dfA[8];
      vec4 dfN[8];
      float dfHb[8];
      float dfMax = -1.0;
      vec3 dfBl = pow(abs(vDfWNormal), vec3(4.0));
      dfBl /= (dfBl.x + dfBl.y + dfBl.z + 1e-4);
      for (int i = 0; i < 8; i++) {
        dfA[i] = vec4(0.0);
        dfN[i] = vec4(0.5, 0.5, 0.8, 0.0);
        dfHb[i] = -1.0;
        if (dfW[i] > 0.015) {
          float layer = float(i);
          if (i == 7) {
            vec2 uvX = vDfWorld.zy * uTexScale;
            vec2 uvY = vDfWorld.xz * uTexScale;
            vec2 uvZ = vDfWorld.xy * uTexScale;
            dfA[i] = texture(uAlbedoArr, vec3(uvX, layer)) * dfBl.x + texture(uAlbedoArr, vec3(uvY, layer)) * dfBl.y + texture(uAlbedoArr, vec3(uvZ, layer)) * dfBl.z;
            dfN[i] = texture(uNrhArr, vec3(uvX, layer)) * dfBl.x + texture(uNrhArr, vec3(uvY, layer)) * dfBl.y + texture(uNrhArr, vec3(uvZ, layer)) * dfBl.z;
          } else {
            dfA[i] = texture(uAlbedoArr, vec3(dfUv, layer));
            dfN[i] = texture(uNrhArr, vec3(dfUv, layer));
          }
          dfHb[i] = dfW[i] + dfN[i].a * 0.45;
          dfMax = max(dfMax, dfHb[i]);
        }
      }
      vec3 dfAlb = vec3(0.0);
      vec2 dfNt = vec2(0.0);
      float dfR = 0.0;
      float dfMag = 0.0;
      float dfRune = 0.0;
      float dfStar = 0.0;
      float dfSum = 0.0;
      for (int i = 0; i < 8; i++) {
        if (dfHb[i] < 0.0) continue;
        float bw = max(dfHb[i] - (dfMax - 0.25), 0.0);
        dfAlb += dfA[i].rgb * bw;
        dfNt += (dfN[i].xy * 2.0 - 1.0) * bw;
        dfR += dfN[i].z * bw;
        if (i == 2) dfMag += dfA[i].a * bw;
        if (i == 3) dfRune += dfA[i].a * bw;
        if (i == 6) dfStar += dfA[i].a * bw;
        dfSum += bw;
      }
      dfSum = max(dfSum, 1e-4);
      dfAlb /= dfSum; dfNt /= dfSum; dfR /= dfSum;
      dfMag /= dfSum; dfRune /= dfSum; dfStar /= dfSum;
      diffuseColor.rgb *= dfAlb;
      dfRough = clamp(dfR, 0.05, 1.0);
      dfNormalW = normalize(vDfWNormal + vec3(dfNt.x, 0.0, dfNt.y) * 0.95);

      float dfPulse = 0.6 + 0.4 * sin(uDfTime * 2.4 + dfNoise(vDfWorld.xz * 0.6 + uDfTime * 0.2) * 6.2831);
      dfEmissive += vec3(3.2, 0.95, 0.16) * smoothstep(0.25, 0.75, dfMag) * dfPulse;
      float dfFlow = 0.45 + 0.55 * sin(uDfTime * 2.1 - (vDfWorld.x + vDfWorld.z) * 0.6);
      dfEmissive += vec3(0.25, 1.45, 2.2) * smoothstep(0.32, 0.8, dfRune) * (0.35 + 0.65 * dfFlow);
      dfEmissive += vec3(0.5, 0.75, 2.1) * smoothstep(0.35, 0.85, dfStar) * (0.5 + 0.5 * sin(uDfTime * 3.1 + vDfWorld.x * 2.0));

      float dfDepth = uWaterLevel - vDfWorld.y;
      if (uHasWater > 0.5 && dfDepth > 0.0) {
        float cst = dfCaustic(vDfWorld.xz, uDfTime);
        dfEmissive += vec3(0.45, 0.95, 1.05) * cst * 0.48 * smoothstep(0.0, 0.06, dfDepth) * exp(-dfDepth * 1.4);
      }`,
    fragmentRoughness: `float roughnessFactor = dfRough;`,
    fragmentNormal: `normal = normalize((viewMatrix * vec4(dfNormalW, 0.0)).xyz);`
  });
}

export function createDefendWaterMaterial({ shared, depthTex, rect, deepHex = 0x0b4f5c, shallowHex = 0x38d9c0 }) {
  const mat = new THREE.ShaderMaterial({
    uniforms: THREE.UniformsUtils.merge([
      THREE.UniformsLib.fog,
      {
        uTime: shared.uTime,
        uDepthTex: { value: depthTex },
        uDepthRect: { value: new THREE.Vector4(rect.x, rect.z, rect.w, rect.d) },
        uSunDir: shared.uSunDir,
        uSunColor: shared.uSunColor,
        uSkyColor: shared.uSkyColor,
        uDeep: { value: new THREE.Color(deepHex) },
        uShallow: { value: new THREE.Color(shallowHex) },
        uFoam: { value: new THREE.Color(0xf0fdff) }
      }
    ]),
    transparent: true,
    depthWrite: false,
    fog: true,
    vertexShader: /* glsl */ `
      varying vec3 vW;
      #include <fog_pars_vertex>
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vW = wp.xyz;
        vec4 mvPosition = viewMatrix * wp;
        gl_Position = projectionMatrix * mvPosition;
        #include <fog_vertex>
      }`,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform sampler2D uDepthTex;
      uniform vec4 uDepthRect;
      uniform vec3 uSunDir;
      uniform vec3 uSunColor;
      uniform vec3 uSkyColor;
      uniform vec3 uDeep;
      uniform vec3 uShallow;
      uniform vec3 uFoam;
      varying vec3 vW;
      ${DEFEND_GLSL_NOISE}
      #include <fog_pars_fragment>
      float dfDepthAt(vec2 xz) {
        vec2 uv = (xz - uDepthRect.xy) / uDepthRect.zw;
        return texture2D(uDepthTex, uv).r * 1.5;
      }
      void main() {
        float depth = dfDepthAt(vW.xz);
        if (depth <= 0.004) discard;
        vec2 p1 = vW.xz * 1.2 + vec2(uTime * 0.06, uTime * 0.14);
        vec2 p2 = vW.xz * 2.4 - vec2(uTime * 0.05, -uTime * 0.1);
        float e = 0.05;
        float a0 = dfFbm(p1); float ax = dfFbm(p1 + vec2(e, 0.0)); float az = dfFbm(p1 + vec2(0.0, e));
        float b0 = dfFbm(p2); float bx = dfFbm(p2 + vec2(e, 0.0)); float bz = dfFbm(p2 + vec2(0.0, e));
        vec3 N = normalize(vec3((a0 - ax) * 1.8 + (b0 - bx) * 1.1, 1.0, (a0 - az) * 1.8 + (b0 - bz) * 1.1));
        vec3 V = normalize(cameraPosition - vW);
        float fres = 0.06 + 0.88 * pow(1.0 - max(dot(N, V), 0.0), 3.8);
        vec3 absorb = mix(uShallow, uDeep, smoothstep(0.03, 0.55, depth));
        vec3 H = normalize(normalize(uSunDir) + V);
        float spec = pow(max(dot(N, H), 0.0), 210.0) * 3.8;
        float foam = (1.0 - smoothstep(0.0, 0.11, depth)) * (0.55 + 0.45 * dfNoise(vW.xz * 7.5 + uTime * 0.9));
        vec3 col = mix(absorb, uSkyColor, fres) + uSunColor * spec;
        col = mix(col, uFoam, clamp(foam, 0.0, 1.0) * 0.88);
        float alpha = clamp(0.55 + smoothstep(0.0, 0.45, depth) * 0.34 + foam * 0.32, 0.0, 0.95);
        gl_FragColor = vec4(col, alpha);
        #include <fog_fragment>
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`
  });
  return mat;
}

export function createDefendMagmaMaterial(shared) {
  return new THREE.ShaderMaterial({
    uniforms: THREE.UniformsUtils.merge([THREE.UniformsLib.fog, { uTime: shared.uTime }]),
    fog: true,
    vertexShader: /* glsl */ `
      varying vec3 vW;
      varying vec2 vUv;
      #include <fog_pars_vertex>
      void main() {
        vUv = uv;
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vW = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
        #include <fog_vertex>
      }`,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      varying vec3 vW;
      varying vec2 vUv;
      ${DEFEND_GLSL_NOISE}
      #include <fog_pars_fragment>
      void main() {
        vec2 p = vW.xz * 1.4;
        vec2 warp = vec2(dfFbm(p + uTime * 0.14), dfFbm(p - uTime * 0.1 + 4.3));
        float n = dfFbm(p * 1.7 + warp * 2.1 + vec2(uTime * 0.06, -uTime * 0.05));
        float crust = smoothstep(0.5, 0.65, n);
        vec3 hot = mix(vec3(4.0, 1.45, 0.25), vec3(2.8, 0.5, 0.08), n);
        vec3 col = mix(hot, vec3(0.08, 0.04, 0.03), crust);
        float rim = smoothstep(0.36, 0.5, length(vUv - 0.5));
        col = mix(col, vec3(0.06, 0.03, 0.02), rim);
        gl_FragColor = vec4(col, 1.0);
        #include <fog_fragment>
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`
  });
}

export function createRuneSigilMaterial(shared, colorHex = 0xc084fc) {
  return new THREE.ShaderMaterial({
    uniforms: {
      uTime: shared.uTime,
      uColor: { value: new THREE.Color(colorHex) }
    },
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform vec3 uColor;
      varying vec2 vUv;
      void main() {
        vec2 p = (vUv - 0.5) * 2.0;
        float r = length(p);
        float a = atan(p.y, p.x);
        float ring1 = 1.0 - smoothstep(0.02, 0.06, abs(r - 0.82));
        float ring2 = 1.0 - smoothstep(0.015, 0.045, abs(r - 0.52));
        float spoke = 1.0 - smoothstep(0.04, 0.12, abs(sin((a + uTime * 0.9) * 3.0)));
        float core = (1.0 - smoothstep(0.0, 0.35, r)) * (0.65 + 0.35 * sin(uTime * 3.5));
        float sigil = clamp(ring1 + ring2 * 0.9 + spoke * step(0.3, r) * step(r, 0.85) * 0.65 + core, 0.0, 1.0);
        float mask = 1.0 - smoothstep(0.9, 1.0, r);
        vec3 col = uColor * (1.8 + 0.5 * sin(uTime * 3.0)) * sigil * mask;
        gl_FragColor = vec4(col, sigil * mask * 0.9);
      }`
  });
}

export function createAegisDomeMaterial(shared, colorHex = 0x38bdf8) {
  return new THREE.ShaderMaterial({
    uniforms: {
      uTime: shared.uTime,
      uColor: { value: new THREE.Color(colorHex) }
    },
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    vertexShader: /* glsl */ `
      varying vec3 vNormalV;
      varying vec3 vPosL;
      void main() {
        vPosL = position;
        vNormalV = normalize(normalMatrix * normal);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }`,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform vec3 uColor;
      varying vec3 vNormalV;
      varying vec3 vPosL;
      float hexGrid(vec2 p) {
        p *= 5.5;
        vec2 r = vec2(1.0, 1.73205);
        vec2 h = r * 0.5;
        vec2 a = mod(p, r) - h;
        vec2 b = mod(p - h, r) - h;
        vec2 gv = dot(a, a) < dot(b, b) ? a : b;
        float d = max(abs(gv.x), dot(abs(gv), normalize(r)));
        return smoothstep(0.42, 0.49, d);
      }
      void main() {
        float fres = pow(1.0 - abs(vNormalV.z), 2.1);
        float hx = hexGrid(vec2(atan(vPosL.z, vPosL.x) * 1.4, vPosL.y * 1.8));
        float scan = 0.55 + 0.45 * sin(vPosL.y * 4.2 - uTime * 3.2);
        float edge = 1.0 - smoothstep(0.75, 1.0, abs(vPosL.y) * 0.25);
        float a = (fres * 0.7 + hx * 0.45) * scan * edge * 0.55;
        gl_FragColor = vec4(uColor * (1.5 + hx * 0.8), clamp(a, 0.0, 0.72));
      }`
  });
}

export function createLightShaftMaterial(shared, colorHex = 0xfff3c4, intensity = 0.26) {
  return new THREE.ShaderMaterial({
    uniforms: {
      uTime: shared.uTime,
      uColor: { value: new THREE.Color(colorHex) },
      uIntensity: { value: intensity },
      uPhase: { value: Math.random() * 10 }
    },
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform vec3 uColor;
      uniform float uIntensity;
      uniform float uPhase;
      varying vec2 vUv;
      ${DEFEND_GLSL_NOISE}
      void main() {
        float edge = smoothstep(0.0, 0.25, vUv.x) * smoothstep(1.0, 0.75, vUv.x);
        float fall = smoothstep(0.0, 0.35, vUv.y) * (1.0 - smoothstep(0.7, 1.0, vUv.y));
        float streak = 0.55 + 0.45 * dfNoise(vec2(vUv.x * 8.0 + uPhase, uTime * 0.25 + uPhase));
        float a = edge * fall * streak * uIntensity;
        gl_FragColor = vec4(uColor * a, a);
      }`
  });
}

/* ------------------------------------------------------------------------- */
/* OSRS Metal PBR Materials, Damage Decals & Tattered Banners                 */
/* ------------------------------------------------------------------------- */

const OSRS_METAL_SPECS = [
  { tier: 1, hex: 0x9c643b, metalness: 0.72, roughness: 0.36 },
  { tier: 2, hex: 0x7a7e85, metalness: 0.78, roughness: 0.34 },
  { tier: 3, hex: 0xb8c0c8, metalness: 0.86, roughness: 0.24 },
  { tier: 4, hex: 0x3b5ba5, metalness: 0.85, roughness: 0.22 },
  { tier: 5, hex: 0x387c54, metalness: 0.85, roughness: 0.22 },
  { tier: 6, hex: 0x38b6d8, metalness: 0.88, roughness: 0.18 },
  { tier: 7, hex: 0xc81d25, metalness: 0.84, roughness: 0.2, emissive: 0x7f1d1d }
];

export function getOsrsMetalMaterial(tier = 1) {
  const t = Math.max(1, Math.min(7, Math.round(Number(tier) || 1)));
  const key = `osrsMetal:${t}`;
  if (_cache.has(key)) return _cache.get(key);
  const spec = OSRS_METAL_SPECS[t - 1];
  const maps = getPbrMaps("brass");
  const mat = new THREE.MeshStandardMaterial({
    color: spec.hex,
    metalness: spec.metalness,
    roughness: spec.roughness,
    bumpMap: maps.bumpMap,
    bumpScale: 0.02,
    roughnessMap: maps.roughnessMap,
    emissive: new THREE.Color(spec.emissive || 0x000000),
    emissiveIntensity: spec.emissive ? 0.55 : 0
  });
  patchMiniatureRimMaterial(mat, {
    key: `osrsRim:${t}`,
    rimHex: t === 7 ? 0xfde047 : 0xfff7ed,
    rimStrength: t === 7 ? 0.42 : 0.26,
    rimPower: 2.5
  });
  if (spec.emissive) {
    mat.userData.dragonShimmer = true;
  }
  _cache.set(key, mat);
  return mat;
}

export function updateDragonShimmer(time) {
  const mat = _cache.get("osrsMetal:7");
  if (mat) mat.emissiveIntensity = 0.42 + 0.28 * (0.5 + 0.5 * Math.sin(time * 2.6));
}

export function getOsrsGoldTrimMaterial() {
  if (_cache.has("osrsGold")) return _cache.get("osrsGold");
  const mat = new THREE.MeshStandardMaterial({
    color: 0xfacc15,
    metalness: 0.92,
    roughness: 0.22,
    emissive: new THREE.Color(0x92400e),
    emissiveIntensity: 0.25
  });
  _cache.set("osrsGold", mat);
  return mat;
}

export function getDamageCrackTexture(heavy = false) {
  const key = `crack:${heavy ? 1 : 0}`;
  if (_cache.has(key)) return _cache.get(key);
  const c = document.createElement("canvas");
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext("2d");
  ctx.clearRect(0, 0, 256, 256);
  const rand = makeHash(heavy ? 991 : 313);
  // Scorch blooms
  for (let i = 0; i < (heavy ? 7 : 3); i += 1) {
    const x = 40 + rand(i, 1) * 176;
    const y = 40 + rand(i, 2) * 176;
    const r = 30 + rand(i, 3) * (heavy ? 70 : 40);
    const g = ctx.createRadialGradient(x, y, 2, x, y, r);
    g.addColorStop(0, "rgba(12, 8, 6, 0.85)");
    g.addColorStop(0.6, "rgba(30, 20, 14, 0.35)");
    g.addColorStop(1, "rgba(30, 20, 14, 0)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 256, 256);
  }
  // Branching fracture cracks
  ctx.strokeStyle = "rgba(8, 6, 6, 0.95)";
  ctx.lineCap = "round";
  const crack = (x, y, ang, len, w, depth) => {
    if (depth <= 0 || len < 6) return;
    const nx = x + Math.cos(ang) * len;
    const ny = y + Math.sin(ang) * len;
    ctx.lineWidth = w;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(nx, ny);
    ctx.stroke();
    crack(nx, ny, ang + (rand(nx | 0, ny | 0) - 0.5) * 1.1, len * 0.72, w * 0.7, depth - 1);
    if (rand(ny | 0, nx | 0) > 0.45) crack(nx, ny, ang + (rand(nx | 0, 7) > 0.5 ? 0.9 : -0.9), len * 0.55, w * 0.6, depth - 1);
  };
  for (let i = 0; i < (heavy ? 6 : 3); i += 1) {
    crack(60 + rand(i, 9) * 136, 20 + rand(i, 11) * 60, Math.PI / 2 + (rand(i, 13) - 0.5) * 0.9, 46, heavy ? 5 : 3.5, 5);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  _cache.set(key, tex);
  return tex;
}

export function getTatteredBannerTexture(className = "4A", colorHex = "#38bdf8") {
  const key = `tattered:${className}:${colorHex}`;
  if (_cache.has(key)) return _cache.get(key);
  const base = getClassBannerTexture(className, colorHex).image;
  const c = document.createElement("canvas");
  c.width = base.width;
  c.height = base.height;
  const ctx = c.getContext("2d");
  ctx.drawImage(base, 0, 0);
  ctx.globalCompositeOperation = "destination-out";
  const rand = makeHash(77);
  // Jagged torn lower edge & burn holes
  ctx.beginPath();
  ctx.moveTo(0, c.height);
  for (let x = 0; x <= c.width; x += 8) {
    ctx.lineTo(x, c.height - 22 - rand(x, 3) * 46);
  }
  ctx.lineTo(c.width, c.height);
  ctx.closePath();
  ctx.fill();
  for (let i = 0; i < 4; i += 1) {
    ctx.beginPath();
    ctx.arc(20 + rand(i, 5) * 88, 30 + rand(i, 6) * 110, 5 + rand(i, 7) * 9, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalCompositeOperation = "source-over";
  ctx.fillStyle = "rgba(20, 12, 8, 0.35)";
  ctx.fillRect(0, 0, c.width, c.height);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  _cache.set(key, tex);
  return tex;
}

export function getMetalCrestTexture(tier = 1, buildingLabel = "") {
  const t = Math.max(1, Math.min(7, Math.round(Number(tier) || 1)));
  const key = `crest:${t}:${buildingLabel}`;
  if (_cache.has(key)) return _cache.get(key);
  const spec = OSRS_METAL_SPECS[t - 1];
  const c = document.createElement("canvas");
  c.width = 96;
  c.height = 128;
  const ctx = c.getContext("2d");
  const col = `#${spec.hex.toString(16).padStart(6, "0")}`;
  ctx.fillStyle = "#1e293b";
  ctx.fillRect(0, 0, 96, 128);
  ctx.fillStyle = col;
  ctx.beginPath();
  ctx.moveTo(14, 18);
  ctx.lineTo(82, 18);
  ctx.lineTo(82, 72);
  ctx.lineTo(48, 112);
  ctx.lineTo(14, 72);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = t === 7 ? "#facc15" : "#e2e8f0";
  ctx.lineWidth = 5;
  ctx.stroke();
  ctx.fillStyle = "rgba(255,255,255,0.35)";
  ctx.fillRect(22, 26, 14, 40);
  ctx.fillStyle = "#f8fafc";
  ctx.font = "900 26px Nunito, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(String(t), 48, 58);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  _cache.set(key, tex);
  return tex;
}

/* ------------------------------------------------------------------------- */
/* Tabletop Miniature Fresnel Rim, Inverted-Hull Ink Outline & Nameplates     */
/* ------------------------------------------------------------------------- */

export function patchMiniatureRimMaterial(
  material,
  { key = "miniRim", rimHex = 0xfff4d2, rimStrength = 0.28, rimPower = 2.6 } = {}
) {
  const rimVec = new THREE.Color(rimHex);
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uDfRimColor = { value: rimVec };
    shader.uniforms.uDfRimStrength = { value: rimStrength };
    shader.uniforms.uDfRimPower = { value: rimPower };
    shader.fragmentShader = shader.fragmentShader
      .replace(
        "#include <common>",
        `#include <common>
         uniform vec3 uDfRimColor;
         uniform float uDfRimStrength;
         uniform float uDfRimPower;`
      )
      .replace(
        "#include <emissivemap_fragment>",
        `#include <emissivemap_fragment>
         {
           float dfNdotV = clamp(dot(normalize(normal), normalize(vViewPosition)), 0.0, 1.0);
           float dfRim = pow(1.0 - dfNdotV, uDfRimPower);
           totalEmissiveRadiance += uDfRimColor * (dfRim * uDfRimStrength);
         }`
      );
  };
  material.customProgramCacheKey = () => `dfRim:${key}`;
  return material;
}

export function getInkOutlineMaterial(hex = 0x0b1020, push = 0.022) {
  const key = `ink:${hex}:${push.toFixed(4)}`;
  if (_cache.has(key)) return _cache.get(key);
  const mat = new THREE.MeshBasicMaterial({
    color: hex,
    side: THREE.BackSide
  });
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uInkPush = { value: push };
    shader.vertexShader = shader.vertexShader
      .replace(
        "#include <common>",
        `#include <common>
         uniform float uInkPush;`
      )
      .replace(
        "#include <begin_vertex>",
        `#include <begin_vertex>
         transformed += normalize(objectNormal) * uInkPush;`
      );
  };
  mat.customProgramCacheKey = () => `dfInk:${key}`;
  _cache.set(key, mat);
  return mat;
}

export function getChampionNameplateTexture(label = "CHAMPION", bannerColor = "#facc15") {
  const safeLabel = String(label || "CHAMPION").trim().slice(0, 34);
  const key = `champPlate:${safeLabel}:${bannerColor}`;
  if (_cache.has(key)) return _cache.get(key);

  const c = document.createElement("canvas");
  c.width = 320;
  c.height = 64;
  const ctx = c.getContext("2d");
  ctx.imageSmoothingEnabled = false;
  ctx.clearRect(0, 0, c.width, c.height);

  // Outer pixel frame
  ctx.fillStyle = "#081020";
  ctx.fillRect(4, 10, 312, 44);
  ctx.fillStyle = "#facc15";
  ctx.fillRect(6, 12, 308, 40);
  ctx.fillStyle = "#0f172a";
  ctx.fillRect(10, 16, 300, 32);

  // Class color left ribbon
  ctx.fillStyle = bannerColor || "#facc15";
  ctx.fillRect(10, 16, 40, 32);

  // Pixel crown emblem on left ribbon (strictly canvas rectangles, zero emoji, zero SVG)
  const crownRows = [
    "............",
    ".Y...YY...Y.",
    ".YY..YY..YY.",
    ".YYY.YY.YYY.",
    ".YYYYYYYYYY.",
    ".YYRYYYYBYY.",
    ".YYYYYYYYYY.",
    ".KKKKKKKKKK."
  ];
  const crownPal = { Y: "#fef08a", R: "#ef4444", B: "#38bdf8", K: "#081020" };
  for (let ry = 0; ry < crownRows.length; ry += 1) {
    const row = crownRows[ry];
    for (let rx = 0; rx < row.length; rx += 1) {
      const col = crownPal[row[rx]];
      if (!col) continue;
      ctx.fillStyle = col;
      ctx.fillRect(18 + rx * 2, 24 + ry * 2, 2, 2);
    }
  }

  ctx.fillStyle = "#fef08a";
  ctx.font = "900 15px Nunito, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(safeLabel.toUpperCase(), 180, 33);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.minFilter = THREE.NearestFilter;
  tex.magFilter = THREE.NearestFilter;
  tex.generateMipmaps = false;
  tex.needsUpdate = true;
  _cache.set(key, tex);
  return tex;
}

export function createPortcullisShockwaveMaterial() {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uProgress: { value: 0.0 },
      uColorA: { value: new THREE.Color(0x38bdf8) },
      uColorB: { value: new THREE.Color(0xfacc15) }
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }`,
    fragmentShader: /* glsl */ `
      uniform float uProgress;
      uniform vec3 uColorA;
      uniform vec3 uColorB;
      varying vec2 vUv;
      void main() {
        vec2 p = vUv * 2.0 - 1.0;
        float r = length(p);
        float ang = atan(p.y, p.x);
        float hex = 0.92 + 0.08 * cos(ang * 6.0 + uProgress * 8.0);
        float front = smoothstep(0.66, 0.92, r / hex) * (1.0 - smoothstep(0.92, 1.0, r / hex));
        float inner = smoothstep(0.32, 0.55, r) * (1.0 - smoothstep(0.55, 0.65, r)) * 0.55;
        float alpha = (front + inner) * (1.0 - uProgress);
        if (alpha < 0.01) discard;
        vec3 col = mix(uColorA, uColorB, front);
        gl_FragColor = vec4(col * 2.1, alpha);
      }`
  });
}
