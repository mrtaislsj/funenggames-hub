// Arena 1: OSRS Dragon & Titan Raid (mp_boss_raid) — `pixel32` 32-Bit Arcade Pixel-Art Pass
// 5-Layer Volcanic Dragon Lair & Obsidian Fortress: towering animated pixel-art Dragon & Stone Titan
// dual-bosses with breathing fire/earth telegraphs, live teammate pixel-knight avatars lining the
// foreground bridge, critical rune-blade slashes, and treasure chest loot showers on clear.
// Strictly ZERO Unicode emojis and ZERO SVG elements anywhere in this file.

import {
  createSpring,
  drawBayerBackdrop,
  drawBevelBar,
  drawPixelSprite,
  drawVolumetricLightShafts
} from "../mp-canvas.js";
import { mpSprites } from "../mp-sprites.js";

const WEAPONS = [
  { id: "ags", label: "Armadyl GS" },
  { id: "whip", label: "Abyssal Whip" },
  { id: "dds", label: "Dragon Dagger" },
  { id: "rune_scim", label: "Rune Scim" },
  { id: "dfs_shield", label: "Dragonfire Shield" }
];

const KNIGHT_SPRITES = ["knight_rune", "knight_striker", "knight_tank", "knight_medic"];

export function createBossRaidArena({ controlsEl, audio, loop, initialState }) {
  mpSprites.preloadArena("mp_boss_raid");

  const bossScaleSpring = createSpring(1, 260, 14);
  const heroLungeSpring = createSpring(0, 280, 18);

  let state = initialState;
  let selectedWeapon = "ags";
  let actionActive = false;
  let actionStartMs = 0;
  let actionDurationMs = 2500;
  let actionResolved = false;
  let onActionComplete = null;
  let bossFlashUntil = 0;
  let slashAnimUntil = 0;
  let lootChestUntil = 0;
  let emberTimer = 0;
  let sweepPos = 0.5;
  let autoEndTimer = null;

  function renderControls() {
    controlsEl.innerHTML = "";
    if (!actionActive) return;

    const bar = document.createElement("div");
    bar.style.display = "flex";
    bar.style.flexWrap = "wrap";
    bar.style.justifyContent = "center";
    bar.style.gap = "8px";
    bar.style.width = "100%";

    WEAPONS.forEach((w) => {
      const wb = document.createElement("button");
      wb.type = "button";
      wb.className = `mp-btn ${selectedWeapon === w.id ? "mp-btn-primary" : ""}`;
      wb.style.minHeight = "38px";
      wb.style.padding = "5px 10px";
      wb.textContent = w.label;
      wb.addEventListener("click", () => {
        selectedWeapon = w.id;
        audio?.play?.("lock_in");
        renderControls();
      });
      bar.appendChild(wb);
    });

    const strikeBtn = document.createElement("button");
    strikeBtn.type = "button";
    strikeBtn.className = "mp-action-btn crimson";
    strikeBtn.textContent = "STRIKE BOSS NOW!";
    strikeBtn.addEventListener("click", triggerStrike);

    controlsEl.append(bar, strikeBtn);
  }

  function triggerStrike() {
    if (!actionActive || actionResolved) return;
    actionResolved = true;
    if (autoEndTimer) clearTimeout(autoEndTimer);

    const dist = Math.abs(sweepPos - 0.5) * 2;
    const quality = Math.max(0.15, Math.min(1, 1 - dist));
    const isCrit = quality >= 0.82;

    heroLungeSpring.impulse(380);
    bossScaleSpring.impulse(-3.2);
    bossFlashUntil = performance.now() + 160;
    slashAnimUntil = performance.now() + 290;

    loop.triggerHitStop(45);
    loop.triggerShake(1, 0.55, isCrit ? 13 : 7, 220);
    if (isCrit) {
      loop.triggerChromatic?.(0.95);
      loop.zoomPunch?.(0.048);
    }
    audio?.playSwordImpact?.(isCrit);

    const { width, height } = loop.getSize();
    const bx = width * 0.67;
    const by = height * 0.43;
    loop.vfx?.burstPixelDebris(bx, by, isCrit ? 28 : 16, {
      colors: isCrit ? ["#fde047", "#f97316", "#67e8f9", "#ffffff"] : ["#fb923c", "#ef4444", "#fde047"],
      speed: isCrit ? 340 : 230
    });
    loop.vfx?.spawnShockwave(bx, by, {
      color: isCrit ? "#fde047" : "#ef4444",
      endSize: isCrit ? 155 : 105,
      maxLife: 0.42
    });
    const estDmg = Math.round((135 + quality * 165) * (isCrit ? 1.35 : 1));
    loop.vfx?.spawnHitsplat(bx, by - 36, isCrit ? `${estDmg}!` : `${estDmg}`, isCrit ? "#eab308" : "#dc2626");

    setTimeout(() => {
      actionActive = false;
      controlsEl.innerHTML = "";
      onActionComplete?.({
        timing_quality: Number(quality.toFixed(3)),
        weapon_id: selectedWeapon
      });
    }, 360);
  }

  return {
    updateState(nextState) {
      const prevSlain = Number(state?.arena?.bosses_slain) || 0;
      const nextSlain = Number(nextState?.arena?.bosses_slain) || 0;
      if (nextSlain > prevSlain) {
        lootChestUntil = performance.now() + 2600;
        audio?.playDragonRoar?.();
        audio?.playCoinCascade?.(5);
        const { width, height } = loop.getSize();
        loop.vfx?.burstPixelDebris(width * 0.52, height * 0.6, 36, {
          colors: ["#facc15", "#fef08a", "#38bdf8", "#a855f7"],
          speed: 340
        });
        loop.vfx?.spawnCallout(width * 0.52, height * 0.36, "BOSS SLAIN! TREASURE LOOT SHOWER!", {
          color: "#fef08a",
          size: 20
        });
      }
      state = nextState;
    },

    startActionWindow(_info, doneCb) {
      onActionComplete = doneCb;
      actionActive = true;
      actionResolved = false;
      actionStartMs = performance.now();
      actionDurationMs = 2500;
      renderControls();

      if (autoEndTimer) clearTimeout(autoEndTimer);
      autoEndTimer = setTimeout(() => {
        if (!actionResolved) triggerStrike();
      }, actionDurationMs);
    },

    handlePointerDown() {
      if (actionActive && !actionResolved) triggerStrike();
    },

    update(dt, _t, w, h) {
      bossScaleSpring.setTarget(1);
      bossScaleSpring.update(dt);
      heroLungeSpring.setTarget(0);
      heroLungeSpring.update(dt);

      if (actionActive && !actionResolved) {
        const elapsed = (performance.now() - actionStartMs) / 1000;
        sweepPos = 0.5 + 0.48 * Math.sin(elapsed * 5.2);
      }

      emberTimer -= dt;
      if (emberTimer <= 0) {
        emberTimer = 0.09;
        loop.vfx?.spawnAmbientEmber(Math.random() * w, h * 0.88, {
          color: Math.random() > 0.4 ? "#fb923c" : "#facc15",
          vy: -55,
          size: 2.6
        });
      }
    },

    render(ctx, w, h, t) {
      const f2 = Math.floor(t * 3.6) % 2;

      // LAYER 0: 32-Bit Ordered Bayer Dither Volcanic Sky
      drawBayerBackdrop(ctx, w, h, ["#140618", "#2e0b22", "#5c1116", "#7c2d12"]);

      // LAYER 1: Far Parallax Volcanic Caldera Peaks & Volumetric Ember Shafts
      const drift = Math.sin(t * 0.2) * 8;
      ctx.fillStyle = "#190a1d";
      ctx.beginPath();
      ctx.moveTo(0, h * 0.72);
      ctx.lineTo(w * 0.18 + drift, h * 0.3);
      ctx.lineTo(w * 0.36 + drift, h * 0.58);
      ctx.lineTo(w * 0.58 + drift, h * 0.24);
      ctx.lineTo(w * 0.82 + drift, h * 0.54);
      ctx.lineTo(w, h * 0.32);
      ctx.lineTo(w, h);
      ctx.lineTo(0, h);
      ctx.closePath();
      ctx.fill();

      drawVolumetricLightShafts(ctx, w, h, t, { count: 3, color: "rgba(249, 115, 22, 0.11)" });

      // LAYER 2: Churning Molten Lava River & Obsidian Fortress Battlement Bridge
      ctx.fillStyle = "#ea580c";
      ctx.fillRect(0, Math.round(h * 0.68), w, Math.round(h * 0.32));
      ctx.fillStyle = "#facc15";
      for (let lx = 0; lx < w; lx += 28) {
        const ly = Math.round(h * 0.7 + Math.sin(t * 4.5 + lx * 0.05) * 4);
        ctx.fillRect(lx, ly, 16, 4);
      }

      ctx.fillStyle = "#1e293b";
      ctx.fillRect(0, Math.round(h * 0.64), w, Math.round(h * 0.14));
      ctx.fillStyle = "#090a14";
      ctx.fillRect(0, Math.round(h * 0.64), w, 2);
      ctx.fillStyle = "#334155";
      for (let x = 0; x < w; x += 42) {
        ctx.fillRect(x + 4, Math.round(h * 0.61), 26, 12);
      }
      loop.addLightHalo?.(w * 0.68, h * 0.65, 160, "#f97316", 0.45);

      // LAYER 3: Dual-Bosses (Volcanic Dragon & Stone Titan), Teammate Pixel-Knights & Loot Chests
      const arena = state?.arena || {};
      const bossHp = Number(arena.boss_hp) || 0;
      const bossMax = Math.max(1, Number(arena.boss_max_hp) || 1200);
      const hpRatio = bossHp / bossMax;

      const bossHover = Math.sin(t * 2.8) * 6;
      const bx = w * 0.64;
      const by = h * 0.4 + bossHover;
      const titanX = w * 0.84;
      const titanY = h * 0.51 + Math.cos(t * 2.2) * 3;
      const isFlashing = performance.now() < bossFlashUntil;

      // Stone Titan Co-Boss + Earth Telegraph Ring
      drawPixelSprite(ctx, "stone_titan", (f2 + 1) % 2, titanX, titanY, Math.max(3.6, w * 0.0068), false);
      if (Math.sin(t * 2.1) > 0.65) {
        ctx.strokeStyle = "#38bdf8";
        ctx.lineWidth = 2;
        ctx.strokeRect(Math.round(titanX - 34), Math.round(h * 0.61), 68, 8);
        loop.addLightHalo?.(titanX, titanY, 70, "#38bdf8", 0.48);
      }

      // Volcanic Dragon Primary Boss (Pixel Dragon Wyrm + OSRS Sprite Overlay when selected)
      const bossId = String(arena.boss_id || "elvarg");
      if (bossId && bossId !== "elvarg" && bossId !== "kbd") {
        mpSprites.drawSprite(ctx, bossId, bx, by, Math.min(180, w * 0.23), Math.min(165, h * 0.29), {
          squashX: Math.max(0.75, bossScaleSpring.value),
          squashY: 2 - Math.max(0.75, bossScaleSpring.value),
          flashWhite: isFlashing,
          fallbackKey: "kbd_idle_0"
        });
      } else {
        drawPixelSprite(ctx, "dragon_wyrm", f2, bx, by, Math.max(4.6, w * 0.0085), true);
      }

      // Dragon Fire Breath Telegraph Cone
      if (Math.sin(t * 2.7) > 0.58) {
        ctx.fillStyle = "rgba(251, 146, 60, 0.42)";
        ctx.beginPath();
        ctx.moveTo(bx - 48, by + 4);
        ctx.lineTo(w * 0.34, h * 0.62);
        ctx.lineTo(w * 0.46, h * 0.64);
        ctx.closePath();
        ctx.fill();
        loop.addLightHalo?.(bx - 64, by + 16, 95, "#f97316", 0.62);
      }

      // Treasure Chest Loot Shower on Clear
      const chestOpen = performance.now() < lootChestUntil ? 1 : 0;
      drawPixelSprite(ctx, "treasure_chest", chestOpen, w * 0.49, h * 0.59, 3.2, false);
      if (chestOpen) {
        loop.addLightHalo?.(w * 0.49, h * 0.58, 85, "#facc15", 0.78);
      }

      // Hero Knight + Equipped Weapon Lunge
      const players = state?.players || [];
      const heroX = w * 0.26 + heroLungeSpring.value * 0.35;
      const heroY = h * 0.56 + Math.sin(t * 4) * 2;
      drawPixelSprite(ctx, "knight_rune", actionActive ? 1 : f2, heroX, heroY, 4.4, false);
      mpSprites.drawSprite(ctx, selectedWeapon, heroX + 28, heroY - 6, 36, 36, {
        rotation: heroLungeSpring.value * 0.015,
        fallbackKey: "sword"
      });

      // Critical Rune-Blade Slash Arc
      if (performance.now() < slashAnimUntil) {
        ctx.save();
        ctx.strokeStyle = "#fde047";
        ctx.lineWidth = 6;
        ctx.beginPath();
        ctx.arc(bx - 12, by, 62, -Math.PI * 0.65, Math.PI * 0.4);
        ctx.stroke();
        ctx.strokeStyle = "#67e8f9";
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(bx - 6, by, 50, -Math.PI * 0.55, Math.PI * 0.3);
        ctx.stroke();
        ctx.restore();
        loop.addLightHalo?.(bx, by, 110, "#fde047", 0.8);
      }

      // Foreground Bridge Teammate Pixel-Knight Avatars
      const partyCount = Math.min(9, Math.max(2, players.length));
      for (let i = 0; i < partyCount; i += 1) {
        const px = w * 0.08 + i * 38;
        const py = h * 0.72 + (i % 2) * 5;
        const sp = KNIGHT_SPRITES[i % KNIGHT_SPRITES.length];
        drawPixelSprite(ctx, sp, (f2 + i) % 2, px, py, 2.7, false);
      }
      if (players.length > 9) {
        ctx.fillStyle = "#fef08a";
        ctx.font = "800 11px Orbitron, sans-serif";
        ctx.fillText(`+${players.length - 9} KNIGHTS`, w * 0.08 + 9 * 38, h * 0.74);
      }

      // Diegetic Boss Raid HP Bar
      drawBevelBar(
        ctx,
        w * 0.16,
        14,
        w * 0.68,
        24,
        hpRatio,
        hpRatio <= 0.5 ? "#c084fc" : "#f87171",
        hpRatio <= 0.5 ? "#6b21a8" : "#991b1b",
        `${arena.boss_name || "Dragon & Stone Titan"} — ${bossHp}/${bossMax} HP (WAVE ${arena.wave || 1})`
      );

      // Phase 2 Timing-Arc Strike Meter
      if (actionActive && !actionResolved) {
        const barW = Math.min(380, w * 0.56);
        const barX = (w - barW) / 2;
        const barY = h * 0.82;
        ctx.fillStyle = "rgba(8, 12, 24, 0.94)";
        ctx.fillRect(barX - 4, barY - 4, barW + 8, 24);
        ctx.strokeStyle = "#38bdf8";
        ctx.lineWidth = 2;
        ctx.strokeRect(barX - 4, barY - 4, barW + 8, 24);

        ctx.fillStyle = "#facc15";
        ctx.fillRect(barX + barW * 0.41, barY, barW * 0.18, 16);

        const cx = barX + sweepPos * barW;
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(cx - 3, barY - 4, 6, 24);
      }
    },

    destroy() {
      if (autoEndTimer) clearTimeout(autoEndTimer);
    }
  };
}
