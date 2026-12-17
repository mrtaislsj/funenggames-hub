// Mode 33: Ant Colony Picnic Heist — HD-2D 32-Bit Macro Grass & Checkered Blanket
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
  return {
    id: "ant_picnic",
    name: "Ant Colony Picnic Heist",
    engine: "ENGINE_D_PIXEL_HD2D",
    fallbackEngine: "ENGINE_D_PIXEL_HD2D",
    pipeline: "PIXEL_HD2D",
    readabilitySurface: "warm-parchment",
    primary: "#d9264e",
    accent: "#8cf0b6",

    onEvent(ev, stage) {
      if (ev.type === "ant_march") stage.audio?.play("ant_marimba");
      else if (ev.type === "picnic_slice_stored") {
        stage.audio?.play("victory_climax");
        stage.vfx.burstConfetti(398, 178, 22);
        stage.vfx.spawnCallout(398, 140, `SLICE #${ev.slices_hauled}!`, { color: "#faf0a6" });
      } else if (ev.type === "ant_crumb_scatter") {
        stage.audio?.play("sneaker_thump");
        stage.vfx.addTrauma(0.32);
        stage.vfx.burstDebris(220, 174, 12, { color: "#fae3b4", groundY: 196 });
      }
    },

    step({ dt, vfx, W, H }) {
      if (Math.random() < dt * 8) vfx.spawnWeather(W, H, "motes", 1, { color: "#faf0a6" });
    },

    renderLayer0({ ctx, W, H, tension }) {
      drawBayerBackdrop(ctx, W, H, BIOME_PALETTES.sky_sanctuary.sky, tension);
    },
    renderLayer1({ ctx, W, time }) {
      const sway = Math.round(Math.sin(time * 1.8) * 3);
      for (let x = 10; x < W; x += 26) {
        const gh = 84 + ((x * 13) % 58);
        ctx.fillStyle = (x / 26) % 2 === 0 ? "#246b4b" : "#369663";
        ctx.fillRect(x + sway, 176 - gh, 9, gh);
        ctx.fillStyle = "#8cf0b6";
        ctx.fillRect(x + sway, 176 - gh, 2, gh);
      }
    },
    renderLayer2({ ctx }) {
      fillTiledRect(ctx, "wood_grain", 26, 108, 86, 68, { topTrim: "#fae3b4", borderInk: true });
    },
    renderLayer3({ ctx, H }) {
      drawBayerLightCone(ctx, 180, 0, 230, H, 36, 140, "#faf0a6", 0.14);
    },
    renderLayer4({ ctx, modeState, time }) {
      const danger = clampNum(modeState.shadow_close, 0, 100, 25);
      const sx = Math.round(210 + Math.sin(time * 1.7) * 70);
      const sw = 44 + Math.round(danger * 0.55);
      ctx.fillStyle = "rgba(13, 11, 28, 0.34)";
      ctx.fillRect(sx - Math.round(sw * 0.5), 186, sw, 10);
    },
    renderLayer5({ ctx, W, H }) {
      for (let y = 176; y < H; y += 16) {
        for (let x = 0; x < W; x += 16) {
          const even = (x / 16 + y / 16) % 2 === 0;
          ctx.fillStyle = even ? "#d9264e" : "#fbf4e0";
          ctx.fillRect(x, y, 16, 16);
        }
      }
      fillTiledRect(ctx, "sandy_dune", 374, 166, 66, 26, { topTrim: "#c77d46", borderInk: true });
      ctx.fillStyle = "#151329";
      ctx.fillRect(394, 174, 26, 18);
    },
    renderLayer6() {},
    renderLayer7({ ctx, glowCtx, modeState, time }) {
      const prog = clampNum(modeState.food_progress, 0, 100, 62);
      const fx = Math.round(124 + (prog / 100) * 246);
      const bob = Math.floor(time * 10) % 2;

      const sy = 152 - bob;
      ctx.fillStyle = "#151329";
      ctx.fillRect(fx - 25, sy - 21, 50, 28);
      ctx.fillStyle = "#fae3b4";
      ctx.fillRect(fx - 24, sy - 14, 48, 20);
      ctx.fillStyle = "#fbf4e0";
      ctx.fillRect(fx - 24, sy - 20, 48, 6);
      ctx.fillRect(fx - 24, sy - 6, 48, 4);
      ctx.fillStyle = "#d9264e";
      ctx.fillRect(fx - 7, sy - 30, 14, 10);
      ctx.fillStyle = "#8cf0b6";
      ctx.fillRect(fx - 4, sy - 32, 8, 2);

      const legShift = Math.floor(time * 14) % 2;
      for (let a = -3; a <= 3; a += 1) {
        const ax = fx + a * 9;
        const ay = 180;
        ctx.fillStyle = "#2b1620";
        ctx.fillRect(ax - 3, ay - 3, 3, 3);
        ctx.fillRect(ax, ay - 4, 3, 3);
        ctx.fillRect(ax + 3, ay - 5, 3, 3);
        ctx.fillStyle = "#120f24";
        ctx.fillRect(ax - 2 + legShift, ay, 1, 3);
        ctx.fillRect(ax + 2 - legShift, ay, 1, 3);
      }

      drawDiegeticBar(ctx, glowCtx, {
        x: 76,
        y: 244,
        w: 328,
        h: 13,
        ratio: prog / 100,
        colorA: "#d9264e",
        colorB: "#faf0a6",
        label: `HAUL ${prog}%`,
        valueText: `CAKES ${modeState.slices_hauled || 0}/${modeState.target_slices || 5}`
      });
    },
    renderLayer8({ ctx, W, H, time }) {
      drawForegroundFrame(ctx, W, H, time, "ferns");
    },
    renderLayer9({ setAmbient, addLight }) {
      setAmbient("#14261c", 0.14);
      addLight(230, 130, 130, "#faf0a6", 0.72, 0.03);
    }
  };
}
