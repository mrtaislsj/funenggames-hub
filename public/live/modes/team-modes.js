// Bespoke 5-Layer Renderers for Team vs. Team LIVE Modes
// Modes: tug_of_war, trebuchet_siege, dragon_boat, gravity_pegboard,
//        reactor_overload, mecha_hangar, potion_cauldron
// Strictly ZERO Unicode emojis and ZERO SVG elements anywhere in this module.

import { Spring1D, computeSquashStretch } from "../live-vfx.js";
import {
  drawArticulatedAvatar,
  drawDiegeticBar,
  drawHolographicGrid,
  drawProceduralCrest,
  drawVolumetricGodRays
} from "../live-stage.js";

function drawMountainSilhouettes(ctx, W, baseY, peakH, seed, color, time, drift = 12) {
  ctx.save();
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(-60, baseY + 180);
  const steps = 14;
  const shift = Math.sin(time * 0.14 + seed) * drift;
  for (let i = 0; i <= steps; i += 1) {
    const x = -60 + ((W + 120) / steps) * i + shift;
    const h =
      Math.sin(i * 1.37 + seed) * peakH * 0.45 +
      Math.cos(i * 2.71 + seed * 1.7) * peakH * 0.3 +
      peakH * 0.55;
    ctx.lineTo(x, baseY - Math.abs(h));
  }
  ctx.lineTo(W + 80, baseY + 180);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawLightningArc(ctx, glowCtx, x1, y1, x2, y2, color, thickness = 3, jag = 22) {
  const segs = 9;
  const pts = [{ x: x1, y: y1 }];
  for (let i = 1; i < segs; i += 1) {
    const t = i / segs;
    pts.push({
      x: x1 + (x2 - x1) * t + (Math.random() - 0.5) * jag,
      y: y1 + (y2 - y1) * t + (Math.random() - 0.5) * jag
    });
  }
  pts.push({ x: x2, y: y2 });

  const strokePts = (c, lw, col, alpha = 1) => {
    c.save();
    c.globalAlpha = alpha;
    c.strokeStyle = col;
    c.lineWidth = lw;
    c.lineCap = "round";
    c.lineJoin = "round";
    c.beginPath();
    pts.forEach((p, idx) => {
      if (idx === 0) c.moveTo(p.x, p.y);
      else c.lineTo(p.x, p.y);
    });
    c.stroke();
    c.restore();
  };

  strokePts(ctx, thickness, color, 0.95);
  strokePts(ctx, Math.max(1.2, thickness * 0.4), "#ffffff", 0.9);
  if (glowCtx) {
    strokePts(glowCtx, thickness * 3.4, color, 0.75);
  }
}

/* =========================================================================
   1. TUG-OF-WAR ARENA
   ========================================================================= */
function createTugOfWarMode() {
  const ropeSpring = new Spring1D(0, 145, 16);

  return {
    artStyle: "tactile_studio",
    onEnter() {
      ropeSpring.snap(0);
    },
    onEvent(ev, stage) {
      if (ev.type === "rope_pull") {
        stage.audio?.play("rope_strain", { pan: ev.team === "A" ? -0.45 : 0.45 });
        const cx = 800 + (Number(ev.rope_pos) || 0) * 3.6;
        stage.vfx.burstSparks(cx, 548, 14, { color: ev.team === "A" ? "#ef4444" : "#38bdf8", speed: 290 });
        stage.vfx.addTrauma(0.16);
      } else if (ev.type === "mega_yank_trigger") {
        stage.audio?.play("mega_yank_snap", { pan: ev.team === "A" ? -0.5 : 0.5 });
        const cx = 800 + (Number(ev.rope_pos) || 0) * 3.6;
        stage.vfx.heavyImpact(cx, 548, ev.team === "A" ? "#f43f5e" : "#38bdf8", 1.15);
        stage.vfx.spawnCallout(cx, 470, `${ev.player || "TEAM"} MEGA YANK!`, {
          color: "#facc15",
          size: 30
        });
      } else if (ev.type === "mega_yank_armed") {
        stage.audio?.play("charge_sweep");
        stage.vfx.spawnCallout(ev.team === "A" ? 360 : 1240, 440, "MEGA YANK CHARGED!", { color: "#fef08a", size: 22 });
      }
    },
    step({ modeState, dt, vfx, time }) {
      ropeSpring.setTarget(Number(modeState.rope_pos) || 0);
      ropeSpring.step(dt);
      if (Math.random() < dt * 18) {
        vfx.spawnAmbientEmber(670 + Math.random() * 260, 790, { color: "#f97316", vy: -95 });
      }
      if (Math.random() < dt * 14) {
        const cx = 800 + ropeSpring.value * 3.6;
        vfx.burstSparks(cx, 548 + Math.sin(time * 18) * 3, 1, {
          color: ropeSpring.value < 0 ? "#fb7185" : "#7dd3fc",
          speed: 140,
          maxLife: 0.25
        });
      }
    },
    renderLayer0({ ctx, W, H, time }) {
      const g = ctx.createLinearGradient(0, 0, 0, H);
      g.addColorStop(0, "#090814");
      g.addColorStop(0.55, "#19132b");
      g.addColorStop(1, "#2a0e12");
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, W, H);

      // Dual team atmospheric glow
      const leftGlow = ctx.createRadialGradient(260, 380, 30, 260, 380, 560);
      leftGlow.addColorStop(0, `rgba(239,68,68,${0.18 + Math.sin(time * 1.6) * 0.04})`);
      leftGlow.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = leftGlow;
      ctx.fillRect(0, 0, W, H);

      const rightGlow = ctx.createRadialGradient(1340, 380, 30, 1340, 380, 560);
      rightGlow.addColorStop(0, `rgba(56,189,248,${0.18 + Math.cos(time * 1.6) * 0.04})`);
      rightGlow.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = rightGlow;
      ctx.fillRect(0, 0, W, H);
    },
    renderLayer1({ ctx, W, H, time }) {
      drawMountainSilhouettes(ctx, W, 560, 190, 1.2, "#13182d", time, 14);
      drawVolumetricGodRays(ctx, W, H, time, "rgba(248,113,113,0.06)", 4);
      // Distant stadium girders
      ctx.fillStyle = "#0b0f1e";
      for (let x = 140; x < W; x += 330) {
        ctx.fillRect(x, 180, 22, 420);
      }
    },
    renderLayer2({ ctx, glowCtx, stage, W, H, time }) {
      // Left & Right Steel Platforms flanking Central Plasma Hazard Pit
      const drawDeck = (x, w, accent) => {
        const dg = ctx.createLinearGradient(0, 585, 0, H);
        dg.addColorStop(0, "#273249");
        dg.addColorStop(0.15, "#151d2e");
        dg.addColorStop(1, "#060911");
        ctx.fillStyle = dg;
        ctx.beginPath();
        ctx.roundRect(x, 585, w, 320, 10);
        ctx.fill();

        // Rim highlight + hazard stripes
        ctx.fillStyle = accent;
        ctx.fillRect(x, 585, w, 6);
        ctx.save();
        ctx.beginPath();
        ctx.rect(x, 595, w, 18);
        ctx.clip();
        ctx.fillStyle = "rgba(250, 204, 21, 0.35)";
        for (let sx = x - 30; sx < x + w + 30; sx += 36) {
          ctx.beginPath();
          ctx.moveTo(sx, 595);
          ctx.lineTo(sx + 18, 595);
          ctx.lineTo(sx + 6, 613);
          ctx.lineTo(sx - 12, 613);
          ctx.closePath();
          ctx.fill();
        }
        ctx.restore();
      };

      drawDeck(-30, 685, "#ef4444");
      drawDeck(945, 685, "#38bdf8");

      // Central Molten Plasma Pit
      const pitG = ctx.createLinearGradient(0, 620, 0, H);
      pitG.addColorStop(0, "rgba(249,115,22,0.12)");
      pitG.addColorStop(0.55, "rgba(239,68,68,0.45)");
      pitG.addColorStop(1, "#facc15");
      ctx.fillStyle = pitG;
      ctx.fillRect(655, 615, 290, 295);
      stage.addLightHalo(800, 830, 240, "#f97316", 0.55 + Math.sin(time * 4) * 0.1);
      if (glowCtx) {
        glowCtx.fillStyle = "rgba(249, 115, 22, 0.5)";
        glowCtx.fillRect(660, 760, 280, 140);
      }
    },
    renderLayer3({ ctx, glowCtx, stage, players, modeState, time }) {
      const ropeOffset = ropeSpring.value * 3.6;
      const centerNodeX = 800 + ropeOffset;
      const ropeY = 548;

      // Fraying Plasma-Core Rope
      const strain = Math.min(1, Math.abs(ropeSpring.velocity) * 0.015 + Math.abs(ropeSpring.value) * 0.008);
      ctx.save();
      ctx.lineCap = "round";
      ctx.strokeStyle = "#334155";
      ctx.lineWidth = 14;
      ctx.beginPath();
      ctx.moveTo(90 + ropeOffset * 0.35, ropeY);
      ctx.quadraticCurveTo(centerNodeX, ropeY + Math.sin(time * 28) * (2 + strain * 4), 1510 + ropeOffset * 0.35, ropeY);
      ctx.stroke();

      const coreGrad = ctx.createLinearGradient(200, ropeY, 1400, ropeY);
      coreGrad.addColorStop(0, "#ef4444");
      coreGrad.addColorStop(0.5, "#fef08a");
      coreGrad.addColorStop(1, "#38bdf8");
      ctx.strokeStyle = coreGrad;
      ctx.lineWidth = 6.5;
      ctx.stroke();
      ctx.restore();

      if (glowCtx) {
        glowCtx.save();
        glowCtx.strokeStyle = "#fb923c";
        glowCtx.lineWidth = 14;
        glowCtx.beginPath();
        glowCtx.moveTo(220, ropeY);
        glowCtx.lineTo(1380, ropeY);
        glowCtx.stroke();
        glowCtx.restore();
      }

      // Glowing Center Spark Node & Pennant
      const sq = computeSquashStretch(ropeSpring.velocity, 0.002, 0.25);
      ctx.save();
      ctx.translate(centerNodeX, ropeY);
      ctx.scale(sq.sx, sq.sy);
      ctx.fillStyle = "#fef08a";
      ctx.beginPath();
      ctx.arc(0, 0, 16, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = ropeSpring.value < 0 ? "#ef4444" : "#38bdf8";
      ctx.lineWidth = 4;
      ctx.stroke();

      // Energy Pennant Flag below node
      ctx.fillStyle = ropeSpring.value < -2 ? "#ef4444" : ropeSpring.value > 2 ? "#38bdf8" : "#facc15";
      ctx.beginPath();
      ctx.moveTo(-11, 14);
      ctx.lineTo(11, 14);
      ctx.lineTo(0, 52 + Math.sin(time * 9) * 4);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
      stage.addLightHalo(centerNodeX, ropeY, 75, "#facc15", 0.7);

      // Articulated Team Avatars pulling Left (A) and Right (B)
      const teamA = players.filter((p) => p.team_id === "A").slice(0, 8);
      const teamB = players.filter((p) => p.team_id === "B").slice(0, 8);
      const listA = teamA.length ? teamA : [{ display_name: "Crimson 1" }, { display_name: "Crimson 2" }, { display_name: "Crimson 3" }];
      const listB = teamB.length ? teamB : [{ display_name: "Cobalt 1" }, { display_name: "Cobalt 2" }, { display_name: "Cobalt 3" }];

      listA.forEach((p, idx) => {
        const ax = Math.min(605, Math.max(85, 535 - idx * 62 + ropeOffset * 0.35));
        drawArticulatedAvatar(ctx, glowCtx, {
          x: ax,
          y: 558,
          color: "#ef4444",
          accent: "#fecdd3",
          pose: "pull_left",
          anim: time + idx * 0.6,
          label: p.display_name
        });
      });

      listB.forEach((p, idx) => {
        const bx = Math.max(995, Math.min(1515, 1065 + idx * 62 + ropeOffset * 0.35));
        drawArticulatedAvatar(ctx, glowCtx, {
          x: bx,
          y: 558,
          color: "#38bdf8",
          accent: "#e0f2fe",
          pose: "pull_right",
          anim: time + idx * 0.6,
          label: p.display_name
        });
      });

      // Diegetic Tug Momentum Gauge at Top-Center of Arena
      const normRatio = (100 - Math.max(-100, Math.min(100, ropeSpring.value))) / 200;
      drawDiegeticBar(ctx, glowCtx, {
        x: 430,
        y: 780,
        w: 740,
        h: 32,
        ratio: normRatio,
        colorA: "#ef4444",
        colorB: "#fb7185",
        label: "CRIMSON SURGE",
        valueText: "COBALT VOLT",
        segments: 10
      });
    }
  };
}

/* =========================================================================
   2. TREBUCHET SIEGE
   ========================================================================= */
function createTrebuchetSiegeMode() {
  let activeProjectiles = [];
  let armAngleA = -0.55;
  let armAngleB = 0.55;

  function launchVolley(fromTeam, list, stage) {
    const startX = fromTeam === "A" ? 215 : 1385;
    const endX = fromTeam === "A" ? 1235 : 365;
    const count = Math.max(1, list.length);
    stage.audio?.play("boulder_launch", { pan: fromTeam === "A" ? -0.6 : 0.6 });
    if (fromTeam === "A") armAngleA = 0.72;
    else armAngleB = -0.72;

    list.forEach((b, idx) => {
      activeProjectiles.push({
        from: fromTeam,
        flaming: Boolean(b.flaming),
        t: -idx * 0.08,
        dur: 0.92 + (idx % 3) * 0.07,
        x0: startX,
        y0: 470,
        x1: endX + (idx % 4 - 1.5) * 28,
        y1: 520 + ((idx * 37) % 110),
        arcH: 290 + (idx % 4) * 38
      });
    });
    if (count > 0) {
      stage.vfx.zoomPunch(0.035);
    }
  }

  return {
    artStyle: "painted_epic",
    onEnter() {
      activeProjectiles = [];
      armAngleA = -0.55;
      armAngleB = 0.55;
    },
    onEvent(ev, stage) {
      if (ev.type === "boulder_loaded") {
        stage.audio?.play("winch_ratchet", { pan: ev.team === "A" ? -0.55 : 0.55 });
        const x = ev.team === "A" ? 210 : 1390;
        stage.vfx.burstSparks(x, 560, ev.flaming ? 18 : 8, {
          color: ev.flaming ? "#f97316" : "#cbd5e1"
        });
      } else if (ev.type === "catapult_misfire") {
        stage.audio?.play("penalty", { pan: ev.team === "A" ? -0.55 : 0.55 });
        const x = ev.team === "A" ? 210 : 1390;
        stage.vfx.burstSmoke(x, 560, 14, { color: "rgba(15,23,42,0.78)", size: 22 });
        stage.vfx.spawnCallout(x, 475, `${ev.player || "CREW"} SOOT MISFIRE!`, { color: "#94a3b8", size: 20 });
      } else if (ev.type === "trebuchet_volley_launch") {
        const last = stage.snapshot?.room?.mode_state?.last_volley || {};
        if ((last.A || []).length > 0) launchVolley("A", last.A, stage);
        if ((last.B || []).length > 0) launchVolley("B", last.B, stage);
      }
    },
    step({ dt, stage }) {
      armAngleA += (-0.55 - armAngleA) * Math.min(1, dt * 4.2);
      armAngleB += (0.55 - armAngleB) * Math.min(1, dt * 4.2);

      const remaining = [];
      for (const p of activeProjectiles) {
        p.t += dt;
        if (p.t >= 0 && p.flaming && Math.random() < dt * 45) {
          const u = Math.min(1, p.t / p.dur);
          const px = p.x0 + (p.x1 - p.x0) * u;
          const py = p.y0 + (p.y1 - p.y0) * u - Math.sin(u * Math.PI) * p.arcH;
          stage.vfx.burstSmoke(px, py, 1, { color: "rgba(251,146,60,0.45)", size: 11, maxLife: 0.45 });
        }
        if (p.t >= p.dur) {
          stage.audio?.play("boulder_smash", { pan: p.from === "A" ? 0.6 : -0.6 });
          stage.vfx.heavyImpact(p.x1, p.y1, p.flaming ? "#f97316" : "#94a3b8", p.flaming ? 1.05 : 0.72);
          stage.vfx.spawnCallout(p.x1, p.y1 - 36, p.flaming ? "FLAMING 2X!" : "SMASH!", {
            color: p.flaming ? "#fb923c" : "#e2e8f0",
            size: p.flaming ? 26 : 20
          });
        } else {
          remaining.push(p);
        }
      }
      activeProjectiles = remaining;
    },
    renderLayer0({ ctx, W, H }) {
      const g = ctx.createLinearGradient(0, 0, 0, H);
      g.addColorStop(0, "#1c1236");
      g.addColorStop(0.45, "#7c2d12");
      g.addColorStop(0.78, "#d97706");
      g.addColorStop(1, "#1b1410");
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, W, H);
    },
    renderLayer1({ ctx, W, H, time }) {
      drawVolumetricGodRays(ctx, W, H, time, "rgba(251,191,36,0.08)", 5);
      drawMountainSilhouettes(ctx, W, 640, 240, 2.5, "#1f1324", time, 10);
      drawMountainSilhouettes(ctx, W, 680, 150, 4.1, "#151019", time, 18);
    },
    renderLayer2({ ctx, glowCtx, stage, modeState, W, H, time }) {
      // Rolling Siege Valley Floor
      const fg = ctx.createLinearGradient(0, 665, 0, H);
      fg.addColorStop(0, "#29221e");
      fg.addColorStop(1, "#0e0b0a");
      ctx.fillStyle = fg;
      ctx.fillRect(0, 665, W, H - 665);

      const keeps = modeState.keeps || {
        A: { wall_hp: 120, wall_max_hp: 120, blocks: 12, crystal_hp: 60, crystal_max_hp: 60 },
        B: { wall_hp: 120, wall_max_hp: 120, blocks: 12, crystal_hp: 60, crystal_max_hp: 60 }
      };

      const drawKeep = (teamKey, baseX, color, crystalColor) => {
        const k = keeps[teamKey] || { blocks: 12, crystal_hp: 60, crystal_max_hp: 60, wall_hp: 120, wall_max_hp: 120 };
        const crystalX = teamKey === "A" ? baseX - 95 : baseX + 95;

        // Inner Keep Citadel + Fluttering Silk War Banner + Faceted Central Crystal
        ctx.fillStyle = "#1e293b";
        ctx.fillRect(crystalX - 58, 470, 116, 198);
        ctx.fillStyle = color;
        ctx.fillRect(crystalX - 62, 456, 124, 16);

        const bannerLift = modeState.climax_winner === teamKey ? 36 : 0;
        ctx.strokeStyle = "#e2e8f0";
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(crystalX, 456);
        ctx.lineTo(crystalX, 396 - bannerLift);
        ctx.stroke();
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.moveTo(crystalX, 398 - bannerLift);
        ctx.lineTo(crystalX + (teamKey === "A" ? 44 : -44), 410 - bannerLift + Math.sin(time * 6) * 5);
        ctx.lineTo(crystalX, 424 - bannerLift);
        ctx.closePath();
        ctx.fill();

        if (k.crystal_hp > 0) {
          const pulse = 1 + Math.sin(time * 4.5) * 0.05;
          ctx.save();
          ctx.translate(crystalX, 558);
          ctx.scale(pulse, pulse);
          ctx.fillStyle = crystalColor;
          ctx.strokeStyle = "#ffffff";
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          ctx.moveTo(0, -48);
          ctx.lineTo(30, -8);
          ctx.lineTo(18, 44);
          ctx.lineTo(-18, 44);
          ctx.lineTo(-30, -8);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
          ctx.restore();
          stage.addLightHalo(crystalX, 558, 88, crystalColor, 0.6);
        }

        // Destructible 12-Block Stone & Timber Masonry Curtain Wall
        const blocksCount = Math.max(0, Number(k.blocks) || 0);
        const wallX = teamKey === "A" ? baseX + 20 : baseX - 96;
        for (let b = 0; b < blocksCount; b += 1) {
          const col = b % 2;
          const row = Math.floor(b / 2);
          const bx = wallX + col * 40;
          const by = 632 - row * 34;
          ctx.fillStyle = (row + col) % 2 === 0 ? "#64748b" : "#475569";
          ctx.strokeStyle = "#1e293b";
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.roundRect(bx, by, 38, 32, 3);
          ctx.fill();
          ctx.stroke();
          // Timber brace highlight
          ctx.fillStyle = "#92400e";
          ctx.fillRect(bx + 4, by + 13, 30, 5);
        }

        // Diegetic Wall + Crystal Bars
        drawDiegeticBar(ctx, glowCtx, {
          x: crystalX - 105,
          y: 705,
          w: 250,
          h: 24,
          ratio: (k.wall_hp + k.crystal_hp) / Math.max(1, k.wall_max_hp + k.crystal_max_hp),
          colorA: color,
          colorB: crystalColor,
          label: teamKey === "A" ? "RED KEEP" : "BLUE KEEP",
          valueText: `${k.blocks} BLK | ${k.crystal_hp} CRYS`
        });
      };

      drawKeep("A", 315, "#f43f5e", "#fda4af");
      drawKeep("B", 1285, "#3b82f6", "#93c5fd");
    },
    renderLayer3({ ctx, glowCtx, stage, modeState, players, time }) {
      // Articulated Wooden & Iron Counterweight Trebuchets
      const queuedA = (modeState.queued_volley?.A || []).length;
      const queuedB = (modeState.queued_volley?.B || []).length;

      const drawTrebuchet = (x, angle, queuedCount, teamColor, facingRight) => {
        ctx.save();
        ctx.translate(x, 665);
        // Timber A-frame
        ctx.strokeStyle = "#78350f";
        ctx.lineWidth = 12;
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.moveTo(-48, 0);
        ctx.lineTo(0, -108);
        ctx.lineTo(48, 0);
        ctx.moveTo(-62, -2);
        ctx.lineTo(62, -2);
        ctx.stroke();

        // Rotating Throwing Arm + Iron Counterweight
        ctx.save();
        ctx.translate(0, -104);
        ctx.rotate(angle);
        ctx.strokeStyle = "#b45309";
        ctx.lineWidth = 9;
        ctx.beginPath();
        ctx.moveTo(facingRight ? -92 : 92, 0);
        ctx.lineTo(facingRight ? 42 : -42, 0);
        ctx.stroke();

        // Heavy Iron Counterweight Box
        ctx.fillStyle = "#334155";
        ctx.fillRect((facingRight ? 36 : -64), -6, 28, 32);

        // Loaded Sling Boulder Preview
        if (queuedCount > 0) {
          const sx = facingRight ? -92 : 92;
          ctx.fillStyle = "#f97316";
          ctx.beginPath();
          ctx.arc(sx, 8, 13 + Math.min(8, queuedCount * 1.4), 0, Math.PI * 2);
          ctx.fill();
          stage.addLightHalo(x + sx * 0.7, 560, 48, "#f97316", 0.55);
        }
        ctx.restore();

        // Queued Volley Counter Badge
        ctx.fillStyle = "rgba(9,13,22,0.88)";
        ctx.strokeStyle = teamColor;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.roundRect(-58, 12, 116, 26, 7);
        ctx.fill();
        ctx.stroke();
        ctx.font = '800 13px "Orbitron", sans-serif';
        ctx.fillStyle = "#fef08a";
        ctx.textAlign = "center";
        ctx.fillText(`LOADED: ${queuedCount}`, 0, 29);
        ctx.restore();
      };

      drawTrebuchet(165, armAngleA, queuedA, "#f43f5e", true);
      drawTrebuchet(1435, armAngleB, queuedB, "#3b82f6", false);

      // Crew Avatars (with soot state if misfired!)
      const sootMap = modeState.soot_players || {};
      players.slice(0, 10).forEach((p, i) => {
        const isA = p.team_id !== "B";
        const slot = Math.floor(i / 2);
        const ax = isA ? 90 + slot * 46 : 1510 - slot * 46;
        drawArticulatedAvatar(ctx, glowCtx, {
          x: ax,
          y: 642,
          scale: 0.85,
          color: isA ? "#f43f5e" : "#3b82f6",
          anim: time + i,
          soot: Boolean(sootMap[String(p.login_id || "").toLowerCase()]),
          label: p.display_name
        });
      });

      // Flying Parabolic Boulders
      for (const p of activeProjectiles) {
        if (p.t < 0) continue;
        const u = Math.min(1, p.t / p.dur);
        const px = p.x0 + (p.x1 - p.x0) * u;
        const py = p.y0 + (p.y1 - p.y0) * u - Math.sin(u * Math.PI) * p.arcH;
        ctx.save();
        ctx.translate(px, py);
        ctx.rotate(p.t * 9);
        ctx.fillStyle = p.flaming ? "#fb923c" : "#94a3b8";
        ctx.beginPath();
        ctx.arc(0, 0, p.flaming ? 17 : 13, 0, Math.PI * 2);
        ctx.fill();
        if (p.flaming) {
          ctx.fillStyle = "#fef08a";
          ctx.beginPath();
          ctx.arc(-3, -3, 8, 0, Math.PI * 2);
          ctx.fill();
          stage.addLightHalo(px, py, 68, "#f97316", 0.78);
        }
        ctx.restore();
      }
    }
  };
}

/* =========================================================================
   3. DRAGON BOAT SPRINT
   ========================================================================= */
function createDragonBoatMode() {
  const laneSprings = {
    A: new Spring1D(0, 90, 15),
    B: new Spring1D(0, 90, 15),
    C: new Spring1D(0, 90, 15),
    D: new Spring1D(0, 90, 15)
  };

  return {
    artStyle: "painted_epic",
    onEnter() {
      for (const s of Object.values(laneSprings)) s.snap(0);
    },
    onEvent(ev, stage) {
      if (ev.type === "oar_stroke") {
        stage.audio?.play("oar_splash");
      } else if (ev.type === "dragon_sync_wave") {
        stage.audio?.play("sync_drum");
        stage.vfx.addTrauma(0.35);
        stage.vfx.zoomPunch(0.04);
        stage.vfx.spawnShockwave(800, 480, { color: "#facc15", endSize: 340, maxLife: 0.65 });
        stage.vfx.spawnCallout(800, 320, `TEAM ${ev.team} DRUMMER SYNC WAVE!`, { color: "#fef08a", size: 28 });
      } else if (ev.type === "oar_crab") {
        stage.audio?.play("slime_splat");
      }
    },
    step({ modeState, dt }) {
      const lanes = modeState.lanes || {};
      for (const tk of ["A", "B", "C", "D"]) {
        const dist = Number(lanes[tk]?.distance) || 0;
        const target = Math.max(1, Number(lanes[tk]?.target_distance) || 1000);
        laneSprings[tk].setTarget(dist / target);
        laneSprings[tk].step(dt);
      }
    },
    renderLayer0({ ctx, W, H }) {
      const g = ctx.createLinearGradient(0, 0, 0, H);
      g.addColorStop(0, "#052e2b");
      g.addColorStop(0.28, "#0d4f56");
      g.addColorStop(1, "#042330");
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, W, H);
    },
    renderLayer1({ ctx, W, H, time }) {
      drawMountainSilhouettes(ctx, W, 240, 145, 3.3, "#062329", time, 16);
      // Victoria Harbour Skyline Silhouettes along Riverbank
      ctx.fillStyle = "#082f3a";
      for (let i = 0; i < 18; i += 1) {
        const sx = 50 + i * 86;
        const sh = 38 + ((i * 29) % 74);
        ctx.fillRect(sx, 232 - sh, 44, sh);
        ctx.fillStyle = "rgba(254, 240, 138, 0.28)";
        ctx.fillRect(sx + 8, 242 - sh, 6, Math.max(8, sh - 18));
        ctx.fillStyle = "#082f3a";
      }
      drawVolumetricGodRays(ctx, W, H, time, "rgba(253,224,71,0.10)", 5);
    },
    renderLayer2({ ctx, W, H, time, modeState }) {
      // Rippling Top-Down Jade River Shader Waves & Parallel Buoy Lanes
      const wg = ctx.createLinearGradient(0, 230, 0, H);
      wg.addColorStop(0, "#083c47");
      wg.addColorStop(0.5, "#0a4c5c");
      wg.addColorStop(1, "#052935");
      ctx.fillStyle = wg;
      ctx.fillRect(0, 230, W, H - 230);

      ctx.save();
      ctx.strokeStyle = "rgba(125, 211, 252, 0.14)";
      ctx.lineWidth = 2;
      for (let row = 0; row < 18; row += 1) {
        const ry = 250 + row * 36;
        ctx.beginPath();
        for (let x = 0; x <= W; x += 60) {
          const wy = ry + Math.sin(x * 0.015 + time * 3.2 + row) * 6;
          if (x === 0) ctx.moveTo(x, wy);
          else ctx.lineTo(x, wy);
        }
        ctx.stroke();
      }
      ctx.restore();

      // Finish Line Checkered Gate
      const finX = 1430;
      ctx.fillStyle = "rgba(250, 204, 21, 0.8)";
      for (let y = 240; y < H - 40; y += 28) {
        ctx.fillRect(finX, y, 12, 14);
        ctx.fillRect(finX + 12, y + 14, 12, 14);
      }

      const teamCount = Math.max(2, Math.min(4, Number(modeState.team_count) || 2));
      const laneH = (H - 280) / teamCount;
      ctx.strokeStyle = "rgba(255,255,255,0.18)";
      ctx.setLineDash([14, 14]);
      for (let i = 1; i < teamCount; i += 1) {
        const ly = 250 + i * laneH;
        ctx.beginPath();
        ctx.moveTo(60, ly);
        ctx.lineTo(W - 60, ly);
        ctx.stroke();
      }
      ctx.setLineDash([]);
    },
    renderLayer3({ ctx, glowCtx, stage, modeState, time, H }) {
      const teams = modeState.teams_meta?.length
        ? modeState.teams_meta
        : [
            { id: "A", name: "Crimson Dragon", color: "#ef4444" },
            { id: "B", name: "Jade Dragon", color: "#10b981" }
          ];
      const laneH = (H - 280) / teams.length;

      teams.forEach((tm, idx) => {
        const ratio = Math.max(0, Math.min(1, laneSprings[tm.id]?.value || 0));
        const laneInfo = modeState.lanes?.[tm.id] || { distance: 0, sync_waves: 0 };
        const bx = 210 + ratio * 1160;
        const by = 250 + (idx + 0.5) * laneH;

        // Foam Wake behind Dragon Boat
        ctx.save();
        const wakeG = ctx.createLinearGradient(bx - 210, by, bx - 70, by);
        wakeG.addColorStop(0, "rgba(224,242,254,0)");
        wakeG.addColorStop(1, "rgba(224,242,254,0.45)");
        ctx.fillStyle = wakeG;
        ctx.beginPath();
        ctx.moveTo(bx - 75, by - 14);
        ctx.lineTo(bx - 220, by - 36);
        ctx.lineTo(bx - 220, by + 36);
        ctx.lineTo(bx - 75, by + 14);
        ctx.closePath();
        ctx.fill();

        // Synchronized Oars (6 pairs)
        const strokeAng = Math.sin(time * 7.5 + idx) * 0.45;
        ctx.strokeStyle = "#fde68a";
        ctx.lineWidth = 4;
        for (let o = -2; o <= 2; o += 1) {
          const ox = bx + o * 24;
          ctx.beginPath();
          ctx.moveTo(ox, by - 14);
          ctx.lineTo(ox - Math.sin(strokeAng) * 24, by - 46);
          ctx.moveTo(ox, by + 14);
          ctx.lineTo(ox - Math.sin(strokeAng) * 24, by + 46);
          ctx.stroke();
        }

        // Ornate Tapered Dragon Hull
        ctx.fillStyle = tm.color;
        ctx.strokeStyle = "#fef08a";
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(bx - 92, by);
        ctx.quadraticCurveTo(bx - 40, by - 22, bx + 76, by - 12);
        ctx.lineTo(bx + 105, by);
        ctx.lineTo(bx + 76, by + 12);
        ctx.quadraticCurveTo(bx - 40, by + 22, bx - 92, by);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Drummer at Bow + Dragon Head Crest
        ctx.fillStyle = "#facc15";
        ctx.beginPath();
        ctx.arc(bx + 54, by, 9, 0, Math.PI * 2);
        ctx.fill();
        stage.addLightHalo(bx + 85, by, 52, tm.color, 0.5);

        if (laneInfo.last_sync) {
          ctx.strokeStyle = "#fef08a";
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.arc(bx + 54, by, 34 + ((time * 90) % 45), 0, Math.PI * 2);
          ctx.stroke();
        }

        // Lane Distance Tag
        ctx.font = '800 14px "Orbitron", sans-serif';
        ctx.fillStyle = "#f8fafc";
        ctx.textAlign = "left";
        ctx.fillText(`${tm.name.toUpperCase()} — ${Math.round(laneInfo.distance || 0)}m`, 76, by - laneH * 0.34);
        ctx.restore();

        if (glowCtx && laneInfo.last_sync) {
          glowCtx.fillStyle = "rgba(250,204,21,0.45)";
          glowCtx.beginPath();
          glowCtx.arc(bx, by, 54, 0, Math.PI * 2);
          glowCtx.fill();
        }
      });
    }
  };
}

/* =========================================================================
   4. GRAVITY PEGBOARD (ARCADE PLINKO DROP)
   ========================================================================= */
function createGravityPegboardMode() {
  const ROWS = 8;
  const COLS = 9;
  const pegs = [];
  for (let r = 0; r < ROWS; r += 1) {
    const count = r % 2 === 0 ? COLS : COLS - 1;
    const startX = 800 - ((count - 1) * 86) * 0.5;
    for (let c = 0; c < count; c += 1) {
      pegs.push({
        x: startX + c * 86,
        y: 255 + r * 58,
        lit: 0
      });
    }
  }

  let liveOrbs = [];
  const BUCKET_VALS = [10, 25, 50, 100, 50, 25, 10];

  return {
    artStyle: "neon_volumetric",
    onEnter() {
      liveOrbs = [];
    },
    onEvent(ev, stage) {
      if (ev.type === "orb_queued") {
        stage.audio?.play("peg_chime", { pan: ev.team === "A" ? -0.4 : 0.4 });
      } else if (ev.type === "pegboard_drop") {
        const drop = stage.snapshot?.room?.mode_state?.last_drop;
        if (!drop) return;
        for (const tk of ["A", "B"]) {
          const list = drop.drops?.[tk] || [];
          const blockers = Math.min(4, Number(drop.blockers?.[tk]) || 0);
          for (let b = 0; b < blockers; b += 1) {
            liveOrbs.push({
              blocker: true,
              team: tk,
              x: tk === "A" ? 640 + b * 28 : 960 - b * 28,
              y: 170 - b * 25,
              vx: (Math.random() - 0.5) * 30,
              vy: 40,
              targetX: tk === "A" ? 540 : 1060,
              settled: false
            });
          }
          list.forEach((item, idx) => {
            const slotX = 800 + (item.slot - 3) * 102;
            liveOrbs.push({
              blocker: false,
              team: tk,
              golden: Boolean(item.golden),
              points: item.points,
              x: (tk === "A" ? 700 : 900) + (Math.random() - 0.5) * 90,
              y: 165 - idx * 24,
              vx: (Math.random() - 0.5) * 70,
              vy: 20,
              targetX: slotX,
              settled: false
            });
          });
        }
      }
    },
    step({ dt, stage }) {
      for (const peg of pegs) {
        peg.lit = Math.max(0, peg.lit - dt * 3.2);
      }
      const keep = [];
      for (const o of liveOrbs) {
        o.vy += (o.blocker ? 920 : 680) * dt;
        // Gentle guidance toward server-determined bucket so visual and score match 100%
        const pull = (o.targetX - o.x) * 1.4;
        o.vx = o.vx * 0.985 + pull * dt;
        o.x += o.vx * dt;
        o.y += o.vy * dt;

        for (const peg of pegs) {
          const dx = o.x - peg.x;
          const dy = o.y - peg.y;
          const dist = Math.hypot(dx, dy);
          const minDist = o.blocker ? 24 : 20;
          if (dist > 0.01 && dist < minDist) {
            const nx = dx / dist;
            const ny = dy / dist;
            o.x = peg.x + nx * minDist;
            o.y = peg.y + ny * minDist;
            o.vx = nx * (o.blocker ? 95 : 175) + (o.targetX - o.x) * 0.45;
            o.vy = Math.max(-160, -Math.abs(o.vy) * (o.blocker ? 0.25 : 0.52));
            if (peg.lit < 0.25) {
              stage.audio?.play("peg_chime", { pan: (peg.x - 800) / 500 });
            }
            peg.lit = 1;
          }
        }

        if (o.y >= 742) {
          if (!o.blocker) {
            stage.vfx.burstSparks(o.x, 742, o.golden ? 18 : 9, {
              color: o.golden ? "#facc15" : o.team === "A" ? "#fb7185" : "#38bdf8"
            });
            stage.vfx.spawnCallout(o.x, 710, `+${o.points}`, {
              color: o.golden ? "#fef08a" : "#ffffff",
              size: o.golden ? 25 : 19
            });
          }
        } else {
          keep.push(o);
        }
      }
      liveOrbs = keep;
    },
    renderLayer0({ ctx, W, H }) {
      const g = ctx.createLinearGradient(0, 0, 0, H);
      g.addColorStop(0, "#100720");
      g.addColorStop(0.5, "#1f103d");
      g.addColorStop(1, "#0b0616");
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, W, H);
    },
    renderLayer1({ ctx, W, H, time }) {
      drawVolumetricGodRays(ctx, W, H, time, "rgba(236,72,153,0.08)", 4);
    },
    renderLayer2({ ctx, glowCtx, modeState }) {
      // Illuminated Arcade Plinko Cabinet Frame
      ctx.fillStyle = "rgba(12, 10, 28, 0.9)";
      ctx.strokeStyle = "#ec4899";
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.roundRect(380, 150, 840, 650, 24);
      ctx.fill();
      ctx.stroke();

      // Lit Arcade Pins
      for (const peg of pegs) {
        ctx.fillStyle = peg.lit > 0.05 ? "#fef08a" : "#94a3b8";
        ctx.beginPath();
        ctx.arc(peg.x, peg.y, 7 + peg.lit * 3, 0, Math.PI * 2);
        ctx.fill();
        if (glowCtx && peg.lit > 0.05) {
          glowCtx.fillStyle = "rgba(250,204,21,0.75)";
          glowCtx.beginPath();
          glowCtx.arc(peg.x, peg.y, 22, 0, Math.PI * 2);
          glowCtx.fill();
        }
      }

      // Bottom Multiplier Slots (10, 25, 50, 100, 50, 25, 10)
      BUCKET_VALS.forEach((val, idx) => {
        const sx = 800 + (idx - 3) * 102;
        const col = val === 100 ? "#facc15" : val === 50 ? "#ec4899" : val === 25 ? "#38bdf8" : "#64748b";
        ctx.fillStyle = "rgba(15, 23, 42, 0.92)";
        ctx.strokeStyle = col;
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.roundRect(sx - 46, 738, 92, 50, 8);
        ctx.fill();
        ctx.stroke();
        ctx.font = '900 18px "Orbitron", sans-serif';
        ctx.fillStyle = col;
        ctx.textAlign = "center";
        ctx.fillText(String(val), sx, 770);
      });

      // Left & Right Team Score Towers
      const scA = Number(modeState.team_scores?.A) || 0;
      const scB = Number(modeState.team_scores?.B) || 0;
      const qA = (modeState.queued_orbs?.A || []).length;
      const qB = (modeState.queued_orbs?.B || []).length;

      const drawScoreTower = (x, title, score, queued, color) => {
        ctx.fillStyle = "rgba(15,23,42,0.88)";
        ctx.strokeStyle = color;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.roundRect(x, 310, 240, 220, 16);
        ctx.fill();
        ctx.stroke();
        ctx.font = '900 18px "Orbitron", sans-serif';
        ctx.fillStyle = color;
        ctx.textAlign = "center";
        ctx.fillText(title, x + 120, 355);
        ctx.font = '900 44px "Orbitron", sans-serif';
        ctx.fillStyle = "#f8fafc";
        ctx.fillText(String(score), x + 120, 425);
        ctx.font = '700 14px "Plus Jakarta Sans", sans-serif';
        ctx.fillStyle = "#fef08a";
        ctx.fillText(`CHUTE QUEUED: ${queued} ORBS`, x + 120, 485);
      };

      drawScoreTower(90, "RUBY DROP", scA, qA, "#fb7185");
      drawScoreTower(1270, "SAPPHIRE DROP", scB, qB, "#38bdf8");
    },
    renderLayer3({ ctx, stage }) {
      for (const o of liveOrbs) {
        if (o.blocker) {
          ctx.fillStyle = "#475569";
          ctx.strokeStyle = "#94a3b8";
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          ctx.roundRect(o.x - 15, o.y - 13, 30, 26, 5);
          ctx.fill();
          ctx.stroke();
        } else {
          const col = o.golden ? "#facc15" : o.team === "A" ? "#fb7185" : "#38bdf8";
          // Trailing Luminous Motion Ribbon
          ctx.save();
          ctx.globalAlpha = 0.38;
          ctx.strokeStyle = col;
          ctx.lineWidth = o.golden ? 12 : 9;
          ctx.lineCap = "round";
          ctx.beginPath();
          ctx.moveTo(o.x - o.vx * 0.055, o.y - Math.max(18, o.vy * 0.055));
          ctx.lineTo(o.x, o.y);
          ctx.stroke();
          ctx.restore();

          ctx.fillStyle = col;
          ctx.beginPath();
          ctx.arc(o.x, o.y, o.golden ? 14 : 11.5, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = "#ffffff";
          ctx.beginPath();
          ctx.arc(o.x - 3, o.y - 3, 4, 0, Math.PI * 2);
          ctx.fill();
          stage.addLightHalo(o.x, o.y, o.golden ? 46 : 32, col, 0.7);
        }
      }
    }
  };
}

/* =========================================================================
   5. REACTOR OVERLOAD
   ========================================================================= */
function createReactorOverloadMode() {
  let beamAnim = null;

  return {
    artStyle: "neon_volumetric",
    onEnter() {
      beamAnim = null;
    },
    onEvent(ev, stage) {
      if (ev.type === "core_charge") {
        stage.audio?.play("charge_sweep", { pan: ev.team === "A" ? -0.5 : 0.5 });
      } else if (ev.type === "coolant_leak") {
        stage.audio?.play("steam_hiss", { pan: ev.team === "A" ? -0.5 : 0.5 });
        const cx = ev.team === "A" ? 410 : 1190;
        stage.vfx.burstSmoke(cx, 480, 16, { color: "rgba(224,242,254,0.55)", size: 20 });
      } else if (ev.type === "reactor_beam_fire") {
        stage.audio?.play("reactor_blast");
        beamAnim = { from: ev.from, life: 0, maxLife: 0.78 };
        const hitX = ev.to === "A" ? 410 : 1190;
        stage.vfx.heavyImpact(hitX, 470, ev.from === "A" ? "#f59e0b" : "#06b6d4", 1.25);
        stage.vfx.spawnCallout(hitX, 340, "ARMOR PLATE SHATTERED!", { color: "#fef08a", size: 28 });
      }
    },
    step({ dt, modeState, vfx }) {
      if (beamAnim) {
        beamAnim.life += dt;
        if (beamAnim.life >= beamAnim.maxLife) beamAnim = null;
      }
      const cA = Number(modeState.cores?.A?.charge) || 0;
      const cB = Number(modeState.cores?.B?.charge) || 0;
      if (cA >= 50 && Math.random() < dt * 10) {
        vfx.burstSmoke(340, 340, 1, { color: "rgba(253,230,138,0.35)", vy: -110 });
      }
      if (cB >= 50 && Math.random() < dt * 10) {
        vfx.burstSmoke(1260, 340, 1, { color: "rgba(165,243,252,0.35)", vy: -110 });
      }
    },
    renderLayer0({ ctx, W, H }) {
      const g = ctx.createLinearGradient(0, 0, 0, H);
      g.addColorStop(0, "#050a14");
      g.addColorStop(0.55, "#0d1b2e");
      g.addColorStop(1, "#060b12");
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, W, H);
    },
    renderLayer1({ ctx, W }) {
      ctx.fillStyle = "#0a1322";
      for (let x = 120; x < W; x += 260) {
        ctx.fillRect(x, 120, 44, 660);
      }
    },
    renderLayer2({ ctx, glowCtx, stage, modeState, time }) {
      ctx.fillStyle = "#111827";
      ctx.fillRect(0, 680, 1600, 220);

      const cores = modeState.cores || {
        A: { charge: 0, armor: 3 },
        B: { charge: 0, armor: 3 }
      };

      const drawReactorCore = (cx, core, color, subColor, title, isLeft) => {
        const charge = Math.min(100, Math.max(0, Number(core?.charge) || 0));
        const armor = Math.max(0, Number(core?.armor ?? 3));
        const r = 74 + (charge / 100) * 32 + Math.sin(time * 7) * 4;

        // Containment Ring Housing + Rotating Magnetic Rings
        ctx.strokeStyle = "#334155";
        ctx.lineWidth = 18;
        ctx.beginPath();
        ctx.arc(cx, 470, 148, 0, Math.PI * 2);
        ctx.stroke();

        ctx.save();
        ctx.strokeStyle = subColor;
        ctx.lineWidth = 4;
        const spin = time * (isLeft ? 1.8 : -1.8);
        for (let seg = 0; seg < 3; seg += 1) {
          const a0 = spin + seg * ((Math.PI * 2) / 3);
          ctx.beginPath();
          ctx.arc(cx, 470, 126, a0, a0 + 1.15);
          ctx.stroke();
        }
        ctx.restore();

        // Pulsing Plasma Sphere
        const pg = ctx.createRadialGradient(cx, 470, 8, cx, 470, r);
        pg.addColorStop(0, "#ffffff");
        pg.addColorStop(0.45, subColor);
        pg.addColorStop(1, color);
        ctx.fillStyle = pg;
        ctx.beginPath();
        ctx.arc(cx, 470, r, 0, Math.PI * 2);
        ctx.fill();
        stage.addLightHalo(cx, 470, 165 + charge * 0.9, color, 0.45 + (charge / 100) * 0.4);

        // Crackling Lightning Arcs
        const arcs = 2 + Math.floor(charge / 28);
        for (let a = 0; a < arcs; a += 1) {
          const ang = time * 2.2 + a * ((Math.PI * 2) / arcs);
          drawLightningArc(
            ctx,
            glowCtx,
            cx + Math.cos(ang) * (r * 0.5),
            470 + Math.sin(ang) * (r * 0.5),
            cx + Math.cos(ang + 0.3) * 140,
            470 + Math.sin(ang + 0.3) * 140,
            subColor,
            2.4,
            16
          );
        }

        // 3 Armor Plates facing Center Divider
        const plateDir = isLeft ? 1 : -1;
        for (let p = 0; p < 3; p += 1) {
          const px = cx + plateDir * (175 + p * 26);
          const intact = p < armor;
          ctx.fillStyle = intact ? color : "rgba(30,41,59,0.35)";
          ctx.strokeStyle = intact ? "#ffffff" : "#334155";
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.roundRect(px - 8, 365 + p * 12, 16, 210 - p * 24, 5);
          ctx.fill();
          ctx.stroke();
        }

        drawDiegeticBar(ctx, glowCtx, {
          x: cx - 160,
          y: 715,
          w: 320,
          h: 28,
          ratio: charge / 100,
          colorA: color,
          colorB: subColor,
          label: title,
          valueText: `${charge}% | ${armor}/3 ARMOR`,
          segments: 10
        });
      };

      drawReactorCore(410, cores.A, "#f59e0b", "#fef08a", "AMBER CORE", true);
      drawReactorCore(1190, cores.B, "#06b6d4", "#a5f3fc", "CYAN CORE", false);
    },
    renderLayer3({ ctx, glowCtx, stage }) {
      if (!beamAnim) return;
      const t = beamAnim.life / beamAnim.maxLife;
      const inv = 1 - t;
      const x1 = beamAnim.from === "A" ? 490 : 1110;
      const x2 = beamAnim.from === "A" ? 1190 : 410;
      const col = beamAnim.from === "A" ? "#f59e0b" : "#06b6d4";

      ctx.save();
      ctx.strokeStyle = col;
      ctx.lineWidth = 44 * inv;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(x1, 470);
      ctx.lineTo(x2, 470);
      ctx.stroke();

      ctx.strokeStyle = "#ffffff";
      ctx.lineWidth = 18 * inv;
      ctx.stroke();
      ctx.restore();

      if (glowCtx) {
        glowCtx.save();
        glowCtx.strokeStyle = col;
        glowCtx.lineWidth = 90 * inv;
        glowCtx.beginPath();
        glowCtx.moveTo(x1, 470);
        glowCtx.lineTo(x2, 470);
        glowCtx.stroke();
        glowCtx.restore();
      }
      stage.addLightHalo((x1 + x2) * 0.5, 470, 260, col, 0.8 * inv);
    }
  };
}

/* =========================================================================
   6. MECHA HANGAR CLASH
   ========================================================================= */
function createMechaHangarMode() {
  let clashTimer = 0;

  return {
    artStyle: "neon_volumetric",
    onEnter() {
      clashTimer = 0;
    },
    onEvent(ev, stage) {
      if (ev.type === "mecha_part_welded") {
        stage.audio?.play("mech_clang", { pan: ev.team === "A" ? -0.5 : 0.5 });
        const mx = ev.team === "A" ? 430 : 1170;
        stage.vfx.burstSparks(mx, 450, 32, { color: "#facc15", speed: 440 });
        stage.vfx.addTrauma(0.28);
        stage.vfx.spawnCallout(mx, 290, `TIER ${ev.tier}: ${ev.part}!`, { color: "#fef08a", size: 23 });
      } else if (ev.type === "mecha_weld_progress") {
        stage.audio?.play("weld_spark", { pan: ev.team === "A" ? -0.5 : 0.5 });
        const mx = ev.team === "A" ? 430 : 1170;
        stage.vfx.burstSparks(mx, 460, 12, { color: "#fb923c", speed: 260 });
      } else if (ev.type === "mecha_weld_misfire") {
        stage.audio?.play("penalty", { pan: ev.team === "A" ? -0.5 : 0.5 });
        const mx = ev.team === "A" ? 430 : 1170;
        stage.vfx.burstSmoke(mx, 460, 10, { color: "rgba(30,41,59,0.75)" });
      } else if (ev.type === "mecha_final_clash") {
        clashTimer = 2.4;
        stage.audio?.play("reactor_blast");
        stage.vfx.heavyImpact(800, 450, "#f97316", 1.3);
      }
    },
    step({ dt }) {
      if (clashTimer > 0) clashTimer = Math.max(0, clashTimer - dt);
    },
    renderLayer0({ ctx, W, H }) {
      const g = ctx.createLinearGradient(0, 0, 0, H);
      g.addColorStop(0, "#080d18");
      g.addColorStop(0.6, "#141f35");
      g.addColorStop(1, "#090d16");
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, W, H);
    },
    renderLayer1({ ctx, W, H, time }) {
      drawVolumetricGodRays(ctx, W, H, time, "rgba(56,189,248,0.07)", 4);
      // Overhead Gantry Trusses
      ctx.strokeStyle = "#1e293b";
      ctx.lineWidth = 8;
      ctx.beginPath();
      ctx.moveTo(0, 175);
      ctx.lineTo(W, 175);
      ctx.stroke();
    },
    renderLayer2({ ctx, glowCtx, W, H, time }) {
      // Twin Hangar Gantry Platforms + Holographic Floor Grid
      ctx.fillStyle = "#0f172a";
      ctx.fillRect(0, 685, 1600, 215);
      drawHolographicGrid(ctx, glowCtx, W, H, 685, time, "#38bdf8", 65);
      ctx.fillStyle = "#334155";
      ctx.fillRect(250, 668, 360, 22);
      ctx.fillRect(990, 668, 360, 22);
    },
    renderLayer3({ ctx, glowCtx, stage, modeState, time }) {
      const mechs = modeState.mechs || {
        A: { tier: 0, part_points: 0, power: 0 },
        B: { tier: 0, part_points: 0, power: 0 }
      };

      const drawGiantMech = (cx, mech, primary, accent, name, facingRight) => {
        const tier = Math.max(0, Number(mech?.tier) || 0);
        const pts = Math.max(0, Number(mech?.part_points) || 0);
        const dir = facingRight ? 1 : -1;

        // Overhead Welding Crane Arm
        const craneX = cx + Math.sin(time * 2.1 + cx) * 58;
        ctx.strokeStyle = "#64748b";
        ctx.lineWidth = 7;
        ctx.beginPath();
        ctx.moveTo(craneX, 175);
        ctx.lineTo(craneX, 260);
        ctx.stroke();

        ctx.save();
        ctx.translate(cx, 668);

        // Tier 1+: Hydraulic Strider Legs (Ghost wireframe if tier 0)
        ctx.globalAlpha = tier >= 1 ? 1 : 0.22;
        ctx.fillStyle = "#334155";
        ctx.strokeStyle = primary;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.roundRect(-62, -125, 44, 125, 8);
        ctx.roundRect(18, -125, 44, 125, 8);
        ctx.fill();
        ctx.stroke();

        // Tier 2+: Reactor Chassis Torso & Visor Head
        ctx.globalAlpha = tier >= 2 ? 1 : 0.18;
        ctx.fillStyle = primary;
        ctx.beginPath();
        ctx.roundRect(-78, -255, 156, 136, 14);
        ctx.fill();
        ctx.fillStyle = "#0f172a";
        ctx.beginPath();
        ctx.roundRect(-38, -300, 76, 46, 8);
        ctx.fill();
        ctx.fillStyle = accent;
        ctx.fillRect(-26, -284, 52, 12);

        // Tier 3+: Aegis Shield Arm
        if (tier >= 3) {
          ctx.globalAlpha = 1;
          ctx.fillStyle = accent;
          ctx.beginPath();
          ctx.roundRect(dir * 74 - 16, -245, 32, 126, 10);
          ctx.fill();
        }

        // Tier 4+: Shoulder Plasma Cannon
        if (tier >= 4) {
          ctx.fillStyle = "#e2e8f0";
          ctx.save();
          ctx.translate(-dir * 45, -268);
          ctx.rotate(dir * -0.24);
          ctx.fillRect(0, -14, dir * 115, 24);
          ctx.restore();
        }

        // Tier 5: Overdrive Singularity Core
        if (tier >= 5) {
          ctx.fillStyle = "#fef08a";
          ctx.beginPath();
          ctx.arc(0, -190, 26 + Math.sin(time * 8) * 3, 0, Math.PI * 2);
          ctx.fill();
          stage.addLightHalo(cx, 478, 125, accent, 0.78);
        }
        ctx.restore();

        drawDiegeticBar(ctx, glowCtx, {
          x: cx - 170,
          y: 720,
          w: 340,
          h: 28,
          ratio: tier >= 5 ? 1 : pts / 5,
          colorA: primary,
          colorB: accent,
          label: `${name} (T${tier}/5)`,
          valueText: tier >= 5 ? `MAX | ${mech.power} PWR` : `${pts}/5 WELD`,
          segments: 5
        });
      };

      drawGiantMech(430, mechs.A, "#f97316", "#fde047", "TITAN VANGUARD", true);
      drawGiantMech(1170, mechs.B, "#38bdf8", "#a5f3fc", "AEGIS STRIKER", false);

      // Final Round Automated Clash Beam Duel
      if (clashTimer > 0 || modeState.duel_result) {
        drawLightningArc(ctx, glowCtx, 510, 475, 800, 475, "#f97316", 7, 26);
        drawLightningArc(ctx, glowCtx, 1090, 475, 800, 475, "#38bdf8", 7, 26);
        stage.addLightHalo(800, 475, 190, "#fef08a", 0.8);
      }
    }
  };
}

/* =========================================================================
   7. POTION CAULDRON
   ========================================================================= */
function createPotionCauldronMode() {
  const fillA = new Spring1D(0, 110, 15);
  const fillB = new Spring1D(0, 110, 15);

  return {
    artStyle: "tactile_studio",
    onEnter() {
      fillA.snap(0);
      fillB.snap(0);
    },
    onEvent(ev, stage) {
      const cx = ev.team === "A" ? 470 : 1130;
      const pan = ev.team === "A" ? -0.45 : 0.45;
      if (ev.type === "ingredient_drop") {
        stage.audio?.play("bubble_pop", { pan });
        stage.vfx.burstLiquid(cx, 480, 12, {
          color: ev.team === "A" ? "#c084fc" : "#34d399",
          glow: true
        });
      } else if (ev.type === "sour_slime") {
        stage.audio?.play("slime_splat", { pan });
        stage.vfx.burstLiquid(cx, 430, 22, { color: "#84cc16", glow: true });
        stage.vfx.spawnCallout(cx, 330, "SOUR SLIME BLOCK! (2 HITS)", { color: "#a3e635", size: 22 });
      } else if (ev.type === "slime_neutralize") {
        stage.audio?.play("bubble_pop", { pan });
        stage.vfx.burstSparks(cx, 420, 16, { color: "#bef264" });
      } else if (ev.type === "potion_brewed") {
        stage.audio?.play("potion_overflow", { pan });
        stage.vfx.heavyImpact(cx, 380, ev.team === "A" ? "#e879f9" : "#34d399", 0.95);
        stage.vfx.spawnCallout(cx, 280, `POTION #${ev.brewed} BREWED!`, { color: "#fef08a", size: 28 });
      }
    },
    step({ modeState, dt }) {
      fillA.setTarget((Number(modeState.cauldrons?.A?.fill) || 0) / 100);
      fillB.setTarget((Number(modeState.cauldrons?.B?.fill) || 0) / 100);
      fillA.step(dt);
      fillB.step(dt);
    },
    renderLayer0({ ctx, W, H }) {
      const g = ctx.createLinearGradient(0, 0, 0, H);
      g.addColorStop(0, "#10081c");
      g.addColorStop(0.55, "#211238");
      g.addColorStop(1, "#0b0713");
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, W, H);
    },
    renderLayer1({ ctx, W, H, time }) {
      drawVolumetricGodRays(ctx, W, H, time, "rgba(192,132,252,0.08)", 5);
    },
    renderLayer2({ ctx, stage, time }) {
      // Arcane Oak Lab Bench & Flickering Alchemist Candles
      ctx.fillStyle = "#1c1326";
      ctx.fillRect(0, 680, 1600, 220);
      ctx.fillStyle = "#3b2314";
      ctx.fillRect(140, 662, 1320, 26);

      for (const candleX of [210, 780, 820, 1390]) {
        ctx.fillStyle = "#fef3c7";
        ctx.fillRect(candleX - 7, 626, 14, 36);
        const flicker = Math.sin(time * 14 + candleX) * 2.5;
        ctx.fillStyle = "#facc15";
        ctx.beginPath();
        ctx.ellipse(candleX + flicker * 0.4, 616, 5, 10, 0, 0, Math.PI * 2);
        ctx.fill();
        stage.addLightHalo(candleX, 614, 58, "#fb923c", 0.35);
      }
    },
    renderLayer3({ ctx, glowCtx, stage, modeState, time }) {
      const cA = modeState.cauldrons?.A || { brewed: 0, fill: 0, slime_blocks: 0 };
      const cB = modeState.cauldrons?.B || { brewed: 0, fill: 0, slime_blocks: 0 };

      const drawFlask = (cx, data, ratio, liquidCol, highlightCol, title) => {
        const clamped = Math.max(0.05, Math.min(1, ratio));
        const r = 132;
        const cy = 528;

        // Translucent Glass Flask Silhouette
        ctx.save();
        ctx.beginPath();
        ctx.arc(cx, cy, r, 0, Math.PI * 2);
        ctx.clip();

        // Swirling Magical Liquid
        const topY = cy + r - clamped * (r * 2);
        const lg = ctx.createLinearGradient(cx, topY, cx, cy + r);
        lg.addColorStop(0, highlightCol);
        lg.addColorStop(1, liquidCol);
        ctx.fillStyle = lg;
        ctx.beginPath();
        ctx.moveTo(cx - r - 20, cy + r + 20);
        for (let x = cx - r - 10; x <= cx + r + 10; x += 18) {
          const wy = topY + Math.sin(x * 0.04 + time * 4.5) * 6;
          ctx.lineTo(x, wy);
        }
        ctx.lineTo(cx + r + 20, cy + r + 20);
        ctx.closePath();
        ctx.fill();

        // Rising Effervescent Bubbles
        ctx.fillStyle = "rgba(255,255,255,0.55)";
        for (let b = 0; b < 9; b += 1) {
          const bx = cx - 75 + ((b * 37) % 150) + Math.sin(time * 3 + b) * 8;
          const by = cy + r - (((time * 65 + b * 41) % Math.max(24, clamped * r * 1.85)));
          ctx.beginPath();
          ctx.arc(bx, by, 4 + (b % 3) * 2.5, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();

        // Glass Neck & Rim Specular Reflections
        ctx.strokeStyle = "rgba(226, 232, 240, 0.65)";
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.arc(cx, cy, r, -1.25, Math.PI + 0.28);
        ctx.stroke();
        ctx.strokeRect(cx - 36, cy - r - 56, 72, 60);

        stage.addLightHalo(cx, cy + 20, 155, liquidCol, 0.5);

        // Sour Slime Blob Blocking Neck
        if ((Number(data.slime_blocks) || 0) > 0) {
          const wob = Math.sin(time * 8) * 5;
          ctx.fillStyle = "#84cc16";
          ctx.strokeStyle = "#ecfccb";
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.ellipse(cx, cy - r - 24, 48 + wob, 28 - wob * 0.5, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          ctx.font = '900 13px "Orbitron", sans-serif';
          ctx.fillStyle = "#1a2e05";
          ctx.textAlign = "center";
          ctx.fillText(`SLIME x${data.slime_blocks}`, cx, cy - r - 20);
        }

        // Brewed Potion Vials Shelf Counter (0..5)
        for (let p = 0; p < 5; p += 1) {
          const vx = cx - 88 + p * 44;
          const done = p < (Number(data.brewed) || 0);
          drawProceduralCrest(
            ctx,
            vx,
            698,
            28,
            "cauldron",
            done ? highlightCol : "#334155",
            done ? "#fef08a" : "#475569"
          );
        }

        drawDiegeticBar(ctx, glowCtx, {
          x: cx - 165,
          y: 728,
          w: 330,
          h: 26,
          ratio: (Number(data.fill) || 0) / 100,
          colorA: liquidCol,
          colorB: highlightCol,
          label: title,
          valueText: `${data.brewed || 0}/5 BREWED`
        });
      };

      drawFlask(470, cA, fillA.value, "#9333ea", "#e879f9", "AMETHYST COVEN");
      drawFlask(1130, cB, fillB.value, "#059669", "#6ee7b7", "EMERALD GUILD");
    }
  };
}

export function createTeamModeRenderers() {
  return {
    tug_of_war: createTugOfWarMode(),
    trebuchet_siege: createTrebuchetSiegeMode(),
    dragon_boat: createDragonBoatMode(),
    gravity_pegboard: createGravityPegboardMode(),
    reactor_overload: createReactorOverloadMode(),
    mecha_hangar: createMechaHangarMode(),
    potion_cauldron: createPotionCauldronMode()
  };
}
