// Mode 22: Torch Relay Track — Floodlit Twilight Stadium Oval & Fiery Baton Trails
// Primary Engine: ENGINE_B_PIXI_GPU2D (PixiJS v8 + WebGL 2 2,600-Particle Instanced GPU Batcher)
// Fallback / Preview: ENGINE_E_CANVAS_ART (NEON_HYPER_ARCADE)
// Readability Surface: dark-frosted
// Strictly ZERO SVGs, ZERO Unicode emojis, and ZERO pure #000000/#FFFFFF shading.

import {
  drawArticulatedAvatar,
  drawDiegeticBar,
  drawForegroundFrame,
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
  return {
    id: "torch_relay",
    name: "Torch Relay Track",
    engine: "ENGINE_B_PIXI_GPU2D",
    fallbackEngine: "ENGINE_E_CANVAS_ART",
    pipeline: "NEON_HYPER_ARCADE",
    readabilitySurface: "dark-frosted",
    primary: "#f97316",
    accent: "#14c2e8",

    onEventGpu2D(ev, gpuOverlay) {
      const col = ev.team === "B" ? "#14c2e8" : "#f97316";
      gpuOverlay.burstNormalized(0.55, ev.team === "B" ? 0.72 : 0.62, ev.type === "torch_handoff" ? 130 : 52, {
        colors: [col, "#fad02c", "#fdf6e2"],
        speed: 0.48,
        size: 13
      });
    },

    onEvent(ev, stage) {
      if (ev.type === "torch_boost") stage.audio?.play("turbo_sweep");
      else if (ev.type === "torch_handoff") {
        stage.audio?.play("crowd_cheer");
        stage.vfx.spawnCallout(240, 122, "HANDOFF!", { color: "#fad02c" });
      } else if (ev.type === "hurdle_stumble") stage.audio?.play("wrong_buzz");
    },

    step({ dt, vfx, W, H }) {
      if (Math.random() < dt * 8) vfx.spawnSpeedLines(W, H, -1, 1, "#fad02c");
    },

    renderLayer0({ ctx, W, H, tension, time }) {
      drawNativePipelineDome(ctx, W, H, "NEON_HYPER_ARCADE", ["#0a0a24", "#1b1c4d", "#36286e"], tension, time);
    },
    renderLayer1({ ctx }) {
      for (const tx of [58, 180, 300, 422]) {
        drawTexturedBevelPanel(ctx, tx - 5, 22, 10, 96, { baseColor: "#242c54", litColor: "#eef8fc", radius: 2 });
        ctx.fillStyle = "#fdf6e2";
        ctx.fillRect(tx - 12, 18, 24, 8);
      }
    },
    renderLayer2({ ctx, W, time }) {
      drawTexturedBevelPanel(ctx, 0, 98, W, 52, { baseColor: "#171c3d", radius: 0 });
      for (let i = 0; i < 16; i += 1) {
        if ((i + Math.floor(time * 9)) % 7 === 0) {
          ctx.fillStyle = "#fdf6e2";
          ctx.beginPath();
          ctx.arc(20 + ((i * 31) % (W - 40)), 108 + (i % 3) * 12, 2.4, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    },
    renderLayer3({ ctx, glowCtx, H }) {
      drawSmoothVolumetricCone(ctx, glowCtx, 58, 22, 160, H, 16, 86, "#eef8fc", 0.13);
      drawSmoothVolumetricCone(ctx, glowCtx, 422, 22, 320, H, 16, 86, "#9bf8ff", 0.13);
    },
    renderLayer4({ ctx, W }) {
      ctx.strokeStyle = "#fad02c";
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(W - 48, 148);
      ctx.lineTo(W - 48, 224);
      ctx.stroke();
    },
    renderLayer5({ ctx, W, H }) {
      const track = ctx.createLinearGradient(0, 150, 0, H);
      track.addColorStop(0, "#751f47");
      track.addColorStop(1, "#3b1230");
      ctx.fillStyle = track;
      ctx.fillRect(0, 150, W, H - 150);
      ctx.strokeStyle = "rgba(253, 246, 226, 0.45)";
      ctx.lineWidth = 1.4;
      for (const ly of [176, 204, 230]) {
        ctx.beginPath();
        ctx.moveTo(0, ly);
        ctx.lineTo(W, ly);
        ctx.stroke();
      }
    },
    renderLayer6() {},
    renderLayer7({ ctx, glowCtx, modeState, time }) {
      const lapA = clampNum(modeState.lap_a, 0, 100, 58);
      const lapB = clampNum(modeState.lap_b, 0, 100, 50);

      const drawRunner = (lap, y, col) => {
        const rx = 52 + (lap / 100) * 372;
        const rg = ctx.createLinearGradient(rx - 58, y, rx, y);
        rg.addColorStop(0, hexAlpha(col, 0));
        rg.addColorStop(1, hexAlpha(col, 0.65));
        ctx.fillStyle = rg;
        ctx.fillRect(rx - 58, y - 5, 56, 8);

        drawArticulatedAvatar(ctx, glowCtx, {
          x: rx,
          y,
          scale: 1.45,
          color: col,
          pose: "cheer",
          anim: time * 2,
          label: ""
        });
        ctx.fillStyle = "#fad02c";
        ctx.beginPath();
        ctx.arc(rx + 9, y - 8, 3.8 + Math.sin(time * 16) * 0.8, 0, Math.PI * 2);
        ctx.fill();
        if (glowCtx) {
          glowCtx.fillStyle = col;
          glowCtx.beginPath();
          glowCtx.arc(rx + 9, y - 8, 10, 0, Math.PI * 2);
          glowCtx.fill();
        }
      };

      drawRunner(lapA, 168, "#f97316");
      drawRunner(lapB, 198, "#14c2e8");

      drawDiegeticBar(ctx, glowCtx, { x: 24, y: 242, w: 176, h: 13, ratio: lapA / 100, colorA: "#f97316", colorB: "#fad02c", label: "BLAZE LEG", valueText: `${lapA}%` });
      drawDiegeticBar(ctx, glowCtx, { x: 280, y: 242, w: 176, h: 13, ratio: lapB / 100, colorA: "#14c2e8", colorB: "#9bf8ff", label: "VOLT LEG", valueText: `${lapB}%` });
    },
    renderLayer8({ ctx, W, H, time }) {
      drawForegroundFrame(ctx, W, H, time, "girders");
    },
    renderLayer9({ setAmbient, addLight }) {
      setAmbient("#0b0924", 0.22);
      addLight(180, 40, 110, "#eef8fc", 0.65, 0.03);
      addLight(300, 40, 110, "#9bf8ff", 0.65, 0.03);
    }
  };
}
