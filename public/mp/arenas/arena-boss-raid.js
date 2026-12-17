// Arena 1: OSRS Dragon & Titan Raid (mp_boss_raid) — HD-2D 10-Layer 32-Bit Pixel-Art Overhaul
// Obsidian Demon Citadel: Bayer volcanic dome, caldera ridges, floating rune monoliths, fire god-rays,
// flickering iron sconces & tattered war banners, 4-frame churning lava moat + tiled basalt bridge,
// scanline-rippled magma reflections, 6-frame Dragon Wyrm / OSRS bosses & Stone Titan co-boss,
// multi-frame knight party, and dynamic torch/lava lightmap.
// Strictly ZERO Unicode emojis, ZERO SVG elements, and ZERO pure #000000 / #FFFFFF lazy shading.

import {
  BIOME_PALETTES,
  createSpring,
  drawBayerBackdrop,
  drawBevelBar,
  drawDitheredShadow,
  drawPixelBanner,
  drawPixelCallout,
  drawPixelMountainRidge,
  drawPixelSprite,
  drawVolumetricLightShafts,
  fillTiledRect
} from "../mp-canvas.js?v=5";
import { drawForegroundFrame } from "../../live/live-stage.js?v=5";
import { mpSprites } from "../mp-sprites.js";

const WEAPONS = [
  { id: "ags", label: "Armadyl GS" },
  { id: "whip", label: "Abyssal Whip" },
  { id: "dds", label: "Dragon Dagger" },
  { id: "rune_scim", label: "Rune Scim" },
  { id: "dfs_shield", label: "Dragonfire Shield" }
];

const KNIGHT_SPRITES = ["knight_rune", "knight_striker", "knight_tank", "knight_medic"];

function drawBossRaidLayers(ctxState) {
  return {
    pipeline: "PIXEL_HD2D",
    renderLayer0(rc) {
      const { ctx, W, H, tension } = rc;
      const st = ctxState();
      const hpPct = st.hpRatio;
      const raidTension = Math.max(tension, hpPct < 0.45 ? 0.55 : 0.18);
      rc.setAmbient("#19091e", 0.3);
      drawBayerBackdrop(ctx, W, H, BIOME_PALETTES.demon_citadel.sky, raidTension);

      // Eclipsed blood moon with dithered amber rim
      const mx = Math.round(W * 0.78);
      const my = Math.round(H * 0.16);
      ctx.fillStyle = "#5c1628";
      ctx.fillRect(mx - 16, my - 16, 32, 32);
      ctx.fillStyle = "#ff9b42";
      ctx.fillRect(mx - 17, my - 12, 2, 24);
      ctx.fillRect(mx - 12, my - 17, 24, 2);
      ctx.fillStyle = "#240a1c";
      ctx.fillRect(mx - 13, my - 13, 26, 26);
      rc.addLight(mx, my, 64, "#ff6a2b", 0.48, 0.04);
    },

    renderLayer1(rc) {
      const { ctx, W, H, time } = rc;
      const drift = Math.round(Math.sin(time * 0.22) * 5);
      drawPixelMountainRidge(ctx, W, Math.round(H * 0.54), 56, 1.3, "#260e26", "#42152a", drift);
      drawPixelMountainRidge(ctx, W, Math.round(H * 0.62), 38, 2.7, "#1b0b1f", "#331124", -drift);
    },

    renderLayer2(rc) {
      const { ctx, W, H, time } = rc;
      // Floating obsidian rune monoliths & distant citadel towers
      const monoPositions = [0.14, 0.38, 0.62, 0.88];
      for (let i = 0; i < monoPositions.length; i += 1) {
        const mx = Math.round(W * monoPositions[i]);
        const hover = Math.round(Math.sin(time * 1.7 + i * 1.4) * 4);
        const my = Math.round(H * 0.24 + (i % 2) * 14 + hover);
        fillTiledRect(ctx, "volcanic_basalt", mx - 10, my, 20, 42, {
          topTrim: "#6e3b56",
          borderInk: true
        });
        // Glowing crimson rune vein inside monolith
        ctx.fillStyle = (Math.floor(time * 4) + i) % 2 === 0 ? "#ff6a2b" : "#ffd54a";
        ctx.fillRect(mx - 2, my + 10, 4, 18);
        ctx.fillRect(mx - 5, my + 16, 10, 3);
      }

      // Distant keep silhouette on left horizon
      fillTiledRect(ctx, "ashlar_brick", 18, Math.round(H * 0.36), 54, Math.round(H * 0.28), {
        topTrim: "#57384c",
        borderInk: true
      });
    },

    renderLayer3(rc) {
      const { ctx, W, H, time, dt, vfx } = rc;
      drawVolumetricLightShafts(ctx, W, H, time, { count: 3, color: "#ff7b39", alpha: 0.15 });
      if (Math.random() < dt * (rc.isPreview ? 8 : 16)) {
        vfx.spawnWeather(W, H, "ash", 1);
      }
    },

    renderLayer4(rc) {
      const { ctx, W, H, time } = rc;
      // Molten lava waterfall pouring down left cliff wall
      const fallX = 36;
      const fallTop = Math.round(H * 0.38);
      const fallH = Math.round(H * 0.34);
      fillTiledRect(ctx, "lava_crust", fallX, fallTop, 14, fallH, {
        frame: Math.floor(time * 6) % 4,
        borderInk: true
      });
      rc.addLight(fallX + 7, fallTop + Math.round(fallH * 0.5), 54, "#ff7b39", 0.55, 0.12);

      // Flickering iron wall sconces & tattered crimson war banners along citadel pillars
      const pillars = [Math.round(W * 0.22), Math.round(W * 0.52), Math.round(W * 0.86)];
      pillars.forEach((px, idx) => {
        fillTiledRect(ctx, "volcanic_basalt", px - 12, Math.round(H * 0.34), 24, Math.round(H * 0.32), {
          topTrim: "#543848",
          borderInk: true
        });
        drawPixelBanner(ctx, px - 9, Math.round(H * 0.37), 18, 36, "#b82538", "#ffd54a", time + idx * 0.8);
        // Iron torch sconce
        const ty = Math.round(H * 0.44);
        ctx.fillStyle = "#2b253d";
        ctx.fillRect(px - 3, ty, 6, 8);
        ctx.fillStyle = (Math.floor(time * 8) + idx) % 2 === 0 ? "#ffd54a" : "#ff6a2b";
        ctx.fillRect(px - 2, ty - 5, 4, 5);
        rc.addLight(px, ty - 3, 52, "#ffa842", 0.62, 0.14);
      });
    },

    renderLayer5(rc) {
      const { ctx, W, H, time } = rc;
      const lavaY = Math.round(H * 0.72);
      const lavaFrame = Math.floor(time * 4.5) % 4;
      // Animated 4-frame molten lava moat
      fillTiledRect(ctx, "lava_crust", 0, lavaY, W, H - lavaY, {
        frame: lavaFrame,
        topTrim: "#ffd54a",
        borderInk: true
      });
      rc.addLight(Math.round(W * 0.35), lavaY + 22, 115, "#ff6a2b", 0.52, 0.1);
      rc.addLight(Math.round(W * 0.72), lavaY + 22, 125, "#ff7b39", 0.58, 0.1);

      // Obsidian & ashlar battlement bridge spanning the arena
      const bridgeY = Math.round(H * 0.63);
      fillTiledRect(ctx, "volcanic_basalt", 0, bridgeY, W, 34, {
        topTrim: "#6c5b7b",
        borderInk: true
      });
      fillTiledRect(ctx, "ashlar_brick", 0, bridgeY + 4, W, 14, {
        topTrim: "#7e708f",
        borderInk: true
      });
      // Crenellated stone merlons along bridge edge
      for (let x = 8; x < W; x += 36) {
        fillTiledRect(ctx, "ashlar_brick", x, bridgeY - 8, 20, 10, {
          topTrim: "#9c8fb0",
          borderInk: true
        });
      }
    },

    renderLayer6(rc) {
      const { ctx, W, H, time } = rc;
      const st = ctxState();
      const lavaY = Math.round(H * 0.73);
      const f6 = Math.floor(time * 7) % 6;
      const bx = Math.round(W * 0.63);
      const by = Math.round(H * 0.43 + Math.sin(time * 2.8) * 5);

      // Scanline-rippled boss & hero reflection across molten moat surface
      rc.drawScanlineReflection(lavaY, 42, 0.26, 1.8, (rCtx) => {
        drawPixelSprite(rCtx, "dragon_wyrm", f6, bx, lavaY - 26, 3, true);
        drawPixelSprite(rCtx, "knight_rune", f6, Math.round(W * 0.25), lavaY - 18, 2, false);
      });

      // Grounded Bayer-dithered oval contact shadows on bridge
      const bridgeFloor = Math.round(H * 0.64);
      drawDitheredShadow(ctx, bx, bridgeFloor, 76, 12);
      drawDitheredShadow(ctx, Math.round(W * 0.84), bridgeFloor, 46, 10);
      drawDitheredShadow(ctx, Math.round(W * 0.26 + st.heroLunge * 0.3), bridgeFloor, 34, 8);
      drawDitheredShadow(ctx, Math.round(W * 0.49), bridgeFloor, 26, 7);
    },

    renderLayer7(rc) {
      const { ctx, W, H, time } = rc;
      const st = ctxState();
      const f6 = Math.floor(time * 7.5) % 6;

      const bx = Math.round(W * 0.63);
      const by = Math.round(H * 0.42 + Math.sin(time * 2.8) * 5);
      const titanX = Math.round(W * 0.84);
      const titanY = Math.round(H * 0.5 + Math.cos(time * 2.2) * 3);

      // Stone Titan Co-Boss (6-frame cycle + cyan earth-slam telegraph)
      drawPixelSprite(ctx, "stone_titan", (f6 + 2) % 6, titanX, titanY, 2, true, st.isFlashing);
      if (Math.sin(time * 2.1) > 0.62) {
        ctx.strokeStyle = "#6be2ff";
        ctx.lineWidth = 2;
        ctx.strokeRect(titanX - 28, Math.round(H * 0.6), 56, 7);
        rc.addLight(titanX, titanY, 64, "#6be2ff", 0.58, 0.1);
      }

      // Primary Boss: OSRS PNG sprite (nearest-neighbor pixel-locked) or 6-frame Dragon Wyrm
      const bossId = st.bossId;
      if (!rc.isPreview && bossId && bossId !== "elvarg" && bossId !== "kbd") {
        mpSprites.drawSprite(ctx, bossId, bx, by, 122, 112, {
          squashX: Math.max(0.76, st.bossScale),
          squashY: 2 - Math.max(0.76, st.bossScale),
          flashWhite: st.isFlashing,
          fallbackKey: "kbd_idle_0"
        });
      } else {
        drawPixelSprite(ctx, "dragon_wyrm", f6, bx, by, 3, true, st.isFlashing);
      }
      rc.addLight(bx - 16, by + 6, 86, "#ff7b39", 0.64, 0.1);

      // Dragon Fire Breath Telegraph Cone (Bayer-stepped pixel flame jet)
      if (Math.sin(time * 2.7) > 0.56) {
        ctx.fillStyle = "#ff6a2b";
        ctx.globalAlpha = 0.46;
        for (let step = 0; step < 6; step += 1) {
          const sx = bx - 36 - step * 14;
          const sy = by + 4 + step * 9;
          const sw = 12 + step * 6;
          ctx.fillRect(sx, sy, sw, 8 + step * 2);
        }
        ctx.globalAlpha = 1;
        rc.addLight(bx - 56, by + 18, 88, "#ffd54a", 0.76, 0.16);
      }

      // Treasure Chest Loot State on Bridge
      drawPixelSprite(ctx, "treasure_chest", st.chestOpen ? 1 : 0, Math.round(W * 0.48), Math.round(H * 0.58), 2, false);
      if (st.chestOpen) {
        rc.addLight(Math.round(W * 0.48), Math.round(H * 0.56), 76, "#ffd54a", 0.85, 0.12);
      }

      // Hero Knight + Equipped OSRS Weapon Lunge
      const heroX = Math.round(W * 0.25 + st.heroLunge * 0.28);
      const heroY = Math.round(H * 0.55 + Math.sin(time * 4.2) * 2);
      drawPixelSprite(ctx, "knight_rune", st.actionActive ? (f6 % 3) + 2 : f6, heroX, heroY, 3, false);
      if (!rc.isPreview) {
        mpSprites.drawSprite(ctx, st.selectedWeapon, heroX + 22, heroY - 5, 28, 28, {
          rotation: st.heroLunge * 0.014,
          fallbackKey: "sword"
        });
      }
      rc.addLight(heroX, heroY, 54, "#6be2ff", 0.45, 0.06);

      // Critical Pixel Rune-Blade Slash Arc
      if (st.slashActive) {
        ctx.fillStyle = "#ffd54a";
        for (let a = -4; a <= 4; a += 1) {
          const sx = bx - 18 + Math.abs(a) * 4;
          const sy = by + a * 9;
          ctx.fillRect(sx, sy, 8, 5);
          ctx.fillStyle = a % 2 === 0 ? "#8cf2ff" : "#ffd54a";
        }
        rc.addLight(bx, by, 105, "#ffd54a", 0.9, 0.05);
      }

      // Teammate Multi-Frame Pixel-Knight Party Lining the Bridge Battlements
      const partyCount = Math.min(8, Math.max(3, st.partyCount));
      for (let i = 0; i < partyCount; i += 1) {
        const px = 34 + i * 32;
        const py = Math.round(H * 0.68 + (i % 2) * 3);
        const sp = KNIGHT_SPRITES[i % KNIGHT_SPRITES.length];
        drawPixelSprite(ctx, sp, (f6 + i) % 6, px, py, 2, false);
      }

      if (rc.isPreview) return;

      if (st.totalPlayers > 8) {
        drawPixelCallout(ctx, 34 + 8 * 32 + 18, Math.round(H * 0.69), `+${st.totalPlayers - 8} KNIGHTS`, "#fff0a6", 0.9);
      }

      // Diegetic Boss Raid HP Bar
      drawBevelBar(
        ctx,
        Math.round(W * 0.14),
        10,
        Math.round(W * 0.72),
        20,
        st.hpRatio,
        st.hpRatio <= 0.5 ? "#c56bff" : "#ff5964",
        st.hpRatio <= 0.5 ? "#6622a8" : "#961c2c",
        `${st.bossName} - ${st.bossHp}/${st.bossMax} HP (WAVE ${st.wave})`
      );

      // Phase 2 Timing-Arc Strike Meter
      if (st.actionActive && !st.actionResolved) {
        const barW = 240;
        const barX = Math.round((W - barW) * 0.5);
        const barY = Math.round(H * 0.81);
        ctx.fillStyle = "#0d0b1c";
        ctx.fillRect(barX - 3, barY - 3, barW + 6, 20);
        ctx.fillStyle = "#1a1630";
        ctx.fillRect(barX - 1, barY - 1, barW + 2, 16);
        ctx.strokeStyle = "#6be2ff";
        ctx.lineWidth = 2;
        ctx.strokeRect(barX - 2, barY - 2, barW + 4, 18);

        // Sweet-spot critical zone
        ctx.fillStyle = "#ffd54a";
        ctx.fillRect(Math.round(barX + barW * 0.41), barY, Math.round(barW * 0.18), 14);

        const cx = Math.round(barX + st.sweepPos * barW);
        ctx.fillStyle = "#fdf6e2";
        ctx.fillRect(cx - 2, barY - 3, 5, 20);
      }
    },

    renderLayer8(rc) {
      const { ctx, W, H, time } = rc;
      drawForegroundFrame(ctx, W, H, "#12091c");
      // Foreground swaying dungeon iron chains
      for (const cx of [22, W - 26]) {
        const sway = Math.round(Math.sin(time * 1.9 + cx) * 2);
        ctx.fillStyle = "#160d24";
        for (let y = 0; y < 86; y += 10) {
          ctx.fillRect(cx + sway, y, 6, 8);
          ctx.fillRect(cx + 2 + sway, y + 7, 2, 4);
        }
      }
    }
  };
}

export function createMpBossRaidSceneRenderer() {
  return drawBossRaidLayers(() => ({
    hpRatio: 0.68,
    bossHp: 820,
    bossMax: 1200,
    bossName: "Obsidian Wyrm & Titan",
    bossId: "elvarg",
    wave: 2,
    bossScale: 1,
    heroLunge: 0,
    isFlashing: false,
    chestOpen: false,
    slashActive: false,
    actionActive: false,
    actionResolved: false,
    selectedWeapon: "ags",
    partyCount: 5,
    totalPlayers: 5,
    sweepPos: 0.5
  }));
}

export function createBossRaidArena({ controlsEl, audio, loop, initialState }) {
  mpSprites.preloadArena("mp_boss_raid");

  const bossScaleSpring = createSpring(1, 260, 14);
  const heroLungeSpring = createSpring(0, 280, 18);

  let state = initialState;
  let selectedWeapon = "ags";
  let actionActive = false;
  let actionStartMs = 0;
  let actionDurationMs = 2500;
  let actionResolved = false;
  let onActionComplete = null;
  let bossFlashUntil = 0;
  let slashAnimUntil = 0;
  let lootChestUntil = 0;
  let sweepPos = 0.5;
  let autoEndTimer = null;

  function renderControls() {
    controlsEl.innerHTML = "";
    if (!actionActive) return;

    const bar = document.createElement("div");
    bar.style.display = "flex";
    bar.style.flexWrap = "wrap";
    bar.style.justifyContent = "center";
    bar.style.gap = "8px";
    bar.style.width = "100%";

    WEAPONS.forEach((w) => {
      const wb = document.createElement("button");
      wb.type = "button";
      wb.className = `mp-btn ${selectedWeapon === w.id ? "mp-btn-primary" : ""}`;
      wb.style.minHeight = "38px";
      wb.style.padding = "5px 10px";
      wb.textContent = w.label;
      wb.addEventListener("click", () => {
        selectedWeapon = w.id;
        audio?.play?.("lock_in");
        renderControls();
      });
      bar.appendChild(wb);
    });

    const strikeBtn = document.createElement("button");
    strikeBtn.type = "button";
    strikeBtn.className = "mp-action-btn crimson";
    strikeBtn.textContent = "STRIKE BOSS NOW!";
    strikeBtn.addEventListener("click", triggerStrike);

    controlsEl.append(bar, strikeBtn);
  }

  function triggerStrike() {
    if (!actionActive || actionResolved) return;
    actionResolved = true;
    if (autoEndTimer) clearTimeout(autoEndTimer);

    const dist = Math.abs(sweepPos - 0.5) * 2;
    const quality = Math.max(0.15, Math.min(1, 1 - dist));
    const isCrit = quality >= 0.82;

    heroLungeSpring.impulse(320);
    bossScaleSpring.impulse(-3.0);
    bossFlashUntil = performance.now() + 140;
    slashAnimUntil = performance.now() + 280;

    loop.triggerHitStop(45);
    loop.triggerShake(1, 0.55, isCrit ? 12 : 7, 220);
    if (isCrit) {
      loop.triggerChromatic?.(0.92);
      loop.zoomPunch?.(0.045);
    }
    audio?.playSwordImpact?.(isCrit);

    const { width, height } = loop.getSize();
    const bx = Math.round(width * 0.63);
    const by = Math.round(height * 0.42);
    loop.vfx?.burstPixelDebris(bx, by, isCrit ? 28 : 16, {
      colors: isCrit ? ["#ffd54a", "#ff7b39", "#6be2ff", "#fdf6e2"] : ["#ff9b42", "#e83b46", "#ffd54a"],
      speed: isCrit ? 260 : 185
    });
    loop.vfx?.spawnShockwave(bx, by, {
      color: isCrit ? "#ffd54a" : "#e83b46",
      endSize: isCrit ? 96 : 68,
      maxLife: 0.42
    });
    if (isCrit) {
      loop.vfx?.spawnLightning(Math.round(width * 0.28), Math.round(height * 0.52), bx, by, { color: "#ffd54a", thickness: 2 });
    }
    const estDmg = Math.round((135 + quality * 165) * (isCrit ? 1.35 : 1));
    loop.vfx?.spawnHitsplat(bx, by - 26, isCrit ? `${estDmg}!` : `${estDmg}`, isCrit ? "#d99b16" : "#c92a3b");

    setTimeout(() => {
      actionActive = false;
      controlsEl.innerHTML = "";
      onActionComplete?.({
        timing_quality: Number(quality.toFixed(3)),
        weapon_id: selectedWeapon
      });
    }, 360);
  }

  const layers = drawBossRaidLayers(() => {
    const arena = state?.arena || {};
    const bossHp = Number(arena.boss_hp) || 0;
    const bossMax = Math.max(1, Number(arena.boss_max_hp) || 1200);
    const players = state?.players || [];
    const now = performance.now();
    return {
      hpRatio: bossHp / bossMax,
      bossHp,
      bossMax,
      bossName: arena.boss_name || "Dragon & Stone Titan",
      bossId: String(arena.boss_id || "elvarg"),
      wave: arena.wave || 1,
      bossScale: bossScaleSpring.value,
      heroLunge: heroLungeSpring.value,
      isFlashing: now < bossFlashUntil,
      chestOpen: now < lootChestUntil,
      slashActive: now < slashAnimUntil,
      actionActive,
      actionResolved,
      selectedWeapon,
      partyCount: players.length,
      totalPlayers: players.length,
      sweepPos
    };
  });

  return {
    ...layers,

    updateState(nextState) {
      const prevSlain = Number(state?.arena?.bosses_slain) || 0;
      const nextSlain = Number(nextState?.arena?.bosses_slain) || 0;
      if (nextSlain > prevSlain) {
        lootChestUntil = performance.now() + 2600;
        audio?.playDragonRoar?.();
        audio?.playCoinCascade?.(5);
        const { width, height } = loop.getSize();
        loop.vfx?.burstPixelDebris(Math.round(width * 0.48), Math.round(height * 0.56), 34, {
          colors: ["#ffd54a", "#fff0a6", "#6be2ff", "#c56bff"],
          speed: 250
        });
        loop.vfx?.spawnCallout(Math.round(width * 0.5), Math.round(height * 0.34), "BOSS SLAIN! LOOT SHOWER!", {
          color: "#fff0a6",
          size: 13
        });
      }
      state = nextState;
    },

    startActionWindow(_info, doneCb) {
      onActionComplete = doneCb;
      actionActive = true;
      actionResolved = false;
      actionStartMs = performance.now();
      actionDurationMs = 2500;
      renderControls();

      if (autoEndTimer) clearTimeout(autoEndTimer);
      autoEndTimer = setTimeout(() => {
        if (!actionResolved) triggerStrike();
      }, actionDurationMs);
    },

    handlePointerDown() {
      if (actionActive && !actionResolved) triggerStrike();
    },

    update(dt) {
      bossScaleSpring.setTarget(1);
      bossScaleSpring.update(dt);
      heroLungeSpring.setTarget(0);
      heroLungeSpring.update(dt);

      if (actionActive && !actionResolved) {
        const elapsed = (performance.now() - actionStartMs) / 1000;
        sweepPos = 0.5 + 0.48 * Math.sin(elapsed * 5.2);
      }
    },

    destroy() {
      if (autoEndTimer) clearTimeout(autoEndTimer);
    }
  };
}
