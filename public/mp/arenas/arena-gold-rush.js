// Arena 3: Crystal Cavern Gold Rush (mp_gold_rush) — 10-Layer NEON_HYPER_ARCADE Overhaul
// Deep indigo crystal cavern packed with pulsing faceted amethyst/emerald/sapphire/gold clusters,
// warm swinging lantern pools, articulated miners cracking gold-veined boulders, overflowing nugget carts.
// Strictly ZERO Unicode emojis, ZERO SVG elements, ZERO aliased pixel mixing, ZERO pure #000000/#FFFFFF.

import {
  createSpring,
  drawVolumetricLightShafts
} from "../mp-canvas.js?v=7";
import {
  drawArticulatedAvatar,
  drawCausticLiquid,
  drawForegroundFrame,
  drawNativePipelineDome,
  drawTexturedBevelPanel,
  hexAlpha,
  lerpHex
} from "../../live/live-stage.js?v=7";
import { mpSprites } from "../mp-sprites.js";

function drawFacetedCrystalCluster(ctx, glowCtx, cx, cy, sc, color, time) {
  const hi = lerpHex(color, "#fdf6e2", 0.5);
  const pulse = 1 + Math.sin(time * 4.2 + cx * 0.05) * 0.05;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(sc * pulse, sc * pulse);
  const shards = [
    [-7, 4, -10, -11, -4, -15, -1, 4],
    [-2, 5, -3, -18, 3, -21, 4, 5],
    [3, 4, 6, -12, 11, -8, 8, 4]
  ];
  shards.forEach((pts, idx) => {
    const g = ctx.createLinearGradient(pts[2], pts[3], pts[6], pts[7]);
    g.addColorStop(0, hi);
    g.addColorStop(0.5, color);
    g.addColorStop(1, lerpHex(color, "#110d2b", 0.48));
    ctx.fillStyle = g;
    ctx.strokeStyle = hi;
    ctx.lineWidth = 0.9;
    ctx.beginPath();
    ctx.moveTo(pts[0], pts[1]);
    ctx.lineTo(pts[2], pts[3]);
    ctx.lineTo(pts[4], pts[5]);
    ctx.lineTo(pts[6], pts[7]);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    void idx;
  });
  ctx.restore();
  if (glowCtx) {
    glowCtx.fillStyle = hexAlpha(color, 0.42);
    glowCtx.beginPath();
    glowCtx.arc(cx, cy - 6 * sc, 16 * sc, 0, Math.PI * 2);
    glowCtx.fill();
  }
}

function drawNuggetCart(ctx, glowCtx, cx, cy, sc, time) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(sc, sc);
  // Overflowing golden crystal nuggets
  for (let n = -2; n <= 2; n += 1) {
    ctx.fillStyle = n % 2 === 0 ? "#fad02c" : "#ffe885";
    ctx.beginPath();
    ctx.arc(n * 4.5, -8 + Math.abs(n), 4.2, 0, Math.PI * 2);
    ctx.fill();
  }
  // Chrome & Neon Ore Hopper
  drawTexturedBevelPanel(ctx, -16, -7, 32, 15, {
    baseColor: "#28365e",
    litColor: "#9bf8ff",
    textureId: "neon_circuit",
    radius: 3
  });
  for (const wx of [-10, 10]) {
    ctx.save();
    ctx.translate(wx, 9);
    ctx.rotate(time * 5);
    ctx.fillStyle = "#4d618f";
    ctx.strokeStyle = "#fad02c";
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.arc(0, 0, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }
  ctx.restore();
  if (glowCtx) {
    glowCtx.fillStyle = "rgba(250, 208, 44, 0.36)";
    glowCtx.beginPath();
    glowCtx.arc(cx, cy - 6 * sc, 18 * sc, 0, Math.PI * 2);
    glowCtx.fill();
  }
}

function drawHoloChest(ctx, glowCtx, cx, cy, sc, isOpen) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(sc, sc);
  drawTexturedBevelPanel(ctx, -13, -6, 26, 16, {
    baseColor: "#6b3e1e",
    litColor: "#fad02c",
    radius: 3
  });
  drawTexturedBevelPanel(ctx, -14, isOpen ? -18 : -12, 28, 7, {
    baseColor: "#c98a2c",
    litColor: "#fdf6e2",
    radius: 3
  });
  if (isOpen) {
    ctx.fillStyle = "#fdf6e2";
    ctx.fillRect(-10, -11, 20, 5);
  }
  ctx.restore();
  if (glowCtx) {
    glowCtx.fillStyle = isOpen ? "rgba(250, 208, 44, 0.65)" : "rgba(250, 208, 44, 0.28)";
    glowCtx.beginPath();
    glowCtx.arc(cx, cy, 18 * sc, 0, Math.PI * 2);
    glowCtx.fill();
  }
}

function drawGoldRushLayers(ctxState) {
  return {
    pipeline: "NEON_HYPER_ARCADE",

    renderLayer0(rc) {
      const { ctx, W, H, tension, time } = rc;
      rc.setAmbient("#0e0b24", 0.3);
      drawNativePipelineDome(ctx, W, H, "NEON_HYPER_ARCADE", ["#09081c", "#18133d", "#2c1f63"], tension, time);
    },

    renderLayer1(rc) {
      const { ctx, W, H, time } = rc;
      const drift = Math.sin(time * 0.2) * 4;
      ctx.fillStyle = "#171338";
      ctx.beginPath();
      ctx.moveTo(0, H * 0.6);
      ctx.lineTo(W * 0.24 + drift, H * 0.36);
      ctx.lineTo(W * 0.52, H * 0.5);
      ctx.lineTo(W * 0.78 - drift, H * 0.34);
      ctx.lineTo(W, H * 0.56);
      ctx.lineTo(W, H);
      ctx.lineTo(0, H);
      ctx.closePath();
      ctx.fill();
    },

    renderLayer2(rc) {
      const { ctx, W, H } = rc;
      for (const px of [W * 0.15, W * 0.48, W * 0.82]) {
        drawTexturedBevelPanel(ctx, px - 14, 0, 28, H * 0.72, {
          baseColor: "#1d1942",
          textureId: "neon_circuit",
          radius: 0
        });
      }
      // Faceted Cavern Roof Stalactites
      ctx.fillStyle = "#221c4d";
      for (let i = 0; i < 11; i += 1) {
        const sx = i * (W / 10.5) + 12;
        const sh = 20 + ((i * 19) % 30);
        ctx.beginPath();
        ctx.moveTo(sx - 11, 0);
        ctx.lineTo(sx + 11, 0);
        ctx.lineTo(sx, sh);
        ctx.closePath();
        ctx.fill();
      }
    },

    renderLayer3(rc) {
      const { ctx, W, H, time, dt, vfx } = rc;
      drawVolumetricLightShafts(ctx, W, H, time, { count: 3, color: "#fad02c", alpha: 0.13 });
      if (Math.random() < dt * (rc.isPreview ? 7 : 14)) {
        vfx.spawnWeather(W, H, "spores", 1);
      }
    },

    renderLayer4(rc) {
      const { ctx, glowCtx, W, H, time } = rc;
      // Swinging Warm Cavern Lanterns
      for (let l = 0; l < 3; l += 1) {
        const lx = W * (0.2 + l * 0.3) + Math.sin(time * 2.1 + l) * 6;
        const ly = H * 0.18;
        ctx.strokeStyle = "#5c6f9e";
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(W * (0.2 + l * 0.3), 0);
        ctx.lineTo(lx, ly);
        ctx.stroke();

        ctx.fillStyle = "#fad02c";
        ctx.beginPath();
        ctx.arc(lx, ly + 5, 5, 0, Math.PI * 2);
        ctx.fill();
        if (glowCtx) {
          glowCtx.fillStyle = "rgba(255, 184, 77, 0.45)";
          glowCtx.beginPath();
          glowCtx.arc(lx, ly + 5, 14, 0, Math.PI * 2);
          glowCtx.fill();
        }
        rc.addLight(lx, ly + 6, 88, "#ffb84d", 0.78, 0.1);
      }
    },

    renderLayer5(rc) {
      const { ctx, glowCtx, W, H, time } = rc;
      const floorY = H * 0.71;
      drawTexturedBevelPanel(ctx, 0, floorY, W, 28, {
        baseColor: "#212045",
        litColor: "#6372a6",
        radius: 0
      });
      // Gleaming Chrome Minecart Rail
      ctx.strokeStyle = "#9bf8ff";
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(0, floorY + 3);
      ctx.lineTo(W, floorY + 3);
      ctx.stroke();

      const poolY = H * 0.79;
      drawCausticLiquid(ctx, glowCtx, 0, poolY, W, H - poolY, 1, "#5ec8f8", "#182c59", time);
    },

    renderLayer6(rc) {
      const { W, H, time } = rc;
      const poolY = H * 0.79;
      const cartX = W * 0.5 + Math.sin(time * 1.4) * (W * 0.12);
      rc.drawScanlineReflection(poolY, 38, 0.28, 1.4, (rCtx) => {
        drawFacetedCrystalCluster(rCtx, null, W * 0.11, poolY - 10, 1.2, "#c56bff", time);
        drawFacetedCrystalCluster(rCtx, null, W * 0.29, poolY - 10, 1.2, "#fad02c", time);
        drawNuggetCart(rCtx, null, cartX, poolY - 14, 1.1, time);
        drawFacetedCrystalCluster(rCtx, null, W * 0.88, poolY - 10, 1.2, "#5be0a6", time);
      });
    },

    renderLayer7(rc) {
      const { ctx, glowCtx, W, H, time } = rc;
      const st = ctxState();

      // Amethyst, Gold, Sapphire & Emerald Crystal Clusters
      const veins = [
        { x: W * 0.1, y: H * 0.7, col: "#c56bff", sc: 1.35 },
        { x: W * 0.29, y: H * 0.7, col: "#fad02c", sc: 1.4 },
        { x: W * 0.72, y: H * 0.7, col: "#14c2e8", sc: 1.15 },
        { x: W * 0.88, y: H * 0.7, col: "#5be0a6", sc: 1.35 }
      ];
      for (const v of veins) {
        drawFacetedCrystalCluster(ctx, glowCtx, v.x, v.y, v.sc, v.col, time);
        rc.addLight(v.x, v.y - 10, 58, v.col, 0.58, 0.08);
      }

      // Articulated Cyber Miners Cracking Gold-Veined Boulders
      drawArticulatedAvatar(ctx, glowCtx, {
        x: W * 0.2,
        y: H * 0.67,
        scale: 1.55,
        color: "#fad02c",
        pose: st.isSwinging ? "cheer" : "idle",
        anim: time * (st.isSwinging ? 2 : 1)
      });

      const extraMiners = Math.min(4, Math.max(1, st.extraMiners));
      for (let m = 0; m < extraMiners; m += 1) {
        drawArticulatedAvatar(ctx, glowCtx, {
          x: W * 0.82 - m * 24,
          y: H * 0.68,
          scale: 1.25,
          color: "#14c2e8",
          anim: time + m
        });
      }

      // Overflowing Nugget Cart
      const cartX = W * 0.5 + Math.sin(time * 1.4) * (W * 0.12);
      const cartY = H * 0.68 + Math.abs(Math.sin(time * 9)) * 1.6;
      drawNuggetCart(ctx, glowCtx, cartX, cartY, 1.3, time);
      rc.addLight(cartX, cartY - 10, 56, "#fad02c", 0.55, 0.08);

      if (rc.isPreview) {
        drawHoloChest(ctx, glowCtx, W * 0.5, H * 0.44, 1.15, Math.floor(time * 2) % 2 === 1);
      } else if (st.showChests) {
        for (let i = 0; i < 3; i += 1) {
          const cx = W * (0.24 + i * 0.26);
          const cy = H * 0.43 + st.chestDrop + Math.sin(time * 4 + i) * 3;
          const isOpen = st.actionPicked && st.pickedIndex === i;
          drawHoloChest(ctx, glowCtx, cx, cy, 1.45, isOpen);
          rc.addLight(cx, cy, isOpen ? 86 : 48, "#fad02c", isOpen ? 0.9 : 0.46, 0.08);
          if (ctx.__hiDpiQueue) {
            ctx.__hiDpiQueue.push({
              kind: "callout",
              x: cx,
              y: cy + 28,
              text: `CHEST #${i + 1}`,
              color: "#fff0a6",
              scale: 0.95,
              pill: true
            });
          }
        }
      }

      if (!rc.isPreview && st.badgeText && ctx.__hiDpiQueue) {
        ctx.__hiDpiQueue.push({
          kind: "callout",
          x: 96,
          y: 22,
          text: st.badgeText,
          color: "#fad02c",
          scale: 0.95,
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

export function createMpGoldRushSceneRenderer() {
  return drawGoldRushLayers(() => ({
    isSwinging: true,
    extraMiners: 2,
    showChests: false,
    chestDrop: 0,
    actionPicked: false,
    pickedIndex: -1,
    badgeText: ""
  }));
}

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
    loop.triggerShake(0, 1, 8, 190);
    loop.zoomPunch?.(0.04);

    const { width, height } = loop.getSize();
    const cx = Math.round(width * (0.24 + idx * 0.26));
    const cy = Math.round(height * 0.44);
    loop.vfx?.burstPixelDebris(cx, cy, 28, {
      colors: ["#ffd54a", "#fff0a6", "#52e085", "#c56bff"],
      speed: 230
    });
    loop.vfx?.burstPixelDebris(Math.round(width * 0.5), Math.round(height * 0.66), 18, {
      colors: ["#ffd54a", "#d99b16", "#fff0a6"],
      speed: 180
    });
    audio?.playCoinCascade?.(5);

    renderControls();
    setTimeout(() => {
      actionActive = false;
      controlsEl.innerHTML = "";
      onActionComplete?.({ chest_index: idx });
    }, 450);
  }

  const layers = drawGoldRushLayers(() => {
    const players = state?.players || [];
    const myLogin = String(me?.login_id || "").toLowerCase();
    const myP = players.find((p) => p.login_id.toLowerCase() === myLogin) || players[0];
    const tags = [];
    if (myP?.multiplier > 1) tags.push(`${myP.multiplier}X NEXT`);
    if (myP?.has_ward) tags.push("WARD ACTIVE");
    return {
      isSwinging: performance.now() < minerSwingUntil,
      extraMiners: Math.max(1, players.length - 1),
      showChests: actionActive || actionPicked,
      chestDrop: chestDropSpring.value,
      actionPicked,
      pickedIndex,
      badgeText: tags.join(" | ")
    };
  });

  return {
    ...layers,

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
      chestDropSpring.snap(-110);
      chestDropSpring.setTarget(0);

      audio?.play?.("pickaxe_clink");
      const { width, height } = loop.getSize();
      loop.vfx?.burstPixelDebris(Math.round(width * 0.24), Math.round(height * 0.64), 16, {
        colors: ["#ffd54a", "#c56bff", "#52e085"],
        speed: 195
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

    update(dt) {
      chestDropSpring.update(dt);
    },

    destroy() {
      if (autoPickTimer) clearTimeout(autoPickTimer);
    }
  };
}
