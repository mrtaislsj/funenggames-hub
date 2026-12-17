// Bespoke 10-Layer Multi-Style Renderers for Existing 6 Co-Op LIVE Modes
// 9.  Boss Raid: Shield & Strike -> PIXEL_HD2D
// 10. Minecart Switchback -> PIXEL_HD2D
// 11. Lava Shaft Escape -> NEON_HYPER_ARCADE
// 12. UFO Tractor Snap -> NEON_HYPER_ARCADE
// 13. Orbital Meteor Defense -> NEON_HYPER_ARCADE
// 14. Ramen Rush -> PIXEL_HD2D
// Strictly ZERO Unicode emojis, ZERO SVG elements, ZERO style mixing, ZERO pure #000000/#FFFFFF.

import { Spring1D } from "../live-vfx.js?v=5";
import {
  BIOME_PALETTES,
  drawBayerBackdrop,
  drawBayerLightCone,
  drawDitheredShadow,
  drawPixelMountainRidge,
  drawPixelSprite,
  fillTiledRect
} from "../live-pixel-atlas.js?v=4";
import {
  drawArticulatedAvatar,
  drawCausticLiquid,
  drawDiegeticBar,
  drawForegroundFrame,
  drawHolographicGrid,
  drawNativePipelineDome,
  drawSmoothVolumetricCone,
  drawTexturedBevelPanel,
  hexAlpha
} from "../live-stage.js?v=5";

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
   9. BOSS RAID: SHIELD & STRIKE — Obsidian Demon Citadel (PIXEL_HD2D)
   ========================================================================= */
function createBossRaidMode() {
  const bossHpSpring = new Spring1D(1, 130, 18);
  const roomHpSpring = new Spring1D(1, 130, 18);
  let bossFlash = 0;
  let bossLunge = 0;

  return {
    pipeline: "PIXEL_HD2D",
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
      ctx.fillStyle = "#f78e2c";
      ctx.fillRect(318, 34, 30, 30);
      ctx.fillStyle = "#290d1c";
      ctx.fillRect(323, 38, 22, 22);
      drawPixelMountainRidge(ctx, W, 166, 52, 3.1, "#210c19", "#5c1d28", time * 1.4);
    },
    renderLayer2({ ctx, time }) {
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
      fillTiledRect(ctx, "lava_crust", 0, 212, W, H - 212, {
        frame: Math.floor(time * 5),
        topTrim: "#fff0a6"
      });
      fillTiledRect(ctx, "volcanic_basalt", 0, 192, W, 22, { topTrim: "#ff7a8a", borderInk: true });
    },
    renderLayer6({ drawScanlineReflection }) {
      drawScanlineReflection(214, 24, 0.3, 1.8, (rCtx) => {
        rCtx.fillStyle = "#ff7a8a";
        rCtx.fillRect(306, 98, 72, 92);
      });
    },
    renderLayer7({ ctx, glowCtx, modeState, players, time }) {
      const classesMap = modeState.player_classes || {};
      const party = players.length
        ? players.slice(0, 8)
        : [{ login_id: "s1" }, { login_id: "m1" }, { login_id: "t1" }, { login_id: "s2" }];

      party.forEach((p, idx) => {
        const lk = String(p.login_id || "").toLowerCase();
        const rc = classesMap[lk] || p.role_class || (idx % 3 === 1 ? "medic" : idx % 3 === 2 ? "tank" : "striker");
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
   10. MINECART SWITCHBACK — Crystal Canyon Twilight Cavern (PIXEL_HD2D)
   ========================================================================= */
function createMinecartSwitchbackMode() {
  const boostSpring = new Spring1D(0, 130, 16);
  let jumpAnim = 0;

  return {
    pipeline: "PIXEL_HD2D",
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
      if (Math.random() < dt * 10) vfx.spawnWeather(W, H, "spores", 1);
    },
    renderLayer0({ ctx, W, H, tension }) {
      drawBayerBackdrop(ctx, W, H, BIOME_PALETTES.crystal_cavern.sky, tension);
    },
    renderLayer1({ ctx, W, time }) {
      drawPixelMountainRidge(ctx, W, 178, 62, 1.9, "#111e38", "#1f3c63", time * 16);
    },
    renderLayer2({ ctx, time }) {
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
      fillTiledRect(ctx, "caustic_water", 302, 46, 16, 190, { frame: Math.floor(time * 8) });
      drawPixelSprite(ctx, "treasure_chest", jumpAnim > 0 ? 1 : 0, 412, 134, 1.8);
    },
    renderLayer5({ ctx, modeState, H }) {
      const rampActive = (Number(modeState.boost_pct) || 0) >= (Number(modeState.target_pct) || 75);
      for (let x = 18; x < 230; x += 36) {
        fillTiledRect(ctx, "dark_timber", x, 190, 8, H - 190, { borderInk: true });
      }
      fillTiledRect(ctx, "riveted_steel", 0, 186, 232, 6, { topTrim: "#fdf6e2", borderInk: true });

      // Animated Track Switch Lever
      ctx.fillStyle = "#151329";
      ctx.fillRect(222, 178, 10, 8);
      ctx.fillStyle = rampActive ? "#1fb879" : "#f78e2c";
      ctx.fillRect(rampActive ? 228 : 221, 168, 3, 12);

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
   11. LAVA SHAFT ESCAPE — Vertical Volcanic Lift Shaft (NEON_HYPER_ARCADE)
   ========================================================================= */
function createLavaShaftMode() {
  const liftSpring = new Spring1D(60, 85, 14);
  const magmaSpring = new Spring1D(0, 65, 14);

  return {
    pipeline: "NEON_HYPER_ARCADE",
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
      liftSpring.setTarget(Number(modeState.lift_altitude ?? modeState.lift_y) || 60);
      magmaSpring.setTarget(Number(modeState.magma_altitude ?? modeState.lava_y) || 0);
      liftSpring.step(dt);
      magmaSpring.step(dt);
      if (Math.random() < dt * 18) vfx.spawnWeather(W, H, "ash", 1);
    },
    renderLayer0({ ctx, W, H, tension, time }) {
      drawNativePipelineDome(ctx, W, H, "NEON_HYPER_ARCADE", ["#14081c", "#331026", "#6b1d28"], tension, time);
    },
    renderLayer1({ ctx, H, time }) {
      // Scrolling Etched Volcanic Shaft Spine
      const sy = (time * 18) % 36;
      ctx.fillStyle = "#181029";
      ctx.fillRect(96, 0, 288, H);
      ctx.strokeStyle = "rgba(247, 142, 44, 0.22)";
      ctx.lineWidth = 1;
      for (let y = -36; y < H; y += 36) {
        ctx.strokeRect(108, y + sy, 264, 30);
      }
    },
    renderLayer2({ ctx, H, time }) {
      const sy = (time * 28) % 48;
      for (let y = -48; y < H; y += 48) {
        drawTexturedBevelPanel(ctx, 96, y + sy, 288, 8, { baseColor: "#2b2a4a", radius: 0 });
      }
    },
    renderLayer3({ ctx, glowCtx, H }) {
      drawSmoothVolumetricCone(ctx, glowCtx, 240, 0, 240, H, 40, 150, "#ff8e52", 0.14);
    },
    renderLayer4({ ctx, time }) {
      // Overhead Spinning Winch Drums
      for (const wx of [158, 322]) {
        ctx.save();
        ctx.translate(wx, 20);
        ctx.rotate(time * 3.5);
        ctx.fillStyle = "#47567a";
        ctx.strokeStyle = "#fad02c";
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.arc(0, 0, 12, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }
    },
    renderLayer5({ ctx, glowCtx, W, H, modeState, time }) {
      drawTexturedBevelPanel(ctx, 0, 0, 102, H, { baseColor: "#191c38", textureId: "neon_circuit", radius: 0 });
      drawTexturedBevelPanel(ctx, W - 102, 0, 102, H, { baseColor: "#191c38", textureId: "neon_circuit", radius: 0 });

      const gap = Math.max(0, liftSpring.value - magmaSpring.value);
      const blink = gap < 55 ? Math.floor(time * 9) % 2 === 0 : true;
      for (const by of [64, 134, 204]) {
        ctx.fillStyle = blink ? "#ff3d68" : "#4a1728";
        ctx.beginPath();
        ctx.arc(94, by, 3.8, 0, Math.PI * 2);
        ctx.arc(W - 94, by, 3.8, 0, Math.PI * 2);
        ctx.fill();
        if (blink && glowCtx) {
          glowCtx.fillStyle = "rgba(255, 61, 104, 0.55)";
          glowCtx.beginPath();
          glowCtx.arc(94, by, 9, 0, Math.PI * 2);
          glowCtx.arc(W - 94, by, 9, 0, Math.PI * 2);
          glowCtx.fill();
        }
      }

      if ((Number(modeState.doors_sealed) || 0) > 0) {
        drawTexturedBevelPanel(ctx, 102, 174, 136, 12, { baseColor: "#384870", litColor: "#fad02c", radius: 2 });
        drawTexturedBevelPanel(ctx, 242, 174, 136, 12, { baseColor: "#384870", litColor: "#fad02c", radius: 2 });
      }
    },
    renderLayer6({ drawScanlineReflection }) {
      drawScanlineReflection(206, 22, 0.32, 1.8, (rCtx) => {
        rCtx.fillStyle = "#fad02c";
        rCtx.fillRect(136, 140, 208, 12);
      });
    },
    renderLayer7({ ctx, glowCtx, modeState, players, time, H }) {
      const gap = Math.max(0, Math.min(140, liftSpring.value - magmaSpring.value));
      const liftY = 142;
      const magmaY = Math.min(238, Math.max(154, 230 - (140 - gap) * 0.52));

      ctx.strokeStyle = (Number(modeState.overheat_seconds) || 0) > 0 ? "#f78e2c" : "#9bf8ff";
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(158, 0);
      ctx.lineTo(158, liftY);
      ctx.moveTo(322, 0);
      ctx.lineTo(322, liftY);
      ctx.stroke();

      drawTexturedBevelPanel(ctx, 134, liftY, 212, 12, { baseColor: "#2d3b63", litColor: "#fad02c", radius: 3 });

      const riders = players.length ? players.slice(0, 6) : [{ display_name: "Crew 1" }, { display_name: "Crew 2" }];
      riders.forEach((p, idx) => {
        const rx = riders.length === 1 ? 240 : 158 + (idx / (riders.length - 1)) * 164;
        drawArticulatedAvatar(ctx, glowCtx, {
          x: rx,
          y: liftY - 8,
          scale: 1.32,
          color: "#14c2e8",
          anim: time + idx
        });
      });

      // Incandescent Rising Magma Wave
      drawCausticLiquid(ctx, glowCtx, 102, magmaY, 276, H - magmaY, 1, "#fad02c", "#d92638", time);

      drawDiegeticBar(ctx, glowCtx, {
        x: 112,
        y: 244,
        w: 256,
        h: 13,
        ratio: (Number(modeState.deck ?? modeState.deck_level) || 0) / Math.max(1, Number(modeState.target_decks) || 8),
        colorA: "#f78e2c",
        colorB: "#5be0a6",
        label: `DECK ${modeState.deck ?? modeState.deck_level ?? 0}/${modeState.target_decks || 8}`,
        valueText: `+${Math.round(liftSpring.value - magmaSpring.value)}M`
      });
    },
    renderLayer8({ ctx, W, H, time }) {
      drawForegroundFrame(ctx, W, H, time, "girders");
    },
    renderLayer9({ setAmbient, addLight }) {
      setAmbient("#170a18", 0.28);
      addLight(240, 224, 135, "#f78e2c", 0.9, 0.12);
      addLight(240, 136, 78, "#9bf8ff", 0.7, 0.05);
    }
  };
}

/* =========================================================================
   12. UFO TRACTOR SNAP — Chrome Saucer & Ground Turrets (NEON_HYPER_ARCADE)
   ========================================================================= */
function createUfoTractorSnapMode() {
  const crateSpring = new Spring1D(45, 110, 15);

  function drawChromeSaucer(ctx, glowCtx, cx, cy, time) {
    ctx.save();
    ctx.translate(cx, cy);
    // Translucent cyan glass cockpit dome
    const dome = ctx.createRadialGradient(-3, -10, 2, 0, -6, 15);
    dome.addColorStop(0, "#eef8fc");
    dome.addColorStop(0.55, "#5be0a6");
    dome.addColorStop(1, "#184e59");
    ctx.fillStyle = dome;
    ctx.beginPath();
    ctx.arc(0, -3, 14, Math.PI, 0);
    ctx.closePath();
    ctx.fill();

    // Sleek Chrome Saucer Disc
    const hull = ctx.createLinearGradient(-34, -4, 34, 8);
    hull.addColorStop(0, "#eef8fc");
    hull.addColorStop(0.45, "#5a7099");
    hull.addColorStop(1, "#1c2242");
    ctx.fillStyle = hull;
    ctx.strokeStyle = "#9bf8ff";
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.ellipse(0, 1, 34, 8.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Spinning Neon Rim Lights
    for (let i = 0; i < 7; i += 1) {
      const a = (i / 7) * Math.PI + ((time * 4) % (Math.PI / 3.5));
      const lx = Math.cos(a) * 26;
      const ly = 1 + Math.sin(a) * 4.5;
      const col = i % 2 === 0 ? "#5be0a6" : "#fad02c";
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.arc(lx, ly, 2.2, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
    if (glowCtx) {
      glowCtx.fillStyle = "rgba(91, 224, 166, 0.45)";
      glowCtx.beginPath();
      glowCtx.ellipse(cx, cy + 2, 36, 12, 0, 0, Math.PI * 2);
      glowCtx.fill();
    }
  }

  return {
    pipeline: "NEON_HYPER_ARCADE",
    onEnter() {
      crateSpring.snap(45);
    },
    onEvent(ev, stage) {
      if (ev.type === "turret_zap") {
        stage.audio?.play("laser_zap");
        const tx = Math.random() > 0.5 ? 92 : 388;
        stage.vfx.spawnLightning(tx, 198, 240, 118, { color: "#14c2e8", thickness: 2 });
        stage.vfx.burstSparks(240, 118, 14, { color: "#5be0a6" });
      } else if (ev.type === "tractor_beam_snapped") {
        stage.audio?.play("tractor_snap");
        stage.vfx.heavyImpact(240, 130, "#5be0a6", 1.15, 206);
        stage.vfx.spawnCallout(240, 96, "BEAM SNAPPED!", { color: "#5be0a6" });
      }
    },
    step({ modeState, dt }) {
      crateSpring.setTarget(Number(modeState.crate_height ?? 45));
      crateSpring.step(dt);
    },
    renderLayer0({ ctx, W, H, tension, time }) {
      drawNativePipelineDome(ctx, W, H, "NEON_HYPER_ARCADE", ["#080b1f", "#141c45", "#273166"], tension, time);
      for (let s = 0; s < 26; s += 1) {
        ctx.fillStyle = (s + Math.floor(time * 4)) % 3 === 0 ? "#fad02c" : "#eef8fc";
        ctx.beginPath();
        ctx.arc((s * 73) % W, (s * 29) % 124, 0.9, 0, Math.PI * 2);
        ctx.fill();
      }
    },
    renderLayer1({ ctx, W }) {
      // Moonlit Midnight Ridge
      ctx.fillStyle = "#161d3d";
      ctx.beginPath();
      ctx.moveTo(0, 202);
      ctx.lineTo(86, 162);
      ctx.lineTo(188, 188);
      ctx.lineTo(312, 156);
      ctx.lineTo(W, 194);
      ctx.lineTo(W, 212);
      ctx.lineTo(0, 212);
      ctx.closePath();
      ctx.fill();
    },
    renderLayer2({ ctx, W }) {
      drawTexturedBevelPanel(ctx, 18, 168, 66, 38, { baseColor: "#1d284d", radius: 4 });
      drawTexturedBevelPanel(ctx, W - 84, 168, 66, 38, { baseColor: "#1d284d", radius: 4 });
    },
    renderLayer3({ ctx, glowCtx, time }) {
      const sway = Math.sin(time * 1.1) * 44;
      drawSmoothVolumetricCone(ctx, glowCtx, 52, 168, 180 + sway, 10, 6, 48, "#14c2e8", 0.14);
      drawSmoothVolumetricCone(ctx, glowCtx, 428, 168, 300 - sway, 10, 6, 48, "#14c2e8", 0.14);
    },
    renderLayer4({ ctx, time }) {
      // Moonlit Clouds
      ctx.fillStyle = "rgba(74, 96, 148, 0.25)";
      ctx.beginPath();
      ctx.ellipse(120 + Math.sin(time * 0.4) * 14, 44, 52, 12, 0, 0, Math.PI * 2);
      ctx.ellipse(360 - Math.sin(time * 0.4) * 14, 52, 48, 11, 0, 0, Math.PI * 2);
      ctx.fill();
    },
    renderLayer5({ ctx, glowCtx, W, H, time }) {
      drawHolographicGrid(ctx, glowCtx, W, H, 204, time, "#5be0a6", 18);
      // Armored Supply Flatbed
      drawTexturedBevelPanel(ctx, 206, 192, 62, 14, { baseColor: "#33436e", litColor: "#fad02c", radius: 3 });
      drawTexturedBevelPanel(ctx, 254, 182, 20, 24, { baseColor: "#d96b27", radius: 3 });
    },
    renderLayer6({ ctx, time }) {
      const ux = 240 + Math.sin(time * 1.8) * 10;
      ctx.fillStyle = "rgba(91, 224, 166, 0.22)";
      ctx.beginPath();
      ctx.ellipse(ux, 206, 42, 6, 0, 0, Math.PI * 2);
      ctx.fill();
    },
    renderLayer7({ ctx, glowCtx, modeState, time }) {
      const ux = 240 + Math.sin(time * 1.8) * 10;
      const uy = 58 + Math.cos(time * 2.4) * 3;
      const integrity = Math.max(0, Math.min(100, Number(modeState.beam_integrity ?? modeState.beam_hp ?? 80)));

      if (integrity > 0) {
        drawSmoothVolumetricCone(
          ctx,
          glowCtx,
          ux,
          uy + 6,
          ux,
          204,
          22,
          94,
          "#5be0a6",
          0.28 * (integrity / 100) + 0.08
        );
      }

      drawChromeSaucer(ctx, glowCtx, ux, uy, time);

      // Levitating Cargo Crate
      const crateY = 182 - (Math.max(0, Math.min(100, crateSpring.value)) / 100) * 104;
      drawTexturedBevelPanel(ctx, ux - 11, crateY - 9, 22, 18, {
        baseColor: "#c98a2c",
        litColor: "#fae69e",
        radius: 3
      });

      // Twin Ground Laser Turrets
      for (const tx of [92, 144, 336, 388]) {
        drawTexturedBevelPanel(ctx, tx - 9, 196, 18, 10, { baseColor: "#26365e", litColor: "#9bf8ff", radius: 2 });
        ctx.strokeStyle = "#9bf8ff";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(tx, 196);
        ctx.lineTo(tx + (ux - tx) * 0.08, 186);
        ctx.stroke();
      }

      drawDiegeticBar(ctx, glowCtx, {
        x: 96,
        y: 244,
        w: 288,
        h: 13,
        ratio: integrity / 100,
        colorA: "#1fb879",
        colorB: "#5be0a6",
        label: `BEAM ${integrity}%`,
        valueText: `SAVED:${modeState.crates_saved || 0}`
      });
    },
    renderLayer8({ ctx, W, H, time }) {
      drawForegroundFrame(ctx, W, H, time, "girders");
    },
    renderLayer9({ setAmbient, addLight, time }) {
      const ux = 240 + Math.sin(time * 1.8) * 10;
      setAmbient("#0a1026", 0.3);
      addLight(ux, 118, 98, "#5be0a6", 0.82, 0.08);
      addLight(240, 194, 54, "#ffd275", 0.65, 0.04);
    }
  };
}

/* =========================================================================
   13. ORBITAL METEOR DEFENSE — Earth Horizon & Hex Radar (NEON_HYPER_ARCADE)
   ========================================================================= */
function createOrbitalMeteorMode() {
  let volleyTimer = 0;

  function drawHexReticle(ctx, glowCtx, cx, cy, r, angle, color = "#ff4d79") {
    const trace = (c) => {
      c.beginPath();
      for (let i = 0; i < 6; i += 1) {
        const a = angle + (i / 6) * Math.PI * 2;
        const px = cx + Math.cos(a) * r;
        const py = cy + Math.sin(a) * r;
        if (i === 0) c.moveTo(px, py);
        else c.lineTo(px, py);
      }
      c.closePath();
    };
    ctx.save();
    ctx.strokeStyle = color;
    ctx.lineWidth = 1.6;
    trace(ctx);
    ctx.stroke();
    ctx.restore();
    if (glowCtx) {
      glowCtx.save();
      glowCtx.strokeStyle = color;
      glowCtx.lineWidth = 3.2;
      trace(glowCtx);
      glowCtx.stroke();
      glowCtx.restore();
    }
  }

  return {
    pipeline: "NEON_HYPER_ARCADE",
    onEnter() {
      volleyTimer = 0;
    },
    onEvent(ev, stage) {
      if (ev.type === "railgun_lock") {
        stage.audio?.play("lock_in");
      } else if (ev.type === "orbital_laser_volley") {
        volleyTimer = 0.75;
        stage.audio?.play("railgun_volley");
        stage.vfx.heavyImpact(240, 96, "#14c2e8", 1.1, 220);
        stage.vfx.spawnCallout(240, 68, `${ev.destroyed} SHATTERED!`, { color: "#9bf8ff" });
      }
    },
    step({ dt, vfx, W, H }) {
      if (volleyTimer > 0) volleyTimer = Math.max(0, volleyTimer - dt);
      if (Math.random() < dt * 8) vfx.spawnWeather(W, H, "motes", 1, { color: "#9bf8ff" });
    },
    renderLayer0({ ctx, W, H, tension, time }) {
      drawNativePipelineDome(ctx, W, H, "NEON_HYPER_ARCADE", ["#07091a", "#0d1636", "#162d59"], tension, time);
      for (let s = 0; s < 36; s += 1) {
        ctx.fillStyle = (s + Math.floor(time * 3)) % 4 === 0 ? "#9bf8ff" : "#eef8fc";
        ctx.beginPath();
        ctx.arc((s * 89) % W, (s * 41) % 190, 0.9, 0, Math.PI * 2);
        ctx.fill();
      }
    },
    renderLayer1({ ctx, glowCtx, W }) {
      // Glowing Curved Blue Earth Horizon
      const earth = ctx.createRadialGradient(W * 0.5, 430, 175, W * 0.5, 430, 232);
      earth.addColorStop(0, "#1c549e");
      earth.addColorStop(0.84, "#38b6ff");
      earth.addColorStop(0.95, "#b8f5ff");
      earth.addColorStop(1, "rgba(56, 182, 255, 0)");
      ctx.fillStyle = earth;
      ctx.beginPath();
      ctx.arc(W * 0.5, 430, 232, Math.PI * 1.15, Math.PI * 1.85);
      ctx.fill();
      if (glowCtx) {
        glowCtx.strokeStyle = "rgba(130, 240, 255, 0.55)";
        glowCtx.lineWidth = 5;
        glowCtx.beginPath();
        glowCtx.arc(W * 0.5, 430, 216, Math.PI * 1.2, Math.PI * 1.8);
        glowCtx.stroke();
      }
    },
    renderLayer2({ ctx, time }) {
      // Sweeping CRT Emerald Radar Dome
      ctx.save();
      ctx.strokeStyle = "rgba(91, 224, 166, 0.22)";
      ctx.lineWidth = 1;
      for (const r of [55, 95, 135]) {
        ctx.beginPath();
        ctx.arc(240, 198, r, Math.PI, 0);
        ctx.stroke();
      }
      const sweepA = Math.PI + ((time * 1.2) % Math.PI);
      const sx = 240 + Math.cos(sweepA) * 135;
      const sy = 198 + Math.sin(sweepA) * 135;
      ctx.strokeStyle = "rgba(91, 224, 166, 0.65)";
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(240, 198);
      ctx.lineTo(sx, sy);
      ctx.stroke();
      ctx.restore();
    },
    renderLayer3({ ctx, glowCtx }) {
      drawSmoothVolumetricCone(ctx, glowCtx, 240, 222, 240, 24, 200, 70, "#5ec8f8", 0.1);
    },
    renderLayer4({ ctx, time }) {
      const dx = Math.sin(time * 0.9) * 24;
      drawTexturedBevelPanel(ctx, 72 + dx, 142, 24, 8, { baseColor: "#263a66", litColor: "#9bf8ff", radius: 2 });
      drawTexturedBevelPanel(ctx, 384 - dx, 142, 24, 8, { baseColor: "#263a66", litColor: "#9bf8ff", radius: 2 });
    },
    renderLayer5({ ctx }) {
      // Twin Railgun Command Bastion
      drawTexturedBevelPanel(ctx, 148, 196, 184, 12, { baseColor: "#1d2a4d", litColor: "#9bf8ff", radius: 3 });
      drawTexturedBevelPanel(ctx, 206, 178, 68, 34, { baseColor: "#2c3d6b", litColor: "#eef8fc", radius: 4 });
    },
    renderLayer6({ drawScanlineReflection }) {
      drawScanlineReflection(218, 22, 0.24, 1.2, (rCtx) => {
        rCtx.fillStyle = "#5ec8f8";
        rCtx.fillRect(206, 178, 68, 34);
      });
    },
    renderLayer7({ ctx, glowCtx, modeState, time, vfx }) {
      const wave = Math.max(3, Number(modeState.wave_size ?? modeState.incoming) || 5);
      const locked = Array.isArray(modeState.locked_turrets)
        ? modeState.locked_turrets.length
        : Number(modeState.locks) || 3;

      for (let m = 0; m < wave; m += 1) {
        const ang = -Math.PI * 0.85 + (m / Math.max(1, wave - 1)) * (Math.PI * 0.7);
        const dist = 104 + Math.sin(time * 1.5 + m) * 8;
        const mx = 240 + Math.cos(ang) * dist;
        const my = 188 + Math.sin(ang) * dist;
        const isLocked = m < locked;

        if (volleyTimer > 0 && isLocked) {
          vfx.spawnLightning(222, 180, mx, my, { color: "#14c2e8", thickness: 2, maxLife: 0.06 });
          vfx.spawnLightning(258, 180, mx, my, { color: "#9bf8ff", thickness: 1.5, maxLife: 0.06 });
          continue;
        }

        // Flaming Polygon Asteroid
        ctx.save();
        ctx.translate(mx, my);
        ctx.rotate(time * 1.4 + m);
        ctx.fillStyle = "#6e473b";
        ctx.strokeStyle = "#f78e2c";
        ctx.lineWidth = 1.3;
        ctx.beginPath();
        for (let v = 0; v < 7; v += 1) {
          const va = (v / 7) * Math.PI * 2;
          const vr = 8 + ((v * 3 + m) % 4);
          if (v === 0) ctx.moveTo(Math.cos(va) * vr, Math.sin(va) * vr);
          else ctx.lineTo(Math.cos(va) * vr, Math.sin(va) * vr);
        }
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.restore();

        if (isLocked) {
          drawHexReticle(ctx, glowCtx, mx, my, 15, time * 2.2, "#ff4d79");
        }
      }

      drawDiegeticBar(ctx, glowCtx, {
        x: 96,
        y: 244,
        w: 288,
        h: 13,
        ratio: (Number(modeState.station_hp) ?? 100) / 100,
        colorA: "#14c2e8",
        colorB: "#9bf8ff",
        label: `HULL ${modeState.station_hp ?? 100}%`,
        valueText: `LOCK ${locked}/${wave}`
      });
    },
    renderLayer8({ ctx, W, H, time }) {
      drawForegroundFrame(ctx, W, H, time, "girders");
    },
    renderLayer9({ setAmbient, addLight }) {
      setAmbient("#080d22", 0.24);
      addLight(240, 190, 96, "#8cf2ff", 0.84, 0.05);
    }
  };
}

/* =========================================================================
   14. RAMEN RUSH — Rainy Kowloon-Tokyo Yatai Alley (PIXEL_HD2D)
   ========================================================================= */
function createRamenRushMode() {
  return {
    pipeline: "PIXEL_HD2D",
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
    step({ dt, vfx, W, H }) {
      if (Math.random() < dt * 10) {
        vfx.burstSmoke(232 + Math.random() * 16, 156, 1, { color: "#fdf6e2", size: 3, vy: -22 });
      }
      if (Math.random() < dt * 12) {
        vfx.spawnWeather(W, H, "rain", 1, { groundY: 184 });
      }
    },
    renderLayer0({ ctx, W, H, tension }) {
      drawBayerBackdrop(ctx, W, H, BIOME_PALETTES.izakaya_alley.sky, tension);
    },
    renderLayer1({ ctx, W }) {
      fillTiledRect(ctx, "dark_timber", 0, 26, W, 166);
    },
    renderLayer2({ ctx, W }) {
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
      for (let i = 0; i < 4; i += 1) {
        const lx = 78 + i * 108;
        const ly = 54 + Math.round(Math.sin(time * 2.2 + i) * 2);
        ctx.fillStyle = "#d9264e";
        ctx.fillRect(lx - 8, ly - 10, 16, 20);
        ctx.fillStyle = "#fff0a6";
        ctx.fillRect(lx - 5, ly - 6, 10, 12);
      }

      const totalTix = Math.max(8, Number(modeState.target_tickets ?? modeState.ticket_target) || 8);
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
      const targ = Math.max(1, Number(modeState.bowl_target ?? modeState.bowl_goal) || 8);

      // Nori sheets + scallion rings + chashu + ajitama + narutomaki
      drawPixelSprite(ctx, "ramen_bowl", Math.floor(time * 4), 240, 168, 3.2);
      if (prog >= 1) {
        ctx.fillStyle = "#1b3328";
        ctx.fillRect(216, 144, 8, 12);
        ctx.fillRect(226, 143, 8, 12);
      }
      if (prog >= 2) drawPixelSprite(ctx, "topping_chashu", 0, 224, 160, 1.8);
      if (prog >= 4) drawPixelSprite(ctx, "topping_egg", 0, 254, 160, 1.8);
      if (prog >= 6) drawPixelSprite(ctx, "topping_naruto", 0, 240, 158, 1.8);
      if (prog >= 7) {
        ctx.fillStyle = "#8cf0b6";
        ctx.fillRect(236, 154, 3, 3);
        ctx.fillRect(244, 155, 3, 3);
      }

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
        valueText: `TIX ${modeState.tickets_cleared || 0}/${modeState.target_tickets ?? modeState.ticket_target ?? 8}`
      });
    },
    renderLayer8({ ctx, W, H, time }) {
      drawForegroundFrame(ctx, W, H, time, "pillars");
    },
    renderLayer9({ setAmbient, addLight }) {
      setAmbient("#1c1018", 0.24);
      for (let i = 0; i < 4; i += 1) {
        addLight(78 + i * 108, 60, 56, "#ffb36b", 0.72, 0.08);
      }
      addLight(240, 166, 64, "#ffe7a3", 0.65, 0.04);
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
