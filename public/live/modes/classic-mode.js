// Mode 1: Classic Live Stage — Grand Pixel Colosseum Theater (10-Layer HD-2D 32-Bit Pixel Art)
// Indigo-gold rippling velvet stage curtains, sweeping Bayer-dithered spotlights, cheering pixel audience
// performing Mexican waves with glowing light-sticks, marble/oak podium risers with scanline floor reflections,
// holographic score pillars, brass confetti cannons, and twinkling marquee arch bulbs.
// Strictly ZERO Unicode emojis, ZERO SVG elements, and ZERO pure #000000 / #FFFFFF lazy shading.

import { Spring1D } from "../live-vfx.js?v=4";
import {
  BIOME_PALETTES,
  drawBayerBackdrop,
  drawBayerLightCone,
  drawPixelBanner,
  drawPixelCrowdWave,
  fillTiledRect
} from "../live-pixel-atlas.js?v=4";
import {
  drawArticulatedAvatar,
  drawForegroundFrame
} from "../live-stage.js?v=4";

export function createClassicModeRenderer() {
  const riserSprings = Array.from({ length: 5 }, () => new Spring1D(0.22, 125, 15));
  let lastPhaseKey = "";

  function drawContenders(ctx, glowCtx, players, time) {
    const sorted = [...players].sort((a, b) => (Number(b.score) || 0) - (Number(a.score) || 0));
    const slots = [2, 0, 1, 3, 4]; // Center #1 champion flanked by #2, #3, #4, #5
    const colors = ["#f7c631", "#8cf2ff", "#ff7a8a", "#8cf0b6", "#e8cdfc"];

    for (let s = 0; s < 5; s += 1) {
      const rankIdx = slots[s];
      const p = sorted[rankIdx];
      const cx = 112 + s * 64;
      const ratio = riserSprings[rankIdx].value;
      const riserH = Math.round(18 + ratio * 58);
      const topY = 204 - riserH;

      // Marble & Oak Tiled Podium Riser
      fillTiledRect(ctx, rankIdx === 0 ? "marble_tile" : "wood_grain", cx - 22, topY, 44, riserH, {
        topTrim: rankIdx === 0 ? "#fff0a6" : "#cfe2f5",
        borderInk: true
      });

      // Holographic Score Pillar Bar behind Contender
      ctx.fillStyle = "rgba(138, 242, 255, 0.2)";
      ctx.fillRect(cx - 12, topY - 36, 24, 34);

      drawArticulatedAvatar(ctx, glowCtx, {
        x: cx,
        y: topY - 9,
        scale: 1.5,
        color: colors[rankIdx],
        pose: rankIdx === 0 ? "cheer" : "idle",
        crowned: rankIdx === 0,
        anim: time + rankIdx * 0.6,
        label: p ? p.display_name : `Rank ${rankIdx + 1}`
      });
    }
  }

  return {
    artStyle: "pixel32",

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
          vfx.zoomPunch(0.04);
          vfx.spawnShockwave(240, 120, { color: "#fff0a6", endSize: 92, maxLife: 0.5 });
          vfx.burstConfetti(96, 170, 26);
          vfx.burstConfetti(240, 130, 34);
          vfx.burstConfetti(384, 170, 26);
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

    renderLayer0({ ctx, W, H, tension }) {
      drawBayerBackdrop(ctx, W, H, BIOME_PALETTES.colosseum.sky, tension);
    },

    renderLayer1({ ctx, W }) {
      // Far Colosseum Arched Dome Colonnade
      fillTiledRect(ctx, "ashlar_brick", 16, 42, W - 32, 92, { topTrim: "#6d7da6" });
      ctx.fillStyle = "#191538";
      for (let i = 0; i < 7; i += 1) {
        const ax = 36 + i * 62;
        ctx.fillRect(ax, 58, 36, 76);
      }
    },

    renderLayer2({ ctx, W, time }) {
      // Mid-Far Rippling Indigo-Gold Velvet Stage Curtains
      const f = Math.floor(time * 4);
      fillTiledRect(ctx, "velvet_curtain", 0, 14, 72, 168, { frame: f, borderInk: true });
      fillTiledRect(ctx, "velvet_curtain", W - 72, 14, 72, 168, { frame: f + 2, borderInk: true });
      fillTiledRect(ctx, "velvet_curtain", 0, 0, W, 24, { frame: f + 1 });
    },

    renderLayer3({ ctx, time, H }) {
      // Sweeping Volumetric Stage Spotlights
      for (let i = 0; i < 3; i += 1) {
        const sx = 110 + i * 130;
        const dstX = sx + Math.sin(time * 1.4 + i * 2.1) * 46;
        drawBayerLightCone(ctx, sx, 18, dstX, H - 36, 8, 56, i === 1 ? "#fff0a6" : "#8cf2ff", 0.16);
      }
    },

    renderLayer4({ ctx, W, time, room }) {
      // Animated Cheering Pixel Audience doing Mexican Waves with Light-Sticks + Heraldic Banners
      const waveOn = room?.phase === "reveal" || room?.phase === "podium";
      drawPixelCrowdWave(ctx, 74, 178, W - 148, 26, time, waveOn, "#8cf2ff");
      drawPixelCrowdWave(ctx, 68, 190, W - 136, 28, time + 0.5, waveOn, "#fff0a6");
      drawPixelBanner(ctx, 84, 24, 16, 36, "#d9264e", "#f7c631", time);
      drawPixelBanner(ctx, W - 100, 24, 16, 36, "#1f4bc4", "#f7c631", time + 0.8);

      // Twinkling Marquee Arch Bulbs
      for (let i = 0; i < 19; i += 1) {
        const lit = (i + Math.floor(time * 6)) % 3 === 0;
        ctx.fillStyle = lit ? "#fff0a6" : "#cf7917";
        ctx.fillRect(36 + i * 22, 22, 3, 3);
      }
    },

    renderLayer5({ ctx, W, H }) {
      // Polished Marble & Dark Timber Grand Theater Stage Deck + Brass Confetti Cannons
      fillTiledRect(ctx, "dark_timber", 0, 198, W, 14, { topTrim: "#c77d46", borderInk: true });
      fillTiledRect(ctx, "marble_tile", 24, 204, W - 48, H - 204, { topTrim: "#fdf6e2", borderInk: true });

      for (const cx of [54, W - 66]) {
        fillTiledRect(ctx, "riveted_steel", cx, 188, 12, 16, { topTrim: "#f7c631", borderInk: true });
      }
    },

    renderLayer6({ ctx, glowCtx, players, time, drawScanlineReflection }) {
      // Scanline-Rippled Polished Marble Floor Reflection of Contenders & Risers
      drawScanlineReflection(204, 46, 0.24, 1.2, (rCtx) => {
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
      setAmbient("#130f2b", 0.24);
      addLight(240 + Math.sin(time * 1.4) * 38, 145, 96, "#fff0a6", 0.8, 0.05);
      addLight(110, 165, 72, "#8cf2ff", 0.6, 0.06);
      addLight(W - 110, 165, 72, "#ff9de6", 0.6, 0.06);
    }
  };
}
