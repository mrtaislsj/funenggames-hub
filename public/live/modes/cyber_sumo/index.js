// Mode 20: Cyber Sumo Ring — Scuffed Steel Hover-Pucks & Plasma Bumper Shockwaves
// Primary Engine: ENGINE_B_PIXI_GPU2D (PixiJS v8 + WebGL 2 2,600-Particle Instanced GPU Batcher)
// Fallback / Preview: ENGINE_E_CANVAS_ART (NEON_HYPER_ARCADE)
// Readability Surface: dark-frosted
// Strictly ZERO SVGs, ZERO Unicode emojis, and ZERO pure #000000/#FFFFFF shading.

import { Spring1D } from "../../live-vfx.js?v=5";
import { triggerMaterialFoley } from "../../audio/foley-synth.js?v=3";
import {
  drawDiegeticBar,
  drawForegroundFrame,
  drawHolographicGrid,
  drawNativePipelineDome,
  drawSmoothVolumetricCone,
  drawTexturedBevelPanel,
  hexAlpha
} from "../../live-stage.js?v=7";

function clampNum(val, lo, hi, fallback) {
  const n = Number(val);
  return Number.isFinite(n) ? Math.max(lo, Math.min(hi, n)) : fallback;
}

function rnd(seed) {
  const x = Math.sin(seed * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
}

const RING_CX = 240;
const RING_CY = 152;
const RING_RX = 136;
const RING_RY = 56;
const COL_A = "#f97316";
const COL_A_HI = "#fad02c";
const COL_B = "#14c2e8";
const COL_B_HI = "#9bf8ff";
const PLASMA = "#f02e7e";

export function createMode() {
  const posSpring = new Spring1D(0, 150, 15);

  // ---- Simulated entity state (shared by canvas layers and the GPU layer) ----
  const S = {
    xA: 204,
    xB: 276,
    rA: 20,
    rB: 20,
    off: 0,
    bob: 0,
    vel: 0,
    chargeA: 0,
    chargeB: 0,
    ventA: 0,
    ventB: 0,
    clash: 0,
    ringOut: 0,
    ringOutSide: 0,
    ringOutLatched: false,
    pendingEruption: false,
    pendingSlam: false,
    edgeHeat: 0
  };

  // ---- Pre-computed static geometry ----
  const SKYLINE = [];
  for (let i = 0; i < 24; i += 1) {
    const w = 12 + rnd(i) * 16;
    const h = 18 + rnd(i + 40) * 50;
    const wins = [];
    for (let k = 0; k < 6; k += 1) {
      wins.push({ dx: 2 + rnd(i * 9 + k) * (w - 5), dy: 4 + rnd(i * 13 + k) * (h - 8), ph: rnd(i + k * 3) * 6 });
    }
    SKYLINE.push({ x: i * 21 - 8, w, h, wins, spire: rnd(i + 90) > 0.7 });
  }

  const PYLONS = [];
  for (let i = 0; i < 8; i += 1) {
    const a = (i / 8) * Math.PI * 2 + Math.PI / 8;
    PYLONS.push({ x: RING_CX + Math.cos(a) * 158, y: RING_CY + Math.sin(a) * 68, a });
  }

  const CROWD = [];
  for (let row = 0; row < 3; row += 1) {
    const y = 92 - row * 8;
    const n = 26 + row * 2;
    for (let i = 0; i < n; i += 1) {
      const x = 26 + (i / (n - 1)) * 428 + (rnd(row * 50 + i) - 0.5) * 6;
      CROWD.push({
        x,
        y,
        s: 1 - row * 0.14,
        ph: rnd(row * 70 + i) * 6.28,
        team: x < 240 ? "A" : "B",
        stick: rnd(row * 31 + i) > 0.55,
        row
      });
    }
  }

  // Hex floor tiles clipped to the ring ellipse
  const HEXES = [];
  for (let gy = -3; gy <= 3; gy += 1) {
    for (let gx = -9; gx <= 9; gx += 1) {
      const hx = RING_CX + gx * 15 + (gy % 2 ? 7.5 : 0);
      const hy = RING_CY + gy * 13 * 0.62;
      const nx = (hx - RING_CX) / (RING_RX - 6);
      const ny = (hy - RING_CY) / (RING_RY - 4);
      if (nx * nx + ny * ny < 1) HEXES.push({ x: hx, y: hy, scuff: rnd(gx * 17 + gy * 5) });
    }
  }
  const HEX_PTS = [];
  for (let k = 0; k < 6; k += 1) {
    const a = (k / 6) * Math.PI * 2 + Math.PI / 6;
    HEX_PTS.push([Math.cos(a) * 7.2, Math.sin(a) * 7.2 * 0.62]);
  }

  const DRONES = [
    { r: 120, h: 38, sp: 0.42, ph: 0 },
    { r: 170, h: 52, sp: -0.3, ph: 2.1 },
    { r: 90, h: 30, sp: 0.6, ph: 4.2 }
  ];

  const pixi = {};

  function puckCenterY() {
    return 150 + S.bob;
  }

  function drawPuck(ctx, glowCtx, cx, r, col, hi, charge, time, isPreview) {
    const cy = puckCenterY();
    // Hover jet skirt glow beneath
    if (glowCtx) {
      glowCtx.fillStyle = hexAlpha(col, 0.32 + charge * 0.3);
      glowCtx.beginPath();
      glowCtx.ellipse(cx, cy + r * 0.5, r * 0.9, r * 0.28, 0, 0, Math.PI * 2);
      glowCtx.fill();
    }
    // Lower steel skirt (thickness)
    ctx.fillStyle = "#1b1838";
    ctx.beginPath();
    ctx.ellipse(cx, cy + 4, r, r * 0.62, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#2a2a52";
    ctx.fillRect(cx - r, cy - 1, r * 2, 5);
    // Main body
    const pg = ctx.createRadialGradient(cx - r * 0.3, cy - r * 0.25, 2, cx, cy, r);
    pg.addColorStop(0, "#eef8fc");
    pg.addColorStop(0.45, col);
    pg.addColorStop(1, "#18143b");
    ctx.fillStyle = pg;
    ctx.strokeStyle = hi;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(cx, cy, r, r * 0.62, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // Bolted rim plates
    ctx.fillStyle = "#cfd8ea";
    for (let k = 0; k < 8; k += 1) {
      const a = (k / 8) * Math.PI * 2 + time * 0.4;
      ctx.fillRect(cx + Math.cos(a) * r * 0.82 - 0.8, cy + Math.sin(a) * r * 0.5 - 0.8, 1.6, 1.6);
    }
    // Reactor cap
    ctx.fillStyle = "#121032";
    ctx.beginPath();
    ctx.ellipse(cx, cy - 1.5, r * 0.46, r * 0.28, 0, 0, Math.PI * 2);
    ctx.fill();
    const pulse = 0.55 + 0.45 * Math.sin(time * (6 + charge * 10));
    ctx.fillStyle = hexAlpha(hi, 0.5 + pulse * 0.45);
    ctx.beginPath();
    ctx.ellipse(cx, cy - 1.5, r * 0.3, r * 0.17, 0, 0, Math.PI * 2);
    ctx.fill();
    // Scuff scratches
    ctx.strokeStyle = "rgba(238, 248, 252, 0.28)";
    ctx.lineWidth = 0.7;
    ctx.beginPath();
    ctx.moveTo(cx - r * 0.6, cy + r * 0.1);
    ctx.lineTo(cx - r * 0.3, cy + r * 0.25);
    ctx.moveTo(cx + r * 0.2, cy - r * 0.38);
    ctx.lineTo(cx + r * 0.55, cy - r * 0.2);
    ctx.stroke();
    // Specular rim highlight
    ctx.strokeStyle = "rgba(253, 246, 226, 0.55)";
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.ellipse(cx, cy, r - 2, r * 0.62 - 2, 0, Math.PI * 1.1, Math.PI * 1.55);
    ctx.stroke();
    if (glowCtx) {
      glowCtx.fillStyle = hexAlpha(col, 0.42 + charge * 0.35);
      glowCtx.beginPath();
      glowCtx.arc(cx, cy, r + 6, 0, Math.PI * 2);
      glowCtx.fill();
    }
    // Charge arcs crawling over the shell
    if (charge > 0.15 && !isPreview) {
      ctx.strokeStyle = hexAlpha(hi, charge);
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (let k = 0; k < 3; k += 1) {
        const a0 = time * 9 + k * 2.1;
        ctx.moveTo(cx + Math.cos(a0) * r, cy + Math.sin(a0) * r * 0.62);
        ctx.lineTo(cx + Math.cos(a0 + 0.3) * r * 0.6 + (rnd(time * 30 + k) - 0.5) * 5, cy + Math.sin(a0 + 0.3) * r * 0.4);
      }
      ctx.stroke();
    }
  }

  return {
    id: "cyber_sumo",
    name: "Cyber Sumo Ring",
    engine: "ENGINE_B_PIXI_GPU2D",
    fallbackEngine: "ENGINE_E_CANVAS_ART",
    pipeline: "NEON_HYPER_ARCADE",
    readabilitySurface: "dark-frosted",
    primary: "#f97316",
    accent: "#14c2e8",

    onEnter() {
      posSpring.snap(0);
      S.chargeA = 0;
      S.chargeB = 0;
      S.ringOut = 0;
      S.ringOutLatched = false;
    },

    onEventGpu2D(ev, gpuOverlay) {
      const nx = 0.5 + ((Number(ev.puck_pos) || 0) / 100) * 0.22;
      if (ev.type === "sumo_slam") {
        gpuOverlay.burstNormalized(nx, 0.54, 160, {
          colors: ["#fad02c", "#f97316", "#14c2e8", "#f02e7e"],
          speed: 0.65,
          size: 16
        });
      } else {
        gpuOverlay.burstNormalized(nx, 0.54, 48, {
          colors: ["#f97316", "#14c2e8"],
          speed: 0.36,
          size: 11
        });
      }
    },

    onEvent(ev, stage) {
      if (ev.type === "sumo_charge" || ev.type === "sumo_boots_magnetised") {
        stage?.audio?.play?.("charge_sweep");
        if (ev.team === "B") S.chargeB = 1;
        else S.chargeA = 1;
      } else if (ev.type === "sumo_vector_slam") {
        stage?.audio?.play?.(ev.vector === "bull_rush" ? "sumo_bump" : "plasma_zap");
        if (ev.team === "B") S.chargeB = 1;
        else S.chargeA = 1;
      } else if (ev.type === "sumo_slam") {
        triggerMaterialFoley("metal_slam");
        stage?.audio?.play?.(Math.abs(Number(ev.puck_pos) || 0) >= 95 ? "ring_out" : "reactor_blast");
        stage?.vfx?.heavyImpact?.(240 + (Number(ev.puck_pos) || 0) * 0.8, 148, "#fad02c", 1.15, 200);
        S.clash = 1;
        S.pendingSlam = true;
      } else if (ev.type === "sumo_vent") {
        if (ev.team === "B") S.ventB = 1;
        else S.ventA = 1;
        stage?.vfx?.burstSmoke?.(ev.team === "B" ? S.xB : S.xA, 160, 6, { color: "#4a4f78" });
      }
    },

    step({ modeState, dt, time, vfx, isPreview }) {
      posSpring.setTarget(Number(modeState.puck_pos) || 0);
      posSpring.step(dt);
      const mA = clampNum(modeState.mass_a, 20, 140, 68);
      const mB = clampNum(modeState.mass_b, 20, 140, 60);
      const prevOff = S.off;
      S.off = (posSpring.value / 100) * 78;
      S.vel = dt > 0 ? (S.off - prevOff) / dt : 0;
      S.rA = 16 + (mA / 140) * 10;
      S.rB = 16 + (mB / 140) * 10;
      S.xA = RING_CX + S.off - S.rA * 0.92;
      S.xB = RING_CX + S.off + S.rB * 0.92;
      S.bob = Math.sin(time * 3.1) * 1.2;
      S.chargeA = Math.max(0, S.chargeA - dt * 0.7);
      S.chargeB = Math.max(0, S.chargeB - dt * 0.7);
      S.ventA = Math.max(0, S.ventA - dt * 1.2);
      S.ventB = Math.max(0, S.ventB - dt * 1.2);
      S.clash = Math.max(0, S.clash - dt * 2.4);
      S.edgeHeat = Math.min(1, Math.abs(posSpring.value) / 100);

      const out = Math.abs(Number(modeState.puck_pos) || 0) >= 100 || Boolean(modeState.climax_winner);
      if (out && !S.ringOutLatched) {
        S.ringOutLatched = true;
        S.ringOut = 1;
        const w = modeState.climax_winner || ((Number(modeState.puck_pos) || 0) >= 0 ? "A" : "B");
        S.ringOutSide = w === "A" ? 1 : -1;
        S.pendingEruption = true;
        if (!isPreview) {
          const ex = RING_CX + S.ringOutSide * RING_RX;
          vfx.burstSparks?.(ex, RING_CY, 24, { color: PLASMA, speed: 140, maxLife: 0.5 });
          vfx.addTrauma?.(0.4);
          vfx.spawnCallout?.(ex, 112, "RING OUT", { color: "#ff8ec4" });
        }
      } else if (!out) {
        S.ringOutLatched = false;
      }
      S.ringOut = Math.max(0, S.ringOut - dt * 0.45);
    },

    // L0: Sky dome over the megacity arena
    renderLayer0({ ctx, W, H, tension, time, isPreview }) {
      drawNativePipelineDome(ctx, W, H, "NEON_HYPER_ARCADE", ["#090b1f", "#141a42", "#262863"], tension, time);
      // Aurora scan bands drifting across the dome
      ctx.save();
      for (let i = 0; i < (isPreview ? 2 : 4); i += 1) {
        const y = 14 + i * 13 + Math.sin(time * 0.4 + i) * 4;
        const g = ctx.createLinearGradient(0, y - 5, 0, y + 5);
        const c = i % 2 ? "#14c2e8" : "#f02e7e";
        g.addColorStop(0, hexAlpha(c, 0));
        g.addColorStop(0.5, hexAlpha(c, 0.08 + tension * 0.05));
        g.addColorStop(1, hexAlpha(c, 0));
        ctx.fillStyle = g;
        ctx.fillRect(0, y - 5, W, 10);
      }
      // Distant stars
      ctx.fillStyle = "#dbe8ff";
      for (let i = 0; i < 26; i += 1) {
        const tw = 0.3 + 0.7 * Math.abs(Math.sin(time * 1.3 + i * 2.7));
        ctx.globalAlpha = tw * 0.6;
        ctx.fillRect((i * 53.7) % W, (i * 17.3) % 60, 1, 1);
      }
      ctx.restore();
    },

    // L1: Far neon megacity skyline on the horizon + holo grid
    renderLayer1({ ctx, W, H, time }) {
      ctx.save();
      for (const b of SKYLINE) {
        const top = 84 - b.h;
        const g = ctx.createLinearGradient(0, top, 0, 84);
        g.addColorStop(0, "#1d1f4a");
        g.addColorStop(1, "#0e0f2a");
        ctx.fillStyle = g;
        ctx.fillRect(b.x, top, b.w, b.h);
        ctx.fillStyle = "rgba(155, 248, 255, 0.18)";
        ctx.fillRect(b.x, top, 1, b.h);
        if (b.spire) {
          ctx.fillStyle = "#1d1f4a";
          ctx.fillRect(b.x + b.w * 0.5 - 0.5, top - 10, 1, 10);
          ctx.fillStyle = Math.sin(time * 4 + b.x) > 0 ? "#f02e7e" : "#5a1c3e";
          ctx.fillRect(b.x + b.w * 0.5 - 1, top - 11, 2, 2);
        }
        for (const wn of b.wins) {
          const on = Math.sin(time * 0.7 + wn.ph) > -0.3;
          if (!on) continue;
          ctx.fillStyle = wn.ph > 3 ? "rgba(250, 208, 44, 0.55)" : "rgba(155, 248, 255, 0.5)";
          ctx.fillRect(b.x + wn.dx, top + wn.dy, 1.5, 1);
        }
      }
      ctx.restore();
      drawHolographicGrid(ctx, null, W, H, 82, time, "#14c2e8", 16);
    },

    // L2: Stadium tiers, jumbotrons, plasma bumper pylons
    renderLayer2({ ctx, modeState, time }) {
      // Tiered stands
      ctx.save();
      for (let t = 0; t < 3; t += 1) {
        const g = ctx.createLinearGradient(0, 70 + t * 9, 0, 80 + t * 9);
        g.addColorStop(0, t % 2 ? "#232a55" : "#1a1f45");
        g.addColorStop(1, "#11152f");
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.ellipse(RING_CX, 128, 230 - t * 8, 58 - t * 2, 0, Math.PI, Math.PI * 2);
        ctx.ellipse(RING_CX, 128, 222 - t * 8, 50 - t * 2, 0, Math.PI * 2, Math.PI, true);
        ctx.fill();
        ctx.strokeStyle = hexAlpha(t === 0 ? COL_B : COL_A, 0.22);
        ctx.lineWidth = 0.8;
        ctx.beginPath();
        ctx.ellipse(RING_CX, 128, 230 - t * 8, 58 - t * 2, 0, Math.PI, Math.PI * 2);
        ctx.stroke();
      }
      ctx.restore();

      // Jumbotrons (abstract mass meters + scanlines, no text)
      const mA = clampNum(modeState.mass_a, 20, 140, 68) / 140;
      const mB = clampNum(modeState.mass_b, 20, 140, 60) / 140;
      for (const [x, col, m] of [[28, COL_A, mA], [384, COL_B, mB]]) {
        ctx.fillStyle = "#2a2f58";
        ctx.fillRect(x + 32, 60, 4, 22);
        drawTexturedBevelPanel(ctx, x, 22, 68, 40, { baseColor: "#1c2148", litColor: "#5a6aa8", textureId: "brushed_metal", textureAlpha: 0.25, radius: 3, rivets: true });
        ctx.fillStyle = "#0d1030";
        ctx.fillRect(x + 4, 26, 60, 32);
        for (let k = 0; k < 8; k += 1) {
          const hgt = 4 + Math.abs(Math.sin(time * 3 + k * 0.9 + x)) * 18 * m;
          ctx.fillStyle = hexAlpha(col, 0.35 + (k / 8) * 0.5);
          ctx.fillRect(x + 7 + k * 7, 56 - hgt, 5, hgt);
        }
        ctx.fillStyle = "rgba(155, 248, 255, 0.06)";
        for (let y = 27; y < 58; y += 2) ctx.fillRect(x + 4, y, 60, 1);
      }

      // Plasma bumper pylons around the ring
      for (const p of PYLONS) {
        const back = p.y < RING_CY;
        if (!back) continue;
        drawTexturedBevelPanel(ctx, p.x - 6, p.y - 16, 12, 22, { baseColor: "#242c54", litColor: "#fad02c", textureId: "brushed_metal", textureAlpha: 0.3, radius: 2 });
        ctx.fillStyle = hexAlpha(PLASMA, 0.6 + 0.4 * Math.sin(time * 5 + p.a * 3));
        ctx.fillRect(p.x - 3, p.y - 13, 6, 2);
      }
    },

    // L3: Volumetric arena spotlights + haze
    renderLayer3({ ctx, glowCtx, H, time, isPreview }) {
      drawSmoothVolumetricCone(ctx, glowCtx, 240, 0, 240, H, 56, 210, "#9bf8ff", 0.11);
      if (!isPreview) {
        const swA = Math.sin(time * 0.7) * 50;
        const swB = Math.sin(time * 0.7 + 2) * 50;
        drawSmoothVolumetricCone(ctx, glowCtx, 60, 0, S.xA + swA * 0.3, 160, 10, 70, COL_A, 0.07 + S.chargeA * 0.08);
        drawSmoothVolumetricCone(ctx, glowCtx, 420, 0, S.xB + swB * 0.3, 160, 10, 70, COL_B, 0.07 + S.chargeB * 0.08);
      }
      // Low floor haze
      const hz = ctx.createLinearGradient(0, 110, 0, 140);
      hz.addColorStop(0, "rgba(120, 160, 230, 0)");
      hz.addColorStop(1, "rgba(120, 160, 230, 0.07)");
      ctx.fillStyle = hz;
      ctx.fillRect(0, 110, 480, 30);
    },

    // L4: Crowd waving glow-sticks, camera drones, dashed telemetry orbit
    renderLayer4({ ctx, glowCtx, time, isPreview }) {
      const hype = 0.4 + S.clash * 0.6 + S.edgeHeat * 0.4;
      for (let i = 0; i < CROWD.length; i += isPreview ? 2 : 1) {
        const c = CROWD[i];
        const jump = Math.max(0, Math.sin(time * (4 + hype * 3) + c.ph)) * 2.2 * hype;
        const y = c.y - jump;
        ctx.fillStyle = c.row === 0 ? "#141838" : c.row === 1 ? "#11142f" : "#0f1128";
        ctx.beginPath();
        ctx.ellipse(c.x, y + 3 * c.s, 3.4 * c.s, 3 * c.s, 0, Math.PI, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.arc(c.x, y - 1.2 * c.s, 1.7 * c.s, 0, Math.PI * 2);
        ctx.fill();
        if (c.stick) {
          const col = c.team === "A" ? COL_A_HI : COL_B_HI;
          const sw = Math.sin(time * 5 + c.ph) * 0.6;
          const tx = c.x + 2 + Math.sin(sw) * 5 * c.s;
          const ty = y - 1 - Math.cos(sw) * 5 * c.s;
          ctx.strokeStyle = col;
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(c.x + 2, y);
          ctx.lineTo(tx, ty);
          ctx.stroke();
          if (glowCtx) {
            glowCtx.fillStyle = hexAlpha(col, 0.3);
            glowCtx.fillRect(tx - 1.5, ty - 1.5, 3, 3);
          }
        }
      }

      // Camera drones circling the ring
      for (const d of DRONES) {
        const a = time * d.sp + d.ph;
        const dx = RING_CX + Math.cos(a) * d.r;
        const dy = d.h + Math.sin(a) * 8 + Math.sin(time * 3 + d.ph) * 1.5;
        ctx.fillStyle = "#2a2f58";
        ctx.fillRect(dx - 5, dy - 1, 10, 2.5);
        ctx.fillStyle = "#3c4478";
        ctx.fillRect(dx - 2, dy - 2.5, 4, 4);
        ctx.fillStyle = "rgba(220, 232, 255, 0.45)";
        const rot = Math.sin(time * 40) * 2.5;
        ctx.fillRect(dx - 7 - rot * 0.3, dy - 2, 4 + rot * 0.3, 0.8);
        ctx.fillRect(dx + 3, dy - 2, 4 + rot * 0.3, 0.8);
        const blink = Math.sin(time * 6 + d.ph) > 0.4;
        ctx.fillStyle = blink ? "#f02e7e" : "#4a1c3a";
        ctx.fillRect(dx - 0.8, dy + 1.5, 1.6, 1.6);
        if (glowCtx && blink) {
          glowCtx.fillStyle = "rgba(240, 46, 126, 0.4)";
          glowCtx.beginPath();
          glowCtx.arc(dx, dy + 2, 4, 0, Math.PI * 2);
          glowCtx.fill();
        }
      }

      ctx.strokeStyle = "rgba(250, 208, 44, 0.28)";
      ctx.lineWidth = 1.5;
      ctx.setLineDash([8, 6]);
      ctx.lineDashOffset = time * 24;
      ctx.beginPath();
      ctx.ellipse(240, 152, 148, 62, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
    },

    // L5: Scuffed steel dohyo plinth with hex plates, start lines and plasma bumper rim
    renderLayer5({ ctx, glowCtx, time, isPreview }) {
      ctx.save();
      // Plinth thickness
      const pl = ctx.createLinearGradient(0, 150, 0, 222);
      pl.addColorStop(0, "#3a4270");
      pl.addColorStop(1, "#14183a");
      ctx.fillStyle = pl;
      ctx.beginPath();
      ctx.ellipse(RING_CX, RING_CY + 8, RING_RX + 14, RING_RY + 10, 0, 0, Math.PI * 2);
      ctx.fill();
      // Segmented steel rim plates
      ctx.lineWidth = 6;
      for (let k = 0; k < 24; k += 1) {
        const a0 = (k / 24) * Math.PI * 2;
        ctx.strokeStyle = k % 2 ? "#4b5488" : "#5d6aa2";
        ctx.beginPath();
        ctx.ellipse(RING_CX, RING_CY + 2, RING_RX + 8, RING_RY + 6, 0, a0, a0 + (Math.PI * 2) / 24 - 0.03);
        ctx.stroke();
      }
      // Arena surface
      const g = ctx.createRadialGradient(240, 146, 12, 240, 152, 138);
      g.addColorStop(0, "#2c3663");
      g.addColorStop(0.75, "#192042");
      g.addColorStop(1, "#0f132b");
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.ellipse(RING_CX, RING_CY, RING_RX, RING_RY, 0, 0, Math.PI * 2);
      ctx.fill();
      // Hex plates
      if (!isPreview) {
        ctx.strokeStyle = "rgba(155, 248, 255, 0.1)";
        ctx.lineWidth = 0.6;
        ctx.beginPath();
        for (const hx of HEXES) {
          ctx.moveTo(hx.x + HEX_PTS[0][0], hx.y + HEX_PTS[0][1]);
          for (let k = 1; k < 6; k += 1) ctx.lineTo(hx.x + HEX_PTS[k][0], hx.y + HEX_PTS[k][1]);
          ctx.closePath();
        }
        ctx.stroke();
        ctx.fillStyle = "rgba(10, 8, 24, 0.22)";
        for (const hx of HEXES) {
          if (hx.scuff > 0.82) ctx.fillRect(hx.x - 3, hx.y - 0.5, 6, 1);
        }
      }
      // Shikiri-sen start lines
      ctx.fillStyle = "rgba(253, 246, 226, 0.7)";
      ctx.fillRect(222, 145, 3, 14);
      ctx.fillRect(255, 145, 3, 14);
      // Central sigil ring
      ctx.strokeStyle = "rgba(250, 208, 44, 0.3)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.ellipse(RING_CX, RING_CY, 30, 12, 0, 0, Math.PI * 2);
      ctx.stroke();
      // Plasma bumper rim
      ctx.strokeStyle = PLASMA;
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.ellipse(RING_CX, RING_CY, RING_RX, RING_RY, 0, 0, Math.PI * 2);
      ctx.stroke();
      // Danger arc heating up on the side the pucks are drifting towards
      if (S.edgeHeat > 0.2) {
        const side = posSpring.value >= 0 ? 0 : Math.PI;
        ctx.strokeStyle = hexAlpha("#ffb36b", S.edgeHeat * (0.6 + 0.4 * Math.sin(time * 14)));
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.ellipse(RING_CX, RING_CY, RING_RX, RING_RY, 0, side - 0.5, side + 0.5);
        ctx.stroke();
      }
      ctx.restore();
      if (glowCtx) {
        glowCtx.strokeStyle = hexAlpha(PLASMA, 0.55 + S.ringOut * 0.4);
        glowCtx.lineWidth = 7;
        glowCtx.beginPath();
        glowCtx.ellipse(RING_CX, RING_CY, RING_RX, RING_RY, 0, 0, Math.PI * 2);
        glowCtx.stroke();
      }
    },

    // L6: Polished steel reflection + hover contact shadows
    renderLayer6({ ctx, drawScanlineReflection, time, isPreview }) {
      if (!isPreview) {
        drawScanlineReflection(166, 16, 0.22, 0.9, (rCtx) => {
          rCtx.fillStyle = COL_A;
          rCtx.beginPath();
          rCtx.ellipse(S.xA, 154, S.rA, S.rA * 0.5, 0, 0, Math.PI * 2);
          rCtx.fill();
          rCtx.fillStyle = COL_B;
          rCtx.beginPath();
          rCtx.ellipse(S.xB, 154, S.rB, S.rB * 0.5, 0, 0, Math.PI * 2);
          rCtx.fill();
        });
      }
      const lift = 1 - (S.bob + 1.2) / 2.4;
      ctx.fillStyle = `rgba(10, 8, 24, ${0.38 + lift * 0.14})`;
      ctx.beginPath();
      ctx.ellipse(S.xA, 162, S.rA * (1.05 + lift * 0.08), 8, 0, 0, Math.PI * 2);
      ctx.ellipse(S.xB, 162, S.rB * (1.05 + lift * 0.08), 8, 0, 0, Math.PI * 2);
      ctx.fill();
      // Pylon contact shadows on the floor
      ctx.fillStyle = "rgba(10, 8, 24, 0.35)";
      for (const p of PYLONS) {
        ctx.beginPath();
        ctx.ellipse(p.x, p.y + 6, 8, 2.5, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      void time;
    },

    // L7: Hover-pucks, clash arcs, front pylons and mass meters
    renderLayer7({ ctx, glowCtx, modeState, vfx, time, isPreview }) {
      const mA = clampNum(modeState.mass_a, 20, 140, 68);
      const mB = clampNum(modeState.mass_b, 20, 140, 60);

      drawPuck(ctx, glowCtx, S.xA, S.rA, COL_A, COL_A_HI, S.chargeA, time, isPreview);
      drawPuck(ctx, glowCtx, S.xB, S.rB, COL_B, COL_B_HI, S.chargeB, time, isPreview);

      // Clash seam flare
      const seamX = RING_CX + S.off;
      if (S.clash > 0.05 && glowCtx) {
        glowCtx.fillStyle = hexAlpha("#fad02c", S.clash * 0.7);
        glowCtx.beginPath();
        glowCtx.ellipse(seamX, puckCenterY(), 6 + S.clash * 14, 16 + S.clash * 10, 0, 0, Math.PI * 2);
        glowCtx.fill();
      }
      if (Math.sin(time * 14) > 0.65 && !isPreview) {
        vfx.spawnLightning(seamX, 138, seamX + (Math.random() - 0.5) * 14, 162, { color: "#fad02c", thickness: 1.5, maxLife: 0.07 });
      }

      // Front pylons (in front of the ring)
      for (const p of PYLONS) {
        if (p.y < RING_CY) continue;
        drawTexturedBevelPanel(ctx, p.x - 6, p.y - 16, 12, 22, { baseColor: "#242c54", litColor: "#fad02c", textureId: "brushed_metal", textureAlpha: 0.3, radius: 2 });
        ctx.fillStyle = hexAlpha(PLASMA, 0.6 + 0.4 * Math.sin(time * 5 + p.a * 3));
        ctx.fillRect(p.x - 3, p.y - 13, 6, 2);
      }

      drawDiegeticBar(ctx, glowCtx, { x: 24, y: 242, w: 176, h: 13, ratio: mA / 140, colorA: "#f97316", colorB: "#fad02c", label: "SOLAR MASS", valueText: `${Math.round(mA)}` });
      drawDiegeticBar(ctx, glowCtx, { x: 280, y: 242, w: 176, h: 13, ratio: mB / 140, colorA: "#14c2e8", colorB: "#9bf8ff", label: "ION MASS", valueText: `${Math.round(mB)}` });
    },

    // L8: Girder frame, dangling power cables, foreground crowd shoulders
    renderLayer8({ ctx, W, H, time }) {
      drawForegroundFrame(ctx, W, H, time, "girders");
      ctx.save();
      ctx.strokeStyle = "#0d0b1c";
      ctx.lineWidth = 2;
      for (const [x0, x1, sag] of [[14, 120, 18], [W - 14, W - 130, 22]]) {
        const s = sag + Math.sin(time * 1.3 + x0) * 1.5;
        ctx.beginPath();
        ctx.moveTo(x0, 9);
        ctx.quadraticCurveTo((x0 + x1) * 0.5, 9 + s * 2, x1, 9);
        ctx.stroke();
      }
      ctx.fillStyle = "#0d0b1c";
      for (let i = 0; i < 5; i += 1) {
        const lx = 20 + i * 18;
        const rx = W - 20 - i * 18;
        const by = H - 4 + Math.sin(time * 4 + i) * 1;
        ctx.beginPath();
        ctx.ellipse(lx, by, 10, 7, 0, Math.PI, Math.PI * 2);
        ctx.arc(lx, by - 9, 4.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.ellipse(rx, by, 10, 7, 0, Math.PI, Math.PI * 2);
        ctx.arc(rx, by - 9, 4.5, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    },

    // L9: Lighting registration
    renderLayer9({ setAmbient, addLight }) {
      setAmbient("#090b22", 0.26);
      addLight(240 + S.off, 150, 96, "#fad02c", 0.84 + S.clash * 0.16, 0.08);
      addLight(S.xA, 152, 44, COL_A, 0.5 + S.chargeA * 0.4, 0.05);
      addLight(S.xB, 152, 44, COL_B, 0.5 + S.chargeB * 0.4, 0.05);
      if (S.ringOut > 0.05) addLight(RING_CX + S.ringOutSide * RING_RX, RING_CY, 90, PLASMA, S.ringOut, 0.2);
    },

    // ===== ENGINE B GPU 2D LAYER (PixiJS v8) =====
    // Camera-aligned with the canvas: halos sit exactly on the simulated hover-pucks and pylons.
    setupPixi(kit) {
      pixi.kit = kit;
      pixi.haloA = kit.makeGlowSprite(COL_A, 0.9);
      pixi.haloB = kit.makeGlowSprite(COL_B, 0.9);
      pixi.jetA = kit.makeGlowSprite(COL_A_HI, 0.5);
      pixi.jetB = kit.makeGlowSprite(COL_B_HI, 0.5);
      pixi.seam = kit.makeGlowSprite("#fad02c", 0.6);
      pixi.pylons = PYLONS.map((p) => {
        const s = kit.makeGlowSprite(PLASMA, 0.3);
        s.x = p.x;
        s.y = p.y - 12;
        return s;
      });
      pixi.rim = [];
      for (let k = 0; k < 20; k += 1) {
        const a = (k / 20) * Math.PI * 2;
        const s = kit.makeGlowSprite(PLASMA, 0.36);
        s.x = RING_CX + Math.cos(a) * RING_RX;
        s.y = RING_CY + Math.sin(a) * RING_RY;
        s.alpha = 0.15;
        pixi.rim.push({ s, cos: Math.cos(a) });
      }
    },

    updatePixi(kit, { time, revealCalm = 0 }) {
      if (!pixi.haloA) return;
      const calm = 1 - revealCalm;
      const cy = puckCenterY();
      // Hover-puck halos + under-jets
      pixi.haloA.position.set(S.xA, cy);
      pixi.haloB.position.set(S.xB, cy);
      pixi.haloA.scale.set((S.rA / 22) * (0.85 + S.chargeA * 0.4));
      pixi.haloB.scale.set((S.rB / 22) * (0.85 + S.chargeB * 0.4));
      pixi.haloA.alpha = (0.35 + S.chargeA * 0.5) * (0.6 + calm * 0.4);
      pixi.haloB.alpha = (0.35 + S.chargeB * 0.5) * (0.6 + calm * 0.4);
      const jf = 0.4 + 0.2 * Math.sin(time * 22);
      pixi.jetA.position.set(S.xA, cy + S.rA * 0.55);
      pixi.jetB.position.set(S.xB, cy + S.rB * 0.55);
      pixi.jetA.alpha = jf;
      pixi.jetB.alpha = jf;
      pixi.jetA.scale.set(0.45 + S.ventA * 0.5, 0.2);
      pixi.jetB.scale.set(0.45 + S.ventB * 0.5, 0.2);

      // Clash seam
      const seamX = RING_CX + S.off;
      pixi.seam.position.set(seamX, cy);
      pixi.seam.alpha = (0.25 + S.clash * 0.75) * (0.5 + calm * 0.5);
      pixi.seam.scale.set(0.35 + S.clash * 0.9, 0.6 + S.clash * 0.6);

      // Velocity streaks while the pucks are shoved across the plate
      if (Math.abs(S.vel) > 12) {
        const vx = S.vel * 2;
        kit.trail(S.xA - Math.sign(vx) * S.rA, cy, vx, 0, COL_A_HI, 0.28);
        kit.trail(S.xB - Math.sign(vx) * S.rB, cy, vx, 0, COL_B_HI, 0.28);
      }

      // Charge sparks crackling around charged pucks
      if (S.chargeA > 0.1 && Math.random() < S.chargeA * 0.8) {
        const a = Math.random() * Math.PI * 2;
        kit.emit(S.xA + Math.cos(a) * S.rA, cy + Math.sin(a) * S.rA * 0.6, 2, { kind: "spark", colors: [COL_A_HI, "#fdf6e2"], speed: 50, angle: a, spread: 0.8, life: 0.3, size: 0.24 * calm + 0.06 });
      }
      if (S.chargeB > 0.1 && Math.random() < S.chargeB * 0.8) {
        const a = Math.random() * Math.PI * 2;
        kit.emit(S.xB + Math.cos(a) * S.rB, cy + Math.sin(a) * S.rB * 0.6, 2, { kind: "spark", colors: [COL_B_HI, "#fdf6e2"], speed: 50, angle: a, spread: 0.8, life: 0.3, size: 0.24 * calm + 0.06 });
      }
      // Hover exhaust puffs
      if (Math.random() < 0.35) {
        kit.emit(S.xA, cy + S.rA * 0.6, 1, { kind: "glow", color: COL_A, speed: 18, angle: Math.PI / 2, spread: 1.4, life: 0.4, size: 0.18 });
        kit.emit(S.xB, cy + S.rB * 0.6, 1, { kind: "glow", color: COL_B, speed: 18, angle: Math.PI / 2, spread: 1.4, life: 0.4, size: 0.18 });
      }

      // Pylons + rim plasma heating towards the threatened edge
      pixi.pylons.forEach((s, i) => {
        s.alpha = 0.25 + 0.2 * Math.sin(time * 5 + PYLONS[i].a * 3) + S.ringOut * 0.5;
      });
      const dir = posSpring.value >= 0 ? 1 : -1;
      for (const r of pixi.rim) {
        const near = Math.max(0, r.cos * dir);
        r.s.alpha = 0.12 + near * near * S.edgeHeat * 0.7 * calm + S.ringOut * 0.6;
        r.s.scale.set(0.3 + near * S.edgeHeat * 0.25);
      }

      // Clash shockwave + ripple fired from the latest slam
      if (S.pendingSlam) {
        S.pendingSlam = false;
        kit.shockwave(seamX, cy, { color: "#fad02c", radius: 70, life: 0.5, ripple: true });
        kit.shockwave(seamX, cy, { color: PLASMA, radius: 110, life: 0.8, alpha: 0.6 * calm + 0.2 });
        kit.emit(seamX, cy, 40, { kind: "streak", colors: ["#fad02c", "#fdf6e2", COL_A, COL_B], speed: 220, life: 0.45, size: 0.3, stretch: 0.012 });
        kit.emit(seamX, cy, 24, { kind: "spark", colors: ["#fdf6e2", "#fad02c"], speed: 160, angle: -Math.PI / 2, spread: Math.PI, gravity: 220, life: 0.6, size: 0.28 });
      }

      // Ring-out plasma eruption at the breached edge
      if (S.pendingEruption) {
        S.pendingEruption = false;
        const ex = RING_CX + S.ringOutSide * RING_RX;
        const k = 0.45 + calm * 0.55;
        kit.shockwave(ex, RING_CY, { color: PLASMA, radius: 120, life: 0.9, ripple: true });
        kit.shockwave(ex, RING_CY, { color: "#ff8ec4", radius: 70, life: 0.6 });
        kit.shockwave(RING_CX, RING_CY, { color: PLASMA, radius: 160, life: 1.1, alpha: 0.5 });
        kit.emit(ex, RING_CY, Math.round(70 * k), { kind: "glow", colors: [PLASMA, "#ff8ec4", "#fad02c"], speed: 180, angle: -Math.PI / 2, spread: Math.PI * 0.8, gravity: 160, life: 1.1, size: 0.45 });
        kit.emit(ex, RING_CY, Math.round(40 * k), { kind: "shard", colors: ["#5d6aa2", "#cfd8ea", "#ff8ec4"], speed: 200, angle: -Math.PI / 2 - S.ringOutSide * 0.4, spread: Math.PI * 0.7, gravity: 320, life: 1.2, size: 0.4, spin: 14 });
        kit.emit(ex, RING_CY, Math.round(30 * k), { kind: "streak", colors: [PLASMA, "#fdf6e2"], speed: 260, life: 0.5, size: 0.3, stretch: 0.012 });
      }
      if (S.ringOut > 0.3 && Math.random() < S.ringOut * 0.6) {
        const ex = RING_CX + S.ringOutSide * RING_RX;
        kit.emit(ex, RING_CY + (Math.random() - 0.5) * 20, 2, { kind: "glow", colors: [PLASMA, "#ff8ec4"], speed: 70, angle: -Math.PI / 2, spread: 0.6, life: 0.7, size: 0.3 * calm + 0.1 });
      }
    },

    onEventPixi(ev, kit) {
      const calm = 1 - (kit.calm || 0);
      if (ev.type === "sumo_slam") {
        const x = RING_CX + S.off;
        kit.shockwave(x, puckCenterY(), { color: "#fdf2c4", radius: 50, life: 0.35 });
        kit.emit(x, puckCenterY(), Math.round(20 * calm) + 6, { kind: "glow", colors: ["#fad02c", COL_A, COL_B], speed: 120, life: 0.6, size: 0.35 });
      } else if (ev.type === "sumo_charge") {
        const isB = ev.team === "B";
        const x = isB ? S.xB : S.xA;
        const col = isB ? COL_B_HI : COL_A_HI;
        kit.shockwave(x, puckCenterY(), { color: col, radius: 40, life: 0.45 });
        for (let k = 0; k < 10; k += 1) {
          const a = (k / 10) * Math.PI * 2;
          kit.emit(x + Math.cos(a) * 26, puckCenterY() + Math.sin(a) * 16, 1, { kind: "spark", color: col, speed: 40, angle: a + Math.PI, spread: 0.2, life: 0.4, size: 0.26 });
        }
      } else if (ev.type === "sumo_vent") {
        const isB = ev.team === "B";
        const x = isB ? S.xB : S.xA;
        kit.emit(x, puckCenterY() + 6, 16, { kind: "glow", colors: ["#6a7ab8", "#9bf8ff"], speed: 50, angle: -Math.PI / 2, spread: 1.2, life: 0.9, size: 0.4, alpha: 0.5 });
      }
    },

    disposePixi() {
      pixi.kit = null;
      pixi.haloA = null;
      pixi.haloB = null;
      pixi.jetA = null;
      pixi.jetB = null;
      pixi.seam = null;
      pixi.pylons = null;
      pixi.rim = null;
    }
  };
}
