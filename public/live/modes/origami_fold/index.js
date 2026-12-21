// Mode 23: Origami Fold-Off — Hardware-Accelerated CSS 3D Hinged Washi Dragons & Cutting Mats
// Primary Engine: ENGINE_F_CSS3D_HYBRID (CSS 3D `preserve-3d` Hinged Washi Facets + Canvas VFX)
// Fallback / Preview: ENGINE_E_CANVAS_ART (PAPERCRAFT_SHADOWTHEATER)
// Readability Surface: warm-parchment
// Strictly ZERO SVGs, ZERO Unicode emojis, and ZERO pure #000000/#FFFFFF shading.

import { triggerMaterialFoley } from "../../audio/foley-synth.js?v=3";
import {
  drawCutPaperLayer,
  drawDiegeticBar,
  drawForegroundFrame,
  drawNativePipelineDome,
  drawSmoothVolumetricCone,
  drawTexturedBevelPanel,
  lerpHex
} from "../../live-stage.js?v=7";

function clampNum(val, lo, hi, fallback) {
  const n = Number(val);
  return Number.isFinite(n) ? Math.max(lo, Math.min(hi, n)) : fallback;
}

export function createMode() {
  let cssRigs = null;
  const MAT_Y = 214;
  const quad = (cx, cy, w, h, a) => {
    const c = Math.cos(a);
    const s = Math.sin(a);
    return [[-w, -h], [w, -h], [w, h], [-w, h]].map(([x, y]) => [cx + x * c - y * s, cy + x * s + y * c]);
  };
  const washiSheets = [
    { pts: quad(40, 228, 15, 8, -0.18), fill: "#c94a38", dot: "#f29f67" },
    { pts: quad(64, 232, 13, 7, 0.22), fill: "#e8b44c", dot: "#faeed7" },
    { pts: quad(420, 229, 15, 8, 0.16), fill: "#2d7a78", dot: "#7fd1be" },
    { pts: quad(446, 233, 12, 7, -0.25), fill: "#6e4a8c", dot: "#c9a8e8" },
    { pts: quad(240, 226, 18, 6, 0.04), fill: "#efe0c4", dot: "#c94a38" }
  ];
  function tracePts(ctx, pts, dx, dy) {
    ctx.beginPath();
    ctx.moveTo(pts[0][0] + dx, pts[0][1] + dy);
    for (let i = 1; i < pts.length; i += 1) ctx.lineTo(pts[i][0] + dx, pts[i][1] + dy);
    ctx.closePath();
  }

  function buildOrigamiRig(ctx, leftPct, baseHex, highlightHex) {
    const body = ctx.createPlane({
      width: "96px",
      height: "136px",
      left: leftPct,
      top: "52%",
      tint: baseHex,
      textureId: "washi_cardstock",
      border: "2px solid rgba(232, 180, 76, 0.85)"
    });
    body.style.marginLeft = "-48px";
    body.style.marginTop = "-68px";
    body.style.clipPath = "polygon(50% 0%, 100% 42%, 50% 100%, 0% 42%)";

    const wingL = ctx.createPlane({
      width: "84px",
      height: "68px",
      left: leftPct,
      top: "50%",
      tint: highlightHex,
      textureId: "washi_cardstock",
      border: "1.5px solid rgba(250, 238, 215, 0.78)"
    });
    wingL.style.marginLeft = "-84px";
    wingL.style.marginTop = "-34px";
    wingL.style.transformOrigin = "100% 50%";
    wingL.style.clipPath = "polygon(100% 24%, 100% 82%, 0% 18%)";

    const wingR = ctx.createPlane({
      width: "84px",
      height: "68px",
      left: leftPct,
      top: "50%",
      tint: highlightHex,
      textureId: "washi_cardstock",
      border: "1.5px solid rgba(250, 238, 215, 0.78)"
    });
    wingR.style.marginLeft = "0px";
    wingR.style.marginTop = "-34px";
    wingR.style.transformOrigin = "0% 50%";
    wingR.style.clipPath = "polygon(0% 24%, 100% 18%, 0% 82%)";

    const crest = ctx.createPlane({
      width: "34px",
      height: "44px",
      left: leftPct,
      top: "40%",
      tint: "#faeed7",
      textureId: "washi_cardstock",
      border: "1.5px solid rgba(232, 180, 76, 0.9)"
    });
    crest.style.marginLeft = "-17px";
    crest.style.marginTop = "-22px";
    crest.style.transformOrigin = "50% 100%";
    crest.style.clipPath = "polygon(50% 0%, 100% 70%, 50% 100%, 0% 70%)";

    return { body, wingL, wingR, crest };
  }

  function drawOrigamiStage(ctx, cx, cy, folds, baseCol, time) {
    const hover = folds >= 10 ? Math.sin(time * 4 + cx) * 6 - 8 : 0;
    const wingFlap = folds >= 7 ? Math.sin(time * 7) * 8 : 0;
    const y = cy + hover;

    if (folds <= 3) {
      drawCutPaperLayer(ctx, [[cx, y - 30], [cx + 30, y], [cx, y + 30], [cx - 30, y]], {
        fill: baseCol,
        creaseSplit: true,
        elevation: 4,
        foilEdge: true
      });
    } else if (folds <= 7) {
      drawCutPaperLayer(ctx, [[cx, y - 34], [cx + 22, y + 4], [cx, y + 28], [cx - 22, y + 4]], {
        fill: baseCol,
        creaseSplit: true,
        elevation: 5,
        foilEdge: true
      });
      drawCutPaperLayer(ctx, [[cx, y - 34], [cx + 12, y + 8], [cx, y + 2]], {
        fill: lerpHex(baseCol, "#faeed7", 0.28),
        elevation: 6,
        foilEdge: true
      });
    } else {
      drawCutPaperLayer(ctx, [[cx - 6, y], [cx - 36, y - 18 + wingFlap], [cx - 16, y + 10]], {
        fill: lerpHex(baseCol, "#e8b44c", 0.25),
        elevation: 6,
        foilEdge: true
      });
      drawCutPaperLayer(ctx, [[cx + 6, y], [cx + 36, y - 18 + wingFlap], [cx + 16, y + 10]], {
        fill: lerpHex(baseCol, "#e8b44c", 0.25),
        elevation: 6,
        foilEdge: true
      });
      drawCutPaperLayer(ctx, [[cx, y - 28], [cx + 10, y + 4], [cx, y + 28], [cx - 10, y + 4]], {
        fill: baseCol,
        creaseSplit: true,
        elevation: 7,
        foilEdge: true
      });
      drawCutPaperLayer(ctx, [[cx, y - 28], [cx + 11, y - 34], [cx + 4, y - 20]], {
        fill: "#faeed7",
        elevation: 8,
        foilEdge: true
      });
    }
  }

  return {
    id: "origami_fold",
    name: "Origami Fold-Off",
    engine: "ENGINE_F_CSS3D_HYBRID",
    fallbackEngine: "ENGINE_E_CANVAS_ART",
    pipeline: "PAPERCRAFT_SHADOWTHEATER",
    readabilitySurface: "warm-parchment",
    primary: "#c94a38",
    accent: "#2d7a78",

    setupCss3D(domCtx) {
      const rigA = buildOrigamiRig(domCtx, "28%", "#c94a38", "#e8845c");
      const rigB = buildOrigamiRig(domCtx, "72%", "#2d7a78", "#6ec7b4");
      cssRigs = { rigA, rigB };
    },

    updateCss3D({ time, modeState }) {
      if (!cssRigs) return;
      const fA = clampNum(modeState.fold_a, 0, 12, 7);
      const fB = clampNum(modeState.fold_b, 0, 12, 5);

      const animateRig = (rig, folds, phase) => {
        const progress = folds / 12;
        const soarZ = 18 + progress * 46 + (folds >= 10 ? Math.sin(time * 3.8 + phase) * 14 : 0);
        const pitch = 18 - progress * 10 + Math.sin(time * 2.4 + phase) * 5;
        const flap = (12 + progress * 42) + Math.sin(time * (4.5 + progress * 3.5) + phase) * (10 + progress * 26);

        rig.body.style.transform = `translateZ(${soarZ.toFixed(1)}px) rotateX(${pitch.toFixed(1)}deg) scaleX(${(1.05 - progress * 0.35).toFixed(2)})`;
        rig.wingL.style.opacity = folds >= 3 ? "1" : "0.25";
        rig.wingR.style.opacity = folds >= 3 ? "1" : "0.25";
        rig.wingL.style.transform = `translateZ(${(soarZ + 6).toFixed(1)}px) rotateY(${flap.toFixed(1)}deg) rotateZ(-6deg)`;
        rig.wingR.style.transform = `translateZ(${(soarZ + 6).toFixed(1)}px) rotateY(${(-flap).toFixed(1)}deg) rotateZ(6deg)`;
        rig.crest.style.opacity = folds >= 7 ? "1" : "0";
        rig.crest.style.transform = `translateZ(${(soarZ + 14).toFixed(1)}px) rotateX(${(-22 + Math.sin(time * 5 + phase) * 8).toFixed(1)}deg)`;
      };

      animateRig(cssRigs.rigA, fA, 0);
      animateRig(cssRigs.rigB, fB, 1.4);
    },

    onEvent(ev, stage) {
      if (ev.type === "origami_crease" || ev.type === "origami_smooth") {
        triggerMaterialFoley("paper_fold");
        stage?.audio?.play?.("paper_fold", { pan: ev.team === "A" ? -0.45 : 0.45 });
        stage?.vfx?.burstDebris?.(ev.team === "A" ? 132 : 348, 146, 6, { color: "#faeed7", groundY: 220 });
      } else if (ev.type === "origami_crease_swiped") {
        stage?.audio?.play?.((Number(ev.precision) || 0) >= 0.7 ? "chime_spark" : "bamboo_clack", { pan: ev.team === "A" ? -0.45 : 0.45 });
        stage?.vfx?.burstSparks?.(ev.team === "A" ? 132 : 348, 138, 14, { color: "#fae27a" });
      } else if (ev.type === "origami_wrinkle_smoothed") {
        stage?.audio?.play?.("paper_fold");
      } else if (ev.type === "origami_crumple") {
        stage?.audio?.play?.("wrong_buzz");
      }
    },

    step({ dt, vfx, W, H }) {
      if (Math.random() < dt * 5) vfx.spawnWeather(W, H, "motes", 1, { color: "#faeed7" });
    },

    renderLayer0({ ctx, W, H, tension, time }) {
      drawNativePipelineDome(ctx, W, H, "PAPERCRAFT_SHADOWTHEATER", ["#211726", "#3d2738", "#6e4244"], tension, time);
    },
    renderLayer1({ ctx, W }) {
      drawTexturedBevelPanel(ctx, 0, 36, W, 196, { baseColor: "#4f3224", textureId: "oak_wood", radius: 0, rivets: false });
    },
    renderLayer2({ ctx }) {
      for (const mx of [38, 254]) {
        drawTexturedBevelPanel(ctx, mx, 62, 188, 152, { baseColor: "#262c3b", textureId: "washi_cardstock", radius: 5, rivets: false });
        ctx.strokeStyle = "rgba(232, 180, 76, 0.18)";
        ctx.lineWidth = 0.8;
        for (let gx = mx + 18; gx < mx + 180; gx += 18) {
          ctx.beginPath();
          ctx.moveTo(gx, 70);
          ctx.lineTo(gx, 206);
          ctx.stroke();
        }
        for (let gy = 78; gy < 206; gy += 18) {
          ctx.beginPath();
          ctx.moveTo(mx + 10, gy);
          ctx.lineTo(mx + 178, gy);
          ctx.stroke();
        }
      }
    },
    renderLayer3({ ctx, glowCtx, H }) {
      drawSmoothVolumetricCone(ctx, glowCtx, 240, -10, 240, H, 64, 280, "#faeed7", 0.18);
    },
    renderLayer4({ ctx }) {
      drawCutPaperLayer(ctx, [[234, 80], [246, 80], [244, 188], [236, 188]], { fill: "#e8b44c", elevation: 3, foilEdge: true });
    },
    renderLayer5({ ctx, W, H, time }) {
      // Woven tatami craft mat with dark cloth borders
      ctx.save();
      const straw = ctx.createLinearGradient(0, MAT_Y, 0, H);
      straw.addColorStop(0, "#c9b27a");
      straw.addColorStop(0.5, "#a8935c");
      straw.addColorStop(1, "#7a6a42");
      ctx.fillStyle = straw;
      ctx.fillRect(0, MAT_Y, W, H - MAT_Y);
      ctx.strokeStyle = "rgba(92, 74, 40, 0.28)";
      ctx.lineWidth = 0.6;
      for (let y = MAT_Y + 3; y < H; y += 2.5) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(W, y);
        ctx.stroke();
      }
      ctx.strokeStyle = "rgba(253, 246, 226, 0.08)";
      for (let x = 6; x < W; x += 12) {
        ctx.beginPath();
        ctx.moveTo(x, MAT_Y + 4);
        ctx.lineTo(x, H);
        ctx.stroke();
      }
      // Heri borders (indigo cloth with gold weave diamonds)
      ctx.fillStyle = "#262c3b";
      ctx.fillRect(0, MAT_Y, W, 4);
      ctx.fillRect(236, MAT_Y, 8, H - MAT_Y);
      ctx.fillStyle = "#c9963a";
      for (let x = 6; x < W; x += 14) {
        ctx.beginPath();
        ctx.moveTo(x, MAT_Y + 0.5);
        ctx.lineTo(x + 2, MAT_Y + 2);
        ctx.lineTo(x, MAT_Y + 3.5);
        ctx.lineTo(x - 2, MAT_Y + 2);
        ctx.closePath();
        ctx.fill();
      }
      for (let y = MAT_Y + 10; y < H; y += 12) ctx.fillRect(239, y, 2, 2);
      // Lamp pools under each workspace
      for (const lx of [132, 348]) {
        const pool = ctx.createRadialGradient(lx, MAT_Y + 10, 2, lx, MAT_Y + 10, 90);
        pool.addColorStop(0, "rgba(250, 238, 215, 0.2)");
        pool.addColorStop(1, "rgba(250, 238, 215, 0)");
        ctx.fillStyle = pool;
        ctx.fillRect(lx - 90, MAT_Y, 180, H - MAT_Y);
      }

      // Loose washi sheets with printed dots and crease folds
      for (let i = 0; i < washiSheets.length; i += 1) {
        const s = washiSheets[i];
        const lift = i === 4 ? Math.max(0, Math.sin(time * 1.7)) * 0.8 : 0;
        tracePts(ctx, s.pts, 0, -lift);
        ctx.fillStyle = s.fill;
        ctx.fill();
        ctx.strokeStyle = "rgba(43, 27, 46, 0.5)";
        ctx.lineWidth = 0.6;
        ctx.stroke();
        const p = s.pts;
        ctx.fillStyle = s.dot;
        for (let d = 0; d < 4; d += 1) {
          const u = 0.25 + (d % 2) * 0.5;
          const v = 0.3 + Math.floor(d / 2) * 0.4;
          const x = p[0][0] + (p[1][0] - p[0][0]) * u + (p[3][0] - p[0][0]) * v;
          const y = p[0][1] + (p[1][1] - p[0][1]) * u + (p[3][1] - p[0][1]) * v - lift;
          ctx.fillRect(x - 0.8, y - 0.8, 1.6, 1.6);
        }
      }

      // Bone folder tool and a stack of fresh squares
      ctx.save();
      ctx.translate(196, 236);
      ctx.rotate(-0.12);
      ctx.fillStyle = "#efe0c4";
      ctx.beginPath();
      ctx.ellipse(0, 0, 14, 2.2, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "rgba(140, 110, 70, 0.4)";
      ctx.fillRect(-12, 0.6, 24, 0.8);
      ctx.restore();
      for (let k = 0; k < 4; k += 1) {
        ctx.fillStyle = k % 2 ? "#e8845c" : "#6ec7b4";
        ctx.fillRect(282 + k * 0.6, 232 - k * 1.4, 18, 7);
      }
      ctx.restore();
    },
    renderLayer6({ ctx, modeState, time }) {
      const fA = clampNum(modeState.fold_a, 0, 12, 7);
      const fB = clampNum(modeState.fold_b, 0, 12, 5);
      ctx.save();
      // Cast silhouettes of each folded figure onto its cutting mat
      for (const [cx, folds, t] of [[132, fA, time], [348, fB, time + 0.8]]) {
        const hover = folds >= 10 ? Math.sin(t * 4 + cx) * 6 - 8 : 0;
        const y = 140 + hover;
        const off = 9 - hover * 0.4;
        ctx.fillStyle = "rgba(14, 12, 24, 0.24)";
        ctx.beginPath();
        if (folds <= 3) {
          ctx.moveTo(cx + off, y - 30 + off);
          ctx.lineTo(cx + 30 + off, y + off);
          ctx.lineTo(cx + off, y + 30 + off);
          ctx.lineTo(cx - 30 + off, y + off);
        } else if (folds <= 7) {
          ctx.moveTo(cx + off, y - 34 + off);
          ctx.lineTo(cx + 22 + off, y + 4 + off);
          ctx.lineTo(cx + off, y + 28 + off);
          ctx.lineTo(cx - 22 + off, y + 4 + off);
        } else {
          const flap = Math.sin(t * 7) * 8;
          ctx.moveTo(cx + off, y - 28 + off);
          ctx.lineTo(cx + 10 + off, y + off);
          ctx.lineTo(cx + 36 + off, y - 18 + flap + off);
          ctx.lineTo(cx + 16 + off, y + 10 + off);
          ctx.lineTo(cx + off, y + 28 + off);
          ctx.lineTo(cx - 16 + off, y + 10 + off);
          ctx.lineTo(cx - 36 + off, y - 18 + flap + off);
          ctx.lineTo(cx - 10 + off, y + off);
        }
        ctx.closePath();
        ctx.fill();
        // Mountain/valley crease line shadow across the mat
        ctx.strokeStyle = "rgba(14, 12, 24, 0.22)";
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(cx + off, y - 30 + off);
        ctx.lineTo(cx + off, y + 28 + off);
        ctx.stroke();
        // Grounded contact shadow on the tatami, shrinking as the figure soars
        const soar = folds / 12 + (hover < 0 ? -hover / 30 : 0);
        ctx.fillStyle = `rgba(40, 28, 20, ${(0.38 - soar * 0.16).toFixed(3)})`;
        ctx.beginPath();
        ctx.ellipse(cx, MAT_Y + 6, 34 - soar * 10, 4 - soar, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      // Crease shading on the loose sheets and their lifted-edge shadows
      for (let i = 0; i < washiSheets.length; i += 1) {
        const p = washiSheets[i].pts;
        const mx0 = (p[0][0] + p[1][0]) * 0.5;
        const my0 = (p[0][1] + p[1][1]) * 0.5;
        const mx1 = (p[3][0] + p[2][0]) * 0.5;
        const my1 = (p[3][1] + p[2][1]) * 0.5;
        ctx.strokeStyle = "rgba(43, 27, 46, 0.3)";
        ctx.lineWidth = 0.7;
        ctx.beginPath();
        ctx.moveTo(mx0, my0);
        ctx.lineTo(mx1, my1);
        ctx.stroke();
        ctx.strokeStyle = "rgba(253, 246, 226, 0.35)";
        ctx.beginPath();
        ctx.moveTo(mx0 + 0.8, my0);
        ctx.lineTo(mx1 + 0.8, my1);
        ctx.stroke();
        ctx.strokeStyle = "rgba(40, 28, 20, 0.3)";
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(p[3][0] + 0.6, p[3][1] + 1);
        ctx.lineTo(p[2][0] + 0.6, p[2][1] + 1);
        ctx.stroke();
      }
      ctx.restore();
    },
    renderLayer7({ ctx, glowCtx, modeState, time }) {
      const fA = clampNum(modeState.fold_a, 0, 12, 7);
      const fB = clampNum(modeState.fold_b, 0, 12, 5);
      drawOrigamiStage(ctx, 132, 140, fA, "#c94a38", time);
      drawOrigamiStage(ctx, 348, 140, fB, "#2d7a78", time + 0.8);

      drawDiegeticBar(ctx, glowCtx, { x: 38, y: 242, w: 188, h: 13, ratio: fA / 12, colorA: "#c94a38", colorB: "#f29f67", label: "VERMILION", valueText: `FOLD ${fA}/12`, segments: 12 });
      drawDiegeticBar(ctx, glowCtx, { x: 254, y: 242, w: 188, h: 13, ratio: fB / 12, colorA: "#2d7a78", colorB: "#7fd1be", label: "JADE", valueText: `FOLD ${fB}/12`, segments: 12 });
    },
    renderLayer8({ ctx, W, H, time }) {
      drawForegroundFrame(ctx, W, H, time, "pillars");
    },
    renderLayer9({ setAmbient, addLight }) {
      setAmbient("#1c1121", 0.24);
      addLight(132, 136, 95, "#faeed7", 0.78, 0.03);
      addLight(348, 136, 95, "#faeed7", 0.78, 0.03);
    }
  };
}
