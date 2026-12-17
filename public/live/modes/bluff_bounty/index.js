// Mode 46: Bluff & Bounty — CSS 3D Flipping Parchment Dossier Cards & Crimson Wax Seals
// Primary Engine: ENGINE_F_CSS3D_HYBRID (CSS 3D `preserve-3d` Dossier Cards + Canvas VFX)
// Fallback / Preview: ENGINE_E_CANVAS_ART (PAPERCRAFT_SHADOWTHEATER)
// Readability Surface: warm-parchment
// Strictly ZERO SVGs, ZERO Unicode emojis, and ZERO pure #000000/#FFFFFF shading.

import { triggerMaterialFoley } from "../../audio/foley-synth.js?v=1";
import {
  drawCutPaperLayer,
  drawDiegeticBar,
  drawForegroundFrame,
  drawNativePipelineDome,
  drawSmoothVolumetricCone,
  drawTexturedBevelPanel
} from "../../live-stage.js?v=6";

export function createMode() {
  let cssDossiers = null;
  let flipPulse = 0;

  return {
    id: "bluff_bounty",
    name: "Bluff & Bounty",
    engine: "ENGINE_F_CSS3D_HYBRID",
    fallbackEngine: "ENGINE_E_CANVAS_ART",
    pipeline: "PAPERCRAFT_SHADOWTHEATER",
    readabilitySurface: "warm-parchment",
    primary: "#c94a38",
    accent: "#e8b44c",

    setupCss3D(domCtx) {
      const cards = [];
      const seals = [];
      for (let i = 0; i < 4; i += 1) {
        const leftPct = 17 + i * 22;
        const card = domCtx.createPlane({
          width: "16%",
          height: "38%",
          left: `${leftPct - 8}%`,
          top: "29%",
          tint: "#efe0c4",
          textureId: "washi_cardstock",
          border: "2px solid rgba(232, 180, 76, 0.9)"
        });
        const seal = domCtx.createPlane({
          width: "30px",
          height: "30px",
          left: `${leftPct}%`,
          top: "52%",
          tint: "#b82d38",
          textureId: "washi_cardstock",
          border: "2px solid rgba(232, 180, 76, 0.95)"
        });
        seal.style.marginLeft = "-15px";
        seal.style.marginTop = "-15px";
        seal.style.borderRadius = "50%";
        cards.push(card);
        seals.push(seal);
      }
      cssDossiers = { cards, seals };
    },

    onEventCss3D(ev) {
      if (ev.type === "wax_seal_truth" || ev.type === "dossier_filed") {
        flipPulse = 1.0;
      }
    },

    updateCss3D({ dt, time }) {
      if (flipPulse > 0) flipPulse = Math.max(0, flipPulse - dt * 1.4);
      if (!cssDossiers) return;

      cssDossiers.cards.forEach((card, idx) => {
        const hoverY = Math.sin(time * 2.2 + idx * 0.8) * 6;
        const rotY = Math.sin(time * 1.4 + idx) * 14 + flipPulse * 180;
        card.style.transform = `translateY(${hoverY.toFixed(1)}px) translateZ(24px) rotateY(${rotY.toFixed(1)}deg)`;
        cssDossiers.seals[idx].style.transform = `translateY(${hoverY.toFixed(1)}px) translateZ(34px) rotateY(${rotY.toFixed(1)}deg)`;
      });
    },

    onEvent(ev, stage) {
      if (ev.type === "dossier_filed" || ev.type === "wax_seal_truth") {
        triggerMaterialFoley("paper_fold");
        stage.audio?.play("paper_fold");
      } else if (ev.type === "bluff_steal") {
        stage.audio?.play("coin_cascade", { count: 4 });
      }
    },
    step({ dt, vfx, H }) {
      if (Math.random() < dt * 5) vfx.spawnAmbientEmber(90 + Math.random() * 300, H - 30, { color: "#e8b44c" });
    },
    renderLayer0({ ctx, W, H, tension, time }) {
      drawNativePipelineDome(ctx, W, H, "PAPERCRAFT_SHADOWTHEATER", ["#1f1424", "#452436", "#8c4d3b"], tension, time);
    },
    renderLayer1({ ctx, W }) {
      drawTexturedBevelPanel(ctx, 20, 28, W - 40, 186, { baseColor: "#4a2c20", textureId: "oak_wood", radius: 6 });
    },
    renderLayer2() {},
    renderLayer3({ ctx, glowCtx, H }) {
      drawSmoothVolumetricCone(ctx, glowCtx, 240, 0, 240, H, 60, 250, "#faeed7", 0.18);
    },
    renderLayer4() {},
    renderLayer5() {},
    renderLayer6() {},
    renderLayer7({ ctx, glowCtx, modeState, time }) {
      for (let i = 0; i < 4; i += 1) {
        const cx = 86 + i * 102;
        const cy = 128 + Math.sin(time * 2.2 + i) * 3;
        drawCutPaperLayer(
          ctx,
          [[cx - 38, cy - 48], [cx + 38, cy - 48], [cx + 38, cy + 48], [cx - 38, cy + 48]],
          { fill: "#efe0c4", creaseSplit: false, elevation: 5, foilEdge: true }
        );
        ctx.fillStyle = "#b82d38";
        ctx.beginPath();
        ctx.arc(cx, cy + 16, 11, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = "#e8b44c";
        ctx.lineWidth = 1.2;
        ctx.stroke();

        ctx.fillStyle = "#3b242c";
        ctx.fillRect(cx - 24, cy - 28, 48, 3);
        ctx.fillRect(cx - 24, cy - 18, 38, 3);
        ctx.fillRect(cx - 24, cy - 8, 42, 3);
      }

      const pool = Number(modeState.bounty_pool) || 150;
      drawDiegeticBar(ctx, glowCtx, {
        x: 96,
        y: 242,
        w: 288,
        h: 13,
        ratio: Math.min(1, pool / 300),
        colorA: "#c94a38",
        colorB: "#e8b44c",
        label: "BLUFFER BOUNTY POT",
        valueText: `${pool} COINS`
      });
    },
    renderLayer8({ ctx, W, H, time }) {
      drawForegroundFrame(ctx, W, H, time, "pillars");
    },
    renderLayer9({ setAmbient, addLight }) {
      setAmbient("#1a1020", 0.22);
      addLight(240, 128, 150, "#faeed7", 0.8, 0.04);
    }
  };
}
