// Arena 3: Crystal Cavern Gold Rush (mp_gold_rush) — HD-2D 10-Layer 32-Bit Pixel-Art Overhaul
// Torchlit Dwarven Treasure Cavern: Bayer cavern dome, subterranean ridges, tiled basalt stalactites
// & granite pillars, swinging warm iron lanterns punching open the ambient darkness lightmap,
// bioluminescent cave spores, caustic underground mineral pool with scanline crystal reflections,
// timber trestle rails, 6-frame pixel miners, rattling gold minecart, and 3 iron-bound chests.
// Strictly ZERO Unicode emojis, ZERO SVG elements, and ZERO pure #000000 / #FFFFFF lazy shading.

import {
  BIOME_PALETTES,
  createSpring,
  drawBayerBackdrop,
  drawDitheredShadow,
  drawPixelCallout,
  drawPixelGear,
  drawPixelMountainRidge,
  drawPixelSprite,
  drawVolumetricLightShafts,
  fillTiledRect
} from "../mp-canvas.js?v=4";
import { drawForegroundFrame } from "../../live/live-stage.js?v=4";
import { mpSprites } from "../mp-sprites.js";

function drawGoldRushLayers(ctxState) {
  return {
    renderLayer0(rc) {
      const { ctx, W, H, tension } = rc;
      rc.setAmbient("#100d24", 0.34);
      drawBayerBackdrop(ctx, W, H, BIOME_PALETTES.crystal_cavern.sky, tension);
    },

    renderLayer1(rc) {
      const { ctx, W, H, time } = rc;
      const drift = Math.round(Math.sin(time * 0.18) * 4);
      drawPixelMountainRidge(ctx, W, Math.round(H * 0.56), 54, 3.1, "#181433", "#2b2354", drift);
      drawPixelMountainRidge(ctx, W, Math.round(H * 0.65), 36, 4.8, "#131029", "#241d45", -drift);
    },

    renderLayer2(rc) {
      const { ctx, W, H } = rc;
      // Distant cavern support pillars & pixel-stepped roof stalactites
      for (const px of [Math.round(W * 0.15), Math.round(W * 0.48), Math.round(W * 0.82)]) {
        fillTiledRect(ctx, "volcanic_basalt", px - 14, 0, 28, Math.round(H * 0.72), {
          borderInk: true
        });
        fillTiledRect(ctx, "dark_timber", px - 16, Math.round(H * 0.28), 32, 8, {
          topTrim: "#8c5a32",
          borderInk: true
        });
      }

      for (let i = 0; i < 12; i += 1) {
        const sx = Math.round(i * (W / 11.2));
        const sh = 18 + ((i * 19) % 28);
        for (let step = 0; step < sh; step += 4) {
          const wStep = Math.max(4, Math.round((1 - step / sh) * 20));
          ctx.fillStyle = step < 8 ? "#1c1738" : "#2c2452";
          ctx.fillRect(sx - Math.floor(wStep * 0.5), step, wStep, 4);
        }
      }
    },

    renderLayer3(rc) {
      const { ctx, W, H, time, dt, vfx } = rc;
      drawVolumetricLightShafts(ctx, W, H, time, { count: 3, color: "#ffd54a", alpha: 0.12 });
      if (Math.random() < dt * (rc.isPreview ? 7 : 14)) {
        vfx.spawnWeather(W, H, "spores", 1);
      }
    },

    renderLayer4(rc) {
      const { ctx, W, H, time } = rc;
      // Dwarven mine-hoist gear wheels & underground waterfall trickle
      drawPixelGear(ctx, Math.round(W * 0.15), Math.round(H * 0.22), 14, 8, time * 1.1, "#d9a441", "#3e4663");
      drawPixelGear(ctx, Math.round(W * 0.82), Math.round(H * 0.22), 12, 8, -time * 1.3, "#d9a441", "#3e4663");

      fillTiledRect(ctx, "caustic_water", Math.round(W * 0.63), Math.round(H * 0.32), 12, Math.round(H * 0.44), {
        frame: Math.floor(time * 6) % 6
      });

      // Swinging Warm Cavern Iron Lanterns punching open the darkness lightmap
      for (let l = 0; l < 3; l += 1) {
        const lx = Math.round(W * (0.2 + l * 0.3) + Math.sin(time * 2.1 + l) * 5);
        const ly = Math.round(H * 0.18);
        ctx.fillStyle = "#3e4663";
        ctx.fillRect(lx - 1, 0, 2, ly);
        ctx.fillStyle = "#0d0b1c";
        ctx.fillRect(lx - 6, ly, 12, 14);
        ctx.fillStyle = "#7a4419";
        ctx.fillRect(lx - 5, ly + 1, 10, 12);
        ctx.fillStyle = (Math.floor(time * 7) + l) % 2 === 0 ? "#fff0a6" : "#ffa842";
        ctx.fillRect(lx - 3, ly + 3, 6, 8);
        rc.addLight(lx, ly + 7, 88, "#ffb84d", 0.78, 0.12);
      }
    },

    renderLayer5(rc) {
      const { ctx, W, H, time } = rc;
      const floorY = Math.round(H * 0.71);
      // Granite cobble cavern floor + dark timber rail ties + riveted iron minecart rail
      fillTiledRect(ctx, "granite_cobble", 0, floorY, W, 28, {
        topTrim: "#78738f",
        borderInk: true
      });
      for (let x = 6; x < W; x += 22) {
        fillTiledRect(ctx, "dark_timber", x, floorY + 4, 10, 8, { topTrim: "#8c5a32", borderInk: true });
      }
      fillTiledRect(ctx, "riveted_steel", 0, floorY + 2, W, 4, {
        topTrim: "#b8c7d9",
        borderInk: true
      });

      // Shimmering subterranean mineral water pool along front cavern rim
      const poolY = Math.round(H * 0.79);
      fillTiledRect(ctx, "caustic_water", 0, poolY, W, H - poolY, {
        frame: Math.floor(time * 6) % 6,
        topTrim: "#8cf2ff",
        borderInk: true
      });
    },

    renderLayer6(rc) {
      const { ctx, W, H, time } = rc;
      const st = ctxState();
      const floorY = Math.round(H * 0.72);
      const poolY = Math.round(H * 0.79);
      const f6 = Math.floor(time * 7) % 6;
      const cartX = Math.round(W * 0.5 + Math.sin(time * 1.4) * (W * 0.12));

      // Scanline-rippled mineral-pool reflection of crystal clusters & gold minecart
      rc.drawScanlineReflection(poolY, 42, 0.28, 1.6, (rCtx) => {
        drawPixelSprite(rCtx, "crystal_amethyst", f6, Math.round(W * 0.11), poolY - 18, 3, false);
        drawPixelSprite(rCtx, "crystal_gold", f6, Math.round(W * 0.29), poolY - 18, 3, false);
        drawPixelSprite(rCtx, "minecart", f6, cartX, poolY - 18, 3, false);
        drawPixelSprite(rCtx, "crystal_emerald", f6, Math.round(W * 0.87), poolY - 18, 3, false);
      });

      drawDitheredShadow(ctx, Math.round(W * 0.21), floorY + 2, 28, 7);
      drawDitheredShadow(ctx, cartX, floorY + 3, 42, 8);
      if (st.showChests) {
        for (let i = 0; i < 3; i += 1) {
          drawDitheredShadow(ctx, Math.round(W * (0.24 + i * 0.26)), floorY - 2, 30, 7);
        }
      }
    },

    renderLayer7(rc) {
      const { ctx, W, H, time } = rc;
      const st = ctxState();
      const f6 = Math.floor(time * 8) % 6;

      // Multi-frame Amethyst, Gold & Emerald Crystal Veins with luminous lightmap pools
      const veins = [
        { sprite: "crystal_amethyst", x: Math.round(W * 0.1), y: Math.round(H * 0.66), col: "#c56bff", sc: 3 },
        { sprite: "crystal_gold", x: Math.round(W * 0.29), y: Math.round(H * 0.67), col: "#ffd54a", sc: 3 },
        { sprite: "crystal_amethyst", x: Math.round(W * 0.72), y: Math.round(H * 0.68), col: "#a855f7", sc: 2 },
        { sprite: "crystal_emerald", x: Math.round(W * 0.88), y: Math.round(H * 0.66), col: "#52e085", sc: 3 }
      ];
      for (const v of veins) {
        drawPixelSprite(ctx, v.sprite, f6, v.x, v.y, v.sc, false);
        rc.addLight(v.x, v.y, 58, v.col, 0.58, 0.08);
      }

      // Primary Pixel Miner Swinging Pickaxe
      const swingFrame = st.isSwinging ? Math.floor(time * 16) % 6 : f6;
      drawPixelSprite(ctx, "pixel_miner", swingFrame, Math.round(W * 0.2), Math.round(H * 0.66), 3, false);

      // Rival / Teammate Miners
      const extraMiners = Math.min(4, Math.max(1, st.extraMiners));
      for (let m = 0; m < extraMiners; m += 1) {
        const mx = Math.round(W * 0.82 - m * 24);
        drawPixelSprite(ctx, "pixel_miner", (f6 + m * 2) % 6, mx, Math.round(H * 0.67), 2, true);
      }

      // Rattling Gold-Heaped 32-Bit Minecart
      const cartX = Math.round(W * 0.5 + Math.sin(time * 1.4) * (W * 0.12));
      const cartY = Math.round(H * 0.67 + Math.abs(Math.sin(time * 9)) * 2);
      drawPixelSprite(ctx, "minecart", f6, cartX, cartY, 3, false);
      rc.addLight(cartX, cartY - 10, 56, "#ffd54a", 0.55, 0.08);

      // 3 Interactive Iron-Bound Chests during Phase 2 (or 1 gleaming showcase chest in preview)
      if (rc.isPreview) {
        drawPixelSprite(ctx, "treasure_chest", Math.floor(time * 2) % 2 === 0 ? 0 : 1, Math.round(W * 0.5), Math.round(H * 0.44), 2, false);
      } else if (st.showChests) {
        for (let i = 0; i < 3; i += 1) {
          const cx = Math.round(W * (0.24 + i * 0.26));
          const cy = Math.round(H * 0.43 + st.chestDrop + Math.sin(time * 4 + i) * 3);
          const isOpen = st.actionPicked && st.pickedIndex === i;
          drawPixelSprite(ctx, "treasure_chest", isOpen ? 1 : 0, cx, cy, 3, false);
          rc.addLight(cx, cy, isOpen ? 86 : 48, "#ffd54a", isOpen ? 0.9 : 0.46, 0.08);
          drawPixelCallout(ctx, cx, cy + 30, `CHEST #${i + 1}`, "#fff0a6", 1.0);
        }
      }

      // Active Multiplier / Ward Pixel Badge
      if (!rc.isPreview && st.badgeText) {
        fillTiledRect(ctx, "dark_timber", 12, 12, 168, 22, {
          topTrim: "#ffd54a",
          borderInk: true
        });
        drawPixelCallout(ctx, 96, 24, st.badgeText, "#fff0a6", 0.9);
      }
    },

    renderLayer8(rc) {
      const { ctx, W, H } = rc;
      // Foreground timber mine-shaft support beams
      fillTiledRect(ctx, "dark_timber", 0, 0, 14, H, { borderInk: true });
      fillTiledRect(ctx, "dark_timber", W - 14, 0, 14, H, { borderInk: true });
      fillTiledRect(ctx, "dark_timber", 0, 0, W, 10, { borderInk: true });
      drawForegroundFrame(ctx, W, H, "#0e0b1f");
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
