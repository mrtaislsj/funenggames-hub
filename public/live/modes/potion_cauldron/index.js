// Mode 8: Potion Cauldron — Candlelit Enchanted Glass Greenhouse
// Primary Engine: ENGINE_E_CANVAS_ART (High-DPI Cold-Press Gouache & Watercolor Canvas 2D)
// Readability Surface: warm-parchment
// Strictly ZERO SVGs, ZERO Unicode emojis, and ZERO pure #000000/#FFFFFF shading.

import { Spring1D } from "../../live-vfx.js?v=5";
import {
  drawCausticLiquid,
  drawDiegeticBar,
  drawForegroundFrame,
  drawGouacheCluster,
  drawNativePipelineDome,
  drawSmoothVolumetricCone,
  drawTexturedBevelPanel
} from "../../live-stage.js?v=7";

export function createMode() {
  const fillA = new Spring1D(0.25, 110, 15);
  const fillB = new Spring1D(0.25, 110, 15);

  return {
    id: "potion_cauldron",
    name: "Potion Cauldron",
    engine: "ENGINE_E_CANVAS_ART",
    fallbackEngine: "ENGINE_E_CANVAS_ART",
    pipeline: "PAINTERLY_STORYBOOK",
    readabilitySurface: "warm-parchment",
    primary: "#9e4ef2",
    accent: "#1fb879",

    onEnter() {
      fillA.snap(0.25);
      fillB.snap(0.25);
    },
    onEvent(ev, stage) {
      const cx = ev.team === "A" ? 142 : 338;
      if (ev.type === "ingredient_drop") {
        stage.audio?.play("bubble_pop");
        stage.vfx.burstLiquid(cx, 152, 12, { color: ev.team === "A" ? "#e8cdfc" : "#8cf0b6", glow: true });
      } else if (ev.type === "sour_slime") {
        stage.audio?.play("slime_splat");
        stage.vfx.burstLiquid(cx, 140, 20, { color: "#8cf0b6", glow: true });
        stage.vfx.spawnCallout(cx, 112, "SOUR SLIME!", { color: "#8cf0b6" });
      } else if (ev.type === "potion_brewed") {
        stage.audio?.play("potion_overflow");
        stage.vfx.heavyImpact(cx, 142, ev.team === "A" ? "#9e4ef2" : "#1fb879", 0.95, 206);
        stage.vfx.spawnCallout(cx, 102, `POTION #${ev.brewed}!`, { color: "#fff0a6" });
      } else if (ev.type === "elixir_reagent") {
        stage?.audio?.play?.(ev.matched ? "glass_chime" : "potion_bubble");
        stage?.vfx?.burstLiquid?.(cx, 148, 14, { color: "#fae27a", glow: true });
      } else if (ev.type === "hearth_fanned") {
        stage?.audio?.play?.("burner_whoosh");
      }
    },
    step({ modeState, dt, vfx, W, H }) {
      fillA.setTarget(Math.max(0.14, (Number(modeState.cauldrons?.A?.fill ?? modeState.fill_a) || 0) / 100));
      fillB.setTarget(Math.max(0.14, (Number(modeState.cauldrons?.B?.fill ?? modeState.fill_b) || 0) / 100));
      fillA.step(dt);
      fillB.step(dt);
      if (Math.random() < dt * 9) vfx.spawnWeather(W, H, "fireflies", 1, { color: "#9ef7d4" });
    },
    renderLayer0({ ctx, W, H, tension, time }) {
      drawNativePipelineDome(ctx, W, H, "PAINTERLY_STORYBOOK", ["#221738", "#3b2c5e", "#63497d"], tension, time);
    },
    renderLayer1({ ctx, W }) {
      ctx.fillStyle = "#261e45";
      ctx.beginPath();
      ctx.moveTo(0, 182);
      ctx.quadraticCurveTo(120, 146, 240, 168);
      ctx.quadraticCurveTo(360, 144, W, 178);
      ctx.lineTo(W, 210);
      ctx.lineTo(0, 210);
      ctx.closePath();
      ctx.fill();
    },
    renderLayer2({ ctx, W }) {
      ctx.strokeStyle = "#3b3554";
      ctx.lineWidth = 5;
      for (let x = 24; x < W; x += 108) {
        ctx.beginPath();
        ctx.moveTo(x, 200);
        ctx.lineTo(x, 54);
        ctx.arc(x + 54, 54, 54, Math.PI, 0);
        ctx.stroke();
      }
      drawTexturedBevelPanel(ctx, 24, 76, W - 48, 7, { baseColor: "#70452a", textureId: "oak_wood", radius: 2 });
    },
    renderLayer3({ ctx, glowCtx, H }) {
      drawSmoothVolumetricCone(ctx, glowCtx, 142, 16, 142, H, 18, 78, "#e8cdfc", 0.14);
      drawSmoothVolumetricCone(ctx, glowCtx, 338, 16, 338, H, 18, 78, "#9ef7d4", 0.14);
    },
    renderLayer4({ ctx, glowCtx, time }) {
      for (let i = 0; i < 9; i += 1) {
        const vx = 44 + i * 46;
        const col = i % 2 === 0 ? "#cfa8f8" : "#7be3b5";
        ctx.fillStyle = col;
        ctx.beginPath();
        ctx.arc(vx, 71, 4.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillRect(vx - 1.5, 63, 3, 5);
        drawGouacheCluster(ctx, vx + 18 + Math.sin(time * 2 + i) * 1.5, 24, 9, 13, {
          baseColor: "#3e7d63",
          litColor: "#8bd4a8",
          dabs: 4,
          seed: i
        });
      }
      const fl = 1 + Math.sin(time * 11) * 0.15;
      ctx.fillStyle = "#fcf4dc";
      ctx.beginPath();
      ctx.ellipse(240, 114, 3 * fl, 5.5 * fl, 0, 0, Math.PI * 2);
      ctx.fill();
      if (glowCtx) {
        glowCtx.fillStyle = "rgba(255, 210, 120, 0.45)";
        glowCtx.beginPath();
        glowCtx.arc(240, 114, 16, 0, Math.PI * 2);
        glowCtx.fill();
      }
    },
    renderLayer5({ ctx, W, H }) {
      drawTexturedBevelPanel(ctx, 28, 198, W - 56, 12, { baseColor: "#784a2c", textureId: "oak_wood", radius: 3 });
      drawTexturedBevelPanel(ctx, 0, 210, W, H - 210, { baseColor: "#38344f", textureId: "watercolor_paper", radius: 0 });
    },
    renderLayer6({ ctx }) {
      ctx.fillStyle = "rgba(18, 12, 30, 0.42)";
      ctx.beginPath();
      ctx.ellipse(142, 199, 30, 4.5, 0, 0, Math.PI * 2);
      ctx.ellipse(338, 199, 30, 4.5, 0, 0, Math.PI * 2);
      ctx.fill();
    },
    renderLayer7({ ctx, glowCtx, modeState, time }) {
      const cA = modeState.cauldrons?.A || { brewed: modeState.potions_a ?? 2, fill: modeState.fill_a ?? 55, slime_blocks: 0 };
      const cB = modeState.cauldrons?.B || { brewed: modeState.potions_b ?? 2, fill: modeState.fill_b ?? 48, slime_blocks: 0 };

      const drawCauldron = (cx, data, ratio, liqCol, rimCol, label) => {
        for (let f = -2; f <= 2; f += 1) {
          const fh = 6 + Math.sin(time * 12 + f * 1.9) * 3;
          ctx.fillStyle = f % 2 === 0 ? "#f78e2c" : "#fae69e";
          ctx.beginPath();
          ctx.arc(cx + f * 6, 195 - fh * 0.3, 4.2, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.save();
        ctx.beginPath();
        ctx.ellipse(cx, 170, 31, 24, 0, 0, Math.PI * 2);
        const iron = ctx.createRadialGradient(cx - 9, 162, 4, cx, 172, 32);
        iron.addColorStop(0, "#595570");
        iron.addColorStop(0.6, "#2c283d");
        iron.addColorStop(1, "#1b1729");
        ctx.fillStyle = iron;
        ctx.fill();
        ctx.strokeStyle = "#191326";
        ctx.lineWidth = 1.5;
        ctx.stroke();

        ctx.beginPath();
        ctx.ellipse(cx, 170, 27, 20, 0, 0, Math.PI * 2);
        ctx.clip();
        drawCausticLiquid(ctx, glowCtx, cx - 28, 150, 56, 40, ratio, rimCol, liqCol, time);
        ctx.restore();

        ctx.fillStyle = "#3f3a54";
        ctx.strokeStyle = "#191326";
        ctx.lineWidth = 1.3;
        ctx.beginPath();
        ctx.ellipse(cx, 149, 27, 5.2, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        if ((Number(data.slime_blocks) || 0) > 0) {
          const wob = Math.sin(time * 9) * 2.5;
          drawGouacheCluster(ctx, cx, 142, 20 + wob, 8, {
            baseColor: "#3ac47d",
            litColor: "#a8f7c6",
            shadeColor: "#1b6b4c",
            dabs: 5,
            seed: 9
          });
        }

        drawDiegeticBar(ctx, glowCtx, {
          x: cx - 76,
          y: 242,
          w: 152,
          h: 13,
          ratio: (Number(data.fill) || 0) / 100,
          colorA: liqCol,
          colorB: rimCol,
          label,
          valueText: `${data.brewed || 0}/5`
        });
      };

      drawCauldron(142, cA, fillA.value, "#6c2bd9", "#e8cdfc", "AMETHYST");
      drawCauldron(338, cB, fillB.value, "#158a66", "#8cf0b6", "EMERALD");
    },
    renderLayer8({ ctx, W, H, time }) {
      drawForegroundFrame(ctx, W, H, time, "ferns");
    },
    renderLayer9({ setAmbient, addLight }) {
      setAmbient("#160e29", 0.26);
      addLight(142, 162, 76, "#e8cdfc", 0.82, 0.08);
      addLight(338, 162, 76, "#9ef7d4", 0.82, 0.08);
      addLight(240, 114, 54, "#ffd275", 0.72, 0.12);
    }
  };
}

export default createMode;
