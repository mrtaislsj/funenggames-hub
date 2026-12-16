// Arena 2: Skyway & Circuit Grand Prix (mp_grand_prix) — `neon_volumetric` 2.5D Neon Bloom Pass
// 5-Layer Elevated Neon-and-Asphalt Skyway Circuit above Twilight Clouds: sleek anti-gravity racing pods
// representing each player in the room, glowing boost pads, speed-line particles, turbo flame surges
// on fast correct answers, and a checkered laser finish arch.
// Strictly ZERO Unicode emojis and ZERO SVG elements anywhere in this file.

import {
  OffscreenBackdropCache,
  createSpring,
  drawVolumetricLightShafts
} from "../mp-canvas.js";
import { mpSprites } from "../mp-sprites.js";

const POD_PALETTE = [
  { hull: "#f43f5e", trim: "#fef08a", thruster: "#38bdf8" },
  { hull: "#38bdf8", trim: "#e0f2fe", thruster: "#facc15" },
  { hull: "#a855f7", trim: "#f3e8ff", thruster: "#22d3ee" },
  { hull: "#10b981", trim: "#d1fae5", thruster: "#fde047" },
  { hull: "#f97316", trim: "#ffedd5", thruster: "#38bdf8" }
];

function drawAntiGravityPod(ctx, loop, x, y, scale, palette, turboFlame = 0, label = "") {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);

  // Contact hover shadow
  ctx.fillStyle = "rgba(0, 0, 0, 0.42)";
  ctx.beginPath();
  ctx.ellipse(0, 18, 28, 8, 0, 0, Math.PI * 2);
  ctx.fill();

  // Twin Rear Plasma Thruster Cones
  const flameLen = 18 + turboFlame * 26;
  for (const tx of [-13, 13]) {
    const fg = ctx.createLinearGradient(tx, 10, tx, 10 + flameLen);
    fg.addColorStop(0, "#ffffff");
    fg.addColorStop(0.4, palette.thruster);
    fg.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = fg;
    ctx.beginPath();
    ctx.moveTo(tx - 6, 10);
    ctx.lineTo(tx + 6, 10);
    ctx.lineTo(tx, 10 + flameLen);
    ctx.closePath();
    ctx.fill();
  }

  // Sleek Swept-Wing Anti-Gravity Pod Chassis
  const hg = ctx.createLinearGradient(0, -24, 0, 14);
  hg.addColorStop(0, palette.trim);
  hg.addColorStop(0.35, palette.hull);
  hg.addColorStop(1, "#0f172a");
  ctx.fillStyle = hg;
  ctx.strokeStyle = palette.trim;
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.moveTo(0, -26);
  ctx.lineTo(28, 8);
  ctx.lineTo(18, 14);
  ctx.lineTo(-18, 14);
  ctx.lineTo(-28, 8);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Specular Canopy Visor
  ctx.fillStyle = "#082f49";
  ctx.strokeStyle = "#67e8f9";
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(0, -15);
  ctx.lineTo(9, 2);
  ctx.lineTo(-9, 2);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.restore();
  loop.addLightHalo?.(x, y + 12 * scale, (26 + turboFlame * 22) * scale, palette.thruster, 0.58 + turboFlame * 0.25);

  if (label) {
    ctx.save();
    ctx.font = "800 10.5px Orbitron, sans-serif";
    ctx.textAlign = "center";
    ctx.fillStyle = "#e2e8f0";
    ctx.fillText(label.slice(0, 12), x, y - 28 * scale);
    ctx.restore();
  }
}

export function createGrandPrixArena({ controlsEl, audio, loop, initialState, me }) {
  mpSprites.preloadArena("mp_grand_prix");

  const cache = new OffscreenBackdropCache();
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
    loop.vfx?.burstSparks(width * (0.25 + targetLane * 0.25), height * 0.78, 26, {
      color: "#22d3ee",
      color2: "#facc15",
      speed: 420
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
  window.addEventListener("keydown", onKeyDown);

  return {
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
      if (Math.abs(dx) > 28) {
        setLane(targetLane + (dx > 0 ? 1 : -1));
      }
    },

    update(dt, _t, w, h) {
      laneSpring.update(dt);
      turboSurge = Math.max(0, turboSurge - dt * 0.9);
      trackScroll = (trackScroll + dt * 380 * speedMul) % 64;

      // High-speed neon speed-line particles along track edges
      if (Math.random() < dt * (14 * speedMul)) {
        const leftSide = Math.random() < 0.5;
        loop.vfx?.burstSparks(leftSide ? w * 0.12 : w * 0.88, h * 0.42, 1, {
          color: leftSide ? "#22d3ee" : "#ec4899",
          speed: 360 * speedMul,
          angle: leftSide ? Math.PI * 0.68 : Math.PI * 0.32,
          spread: 0.14,
          gravity: 0,
          maxLife: 0.35
        });
      }

      if (actionActive) {
        const playerLaneFloat = laneSpring.value;
        for (const obj of trackObjects) {
          obj.yNorm += dt * 0.45 * speedMul;
          if (!obj.hit && obj.yNorm > 0.68 && obj.yNorm < 0.82 && Math.abs(obj.lane - playerLaneFloat) < 0.42) {
            obj.hit = true;
            const ox = w * (0.25 + obj.lane * 0.25);
            const oy = h * 0.74;
            if (obj.kind === "turbo") {
              padsHit += 1;
              turboSurge = 1.1;
              audio?.playTurboSweep?.();
              loop.vfx?.burstSparks(ox, oy, 20, { color: "#facc15", color2: "#22d3ee", speed: 340 });
              loop.vfx?.spawnHitsplat(ox, oy - 26, "+TURBO", "#0284c7");
            } else {
              cleanRun = false;
              audio?.playWrong?.();
              loop.triggerShake(1, 0, 9, 170);
              loop.triggerChromatic?.(0.65);
              loop.vfx?.spawnHitsplat(ox, oy - 26, "BUMP!", "#dc2626");
            }
          }
        }
      }
    },

    render(ctx, w, h, t) {
      const horizonY = h * 0.36;

      // LAYER 0 & 1: Cached Twilight Cloudscape, Synth Sun & Futuristic Skyline
      const skyLayer = cache.getLayer("prix_sky_v2", w, h, (bCtx, bw, bh) => {
        const g = bCtx.createLinearGradient(0, 0, 0, bh);
        g.addColorStop(0, "#07051a");
        g.addColorStop(0.28, "#2e1065");
        g.addColorStop(0.38, "#db2777");
        g.addColorStop(0.5, "#090d1f");
        g.addColorStop(1, "#030712");
        bCtx.fillStyle = g;
        bCtx.fillRect(0, 0, bw, bh);

        // Glowing Horizon Sun Disc
        const sunG = bCtx.createLinearGradient(0, bh * 0.14, 0, bh * 0.37);
        sunG.addColorStop(0, "#fef08a");
        sunG.addColorStop(1, "#ec4899");
        bCtx.fillStyle = sunG;
        bCtx.beginPath();
        bCtx.arc(bw * 0.5, bh * 0.33, bh * 0.14, Math.PI, 0);
        bCtx.fill();

        // Twilight Clouds & Elevated Skyline Silhouette
        bCtx.fillStyle = "rgba(244, 114, 182, 0.16)";
        for (let c = 0; c < 7; c += 1) {
          bCtx.beginPath();
          bCtx.ellipse(bw * (0.1 + c * 0.14), bh * 0.25 + (c % 2) * 12, 58, 14, 0, 0, Math.PI * 2);
          bCtx.fill();
        }
        bCtx.fillStyle = "#0b1126";
        for (let i = 0; i < 18; i += 1) {
          const bx = i * (bw / 17);
          const barH = 26 + ((i * 37) % 68);
          bCtx.fillRect(bx, bh * 0.36 - barH, bw / 19, barH);
        }
      });
      ctx.drawImage(skyLayer, 0, 0);
      loop.addLightHalo?.(w * 0.5, horizonY - 8, 140, "#ec4899", 0.42);
      drawVolumetricLightShafts(ctx, w, h, t, { count: 3, color: "rgba(34, 211, 238, 0.09)" });

      // LAYER 2: Elevated Neon-and-Asphalt 3-Lane Skyway Circuit & Checkered Laser Finish Arch
      ctx.save();
      const roadG = ctx.createLinearGradient(0, horizonY, 0, h);
      roadG.addColorStop(0, "#0f172a");
      roadG.addColorStop(1, "#090d1a");
      ctx.fillStyle = roadG;
      ctx.beginPath();
      ctx.moveTo(w * 0.3, horizonY);
      ctx.lineTo(w * 0.7, horizonY);
      ctx.lineTo(w * 0.94, h);
      ctx.lineTo(w * 0.06, h);
      ctx.closePath();
      ctx.fill();

      // Neon Rim Rails
      ctx.strokeStyle = "#22d3ee";
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.moveTo(w * 0.3, horizonY);
      ctx.lineTo(w * 0.06, h);
      ctx.moveTo(w * 0.7, horizonY);
      ctx.lineTo(w * 0.94, h);
      ctx.stroke();

      // Checkered Laser Finish Arch Spanning Track Horizon
      const archY = horizonY + 18;
      ctx.strokeStyle = "#22d3ee";
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(w * 0.27, archY + 34);
      ctx.lineTo(w * 0.29, archY - 26);
      ctx.lineTo(w * 0.71, archY - 26);
      ctx.lineTo(w * 0.73, archY + 34);
      ctx.stroke();

      const checks = 12;
      const spanW = (w * 0.42) / checks;
      for (let c = 0; c < checks; c += 1) {
        ctx.fillStyle = (c + Math.floor(t * 6)) % 2 === 0 ? "#fef08a" : "#0ea5e9";
        ctx.fillRect(w * 0.29 + c * spanW, archY - 26, spanW - 1, 9);
      }
      loop.addLightHalo?.(w * 0.5, archY - 22, 95, "#22d3ee", 0.48);

      // Scrolling Luminous Lane Dividers
      ctx.strokeStyle = "rgba(250, 204, 21, 0.65)";
      ctx.lineWidth = 2.4;
      ctx.setLineDash([18, 18]);
      ctx.lineDashOffset = -trackScroll;
      ctx.beginPath();
      ctx.moveTo(w * 0.433, horizonY);
      ctx.lineTo(w * 0.35, h);
      ctx.moveTo(w * 0.566, horizonY);
      ctx.lineTo(w * 0.65, h);
      ctx.stroke();
      ctx.restore();

      // Track Glowing Boost Pads & Laser Barrier Hazards
      for (const obj of trackObjects) {
        if (obj.yNorm < 0 || obj.yNorm > 1.05 || obj.hit) continue;
        const depth = Math.max(0.15, obj.yNorm);
        const laneRatio = (obj.lane - 1) * 0.25 * (0.4 + depth * 0.6);
        const ox = w * (0.5 + laneRatio);
        const oy = horizonY + depth * (h - horizonY);
        const sz = 16 + depth * 28;
        if (obj.kind === "turbo") {
          ctx.fillStyle = "#22d3ee";
          ctx.strokeStyle = "#fef08a";
          ctx.lineWidth = 2;
          ctx.fillRect(ox - sz, oy - sz * 0.38, sz * 2, sz * 0.76);
          ctx.strokeRect(ox - sz, oy - sz * 0.38, sz * 2, sz * 0.76);
          loop.addLightHalo?.(ox, oy, sz * 1.6, "#22d3ee", 0.55);
        } else {
          ctx.fillStyle = "#ef4444";
          ctx.strokeStyle = "#fef08a";
          ctx.lineWidth = 2;
          ctx.fillRect(ox - sz * 0.8, oy - sz * 0.45, sz * 1.6, sz * 0.9);
          ctx.strokeRect(ox - sz * 0.8, oy - sz * 0.45, sz * 1.6, sz * 0.9);
          loop.addLightHalo?.(ox, oy, sz * 1.3, "#ef4444", 0.48);
        }
      }

      // LAYER 3: Sleek Anti-Gravity Racing Pods for Room Players
      const players = state?.players || [];
      const myLogin = String(me?.login_id || "").toLowerCase();
      const myP = players.find((p) => p.login_id.toLowerCase() === myLogin);
      const myProg = Number(myP?.progress_value) || 0;
      const rivals = players.filter((p) => p.login_id.toLowerCase() !== myLogin).slice(0, 8);

      rivals.forEach((rv, i) => {
        const diff = (Number(rv.progress_value) || 0) - myProg;
        const ry = Math.max(horizonY + 26, Math.min(h * 0.86, h * 0.6 - diff * 0.35));
        const depth = (ry - horizonY) / (h - horizonY);
        const laneOffset = ((i % 3) - 1) * 0.22 * (0.4 + depth * 0.6);
        const rx = w * (0.5 + laneOffset);
        const podScale = 0.5 + depth * 0.52;
        drawAntiGravityPod(
          ctx,
          loop,
          rx,
          ry,
          podScale,
          POD_PALETTE[(i + 1) % POD_PALETTE.length],
          0.2,
          rv.display_name || ""
        );
      });

      // Local Player Anti-Gravity Pod + Turbo Flame Surge
      const px = w * (0.25 + laneSpring.value * 0.25);
      const py = h * 0.77 + (nitroUsed ? Math.sin(t * 28) * 2 : Math.sin(t * 7) * 1.5);
      drawAntiGravityPod(
        ctx,
        loop,
        px,
        py,
        1.12,
        POD_PALETTE[0],
        Math.max(nitroUsed ? 1 : 0.25, turboSurge),
        myP?.display_name || "YOU"
      );

      if (actionActive) {
        const rem = Math.max(0, (actionDeadlineMs - performance.now()) / 1000).toFixed(1);
        ctx.fillStyle = "#fef08a";
        ctx.font = "900 14px Orbitron, sans-serif";
        ctx.textAlign = "center";
        ctx.fillText(`STEER & NITRO! ${rem}s`, w / 2, 26);
      }
    },

    destroy() {
      if (finishTimer) clearTimeout(finishTimer);
      window.removeEventListener("keydown", onKeyDown);
      cache.clear();
    }
  };
}
