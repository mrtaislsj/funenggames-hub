// Mode 47: Hot Potato Circuit — GPU-Accelerated Tethered Digital Fuse & Neon Circuit Board
// Primary Engine: ENGINE_B_PIXI_GPU2D (PixiJS v8 + WebGL 2 2,600-Particle Instanced GPU Batcher)
// Fallback / Preview: ENGINE_E_CANVAS_ART (NEON_HYPER_ARCADE)
// Readability Surface: dark-frosted
// Strictly ZERO SVGs, ZERO Unicode emojis, and ZERO pure #000000/#FFFFFF shading.

import { triggerMaterialFoley } from "../../audio/foley-synth.js?v=3";
import {
  drawArticulatedAvatar,
  drawDiegeticBar,
  drawForegroundFrame,
  drawNativePipelineDome,
  drawSmoothVolumetricCone,
  drawTexturedBevelPanel,
  hexAlpha,
  lerpHex
} from "../../live-stage.js?v=7";

function clampNum(val, lo, hi, fallback) {
  const n = Number(val);
  return Number.isFinite(n) ? Math.max(lo, Math.min(hi, n)) : fallback;
}

const CX = 240;
const CY = 128;
const RX = 134;
const RY = 58;
const MAX_NODES = 6;
const LED_COLS = ["#14c2e8", "#5be0a6", "#fad02c", "#f02e7e"];

export function createMode() {
  // ---------- Pre-computed static geometry ----------
  // Server-rack circuit walls (L2): two banks of three racks hugging the cabinet sides.
  const RACKS = [];
  for (let side = 0; side < 2; side += 1) {
    for (let i = 0; i < 3; i += 1) {
      const x = side === 0 ? 34 + i * 25 : 376 + i * 25;
      const tall = (i + side) % 2 === 0;
      const y = tall ? 40 : 52;
      const h = tall ? 156 : 140;
      const rows = Math.floor((h - 10) / 11);
      const leds = [];
      for (let r = 0; r < rows; r += 1) {
        leds.push({
          rate: 2 + ((r * 7 + i * 3 + side * 5) % 9) * 0.9,
          phase: (r * 1.7 + i * 2.3 + side) % 6.28,
          col: LED_COLS[(r + i + side) % LED_COLS.length]
        });
      }
      RACKS.push({ x, y, w: 21, h, rows, leds });
    }
  }

  // Circuit traces snaking from the racks to the arena ring, each with a travelling data pulse.
  const TRACES = [
    [112, 70, 132, 70, 132, 96, 150, 96],
    [112, 120, 124, 120, 124, 112, 108, 112],
    [112, 170, 140, 170, 140, 156, 158, 156],
    [112, 188, 176, 188, 176, 178],
    [368, 70, 348, 70, 348, 96, 330, 96],
    [368, 120, 356, 120, 356, 112, 372, 112],
    [368, 170, 340, 170, 340, 156, 322, 156],
    [368, 188, 304, 188, 304, 178]
  ].map((pts, idx) => {
    const segs = [];
    let len = 0;
    for (let k = 0; k < pts.length - 2; k += 2) {
      const l = Math.hypot(pts[k + 2] - pts[k], pts[k + 3] - pts[k + 1]);
      segs.push(l);
      len += l;
    }
    return { pts, segs, len, speed: 0.45 + (idx % 3) * 0.18, phase: idx * 0.37 };
  });

  // Warning beacons (L4) and the relay bus strip.
  const BEACONS = [
    { x: 64, y: 34, phase: 0 },
    { x: 176, y: 30, phase: 1.6 },
    { x: 304, y: 30, phase: 3.1 },
    { x: 416, y: 34, phase: 4.7 }
  ];
  const RELAYS = [];
  for (let i = 0; i < 10; i += 1) {
    RELAYS.push({ x: 128 + i * 23.5, y: 44, rate: 0.9 + (i % 4) * 0.45, phase: i * 0.83 });
  }
  const CABLES = [
    { x0: 40, x1: 160, sag: 16, phase: 0.2 },
    { x0: 190, x1: 290, sag: 12, phase: 1.4 },
    { x0: 320, x1: 440, sag: 16, phase: 2.6 }
  ];
  const RING_DOTS = 28;

  // ---------- Shared simulation state (canvas + GPU read the same values) ----------
  const NODES = [];
  for (let i = 0; i < MAX_NODES; i += 1) NODES.push({ x: CX, y: CY, a: 0 });
  const S = {
    n: 4,
    holder: 0,
    from: 0,
    travel: 1,
    hx: CX,
    hy: CY,
    bx: CX,
    by: CY - 18,
    bvx: 0,
    bvy: 0,
    lift: 0,
    heat: 0.68,
    pulse: 1,
    passFlash: 0,
    overload: 0,
    calm: 0,
    tipX: CX,
    tipY: CY - 28
  };
  const tracePt = { x: 0, y: 0 };
  const pixi = {};

  function pointOnTrace(tr, t) {
    let d = t * tr.len;
    const p = tr.pts;
    for (let k = 0; k < tr.segs.length; k += 1) {
      const l = tr.segs[k];
      if (d <= l || k === tr.segs.length - 1) {
        const f = l > 0 ? Math.min(1, d / l) : 0;
        tracePt.x = p[k * 2] + (p[k * 2 + 2] - p[k * 2]) * f;
        tracePt.y = p[k * 2 + 1] + (p[k * 2 + 3] - p[k * 2 + 1]) * f;
        return tracePt;
      }
      d -= l;
    }
    tracePt.x = p[0];
    tracePt.y = p[1];
    return tracePt;
  }

  function beaconPower(b, time) {
    return Math.max(0, Math.cos(time * (3.2 + S.heat * 3) + b.phase));
  }

  function relayOn(r, time) {
    return Math.sin(time * r.rate * (1 + S.heat) + r.phase) > 0.15;
  }

  function drawBomb(ctx, glowCtx, x, y, time) {
    const r = 7 * S.pulse;
    const hot = lerpHex("#fad02c", "#f02e7e", S.heat);
    // Rim-lit spherical casing
    const g = ctx.createRadialGradient(x - r * 0.4, y - r * 0.45, 1, x, y, r);
    g.addColorStop(0, "#6a3a78");
    g.addColorStop(0.55, "#2a1036");
    g.addColorStop(1, "#140820");
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = hot;
    ctx.lineWidth = 1.3;
    ctx.stroke();
    // Steel strap + LED countdown segments (lit count follows fuse charge)
    ctx.fillStyle = "#3b4166";
    ctx.fillRect(x - r, y - 1.2, r * 2, 2.4);
    const lit = Math.ceil(S.heat * 6);
    for (let i = 0; i < 6; i += 1) {
      ctx.fillStyle = i < lit ? ((i + Math.floor(time * 10)) % 2 ? hot : "#fdf6e2") : "#1c1a34";
      ctx.fillRect(x - r + 1.4 + i * ((r * 2 - 2.8) / 6), y - 0.8, 1.4, 1.6);
    }
    // Specular highlight
    ctx.fillStyle = "rgba(253, 246, 226, 0.55)";
    ctx.beginPath();
    ctx.ellipse(x - r * 0.38, y - r * 0.5, r * 0.32, r * 0.18, -0.6, 0, Math.PI * 2);
    ctx.fill();
    // Cap + curling fuse wire
    ctx.fillStyle = "#565d88";
    ctx.fillRect(x - 2, y - r - 2.4, 4, 2.6);
    const sway = Math.sin(time * 7) * 2;
    ctx.strokeStyle = "#c9a66b";
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.moveTo(x, y - r - 2.4);
    ctx.quadraticCurveTo(x + 5 + sway, y - r - 6, x + 3 + sway, y - r - 10);
    ctx.stroke();
    S.tipX = x + 3 + sway;
    S.tipY = y - r - 10;
    const fl = 1.6 + Math.sin(time * 31) * 0.6;
    ctx.fillStyle = "#fdf6e2";
    ctx.beginPath();
    ctx.arc(S.tipX, S.tipY, fl, 0, Math.PI * 2);
    ctx.fill();
    if (glowCtx) {
      glowCtx.fillStyle = hexAlpha(hot, 0.85);
      glowCtx.beginPath();
      glowCtx.arc(x, y, 16 * S.pulse, 0, Math.PI * 2);
      glowCtx.fill();
      glowCtx.fillStyle = "rgba(250, 208, 44, 0.9)";
      glowCtx.beginPath();
      glowCtx.arc(S.tipX, S.tipY, 5 + fl, 0, Math.PI * 2);
      glowCtx.fill();
    }
  }

  return {
    id: "hot_potato",
    name: "Hot Potato Circuit",
    engine: "ENGINE_B_PIXI_GPU2D",
    fallbackEngine: "ENGINE_E_CANVAS_ART",
    pipeline: "NEON_HYPER_ARCADE",
    readabilitySurface: "dark-frosted",
    primary: "#f02e7e",
    accent: "#fad02c",

    onEventGpu2D(ev, gpuOverlay) {
      if (ev.type === "potato_overload") {
        gpuOverlay.burstNormalized(0.5, 0.48, 175, {
          colors: ["#f02e7e", "#fad02c", "#14c2e8", "#fdf6e2"],
          speed: 0.68,
          size: 16
        });
      } else {
        gpuOverlay.burstNormalized(0.5, 0.48, 72, {
          colors: ["#fad02c", "#14c2e8"],
          speed: 0.46,
          size: 12
        });
      }
    },

    onEvent(ev, stage) {
      if (ev.type === "potato_passed") {
        triggerMaterialFoley("plasma_arc");
        stage?.audio?.play?.("fuse_pass_zip");
        stage?.vfx?.spawnLightning?.(140, 130, 340, 130, { color: "#fad02c", thickness: 2 });
        S.passFlash = 1;
      } else if (ev.type === "fuse_deflect_armed" || ev.type === "fuse_self_cooled") {
        stage?.audio?.play?.("deflect_ping");
      } else if (ev.type === "fuse_wire_cooled" || ev.type === "fuse_holder_reassigned") {
        stage?.audio?.play?.("fuse_crackle");
      } else if (ev.type === "potato_overload") {
        triggerMaterialFoley("metal_slam");
        stage?.audio?.play?.("reactor_blast");
        stage?.vfx?.heavyImpact?.(240, 134, "#f02e7e", 1.2, 200);
        S.overload = 1;
      }
    },
    step({ dt, vfx, players, time, modeState, stage, isPreview }) {
      const n = players.length ? Math.min(MAX_NODES, players.length) : 4;
      S.n = n;
      S.calm = Math.max(0, Math.min(1, stage?.revealCalm || 0));
      S.heat = clampNum(modeState.fuse_charge, 10, 100, 68) / 100;
      for (let i = 0; i < n; i += 1) {
        const a = (i / n) * Math.PI * 2;
        NODES[i].a = a;
        NODES[i].x = CX + Math.cos(a) * RX;
        NODES[i].y = CY + Math.sin(a) * RY;
      }
      if (S.from >= n) S.from = 0;
      if (S.holder >= n) S.holder = 0;
      const holder = Math.floor(time * 1.4) % n;
      if (holder !== S.holder) {
        S.from = S.holder < n ? S.holder : 0;
        S.holder = holder;
        S.travel = 0;
      }
      S.travel = Math.min(1, S.travel + dt * 4.2);
      const to = NODES[S.holder];
      const fr = NODES[S.from];
      S.hx = to.x;
      S.hy = to.y;
      const t = S.travel;
      const e = t * t * (3 - 2 * t);
      const nx = fr.x + (to.x - fr.x) * e;
      const ny = fr.y - 18 + (to.y - fr.y) * e - Math.sin(Math.PI * t) * 26;
      const idt = dt > 0 ? 1 / dt : 0;
      S.bvx = (nx - S.bx) * idt;
      S.bvy = (ny - S.by) * idt;
      S.bx = nx;
      S.by = ny;
      S.lift = Math.sin(Math.PI * t);
      S.pulse = 1 + Math.sin(time * (10 + S.heat * 14)) * 0.16;
      S.passFlash = Math.max(0, S.passFlash - dt * 2.5);
      S.overload = Math.max(0, S.overload - dt * 1.4);
      const sparkRate = (isPreview ? 6 : 12) * (1 - S.calm * 0.7);
      if (Math.random() < dt * sparkRate) {
        vfx.burstSparks(S.tipX, S.tipY, 2, { color: "#fad02c", speed: 70, maxLife: 0.22 });
      }
    },
    renderLayer0({ ctx, W, H, tension, time }) {
      drawNativePipelineDome(ctx, W, H, "NEON_HYPER_ARCADE", ["#0a0920", "#1c1345", "#3d1a5e"], tension, time);
    },
    renderLayer1({ ctx, W }) {
      drawTexturedBevelPanel(ctx, 26, 26, W - 52, 184, { baseColor: "#121538", textureId: "neon_circuit", textureAlpha: 0.45, radius: 8 });
    },
    // L2: Server-rack circuit walls with blinking drive LEDs and data traces feeding the ring.
    renderLayer2({ ctx, glowCtx, time, isPreview }) {
      for (const rk of RACKS) {
        drawTexturedBevelPanel(ctx, rk.x, rk.y, rk.w, rk.h, {
          baseColor: "#181b40",
          litColor: "#2c3470",
          textureId: "brushed_metal",
          textureAlpha: 0.28,
          radius: 2
        });
        // Mounting rails
        ctx.fillStyle = "#0e1030";
        ctx.fillRect(rk.x + 1, rk.y + 3, 1.6, rk.h - 6);
        ctx.fillRect(rk.x + rk.w - 2.6, rk.y + 3, 1.6, rk.h - 6);
        for (let r = 0; r < rk.rows; r += 1) {
          const y0 = rk.y + 6 + r * 11;
          ctx.fillStyle = r % 4 === 3 ? "#241a46" : "#10122e";
          ctx.fillRect(rk.x + 3.5, y0, rk.w - 7, 8);
          // vent slats
          ctx.fillStyle = "#1f2452";
          ctx.fillRect(rk.x + 5, y0 + 2, 7, 0.8);
          ctx.fillRect(rk.x + 5, y0 + 4.5, 7, 0.8);
          const led = rk.leds[r];
          const on = Math.sin(time * led.rate + led.phase) > 0.1;
          ctx.fillStyle = on ? led.col : "#262a4a";
          ctx.fillRect(rk.x + rk.w - 7.5, y0 + 2, 2.2, 2.2);
          ctx.fillStyle = Math.sin(time * led.rate * 1.7 + led.phase * 2) > 0.5 ? "#5be0a6" : "#1d2a3a";
          ctx.fillRect(rk.x + rk.w - 7.5, y0 + 5, 2.2, 1.4);
          if (on && glowCtx && !isPreview) {
            glowCtx.fillStyle = hexAlpha(led.col, 0.45);
            glowCtx.fillRect(rk.x + rk.w - 9, y0 + 0.5, 5, 5);
          }
        }
        // Rim highlight on the lit edge
        ctx.fillStyle = "rgba(155, 248, 255, 0.18)";
        ctx.fillRect(rk.x < CX ? rk.x + rk.w - 1 : rk.x, rk.y + 2, 1, rk.h - 4);
      }
      // Copper-cyan traces with travelling data pulses
      ctx.lineWidth = 1.4;
      ctx.lineJoin = "round";
      for (const tr of TRACES) {
        const p = tr.pts;
        ctx.strokeStyle = "#1b4f6e";
        ctx.beginPath();
        ctx.moveTo(p[0], p[1]);
        for (let k = 2; k < p.length; k += 2) ctx.lineTo(p[k], p[k + 1]);
        ctx.stroke();
        ctx.fillStyle = "#c9a66b";
        ctx.fillRect(p[p.length - 2] - 1.5, p[p.length - 1] - 1.5, 3, 3);
        const pt = pointOnTrace(tr, (time * tr.speed + tr.phase) % 1);
        ctx.fillStyle = "#9bf8ff";
        ctx.fillRect(pt.x - 1.2, pt.y - 1.2, 2.4, 2.4);
        if (glowCtx) {
          glowCtx.fillStyle = "rgba(20, 194, 232, 0.55)";
          glowCtx.beginPath();
          glowCtx.arc(pt.x, pt.y, 4, 0, Math.PI * 2);
          glowCtx.fill();
        }
      }
    },
    renderLayer3({ ctx, glowCtx, H }) {
      drawSmoothVolumetricCone(ctx, glowCtx, 240, 0, 240, H, 40, 180, "#f02e7e", 0.14);
    },
    // L4: Rotating warning beacons, a clicking relay bus and swaying cable bundles.
    renderLayer4({ ctx, glowCtx, time, isPreview }) {
      // Sagging cable bundles (secondary motion)
      ctx.lineWidth = 1.6;
      for (const c of CABLES) {
        const sway = Math.sin(time * 1.3 + c.phase) * 2.5;
        for (let k = 0; k < 2; k += 1) {
          ctx.strokeStyle = k ? "#2b1f4f" : "#3a2a66";
          ctx.beginPath();
          ctx.moveTo(c.x0, 28 + k * 2);
          ctx.quadraticCurveTo((c.x0 + c.x1) * 0.5 + sway, 28 + c.sag + k * 3, c.x1, 28 + k * 2);
          ctx.stroke();
        }
      }
      // Relay bus
      drawTexturedBevelPanel(ctx, 120, 38, 240, 14, { baseColor: "#1c1840", textureId: "brushed_metal", textureAlpha: 0.25, radius: 3 });
      for (const r of RELAYS) {
        const on = relayOn(r, time);
        ctx.fillStyle = "#2e2a5c";
        ctx.fillRect(r.x - 7, r.y - 4, 14, 9);
        ctx.fillStyle = "#b07a3a";
        ctx.fillRect(r.x - 5, r.y - 2, 4, 5);
        ctx.strokeStyle = "#d8dcef";
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(r.x, r.y + 2);
        ctx.lineTo(r.x + 5, r.y + (on ? -2.5 : 0.5));
        ctx.stroke();
        ctx.fillStyle = on ? "#5be0a6" : "#f02e7e";
        ctx.fillRect(r.x + 3.5, r.y + 2.4, 2, 1.6);
        if (glowCtx && !isPreview) {
          glowCtx.fillStyle = on ? "rgba(91, 224, 166, 0.5)" : "rgba(240, 46, 126, 0.35)";
          glowCtx.fillRect(r.x + 2, r.y + 1, 5, 4.5);
        }
      }
      // Warning beacons
      for (const b of BEACONS) {
        const pw = beaconPower(b, time);
        const ang = time * (3.2 + S.heat * 3) + b.phase;
        ctx.fillStyle = "#2a2450";
        ctx.fillRect(b.x - 6, b.y + 3, 12, 4);
        ctx.fillStyle = "#3b3470";
        ctx.fillRect(b.x - 4, b.y + 1, 8, 2.4);
        const dg = ctx.createLinearGradient(b.x - 5, 0, b.x + 5, 0);
        dg.addColorStop(0, "#7a3a12");
        dg.addColorStop(0.5 + Math.sin(ang) * 0.4, "#ffd27a");
        dg.addColorStop(1, "#7a3a12");
        ctx.fillStyle = dg;
        ctx.beginPath();
        ctx.arc(b.x, b.y + 1, 5, Math.PI, 0);
        ctx.fill();
        ctx.strokeStyle = "rgba(42, 36, 80, 0.8)";
        ctx.lineWidth = 0.8;
        ctx.beginPath();
        ctx.moveTo(b.x - 5, b.y - 1);
        ctx.lineTo(b.x + 5, b.y - 1);
        ctx.stroke();
        if (glowCtx) {
          const dir = Math.sin(ang);
          const len = isPreview ? 40 : 70;
          glowCtx.fillStyle = `rgba(250, 160, 44, ${(0.18 + pw * 0.5).toFixed(3)})`;
          glowCtx.beginPath();
          glowCtx.moveTo(b.x, b.y - 1);
          glowCtx.lineTo(b.x + dir * len, b.y - 14 + pw * 8);
          glowCtx.lineTo(b.x + dir * len, b.y + 12 + pw * 10);
          glowCtx.closePath();
          glowCtx.fill();
          glowCtx.fillStyle = `rgba(253, 210, 122, ${(0.35 + pw * 0.55).toFixed(3)})`;
          glowCtx.beginPath();
          glowCtx.arc(b.x, b.y, 6 + pw * 4, 0, Math.PI * 2);
          glowCtx.fill();
        }
      }
    },
    // L5: Circuit-board arena floor with radial traces, solder pads and a heating fuse ring.
    renderLayer5({ ctx, glowCtx, time }) {
      const fg = ctx.createRadialGradient(CX, CY - 8, 6, CX, CY, RX);
      fg.addColorStop(0, "#251b55");
      fg.addColorStop(0.7, "#161238");
      fg.addColorStop(1, "#0d0b24");
      ctx.fillStyle = fg;
      ctx.beginPath();
      ctx.ellipse(CX, CY, RX, RY, 0, 0, Math.PI * 2);
      ctx.fill();
      // Concentric dashed trace rings
      ctx.lineWidth = 1;
      ctx.setLineDash([5, 4]);
      for (let k = 1; k <= 3; k += 1) {
        ctx.strokeStyle = k === 2 ? "rgba(240, 46, 126, 0.32)" : "rgba(20, 194, 232, 0.28)";
        ctx.lineDashOffset = (k % 2 ? 1 : -1) * time * 12;
        ctx.beginPath();
        ctx.ellipse(CX, CY, RX * k * 0.24, RY * k * 0.24, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.setLineDash([]);
      ctx.lineDashOffset = 0;
      // Radial traces to every player pad
      for (let i = 0; i < S.n; i += 1) {
        const nd = NODES[i];
        const hot = i === S.holder;
        ctx.strokeStyle = hot ? "rgba(250, 208, 44, 0.7)" : "rgba(20, 194, 232, 0.35)";
        ctx.lineWidth = hot ? 1.6 : 1;
        ctx.beginPath();
        ctx.moveTo(CX + Math.cos(nd.a) * RX * 0.24, CY + Math.sin(nd.a) * RY * 0.24);
        ctx.lineTo(CX + Math.cos(nd.a) * RX * 0.72, CY + Math.sin(nd.a) * RY * 0.72);
        ctx.lineTo(nd.x, nd.y);
        ctx.stroke();
        ctx.fillStyle = hot ? "#fad02c" : "#c9a66b";
        ctx.beginPath();
        ctx.ellipse(nd.x, nd.y, 9, 4, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#1a1438";
        ctx.beginPath();
        ctx.ellipse(nd.x, nd.y, 5.5, 2.4, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      // Central detonator socket chip
      drawTexturedBevelPanel(ctx, CX - 14, CY - 7, 28, 14, { baseColor: "#1f1c46", textureId: "brushed_metal", textureAlpha: 0.3, radius: 2 });
      ctx.fillStyle = "#c9a66b";
      for (let p = 0; p < 6; p += 1) {
        ctx.fillRect(CX - 12 + p * 4.6, CY - 9.5, 1.6, 2.4);
        ctx.fillRect(CX - 12 + p * 4.6, CY + 7, 1.6, 2.4);
      }
      ctx.fillStyle = Math.sin(time * 9) > 0 ? "#f02e7e" : "#5a1a3a";
      ctx.fillRect(CX - 2, CY - 2, 4, 4);
      // Ring + heat-advancing fuse wire
      ctx.strokeStyle = "#14c2e8";
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.ellipse(CX, CY, RX, RY, 0, 0, Math.PI * 2);
      ctx.stroke();
      const hot = lerpHex("#fad02c", "#f02e7e", S.heat);
      ctx.strokeStyle = hot;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.ellipse(CX, CY, RX, RY, 0, -Math.PI / 2, -Math.PI / 2 + S.heat * Math.PI * 2);
      ctx.stroke();
      if (glowCtx) {
        glowCtx.strokeStyle = hexAlpha(hot, 0.5 + S.overload * 0.4);
        glowCtx.lineWidth = 6;
        glowCtx.beginPath();
        glowCtx.ellipse(CX, CY, RX, RY, 0, -Math.PI / 2, -Math.PI / 2 + S.heat * Math.PI * 2);
        glowCtx.stroke();
      }
    },
    // L6: Glossy floor reflections of the fuse bomb + ring, contact shadows under every pad.
    renderLayer6({ ctx, time, drawScanlineReflection }) {
      const hot = lerpHex("#fad02c", "#f02e7e", S.heat);
      drawScanlineReflection(190, 46, 0.32, 1.1, (rCtx) => {
        rCtx.strokeStyle = "#14c2e8";
        rCtx.lineWidth = 2.4;
        rCtx.beginPath();
        rCtx.ellipse(CX, CY, RX, RY, 0, Math.PI * 0.1, Math.PI * 0.9);
        rCtx.stroke();
        // Bomb mirrored just above the floor line so it reads directly beneath its holder
        const ry = Math.min(184, 168 + (S.by - (CY - 18)) * 0.25);
        rCtx.fillStyle = hot;
        rCtx.beginPath();
        rCtx.arc(S.bx, ry, 7 * S.pulse, 0, Math.PI * 2);
        rCtx.fill();
        rCtx.fillStyle = "#fad02c";
        rCtx.beginPath();
        rCtx.arc(S.bx + 3, ry - 10, 2, 0, Math.PI * 2);
        rCtx.fill();
        for (const b of BEACONS) {
          rCtx.fillStyle = hexAlpha("#ffb54a", 0.3 + beaconPower(b, time) * 0.6);
          rCtx.fillRect(b.x - 4, 182, 8, 6);
        }
      });
      // Specular sheen sweeping across the lacquered board
      const sx = CX - RX + ((time * 40) % (RX * 2));
      const sg = ctx.createLinearGradient(sx - 30, 0, sx + 30, 0);
      sg.addColorStop(0, "rgba(253, 246, 226, 0)");
      sg.addColorStop(0.5, "rgba(253, 246, 226, 0.07)");
      sg.addColorStop(1, "rgba(253, 246, 226, 0)");
      ctx.fillStyle = sg;
      ctx.beginPath();
      ctx.ellipse(CX, CY, RX - 4, RY - 3, 0, 0, Math.PI * 2);
      ctx.fill();
      // Soft elliptical contact shadows under avatars and the hovering bomb
      ctx.fillStyle = "rgba(8, 6, 24, 0.45)";
      for (let i = 0; i < S.n; i += 1) {
        ctx.beginPath();
        ctx.ellipse(NODES[i].x, NODES[i].y + 2, 10, 3.2, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      const shy = S.hy + (NODES[S.from].y - S.hy) * (1 - S.travel);
      const sr = 6 - S.lift * 3;
      ctx.fillStyle = `rgba(8, 6, 24, ${(0.35 - S.lift * 0.18).toFixed(3)})`;
      ctx.beginPath();
      ctx.ellipse(S.bx, shy + 3, sr * 1.4, sr * 0.45, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = hexAlpha(hot, 0.16);
      ctx.beginPath();
      ctx.ellipse(S.bx, shy + 3, 16, 5, 0, 0, Math.PI * 2);
      ctx.fill();
    },
    renderLayer7({ ctx, glowCtx, modeState, time }) {
      for (let idx = 0; idx < S.n; idx += 1) {
        const nd = NODES[idx];
        drawArticulatedAvatar(ctx, glowCtx, {
          x: nd.x,
          y: nd.y,
          scale: 1.28,
          color: idx === S.holder ? "#f02e7e" : "#14c2e8",
          anim: time + idx,
          label: ""
        });
      }

      // Plasma tether arc trailing the bomb while it is mid-pass
      if (S.travel < 1) {
        const fr = NODES[S.from];
        const k = 1 - S.travel;
        ctx.strokeStyle = `rgba(250, 208, 44, ${(0.35 + k * 0.6).toFixed(3)})`;
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(fr.x, fr.y - 14);
        for (let s = 1; s <= 6; s += 1) {
          const f = s / 6;
          const jx = Math.sin(time * 60 + s * 2.1) * 3 * k;
          const jy = Math.cos(time * 53 + s * 1.7) * 3 * k;
          ctx.lineTo(fr.x + (S.bx - fr.x) * f + jx, fr.y - 14 + (S.by - fr.y + 14) * f + jy);
        }
        ctx.stroke();
        if (glowCtx) {
          glowCtx.strokeStyle = "rgba(250, 208, 44, 0.5)";
          glowCtx.lineWidth = 4;
          glowCtx.beginPath();
          glowCtx.moveTo(fr.x, fr.y - 14);
          glowCtx.lineTo(S.bx, S.by);
          glowCtx.stroke();
        }
      } else {
        ctx.strokeStyle = "rgba(240, 46, 126, 0.6)";
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(S.hx, S.hy - 10);
        ctx.lineTo(S.bx, S.by + 6);
        ctx.stroke();
      }

      drawBomb(ctx, glowCtx, S.bx, S.by, time);

      drawDiegeticBar(ctx, glowCtx, {
        x: 96,
        y: 242,
        w: 288,
        h: 13,
        ratio: clampNum(modeState.fuse_charge, 10, 100, 68) / 100,
        colorA: "#f02e7e",
        colorB: "#fad02c",
        label: "DIGITAL FUSE",
        valueText: `${modeState.passes || 0} PASSES`
      });
    },
    renderLayer8({ ctx, W, H, time }) {
      drawForegroundFrame(ctx, W, H, time, "girders");
    },
    renderLayer9({ setAmbient, addLight, time }) {
      setAmbient("#0a0920", 0.26);
      addLight(240, 128, 125, "#f02e7e", 0.82, 0.08);
      addLight(S.bx, S.by, 46 + S.heat * 24, lerpHex("#fad02c", "#f02e7e", S.heat), 0.7 + S.passFlash * 0.3, 0.12);
      for (const b of BEACONS) {
        const pw = beaconPower(b, time);
        if (pw > 0.2) addLight(b.x, b.y + 10, 40, "#ffb54a", pw * 0.55, 0.05);
      }
      if (S.overload > 0) addLight(CX, CY, 160, "#f02e7e", S.overload * (1 - S.calm * 0.7), 0.2);
    },

    // ===== ENGINE B GPU 2D LAYER (PixiJS v8) =====
    // Camera-aligned with the canvas: halos sit on the simulated bomb, player pads, beacons and relays.
    setupPixi(kit) {
      pixi.kit = kit;
      const glowLayer = kit.layers?.glow;
      pixi.bombHalo = kit.makeGlowSprite("#f02e7e", 0.9);
      pixi.bombCore = kit.makeGlowSprite("#fad02c", 0.32);
      pixi.fuseSpark = kit.makeSprite("spark", "#fdf6e2", glowLayer);
      pixi.nodeHalos = [];
      for (let i = 0; i < MAX_NODES; i += 1) {
        const s = kit.makeGlowSprite("#14c2e8", 0.4);
        s.alpha = 0;
        pixi.nodeHalos.push(s);
      }
      pixi.holderHalo = kit.makeGlowSprite("#f02e7e", 0.7);
      pixi.ringDots = [];
      for (let i = 0; i < RING_DOTS; i += 1) {
        const a = (i / RING_DOTS) * Math.PI * 2;
        const s = kit.makeGlowSprite(i % 2 ? "#14c2e8" : "#9bf8ff", 0.16);
        s.x = CX + Math.cos(a) * RX;
        s.y = CY + Math.sin(a) * RY;
        s.alpha = 0.1;
        pixi.ringDots.push(s);
      }
      pixi.beacons = BEACONS.map((b) => {
        const s = kit.makeGlowSprite("#ffb54a", 0.5);
        s.x = b.x;
        s.y = b.y;
        return s;
      });
      pixi.relays = RELAYS.map((r) => {
        const s = kit.makeGlowSprite("#5be0a6", 0.12);
        s.x = r.x + 4.5;
        s.y = r.y + 3.2;
        return s;
      });
      pixi.chip = kit.makeGlowSprite("#f02e7e", 0.35);
      pixi.chip.position.set(CX, CY);
      pixi.lastHolder = S.holder;
    },
    updatePixi(kit, { time, dt, revealCalm }) {
      if (!pixi.bombHalo) return;
      const calm = revealCalm || 0;
      const dim = 1 - calm * 0.55;
      const heat = S.heat;
      pixi.bombHalo.position.set(S.bx, S.by);
      pixi.bombHalo.scale.set((0.7 + heat * 0.45) * S.pulse);
      pixi.bombHalo.alpha = (0.55 + heat * 0.3 + S.passFlash * 0.2) * dim;
      pixi.bombCore.position.set(S.bx, S.by);
      pixi.bombCore.alpha = 0.8 * dim;
      pixi.fuseSpark.position.set(S.tipX, S.tipY);
      pixi.fuseSpark.rotation = time * 9;
      pixi.fuseSpark.scale.set(0.35 + Math.sin(time * 31) * 0.12);
      pixi.fuseSpark.alpha = 0.95 * dim;

      // Fuse-tip spark spray and rising embers (heavier as the fuse charges)
      if (Math.random() < dt * (18 + heat * 30) * dim) {
        kit.emit(S.tipX, S.tipY, 1, { kind: "spark", colors: ["#fad02c", "#fdf6e2"], speed: 60, angle: -Math.PI / 2, spread: Math.PI * 0.9, gravity: 160, life: 0.35, size: 0.18 });
      }
      if (Math.random() < dt * 6 * heat * dim) {
        kit.emit(S.bx, S.by, 1, { kind: "glow", color: "#f02e7e", speed: 14, angle: -Math.PI / 2, spread: 1, gravity: -30, life: 0.8, size: 0.2 });
      }
      if (S.travel < 1) {
        kit.trail(S.bx, S.by, S.bvx, S.bvy, "#fad02c", 0.3);
        kit.trail(S.bx, S.by, S.bvx, S.bvy, "#f02e7e", 0.18);
      }

      for (let i = 0; i < MAX_NODES; i += 1) {
        const s = pixi.nodeHalos[i];
        if (i >= S.n) {
          s.alpha = 0;
          continue;
        }
        s.position.set(NODES[i].x, NODES[i].y);
        s.alpha = (i === S.holder ? 0 : 0.25 + 0.08 * Math.sin(time * 3 + i)) * dim;
      }
      pixi.holderHalo.position.set(S.hx, S.hy);
      pixi.holderHalo.alpha = (0.55 + 0.25 * Math.sin(time * 12)) * dim;
      pixi.holderHalo.scale.set(0.6 + heat * 0.3);

      // Charge pulse chasing around the ring away from the holder
      const ha = NODES[S.holder].a;
      for (let i = 0; i < RING_DOTS; i += 1) {
        const a = (i / RING_DOTS) * Math.PI * 2;
        let d = (a - ha - time * 2.4) % (Math.PI * 2);
        if (d < 0) d += Math.PI * 2;
        const k = Math.max(0, 1 - d / 1.4);
        pixi.ringDots[i].alpha = (0.08 + k * 0.75) * dim;
        pixi.ringDots[i].scale.set(0.12 + k * 0.14);
      }
      for (let i = 0; i < BEACONS.length; i += 1) {
        const pw = beaconPower(BEACONS[i], time);
        pixi.beacons[i].alpha = (0.15 + pw * 0.7) * dim;
        pixi.beacons[i].scale.set(0.35 + pw * 0.35);
      }
      for (let i = 0; i < RELAYS.length; i += 1) {
        pixi.relays[i].alpha = relayOn(RELAYS[i], time) ? 0.7 * dim : 0.05;
      }
      pixi.chip.alpha = (Math.sin(time * 9) > 0 ? 0.6 : 0.15) * dim;

      if (pixi.lastHolder !== S.holder) {
        pixi.lastHolder = S.holder;
        kit.emit(NODES[S.from].x, NODES[S.from].y - 14, 10, { kind: "spark", colors: ["#fad02c", "#9bf8ff"], speed: 90, life: 0.4, size: 0.22, stretch: 0.01 });
      }
    },
    onEventPixi(ev, kit) {
      if (ev.type === "potato_passed") {
        kit.shockwave(S.bx, S.by, { color: "#fad02c", radius: 46, life: 0.45 });
        const fr = NODES[S.from];
        for (let s = 0; s <= 6; s += 1) {
          const f = s / 6;
          kit.emit(fr.x + (S.hx - fr.x) * f, fr.y - 14 + (S.hy - fr.y) * f, 2, { kind: "glow", colors: ["#fad02c", "#14c2e8"], speed: 30, life: 0.5, size: 0.25 });
        }
        kit.emit(S.hx, S.hy - 14, 18, { kind: "spark", colors: ["#fad02c", "#fdf6e2", "#14c2e8"], speed: 120, life: 0.5, size: 0.24, stretch: 0.012 });
      } else if (ev.type === "potato_overload") {
        kit.shockwave(CX, CY, { color: "#f02e7e", radius: 170, life: 0.8, ripple: true });
        kit.shockwave(S.bx, S.by, { color: "#fad02c", radius: 90, life: 0.55 });
        kit.emit(S.bx, S.by, 40, { kind: "shard", colors: ["#f02e7e", "#3b4166", "#fad02c"], speed: 170, gravity: 220, life: 1, size: 0.4, spin: 14 });
        kit.emit(S.bx, S.by, 60, { kind: "glow", colors: ["#f02e7e", "#fad02c", "#14c2e8"], speed: 140, life: 0.8, size: 0.4 });
        kit.emit(S.bx, S.by, 30, { kind: "spark", colors: ["#fdf6e2", "#fad02c"], speed: 200, life: 0.6, size: 0.3, stretch: 0.012 });
      }
    },
    disposePixi() {
      pixi.kit = null;
      pixi.bombHalo = null;
      pixi.bombCore = null;
      pixi.fuseSpark = null;
      pixi.nodeHalos = null;
      pixi.holderHalo = null;
      pixi.ringDots = null;
      pixi.beacons = null;
      pixi.relays = null;
      pixi.chip = null;
    }
  };
}
