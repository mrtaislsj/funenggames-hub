// Mode 27: Kite-String Sky Duel — Hand-Painted Gouache Windy Coastal Ridge & Braided Kites
// Primary Engine: ENGINE_E_CANVAS_ART (High-DPI Cold-Press Gouache & Watercolor Canvas 2D)
// Fallback / Preview: ENGINE_E_CANVAS_ART (PAINTERLY_STORYBOOK)
// Readability Surface: warm-parchment
// Strictly ZERO SVGs, ZERO Unicode emojis, and ZERO pure #000000/#FFFFFF shading.

import { triggerMaterialFoley } from "../../audio/foley-synth.js?v=1";
import {
  drawCausticLiquid,
  drawDiegeticBar,
  drawForegroundFrame,
  drawGouacheCluster,
  drawNativePipelineDome
} from "../../live-stage.js?v=6";

function clampNum(val, lo, hi, fallback) {
  const n = Number(val);
  return Number.isFinite(n) ? Math.max(lo, Math.min(hi, n)) : fallback;
}

export function createMode() {
  return {
    id: "kite_duel",
    name: "Kite-String Sky Duel",
    engine: "ENGINE_E_CANVAS_ART",
    fallbackEngine: "ENGINE_E_CANVAS_ART",
    pipeline: "PAINTERLY_STORYBOOK",
    readabilitySurface: "warm-parchment",
    primary: "#d96b43",
    accent: "#3f8f7b",

    onEvent(ev, stage) {
      if (ev.type === "kite_climb") {
        triggerMaterialFoley("string_twang");
        stage.audio?.play("kite_twang");
      } else if (ev.type === "kite_squall_cut") {
        triggerMaterialFoley("string_twang");
        stage.audio?.play("kite_twang");
        stage.vfx.burstSparks(240, 118, 22, { color: "#fae69e" });
        stage.vfx.spawnCallout(240, 90, "SQUALL!", { color: "#fae69e" });
      }
    },

    step({ dt, vfx, W, H }) {
      if (Math.random() < dt * 9) vfx.spawnWeather(W, H, "leaves", 1, { color: "#f7b977" });
    },

    renderLayer0({ ctx, W, H, tension, time }) {
      drawNativePipelineDome(ctx, W, H, "PAINTERLY_STORYBOOK", ["#323f73", "#8a6894", "#f7c288"], tension, time);
    },
    renderLayer1({ ctx, W, time }) {
      for (let i = 0; i < 5; i += 1) {
        drawGouacheCluster(ctx, ((i * 112 + time * 16) % (W + 80)) - 40, 74 + (i % 2) * 18, 46, 14, {
          baseColor: "#f5cfa0",
          litColor: "#fcf4dc",
          shadeColor: "#8c7299",
          dabs: 5,
          seed: i
        });
      }
    },
    renderLayer2({ ctx, glowCtx, W, time }) {
      drawCausticLiquid(ctx, glowCtx, 0, 196, W, 42, 1, "#8ce0e8", "#2d688c", time);
    },
    renderLayer3({ ctx, W, time }) {
      ctx.strokeStyle = "rgba(252, 244, 220, 0.22)";
      ctx.lineWidth = 1.4;
      for (let i = 0; i < 6; i += 1) {
        const wx = ((time * 90 + i * 86) % (W + 90)) - 45;
        const wy = 48 + i * 24;
        ctx.beginPath();
        ctx.moveTo(wx, wy);
        ctx.quadraticCurveTo(wx + 24, wy - 6, wx + 48, wy - 2);
        ctx.stroke();
      }
    },
    renderLayer4() {},
    renderLayer5({ ctx, W }) {
      drawGouacheCluster(ctx, 56, 224, 92, 32, { baseColor: "#488c68", litColor: "#9ee0b4", shadeColor: "#264d42", dabs: 6 });
      drawGouacheCluster(ctx, W - 56, 224, 92, 32, { baseColor: "#488c68", litColor: "#9ee0b4", shadeColor: "#264d42", dabs: 6 });
    },
    renderLayer6() {},
    renderLayer7({ ctx, glowCtx, modeState, time }) {
      const kA = clampNum(modeState.kite_a, 10, 100, 74);
      const kB = clampNum(modeState.kite_b, 10, 100, 66);

      const drawDiamondKite = (anchorX, kx, ky, col, accent) => {
        ctx.strokeStyle = "#fcf4dc";
        ctx.lineWidth = 1.1;
        ctx.beginPath();
        ctx.moveTo(anchorX, 206);
        ctx.quadraticCurveTo((anchorX + kx) * 0.5, (206 + ky) * 0.5 + 14, kx, ky);
        ctx.stroke();

        ctx.strokeStyle = accent;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(kx, ky + 14);
        for (let s = 1; s <= 5; s += 1) {
          const tx = kx - s * 7 + Math.sin(time * 7 + s) * 6;
          const ty = ky + 14 + s * 8;
          ctx.lineTo(tx, ty);
        }
        ctx.stroke();

        // Paper lantern bows along the tail
        for (let s = 1; s <= 4; s += 1) {
          const tx = kx - s * 7 + Math.sin(time * 7 + s) * 6;
          const ty = ky + 14 + s * 8;
          ctx.fillStyle = s % 2 === 0 ? col : "#fae69e";
          ctx.beginPath();
          ctx.arc(tx, ty, 2.4, 0, Math.PI * 2);
          ctx.fill();
        }

        ctx.save();
        ctx.translate(kx, ky);
        ctx.rotate(Math.sin(time * 3.5 + kx) * 0.12);
        ctx.fillStyle = col;
        ctx.strokeStyle = "#241d36";
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(0, -16);
        ctx.lineTo(13, 0);
        ctx.lineTo(0, 16);
        ctx.lineTo(-13, 0);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        // Bamboo cross-spar lines
        ctx.strokeStyle = "rgba(252, 244, 220, 0.55)";
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(0, -15);
        ctx.lineTo(0, 15);
        ctx.moveTo(-12, 0);
        ctx.lineTo(12, 0);
        ctx.stroke();
        ctx.restore();
      };

      const yA = 176 - (kA / 100) * 124;
      const yB = 176 - (kB / 100) * 124;
      drawDiamondKite(76, 196 + Math.sin(time * 2.2) * 16, yA, "#d96b43", "#fae69e");
      drawDiamondKite(404, 284 - Math.sin(time * 2.0) * 16, yB, "#3f8f7b", "#9de0be");

      drawDiegeticBar(ctx, glowCtx, { x: 24, y: 242, w: 176, h: 13, ratio: kA / 100, colorA: "#d96b43", colorB: "#fae69e", label: "SUNBURST", valueText: `${Math.round(kA)}M` });
      drawDiegeticBar(ctx, glowCtx, { x: 280, y: 242, w: 176, h: 13, ratio: kB / 100, colorA: "#3f8f7b", colorB: "#9de0be", label: "ZEPHYR", valueText: `${Math.round(kB)}M` });
    },
    renderLayer8({ ctx, W, H, time }) {
      drawForegroundFrame(ctx, W, H, time, "ferns");
    },
    renderLayer9({ setAmbient, addLight }) {
      setAmbient("#241c38", 0.14);
      addLight(240, 82, 130, "#fae69e", 0.72, 0.03);
    }
  };
}
