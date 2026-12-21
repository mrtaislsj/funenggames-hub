// Mode 9: Boss Raid: Shield & Strike — Obsidian Demon Citadel (HD-2D 32-Bit Pixel Diorama)
// Primary Engine: ENGINE_D_PIXEL_HD2D
// Readability Surface: dark-frosted
// Strictly ZERO SVGs, ZERO Unicode emojis, and ZERO pure #000000/#FFFFFF shading.

import { Spring1D } from "../../live-vfx.js?v=5";
import {
  BIOME_PALETTES,
  drawBayerBackdrop,
  drawBayerLightCone,
  drawDitheredShadow,
  drawPixelMountainRidge,
  drawPixelSprite,
  fillTiledRect
} from "../../live-pixel-atlas.js?v=4";
import {
  drawArticulatedAvatar,
  drawDiegeticBar,
  drawForegroundFrame
} from "../../live-stage.js?v=7";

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

export function createMode() {
  const bossHpSpring = new Spring1D(1, 130, 18);
  const roomHpSpring = new Spring1D(1, 130, 18);
  let bossFlash = 0;
  let bossLunge = 0;

  return {
    id: "boss_raid",
    name: "Boss Raid: Shield & Strike",
    engine: "ENGINE_D_PIXEL_HD2D",
    fallbackEngine: "ENGINE_D_PIXEL_HD2D",
    pipeline: "PIXEL_HD2D",
    readabilitySurface: "dark-frosted",
    primary: "#d9264e",
    accent: "#f7c631",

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
      } else if (ev.type === "weak_spot_break") {
        bossFlash = 0.24;
        stage?.audio?.play?.("sword_impact", { crit: true });
        stage?.vfx?.burstSparks?.(342, 126, 22, { color: "#fae27a" });
        stage?.vfx?.spawnCallout?.(342, 86, `LIMB BREAK -${ev.dmg}!`, { color: "#fae27a" });
      } else if (ev.type === "dome_shield_up" || ev.type === "party_revive" || ev.type === "mana_spark_gathered") {
        stage?.audio?.play?.("shield_tap");
        stage?.vfx?.burstSparks?.(136, 168, 12, { color: "#8cf0b6" });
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
          label: ""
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

export default createMode;
