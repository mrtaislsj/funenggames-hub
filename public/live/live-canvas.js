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
   3. ROOM THEME ENGINE (8 layered 2D studio backdrops) lives in live-themes.js
   ========================================================================= */

export { mountLiveThemeBackdrop } from "./live-themes.js";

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
