// Multiplayer Preset 4: Four-Banner Kingdom Siege (mp_territory) — Dedicated Artistic Gouache Module
// Primary Engine: ENGINE_E_CANVAS_ART (High-DPI Cold-Press Watercolor & Gouache Canvas 2D)
// Readability Surface: warm-parchment
// Strictly ZERO SVGs, ZERO Unicode emojis, and ZERO pure #000000/#FFFFFF shading.

import {
  createMpTerritorySceneRenderer,
  createTerritoryArena
} from "../arena-territory.js?v=5";

export function createMode() {
  const base = createMpTerritorySceneRenderer();
  return {
    ...base,
    id: "mp_territory",
    name: "Four-Banner Kingdom Siege",
    engine: "ENGINE_E_CANVAS_ART",
    fallbackEngine: "ENGINE_E_CANVAS_ART",
    pipeline: "PAINTERLY_STORYBOOK",
    readabilitySurface: "warm-parchment",
    primary: "#c9384a",
    accent: "#d49024"
  };
}

export { createTerritoryArena };
export default createMode;
