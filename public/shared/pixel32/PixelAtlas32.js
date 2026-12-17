// PixelAtlas32 — Shared HD-2D 32-Bit Procedural Pixel Bakery
// Pre-bakes 48-64 color hue-shifted campaign ramps, seamless 16x16 & 32x32 textured tiles,
// 4x4 Bayer dithering bands, and 6-12 frame articulated boss & student sprite sheets into
// offscreen canvases once at startup (zero per-frame getImageData loops).
// Strictly ZERO SVG elements, ZERO Unicode emojis, and ZERO pure black/white shading ramps.

const BAYER_4X4 = Object.freeze([
  Object.freeze([0, 8, 2, 10]),
  Object.freeze([12, 4, 14, 6]),
  Object.freeze([3, 11, 1, 9]),
  Object.freeze([15, 7, 13, 5])
]);

// Master 64-Color Hue-Shifted Pixel Palette
// Shadows shift cool toward deep indigo/plum/abyssal teal; highlights shift warm toward ivory/amber/ice cyan.
// Chromatic 1px outline ink uses #0d0b1c; peak highlights use #fdf6e2 / #fff0a6 / #dff8ff.
export const PALETTE_64 = Object.freeze({
  ".": null,
  K: "#0d0b1c", // 1px chromatic violet-obsidian ink
  k: "#141028", // secondary deep plum-indigo ink
  D: "#17142e", // deep indigo shadow
  d: "#1e1a3a", // twilight slate shadow
  S: "#252947", // cool armor shadow
  s: "#30375c", // forged iron shadow-mid
  M: "#3f4a73", // brushed steel mid
  m: "#53628f", // weathered steel light-mid
  L: "#6f80ab", // cool steel highlight
  l: "#93a5cf", // silver-blue bevel
  I: "#cfe2f5", // ice-silver rim
  W: "#fdf6e2", // warm ivory cream peak highlight

  // Crimson / Magma / Banquet Velvet Ramp (52+ campaign colors)
  r: "#2e0b1f",
  R: "#5e1130",
  c: "#8f183d",
  C: "#c9244d",
  F: "#f25774",
  f: "#ff96a8",

  // Amber / Furnace / Brass / Kowloon Gold Ramp
  o: "#451912",
  O: "#7a2c16",
  a: "#b84718",
  A: "#eb7823",
  g: "#593014",
  G: "#99571b",
  Y: "#dba021",
  y: "#f7cc45",
  u: "#fff0a6",

  // Emerald / Jade / Moss / Medic Ramp
  e: "#0b2e2d",
  E: "#115449",
  J: "#198768",
  j: "#2ec489",
  q: "#8cf0b6",

  // Cobalt / Storm Indigo / Neon Cyan / Tank Ramp
  b: "#111b45",
  B: "#1c388c",
  U: "#2f64cf",
  T: "#1289b5",
  t: "#2ec9eb",
  i: "#8cf2ff",
  x: "#dff8ff",

  // Amethyst / Rift / Twilight Violet Ramp
  p: "#221047",
  P: "#461e8c",
  V: "#793ad4",
  v: "#b37afa",
  z: "#e5c7ff",

  // Sepia / Timber / Kowloon Stall / Terracotta Ramp
  w: "#2b1514",
  H: "#4f271b",
  h: "#7d4224",
  n: "#ad6739",
  N: "#d99b66",
  Q: "#f2cca0",

  // Ashlar / Basalt / Marble Neutral-Cool Ramp
  Z: "#262b42",
  X: "#3a4261",
  G2: "#5a6587",
  M2: "#8593b8",
  P2: "#b7c5e3",
  W2: "#e8eef7",

  // Extra Neon & Brass Accents (bringing named palette entries to 60hue-shifted tones)
  N1: "#ff4f9a",
  N2: "#ff8cc6",
  B1: "#6e4c1e",
  B2: "#b58331",
  B3: "#ebc267",
  C1: "#19384a",
  C2: "#2c6478",
  C3: "#56a1b5"
});

// Dedicated 52-Color Campaign Palettes for P.3 & P.4 Arenas
export const CAMPAIGN_PALETTES = Object.freeze({
  obsidian_banquet: Object.freeze({
    id: "obsidian_banquet",
    ink: "#0d0b1c",
    highlight: "#fdf6e2",
    colors: Object.freeze([
      "#0d0b1c", "#140e24", "#1c1230", "#26173d", "#331d4a", "#452354", "#5c295c", "#75315e",
      "#2b0d1e", "#471226", "#6b182e", "#942135", "#bf2c3b", "#e34a42", "#f5743b", "#ffa84c",
      "#ffd275", "#fff0a6", "#fdf6e2", "#361814", "#542619", "#78381f", "#a15227", "#c97434",
      "#e89e4c", "#1b1e36", "#272d4d", "#363f69", "#4b5787", "#6776a8", "#8b9bc9", "#b7c6e8",
      "#0f2638", "#16425b", "#1e6885", "#2998b5", "#4cc9e0", "#8cf2ff", "#dff8ff", "#122e2b",
      "#195245", "#238063", "#36b884", "#7ce8b0", "#24143b", "#3d1f66", "#5f3099", "#8c4fd1",
      "#bd87f5", "#2e2436", "#4a3b54", "#6e597a"
    ]),
    phases: Object.freeze({
      1: Object.freeze({
        name: "The Pantry Gate",
        sky: ["#130d26", "#29173d", "#572649", "#9e4738", "#d97b38"],
        ambient: "#160e29",
        ambientAlpha: 0.27,
        keyLight: "#ffcb7d",
        rimLight: "#ffe49e",
        fogColor: "#78354d",
        waterTint: "#cf4825"
      }),
      2: Object.freeze({
        name: "The Clockwork Calendar",
        sky: ["#0e122b", "#18234d", "#263b73", "#38568f", "#4f6d9e"],
        ambient: "#101630",
        ambientAlpha: 0.3,
        keyLight: "#8cf2ff",
        rimLight: "#ffe799",
        fogColor: "#2d4978",
        waterTint: "#1c789c"
      }),
      3: Object.freeze({
        name: "The Recipe Forge",
        sky: ["#170a1c", "#381124", "#6e1926", "#b53321", "#eb6e28"],
        ambient: "#1c0b17",
        ambientAlpha: 0.25,
        keyLight: "#ff984f",
        rimLight: "#fff0a6",
        fogColor: "#8f2826",
        waterTint: "#f78e2c"
      })
    })
  }),

  neon_nostalgia: Object.freeze({
    id: "neon_nostalgia",
    ink: "#0d0b1c",
    highlight: "#fdf6e2",
    colors: Object.freeze([
      "#0d0b1c", "#13142b", "#1b1f3d", "#252c52", "#333d6b", "#46538a", "#6171ab", "#8596cc",
      "#b0c0eb", "#dff8ff", "#fdf6e2", "#fff0a6", "#fad678", "#e6ac45", "#bf7e26", "#8f5619",
      "#5e3512", "#381e10", "#2e161c", "#4d1f28", "#752936", "#a33643", "#cf4a52", "#f26d6d",
      "#ffa199", "#122436", "#193c54", "#215c78", "#2b85a1", "#3bb5cf", "#70e2f5", "#21123b",
      "#381c63", "#572991", "#7e3ec2", "#ad66eb", "#df9eff", "#47163b", "#781e5c", "#b02882",
      "#e344ab", "#ff7acc", "#142e29", "#1d5244", "#298064", "#3db88c", "#82edb8", "#2b2420",
      "#473b32", "#695748", "#8f7863", "#baa086", "#e0c8ad", "#382e42", "#574966", "#7d6b8f"
    ]),
    phases: Object.freeze({
      1: Object.freeze({
        name: "Harbour Market",
        sky: ["#121633", "#222c57", "#4a3869", "#8c4f5a", "#d98a4e"],
        ambient: "#131730",
        ambientAlpha: 0.28,
        keyLight: "#ffd27d",
        rimLight: "#8cf2ff",
        fogColor: "#4b3c66",
        waterTint: "#1c5e80"
      }),
      2: Object.freeze({
        name: "Imperial Kitchen",
        sky: ["#1a0f21", "#36182b", "#632330", "#9c3c2d", "#d67438"],
        ambient: "#1c101d",
        ambientAlpha: 0.26,
        keyLight: "#ffc470",
        rimLight: "#fff0a6",
        fogColor: "#6e2c33",
        waterTint: "#853d2e"
      }),
      3: Object.freeze({
        name: "Retro-Future Gallery",
        skyLeft: ["#1c1624", "#332838", "#54414d", "#7d615e", "#ad8b72"],
        skyRight: ["#0c132e", "#162654", "#28216e", "#52248f", "#1e82ad"],
        sky: ["#121736", "#242859", "#462c78", "#266894", "#54b8d4"],
        ambient: "#11152e",
        ambientAlpha: 0.29,
        keyLight: "#8cf2ff",
        rimLight: "#ff7acc",
        fogColor: "#382c66",
        waterTint: "#2882a6"
      }),
      4: Object.freeze({
        name: "Mirror Stairwell",
        sky: ["#170d24", "#361638", "#6e213d", "#b5462e", "#eb9c38"],
        ambient: "#1a0e24",
        ambientAlpha: 0.25,
        keyLight: "#ffe082",
        rimLight: "#8cf2ff",
        fogColor: "#752942",
        waterTint: "#c46e33"
      })
    })
  })
});

const _spriteCache = new Map();
const _tileCache = new Map();
const _patternCache = new WeakMap();
const _ditherSkyCache = new Map();
let _prebaked = false;

function canUseDomCanvas() {
  return typeof document !== "undefined" && typeof document.createElement === "function";
}

function makeOffscreen(w, h) {
  if (!canUseDomCanvas()) return null;
  const cvs = document.createElement("canvas");
  cvs.width = w;
  cvs.height = h;
  return cvs;
}

export function parseHexRgb(hex) {
  const clean = String(hex || "#17142e").replace("#", "");
  const full =
    clean.length === 3
      ? clean[0] + clean[0] + clean[1] + clean[1] + clean[2] + clean[2]
      : clean.padEnd(6, "0");
  const num = parseInt(full.slice(0, 6), 16) || 0;
  return [(num >> 16) & 255, (num >> 8) & 255, num & 255];
}

export function rgbToHex(r, g, b) {
  // Clamp away from pure 0 and pure 255 so every generated ramp stays chromatic
  const cl = (v) => Math.max(10, Math.min(249, Math.round(v)));
  return (
    "#" +
    [cl(r), cl(g), cl(b)]
      .map((n) => n.toString(16).padStart(2, "0"))
      .join("")
  );
}

function lerpHex(hexA, hexB, t) {
  const [r1, g1, b1] = parseHexRgb(hexA);
  const [r2, g2, b2] = parseHexRgb(hexB);
  const k = Math.max(0, Math.min(1, t));
  return rgbToHex(r1 + (r2 - r1) * k, g1 + (g2 - g1) * k, b1 + (b2 - b1) * k);
}

function shiftRimHighlight(hex) {
  const [r, g, b] = parseHexRgb(hex);
  return rgbToHex(r + 36, g + 31, b + 17);
}

function shiftCoolBounce(hex) {
  const [r, g, b] = parseHexRgb(hex);
  return rgbToHex(r * 0.72 + 12, g * 0.76 + 18, b * 0.86 + 34);
}

function hash2D(x, y, seed = 1) {
  let n = Math.imul(x + 37, 374761393) ^ Math.imul(y + 91, 668265263) ^ Math.imul(seed + 13, 1274126177);
  n = Math.imul(n ^ (n >>> 13), 1274126177);
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
}

/* =========================================================================
   1. ORDERED 4x4 BAYER DITHERING (SKIES, SPLIT-SKIES, LIGHT CONES, HALOS)
   ========================================================================= */

function bakeBayerSkyCanvas(w, h, stops, tensionBucket = 0) {
  const cvs = makeOffscreen(w, h);
  if (!cvs) return null;
  const ctx = cvs.getContext("2d");
  if (!ctx) return null;
  ctx.imageSmoothingEnabled = false;

  const list = Array.isArray(stops) && stops.length >= 2 ? stops : ["#130d26", "#29173d", "#572649", "#9e4738"];
  const shifted =
    tensionBucket > 0
      ? list.map((c, idx) => lerpHex(c, idx < 2 ? "#2b0c1e" : "#c9342e", tensionBucket * 0.28))
      : list;
  const segCount = shifted.length - 1;

  for (let y = 0; y < h; y += 1) {
    const gy = (y / Math.max(1, h - 1)) * segCount;
    const seg = Math.min(segCount - 1, Math.floor(gy));
    const frac = gy - seg;
    const colA = shifted[seg];
    const colB = shifted[seg + 1];
    const bayerRow = BAYER_4X4[y & 3];
    for (let x = 0; x < w; x += 2) {
      const thresh = (bayerRow[(x >> 1) & 3] + 0.5) / 16;
      ctx.fillStyle = frac > thresh ? colB : colA;
      ctx.fillRect(x, y, 2, 1);
    }
  }
  return cvs;
}

export function drawBayerBackdrop(ctx, w, h, stops, tension = 0) {
  const iw = Math.max(16, Math.round(w));
  const ih = Math.max(16, Math.round(h));
  const tBucket = Math.round(Math.max(0, Math.min(1, tension)) * 4) / 4;
  const key = `sky|${iw}x${ih}|${(stops || []).join(",")}|${tBucket}`;
  let baked = _ditherSkyCache.get(key);
  if (!baked && canUseDomCanvas()) {
    baked = bakeBayerSkyCanvas(iw, ih, stops, tBucket);
    if (baked) {
      if (_ditherSkyCache.size > 48) _ditherSkyCache.clear();
      _ditherSkyCache.set(key, baked);
    }
  }
  if (baked) {
    ctx.drawImage(baked, 0, 0, iw, ih);
    return;
  }
  // Headless / non-DOM fallback
  const list = Array.isArray(stops) && stops.length ? stops : ["#130d26", "#572649"];
  const bandH = Math.ceil(ih / list.length);
  for (let i = 0; i < list.length; i += 1) {
    ctx.fillStyle = list[i];
    ctx.fillRect(0, i * bandH, iw, bandH);
  }
}

export function drawBayerSplitBackdrop(ctx, w, h, leftStops, rightStops, splitRatio = 0.5, tension = 0) {
  const iw = Math.max(16, Math.round(w));
  const ih = Math.max(16, Math.round(h));
  const tBucket = Math.round(Math.max(0, Math.min(1, tension)) * 4) / 4;
  const sBucket = Math.round(splitRatio * 20) / 20;
  const key = `split|${iw}x${ih}|${leftStops.join(",")}|${rightStops.join(",")}|${sBucket}|${tBucket}`;
  let baked = _ditherSkyCache.get(key);
  if (!baked && canUseDomCanvas()) {
    const cvs = makeOffscreen(iw, ih);
    const bctx = cvs?.getContext("2d");
    if (cvs && bctx) {
      const segL = leftStops.length - 1;
      const segR = rightStops.length - 1;
      const splitX = iw * sBucket;
      const blendW = Math.max(24, iw * 0.18);
      for (let y = 0; y < ih; y += 1) {
        const gyL = (y / Math.max(1, ih - 1)) * segL;
        const idxL = Math.min(segL - 1, Math.floor(gyL));
        const fracL = gyL - idxL;

        const gyR = (y / Math.max(1, ih - 1)) * segR;
        const idxR = Math.min(segR - 1, Math.floor(gyR));
        const fracR = gyR - idxR;

        const bayerRow = BAYER_4X4[y & 3];
        for (let x = 0; x < iw; x += 2) {
          const thresh = (bayerRow[(x >> 1) & 3] + 0.5) / 16;
          const cL = fracL > thresh ? leftStops[idxL + 1] : leftStops[idxL];
          const cR = fracR > thresh ? rightStops[idxR + 1] : rightStops[idxR];
          const mix = Math.max(0, Math.min(1, (x - (splitX - blendW * 0.5)) / blendW));
          const bayerX = (BAYER_4X4[(y + 1) & 3][((x >> 1) + 2) & 3] + 0.5) / 16;
          bctx.fillStyle = mix > bayerX ? cR : cL;
          bctx.fillRect(x, y, 2, 1);
        }
      }
      baked = cvs;
      if (_ditherSkyCache.size > 48) _ditherSkyCache.clear();
      _ditherSkyCache.set(key, baked);
    }
  }
  if (baked) {
    ctx.drawImage(baked, 0, 0, iw, ih);
    return;
  }
  drawBayerBackdrop(ctx, Math.round(iw * splitRatio), ih, leftStops, tension);
  ctx.save();
  ctx.translate(Math.round(iw * splitRatio), 0);
  drawBayerBackdrop(ctx, Math.round(iw * (1 - splitRatio)), ih, rightStops, tension);
  ctx.restore();
}

export function drawBayerLightCone(ctx, srcX, srcY, dstX, dstY, topW, botW, color = "#ffe49e", alpha = 0.16) {
  const y0 = Math.round(srcY);
  const y1 = Math.round(dstY);
  const spanY = y1 - y0;
  if (spanY <= 2 || alpha <= 0.01) return;
  ctx.save();
  ctx.fillStyle = color;
  for (let y = y0; y < y1; y += 2) {
    const t = (y - y0) / spanY;
    const cx = srcX + (dstX - srcX) * t;
    const halfW = (topW + (botW - topW) * t) * 0.5;
    const fade = (1 - t * 0.82) * alpha;
    const bayerRow = BAYER_4X4[(y >> 1) & 3];
    const xStart = Math.round(cx - halfW);
    const xEnd = Math.round(cx + halfW);
    for (let x = xStart; x <= xEnd; x += 2) {
      const edge = 1 - Math.abs((x - cx) / Math.max(1, halfW));
      const density = fade * (0.45 + edge * 0.75) * 3.4;
      const thresh = (bayerRow[(x >> 1) & 3] + 0.5) / 16;
      if (density > thresh) {
        ctx.globalAlpha = Math.min(0.32, fade * 1.35);
        ctx.fillRect(x, y, 2, 2);
      }
    }
  }
  ctx.restore();
}

export function drawDitheredHalo(ctx, cx, cy, radius, color = "#fff0a6", alpha = 0.45) {
  const r = Math.max(3, Math.round(radius));
  const ix = Math.round(cx);
  const iy = Math.round(cy);
  ctx.save();
  ctx.fillStyle = color;
  for (let dy = -r; dy <= r; dy += 2) {
    const bayerRow = BAYER_4X4[((iy + dy) >> 1) & 3];
    for (let dx = -r; dx <= r; dx += 2) {
      const dist = Math.hypot(dx, dy) / r;
      if (dist > 1) continue;
      const strength = (1 - dist) * alpha * 1.8;
      const thresh = (bayerRow[((ix + dx) >> 1) & 3] + 0.5) / 16;
      if (strength > thresh) {
        ctx.globalAlpha = Math.min(0.75, (1 - dist * 0.7) * alpha);
        ctx.fillRect(ix + dx, iy + dy, 2, 2);
      }
    }
  }
  ctx.restore();
}

export function drawDitheredShadow(ctx, cx, cy, rx, ry = 3, color = "#100d24") {
  const ix = Math.round(cx);
  const iy = Math.round(cy);
  const irx = Math.max(2, Math.round(rx));
  const iry = Math.max(1, Math.round(ry));
  ctx.save();
  ctx.fillStyle = color;
  for (let dy = -iry; dy <= iry; dy += 1) {
    const span = Math.round(irx * Math.sqrt(Math.max(0, 1 - (dy * dy) / ((iry + 0.5) * (iry + 0.5)))));
    if (Math.abs(dy) === iry) {
      for (let dx = -span; dx <= span; dx += 2) {
        ctx.fillRect(ix + dx, iy + dy, 1, 1);
      }
    } else {
      ctx.fillRect(ix - span, iy + dy, span * 2, 1);
    }
  }
  ctx.restore();
}

/* =========================================================================
   2. SEAMLESS 16x16 & 32x32 PIXEL TILESET BAKERY
   ========================================================================= */

const TILE_SPECS = Object.freeze({
  ashlar_brick: { size: 16, frames: 1 },
  cracked_basalt: { size: 16, frames: 1 },
  volcanic_basalt: { size: 16, frames: 1 },
  riveted_iron: { size: 16, frames: 1 },
  riveted_steel: { size: 16, frames: 1 },
  lava_crust: { size: 16, frames: 4 },
  carved_marble_stairs: { size: 32, frames: 1 },
  marble_tile: { size: 16, frames: 1 },
  wood_stall: { size: 16, frames: 1 },
  dark_timber: { size: 16, frames: 1 },
  corrugated_awning: { size: 16, frames: 1 },
  glass_display: { size: 16, frames: 1 },
  mossy_ruins: { size: 16, frames: 1 },
  caustic_water: { size: 16, frames: 6 },
  wet_bazaar_puddle: { size: 16, frames: 6 },
  brass_clockwork: { size: 32, frames: 1 },
  lacquer_counter: { size: 16, frames: 1 },
  granite_cobble: { size: 16, frames: 1 }
});

function bakeSeamlessTile(tileId, frame = 0) {
  const spec = TILE_SPECS[tileId] || { size: 16, frames: 1 };
  const size = spec.size;
  const cvs = makeOffscreen(size, size);
  if (!cvs) return null;
  const ctx = cvs.getContext("2d");
  if (!ctx) return null;
  ctx.imageSmoothingEnabled = false;

  const put = (x, y, col) => {
    ctx.fillStyle = col;
    ctx.fillRect(((x % size) + size) % size, ((y % size) + size) % size, 1, 1);
  };

  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      const h = hash2D(x, y, frame + 11);

      if (tileId === "ashlar_brick" || tileId === "mossy_ruins") {
        const row = Math.floor(y / 8);
        const bx = (x + (row % 2) * 8) % 16;
        const by = y % 8;
        let col = h < 0.24 ? "#353e59" : h > 0.78 ? "#4d5a7d" : "#414c6b";
        if (by === 0 || bx === 0) col = "#171a2e"; // mortar seam
        else if (by === 1 || bx === 1) col = "#6d7ea6"; // warm top-left bevel
        else if (by === 7 || bx === 15) col = "#242a42"; // bottom-right AO
        if (bx === 6 && by >= 2 && by <= 5 && row === 1 && h > 0.45) col = "#232940"; // fine stone crack
        if (tileId === "mossy_ruins" && ((by <= 2 && h > 0.44) || (by === 3 && h > 0.68))) {
          col = h > 0.76 ? "#36c278" : "#167a56";
        }
        put(x, y, col);
      } else if (tileId === "cracked_basalt" || tileId === "volcanic_basalt") {
        const fissure = Math.abs(((x * 3 + y * 5) % 16) - 8) <= 1 && h > 0.34;
        const secondary = Math.abs(((x * 5 - y * 2 + 32) % 16) - 6) === 0 && h > 0.52;
        let col = fissure ? "#110d21" : secondary ? "#1c1630" : h > 0.74 ? "#3b2f4d" : h < 0.26 ? "#201930" : "#2c233d";
        if (y === 0) col = "#524369";
        if (y === 15) col = "#140f24";
        put(x, y, col);
      } else if (tileId === "riveted_iron" || tileId === "riveted_steel") {
        const dark = tileId === "riveted_iron";
        let col = dark
          ? (x + y) % 4 === 0 && h > 0.45 ? "#38415e" : h < 0.22 ? "#22273d" : "#2c334d"
          : (x + y) % 4 === 0 && h > 0.45 ? "#4b597d" : h < 0.22 ? "#2f3954" : "#3c4869";
        if (x === 0 || y === 0) col = dark ? "#59688f" : "#7082ab";
        else if (x === 15 || y === 15) col = "#14182b";
        if ((x === 2 || x === 13) && (y === 2 || y === 13)) col = dark ? "#8b9dc4" : "#a3b7de";
        if ((x === 3 || x === 14) && (y === 3 || y === 14)) col = "#141729";
        put(x, y, col);
      } else if (tileId === "lava_crust") {
        const wave = Math.sin((x + frame * 4) * 0.46) + Math.cos((y - frame * 3) * 0.46);
        let col = "#26101c";
        if (wave > 0.92) col = "#fff0a6";
        else if (wave > 0.42) col = "#f79424";
        else if (wave > -0.12) col = "#cf361d";
        else if (h > 0.62) col = "#451624";
        put(x, y, col);
      } else if (tileId === "carved_marble_stairs") {
        const stepRow = y % 8;
        const fluteX = x % 8;
        const vein = Math.abs(((x * 2 + y * 3) % 24) - 11) <= 1 && h > 0.4;
        let col = vein ? "#99add1" : h > 0.72 ? "#eaf0fa" : "#cfd9ed";
        if (stepRow === 0) col = "#fdf6e2"; // sunlit stair nose highlight
        else if (stepRow === 1) col = "#e6eef9";
        else if (stepRow === 6) col = "#7b8db0"; // lower riser shade
        else if (stepRow === 7) col = "#3f4b6b"; // deep AO contact seam under stair nose
        if (stepRow >= 2 && stepRow <= 5 && fluteX === 0) col = "#abbcd9";
        put(x, y, col);
      } else if (tileId === "marble_tile") {
        const vein = Math.abs(((x * 2 + y * 3) % 16) - 7) === 0 && h > 0.34;
        let col = vein ? "#9cb0cf" : h > 0.7 ? "#ebf0f9" : "#d4dff0";
        if (x === 0 || y === 0) col = "#fdf6e2";
        else if (x === 15 || y === 15) col = "#7b8dad";
        put(x, y, col);
      } else if (tileId === "wood_stall" || tileId === "dark_timber" || tileId === "lacquer_counter") {
        const isStall = tileId === "wood_stall";
        const isLacquer = tileId === "lacquer_counter";
        const plankY = y % 8;
        const grain = Math.sin(x * 0.58 + (y >> 3) * 2.1) * 0.5 + h * 0.5;
        let col;
        if (isLacquer) {
          col = grain > 0.62 ? "#9e2d34" : grain < 0.28 ? "#5e1824" : "#7d222c";
        } else if (isStall) {
          col = grain > 0.62 ? "#ad6634" : grain < 0.28 ? "#753d1c" : "#914f26";
        } else {
          col = grain > 0.62 ? "#6b371e" : grain < 0.28 ? "#3b1c14" : "#522818";
        }
        if (plankY === 0) col = "#1f1017";
        else if (plankY === 1) col = isLacquer ? "#d97a4a" : isStall ? "#cc844e" : "#874a29";
        else if (plankY === 7) col = "#2b151a";
        if (plankY === 4 && (x === 2 || x === 13)) col = isLacquer ? "#f2c64b" : "#26141a";
        put(x, y, col);
      } else if (tileId === "corrugated_awning") {
        const stripe = Math.floor(x / 4) % 2 === 0;
        const rib = x % 4;
        let col = stripe
          ? rib === 0 ? "#7a1d2c" : rib === 1 ? "#e04f4f" : "#b52f3c"
          : rib === 0 ? "#9c7852" : rib === 1 ? "#fdf6e2" : "#d9c29c";
        if (y === 0) col = "#ffe9b8";
        else if (y >= 14) col = "#1a1429"; // scalloped awning AO lip
        if (h > 0.88 && y > 8 && y < 14) col = "#633829"; // rain weathering streak
        put(x, y, col);
      } else if (tileId === "glass_display") {
        const diag = (x + y) % 16;
        let col = diag <= 2 ? "#dff8ff" : diag <= 5 ? "#78d6f0" : h > 0.65 ? "#235778" : "#183e59";
        if (x === 0 || y === 0) col = "#ebc267"; // brass display mullion
        else if (x === 15 || y === 15) col = "#121a30";
        else if (x === 1 || y === 1) col = "#8cf2ff";
        put(x, y, col);
      } else if (tileId === "caustic_water" || tileId === "wet_bazaar_puddle") {
        const sx = (x + frame * 3) % 16;
        const sy = (y + frame * 2) % 16;
        const v = Math.sin(sx * 0.52 + sy * 0.36) + Math.cos(sx * 0.35 - sy * 0.54);
        const puddle = tileId === "wet_bazaar_puddle";
        let col = puddle ? "#14223d" : "#0e4869";
        if (v > 1.16) col = puddle ? "#ffe39e" : "#c4f7ff";
        else if (v > 0.55) col = puddle ? "#42a4c9" : "#2ec4db";
        else if (v > -0.22) col = puddle ? "#1f4c6e" : "#15789c";
        put(x, y, col);
      } else if (tileId === "brass_clockwork") {
        const bx = x % 16;
        const by = y % 16;
        const cx = x - 15.5;
        const cy = y - 15.5;
        const dist = Math.hypot(cx, cy);
        let col = h > 0.68 ? "#996926" : h < 0.25 ? "#593816" : "#78501d";
        if (Math.abs(dist - 11) <= 1.2) col = cx + cy < 0 ? "#f2cc6b" : "#4a2c12"; // inlaid gear ring
        if (bx === 0 || by === 0) col = "#d9a648";
        else if (bx === 15 || by === 15) col = "#291814";
        if ((bx === 3 || bx === 12) && (by === 3 || by === 12)) col = "#fff0a6";
        put(x, y, col);
      } else {
        // granite_cobble default
        const cx = ((x + (y >= 8 ? 4 : 0)) % 8) - 3.5;
        const cy = (y % 8) - 3.5;
        const d = Math.hypot(cx, cy);
        const col = d > 3.5 ? "#191c30" : cx + cy < -1 ? "#7888ad" : cx + cy > 1.7 ? "#313954" : "#4f5c7d";
        put(x, y, col);
      }
    }
  }
  return cvs;
}

export function getPixelTile(tileId, frameIdx = 0) {
  if (!canUseDomCanvas()) return null;
  const spec = TILE_SPECS[tileId] || { size: 16, frames: 1 };
  const f = Math.abs(Math.floor(frameIdx)) % spec.frames;
  const key = `${tileId}|${f}`;
  if (_tileCache.has(key)) return _tileCache.get(key);
  const baked = bakeSeamlessTile(tileId, f);
  if (baked) _tileCache.set(key, baked);
  return baked;
}

export function fillTiledRect(
  ctx,
  tileId,
  x,
  y,
  w,
  h,
  { frame = 0, scrollX = 0, scrollY = 0, topTrim = null, bottomTrim = null, leftTrim = null, borderInk = false } = {}
) {
  const rx = Math.round(x);
  const ry = Math.round(y);
  const rw = Math.max(1, Math.round(w));
  const rh = Math.max(1, Math.round(h));
  const tile = getPixelTile(tileId, frame);

  if (!tile) {
    ctx.fillStyle = "#2c334d";
    ctx.fillRect(rx, ry, rw, rh);
  } else {
    let ctxMap = _patternCache.get(ctx);
    if (!ctxMap) {
      ctxMap = new Map();
      _patternCache.set(ctx, ctxMap);
    }
    let pat = ctxMap.get(tile);
    if (!pat && typeof ctx.createPattern === "function") {
      pat = ctx.createPattern(tile, "repeat");
      if (pat) ctxMap.set(tile, pat);
    }

    ctx.save();
    ctx.imageSmoothingEnabled = false;
    if (pat) {
      const sx = Math.round(scrollX);
      const sy = Math.round(scrollY);
      ctx.translate(rx + sx, ry + sy);
      ctx.fillStyle = pat;
      ctx.fillRect(-sx, -sy, rw, rh);
    } else {
      const tw = tile.width;
      const th = tile.height;
      for (let ty = 0; ty < rh; ty += th) {
        for (let tx = 0; tx < rw; tx += tw) {
          const sw = Math.min(tw, rw - tx);
          const sh = Math.min(th, rh - ty);
          ctx.drawImage(tile, 0, 0, sw, sh, rx + tx, ry + ty, sw, sh);
        }
      }
    }
    ctx.restore();
  }

  if (topTrim) {
    ctx.fillStyle = topTrim;
    ctx.fillRect(rx, ry, rw, 1);
  }
  if (leftTrim) {
    ctx.fillStyle = leftTrim;
    ctx.fillRect(rx, ry, 1, rh);
  }
  if (bottomTrim) {
    ctx.fillStyle = bottomTrim;
    ctx.fillRect(rx, ry + rh - 1, rw, 1);
  }
  if (borderInk) {
    ctx.strokeStyle = "#0d0b1c";
    ctx.lineWidth = 1;
    ctx.strokeRect(rx + 0.5, ry + 0.5, Math.max(0, rw - 1), Math.max(0, rh - 1));
  }
}

/* =========================================================================
   3. INDEXED PIXEL-MATRIX SPRITE COMPILER (6-12 FRAME BOSSES & AVATARS)
   ========================================================================= */

function remapGrid(rows, mapObj) {
  if (!mapObj) return rows;
  return rows.map((row) => {
    let out = "";
    for (let i = 0; i < row.length; i += 1) {
      const ch = row[i];
      out += mapObj[ch] || ch;
    }
    return out;
  });
}

function shiftRowsY(rows, dy, padH) {
  const w = rows[0].length;
  const blank = ".".repeat(w);
  const out = new Array(padH).fill(blank);
  for (let y = 0; y < rows.length; y += 1) {
    const ny = y + dy;
    if (ny >= 0 && ny < padH) out[ny] = rows[y];
  }
  return out;
}

// Arch-Warden Malakor (28x24 base -> 30x26 outlined): Multi-limbed clockwork-chef demon
const MALAKOR_F0 = [
  "....y..Y....uYYu....Y..y....",
  "...cC..yY..yWWWWy..Yy..Cc...",
  "..cRCC..YYYYuWWuYYYY..CCRc..",
  ".cRRCCC..sMMMMMMMMs..CCCRRc.",
  "cRRRCCCCsMMLIIIILLMsCCCCRRRc",
  "cRRCCrCCsMMuWFFWuMMsCCrCCRRc",
  "cRCCrrCCsMMFFFFFFMMsCCrrCCRc",
  ".cCCrCC.sMMMMMMMMMMs.CCrCCc.",
  "..cccc.sMMLLYYYYLLMMs.cccc..",
  "..AOO..sMMYyWWWWyYMMs..OOA..",
  ".AAOOOssMMYYYYYYYYMMssOOOAA.",
  "IIMMMsSMMMCCCCCCCCMMMSsMMMII",
  "IWWMssSMMCCyWWWWyCCMMSSssMWWI",
  ".IIM.sSMMCCyWuuWyCCMMs.MII..",
  ".....sSMMMCCCCCCCCMMMs......",
  "....ssSMMMMMMMMMMMMMMSss....",
  "...sSSMMsYYYY..YYYYsMMSSs...",
  "...sSMMs.sMMs..sMMs.sMMSs...",
  "....sMs..sMMs..sMMs..sMs....",
  ".........sSSs..sSSs.........",
  "........sSSSs..sSSSs........"
];

const MALAKOR_F1 = [
  "...cC..y....uYYu....y..Cc...",
  "..cRCC.yY..yWWWWy..Yy.CCRc..",
  ".cRRCCC.YYYYuWWuYYYY.CCCRRc.",
  "cRRRCCCC.sMMMMMMMMs.CCCCRRRc",
  "cRRCCrCCsMMLIIIILLMsCCrCCRRc",
  "cRCCrrCCsMMuWFFWuMMsCCrrCCRc",
  ".cCCrrCCsMMFFFFFFMMsCCrrCCc.",
  "..cCrCC.sMMMMMMMMMMs.CCrCc..",
  "....cc.sMMLLYYYYLLMMs.cc....",
  ".AAOO..sMMYyWWWWyYMMs..OOAA.",
  "IIAOOOssMMYYYYYYYYMMssOOOAII",
  "IWWMssSMMMCCCCCCCCMMMSssMWWI",
  ".IIM.sSMMCCyWuuWyCCMMs..MII.",
  ".....sSMMCCyWWWWyCCMMs......",
  ".....sSMMMCCCCCCCCMMMs......",
  "....ssSMMMMMMMMMMMMMMSss....",
  "...sSSMMsYYYY..YYYYsMMSSs...",
  "...sSMMs.sMMs..sMMs.sMMSs...",
  ".........sMMs..sMMs.........",
  "........sSSSs..sSSSs........",
  "........sSSs....sSSs........"
];

const MALAKOR_F2 = [
  ".......y....uYYu....y.......",
  "......yY...yWWWWy...Yy......",
  "....cC.YYYYYuWWuYYYYY.Cc....",
  "..cRCCC..sMMMMMMMMs..CCCRc..",
  ".cRRRCCC.MMLIIIILLM.CCCRRRc.",
  "cRRCCrCCsMMuWFFWuMMsCCrCCRRc",
  "cRCCrrCCsMMFFFFFFMMsCCrrCCRc",
  "cRCCrrCCsMMMMMMMMMMsCCrrCCRc",
  ".cCCrCCsMMLLYYYYLLMMsCCrCCc.",
  "..IWWM.sMMYyWWWWyYMMs.MWWI..",
  ".IIMMMssMMYYYYYYYYMMssMMMII.",
  ".AAOOOsSMMCCCCCCCCMMsSOOOAA.",
  "......sSMMCCyWWyCCMMs.......",
  "......sSMMCCyWWyCCMMs.......",
  ".....ssSMMMCCCCCCMMMSss.....",
  "....sSSMMMMMMMMMMMMMMSSs....",
  "....sSMMsYYYY..YYYYsMMSs....",
  ".....sMs.sMMs..sMMs.sMs.....",
  ".........sMMs..sMMs.........",
  ".........sSSs..sSSs.........",
  "........sSSSs..sSSSs........"
];

const MALAKOR_CHARGE = [
  ".IWW...y...uYYYYu...y...WWI.",
  "IWWM..yY..yWWWWWWy..Yy..MWWI",
  ".IIMcC.YYYYuWWWWuYYYY.CcMII.",
  "..cRRCC..sMMMMMMMMs..CCRRc..",
  ".cRRRCCCsMMLIIIILLMsCCCRRRc.",
  "cRRCCFCCsMMuWWWWuMMsCCFCCRRc",
  "cRCCFFCCsMMuWFFWuMMsCCFFCCRc",
  ".cCCFCC.sMMMMMMMMMMs.CCFCCc.",
  "..AAOO.sMMLLuuuuLLMMs.OOAA..",
  ".AAOOOssMMuuWWWWuuMMssOOOAA.",
  "......sSMMuuuuuuuuMMs.......",
  "......sSMMCCuWWuCCMMs.......",
  ".....sSSMMCCuWWuCCMMSs......",
  ".....sSMMMMCCCCCCMMMMs......",
  "....ssSMMMMMMMMMMMMMMSss....",
  "...sSSMMsYYYY..YYYYsMMSSs...",
  "....sMMs.sMMs..sMMs.sMMs....",
  ".........sMMs..sMMs.........",
  ".........sSSs..sSSs.........",
  "........sSSSs..sSSSs........",
  "............................",
];

function buildMalakorFrames(remap = null) {
  const f0 = remapGrid(MALAKOR_F0, remap);
  const f1 = remapGrid(MALAKOR_F1, remap);
  const f2 = remapGrid(MALAKOR_F2, remap);
  const fc = remapGrid(MALAKOR_CHARGE, remap);
  return [
    shiftRowsY(f0, 1, 22),
    shiftRowsY(f1, 0, 22),
    shiftRowsY(f2, 0, 22),
    shiftRowsY(f1, 1, 22),
    shiftRowsY(f0, 2, 22),
    shiftRowsY(f2, 1, 22),
    shiftRowsY(fc, 0, 22),
    shiftRowsY(fc, 1, 22)
  ];
}

// Grand Curator Chronos (26x22 base): Articulated clockwork-keeper with pendulum cape & hourglass core
const CHRONOS_F0 = [
  ".........yYYuuYYy.........",
  ".......yYY..uu..YYy.......",
  "......YY...yWWy...YY......",
  ".....YY...gYYYYg...YY.....",
  "......y..gGLLLLGg..y......",
  "........gGLxWWxLGg........",
  "....yY..gGLtiitLGg..Yy....",
  "...yWWy..gGLLLLGg..yWWy...",
  "..gGYYGg.gGGGGGGg.gGYYGg..",
  ".gGG..GGggGYYYYGgGG..GGg..",
  "gGG...pPPgGYxWxYGgPPp...GGg",
  "gG...pPPPgGYYYYGgPPPp...Gg",
  "....pPPPPgGGttGGgPPPPp....",
  "...pPPvPPgGYtiYGgPPvPPp...",
  "...pPPvPPgGYYYYGgPPvPPp...",
  "..pPPPPPggGGGGGGggPPPPPp..",
  "..pPPPP...gG..Gg...PPPPp..",
  ".pPPPp....gG..Gg....pPPPp.",
  ".pPPp....gGG..GGg....pPPp.",
  ".........gGo..oGg........."
];

const CHRONOS_F1 = [
  "........yYYYuuYYYy........",
  ".......YY...uu...YY.......",
  "......YY...yWWy...YY......",
  "......Y...gYYYYg...Y......",
  ".......y.gGLLLLGg.y.......",
  "........gGLxWWxLGg........",
  "...yWWy.gGLtiitLGg.yWWy...",
  "..gGYYGg..gGLLGg..gGYYGg..",
  ".gGG..GGggGGGGGGggGG..GGg.",
  "gGG....GGgGYYYYGgGG....GGg",
  "gG....pPPgGYxWxYGgPPp...Gg",
  ".....pPPPgGYYYYGgPPPp.....",
  "....pPPPPgGGiiGGgPPPPp....",
  "...pPPvPPgGYixYGgPPvPPp...",
  "..pPPPvPPgGYYYYGgPPvPPPp..",
  "..pPPPPp.gGGGGGGg.pPPPPp..",
  ".pPPPPp...gG..Gg...pPPPPp.",
  ".pPPPp....gG..Gg....pPPPp.",
  "..........gG..Gg..........",
  ".........gGo..oGg........."
];

const CHRONOS_F2 = [
  ".........yYYuuYYy.........",
  ".......yYY..uu..YYy.......",
  "......YY...yWWy...YY......",
  ".....YY...gYYYYg...YY.....",
  "......y..gGLLLLGg..y......",
  "....yWWygGLxWWxLGgyWWy....",
  "...gGYYGgGLtiitLGgGYYGg...",
  "..gGG..GG.gGLLGg.GG..GGg..",
  "..gG....ggGGGGGGgg....Gg..",
  ".......pPgGYYYYGgPp.......",
  "......pPPgGYxWxYGgPPp.....",
  ".....pPPPgGYYYYGgPPPp.....",
  "....pPPPPgGGttGGgPPPPp....",
  "...pPPvPPgGYtiYGgPPvPPp...",
  "...pPPvPPgGYYYYGgPPvPPp...",
  "...pPPPPggGGGGGGggPPPPp...",
  "..pPPPP...gG..Gg...PPPPp..",
  "..pPPp....gG..Gg....pPPp..",
  ".........gGG..GGg.........",
  ".........gGo..oGg........."
];

const CHRONOS_SPLIT = CHRONOS_F0.map((row) => {
  const half = Math.floor(row.length / 2);
  const left = row.slice(0, half);
  const right = row
    .slice(half)
    .replace(/g/g, "B")
    .replace(/G/g, "T")
    .replace(/Y/g, "t")
    .replace(/y/g, "i")
    .replace(/p/g, "P")
    .replace(/P/g, "V")
    .replace(/v/g, "f");
  return left + right;
});

function buildChronosFrames(remap = null, useSplit = false) {
  const a = useSplit ? CHRONOS_SPLIT : remapGrid(CHRONOS_F0, remap);
  const b = useSplit ? remapGrid(CHRONOS_F1, { g: "B", G: "T", Y: "t", y: "i" }) : remapGrid(CHRONOS_F1, remap);
  const c = useSplit ? CHRONOS_SPLIT : remapGrid(CHRONOS_F2, remap);
  return [
    shiftRowsY(a, 1, 21),
    shiftRowsY(b, 0, 21),
    shiftRowsY(c, 0, 21),
    shiftRowsY(b, 1, 21),
    shiftRowsY(a, 2, 21),
    shiftRowsY(c, 1, 21),
    shiftRowsY(b, 0, 21),
    shiftRowsY(c, 0, 21)
  ];
}

// 8-Frame Articulated Student Avatars (Striker, Medic, Tank) with Cape/Scarf Secondary Motion
const AVATAR_BASE_A = [
  "....sMMMMs....",
  "...sMLLLLMs...",
  "...MLWWWWLM...",
  "...MLKNNKLM...",
  "....sNNNNs....",
  "..CCsMMMMs....",
  ".CCCcMYYMmIW..",
  "CC..sMMMMsIWI.",
  "....sMLLMsIW..",
  "....sM..Ms....",
  "...sSS..SSs..."
];

const AVATAR_BASE_B = [
  "..............",
  "....sMMMMs....",
  "...sMLLLLMs...",
  "...MLWWWWLM...",
  "...MLKNNKLM...",
  ".CC.sNNNNs....",
  "CCCcsMYYMm.IW.",
  ".C..sMMMMsIWI.",
  "....sMLLMs.IW.",
  "....sM..Ms....",
  "...sSS..SSs..."
];

const AVATAR_ATTACK = [
  "....sMMMMs..IW",
  "...sMLLLLMsIWI",
  "...MLWWWWLMIW.",
  "...MLKNNKLM...",
  "CC..sNNNNs....",
  "CCCCsMYYMms...",
  "....sMMMMMMs..",
  "....sMLLMs....",
  "...sSM..MSs...",
  "..sSS....SSs..",
  ".............."
];

const AVATAR_CHEER = [
  "..IW.sMMMMs.WI",
  ".IWIsMLLLLMsIW",
  "....MLWWWWLM..",
  "....MLKNNKLM..",
  ".CC..sNNNNs...",
  "CCC.sMYYYYMs..",
  "....sMMMMMMs..",
  "....sMLLMs....",
  "...sSS..SSs...",
  "..............",
  ".............."
];

function buildStudentFrames(remap) {
  const fA = remapGrid(AVATAR_BASE_A, remap);
  const fB = remapGrid(AVATAR_BASE_B, remap);
  const fAtk = remapGrid(AVATAR_ATTACK, remap);
  const fChr = remapGrid(AVATAR_CHEER, remap);
  return [fA, fB, fA, fB, fAtk, fAtk, fChr, fChr];
}

const SPRITE_DEFS = {
  malakor_p1: { frames: buildMalakorFrames(null) },
  malakor_p2: {
    frames: buildMalakorFrames({ c: "b", R: "B", C: "T", r: "p", F: "i", A: "Y", O: "G" })
  },
  malakor_p3: {
    frames: buildMalakorFrames({ s: "r", M: "R", L: "A", c: "o", R: "C", C: "A", F: "u" })
  },

  chronos_p1: { frames: buildChronosFrames(null) },
  chronos_p2: {
    frames: buildChronosFrames({ p: "r", P: "c", v: "y", t: "A", i: "u" })
  },
  chronos_p3: { frames: buildChronosFrames(null, true) },
  chronos_p4: {
    frames: buildChronosFrames({ p: "r", P: "C", v: "u", g: "O", G: "Y", t: "i", i: "W" })
  },

  student_striker: { frames: buildStudentFrames(null) },
  student_medic: {
    frames: buildStudentFrames({ C: "j", c: "J", M: "E", L: "j", Y: "q", I: "q" })
  },
  student_tank: {
    frames: buildStudentFrames({ C: "t", c: "T", M: "B", L: "i", Y: "u", I: "i" })
  },

  brazier_flame: {
    frames: [
      ["..y..", ".yWy.", ".AYA.", "OAAAO", "sMMMs", ".sSs."],
      ["...y.", ".yWy.", "AAYAA", "OAAAO", "sMMMs", ".sSs."],
      [".y...", ".yuy.", ".AYA.", "OOAOO", "sMMMs", ".sSs."],
      ["..y..", ".uWu.", "AAYAA", "OAAAO", "sMMMs", ".sSs."],
      ["..u..", ".yWy.", ".AYA.", "OAAAO", "sMMMs", ".sSs."],
      [".y.y.", ".yWy.", "AAYAA", "OOAOO", "sMMMs", ".sSs."]
    ]
  },

  paper_lantern: {
    frames: [
      ["..YY..", ".CCCC.", "CCyyCC", "CCWWCC", "CCyyCC", ".CCCC.", "..YY..", "..y..."],
      ["..YY..", ".CCCC.", "CyyCCC", "CWWCCC", "CyyCCC", ".CCCC.", "..YY..", "...y.."],
      ["..YY..", ".CCCC.", "CCyyCC", "CCWWCC", "CCyyCC", ".CCCC.", "..YY..", "..y..."],
      ["..YY..", ".CCCC.", "CCCyyC", "CCCWWC", "CCCyyC", ".CCCC.", "..YY..", ".y...."],
      ["..YY..", ".CCCC.", "CCyyCC", "CCWWCC", "CCyyCC", ".CCCC.", "..YY..", "..y..."],
      ["..YY..", ".CCCC.", "CyyCCC", "CWWCCC", "CyyCCC", ".CCCC.", "..YY..", "...y.."]
    ]
  },

  cauldron_pot: {
    frames: [
      ["..j..q..j.", ".sMMMMMMs.", "sMjjqqjjMs", "sSSSSSSSSs", "sSMMMMMMSs", ".sSSSSSSs.", "..sS..Ss.."],
      [".q..j..q..", ".sMMMMMMs.", "sMqqjjqqMs", "sSSSSSSSSs", "sSMMMMMMSs", ".sSSSSSSs.", "..sS..Ss.."],
      ["..j..q..j.", ".sMMMMMMs.", "sMjjWWjjMs", "sSSSSSSSSs", "sSMMMMMMSs", ".sSSSSSSs.", "..sS..Ss.."],
      ["...q..j...", ".sMMMMMMs.", "sMqqjjqqMs", "sSSSSSSSSs", "sSMMMMMMSs", ".sSSSSSSs.", "..sS..Ss.."],
      [".j..q..j..", ".sMMMMMMs.", "sMjjqqjjMs", "sSSSSSSSSs", "sSMMMMMMSs", ".sSSSSSSs.", "..sS..Ss.."],
      ["..q..W..q.", ".sMMMMMMs.", "sMqqWWqqMs", "sSSSSSSSSs", "sSMMMMMMSs", ".sSSSSSSs.", "..sS..Ss.."]
    ]
  },

  golden_crown: {
    frames: [
      ["y..yY..y", "Yy.YY.yY", "YYYYYYYY", "YCyYYtCY", "YYYYYYYY"],
      ["u..yY..u", "Yy.uY.yY", "YYYYYYYY", "YCyWWtCY", "YYYYYYYY"],
      ["y..yY..y", "Yy.YY.yY", "YYYYYYYY", "YCyYYtCY", "YYYYYYYY"],
      ["y..uY..y", "Yu.YY.uY", "YYYYYYYY", "YCuYYtCY", "YYYYYYYY"],
      ["y..yY..y", "Yy.YY.yY", "YYYYYYYY", "YCyYYtCY", "YYYYYYYY"],
      ["u..yY..u", "Yy.YY.yY", "YYYYYYYY", "YCyYYiCY", "YYYYYYYY"]
    ]
  }
};

function bakeGridFrame(
  rows,
  { palette = PALETTE_64, autoOutline = true, autoRim = true, flipX = false, flash = false } = {}
) {
  const srcH = rows.length;
  const srcW = rows.reduce((acc, r) => Math.max(acc, r.length), 0);
  const pad = autoOutline ? 1 : 0;
  const w = srcW + pad * 2;
  const h = srcH + pad * 2;
  const cvs = makeOffscreen(w, h);
  if (!cvs) return null;
  const ctx = cvs.getContext("2d");
  if (!ctx) return null;
  ctx.imageSmoothingEnabled = false;

  const filled = Array.from({ length: h }, () => new Array(w).fill(null));
  for (let y = 0; y < srcH; y += 1) {
    const row = rows[y];
    for (let x = 0; x < row.length; x += 1) {
      const ch = row[x];
      const col = palette[ch] || null;
      if (col) {
        const tx = flipX ? srcW - 1 - x + pad : x + pad;
        filled[y + pad][tx] = flash ? "#fdf6e2" : col;
      }
    }
  }

  if (autoRim && !flash && srcW >= 6 && srcH >= 6) {
    const shaded = filled.map((r) => r.slice());
    for (let y = 1; y < h - 1; y += 1) {
      for (let x = 1; x < w - 1; x += 1) {
        const base = filled[y][x];
        if (!base || base === palette.K || base === palette.W) continue;
        const emptyTop = !filled[y - 1][x];
        const emptyLeft = !filled[y][x - 1];
        const emptyBot = !filled[y + 1][x];
        const emptyRight = !filled[y][x + 1];
        if (emptyTop && emptyLeft) shaded[y][x] = shiftRimHighlight(base);
        else if (emptyBot && emptyRight) shaded[y][x] = shiftCoolBounce(base);
      }
    }
    for (let y = 0; y < h; y += 1) {
      for (let x = 0; x < w; x += 1) filled[y][x] = shaded[y][x];
    }
  }

  if (autoOutline) {
    const outlineColor = flash ? "#ffe7a3" : palette.K;
    const mask = [];
    const dirs = [
      [-1, 0],
      [1, 0],
      [0, -1],
      [0, 1]
    ];
    for (let y = 0; y < h; y += 1) {
      for (let x = 0; x < w; x += 1) {
        if (filled[y][x]) continue;
        for (const [dx, dy] of dirs) {
          const nx = x + dx;
          const ny = y + dy;
          if (nx >= 0 && nx < w && ny >= 0 && ny < h && filled[ny][nx]) {
            mask.push([x, y]);
            break;
          }
        }
      }
    }
    for (const [ox, oy] of mask) filled[oy][ox] = outlineColor;
  }

  for (let y = 0; y < h; y += 1) {
    for (let x = 0; x < w; x += 1) {
      const col = filled[y][x];
      if (!col) continue;
      ctx.fillStyle = col;
      ctx.fillRect(x, y, 1, 1);
    }
  }
  return cvs;
}

export function getPixelSprite(spriteId, frameIdx = 0, flipX = false, flash = false) {
  const def = SPRITE_DEFS[spriteId];
  if (!def || !canUseDomCanvas()) return null;
  const f = Math.abs(Math.floor(frameIdx)) % def.frames.length;
  const key = `${spriteId}|${f}|${flipX ? 1 : 0}|${flash ? 1 : 0}`;
  if (_spriteCache.has(key)) return _spriteCache.get(key);
  const baked = bakeGridFrame(def.frames[f], { flipX, flash });
  if (baked) _spriteCache.set(key, baked);
  return baked;
}

export function drawPixelSprite(ctx, spriteId, frameIdx, cx, cy, scale = 1, flipX = false, opts = {}) {
  const flash = Boolean(opts.flash);
  const def = SPRITE_DEFS[spriteId];
  if (!def) return;
  const f = Math.abs(Math.floor(frameIdx)) % def.frames.length;
  const sx = Number(opts.sx) || 1;
  const sy = Number(opts.sy) || 1;
  const spr = getPixelSprite(spriteId, f, flipX, flash);

  if (spr) {
    const dw = Math.max(1, Math.round(spr.width * scale * sx));
    const dh = Math.max(1, Math.round(spr.height * scale * sy));
    const dx = Math.round(cx - dw * 0.5);
    const dy = opts.anchorBottom ? Math.round(cy - dh) : Math.round(cy - dh * 0.5);
    ctx.save();
    ctx.imageSmoothingEnabled = false;
    if (opts.alpha !== undefined) ctx.globalAlpha = opts.alpha;
    ctx.drawImage(spr, dx, dy, dw, dh);
    ctx.restore();
    return;
  }

  // Headless Node test canvas fallback (renders matrix blocks directly without DOM document)
  const rows = def.frames[f];
  const ps = Math.max(1, Math.round(scale));
  const rw = rows[0].length * ps;
  const rh = rows.length * ps;
  const ox = Math.round(cx - rw * 0.5);
  const oy = opts.anchorBottom ? Math.round(cy - rh) : Math.round(cy - rh * 0.5);
  for (let y = 0; y < rows.length; y += 1) {
    const row = rows[y];
    for (let x = 0; x < row.length; x += 1) {
      const col = PALETTE_64[row[x]];
      if (!col) continue;
      const tx = flipX ? row.length - 1 - x : x;
      ctx.fillStyle = flash ? "#fdf6e2" : col;
      ctx.fillRect(ox + tx * ps, oy + y * ps, ps, ps);
    }
  }
}

export function prebakeAllPixelAssets() {
  if (_prebaked || !canUseDomCanvas()) return;
  _prebaked = true;
  for (const [tileId, spec] of Object.entries(TILE_SPECS)) {
    for (let f = 0; f < spec.frames; f += 1) {
      getPixelTile(tileId, f);
    }
  }
  for (const [spriteId, def] of Object.entries(SPRITE_DEFS)) {
    for (let f = 0; f < def.frames.length; f += 1) {
      getPixelSprite(spriteId, f, false, false);
      if (spriteId.startsWith("student_")) {
        getPixelSprite(spriteId, f, true, false);
      }
    }
    getPixelSprite(spriteId, 0, false, true);
  }
}

/* =========================================================================
   4. LIVING DIORAMA PROPS & CRISP PIXEL COMBAT CALLOUTS
   ========================================================================= */

export function drawPixelMountainRidge(ctx, w, baseY, peakH, seed, shadowCol, litCol, scrollX = 0) {
  const step = 4;
  for (let x = -step; x <= w + step; x += step) {
    const wx = (x + scrollX) * 0.022;
    const h = Math.round(
      Math.abs(Math.sin(wx + seed) * peakH * 0.55 + Math.cos(wx * 1.9 + seed * 1.7) * peakH * 0.35) + peakH * 0.2
    );
    const slopeRight = Math.sin(wx + 0.08 + seed) < Math.sin(wx + seed);
    const topY = Math.round(baseY - h);
    ctx.fillStyle = shadowCol;
    ctx.fillRect(x, topY, step, Math.max(4, baseY + 48 - topY));
    if (!slopeRight) {
      ctx.fillStyle = litCol;
      ctx.fillRect(x, topY, step - 1, Math.min(18, Math.round(h * 0.44)));
    }
  }
}

export function drawPixelBanner(ctx, x, y, w, h, colorMain, colorTrim, time) {
  const ix = Math.round(x);
  const iy = Math.round(y);
  const frame = Math.floor(time * 8) % 6;
  ctx.fillStyle = "#0d0b1c";
  ctx.fillRect(ix - 1, iy - 2, w + 2, 2);
  for (let row = 0; row < h; row += 1) {
    const wave = Math.round(Math.sin(row * 0.45 - frame * 1.05) * 1.6);
    const rw = row > h - 5 ? Math.max(2, w - (row - (h - 5)) * 2) : w;
    ctx.fillStyle = "#0d0b1c";
    ctx.fillRect(ix + wave - 1, iy + row, rw + 2, 1);
    ctx.fillStyle = row === 0 || row === 3 || row === h - 2 ? colorTrim : colorMain;
    ctx.fillRect(ix + wave, iy + row, rw, 1);
  }
}

export function drawPixelGear(ctx, cx, cy, radius, teeth, angle, rimCol = "#d9a648", coreCol = "#4a2c12", spokeCol = "#996926") {
  const ix = Math.round(cx);
  const iy = Math.round(cy);
  const r = Math.max(5, Math.round(radius));
  ctx.save();
  ctx.fillStyle = "#0d0b1c";
  ctx.fillRect(ix - r + 1, iy - r + 1, (r - 1) * 2, (r - 1) * 2);
  ctx.fillStyle = coreCol;
  ctx.fillRect(ix - r + 2, iy - r + 2, (r - 2) * 2, (r - 2) * 2);
  ctx.fillStyle = spokeCol;
  ctx.fillRect(ix - r + 3, iy - 1, (r - 3) * 2, 2);
  ctx.fillRect(ix - 1, iy - r + 3, 2, (r - 3) * 2);
  ctx.fillStyle = rimCol;
  for (let i = 0; i < teeth; i += 1) {
    const a = angle + (i / teeth) * Math.PI * 2;
    const tx = Math.round(ix + Math.cos(a) * r);
    const ty = Math.round(iy + Math.sin(a) * r);
    ctx.fillRect(tx - 1, ty - 1, 3, 3);
  }
  ctx.fillStyle = "#fff0a6";
  ctx.fillRect(ix - 1, iy - 1, 2, 2);
  ctx.restore();
}

export function drawPixelCrowdWave(ctx, x, y, width, count, time, streakActive = false, stickColor = "#8cf2ff") {
  const spacing = width / Math.max(1, count);
  for (let i = 0; i < count; i += 1) {
    const px = Math.round(x + i * spacing + spacing * 0.5);
    const wavePhase = time * (streakActive ? 7.8 : 3.1) - i * 0.5;
    const jump = streakActive
      ? Math.max(0, Math.round(Math.sin(wavePhase) * 4))
      : Math.round(Math.abs(Math.sin(wavePhase)) * 1);
    const py = Math.round(y - jump);
    ctx.fillStyle = "#141229";
    ctx.fillRect(px - 3, py - 4, 6, 6);
    ctx.fillStyle = "#2b3254";
    ctx.fillRect(px - 2, py - 8, 4, 4);
    if (jump >= 1 || (i + Math.floor(time * 4)) % 3 === 0) {
      ctx.fillStyle = stickColor;
      ctx.fillRect(px + 3, py - 10, 1, 5);
    }
  }
}

export function drawPixelCallout(ctx, x, y, text, color = "#fff0a6", scale = 1, opts = null) {
  if (!text || ctx.__isReflection || ctx.__isPreview) return;
  if (ctx.__hiDpiQueue) {
    ctx.__hiDpiQueue.push({
      kind: "callout",
      x,
      y,
      text: String(text),
      color,
      scale: Number(scale) || 1,
      alpha: typeof ctx.globalAlpha === "number" ? ctx.globalAlpha : 1,
      pill: Boolean(opts?.pill)
    });
    return;
  }
  const ix = Math.round(x);
  const iy = Math.round(y);
  const fs = Math.max(9.5, Math.round(11 * (Number(scale) || 1)));
  ctx.save();
  ctx.imageSmoothingEnabled = true;
  ctx.font = `900 ${fs}px "Nunito", "Plus Jakarta Sans", system-ui, -apple-system, sans-serif`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.lineJoin = "round";
  ctx.miterLimit = 2;
  ctx.strokeStyle = "#0d0b1c";
  ctx.lineWidth = Math.max(2.5, Math.round(fs * 0.28));
  if (opts?.maxWidth) {
    ctx.strokeText(String(text), ix, iy, opts.maxWidth);
    ctx.fillStyle = color;
    ctx.fillText(String(text), ix, iy, opts.maxWidth);
  } else {
    ctx.strokeText(String(text), ix, iy);
    ctx.fillStyle = color;
    ctx.fillText(String(text), ix, iy);
  }
  ctx.restore();
}

export function drawCrtMicroLines(ctx, w, h, opacity = 0.04) {
  ctx.save();
  ctx.globalAlpha = Math.min(0.05, Math.max(0, opacity));
  ctx.fillStyle = "#0d0b1c";
  for (let y = 0; y < h; y += 3) {
    ctx.fillRect(0, y, w, 1);
  }
  ctx.restore();
}

export const PixelAtlas32 = Object.freeze({
  PALETTE_64,
  CAMPAIGN_PALETTES,
  getPixelTile,
  fillTiledRect,
  getPixelSprite,
  drawPixelSprite,
  prebakeAllPixelAssets,
  drawBayerBackdrop,
  drawBayerSplitBackdrop,
  drawBayerLightCone,
  drawDitheredHalo,
  drawDitheredShadow,
  drawPixelMountainRidge,
  drawPixelBanner,
  drawPixelGear,
  drawPixelCrowdWave,
  drawPixelCallout,
  drawCrtMicroLines
});
