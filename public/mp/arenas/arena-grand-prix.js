// Arena 2: Skyway & Circuit Grand Prix (mp_grand_prix) — HD-2D 10-Layer 32-Bit Pixel-Art Overhaul
// Twilight Neon Skyway Circuit: Bayer synth-dusk sky + pixel scanline sun, parallax megacity skyline
// with twinkling amber/cyan pixel windows, cloud sea, sweeping searchlights, cheering grandstand wave,
// tiled wet-asphalt 3-lane perspective skyway with scanline pod reflections, 6-frame anti-gravity
// racing pods with dynamic thruster light pools, turbo boost pads, and overhead steel truss gantry.
// Strictly ZERO Unicode emojis, ZERO SVG elements, and ZERO pure #000000 / #FFFFFF lazy shading.

import {
  BIOME_PALETTES,
  createSpring,
  drawBayerBackdrop,
  drawDitheredShadow,
  drawPixelCallout,
  drawPixelCrowdWave,
  drawPixelGear,
  drawPixelSprite,
  drawVolumetricLightShafts,
  fillTiledRect
} from "../mp-canvas.js?v=4";
import { drawPixelCloudBank } from "../../live/live-pixel-atlas.js?v=4";
import { drawForegroundFrame } from "../../live/live-stage.js?v=4";
import { mpSprites } from "../mp-sprites.js";

const POD_SPRITES = ["racing_pod", "racing_pod_blue", "racing_pod", "racing_pod_blue"];
const POD_LIGHTS = ["#ff598c", "#5ce1ff", "#ffd54a", "#52e085", "#ff9b42"];

function drawPixelPod(ctx, rc, x, y, scaleInt, spriteKey, flameLevel, glowColor, label, f6) {
  const ix = Math.round(x);
  const iy = Math.round(y);
  drawDitheredShadow(ctx, ix, iy + 11 * scaleInt, 14 * scaleInt, 4 * scaleInt);

  // Twin rear pixel plasma thruster plumes
  const plumeH = Math.max(4, Math.round((6 + flameLevel * 10) * scaleInt * 0.55));
  for (const ox of [-5 * scaleInt, 5 * scaleInt]) {
    ctx.fillStyle = glowColor;
    ctx.fillRect(ix + ox - 2, iy + 5 * scaleInt, 4, plumeH);
    ctx.fillStyle = "#fdf6e2";
    ctx.fillRect(ix + ox - 1, iy + 5 * scaleInt, 2, Math.max(2, Math.round(plumeH * 0.5)));
  }

  drawPixelSprite(ctx, spriteKey, f6, ix, iy, scaleInt, false);
  rc.addLight(ix, iy + 6 * scaleInt, 28 + flameLevel * 22, glowColor, 0.56 + flameLevel * 0.22, 0.1);

  if (label) {
    drawPixelCallout(ctx, ix, iy - 12 * scaleInt, label.slice(0, 11), "#fdf6e2", 0.85);
  }
}

const SKYWAY_SKY = ["#0c0921", "#26124d", "#6e1d5c", "#c93b76"];

function drawGrandPrixLayers(ctxState) {
  return {
    renderLayer0(rc) {
      const { ctx, W, H, tension } = rc;
      rc.setAmbient("#110a26", 0.25);
      drawBayerBackdrop(ctx, W, H, SKYWAY_SKY, tension);

      // Pixelated Synthwave Horizon Sun with horizontal dither scan-stripes
      const sunX = Math.round(W * 0.5);
      const sunY = Math.round(H * 0.34);
      const r = 34;
      for (let dy = -r; dy <= 4; dy += 2) {
        if (dy > -10 && Math.abs(dy) % 4 === 0) continue;
        const span = Math.round(Math.sqrt(Math.max(0, r * r - dy * dy)));
        ctx.fillStyle = dy < -16 ? "#fff0a6" : dy < -4 ? "#ff9b42" : "#e8488a";
        ctx.fillRect(sunX - span, sunY + dy, span * 2, 2);
      }
      rc.addLight(sunX, sunY - 8, 96, "#ff598c", 0.52, 0.04);
    },

    renderLayer1(rc) {
      const { ctx, W, H, time } = rc;
      drawPixelCloudBank(ctx, W, Math.round(H * 0.24), time, "#f5a3c8", "#7a3478", "#3b1b54", 5);

      // Distant Megacity Skyline Towers with lit amber/cyan pixel window grids
      const horizonY = Math.round(H * 0.38);
      for (let i = 0; i < 14; i += 1) {
        const bw = 24 + (i % 3) * 8;
        const bh = 22 + ((i * 19) % 44);
        const bx = Math.round(i * (W / 13.4) - 6);
        const by = horizonY - bh;
        fillTiledRect(ctx, "corrugated_hangar", bx, by, bw, bh, {
          topTrim: "#5e4385",
          borderInk: true
        });
        for (let wy = by + 5; wy < horizonY - 4; wy += 6) {
          for (let wx = bx + 4; wx < bx + bw - 4; wx += 5) {
            if ((wx + wy + i) % 3 !== 0) {
              ctx.fillStyle = (wx + i) % 2 === 0 ? "#ffd54a" : "#5ce1ff";
              ctx.fillRect(wx, wy, 2, 3);
            }
          }
        }
      }
    },

    renderLayer2(rc) {
      const { ctx, W, H } = rc;
      const horizonY = Math.round(H * 0.38);
      // Mid-far elevated monorail viaduct & suspension cable pylons
      fillTiledRect(ctx, "riveted_steel", 0, horizonY - 6, W, 8, {
        topTrim: "#6be2ff",
        borderInk: true
      });
      for (const px of [Math.round(W * 0.16), Math.round(W * 0.84)]) {
        fillTiledRect(ctx, "riveted_steel", px - 8, horizonY - 38, 16, 38, {
          topTrim: "#8ca3c4",
          borderInk: true
        });
        ctx.fillStyle = "#ff598c";
        ctx.fillRect(px - 2, horizonY - 42, 4, 4);
      }
    },

    renderLayer3(rc) {
      const { ctx, W, H, time, dt, vfx } = rc;
      const st = ctxState();
      drawVolumetricLightShafts(ctx, W, H, time, { count: 3, color: "#5ce1ff", alpha: 0.13 });
      if (Math.random() < dt * (rc.isPreview ? 4 : 10 * st.speedMul)) {
        vfx.spawnSpeedLines(W, H, -1, 2, "#5ce1ff");
      }
    },

    renderLayer4(rc) {
      const { ctx, W, H, time } = rc;
      const horizonY = Math.round(H * 0.38);
      // Skyway Grandstand Crowd Waves flanking the track entry
      drawPixelCrowdWave(ctx, 8, horizonY + 8, Math.round(W * 0.2), 10, time, true, "#5ce1ff");
      drawPixelCrowdWave(ctx, Math.round(W * 0.78), horizonY + 8, Math.round(W * 0.2), 10, time + 0.5, true, "#ff598c");

      // Rotating holographic telemetry gears on finish gantry towers
      drawPixelGear(ctx, Math.round(W * 0.26), horizonY - 14, 9, 8, time * 1.8, "#6be2ff", "#24304d");
      drawPixelGear(ctx, Math.round(W * 0.74), horizonY - 14, 9, 8, -time * 1.8, "#ff598c", "#24304d");

      // Checkered Neon Finish Gantry Arch
      fillTiledRect(ctx, "riveted_steel", Math.round(W * 0.27), horizonY - 22, Math.round(W * 0.46), 12, {
        topTrim: "#8cf2ff",
        borderInk: true
      });
      const checks = 14;
      const cellW = Math.floor((W * 0.44) / checks);
      const startX = Math.round(W * 0.28);
      for (let c = 0; c < checks; c += 1) {
        ctx.fillStyle = (c + Math.floor(time * 7)) % 2 === 0 ? "#ffd54a" : "#1c284d";
        ctx.fillRect(startX + c * cellW, horizonY - 19, cellW - 1, 6);
      }
      rc.addLight(Math.round(W * 0.5), horizonY - 16, 72, "#5ce1ff", 0.52, 0.08);
    },

    renderLayer5(rc) {
      const { ctx, W, H } = rc;
      const st = ctxState();
      const horizonY = Math.round(H * 0.38);
      const roadH = H - horizonY;

      // Pixel-stepped 3-lane perspective wet-asphalt & vault-tile skyway deck
      const bandH = 8;
      for (let ry = 0; ry < roadH; ry += bandH) {
        const u = ry / roadH;
        const halfW = Math.round(W * (0.21 + u * 0.26));
        const rx = Math.round(W * 0.5 - halfW);
        const y = horizonY + ry;
        fillTiledRect(ctx, "vault_tile", rx, y, halfW * 2, bandH + 1, {
          bevelTop: false
        });
        // Neon cyan/magenta stepped curb trim
        const scrollBit = Math.floor((ry + st.trackScroll) / 12) % 2 === 0;
        ctx.fillStyle = scrollBit ? "#5ce1ff" : "#ff598c";
        ctx.fillRect(rx - 3, y, 4, bandH);
        ctx.fillRect(rx + halfW * 2 - 1, y, 4, bandH);

        // Scrolling golden lane divider dashes
        if (Math.floor((ry + st.trackScroll) / 14) % 2 === 0) {
          const l1 = Math.round(W * 0.5 - halfW * 0.34);
          const l2 = Math.round(W * 0.5 + halfW * 0.34);
          ctx.fillStyle = "#ffd54a";
          ctx.fillRect(l1 - 1, y + 1, 3, bandH - 2);
          ctx.fillRect(l2 - 1, y + 1, 3, bandH - 2);
        }
      }
    },

    renderLayer6(rc) {
      const { W, H, time } = rc;
      const st = ctxState();
      const f6 = Math.floor(time * 9) % 6;
      const reflectY = Math.round(H * 0.79);
      const px = Math.round(W * (0.26 + st.laneValue * 0.24));

      // Scanline-rippled wet-asphalt reflection beneath local racing pod
      rc.drawScanlineReflection(reflectY, 36, 0.24, 1.5, (rCtx) => {
        drawPixelSprite(rCtx, "racing_pod", f6, px, reflectY - 14, 2, false);
      });
    },

    renderLayer7(rc) {
      const { ctx, W, H, time } = rc;
      const st = ctxState();
      const horizonY = Math.round(H * 0.38);
      const f6 = Math.floor(time * 10) % 6;

      // Track Boost Pads & Laser Barrier Hazards
      for (const obj of st.trackObjects) {
        if (obj.yNorm < 0 || obj.yNorm > 1.05 || obj.hit) continue;
        const depth = Math.max(0.15, obj.yNorm);
        const laneRatio = (obj.lane - 1) * 0.24 * (0.42 + depth * 0.58);
        const ox = Math.round(W * (0.5 + laneRatio));
        const oy = Math.round(horizonY + depth * (H - horizonY));
        const hw = Math.round(10 + depth * 16);
        const hh = Math.max(5, Math.round(hw * 0.42));

        if (obj.kind === "turbo") {
          ctx.fillStyle = "#0d0b1c";
          ctx.fillRect(ox - hw - 1, oy - hh - 1, hw * 2 + 2, hh * 2 + 2);
          ctx.fillStyle = "#1c6b94";
          ctx.fillRect(ox - hw, oy - hh, hw * 2, hh * 2);
          ctx.fillStyle = (Math.floor(time * 10) % 2 === 0) ? "#8cf2ff" : "#ffd54a";
          ctx.fillRect(ox - hw + 3, oy - hh + 2, hw * 2 - 6, 3);
          rc.addLight(ox, oy, hw * 1.8, "#5ce1ff", 0.62, 0.1);
        } else {
          ctx.fillStyle = "#0d0b1c";
          ctx.fillRect(ox - hw - 1, oy - hh - 1, hw * 2 + 2, hh * 2 + 2);
          ctx.fillStyle = "#c92a3b";
          ctx.fillRect(ox - hw, oy - hh, hw * 2, hh * 2);
          ctx.fillStyle = "#ffd54a";
          for (let sx = ox - hw + 2; sx < ox + hw - 3; sx += 6) {
            ctx.fillRect(sx, oy - hh + 1, 3, hh * 2 - 2);
          }
          rc.addLight(ox, oy, hw * 1.5, "#ff5964", 0.55, 0.12);
        }
      }

      // Rival Anti-Gravity Racing Pods
      st.rivals.forEach((rv, i) => {
        const diff = (Number(rv.progress_value) || 0) - st.myProg;
        const ry = Math.round(Math.max(horizonY + 22, Math.min(H * 0.85, H * 0.58 - diff * 0.25)));
        const depth = (ry - horizonY) / (H - horizonY);
        const laneOffset = ((i % 3) - 1) * 0.22 * (0.4 + depth * 0.6);
        const rx = Math.round(W * (0.5 + laneOffset));
        const sc = depth > 0.52 ? 2 : 1;
        drawPixelPod(
          ctx,
          rc,
          rx,
          ry,
          sc,
          POD_SPRITES[(i + 1) % POD_SPRITES.length],
          0.25,
          POD_LIGHTS[(i + 1) % POD_LIGHTS.length],
          rc.isPreview ? "" : rv.display_name || "",
          (f6 + i) % 6
        );
      });

      // Local Player Anti-Gravity Racing Pod + Turbo Surge
      const px = Math.round(W * (0.26 + st.laneValue * 0.24));
      const py = Math.round(H * 0.76 + (st.nitroUsed ? Math.sin(time * 26) * 2 : Math.sin(time * 7) * 1.5));
      drawPixelPod(
        ctx,
        rc,
        px,
        py,
        2,
        "racing_pod",
        Math.max(st.nitroUsed ? 1 : 0.3, st.turboSurge),
        "#5ce1ff",
        rc.isPreview ? "" : st.myLabel,
        f6
      );

      if (!rc.isPreview && st.actionActive) {
        const rem = Math.max(0, (st.actionDeadlineMs - performance.now()) / 1000).toFixed(1);
        drawPixelCallout(ctx, Math.round(W * 0.5), 20, `STEER & NITRO! ${rem}S`, "#fff0a6", 1.1);
      }
    },

    renderLayer8(rc) {
      const { ctx, W, H } = rc;
      drawForegroundFrame(ctx, W, H, "#0e0c22");
      // Overhead steel skyway girder beam
      fillTiledRect(ctx, "riveted_steel", 0, 0, W, 10, {
        borderInk: true
      });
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
