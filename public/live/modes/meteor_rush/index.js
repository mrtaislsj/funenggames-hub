// Mode 42: Meteor Rush — GPU-Accelerated Self-Paced Starship Fleet & Crystal Gem Reflex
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
  hexAlpha
} from "../../live-stage.js?v=7";

function clampNum(val, lo, hi, fallback) {
  const n = Number(val);
  return Number.isFinite(n) ? Math.max(lo, Math.min(hi, n)) : fallback;
}

const MAX_SHIPS = 5;
const GEM_COUNT = 5;
const MAX_METEORS = 4;
const DECK_Y = 204;
const SHIP_COLS = ["#fad02c", "#14c2e8", "#5be0a6", "#c56bff", "#ff9b42"];
const GEM_COLS = ["#5be0a6", "#fad02c"];

export function createMode() {
  // ---------- Pre-computed static geometry ----------
  // Irregular rock silhouettes (unit radius) reused by debris and meteors.
  const ROCKS = [];
  for (let s = 0; s < 3; s += 1) {
    const pts = [];
    const verts = 7 + s;
    for (let v = 0; v < verts; v += 1) {
      const a = (v / verts) * Math.PI * 2;
      const r = 0.72 + (((v * 37 + s * 11) % 10) / 10) * 0.32;
      pts.push(Math.cos(a) * r, Math.sin(a) * r);
    }
    ROCKS.push(pts);
  }
  const DEBRIS = [];
  for (let i = 0; i < 9; i += 1) {
    DEBRIS.push({
      x0: (i * 61) % 480,
      y: 30 + ((i * 47) % 140),
      speed: 6 + (i % 4) * 3.5,
      size: 2.4 + (i % 3) * 1.6,
      shape: i % 3,
      spin: (i % 2 ? 1 : -1) * (0.4 + (i % 5) * 0.2),
      bob: i * 1.3
    });
  }
  const SATS = [
    { x0: 120, y: 44, speed: 9, scale: 1, phase: 0 },
    { x0: 390, y: 120, speed: 5, scale: 0.7, phase: 2.2 }
  ];
  const CRATERS = [
    { x: 92, y: 222, r: 10 },
    { x: 210, y: 232, r: 7 },
    { x: 318, y: 219, r: 8 },
    { x: 430, y: 230, r: 11 }
  ];
  const STARS = [];
  for (let s = 0; s < 32; s += 1) STARS.push({ m: s * 67, y: (s * 37) % 210, c: s % 3 === 0 ? "#9bf8ff" : "#eef8fc", tw: s * 0.9 });
  const LANE_CLAMPS = 5;
  const RUNWAY = 12;

  // ---------- Shared simulation state ----------
  const SHIPS = [];
  for (let i = 0; i < MAX_SHIPS; i += 1) SHIPS.push({ x: 64, y: 72 + i * 32, tx: 64, vx: 0, col: SHIP_COLS[i], boost: 0, on: false });
  const GEMS = [];
  for (let g = 0; g < GEM_COUNT; g += 1) GEMS.push({ x: 300, y: 60, col: GEM_COLS[g % 2], flash: 0 });
  const METEORS = [];
  for (let m = 0; m < MAX_METEORS; m += 1) METEORS.push({ on: false, _hit: false, x: 0, y: 0, vx: 0, vy: 0, r: 5, rot: 0, vrot: 0, shape: 0 });
  const S = { n: 2, calm: 0, boost: 0, gemFlash: 0 };
  const pixi = {};

  function shipIndexFor(loginId) {
    const lk = String(loginId || "").toLowerCase();
    return lk ? lk : null;
  }

  function drawRock(ctx, pts, x, y, r, rot, base, lit) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rot);
    ctx.fillStyle = base;
    ctx.beginPath();
    ctx.moveTo(pts[0] * r, pts[1] * r);
    for (let k = 2; k < pts.length; k += 2) ctx.lineTo(pts[k] * r, pts[k + 1] * r);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = lit;
    ctx.beginPath();
    ctx.moveTo(pts[0] * r, pts[1] * r);
    ctx.lineTo(pts[2] * r, pts[3] * r);
    ctx.lineTo(pts[4] * r, pts[5] * r);
    ctx.lineTo(0, 0);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "rgba(13, 11, 28, 0.45)";
    ctx.beginPath();
    ctx.arc(-r * 0.25, r * 0.2, r * 0.22, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawSatellite(ctx, glowCtx, x, y, sc, rot, time, phase) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rot);
    ctx.scale(sc, sc);
    // Solar wings
    for (const dir of [-1, 1]) {
      const px = dir < 0 ? -26 : 8;
      const g = ctx.createLinearGradient(px, -5, px + 18, 5);
      g.addColorStop(0, "#1c3c8a");
      g.addColorStop(0.5, "#3d6fd0");
      g.addColorStop(1, "#14286a");
      ctx.fillStyle = g;
      ctx.fillRect(px, -5, 18, 10);
      ctx.strokeStyle = "rgba(155, 248, 255, 0.35)";
      ctx.lineWidth = 0.5;
      for (let k = 1; k < 4; k += 1) {
        ctx.beginPath();
        ctx.moveTo(px + k * 4.5, -5);
        ctx.lineTo(px + k * 4.5, 5);
        ctx.stroke();
      }
      ctx.fillStyle = "#5a6288";
      ctx.fillRect(dir < 0 ? -8 : 6, -0.8, 2, 1.6);
    }
    // Bus body with foil wrap
    ctx.fillStyle = "#c9a14a";
    ctx.fillRect(-6, -6, 12, 12);
    ctx.fillStyle = "#e8c876";
    ctx.fillRect(-6, -6, 12, 3);
    ctx.fillStyle = "#7a5a24";
    ctx.fillRect(-6, 3, 12, 3);
    // Dish antenna
    ctx.strokeStyle = "#d8dcef";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(0, -6);
    ctx.lineTo(0, -11);
    ctx.stroke();
    ctx.fillStyle = "#b8bed8";
    ctx.beginPath();
    ctx.ellipse(0, -12, 4.5, 1.8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    const blink = Math.sin(time * 4 + phase) > 0.75;
    ctx.fillStyle = blink ? "#f02e7e" : "#5a1a3a";
    ctx.fillRect(x - 1, y + 6 * sc, 2, 2);
    if (blink && glowCtx) {
      glowCtx.fillStyle = "rgba(240, 46, 126, 0.7)";
      glowCtx.beginPath();
      glowCtx.arc(x, y + 7 * sc, 5, 0, Math.PI * 2);
      glowCtx.fill();
    }
  }

  function drawShip(ctx, glowCtx, sh, time, idx) {
    const { x, y, col } = sh;
    const flame = 12 + Math.sin(time * 22 + idx) * 3 + sh.boost * 12;
    // Engine plume
    const fg = ctx.createLinearGradient(x - 10 - flame, y, x - 8, y);
    fg.addColorStop(0, "rgba(20, 194, 232, 0)");
    fg.addColorStop(0.6, "rgba(155, 248, 255, 0.75)");
    fg.addColorStop(1, "#fdf6e2");
    ctx.fillStyle = fg;
    ctx.beginPath();
    ctx.moveTo(x - 8, y - 2.6);
    ctx.lineTo(x - 10 - flame, y);
    ctx.lineTo(x - 8, y + 2.6);
    ctx.closePath();
    ctx.fill();
    // Rear fins
    ctx.fillStyle = "#3a4478";
    ctx.beginPath();
    ctx.moveTo(x - 4, y - 3);
    ctx.lineTo(x - 11, y - 10);
    ctx.lineTo(x - 7, y - 3);
    ctx.closePath();
    ctx.moveTo(x - 4, y + 3);
    ctx.lineTo(x - 11, y + 10);
    ctx.lineTo(x - 7, y + 3);
    ctx.closePath();
    ctx.fill();
    // Hull with top-lit gradient
    const hg = ctx.createLinearGradient(x, y - 8, x, y + 8);
    hg.addColorStop(0, "#fdf6e2");
    hg.addColorStop(0.5, "#c8d6ec");
    hg.addColorStop(1, "#5d6d96");
    ctx.fillStyle = hg;
    ctx.strokeStyle = col;
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.moveTo(x + 14, y);
    ctx.lineTo(x - 10, y - 8);
    ctx.lineTo(x - 6, y);
    ctx.lineTo(x - 10, y + 8);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Team stripe + cockpit glass
    ctx.fillStyle = col;
    ctx.fillRect(x - 5, y - 0.8, 10, 1.6);
    ctx.fillStyle = "#14c2e8";
    ctx.beginPath();
    ctx.ellipse(x + 4, y - 1.6, 3.6, 1.8, -0.15, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "rgba(253, 246, 226, 0.8)";
    ctx.fillRect(x + 3, y - 2.6, 2, 0.8);
    if (glowCtx) {
      glowCtx.fillStyle = "rgba(20, 194, 232, 0.45)";
      glowCtx.beginPath();
      glowCtx.arc(x - 12, y, 10 + sh.boost * 6, 0, Math.PI * 2);
      glowCtx.fill();
    }
  }

  function drawGem(ctx, glowCtx, gm, time, idx) {
    const { x, y, col } = gm;
    const tw = 0.5 + 0.5 * Math.sin(time * 5 + idx * 1.7);
    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.moveTo(x, y - 7);
    ctx.lineTo(x + 6, y);
    ctx.lineTo(x, y + 7);
    ctx.lineTo(x - 6, y);
    ctx.closePath();
    ctx.fill();
    // Facets: lit upper-left, shaded lower-right
    ctx.fillStyle = "rgba(253, 246, 226, 0.55)";
    ctx.beginPath();
    ctx.moveTo(x, y - 7);
    ctx.lineTo(x - 6, y);
    ctx.lineTo(x, y - 1);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "rgba(13, 11, 40, 0.35)";
    ctx.beginPath();
    ctx.moveTo(x, y + 7);
    ctx.lineTo(x + 6, y);
    ctx.lineTo(x, y + 1);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = `rgba(253, 246, 226, ${(0.4 + tw * 0.6).toFixed(3)})`;
    ctx.fillRect(x - 2.4, y - 3.4, 1.4, 1.4);
    if (glowCtx) {
      glowCtx.fillStyle = hexAlpha(col, 0.3 + tw * 0.3 + gm.flash * 0.4);
      glowCtx.beginPath();
      glowCtx.arc(x, y, 9 + gm.flash * 8, 0, Math.PI * 2);
      glowCtx.fill();
    }
  }

  function spawnMeteor() {
    for (const m of METEORS) {
      if (m.on) continue;
      m.on = true;
      m.x = 300 + Math.random() * 200;
      m.y = -12;
      const sp = 70 + Math.random() * 60;
      m.vx = -sp * 0.8;
      m.vy = sp * 0.6;
      m.r = 3.5 + Math.random() * 4;
      m.rot = Math.random() * 6.28;
      m.vrot = (Math.random() - 0.5) * 4;
      m.shape = Math.floor(Math.random() * 3);
      m._hit = false;
      return;
    }
  }

  return {
    id: "meteor_rush",
    name: "Meteor Rush",
    engine: "ENGINE_B_PIXI_GPU2D",
    fallbackEngine: "ENGINE_E_CANVAS_ART",
    pipeline: "NEON_HYPER_ARCADE",
    readabilitySurface: "dark-frosted",
    primary: "#14c2e8",
    accent: "#5be0a6",

    onEventGpu2D(ev, gpuOverlay) {
      gpuOverlay.burstNormalized(0.66, 0.46, ev.type === "gem_collected" ? 84 : 46, {
        colors: ["#5be0a6", "#fad02c", "#14c2e8", "#eef8fc"],
        speed: 0.52,
        size: 13
      });
    },

    onEvent(ev, stage) {
      if (ev.type === "starship_fuel" || ev.type === "gem_collected") {
        triggerMaterialFoley("glass_chime");
        stage?.audio?.play?.(ev.type === "gem_collected" ? "gem_snatch" : "thruster_whoosh");
        if (ev.type === "gem_collected") {
          if ((Number(ev.gems) || 0) >= 6) stage?.audio?.play?.("turbo_sweep");
          S.gemFlash = 1;
          GEMS[Math.floor(Math.random() * GEM_COUNT)].flash = 1;
        } else {
          S.boost = 1;
        }
      }
    },
    step({ dt, vfx, W, H, time, players, modeState, stage, isPreview }) {
      S.calm = Math.max(0, Math.min(1, stage?.revealCalm || 0));
      if (Math.random() < dt * 10 * (1 - S.calm * 0.8)) vfx.spawnSpeedLines(W, H, -1, 1, "#14c2e8");
      S.boost = Math.max(0, S.boost - dt * 1.6);
      S.gemFlash = Math.max(0, S.gemFlash - dt * 2);

      const fuelMap = modeState.fuel_by_player || {};
      const n = players.length ? Math.min(MAX_SHIPS, players.length) : 2;
      S.n = n;
      for (let i = 0; i < MAX_SHIPS; i += 1) {
        const sh = SHIPS[i];
        sh.on = i < n;
        if (!sh.on) continue;
        const lk = players.length ? shipIndexFor(players[i].login_id) : null;
        const fuel = clampNum(lk ? fuelMap[lk] : undefined, 0, 200, 75 - i * 18);
        sh.tx = 64 + Math.min(180, fuel * 0.9);
        const nx = sh.x + (sh.tx - sh.x) * Math.min(1, dt * 4);
        sh.vx = dt > 0 ? (nx - sh.x) / dt : 0;
        sh.x = nx;
        sh.y = 72 + i * 32 + Math.sin(time * 4 + i) * 3;
        sh.boost = Math.max(S.boost, Math.min(1, Math.abs(sh.vx) / 60));
      }
      for (let g = 0; g < GEM_COUNT; g += 1) {
        const gm = GEMS[g];
        gm.x = 290 + ((((g * 44 - time * 38) % 160) + 160) % 160);
        gm.y = 58 + g * 32 + Math.sin(time * 3 + g) * 6;
        gm.flash = Math.max(0, gm.flash - dt * 2.2);
      }
      if (Math.random() < dt * (isPreview ? 1.6 : 0.9)) spawnMeteor();
      for (const m of METEORS) {
        if (!m.on) continue;
        m.x += m.vx * dt;
        m.y += m.vy * dt;
        m.rot += m.vrot * dt;
        if (m.x < -20 || m.y > DECK_Y - 4) {
          if (m.y > DECK_Y - 4 && m.x > 0 && !isPreview) {
            vfx.burstSmoke?.(m.x, DECK_Y, 3);
            vfx.burstSparks(m.x, DECK_Y, 5, { color: "#ff9b42", speed: 70, maxLife: 0.3 });
          }
          m.on = false;
        }
      }
    },
    renderLayer0({ ctx, W, H, tension, time }) {
      drawNativePipelineDome(ctx, W, H, "NEON_HYPER_ARCADE", ["#090a1e", "#11133b", "#241b5c"], tension, time);
    },
    // L1: Parallax starfield, nebula veil and a ringed gas giant on the far horizon.
    renderLayer1({ ctx, W, time, isPreview }) {
      if (!isPreview) {
        const ng = ctx.createRadialGradient(120, 70, 4, 120, 70, 120);
        ng.addColorStop(0, "rgba(197, 107, 255, 0.16)");
        ng.addColorStop(1, "rgba(197, 107, 255, 0)");
        ctx.fillStyle = ng;
        ctx.fillRect(0, 0, 260, 190);
      }
      for (const st of STARS) {
        const sx = (((st.m - time * 55) % W) + W) % W;
        ctx.globalAlpha = 0.6 + 0.4 * Math.sin(time * 3 + st.tw);
        ctx.fillStyle = st.c;
        ctx.fillRect(sx, st.y, 2, 1.5);
      }
      ctx.globalAlpha = 1;
      // Gas giant with terminator shading and tilted ring
      const px = 398;
      const py = 58;
      ctx.strokeStyle = "rgba(250, 208, 44, 0.35)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(px, py, 44, 9, -0.25, Math.PI, Math.PI * 2);
      ctx.stroke();
      const pg = ctx.createRadialGradient(px - 9, py - 9, 3, px, py, 26);
      pg.addColorStop(0, "#f4a0c8");
      pg.addColorStop(0.55, "#9a3e8e");
      pg.addColorStop(1, "#2a1450");
      ctx.fillStyle = pg;
      ctx.beginPath();
      ctx.arc(px, py, 26, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "rgba(42, 20, 80, 0.45)";
      ctx.lineWidth = 2.5;
      for (const by of [-10, -2, 7]) {
        ctx.beginPath();
        ctx.ellipse(px, py + by, 24, 2.2, -0.25, 0, Math.PI);
        ctx.stroke();
      }
      ctx.strokeStyle = "rgba(250, 208, 44, 0.55)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(px, py, 44, 9, -0.25, 0, Math.PI);
      ctx.stroke();
    },
    renderLayer2({ ctx, W, H, time }) {
      drawHolographicGrid(ctx, null, W, H, 198, time, "#f02e7e", 28);
      // Distant orbital station silhouette on the horizon line
      ctx.fillStyle = "#1a1846";
      ctx.fillRect(330, 176, 60, 6);
      ctx.fillRect(352, 164, 16, 18);
      ctx.fillRect(357, 150, 6, 14);
      ctx.beginPath();
      ctx.arc(360, 182, 22, Math.PI, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = Math.sin(time * 3) > 0 ? "#fad02c" : "#5a4a1a";
      ctx.fillRect(359, 148, 2, 2);
      ctx.fillStyle = "rgba(20, 194, 232, 0.6)";
      for (let w = 0; w < 6; w += 1) ctx.fillRect(334 + w * 9, 178, 4, 1.4);
    },
    renderLayer3({ ctx, glowCtx, H }) {
      drawSmoothVolumetricCone(ctx, glowCtx, 460, 110, 40, H, 24, 150, "#14c2e8", 0.11);
    },
    // L4: Tumbling orbital debris and drifting comm satellites.
    renderLayer4({ ctx, glowCtx, W, time, isPreview }) {
      for (const d of DEBRIS) {
        const x = (((d.x0 - time * d.speed) % (W + 30)) + W + 30) % (W + 30) - 15;
        const y = d.y + Math.sin(time * 0.6 + d.bob) * 3;
        drawRock(ctx, ROCKS[d.shape], x, y, d.size, time * d.spin, "#3a3360", "#6a5e94");
      }
      for (const s of SATS) {
        const x = (((s.x0 - time * s.speed) % (W + 80)) + W + 80) % (W + 80) - 40;
        const y = s.y + Math.sin(time * 0.5 + s.phase) * 4;
        drawSatellite(ctx, isPreview ? null : glowCtx, x, y, s.scale, Math.sin(time * 0.3 + s.phase) * 0.35, time, s.phase);
      }
    },
    // L5: Launch gantry with per-lane docking clamps and a riveted shield deck.
    renderLayer5({ ctx, glowCtx, W, H, time }) {
      // Deck plate with perspective seams
      const dg = ctx.createLinearGradient(0, DECK_Y, 0, H);
      dg.addColorStop(0, "#2a3266");
      dg.addColorStop(0.3, "#1a1f48");
      dg.addColorStop(1, "#0d0f2a");
      ctx.fillStyle = dg;
      ctx.fillRect(0, DECK_Y, W, H - DECK_Y);
      ctx.strokeStyle = "rgba(155, 248, 255, 0.12)";
      ctx.lineWidth = 1;
      for (let k = -6; k <= 6; k += 1) {
        ctx.beginPath();
        ctx.moveTo(240 + k * 30, DECK_Y);
        ctx.lineTo(240 + k * 78, H);
        ctx.stroke();
      }
      for (const hy of [214, 228, 248]) {
        ctx.beginPath();
        ctx.moveTo(0, hy);
        ctx.lineTo(W, hy);
        ctx.stroke();
      }
      // Scorched launch craters with lit rims
      for (const c of CRATERS) {
        ctx.fillStyle = "rgba(13, 11, 28, 0.6)";
        ctx.beginPath();
        ctx.ellipse(c.x, c.y, c.r, c.r * 0.3, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = "rgba(255, 155, 66, 0.35)";
        ctx.beginPath();
        ctx.ellipse(c.x, c.y + 0.6, c.r, c.r * 0.3, 0, 0.1, Math.PI - 0.1);
        ctx.stroke();
      }
      // Shield emitter lip with hex cells
      ctx.fillStyle = "#14c2e8";
      ctx.fillRect(0, DECK_Y - 1, W, 1.6);
      ctx.strokeStyle = "rgba(20, 194, 232, 0.3)";
      for (let hx = 6; hx < W; hx += 14) {
        ctx.beginPath();
        ctx.moveTo(hx - 5, DECK_Y - 3);
        ctx.lineTo(hx, DECK_Y - 6);
        ctx.lineTo(hx + 5, DECK_Y - 3);
        ctx.stroke();
      }
      if (glowCtx) {
        glowCtx.fillStyle = `rgba(20, 194, 232, ${(0.3 + 0.15 * Math.sin(time * 2)).toFixed(3)})`;
        glowCtx.fillRect(0, DECK_Y - 3, W, 5);
      }
      // Chasing runway lights
      const chase = Math.floor(time * 10);
      for (let i = 0; i < RUNWAY; i += 1) {
        const lit = (i + chase) % 4 === 0;
        const rx = 40 + i * 36;
        ctx.fillStyle = lit ? "#5be0a6" : "#1e4a42";
        ctx.fillRect(rx - 2, DECK_Y + 4, 4, 2);
        if (lit && glowCtx) {
          glowCtx.fillStyle = "rgba(91, 224, 166, 0.6)";
          glowCtx.beginPath();
          glowCtx.arc(rx, DECK_Y + 5, 6, 0, Math.PI * 2);
          glowCtx.fill();
        }
      }
      // Launch gantry tower
      drawTexturedBevelPanel(ctx, 18, 54, 24, DECK_Y - 54, {
        baseColor: "#1f2550",
        litColor: "#3a4588",
        textureId: "brushed_metal",
        textureAlpha: 0.3,
        radius: 3,
        rivets: true
      });
      ctx.strokeStyle = "#2c346a";
      ctx.lineWidth = 1;
      for (let gy = 60; gy < DECK_Y - 10; gy += 16) {
        ctx.beginPath();
        ctx.moveTo(20, gy);
        ctx.lineTo(40, gy + 16);
        ctx.moveTo(40, gy);
        ctx.lineTo(20, gy + 16);
        ctx.stroke();
      }
      for (let i = 0; i < LANE_CLAMPS; i += 1) {
        const ly = 72 + i * 32;
        const active = i < S.n;
        const sh = SHIPS[i];
        const open = active ? Math.min(1, (sh.x - 64) / 30) : 0;
        ctx.fillStyle = "#3a4478";
        ctx.fillRect(42, ly - 2, 10 + (1 - open) * 8, 4);
        ctx.fillStyle = active ? sh.col : "#2a2f55";
        ctx.fillRect(40, ly - 3.5, 3, 7);
        if (active && glowCtx) {
          glowCtx.fillStyle = hexAlpha(sh.col, 0.45);
          glowCtx.fillRect(38, ly - 5, 7, 10);
        }
      }
    },
    // L6: Polished deck reflections of hulls/gems/engines, ship shadows, crater specular.
    renderLayer6({ ctx, time, drawScanlineReflection }) {
      drawScanlineReflection(DECK_Y + 1, 34, 0.3, 1.4, (rCtx) => {
        for (let i = 0; i < S.n; i += 1) {
          const sh = SHIPS[i];
          const ry = DECK_Y - 4 - (4 - i) * 3;
          rCtx.fillStyle = "#c8d6ec";
          rCtx.beginPath();
          rCtx.moveTo(sh.x + 14, ry);
          rCtx.lineTo(sh.x - 10, ry - 5);
          rCtx.lineTo(sh.x - 10, ry + 5);
          rCtx.closePath();
          rCtx.fill();
          rCtx.fillStyle = "rgba(155, 248, 255, 0.85)";
          rCtx.fillRect(sh.x - 30, ry - 1.5, 20, 3);
        }
        for (let g = 0; g < GEM_COUNT; g += 1) {
          rCtx.fillStyle = GEMS[g].col;
          rCtx.fillRect(GEMS[g].x - 3, DECK_Y - 10 - g * 2, 6, 6);
        }
        rCtx.fillStyle = "#c56bff";
        rCtx.fillRect(330, DECK_Y - 8, 60, 6);
      });
      // Soft ship shadows on the deck (fainter for higher lanes)
      for (let i = 0; i < S.n; i += 1) {
        const sh = SHIPS[i];
        const k = (sh.y - 60) / 150;
        ctx.fillStyle = `rgba(8, 6, 24, ${(0.12 + k * 0.3).toFixed(3)})`;
        ctx.beginPath();
        ctx.ellipse(sh.x, DECK_Y + 8 + k * 10, 10 + k * 8, 2 + k * 2, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      // Meteor shadows racing across the deck
      for (const m of METEORS) {
        if (!m.on) continue;
        const k = Math.max(0, m.y / DECK_Y);
        ctx.fillStyle = `rgba(8, 6, 24, ${(k * 0.35).toFixed(3)})`;
        ctx.beginPath();
        ctx.ellipse(m.x - (DECK_Y - m.y) * 0.3, DECK_Y + 10, m.r * 1.4, m.r * 0.4, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      // Crater rim specular glints
      for (let c = 0; c < CRATERS.length; c += 1) {
        const cr = CRATERS[c];
        const a = 0.15 + 0.15 * Math.sin(time * 2 + c);
        ctx.fillStyle = `rgba(253, 246, 226, ${a.toFixed(3)})`;
        ctx.fillRect(cr.x - cr.r * 0.5, cr.y - cr.r * 0.3, cr.r * 0.6, 0.8);
      }
    },
    renderLayer7({ ctx, glowCtx, time }) {
      // Incoming meteors with molten leading edge
      for (const m of METEORS) {
        if (!m.on) continue;
        const tg = ctx.createLinearGradient(m.x - m.vx * 0.25, m.y - m.vy * 0.25, m.x, m.y);
        tg.addColorStop(0, "rgba(255, 155, 66, 0)");
        tg.addColorStop(1, "rgba(255, 155, 66, 0.6)");
        ctx.strokeStyle = tg;
        ctx.lineWidth = m.r * 1.2;
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.moveTo(m.x - m.vx * 0.25, m.y - m.vy * 0.25);
        ctx.lineTo(m.x, m.y);
        ctx.stroke();
        ctx.lineCap = "butt";
        drawRock(ctx, ROCKS[m.shape], m.x, m.y, m.r, m.rot, "#4a2a3a", "#ff9b42");
        if (glowCtx) {
          glowCtx.fillStyle = "rgba(255, 155, 66, 0.5)";
          glowCtx.beginPath();
          glowCtx.arc(m.x, m.y, m.r * 2.2, 0, Math.PI * 2);
          glowCtx.fill();
        }
      }
      for (let g = 0; g < GEM_COUNT; g += 1) drawGem(ctx, glowCtx, GEMS[g], time, g);
      for (let i = 0; i < S.n; i += 1) drawShip(ctx, glowCtx, SHIPS[i], time, i);

      drawDiegeticBar(ctx, glowCtx, { x: 96, y: 242, w: 288, h: 13, ratio: 0.72, colorA: "#14c2e8", colorB: "#5be0a6", label: "STARSHIP BOOST", valueText: "3-STREAK GEM BURST" });
    },
    renderLayer8({ ctx, W, H, time }) {
      drawForegroundFrame(ctx, W, H, time, "girders");
    },
    renderLayer9({ setAmbient, addLight }) {
      setAmbient("#090a20", 0.24);
      addLight(180, 130, 120, "#14c2e8", 0.78, 0.05);
      addLight(398, 58, 60, "#f4a0c8", 0.35, 0.02);
      for (let i = 0; i < S.n; i += 1) addLight(SHIPS[i].x - 12, SHIPS[i].y, 26 + SHIPS[i].boost * 14, "#9bf8ff", 0.6, 0.1);
      for (const m of METEORS) if (m.on) addLight(m.x, m.y, 30, "#ff9b42", 0.6, 0.15);
      if (S.gemFlash > 0) addLight(370, 130, 70, "#5be0a6", S.gemFlash * 0.6 * (1 - S.calm * 0.7), 0);
    },

    // ===== ENGINE B GPU 2D LAYER (PixiJS v8) =====
    // Engine plumes, gem sparkles, meteor comets and satellite beacons mapped onto the canvas simulation.
    setupPixi(kit) {
      pixi.kit = kit;
      pixi.engines = SHIPS.map(() => kit.makeGlowSprite("#14c2e8", 0.45));
      pixi.engineCores = SHIPS.map(() => kit.makeGlowSprite("#fdf6e2", 0.16));
      pixi.gemGlows = GEMS.map((gm) => kit.makeGlowSprite(gm.col, 0.4));
      pixi.gemGlints = GEMS.map(() => kit.makeSprite("spark", "#fdf6e2", kit.layers?.glow));
      pixi.meteorGlows = METEORS.map(() => {
        const s = kit.makeGlowSprite("#ff9b42", 0.45);
        s.alpha = 0;
        return s;
      });
      pixi.satBeacons = SATS.map(() => kit.makeGlowSprite("#f02e7e", 0.3));
      pixi.planet = kit.makeGlowSprite("#c56bff", 1.6);
      pixi.planet.position.set(398, 58);
      pixi.shieldGlows = [];
      for (let i = 0; i < 8; i += 1) {
        const s = kit.makeGlowSprite("#14c2e8", 0.3);
        s.position.set(30 + i * 60, DECK_Y);
        pixi.shieldGlows.push(s);
      }
    },
    updatePixi(kit, { time, dt, revealCalm, players }) {
      if (!pixi.engines) return;
      pixi.players = players;
      const calm = revealCalm || 0;
      const dim = 1 - calm * 0.55;
      const vw = kit.W || 480;
      for (let i = 0; i < MAX_SHIPS; i += 1) {
        const sh = SHIPS[i];
        const e = pixi.engines[i];
        const c = pixi.engineCores[i];
        if (!sh.on) {
          e.alpha = 0;
          c.alpha = 0;
          continue;
        }
        const fl = 0.85 + Math.sin(time * 22 + i) * 0.15;
        e.position.set(sh.x - 13, sh.y);
        e.scale.set((0.38 + sh.boost * 0.25) * fl);
        e.alpha = 0.7 * dim;
        c.position.set(sh.x - 9, sh.y);
        c.alpha = 0.9 * dim;
        kit.trail(sh.x - 12, sh.y, -160 - sh.boost * 120, 0, i === 0 ? "#fad02c" : "#9bf8ff", 0.2 + sh.boost * 0.1);
        if (Math.random() < dt * (10 + sh.boost * 30) * dim) {
          kit.emit(sh.x - 14, sh.y, 1, { kind: "glow", colors: ["#14c2e8", "#9bf8ff"], speed: 70, angle: Math.PI, spread: 0.4, life: 0.4, size: 0.18 });
        }
      }
      for (let g = 0; g < GEM_COUNT; g += 1) {
        const gm = GEMS[g];
        const tw = 0.5 + 0.5 * Math.sin(time * 5 + g * 1.7);
        pixi.gemGlows[g].position.set(gm.x, gm.y);
        pixi.gemGlows[g].alpha = (0.3 + tw * 0.25 + gm.flash * 0.45) * dim;
        pixi.gemGlows[g].scale.set(0.3 + gm.flash * 0.4);
        const gl = pixi.gemGlints[g];
        gl.position.set(gm.x - 2, gm.y - 3);
        gl.rotation = time * 2 + g;
        gl.scale.set(0.1 + tw * 0.25);
        gl.alpha = tw * dim;
      }
      for (let m = 0; m < MAX_METEORS; m += 1) {
        const mt = METEORS[m];
        const s = pixi.meteorGlows[m];
        if (!mt.on) {
          s.alpha = 0;
          continue;
        }
        s.position.set(mt.x, mt.y);
        s.scale.set(mt.r * 0.08);
        s.alpha = 0.75 * dim;
        kit.trail(mt.x, mt.y, mt.vx, mt.vy, "#ff9b42", 0.32);
        if (Math.random() < 0.5) {
          kit.emit(mt.x, mt.y, 1, { kind: "glow", colors: ["#ff9b42", "#fad02c", "#6a5e94"], speed: 12, life: 0.6, size: 0.22, endSize: 0.35 });
        }
        if (mt.y > DECK_Y - 10 && !mt._hit) {
          mt._hit = true;
          kit.emit(mt.x, DECK_Y, 14, { kind: "shard", colors: ["#4a2a3a", "#ff9b42", "#6a5e94"], speed: 90, angle: -Math.PI / 2, spread: Math.PI * 0.8, gravity: 240, life: 0.7, size: 0.25, spin: 10 });
          kit.shockwave(mt.x, DECK_Y, { color: "#ff9b42", radius: 30, life: 0.4 });
        }
      }
      for (let i = 0; i < SATS.length; i += 1) {
        const st = SATS[i];
        const x = (((st.x0 - time * st.speed) % (vw + 80)) + vw + 80) % (vw + 80) - 40;
        const y = st.y + Math.sin(time * 0.5 + st.phase) * 4;
        pixi.satBeacons[i].position.set(x, y + 7 * st.scale);
        pixi.satBeacons[i].alpha = Math.sin(time * 4 + st.phase) > 0.75 ? 0.85 * dim : 0;
      }
      pixi.planet.alpha = 0.12 + 0.03 * Math.sin(time * 0.7);
      for (let i = 0; i < pixi.shieldGlows.length; i += 1) {
        pixi.shieldGlows[i].alpha = (0.12 + 0.18 * Math.max(0, Math.sin(time * 2 - i * 0.8))) * dim;
      }
    },
    onEventPixi(ev, kit) {
      if (ev.type === "gem_collected") {
        let gm = GEMS[0];
        for (const g of GEMS) if (g.flash > gm.flash) gm = g;
        kit.shockwave(gm.x, gm.y, { color: gm.col, radius: 54, life: 0.5 });
        kit.emit(gm.x, gm.y, 26, { kind: "shard", colors: ["#5be0a6", "#fad02c", "#eef8fc"], speed: 130, life: 0.7, size: 0.3, spin: 12 });
        kit.emit(gm.x, gm.y, 20, { kind: "spark", colors: ["#fdf6e2", gm.col], speed: 110, life: 0.45, size: 0.22, stretch: 0.01 });
      } else if (ev.type === "starship_fuel") {
        const lk = String(ev.login_id || "").toLowerCase();
        let idx = 0;
        const players = pixi.players;
        if (lk && Array.isArray(players)) {
          const found = players.findIndex((p) => String(p.login_id || "").toLowerCase() === lk);
          if (found >= 0 && found < MAX_SHIPS) idx = found;
        }
        const sh = SHIPS[idx];
        kit.shockwave(sh.x - 12, sh.y, { color: "#14c2e8", radius: 40, life: 0.45 });
        kit.emit(sh.x - 14, sh.y, 24, { kind: "streak", colors: ["#9bf8ff", "#14c2e8", "#fdf6e2"], speed: 220, angle: Math.PI, spread: 0.5, life: 0.4, size: 0.28, stretch: 0.015 });
      }
    },
    disposePixi() {
      pixi.kit = null;
      pixi.engines = null;
      pixi.engineCores = null;
      pixi.gemGlows = null;
      pixi.gemGlints = null;
      pixi.meteorGlows = null;
      pixi.satBeacons = null;
      pixi.planet = null;
      pixi.shieldGlows = null;
      pixi.players = null;
    }
  };
}
