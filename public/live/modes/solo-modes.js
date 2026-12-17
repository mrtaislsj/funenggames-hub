// Bespoke 10-Layer Multi-Style Renderers for Existing 3 Solo LIVE Modes
// 15. Laser Floor -> CINEMATIC_NOIR_VOLUMETRIC
// 16. Crown Island -> PAINTERLY_STORYBOOK
// 17. Sky-Dock Balloon Race -> PAINTERLY_STORYBOOK
// Strictly ZERO Unicode emojis, ZERO SVG elements, ZERO style mixing, ZERO pure #000000/#FFFFFF.

import {
  drawArticulatedAvatar,
  drawCausticLiquid,
  drawDiegeticBar,
  drawForegroundFrame,
  drawGouacheCluster,
  drawNativePipelineDome,
  drawSmoothVolumetricCone,
  drawTexturedBevelPanel,
  hexAlpha,
  lerpHex,
  traceRoundRect
} from "../live-stage.js?v=5";

/* =========================================================================
   15. LASER FLOOR — High-Security Obsidian Marble Vault (CINEMATIC_NOIR_VOLUMETRIC)
   ========================================================================= */
function createLaserFloorMode() {
  let sweepAnim = 0;

  function drawVaultPlayers(ctx, glowCtx, modeState, players, time) {
    const tileMap = modeState.tile_by_player || {};
    const safeTiles = Array.isArray(modeState.safe_tiles) ? modeState.safe_tiles : [];
    const hasReveal = safeTiles.length > 0;
    const list = players.length
      ? players.slice(0, 12)
      : [{ login_id: "p1" }, { login_id: "p2" }, { login_id: "p3" }, { login_id: "p4" }];

    list.forEach((p, idx) => {
      const lk = String(p.login_id || "").toLowerCase();
      const tile = tileMap[lk] !== undefined ? Number(tileMap[lk]) : idx % 4;
      if (hasReveal && !safeTiles.includes(tile)) return;
      const tx = 54 + tile * 96 + 18 + ((idx * 17) % 50);
      const ty = 176 + ((idx * 11) % 18);
      drawArticulatedAvatar(ctx, glowCtx, {
        x: tx,
        y: ty,
        scale: 1.38,
        color: "#8cf2ff",
        pose: hasReveal ? "cheer" : "idle",
        anim: time + idx,
        label: p.display_name || ""
      });
    });
  }

  return {
    pipeline: "CINEMATIC_NOIR_VOLUMETRIC",

    onEnter() {
      sweepAnim = 0;
    },
    onEvent(ev, stage) {
      if (ev.type === "tile_step") {
        stage.audio?.play("lock_in");
      } else if (ev.type === "laser_floor_sweep") {
        sweepAnim = 1.3;
        stage.audio?.play("laser_zap");
        stage.audio?.play("blast_door_slam");
        stage.vfx.heavyImpact(240, 178, "#d9385a", 1.05, 210);
        stage.vfx.spawnCallout(240, 118, `${ev.dropped_count || 0} DROPPED!`, { color: "#ff859d" });
      }
    },
    step({ dt }) {
      if (sweepAnim > 0) sweepAnim = Math.max(0, sweepAnim - dt);
    },
    renderLayer0({ ctx, W, H, tension, time }) {
      drawNativePipelineDome(ctx, W, H, "CINEMATIC_NOIR_VOLUMETRIC", ["#0a0f1f", "#111e38", "#1d3354"], tension, time);
    },
    renderLayer1({ ctx, W }) {
      // Deep Obsidian Ribbed Vault Architecture
      for (let x = 22; x < W - 20; x += 48) {
        drawTexturedBevelPanel(ctx, x, 28, 36, 138, {
          baseColor: "#142038",
          textureId: "noir_marble",
          radius: 3,
          rivets: false
        });
      }
    },
    renderLayer2({ ctx, time }) {
      // Giant Circular Vault Lock Mechanism in Back Wall
      ctx.save();
      ctx.translate(240, 96);
      ctx.fillStyle = "#182742";
      ctx.strokeStyle = "#3f5f8a";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(0, 0, 42, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.rotate(Math.sin(time * 0.7) * 0.35);
      ctx.strokeStyle = "#8cf2ff";
      ctx.lineWidth = 1.8;
      for (let i = 0; i < 6; i += 1) {
        const a = (i / 6) * Math.PI * 2;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * 12, Math.sin(a) * 12);
        ctx.lineTo(Math.cos(a) * 36, Math.sin(a) * 36);
        ctx.stroke();
      }
      ctx.restore();
    },
    renderLayer3({ ctx, glowCtx, H, time }) {
      const sway = Math.sin(time * 1.1) * 24;
      drawSmoothVolumetricCone(ctx, glowCtx, 108, 8, 108 + sway, H, 12, 74, "#ff7a8a", 0.18);
      drawSmoothVolumetricCone(ctx, glowCtx, 372, 8, 372 - sway, H, 12, 74, "#8cf2ff", 0.18);
    },
    renderLayer4({ ctx, glowCtx, time }) {
      // Wall Laser Emitters
      const pulse = 0.55 + 0.45 * Math.sin(time * 9);
      for (const y of [154, 174, 194]) {
        ctx.fillStyle = "#ff5c7c";
        ctx.beginPath();
        ctx.arc(24, y, 2.8, 0, Math.PI * 2);
        ctx.arc(456, y, 2.8, 0, Math.PI * 2);
        ctx.fill();
        if (glowCtx) {
          glowCtx.fillStyle = hexAlpha("#ff5c7c", 0.5 * pulse);
          glowCtx.beginPath();
          glowCtx.arc(24, y, 7, 0, Math.PI * 2);
          glowCtx.arc(456, y, 7, 0, Math.PI * 2);
          glowCtx.fill();
        }
      }
    },
    renderLayer5({ ctx, glowCtx, W, H, modeState }) {
      // Polished Obsidian Marble Floor
      drawTexturedBevelPanel(ctx, 12, 152, W - 24, H - 152, {
        baseColor: "#10182b",
        textureId: "noir_marble",
        textureAlpha: 0.34,
        radius: 4,
        rivets: false
      });

      const trims = ["#ff7a8a", "#5ec8f8", "#fad02c", "#5be0a6"];
      const letters = ["A", "B", "C", "D"];
      const safeTiles = Array.isArray(modeState.safe_tiles) ? modeState.safe_tiles : [];
      const hasReveal = safeTiles.length > 0;

      for (let i = 0; i < 4; i += 1) {
        const tx = 52 + i * 96;
        const dropped = hasReveal && !safeTiles.includes(i);
        if (dropped) {
          // Snapped open mechanical trapdoor abyss
          ctx.fillStyle = "#080b16";
          traceRoundRect(ctx, tx, 162, 86, 58, 5);
          ctx.fill();
          ctx.strokeStyle = "#33476b";
          ctx.lineWidth = 1.6;
          ctx.stroke();
        } else {
          // Glowing etched glass pad
          ctx.save();
          traceRoundRect(ctx, tx, 162, 86, 58, 5);
          const g = ctx.createLinearGradient(tx, 162, tx + 86, 220);
          g.addColorStop(0, hexAlpha(trims[i], 0.28));
          g.addColorStop(0.5, "rgba(18, 30, 54, 0.86)");
          g.addColorStop(1, hexAlpha(trims[i], 0.16));
          ctx.fillStyle = g;
          ctx.fill();
          ctx.strokeStyle = trims[i];
          ctx.lineWidth = 1.8;
          ctx.stroke();

          ctx.font = '900 16px "Plus Jakarta Sans", system-ui, sans-serif';
          ctx.textAlign = "center";
          ctx.textBaseline = "middle";
          ctx.fillStyle = trims[i];
          ctx.fillText(letters[i], tx + 43, 191);
          ctx.restore();

          if (glowCtx) {
            glowCtx.strokeStyle = hexAlpha(trims[i], 0.55);
            glowCtx.lineWidth = 3;
            traceRoundRect(glowCtx, tx, 162, 86, 58, 5);
            glowCtx.stroke();
          }
        }
      }
    },
    renderLayer6({ modeState, players, time, drawScanlineReflection }) {
      drawScanlineReflection(200, 32, 0.3, 1.1, (rCtx) => {
        drawVaultPlayers(rCtx, null, modeState, players, time);
      });
    },
    renderLayer7({ ctx, glowCtx, modeState, players, time }) {
      drawVaultPlayers(ctx, glowCtx, modeState, players, time);

      const hasReveal = Array.isArray(modeState.safe_tiles) && modeState.safe_tiles.length > 0;
      if (sweepAnim > 0 || !hasReveal) {
        const by = sweepAnim > 0 ? 158 + (1 - sweepAnim / 1.3) * 52 : 154 + Math.sin(time * 2.5) * 6;
        ctx.strokeStyle = "#ff4268";
        ctx.lineWidth = 3.2;
        ctx.beginPath();
        ctx.moveTo(24, by);
        ctx.lineTo(456, by);
        ctx.stroke();
        ctx.strokeStyle = "#eef8fc";
        ctx.lineWidth = 1.1;
        ctx.stroke();
        if (glowCtx) {
          glowCtx.strokeStyle = "#ff4268";
          glowCtx.lineWidth = 7;
          glowCtx.beginPath();
          glowCtx.moveTo(24, by);
          glowCtx.lineTo(456, by);
          glowCtx.stroke();
        }
      }
    },
    renderLayer8({ ctx, W, H, time }) {
      drawForegroundFrame(ctx, W, H, time, "pillars");
    },
    renderLayer9({ setAmbient, addLight, time }) {
      setAmbient("#080d1c", 0.34);
      for (let i = 0; i < 4; i += 1) {
        addLight(95 + i * 96, 190, 56, i === 0 ? "#ff7a8a" : "#8cf2ff", 0.72, 0.05);
      }
      addLight(240, 158 + Math.sin(time * 2.5) * 6, 92, "#ff4268", 0.7, 0.08);
    }
  };
}

/* =========================================================================
   16. CROWN ISLAND — Sunlit Floating Sky Archipelago (PAINTERLY_STORYBOOK)
   ========================================================================= */
function createCrownIslandMode() {
  function drawStorybookIsland(ctx, cx, cy, w, h, time, seed) {
    const bob = Math.sin(time * 1.7 + seed) * 2.2;
    const y = cy + bob;
    // Tapered mossy rock underside
    ctx.save();
    const rockGrad = ctx.createLinearGradient(cx, y, cx, y + h * 1.6);
    rockGrad.addColorStop(0, "#756880");
    rockGrad.addColorStop(1, "#393352");
    ctx.fillStyle = rockGrad;
    ctx.beginPath();
    ctx.moveTo(cx - w * 0.46, y + 2);
    ctx.bezierCurveTo(cx - w * 0.32, y + h * 1.5, cx - w * 0.08, y + h * 1.7, cx, y + h * 1.9);
    ctx.bezierCurveTo(cx + w * 0.12, y + h * 1.65, cx + w * 0.36, y + h * 1.4, cx + w * 0.46, y + 2);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = "#241d36";
    ctx.lineWidth = 1.2;
    ctx.stroke();

    // Lush emerald gouache turf cap
    drawGouacheCluster(ctx, cx, y, w * 0.52, 6.5, {
      baseColor: "#4da878",
      litColor: "#a8ebba",
      shadeColor: "#2c6154",
      dabs: 6,
      seed
    });

    // Dangling storybook vines
    ctx.strokeStyle = "#387a5e";
    ctx.lineWidth = 1.2;
    for (let v = -1; v <= 1; v += 2) {
      const vx = cx + v * w * 0.28;
      const sway = Math.sin(time * 2.4 + v + seed) * 3;
      ctx.beginPath();
      ctx.moveTo(vx, y + 4);
      ctx.quadraticCurveTo(vx + sway, y + h + 6, vx + sway * 1.3, y + h + 14);
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawStorybookCrown(ctx, glowCtx, cx, cy, scale = 1) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(scale, scale);
    const g = ctx.createLinearGradient(-10, -8, 10, 6);
    g.addColorStop(0, "#fcf4dc");
    g.addColorStop(0.45, "#f2c14e");
    g.addColorStop(1, "#b8742a");
    ctx.fillStyle = g;
    ctx.strokeStyle = "#2b1d2e";
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(-9, 5);
    ctx.lineTo(-11, -5);
    ctx.lineTo(-4.5, 0);
    ctx.lineTo(0, -8);
    ctx.lineTo(4.5, 0);
    ctx.lineTo(11, -5);
    ctx.lineTo(9, 5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Ruby & emerald crown jewels
    ctx.fillStyle = "#e04868";
    ctx.beginPath();
    ctx.arc(0, 1.2, 1.7, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    if (glowCtx) {
      glowCtx.fillStyle = "rgba(242, 193, 78, 0.48)";
      glowCtx.beginPath();
      glowCtx.arc(cx, cy, 16 * scale, 0, Math.PI * 2);
      glowCtx.fill();
    }
  }

  return {
    pipeline: "PAINTERLY_STORYBOOK",

    onEvent(ev, stage) {
      if (ev.type === "grapple_climb") {
        stage.audio?.play("grapple_zip");
      } else if (ev.type === "crown_claimed") {
        stage.audio?.play("victory_climax");
        stage.vfx.burstConfetti(240, 62, 28);
        stage.vfx.spawnCallout(240, 44, `${ev.player} CROWNED!`, { color: "#fff0a6" });
      }
    },
    step({ dt, vfx, W, H }) {
      if (Math.random() < dt * 8) {
        vfx.spawnWeather(W, H, "leaves", 1, { color: "#9de0be" });
      }
    },
    renderLayer0({ ctx, W, H, tension, time }) {
      drawNativePipelineDome(ctx, W, H, "PAINTERLY_STORYBOOK", ["#4a7eb8", "#88b8d6", "#f7dcb4"], tension, time);
    },
    renderLayer1({ ctx, W, time }) {
      // Cumulus Gouache Cloud Sea
      for (let i = 0; i < 6; i += 1) {
        const cx = ((i * 94 + time * 8) % (W + 80)) - 40;
        drawGouacheCluster(ctx, cx, 228 + (i % 2) * 8, 52, 20, {
          baseColor: "#eedfc6",
          litColor: "#fcf6e8",
          shadeColor: "#9aa8c4",
          dabs: 5,
          seed: i
        });
      }
    },
    renderLayer2({ ctx, time }) {
      drawStorybookIsland(ctx, 64, 98, 52, 14, time, 1.2);
      drawStorybookIsland(ctx, 416, 112, 52, 14, time, 2.6);
    },
    renderLayer3({ ctx, glowCtx, H }) {
      // Golden Crown Sun-Pillar
      drawSmoothVolumetricCone(ctx, glowCtx, 240, -6, 240, H, 32, 148, "#fae69e", 0.22);
    },
    renderLayer4({ ctx, glowCtx, time }) {
      // Cascading Sky Waterfall & Mist
      drawCausticLiquid(ctx, glowCtx, 266, 84, 14, 158, 1, "#d8f8ff", "#5b9ec9", time);
    },
    renderLayer5({ ctx, glowCtx, time }) {
      const tiers = [
        { x: 240, y: 214, w: 264, h: 16 },
        { x: 240, y: 168, w: 192, h: 14 },
        { x: 240, y: 124, w: 130, h: 13 },
        { x: 240, y: 80, w: 76, h: 12 }
      ];
      tiers.forEach((t, i) => drawStorybookIsland(ctx, t.x, t.y, t.w, t.h, time, i * 0.9));
      // Storybook Oak Canopies
      drawGouacheCluster(ctx, 134, 198, 20, 14, { baseColor: "#3f8f6b", litColor: "#9ee3b4", dabs: 5, seed: 4 });
      drawGouacheCluster(ctx, 346, 198, 20, 14, { baseColor: "#3f8f6b", litColor: "#9ee3b4", dabs: 5, seed: 5 });

      drawStorybookCrown(ctx, glowCtx, 240, 60 + Math.sin(time * 3) * 2.5, 1.15);
    },
    renderLayer6({ time, drawScanlineReflection }) {
      drawScanlineReflection(232, 20, 0.2, 1.2, (rCtx) => {
        drawStorybookCrown(rCtx, null, 240, 218 + Math.sin(time * 3) * 2, 1.1);
      });
    },
    renderLayer7({ ctx, glowCtx, modeState, players, time }) {
      const altMap = modeState.altitude_by_player || modeState.altitudes || {};
      const holder = String(modeState.crown_holder_id || modeState.crown_holder || "").toLowerCase();
      const maxAlt = Math.max(100, ...Object.values(altMap).map((v) => Number(v) || 0));
      const list = players.length ? players.slice(0, 10) : [{ login_id: "p1" }, { login_id: "p2" }];

      list.forEach((p, idx) => {
        const lk = String(p.login_id || "").toLowerCase();
        const alt = Number(altMap[lk]) || 0;
        const ratio = Math.min(1, alt / maxAlt);
        const py = 204 - ratio * 124;
        const spread = (1 - ratio * 0.7) * 96;
        const px = 240 + (idx % 2 === 0 ? -1 : 1) * ((Math.floor(idx / 2) + 0.5) / 5) * spread * 2;

        if (alt > 0) {
          ctx.strokeStyle = "#f2c14e";
          ctx.lineWidth = 1.2;
          ctx.setLineDash([3, 2]);
          ctx.beginPath();
          ctx.moveTo(px, py - 4);
          ctx.lineTo(240, Math.max(76, py - 32));
          ctx.stroke();
          ctx.setLineDash([]);
        }

        drawArticulatedAvatar(ctx, glowCtx, {
          x: px,
          y: py,
          scale: 1.32,
          color: lk === holder ? "#f2c14e" : "#5ec8f8",
          crowned: lk === holder,
          anim: time + idx,
          label: p.display_name || ""
        });
      });
    },
    renderLayer8({ ctx, W, H, time }) {
      drawForegroundFrame(ctx, W, H, time, "ferns");
    },
    renderLayer9({ setAmbient, addLight }) {
      setAmbient("#1c2b45", 0.14);
      addLight(240, 60, 86, "#fae69e", 0.85, 0.05);
    }
  };
}

/* =========================================================================
   17. SKY-DOCK BALLOON RACE — Sunset Cloud Sea & Clockwork Airships (PAINTERLY_STORYBOOK)
   ========================================================================= */
function createSkyDockBalloonMode() {
  const STRIPES = [
    ["#e05368", "#fae69e"],
    ["#3f8fc9", "#fcf4dc"],
    ["#48a878", "#fae69e"],
    ["#9c5ec9", "#f7b977"]
  ];

  function drawSilkBalloon(ctx, glowCtx, cx, cy, idx, time) {
    const [cA, cB] = STRIPES[idx % STRIPES.length];
    const burnerPulse = 0.6 + 0.4 * Math.sin(time * 8 + idx * 1.7);
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(Math.sin(time * 1.8 + idx) * 0.04);

    // Wicker basket & rigging ropes
    ctx.strokeStyle = "#5c3c28";
    ctx.lineWidth = 0.9;
    ctx.beginPath();
    ctx.moveTo(-5, 9);
    ctx.lineTo(-3.5, 16);
    ctx.moveTo(5, 9);
    ctx.lineTo(3.5, 16);
    ctx.stroke();

    ctx.fillStyle = "#8c5834";
    ctx.strokeStyle = "#241d36";
    ctx.lineWidth = 1.1;
    traceRoundRect(ctx, -4.5, 15.5, 9, 6.5, 1.5);
    ctx.fill();
    ctx.stroke();

    // Roaring internal burner flame
    ctx.fillStyle = "#fcf4dc";
    ctx.beginPath();
    ctx.arc(0, 11.5, 2.2 * burnerPulse, 0, Math.PI * 2);
    ctx.fill();

    // Gouache silk envelope with internal warm burner glow
    const envGrad = ctx.createRadialGradient(0, 4, 2, 0, -2, 16);
    envGrad.addColorStop(0, lerpHex(cB, "#fcf4dc", 0.55));
    envGrad.addColorStop(0.55, cA);
    envGrad.addColorStop(1, lerpHex(cA, "#241d36", 0.38));
    ctx.fillStyle = envGrad;
    ctx.beginPath();
    ctx.moveTo(-5, 9);
    ctx.bezierCurveTo(-15, 2, -14, -14, 0, -15);
    ctx.bezierCurveTo(14, -14, 15, 2, 5, 9);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Silk vertical gore stripe
    ctx.fillStyle = hexAlpha(cB, 0.72);
    ctx.beginPath();
    ctx.ellipse(0, -3, 4.4, 11.2, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    if (glowCtx) {
      glowCtx.fillStyle = hexAlpha("#ffb36b", 0.35 * burnerPulse);
      glowCtx.beginPath();
      glowCtx.arc(cx, cy, 14, 0, Math.PI * 2);
      glowCtx.fill();
    }
  }

  return {
    pipeline: "PAINTERLY_STORYBOOK",

    onEvent(ev, stage) {
      if (ev.type === "burner_burst") {
        stage.audio?.play("burner_whoosh");
      } else if (ev.type === "storm_front_rise") {
        stage.audio?.play("thunder_crack");
        stage.vfx.addTrauma(0.38);
        stage.vfx.triggerFlash("#cfe2f5", 0.22);
        stage.vfx.spawnLightning(240, 198, 220, 250, { color: "#fff0a6", thickness: 2, maxLife: 0.25 });
      }
    },
    step({ dt, vfx, W, H }) {
      if (Math.random() < dt * 12) vfx.spawnWeather(W, H, "rain", 1, { groundY: 245 });
    },
    renderLayer0({ ctx, W, H, tension, time }) {
      drawNativePipelineDome(ctx, W, H, "PAINTERLY_STORYBOOK", ["#3a2459", "#9e4868", "#f5b673"], tension, time);
    },
    renderLayer1({ ctx, W, time }) {
      // Distant Clockwork Airships drifting across golden-magenta sunset
      for (let i = 0; i < 2; i += 1) {
        const ax = ((time * (10 + i * 4) + i * 240) % (W + 90)) - 45;
        const ay = 52 + i * 24;
        ctx.fillStyle = "#5c3c63";
        ctx.beginPath();
        ctx.ellipse(ax, ay, 18, 6.5, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillRect(ax - 7, ay + 7, 14, 3.5);
      }
    },
    renderLayer2({ ctx, W, time }) {
      for (let i = 0; i < 5; i += 1) {
        const cx = ((i * 110 + time * 12) % (W + 80)) - 40;
        drawGouacheCluster(ctx, cx, 78 + (i % 2) * 10, 44, 15, {
          baseColor: "#f2b885",
          litColor: "#fcf0d4",
          shadeColor: "#8f5c7a",
          dabs: 5,
          seed: i
        });
      }
    },
    renderLayer3({ ctx, glowCtx, H }) {
      drawSmoothVolumetricCone(ctx, glowCtx, 180, 0, 224, H, 28, 110, "#ffd88a", 0.16);
    },
    renderLayer4({ ctx, time }) {
      // Soaring Painterly Swallows
      for (let b = 0; b < 3; b += 1) {
        const bx = ((time * 28 + b * 74) % 520) - 20;
        const by = 46 + b * 11 + Math.sin(time * 5 + b) * 3;
        const wing = Math.sin(time * 11 + b) * 4;
        ctx.strokeStyle = "#2b1d38";
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(bx - 5, by - wing);
        ctx.quadraticCurveTo(bx - 2, by, bx, by + 1);
        ctx.quadraticCurveTo(bx + 2, by, bx + 5, by - wing);
        ctx.stroke();
      }
    },
    renderLayer5({ ctx, W, H, time, modeState, vfx }) {
      // Encroaching Purple Gouache Lightning Storm Front
      const stormAlt = Number(modeState.storm_altitude || modeState.storm_y) || 80;
      const sy = Math.max(152, 232 - Math.min(82, stormAlt * 0.14));
      for (let i = 0; i < 7; i += 1) {
        drawGouacheCluster(ctx, i * 82 + Math.sin(time + i) * 8, sy + 6, 56, 22, {
          baseColor: "#482673",
          litColor: "#7c4da8",
          shadeColor: "#201038",
          dabs: 5,
          seed: i + 10
        });
      }
      ctx.fillStyle = "#1d1033";
      ctx.fillRect(0, sy + 14, W, H - sy);

      if (Math.sin(time * 7) > 0.84) {
        const lx = 60 + ((Math.floor(time * 5) * 97) % 360);
        vfx.spawnLightning(lx, sy, lx - 12, sy + 36, { color: "#fff0a6", thickness: 1.4, maxLife: 0.08 });
      }
    },
    renderLayer6() {},
    renderLayer7({ ctx, glowCtx, modeState, players, time }) {
      const altMap = modeState.altitude_by_player || modeState.balloons || {};
      const list = players.length ? players.slice(0, 8) : [{ login_id: "p1" }, { login_id: "p2" }, { login_id: "p3" }];
      const maxAlt = Math.max(100, ...Object.values(altMap).map((v) => Number(v) || 60));

      list.forEach((p, idx) => {
        const lk = String(p.login_id || "").toLowerCase();
        const alt = altMap[lk] !== undefined ? Number(altMap[lk]) : 55;
        const ratio = Math.min(1, alt / maxAlt);
        const bx = list.length === 1 ? 240 : 64 + (idx / (list.length - 1)) * 352;
        const by = 186 - ratio * 112 + Math.sin(time * 2.2 + idx) * 3.5;
        drawSilkBalloon(ctx, glowCtx, bx, by, idx, time);
      });

      drawDiegeticBar(ctx, glowCtx, {
        x: 96,
        y: 244,
        w: 288,
        h: 13,
        ratio: Math.min(1, (Number(modeState.storm_altitude) || 80) / Math.max(550, maxAlt)),
        colorA: "#5d24b8",
        colorB: "#fae69e",
        label: "STORM FRONT",
        valueText: `${modeState.storm_altitude || 80}M`
      });
    },
    renderLayer8({ ctx, W, H, time }) {
      drawForegroundFrame(ctx, W, H, time, "ferns");
    },
    renderLayer9({ setAmbient, addLight, players, modeState }) {
      setAmbient("#1c1636", 0.2);
      const list = players.length ? players.slice(0, 8) : [{ login_id: "p1" }, { login_id: "p2" }, { login_id: "p3" }];
      const altMap = modeState.altitude_by_player || modeState.balloons || {};
      const maxAlt = Math.max(100, ...Object.values(altMap).map((v) => Number(v) || 60));
      list.forEach((p, idx) => {
        const lk = String(p.login_id || "").toLowerCase();
        const alt = altMap[lk] !== undefined ? Number(altMap[lk]) : 55;
        const bx = list.length === 1 ? 240 : 64 + (idx / (list.length - 1)) * 352;
        const by = 186 - Math.min(1, alt / maxAlt) * 112;
        addLight(bx, by + 6, 40, "#ffb36b", 0.74, 0.12);
      });
    }
  };
}

export function createSoloModeRenderers() {
  return {
    laser_floor: createLaserFloorMode(),
    crown_island: createCrownIslandMode(),
    sky_dock_balloon: createSkyDockBalloonMode()
  };
}
