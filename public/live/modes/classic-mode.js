// Bespoke 5-Layer Renderer for Mode 1: Classic Live Stage (`painted_epic` / `tactile_studio`)
// Grand sunlit-to-spotlight championship theater stage with volumetric stage spotlights,
// animated audience silhouettes, floating golden dust motes, live animated race bars/podium risers,
// and confetti shockwave bursts on reveal.
// Strictly ZERO Unicode emojis and ZERO SVG elements anywhere in this module.

import { Spring1D } from "../live-vfx.js";
import {
  drawArticulatedAvatar,
  drawDiegeticBar,
  drawProceduralCrest,
  drawVolumetricGodRays,
  drawVolumetricSpotlight
} from "../live-stage.js";

export function createClassicModeRenderer() {
  const riserSprings = Array.from({ length: 5 }, () => new Spring1D(0.18, 120, 15));
  let lastPhaseKey = "";

  return {
    artStyle: "painted_epic",

    onEnter() {
      lastPhaseKey = "";
      riserSprings.forEach((s) => s.snap(0.18));
    },

    step({ room, players, dt, vfx, audio, time }) {
      const phase = String(room?.phase || "lobby");
      const qIdx = Number(room?.current_index) || 0;
      const pKey = `${phase}:${qIdx}`;
      if (pKey !== lastPhaseKey) {
        const prev = lastPhaseKey;
        lastPhaseKey = pKey;
        if (prev && (phase === "reveal" || phase === "podium")) {
          audio?.play("confetti_burst");
          vfx.zoomPunch(0.038);
          vfx.spawnShockwave(800, 440, { color: "#facc15", endSize: 360, maxLife: 0.62 });
          vfx.burstConfetti(480, 320, 28, { speed: 460 });
          vfx.burstConfetti(800, 280, 36, { speed: 520 });
          vfx.burstConfetti(1120, 320, 28, { speed: 460 });
        } else if (prev && phase === "question") {
          audio?.play("spotlight_on");
        }
      }

      const sorted = [...players].sort((a, b) => (Number(b.score) || 0) - (Number(a.score) || 0));
      const topScore = Math.max(1000, Number(sorted[0]?.score) || 1000);
      for (let i = 0; i < 5; i += 1) {
        const p = sorted[i];
        const target = p ? Math.max(0.16, Math.min(1, (Number(p.score) || 0) / topScore)) : 0.14 + i * 0.03;
        riserSprings[i].setTarget(target);
        riserSprings[i].step(dt);
      }

      if (Math.random() < dt * 10) {
        vfx.spawnAmbientEmber(160 + Math.random() * 1280, 720, {
          color: Math.random() > 0.5 ? "#fde047" : "#7dd3fc",
          vy: -42,
          size: 2.4
        });
      }
    },

    renderLayer0({ ctx, W, H, room, time }) {
      const isClimax = room?.phase === "reveal" || room?.phase === "podium";
      const g = ctx.createLinearGradient(0, 0, 0, H);
      if (isClimax) {
        g.addColorStop(0, "#170e38");
        g.addColorStop(0.48, "#3b1d6e");
        g.addColorStop(0.82, "#78350f");
        g.addColorStop(1, "#090d1e");
      } else {
        g.addColorStop(0, "#09122c");
        g.addColorStop(0.52, "#172554");
        g.addColorStop(0.85, "#1e1b4b");
        g.addColorStop(1, "#070b18");
      }
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, W, H);

      // Warm sunlit-to-spotlight dome halo
      const dome = ctx.createRadialGradient(W * 0.5, 190, 24, W * 0.5, 240, 680);
      dome.addColorStop(0, isClimax ? "rgba(250, 204, 21, 0.30)" : "rgba(56, 189, 248, 0.22)");
      dome.addColorStop(1, "rgba(0, 0, 0, 0)");
      ctx.fillStyle = dome;
      ctx.fillRect(0, 0, W, H);

      // Subtle marquee light arch
      ctx.save();
      for (let i = 0; i < 19; i += 1) {
        const ang = Math.PI + (i / 18) * Math.PI;
        const lx = W * 0.5 + Math.cos(ang) * 640;
        const ly = 540 + Math.sin(ang) * 430;
        const pulse = 0.4 + 0.6 * Math.abs(Math.sin(time * 3.5 + i * 0.45));
        ctx.globalAlpha = pulse * 0.65;
        ctx.fillStyle = i % 2 === 0 ? "#fef08a" : "#7dd3fc";
        ctx.beginPath();
        ctx.arc(lx, ly, 4.5, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    },

    renderLayer1({ ctx, glowCtx, W, H, time, room }) {
      const isClimax = room?.phase === "reveal" || room?.phase === "podium";
      drawVolumetricGodRays(
        ctx,
        W,
        H,
        time,
        isClimax ? "rgba(254, 240, 138, 0.11)" : "rgba(125, 211, 252, 0.08)",
        5
      );

      // Sweeping Championship Stage Spotlights
      const spots = [
        { sx: 260, baseDst: 560, col: "rgba(56, 189, 248, 0.24)", phase: 0 },
        { sx: 800, baseDst: 800, col: "rgba(250, 204, 21, 0.28)", phase: 1.8 },
        { sx: 1340, baseDst: 1040, col: "rgba(244, 63, 94, 0.22)", phase: 3.4 }
      ];
      for (const sp of spots) {
        const dstX = sp.baseDst + Math.sin(time * 1.45 + sp.phase) * 180;
        drawVolumetricSpotlight(ctx, glowCtx, sp.sx, -10, dstX, 690, 26, 260, sp.col, isClimax ? 0.32 : 0.22);
      }

      // Velvet Theater Side Curtains & Overhead Truss
      ctx.fillStyle = "#1e1238";
      ctx.fillRect(0, 0, 96, 690);
      ctx.fillRect(W - 96, 0, 96, 690);
      ctx.strokeStyle = "#f59e0b";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(96, 0);
      ctx.lineTo(96, 685);
      ctx.moveTo(W - 96, 0);
      ctx.lineTo(W - 96, 685);
      ctx.stroke();
    },

    renderLayer2({ ctx, stage, W, H, time }) {
      // Animated Cheering Audience Silhouettes in Orchestra Pit
      ctx.fillStyle = "#080d1f";
      for (let i = 0; i < 26; i += 1) {
        const ax = 110 + i * 56;
        const bob = Math.abs(Math.sin(time * 3.8 + i * 0.9)) * 7;
        ctx.beginPath();
        ctx.arc(ax, 654 - bob, 14, 0, Math.PI * 2);
        ctx.roundRect(ax - 18, 668 - bob, 36, 36, 10);
        ctx.fill();
      }

      // Tactile Specular Championship Stage Floor Deck
      const deckGrad = ctx.createLinearGradient(0, 675, 0, H);
      deckGrad.addColorStop(0, "#1e293b");
      deckGrad.addColorStop(0.2, "#0f172a");
      deckGrad.addColorStop(1, "#030712");
      ctx.fillStyle = deckGrad;
      ctx.fillRect(60, 675, W - 120, H - 675);

      // Chrome Rim & Specular Stage Lip
      ctx.fillStyle = "#38bdf8";
      ctx.fillRect(60, 675, W - 120, 4);
      ctx.fillStyle = "rgba(255, 255, 255, 0.22)";
      ctx.fillRect(140, 684, W - 280, 6);
      stage.addLightHalo(W * 0.5, 675, 380, "#38bdf8", 0.28);
    },

    renderLayer3({ ctx, glowCtx, stage, room, players, time }) {
      const sorted = [...players].sort((a, b) => (Number(b.score) || 0) - (Number(a.score) || 0));
      const order = [3, 1, 0, 2, 4]; // Center #1 champion riser
      const palette = ["#facc15", "#38bdf8", "#f43f5e", "#34d399", "#c084fc"];
      const isReveal = room?.phase === "reveal" || room?.phase === "podium";

      order.forEach((rankIdx, slotIdx) => {
        const p = sorted[rankIdx];
        const cx = 360 + slotIdx * 220;
        const springVal = riserSprings[rankIdx]?.value ?? 0.2;
        const riserH = Math.round(70 + springVal * 235);
        const topY = 675 - riserH;
        const col = palette[rankIdx % palette.length];

        // Tactile Glass & Metallic Riser Column
        const rg = ctx.createLinearGradient(cx - 68, topY, cx + 68, 675);
        rg.addColorStop(0, col);
        rg.addColorStop(0.35, "rgba(15, 23, 42, 0.92)");
        rg.addColorStop(1, "#090d1a");
        ctx.fillStyle = rg;
        ctx.strokeStyle = col;
        ctx.lineWidth = rankIdx === 0 ? 3.5 : 2.2;
        ctx.beginPath();
        ctx.roundRect(cx - 68, topY, 136, riserH, [12, 12, 0, 0]);
        ctx.fill();
        ctx.stroke();

        // Specular Glass Highlight
        ctx.fillStyle = "rgba(255, 255, 255, 0.24)";
        ctx.fillRect(cx - 58, topY + 6, 18, Math.max(12, riserH - 14));

        // Rank Medallion & Score Readout on Riser Front
        ctx.font = '900 22px "Orbitron", sans-serif';
        ctx.fillStyle = "#ffffff";
        ctx.textAlign = "center";
        ctx.fillText(`#${rankIdx + 1}`, cx, topY + 34);
        ctx.font = '800 14px "Orbitron", monospace';
        ctx.fillStyle = "#fef08a";
        ctx.fillText(p ? `${Number(p.score) || 0} PTS` : "STANDBY", cx, topY + 58);

        if (p) {
          drawArticulatedAvatar(ctx, glowCtx, {
            x: cx,
            y: topY - 30,
            scale: rankIdx === 0 ? 1.05 : 0.92,
            color: col,
            pose: isReveal || p.answered_current ? "cheer" : "idle",
            crowned: rankIdx === 0 && (Number(p.score) || 0) > 0,
            anim: time + rankIdx * 0.8,
            label: p.display_name || p.login_id
          });
          if (p.answered_current) {
            stage.addLightHalo(cx, topY - 24, 64, col, 0.52);
          }
        } else {
          drawProceduralCrest(ctx, cx, topY - 26, 28, rankIdx === 0 ? "crown" : "broadcast", col, "#fef08a");
        }
      });

      // Live Room Answer Participation Meter
      const total = Math.max(1, players.length);
      const answered = players.filter((p) => p.answered_current).length;
      const ratio = players.length > 0 ? answered / total : 0;
      drawDiegeticBar(ctx, glowCtx, {
        x: 450,
        y: 736,
        w: 700,
        h: 30,
        ratio,
        colorA: "#0284c7",
        colorB: "#facc15",
        label: `CHAMPIONSHIP STAGE // ${players.length} CONTENDERS`,
        valueText: room?.phase === "question" ? `${answered}/${players.length} LOCKED IN` : String(room?.phase || "LOBBY").toUpperCase()
      });
    }
  };
}
