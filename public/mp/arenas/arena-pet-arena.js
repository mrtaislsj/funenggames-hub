// Arena 5: Safari Companion Showdown (mp_pet_arena) — 10-Layer PAINTERLY_STORYBOOK Overhaul
// Golden-hour savanna & overgrown stone ruins, acacia silhouettes, wind-rippled foreground grass,
// pollen motes, expressive gouache wildlife companions (ear twitches, hop attacks, elemental charge beams), star-lit podium.
// Strictly ZERO Unicode emojis, ZERO SVG elements, ZERO aliased pixel mixing, ZERO pure #000000/#FFFFFF.

import {
  createSpring,
  drawBevelBar,
  drawVolumetricLightShafts
} from "../mp-canvas.js?v=5";
import {
  drawArticulatedAvatar,
  drawCausticLiquid,
  drawForegroundFrame,
  drawGouacheCluster,
  drawNativePipelineDome,
  drawTexturedBevelPanel,
  hexAlpha,
  lerpHex
} from "../../live/live-stage.js?v=5";
import { mpSprites } from "../mp-sprites.js";

const WILDLIFE_SPRITES = ["safari_lion", "safari_falcon", "safari_turtle", "safari_fox"];

function drawPainterlyCompanion(ctx, x, y, sc, kind, time, flip = false, flash = false) {
  const palette = {
    safari_lion: { coat: "#e09438", mane: "#8c3d1e", belly: "#fae6b8" },
    safari_falcon: { coat: "#4d78b8", mane: "#243b6b", belly: "#eef6fc" },
    safari_turtle: { coat: "#3d9c6b", mane: "#225942", belly: "#b8f2cc" },
    safari_fox: { coat: "#e05a38", mane: "#fcf4dc", belly: "#fae8d4" },
    guardian: { coat: "#6b5478", mane: "#f79438", belly: "#cfa8e8" }
  }[kind] || { coat: "#e09438", mane: "#8c3d1e", belly: "#fae6b8" };

  const hop = Math.abs(Math.sin(time * 5.2 + x * 0.05)) * 3.5 * sc;
  const earTwitch = Math.sin(time * 9 + x) * 0.22;

  ctx.save();
  ctx.fillStyle = "rgba(24, 18, 28, 0.34)";
  ctx.beginPath();
  ctx.ellipse(x, y + 10 * sc, 11 * sc, 3.2 * sc, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.translate(x, y - hop);
  if (flip) ctx.scale(-1, 1);

  const coatCol = flash ? "#fcf4dc" : palette.coat;
  const maneCol = flash ? "#fcf4dc" : palette.mane;

  // Expressive Wagging Tail
  ctx.strokeStyle = maneCol;
  ctx.lineWidth = 2.6 * sc;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(-8 * sc, 2 * sc);
  ctx.quadraticCurveTo(-16 * sc, -4 * sc + Math.sin(time * 8) * 3 * sc, -13 * sc, -9 * sc);
  ctx.stroke();

  // Gouache Body & Belly
  ctx.fillStyle = coatCol;
  ctx.strokeStyle = "#241d36";
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.ellipse(-1 * sc, 3 * sc, 9.5 * sc, 6.5 * sc, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Mane / Collar Ruff
  ctx.fillStyle = maneCol;
  ctx.beginPath();
  ctx.arc(5 * sc, -2 * sc, 6.8 * sc, 0, Math.PI * 2);
  ctx.fill();

  // Head & Twitching Ears
  ctx.fillStyle = coatCol;
  ctx.beginPath();
  ctx.arc(6.5 * sc, -2.5 * sc, 5.2 * sc, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.save();
  ctx.translate(5 * sc, -7 * sc);
  ctx.rotate(earTwitch);
  ctx.fillStyle = maneCol;
  ctx.beginPath();
  ctx.moveTo(-2 * sc, 0);
  ctx.lineTo(0, -4.5 * sc);
  ctx.lineTo(2.4 * sc, 0.5 * sc);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // Bright Storybook Eye
  ctx.fillStyle = "#241d36";
  ctx.beginPath();
  ctx.arc(8.4 * sc, -3.2 * sc, 1.1 * sc, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#fcf4dc";
  ctx.beginPath();
  ctx.arc(8.1 * sc, -3.5 * sc, 0.45 * sc, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawPetArenaLayers(ctxState) {
  return {
    pipeline: "PAINTERLY_STORYBOOK",

    renderLayer0(rc) {
      const { ctx, W, H, tension, time } = rc;
      rc.setAmbient("#211618", 0.15);
      drawNativePipelineDome(ctx, W, H, "PAINTERLY_STORYBOOK", ["#3d2342", "#9e4838", "#f5b659"], tension, time);

      // Warm Golden-Hour Savanna Sun Wash
      const sx = W * 0.5;
      const sy = H * 0.37;
      const sg = ctx.createRadialGradient(sx, sy, 4, sx, sy, 36);
      sg.addColorStop(0, "#fcf4dc");
      sg.addColorStop(0.55, "#f7b955");
      sg.addColorStop(1, "rgba(247, 185, 85, 0)");
      ctx.fillStyle = sg;
      ctx.beginPath();
      ctx.arc(sx, sy, 36, 0, Math.PI * 2);
      ctx.fill();
      rc.addLight(sx, sy, 96, "#ffd54a", 0.58, 0.04);
    },

    renderLayer1(rc) {
      const { ctx, W, H, time } = rc;
      for (let c = 0; c < 4; c += 1) {
        drawGouacheCluster(ctx, ((c * 124 + time * 7) % (W + 70)) - 35, H * 0.16, 42, 13, {
          baseColor: "#f5c47c",
          litColor: "#fcf0d4",
          shadeColor: "#9e5342",
          dabs: 5,
          seed: c
        });
      }
      // Savanna Table-Mountain Mesas
      ctx.fillStyle = "#66362c";
      ctx.beginPath();
      ctx.moveTo(0, H * 0.48);
      ctx.lineTo(W * 0.14, H * 0.35);
      ctx.lineTo(W * 0.34, H * 0.35);
      ctx.lineTo(W * 0.42, H * 0.46);
      ctx.lineTo(W * 0.66, H * 0.36);
      ctx.lineTo(W * 0.86, H * 0.36);
      ctx.lineTo(W, H * 0.48);
      ctx.closePath();
      ctx.fill();
    },

    renderLayer2(rc) {
      const { ctx, W, H, time } = rc;
      const horizonY = H * 0.48;
      // Flat-Top Acacia Silhouettes & Overgrown Mossy Ruin Arches
      for (const tx of [W * 0.13, W * 0.87]) {
        const sway = Math.sin(time * 1.6 + tx) * 1.6;
        ctx.strokeStyle = "#3b231d";
        ctx.lineWidth = 3.2;
        ctx.beginPath();
        ctx.moveTo(tx, horizonY);
        ctx.quadraticCurveTo(tx + sway, horizonY - 20, tx - 4 + sway, horizonY - 32);
        ctx.stroke();
        drawGouacheCluster(ctx, tx + sway, horizonY - 34, 24, 7, {
          baseColor: "#3e6644",
          litColor: "#8fc97c",
          shadeColor: "#243b2c",
          dabs: 5,
          seed: tx
        });
      }
      for (let i = 0; i < 6; i += 1) {
        const px = W * (0.2 + i * 0.12);
        const ph = 34 + (i % 2) * 10;
        drawTexturedBevelPanel(ctx, px - 7, horizonY - ph, 14, ph, {
          baseColor: "#8c7a6b",
          textureId: "watercolor_paper",
          radius: 2,
          rivets: false
        });
      }
    },

    renderLayer3(rc) {
      const { ctx, W, H, time, dt, vfx } = rc;
      drawVolumetricLightShafts(ctx, W, H, time, { count: 4, color: "#fae69e", alpha: 0.16 });
      if (Math.random() < dt * (rc.isPreview ? 6 : 12)) {
        vfx.spawnWeather(W, H, Math.random() < 0.55 ? "leaves" : "fireflies", 1);
      }
    },

    renderLayer4(rc) {
      const { ctx, W, H } = rc;
      const st = ctxState();
      const rimY = H * 0.49;
      // Star-Lit Stone Champion Podium
      drawTexturedBevelPanel(ctx, W * 0.5 - 36, rimY - 12, 72, 22, {
        baseColor: "#cfc3b4",
        litColor: "#fcf4dc",
        textureId: "watercolor_paper",
        radius: 4,
        rivets: false
      });
      if (!rc.isPreview && st.topLeaderName && ctx.__hiDpiQueue) {
        ctx.__hiDpiQueue.push({
          kind: "callout",
          x: W * 0.5,
          y: rimY - 1,
          text: `#1 ${st.topLeaderName}`,
          color: "#fae69e",
          scale: 0.85,
          pill: true
        });
      }
      rc.addLight(W * 0.5, rimY - 12, 58, "#fae69e", 0.52, 0.06);
    },

    renderLayer5(rc) {
      const { ctx, glowCtx, W, H, time } = rc;
      const turfY = H * 0.51;
      const grass = ctx.createLinearGradient(0, turfY, 0, H);
      grass.addColorStop(0, "#75b868");
      grass.addColorStop(1, "#3b6e49");
      ctx.fillStyle = grass;
      ctx.fillRect(0, turfY, W, H - turfY);

      // Sun-Baked Gouache Sandstone Battle Ring
      ctx.fillStyle = "#e3be86";
      ctx.strokeStyle = "#8c653e";
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.ellipse(W * 0.5, H * 0.66, W * 0.39, H * 0.11, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      const oasisY = H * 0.79;
      drawCausticLiquid(ctx, glowCtx, W * 0.1, oasisY, W * 0.8, 24, 1, "#a8f2ff", "#387ca8", time);
    },

    renderLayer6(rc) {
      const { W, H, time } = rc;
      const st = ctxState();
      const oasisY = H * 0.79;
      const px = W * 0.28 + st.lunge * 0.35;
      const ex = W * 0.73 + st.enemyShake * 0.12;
      rc.drawScanlineReflection(oasisY, 22, 0.24, 1.3, (rCtx) => {
        drawPainterlyCompanion(rCtx, px + 18, oasisY - 14, 1.1, st.myWildlife, time, false, false);
        drawPainterlyCompanion(rCtx, ex, oasisY - 16, 1.4, "guardian", time, true, false);
      });
    },

    renderLayer7(rc) {
      const { ctx, glowCtx, W, H, time } = rc;
      const st = ctxState();
      const px = W * 0.28 + st.lunge * 0.35;
      const py = H * 0.63 + Math.sin(time * 3.5) * 2;

      drawArticulatedAvatar(ctx, glowCtx, {
        x: px - 28,
        y: py + 10,
        scale: 1.25,
        color: "#f29f4b",
        pose: st.streak >= 2 ? "cheer" : "idle",
        anim: time,
        label: rc.isPreview ? "" : st.myLabel
      });

      drawPainterlyCompanion(ctx, px + 18, py + 4, 1.55, st.myWildlife, time, false, false);

      if (st.streak > 0) {
        const chargeR = 20 + Math.min(14, st.streak * 3);
        const haloCol = st.streak >= 3 ? "#fae69e" : "#78d8ff";
        ctx.strokeStyle = hexAlpha(haloCol, 0.72);
        ctx.lineWidth = 1.6;
        ctx.setLineDash([4, 4]);
        ctx.beginPath();
        ctx.ellipse(px + 18, py + 4, chargeR, chargeR * 0.62, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);
        rc.addLight(px + 18, py + 4, chargeR * 1.7, haloCol, 0.54, 0.08);
      }

      const ex = W * 0.73 + st.enemyShake * 0.12;
      const ey = H * 0.6 + Math.cos(time * 3.2) * 3.5;
      drawPainterlyCompanion(ctx, ex, ey, 2.25, "guardian", time * 0.85, true, st.enemyFlashing);
      rc.addLight(ex, ey, 68, "#ff9b42", 0.5, 0.08);

      // Elemental Harmony Charge Beam
      if (st.firing || st.streak >= 2) {
        const beamW = st.firing ? 9 + Math.min(6, st.streak * 2) : 3.5;
        const x0 = px + 32;
        const x1 = ex - 24;
        const col = st.firing ? st.beamColor : "#fae69e";
        ctx.save();
        ctx.strokeStyle = lerpHex(col, "#fcf4dc", 0.3);
        ctx.lineWidth = beamW;
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.moveTo(x0, py + 2);
        ctx.quadraticCurveTo((x0 + x1) * 0.5, (py + ey) * 0.5 + Math.sin(time * 16) * 5, x1, ey);
        ctx.stroke();
        if (st.firing) {
          ctx.strokeStyle = "#fcf4dc";
          ctx.lineWidth = beamW * 0.4;
          ctx.stroke();
        }
        ctx.restore();
        if (glowCtx) {
          glowCtx.strokeStyle = hexAlpha(col, 0.6);
          glowCtx.lineWidth = beamW * 1.8;
          glowCtx.beginPath();
          glowCtx.moveTo(x0, py + 2);
          glowCtx.lineTo(x1, ey);
          glowCtx.stroke();
        }
        rc.addLight((x0 + x1) * 0.5, (py + ey) * 0.5, 92, col, st.firing ? 0.88 : 0.45, 0.12);
      }

      for (let idx = 0; idx < st.allyCount; idx += 1) {
        const ax = 66 + idx * 56;
        const ay = H * 0.88;
        drawPainterlyCompanion(ctx, ax, ay, 0.95, WILDLIFE_SPRITES[(idx + 1) % WILDLIFE_SPRITES.length], time + idx, false, false);
      }

      if (rc.isPreview) return;

      drawBevelBar(
        ctx,
        W * 0.16,
        10,
        W * 0.68,
        18,
        st.rivalHp / st.rivalMax,
        "#ffb84d",
        "#b55314",
        `${st.rivalName} - ${st.rivalHp}/${st.rivalMax} HP (WAVE ${st.wave})`
      );
    },

    renderLayer8(rc) {
      const { ctx, W, H, time } = rc;
      // Wind-rippled painterly savanna foreground grass blades + foliage
      drawForegroundFrame(ctx, W, H, time, "ferns");
      ctx.save();
      ctx.strokeStyle = "#243b2c";
      ctx.lineWidth = 2.2;
      ctx.lineCap = "round";
      const sway = Math.sin(time * 2.4) * 5;
      for (let g = 0; g < 12; g += 1) {
        const gx = 16 + g * 38;
        ctx.beginPath();
        ctx.moveTo(gx, H);
        ctx.quadraticCurveTo(gx + sway * 0.6, H - 10, gx + sway, H - 18 - (g % 3) * 4);
        ctx.stroke();
      }
      ctx.restore();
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
