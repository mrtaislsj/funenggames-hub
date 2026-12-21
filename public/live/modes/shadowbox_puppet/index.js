// Mode 24: Shadowbox Puppet Duel — Multi-Plane CSS 3D Backlit Parchment Shadow Theater
// Primary Engine: ENGINE_F_CSS3D_HYBRID (CSS 3D `preserve-3d` Layered Puppet Silhouettes + Canvas VFX)
// Fallback / Preview: ENGINE_E_CANVAS_ART (PAPERCRAFT_SHADOWTHEATER)
// Readability Surface: warm-parchment
// Strictly ZERO SVGs, ZERO Unicode emojis, and ZERO pure #000000/#FFFFFF shading.

import { Spring1D } from "../../live-vfx.js?v=5";
import { triggerMaterialFoley } from "../../audio/foley-synth.js?v=3";
import {
  drawCutPaperLayer,
  drawDiegeticBar,
  drawForegroundFrame,
  drawNativePipelineDome,
  drawSmoothVolumetricCone,
  drawTexturedBevelPanel
} from "../../live-stage.js?v=7";

export function createMode() {
  const pearlSpring = new Spring1D(0, 140, 15);
  let cssTheater = null;
  const STRIP_W = 520;
  const FLOOR_Y = 212;
  // Scrolling cut-out silhouettes projected on the parchment screen
  const stripItems = [];
  for (let i = 0; i < 10; i += 1) stripItems.push({ kind: "lantern", x: i * 52, ph: i * 0.9 });
  stripItems.push({ kind: "pagoda", x: 70, ph: 0 });
  stripItems.push({ kind: "pagoda", x: 330, ph: 0 });
  for (const bx of [150, 166, 410, 424, 438]) stripItems.push({ kind: "bamboo", x: bx, ph: bx * 0.07 });
  stripItems.push({ kind: "crane", x: 230, ph: 0 });
  stripItems.push({ kind: "crane", x: 470, ph: 2 });

  function drawStripItem(ctx, glowCtx, it, x, time, isPreview) {
    if (it.kind === "lantern") {
      const sag = 8;
      ctx.strokeStyle = "rgba(64, 30, 38, 0.45)";
      ctx.lineWidth = 0.8;
      ctx.beginPath();
      ctx.moveTo(x, 46);
      ctx.quadraticCurveTo(x + 26, 46 + sag * 2, x + 52, 46);
      ctx.stroke();
      const lx = x + 26;
      const sw = Math.sin(time * 1.5 + it.ph) * 0.12;
      ctx.save();
      ctx.translate(lx, 54);
      ctx.rotate(sw);
      ctx.fillStyle = "rgba(64, 30, 38, 0.55)";
      ctx.fillRect(-0.4, 0, 0.8, 4);
      ctx.fillRect(-4, 4, 8, 2);
      ctx.beginPath();
      ctx.ellipse(0, 12, 7, 7.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillRect(-4, 18.5, 8, 2);
      ctx.fillRect(-0.4, 20.5, 0.8, 6);
      // Cut-out rib slits glowing through
      ctx.fillStyle = "rgba(247, 185, 85, 0.65)";
      ctx.fillRect(-4.5, 11, 9, 1);
      ctx.fillRect(-0.5, 6.5, 1, 11);
      ctx.restore();
      if (glowCtx && !isPreview) {
        glowCtx.fillStyle = "rgba(247, 185, 85, 0.16)";
        glowCtx.beginPath();
        glowCtx.arc(lx, 66, 9, 0, Math.PI * 2);
        glowCtx.fill();
      }
    } else if (it.kind === "pagoda") {
      ctx.fillStyle = "rgba(64, 30, 38, 0.3)";
      for (let t = 0; t < 3; t += 1) {
        const ty = 160 + t * 16;
        const hw = 12 + t * 5;
        ctx.beginPath();
        ctx.moveTo(x - hw - 5, ty + 3);
        ctx.quadraticCurveTo(x - hw, ty - 1, x - 3, ty - 6);
        ctx.lineTo(x + 3, ty - 6);
        ctx.quadraticCurveTo(x + hw, ty - 1, x + hw + 5, ty + 3);
        ctx.closePath();
        ctx.fill();
        ctx.fillRect(x - hw + 4, ty + 3, (hw - 4) * 2, 10);
      }
      ctx.fillRect(x - 0.8, 144, 1.6, 12);
    } else if (it.kind === "bamboo") {
      const lean = Math.sin(time * 0.9 + it.ph) * 3;
      ctx.strokeStyle = "rgba(64, 30, 38, 0.32)";
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(x, FLOOR_Y);
      ctx.quadraticCurveTo(x + lean * 0.4, 150, x + lean, 96);
      ctx.stroke();
      ctx.fillStyle = "rgba(64, 30, 38, 0.32)";
      for (let k = 0; k < 3; k += 1) {
        const ly = 110 + k * 24;
        const lxp = x + lean * (1 - (ly - 96) / 116);
        ctx.beginPath();
        ctx.ellipse(lxp + 6, ly, 7, 1.6, -0.4, 0, Math.PI * 2);
        ctx.fill();
      }
    } else {
      const cy = 82 + Math.sin(time * 0.8 + it.ph) * 6;
      const flap = Math.sin(time * 4 + it.ph) * 5;
      ctx.fillStyle = "rgba(64, 30, 38, 0.4)";
      ctx.beginPath();
      ctx.moveTo(x - 12, cy + 1);
      ctx.lineTo(x + 10, cy - 1);
      ctx.lineTo(x + 14, cy - 3);
      ctx.lineTo(x + 10, cy + 1);
      ctx.lineTo(x - 2, cy + 2);
      ctx.lineTo(x - 6, cy - 6 - flap);
      ctx.lineTo(x - 4, cy + 1);
      ctx.closePath();
      ctx.fill();
    }
  }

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
      if (ev.type === "lantern_parry" || ev.type === "puppet_stance_locked") {
        triggerMaterialFoley("wood_clack");
        stage?.audio?.play?.("pentatonic_pluck", { pan: ev.team === "A" ? -0.4 : 0.4 });
        stage?.vfx?.burstSparks?.(240 + (Number(ev.pearl_pos) || 0) * 0.9, 134, 14, { color: "#7fd1be" });
      } else if (ev.type === "shadow_stance_clash") {
        stage?.audio?.play?.("gong_resonance");
        stage?.vfx?.heavyImpact?.(240, 132, "#fae27a", 0.85, 160);
      } else if (ev.type === "lantern_wick_trimmed") {
        stage?.audio?.play?.("lantern_whoosh");
      } else if (ev.type === "rod_tangle") {
        stage?.audio?.play?.("puppet_clack");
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
    renderLayer4({ ctx, glowCtx, W, time, isPreview }) {
      ctx.save();
      ctx.beginPath();
      ctx.rect(32, 36, W - 64, FLOOR_Y - 38);
      ctx.clip();
      const scroll = time * 11;
      for (let i = 0; i < stripItems.length; i += 1) {
        const it = stripItems[i];
        const x = ((((it.x - scroll) % STRIP_W) + STRIP_W) % STRIP_W) - 40;
        if (x < -60 || x > W + 10) continue;
        drawStripItem(ctx, glowCtx, it, x, time, isPreview);
      }
      ctx.restore();
    },
    renderLayer5({ ctx, W, H }) {
      drawTexturedBevelPanel(ctx, 20, 212, W - 40, H - 212, { baseColor: "#361e26", textureId: "oak_wood", radius: 3 });
    },
    renderLayer6({ ctx, glowCtx, W, H, time, isPreview, drawScanlineReflection }) {
      const px = 240 + (pearlSpring.value / 100) * 105;
      const wL = Math.max(66, px - 52);
      const wR = Math.min(414, px + 52);

      // Lacquered stage lip mirrors the backlit screen, warriors and pearl
      if (!isPreview && typeof drawScanlineReflection === "function") {
        drawScanlineReflection(FLOOR_Y, Math.min(44, H - FLOOR_Y), 0.22, 1.2, (r) => {
          r.fillStyle = "rgba(242, 184, 102, 0.75)";
          r.fillRect(30, 150, W - 60, FLOOR_Y - 150);
          r.fillStyle = "#21121c";
          r.fillRect(wL - 12, 122, 24, 52);
          r.fillRect(wR - 12, 122, 24, 52);
          r.fillRect(wL - 7, 174, 2, 38);
          r.fillRect(wR + 5, 174, 2, 38);
          r.fillStyle = "#7fd1be";
          r.beginPath();
          r.arc(px, 134 + Math.sin(time * 4) * 3, 10, 0, Math.PI * 2);
          r.fill();
        });
      }

      // Warm bounce light spilling from the lamp onto the boards
      ctx.save();
      const fl = 1 + Math.sin(time * 12) * 0.05;
      const bounce = ctx.createLinearGradient(0, FLOOR_Y, 0, Math.min(H, FLOOR_Y + 40));
      bounce.addColorStop(0, `rgba(245, 182, 89, ${(0.2 * fl).toFixed(3)})`);
      bounce.addColorStop(1, "rgba(245, 182, 89, 0)");
      ctx.fillStyle = bounce;
      ctx.fillRect(20, FLOOR_Y, W - 40, 40);

      // Contact shadows: rod tips, warrior feet, hovering pearl
      ctx.fillStyle = "rgba(28, 12, 20, 0.45)";
      for (const [wx, dir] of [[wL, 1], [wR, -1]]) {
        ctx.beginPath();
        ctx.ellipse(wx - dir * 6, FLOOR_Y + 2, 6, 1.6, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.ellipse(wx + dir * 16, FLOOR_Y + 2, 5, 1.4, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.ellipse(wx, FLOOR_Y + 5, 16, 2.4, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      const bob = Math.sin(time * 4) * 3;
      ctx.fillStyle = `rgba(28, 12, 20, ${(0.3 - bob * 0.03).toFixed(3)})`;
      ctx.beginPath();
      ctx.ellipse(px, FLOOR_Y + 8, 12 + bob, 2.2, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      if (glowCtx) {
        glowCtx.fillStyle = `rgba(245, 182, 89, ${(0.16 * fl).toFixed(3)})`;
        glowCtx.beginPath();
        glowCtx.ellipse(240, FLOOR_Y + 6, 150, 8, 0, 0, Math.PI * 2);
        glowCtx.fill();
        glowCtx.fillStyle = "rgba(127, 209, 190, 0.14)";
        glowCtx.beginPath();
        glowCtx.ellipse(px, FLOOR_Y + 8, 18, 3, 0, 0, Math.PI * 2);
        glowCtx.fill();
      }
    },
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
