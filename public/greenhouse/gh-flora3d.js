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
    bakeSet("brass", (u, v, n1, n2) => {
      const streak = n1(u * 0.4, v * 9) * 0.6 + n2(u * 2, v * 22) * 0.4;
      const patina = fbm(n2, u * 0.5, v * 0.5, 3);
      const k = 0.78 + streak * 0.3;
      const p = Math.max(0, patina - 0.68) * 2.2;
      return [
        (196 * k) * (1 - p) + 92 * p,
        (152 * k) * (1 - p) + 140 * p,
        (72 * k) * (1 - p) + 110 * p,
        0.5 + streak * 0.12,
        0.28 + streak * 0.18 + p * 0.3
      ];
    }),
  iron: () =>
    bakeSet(
      "iron",
      (u, v, n1, n2) => {
        const f = fbm(n1, u * 0.6, v * 0.6, 4);
        const rust = Math.max(0, fbm(n2, u * 0.35, v * 0.35, 3) - 0.62) * 2.4;
        return [34 + f * 22 + rust * 90, 37 + f * 20 + rust * 42, 42 + f * 20 + rust * 18, 0.45 + f * 0.15 - rust * 0.1, 0.55 + f * 0.2 + rust * 0.2];
      },
      (d, b, r, s) => {
        // Rivet rows along both edges + seam plates
        const step = s / 8;
        for (const ctx of [d, b, r]) ctx.save();
        for (let i = 0; i < 8; i += 1) {
          for (const yy of [s * 0.12, s * 0.88]) {
            const xx = i * step + step / 2;
            const gd = d.createRadialGradient(xx - 2, yy - 2, 1, xx, yy, 7);
            gd.addColorStop(0, "#8f969e");
            gd.addColorStop(1, "#1b1e22");
            d.fillStyle = gd;
            d.beginPath();
            d.arc(xx, yy, 6, 0, Math.PI * 2);
            d.fill();
            const gb = b.createRadialGradient(xx, yy, 0, xx, yy, 7);
            gb.addColorStop(0, "#ffffff");
            gb.addColorStop(1, "#777777");
            b.fillStyle = gb;
            b.beginPath();
            b.arc(xx, yy, 6.5, 0, Math.PI * 2);
            b.fill();
            r.fillStyle = "#555";
            r.beginPath();
            r.arc(xx, yy, 6, 0, Math.PI * 2);
            r.fill();
          }
        }
        d.strokeStyle = "rgba(0,0,0,0.55)";
        b.strokeStyle = "#333";
        for (const ctx of [d, b]) {
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(0, s * 0.22);
          ctx.lineTo(s, s * 0.22);
          ctx.moveTo(0, s * 0.78);
          ctx.lineTo(s, s * 0.78);
          ctx.stroke();
        }
        for (const ctx of [d, b, r]) ctx.restore();
      }
    ),
  terracotta: () =>
    bakeSet("terracotta", (u, v, n1, n2) => {
      const f = fbm(n1, u * 0.8, v * 0.8, 4);
      const bloom = Math.max(0, fbm(n2, u * 0.4, v * 0.6, 3) - 0.6) * 2;
      const ring = Math.sin(v * 9 + f * 2) * 0.04;
      return [
        172 + f * 34 + bloom * 60 + ring * 200,
        86 + f * 22 + bloom * 80,
        54 + f * 14 + bloom * 80,
        0.5 + f * 0.25 + ring,
        0.82 + f * 0.12
      ];
    }),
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
        const f = fbm(n1, u * 1.5, v * 1.5, 4);
        const clump = n2(u * 4, v * 4);
        return [46 + f * 34, 31 + f * 22, 22 + f * 14, 0.3 + f * 0.4 + clump * 0.2, 0.9 + clump * 0.1];
      },
      (d, b, r, s) => {
        const rng = makeRng(99);
        for (let i = 0; i < 260; i += 1) {
          const x = rng() * s;
          const y = rng() * s;
          const rad = 0.8 + rng() * 2.2;
          d.fillStyle = rng() < 0.85 ? "rgba(236,232,222,0.92)" : "rgba(140,170,90,0.9)";
          d.beginPath();
          d.arc(x, y, rad, 0, Math.PI * 2);
          d.fill();
          b.fillStyle = "#fff";
          b.beginPath();
          b.arc(x, y, rad, 0, Math.PI * 2);
          b.fill();
          r.fillStyle = "#bbb";
          r.beginPath();
          r.arc(x, y, rad, 0, Math.PI * 2);
          r.fill();
        }
      }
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
  tile: () =>
    bakeSet(
      "tile",
      (u, v, n1) => {
        const f = n1(u * 3, v * 3);
        return [206 + f * 20, 192 + f * 18, 160 + f * 16, 0.6, 0.45 + f * 0.1];
      },
      (d, b, r, s) => {
        // Victorian encaustic tile: terracotta diamonds with teal stars on a cream field
        const n = 4;
        const c = s / n;
        for (let i = 0; i < n; i += 1) {
          for (let j = 0; j < n; j += 1) {
            const x = i * c;
            const y = j * c;
            d.fillStyle = (i + j) % 2 ? "#9a3f24" : "#1f5d5a";
            d.beginPath();
            d.moveTo(x + c / 2, y + 4);
            d.lineTo(x + c - 4, y + c / 2);
            d.lineTo(x + c / 2, y + c - 4);
            d.lineTo(x + 4, y + c / 2);
            d.closePath();
            d.fill();
            d.fillStyle = "#e9d9b0";
            d.beginPath();
            d.arc(x + c / 2, y + c / 2, c * 0.12, 0, Math.PI * 2);
            d.fill();
            d.strokeStyle = "rgba(40,30,20,0.6)";
            d.lineWidth = 2;
            d.strokeRect(x + 1, y + 1, c - 2, c - 2);
            b.strokeStyle = "#222";
            b.lineWidth = 3;
            b.strokeRect(x + 1, y + 1, c - 2, c - 2);
          }
        }
      }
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
  brass: { metalness: 0.92, roughness: 1, bumpScale: 0.6 },
  iron: { metalness: 0.62, roughness: 1, bumpScale: 1.4 },
  terracotta: { metalness: 0, roughness: 1, bumpScale: 1.2 },
  teak: { metalness: 0.02, roughness: 1, bumpScale: 0.8 },
  soil: { metalness: 0, roughness: 1, bumpScale: 1.8 },
  stone: { metalness: 0, roughness: 1, bumpScale: 1.6 },
  tile: { metalness: 0.05, roughness: 1, bumpScale: 0.8 }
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
  const mat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(tintHex),
    metalness: 0.15,
    roughness: 0.04,
    transparent: true,
    opacity,
    depthWrite: false,
    side: THREE.DoubleSide,
    envMapIntensity: 1.6
  });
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

/* Vein + petal detail maps (multiplied by vertex colors) */
let veinTex = null;
let petalTex = null;
function getVeinTexture() {
  if (veinTex) return veinTex;
  const c = createCanvas(128, 256);
  const x = c.getContext("2d");
  const g = x.createLinearGradient(0, 0, 128, 0);
  g.addColorStop(0, "#c9d6c4");
  g.addColorStop(0.5, "#ffffff");
  g.addColorStop(1, "#c9d6c4");
  x.fillStyle = g;
  x.fillRect(0, 0, 128, 256);
  x.strokeStyle = "rgba(255,255,240,0.95)";
  x.lineWidth = 4;
  x.beginPath();
  x.moveTo(64, 256);
  x.lineTo(64, 0);
  x.stroke();
  x.lineWidth = 1.6;
  x.strokeStyle = "rgba(255,255,235,0.7)";
  for (let i = 0; i < 10; i += 1) {
    const y = 240 - i * 24;
    x.beginPath();
    x.moveTo(64, y);
    x.quadraticCurveTo(40, y - 12, 4, y - 30);
    x.moveTo(64, y);
    x.quadraticCurveTo(88, y - 12, 124, y - 30);
    x.stroke();
  }
  veinTex = canvasTexture(c);
  veinTex.wrapS = veinTex.wrapT = THREE.ClampToEdgeWrapping;
  return veinTex;
}
function getPetalTexture() {
  if (petalTex) return petalTex;
  const c = createCanvas(128, 128);
  const x = c.getContext("2d");
  x.fillStyle = "#ffffff";
  x.fillRect(0, 0, 128, 128);
  x.strokeStyle = "rgba(0,0,0,0.07)";
  x.lineWidth = 1.2;
  for (let i = 0; i < 14; i += 1) {
    const xx = 64 + (i - 7) * 7;
    x.beginPath();
    x.moveTo(64, 128);
    x.quadraticCurveTo(xx, 70, xx * 1.1 - 6, 0);
    x.stroke();
  }
  const g = x.createLinearGradient(0, 128, 0, 0);
  g.addColorStop(0, "rgba(255,255,255,0)");
  g.addColorStop(1, "rgba(255,255,255,0.35)");
  x.fillStyle = g;
  x.fillRect(0, 0, 128, 128);
  petalTex = canvasTexture(c);
  petalTex.wrapS = petalTex.wrapT = THREE.ClampToEdgeWrapping;
  return petalTex;
}

/* ========================================================================= */
/* Shared plant materials                                                    */
/* ========================================================================= */

const MAT = {};
function plantMaterials() {
  if (MAT.leaf) return MAT;
  MAT.leaf = new THREE.MeshStandardMaterial({ vertexColors: true, map: getVeinTexture(), roughness: 0.62, metalness: 0, side: THREE.DoubleSide });
  MAT.petal = new THREE.MeshStandardMaterial({ vertexColors: true, map: getPetalTexture(), roughness: 0.48, metalness: 0, side: THREE.DoubleSide });
  MAT.stamen = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.4, emissive: new THREE.Color("#ffcf5a"), emissiveIntensity: 0.55 });
  return MAT;
}
const glowMats = new Map();
function glowMaterial(hex) {
  if (glowMats.has(hex)) return glowMats.get(hex);
  const m = new THREE.MeshStandardMaterial({
    vertexColors: true,
    map: getPetalTexture(),
    roughness: 0.4,
    emissive: new THREE.Color(hex),
    emissiveIntensity: 0.85,
    side: THREE.DoubleSide
  });
  glowMats.set(hex, m);
  return m;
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
  PROTO.petalRound = makeBlade({ width: 0.62, cup: 0.2, curl: 0.08, profile: "round" });
  PROTO.petalPoint = makeBlade({ width: 0.42, cup: 0.14, curl: 0.12, profile: "point" });
  PROTO.petalRay = makeBlade({ width: 0.17, cup: 0.06, curl: 0.06, profile: "ray", segU: 2 });
  PROTO.petalBell = makeBlade({ width: 0.7, cup: 0.32, curl: 0.2, profile: "round" });
  PROTO.leaf = makeBlade({ width: 0.48, cup: 0.04, curl: 0.2, fold: 0.1, profile: "leaf" });
  PROTO.heart = makeBlade({ width: 0.62, cup: 0.05, curl: 0.15, fold: 0.06, profile: "heart" });
  PROTO.blade = makeBlade({ width: 0.12, cup: 0.02, curl: 0.35, fold: 0.04, profile: "point", segU: 2 });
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
  for (let i = 0; i < n; i += 1) {
    const a = (i / n) * Math.PI * 2;
    const x = Math.cos(a) * r;
    const z = Math.sin(a) * r;
    add(bk.stamen, P.sphere, M.clone().multiply(TRS(x, h, z, 0, 0, 0, 0.011)), col, col);
  }
}

/** Generic flower head; M is the head frame (+Y = facing). */
function flower(ctx, bk, M, size, kind = ctx.sp.shape) {
  if (ctx.bud) {
    bud(ctx, bk, M, size);
    return;
  }
  const P = protos();
  const { pri, sec, stamen } = ctx.c;
  const rng = ctx.rng;
  const n = Math.max(4, ctx.sp.petalCount || 6);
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
  for (const [name, g] of Object.entries(geo.base)) sway.add(new THREE.Mesh(g, materialForBucket(name, species)));
  for (const [name, g] of Object.entries(geo.head)) headPivot.add(new THREE.Mesh(g, materialForBucket(name, species)));
  sway.add(headPivot);
  group.add(sway);
  group.userData.plant = {
    speciesId: species.id,
    stage: st,
    wilted,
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

/** Per-frame breeze sway, tend wobble and droop. dt in seconds. */
export function updatePlant(group, t, { health = 100, water = 100, wobble = 0, dt = 0.016, wind = 1 } = {}) {
  const ud = group && group.userData && group.userData.plant;
  if (!ud) return;
  if (wobble > ud.wobble) ud.wobble = wobble;
  const wilting = Number(health) < 40 || Number(water) <= 0;
  const target = wilting ? 0.35 : 0;
  ud.droop += (target - ud.droop) * Math.min(1, dt * 2);
  const amp = 0.035 * wind;
  const sw = Math.sin(t * 1.3 + ud.phase) * amp + Math.sin(t * 2.3 + ud.phase * 1.7) * amp * 0.4;
  ud.sway.rotation.z = sw;
  ud.sway.rotation.x = sw * 0.5 + ud.droop * 0.35;
  ud.headPivot.rotation.x = ud.droop * 0.9 + sw * 0.9;
  ud.headPivot.rotation.z = sw * 0.6;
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
  const pts = [
    [0.0, 0.0], [0.2, 0.0], [0.215, 0.02], [0.27, 0.3], [0.315, 0.31], [0.322, 0.4], [0.3, 0.41], [0.29, 0.36], [0.0, 0.355]
  ].map(([x, y]) => new THREE.Vector2(x, y));
  VGEO.pot = new THREE.LatheGeometry(pts, 22);
  VGEO.potSoil = new THREE.CircleGeometry(0.288, 22).rotateX(-Math.PI / 2).translate(0, 0.36, 0);
  VGEO.jarBase = new THREE.CylinderGeometry(0.42, 0.45, 0.1, 6).translate(0, 0.05, 0);
  VGEO.jarGlass = new THREE.CylinderGeometry(0.39, 0.39, 0.82, 6, 1, true).translate(0, 0.51, 0);
  VGEO.jarRoof = new THREE.ConeGeometry(0.41, 0.32, 6, 1, true).translate(0, 1.08, 0);
  const frameSrc = new THREE.CylinderGeometry(0.39, 0.39, 0.82, 6, 1).translate(0, 0.51, 0);
  VGEO.jarFrame = new THREE.EdgesGeometry(frameSrc, 1);
  frameSrc.dispose();
  const roofSrc = new THREE.ConeGeometry(0.41, 0.32, 6, 1).translate(0, 1.08, 0);
  VGEO.jarRoofFrame = new THREE.EdgesGeometry(roofSrc, 1);
  roofSrc.dispose();
  VGEO.finial = new THREE.SphereGeometry(0.035, 10, 8).translate(0, 1.26, 0);
  VGEO.jarSoil = new THREE.CircleGeometry(0.37, 6).rotateX(-Math.PI / 2).translate(0, 0.105, 0);
  VGEO.orb = new THREE.SphereGeometry(0.36, 22, 14, 0, Math.PI * 2, 0.72, Math.PI - 0.72).translate(0, 0.4, 0);
  VGEO.orbRim = new THREE.TorusGeometry(0.236, 0.016, 8, 28).rotateX(Math.PI / 2).translate(0, 0.4 + 0.36 * Math.cos(0.72), 0);
  VGEO.orbCradle = new THREE.TorusGeometry(0.3, 0.014, 8, 28).rotateX(Math.PI / 2).translate(0, 0.26, 0);
  VGEO.orbLeg = new THREE.CylinderGeometry(0.01, 0.012, 0.3, 6).translate(0, 0.15, 0);
  VGEO.orbBase = new THREE.CylinderGeometry(0.2, 0.24, 0.04, 18).translate(0, 0.02, 0);
  VGEO.orbSoil = new THREE.CircleGeometry(0.29, 18).rotateX(-Math.PI / 2).translate(0, 0.18, 0);
  VGEO.crystal = new THREE.OctahedronGeometry(0.045, 0);
  return VGEO;
}

const VESSEL_INFO = {
  terracotta: { soilY: 0.36, plantScale: 1.0 },
  wardian: { soilY: 0.11, plantScale: 0.74 },
  orb: { soilY: 0.18, plantScale: 0.8 }
};

let lineBrass = null;
let crystalMat = null;

/** Build a vessel group. Returns { group, soilY, plantScale, type }. */
export function buildVessel(type = "terracotta", { tintHex = "#e8f6ff", glowHex = "#7cf7ff" } = {}) {
  const G = vesselGeos();
  const t = VESSEL_INFO[type] ? type : "terracotta";
  const group = new THREE.Group();
  group.name = `vessel-${t}`;
  const soil = getSurfaceMaterial("soil");
  if (t === "terracotta") {
    const pot = new THREE.Mesh(G.pot, getSurfaceMaterial("terracotta", 1, { side: THREE.DoubleSide }));
    pot.castShadow = true;
    group.add(pot, new THREE.Mesh(G.potSoil, soil));
  } else if (t === "wardian") {
    if (!lineBrass) lineBrass = new THREE.LineBasicMaterial({ color: 0xc9a24a });
    const base = new THREE.Mesh(G.jarBase, getSurfaceMaterial("brass"));
    base.castShadow = true;
    const glass = new THREE.Mesh(G.jarGlass, getGlassMaterial(tintHex, 0.2));
    const roof = new THREE.Mesh(G.jarRoof, getGlassMaterial(tintHex, 0.24));
    glass.renderOrder = 2;
    roof.renderOrder = 2;
    group.add(base, glass, roof, new THREE.LineSegments(G.jarFrame, lineBrass), new THREE.LineSegments(G.jarRoofFrame, lineBrass), new THREE.Mesh(G.finial, getSurfaceMaterial("brass")), new THREE.Mesh(G.jarSoil, soil));
  } else {
    if (!crystalMat) crystalMat = new THREE.MeshStandardMaterial({ color: 0xbff8ff, emissive: new THREE.Color(glowHex), emissiveIntensity: 1.2, roughness: 0.2, metalness: 0.1 });
    const brass = getSurfaceMaterial("brass");
    const orb = new THREE.Mesh(G.orb, getGlassMaterial("#cfe9ff", 0.22));
    orb.renderOrder = 2;
    group.add(orb, new THREE.Mesh(G.orbRim, brass), new THREE.Mesh(G.orbCradle, brass), new THREE.Mesh(G.orbBase, brass), new THREE.Mesh(G.orbSoil, soil));
    for (let i = 0; i < 3; i += 1) {
      const a = (i / 3) * Math.PI * 2;
      const leg = new THREE.Mesh(G.orbLeg, brass);
      leg.position.set(Math.cos(a) * 0.22, 0, Math.sin(a) * 0.22);
      leg.rotation.z = Math.cos(a) * -0.25;
      leg.rotation.x = Math.sin(a) * 0.25;
      group.add(leg);
    }
    for (let i = 0; i < 4; i += 1) {
      const a = i * 1.7;
      const cr = new THREE.Mesh(G.crystal, crystalMat);
      cr.position.set(Math.cos(a) * 0.17, 0.21, Math.sin(a) * 0.17);
      cr.scale.set(0.8, 1.5 + (i % 2) * 0.6, 0.8);
      cr.rotation.z = (i - 1.5) * 0.25;
      group.add(cr);
    }
  }
  return { group, type: t, ...VESSEL_INFO[t] };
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
