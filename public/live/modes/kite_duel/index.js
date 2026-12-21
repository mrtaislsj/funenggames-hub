// Mode 27: Kite-String Sky Duel — Hand-Painted Gouache Windy Coastal Ridge & Braided Kites
// Primary Engine: ENGINE_E_CANVAS_ART (High-DPI Cold-Press Gouache & Watercolor Canvas 2D)
// Fallback / Preview: ENGINE_E_CANVAS_ART (PAINTERLY_STORYBOOK)
// Readability Surface: warm-parchment
// Strictly ZERO SVGs, ZERO Unicode emojis, and ZERO pure #000000/#FFFFFF shading.

import { triggerMaterialFoley } from "../../audio/foley-synth.js?v=3";
import {
  drawCausticLiquid,
  drawDiegeticBar,
  drawForegroundFrame,
  drawGouacheCluster,
  drawNativePipelineDome
} from "../../live-stage.js?v=7";

function clampNum(val, lo, hi, fallback) {
  const n = Number(val);
  return Number.isFinite(n) ? Math.max(lo, Math.min(hi, n)) : fallback;
}

export function createMode() {
  // Pre-computed hilltop spectators on the two headlands
  const SPECTATORS = [];
  for (let i = 0; i < 9; i += 1) {
    const left = i < 5;
    SPECTATORS.push({
      x: left ? 16 + i * 18 : 372 + (i - 5) * 22,
      h: 10 + ((i * 3) % 4),
      phase: i * 1.9,
      coat: ["#a8452f", "#2f5f6b", "#c98a3a", "#5a4a7a", "#3f7a52"][i % 5],
      scarf: left ? "#d96b43" : "#3f8f7b"
    });
  }
  const PENNANT_COLS = ["#d96b43", "#fae69e", "#3f8f7b", "#f7b977", "#8a6894"];

  const kitePositions = (modeState, time) => {
    const kA = clampNum(modeState.kite_a, 10, 100, 74);
    const kB = clampNum(modeState.kite_b, 10, 100, 66);
    return {
      ax: 196 + Math.sin(time * 2.2) * 16,
      ay: 176 - (kA / 100) * 124,
      bx: 284 - Math.sin(time * 2.0) * 16,
      by: 176 - (kB / 100) * 124
    };
  };

  const headland = (ctx, x0, x1, topY, flip) => {
    ctx.fillStyle = "#3d6a55";
    ctx.beginPath();
    ctx.moveTo(x0, 200);
    if (!flip) {
      ctx.quadraticCurveTo(x0 + 20, topY - 4, x1 - 30, topY + 2);
      ctx.quadraticCurveTo(x1 - 8, topY + 6, x1, 200);
    } else {
      ctx.quadraticCurveTo(x0 + 8, topY + 6, x0 + 30, topY + 2);
      ctx.quadraticCurveTo(x1 - 20, topY - 4, x1, 200);
    }
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "rgba(158, 224, 180, 0.35)";
    ctx.beginPath();
    ctx.ellipse((x0 + x1) * 0.5, topY + 3, (x1 - x0) * 0.32, 2.4, 0, 0, Math.PI * 2);
    ctx.fill();
  };

  return {
    id: "kite_duel",
    name: "Kite-String Sky Duel",
    engine: "ENGINE_E_CANVAS_ART",
    fallbackEngine: "ENGINE_E_CANVAS_ART",
    pipeline: "PAINTERLY_STORYBOOK",
    readabilitySurface: "warm-parchment",
    primary: "#d96b43",
    accent: "#3f8f7b",

    onEvent(ev, stage) {
      if (ev.type === "kite_climb" || ev.type === "kite_thermal_climb") {
        triggerMaterialFoley("string_twang");
        stage?.audio?.play?.(ev.type === "kite_thermal_climb" ? "wind_whoosh" : "kite_twang");
      } else if (ev.type === "kite_squall_cut" || ev.type === "kite_string_sliced") {
        triggerMaterialFoley("string_twang");
        stage?.audio?.play?.("spark_snap");
        stage?.vfx?.burstSparks?.(240, 118, 22, { color: "#fae69e" });
        stage?.vfx?.spawnCallout?.(240, 90, ev.type === "kite_string_sliced" ? "SLICE!" : "SQUALL!", { color: "#fae69e" });
      } else if (ev.type === "kite_slack_dodge" || ev.type === "kite_spool_reeled") {
        stage?.audio?.play?.("string_twang");
      }
    },

    step({ dt, vfx, W, H }) {
      if (Math.random() < dt * 9) vfx.spawnWeather(W, H, "leaves", 1, { color: "#f7b977" });
    },

    renderLayer0({ ctx, W, H, tension, time }) {
      drawNativePipelineDome(ctx, W, H, "PAINTERLY_STORYBOOK", ["#323f73", "#8a6894", "#f7c288"], tension, time);
    },
    renderLayer1({ ctx, W, time }) {
      for (let i = 0; i < 5; i += 1) {
        drawGouacheCluster(ctx, ((i * 112 + time * 16) % (W + 80)) - 40, 74 + (i % 2) * 18, 46, 14, {
          baseColor: "#f5cfa0",
          litColor: "#fcf4dc",
          shadeColor: "#8c7299",
          dabs: 5,
          seed: i
        });
      }
    },
    renderLayer2({ ctx, glowCtx, W, time }) {
      drawCausticLiquid(ctx, glowCtx, 0, 196, W, 42, 1, "#8ce0e8", "#2d688c", time);
    },
    renderLayer3({ ctx, W, time }) {
      ctx.strokeStyle = "rgba(252, 244, 220, 0.22)";
      ctx.lineWidth = 1.4;
      for (let i = 0; i < 6; i += 1) {
        const wx = ((time * 90 + i * 86) % (W + 90)) - 45;
        const wy = 48 + i * 24;
        ctx.beginPath();
        ctx.moveTo(wx, wy);
        ctx.quadraticCurveTo(wx + 24, wy - 6, wx + 48, wy - 2);
        ctx.stroke();
      }
    },
    renderLayer4({ ctx, W, time, isPreview }) {
      headland(ctx, -10, 112, 184, false);
      headland(ctx, 360, W + 10, 182, true);
      // Pennant bunting strung between bamboo poles, flapping in the gusts
      const poles = [[6, 112], [372, 470]];
      for (const [p0, p1] of poles) {
        ctx.strokeStyle = "#5c3c28";
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(p0, 190);
        ctx.lineTo(p0, 150);
        ctx.moveTo(p1, 190);
        ctx.lineTo(p1, 150);
        ctx.stroke();
        const sag = 10;
        ctx.strokeStyle = "rgba(252, 244, 220, 0.7)";
        ctx.lineWidth = 0.8;
        ctx.beginPath();
        ctx.moveTo(p0, 152);
        ctx.quadraticCurveTo((p0 + p1) * 0.5, 152 + sag * 2, p1, 152);
        ctx.stroke();
        const count = isPreview ? 5 : 9;
        for (let k = 1; k < count; k += 1) {
          const t = k / count;
          const px = p0 + (p1 - p0) * t;
          const py = 152 + sag * 4 * t * (1 - t);
          const flap = Math.sin(time * 9 + k * 1.3 + p0) * 3;
          ctx.fillStyle = PENNANT_COLS[k % PENNANT_COLS.length];
          ctx.beginPath();
          ctx.moveTo(px - 3, py);
          ctx.lineTo(px + 3, py);
          ctx.lineTo(px + flap, py + 8);
          ctx.closePath();
          ctx.fill();
        }
      }
      // Spectators cheering on the headlands, scarves streaming downwind
      for (const s of SPECTATORS) {
        const left = s.x < 240;
        const groundY = left ? 190 : 188;
        const jump = Math.max(0, Math.sin(time * 4 + s.phase)) * 2;
        const by = groundY - jump;
        ctx.fillStyle = s.coat;
        ctx.beginPath();
        ctx.moveTo(s.x - 4, by);
        ctx.quadraticCurveTo(s.x - 4, by - s.h, s.x, by - s.h);
        ctx.quadraticCurveTo(s.x + 4, by - s.h, s.x + 4, by);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = "#e8b48a";
        ctx.beginPath();
        ctx.arc(s.x, by - s.h - 3, 2.6, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#3a2a36";
        ctx.beginPath();
        ctx.arc(s.x, by - s.h - 4, 2.6, Math.PI, 0);
        ctx.fill();
        ctx.strokeStyle = s.scarf;
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(s.x, by - s.h + 1);
        ctx.quadraticCurveTo(s.x + 5, by - s.h + Math.sin(time * 8 + s.phase) * 2, s.x + 9, by - s.h + 2 + Math.sin(time * 10 + s.phase) * 2);
        ctx.stroke();
        // Arm pointing up at their team kite
        const raise = Math.sin(time * 2.6 + s.phase) > 0;
        ctx.strokeStyle = s.coat;
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(s.x + (left ? 3 : -3), by - s.h + 3);
        ctx.lineTo(s.x + (left ? 6 : -6), by - s.h - (raise ? 6 : 0));
        ctx.stroke();
      }
      // Kite-flyer anchors holding the reels
      for (const ax of [76, 404]) {
        ctx.fillStyle = "#5c3c28";
        ctx.beginPath();
        ctx.arc(ax, 206, 3, 0, Math.PI * 2);
        ctx.fill();
      }
    },
    renderLayer5({ ctx, W }) {
      drawGouacheCluster(ctx, 56, 224, 92, 32, { baseColor: "#488c68", litColor: "#9ee0b4", shadeColor: "#264d42", dabs: 6 });
      drawGouacheCluster(ctx, W - 56, 224, 92, 32, { baseColor: "#488c68", litColor: "#9ee0b4", shadeColor: "#264d42", dabs: 6 });
    },
    renderLayer6({ ctx, W, modeState, time, drawScanlineReflection }) {
      const k = kitePositions(modeState, time);
      // Lake mirror: kites projected onto the band just above the waterline so
      // the scanline reflector paints wobbling painted reflections below it.
      drawScanlineReflection(197, 40, 0.34, 1.6, (rCtx) => {
        rCtx.fillStyle = "#f7c288";
        rCtx.fillRect(0, 186, W, 11);
        const drawRefKite = (kx, ky, col) => {
          const ry = 197 - (197 - ky) * 0.12 - 4;
          rCtx.fillStyle = col;
          rCtx.beginPath();
          rCtx.moveTo(kx, ry - 5);
          rCtx.lineTo(kx + 9, ry);
          rCtx.lineTo(kx, ry + 5);
          rCtx.lineTo(kx - 9, ry);
          rCtx.closePath();
          rCtx.fill();
        };
        drawRefKite(k.ax, k.ay, "#d96b43");
        drawRefKite(k.bx, k.by, "#3f8f7b");
        rCtx.fillStyle = "#3d6a55";
        rCtx.fillRect(0, 190, 112, 7);
        rCtx.fillRect(360, 190, W - 360, 7);
      });
      // Sun-glint dabs drifting on the lake surface
      ctx.fillStyle = "rgba(252, 244, 220, 0.5)";
      for (let i = 0; i < 7; i += 1) {
        const gx = ((i * 71 + time * 12) % (W + 20)) - 10;
        const gy = 204 + (i % 3) * 9;
        ctx.beginPath();
        ctx.ellipse(gx, gy, 6 + (i % 2) * 3, 0.9, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      // Soft contact shadows: flyers, spectators, and kite shadows on the water
      ctx.fillStyle = "rgba(36, 29, 54, 0.32)";
      for (const s of SPECTATORS) {
        ctx.beginPath();
        ctx.ellipse(s.x + 2, s.x < 240 ? 191 : 189, 5, 1.4, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = "rgba(36, 29, 54, 0.18)";
      ctx.beginPath();
      ctx.ellipse(k.ax + 14, 214, 10 - k.ay * 0.03, 2, 0, 0, Math.PI * 2);
      ctx.ellipse(k.bx - 14, 214, 10 - k.by * 0.03, 2, 0, 0, Math.PI * 2);
      ctx.fill();
    },
    renderLayer7({ ctx, glowCtx, modeState, time }) {
      const kA = clampNum(modeState.kite_a, 10, 100, 74);
      const kB = clampNum(modeState.kite_b, 10, 100, 66);

      const drawDiamondKite = (anchorX, kx, ky, col, accent) => {
        ctx.strokeStyle = "#fcf4dc";
        ctx.lineWidth = 1.1;
        ctx.beginPath();
        ctx.moveTo(anchorX, 206);
        ctx.quadraticCurveTo((anchorX + kx) * 0.5, (206 + ky) * 0.5 + 14, kx, ky);
        ctx.stroke();

        ctx.strokeStyle = accent;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(kx, ky + 14);
        for (let s = 1; s <= 5; s += 1) {
          const tx = kx - s * 7 + Math.sin(time * 7 + s) * 6;
          const ty = ky + 14 + s * 8;
          ctx.lineTo(tx, ty);
        }
        ctx.stroke();

        // Paper lantern bows along the tail
        for (let s = 1; s <= 4; s += 1) {
          const tx = kx - s * 7 + Math.sin(time * 7 + s) * 6;
          const ty = ky + 14 + s * 8;
          ctx.fillStyle = s % 2 === 0 ? col : "#fae69e";
          ctx.beginPath();
          ctx.arc(tx, ty, 2.4, 0, Math.PI * 2);
          ctx.fill();
        }

        ctx.save();
        ctx.translate(kx, ky);
        ctx.rotate(Math.sin(time * 3.5 + kx) * 0.12);
        ctx.fillStyle = col;
        ctx.strokeStyle = "#241d36";
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(0, -16);
        ctx.lineTo(13, 0);
        ctx.lineTo(0, 16);
        ctx.lineTo(-13, 0);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        // Bamboo cross-spar lines
        ctx.strokeStyle = "rgba(252, 244, 220, 0.55)";
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(0, -15);
        ctx.lineTo(0, 15);
        ctx.moveTo(-12, 0);
        ctx.lineTo(12, 0);
        ctx.stroke();
        ctx.restore();
      };

      const kp = kitePositions(modeState, time);
      drawDiamondKite(76, kp.ax, kp.ay, "#d96b43", "#fae69e");
      drawDiamondKite(404, kp.bx, kp.by, "#3f8f7b", "#9de0be");

      drawDiegeticBar(ctx, glowCtx, { x: 24, y: 242, w: 176, h: 13, ratio: kA / 100, colorA: "#d96b43", colorB: "#fae69e", label: "SUNBURST", valueText: `${Math.round(kA)}M` });
      drawDiegeticBar(ctx, glowCtx, { x: 280, y: 242, w: 176, h: 13, ratio: kB / 100, colorA: "#3f8f7b", colorB: "#9de0be", label: "ZEPHYR", valueText: `${Math.round(kB)}M` });
    },
    renderLayer8({ ctx, W, H, time }) {
      drawForegroundFrame(ctx, W, H, time, "ferns");
    },
    renderLayer9({ setAmbient, addLight, modeState, time }) {
      setAmbient("#241c38", 0.14);
      addLight(240, 82, 130, "#fae69e", 0.72, 0.03);
      const kp = kitePositions(modeState, time);
      addLight(kp.ax, kp.ay, 34, "#f7b977", 0.3, 0.04);
      addLight(kp.bx, kp.by, 34, "#9de0be", 0.3, 0.04);
      addLight(240, 210, 120, "#8ce0e8", 0.18, 0.06);
    }
  };
}
