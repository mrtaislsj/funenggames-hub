// Multiplayer Preset 3: Crystal Cavern Gold Rush (mp_gold_rush) — Dedicated GPU 2D Module
// Primary Engine: ENGINE_B_PIXI_GPU2D (PixiJS v8 + Native WebGL2 2,600-Particle Bioluminescent Gem Batcher)
// Fallback / Preview: ENGINE_E_CANVAS_ART (NEON_HYPER_ARCADE)
// Readability Surface: dark-frosted
// Strictly ZERO SVGs, ZERO Unicode emojis, and ZERO pure #000000/#FFFFFF shading.

import {
  createGoldRushArena,
  createMpGoldRushSceneRenderer
} from "../arena-gold-rush.js?v=5";

export function createMode() {
  const base = createMpGoldRushSceneRenderer();
  return {
    ...base,
    id: "mp_gold_rush",
    name: "Crystal Cavern Gold Rush",
    engine: "ENGINE_B_PIXI_GPU2D",
    fallbackEngine: "ENGINE_E_CANVAS_ART",
    pipeline: "NEON_HYPER_ARCADE",
    readabilitySurface: "dark-frosted",
    primary: "#a855f7",
    accent: "#fad02c"
  };
}

export { createGoldRushArena };
export default createMode;
