// Arena 5: Safari Companion Showdown (mp_pet_arena) — `painted_epic` + `pixel32` Hybrid Pass
// 5-Layer Lush Golden-Hour Savanna & Ancient Ruin Stadium: expressive animated pixel-art wildlife
// companions beside each player avatar, charging elemental harmony beams when answering streaks build,
// drifting acacia leaves and sunlit pollen, and a celebratory star-badge podium.
// Strictly ZERO Unicode emojis and ZERO SVG elements anywhere in this file.

import {
  OffscreenBackdropCache,
  createSpring,
  drawBevelBar,
  drawPixelSprite,
  drawVolumetricLightShafts
} from "../mp-canvas.js";
import { drawArticulatedAvatar, drawProceduralCrest } from "../../live/live-stage.js?v=2";
import { mpSprites } from "../mp-sprites.js";

const WILDLIFE_SPRITES = ["safari_lion", "safari_falcon", "safari_turtle", "safari_fox"];

export function createPetArena({ controlsEl, audio, loop, initialState, me }) {
  mpSprites.preloadArena("mp_pet_arena");

  const cache = new OffscreenBackdropCache();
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
  let pollenTimer = 0;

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
    const ex = width * 0.73;
    const ey = height * 0.49;

    lungeSpring.impulse(340);
    enemyShakeSpring.impulse(280);
    enemyFlashUntil = performance.now() + 160;

    if (moveId === "elemental_ult") {
      beamColor = "#facc15";
      beamUntil = performance.now() + 380;
      audio?.playElementalBeam?.();
      loop.triggerChromatic?.(0.85);
      loop.zoomPunch?.(0.045);
      loop.vfx?.burstSparks(ex, ey, 32, { color: "#facc15", color2: "#38bdf8", speed: 360 });
      loop.vfx?.spawnHitsplat(ex, ey - 36, "HARMONY ULT!", "#ca8a04");
    } else if (moveId === "aegis_guard") {
      beamColor = "#4ade80";
      beamUntil = performance.now() + 280;
      audio?.playTileCapture?.();
      loop.vfx?.spawnShockwave(width * 0.28, height * 0.56, { color: "#4ade80", endSize: 95, maxLife: 0.45 });
      loop.vfx?.spawnHitsplat(ex, ey - 36, "GUARD", "#16a34a");
    } else {
      beamColor = "#38bdf8";
      beamUntil = performance.now() + 260;
      audio?.playSwordImpact?.(true);
      loop.vfx?.burstSparks(ex, ey, 22, { color: "#38bdf8", color2: "#ffffff", speed: 300 });
      loop.vfx?.spawnHitsplat(ex, ey - 36, "STRIKE!", "#dc2626");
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

    update(dt, _t, w, h) {
      lungeSpring.setTarget(0);
      lungeSpring.update(dt);
      enemyShakeSpring.setTarget(0);
      enemyShakeSpring.update(dt);

      // Drifting golden-hour sunlit pollen & acacia leaves
      pollenTimer -= dt;
      if (pollenTimer <= 0) {
        pollenTimer = 0.14;
        if (Math.random() < 0.45) {
          loop.vfx?.burstPixelDebris(10, h * (0.18 + Math.random() * 0.5), 1, {
            colors: ["#84cc16", "#a3e635", "#facc15"],
            speed: 135,
            angle: 0.15,
            spread: 0.28,
            gravity: 24,
            size: 5
          });
        } else {
          loop.vfx?.spawnAmbientEmber(Math.random() * w, h * 0.78, {
            color: "#fef08a",
            vy: -28,
            size: 2.2
          });
        }
      }
    },

    render(ctx, w, h, t) {
      const f2 = Math.floor(t * 3.8) % 2;

      // LAYER 0 & 1: Cached Lush Golden-Hour Savanna, Flat-Top Acacia Silhouettes & Ancient Ruin Pillars
      const savanna = cache.getLayer("safari_stadium_v2", w, h, (bCtx, bw, bh) => {
        const g = bCtx.createLinearGradient(0, 0, 0, bh);
        g.addColorStop(0, "#431407");
        g.addColorStop(0.32, "#c2410c");
        g.addColorStop(0.54, "#f59e0b");
        g.addColorStop(0.58, "#3f6212");
        g.addColorStop(1, "#14290b");
        bCtx.fillStyle = g;
        bCtx.fillRect(0, 0, bw, bh);

        // Warm Setting Savanna Sun
        bCtx.fillStyle = "rgba(254, 240, 138, 0.72)";
        bCtx.beginPath();
        bCtx.arc(bw * 0.5, bh * 0.44, bh * 0.13, 0, Math.PI * 2);
        bCtx.fill();

        // Acacia Tree Silhouettes along Horizon
        bCtx.fillStyle = "#291509";
        for (const tx of [bw * 0.14, bw * 0.86]) {
          bCtx.fillRect(tx - 4, bh * 0.4, 8, bh * 0.16);
          bCtx.beginPath();
          bCtx.ellipse(tx, bh * 0.39, 54, 12, 0, 0, Math.PI * 2);
          bCtx.fill();
        }

        // Ancient Sandstone Ruin Colosseum Pillars
        bCtx.fillStyle = "#57534e";
        for (let i = 0; i < 6; i += 1) {
          const px = bw * (0.18 + i * 0.128);
          const ph = 48 + (i % 2) * 18;
          bCtx.fillRect(px - 9, bh * 0.56 - ph, 18, ph);
          bCtx.fillStyle = "#78716c";
          bCtx.fillRect(px - 12, bh * 0.56 - ph, 24, 6);
          bCtx.fillStyle = "#57534e";
        }

        // Sun-Baked Sandstone Arena Ring
        bCtx.fillStyle = "#b45309";
        bCtx.beginPath();
        bCtx.ellipse(bw * 0.5, bh * 0.72, bw * 0.43, bh * 0.17, 0, 0, Math.PI * 2);
        bCtx.fill();
        bCtx.strokeStyle = "#fef08a";
        bCtx.lineWidth = 3;
        bCtx.stroke();
      });
      ctx.drawImage(savanna, 0, 0);

      drawVolumetricLightShafts(ctx, w, h, t, { count: 4, color: "rgba(254, 240, 138, 0.14)" });

      // LAYER 2: Celebratory Star-Badge Podium Crest at Stadium North Rim
      const players = state?.players || [];
      const topLeader = players[0];
      ctx.save();
      ctx.fillStyle = "#78350f";
      ctx.strokeStyle = "#facc15";
      ctx.lineWidth = 2;
      ctx.fillRect(w * 0.44, h * 0.47, w * 0.12, 22);
      ctx.strokeRect(w * 0.44, h * 0.47, w * 0.12, 22);
      drawProceduralCrest(ctx, w * 0.5, h * 0.44, 24, "crown", "#facc15", "#fef08a");
      if (topLeader) {
        ctx.fillStyle = "#fef08a";
        ctx.font = "800 10px Orbitron, sans-serif";
        ctx.textAlign = "center";
        ctx.fillText(`#1 ${String(topLeader.display_name || "").slice(0, 10)}`, w * 0.5, h * 0.47 + 15);
      }
      ctx.restore();
      loop.addLightHalo?.(w * 0.5, h * 0.45, 65, "#facc15", 0.38);

      // Rival Stadium Guardian HP Bar
      const arena = state?.arena || {};
      const rivalHp = Number(arena.rival_hp) || 0;
      const rivalMax = Math.max(1, Number(arena.rival_max_hp) || 900);
      drawBevelBar(
        ctx,
        w * 0.2,
        14,
        w * 0.6,
        24,
        rivalHp / rivalMax,
        "#f59e0b",
        "#b45309",
        `${arena.rival_name || "Savanna Guardian"} — ${rivalHp}/${rivalMax} HP (WAVE ${arena.wave || 1})`
      );

      // LAYER 3: Player Avatar + Expressive Pixel Wildlife Companion + Streak Harmony Beam
      const myLogin = String(me?.login_id || "").toLowerCase();
      const myP = players.find((p) => p.login_id.toLowerCase() === myLogin) || players[0];
      const streak = Math.max(0, Number(myP?.streak) || 0);

      const px = w * 0.28 + lungeSpring.value * 0.45;
      const py = h * 0.62 + Math.sin(t * 3.5) * 3;

      drawArticulatedAvatar(ctx, loop.glowCtx, {
        x: px - 42,
        y: py - 6,
        scale: 0.9,
        color: "#f59e0b",
        pose: streak >= 2 ? "cheer" : "idle",
        anim: t,
        label: myP?.display_name || "YOU"
      });

      // Expressive 32-Bit Wildlife Companion beside Player Avatar
      const myWildlife = WILDLIFE_SPRITES[Math.abs(myLogin.charCodeAt(0) || 0) % WILDLIFE_SPRITES.length];
      drawPixelSprite(ctx, myWildlife, f2, px + 22, py + 4, 4.5, false);

      // Streak Harmony Charge Halo around Companion when answering streaks build
      if (streak > 0) {
        const chargeR = 30 + Math.min(24, streak * 5);
        ctx.save();
        ctx.strokeStyle = streak >= 3 ? "#facc15" : "#38bdf8";
        ctx.lineWidth = 2.5;
        ctx.setLineDash([8, 6]);
        ctx.beginPath();
        ctx.arc(px + 22, py + 4, chargeR, t * 2, t * 2 + Math.PI * 2);
        ctx.stroke();
        ctx.restore();
        loop.addLightHalo?.(px + 22, py + 4, chargeR * 1.5, streak >= 3 ? "#facc15" : "#38bdf8", 0.45);
      }

      // Rival Stadium Guardian
      const ex = w * 0.73 + enemyShakeSpring.value * 0.15;
      const ey = h * 0.53 + Math.cos(t * 3.2) * 5;
      const waveIcons = ["tztok_jad", "abyssal_sire", "chaos_elemental"];
      const rivalKey = waveIcons[((Number(arena.wave) || 1) - 1) % waveIcons.length];
      mpSprites.drawSprite(ctx, rivalKey, ex, ey, 128, 128, {
        flashWhite: performance.now() < enemyFlashUntil,
        fallbackKey: "kbd_idle_0"
      });

      // Charging / Firing Elemental Harmony Beam
      const firing = performance.now() < beamUntil;
      if (firing || streak >= 2) {
        const widthBeam = firing ? 14 + Math.min(10, streak * 2) : 3 + Math.sin(t * 8) * 1.5;
        ctx.save();
        ctx.globalAlpha = firing ? 0.95 : 0.34;
        ctx.strokeStyle = firing ? beamColor : "#fde047";
        ctx.lineWidth = widthBeam;
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.moveTo(px + 42, py);
        ctx.lineTo(ex - 24, ey);
        ctx.stroke();
        if (firing) {
          ctx.strokeStyle = "#ffffff";
          ctx.lineWidth = Math.max(4, widthBeam * 0.38);
          ctx.stroke();
          loop.addLightHalo?.((px + ex) * 0.5, (py + ey) * 0.5, 110, beamColor, 0.78);
        }
        ctx.restore();
      }

      // Classmate Wildlife Companions Lining Foreground Savanna Rim
      const allies = players.filter((p) => p.login_id.toLowerCase() !== myLogin).slice(0, 6);
      allies.forEach((al, idx) => {
        const ax = w * 0.14 + idx * 54;
        const ay = h * 0.85;
        drawPixelSprite(ctx, WILDLIFE_SPRITES[(idx + 1) % WILDLIFE_SPRITES.length], (f2 + idx) % 2, ax, ay, 2.8, false);
      });
    },

    destroy() {
      if (autoTimer) clearTimeout(autoTimer);
      cache.clear();
    }
  };
}
