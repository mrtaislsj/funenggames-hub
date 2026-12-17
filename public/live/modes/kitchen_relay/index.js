// Mode 50: Kitchen Relay — HD-2D 32-Bit Conveyor-Belt Diner Squads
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
  const ING_COLORS = ["#f7c631", "#9e5527", "#faf0a6", "#d9264e"];

  return {
    id: "kitchen_relay",
    name: "Kitchen Relay",
    engine: "ENGINE_D_PIXEL_HD2D",
    fallbackEngine: "ENGINE_D_PIXEL_HD2D",
    pipeline: "PIXEL_HD2D",
    readabilitySurface: "warm-parchment",
    primary: "#d9264e",
    accent: "#f7c631",

    onEvent(ev, stage) {
      if (ev.type === "ingredient_stacked") stage.audio?.play("broth_sizzle");
      else if (ev.type === "dish_plated") {
        stage.audio?.play("register_ding");
        stage.vfx.burstConfetti(240, 152, 20);
      } else if (ev.type === "kitchen_soot") {
        stage.audio?.play("penalty");
        stage.vfx.burstSmoke(240, 162, 14, { color: "#232642", size: 6 });
      }
    },
    step({ dt, vfx }) {
      if (Math.random() < dt * 7) vfx.burstSmoke(240, 152, 1, { color: "#fbf4e0", size: 3, vy: -22 });
    },
    renderLayer0({ ctx, W, H, tension }) {
      drawBayerBackdrop(ctx, W, H, BIOME_PALETTES.tokyo_arcade.sky, tension);
    },
    renderLayer1({ ctx, W }) {
      for (let y = 32; y < 166; y += 16) {
        for (let x = 20; x < W - 20; x += 16) {
          ctx.fillStyle = (x / 16 + y / 16) % 2 === 0 ? "#243254" : "#364a78";
          ctx.fillRect(x, y, 16, 16);
        }
      }
    },
    renderLayer2({ ctx }) {
      fillTiledRect(ctx, "dark_timber", 96, 22, 288, 34, { topTrim: "#f7c631", borderInk: true });
      ING_COLORS.forEach((col, i) => {
        ctx.fillStyle = col;
        ctx.fillRect(128 + i * 62, 33, 36, 12);
      });
    },
    renderLayer3({ ctx, H }) {
      drawBayerLightCone(ctx, 160, 56, 160, H, 18, 72, "#faf0a6", 0.12);
      drawBayerLightCone(ctx, 320, 56, 320, H, 18, 72, "#faf0a6", 0.12);
    },
    renderLayer4() {},
    renderLayer5({ ctx, W, H, time }) {
      fillTiledRect(ctx, "riveted_steel", 18, 178, W - 36, 16, { topTrim: "#8cf2ff", borderInk: true });
      const off = Math.floor(time * 28) % 16;
      ctx.fillStyle = "#151329";
      for (let x = 22 + off; x < W - 24; x += 16) {
        ctx.fillRect(x, 182, 3, 8);
      }
      fillTiledRect(ctx, "dark_timber", 18, 194, W - 36, H - 194, { borderInk: true });
    },
    renderLayer6() {},
    renderLayer7({ ctx, glowCtx, modeState }) {
      const stepA = clampNum(modeState.step_by_team?.A, 0, 4, 3);
      const stepB = clampNum(modeState.step_by_team?.B, 0, 4, 2);

      const drawBurgerPlate = (cx, steps) => {
        ctx.fillStyle = "#fbf4e0";
        ctx.fillRect(cx - 24, 172, 48, 6);
        for (let s = 0; s < Math.max(1, steps); s += 1) {
          ctx.fillStyle = ING_COLORS[s % 4];
          ctx.fillRect(cx - 18, 164 - s * 7, 36, 6);
        }
      };

      drawBurgerPlate(160, stepA);
      drawBurgerPlate(320, stepB);

      const dA = Number(modeState.dishes_by_team?.A) || 0;
      const dB = Number(modeState.dishes_by_team?.B) || 0;
      drawDiegeticBar(ctx, glowCtx, {
        x: 76,
        y: 244,
        w: 328,
        h: 13,
        ratio: 0.65,
        colorA: "#d9264e",
        colorB: "#3c84f5",
        label: `RED DINER: ${dA} PLATED`,
        valueText: `BLUE DINER: ${dB} PLATED`
      });
    },
    renderLayer8({ ctx, W, H, time }) {
      drawForegroundFrame(ctx, W, H, time, "pillars");
    },
    renderLayer9({ setAmbient, addLight }) {
      setAmbient("#141229", 0.18);
      addLight(160, 152, 76, "#faf0a6", 0.72, 0.04);
      addLight(320, 152, 76, "#faf0a6", 0.72, 0.04);
    }
  };
}
