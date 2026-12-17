// Arena 2: Skyway & Circuit Grand Prix (mp_grand_prix) — 10-Layer NEON_HYPER_ARCADE Overhaul
// Elevated twilight neon-cloud track over distant megacity skyline, glowing chevron boost pads,
// checkered laser checkpoint arches, leaning chrome hover-karts with plasma flame trails, speed-lines.
// Strictly ZERO Unicode emojis, ZERO SVG elements, ZERO aliased pixel mixing, ZERO pure #000000/#FFFFFF.

import {
  createSpring,
  drawVolumetricLightShafts
} from "../mp-canvas.js?v=5";
import {
  drawForegroundFrame,
  drawNativePipelineDome,
  drawTexturedBevelPanel,
  hexAlpha,
  lerpHex,
  traceRoundRect
} from "../../live/live-stage.js?v=5";
import { mpSprites } from "../mp-sprites.js";

const POD_LIGHTS = ["#ff4d8d", "#14c2e8", "#fad02c", "#5be0a6", "#ff9b42"];

function drawHoverKart(ctx, glowCtx, rc, x, y, sc, lean, flameLevel, glowColor, label, time) {
  ctx.save();
  // Grounded hover shadow
  ctx.fillStyle = "rgba(11, 9, 30, 0.44)";
  ctx.beginPath();
  ctx.ellipse(x, y + 11 * sc, 13 * sc, 4 * sc, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.translate(x, y);
  ctx.rotate(lean);

  // Twin velocity plasma flame ribbons
  const plumeH = (8 + flameLevel * 14) * sc * (0.88 + Math.sin(time * 24) * 0.12);
  for (const ox of [-5.2 * sc, 5.2 * sc]) {
    const fg = ctx.createLinearGradient(ox, 4 * sc, ox, 4 * sc + plumeH);
    fg.addColorStop(0, "#fdf6e2");
    fg.addColorStop(0.45, glowColor);
    fg.addColorStop(1, hexAlpha(glowColor, 0));
    ctx.fillStyle = fg;
    ctx.beginPath();
    ctx.moveTo(ox - 2.4 * sc, 4 * sc);
    ctx.lineTo(ox + 2.4 * sc, 4 * sc);
    ctx.lineTo(ox, 4 * sc + plumeH);
    ctx.closePath();
    ctx.fill();
  }

  // Sleek Chrome-and-Neon Hover-Kart Chassis
  const bodyGrad = ctx.createLinearGradient(-11 * sc, -9 * sc, 11 * sc, 7 * sc);
  bodyGrad.addColorStop(0, "#eef8fc");
  bodyGrad.addColorStop(0.42, lerpHex(glowColor, "#3c4f80", 0.45));
  bodyGrad.addColorStop(1, "#171338");
  ctx.fillStyle = bodyGrad;
  ctx.strokeStyle = glowColor;
  ctx.lineWidth = 1.3;
  ctx.beginPath();
  ctx.moveTo(0, -11 * sc);
  ctx.lineTo(10.5 * sc, 3 * sc);
  ctx.lineTo(7 * sc, 7 * sc);
  ctx.lineTo(-7 * sc, 7 * sc);
  ctx.lineTo(-10.5 * sc, 3 * sc);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Holographic Canopy Visor
  ctx.fillStyle = "#fad02c";
  ctx.beginPath();
  ctx.ellipse(0, -2 * sc, 3.2 * sc, 4.8 * sc, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  if (glowCtx) {
    glowCtx.fillStyle = hexAlpha(glowColor, 0.48);
    glowCtx.beginPath();
    glowCtx.arc(x, y + 4 * sc, 14 * sc, 0, Math.PI * 2);
    glowCtx.fill();
  }
  rc.addLight(x, y + 6 * sc, 28 + flameLevel * 22, glowColor, 0.58 + flameLevel * 0.22, 0.08);

  if (label && !ctx.__isPreview && !ctx.__isReflection && ctx.__hiDpiQueue) {
    ctx.__hiDpiQueue.push({
      kind: "nameplate",
      x,
      y: y - 13 * sc,
      text: label.slice(0, 14),
      textColor: "#fdf6e2",
      borderColor: glowColor,
      row: 0
    });
  }
}

function drawGrandPrixLayers(ctxState) {
  return {
    pipeline: "NEON_HYPER_ARCADE",

    renderLayer0(rc) {
      const { ctx, glowCtx, W, H, tension, time } = rc;
      rc.setAmbient("#110a26", 0.22);
      drawNativePipelineDome(ctx, W, H, "NEON_HYPER_ARCADE", ["#0c0921", "#281352", "#8f226b"], tension, time);

      // Sleek Segmented Synthwave Horizon Sun
      const sunX = W * 0.5;
      const sunY = H * 0.34;
      const sg = ctx.createLinearGradient(sunX, sunY - 36, sunX, sunY + 12);
      sg.addColorStop(0, "#fdf6e2");
      sg.addColorStop(0.5, "#ff9b42");
      sg.addColorStop(1, "#f02e7e");
      ctx.save();
      ctx.beginPath();
      ctx.arc(sunX, sunY, 35, Math.PI, 0);
      ctx.fillStyle = sg;
      ctx.fill();
      ctx.restore();
      if (glowCtx) {
        glowCtx.fillStyle = "rgba(240, 46, 126, 0.42)";
        glowCtx.beginPath();
        glowCtx.arc(sunX, sunY - 6, 48, 0, Math.PI * 2);
        glowCtx.fill();
      }
      rc.addLight(sunX, sunY - 8, 96, "#ff4d8d", 0.52, 0.04);
    },

    renderLayer1(rc) {
      const { ctx, W, H, time } = rc;
      // Neon-Lit Cloud Ribbons & Megacity Skyline Towers
      const horizonY = H * 0.38;
      ctx.fillStyle = "rgba(138, 62, 145, 0.26)";
      for (let c = 0; c < 5; c += 1) {
        const cx = ((c * 108 + time * 12) % (W + 80)) - 40;
        ctx.beginPath();
        ctx.ellipse(cx, H * 0.23 + (c % 2) * 8, 48, 10, 0, 0, Math.PI * 2);
        ctx.fill();
      }

      for (let i = 0; i < 14; i += 1) {
        const bw = 24 + (i % 3) * 8;
        const bh = 24 + ((i * 19) % 46);
        const bx = i * (W / 13.4) - 6;
        const by = horizonY - bh;
        drawTexturedBevelPanel(ctx, bx, by, bw, bh, {
          baseColor: "#18143b",
          litColor: "#48357d",
          textureId: "neon_circuit",
          radius: 2,
          rivets: false
        });
        for (let wy = by + 5; wy < horizonY - 4; wy += 6) {
          for (let wx = bx + 4; wx < bx + bw - 4; wx += 5) {
            if ((Math.floor(wx + wy) + i) % 3 !== 0) {
              ctx.fillStyle = (Math.floor(wx) + i) % 2 === 0 ? "#fad02c" : "#14c2e8";
              ctx.fillRect(wx, wy, 2.2, 2.8);
            }
          }
        }
      }
    },

    renderLayer2(rc) {
      const { ctx, W, H } = rc;
      const horizonY = H * 0.38;
      drawTexturedBevelPanel(ctx, 0, horizonY - 6, W, 8, { baseColor: "#242c5c", litColor: "#9bf8ff", radius: 0 });
      for (const px of [W * 0.16, W * 0.84]) {
        drawTexturedBevelPanel(ctx, px - 8, horizonY - 38, 16, 38, { baseColor: "#232a52", radius: 2 });
      }
    },

    renderLayer3(rc) {
      const { ctx, W, H, time, dt, vfx } = rc;
      const st = ctxState();
      drawVolumetricLightShafts(ctx, W, H, time, { count: 3, color: "#14c2e8", alpha: 0.14 });
      if (Math.random() < dt * (rc.isPreview ? 4 : 10 * st.speedMul)) {
        vfx.spawnSpeedLines(W, H, -1, 2, "#9bf8ff");
      }
    },

    renderLayer4(rc) {
      const { ctx, glowCtx, W, H, time } = rc;
      const horizonY = H * 0.38;
      // Checkered Laser Checkpoint Gate Arch
      drawTexturedBevelPanel(ctx, W * 0.27, horizonY - 22, W * 0.46, 12, {
        baseColor: "#1f2652",
        litColor: "#9bf8ff",
        radius: 3
      });
      const checks = 14;
      const cellW = (W * 0.44) / checks;
      const startX = W * 0.28;
      for (let c = 0; c < checks; c += 1) {
        ctx.fillStyle = (c + Math.floor(time * 7)) % 2 === 0 ? "#fad02c" : "#181d42";
        ctx.fillRect(startX + c * cellW, horizonY - 19, cellW - 1, 6);
      }
      if (glowCtx) {
        glowCtx.strokeStyle = "rgba(20, 194, 232, 0.55)";
        glowCtx.lineWidth = 3;
        glowCtx.strokeRect(W * 0.27, horizonY - 22, W * 0.46, 12);
      }
      rc.addLight(W * 0.5, horizonY - 16, 72, "#14c2e8", 0.54, 0.08);
    },

    renderLayer5(rc) {
      const { ctx, glowCtx, W, H } = rc;
      const st = ctxState();
      const horizonY = H * 0.38;
      const roadH = H - horizonY;
      const topHalf = W * 0.21;
      const botHalf = W * 0.47;

      // Smooth Perspective Glossy Skyway Deck
      const roadGrad = ctx.createLinearGradient(0, horizonY, 0, H);
      roadGrad.addColorStop(0, "#15183b");
      roadGrad.addColorStop(0.5, "#1b214d");
      roadGrad.addColorStop(1, "#101430");
      ctx.fillStyle = roadGrad;
      ctx.beginPath();
      ctx.moveTo(W * 0.5 - topHalf, horizonY);
      ctx.lineTo(W * 0.5 + topHalf, horizonY);
      ctx.lineTo(W * 0.5 + botHalf, H);
      ctx.lineTo(W * 0.5 - botHalf, H);
      ctx.closePath();
      ctx.fill();

      // Glowing Neon Curbs & Perspective Lane Lines
      const drawEdge = (c, lw) => {
        c.beginPath();
        c.moveTo(W * 0.5 - topHalf, horizonY);
        c.lineTo(W * 0.5 - botHalf, H);
        c.moveTo(W * 0.5 + topHalf, horizonY);
        c.lineTo(W * 0.5 + botHalf, H);
        c.lineWidth = lw;
        c.stroke();
      };
      ctx.strokeStyle = "#14c2e8";
      drawEdge(ctx, 2.6);
      if (glowCtx) {
        glowCtx.strokeStyle = "#14c2e8";
        drawEdge(glowCtx, 6);
      }

      // Scrolling Perspective Dashes
      ctx.strokeStyle = "#fad02c";
      ctx.lineWidth = 1.8;
      ctx.setLineDash([10, 10]);
      ctx.lineDashOffset = -st.trackScroll * 1.4;
      for (const frac of [-0.34, 0.34]) {
        ctx.beginPath();
        ctx.moveTo(W * 0.5 + topHalf * frac, horizonY);
        ctx.lineTo(W * 0.5 + botHalf * frac, H);
        ctx.stroke();
      }
      ctx.setLineDash([]);
    },

    renderLayer6(rc) {
      const { W, H, time } = rc;
      const st = ctxState();
      const reflectY = H * 0.79;
      const px = W * (0.26 + st.laneValue * 0.24);
      rc.drawScanlineReflection(reflectY, 34, 0.24, 1.3, (rCtx) => {
        drawHoverKart(rCtx, null, rc, px, reflectY - 14, 1.6, 0, 0.4, "#14c2e8", "", time);
      });
    },

    renderLayer7(rc) {
      const { ctx, glowCtx, W, H, time } = rc;
      const st = ctxState();
      const horizonY = H * 0.38;

      // Glowing Chevron Boost Pads & Plasma Barriers
      for (const obj of st.trackObjects) {
        if (obj.yNorm < 0 || obj.yNorm > 1.05 || obj.hit) continue;
        const depth = Math.max(0.15, obj.yNorm);
        const laneRatio = (obj.lane - 1) * 0.24 * (0.42 + depth * 0.58);
        const ox = W * (0.5 + laneRatio);
        const oy = horizonY + depth * (H - horizonY);
        const hw = 10 + depth * 16;
        const hh = Math.max(5, hw * 0.42);

        if (obj.kind === "turbo") {
          ctx.strokeStyle = "#9bf8ff";
          ctx.lineWidth = 2.2;
          for (let c = -1; c <= 1; c += 1) {
            ctx.beginPath();
            ctx.moveTo(ox - hw * 0.65, oy + c * 3 + 3);
            ctx.lineTo(ox, oy + c * 3 - 2);
            ctx.lineTo(ox + hw * 0.65, oy + c * 3 + 3);
            ctx.stroke();
          }
          rc.addLight(ox, oy, hw * 1.8, "#14c2e8", 0.62, 0.1);
        } else {
          traceRoundRect(ctx, ox - hw, oy - hh, hw * 2, hh * 2, 3);
          ctx.fillStyle = "#d9264e";
          ctx.fill();
          ctx.strokeStyle = "#fad02c";
          ctx.lineWidth = 1.4;
          ctx.stroke();
          rc.addLight(ox, oy, hw * 1.5, "#ff4d8d", 0.55, 0.12);
        }
      }

      // Rival Hover-Karts
      st.rivals.forEach((rv, i) => {
        const diff = (Number(rv.progress_value) || 0) - st.myProg;
        const ry = Math.max(horizonY + 22, Math.min(H * 0.85, H * 0.58 - diff * 0.25));
        const depth = (ry - horizonY) / (H - horizonY);
        const laneOffset = ((i % 3) - 1) * 0.22 * (0.4 + depth * 0.6);
        const rx = W * (0.5 + laneOffset);
        const sc = 0.9 + depth * 0.95;
        drawHoverKart(
          ctx,
          glowCtx,
          rc,
          rx,
          ry,
          sc,
          Math.sin(time * 2 + i) * 0.06,
          0.3,
          POD_LIGHTS[(i + 1) % POD_LIGHTS.length],
          rc.isPreview ? "" : rv.display_name || "",
          time + i
        );
      });

      // Local Player Hover-Kart
      const px = W * (0.26 + st.laneValue * 0.24);
      const py = H * 0.76 + (st.nitroUsed ? Math.sin(time * 26) * 1.8 : Math.sin(time * 7) * 1.4);
      const lean = (st.laneValue - 1) * 0.12;
      drawHoverKart(
        ctx,
        glowCtx,
        rc,
        px,
        py,
        1.85,
        lean,
        Math.max(st.nitroUsed ? 1 : 0.35, st.turboSurge),
        "#14c2e8",
        rc.isPreview ? "" : st.myLabel,
        time
      );

      if (!rc.isPreview && st.actionActive && ctx.__hiDpiQueue) {
        const rem = Math.max(0, (st.actionDeadlineMs - performance.now()) / 1000).toFixed(1);
        ctx.__hiDpiQueue.push({
          kind: "callout",
          x: W * 0.5,
          y: 22,
          text: `STEER & NITRO! ${rem}S`,
          color: "#fad02c",
          scale: 1.1,
          pill: true
        });
      }
    },

    renderLayer8(rc) {
      const { ctx, W, H, time } = rc;
      drawForegroundFrame(ctx, W, H, time, "girders");
    }
  };
}

export function createMpGrandPrixSceneRenderer() {
  return drawGrandPrixLayers(() => {
    const t = typeof performance !== "undefined" ? performance.now() / 1000 : 1;
    return {
      speedMul: 1.35,
      trackScroll: (t * 140) % 56,
      laneValue: 1 + Math.sin(t * 1.4) * 0.72,
      nitroUsed: Math.sin(t * 2) > 0.4,
      turboSurge: 0.75,
      myProg: 40,
      myLabel: "RACER",
      actionActive: false,
      actionDeadlineMs: 0,
      trackObjects: [
        { lane: 0, yNorm: ((t * 0.45) % 0.85) + 0.12, kind: "turbo", hit: false },
        { lane: 2, yNorm: (((t * 0.45) + 0.42) % 0.85) + 0.12, kind: "hazard", hit: false }
      ],
      rivals: [
        { display_name: "APEX", progress_value: 52 },
        { display_name: "NOVA", progress_value: 28 }
      ]
    };
  });
}

export function createGrandPrixArena({ controlsEl, audio, loop, initialState, me }) {
  mpSprites.preloadArena("mp_grand_prix");

  const laneSpring = createSpring(1, 240, 20);

  let state = initialState;
  let targetLane = 1;
  let actionActive = false;
  let actionDeadlineMs = 0;
  let onActionComplete = null;
  let finishTimer = null;
  let padsHit = 0;
  let nitroUsed = false;
  let cleanRun = true;
  let speedMul = 1;
  let turboSurge = 0;
  let trackScroll = 0;
  let touchStartX = null;
  let trackObjects = [];

  function spawnTrackCourse() {
    trackObjects = [];
    for (let i = 0; i < 6; i += 1) {
      const z = 0.22 + i * 0.14;
      const lane = (i * 2 + Math.floor(Math.random() * 3)) % 3;
      const kind = i % 2 === 0 ? "turbo" : "hazard";
      trackObjects.push({ lane, yNorm: -z, kind, hit: false });
    }
  }

  function setLane(next) {
    const clamped = Math.max(0, Math.min(2, next));
    if (clamped !== targetLane) {
      targetLane = clamped;
      laneSpring.setTarget(clamped);
      audio?.playLaneWhoosh?.();
    }
  }

  function triggerNitro() {
    if (!actionActive || nitroUsed) return;
    nitroUsed = true;
    speedMul = 1.95;
    turboSurge = 1.2;
    audio?.playTurboSweep?.();
    loop.triggerShake(0, 1, 6, 180);
    loop.triggerChromatic?.(0.75);
    loop.zoomPunch?.(0.042);
    const { width, height } = loop.getSize();
    loop.vfx?.burstSparks(Math.round(width * (0.26 + targetLane * 0.24)), Math.round(height * 0.78), 24, {
      color: "#5ce1ff",
      color2: "#ffd54a",
      speed: 280
    });
    renderControls();
  }

  function renderControls() {
    controlsEl.innerHTML = "";
    if (!actionActive) return;

    const leftBtn = document.createElement("button");
    leftBtn.type = "button";
    leftBtn.className = "mp-action-btn";
    leftBtn.textContent = "LEFT";
    leftBtn.addEventListener("click", () => setLane(targetLane - 1));

    const centerBtn = document.createElement("button");
    centerBtn.type = "button";
    centerBtn.className = "mp-action-btn";
    centerBtn.textContent = "CENTER";
    centerBtn.addEventListener("click", () => setLane(1));

    const rightBtn = document.createElement("button");
    rightBtn.type = "button";
    rightBtn.className = "mp-action-btn";
    rightBtn.textContent = "RIGHT";
    rightBtn.addEventListener("click", () => setLane(targetLane + 1));

    const nitroBtn = document.createElement("button");
    nitroBtn.type = "button";
    nitroBtn.className = "mp-action-btn gold";
    nitroBtn.disabled = nitroUsed;
    nitroBtn.textContent = nitroUsed ? "NITRO ACTIVE!" : "NITRO BOOST";
    nitroBtn.addEventListener("click", triggerNitro);

    controlsEl.append(leftBtn, centerBtn, rightBtn, nitroBtn);
  }

  const onKeyDown = (e) => {
    if (!actionActive) return;
    if (e.key === "ArrowLeft" || e.key === "a" || e.key === "A") setLane(targetLane - 1);
    else if (e.key === "ArrowRight" || e.key === "d" || e.key === "D") setLane(targetLane + 1);
    else if (e.key === " " || e.key === "ArrowUp") triggerNitro();
  };
  if (typeof window !== "undefined") {
    window.addEventListener("keydown", onKeyDown);
  }

  const layers = drawGrandPrixLayers(() => {
    const players = state?.players || [];
    const myLogin = String(me?.login_id || "").toLowerCase();
    const myP = players.find((p) => p.login_id.toLowerCase() === myLogin);
    const myProg = Number(myP?.progress_value) || 0;
    const rivals = players.filter((p) => p.login_id.toLowerCase() !== myLogin).slice(0, 8);
    return {
      speedMul,
      trackScroll,
      laneValue: laneSpring.value,
      nitroUsed,
      turboSurge,
      myProg,
      myLabel: myP?.display_name || "YOU",
      actionActive,
      actionDeadlineMs,
      trackObjects,
      rivals
    };
  });

  return {
    ...layers,

    updateState(nextState) {
      state = nextState;
    },

    startActionWindow(info, doneCb) {
      onActionComplete = doneCb;
      actionActive = true;
      padsHit = 0;
      nitroUsed = false;
      cleanRun = true;
      const fastAnswer = Number(info?.elapsedMs || 4000) < 4500;
      speedMul = fastAnswer ? 1.6 : 1.4;
      turboSurge = fastAnswer ? 1.0 : 0.55;
      if (fastAnswer) {
        audio?.playTurboSweep?.();
      }
      actionDeadlineMs = performance.now() + 3000;
      spawnTrackCourse();
      renderControls();

      if (finishTimer) clearTimeout(finishTimer);
      finishTimer = setTimeout(() => {
        actionActive = false;
        speedMul = 1;
        controlsEl.innerHTML = "";
        onActionComplete?.({
          pads_hit: padsHit,
          nitro_used: nitroUsed,
          clean_run: cleanRun
        });
      }, 3000);
    },

    handlePointerDown(nx) {
      if (!actionActive) return;
      if (nx < 0.34) setLane(0);
      else if (nx > 0.66) setLane(2);
      else setLane(1);
    },

    handleTouchStart(x) {
      touchStartX = x;
    },
    handleTouchEnd(x) {
      if (touchStartX === null || !actionActive) return;
      const dx = x - touchStartX;
      touchStartX = null;
      if (Math.abs(dx) > 22) {
        setLane(targetLane + (dx > 0 ? 1 : -1));
      }
    },

    update(dt, _t, w, h) {
      laneSpring.update(dt);
      turboSurge = Math.max(0, turboSurge - dt * 0.9);
      trackScroll = (trackScroll + dt * 220 * speedMul) % 56;

      if (actionActive) {
        const playerLaneFloat = laneSpring.value;
        for (const obj of trackObjects) {
          obj.yNorm += dt * 0.45 * speedMul;
          if (!obj.hit && obj.yNorm > 0.68 && obj.yNorm < 0.82 && Math.abs(obj.lane - playerLaneFloat) < 0.42) {
            obj.hit = true;
            const ox = Math.round(w * (0.26 + obj.lane * 0.24));
            const oy = Math.round(h * 0.74);
            if (obj.kind === "turbo") {
              padsHit += 1;
              turboSurge = 1.1;
              audio?.playTurboSweep?.();
              loop.vfx?.burstSparks(ox, oy, 18, { color: "#ffd54a", color2: "#5ce1ff", speed: 240 });
              loop.vfx?.spawnHitsplat(ox, oy - 20, "+TURBO", "#1c7ed6");
            } else {
              cleanRun = false;
              audio?.playWrong?.();
              loop.triggerShake(1, 0, 8, 170);
              loop.triggerChromatic?.(0.65);
              loop.vfx?.spawnHitsplat(ox, oy - 20, "BUMP!", "#c92a3b");
            }
          }
        }
      }
    },

    destroy() {
      if (finishTimer) clearTimeout(finishTimer);
      if (typeof window !== "undefined") {
        window.removeEventListener("keydown", onKeyDown);
      }
    }
  };
}
