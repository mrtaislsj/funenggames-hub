// Mode 48: Blind Auction House — CSS 3D Hinged Mystery Crate & Velvet Auction Hall
// Primary Engine: ENGINE_F_CSS3D_HYBRID (CSS 3D `preserve-3d` Hinged Mystery Crate + Canvas VFX)
// Fallback / Preview: ENGINE_E_CANVAS_ART (BRUSHED_TACTILE_DIORAMA)
// Readability Surface: dark-frosted
// Strictly ZERO SVGs, ZERO Unicode emojis, and ZERO pure #000000/#FFFFFF shading.

import { triggerMaterialFoley } from "../../audio/foley-synth.js?v=3";
import {
  drawDiegeticBar,
  drawForegroundFrame,
  drawNativePipelineDome,
  drawSmoothVolumetricCone,
  drawTexturedBevelPanel
} from "../../live-stage.js?v=7";

export function createMode() {
  let cssCrate = null;
  let lidOpenTimer = 0;

  return {
    id: "blind_auction",
    name: "Blind Auction House",
    engine: "ENGINE_F_CSS3D_HYBRID",
    fallbackEngine: "ENGINE_E_CANVAS_ART",
    pipeline: "BRUSHED_TACTILE_DIORAMA",
    readabilitySurface: "dark-frosted",
    primary: "#f7d47c",
    accent: "#c98a32",

    setupCss3D(domCtx) {
      const front = domCtx.createPlane({
        width: "148px",
        height: "122px",
        left: "50%",
        top: "52%",
        tint: "#784828",
        textureId: "oak_wood",
        border: "3px solid rgba(247, 212, 124, 0.9)"
      });
      front.style.marginLeft = "-74px";
      front.style.marginTop = "-61px";

      const crest = domCtx.createPlane({
        width: "60px",
        height: "54px",
        left: "50%",
        top: "52%",
        tint: "#c99236",
        textureId: "brushed_metal",
        border: "2px solid rgba(253, 246, 226, 0.92)"
      });
      crest.style.marginLeft = "-30px";
      crest.style.marginTop = "-27px";

      const lid = domCtx.createPlane({
        width: "156px",
        height: "56px",
        left: "50%",
        top: "40%",
        tint: "#8c542c",
        textureId: "oak_wood",
        border: "3px solid rgba(247, 212, 124, 0.95)"
      });
      lid.style.marginLeft = "-78px";
      lid.style.marginTop = "-28px";
      lid.style.transformOrigin = "50% 0%";

      cssCrate = { front, crest, lid };
    },

    onEventCss3D(ev) {
      if (ev.type === "auction_crate_open") {
        lidOpenTimer = 2.0;
      }
    },

    updateCss3D({ dt, time }) {
      if (lidOpenTimer > 0) lidOpenTimer = Math.max(0, lidOpenTimer - dt);
      if (!cssCrate) return;

      const yaw = Math.sin(time * 1.4) * 16;
      const bob = Math.sin(time * 2.8) * 5;
      const lidPitch = lidOpenTimer > 0 ? 78 + Math.min(1, lidOpenTimer) * 48 : 68;

      cssCrate.front.style.transform = `translateY(${bob.toFixed(1)}px) translateZ(34px) rotateY(${yaw.toFixed(1)}deg)`;
      cssCrate.crest.style.transform = `translateY(${bob.toFixed(1)}px) translateZ(44px) rotateY(${yaw.toFixed(1)}deg)`;
      cssCrate.lid.style.transform = `translateY(${bob.toFixed(1)}px) translateZ(34px) rotateY(${yaw.toFixed(1)}deg) rotateX(${lidPitch.toFixed(1)}deg)`;
    },

    onEvent(ev, stage) {
      if (ev.type === "auction_bid") {
        triggerMaterialFoley("wood_clack");
        stage?.audio?.play?.("bid_chip_clink");
        stage?.audio?.play?.("gavel_slam");
      } else if (ev.type === "auction_seal_peeked") {
        stage?.audio?.play?.("wax_seal_crack");
      } else if (ev.type === "auction_crate_open") {
        stage?.audio?.play?.("coin_cascade", { count: 5 });
        stage?.vfx?.heavyImpact?.(240, 146, "#f7d47c", 1.1, 204);
        stage?.vfx?.burstConfetti?.(240, 130, 30);
      }
    },
    step({ dt, vfx, W, H }) {
      if (Math.random() < dt * 6) vfx.spawnWeather(W, H, "motes", 1, { color: "#f7d47c" });
    },
    renderLayer0({ ctx, W, H, tension, time }) {
      drawNativePipelineDome(ctx, W, H, "BRUSHED_TACTILE_DIORAMA", ["#1f1024", "#3d1830", "#66263d"], tension, time);
    },
    renderLayer1({ ctx, W }) {
      for (let i = 0; i < 12; i += 1) {
        ctx.fillStyle = i % 2 === 0 ? "#631830" : "#82203d";
        ctx.fillRect(i * (W / 12), 18, W / 12 + 1, 174);
      }
    },
    renderLayer2({ ctx }) {
      drawTexturedBevelPanel(ctx, 356, 142, 64, 58, { baseColor: "#5c3420", textureId: "oak_wood", radius: 4 });
    },
    renderLayer3({ ctx, glowCtx, H, time }) {
      const sway = Math.sin(time * 1.4) * 18;
      drawSmoothVolumetricCone(ctx, glowCtx, 180, 0, 240 + sway, H, 20, 115, "#fae69e", 0.22);
      drawSmoothVolumetricCone(ctx, glowCtx, 300, 0, 240 - sway, H, 20, 115, "#fae69e", 0.18);
    },
    renderLayer4({ ctx, time }) {
      ctx.save();
      ctx.translate(388, 134);
      ctx.rotate(Math.sin(time * 5) * 0.35);
      drawTexturedBevelPanel(ctx, -12, -6, 24, 12, { baseColor: "#8c542c", textureId: "oak_wood", radius: 3, rivets: false });
      ctx.fillStyle = "#c99236";
      ctx.fillRect(-2, 6, 4, 18);
      ctx.restore();
    },
    renderLayer5({ ctx, W, H }) {
      drawTexturedBevelPanel(ctx, 16, 196, W - 32, H - 196, { baseColor: "#4a2c20", textureId: "oak_wood", radius: 4 });
      drawTexturedBevelPanel(ctx, 186, 174, 108, 24, { baseColor: "#82203d", litColor: "#f7d47c", radius: 4 });
    },
    renderLayer6({ ctx, glowCtx, W, H, time, isPreview, drawScanlineReflection }) {
      const floorY = 196;
      const bob = Math.sin(time * 3) * 2;
      const sway = Math.sin(time * 1.4) * 18;

      // Polished lacquered stage floor mirror of crate, podium and curtains
      if (!isPreview && typeof drawScanlineReflection === "function") {
        drawScanlineReflection(floorY, Math.min(56, H - floorY), 0.26, 0.9, (r) => {
          for (let i = 0; i < 12; i += 1) {
            r.fillStyle = i % 2 === 0 ? "#5a1630" : "#7a1e3a";
            r.fillRect(i * (W / 12), 120, W / 12 + 1, 76);
          }
          r.fillStyle = "#82203d";
          r.fillRect(186, 174, 108, 22);
          r.fillStyle = "#f7d47c";
          r.fillRect(186, 174, 108, 2);
          r.fillStyle = "#784828";
          r.fillRect(202, 112 + bob, 76, 62);
          r.fillStyle = "#c99236";
          r.fillRect(224, 128 + bob, 32, 30);
          r.fillStyle = "#5c3420";
          r.fillRect(356, 142, 64, 58);
          r.fillStyle = "rgba(250, 230, 158, 0.55)";
          r.beginPath();
          r.ellipse(240 + sway * 0.6, 186, 70, 9, 0, 0, Math.PI * 2);
          r.fill();
        });
      }

      // Lacquer sheen streaks sliding across the boards
      ctx.save();
      const sheen = ctx.createLinearGradient(0, floorY, 0, Math.min(H, floorY + 48));
      sheen.addColorStop(0, "rgba(253, 246, 226, 0.10)");
      sheen.addColorStop(1, "rgba(253, 246, 226, 0)");
      ctx.fillStyle = sheen;
      ctx.fillRect(16, floorY, W - 32, 48);
      ctx.strokeStyle = "rgba(247, 212, 124, 0.14)";
      ctx.lineWidth = 1;
      for (let i = 0; i < 4; i += 1) {
        const sx = ((time * 22 + i * 131) % (W + 80)) - 40;
        const sy = floorY + 8 + i * 9;
        ctx.beginPath();
        ctx.moveTo(sx, sy);
        ctx.lineTo(sx + 46 - i * 6, sy);
        ctx.stroke();
      }

      // Grounded contact shadows: podium, crate on podium, side crate, gavel
      ctx.fillStyle = "rgba(20, 10, 22, 0.5)";
      ctx.beginPath();
      ctx.ellipse(240, floorY + 3, 62, 6, 0, 0, Math.PI * 2);
      ctx.fill();
      const crateLift = 1 - (bob + 2) * 0.05;
      ctx.fillStyle = `rgba(20, 10, 22, ${(0.42 * crateLift).toFixed(3)})`;
      ctx.beginPath();
      ctx.ellipse(240, 175, 42 * crateLift, 4, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "rgba(20, 10, 22, 0.46)";
      ctx.beginPath();
      ctx.ellipse(388, floorY + 4, 38, 5, 0, 0, Math.PI * 2);
      ctx.fill();
      const gavelSwing = Math.sin(time * 5) * 0.35;
      ctx.fillStyle = "rgba(20, 10, 22, 0.3)";
      ctx.beginPath();
      ctx.ellipse(388 + gavelSwing * 14, 143, 10, 2.2, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // Warm spotlight pools on the polished floor
      if (glowCtx) {
        glowCtx.save();
        glowCtx.fillStyle = "rgba(250, 230, 158, 0.14)";
        glowCtx.beginPath();
        glowCtx.ellipse(240 + sway, floorY + 14, 64, 8, 0, 0, Math.PI * 2);
        glowCtx.fill();
        glowCtx.beginPath();
        glowCtx.ellipse(240 - sway, floorY + 20, 58, 7, 0, 0, Math.PI * 2);
        glowCtx.fill();
        glowCtx.restore();
      }
    },
    renderLayer7({ ctx, glowCtx, modeState, time }) {
      const bob = Math.sin(time * 3) * 2;
      drawTexturedBevelPanel(ctx, 202, 112 + bob, 76, 62, {
        baseColor: "#784828",
        litColor: "#f7d47c",
        textureId: "oak_wood",
        textureAlpha: 0.36,
        radius: 5,
        rivets: true
      });
      drawTexturedBevelPanel(ctx, 224, 128 + bob, 32, 30, {
        baseColor: "#c99236",
        litColor: "#fdf6e2",
        textureId: "brushed_metal",
        radius: 4
      });

      const topBid = Number(modeState.top_bid) || 240;
      drawDiegeticBar(ctx, glowCtx, {
        x: 84,
        y: 242,
        w: 312,
        h: 13,
        ratio: Math.min(1, topBid / 400),
        colorA: "#c98a32",
        colorB: "#f7d47c",
        label: `MYSTERY CRATE T${modeState.crate_tier || 1}`,
        valueText: `HIGH BID: ${topBid}G`
      });
    },
    renderLayer8({ ctx, W, H, time }) {
      drawForegroundFrame(ctx, W, H, time, "pillars");
    },
    renderLayer9({ setAmbient, addLight }) {
      setAmbient("#140b1c", 0.24);
      addLight(240, 142, 110, "#fae69e", 0.88, 0.04);
    }
  };
}
