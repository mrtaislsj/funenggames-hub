// PixelAtlas32 — Pre-Baked HD-2D 32-Bit Pixel-Art Sprite Sheets, Seamless PBR-Feel Tilesets,
// Hue-Shifted 64-Color Ramps, Automatic Rim/Bounce Lighting, Flip/Flash Caches & 4x4 Ordered Bayer Dithering.
// Zero per-frame getImageData loops: every tile, sprite frame, outline, and dither band is baked once lazily
// into offscreen <canvas> atlases and blitted with imageSmoothingEnabled = false.
// Strictly ZERO Unicode emojis, ZERO SVG elements, and ZERO pure #000000 / #FFFFFF lazy shading.

const BAYER_4X4 = [
  [0, 8, 2, 10],
  [12, 4, 14, 6],
  [3, 11, 1, 9],
  [15, 7, 13, 5]
];

// Hue-Shifted 64-Color Master 32-Bit Palette
// Shadows shift cool toward deep indigo/plum/abyssal teal; highlights shift warm toward cream/amber/ice cyan.
export const PALETTE_64 = Object.freeze({
  ".": null,
  K: "#0d0b1c", // 1px chromatic violet-obsidian ink outline (never flat #000000)
  D: "#151329", // deep indigo shadow
  S: "#232642", // cool slate armor shadow
  M: "#3c466b", // brushed steel mid
  L: "#6d7da6", // cool steel highlight
  W: "#fdf6e2", // warm ivory cream peak highlight (never flat #ffffff)
  I: "#cfe2f5", // ice-silver rim highlight
  // Crimson / Rose / Magma Ramp (cool plum shadow -> warm coral highlight)
  r: "#3d0b24",
  R: "#8c1639",
  C: "#d9264e",
  F: "#ff7a8a",
  // Amber / Gold / Fire Ramp (burnt umber shadow -> sunlit cream-gold)
  o: "#5e2114",
  O: "#cc4e14",
  A: "#f78e2c",
  g: "#633212",
  G: "#cf7917",
  Y: "#f7c631",
  y: "#fff0a6",
  // Emerald / Forest / Moss Ramp (deep teal shadow -> warm lime-mint highlight)
  e: "#0b3b36",
  E: "#0f7a5c",
  J: "#1fb879",
  j: "#8cf0b6",
  // Cobalt / Sky / Caustic Cyan Ramp (midnight indigo shadow -> ice cyan)
  b: "#141e4d",
  B: "#1f4bc4",
  U: "#3c84f5",
  c: "#0b2e42",
  T: "#12a8c9",
  t: "#8cf2ff",
  // Amethyst / Arcane / Dusk Ramp
  p: "#26104f",
  P: "#5d24b8",
  V: "#9e4ef2",
  v: "#e8cdfc",
  // Timber / Stone / Terracotta / Parchment Ramp
  w: "#361812",
  H: "#66331b",
  h: "#9e5527",
  n: "#cfa072",
  N: "#fae3b4",
  m: "#7d4422",
  // Foliage / Stone Neutral Ramp
  z: "#1b2436",
  Z: "#4a5670",
  q: "#7f8da6",
  Q: "#b8c7de"
});

export const BIOME_PALETTES = Object.freeze({
  colosseum: { sky: ["#100d26", "#1f1947", "#3a2563", "#6e3875"], ambient: "#130f2b", key: "#ffe7a3" },
  foundry: { sky: ["#120c1c", "#291224", "#541c24", "#8f341e"], ambient: "#1a0d18", key: "#ffb36b" },
  sunset_siege: { sky: ["#1c1336", "#45214f", "#8c3b4a", "#db7b3b"], ambient: "#1d132b", key: "#ffd584" },
  harbour_dawn: { sky: ["#1a2b4c", "#355c7d", "#c06c84", "#f6a97a"], ambient: "#122238", key: "#ffe9b8" },
  tokyo_arcade: { sky: ["#110b29", "#24144a", "#471c6b", "#1c1238"], ambient: "#140c29", key: "#ff9de6" },
  cyber_core: { sky: ["#091322", "#0f243d", "#163b5c", "#0c1b2e"], ambient: "#0a1524", key: "#8cf2ff" },
  rain_hangar: { sky: ["#0c1220", "#18243b", "#283a59", "#131c2e"], ambient: "#0e1524", key: "#ffd275" },
  alchemist: { sky: ["#140d26", "#261845", "#38245e", "#1c1330"], ambient: "#160e29", key: "#9ef7d4" },
  demon_citadel: { sky: ["#140917", "#330f21", "#691926", "#b83c28"], ambient: "#1c0a14", key: "#ff8566" },
  crystal_cavern: { sky: ["#0b1326", "#142645", "#1c4061", "#0f1e36"], ambient: "#0c162b", key: "#8cf2ff" },
  magma_shaft: { sky: ["#120e1c", "#261621", "#57201e", "#a83e19"], ambient: "#1a0e14", key: "#ff9e5e" },
  desert_night: { sky: ["#0b0f26", "#162147", "#263869", "#3d3359"], ambient: "#0d132b", key: "#99f7ab" },
  low_orbit: { sky: ["#090c1f", "#111b3b", "#1b3159", "#284b73"], ambient: "#0a1024", key: "#8cf2ff" },
  izakaya_alley: { sky: ["#170e1c", "#2e1829", "#54262e", "#26141c"], ambient: "#1c0f18", key: "#ffd18c" },
  cyber_vault: { sky: ["#0a0e1f", "#141d38", "#241838", "#120c21"], ambient: "#0d1124", key: "#ff7a8a" },
  sky_sanctuary: { sky: ["#14325c", "#235789", "#468faf", "#89c2d9"], ambient: "#102542", key: "#fff0a6" },
  storm_ascent: { sky: ["#142447", "#274472", "#415a80", "#22183b"], ambient: "#141933", key: "#ffe49e" }
});

const _spriteCache = new Map();
const _tileCache = new Map();
const _patternCache = new WeakMap();
const _ditherBandCache = new Map();
let _grainCanvas = null;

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

function parseHexRgb(hex) {
  const clean = String(hex || "#151329").replace("#", "");
  const full = clean.length === 3
    ? clean[0] + clean[0] + clean[1] + clean[1] + clean[2] + clean[2]
    : clean.padEnd(6, "0");
  const num = parseInt(full.slice(0, 6), 16) || 0;
  return [(num >> 16) & 255, (num >> 8) & 255, num & 255];
}

function rgbToHex(r, g, b) {
  const cl = (v) => Math.max(8, Math.min(250, Math.round(v)));
  return (
    "#" +
    [cl(r), cl(g), cl(b)]
      .map((n) => n.toString(16).padStart(2, "0"))
      .join("")
  );
}

// Hue-shifted highlight (+warm cream) and cool bounce shadow (+indigo/teal)
function shiftRimHighlight(hex) {
  const [r, g, b] = parseHexRgb(hex);
  return rgbToHex(r + 36, g + 32, b + 18);
}

function shiftCoolBounce(hex) {
  const [r, g, b] = parseHexRgb(hex);
  return rgbToHex(r * 0.72 + 12, g * 0.76 + 18, b * 0.86 + 34);
}

/**
 * Bakes a 2D pixel grid with:
 * - Automatic top-left warm key-light rim highlight on exposed interior top-left edges
 * - Automatic bottom-right cool bounce light on bottom-right interior edges
 * - Automatic 1px chromatic ink (#0d0b1c) outline around silhouette
 * - Optional flipped and 2-frame warm ivory hit-flash variants
 */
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

  // Apply subtle top-left warm key rim & bottom-right cool bounce shading before outline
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
        if (emptyTop && emptyLeft) {
          shaded[y][x] = shiftRimHighlight(base);
        } else if (emptyBot && emptyRight) {
          shaded[y][x] = shiftCoolBounce(base);
        }
      }
    }
    for (let y = 0; y < h; y += 1) {
      for (let x = 0; x < w; x += 1) filled[y][x] = shaded[y][x];
    }
  }

  if (autoOutline) {
    const outlineColor = flash ? "#ffe7a3" : palette.K || "#0d0b1c";
    const outlineMask = [];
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
            outlineMask.push([x, y]);
            break;
          }
        }
      }
    }
    for (const [ox, oy] of outlineMask) {
      filled[oy][ox] = outlineColor;
    }
  }

  for (let y = 0; y < h; y += 1) {
    for (let x = 0; x < w; x += 1) {
      const c = filled[y][x];
      if (!c) continue;
      ctx.fillStyle = c;
      ctx.fillRect(x, y, 1, 1);
    }
  }
  return cvs;
}

/* =========================================================================
   1. SEAMLESS 16x16 PBR-FEEL PIXEL TILESET BAKERY (19 TEXTURED MATERIALS)
   ========================================================================= */

function hash2D(x, y, seed = 1) {
  let n = Math.imul(x + 37, 374761393) ^ Math.imul(y + 91, 668265263) ^ Math.imul(seed + 13, 1274126177);
  n = Math.imul(n ^ (n >>> 13), 1274126177);
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
}

function bakeSeamlessTile(tileId, frame = 0) {
  const size = 16;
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
      const h = hash2D(x, y, frame + 7);
      if (tileId === "ashlar_brick" || tileId === "mossy_ruins") {
        const row = Math.floor(y / 8);
        const offset = (row % 2) * 8;
        const bx = (x + offset) % 16;
        const by = y % 8;
        let col = h < 0.25 ? "#38415c" : h > 0.78 ? "#4e5b7d" : "#434e6e";
        if (by === 0 || bx === 0) col = "#191c30"; // mortar seam
        else if (by === 1 || bx === 1) col = "#6c7ca3"; // warm top-left bevel
        else if (by === 7 || bx === 15) col = "#262c45"; // bottom-right AO
        if (tileId === "mossy_ruins" && ((by <= 2 && h > 0.48) || (by === 3 && h > 0.72))) {
          col = h > 0.76 ? "#36c275" : "#157a54";
        }
        put(x, y, col);
      } else if (tileId === "riveted_steel") {
        let col = (x + y) % 4 === 0 && h > 0.45 ? "#4a587a" : h < 0.2 ? "#2f3954" : "#3b4766";
        if (x === 0 || y === 0) col = "#6d7fa8";
        else if (x === 15 || y === 15) col = "#191e33";
        if ((x === 2 || x === 13) && (y === 2 || y === 13)) col = "#9fb3db";
        if ((x === 3 || x === 14) && (y === 3 || y === 14)) col = "#181d30";
        put(x, y, col);
      } else if (tileId === "corrugated_hangar") {
        const rib = x % 4;
        let col = rib === 0 ? "#1b2238" : rib === 1 ? "#4c5b80" : rib === 2 ? "#354161" : "#252e47";
        if (y === 15) col = "#141829";
        if (h > 0.9 && y > 9) col = "#753b22"; // subtle rust weathering streak
        put(x, y, col);
      } else if (tileId === "dark_timber" || tileId === "wood_grain") {
        const bright = tileId === "wood_grain";
        const plankY = y % 8;
        const grain = Math.sin(x * 0.6 + (y >> 3) * 2.1) * 0.5 + h * 0.5;
        let col = bright
          ? grain > 0.62 ? "#ab6332" : grain < 0.28 ? "#753c1b" : "#8f4d24"
          : grain > 0.62 ? "#6e381d" : grain < 0.28 ? "#3d1c12" : "#542916";
        if (plankY === 0) col = "#211014";
        else if (plankY === 1) col = bright ? "#c77d46" : "#874927";
        if (plankY === 4 && (x === 2 || x === 13)) col = "#261419"; // iron nail head
        put(x, y, col);
      } else if (tileId === "granite_cobble") {
        const cx = ((x + (y >= 8 ? 4 : 0)) % 8) - 3.5;
        const cy = (y % 8) - 3.5;
        const d = Math.hypot(cx, cy);
        let col = d > 3.6 ? "#1b1e33" : cx + cy < -1 ? "#7a89ad" : cx + cy > 1.8 ? "#343c57" : "#535f80";
        put(x, y, col);
      } else if (tileId === "volcanic_basalt") {
        const crack = Math.abs(((x * 3 + y * 5) % 16) - 8) <= 1 && h > 0.38;
        let col = crack ? "#120d1f" : h > 0.72 ? "#392c47" : h < 0.25 ? "#1e172b" : "#2a2138";
        put(x, y, col);
      } else if (tileId === "lava_crust") {
        const wave = Math.sin((x + frame * 4) * 0.45) + Math.cos((y - frame * 3) * 0.45);
        let col = "#2b121e";
        if (wave > 0.85) col = "#fff0a6";
        else if (wave > 0.35) col = "#f79625";
        else if (wave > -0.15) col = "#cf381d";
        else if (h > 0.65) col = "#471723";
        put(x, y, col);
      } else if (tileId === "lush_grass") {
        let col = h > 0.74 ? "#2ec97a" : h < 0.25 ? "#0f6b52" : "#1a9665";
        if (y <= 1) col = "#6ef0a8";
        if (h > 0.95) col = "#ffe48f"; // tiny flower speck
        put(x, y, col);
      } else if (tileId.startsWith("foliage_")) {
        const pal =
          tileId === "foliage_pine"
            ? ["#0c3b38", "#136352", "#22916c", "#5cd69b"]
            : tileId === "foliage_palm"
              ? ["#124538", "#1d7a50", "#3bc46e", "#9bf2a0"]
              : tileId === "foliage_willow"
                ? ["#0f4247", "#187570", "#2eb599", "#8af2cf"]
                : ["#114234", "#1b734a", "#2dad62", "#7ee892"];
        const shade = (16 - y) * 0.045 + (16 - x) * 0.02 + h * 0.45;
        const idx = Math.max(0, Math.min(3, Math.floor(shade * 2.6)));
        put(x, y, pal[idx]);
      } else if (tileId === "ice_crystal") {
        const diag = (x + y) % 16;
        let col = diag < 3 ? "#d4f9ff" : diag < 7 ? "#67d8f5" : diag < 12 ? "#2589bd" : "#144975";
        if (x === 0 || y === 0) col = "#e8fcff";
        put(x, y, col);
      } else if (tileId === "sandy_dune") {
        const crest = Math.round(Math.sin(x * 0.4) * 2) + 8;
        let col = y < crest ? "#f7d488" : y === crest ? "#faeab9" : "#c78d46";
        if (h > 0.85) col = "#ad7232";
        put(x, y, col);
      } else if (tileId === "caustic_water") {
        const sx = (x + frame * 3) % 16;
        const sy = (y + frame * 2) % 16;
        const v = Math.sin(sx * 0.52 + sy * 0.35) + Math.cos(sx * 0.35 - sy * 0.55);
        let col = "#0d4a6b";
        if (v > 1.15) col = "#bef8ff";
        else if (v > 0.55) col = "#2ec4db";
        else if (v > -0.25) col = "#14789c";
        put(x, y, col);
      } else if (tileId === "marble_tile") {
        const vein = Math.abs(((x * 2 + y * 3) % 16) - 7) === 0 && h > 0.35;
        let col = vein ? "#9fb3d1" : h > 0.7 ? "#eef2fa" : "#d5e0f0";
        if (x === 0 || y === 0) col = "#fdf6e2";
        else if (x === 15 || y === 15) col = "#7e90b0";
        put(x, y, col);
      } else if (tileId === "velvet_curtain") {
        const fold = Math.sin(((x + frame) / 16) * Math.PI * 4);
        let col = fold > 0.5 ? "#9e1c47" : fold > -0.2 ? "#6b1236" : "#3b0a26";
        if (y === 15) col = "#f7c631"; // gold bullion fringe
        put(x, y, col);
      } else {
        // cyber vault / neon asphalt metallic grid tile
        let col = h > 0.7 ? "#252e4a" : "#1b2238";
        if (x === 0 || y === 0) col = "#3b4c78";
        if (x === 15 || y === 15) col = "#101324";
        if (x === 8 && y === 8) col = "#4970a6";
        put(x, y, col);
      }
    }
  }
  return cvs;
}

export function getPixelTile(tileId, frameIdx = 0) {
  if (!canUseDomCanvas()) return null;
  const maxFrames = tileId === "caustic_water" ? 6 : tileId === "lava_crust" || tileId === "velvet_curtain" ? 4 : 1;
  const f = Math.abs(Math.floor(frameIdx)) % maxFrames;
  const key = `${tileId}|${f}`;
  if (_tileCache.has(key)) return _tileCache.get(key);
  const baked = bakeSeamlessTile(tileId, f);
  if (baked) _tileCache.set(key, baked);
  return baked;
}

/**
 * Fills a rectangle using a pre-baked seamless 16x16 pixel tile (cached CanvasPattern per context)
 * plus optional 1px warm top highlight and 1px cool bottom ambient occlusion edge.
 */
export function fillTiledRect(
  ctx,
  tileId,
  x,
  y,
  w,
  h,
  { frame = 0, scrollX = 0, scrollY = 0, topTrim = null, bottomTrim = null, borderInk = false } = {}
) {
  const rx = Math.round(x);
  const ry = Math.round(y);
  const rw = Math.max(1, Math.round(w));
  const rh = Math.max(1, Math.round(h));
  const tile = getPixelTile(tileId, frame);
  if (!tile) {
    ctx.fillStyle = "#252b42";
    ctx.fillRect(rx, ry, rw, rh);
    return;
  }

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
    for (let ty = 0; ty < rh; ty += 16) {
      for (let tx = 0; tx < rw; tx += 16) {
        const sw = Math.min(16, rw - tx);
        const sh = Math.min(16, rh - ty);
        ctx.drawImage(tile, 0, 0, sw, sh, rx + tx, ry + ty, sw, sh);
      }
    }
  }
  ctx.restore();

  if (topTrim) {
    ctx.fillStyle = topTrim;
    ctx.fillRect(rx, ry, rw, 1);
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
   2. MULTI-FRAME 32-BIT PIXEL SPRITE MATRICES (CHARACTERS, BOSSES, PROPS)
   ========================================================================= */

function build6FrameCycle(frameA, frameB, frameC = null) {
  const fC = frameC || frameA;
  return [frameA, frameB, fC, frameB, frameA, fC];
}

const SPRITE_DEFS = {
  jrpg_boss_normal: {
    frames: build6FrameCycle(
      [
        "..pV....Vp......Vp....Vp..",
        ".pVVp..pVVp....pVVp..pVVp.",
        ".pVpPPPPpVppppppVpPPPPpVp.",
        "..pPPPPPPPPVVVVPPPPPPPPp..",
        "..PPPPyYPPPVVVVPPPyYPPPP..",
        ".PPPPyWWyPPPPPPPPyWWyPPPP.",
        "pPPPPPPPPPPVVVVPPPPPPPPPPp",
        "pVPPPPPPCCCCCCCCCCPPPPPPVp",
        "pVVPPPPCCyWCCCCWyCCPPPPVVp",
        ".pVVPPPCCCCCCCCCCCCPPPVVp.",
        "..pVPPPPPPPPPPPPPPPPPPVp..",
        ".pPPPVVPPPPPPPPPPPPVVPPPp.",
        "pPPPVVVVPPPPPPPPPPVVVVPPPp",
        "pPPp.pVVp..pPPp..pVVp.pPPp",
        ".pp...pp...pPPp...pp...pp."
      ],
      [
        ".pVVp..pVVp....pVVp..pVVp.",
        ".pVpPPPPpVppppppVpPPPPpVp.",
        "..pPPPPPPPPVVVVPPPPPPPPp..",
        "..PPPPyYPPPVVVVPPPyYPPPP..",
        ".PPPPyWWyPPPPPPPPyWWyPPPP.",
        "pPPPPPPPPPPVVVVPPPPPPPPPPp",
        "pVPPPPPCCCCCCCCCCCCPPPPPVp",
        "pVVPPPCyWCCCCCCCCWyCPPPVVp",
        ".pVVPPPCCCCCCCCCCCCPPPVVp.",
        "..pVVPPPPPPPPPPPPPPPPVVp..",
        ".pPPPVVVPPPPPPPPPPVVVPPPp.",
        "pPPPPVVVPPPPPPPPPPVVVPPPPp",
        "pPPp..pVp..pPPp..pVp..pPPp",
        "pp.....p...pPPp...p.....pp",
        "...........pppp..........."
      ]
    )
  },
  jrpg_boss_phase2: {
    frames: build6FrameCycle(
      [
        ".yA......Ay....yA......Ay.",
        "yOOr....rOOy..yOOr....rOOy",
        ".rCRRRRRRCrrrrrrCRRRRRRCr.",
        "..RRRRyWRRRCCCCRRRyWRRRR..",
        ".RRRRyWWyRRRRRRRRyWWyRRRR.",
        "rRRRRRRRRRRCCCCRRRRRRRRRRr",
        "rCRRRRRYYYYYYYYYYYYRRRRRCr",
        "rCCRRRYWWYYYYYYYYWWYRRRCCr",
        ".rCCRRRYYYYYYYYYYYYRRRCCr.",
        "..rCRRRRRRRRRRRRRRRRRRCr..",
        ".rRRRCCRRRRRRRRRRRRCCRRRr.",
        "rRRRCCCCRRRRRRRRRRCCCCRRRr",
        "rRRr.rCCr..rRRr..rCCr.rRRr",
        ".rr...rr...rRRr...rr...rr."
      ],
      [
        "yA........Ay..yA........Ay",
        ".rOR....ROr....rOR....ROr.",
        "..rCRRRRRCrrrrrrCRRRRRCr..",
        "..RRRRyWRRRCCCCRRRyWRRRR..",
        "rRRRRyWWyRRRRRRRRyWWyRRRRr",
        "rCRRRRRRRRRCCCCRRRRRRRRRCr",
        "rCCRRRYYYYYYYYYYYYYYRRRCCr",
        ".rCCRRYWWYYYYYYYYWWYRRCCr.",
        "..rCCRRYYYYYYYYYYYYRRCCr..",
        ".rRRRCCRRRRRRRRRRRRCCRRRr.",
        "rRRRRCCCRRRRRRRRRRCCCRRRRr",
        "rRRr..rCr..rRRr..rCr..rRRr",
        "rr.........rRRr.........rr",
        "...........rrrr..........."
      ]
    )
  },
  dragon_wyrm: {
    frames: build6FrameCycle(
      [
        "....rC......rC........",
        "...rCCR....rCCR..yA...",
        "..rCCRRRRRRCCRR.yWWy..",
        ".rCRRRyWRRRyWRRR.yAy..",
        "rCCRRRRRRRRRRRRR..y...",
        "rCRRRRRCCCCRRRRRR.....",
        ".rRRRRCCCCCCRRRRRr....",
        "..rRRRCCCCCCRRRRCCr...",
        "..rRRRRRRRRRRRRRCCCr..",
        ".rRRRRRyyyyRRRRRRCCr..",
        "rRRRRRyyyyyyRRRRRrr...",
        "rRRr..rRRRRr..rRRr....",
        ".rr....rrrr....rr....."
      ],
      [
        "...rCC......rCC.......",
        "..rCCCR....rCCCR..yAy.",
        ".rCCRRRRRRRCCRRR.yWWWy",
        "rCCRRRyWRRRyWRRR..yOOy",
        "rCRRRRRRRRRRRRRR...yy.",
        ".rRRRRCCCCCCRRRRr.....",
        "..rRRRCCCCCCRRRRCCr...",
        "..rRRRCCCCCCRRRRCCCr..",
        ".rRRRRRRRRRRRRRRRCCr..",
        "rRRRRRyyyyyyRRRRRrr...",
        "rRRRRyyyyyyyyRRRRr....",
        ".rRr..rRRRRr..rRr.....",
        "..r....rrrr....r......"
      ]
    )
  },
  stone_titan: {
    frames: build6FrameCycle(
      [
        "....SLLLLLLS....",
        "...SLMMMMMMLS...",
        "..SLMMyWWMMyLS..",
        "..SLMMMMMMMMMS..",
        ".SLLMMTTTTMMLLS.",
        "SLMMMMTttTMMMMLS",
        "SLMMMMTTTTMMMMLS",
        "SLLMMMMMMMMMMLLS",
        ".SLMMMMMMMMMMLS.",
        "..SLMMM..MMMLS..",
        "..SLMMS..SMMLS..",
        "..SLLS....SLLS.."
      ],
      [
        "....SLLLLLLS....",
        "...SLMMMMMMLS...",
        "..SLMMyWWMMyLS..",
        ".SLLMMMMMMMMLLS.",
        "SLMMMMTTTTMMMMLS",
        "SLMMMTttttTMMMLS",
        "SLMMMMTTTTMMMMLS",
        ".SLLMMMMMMMMLLS.",
        "..SLMMMMMMMMMS..",
        "..SLMMM..MMMLS..",
        ".SLLMS....SMLLS.",
        ".SLLS......SLLS."
      ]
    )
  },
  knight_striker: {
    frames: build6FrameCycle(
      [
        "....RCCR...I.",
        "...RCCCCR.IW.",
        "...RCnNnR.I..",
        "..SRCCCCRSY..",
        "..SMRCCRMS...",
        "...SMMMMS....",
        "...SM..MS....",
        "..SS....SS..."
      ],
      [
        "....RCCR....I",
        "...RCCCCR..IW",
        "...RCnNnR.IW.",
        "..SRCCCCRSY..",
        "..SMRCCRMS...",
        "...SMMMMS....",
        "..SM....MS...",
        "..S......S..."
      ],
      [
        "...RCCR.....I",
        "..RCCCCR...IW",
        "..RCnNnR..IW.",
        ".SRCCCCRSSY..",
        "..SMRCCRMS...",
        "...SMMMMS....",
        "...SM..MS....",
        "...S....S...."
      ]
    )
  },
  knight_medic: {
    frames: build6FrameCycle(
      [
        "....EJJJE..y.",
        "...EJJJJJEyWy",
        "...EJnNnJE.y.",
        "..SEJWWJESH..",
        "..SMEJJEMSH..",
        "...SMMMMS....",
        "...SM..MS....",
        "..SS....SS..."
      ],
      [
        "....EJJJE..W.",
        "...EJJJJJEyWy",
        "...EJnNnJE.y.",
        "..SEJWWJESH..",
        "..SMEJJEMSH..",
        "...SMMMMS....",
        "..SM....MS...",
        "..S......S..."
      ]
    )
  },
  knight_tank: {
    frames: build6FrameCycle(
      [
        "...BUUUUB....",
        "..BUUUUUUB...",
        "..BUnNNnUBTTT",
        ".SBUUUUUUBTtT",
        ".SMBUUUUBMTtT",
        "..SMMMMMMSTTT",
        "..SMM..MMS...",
        ".SSS....SSS.."
      ],
      [
        "...BUUUUB....",
        "..BUUUUUUBTTT",
        "..BUnNNnUBTtT",
        ".SBUUUUUUBTtT",
        ".SMBUUUUBMTTT",
        "..SMMMMMMS...",
        "..SM....MS...",
        "..SS....SS..."
      ]
    )
  },
  knight_rune: {
    frames: build6FrameCycle(
      [
        "....TTTTT..t.",
        "...TTTTTTTtWt",
        "...TTnNnTT.T.",
        "..STTTTTTSY..",
        "..SMTTTTMS...",
        "...SMMMMS....",
        "...SM..MS....",
        "..SS....SS..."
      ],
      [
        "....TTTTT...t",
        "...TTTTTTT.tW",
        "...TTnNnTTtT.",
        "..STTTTTTSY..",
        "..SMTTTTMS...",
        "...SMMMMS....",
        "..SM....MS...",
        "..S......S..."
      ]
    )
  },
  hero_puller_red: {
    frames: build6FrameCycle(
      [
        "....RCCR...",
        "...RCCCCR..",
        "...RCnNnR..",
        "..RRCCCCRR.",
        ".RCCCCCCCCR",
        "...SMMMMS..",
        "..SM...SM..",
        ".SS.....SS."
      ],
      [
        "...RCCR....",
        "..RCCCCR...",
        "..RCnNnR...",
        ".RRCCCCRRR.",
        "..RCCCCCCCR",
        "..SMMMMS...",
        ".SM....SM..",
        "SS......SS."
      ]
    )
  },
  hero_puller_blue: {
    frames: build6FrameCycle(
      [
        "...BUUUB...",
        "..BUUUUUB..",
        "..BUnNnUB..",
        ".BBUUUUUBB.",
        "BUUUUUUUUUB",
        "..SMMMMS...",
        "..MS...MS..",
        ".SS.....SS."
      ],
      [
        "....BUUUB..",
        "...BUUUUUB.",
        "...BUnNnUB.",
        ".BBBUUUUUBB",
        "BUUUUUUUUUB",
        "...SMMMMS..",
        "..MS....MS.",
        ".SS......SS"
      ]
    )
  },
  pixel_miner: {
    frames: build6FrameCycle(
      [
        "...YYYYYY...I.",
        "..YYYYYYYY.ILI",
        "...nNNNNn...H.",
        "..BBBUUUBBH...",
        "..BBUUUUUBH...",
        "...SMMMMS.....",
        "...SM..MS.....",
        "..SS....SS...."
      ],
      [
        "...YYYYYY.....",
        "..YYYYYYYY....",
        "...nNNNNn..II.",
        "..BBBUUUBBHHLI",
        "..BBUUUUUB..I.",
        "...SMMMMS.....",
        "..SM....MS....",
        "..S......S...."
      ]
    )
  },
  minecart: {
    frames: build6FrameCycle(
      [
        "..yY.tT.Vv.Yy...",
        ".yYYtTTvVVyYYy..",
        "LLLLLLLLLLLLLLLL",
        "SMMMMMMMMMMMMMMS",
        ".SMMLLLLLLLLMMMS",
        ".SMMMMMMMMMMMMMS",
        "..SSSSSSSSSSSS..",
        "...SLLS....SLLS.",
        "...SLLS....SLLS."
      ],
      [
        "..tT.yY.Yy.Vv...",
        ".tTTyYYyYYvVVv..",
        "LLLLLLLLLLLLLLLL",
        "SMMMMMMMMMMMMMMS",
        ".SMMLLLLLLLLMMMS",
        ".SMMMMMMMMMMMMMS",
        "..SSSSSSSSSSSS..",
        "...SLMS....SLMS.",
        "...SMLS....SMLS."
      ]
    )
  },
  treasure_chest: {
    frames: [
      [
        "..YYYYYYYYYYYY..",
        ".YhhhhhhhhhhhhY.",
        "YhhYYYYYYYYYYhhY",
        "YhHHHHHHHHHHHHhY",
        "YYYYYYYYyWYYYYYY",
        "YhhhhhhhhhhhhhhY",
        "YhHHHHHHHHHHHHhY",
        ".YYYYYYYYYYYYYY."
      ],
      [
        ".YYYYYYYYYYYYYY.",
        "YhhhhhhhhhhhhhhY",
        ".YYYYYYYYYYYYYY.",
        "..yWyttYYttyWy..",
        "YYYYYYYYyWYYYYYY",
        "YhhhhhhhhhhhhhhY",
        "YhHHHHHHHHHHHHhY",
        ".YYYYYYYYYYYYYY."
      ]
    ]
  },
  crystal_amethyst: {
    frames: [
      [
        "....vV....",
        "...vVVp...",
        "..vVVVVp..",
        ".vVVPPVVp.",
        "vVVPPPPVVp",
        ".pPPPPPPp."
      ],
      [
        "....Wv....",
        "...WVVp...",
        "..vWVVVp..",
        ".vVVPPVVp.",
        "vVVPPPPVVp",
        ".pPPPPPPp."
      ]
    ]
  },
  crystal_emerald: {
    frames: [
      [
        "....jJ....",
        "...jJJe...",
        "..jJJJJe..",
        ".jJJEEJJe.",
        "jJJEEEEJJe",
        ".eEEEEEEe."
      ],
      [
        "....Wj....",
        "...WJJe...",
        "..jWJJJe..",
        ".jJJEEJJe.",
        "jJJEEEEJJe",
        ".eEEEEEEe."
      ]
    ]
  },
  crystal_gold: {
    frames: [
      [
        "....yY....",
        "...yYYg...",
        "..yYYYYg..",
        ".yYYGGYYg.",
        "yYYGGGGYYg",
        ".gGGGGGGg."
      ],
      [
        "....Wy....",
        "...WYYg...",
        "..yWYYYg..",
        ".yYYGGYYg.",
        "yYYGGGGYYg",
        ".gGGGGGGg."
      ]
    ]
  },
  ramen_bowl: {
    frames: build6FrameCycle(
      [
        "...W....W....W...",
        "..W....W....W....",
        ".yyyyyyyyyyyyyyy.",
        "WWWWWWWWWWWWWWWWW",
        "RRRRRRRRRRRRRRRRR",
        ".RYYYYYYYYYYYYYR.",
        "..RRRRRRRRRRRRR..",
        "....RRRRRRRRR...."
      ],
      [
        "..W....W....W....",
        "...W....W....W...",
        ".yyyyyyyyyyyyyyy.",
        "WWWWWWWWWWWWWWWWW",
        "RRRRRRRRRRRRRRRRR",
        ".RYYYYYYYYYYYYYR.",
        "..RRRRRRRRRRRRR..",
        "....RRRRRRRRR...."
      ]
    )
  },
  topping_chashu: {
    frames: [
      [
        "..hhhhhh..",
        ".hnnnnnnh.",
        "hnnHHHHnnh",
        ".hnnnnnnh.",
        "..hhhhhh.."
      ]
    ]
  },
  topping_egg: {
    frames: [
      [
        "..WWWWWW..",
        ".WWYYYYWW.",
        "WWYYOOYYWW",
        ".WWYYYYWW.",
        "..WWWWWW.."
      ]
    ]
  },
  topping_scallion: {
    frames: [
      [
        ".jJ..Jj.",
        "jJJeJJJj",
        ".eJ..Je."
      ]
    ]
  },
  topping_naruto: {
    frames: [
      [
        "..WWWWWW..",
        ".WWFFFFWW.",
        "WWFFWWFFWW",
        ".WWFFFFWW.",
        "..WWWWWW.."
      ]
    ]
  },
  climber_hero: {
    frames: build6FrameCycle(
      [
        "...TTTT...",
        "..TTTTTT..",
        "..TnNNnT..",
        ".YTTTTTTY.",
        "..TTTTTT..",
        "..SM..MS..",
        ".SS....SS."
      ],
      [
        "...TTTT.Y.",
        "..TTTTTTY.",
        "..TnNNnT..",
        "..TTTTTT..",
        "..SMMMMS..",
        ".SM....MS.",
        ".S......S."
      ]
    )
  },
  golden_crown: {
    frames: build6FrameCycle(
      [
        "y...yY...y",
        "Yy.yYYy.yY",
        "YYYYYYYYYY",
        "YCRYYYYTCY",
        "YYYYYYYYYY"
      ],
      [
        "W...Wy...W",
        "yY.yWWy.Yy",
        "YYYYYYYYYY",
        "YTCYYYYCRY",
        "YYYYYYYYYY"
      ]
    )
  },
  safari_lion: {
    frames: build6FrameCycle(
      [
        "..hHHHHh....",
        ".hHYYYYHh...",
        "hHYKWWKYHh..",
        "hHYYYYYYHhhY",
        ".hHYYYYHHHH.",
        "..YYYYYYYY..",
        "..YY....YY.."
      ],
      [
        "..hHHHHh....",
        ".hHYYYYHh..Y",
        "hHYKWWKYHhh.",
        "hHYYYYYYHH..",
        ".hHYYYYHHH..",
        ".YYYYYYYY...",
        ".YY......YY."
      ]
    )
  },
  safari_falcon: {
    frames: build6FrameCycle(
      [
        "h..........h",
        "hh..TTTT..hh",
        ".hhTTWWTTTh.",
        "..TTTTTTTTY.",
        "...TTTTTT...",
        "....Y..Y...."
      ],
      [
        "....TTTT....",
        "...TTWWTTT..",
        ".hhTTTTTTTTY",
        "hh.TTTTTT...",
        "....Y..Y...."
      ]
    )
  },
  safari_turtle: {
    frames: build6FrameCycle(
      [
        "...EEEEEE...",
        "..EJJeeJJE..",
        ".EJeeJJeeJE.",
        "EEJJJJJJJJEE",
        "jEEEEEEEEEEW",
        ".jjj....jjKW",
        ".jj......jj."
      ],
      [
        "...EEEEEE...",
        "..EJJeeJJE..",
        ".EJeeJJeeJE.",
        "EEJJJJJJJJEE",
        ".EEEEEEEEEEW",
        "..jj....jjKW",
        "..jj....jj.."
      ]
    )
  },
  safari_fox: {
    frames: build6FrameCycle(
      [
        ".O......O...",
        "OAO....OAO..",
        "OAAOOOOAAO..",
        "OAAKWWKAAOWW",
        ".OAAWWAAOOWW",
        "..OOOOOOOOW.",
        "..OO...OO..."
      ],
      [
        ".O......O...",
        "OAO....OAO.W",
        "OAAOOOOAAOWW",
        "OAAKWWKAAOOW",
        ".OAAWWAAOO..",
        ".OOOOOOOO...",
        ".OO.....OO.."
      ]
    )
  },
  ufo_saucer: {
    frames: build6FrameCycle(
      [
        "......tttttt......",
        "....ttTTTTTTtt....",
        "...tTTTWWWWTTTt...",
        ".LLMSSSSSSSSSSMMLL",
        "LMMMMjYMMMMYjMMMML",
        ".SSSSSSSSSSSSSSSS.",
        "....jj......jj...."
      ],
      [
        "......tttttt......",
        "....ttTTTTTTtt....",
        "...tTTTWWWWTTTt...",
        ".LLMSSSSSSSSSSMMLL",
        "LMMMMYjMMMMjYMMMML",
        ".SSSSSSSSSSSSSSSS.",
        "....YY......YY...."
      ]
    )
  },
  orbital_asteroid: {
    frames: build6FrameCycle(
      [
        "...hHHHHh...",
        ".hhHnnnnHhh.",
        "hHHnHHHHnHHh",
        "hHHHHHHHHHHh",
        ".hHHwHHwHHh.",
        "..hhHHHHhh.."
      ],
      [
        "...hHHHHh...",
        ".hhHHHHnnHh.",
        "hHHwHHHHnHHh",
        "hHHHHHHHHHHh",
        ".hHHnHHwHHh.",
        "..hhHHHHhh.."
      ]
    )
  },
  racing_pod: {
    frames: build6FrameCycle(
      [
        "......II......",
        "....IICCCCII..",
        "..IICCtWWtCCII",
        "yACCCCCCCCCCCC",
        "yACCCCCCCCCCCC",
        "..IICCCCCCCCII",
        "....II....II.."
      ],
      [
        "......II......",
        "....IICCCCII..",
        "..IICCtWWtCCII",
        "WyCCCCCCCCCCCC",
        "WyCCCCCCCCCCCC",
        "..IICCCCCCCCII",
        "....II....II.."
      ]
    )
  },
  racing_pod_blue: {
    frames: build6FrameCycle(
      [
        "......II......",
        "....IIUUUUII..",
        "..IIUUtWWtUUII",
        "tTUUUUUUUUUUUU",
        "tTUUUUUUUUUUUU",
        "..IIUUUUUUUUII",
        "....II....II.."
      ],
      [
        "......II......",
        "....IIUUUUII..",
        "..IIUUtWWtUUII",
        "WtUUUUUUUUUUUU",
        "WtUUUUUUUUUUUU",
        "..IIUUUUUUUUII",
        "....II....II.."
      ]
    )
  },
  hot_air_balloon: {
    frames: build6FrameCycle(
      [
        "...CCCCCC...",
        ".CCYYYYYYCC.",
        "CCFFFFFFFFCC",
        "CCWWWWWWWWCC",
        ".CCCCCCCCCC.",
        "..CCCCCCCC..",
        "...S....S...",
        "...yA..Ay...",
        "...hhhhhh...",
        "...hHHHHh..."
      ],
      [
        "...CCCCCC...",
        ".CCYYYYYYCC.",
        "CCFFFFFFFFCC",
        "CCWWWWWWWWCC",
        ".CCCCCCCCCC.",
        "..CCCCCCCC..",
        "...S.yW.S...",
        "...S.yA.S...",
        "...hhhhhh...",
        "...hHHHHh..."
      ]
    )
  },
  torch_sconce: {
    frames: build6FrameCycle(
      [
        "..y..",
        ".yWy.",
        ".AOA.",
        "..H..",
        "..H..",
        ".SSS."
      ],
      [
        ".y...",
        ".yWy.",
        ".OAO.",
        "..H..",
        "..H..",
        ".SSS."
      ],
      [
        "...y.",
        ".yWy.",
        ".AOA.",
        "..H..",
        "..H..",
        ".SSS."
      ]
    )
  },
  crowd_fan: {
    frames: build6FrameCycle(
      [
        "..nn..",
        ".UUUU.",
        ".UUUU.",
        ".S..S."
      ],
      [
        "t.nn.t",
        "tUUUU.",
        ".UUUU.",
        ".S..S."
      ]
    )
  }
};

export function getBakedSpriteFrames(spriteId, { flipX = false, flash = false } = {}) {
  if (!canUseDomCanvas()) return null;
  const cacheKey = `${spriteId}|${flipX ? 1 : 0}|${flash ? 1 : 0}`;
  if (_spriteCache.has(cacheKey)) {
    return _spriteCache.get(cacheKey);
  }
  const def = SPRITE_DEFS[spriteId];
  if (!def) return null;
  const frames = def.frames
    .map((grid) =>
      bakeGridFrame(grid, {
        autoOutline: def.autoOutline !== false,
        autoRim: def.autoRim !== false,
        flipX,
        flash
      })
    )
    .filter(Boolean);
  _spriteCache.set(cacheKey, frames);
  return frames;
}

export function prebakeAllPixelSprites() {
  if (!canUseDomCanvas()) return;
  for (const id of Object.keys(SPRITE_DEFS)) {
    getBakedSpriteFrames(id);
  }
  for (const tid of [
    "ashlar_brick",
    "mossy_ruins",
    "riveted_steel",
    "corrugated_hangar",
    "dark_timber",
    "wood_grain",
    "granite_cobble",
    "volcanic_basalt",
    "lava_crust",
    "lush_grass",
    "foliage_oak",
    "caustic_water",
    "marble_tile",
    "velvet_curtain"
  ]) {
    getPixelTile(tid, 0);
  }
  getPainterlyGrainCanvas();
}

/**
 * Draws a pre-baked 32-bit pixel sprite at integer-snapped coordinates, with cached horizontal flip,
 * 2-frame hit-flash variant, and optional integer-snapped squash-and-stretch.
 */
export function drawPixelSprite(ctx, spriteId, frameIdx, cx, cy, scale = 1, flipX = false, opts = {}) {
  const frames = getBakedSpriteFrames(spriteId, {
    flipX: Boolean(flipX),
    flash: Boolean(opts.flash)
  });
  if (!frames || frames.length === 0) return;
  const img = frames[Math.abs(Math.floor(frameIdx)) % frames.length];
  if (!img) return;

  const sx = opts.sx ?? 1;
  const sy = opts.sy ?? 1;
  const dw = Math.max(1, Math.round(img.width * scale * sx));
  const dh = Math.max(1, Math.round(img.height * scale * sy));
  const dx = Math.round(cx - dw * 0.5);
  const dy = Math.round(cy - dh * 0.5);

  ctx.save();
  ctx.imageSmoothingEnabled = false;
  if (opts.alpha !== undefined) ctx.globalAlpha = opts.alpha;
  ctx.drawImage(img, dx, dy, dw, dh);
  ctx.restore();
}

/* =========================================================================
   3. ORDERED 4x4 BAYER DITHERING, PARALLAX LANDMARKS & LIVING BG HELPERS
   ========================================================================= */

export function getBayerDitherBand(colorA, colorB) {
  if (!canUseDomCanvas()) return null;
  const key = `${colorA}|${colorB}`;
  if (_ditherBandCache.has(key)) return _ditherBandCache.get(key);

  const w = 16;
  const h = 32;
  const cvs = makeOffscreen(w, h);
  if (!cvs) return null;
  const ctx = cvs.getContext("2d");
  if (!ctx) return null;
  ctx.imageSmoothingEnabled = false;

  for (let y = 0; y < h; y += 1) {
    const ratio = y / Math.max(1, h - 1);
    const bayerRow = BAYER_4X4[y & 3];
    for (let x = 0; x < w; x += 1) {
      const thresh = (bayerRow[x & 3] + 0.5) / 16;
      ctx.fillStyle = ratio > thresh ? colorB : colorA;
      ctx.fillRect(x, y, 1, 1);
    }
  }
  _ditherBandCache.set(key, cvs);
  return cvs;
}

export function drawBayerBackdrop(ctx, w, h, paletteColors, tension = 0) {
  const colors = Array.isArray(paletteColors) && paletteColors.length >= 2
    ? paletteColors.slice()
    : ["#100d26", "#1f1947", "#3a2563"];

  if (tension > 0.05) {
    // Dynamic tension color grading toward crimson-dusk overdrive
    const [r, g, b] = parseHexRgb(colors[0]);
    colors[0] = rgbToHex(r + tension * 52, g * (1 - tension * 0.25), b * (1 - tension * 0.2));
  }

  ctx.save();
  ctx.imageSmoothingEnabled = false;
  const bands = colors.length - 1;
  const bandH = Math.ceil(h / bands);
  for (let i = 0; i < bands; i += 1) {
    const y0 = i * bandH;
    const ditherH = Math.min(bandH, Math.max(16, Math.round(bandH * 0.72)));
    const solidH = Math.max(0, bandH - ditherH);
    if (solidH > 0) {
      ctx.fillStyle = colors[i];
      ctx.fillRect(0, y0, w, solidH + 1);
    }
    const strip = getBayerDitherBand(colors[i], colors[i + 1]);
    if (strip) {
      for (let x = 0; x < w; x += strip.width * 2) {
        ctx.drawImage(strip, x, y0 + solidH, strip.width * 2, ditherH + 2);
      }
    } else {
      ctx.fillStyle = colors[i + 1];
      ctx.fillRect(0, y0 + solidH, w, ditherH + 2);
    }
  }
  ctx.restore();
}

export function drawBayerLightCone(ctx, topX, topY, botX, botY, topW, botW, color = "#ffe7a3", alpha = 0.16) {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.fillStyle = color;
  const steps = Math.max(8, Math.min(48, Math.round((botY - topY) / 4)));
  for (let s = 0; s < steps; s += 1) {
    const t = s / steps;
    // Ordered dither fade toward bottom of light shaft
    if ((BAYER_4X4[s & 3][(s * 3) & 3] / 16) < t * 0.75) continue;
    const y = Math.round(topY + (botY - topY) * t);
    const h = Math.max(2, Math.ceil((botY - topY) / steps));
    const cx = topX + (botX - topX) * t;
    const cw = topW + (botW - topW) * t;
    ctx.fillRect(Math.round(cx - cw * 0.5), y, Math.round(cw), h);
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

export function drawPixelMountainRidge(ctx, w, baseY, peakH, seed, shadowCol, litCol, scrollX = 0) {
  ctx.save();
  const step = 4;
  for (let x = -step; x <= w + step; x += step) {
    const wx = (x + scrollX) * 0.022;
    const h = Math.round(
      Math.abs(Math.sin(wx + seed) * peakH * 0.55 + Math.cos(wx * 1.9 + seed * 1.7) * peakH * 0.35) + peakH * 0.2
    );
    const slopeRight = Math.sin(wx + 0.08 + seed) < Math.sin(wx + seed);
    const topY = Math.round(baseY - h);
    ctx.fillStyle = shadowCol;
    ctx.fillRect(x, topY, step, Math.max(4, baseY + 60 - topY));
    // Warm sunlit left slope highlight
    if (!slopeRight) {
      ctx.fillStyle = litCol;
      ctx.fillRect(x, topY, Math.max(1, step - 1), Math.min(18, Math.round(h * 0.45)));
    }
  }
  ctx.restore();
}

export function drawPixelCloudBank(ctx, w, baseY, time, topCol = "#faeab9", midCol = "#b8c7de", botCol = "#5b6e94", speed = 6) {
  const shift = Math.round(time * speed);
  for (let i = -1; i < 8; i += 1) {
    const cx = ((i * 76 - (shift % 76) + w + 76) % (w + 76)) - 38;
    const cy = Math.round(baseY + ((i * 11) % 14));
    const puffs = [
      [-14, 4, 12],
      [0, 0, 16],
      [15, 3, 13]
    ];
    for (const [ox, oy, rad] of puffs) {
      const px = Math.round(cx + ox);
      const py = Math.round(cy + oy);
      ctx.fillStyle = botCol;
      ctx.fillRect(px - rad, py - rad + 3, rad * 2, rad * 2 - 4);
      ctx.fillStyle = midCol;
      ctx.fillRect(px - rad + 1, py - rad + 1, rad * 2 - 2, rad + 2);
      ctx.fillStyle = topCol;
      ctx.fillRect(px - rad + 3, py - rad, rad * 2 - 6, 3);
    }
  }
}

export function drawPixelTree(ctx, x, groundY, kind = "oak", scale = 1, sway = 0) {
  const ix = Math.round(x);
  const iy = Math.round(groundY);
  const sw = Math.round(sway);
  const trunkW = Math.max(2, Math.round(4 * scale));
  const trunkH = Math.max(6, Math.round(14 * scale));
  fillTiledRect(ctx, "dark_timber", ix - (trunkW >> 1), iy - trunkH, trunkW, trunkH, { borderInk: true });

  const tileId = `foliage_${kind}`;
  if (kind === "pine") {
    for (let tier = 0; tier < 3; tier += 1) {
      const tw = Math.round((18 - tier * 4) * scale);
      const th = Math.round(8 * scale);
      fillTiledRect(ctx, tileId, ix - (tw >> 1) + sw, iy - trunkH - tier * Math.round(6 * scale) - th + 3, tw, th, {
        topTrim: "#7ee892",
        borderInk: true
      });
    }
  } else {
    const cw = Math.round(20 * scale);
    const ch = Math.round(14 * scale);
    fillTiledRect(ctx, tileId, ix - (cw >> 1) + sw, iy - trunkH - ch + 2, cw, ch, {
      topTrim: "#8cf0b6",
      bottomTrim: "#0b3b36",
      borderInk: true
    });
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
    ctx.fillStyle = row === 0 || row === 3 ? colorTrim : colorMain;
    ctx.fillRect(ix + wave, iy + row, rw, 1);
  }
}

export function drawPixelGear(ctx, cx, cy, radius, teeth, angle, rimCol = "#6d7da6", coreCol = "#232642") {
  const ix = Math.round(cx);
  const iy = Math.round(cy);
  const r = Math.max(4, Math.round(radius));
  ctx.save();
  ctx.fillStyle = coreCol;
  ctx.fillRect(ix - r + 2, iy - r + 2, (r - 2) * 2, (r - 2) * 2);
  ctx.fillStyle = rimCol;
  for (let i = 0; i < teeth; i += 1) {
    const a = angle + (i / teeth) * Math.PI * 2;
    const tx = Math.round(ix + Math.cos(a) * r);
    const ty = Math.round(iy + Math.sin(a) * r);
    ctx.fillRect(tx - 1, ty - 1, 3, 3);
  }
  ctx.fillStyle = "#0d0b1c";
  ctx.fillRect(ix - 2, iy - 2, 4, 4);
  ctx.restore();
}

export function drawPixelCrowdWave(ctx, x, y, width, count, time, waveActive = false, stickColor = "#8cf2ff") {
  const spacing = width / Math.max(1, count);
  for (let i = 0; i < count; i += 1) {
    const px = Math.round(x + i * spacing + spacing * 0.5);
    const wavePhase = time * (waveActive ? 7.5 : 3.2) - i * 0.48;
    const jump = waveActive ? Math.max(0, Math.round(Math.sin(wavePhase) * 4)) : Math.round(Math.abs(Math.sin(wavePhase)) * 1);
    const py = Math.round(y - jump);
    ctx.fillStyle = "#191c33";
    ctx.fillRect(px - 3, py - 4, 6, 6);
    ctx.fillStyle = "#2b3354";
    ctx.fillRect(px - 2, py - 8, 4, 4);
    // Glowing light-sticks raised on wave crest
    if (jump >= 1 || (i + Math.floor(time * 4)) % 3 === 0) {
      ctx.fillStyle = stickColor;
      ctx.fillRect(px + 3, py - 9, 1, 4);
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
  const fs = Math.max(10, Math.round(11 * (Number(scale) || 1)));
  ctx.save();
  ctx.imageSmoothingEnabled = true;
  ctx.font = `900 ${fs}px "Plus Jakarta Sans", "Nunito", system-ui, -apple-system, sans-serif`;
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

export function getPainterlyGrainCanvas() {
  if (!canUseDomCanvas()) return null;
  if (_grainCanvas) return _grainCanvas;
  const size = 64;
  const cvs = makeOffscreen(size, size);
  if (!cvs) return null;
  const ctx = cvs.getContext("2d");
  if (!ctx) return null;
  for (let y = 0; y < size; y += 2) {
    for (let x = 0; x < size; x += 2) {
      const h = hash2D(x, y, 99);
      if (h > 0.65) {
        ctx.fillStyle = "rgba(253, 246, 226, 0.08)";
        ctx.fillRect(x, y, 2, 1);
      } else if (h < 0.25) {
        ctx.fillStyle = "rgba(13, 11, 28, 0.12)";
        ctx.fillRect(x, y, 2, 1);
      }
    }
  }
  _grainCanvas = cvs;
  return cvs;
}

export function drawPainterlyGrainOverlay(ctx, w, h, alpha = 0.04) {
  // Subtle CRT micro-line / pixel sheen (strictly <= 0.05 opacity so text & pixel edges stay razor-sharp)
  ctx.save();
  ctx.globalAlpha = Math.min(0.05, alpha);
  ctx.fillStyle = "#0d0b1c";
  for (let y = 0; y < h; y += 3) {
    ctx.fillRect(0, y, w, 1);
  }
  ctx.restore();
}
