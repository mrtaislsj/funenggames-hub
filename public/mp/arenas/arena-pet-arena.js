// Arena 5: Safari Companion Showdown (mp_pet_arena)
// Reuses each student's equipped Safari Pokemon / Shop Pet sprite with idle breathing,
// squash-and-stretch lunges & elemental beam/slash shaders on a Colosseum stage.
// Phase 2 (2.5s): Choose Quick Strike, Aegis Guard, or Elemental Ultimate.
// Strictly ZERO Unicode emojis and ZERO SVG elements anywhere in this file.

import {
  OffscreenBackdropCache,
  ParticlePool,
  createSpring,
  drawBevelBar,
  drawVolumetricLightShafts
} from "../mp-canvas.js";
import { mpSprites } from "../mp-sprites.js";

export function createPetArena({ controlsEl, audio, loop, initialState, me }) {
  mpSprites.preloadArena("mp_pet_arena");

  const cache = new OffscreenBackdropCache();
  const particles = new ParticlePool(260);
  const lungeSpring = createSpring(0, 260, 16);
  const enemyShakeSpring = createSpring(0, 240, 14);

  let state = initialState;
  let actionActive = false;
  let actionResolved = false;
  let onActionComplete = null;
  let autoTimer = null;
  let beamUntil = 0;
  let beamColor = "#38bdf8";
  let enemyFlashUntil = 0;

  function renderControls() {
    controlsEl.innerHTML = "";
    if (!actionActive || actionResolved) return;

    const moves = [
      { id: "quick_strike", label: "QUICK STRIKE", cls: "mp-action-btn" },
      { id: "aegis_guard", label: "AEGIS GUARD", cls: "mp-action-btn emerald" },
      { id: "elemental_ult", label: "ELEMENTAL ULTIMATE", cls: "mp-action-btn gold" }
    ];

    moves.forEach((m) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = m.cls;
      btn.textContent = m.label;
      btn.addEventListener("click", () => executeMove(m.id));
      controlsEl.appendChild(btn);
    });
  }

  function executeMove(moveId) {
    if (!actionActive || actionResolved) return;
    actionResolved = true;
    if (autoTimer) clearTimeout(autoTimer);

    const { width, height } = loop.getSize();
    const ex = width * 0.72;
    const ey = height * 0.48;

    lungeSpring.impulse(340);
    enemyShakeSpring.impulse(280);
    enemyFlashUntil = performance.now() + 150;

    if (moveId === "elemental_ult") {
      beamColor = "#facc15";
      beamUntil = performance.now() + 340;
      audio?.playElementalBeam?.();
      particles.burst(ex, ey, 34, { colors: ["#facc15", "#22d3ee", "#c084fc"], kind: "spark", speedMax: 300 });
      particles.spawnHitsplat(ex, ey - 32, "ULT!", "#ca8a04");
    } else if (moveId === "aegis_guard") {
      beamColor = "#4ade80";
      beamUntil = performance.now() + 260;
      audio?.playTileCapture?.();
      particles.spawn({ x: width * 0.28, y: height * 0.56, size: 28, color: "#4ade80", kind: "ring", life: 0.5 });
      particles.spawnHitsplat(ex, ey - 32, "GUARD", "#16a34a");
    } else {
      beamColor = "#38bdf8";
      beamUntil = performance.now() + 240;
      audio?.playSwordImpact?.(true);
      particles.burst(ex, ey, 22, { colors: ["#38bdf8", "#ffffff"], kind: "spark" });
      particles.spawnHitsplat(ex, ey - 32, "HIT!", "#dc2626");
    }

    loop.triggerHitStop(45);
    loop.triggerShake(1, 0.4, 9, 190);
    controlsEl.innerHTML = "";

    setTimeout(() => {
      actionActive = false;
      onActionComplete?.({ move_id: moveId });
    }, 380);
  }

  return {
    updateState(nextState) {
      state = nextState;
    },

    startActionWindow(_info, doneCb) {
      onActionComplete = doneCb;
      actionActive = true;
      actionResolved = false;
      renderControls();

      if (autoTimer) clearTimeout(autoTimer);
      autoTimer = setTimeout(() => {
        if (!actionResolved) executeMove("quick_strike");
      }, 2500);
    },

    handlePointerDown() {
      if (actionActive && !actionResolved) executeMove("quick_strike");
    },

    update(dt) {
      lungeSpring.setTarget(0);
      lungeSpring.update(dt);
      enemyShakeSpring.setTarget(0);
      enemyShakeSpring.update(dt);
      particles.update(dt);
    },

    render(ctx, w, h, t) {
      // Cached Colosseum Arena Backdrop
      const colosseum = cache.getLayer("pet_colosseum", w, h, (bCtx, bw, bh) => {
        const g = bCtx.createLinearGradient(0, 0, 0, bh);
        g.addColorStop(0, "#12092b");
        g.addColorStop(0.55, "#1f1242");
        g.addColorStop(1, "#0b1124");
        bCtx.fillStyle = g;
        bCtx.fillRect(0, 0, bw, bh);

        // Colosseum Arches
        bCtx.fillStyle = "#1a1036";
        for (let i = 0; i < 8; i += 1) {
          const ax = i * (bw / 7);
          bCtx.fillRect(ax - 12, bh * 0.22, 24, bh * 0.34);
        }

        // Glowing Battle Platform
        bCtx.fillStyle = "#172554";
        bCtx.beginPath();
        bCtx.ellipse(bw * 0.5, bh * 0.72, bw * 0.44, bh * 0.18, 0, 0, Math.PI * 2);
        bCtx.fill();
        bCtx.strokeStyle = "#c084fc";
        bCtx.lineWidth = 3;
        bCtx.stroke();
      });
      ctx.drawImage(colosseum, 0, 0);

      drawVolumetricLightShafts(ctx, w, h, t, { count: 3, color: "rgba(192, 132, 252, 0.1)" });

      const arena = state?.arena || {};
      const rivalHp = Number(arena.rival_hp) || 0;
      const rivalMax = Math.max(1, Number(arena.rival_max_hp) || 900);
      drawBevelBar(
        ctx,
        w * 0.2,
        16,
        w * 0.6,
        24,
        rivalHp / rivalMax,
        "#c084fc",
        "#6b21a8",
        `${arena.rival_name || "Arena Titan"} — ${rivalHp}/${rivalMax} HP (WAVE ${arena.wave || 1})`
      );

      const players = state?.players || [];
      const myLogin = String(me?.login_id || "").toLowerCase();
      const myP = players.find((p) => p.login_id.toLowerCase() === myLogin) || players[0];

      // Player Companion with Idle Breathing + Squash-and-Stretch Lunge
      const breath = Math.sin(t * 4.5) * 0.05;
      const px = w * 0.28 + lungeSpring.value * 0.5;
      const py = h * 0.56 + Math.sin(t * 3.5) * 4;
      const compAsset = mpSprites.getCompanionAsset(myP?.pet_id || "");
      mpSprites.drawSprite(ctx, compAsset, px, py, 108, 108, {
        squashX: 1 + breath + lungeSpring.value * 0.001,
        squashY: 1 - breath
      });

      // Rival Wave Guardian
      const waveIcons = ["tztok_jad", "abyssal_sire", "chaos_elemental"];
      const rivalKey = waveIcons[((Number(arena.wave) || 1) - 1) % waveIcons.length];
      const ex = w * 0.72 + enemyShakeSpring.value * 0.15;
      const ey = h * 0.48 + Math.cos(t * 3.2) * 5;
      mpSprites.drawSprite(ctx, rivalKey, ex, ey, 134, 134, {
        flashWhite: performance.now() < enemyFlashUntil,
        fallbackKey: "kbd_idle_0"
      });

      // Elemental Beam Shader
      if (performance.now() < beamUntil) {
        ctx.save();
        ctx.globalCompositeOperation = "lighter";
        ctx.strokeStyle = beamColor;
        ctx.lineWidth = 14;
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.moveTo(px + 20, py - 10);
        ctx.lineTo(ex - 20, ey);
        ctx.stroke();
        ctx.strokeStyle = "#ffffff";
        ctx.lineWidth = 5;
        ctx.stroke();
        ctx.restore();
      }

      // Rival Classmate Companions Strip (top-50 ready)
      const allies = players.filter((p) => p.login_id.toLowerCase() !== myLogin).slice(0, 7);
      allies.forEach((al, idx) => {
        mpSprites.drawSprite(ctx, mpSprites.getCompanionAsset(al.pet_id), w * 0.12 + idx * 42, h * 0.86, 32, 32);
      });

      particles.render(ctx);
    },

    destroy() {
      if (autoTimer) clearTimeout(autoTimer);
      cache.clear();
    }
  };
}
