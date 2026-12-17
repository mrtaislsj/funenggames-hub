// Multiplayer Preset 1: OSRS Dragon & Titan Raid (mp_boss_raid) — Dedicated Module
// Primary Engine: ENGINE_D_PIXEL_HD2D (32-Bit Integer Pixel Buffer)
// Readability Surface: dark-frosted
// Strictly ZERO SVGs, ZERO Unicode emojis, and ZERO pure #000000/#FFFFFF shading.

import {
  createBossRaidArena,
  createMpBossRaidSceneRenderer
} from "../arena-boss-raid.js?v=5";

export function createMode() {
  const base = createMpBossRaidSceneRenderer();
  return {
    ...base,
    id: "mp_boss_raid",
    name: "OSRS Dragon & Titan Raid",
    engine: "ENGINE_D_PIXEL_HD2D",
    fallbackEngine: "ENGINE_D_PIXEL_HD2D",
    pipeline: "PIXEL_HD2D",
    readabilitySurface: "dark-frosted",
    primary: "#d9264e",
    accent: "#f7c631"
  };
}

export { createBossRaidArena };
export default createMode;
