// Mode 19: Neon Domino Chain — Angled Synthwave Kinetic Track & Suspended Brass Gong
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
  drawSmoothVolumetricCone,
  drawTexturedBevelPanel,
  hexAlpha,
  traceRoundRect
} from "../../live-stage.js?v=6";

function clampNum(val, lo, hi, fallback) {
  const n = Number(val);
  return Number.isFinite(n) ? Math.max(lo, Math.min(hi, n)) : fallback;
}

export function createMode() {
  return {
    id: "neon_domino",
    name: "Neon Domino Chain",
    engine: "ENGINE_B_PIXI_GPU2D",
    fallbackEngine: "ENGINE_E_CANVAS_ART",
    pipeline: "NEON_HYPER_ARCADE",
    readabilitySurface: "dark-frosted",
    primary: "#ff4d8d",
    accent: "#14c2e8",

    onEventGpu2D(ev, gpuOverlay) {
      if (ev.type === "domino_gong_hit") {
        gpuOverlay.burstNormalized(0.5, 0.34, 150, {
          colors: ["#fad02c", "#ff4d8d", "#14c2e8", "#fdf6e2"],
          speed: 0.62,
          size: 16
        });
      } else {
        const nx = ev.team === "A" ? 0.28 : 0.72;
        gpuOverlay.burstNormalized(nx, 0.62, 54, {
          colors: [ev.team === "A" ? "#ff4d8d" : "#14c2e8", "#fad02c"],
          speed: 0.38,
          size: 12
        });
      }
    },

    onEvent(ev, stage) {
      if (ev.type === "domino_raise") {
        triggerMaterialFoley("domino_clack");
        stage.audio?.play("domino_clack", { step: ev.count, pan: ev.team === "A" ? -0.45 : 0.45 });
        stage.vfx.spawnShockwave(ev.team === "A" ? 130 : 350, 168, { color: ev.team === "A" ? "#ff4d8d" : "#14c2e8", endSize: 34 });
      } else if (ev.type === "domino_gong_hit") {
        triggerMaterialFoley("gong_strike");
        stage.audio?.play("domino_gong");
        stage.vfx.heavyImpact(240, 96, "#fad02c", 1.25, 200);
        stage.vfx.spawnCallout(240, 68, "GONG!", { color: "#fad02c" });
      }
    },

    step({ dt, vfx, W, H }) {
      if (Math.random() < dt * 7) vfx.spawnWeather(W, H, "motes", 1, { color: "#ff8ec4" });
    },

    renderLayer0({ ctx, W, H, tension, time }) {
      drawNativePipelineDome(ctx, W, H, "NEON_HYPER_ARCADE", ["#0b0920", "#1e1348", "#4d1e6b"], tension, time);
    },
    renderLayer1({ ctx, W }) {
      ctx.fillStyle = "#18123d";
      for (let i = 0; i < 12; i += 1) {
        const bh = 24 + ((i * 17) % 44);
        ctx.fillRect(i * (W / 11.5), 156 - bh, 28, bh);
      }
    },
    renderLayer2({ ctx }) {
      drawTexturedBevelPanel(ctx, 198, 44, 84, 10, { baseColor: "#5c3b24", litColor: "#fad02c", radius: 3 });
      drawTexturedBevelPanel(ctx, 204, 54, 8, 66, { baseColor: "#422b20", radius: 2 });
      drawTexturedBevelPanel(ctx, 268, 54, 8, 66, { baseColor: "#422b20", radius: 2 });
    },
    renderLayer3({ ctx, glowCtx, H }) {
      drawSmoothVolumetricCone(ctx, glowCtx, 240, 20, 240, H, 28, 120, "#fad02c", 0.14);
    },
    renderLayer4({ ctx, glowCtx, time }) {
      const swing = Math.sin(time * 2.4) * 1.5;
      const g = ctx.createRadialGradient(236 + swing, 82, 3, 240 + swing, 86, 24);
      g.addColorStop(0, "#fdf6e2");
      g.addColorStop(0.55, "#fad02c");
      g.addColorStop(1, "#9c6218");
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(240 + swing, 86, 23, 0, Math.PI * 2);
      ctx.fill();
      if (glowCtx) {
        glowCtx.fillStyle = "rgba(250, 208, 44, 0.38)";
        glowCtx.beginPath();
        glowCtx.arc(240 + swing, 86, 30, 0, Math.PI * 2);
        glowCtx.fill();
      }
    },
    renderLayer5({ ctx, glowCtx, W, H, time }) {
      drawHolographicGrid(ctx, glowCtx, W, H, 154, time, "#f02e7e", 20);
    },
    renderLayer6({ drawScanlineReflection }) {
      drawScanlineReflection(206, 24, 0.25, 1.1, (rCtx) => {
        rCtx.fillStyle = "#ff4d8d";
        rCtx.fillRect(60, 178, 120, 18);
        rCtx.fillStyle = "#14c2e8";
        rCtx.fillRect(300, 178, 120, 18);
      });
    },
    renderLayer7({ ctx, glowCtx, modeState, time }) {
      const domA = clampNum(modeState.domino_a, 0, 12, 7);
      const domB = clampNum(modeState.domino_b, 0, 12, 6);
      const gapA = Number(modeState.gap_a) || 0;
      const gapB = Number(modeState.gap_b) || 0;

      const drawChain = (isLeft, count, gaps, color) => {
        for (let i = 0; i < 12; i += 1) {
          const u = i / 11;
          const x = isLeft ? 34 + u * 182 : 446 - u * 182;
          const y = 212 - Math.sin(u * Math.PI * 0.65) * 86;
          const active = i < count;
          const isGap = gaps > 0 && i === count;
          const tilt = count >= 12 ? (isLeft ? 0.55 : -0.55) : Math.sin(time * 4 + i * 0.4) * 0.04;

          ctx.save();
          ctx.translate(x, y);
          ctx.rotate(tilt);
          if (isGap) {
            ctx.strokeStyle = "#ff5c7c";
            ctx.setLineDash([2, 2]);
            ctx.strokeRect(-5, -13, 10, 22);
            ctx.setLineDash([]);
          } else {
            traceRoundRect(ctx, -5, -15, 10, 24, 2);
            ctx.fillStyle = active ? "#1b1642" : "rgba(25, 22, 56, 0.35)";
            ctx.fill();
            ctx.strokeStyle = active ? color : "#383466";
            ctx.lineWidth = active ? 1.7 : 0.9;
            ctx.stroke();
            if (active && glowCtx) {
              glowCtx.fillStyle = hexAlpha(color, 0.45);
              glowCtx.fillRect(x - 6, y - 15, 12, 24);
            }
          }
          ctx.restore();
        }
      };

      drawChain(true, domA, gapA, "#ff4d8d");
      drawChain(false, domB, gapB, "#14c2e8");

      drawDiegeticBar(ctx, glowCtx, { x: 24, y: 242, w: 176, h: 13, ratio: domA / 12, colorA: "#f02e7e", colorB: "#ff8ec4", label: "MAGENTA", valueText: `${domA}/12`, segments: 12 });
      drawDiegeticBar(ctx, glowCtx, { x: 280, y: 242, w: 176, h: 13, ratio: domB / 12, colorA: "#14c2e8", colorB: "#9bf8ff", label: "CYAN", valueText: `${domB}/12`, segments: 12 });
    },
    renderLayer8({ ctx, W, H, time }) {
      drawForegroundFrame(ctx, W, H, time, "girders");
    },
    renderLayer9({ setAmbient, addLight }) {
      setAmbient("#0c0924", 0.26);
      addLight(240, 86, 84, "#fad02c", 0.8, 0.05);
      addLight(120, 174, 72, "#ff4d8d", 0.68, 0.05);
      addLight(360, 174, 72, "#14c2e8", 0.68, 0.05);
    }
  };
}
