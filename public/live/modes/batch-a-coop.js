// Batch A — 9 Bespoke 10-Layer Full-Room Co-Op Renderers (Modes 28-36)
// 28. Clockwork Vault Heist (BRUSHED_TACTILE_DIORAMA)
// 29. Lighthouse Fogbreak (CINEMATIC_NOIR_VOLUMETRIC)
// 30. Blackout Skyline (CINEMATIC_NOIR_VOLUMETRIC)
// 31. Abyssal Flare Dive (CINEMATIC_NOIR_VOLUMETRIC)
// 32. Midnight Orchestra Rescue (CINEMATIC_NOIR_VOLUMETRIC + 6-Stem Live Sequencer)
// 33. Ant Colony Picnic Heist (PIXEL_HD2D)
// 34. Chameleon Camouflage Stealth (CINEMATIC_NOIR_VOLUMETRIC)
// 35. Mega Arcade Claw Drop (BRUSHED_TACTILE_DIORAMA)
// 36. Pinball Fever Cabinet (BRUSHED_TACTILE_DIORAMA)
// Strictly ZERO Unicode emojis, ZERO SVG elements, ZERO style mixing, ZERO pure #000000/#FFFFFF.

import {
  BIOME_PALETTES,
  drawBayerBackdrop,
  drawBayerLightCone,
  fillTiledRect
} from "../live-pixel-atlas.js?v=4";
import {
  drawCausticLiquid,
  drawDiegeticBar,
  drawForegroundFrame,
  drawNativePipelineDome,
  drawSmoothVolumetricCone,
  drawTexturedBevelPanel,
  hexAlpha,
  lerpHex,
  traceRoundRect
} from "../live-stage.js?v=5";

function clampNum(val, lo, hi, fallback) {
  const n = Number(val);
  return Number.isFinite(n) ? Math.max(lo, Math.min(hi, n)) : fallback;
}

/* =========================================================================
   28. CLOCKWORK VAULT HEIST — Steampunk Brass Bank Vault (BRUSHED_TACTILE_DIORAMA)
   ========================================================================= */
function createClockworkVaultMode() {
  return {
    pipeline: "BRUSHED_TACTILE_DIORAMA",
    onEvent(ev, stage) {
      if (ev.type === "vault_gear_tick") stage.audio?.play("winch_ratchet");
      else if (ev.type === "vault_pin_rattle") {
        stage.audio?.play("steam_hiss");
        stage.vfx.burstSmoke(240, 128, 10, { color: "#cfe2f5" });
      } else if (ev.type === "vault_ring_locked") {
        stage.audio?.play("blast_door_slam");
        stage.vfx.heavyImpact(240, 128, "#f7d47c", 0.9, 210);
        stage.vfx.spawnCallout(240, 82, `TUMBLER #${ev.rings_locked} LOCKED!`, { color: "#f7d47c" });
      }
    },
    step({ dt, vfx }) {
      if (Math.random() < dt * 7) vfx.burstSmoke(126, 186, 1, { color: "#cfe2f5", vy: -26, size: 4 });
    },
    renderLayer0({ ctx, W, H, tension, time }) {
      drawNativePipelineDome(ctx, W, H, "BRUSHED_TACTILE_DIORAMA", ["#131829", "#222b47", "#3a4566"], tension, time);
    },
    renderLayer1({ ctx, W }) {
      drawTexturedBevelPanel(ctx, 18, 18, W - 36, 198, { baseColor: "#212942", textureId: "brushed_metal", radius: 8, rivets: true });
    },
    renderLayer2({ ctx }) {
      // Copper Pressure Pipes Flanking Vault Door
      for (const px of [52, 74, 406, 428]) {
        drawTexturedBevelPanel(ctx, px - 5, 24, 10, 184, { baseColor: "#9c5e32", litColor: "#f2b880", radius: 3, rivets: false });
      }
    },
    renderLayer3({ ctx, glowCtx, H, time }) {
      const sx = 240 + Math.sin(time * 1.3) * 120;
      drawSmoothVolumetricCone(ctx, glowCtx, sx, 16, 240, H, 14, 90, "#7cc6ff", 0.14);
    },
    renderLayer4({ ctx, time }) {
      // Background Helper Cogwheels
      for (const [gx, gy, dir] of [[116, 86, 1], [364, 86, -1], [116, 172, -1], [364, 172, 1]]) {
        ctx.save();
        ctx.translate(gx, gy);
        ctx.rotate(time * 1.4 * dir);
        ctx.strokeStyle = "#8c6527";
        ctx.lineWidth = 4;
        ctx.setLineDash([5, 4]);
        ctx.beginPath();
        ctx.arc(0, 0, 22, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.restore();
      }
    },
    renderLayer5({ ctx, W, H }) {
      drawTexturedBevelPanel(ctx, 0, 208, W, H - 208, { baseColor: "#1b2238", textureId: "brushed_metal", radius: 0 });
    },
    renderLayer6({ drawScanlineReflection }) {
      drawScanlineReflection(210, 24, 0.22, 0.9, (rCtx) => {
        rCtx.fillStyle = "#f2c45a";
        rCtx.beginPath();
        rCtx.arc(240, 128, 72, 0, Math.PI * 2);
        rCtx.fill();
      });
    },
    renderLayer7({ ctx, glowCtx, modeState, time }) {
      const locked = clampNum(modeState.rings_locked, 0, 5, 3);
      const alarm = clampNum(modeState.alarm_pct, 0, 100, 28);

      // 5 Concentric Rotating Brass & Steel Tumbler Rings
      for (let r = 5; r >= 1; r -= 1) {
        const rad = 18 + r * 13;
        const isLocked = (6 - r) <= locked;
        const ang = isLocked ? 0 : time * (r % 2 === 0 ? 1.4 : -1.1);

        ctx.save();
        ctx.translate(240, 126);
        ctx.rotate(ang);
        ctx.strokeStyle = isLocked ? "#f7d47c" : "#5c6d94";
        ctx.lineWidth = 9;
        ctx.beginPath();
        ctx.arc(0, 0, rad, 0, Math.PI * 2);
        ctx.stroke();

        // Tumbler Notch Keyway
        ctx.fillStyle = isLocked ? "#5be0a6" : "#e84a5f";
        ctx.fillRect(-3.5, -rad - 4.5, 7, 9);
        ctx.restore();
      }

      // Central Gold Bullion Core Glow
      ctx.fillStyle = locked >= 5 ? "#fdf6e2" : "#c98a32";
      ctx.beginPath();
      ctx.arc(240, 126, 15, 0, Math.PI * 2);
      ctx.fill();
      if (glowCtx && locked >= 3) {
        glowCtx.fillStyle = "rgba(247, 212, 124, 0.48)";
        glowCtx.beginPath();
        glowCtx.arc(240, 126, 48, 0, Math.PI * 2);
        glowCtx.fill();
      }

      drawDiegeticBar(ctx, glowCtx, { x: 32, y: 242, w: 204, h: 13, ratio: locked / 5, colorA: "#c98a32", colorB: "#f7d47c", label: `RINGS ${locked}/5`, segments: 5 });
      drawDiegeticBar(ctx, glowCtx, { x: 256, y: 242, w: 192, h: 13, ratio: alarm / 100, colorA: "#9c1f3b", colorB: "#ff6b8b", label: "ALARM", valueText: `${alarm}%` });
    },
    renderLayer8({ ctx, W, H, time }) {
      drawForegroundFrame(ctx, W, H, time, "pillars");
    },
    renderLayer9({ setAmbient, addLight }) {
      setAmbient("#101426", 0.26);
      addLight(240, 126, 105, "#f7d47c", 0.82, 0.05);
    }
  };
}

/* =========================================================================
   29. LIGHTHOUSE FOGBREAK — Stormy Harbor Channel (CINEMATIC_NOIR_VOLUMETRIC)
   ========================================================================= */
function createLighthouseFogMode() {
  return {
    pipeline: "CINEMATIC_NOIR_VOLUMETRIC",
    onEvent(ev, stage) {
      if (ev.type === "fresnel_polish") stage.audio?.play("charge_sweep");
      else if (ev.type === "ship_channel_clear") {
        stage.audio?.play("foghorn_drone");
        stage.vfx.spawnCallout(260, 134, "CHANNEL CLEAR!", { color: "#fae69e" });
      }
    },
    step({ dt, vfx, W, H }) {
      if (Math.random() < dt * 22) vfx.spawnWeather(W, H, "rain", 2, { groundY: 202 });
    },
    renderLayer0({ ctx, W, H, tension, time }) {
      drawNativePipelineDome(ctx, W, H, "CINEMATIC_NOIR_VOLUMETRIC", ["#090e1c", "#12213b", "#1e3759"], tension, time);
    },
    renderLayer1({ ctx, W }) {
      // Jagged Wet Harbor Sea-Cliffs
      ctx.fillStyle = "#0e1729";
      ctx.beginPath();
      ctx.moveTo(0, 196);
      ctx.lineTo(48, 92);
      ctx.lineTo(118, 186);
      ctx.lineTo(318, 192);
      ctx.lineTo(392, 114);
      ctx.lineTo(W, 178);
      ctx.lineTo(W, 210);
      ctx.lineTo(0, 210);
      ctx.closePath();
      ctx.fill();
    },
    renderLayer2({ ctx }) {
      // Stone Lighthouse Tower on Left Promontory
      drawTexturedBevelPanel(ctx, 62, 62, 26, 124, { baseColor: "#263854", litColor: "#eef8fc", textureId: "noir_marble", radius: 3, rivets: false });
      drawTexturedBevelPanel(ctx, 58, 46, 34, 18, { baseColor: "#c98a32", litColor: "#fdf6e2", radius: 3 });
    },
    renderLayer3({ ctx, glowCtx, modeState, time }) {
      const watt = clampNum(modeState.beam_wattage, 15, 100, 76);
      const dstX = 340 + Math.sin(time * 1.1) * 70;
      const coneW = 36 + (watt / 100) * 110;
      drawSmoothVolumetricCone(ctx, glowCtx, 75, 55, dstX, 198, 12, coneW, "#fae69e", 0.14 + (watt / 100) * 0.24);
    },
    renderLayer4({ ctx, W, time }) {
      // Drifting Harbor Fog Sheets
      ctx.fillStyle = "rgba(158, 196, 224, 0.12)";
      for (let i = 0; i < 4; i += 1) {
        const fx = ((i * 140 + time * 18) % (W + 120)) - 60;
        ctx.beginPath();
        ctx.ellipse(fx, 156 + (i % 2) * 16, 78, 14, 0, 0, Math.PI * 2);
        ctx.fill();
      }
    },
    renderLayer5({ ctx, glowCtx, W, H, time }) {
      drawCausticLiquid(ctx, glowCtx, 0, 188, W, H - 188, 1, "#5ec8f8", "#0b182e", time);
    },
    renderLayer6({ drawScanlineReflection }) {
      drawScanlineReflection(190, 36, 0.32, 1.8, (rCtx) => {
        rCtx.fillStyle = "#fae69e";
        rCtx.fillRect(64, 48, 22, 130);
      });
    },
    renderLayer7({ ctx, glowCtx, modeState, time }) {
      const prog = clampNum(modeState.ship_progress, 0, 100, 52);
      const watt = clampNum(modeState.beam_wattage, 15, 100, 76);
      const sx = 392 - (prog / 100) * 230;
      const sy = 184 + Math.sin(time * 2.6) * 2.5;

      // Steel Cargo Vessel Threading Reefs
      ctx.save();
      ctx.translate(sx, sy);
      ctx.rotate(Math.sin(time * 2.2) * 0.04);
      ctx.fillStyle = "#192a45";
      ctx.strokeStyle = "#9ef2ff";
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(-28, -4);
      ctx.lineTo(26, -4);
      ctx.lineTo(20, 7);
      ctx.lineTo(-22, 7);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#d95b43";
      ctx.fillRect(-12, -12, 18, 8);
      ctx.fillStyle = "#fae69e";
      ctx.fillRect(8, -15, 8, 11);
      ctx.restore();

      drawDiegeticBar(ctx, glowCtx, { x: 84, y: 242, w: 312, h: 13, ratio: watt / 100, colorA: "#20a4c9", colorB: "#fae69e", label: `FRESNEL ${watt}%`, valueText: `HARBOR ${prog}%` });
    },
    renderLayer8({ ctx, W, H, time }) {
      drawForegroundFrame(ctx, W, H, time, "pillars");
    },
    renderLayer9({ setAmbient, addLight }) {
      setAmbient("#070c1a", 0.36);
      addLight(75, 55, 95, "#fae69e", 0.92, 0.04);
    }
  };
}

/* =========================================================================
   30. BLACKOUT SKYLINE — Rain-Soaked Metropolis (CINEMATIC_NOIR_VOLUMETRIC)
   ========================================================================= */
function createBlackoutSkylineMode() {
  return {
    pipeline: "CINEMATIC_NOIR_VOLUMETRIC",
    onEvent(ev, stage) {
      if (ev.type === "relay_arc") stage.audio?.play("charge_sweep");
      else if (ev.type === "district_energized") {
        stage.audio?.play("breaker_snap");
        stage.audio?.play("correct_chime");
        stage.vfx.heavyImpact(60 + (Number(ev.districts_lit) || 1) * 62, 136, "#fae69e", 0.95, 200);
      } else if (ev.type === "transformer_fault") {
        stage.audio?.play("wrong_buzz");
        stage.vfx.burstSparks(240, 120, 16, { color: "#ff6b8b" });
      }
    },
    step({ dt, vfx, W, H }) {
      if (Math.random() < dt * 20) vfx.spawnWeather(W, H, "rain", 2, { groundY: 202 });
    },
    renderLayer0({ ctx, W, H, tension, time }) {
      drawNativePipelineDome(ctx, W, H, "CINEMATIC_NOIR_VOLUMETRIC", ["#070b17", "#0f1a30", "#1a2d4d"], tension, time);
    },
    renderLayer1({ ctx, W }) {
      // Distant Suspension Bridge Silhouette
      ctx.strokeStyle = "#1c3052";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, 164);
      ctx.quadraticCurveTo(W * 0.5, 128, W, 164);
      ctx.stroke();
    },
    renderLayer2({ ctx, glowCtx, modeState }) {
      const litCount = clampNum(modeState.districts_lit, 0, 6, 4);
      // 6 Skyscraper Districts Blooming from Noir Silhouette into Warm Amber & Cyan Life
      for (let d = 0; d < 6; d += 1) {
        const bx = 26 + d * 72;
        const bh = 78 + ((d * 23) % 48);
        const by = 196 - bh;
        const isLit = d < litCount;

        drawTexturedBevelPanel(ctx, bx, by, 54, bh, {
          baseColor: isLit ? "#192b4a" : "#0d1424",
          textureId: "noir_marble",
          radius: 2,
          rivets: false
        });

        if (isLit) {
          for (let wy = by + 8; wy < 190; wy += 9) {
            for (let wx = bx + 6; wx < bx + 48; wx += 9) {
              if ((wx + wy + d) % 3 !== 0) {
                const col = (wx + d) % 2 === 0 ? "#fae69e" : "#9ef2ff";
                ctx.fillStyle = col;
                ctx.fillRect(wx, wy, 4, 5);
              }
            }
          }
          if (glowCtx) {
            glowCtx.fillStyle = "rgba(250, 230, 158, 0.25)";
            glowCtx.fillRect(bx, by, 54, bh);
          }
        }
      }
    },
    renderLayer3({ ctx, glowCtx, modeState, H }) {
      const litCount = clampNum(modeState.districts_lit, 0, 6, 4);
      for (let d = 0; d < litCount; d += 2) {
        drawSmoothVolumetricCone(ctx, glowCtx, 53 + d * 72, 92, 53 + d * 72, H, 8, 56, "#9ef2ff", 0.12);
      }
    },
    renderLayer4({ ctx, glowCtx, modeState, time }) {
      // Overhead High-Voltage Power Cables & Traveling Surge Pulse
      const litCount = clampNum(modeState.districts_lit, 0, 6, 4);
      ctx.strokeStyle = "#3b5882";
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      for (let d = 0; d < 5; d += 1) {
        const x0 = 53 + d * 72;
        const x1 = 53 + (d + 1) * 72;
        ctx.moveTo(x0, 96);
        ctx.quadraticCurveTo((x0 + x1) * 0.5, 112, x1, 96);
      }
      ctx.stroke();

      const px = 53 + ((time * 95) % Math.max(72, litCount * 72));
      ctx.fillStyle = "#9ef2ff";
      ctx.beginPath();
      ctx.arc(px, 102, 3.5, 0, Math.PI * 2);
      ctx.fill();
      if (glowCtx) {
        glowCtx.fillStyle = "#9ef2ff";
        glowCtx.beginPath();
        glowCtx.arc(px, 102, 10, 0, Math.PI * 2);
        glowCtx.fill();
      }
    },
    renderLayer5({ ctx, glowCtx, W, H, time }) {
      drawCausticLiquid(ctx, glowCtx, 0, 196, W, H - 196, 1, "#5ec8f8", "#0a1326", time);
    },
    renderLayer6({ modeState, drawScanlineReflection }) {
      const litCount = clampNum(modeState.districts_lit, 0, 6, 4);
      drawScanlineReflection(198, 36, 0.34, 1.6, (rCtx) => {
        for (let d = 0; d < litCount; d += 1) {
          rCtx.fillStyle = d % 2 === 0 ? "#fae69e" : "#9ef2ff";
          rCtx.fillRect(32 + d * 72, 140, 42, 54);
        }
      });
    },
    renderLayer7({ ctx, glowCtx, modeState }) {
      const litCount = clampNum(modeState.districts_lit, 0, 6, 4);
      drawDiegeticBar(ctx, glowCtx, {
        x: 84,
        y: 242,
        w: 312,
        h: 13,
        ratio: litCount / 6,
        colorA: "#20a4c9",
        colorB: "#fae69e",
        label: `DISTRICTS LIT ${litCount}/6`,
        valueText: `${modeState.grid_charge || 0}% RELAY`,
        segments: 6
      });
    },
    renderLayer8({ ctx, W, H, time }) {
      drawForegroundFrame(ctx, W, H, time, "pillars");
    },
    renderLayer9({ setAmbient, addLight, modeState }) {
      const litCount = clampNum(modeState.districts_lit, 0, 6, 4);
      setAmbient("#060a17", 0.38 - litCount * 0.03);
      for (let d = 0; d < litCount; d += 1) {
        addLight(53 + d * 72, 148, 64, d % 2 === 0 ? "#fae69e" : "#9ef2ff", 0.72, 0.05);
      }
    }
  };
}

/* =========================================================================
   31. ABYSSAL FLARE DIVE — Deep-Ocean Trench Bell (CINEMATIC_NOIR_VOLUMETRIC)
   ========================================================================= */
function createAbyssalFlareMode() {
  return {
    pipeline: "CINEMATIC_NOIR_VOLUMETRIC",
    onEvent(ev, stage) {
      if (ev.type === "sonar_pulse" || ev.type === "abyssal_flare_launch") {
        stage.audio?.play("sonar_ping");
        stage.vfx.spawnShockwave(240, 128, { color: "#9ef2ff", endSize: 110, maxLife: 0.55 });
      } else if (ev.type === "floodlight_dim") {
        stage.audio?.play("hull_groan");
      }
    },
    step({ dt, vfx, W, H }) {
      if (Math.random() < dt * 12) vfx.spawnWeather(W, H, "spores", 1, { color: "#9ef2ff" });
    },
    renderLayer0({ ctx, W, H, tension, time }) {
      drawNativePipelineDome(ctx, W, H, "CINEMATIC_NOIR_VOLUMETRIC", ["#060b18", "#0a1930", "#0e2a47"], tension, time);
    },
    renderLayer1({ ctx, W, H }) {
      // Craggy Deep-Trench Walls
      ctx.fillStyle = "#081224";
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(78, 0);
      ctx.lineTo(52, H * 0.5);
      ctx.lineTo(92, H);
      ctx.lineTo(0, H);
      ctx.closePath();
      ctx.fill();

      ctx.beginPath();
      ctx.moveTo(W, 0);
      ctx.lineTo(W - 78, 0);
      ctx.lineTo(W - 52, H * 0.5);
      ctx.lineTo(W - 92, H);
      ctx.lineTo(W, H);
      ctx.closePath();
      ctx.fill();
    },
    renderLayer2({ ctx, glowCtx, time }) {
      // Bioluminescent Hydrothermal Trench Vents & Pulsing Jellyfish
      for (let j = 0; j < 4; j += 1) {
        const jx = 96 + j * 94 + Math.sin(time * 1.4 + j) * 10;
        const jy = 186 - ((time * 14 + j * 38) % 120);
        ctx.fillStyle = "rgba(158, 242, 255, 0.42)";
        ctx.beginPath();
        ctx.arc(jx, jy, 6, Math.PI, 0);
        ctx.fill();
        if (glowCtx) {
          glowCtx.fillStyle = "rgba(32, 164, 201, 0.36)";
          glowCtx.beginPath();
          glowCtx.arc(jx, jy, 12, 0, Math.PI * 2);
          glowCtx.fill();
        }
      }
    },
    renderLayer3({ ctx, glowCtx, H, time }) {
      const sway = Math.sin(time * 1.2) * 32;
      drawSmoothVolumetricCone(ctx, glowCtx, 240, 134, 180 + sway, H, 18, 96, "#9ef2ff", 0.2);
      drawSmoothVolumetricCone(ctx, glowCtx, 240, 134, 300 + sway, H, 18, 96, "#fae69e", 0.16);
    },
    renderLayer4({ ctx, modeState, time }) {
      // Encroaching Abyssal Shadow Tentacles from Trench Darkness
      const dist = clampNum(modeState.shadow_dist, 15, 100, 68);
      const reach = (100 - dist) * 1.2;
      ctx.strokeStyle = "#060914";
      ctx.lineWidth = 7;
      ctx.lineCap = "round";
      for (let i = 0; i < 4; i += 1) {
        const isLeft = i % 2 === 0;
        const sy = 90 + i * 32;
        const tipX = isLeft ? 54 + reach : 426 - reach;
        ctx.beginPath();
        ctx.moveTo(isLeft ? 0 : 480, sy);
        ctx.quadraticCurveTo((isLeft ? 28 : 452), sy + Math.sin(time * 3 + i) * 14, tipX, sy - 6);
        ctx.stroke();
      }
    },
    renderLayer5() {},
    renderLayer6() {},
    renderLayer7({ ctx, glowCtx, modeState, time }) {
      const depth = clampNum(modeState.depth_m, 200, 1000, 640);
      const by = 118 + Math.sin(time * 2) * 4;

      // Heavy Hoist Chain
      ctx.strokeStyle = "#5c7599";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(240, 0);
      ctx.lineTo(240, by - 28);
      ctx.stroke();

      // Riveted Brass-and-Steel Diving Bell Sphere + Glowing Porthole
      drawTexturedBevelPanel(ctx, 214, by - 26, 52, 54, {
        baseColor: "#263b5e",
        litColor: "#9ef2ff",
        textureId: "brushed_metal",
        radius: 22,
        rivets: true
      });
      ctx.fillStyle = "#fae69e";
      ctx.beginPath();
      ctx.arc(240, by, 11, 0, Math.PI * 2);
      ctx.fill();
      if (glowCtx) {
        glowCtx.fillStyle = "rgba(250, 230, 158, 0.62)";
        glowCtx.beginPath();
        glowCtx.arc(240, by, 24, 0, Math.PI * 2);
        glowCtx.fill();
      }

      drawDiegeticBar(ctx, glowCtx, {
        x: 84,
        y: 242,
        w: 312,
        h: 13,
        ratio: depth / 1000,
        colorA: "#20a4c9",
        colorB: "#9ef2ff",
        label: `DEPTH ${depth}M / 1000M`,
        valueText: `HULL ${modeState.hull_hp ?? 100}%`
      });
    },
    renderLayer8({ ctx, W, H, time }) {
      drawForegroundFrame(ctx, W, H, time, "pillars");
    },
    renderLayer9({ setAmbient, addLight, time }) {
      setAmbient("#040814", 0.42);
      addLight(240, 118 + Math.sin(time * 2) * 4, 115, "#9ef2ff", 0.88, 0.05);
    }
  };
}

/* =========================================================================
   32. MIDNIGHT ORCHESTRA RESCUE — Grand Concert Hall + 6-Stem Live Symphony
   ========================================================================= */
function createMidnightOrchestraMode() {
  const SECTIONS = ["PERC", "BASS", "WINDS", "STRINGS", "BRASS", "ORGAN"];
  const SEC_COLORS = ["#f26b83", "#f79438", "#5be0a6", "#5ec8f8", "#fae69e", "#cfa8f8"];
  let lastSyncedCount = -1;

  return {
    pipeline: "CINEMATIC_NOIR_VOLUMETRIC",
    onEnter() {
      lastSyncedCount = -1;
    },
    onExit(stage) {
      lastSyncedCount = -1;
      if (!stage.isPreview) stage.audio?.stopStemLoop?.();
    },
    onEvent(ev, stage) {
      if (ev.type === "note_spark" || ev.type === "orchestra_section_awake") {
        stage.vfx.spawnMusicGlyphs(100 + Math.random() * 280, 156, 6);
      } else if (ev.type === "sour_note") {
        stage.audio?.play("sour_trombone");
        stage.vfx.burstDebris(240, 168, 8, { color: "#eef8fc", groundY: 214 });
      }
    },
    step({ modeState, audio, isPreview, dt, vfx }) {
      const awake = clampNum(modeState.sections_awake, 1, 6, 4);
      if (!isPreview && audio?.syncOrchestraSections && awake !== lastSyncedCount) {
        lastSyncedCount = awake;
        audio.syncOrchestraSections(awake, 114);
      }
      if (Math.random() < dt * (2 + awake * 1.4)) {
        const idx = Math.floor(Math.random() * awake);
        vfx.spawnMusicGlyphs(68 + idx * 68, 164, 1, { colors: [SEC_COLORS[idx]] });
      }
    },
    renderLayer0({ ctx, W, H, tension, time }) {
      drawNativePipelineDome(ctx, W, H, "CINEMATIC_NOIR_VOLUMETRIC", ["#0a0b1a", "#17142e", "#2b1e3d"], tension, time);
    },
    renderLayer1({ ctx, modeState }) {
      // Towering Brass Pipe-Organ Facade in Rear Concert Arch
      const organLit = clampNum(modeState.sections_awake, 1, 6, 4) >= 6;
      for (let p = 0; p < 13; p += 1) {
        const ph = 42 + (6 - Math.abs(p - 6)) * 9;
        const px = 166 + p * 12;
        drawTexturedBevelPanel(ctx, px, 128 - ph, 9, ph, {
          baseColor: organLit ? "#c99236" : "#262842",
          litColor: organLit ? "#fdf6e2" : "#4a5278",
          radius: 2,
          rivets: false
        });
      }
    },
    renderLayer2({ ctx, W }) {
      // Velvet Balcony Boxes
      drawTexturedBevelPanel(ctx, 18, 92, 96, 26, { baseColor: "#4a1730", radius: 4 });
      drawTexturedBevelPanel(ctx, W - 114, 92, 96, 26, { baseColor: "#4a1730", radius: 4 });
    },
    renderLayer3({ ctx, glowCtx, modeState, H }) {
      const awake = clampNum(modeState.sections_awake, 1, 6, 4);
      for (let i = 0; i < awake; i += 1) {
        const sx = 68 + i * 68;
        drawSmoothVolumetricCone(ctx, glowCtx, sx, 12, sx, H - 48, 10, 52, SEC_COLORS[i], 0.2);
      }
    },
    renderLayer4({ ctx, glowCtx, modeState, time }) {
      // Beat-Synced Flowing Golden Symphony Ribbons Across Hall
      const awake = clampNum(modeState.sections_awake, 1, 6, 4);
      ctx.strokeStyle = "#fae69e";
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      for (let x = 36; x <= 444; x += 12) {
        const y = 74 + Math.sin(x * 0.03 + time * 5) * (3 + awake * 2);
        if (x === 36) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
      if (glowCtx) {
        glowCtx.strokeStyle = "rgba(250, 230, 158, 0.45)";
        glowCtx.lineWidth = 4;
        glowCtx.stroke();
      }
    },
    renderLayer5({ ctx, W, H }) {
      // Polished Mahogany Concert Stage Amphitheater
      drawTexturedBevelPanel(ctx, 14, 186, W - 28, H - 186, {
        baseColor: "#4f2b22",
        textureId: "oak_wood",
        textureAlpha: 0.35,
        radius: 6
      });
    },
    renderLayer6({ modeState, drawScanlineReflection }) {
      const awake = clampNum(modeState.sections_awake, 1, 6, 4);
      drawScanlineReflection(192, 26, 0.26, 0.9, (rCtx) => {
        for (let i = 0; i < awake; i += 1) {
          rCtx.fillStyle = SEC_COLORS[i];
          rCtx.beginPath();
          rCtx.arc(68 + i * 68, 174, 12, 0, Math.PI * 2);
          rCtx.fill();
        }
      });
    },
    renderLayer7({ ctx, glowCtx, modeState, time }) {
      const awake = clampNum(modeState.sections_awake, 1, 6, 4);
      for (let i = 0; i < 6; i += 1) {
        const sx = 68 + i * 68;
        const lit = i < awake;
        const beat = lit ? Math.abs(Math.sin(time * 5.9 + i * 0.4)) * 3.5 : 0;

        // Musician Stand & Instrument Silhouette
        drawTexturedBevelPanel(ctx, sx - 18, 174, 36, 12, {
          baseColor: lit ? "#78482c" : "#1c2036",
          litColor: lit ? SEC_COLORS[i] : "#323859",
          radius: 3
        });
        ctx.fillStyle = lit ? SEC_COLORS[i] : "#252a45";
        ctx.beginPath();
        ctx.arc(sx, 162 - beat, 8.5, 0, Math.PI * 2);
        ctx.fill();

        if (!ctx.__isPreview && ctx.__hiDpiQueue) {
          ctx.__hiDpiQueue.push({
            kind: "callout",
            x: sx,
            y: 196,
            text: SECTIONS[i],
            color: lit ? SEC_COLORS[i] : "#64748b",
            scale: 0.76
          });
        }
      }

      drawDiegeticBar(ctx, glowCtx, {
        x: 84,
        y: 242,
        w: 312,
        h: 13,
        ratio: awake / 6,
        colorA: "#d9385a",
        colorB: "#fae69e",
        label: `SYMPHONY STEMS ${awake}/6`,
        valueText: "114 BPM SYNC",
        segments: 6
      });
    },
    renderLayer8({ ctx, W, H, time }) {
      drawForegroundFrame(ctx, W, H, time, "pillars");
    },
    renderLayer9({ setAmbient, addLight, modeState }) {
      const awake = clampNum(modeState.sections_awake, 1, 6, 4);
      setAmbient("#070816", 0.38 - awake * 0.03);
      for (let i = 0; i < awake; i += 1) {
        addLight(68 + i * 68, 166, 58, SEC_COLORS[i], 0.78, 0.05);
      }
    }
  };
}

/* =========================================================================
   33. ANT COLONY PICNIC HEIST — Macro Grass & Blanket (PIXEL_HD2D)
   ========================================================================= */
function createAntPicnicMode() {
  return {
    pipeline: "PIXEL_HD2D",
    onEvent(ev, stage) {
      if (ev.type === "ant_march") stage.audio?.play("ant_marimba");
      else if (ev.type === "picnic_slice_stored") {
        stage.audio?.play("victory_climax");
        stage.vfx.burstConfetti(398, 178, 22);
        stage.vfx.spawnCallout(398, 140, `SLICE #${ev.slices_hauled} STORED!`, { color: "#fff0a6" });
      } else if (ev.type === "ant_crumb_scatter") {
        stage.audio?.play("sneaker_thump");
        stage.vfx.addTrauma(0.32);
        stage.vfx.burstDebris(220, 174, 12, { color: "#fae3b4", groundY: 196 });
      }
    },
    step({ dt, vfx, W, H }) {
      if (Math.random() < dt * 8) vfx.spawnWeather(W, H, "motes", 1, { color: "#fff0a6" });
    },
    renderLayer0({ ctx, W, H, tension }) {
      drawBayerBackdrop(ctx, W, H, BIOME_PALETTES.sky_sanctuary.sky, tension);
    },
    renderLayer1({ ctx, W, time }) {
      // Macro Towering Emerald Grass Blades in Background
      const sway = Math.round(Math.sin(time * 1.8) * 3);
      for (let x = 10; x < W; x += 26) {
        const gh = 84 + ((x * 13) % 58);
        ctx.fillStyle = (x / 26) % 2 === 0 ? "#246b4b" : "#369663";
        ctx.fillRect(x + sway, 176 - gh, 9, gh);
        ctx.fillStyle = "#8cf0b6";
        ctx.fillRect(x + sway, 176 - gh, 2, gh);
      }
    },
    renderLayer2({ ctx }) {
      // Woven Wicker Picnic Basket in Midground
      fillTiledRect(ctx, "wood_grain", 26, 108, 86, 68, { topTrim: "#fae3b4", borderInk: true });
    },
    renderLayer3({ ctx, H }) {
      drawBayerLightCone(ctx, 180, 0, 230, H, 36, 140, "#fff0a6", 0.14);
    },
    renderLayer4({ ctx, modeState, time }) {
      // Looming Sparrow / Sneaker Shadow Sweeping Overhead
      const danger = clampNum(modeState.shadow_close, 0, 100, 25);
      const sx = Math.round(210 + Math.sin(time * 1.7) * 70);
      const sw = 44 + Math.round(danger * 0.55);
      ctx.fillStyle = "rgba(13, 11, 28, 0.34)";
      ctx.fillRect(sx - Math.round(sw * 0.5), 186, sw, 10);
    },
    renderLayer5({ ctx, W, H }) {
      // Crisp Pixel Red-and-Cream Checkered Picnic Blanket + Ant Tunnel Mound
      for (let y = 176; y < H; y += 16) {
        for (let x = 0; x < W; x += 16) {
          const even = ((x / 16) + (y / 16)) % 2 === 0;
          ctx.fillStyle = even ? "#d9264e" : "#fdf6e2";
          ctx.fillRect(x, y, 16, 16);
        }
      }
      fillTiledRect(ctx, "sandy_dune", 374, 166, 66, 26, { topTrim: "#c77d46", borderInk: true });
      ctx.fillStyle = "#151329";
      ctx.fillRect(394, 174, 26, 18);
    },
    renderLayer6() {},
    renderLayer7({ ctx, glowCtx, modeState, time }) {
      const prog = clampNum(modeState.food_progress, 0, 100, 62);
      const fx = Math.round(124 + (prog / 100) * 246);
      const bob = Math.floor(time * 10) % 2;

      // Giant Pixel Strawberry Shortcake Slice Being Hauled Overhead!
      const sy = 152 - bob;
      ctx.fillStyle = "#151329";
      ctx.fillRect(fx - 25, sy - 21, 50, 28);
      ctx.fillStyle = "#fae3b4"; // Sponge cake
      ctx.fillRect(fx - 24, sy - 14, 48, 20);
      ctx.fillStyle = "#fdf6e2"; // Whipped cream layers
      ctx.fillRect(fx - 24, sy - 20, 48, 6);
      ctx.fillRect(fx - 24, sy - 6, 48, 4);
      ctx.fillStyle = "#d9264e"; // Giant pixel strawberry on top!
      ctx.fillRect(fx - 7, sy - 30, 14, 10);
      ctx.fillStyle = "#8cf0b6";
      ctx.fillRect(fx - 4, sy - 32, 8, 2);

      // Chain of 7 Multi-Frame Worker Ants Marching Underneath
      const legShift = Math.floor(time * 14) % 2;
      for (let a = -3; a <= 3; a += 1) {
        const ax = fx + a * 9;
        const ay = 180;
        ctx.fillStyle = "#2b1620";
        ctx.fillRect(ax - 3, ay - 3, 3, 3);
        ctx.fillRect(ax, ay - 4, 3, 3);
        ctx.fillRect(ax + 3, ay - 5, 3, 3);
        ctx.fillStyle = "#0d0b1c";
        ctx.fillRect(ax - 2 + legShift, ay, 1, 3);
        ctx.fillRect(ax + 2 - legShift, ay, 1, 3);
      }

      drawDiegeticBar(ctx, glowCtx, {
        x: 76,
        y: 244,
        w: 328,
        h: 13,
        ratio: prog / 100,
        colorA: "#d9264e",
        colorB: "#fff0a6",
        label: `HAUL ${prog}%`,
        valueText: `CAKES ${modeState.slices_hauled || 0}/${modeState.target_slices || 5}`
      });
    },
    renderLayer8({ ctx, W, H, time }) {
      drawForegroundFrame(ctx, W, H, time, "ferns");
    },
    renderLayer9({ setAmbient, addLight }) {
      setAmbient("#14261c", 0.14);
      addLight(230, 130, 130, "#fff0a6", 0.72, 0.03);
    }
  };
}

/* =========================================================================
   34. CHAMELEON CAMOUFLAGE STEALTH — Moonlit Gallery (CINEMATIC_NOIR_VOLUMETRIC)
   ========================================================================= */
function createChameleonStealthMode() {
  const WALL_COLORS = [
    ["#182d4d", "#2c5484"],
    ["#231b42", "#4b367d"],
    ["#163336", "#2a6663"],
    ["#2b1b36", "#63326e"]
  ];

  function fillGalleryPattern(ctx, x, y, w, h, patId) {
    const [c0, c1] = WALL_COLORS[patId % 4];
    ctx.save();
    ctx.beginPath();
    ctx.rect(x, y, w, h);
    ctx.clip();
    ctx.fillStyle = c0;
    ctx.fillRect(x, y, w, h);
    ctx.fillStyle = c1;
    if (patId % 4 === 0) {
      for (let sx = x; sx < x + w; sx += 20) ctx.fillRect(sx, y, 10, h);
    } else if (patId % 4 === 1) {
      for (let gy = y; gy < y + h; gy += 18) {
        for (let gx = x; gx < x + w; gx += 18) {
          if ((Math.floor(gx / 18) + Math.floor(gy / 18)) % 2 === 0) ctx.fillRect(gx, gy, 18, 18);
        }
      }
    } else {
      for (let gx = x + 10; gx < x + w; gx += 24) {
        for (let gy = y + 10; gy < y + h; gy += 24) {
          ctx.beginPath();
          ctx.arc(gx, gy, 5.5, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }
    ctx.restore();
  }

  return {
    pipeline: "CINEMATIC_NOIR_VOLUMETRIC",
    onEvent(ev, stage) {
      if (ev.type === "camo_blend" || ev.type === "owl_sweep_evaded") stage.audio?.play("stealth_pluck");
      else if (ev.type === "pollen_sneeze" || ev.type === "owl_alert_spike") {
        stage.audio?.play("steal_alarm");
        stage.vfx.burstSmoke(240, 146, 12, { color: "#ff8ec4" });
      }
    },
    step({ dt, vfx, W, H }) {
      if (Math.random() < dt * 7) vfx.spawnWeather(W, H, "motes", 1, { color: "#fae69e" });
    },
    renderLayer0({ ctx, W, H, tension, time }) {
      drawNativePipelineDome(ctx, W, H, "CINEMATIC_NOIR_VOLUMETRIC", ["#080c1a", "#111b33", "#1b2b4a"], tension, time);
    },
    renderLayer1({ ctx, W, modeState }) {
      const patId = Number(modeState.pattern_id) || 0;
      fillGalleryPattern(ctx, 28, 30, W - 56, 168, patId);
    },
    renderLayer2({ ctx }) {
      // Ornate Gilded Gallery Frames
      for (const fx of [72, 336]) {
        drawTexturedBevelPanel(ctx, fx, 58, 72, 54, { baseColor: "#8c6527", litColor: "#fae69e", radius: 4 });
      }
    },
    renderLayer3({ ctx, glowCtx, time, H }) {
      // Sweeping Mechanical Owl Searchlight Cone
      const dstX = 240 + Math.sin(time * 1.4) * 145;
      drawSmoothVolumetricCone(ctx, glowCtx, 240, 18, dstX, H, 14, 92, "#ff859d", 0.19);
    },
    renderLayer4({ ctx, glowCtx }) {
      // Mechanical Brass Owl Sentinel Perched Overhead
      drawTexturedBevelPanel(ctx, 224, 10, 32, 22, { baseColor: "#3b4c73", litColor: "#fae69e", radius: 6 });
      ctx.fillStyle = "#ff5c7c";
      ctx.beginPath();
      ctx.arc(234, 20, 3.2, 0, Math.PI * 2);
      ctx.arc(246, 20, 3.2, 0, Math.PI * 2);
      ctx.fill();
      if (glowCtx) {
        glowCtx.fillStyle = "#ff5c7c";
        glowCtx.beginPath();
        glowCtx.arc(240, 20, 10, 0, Math.PI * 2);
        glowCtx.fill();
      }
    },
    renderLayer5({ ctx, W, H }) {
      drawTexturedBevelPanel(ctx, 18, 194, W - 36, H - 194, { baseColor: "#141c30", textureId: "noir_marble", radius: 3 });
    },
    renderLayer6() {},
    renderLayer7({ ctx, glowCtx, modeState, time }) {
      const patId = Number(modeState.pattern_id) || 0;
      const match = clampNum(modeState.camo_match, 0, 100, 82);
      const blend = match / 100;

      // Articulated Chameleon on Gallery Rail Crossfading Skin Shader!
      ctx.save();
      ctx.beginPath();
      ctx.ellipse(240, 152, 34, 18, 0, 0, Math.PI * 2);
      ctx.arc(272, 148, 13, 0, Math.PI * 2);
      // Curled spiral tail
      ctx.arc(198, 158, 11, 0, Math.PI * 2);
      ctx.clip();

      fillGalleryPattern(ctx, 180, 126, 115, 48, patId);
      ctx.globalAlpha = 1 - blend * 0.85;
      ctx.fillStyle = "#ff4d94";
      ctx.fillRect(180, 126, 115, 48);
      ctx.restore();

      // Crisp Outline & Independent Rolling Chameleon Turret Eye
      ctx.strokeStyle = lerpHex("#ff8ec4", "#9ef2ff", blend);
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.ellipse(240, 152, 34, 18, 0, 0, Math.PI * 2);
      ctx.stroke();

      ctx.fillStyle = "#eef8fc";
      ctx.beginPath();
      ctx.arc(275, 145, 4.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#0a0e1a";
      ctx.beginPath();
      ctx.arc(275 + Math.cos(time * 3) * 1.6, 145 + Math.sin(time * 3) * 1.6, 1.8, 0, Math.PI * 2);
      ctx.fill();

      drawDiegeticBar(ctx, glowCtx, {
        x: 84,
        y: 242,
        w: 312,
        h: 13,
        ratio: blend,
        colorA: "#20a4c9",
        colorB: "#9de0be",
        label: `CAMO BLEND ${match}%`,
        valueText: `OWL ALERT ${modeState.owl_alert || 0}%`
      });
    },
    renderLayer8({ ctx, W, H, time }) {
      drawForegroundFrame(ctx, W, H, time, "pillars");
    },
    renderLayer9({ setAmbient, addLight, time }) {
      setAmbient("#070b1a", 0.34);
      addLight(240 + Math.sin(time * 1.4) * 145, 160, 88, "#ff859d", 0.78, 0.04);
    }
  };
}

/* =========================================================================
   35. MEGA ARCADE CLAW DROP — Glass Claw Cabinet (BRUSHED_TACTILE_DIORAMA)
   ========================================================================= */
function createMegaClawMode() {
  return {
    pipeline: "BRUSHED_TACTILE_DIORAMA",
    onEvent(ev, stage) {
      if (ev.type === "claw_psi_build") stage.audio?.play("claw_servo");
      else if (ev.type === "claw_drop_hoist") {
        stage.audio?.play("prize_chute");
        stage.vfx.burstConfetti(240, 130, 26);
        stage.vfx.spawnCallout(240, 86, ev.crown ? "CROWN RELIC HOISTED!" : "PRIZE HOISTED!", { color: "#f7d47c" });
      }
    },
    step({ dt, vfx, W, H }) {
      if (Math.random() < dt * 6) vfx.spawnWeather(W, H, "motes", 1, { color: "#f7d47c" });
    },
    renderLayer0({ ctx, W, H, tension, time }) {
      drawNativePipelineDome(ctx, W, H, "BRUSHED_TACTILE_DIORAMA", ["#17132e", "#2d1f4d", "#4a2c63"], tension, time);
    },
    renderLayer1({ ctx, W }) {
      drawTexturedBevelPanel(ctx, 88, 12, W - 176, 224, { baseColor: "#b8324f", litColor: "#ff8ca3", radius: 8, rivets: true });
    },
    renderLayer2({ ctx, W }) {
      traceRoundRect(ctx, 104, 28, W - 208, 192, 5);
      ctx.fillStyle = "#141830";
      ctx.fill();
    },
    renderLayer3({ ctx, glowCtx }) {
      drawSmoothVolumetricCone(ctx, glowCtx, 240, 28, 240, 218, 90, 200, "#7cc6ff", 0.14);
    },
    renderLayer4({ ctx, time, W }) {
      for (let i = 0; i < 14; i += 1) {
        const lit = (i + Math.floor(time * 8)) % 2 === 0;
        ctx.fillStyle = lit ? "#fdf6e2" : "#fad02c";
        ctx.beginPath();
        ctx.arc(106 + i * ((W - 212) / 13), 20, 2.2, 0, Math.PI * 2);
        ctx.fill();
      }
    },
    renderLayer5({ ctx }) {
      // Stacked Glossy Prize Capsules + Glowing Sleeping Crown Relic
      const cols = ["#e84a5f", "#2b7de0", "#5be0a6", "#c56bff", "#f79438"];
      for (let i = 0; i < 15; i += 1) {
        const cx = 126 + (i % 8) * 32 + (i > 7 ? 14 : 0);
        const cy = 204 - Math.floor(i / 8) * 20;
        ctx.fillStyle = cols[i % cols.length];
        ctx.beginPath();
        ctx.arc(cx, cy, 12, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "rgba(253, 246, 226, 0.55)";
        ctx.beginPath();
        ctx.arc(cx - 4, cy - 4, 3.2, 0, Math.PI * 2);
        ctx.fill();
      }
      // Glowing Crown Relic Capsule in Center
      ctx.fillStyle = "#fad02c";
      ctx.beginPath();
      ctx.arc(240, 194, 14, 0, Math.PI * 2);
      ctx.fill();
    },
    renderLayer6() {},
    renderLayer7({ ctx, glowCtx, modeState, time }) {
      const psi = clampNum(modeState.grip_psi, 10, 100, 76);
      const dropping = Boolean(modeState.claw_dropping);
      const cx = 240 + Math.sin(time * 1.9) * (dropping ? 6 : 64);
      const cy = dropping ? 156 + Math.sin(time * 6) * 18 : 78;
      const sway = Math.sin(time * 3.2) * 0.12;

      // Overhead Gantry Carriage & Chrome Cable
      drawTexturedBevelPanel(ctx, cx - 16, 30, 32, 10, { baseColor: "#c99236", radius: 2 });
      ctx.strokeStyle = "#dce6f5";
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(cx, 40);
      ctx.lineTo(cx, cy);
      ctx.stroke();

      // Articulated 3-Prong Chrome Hydraulic Claw
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(sway);
      drawTexturedBevelPanel(ctx, -11, -6, 22, 14, { baseColor: "#4a5c82", litColor: "#eef8fc", radius: 4 });
      const gripAng = 0.45 - (psi / 100) * 0.28;
      ctx.strokeStyle = "#eef8fc";
      ctx.lineWidth = 3;
      for (const dir of [-1, 1]) {
        ctx.save();
        ctx.translate(dir * 8, 6);
        ctx.rotate(dir * gripAng);
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(dir * 9, 14);
        ctx.lineTo(dir * 2, 24);
        ctx.stroke();
        ctx.restore();
      }
      ctx.restore();

      // Diagonal Glass Glare Streak
      ctx.fillStyle = "rgba(253, 246, 226, 0.08)";
      ctx.beginPath();
      ctx.moveTo(118, 28);
      ctx.lineTo(156, 28);
      ctx.lineTo(106, 178);
      ctx.lineTo(104, 134);
      ctx.closePath();
      ctx.fill();

      drawDiegeticBar(ctx, glowCtx, {
        x: 88,
        y: 242,
        w: 304,
        h: 13,
        ratio: psi / 100,
        colorA: "#e84a5f",
        colorB: "#f7d47c",
        label: `HYDRAULIC GRIP ${psi} PSI`,
        valueText: `LOOT ${modeState.capsules_won || 0}`
      });
    },
    renderLayer8({ ctx, W, H, time }) {
      drawForegroundFrame(ctx, W, H, time, "pillars");
    },
    renderLayer9({ setAmbient, addLight }) {
      setAmbient("#120d26", 0.22);
      addLight(240, 194, 72, "#fad02c", 0.85, 0.06);
      addLight(240, 96, 95, "#7cc6ff", 0.65, 0.04);
    }
  };
}

/* =========================================================================
   36. PINBALL FEVER CABINET — 1980s Chrome Pinball (BRUSHED_TACTILE_DIORAMA)
   ========================================================================= */
function createPinballFeverMode() {
  return {
    pipeline: "BRUSHED_TACTILE_DIORAMA",
    onEvent(ev, stage) {
      if (ev.type === "pinball_bumper_hit") {
        stage.audio?.play("pinball_flipper");
        stage.audio?.play("bumper_bell");
        stage.vfx.spawnShockwave(240, 112, { color: "#fad02c", endSize: 42 });
      } else if (ev.type === "pinball_tilt_warn") {
        stage.audio?.play("wrong_buzz");
        stage.vfx.addTrauma(0.35);
      }
    },
    step({ dt, vfx }) {
      if (Math.random() < dt * 8) vfx.burstSparks(200 + Math.random() * 80, 110, 2, { color: "#fad02c", speed: 60, maxLife: 0.2 });
    },
    renderLayer0({ ctx, W, H, tension, time }) {
      drawNativePipelineDome(ctx, W, H, "BRUSHED_TACTILE_DIORAMA", ["#12152b", "#202852", "#3b2863"], tension, time);
    },
    renderLayer1({ ctx, W }) {
      // Slanted Perspective Pinball Cabinet Rails
      drawTexturedBevelPanel(ctx, 74, 14, W - 148, 224, { baseColor: "#6e4228", litColor: "#d99b52", textureId: "oak_wood", radius: 8, rivets: true });
    },
    renderLayer2({ ctx, W }) {
      // Glossy Enamel Playfield
      traceRoundRect(ctx, 90, 26, W - 180, 200, 5);
      ctx.fillStyle = "#131938";
      ctx.fill();
    },
    renderLayer3({ ctx, glowCtx }) {
      drawSmoothVolumetricCone(ctx, glowCtx, 240, 26, 240, 224, 120, 240, "#ff8ec4", 0.12);
    },
    renderLayer4({ ctx, modeState }) {
      // Top F-E-V-E-R Rollover Jackpot Letters
      const letters = ["F", "E", "V", "E", "R"];
      const lit = clampNum(modeState.letters_lit, 1, 5, 4);
      letters.forEach((ch, i) => {
        const lx = 152 + i * 44;
        drawTexturedBevelPanel(ctx, lx - 12, 36, 24, 18, {
          baseColor: i < lit ? "#c98a2c" : "#222b4d",
          litColor: i < lit ? "#fdf6e2" : "#4a5678",
          radius: 4,
          rivets: false
        });
      });
    },
    renderLayer5({ ctx, glowCtx, time }) {
      // 3 Glowing Pop-Bumpers + Slanted Chrome Flippers
      const bumpers = [[192, 98, "#e84a5f"], [288, 98, "#2b7de0"], [240, 134, "#fad02c"]];
      bumpers.forEach(([bx, by, col], idx) => {
        const pulse = 1 + Math.max(0, Math.sin(time * 9 + idx * 2)) * 0.12;
        ctx.save();
        ctx.translate(bx, by);
        ctx.scale(pulse, pulse);
        ctx.fillStyle = col;
        ctx.strokeStyle = "#fdf6e2";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(0, 0, 16, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
        if (glowCtx) {
          glowCtx.fillStyle = hexAlpha(col, 0.45);
          glowCtx.beginPath();
          glowCtx.arc(bx, by, 23, 0, Math.PI * 2);
          glowCtx.fill();
        }
      });

      // Dual Solenoid Flippers
      const flipAng = Math.sin(time * 8) * 0.22;
      for (const [fx, dir] of [[186, 1], [294, -1]]) {
        ctx.save();
        ctx.translate(fx, 202);
        ctx.rotate(dir * (0.28 - Math.max(0, flipAng)));
        drawTexturedBevelPanel(ctx, dir > 0 ? 0 : -38, -4, 38, 8, { baseColor: "#e84a5f", litColor: "#fdf6e2", radius: 4, rivets: false });
        ctx.restore();
      }
    },
    renderLayer6({ drawScanlineReflection }) {
      drawScanlineReflection(206, 18, 0.24, 0.8, (rCtx) => {
        rCtx.fillStyle = "#fad02c";
        rCtx.beginPath();
        rCtx.arc(240, 134, 16, 0, Math.PI * 2);
        rCtx.fill();
      });
    },
    renderLayer7({ ctx, glowCtx, modeState, time }) {
      const balls = clampNum(modeState.multiball, 1, 12, 4);
      for (let b = 0; b < balls; b += 1) {
        const bx = 240 + Math.sin(time * (3.6 + b * 0.5) + b * 1.7) * 86;
        const by = 136 + Math.cos(time * (4.3 + b * 0.4) + b * 2.1) * 54;

        // Gleaming Chrome Sphere + Comet Trail
        if (glowCtx) {
          glowCtx.fillStyle = "rgba(124, 198, 255, 0.55)";
          glowCtx.beginPath();
          glowCtx.arc(bx, by, 10, 0, Math.PI * 2);
          glowCtx.fill();
        }
        const g = ctx.createRadialGradient(bx - 2, by - 2, 1, bx, by, 6);
        g.addColorStop(0, "#fdf6e2");
        g.addColorStop(0.55, "#b8cbe6");
        g.addColorStop(1, "#334266");
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(bx, by, 5.8, 0, Math.PI * 2);
        ctx.fill();
      }

      const pts = Number(modeState.jackpot_pts) || 1240;
      const targ = Math.max(500, Number(modeState.target_pts) || 2500);
      drawDiegeticBar(ctx, glowCtx, {
        x: 78,
        y: 242,
        w: 324,
        h: 13,
        ratio: pts / targ,
        colorA: "#2b7de0",
        colorB: "#fad02c",
        label: `MULTIBALL x${balls}`,
        valueText: `${pts} / ${targ} PTS`
      });
    },
    renderLayer8({ ctx, W, H, time }) {
      drawForegroundFrame(ctx, W, H, time, "pillars");
    },
    renderLayer9({ setAmbient, addLight }) {
      setAmbient("#0e1026", 0.22);
      addLight(240, 124, 118, "#fad02c", 0.78, 0.06);
    }
  };
}

export function createBatchACoopRenderers() {
  return {
    clockwork_vault: createClockworkVaultMode(),
    lighthouse_fog: createLighthouseFogMode(),
    blackout_skyline: createBlackoutSkylineMode(),
    abyssal_flare: createAbyssalFlareMode(),
    midnight_orchestra: createMidnightOrchestraMode(),
    ant_picnic: createAntPicnicMode(),
    chameleon_stealth: createChameleonStealthMode(),
    mega_claw: createMegaClawMode(),
    pinball_fever: createPinballFeverMode()
  };
}
