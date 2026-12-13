// Arena 3: Crystal Cavern Gold Rush (mp_gold_rush)
// Bioluminescent crystal mine with lantern light shafts, sparkling ore veins & animated minecarts.
// Phase 2 (3.0s): Tap 1 of 3 iron-bound chests for gold showers, 2x/3x multipliers, Ward, or Steal 15%.
// Strictly ZERO Unicode emojis and ZERO SVG elements anywhere in this file.

import {
  OffscreenBackdropCache,
  ParticlePool,
  createSpring,
  drawVolumetricLightShafts
} from "../mp-canvas.js";
import { mpSprites } from "../mp-sprites.js";

export function createGoldRushArena({ controlsEl, audio, loop, initialState, me }) {
  mpSprites.preloadArena("mp_gold_rush");

  const cache = new OffscreenBackdropCache();
  const particles = new ParticlePool(260);
  const chestDropSpring = createSpring(-120, 210, 16);

  let state = initialState;
  let actionActive = false;
  let actionPicked = false;
  let pickedIndex = -1;
  let onActionComplete = null;
  let autoPickTimer = null;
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

    audio?.playChestCreak?.();
    loop.triggerHitStop(45);
    loop.triggerShake(0, 1, 8, 180);

    const { width, height } = loop.getSize();
    const cx = width * (0.24 + idx * 0.26);
    const cy = height * 0.46;
    particles.burst(cx, cy, 28, {
      colors: ["#facc15", "#fef08a", "#22d3ee"],
      kind: "coin",
      speedMin: 80,
      speedMax: 260,
      gravity: 280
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
      chestDropSpring.snap(-140);
      chestDropSpring.setTarget(0);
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
      particles.update(dt);
      sparkleTimer -= dt;
      if (sparkleTimer <= 0) {
        sparkleTimer = 0.14;
        particles.spawn({
          x: Math.random() * w,
          y: Math.random() * h * 0.65,
          vx: 0,
          vy: -12,
          life: 1.1,
          size: 3.5,
          color: Math.random() > 0.5 ? "#22d3ee" : "#facc15",
          kind: "spark"
        });
      }
    },

    render(ctx, w, h, t) {
      // Cached Bioluminescent Cavern Backdrop
      const cave = cache.getLayer("gold_cave", w, h, (bCtx, bw, bh) => {
        const g = bCtx.createLinearGradient(0, 0, 0, bh);
        g.addColorStop(0, "#070b1e");
        g.addColorStop(0.6, "#101a3a");
        g.addColorStop(1, "#1e140c");
        bCtx.fillStyle = g;
        bCtx.fillRect(0, 0, bw, bh);

        // Stalactites & Crystal Veins
        bCtx.fillStyle = "#18254a";
        for (let i = 0; i < 12; i += 1) {
          const sx = i * (bw / 11);
          const sh = 42 + ((i * 29) % 55);
          bCtx.beginPath();
          bCtx.moveTo(sx - 24, 0);
          bCtx.lineTo(sx + 24, 0);
          bCtx.lineTo(sx, sh);
          bCtx.closePath();
          bCtx.fill();
        }
        // Glowing Crystal Clusters
        bCtx.fillStyle = "#06b6d4";
        bCtx.fillRect(bw * 0.08, bh * 0.42, 16, 44);
        bCtx.fillRect(bw * 0.88, bh * 0.36, 18, 52);

        // Minecart Steel Rails
        bCtx.fillStyle = "#475569";
        bCtx.fillRect(0, bh * 0.78, bw, 6);
        bCtx.fillStyle = "#78350f";
        for (let x = 0; x < bw; x += 28) {
          bCtx.fillRect(x, bh * 0.79, 10, 12);
        }
      });
      ctx.drawImage(cave, 0, 0);

      drawVolumetricLightShafts(ctx, w, h, t, { count: 3, color: "rgba(34, 211, 238, 0.09)" });

      // Player Minecart + Companion
      const players = state?.players || [];
      const myLogin = String(me?.login_id || "").toLowerCase();
      const myP = players.find((p) => p.login_id.toLowerCase() === myLogin) || players[0];
      const cartX = w * 0.5 + Math.sin(t * 1.4) * (w * 0.16);
      const cartY = h * 0.72 + Math.sin(t * 6) * 2;
      if (myP) {
        mpSprites.drawSprite(ctx, mpSprites.getCompanionAsset(myP.pet_id), cartX, cartY - 26, 48, 48);
      }
      mpSprites.drawSprite(ctx, "minecart_gold", cartX, cartY, 74, 52, { fallbackKey: "minecart_gold" });

      // 3 Interactive Iron-Bound Chests during Phase 2
      if (actionActive || actionPicked) {
        for (let i = 0; i < 3; i += 1) {
          const cx = w * (0.24 + i * 0.26);
          const cy = h * 0.44 + chestDropSpring.value + Math.sin(t * 4 + i) * 4;
          const isOpen = actionPicked && pickedIndex === i;
          const chestKey = isOpen ? "treasure_chest_open" : "chest";
          mpSprites.drawSprite(ctx, chestKey, cx, cy, 86, 76, {
            fallbackKey: isOpen ? "treasure_chest_open" : "treasure_chest_closed",
            squashX: isOpen ? 1.18 : 1,
            squashY: isOpen ? 0.88 : 1
          });

          ctx.fillStyle = "#fef08a";
          ctx.font = "900 13px Orbitron, sans-serif";
          ctx.textAlign = "center";
          ctx.fillText(`CHEST #${i + 1}`, cx, cy + 54);
        }
      }

      // Active Multiplier / Ward Badges
      if (myP && (myP.multiplier > 1 || myP.has_ward)) {
        ctx.fillStyle = "rgba(8, 15, 36, 0.85)";
        ctx.fillRect(14, 14, 210, 32);
        ctx.strokeStyle = "#facc15";
        ctx.strokeRect(14, 14, 210, 32);
        ctx.fillStyle = "#fef08a";
        ctx.font = "900 12px Orbitron, sans-serif";
        ctx.textAlign = "left";
        const tags = [];
        if (myP.multiplier > 1) tags.push(`${myP.multiplier}X NEXT`);
        if (myP.has_ward) tags.push("WARD ACTIVE");
        ctx.fillText(tags.join(" | "), 24, 34);
      }

      particles.render(ctx);
    },

    destroy() {
      if (autoPickTimer) clearTimeout(autoPickTimer);
      cache.clear();
    }
  };
}
