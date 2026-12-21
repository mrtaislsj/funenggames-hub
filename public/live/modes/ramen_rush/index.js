// Mode 14: Ramen Rush — Rainy Kowloon-Tokyo Yatai Alley (HD-2D 32-Bit Pixel Diorama)
// Primary Engine: ENGINE_D_PIXEL_HD2D
// Readability Surface: dark-frosted
// Strictly ZERO SVGs, ZERO Unicode emojis, and ZERO pure #000000/#FFFFFF shading.

import {
  BIOME_PALETTES,
  drawBayerBackdrop,
  drawBayerLightCone,
  drawPixelSprite,
  fillTiledRect
} from "../../live-pixel-atlas.js?v=4";
import {
  drawDiegeticBar,
  drawForegroundFrame
} from "../../live-stage.js?v=7";

export function createMode() {
  return {
    id: "ramen_rush",
    name: "Ramen Rush",
    engine: "ENGINE_D_PIXEL_HD2D",
    fallbackEngine: "ENGINE_D_PIXEL_HD2D",
    pipeline: "PIXEL_HD2D",
    readabilitySurface: "dark-frosted",
    primary: "#f78e2c",
    accent: "#f7c631",

    onEvent(ev, stage) {
      if (ev.type === "ramen_ingredient") {
        stage.audio?.play("broth_sizzle");
        stage.vfx.burstSmoke(240, 156, 6, { color: "#fdf6e2", vy: -30, size: 4 });
      } else if (ev.type === "ramen_bowl_served") {
        stage.audio?.play("register_ding");
        stage.vfx.burstConfetti(240, 152, 20);
        stage.vfx.spawnCallout(240, 118, `BOWL #${ev.tickets_cleared}!`, { color: "#fff0a6" });
      } else if (ev.type === "ramen_golden_tip") {
        stage.audio?.play("register_ding");
        stage.vfx.heavyImpact(392, 160, "#f7c631", 0.9, 188);
        stage.vfx.spawnCallout(392, 122, "+5s GOLDEN TIP!", { color: "#fff0a6" });
      } else if (ev.type === "ramen_burned") {
        stage.audio?.play("penalty");
        stage.vfx.burstSmoke(240, 156, 14, { color: "#232642", size: 7 });
      } else if (ev.type === "topping_flung") {
        stage?.audio?.play?.(ev.exact ? "wood_clack" : "bubble_pop");
      } else if (ev.type === "counter_wiped") {
        stage?.audio?.play?.("broth_sizzle");
      }
    },
    step({ dt, vfx, W, H }) {
      if (Math.random() < dt * 10) {
        vfx.burstSmoke(232 + Math.random() * 16, 156, 1, { color: "#fdf6e2", size: 3, vy: -22 });
      }
      if (Math.random() < dt * 12) {
        vfx.spawnWeather(W, H, "rain", 1, { groundY: 184 });
      }
    },
    renderLayer0({ ctx, W, H, tension }) {
      drawBayerBackdrop(ctx, W, H, BIOME_PALETTES.izakaya_alley.sky, tension);
    },
    renderLayer1({ ctx, W }) {
      fillTiledRect(ctx, "dark_timber", 0, 26, W, 166);
    },
    renderLayer2({ ctx, W }) {
      for (let i = 0; i < 6; i += 1) {
        fillTiledRect(ctx, "velvet_curtain", 28 + i * 74, 18, 56, 36, { borderInk: true });
      }
      fillTiledRect(ctx, "wood_grain", 0, 82, W, 6, { borderInk: true });
    },
    renderLayer3({ ctx, H }) {
      for (let i = 0; i < 4; i += 1) {
        drawBayerLightCone(ctx, 78 + i * 108, 48, 78 + i * 108, H, 14, 68, "#ffd18c", 0.13);
      }
    },
    renderLayer4({ ctx, time, modeState }) {
      for (let i = 0; i < 4; i += 1) {
        const lx = 78 + i * 108;
        const ly = 54 + Math.round(Math.sin(time * 2.2 + i) * 2);
        ctx.fillStyle = "#d9264e";
        ctx.fillRect(lx - 8, ly - 10, 16, 20);
        ctx.fillStyle = "#fff0a6";
        ctx.fillRect(lx - 5, ly - 6, 10, 12);
      }

      const totalTix = Math.max(8, Number(modeState.target_tickets ?? modeState.ticket_target) || 8);
      const cleared = Number(modeState.tickets_cleared) || 0;
      for (let t = 0; t < totalTix; t += 1) {
        const tx = 48 + t * 40;
        ctx.fillStyle = t < cleared ? "#1fb879" : "#fae3b4";
        ctx.fillRect(tx, 88, 22, 26);
        ctx.fillStyle = "#151329";
        ctx.fillRect(tx + 3, 94, 16, 2);
        ctx.fillRect(tx + 3, 100, 12, 2);
      }
    },
    renderLayer5({ ctx, W, H }) {
      fillTiledRect(ctx, "wood_grain", 18, 184, W - 36, 16, { topTrim: "#fae3b4", borderInk: true });
      fillTiledRect(ctx, "dark_timber", 18, 200, W - 36, H - 200, { borderInk: true });
    },
    renderLayer6({ time, drawScanlineReflection }) {
      drawScanlineReflection(186, 14, 0.24, 0.8, (rCtx) => {
        drawPixelSprite(rCtx, "ramen_bowl", Math.floor(time * 4), 240, 168, 3.0);
      });
    },
    renderLayer7({ ctx, glowCtx, modeState, time }) {
      const prog = Number(modeState.bowl_progress) || 0;
      const targ = Math.max(1, Number(modeState.bowl_target ?? modeState.bowl_goal) || 8);

      drawPixelSprite(ctx, "ramen_bowl", Math.floor(time * 4), 240, 168, 3.2);
      if (prog >= 1) {
        ctx.fillStyle = "#1b3328";
        ctx.fillRect(216, 144, 8, 12);
        ctx.fillRect(226, 143, 8, 12);
      }
      if (prog >= 2) drawPixelSprite(ctx, "topping_chashu", 0, 224, 160, 1.8);
      if (prog >= 4) drawPixelSprite(ctx, "topping_egg", 0, 254, 160, 1.8);
      if (prog >= 6) drawPixelSprite(ctx, "topping_naruto", 0, 240, 158, 1.8);
      if (prog >= 7) {
        ctx.fillStyle = "#8cf0b6";
        ctx.fillRect(236, 154, 3, 3);
        ctx.fillRect(244, 155, 3, 3);
      }

      fillTiledRect(ctx, "riveted_steel", 372, 154, 42, 30, { topTrim: "#f7c631", borderInk: true });
      drawPixelSprite(ctx, "crystal_gold", Math.floor(time * 3), 393, 146, 1.4);

      drawDiegeticBar(ctx, glowCtx, {
        x: 76,
        y: 244,
        w: 328,
        h: 13,
        ratio: prog / targ,
        colorA: "#f78e2c",
        colorB: "#fff0a6",
        label: `BOWL ${prog}/${targ}`,
        valueText: `TIX ${modeState.tickets_cleared || 0}/${modeState.target_tickets ?? modeState.ticket_target ?? 8}`
      });
    },
    renderLayer8({ ctx, W, H, time }) {
      drawForegroundFrame(ctx, W, H, time, "pillars");
    },
    renderLayer9({ setAmbient, addLight }) {
      setAmbient("#1c1018", 0.24);
      for (let i = 0; i < 4; i += 1) {
        addLight(78 + i * 108, 60, 56, "#ffb36b", 0.72, 0.08);
      }
      addLight(240, 166, 64, "#ffe7a3", 0.65, 0.04);
    }
  };
}

export default createMode;
