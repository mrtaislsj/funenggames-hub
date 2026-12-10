// Cross-Exam Chronicles — 16-Bit Pixel-Art Sprite & Icon Engine (ZERO SVG)

const ICON_PALETTE = {
  ".": null,
  "K": "#0d0805", // dark outline
  "G": "#ffd659", // bright gold
  "g": "#c48a18", // mid gold
  "d": "#784c0a", // dark gold
  "W": "#fff7e6", // bright cream
  "S": "#a6b8d4", // silver steel
  "s": "#5d7194", // dark steel
  "R": "#e83b3b", // bright crimson
  "r": "#8f151f", // dark crimson
  "B": "#4ea1ff", // bright cobalt
  "b": "#1f4e99", // dark cobalt
  "E": "#34d375", // emerald
  "e": "#156e39", // dark emerald
  "M": "#8f5129", // mahogany light
  "m": "#4f2912", // mahogany dark
  "P": "#ff9e5e"  // peach/amber
};

// Crisp 12x12 pixel-art icons
const ICONS = {
  lock: [
    "....KKKK....",
    "...KGGGGK...",
    "..KGK..KGK..",
    "..KGK..KGK..",
    ".KKKKKKKKKK.",
    ".KGGGGGGGGK.",
    ".KGgKKKKgGK.",
    ".KGgKWWKgGK.",
    ".KGggKKggGK.",
    ".KggggggggK.",
    ".KddddddddK.",
    ".KKKKKKKKKK."
  ],
  gavel: [
    ".....KKKK...",
    "....KMMMMK..",
    "...KMMmmMMK.",
    "..KMMmKKmMK.",
    "...KKKMMmK..",
    "....KmMMK...",
    ".....KKmK...",
    "....KmMK....",
    "...KmMK.....",
    "..KmMK......",
    ".KmmK.......",
    "..KK........"
  ],
  scales: [
    ".....KK.....",
    "....KGGK....",
    ".KKKKKKKKKK.",
    "KGGgKGGKgGGK",
    "K..K.GG.K..K",
    "K..K.GG.K..K",
    "KGGK.GG.KGGK",
    ".KK..GG..KK.",
    ".....GG.....",
    "...KGGGGK...",
    "..KddddddK..",
    "..KKKKKKKK.."
  ],
  magnifier: [
    "...KKKKK....",
    "..KSSSSSK...",
    ".KSWBBBSSK..",
    ".KSBBBBBSSK.",
    ".KSBBBBBSSK.",
    "..KSSSSSKK..",
    "...KKKKKgK..",
    ".......KggK.",
    "........KggK",
    ".........KgK",
    "..........KK",
    "............"
  ],
  eye: [
    "............",
    "............",
    "...KKKKKK...",
    ".KKWWWWWWKK.",
    "KWWKBBBBKWWK",
    "KWWKBWWBKWWK",
    "KWWKBBBBKWWK",
    ".KKWWWWWWKK.",
    "...KKKKKK...",
    "....KGGK....",
    ".....KK.....",
    "............"
  ],
  knight: [
    "....KKKK....",
    "...KGGGGK...",
    "..KGKGGgGK..",
    ".KGGGGGGgK..",
    ".KgggKGGgK..",
    "..KK.KGGgK..",
    "....KGGGgK..",
    "...KGGGGgK..",
    "..KGGGGggK..",
    "..KddddddK..",
    ".KKKKKKKKKK.",
    "............"
  ],
  highlighter: [
    ".......KKK..",
    "......KGGGK.",
    ".....KGGgGK.",
    "....KGGgGK..",
    "...KGGgGK...",
    "..KGGgGK....",
    ".KWWgGK.....",
    ".KWWWK......",
    "KEEEWK......",
    "KEEEKK......",
    ".KKKK.......",
    "............"
  ],
  shield: [
    ".KKKKKKKKKK.",
    "KBBBBBBBBBBK",
    "KBBWWWWWWBBK",
    "KBBWGGGGWBBK",
    "KBBWGGGGWBBK",
    "KBBWGGGGWBBK",
    ".KBBWWWWBBK.",
    ".KBBbGGbBBK.",
    "..KBBbbBBK..",
    "...KBBBBK...",
    "....KBBK....",
    ".....KK....."
  ],
  star: [
    ".....KK.....",
    "....KGGK....",
    "....KGGK....",
    ".KKKKGGKKKK.",
    "KGGWWGGGGGGK",
    ".KGGGGGGGGK.",
    "..KGGGGGGK..",
    "..KGGggGGK..",
    ".KGGK..KGGK.",
    ".KKK....KKK.",
    "............",
    "............"
  ],
  music: [
    "....KKKKKKK.",
    "....KGGGGGK.",
    "....KGKKKKK.",
    "....KGK..GK.",
    "....KGK..GK.",
    "....KGK..GK.",
    "..KKKGK..GK.",
    ".KGGGGK.KGK.",
    ".KGGGGKKGGK.",
    "..KKKK.KKK..",
    "............",
    "............"
  ],
  scroll: [
    "..KKKKKKKK..",
    ".KWWWWWWWWK.",
    ".KWggggggWK.",
    ".KWWWWWWWWK.",
    ".KWgWWWWgWK.",
    ".KWWWWWWWWK.",
    ".KWgggggWWK.",
    ".KWWWWWWWWK.",
    ".KWggggWWWK.",
    "KddddddddddK",
    ".KKKKKKKKKK.",
    "............"
  ]
};

export function createPixelIconCanvas(iconName, scale = 2) {
  const grid = ICONS[iconName] || ICONS.star;
  const h = grid.length;
  const w = grid[0].length;
  const canvas = document.createElement("canvas");
  canvas.width = w * scale;
  canvas.height = h * scale;
  canvas.style.width = `${w * scale}px`;
  canvas.style.height = `${h * scale}px`;
  canvas.className = "px-icon";
  const ctx = canvas.getContext("2d");
  ctx.imageSmoothingEnabled = false;

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const ch = grid[y][x];
      const color = ICON_PALETTE[ch];
      if (color) {
        ctx.fillStyle = color;
        ctx.fillRect(x * scale, y * scale, scale, scale);
      }
    }
  }
  return canvas;
}

export function mountIcon(el, iconName, scale = 2) {
  if (!el) return;
  el.innerHTML = "";
  el.appendChild(createPixelIconCanvas(iconName, scale));
}

// Helper for crisp 16-bit pixel rectangles on the courtroom canvas
function px(ctx, x, y, w, h, color) {
  ctx.fillStyle = color;
  ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
}

// Detailed 16-Bit Character Sprite Renderer (drawn directly at virtual pixel resolution)
export function drawPixelCharacter(ctx, who, cx, baseY, pose = "idle", time = 0, isTalking = false) {
  const breath = Math.round(Math.sin(time * 2.6) * 1.2);
  const blink = (Math.floor(time * 0.9) % 5 === 0) && ((time % 1) < 0.14);
  const mouthOpen = isTalking && (Math.floor(time * 12) % 2 === 0);
  const shockOffset = pose === "shocked" ? Math.round(Math.sin(time * 42) * 2) : 0;

  const x = Math.round(cx + shockOffset);
  const y = Math.round(baseY + breath);

  if (who === "grandpa") {
    _drawGrandpa(ctx, x, y, pose, blink, mouthOpen, time);
  } else if (who === "grandma") {
    _drawGrandma(ctx, x, y, pose, blink, mouthOpen, time);
  } else if (who === "judge") {
    _drawJudge(ctx, x, y, pose, blink, mouthOpen, time);
  } else if (who === "defense") {
    _drawDefense(ctx, x, y, pose, blink, mouthOpen, time);
  } else if (who === "both") {
    _drawGrandpa(ctx, x - 34, y + 3, pose, blink, mouthOpen, time);
    _drawGrandma(ctx, x + 34, y + 3, pose, blink, mouthOpen, time);
  }
}

function _drawGrandpa(ctx, x, y, pose, blink, mouthOpen, time) {
  // Warm 16-bit tweed vest + cream shirt + bow tie
  // Shoulders & Torso
  px(ctx, x - 26, y - 34, 52, 36, "#1a110b"); // outline
  px(ctx, x - 24, y - 32, 48, 34, "#6e5239"); // tweed vest
  px(ctx, x - 22, y - 30, 44, 30, "#856547"); // vest highlight
  // Tweed pixel texture dots
  for (let ty = -28; ty < -4; ty += 6) {
    for (let tx = -18; tx <= 18; tx += 8) {
      px(ctx, x + tx, y + ty, 2, 2, "#59402b");
    }
  }
  // Cream collared shirt V-neck
  px(ctx, x - 10, y - 32, 20, 14, "#f7eedc");
  px(ctx, x - 6, y - 18, 12, 16, "#e6d8be");
  // Crimson bow tie
  px(ctx, x - 7, y - 27, 14, 5, "#8f151f");
  px(ctx, x - 6, y - 26, 12, 3, "#d92b3a");
  px(ctx, x - 2, y - 26, 4, 3, "#ffd659");

  // Neck
  px(ctx, x - 6, y - 40, 12, 10, "#d9a279");

  // Head
  px(ctx, x - 18, y - 74, 36, 36, "#1a110b"); // outline
  px(ctx, x - 16, y - 72, 32, 32, "#f0bf97"); // warm skin
  px(ctx, x - 16, y - 46, 32, 6, "#d9a279");  // chin shadow
  // Ears
  px(ctx, x - 20, y - 60, 4, 8, "#e3ad84");
  px(ctx, x + 16, y - 60, 4, 8, "#e3ad84");

  // Silver combed hair
  px(ctx, x - 19, y - 78, 38, 12, "#1a110b");
  px(ctx, x - 17, y - 76, 34, 10, "#cfd8e3");
  px(ctx, x - 15, y - 75, 28, 4, "#eef4fa");
  px(ctx, x - 19, y - 68, 5, 10, "#b5c2d1");
  px(ctx, x + 14, y - 68, 5, 10, "#b5c2d1");

  // Eyebrows
  const browY = pose === "shocked" ? y - 66 : y - 63;
  px(ctx, x - 12, browY, 9, 2, "#b5c2d1");
  px(ctx, x + 3, browY, 9, 2, "#b5c2d1");

  // Brass spectacles
  px(ctx, x - 13, y - 60, 11, 8, "#8c5e12");
  px(ctx, x + 2, y - 60, 11, 8, "#8c5e12");
  px(ctx, x - 2, y - 57, 4, 2, "#ffd659");
  px(ctx, x - 12, y - 59, 9, 6, "#e8f4ff");
  px(ctx, x + 3, y - 59, 9, 6, "#e8f4ff");

  // Eyes
  if (blink && pose !== "shocked") {
    px(ctx, x - 10, y - 56, 6, 2, "#1a110b");
    px(ctx, x + 4, y - 56, 6, 2, "#1a110b");
  } else if (pose === "shocked") {
    px(ctx, x - 9, y - 58, 4, 4, "#1a110b");
    px(ctx, x + 5, y - 58, 4, 4, "#1a110b");
    px(ctx, x - 8, y - 57, 2, 2, "#ffffff");
    px(ctx, x + 6, y - 57, 2, 2, "#ffffff");
  } else {
    px(ctx, x - 9, y - 58, 4, 4, "#24160e");
    px(ctx, x + 5, y - 58, 4, 4, "#24160e");
    px(ctx, x - 9, y - 58, 1, 1, "#ffffff");
    px(ctx, x + 5, y - 58, 1, 1, "#ffffff");
  }

  // Mustache
  px(ctx, x - 9, y - 49, 18, 4, "#dce3ec");
  px(ctx, x - 7, y - 50, 14, 2, "#eef4fa");

  // Mouth
  if (pose === "shocked") {
    px(ctx, x - 5, y - 45, 10, 5, "#591318");
    px(ctx, x - 3, y - 44, 6, 2, "#ff8c8c");
  } else if (pose === "smirk") {
    px(ctx, x - 4, y - 44, 10, 2, "#592818");
    px(ctx, x + 5, y - 45, 3, 2, "#592818");
  } else if (mouthOpen) {
    px(ctx, x - 4, y - 45, 8, 4, "#6e1c1c");
  } else {
    px(ctx, x - 4, y - 44, 8, 2, "#783f26");
  }

  // Sweat drop when shocked
  if (pose === "shocked") {
    const sy = y - 68 + Math.round((time * 24) % 10);
    px(ctx, x + 19, sy, 4, 6, "#66c7ff");
    px(ctx, x + 20, sy + 1, 1, 2, "#ffffff");
  }
}

function _drawGrandma(ctx, x, y, pose, blink, mouthOpen, time) {
  // Plum vintage cardigan + pearl necklace
  px(ctx, x - 24, y - 34, 48, 36, "#1a110b");
  px(ctx, x - 22, y - 32, 44, 34, "#6b2b5e");
  px(ctx, x - 20, y - 30, 40, 30, "#873b78");
  // Lace collar & pearls
  px(ctx, x - 11, y - 32, 22, 12, "#fff5e6");
  px(ctx, x - 8, y - 24, 3, 3, "#ffffff");
  px(ctx, x - 2, y - 22, 4, 3, "#ffffff");
  px(ctx, x + 5, y - 24, 3, 3, "#ffffff");
  // Gold brooch
  px(ctx, x - 2, y - 28, 4, 4, "#ffd659");

  // Neck
  px(ctx, x - 5, y - 40, 10, 10, "#e3ad84");

  // Silver hair bun on top
  px(ctx, x - 10, y - 86, 20, 12, "#1a110b");
  px(ctx, x - 8, y - 84, 16, 10, "#dce3ec");
  px(ctx, x - 6, y - 83, 10, 4, "#ffffff");
  // Gold hairpin
  px(ctx, x + 6, y - 83, 8, 2, "#ffd659");

  // Head
  px(ctx, x - 17, y - 74, 34, 36, "#1a110b");
  px(ctx, x - 15, y - 72, 30, 32, "#f5c7a3");
  px(ctx, x - 15, y - 46, 30, 6, "#e3ad84");

  // Soft silver side hair
  px(ctx, x - 18, y - 75, 36, 9, "#cfd8e3");
  px(ctx, x - 18, y - 68, 5, 16, "#b5c2d1");
  px(ctx, x + 13, y - 68, 5, 16, "#b5c2d1");

  // Rosy cheeks
  px(ctx, x - 13, y - 51, 5, 3, "#f09999");
  px(ctx, x + 8, y - 51, 5, 3, "#f09999");

  // Round spectacles
  px(ctx, x - 12, y - 60, 10, 8, "#d4a024");
  px(ctx, x + 2, y - 60, 10, 8, "#d4a024");
  px(ctx, x - 2, y - 57, 4, 2, "#ffd659");
  px(ctx, x - 11, y - 59, 8, 6, "#f0f7ff");
  px(ctx, x + 3, y - 59, 8, 6, "#f0f7ff");

  // Eyes
  if (blink && pose !== "shocked") {
    px(ctx, x - 9, y - 56, 5, 2, "#1a110b");
    px(ctx, x + 4, y - 56, 5, 2, "#1a110b");
  } else {
    px(ctx, x - 8, y - 58, 3, 4, "#24160e");
    px(ctx, x + 5, y - 58, 3, 4, "#24160e");
    px(ctx, x - 8, y - 58, 1, 1, "#ffffff");
    px(ctx, x + 5, y - 58, 1, 1, "#ffffff");
  }

  // Mouth
  if (pose === "shocked") {
    px(ctx, x - 4, y - 46, 8, 5, "#6e1c1c");
  } else if (pose === "smirk") {
    px(ctx, x - 4, y - 45, 9, 2, "#9e3b46");
    px(ctx, x + 4, y - 46, 3, 2, "#9e3b46");
  } else if (mouthOpen) {
    px(ctx, x - 3, y - 46, 6, 4, "#8a2936");
  } else {
    px(ctx, x - 4, y - 45, 8, 2, "#9e3b46");
  }

  if (pose === "shocked") {
    const sy = y - 68 + Math.round((time * 24) % 10);
    px(ctx, x - 22, sy, 4, 6, "#66c7ff");
    px(ctx, x - 21, sy + 1, 1, 2, "#ffffff");
  }
}

function _drawJudge(ctx, x, y, pose, blink, mouthOpen, time) {
  // Stern Magistrate in crimson-trimmed black robe
  px(ctx, x - 22, y - 28, 44, 30, "#0b090d");
  px(ctx, x - 20, y - 26, 40, 26, "#1f1d29");
  px(ctx, x - 6, y - 26, 12, 26, "#8f151f"); // crimson sash
  px(ctx, x - 4, y - 24, 8, 6, "#ffd659");   // gold chain

  // Head
  px(ctx, x - 13, y - 56, 26, 28, "#0b090d");
  px(ctx, x - 11, y - 54, 22, 24, "#ebba94");
  // Bald shine + side hair
  px(ctx, x - 5, y - 52, 6, 2, "#fff0e0");
  px(ctx, x - 13, y - 46, 3, 10, "#dce3ec");
  px(ctx, x + 10, y - 46, 3, 10, "#dce3ec");

  // Stern brows & eyes
  px(ctx, x - 9, y - 45, 7, 2, "#dce3ec");
  px(ctx, x + 2, y - 45, 7, 2, "#dce3ec");
  px(ctx, x - 7, y - 42, 3, 3, "#1a110b");
  px(ctx, x + 4, y - 42, 3, 3, "#1a110b");

  // Flowing silver beard
  px(ctx, x - 11, y - 35, 22, 15, "#dce3ec");
  px(ctx, x - 8, y - 20, 16, 6, "#c2ccd9");
  if (mouthOpen) {
    px(ctx, x - 3, y - 34, 6, 4, "#591318");
  }

  // Gavel in right hand if slamming
  if (pose === "gavel") {
    const slam = Math.sin(time * 28) * 6;
    px(ctx, x + 18, y - 44 + slam, 14, 7, "#6b3818");
    px(ctx, x + 22, y - 37 + slam, 4, 16, "#8f5129");
  }
}

function _drawDefense(ctx, x, y, pose, blink, mouthOpen) {
  // Sharp 16-bit Ace Defense Attorney
  px(ctx, x - 20, y - 28, 40, 30, "#0b0e17");
  px(ctx, x - 18, y - 26, 36, 26, "#1e3a7a");
  px(ctx, x - 5, y - 26, 10, 16, "#f5f8ff");
  px(ctx, x - 2, y - 24, 4, 14, "#d92b3a"); // crimson tie
  px(ctx, x + 8, y - 20, 4, 4, "#ffd659");  // brass badge

  // Head + spiky dark hair
  px(ctx, x - 12, y - 54, 24, 26, "#0b0e17");
  px(ctx, x - 10, y - 52, 20, 22, "#f5c7a3");
  px(ctx, x - 13, y - 58, 26, 10, "#121a2e");
  px(ctx, x - 16, y - 54, 6, 4, "#121a2e");
  px(ctx, x + 10, y - 54, 6, 4, "#121a2e");

  // Determined eyes
  px(ctx, x - 7, y - 43, 4, 3, "#0b0e17");
  px(ctx, x + 3, y - 43, 4, 3, "#0b0e17");
  px(ctx, x - 4, y - 36, 8, mouthOpen ? 4 : 2, "#7a2c2c");

  // Pointing arm on objection
  if (pose === "objection") {
    px(ctx, x + 16, y - 24, 18, 6, "#1e3a7a");
    px(ctx, x + 34, y - 24, 8, 5, "#f5c7a3");
  }
}
