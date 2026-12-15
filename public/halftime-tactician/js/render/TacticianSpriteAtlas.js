// TacticianSpriteAtlas.js - 32-Bit HD-2D Pixel-Art Icons, Championship Crest & Athlete Portraits
// Strict Zero-SVG, Zero-Emoji module (100% Canvas 2D pixel-art renders)

function px(ctx, x, y, w, h, color) {
  ctx.fillStyle = color;
  ctx.fillRect(x, y, w, h);
}

export function drawBrandCrest(canvas) {
  if (!canvas) return;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  ctx.imageSmoothingEnabled = false;
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  // Render on 22x22 virtual 32-bit pixel grid scaled 2x -> 44x44
  const s = 2;
  const p = (x, y, w, h, c) => px(ctx, x * s, y * s, w * s, h * s, c);

  // Outer metallic gold shield frame with dark obsidian rim
  p(4, 1, 14, 1, "#090d16");
  p(3, 2, 16, 2, "#fbbf24");
  p(4, 2, 14, 1, "#fef08a");
  p(2, 4, 18, 9, "#d97706");
  p(3, 13, 16, 3, "#b45309");
  p(5, 16, 12, 2, "#b45309");
  p(7, 18, 8, 2, "#92400e");
  p(9, 20, 4, 1, "#78350f");

  // Inner 32-bit Championship Emerald Turf field
  p(4, 4, 14, 8, "#065f46");
  p(4, 6, 14, 2, "#047857");
  p(4, 10, 14, 2, "#047857");
  p(5, 12, 12, 3, "#064e3b");
  p(7, 15, 8, 2, "#022c22");
  p(9, 17, 4, 2, "#022c22");

  // Glowing electric-cyan tactical play arrow + silver whistle core
  p(6, 12, 2, 2, "#00f0ff");
  p(8, 10, 2, 2, "#00f0ff");
  p(10, 8, 2, 2, "#38bdf8");
  p(12, 6, 3, 3, "#e0f2fe");
  p(11, 5, 4, 1, "#00f0ff");
  p(14, 5, 1, 4, "#00f0ff");

  // Chalk X marker
  p(6, 6, 1, 1, "#fde047");
  p(8, 6, 1, 1, "#fde047");
  p(7, 7, 1, 1, "#fef9c3");
  p(6, 8, 1, 1, "#fde047");
  p(8, 8, 1, 1, "#fde047");
}

export function createPixelIcon(kind, size = 18) {
  const c = document.createElement("canvas");
  c.width = size;
  c.height = size;
  c.className = "pixel-icon";
  c.setAttribute("aria-hidden", "true");
  drawPixelIcon(c, kind);
  return c;
}

export function drawPixelIcon(canvas, kind) {
  if (!canvas) return;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  ctx.imageSmoothingEnabled = false;
  const W = canvas.width;
  const H = canvas.height;
  ctx.clearRect(0, 0, W, H);

  const g = 16;
  const sx = W / g;
  const sy = H / g;
  const p = (x, y, w, h, col) => {
    ctx.fillStyle = col;
    ctx.fillRect(Math.round(x * sx), Math.round(y * sy), Math.max(1, Math.round(w * sx)), Math.max(1, Math.round(h * sy)));
  };

  if (kind === "clock") {
    p(5, 1, 6, 2, "#fbbf24");
    p(3, 4, 10, 10, "#0f172a");
    p(4, 3, 8, 1, "#38bdf8");
    p(4, 14, 8, 1, "#0284c7");
    p(2, 5, 1, 8, "#38bdf8");
    p(13, 5, 1, 8, "#0284c7");
    p(4, 5, 8, 8, "#082f49");
    p(7, 5, 2, 4, "#00f0ff");
    p(7, 8, 4, 2, "#fde047");
    return;
  }

  if (kind === "timeout") {
    // Glowing tactical T-card / horn pip
    p(3, 2, 10, 3, "#fbbf24");
    p(4, 2, 8, 1, "#fef9c3");
    p(6, 5, 4, 9, "#f59e0b");
    p(7, 5, 2, 8, "#fde047");
    p(5, 14, 6, 1, "#92400e");
    return;
  }

  if (kind === "whistle") {
    // 32-bit metallic chrome referee whistle
    p(2, 6, 6, 3, "#94a3b8");
    p(2, 6, 6, 1, "#f8fafc");
    p(7, 4, 7, 8, "#cbd5e1");
    p(8, 3, 5, 1, "#ffffff");
    p(8, 12, 5, 1, "#64748b");
    p(9, 6, 3, 4, "#1e293b");
    p(10, 7, 2, 2, "#fbbf24");
    p(14, 6, 2, 4, "#fbbf24");
    return;
  }

  if (kind === "unlocked") {
    p(4, 2, 6, 2, "#34d399");
    p(3, 4, 2, 3, "#34d399");
    p(3, 7, 10, 7, "#10b981");
    p(4, 8, 8, 1, "#a7f3d0");
    p(7, 10, 2, 3, "#022c22");
    return;
  }

  if (kind === "credit") {
    p(4, 2, 8, 12, "#f59e0b");
    p(2, 4, 12, 8, "#fbbf24");
    p(4, 3, 8, 2, "#fef08a");
    p(7, 5, 2, 6, "#78350f");
    p(6, 6, 4, 1, "#fef9c3");
    return;
  }

  if (kind === "trophy") {
    p(4, 2, 8, 6, "#fbbf24");
    p(5, 2, 4, 5, "#fef08a");
    p(2, 3, 2, 3, "#d97706");
    p(12, 3, 2, 3, "#d97706");
    p(6, 8, 4, 3, "#d97706");
    p(4, 11, 8, 2, "#f59e0b");
    p(3, 13, 10, 2, "#78350f");
    return;
  }

  if (kind === "scan") {
    p(2, 3, 12, 10, "#a855f7");
    p(3, 4, 10, 8, "#1e1b4b");
    p(5, 6, 6, 1, "#00f0ff");
    p(4, 8, 8, 2, "#fde047");
    p(5, 11, 5, 1, "#c084fc");
    return;
  }

  if (kind === "cut") {
    p(3, 3, 10, 2, "#38bdf8");
    p(3, 7, 10, 2, "#ef4444");
    p(2, 7, 12, 1, "#fca5a5");
    p(3, 11, 10, 2, "#38bdf8");
    return;
  }

  // breather / bolt default
  p(8, 1, 3, 5, "#fde047");
  p(5, 5, 6, 3, "#fbbf24");
  p(7, 8, 4, 6, "#34d399");
  p(5, 11, 4, 4, "#6ee7b7");
}

const PORTRAIT_PALETTES = {
  playmaker: {
    bgTop: "#082f49",
    bgBot: "#020617",
    skin: "#f1c27d",
    skinShade: "#c68642",
    hair: "#0f172a",
    hairHi: "#1e3a8a",
    jersey: "#0284c7",
    jerseyHi: "#38bdf8",
    trim: "#00f0ff",
    visor: "#00f0ff"
  },
  striker: {
    bgTop: "#451a03",
    bgBot: "#090d16",
    skin: "#e0ac69",
    skinShade: "#b87a3d",
    hair: "#451a03",
    hairHi: "#92400e",
    jersey: "#d97706",
    jerseyHi: "#fbbf24",
    trim: "#fef08a",
    headband: "#fbbf24"
  },
  captain: {
    bgTop: "#064e3b",
    bgBot: "#020617",
    skin: "#8d5524",
    skinShade: "#5c3310",
    hair: "#090d16",
    hairHi: "#1e293b",
    jersey: "#059669",
    jerseyHi: "#34d399",
    trim: "#fbbf24",
    armband: "#fde047"
  },
  analyst: {
    bgTop: "#3b0764",
    bgBot: "#090d16",
    skin: "#fbd3b4",
    skinShade: "#d99b72",
    hair: "#1e1b4b",
    hairHi: "#4c1d95",
    jersey: "#7c3aed",
    jerseyHi: "#a855f7",
    trim: "#00f0ff",
    glasses: "#e0f2fe"
  }
};

export function drawAthletePortrait(canvas, athleteId, level = 1, streakCharged = false) {
  if (!canvas) return;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  ctx.imageSmoothingEnabled = false;
  const W = canvas.width;
  const H = canvas.height;
  ctx.clearRect(0, 0, W, H);

  const pal = PORTRAIT_PALETTES[athleteId] || PORTRAIT_PALETTES.playmaker;
  const g = 24;
  const sx = W / g;
  const sy = H / g;
  const p = (x, y, w, h, col) => {
    ctx.fillStyle = col;
    ctx.fillRect(Math.round(x * sx), Math.round(y * sy), Math.max(1, Math.round(w * sx)), Math.max(1, Math.round(h * sy)));
  };

  // Background stadium card gradient blocks
  p(0, 0, 24, 24, pal.bgBot);
  p(0, 0, 24, 14, pal.bgTop);

  // Diagonal 32-bit stadium floodlight beam
  p(2, 1, 4, 2, "rgba(255,255,255,0.12)");
  p(5, 3, 5, 2, "rgba(255,255,255,0.08)");
  if (streakCharged || level >= 2) {
    p(1, 1, 22, 1, pal.trim);
    p(1, 22, 22, 1, pal.trim);
    p(18, 2, 4, 4, pal.trim);
  }

  // Bench silhouette dimming if level === 0 (unrecruited)
  const locked = level <= 0;

  // Shoulders & 32-Bit Jersey Kit
  p(4, 16, 16, 8, pal.jersey);
  p(5, 16, 6, 7, pal.jerseyHi);
  p(4, 16, 16, 2, pal.trim);
  p(10, 17, 4, 2, "#0f172a");

  // Captain gold armband
  if (athleteId === "captain") {
    p(4, 19, 3, 3, pal.armband);
  }

  // Neck & Head with 32-bit lighting
  p(10, 13, 4, 4, pal.skinShade);
  p(7, 5, 10, 9, pal.skin);
  p(14, 6, 3, 8, pal.skinShade);
  p(8, 12, 8, 2, pal.skinShade);

  // Hair styles per athlete
  if (athleteId === "playmaker") {
    // Spiky tactical esports cut + cyan scouter visor
    p(6, 3, 12, 3, pal.hair);
    p(7, 2, 4, 2, pal.hairHi);
    p(12, 2, 4, 2, pal.hairHi);
    p(6, 5, 2, 4, pal.hair);
    p(16, 5, 2, 3, pal.hair);
    // Glowing cyan tactical visor across eyes
    p(7, 8, 10, 2, "#0284c7");
    p(8, 8, 8, 1, pal.visor);
    p(17, 8, 2, 3, "#38bdf8");
  } else if (athleteId === "striker") {
    // High swept ponytail + championship gold headband
    p(16, 3, 4, 6, pal.hair);
    p(17, 4, 3, 4, pal.hairHi);
    p(7, 3, 10, 3, pal.hair);
    p(7, 5, 10, 2, pal.headband);
    p(8, 8, 2, 2, "#0f172a");
    p(13, 8, 2, 2, "#0f172a");
    p(8, 8, 1, 1, "#ffffff");
    p(13, 8, 1, 1, "#ffffff");
  } else if (athleteId === "captain") {
    // Clean fade + headset mic
    p(7, 3, 10, 3, pal.hair);
    p(8, 3, 6, 1, pal.hairHi);
    p(8, 8, 2, 2, "#090d16");
    p(13, 8, 2, 2, "#090d16");
    p(8, 8, 1, 1, "#ffffff");
    p(13, 8, 1, 1, "#ffffff");
    p(6, 8, 1, 4, "#34d399");
    p(7, 11, 3, 1, "#34d399");
  } else {
    // Analyst bob hair + holographic data lenses
    p(6, 3, 12, 4, pal.hair);
    p(8, 3, 7, 2, pal.hairHi);
    p(6, 6, 2, 6, pal.hair);
    p(16, 6, 2, 6, pal.hair);
    p(7, 8, 4, 2, pal.glasses);
    p(12, 8, 4, 2, pal.glasses);
    p(11, 8, 1, 1, "#00f0ff");
  }

  // Confident mouth highlight
  p(10, 11, 3, 1, "#ffffff");

  if (locked) {
    ctx.fillStyle = "rgba(2, 6, 23, 0.58)";
    ctx.fillRect(0, 0, W, H);
    p(1, 1, 22, 1, "#475569");
  }
}
