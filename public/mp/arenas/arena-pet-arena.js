// Arena 5: Safari Companion Showdown (mp_pet_arena) — HD-2D 10-Layer 32-Bit Pixel-Art Overhaul
// Sunlit Botanical Champion Stadium: Bayer golden-hour savanna sunset, table-mountain mesas,
// acacia/willow canopy horizon, tiled mossy ruin colosseum arches, golden sunbeams & drifting leaves,
// cheering stadium crowd wave, marble champion podium, tiled sandy/cobble battle ring with sparkling
// oasis water trough & scanline companion reflections, 6-frame wildlife companions, and harmony beam.
// Strictly ZERO Unicode emojis, ZERO SVG elements, and ZERO pure #000000 / #FFFFFF lazy shading.

import {
  BIOME_PALETTES,
  createSpring,
  drawBayerBackdrop,
  drawBevelBar,
  drawDitheredShadow,
  drawPixelBanner,
  drawPixelCallout,
  drawPixelCrowdWave,
  drawPixelMountainRidge,
  drawPixelSprite,
  drawVolumetricLightShafts,
  fillTiledRect
} from "../mp-canvas.js?v=4";
import { drawPixelCloudBank, drawPixelTree } from "../../live/live-pixel-atlas.js?v=4";
import { drawArticulatedAvatar, drawForegroundFrame, drawProceduralCrest } from "../../live/live-stage.js?v=4";
import { mpSprites } from "../mp-sprites.js";

const WILDLIFE_SPRITES = ["safari_lion", "safari_falcon", "safari_turtle", "safari_fox"];
const SAVANNA_SKY = ["#2e1312", "#7a2c1c", "#c96224", "#f0a848"];

function drawPetArenaLayers(ctxState) {
  return {
    renderLayer0(rc) {
      const { ctx, W, H, tension } = rc;
      rc.setAmbient("#1c120d", 0.18);
      drawBayerBackdrop(ctx, W, H, SAVANNA_SKY, tension);

      // Warm Golden-Hour Setting Savanna Sun Disc (pixel-stepped)
      const sx = Math.round(W * 0.5);
      const sy = Math.round(H * 0.37);
      const sr = 28;
      for (let dy = -sr; dy <= sr; dy += 2) {
        const span = Math.round(Math.sqrt(Math.max(0, sr * sr - dy * dy)));
        ctx.fillStyle = dy < -6 ? "#fff0a6" : "#ffa842";
        ctx.fillRect(sx - span, sy + dy, span * 2, 2);
      }
      rc.addLight(sx, sy, 96, "#ffd54a", 0.58, 0.04);
    },

    renderLayer1(rc) {
      const { ctx, W, H, time } = rc;
      drawPixelCloudBank(ctx, W, Math.round(H * 0.16), time, "#ffe4a8", "#f5b971", "#9e472a", 4);
      drawPixelMountainRidge(ctx, W, Math.round(H * 0.44), 34, 2.5, "#4a2419", "#783c26", 0);
    },

    renderLayer2(rc) {
      const { ctx, W, H, time } = rc;
      const horizonY = Math.round(H * 0.48);
      // Acacia / botanical canopy silhouettes & tiled ancient mossy ruin colosseum arches
      for (const tx of [Math.round(W * 0.12), Math.round(W * 0.88)]) {
        drawPixelTree(ctx, tx, horizonY, "willow", 1.0, Math.sin(time * 1.8 + tx) * 1.5);
      }
      for (let i = 0; i < 6; i += 1) {
        const px = Math.round(W * (0.18 + i * 0.128));
        const ph = 36 + (i % 2) * 12;
        fillTiledRect(ctx, "mossy_ruins", px - 8, horizonY - ph, 16, ph, {
          topTrim: "#b8a88a",
          borderInk: true
        });
      }
    },

    renderLayer3(rc) {
      const { ctx, W, H, time, dt, vfx } = rc;
      drawVolumetricLightShafts(ctx, W, H, time, { count: 4, color: "#fff0a6", alpha: 0.15 });
      if (Math.random() < dt * (rc.isPreview ? 6 : 12)) {
        vfx.spawnWeather(W, H, Math.random() < 0.55 ? "leaves" : "fireflies", 1);
      }
    },

    renderLayer4(rc) {
      const { ctx, W, H, time } = rc;
      const st = ctxState();
      const rimY = Math.round(H * 0.49);
      // Cheering Botanical Stadium Crowd Stands & Tournament Pennants
      drawPixelCrowdWave(ctx, 18, rimY, Math.round(W * 0.26), 12, time, st.streak >= 2, "#ffd54a");
      drawPixelCrowdWave(ctx, Math.round(W * 0.7), rimY, Math.round(W * 0.26), 12, time + 0.6, st.streak >= 2, "#8cf0b6");
      drawPixelBanner(ctx, Math.round(W * 0.22), rimY - 30, 14, 24, "#23944d", "#ffd54a", time);
      drawPixelBanner(ctx, Math.round(W * 0.76), rimY - 30, 14, 24, "#d4881c", "#fff0a6", time + 0.9);

      // North-Rim Marble Champion Podium + Golden Crown Crest
      const podW = 68;
      const podX = Math.round(W * 0.5 - podW * 0.5);
      fillTiledRect(ctx, "marble_tile", podX, rimY - 10, podW, 20, {
        topTrim: "#ffd54a",
        borderInk: true
      });
      drawProceduralCrest(ctx, Math.round(W * 0.5), rimY - 20, 18, "crown", "#ffd54a", "#fff0a6");
      if (!rc.isPreview && st.topLeaderName) {
        drawPixelCallout(ctx, Math.round(W * 0.5), rimY + 2, `#1 ${st.topLeaderName}`, "#fff0a6", 0.85);
      }
      rc.addLight(Math.round(W * 0.5), rimY - 12, 54, "#ffd54a", 0.45, 0.06);
    },

    renderLayer5(rc) {
      const { ctx, W, H, time } = rc;
      const turfY = Math.round(H * 0.51);
      // Lush botanical turf & sun-baked sandstone battle ring
      fillTiledRect(ctx, "lush_grass", 0, turfY, W, H - turfY, {
        topTrim: "#75d96c",
        borderInk: true
      });
      fillTiledRect(ctx, "granite_cobble", Math.round(W * 0.08), Math.round(H * 0.54), Math.round(W * 0.84), Math.round(H * 0.26), {
        topTrim: "#d9b37c",
        borderInk: true
      });
      fillTiledRect(ctx, "sandy_dune", Math.round(W * 0.11), Math.round(H * 0.57), Math.round(W * 0.78), Math.round(H * 0.2), {
        topTrim: "#ffe09e",
        borderInk: true
      });

      // Sparkling oasis water trough along front arena edge
      const oasisY = Math.round(H * 0.79);
      fillTiledRect(ctx, "caustic_water", Math.round(W * 0.1), oasisY, Math.round(W * 0.8), 24, {
        frame: Math.floor(time * 6) % 6,
        topTrim: "#8cf2ff",
        borderInk: true
      });
    },

    renderLayer6(rc) {
      const { ctx, W, H, time } = rc;
      const st = ctxState();
      const oasisY = Math.round(H * 0.79);
      const f6 = Math.floor(time * 7.5) % 6;
      const px = Math.round(W * 0.28 + st.lunge * 0.35);
      const py = Math.round(H * 0.64);
      const ex = Math.round(W * 0.73 + st.enemyShake * 0.12);

      // Scanline-rippled oasis water reflection of wildlife companion & rival
      rc.drawScanlineReflection(oasisY, 22, 0.26, 1.4, (rCtx) => {
        drawPixelSprite(rCtx, st.myWildlife, f6, px + 18, oasisY - 14, 2, false);
        drawPixelSprite(rCtx, "dragon_wyrm", f6, ex, oasisY - 18, 2, true);
      });

      drawDitheredShadow(ctx, px - 28, py + 16, 26, 6);
      drawDitheredShadow(ctx, px + 18, py + 18, 32, 7);
      drawDitheredShadow(ctx, ex, py + 16, 54, 11);
    },

    renderLayer7(rc) {
      const { ctx, glowCtx, W, H, time } = rc;
      const st = ctxState();
      const f6 = Math.floor(time * 8) % 6;

      const px = Math.round(W * 0.28 + st.lunge * 0.35);
      const py = Math.round(H * 0.63 + Math.sin(time * 3.5) * 2);

      // Player 32-bit Pixel Avatar
      drawArticulatedAvatar(ctx, glowCtx, {
        x: px - 28,
        y: py + 14,
        scale: 1,
        color: "#ffa842",
        pose: st.streak >= 2 ? "cheer" : "idle",
        anim: time,
        label: rc.isPreview ? "" : st.myLabel
      });

      // Expressive 6-Frame Wildlife Companion beside Player Avatar
      drawPixelSprite(ctx, st.myWildlife, f6, px + 18, py + 2, 3, false);

      // Rotating Pixel Rune Charge Halo on Streaks
      if (st.streak > 0) {
        const chargeR = 20 + Math.min(14, st.streak * 3);
        const haloCol = st.streak >= 3 ? "#ffd54a" : "#6be2ff";
        ctx.fillStyle = haloCol;
        for (let node = 0; node < 8; node += 1) {
          const ang = time * 2.4 + (node * Math.PI) / 4;
          const nx = Math.round(px + 18 + Math.cos(ang) * chargeR);
          const ny = Math.round(py + 2 + Math.sin(ang) * (chargeR * 0.65));
          ctx.fillRect(nx - 2, ny - 2, 4, 4);
        }
        rc.addLight(px + 18, py + 2, chargeR * 1.7, haloCol, 0.54, 0.08);
      }

      // Rival Stadium Guardian Boss
      const ex = Math.round(W * 0.73 + st.enemyShake * 0.12);
      const ey = Math.round(H * 0.56 + Math.cos(time * 3.2) * 4);
      if (rc.isPreview) {
        drawPixelSprite(ctx, "stone_titan", f6, ex, ey, 3, true, st.enemyFlashing);
      } else {
        mpSprites.drawSprite(ctx, st.rivalKey, ex, ey, 88, 88, {
          flashWhite: st.enemyFlashing,
          fallbackKey: "kbd_idle_0"
        });
      }
      rc.addLight(ex, ey, 68, "#ff9b42", 0.5, 0.08);

      // Charging / Firing Pixel Elemental Harmony Beam
      if (st.firing || st.streak >= 2) {
        const beamH = st.firing ? 10 + Math.min(6, st.streak * 2) : 4;
        const x0 = px + 32;
        const x1 = ex - 22;
        const yMid = Math.round((py + ey) * 0.5);
        ctx.save();
        ctx.globalAlpha = st.firing ? 0.96 : 0.45;
        ctx.fillStyle = st.firing ? st.beamColor : "#ffd54a";
        const steps = 14;
        for (let s = 0; s < steps; s += 1) {
          const u = s / steps;
          const bx = Math.round(x0 + (x1 - x0) * u);
          const by = Math.round(py + (ey - py) * u + Math.sin(time * 18 + s) * 2);
          const segW = Math.ceil((x1 - x0) / steps) + 1;
          ctx.fillRect(bx, by - Math.floor(beamH * 0.5), segW, beamH);
          if (st.firing) {
            ctx.fillStyle = "#fdf6e2";
            ctx.fillRect(bx, by - Math.max(1, Math.floor(beamH * 0.2)), segW, Math.max(2, Math.floor(beamH * 0.4)));
            ctx.fillStyle = st.beamColor;
          }
        }
        ctx.restore();
        rc.addLight(Math.round((x0 + x1) * 0.5), yMid, 92, st.firing ? st.beamColor : "#ffd54a", st.firing ? 0.88 : 0.45, 0.12);
      }

      // Classmate 6-Frame Wildlife Companions Lining Foreground Rim
      for (let idx = 0; idx < st.allyCount; idx += 1) {
        const ax = 66 + idx * 56;
        const ay = Math.round(H * 0.88);
        drawPixelSprite(ctx, WILDLIFE_SPRITES[(idx + 1) % WILDLIFE_SPRITES.length], (f6 + idx) % 6, ax, ay, 2, false);
      }

      if (rc.isPreview) return;

      drawBevelBar(
        ctx,
        Math.round(W * 0.16),
        10,
        Math.round(W * 0.68),
        20,
        st.rivalHp / st.rivalMax,
        "#ffb84d",
        "#b55314",
        `${st.rivalName} - ${st.rivalHp}/${st.rivalMax} HP (WAVE ${st.wave})`
      );
    },

    renderLayer8(rc) {
      const { ctx, W, H, time } = rc;
      drawForegroundFrame(ctx, W, H, "#141f0f");
      const sway = Math.round(Math.sin(time * 2.2) * 2);
      ctx.fillStyle = "#172b12";
      for (let i = 0; i < 5; i += 1) {
        ctx.fillRect(10 + i * 8 + sway, H - 20 - (i % 2) * 5, 5, 20 + (i % 2) * 5);
        ctx.fillRect(W - 16 - i * 8 - sway, H - 20 - (i % 2) * 5, 5, 20 + (i % 2) * 5);
      }
    }
  };
}

export function createMpPetArenaSceneRenderer() {
  return drawPetArenaLayers(() => {
    const t = typeof performance !== "undefined" ? performance.now() / 1000 : 1;
    return {
      topLeaderName: "CHAMP",
      lunge: 0,
      enemyShake: 0,
      streak: 3,
      myLabel: "YOU",
      myWildlife: "safari_lion",
      rivalKey: "tztok_jad",
      enemyFlashing: false,
      firing: Math.sin(t * 2.5) > 0.35,
      beamColor: "#6be2ff",
      allyCount: 4,
      rivalHp: 640,
      rivalMax: 900,
      rivalName: "Savanna Guardian",
      wave: 2
    };
  });
}

export function createPetArena({ controlsEl, audio, loop, initialState, me }) {
  mpSprites.preloadArena("mp_pet_arena");

  const lungeSpring = createSpring(0, 260, 16);
  const enemyShakeSpring = createSpring(0, 240, 14);

  let state = initialState;
  let actionActive = false;
  let actionResolved = false;
  let onActionComplete = null;
  let autoTimer = null;
  let beamUntil = 0;
  let beamColor = "#6be2ff";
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
    const ex = Math.round(width * 0.73);
    const ey = Math.round(height * 0.56);

    lungeSpring.impulse(300);
    enemyShakeSpring.impulse(240);
    enemyFlashUntil = performance.now() + 150;

    if (moveId === "elemental_ult") {
      beamColor = "#ffd54a";
      beamUntil = performance.now() + 380;
      audio?.playElementalBeam?.();
      loop.triggerChromatic?.(0.85);
      loop.zoomPunch?.(0.045);
      loop.vfx?.burstSparks(ex, ey, 28, { color: "#ffd54a", color2: "#6be2ff", speed: 250 });
      loop.vfx?.spawnLightning(Math.round(width * 0.34), Math.round(height * 0.62), ex, ey, {
        color: "#ffd54a",
        thickness: 2
      });
      loop.vfx?.spawnHitsplat(ex, ey - 26, "HARMONY ULT!", "#c98a12");
    } else if (moveId === "aegis_guard") {
      beamColor = "#52e085";
      beamUntil = performance.now() + 280;
      audio?.playTileCapture?.();
      loop.vfx?.spawnShockwave(Math.round(width * 0.28), Math.round(height * 0.62), {
        color: "#52e085",
        endSize: 64,
        maxLife: 0.45
      });
      loop.vfx?.spawnHitsplat(ex, ey - 26, "GUARD", "#1e8c45");
    } else {
      beamColor = "#6be2ff";
      beamUntil = performance.now() + 260;
      audio?.playSwordImpact?.(true);
      loop.vfx?.burstSparks(ex, ey, 20, { color: "#6be2ff", color2: "#fdf6e2", speed: 220 });
      loop.vfx?.spawnHitsplat(ex, ey - 26, "STRIKE!", "#c92a3b");
    }

    loop.triggerHitStop(45);
    loop.triggerShake(1, 0.4, 8, 190);
    controlsEl.innerHTML = "";

    setTimeout(() => {
      actionActive = false;
      onActionComplete?.({ move_id: moveId });
    }, 380);
  }

  const layers = drawPetArenaLayers(() => {
    const players = state?.players || [];
    const topLeader = players[0];
    const arena = state?.arena || {};
    const rivalHp = Number(arena.rival_hp) || 0;
    const rivalMax = Math.max(1, Number(arena.rival_max_hp) || 900);
    const myLogin = String(me?.login_id || "").toLowerCase();
    const myP = players.find((p) => p.login_id.toLowerCase() === myLogin) || players[0];
    const streak = Math.max(0, Number(myP?.streak) || 0);
    const myWildlife = WILDLIFE_SPRITES[Math.abs(myLogin.charCodeAt(0) || 0) % WILDLIFE_SPRITES.length];
    const waveIcons = ["tztok_jad", "abyssal_sire", "chaos_elemental"];
    const rivalKey = waveIcons[((Number(arena.wave) || 1) - 1) % waveIcons.length];
    const allies = players.filter((p) => p.login_id.toLowerCase() !== myLogin).slice(0, 6);
    const now = performance.now();

    return {
      topLeaderName: topLeader ? String(topLeader.display_name || "").slice(0, 9) : "",
      lunge: lungeSpring.value,
      enemyShake: enemyShakeSpring.value,
      streak,
      myLabel: myP?.display_name || "YOU",
      myWildlife,
      rivalKey,
      enemyFlashing: now < enemyFlashUntil,
      firing: now < beamUntil,
      beamColor,
      allyCount: allies.length,
      rivalHp,
      rivalMax,
      rivalName: arena.rival_name || "Savanna Guardian",
      wave: arena.wave || 1
    };
  });

  return {
    ...layers,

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
    },

    destroy() {
      if (autoTimer) clearTimeout(autoTimer);
    }
  };
}
