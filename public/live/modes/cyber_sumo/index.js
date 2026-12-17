// Mode 20: Cyber Sumo Ring — Scuffed Steel Hover-Pucks & Plasma Bumper Shockwaves
// Primary Engine: ENGINE_B_PIXI_GPU2D (PixiJS v8 + WebGL 2 2,600-Particle Instanced GPU Batcher)
// Fallback / Preview: ENGINE_E_CANVAS_ART (NEON_HYPER_ARCADE)
// Readability Surface: dark-frosted
// Strictly ZERO SVGs, ZERO Unicode emojis, and ZERO pure #000000/#FFFFFF shading.

import { Spring1D } from "../../live-vfx.js?v=5";
import { triggerMaterialFoley } from "../../audio/foley-synth.js?v=1";
import {
  drawDiegeticBar,
  drawForegroundFrame,
  drawHolographicGrid,
  drawNativePipelineDome,
  drawSmoothVolumetricCone,
  drawTexturedBevelPanel,
  hexAlpha
} from "../../live-stage.js?v=6";

function clampNum(val, lo, hi, fallback) {
  const n = Number(val);
  return Number.isFinite(n) ? Math.max(lo, Math.min(hi, n)) : fallback;
}

export function createMode() {
  const posSpring = new Spring1D(0, 150, 15);

  return {
    id: "cyber_sumo",
    name: "Cyber Sumo Ring",
    engine: "ENGINE_B_PIXI_GPU2D",
    fallbackEngine: "ENGINE_E_CANVAS_ART",
    pipeline: "NEON_HYPER_ARCADE",
    readabilitySurface: "dark-frosted",
    primary: "#f97316",
    accent: "#14c2e8",

    onEnter() {
      posSpring.snap(0);
    },

    onEventGpu2D(ev, gpuOverlay) {
      const nx = 0.5 + ((Number(ev.puck_pos) || 0) / 100) * 0.22;
      if (ev.type === "sumo_slam") {
        gpuOverlay.burstNormalized(nx, 0.54, 160, {
          colors: ["#fad02c", "#f97316", "#14c2e8", "#f02e7e"],
          speed: 0.65,
          size: 16
        });
      } else {
        gpuOverlay.burstNormalized(nx, 0.54, 48, {
          colors: ["#f97316", "#14c2e8"],
          speed: 0.36,
          size: 11
        });
      }
    },

    onEvent(ev, stage) {
      if (ev.type === "sumo_charge") {
        stage.audio?.play("charge_sweep");
      } else if (ev.type === "sumo_slam") {
        triggerMaterialFoley("metal_slam");
        stage.audio?.play("reactor_blast");
        stage.vfx.heavyImpact(240 + (Number(ev.puck_pos) || 0) * 0.8, 148, "#fad02c", 1.15, 200);
      }
    },

    step({ modeState, dt }) {
      posSpring.setTarget(Number(modeState.puck_pos) || 0);
      posSpring.step(dt);
    },

    renderLayer0({ ctx, W, H, tension, time }) {
      drawNativePipelineDome(ctx, W, H, "NEON_HYPER_ARCADE", ["#090b1f", "#141a42", "#262863"], tension, time);
    },
    renderLayer1({ ctx, W, H, time }) {
      drawHolographicGrid(ctx, null, W, H, 82, time, "#14c2e8", 16);
    },
    renderLayer2({ ctx }) {
      for (let i = 0; i < 8; i += 1) {
        const a = (i / 8) * Math.PI * 2;
        const px = 240 + Math.cos(a) * 158;
        const py = 148 + Math.sin(a) * 68;
        drawTexturedBevelPanel(ctx, px - 6, py - 14, 12, 20, { baseColor: "#242c54", litColor: "#fad02c", radius: 2 });
      }
    },
    renderLayer3({ ctx, glowCtx, H }) {
      drawSmoothVolumetricCone(ctx, glowCtx, 240, 0, 240, H, 56, 210, "#9bf8ff", 0.11);
    },
    renderLayer4({ ctx, time }) {
      ctx.strokeStyle = "rgba(250, 208, 44, 0.28)";
      ctx.lineWidth = 1.5;
      ctx.setLineDash([8, 6]);
      ctx.lineDashOffset = time * 24;
      ctx.beginPath();
      ctx.ellipse(240, 152, 148, 62, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
    },
    renderLayer5({ ctx, glowCtx }) {
      ctx.save();
      const g = ctx.createRadialGradient(240, 146, 12, 240, 152, 138);
      g.addColorStop(0, "#2c3663");
      g.addColorStop(0.75, "#192042");
      g.addColorStop(1, "#0f132b");
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.ellipse(240, 152, 136, 56, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "#f02e7e";
      ctx.lineWidth = 3.2;
      ctx.stroke();
      ctx.restore();
      if (glowCtx) {
        glowCtx.strokeStyle = "rgba(240, 46, 126, 0.55)";
        glowCtx.lineWidth = 7;
        ctx.beginPath();
        glowCtx.beginPath();
        glowCtx.ellipse(240, 152, 136, 56, 0, 0, Math.PI * 2);
        glowCtx.stroke();
      }
    },
    renderLayer6({ ctx }) {
      const off = (posSpring.value / 100) * 78;
      ctx.fillStyle = "rgba(10, 8, 24, 0.48)";
      ctx.beginPath();
      ctx.ellipse(212 + off, 158, 24, 10, 0, 0, Math.PI * 2);
      ctx.ellipse(268 + off, 158, 24, 10, 0, 0, Math.PI * 2);
      ctx.fill();
    },
    renderLayer7({ ctx, glowCtx, modeState, vfx, time }) {
      const mA = clampNum(modeState.mass_a, 20, 140, 68);
      const mB = clampNum(modeState.mass_b, 20, 140, 60);
      const off = (posSpring.value / 100) * 78;
      const rA = 16 + (mA / 140) * 10;
      const rB = 16 + (mB / 140) * 10;
      const xA = 240 + off - rA * 0.92;
      const xB = 240 + off + rB * 0.92;

      const drawPuck = (cx, r, col, hi) => {
        const pg = ctx.createRadialGradient(cx - 4, 146, 2, cx, 150, r);
        pg.addColorStop(0, "#eef8fc");
        pg.addColorStop(0.5, col);
        pg.addColorStop(1, "#18143b");
        ctx.fillStyle = pg;
        ctx.strokeStyle = hi;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.ellipse(cx, 150, r, r * 0.62, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        if (glowCtx) {
          glowCtx.fillStyle = hexAlpha(col, 0.5);
          glowCtx.beginPath();
          glowCtx.arc(cx, 150, r + 6, 0, Math.PI * 2);
          glowCtx.fill();
        }
      };

      drawPuck(xA, rA, "#f97316", "#fad02c");
      drawPuck(xB, rB, "#14c2e8", "#9bf8ff");

      if (Math.sin(time * 14) > 0.65) {
        vfx.spawnLightning(240 + off, 138, 240 + off + (Math.random() - 0.5) * 14, 162, { color: "#fad02c", thickness: 1.5, maxLife: 0.07 });
      }

      drawDiegeticBar(ctx, glowCtx, { x: 24, y: 242, w: 176, h: 13, ratio: mA / 140, colorA: "#f97316", colorB: "#fad02c", label: "SOLAR MASS", valueText: `${Math.round(mA)}` });
      drawDiegeticBar(ctx, glowCtx, { x: 280, y: 242, w: 176, h: 13, ratio: mB / 140, colorA: "#14c2e8", colorB: "#9bf8ff", label: "ION MASS", valueText: `${Math.round(mB)}` });
    },
    renderLayer8({ ctx, W, H, time }) {
      drawForegroundFrame(ctx, W, H, time, "girders");
    },
    renderLayer9({ setAmbient, addLight }) {
      const off = (posSpring.value / 100) * 78;
      setAmbient("#090b22", 0.26);
      addLight(240 + off, 150, 96, "#fad02c", 0.84, 0.08);
    }
  };
}
