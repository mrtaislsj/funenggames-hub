// Mode 24: Shadowbox Puppet Duel — Multi-Plane CSS 3D Backlit Parchment Shadow Theater
// Primary Engine: ENGINE_F_CSS3D_HYBRID (CSS 3D `preserve-3d` Layered Puppet Silhouettes + Canvas VFX)
// Fallback / Preview: ENGINE_E_CANVAS_ART (PAPERCRAFT_SHADOWTHEATER)
// Readability Surface: warm-parchment
// Strictly ZERO SVGs, ZERO Unicode emojis, and ZERO pure #000000/#FFFFFF shading.

import { Spring1D } from "../../live-vfx.js?v=5";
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
  const pearlSpring = new Spring1D(0, 140, 15);
  let cssTheater = null;

  return {
    id: "shadowbox_puppet",
    name: "Shadowbox Puppet Duel",
    engine: "ENGINE_F_CSS3D_HYBRID",
    fallbackEngine: "ENGINE_E_CANVAS_ART",
    pipeline: "PAPERCRAFT_SHADOWTHEATER",
    readabilitySurface: "warm-parchment",
    primary: "#c94a38",
    accent: "#7fd1be",

    setupCss3D(domCtx) {
      // Backlit translucent amber parchment screen at negative Z
      const screen = domCtx.createPlane({
        width: "76%",
        height: "62%",
        left: "12%",
        top: "16%",
        tint: "#ecc98e",
        textureId: "washi_cardstock",
        border: "3px solid rgba(232, 180, 76, 0.85)"
      });
      screen.style.opacity = "0.34";
      screen.style.transform = "translateZ(-18px)";

      // Glowing Jade Pearl plane floating in positive Z
      const pearl = domCtx.createPlane({
        width: "34px",
        height: "34px",
        left: "50%",
        top: "50%",
        tint: "#7fd1be",
        textureId: "washi_cardstock",
        border: "2px solid rgba(250, 238, 215, 0.9)"
      });
      pearl.style.marginLeft = "-17px";
      pearl.style.marginTop = "-17px";
      pearl.style.borderRadius = "50%";
      pearl.style.boxShadow = "0 0 28px rgba(127, 209, 190, 0.82), 0 14px 20px rgba(24, 12, 20, 0.55)";

      const makePuppet = (tint) => {
        const torso = domCtx.createPlane({
          width: "54px",
          height: "118px",
          left: "50%",
          top: "52%",
          tint,
          textureId: "washi_cardstock",
          border: "1.5px solid rgba(232, 180, 76, 0.72)"
        });
        torso.style.marginLeft = "-27px";
        torso.style.marginTop = "-59px";
        torso.style.clipPath = "polygon(50% 0%, 88% 18%, 74% 38%, 100% 100%, 0% 100%, 26% 38%, 12% 18%)";

        const spear = domCtx.createPlane({
          width: "76px",
          height: "16px",
          left: "50%",
          top: "50%",
          tint: "#2b1622",
          textureId: "washi_cardstock",
          border: "1px solid rgba(232, 180, 76, 0.85)"
        });
        spear.style.marginTop = "-8px";
        return { torso, spear };
      };

      const phoenix = makePuppet("#21121c");
      const dragon = makePuppet("#1c1526");
      dragon.spear.style.marginLeft = "-76px";
      dragon.spear.style.transformOrigin = "100% 50%";
      phoenix.spear.style.marginLeft = "0px";
      phoenix.spear.style.transformOrigin = "0% 50%";

      cssTheater = { screen, pearl, phoenix, dragon };
    },

    updateCss3D({ time }) {
      if (!cssTheater) return;
      const offsetPct = (pearlSpring.value / 100) * 20;
      const pearlLeft = 50 + offsetPct;
      const bobY = Math.sin(time * 4.2) * 8;

      cssTheater.pearl.style.left = `${pearlLeft.toFixed(2)}%`;
      cssTheater.pearl.style.transform = `translateY(${bobY.toFixed(1)}px) translateZ(34px)`;

      const pLeft = Math.max(18, pearlLeft - 11);
      const dLeft = Math.min(82, pearlLeft + 11);
      const slashA = Math.sin(time * 7.2) * 18;
      const slashB = Math.cos(time * 6.8) * 18;

      cssTheater.phoenix.torso.style.left = `${pLeft.toFixed(2)}%`;
      cssTheater.phoenix.torso.style.transform = `translateZ(20px) rotateY(14deg)`;
      cssTheater.phoenix.spear.style.left = `${pLeft.toFixed(2)}%`;
      cssTheater.phoenix.spear.style.transform = `translateZ(26px) rotateZ(${slashA.toFixed(1)}deg)`;

      cssTheater.dragon.torso.style.left = `${dLeft.toFixed(2)}%`;
      cssTheater.dragon.torso.style.transform = `translateZ(20px) rotateY(-14deg)`;
      cssTheater.dragon.spear.style.left = `${dLeft.toFixed(2)}%`;
      cssTheater.dragon.spear.style.transform = `translateZ(26px) rotateZ(${slashB.toFixed(1)}deg)`;
    },

    onEnter() {
      pearlSpring.snap(0);
    },

    onEvent(ev, stage) {
      if (ev.type === "lantern_parry") {
        triggerMaterialFoley("wood_clack");
        stage.audio?.play("pentatonic_pluck", { pan: ev.team === "A" ? -0.4 : 0.4 });
        stage.vfx.burstSparks(240 + (Number(ev.pearl_pos) || 0) * 0.9, 134, 14, { color: "#7fd1be" });
      } else if (ev.type === "rod_tangle") {
        stage.audio?.play("puppet_clack");
      }
    },

    step({ modeState, dt, vfx, H }) {
      pearlSpring.setTarget(Number(modeState.pearl_pos) || 0);
      pearlSpring.step(dt);
      if (Math.random() < dt * 8) vfx.spawnAmbientEmber(60 + Math.random() * 360, H - 30, { color: "#f29f67" });
    },

    renderLayer0({ ctx, W, H, tension, time }) {
      drawNativePipelineDome(ctx, W, H, "PAPERCRAFT_SHADOWTHEATER", ["#2b1420", "#8c382c", "#f2b866"], tension, time);
    },
    renderLayer1({ ctx, W }) {
      drawCutPaperLayer(ctx, [[30, 34], [W - 30, 34], [W - 30, 214], [30, 214]], {
        fill: "#e6c48c",
        elevation: 2,
        foilEdge: true
      });
    },
    renderLayer2({ ctx }) {
      ctx.fillStyle = "rgba(64, 30, 38, 0.24)";
      ctx.beginPath();
      ctx.moveTo(60, 212);
      ctx.lineTo(160, 118);
      ctx.lineTo(240, 158);
      ctx.lineTo(330, 108);
      ctx.lineTo(420, 212);
      ctx.closePath();
      ctx.fill();
    },
    renderLayer3({ ctx, glowCtx, time }) {
      const fl = 1 + Math.sin(time * 12) * 0.05;
      drawSmoothVolumetricCone(ctx, glowCtx, 240, 210, 240, 34, 180 * fl, 260, "#f7b955", 0.22);
    },
    renderLayer4() {},
    renderLayer5({ ctx, W, H }) {
      drawTexturedBevelPanel(ctx, 20, 212, W - 40, H - 212, { baseColor: "#361e26", textureId: "oak_wood", radius: 3 });
    },
    renderLayer6() {},
    renderLayer7({ ctx, glowCtx, time }) {
      const px = 240 + (pearlSpring.value / 100) * 105;
      ctx.fillStyle = "#7fd1be";
      ctx.beginPath();
      ctx.arc(px, 134 + Math.sin(time * 4) * 3, 10, 0, Math.PI * 2);
      ctx.fill();
      if (glowCtx) {
        glowCtx.fillStyle = "rgba(127, 209, 190, 0.65)";
        glowCtx.beginPath();
        glowCtx.arc(px, 134, 20, 0, Math.PI * 2);
        glowCtx.fill();
      }

      const drawShadowWarrior = (wx, facingRight) => {
        const dir = facingRight ? 1 : -1;
        const armAng = Math.sin(time * 7 + wx) * 8;
        ctx.strokeStyle = "rgba(42, 22, 28, 0.55)";
        ctx.lineWidth = 1.3;
        ctx.beginPath();
        ctx.moveTo(wx, 152);
        ctx.lineTo(wx - dir * 6, 212);
        ctx.moveTo(wx + dir * 22, 136 + armAng);
        ctx.lineTo(wx + dir * 16, 212);
        ctx.stroke();

        drawCutPaperLayer(
          ctx,
          [[wx - 10, 122], [wx + 10, 122], [wx + 14, 174], [wx - 14, 174]],
          { fill: "#21121c", elevation: 3.5, foilEdge: true, bradAt: [wx, 134] }
        );
        drawCutPaperLayer(
          ctx,
          [[wx, 102], [wx + dir * 12, 110], [wx, 122], [wx - dir * 9, 112]],
          { fill: "#21121c", elevation: 4, foilEdge: true }
        );
        drawCutPaperLayer(
          ctx,
          [[wx + dir * 6, 132], [wx + dir * 32, 128 + armAng], [wx + dir * 28, 138 + armAng], [wx + dir * 6, 140]],
          { fill: "#2b1622", elevation: 4.5, foilEdge: true, bradAt: [wx + dir * 8, 136] }
        );
      };

      drawShadowWarrior(Math.max(66, px - 52), true);
      drawShadowWarrior(Math.min(414, px + 52), false);

      const norm = (100 - Math.max(-100, Math.min(100, pearlSpring.value))) / 200;
      drawDiegeticBar(ctx, glowCtx, { x: 110, y: 242, w: 260, h: 13, ratio: norm, colorA: "#c94a38", colorB: "#e8b44c", label: "PHOENIX", valueText: "DRAGON", segments: 10 });
    },
    renderLayer8({ ctx, W, H, time }) {
      drawForegroundFrame(ctx, W, H, time, "pillars");
    },
    renderLayer9({ setAmbient, addLight, time }) {
      const px = 240 + (pearlSpring.value / 100) * 105;
      setAmbient("#1c0e18", 0.3);
      addLight(240, 142, 145, "#f5b659", 0.85, 0.08);
      addLight(px, 134 + Math.sin(time * 4) * 3, 46, "#7fd1be", 0.8, 0.05);
    }
  };
}
