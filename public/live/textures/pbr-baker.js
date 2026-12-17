// Procedural PBR Material, Sobel Normal Map & Equirectangular Studio Environment Baker
// Pre-bakes seamless albedo, tangent-space normal, roughness, emissive, and HDR-feel studio
// reflection maps on offscreen canvases once per session (zero external images, zero SVGs,
// zero emojis, and RGB channels clamped strictly to 8..252 so pure #000000/#FFFFFF never occur).

import { clamp, lerpHex, rgbToSafeHex } from "../render-kit/palettes.js?v=2";

const _pbrCache = new Map();
const _envCache = new Map();

function createOffscreen(w, h) {
  if (typeof document !== "undefined" && typeof document.createElement === "function") {
    const c = document.createElement("canvas");
    c.width = w;
    c.height = h;
    return c;
  }
  return null;
}

// Deterministic fast hash for repeatable procedural grain, stone mortar & wood fibers
function hash2(x, y, seed = 17) {
  const n = Math.sin(x * 127.1 + y * 311.7 + seed * 74.7) * 43758.5453123;
  return n - Math.floor(n);
}

function valueNoise(x, y, period = 16, seed = 17) {
  const xi = Math.floor(x);
  const yi = Math.floor(y);
  const xf = x - xi;
  const yf = y - yi;
  const u = xf * xf * (3 - 2 * xf);
  const v = yf * yf * (3 - 2 * yf);
  const x0 = ((xi % period) + period) % period;
  const y0 = ((yi % period) + period) % period;
  const x1 = (x0 + 1) % period;
  const y1 = (y0 + 1) % period;
  const a = hash2(x0, y0, seed);
  const b = hash2(x1, y0, seed);
  const c = hash2(x0, y1, seed);
  const d = hash2(x1, y1, seed);
  return (a * (1 - u) + b * u) * (1 - v) + (c * (1 - u) + d * u) * v;
}

function fbmTile(u, v, basePeriod = 8, octaves = 4, seed = 17) {
  let sum = 0;
  let amp = 0.5;
  let freq = basePeriod;
  let norm = 0;
  for (let i = 0; i < octaves; i += 1) {
    sum += valueNoise(u * freq, v * freq, freq, seed + i * 31) * amp;
    norm += amp;
    amp *= 0.5;
    freq *= 2;
  }
  return sum / Math.max(0.001, norm);
}

/**
 * Converts a scalar heightfield Float32Array (size x size, 0..1) into a seamless
 * tangent-space RGB normal map canvas + grayscale roughness map canvas.
 */
function bakeNormalAndRoughnessFromHeight(heightField, size, strength = 2.4, baseRough = 0.45, roughSpan = 0.32) {
  const normalCanvas = createOffscreen(size, size);
  const roughCanvas = createOffscreen(size, size);
  if (!normalCanvas || !roughCanvas) return { normalCanvas: null, roughCanvas: null };

  const nCtx = normalCanvas.getContext("2d");
  const rCtx = roughCanvas.getContext("2d");
  if (!nCtx || !rCtx || typeof nCtx.createImageData !== "function") {
    return { normalCanvas, roughCanvas };
  }

  const nImg = nCtx.createImageData(size, size);
  const rImg = rCtx.createImageData(size, size);
  const nData = nImg.data;
  const rData = rImg.data;

  const sampleH = (x, y) => {
    const wx = ((x % size) + size) % size;
    const wy = ((y % size) + size) % size;
    return heightField[wy * size + wx];
  };

  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      // 3x3 Sobel gradient for smooth high-craft bevels
      const tl = sampleH(x - 1, y - 1);
      const t = sampleH(x, y - 1);
      const tr = sampleH(x + 1, y - 1);
      const l = sampleH(x - 1, y);
      const c = sampleH(x, y);
      const r = sampleH(x + 1, y);
      const bl = sampleH(x - 1, y + 1);
      const b = sampleH(x, y + 1);
      const br = sampleH(x + 1, y + 1);

      const dX = (tr + 2 * r + br - (tl + 2 * l + bl)) * strength;
      const dY = (bl + 2 * b + br - (tl + 2 * t + tr)) * strength;
      const len = Math.hypot(dX, dY, 1) || 1;

      const nx = clamp(Math.round((-dX / len * 0.5 + 0.5) * 244 + 8), 8, 252);
      const ny = clamp(Math.round((-dY / len * 0.5 + 0.5) * 244 + 8), 8, 252);
      const nz = clamp(Math.round((1 / len * 0.5 + 0.5) * 244 + 8), 128, 252);

      const idx = (y * size + x) * 4;
      nData[idx] = nx;
      nData[idx + 1] = ny;
      nData[idx + 2] = nz;
      nData[idx + 3] = 255;

      const roughVal = clamp(Math.round((baseRough + (1 - c) * roughSpan) * 238 + 10), 10, 248);
      rData[idx] = roughVal;
      rData[idx + 1] = roughVal;
      rData[idx + 2] = roughVal;
      rData[idx + 3] = 255;
    }
  }

  nCtx.putImageData(nImg, 0, 0);
  rCtx.putImageData(rImg, 0, 0);
  return { normalCanvas, roughCanvas };
}

function parseHexChannels(hex) {
  const s = String(hex || "#384868").replace("#", "");
  const n = parseInt(s.slice(0, 6), 16) || 0x384868;
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

export const PBR_PRESET_SPECS = Object.freeze({
  brushed_steel: {
    baseHex: "#4b5a75",
    hiHex: "#9fb4d6",
    darkHex: "#20283b",
    metalness: 0.84,
    roughness: 0.27,
    normalStrength: 2.1
  },
  gilded_brass: {
    baseHex: "#b8842e",
    hiHex: "#f5d782",
    darkHex: "#543614",
    metalness: 0.88,
    roughness: 0.23,
    normalStrength: 2.3
  },
  chrome_mirror: {
    baseHex: "#8da2c2",
    hiHex: "#e3eefc",
    darkHex: "#324059",
    metalness: 0.93,
    roughness: 0.12,
    normalStrength: 1.4
  },
  varnished_oak: {
    baseHex: "#8a5229",
    hiHex: "#cc8c52",
    darkHex: "#3d2011",
    metalness: 0.06,
    roughness: 0.34,
    normalStrength: 2.0
  },
  carved_ashlar: {
    baseHex: "#666b80",
    hiHex: "#a2a8bf",
    darkHex: "#2c2f42",
    metalness: 0.04,
    roughness: 0.78,
    normalStrength: 3.4
  },
  obsidian_marble: {
    baseHex: "#1c233b",
    hiHex: "#6c87b8",
    darkHex: "#0f1324",
    metalness: 0.16,
    roughness: 0.15,
    normalStrength: 1.6
  },
  velvet_pleat: {
    baseHex: "#781d3b",
    hiHex: "#c9446c",
    darkHex: "#300d1e",
    metalness: 0.04,
    roughness: 0.70,
    normalStrength: 2.5
  },
  savanna_turf: {
    baseHex: "#4d8746",
    hiHex: "#96cc66",
    darkHex: "#264729",
    metalness: 0.03,
    roughness: 0.84,
    normalStrength: 2.6
  },
  holo_circuit: {
    baseHex: "#151d38",
    hiHex: "#28d4f0",
    darkHex: "#0d1024",
    metalness: 0.62,
    roughness: 0.22,
    normalStrength: 2.2
  }
});

/**
 * Pre-bakes (or retrieves from cache) a complete PBR canvas map set:
 * `{ albedoCanvas, normalCanvas, roughnessCanvas, emissiveCanvas, spec }`
 */
export function getBakedPbrCanvases(presetId = "brushed_steel", size = 128) {
  const key = `${presetId}:${size}`;
  if (_pbrCache.has(key)) return _pbrCache.get(key);

  const spec = PBR_PRESET_SPECS[presetId] || PBR_PRESET_SPECS.brushed_steel;
  const albedoCanvas = createOffscreen(size, size);
  const emissiveCanvas = presetId === "holo_circuit" ? createOffscreen(size, size) : null;
  const heightField = new Float32Array(size * size);

  if (albedoCanvas) {
    const aCtx = albedoCanvas.getContext("2d");
    const eCtx = emissiveCanvas ? emissiveCanvas.getContext("2d") : null;
    if (aCtx && typeof aCtx.createImageData === "function") {
      const aImg = aCtx.createImageData(size, size);
      const eImg = eCtx ? eCtx.createImageData(size, size) : null;
      const [br, bg, bb] = parseHexChannels(spec.baseHex);
      const [hr, hg, hb] = parseHexChannels(spec.hiHex);
      const [dr, dg, db] = parseHexChannels(spec.darkHex);

      for (let y = 0; y < size; y += 1) {
        const v = y / size;
        for (let x = 0; x < size; x += 1) {
          const u = x / size;
          let h = 0.5;
          let emissive = 0;

          if (presetId === "brushed_steel" || presetId === "gilded_brass" || presetId === "chrome_mirror") {
            const streak = fbmTile(u * 0.25, v * 5.0, 8, 3, 21);
            const panelEdge =
              x < 3 || y < 3 || x > size - 4 || y > size - 4 || Math.abs(x - size * 0.5) < 1.5 ? 0.18 : 0.68;
            // Corner rivets
            const rx = Math.min(Math.abs(x - 10), Math.abs(x - (size - 10)));
            const ry = Math.min(Math.abs(y - 10), Math.abs(y - (size - 10)));
            const rivetDist = Math.hypot(rx, ry);
            const rivet = rivetDist < 4.2 ? 0.92 - rivetDist * 0.08 : 0;
            h = rivet > 0 ? rivet : clamp(panelEdge + (streak - 0.5) * 0.26, 0.08, 0.95);
          } else if (presetId === "varnished_oak") {
            const warp = fbmTile(u, v, 4, 3, 41) * 0.35;
            const grain = 0.5 + 0.5 * Math.sin((u * 7 + warp) * Math.PI * 2);
            const plankJoint = y % Math.floor(size / 3) < 2 || (x + Math.floor(y / (size / 3)) * 37) % size < 2;
            h = plankJoint ? 0.14 : clamp(0.38 + grain * 0.46, 0.1, 0.95);
          } else if (presetId === "carved_ashlar") {
            const row = Math.floor(v * 4);
            const stagU = (u + (row % 2) * 0.5) % 1;
            const bx = (stagU * 2) % 1;
            const by = (v * 4) % 1;
            const mortar = bx < 0.06 || bx > 0.94 || by < 0.08 || by > 0.92;
            const rock = fbmTile(u, v, 8, 4, 73);
            h = mortar ? 0.12 : clamp(0.45 + (rock - 0.5) * 0.5, 0.15, 0.96);
          } else if (presetId === "obsidian_marble") {
            const n = fbmTile(u, v, 6, 4, 89);
            const vein = Math.pow(Math.max(0, 1 - Math.abs(Math.sin((u * 2 + v * 1.5 + n * 1.8) * Math.PI))), 5);
            h = clamp(0.28 + n * 0.25 + vein * 0.48, 0.08, 0.96);
          } else if (presetId === "velvet_pleat") {
            const pleat = 0.5 + 0.5 * Math.cos(u * Math.PI * 10);
            const weave = fbmTile(u, v, 16, 2, 105) * 0.14;
            h = clamp(0.24 + pleat * 0.62 + weave, 0.1, 0.94);
          } else if (presetId === "savanna_turf") {
            const blades = fbmTile(u, v, 12, 4, 131);
            h = clamp(0.32 + blades * 0.58, 0.12, 0.95);
          } else if (presetId === "holo_circuit") {
            const gx = (x % 16) === 0;
            const gy = (y % 16) === 0;
            const node = Math.hypot((x % 32) - 16, (y % 32) - 16) < 3.4;
            emissive = node ? 0.95 : gx || gy ? 0.58 : 0.03;
            h = node ? 0.88 : gx || gy ? 0.64 : 0.34;
          }

          heightField[y * size + x] = h;
          const idx = (y * size + x) * 4;
          let r;
          let g;
          let b;
          if (h < 0.5) {
            const k = h * 2;
            r = dr + (br - dr) * k;
            g = dg + (bg - dg) * k;
            b = db + (bb - db) * k;
          } else {
            const k = (h - 0.5) * 2;
            r = br + (hr - br) * k;
            g = bg + (hg - bg) * k;
            b = bb + (hb - bb) * k;
          }
          aImg.data[idx] = clamp(Math.round(r), 8, 252);
          aImg.data[idx + 1] = clamp(Math.round(g), 8, 252);
          aImg.data[idx + 2] = clamp(Math.round(b), 8, 252);
          aImg.data[idx + 3] = 255;

          if (eImg) {
            eImg.data[idx] = clamp(Math.round(hr * emissive), 8, 252);
            eImg.data[idx + 1] = clamp(Math.round(hg * emissive), 8, 252);
            eImg.data[idx + 2] = clamp(Math.round(hb * emissive), 8, 252);
            eImg.data[idx + 3] = 255;
          }
        }
      }
      aCtx.putImageData(aImg, 0, 0);
      if (eCtx && eImg) eCtx.putImageData(eImg, 0, 0);
    }
  }

  const { normalCanvas, roughCanvas } = bakeNormalAndRoughnessFromHeight(
    heightField,
    size,
    spec.normalStrength,
    spec.roughness,
    0.28
  );

  const entry = {
    albedoCanvas,
    normalCanvas,
    roughnessCanvas: roughCanvas,
    emissiveCanvas,
    spec
  };
  _pbrCache.set(key, entry);
  return entry;
}

const ENV_PRESETS = Object.freeze({
  studio_gilded: {
    zenith: "#161d3b",
    horizon: "#4a3869",
    ground: "#1a1426",
    lights: [
      { u: 0.22, v: 0.26, rx: 0.11, ry: 0.08, col: "#fae5a5" },
      { u: 0.76, v: 0.28, rx: 0.10, ry: 0.08, col: "#9ee8ff" },
      { u: 0.50, v: 0.18, rx: 0.16, ry: 0.06, col: "#f7c873" }
    ]
  },
  cyber_twilight: {
    zenith: "#0e102e",
    horizon: "#3a2166",
    ground: "#120d26",
    lights: [
      { u: 0.20, v: 0.34, rx: 0.14, ry: 0.07, col: "#24d8f2" },
      { u: 0.80, v: 0.34, rx: 0.14, ry: 0.07, col: "#f23d91" },
      { u: 0.50, v: 0.22, rx: 0.12, ry: 0.06, col: "#fae27a" }
    ]
  },
  golden_savanna: {
    zenith: "#26538c",
    horizon: "#f2a65a",
    ground: "#4f3822",
    lights: [
      { u: 0.35, v: 0.32, rx: 0.16, ry: 0.10, col: "#fae8b4" },
      { u: 0.72, v: 0.26, rx: 0.12, ry: 0.08, col: "#9fd8f5" }
    ]
  },
  industrial_foundry: {
    zenith: "#151d2e",
    horizon: "#384661",
    ground: "#3b1b14",
    lights: [
      { u: 0.28, v: 0.22, rx: 0.12, ry: 0.06, col: "#b5dcf7" },
      { u: 0.68, v: 0.68, rx: 0.18, ry: 0.10, col: "#f58d3d" },
      { u: 0.50, v: 0.26, rx: 0.14, ry: 0.05, col: "#f7dfb0" }
    ]
  }
});

/**
 * Generates a 256x128 equirectangular studio/sky lighting canvas for Three.js PMREMGenerator
 * so metallic, clearcoat, brass, chrome, and marble 3D surfaces catch authentic specular highlights.
 */
export function getBakedEquirectEnvCanvas(envPresetId = "studio_gilded") {
  if (_envCache.has(envPresetId)) return _envCache.get(envPresetId);
  const preset = ENV_PRESETS[envPresetId] || ENV_PRESETS.studio_gilded;
  const w = 256;
  const h = 128;
  const c = createOffscreen(w, h);
  if (c) {
    const ctx = c.getContext("2d");
    if (ctx) {
      const grad = ctx.createLinearGradient(0, 0, 0, h);
      grad.addColorStop(0, preset.zenith);
      grad.addColorStop(0.48, preset.horizon);
      grad.addColorStop(0.54, lerpHex(preset.horizon, preset.ground, 0.35));
      grad.addColorStop(1, preset.ground);
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);

      // Bright softbox reflection cards for crisp specular rim bands
      for (const l of preset.lights) {
        const cx = l.u * w;
        const cy = l.v * h;
        const rMax = Math.max(l.rx * w, l.ry * h);
        const rg = ctx.createRadialGradient(cx, cy, 1, cx, cy, rMax);
        rg.addColorStop(0, l.col);
        rg.addColorStop(0.45, lerpHex(l.col, preset.horizon, 0.4));
        rg.addColorStop(1, "rgba(20, 24, 42, 0)");
        ctx.fillStyle = rg;
        ctx.beginPath();
        ctx.arc(cx, cy, rMax, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }
  _envCache.set(envPresetId, c);
  return c;
}

/**
 * Builds a Three.js MeshStandardMaterial or MeshPhysicalMaterial wired to cached PBR maps.
 * Tracks created CanvasTextures in `disposables` so `dispose()` frees GPU memory cleanly.
 */
export function buildThreePbrMaterial(THREE, presetId, opts = {}, disposables = []) {
  const maps = getBakedPbrCanvases(presetId, opts.size || 128);
  const repeatX = opts.repeatX || 2;
  const repeatY = opts.repeatY || 2;

  const makeTex = (cvs, isColor = false) => {
    if (!cvs) return null;
    const tex = new THREE.CanvasTexture(cvs);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeatX, repeatY);
    if (isColor && THREE.SRGBColorSpace) {
      tex.colorSpace = THREE.SRGBColorSpace;
    }
    tex.needsUpdate = true;
    disposables.push(tex);
    return tex;
  };

  const matParams = {
    color: opts.tint || rgbToSafeHex(238, 240, 246),
    map: makeTex(maps.albedoCanvas, true),
    normalMap: makeTex(maps.normalCanvas, false),
    roughnessMap: makeTex(maps.roughnessCanvas, false),
    metalness: opts.metalness ?? maps.spec.metalness,
    roughness: opts.roughness ?? maps.spec.roughness,
    envMapIntensity: opts.envMapIntensity ?? 1.3
  };

  if (maps.emissiveCanvas || opts.emissive) {
    matParams.emissive = new THREE.Color(opts.emissive || maps.spec.hiHex);
    matParams.emissiveIntensity = opts.emissiveIntensity ?? 0.85;
    if (maps.emissiveCanvas) {
      matParams.emissiveMap = makeTex(maps.emissiveCanvas, true);
    }
  }

  let mat;
  if (opts.clearcoat && THREE.MeshPhysicalMaterial) {
    mat = new THREE.MeshPhysicalMaterial({
      ...matParams,
      clearcoat: opts.clearcoat,
      clearcoatRoughness: opts.clearcoatRoughness ?? 0.16
    });
  } else {
    mat = new THREE.MeshStandardMaterial(matParams);
  }

  if (mat.normalScale && opts.normalScale) {
    mat.normalScale.set(opts.normalScale, opts.normalScale);
  }
  disposables.push(mat);
  return mat;
}
