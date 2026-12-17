// Spelling Boss Raid — 10-Layer HD-2D 32-Bit Diorama Scene Renderers (All 7 Phases)
// Campaigns:
//   1. P.3 ONLY — The Obsidian Banquet (Arch-Warden Malakor: Pantry Gate -> Clockwork Calendar -> Recipe Forge)
//   2. P.4 ONLY — The Neon Nostalgia Citadel (Grand Curator Chronos: Harbour Market -> Imperial Kitchen -> Retro-Future Gallery -> Mirror Stairwell)
// Every structural surface uses pre-baked textured pixel tiles (fillTiledRect) and multi-frame pixel-matrix sprites.
// Strictly ZERO SVG elements, ZERO Unicode emojis, and ZERO pure black/white shading ramps.

import {
  CAMPAIGN_PALETTES,
  Spring1D,
  computeSquashStretch,
  drawBayerBackdrop,
  drawBayerLightCone,
  drawBayerSplitBackdrop,
  drawDitheredHalo,
  drawDitheredShadow,
  drawPixelBanner,
  drawPixelCallout,
  drawPixelCrowdWave,
  drawPixelGaugeBar,
  drawPixelGear,
  drawPixelMountainRidge,
  drawPixelSprite,
  drawRaidStudentAvatar,
  fillTiledRect,
  formatClassNameplate
} from "../shared/pixel32/index.js?v=2";

function computeFloorY(H, aspect) {
  return aspect === "4:3" ? Math.round(H * 0.74) : Math.round(H * 0.72);
}

function drawPixelDisc(ctx, cx, cy, radius, color) {
  ctx.fillStyle = color;
  for (let dy = -radius; dy <= radius; dy += 1) {
    const span = Math.round(Math.sqrt(Math.max(0, radius * radius - dy * dy)));
    ctx.fillRect(cx - span, cy + dy, span * 2, 1);
  }
}

function resolveSquadParty(state) {
  const players = Array.isArray(state?.players) && state.players.length > 0 ? state.players : null;
  if (players) return players.slice(0, 5);
  return [
    { login_id: "hero1", display_name: "RAIDER", class_name: state?.grade === "p4" ? "4A" : "3A", class_number: 1, role: "striker", streak: 2 },
    { login_id: "hero2", display_name: "GUARD", class_name: state?.grade === "p4" ? "4A" : "3A", class_number: 8, role: "tank", streak: 1 },
    { login_id: "hero3", display_name: "MEDIC", class_name: state?.grade === "p4" ? "4A" : "3A", class_number: 15, role: "medic", streak: 1 }
  ];
}

function handleSharedRaidEvents(ev, engine, tracker, bossX, bossY, floorY) {
  const vfx = engine.vfx;
  const audio = engine.audio;

  if (ev.type === "player_hit" || ev.type === "crit_hit") {
    const isCrit = ev.type === "crit_hit" || Boolean(ev.crit);
    tracker.bossFlash = 0.14; // ~2-3 frames at 60fps
    tracker.bossRecoil = isCrit ? 1 : 0.65;
    tracker.attackAnim = 0.42;
    const beamCol = ev.role === "medic" ? "#8cf0b6" : ev.role === "tank" ? "#8cf2ff" : "#ff96a8";
    audio?.play(isCrit ? "crit_burst" : "sword_hit");
    vfx.spawnLightning(128, floorY - 22, bossX - 12, bossY, { color: beamCol, thickness: isCrit ? 3 : 2 });
    vfx.burstSparks(bossX - 6, bossY, isCrit ? 28 : 18, { color: isCrit ? "#fff0a6" : beamCol, speed: isCrit ? 190 : 145 });
    if (isCrit) {
      vfx.triggerHitStop(40);
      vfx.triggerChromatic(0.85, 2);
      vfx.zoomPunch(0.038);
      vfx.spawnSpeedLines(bossX, bossY, 12, { color: "#fff0a6" });
    }
    vfx.addTrauma(isCrit ? 0.34 : 0.18);
    vfx.spawnCallout(bossX, bossY - 34, ev.callout || (isCrit ? "CRIT!" : `-${ev.dmg || 24}`), {
      color: isCrit ? "#fff0a6" : "#fdf6e2",
      scale: isCrit ? 1.15 : 0.95
    });
  } else if (ev.type === "medic_heal") {
    tracker.shieldGlow = 0.65;
    audio?.play("shield_up");
    vfx.burstSparks(118, floorY - 18, 20, { color: "#8cf0b6", speed: 120 });
    vfx.spawnShockwave(118, floorY - 18, { color: "#8cf0b6", endSize: 44, maxLife: 0.4 });
    vfx.spawnCallout(118, floorY - 46, ev.callout || "SHIELD UP!", { color: "#8cf0b6" });
  } else if (ev.type === "tank_dome" || ev.type === "charge_blocked") {
    tracker.domePulse = 0.85;
    audio?.play("shield_block");
    vfx.heavyImpact(186, floorY - 24, "#8cf2ff", 0.95, floorY);
    vfx.spawnCallout(186, floorY - 54, ev.callout || "SHIELD UP!", { color: "#8cf2ff", scale: 1.1 });
  } else if (ev.type === "telegraph_start") {
    audio?.play("countdown_tick", { urgency: 4 });
    vfx.addTrauma(0.32);
    vfx.spawnCallout(240, 56, "BOSS CHARGE! TANK SHIELD!", { color: "#ff96a8", scale: 1.05 });
  } else if (ev.type === "boss_blast") {
    tracker.bossLunge = 1;
    audio?.play("stone_crumble");
    vfx.heavyImpact(122, floorY - 16, "#f25774", 1.1, floorY);
    vfx.spawnCallout(122, floorY - 50, ev.callout || "TRAP HIT!", { color: "#ff96a8", scale: 1.05 });
  } else if (ev.type === "shield_flash") {
    tracker.playerShieldFlash = 0.45;
    audio?.play("nudge_soft");
    vfx.burstSparks(108, floorY - 18, 8, { color: "#8cf2ff", speed: 75 });
  } else if (ev.type === "phase_break") {
    tracker.bossFlash = 0.22;
    audio?.play("phase_break");
    audio?.play(ev.campaignId === "neon_nostalgia" ? "gear_clank" : "stone_crumble");
    vfx.triggerPhaseBreak(bossX, bossY, "#fff0a6", floorY);
    vfx.spawnCallout(240, 58, ev.callout || "PHASE BREAK!", { color: "#fff0a6", scale: 1.3 });
  } else if (ev.type === "boss_defeated") {
    tracker.bossFlash = 0.3;
    audio?.play("boss_roar");
    audio?.play("crowd_cheer");
    vfx.triggerPhaseBreak(bossX, bossY, "#8cf0b6", floorY);
    vfx.burstConfetti(480, 16, 68);
    vfx.spawnCallout(240, 54, "RAID VICTORY!", { color: "#fff0a6", scale: 1.4 });
  }
}

/* =========================================================================
   1. P.3 CAMPAIGN — THE OBSIDIAN BANQUET (Arch-Warden Malakor, 3 Phases)
   ========================================================================= */

export function createObsidianBanquetScene() {
  const hpSpring = new Spring1D(1, 145, 19);
  const shieldSpring = new Spring1D(1, 145, 19);
  const tracker = {
    bossFlash: 0,
    bossRecoil: 0,
    bossLunge: 0,
    attackAnim: 0,
    shieldGlow: 0,
    domePulse: 0,
    playerShieldFlash: 0,
    lightningCooldown: 2.2
  };

  const getPhase = (st) => Math.max(1, Math.min(3, Number(st?.phase) || 1));

  return {
    onEnter() {
      tracker.bossFlash = 0;
      tracker.bossRecoil = 0;
      tracker.bossLunge = 0;
      tracker.attackAnim = 0;
    },

    onEvent(ev, engine) {
      const floorY = computeFloorY(engine.virtH, engine.aspect);
      handleSharedRaidEvents(ev, engine, tracker, 356, floorY - 40, floorY);
    },

    step({ state, dt, vfx, audio, W, H, aspect }) {
      const maxHp = Math.max(1, Number(state.bossMaxHp) || 900);
      const curHp = Math.max(0, Number(state.bossHp ?? maxHp));
      const maxSh = Math.max(1, Number(state.shieldMaxHp) || 100);
      const curSh = Math.max(0, Number(state.shieldHp ?? maxSh));
      hpSpring.setTarget(curHp / maxHp);
      shieldSpring.setTarget(curSh / maxSh);
      hpSpring.step(dt);
      shieldSpring.step(dt);

      tracker.bossFlash = Math.max(0, tracker.bossFlash - dt);
      tracker.bossRecoil = Math.max(0, tracker.bossRecoil - dt * 3.4);
      tracker.bossLunge = Math.max(0, tracker.bossLunge - dt * 3.1);
      tracker.attackAnim = Math.max(0, tracker.attackAnim - dt);
      tracker.shieldGlow = Math.max(0, tracker.shieldGlow - dt);
      tracker.domePulse = Math.max(0, tracker.domePulse - dt);
      tracker.playerShieldFlash = Math.max(0, tracker.playerShieldFlash - dt);

      const phase = getPhase(state);
      const floorY = computeFloorY(H, aspect);

      if (phase === 1 && Math.random() < dt * 10) {
        vfx.burstSmoke(84 + Math.random() * 190, floorY - 18, 1, { color: "#b7c6e8", alpha: 0.34, size: 4, vy: -20 });
      } else if (phase === 2) {
        if (Math.random() < dt * 14) vfx.spawnWeather(W, H, "sparkle", 1, { color: "#8cf2ff" });
        tracker.lightningCooldown -= dt;
        if (tracker.lightningCooldown <= 0) {
          tracker.lightningCooldown = 2.4 + Math.random() * 2.2;
          const lx = 80 + Math.random() * 320;
          vfx.spawnLightning(lx, 8, lx + (Math.random() - 0.5) * 48, floorY - 56, {
            layer: 7,
            color: "#8cf2ff",
            thickness: 1,
            maxLife: 0.16
          });
          if (!state.isPreview) audio?.play("cauldron_steam", { pan: (lx / W - 0.5) * 0.6 });
        }
      } else if (phase === 3 && Math.random() < dt * 22) {
        vfx.spawnWeather(W, H, "embers", 1, { color: "#ffa84c" });
      }
    },

    // Layer 0 — Dithered Atmospheric Dome
    renderLayer0({ ctx, W, H, state, tension }) {
      const phase = getPhase(state);
      const pal = CAMPAIGN_PALETTES.obsidian_banquet.phases[phase];
      drawBayerBackdrop(ctx, W, H, pal.sky, tension);
    },

    // Layer 1 — Far Horizon Landmarks
    renderLayer1({ ctx, W, H, state, time, aspect }) {
      const phase = getPhase(state);
      const floorY = computeFloorY(H, aspect);
      const sunX = 338;
      const sunY = 44;

      if (phase === 1) {
        drawDitheredHalo(ctx, sunX, sunY, 34, "#ffa84c", 0.42);
        drawPixelDisc(ctx, sunX, sunY, 13, "#ffd275");
        drawPixelDisc(ctx, sunX + 2, sunY - 1, 10, "#29173d");
        drawPixelMountainRidge(ctx, W, floorY - 34, 48, 2.4, "#26173d", "#6b2842", time * 1.1);
      } else if (phase === 2) {
        drawDitheredHalo(ctx, sunX, sunY, 36, "#8cf2ff", 0.44);
        drawPixelDisc(ctx, sunX, sunY, 12, "#dff8ff");
        drawPixelDisc(ctx, sunX + 4, sunY - 1, 10, "#18234d");
        drawPixelMountainRidge(ctx, W, floorY - 34, 54, 4.1, "#162045", "#36568a", time * 1.3);
      } else {
        drawDitheredHalo(ctx, sunX, sunY, 42, "#f5743b", 0.54);
        drawPixelDisc(ctx, sunX, sunY, 15, "#fff0a6");
        drawPixelDisc(ctx, sunX + 1, sunY, 11, "#381124");
        drawPixelMountainRidge(ctx, W, floorY - 32, 58, 5.7, "#2b0d1e", "#942135", time * 1.8);
      }
    },

    // Layer 2 — Mid-Far Parallax Scenery
    renderLayer2({ ctx, W, H, state, time, aspect }) {
      const phase = getPhase(state);
      const floorY = computeFloorY(H, aspect);
      const baseTop = floorY - 76;

      if (phase === 1) {
        for (let x = 18; x < W - 16; x += 76) {
          fillTiledRect(ctx, "mossy_ruins", x, baseTop + 10, 48, 68, { topTrim: "#8b9bc9", borderInk: true });
          fillTiledRect(ctx, "ashlar_brick", x + 12, baseTop - 2, 24, 14, { topTrim: "#b7c6e8", borderInk: true });
        }
      } else if (phase === 2) {
        // Orbiting Rune-Carved Calendar Monoliths
        for (let i = 0; i < 5; i += 1) {
          const mx = 42 + i * 96;
          const bob = Math.round(Math.sin(time * 1.9 + i * 1.2) * 6);
          const my = baseTop - 4 + bob;
          fillTiledRect(ctx, "cracked_basalt", mx, my, 24, 48, { topTrim: "#8cf2ff", bottomTrim: "#101630", borderInk: true });
          fillTiledRect(ctx, "marble_tile", mx + 5, my + 8, 14, 24, { topTrim: "#fff0a6", borderInk: true });
          ctx.fillStyle = (i + Math.floor(time * 3)) % 2 === 0 ? "#8cf2ff" : "#fff0a6";
          ctx.fillRect(mx + 10, my + 14, 4, 10);
        }
      } else {
        // Towering Forge Chimneys & Molten Aqueducts
        fillTiledRect(ctx, "riveted_iron", 0, baseTop + 26, W, 16, { topTrim: "#eb7823", borderInk: true });
        for (let x = 34; x < W - 30; x += 94) {
          fillTiledRect(ctx, "cracked_basalt", x, baseTop - 10, 34, 86, { topTrim: "#f5743b", borderInk: true });
          fillTiledRect(ctx, "lava_crust", x + 11, baseTop + 8, 12, 54, { frame: Math.floor(time * 6), borderInk: true });
        }
      }
    },

    // Layer 3 — Volumetric Light Shafts & Weather Plane
    renderLayer3({ ctx, H, state, time, aspect }) {
      const phase = getPhase(state);
      const floorY = computeFloorY(H, aspect);
      const rayCol = phase === 2 ? "#8cf2ff" : phase === 3 ? "#ff984f" : "#ffd275";
      for (let i = 0; i < 3; i += 1) {
        const sx = 96 + i * 136 + Math.sin(time * 0.5 + i) * 12;
        drawBayerLightCone(ctx, sx, -4, sx + 34, floorY + 12, 16, 54, rayCol, phase === 3 ? 0.18 : 0.13);
      }
    },

    // Layer 4 — Living Background Details (6-frame banners, gears, vents, reacting student crowd)
    renderLayer4({ ctx, H, state, time, aspect }) {
      const phase = getPhase(state);
      const floorY = computeFloorY(H, aspect);
      const streakActive = Number(state?.maxStreak || 0) >= 3;

      drawPixelCrowdWave(ctx, 24, floorY - 14, 196, 14, time, streakActive, phase === 2 ? "#8cf2ff" : "#fff0a6");

      const bannerMain = phase === 2 ? "#1c388c" : phase === 3 ? "#bf2c3b" : "#752936";
      const bannerTrim = phase === 2 ? "#8cf2ff" : "#f7cc45";
      for (const bx of [54, 148, 244, 418]) {
        drawPixelBanner(ctx, bx, floorY - 68, 14, 32, bannerMain, bannerTrim, time + bx * 0.01);
      }

      if (phase === 1) {
        for (const cx of [78, 188, 282]) {
          drawPixelSprite(ctx, "cauldron_pot", Math.floor(time * 6), cx, floorY - 8, 2, false, { anchorBottom: true });
        }
      } else if (phase === 2) {
        drawPixelGear(ctx, 112, floorY - 46, 18, 10, time * 0.9, "#8cf2ff", "#1c388c", "#53628f");
        drawPixelGear(ctx, 144, floorY - 34, 13, 8, -time * 1.35, "#f7cc45", "#4a2c12", "#996926");
        drawPixelGear(ctx, 294, floorY - 50, 20, 12, time * 0.75, "#f7cc45", "#252947", "#6f80ab");
      } else {
        drawPixelGear(ctx, 98, floorY - 42, 17, 10, time * 1.8, "#eb7823", "#2b0d1e", "#942135");
        drawPixelGear(ctx, 276, floorY - 46, 19, 10, -time * 1.5, "#f7cc45", "#2b0d1e", "#eb7823");
      }
    },

    // Layer 5 — Midground Playable Arena (Baked textured tiles, trims, crates, braziers, AO seams)
    renderLayer5({ ctx, W, H, state, time, aspect }) {
      const phase = getPhase(state);
      const floorY = computeFloorY(H, aspect);
      const deckTile = phase === 2 ? "riveted_iron" : phase === 3 ? "cracked_basalt" : "ashlar_brick";
      const subTile = phase === 2 ? "ashlar_brick" : "cracked_basalt";
      const liquidTile = phase === 2 ? "caustic_water" : "lava_crust";

      // Bridge Deck & Sub-Bridge Arch Piers
      fillTiledRect(ctx, deckTile, 0, floorY - 6, W, 18, {
        topTrim: phase === 2 ? "#8cf2ff" : "#e89e4c",
        bottomTrim: "#140e24",
        borderInk: true
      });

      // Liquid Canal Surface below the bridge (for Layer 6 scanline reflections)
      const canalY = floorY + 12;
      const canalH = Math.max(24, H - canalY);
      fillTiledRect(ctx, liquidTile, 0, canalY, W, canalH, {
        frame: Math.floor(time * (phase === 3 ? 8 : 5)),
        scrollX: time * (phase === 3 ? 18 : 10),
        topTrim: phase === 2 ? "#8cf2ff" : "#fff0a6"
      });

      // Support stone piers framing the canal
      for (const px of [10, 214, 434]) {
        fillTiledRect(ctx, subTile, px, floorY + 10, 34, canalH, {
          topTrim: "#53628f",
          leftTrim: "#6f80ab",
          borderInk: true
        });
      }

      // Pantry Spice Crates & Crackling Braziers on the Arena Deck
      if (phase === 1) {
        fillTiledRect(ctx, "wood_stall", 18, floorY - 22, 18, 16, { topTrim: "#f2cca0", borderInk: true });
        fillTiledRect(ctx, "wood_stall", 38, floorY - 18, 14, 12, { topTrim: "#d99b66", borderInk: true });
      }
      for (const bx of [64, 224, 422]) {
        drawPixelSprite(ctx, "brazier_flame", Math.floor(time * 9 + bx), bx, floorY - 6, 2, false, { anchorBottom: true });
      }
    },

    // Layer 6 — Scanline-Rippled Reflections & Dithered Contact Shadows
    renderLayer6({ ctx, state, time, aspect, H, drawScanlineReflection }) {
      const phase = getPhase(state);
      const floorY = computeFloorY(H, aspect);
      const bossSprite = phase === 2 ? "malakor_p2" : phase === 3 ? "malakor_p3" : "malakor_p1";
      const bossX = 356 + Math.round(tracker.bossRecoil * 6 - tracker.bossLunge * 18);
      const bossY = floorY - 38 + Math.round(Math.sin(time * 2.8) * 3);

      drawScanlineReflection(
        floorY + 13,
        Math.min(48, H - (floorY + 13)),
        phase === 3 ? 0.34 : 0.26,
        phase === 3 ? 1.9 : 1.4,
        (rCtx) => {
          drawPixelSprite(rCtx, bossSprite, Math.floor(time * 7), bossX, bossY, 2.5);
          drawPixelSprite(rCtx, "student_striker", Math.floor(time * 6), 108, floorY - 18, 1.7);
        }
      );

      // Grounded Dithered Oval Contact Shadows
      drawDitheredShadow(ctx, bossX, floorY - 4, 28, 5, "#100b1f");
    },

    // Layer 7 — Multi-Frame Active Pixel Entities (Malakor + Student Squad + Shield Dome + Diegetic Gauges)
    renderLayer7({ ctx, glowCtx, state, time, aspect, H, isPreview }) {
      const phase = getPhase(state);
      const floorY = computeFloorY(H, aspect);
      const party = resolveSquadParty(state);

      // Student Co-Op Squad
      const spacing = party.length > 3 ? 34 : 50;
      const startX = party.length > 3 ? 52 : 62;
      for (let i = 0; i < party.length; i += 1) {
        const p = party[i];
        const px = startX + i * spacing;
        const py = floorY - 18 + (i % 2) * 3;
        const pose =
          state.status === "victory"
            ? "cheer"
            : tracker.attackAnim > 0
              ? "attack"
              : "idle";
        drawRaidStudentAvatar(ctx, {
          x: px,
          y: py,
          scale: 1.65,
          role: p.role || (i % 3 === 0 ? "striker" : i % 3 === 1 ? "tank" : "medic"),
          nameplate: isPreview ? "" : formatClassNameplate(p),
          nameplateRow: i % 2,
          pose,
          time: time + i * 0.3,
          shieldFlash: tracker.playerShieldFlash > 0,
          crowned: i === 0 && Number(p.streak || 0) >= 4
        });
      }

      // Tank Protective Dome Barrier (during 5-second telegraphed charge or dome block)
      if (state.telegraph?.active || tracker.domePulse > 0) {
        const domeX = 132;
        const domeY = floorY - 22;
        drawDitheredHalo(ctx, domeX, domeY, 44, "#8cf2ff", state.telegraph?.shieldReady ? 0.52 : 0.28);
        ctx.save();
        ctx.strokeStyle = state.telegraph?.shieldReady ? "#dff8ff" : "#2ec9eb";
        ctx.lineWidth = 2;
        ctx.strokeRect(domeX - 42, domeY - 30, 84, 48);
        ctx.restore();
      }

      // Arch-Warden Malakor (8-Frame Articulated Clockwork-Chef Demon)
      if (state.status !== "victory") {
        const bossSprite = phase === 2 ? "malakor_p2" : phase === 3 ? "malakor_p3" : "malakor_p1";
        const charging = Boolean(state.telegraph?.active);
        const frameIdx = charging ? 6 + (Math.floor(time * 10) % 2) : Math.floor(time * (phase === 3 ? 9 : 6.5)) % 6;
        const hoverVel = Math.cos(time * 2.8) * 18;
        const deform = computeSquashStretch(hoverVel, 0.0025, 0.1);
        const bossX = 356 + Math.round(tracker.bossRecoil * 7 - tracker.bossLunge * 20);
        const bossY = floorY - 40 + Math.round(Math.sin(time * 2.8) * 3);

        if (charging) {
          drawDitheredHalo(ctx, bossX - 18, bossY, 32, "#ff96a8", 0.55);
        }

        drawPixelSprite(ctx, bossSprite, frameIdx, bossX, bossY, 2.55, false, {
          flash: tracker.bossFlash > 0,
          sx: deform.sx,
          sy: deform.sy
        });
      }

      if (!isPreview) {
        drawPixelGaugeBar(ctx, glowCtx, {
          x: 256,
          y: 14,
          w: 198,
          h: 13,
          ratio: hpSpring.value,
          colorMain: phase === 2 ? "#2f64cf" : "#c9244d",
          colorTop: phase === 2 ? "#8cf2ff" : "#ff96a8",
          segments: 3,
          label: "BOSS HP",
          valueText: `PH ${phase}/3`
        });

        drawPixelGaugeBar(ctx, glowCtx, {
          x: 26,
          y: 14,
          w: 144,
          h: 13,
          ratio: shieldSpring.value,
          colorMain: "#198768",
          colorTop: "#8cf0b6",
          segments: 4,
          label: "SHIELD",
          valueText: `${Math.round(shieldSpring.value * 100)}%`
        });
      }
    },

    // Layer 8 — Foreground Silhouette Framing & Depth-Pass Particles
    renderLayer8({ ctx, W, H, time, state }) {
      const phase = getPhase(state);
      ctx.save();
      ctx.fillStyle = "#0d0b1c";
      // Close-camera stone pillars
      ctx.fillRect(0, 0, 10, H);
      ctx.fillRect(W - 10, 0, 10, H);

      // Swinging foreground chains tucked cleanly at outer framing edges (clear of HUD gauges)
      for (const cx of [13, W - 17]) {
        const sway = Math.round(Math.sin(time * 1.9 + cx) * 1.5);
        for (let y = 34; y < 96; y += 7) {
          ctx.fillRect(cx + sway, y, 4, 5);
          ctx.fillRect(cx + sway + 1, y + 5, 2, 2);
        }
        if (phase === 2) {
          ctx.fillRect(cx + sway - 2, 96, 8, 7);
        }
      }
      ctx.restore();
    },

    // Layer 9 — HD-2D Dynamic Lighting Registration
    renderLayer9({ state, aspect, H, setAmbient, addLight }) {
      const phase = getPhase(state);
      const pal = CAMPAIGN_PALETTES.obsidian_banquet.phases[phase];
      const floorY = computeFloorY(H, aspect);
      setAmbient(pal.ambient, pal.ambientAlpha);

      // Brazier & Cauldron Point Lights
      for (const bx of [64, 224, 422]) {
        addLight(bx, floorY - 14, 58, pal.keyLight, 0.72, 0.1);
      }
      // Squad & Shield Dome Light
      addLight(124, floorY - 22, state.telegraph?.active ? 82 : 56, "#8cf2ff", 0.58, 0.06);
      // Boss Core Light
      if (state.status !== "victory") {
        addLight(356, floorY - 40, phase === 3 ? 98 : 80, phase === 2 ? "#8cf2ff" : "#ff96a8", 0.84, 0.09);
      }
    }
  };
}

/* =========================================================================
   2. P.4 CAMPAIGN — THE NEON NOSTALGIA CITADEL (Grand Curator Chronos, 4 Phases)
   ========================================================================= */

export function createNeonNostalgiaScene() {
  const hpSpring = new Spring1D(1, 145, 19);
  const shieldSpring = new Spring1D(1, 145, 19);
  const tracker = {
    bossFlash: 0,
    bossRecoil: 0,
    bossLunge: 0,
    attackAnim: 0,
    shieldGlow: 0,
    domePulse: 0,
    playerShieldFlash: 0,
    riftTimer: 1.8
  };

  const getPhase = (st) => Math.max(1, Math.min(4, Number(st?.phase) || 1));

  return {
    onEnter() {
      tracker.bossFlash = 0;
      tracker.bossRecoil = 0;
      tracker.bossLunge = 0;
      tracker.attackAnim = 0;
    },

    onEvent(ev, engine) {
      const floorY = computeFloorY(engine.virtH, engine.aspect);
      handleSharedRaidEvents(ev, engine, tracker, 358, floorY - 40, floorY);
    },

    step({ state, dt, vfx, W, H, aspect }) {
      const maxHp = Math.max(1, Number(state.bossMaxHp) || 1200);
      const curHp = Math.max(0, Number(state.bossHp ?? maxHp));
      const maxSh = Math.max(1, Number(state.shieldMaxHp) || 100);
      const curSh = Math.max(0, Number(state.shieldHp ?? maxSh));
      hpSpring.setTarget(curHp / maxHp);
      shieldSpring.setTarget(curSh / maxSh);
      hpSpring.step(dt);
      shieldSpring.step(dt);

      tracker.bossFlash = Math.max(0, tracker.bossFlash - dt);
      tracker.bossRecoil = Math.max(0, tracker.bossRecoil - dt * 3.4);
      tracker.bossLunge = Math.max(0, tracker.bossLunge - dt * 3.1);
      tracker.attackAnim = Math.max(0, tracker.attackAnim - dt);
      tracker.shieldGlow = Math.max(0, tracker.shieldGlow - dt);
      tracker.domePulse = Math.max(0, tracker.domePulse - dt);
      tracker.playerShieldFlash = Math.max(0, tracker.playerShieldFlash - dt);

      const phase = getPhase(state);
      const floorY = computeFloorY(H, aspect);

      if (phase === 1 && Math.random() < dt * 11) {
        vfx.spawnWeather(W, H, "motes", 1, { color: "#ffd27d" });
      } else if (phase === 2 && Math.random() < dt * 12) {
        vfx.burstSmoke(72 + Math.random() * 210, floorY - 22, 1, { color: "#e8eef7", alpha: 0.3, size: 5, vy: -22 });
      } else if (phase === 3) {
        if (Math.random() < dt * 14) vfx.spawnWeather(W, H, "sparkle", 1, { color: "#ff7acc" });
        tracker.riftTimer -= dt;
        if (tracker.riftTimer <= 0) {
          tracker.riftTimer = 1.6 + Math.random() * 1.6;
          vfx.spawnLightning(240, 14, 240 + (Math.random() - 0.5) * 28, floorY - 12, {
            color: "#8cf2ff",
            thickness: 1,
            maxLife: 0.18
          });
        }
      } else if (phase === 4 && Math.random() < dt * 20) {
        vfx.spawnWeather(W, H, "embers", 1, { color: "#fff0a6" });
      }
    },

    // Layer 0 — Dithered Atmospheric Dome (Phase 3 features Split Sepia-Archive vs Neon-City Sky!)
    renderLayer0({ ctx, W, H, state, tension }) {
      const phase = getPhase(state);
      const pal = CAMPAIGN_PALETTES.neon_nostalgia.phases[phase];
      if (phase === 3 && pal.skyLeft && pal.skyRight) {
        drawBayerSplitBackdrop(ctx, W, H, pal.skyLeft, pal.skyRight, 0.5, tension);
      } else {
        drawBayerBackdrop(ctx, W, H, pal.sky, tension);
      }
    },

    // Layer 1 — Far Horizon Landmarks
    renderLayer1({ ctx, W, H, state, time, aspect }) {
      const phase = getPhase(state);
      const floorY = computeFloorY(H, aspect);

      if (phase === 1) {
        // Kowloon Harbour Peaks & Glowing Skyline Towers
        drawPixelMountainRidge(ctx, W, floorY - 36, 44, 1.5, "#1b1f3d", "#4a3869", time * 0.8);
        for (let i = 0; i < 9; i += 1) {
          const tx = 22 + i * 52;
          const th = 26 + ((i * 17) % 34);
          fillTiledRect(ctx, "riveted_iron", tx, floorY - 36 - th, 22, th, { topTrim: "#8cf2ff", borderInk: true });
          ctx.fillStyle = i % 2 === 0 ? "#ffd27d" : "#70e2f5";
          for (let wy = floorY - 32 - th; wy < floorY - 40; wy += 6) {
            ctx.fillRect(tx + 4, wy, 3, 2);
            ctx.fillRect(tx + 12, wy, 3, 2);
          }
        }
      } else if (phase === 2) {
        // Imperial Dining Hall Pagoda Eaves & Rafters
        fillTiledRect(ctx, "dark_timber", 0, 12, W, 16, { bottomTrim: "#e6ac45", borderInk: true });
        drawDitheredHalo(ctx, 240, 48, 36, "#ffc470", 0.36);
      } else if (phase === 3) {
        // Left: Sepia Clockwork Archive Domes | Right: Neon Skyline Towers
        drawPixelMountainRidge(ctx, Math.round(W * 0.5), floorY - 38, 38, 2.2, "#382c26", "#7d615e", 0);
        for (let i = 0; i < 4; i += 1) {
          const nx = 262 + i * 52;
          const nh = 42 + (i % 2) * 18;
          fillTiledRect(ctx, "glass_display", nx, floorY - 36 - nh, 28, nh, { topTrim: "#ff7acc", borderInk: true });
        }
      } else {
        // Phase 4: Colossal Eclipsed Clock-Ring Halo
        drawDitheredHalo(ctx, 240, 56, 48, "#ffe082", 0.48);
        drawPixelGear(ctx, 240, 56, 30, 16, time * 0.45, "#ebc267", "#361638", "#bf7e26");
        drawPixelMountainRidge(ctx, W, floorY - 34, 46, 6.2, "#251436", "#752942", time * 2.2);
      }
    },

    // Layer 2 — Mid-Far Parallax Scenery
    renderLayer2({ ctx, W, H, state, time, aspect }) {
      const phase = getPhase(state);
      const floorY = computeFloorY(H, aspect);
      const topY = floorY - 72;

      if (phase === 1) {
        // Harbour Shophouse Fronts & Corrugated Awning Roofs
        for (let x = 14; x < W - 20; x += 92) {
          fillTiledRect(ctx, "wood_stall", x, topY + 14, 68, 58, { topTrim: "#f2cca0", borderInk: true });
          fillTiledRect(ctx, "corrugated_awning", x - 4, topY + 4, 76, 14, { topTrim: "#fdf6e2", borderInk: true });
        }
      } else if (phase === 2) {
        // Parallax Serving Counters & Steaming Wok Chimneys
        for (let x = 22; x < W - 24; x += 110) {
          fillTiledRect(ctx, "riveted_steel", x + 18, topY - 8, 28, 34, { bottomTrim: "#191c30", borderInk: true });
          fillTiledRect(ctx, "lacquer_counter", x, topY + 38, 76, 32, { topTrim: "#fad678", borderInk: true });
        }
      } else if (phase === 3) {
        // Left: Brass & Stone Archive Arches | Right: Cyber-Glass Galleries
        for (const ax of [26, 118]) {
          fillTiledRect(ctx, "brass_clockwork", ax, topY + 6, 62, 64, { topTrim: "#ebc267", borderInk: true });
        }
        for (const gx of [272, 368]) {
          fillTiledRect(ctx, "glass_display", gx, topY + 6, 66, 64, { topTrim: "#8cf2ff", borderInk: true });
        }
      } else {
        // Phase 4: Rushing Parallax Carved Marble Staircases & Clockwork Towers
        const rush = time * 26;
        for (let s = 0; s < 4; s += 1) {
          const sx = 24 + s * 114;
          const sy = topY + (s % 2) * 12;
          fillTiledRect(ctx, "carved_marble_stairs", sx, sy, 84, 62, {
            scrollX: rush,
            scrollY: rush * 0.5,
            topTrim: "#fdf6e2",
            borderInk: true
          });
          fillTiledRect(ctx, "brass_clockwork", sx + 24, sy - 18, 32, 20, { topTrim: "#fff0a6", borderInk: true });
        }
      }
    },

    // Layer 3 — Volumetric Light Shafts & Weather Plane
    renderLayer3({ ctx, H, state, time, aspect }) {
      const phase = getPhase(state);
      const floorY = computeFloorY(H, aspect);

      if (phase === 3) {
        drawBayerLightCone(ctx, 110, -4, 134, floorY + 8, 18, 56, "#fad678", 0.14);
        drawBayerLightCone(ctx, 356, -4, 336, floorY + 8, 18, 56, "#8cf2ff", 0.16);
      } else {
        const col = phase === 4 ? "#ffe082" : "#ffd27d";
        for (let i = 0; i < 3; i += 1) {
          const rx = 86 + i * 144 + Math.sin(time * 0.6 + i) * 10;
          drawBayerLightCone(ctx, rx, -4, rx + 26, floorY + 10, 14, 48, col, 0.14);
        }
      }
    },

    // Layer 4 — Living Background Details (Swaying Paper Lanterns, Banners, Gears, Reacting Crowd)
    renderLayer4({ ctx, H, state, time, aspect }) {
      const phase = getPhase(state);
      const floorY = computeFloorY(H, aspect);
      const streakActive = Number(state?.maxStreak || 0) >= 3;

      drawPixelCrowdWave(ctx, 20, floorY - 13, 198, 14, time, streakActive, phase >= 3 ? "#ff7acc" : "#ffd27d");

      if (phase === 1 || phase === 2) {
        for (let lx = 48; lx <= 432; lx += 64) {
          const swayY = Math.round(Math.sin(time * 2.3 + lx * 0.05) * 2);
          drawPixelSprite(ctx, "paper_lantern", Math.floor(time * 5 + lx), lx, floorY - 62 + swayY, 1.8);
        }
        if (phase === 2) {
          for (const wx of [62, 174, 286]) {
            drawPixelSprite(ctx, "cauldron_pot", Math.floor(time * 7), wx, floorY - 8, 2, false, { anchorBottom: true });
          }
        }
      } else if (phase === 3) {
        drawPixelGear(ctx, 84, floorY - 46, 17, 10, time * 0.8, "#ebc267", "#473b32", "#8f7863");
        drawPixelGear(ctx, 114, floorY - 34, 12, 8, -time * 1.2, "#fad678", "#2b2420", "#baa086");
        drawPixelBanner(ctx, 186, floorY - 66, 14, 30, "#752936", "#fad678", time);
        drawPixelBanner(ctx, 284, floorY - 66, 14, 30, "#381c63", "#8cf2ff", time + 0.6);
      } else {
        // Phase 4: Interlocking Brass Clockwork Gears
        drawPixelGear(ctx, 76, floorY - 48, 21, 12, time * 1.5, "#fff0a6", "#4a2c12", "#bf7e26");
        drawPixelGear(ctx, 112, floorY - 34, 14, 8, -time * 2.2, "#ebc267", "#361638", "#e6ac45");
        drawPixelGear(ctx, 288, floorY - 50, 22, 12, -time * 1.4, "#8cf2ff", "#252c52", "#6171ab");
        for (const bx of [154, 232, 420]) {
          drawPixelBanner(ctx, bx, floorY - 68, 14, 32, "#a33643", "#fff0a6", time + bx * 0.02);
        }
      }
    },

    // Layer 5 — Midground Playable Arena
    renderLayer5({ ctx, W, H, state, time, aspect }) {
      const phase = getPhase(state);
      const floorY = computeFloorY(H, aspect);

      if (phase === 1) {
        fillTiledRect(ctx, "granite_cobble", 0, floorY - 6, W, 18, {
          topTrim: "#fad678",
          bottomTrim: "#13142b",
          borderInk: true
        });
        fillTiledRect(ctx, "wet_bazaar_puddle", 0, floorY + 12, W, Math.max(24, H - (floorY + 12)), {
          frame: Math.floor(time * 6),
          scrollX: time * 8,
          topTrim: "#70e2f5"
        });
        // Market Stall Counter & Awning Lip
        fillTiledRect(ctx, "wood_stall", 16, floorY - 24, 44, 18, { topTrim: "#f2cca0", borderInk: true });
        fillTiledRect(ctx, "corrugated_awning", 12, floorY - 34, 52, 10, { topTrim: "#fdf6e2", borderInk: true });
      } else if (phase === 2) {
        fillTiledRect(ctx, "marble_tile", 0, floorY - 6, W, 18, {
          topTrim: "#fff0a6",
          bottomTrim: "#1a0f21",
          borderInk: true
        });
        fillTiledRect(ctx, "lacquer_counter", 0, floorY + 12, W, Math.max(24, H - (floorY + 12)), {
          topTrim: "#e6ac45",
          borderInk: true
        });
        for (const bx of [48, 228, 426]) {
          drawPixelSprite(ctx, "brazier_flame", Math.floor(time * 9 + bx), bx, floorY - 6, 2, false, { anchorBottom: true });
        }
      } else if (phase === 3) {
        // Split Gallery Floor: Marble Left -> Glass Display Right + Pedestals
        fillTiledRect(ctx, "marble_tile", 0, floorY - 6, Math.round(W * 0.5), 18, {
          topTrim: "#fad678",
          bottomTrim: "#1c1624",
          borderInk: true
        });
        fillTiledRect(ctx, "glass_display", Math.round(W * 0.5), floorY - 6, Math.round(W * 0.5), 18, {
          topTrim: "#8cf2ff",
          bottomTrim: "#0c132e",
          borderInk: true
        });
        fillTiledRect(ctx, "glass_display", 0, floorY + 12, W, Math.max(24, H - (floorY + 12)), {
          topTrim: "#70e2f5"
        });
        // Glass Display Pedestals
        for (const px of [34, 214, 424]) {
          fillTiledRect(ctx, "brass_clockwork", px, floorY - 14, 20, 8, { topTrim: "#fff0a6", borderInk: true });
          fillTiledRect(ctx, "glass_display", px + 2, floorY - 28, 16, 14, { topTrim: "#dff8ff", borderInk: true });
        }
      } else {
        // Phase 4: Grand Carved Marble Stairwell Landing & Mirror Channel
        fillTiledRect(ctx, "carved_marble_stairs", 0, floorY - 6, W, 18, {
          scrollX: time * 20,
          topTrim: "#fdf6e2",
          bottomTrim: "#170d24",
          borderInk: true
        });
        fillTiledRect(ctx, "glass_display", 0, floorY + 12, W, Math.max(24, H - (floorY + 12)), {
          scrollX: time * 12,
          topTrim: "#ffe082"
        });
        fillTiledRect(ctx, "brass_clockwork", 14, floorY - 20, 26, 14, { topTrim: "#fff0a6", borderInk: true });
        fillTiledRect(ctx, "brass_clockwork", W - 40, floorY - 20, 26, 14, { topTrim: "#fff0a6", borderInk: true });
      }
    },

    // Layer 6 — Scanline-Rippled Reflections & Contact Shadows
    renderLayer6({ ctx, state, time, aspect, H, drawScanlineReflection }) {
      const phase = getPhase(state);
      const floorY = computeFloorY(H, aspect);
      const bossSprite = `chronos_p${phase}`;
      const bossX = 358 + Math.round(tracker.bossRecoil * 6 - tracker.bossLunge * 18);
      const bossY = floorY - 40 + Math.round(Math.sin(time * 2.5) * 3);

      drawScanlineReflection(
        floorY + 13,
        Math.min(46, H - (floorY + 13)),
        phase === 2 ? 0.2 : 0.28,
        phase === 1 ? 1.7 : 1.2,
        (rCtx) => {
          drawPixelSprite(rCtx, bossSprite, Math.floor(time * 6), bossX, bossY, 2.55);
          drawPixelSprite(rCtx, "student_striker", Math.floor(time * 6), 108, floorY - 18, 1.7);
        }
      );

      drawDitheredShadow(ctx, bossX, floorY - 4, 26, 5, "#100d24");
    },

    // Layer 7 — Multi-Frame Active Pixel Entities (Chronos + Student Squad + Gauges)
    renderLayer7({ ctx, glowCtx, state, time, aspect, H, isPreview }) {
      const phase = getPhase(state);
      const floorY = computeFloorY(H, aspect);
      const party = resolveSquadParty(state);

      const spacing = party.length > 3 ? 34 : 50;
      const startX = party.length > 3 ? 52 : 62;
      for (let i = 0; i < party.length; i += 1) {
        const p = party[i];
        const px = startX + i * spacing;
        const py = floorY - 18 + (i % 2) * 3;
        const pose =
          state.status === "victory"
            ? "cheer"
            : tracker.attackAnim > 0
              ? "attack"
              : "idle";
        drawRaidStudentAvatar(ctx, {
          x: px,
          y: py,
          scale: 1.65,
          role: p.role || (i % 3 === 0 ? "striker" : i % 3 === 1 ? "tank" : "medic"),
          nameplate: isPreview ? "" : formatClassNameplate(p),
          nameplateRow: i % 2,
          pose,
          time: time + i * 0.35,
          shieldFlash: tracker.playerShieldFlash > 0,
          crowned: i === 0 && Number(p.streak || 0) >= 4
        });
      }

      if (state.telegraph?.active || tracker.domePulse > 0) {
        const domeX = 134;
        const domeY = floorY - 22;
        drawDitheredHalo(ctx, domeX, domeY, 44, "#8cf2ff", state.telegraph?.shieldReady ? 0.52 : 0.28);
        ctx.save();
        ctx.strokeStyle = state.telegraph?.shieldReady ? "#dff8ff" : "#70e2f5";
        ctx.lineWidth = 2;
        ctx.strokeRect(domeX - 42, domeY - 30, 84, 48);
        ctx.restore();
      }

      if (state.status !== "victory") {
        const bossSprite = `chronos_p${phase}`;
        const frameIdx = Math.floor(time * (phase === 4 ? 8.5 : 6)) % 8;
        const hoverVel = Math.cos(time * 2.5) * 16;
        const deform = computeSquashStretch(hoverVel, 0.0024, 0.09);
        const bossX = 358 + Math.round(tracker.bossRecoil * 7 - tracker.bossLunge * 20);
        const bossY = floorY - 40 + Math.round(Math.sin(time * 2.5) * 3);

        if (state.telegraph?.active) {
          drawDitheredHalo(ctx, bossX, bossY, 34, "#ff7acc", 0.52);
        }

        drawPixelSprite(ctx, bossSprite, frameIdx, bossX, bossY, 2.6, false, {
          flash: tracker.bossFlash > 0,
          sx: deform.sx,
          sy: deform.sy
        });
      }

      if (!isPreview) {
        drawPixelGaugeBar(ctx, glowCtx, {
          x: 256,
          y: 14,
          w: 198,
          h: 13,
          ratio: hpSpring.value,
          colorMain: phase >= 3 ? "#7e3ec2" : "#bf7e26",
          colorTop: phase >= 3 ? "#ff7acc" : "#fff0a6",
          segments: 4,
          label: "BOSS HP",
          valueText: `PH ${phase}/4`
        });

        drawPixelGaugeBar(ctx, glowCtx, {
          x: 26,
          y: 14,
          w: 144,
          h: 13,
          ratio: shieldSpring.value,
          colorMain: "#198768",
          colorTop: "#8cf0b6",
          segments: 4,
          label: "SHIELD",
          valueText: `${Math.round(shieldSpring.value * 100)}%`
        });
      }
    },

    // Layer 8 — Foreground Silhouette Framing & Depth-Pass Particles
    renderLayer8({ ctx, W, H, state, time }) {
      const phase = getPhase(state);
      ctx.save();
      ctx.fillStyle = "#0d0b1c";
      ctx.fillRect(0, 0, 10, H);
      ctx.fillRect(W - 10, 0, 10, H);
      ctx.fillRect(0, 0, W, 6);

      const sway = Math.round(Math.sin(time * 1.8) * 1.5);
      if (phase === 1 || phase === 2) {
        // Foreground Hanging Lantern Silhouettes tucked at far frame edges (clear of HUD gauges)
        ctx.fillRect(15 + sway, 34, 2, 14);
        ctx.fillRect(11 + sway, 48, 10, 13);
        ctx.fillRect(W - 17 - sway, 34, 2, 14);
        ctx.fillRect(W - 21 - sway, 48, 10, 13);
      } else {
        // Foreground Clockwork Bracket Silhouettes
        ctx.fillRect(10, H - 18, 20, 18);
        ctx.fillRect(W - 30, H - 18, 20, 18);
      }
      ctx.restore();
    },

    // Layer 9 — HD-2D Dynamic Lighting Registration
    renderLayer9({ state, aspect, H, setAmbient, addLight }) {
      const phase = getPhase(state);
      const pal = CAMPAIGN_PALETTES.neon_nostalgia.phases[phase];
      const floorY = computeFloorY(H, aspect);
      setAmbient(pal.ambient, pal.ambientAlpha);

      if (phase === 3) {
        addLight(104, floorY - 30, 72, "#fad678", 0.68, 0.07);
        addLight(356, floorY - 34, 88, "#8cf2ff", 0.82, 0.09);
        addLight(240, floorY - 26, 62, "#ff7acc", 0.6, 0.12);
      } else {
        for (const lx of [68, 224, 412]) {
          addLight(lx, floorY - 42, 62, pal.keyLight, 0.72, 0.09);
        }
        if (state.status !== "victory") {
          addLight(358, floorY - 40, phase === 4 ? 96 : 78, pal.rimLight, 0.84, 0.08);
        }
      }
    }
  };
}

export function createSpellSceneMap() {
  return {
    obsidian_banquet: createObsidianBanquetScene(),
    neon_nostalgia: createNeonNostalgiaScene()
  };
}

/**
 * Live 160x90 Marquee Preview State Generator (cycles phases & combat motion smoothly).
 */
export function buildPreviewDemoState(time, campaignId) {
  const isP4 = campaignId === "neon_nostalgia";
  const maxPhases = isP4 ? 4 : 3;
  const phase = (Math.floor(time * 0.22) % maxPhases) + 1;
  const bossMaxHp = isP4 ? 1200 : 900;
  const hpRatio = 1 - ((phase - 1 + 0.35 + Math.sin(time * 1.4) * 0.08) / maxPhases);

  return {
    isPreview: true,
    campaignId,
    grade: isP4 ? "p4" : "p3",
    phase,
    bossHp: Math.round(bossMaxHp * Math.max(0.12, Math.min(0.96, hpRatio))),
    bossMaxHp,
    shieldHp: 88,
    shieldMaxHp: 100,
    maxStreak: Math.floor(time) % 5 >= 2 ? 4 : 1,
    telegraph: {
      active: Math.sin(time * 0.9) > 0.78,
      remainingSec: 3.2,
      shieldReady: Math.sin(time * 2.2) > 0
    }
  };
}

/**
 * Renders 1 highlighted pixel student sprite ("by yourself") vs 3 highlighted student sprites ("by yourselves")
 * onto a dedicated prompt companion canvas (Zero SVG, Zero Emoji).
 */
export function paintReflexiveCueCanvas(canvas, count = 1, time = 0) {
  if (!canvas || typeof canvas.getContext !== "function") return;
  const dpr = Math.min(2, typeof window !== "undefined" ? window.devicePixelRatio || 1 : 1);
  const cssW = count > 1 ? 116 : 78;
  const cssH = 48;
  canvas.width = Math.round(cssW * dpr);
  canvas.height = Math.round(cssH * dpr);
  canvas.style.width = `${cssW}px`;
  canvas.style.height = `${cssH}px`;
  canvas.style.imageRendering = "pixelated";

  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.imageSmoothingEnabled = false;
  ctx.fillStyle = "#141028";
  ctx.fillRect(0, 0, cssW, cssH);
  ctx.strokeStyle = count > 1 ? "#8cf2ff" : "#f7cc45";
  ctx.lineWidth = 2;
  ctx.strokeRect(1, 1, cssW - 2, cssH - 2);

  const roles = ["student_striker", "student_tank", "student_medic"];
  const total = count > 1 ? 3 : 1;
  for (let i = 0; i < total; i += 1) {
    const cx = total === 1 ? cssW * 0.5 : 22 + i * 36;
    const cy = 20;
    drawDitheredHalo(ctx, cx, cy, 13, count > 1 ? "#8cf2ff" : "#fff0a6", 0.38);
    drawPixelSprite(ctx, roles[i % roles.length], Math.floor(time * 6 + i), cx, cy, 1.45);
  }

  drawPixelCallout(ctx, cssW * 0.5, 39, total === 1 ? "1 STUDENT" : "3 STUDENTS", count > 1 ? "#8cf2ff" : "#fff0a6", 0.9, {
    maxWidth: cssW - 8
  });
}

/**
 * Renders crisp 16x16 pixel role/mode crests (sword, shield, medic, banquet, clockwork) onto HUD badges.
 */
export function paintPixelCrestCanvas(canvas, kind = "striker") {
  if (!canvas || typeof canvas.getContext !== "function") return;
  const dpr = Math.min(2, typeof window !== "undefined" ? window.devicePixelRatio || 1 : 1);
  const size = Number(canvas.dataset.cssSize) || canvas.width || 24;
  canvas.dataset.cssSize = String(size);
  canvas.width = Math.round(size * dpr);
  canvas.height = Math.round(size * dpr);
  canvas.style.width = `${size}px`;
  canvas.style.height = `${size}px`;
  canvas.style.imageRendering = "pixelated";

  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.imageSmoothingEnabled = false;

  const GRIDS = {
    striker: [
      ".......IW.",
      "......IWI.",
      ".....IWI..",
      "..Y.IWI...",
      "...YWI....",
      "..CYY.....",
      ".C..Y....."
    ],
    tank: [
      ".TTTTTTTT.",
      "TiWWWWWWiT",
      "TiTTTTTTT.",
      ".TiTTTTT..",
      "..TiTTT...",
      "...TTT....",
      "....T....."
    ],
    medic: [
      "...JJJJ...",
      "...JWJJ...",
      "JJJJWJJJJJ",
      "JWWWWWWWWJ",
      "JJJJJJJJJJ",
      "...JJJJ...",
      "...JJJJ..."
    ],
    banquet: [
      "..y..u..y.",
      ".CCCCCCCC.",
      "CCuWWWWuCC",
      ".CCCCCCCC.",
      "..sMMMMs..",
      ".sSSSSSSs."
    ],
    clockwork: [
      "...YYYY...",
      ".YYiWWiYY.",
      "YYiWTTWiYY",
      "YYiWTTWiYY",
      ".YYiWWiYY.",
      "...YYYY..."
    ]
  };

  const grid = GRIDS[kind] || GRIDS.striker;
  const rows = grid.length;
  const cols = grid[0].length;
  const px = Math.max(1, Math.floor(Math.min(canvas.width / (cols + 2), canvas.height / (rows + 2))));
  const ox = Math.round((canvas.width - cols * px) * 0.5);
  const oy = Math.round((canvas.height - rows * px) * 0.5);

  const mapColor = (ch) => {
    if (ch === ".") return null;
    if (ch === "W") return "#fdf6e2";
    if (ch === "I" || ch === "i") return "#8cf2ff";
    if (ch === "T") return "#2f64cf";
    if (ch === "J") return "#2ec489";
    if (ch === "Y" || ch === "y" || ch === "u") return "#f7cc45";
    if (ch === "C") return "#c9244d";
    return "#53628f";
  };

  for (let r = 0; r < rows; r += 1) {
    for (let c = 0; c < cols; c += 1) {
      if (!mapColor(grid[r][c])) continue;
      ctx.fillStyle = "#0d0b1c";
      ctx.fillRect(ox + c * px - 1, oy + r * px - 1, px + 2, px + 2);
    }
  }
  for (let r = 0; r < rows; r += 1) {
    for (let c = 0; c < cols; c += 1) {
      const col = mapColor(grid[r][c]);
      if (!col) continue;
      ctx.fillStyle = col;
      ctx.fillRect(ox + c * px, oy + r * px, px, px);
    }
  }
}
