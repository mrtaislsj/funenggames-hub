// Arena 3: Crystal Cavern Gold Rush (mp_gold_rush) — `pixel32` 32-Bit Arcade Pixel-Art Pass
// 5-Layer Shimmering Subterranean Gem Mine: multi-layered amethyst, emerald, and gold crystal veins
// with additive bloom, animated pixel miners swinging pickaxes at glowing boulders on every correct answer,
// cascading gold nuggets into minecarts, and lantern-lit cavern parallax.
// Strictly ZERO Unicode emojis and ZERO SVG elements anywhere in this file.

import {
  createSpring,
  drawBayerBackdrop,
  drawPixelSprite,
  drawVolumetricLightShafts
} from "../mp-canvas.js";
import { mpSprites } from "../mp-sprites.js";

export function createGoldRushArena({ controlsEl, audio, loop, initialState, me }) {
  mpSprites.preloadArena("mp_gold_rush");

  const chestDropSpring = createSpring(-120, 210, 16);

  let state = initialState;
  let actionActive = false;
  let actionPicked = false;
  let pickedIndex = -1;
  let onActionComplete = null;
  let autoPickTimer = null;
  let minerSwingUntil = 0;
  let sparkleTimer = 0;

  function renderControls() {
    controlsEl.innerHTML = "";
    if (!actionActive || actionPicked) return;

    for (let i = 0; i < 3; i += 1) {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "mp-action-btn gold";
      btn.textContent = `CRACK CHEST #${i + 1}`;
      btn.addEventListener("click", () => pickChest(i));
      controlsEl.appendChild(btn);
    }
  }

  function pickChest(idx) {
    if (!actionActive || actionPicked) return;
    actionPicked = true;
    pickedIndex = idx;
    if (autoPickTimer) clearTimeout(autoPickTimer);

    minerSwingUntil = performance.now() + 700;
    audio?.playChestCreak?.();
    loop.triggerHitStop(45);
    loop.triggerShake(0, 1, 9, 190);
    loop.zoomPunch?.(0.04);

    const { width, height } = loop.getSize();
    const cx = width * (0.24 + idx * 0.26);
    const cy = height * 0.44;
    loop.vfx?.burstPixelDebris(cx, cy, 30, {
      colors: ["#facc15", "#fef08a", "#34d399", "#c084fc"],
      speed: 310
    });
    // Cascading gold nuggets arcing into the central minecart
    loop.vfx?.burstPixelDebris(width * 0.5, height * 0.66, 18, {
      colors: ["#facc15", "#d97706", "#fef08a"],
      speed: 220
    });
    audio?.playCoinCascade?.(5);

    renderControls();
    setTimeout(() => {
      actionActive = false;
      controlsEl.innerHTML = "";
      onActionComplete?.({ chest_index: idx });
    }, 450);
  }

  return {
    updateState(nextState) {
      const prevEvt = state?.arena?.recent_events?.[0]?.ms || 0;
      const nextEvt = nextState?.arena?.recent_events?.[0];
      if (nextEvt && nextEvt.ms !== prevEvt && nextEvt.kind === "minecart_steal") {
        audio?.playStealAlarm?.();
      }
      state = nextState;
    },

    startActionWindow(_info, doneCb) {
      onActionComplete = doneCb;
      actionActive = true;
      actionPicked = false;
      pickedIndex = -1;
      minerSwingUntil = performance.now() + 1100;
      chestDropSpring.snap(-140);
      chestDropSpring.setTarget(0);

      // Pickaxe strike burst on glowing crystal boulder!
      audio?.play?.("pickaxe_clink");
      const { width, height } = loop.getSize();
      loop.vfx?.burstPixelDebris(width * 0.26, height * 0.64, 18, {
        colors: ["#facc15", "#c084fc", "#34d399"],
        speed: 240
      });

      renderControls();

      if (autoPickTimer) clearTimeout(autoPickTimer);
      autoPickTimer = setTimeout(() => {
        if (!actionPicked) pickChest(Math.floor(Math.random() * 3));
      }, 3000);
    },

    handlePointerDown(nx) {
      if (!actionActive || actionPicked) return;
      if (nx < 0.37) pickChest(0);
      else if (nx > 0.63) pickChest(2);
      else pickChest(1);
    },

    update(dt, _t, w, h) {
      chestDropSpring.update(dt);
      sparkleTimer -= dt;
      if (sparkleTimer <= 0) {
        sparkleTimer = 0.16;
        loop.vfx?.spawnAmbientEmber(Math.random() * w, h * (0.25 + Math.random() * 0.55), {
          color: ["#facc15", "#c084fc", "#34d399"][Math.floor(Math.random() * 3)],
          vy: -22,
          size: 2.5
        });
      }
    },

    render(ctx, w, h, t) {
      const f2 = Math.floor(t * 4.2) % 2;

      // LAYER 0: 32-Bit Ordered Bayer Dither Subterranean Cavern Backdrop
      drawBayerBackdrop(ctx, w, h, ["#070919", "#131636", "#231d47", "#1c1510"]);

      // LAYER 1: Lantern-Lit Cavern Parallax & Stalactite Silhouettes
      ctx.fillStyle = "#090a14";
      for (let i = 0; i < 13; i += 1) {
        const sx = i * (w / 12);
        const sh = 32 + ((i * 29) % 52);
        ctx.beginPath();
        ctx.moveTo(sx - 22, 0);
        ctx.lineTo(sx + 22, 0);
        ctx.lineTo(sx, sh);
        ctx.closePath();
        ctx.fill();
      }

      // Swinging Warm Cavern Lanterns with Additive Bloom Pools
      for (let l = 0; l < 3; l += 1) {
        const lx = w * (0.18 + l * 0.32) + Math.sin(t * 2.1 + l) * 6;
        const ly = h * 0.17;
        ctx.strokeStyle = "#475569";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(lx, 0);
        ctx.lineTo(lx, ly);
        ctx.stroke();
        ctx.fillStyle = "#78350f";
        ctx.fillRect(Math.round(lx - 7), Math.round(ly), 14, 16);
        ctx.fillStyle = "#fef08a";
        ctx.fillRect(Math.round(lx - 4), Math.round(ly + 3), 8, 10);
        loop.addLightHalo?.(lx, ly + 8, 95, "#f59e0b", 0.45);
      }

      drawVolumetricLightShafts(ctx, w, h, t, { count: 3, color: "rgba(250, 204, 21, 0.08)" });

      // LAYER 2: Multi-Layered Amethyst, Emerald & Gold Crystal Veins + Timber Rails
      ctx.fillStyle = "#292524";
      ctx.fillRect(0, Math.round(h * 0.75), w, Math.round(h * 0.25));
      ctx.fillStyle = "#64748b";
      ctx.fillRect(0, Math.round(h * 0.77), w, 5);
      ctx.fillStyle = "#78350f";
      for (let x = 0; x < w; x += 26) {
        ctx.fillRect(x, Math.round(h * 0.78), 10, 10);
      }

      const veins = [
        { sprite: "crystal_amethyst", x: w * 0.11, y: h * 0.68, col: "#c084fc", sc: 4.2 },
        { sprite: "crystal_gold", x: w * 0.29, y: h * 0.69, col: "#facc15", sc: 4.8 },
        { sprite: "crystal_emerald", x: w * 0.87, y: h * 0.68, col: "#34d399", sc: 4.4 },
        { sprite: "crystal_amethyst", x: w * 0.72, y: h * 0.7, col: "#a855f7", sc: 3.8 }
      ];
      for (const v of veins) {
        drawPixelSprite(ctx, v.sprite, 0, v.x, v.y, v.sc, false);
        loop.addLightHalo?.(v.x, v.y, 72, v.col, 0.52);
      }

      // LAYER 3: Animated Pixel Miners Swinging Pickaxes, Gold-Filled Minecart & 3 Iron Chests
      const players = state?.players || [];
      const myLogin = String(me?.login_id || "").toLowerCase();
      const myP = players.find((p) => p.login_id.toLowerCase() === myLogin) || players[0];

      const isSwinging = performance.now() < minerSwingUntil;
      const swingFrame = isSwinging ? Math.floor(t * 14) % 2 : f2;
      drawPixelSprite(ctx, "pixel_miner", swingFrame, w * 0.21, h * 0.69, 4.4, false);

      // Teammate / Rival Miners along Cavern Floor
      const extraMiners = Math.min(5, Math.max(1, players.length - 1));
      for (let m = 0; m < extraMiners; m += 1) {
        const mx = w * (0.76 + (m % 2) * 0.09) - m * 24;
        drawPixelSprite(ctx, "pixel_miner", (f2 + m) % 2, mx, h * 0.7, 3.3, true);
      }

      // Rattling Gold-Filled 32-Bit Minecart
      const cartX = w * 0.5 + Math.sin(t * 1.4) * (w * 0.13);
      const cartY = h * 0.71 + Math.abs(Math.sin(t * 9)) * 2;
      drawPixelSprite(ctx, "minecart", f2, cartX, cartY, 4.6, false);
      loop.addLightHalo?.(cartX, cartY - 12, 65, "#facc15", 0.45);

      // 3 Interactive Iron-Bound Chests during Phase 2
      if (actionActive || actionPicked) {
        for (let i = 0; i < 3; i += 1) {
          const cx = w * (0.24 + i * 0.26);
          const cy = h * 0.43 + chestDropSpring.value + Math.sin(t * 4 + i) * 4;
          const isOpen = actionPicked && pickedIndex === i;
          drawPixelSprite(ctx, "treasure_chest", isOpen ? 1 : 0, cx, cy, isOpen ? 4.8 : 4.3, false);
          loop.addLightHalo?.(cx, cy, isOpen ? 95 : 55, "#facc15", isOpen ? 0.85 : 0.42);

          ctx.fillStyle = "#fef08a";
          ctx.font = "900 13px Orbitron, sans-serif";
          ctx.textAlign = "center";
          ctx.fillText(`CHEST #${i + 1}`, cx, cy + 46);
        }
      }

      // Active Multiplier / Ward Badges
      if (myP && (myP.multiplier > 1 || myP.has_ward)) {
        ctx.fillStyle = "rgba(8, 15, 36, 0.88)";
        ctx.fillRect(14, 14, 210, 30);
        ctx.strokeStyle = "#facc15";
        ctx.strokeRect(14, 14, 210, 30);
        ctx.fillStyle = "#fef08a";
        ctx.font = "900 12px Orbitron, sans-serif";
        ctx.textAlign = "left";
        const tags = [];
        if (myP.multiplier > 1) tags.push(`${myP.multiplier}X NEXT`);
        if (myP.has_ward) tags.push("WARD ACTIVE");
        ctx.fillText(tags.join(" | "), 24, 33);
      }
    },

    destroy() {
      if (autoPickTimer) clearTimeout(autoPickTimer);
    }
  };
}
