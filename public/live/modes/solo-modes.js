// Bespoke 10-Layer HD-2D 32-Bit Pixel-Art Renderers for All 3 Solo LIVE Modes
// Internal Resolution: 480x270 (16:9 Projector) / 160x90 (Live Mini-Preview).
// Modes: laser_floor, crown_island, sky_dock_balloon
// Strictly ZERO Unicode emojis, ZERO SVG elements, and ZERO pure #000000 / #FFFFFF lazy shading.

import {
  BIOME_PALETTES,
  drawBayerBackdrop,
  drawBayerLightCone,
  drawPixelCallout,
  drawPixelCloudBank,
  drawPixelMountainRidge,
  drawPixelSprite,
  drawPixelTree,
  fillTiledRect
} from "../live-pixel-atlas.js?v=4";
import {
  drawArticulatedAvatar,
  drawDiegeticBar,
  drawForegroundFrame
} from "../live-stage.js?v=4";

/* =========================================================================
   1. LASER FLOOR — High-Security Reflective Cyber Vault
   ========================================================================= */
function createLaserFloorMode() {
  let sweepAnim = 0;

  function drawVaultPlayers(ctx, glowCtx, modeState, players, time) {
    const tileMap = modeState.tile_by_player || {};
    const safeTiles = Array.isArray(modeState.safe_tiles) ? modeState.safe_tiles : [];
    const hasReveal = safeTiles.length > 0;
    const list = players.length
      ? players.slice(0, 12)
      : [{ login_id: "p1" }, { login_id: "p2" }, { login_id: "p3" }, { login_id: "p4" }];

    list.forEach((p, idx) => {
      const lk = String(p.login_id || "").toLowerCase();
      const tile = tileMap[lk] !== undefined ? Number(tileMap[lk]) : idx % 4;
      if (hasReveal && !safeTiles.includes(tile)) return;
      const tx = 54 + tile * 96 + 18 + ((idx * 17) % 52);
      const ty = 176 + ((idx * 11) % 18);
      drawArticulatedAvatar(ctx, glowCtx, {
        x: tx,
        y: ty,
        scale: 1.4,
        color: "#8cf2ff",
        pose: hasReveal ? "cheer" : "idle",
        anim: time + idx,
        label: p.display_name || ""
      });
    });
  }

  return {
    onEnter() {
      sweepAnim = 0;
    },
    onEvent(ev, stage) {
      if (ev.type === "tile_step") {
        stage.audio?.play("lock_in");
      } else if (ev.type === "laser_floor_sweep") {
        sweepAnim = 1.3;
        stage.audio?.play("laser_zap");
        stage.audio?.play("blast_door_slam");
        stage.vfx.heavyImpact(240, 178, "#d9264e", 1.05, 210);
        stage.vfx.spawnCallout(240, 118, `${ev.dropped_count || 0} DROPPED!`, { color: "#ff7a8a" });
      }
    },
    step({ dt }) {
      if (sweepAnim > 0) sweepAnim = Math.max(0, sweepAnim - dt);
    },
    renderLayer0({ ctx, W, H, tension }) {
      drawBayerBackdrop(ctx, W, H, BIOME_PALETTES.cyber_vault.sky, tension);
    },
    renderLayer1({ ctx, W }) {
      fillTiledRect(ctx, "corrugated_hangar", 14, 34, W - 28, 134);
    },
    renderLayer2({ ctx }) {
      // Giant Circular Vault Blast Door in Back Wall
      fillTiledRect(ctx, "riveted_steel", 196, 54, 88, 88, { topTrim: "#9fb3db", borderInk: true });
    },
    renderLayer3({ ctx, H }) {
      drawBayerLightCone(ctx, 100, 10, 100, H, 12, 64, "#ff7a8a", 0.11);
      drawBayerLightCone(ctx, 380, 10, 380, H, 12, 64, "#8cf2ff", 0.11);
    },
    renderLayer4({ ctx, time }) {
      // Security Laser Emitters along Left & Right Vault Walls
      const pulse = Math.floor(time * 8) % 2 === 0;
      for (const y of [154, 174, 194]) {
        ctx.fillStyle = pulse ? "#ff7a8a" : "#8c1639";
        ctx.fillRect(22, y, 6, 4);
        ctx.fillRect(452, y, 6, 4);
      }
    },
    renderLayer5({ ctx, modeState }) {
      const trims = ["#ff7a8a", "#8cf2ff", "#fff0a6", "#8cf0b6"];
      const safeTiles = Array.isArray(modeState.safe_tiles) ? modeState.safe_tiles : [];
      const hasReveal = safeTiles.length > 0;

      for (let i = 0; i < 4; i += 1) {
        const tx = 52 + i * 96;
        const dropped = hasReveal && !safeTiles.includes(i);
        if (dropped) {
          ctx.fillStyle = "#0d0b1c";
          ctx.fillRect(tx, 166, 86, 56);
        } else {
          fillTiledRect(ctx, "vault_tile", tx, 162, 86, 58, {
            topTrim: trims[i],
            borderInk: true
          });
          drawPixelCallout(ctx, tx + 43, 174, ["A", "B", "C", "D"][i], trims[i], 1.05, { pill: true });
        }
      }
    },
    renderLayer6({ modeState, players, time, drawScanlineReflection }) {
      drawScanlineReflection(196, 24, 0.28, 1.0, (rCtx) => {
        drawVaultPlayers(rCtx, null, modeState, players, time);
      });
    },
    renderLayer7({ ctx, glowCtx, modeState, players, time }) {
      drawVaultPlayers(ctx, glowCtx, modeState, players, time);

      const hasReveal = Array.isArray(modeState.safe_tiles) && modeState.safe_tiles.length > 0;
      if (sweepAnim > 0 || !hasReveal) {
        const by = sweepAnim > 0 ? Math.round(158 + (1 - sweepAnim / 1.3) * 52) : Math.round(154 + Math.sin(time * 2.5) * 6);
        ctx.fillStyle = "#d9264e";
        ctx.fillRect(24, by - 1, 432, 3);
        ctx.fillStyle = "#fdf6e2";
        ctx.fillRect(24, by, 432, 1);
      }
    },
    renderLayer8({ ctx, W, H, time }) {
      drawForegroundFrame(ctx, W, H, time, "girders");
    },
    renderLayer9({ setAmbient, addLight, time }) {
      setAmbient("#0d1124", 0.3);
      for (let i = 0; i < 4; i += 1) {
        addLight(95 + i * 96, 186, 52, i === 0 ? "#ff7a8a" : "#8cf2ff", 0.7, 0.05);
      }
      addLight(240, Math.round(158 + Math.sin(time * 2.5) * 6), 88, "#ff7a8a", 0.65, 0.08);
    }
  };
}

/* =========================================================================
   2. CROWN ISLAND — Sunlit Floating Sky Sanctuary
   ========================================================================= */
function createCrownIslandMode() {
  return {
    onEvent(ev, stage) {
      if (ev.type === "grapple_climb") {
        stage.audio?.play("grapple_zip");
      } else if (ev.type === "crown_claimed") {
        stage.audio?.play("victory_climax");
        stage.vfx.burstConfetti(240, 62, 28);
        stage.vfx.spawnCallout(240, 44, `${ev.player} CROWNED!`, { color: "#fff0a6" });
      }
    },
    step({ dt, vfx, W, H }) {
      if (Math.random() < dt * 8) {
        vfx.spawnWeather(W, H, "leaves", 1, { color: "#8cf0b6" });
      }
    },
    renderLayer0({ ctx, W, H, tension }) {
      drawBayerBackdrop(ctx, W, H, BIOME_PALETTES.sky_sanctuary.sky, tension);
    },
    renderLayer1({ ctx, W, time }) {
      drawPixelCloudBank(ctx, W, 214, time, "#fdf6e2", "#cfe2f5", "#6d7da6", 4);
    },
    renderLayer2({ ctx, time }) {
      // Distant Floating Sky Islets
      const bob = Math.round(Math.sin(time * 1.4) * 3);
      fillTiledRect(ctx, "mossy_ruins", 42, 92 + bob, 48, 16, { topTrim: "#8cf0b6", borderInk: true });
      fillTiledRect(ctx, "mossy_ruins", 390, 108 - bob, 48, 16, { topTrim: "#8cf0b6", borderInk: true });
    },
    renderLayer3({ ctx, H }) {
      drawBayerLightCone(ctx, 240, 0, 240, H, 28, 136, "#fff0a6", 0.16);
    },
    renderLayer4({ ctx, time }) {
      // Cascading Sky Waterfall from Summit Tier
      fillTiledRect(ctx, "caustic_water", 268, 84, 12, 160, { frame: Math.floor(time * 8) });
    },
    renderLayer5({ ctx, time }) {
      // 4 Floating Mossy Ashlar Sky-Island Tiers + Trees
      const tiers = [
        { x: 240, y: 214, w: 268, h: 18 },
        { x: 240, y: 168, w: 196, h: 16 },
        { x: 240, y: 124, w: 132, h: 14 },
        { x: 240, y: 80, w: 76, h: 14 }
      ];
      tiers.forEach((t, i) => {
        const fy = t.y + Math.round(Math.sin(time * 1.8 + i) * 2);
        fillTiledRect(ctx, "lush_grass", t.x - t.w * 0.5, fy - 4, t.w, 6, { topTrim: "#8cf0b6", borderInk: true });
        fillTiledRect(ctx, "mossy_ruins", t.x - t.w * 0.46, fy + 2, t.w * 0.92, t.h, { borderInk: true });
      });
      drawPixelTree(ctx, 134, 210, "oak", 0.9, Math.sin(time * 2));
      drawPixelTree(ctx, 346, 210, "oak", 0.9, -Math.sin(time * 2));
      drawPixelSprite(ctx, "golden_crown", Math.floor(time * 4), 240, 62 + Math.round(Math.sin(time * 3) * 2), 2.2);
    },
    renderLayer6({ time, drawScanlineReflection }) {
      drawScanlineReflection(228, 22, 0.22, 1.4, (rCtx) => {
        drawPixelSprite(rCtx, "golden_crown", Math.floor(time * 4), 240, 212, 2.2);
      });
    },
    renderLayer7({ ctx, glowCtx, modeState, players, time }) {
      const altMap = modeState.altitude_by_player || {};
      const holder = String(modeState.crown_holder_id || "").toLowerCase();
      const maxAlt = Math.max(500, ...Object.values(altMap).map((v) => Number(v) || 0));
      const list = players.length ? players.slice(0, 10) : [{ login_id: "c1" }, { login_id: "c2" }];

      list.forEach((p, idx) => {
        const lk = String(p.login_id || "").toLowerCase();
        const alt = Number(altMap[lk]) || 0;
        const ratio = Math.min(1, alt / maxAlt);
        const py = Math.round(204 - ratio * 124);
        const spread = (1 - ratio * 0.7) * 96;
        const px = Math.round(240 + (idx % 2 === 0 ? -1 : 1) * ((Math.floor(idx / 2) + 0.5) / 5) * spread * 2);

        if (alt > 0) {
          ctx.strokeStyle = "#fdf6e2";
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(px, py - 4);
          ctx.lineTo(240, Math.max(76, py - 32));
          ctx.stroke();
        }

        drawArticulatedAvatar(ctx, glowCtx, {
          x: px,
          y: py,
          scale: 1.35,
          color: lk === holder ? "#f7c631" : "#8cf2ff",
          crowned: lk === holder,
          anim: time + idx,
          label: p.display_name || ""
        });
      });
    },
    renderLayer8({ ctx, W, H, time }) {
      drawForegroundFrame(ctx, W, H, time, "ferns");
    },
    renderLayer9({ setAmbient, addLight }) {
      setAmbient("#102542", 0.16);
      addLight(240, 62, 82, "#fff0a6", 0.85, 0.05);
    }
  };
}

/* =========================================================================
   3. SKY-DOCK BALLOON RACE — Stratosphere Storm Ascent
   ========================================================================= */
function createSkyDockBalloonMode() {
  return {
    onEvent(ev, stage) {
      if (ev.type === "burner_burst") {
        stage.audio?.play("burner_whoosh");
      } else if (ev.type === "storm_front_rise") {
        stage.audio?.play("thunder_crack");
        stage.vfx.addTrauma(0.38);
        stage.vfx.triggerFlash("#cfe2f5", 0.22);
        stage.vfx.spawnLightning(240, 198, 220, 250, { color: "#fff0a6", thickness: 2, maxLife: 0.25 });
      }
    },
    step({ dt, vfx, W, H }) {
      if (Math.random() < dt * 14) vfx.spawnWeather(W, H, "rain", 1, { groundY: 245 });
    },
    renderLayer0({ ctx, W, H, tension }) {
      drawBayerBackdrop(ctx, W, H, BIOME_PALETTES.storm_ascent.sky, tension);
    },
    renderLayer1({ ctx, W, time }) {
      drawPixelMountainRidge(ctx, W, 232, 36, 7.1, "#181430", "#2f2a54", time * 1.2);
    },
    renderLayer2({ ctx, W, time }) {
      drawPixelCloudBank(ctx, W, 62, time, "#fdf6e2", "#b8c7de", "#4a5670", 5);
    },
    renderLayer3({ ctx, H }) {
      drawBayerLightCone(ctx, 180, 0, 220, H, 24, 96, "#ffe49e", 0.12);
    },
    renderLayer4({ ctx, time }) {
      // Soaring Falcons in Upper Cloud Layer
      const fx = Math.round(((time * 22) % 520) - 20);
      drawPixelSprite(ctx, "safari_falcon", Math.floor(time * 7), fx, 48, 1.4);
    },
    renderLayer5({ ctx, W, time, modeState, vfx }) {
      // Rising Dark Purple Lightning Storm Front Bank
      const stormAlt = Number(modeState.storm_altitude) || 80;
      const sy = Math.max(152, Math.round(232 - Math.min(82, stormAlt * 0.14)));
      drawPixelCloudBank(ctx, W, sy, time * 1.6, "#5d24b8", "#26104f", "#140926", 9);
      ctx.fillStyle = "#180d30";
      ctx.fillRect(0, sy + 10, W, 270 - sy);

      if (Math.sin(time * 7) > 0.82) {
        const lx = 60 + ((Math.floor(time * 5) * 97) % 360);
        vfx.spawnLightning(lx, sy, lx - 12, sy + 36, { color: "#fff0a6", thickness: 1, maxLife: 0.08 });
      }
    },
    renderLayer6() {},
    renderLayer7({ ctx, glowCtx, modeState, players, time }) {
      const altMap = modeState.altitude_by_player || {};
      const list = players.length ? players.slice(0, 8) : [{ login_id: "b1" }, { login_id: "b2" }, { login_id: "b3" }];
      const maxAlt = Math.max(550, ...Object.values(altMap).map((v) => Number(v) || 200));

      list.forEach((p, idx) => {
        const lk = String(p.login_id || "").toLowerCase();
        const alt = altMap[lk] !== undefined ? Number(altMap[lk]) : 200;
        const ratio = Math.min(1, alt / maxAlt);
        const bx = list.length === 1 ? 240 : Math.round(64 + (idx / (list.length - 1)) * 352);
        const by = Math.round(186 - ratio * 116 + Math.sin(time * 2.2 + idx) * 3);
        drawPixelSprite(ctx, "hot_air_balloon", Math.floor(time * 6) + idx, bx, by, 2.2);
      });

      drawDiegeticBar(ctx, glowCtx, {
        x: 96,
        y: 244,
        w: 288,
        h: 13,
        ratio: Math.min(1, (Number(modeState.storm_altitude) || 80) / maxAlt),
        colorA: "#5d24b8",
        colorB: "#fff0a6",
        label: "STORM FRONT",
        valueText: `${modeState.storm_altitude || 80}M`
      });
    },
    renderLayer8({ ctx, W, H, time }) {
      drawForegroundFrame(ctx, W, H, time, "pillars");
    },
    renderLayer9({ setAmbient, addLight, players, modeState }) {
      setAmbient("#141933", 0.24);
      const list = players.length ? players.slice(0, 8) : [{ login_id: "b1" }, { login_id: "b2" }, { login_id: "b3" }];
      const altMap = modeState.altitude_by_player || {};
      const maxAlt = Math.max(550, ...Object.values(altMap).map((v) => Number(v) || 200));
      list.forEach((p, idx) => {
        const lk = String(p.login_id || "").toLowerCase();
        const alt = altMap[lk] !== undefined ? Number(altMap[lk]) : 200;
        const bx = list.length === 1 ? 240 : Math.round(64 + (idx / (list.length - 1)) * 352);
        const by = Math.round(186 - Math.min(1, alt / maxAlt) * 116);
        addLight(bx, by + 6, 38, "#ffb36b", 0.72, 0.12);
      });
    }
  };
}

export function createSoloModeRenderers() {
  return {
    laser_floor: createLaserFloorMode(),
    crown_island: createCrownIslandMode(),
    sky_dock_balloon: createSkyDockBalloonMode()
  };
}
