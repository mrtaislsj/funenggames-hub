// Mode 45: Hivemind vs. Outlier — High-DPI Kinetic Holographic Poll Arena & Threshold Laser
// Primary Engine: ENGINE_E_CANVAS_ART (High-DPI Kinetic Infographic Canvas 2D)
// Fallback / Preview: ENGINE_E_CANVAS_ART (NEON_HYPER_ARCADE)
// Readability Surface: dark-frosted
// Strictly ZERO SVGs, ZERO Unicode emojis, and ZERO pure #000000/#FFFFFF shading.

import {
  drawDiegeticBar,
  drawForegroundFrame,
  drawHolographicGrid,
  drawNativePipelineDome,
  drawSmoothVolumetricCone,
  drawTexturedBevelPanel,
  hexAlpha,
  traceRoundRect
} from "../../live-stage.js?v=6";

export function createMode() {
  const BAR_COLS = ["#f02e7e", "#14c2e8", "#fad02c", "#5be0a6"];

  return {
    id: "hivemind_outlier",
    name: "Hivemind vs. Outlier",
    engine: "ENGINE_E_CANVAS_ART",
    fallbackEngine: "ENGINE_E_CANVAS_ART",
    pipeline: "NEON_HYPER_ARCADE",
    readabilitySurface: "dark-frosted",
    primary: "#14c2e8",
    accent: "#fad02c",

    onEvent(ev, stage) {
      if (ev.type === "poll_morph") stage.audio?.play("lock_in");
    },
    step({ dt, vfx, W, H }) {
      if (Math.random() < dt * 7) vfx.spawnWeather(W, H, "motes", 1, { color: "#9bf8ff" });
    },
    renderLayer0({ ctx, W, H, tension, time }) {
      drawNativePipelineDome(ctx, W, H, "NEON_HYPER_ARCADE", ["#09091f", "#181345", "#321d66"], tension, time);
    },
    renderLayer1({ ctx, W, H, time }) {
      drawHolographicGrid(ctx, null, W, H, 184, time, "#14c2e8", 18);
    },
    renderLayer2() {},
    renderLayer3({ ctx, glowCtx, H }) {
      drawSmoothVolumetricCone(ctx, glowCtx, 240, 0, 240, H, 50, 210, "#14c2e8", 0.12);
    },
    renderLayer4() {},
    renderLayer5({ ctx, W }) {
      drawTexturedBevelPanel(ctx, 56, 194, W - 112, 12, { baseColor: "#222959", litColor: "#9bf8ff", radius: 3 });
    },
    renderLayer6() {},
    renderLayer7({ ctx, glowCtx, modeState, time }) {
      const counts = Array.isArray(modeState.choice_counts) && modeState.choice_counts.some((x) => x > 0)
        ? modeState.choice_counts
        : [14, 8, 2, 5];
      const total = Math.max(1, counts.reduce((a, b) => a + b, 0));

      for (let i = 0; i < 4; i += 1) {
        const pct = counts[i] / total;
        const bh = Math.max(10, pct * 136 + Math.sin(time * 3 + i) * 3);
        const bx = 94 + i * 82;
        const by = 194 - bh;
        traceRoundRect(ctx, bx, by, 46, bh, 4);
        ctx.fillStyle = hexAlpha(BAR_COLS[i], 0.45);
        ctx.fill();
        ctx.strokeStyle = BAR_COLS[i];
        ctx.lineWidth = 2.2;
        ctx.stroke();
        if (glowCtx) {
          glowCtx.fillStyle = hexAlpha(BAR_COLS[i], 0.4);
          glowCtx.fillRect(bx, by, 46, bh);
        }
      }

      const threshY = 194 - 0.1 * 136 - 8;
      ctx.strokeStyle = "#fad02c";
      ctx.lineWidth = 1.8;
      ctx.setLineDash([5, 4]);
      ctx.beginPath();
      ctx.moveTo(68, threshY);
      ctx.lineTo(412, threshY);
      ctx.stroke();
      ctx.setLineDash([]);

      drawDiegeticBar(ctx, glowCtx, {
        x: 84,
        y: 242,
        w: 312,
        h: 13,
        ratio: 0.6,
        colorA: "#14c2e8",
        colorB: "#fad02c",
        label: "CONFORM (+100 TOP)",
        valueText: "OUTLIER (<10% +300)"
      });
    },
    renderLayer8({ ctx, W, H, time }) {
      drawForegroundFrame(ctx, W, H, time, "girders");
    },
    renderLayer9({ setAmbient, addLight }) {
      setAmbient("#090922", 0.24);
      addLight(240, 146, 130, "#14c2e8", 0.78, 0.05);
    }
  };
}
