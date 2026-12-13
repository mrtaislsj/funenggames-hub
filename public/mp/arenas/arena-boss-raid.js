// Arena 1: OSRS Dragon & Titan Raid (mp_boss_raid)
// Reuses OSRS boss & weapon sprites + 3-headed pixel King Black Dragon on a volcanic fortress.
// Phase 2 (2.5s): Sweep timing-arc strike & Dragonfire Shield parry with 45ms hit-stop & hitsplats.
// Strictly ZERO Unicode emojis and ZERO SVG elements anywhere in this file.

import {
  OffscreenBackdropCache,
  ParticlePool,
  createSpring,
  drawBevelBar,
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

export function createBossRaidArena({ controlsEl, audio, loop, initialState }) {
  mpSprites.preloadArena("mp_boss_raid");

  const cache = new OffscreenBackdropCache();
  const particles = new ParticlePool(260);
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

    // Distance from center (0.5) determines timing quality
    const dist = Math.abs(sweepPos - 0.5) * 2;
    const quality = Math.max(0.15, Math.min(1, 1 - dist));
    const isCrit = quality >= 0.82;

    heroLungeSpring.impulse(380);
    bossScaleSpring.impulse(-3.2);
    bossFlashUntil = performance.now() + 140;
    slashAnimUntil = performance.now() + 260;

    loop.triggerHitStop(45);
    loop.triggerShake(1, 0.55, isCrit ? 12 : 7, 220);
    audio?.playSwordImpact?.(isCrit);

    const { width, height } = loop.getSize();
    const bx = width * 0.68;
    const by = height * 0.45;
    particles.burst(bx, by, isCrit ? 34 : 20, {
      colors: isCrit ? ["#fde047", "#f97316", "#ffffff"] : ["#fb923c", "#ef4444", "#fde047"],
      kind: "ember",
      speedMin: 80,
      speedMax: 290,
      gravity: 120
    });
    particles.spawn({ x: bx, y: by, size: 22, color: isCrit ? "#fde047" : "#ef4444", kind: "ring", life: 0.42 });
    const estDmg = Math.round(135 + quality * 165) * (isCrit ? 1.35 : 1);
    particles.spawnHitsplat(bx, by - 36, Math.round(estDmg), isCrit ? "#eab308" : "#dc2626");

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
        audio?.playDragonRoar?.();
        const { width, height } = loop.getSize();
        particles.burst(width * 0.68, height * 0.44, 42, {
          colors: ["#facc15", "#22d3ee", "#ef4444"],
          kind: "spark",
          speedMin: 100,
          speedMax: 320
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

    update(dt, t, w, h) {
      bossScaleSpring.setTarget(1);
      bossScaleSpring.update(dt);
      heroLungeSpring.setTarget(0);
      heroLungeSpring.update(dt);
      particles.update(dt);

      if (actionActive && !actionResolved) {
        const elapsed = (performance.now() - actionStartMs) / 1000;
        sweepPos = 0.5 + 0.48 * Math.sin(elapsed * 5.2);
      }

      emberTimer -= dt;
      if (emberTimer <= 0) {
        emberTimer = 0.08;
        particles.spawn({
          x: Math.random() * w,
          y: h + 6,
          vx: (Math.random() - 0.5) * 28,
          vy: -45 - Math.random() * 55,
          gravity: -12,
          life: 1.8,
          size: 2.5 + Math.random() * 3,
          color: Math.random() > 0.4 ? "#fb923c" : "#facc15",
          kind: "ember"
        });
      }
    },

    render(ctx, w, h, t) {
      // Plane 0-2 Cached Volcanic Fortress Parallax
      const bgLayer = cache.getLayer("boss_fortress", w, h, (bCtx, bw, bh) => {
        const sky = bCtx.createLinearGradient(0, 0, 0, bh);
        sky.addColorStop(0, "#140614");
        sky.addColorStop(0.55, "#2d0b18");
        sky.addColorStop(1, "#45120b");
        bCtx.fillStyle = sky;
        bCtx.fillRect(0, 0, bw, bh);

        // Distant Obsidian Peaks
        bCtx.fillStyle = "#190a19";
        bCtx.beginPath();
        bCtx.moveTo(0, bh * 0.72);
        bCtx.lineTo(bw * 0.18, bh * 0.34);
        bCtx.lineTo(bw * 0.36, bh * 0.62);
        bCtx.lineTo(bw * 0.58, bh * 0.28);
        bCtx.lineTo(bw * 0.82, bh * 0.58);
        bCtx.lineTo(bw, bh * 0.36);
        bCtx.lineTo(bw, bh);
        bCtx.lineTo(0, bh);
        bCtx.closePath();
        bCtx.fill();

        // Lava River Glow
        const lava = bCtx.createLinearGradient(0, bh * 0.68, 0, bh);
        lava.addColorStop(0, "#991b1b");
        lava.addColorStop(1, "#ea580c");
        bCtx.fillStyle = lava;
        bCtx.fillRect(0, bh * 0.68, bw, bh * 0.32);

        // Obsidian Battlement Bridge
        bCtx.fillStyle = "#1e293b";
        bCtx.fillRect(0, bh * 0.64, bw, bh * 0.16);
        bCtx.fillStyle = "#334155";
        for (let x = 0; x < bw; x += 48) {
          bCtx.fillRect(x + 4, bh * 0.61, 30, 12);
        }
      });
      ctx.drawImage(bgLayer, 0, 0);

      drawVolumetricLightShafts(ctx, w, h, t, { count: 3, color: "rgba(249, 115, 22, 0.09)" });

      // Boss HP Bar
      const arena = state?.arena || {};
      const bossHp = Number(arena.boss_hp) || 0;
      const bossMax = Math.max(1, Number(arena.boss_max_hp) || 1200);
      drawBevelBar(
        ctx,
        w * 0.18,
        16,
        w * 0.64,
        24,
        bossHp / bossMax,
        "#f87171",
        "#991b1b",
        `${arena.boss_name || "Elvarg"} — ${bossHp}/${bossMax} HP (WAVE ${arena.wave || 1})`
      );

      // Boss Sprite (KBD uses animated 2-frame pixel matrix; others use real OSRS PNGs)
      const bossId = String(arena.boss_id || "elvarg");
      const bossKey = bossId === "kbd" ? (Math.floor(t * 3) % 2 === 0 ? "kbd_idle_0" : "kbd_idle_1") : bossId;
      const bossScale = Math.max(0.7, bossScaleSpring.value);
      const bossHover = Math.sin(t * 2.8) * 6;
      const bx = w * 0.68;
      const by = h * 0.44 + bossHover;
      const isFlashing = performance.now() < bossFlashUntil;

      mpSprites.drawSprite(ctx, bossKey, bx, by, Math.min(200, w * 0.25), Math.min(185, h * 0.32), {
        squashX: bossScale,
        squashY: 2 - bossScale,
        flashWhite: isFlashing,
        fallbackKey: "kbd_idle_0"
      });

      // Player Companion + Weapon Sprite
      const players = state?.players || [];
      const heroX = w * 0.26 + heroLungeSpring.value;
      const heroY = h * 0.56 + Math.sin(t * 4) * 3;
      const meComp = mpSprites.getCompanionAsset(players[0]?.pet_id || "");
      mpSprites.drawSprite(ctx, meComp, heroX, heroY, 74, 74);
      mpSprites.drawSprite(ctx, selectedWeapon, heroX + 42, heroY - 8, 42, 42, {
        rotation: heroLungeSpring.value * 0.015,
        fallbackKey: "sword"
      });

      // Slash Arc Effect
      if (performance.now() < slashAnimUntil) {
        ctx.save();
        ctx.globalCompositeOperation = "lighter";
        ctx.strokeStyle = "#fde047";
        ctx.lineWidth = 6;
        ctx.beginPath();
        ctx.arc(bx - 16, by, 68, -Math.PI * 0.6, Math.PI * 0.35);
        ctx.stroke();
        ctx.restore();
      }

      // Party Attacker Strip (supports up to 50 classmates cleanly)
      const stripCount = Math.min(8, players.length);
      for (let i = 0; i < stripCount; i += 1) {
        const px = w * 0.08 + i * 38;
        const py = h * 0.85;
        mpSprites.drawSprite(ctx, mpSprites.getCompanionAsset(players[i].pet_id), px, py, 28, 28);
      }
      if (players.length > 8) {
        ctx.fillStyle = "#e2e8f0";
        ctx.font = "800 11px Orbitron, sans-serif";
        ctx.fillText(`+${players.length - 8} ALLIES`, w * 0.08 + 8 * 38, h * 0.86);
      }

      // Phase 2 Timing-Arc Strike Meter
      if (actionActive && !actionResolved) {
        const barW = Math.min(380, w * 0.56);
        const barX = (w - barW) / 2;
        const barY = h * 0.72;
        ctx.fillStyle = "rgba(8, 12, 24, 0.9)";
        ctx.fillRect(barX - 4, barY - 4, barW + 8, 26);
        ctx.strokeStyle = "#38bdf8";
        ctx.lineWidth = 2;
        ctx.strokeRect(barX - 4, barY - 4, barW + 8, 26);

        // Crit sweet spot
        ctx.fillStyle = "#facc15";
        ctx.fillRect(barX + barW * 0.41, barY, barW * 0.18, 18);

        // Moving cursor
        const cx = barX + sweepPos * barW;
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(cx - 3, barY - 4, 6, 26);
      }

      particles.render(ctx);
    },

    destroy() {
      if (autoEndTimer) clearTimeout(autoEndTimer);
      cache.clear();
    }
  };
}
