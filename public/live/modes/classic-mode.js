// Mode 1: Classic Live Stage — Grand Championship Studio Diorama (BRUSHED_TACTILE_DIORAMA)
// Pleated crimson-indigo velvet curtains, brass marquee bulbs, volumetric stage spots,
// glowing light-stick crowd wave, varnished oak & polished marble risers, holographic score pillars, confetti cannons.
// Strictly ZERO Unicode emojis, ZERO SVG elements, ZERO aliased pixel tiles, ZERO pure #000000/#FFFFFF.

import { Spring1D } from "../live-vfx.js?v=5";
import {
  drawArticulatedAvatar,
  drawForegroundFrame,
  drawNativePipelineDome,
  drawSmoothVolumetricCone,
  drawTexturedBevelPanel,
  hexAlpha,
  lerpHex,
  traceRoundRect
} from "../live-stage.js?v=5";

export function createClassicModeRenderer() {
  const riserSprings = Array.from({ length: 5 }, () => new Spring1D(0.22, 125, 15));
  let lastPhaseKey = "";

  function drawPleatedCurtain(ctx, x, y, w, h, folds, time, flip = false) {
    const foldW = w / folds;
    for (let i = 0; i < folds; i += 1) {
      const fx = x + i * foldW;
      const sway = Math.sin(time * 2.2 + i * 0.8) * 1.8 * (flip ? -1 : 1);
      const g = ctx.createLinearGradient(fx, y, fx + foldW, y);
      g.addColorStop(0, "#3b1736");
      g.addColorStop(0.45, "#8f2447");
      g.addColorStop(1, "#261029");
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.moveTo(fx, y);
      ctx.lineTo(fx + foldW + 0.6, y);
      ctx.quadraticCurveTo(fx + foldW + sway, y + h * 0.55, fx + foldW * 0.92 + sway, y + h);
      ctx.quadraticCurveTo(fx + foldW * 0.5 + sway, y + h + 3, fx + sway, y + h);
      ctx.closePath();
      ctx.fill();
    }
    // Braided gold trim hem
    ctx.strokeStyle = "#f2c45a";
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(x, y + h);
    ctx.lineTo(x + w, y + h);
    ctx.stroke();
  }

  function drawContenders(ctx, glowCtx, players, time) {
    const sorted = [...players].sort((a, b) => (Number(b.score) || 0) - (Number(a.score) || 0));
    const slots = [2, 0, 1, 3, 4]; // Center #1 champion flanked by #2, #3, #4, #5
    const colors = ["#f2c45a", "#5ec8f8", "#f26b83", "#6be0a8", "#cfa8f8"];

    for (let s = 0; s < 5; s += 1) {
      const rankIdx = slots[s];
      const p = sorted[rankIdx];
      const cx = 112 + s * 64;
      const ratio = riserSprings[rankIdx].value;
      const riserH = 18 + ratio * 58;
      const topY = 204 - riserH;

      // Holographic Score Pillar behind Contender
      const holoGrad = ctx.createLinearGradient(cx, topY - 42, cx, topY);
      holoGrad.addColorStop(0, hexAlpha(colors[rankIdx], 0.04));
      holoGrad.addColorStop(1, hexAlpha(colors[rankIdx], 0.34));
      ctx.fillStyle = holoGrad;
      traceRoundRect(ctx, cx - 13, topY - 42, 26, 40, 3);
      ctx.fill();
      if (glowCtx) {
        glowCtx.fillStyle = hexAlpha(colors[rankIdx], 0.28);
        glowCtx.fillRect(cx - 11, topY - 34, 22, 32);
      }

      // Brushed Brass / Varnished Oak Podium Riser
      drawTexturedBevelPanel(ctx, cx - 23, topY, 46, riserH, {
        baseColor: rankIdx === 0 ? "#b8842e" : "#4f3628",
        litColor: rankIdx === 0 ? "#fae69e" : "#9c6b49",
        textureId: rankIdx === 0 ? "brushed_metal" : "oak_wood",
        textureAlpha: 0.28,
        radius: 3,
        rivets: true
      });

      drawArticulatedAvatar(ctx, glowCtx, {
        x: cx,
        y: topY - 9,
        scale: 1.48,
        color: colors[rankIdx],
        pose: rankIdx === 0 ? "cheer" : "idle",
        crowned: rankIdx === 0,
        anim: time + rankIdx * 0.6,
        label: p ? p.display_name : `Rank ${rankIdx + 1}`
      });
    }
  }

  return {
    pipeline: "BRUSHED_TACTILE_DIORAMA",

    onEnter() {
      lastPhaseKey = "";
      riserSprings.forEach((s) => s.snap(0.22));
    },

    step({ room, players, dt, vfx, audio, W, H }) {
      const phase = String(room?.phase || "lobby");
      const qIdx = Number(room?.current_index) || 0;
      const pKey = `${phase}:${qIdx}`;
      if (pKey !== lastPhaseKey) {
        const prev = lastPhaseKey;
        lastPhaseKey = pKey;
        if (prev && (phase === "reveal" || phase === "podium")) {
          audio?.play("reveal");
          audio?.play("crowd_cheer");
          vfx.zoomPunch(0.04);
          vfx.spawnShockwave(240, 120, { color: "#fff0a6", endSize: 92, maxLife: 0.5 });
          vfx.burstConfetti(62, 186, 28);
          vfx.burstConfetti(240, 130, 36);
          vfx.burstConfetti(418, 186, 28);
        }
      }

      const sorted = [...players].sort((a, b) => (Number(b.score) || 0) - (Number(a.score) || 0));
      const topScore = Math.max(1000, Number(sorted[0]?.score) || 1000);
      for (let i = 0; i < 5; i += 1) {
        const p = sorted[i];
        const target = p ? Math.max(0.22, Math.min(1, (Number(p.score) || 0) / topScore)) : 0.24 + (4 - i) * 0.14;
        riserSprings[i].setTarget(target);
        riserSprings[i].step(dt);
      }

      if (Math.random() < dt * 8) {
        vfx.spawnWeather(W, H, "motes", 1, { color: "#fff0a6" });
      }
    },

    renderLayer0({ ctx, W, H, tension, time }) {
      drawNativePipelineDome(ctx, W, H, "BRUSHED_TACTILE_DIORAMA", ["#151a30", "#262f54", "#453866"], tension, time);
    },

    renderLayer1({ ctx, W }) {
      // Grand Theater Arched Acoustic Colonnade
      drawTexturedBevelPanel(ctx, 20, 38, W - 40, 108, {
        baseColor: "#252e4d",
        textureId: "brushed_metal",
        radius: 6,
        rivets: true
      });
      for (let i = 0; i < 7; i += 1) {
        const ax = 42 + i * 60;
        ctx.fillStyle = "#161b30";
        ctx.beginPath();
        ctx.moveTo(ax, 140);
        ctx.lineTo(ax, 76);
        ctx.arc(ax + 18, 76, 18, Math.PI, 0);
        ctx.lineTo(ax + 36, 140);
        ctx.closePath();
        ctx.fill();
      }
    },

    renderLayer2({ ctx, W, time }) {
      drawPleatedCurtain(ctx, 4, 14, 72, 168, 5, time, false);
      drawPleatedCurtain(ctx, W - 76, 14, 72, 168, 5, time + 0.6, true);
      drawPleatedCurtain(ctx, 0, 0, W, 24, 16, time * 0.7, false);
    },

    renderLayer3({ ctx, glowCtx, time, H }) {
      for (let i = 0; i < 3; i += 1) {
        const sx = 110 + i * 130;
        const dstX = sx + Math.sin(time * 1.4 + i * 2.1) * 46;
        drawSmoothVolumetricCone(ctx, glowCtx, sx, 20, dstX, H - 34, 10, 62, i === 1 ? "#fae69e" : "#8cf2ff", 0.2);
      }
    },

    renderLayer4({ ctx, glowCtx, W, time, room }) {
      // Cheering Audience Light-Stick Wave + Brass Marquee Bulbs
      const waveOn = room?.phase === "reveal" || room?.phase === "podium";
      for (let row = 0; row < 2; row += 1) {
        const baseY = 180 + row * 12;
        for (let i = 0; i < 24; i += 1) {
          const cx = 82 + i * 13.8;
          const lift = waveOn ? Math.max(0, Math.sin(time * 6 - i * 0.4)) * 7 : Math.sin(time * 2.4 + i) * 1.5;
          ctx.fillStyle = "#192038";
          ctx.beginPath();
          ctx.arc(cx, baseY - lift * 0.4, 4.2, 0, Math.PI * 2);
          ctx.fill();
          const stickCol = (i + row) % 2 === 0 ? "#8cf2ff" : "#fae69e";
          ctx.strokeStyle = stickCol;
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.moveTo(cx + 3, baseY - 2 - lift);
          ctx.lineTo(cx + 4.5, baseY - 8 - lift);
          ctx.stroke();
        }
      }

      // Chasing Brass Marquee Bulbs
      for (let i = 0; i < 19; i += 1) {
        const lit = (i + Math.floor(time * 7)) % 3 === 0;
        const bx = 36 + i * 22.6;
        ctx.fillStyle = lit ? "#fdf6e2" : "#8c5c20";
        ctx.beginPath();
        ctx.arc(bx, 23, 2.2, 0, Math.PI * 2);
        ctx.fill();
        if (lit && glowCtx) {
          glowCtx.fillStyle = "#fae69e";
          glowCtx.beginPath();
          glowCtx.arc(bx, 23, 5, 0, Math.PI * 2);
          glowCtx.fill();
        }
      }
    },

    renderLayer5({ ctx, W, H }) {
      // Varnished Oak Stage Lip + Glossy Polished Stage Floor + Brass Confetti Cannons
      drawTexturedBevelPanel(ctx, 6, 198, W - 12, 12, {
        baseColor: "#78492a",
        textureId: "oak_wood",
        radius: 2,
        rivets: false
      });
      const deckGrad = ctx.createLinearGradient(0, 206, 0, H);
      deckGrad.addColorStop(0, "#2c3657");
      deckGrad.addColorStop(1, "#161c33");
      ctx.fillStyle = deckGrad;
      ctx.fillRect(14, 206, W - 28, H - 206);

      for (const cx of [54, W - 68]) {
        drawTexturedBevelPanel(ctx, cx, 186, 14, 18, {
          baseColor: "#c99236",
          litColor: lerpHex("#c99236", "#fdf6e2", 0.45),
          textureId: "brushed_metal",
          radius: 3,
          rivets: true
        });
      }
    },

    renderLayer6({ players, time, drawScanlineReflection }) {
      drawScanlineReflection(206, 44, 0.24, 1.1, (rCtx) => {
        drawContenders(rCtx, null, players, time);
      });
    },

    renderLayer7({ ctx, glowCtx, players, time }) {
      drawContenders(ctx, glowCtx, players, time);
    },

    renderLayer8({ ctx, W, H, time }) {
      drawForegroundFrame(ctx, W, H, time, "pillars");
    },

    renderLayer9({ setAmbient, addLight, W, time }) {
      setAmbient("#13152b", 0.22);
      addLight(240 + Math.sin(time * 1.4) * 38, 145, 98, "#fae69e", 0.82, 0.05);
      addLight(110, 165, 74, "#8cf2ff", 0.62, 0.06);
      addLight(W - 110, 165, 74, "#ff8ec4", 0.62, 0.06);
    }
  };
}
