// Bespoke 5-Layer Renderers for Co-Op LIVE Modes
// Modes: boss_raid (with OSRS Wiki boss sprites), minecart_switchback,
//        lava_shaft, ufo_tractor_snap, orbital_meteor, ramen_rush
// Strictly ZERO Unicode emojis and ZERO SVG elements anywhere in this module.

import { Spring1D } from "../live-vfx.js";
import {
  drawArticulatedAvatar,
  drawBayerBackdrop,
  drawDiegeticBar,
  drawProceduralCrest,
  drawStagePixelSprite,
  drawVolumetricGodRays
} from "../live-stage.js";

const _bossImageCache = new Map();
function getOsrsBossImage(spritePath) {
  if (!spritePath || typeof Image === "undefined") return null;
  if (_bossImageCache.has(spritePath)) {
    return _bossImageCache.get(spritePath);
  }
  const img = new Image();
  const entry = { img, loaded: false, failed: false };
  img.onload = () => {
    entry.loaded = true;
  };
  img.onerror = () => {
    entry.failed = true;
  };
  img.src = spritePath;
  _bossImageCache.set(spritePath, entry);
  return entry;
}

/* =========================================================================
   1. BOSS RAID: SHIELD & STRIKE (OSRS BOSSES)
   ========================================================================= */
function createBossRaidMode() {
  const bossHpSpring = new Spring1D(1, 130, 18);
  const roomHpSpring = new Spring1D(1, 130, 18);
  let bossFlash = 0;
  let bossLunge = 0;
  let strikeBeams = [];

  return {
    artStyle: "pixel32",
    onEnter() {
      bossFlash = 0;
      bossLunge = 0;
      strikeBeams = [];
    },
    onEvent(ev, stage) {
      if (ev.type === "boss_hit") {
        bossFlash = 1;
        const rc = ev.role_class || "striker";
        if (rc === "medic") {
          stage.audio?.play("potion_overflow");
          stage.vfx.burstSparks(430, 590, 16, { color: "#34d399" });
          stage.vfx.spawnCallout(430, 510, `+${ev.heal} RAID HP`, { color: "#6ee7b7", size: 22 });
        } else {
          stage.audio?.play("laser_zap", { pan: 0.25 });
        }
        strikeBeams.push({
          x0: 320 + Math.random() * 240,
          y0: 590,
          x1: 1120 + (Math.random() - 0.5) * 90,
          y1: 420 + (Math.random() - 0.5) * 80,
          color: rc === "medic" ? "#34d399" : rc === "tank" ? "#38bdf8" : "#f43f5e",
          life: 0,
          maxLife: 0.28
        });
        stage.vfx.burstPixelDebris(1130, 425, 16, { colors: ["#facc15", "#f97316", "#ef4444"], speed: 380 });
        stage.vfx.addTrauma(0.18);
        stage.vfx.spawnHitsplat(
          1130 + (Math.random() - 0.5) * 110,
          330 + (Math.random() - 0.5) * 50,
          `-${ev.dmg}`,
          "#dc2626"
        );
      } else if (ev.type === "boss_telegraph_start") {
        stage.audio?.play("telegraph_alarm");
        stage.vfx.addTrauma(0.42);
        stage.vfx.spawnCallout(800, 250, `WARNING: ${ev.attack_name || "BOSS WIPE"}! TANKS MASH SHIELD!`, {
          color: "#f87171",
          size: 25,
          maxLife: 1.6
        });
      } else if (ev.type === "shield_tap") {
        stage.audio?.play("shield_tap", { pan: -0.3 });
        stage.vfx.burstSparks(580, 500, 10, { color: "#38bdf8" });
      } else if (ev.type === "boss_telegraph_blocked") {
        stage.audio?.play("shield_block");
        bossLunge = 1;
        stage.vfx.heavyImpact(620, 480, "#38bdf8", 1.15);
        stage.vfx.spawnCallout(620, 360, "ATTACK BLOCKED BY TANKS!", { color: "#7dd3fc", size: 30 });
      } else if (ev.type === "boss_wipe_hit") {
        stage.audio?.play("boss_slam");
        bossLunge = 1;
        stage.vfx.heavyImpact(390, 575, "#ef4444", 1.3);
        stage.vfx.spawnCallout(390, 430, `RAID HIT -${ev.dmg} HP!`, { color: "#fca5a5", size: 30 });
      }
    },
    step({ modeState, dt, vfx }) {
      const bMax = Math.max(1, Number(modeState.boss_max_hp) || 1200);
      const rMax = Math.max(1, Number(modeState.room_max_hp) || 300);
      bossHpSpring.setTarget((Number(modeState.boss_hp) ?? bMax) / bMax);
      roomHpSpring.setTarget((Number(modeState.room_hp) ?? rMax) / rMax);
      bossHpSpring.step(dt);
      roomHpSpring.step(dt);

      bossFlash = Math.max(0, bossFlash - dt * 4.5);
      bossLunge = Math.max(0, bossLunge - dt * 3.2);
      strikeBeams = strikeBeams.filter((b) => {
        b.life += dt;
        return b.life < b.maxLife;
      });

      if (modeState.telegraph?.active) {
        vfx.addTrauma(dt * 0.45);
      }
      if (Math.random() < dt * 16) {
        vfx.spawnAmbientEmber(150 + Math.random() * 1300, 790, { color: "#ef4444" });
      }
    },
    renderLayer0({ ctx, W, H, modeState }) {
      const isPhase2 = bossHpSpring.value <= 0.5 || (Number(modeState.boss_phase) || 1) >= 2;
      drawBayerBackdrop(
        ctx,
        W,
        H,
        isPhase2
          ? ["#140726", "#3b0764", "#701a75", "#18181b"]
          : ["#09050e", "#1e1030", "#450a0a", "#14080c"]
      );
    },
    renderLayer1({ ctx, W, H, time }) {
      drawVolumetricGodRays(ctx, W, H, time, "rgba(239,68,68,0.08)", 5);
      // Volcanic basalt cavern pillars
      ctx.fillStyle = "#140b12";
      for (let i = 0; i < 6; i += 1) {
        const px = 110 + i * 275 + Math.sin(time * 0.15 + i) * 10;
        ctx.beginPath();
        ctx.moveTo(px - 45, 0);
        ctx.lineTo(px + 45, 0);
        ctx.lineTo(px + 18, 340);
        ctx.lineTo(px - 18, 340);
        ctx.closePath();
        ctx.fill();
      }
    },
    renderLayer2({ ctx, stage, W, H }) {
      // Obsidian Raid Bridge over Lava Fissures
      const fg = ctx.createLinearGradient(0, 645, 0, H);
      fg.addColorStop(0, "#261c24");
      fg.addColorStop(1, "#090609");
      ctx.fillStyle = fg;
      ctx.fillRect(0, 645, W, H - 645);
      ctx.fillStyle = "#ef4444";
      ctx.fillRect(0, 645, W, 4);
      stage.addLightHalo(1140, 630, 260, "#ef4444", 0.42);
    },
    renderLayer3({ ctx, glowCtx, stage, modeState, players, time }) {
      const classesMap = modeState.player_classes || {};
      const party = players.length
        ? players.slice(0, 10)
        : [
            { login_id: "s1", display_name: "Striker" },
            { login_id: "m1", display_name: "Medic" },
            { login_id: "t1", display_name: "Tank" }
          ];

      // Raid Party 32-Bit Pixel Knights on Left Side
      const f2 = Math.floor(time * 4) % 2;
      party.forEach((p, idx) => {
        const lk = String(p.login_id || "").toLowerCase();
        const rcKey = classesMap[lk] || (idx % 3 === 1 ? "medic" : idx % 3 === 2 ? "tank" : "striker");
        const spriteKey =
          rcKey === "medic" ? "knight_medic" : rcKey === "tank" ? "knight_tank" : "knight_striker";
        const ax = 155 + (idx % 5) * 92;
        const ay = 588 + Math.floor(idx / 5) * 48;
        drawStagePixelSprite(
          { ctx, isPixelPass: true },
          spriteKey,
          (f2 + idx) % 2,
          ax,
          ay,
          5.2,
          false
        );
      });

      // Tank Hexagonal Energy Dome Shield during Telegraph
      const tel = modeState.telegraph;
      if (tel?.active || tel?.blocked) {
        const shieldRatio = Math.min(1, (Number(tel.shield_taps) || 0) / Math.max(1, Number(tel.target_taps) || 6));
        ctx.save();
        ctx.strokeStyle = tel.blocked ? "#7dd3fc" : "#38bdf8";
        ctx.lineWidth = 4 + shieldRatio * 6;
        ctx.globalAlpha = 0.45 + shieldRatio * 0.5;
        ctx.beginPath();
        ctx.arc(360, 620, 245, -Math.PI * 0.85, -Math.PI * 0.12);
        ctx.stroke();
        ctx.restore();
        stage.addLightHalo(580, 520, 160, "#38bdf8", 0.35 + shieldRatio * 0.5);

        if (tel.active) {
          drawDiegeticBar(ctx, glowCtx, {
            x: 160,
            y: 430,
            w: 390,
            h: 28,
            ratio: shieldRatio,
            colorA: "#0284c7",
            colorB: "#7dd3fc",
            label: "TANK SHIELD WALL",
            valueText: `${tel.shield_taps}/${tel.target_taps} TAPS`
          });
        }
      }

      // Giant Animated OSRS Boss on Right Arena Pedestal
      const bossX = 1140 - bossLunge * 155;
      const bossY = 445 + Math.sin(time * 2.6) * 12;
      const phase = Number(modeState.boss_phase) || 1;
      const auraCol = phase === 3 ? "#f43f5e" : phase === 2 ? "#f97316" : "#a855f7";

      stage.addLightHalo(bossX, bossY, 220 + phase * 35, auraCol, 0.55 + bossFlash * 0.35);

      const spriteEntry = getOsrsBossImage(modeState.boss_sprite || "/live/bosses/kbd.png");
      ctx.save();
      ctx.translate(bossX, bossY);
      const breathe = 1 + Math.sin(time * 3.1) * 0.03 + (phase - 1) * 0.05;
      ctx.scale(breathe, breathe);

      if (spriteEntry && spriteEntry.loaded && !spriteEntry.failed) {
        const iw = spriteEntry.img.naturalWidth || 400;
        const ih = spriteEntry.img.naturalHeight || 400;
        const fit = Math.min(440 / iw, 380 / ih);
        const dw = iw * fit;
        const dh = ih * fit;
        if (bossFlash > 0.05) {
          ctx.filter = `brightness(${1 + bossFlash * 1.4})`;
        }
        ctx.drawImage(spriteEntry.img, -dw * 0.5, -dh * 0.5, dw, dh);
        ctx.filter = "none";
      } else {
        // Pre-baked 32-bit JRPG Boss with 50% HP Phase-Shift Palette Transformation
        const isPhaseShift = bossHpSpring.value <= 0.5 || phase >= 2;
        drawStagePixelSprite(
          { ctx, isPixelPass: true },
          isPhaseShift ? "jrpg_boss_phase2" : "jrpg_boss_normal",
          Math.floor(time * 3.5) % 2,
          0,
          0,
          14,
          false
        );
      }
      ctx.restore();

      // Strike & Heal Energy Beams
      for (const b of strikeBeams) {
        const inv = 1 - b.life / b.maxLife;
        ctx.save();
        ctx.strokeStyle = b.color;
        ctx.lineWidth = 9 * inv;
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.moveTo(b.x0, b.y0);
        ctx.lineTo(b.x1, b.y1);
        ctx.stroke();
        ctx.restore();
      }

      // Massive Boss HP Bar + Shared Raid Party HP Bar
      drawDiegeticBar(ctx, glowCtx, {
        x: 780,
        y: 715,
        w: 700,
        h: 34,
        ratio: bossHpSpring.value,
        colorA: "#dc2626",
        colorB: "#fb923c",
        label: `${(modeState.boss_name || "RAID BOSS").toUpperCase()} (PHASE ${phase})`,
        valueText: `${modeState.boss_hp ?? 1200} / ${modeState.boss_max_hp ?? 1200} HP`,
        segments: 12
      });

      drawDiegeticBar(ctx, glowCtx, {
        x: 120,
        y: 715,
        w: 520,
        h: 34,
        ratio: roomHpSpring.value,
        colorA: "#059669",
        colorB: "#34d399",
        label: "SHARED RAID PARTY HP",
        valueText: `${modeState.room_hp ?? 300} / ${modeState.room_max_hp ?? 300} HP`,
        segments: 6
      });
    }
  };
}

/* =========================================================================
   2. MINECART SWITCHBACK
   ========================================================================= */
function createMinecartSwitchbackMode() {
  const boostSpring = new Spring1D(0, 130, 16);
  let jumpAnim = 0;

  return {
    artStyle: "pixel32",
    onEnter() {
      boostSpring.snap(0);
      jumpAnim = 0;
    },
    onEvent(ev, stage) {
      if (ev.type === "minecart_boost_up") {
        stage.audio?.play("minecart_rail");
        stage.vfx.burstSparks(480, 610, 10, { color: "#facc15" });
      } else if (ev.type === "minecart_canyon_jump") {
        jumpAnim = 1.5;
        stage.audio?.play("canyon_jump");
        stage.vfx.heavyImpact(960, 440, "#facc15", 1.1);
        stage.vfx.spawnCallout(960, 320, "CANYON RAMP JUMP! +300 GEMS + RELIC!", { color: "#fef08a", size: 28 });
      } else if (ev.type === "minecart_safe_tunnel") {
        stage.audio?.play("minecart_rail");
        stage.vfx.spawnCallout(850, 560, "SAFE TUNNEL DETOUR (+100 GEMS)", { color: "#93c5fd", size: 24 });
      }
    },
    step({ modeState, dt, vfx }) {
      boostSpring.setTarget((Number(modeState.boost_pct) || 0) / 100);
      boostSpring.step(dt);
      if (jumpAnim > 0) jumpAnim = Math.max(0, jumpAnim - dt);
      if (Math.random() < dt * 28) {
        vfx.burstPixelDebris(465, 616, 1, {
          colors: jumpAnim > 0 ? ["#facc15", "#f97316", "#ef4444"] : ["#facc15", "#fb923c"],
          speed: jumpAnim > 0 ? 310 : 190,
          angle: Math.PI,
          spread: 0.7
        });
      }
    },
    renderLayer0({ ctx, W, H }) {
      drawBayerBackdrop(ctx, W, H, ["#090b1a", "#1e1b4b", "#312e81", "#1c1412"]);
    },
    renderLayer1({ ctx, W, H, time }) {
      drawVolumetricGodRays(ctx, W, H, time, "rgba(251,191,36,0.09)", 4);
      // Parallax Stalactite Depth Layer + Pre-Baked 32-Bit Crystal Clusters
      ctx.fillStyle = "#090a14";
      for (let s = 0; s < 14; s += 1) {
        const sx = ((s * 140 - time * 55) % (W + 140) + (W + 140)) % (W + 140) - 70;
        const sh = 65 + (s % 4) * 34;
        ctx.beginPath();
        ctx.moveTo(sx - 28, 0);
        ctx.lineTo(sx + 28, 0);
        ctx.lineTo(sx, sh);
        ctx.closePath();
        ctx.fill();
      }
      const scroll = (time * 130) % 320;
      const crystalIds = ["crystal_amethyst", "crystal_gold", "crystal_emerald"];
      for (let i = 0; i < 7; i += 1) {
        const cx = i * 320 - scroll;
        ctx.fillStyle = "#1c1412";
        ctx.fillRect(cx, 120, 48, 520);
        drawStagePixelSprite({ ctx, isPixelPass: true }, crystalIds[i % 3], 0, cx + 24, 560, 5.5, false);
      }
    },
    renderLayer2({ ctx, modeState }) {
      const rampActive = (Number(modeState.boost_pct) || 0) >= (Number(modeState.target_pct) || 75);

      // Main Approach Track -> Track Switch Junction -> Upper Canyon Ramp & Lower Safe Tunnel
      ctx.strokeStyle = "#94a3b8";
      ctx.lineWidth = 10;
      ctx.beginPath();
      ctx.moveTo(0, 620);
      ctx.lineTo(740, 620);
      ctx.stroke();

      // Upper Canyon Ramp across Chasm
      ctx.strokeStyle = rampActive ? "#facc15" : "#475569";
      ctx.lineWidth = rampActive ? 12 : 8;
      ctx.beginPath();
      ctx.moveTo(740, 620);
      ctx.quadraticCurveTo(960, 500, 1120, 440);
      ctx.moveTo(1290, 460);
      ctx.lineTo(1600, 500);
      ctx.stroke();

      // Lower Safe Tunnel Track + Animated Track-Switch Lever at Junction (x = 740)
      ctx.strokeStyle = !rampActive ? "#38bdf8" : "#475569";
      ctx.lineWidth = !rampActive ? 11 : 7;
      ctx.beginPath();
      ctx.moveTo(740, 620);
      ctx.lineTo(1600, 650);
      ctx.stroke();

      ctx.save();
      ctx.translate(740, 620);
      ctx.fillStyle = "#334155";
      ctx.fillRect(-18, -8, 36, 18);
      ctx.rotate(rampActive ? -0.45 : 0.45);
      ctx.strokeStyle = "#f8fafc";
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(0, -46);
      ctx.stroke();
      ctx.fillStyle = rampActive ? "#4ade80" : "#ef4444";
      ctx.fillRect(-10, -56, 20, 14);
      ctx.restore();
    },
    renderLayer3({ ctx, glowCtx, stage, modeState, time }) {
      const jumpU = jumpAnim > 0 ? 1 - jumpAnim / 1.5 : 0;
      const cartX = jumpAnim > 0 ? 500 + jumpU * 880 : 490 + Math.sin(time * 9) * 6;
      const cartY =
        jumpAnim > 0
          ? 585 - Math.sin(jumpU * Math.PI) * 260 - jumpU * 85
          : 585 + Math.abs(Math.sin(time * 18)) * 3;

      drawStagePixelSprite(
        { ctx, isPixelPass: true },
        "minecart",
        Math.floor(time * 8) % 2,
        cartX,
        cartY,
        7.5,
        false
      );
      stage.addLightHalo(cartX + 65, cartY - 10, 115, "#fef08a", 0.58);

      drawDiegeticBar(ctx, glowCtx, {
        x: 340,
        y: 725,
        w: 920,
        h: 32,
        ratio: boostSpring.value,
        colorA: "#f59e0b",
        colorB: boostSpring.value >= 0.75 ? "#4ade80" : "#facc15",
        label: `JUMP BOOST (${modeState.boost_pct || 0}% / ${modeState.target_pct || 75}% RAMP)`,
        valueText: `${modeState.gems || 0} GEMS | ${modeState.relics || 0} RELICS`,
        segments: 4
      });
    }
  };
}

/* =========================================================================
   3. LAVA SHAFT ESCAPE
   ========================================================================= */
function createLavaShaftMode() {
  const liftSpring = new Spring1D(60, 85, 14);
  const magmaSpring = new Spring1D(0, 65, 14);

  return {
    artStyle: "pixel32",
    onEnter() {
      liftSpring.snap(60);
      magmaSpring.snap(0);
    },
    onEvent(ev, stage) {
      if (ev.type === "winch_pull") {
        stage.audio?.play("winch_ratchet");
      } else if (ev.type === "winch_overheat") {
        stage.audio?.play("steam_hiss");
        stage.vfx.burstSmoke(800, 300, 12, { color: "rgba(248,113,113,0.45)" });
      } else if (ev.type === "blast_door_slam") {
        stage.audio?.play("blast_door_slam");
        stage.vfx.heavyImpact(800, 560, "#f97316", 1.0);
        stage.vfx.spawnCallout(800, 420, `BLAST DOOR #${ev.deck} SEALED!`, { color: "#4ade80", size: 28 });
      } else if (ev.type === "magma_surge") {
        stage.audio?.play("boss_slam");
        stage.vfx.addTrauma(0.45);
        stage.vfx.spawnCallout(800, 480, "MAGMA SURGING CLOSER!", { color: "#f87171", size: 26 });
      }
    },
    step({ modeState, dt, vfx }) {
      liftSpring.setTarget(Number(modeState.lift_altitude) || 60);
      magmaSpring.setTarget(Number(modeState.magma_altitude) || 0);
      liftSpring.step(dt);
      magmaSpring.step(dt);
      if (Math.random() < dt * 24) {
        vfx.spawnAmbientEmber(420 + Math.random() * 760, 760, { color: "#fb923c", vy: -115 });
      }
    },
    renderLayer0({ ctx, W, H }) {
      drawBayerBackdrop(ctx, W, H, ["#090a14", "#1f1218", "#450a0a", "#9a3412"]);
    },
    renderLayer1({ ctx, H }) {
      // Cross-Section Industrial Concrete Shaft Walls
      ctx.fillStyle = "#111827";
      ctx.fillRect(0, 0, 360, H);
      ctx.fillRect(1240, 0, 360, H);
      ctx.fillStyle = "#334155";
      ctx.fillRect(348, 0, 14, H);
      ctx.fillRect(1238, 0, 14, H);
    },
    renderLayer2({ ctx, stage, modeState, time }) {
      const gap = Math.max(0, liftSpring.value - magmaSpring.value);
      const danger = gap < 55;

      // Flashing Red Proximity Warning Beacons along Shaft Walls
      const beaconAlpha = danger ? 0.45 + 0.55 * Math.abs(Math.sin(time * 9)) : 0.22;
      for (const by of [240, 460, 660]) {
        for (const bx of [330, 1270]) {
          ctx.fillStyle = `rgba(239, 68, 68, ${beaconAlpha})`;
          ctx.beginPath();
          ctx.arc(bx, by, 13, 0, Math.PI * 2);
          ctx.fill();
          if (danger) stage.addLightHalo(bx, by, 68, "#ef4444", beaconAlpha * 0.7);
        }
      }

      // Sealed Steel Blast Doors beneath the Lift
      if ((Number(modeState.doors_sealed) || 0) > 0) {
        ctx.fillStyle = "#475569";
        ctx.strokeStyle = "#94a3b8";
        ctx.lineWidth = 4;
        ctx.fillRect(362, 575, 436, 32);
        ctx.fillRect(802, 575, 436, 32);
        ctx.strokeRect(362, 575, 436, 32);
        ctx.strokeRect(802, 575, 436, 32);
      }
    },
    renderLayer3({ ctx, glowCtx, stage, modeState, players, time, H }) {
      const gap = Math.max(0, Math.min(140, liftSpring.value - magmaSpring.value));
      const liftY = 470;
      const magmaTopY = Math.min(820, Math.max(490, 770 - (140 - gap) * 1.9));

      // Winch Steel Cables
      ctx.strokeStyle = (Number(modeState.overheat_seconds) || 0) > 0 ? "#f97316" : "#cbd5e1";
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.moveTo(540, 0);
      ctx.lineTo(540, liftY);
      ctx.moveTo(1060, 0);
      ctx.lineTo(1060, liftY);
      ctx.stroke();

      // Rescue Lift Platform + Student Riders
      ctx.fillStyle = "#1e293b";
      ctx.strokeStyle = "#facc15";
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.roundRect(450, liftY, 700, 32, 8);
      ctx.fill();
      ctx.stroke();

      const riders = players.length ? players.slice(0, 9) : [{ display_name: "Crew 1" }, { display_name: "Crew 2" }];
      const crewSprites = ["knight_tank", "knight_striker", "knight_medic", "pixel_miner"];
      riders.forEach((p, idx) => {
        const rx = riders.length === 1 ? 800 : 510 + (idx / Math.max(1, riders.length - 1 || 1)) * 580;
        drawStagePixelSprite(
          { ctx, isPixelPass: true },
          crewSprites[idx % crewSprites.length],
          Math.floor(time * 4 + idx) % 2,
          rx,
          liftY - 26,
          4.8,
          idx % 2 === 1
        );
      });

      // Bubbling Rising Molten Magma with Heat Shimmer
      const mg = ctx.createLinearGradient(0, magmaTopY, 0, H);
      mg.addColorStop(0, "#fef08a");
      mg.addColorStop(0.18, "#f97316");
      mg.addColorStop(1, "#991b1b");
      ctx.fillStyle = mg;
      ctx.beginPath();
      ctx.moveTo(360, H);
      for (let x = 360; x <= 1240; x += 28) {
        const wy = magmaTopY + Math.sin(x * 0.025 + time * 5.2) * 10;
        ctx.lineTo(x, wy);
      }
      ctx.lineTo(1240, H);
      ctx.closePath();
      ctx.fill();
      stage.addLightHalo(800, magmaTopY + 40, 340, "#f97316", 0.72);

      drawDiegeticBar(ctx, glowCtx, {
        x: 430,
        y: 815,
        w: 740,
        h: 30,
        ratio: (Number(modeState.deck) || 0) / Math.max(1, Number(modeState.target_decks) || 8),
        colorA: "#f97316",
        colorB: "#4ade80",
        label: `SHAFT DECK ${modeState.deck || 0} / ${modeState.target_decks || 8}`,
        valueText: `CLEARANCE: ${Math.round(liftSpring.value - magmaSpring.value)}M`
      });
    }
  };
}

/* =========================================================================
   4. UFO TRACTOR SNAP
   ========================================================================= */
function createUfoTractorSnapMode() {
  const crateSpring = new Spring1D(45, 110, 15);
  let laserBolts = [];

  return {
    artStyle: "neon_volumetric",
    onEnter() {
      crateSpring.snap(45);
      laserBolts = [];
    },
    onEvent(ev, stage) {
      if (ev.type === "turret_zap") {
        stage.audio?.play("laser_zap");
        const tx = 260 + Math.random() * 1080;
        laserBolts.push({ x0: tx, y0: 660, x1: 800, y1: 420, life: 0, maxLife: 0.24 });
        stage.vfx.burstSparks(800, 420, 14, { color: "#4ade80" });
      } else if (ev.type === "tractor_beam_snapped") {
        stage.audio?.play("tractor_snap");
        stage.vfx.heavyImpact(800, 430, "#4ade80", 1.15);
        stage.vfx.spawnCallout(800, 340, "TRACTOR BEAM SNAPPED! CRATE SAVED!", { color: "#86efac", size: 28 });
      } else if (ev.type === "crate_abducted") {
        stage.audio?.play("penalty");
        stage.vfx.spawnCallout(800, 290, "CRATE ABDUCTED BY MOTHERSHIP!", { color: "#fca5a5", size: 26 });
      }
    },
    step({ modeState, dt }) {
      crateSpring.setTarget(Number(modeState.crate_height ?? 45));
      crateSpring.step(dt);
      laserBolts = laserBolts.filter((b) => {
        b.life += dt;
        return b.life < b.maxLife;
      });
    },
    renderLayer0({ ctx, W, H, time }) {
      const g = ctx.createLinearGradient(0, 0, 0, H);
      g.addColorStop(0, "#040814");
      g.addColorStop(0.6, "#0b1930");
      g.addColorStop(1, "#07111e");
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, W, H);

      ctx.fillStyle = "#e2e8f0";
      for (let s = 0; s < 48; s += 1) {
        const sx = (s * 197) % W;
        const sy = (s * 113) % 520;
        ctx.globalAlpha = 0.35 + 0.45 * Math.sin(time * 2 + s);
        ctx.fillRect(sx, sy, 2.2, 2.2);
      }
      ctx.globalAlpha = 1;
    },
    renderLayer1({ ctx, W, time }) {
      // Distant Base Hangars & Searchlights
      ctx.fillStyle = "#0a1324";
      ctx.fillRect(80, 560, 260, 140);
      ctx.fillRect(1260, 550, 260, 150);
      drawVolumetricGodRays(ctx, W, 700, time, "rgba(74,222,128,0.06)", 3);
    },
    renderLayer2({ ctx }) {
      ctx.fillStyle = "#0f172a";
      ctx.fillRect(0, 680, 1600, 220);

      // Rescue Flatbed Truck parked under the Tractor Beam
      ctx.fillStyle = "#f59e0b";
      ctx.beginPath();
      ctx.roundRect(685, 635, 195, 42, 8);
      ctx.roundRect(840, 602, 62, 75, 8);
      ctx.fill();
      for (const wx of [725, 855]) {
        ctx.fillStyle = "#334155";
        ctx.beginPath();
        ctx.arc(wx, 680, 18, 0, Math.PI * 2);
        ctx.fill();
      }
    },
    renderLayer3({ ctx, glowCtx, stage, modeState, time }) {
      const ufoX = 800 + Math.sin(time * 1.6) * 26;
      const ufoY = 235 + Math.cos(time * 2.3) * 8;
      const integrity = Math.max(0, Math.min(100, Number(modeState.beam_integrity ?? 100)));

      // Volumetric Green Alien Tractor Beam Cone
      if (integrity > 0) {
        const bg = ctx.createLinearGradient(ufoX, ufoY + 20, ufoX, 650);
        bg.addColorStop(0, `rgba(74, 222, 128, ${0.42 * (integrity / 100) + 0.12})`);
        bg.addColorStop(1, "rgba(74, 222, 128, 0.04)");
        ctx.fillStyle = bg;
        ctx.beginPath();
        ctx.moveTo(ufoX - 52, ufoY + 22);
        ctx.lineTo(ufoX + 52, ufoY + 22);
        ctx.lineTo(ufoX + 190, 665);
        ctx.lineTo(ufoX - 190, 665);
        ctx.closePath();
        ctx.fill();
        stage.addLightHalo(ufoX, 430, 220, "#4ade80", 0.38 * (integrity / 100));
      }

      // Hovering Metallic Saucer Mothership
      ctx.save();
      ctx.translate(ufoX, ufoY);
      ctx.fillStyle = "#38bdf8";
      ctx.beginPath();
      ctx.arc(0, -16, 68, Math.PI, 0);
      ctx.fill();
      ctx.fillStyle = "#475569";
      ctx.strokeStyle = "#94a3b8";
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.ellipse(0, 0, 175, 38, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      for (let l = -3; l <= 3; l += 1) {
        ctx.fillStyle = (Math.floor(time * 6) + l) % 2 === 0 ? "#4ade80" : "#facc15";
        ctx.beginPath();
        ctx.arc(l * 44, 4, 8, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();

      // Levitating Prize Crate
      const crateY = 605 - (Math.max(0, Math.min(100, crateSpring.value)) / 100) * 340;
      ctx.save();
      ctx.translate(ufoX, crateY);
      ctx.rotate(Math.sin(time * 3.5) * (integrity > 0 ? 0.14 : 0));
      ctx.fillStyle = "#d97706";
      ctx.strokeStyle = "#fef08a";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.roundRect(-36, -32, 72, 64, 8);
      ctx.fill();
      ctx.stroke();
      drawProceduralCrest(ctx, 0, 0, 34, "crown", "#fef08a", "#ffffff");
      ctx.restore();

      // Ground Defense Turrets & Laser Bolts
      for (const tx of [240, 460, 1140, 1360]) {
        ctx.fillStyle = "#334155";
        ctx.beginPath();
        ctx.arc(tx, 680, 28, Math.PI, 0);
        ctx.fill();
        ctx.strokeStyle = "#38bdf8";
        ctx.lineWidth = 6;
        ctx.beginPath();
        ctx.moveTo(tx, 665);
        ctx.lineTo(tx + (ufoX - tx) * 0.08, 632);
        ctx.stroke();
      }

      for (const b of laserBolts) {
        ctx.strokeStyle = "#38bdf8";
        ctx.lineWidth = 6;
        ctx.beginPath();
        ctx.moveTo(b.x0, b.y0);
        ctx.lineTo(b.x1, b.y1);
        ctx.stroke();
      }

      drawDiegeticBar(ctx, glowCtx, {
        x: 420,
        y: 735,
        w: 760,
        h: 30,
        ratio: integrity / 100,
        colorA: "#22c55e",
        colorB: "#86efac",
        label: `TRACTOR BEAM INTEGRITY (${integrity}%)`,
        valueText: `SAVED: ${modeState.crates_saved || 0} | LOST: ${modeState.crates_abducted || 0}`
      });
    }
  };
}

/* =========================================================================
   5. ORBITAL METEOR DEFENSE
   ========================================================================= */
function createOrbitalMeteorMode() {
  let volleyTimer = 0;

  return {
    artStyle: "neon_volumetric",
    onEnter() {
      volleyTimer = 0;
    },
    onEvent(ev, stage) {
      if (ev.type === "railgun_lock") {
        stage.audio?.play("lock_in");
      } else if (ev.type === "radar_static") {
        stage.audio?.play("penalty");
      } else if (ev.type === "orbital_laser_volley") {
        volleyTimer = 0.85;
        stage.audio?.play("railgun_volley");
        stage.vfx.heavyImpact(800, 340, "#38bdf8", 1.1);
        stage.vfx.spawnCallout(800, 260, `${ev.destroyed} ASTEROIDS VAPORIZED!`, { color: "#7dd3fc", size: 28 });
      }
    },
    step({ dt }) {
      if (volleyTimer > 0) volleyTimer = Math.max(0, volleyTimer - dt);
    },
    renderLayer0({ ctx, W, H }) {
      const g = ctx.createRadialGradient(800, 620, 40, 800, 500, 920);
      g.addColorStop(0, "#0b2239");
      g.addColorStop(0.55, "#050d1d");
      g.addColorStop(1, "#02050c");
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, W, H);
    },
    renderLayer1({ ctx, time }) {
      // Deep-Space Emerald Radar Rings & Rotating Sweep
      ctx.save();
      ctx.translate(800, 640);
      ctx.strokeStyle = "rgba(16, 185, 129, 0.24)";
      ctx.lineWidth = 2;
      for (const r of [180, 320, 460]) {
        ctx.beginPath();
        ctx.arc(0, 0, r, Math.PI, 0);
        ctx.stroke();
      }
      const sweepAng = -Math.PI + ((time * 1.1) % Math.PI);
      ctx.strokeStyle = "rgba(52, 211, 153, 0.72)";
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(Math.cos(sweepAng) * 480, Math.sin(sweepAng) * 480);
      ctx.stroke();
      ctx.restore();
    },
    renderLayer2({ ctx, stage }) {
      // Central Orbital Space Station Core
      ctx.fillStyle = "#1e293b";
      ctx.strokeStyle = "#38bdf8";
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(800, 650, 74, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#0ea5e9";
      ctx.fillRect(620, 638, 100, 24);
      ctx.fillRect(880, 638, 100, 24);
      stage.addLightHalo(800, 650, 140, "#38bdf8", 0.55);
    },
    renderLayer3({ ctx, glowCtx, stage, modeState, time }) {
      const waveSize = Math.max(3, Number(modeState.wave_size) || 5);
      const locked = (modeState.locked_turrets || []).length;

      for (let m = 0; m < waveSize; m += 1) {
        const ang = -Math.PI * 0.86 + (m / Math.max(1, waveSize - 1)) * (Math.PI * 0.72);
        const dist = 340 + Math.sin(time * 1.4 + m) * 22;
        const mx = 800 + Math.cos(ang) * dist;
        const my = 650 + Math.sin(ang) * dist;
        const isLocked = m < locked;

        if (volleyTimer > 0 && isLocked) {
          // Railgun Laser Volley Beam
          ctx.strokeStyle = "#38bdf8";
          ctx.lineWidth = 7 * (volleyTimer / 0.85);
          ctx.beginPath();
          ctx.moveTo(800, 610);
          ctx.lineTo(mx, my);
          ctx.stroke();
          continue;
        }

        // Tumbling Faceted Asteroid
        ctx.save();
        ctx.translate(mx, my);
        ctx.rotate(time * 0.8 + m);
        ctx.fillStyle = "#64748b";
        ctx.strokeStyle = "#cbd5e1";
        ctx.lineWidth = 2;
        ctx.beginPath();
        for (let s = 0; s < 7; s += 1) {
          const sa = (s / 7) * Math.PI * 2;
          const sr = 28 + (s % 2) * 8;
          if (s === 0) ctx.moveTo(Math.cos(sa) * sr, Math.sin(sa) * sr);
          else ctx.lineTo(Math.cos(sa) * sr, Math.sin(sa) * sr);
        }
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.restore();

        // Glowing Hexagonal Targeting Reticle
        if (isLocked) {
          ctx.save();
          ctx.translate(mx, my);
          ctx.rotate(-time * 2.2);
          ctx.strokeStyle = "#10b981";
          ctx.lineWidth = 3.5;
          ctx.beginPath();
          for (let h = 0; h < 6; h += 1) {
            const ha = (h / 6) * Math.PI * 2;
            const hx = Math.cos(ha) * 46;
            const hy = Math.sin(ha) * 46;
            if (h === 0) ctx.moveTo(hx, hy);
            else ctx.lineTo(hx, hy);
          }
          ctx.closePath();
          ctx.stroke();
          ctx.restore();
          stage.addLightHalo(mx, my, 68, "#10b981", 0.55);
        }
      }

      drawDiegeticBar(ctx, glowCtx, {
        x: 420,
        y: 760,
        w: 760,
        h: 30,
        ratio: (Number(modeState.station_hp) ?? 100) / Math.max(1, Number(modeState.station_max_hp) || 100),
        colorA: "#0284c7",
        colorB: "#38bdf8",
        label: `STATION HULL (${modeState.station_hp ?? 100}%)`,
        valueText: `RAILGUNS LOCKED: ${locked}/${waveSize} | SHATTERED: ${modeState.meteors_destroyed || 0}`
      });
    }
  };
}

/* =========================================================================
   6. RAMEN RUSH
   ========================================================================= */
function createRamenRushMode() {
  let flyingToppings = [];
  const TOPPING_SPRITES = ["topping_chashu", "topping_egg", "topping_scallion", "topping_naruto"];

  return {
    artStyle: "pixel32",
    onEnter() {
      flyingToppings = [];
    },
    onEvent(ev, stage) {
      if (ev.type === "ramen_ingredient") {
        stage.audio?.play("broth_sizzle");
        const fromLeft = Math.random() > 0.5;
        flyingToppings.push({
          sprite: TOPPING_SPRITES[Math.floor(Math.random() * TOPPING_SPRITES.length)],
          x0: fromLeft ? 280 : 1320,
          y0: 470,
          x1: 800 + (Math.random() - 0.5) * 90,
          y1: 535,
          t: 0,
          dur: 0.48
        });
        stage.vfx.burstSmoke(800, 535, 6, { color: "rgba(255,255,255,0.45)", vy: -90 });
      } else if (ev.type === "ramen_bowl_served") {
        stage.audio?.play("register_ding");
        stage.vfx.burstPixelDebris(800, 520, 22, { colors: ["#facc15", "#fef08a", "#fb923c"] });
        stage.vfx.spawnCallout(800, 410, `ORDER #${ev.tickets_cleared} SERVED!`, { color: "#fef08a", size: 28 });
      } else if (ev.type === "ramen_golden_tip") {
        stage.audio?.play("register_ding");
        stage.vfx.heavyImpact(1280, 510, "#facc15", 0.9);
        stage.vfx.spawnCallout(1280, 400, "GOLDEN TIP! +5s CLOCK!", { color: "#fef08a", size: 28 });
      } else if (ev.type === "ramen_burned") {
        stage.audio?.play("penalty");
        stage.vfx.burstSmoke(800, 530, 16, { color: "rgba(15,23,42,0.82)", size: 24 });
      }
    },
    step({ dt, vfx }) {
      flyingToppings = flyingToppings.filter((ft) => {
        ft.t += dt;
        return ft.t < ft.dur;
      });
      if (Math.random() < dt * 12) {
        vfx.burstSmoke(760 + Math.random() * 80, 525, 1, {
          color: "rgba(255,255,255,0.34)",
          size: 13,
          vy: -65
        });
      }
    },
    renderLayer0({ ctx, W, H }) {
      drawBayerBackdrop(ctx, W, H, ["#180d0a", "#3b170e", "#612412", "#1c100d"]);
    },
    renderLayer1({ ctx, stage, time }) {
      // Glowing Warm Izakaya Paper Lanterns & Order Ticket Rail
      for (let i = 0; i < 5; i += 1) {
        const lx = 260 + i * 270;
        const ly = 190 + Math.sin(time * 2 + i) * 5;
        ctx.fillStyle = "#ef4444";
        ctx.strokeStyle = "#fef08a";
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.roundRect(lx - 28, ly - 38, 56, 76, 22);
        ctx.fill();
        ctx.stroke();
        stage.addLightHalo(lx, ly, 95, "#fb923c", 0.45);
      }
    },
    renderLayer2({ ctx, modeState }) {
      // Wooden Noodle Counter & Hanging Order Tickets
      ctx.fillStyle = "#78350f";
      ctx.fillRect(100, 595, 1400, 44);
      ctx.fillStyle = "#451a03";
      ctx.fillRect(100, 639, 1400, 261);

      const totalTix = Math.max(8, Number(modeState.target_tickets) || 8);
      const cleared = Number(modeState.tickets_cleared) || 0;
      for (let t = 0; t < totalTix; t += 1) {
        const tx = 250 + t * 118;
        const done = t < cleared;
        ctx.fillStyle = done ? "#22c55e" : "#fef3c7";
        ctx.beginPath();
        ctx.roundRect(tx, 275, 76, 94, 6);
        ctx.fill();
        ctx.fillStyle = "#1e293b";
        ctx.font = '900 14px "Orbitron", sans-serif';
        ctx.textAlign = "center";
        ctx.fillText(done ? "DONE" : `#${t + 1}`, tx + 38, 326);
      }
    },
    renderLayer3({ ctx, glowCtx, modeState, time }) {
      const prog = Number(modeState.bowl_progress) || 0;
      const targ = Math.max(1, Number(modeState.bowl_target) || 8);

      // Center Pre-Baked 32-Bit Porcelain Ramen Bowl + Toppings + Rising Pixel Steam Curls
      drawStagePixelSprite({ ctx, isPixelPass: true }, "ramen_bowl", 0, 800, 565, 13.5, false);
      if (prog >= 1) drawStagePixelSprite({ ctx, isPixelPass: true }, "topping_chashu", 0, 748, 526, 6.2, false);
      if (prog >= 3) drawStagePixelSprite({ ctx, isPixelPass: true }, "topping_egg", 0, 845, 524, 6.2, false);
      if (prog >= 5) drawStagePixelSprite({ ctx, isPixelPass: true }, "topping_naruto", 0, 795, 530, 6.0, false);
      if (prog >= 7) drawStagePixelSprite({ ctx, isPixelPass: true }, "topping_scallion", 0, 822, 514, 5.8, false);

      ctx.fillStyle = "rgba(255,255,255,0.68)";
      for (let s = 0; s < 4; s += 1) {
        const sy = 490 - ((time * 55 + s * 34) % 110);
        const sx = 745 + s * 36 + Math.sin(time * 4 + s) * 12;
        ctx.fillRect(Math.round(sx), Math.round(sy), 8, 16);
      }

      // Arcing Flying Pixel Toppings
      for (const ft of flyingToppings) {
        const u = Math.min(1, ft.t / ft.dur);
        const fx = ft.x0 + (ft.x1 - ft.x0) * u;
        const fy = ft.y0 + (ft.y1 - ft.y0) * u - Math.sin(u * Math.PI) * 165;
        drawStagePixelSprite({ ctx, isPixelPass: true }, ft.sprite, 0, fx, fy, 6.5, false);
      }

      // Golden Cash Register on Right Counter
      ctx.fillStyle = "#d97706";
      ctx.strokeStyle = "#fef08a";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.roundRect(1210, 505, 140, 90, 10);
      ctx.fill();
      ctx.stroke();
      ctx.font = '900 20px "Orbitron", sans-serif';
      ctx.fillStyle = "#fef08a";
      ctx.textAlign = "center";
      ctx.fillText(`${modeState.kitchen_clock_sec ?? 180}s`, 1280, 556);

      drawDiegeticBar(ctx, glowCtx, {
        x: 410,
        y: 725,
        w: 780,
        h: 32,
        ratio: prog / targ,
        colorA: "#f97316",
        colorB: "#facc15",
        label: `CURRENT BOWL (${prog}/${targ} INGREDIENTS)`,
        valueText: `TICKETS: ${modeState.tickets_cleared || 0}/${modeState.target_tickets || 8} | TIPS: ${modeState.golden_tips || 0}`
      });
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
