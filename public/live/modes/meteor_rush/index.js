// Mode 42: Meteor Rush — GPU-Accelerated Self-Paced Starship Fleet & Crystal Gem Reflex
// Primary Engine: ENGINE_B_PIXI_GPU2D (PixiJS v8 + WebGL 2 2,600-Particle Instanced GPU Batcher)
// Fallback / Preview: ENGINE_E_CANVAS_ART (NEON_HYPER_ARCADE)
// Readability Surface: dark-frosted
// Strictly ZERO SVGs, ZERO Unicode emojis, and ZERO pure #000000/#FFFFFF shading.

import { triggerMaterialFoley } from "../../audio/foley-synth.js?v=1";
import {
  drawDiegeticBar,
  drawForegroundFrame,
  drawHolographicGrid,
  drawNativePipelineDome,
  drawSmoothVolumetricCone
} from "../../live-stage.js?v=6";

function clampNum(val, lo, hi, fallback) {
  const n = Number(val);
  return Number.isFinite(n) ? Math.max(lo, Math.min(hi, n)) : fallback;
}

export function createMode() {
  return {
    id: "meteor_rush",
    name: "Meteor Rush",
    engine: "ENGINE_B_PIXI_GPU2D",
    fallbackEngine: "ENGINE_E_CANVAS_ART",
    pipeline: "NEON_HYPER_ARCADE",
    readabilitySurface: "dark-frosted",
    primary: "#14c2e8",
    accent: "#5be0a6",

    onEventGpu2D(ev, gpuOverlay) {
      gpuOverlay.burstNormalized(0.66, 0.46, ev.type === "gem_collected" ? 84 : 46, {
        colors: ["#5be0a6", "#fad02c", "#14c2e8", "#eef8fc"],
        speed: 0.52,
        size: 13
      });
    },

    onEvent(ev, stage) {
      if (ev.type === "starship_fuel" || ev.type === "gem_collected") {
        triggerMaterialFoley("glass_chime");
        stage.audio?.play("coin_cascade", { count: 3 });
      }
    },
    step({ dt, vfx, W, H }) {
      if (Math.random() < dt * 10) vfx.spawnSpeedLines(W, H, -1, 1, "#14c2e8");
    },
    renderLayer0({ ctx, W, H, tension, time }) {
      drawNativePipelineDome(ctx, W, H, "NEON_HYPER_ARCADE", ["#090a1e", "#11133b", "#241b5c"], tension, time);
    },
    renderLayer1({ ctx, W, time }) {
      for (let s = 0; s < 32; s += 1) {
        const sx = (((s * 67 - time * 55) % W) + W) % W;
        const sy = (s * 37) % 210;
        ctx.fillStyle = s % 3 === 0 ? "#9bf8ff" : "#eef8fc";
        ctx.fillRect(sx, sy, 2, 1.5);
      }
    },
    renderLayer2({ ctx, W, H, time }) {
      drawHolographicGrid(ctx, null, W, H, 198, time, "#f02e7e", 28);
    },
    renderLayer3({ ctx, glowCtx, H }) {
      drawSmoothVolumetricCone(ctx, glowCtx, 460, 110, 40, H, 24, 150, "#14c2e8", 0.11);
    },
    renderLayer4() {},
    renderLayer5() {},
    renderLayer6() {},
    renderLayer7({ ctx, glowCtx, modeState, players, time }) {
      for (let g = 0; g < 5; g += 1) {
        const gx = 290 + ((((g * 44 - time * 38) % 160) + 160) % 160);
        const gy = 58 + g * 32 + Math.sin(time * 3 + g) * 6;
        ctx.fillStyle = g % 2 === 0 ? "#5be0a6" : "#fad02c";
        ctx.beginPath();
        ctx.moveTo(gx, gy - 7);
        ctx.lineTo(gx + 6, gy);
        ctx.lineTo(gx, gy + 7);
        ctx.lineTo(gx - 6, gy);
        ctx.closePath();
        ctx.fill();
      }

      const fuelMap = modeState.fuel_by_player || {};
      const list = players.length ? players.slice(0, 5) : [{ login_id: "p1" }, { login_id: "p2" }];
      list.forEach((p, idx) => {
        const lk = String(p.login_id || "").toLowerCase();
        const fuel = clampNum(fuelMap[lk], 0, 200, 75 - idx * 18);
        const sx = 64 + Math.min(180, fuel * 0.9);
        const sy = 72 + idx * 32 + Math.sin(time * 4 + idx) * 3;

        ctx.fillStyle = "#14c2e8";
        ctx.fillRect(sx - 24, sy - 2, 14 + Math.sin(time * 22) * 3, 4);
        ctx.fillStyle = "#eef8fc";
        ctx.strokeStyle = idx === 0 ? "#fad02c" : "#14c2e8";
        ctx.lineWidth = 1.3;
        ctx.beginPath();
        ctx.moveTo(sx + 14, sy);
        ctx.lineTo(sx - 10, sy - 8);
        ctx.lineTo(sx - 6, sy);
        ctx.lineTo(sx - 10, sy + 8);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        if (glowCtx) {
          glowCtx.fillStyle = "rgba(20, 194, 232, 0.45)";
          glowCtx.beginPath();
          glowCtx.arc(sx - 12, sy, 10, 0, Math.PI * 2);
          glowCtx.fill();
        }
      });

      drawDiegeticBar(ctx, glowCtx, { x: 96, y: 242, w: 288, h: 13, ratio: 0.72, colorA: "#14c2e8", colorB: "#5be0a6", label: "STARSHIP BOOST", valueText: "3-STREAK GEM BURST" });
    },
    renderLayer8({ ctx, W, H, time }) {
      drawForegroundFrame(ctx, W, H, time, "girders");
    },
    renderLayer9({ setAmbient, addLight }) {
      setAmbient("#090a20", 0.24);
      addLight(180, 130, 120, "#14c2e8", 0.78, 0.05);
    }
  };
}
