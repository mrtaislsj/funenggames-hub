// Mode 43: Pixel Mosaic — HD-2D 32-Bit Wooden Studio Easel & Mystery Crest Unveiling
// Primary Engine: ENGINE_D_PIXEL_HD2D (480x270 / 480x360 Integer Pixel Buffer + Bayer Dithering)
// Fallback / Preview: ENGINE_D_PIXEL_HD2D (PIXEL_HD2D)
// Readability Surface: warm-parchment
// Strictly ZERO SVGs, ZERO Unicode emojis, and ZERO pure #000000/#FFFFFF shading.

import {
  BIOME_PALETTES,
  drawBayerBackdrop,
  drawBayerLightCone,
  fillTiledRect
} from "../../live-pixel-atlas.js?v=4";
import {
  drawDiegeticBar,
  drawForegroundFrame
} from "../../live-stage.js?v=6";

function clampNum(val, lo, hi, fallback) {
  const n = Number(val);
  return Number.isFinite(n) ? Math.max(lo, Math.min(hi, n)) : fallback;
}

export function createMode() {
  const ART = [
    "22444422",
    "24555542",
    "45155154",
    "45533554",
    "24533542",
    "22455422",
    "11244211",
    "11122111"
  ];
  const PAL = { "1": "#1f4bc4", "2": "#d9264e", "3": "#8cf2ff", "4": "#f78e2c", "5": "#faf0a6" };

  return {
    id: "pixel_mosaic",
    name: "Pixel Mosaic",
    engine: "ENGINE_D_PIXEL_HD2D",
    fallbackEngine: "ENGINE_D_PIXEL_HD2D",
    pipeline: "PIXEL_HD2D",
    readabilitySurface: "warm-parchment",
    primary: "#3c84f5",
    accent: "#f7c631",

    onEvent(ev, stage) {
      if (ev.type === "mosaic_tile_pop") {
        stage.audio?.play("correct_chime");
        stage.vfx.burstConfetti(240, 126, 12);
      }
    },
    step({ dt, vfx, W, H }) {
      if (Math.random() < dt * 6) vfx.spawnWeather(W, H, "motes", 1, { color: "#faf0a6" });
    },
    renderLayer0({ ctx, W, H, tension }) {
      drawBayerBackdrop(ctx, W, H, BIOME_PALETTES.alchemist.sky, tension);
    },
    renderLayer1({ ctx, W }) {
      fillTiledRect(ctx, "dark_timber", 18, 24, W - 36, 184, { borderInk: true });
    },
    renderLayer2({ ctx }) {
      fillTiledRect(ctx, "wood_grain", 160, 26, 160, 174, { topTrim: "#f7c631", borderInk: true });
    },
    renderLayer3({ ctx, H }) {
      drawBayerLightCone(ctx, 240, 0, 240, H, 32, 150, "#faf0a6", 0.14);
    },
    renderLayer4() {},
    renderLayer5({ ctx, W, H }) {
      fillTiledRect(ctx, "marble_tile", 0, 206, W, H - 206, { topTrim: "#fbf4e0", borderInk: true });
    },
    renderLayer6() {},
    renderLayer7({ ctx, glowCtx, modeState, time }) {
      const rev = clampNum(modeState.mosaic_revealed, 0, 1, 0.65);
      const revealedTiles = Math.round(rev * 64);

      for (let r = 0; r < 8; r += 1) {
        for (let c = 0; c < 8; c += 1) {
          const idx = ((r * 8 + c) * 19) % 64;
          const x = 176 + c * 16;
          const y = 44 + r * 16;
          if (idx < revealedTiles) {
            ctx.fillStyle = PAL[ART[r][c]] || "#3c84f5";
            ctx.fillRect(x, y, 15, 15);
          } else {
            ctx.fillStyle = (r + c + Math.floor(time * 3)) % 2 === 0 ? "#282c54" : "#3a4073";
            ctx.fillRect(x, y, 15, 15);
            ctx.fillStyle = "#8cf2ff";
            ctx.fillRect(x + 6, y + 6, 3, 3);
          }
        }
      }

      drawDiegeticBar(ctx, glowCtx, {
        x: 96,
        y: 244,
        w: 288,
        h: 13,
        ratio: rev,
        colorA: "#3c84f5",
        colorB: "#faf0a6",
        label: "MYSTERY MOSAIC",
        valueText: `${Math.round(rev * 100)}% UNVEILED`
      });
    },
    renderLayer8({ ctx, W, H, time }) {
      drawForegroundFrame(ctx, W, H, time, "pillars");
    },
    renderLayer9({ setAmbient, addLight }) {
      setAmbient("#141026", 0.18);
      addLight(240, 112, 110, "#faf0a6", 0.78, 0.04);
    }
  };
}
