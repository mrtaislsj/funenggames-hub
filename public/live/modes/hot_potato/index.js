// Mode 47: Hot Potato Circuit — GPU-Accelerated Tethered Digital Fuse & Neon Circuit Board
// Primary Engine: ENGINE_B_PIXI_GPU2D (PixiJS v8 + WebGL 2 2,600-Particle Instanced GPU Batcher)
// Fallback / Preview: ENGINE_E_CANVAS_ART (NEON_HYPER_ARCADE)
// Readability Surface: dark-frosted
// Strictly ZERO SVGs, ZERO Unicode emojis, and ZERO pure #000000/#FFFFFF shading.

import { triggerMaterialFoley } from "../../audio/foley-synth.js?v=1";
import {
  drawArticulatedAvatar,
  drawDiegeticBar,
  drawForegroundFrame,
  drawNativePipelineDome,
  drawSmoothVolumetricCone,
  drawTexturedBevelPanel
} from "../../live-stage.js?v=6";

function clampNum(val, lo, hi, fallback) {
  const n = Number(val);
  return Number.isFinite(n) ? Math.max(lo, Math.min(hi, n)) : fallback;
}

export function createMode() {
  return {
    id: "hot_potato",
    name: "Hot Potato Circuit",
    engine: "ENGINE_B_PIXI_GPU2D",
    fallbackEngine: "ENGINE_E_CANVAS_ART",
    pipeline: "NEON_HYPER_ARCADE",
    readabilitySurface: "dark-frosted",
    primary: "#f02e7e",
    accent: "#fad02c",

    onEventGpu2D(ev, gpuOverlay) {
      if (ev.type === "potato_overload") {
        gpuOverlay.burstNormalized(0.5, 0.48, 175, {
          colors: ["#f02e7e", "#fad02c", "#14c2e8", "#fdf6e2"],
          speed: 0.68,
          size: 16
        });
      } else {
        gpuOverlay.burstNormalized(0.5, 0.48, 72, {
          colors: ["#fad02c", "#14c2e8"],
          speed: 0.46,
          size: 12
        });
      }
    },

    onEvent(ev, stage) {
      if (ev.type === "potato_passed") {
        triggerMaterialFoley("plasma_arc");
        stage.audio?.play("breaker_snap");
        stage.vfx.spawnLightning(140, 130, 340, 130, { color: "#fad02c", thickness: 2 });
      } else if (ev.type === "potato_overload") {
        triggerMaterialFoley("metal_slam");
        stage.audio?.play("reactor_blast");
        stage.vfx.heavyImpact(240, 134, "#f02e7e", 1.2, 200);
      }
    },
    step({ dt, vfx }) {
      if (Math.random() < dt * 12) vfx.burstSparks(240, 134, 2, { color: "#fad02c", speed: 80, maxLife: 0.22 });
    },
    renderLayer0({ ctx, W, H, tension, time }) {
      drawNativePipelineDome(ctx, W, H, "NEON_HYPER_ARCADE", ["#0a0920", "#1c1345", "#3d1a5e"], tension, time);
    },
    renderLayer1({ ctx, W }) {
      drawTexturedBevelPanel(ctx, 26, 26, W - 52, 184, { baseColor: "#121538", textureId: "neon_circuit", textureAlpha: 0.45, radius: 8 });
    },
    renderLayer2() {},
    renderLayer3({ ctx, glowCtx, H }) {
      drawSmoothVolumetricCone(ctx, glowCtx, 240, 0, 240, H, 40, 180, "#f02e7e", 0.14);
    },
    renderLayer4() {},
    renderLayer5({ ctx }) {
      ctx.strokeStyle = "#14c2e8";
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.ellipse(240, 128, 134, 58, 0, 0, Math.PI * 2);
      ctx.stroke();
    },
    renderLayer6() {},
    renderLayer7({ ctx, glowCtx, modeState, players, time }) {
      const list = players.length ? players.slice(0, 6) : [{}, {}, {}, {}];
      const holderIdx = Math.floor(time * 1.4) % list.length;
      let hx = 240;
      let hy = 128;

      list.forEach((_, idx) => {
        const a = (idx / list.length) * Math.PI * 2;
        const nx = 240 + Math.cos(a) * 134;
        const ny = 128 + Math.sin(a) * 58;
        if (idx === holderIdx) {
          hx = nx;
          hy = ny;
        }
        drawArticulatedAvatar(ctx, glowCtx, {
          x: nx,
          y: ny,
          scale: 1.28,
          color: idx === holderIdx ? "#f02e7e" : "#14c2e8",
          anim: time + idx,
          label: ""
        });
      });

      const pulse = 1 + Math.sin(time * 18) * 0.16;
      ctx.fillStyle = "#fad02c";
      ctx.beginPath();
      ctx.arc(hx, hy - 18, 7 * pulse, 0, Math.PI * 2);
      ctx.fill();
      if (glowCtx) {
        glowCtx.fillStyle = "#f02e7e";
        glowCtx.beginPath();
        glowCtx.arc(hx, hy - 18, 16 * pulse, 0, Math.PI * 2);
        glowCtx.fill();
      }

      drawDiegeticBar(ctx, glowCtx, {
        x: 96,
        y: 242,
        w: 288,
        h: 13,
        ratio: clampNum(modeState.fuse_charge, 10, 100, 68) / 100,
        colorA: "#f02e7e",
        colorB: "#fad02c",
        label: "DIGITAL FUSE",
        valueText: `${modeState.passes || 0} PASSES`
      });
    },
    renderLayer8({ ctx, W, H, time }) {
      drawForegroundFrame(ctx, W, H, time, "girders");
    },
    renderLayer9({ setAmbient, addLight }) {
      setAmbient("#0a0920", 0.26);
      addLight(240, 128, 125, "#f02e7e", 0.82, 0.08);
    }
  };
}
