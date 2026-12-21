// Mode 19: Neon Domino Chain — Angled Synthwave Kinetic Track & Suspended Brass Gong
// Primary Engine: ENGINE_B_PIXI_GPU2D (PixiJS v8 + WebGL 2 2,600-Particle Instanced GPU Batcher)
// Fallback / Preview: ENGINE_E_CANVAS_ART (NEON_HYPER_ARCADE)
// Readability Surface: dark-frosted
// Strictly ZERO SVGs, ZERO Unicode emojis, and ZERO pure #000000/#FFFFFF shading.

import { triggerMaterialFoley } from "../../audio/foley-synth.js?v=3";
import {
  drawDiegeticBar,
  drawForegroundFrame,
  drawHolographicGrid,
  drawNativePipelineDome,
  drawSmoothVolumetricCone,
  drawTexturedBevelPanel,
  hexAlpha,
  traceRoundRect
} from "../../live-stage.js?v=7";

function clampNum(val, lo, hi, fallback) {
  const n = Number(val);
  return Number.isFinite(n) ? Math.max(lo, Math.min(hi, n)) : fallback;
}

function rnd(seed) {
  const x = Math.sin(seed * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
}

const MAGENTA = "#ff4d8d";
const CYAN = "#14c2e8";
const GOLD = "#fad02c";
const GONG_X = 240;
const GONG_Y = 86;
const N_DOM = 12;
// Pip layouts (top half / bottom half) per domino index, in a 10x24 face
const PIP_SETS = [
  [[0, 0]],
  [[-2, -2], [2, 2]],
  [[-2, -2], [0, 0], [2, 2]],
  [[-2, -2], [2, -2], [-2, 2], [2, 2]],
  [[-2, -2], [2, -2], [0, 0], [-2, 2], [2, 2]],
  [[-2, -2.5], [2, -2.5], [-2, 0], [2, 0], [-2, 2.5], [2, 2.5]]
];

export function createMode() {
  // ---- Pre-computed domino track geometry ----
  function chainPoint(isLeft, u) {
    return {
      x: isLeft ? 34 + u * 182 : 446 - u * 182,
      y: 212 - Math.sin(u * Math.PI * 0.65) * 86
    };
  }
  const SIDES = { A: [], B: [] };
  for (const side of ["A", "B"]) {
    const isLeft = side === "A";
    for (let i = 0; i < N_DOM; i += 1) {
      const p = chainPoint(isLeft, i / 11);
      const q = chainPoint(isLeft, Math.min(1, (i + 1) / 11 + (i === 11 ? 0.05 : 0)));
      const tx = q.x - p.x || (isLeft ? 1 : -1);
      const ty = q.y - p.y;
      const tl = Math.hypot(tx, ty) || 1;
      SIDES[side].push({
        x: p.x,
        y: p.y,
        tx: tx / tl,
        ty: ty / tl,
        glow: 0,
        tilt: 0,
        pipTop: (i * 2 + (isLeft ? 0 : 3)) % 6,
        pipBot: (i * 5 + (isLeft ? 1 : 4)) % 6
      });
    }
  }
  const TRACK = { A: [], B: [] };
  for (const side of ["A", "B"]) {
    for (let k = 0; k <= 30; k += 1) {
      const u = -0.06 + (k / 30) * 1.1;
      TRACK[side].push(chainPoint(side === "A", u));
    }
  }
  const MOUNTAINS = [];
  for (let i = 0; i <= 24; i += 1) {
    const x = (i / 24) * 480;
    const centre = Math.abs(x - 240) / 240;
    MOUNTAINS.push({ x, y: 154 - (14 + rnd(i) * 26) * (0.35 + centre * 0.8) });
  }
  const BUILDINGS = [];
  for (let i = 0; i < 12; i += 1) {
    const bh = 24 + ((i * 17) % 44);
    const wins = [];
    for (let k = 0; k < 5; k += 1) wins.push({ dx: 3 + rnd(i * 7 + k) * 21, dy: 4 + rnd(i * 11 + k) * (bh - 8), ph: rnd(i + k) * 6.28 });
    BUILDINGS.push({ x: i * (480 / 11.5), bh, wins });
  }
  const LANTERNS = [
    { x: 120, y: 40, ph: 0, col: MAGENTA },
    { x: 172, y: 26, ph: 1.7, col: GOLD },
    { x: 308, y: 26, ph: 3.1, col: GOLD },
    { x: 360, y: 40, ph: 4.4, col: CYAN }
  ];

  // ---- Simulation state ----
  const S = {
    prev: { A: -1, B: -1 },
    head: { A: 0, B: 0 },
    target: { A: 0, B: 0 },
    topple: { A: -1, B: -1 },
    gapFlash: { A: 0, B: 0 },
    repair: { A: 0, B: 0 },
    gongAmp: 0,
    gongFlash: 0,
    pendingGong: false
  };
  // Fixed-size ring buffer of dominoes the cascade has just passed (for GPU streaks)
  const LIT_CAP = 24;
  const litQueue = new Array(LIT_CAP);
  let litHead = 0;
  let litCount = 0;
  function pushLit(side, idx) {
    litQueue[(litHead + litCount) % LIT_CAP] = side === "A" ? idx : idx + 100;
    if (litCount < LIT_CAP) litCount += 1;
    else litHead = (litHead + 1) % LIT_CAP;
  }

  const pixi = {};

  function gongSwing(time) {
    return Math.sin(time * 2.4) * (1.5 + S.gongAmp * 9);
  }

  return {
    id: "neon_domino",
    name: "Neon Domino Chain",
    engine: "ENGINE_B_PIXI_GPU2D",
    fallbackEngine: "ENGINE_E_CANVAS_ART",
    pipeline: "NEON_HYPER_ARCADE",
    readabilitySurface: "dark-frosted",
    primary: "#ff4d8d",
    accent: "#14c2e8",

    onEventGpu2D(ev, gpuOverlay) {
      if (ev.type === "domino_gong_hit") {
        gpuOverlay.burstNormalized(0.5, 0.34, 150, {
          colors: ["#fad02c", "#ff4d8d", "#14c2e8", "#fdf6e2"],
          speed: 0.62,
          size: 16
        });
      } else {
        const nx = ev.team === "A" ? 0.28 : 0.72;
        gpuOverlay.burstNormalized(nx, 0.62, 54, {
          colors: [ev.team === "A" ? "#ff4d8d" : "#14c2e8", "#fad02c"],
          speed: 0.38,
          size: 12
        });
      }
    },

    onEvent(ev, stage) {
      const side = ev.team === "B" ? "B" : "A";
      if (ev.type === "domino_raise" || ev.type === "domino_branch_slotted") {
        triggerMaterialFoley("domino_clack");
        stage?.audio?.play?.(ev.type === "domino_branch_slotted" ? "domino_click" : "domino_clack", { step: ev.count, pan: ev.team === "A" ? -0.45 : 0.45 });
        stage?.vfx?.spawnShockwave?.(ev.team === "A" ? 130 : 350, 168, { color: ev.team === "A" ? "#ff4d8d" : "#14c2e8", endSize: 34 });
      } else if (ev.type === "domino_bumper_hit") {
        stage?.audio?.play?.("neon_zap");
        stage?.vfx?.burstSparks?.(240, 150, 16, { color: "#f02e7e" });
      } else if (ev.type === "domino_gong_hit") {
        triggerMaterialFoley("gong_strike");
        stage?.audio?.play?.("domino_gong");
        stage?.vfx?.heavyImpact?.(240, 96, "#fad02c", 1.25, 200);
        stage?.vfx?.spawnCallout?.(240, 68, "GONG!", { color: "#fad02c" });
        S.gongAmp = 1;
        S.gongFlash = 1;
        S.pendingGong = true;
        S.topple[side] = 0;
      } else if (ev.type === "domino_gap") {
        S.gapFlash[side] = 1;
      } else if (ev.type === "domino_repair" || ev.type === "domino_slab_steadied") {
        stage?.audio?.play?.("combo_chime");
        S.repair[side] = 1;
      }
    },

    step({ dt, vfx, W, H, modeState, isPreview }) {
      if (Math.random() < dt * 7) vfx.spawnWeather(W, H, "motes", 1, { color: "#ff8ec4" });
      const counts = { A: clampNum(modeState.domino_a, 0, 12, 7), B: clampNum(modeState.domino_b, 0, 12, 6) };
      for (const side of ["A", "B"]) {
        const c = counts[side];
        const doms = SIDES[side];
        if (c < S.prev[side]) {
          // New round: reset chain
          S.head[side] = 0;
          S.topple[side] = -1;
          for (const d of doms) {
            d.glow = 0;
            d.tilt = 0;
          }
        }
        S.prev[side] = c;
        S.target[side] = c;
        // Cascade head sweeps up to the current count, lighting each domino it passes
        const before = Math.floor(S.head[side]);
        if (S.head[side] < c) S.head[side] = Math.min(c, S.head[side] + dt * (isPreview ? 10 : 16));
        else if (S.head[side] > c) S.head[side] = c;
        const after = Math.floor(S.head[side]);
        for (let i = before; i < after && i < N_DOM; i += 1) {
          doms[i].glow = 1;
          pushLit(side, i);
        }
        if (c >= 12 && S.topple[side] < 0) S.topple[side] = 0;
        if (S.topple[side] >= 0) S.topple[side] = Math.min(N_DOM, S.topple[side] + dt * 14);
        const fallTilt = side === "A" ? 0.55 : -0.55;
        for (let i = 0; i < N_DOM; i += 1) {
          const d = doms[i];
          const lit = i < c;
          d.glow = Math.max(lit ? 0.32 : 0, d.glow - dt * 1.6);
          const tgt = S.topple[side] > i ? fallTilt : 0;
          d.tilt += (tgt - d.tilt) * Math.min(1, dt * 14);
        }
        S.gapFlash[side] = Math.max(0, S.gapFlash[side] - dt * 1.4);
        S.repair[side] = Math.max(0, S.repair[side] - dt * 1.6);
      }
      S.gongAmp = Math.max(0, S.gongAmp - dt * 0.35);
      S.gongFlash = Math.max(0, S.gongFlash - dt * 2);
    },

    // L0: Synthwave dome with a striped setting sun
    renderLayer0({ ctx, glowCtx, W, H, tension, time, isPreview }) {
      drawNativePipelineDome(ctx, W, H, "NEON_HYPER_ARCADE", ["#0b0920", "#1e1348", "#4d1e6b"], tension, time);
      ctx.save();
      ctx.fillStyle = "#e6dcff";
      for (let i = 0; i < 30; i += 1) {
        ctx.globalAlpha = 0.25 + 0.5 * Math.abs(Math.sin(time * 1.1 + i * 1.9));
        ctx.fillRect((i * 61.3) % W, (i * 23.7) % 70, 1, 1);
      }
      ctx.globalAlpha = 1;
      // Striped sun sinking behind the skyline
      const sr = 50;
      const sy = 150;
      for (let y = -sr; y < 4; y += 3) {
        const lowerK = Math.max(0, (y + sr * 0.15) / sr);
        const sliceH = 3 - Math.min(2.2, lowerK * 3.2);
        if (sliceH <= 0.3) continue;
        const half = Math.sqrt(Math.max(0, sr * sr - y * y));
        const k = (y + sr) / sr;
        ctx.fillStyle = k < 0.5 ? "#fad02c" : k < 0.8 ? "#ff8a5c" : "#ff4d8d";
        ctx.fillRect(240 - half, sy + y, half * 2, sliceH);
      }
      ctx.restore();
      if (glowCtx && !isPreview) {
        glowCtx.fillStyle = "rgba(255, 120, 120, 0.16)";
        glowCtx.beginPath();
        glowCtx.arc(240, sy - 18, sr + 16, 0, Math.PI * 2);
        glowCtx.fill();
      }
    },

    // L1: Wireframe mountains + neon city silhouettes on the horizon
    renderLayer1({ ctx, W, time }) {
      ctx.save();
      ctx.fillStyle = "#170f38";
      ctx.beginPath();
      ctx.moveTo(0, 156);
      for (const m of MOUNTAINS) ctx.lineTo(m.x, m.y);
      ctx.lineTo(W, 156);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = "rgba(255, 77, 141, 0.45)";
      ctx.lineWidth = 0.8;
      ctx.beginPath();
      MOUNTAINS.forEach((m, i) => (i ? ctx.lineTo(m.x, m.y) : ctx.moveTo(m.x, m.y)));
      ctx.stroke();
      ctx.strokeStyle = "rgba(255, 77, 141, 0.14)";
      ctx.beginPath();
      for (let i = 1; i < MOUNTAINS.length; i += 2) {
        ctx.moveTo(MOUNTAINS[i].x, MOUNTAINS[i].y);
        ctx.lineTo(MOUNTAINS[i].x + (i % 4 ? 8 : -8), 156);
      }
      ctx.stroke();
      for (const b of BUILDINGS) {
        const top = 156 - b.bh;
        ctx.fillStyle = "#18123d";
        ctx.fillRect(b.x, top, 28, b.bh);
        ctx.fillStyle = "rgba(20, 194, 232, 0.25)";
        ctx.fillRect(b.x, top, 28, 1);
        for (const wn of b.wins) {
          if (Math.sin(time * 0.8 + wn.ph) < -0.2) continue;
          ctx.fillStyle = wn.ph > 3 ? "rgba(255, 142, 196, 0.6)" : "rgba(155, 248, 255, 0.55)";
          ctx.fillRect(b.x + wn.dx, top + wn.dy, 2, 1.2);
        }
      }
      ctx.restore();
    },

    // L2: Brass gong torii frame with ropes and hanging lanterns
    renderLayer2({ ctx, time }) {
      drawTexturedBevelPanel(ctx, 192, 38, 96, 6, { baseColor: "#3a2420", litColor: "#9c6218", radius: 2 });
      drawTexturedBevelPanel(ctx, 198, 44, 84, 10, { baseColor: "#5c3b24", litColor: "#fad02c", textureId: "brushed_metal", textureAlpha: 0.3, radius: 3 });
      drawTexturedBevelPanel(ctx, 204, 54, 8, 66, { baseColor: "#422b20", textureId: "oak_wood", textureAlpha: 0.3, radius: 2 });
      drawTexturedBevelPanel(ctx, 268, 54, 8, 66, { baseColor: "#422b20", textureId: "oak_wood", textureAlpha: 0.3, radius: 2 });
      // Feet
      ctx.fillStyle = "#2c1c18";
      ctx.fillRect(198, 118, 20, 4);
      ctx.fillRect(262, 118, 20, 4);
      // Upturned beam caps
      ctx.fillStyle = "#9c6218";
      ctx.beginPath();
      ctx.moveTo(186, 36);
      ctx.lineTo(194, 38);
      ctx.lineTo(194, 44);
      ctx.closePath();
      ctx.moveTo(294, 36);
      ctx.lineTo(286, 38);
      ctx.lineTo(286, 44);
      ctx.closePath();
      ctx.fill();
      // Suspension ropes
      const swing = gongSwing(time);
      ctx.strokeStyle = "#c98a2c";
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(226, 54);
      ctx.lineTo(232 + swing, 66);
      ctx.moveTo(254, 54);
      ctx.lineTo(248 + swing, 66);
      ctx.stroke();
      // Small hanging lanterns at the beam ends
      for (const lx of [200, 280]) {
        const sw = Math.sin(time * 1.8 + lx) * 1.2;
        ctx.strokeStyle = "#5c3b24";
        ctx.beginPath();
        ctx.moveTo(lx, 54);
        ctx.lineTo(lx + sw, 62);
        ctx.stroke();
        ctx.fillStyle = "#c93a62";
        ctx.beginPath();
        ctx.ellipse(lx + sw, 66, 3.2, 4.2, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#fdd08a";
        ctx.fillRect(lx + sw - 1, 64, 2, 4);
      }
    },

    // L3: Golden gong cone + sweeping laser fans
    renderLayer3({ ctx, glowCtx, H, time, isPreview }) {
      drawSmoothVolumetricCone(ctx, glowCtx, 240, 20, 240, H, 28, 120, "#fad02c", 0.14 + S.gongFlash * 0.12);
      if (isPreview) return;
      for (let k = 0; k < 3; k += 1) {
        const a = Math.sin(time * 0.8 + k * 0.9) * 0.35;
        const lx = 20 + Math.sin(a + 0.9) * 200;
        const rx = 460 - Math.sin(a + 0.9) * 200;
        drawSmoothVolumetricCone(ctx, glowCtx, 16, 236, lx, 30 + k * 18, 2, 10, MAGENTA, 0.06);
        drawSmoothVolumetricCone(ctx, glowCtx, 464, 236, rx, 30 + k * 18, 2, 10, CYAN, 0.06);
      }
    },

    // L4: Swinging brass gong, holo equalizers, bobbing neon lanterns
    renderLayer4({ ctx, glowCtx, time, isPreview }) {
      // Holographic equalizer columns on the horizon
      for (let k = 0; k < 10; k += 1) {
        const hl = 6 + Math.abs(Math.sin(time * 4.2 + k * 0.8)) * 18 * (0.6 + S.gongAmp * 0.6);
        const hr = 6 + Math.abs(Math.sin(time * 3.7 + k * 1.1)) * 18 * (0.6 + S.gongAmp * 0.6);
        ctx.fillStyle = hexAlpha(MAGENTA, 0.32);
        ctx.fillRect(96 + k * 8, 154 - hl, 5, hl);
        ctx.fillStyle = hexAlpha(CYAN, 0.32);
        ctx.fillRect(306 + k * 8, 154 - hr, 5, hr);
      }
      // Lanterns
      for (const l of LANTERNS) {
        const y = l.y + Math.sin(time * 1.6 + l.ph) * 3;
        ctx.strokeStyle = "rgba(201, 138, 44, 0.5)";
        ctx.lineWidth = 0.6;
        ctx.beginPath();
        ctx.moveTo(l.x, 9);
        ctx.lineTo(l.x, y - 6);
        ctx.stroke();
        ctx.fillStyle = "#1e1348";
        traceRoundRect(ctx, l.x - 4, y - 6, 8, 12, 3);
        ctx.fill();
        ctx.strokeStyle = l.col;
        ctx.lineWidth = 1;
        ctx.stroke();
        if (glowCtx) {
          glowCtx.fillStyle = hexAlpha(l.col, 0.3);
          glowCtx.beginPath();
          glowCtx.arc(l.x, y, 8, 0, Math.PI * 2);
          glowCtx.fill();
        }
      }
      // Gong disc
      const swing = gongSwing(time);
      const gx = GONG_X + swing;
      const g = ctx.createRadialGradient(gx - 4, GONG_Y - 4, 3, gx, GONG_Y, 24);
      g.addColorStop(0, "#fdf6e2");
      g.addColorStop(0.55, "#fad02c");
      g.addColorStop(1, "#9c6218");
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(gx, GONG_Y, 23, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "#6a3f12";
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.strokeStyle = "rgba(106, 63, 18, 0.55)";
      ctx.lineWidth = 0.8;
      for (const r of [16, 10]) {
        ctx.beginPath();
        ctx.arc(gx, GONG_Y, r, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.fillStyle = "#c98a2c";
      ctx.beginPath();
      ctx.arc(gx, GONG_Y, 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "rgba(253, 246, 226, 0.6)";
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.arc(gx, GONG_Y, 20, Math.PI * 1.1, Math.PI * 1.5);
      ctx.stroke();
      // Resonance rings after a strike
      if (S.gongAmp > 0.05 && !isPreview) {
        for (let k = 0; k < 3; k += 1) {
          const ph = (time * 1.6 + k / 3) % 1;
          ctx.strokeStyle = hexAlpha(GOLD, (1 - ph) * S.gongAmp * 0.5);
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.arc(gx, GONG_Y, 24 + ph * 30, 0, Math.PI * 2);
          ctx.stroke();
        }
      }
      if (glowCtx) {
        glowCtx.fillStyle = `rgba(250, 208, 44, ${0.38 + S.gongFlash * 0.4})`;
        glowCtx.beginPath();
        glowCtx.arc(gx, GONG_Y, 30 + S.gongFlash * 10, 0, Math.PI * 2);
        glowCtx.fill();
      }
    },

    // L5: Neon grid floor with curved kinetic rails and sleepers
    renderLayer5({ ctx, glowCtx, W, H, time }) {
      drawHolographicGrid(ctx, glowCtx, W, H, 154, time, "#f02e7e", 20);
      for (const side of ["A", "B"]) {
        const pts = TRACK[side];
        const col = side === "A" ? MAGENTA : CYAN;
        ctx.strokeStyle = "#2a2160";
        ctx.lineWidth = 1.4;
        for (let k = 0; k < pts.length - 1; k += 1) {
          const p = pts[k];
          const q = pts[k + 1];
          const dx = q.x - p.x;
          const dy = q.y - p.y;
          const l = Math.hypot(dx, dy) || 1;
          const nx = -dy / l;
          const ny = dx / l;
          ctx.beginPath();
          ctx.moveTo(p.x + nx * 5, p.y + 9 + ny * 5);
          ctx.lineTo(p.x - nx * 5, p.y + 9 - ny * 5);
          ctx.stroke();
        }
        ctx.strokeStyle = hexAlpha(col, 0.7);
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        pts.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y + 9) : ctx.moveTo(p.x, p.y + 9)));
        ctx.stroke();
        if (glowCtx) {
          glowCtx.strokeStyle = hexAlpha(col, 0.3);
          glowCtx.lineWidth = 3;
          glowCtx.beginPath();
          pts.forEach((p, i) => (i ? glowCtx.lineTo(p.x, p.y + 9) : glowCtx.moveTo(p.x, p.y + 9)));
          glowCtx.stroke();
        }
      }
    },

    // L6: Glossy floor reflection of the chains + domino contact shadows
    renderLayer6({ ctx, drawScanlineReflection, isPreview }) {
      drawScanlineReflection(206, 24, 0.25, 1.1, (rCtx) => {
        rCtx.fillStyle = "#ff4d8d";
        rCtx.fillRect(60, 178, 120, 18);
        rCtx.fillStyle = "#14c2e8";
        rCtx.fillRect(300, 178, 120, 18);
        if (!isPreview) {
          for (const side of ["A", "B"]) {
            rCtx.fillStyle = side === "A" ? "#ff8ec4" : "#9bf8ff";
            for (const d of SIDES[side]) {
              if (d.glow > 0.4 && d.y > 182) rCtx.fillRect(d.x - 4, d.y - 14, 8, 20);
            }
          }
        }
      });
      ctx.fillStyle = "rgba(10, 8, 24, 0.4)";
      for (const side of ["A", "B"]) {
        for (const d of SIDES[side]) {
          ctx.beginPath();
          ctx.ellipse(d.x + d.tilt * 8, d.y + 9.5, 6 + Math.abs(d.tilt) * 8, 2, 0, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    },

    // L7: Pipped neon dominoes, gap warnings, cascade glints, progress bars
    renderLayer7({ ctx, glowCtx, modeState, time, isPreview }) {
      const domA = clampNum(modeState.domino_a, 0, 12, 7);
      const domB = clampNum(modeState.domino_b, 0, 12, 6);
      const gapA = Number(modeState.gap_a) || 0;
      const gapB = Number(modeState.gap_b) || 0;

      const drawChain = (side, count, gaps, color) => {
        const doms = SIDES[side];
        for (let i = 0; i < N_DOM; i += 1) {
          const d = doms[i];
          const active = i < count;
          const isGap = gaps > 0 && i === count;
          const tilt = d.tilt + (Math.abs(d.tilt) < 0.05 ? Math.sin(time * 4 + i * 0.4) * 0.04 : 0);

          ctx.save();
          ctx.translate(d.x, d.y + 9);
          ctx.rotate(tilt);
          ctx.translate(0, -9);
          if (isGap) {
            const fl = S.gapFlash[side];
            ctx.strokeStyle = fl > 0.05 && Math.sin(time * 20) > 0 ? "#ffd0dc" : "#ff5c7c";
            ctx.lineWidth = 1;
            ctx.setLineDash([2, 2]);
            ctx.strokeRect(-5, -13, 10, 22);
            ctx.setLineDash([]);
          } else {
            traceRoundRect(ctx, -5, -15, 10, 24, 2);
            ctx.fillStyle = active ? "#1b1642" : "rgba(25, 22, 56, 0.35)";
            ctx.fill();
            ctx.strokeStyle = active ? color : "#383466";
            ctx.lineWidth = active ? 1.7 : 0.9;
            ctx.stroke();
            if (active) {
              // Side-face thickness
              ctx.fillStyle = hexAlpha(color, 0.35);
              ctx.fillRect(5, -14, 1.5, 22);
              // Divider + pips
              ctx.fillStyle = hexAlpha(color, 0.65);
              ctx.fillRect(-4, -3.5, 8, 0.8);
              if (!isPreview) {
                ctx.fillStyle = d.glow > 0.5 ? "#fdf6e2" : hexAlpha(color, 0.9);
                for (const [px, py] of PIP_SETS[d.pipTop]) ctx.fillRect(px - 0.6, -9 + py - 0.6, 1.3, 1.3);
                for (const [px, py] of PIP_SETS[d.pipBot]) ctx.fillRect(px - 0.6, 3 + py - 0.6, 1.3, 1.3);
              }
            }
          }
          ctx.restore();
          if (active && glowCtx && !isGap) {
            glowCtx.fillStyle = hexAlpha(color, 0.3 + d.glow * 0.4);
            glowCtx.fillRect(d.x - 6, d.y - 15, 12, 24);
          }
        }
        // Repair sparkle ring
        if (S.repair[side] > 0.05) {
          const d = doms[Math.min(N_DOM - 1, count)];
          ctx.strokeStyle = hexAlpha("#9bf8ff", S.repair[side]);
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.arc(d.x, d.y - 3, 8 + (1 - S.repair[side]) * 10, 0, Math.PI * 2);
          ctx.stroke();
        }
      };

      drawChain("A", domA, gapA, MAGENTA);
      drawChain("B", domB, gapB, CYAN);

      drawDiegeticBar(ctx, glowCtx, { x: 24, y: 242, w: 176, h: 13, ratio: domA / 12, colorA: "#f02e7e", colorB: "#ff8ec4", label: "MAGENTA", valueText: `${domA}/12`, segments: 12 });
      drawDiegeticBar(ctx, glowCtx, { x: 280, y: 242, w: 176, h: 13, ratio: domB / 12, colorA: "#14c2e8", colorB: "#9bf8ff", label: "CYAN", valueText: `${domB}/12`, segments: 12 });
    },

    // L8: Girders, sagging cables and speaker-stack silhouettes
    renderLayer8({ ctx, W, H, time }) {
      drawForegroundFrame(ctx, W, H, time, "girders");
      ctx.save();
      ctx.fillStyle = "#0d0b1c";
      for (const x of [14, W - 50]) {
        ctx.fillRect(x, H - 46, 36, 46);
        ctx.fillStyle = "#1a1436";
        const thump = 1 + Math.max(0, Math.sin(time * 8)) * 0.12 * (0.5 + S.gongAmp);
        ctx.beginPath();
        ctx.arc(x + 18, H - 32, 9 * thump, 0, Math.PI * 2);
        ctx.arc(x + 18, H - 12, 6 * thump, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#0d0b1c";
      }
      ctx.strokeStyle = "#0d0b1c";
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(14, 9);
      ctx.quadraticCurveTo(70, 34 + Math.sin(time * 1.2) * 2, 140, 9);
      ctx.moveTo(W - 14, 9);
      ctx.quadraticCurveTo(W - 70, 30 + Math.sin(time * 1.4) * 2, W - 140, 9);
      ctx.stroke();
      ctx.restore();
    },

    // L9: Lighting registration
    renderLayer9({ setAmbient, addLight, isPreview }) {
      setAmbient("#0c0924", 0.26);
      addLight(240, 86, 84 + S.gongFlash * 40, "#fad02c", 0.8 + S.gongFlash * 0.2, 0.05);
      addLight(120, 174, 72, "#ff4d8d", 0.68, 0.05);
      addLight(360, 174, 72, "#14c2e8", 0.68, 0.05);
      if (!isPreview) {
        for (const side of ["A", "B"]) {
          const h = Math.min(N_DOM - 1, Math.floor(S.head[side]));
          const d = SIDES[side][h];
          if (d.glow > 0.6) addLight(d.x, d.y, 30, side === "A" ? "#ff8ec4" : "#9bf8ff", 0.6, 0);
        }
      }
    },

    // ===== ENGINE B GPU 2D LAYER (PixiJS v8) =====
    // Per-domino glow sprites ride the same coordinates as the canvas chain above.
    setupPixi(kit) {
      pixi.kit = kit;
      pixi.dom = { A: [], B: [] };
      for (const side of ["A", "B"]) {
        for (const d of SIDES[side]) {
          const s = kit.makeGlowSprite(side === "A" ? MAGENTA : CYAN, 0.32);
          s.x = d.x;
          s.y = d.y - 3;
          s.alpha = 0;
          pixi.dom[side].push(s);
        }
      }
      pixi.gong = kit.makeGlowSprite(GOLD, 1.1);
      pixi.gong.position.set(GONG_X, GONG_Y);
      pixi.gongCore = kit.makeGlowSprite("#fdf6e2", 0.4);
      pixi.gongCore.position.set(GONG_X, GONG_Y);
      pixi.lanterns = LANTERNS.map((l) => {
        const s = kit.makeGlowSprite(l.col, 0.3);
        s.position.set(l.x, l.y);
        return s;
      });
    },

    updatePixi(kit, { time, revealCalm = 0 }) {
      if (!pixi.dom) return;
      const calm = 1 - revealCalm;
      for (const side of ["A", "B"]) {
        const doms = SIDES[side];
        const sprites = pixi.dom[side];
        for (let i = 0; i < N_DOM; i += 1) {
          const d = doms[i];
          const s = sprites[i];
          s.x = d.x + d.tilt * 8;
          s.y = d.y - 3;
          s.alpha = d.glow * (0.55 + calm * 0.45);
          s.scale.set(0.22 + d.glow * 0.22);
        }
        // Gap warning flicker
        if (S.gapFlash[side] > 0.2 && Math.random() < 0.4) {
          const idx = Math.min(N_DOM - 1, S.target[side]);
          const d = doms[idx];
          kit.emit(d.x, d.y - 3, 2, { kind: "shard", colors: ["#ff5c7c", "#ffd0dc"], speed: 40, gravity: 120, life: 0.5, size: 0.2, spin: 10 });
        }
      }

      // Cascade velocity streaks for every domino the wave just tipped up
      let budget = 6;
      while (litCount > 0 && budget > 0) {
        const code = litQueue[litHead];
        litHead = (litHead + 1) % LIT_CAP;
        litCount -= 1;
        budget -= 1;
        const side = code >= 100 ? "B" : "A";
        const d = SIDES[side][code % 100];
        const col = side === "A" ? "#ff8ec4" : "#9bf8ff";
        kit.trail(d.x, d.y - 4, d.tx * 260, d.ty * 260, col, 0.34);
        kit.emit(d.x, d.y - 12, 4, { kind: "spark", colors: [col, "#fdf6e2"], speed: 50, angle: -Math.PI / 2, spread: 1.6, gravity: 140, life: 0.4, size: 0.22 * calm + 0.08 });
      }
      // Toppling chain streaks
      for (const side of ["A", "B"]) {
        const tp = S.topple[side];
        if (tp >= 0 && tp < N_DOM) {
          const d = SIDES[side][Math.floor(tp)];
          kit.trail(d.x, d.y - 6, d.tx * 300, d.ty * 300, GOLD, 0.3);
        }
      }

      // Gong glow + swing
      const gx = GONG_X + gongSwing(time);
      pixi.gong.x = gx;
      pixi.gongCore.x = gx;
      pixi.gong.alpha = (0.22 + S.gongFlash * 0.7) * (0.5 + calm * 0.5);
      pixi.gong.scale.set(0.95 + S.gongFlash * 0.6);
      pixi.gongCore.alpha = (0.15 + S.gongAmp * 0.4) * calm;
      pixi.lanterns.forEach((s, i) => {
        const l = LANTERNS[i];
        s.y = l.y + Math.sin(time * 1.6 + l.ph) * 3;
        s.alpha = 0.3 + 0.1 * Math.sin(time * 3 + l.ph);
      });

      if (S.pendingGong) {
        S.pendingGong = false;
        const k = 0.35 + calm * 0.65;
        kit.shockwave(gx, GONG_Y, { color: GOLD, radius: 120, life: 0.8, ripple: true });
        kit.shockwave(gx, GONG_Y, { color: "#ff8ec4", radius: 180, life: 1.1, alpha: 0.6 * k });
        kit.shockwave(gx, GONG_Y, { color: "#9bf8ff", radius: 240, life: 1.4, alpha: 0.45 * k });
        kit.emit(gx, GONG_Y, Math.round(60 * k), { kind: "streak", colors: [GOLD, "#fdf6e2", MAGENTA, CYAN], speed: 240, life: 0.6, size: 0.32, stretch: 0.012 });
        kit.emit(gx, GONG_Y, Math.round(50 * k), { kind: "square", colors: [GOLD, MAGENTA, CYAN, "#fdf6e2"], speed: 150, angle: -Math.PI / 2, spread: Math.PI * 1.2, gravity: 200, life: 1.3, size: 0.4, spin: 14 });
      }
    },

    onEventPixi(ev, kit) {
      const side = ev.team === "B" ? "B" : "A";
      const col = side === "A" ? MAGENTA : CYAN;
      if (ev.type === "domino_raise") {
        const idx = Math.max(0, Math.min(N_DOM - 1, (Number(ev.count) || S.target[side] || 1) - 1));
        const d = SIDES[side][idx];
        kit.shockwave(d.x, d.y, { color: col, radius: 34, life: 0.45 });
        kit.emit(d.x, d.y - 4, 14, { kind: "glow", colors: [col, GOLD], speed: 70, life: 0.6, size: 0.3 });
      } else if (ev.type === "domino_gong_hit") {
        kit.shockwave(GONG_X, GONG_Y, { color: "#fdf2c4", radius: 60, life: 0.4 });
        kit.emit(GONG_X, GONG_Y, 30, { kind: "spark", colors: [GOLD, "#fdf6e2"], speed: 180, life: 0.6, size: 0.3 });
      } else if (ev.type === "domino_gap") {
        const d = SIDES[side][Math.min(N_DOM - 1, S.target[side])];
        kit.emit(d.x, d.y - 3, 18, { kind: "shard", colors: ["#ff5c7c", "#5a1c3e"], speed: 90, gravity: 220, life: 0.8, size: 0.3, spin: 12 });
      } else if (ev.type === "domino_repair") {
        const d = SIDES[side][Math.min(N_DOM - 1, S.target[side])];
        for (let k = 0; k < 12; k += 1) {
          const a = (k / 12) * Math.PI * 2;
          kit.emit(d.x + Math.cos(a) * 14, d.y - 3 + Math.sin(a) * 14, 1, { kind: "spark", color: "#9bf8ff", speed: 30, angle: a + Math.PI, spread: 0.2, life: 0.45, size: 0.24 });
        }
      }
    },

    disposePixi() {
      pixi.kit = null;
      pixi.dom = null;
      pixi.gong = null;
      pixi.gongCore = null;
      pixi.lanterns = null;
    }
  };
}
