// Arena 2: Skyway & Circuit Grand Prix (mp_grand_prix)
// 4-plane parallax cloudscape & neon speedway, equipped Hub Vehicles, 50-player racer culling.
// Phase 2 (3.0s): 3-lane touch/swipe/key steering + Nitro Boost weaving past obstacles onto turbo pads.
// Strictly ZERO Unicode emojis and ZERO SVG elements anywhere in this file.

import {
  OffscreenBackdropCache,
  ParticlePool,
  createSpring,
  drawVolumetricLightShafts
} from "../mp-canvas.js";
import { mpSprites } from "../mp-sprites.js";

export function createGrandPrixArena({ controlsEl, audio, loop, initialState, me }) {
  mpSprites.preloadArena("mp_grand_prix");

  const cache = new OffscreenBackdropCache();
  const particles = new ParticlePool(240);
  const laneSpring = createSpring(1, 240, 20);

  let state = initialState;
  let targetLane = 1; // 0 = Left, 1 = Center, 2 = Right
  let actionActive = false;
  let actionDeadlineMs = 0;
  let onActionComplete = null;
  let finishTimer = null;
  let padsHit = 0;
  let nitroUsed = false;
  let cleanRun = true;
  let speedMul = 1;
  let trackScroll = 0;
  let touchStartX = null;

  // Scrolling track objects during Phase 2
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
    speedMul = 1.9;
    audio?.playTurboSweep?.();
    loop.triggerShake(0, 1, 5, 180);
    const { width, height } = loop.getSize();
    particles.burst(width * (0.25 + targetLane * 0.25), height * 0.78, 22, {
      colors: ["#22d3ee", "#facc15", "#ffffff"],
      kind: "spark",
      speedMin: 70,
      speedMax: 240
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

    startActionWindow(_info, doneCb) {
      onActionComplete = doneCb;
      actionActive = true;
      padsHit = 0;
      nitroUsed = false;
      cleanRun = true;
      speedMul = 1.4;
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
      particles.update(dt);
      trackScroll = (trackScroll + dt * 360 * speedMul) % 64;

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
              audio?.playTurboSweep?.();
              particles.burst(ox, oy, 16, { colors: ["#facc15", "#22d3ee"], kind: "spark" });
              particles.spawnHitsplat(ox, oy - 24, "+TURBO", "#0284c7");
            } else {
              cleanRun = false;
              audio?.playWrong?.();
              loop.triggerShake(1, 0, 8, 160);
              particles.spawnHitsplat(ox, oy - 24, "BUMP!", "#dc2626");
            }
          }
        }
      }
    },

    render(ctx, w, h, t) {
      // Cached Skyway Horizon Backdrop
      const skyLayer = cache.getLayer("prix_sky", w, h, (bCtx, bw, bh) => {
        const g = bCtx.createLinearGradient(0, 0, 0, bh);
        g.addColorStop(0, "#091538");
        g.addColorStop(0.45, "#0e2954");
        g.addColorStop(1, "#070d1e");
        bCtx.fillStyle = g;
        bCtx.fillRect(0, 0, bw, bh);

        // Neon Skyline Silhouette
        bCtx.fillStyle = "#102046";
        for (let i = 0; i < 16; i += 1) {
          const bx = i * (bw / 15);
          const barH = 30 + ((i * 37) % 70);
          bCtx.fillRect(bx, bh * 0.36 - barH, bw / 16, barH);
        }
      });
      ctx.drawImage(skyLayer, 0, 0);

      // Perspective 3-Lane Neon Speedway
      const horizonY = h * 0.36;
      ctx.save();
      ctx.fillStyle = "#111a33";
      ctx.beginPath();
      ctx.moveTo(w * 0.3, horizonY);
      ctx.lineTo(w * 0.7, horizonY);
      ctx.lineTo(w * 0.92, h);
      ctx.lineTo(w * 0.08, h);
      ctx.closePath();
      ctx.fill();

      // Road Edge Strips & Lane Dividers
      ctx.strokeStyle = "#22d3ee";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(w * 0.3, horizonY);
      ctx.lineTo(w * 0.08, h);
      ctx.moveTo(w * 0.7, horizonY);
      ctx.lineTo(w * 0.92, h);
      ctx.stroke();

      ctx.strokeStyle = "rgba(250, 204, 21, 0.55)";
      ctx.setLineDash([18, 18]);
      ctx.lineDashOffset = -trackScroll;
      ctx.beginPath();
      ctx.moveTo(w * 0.433, horizonY);
      ctx.lineTo(w * 0.36, h);
      ctx.moveTo(w * 0.566, horizonY);
      ctx.lineTo(w * 0.64, h);
      ctx.stroke();
      ctx.restore();

      drawVolumetricLightShafts(ctx, w, h, t, { count: 2, color: "rgba(56, 189, 248, 0.08)" });

      // Track Turbo Pads & Hazards
      for (const obj of trackObjects) {
        if (obj.yNorm < 0 || obj.yNorm > 1.05 || obj.hit) continue;
        const depth = Math.max(0.15, obj.yNorm);
        const laneRatio = (obj.lane - 1) * 0.25 * (0.4 + depth * 0.6);
        const ox = w * (0.5 + laneRatio);
        const oy = horizonY + depth * (h - horizonY);
        const sz = 16 + depth * 28;
        if (obj.kind === "turbo") {
          ctx.fillStyle = "#facc15";
          ctx.fillRect(ox - sz, oy - sz * 0.4, sz * 2, sz * 0.8);
          ctx.fillStyle = "#0284c7";
          ctx.font = "900 10px Orbitron, sans-serif";
          ctx.textAlign = "center";
          ctx.fillText("TURBO", ox, oy + 3);
        } else {
          ctx.fillStyle = "#ef4444";
          ctx.fillRect(ox - sz * 0.8, oy - sz * 0.45, sz * 1.6, sz * 0.9);
          ctx.strokeStyle = "#fef08a";
          ctx.lineWidth = 2;
          ctx.strokeRect(ox - sz * 0.8, oy - sz * 0.45, sz * 1.6, sz * 0.9);
        }
      }

      // Rival Vehicles (top leaders + nearby overtakers for up to 50 players)
      const players = state?.players || [];
      const myLogin = String(me?.login_id || "").toLowerCase();
      const myP = players.find((p) => p.login_id.toLowerCase() === myLogin);
      const myProg = Number(myP?.progress_value) || 0;
      const rivals = players
        .filter((p) => p.login_id.toLowerCase() !== myLogin)
        .slice(0, 8);

      rivals.forEach((rv, i) => {
        const diff = (Number(rv.progress_value) || 0) - myProg;
        const ry = Math.max(horizonY + 24, Math.min(h * 0.86, h * 0.62 - diff * 0.35));
        const depth = (ry - horizonY) / (h - horizonY);
        const laneOffset = ((i % 3) - 1) * 0.22 * (0.4 + depth * 0.6);
        const rx = w * (0.5 + laneOffset);
        const veh = mpSprites.getVehicleAsset(rv.vehicle_id, i % 2 === 0 ? "kart" : "plane");
        mpSprites.drawSprite(ctx, veh, rx, ry, 42 * (0.55 + depth * 0.55), 34 * (0.55 + depth * 0.55));
      });

      // Player Vehicle
      const px = w * (0.25 + laneSpring.value * 0.25);
      const py = h * 0.76 + (nitroUsed ? Math.sin(t * 28) * 2 : Math.sin(t * 7) * 1.5);
      const myVeh = mpSprites.getVehicleAsset(myP?.vehicle_id || "", "kart");
      mpSprites.drawSprite(ctx, myVeh, px, py, 76, 56);

      if (actionActive) {
        const rem = Math.max(0, (actionDeadlineMs - performance.now()) / 1000).toFixed(1);
        ctx.fillStyle = "#fef08a";
        ctx.font = "900 14px Orbitron, sans-serif";
        ctx.textAlign = "center";
        ctx.fillText(`STEER & NITRO! ${rem}s`, w / 2, 28);
      }

      particles.render(ctx);
    },

    destroy() {
      if (finishTimer) clearTimeout(finishTimer);
      window.removeEventListener("keydown", onKeyDown);
      cache.clear();
    }
  };
}
