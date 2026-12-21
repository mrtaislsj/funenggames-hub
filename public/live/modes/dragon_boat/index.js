// Mode 4: Dragon Boat Sprint — Victoria Harbour Festival Course (HD-2D 32-Bit Pixel Diorama)
// Primary Engine: ENGINE_D_PIXEL_HD2D (Integer Pixel Buffer + 6-Frame Caustic Harbour Reflections)
// Readability Surface: dark-frosted
// Strictly ZERO SVGs, ZERO Unicode emojis, and ZERO pure #000000/#FFFFFF shading.

import { Spring1D } from "../../live-vfx.js?v=5";
import {
  BIOME_PALETTES,
  drawBayerBackdrop,
  drawBayerLightCone,
  drawPixelBanner,
  drawPixelCloudBank,
  drawPixelMountainRidge,
  fillTiledRect
} from "../../live-pixel-atlas.js?v=4";
import { drawForegroundFrame } from "../../live-stage.js?v=7";

export function createMode() {
  const laneSprings = {
    A: new Spring1D(0.1, 95, 15),
    B: new Spring1D(0.1, 95, 15),
    C: new Spring1D(0.1, 95, 15),
    D: new Spring1D(0.1, 95, 15)
  };

  function drawDragonBoats(ctx, modeState, time, H) {
    const teams = modeState.teams_meta?.length
      ? modeState.teams_meta
      : [
          { id: "A", name: "Crimson", color: "#d9264e" },
          { id: "B", name: "Jade", color: "#1fb879" }
        ];
    const riverTop = 114;
    const laneH = (H - riverTop - 20) / teams.length;

    teams.forEach((tm, idx) => {
      const ratio = Math.max(0, Math.min(1, laneSprings[tm.id]?.value || 0));
      const bx = Math.round(62 + ratio * 340);
      const by = Math.round(riverTop + (idx + 0.5) * laneH);
      const oarFrame = Math.floor(time * 9 + idx) % 6;

      ctx.fillStyle = "#bef8ff";
      ctx.fillRect(bx - 42, by - 1, 16, 2);
      ctx.fillRect(bx - 52, by - 3 + (oarFrame % 2), 8, 1);

      fillTiledRect(ctx, "wood_grain", bx - 26, by - 4, 52, 8, { topTrim: tm.color, borderInk: true });
      ctx.fillStyle = tm.color;
      ctx.fillRect(bx + 26, by - 9, 7, 7);
      ctx.fillStyle = "#fff0a6";
      ctx.fillRect(bx + 30, by - 8, 2, 2);
      drawPixelBanner(ctx, bx - 30, by - 14, 6, 10, tm.color, "#f7c631", time + idx);

      const oarShift = (oarFrame % 3) - 1;
      for (let r = -2; r <= 1; r += 1) {
        const rx = bx + r * 9;
        ctx.fillStyle = "#fae3b4";
        ctx.fillRect(rx - 1, by - 7, 3, 3);
        ctx.fillStyle = tm.color;
        ctx.fillRect(rx - 2, by - 4, 4, 3);
        ctx.fillStyle = "#fff0a6";
        ctx.fillRect(rx + oarShift, by + 2, 2, 7);
      }
    });
  }

  return {
    id: "dragon_boat",
    name: "Dragon Boat Sprint",
    engine: "ENGINE_D_PIXEL_HD2D",
    fallbackEngine: "ENGINE_D_PIXEL_HD2D",
    pipeline: "PIXEL_HD2D",
    readabilitySurface: "dark-frosted",
    primary: "#1fb879",
    accent: "#f7c631",

    onEnter() {
      for (const s of Object.values(laneSprings)) s.snap(0.1);
    },
    onEvent(ev, stage) {
      if (ev.type === "oar_stroke") {
        stage.audio?.play("oar_splash");
      } else if (ev.type === "dragon_sync_wave") {
        stage.audio?.play("sync_drum");
        stage.vfx.addTrauma(0.32);
        stage.vfx.spawnShockwave(240, 175, { color: "#fff0a6", endSize: 85 });
        stage.vfx.spawnCallout(240, 130, `TEAM ${ev.team} SYNC WAVE!`, { color: "#fff0a6" });
      } else if (ev.type === "coxswain_steer") {
        stage.audio?.play("gong_strike");
        stage.vfx?.spawnCallout?.(
          240,
          144,
          ev.handoff ? `TEAM ${ev.team} HANDOFF STEER!` : `TEAM ${ev.team} CLEAR LANE!`,
          { color: "#8cf0b6" }
        );
      } else if (ev.type === "water_bailed") {
        stage.audio?.play("oar_splash");
      } else if (ev.type === "swing_twist") {
        stage.audio?.play("crowd_cheer");
      }
    },
    step({ modeState, dt, vfx, H }) {
      const lanes = modeState.lanes || {};
      const boatsArr = Array.isArray(modeState.boats) ? modeState.boats : null;
      const teams = modeState.teams_meta?.length ? modeState.teams_meta : [{ id: "A" }, { id: "B" }];
      const laneH = (H - 134) / teams.length;
      teams.forEach((tm, idx) => {
        const previewBoat = boatsArr ? boatsArr[idx] : null;
        const dist = previewBoat ? Number(previewBoat.dist) || 40 : Number(lanes[tm.id]?.distance) || 0;
        const target = previewBoat ? 100 : Math.max(1, Number(lanes[tm.id]?.target_distance) || 1000);
        laneSprings[tm.id].setTarget(dist / target);
        laneSprings[tm.id].step(dt);
        if (Math.random() < dt * 8) {
          const bx = 62 + laneSprings[tm.id].value * 340;
          const by = 114 + (idx + 0.5) * laneH;
          vfx.burstLiquid(bx, by + 4, 2, { color: "#bef8ff", speed: 45, maxLife: 0.3 });
        }
      });
    },
    renderLayer0({ ctx, W, H, tension }) {
      drawBayerBackdrop(ctx, W, H, BIOME_PALETTES.harbour_dawn.sky, tension);
    },
    renderLayer1({ ctx, W, time }) {
      drawPixelMountainRidge(ctx, W, 102, 46, 0.8, "#263e63", "#5c7ca3", time * 1.2);
    },
    renderLayer2({ ctx, W }) {
      for (let x = 22; x < W; x += 38) {
        const bh = 14 + ((x * 7) % 24);
        fillTiledRect(ctx, "riveted_steel", x, 104 - bh, 18, bh, { topTrim: "#8cf2ff" });
      }
    },
    renderLayer3({ ctx, W, H, time }) {
      drawPixelCloudBank(ctx, W, 34, time, "#ffe9b8", "#f6a97a", "#8c5878", 4);
      drawBayerLightCone(ctx, 360, 0, 290, H, 22, 95, "#ffe9b8", 0.13);
    },
    renderLayer4({ ctx, W, time }) {
      fillTiledRect(ctx, "dark_timber", 0, 102, W, 12, { topTrim: "#c77d46", borderInk: true });
      for (let lx = 24; lx < W; lx += 54) {
        ctx.fillStyle = "#d9264e";
        ctx.fillRect(lx, 94 + Math.round(Math.sin(time * 3 + lx)), 5, 6);
        ctx.fillStyle = "#fff0a6";
        ctx.fillRect(lx + 1, 96 + Math.round(Math.sin(time * 3 + lx)), 3, 2);
      }
    },
    renderLayer5({ ctx, W, H, time }) {
      fillTiledRect(ctx, "caustic_water", 0, 114, W, H - 114, {
        frame: Math.floor(time * 6),
        scrollX: -time * 18,
        topTrim: "#bef8ff"
      });
      for (let y = 118; y < H - 18; y += 10) {
        ctx.fillStyle = (y / 10) % 2 === 0 ? "#fff0a6" : "#d9264e";
        ctx.fillRect(426, y, 5, 5);
      }
    },
    renderLayer6({ modeState, time, H, drawScanlineReflection }) {
      drawScanlineReflection(124, 34, 0.25, 1.8, (rCtx) => drawDragonBoats(rCtx, modeState, time, H));
    },
    renderLayer7({ ctx, modeState, time, H }) {
      drawDragonBoats(ctx, modeState, time, H);
    },
    renderLayer8({ ctx, W, H, time }) {
      drawForegroundFrame(ctx, W, H, time, "pillars");
    },
    renderLayer9({ setAmbient, addLight, W }) {
      setAmbient("#122238", 0.18);
      for (let lx = 24; lx < W; lx += 108) {
        addLight(lx + 2, 98, 36, "#ffb36b", 0.62, 0.08);
      }
    }
  };
}

export default createMode;
