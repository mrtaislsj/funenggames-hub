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
      All 8 themes harmonize fonts, HUD chrome, finishes, and Canvas glyphs.
   ========================================================================= */

const THEME_TYPOGRAPHY = Object.freeze({
  stadium: Object.freeze({
    display: "'Chakra Petch', 'Arial Narrow', system-ui, sans-serif",
    body: "'Chakra Petch', 'Noto Sans TC', system-ui, sans-serif",
    num: "'Chakra Petch', ui-monospace, monospace",
    canvasDisplay: "'Chakra Petch', system-ui, sans-serif",
    canvasBody: "'Chakra Petch', 'Noto Sans TC', system-ui, sans-serif",
    canvasNum: "'Chakra Petch', monospace",
    displayScale: "1",
    displayTracking: "0.06em"
  }),
  synthwave: Object.freeze({
    display: "'Orbitron', system-ui, sans-serif",
    body: "'Exo 2', 'Noto Sans TC', system-ui, sans-serif",
    num: "'Orbitron', ui-monospace, monospace",
    canvasDisplay: "'Orbitron', system-ui, sans-serif",
    canvasBody: "'Exo 2', 'Noto Sans TC', system-ui, sans-serif",
    canvasNum: "'Orbitron', monospace",
    displayScale: "0.96",
    displayTracking: "0.07em"
  }),
  castle: Object.freeze({
    display: "'Cinzel', Georgia, serif",
    body: "'Plus Jakarta Sans', 'Noto Sans TC', system-ui, sans-serif",
    num: "'Cinzel', 'Plus Jakarta Sans', serif",
    canvasDisplay: "'Cinzel', Georgia, serif",
    canvasBody: "'Plus Jakarta Sans', 'Noto Sans TC', system-ui, sans-serif",
    canvasNum: "'Cinzel', Georgia, serif",
    displayScale: "0.96",
    displayTracking: "0.06em"
  }),
  arcade: Object.freeze({
    display: "'Silkscreen', 'Press Start 2P', monospace",
    body: "'Chakra Petch', 'Noto Sans TC', system-ui, sans-serif",
    num: "'Silkscreen', ui-monospace, monospace",
    canvasDisplay: "'Silkscreen', monospace",
    canvasBody: "'Chakra Petch', 'Noto Sans TC', system-ui, sans-serif",
    canvasNum: "'Silkscreen', monospace",
    displayScale: "0.86",
    displayTracking: "0.03em"
  }),
  safari: Object.freeze({
    display: "'Fredoka', system-ui, sans-serif",
    body: "'Rubik', 'Noto Sans TC', system-ui, sans-serif",
    num: "'Fredoka', 'Rubik', sans-serif",
    canvasDisplay: "'Fredoka', system-ui, sans-serif",
    canvasBody: "'Rubik', 'Noto Sans TC', system-ui, sans-serif",
    canvasNum: "'Fredoka', sans-serif",
    displayScale: "1.02",
    displayTracking: "0.04em"
  }),
  space: Object.freeze({
    display: "'Rajdhani', system-ui, sans-serif",
    body: "'Rajdhani', 'Noto Sans TC', system-ui, sans-serif",
    num: "'Share Tech Mono', ui-monospace, monospace",
    canvasDisplay: "'Rajdhani', system-ui, sans-serif",
    canvasBody: "'Rajdhani', 'Noto Sans TC', system-ui, sans-serif",
    canvasNum: "'Share Tech Mono', monospace",
    displayScale: "1.04",
    displayTracking: "0.08em"
  }),
  gameshow: Object.freeze({
    display: "'Outfit', system-ui, sans-serif",
    body: "'Outfit', 'Noto Sans TC', system-ui, sans-serif",
    num: "'Outfit', system-ui, sans-serif",
    canvasDisplay: "'Outfit', system-ui, sans-serif",
    canvasBody: "'Outfit', 'Noto Sans TC', system-ui, sans-serif",
    canvasNum: "'Outfit', system-ui, sans-serif",
    displayScale: "1",
    displayTracking: "0.05em"
  }),
  classroom: Object.freeze({
    display: "'Merriweather', Georgia, serif",
    body: "'Plus Jakarta Sans', 'Noto Sans TC', system-ui, sans-serif",
    num: "'Plus Jakarta Sans', system-ui, sans-serif",
    canvasDisplay: "'Merriweather', Georgia, serif",
    canvasBody: "'Plus Jakarta Sans', 'Noto Sans TC', system-ui, sans-serif",
    canvasNum: "'Plus Jakarta Sans', system-ui, sans-serif",
    displayScale: "0.95",
    displayTracking: "0.03em"
  })
});

const QUIZ_META = Object.freeze([
  { index: 0, label: "A", letter: "A", glyph: "triangle" },
  { index: 1, label: "B", letter: "B", glyph: "diamond" },
  { index: 2, label: "C", letter: "C", glyph: "circle" },
  { index: 3, label: "D", letter: "D", glyph: "square" },
  { index: 4, label: "E", letter: "E", glyph: "pentagon" },
  { index: 5, label: "F", letter: "F", glyph: "star" }
]);

const TF_META = Object.freeze([
  { index: 0, label: "TRUE", letter: "T", glyph: "tick" },
  { index: 1, label: "FALSE", letter: "F", glyph: "cross" }
]);

function makeSlots(metaList, finish, glyphMode, defs) {
  return Object.freeze(
    metaList.map((meta, idx) => {
      const d = defs[idx];
      return Object.freeze({
        ...meta,
        finish,
        glyphMode,
        bgTop: d.bgTop,
        bgMid: d.bgMid,
        bgBottom: d.bgBottom,
        lip: d.lip,
        border: d.border,
        glow: d.glow,
        barColor: d.barColor,
        barCap: d.barCap,
        glyphColor: d.glyphColor || "#ffffff",
        glyphStroke: d.glyphStroke || "rgba(8, 13, 26, 0.88)",
        glyphAccent: d.glyphAccent || d.barColor,
        text: d.text || "#ffffff"
      });
    })
  );
}

const THEME_QUIZ_PALETTES = Object.freeze({
  stadium: makeSlots(QUIZ_META, "stadium", "athletic", [
    { bgTop: "#ef4444", bgMid: "#dc2626", bgBottom: "#991b1b", lip: "#1e293b", border: "#e2e8f0", glow: "rgba(239, 68, 68, 0.52)", barColor: "#dc2626", barCap: "#fca5a5" },
    { bgTop: "#3b82f6", bgMid: "#2563eb", bgBottom: "#1e40af", lip: "#1e293b", border: "#e2e8f0", glow: "rgba(59, 130, 246, 0.52)", barColor: "#2563eb", barCap: "#93c5fd" },
    { bgTop: "#facc15", bgMid: "#d97706", bgBottom: "#92400e", lip: "#1e293b", border: "#e2e8f0", glow: "rgba(250, 204, 21, 0.52)", barColor: "#d97706", barCap: "#fef08a" },
    { bgTop: "#22c55e", bgMid: "#16a34a", bgBottom: "#14532d", lip: "#0f172a", border: "#e2e8f0", glow: "rgba(34, 197, 94, 0.52)", barColor: "#16a34a", barCap: "#86efac" },
    { bgTop: "#8b5cf6", bgMid: "#7c3aed", bgBottom: "#4c1d95", lip: "#1e293b", border: "#e2e8f0", glow: "rgba(139, 92, 246, 0.52)", barColor: "#7c3aed", barCap: "#ddd6fe" },
    { bgTop: "#fb923c", bgMid: "#ea580c", bgBottom: "#9a3412", lip: "#1e293b", border: "#e2e8f0", glow: "rgba(251, 146, 60, 0.52)", barColor: "#ea580c", barCap: "#fed7aa" }
  ]),
  synthwave: makeSlots(QUIZ_META, "synthwave", "neon", [
    { bgTop: "#3d1244", bgMid: "#260b34", bgBottom: "#160622", lip: "#9d174d", border: "#ff3b8d", glow: "rgba(255, 59, 141, 0.56)", barColor: "#ff3b8d", barCap: "#fbcfe8", glyphColor: "#fff1f2", glyphAccent: "#ff3b8d", text: "#fdf4ff" },
    { bgTop: "#0f284c", bgMid: "#0b1a36", bgBottom: "#070f24", lip: "#0e7490", border: "#22d3ee", glow: "rgba(34, 211, 238, 0.56)", barColor: "#22d3ee", barCap: "#cffafe", glyphColor: "#ecfeff", glyphAccent: "#22d3ee", text: "#fdf4ff" },
    { bgTop: "#3a2514", bgMid: "#261614", bgBottom: "#160a14", lip: "#b45309", border: "#facc15", glow: "rgba(250, 204, 21, 0.52)", barColor: "#facc15", barCap: "#fef9c3", glyphColor: "#fefce8", glyphAccent: "#facc15", text: "#fdf4ff" },
    { bgTop: "#0c322c", bgMid: "#092123", bgBottom: "#061318", lip: "#047857", border: "#34d399", glow: "rgba(52, 211, 153, 0.54)", barColor: "#34d399", barCap: "#d1fae5", glyphColor: "#ecfdf5", glyphAccent: "#34d399", text: "#fdf4ff" },
    { bgTop: "#2b124a", bgMid: "#1c0b36", bgBottom: "#110624", lip: "#6d28d9", border: "#c084fc", glow: "rgba(192, 132, 252, 0.56)", barColor: "#c084fc", barCap: "#f3e8ff", glyphColor: "#faf5ff", glyphAccent: "#c084fc", text: "#fdf4ff" },
    { bgTop: "#3c1a1c", bgMid: "#28101c", bgBottom: "#170716", lip: "#c2410c", border: "#fb923c", glow: "rgba(251, 146, 60, 0.54)", barColor: "#fb923c", barCap: "#ffedd5", glyphColor: "#fff7ed", glyphAccent: "#fb923c", text: "#fdf4ff" }
  ]),
  castle: makeSlots(QUIZ_META, "castle", "metallic", [
    { bgTop: "#be123c", bgMid: "#881337", bgBottom: "#4c0519", lip: "#1c1917", border: "#fbbf24", glow: "rgba(251, 191, 36, 0.45)", barColor: "#be123c", barCap: "#fde68a", glyphColor: "#fef3c7", glyphStroke: "#1c1917", glyphAccent: "#f59e0b", text: "#fef3c7" },
    { bgTop: "#1d4ed8", bgMid: "#1e3a8a", bgBottom: "#172554", lip: "#1c1917", border: "#fbbf24", glow: "rgba(251, 191, 36, 0.45)", barColor: "#1d4ed8", barCap: "#fde68a", glyphColor: "#fef3c7", glyphStroke: "#1c1917", glyphAccent: "#f59e0b", text: "#fef3c7" },
    { bgTop: "#d97706", bgMid: "#92400e", bgBottom: "#451a03", lip: "#1c1917", border: "#fde68a", glow: "rgba(251, 191, 36, 0.5)", barColor: "#b45309", barCap: "#fef08a", glyphColor: "#fffbeb", glyphStroke: "#1c1917", glyphAccent: "#f59e0b", text: "#fef3c7" },
    { bgTop: "#15803d", bgMid: "#166534", bgBottom: "#052e16", lip: "#1c1917", border: "#fbbf24", glow: "rgba(251, 191, 36, 0.45)", barColor: "#15803d", barCap: "#fde68a", glyphColor: "#fef3c7", glyphStroke: "#1c1917", glyphAccent: "#f59e0b", text: "#fef3c7" },
    { bgTop: "#7e22ce", bgMid: "#581c87", bgBottom: "#3b0764", lip: "#1c1917", border: "#fbbf24", glow: "rgba(251, 191, 36, 0.45)", barColor: "#7e22ce", barCap: "#fde68a", glyphColor: "#fef3c7", glyphStroke: "#1c1917", glyphAccent: "#f59e0b", text: "#fef3c7" },
    { bgTop: "#c2410c", bgMid: "#9a3412", bgBottom: "#431407", lip: "#1c1917", border: "#fbbf24", glow: "rgba(251, 191, 36, 0.45)", barColor: "#c2410c", barCap: "#fde68a", glyphColor: "#fef3c7", glyphStroke: "#1c1917", glyphAccent: "#f59e0b", text: "#fef3c7" }
  ]),
  arcade: makeSlots(QUIZ_META, "arcade", "pixel", [
    { bgTop: "#ff336b", bgMid: "#ff1f5a", bgBottom: "#c8003c", lip: "#4a0016", border: "#ff99b8", glow: "rgba(255, 31, 90, 0.6)", barColor: "#ff1f5a", barCap: "#ffc2d4", glyphStroke: "#040613" },
    { bgTop: "#33a3ff", bgMid: "#0084ff", bgBottom: "#0055cc", lip: "#001f5c", border: "#7dd3fc", glow: "rgba(0, 132, 255, 0.6)", barColor: "#0084ff", barCap: "#bae6fd", glyphStroke: "#040613" },
    { bgTop: "#ffc933", bgMid: "#ffae00", bgBottom: "#cc7700", lip: "#4d2b00", border: "#fef08a", glow: "rgba(255, 174, 0, 0.6)", barColor: "#ffae00", barCap: "#fef08a", glyphStroke: "#040613" },
    { bgTop: "#33e07b", bgMid: "#00c853", bgBottom: "#009638", lip: "#003d16", border: "#86efac", glow: "rgba(0, 200, 83, 0.6)", barColor: "#00c853", barCap: "#bbf7d0", glyphStroke: "#040613" },
    { bgTop: "#b866ff", bgMid: "#9d2bff", bgBottom: "#6b00cc", lip: "#2b0057", border: "#e9d5ff", glow: "rgba(157, 43, 255, 0.6)", barColor: "#9d2bff", barCap: "#e9d5ff", glyphStroke: "#040613" },
    { bgTop: "#ff8833", bgMid: "#ff6600", bgBottom: "#cc4400", lip: "#4d1700", border: "#fed7aa", glow: "rgba(255, 102, 0, 0.6)", barColor: "#ff6600", barCap: "#fed7aa", glyphStroke: "#040613" }
  ]),
  safari: makeSlots(QUIZ_META, "safari", "timber", [
    { bgTop: "#eb6a54", bgMid: "#e0533c", bgBottom: "#9a3412", lip: "#431407", border: "#fbbf24", glow: "rgba(224, 83, 60, 0.5)", barColor: "#e0533c", barCap: "#fed7aa", glyphColor: "#fefce8", glyphStroke: "#2a1405", text: "#fefce8" },
    { bgTop: "#2dd4bf", bgMid: "#0d9488", bgBottom: "#115e59", lip: "#042f2e", border: "#f59e0b", glow: "rgba(13, 148, 136, 0.5)", barColor: "#0d9488", barCap: "#99f6e4", glyphColor: "#fefce8", glyphStroke: "#2a1405", text: "#fefce8" },
    { bgTop: "#f59e0b", bgMid: "#d97706", bgBottom: "#92400e", lip: "#451a03", border: "#fde68a", glow: "rgba(217, 119, 6, 0.5)", barColor: "#d97706", barCap: "#fde68a", glyphColor: "#fefce8", glyphStroke: "#2a1405", text: "#fefce8" },
    { bgTop: "#34d399", bgMid: "#1e8449", bgBottom: "#14532d", lip: "#052e16", border: "#f59e0b", glow: "rgba(30, 132, 73, 0.5)", barColor: "#1e8449", barCap: "#a7f3d0", glyphColor: "#fefce8", glyphStroke: "#2a1405", text: "#fefce8" },
    { bgTop: "#b85cf6", bgMid: "#9333ea", bgBottom: "#581c87", lip: "#2e1065", border: "#f59e0b", glow: "rgba(147, 51, 234, 0.5)", barColor: "#9333ea", barCap: "#e9d5ff", glyphColor: "#fefce8", glyphStroke: "#2a1405", text: "#fefce8" },
    { bgTop: "#fb923c", bgMid: "#ea580c", bgBottom: "#7c2d12", lip: "#431407", border: "#fbbf24", glow: "rgba(234, 88, 12, 0.5)", barColor: "#ea580c", barCap: "#fed7aa", glyphColor: "#fefce8", glyphStroke: "#2a1405", text: "#fefce8" }
  ]),
  space: makeSlots(QUIZ_META, "space", "holo", [
    { bgTop: "#281427", bgMid: "#1a0e22", bgBottom: "#0e0818", lip: "#9f1239", border: "#fb7185", glow: "rgba(251, 113, 133, 0.52)", barColor: "#fb7185", barCap: "#fecdd3", glyphColor: "#fff1f2", glyphAccent: "#fb7185", text: "#eff6ff" },
    { bgTop: "#13294b", bgMid: "#0d1b36", bgBottom: "#071024", lip: "#0369a1", border: "#38bdf8", glow: "rgba(56, 189, 248, 0.55)", barColor: "#38bdf8", barCap: "#bae6fd", glyphColor: "#f0f9ff", glyphAccent: "#38bdf8", text: "#eff6ff" },
    { bgTop: "#2a2414", bgMid: "#1c1914", bgBottom: "#101014", lip: "#a16207", border: "#facc15", glow: "rgba(250, 204, 21, 0.5)", barColor: "#facc15", barCap: "#fef08a", glyphColor: "#fefce8", glyphAccent: "#facc15", text: "#eff6ff" },
    { bgTop: "#102d26", bgMid: "#0b1f1e", bgBottom: "#071316", lip: "#15803d", border: "#4ade80", glow: "rgba(74, 222, 128, 0.52)", barColor: "#4ade80", barCap: "#bbf7d0", glyphColor: "#f0fdf4", glyphAccent: "#4ade80", text: "#eff6ff" },
    { bgTop: "#221a45", bgMid: "#161130", bgBottom: "#0c091e", lip: "#5b21b6", border: "#a78bfa", glow: "rgba(167, 139, 250, 0.54)", barColor: "#a78bfa", barCap: "#ddd6fe", glyphColor: "#f5f3ff", glyphAccent: "#a78bfa", text: "#eff6ff" },
    { bgTop: "#2e1b18", bgMid: "#1f1214", bgBottom: "#120a10", lip: "#c2410c", border: "#fb923c", glow: "rgba(251, 146, 60, 0.52)", barColor: "#fb923c", barCap: "#fed7aa", glyphColor: "#fff7ed", glyphAccent: "#fb923c", text: "#eff6ff" }
  ]),
  gameshow: makeSlots(QUIZ_META, "gameshow", "gloss", [
    { bgTop: "#f43f5e", bgMid: "#e11d48", bgBottom: "#881337", lip: "#78350f", border: "#fde68a", glow: "rgba(251, 191, 36, 0.55)", barColor: "#e11d48", barCap: "#fde68a", glyphAccent: "#fbbf24", text: "#fffbeb" },
    { bgTop: "#3b82f6", bgMid: "#2563eb", bgBottom: "#1e3a8a", lip: "#78350f", border: "#fde68a", glow: "rgba(251, 191, 36, 0.55)", barColor: "#2563eb", barCap: "#fde68a", glyphAccent: "#fbbf24", text: "#fffbeb" },
    { bgTop: "#fbbf24", bgMid: "#d97706", bgBottom: "#78350f", lip: "#451a03", border: "#fef9c3", glow: "rgba(253, 224, 71, 0.62)", barColor: "#d97706", barCap: "#fef08a", glyphAccent: "#fef08a", text: "#fffbeb" },
    { bgTop: "#10b981", bgMid: "#059669", bgBottom: "#064e3b", lip: "#78350f", border: "#fde68a", glow: "rgba(251, 191, 36, 0.55)", barColor: "#059669", barCap: "#fde68a", glyphAccent: "#fbbf24", text: "#fffbeb" },
    { bgTop: "#8b5cf6", bgMid: "#7c3aed", bgBottom: "#4c1d95", lip: "#78350f", border: "#fde68a", glow: "rgba(251, 191, 36, 0.55)", barColor: "#7c3aed", barCap: "#fde68a", glyphAccent: "#fbbf24", text: "#fffbeb" },
    { bgTop: "#fb923c", bgMid: "#ea580c", bgBottom: "#7c2d12", lip: "#78350f", border: "#fde68a", glow: "rgba(251, 191, 36, 0.55)", barColor: "#ea580c", barCap: "#fde68a", glyphAccent: "#fbbf24", text: "#fffbeb" }
  ]),
  classroom: makeSlots(QUIZ_META, "classroom", "chalk", [
    { bgTop: "#cc5252", bgMid: "#c24949", bgBottom: "#993333", lip: "#4a1c1c", border: "#fef3c7", glow: "rgba(254, 243, 199, 0.35)", barColor: "#c24949", barCap: "#fecaca", glyphColor: "#fffdf7", glyphStroke: "#2b1616", text: "#fffdf7" },
    { bgTop: "#3f75ba", bgMid: "#3465a4", bgBottom: "#244775", lip: "#152a45", border: "#fef3c7", glow: "rgba(254, 243, 199, 0.35)", barColor: "#3465a4", barCap: "#bfdbfe", glyphColor: "#fffdf7", glyphStroke: "#15253b", text: "#fffdf7" },
    { bgTop: "#cc8c24", bgMid: "#bf811d", bgBottom: "#8c5c11", lip: "#4a3008", border: "#fef3c7", glow: "rgba(254, 243, 199, 0.35)", barColor: "#bf811d", barCap: "#fde68a", glyphColor: "#fffdf7", glyphStroke: "#3b2607", text: "#fffdf7" },
    { bgTop: "#368c60", bgMid: "#2d7a53", bgBottom: "#1e5439", lip: "#0e2b1d", border: "#fef3c7", glow: "rgba(254, 243, 199, 0.35)", barColor: "#2d7a53", barCap: "#bbf7d0", glyphColor: "#fffdf7", glyphStroke: "#0d2619", text: "#fffdf7" },
    { bgTop: "#7d54ad", bgMid: "#6f499c", bgBottom: "#4d3170", lip: "#29183d", border: "#fef3c7", glow: "rgba(254, 243, 199, 0.35)", barColor: "#6f499c", barCap: "#e9d5ff", glyphColor: "#fffdf7", glyphStroke: "#25143b", text: "#fffdf7" },
    { bgTop: "#d16834", bgMid: "#c45d29", bgBottom: "#8f4119", lip: "#4a210b", border: "#fef3c7", glow: "rgba(254, 243, 199, 0.35)", barColor: "#c45d29", barCap: "#fed7aa", glyphColor: "#fffdf7", glyphStroke: "#3b1908", text: "#fffdf7" }
  ])
});

const THEME_TF_PALETTES = Object.freeze({
  stadium: makeSlots(TF_META, "stadium", "athletic", [
    { bgTop: "#4ade80", bgMid: "#16a34a", bgBottom: "#15803d", lip: "#14532d", border: "#e2e8f0", glow: "rgba(22, 163, 74, 0.58)", barColor: "#16a34a", barCap: "#86efac" },
    { bgTop: "#f87171", bgMid: "#dc2626", bgBottom: "#b91c1c", lip: "#7f1d1d", border: "#e2e8f0", glow: "rgba(220, 38, 38, 0.58)", barColor: "#dc2626", barCap: "#fca5a5" }
  ]),
  synthwave: makeSlots(TF_META, "synthwave", "neon", [
    { bgTop: "#0e3b2e", bgMid: "#0a2722", bgBottom: "#061717", lip: "#047857", border: "#34d399", glow: "rgba(52, 211, 153, 0.62)", barColor: "#34d399", barCap: "#a7f3d0", glyphColor: "#ecfdf5", glyphAccent: "#34d399", text: "#ecfdf5" },
    { bgTop: "#421028", bgMid: "#2c0a1d", bgBottom: "#190514", lip: "#be123c", border: "#ff3b6b", glow: "rgba(255, 59, 107, 0.62)", barColor: "#ff3b6b", barCap: "#fecdd3", glyphColor: "#fff1f2", glyphAccent: "#ff3b6b", text: "#fff1f2" }
  ]),
  castle: makeSlots(TF_META, "castle", "metallic", [
    { bgTop: "#22c55e", bgMid: "#15803d", bgBottom: "#052e16", lip: "#1c1917", border: "#fbbf24", glow: "rgba(34, 197, 94, 0.5)", barColor: "#15803d", barCap: "#86efac", glyphColor: "#fefce8", glyphStroke: "#052e16", text: "#fef3c7" },
    { bgTop: "#e11d48", bgMid: "#9f1239", bgBottom: "#4c0519", lip: "#1c1917", border: "#fbbf24", glow: "rgba(225, 29, 72, 0.5)", barColor: "#be123c", barCap: "#fda4af", glyphColor: "#fef2f2", glyphStroke: "#4c0519", text: "#fef3c7" }
  ]),
  arcade: makeSlots(QUIZ_META.slice(0, 2).map((_, i) => TF_META[i]), "arcade", "pixel", [
    { bgTop: "#33e07b", bgMid: "#00c853", bgBottom: "#009638", lip: "#003d16", border: "#bbf7d0", glow: "rgba(0, 200, 83, 0.62)", barColor: "#00c853", barCap: "#86efac", glyphStroke: "#040613" },
    { bgTop: "#ff336b", bgMid: "#ff1f5a", bgBottom: "#c8003c", lip: "#4a0016", border: "#fecdd3", glow: "rgba(255, 31, 90, 0.62)", barColor: "#ff1f5a", barCap: "#fda4af", glyphStroke: "#040613" }
  ]),
  safari: makeSlots(TF_META, "safari", "timber", [
    { bgTop: "#34d399", bgMid: "#1e8449", bgBottom: "#14532d", lip: "#052e16", border: "#fbbf24", glow: "rgba(30, 132, 73, 0.56)", barColor: "#1e8449", barCap: "#a7f3d0", glyphColor: "#fefce8", glyphStroke: "#052e16", text: "#fefce8" },
    { bgTop: "#ef4444", bgMid: "#dc2626", bgBottom: "#991b1b", lip: "#450a0a", border: "#fbbf24", glow: "rgba(220, 38, 38, 0.56)", barColor: "#dc2626", barCap: "#fecaca", glyphColor: "#fefce8", glyphStroke: "#450a0a", text: "#fefce8" }
  ]),
  space: makeSlots(TF_META, "space", "holo", [
    { bgTop: "#11362c", bgMid: "#0b2420", bgBottom: "#061515", lip: "#15803d", border: "#4ade80", glow: "rgba(74, 222, 128, 0.58)", barColor: "#4ade80", barCap: "#bbf7d0", glyphColor: "#f0fdf4", glyphAccent: "#4ade80", text: "#f0fdf4" },
    { bgTop: "#3a1324", bgMid: "#250c19", bgBottom: "#140610", lip: "#be123c", border: "#fb7185", glow: "rgba(251, 113, 133, 0.58)", barColor: "#fb7185", barCap: "#fecdd3", glyphColor: "#fff1f2", glyphAccent: "#fb7185", text: "#fff1f2" }
  ]),
  gameshow: makeSlots(TF_META, "gameshow", "gloss", [
    { bgTop: "#34d399", bgMid: "#059669", bgBottom: "#065f46", lip: "#78350f", border: "#fde68a", glow: "rgba(5, 150, 105, 0.58)", barColor: "#059669", barCap: "#fde68a", glyphAccent: "#fde047", text: "#fffbeb" },
    { bgTop: "#fb7185", bgMid: "#e11d48", bgBottom: "#9f1239", lip: "#78350f", border: "#fde68a", glow: "rgba(225, 29, 72, 0.58)", barColor: "#e11d48", barCap: "#fde68a", glyphAccent: "#fde047", text: "#fffbeb" }
  ]),
  classroom: makeSlots(TF_META, "classroom", "chalk", [
    { bgTop: "#368c60", bgMid: "#2d7a53", bgBottom: "#1e5439", lip: "#0e2b1d", border: "#fef3c7", glow: "rgba(254, 243, 199, 0.35)", barColor: "#2d7a53", barCap: "#bbf7d0", glyphColor: "#fffdf7", glyphStroke: "#0d2619", text: "#fffdf7" },
    { bgTop: "#cc5252", bgMid: "#c24949", bgBottom: "#993333", lip: "#4a1c1c", border: "#fef3c7", glow: "rgba(254, 243, 199, 0.35)", barColor: "#c24949", barCap: "#fecaca", glyphColor: "#fffdf7", glyphStroke: "#2b1616", text: "#fffdf7" }
  ])
});

const QUIZ_POLL_SLOTS = THEME_QUIZ_PALETTES.stadium;

const THEME_CHROME_PALETTES = Object.freeze({
  stadium: { bgTop: "rgba(16, 38, 66, 0.94)", bgBot: "rgba(8, 20, 38, 0.97)", border: "#38bdf8", accent: "#facc15", muted: "#cbd5e1", trackBg: "#0a1628", fillA: "#22c55e", fillB: "#38bdf8" },
  synthwave: { bgTop: "rgba(38, 13, 72, 0.92)", bgBot: "rgba(16, 7, 36, 0.95)", border: "#f43f5e", accent: "#22d3ee", muted: "#e9d5ff", trackBg: "#120628", fillA: "#22d3ee", fillB: "#f43f5e" },
  castle: { bgTop: "rgba(44, 34, 52, 0.95)", bgBot: "rgba(22, 17, 28, 0.98)", border: "#d97706", accent: "#fbbf24", muted: "#d6d3d1", trackBg: "#18131e", fillA: "#f59e0b", fillB: "#b91c1c" },
  arcade: { bgTop: "rgba(14, 20, 46, 0.95)", bgBot: "rgba(6, 9, 22, 0.98)", border: "#00f0ff", accent: "#ff2a85", muted: "#94a3b8", trackBg: "#040613", fillA: "#00f0ff", fillB: "#ff2a85" },
  safari: { bgTop: "rgba(32, 62, 38, 0.95)", bgBot: "rgba(15, 34, 21, 0.98)", border: "#b45309", accent: "#fde047", muted: "#d9f99d", trackBg: "#0d2619", fillA: "#84cc16", fillB: "#0d9488" },
  space: { bgTop: "rgba(18, 32, 62, 0.94)", bgBot: "rgba(8, 14, 30, 0.97)", border: "#38bdf8", accent: "#38bdf8", muted: "#93c5fd", trackBg: "#050c1d", fillA: "#38bdf8", fillB: "#818cf8" },
  gameshow: { bgTop: "rgba(18, 28, 72, 0.95)", bgBot: "rgba(8, 12, 36, 0.98)", border: "#fbbf24", accent: "#fde047", muted: "#fde68a", trackBg: "#0a1030", fillA: "#fde047", fillB: "#f59e0b" },
  classroom: { bgTop: "rgba(35, 64, 49, 0.97)", bgBot: "rgba(22, 42, 32, 0.99)", border: "#c98234", accent: "#fef08a", muted: "#dcfce7", trackBg: "#172d22", fillA: "#86efac", fillB: "#fde047" }
});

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

function drawChamferRectPath(ctx, x, y, w, h, c) {
  const ch = Math.max(0, Math.min(c, w / 3, h / 3));
  ctx.beginPath();
  ctx.moveTo(x + ch, y);
  ctx.lineTo(x + w - ch, y);
  ctx.lineTo(x + w, y + ch);
  ctx.lineTo(x + w, y + h - ch);
  ctx.lineTo(x + w - ch, y + h);
  ctx.lineTo(x + ch, y + h);
  ctx.lineTo(x, y + h - ch);
  ctx.lineTo(x, y + ch);
  ctx.closePath();
}

const KNOWN_ITEM_TYPES = new Set(["quiz", "poll", "true_false"]);
const _hudOrnamentCache = new Map();

function buildThemeOrnamentUrls(themeId) {
  if (_hudOrnamentCache.has(themeId)) return _hudOrnamentCache.get(themeId);
  const empty = { tl: "none", tr: "none", bl: "none", br: "none", trim: "none" };
  if (typeof document === "undefined") return empty;

  const base = document.createElement("canvas");
  base.width = 44;
  base.height = 44;
  if (typeof base.toDataURL !== "function") return empty;
  const ctx = base.getContext("2d");
  if (!ctx || typeof ctx.save !== "function") return empty;

  ctx.clearRect(0, 0, 44, 44);
  if (themeId === "stadium") {
    ctx.fillStyle = "rgba(226, 232, 240, 0.25)";
    ctx.beginPath();
    ctx.moveTo(2, 2);
    ctx.lineTo(28, 2);
    ctx.lineTo(2, 28);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = "#cbd5e1";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(2, 26);
    ctx.lineTo(2, 2);
    ctx.lineTo(26, 2);
    ctx.stroke();
    [6, 13, 20].forEach((p) => {
      ctx.fillStyle = "#38bdf8";
      ctx.beginPath();
      ctx.arc(p, 7, 2, 0, Math.PI * 2);
      ctx.fill();
    });
  } else if (themeId === "synthwave") {
    ctx.shadowColor = "#f43f5e";
    ctx.shadowBlur = 7;
    ctx.strokeStyle = "#f43f5e";
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(3, 30);
    ctx.lineTo(3, 3);
    ctx.lineTo(30, 3);
    ctx.stroke();
    ctx.shadowColor = "#22d3ee";
    ctx.strokeStyle = "#22d3ee";
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(9, 22);
    ctx.lineTo(9, 9);
    ctx.lineTo(22, 9);
    ctx.stroke();
  } else if (themeId === "castle") {
    ctx.fillStyle = "#292524";
    ctx.strokeStyle = "#d97706";
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(1, 1);
    ctx.lineTo(30, 1);
    ctx.lineTo(30, 9);
    ctx.lineTo(9, 9);
    ctx.lineTo(9, 30);
    ctx.lineTo(1, 30);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    [
      [5, 5],
      [23, 5],
      [5, 23]
    ].forEach(([rx, ry]) => {
      ctx.fillStyle = "#fde68a";
      ctx.beginPath();
      ctx.arc(rx, ry, 2.2, 0, Math.PI * 2);
      ctx.fill();
    });
  } else if (themeId === "arcade") {
    ctx.fillStyle = "#1e293b";
    ctx.fillRect(1, 1, 24, 8);
    ctx.fillRect(1, 1, 8, 24);
    ctx.fillStyle = "#00f0ff";
    ctx.fillRect(10, 3, 12, 2);
    ctx.fillStyle = "#ff2a85";
    ctx.fillRect(3, 10, 2, 12);
    ctx.fillStyle = "#cbd5e1";
    ctx.beginPath();
    ctx.arc(6, 6, 3.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#0f172a";
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(4, 6);
    ctx.lineTo(8, 6);
    ctx.stroke();
  } else if (themeId === "safari") {
    ctx.strokeStyle = "#d97706";
    ctx.lineWidth = 4;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(3, 28);
    ctx.lineTo(3, 3);
    ctx.lineTo(28, 3);
    ctx.stroke();
    ctx.strokeStyle = "#fef3c7";
    ctx.lineWidth = 1.4;
    for (let k = 0; k < 3; k += 1) {
      ctx.beginPath();
      ctx.moveTo(2 + k * 5, 8 - k * 2);
      ctx.lineTo(8 - k * 2, 2 + k * 5);
      ctx.stroke();
    }
    ctx.fillStyle = "#4ade80";
    ctx.beginPath();
    ctx.ellipse(21, 10, 6, 3, -0.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(10, 21, 3, 6, 0.4, 0, Math.PI * 2);
    ctx.fill();
  } else if (themeId === "space") {
    ctx.strokeStyle = "#38bdf8";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(3, 28);
    ctx.lineTo(3, 11);
    ctx.lineTo(11, 3);
    ctx.lineTo(28, 3);
    ctx.stroke();
    ctx.fillStyle = "#38bdf8";
    ctx.fillRect(14, 7, 8, 2);
    ctx.fillRect(7, 14, 2, 8);
  } else if (themeId === "gameshow") {
    ctx.strokeStyle = "#fbbf24";
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(3, 28);
    ctx.lineTo(3, 3);
    ctx.lineTo(28, 3);
    ctx.stroke();
    [
      [5, 5],
      [16, 5],
      [27, 5],
      [5, 16],
      [5, 27]
    ].forEach(([bx, by]) => {
      ctx.fillStyle = "#fef08a";
      ctx.beginPath();
      ctx.arc(bx, by, 2.7, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "#92400e";
      ctx.lineWidth = 0.9;
      ctx.stroke();
    });
  } else {
    // classroom: beveled brass bracket + chalk-dust dots
    ctx.fillStyle = "#d97706";
    ctx.beginPath();
    ctx.moveTo(1, 1);
    ctx.lineTo(29, 1);
    ctx.lineTo(29, 8);
    ctx.lineTo(8, 8);
    ctx.lineTo(8, 29);
    ctx.lineTo(1, 29);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = "#fef08a";
    ctx.lineWidth = 1;
    ctx.stroke();
    [
      [5, 5],
      [22, 4.5],
      [4.5, 22]
    ].forEach(([sx, sy]) => {
      ctx.fillStyle = "#fffbeb";
      ctx.beginPath();
      ctx.arc(sx, sy, 2, 0, Math.PI * 2);
      ctx.fill();
    });
    ctx.fillStyle = "rgba(255, 255, 255, 0.35)";
    ctx.fillRect(14, 13, 2, 2);
    ctx.fillRect(19, 16, 1.5, 1.5);
  }

  const makeOriented = (sx, sy) => {
    const out = document.createElement("canvas");
    out.width = 44;
    out.height = 44;
    const octx = out.getContext("2d");
    octx.save();
    octx.translate(sx < 0 ? 44 : 0, sy < 0 ? 44 : 0);
    octx.scale(sx, sy);
    octx.drawImage(base, 0, 0);
    octx.restore();
    return `url("${out.toDataURL()}")`;
  };

  // Horizontal HUD trim strip texture (128x8)
  const trimCvs = document.createElement("canvas");
  trimCvs.width = 128;
  trimCvs.height = 8;
  const tctx = trimCvs.getContext("2d");
  const chr = THEME_CHROME_PALETTES[themeId] || THEME_CHROME_PALETTES.stadium;
  if (themeId === "arcade") {
    for (let x = 0; x < 128; x += 16) {
      tctx.fillStyle = (x / 16) % 2 === 0 ? "#00f0ff" : "#ff2a85";
      tctx.fillRect(x + 2, 2, 10, 4);
    }
  } else if (themeId === "gameshow") {
    for (let x = 8; x < 128; x += 16) {
      tctx.fillStyle = "#fef08a";
      tctx.beginPath();
      tctx.arc(x, 4, 2.6, 0, Math.PI * 2);
      tctx.fill();
    }
  } else if (themeId === "space") {
    for (let x = 0; x < 128; x += 16) {
      tctx.fillStyle = x % 32 === 0 ? "#38bdf8" : "rgba(56, 189, 248, 0.35)";
      tctx.fillRect(x, 3, x % 32 === 0 ? 10 : 4, 2);
    }
  } else if (themeId === "safari") {
    tctx.strokeStyle = "#d97706";
    tctx.lineWidth = 2;
    for (let x = -8; x < 136; x += 12) {
      tctx.beginPath();
      tctx.moveTo(x, 8);
      tctx.lineTo(x + 8, 0);
      tctx.stroke();
    }
  } else {
    tctx.fillStyle = chr.border;
    tctx.fillRect(0, 3, 128, 1.5);
    tctx.fillStyle = chr.accent;
    for (let x = 0; x < 128; x += 32) {
      tctx.fillRect(x + 4, 2, 12, 3);
    }
  }

  const res = {
    tl: makeOriented(1, 1),
    tr: makeOriented(-1, 1),
    bl: makeOriented(1, -1),
    br: makeOriented(-1, -1),
    trim: `url("${trimCvs.toDataURL()}")`
  };
  _hudOrnamentCache.set(themeId, res);
  return res;
}

function resolveThemeChoiceArgs(a, b, c) {
  if (KNOWN_ITEM_TYPES.has(String(a || "").toLowerCase())) {
    return {
      themeId: LiveVisualTokens.getActiveThemeId(),
      itemType: String(a).toLowerCase(),
      index: Number(b) || 0
    };
  }
  return {
    themeId: String(a || LiveVisualTokens.getActiveThemeId() || "stadium").toLowerCase(),
    itemType: String(b || "quiz").toLowerCase(),
    index: Number(c) || 0
  };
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

  getActiveThemeId() {
    if (typeof document !== "undefined" && document.body) {
      return document.body.getAttribute("data-live-theme") || "stadium";
    }
    return "stadium";
  },

  getThemeTypography(themeId = null) {
    const key = String(themeId || LiveVisualTokens.getActiveThemeId() || "stadium").toLowerCase();
    return THEME_TYPOGRAPHY[key] || THEME_TYPOGRAPHY.stadium;
  },

  getThemeChrome(themeId = null) {
    const key = String(themeId || LiveVisualTokens.getActiveThemeId() || "stadium").toLowerCase();
    return THEME_CHROME_PALETTES[key] || THEME_CHROME_PALETTES.stadium;
  },

  applyThemeTokens(themeId = "stadium") {
    const resolved = THEME_TYPOGRAPHY[themeId] ? themeId : "stadium";
    const typo = THEME_TYPOGRAPHY[resolved];
    if (typeof document === "undefined") return typo;

    if (document.body && document.body.getAttribute("data-live-theme") !== resolved) {
      document.body.setAttribute("data-live-theme", resolved);
    }
    const root = document.documentElement;
    if (root && root.style) {
      root.style.setProperty("--live-font-display", typo.display);
      root.style.setProperty("--live-font-body", typo.body);
      root.style.setProperty("--live-font-num", typo.num);
      root.style.setProperty("--live-display-scale", typo.displayScale);
      root.style.setProperty("--live-display-tracking", typo.displayTracking);
      const ornaments = buildThemeOrnamentUrls(resolved);
      root.style.setProperty("--live-ornament-tl", ornaments.tl);
      root.style.setProperty("--live-ornament-tr", ornaments.tr);
      root.style.setProperty("--live-ornament-bl", ornaments.bl);
      root.style.setProperty("--live-ornament-br", ornaments.br);
      root.style.setProperty("--live-hud-trim-tex", ornaments.trim);
    }
    return typo;
  },

  getChoiceStyle(themeIdOrItemType, itemTypeOrIndex = 0, maybeIndex = 0) {
    const { themeId, itemType, index } = resolveThemeChoiceArgs(
      themeIdOrItemType,
      itemTypeOrIndex,
      maybeIndex
    );
    const resolvedTheme = THEME_QUIZ_PALETTES[themeId] ? themeId : "stadium";
    if (itemType === "true_false") {
      const palette = THEME_TF_PALETTES[resolvedTheme] || THEME_TF_PALETTES.stadium;
      return palette[Number(index) === 1 ? 1 : 0];
    }
    const palette = THEME_QUIZ_PALETTES[resolvedTheme] || THEME_QUIZ_PALETTES.stadium;
    const slot = ((Number(index) % 6) + 6) % 6;
    return palette[slot];
  },

  getPuzzleTileStyle(index = 0, themeId = null) {
    const slot = ((Number(index) % 4) + 4) % 4;
    const th = String(themeId || LiveVisualTokens.getActiveThemeId() || "stadium").toLowerCase();
    const quizTok = LiveVisualTokens.getChoiceStyle(th, "quiz", slot === 0 ? 1 : slot === 1 ? 3 : slot === 2 ? 2 : 4);
    const base = PUZZLE_TILE_STYLES[slot];
    return {
      num: base.num,
      bg: quizTok.bgMid || base.bg,
      lip: quizTok.lip || base.lip,
      border: quizTok.border || base.border,
      text: quizTok.text || base.text
    };
  },

  applyChoiceButtonStyle(el, style) {
    if (!el || !style) return el;
    el.style.setProperty("--pad-top", style.bgTop);
    el.style.setProperty("--pad-mid", style.bgMid);
    el.style.setProperty("--pad-bot", style.bgBottom);
    el.style.setProperty("--pad-lip", style.lip);
    el.style.setProperty("--pad-border", style.border);
    el.style.setProperty("--pad-glow", style.glow);
    el.style.setProperty("--pad-text", style.text || "#ffffff");
    if (style.finish) {
      el.dataset.padFinish = style.finish;
    }
    return el;
  },

  createPuzzleBadgeElement(index = 0, themeId = null) {
    const st = LiveVisualTokens.getPuzzleTileStyle(index, themeId);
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

    const glyphMode = String(opts.glyphMode || "athletic").toLowerCase();
    const accentColor = opts.accentColor || color;
    const strokeColor = opts.strokeColor || "rgba(8, 13, 26, 0.88)";

    // Pixel-aligned 18x18 rasterization for Arcade 16-bit crispness
    if (
      glyphMode === "pixel" &&
      !opts._isPixelSubpass &&
      typeof document !== "undefined" &&
      typeof ctx.drawImage === "function"
    ) {
      const grid = 18;
      const pix = document.createElement("canvas");
      pix.width = grid;
      pix.height = grid;
      const pctx = pix.getContext("2d");
      if (pctx) {
        pctx.imageSmoothingEnabled = false;
        LiveVisualTokens.drawGlyph(pctx, glyphName, color, {
          ...opts,
          x: grid / 2,
          y: grid / 2,
          size: grid,
          glyphMode: "athletic",
          strokeColor: "#040613",
          _isPixelSubpass: true
        });
        ctx.save();
        ctx.imageSmoothingEnabled = false;
        ctx.drawImage(pix, cx - size / 2, cy - size / 2, size, size);
        ctx.restore();
        return;
      }
    }

    ctx.save();
    ctx.imageSmoothingEnabled = glyphMode !== "pixel";
    const g = String(glyphName || "triangle").toLowerCase();
    const r = size * 0.36;

    if (glyphMode === "neon") {
      ctx.shadowColor = accentColor;
      ctx.shadowBlur = Math.max(4, size * 0.24);
      ctx.shadowOffsetY = 0;
    } else if (glyphMode === "chalk" || glyphMode === "pixel") {
      ctx.shadowColor = "transparent";
      ctx.shadowBlur = 0;
    } else {
      ctx.shadowColor = "rgba(0, 0, 0, 0.48)";
      ctx.shadowBlur = Math.max(2, size * 0.08);
      ctx.shadowOffsetY = Math.max(1, size * 0.05);
    }

    if (g === "tick" || g === "check") {
      ctx.strokeStyle = glyphMode === "neon" ? accentColor : strokeColor;
      ctx.lineCap = glyphMode === "pixel" ? "square" : "round";
      ctx.lineJoin = glyphMode === "pixel" ? "miter" : "round";
      ctx.lineWidth = Math.max(4.5, size * 0.21);
      ctx.beginPath();
      ctx.moveTo(cx - r * 0.82, cy + r * 0.06);
      ctx.lineTo(cx - r * 0.18, cy + r * 0.72);
      ctx.lineTo(cx + r * 0.88, cy - r * 0.64);
      ctx.stroke();

      if (glyphMode !== "neon") ctx.shadowColor = "transparent";
      ctx.strokeStyle = glyphMode === "neon" ? "#ffffff" : color;
      ctx.lineWidth = Math.max(2.6, size * 0.14);
      ctx.stroke();
      ctx.restore();
      return;
    }

    if (g === "cross") {
      const arm = r * 0.72;
      ctx.strokeStyle = glyphMode === "neon" ? accentColor : strokeColor;
      ctx.lineCap = glyphMode === "pixel" ? "square" : "round";
      ctx.lineWidth = Math.max(4.5, size * 0.21);
      ctx.beginPath();
      ctx.moveTo(cx - arm, cy - arm);
      ctx.lineTo(cx + arm, cy + arm);
      ctx.moveTo(cx + arm, cy - arm);
      ctx.lineTo(cx - arm, cy + arm);
      ctx.stroke();

      if (glyphMode !== "neon") ctx.shadowColor = "transparent";
      ctx.strokeStyle = glyphMode === "neon" ? "#ffffff" : color;
      ctx.lineWidth = Math.max(2.6, size * 0.14);
      ctx.stroke();
      ctx.restore();
      return;
    }

    if (g === "pin") {
      // Teardrop target pin centered with tip at (cx, cy)
      const headR = size * 0.28;
      const headY = cy - headR * 1.45;
      ctx.fillStyle = color;
      ctx.strokeStyle = strokeColor;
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

    let fillStyle = color;
    if (glyphMode === "metallic") {
      const mg = ctx.createLinearGradient(cx, cy - r, cx, cy + r);
      mg.addColorStop(0, "#ffffff");
      mg.addColorStop(0.55, color);
      mg.addColorStop(1, "#d97706");
      fillStyle = mg;
    } else if (glyphMode === "holo") {
      const hg = ctx.createLinearGradient(cx - r, cy - r, cx + r, cy + r);
      hg.addColorStop(0, "#ffffff");
      hg.addColorStop(1, accentColor);
      fillStyle = hg;
    }

    ctx.fillStyle = glyphMode === "neon" ? "rgba(255, 255, 255, 0.2)" : fillStyle;
    ctx.strokeStyle = glyphMode === "neon" ? accentColor : glyphMode === "gloss" ? "#fde68a" : strokeColor;
    ctx.lineWidth = Math.max(2, size * (glyphMode === "neon" ? 0.1 : 0.075));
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

    if (glyphMode === "neon") {
      ctx.shadowColor = "transparent";
      ctx.strokeStyle = "#ffffff";
      ctx.lineWidth = Math.max(1.2, size * 0.045);
      ctx.stroke();
    } else if (glyphMode === "holo" && typeof ctx.clip === "function") {
      ctx.save();
      ctx.clip();
      ctx.fillStyle = "rgba(8, 15, 32, 0.35)";
      ctx.fillRect(cx - r, cy - r * 0.25, r * 2, Math.max(1.2, size * 0.06));
      ctx.fillRect(cx - r, cy + r * 0.22, r * 2, Math.max(1.2, size * 0.06));
      ctx.restore();
    }
    ctx.restore();
  },

  createChoiceEmblemCanvas(themeIdOrItemType, itemTypeOrIndex = 0, indexOrSize = 34, maybeSize = 34) {
    let themeId;
    let itemType;
    let index;
    let size;
    if (KNOWN_ITEM_TYPES.has(String(themeIdOrItemType || "").toLowerCase())) {
      themeId = LiveVisualTokens.getActiveThemeId();
      itemType = themeIdOrItemType;
      index = Number(itemTypeOrIndex) || 0;
      size = Number(indexOrSize) || 34;
    } else {
      themeId = themeIdOrItemType;
      itemType = itemTypeOrIndex;
      index = Number(indexOrSize) || 0;
      size = Number(maybeSize) || 34;
    }
    const style = LiveVisualTokens.getChoiceStyle(themeId, itemType, index);
    const cvs = document.createElement("canvas");
    cvs.className = "live-emblem-canvas";
    cvs.setAttribute("aria-hidden", "true");
    LiveVisualTokens.drawGlyph(cvs, style.glyph, style.glyphColor || "#ffffff", {
      size,
      glyphMode: style.glyphMode,
      accentColor: style.glyphAccent || style.barColor,
      strokeColor: style.glyphStroke
    });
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
  ],
  play: [
    "............",
    "..KK........",
    "..KWWK......",
    "..KWWWK.....",
    "..KWWWWK....",
    "..KWWWWWK...",
    "..KWWWWWK...",
    "..KWWWWK....",
    "..KWWWK.....",
    "..KWWK......",
    "..KK........",
    "............"
  ],
  pencil: [
    "........KK..",
    ".......KPPK.",
    "......KSPPK.",
    ".....KYYKK..",
    "....KYYYK...",
    "...KYYTK....",
    "..KYYTK.....",
    ".KYYTK......",
    ".KWTK.......",
    ".KWK........",
    ".KK.........",
    "............"
  ],
  download: [
    "....KKKK....",
    "....KWWK....",
    "....KWWK....",
    "....KWWK....",
    ".KKKWWWWKKK.",
    ".KCCCCCCCCK.",
    "..KCCCCCCK..",
    "...KCCCCK...",
    "....KKKK....",
    ".KKKKKKKKKK.",
    ".KWWWWWWWWK.",
    ".KKKKKKKKKK."
  ],
  trash: [
    "....KKKK....",
    ".KKKKKKKKKK.",
    ".KWWWWWWWWK.",
    ".KKKKKKKKKK.",
    "..KWWWWWWK..",
    "..KWKWWKWK..",
    "..KWKWWKWK..",
    "..KSKSSKSK..",
    "..KSKSSKSK..",
    "..KSSSSSSK..",
    "..KKKKKKKK..",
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

import { mountLiveThemeBackdrop as mountRawThemeBackdrop } from "./live-themes.js?v=5";

export function mountLiveThemeBackdrop(canvas, getVisualState) {
  let lastSyncedTheme = "";
  const syncedStateGetter = () => {
    const raw = typeof getVisualState === "function" ? getVisualState() : getVisualState;
    const tid = raw && typeof raw === "object" ? String(raw.themeId || "stadium") : String(raw || "stadium");
    if (tid !== lastSyncedTheme) {
      lastSyncedTheme = tid;
      LiveVisualTokens.applyThemeTokens(tid);
    }
    return raw;
  };
  return mountRawThemeBackdrop(canvas, syncedStateGetter);
}

/* =========================================================================
   4. HIGH-CRAFT 2.5D COUNTDOWN GAUGE, ANIMATED BAR CHARTS, WORD CLOUD & PODIUM
   ========================================================================= */

export function renderCountdownBarCanvas(canvas, remainingSec, totalSec, themeId = null) {
  if (!canvas) return;
  const th = String(themeId || LiveVisualTokens.getActiveThemeId() || "stadium").toLowerCase();
  const typo = LiveVisualTokens.getThemeTypography(th);
  const chr = LiveVisualTokens.getThemeChrome(th);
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
  const innerW = Math.max(0, (cssW - 8) * pct);

  // Outer bezel shape per theme
  if (th === "space") {
    drawChamferRectPath(ctx, 1, 1, cssW - 2, cssH - 2, 7);
  } else if (th === "arcade") {
    drawRoundedRectPath(ctx, 1, 1, cssW - 2, cssH - 2, 4);
  } else {
    drawRoundedRectPath(ctx, 1, 1, cssW - 2, cssH - 2, 8);
  }
  ctx.fillStyle = chr.trackBg;
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = urgent ? "#ef4444" : chr.border;
  ctx.stroke();

  if (th === "arcade") {
    // Segmented 16-bit LED blocks
    const blocks = 18;
    const gap = 2;
    const bw = (cssW - 10 - gap * (blocks - 1)) / blocks;
    const litCount = Math.ceil(pct * blocks);
    for (let i = 0; i < blocks; i += 1) {
      const bx = 5 + i * (bw + gap);
      const isLit = i < litCount;
      ctx.fillStyle = isLit
        ? urgent
          ? "#ff1f5a"
          : pct > 0.45
            ? "#00f0ff"
            : "#ffae00"
        : "rgba(30, 41, 59, 0.55)";
      ctx.fillRect(bx, 5, bw, cssH - 10);
      if (isLit) {
        ctx.fillStyle = "rgba(255, 255, 255, 0.32)";
        ctx.fillRect(bx, 5, bw, 3);
      }
    }
  } else if (innerW > 2) {
    ctx.save();
    if (th === "space") {
      drawChamferRectPath(ctx, 4, 4, innerW, cssH - 8, 5);
    } else {
      drawRoundedRectPath(ctx, 4, 4, innerW, cssH - 8, 6);
    }
    const grad = ctx.createLinearGradient(4, 0, cssW - 4, 0);
    if (urgent) {
      grad.addColorStop(0, "#ef4444");
      grad.addColorStop(1, "#f97316");
    } else if (th === "synthwave") {
      grad.addColorStop(0, "#22d3ee");
      grad.addColorStop(0.55, "#f43f5e");
      grad.addColorStop(1, "#fde047");
    } else if (th === "castle") {
      grad.addColorStop(0, "#991b1b");
      grad.addColorStop(0.6, "#d97706");
      grad.addColorStop(1, "#fde047");
    } else if (th === "gameshow") {
      grad.addColorStop(0, "#d97706");
      grad.addColorStop(0.6, "#fbbf24");
      grad.addColorStop(1, "#fef08a");
    } else {
      grad.addColorStop(0, chr.fillA);
      grad.addColorStop(1, chr.fillB);
    }
    ctx.fillStyle = grad;
    ctx.fill();

    if (th === "stadium") {
      ctx.clip();
      ctx.fillStyle = "rgba(255, 255, 255, 0.14)";
      for (let sx = 4; sx < 4 + innerW; sx += 16) {
        ctx.fillRect(sx, 4, 8, cssH - 8);
      }
    } else if (th !== "classroom") {
      ctx.fillStyle = "rgba(255, 255, 255, 0.26)";
      ctx.fillRect(6, 5, Math.max(0, innerW - 4), 2.5);
    }
    ctx.restore();
  }

  // Theme-specific ruler / telemetry ticks along bottom edge
  if (th === "classroom") {
    ctx.fillStyle = "rgba(254, 243, 199, 0.45)";
    for (let tx = 10; tx < cssW - 10; tx += 12) {
      ctx.fillRect(tx, cssH - 7, 1.5, tx % 36 === 10 ? 5 : 3);
    }
  } else if (th === "space") {
    const shift = Math.floor(Date.now() * 0.01) % 14;
    ctx.fillStyle = "rgba(56, 189, 248, 0.55)";
    for (let tx = 10 + shift; tx < cssW - 10; tx += 14) {
      ctx.fillRect(tx, cssH - 5, 4, 2);
    }
  } else if (th === "gameshow") {
    for (let bx = 14; bx < cssW - 10; bx += 22) {
      ctx.fillStyle = "#fef08a";
      ctx.beginPath();
      ctx.arc(bx, 5, 1.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  ctx.fillStyle = "#ffffff";
  ctx.font = `900 13px ${typo.canvasNum}`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.shadowColor = "rgba(0,0,0,0.82)";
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
    themeId = null,
    animate = true
  } = {}
) {
  if (!canvas) return;
  const prevRaf = _barChartAnimByCanvas.get(canvas);
  if (prevRaf) cancelAnimationFrame(prevRaf);

  const th = String(themeId || LiveVisualTokens.getActiveThemeId() || "stadium").toLowerCase();
  const typo = LiveVisualTokens.getThemeTypography(th);
  const chr = LiveVisualTokens.getThemeChrome(th);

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

    // 2.5D layered plaque background matched to active theme
    const bg = ctx.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0, chr.bgTop);
    bg.addColorStop(1, chr.bgBot);
    if (th === "space") {
      drawChamferRectPath(ctx, 2, 2, w - 4, h - 4, 14);
    } else {
      drawRoundedRectPath(ctx, 2, 2, w - 4, h - 4, th === "arcade" ? 8 : 14);
    }
    ctx.fillStyle = bg;
    ctx.fill();
    ctx.lineWidth = th === "classroom" ? 3 : 2;
    ctx.strokeStyle = chr.border;
    ctx.stroke();

    // Specular 1px top highlight
    ctx.fillStyle = "rgba(255, 255, 255, 0.16)";
    ctx.fillRect(18, 3, w - 36, 1);

    if (summaryText) {
      ctx.fillStyle = chr.accent;
      ctx.font = `900 14.5px ${typo.canvasDisplay}`;
      ctx.textAlign = "center";
      ctx.fillText(summaryText, w / 2, 26);
    }

    const maxCount = Math.max(1, ...counts.map((c) => Number(c) || 0));
    const topY = summaryText ? 54 : 38;
    const bottomY = h - 54;
    const maxBarH = bottomY - topY - 14;
    const slotW = (w - 48) / n;

    // Subtle horizontal baseline
    ctx.fillStyle = "rgba(148, 163, 184, 0.28)";
    ctx.fillRect(24, bottomY, w - 48, 2);

    for (let i = 0; i < n; i += 1) {
      const val = Number(counts[i]) || 0;
      const tokenStyle = useTokens ? LiveVisualTokens.getChoiceStyle(th, itemType, i) : null;
      const barW = Math.min(72, Math.max(26, Math.floor(slotW * 0.6)));
      const bx = Math.round(24 + i * slotW + (slotW - barW) / 2);
      const targetH = val === 0 ? 8 : Math.max(12, Math.round((val / maxCount) * maxBarH));
      const barH = Math.max(8, Math.round(targetH * ease));
      const by = bottomY - barH;

      const isCorrect = Array.isArray(correctIndices) ? correctIndices.includes(i) : null;
      const baseCol = tokenStyle
        ? tokenStyle.barColor
        : (Array.isArray(colors) && colors[i % colors.length]) || chr.border;
      const topCol = tokenStyle ? tokenStyle.barCap || tokenStyle.bgTop : chr.accent;

      ctx.save();
      ctx.globalAlpha = isCorrect === false ? 0.34 : 1;

      const bGrad = ctx.createLinearGradient(bx, by, bx, bottomY);
      bGrad.addColorStop(0, topCol);
      bGrad.addColorStop(1, baseCol);
      drawRoundedRectPath(ctx, bx, by, barW, barH, th === "arcade" ? 3 : 7);
      ctx.fillStyle = bGrad;
      ctx.fill();

      // Glossy top cap (skipped for matte classroom finish)
      if (th !== "classroom") {
        ctx.fillStyle = "rgba(255, 255, 255, 0.32)";
        drawRoundedRectPath(ctx, bx + 2, by + 2, barW - 4, Math.min(6, barH * 0.4), 3);
        ctx.fill();
      }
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
      ctx.font = `900 13px ${typo.canvasNum}`;
      const pillW = Math.max(28, Math.ceil(ctx.measureText(numStr).width) + 14);
      const pillX = bx + barW / 2 - pillW / 2;
      const pillY = by - 25;
      drawRoundedRectPath(ctx, pillX, pillY, pillW, 20, 10);
      ctx.fillStyle = isCorrect === true ? "#fde047" : chr.trackBg;
      ctx.fill();
      ctx.strokeStyle = isCorrect === true ? "#ca8a04" : chr.border;
      ctx.lineWidth = 1.5;
      ctx.stroke();

      ctx.fillStyle = isCorrect === true ? "#090d16" : "#ffffff";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(numStr, bx + barW / 2, pillY + 10.5);

      // Token glyph + label under baseline
      if (tokenStyle) {
        LiveVisualTokens.drawGlyph(ctx, tokenStyle.glyph, tokenStyle.glyphColor || "#ffffff", {
          x: bx + barW / 2,
          y: bottomY + 15,
          size: 18,
          glyphMode: tokenStyle.glyphMode,
          accentColor: tokenStyle.glyphAccent || tokenStyle.barColor,
          strokeColor: tokenStyle.glyphStroke
        });
        const shortLbl = String(labels[i] ?? "").slice(0, 13);
        ctx.fillStyle = "#f1f5f9";
        ctx.font = `800 12px ${typo.canvasBody}`;
        ctx.fillText(shortLbl, bx + barW / 2, bottomY + 36);
      } else {
        const shortLbl = String(labels[i] ?? "").slice(0, 14);
        ctx.fillStyle = "#f1f5f9";
        ctx.font = `800 12.5px ${typo.canvasBody}`;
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

export function renderWordCloudCanvas(canvas, words = [], themeId = null) {
  if (!canvas) return;
  const th = String(themeId || LiveVisualTokens.getActiveThemeId() || "stadium").toLowerCase();
  const typo = LiveVisualTokens.getThemeTypography(th);
  const chr = LiveVisualTokens.getThemeChrome(th);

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
  bg.addColorStop(0, chr.bgTop);
  bg.addColorStop(1, chr.bgBot);
  if (th === "space") {
    drawChamferRectPath(ctx, 2, 2, w - 4, h - 4, 14);
  } else {
    drawRoundedRectPath(ctx, 2, 2, w - 4, h - 4, th === "arcade" ? 8 : 14);
  }
  ctx.fillStyle = bg;
  ctx.fill();
  ctx.strokeStyle = chr.border;
  ctx.lineWidth = th === "classroom" ? 3 : 2.5;
  ctx.stroke();

  if (!words.length) {
    ctx.fillStyle = chr.muted;
    ctx.font = `800 17px ${typo.canvasDisplay}`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("WAITING FOR WORD SUBMISSIONS...", w / 2, h / 2);
    return;
  }

  const palette = [chr.accent, chr.fillA, chr.fillB, "#fde047", "#f472b6", "#ffffff"];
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
    ctx.font = `900 ${fontSize}px ${typo.canvasBody}`;
    const label = entry.count > 1 ? `${entry.text} (${entry.count})` : entry.text;
    const tw = Math.ceil(ctx.measureText(label).width);
    const thBox = Math.ceil(fontSize * 1.15);

    for (let step = 0; step < 340; step += 1) {
      const angle = step * 0.42 + idx * 1.1;
      const radius = step * 1.45;
      const cx = w / 2 + Math.cos(angle) * radius * 1.45;
      const cy = h / 2 + Math.sin(angle) * radius * 0.82;
      const candidate = { x: cx - tw / 2, y: cy - thBox / 2, w: tw, h: thBox };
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

export function renderPodiumCanvas(canvas, podiumList = [], themeId = null) {
  if (!canvas) return;
  const th = String(themeId || LiveVisualTokens.getActiveThemeId() || "stadium").toLowerCase();
  const typo = LiveVisualTokens.getThemeTypography(th);
  const chr = LiveVisualTokens.getThemeChrome(th);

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
  bg.addColorStop(0, chr.bgTop);
  bg.addColorStop(1, chr.bgBot);
  if (th === "space") {
    drawChamferRectPath(ctx, 2, 2, w - 4, h - 4, 14);
  } else {
    drawRoundedRectPath(ctx, 2, 2, w - 4, h - 4, th === "arcade" ? 8 : 14);
  }
  ctx.fillStyle = bg;
  ctx.fill();
  ctx.strokeStyle = chr.accent;
  ctx.lineWidth = 2.5;
  ctx.stroke();

  // Ambient foil confetti
  const confettiCols = [chr.accent, chr.fillA, chr.fillB, "#fde047", "#ffffff"];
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

    drawRoundedRectPath(ctx, s.x, by, bw, s.barH, th === "arcade" ? 4 : 8);
    ctx.fillStyle = pGrad;
    ctx.fill();
    ctx.fillStyle = s.top;
    drawRoundedRectPath(ctx, s.x + 2, by + 2, bw - 4, 7, 3);
    ctx.fill();
    ctx.strokeStyle = "#080d1a";
    ctx.lineWidth = 2.5;
    drawRoundedRectPath(ctx, s.x, by, bw, s.barH, th === "arcade" ? 4 : 8);
    ctx.stroke();

    ctx.fillStyle = "#ffffff";
    ctx.font = `900 24px ${typo.canvasNum}`;
    ctx.textAlign = "center";
    ctx.fillText(`#${s.rank}`, s.x + bw / 2, by + 38);

    if (s.player) {
      const name = String(s.player.display_name || "Player").slice(0, 15);
      ctx.fillStyle = "#ffffff";
      ctx.font = `900 15px ${typo.canvasBody}`;
      ctx.fillText(name, s.x + bw / 2, by - 26);

      ctx.fillStyle = chr.accent;
      ctx.font = `900 13px ${typo.canvasNum}`;
      ctx.fillText(`${s.player.score || 0} pts`, s.x + bw / 2, by - 9);

      if (s.player.total_coins) {
        drawRoundedRectPath(ctx, s.x + 12, baseY - 31, bw - 24, 22, 6);
        ctx.fillStyle = "rgba(8, 13, 26, 0.88)";
        ctx.fill();
        ctx.fillStyle = "#86efac";
        ctx.font = `900 11px ${typo.canvasNum}`;
        ctx.fillText(`+${s.player.total_coins}C / +${s.player.total_bonds}B`, s.x + bw / 2, baseY - 17);
      }
    } else {
      ctx.fillStyle = chr.muted;
      ctx.font = `800 13px ${typo.canvasBody}`;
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
    themeId = null,
    onChange = null
  } = {}
) {
  container.innerHTML = "";
  const th = String(themeId || LiveVisualTokens.getActiveThemeId() || "stadium").toLowerCase();
  const typo = LiveVisualTokens.getThemeTypography(th);
  const chr = LiveVisualTokens.getThemeChrome(th);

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

    if (th === "space") {
      drawChamferRectPath(ctx, 2, 2, w - 4, h - 4, 12);
    } else {
      drawRoundedRectPath(ctx, 2, 2, w - 4, h - 4, th === "arcade" ? 6 : 12);
    }
    ctx.fillStyle = chr.bgBot;
    ctx.fill();
    ctx.strokeStyle = chr.border;
    ctx.lineWidth = 2;
    ctx.stroke();

    const unitSuffix = unit ? ` ${unit}` : "";
    ctx.fillStyle = chr.accent;
    ctx.font = `900 19px ${typo.canvasNum}`;
    ctx.textAlign = "center";
    ctx.fillText(`${currentVal}${unitSuffix}`, w / 2, 28);

    // Track groove + step ticks
    drawRoundedRectPath(ctx, trackX, trackY - 8, trackW, 16, 8);
    ctx.fillStyle = chr.trackBg;
    ctx.fill();
    ctx.strokeStyle = chr.border;
    ctx.lineWidth = 2;
    ctx.stroke();

    for (let i = 0; i <= 10; i += 1) {
      const tx = trackX + (i / 10) * trackW;
      ctx.fillStyle = "rgba(148, 163, 184, 0.45)";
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
      fillGrad.addColorStop(0, chr.fillA);
      fillGrad.addColorStop(1, chr.fillB);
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

    ctx.fillStyle = chr.muted;
    ctx.font = `800 12.5px ${typo.canvasNum}`;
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
    themeId = null,
    interactive = true,
    onSelect = null
  } = {}
) {
  container.innerHTML = "";
  const th = String(themeId || LiveVisualTokens.getActiveThemeId() || "stadium").toLowerCase();
  const typo = LiveVisualTokens.getThemeTypography(th);
  const chr = LiveVisualTokens.getThemeChrome(th);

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
  cvs.style.borderRadius = th === "arcade" ? "6px" : "11px";
  cvs.style.border = `2.5px solid ${chr.border}`;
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
      ctx.font = `900 11.5px ${typo.canvasBody}`;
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
    ctx.fillStyle = chr.trackBg;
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
      ctx.fillStyle = chr.muted;
      ctx.font = `800 14.5px ${typo.canvasDisplay}`;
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
