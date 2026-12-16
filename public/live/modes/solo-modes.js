// Bespoke 5-Layer Renderers for Solo LIVE Modes
// Modes: laser_floor, crown_island, sky_dock_balloon
// Strictly ZERO Unicode emojis and ZERO SVG elements anywhere in this module.

import {
  drawArticulatedAvatar,
  drawBayerBackdrop,
  drawDiegeticBar,
  drawHolographicGrid,
  drawProceduralCrest,
  drawStagePixelSprite,
  drawVolumetricGodRays
} from "../live-stage.js";

/* =========================================================================
   1. LASER FLOOR
   ========================================================================= */
function createLaserFloorMode() {
  let sweepAnim = 0;

  return {
    artStyle: "neon_volumetric",
    onEnter() {
      sweepAnim = 0;
    },
    onEvent(ev, stage) {
      if (ev.type === "tile_step") {
        stage.audio?.play("lock_in");
      } else if (ev.type === "laser_floor_sweep") {
        sweepAnim = 1.4;
        stage.audio?.play("laser_zap");
        stage.audio?.play("blast_door_slam");
        stage.vfx.heavyImpact(800, 540, "#ef4444", 1.05);
        stage.vfx.spawnCallout(800, 350, `SECURITY LASERS FIRED! ${ev.dropped_count || 0} DROPPED!`, {
          color: "#fca5a5",
          size: 27
        });
      }
    },
    step({ dt }) {
      if (sweepAnim > 0) sweepAnim = Math.max(0, sweepAnim - dt);
    },
    renderLayer0({ ctx, W, H }) {
      const g = ctx.createLinearGradient(0, 0, 0, H);
      g.addColorStop(0, "#05070e");
      g.addColorStop(0.55, "#0f172a");
      g.addColorStop(1, "#18060b");
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, W, H);
    },
    renderLayer1({ ctx, glowCtx, W, H, time }) {
      drawVolumetricGodRays(ctx, W, H, time, "rgba(239,68,68,0.09)", 4);
      drawHolographicGrid(ctx, glowCtx, W, H, 455, time, "#ef4444", 55);
    },
    renderLayer2({ ctx, glowCtx, stage, modeState }) {
      const labels = ["A", "B", "C", "D"];
      const colors = ["#ef4444", "#3b82f6", "#f59e0b", "#10b981"];
      const safeTiles = Array.isArray(modeState.safe_tiles) ? modeState.safe_tiles : [];
      const hasReveal = safeTiles.length > 0;

      for (let i = 0; i < 4; i += 1) {
        const tx = 175 + i * 320;
        const ty = 485;
        const dropped = hasReveal && !safeTiles.includes(i);

        ctx.save();
        if (dropped) {
          // Open Trapdoor Abyss Pit
          ctx.fillStyle = "#04060c";
          ctx.strokeStyle = "#ef4444";
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.roundRect(tx, ty + 18, 290, 210, 14);
          ctx.fill();
          ctx.stroke();
        } else {
          ctx.fillStyle = "rgba(15, 23, 42, 0.92)";
          ctx.strokeStyle = colors[i];
          ctx.lineWidth = 4;
          ctx.beginPath();
          ctx.roundRect(tx, ty, 290, 210, 14);
          ctx.fill();
          ctx.stroke();

          ctx.font = '900 54px "Orbitron", sans-serif';
          ctx.fillStyle = colors[i];
          ctx.globalAlpha = 0.35;
          ctx.textAlign = "center";
          ctx.fillText(labels[i], tx + 145, ty + 125);
          ctx.globalAlpha = 1;
          stage.addLightHalo(tx + 145, ty + 105, 130, colors[i], 0.32);
        }
        ctx.restore();

        if (glowCtx && !dropped) {
          glowCtx.strokeStyle = colors[i];
          glowCtx.lineWidth = 6;
          glowCtx.strokeRect(tx, ty, 290, 210);
        }
      }
    },
    renderLayer3({ ctx, glowCtx, stage, modeState, players, time }) {
      const tileMap = modeState.tile_by_player || {};
      const safeTiles = Array.isArray(modeState.safe_tiles) ? modeState.safe_tiles : [];
      const hasReveal = safeTiles.length > 0;

      players.slice(0, 16).forEach((p, idx) => {
        const lk = String(p.login_id || "").toLowerCase();
        const tile = tileMap[lk] !== undefined ? Number(tileMap[lk]) : idx % 4;
        if (hasReveal && !safeTiles.includes(tile)) return;
        const tx = 175 + tile * 320 + 55 + ((idx * 47) % 180);
        const ty = 545 + ((idx * 31) % 85);
        drawArticulatedAvatar(ctx, glowCtx, {
          x: tx,
          y: ty,
          scale: 0.85,
          color: "#38bdf8",
          pose: hasReveal ? "cheer" : "idle",
          anim: time + idx,
          label: p.display_name
        });
      });

      // Sweeping Red Security Lasers
      if (sweepAnim > 0 || !hasReveal) {
        const beamY = sweepAnim > 0 ? 480 + (1 - sweepAnim / 1.4) * 210 : 445 + Math.sin(time * 2.4) * 18;
        ctx.strokeStyle = "#ef4444";
        ctx.lineWidth = sweepAnim > 0 ? 7 : 3;
        ctx.beginPath();
        ctx.moveTo(90, beamY);
        ctx.lineTo(1510, beamY);
        ctx.stroke();
        stage.addLightHalo(800, beamY, 220, "#ef4444", sweepAnim > 0 ? 0.75 : 0.3);
      }
    }
  };
}

/* =========================================================================
   2. CROWN ISLAND
   ========================================================================= */
function createCrownIslandMode() {
  return {
    artStyle: "pixel32",
    onEvent(ev, stage) {
      if (ev.type === "grapple_climb") {
        stage.audio?.play("grapple_zip");
      } else if (ev.type === "crown_claimed") {
        stage.audio?.play("victory_climax");
        stage.vfx.burstPixelDebris(800, 235, 28, { colors: ["#facc15", "#fef08a", "#34d399"], speed: 420 });
        stage.vfx.spawnCallout(800, 175, `${ev.player} SEIZED THE GOLDEN CROWN!`, { color: "#fef08a", size: 28 });
      }
    },
    step({ dt, vfx }) {
      // Wind-blown pixel leaves drifting across the sky peak
      if (Math.random() < dt * 10) {
        vfx.burstPixelDebris(80, 220 + Math.random() * 440, 1, {
          colors: ["#34d399", "#86efac", "#facc15"],
          speed: 220,
          angle: 0.12,
          spread: 0.35,
          gravity: 40,
          size: 6
        });
      }
    },
    renderLayer0({ ctx, W, H }) {
      drawBayerBackdrop(ctx, W, H, ["#075985", "#0284c7", "#38bdf8", "#bae6fd"]);
    },
    renderLayer1({ ctx, W, H, time }) {
      drawVolumetricGodRays(ctx, W, H, time, "rgba(250,204,21,0.12)", 6);
    },
    renderLayer2({ ctx, stage, time }) {
      // Multi-Tier Floating Sky Island Peak
      const ledges = [
        { x: 800, y: 690, w: 860, h: 52 },
        { x: 800, y: 550, w: 640, h: 46 },
        { x: 800, y: 410, w: 430, h: 42 },
        { x: 800, y: 275, w: 230, h: 38 }
      ];
      ledges.forEach((l, i) => {
        const floatY = l.y + Math.sin(time * 1.8 + i) * 5;
        ctx.fillStyle = "#334155";
        ctx.beginPath();
        ctx.moveTo(l.x - l.w * 0.5, floatY);
        ctx.lineTo(l.x + l.w * 0.5, floatY);
        ctx.lineTo(l.x + l.w * 0.34, floatY + l.h + 26);
        ctx.lineTo(l.x - l.w * 0.34, floatY + l.h + 26);
        ctx.closePath();
        ctx.fill();

        ctx.fillStyle = "#10b981";
        ctx.beginPath();
        ctx.roundRect(l.x - l.w * 0.52, floatY - 8, l.w * 1.04, 16, 8);
        ctx.fill();
      });

      // Gleaming 32-Bit Summit Crown Shrine
      drawStagePixelSprite({ ctx, isPixelPass: true }, "golden_crown", 0, 800, 212 + Math.sin(time * 3) * 6, 6.8, false);
      stage.addLightHalo(800, 212, 175, "#facc15", 0.78);
    },
    renderLayer3({ ctx, modeState, players, time }) {
      const altMap = modeState.altitude_by_player || {};
      const crownHolder = String(modeState.crown_holder_id || "").toLowerCase();
      const maxAlt = Math.max(500, ...Object.values(altMap).map((v) => Number(v) || 0));

      players.slice(0, 12).forEach((p, idx) => {
        const lk = String(p.login_id || "").toLowerCase();
        const alt = Number(altMap[lk]) || 0;
        const ratio = Math.min(1, alt / maxAlt);
        const py = 675 - ratio * 415;
        const spread = (1 - ratio * 0.72) * 340;
        const px = 800 + ((idx % 2 === 0 ? -1 : 1) * ((Math.floor(idx / 2) + 0.5) / 6)) * spread * 2;

        // Grappling Hook Trajectory Cable
        if (alt > 0) {
          ctx.strokeStyle = "#fef08a";
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.moveTo(px, py - 10);
          ctx.lineTo(800 + (px - 800) * 0.5, Math.max(255, py - 95));
          ctx.stroke();
        }

        drawStagePixelSprite(
          { ctx, isPixelPass: true },
          "climber_hero",
          Math.floor(time * 4 + idx) % 2,
          px,
          py,
          5.2,
          idx % 2 === 1
        );
        if (lk === crownHolder) {
          drawStagePixelSprite({ ctx, isPixelPass: true }, "golden_crown", 0, px, py - 34, 3.6, false);
        }
      });
    }
  };
}

/* =========================================================================
   3. SKY-DOCK BALLOON RACE
   ========================================================================= */
function createSkyDockBalloonMode() {
  return {
    artStyle: "painted_epic",
    onEvent(ev, stage) {
      if (ev.type === "burner_burst") {
        stage.audio?.play("burner_whoosh");
      } else if (ev.type === "storm_front_rise") {
        stage.audio?.play("thunder_crack");
        stage.vfx.addTrauma(0.38);
        stage.vfx.triggerFlash("#e0f2fe", 0.22);
      }
    },
    renderLayer0({ ctx, W, H }) {
      const g = ctx.createLinearGradient(0, 0, 0, H);
      g.addColorStop(0, "#1e1b4b");
      g.addColorStop(0.38, "#9a3412");
      g.addColorStop(0.68, "#f59e0b");
      g.addColorStop(1, "#1e1b2e");
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, W, H);
    },
    renderLayer1({ ctx, W, H, time }) {
      drawVolumetricGodRays(ctx, W, H, time, "rgba(254, 240, 138, 0.14)", 5);
      // Sunlit Sky-Dock Finish Arch Ribbon at High Altitude
      ctx.strokeStyle = "rgba(250, 204, 21, 0.72)";
      ctx.lineWidth = 5;
      ctx.setLineDash([18, 12]);
      ctx.beginPath();
      ctx.moveTo(140, 195);
      ctx.lineTo(W - 140, 195);
      ctx.stroke();
      ctx.setLineDash([]);

      // Layered Drifting Cumulus Clouds
      ctx.fillStyle = "rgba(254, 243, 199, 0.18)";
      for (let c = 0; c < 8; c += 1) {
        const cx = ((c * 240 + time * 24) % (W + 240)) - 120;
        const cy = 230 + (c % 3) * 140;
        ctx.beginPath();
        ctx.arc(cx, cy, 65, 0, Math.PI * 2);
        ctx.arc(cx + 50, cy + 12, 48, 0, Math.PI * 2);
        ctx.arc(cx - 48, cy + 14, 44, 0, Math.PI * 2);
        ctx.fill();
      }
    },
    renderLayer2({ ctx, stage, modeState, W, H, time }) {
      // Rising Crackling Lightning Storm Front at Bottom
      const stormAlt = Number(modeState.storm_altitude) || 80;
      const stormTopY = Math.max(460, 790 - Math.min(320, stormAlt * 0.45));

      ctx.fillStyle = "#1e1b4b";
      ctx.beginPath();
      ctx.moveTo(0, H);
      for (let x = 0; x <= W; x += 90) {
        ctx.lineTo(x, stormTopY + Math.sin(x * 0.02 + time * 3) * 18);
      }
      ctx.lineTo(W, H);
      ctx.closePath();
      ctx.fill();

      // Procedural Storm Lightning Bolt
      if (Math.sin(time * 7) > 0.65) {
        const lx = 300 + ((Math.floor(time * 5) * 317) % 1000);
        ctx.strokeStyle = "#fde047";
        ctx.lineWidth = 3.5;
        ctx.beginPath();
        ctx.moveTo(lx, stormTopY);
        ctx.lineTo(lx - 22, stormTopY + 45);
        ctx.lineTo(lx + 14, stormTopY + 75);
        ctx.lineTo(lx - 12, stormTopY + 130);
        ctx.stroke();
        stage.addLightHalo(lx, stormTopY + 40, 160, "#fef08a", 0.65);
      }
    },
    renderLayer3({ ctx, glowCtx, stage, modeState, players, time }) {
      const palette = ["#ef4444", "#38bdf8", "#f59e0b", "#10b981", "#c084fc", "#fb7185"];
      const altMap = modeState.altitude_by_player || {};
      const list = players.length
        ? players.slice(0, 10)
        : [{ login_id: "p1", display_name: "Pilot 1" }, { login_id: "p2", display_name: "Pilot 2" }];
      const maxAlt = Math.max(550, ...Object.values(altMap).map((v) => Number(v) || 200));

      list.forEach((p, idx) => {
        const lk = String(p.login_id || "").toLowerCase();
        const alt = altMap[lk] !== undefined ? Number(altMap[lk]) : 200;
        const ratio = Math.min(1, alt / maxAlt);
        const bx = 200 + (idx / Math.max(1, list.length - 1 || 1)) * 1200;
        const by = 660 - ratio * 410 + Math.sin(time * 2.2 + idx) * 8;
        const col = palette[idx % palette.length];

        ctx.save();
        ctx.translate(list.length === 1 ? 800 : bx, by);

        // Envelope Balloon Dome
        const bg = ctx.createRadialGradient(-12, -46, 6, 0, -38, 48);
        bg.addColorStop(0, "#ffffff");
        bg.addColorStop(0.3, col);
        bg.addColorStop(1, "#0f172a");
        ctx.fillStyle = bg;
        ctx.beginPath();
        ctx.arc(0, -42, 42, 0, Math.PI * 2);
        ctx.fill();

        // Flickering Burner Flame Burst
        ctx.fillStyle = "#facc15";
        ctx.beginPath();
        ctx.arc(0, 4, 6 + Math.sin(time * 22 + idx) * 2.5, 0, Math.PI * 2);
        ctx.fill();

        // Wicker Gondola Basket
        ctx.strokeStyle = "#cbd5e1";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(-16, -6);
        ctx.lineTo(-12, 16);
        ctx.moveTo(16, -6);
        ctx.lineTo(12, 16);
        ctx.stroke();
        ctx.fillStyle = "#92400e";
        ctx.fillRect(-15, 16, 30, 20);

        ctx.font = '800 12px "Plus Jakarta Sans", sans-serif';
        ctx.fillStyle = "#f8fafc";
        ctx.textAlign = "center";
        ctx.fillText(`${(p.display_name || "Pilot").slice(0, 10)} (${alt}m)`, 0, 52);
        ctx.restore();

        stage.addLightHalo(list.length === 1 ? 800 : bx, by + 4, 48, "#fb923c", 0.45);
      });

      drawDiegeticBar(ctx, glowCtx, {
        x: 420,
        y: 815,
        w: 760,
        h: 28,
        ratio: Math.min(1, (Number(modeState.storm_altitude) || 80) / maxAlt),
        colorA: "#6366f1",
        colorB: "#facc15",
        label: "STORM FRONT ALTITUDE",
        valueText: `${modeState.storm_altitude || 80}M`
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
