// AbyssalSpriteAtlas.js - Procedural 32-Bit Pixel-Art Sprite Engine (ZERO SVG, ZERO EMOJI)
// Pre-baked pixel icons + multi-frame 32-bit Bathysphere (3 upgrade tiers), Fauna, Relics & Articulated Trench Leviathan

const ICON_CACHE = new Map();

const PAL = {
  ".": null,
  "K": "#050b16", // deep ink outline
  "D": "#1e293b", // dark iron
  "S": "#475569", // steel mid
  "L": "#94a3b8", // steel highlight
  "W": "#f8fafc", // specular white
  "b": "#78350f", // dark tarnished brass
  "B": "#b45309", // mid brass
  "G": "#f59e0b", // bright brass gold
  "Y": "#fde68a", // specular gold
  "c": "#0e7490", // deep cyan
  "C": "#06b6d4", // mid biolum cyan
  "A": "#67e8f9", // bright cyan glow
  "e": "#047857", // deep emerald
  "E": "#10b981", // bright emerald
  "M": "#6ee7b7", // mint highlight
  "r": "#881337", // dark crimson
  "R": "#e11d48", // alert crimson
  "P": "#fda4af"  // pink-red highlight
};

// 16x16 32-bit shaded pixel-art UI icons
const ICON_MATRICES_16 = {
  lock: [
    ".....KKKKKK.....",
    "....KGGGGGGK....",
    "...KGYBBBBYGK...",
    "...KGBKKKKBGK...",
    "...KGBK..KBGK...",
    "...KGBK..KBGK...",
    "..KKKKKKKKKKKK..",
    ".KGGGGGGGGGGGGK.",
    ".KGYBBBBBBBBYGK.",
    ".KGBbKKKKKKbBGK.",
    ".KGBKCCCCCCKBGK.",
    ".KGBKCAAAAWKBGK.",
    ".KGBbKKKKKKbBGK.",
    ".KGYBBBBBBBBYGK.",
    "..KKKKKKKKKKKK..",
    "................"
  ],
  unlock: [
    ".......KKKKKK...",
    "......KGGGGGGK..",
    ".....KGYBBBBYGK.",
    ".....KGBKKKKBGK.",
    ".....KGBK..KBGK.",
    "...........KBGK.",
    "..KKKKKKKKKKKK..",
    ".KEEEEEEEEEEEEK.",
    ".KEMMMMMMMMMMEK.",
    ".KEeKKKKKKKKeeK.",
    ".KEKCAAAAAAWKEK.",
    ".KEKCAAAAAAWKEK.",
    ".KEeKKKKKKKKeeK.",
    ".KEMMMMMMMMMMEK.",
    "..KKKKKKKKKKKK..",
    "................"
  ],
  hull: [
    ".....KKKKKK.....",
    "...KKGGGGGGKK...",
    "..KGYBBBBBBYGK..",
    ".KGBSDDDDDDSBGK.",
    ".KGBSLLCCCCSBGK.",
    "KGBSDLCAWWACDBGK",
    "KGYBDLCAAAACDBYK",
    "KGBBDLCCCCCCDBGK",
    "KGBBDDDDDDDDDBGK",
    "KGYBBBBBBBBBBYGK",
    ".KGBSDDDDDDSBGK.",
    ".KGBSLLLLLLSBGK.",
    "..KGYBBBBBBYGK..",
    "...KKGGGGGGKK...",
    ".....KKKKKK.....",
    "................"
  ],
  floodlight: [
    "....KKKK........",
    "..KKGGGGKK..A..W",
    ".KGYBBBBYGK..AA.",
    ".KGBSDDDSBGKAAW.",
    "KGBSDLCAAWAA....",
    "KGBSDLCAAAAWAA..",
    "KGBSDLCAAAAAWAAW",
    "KGBSDLCAAAAWAA..",
    "KGBSDLCAAWAA....",
    ".KGBSDDDSBGKAAW.",
    ".KGYBBBBYGK..AA.",
    "..KKGGGGKK..A..W",
    "....KBBK........",
    "...KGGGGK.......",
    "..KKKKKKKK......",
    "................"
  ],
  sonar: [
    ".........AAACCC.",
    ".......AACCCC...",
    "......ACC..AAA..",
    ".....AC...ACC...",
    "...KKKK..AC..AA.",
    "..KGGGGK.AC.AC..",
    ".KGYBBYGK.KAC...",
    ".KGBCCBGKKGK....",
    ".KGBCABGGGGK....",
    "..KGYYBBBBK.....",
    "...KKKKBGK......",
    ".....KGBGK......",
    "....KGGGGGK.....",
    "...KGYBBBYGK....",
    "..KKKKKKKKKKK...",
    "................"
  ],
  o2: [
    "..KKKK....KKKK..",
    ".KGGGGK..KGGGGK.",
    "..KBBK....KBBK..",
    ".KCCCCK..KCCCCK.",
    "KCAAWACKKCAAWACK",
    "KCAAAACKKCAAAACK",
    "KCCCCCCKKCCCCCCK",
    "KGGGGGGKKGGGGGGK",
    "KCAAAACKKCAAAACK",
    "KCAAAACKKCAAAACK",
    "KCCCCCCKKCCCCCCK",
    "KccccccKKccccccK",
    ".KCCCCK..KCCCCK.",
    "..KKKK....KKKK..",
    "................",
    "................"
  ],
  battery: [
    ".....KKKKKK.....",
    "....KGGGGGGK....",
    "..KKKKKKKKKKKK..",
    ".KGGGGGGGGGGGGK.",
    ".KDDDDDDDDDDDDK.",
    ".KDMMMMMMMMMMDK.",
    ".KDMMEEEEEEEMDK.",
    ".KDMEEEYYEEEMDK.",
    ".KDMEEYYYYEEMDK.",
    ".KDMEEEYYEEEMDK.",
    ".KDMMEEEEEEEMDK.",
    ".KDeeeeeeeeeeDK.",
    ".KGGGGGGGGGGGGK.",
    "..KKKKKKKKKKKK..",
    "................",
    "................"
  ],
  credit: [
    "....KKKKKKKK....",
    "..KKGGGGGGGGKK..",
    ".KGYYYYYYYYYYGK.",
    "KGYBBBBBBBBBBYGK",
    "KGYBGGGGGGGGBYGK",
    "KGYBGYYBBYYGBYGK",
    "KGYBGYK..KYGBYGK",
    "KGYBGYK..KYGBYGK",
    "KGYBGYYBBYYGBYGK",
    "KGYBGGGGGGGGBYGK",
    "KGYBBBBBBBBBBYGK",
    ".KGYYYYYYYYYYGK.",
    "..KKGGGGGGGGKK..",
    "....KKKKKKKK....",
    "................",
    "................"
  ],
  trophy: [
    "..KKKKKKKKKKKK..",
    ".KGYYYYYYYYYYGK.",
    "KGYGGGGGGGGGGYGK",
    "KGYKGBBBBBBGKYGK",
    "KGYKGBYYYYBGKYGK",
    ".KK.KGBYYBGK.KK.",
    "....KGBBBBGK....",
    ".....KGGGGK.....",
    "......KGGK......",
    "......KGGK......",
    ".....KGGGGK.....",
    "...KKGGGGGGKK...",
    "..KGYYYYYYYYGK..",
    "..KKKKKKKKKKKK..",
    "................",
    "................"
  ],
  warning: [
    ".......KK.......",
    "......KGGK......",
    ".....KGRRGK.....",
    ".....KGRRGK.....",
    "....KGRWWRGK....",
    "....KGRWWRGK....",
    "...KGRRWWRRGK...",
    "...KGRRWWRRGK...",
    "..KGRRRWWRRRGK..",
    "..KGRRRRRRRRGK..",
    ".KGRRRRWWRRRRGK.",
    ".KGRRRRWWRRRRGK.",
    "KGRRRRRRRRRRRRGK",
    "KGGGGGGGGGGGGGGK",
    ".KKKKKKKKKKKKKK.",
    "................"
  ],
  check: [
    "....KKKKKKKK....",
    "..KKEEEEEEEEKK..",
    ".KEMMMMMMMMMMEK.",
    "KEMEEEEEEEEEEEMK",
    "KEMEEeeeeeeeWWMK",
    "KEMEEeeeeeeWWWMK",
    "KEMEWWeeeeWWeeMK",
    "KEMEWWMeeWWeeeMK",
    "KEMEeeWWWWeeeeMK",
    "KEMEeeeWWeeeeeMK",
    "KEMEEeeeeeeeeEMK",
    ".KEMMMMMMMMMMEK.",
    "..KKEEEEEEEEKK..",
    "....KKKKKKKK....",
    "................",
    "................"
  ]
};

function bakeIconCanvas(iconId) {
  if (ICON_CACHE.has(iconId)) return ICON_CACHE.get(iconId);
  const matrix = ICON_MATRICES_16[iconId] || ICON_MATRICES_16.sonar;
  const c = typeof document !== "undefined" ? document.createElement("canvas") : null;
  if (!c) return null;
  c.width = 16;
  c.height = 16;
  const ctx = c.getContext("2d");
  ctx.imageSmoothingEnabled = false;
  for (let y = 0; y < matrix.length; y += 1) {
    const row = matrix[y];
    for (let x = 0; x < row.length; x += 1) {
      const col = PAL[row[x]];
      if (col) {
        ctx.fillStyle = col;
        ctx.fillRect(x, y, 1, 1);
      }
    }
  }
  ICON_CACHE.set(iconId, c);
  return c;
}

export function createPixelIcon(iconId, sizePx = 18, extraClass = "") {
  const canvas = document.createElement("canvas");
  canvas.width = sizePx;
  canvas.height = sizePx;
  canvas.className = `pixel-icon${extraClass ? ` ${extraClass}` : ""}`;
  canvas.setAttribute("aria-hidden", "true");
  const ctx = canvas.getContext("2d");
  ctx.imageSmoothingEnabled = false;
  const src = bakeIconCanvas(iconId);
  if (src) ctx.drawImage(src, 0, 0, sizePx, sizePx);
  return canvas;
}

export function drawBrandCrest(canvas) {
  if (!canvas) return;
  const ctx = canvas.getContext("2d");
  const w = canvas.width;
  const h = canvas.height;
  ctx.imageSmoothingEnabled = false;
  ctx.clearRect(0, 0, w, h);

  // Render 22x22 32-bit Diving Bell & Trident Crest scaled onto canvas
  const px = (gx, gy, gw, gh, color) => {
    ctx.fillStyle = color;
    ctx.fillRect(
      Math.round((gx * w) / 22),
      Math.round((gy * h) / 22),
      Math.max(1, Math.round((gw * w) / 22)),
      Math.max(1, Math.round((gh * h) / 22))
    );
  };

  // Outer octagonal brass shield
  px(5, 1, 12, 20, "#050b16");
  px(2, 4, 18, 14, "#050b16");
  px(6, 2, 10, 18, "#b45309");
  px(3, 5, 16, 12, "#b45309");
  px(6, 2, 10, 2, "#fde68a");
  px(4, 4, 14, 14, "#0c192c");

  // Bioluminescent abyssal core + Bathysphere helmet dome
  px(6, 5, 10, 9, "#f59e0b");
  px(7, 4, 8, 11, "#fbbf24");
  px(8, 6, 6, 6, "#083344");
  px(9, 7, 4, 4, "#22d3ee");
  px(10, 7, 2, 2, "#f8fafc");

  // Rivets & lower trident fins
  px(4, 6, 1, 1, "#fde68a");
  px(17, 6, 1, 1, "#fde68a");
  px(4, 15, 1, 1, "#fde68a");
  px(17, 15, 1, 1, "#fde68a");
  px(6, 15, 10, 3, "#78350f");
  px(7, 16, 8, 2, "#f59e0b");
}

// Helper for crisp integer pixel block plotting
function makePixelPlotter(ctx, ox, oy, p) {
  return (x, y, w, h, color) => {
    ctx.fillStyle = color;
    ctx.fillRect(Math.round(ox + x * p), Math.round(oy + y * p), Math.max(1, Math.round(w * p)), Math.max(1, Math.round(h * p)));
  };
}

/**
 * Draw 32-Bit Animated Bathysphere DSV Nautilus-III
 * Visually upgrades live across Hull (1-3), Floodlights (1-3), and Sonar Array (1-3)!
 */
export function drawBathysphere32(
  ctx,
  cx,
  cy,
  pixelSize = 3,
  { hullLevel = 1, lightLevel = 1, sonarLevel = 1, timeSec = 0, firing = 0 } = {}
) {
  const ox = cx - 26 * pixelSize;
  const oy = cy - 18 * pixelSize;
  const px = makePixelPlotter(ctx, ox, oy, pixelSize);
  const propPhase = Math.floor(timeSec * 18) % 4;
  const pulse = 0.5 + 0.5 * Math.sin(timeSec * 5);

  // Hull palette morphs with Hull upgrade level!
  const hullDark = hullLevel === 3 ? "#1e1b4b" : hullLevel === 2 ? "#1e293b" : "#1f2937";
  const hullMid = hullLevel === 3 ? "#312e81" : hullLevel === 2 ? "#334155" : "#374151";
  const hullLit = hullLevel === 3 ? "#6366f1" : hullLevel === 2 ? "#64748b" : "#6b7280";
  const trimDark = hullLevel === 3 ? "#92400e" : hullLevel === 2 ? "#78350f" : "#3f3f46";
  const trimMid = hullLevel === 3 ? "#f59e0b" : hullLevel === 2 ? "#d97706" : "#71717a";
  const trimHi = hullLevel === 3 ? "#fef08a" : hullLevel === 2 ? "#fcd34d" : "#d4d4d8";

  // 1. Dorsal Sonar Transducer Array (Upgrades Lv 1 -> 3)
  px(20, 2, 8, 4, "#050b16");
  px(21, 3, 6, 3, trimMid);
  if (sonarLevel === 1) {
    px(23, 0, 2, 3, trimHi);
    px(23, -1, 2, 1, "#22d3ee");
  } else if (sonarLevel === 2) {
    // Rotating Pulse-Doppler Dish
    const dishSweep = Math.sin(timeSec * 4) > 0 ? 1 : -1;
    px(22, -2, 4, 4, trimDark);
    px(22 + (dishSweep > 0 ? 1 : 0), -3, 3, 4, trimHi);
    px(24, -4, 2, 2, "#67e8f9");
  } else {
    // Lv 3 Twin Golden Leviathan Harmonic Forks + Glowing Core
    px(19, -3, 2, 5, "#f59e0b");
    px(27, -3, 2, 5, "#f59e0b");
    px(19, -4, 2, 1, "#fef08a");
    px(27, -4, 2, 1, "#fef08a");
    px(22, -3, 4, 3, pulse > 0.5 ? "#67e8f9" : "#22d3ee");
    px(23, -2, 2, 1, "#ffffff");
  }

  // 2. Rear Propeller Shroud & Spinning 4-Blade Brass Screw
  px(2, 13, 6, 10, "#050b16");
  px(3, 14, 5, 8, trimDark);
  px(4, 15, 4, 6, trimMid);
  if (propPhase === 0 || propPhase === 2) {
    px(0, 11, 2, 14, "#050b16");
    px(1, 12, 2, 5, trimHi);
    px(1, 19, 2, 5, trimMid);
  } else {
    px(0, 14, 2, 8, "#050b16");
    px(1, 15, 2, 6, trimHi);
  }
  px(1, 17, 3, 2, "#fde68a");

  // 3. Ventral Skids & Ballast Tanks
  px(12, 30, 26, 4, "#050b16");
  px(13, 31, 24, 2, trimMid);
  px(15, 31, 6, 1, trimHi);
  px(28, 31, 6, 1, trimHi);
  px(16, 28, 3, 3, trimDark);
  px(31, 28, 3, 3, trimDark);

  // 4. Main Spherical Pressure Hull Body (32-bit shaded silhouette)
  px(9, 8, 32, 20, "#050b16");
  px(12, 6, 26, 24, "#050b16");
  px(13, 7, 24, 22, hullDark);
  px(10, 9, 30, 18, hullDark);
  px(11, 10, 28, 14, hullMid);
  px(14, 8, 20, 6, hullLit);
  px(16, 9, 12, 2, "#cbd5e1"); // top specular sheen

  // Reinforcing Armor Ribs (Hull Lv 2 & Lv 3 add heavy brass/dreadnought girdles & rivets)
  px(21, 7, 4, 22, trimDark);
  px(22, 7, 2, 22, trimMid);
  px(22, 8, 2, 4, trimHi);
  if (hullLevel >= 2) {
    px(10, 17, 24, 3, trimDark);
    px(10, 18, 24, 1, trimMid);
    for (let rx = 12; rx <= 30; rx += 4) {
      px(rx, 18, 1, 1, trimHi);
      px(rx, 26, 1, 1, trimHi);
    }
  }
  if (hullLevel >= 3) {
    // Dreadnought Aegis Trim + Bioluminescent Side Ports
    px(14, 7, 20, 2, "#f59e0b");
    px(15, 7, 18, 1, "#fef08a");
    px(14, 21, 3, 3, "#083344");
    px(15, 22, 2, 2, "#38bdf8");
    px(18, 21, 3, 3, "#083344");
    px(19, 22, 2, 2, "#38bdf8");
  }

  // 5. Pressurized Forward Glass Cupola + Interior Captain Silhouette
  px(32, 10, 11, 14, "#050b16");
  px(33, 11, 9, 12, trimMid);
  px(34, 12, 8, 10, "#083344");
  px(35, 13, 7, 8, firing > 0 ? "#fef08a" : "#06b6d4");
  px(36, 14, 5, 6, firing > 0 ? "#ffffff" : "#22d3ee");
  // Interior Captain silhouette
  px(36, 16, 3, 4, "#0f172a");
  px(37, 15, 2, 2, "#1e293b");
  px(38, 16, 1, 1, "#fde68a"); // visor glint
  // Curved glass highlight
  px(39, 13, 2, 2, "#ffffff");
  px(40, 15, 1, 3, "#cffafe");

  // 6. Forward Floodlight Projectors (Upgrades Lv 1 -> 3)
  // Upper lamp
  px(38, 7, 6, 4, "#050b16");
  px(39, 8, 4, 2, trimMid);
  px(43, 8, 2, 2, "#fef08a");
  if (lightLevel >= 2) {
    // Lower projector pod
    px(38, 24, 6, 4, "#050b16");
    px(39, 25, 4, 2, trimMid);
    px(43, 25, 2, 2, "#fef08a");
  }
  if (lightLevel >= 3) {
    // Nose Xenon Sunburst Core
    px(42, 15, 4, 5, "#050b16");
    px(43, 16, 3, 3, "#67e8f9");
    px(45, 16, 2, 3, "#ffffff");
  }
}

/**
 * Draw Massive Articulated 32-Bit Trench Leviathan Boss (Q11)
 */
export function drawTrenchLeviathan32(
  ctx,
  headX,
  headY,
  pixelSize = 3.2,
  timeSec = 0,
  { hitFlash = 0, repulsed = 0 } = {}
) {
  const recoilOffset = repulsed * 180 + (hitFlash > 0 ? Math.sin(timeSec * 70) * 10 : 0);
  const hx = headX + recoilOffset;
  const hy = headY + Math.sin(timeSec * 2.1) * 10;

  // Draw 8 undulating armored body segments trailing into the abyss behind the head
  for (let seg = 8; seg >= 1; seg -= 1) {
    const sx = hx + seg * 11 * pixelSize;
    const sy = hy + Math.sin(timeSec * 2.6 - seg * 0.65) * (14 + seg * 1.6);
    const segScale = Math.max(0.48, 1 - seg * 0.055) * pixelSize;
    const spx = makePixelPlotter(ctx, sx, sy, segScale);

    const bodyDark = hitFlash > 0 ? "#fff1f2" : "#0f172a";
    const bodyMid = hitFlash > 0 ? "#fecdd3" : "#1e1b4b";
    const carapace = hitFlash > 0 ? "#fda4af" : "#312e81";
    const spineGlow = seg % 2 === 0 ? "#e11d48" : "#22d3ee";

    // Dorsal fin spike
    spx(3, -11, 3, 5, "#050b16");
    spx(4, -10, 2, 4, spineGlow);
    spx(4, -12, 1, 2, "#fda4af");

    // Armored carapace ring
    spx(-2, -7, 14, 15, "#050b16");
    spx(-1, -6, 12, 13, bodyDark);
    spx(0, -5, 10, 10, bodyMid);
    spx(1, -4, 8, 5, carapace);
    // Bioluminescent lateral pore
    spx(3, 0, 3, 2, spineGlow);
    spx(4, 0, 1, 1, "#ffffff");
  }

  // Draw Massive Leviathan Skull, Fanged Jaws & 4 Blazing Abyssal Eyes
  const jawOpen = Math.round((0.5 + 0.5 * Math.sin(timeSec * 3.4)) * 4);
  const px = makePixelPlotter(ctx, hx - 16 * pixelSize, hy - 14 * pixelSize, pixelSize);

  const skullOut = "#050b16";
  const skullDark = hitFlash > 0 ? "#ffe4e6" : "#111827";
  const skullPlate = hitFlash > 0 ? "#fda4af" : "#312e81";
  const skullRim = hitFlash > 0 ? "#ffffff" : "#6366f1";
  const hornCol = "#e11d48";

  // Swept-back abyssal crown horns
  px(14, -4, 12, 5, skullOut);
  px(15, -3, 10, 3, hornCol);
  px(17, -4, 6, 1, "#fda4af");

  // Upper armored cranium & snout
  px(1, 2, 24, 12, skullOut);
  px(4, 0, 20, 14, skullOut);
  px(2, 3, 22, 10, skullDark);
  px(5, 1, 18, 9, skullPlate);
  px(7, 2, 13, 3, skullRim);

  // 4 Blazing Abyssal Eyes (Primary + Secondary hunter eyes)
  px(7, 6, 4, 3, "#050b16");
  px(8, 6, 3, 2, "#fbbf24");
  px(8, 6, 1, 1, "#ffffff");

  px(13, 5, 3, 2, "#050b16");
  px(14, 5, 2, 2, "#f43f5e");
  px(14, 5, 1, 1, "#ffffff");

  // Upper crystalline fangs
  for (let fx = 3; fx <= 15; fx += 3) {
    px(fx, 13, 2, 3, "#f8fafc");
    px(fx, 15, 1, 1, "#67e8f9");
  }

  // Articulated Lower Mandible (opens & snaps!)
  const jy = 15 + jawOpen;
  px(3, jy, 19, 7, skullOut);
  px(4, jy + 1, 17, 5, skullDark);
  px(6, jy + 2, 13, 3, skullPlate);
  // Bioluminescent throat core inside open maw
  px(7, 13, 10, jawOpen + 2, "#4c0519");
  px(9, 14, 7, Math.max(1, jawOpen), "#f43f5e");
  // Lower fangs pointing up
  for (let fx = 4; fx <= 16; fx += 3) {
    px(fx, jy - 2, 2, 2, "#e2e8f0");
  }
}

/**
 * Draw 32-Bit Bioluminescent Jellyfish
 */
export function drawBiolumJelly32(ctx, x, y, pixelSize = 2, phase = 0) {
  const pulse = Math.sin(phase) > 0 ? 0 : 1;
  const px = makePixelPlotter(ctx, x, y, pixelSize);
  px(2, 0, 6, 2, "#083344");
  px(1, 1, 8, 4 - pulse, "#06b6d4");
  px(2, 1, 6, 2, "#67e8f9");
  px(3, 1, 3, 1, "#ffffff");
  const sway = Math.round(Math.sin(phase * 1.3));
  px(2 + sway, 5 - pulse, 1, 5, "#22d3ee");
  px(5 + sway, 5 - pulse, 1, 6, "#a855f7");
  px(7 + sway, 5 - pulse, 1, 4, "#22d3ee");
}

/**
 * Draw 32-Bit Deep-Trench Anglerfish with Glowing Esca Lure
 */
export function drawAnglerfish32(ctx, x, y, pixelSize = 2.2, phase = 0) {
  const px = makePixelPlotter(ctx, x, y, pixelSize);
  const bob = Math.round(Math.sin(phase * 3));
  // Lure stalk & glowing lantern
  px(2, -3 + bob, 4, 1, "#64748b");
  px(0, -2 + bob, 2, 2, "#fde68a");
  px(0, -2 + bob, 1, 1, "#ffffff");
  // Body & teeth
  px(3, 0, 9, 7, "#050b16");
  px(4, 1, 7, 5, "#1e1b4b");
  px(5, 2, 2, 2, "#fbbf24");
  px(2, 4, 2, 1, "#f8fafc");
  px(2, 6, 2, 1, "#f8fafc");
  px(12, 2, 3, 3, "#312e81");
}

/**
 * Draw 32-Bit Sunken Research Buoy Capsule (Recovered Story Capsule #03)
 */
export function drawSunkenCapsule32(ctx, x, y, pixelSize = 2.5, timeSec = 0) {
  const px = makePixelPlotter(ctx, x, y, pixelSize);
  const blink = Math.sin(timeSec * 5) > 0;
  px(2, 0, 8, 14, "#050b16");
  px(3, 1, 6, 12, "#b45309");
  px(4, 2, 4, 10, "#f59e0b");
  px(4, 4, 4, 4, "#083344");
  px(5, 5, 2, 2, "#67e8f9");
  px(5, -2, 2, 2, blink ? "#f43f5e" : "#fbbf24");
  if (blink) px(5, -2, 1, 1, "#ffffff");
}
