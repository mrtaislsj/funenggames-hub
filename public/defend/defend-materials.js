// Multi-Layer Procedural PBR Texture Atlases & Cached Material Pool for DEFEND! miniatures.
// - 512x512 CanvasTexture sets (map + packed bump/roughness/metalness + optional emissiveMap), anisotropy <= 4
// - Packed "BRM" texture: R = bump height (bumpMap reads .x), G = roughness (roughnessMap reads .g),
//   B = metalness mask (metalnessMap reads .b). One texture upload serves three PBR channels.
// - Painted with hardware-accelerated Canvas 2D (gradients, strokes, tiled noise stamps) instead of heavy per-pixel JS.
// - Every set and material is generated once and cached; materials share a single rim-light shader program.
// Strictly ZERO Emojis and ZERO SVG.

import * as THREE from "three";
import { patchMiniatureRimMaterial } from "./defend-textures.js";

const S = 512;
let _aniso = 4;
const TEX = new Map();
const MAT = new Map();
const ANIMATED = [];

export function configureDefendMaterialQuality({ anisotropy = 4 } = {}) {
  _aniso = Math.max(1, Math.min(4, Math.round(Number(anisotropy) || 4)));
}

/* ------------------------------------------------------------------------- */
/* Canvas, RNG & tiled noise stamp helpers                                    */
/* ------------------------------------------------------------------------- */

function canvas(size = S) {
  const c = document.createElement("canvas");
  c.width = size;
  c.height = size;
  return c;
}

function rng(seed) {
  let a = (seed * 2654435761) >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const gs = (v, a = 1) => {
  const c = Math.max(0, Math.min(255, Math.round(v)));
  return `rgba(${c},${c},${c},${a})`;
};

function hexCss(hex) {
  return `#${(hex >>> 0).toString(16).padStart(6, "0").slice(-6)}`;
}

function hexRgba(hex, a = 1) {
  const r = (hex >> 16) & 255;
  const g = (hex >> 8) & 255;
  const b = hex & 255;
  return `rgba(${r},${g},${b},${a})`;
}

function mixHex(a, b, t) {
  const ca = new THREE.Color(a);
  const cb = new THREE.Color(b);
  return ca.lerp(cb, t).getHex();
}

const NOISE = new Map();
function noiseTile(seed, period = 4) {
  const key = `${seed}:${period}`;
  if (NOISE.has(key)) return NOISE.get(key);
  const N = 128;
  const c = canvas(N);
  const ctx = c.getContext("2d");
  const img = ctx.createImageData(N, N);
  const R = rng(seed * 977 + 13);
  const octs = [];
  for (let o = 0; o < 4; o += 1) {
    const p = period << o;
    const arr = new Float32Array(p * p);
    for (let i = 0; i < arr.length; i += 1) arr[i] = R();
    octs.push({ p, arr });
  }
  for (let y = 0; y < N; y += 1) {
    for (let x = 0; x < N; x += 1) {
      let s = 0;
      let amp = 0.5;
      let norm = 0;
      for (const { p, arr } of octs) {
        const fx = (x / N) * p;
        const fy = (y / N) * p;
        const ix = Math.floor(fx);
        const iy = Math.floor(fy);
        let tx = fx - ix;
        let ty = fy - iy;
        tx = tx * tx * (3 - 2 * tx);
        ty = ty * ty * (3 - 2 * ty);
        const x0 = ix % p;
        const y0 = iy % p;
        const x1 = (x0 + 1) % p;
        const y1 = (y0 + 1) % p;
        const a = arr[y0 * p + x0];
        const b = arr[y0 * p + x1];
        const cc = arr[y1 * p + x0];
        const d = arr[y1 * p + x1];
        s += (a + (b - a) * tx + (cc - a) * ty + (a - b - cc + d) * tx * ty) * amp;
        norm += amp;
        amp *= 0.5;
      }
      const v = Math.max(0, Math.min(1, (s / norm - 0.5) * 1.7 + 0.5)) * 255;
      const i = (y * N + x) * 4;
      img.data[i] = img.data[i + 1] = img.data[i + 2] = v;
      img.data[i + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  NOISE.set(key, c);
  return c;
}

// Tiles the 128px noise stamp at integer divisors of 512 so the result stays seamless.
function noiseFill(ctx, seed, { scale = 1, alpha = 0.25, op = "overlay", period = 4 } = {}) {
  if (alpha <= 0) return;
  const tile = noiseTile(seed, period);
  const step = 128 * scale;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.globalCompositeOperation = op;
  for (let y = 0; y < S; y += step) {
    for (let x = 0; x < S; x += step) ctx.drawImage(tile, x, y, step, step);
  }
  ctx.restore();
}

function wrapAt(x, y, r, fn) {
  fn(x, y);
  const xs = x - r < 0 ? S : x + r > S ? -S : 0;
  const ys = y - r < 0 ? S : y + r > S ? -S : 0;
  if (xs) fn(x + xs, y);
  if (ys) fn(x, y + ys);
  if (xs && ys) fn(x + xs, y + ys);
}

function disc(ctx, x, y, r) {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
}

function radial(ctx, x, y, r, stops) {
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  for (const [o, c] of stops) g.addColorStop(o, c);
  ctx.fillStyle = g;
  disc(ctx, x, y, r);
}

function baseFill(ctx, mode, v) {
  ctx.fillStyle = typeof v === "string" ? v : gs(v);
  ctx.fillRect(0, 0, S, S);
}

/* ------------------------------------------------------------------------- */
/* Texture-set factory (albedo + packed BRM + emissive)                       */
/* ------------------------------------------------------------------------- */

function makeTex(c, srgb) {
  const t = new THREE.CanvasTexture(c);
  t.wrapS = THREE.RepeatWrapping;
  t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = _aniso;
  t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  t.generateMipmaps = true;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.magFilter = THREE.LinearFilter;
  t.needsUpdate = true;
  return t;
}

function packBRM(h, r, m) {
  const out = canvas();
  const octx = out.getContext("2d");
  const hd = h.getContext("2d").getImageData(0, 0, S, S).data;
  const rd = r.getContext("2d").getImageData(0, 0, S, S).data;
  const md = m.getContext("2d").getImageData(0, 0, S, S).data;
  const img = octx.createImageData(S, S);
  const d = img.data;
  for (let i = 0; i < d.length; i += 4) {
    d[i] = hd[i];
    d[i + 1] = rd[i];
    d[i + 2] = md[i];
    d[i + 3] = 255;
  }
  octx.putImageData(img, 0, 0);
  return out;
}

function paintTo(painter, mode, P) {
  const c = canvas();
  const ctx = c.getContext("2d");
  ctx.imageSmoothingEnabled = true;
  painter(ctx, mode, P);
  return c;
}

function makeSet(keyA, keyP, painter, P, { emissive = false, keyE = null } = {}) {
  let map = TEX.get(keyA);
  if (!map) {
    map = makeTex(paintTo(painter, "a", P), true);
    TEX.set(keyA, map);
  }
  let br = TEX.get(keyP);
  if (!br) {
    br = makeTex(packBRM(paintTo(painter, "h", P), paintTo(painter, "r", P), paintTo(painter, "m", P)), false);
    TEX.set(keyP, br);
  }
  let e = null;
  if (emissive) {
    const ke = keyE || `${keyP}:e`;
    e = TEX.get(ke);
    if (!e) {
      e = makeTex(paintTo(painter, "e", P), true);
      TEX.set(ke, e);
    }
  }
  return { map, br, e };
}

function pbr(key, opts) {
  if (MAT.has(key)) return MAT.get(key);
  const {
    set,
    color = 0xffffff,
    metalness = 0,
    roughness = 1,
    bumpScale = 0.9,
    metalMask = false,
    emissive = 0x000000,
    emissiveIntensity = 0,
    rim = 0.2,
    rimHex = 0xfff4d6,
    transparent = false,
    opacity = 1,
    side = THREE.FrontSide
  } = opts;
  const m = new THREE.MeshStandardMaterial({
    color,
    map: set.map,
    bumpMap: set.br,
    bumpScale,
    roughnessMap: set.br,
    roughness,
    metalness: metalMask ? 1 : metalness,
    metalnessMap: metalMask ? set.br : null,
    emissive: new THREE.Color(emissive),
    emissiveIntensity,
    emissiveMap: set.e || null,
    transparent,
    opacity,
    side
  });
  patchMiniatureRimMaterial(m, { key: "pbrMiniRim", rimHex, rimStrength: rim, rimPower: 2.6 });
  m.userData.pbrKey = key;
  MAT.set(key, m);
  return m;
}

/* ------------------------------------------------------------------------- */
/* 1. OSRS Metal Tiers (brushed grain, hammered dimples, riveted seams)        */
/* ------------------------------------------------------------------------- */

const METALS = {
  bronze: { hex: 0xb07a45, metalness: 0.7, rough: 0.5, contrast: 1.15, seed: 11 },
  iron: { hex: 0x868b93, metalness: 0.74, rough: 0.52, contrast: 1.2, seed: 12 },
  steel: { hex: 0xc6cdd5, metalness: 0.86, rough: 0.32, contrast: 0.8, seed: 13 },
  black: { hex: 0x3a3c43, metalness: 0.8, rough: 0.42, contrast: 0.95, seed: 14 },
  mithril: { hex: 0x5470c4, metalness: 0.85, rough: 0.3, contrast: 0.7, seed: 15 },
  adamant: { hex: 0x46936a, metalness: 0.86, rough: 0.31, contrast: 0.75, seed: 16 },
  rune: { hex: 0x46c3e4, metalness: 0.88, rough: 0.25, contrast: 0.6, seed: 17 },
  dragon: { hex: 0xc8222a, metalness: 0.9, rough: 0.32, contrast: 0.9, seed: 18, veins: true },
  gold: { hex: 0xe8b52a, metalness: 0.9, rough: 0.3, contrast: 0.6, seed: 19 }
};

export const OSRS_METAL_ORDER = ["bronze", "iron", "steel", "black", "mithril", "adamant", "rune", "dragon"];
const GAMEPLAY_TIER_IDS = ["bronze", "iron", "steel", "mithril", "adamant", "rune", "dragon"];

export function metalIdForTier(tierOrId = 1) {
  if (typeof tierOrId === "string" && METALS[tierOrId]) return tierOrId;
  const t = Math.max(1, Math.min(7, Math.round(Number(tierOrId) || 1)));
  return GAMEPLAY_TIER_IDS[t - 1];
}

export function metalHexForTier(tierOrId = 1) {
  return METALS[metalIdForTier(tierOrId)].hex;
}

function paintVeins(ctx, mode, P) {
  const V = rng(P.seed + 777);
  ctx.save();
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  for (let i = 0; i < 24; i += 1) {
    let x = V() * S;
    let y = V() * S;
    let ang = V() * Math.PI * 2;
    const steps = 8 + Math.floor(V() * 14);
    const w = 1.5 + V() * 3.5;
    const pts = [[x, y]];
    for (let s = 0; s < steps; s += 1) {
      ang += (V() - 0.5) * 1.2;
      const l = 8 + V() * 18;
      x += Math.cos(ang) * l;
      y += Math.sin(ang) * l;
      pts.push([x, y]);
    }
    const strokeAt = (ox, oy, style, width, blur = 0, glow = "") => {
      ctx.shadowBlur = blur;
      ctx.shadowColor = glow || "transparent";
      ctx.strokeStyle = style;
      ctx.lineWidth = width;
      ctx.beginPath();
      pts.forEach(([px, py], k) => (k ? ctx.lineTo(px + ox, py + oy) : ctx.moveTo(px + ox, py + oy)));
      ctx.stroke();
    };
    for (const ox of [-S, 0, S]) {
      for (const oy of [-S, 0, S]) {
        if (mode === "a") strokeAt(ox, oy, "rgba(24,2,0,0.85)", w + 2.5);
        else if (mode === "e") {
          strokeAt(ox, oy, "#ff4a12", w + 1, 10, "#ff2a00");
          strokeAt(ox, oy, "#ffd27a", Math.max(1, w * 0.4));
        } else if (mode === "h") strokeAt(ox, oy, gs(0, 0.85), w + 1.5);
        else if (mode === "r") strokeAt(ox, oy, gs(250, 0.9), w + 1.5);
      }
    }
  }
  ctx.restore();
}

function paintMetal(ctx, mode, P) {
  if (mode === "e") {
    baseFill(ctx, mode, 0);
    if (P.veins) paintVeins(ctx, mode, P);
    return;
  }
  const R = rng(P.seed);
  const base = mode === "a" ? 200 : mode === "h" ? 140 : mode === "r" ? P.rough * 255 : 255;
  baseFill(ctx, mode, base);
  if (mode === "m") return;

  // Directional brushed-steel grain
  for (let i = 0; i < 1400; i += 1) {
    const x = R() * S;
    const y = R() * S;
    const len = 30 + R() * 280;
    const light = R() > 0.5;
    const w = R() < 0.12 ? 2 : 1;
    const al = 0.02 + R() * 0.06;
    let c;
    let a2;
    if (mode === "a") {
      c = light ? 255 : 0;
      a2 = al;
    } else if (mode === "h") {
      c = light ? 255 : 0;
      a2 = al * 0.8;
    } else {
      c = light ? 0 : 255;
      a2 = al * P.contrast * 1.8;
    }
    ctx.fillStyle = gs(c, a2);
    ctx.fillRect(x, y, len, w);
    if (x + len > S) ctx.fillRect(x - S, y, len, w);
  }
  noiseFill(ctx, P.seed + 3, { scale: 2, alpha: mode === "r" ? 0.35 * P.contrast : mode === "a" ? 0.26 : 0.2 });

  // Hammered plate dimples
  for (let i = 0; i < 300; i += 1) {
    const x = R() * S;
    const y = R() * S;
    const rad = 5 + R() * 11;
    const d = 0.06 + R() * 0.1;
    wrapAt(x, y, rad, (px, py) => {
      if (mode === "a") radial(ctx, px, py, rad, [[0, `rgba(0,0,0,${d})`], [0.7, `rgba(255,255,255,${d * 0.7})`], [1, "rgba(255,255,255,0)"]]);
      else if (mode === "h") radial(ctx, px, py, rad, [[0, `rgba(0,0,0,${d * 2.4})`], [1, "rgba(0,0,0,0)"]]);
      else radial(ctx, px, py, rad, [[0, `rgba(0,0,0,${d * P.contrast})`], [1, "rgba(0,0,0,0)"]]);
    });
  }

  // Riveted armor plate seams with darkened bevel crevices + worn edge highlights
  const seamH = (y) => {
    for (const yy of y === 0 ? [0, S] : [y]) {
      if (mode === "a") {
        const g = ctx.createLinearGradient(0, yy - 7, 0, yy + 7);
        g.addColorStop(0, "rgba(0,0,0,0)");
        g.addColorStop(0.5, "rgba(0,0,0,0.62)");
        g.addColorStop(1, "rgba(0,0,0,0)");
        ctx.fillStyle = g;
        ctx.fillRect(0, yy - 7, S, 14);
        ctx.fillStyle = "rgba(255,255,255,0.34)";
        ctx.fillRect(0, yy + 4, S, 2);
      } else if (mode === "h") {
        ctx.fillStyle = gs(10);
        ctx.fillRect(0, yy - 3, S, 6);
        const g = ctx.createLinearGradient(0, yy + 3, 0, yy + 14);
        g.addColorStop(0, gs(60, 0.9));
        g.addColorStop(1, gs(60, 0));
        ctx.fillStyle = g;
        ctx.fillRect(0, yy + 3, S, 11);
      } else {
        ctx.fillStyle = gs(245);
        ctx.fillRect(0, yy - 3, S, 6);
        ctx.fillStyle = gs(P.rough * 255 - 70);
        ctx.fillRect(0, yy + 4, S, 2);
      }
    }
  };
  const seamV = (x, y0, h) => {
    for (const xx of x === 0 ? [0, S] : [x]) {
      if (mode === "a") {
        const g = ctx.createLinearGradient(xx - 7, 0, xx + 7, 0);
        g.addColorStop(0, "rgba(0,0,0,0)");
        g.addColorStop(0.5, "rgba(0,0,0,0.58)");
        g.addColorStop(1, "rgba(0,0,0,0)");
        ctx.fillStyle = g;
        ctx.fillRect(xx - 7, y0, 14, h);
        ctx.fillStyle = "rgba(255,255,255,0.3)";
        ctx.fillRect(xx + 4, y0, 2, h);
      } else if (mode === "h") {
        ctx.fillStyle = gs(10);
        ctx.fillRect(xx - 3, y0, 6, h);
      } else {
        ctx.fillStyle = gs(245);
        ctx.fillRect(xx - 3, y0, 6, h);
      }
    }
  };
  const rivet = (x, y, r) => {
    wrapAt(x, y, r + 2, (px, py) => {
      if (mode === "a") {
        ctx.fillStyle = "rgba(0,0,0,0.55)";
        disc(ctx, px, py, r + 1.6);
        radial(ctx, px - r * 0.3, py - r * 0.3, r, [[0, "rgba(255,255,255,0.9)"], [1, "rgba(150,150,150,0.9)"]]);
      } else if (mode === "h") {
        radial(ctx, px, py, r + 1.5, [[0, gs(255)], [0.8, gs(170)], [1, gs(40)]]);
      } else {
        ctx.fillStyle = gs(50);
        disc(ctx, px, py, r);
      }
    });
  };
  const rh = S / 4;
  for (let r = 0; r < 4; r += 1) {
    const w = r % 2 === 0 ? 256 : 128;
    const off = r % 2 === 0 ? 0 : 64;
    const y0 = r * rh;
    seamH(y0);
    for (let x = off; x < S + off; x += w) seamV(x % S, y0, rh);
    for (let x = 16; x < S; x += 32) rivet(x, y0 + 10, 3.6);
    for (let x = off; x < S + off; x += w) {
      for (let yy = y0 + 30; yy < y0 + rh - 10; yy += 32) rivet((x % S) + 10, yy, 3.1);
    }
  }

  // Worn scratches
  ctx.lineWidth = 1;
  for (let i = 0; i < 180; i += 1) {
    const x = R() * S;
    const y = R() * S;
    const ang = R() * Math.PI;
    const len = 5 + R() * 28;
    const al = 0.1 + R() * 0.2;
    ctx.strokeStyle = mode === "a" ? gs(255, al) : gs(0, al * (mode === "h" ? 1 : 0.9));
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + Math.cos(ang) * len, y + Math.sin(ang) * len);
    ctx.stroke();
  }
  if (P.veins) paintVeins(ctx, mode, P);
}

export function getOsrsMetalMaterial(tierOrId = 1) {
  const id = metalIdForTier(tierOrId);
  const spec = METALS[id];
  const set = makeSet(`metal:a:${id}`, `metal:p:${id}`, paintMetal, spec, { emissive: Boolean(spec.veins) });
  const mat = pbr(`metal:${id}`, {
    set,
    color: spec.hex,
    metalness: spec.metalness,
    roughness: 1,
    bumpScale: 0.75,
    emissive: spec.veins ? 0xff3b0a : 0x000000,
    emissiveIntensity: spec.veins ? 1.0 : 0,
    rim: id === "dragon" ? 0.34 : 0.2,
    rimHex: id === "dragon" ? 0xfde047 : 0xfff4d6
  });
  if (spec.veins && !mat.userData.animated) {
    mat.userData.animated = true;
    ANIMATED.push((t) => {
      mat.emissiveIntensity = 0.55 + 0.75 * (0.5 + 0.5 * Math.sin(t * 2.6)) + 0.15 * Math.sin(t * 7.3);
    });
  }
  return mat;
}

export function getGoldTrimMaterial() {
  return getOsrsMetalMaterial("gold");
}

/* ------------------------------------------------------------------------- */
/* 2. Heraldic Cloth (weave, stitched trim, painted crests, hem weathering)    */
/* ------------------------------------------------------------------------- */

const WEAVE = new Map();
function weaveTile(mode) {
  if (WEAVE.has(mode)) return WEAVE.get(mode);
  const c = canvas(8);
  const ctx = c.getContext("2d");
  ctx.fillStyle = gs(128);
  ctx.fillRect(0, 0, 8, 8);
  for (let by = 0; by < 2; by += 1) {
    for (let bx = 0; bx < 2; bx += 1) {
      const vertical = (bx + by) % 2 === 0;
      for (let k = 0; k < 4; k += 1) {
        const v = k === 0 || k === 3 ? 70 : 200;
        ctx.fillStyle = gs(v);
        if (vertical) ctx.fillRect(bx * 4 + k, by * 4, 1, 4);
        else ctx.fillRect(bx * 4, by * 4 + k, 4, 1);
      }
    }
  }
  WEAVE.set(mode, c);
  return c;
}

function emblemPath(ctx, kind) {
  ctx.beginPath();
  if (kind === "chevron") {
    ctx.moveTo(-0.95, 0.2);
    ctx.lineTo(0, -0.55);
    ctx.lineTo(0.95, 0.2);
    ctx.lineTo(0.95, 0.52);
    ctx.lineTo(0, -0.22);
    ctx.lineTo(-0.95, 0.52);
    ctx.closePath();
    for (const [x, y] of [[-0.55, -0.6], [0.55, -0.6], [0, 0.62]]) {
      ctx.moveTo(x + 0.16, y);
      ctx.arc(x, y, 0.16, 0, Math.PI * 2);
    }
  } else if (kind === "cross") {
    const arm = (rot) => {
      const c = Math.cos(rot);
      const s = Math.sin(rot);
      const pts = [[-0.12, 0.12], [-0.32, 0.92], [0.32, 0.92], [0.12, 0.12]];
      pts.forEach(([x, y], i) => {
        const px = x * c - y * s;
        const py = x * s + y * c;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      });
      ctx.closePath();
    };
    for (let k = 0; k < 4; k += 1) arm((k * Math.PI) / 2);
    ctx.moveTo(0.2, 0);
    ctx.arc(0, 0, 0.2, 0, Math.PI * 2);
  } else if (kind === "bend") {
    ctx.moveTo(-0.95, -0.7);
    ctx.lineTo(-0.7, -0.95);
    ctx.lineTo(0.95, 0.7);
    ctx.lineTo(0.7, 0.95);
    ctx.closePath();
    for (const [x, y, r] of [[0.5, -0.5, 0], [-0.5, 0.5, Math.PI]]) {
      const c = Math.cos(r);
      const s = Math.sin(r);
      const pts = [[0, -0.32], [0.2, 0.08], [0.07, 0.04], [0.07, 0.32], [-0.07, 0.32], [-0.07, 0.04], [-0.2, 0.08]];
      pts.forEach(([px, py], i) => {
        const qx = x + px * c - py * s;
        const qy = y + px * s + py * c;
        if (i === 0) ctx.moveTo(qx, qy);
        else ctx.lineTo(qx, qy);
      });
      ctx.closePath();
    }
  } else if (kind === "tower") {
    const pts = [[-0.55, 0.85], [-0.55, -0.45], [-0.7, -0.45], [-0.7, -0.85], [-0.42, -0.85], [-0.42, -0.65], [-0.14, -0.65], [-0.14, -0.85], [0.14, -0.85], [0.14, -0.65], [0.42, -0.65], [0.42, -0.85], [0.7, -0.85], [0.7, -0.45], [0.55, -0.45], [0.55, 0.85]];
    pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
    ctx.closePath();
  } else if (kind === "crown") {
    const pts = [[-0.85, 0.55], [-0.85, -0.25], [-0.45, 0.1], [0, -0.6], [0.45, 0.1], [0.85, -0.25], [0.85, 0.55]];
    pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
    ctx.closePath();
    for (const [x, y] of [[-0.85, -0.42], [0, -0.78], [0.85, -0.42]]) {
      ctx.moveTo(x + 0.14, y);
      ctx.arc(x, y, 0.14, 0, Math.PI * 2);
    }
  } else {
    ctx.moveTo(0.6, 0);
    ctx.arc(0, 0, 0.6, 0, Math.PI * 2);
  }
}

function drawEmblem(ctx, mode, kind, cx, cy, size, rot, hex) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(rot);
  ctx.scale(size, size);
  emblemPath(ctx, kind);
  ctx.lineJoin = "round";
  if (mode === "a") {
    ctx.fillStyle = hexCss(hex);
    ctx.fill("evenodd");
    ctx.lineWidth = 0.06;
    ctx.strokeStyle = "rgba(20,12,6,0.85)";
    ctx.stroke();
  } else if (mode === "h") {
    ctx.fillStyle = gs(185);
    ctx.fill("evenodd");
    ctx.lineWidth = 0.05;
    ctx.strokeStyle = gs(70);
    ctx.stroke();
  } else if (mode === "r") {
    ctx.fillStyle = gs(150);
    ctx.fill("evenodd");
  } else if (mode === "m") {
    ctx.fillStyle = gs(40);
    ctx.fill("evenodd");
  }
  ctx.restore();
}

function paintCloth(ctx, mode, P) {
  const R = rng(P.seed || 31);
  if (mode === "e") return baseFill(ctx, mode, 0);
  baseFill(ctx, mode, mode === "a" ? hexCss(P.hex) : mode === "h" ? 128 : mode === "r" ? 226 : 0);
  if (mode !== "m") {
    ctx.save();
    ctx.globalAlpha = mode === "a" ? 0.5 : mode === "h" ? 0.9 : 0.3;
    ctx.globalCompositeOperation = mode === "h" ? "source-over" : "overlay";
    ctx.fillStyle = ctx.createPattern(weaveTile(mode), "repeat");
    ctx.fillRect(0, 0, S, S);
    ctx.restore();
    noiseFill(ctx, 41, { scale: 1, alpha: mode === "a" ? 0.16 : 0.22 });
    noiseFill(ctx, 43, { scale: 4, alpha: mode === "a" ? 0.28 : 0.3, op: "soft-light", period: 2 });
  }

  // Mud & dust weathering along the hem(s)
  const hems = P.layout === "caparison" ? ["left", "right"] : ["bottom"];
  for (const edge of hems) {
    const band = 120;
    let g;
    if (edge === "bottom") g = ctx.createLinearGradient(0, S - band, 0, S);
    else if (edge === "left") g = ctx.createLinearGradient(band, 0, 0, 0);
    else g = ctx.createLinearGradient(S - band, 0, S, 0);
    const col = mode === "a" ? "62,44,26" : mode === "h" ? "90,90,90" : mode === "r" ? "250,250,250" : "0,0,0";
    g.addColorStop(0, `rgba(${col},0)`);
    g.addColorStop(1, `rgba(${col},${mode === "a" ? 0.6 : 0.5})`);
    ctx.fillStyle = g;
    if (edge === "bottom") ctx.fillRect(0, S - band, S, band);
    else if (edge === "left") ctx.fillRect(0, 0, band, S);
    else ctx.fillRect(S - band, 0, band, S);
    for (let i = 0; i < 240; i += 1) {
      const along = R() * S;
      const depth = Math.pow(R(), 2) * band;
      const r = 1 + R() * 3.5;
      const al = 0.15 + R() * 0.35;
      const x = edge === "bottom" ? along : edge === "left" ? depth : S - depth;
      const y = edge === "bottom" ? S - depth : along;
      ctx.fillStyle = mode === "a" ? `rgba(70,50,30,${al})` : mode === "h" ? gs(160, al) : mode === "r" ? gs(255, al) : gs(0, 0);
      disc(ctx, x, y, r);
    }
  }

  // Stitched gold / silver border trim
  const trimEdges = P.layout === "crest" ? ["top", "bottom", "left", "right"] : P.layout === "caparison" ? ["left", "right"] : ["top", "bottom"];
  const trimHex = P.trim === "silver" ? 0xcbd3dc : 0xd8aa32;
  for (const edge of trimEdges) {
    const inset = 6;
    const w = 18;
    let rect;
    if (edge === "top") rect = [0, inset, S, w];
    else if (edge === "bottom") rect = [0, S - inset - w, S, w];
    else if (edge === "left") rect = [inset, 0, w, S];
    else rect = [S - inset - w, 0, w, S];
    ctx.fillStyle = mode === "a" ? hexCss(trimHex) : mode === "h" ? gs(205) : mode === "r" ? gs(110) : gs(200);
    ctx.fillRect(...rect);
    if (mode === "a") {
      ctx.fillStyle = "rgba(0,0,0,0.28)";
      const [x, y, rw, rh2] = rect;
      if (rw > rh2) {
        ctx.fillRect(x, y, rw, 2);
        ctx.fillRect(x, y + rh2 - 2, rw, 2);
      } else {
        ctx.fillRect(x, y, 2, rh2);
        ctx.fillRect(x + rw - 2, y, 2, rh2);
      }
    }
    if (mode === "a" || mode === "h") {
      ctx.save();
      ctx.setLineDash([6, 5]);
      ctx.lineWidth = 1.6;
      ctx.strokeStyle = mode === "a" ? "rgba(60,35,10,0.75)" : gs(80);
      const [x, y, rw, rh2] = rect;
      ctx.beginPath();
      if (rw > rh2) {
        ctx.moveTo(0, y + 5);
        ctx.lineTo(S, y + 5);
        ctx.moveTo(0, y + rh2 - 5);
        ctx.lineTo(S, y + rh2 - 5);
      } else {
        ctx.moveTo(x + 5, 0);
        ctx.lineTo(x + 5, S);
        ctx.moveTo(x + rw - 5, 0);
        ctx.lineTo(x + rw - 5, S);
      }
      ctx.stroke();
      ctx.restore();
    }
  }

  // Painted / embroidered heraldic crest
  if (P.layout === "crest" && P.emblem) {
    drawEmblem(ctx, mode, P.emblem, S / 2, S * 0.46, S * 0.3, 0, P.emblemHex);
  } else if (P.layout === "caparison" && P.emblem) {
    drawEmblem(ctx, mode, P.emblem, S * 0.27, S * 0.5, S * 0.17, -Math.PI / 2, P.emblemHex);
    drawEmblem(ctx, mode, P.emblem, S * 0.73, S * 0.5, S * 0.17, Math.PI / 2, P.emblemHex);
  }
}

export function getHeraldicClothMaterial(hex = 0xb91c1c, { layout = "plain", emblem = "chevron", emblemHex = 0xfacc15, trim = "gold", side = THREE.FrontSide } = {}) {
  const em = layout === "plain" ? "none" : emblem;
  const key = `cloth:${hex}:${layout}:${em}:${emblemHex}:${trim}:${side}`;
  if (MAT.has(key)) return MAT.get(key);
  const P = { hex, layout, emblem: em === "none" ? null : em, emblemHex, trim, seed: 31 };
  const set = makeSet(`cloth:a:${hex}:${layout}:${em}:${emblemHex}:${trim}`, `cloth:p:${layout}:${em}:${trim}`, paintCloth, P);
  return pbr(key, { set, metalMask: true, roughness: 1, bumpScale: 0.85, rim: 0.14, side });
}

/* ------------------------------------------------------------------------- */
/* 3. Painted heraldic shields (field, crest, iron rim, rivets, boss)          */
/* ------------------------------------------------------------------------- */

const SHIELD_OUTLINES = {
  kite: [[0, 1], [1, 1], [0.967, 0.455], [0.5, 0], [0.033, 0.455]],
  heater: [[0, 1], [1, 1], [1, 0.62], [0.9, 0.3], [0.7, 0.1], [0.5, 0], [0.3, 0.1], [0.1, 0.3], [0, 0.62]],
  round: null
};

function shieldPath(ctx, shape, inset) {
  ctx.beginPath();
  const outline = SHIELD_OUTLINES[shape];
  if (!outline) {
    ctx.arc(S / 2, S / 2, S / 2 - inset, 0, Math.PI * 2);
    return [];
  }
  const cx = S / 2;
  const cy = S / 2;
  const k = (S / 2 - inset) / (S / 2);
  const pts = outline.map(([u, v]) => [cx + (u * S - cx) * k, cy + ((1 - v) * S - cy) * k]);
  pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
  ctx.closePath();
  return pts;
}

function paintShield(ctx, mode, P) {
  const R = rng(97);
  if (mode === "e") return baseFill(ctx, mode, 0);
  baseFill(ctx, mode, mode === "a" ? "#6b4423" : mode === "h" ? 120 : mode === "r" ? 205 : 0);
  // Painted field + crest
  ctx.save();
  shieldPath(ctx, P.shape, 26);
  ctx.clip();
  ctx.fillStyle = mode === "a" ? hexCss(P.hex) : mode === "h" ? gs(150) : mode === "r" ? gs(140) : gs(10);
  ctx.fillRect(0, 0, S, S);
  if (mode === "a") {
    ctx.fillStyle = "rgba(255,255,255,0.12)";
    ctx.fillRect(0, 0, S / 2, S);
  }
  drawEmblem(ctx, mode, P.emblem, S / 2, S * 0.44, S * 0.26, 0, P.emblemHex);
  noiseFill(ctx, 61, { scale: 2, alpha: mode === "a" ? 0.22 : 0.25, op: mode === "a" ? "multiply" : "overlay" });
  // Chipped paint scratches revealing wood
  for (let i = 0; i < 90; i += 1) {
    const x = R() * S;
    const y = R() * S;
    const ang = R() * Math.PI * 2;
    const len = 6 + R() * 30;
    ctx.strokeStyle = mode === "a" ? "rgba(120,80,45,0.75)" : mode === "h" ? gs(80) : mode === "r" ? gs(220) : gs(0);
    ctx.lineWidth = 1 + R() * 2;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + Math.cos(ang) * len, y + Math.sin(ang) * len);
    ctx.stroke();
  }
  ctx.restore();
  // Iron rim band
  ctx.save();
  const pts = shieldPath(ctx, P.shape, 14);
  ctx.lineWidth = 24;
  ctx.lineJoin = "round";
  ctx.strokeStyle = mode === "a" ? "#7d858f" : mode === "h" ? gs(215) : mode === "r" ? gs(95) : gs(225);
  ctx.stroke();
  ctx.restore();
  // Rivets along the rim
  const rivets = [];
  if (pts.length) {
    for (let i = 0; i < pts.length; i += 1) {
      const [ax, ay] = pts[i];
      const [bx, by] = pts[(i + 1) % pts.length];
      const n = Math.max(1, Math.round(Math.hypot(bx - ax, by - ay) / 46));
      for (let k = 0; k < n; k += 1) rivets.push([ax + ((bx - ax) * k) / n, ay + ((by - ay) * k) / n]);
    }
  } else {
    for (let k = 0; k < 18; k += 1) {
      const a = (k / 18) * Math.PI * 2;
      rivets.push([S / 2 + Math.cos(a) * (S / 2 - 14), S / 2 + Math.sin(a) * (S / 2 - 14)]);
    }
  }
  for (const [x, y] of rivets) {
    if (mode === "a") radial(ctx, x - 1.5, y - 1.5, 6, [[0, "#f1f5f9"], [1, "#4b5563"]]);
    else if (mode === "h") radial(ctx, x, y, 7, [[0, gs(255)], [1, gs(160)]]);
    else {
      ctx.fillStyle = mode === "r" ? gs(60) : gs(240);
      disc(ctx, x, y, 6);
    }
  }
  // Central embossed boss
  if (mode === "a") radial(ctx, S / 2 - 8, S * 0.44 - 8, 40, [[0, "#f8fafc"], [0.5, "#9ca3af"], [1, "#374151"]]);
  else if (mode === "h") radial(ctx, S / 2, S * 0.44, 42, [[0, gs(255)], [0.85, gs(200)], [1, gs(60)]]);
  else {
    ctx.fillStyle = mode === "r" ? gs(70) : gs(235);
    disc(ctx, S / 2, S * 0.44, 38);
  }
}

export function getShieldCrestMaterial(hex = 0xb91c1c, { emblem = "chevron", emblemHex = 0xfacc15, shape = "kite" } = {}) {
  const key = `shield:${hex}:${emblem}:${emblemHex}:${shape}`;
  if (MAT.has(key)) return MAT.get(key);
  const P = { hex, emblem, emblemHex, shape };
  const set = makeSet(`shield:a:${hex}:${emblem}:${emblemHex}:${shape}`, `shield:p:${emblem}:${shape}`, paintShield, P);
  return pbr(key, { set, metalMask: true, roughness: 1, bumpScale: 0.9, rim: 0.18 });
}

/* ------------------------------------------------------------------------- */
/* 4. Wood grain with knots & iron strapping                                  */
/* ------------------------------------------------------------------------- */

const TIMBER_TONES = { oak: "#8a5a2b", dark: "#5b3a1e", pale: "#b08455" };

function paintTimber(ctx, mode, P) {
  const R = rng(P.variant === "plank" ? 71 : 73);
  if (mode === "e") return baseFill(ctx, mode, 0);
  baseFill(ctx, mode, mode === "a" ? TIMBER_TONES[P.tone] || TIMBER_TONES.oak : mode === "h" ? 140 : mode === "r" ? 210 : 0);
  if (mode !== "m") {
    noiseFill(ctx, 75, { scale: 2, alpha: mode === "a" ? 0.25 : 0.2, period: 2 });
    // Long wavy grain lines
    const lines = P.variant === "plank" ? 80 : 120;
    for (let i = 0; i < lines; i += 1) {
      const x0 = R() * S;
      const amp = 2 + R() * 7;
      const f = 0.01 + R() * 0.02;
      const ph = R() * 6.28;
      const w = 0.8 + R() * 2.4;
      const dark = R() > 0.3;
      const al = 0.12 + R() * 0.35;
      ctx.strokeStyle =
        mode === "a" ? (dark ? `rgba(40,22,8,${al})` : `rgba(255,220,170,${al * 0.3})`) : mode === "h" ? gs(dark ? 40 : 220, al) : gs(dark ? 255 : 120, al * 0.6);
      ctx.lineWidth = w;
      for (const ox of [-S, 0, S]) {
        ctx.beginPath();
        for (let y = 0; y <= S; y += 16) {
          const x = x0 + ox + Math.sin(y * f + ph) * amp;
          if (y === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();
      }
    }
    // Dark knots
    for (let i = 0; i < 7; i += 1) {
      const x = R() * S;
      const y = R() * S;
      const rx = 7 + R() * 9;
      wrapAt(x, y, rx * 2.4, (px, py) => {
        for (let ring = 4; ring >= 1; ring -= 1) {
          ctx.fillStyle = mode === "a" ? `rgba(35,18,6,${0.18 + ring * 0.08})` : mode === "h" ? gs(30 + ring * 20) : gs(255, 0.5);
          ctx.beginPath();
          ctx.ellipse(px, py, (rx * ring) / 2.2, (rx * ring) / 1.2, 0, 0, Math.PI * 2);
          ctx.fill();
        }
      });
    }
    if (P.variant === "plank") {
      for (let x = 0; x <= S; x += 128) {
        ctx.fillStyle = mode === "a" ? "rgba(20,10,4,0.75)" : mode === "h" ? gs(5) : gs(250);
        ctx.fillRect(x - 2, 0, 4, S);
        if (mode === "a") {
          ctx.fillStyle = "rgba(255,230,190,0.16)";
          ctx.fillRect(x + 2, 0, 2, S);
        }
        for (const y of [40, 216, 296, 472]) {
          ctx.fillStyle = mode === "a" ? "#2b2b2b" : mode === "h" ? gs(230) : gs(80);
          disc(ctx, x + 14, y, 3.2);
          disc(ctx, x + 114, y, 3.2);
        }
      }
    }
  }
  if (P.variant === "plank") {
    // Riveted iron strapping bands with rust drips
    for (const y0 of [88, 344]) {
      ctx.fillStyle = mode === "a" ? "#4b5058" : mode === "h" ? gs(205) : mode === "r" ? gs(120) : gs(225);
      ctx.fillRect(0, y0, S, 28);
      if (mode === "a") {
        ctx.fillStyle = "rgba(255,255,255,0.2)";
        ctx.fillRect(0, y0, S, 3);
        ctx.fillStyle = "rgba(0,0,0,0.35)";
        ctx.fillRect(0, y0 + 25, S, 3);
        for (let i = 0; i < 24; i += 1) {
          const x = R() * S;
          const len = 8 + R() * 30;
          const g = ctx.createLinearGradient(0, y0 + 28, 0, y0 + 28 + len);
          g.addColorStop(0, "rgba(140,62,20,0.55)");
          g.addColorStop(1, "rgba(140,62,20,0)");
          ctx.fillStyle = g;
          ctx.fillRect(x, y0 + 26, 3 + R() * 4, len);
        }
      } else {
        for (let i = 0; i < 24; i += 1) {
          R();
          R();
          R();
        }
      }
      for (let x = 16; x < S; x += 64) {
        if (mode === "a") radial(ctx, x - 1, y0 + 13, 5, [[0, "#d1d5db"], [1, "#374151"]]);
        else if (mode === "h") radial(ctx, x, y0 + 14, 6, [[0, gs(255)], [1, gs(180)]]);
        else {
          ctx.fillStyle = mode === "r" ? gs(70) : gs(240);
          disc(ctx, x, y0 + 14, 5);
        }
      }
    }
  }
}

export function getTimberMaterial(tone = "oak", variant = "plank") {
  const key = `timber:${tone}:${variant}`;
  if (MAT.has(key)) return MAT.get(key);
  const set = makeSet(`timber:a:${tone}:${variant}`, `timber:p:${variant}`, paintTimber, { tone, variant });
  return pbr(key, { set, metalMask: true, roughness: 1, bumpScale: 0.9, rim: 0.16 });
}

/* ------------------------------------------------------------------------- */
/* 5. Pebbled stitched leather, rope & skin                                   */
/* ------------------------------------------------------------------------- */

const LEATHER_TONES = { brown: "#6b4226", dark: "#3a2416", tan: "#9a6a3c", ivory: "#efe6cf", basePaint: "#2d3138", apron: "#4a3524" };

function paintLeather(ctx, mode, P) {
  const R = rng(83);
  if (mode === "e") return baseFill(ctx, mode, 0);
  baseFill(ctx, mode, mode === "a" ? LEATHER_TONES[P.tone] || LEATHER_TONES.brown : mode === "h" ? 128 : mode === "r" ? P.tone === "ivory" ? 110 : 175 : 0);
  if (mode === "m") return;
  noiseFill(ctx, 85, { scale: 2, alpha: mode === "a" ? 0.3 : 0.2, period: 4 });
  for (let i = 0; i < 3200; i += 1) {
    const x = R() * S;
    const y = R() * S;
    const r = 0.8 + R() * 1.6;
    const light = R() > 0.5;
    const al = 0.08 + R() * 0.1;
    ctx.fillStyle = mode === "a" ? gs(light ? 255 : 0, al) : mode === "h" ? gs(light ? 230 : 40, al * 2) : gs(light ? 90 : 220, al);
    disc(ctx, x, y, r);
  }
  for (let i = 0; i < 40; i += 1) {
    const x = R() * S;
    const y = R() * S;
    const dx = (R() - 0.5) * 120;
    const dy = (R() - 0.5) * 60;
    const al = 0.1 + R() * 0.12;
    ctx.strokeStyle = mode === "a" ? gs(0, al) : mode === "h" ? gs(30, al * 2) : gs(240, al);
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.quadraticCurveTo(x + dx * 0.5 + dy, y + dy * 0.5 - dx * 0.3, x + dx, y + dy);
    ctx.stroke();
  }
  // Burnished edges + double stitch rows + center seam
  for (const [x, y, w, h] of [[0, 0, S, 26], [0, S - 26, S, 26], [0, 0, 26, S], [S - 26, 0, 26, S]]) {
    ctx.fillStyle = mode === "a" ? "rgba(0,0,0,0.22)" : mode === "r" ? gs(110, 0.6) : gs(100, 0.3);
    ctx.fillRect(x, y, w, h);
  }
  ctx.save();
  ctx.setLineDash([7, 5]);
  ctx.lineWidth = 2;
  ctx.strokeStyle = mode === "a" ? "rgba(216,195,154,0.85)" : mode === "h" ? gs(60) : gs(210);
  for (const ins of [12, 19]) ctx.strokeRect(ins, ins, S - ins * 2, S - ins * 2);
  ctx.beginPath();
  ctx.moveTo(S / 2, 0);
  ctx.lineTo(S / 2, S);
  ctx.stroke();
  ctx.restore();
}

function paintRope(ctx, mode, P) {
  const R = rng(87);
  if (mode === "e") return baseFill(ctx, mode, 0);
  baseFill(ctx, mode, mode === "a" ? "#b89a67" : mode === "h" ? 128 : mode === "r" ? 235 : 0);
  if (mode === "m") return;
  ctx.save();
  ctx.translate(S / 2, S / 2);
  ctx.rotate(-0.5);
  for (let y = -S; y < S; y += 16) {
    const g = ctx.createLinearGradient(0, y, 0, y + 16);
    g.addColorStop(0, mode === "a" ? "rgba(60,40,20,0.6)" : gs(20));
    g.addColorStop(0.5, mode === "a" ? "rgba(255,240,200,0.25)" : gs(240));
    g.addColorStop(1, mode === "a" ? "rgba(60,40,20,0.6)" : gs(20));
    ctx.fillStyle = g;
    ctx.fillRect(-S, y, S * 2, 16);
  }
  ctx.restore();
  for (let i = 0; i < 1500; i += 1) {
    const x = R() * S;
    const y = R() * S;
    const len = 3 + R() * 6;
    ctx.strokeStyle = mode === "a" ? gs(R() > 0.5 ? 255 : 0, 0.1) : gs(R() > 0.5 ? 220 : 60, 0.25);
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + len, y - len * 0.5);
    ctx.stroke();
  }
  void P;
}

function paintSkin(ctx, mode) {
  const R = rng(89);
  if (mode === "e") return baseFill(ctx, mode, 0);
  baseFill(ctx, mode, mode === "a" ? "#e7b48c" : mode === "h" ? 128 : mode === "r" ? 160 : 0);
  if (mode === "m") return;
  noiseFill(ctx, 91, { scale: 4, alpha: mode === "a" ? 0.18 : 0.12, op: "soft-light", period: 2 });
  for (let i = 0; i < 26; i += 1) {
    const x = R() * S;
    const y = R() * S;
    const r = 30 + R() * 60;
    if (mode === "a") wrapAt(x, y, r, (px, py) => radial(ctx, px, py, r, [[0, "rgba(214,110,96,0.14)"], [1, "rgba(214,110,96,0)"]]));
  }
}

export function getLeatherMaterial(tone = "brown") {
  const key = `leather:${tone}`;
  if (MAT.has(key)) return MAT.get(key);
  const set = makeSet(`leather:a:${tone}`, `leather:p:${tone === "ivory" ? "ivory" : "std"}`, paintLeather, { tone });
  return pbr(key, { set, roughness: 1, metalness: 0, bumpScale: 0.8, rim: tone === "basePaint" ? 0.08 : 0.15 });
}

export function getBaseRimMaterial() {
  return getLeatherMaterial("basePaint");
}

export function getRopeMaterial() {
  if (MAT.has("rope")) return MAT.get("rope");
  const set = makeSet("rope:a", "rope:p", paintRope, {});
  return pbr("rope", { set, roughness: 1, bumpScale: 1.0, rim: 0.1 });
}

export function getSkinMaterial() {
  if (MAT.has("skin")) return MAT.get("skin");
  const set = makeSet("skin:a", "skin:p", paintSkin, {});
  return pbr("skin", { set, roughness: 1, bumpScale: 0.3, rim: 0.24, rimHex: 0xffe4c4 });
}

/* ------------------------------------------------------------------------- */
/* 6. Warhorse coats, braided manes & glossy hooves                           */
/* ------------------------------------------------------------------------- */

const COATS = {
  bay: { base: "#6e3b1c", dark: "56,26,10", light: "176,104,56", rough: 150 },
  chestnut: { base: "#9b4a1e", dark: "80,34,12", light: "214,122,64", rough: 150 },
  steel_grey: { base: "#8f949b", dark: "60,64,72", light: "220,224,230", dapple: true, rough: 155 },
  black: { base: "#231d1a", dark: "8,6,5", light: "90,78,70", rough: 105 },
  royal_white: { base: "#eceef1", dark: "160,168,178", light: "255,255,255", dapple: true, rough: 140 },
  camel: { base: "#c9a26a", dark: "130,96,56", light: "236,206,152", rough: 190 },
  elephant: { base: "#8a8e95", dark: "70,74,80", light: "176,180,186", wrinkles: true, rough: 215 }
};

function paintCoat(ctx, mode, P) {
  const C = COATS[P.variant] || COATS.bay;
  const R = rng(101);
  if (mode === "e") return baseFill(ctx, mode, 0);
  baseFill(ctx, mode, mode === "a" ? C.base : mode === "h" ? 128 : mode === "r" ? C.rough : 0);
  if (mode === "m") return;
  // Muscular shading blobs
  for (let i = 0; i < 40; i += 1) {
    const x = R() * S;
    const y = R() * S;
    const r = 50 + R() * 100;
    const light = R() > 0.5;
    const al = 0.12 + R() * 0.12;
    wrapAt(x, y, r, (px, py) => {
      if (mode === "a") radial(ctx, px, py, r, [[0, `rgba(${light ? C.light : C.dark},${al})`], [1, `rgba(${light ? C.light : C.dark},0)`]]);
      else if (mode === "h") radial(ctx, px, py, r, [[0, gs(light ? 200 : 70, al)], [1, gs(128, 0)]]);
    });
  }
  // Dapples
  if (C.dapple) {
    for (let i = 0; i < 140; i += 1) {
      const x = R() * S;
      const y = R() * S;
      const r = 9 + R() * 14;
      if (mode === "a") {
        wrapAt(x, y, r, (px, py) =>
          radial(ctx, px, py, r, [[0, `rgba(${C.light},0.55)`], [0.7, `rgba(${C.light},0.25)`], [0.9, `rgba(${C.dark},0.35)`], [1, `rgba(${C.dark},0)`]])
        );
      }
    }
  }
  // Fine directional hair
  for (let i = 0; i < 2600; i += 1) {
    const x = R() * S;
    const y = R() * S;
    const len = 4 + R() * 6;
    const light = R() > 0.5;
    ctx.strokeStyle = mode === "a" ? gs(light ? 255 : 0, 0.07) : mode === "h" ? gs(light ? 210 : 50, 0.3) : gs(light ? 80 : 200, 0.15);
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + len * 0.25, y + len);
    ctx.stroke();
  }
  if (C.wrinkles) {
    for (let i = 0; i < 260; i += 1) {
      const x = R() * S;
      const y = R() * S;
      const len = 10 + R() * 26;
      ctx.strokeStyle = mode === "a" ? "rgba(30,32,36,0.35)" : mode === "h" ? gs(20, 0.7) : gs(255, 0.4);
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.quadraticCurveTo(x + len * 0.5, y + (R() - 0.5) * 8, x + len, y);
      ctx.stroke();
    }
  }
}

export function getEquineCoatMaterial(variant = "bay") {
  const v = COATS[variant] ? variant : "bay";
  const key = `coat:${v}`;
  if (MAT.has(key)) return MAT.get(key);
  const set = makeSet(`coat:a:${v}`, `coat:p:${v}`, paintCoat, { variant: v });
  return pbr(key, { set, roughness: 1, bumpScale: 0.6, rim: 0.2 });
}

function paintMane(ctx, mode, P) {
  const R = rng(103);
  if (mode === "e") return baseFill(ctx, mode, 0);
  baseFill(ctx, mode, mode === "a" ? hexCss(P.hex) : mode === "h" ? 120 : mode === "r" ? 140 : 0);
  if (mode === "m") return;
  for (let cx = 0; cx < S; cx += 32) {
    for (let y = 0; y < S; y += 12) {
      for (const [dx, light] of [[-1, true], [1, false]]) {
        ctx.strokeStyle = mode === "a" ? gs(light ? 255 : 0, 0.22) : gs(light ? 240 : 30, 0.8);
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(cx + 16, y);
        ctx.lineTo(cx + 16 + dx * 12, y + 10);
        ctx.stroke();
      }
    }
    ctx.fillStyle = mode === "a" ? "rgba(0,0,0,0.4)" : gs(10);
    ctx.fillRect(cx, 0, 2, S);
  }
  for (let i = 0; i < 1200; i += 1) {
    const x = R() * S;
    const y = R() * S;
    ctx.strokeStyle = mode === "a" ? gs(R() > 0.5 ? 255 : 0, 0.08) : gs(128, 0.2);
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x, y + 8);
    ctx.stroke();
  }
}

export function getManeMaterial(hex = 0x1c1410) {
  const key = `mane:${hex}`;
  if (MAT.has(key)) return MAT.get(key);
  const set = makeSet(`mane:a:${hex}`, "mane:p", paintMane, { hex });
  return pbr(key, { set, roughness: 1, bumpScale: 0.9, rim: 0.18 });
}

function paintHoof(ctx, mode) {
  const R = rng(107);
  if (mode === "e") return baseFill(ctx, mode, 0);
  baseFill(ctx, mode, mode === "a" ? "#2a2420" : mode === "h" ? 128 : mode === "r" ? 70 : 0);
  if (mode === "m") return;
  for (let i = 0; i < 160; i += 1) {
    const x = R() * S;
    ctx.fillStyle = mode === "a" ? gs(R() > 0.5 ? 255 : 0, 0.08) : gs(R() > 0.5 ? 200 : 60, 0.4);
    ctx.fillRect(x, 0, 1 + R() * 2, S);
  }
}

export function getHoofMaterial() {
  if (MAT.has("hoof")) return MAT.get("hoof");
  const set = makeSet("hoof:a", "hoof:p", paintHoof, {});
  return pbr("hoof", { set, roughness: 1, bumpScale: 0.5, rim: 0.3 });
}

/* ------------------------------------------------------------------------- */
/* 7. Alien chitin (iridescent hex scales + bioluminescent veins)             */
/* ------------------------------------------------------------------------- */

function hexCells() {
  const cols = 8;
  const rows = 7;
  const cw = S / cols;
  const rh = S / rows;
  const Rr = cw / 1.5;
  const cells = [];
  for (let c = 0; c < cols; c += 1) {
    for (let r = 0; r < rows; r += 1) {
      cells.push({ cx: c * cw + cw / 2, cy: r * rh + (c % 2 ? rh / 2 : 0) + rh / 2, R: Rr, sy: rh / (Math.sqrt(3) * Rr) });
    }
  }
  return cells;
}

function hexPath(ctx, cx, cy, R, sy) {
  ctx.beginPath();
  for (let k = 0; k < 6; k += 1) {
    const a = (k * Math.PI) / 3;
    const x = cx + Math.cos(a) * R;
    const y = cy + Math.sin(a) * R * sy;
    if (k === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
}

function paintChitin(ctx, mode, P) {
  const R = rng(111);
  const base = new THREE.Color(P.hex);
  const hsl = { h: 0, s: 0, l: 0 };
  base.getHSL(hsl);
  baseFill(ctx, mode, mode === "a" ? "#07090b" : mode === "h" ? 20 : mode === "r" ? 235 : mode === "m" ? 40 : 0);
  if (mode === "e") {
    paintChitinVeins(ctx, mode);
    return;
  }
  for (const cell of hexCells()) {
    const hueShift = (R() - 0.5) * 0.14;
    const lit = R();
    for (const ox of [-S, 0, S]) {
      for (const oy of [-S, 0, S]) {
        const cx = cell.cx + ox;
        const cy = cell.cy + oy;
        if (cx < -cell.R || cx > S + cell.R || cy < -cell.R || cy > S + cell.R) continue;
        hexPath(ctx, cx, cy, cell.R - 3.5, cell.sy);
        if (mode === "a") {
          const c1 = new THREE.Color().setHSL((hsl.h + hueShift + 1) % 1, Math.min(1, hsl.s + 0.15), Math.min(0.75, hsl.l * 1.25 + 0.12 + lit * 0.08));
          const c2 = new THREE.Color().setHSL((hsl.h + hueShift * 2.4 + 0.08 + 1) % 1, Math.min(1, hsl.s + 0.25), Math.max(0.05, hsl.l * 0.55));
          const g = ctx.createRadialGradient(cx - cell.R * 0.25, cy - cell.R * 0.3, 2, cx, cy, cell.R);
          g.addColorStop(0, `#${c1.getHexString()}`);
          g.addColorStop(1, `#${c2.getHexString()}`);
          ctx.fillStyle = g;
        } else if (mode === "h") {
          const g = ctx.createRadialGradient(cx, cy, 2, cx, cy, cell.R);
          g.addColorStop(0, gs(235));
          g.addColorStop(1, gs(110));
          ctx.fillStyle = g;
        } else if (mode === "r") {
          const g = ctx.createRadialGradient(cx, cy, 2, cx, cy, cell.R);
          g.addColorStop(0, gs(70));
          g.addColorStop(1, gs(150));
          ctx.fillStyle = g;
        } else {
          ctx.fillStyle = gs(70);
        }
        ctx.fill();
      }
    }
  }
  noiseFill(ctx, 113, { scale: 1, alpha: mode === "a" ? 0.16 : 0.18 });
  if (mode === "a" || mode === "h") paintChitinVeins(ctx, mode);
}

function paintChitinVeins(ctx, mode) {
  const V = rng(117);
  ctx.save();
  ctx.lineCap = "round";
  for (let i = 0; i < 34; i += 1) {
    let x = V() * S;
    let y = V() * S;
    let ang = V() * Math.PI * 2;
    const w = 1 + V() * 2.5;
    const pts = [[x, y]];
    const steps = 6 + Math.floor(V() * 10);
    for (let s = 0; s < steps; s += 1) {
      ang += (V() - 0.5) * 1.4;
      const l = 10 + V() * 16;
      x += Math.cos(ang) * l;
      y += Math.sin(ang) * l;
      pts.push([x, y]);
    }
    for (const ox of [-S, 0, S]) {
      for (const oy of [-S, 0, S]) {
        ctx.beginPath();
        pts.forEach(([px, py], k) => (k ? ctx.lineTo(px + ox, py + oy) : ctx.moveTo(px + ox, py + oy)));
        if (mode === "e") {
          ctx.shadowBlur = 8;
          ctx.shadowColor = "#ffffff";
          ctx.strokeStyle = gs(255);
          ctx.lineWidth = w;
        } else if (mode === "a") {
          ctx.strokeStyle = "rgba(10,18,14,0.6)";
          ctx.lineWidth = w + 1;
        } else {
          ctx.strokeStyle = gs(170);
          ctx.lineWidth = w + 1;
        }
        ctx.stroke();
      }
    }
  }
  ctx.restore();
}

export function getChitinMaterial(primaryHex = 0x166534, glowHex = 0x4ade80) {
  const key = `chitin:${primaryHex}:${glowHex}`;
  if (MAT.has(key)) return MAT.get(key);
  const set = makeSet(`chitin:a:${primaryHex}`, "chitin:p", paintChitin, { hex: primaryHex }, { emissive: true, keyE: "chitin:e" });
  const mat = pbr(key, { set, metalness: 0.35, roughness: 1, bumpScale: 1.1, emissive: glowHex, emissiveIntensity: 0.9, rim: 0.3, rimHex: mixHex(glowHex, 0xffffff, 0.5) });
  ANIMATED.push((t) => {
    mat.emissiveIntensity = 0.55 + 0.45 * (0.5 + 0.5 * Math.sin(t * 1.9 + 0.7));
  });
  return mat;
}

/* ------------------------------------------------------------------------- */
/* 8. Cyber-alloy exo-armor (titanium panels, hazard stripes, oil grime)       */
/* ------------------------------------------------------------------------- */

function paintAlloy(ctx, mode, P) {
  const R = rng(121);
  const tint = mixHex(0x3a3f47, P.hex, 0.32);
  if (mode === "e") {
    baseFill(ctx, mode, 0);
    const C = rng(127);
    ctx.save();
    ctx.lineCap = "square";
    for (let i = 0; i < 28; i += 1) {
      let x = Math.floor(C() * 32) * 16;
      let y = Math.floor(C() * 32) * 16;
      const steps = 4 + Math.floor(C() * 6);
      ctx.shadowBlur = 6;
      ctx.shadowColor = "#ffffff";
      ctx.strokeStyle = gs(255);
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(x, y);
      let horiz = C() > 0.5;
      for (let s = 0; s < steps; s += 1) {
        const l = (1 + Math.floor(C() * 3)) * 16 * (C() > 0.5 ? 1 : -1);
        if (horiz) x += l;
        else y += l;
        horiz = !horiz;
        ctx.lineTo(x, y);
      }
      ctx.stroke();
      ctx.fillStyle = gs(255);
      disc(ctx, x, y, 3.5);
    }
    ctx.restore();
    return;
  }
  baseFill(ctx, mode, mode === "a" ? hexCss(tint) : mode === "h" ? 150 : mode === "r" ? 100 : 230);
  if (mode !== "m") noiseFill(ctx, 123, { scale: 2, alpha: mode === "a" ? 0.22 : 0.2 });
  // Brushed panel grain
  for (let i = 0; i < 700; i += 1) {
    const x = R() * S;
    const y = R() * S;
    const len = 20 + R() * 120;
    const light = R() > 0.5;
    if (mode === "a" || mode === "r") {
      ctx.fillStyle = mode === "a" ? gs(light ? 255 : 0, 0.04) : gs(light ? 40 : 200, 0.12);
      ctx.fillRect(x, y, len, 1);
    }
  }
  // Panel subdivisions
  for (let gy = 0; gy < 4; gy += 1) {
    for (let gx = 0; gx < 4; gx += 1) {
      const x0 = gx * 128;
      const y0 = gy * 128;
      const split = R();
      const rects = split < 0.33 ? [[x0, y0, 128, 128]] : split < 0.66 ? [[x0, y0, 128, 64], [x0, y0 + 64, 128, 64]] : [[x0, y0, 64, 128], [x0 + 64, y0, 64, 128]];
      for (const [x, y, w, h] of rects) {
        if (mode === "a") {
          ctx.strokeStyle = "rgba(0,0,0,0.7)";
          ctx.lineWidth = 3;
          ctx.strokeRect(x + 1.5, y + 1.5, w - 3, h - 3);
          ctx.strokeStyle = "rgba(255,255,255,0.18)";
          ctx.lineWidth = 1.5;
          ctx.strokeRect(x + 4, y + 4, w - 8, h - 8);
        } else if (mode === "h") {
          ctx.strokeStyle = gs(10);
          ctx.lineWidth = 4;
          ctx.strokeRect(x + 1.5, y + 1.5, w - 3, h - 3);
        } else if (mode === "r") {
          ctx.strokeStyle = gs(230);
          ctx.lineWidth = 3;
          ctx.strokeRect(x + 1.5, y + 1.5, w - 3, h - 3);
        }
        for (const [bx, by] of [[x + 9, y + 9], [x + w - 9, y + 9], [x + 9, y + h - 9], [x + w - 9, y + h - 9]]) {
          if (mode === "a") radial(ctx, bx - 1, by - 1, 4, [[0, "#cbd5e1"], [1, "#1f2937"]]);
          else if (mode === "h") radial(ctx, bx, by, 5, [[0, gs(255)], [1, gs(150)]]);
          else {
            ctx.fillStyle = mode === "r" ? gs(60) : gs(240);
            disc(ctx, bx, by, 4);
          }
        }
        // Oil grime drips from panel bottoms
        const drips = 2 + Math.floor(R() * 3);
        for (let d = 0; d < drips; d += 1) {
          const dx = x + 10 + R() * (w - 20);
          const len = 12 + R() * 40;
          if (mode === "a" || mode === "r" || mode === "m") {
            const g = ctx.createLinearGradient(0, y + h - 6, 0, y + h - 6 - len);
            const col = mode === "a" ? "8,8,6" : mode === "r" ? "240,240,240" : "120,120,120";
            g.addColorStop(0, `rgba(${col},${mode === "a" ? 0.55 : 0.6})`);
            g.addColorStop(1, `rgba(${col},0)`);
            ctx.fillStyle = g;
            ctx.fillRect(dx, y + h - 6 - len, 2 + R() * 3, len);
          } else {
            R();
          }
        }
      }
    }
  }
  // Hazard stripe band
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, 394, S, 34);
  ctx.clip();
  for (let x = -64; x < S + 64; x += 36) {
    ctx.beginPath();
    ctx.moveTo(x, 428);
    ctx.lineTo(x + 18, 428);
    ctx.lineTo(x + 52, 394);
    ctx.lineTo(x + 34, 394);
    ctx.closePath();
    ctx.fillStyle = mode === "a" ? "#e8b923" : mode === "h" ? gs(165) : mode === "r" ? gs(160) : gs(50);
    ctx.fill();
  }
  ctx.restore();
  if (mode === "a") {
    ctx.fillStyle = "rgba(0,0,0,0.25)";
    ctx.fillRect(0, 392, S, 2);
    ctx.fillRect(0, 428, S, 2);
  }
  if (mode !== "h") noiseFill(ctx, 125, { scale: 4, alpha: mode === "a" ? 0.35 : 0.3, op: mode === "a" ? "multiply" : "overlay", period: 2 });
  for (let i = 0; i < 160; i += 1) {
    const x = R() * S;
    const y = R() * S;
    const ang = R() * Math.PI;
    const len = 4 + R() * 22;
    if (mode === "a" || mode === "h") {
      ctx.strokeStyle = mode === "a" ? gs(255, 0.2) : gs(60, 0.6);
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + Math.cos(ang) * len, y + Math.sin(ang) * len);
      ctx.stroke();
    }
  }
}

export function getCyberAlloyMaterial(primaryHex = 0x475569, glowHex = 0x38bdf8) {
  const key = `alloy:${primaryHex}:${glowHex}`;
  if (MAT.has(key)) return MAT.get(key);
  const set = makeSet(`alloy:a:${primaryHex}`, "alloy:p", paintAlloy, { hex: primaryHex }, { emissive: true, keyE: "alloy:e" });
  const mat = pbr(key, { set, metalMask: true, roughness: 1, bumpScale: 0.8, emissive: glowHex, emissiveIntensity: 1.1, rim: 0.24, rimHex: mixHex(glowHex, 0xffffff, 0.6) });
  ANIMATED.push((t) => {
    mat.emissiveIntensity = 0.7 + 0.6 * (0.5 + 0.5 * Math.sin(t * 3.1));
  });
  return mat;
}

/* ------------------------------------------------------------------------- */
/* 9. Miniature bases (mossy cobblestone, grass tufts, scorched earth)        */
/* ------------------------------------------------------------------------- */

function paintBase(ctx, mode, P) {
  const R = rng(131 + P.style.length);
  if (P.style === "cobblestone") {
    if (mode === "e") return baseFill(ctx, mode, 0);
    baseFill(ctx, mode, mode === "a" ? "#3f392f" : mode === "h" ? 25 : mode === "r" ? 240 : 0);
    if (mode === "m") return;
    for (let gy = 0; gy < 9; gy += 1) {
      for (let gx = 0; gx < 9; gx += 1) {
        const x = (gx + 0.5) * (S / 9) + (R() - 0.5) * 18;
        const y = (gy + 0.5) * (S / 9) + (R() - 0.5) * 18;
        const rx = 21 + R() * 7;
        const ry = 18 + R() * 7;
        const rot = R() * Math.PI;
        const tone = 120 + R() * 70;
        wrapAt(x, y, rx + 4, (px, py) => {
          ctx.save();
          ctx.translate(px, py);
          ctx.rotate(rot);
          const g = ctx.createRadialGradient(-rx * 0.3, -ry * 0.35, 2, 0, 0, rx);
          if (mode === "a") {
            g.addColorStop(0, `rgb(${tone + 40},${tone + 34},${tone + 22})`);
            g.addColorStop(1, `rgb(${tone - 40},${tone - 44},${tone - 50})`);
          } else if (mode === "h") {
            g.addColorStop(0, gs(240));
            g.addColorStop(1, gs(110));
          } else {
            g.addColorStop(0, gs(150));
            g.addColorStop(1, gs(200));
          }
          ctx.fillStyle = g;
          ctx.beginPath();
          ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        });
      }
    }
    // Moss in the grout
    for (let i = 0; i < 380; i += 1) {
      const x = R() * S;
      const y = R() * S;
      const r = 3 + R() * 7;
      ctx.fillStyle = mode === "a" ? `rgba(${70 + R() * 30},${110 + R() * 40},${40 + R() * 20},0.55)` : mode === "h" ? gs(90, 0.5) : gs(250, 0.6);
      if (mode !== "a") {
        R();
        R();
        R();
      }
      disc(ctx, x, y, r);
    }
    noiseFill(ctx, 133, { scale: 1, alpha: 0.2 });
    return;
  }
  if (P.style === "grass") {
    if (mode === "e") return baseFill(ctx, mode, 0);
    baseFill(ctx, mode, mode === "a" ? "#4f7a2c" : mode === "h" ? 110 : mode === "r" ? 225 : 0);
    if (mode === "m") return;
    noiseFill(ctx, 137, { scale: 2, alpha: 0.3, period: 3 });
    for (let i = 0; i < 18; i += 1) {
      const x = R() * S;
      const y = R() * S;
      const r = 20 + R() * 40;
      wrapAt(x, y, r, (px, py) => {
        if (mode === "a") radial(ctx, px, py, r, [[0, "rgba(110,80,46,0.85)"], [1, "rgba(110,80,46,0)"]]);
        else if (mode === "h") radial(ctx, px, py, r, [[0, gs(60, 0.8)], [1, gs(60, 0)]]);
      });
    }
    for (let i = 0; i < 2600; i += 1) {
      const x = R() * S;
      const y = R() * S;
      const len = 5 + R() * 9;
      const lean = (R() - 0.5) * 6;
      const shade = R();
      ctx.strokeStyle =
        mode === "a" ? `rgba(${60 + shade * 90},${110 + shade * 90},${30 + shade * 30},0.85)` : mode === "h" ? gs(150 + shade * 100) : gs(200);
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + lean, y - len);
      ctx.stroke();
    }
    for (let i = 0; i < 40; i += 1) {
      const x = R() * S;
      const y = R() * S;
      const col = R() > 0.5 ? "#fef08a" : "#f8fafc";
      if (mode === "a") {
        ctx.fillStyle = col;
        disc(ctx, x, y, 2.4);
      }
    }
    return;
  }
  // Scorched earth with smouldering ember cracks
  baseFill(ctx, mode, mode === "a" ? "#2b2420" : mode === "h" ? 130 : mode === "r" ? 245 : 0);
  if (mode === "m") return;
  if (mode !== "e") {
    noiseFill(ctx, 139, { scale: 2, alpha: 0.35, period: 3 });
    for (let i = 0; i < 30; i += 1) {
      const x = R() * S;
      const y = R() * S;
      const r = 20 + R() * 50;
      wrapAt(x, y, r, (px, py) => {
        if (mode === "a") radial(ctx, px, py, r, [[0, "rgba(140,132,124,0.45)"], [1, "rgba(140,132,124,0)"]]);
      });
    }
  }
  const C = rng(141);
  ctx.save();
  ctx.lineCap = "round";
  for (let i = 0; i < 22; i += 1) {
    let x = C() * S;
    let y = C() * S;
    let ang = C() * Math.PI * 2;
    const w = 1.5 + C() * 3;
    const pts = [[x, y]];
    for (let s = 0; s < 9; s += 1) {
      ang += (C() - 0.5) * 1.3;
      const l = 10 + C() * 18;
      x += Math.cos(ang) * l;
      y += Math.sin(ang) * l;
      pts.push([x, y]);
    }
    for (const ox of [-S, 0, S]) {
      for (const oy of [-S, 0, S]) {
        ctx.beginPath();
        pts.forEach(([px, py], k) => (k ? ctx.lineTo(px + ox, py + oy) : ctx.moveTo(px + ox, py + oy)));
        if (mode === "e") {
          ctx.shadowBlur = 8;
          ctx.shadowColor = "#ff5a1f";
          ctx.strokeStyle = "#ff8a3d";
          ctx.lineWidth = w;
        } else {
          ctx.shadowBlur = 0;
          ctx.strokeStyle = mode === "a" ? "rgba(6,3,2,0.9)" : mode === "h" ? gs(10) : gs(255);
          ctx.lineWidth = w + 1.5;
        }
        ctx.stroke();
      }
    }
  }
  ctx.restore();
}

export function getMiniatureBaseMaterial(style = "grass") {
  const st = ["cobblestone", "grass", "scorched"].includes(style) ? style : "grass";
  const key = `base:${st}`;
  if (MAT.has(key)) return MAT.get(key);
  const scorched = st === "scorched";
  const set = makeSet(`base:a:${st}`, `base:p:${st}`, paintBase, { style: st }, { emissive: scorched });
  const mat = pbr(key, { set, roughness: 1, bumpScale: 1.0, emissive: scorched ? 0xff6a2a : 0x000000, emissiveIntensity: scorched ? 0.9 : 0, rim: 0.06 });
  if (scorched) {
    ANIMATED.push((t) => {
      mat.emissiveIntensity = 0.55 + 0.35 * Math.sin(t * 2.3) + 0.15 * Math.sin(t * 7.1);
    });
  }
  return mat;
}

/* ------------------------------------------------------------------------- */
/* 10. Glows, glass, weapon trails & hit flash                                */
/* ------------------------------------------------------------------------- */

export function getGlowMaterial(hex = 0x38bdf8, intensity = 2.0, pulse = 0) {
  const key = `glow:${hex}:${intensity}:${pulse}`;
  if (MAT.has(key)) return MAT.get(key);
  const set = makeSet("skin:a", "skin:p", paintSkin, {});
  const m = new THREE.MeshStandardMaterial({
    color: mixHex(hex, 0xffffff, 0.35),
    emissive: new THREE.Color(hex),
    emissiveIntensity: intensity,
    roughness: 0.25,
    metalness: 0.1,
    bumpMap: set.br,
    bumpScale: 0.2
  });
  if (pulse > 0) {
    ANIMATED.push((t) => {
      m.emissiveIntensity = intensity * (1 - pulse * 0.5 + pulse * 0.5 * Math.sin(t * 4.2 + hex * 0.0001));
    });
  }
  MAT.set(key, m);
  return m;
}

export function getGlassMaterial(hex = 0x67e8f9) {
  const key = `glass:${hex}`;
  if (MAT.has(key)) return MAT.get(key);
  const m = new THREE.MeshStandardMaterial({
    color: hex,
    roughness: 0.08,
    metalness: 0.2,
    transparent: true,
    opacity: 0.45,
    emissive: new THREE.Color(hex),
    emissiveIntensity: 0.35,
    depthWrite: false
  });
  MAT.set(key, m);
  return m;
}

export function getWeaponTrailMaterial(hex = 0xffffff) {
  const key = `trail:${hex}`;
  if (MAT.has(key)) return MAT.get(key);
  const m = new THREE.MeshBasicMaterial({
    color: new THREE.Color(hex).lerp(new THREE.Color(0xffffff), 0.45).multiplyScalar(1.6),
    transparent: true,
    opacity: 0.5,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide
  });
  MAT.set(key, m);
  return m;
}

export function getHitFlashMaterial() {
  if (MAT.has("hitFlash")) return MAT.get("hitFlash");
  // Keep luminance below UnrealBloom threshold (1.42) so hit flashes stay crisp without blinding bloom blowout.
  const m = new THREE.MeshBasicMaterial({ color: new THREE.Color(1.22, 1.12, 0.98) });
  MAT.set("hitFlash", m);
  return m;
}

const HALO_STYLES = {
  ally: { glow: "rgba(34, 197, 94, 0.36)", glowFade: "rgba(34, 197, 94, 0)", line: "#4ade80", core: "#dcfce7" },
  enemy: { glow: "rgba(244, 63, 94, 0.38)", glowFade: "rgba(244, 63, 94, 0)", line: "#fb7185", core: "#ffe4e6" },
  champion: { glow: "rgba(250, 204, 21, 0.40)", glowFade: "rgba(250, 204, 21, 0)", line: "#facc15", core: "#fef9c3" }
};

export function getGroundHaloMaterial(team = "ally") {
  const kind = HALO_STYLES[team] ? team : "ally";
  const key = `groundHalo:${kind}`;
  if (MAT.has(key)) return MAT.get(key);

  const H = 256;
  const cx = H / 2;
  const rRing = H * 0.435;
  const c = canvas(H);
  const ctx = c.getContext("2d");
  ctx.clearRect(0, 0, H, H);
  const st = HALO_STYLES[kind];

  // Soft outer/inner halo feather (center stays 100% transparent — no solid pad)
  const g = ctx.createRadialGradient(cx, cx, rRing - 16, cx, cx, rRing + 14);
  g.addColorStop(0, st.glowFade);
  g.addColorStop(0.42, st.glow);
  g.addColorStop(0.58, st.glow);
  g.addColorStop(1, st.glowFade);
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(cx, cx, rRing + 14, 0, Math.PI * 2);
  ctx.arc(cx, cx, rRing - 16, 0, Math.PI * 2, true);
  ctx.fill();

  // Subtle dark contrast under-stroke so the halo line reads on any bright or green terrain
  ctx.beginPath();
  ctx.arc(cx, cx, rRing, 0, Math.PI * 2);
  ctx.strokeStyle = "rgba(6, 10, 20, 0.42)";
  ctx.lineWidth = 7.5;
  ctx.stroke();

  // Crisp colored halo line + bright inner filament
  ctx.beginPath();
  ctx.arc(cx, cx, rRing, 0, Math.PI * 2);
  ctx.strokeStyle = st.line;
  ctx.lineWidth = 4.6;
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(cx, cx, rRing, 0, Math.PI * 2);
  ctx.strokeStyle = st.core;
  ctx.lineWidth = 1.8;
  ctx.stroke();

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = _aniso;
  tex.generateMipmaps = true;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.needsUpdate = true;

  const m = new THREE.MeshBasicMaterial({
    map: tex,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2
  });
  MAT.set(key, m);
  return m;
}

export function getCanopyMaterial(hex = 0xf43f5e) {
  return getHeraldicClothMaterial(hex, { layout: "plain", trim: "gold", side: THREE.DoubleSide });
}

/* ------------------------------------------------------------------------- */
/* Startup warm-up & per-frame animation                                       */
/* ------------------------------------------------------------------------- */

let _warmed = false;
export function initDefendMaterials() {
  if (_warmed || typeof document === "undefined") return;
  _warmed = true;
  getOsrsMetalMaterial("bronze");
  getOsrsMetalMaterial("black");
  getLeatherMaterial("brown");
  getLeatherMaterial("dark");
  getTimberMaterial("oak", "plank");
  getTimberMaterial("dark", "grain");
  getSkinMaterial();
  getHoofMaterial();
  getGroundHaloMaterial("ally");
  getGroundHaloMaterial("enemy");
}

export function updateMaterialAnimations(time = 0) {
  for (let i = 0; i < ANIMATED.length; i += 1) ANIMATED[i](time);
}
