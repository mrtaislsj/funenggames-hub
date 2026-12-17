// Batch A — Solo Arena Mode 37: Spin-Top Arena Royale (NEON_HYPER_ARCADE)
// Floating Sky-Ring Above Layered Clouds: glowing gyro tops, motion-smear rings, shrinking arena rim,
// metallic clash sparks, and outer Ghost Orbit where 2 consecutive right answers slingshot back inside!
// Strictly ZERO Unicode emojis, ZERO SVG elements, ZERO style mixing, ZERO pure #000000/#FFFFFF.

import {
  drawDiegeticBar,
  drawForegroundFrame,
  drawHolographicGrid,
  drawNativePipelineDome,
  drawSmoothVolumetricCone,
  hexAlpha
} from "../live-stage.js?v=5";

export function createBatchASoloRenderers() {
  const TOP_COLORS = ["#14c2e8", "#f02e7e", "#fad02c", "#5be0a6", "#c56bff", "#ff9b42"];

  function drawGyroTop(ctx, glowCtx, x, y, color, ghost, time, label) {
    ctx.save();
    ctx.globalAlpha = ghost ? 0.52 : 1;
    ctx.translate(x, y);

    // High-speed motion-smear gyro disc
    ctx.strokeStyle = color;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.ellipse(0, 0, 13, 6.5, 0, 0, Math.PI * 2);
    ctx.stroke();

    // Spinning Tri-Blade Chrome Rotor
    ctx.save();
    ctx.scale(1, 0.52);
    ctx.rotate(time * 22);
    ctx.fillStyle = "#eef8fc";
    for (let b = 0; b < 3; b += 1) {
      ctx.rotate((Math.PI * 2) / 3);
      ctx.fillRect(-2, -12, 4, 12);
    }
    ctx.restore();

    // Glowing Bit-Chip Core
    ctx.fillStyle = "#fad02c";
    ctx.beginPath();
    ctx.arc(0, -1.5, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    if (glowCtx && !ghost) {
      glowCtx.fillStyle = hexAlpha(color, 0.5);
      glowCtx.beginPath();
      glowCtx.arc(x, y, 16, 0, Math.PI * 2);
      glowCtx.fill();
    }

    if (label && !ctx.__isPreview && ctx.__hiDpiQueue) {
      ctx.__hiDpiQueue.push({
        kind: "nameplate",
        x,
        y: y + 12,
        text: label.slice(0, 14),
        textColor: "#fdf6e2",
        borderColor: color,
        row: 0
      });
    }
  }

  return {
    spin_top_royale: {
      pipeline: "NEON_HYPER_ARCADE",
      onEvent(ev, stage) {
        if (ev.type === "spintop_clash") {
          stage.audio?.play("gyro_clank");
          stage.vfx.burstSparks(240, 146, 18, { color: "#fad02c" });
        } else if (ev.type === "spintop_slingshot_return") {
          stage.audio?.play("turbo_sweep");
          stage.vfx.spawnCallout(240, 92, `${ev.player} SLINGSHOT IN!`, { color: "#5be0a6" });
        } else if (ev.type === "spintop_ring_out") {
          stage.audio?.play("wrong_buzz");
        }
      },
      step({ dt, vfx }) {
        if (Math.random() < dt * 10) {
          vfx.burstSparks(240 + (Math.random() - 0.5) * 60, 146 + (Math.random() - 0.5) * 24, 3, {
            color: "#9bf8ff",
            speed: 90,
            maxLife: 0.22
          });
        }
      },
      renderLayer0({ ctx, W, H, tension, time }) {
        drawNativePipelineDome(ctx, W, H, "NEON_HYPER_ARCADE", ["#090820", "#1b1648", "#3a226e"], tension, time);
      },
      renderLayer1({ ctx, W, time }) {
        ctx.fillStyle = "rgba(110, 78, 168, 0.22)";
        for (let i = 0; i < 5; i += 1) {
          const cx = ((i * 112 + time * 14) % (W + 80)) - 40;
          ctx.beginPath();
          ctx.ellipse(cx, 206 + (i % 2) * 12, 54, 14, 0, 0, Math.PI * 2);
          ctx.fill();
        }
      },
      renderLayer2({ ctx, W, H, time }) {
        drawHolographicGrid(ctx, null, W, H, 186, time, "#14c2e8", 16);
      },
      renderLayer3({ ctx, glowCtx, H }) {
        drawSmoothVolumetricCone(ctx, glowCtx, 240, 0, 240, H, 46, 200, "#9bf8ff", 0.12);
      },
      renderLayer4({ ctx }) {
        // Outer Ghost Orbit Holo-Track
        ctx.strokeStyle = "rgba(155, 248, 255, 0.3)";
        ctx.lineWidth = 1.6;
        ctx.setLineDash([6, 5]);
        ctx.beginPath();
        ctx.ellipse(240, 146, 188, 74, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);
      },
      renderLayer5({ ctx, glowCtx, modeState }) {
        const pct = Math.max(48, Math.min(100, Number(modeState.ring_radius) || 88)) / 100;
        const rx = 142 * pct;
        const ry = 56 * pct;

        const g = ctx.createRadialGradient(240, 142, 10, 240, 146, rx);
        g.addColorStop(0, "#263366");
        g.addColorStop(0.75, "#161d42");
        g.addColorStop(1, "#0e122b");
        ctx.fillStyle = g;
        ctx.strokeStyle = "#fad02c";
        ctx.lineWidth = 2.8;
        ctx.beginPath();
        ctx.ellipse(240, 146, rx, ry, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        if (glowCtx) {
          glowCtx.strokeStyle = "rgba(250, 208, 44, 0.52)";
          glowCtx.lineWidth = 6;
          glowCtx.beginPath();
          glowCtx.ellipse(240, 146, rx, ry, 0, 0, Math.PI * 2);
          glowCtx.stroke();
        }
      },
      renderLayer6() {},
      renderLayer7({ ctx, glowCtx, modeState, players, time }) {
        const pct = Math.max(48, Math.min(100, Number(modeState.ring_radius) || 88)) / 100;
        const ghostMap = modeState.ghost_orbit || {};
        const list = players.length ? players.slice(0, 8) : [{ login_id: "p1", display_name: "ALEX" }, { login_id: "p2", display_name: "MAYA" }, { login_id: "p3", display_name: "LIAM" }];

        list.forEach((p, idx) => {
          const lk = String(p.login_id || "").toLowerCase();
          const isGhost = Boolean(ghostMap[lk]);
          const ang = time * (isGhost ? 1.4 : 2.8 + (idx % 3) * 0.4) + idx * 1.9;
          const radX = isGhost ? 186 : 84 * pct * (0.45 + ((idx * 17) % 50) / 100);
          const radY = isGhost ? 73 : 32 * pct * (0.45 + ((idx * 17) % 50) / 100);
          const tx = 240 + Math.cos(ang) * radX;
          const ty = 146 + Math.sin(ang) * radY;
          drawGyroTop(ctx, glowCtx, tx, ty, TOP_COLORS[idx % TOP_COLORS.length], isGhost, time + idx, p.display_name || "");
        });

        drawDiegeticBar(ctx, glowCtx, {
          x: 96,
          y: 242,
          w: 288,
          h: 13,
          ratio: pct,
          colorA: "#14c2e8",
          colorB: "#fad02c",
          label: "SKY-RING ARENA",
          valueText: `${Math.round(pct * 100)}% RADIUS`
        });
      },
      renderLayer8({ ctx, W, H, time }) {
        drawForegroundFrame(ctx, W, H, time, "girders");
      },
      renderLayer9({ setAmbient, addLight }) {
        setAmbient("#090822", 0.24);
        addLight(240, 146, 115, "#14c2e8", 0.82, 0.06);
      }
    }
  };
}
