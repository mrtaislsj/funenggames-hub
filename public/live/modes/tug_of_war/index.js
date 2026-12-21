// Mode 2: Tug-of-War Arena — Volcanic Foundry Pit (HD-2D 32-Bit Integer Pixel Diorama)
// Primary Engine: ENGINE_D_PIXEL_HD2D (480x270 / 480x360 / 160x90 Integer Pixel Buffer)
// Readability Surface: dark-frosted (stationary native-DPR DOM plane)
// Strictly ZERO SVGs, ZERO Unicode emojis, and ZERO pure #000000/#FFFFFF shading.

import { Spring1D } from "../../live-vfx.js?v=5";
import {
  BIOME_PALETTES,
  drawBayerBackdrop,
  drawBayerLightCone,
  drawPixelBanner,
  drawPixelCrowdWave,
  drawPixelGear,
  drawPixelMountainRidge,
  fillTiledRect
} from "../../live-pixel-atlas.js?v=4";
import {
  drawArticulatedAvatar,
  drawDiegeticBar,
  drawForegroundFrame
} from "../../live-stage.js?v=7";

export function createMode() {
  const ropeSpring = new Spring1D(0, 145, 16);

  return {
    id: "tug_of_war",
    name: "Tug-of-War Arena",
    engine: "ENGINE_D_PIXEL_HD2D",
    fallbackEngine: "ENGINE_D_PIXEL_HD2D",
    pipeline: "PIXEL_HD2D",
    readabilitySurface: "dark-frosted",
    primary: "#d9264e",
    accent: "#3c84f5",

    onEnter() {
      ropeSpring.snap(0);
    },
    onEvent(ev, stage) {
      const cx = 240 + Math.round(((Number(ev.rope_pos) || 0) / 100) * 92);
      if (ev.type === "rope_pull") {
        stage.audio?.play("rope_strain", { pan: ev.team === "A" ? -0.45 : 0.45 });
        stage.vfx.burstSparks(cx, 174, 16, { color: ev.team === "A" ? "#ff7a8a" : "#8cf2ff", speed: 125 });
        stage.vfx.addTrauma(0.18);
      } else if (ev.type === "mega_yank_trigger") {
        stage.audio?.play("mega_yank_snap", { pan: ev.team === "A" ? -0.5 : 0.5 });
        stage.vfx.heavyImpact(cx, 174, ev.team === "A" ? "#ff7a8a" : "#8cf2ff", 1.18, 192);
        stage.vfx.spawnLightning(cx, 20, cx, 176, { color: "#fff0a6", thickness: 2, maxLife: 0.3 });
        stage.vfx.spawnCallout(cx, 134, "MEGA YANK!", { color: "#fff0a6" });
      } else if (ev.type === "mega_yank_armed") {
        stage.audio?.play("charge_sweep");
        stage.vfx.spawnCallout(ev.team === "A" ? 110 : 370, 132, "YANK READY!", { color: "#fff0a6" });
      } else if (ev.type === "rope_brace") {
        stage.audio?.play("shield_block", { pan: ev.team === "A" ? -0.4 : 0.4 });
        stage.vfx?.burstSparks?.(ev.team === "A" ? 132 : 348, 182, 12, { color: "#7fd1be", speed: 90 });
      } else if (ev.type === "brace_counter_snap") {
        stage.audio?.play("boulder_smash", { pan: ev.team === "A" ? -0.45 : 0.45 });
        stage.vfx?.heavyImpact?.(cx, 174, "#7fd1be", 1.1, 184);
        stage.vfx?.spawnCallout?.(cx, 128, "COUNTER-SNAP!", { color: "#7fd1be" });
      }
    },
    step({ modeState, dt, vfx, W, H }) {
      ropeSpring.setTarget(Number(modeState.rope_pos) || 0);
      ropeSpring.step(dt);
      if (Math.random() < dt * 16) vfx.spawnWeather(W, H, "ash", 1);
      if (Math.random() < dt * 12) {
        const cx = 240 + Math.round((ropeSpring.value / 100) * 92);
        vfx.burstSparks(cx, 174, 2, { color: "#fff0a6", speed: 75, maxLife: 0.25 });
      }
    },
    renderLayer0({ ctx, W, H, tension }) {
      drawBayerBackdrop(ctx, W, H, BIOME_PALETTES.foundry.sky, tension);
    },
    renderLayer1({ ctx, W, time }) {
      drawPixelMountainRidge(ctx, W, 152, 54, 1.3, "#1f1224", "#4a2233", time * 2);
    },
    renderLayer2({ ctx, W }) {
      for (let x = 28; x < W; x += 96) {
        fillTiledRect(ctx, "volcanic_basalt", x, 46, 22, 118, { borderInk: true });
      }
    },
    renderLayer3({ ctx, H }) {
      drawBayerLightCone(ctx, 90, 0, 145, H, 14, 52, "#ffb36b", 0.12);
      drawBayerLightCone(ctx, 390, 0, 335, H, 14, 52, "#8cf2ff", 0.12);
    },
    renderLayer4({ ctx, W, time }) {
      drawPixelGear(ctx, 48, 154, 16, 8, time * 1.4, "#9fb3db", "#232642");
      drawPixelGear(ctx, W - 48, 154, 16, 8, -time * 1.4, "#9fb3db", "#232642");
      drawPixelBanner(ctx, 78, 52, 14, 34, "#d9264e", "#f7c631", time);
      drawPixelBanner(ctx, W - 92, 52, 14, 34, "#1f4bc4", "#8cf2ff", time + 1.1);
      drawPixelCrowdWave(ctx, 18, 158, 160, 12, time, ropeSpring.value < -15, "#ff7a8a");
      drawPixelCrowdWave(ctx, W - 178, 158, 160, 12, time, ropeSpring.value > 15, "#8cf2ff");
    },
    renderLayer5({ ctx, W, H, time }) {
      fillTiledRect(ctx, "ashlar_brick", 0, 190, 196, H - 190, { topTrim: "#ff7a8a", borderInk: true });
      fillTiledRect(ctx, "ashlar_brick", W - 196, 190, 196, H - 190, { topTrim: "#8cf2ff", borderInk: true });
      fillTiledRect(ctx, "lava_crust", 196, 214, W - 392, H - 214, {
        frame: Math.floor(time * 5),
        topTrim: "#fff0a6"
      });
    },
    renderLayer6({ drawScanlineReflection }) {
      const cx = 240 + Math.round((ropeSpring.value / 100) * 92);
      drawScanlineReflection(214, 32, 0.34, 1.8, (rCtx) => {
        rCtx.fillStyle = "#fff0a6";
        rCtx.fillRect(cx - 4, 170, 8, 22);
      });
    },
    renderLayer7({ ctx, glowCtx, players, time, vfx, dt }) {
      const ropeOffset = Math.round((ropeSpring.value / 100) * 92);
      const cx = 240 + ropeOffset;
      const ry = 176;

      ctx.fillStyle = "#151329";
      ctx.fillRect(24, ry - 2, 432, 5);
      for (let x = 26; x < 454; x += 4) {
        ctx.fillStyle = x < cx ? "#d9264e" : "#3c84f5";
        ctx.fillRect(x, ry - 1, 3, 3);
        ctx.fillStyle = "#fff0a6";
        ctx.fillRect(x + 1, ry, 2, 1);
      }

      ctx.fillStyle = "#0d0b1c";
      ctx.fillRect(cx - 5, ry - 5, 10, 18);
      ctx.fillStyle = "#fff0a6";
      ctx.fillRect(cx - 4, ry - 4, 8, 8);
      ctx.fillStyle = ropeSpring.value < -2 ? "#d9264e" : ropeSpring.value > 2 ? "#3c84f5" : "#f78e2c";
      ctx.fillRect(cx - 3, ry + 4, 6, 8 + Math.round(Math.sin(time * 9)));

      const teamA = players.filter((p) => (p.team_id || p.team) === "A").slice(0, 5);
      const teamB = players.filter((p) => (p.team_id || p.team) === "B").slice(0, 5);
      const countA = Math.max(4, teamA.length);
      const countB = Math.max(4, teamB.length);

      for (let i = 0; i < countA; i += 1) {
        const ax = Math.min(182, Math.max(22, 168 - i * 32 + Math.round(ropeOffset * 0.25)));
        drawArticulatedAvatar(ctx, glowCtx, {
          x: ax,
          y: 180,
          scale: 1.5,
          color: "#d9264e",
          pose: "pull_left",
          anim: time + i * 0.5,
          label: ""
        });
        if (Math.random() < dt * 5) vfx.burstSmoke(ax + 4, 189, 1, { size: 3, color: "#b8c7de", maxLife: 0.35 });
      }

      for (let i = 0; i < countB; i += 1) {
        const bx = Math.max(298, Math.min(458, 312 + i * 32 + Math.round(ropeOffset * 0.25)));
        drawArticulatedAvatar(ctx, glowCtx, {
          x: bx,
          y: 180,
          scale: 1.5,
          color: "#3c84f5",
          pose: "pull_right",
          anim: time + i * 0.5,
          label: ""
        });
        if (Math.random() < dt * 5) vfx.burstSmoke(bx - 4, 189, 1, { size: 3, color: "#b8c7de", maxLife: 0.35 });
      }

      const normRatio = (100 - Math.max(-100, Math.min(100, ropeSpring.value))) / 200;
      drawDiegeticBar(ctx, glowCtx, {
        x: 110,
        y: 244,
        w: 260,
        h: 13,
        ratio: normRatio,
        colorA: "#d9264e",
        colorB: "#ff7a8a",
        label: "CRIMSON",
        valueText: "COBALT",
        segments: 10
      });
    },
    renderLayer8({ ctx, W, H, time }) {
      drawForegroundFrame(ctx, W, H, time, "chains");
    },
    renderLayer9({ setAmbient, addLight, time }) {
      const cx = 240 + Math.round((ropeSpring.value / 100) * 92);
      setAmbient("#1a0d18", 0.28);
      addLight(240, 232, 95, "#f78e2c", 0.85, 0.12);
      addLight(cx, 176, 48, "#fff0a6", 0.8, 0.1);
      addLight(78, 80, 58, "#ff7a8a", 0.45, 0.06);
      addLight(402, 80, 58, "#8cf2ff", 0.45 + Math.sin(time * 3) * 0.04, 0.06);
    }
  };
}

export default createMode;
