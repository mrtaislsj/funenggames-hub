// StageRenderKit — Hue-Shifted 48-64 Color Palettes & Chromatic Shading Ramps
// Strictly ZERO pure #000000 or #FFFFFF shading ramps, ZERO SVG, ZERO Unicode emojis.

function hexToRgb(hex) {
  const clean = String(hex || "#141229").replace("#", "");
  const full = clean.length === 3
    ? clean[0] + clean[0] + clean[1] + clean[1] + clean[2] + clean[2]
    : clean.padEnd(6, "0");
  const num = parseInt(full.slice(0, 6), 16) || 0x141229;
  return {
    r: (num >> 16) & 255,
    g: (num >> 8) & 255,
    b: num & 255
  };
}

function clampChannel(v) {
  // Never hit pure 0 (#000000) or pure 255 (#FFFFFF) on all channels
  return Math.max(8, Math.min(252, Math.round(v)));
}

export function clamp(v, lo = 0, hi = 1) {
  const n = Number(v);
  if (!Number.isFinite(n)) return lo;
  return Math.max(lo, Math.min(hi, n));
}

export function rgbToSafeHex(r, g, b) {
  const sr = clampChannel(r).toString(16).padStart(2, "0");
  const sg = clampChannel(g).toString(16).padStart(2, "0");
  const sb = clampChannel(b).toString(16).padStart(2, "0");
  return `#${sr}${sg}${sb}`;
}

export function lerpHex(hexA, hexB, t = 0.5) {
  const k = Math.max(0, Math.min(1, Number(t) || 0));
  const a = hexToRgb(hexA);
  const b = hexToRgb(hexB);
  return rgbToSafeHex(
    a.r + (b.r - a.r) * k,
    a.g + (b.g - a.g) * k,
    a.b + (b.b - a.b) * k
  );
}

export function hexAlpha(hex, alpha = 1) {
  const c = hexToRgb(hex);
  const a = Math.max(0, Math.min(1, Number(alpha) || 0));
  return `rgba(${clampChannel(c.r)}, ${clampChannel(c.g)}, ${clampChannel(c.b)}, ${a.toFixed(3)})`;
}

/**
 * Generates a deterministic 56-color hue-shifted ramp set for any pipeline/biome:
 * cool indigo/plum/teal shadows -> rich midtones -> warm cream/amber/ice-cyan highlights.
 */
function buildMasterPalette(spec) {
  const swatches = [];
  const pairs = [
    [spec.ink, spec.shadow],
    [spec.shadow, spec.deepMid],
    [spec.deepMid, spec.primary],
    [spec.primary, spec.primaryLit],
    [spec.shadow, spec.secondary],
    [spec.secondary, spec.secondaryLit],
    [spec.deepMid, spec.accent],
    [spec.accent, spec.cream]
  ];
  for (let p = 0; p < pairs.length; p += 1) {
    const [c0, c1] = pairs[p];
    for (let s = 0; s < 7; s += 1) {
      swatches.push(lerpHex(c0, c1, s / 6));
    }
  }
  return Object.freeze({
    ...spec,
    swatches: Object.freeze(swatches) // 56 hue-shifted colors
  });
}

export const PIPELINE_PALETTES = Object.freeze({
  PIXEL_HD2D: buildMasterPalette({
    ink: "#0d0b1c",
    shadow: "#1a1736",
    deepMid: "#2c2b54",
    primary: "#3c84f5",
    primaryLit: "#8cf2ff",
    secondary: "#d9264e",
    secondaryLit: "#ff8ca3",
    accent: "#f7c631",
    cream: "#fdf6e2",
    skyTop: "#120f2b",
    skyMid: "#232a5c",
    skyHorizon: "#4b4e8a",
    skyUrgent: "#4a1428",
    ambient: "#120e26"
  }),

  PAINTERLY_STORYBOOK: buildMasterPalette({
    ink: "#231c33",
    shadow: "#373154",
    deepMid: "#4f5d75",
    primary: "#3f8f7b",
    primaryLit: "#9de0be",
    secondary: "#d96b43",
    secondaryLit: "#f7b977",
    accent: "#f2c14e",
    cream: "#fcf4dc",
    skyTop: "#364675",
    skyMid: "#7d6b91",
    skyHorizon: "#f2b880",
    skyUrgent: "#7a3246",
    ambient: "#241934"
  }),

  PAPERCRAFT_SHADOWTHEATER: buildMasterPalette({
    ink: "#1e1526",
    shadow: "#362238",
    deepMid: "#5c3345",
    primary: "#c94a38",
    primaryLit: "#f29f67",
    secondary: "#2d7a78",
    secondaryLit: "#7fd1be",
    accent: "#e8b44c",
    cream: "#faeed7",
    skyTop: "#24172b",
    skyMid: "#4d2a3d",
    skyHorizon: "#b86b43",
    skyUrgent: "#631d2c",
    ambient: "#1f1324"
  }),

  BRUSHED_TACTILE_DIORAMA: buildMasterPalette({
    ink: "#141829",
    shadow: "#222942",
    deepMid: "#394666",
    primary: "#c98a32",
    primaryLit: "#f7d47c",
    secondary: "#2b7de0",
    secondaryLit: "#7cc6ff",
    accent: "#e84a5f",
    cream: "#faf3e3",
    skyTop: "#161c30",
    skyMid: "#273352",
    skyHorizon: "#47597d",
    skyUrgent: "#4d1a2c",
    ambient: "#14182b"
  }),

  CINEMATIC_NOIR_VOLUMETRIC: buildMasterPalette({
    ink: "#0a0e1a",
    shadow: "#121c30",
    deepMid: "#1d304d",
    primary: "#20a4c9",
    primaryLit: "#9ef2ff",
    secondary: "#d9385a",
    secondaryLit: "#ff859d",
    accent: "#f2b644",
    cream: "#eef8fc",
    skyTop: "#0b101f",
    skyMid: "#13223b",
    skyHorizon: "#233f63",
    skyUrgent: "#3b1024",
    ambient: "#0a0f1f"
  }),

  NEON_HYPER_ARCADE: buildMasterPalette({
    ink: "#0b091e",
    shadow: "#171338",
    deepMid: "#2a1f5c",
    primary: "#14c2e8",
    primaryLit: "#9bf8ff",
    secondary: "#f02e7e",
    secondaryLit: "#ff8ec4",
    accent: "#fad02c",
    cream: "#f2f8fd",
    skyTop: "#0c0921",
    skyMid: "#1e164a",
    skyHorizon: "#3f2473",
    skyUrgent: "#4f1038",
    ambient: "#0d0924"
  })
});

export function getPipelinePalette(pipelineId) {
  return PIPELINE_PALETTES[pipelineId] || PIPELINE_PALETTES.NEON_HYPER_ARCADE;
}
