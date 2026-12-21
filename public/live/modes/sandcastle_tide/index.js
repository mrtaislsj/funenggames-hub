// Mode 21: Sandcastle Tide Duel — Hand-Painted Gouache Sunset Twin-Beach Bay
// Primary Engine: ENGINE_E_CANVAS_ART (High-DPI Cold-Press Gouache & Watercolor Canvas 2D)
// Fallback / Preview: ENGINE_E_CANVAS_ART (PAINTERLY_STORYBOOK)
// Readability Surface: warm-parchment
// Strictly ZERO SVGs, ZERO Unicode emojis, and ZERO pure #000000/#FFFFFF shading.

import { triggerMaterialFoley } from "../../audio/foley-synth.js?v=3";
import {
  drawCausticLiquid,
  drawDiegeticBar,
  drawForegroundFrame,
  drawGouacheCluster,
  drawNativePipelineDome,
  drawSmoothVolumetricCone,
  drawTexturedBevelPanel
} from "../../live-stage.js?v=7";

function clampNum(val, lo, hi, fallback) {
  const n = Number(val);
  return Number.isFinite(n) ? Math.max(lo, Math.min(hi, n)) : fallback;
}

export function createMode() {
  return {
    id: "sandcastle_tide",
    name: "Sandcastle Tide Duel",
    engine: "ENGINE_E_CANVAS_ART",
    fallbackEngine: "ENGINE_E_CANVAS_ART",
    pipeline: "PAINTERLY_STORYBOOK",
    readabilitySurface: "warm-parchment",
    primary: "#e05368",
    accent: "#3f8fc9",

    onEvent(ev, stage) {
      if (ev.type === "sand_pack" || ev.type === "battlement_packed" || ev.type === "wet_sand_scooped") {
        triggerMaterialFoley("wet_sand");
        stage?.audio?.play?.("sand_pack");
      } else if (ev.type === "moat_channel_dug") {
        stage?.audio?.play?.("tide_crash");
        stage?.vfx?.burstLiquid?.(240, 186, 16, { color: "#9ee8f5" });
      } else if (ev.type === "crab_leak" || ev.type === "crab_shooed") {
        stage?.audio?.play?.("crab_snap");
        stage?.vfx?.spawnCallout?.(ev.team === "A" ? 110 : 370, 140, ev.type === "crab_shooed" ? "SHOO!" : "CRAB!", { color: "#ff8ca3" });
      } else if (ev.type === "tide_surge") {
        triggerMaterialFoley("surf_wash");
        stage?.audio?.play?.("oar_splash");
        stage?.vfx?.burstLiquid?.(240, 186, 26, { color: "#d8f8ff" });
      }
    },

    step({ dt, vfx, W, H }) {
      if (Math.random() < dt * 6) vfx.spawnWeather(W, H, "motes", 1, { color: "#fcf4dc" });
    },

    renderLayer0({ ctx, W, H, tension, time }) {
      drawNativePipelineDome(ctx, W, H, "PAINTERLY_STORYBOOK", ["#3b5284", "#c96e68", "#fad493"], tension, time);
    },
    renderLayer1({ ctx, W }) {
      ctx.fillStyle = "#fcf4dc";
      ctx.beginPath();
      ctx.arc(240, 96, 24, 0, Math.PI * 2);
      ctx.fill();
      drawGouacheCluster(ctx, 48, 128, 56, 24, { baseColor: "#635275", shadeColor: "#3b3152", dabs: 5 });
      drawGouacheCluster(ctx, W - 48, 128, 56, 24, { baseColor: "#635275", shadeColor: "#3b3152", dabs: 5 });
    },
    renderLayer2({ ctx, glowCtx, W, time }) {
      drawCausticLiquid(ctx, glowCtx, 0, 126, W, 62, 1, "#8ce8eb", "#2c7399", time);
    },
    renderLayer3({ ctx, glowCtx, H }) {
      drawSmoothVolumetricCone(ctx, glowCtx, 240, 88, 240, H, 36, 150, "#fae69e", 0.16);
    },
    renderLayer4({ ctx, W, time }) {
      const surge = Math.sin(time * 2.4) * 10;
      ctx.strokeStyle = "#fcf4dc";
      ctx.lineWidth = 3.4;
      ctx.beginPath();
      for (let x = 0; x <= W; x += 18) {
        const y = 166 + surge + Math.sin(x * 0.08 + time * 4) * 3;
        if (x === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
    },
    renderLayer5({ ctx, W, H }) {
      const sand = ctx.createLinearGradient(0, 168, 0, H);
      sand.addColorStop(0, "#d9a96c");
      sand.addColorStop(0.4, "#edd098");
      sand.addColorStop(1, "#c4945a");
      ctx.fillStyle = sand;
      ctx.fillRect(0, 168, W, H - 168);
    },
    renderLayer6({ ctx }) {
      ctx.fillStyle = "rgba(92, 62, 38, 0.28)";
      ctx.beginPath();
      ctx.ellipse(112, 206, 44, 7, 0, 0, Math.PI * 2);
      ctx.ellipse(368, 206, 44, 7, 0, 0, Math.PI * 2);
      ctx.fill();
    },
    renderLayer7({ ctx, glowCtx, modeState, time }) {
      const wA = clampNum(modeState.wall_a, 0, 120, 85);
      const wB = clampNum(modeState.wall_b, 0, 120, 72);

      const drawSandcastle = (cx, hp, flagCol, crabs) => {
        const tiers = Math.ceil((hp / 100) * 3);
        for (let t = 0; t < Math.max(1, tiers); t += 1) {
          const tw = 58 - t * 16;
          const th = 16;
          const ty = 190 - t * 15;
          drawTexturedBevelPanel(ctx, cx - tw * 0.5, ty, tw, th, {
            baseColor: "#deb376",
            litColor: "#fae4b8",
            textureId: "watercolor_paper",
            textureAlpha: 0.35,
            radius: 4,
            rivets: false,
            outline: "#6e4c2e"
          });
          // Crenellation battlements
          for (let m = -2; m <= 2; m += 1) {
            if (Math.abs(m * 9) < tw * 0.42) {
              ctx.fillStyle = "#e8c48a";
              ctx.fillRect(cx + m * 9 - 3, ty - 4, 6, 4);
            }
          }
        }
        const topY = 190 - (Math.max(1, tiers) - 1) * 15;
        ctx.strokeStyle = "#4f3222";
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(cx, topY);
        ctx.lineTo(cx, topY - 19);
        ctx.stroke();
        ctx.fillStyle = flagCol;
        ctx.beginPath();
        ctx.moveTo(cx, topY - 19);
        ctx.lineTo(cx + 15, topY - 14 + Math.sin(time * 6 + cx) * 2);
        ctx.lineTo(cx, topY - 9);
        ctx.closePath();
        ctx.fill();

        if (crabs > 0) {
          const crabX = cx + 22 + Math.sin(time * 8) * 4;
          ctx.fillStyle = "#e04848";
          ctx.beginPath();
          ctx.ellipse(crabX, 204, 6, 4, 0, 0, Math.PI * 2);
          ctx.fill();
        }
      };

      drawSandcastle(112, wA, "#e05368", Number(modeState.crabs_a) || 0);
      drawSandcastle(368, wB, "#3f8fc9", Number(modeState.crabs_b) || 1);

      drawDiegeticBar(ctx, glowCtx, { x: 24, y: 242, w: 176, h: 13, ratio: wA / 120, colorA: "#e05368", colorB: "#f7b977", label: "CORAL WALL", valueText: `${wA}%` });
      drawDiegeticBar(ctx, glowCtx, { x: 280, y: 242, w: 176, h: 13, ratio: wB / 120, colorA: "#3f8fc9", colorB: "#9de0be", label: "LAGOON WALL", valueText: `${wB}%` });
    },
    renderLayer8({ ctx, W, H, time }) {
      drawForegroundFrame(ctx, W, H, time, "ferns");
    },
    renderLayer9({ setAmbient, addLight }) {
      setAmbient("#2b1e36", 0.14);
      addLight(240, 96, 130, "#fae69e", 0.76, 0.03);
    }
  };
}
