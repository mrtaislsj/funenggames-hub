// Mode 38: Neon Turf — HD-2D 32-Bit City-Grid Territory Hex War
// Primary Engine: ENGINE_D_PIXEL_HD2D (480x270 / 480x360 Integer Pixel Buffer + Bayer Dithering)
// Fallback / Preview: ENGINE_D_PIXEL_HD2D (PIXEL_HD2D)
// Readability Surface: dark-frosted
// Strictly ZERO SVGs, ZERO Unicode emojis, and ZERO pure #000000/#FFFFFF shading.

import {
  BIOME_PALETTES,
  drawBayerBackdrop,
  drawBayerLightCone,
  drawPixelMountainRidge,
  fillTiledRect
} from "../../live-pixel-atlas.js?v=4";
import {
  drawDiegeticBar,
  drawForegroundFrame
} from "../../live-stage.js?v=6";

export function createMode() {
  const TEAM_COLS = { A: "#d9264e", B: "#3c84f5", C: "#f7c631", D: "#1fb879" };

  return {
    id: "neon_turf",
    name: "Neon Turf",
    engine: "ENGINE_D_PIXEL_HD2D",
    fallbackEngine: "ENGINE_D_PIXEL_HD2D",
    pipeline: "PIXEL_HD2D",
    readabilitySurface: "dark-frosted",
    primary: "#d9264e",
    accent: "#3c84f5",

    onEvent(ev, stage) {
      if (ev.type === "turf_hex_claimed") {
        stage.audio?.play("tile_capture");
        stage.vfx.spawnShockwave(240, 148, { color: TEAM_COLS[ev.team] || "#8cf2ff", endSize: 64 });
      }
    },
    step({ dt, vfx, W, H }) {
      if (Math.random() < dt * 7) vfx.spawnWeather(W, H, "motes", 1, { color: "#8cf2ff" });
    },
    renderLayer0({ ctx, W, H, tension }) {
      drawBayerBackdrop(ctx, W, H, BIOME_PALETTES.cyber_vault.sky, tension);
    },
    renderLayer1({ ctx, W, time }) {
      drawPixelMountainRidge(ctx, W, 112, 34, 2.2, "#141838", "#273066", time * 0.8);
    },
    renderLayer2({ ctx, W }) {
      for (let x = 18; x < W; x += 42) {
        const bh = 22 + ((x * 13) % 36);
        fillTiledRect(ctx, "corrugated_hangar", x, 114 - bh, 24, bh, { topTrim: "#8cf2ff", borderInk: true });
      }
    },
    renderLayer3({ ctx, H }) {
      drawBayerLightCone(ctx, 120, 0, 160, H, 16, 68, "#ff7a8a", 0.11);
      drawBayerLightCone(ctx, 360, 0, 320, H, 16, 68, "#8cf2ff", 0.11);
    },
    renderLayer4({ ctx, time }) {
      const bob = Math.round(Math.sin(time * 3) * 3);
      fillTiledRect(ctx, "riveted_steel", 42, 82 + bob, 18, 8, { topTrim: "#ff7a8a", borderInk: true });
      fillTiledRect(ctx, "riveted_steel", 420, 82 - bob, 18, 8, { topTrim: "#8cf2ff", borderInk: true });
    },
    renderLayer5({ ctx, modeState, time }) {
      const grid = Array.isArray(modeState.turf_grid) && modeState.turf_grid.length === 16
        ? modeState.turf_grid
        : ["A", "A", "", "B", "A", "A", "B", "B", "", "C", "B", "", "C", "C", "", "D"];

      for (let r = 0; r < 4; r += 1) {
        for (let c = 0; c < 4; c += 1) {
          const idx = r * 4 + c;
          const owner = grid[idx];
          const tx = 132 + c * 54 + (r % 2) * 8;
          const ty = 118 + r * 28;
          const col = TEAM_COLS[owner] || "#283254";
          ctx.fillStyle = "#100e22";
          ctx.fillRect(tx - 1, ty - 1, 46, 22);
          ctx.fillStyle = col;
          ctx.fillRect(tx, ty, 44, 20);
          ctx.fillStyle = owner ? "#fbf4e0" : "#4a5678";
          ctx.fillRect(tx + 2, ty + 1, 40, 2);
          if (owner && (idx + Math.floor(time * 5)) % 4 === 0) {
            ctx.fillStyle = "#faf0a6";
            ctx.fillRect(tx + 19, ty + 8, 6, 4);
          }
        }
      }
    },
    renderLayer6({ drawScanlineReflection }) {
      drawScanlineReflection(230, 14, 0.22, 1.0, (rCtx) => {
        rCtx.fillStyle = "#8cf2ff";
        rCtx.fillRect(140, 208, 200, 14);
      });
    },
    renderLayer7({ ctx, glowCtx, modeState }) {
      const grid = Array.isArray(modeState.turf_grid) ? modeState.turf_grid : [];
      const aCnt = grid.filter((x) => x === "A").length || 5;
      const bCnt = grid.filter((x) => x === "B").length || 4;
      drawDiegeticBar(ctx, glowCtx, {
        x: 84,
        y: 244,
        w: 312,
        h: 13,
        ratio: aCnt / Math.max(1, aCnt + bCnt),
        colorA: "#d9264e",
        colorB: "#3c84f5",
        label: `CRIMSON ${aCnt} HEX`,
        valueText: `CYAN ${bCnt} HEX`
      });
    },
    renderLayer8({ ctx, W, H, time }) {
      drawForegroundFrame(ctx, W, H, time, "girders");
    },
    renderLayer9({ setAmbient, addLight }) {
      setAmbient("#0d1026", 0.24);
      addLight(240, 168, 120, "#8cf2ff", 0.72, 0.05);
    }
  };
}
