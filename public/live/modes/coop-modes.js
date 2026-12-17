// Bespoke 10-Layer HD-2D 32-Bit Pixel-Art Renderers for All 6 Co-Op LIVE Modes
// Internal Resolution: 480x270 (16:9 Projector) / 160x90 (Live Mini-Preview).
// Modes: boss_raid (OSRS Bosses), minecart_switchback, lava_shaft,
//        ufo_tractor_snap, orbital_meteor, ramen_rush
// Strictly ZERO Unicode emojis, ZERO SVG elements, and ZERO pure #000000 / #FFFFFF lazy shading.

import { Spring1D } from "../live-vfx.js?v=4";
import {
  BIOME_PALETTES,
  drawBayerBackdrop,
  drawBayerLightCone,
  drawDitheredShadow,
  drawPixelCloudBank,
  drawPixelMountainRidge,
  drawPixelSprite,
  fillTiledRect
} from "../live-pixel-atlas.js?v=4";
import {
  drawArticulatedAvatar,
  drawDiegeticBar,
  drawForegroundFrame
} from "../live-stage.js?v=4";

const _bossImgCache = new Map();
function getBossImage(spritePath) {
  if (!spritePath || typeof Image === "undefined") return null;
  if (_bossImgCache.has(spritePath)) return _bossImgCache.get(spritePath);
  const img = new Image();
  const entry = { img, loaded: false, failed: false };
  img.onload = () => {
    entry.loaded = true;
  };
  img.onerror = () => {
    entry.failed = true;
  };
  img.src = spritePath;
  _bossImgCache.set(spritePath, entry);
  return entry;
}

/* =========================================================================
   1. BOSS RAID: SHIELD & STRIKE — Obsidian Demon Citadel
   ========================================================================= */
function createBossRaidMode() {
  const bossHpSpring = new Spring1D(1, 130, 18);
  const roomHpSpring = new Spring1D(1, 130, 18);
  let bossFlash = 0;
  let bossLunge = 0;

  return {
    onEnter() {
      bossFlash = 0;
      bossLunge = 0;
    },
    onEvent(ev, stage) {
      if (ev.type === "boss_hit") {
        bossFlash = 0.16;
        const rc = ev.role_class || "striker";
        stage.audio?.play(rc === "medic" ? "potion_overflow" : "laser_zap");
        stage.vfx.spawnLightning(120, 174, 342, 130, {
          color: rc === "medic" ? "#8cf0b6" : rc === "tank" ? "#8cf2ff" : "#ff7a8a",
          thickness: 2
        });
        stage.vfx.burstSparks(342, 130, 18, { color: "#fff0a6" });
        stage.vfx.addTrauma(0.2);
        stage.vfx.spawnCallout(342, 92, `-${ev.dmg}`, { color: "#fff0a6" });
      } else if (ev.type === "boss_telegraph_start") {
        stage.audio?.play("telegraph_alarm");
        stage.vfx.addTrauma(0.45);
        stage.vfx.spawnCallout(240, 74, "SHIELD WALL NOW!", { color: "#ff7a8a" });
      } else if (ev.type === "boss_telegraph_blocked") {
        bossLunge = 1;
        stage.audio?.play("shield_block");
        stage.vfx.heavyImpact(194, 152, "#8cf2ff", 1.15, 198);
        stage.vfx.spawnCallout(194, 110, "BLOCKED!", { color: "#8cf2ff" });
      } else if (ev.type === "boss_wipe_hit") {
        bossLunge = 1;
        stage.audio?.play("boss_slam");
        stage.vfx.heavyImpact(120, 175, "#d9264e", 1.25, 198);
        stage.vfx.spawnCallout(120, 128, `-${ev.dmg} HP!`, { color: "#ff7a8a" });
      }
    },
    step({ modeState, dt, vfx, W, H }) {
      const bMax = Math.max(1, Number(modeState.boss_max_hp) || 1200);
      const rMax = Math.max(1, Number(modeState.room_max_hp) || 300);
      bossHpSpring.setTarget((Number(modeState.boss_hp) ?? bMax) / bMax);
      roomHpSpring.setTarget((Number(modeState.room_hp) ?? rMax) / rMax);
      bossHpSpring.step(dt);
      roomHpSpring.step(dt);
      bossFlash = Math.max(0, bossFlash - dt);
      bossLunge = Math.max(0, bossLunge - dt * 3.2);
      if (modeState.telegraph?.active) vfx.addTrauma(dt * 0.42);
      if (Math.random() < dt * 16) vfx.spawnWeather(W, H, "ash", 1);
    },
    renderLayer0({ ctx, W, H, tension }) {
      drawBayerBackdrop(ctx, W, H, BIOME_PALETTES.demon_citadel.sky, tension);
    },
    renderLayer1({ ctx, W, time }) {
      // Blood-Orange Eclipsed Moon & Volcanic Horizon
      ctx.fillStyle = "#f78e2c";
      ctx.fillRect(318, 34, 30, 30);
      ctx.fillStyle = "#290d1c";
      ctx.fillRect(323, 38, 22, 22);
      drawPixelMountainRidge(ctx, W, 166, 52, 3.1, "#210c19", "#5c1d28", time * 1.4);
    },
    renderLayer2({ ctx, time }) {
      // Floating Crumbling Rune Monoliths
      for (let i = 0; i < 4; i += 1) {
        const mx = 56 + i * 114;
        const my = 52 + Math.round(Math.sin(time * 1.8 + i) * 4);
        fillTiledRect(ctx, "volcanic_basalt", mx, my, 16, 36, { topTrim: "#ff7a8a", borderInk: true });
        ctx.fillStyle = "#fff0a6";
        ctx.fillRect(mx + 6, my + 12, 4, 8);
      }
    },
    renderLayer3({ ctx, H }) {
      drawBayerLightCone(ctx, 342, 16, 342, H, 24, 110, "#ff8566", 0.14);
    },
    renderLayer4({ ctx, time }) {
      for (let x = 44; x <= 236; x += 64) {
        drawPixelSprite(ctx, "torch_sconce", Math.floor(time * 8) + x, x, 174, 1.5);
      }
    },
    renderLayer5({ ctx, W, H, time }) {
      // Obsidian Basalt Raid Bridge over 4-Frame Churning Lava Moat
      fillTiledRect(ctx, "lava_crust", 0, 212, W, H - 212, {
        frame: Math.floor(time * 5),
        topTrim: "#fff0a6"
      });
      fillTiledRect(ctx, "volcanic_basalt", 0, 192, W, 22, { topTrim: "#ff7a8a", borderInk: true });
    },
    renderLayer6({ time, drawScanlineReflection }) {
      drawScanlineReflection(214, 24, 0.3, 1.8, (rCtx) => {
        rCtx.fillStyle = "#ff7a8a";
        rCtx.fillRect(306, 98, 72, 92);
        void time;
      });
    },
    renderLayer7({ ctx, glowCtx, modeState, players, time }) {
      const classesMap = modeState.player_classes || {};
      const party = players.length
        ? players.slice(0, 8)
        : [{ login_id: "s1" }, { login_id: "m1" }, { login_id: "t1" }, { login_id: "s2" }];

      party.forEach((p, idx) => {
        const lk = String(p.login_id || "").toLowerCase();
        const rc = classesMap[lk] || (idx % 3 === 1 ? "medic" : idx % 3 === 2 ? "tank" : "striker");
        const ax = 36 + (idx % 4) * 34;
        const ay = 178 + Math.floor(idx / 4) * 8;
        drawArticulatedAvatar(ctx, glowCtx, {
          x: ax,
          y: ay,
          scale: 1.5,
          roleClass: rc,
          anim: time + idx * 0.6,
          label: p.display_name || ""
        });
      });

      // Tank Hexagonal Pixel Barrier Dome during 5s Wipe Telegraph
      const tel = modeState.telegraph;
      if (tel?.active || tel?.blocked) {
        const ratio = Math.min(1, (Number(tel.shield_taps) || 0) / Math.max(1, Number(tel.target_taps) || 6));
        ctx.fillStyle = "rgba(140, 242, 255, 0.24)";
        ctx.fillRect(184, 118, 8, 74);
        ctx.fillStyle = "#8cf2ff";
        ctx.fillRect(188, 114, 3, 78);
        if (tel.active) {
          drawDiegeticBar(ctx, glowCtx, {
            x: 26,
            y: 112,
            w: 146,
            h: 11,
            ratio,
            colorA: "#12a8c9",
            colorB: "#8cf2ff",
            label: `SHIELD ${tel.shield_taps}/${tel.target_taps}`
          });
        }
      }

      // Pixel-Quantized OSRS Raid Boss (or Multi-Frame 32-Bit Demon Wyrm Fallback)
      const bx = Math.round(348 - bossLunge * 44);
      const by = Math.round(132 + Math.sin(time * 2.8) * 3);
      const phase = Number(modeState.boss_phase) || 1;
      const entry = getBossImage(modeState.boss_sprite || "/live/bosses/kbd.png");

      drawDitheredShadow(ctx, bx, 192, 42, 5);
      if (entry && entry.loaded && !entry.failed) {
        const iw = entry.img.naturalWidth || 320;
        const ih = entry.img.naturalHeight || 320;
        const fit = Math.min(132 / iw, 112 / ih);
        const dw = Math.round(iw * fit);
        const dh = Math.round(ih * fit);
        ctx.save();
        ctx.imageSmoothingEnabled = false;
        if (bossFlash > 0) ctx.filter = "brightness(2.2)";
        ctx.drawImage(entry.img, Math.round(bx - dw * 0.5), Math.round(by - dh * 0.5), dw, dh);
        ctx.filter = "none";
        ctx.restore();
      } else {
        drawPixelSprite(
          ctx,
          phase >= 2 ? "jrpg_boss_phase2" : "jrpg_boss_normal",
          Math.floor(time * 5),
          bx,
          by,
          3.4,
          false,
          { flash: bossFlash > 0 }
        );
      }

      drawDiegeticBar(ctx, glowCtx, {
        x: 20,
        y: 244,
        w: 172,
        h: 13,
        ratio: roomHpSpring.value,
        colorA: "#0f7a5c",
        colorB: "#8cf0b6",
        label: "PARTY",
        valueText: `${modeState.room_hp ?? 300}HP`
      });
      drawDiegeticBar(ctx, glowCtx, {
        x: 214,
        y: 244,
        w: 246,
        h: 13,
        ratio: bossHpSpring.value,
        colorA: "#d9264e",
        colorB: "#f78e2c",
        label: `${(modeState.boss_name || "BOSS").slice(0, 12).toUpperCase()} P${phase}`,
        valueText: `${modeState.boss_hp ?? 1200}`
      });
    },
    renderLayer8({ ctx, W, H, time }) {
      drawForegroundFrame(ctx, W, H, time, "chains");
    },
    renderLayer9({ setAmbient, addLight, modeState }) {
      const phase = Number(modeState.boss_phase) || 1;
      setAmbient("#1c0a14", 0.3);
      addLight(348, 134, 88, phase >= 2 ? "#ff7a8a" : "#e8cdfc", 0.85, 0.09);
      addLight(110, 176, 72, "#ffb36b", 0.68, 0.1);
      addLight(240, 232, 110, "#f78e2c", 0.75, 0.1);
    }
  };
}

/* =========================================================================
   2. MINECART SWITCHBACK — Bioluminescent Crystal Cavern Trestle
   ========================================================================= */
function createMinecartSwitchbackMode() {
  const boostSpring = new Spring1D(0, 130, 16);
  let jumpAnim = 0;

  return {
    onEnter() {
      boostSpring.snap(0);
      jumpAnim = 0;
    },
    onEvent(ev, stage) {
      if (ev.type === "minecart_boost_up") {
        stage.audio?.play("minecart_rail");
        stage.vfx.burstSparks(142, 186, 10, { color: "#fff0a6" });
      } else if (ev.type === "minecart_canyon_jump") {
        jumpAnim = 1.4;
        stage.audio?.play("canyon_jump");
        stage.vfx.heavyImpact(288, 134, "#fff0a6", 1.1, 200);
        stage.vfx.spawnCallout(288, 96, "+300 GEMS + RELIC!", { color: "#fff0a6" });
      } else if (ev.type === "minecart_safe_tunnel") {
        stage.audio?.play("minecart_rail");
        stage.vfx.spawnCallout(260, 168, "+100 GEMS", { color: "#8cf2ff" });
      }
    },
    step({ modeState, dt, vfx, W, H }) {
      boostSpring.setTarget((Number(modeState.boost_pct) || 0) / 100);
      boostSpring.step(dt);
      if (jumpAnim > 0) jumpAnim = Math.max(0, jumpAnim - dt);
      if (Math.random() < dt * 22) {
        vfx.burstSparks(132, 187, 1, { color: "#f78e2c", speed: 75, angle: Math.PI, spread: 0.6 });
      }
      if (Math.random() < dt * 10) {
        vfx.spawnWeather(W, H, "spores", 1);
      }
    },
    renderLayer0({ ctx, W, H, tension }) {
      drawBayerBackdrop(ctx, W, H, BIOME_PALETTES.crystal_cavern.sky, tension);
    },
    renderLayer1({ ctx, W, time }) {
      drawPixelMountainRidge(ctx, W, 178, 62, 1.9, "#111e38", "#1f3c63", time * 16);
    },
    renderLayer2({ ctx, W, time }) {
      // Scrolling Cavern Columns & Glowing Crystal Clusters
      const scroll = Math.round((time * 42) % 96);
      for (let i = 0; i < 7; i += 1) {
        const cx = i * 96 - scroll;
        fillTiledRect(ctx, "volcanic_basalt", cx, 22, 18, 168, { borderInk: true });
        drawPixelSprite(ctx, i % 2 === 0 ? "crystal_amethyst" : "crystal_emerald", Math.floor(time * 3) + i, cx + 9, 152, 2);
      }
    },
    renderLayer3({ ctx, H }) {
      drawBayerLightCone(ctx, 210, 0, 250, H, 18, 86, "#8cf2ff", 0.12);
    },
    renderLayer4({ ctx, time }) {
      // Underground Waterfall & Relic Chest Shrine on Upper Canyon Ledge
      fillTiledRect(ctx, "caustic_water", 302, 46, 16, 190, { frame: Math.floor(time * 8) });
      drawPixelSprite(ctx, "treasure_chest", jumpAnim > 0 ? 1 : 0, 412, 134, 1.8);
    },
    renderLayer5({ ctx, modeState, H }) {
      const rampActive = (Number(modeState.boost_pct) || 0) >= (Number(modeState.target_pct) || 75);
      // Timber Trestle Supports & Brushed Steel Rails
      for (let x = 18; x < 230; x += 36) {
        fillTiledRect(ctx, "dark_timber", x, 190, 8, H - 190, { borderInk: true });
      }
      fillTiledRect(ctx, "riveted_steel", 0, 186, 232, 6, { topTrim: "#fdf6e2", borderInk: true });

      // Upper Canyon Ramp vs Lower Safe Tunnel Switch
      fillTiledRect(ctx, "riveted_steel", 232, 154, 72, 6, {
        topTrim: rampActive ? "#fff0a6" : "#4a5670",
        borderInk: true
      });
      fillTiledRect(ctx, "mossy_ruins", 364, 144, 116, H - 144, { topTrim: "#fff0a6", borderInk: true });
      fillTiledRect(ctx, "riveted_steel", 232, 192, 248, 6, {
        topTrim: !rampActive ? "#8cf2ff" : "#4a5670",
        borderInk: true
      });
    },
    renderLayer6({ ctx }) {
      drawDitheredShadow(ctx, 144, 186, 22, 3);
    },
    renderLayer7({ ctx, glowCtx, modeState, time }) {
      const u = jumpAnim > 0 ? 1 - jumpAnim / 1.4 : 0;
      const cx = jumpAnim > 0 ? Math.round(144 + u * 246) : 144;
      const cy = jumpAnim > 0 ? Math.round(174 - Math.sin(u * Math.PI) * 68 - u * 42) : 174 + (Math.floor(time * 16) % 2);
      drawPixelSprite(ctx, "minecart", Math.floor(time * 10), cx, cy, 2.2);

      drawDiegeticBar(ctx, glowCtx, {
        x: 76,
        y: 244,
        w: 328,
        h: 13,
        ratio: boostSpring.value,
        colorA: "#f78e2c",
        colorB: boostSpring.value >= 0.75 ? "#1fb879" : "#fff0a6",
        label: `BOOST ${modeState.boost_pct || 0}% (75% RAMP)`,
        valueText: `${modeState.gems || 0}G | ${modeState.relics || 0}R`,
        segments: 4
      });
    },
    renderLayer8({ ctx, W, H, time }) {
      drawForegroundFrame(ctx, W, H, time, "pillars");
    },
    renderLayer9({ setAmbient, addLight }) {
      setAmbient("#0c162b", 0.3);
      addLight(144, 172, 72, "#fff0a6", 0.82, 0.06);
      addLight(412, 134, 58, "#8cf2ff", 0.72, 0.08);
    }
  };
}

/* =========================================================================
   3. LAVA SHAFT ESCAPE — Subterranean Magma Elevator Shaft
   ========================================================================= */
function createLavaShaftMode() {
  const liftSpring = new Spring1D(60, 85, 14);
  const magmaSpring = new Spring1D(0, 65, 14);

  return {
    onEnter() {
      liftSpring.snap(60);
      magmaSpring.snap(0);
    },
    onEvent(ev, stage) {
      if (ev.type === "winch_pull") {
        stage.audio?.play("winch_ratchet");
      } else if (ev.type === "blast_door_slam") {
        stage.audio?.play("blast_door_slam");
        stage.vfx.heavyImpact(240, 174, "#f78e2c", 1.0, 176);
        stage.vfx.spawnCallout(240, 128, `DECK #${ev.deck} SEALED!`, { color: "#8cf0b6" });
      } else if (ev.type === "magma_surge") {
        stage.audio?.play("boss_slam");
        stage.vfx.addTrauma(0.45);
      }
    },
    step({ modeState, dt, vfx, W, H }) {
      liftSpring.setTarget(Number(modeState.lift_altitude) || 60);
      magmaSpring.setTarget(Number(modeState.magma_altitude) || 0);
      liftSpring.step(dt);
      magmaSpring.step(dt);
      if (Math.random() < dt * 18) vfx.spawnWeather(W, H, "ash", 1);
    },
    renderLayer0({ ctx, W, H, tension }) {
      drawBayerBackdrop(ctx, W, H, BIOME_PALETTES.magma_shaft.sky, tension);
    },
    renderLayer1({ ctx, H, time }) {
      fillTiledRect(ctx, "volcanic_basalt", 96, 0, 288, H, { scrollY: time * 14 });
    },
    renderLayer2({ ctx, H, time }) {
      // Scrolling Steel Shaft Deck Girders
      const sy = Math.round((time * 24) % 48);
      for (let y = -48; y < H; y += 48) {
        fillTiledRect(ctx, "riveted_steel", 96, y + sy, 288, 8, { borderInk: true });
      }
    },
    renderLayer3({ ctx, H }) {
      drawBayerLightCone(ctx, 240, 0, 240, H, 40, 140, "#ff9e5e", 0.1);
    },
    renderLayer4({ ctx, time }) {
      drawPixelCloudBank(ctx, 480, 198, time, "#ffb36b", "#cf381d", "#471723", 8);
    },
    renderLayer5({ ctx, W, H, modeState, time }) {
      // Left & Right Riveted Shaft Walls + Emergency Warning Beacons
      fillTiledRect(ctx, "corrugated_hangar", 0, 0, 102, H, { borderInk: true });
      fillTiledRect(ctx, "corrugated_hangar", W - 102, 0, 102, H, { borderInk: true });

      const gap = Math.max(0, liftSpring.value - magmaSpring.value);
      const blink = gap < 55 ? Math.floor(time * 8) % 2 === 0 : true;
      for (const by of [64, 134, 204]) {
        ctx.fillStyle = blink ? "#ff7a8a" : "#5e2114";
        ctx.fillRect(94, by, 6, 8);
        ctx.fillRect(W - 100, by, 6, 8);
      }

      if ((Number(modeState.doors_sealed) || 0) > 0) {
        fillTiledRect(ctx, "riveted_steel", 102, 174, 136, 12, { topTrim: "#fff0a6", borderInk: true });
        fillTiledRect(ctx, "riveted_steel", 242, 174, 136, 12, { topTrim: "#fff0a6", borderInk: true });
      }
    },
    renderLayer6({ drawScanlineReflection }) {
      drawScanlineReflection(206, 22, 0.32, 2.0, (rCtx) => {
        rCtx.fillStyle = "#fff0a6";
        rCtx.fillRect(136, 140, 208, 12);
      });
    },
    renderLayer7({ ctx, glowCtx, modeState, players, time, H }) {
      const gap = Math.max(0, Math.min(140, liftSpring.value - magmaSpring.value));
      const liftY = 142;
      const magmaY = Math.min(238, Math.max(154, Math.round(230 - (140 - gap) * 0.52)));

      // Heavy Winch Cables & Tiled Rescue Lift Platform
      ctx.fillStyle = (Number(modeState.overheat_seconds) || 0) > 0 ? "#f78e2c" : "#cfe2f5";
      ctx.fillRect(156, 0, 3, liftY);
      ctx.fillRect(321, 0, 3, liftY);
      fillTiledRect(ctx, "riveted_steel", 134, liftY, 212, 12, { topTrim: "#f7c631", borderInk: true });

      const riders = players.length ? players.slice(0, 6) : [{ display_name: "Crew 1" }, { display_name: "Crew 2" }];
      riders.forEach((p, idx) => {
        const rx = riders.length === 1 ? 240 : 158 + (idx / (riders.length - 1)) * 164;
        drawArticulatedAvatar(ctx, glowCtx, {
          x: rx,
          y: liftY - 8,
          scale: 1.35,
          color: "#8cf2ff",
          anim: time + idx
        });
      });

      // 4-Frame Churning Molten Magma Column
      fillTiledRect(ctx, "lava_crust", 102, magmaY, 276, H - magmaY, {
        frame: Math.floor(time * 6),
        topTrim: "#fff0a6"
      });

      drawDiegeticBar(ctx, glowCtx, {
        x: 112,
        y: 244,
        w: 256,
        h: 13,
        ratio: (Number(modeState.deck) || 0) / Math.max(1, Number(modeState.target_decks) || 8),
        colorA: "#f78e2c",
        colorB: "#8cf0b6",
        label: `DECK ${modeState.deck || 0}/${modeState.target_decks || 8}`,
        valueText: `+${Math.round(liftSpring.value - magmaSpring.value)}M`
      });
    },
    renderLayer8({ ctx, W, H, time }) {
      drawForegroundFrame(ctx, W, H, time, "girders");
    },
    renderLayer9({ setAmbient, addLight }) {
      setAmbient("#1a0e14", 0.3);
      addLight(240, 224, 130, "#f78e2c", 0.88, 0.12);
      addLight(240, 136, 78, "#ffe7a3", 0.7, 0.05);
    }
  };
}

/* =========================================================================
   4. UFO TRACTOR SNAP — Midnight Desert Outpost
   ========================================================================= */
function createUfoTractorSnapMode() {
  const crateSpring = new Spring1D(45, 110, 15);

  return {
    onEnter() {
      crateSpring.snap(45);
    },
    onEvent(ev, stage) {
      if (ev.type === "turret_zap") {
        stage.audio?.play("laser_zap");
        const tx = Math.random() > 0.5 ? 92 : 388;
        stage.vfx.spawnLightning(tx, 198, 240, 118, { color: "#8cf2ff", thickness: 2 });
        stage.vfx.burstSparks(240, 118, 14, { color: "#8cf0b6" });
      } else if (ev.type === "tractor_beam_snapped") {
        stage.audio?.play("tractor_snap");
        stage.vfx.heavyImpact(240, 130, "#8cf0b6", 1.15, 206);
        stage.vfx.spawnCallout(240, 96, "BEAM SNAPPED!", { color: "#8cf0b6" });
      }
    },
    step({ modeState, dt }) {
      crateSpring.setTarget(Number(modeState.crate_height ?? 45));
      crateSpring.step(dt);
    },
    renderLayer0({ ctx, W, H, tension, time }) {
      drawBayerBackdrop(ctx, W, H, BIOME_PALETTES.desert_night.sky, tension);
      for (let s = 0; s < 28; s += 1) {
        ctx.fillStyle = (s + Math.floor(time * 4)) % 3 === 0 ? "#fff0a6" : "#cfe2f5";
        ctx.fillRect((s * 73) % W, (s * 29) % 130, 1, 1);
      }
    },
    renderLayer1({ ctx, W, time }) {
      drawPixelMountainRidge(ctx, W, 196, 44, 6.2, "#191c38", "#3d3359", time * 0.6);
    },
    renderLayer2({ ctx, W }) {
      // Outpost Radar Bunkers
      fillTiledRect(ctx, "corrugated_hangar", 18, 168, 66, 38, { topTrim: "#8cf2ff", borderInk: true });
      fillTiledRect(ctx, "corrugated_hangar", W - 84, 168, 66, 38, { topTrim: "#8cf2ff", borderInk: true });
    },
    renderLayer3({ ctx, time }) {
      const sway = Math.sin(time * 1.1) * 44;
      drawBayerLightCone(ctx, 52, 168, 180 + sway, 10, 6, 48, "#8cf2ff", 0.1);
      drawBayerLightCone(ctx, 428, 168, 300 - sway, 10, 6, 48, "#8cf2ff", 0.1);
    },
    renderLayer4({ ctx, time }) {
      drawPixelCloudBank(ctx, 480, 48, time, "#6d7da6", "#3c466b", "#1b2436", 3);
    },
    renderLayer5({ ctx, W, H }) {
      // Sandy Desert Floor + Rescue Flatbed Truck
      fillTiledRect(ctx, "sandy_dune", 0, 206, W, H - 206, { topTrim: "#faeab9", borderInk: true });
      fillTiledRect(ctx, "riveted_steel", 206, 192, 62, 14, { topTrim: "#f7c631", borderInk: true });
      fillTiledRect(ctx, "riveted_steel", 254, 182, 20, 24, { topTrim: "#f78e2c", borderInk: true });
    },
    renderLayer6({ ctx }) {
      drawDitheredShadow(ctx, 240, 206, 36, 4);
    },
    renderLayer7({ ctx, glowCtx, modeState, time }) {
      const ux = 240 + Math.round(Math.sin(time * 1.8) * 10);
      const uy = 58 + Math.round(Math.cos(time * 2.4) * 3);
      const integrity = Math.max(0, Math.min(100, Number(modeState.beam_integrity ?? 100)));

      if (integrity > 0) {
        drawBayerLightCone(ctx, ux, uy + 8, ux, 204, 24, 92, "#8cf0b6", 0.24 * (integrity / 100) + 0.08);
      }

      drawPixelSprite(ctx, "ufo_saucer", Math.floor(time * 6), ux, uy, 3.2);

      const crateY = Math.round(182 - (Math.max(0, Math.min(100, crateSpring.value)) / 100) * 104);
      drawPixelSprite(ctx, "treasure_chest", 0, ux, crateY, 1.9);

      // Ground Laser Turrets
      for (const tx of [92, 144, 336, 388]) {
        fillTiledRect(ctx, "riveted_steel", tx - 8, 196, 16, 10, { topTrim: "#8cf2ff", borderInk: true });
      }

      drawDiegeticBar(ctx, glowCtx, {
        x: 96,
        y: 244,
        w: 288,
        h: 13,
        ratio: integrity / 100,
        colorA: "#1fb879",
        colorB: "#8cf0b6",
        label: `BEAM ${integrity}%`,
        valueText: `SAVED:${modeState.crates_saved || 0}`
      });
    },
    renderLayer8({ ctx, W, H, time }) {
      drawForegroundFrame(ctx, W, H, time, "pillars");
    },
    renderLayer9({ setAmbient, addLight, time }) {
      const ux = 240 + Math.round(Math.sin(time * 1.8) * 10);
      setAmbient("#0d132b", 0.32);
      addLight(ux, 118, 95, "#8cf0b6", 0.8, 0.08);
      addLight(240, 194, 54, "#ffd275", 0.65, 0.04);
    }
  };
}

/* =========================================================================
   5. ORBITAL METEOR DEFENSE — Low-Orbit Command Bastion
   ========================================================================= */
function createOrbitalMeteorMode() {
  let volleyTimer = 0;

  return {
    onEnter() {
      volleyTimer = 0;
    },
    onEvent(ev, stage) {
      if (ev.type === "railgun_lock") {
        stage.audio?.play("lock_in");
      } else if (ev.type === "orbital_laser_volley") {
        volleyTimer = 0.75;
        stage.audio?.play("railgun_volley");
        stage.vfx.heavyImpact(240, 96, "#8cf2ff", 1.1, 220);
        stage.vfx.spawnCallout(240, 68, `${ev.destroyed} SHATTERED!`, { color: "#8cf2ff" });
      }
    },
    step({ dt, vfx, W, H }) {
      if (volleyTimer > 0) volleyTimer = Math.max(0, volleyTimer - dt);
      if (Math.random() < dt * 8) vfx.spawnWeather(W, H, "motes", 1, { color: "#8cf2ff" });
    },
    renderLayer0({ ctx, W, H, tension, time }) {
      drawBayerBackdrop(ctx, W, H, BIOME_PALETTES.low_orbit.sky, tension);
      for (let s = 0; s < 32; s += 1) {
        ctx.fillStyle = (s + Math.floor(time * 3)) % 4 === 0 ? "#8cf2ff" : "#fdf6e2";
        ctx.fillRect((s * 89) % W, (s * 41) % 190, 1, 1);
      }
    },
    renderLayer1({ ctx, W }) {
      // Curved Illuminated Planet Horizon & Orbital Ring
      fillTiledRect(ctx, "ice_crystal", 30, 222, W - 60, 48, { topTrim: "#8cf2ff", borderInk: true });
    },
    renderLayer2({ ctx, time }) {
      // Rotating Pixel Radar Sweep Grid
      const sx = 240 + Math.round(Math.cos(time * 1.4) * 130);
      const sy = 196 - Math.round(Math.abs(Math.sin(time * 1.4)) * 110);
      ctx.strokeStyle = "rgba(140, 242, 255, 0.35)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(240, 196);
      ctx.lineTo(sx, sy);
      ctx.stroke();
    },
    renderLayer3({ ctx }) {
      drawBayerLightCone(ctx, 240, 220, 240, 30, 180, 60, "#8cf2ff", 0.08);
    },
    renderLayer4({ ctx, time }) {
      // Drifting Defense Satellites
      const dx = Math.round(Math.sin(time * 0.9) * 24);
      fillTiledRect(ctx, "riveted_steel", 78 + dx, 142, 18, 8, { topTrim: "#8cf2ff", borderInk: true });
      fillTiledRect(ctx, "riveted_steel", 384 - dx, 142, 18, 8, { topTrim: "#8cf2ff", borderInk: true });
    },
    renderLayer5({ ctx }) {
      // Tiled Steel Orbital Command Station & Solar Wings
      fillTiledRect(ctx, "corrugated_hangar", 148, 196, 184, 12, { topTrim: "#8cf2ff", borderInk: true });
      fillTiledRect(ctx, "riveted_steel", 206, 178, 68, 34, { topTrim: "#fdf6e2", borderInk: true });
    },
    renderLayer6({ drawScanlineReflection }) {
      drawScanlineReflection(222, 22, 0.25, 1.4, (rCtx) => {
        rCtx.fillStyle = "#8cf2ff";
        rCtx.fillRect(206, 178, 68, 34);
      });
    },
    renderLayer7({ ctx, glowCtx, modeState, time, vfx }) {
      const wave = Math.max(3, Number(modeState.wave_size) || 5);
      const locked = (modeState.locked_turrets || []).length;

      for (let m = 0; m < wave; m += 1) {
        const ang = -Math.PI * 0.85 + (m / Math.max(1, wave - 1)) * (Math.PI * 0.7);
        const dist = 104 + Math.sin(time * 1.5 + m) * 8;
        const mx = Math.round(240 + Math.cos(ang) * dist);
        const my = Math.round(188 + Math.sin(ang) * dist);
        const isLocked = m < locked;

        if (volleyTimer > 0 && isLocked) {
          vfx.spawnLightning(240, 180, mx, my, { color: "#8cf2ff", thickness: 2, maxLife: 0.06 });
          continue;
        }

        drawPixelSprite(ctx, "orbital_asteroid", Math.floor(time * 4) + m, mx, my, 2.0);
        if (isLocked) {
          ctx.strokeStyle = "#ff7a8a";
          ctx.lineWidth = 1;
          ctx.strokeRect(mx - 12, my - 12, 24, 24);
        }
      }

      drawDiegeticBar(ctx, glowCtx, {
        x: 96,
        y: 244,
        w: 288,
        h: 13,
        ratio: (Number(modeState.station_hp) ?? 100) / 100,
        colorA: "#12a8c9",
        colorB: "#8cf2ff",
        label: `HULL ${modeState.station_hp ?? 100}%`,
        valueText: `LOCK ${locked}/${wave}`
      });
    },
    renderLayer8({ ctx, W, H, time }) {
      drawForegroundFrame(ctx, W, H, time, "girders");
    },
    renderLayer9({ setAmbient, addLight }) {
      setAmbient("#0a1024", 0.26);
      addLight(240, 190, 92, "#8cf2ff", 0.82, 0.05);
    }
  };
}

/* =========================================================================
   6. RAMEN RUSH — Warm Neon Alley Izakaya Counter
   ========================================================================= */
function createRamenRushMode() {
  return {
    onEvent(ev, stage) {
      if (ev.type === "ramen_ingredient") {
        stage.audio?.play("broth_sizzle");
        stage.vfx.burstSmoke(240, 156, 6, { color: "#fdf6e2", vy: -30, size: 4 });
      } else if (ev.type === "ramen_bowl_served") {
        stage.audio?.play("register_ding");
        stage.vfx.burstConfetti(240, 152, 20);
        stage.vfx.spawnCallout(240, 118, `BOWL #${ev.tickets_cleared}!`, { color: "#fff0a6" });
      } else if (ev.type === "ramen_golden_tip") {
        stage.audio?.play("register_ding");
        stage.vfx.heavyImpact(392, 160, "#f7c631", 0.9, 188);
        stage.vfx.spawnCallout(392, 122, "+5s GOLDEN TIP!", { color: "#fff0a6" });
      } else if (ev.type === "ramen_burned") {
        stage.audio?.play("penalty");
        stage.vfx.burstSmoke(240, 156, 14, { color: "#232642", size: 7 });
      }
    },
    step({ dt, vfx }) {
      if (Math.random() < dt * 10) {
        vfx.burstSmoke(232 + Math.random() * 16, 156, 1, { color: "#fdf6e2", size: 3, vy: -22 });
      }
    },
    renderLayer0({ ctx, W, H, tension }) {
      drawBayerBackdrop(ctx, W, H, BIOME_PALETTES.izakaya_alley.sky, tension);
    },
    renderLayer1({ ctx, W }) {
      fillTiledRect(ctx, "dark_timber", 0, 26, W, 166);
    },
    renderLayer2({ ctx, W }) {
      // Shoji Lattice Screen & Hanging Noren Shop Curtains
      for (let i = 0; i < 6; i += 1) {
        fillTiledRect(ctx, "velvet_curtain", 28 + i * 74, 18, 56, 36, { borderInk: true });
      }
      fillTiledRect(ctx, "wood_grain", 0, 82, W, 6, { borderInk: true });
    },
    renderLayer3({ ctx, H }) {
      for (let i = 0; i < 4; i += 1) {
        drawBayerLightCone(ctx, 78 + i * 108, 48, 78 + i * 108, H, 14, 68, "#ffd18c", 0.13);
      }
    },
    renderLayer4({ ctx, time, modeState }) {
      // Glowing Paper Lanterns + Order Tickets on Rail
      for (let i = 0; i < 4; i += 1) {
        const lx = 78 + i * 108;
        const ly = 54 + Math.round(Math.sin(time * 2.2 + i) * 2);
        ctx.fillStyle = "#d9264e";
        ctx.fillRect(lx - 8, ly - 10, 16, 20);
        ctx.fillStyle = "#fff0a6";
        ctx.fillRect(lx - 5, ly - 6, 10, 12);
      }

      const totalTix = Math.max(8, Number(modeState.target_tickets) || 8);
      const cleared = Number(modeState.tickets_cleared) || 0;
      for (let t = 0; t < totalTix; t += 1) {
        const tx = 48 + t * 40;
        ctx.fillStyle = t < cleared ? "#1fb879" : "#fae3b4";
        ctx.fillRect(tx, 88, 22, 26);
        ctx.fillStyle = "#151329";
        ctx.fillRect(tx + 3, 94, 16, 2);
        ctx.fillRect(tx + 3, 100, 12, 2);
      }
    },
    renderLayer5({ ctx, W, H }) {
      // Polished Hinoki Wood Noodle Counter
      fillTiledRect(ctx, "wood_grain", 18, 184, W - 36, 16, { topTrim: "#fae3b4", borderInk: true });
      fillTiledRect(ctx, "dark_timber", 18, 200, W - 36, H - 200, { borderInk: true });
    },
    renderLayer6({ time, drawScanlineReflection }) {
      drawScanlineReflection(186, 14, 0.24, 0.8, (rCtx) => {
        drawPixelSprite(rCtx, "ramen_bowl", Math.floor(time * 4), 240, 168, 3.0);
      });
    },
    renderLayer7({ ctx, glowCtx, modeState, time }) {
      const prog = Number(modeState.bowl_progress) || 0;
      const targ = Math.max(1, Number(modeState.bowl_target) || 8);

      drawPixelSprite(ctx, "ramen_bowl", Math.floor(time * 4), 240, 168, 3.2);
      if (prog >= 2) drawPixelSprite(ctx, "topping_chashu", 0, 224, 160, 1.8);
      if (prog >= 4) drawPixelSprite(ctx, "topping_egg", 0, 254, 160, 1.8);
      if (prog >= 6) drawPixelSprite(ctx, "topping_naruto", 0, 240, 158, 1.8);

      // Brass Cash Register
      fillTiledRect(ctx, "riveted_steel", 372, 154, 42, 30, { topTrim: "#f7c631", borderInk: true });
      drawPixelSprite(ctx, "crystal_gold", Math.floor(time * 3), 393, 146, 1.4);

      drawDiegeticBar(ctx, glowCtx, {
        x: 76,
        y: 244,
        w: 328,
        h: 13,
        ratio: prog / targ,
        colorA: "#f78e2c",
        colorB: "#fff0a6",
        label: `BOWL ${prog}/${targ}`,
        valueText: `TIX ${modeState.tickets_cleared || 0}/${modeState.target_tickets || 8} | ${modeState.kitchen_clock_sec ?? 180}s`
      });
    },
    renderLayer8({ ctx, W, H, time }) {
      drawForegroundFrame(ctx, W, H, time, "pillars");
    },
    renderLayer9({ setAmbient, addLight }) {
      setAmbient("#1c0f18", 0.26);
      for (let i = 0; i < 4; i += 1) {
        addLight(78 + i * 108, 56, 68, "#ffd18c", 0.76, 0.08);
      }
      addLight(240, 166, 64, "#ffe7a3", 0.65, 0.05);
    }
  };
}

export function createCoopModeRenderers() {
  return {
    boss_raid: createBossRaidMode(),
    minecart_switchback: createMinecartSwitchbackMode(),
    lava_shaft: createLavaShaftMode(),
    ufo_tractor_snap: createUfoTractorSnapMode(),
    orbital_meteor: createOrbitalMeteorMode(),
    ramen_rush: createRamenRushMode()
  };
}
