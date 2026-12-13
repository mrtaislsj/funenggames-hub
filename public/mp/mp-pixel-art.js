// Dedicated 32-Bit Pixel-Matrix Sprite & UI Icon Library for Mode B
// Renders King Black Dragon, Chromatic Dragons, Anti-Dragonfire Shield, Vehicles,
// Chests, Watchtowers, Coin Shrines & 16x16 UI Icons onto offscreen <canvas>.
// Strictly ZERO Unicode emojis and ZERO SVG elements anywhere in this file.

const _bakedCache = new Map();

export function bakePixelMatrix(grid, palette, scale = 2) {
  const rows = grid.length;
  const cols = rows > 0 ? grid[0].length : 0;
  const cvs = document.createElement("canvas");
  cvs.width = Math.max(1, cols * scale);
  cvs.height = Math.max(1, rows * scale);
  const ctx = cvs.getContext("2d");
  ctx.imageSmoothingEnabled = false;
  for (let y = 0; y < rows; y += 1) {
    const line = grid[y];
    for (let x = 0; x < line.length; x += 1) {
      const ch = line.charAt(x);
      const col = palette[ch];
      if (col) {
        ctx.fillStyle = col;
        ctx.fillRect(x * scale, y * scale, scale, scale);
      }
    }
  }
  return cvs;
}

const KBD_GRID_0 = [
  "......kk..........kk......",
  ".....kBBk..kkkk..kBBk.....",
  "....kBbbBk.kBBk.kBbbBk....",
  "....kBRbBk.kRbBk.kBRbBk...",
  ".....kbbk..kbbk..kbbk.....",
  "......kk..kBbbBk..kk......",
  "..kk.....kBBBBBBk.....kk..",
  ".kWwk...kBBsBBsBBk...kWwk.",
  "kWwwWk.kBBssBBssBBk.kWwwWk",
  "kWwwWwkBBBBBBBBBBBBkWwwWWk",
  ".kWwwWBBBBsBBBBsBBBBWwwWk.",
  "..kWwwBBBBBBBBBBBBBBwwWk..",
  "...kkkBBBBsBBBBsBBBBkkk...",
  ".....kBBBBBBBBBBBBBBk.....",
  "....kBBBBBssssssBBBBBk....",
  "....kBBBBsbbbbbbBsBBBk....",
  ".....kBBBsbbbbbbBsBBk.....",
  ".....kBBBBssssssBBBBk.....",
  "....kBBk.kBBBBBBk.kBBk....",
  "...kBBk...kBBBBk...kBBk...",
  "..kssk....kB..Bk....kssk..",
  "..kkk.....ks..sk.....kkk.."
];

const KBD_GRID_1 = [
  ".....kk............kk.....",
  "....kBBk...kkkk...kBBk....",
  "...kBbbBk..kBBk..kBbbBk...",
  "...kBRbBk..kRbBk.kBRbBk...",
  "....kbbk...kbbk...kbbk....",
  "..kk..kk..kBbbBk..kk..kk..",
  ".kWwk....kBBBBBBk....kWwk.",
  "kWwwWk..kBBsBBsBBk..kWwwWk",
  "kWwwWwk.kBBssBBssBBkWwwWWk",
  ".kWwwWwkBBBBBBBBBBBBWwwWk.",
  "..kWwwWBBBsBBBBsBBBBwwWk..",
  "...kkkBBBBBBBBBBBBBBkkk...",
  ".....kBBBBsBBBBsBBBBk.....",
  "....kBBBBBBBBBBBBBBBBk....",
  "....kBBBBBssssssBBBBBk....",
  ".....kBBBsbbbbbbBsBBk.....",
  ".....kBBBBssssssBBBBk.....",
  "....kBBk.kBBBBBBk.kBBk....",
  "...kBBk...kBBBBk...kBBk...",
  "..kBBk....kB..Bk....kBBk..",
  "..kssk....ks..sk....kssk..",
  "..kkk.....kk..kk.....kkk.."
];

const DRAGON_PALETTES = {
  kbd: {
    k: "#06080f",
    B: "#1e2433",
    b: "#334155",
    s: "#64748b",
    R: "#ef4444",
    W: "#475569",
    w: "#0f172a"
  },
  red_dragon: {
    k: "#1a0608",
    B: "#b91c1c",
    b: "#dc2626",
    s: "#fca5a5",
    R: "#facc15",
    W: "#991b1b",
    w: "#450a0a"
  },
  blue_dragon: {
    k: "#061026",
    B: "#1d4ed8",
    b: "#3b82f6",
    s: "#93c5fd",
    R: "#fde047",
    W: "#1e40af",
    w: "#172554"
  },
  green_dragon: {
    k: "#051b0e",
    B: "#15803d",
    b: "#22c55e",
    s: "#86efac",
    R: "#ef4444",
    W: "#166534",
    w: "#052e16"
  }
};

const PIXEL_GRIDS = {
  dfs_shield: {
    scale: 3,
    pal: { k: "#0b0f1c", O: "#ea580c", Y: "#facc15", R: "#dc2626", D: "#7c2d12", S: "#94a3b8" },
    grid: [
      "..kkkkkkkkkk..",
      ".kOOOOOOOOOOk.",
      "kOOYYYYYYYYOOk",
      "kOYDDDRRDDDYYk",
      "kOYDDRRRRDDYYk",
      "kOYDDRYYRDDYYk",
      "kOYDDDRRDDDYYk",
      ".kOYYDDDDYYOk.",
      ".kOOYYYYYYOOk.",
      "..kOOYYYYOOk..",
      "...kOOYYOOk...",
      "....kOOOOOk...",
      ".....kkkkk...."
    ]
  },
  neon_kart: {
    scale: 3,
    pal: { k: "#050914", C: "#22d3ee", B: "#2563eb", Y: "#facc15", W: "#e2e8f0", T: "#1e293b", R: "#ef4444" },
    grid: [
      "......kkkkkk......",
      ".....kCCCCCCk.....",
      "....kCWWWWWWCk....",
      "..kkkBBBBBBBBkkk..",
      ".kTTkBBBBBBBBkTTk.",
      "kTTTTBBBBBBBBTTTTk",
      "kTTTTBYYYYYYBTTTTk",
      ".kTTkRRRRRRRRkTTk.",
      "..kkkkkkkkkkkkkk.."
    ]
  },
  sky_plane: {
    scale: 3,
    pal: { k: "#050914", C: "#38bdf8", W: "#f8fafc", Y: "#facc15", R: "#ef4444", B: "#0284c7" },
    grid: [
      ".......kkkk.......",
      "......kWWWWk......",
      ".....kWCCCCWk.....",
      ".kkkkWBBBBBBWkkkk.",
      "kRRRRWBBBBBBWRRRRk",
      ".kkkkkCCCCCCkkkkk.",
      "......kWWWWk......",
      ".....kYYYYYYk.....",
      "....kWWkkkkWWk....",
      "....kkk....kkk...."
    ]
  },
  treasure_chest_closed: {
    scale: 3,
    pal: { k: "#110a04", M: "#78350f", m: "#b45309", G: "#facc15", S: "#94a3b8" },
    grid: [
      "..kkkkkkkkkkkk..",
      ".kSSSSSSSSSSSSk.",
      "kSmmmmGGGGmmmmSk",
      "kSmmmmGGGGmmmmSk",
      "kSSSSSSSSSSSSSSk",
      "kSMMMMGYYGMMMMMk",
      "kSMMMMGYYGMMMMMk",
      "kSMMMMGGGGMMMMMk",
      "kSMMMMMMMMMMMMMk",
      ".kkkkkkkkkkkkkk."
    ]
  },
  treasure_chest_open: {
    scale: 3,
    pal: { k: "#110a04", M: "#78350f", m: "#b45309", G: "#facc15", Y: "#fef08a", S: "#94a3b8" },
    grid: [
      ".kkkkkkkkkkkkkk.",
      "kSSSSSSSSSSSSSSk",
      "kSmmmmGGGGmmmmSk",
      ".kYYYYGGGGYYYYk.",
      "kYYYYYYYYYYYYYYk",
      "kSGGGGGGGGGGGGSk",
      "kSMMMMGYYGMMMMMk",
      "kSMMMMGGGGMMMMMk",
      "kSMMMMMMMMMMMMMk",
      ".kkkkkkkkkkkkkk."
    ]
  },
  minecart_gold: {
    scale: 3,
    pal: { k: "#090d16", S: "#64748b", L: "#cbd5e1", G: "#facc15", Y: "#fef08a" },
    grid: [
      "...kkYYYYYYkk...",
      "..kYYGGGGGGYYk..",
      ".kSSSSSSSSSSSSk.",
      "kSLLLLLLLLLLLLSk",
      "kSSSSSSSSSSSSSSk",
      ".kSSSSSSSSSSSSk.",
      "..kkSSkkkkSSkk..",
      "..kLLk....kLLk..",
      "...kk......kk..."
    ]
  },
  stone_watchtower: {
    scale: 3,
    pal: { k: "#0b0f1c", S: "#94a3b8", D: "#475569", Y: "#facc15", B: "#38bdf8" },
    grid: [
      ".kk..kk..kk..kk.",
      ".kSk.kSk.kSk.kSk",
      ".kSSSSSSSSSSSSSk",
      ".kSDDDDDDDDDDDSk",
      "..kSSSSSSSSSSSk.",
      "..kSSSkBBkSSSSk.",
      "..kSSSkBBkSSSSk.",
      "..kSSSDDDDSSSk..",
      "..kSSSSSSSSSSk..",
      ".kDDDDDDDDDDDDk.",
      ".kkkkkkkkkkkkkk."
    ]
  },
  coin_shrine: {
    scale: 3,
    pal: { k: "#0b0f1c", G: "#eab308", Y: "#fef08a", C: "#22d3ee", S: "#cbd5e1" },
    grid: [
      "......kkkk......",
      ".....kYYYYk.....",
      "....kYCCCCYk....",
      "....kYGGGGYk....",
      ".....kGGGGk.....",
      "...kkSSSSSSkk...",
      "..kSSGGGGGGSSk..",
      ".kSSSSSSSSSSSSk.",
      ".kkkkkkkkkkkkkk."
    ]
  },
  companion_fallback: {
    scale: 3,
    pal: { k: "#0b0f1c", C: "#38bdf8", c: "#bae6fd", Y: "#facc15", W: "#ffffff" },
    grid: [
      "...kk......kk...",
      "..kCCk....kCCk..",
      "..kCCkkkkkkCCk..",
      ".kCCCCCCCCCCCCk.",
      ".kCCWkkCCkkWCCk.",
      ".kCCkCCYYCCkCCk.",
      ".kCCCCCCCCCCCCk.",
      "..kCCccccccCCk..",
      "...kCCCCCCCCk...",
      "...kCCk..kCCk...",
      "...kkk....kkk..."
    ]
  }
};

const UI_ICON_GRIDS = {
  trophy: {
    pal: { k: "#1a1203", G: "#facc15", Y: "#fef08a", D: "#ca8a04" },
    grid: [
      "....kkkkkkkk....",
      "..kkGGGGGGGGkk..",
      ".kGYGGGGGGGGYGk.",
      ".kGkGGGGGGGGkGk.",
      "..kkGGGGGGGGkk..",
      "....kGGGGGGk....",
      ".....kDDDDk.....",
      "......kDDk......",
      ".....kGGGGk.....",
      "....kDDDDDDk....",
      "....kkkkkkkk...."
    ]
  },
  crown: {
    pal: { k: "#1a1203", G: "#facc15", Y: "#fef08a", R: "#ef4444", C: "#22d3ee" },
    grid: [
      "..k...k..k...k..",
      ".kYk.kYkkYk.kYk.",
      ".kGk.kGGGGk.kGk.",
      ".kGGkGGGGGGkGGk.",
      ".kGGRGGGGGGCGGk.",
      ".kGGGGGGGGGGGGk.",
      ".kYYYYYYYYYYYYk.",
      ".kkkkkkkkkkkkkk."
    ]
  },
  lock: {
    pal: { k: "#0b0f1c", S: "#cbd5e1", G: "#facc15", D: "#b45309" },
    grid: [
      "....kkkkkkkk....",
      "...kSSSSSSSSk...",
      "...kSk....kSk...",
      "...kSk....kSk...",
      "..kkkkkkkkkkkk..",
      "..kGGGGGGGGGGk..",
      "..kGGGGkkGGGGk..",
      "..kGGGGkkGGGGk..",
      "..kDDDDDDDDDDk..",
      "..kkkkkkkkkkkk.."
    ]
  },
  beacon: {
    pal: { k: "#081020", C: "#22d3ee", G: "#4ade80", W: "#ffffff", Y: "#facc15" },
    grid: [
      "...CC......CC...",
      "..C..C....C..C..",
      ".C.CC.kGGk.CC.C.",
      ".C.C.kGWWGk.C.C.",
      "..C..kGGGGk..C..",
      "......kYYk......",
      ".....kCCCCk.....",
      "....kCCCCCCk....",
      "...kkkkkkkkkk..."
    ]
  },
  sword: {
    pal: { k: "#0b0f1c", S: "#e2e8f0", L: "#94a3b8", G: "#facc15", M: "#78350f" },
    grid: [
      "...........kkk..",
      "..........kSSk..",
      ".........kSLSk..",
      "........kSLSk...",
      ".......kSLSk....",
      "..kk..kSLSk.....",
      "...kGkSLSk......",
      "....kGGGk.......",
      "...kMkGk........",
      "..kMk..k........",
      "..kk............"
    ]
  },
  shield: {
    pal: { k: "#0b0f1c", B: "#38bdf8", D: "#0284c7", Y: "#facc15" },
    grid: [
      "..kkkkkkkkkk..",
      ".kYYYYYYYYYYk.",
      ".kYBBBBBBBBYk.",
      ".kYBBDDDDDBYk.",
      ".kYBBDDDDDBYk.",
      "..kYBDDDDBYk..",
      "...kYBDDBYk...",
      "....kYBBYk....",
      ".....kYYk.....",
      "......kk......"
    ]
  },
  coin: {
    pal: { k: "#1a1203", G: "#eab308", Y: "#fef08a", D: "#a16207" },
    grid: [
      "....kkkkkk....",
      "..kkYYYYYYkk..",
      ".kYYGGGGGGYYk.",
      ".kYGGYYYYGGYk.",
      ".kYGGYDDYGGYk.",
      ".kYGGYDDYGGYk.",
      ".kYGGYYYYGGYk.",
      ".kDDGGGGGGDDk.",
      "..kkDDDDDDkk..",
      "....kkkkkk...."
    ]
  },
  sound_on: {
    pal: { k: "#081020", S: "#e2e8f0", C: "#22d3ee" },
    grid: [
      "......kk...C..",
      ".....kSSk...C.",
      "..kkkSSSk.C.C.",
      ".kSSSSSSk.C.C.",
      ".kSSSSSSk.C.C.",
      "..kkkSSSk.C.C.",
      ".....kSSk...C.",
      "......kk...C.."
    ]
  },
  sound_off: {
    pal: { k: "#081020", S: "#94a3b8", R: "#ef4444" },
    grid: [
      "......kk..R..R",
      ".....kSSk..RR.",
      "..kkkSSSk..RR.",
      ".kSSSSSSk.R..R",
      ".kSSSSSSk.R..R",
      "..kkkSSSk..RR.",
      ".....kSSk..RR.",
      "......kk..R..R"
    ]
  },
  flame: {
    pal: { k: "#1a0803", R: "#ef4444", O: "#fb923c", Y: "#fef08a" },
    grid: [
      "......kk......",
      ".....kRRk.....",
      "....kROORk....",
      "...kROYYORk...",
      "..kROYYYYORk..",
      "..kROYYYYORk..",
      "...kROOYYORk..",
      "....kkRRRRkk..",
      "......kkkk...."
    ]
  },
  lightning: {
    pal: { k: "#0b0f1c", Y: "#facc15", W: "#fef08a" },
    grid: [
      "......kkkk..",
      ".....kYYWk..",
      "....kYYWk...",
      "...kYYWkkk..",
      "..kYYYYYYk..",
      ".....kYYk...",
      "....kYYk....",
      "...kYYk.....",
      "...kkk......"
    ]
  },
  players: {
    pal: { k: "#081020", C: "#38bdf8", G: "#4ade80", W: "#e2e8f0" },
    grid: [
      "...kkk..kkk...",
      "..kWWk..kWWk..",
      "..kWWk..kWWk..",
      ".kCCCCkkGGGGk.",
      ".kCCCCkkGGGGk.",
      ".kkkkkkkkkkkk."
    ]
  },
  clock: {
    pal: { k: "#081020", S: "#bae6fd", W: "#ffffff", R: "#ef4444" },
    grid: [
      "...kkkkkk...",
      "..kSSSSSSk..",
      ".kSWWRWWWSk.",
      ".kSWWRWWWSk.",
      ".kSWWRRRWSk.",
      ".kSWWWWWWSk.",
      "..kSSSSSSk..",
      "...kkkkkk..."
    ]
  },
  csv: {
    pal: { k: "#081020", G: "#4ade80", W: "#f8fafc", D: "#15803d" },
    grid: [
      "..kkkkkkkk...",
      ".kWWWWWWWWk..",
      ".kWGGGGGGWk..",
      ".kWWWWWWWWk..",
      ".kWDDDDDDWk..",
      ".kWWWWWWWWk..",
      ".kWGGGGGGWk..",
      "..kkkkkkkk..."
    ]
  },
  star: {
    pal: { k: "#1a1203", G: "#facc15", Y: "#fef08a" },
    grid: [
      ".....kk.....",
      "....kYYk....",
      ".kkkGGGGkkk.",
      ".kGGGGGGGGk.",
      "..kGGGGGGk..",
      "..kGGkkGGk..",
      ".kGGk..kGGk.",
      ".kkk....kkk."
    ]
  }
};

export function getBakedPixelSprite(key, scale = 3) {
  const cacheKey = `${key}@${scale}`;
  if (_bakedCache.has(cacheKey)) return _bakedCache.get(cacheKey);

  let cvs = null;
  if (key === "kbd_idle_0" || key === "kbd") {
    cvs = bakePixelMatrix(KBD_GRID_0, DRAGON_PALETTES.kbd, scale);
  } else if (key === "kbd_idle_1") {
    cvs = bakePixelMatrix(KBD_GRID_1, DRAGON_PALETTES.kbd, scale);
  } else if (DRAGON_PALETTES[key]) {
    cvs = bakePixelMatrix(KBD_GRID_0, DRAGON_PALETTES[key], scale);
  } else if (PIXEL_GRIDS[key]) {
    const def = PIXEL_GRIDS[key];
    cvs = bakePixelMatrix(def.grid, def.pal, scale || def.scale || 3);
  } else if (UI_ICON_GRIDS[key]) {
    const def = UI_ICON_GRIDS[key];
    cvs = bakePixelMatrix(def.grid, def.pal, scale || 2);
  }

  if (cvs) _bakedCache.set(cacheKey, cvs);
  return cvs;
}

export function paintMpPixelIcon(canvas, iconName = "beacon", scale = 2) {
  if (!canvas || typeof canvas.getContext !== "function") return null;
  const baked = getBakedPixelSprite(iconName, scale) || getBakedPixelSprite("star", scale);
  if (!baked) return null;
  canvas.width = baked.width;
  canvas.height = baked.height;
  canvas.style.imageRendering = "pixelated";
  const ctx = canvas.getContext("2d");
  ctx.imageSmoothingEnabled = false;
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(baked, 0, 0);
  return canvas;
}

export function createMpPixelIconCanvas(iconName = "beacon", scale = 2) {
  const cvs = document.createElement("canvas");
  cvs.className = "mp-pixel-canvas";
  cvs.setAttribute("aria-hidden", "true");
  paintMpPixelIcon(cvs, iconName, scale);
  return cvs;
}
