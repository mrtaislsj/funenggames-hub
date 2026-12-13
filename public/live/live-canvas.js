// High-Craft 2D HTML5 <canvas> Studio Theme Engine, LiveVisualTokens Registry, Charts, Slider, Pin & Podium
// Strictly 2D (<canvas> + CSS), 60 FPS offscreen-cached, ZERO Unicode emojis and ZERO SVG elements anywhere.

import { parseEquippedPokemonId } from "../safari/safari-roster.js";

export const LIVE_THEME_LIST = Object.freeze([
  { id: "stadium", name: "Championship Arena", sub: "Floodlight trusses, mowed turf & chrome deck", accent: "#38bdf8" },
  { id: "synthwave", name: "80s Neon Horizon", sub: "Sunset skyline, neon grid & swaying palms", accent: "#f43f5e" },
  { id: "castle", name: "Royal Keep & Rune Hall", sub: "Ashlar masonry, gothic beams & torchlight", accent: "#f59e0b" },
  { id: "arcade", name: "16-Bit Deluxe Cabinet", sub: "Nebula starfield, aluminum bezel & neon tubes", accent: "#00f0ff" },
  { id: "safari", name: "Emerald Canopy", sub: "Mossy waterfall cliff, mist & golden sunbeams", accent: "#84cc16" },
  { id: "space", name: "Orbital Bridge", sub: "Planetary horizon glow & titanium bulkheads", accent: "#60a5fa" },
  { id: "gameshow", name: "Prime-Time TV Studio", sub: "Pleated velvet curtains, spotlights & marquee", accent: "#fbbf24" },
  { id: "classroom", name: "Slate & Oak Studio", sub: "Matte slate chalkboard, oak frame & daylight", accent: "#86efac" }
]);

/* =========================================================================
   1. SINGLE SHARED VISUAL TOKEN REGISTRY (LiveVisualTokens)
      Used identically across Host Projector, Student iPad & Deck Builder.
   ========================================================================= */

const QUIZ_POLL_SLOTS = Object.freeze([
  {
    index: 0,
    label: "A",
    letter: "A",
    glyph: "triangle",
    bgTop: "#f87171",
    bgMid: "#dc2626",
    bgBottom: "#b91c1c",
    lip: "#7f1d1d",
    border: "#fca5a5",
    glow: "rgba(220, 38, 38, 0.52)",
    barColor: "#dc2626",
    barCap: "#fca5a5",
    text: "#ffffff"
  },
  {
    index: 1,
    label: "B",
    letter: "B",
    glyph: "diamond",
    bgTop: "#60a5fa",
    bgMid: "#2563eb",
    bgBottom: "#1d4ed8",
    lip: "#1e3a8a",
    border: "#93c5fd",
    glow: "rgba(37, 99, 235, 0.52)",
    barColor: "#2563eb",
    barCap: "#93c5fd",
    text: "#ffffff"
  },
  {
    index: 2,
    label: "C",
    letter: "C",
    glyph: "circle",
    bgTop: "#fbbf24",
    bgMid: "#d97706",
    bgBottom: "#b45309",
    lip: "#78350f",
    border: "#fde68a",
    glow: "rgba(217, 119, 6, 0.52)",
    barColor: "#d97706",
    barCap: "#fde68a",
    text: "#ffffff"
  },
  {
    index: 3,
    label: "D",
    letter: "D",
    glyph: "square",
    bgTop: "#4ade80",
    bgMid: "#16a34a",
    bgBottom: "#15803d",
    lip: "#14532d",
    border: "#86efac",
    glow: "rgba(22, 163, 74, 0.52)",
    barColor: "#16a34a",
    barCap: "#86efac",
    text: "#ffffff"
  },
  {
    index: 4,
    label: "E",
    letter: "E",
    glyph: "pentagon",
    bgTop: "#a78bfa",
    bgMid: "#7c3aed",
    bgBottom: "#6d28d9",
    lip: "#4c1d95",
    border: "#ddd6fe",
    glow: "rgba(124, 58, 237, 0.52)",
    barColor: "#7c3aed",
    barCap: "#ddd6fe",
    text: "#ffffff"
  },
  {
    index: 5,
    label: "F",
    letter: "F",
    glyph: "star",
    bgTop: "#fb923c",
    bgMid: "#ea580c",
    bgBottom: "#c2410c",
    lip: "#7c2d12",
    border: "#fed7aa",
    glow: "rgba(234, 88, 12, 0.52)",
    barColor: "#ea580c",
    barCap: "#fed7aa",
    text: "#ffffff"
  }
]);

const TRUE_FALSE_SLOTS = Object.freeze([
  {
    index: 0,
    label: "TRUE",
    letter: "T",
    glyph: "tick",
    bgTop: "#4ade80",
    bgMid: "#16a34a",
    bgBottom: "#15803d",
    lip: "#14532d",
    border: "#86efac",
    glow: "rgba(22, 163, 74, 0.58)",
    barColor: "#16a34a",
    barCap: "#86efac",
    text: "#ffffff"
  },
  {
    index: 1,
    label: "FALSE",
    letter: "F",
    glyph: "cross",
    bgTop: "#f87171",
    bgMid: "#dc2626",
    bgBottom: "#b91c1c",
    lip: "#7f1d1d",
    border: "#fca5a5",
    glow: "rgba(220, 38, 38, 0.58)",
    barColor: "#dc2626",
    barCap: "#fca5a5",
    text: "#ffffff"
  }
]);

const PUZZLE_TILE_STYLES = Object.freeze([
  { num: 1, bg: "#2563eb", lip: "#1e3a8a", border: "#93c5fd", text: "#ffffff" },
  { num: 2, bg: "#16a34a", lip: "#14532d", border: "#86efac", text: "#ffffff" },
  { num: 3, bg: "#d97706", lip: "#78350f", border: "#fde68a", text: "#ffffff" },
  { num: 4, bg: "#7c3aed", lip: "#4c1d95", border: "#ddd6fe", text: "#ffffff" }
]);

export const CHOICE_COLORS = Object.freeze(QUIZ_POLL_SLOTS.map((s) => s.barColor));

function getClampedDpr() {
  return Math.min(typeof window !== "undefined" ? window.devicePixelRatio || 1 : 1, 2);
}

function drawRoundedRectPath(ctx, x, y, w, h, r) {
  const rad = Math.max(0, Math.min(r, w / 2, h / 2));
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.lineTo(x + w - rad, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + rad);
  ctx.lineTo(x + w, y + h - rad);
  ctx.quadraticCurveTo(x + w, y + h, x + w - rad, y + h);
  ctx.lineTo(x + rad, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - rad);
  ctx.lineTo(x, y + rad);
  ctx.quadraticCurveTo(x, y, x + rad, y);
  ctx.closePath();
}

export const LiveVisualTokens = Object.freeze({
  SLIDER_THEME: Object.freeze({
    trackBg: "#0f172a",
    trackBorder: "#475569",
    fillStart: "#22d3ee",
    fillEnd: "#2563eb",
    knobTop: "#fef08a",
    knobMid: "#eab308",
    knobLip: "#713f12",
    targetZone: "rgba(34, 197, 94, 0.34)",
    targetLine: "#4ade80"
  }),

  PIN_STYLE: Object.freeze({
    self: "#facc15",
    correct: "#22c55e",
    wrong: "#ef4444",
    neutral: "#38bdf8"
  }),

  getChoiceStyle(itemType, index = 0) {
    const t = String(itemType || "quiz").toLowerCase();
    if (t === "true_false") {
      return TRUE_FALSE_SLOTS[Number(index) === 1 ? 1 : 0];
    }
    const slot = ((Number(index) % 6) + 6) % 6;
    return QUIZ_POLL_SLOTS[slot];
  },

  getPuzzleTileStyle(index = 0) {
    const slot = ((Number(index) % 4) + 4) % 4;
    return PUZZLE_TILE_STYLES[slot];
  },

  applyChoiceButtonStyle(el, style) {
    if (!el || !style) return el;
    el.style.setProperty("--pad-top", style.bgTop);
    el.style.setProperty("--pad-mid", style.bgMid);
    el.style.setProperty("--pad-bot", style.bgBottom);
    el.style.setProperty("--pad-lip", style.lip);
    el.style.setProperty("--pad-border", style.border);
    el.style.setProperty("--pad-glow", style.glow);
    return el;
  },

  createPuzzleBadgeElement(index = 0) {
    const st = LiveVisualTokens.getPuzzleTileStyle(index);
    const badge = document.createElement("span");
    badge.className = "live-puzzle-num-badge";
    badge.style.background = `linear-gradient(180deg, ${st.bg} 0%, ${st.lip} 100%)`;
    badge.style.borderColor = st.border;
    badge.style.color = st.text;
    badge.textContent = String(index + 1);
    return badge;
  },

  drawGlyph(canvasOrCtx, glyphName, color = "#ffffff", opts = {}) {
    let ctx = null;
    let cx = 0;
    let cy = 0;
    let size = 32;

    if (canvasOrCtx && typeof canvasOrCtx.getContext === "function") {
      const cvs = canvasOrCtx;
      const cssSize = Number(opts.size) || Number(cvs.dataset.cssSize) || cvs.width || 34;
      const dpr = getClampedDpr();
      cvs.width = Math.round(cssSize * dpr);
      cvs.height = Math.round(cssSize * dpr);
      cvs.style.width = `${cssSize}px`;
      cvs.style.height = `${cssSize}px`;
      cvs.dataset.cssSize = String(cssSize);
      ctx = cvs.getContext("2d");
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, cssSize, cssSize);
      size = cssSize;
      cx = cssSize / 2;
      cy = cssSize / 2;
    } else if (canvasOrCtx) {
      ctx = canvasOrCtx;
      size = Number(opts.size) || 24;
      cx = Number(opts.x) || 0;
      cy = Number(opts.y) || 0;
    }
    if (!ctx) return;

    ctx.save();
    ctx.imageSmoothingEnabled = true;
    const g = String(glyphName || "triangle").toLowerCase();
    const r = size * 0.36;

    ctx.shadowColor = "rgba(0, 0, 0, 0.48)";
    ctx.shadowBlur = Math.max(2, size * 0.08);
    ctx.shadowOffsetY = Math.max(1, size * 0.05);

    if (g === "tick" || g === "check") {
      ctx.strokeStyle = "#081020";
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      ctx.lineWidth = Math.max(4.5, size * 0.21);
      ctx.beginPath();
      ctx.moveTo(cx - r * 0.82, cy + r * 0.06);
      ctx.lineTo(cx - r * 0.18, cy + r * 0.72);
      ctx.lineTo(cx + r * 0.88, cy - r * 0.64);
      ctx.stroke();

      ctx.shadowColor = "transparent";
      ctx.strokeStyle = color;
      ctx.lineWidth = Math.max(3, size * 0.145);
      ctx.stroke();
      ctx.restore();
      return;
    }

    if (g === "cross") {
      const arm = r * 0.72;
      ctx.strokeStyle = "#081020";
      ctx.lineCap = "round";
      ctx.lineWidth = Math.max(4.5, size * 0.21);
      ctx.beginPath();
      ctx.moveTo(cx - arm, cy - arm);
      ctx.lineTo(cx + arm, cy + arm);
      ctx.moveTo(cx + arm, cy - arm);
      ctx.lineTo(cx - arm, cy + arm);
      ctx.stroke();

      ctx.shadowColor = "transparent";
      ctx.strokeStyle = color;
      ctx.lineWidth = Math.max(3, size * 0.145);
      ctx.stroke();
      ctx.restore();
      return;
    }

    if (g === "pin") {
      // Teardrop target pin centered with tip at (cx, cy)
      const headR = size * 0.28;
      const headY = cy - headR * 1.45;
      ctx.fillStyle = color;
      ctx.strokeStyle = "#081020";
      ctx.lineWidth = Math.max(2, size * 0.075);
      ctx.beginPath();
      ctx.arc(cx, headY, headR, Math.PI * 0.82, Math.PI * 0.18, false);
      ctx.lineTo(cx, cy);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.shadowColor = "transparent";
      ctx.fillStyle = "#ffffff";
      ctx.beginPath();
      ctx.arc(cx, headY, headR * 0.38, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      return;
    }

    ctx.fillStyle = color;
    ctx.strokeStyle = "rgba(8, 13, 26, 0.88)";
    ctx.lineWidth = Math.max(2, size * 0.07);
    ctx.lineJoin = "round";
    ctx.beginPath();

    if (g === "triangle") {
      ctx.moveTo(cx, cy - r * 1.02);
      ctx.lineTo(cx + r * 1.02, cy + r * 0.86);
      ctx.lineTo(cx - r * 1.02, cy + r * 0.86);
      ctx.closePath();
    } else if (g === "diamond") {
      ctx.moveTo(cx, cy - r * 1.08);
      ctx.lineTo(cx + r * 1.04, cy);
      ctx.lineTo(cx, cy + r * 1.08);
      ctx.lineTo(cx - r * 1.04, cy);
      ctx.closePath();
    } else if (g === "circle") {
      ctx.arc(cx, cy, r * 0.96, 0, Math.PI * 2);
    } else if (g === "square") {
      const s = r * 1.72;
      drawRoundedRectPath(ctx, cx - s / 2, cy - s / 2, s, s, Math.max(3, size * 0.1));
    } else if (g === "pentagon") {
      for (let i = 0; i < 5; i += 1) {
        const ang = -Math.PI / 2 + (i * Math.PI * 2) / 5;
        const px = cx + Math.cos(ang) * r * 1.02;
        const py = cy + Math.sin(ang) * r * 1.02;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
    } else {
      // star
      for (let i = 0; i < 10; i += 1) {
        const rad = i % 2 === 0 ? r * 1.08 : r * 0.48;
        const ang = -Math.PI / 2 + (i * Math.PI) / 5;
        const px = cx + Math.cos(ang) * rad;
        const py = cy + Math.sin(ang) * rad;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
    }

    ctx.fill();
    ctx.stroke();
    ctx.restore();
  },

  createChoiceEmblemCanvas(itemType, index = 0, size = 34) {
    const style = LiveVisualTokens.getChoiceStyle(itemType, index);
    const cvs = document.createElement("canvas");
    cvs.className = "live-emblem-canvas";
    cvs.setAttribute("aria-hidden", "true");
    LiveVisualTokens.drawGlyph(cvs, style.glyph, "#ffffff", { size });
    return cvs;
  }
});

/* =========================================================================
   2. 12x12 PIXEL ART ICON RENDERER (FOR HUD / LOCKOUT / TROPHY BADGES)
   ========================================================================= */

const PAL = {
  K: "#080d1a",
  W: "#ffffff",
  S: "#cbd5e1",
  N: "#64748b",
  R: "#ef4444",
  D: "#991b1b",
  G: "#22c55e",
  E: "#15803d",
  Y: "#facc15",
  T: "#d97706",
  M: "#92400e",
  C: "#22d3ee",
  B: "#2563eb",
  P: "#ec4899",
  V: "#a855f7"
};

const PIXEL_ICONS = {
  broadcast: [
    "..CC....CC..",
    ".C..C..C..C.",
    "C.CC.KK.CC.C",
    "C.C.KRRK.C.C",
    "C.C.KRRK.C.C",
    "..C..KK..C..",
    ".....KK.....",
    "....KSSK....",
    "....KSSK....",
    "...KSSSSK...",
    "..KKKKKKKK..",
    "............"
  ],
  lock: [
    "...KKKKKK...",
    "..KSSSSSSK..",
    "..KSKKKKKS..",
    "..KSK..KSK..",
    ".KKKKKKKKKK.",
    ".KYYYYYYYYK.",
    ".KYYYKKYYYK.",
    ".KYYYKKYYYK.",
    ".KYYYYYYYYK.",
    ".KTTTTTTTTK.",
    ".KKKKKKKKKK.",
    "............"
  ],
  warning: [
    ".....KK.....",
    "....KYYK....",
    "....KYYK....",
    "...KYYYYK...",
    "...KYKKYK...",
    "..KYYKKYYK..",
    "..KYYKKYYK..",
    ".KYYYYYYYYK.",
    ".KYYYKKYYYK.",
    "KYYYYYYYYYYK",
    "KKKKKKKKKKKK",
    "............"
  ],
  trophy_1: [
    "KKKKKKKKKKKK",
    "KYYYYYYYYYYK",
    "KYKYYWWYYKYK",
    ".KKYYYYYYKK.",
    "..KYYYYYYK..",
    "...KYYYYK...",
    "....KYYK....",
    "....KYYK....",
    "..KKTTTTKK..",
    ".KYYYYYYYYK.",
    ".KKKKKKKKKK.",
    "............"
  ],
  trophy_2: [
    "KKKKKKKKKKKK",
    "KSSSSSSSSSSK",
    "KSKSSWWSSKSK",
    ".KKSSSSSSKK.",
    "..KSSSSSSK..",
    "...KSSSSK...",
    "....KSSK....",
    "....KSSK....",
    "..KKNNNNKK..",
    ".KSSSSSSSSK.",
    ".KKKKKKKKKK.",
    "............"
  ],
  trophy_3: [
    "KKKKKKKKKKKK",
    "KTTTTTTTTTTK",
    "KTKTTWWTTKTK",
    ".KKTTTTTTKK.",
    "..KTTTTTTK..",
    "...KTTTTK...",
    "....KTTK....",
    "....KTTK....",
    "..KKMMMMKK..",
    ".KTTTTTTTTK.",
    ".KKKKKKKKKK.",
    "............"
  ],
  coin: [
    "...KKKKKK...",
    "..KYYYYYYK..",
    ".KYYWWWWYYK.",
    "KYYWYYYYWYYK",
    "KYYWYYYYYYYK",
    "KYYWYYYYWYYK",
    "KYYYWWWWYYYK",
    ".KTTTTTTTTK.",
    "..KKKKKKKK..",
    "............",
    "............",
    "............"
  ],
  bond: [
    "...KKKKKK...",
    "..KCCCCCCK..",
    ".KCCWWWWCCK.",
    "KCCWBBBBWCCK",
    "KCCBBBBBBCCK",
    "KCCBBBBBBCCK",
    ".KCCBBBBCCK.",
    "..KCCCCCCK..",
    "...KKKKKK...",
    "............",
    "............",
    "............"
  ],
  audio_on: [
    "....KK..C...",
    "...KWWK..C..",
    ".KKWWWK.C.C.",
    "KWWWWWK.C.C.",
    "KWWWWWK.C.C.",
    ".KKWWWK.C.C.",
    "...KWWK..C..",
    "....KK..C...",
    "............",
    "............",
    "............",
    "............"
  ],
  audio_off: [
    "....KK......",
    "...KWWK.R.R.",
    ".KKWWWK..R..",
    "KWWWWWK.R.R.",
    "KWWWWWK.....",
    ".KKWWWK.....",
    "...KWWK.....",
    "....KK......",
    "............",
    "............",
    "............",
    "............"
  ],
  pin: [
    "...KKKKKK...",
    "..KRRRRRRK..",
    ".KRRWWWWRRK.",
    ".KRRWKKWRRK.",
    ".KRRWWWWRRK.",
    "..KRRRRRRK..",
    "...KRRRRK...",
    "....KRRK....",
    "....KSSK....",
    ".....KK.....",
    "............",
    "............"
  ],
  clock: [
    "...KKKKKK...",
    "..KWWWWWWK..",
    ".KWWKKKKWWK.",
    "KWWK..K..WWK",
    "KWWK..K..WWK",
    "KWWK..KKKWWK",
    "KWWK.....WWK",
    ".KWWKKKKWWK.",
    "..KWWWWWWK..",
    "...KKKKKK...",
    "............",
    "............"
  ],
  players: [
    "...KKKK.....",
    "..KCCCCK.KK.",
    "..KCCCCKKYYK",
    "...KKKK.KYYK",
    ".KKKKKKKKKK.",
    "KCCCCCCCCYYK",
    "KCCCCCCCCYYK",
    "KKKKKKKKKKKK",
    "............",
    "............",
    "............",
    "............"
  ],
  check: [
    "............",
    ".........KK.",
    "........KGGK",
    ".......KGGK.",
    "..KK..KGGK..",
    ".KGGKKGGK...",
    "KGGGGGGK....",
    ".KGGGGK.....",
    "..KKKK......",
    "............",
    "............",
    "............"
  ],
  cross: [
    ".KK......KK.",
    "KRRK....KRRK",
    ".KRRK..KRRK.",
    "..KRRKKRRK..",
    "...KRRRRK...",
    "...KRRRRK...",
    "..KRRKKRRK..",
    ".KRRK..KRRK.",
    "KRRK....KRRK",
    ".KK......KK.",
    "............",
    "............"
  ],
  arrow_up: [
    ".....KK.....",
    "....KCCK....",
    "...KCCCCK...",
    "..KCCCCCCK..",
    ".KCCCCCCCCK.",
    "KKKKKKKKKKKK",
    "....KCCK....",
    "....KCCK....",
    "....KCCK....",
    "....KKKK....",
    "............",
    "............"
  ],
  arrow_down: [
    "....KKKK....",
    "....KCCK....",
    "....KCCK....",
    "....KCCK....",
    "KKKKKKKKKKKK",
    ".KCCCCCCCCK.",
    "..KCCCCCCK..",
    "...KCCCCK...",
    "....KCCK....",
    ".....KK.....",
    "............",
    "............"
  ],
  pokeball: [
    "...KKKKKK...",
    "..KRRRRRRK..",
    ".KRRRRRRRRK.",
    "KRRRRRRRRRRK",
    "KKKKKWWKKKKK",
    "KKKKWWWWKKKK",
    "KWWWWKKWWWWK",
    ".KWWWWWWWWK.",
    "..KWWWWWWK..",
    "...KKKKKK...",
    "............",
    "............"
  ]
};

export function paintLivePixelIcon(cvs, name, scale = 2) {
  const rows = PIXEL_ICONS[name] || PIXEL_ICONS.broadcast;
  cvs.width = 12 * scale;
  cvs.height = 12 * scale;
  cvs.classList.add("live-pixel-canvas");
  const ctx = cvs.getContext("2d");
  ctx.imageSmoothingEnabled = false;
  ctx.clearRect(0, 0, cvs.width, cvs.height);
  for (let y = 0; y < rows.length; y += 1) {
    const row = rows[y];
    for (let x = 0; x < row.length; x += 1) {
      const hex = PAL[row[x]];
      if (!hex) continue;
      ctx.fillStyle = hex;
      ctx.fillRect(x * scale, y * scale, scale, scale);
    }
  }
  return cvs;
}

export function createLivePixelIconCanvas(name, scale = 2) {
  const cvs = document.createElement("canvas");
  cvs.setAttribute("aria-hidden", "true");
  return paintLivePixelIcon(cvs, name, scale);
}

export function createChoiceShapeCanvas(index, size = 34, itemType = "quiz") {
  return LiveVisualTokens.createChoiceEmblemCanvas(itemType, index, size);
}

export function createCompanionElement(petId, size = 36) {
  const wrap = document.createElement("span");
  wrap.style.display = "inline-flex";
  wrap.style.alignItems = "center";
  wrap.style.justifyContent = "center";
  wrap.style.width = `${size}px`;
  wrap.style.height = `${size}px`;
  wrap.style.flexShrink = "0";

  const parsed = petId ? parseEquippedPokemonId(petId) : null;
  if (parsed?.urls) {
    const img = document.createElement("img");
    img.alt = parsed.displayName || "Pokemon";
    img.style.maxWidth = `${size}px`;
    img.style.maxHeight = `${size}px`;
    img.style.imageRendering = "pixelated";
    img.decoding = "async";
    img.onerror = () => {
      if (img.src !== parsed.urls.fallbackPngUrl) {
        img.src = parsed.urls.fallbackPngUrl;
      } else {
        wrap.innerHTML = "";
        wrap.appendChild(createLivePixelIconCanvas("pokeball", Math.max(2, Math.floor(size / 12))));
      }
    };
    img.src = parsed.urls.animUrl;
    wrap.appendChild(img);
    return wrap;
  }

  wrap.appendChild(createLivePixelIconCanvas("pokeball", Math.max(2, Math.floor(size / 12))));
  return wrap;
}

/* =========================================================================
   3. HIGH-END 2D RENDERING PIPELINE & 8 STUDIO ROOM THEMES
      - Offscreen bgBuffer + grainBuffer cached on resize/theme change
      - 4 Depth Planes + Additive Volumetric Lighting + Reactive Choreography
   ========================================================================= */

function hashRand(seed) {
  let x = Math.sin(seed * 12.9898 + 78.233) * 43758.5453;
  return x - Math.floor(x);
}

function buildGrainPattern(mainCtx, theme) {
  const gCvs = document.createElement("canvas");
  gCvs.width = 160;
  gCvs.height = 160;
  const gCtx = gCvs.getContext("2d");

  if (theme === "arcade" || theme === "synthwave") {
    // Delicate CRT RGB phosphor scanlines
    for (let y = 0; y < 160; y += 3) {
      gCtx.fillStyle = "rgba(0, 0, 0, 0.24)";
      gCtx.fillRect(0, y, 160, 1);
      gCtx.fillStyle = "rgba(255, 255, 255, 0.03)";
      gCtx.fillRect(0, y + 1, 160, 1);
    }
  } else if (theme === "classroom") {
    // Authentic chalk-dust micro smudges & faint slate grain
    for (let i = 0; i < 650; i += 1) {
      const rx = Math.floor(hashRand(i * 3) * 160);
      const ry = Math.floor(hashRand(i * 3 + 1) * 160);
      const a = 0.02 + hashRand(i * 3 + 2) * 0.055;
      gCtx.fillStyle = `rgba(255, 255, 255, ${a.toFixed(3)})`;
      gCtx.fillRect(rx, ry, 2, 1);
    }
  } else {
    // Fine studio film / stone / metal surface grain
    for (let i = 0; i < 700; i += 1) {
      const rx = Math.floor(hashRand(i * 5) * 160);
      const ry = Math.floor(hashRand(i * 5 + 1) * 160);
      const light = i % 2 === 0;
      gCtx.fillStyle = light ? "rgba(255, 255, 255, 0.028)" : "rgba(0, 0, 0, 0.04)";
      gCtx.fillRect(rx, ry, 1, 1);
    }
  }

  return mainCtx.createPattern(gCvs, "repeat");
}

function renderStaticThemeArchitecture(ctx, w, h, theme) {
  ctx.clearRect(0, 0, w, h);

  if (theme === "stadium") {
    // Plane 1: Deep twilight-to-indigo stadium sky
    const sky = ctx.createLinearGradient(0, 0, 0, h * 0.62);
    sky.addColorStop(0, "#04091a");
    sky.addColorStop(0.55, "#0b1d3a");
    sky.addColorStop(1, "#123458");
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w, h * 0.62);

    // Plane 2: Towering steel floodlight trusses (left & right)
    for (const side of [0.11, 0.89]) {
      const tx = w * side;
      const topY = h * 0.06;
      const botY = h * 0.54;
      ctx.strokeStyle = "#334155";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(tx - 14, botY);
      ctx.lineTo(tx - 8, topY + 22);
      ctx.moveTo(tx + 14, botY);
      ctx.lineTo(tx + 8, topY + 22);
      ctx.stroke();

      ctx.lineWidth = 1.5;
      for (let y = topY + 28; y < botY; y += 22) {
        ctx.beginPath();
        ctx.moveTo(tx - 11, y);
        ctx.lineTo(tx + 11, y + 18);
        ctx.moveTo(tx + 11, y);
        ctx.lineTo(tx - 11, y + 18);
        ctx.stroke();
      }
      // Floodlight lamp bank housing
      const bankW = 64;
      const bankH = 24;
      const bankGrad = ctx.createLinearGradient(tx - bankW / 2, topY, tx + bankW / 2, topY + bankH);
      bankGrad.addColorStop(0, "#64748b");
      bankGrad.addColorStop(1, "#1e293b");
      ctx.fillStyle = bankGrad;
      drawRoundedRectPath(ctx, tx - bankW / 2, topY, bankW, bankH, 4);
      ctx.fill();
      for (let r = 0; r < 2; r += 1) {
        for (let c = 0; c < 5; c += 1) {
          ctx.fillStyle = "#e0f2fe";
          ctx.beginPath();
          ctx.arc(tx - 22 + c * 11, topY + 7 + r * 10, 3.2, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }

    // Layered stadium bowl & crowd tiers
    const bowlY = h * 0.44;
    const bowlH = h * 0.17;
    const bowlGrad = ctx.createLinearGradient(0, bowlY, 0, bowlY + bowlH);
    bowlGrad.addColorStop(0, "#0f172a");
    bowlGrad.addColorStop(1, "#060b16");
    ctx.fillStyle = bowlGrad;
    ctx.fillRect(0, bowlY, w, bowlH);

    // Crowd silhouette heads
    for (let row = 0; row < 4; row += 1) {
      const ry = bowlY + 12 + row * (bowlH * 0.22);
      ctx.fillStyle = row % 2 === 0 ? "#162238" : "#10192b";
      for (let x = 4; x < w; x += 9) {
        const jit = hashRand(x + row * 97) * 4;
        ctx.beginPath();
        ctx.arc(x, ry + jit, 4.2, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Precision-mowed two-tone emerald turf stripes + subtle grass texture
    const turfY = bowlY + bowlH;
    const deckH = Math.max(26, h * 0.075);
    const turfH = h - turfY - deckH;
    const stripeCount = 12;
    for (let i = 0; i < stripeCount; i += 1) {
      const sxTop = (i / stripeCount) * w;
      const sxNextTop = ((i + 1) / stripeCount) * w;
      const spread = 1.32;
      const sxBot = w / 2 + (sxTop - w / 2) * spread;
      const sxNextBot = w / 2 + (sxNextTop - w / 2) * spread;

      const g = ctx.createLinearGradient(0, turfY, 0, turfY + turfH);
      if (i % 2 === 0) {
        g.addColorStop(0, "#065f46");
        g.addColorStop(1, "#047857");
      } else {
        g.addColorStop(0, "#064e3b");
        g.addColorStop(1, "#065f46");
      }
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.moveTo(sxTop, turfY);
      ctx.lineTo(sxNextTop, turfY);
      ctx.lineTo(sxNextBot, turfY + turfH);
      ctx.lineTo(sxBot, turfY + turfH);
      ctx.closePath();
      ctx.fill();
    }
    // Crisp stadium pitch line & center circle
    ctx.strokeStyle = "rgba(255, 255, 255, 0.28)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, turfY + 3);
    ctx.lineTo(w, turfY + 3);
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(w / 2, turfY + turfH * 0.52, w * 0.15, turfH * 0.34, 0, 0, Math.PI * 2);
    ctx.stroke();

    // Brushed-chrome championship floor deck
    const deckY = h - deckH;
    const chrome = ctx.createLinearGradient(0, deckY, 0, h);
    chrome.addColorStop(0, "#94a3b8");
    chrome.addColorStop(0.18, "#e2e8f0");
    chrome.addColorStop(0.45, "#334155");
    chrome.addColorStop(1, "#0f172a");
    ctx.fillStyle = chrome;
    ctx.fillRect(0, deckY, w, deckH);
    ctx.fillStyle = "#38bdf8";
    ctx.fillRect(0, deckY, w, 2);
    return;
  }

  if (theme === "synthwave") {
    const hy = h * 0.58;
    const sky = ctx.createLinearGradient(0, 0, 0, hy);
    sky.addColorStop(0, "#0d0422");
    sky.addColorStop(0.42, "#2e095c");
    sky.addColorStop(0.76, "#9d174d");
    sky.addColorStop(1, "#fb7185");
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w, hy);

    // Distant stars in upper violet sky
    for (let i = 0; i < 60; i += 1) {
      const sx = hashRand(i * 11) * w;
      const sy = hashRand(i * 11 + 3) * (hy * 0.52);
      ctx.fillStyle = `rgba(255,255,255,${(0.25 + hashRand(i) * 0.55).toFixed(2)})`;
      ctx.fillRect(sx, sy, 1.8, 1.8);
    }

    // Coastal citypop skyline silhouette with warm glowing windows
    let bx = 0;
    let bIdx = 0;
    while (bx < w) {
      const bw = 26 + Math.floor(hashRand(bIdx * 7) * 44);
      const distCenter = Math.abs(bx + bw / 2 - w / 2) / (w / 2);
      const bh = (24 + hashRand(bIdx * 7 + 1) * 86) * (0.45 + distCenter * 0.85);
      const by = hy - bh;
      ctx.fillStyle = "#16072c";
      ctx.fillRect(bx, by, bw - 1, bh);

      for (let wy = by + 6; wy < hy - 6; wy += 8) {
        for (let wx = bx + 5; wx < bx + bw - 6; wx += 7) {
          if (hashRand(wx * 3 + wy * 5) > 0.48) {
            ctx.fillStyle = hashRand(wx + wy) > 0.35 ? "rgba(253, 224, 71, 0.7)" : "rgba(34, 211, 238, 0.65)";
            ctx.fillRect(wx, wy, 3.5, 4);
          }
        }
      }
      bx += bw;
      bIdx += 1;
    }

    // Dark reflective synth floor base
    const floor = ctx.createLinearGradient(0, hy, 0, h);
    floor.addColorStop(0, "#24063d");
    floor.addColorStop(0.35, "#120324");
    floor.addColorStop(1, "#070112");
    ctx.fillStyle = floor;
    ctx.fillRect(0, hy, w, h - hy);
    return;
  }

  if (theme === "castle") {
    // Textured limestone ashlar masonry with beveled mortar seams & subtle moss
    ctx.fillStyle = "#131019";
    ctx.fillRect(0, 0, w, h);
    const bh = 38;
    const bw = 76;
    for (let row = 0; row <= Math.ceil(h / bh); row += 1) {
      const y = row * bh;
      const offset = row % 2 === 0 ? 0 : bw / 2;
      for (let x = -bw; x < w + bw; x += bw) {
        const bx = x + offset;
        const shade = 26 + Math.floor(hashRand(row * 31 + x) * 14);
        ctx.fillStyle = `rgb(${shade + 4}, ${shade}, ${shade + 10})`;
        ctx.fillRect(bx + 2, y + 2, bw - 4, bh - 4);
        // Beveled top/left highlight & bottom/right shadow
        ctx.fillStyle = "rgba(255, 244, 214, 0.06)";
        ctx.fillRect(bx + 2, y + 2, bw - 4, 2);
        ctx.fillRect(bx + 2, y + 2, 2, bh - 4);
        ctx.fillStyle = "rgba(0, 0, 0, 0.35)";
        ctx.fillRect(bx + 2, y + bh - 4, bw - 4, 2);

        // Subtle moss near lower stone courses
        if (y > h * 0.65 && hashRand(bx * 13 + y) > 0.52) {
          ctx.fillStyle = "rgba(34, 84, 48, 0.24)";
          ctx.fillRect(bx + 4, y + bh - 12, bw * 0.55, 8);
        }
      }
    }

    // Tall Gothic Lancet Windows (left-center & right-center)
    for (const wxFrac of [0.24, 0.76]) {
      const wx = w * wxFrac;
      const wy = h * 0.14;
      const ww = Math.min(86, w * 0.09);
      const wh = h * 0.44;
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(wx - ww / 2, wy + wh);
      ctx.lineTo(wx - ww / 2, wy + ww * 0.6);
      ctx.quadraticCurveTo(wx - ww / 2, wy, wx, wy - 12);
      ctx.quadraticCurveTo(wx + ww / 2, wy, wx + ww / 2, wy + ww * 0.6);
      ctx.lineTo(wx + ww / 2, wy + wh);
      ctx.closePath();

      const nightGrad = ctx.createLinearGradient(0, wy, 0, wy + wh);
      nightGrad.addColorStop(0, "#0b1936");
      nightGrad.addColorStop(1, "#1e3a5f");
      ctx.fillStyle = nightGrad;
      ctx.fill();
      ctx.lineWidth = 6;
      ctx.strokeStyle = "#3f374a";
      ctx.stroke();

      // Mullion tracery bars
      ctx.strokeStyle = "#181320";
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(wx, wy - 8);
      ctx.lineTo(wx, wy + wh);
      ctx.moveTo(wx - ww / 2, wy + wh * 0.48);
      ctx.lineTo(wx + ww / 2, wy + wh * 0.48);
      ctx.stroke();
      ctx.restore();
    }

    // Flagstone Keep Floor
    const fy = h * 0.86;
    const floorGrad = ctx.createLinearGradient(0, fy, 0, h);
    floorGrad.addColorStop(0, "#292233");
    floorGrad.addColorStop(1, "#110e17");
    ctx.fillStyle = floorGrad;
    ctx.fillRect(0, fy, w, h - fy);
    ctx.fillStyle = "rgba(251, 191, 36, 0.25)";
    ctx.fillRect(0, fy, w, 2);
    return;
  }

  if (theme === "arcade") {
    ctx.fillStyle = "#040613";
    ctx.fillRect(0, 0, w, h);

    // Soft colored nebula clouds
    const neb1 = ctx.createRadialGradient(w * 0.28, h * 0.35, 10, w * 0.28, h * 0.35, w * 0.42);
    neb1.addColorStop(0, "rgba(255, 42, 133, 0.16)");
    neb1.addColorStop(1, "rgba(4, 6, 19, 0)");
    ctx.fillStyle = neb1;
    ctx.fillRect(0, 0, w, h);

    const neb2 = ctx.createRadialGradient(w * 0.74, h * 0.62, 10, w * 0.74, h * 0.62, w * 0.45);
    neb2.addColorStop(0, "rgba(0, 240, 255, 0.15)");
    neb2.addColorStop(1, "rgba(4, 6, 19, 0)");
    ctx.fillStyle = neb2;
    ctx.fillRect(0, 0, w, h);

    // Glossy dark-charcoal cabinet bezel frame
    const bPad = Math.max(14, Math.min(w, h) * 0.025);
    ctx.strokeStyle = "#182036";
    ctx.lineWidth = bPad * 2;
    ctx.strokeRect(0, 0, w, h);

    // Warm diagonal glass reflection
    ctx.fillStyle = "rgba(255, 255, 255, 0.024)";
    ctx.beginPath();
    ctx.moveTo(bPad, bPad);
    ctx.lineTo(w * 0.46, bPad);
    ctx.lineTo(bPad, h * 0.58);
    ctx.closePath();
    ctx.fill();

    // Brushed aluminum corner bolts
    const boltOff = bPad * 0.85;
    for (const [bx, by] of [
      [boltOff, boltOff + 48],
      [w - boltOff, boltOff + 48],
      [boltOff, h - boltOff],
      [w - boltOff, h - boltOff]
    ]) {
      const bg = ctx.createRadialGradient(bx - 2, by - 2, 1, bx, by, 7);
      bg.addColorStop(0, "#f1f5f9");
      bg.addColorStop(1, "#475569");
      ctx.fillStyle = bg;
      ctx.beginPath();
      ctx.arc(bx, by, 6.5, 0, Math.PI * 2);
      ctx.fill();
    }
    return;
  }

  if (theme === "safari") {
    const sky = ctx.createLinearGradient(0, 0, 0, h * 0.55);
    sky.addColorStop(0, "#064e3b");
    sky.addColorStop(0.45, "#0d9488");
    sky.addColorStop(1, "#a7f3d0");
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w, h * 0.55);

    // Distant misty canopy ridge
    ctx.fillStyle = "#115e59";
    ctx.beginPath();
    ctx.moveTo(0, h * 0.48);
    for (let x = 0; x <= w; x += 45) {
      ctx.quadraticCurveTo(x + 22, h * 0.36 + Math.sin(x * 0.02) * 18, x + 45, h * 0.46);
    }
    ctx.lineTo(w, h);
    ctx.lineTo(0, h);
    ctx.closePath();
    ctx.fill();

    // Layered mossy cliff face on right
    const cliffX = w * 0.66;
    const cliffGrad = ctx.createLinearGradient(cliffX, h * 0.18, w, h * 0.85);
    cliffGrad.addColorStop(0, "#3f3f46");
    cliffGrad.addColorStop(0.5, "#27272a");
    cliffGrad.addColorStop(1, "#14532d");
    ctx.fillStyle = cliffGrad;
    ctx.beginPath();
    ctx.moveTo(cliffX - 50, h * 0.85);
    ctx.lineTo(cliffX - 10, h * 0.22);
    ctx.lineTo(w * 0.9, h * 0.18);
    ctx.lineTo(w, h * 0.3);
    ctx.lineTo(w, h * 0.85);
    ctx.closePath();
    ctx.fill();

    // Moss ledges
    ctx.fillStyle = "#3f6212";
    ctx.fillRect(cliffX - 12, h * 0.21, w * 0.28, 10);
    ctx.fillRect(cliffX - 26, h * 0.48, 38, 9);

    // Emerald plunge pool & lush jungle floor
    const poolY = h * 0.74;
    const poolGrad = ctx.createLinearGradient(0, poolY, 0, h);
    poolGrad.addColorStop(0, "#0f766e");
    poolGrad.addColorStop(0.45, "#064e3b");
    poolGrad.addColorStop(1, "#052e16");
    ctx.fillStyle = poolGrad;
    ctx.fillRect(0, poolY, w, h - poolY);
    return;
  }

  if (theme === "space") {
    // Deep cosmos backdrop
    const cosmos = ctx.createRadialGradient(w * 0.5, h * 0.65, 20, w * 0.5, h * 0.5, Math.max(w, h) * 0.8);
    cosmos.addColorStop(0, "#0c1e42");
    cosmos.addColorStop(0.55, "#040b1c");
    cosmos.addColorStop(1, "#01040a");
    ctx.fillStyle = cosmos;
    ctx.fillRect(0, 0, w, h);

    // Sweeping curved planetary horizon limb with atmospheric sapphire rim glow
    const planetR = Math.max(w, h) * 1.15;
    const planetCX = w * 0.5;
    const planetCY = h * 0.78 + planetR;

    const atmo = ctx.createRadialGradient(planetCX, planetCY, planetR - 8, planetCX, planetCY, planetR + 54);
    atmo.addColorStop(0, "#38bdf8");
    atmo.addColorStop(0.35, "rgba(56, 189, 248, 0.35)");
    atmo.addColorStop(1, "rgba(56, 189, 248, 0)");
    ctx.fillStyle = atmo;
    ctx.beginPath();
    ctx.arc(planetCX, planetCY, planetR + 54, Math.PI * 1.15, Math.PI * 1.85);
    ctx.fill();

    ctx.fillStyle = "#030917";
    ctx.beginPath();
    ctx.arc(planetCX, planetCY, planetR, 0, Math.PI * 2);
    ctx.fill();

    // Subtle holographic tactical grid lines
    ctx.strokeStyle = "rgba(56, 189, 248, 0.09)";
    ctx.lineWidth = 1;
    for (let gx = w * 0.1; gx < w * 0.9; gx += 64) {
      ctx.beginPath();
      ctx.moveTo(gx, h * 0.12);
      ctx.lineTo(gx, h * 0.86);
      ctx.stroke();
    }
    for (let gy = h * 0.16; gy < h * 0.86; gy += 64) {
      ctx.beginPath();
      ctx.moveTo(w * 0.08, gy);
      ctx.lineTo(w * 0.92, gy);
      ctx.stroke();
    }

    // Beveled titanium bridge bulkheads (left/right angled struts & bottom deck)
    const bulkGrad = ctx.createLinearGradient(0, h - 32, 0, h);
    bulkGrad.addColorStop(0, "#475569");
    bulkGrad.addColorStop(0.25, "#1e293b");
    bulkGrad.addColorStop(1, "#090f1d");
    ctx.fillStyle = bulkGrad;
    ctx.fillRect(0, h - 28, w, 28);
    return;
  }

  if (theme === "gameshow") {
    // Plush pleated crimson & royal-blue velvet stage curtains
    const floorY = h * 0.78;
    const pleatW = 36;
    for (let x = 0; x < w; x += pleatW) {
      const isEdge = x < w * 0.16 || x > w - w * 0.16 - pleatW;
      const g = ctx.createLinearGradient(x, 0, x + pleatW, 0);
      if (isEdge) {
        g.addColorStop(0, "#450a0a");
        g.addColorStop(0.45, "#b91c1c");
        g.addColorStop(0.75, "#7f1d1d");
        g.addColorStop(1, "#2a0408");
      } else {
        g.addColorStop(0, "#0f172a");
        g.addColorStop(0.5, "#1e3a8a");
        g.addColorStop(1, "#0b1120");
      }
      ctx.fillStyle = g;
      ctx.fillRect(x, 0, pleatW + 1, floorY);
    }

    // Glossy dark-obsidian stage floor with vertical specular reflections
    const floorGrad = ctx.createLinearGradient(0, floorY, 0, h);
    floorGrad.addColorStop(0, "#1c0912");
    floorGrad.addColorStop(0.3, "#120610");
    floorGrad.addColorStop(1, "#060208");
    ctx.fillStyle = floorGrad;
    ctx.fillRect(0, floorY, w, h - floorY);

    ctx.fillStyle = "rgba(251, 191, 36, 0.45)";
    ctx.fillRect(0, floorY, w, 2.5);
    return;
  }

  // classroom: Artisan Slate & Oak Studio
  const frameT = Math.max(14, Math.min(w, h) * 0.022);
  const slateGrad = ctx.createRadialGradient(w * 0.45, h * 0.42, 30, w * 0.5, h * 0.5, Math.max(w, h) * 0.72);
  slateGrad.addColorStop(0, "#244333");
  slateGrad.addColorStop(0.65, "#1a3326");
  slateGrad.addColorStop(1, "#12241b");
  ctx.fillStyle = slateGrad;
  ctx.fillRect(0, 0, w, h);

  // Soft chalk eraser smudge clouds
  for (let i = 0; i < 9; i += 1) {
    const sx = w * (0.15 + hashRand(i * 17) * 0.7);
    const sy = h * (0.18 + hashRand(i * 17 + 2) * 0.6);
    const sr = 60 + hashRand(i * 17 + 4) * 110;
    const sm = ctx.createRadialGradient(sx, sy, 4, sx, sy, sr);
    sm.addColorStop(0, "rgba(255, 255, 255, 0.045)");
    sm.addColorStop(1, "rgba(255, 255, 255, 0)");
    ctx.fillStyle = sm;
    ctx.fillRect(sx - sr, sy - sr, sr * 2, sr * 2);
  }

  // Faint ruled classroom handwriting guide lines
  ctx.strokeStyle = "rgba(255, 255, 255, 0.055)";
  ctx.lineWidth = 1;
  for (let ly = h * 0.2; ly < h * 0.85; ly += 48) {
    ctx.beginPath();
    ctx.moveTo(frameT + 20, ly);
    ctx.lineTo(w - frameT - 20, ly);
    ctx.stroke();
  }

  // Warm honey-oak wood frame around perimeter
  const oakH = ctx.createLinearGradient(0, h - frameT * 1.3, 0, h);
  oakH.addColorStop(0, "#d97706");
  oakH.addColorStop(0.35, "#b45309");
  oakH.addColorStop(1, "#78350f");
  ctx.fillStyle = oakH;
  ctx.fillRect(0, h - frameT * 1.3, w, frameT * 1.3);
  ctx.fillRect(0, 0, w, frameT * 0.6);
  ctx.fillRect(0, 0, frameT, h);
  ctx.fillRect(w - frameT, 0, frameT, h);

  // Wood-grain streaks + chalk sticks on tray
  ctx.fillStyle = "rgba(254, 243, 199, 0.88)";
  drawRoundedRectPath(ctx, w * 0.22, h - frameT * 1.3 - 5, 34, 5, 2);
  ctx.fill();
  ctx.fillStyle = "rgba(253, 224, 71, 0.88)";
  drawRoundedRectPath(ctx, w * 0.22 + 44, h - frameT * 1.3 - 5, 28, 5, 2);
  ctx.fill();

  // Beveled brass corner brackets
  const bLen = frameT * 2.2;
  ctx.fillStyle = "#f59e0b";
  for (const [cx, cy, dx, dy] of [
    [0, h - frameT * 1.3, 1, 1],
    [w - bLen, h - frameT * 1.3, -1, 1]
  ]) {
    const bx = dx > 0 ? 0 : w - bLen;
    ctx.fillRect(bx, cy, bLen, frameT * 1.3);
    ctx.fillStyle = "#fef08a";
    ctx.beginPath();
    ctx.arc(bx + bLen * 0.5, cy + frameT * 0.65, 2.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#f59e0b";
  }
}

export function mountLiveThemeBackdrop(canvas, getVisualState) {
  if (!canvas) {
    const noop = () => {};
    noop.destroy = noop;
    noop.triggerBurst = noop;
    return noop;
  }

  const ctx = canvas.getContext("2d");
  const bgBuffer = document.createElement("canvas");
  const bgCtx = bgBuffer.getContext("2d");
  let grainPattern = null;

  let rafId = 0;
  let running = true;
  let cssW = 0;
  let cssH = 0;
  let dpr = 1;
  let cachedKey = "";
  let lastTs = 0;

  // Ambient + Burst particle pools (zero per-frame allocations)
  const ambient = Array.from({ length: 48 }, (_, i) => ({
    x: hashRand(i * 13 + 1),
    y: hashRand(i * 13 + 2),
    r: 1.2 + hashRand(i * 13 + 3) * 2.6,
    vx: (hashRand(i * 13 + 4) - 0.5) * 0.025,
    vy: -0.015 - hashRand(i * 13 + 5) * 0.035,
    phase: hashRand(i * 13 + 6) * Math.PI * 2
  }));

  const bursts = [];

  function resolveState() {
    const raw = typeof getVisualState === "function" ? getVisualState() : getVisualState;
    if (raw && typeof raw === "object") {
      return {
        themeId: String(raw.themeId || "stadium"),
        sceneState: String(raw.sceneState || "lobby")
      };
    }
    return {
      themeId: String(raw || "stadium"),
      sceneState: "lobby"
    };
  }

  function triggerBurst(kind = "reveal") {
    if (!cssW || !cssH) return;
    const { themeId } = resolveState();
    const palettes = {
      stadium: ["#fde047", "#38bdf8", "#4ade80", "#ffffff"],
      synthwave: ["#f43f5e", "#22d3ee", "#fde047", "#e879f9"],
      castle: ["#fbbf24", "#f97316", "#fde047", "#ef4444"],
      arcade: ["#00f0ff", "#ff2a85", "#fde047", "#4ade80"],
      safari: ["#fde047", "#84cc16", "#34d399", "#fb923c"],
      space: ["#38bdf8", "#a78bfa", "#e0f2fe", "#fde047"],
      gameshow: ["#fde047", "#fbbf24", "#fb7185", "#38bdf8"],
      classroom: ["#fef08a", "#86efac", "#93c5fd", "#fdba74"]
    };
    const cols = palettes[themeId] || palettes.stadium;
    const count = kind === "podium" ? 64 : 38;
    for (let i = 0; i < count; i += 1) {
      const fromLeft = i % 2 === 0;
      const ox = kind === "podium" ? cssW * (0.2 + Math.random() * 0.6) : fromLeft ? cssW * 0.14 : cssW * 0.86;
      const oy = kind === "podium" ? cssH * 0.35 : cssH * 0.62;
      const ang = -Math.PI / 2 + (Math.random() - 0.5) * 1.5;
      const spd = 140 + Math.random() * 260;
      bursts.push({
        x: ox,
        y: oy,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 60,
        w: 5 + Math.random() * 6,
        h: 3 + Math.random() * 4,
        spin: Math.random() * Math.PI * 2,
        vSpin: (Math.random() - 0.5) * 9,
        life: 1,
        decay: 0.42 + Math.random() * 0.35,
        color: cols[i % cols.length]
      });
    }
    if (bursts.length > 140) {
      bursts.splice(0, bursts.length - 140);
    }
  }

  function ensureBuffers(themeId) {
    dpr = getClampedDpr();
    const w = Math.max(320, Math.floor(window.innerWidth));
    const h = Math.max(240, Math.floor(window.innerHeight));
    const key = `${w}x${h}@${dpr}:${themeId}`;
    if (key === cachedKey) return;

    cachedKey = key;
    cssW = w;
    cssH = h;
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    bgBuffer.width = Math.round(w * dpr);
    bgBuffer.height = Math.round(h * dpr);

    bgCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
    bgCtx.imageSmoothingEnabled = true;
    renderStaticThemeArchitecture(bgCtx, w, h, themeId);

    grainPattern = buildGrainPattern(ctx, themeId);
  }

  function onResize() {
    cachedKey = "";
  }

  function onVisibility() {
    if (!running) return;
    if (document.hidden) {
      if (rafId) {
        cancelAnimationFrame(rafId);
        rafId = 0;
      }
    } else if (!rafId) {
      lastTs = performance.now();
      rafId = requestAnimationFrame(drawFrame);
    }
  }

  window.addEventListener("resize", onResize);
  document.addEventListener("visibilitychange", onVisibility);

  function drawAnimatedLayers(t, dt, theme, sceneState) {
    const w = cssW;
    const h = cssH;
    const cadence = sceneState === "urgent" ? 1.85 : sceneState === "reveal" || sceneState === "podium" ? 1.35 : 1.0;
    const beamBoost = sceneState === "reveal" || sceneState === "podium" ? 1.45 : sceneState === "urgent" ? 1.2 : 1.0;

    // PLANE 2 (Animated Midground) + PLANE 3 (Additive Volumetric Lighting)
    if (theme === "stadium") {
      // Twinkling camera flashes in stadium crowd
      for (let i = 0; i < 14; i += 1) {
        const pulse = Math.sin(t * (3.5 + (i % 5)) + i * 2.1);
        if (pulse > 0.92) {
          const fx = hashRand(i * 19 + Math.floor(t * 2)) * w;
          const fy = h * (0.45 + hashRand(i * 23) * 0.14);
          ctx.fillStyle = "rgba(255, 255, 255, 0.85)";
          ctx.beginPath();
          ctx.arc(fx, fy, 2.5, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // Additive volumetric floodlight cones
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      for (const side of [0.11, 0.89]) {
        const lx = w * side;
        const ly = h * 0.08;
        const aimX = w * 0.5 + Math.sin(t * 0.55 * cadence * (side < 0.5 ? 1 : -1)) * (w * 0.14);
        const cone = ctx.createLinearGradient(lx, ly, aimX, h * 0.88);
        cone.addColorStop(0, `rgba(186, 230, 253, ${(0.22 * beamBoost).toFixed(3)})`);
        cone.addColorStop(0.6, `rgba(56, 189, 248, ${(0.07 * beamBoost).toFixed(3)})`);
        cone.addColorStop(1, "rgba(56, 189, 248, 0)");
        ctx.fillStyle = cone;
        ctx.beginPath();
        ctx.moveTo(lx - 22, ly);
        ctx.lineTo(lx + 22, ly);
        ctx.lineTo(aimX + w * 0.2, h * 0.92);
        ctx.lineTo(aimX - w * 0.2, h * 0.92);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();
    } else if (theme === "synthwave") {
      const hy = h * 0.58;
      // Segmented retro sun with animated heat-wave scanline cutouts
      const sunR = Math.min(w, h) * 0.21;
      const sunY = hy - sunR * 0.12;
      ctx.save();
      const sunGrad = ctx.createLinearGradient(0, sunY - sunR, 0, sunY + sunR * 0.2);
      sunGrad.addColorStop(0, "#fef08a");
      sunGrad.addColorStop(0.5, "#f97316");
      sunGrad.addColorStop(1, "#e11d48");
      ctx.fillStyle = sunGrad;
      ctx.beginPath();
      ctx.arc(w / 2, sunY, sunR, Math.PI, 0.08 * Math.PI);
      ctx.fill();

      // Animated scanline cutouts
      ctx.fillStyle = "#2e095c";
      const phaseShift = (t * 8 * cadence) % 12;
      for (let sy = sunY - sunR * 0.35 + phaseShift; sy < sunY + 4; sy += 12) {
        const bandH = Math.max(1.5, ((sy - (sunY - sunR * 0.4)) / sunR) * 5.5);
        ctx.fillRect(w / 2 - sunR - 2, sy, sunR * 2 + 4, bandH);
      }
      ctx.restore();

      // Perspective neon grid
      ctx.save();
      ctx.strokeStyle = "rgba(244, 63, 94, 0.45)";
      ctx.lineWidth = 1.3;
      for (let i = -10; i <= 10; i += 1) {
        ctx.beginPath();
        ctx.moveTo(w / 2 + i * (w * 0.03), hy);
        ctx.lineTo(w / 2 + i * (w * 0.14), h);
        ctx.stroke();
      }
      const gridFlow = (t * 0.45 * cadence) % 1;
      for (let k = 0; k < 9; k += 1) {
        const p = (k + gridFlow) / 9;
        const gy = hy + Math.pow(p, 2.1) * (h - hy);
        ctx.strokeStyle = `rgba(34, 211, 238, ${(0.15 + p * 0.45).toFixed(2)})`;
        ctx.beginPath();
        ctx.moveTo(0, gy);
        ctx.lineTo(w, gy);
        ctx.stroke();
      }

      // Additive horizon bloom
      ctx.globalCompositeOperation = "lighter";
      const bloom = ctx.createLinearGradient(0, hy - 28, 0, hy + 32);
      bloom.addColorStop(0, "rgba(244, 63, 94, 0)");
      bloom.addColorStop(0.5, `rgba(244, 63, 94, ${(0.36 * beamBoost).toFixed(2)})`);
      bloom.addColorStop(1, "rgba(34, 211, 238, 0)");
      ctx.fillStyle = bloom;
      ctx.fillRect(0, hy - 28, w, 60);
      ctx.restore();

      // Gently swaying foreground palm silhouettes
      for (const side of [0.06, 0.94]) {
        const px = w * side;
        const dir = side < 0.5 ? 1 : -1;
        const sway = Math.sin(t * 1.3 + side * 5) * 8;
        const topX = px + dir * 36 + sway;
        const topY = h * 0.34;
        ctx.strokeStyle = "#070112";
        ctx.lineWidth = 12;
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.moveTo(px, h);
        ctx.quadraticCurveTo(px + dir * 14, h * 0.64, topX, topY);
        ctx.stroke();

        ctx.lineWidth = 4;
        for (let f = -3; f <= 3; f += 1) {
          const ang = f * 0.44 + (dir < 0 ? Math.PI * 0.15 : -Math.PI * 0.15);
          ctx.beginPath();
          ctx.moveTo(topX, topY);
          ctx.quadraticCurveTo(
            topX + Math.cos(ang) * 36,
            topY + Math.sin(ang) * 18 - 10,
            topX + Math.cos(ang) * 68 + sway * 0.6,
            topY + Math.sin(ang) * 38 + 16
          );
          ctx.stroke();
        }
      }
    } else if (theme === "castle") {
      // Gently swaying heraldic banners
      for (const bxFrac of [0.1, 0.9]) {
        const bx = w * bxFrac;
        const by = h * 0.12;
        const bw = 44;
        const bh = h * 0.32;
        const sway = Math.sin(t * 1.6 + bxFrac * 10) * 5;

        const bGrad = ctx.createLinearGradient(bx - bw / 2, by, bx + bw / 2, by + bh);
        bGrad.addColorStop(0, "#991b1b");
        bGrad.addColorStop(1, "#450a0a");
        ctx.fillStyle = bGrad;
        ctx.strokeStyle = "#d97706";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(bx - bw / 2, by);
        ctx.lineTo(bx + bw / 2, by);
        ctx.lineTo(bx + bw / 2 + sway, by + bh - 16);
        ctx.lineTo(bx + sway, by + bh);
        ctx.lineTo(bx - bw / 2 + sway, by + bh - 16);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }

      // Wrought-iron sconces + multi-layered flickering torch flames
      ctx.save();
      for (const txFrac of [0.38, 0.62]) {
        const tx = w * txFrac;
        const ty = h * 0.42;
        const flick = Math.sin(t * 11 * cadence + txFrac * 20) * 3.5;

        ctx.fillStyle = "#1f2937";
        ctx.fillRect(tx - 3, ty + 4, 6, 22);
        ctx.fillRect(tx - 9, ty + 2, 18, 5);

        ctx.globalCompositeOperation = "lighter";
        const halo = ctx.createRadialGradient(tx, ty - 6, 2, tx, ty - 6, 56 + flick * 2);
        halo.addColorStop(0, `rgba(251, 191, 36, ${(0.42 * beamBoost).toFixed(2)})`);
        halo.addColorStop(0.5, "rgba(234, 88, 12, 0.14)");
        halo.addColorStop(1, "rgba(234, 88, 12, 0)");
        ctx.fillStyle = halo;
        ctx.beginPath();
        ctx.arc(tx, ty - 6, 62, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = "#f97316";
        ctx.beginPath();
        ctx.ellipse(tx + flick * 0.3, ty - 8, 8, 14 + flick * 0.5, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#fef08a";
        ctx.beginPath();
        ctx.ellipse(tx, ty - 6, 4, 8, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalCompositeOperation = "source-over";
      }

      // Angled gothic lancet volumetric moonbeams
      ctx.globalCompositeOperation = "lighter";
      for (const wxFrac of [0.24, 0.76]) {
        const wx = w * wxFrac;
        const beam = ctx.createLinearGradient(wx, h * 0.16, wx + 95, h * 0.88);
        beam.addColorStop(0, `rgba(147, 197, 253, ${(0.15 * beamBoost).toFixed(2)})`);
        beam.addColorStop(1, "rgba(147, 197, 253, 0)");
        ctx.fillStyle = beam;
        ctx.beginPath();
        ctx.moveTo(wx - 28, h * 0.18);
        ctx.lineTo(wx + 28, h * 0.18);
        ctx.lineTo(wx + 135, h * 0.9);
        ctx.lineTo(wx + 35, h * 0.9);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();
    } else if (theme === "arcade") {
      // Multi-speed parallax starfield
      for (let i = 0; i < ambient.length; i += 1) {
        const st = ambient[i];
        const depth = (i % 3) + 1;
        const sy = ((st.y + t * 0.03 * depth * cadence) % 1) * h;
        const sx = st.x * w;
        ctx.fillStyle = depth === 3 ? "#00f0ff" : depth === 2 ? "#ff2a85" : "#fef08a";
        ctx.globalAlpha = 0.45 + 0.45 * Math.sin(t * 3 + st.phase);
        ctx.fillRect(sx, sy, depth * 1.1, depth * 1.1);
      }
      ctx.globalAlpha = 1;

      // Glowing neon cabinet edge tubes that pulse during countdowns
      const bPad = Math.max(14, Math.min(w, h) * 0.025);
      const pulse = 0.55 + 0.35 * Math.sin(t * (sceneState === "urgent" ? 10 : 2.6));
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      ctx.strokeStyle = sceneState === "urgent" ? `rgba(255, 42, 133, ${pulse})` : `rgba(0, 240, 255, ${pulse * 0.7})`;
      ctx.lineWidth = 3;
      drawRoundedRectPath(ctx, bPad, bPad + 44, w - bPad * 2, h - bPad * 2 - 44, 14);
      ctx.stroke();
      ctx.restore();
    } else if (theme === "safari") {
      // Animated cascading waterfall sheets + rising plunge-pool mist
      const wfX = w * 0.77;
      const wfTop = h * 0.22;
      const wfBot = h * 0.75;
      const wfW = Math.max(36, w * 0.055);

      const waterGrad = ctx.createLinearGradient(wfX, wfTop, wfX, wfBot);
      waterGrad.addColorStop(0, "rgba(186, 230, 253, 0.85)");
      waterGrad.addColorStop(0.5, "rgba(56, 189, 248, 0.72)");
      waterGrad.addColorStop(1, "rgba(224, 242, 254, 0.9)");
      ctx.fillStyle = waterGrad;
      ctx.fillRect(wfX - wfW / 2, wfTop, wfW, wfBot - wfTop);

      // Cascading foam streaks
      ctx.fillStyle = "rgba(255, 255, 255, 0.55)";
      for (let s = 0; s < 14; s += 1) {
        const sx = wfX - wfW * 0.42 + (s % 5) * (wfW * 0.2);
        const prog = ((t * 0.85 * cadence + s * 0.19) % 1);
        const sy = wfTop + prog * (wfBot - wfTop);
        ctx.fillRect(sx, sy, 2.5, 18);
      }

      // Rising mist clouds at plunge pool
      for (let m = 0; m < 6; m += 1) {
        const mp = (t * 0.35 + m * 0.17) % 1;
        const mx = wfX + Math.sin(t + m * 2) * 28;
        const my = wfBot - mp * 34;
        const mr = 18 + mp * 26;
        ctx.fillStyle = `rgba(240, 253, 250, ${((1 - mp) * 0.28).toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(mx, my, mr, 0, Math.PI * 2);
        ctx.fill();
      }

      // Diagonal golden sunbeams piercing the canopy
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      for (const bx of [w * 0.18, w * 0.44]) {
        const sun = ctx.createLinearGradient(bx, 0, bx + 180, h * 0.85);
        sun.addColorStop(0, `rgba(254, 240, 138, ${(0.2 * beamBoost).toFixed(3)})`);
        sun.addColorStop(1, "rgba(254, 240, 138, 0)");
        ctx.fillStyle = sun;
        ctx.beginPath();
        ctx.moveTo(bx - 36, 0);
        ctx.lineTo(bx + 44, 0);
        ctx.lineTo(bx + 240, h * 0.9);
        ctx.lineTo(bx + 110, h * 0.9);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();

      // Swaying foreground tropical ferns
      ctx.fillStyle = "#052e16";
      for (let i = 0; i < 9; i += 1) {
        const fx = (i / 8) * w;
        const sway = Math.sin(t * 1.8 + i) * 10;
        ctx.beginPath();
        ctx.moveTo(fx - 26, h);
        ctx.quadraticCurveTo(fx + sway, h - 58, fx + 26, h);
        ctx.fill();
      }
    } else if (theme === "space") {
      // Twinkling multi-depth stars
      for (let i = 0; i < ambient.length; i += 1) {
        const st = ambient[i];
        const tw = 0.35 + 0.65 * Math.abs(Math.sin(t * 2.2 + st.phase));
        ctx.fillStyle = `rgba(224, 242, 254, ${tw.toFixed(2)})`;
        ctx.beginPath();
        ctx.arc(st.x * w, st.y * h * 0.78, st.r * 0.65, 0, Math.PI * 2);
        ctx.fill();
      }

      // Animated telemetry light strips on titanium bulkhead
      const cols = ["#38bdf8", "#818cf8", "#22d3ee", "#facc15"];
      for (let x = 28; x < w - 28; x += 34) {
        const idx = Math.floor(x / 34 + t * 4 * cadence) % cols.length;
        ctx.fillStyle = cols[idx];
        ctx.globalAlpha = idx === 0 ? 0.9 : 0.25;
        ctx.fillRect(x, h - 16, 16, 4);
      }
      ctx.globalAlpha = 1;
    } else if (theme === "gameshow") {
      const floorY = h * 0.78;
      // Sweeping motorized studio spotlights crossing the stage
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      for (const dir of [-1, 1]) {
        const sx = dir < 0 ? w * 0.2 : w * 0.8;
        const tx = w * 0.5 + Math.sin(t * 1.15 * cadence * dir) * (w * 0.28);
        const sp = ctx.createLinearGradient(sx, 0, tx, floorY + 40);
        sp.addColorStop(0, `rgba(254, 240, 138, ${(0.24 * beamBoost).toFixed(3)})`);
        sp.addColorStop(0.7, `rgba(251, 191, 36, ${(0.09 * beamBoost).toFixed(3)})`);
        sp.addColorStop(1, "rgba(251, 191, 36, 0)");
        ctx.fillStyle = sp;
        ctx.beginPath();
        ctx.moveTo(sx - 16, 0);
        ctx.lineTo(sx + 16, 0);
        ctx.lineTo(tx + 95, floorY + 30);
        ctx.lineTo(tx - 95, floorY + 30);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();

      // Golden marquee bulb-chaser border lights
      const step = Math.floor(t * 6 * cadence);
      for (let x = 18; x < w - 12; x += 26) {
        const lit = (Math.floor(x / 26) + step) % 3 === 0;
        ctx.fillStyle = lit ? "#fef08a" : "#78350f";
        ctx.beginPath();
        ctx.arc(x, 58, lit ? 4.2 : 3.2, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (theme === "classroom") {
      // Soft diagonal daylight window shafts
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      const shaft = ctx.createLinearGradient(0, 0, w * 0.65, h * 0.85);
      shaft.addColorStop(0, `rgba(254, 249, 195, ${(0.11 * beamBoost).toFixed(3)})`);
      shaft.addColorStop(1, "rgba(254, 249, 195, 0)");
      ctx.fillStyle = shaft;
      ctx.beginPath();
      ctx.moveTo(0, h * 0.05);
      ctx.lineTo(w * 0.28, 0);
      ctx.lineTo(w * 0.74, h);
      ctx.lineTo(w * 0.34, h);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    // PLANE 4: Ambient Floating Motes / Embers / Pollen + Burst Particles
    if (theme !== "arcade" && theme !== "space") {
      for (let i = 0; i < 28; i += 1) {
        const p = ambient[i];
        p.x = (p.x + p.vx * dt * cadence + 1) % 1;
        p.y = (p.y + p.vy * dt * cadence + 1) % 1;
        const px = p.x * w + Math.sin(t * 1.4 + p.phase) * 8;
        const py = p.y * h;
        ctx.fillStyle =
          theme === "castle"
            ? "rgba(251, 146, 60, 0.65)"
            : theme === "safari"
              ? "rgba(254, 240, 138, 0.45)"
              : "rgba(255, 255, 255, 0.25)";
        ctx.beginPath();
        ctx.arc(px, py, p.r, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Active celebration / reveal burst particles
    for (let i = bursts.length - 1; i >= 0; i -= 1) {
      const b = bursts[i];
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      b.vy += 320 * dt; // gravity
      b.vx *= 0.985;
      b.spin += b.vSpin * dt;
      b.life -= b.decay * dt;
      if (b.life <= 0 || b.y > h + 30) {
        bursts.splice(i, 1);
        continue;
      }
      ctx.save();
      ctx.globalAlpha = Math.max(0, Math.min(1, b.life));
      ctx.translate(b.x, b.y);
      ctx.rotate(b.spin * 0.35);
      ctx.fillStyle = b.color;
      const tumbleW = Math.max(1.5, Math.abs(Math.cos(b.spin)) * b.w);
      ctx.fillRect(-tumbleW / 2, -b.h / 2, tumbleW, b.h);
      ctx.restore();
    }

    // Game-State Reactive Vignette & Urgent Perimeter Pulse
    if (sceneState === "question" || sceneState === "urgent") {
      const vig = ctx.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.28, w / 2, h / 2, Math.max(w, h) * 0.75);
      vig.addColorStop(0, "rgba(0, 0, 0, 0)");
      vig.addColorStop(1, "rgba(2, 6, 23, 0.42)");
      ctx.fillStyle = vig;
      ctx.fillRect(0, 0, w, h);
    }

    if (sceneState === "urgent") {
      const pulseA = 0.16 + 0.16 * Math.sin(t * 9);
      ctx.save();
      ctx.strokeStyle = `rgba(239, 68, 68, ${pulseA.toFixed(3)})`;
      ctx.lineWidth = 18;
      ctx.strokeRect(0, 0, w, h);
      ctx.restore();
    }

    if (grainPattern) {
      ctx.save();
      ctx.fillStyle = grainPattern;
      ctx.fillRect(0, 0, w, h);
      ctx.restore();
    }
  }

  function drawFrame(ts) {
    if (!running) return;
    if (document.hidden) {
      rafId = 0;
      return;
    }
    const dt = lastTs ? Math.min(0.05, (ts - lastTs) * 0.001) : 0.016;
    lastTs = ts;
    const t = ts * 0.001;

    const { themeId, sceneState } = resolveState();
    if (document.body) {
      if (document.body.getAttribute("data-live-theme") !== themeId) {
        document.body.setAttribute("data-live-theme", themeId);
      }
      if (document.body.getAttribute("data-live-scene") !== sceneState) {
        document.body.setAttribute("data-live-scene", sceneState);
      }
    }

    ensureBuffers(themeId);

    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.drawImage(bgBuffer, 0, 0);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    drawAnimatedLayers(t, dt, themeId, sceneState);

    rafId = requestAnimationFrame(drawFrame);
  }

  lastTs = performance.now();
  if (!document.hidden) {
    rafId = requestAnimationFrame(drawFrame);
  }

  const cleanup = () => {
    running = false;
    if (rafId) cancelAnimationFrame(rafId);
    window.removeEventListener("resize", onResize);
    document.removeEventListener("visibilitychange", onVisibility);
  };
  cleanup.destroy = cleanup;
  cleanup.triggerBurst = triggerBurst;
  return cleanup;
}

/* =========================================================================
   4. HIGH-CRAFT 2.5D COUNTDOWN GAUGE, ANIMATED BAR CHARTS, WORD CLOUD & PODIUM
   ========================================================================= */

export function renderCountdownBarCanvas(canvas, remainingSec, totalSec) {
  if (!canvas) return;
  const dpr = getClampedDpr();
  const cssW = Number(canvas.dataset.cssW) || 320;
  const cssH = Number(canvas.dataset.cssH) || 30;
  if (canvas.width !== Math.round(cssW * dpr) || canvas.height !== Math.round(cssH * dpr)) {
    canvas.width = Math.round(cssW * dpr);
    canvas.height = Math.round(cssH * dpr);
  }
  const ctx = canvas.getContext("2d");
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, cssW, cssH);

  const pct = totalSec > 0 ? Math.max(0, Math.min(1, remainingSec / totalSec)) : 0;
  const urgent = remainingSec <= 5 && remainingSec > 0;

  drawRoundedRectPath(ctx, 1, 1, cssW - 2, cssH - 2, 8);
  ctx.fillStyle = "#080e20";
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = urgent ? "#ef4444" : "rgba(148, 163, 184, 0.55)";
  ctx.stroke();

  const innerW = Math.max(0, (cssW - 8) * pct);
  if (innerW > 2) {
    const grad = ctx.createLinearGradient(0, 4, 0, cssH - 4);
    if (pct > 0.45) {
      grad.addColorStop(0, "#4ade80");
      grad.addColorStop(1, "#16a34a");
    } else if (pct > 0.2) {
      grad.addColorStop(0, "#fde047");
      grad.addColorStop(1, "#d97706");
    } else {
      grad.addColorStop(0, "#f87171");
      grad.addColorStop(1, "#dc2626");
    }
    drawRoundedRectPath(ctx, 4, 4, innerW, cssH - 8, 6);
    ctx.fillStyle = grad;
    ctx.fill();

    // Top specular highlight
    ctx.fillStyle = "rgba(255, 255, 255, 0.3)";
    ctx.fillRect(6, 5, Math.max(0, innerW - 4), 3);
  }

  ctx.fillStyle = "#ffffff";
  ctx.font = "900 13.5px Orbitron, monospace";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.shadowColor = "rgba(0,0,0,0.75)";
  ctx.shadowBlur = 4;
  ctx.fillText(`${Math.max(0, Math.ceil(remainingSec))}s`, cssW / 2, cssH / 2 + 0.5);
  ctx.shadowBlur = 0;
}

const _barChartAnimByCanvas = new WeakMap();

export function renderBarChartCanvas(
  canvas,
  {
    labels = [],
    counts = [],
    correctIndices = null,
    colors = null,
    itemType = "",
    summaryText = "",
    animate = true
  } = {}
) {
  if (!canvas) return;
  const prevRaf = _barChartAnimByCanvas.get(canvas);
  if (prevRaf) cancelAnimationFrame(prevRaf);

  const dpr = getClampedDpr();
  const n = Math.max(1, labels.length);
  const w = Math.max(540, n * 102);
  const h = 264;
  canvas.width = Math.round(w * dpr);
  canvas.height = Math.round(h * dpr);
  canvas.style.width = "100%";
  canvas.style.maxWidth = "780px";
  canvas.style.height = "auto";
  const ctx = canvas.getContext("2d");

  const useTokens = itemType === "quiz" || itemType === "poll" || itemType === "true_false";
  const startMs = performance.now();
  const durMs = animate ? 380 : 1;

  function drawAt(ease) {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);

    // 2.5D layered plaque background
    const bg = ctx.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0, "rgba(15, 23, 42, 0.94)");
    bg.addColorStop(1, "rgba(7, 11, 24, 0.97)");
    drawRoundedRectPath(ctx, 2, 2, w - 4, h - 4, 14);
    ctx.fillStyle = bg;
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = "rgba(148, 163, 184, 0.36)";
    ctx.stroke();

    // Specular 1px top highlight
    ctx.fillStyle = "rgba(255, 255, 255, 0.16)";
    ctx.fillRect(16, 3, w - 32, 1);

    if (summaryText) {
      ctx.fillStyle = "#fde047";
      ctx.font = "900 14.5px Orbitron, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(summaryText, w / 2, 26);
    }

    const maxCount = Math.max(1, ...counts.map((c) => Number(c) || 0));
    const topY = summaryText ? 54 : 38;
    const bottomY = h - 54;
    const maxBarH = bottomY - topY - 14;
    const slotW = (w - 48) / n;

    // Subtle horizontal baseline
    ctx.fillStyle = "rgba(148, 163, 184, 0.25)";
    ctx.fillRect(24, bottomY, w - 48, 2);

    for (let i = 0; i < n; i += 1) {
      const val = Number(counts[i]) || 0;
      const tokenStyle = useTokens ? LiveVisualTokens.getChoiceStyle(itemType, i) : null;
      const barW = Math.min(72, Math.max(26, Math.floor(slotW * 0.6)));
      const bx = Math.round(24 + i * slotW + (slotW - barW) / 2);
      const targetH = val === 0 ? 8 : Math.max(12, Math.round((val / maxCount) * maxBarH));
      const barH = Math.max(8, Math.round(targetH * ease));
      const by = bottomY - barH;

      const isCorrect = Array.isArray(correctIndices) ? correctIndices.includes(i) : null;
      const baseCol = tokenStyle
        ? tokenStyle.barColor
        : (Array.isArray(colors) && colors[i % colors.length]) || "#38bdf8";
      const topCol = tokenStyle ? tokenStyle.bgTop : "#7dd3fc";

      ctx.save();
      ctx.globalAlpha = isCorrect === false ? 0.34 : 1;

      const bGrad = ctx.createLinearGradient(bx, by, bx, bottomY);
      bGrad.addColorStop(0, topCol);
      bGrad.addColorStop(1, baseCol);
      drawRoundedRectPath(ctx, bx, by, barW, barH, 7);
      ctx.fillStyle = bGrad;
      ctx.fill();

      // Glossy top cap
      ctx.fillStyle = "rgba(255, 255, 255, 0.32)";
      drawRoundedRectPath(ctx, bx + 2, by + 2, barW - 4, Math.min(6, barH * 0.4), 4);
      ctx.fill();
      ctx.restore();

      if (isCorrect === true) {
        ctx.save();
        ctx.strokeStyle = "#fde047";
        ctx.lineWidth = 3;
        ctx.shadowColor = "rgba(250, 204, 21, 0.65)";
        ctx.shadowBlur = 10;
        drawRoundedRectPath(ctx, bx - 2, by - 2, barW + 4, barH + 4, 8);
        ctx.stroke();
        ctx.restore();
      }

      // Crisp numeric pill badge above bar
      const numStr = String(val);
      ctx.font = "900 13.5px Orbitron, sans-serif";
      const pillW = Math.max(28, Math.ceil(ctx.measureText(numStr).width) + 14);
      const pillX = bx + barW / 2 - pillW / 2;
      const pillY = by - 25;
      drawRoundedRectPath(ctx, pillX, pillY, pillW, 20, 10);
      ctx.fillStyle = isCorrect === true ? "#fde047" : "rgba(15, 23, 42, 0.92)";
      ctx.fill();
      ctx.strokeStyle = isCorrect === true ? "#ca8a04" : "rgba(148, 163, 184, 0.4)";
      ctx.lineWidth = 1.5;
      ctx.stroke();

      ctx.fillStyle = isCorrect === true ? "#090d16" : "#ffffff";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(numStr, bx + barW / 2, pillY + 10.5);

      // Token glyph + label under baseline
      if (tokenStyle) {
        LiveVisualTokens.drawGlyph(ctx, tokenStyle.glyph, tokenStyle.bgTop, {
          x: bx + barW / 2,
          y: bottomY + 15,
          size: 18
        });
        const shortLbl = String(labels[i] ?? "").slice(0, 13);
        ctx.fillStyle = "#e2e8f0";
        ctx.font = "800 12px Nunito, sans-serif";
        ctx.fillText(shortLbl, bx + barW / 2, bottomY + 36);
      } else {
        const shortLbl = String(labels[i] ?? "").slice(0, 14);
        ctx.fillStyle = "#e2e8f0";
        ctx.font = "800 12.5px Nunito, sans-serif";
        ctx.fillText(shortLbl, bx + barW / 2, bottomY + 20);
      }
    }
  }

  function stepFrame(now) {
    const t = Math.min(1, (now - startMs) / durMs);
    const ease = 1 - Math.pow(1 - t, 3);
    drawAt(ease);
    if (t < 1 && !document.hidden) {
      _barChartAnimByCanvas.set(canvas, requestAnimationFrame(stepFrame));
    } else {
      _barChartAnimByCanvas.delete(canvas);
    }
  }

  if (animate && !document.hidden) {
    _barChartAnimByCanvas.set(canvas, requestAnimationFrame(stepFrame));
  } else {
    drawAt(1);
  }
}

export function renderWordCloudCanvas(canvas, words = []) {
  if (!canvas) return;
  const dpr = getClampedDpr();
  const w = 780;
  const h = 360;
  canvas.width = Math.round(w * dpr);
  canvas.height = Math.round(h * dpr);
  canvas.style.width = "100%";
  canvas.style.maxWidth = "780px";
  canvas.style.height = "auto";

  const ctx = canvas.getContext("2d");
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

  const bg = ctx.createLinearGradient(0, 0, 0, h);
  bg.addColorStop(0, "rgba(15, 23, 42, 0.95)");
  bg.addColorStop(1, "rgba(7, 11, 26, 0.98)");
  drawRoundedRectPath(ctx, 2, 2, w - 4, h - 4, 14);
  ctx.fillStyle = bg;
  ctx.fill();
  ctx.strokeStyle = "rgba(56, 189, 248, 0.55)";
  ctx.lineWidth = 2.5;
  ctx.stroke();

  if (!words.length) {
    ctx.fillStyle = "#94a3b8";
    ctx.font = "800 18px Orbitron, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("WAITING FOR WORD SUBMISSIONS...", w / 2, h / 2);
    return;
  }

  const palette = ["#fde047", "#38bdf8", "#4ade80", "#f472b6", "#fb923c", "#c084fc", "#ffffff"];
  const maxFreq = Math.max(1, ...words.map((x) => Number(x.count) || 1));
  const placed = [];

  function overlaps(box) {
    if (box.x < 18 || box.y < 18 || box.x + box.w > w - 18 || box.y + box.h > h - 18) return true;
    return placed.some(
      (p) =>
        box.x < p.x + p.w + 8 &&
        box.x + box.w + 8 > p.x &&
        box.y < p.y + p.h + 6 &&
        box.y + box.h + 6 > p.y
    );
  }

  words.slice(0, 42).forEach((entry, idx) => {
    const ratio = (Number(entry.count) || 1) / maxFreq;
    const fontSize = Math.round(16 + ratio * 30);
    ctx.font = `900 ${fontSize}px Nunito, "Noto Sans TC", sans-serif`;
    const label = entry.count > 1 ? `${entry.text} (${entry.count})` : entry.text;
    const tw = Math.ceil(ctx.measureText(label).width);
    const th = Math.ceil(fontSize * 1.15);

    for (let step = 0; step < 340; step += 1) {
      const angle = step * 0.42 + idx * 1.1;
      const radius = step * 1.45;
      const cx = w / 2 + Math.cos(angle) * radius * 1.45;
      const cy = h / 2 + Math.sin(angle) * radius * 0.82;
      const candidate = { x: cx - tw / 2, y: cy - th / 2, w: tw, h: th };
      if (!overlaps(candidate)) {
        placed.push(candidate);
        ctx.fillStyle = palette[idx % palette.length];
        ctx.textAlign = "left";
        ctx.textBaseline = "top";
        ctx.fillText(label, candidate.x, candidate.y);
        break;
      }
    }
  });
}

export function renderPodiumCanvas(canvas, podiumList = []) {
  if (!canvas) return;
  const dpr = getClampedDpr();
  const w = 720;
  const h = 300;
  canvas.width = Math.round(w * dpr);
  canvas.height = Math.round(h * dpr);
  canvas.style.width = "100%";
  canvas.style.maxWidth = "720px";
  canvas.style.height = "auto";
  const ctx = canvas.getContext("2d");
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

  const bg = ctx.createLinearGradient(0, 0, 0, h);
  bg.addColorStop(0, "rgba(15, 23, 42, 0.92)");
  bg.addColorStop(1, "rgba(6, 10, 22, 0.98)");
  drawRoundedRectPath(ctx, 2, 2, w - 4, h - 4, 14);
  ctx.fillStyle = bg;
  ctx.fill();
  ctx.strokeStyle = "rgba(250, 204, 21, 0.65)";
  ctx.lineWidth = 2.5;
  ctx.stroke();

  // Ambient foil confetti
  const confettiCols = ["#fde047", "#38bdf8", "#f43f5e", "#4ade80", "#c084fc"];
  for (let i = 0; i < 42; i += 1) {
    ctx.fillStyle = confettiCols[i % confettiCols.length];
    ctx.fillRect((i * 53) % (w - 24) + 12, (i * 29) % 80 + 12, 6, 3.5);
  }

  const slots = [
    { rank: 2, player: podiumList[1] || null, x: 105, barH: 108, top: "#e2e8f0", mid: "#94a3b8", bot: "#475569" },
    { rank: 1, player: podiumList[0] || null, x: 280, barH: 154, top: "#fef08a", mid: "#eab308", bot: "#854d0e" },
    { rank: 3, player: podiumList[2] || null, x: 455, barH: 86, top: "#fdba74", mid: "#ea580c", bot: "#7c2d12" }
  ];

  const baseY = h - 18;
  for (const s of slots) {
    const bw = 160;
    const by = baseY - s.barH;
    const pGrad = ctx.createLinearGradient(s.x, by, s.x, baseY);
    pGrad.addColorStop(0, s.mid);
    pGrad.addColorStop(1, s.bot);

    drawRoundedRectPath(ctx, s.x, by, bw, s.barH, 8);
    ctx.fillStyle = pGrad;
    ctx.fill();
    ctx.fillStyle = s.top;
    drawRoundedRectPath(ctx, s.x + 2, by + 2, bw - 4, 7, 4);
    ctx.fill();
    ctx.strokeStyle = "#080d1a";
    ctx.lineWidth = 2.5;
    drawRoundedRectPath(ctx, s.x, by, bw, s.barH, 8);
    ctx.stroke();

    ctx.fillStyle = "#ffffff";
    ctx.font = "900 26px Orbitron, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(`#${s.rank}`, s.x + bw / 2, by + 38);

    if (s.player) {
      const name = String(s.player.display_name || "Player").slice(0, 15);
      ctx.fillStyle = "#ffffff";
      ctx.font = "900 15px Nunito, sans-serif";
      ctx.fillText(name, s.x + bw / 2, by - 26);

      ctx.fillStyle = "#fde047";
      ctx.font = "900 13px Orbitron, sans-serif";
      ctx.fillText(`${s.player.score || 0} pts`, s.x + bw / 2, by - 9);

      if (s.player.total_coins) {
        drawRoundedRectPath(ctx, s.x + 12, baseY - 31, bw - 24, 22, 6);
        ctx.fillStyle = "rgba(8, 13, 26, 0.88)";
        ctx.fill();
        ctx.fillStyle = "#86efac";
        ctx.font = "900 11.5px Orbitron, sans-serif";
        ctx.fillText(`+${s.player.total_coins}C / +${s.player.total_bonds}B`, s.x + bw / 2, baseY - 17);
      }
    } else {
      ctx.fillStyle = "#64748b";
      ctx.font = "800 13px Nunito, sans-serif";
      ctx.fillText("---", s.x + bw / 2, by - 14);
    }
  }
}

/* =========================================================================
   5. UNIFIED 2.5D SLIDER CANVAS & ASPECT-CONTAIN PIN IMAGE CANVAS
   ========================================================================= */

export function mountInteractiveSliderCanvas(
  container,
  {
    min = 0,
    max = 100,
    step = 1,
    unit = "",
    initialValue = null,
    disabled = false,
    revealTarget = null,
    revealMargin = 0,
    submittedValues = [],
    onChange = null
  } = {}
) {
  container.innerHTML = "";
  const dpr = getClampedDpr();
  const cvs = document.createElement("canvas");
  const w = 640;
  const h = 114;
  cvs.width = Math.round(w * dpr);
  cvs.height = Math.round(h * dpr);
  cvs.style.width = "100%";
  cvs.style.maxWidth = "640px";
  cvs.style.height = "auto";
  cvs.style.touchAction = "none";
  cvs.style.cursor = disabled ? "default" : "ew-resize";
  const ctx = cvs.getContext("2d");
  const st = LiveVisualTokens.SLIDER_THEME;

  let currentVal =
    initialValue !== null && Number.isFinite(Number(initialValue))
      ? Number(initialValue)
      : Math.round((min + max) / 2);

  function snap(val) {
    const clamped = Math.max(min, Math.min(max, val));
    const steps = Math.round((clamped - min) / step);
    const snapped = min + steps * step;
    return Number(Math.max(min, Math.min(max, snapped)).toFixed(4));
  }
  currentVal = snap(currentVal);

  const trackX = 44;
  const trackW = w - 88;
  const trackY = 60;

  function valToX(v) {
    const ratio = max > min ? (v - min) / (max - min) : 0;
    return trackX + Math.max(0, Math.min(1, ratio)) * trackW;
  }

  function paint() {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);

    drawRoundedRectPath(ctx, 2, 2, w - 4, h - 4, 12);
    ctx.fillStyle = "rgba(10, 16, 34, 0.94)";
    ctx.fill();
    ctx.strokeStyle = "rgba(148, 163, 184, 0.42)";
    ctx.lineWidth = 2;
    ctx.stroke();

    const unitSuffix = unit ? ` ${unit}` : "";
    ctx.fillStyle = "#fde047";
    ctx.font = "900 20px Orbitron, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(`${currentVal}${unitSuffix}`, w / 2, 28);

    // Track groove + step ticks
    drawRoundedRectPath(ctx, trackX, trackY - 8, trackW, 16, 8);
    ctx.fillStyle = st.trackBg;
    ctx.fill();
    ctx.strokeStyle = st.trackBorder;
    ctx.lineWidth = 2;
    ctx.stroke();

    for (let i = 0; i <= 10; i += 1) {
      const tx = trackX + (i / 10) * trackW;
      ctx.fillStyle = "rgba(148, 163, 184, 0.4)";
      ctx.fillRect(tx - 0.75, trackY + 12, 1.5, i % 5 === 0 ? 6 : 4);
    }

    if (revealTarget !== null && Number.isFinite(Number(revealTarget))) {
      const x1 = valToX(Number(revealTarget) - Number(revealMargin || 0));
      const x2 = valToX(Number(revealTarget) + Number(revealMargin || 0));
      const tx = valToX(Number(revealTarget));
      drawRoundedRectPath(ctx, Math.min(x1, x2), trackY - 14, Math.max(6, Math.abs(x2 - x1)), 28, 6);
      ctx.fillStyle = st.targetZone;
      ctx.fill();
      ctx.fillStyle = st.targetLine;
      ctx.fillRect(tx - 2, trackY - 18, 4, 36);
    }

    if (Array.isArray(submittedValues) && submittedValues.length > 0) {
      for (const sv of submittedValues) {
        const sx = valToX(sv.value);
        ctx.fillStyle = sv.is_correct ? LiveVisualTokens.PIN_STYLE.correct : LiveVisualTokens.PIN_STYLE.wrong;
        ctx.beginPath();
        ctx.arc(sx, trackY, 5.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = "#080d1a";
        ctx.lineWidth = 1.5;
        ctx.stroke();
      }
    } else {
      const hx = valToX(currentVal);
      const fillGrad = ctx.createLinearGradient(trackX, 0, hx, 0);
      fillGrad.addColorStop(0, st.fillStart);
      fillGrad.addColorStop(1, st.fillEnd);
      drawRoundedRectPath(ctx, trackX + 2, trackY - 6, Math.max(8, hx - trackX), 12, 6);
      ctx.fillStyle = fillGrad;
      ctx.fill();

      // Tactile 2.5D beveled slider handle
      const kGrad = ctx.createLinearGradient(0, trackY - 19, 0, trackY + 19);
      kGrad.addColorStop(0, st.knobTop);
      kGrad.addColorStop(0.75, st.knobMid);
      kGrad.addColorStop(1, st.knobLip);
      drawRoundedRectPath(ctx, hx - 13, trackY - 19, 26, 38, 7);
      ctx.fillStyle = kGrad;
      ctx.fill();
      ctx.lineWidth = 2.5;
      ctx.strokeStyle = "#080d1a";
      ctx.stroke();
      ctx.fillStyle = "#78350f";
      ctx.fillRect(hx - 3, trackY - 9, 2, 18);
      ctx.fillRect(hx + 1, trackY - 9, 2, 18);
    }

    ctx.fillStyle = "#cbd5e1";
    ctx.font = "800 12.5px Orbitron, sans-serif";
    ctx.textAlign = "left";
    ctx.fillText(`${min}${unitSuffix}`, trackX, h - 11);
    ctx.textAlign = "right";
    ctx.fillText(`${max}${unitSuffix}`, trackX + trackW, h - 11);
  }

  function updateFromEvent(e) {
    if (disabled) return;
    const rect = cvs.getBoundingClientRect();
    const scaleX = w / Math.max(1, rect.width);
    const localX = (e.clientX - rect.left) * scaleX;
    const ratio = Math.max(0, Math.min(1, (localX - trackX) / trackW));
    currentVal = snap(min + ratio * (max - min));
    paint();
    if (typeof onChange === "function") onChange(currentVal);
  }

  let dragging = false;
  cvs.addEventListener("pointerdown", (e) => {
    if (disabled) return;
    dragging = true;
    cvs.setPointerCapture?.(e.pointerId);
    updateFromEvent(e);
  });
  cvs.addEventListener("pointermove", (e) => {
    if (dragging) updateFromEvent(e);
  });
  cvs.addEventListener("pointerup", () => {
    dragging = false;
  });
  cvs.addEventListener("pointercancel", () => {
    dragging = false;
  });

  paint();
  container.appendChild(cvs);
  return {
    getValue: () => currentVal,
    setValue: (v) => {
      currentVal = snap(v);
      paint();
    }
  };
}

function computeContainRect(srcW, srcH, boxW, boxH) {
  if (!srcW || !srcH) return { x: 0, y: 0, w: boxW, h: boxH };
  const scale = Math.min(boxW / srcW, boxH / srcH);
  const rw = srcW * scale;
  const rh = srcH * scale;
  return {
    x: (boxW - rw) / 2,
    y: (boxH - rh) / 2,
    w: rw,
    h: rh
  };
}

export function mountInteractivePinCanvas(
  container,
  {
    imageUrl = "",
    initialPin = null,
    targetZone = null,
    pins = [],
    interactive = true,
    onSelect = null
  } = {}
) {
  container.innerHTML = "";
  const dpr = getClampedDpr();
  const cvs = document.createElement("canvas");
  const w = 640;
  const h = 390;
  cvs.width = Math.round(w * dpr);
  cvs.height = Math.round(h * dpr);
  cvs.style.width = "100%";
  cvs.style.maxWidth = "640px";
  cvs.style.maxHeight = "100%";
  cvs.style.height = "auto";
  cvs.style.objectFit = "contain";
  cvs.style.borderRadius = "11px";
  cvs.style.border = "2.5px solid var(--live-border)";
  cvs.style.touchAction = "manipulation";
  cvs.style.cursor = interactive ? "crosshair" : "default";
  const ctx = cvs.getContext("2d");

  let selectedPin = initialPin ? { x: initialPin.x, y: initialPin.y } : null;
  let loadedImg = null;
  let imgRect = { x: 0, y: 0, w, h };

  function drawPinMarker(px, py, colorHex, labelText = "") {
    LiveVisualTokens.drawGlyph(ctx, "pin", colorHex, { x: px, y: py, size: 30 });

    if (labelText) {
      ctx.save();
      ctx.font = "900 11.5px Nunito, sans-serif";
      const tw = Math.ceil(ctx.measureText(labelText).width) + 12;
      const lx = Math.max(4, Math.min(w - tw - 4, px - tw / 2));
      const ly = Math.max(4, py - 46);
      drawRoundedRectPath(ctx, lx, ly, tw, 18, 5);
      ctx.fillStyle = "rgba(8, 13, 26, 0.92)";
      ctx.fill();
      ctx.strokeStyle = colorHex;
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.fillStyle = "#ffffff";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(labelText, lx + tw / 2, ly + 9.5);
      ctx.restore();
    }
  }

  function paint() {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.fillStyle = "#060b18";
    ctx.fillRect(0, 0, w, h);

    if (loadedImg) {
      imgRect = computeContainRect(loadedImg.naturalWidth || w, loadedImg.naturalHeight || h, w, h);
      ctx.imageSmoothingEnabled = true;
      ctx.drawImage(loadedImg, imgRect.x, imgRect.y, imgRect.w, imgRect.h);
      ctx.strokeStyle = "rgba(148, 163, 184, 0.35)";
      ctx.lineWidth = 1.5;
      ctx.strokeRect(imgRect.x, imgRect.y, imgRect.w, imgRect.h);
    } else {
      imgRect = { x: 0, y: 0, w, h };
      ctx.strokeStyle = "rgba(56, 189, 248, 0.18)";
      ctx.lineWidth = 1;
      for (let gx = 0; gx < w; gx += 40) {
        ctx.beginPath();
        ctx.moveTo(gx, 0);
        ctx.lineTo(gx, h);
        ctx.stroke();
      }
      for (let gy = 0; gy < h; gy += 40) {
        ctx.beginPath();
        ctx.moveTo(0, gy);
        ctx.lineTo(w, gy);
        ctx.stroke();
      }
      ctx.fillStyle = "#94a3b8";
      ctx.font = "800 14.5px Orbitron, sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(imageUrl ? "LOADING IMAGE..." : "TAP CANVAS TO PLACE PIN", w / 2, h / 2);
    }

    if (targetZone && Number.isFinite(targetZone.x) && Number.isFinite(targetZone.y)) {
      const tx = imgRect.x + targetZone.x * imgRect.w;
      const ty = imgRect.y + targetZone.y * imgRect.h;
      const tr = (targetZone.radius || 0.12) * Math.min(imgRect.w, imgRect.h);
      ctx.fillStyle = "rgba(34, 197, 94, 0.28)";
      ctx.beginPath();
      ctx.arc(tx, ty, tr, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "#4ade80";
      ctx.lineWidth = 3;
      ctx.stroke();
    }

    if (Array.isArray(pins)) {
      for (const p of pins) {
        const col =
          p.is_correct === false
            ? LiveVisualTokens.PIN_STYLE.wrong
            : p.is_correct === true
              ? LiveVisualTokens.PIN_STYLE.correct
              : LiveVisualTokens.PIN_STYLE.neutral;
        drawPinMarker(imgRect.x + p.x * imgRect.w, imgRect.y + p.y * imgRect.h, col, p.label || "");
      }
    }

    if (selectedPin) {
      drawPinMarker(
        imgRect.x + selectedPin.x * imgRect.w,
        imgRect.y + selectedPin.y * imgRect.h,
        LiveVisualTokens.PIN_STYLE.self,
        "YOUR PIN"
      );
    }
  }

  if (imageUrl) {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => {
      loadedImg = img;
      paint();
    };
    img.onerror = () => {
      const fallbackImg = new Image();
      fallbackImg.onload = () => {
        loadedImg = fallbackImg;
        paint();
      };
      fallbackImg.src = imageUrl;
    };
    img.src = imageUrl;
  }

  cvs.addEventListener("pointerdown", (e) => {
    if (!interactive) return;
    const rect = cvs.getBoundingClientRect();
    const localX = ((e.clientX - rect.left) / Math.max(1, rect.width)) * w;
    const localY = ((e.clientY - rect.top) / Math.max(1, rect.height)) * h;
    // Map strictly onto visible contain-fitted image bounds (ignoring letterboxed margins)
    const nx = Math.max(0, Math.min(1, (localX - imgRect.x) / Math.max(1, imgRect.w)));
    const ny = Math.max(0, Math.min(1, (localY - imgRect.y) / Math.max(1, imgRect.h)));
    selectedPin = { x: Number(nx.toFixed(4)), y: Number(ny.toFixed(4)) };
    paint();
    if (typeof onSelect === "function") onSelect(selectedPin);
  });

  paint();
  container.appendChild(cvs);
  return {
    getPin: () => selectedPin,
    repaint: paint
  };
}

/* =========================================================================
   6. PROCEDURAL WEB AUDIO API GAME-SHOW SYNTHESIZER
   ========================================================================= */

export function createLiveAudioController() {
  let ctx = null;
  let enabled = true;

  function ensureCtx() {
    if (!enabled) return null;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return null;
    if (!ctx) ctx = new AudioCtx();
    if (ctx.state === "suspended") {
      ctx.resume().catch(() => {});
    }
    return ctx;
  }

  function tone(freq, durationSec, type = "square", gainVal = 0.08, delaySec = 0) {
    const ac = ensureCtx();
    if (!ac) return;
    const now = ac.currentTime + delaySec;
    const osc = ac.createOscillator();
    const gain = ac.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    gain.gain.setValueAtTime(gainVal, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + durationSec);
    osc.connect(gain);
    gain.connect(ac.destination);
    osc.start(now);
    osc.stop(now + durationSec + 0.02);
  }

  return {
    isEnabled: () => enabled,
    toggle() {
      enabled = !enabled;
      if (enabled) tone(660, 0.09, "triangle", 0.07);
      return enabled;
    },
    play(kind) {
      if (!enabled) return;
      if (kind === "tick") {
        tone(880, 0.05, "square", 0.04);
      } else if (kind === "join") {
        tone(523.25, 0.08, "triangle", 0.07, 0);
        tone(659.25, 0.1, "triangle", 0.07, 0.07);
      } else if (kind === "lock") {
        tone(587.33, 0.07, "square", 0.06, 0);
        tone(880, 0.11, "square", 0.06, 0.06);
      } else if (kind === "reveal") {
        tone(440, 0.1, "triangle", 0.08, 0);
        tone(554.37, 0.1, "triangle", 0.08, 0.09);
        tone(659.25, 0.18, "triangle", 0.09, 0.18);
      } else if (kind === "podium") {
        [523.25, 659.25, 783.99, 1046.5].forEach((f, idx) => {
          tone(f, 0.18, "square", 0.08, idx * 0.11);
        });
      } else if (kind === "penalty") {
        tone(180, 0.18, "sawtooth", 0.11, 0);
        tone(135, 0.28, "sawtooth", 0.11, 0.16);
      }
    }
  };
}
