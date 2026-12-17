// Mode 36: Pinball Fever Cabinet — GPU-Accelerated 1980s Chrome Multiball Arcade Table
// Primary Engine: ENGINE_B_PIXI_GPU2D (PixiJS v8 + WebGL 2 2,600-Particle Instanced GPU Batcher)
// Fallback / Preview: ENGINE_E_CANVAS_ART (BRUSHED_TACTILE_DIORAMA)
// Readability Surface: dark-frosted
// Strictly ZERO SVGs, ZERO Unicode emojis, and ZERO pure #000000/#FFFFFF shading.

import { triggerMaterialFoley } from "../../audio/foley-synth.js?v=1";
import {
  drawDiegeticBar,
  drawForegroundFrame,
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
    id: "pinball_fever",
    name: "Pinball Fever Cabinet",
    engine: "ENGINE_B_PIXI_GPU2D",
    fallbackEngine: "ENGINE_E_CANVAS_ART",
    pipeline: "BRUSHED_TACTILE_DIORAMA",
    readabilitySurface: "dark-frosted",
    primary: "#e84a5f",
    accent: "#fad02c",

    onEventGpu2D(ev, gpuOverlay) {
      gpuOverlay.burstNormalized(0.5 + (Math.random() - 0.5) * 0.16, 0.42, ev.type === "pinball_bumper_hit" ? 95 : 44, {
        colors: ["#fad02c", "#e84a5f", "#2b7de0", "#9ef2ff"],
        speed: 0.54,
        size: 14
      });
    },

    onEvent(ev, stage) {
      if (ev.type === "pinball_bumper_hit") {
        triggerMaterialFoley("solenoid_flipper");
        stage.audio?.play("pinball_flipper");
        stage.audio?.play("bumper_bell");
        stage.vfx.spawnShockwave(240, 112, { color: "#fad02c", endSize: 42 });
      } else if (ev.type === "pinball_tilt_warn") {
        stage.audio?.play("wrong_buzz");
        stage.vfx.addTrauma(0.35);
      }
    },
    step({ dt, vfx }) {
      if (Math.random() < dt * 8) vfx.burstSparks(200 + Math.random() * 80, 110, 2, { color: "#fad02c", speed: 60, maxLife: 0.2 });
    },
    renderLayer0({ ctx, W, H, tension, time }) {
      drawNativePipelineDome(ctx, W, H, "BRUSHED_TACTILE_DIORAMA", ["#12152b", "#202852", "#3b2863"], tension, time);
    },
    renderLayer1({ ctx, W }) {
      drawTexturedBevelPanel(ctx, 74, 14, W - 148, 224, { baseColor: "#6e4228", litColor: "#d99b52", textureId: "oak_wood", radius: 8, rivets: true });
    },
    renderLayer2({ ctx, W }) {
      traceRoundRect(ctx, 90, 26, W - 180, 200, 5);
      ctx.fillStyle = "#131938";
      ctx.fill();
    },
    renderLayer3({ ctx, glowCtx }) {
      drawSmoothVolumetricCone(ctx, glowCtx, 240, 26, 240, 224, 120, 240, "#ff8ec4", 0.12);
    },
    renderLayer4({ ctx, modeState }) {
      const lit = clampNum(modeState.letters_lit, 1, 5, 4);
      for (let i = 0; i < 5; i += 1) {
        const lx = 152 + i * 44;
        drawTexturedBevelPanel(ctx, lx - 12, 36, 24, 18, {
          baseColor: i < lit ? "#c98a2c" : "#222b4d",
          litColor: i < lit ? "#fdf6e2" : "#4a5678",
          radius: 4,
          rivets: false
        });
      }
    },
    renderLayer5({ ctx, glowCtx, time }) {
      const bumpers = [[192, 98, "#e84a5f"], [288, 98, "#2b7de0"], [240, 134, "#fad02c"]];
      bumpers.forEach(([bx, by, col], idx) => {
        const pulse = 1 + Math.max(0, Math.sin(time * 9 + idx * 2)) * 0.12;
        ctx.save();
        ctx.translate(bx, by);
        ctx.scale(pulse, pulse);
        ctx.fillStyle = col;
        ctx.strokeStyle = "#fdf6e2";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(0, 0, 16, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
        if (glowCtx) {
          glowCtx.fillStyle = hexAlpha(col, 0.45);
          glowCtx.beginPath();
          glowCtx.arc(bx, by, 23, 0, Math.PI * 2);
          glowCtx.fill();
        }
      });

      const flipAng = Math.sin(time * 8) * 0.22;
      for (const [fx, dir] of [[186, 1], [294, -1]]) {
        ctx.save();
        ctx.translate(fx, 202);
        ctx.rotate(dir * (0.28 - Math.max(0, flipAng)));
        drawTexturedBevelPanel(ctx, dir > 0 ? 0 : -38, -4, 38, 8, { baseColor: "#e84a5f", litColor: "#fdf6e2", radius: 4, rivets: false });
        ctx.restore();
      }
    },
    renderLayer6({ drawScanlineReflection }) {
      drawScanlineReflection(206, 18, 0.24, 0.8, (rCtx) => {
        rCtx.fillStyle = "#fad02c";
        rCtx.beginPath();
        rCtx.arc(240, 134, 16, 0, Math.PI * 2);
        rCtx.fill();
      });
    },
    renderLayer7({ ctx, glowCtx, modeState, time }) {
      const balls = clampNum(modeState.multiball, 1, 12, 4);
      for (let b = 0; b < balls; b += 1) {
        const bx = 240 + Math.sin(time * (3.6 + b * 0.5) + b * 1.7) * 86;
        const by = 136 + Math.cos(time * (4.3 + b * 0.4) + b * 2.1) * 54;

        if (glowCtx) {
          glowCtx.fillStyle = "rgba(124, 198, 255, 0.55)";
          glowCtx.beginPath();
          glowCtx.arc(bx, by, 10, 0, Math.PI * 2);
          glowCtx.fill();
        }
        const g = ctx.createRadialGradient(bx - 2, by - 2, 1, bx, by, 6);
        g.addColorStop(0, "#fdf6e2");
        g.addColorStop(0.55, "#b8cbe6");
        g.addColorStop(1, "#334266");
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(bx, by, 5.8, 0, Math.PI * 2);
        ctx.fill();
      }

      const pts = Number(modeState.jackpot_pts) || 1240;
      const targ = Math.max(500, Number(modeState.target_pts) || 2500);
      drawDiegeticBar(ctx, glowCtx, {
        x: 78,
        y: 242,
        w: 324,
        h: 13,
        ratio: pts / targ,
        colorA: "#2b7de0",
        colorB: "#fad02c",
        label: `MULTIBALL x${balls}`,
        valueText: `${pts} / ${targ} PTS`
      });
    },
    renderLayer8({ ctx, W, H, time }) {
      drawForegroundFrame(ctx, W, H, time, "pillars");
    },
    renderLayer9({ setAmbient, addLight }) {
      setAmbient("#0e1026", 0.22);
      addLight(240, 124, 118, "#fad02c", 0.78, 0.06);
    }
  };
}
