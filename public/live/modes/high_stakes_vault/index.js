// Mode 41: High-Stakes Vault — CSS 3D Multi-Tier Cut-Paper Pyramid Vault Climb
// Primary Engine: ENGINE_F_CSS3D_HYBRID (CSS 3D `preserve-3d` Stepped Washi Pyramid + Canvas VFX)
// Fallback / Preview: ENGINE_E_CANVAS_ART (PAPERCRAFT_SHADOWTHEATER)
// Readability Surface: warm-parchment
// Strictly ZERO SVGs, ZERO Unicode emojis, and ZERO pure #000000/#FFFFFF shading.

import { triggerMaterialFoley } from "../../audio/foley-synth.js?v=1";
import {
  drawArticulatedAvatar,
  drawCutPaperLayer,
  drawDiegeticBar,
  drawForegroundFrame,
  drawNativePipelineDome,
  drawSmoothVolumetricCone
} from "../../live-stage.js?v=6";

function clampNum(val, lo, hi, fallback) {
  const n = Number(val);
  return Number.isFinite(n) ? Math.max(lo, Math.min(hi, n)) : fallback;
}

export function createMode() {
  let cssPyramid = null;

  return {
    id: "high_stakes_vault",
    name: "High-Stakes Vault",
    engine: "ENGINE_F_CSS3D_HYBRID",
    fallbackEngine: "ENGINE_E_CANVAS_ART",
    pipeline: "PAPERCRAFT_SHADOWTHEATER",
    readabilitySurface: "warm-parchment",
    primary: "#c94a38",
    accent: "#e8b44c",

    setupCss3D(domCtx) {
      const cols = ["#4d2638", "#662d3d", "#82383f", "#a3463e", "#c95840", "#e88a48"];
      const tiers = [];
      for (let t = 0; t < 6; t += 1) {
        const wPct = 62 - t * 8.5;
        const topPct = 69 - t * 7.8;
        const plane = domCtx.createPlane({
          width: `${wPct}%`,
          height: "9.5%",
          left: `${(100 - wPct) * 0.5}%`,
          top: `${topPct}%`,
          tint: cols[t],
          textureId: "washi_cardstock",
          border: "2px solid rgba(232, 180, 76, 0.85)"
        });
        plane.style.clipPath = "polygon(6% 0%, 94% 0%, 100% 100%, 0% 100%)";
        tiers.push(plane);
      }

      const apexSeal = domCtx.createPlane({
        width: "52px",
        height: "52px",
        left: "50%",
        top: "20%",
        tint: "#faeed7",
        textureId: "washi_cardstock",
        border: "2.5px solid rgba(232, 180, 76, 0.95)"
      });
      apexSeal.style.marginLeft = "-26px";
      apexSeal.style.marginTop = "-26px";
      apexSeal.style.clipPath = "polygon(50% 0%, 100% 50%, 50% 100%, 0% 50%)";
      cssPyramid = { tiers, apexSeal };
    },

    updateCss3D({ time }) {
      if (!cssPyramid) return;
      cssPyramid.tiers.forEach((plane, idx) => {
        const z = 8 + idx * 9 + Math.sin(time * 2.2 + idx * 0.5) * 2.5;
        plane.style.transform = `translateZ(${z.toFixed(1)}px) rotateX(12deg)`;
      });
      cssPyramid.apexSeal.style.transform = `translateZ(72px) rotateZ(${(time * 28).toFixed(1)}deg)`;
    },

    onEvent(ev, stage) {
      if (ev.type === "vault_climb") {
        triggerMaterialFoley("paper_fold");
        stage.audio?.play("paper_fold");
        if (ev.wager >= 3) stage.vfx.spawnCallout(240, 74, "3X CLIMB!", { color: "#fae69e" });
      } else if (ev.type === "seal_crumble") {
        stage.audio?.play("wrong_buzz");
        stage.vfx.burstDebris(240, 150, 8, { color: "#c94a38", groundY: 218 });
      }
    },
    step({ dt, vfx, H }) {
      if (Math.random() < dt * 7) vfx.spawnAmbientEmber(80 + Math.random() * 320, H - 30, { color: "#e8b44c" });
    },
    renderLayer0({ ctx, W, H, tension, time }) {
      drawNativePipelineDome(ctx, W, H, "PAPERCRAFT_SHADOWTHEATER", ["#1e1324", "#472336", "#9c523b"], tension, time);
    },
    renderLayer1({ ctx }) {
      ctx.fillStyle = "#faeed7";
      ctx.beginPath();
      ctx.arc(240, 62, 28, 0, Math.PI * 2);
      ctx.fill();
    },
    renderLayer2() {},
    renderLayer3({ ctx, glowCtx, H }) {
      drawSmoothVolumetricCone(ctx, glowCtx, 240, 34, 240, H, 36, 190, "#f2b866", 0.18);
    },
    renderLayer4() {},
    renderLayer5({ ctx }) {
      const cols = ["#4d2638", "#662d3d", "#82383f", "#a3463e", "#c95840", "#e88a48"];
      for (let t = 0; t < 6; t += 1) {
        const w = 330 - t * 48;
        const y = 196 - t * 22;
        drawCutPaperLayer(
          ctx,
          [[240 - w * 0.5, y + 22], [240 - w * 0.44, y], [240 + w * 0.44, y], [240 + w * 0.5, y + 22]],
          { fill: cols[t], creaseSplit: true, elevation: 3.5, foilEdge: true }
        );
      }
    },
    renderLayer6() {},
    renderLayer7({ ctx, glowCtx, modeState, players, time }) {
      const floorMap = modeState.floor_by_player || {};
      const wagerMap = modeState.wager_by_player || {};
      const list = players.length ? players.slice(0, 6) : [{ login_id: "p1" }, { login_id: "p2" }];

      list.forEach((p, idx) => {
        const lk = String(p.login_id || "").toLowerCase();
        const fl = clampNum(floorMap[lk], 1, 15, 4 + idx * 3);
        const wg = wagerMap[lk] || (idx % 3) + 1;
        const ratio = (fl - 1) / 14;
        const py = 198 - ratio * 120;
        const px = 240 + (idx - (list.length - 1) * 0.5) * (54 * (1 - ratio * 0.55));
        drawArticulatedAvatar(ctx, glowCtx, {
          x: px,
          y: py,
          scale: 1.25,
          color: wg === 3 ? "#e8b44c" : wg === 2 ? "#c94a38" : "#2d7a78",
          crowned: fl >= 12,
          anim: time + idx,
          label: ""
        });
      });

      drawDiegeticBar(ctx, glowCtx, { x: 96, y: 242, w: 288, h: 13, ratio: 0.75, colorA: "#c94a38", colorB: "#e8b44c", label: "CONFIDENCE WAGER", valueText: "1X / 2X / 3X" });
    },
    renderLayer8({ ctx, W, H, time }) {
      drawForegroundFrame(ctx, W, H, time, "pillars");
    },
    renderLayer9({ setAmbient, addLight }) {
      setAmbient("#1a1020", 0.24);
      addLight(240, 68, 120, "#faeed7", 0.85, 0.04);
    }
  };
}
