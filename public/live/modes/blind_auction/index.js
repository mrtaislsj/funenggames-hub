// Mode 48: Blind Auction House — CSS 3D Hinged Mystery Crate & Velvet Auction Hall
// Primary Engine: ENGINE_F_CSS3D_HYBRID (CSS 3D `preserve-3d` Hinged Mystery Crate + Canvas VFX)
// Fallback / Preview: ENGINE_E_CANVAS_ART (BRUSHED_TACTILE_DIORAMA)
// Readability Surface: dark-frosted
// Strictly ZERO SVGs, ZERO Unicode emojis, and ZERO pure #000000/#FFFFFF shading.

import { triggerMaterialFoley } from "../../audio/foley-synth.js?v=1";
import {
  drawDiegeticBar,
  drawForegroundFrame,
  drawNativePipelineDome,
  drawSmoothVolumetricCone,
  drawTexturedBevelPanel
} from "../../live-stage.js?v=6";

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
        stage.audio?.play("gavel_slam");
      } else if (ev.type === "auction_crate_open") {
        stage.audio?.play("prize_chute");
        stage.vfx.heavyImpact(240, 146, "#f7d47c", 1.1, 204);
        stage.vfx.burstConfetti(240, 130, 30);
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
    renderLayer6() {},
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
