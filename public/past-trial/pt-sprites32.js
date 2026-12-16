// The SLSJ Past Tense Championship — Startup-Baked 32-Bit Pixel-Art Sprite Sheet & UI Icon Atlas
// Authentic 32-to-64-color indexed palettes, 4x4 ordered Bayer dithering, 1px dark-ink outlines,
// specular rim highlights, built-in 5x7 pixel bitmap font, and zero runtime pixel-plotting overhead.
// Strictly ZERO Unicode emojis and ZERO SVG elements anywhere in this module.

export const BUF_W = 480;
export const BUF_H = 360;

// 4x4 Ordered Bayer Dithering Matrix (0..15)
export const BAYER4 = [
  [0, 8, 2, 10],
  [12, 4, 14, 6],
  [3, 11, 1, 9],
  [15, 7, 13, 5]
];

// Master 48-Color 32-Bit Ancient Greek Colosseum Palette
export const PAL = Object.freeze({
  ink: "#140d0a",
  inkSoft: "#261812",

  // Parian Marble & Travertine Stone
  marbleHi: "#fffdf7",
  marble1: "#f4ede0",
  marble2: "#dfd2bc",
  marble3: "#bba789",
  marble4: "#8c765a",
  marble5: "#5c4a38",

  // Terracotta & Arena Sand
  sandHi: "#f7dfa8",
  sand1: "#e5c07b",
  sand2: "#c89b54",
  sand3: "#9e7136",
  sand4: "#6e4b23",
  terra1: "#d96b43",
  terra2: "#ad4726",
  terra3: "#752a15",

  // Brushed Bronze & Olympic Gold
  goldHi: "#ffffd4",
  gold1: "#fde047",
  gold2: "#f59e0b",
  gold3: "#b45309",
  bronze1: "#d98a3c",
  bronze2: "#9a5820",
  bronze3: "#5c3110",

  // Aegean Day Sky
  skyDay0: "#0b2559",
  skyDay1: "#16448c",
  skyDay2: "#286bb8",
  skyDay3: "#569cd6",
  skyDay4: "#a8d5e5",
  skyDay5: "#f5d393",

  // Crimson & Molten Gold Overdrive Sky
  skyOd0: "#1f0818",
  skyOd1: "#4a1026",
  skyOd2: "#821c2b",
  skyOd3: "#bd3b28",
  skyOd4: "#e87a24",
  skyOd5: "#fcd34d",

  // Silk & Foliage & Energy
  crimsonHi: "#fca5a5",
  crimson1: "#ef4444",
  crimson2: "#b91c1c",
  crimson3: "#7f1d1d",
  cobaltHi: "#93c5fd",
  cobalt1: "#3b82f6",
  cobalt2: "#1d4ed8",
  cobalt3: "#172554",
  olive1: "#84a955",
  olive2: "#4f772d",
  olive3: "#284218",
  skin1: "#f5c29b",
  skin2: "#cf8e62",
  cyanHi: "#e0f2fe",
  cyan1: "#38bdf8"
});

// Compact 5x7 Pixel Bitmap Font (A-Z, 0-9, punctuation) for razor-sharp 1px pixel glyphs
const FONT_5X7 = {
  A: ["01110", "10001", "10001", "11111", "10001", "10001", "10001"],
  B: ["11110", "10001", "10001", "11110", "10001", "10001", "11110"],
  C: ["01111", "10000", "10000", "10000", "10000", "10000", "01111"],
  D: ["11110", "10001", "10001", "10001", "10001", "10001", "11110"],
  E: ["11111", "10000", "10000", "11110", "10000", "10000", "11111"],
  F: ["11111", "10000", "10000", "11110", "10000", "10000", "10000"],
  G: ["01111", "10000", "10000", "10111", "10001", "10001", "01111"],
  H: ["10001", "10001", "10001", "11111", "10001", "10001", "10001"],
  I: ["01110", "00100", "00100", "00100", "00100", "00100", "01110"],
  J: ["00111", "00010", "00010", "00010", "10010", "10010", "01100"],
  K: ["10001", "10010", "10100", "11000", "10100", "10010", "10001"],
  L: ["10000", "10000", "10000", "10000", "10000", "10000", "11111"],
  M: ["10001", "11011", "10101", "10101", "10001", "10001", "10001"],
  N: ["10001", "11001", "10101", "10011", "10001", "10001", "10001"],
  O: ["01110", "10001", "10001", "10001", "10001", "10001", "01110"],
  P: ["11110", "10001", "10001", "11110", "10000", "10000", "10000"],
  Q: ["01110", "10001", "10001", "10001", "10101", "10010", "01101"],
  R: ["11110", "10001", "10001", "11110", "10100", "10010", "10001"],
  S: ["01111", "10000", "10000", "01110", "00001", "00001", "11110"],
  T: ["11111", "00100", "00100", "00100", "00100", "00100", "00100"],
  U: ["10001", "10001", "10001", "10001", "10001", "10001", "01110"],
  V: ["10001", "10001", "10001", "10001", "10001", "01010", "00100"],
  W: ["10001", "10001", "10001", "10101", "10101", "11011", "10001"],
  X: ["10001", "10001", "01010", "00100", "01010", "10001", "10001"],
  Y: ["10001", "10001", "01010", "00100", "00100", "00100", "00100"],
  Z: ["11111", "00001", "00010", "00100", "01000", "10000", "11111"],
  "0": ["01110", "10011", "10101", "10101", "11001", "10001", "01110"],
  "1": ["00100", "01100", "00100", "00100", "00100", "00100", "01110"],
  "2": ["01110", "10001", "00001", "00110", "01000", "10000", "11111"],
  "3": ["11110", "00001", "00001", "01110", "00001", "00001", "11110"],
  "4": ["00010", "00110", "01010", "10010", "11111", "00010", "00010"],
  "5": ["11111", "10000", "10000", "11110", "00001", "00001", "11110"],
  "6": ["01110", "10000", "10000", "11110", "10001", "10001", "01110"],
  "7": ["11111", "00001", "00010", "00100", "01000", "01000", "01000"],
  "8": ["01110", "10001", "10001", "01110", "10001", "10001", "01110"],
  "9": ["01110", "10001", "10001", "01111", "00001", "00001", "01110"],
  "-": ["00000", "00000", "00000", "11111", "00000", "00000", "00000"],
  ">": ["01000", "00100", "00010", "00001", "00010", "00100", "01000"],
  "+": ["00000", "00100", "00100", "11111", "00100", "00100", "00000"],
  "!": ["00100", "00100", "00100", "00100", "00100", "00000", "00100"],
  ".": ["00000", "00000", "00000", "00000", "00000", "00110", "00110"],
  ":": ["00000", "00100", "00100", "00000", "00100", "00100", "00000"],
  "%": ["11001", "11010", "00100", "01000", "10110", "00110", "00000"],
  " ": ["00000", "00000", "00000", "00000", "00000", "00000", "00000"]
};

export function drawBitmapText(ctx, text, cx, cy, { color = "#fffdf7", shadow = "#140d0a", scale = 1, align = "center" } = {}) {
  const str = String(text || "").toUpperCase();
  if (!str) return;
  const charW = 6 * scale;
  const totalW = str.length * charW - scale;
  let startX = Math.round(align === "center" ? cx - totalW * 0.5 : align === "right" ? cx - totalW : cx);
  const startY = Math.round(cy - (7 * scale) * 0.5);

  const drawPass = (ox, oy, fill) => {
    ctx.fillStyle = fill;
    for (let i = 0; i < str.length; i += 1) {
      const glyph = FONT_5X7[str[i]] || FONT_5X7[" "];
      const gx = startX + i * charW + ox;
      for (let r = 0; r < 7; r += 1) {
        const row = glyph[r];
        for (let c = 0; c < 5; c += 1) {
          if (row[c] === "1") {
            ctx.fillRect(gx + c * scale, startY + r * scale + oy, scale, scale);
          }
        }
      }
    }
  };

  if (shadow) {
    drawPass(scale, scale, shadow);
  }
  drawPass(0, 0, color);
}

function makeCanvas(w, h) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const ctx = c.getContext("2d");
  ctx.imageSmoothingEnabled = false;
  return { canvas: c, ctx };
}

function hexToRgb(hex) {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

// Adds a crisp 1px dark-ink outline around any non-transparent sprite silhouette
function applyPixelOutline(canvas, inkHex = PAL.ink) {
  const w = canvas.width;
  const h = canvas.height;
  const ctx = canvas.getContext("2d");
  const img = ctx.getImageData(0, 0, w, h);
  const src = new Uint8ClampedArray(img.data);
  const dst = img.data;
  const [ir, ig, ib] = hexToRgb(inkHex);

  for (let y = 0; y < h; y += 1) {
    for (let x = 0; x < w; x += 1) {
      const idx = (y * w + x) * 4;
      if (src[idx + 3] > 0) continue;
      const hasNeighbor =
        (x > 0 && src[idx - 4 + 3] > 0) ||
        (x < w - 1 && src[idx + 4 + 3] > 0) ||
        (y > 0 && src[idx - w * 4 + 3] > 0) ||
        (y < h - 1 && src[idx + w * 4 + 3] > 0);
      if (hasNeighbor) {
        dst[idx] = ir;
        dst[idx + 1] = ig;
        dst[idx + 2] = ib;
        dst[idx + 3] = 255;
      }
    }
  }
  ctx.putImageData(img, 0, 0);
  return canvas;
}

// Pre-bake a 480x210 Bayer-dithered multi-stop pixel sky backdrop
function bakeDitheredSky(stops) {
  const w = BUF_W;
  const h = 210;
  const { canvas, ctx } = makeCanvas(w, h);
  const img = ctx.createImageData(w, h);
  const data = img.data;
  const rgbs = stops.map(hexToRgb);
  const segs = rgbs.length - 1;

  for (let y = 0; y < h; y += 1) {
    const pos = (y / (h - 1)) * segs;
    const idx0 = Math.min(segs - 1, Math.floor(pos));
    const frac = pos - idx0;
    const cA = rgbs[idx0];
    const cB = rgbs[idx0 + 1];
    const bRow = BAYER4[y & 3];

    for (let x = 0; x < w; x += 1) {
      const thresh = (bRow[x & 3] + 0.5) / 16;
      const pick = frac > thresh ? cB : cA;
      const p = (y * w + x) * 4;
      data[p] = pick[0];
      data[p + 1] = pick[1];
      data[p + 2] = pick[2];
      data[p + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  return canvas;
}

// Bake 1 frame of the Articulated 32-Bit Greek Champion (48x56)
function bakeChampionFrame({
  capeMain,
  capeHi,
  capeDark,
  state,
  frameIdx
}) {
  const { canvas, ctx } = makeCanvas(48, 56);
  const rect = (x, y, w, h, col) => {
    ctx.fillStyle = col;
    ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
  };

  let bodyY = 22;
  let bodyX = 21;
  let legL = 0;
  let legR = 0;
  let spearDx = 0;
  let spearDy = 0;
  let capeLift = 0;
  let shieldFront = false;
  let wreathUp = false;

  if (state === "idle") {
    bodyY = 22 + (frameIdx === 1 || frameIdx === 2 ? 1 : 0);
    capeLift = frameIdx % 2;
  } else if (state === "sprint") {
    const stride = [-5, -3, 1, 5, 3, -1][frameIdx % 6];
    legL = stride;
    legR = -stride;
    bodyY = 21 + (frameIdx % 3 === 1 ? -1 : 0);
    bodyX = 22;
    capeLift = 3 + (frameIdx % 3);
    spearDx = 2;
  } else if (state === "attack") {
    const lunge = [-2, 3, 7, 5, 1][frameIdx % 5];
    bodyX = 21 + lunge;
    bodyY = 21 - (frameIdx === 1 || frameIdx === 2 ? 2 : 0);
    legL = -4;
    legR = 5;
    spearDx = lunge * 2;
    spearDy = -2;
    capeLift = 5;
  } else if (state === "stagger") {
    bodyX = 18 - (frameIdx === 1 ? 2 : 0);
    bodyY = 23;
    legL = -3;
    legR = 3;
    shieldFront = true;
    capeLift = 1;
  } else if (state === "victory") {
    bodyY = 21 - (frameIdx % 2);
    wreathUp = true;
    capeLift = 2 + (frameIdx % 3);
  }

  // 1. Flowing Olympic Cape (behind body)
  const cw = 13 + capeLift;
  rect(bodyX - cw + 2, bodyY + 2, cw, 15 - Math.floor(capeLift * 0.4), capeMain);
  rect(bodyX - cw + 3, bodyY + 2, cw - 3, 3, capeHi);
  rect(bodyX - cw + 1, bodyY + 12, cw - 2, 4, capeDark);
  // Wave notch pixels on cape tail
  if ((frameIdx & 1) === 0) {
    rect(bodyX - cw - 2, bodyY + 6, 3, 6, capeMain);
  } else {
    rect(bodyX - cw - 2, bodyY + 9, 3, 6, capeDark);
  }

  // 2. Legs & Bronze Greaves
  // Back leg
  rect(bodyX + 1 + legL * 0.6, bodyY + 16, 4, 6, PAL.skin2);
  rect(bodyX + 1 + legL, bodyY + 21, 4, 8, PAL.bronze2);
  rect(bodyX + 2 + legL, bodyY + 21, 1, 7, PAL.gold1);
  rect(bodyX + legL, bodyY + 28, 6, 2, PAL.bronze3);

  // Front leg
  rect(bodyX + 6 + legR * 0.6, bodyY + 16, 4, 6, PAL.skin1);
  rect(bodyX + 6 + legR, bodyY + 21, 4, 8, PAL.bronze1);
  rect(bodyX + 7 + legR, bodyY + 21, 2, 7, PAL.goldHi);
  rect(bodyX + 5 + legR, bodyY + 28, 6, 2, PAL.bronze3);

  // 3. White Pleated Chiton & Leather Pteruges Strips
  rect(bodyX, bodyY + 12, 11, 5, PAL.marble1);
  rect(bodyX + 1, bodyY + 13, 2, 4, PAL.bronze2);
  rect(bodyX + 5, bodyY + 13, 2, 4, PAL.bronze2);
  rect(bodyX + 9, bodyY + 13, 2, 4, PAL.bronze2);

  // 4. Sculpted Bronze Muscle-Cuirass
  rect(bodyX, bodyY + 1, 11, 12, PAL.bronze1);
  rect(bodyX + 1, bodyY + 2, 9, 4, PAL.gold2);
  rect(bodyX + 2, bodyY + 2, 3, 2, PAL.goldHi); // specular chest rim
  rect(bodyX + 6, bodyY + 2, 3, 2, PAL.gold1);
  rect(bodyX + 1, bodyY + 10, 9, 2, PAL.gold1); // belt

  // 5. Corinthian Helmet & Horsehair Crest
  const hx = bodyX + 1;
  const hy = bodyY - 10;
  // Sweeping crest
  rect(hx - 3, hy - 5, 12, 4, capeMain);
  rect(hx - 2, hy - 6, 9, 2, capeHi);
  rect(hx - 4, hy - 2, 3, 6, capeDark);
  // Gold crest ridge
  rect(hx, hy - 2, 8, 2, PAL.gold1);
  // Bronze helm dome & cheek-guards
  rect(hx, hy, 9, 9, PAL.gold2);
  rect(hx + 1, hy + 1, 4, 3, PAL.goldHi);
  rect(hx, hy + 6, 4, 4, PAL.bronze2);
  // Dark T-visor eye slit
  rect(hx + 5, hy + 3, 4, 2, PAL.ink);
  rect(hx + 7, hy + 5, 2, 3, PAL.ink);

  // 6. Weapon / Pose Action
  if (shieldFront) {
    // Hoplite bronze shield raised in defensive stagger
    rect(bodyX + 7, bodyY - 1, 7, 15, PAL.gold2);
    rect(bodyX + 8, bodyY + 1, 5, 11, PAL.bronze1);
    rect(bodyX + 9, bodyY + 4, 3, 5, PAL.goldHi);
    // Sweat / recoil sparks
    if (frameIdx % 2 === 0) {
      rect(bodyX - 5, hy + 1, 2, 2, PAL.cyanHi);
      rect(bodyX + 15, bodyY + 2, 2, 2, PAL.goldHi);
    }
  } else if (wreathUp) {
    // Raised arm holding glowing golden laurel crown aloft
    rect(bodyX + 8, bodyY - 8, 3, 10, PAL.skin1);
    const wy = bodyY - 16 - (frameIdx % 2);
    rect(bodyX + 5, wy, 9, 2, PAL.gold1);
    rect(bodyX + 4, wy + 2, 2, 4, PAL.gold2);
    rect(bodyX + 13, wy + 2, 2, 4, PAL.gold2);
    rect(bodyX + 6, wy + 5, 7, 2, PAL.goldHi);
    if (frameIdx % 2 === 0) {
      rect(bodyX + 9, wy - 3, 1, 2, PAL.goldHi);
      rect(bodyX + 2, wy + 3, 2, 1, PAL.goldHi);
      rect(bodyX + 16, wy + 3, 2, 1, PAL.goldHi);
    }
  } else {
    // Sun-Spear & Sword Arm
    rect(bodyX + 7, bodyY + 4, 5, 3, PAL.skin1);
    const sy = bodyY + 5 + spearDy;
    const sx0 = bodyX - 4 + spearDx;
    const sx1 = bodyX + 21 + spearDx;
    rect(sx0, sy, sx1 - sx0, 2, PAL.bronze2);
    rect(sx0 + 2, sy, sx1 - sx0 - 4, 1, PAL.gold1);
    // Gleaming spearhead
    rect(sx1, sy - 1, 4, 4, PAL.gold1);
    rect(sx1 + 4, sy, 3, 2, PAL.goldHi);

    // Attack crescent pixel arc on thrust frames
    if (state === "attack" && (frameIdx === 2 || frameIdx === 3)) {
      rect(sx1 + 3, sy - 7, 2, 16, PAL.gold1);
      rect(sx1 + 5, sy - 5, 2, 12, PAL.goldHi);
    }
  }

  return applyPixelOutline(canvas);
}

// Bake 4 frames of Crackling Overdrive Pixel Flame Aura (56x64)
function bakeOverdriveAuraFrames() {
  const frames = [];
  for (let f = 0; f < 4; f += 1) {
    const { canvas, ctx } = makeCanvas(56, 64);
    for (let i = 0; i < 18; i += 1) {
      const ang = (i / 18) * Math.PI * 2 + f * 0.35;
      const rx = 28 + Math.round(Math.cos(ang) * (17 + ((i + f) % 3) * 2));
      const ry = 32 + Math.round(Math.sin(ang) * (22 + ((i + f) % 2) * 2));
      ctx.fillStyle = (i + f) % 3 === 0 ? PAL.cyanHi : (i + f) % 2 === 0 ? PAL.goldHi : PAL.gold2;
      ctx.fillRect(rx, ry, 2, 4);
    }
    frames.push(canvas);
  }
  return frames;
}

// Bake 4 progressive crack/charge states of the Carved Marble & Bronze Verb Monolith (56x68)
function bakeMonolithFrames() {
  const frames = [];
  for (let charge = 0; charge < 4; charge += 1) {
    const { canvas, ctx } = makeCanvas(56, 68);
    const rect = (x, y, w, h, col) => {
      ctx.fillStyle = col;
      ctx.fillRect(x, y, w, h);
    };

    // Stepped Parian marble plinth base
    rect(6, 58, 44, 6, PAL.marble3);
    rect(8, 58, 40, 2, PAL.marble1);
    rect(10, 53, 36, 5, PAL.marble2);

    // Fluted Monolith Pillar Body
    rect(12, 16, 32, 37, PAL.marble1);
    rect(12, 16, 4, 37, PAL.marbleHi); // specular left rim
    rect(39, 16, 5, 37, PAL.marble3); // shaded right rim
    // Fluting grooves
    for (let gx = 18; gx <= 36; gx += 6) {
      rect(gx, 19, 2, 31, PAL.marble2);
    }

    // Triangular Temple Pediment Crown & Bronze Trim
    rect(8, 13, 40, 4, PAL.gold2);
    rect(10, 13, 36, 1, PAL.goldHi);
    for (let py = 0; py < 9; py += 1) {
      const span = 36 - py * 4;
      rect(28 - Math.floor(span * 0.5), 12 - py, span, 1, py < 2 ? PAL.marble2 : PAL.marble1);
    }
    rect(26, 2, 4, 3, PAL.gold1);

    // Central Carved Bronze Hoplite Medallion Boss
    rect(18, 24, 20, 20, PAL.bronze3);
    rect(19, 25, 18, 18, PAL.gold2);
    rect(21, 27, 14, 14, PAL.cobalt3);
    // Runic Greek Diamond core
    const coreCol = charge >= 2 ? PAL.cyanHi : charge === 1 ? PAL.goldHi : PAL.gold2;
    rect(26, 30, 4, 8, coreCol);
    rect(24, 32, 8, 4, coreCol);

    // Progressive glowing energy cracks as QWERTY letters are typed (charge 1..3)
    if (charge >= 1) {
      rect(27, 18, 2, 6, PAL.gold1);
      rect(27, 44, 2, 6, PAL.gold1);
    }
    if (charge >= 2) {
      rect(15, 28, 4, 2, PAL.goldHi);
      rect(37, 36, 4, 2, PAL.goldHi);
      rect(20, 20, 2, 5, PAL.cyan1);
      rect(34, 43, 2, 5, PAL.cyan1);
    }
    if (charge >= 3) {
      rect(14, 22, 6, 2, PAL.cyanHi);
      rect(35, 24, 6, 2, PAL.goldHi);
      rect(16, 45, 7, 2, PAL.goldHi);
      rect(33, 47, 7, 2, PAL.cyanHi);
    }

    frames.push(applyPixelOutline(canvas));
  }
  return frames;
}

// Bake 16 distinct 32-bit pixel debris chunks (marble, travertine, terracotta, bronze, gold)
function bakeDebrisChunks() {
  const palettes = [
    [PAL.marbleHi, PAL.marble1, PAL.marble3],
    [PAL.marble1, PAL.marble2, PAL.marble4],
    [PAL.terra1, PAL.terra2, PAL.terra3],
    [PAL.goldHi, PAL.gold1, PAL.gold3],
    [PAL.bronze1, PAL.bronze2, PAL.bronze3]
  ];
  const chunks = [];
  for (let i = 0; i < 16; i += 1) {
    const sz = 6 + (i % 4);
    const { canvas, ctx } = makeCanvas(sz + 2, sz + 2);
    const pal = palettes[i % palettes.length];
    ctx.fillStyle = pal[1];
    ctx.fillRect(1, 2, sz - 1, sz - 2);
    ctx.fillStyle = pal[0];
    ctx.fillRect(2, 1, Math.max(2, sz - 3), 2);
    ctx.fillStyle = pal[2];
    ctx.fillRect(2, sz - 1, Math.max(2, sz - 2), 1);
    chunks.push(applyPixelOutline(canvas));
  }
  return chunks;
}

// Bake 8-Frame Bronze Olympic Tripod & Hand-Crafted Pixel Fire (32x52)
function bakeBrazierFrames() {
  const frames = [];
  for (let f = 0; f < 8; f += 1) {
    const { canvas, ctx } = makeCanvas(32, 52);
    const rect = (x, y, w, h, col) => {
      ctx.fillStyle = col;
      ctx.fillRect(x, y, w, h);
    };

    // Tripod bronze legs & lion-claw feet
    for (let step = 0; step < 18; step += 1) {
      const lx = 10 - Math.floor(step * 0.25);
      const rx = 20 + Math.floor(step * 0.25);
      rect(lx, 31 + step, 2, 1, PAL.bronze2);
      rect(rx, 31 + step, 2, 1, PAL.bronze2);
    }
    rect(15, 31, 2, 18, PAL.bronze3);
    rect(8, 41, 16, 2, PAL.gold3);
    rect(4, 49, 4, 2, PAL.gold2);
    rect(24, 49, 4, 2, PAL.gold2);
    rect(14, 49, 4, 2, PAL.gold2);

    // Bronze cauldron bowl with specular rim
    rect(5, 24, 22, 3, PAL.gold1);
    rect(7, 24, 8, 1, PAL.goldHi);
    rect(7, 27, 18, 4, PAL.bronze2);
    rect(10, 31, 12, 2, PAL.bronze3);

    // 8-Frame Roaring Pixel Fire
    const sway = Math.round(Math.sin((f / 8) * Math.PI * 2) * 2);
    const hBoost = (f % 3) * 2;
    // Outer crimson/orange tongues
    rect(8 + sway, 13 - hBoost, 16, 11 + hBoost, PAL.crimson1);
    rect(10 + sway, 8 - hBoost, 12, 16 + hBoost, PAL.terra1);
    rect(13 - sway, 4 - (f % 2) * 2, 6, 8, PAL.crimson1);
    // Mid golden flame
    rect(10 + Math.trunc(sway * 0.5), 13 - hBoost, 12, 11 + hBoost, PAL.gold2);
    rect(12 + sway, 9 - hBoost, 8, 8, PAL.gold1);
    // White-hot core
    rect(12, 18, 8, 6, PAL.goldHi);
    rect(14 + Math.trunc(sway * 0.5), 14, 4, 5, PAL.marbleHi);
    // Detached rising pixel sparks
    rect(11 + ((f * 3) % 9), 2 + (f % 3), 2, 2, PAL.gold1);
    rect(19 - ((f * 2) % 7), 5 - (f % 4), 1, 2, PAL.goldHi);

    frames.push(applyPixelOutline(canvas));
  }
  return frames;
}

// Bake 6-Frame Fluttering Silk Banners (14x30) in Crimson, Gold & Cobalt
function bakeBannerSets() {
  const schemes = {
    crimson: [PAL.crimsonHi, PAL.crimson1, PAL.crimson2, PAL.gold1],
    gold: [PAL.goldHi, PAL.gold1, PAL.gold3, PAL.crimson1],
    cobalt: [PAL.cobaltHi, PAL.cobalt1, PAL.cobalt2, PAL.gold1]
  };
  const out = {};
  for (const [key, [hi, mid, dark, trim]] of Object.entries(schemes)) {
    out[key] = [];
    for (let f = 0; f < 6; f += 1) {
      const { canvas, ctx } = makeCanvas(14, 30);
      ctx.fillStyle = PAL.gold2;
      ctx.fillRect(1, 1, 12, 2);
      for (let y = 3; y < 25; y += 1) {
        const wave = Math.round(Math.sin((y * 0.28) + (f / 6) * Math.PI * 2) * 1.4);
        const bx = 2 + wave;
        ctx.fillStyle = y < 8 ? hi : y > 19 ? dark : mid;
        ctx.fillRect(bx, y, 9, 1);
        ctx.fillStyle = trim;
        ctx.fillRect(bx, y, 1, 1);
        ctx.fillRect(bx + 8, y, 1, 1);
      }
      // Forked swallowtail tassels
      const tailWave = Math.round(Math.sin(25 * 0.28 + (f / 6) * Math.PI * 2));
      ctx.fillStyle = dark;
      ctx.fillRect(2 + tailWave, 25, 3, 3);
      ctx.fillRect(8 + tailWave, 25, 3, 3);
      out[key].push(applyPixelOutline(canvas));
    }
  }
  return out;
}

// Bake Pixel Spectators (8x14, 5 tunic colors x 3 Mexican-wave poses)
function bakeSpectators() {
  const tunics = [PAL.crimson1, PAL.cobalt1, PAL.marble1, PAL.gold2, PAL.olive1];
  return tunics.map((col) => {
    const poses = [];
    for (let p = 0; p < 3; p += 1) {
      const { canvas, ctx } = makeCanvas(10, 16);
      const yOff = p === 2 ? 0 : p === 1 ? 2 : 4;
      // Head
      ctx.fillStyle = PAL.skin1;
      ctx.fillRect(3, 1 + yOff, 4, 4);
      ctx.fillStyle = PAL.inkSoft;
      ctx.fillRect(3, 1 + yOff, 4, 1);
      // Tunic
      ctx.fillStyle = col;
      ctx.fillRect(2, 5 + yOff, 6, 8);
      // Cheering arms
      if (p === 2) {
        ctx.fillStyle = PAL.skin1;
        ctx.fillRect(0, 2, 2, 5);
        ctx.fillRect(8, 2, 2, 5);
      } else if (p === 1) {
        ctx.fillStyle = PAL.skin1;
        ctx.fillRect(1, 5, 1, 4);
        ctx.fillRect(8, 5, 1, 4);
      }
      poses.push(applyPixelOutline(canvas));
    }
    return poses;
  });
}

// Bake Carved Stone Lion Statue (34x24) & Cypress Tree (16x46 x 3 sway frames)
function bakeArenaProps() {
  const lion = makeCanvas(34, 24);
  const r = (x, y, w, h, c) => {
    lion.ctx.fillStyle = c;
    lion.ctx.fillRect(x, y, w, h);
  };
  r(2, 19, 30, 4, PAL.marble3);
  r(3, 19, 28, 1, PAL.marbleHi);
  r(6, 11, 16, 8, PAL.marble2); // torso
  r(7, 11, 12, 2, PAL.marble1);
  r(19, 5, 9, 10, PAL.marble3); // mane
  r(21, 6, 7, 7, PAL.marble1); // head
  r(26, 8, 3, 4, PAL.marble2); // snout
  r(22, 16, 8, 3, PAL.marble1); // forepaws
  applyPixelOutline(lion.canvas);

  const cypress = [];
  for (let f = 0; f < 3; f += 1) {
    const sw = f - 1;
    const { canvas, ctx } = makeCanvas(16, 46);
    ctx.fillStyle = PAL.marble5;
    ctx.fillRect(7, 38, 2, 7);
    for (let y = 3; y < 39; y += 1) {
      const norm = (y - 3) / 36;
      const half = Math.max(1, Math.round(Math.sin(norm * Math.PI * 0.92) * 5));
      const shift = y < 18 ? sw : 0;
      ctx.fillStyle = PAL.olive3;
      ctx.fillRect(8 - half + shift, y, half * 2, 1);
      ctx.fillStyle = y % 3 === 0 ? PAL.olive1 : PAL.olive2;
      ctx.fillRect(8 - half + shift, y, Math.max(1, half), 1);
    }
    cypress.push(applyPixelOutline(canvas));
  }

  return { lion: lion.canvas, cypress };
}

let _atlasCache = null;

export function getSpriteAtlas() {
  if (_atlasCache) return _atlasCache;

  const buildChampSet = (main, hi, dark) => ({
    idle: [0, 1, 2, 3].map((f) => bakeChampionFrame({ capeMain: main, capeHi: hi, capeDark: dark, state: "idle", frameIdx: f })),
    sprint: [0, 1, 2, 3, 4, 5].map((f) => bakeChampionFrame({ capeMain: main, capeHi: hi, capeDark: dark, state: "sprint", frameIdx: f })),
    attack: [0, 1, 2, 3, 4].map((f) => bakeChampionFrame({ capeMain: main, capeHi: hi, capeDark: dark, state: "attack", frameIdx: f })),
    stagger: [0, 1, 2, 3].map((f) => bakeChampionFrame({ capeMain: main, capeHi: hi, capeDark: dark, state: "stagger", frameIdx: f })),
    victory: [0, 1, 2, 3, 4, 5].map((f) => bakeChampionFrame({ capeMain: main, capeHi: hi, capeDark: dark, state: "victory", frameIdx: f }))
  });

  const props = bakeArenaProps();

  _atlasCache = {
    skyDay: bakeDitheredSky([PAL.skyDay0, PAL.skyDay1, PAL.skyDay2, PAL.skyDay3, PAL.skyDay4, PAL.skyDay5]),
    skyOverdrive: bakeDitheredSky([PAL.skyOd0, PAL.skyOd1, PAL.skyOd2, PAL.skyOd3, PAL.skyOd4, PAL.skyOd5]),
    championCobalt: buildChampSet(PAL.cobalt1, PAL.cobaltHi, PAL.cobalt3),
    championCrimson: buildChampSet(PAL.crimson1, PAL.crimsonHi, PAL.crimson3),
    overdriveAura: bakeOverdriveAuraFrames(),
    monolith: bakeMonolithFrames(),
    debris: bakeDebrisChunks(),
    brazier: bakeBrazierFrames(),
    banners: bakeBannerSets(),
    spectators: bakeSpectators(),
    lion: props.lion,
    cypress: props.cypress
  };
  return _atlasCache;
}

// =========================================================================
// 32-Bit Pixel-Art UI Icon Renderers (Zero Anti-Aliasing, Zero SVG, Zero Emoji)
// =========================================================================

function preparePixelIconCanvas(canvas, nativeW, nativeH) {
  if (!canvas) return null;
  canvas.width = nativeW;
  canvas.height = nativeH;
  canvas.style.imageRendering = "pixelated";
  const ctx = canvas.getContext("2d");
  ctx.imageSmoothingEnabled = false;
  ctx.clearRect(0, 0, nativeW, nativeH);
  return ctx;
}

export function drawPixelLaurelMedallion(canvas, tier = "gold", label = "") {
  const ctx = preparePixelIconCanvas(canvas, 32, 32);
  if (!ctx) return;

  const schemes = {
    gold: [PAL.goldHi, PAL.gold1, PAL.gold2, PAL.gold3],
    silver: ["#ffffff", "#e2e8f0", "#94a3b8", "#475569"],
    bronze: ["#ffedd5", PAL.bronze1, PAL.bronze2, PAL.bronze3],
    champion: [PAL.goldHi, PAL.gold1, PAL.crimson1, PAL.gold3]
  };
  const [hi, mid, shade, dark] = schemes[tier] || schemes.gold;

  // Pixel circle disc (radius 10 centered at 16,16)
  for (let y = 5; y <= 26; y += 1) {
    for (let x = 5; x <= 26; x += 1) {
      const dx = x - 15.5;
      const dy = y - 15.5;
      const d2 = dx * dx + dy * dy;
      if (d2 <= 105) {
        if (d2 > 82) ctx.fillStyle = PAL.ink;
        else if (d2 > 60) ctx.fillStyle = dark;
        else if (dx + dy < -3) ctx.fillStyle = hi;
        else if (dx + dy > 4) ctx.fillStyle = shade;
        else ctx.fillStyle = mid;
        ctx.fillRect(x, y, 1, 1);
      }
    }
  }

  // Pixel olive/laurel wreath leaves framing left & right
  const leafCol = tier === "silver" ? "#cbd5e1" : PAL.gold1;
  const leafPts = [
    [3, 18], [2, 15], [3, 12], [4, 9], [6, 7],
    [28, 18], [29, 15], [28, 12], [27, 9], [25, 7]
  ];
  for (const [lx, ly] of leafPts) {
    ctx.fillStyle = PAL.ink;
    ctx.fillRect(lx - 1, ly - 1, 4, 4);
    ctx.fillStyle = leafCol;
    ctx.fillRect(lx, ly, 2, 2);
  }

  if (label) {
    const clean = String(label).slice(0, 4);
    drawBitmapText(ctx, clean, 16, 16, {
      color: "#fffdf7",
      shadow: PAL.ink,
      scale: 1
    });
  }
}

export function drawPixelColosseumCrest(canvas) {
  const ctx = preparePixelIconCanvas(canvas, 32, 32);
  if (!ctx) return;

  // Outer pixel shield / medallion
  for (let y = 2; y <= 29; y += 1) {
    for (let x = 2; x <= 29; x += 1) {
      const dx = x - 15.5;
      const dy = y - 15.5;
      const d2 = dx * dx + dy * dy;
      if (d2 <= 190) {
        ctx.fillStyle = d2 > 158 ? PAL.ink : d2 > 125 ? PAL.gold2 : PAL.cobalt3;
        ctx.fillRect(x, y, 1, 1);
      }
    }
  }

  // Pixel Parthenon Temple inside crest
  for (let py = 0; py < 6; py += 1) {
    const span = 18 - py * 3;
    ctx.fillStyle = py === 0 ? PAL.gold1 : PAL.marbleHi;
    ctx.fillRect(16 - Math.floor(span * 0.5), 11 - py, span, 1);
  }
  ctx.fillStyle = PAL.gold1;
  ctx.fillRect(7, 12, 18, 2);
  // 4 fluted pixel columns
  for (let i = 0; i < 4; i += 1) {
    const cx = 8 + i * 5;
    ctx.fillStyle = PAL.marbleHi;
    ctx.fillRect(cx, 14, 2, 9);
    ctx.fillStyle = PAL.marble3;
    ctx.fillRect(cx + 2, 14, 1, 9);
  }
  ctx.fillStyle = PAL.marble1;
  ctx.fillRect(6, 23, 20, 2);
}

export function drawPixelDirectionBadge(canvas, direction = "forward") {
  const ctx = preparePixelIconCanvas(canvas, 116, 20);
  if (!ctx) return;
  const isFwd = direction !== "reverse";

  // Pixel plaque border
  ctx.fillStyle = PAL.ink;
  ctx.fillRect(0, 0, 116, 20);
  ctx.fillStyle = PAL.gold1;
  ctx.fillRect(1, 1, 114, 18);
  ctx.fillStyle = isFwd ? PAL.bronze3 : PAL.crimson3;
  ctx.fillRect(3, 3, 110, 14);
  ctx.fillStyle = isFwd ? PAL.bronze2 : PAL.crimson2;
  ctx.fillRect(3, 3, 110, 6);

  // Corner gold rivets
  ctx.fillStyle = PAL.goldHi;
  ctx.fillRect(4, 4, 2, 2);
  ctx.fillRect(110, 4, 2, 2);
  ctx.fillRect(4, 14, 2, 2);
  ctx.fillRect(110, 14, 2, 2);

  drawBitmapText(ctx, isFwd ? "BASE -> PAST" : "PAST -> BASE", 58, 10, {
    color: PAL.goldHi,
    shadow: PAL.ink,
    scale: 1
  });
}

export function drawPixelAudioIcon(canvas, muted = false) {
  const ctx = preparePixelIconCanvas(canvas, 20, 20);
  if (!ctx) return;

  // Pixel speaker horn
  ctx.fillStyle = PAL.ink;
  ctx.fillRect(2, 6, 5, 8);
  ctx.fillStyle = muted ? PAL.marble3 : PAL.gold1;
  ctx.fillRect(3, 7, 3, 6);
  for (let i = 0; i < 5; i += 1) {
    ctx.fillStyle = PAL.ink;
    ctx.fillRect(6 + i, 5 - Math.floor(i * 0.6), 2, 10 + Math.floor(i * 1.2));
    ctx.fillStyle = muted ? PAL.marble2 : i < 2 ? PAL.goldHi : PAL.gold2;
    ctx.fillRect(6 + i, 6 - Math.floor(i * 0.6), 1, 8 + Math.floor(i * 1.2));
  }

  if (muted) {
    ctx.fillStyle = PAL.crimson1;
    for (let i = 0; i < 6; i += 1) {
      ctx.fillRect(13 + i, 7 + i, 2, 2);
      ctx.fillRect(13 + i, 12 - i, 2, 2);
    }
  } else {
    ctx.fillStyle = PAL.goldHi;
    ctx.fillRect(13, 8, 1, 4);
    ctx.fillRect(15, 6, 1, 8);
    ctx.fillRect(17, 4, 1, 12);
  }
}
