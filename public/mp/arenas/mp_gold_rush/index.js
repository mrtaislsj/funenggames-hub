// Multiplayer Preset 3: Crystal Cavern Gold Rush (mp_gold_rush) — Dedicated GPU 2D Scene Module
// Primary Engine: ENGINE_B_PIXI_GPU2D (PixiJS v8 + Native WebGL2 Bioluminescent Gem Batcher)
// Fallback / Preview: ENGINE_E_CANVAS_ART (NEON_HYPER_ARCADE)
// Readability Surface: dark-frosted
// Deep indigo crystal cavern: twinkling geode ceiling, far cavern ridge with a glowing seep-fall, neon
// timber supports and dripping stalactites, ceiling-crack light shafts, swinging lanterns, gem moths and an
// ore-bucket cableway, chrome rail + caustic underground pool, faceted crystal clusters, pick-swinging
// miners, a jackpot nugget cart and holo chests that burst into gold showers (GPU spores, halos, coins).
// Strictly ZERO SVGs, ZERO Unicode emojis, and ZERO pure #000000/#FFFFFF shading.

import { createGoldRushArena } from "../arena-gold-rush.js?v=6";
import {
  drawArticulatedAvatar,
  drawCausticLiquid,
  drawForegroundFrame,
  drawNativePipelineDome,
  drawSmoothVolumetricCone,
  drawTexturedBevelPanel,
  hexAlpha,
  lerpHex
} from "../../../live/live-stage.js?v=7";

const GEM_COLORS = ["#c56bff", "#fad02c", "#14c2e8", "#5be0a6"];
const VEINS = [
  { fx: 0.1, col: "#c56bff", sc: 1.35 },
  { fx: 0.29, col: "#fad02c", sc: 1.4 },
  { fx: 0.72, col: "#14c2e8", sc: 1.15 },
  { fx: 0.88, col: "#5be0a6", sc: 1.35 }
];
const SHARDS = [
  [-7, 4, -10, -11, -4, -15, -1, 4],
  [-2, 5, -3, -18, 3, -21, 4, 5],
  [3, 4, 6, -12, 11, -8, 8, 4]
];
const GLINTS = Array.from({ length: 30 }, (_, i) => ({ fx: (i * 0.137) % 1, fy: ((i * 0.291) % 1) * 0.22, col: GEM_COLORS[i % 4], ph: i * 1.7 }));
const STALACTITES = Array.from({ length: 12 }, (_, i) => ({ fx: (i + 0.3) / 12, h: 18 + ((i * 19) % 30), w: 9 + (i % 3) * 3, drip: (i * 0.37) % 1 }));
const ORE_ROCKS = Array.from({ length: 7 }, (_, i) => ({ fx: 0.06 + i * 0.145, r: 5 + (i % 3) * 2, vein: i % 2 === 0 }));
const MOTHS = Array.from({ length: 5 }, (_, i) => ({ ph: i * 1.9, fx: 0.15 + i * 0.17, fy: 0.3 + (i % 2) * 0.08, col: GEM_COLORS[(i + 1) % 4] }));
const CHEST_FX = [0.24, 0.5, 0.76];

function drawCrystalCluster(ctx, glowCtx, cx, cy, sc, color, time) {
  const hi = lerpHex(color, "#fdf6e2", 0.5);
  const lo = lerpHex(color, "#110d2b", 0.48);
  const pulse = 1 + Math.sin(time * 4.2 + cx * 0.05) * 0.05;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(sc * pulse, sc * pulse);
  for (let i = 0; i < SHARDS.length; i += 1) {
    const p = SHARDS[i];
    const g = ctx.createLinearGradient(p[2], p[3], p[6], p[7]);
    g.addColorStop(0, hi);
    g.addColorStop(0.5, color);
    g.addColorStop(1, lo);
    ctx.fillStyle = g;
    ctx.strokeStyle = hi;
    ctx.lineWidth = 0.9;
    ctx.beginPath();
    ctx.moveTo(p[0], p[1]);
    ctx.lineTo(p[2], p[3]);
    ctx.lineTo(p[4], p[5]);
    ctx.lineTo(p[6], p[7]);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // inner facet rim highlight
    ctx.strokeStyle = hexAlpha("#fdf6e2", 0.5);
    ctx.beginPath();
    ctx.moveTo(p[2], p[3]);
    ctx.lineTo((p[0] + p[6]) * 0.5, (p[1] + p[7]) * 0.5);
    ctx.stroke();
  }
  ctx.restore();
  if (glowCtx) {
    glowCtx.fillStyle = hexAlpha(color, 0.42);
    glowCtx.beginPath();
    glowCtx.arc(cx, cy - 6 * sc, 16 * sc, 0, Math.PI * 2);
    glowCtx.fill();
  }
}

function drawNuggetCart(ctx, glowCtx, cx, cy, sc, time, heap) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(sc, sc);
  for (let n = -heap; n <= heap; n += 1) {
    ctx.fillStyle = n % 2 === 0 ? "#fad02c" : "#ffe885";
    ctx.beginPath();
    ctx.arc(n * 4.2, -8 + Math.abs(n) * 1.1, 4.2, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = "#c56bff";
  ctx.beginPath();
  ctx.moveTo(-2, -16);
  ctx.lineTo(2, -11);
  ctx.lineTo(-2, -7);
  ctx.lineTo(-6, -11);
  ctx.closePath();
  ctx.fill();
  drawTexturedBevelPanel(ctx, -16, -7, 32, 15, { baseColor: "#28365e", litColor: "#9bf8ff", textureId: "neon_circuit", radius: 3 });
  for (const wx of [-10, 10]) {
    ctx.save();
    ctx.translate(wx, 9);
    ctx.rotate(time * 5);
    ctx.fillStyle = "#4d618f";
    ctx.strokeStyle = "#fad02c";
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.arc(0, 0, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = "#9bf8ff";
    ctx.beginPath();
    ctx.moveTo(-3, 0);
    ctx.lineTo(3, 0);
    ctx.stroke();
    ctx.restore();
  }
  ctx.restore();
  if (glowCtx) {
    glowCtx.fillStyle = "rgba(250, 208, 44, 0.36)";
    glowCtx.beginPath();
    glowCtx.arc(cx, cy - 6 * sc, 18 * sc, 0, Math.PI * 2);
    glowCtx.fill();
  }
}

function drawHoloChest(ctx, glowCtx, cx, cy, sc, openK) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(sc, sc);
  drawTexturedBevelPanel(ctx, -13, -6, 26, 16, { baseColor: "#6b3e1e", litColor: "#fad02c", textureId: "oak_wood", radius: 3, rivets: false });
  ctx.fillStyle = "#c98a2c";
  ctx.fillRect(-13, 0, 26, 2);
  ctx.save();
  ctx.translate(0, -6);
  ctx.rotate(-openK * 0.7);
  drawTexturedBevelPanel(ctx, -14, -7, 28, 7, { baseColor: "#c98a2c", litColor: "#fdf6e2", radius: 3, rivets: false });
  ctx.restore();
  ctx.fillStyle = "#fad02c";
  ctx.fillRect(-2, -3, 4, 5);
  if (openK > 0.2) {
    ctx.fillStyle = hexAlpha("#fdf6e2", openK);
    ctx.fillRect(-10, -9, 20, 4);
  }
  ctx.restore();
  if (glowCtx) {
    glowCtx.fillStyle = hexAlpha("#fad02c", 0.28 + openK * 0.4);
    glowCtx.beginPath();
    glowCtx.arc(cx, cy, 18 * sc, 0, Math.PI * 2);
    glowCtx.fill();
  }
}

export function createMode() {
  const sim = {
    cartX: 240,
    cartVX: 0,
    cartY: 190,
    miners: 2,
    heap: 2,
    chestT: 0,
    chestOpenIdx: -1,
    chestOpenK: 0,
    chestDrop: 0,
    showChests: true,
    alarm: 0,
    lastEvtMs: null,
    swingSign: [1, 1, 1, 1, 1],
    strikeQueue: [],
    burstQueue: [],
    W: 480,
    H: 270
  };
  const pixi = {};

  function queueBurst(x, y, big) {
    if (sim.burstQueue.length < 4) sim.burstQueue.push({ x, y, big });
  }

  function minerPos(i, W, H) {
    if (i === 0) return { x: W * 0.2, y: H * 0.67, col: "#fad02c", sc: 1.55 };
    return { x: W * 0.82 - (i - 1) * 24, y: H * 0.68, col: "#14c2e8", sc: 1.25 };
  }

  function openChest(stage, idx, big) {
    const W = sim.W;
    const H = sim.H;
    sim.chestOpenIdx = idx;
    sim.chestOpenK = 0.01;
    const cx = W * CHEST_FX[idx];
    const cy = H * 0.43 + sim.chestDrop;
    queueBurst(cx, cy, big);
    const calm = 1 - Math.max(0, Math.min(1, stage?.revealCalm || 0));
    if (stage?.vfx && calm > 0.05) {
      stage.vfx.burstConfetti?.(cx, cy, Math.round((big ? 22 : 12) * calm));
      if (!stage.isPreview) stage.vfx.spawnCallout?.(cx, cy - 22, "GOLD!", { color: "#fff0a6" });
    }
    stage?.audio?.play?.("coin_cascade");
  }

  function handleEvent(ev, stage) {
    const type = String(ev?.type || ev?.kind || ev?.reward_kind || "");
    if (type === "minecart_steal" || type === "steal") {
      sim.alarm = 1.2;
      stage?.audio?.play?.("steal_alarm");
    } else if (type === "gold_shower" || type === "chest_opened" || type === "chest_burst" || type.startsWith("multiplier")) {
      sim.showChests = true;
      sim.chestT = 1.2;
      openChest(stage, Math.floor(Math.random() * 3), type === "gold_shower");
    }
  }

  function goldShower(kit, x, y, big = false, calm = 1) {
    const n = Math.round((big ? 60 : 34) * (0.35 + calm * 0.65));
    kit.emit(x, y, n, { kind: "square", colors: ["#fad02c", "#fff0a6", "#f2a93b"], speed: big ? 170 : 120, angle: -Math.PI / 2, spread: Math.PI * 0.8, gravity: 280, life: 1.1, size: 0.34, spin: 12 });
    kit.emit(x, y, Math.round(n * 0.5), { kind: "shard", colors: GEM_COLORS, speed: 110, gravity: 180, life: 0.9, size: 0.26, spin: 8 });
    kit.emit(x, y, Math.round(n * 0.4), { kind: "glow", colors: ["#fad02c", "#fdf2c4"], speed: 60, life: 0.7, size: 0.3 });
    kit.shockwave(x, y, { color: "#fad02c", radius: big ? 80 : 54, life: 0.55, ripple: big && calm > 0.5 });
  }

  return {
    id: "mp_gold_rush",
    name: "Crystal Cavern Gold Rush",
    engine: "ENGINE_B_PIXI_GPU2D",
    fallbackEngine: "ENGINE_E_CANVAS_ART",
    pipeline: "NEON_HYPER_ARCADE",
    readabilitySurface: "dark-frosted",
    primary: "#a855f7",
    accent: "#fad02c",

    onEvent(ev, stage) {
      handleEvent(ev, stage);
    },

    step(rc) {
      const { dt, time, W, H, modeState, players, stage, vfx, isPreview } = rc;
      sim.W = W;
      sim.H = H;
      const st = modeState || {};
      sim.miners = 1 + Math.min(4, Math.max(1, ((players || []).length || 3) - 1));
      const jackpot = Number(st.cavern_jackpot);
      sim.heap = Number.isFinite(jackpot) ? Math.max(1, Math.min(4, Math.round(jackpot / 400))) : 2 + Math.round(Math.sin(time * 0.5));

      const prevX = sim.cartX;
      sim.cartX = W * 0.5 + Math.sin(time * 1.4) * (W * 0.12);
      sim.cartVX = (sim.cartX - prevX) / Math.max(0.001, dt);
      sim.cartY = H * 0.68 + Math.abs(Math.sin(time * 9)) * 1.6;
      sim.alarm = Math.max(0, sim.alarm - dt);

      // Live recent_events drive chest bursts; otherwise a demo cycle keeps previews lively
      const evt = Array.isArray(st.recent_events) ? st.recent_events[0] : null;
      if (evt && evt.ms !== undefined) {
        if (sim.lastEvtMs !== null && evt.ms !== sim.lastEvtMs) handleEvent({ type: evt.kind || evt.reward_kind || "chest_opened" }, stage);
        sim.lastEvtMs = evt.ms;
      } else {
        sim.chestT += dt;
        if (sim.chestT > 5.2) {
          sim.chestT = 0;
          sim.chestOpenIdx = -1;
          sim.chestOpenK = 0;
        }
        if (sim.chestOpenIdx < 0 && sim.chestT > 2.6) openChest(stage, Math.floor(time * 7) % 3, Math.floor(time) % 3 === 0);
      }
      sim.showChests = true;
      sim.chestDrop = sim.chestT < 0.8 ? -110 * Math.pow(1 - sim.chestT / 0.8, 2) : 0;
      if (sim.chestOpenIdx >= 0) sim.chestOpenK = Math.min(1, sim.chestOpenK + dt * 4);

      // Miner pick strikes: detect swing zero-crossings
      const calm = 1 - Math.max(0, Math.min(1, stage?.revealCalm || 0));
      for (let i = 0; i < sim.miners; i += 1) {
        const s = Math.sin(time * 5.5 + i * 1.3);
        const sign = s >= 0 ? 1 : -1;
        if (sign < 0 && sim.swingSign[i] > 0) {
          const m = minerPos(i, W, H);
          const hx = m.x + (i === 0 ? 14 : -14);
          const hy = H * 0.7;
          if (sim.strikeQueue.length < 6) sim.strikeQueue.push({ x: hx, y: hy });
          if (!isPreview && calm > 0.2) vfx?.burstSparks?.(hx, hy, 4, { color: "#fae69e", speed: 70, maxLife: 0.25 });
        }
        sim.swingSign[i] = sign;
      }
    },

    // L0: indigo cavern dome + twinkling geode ceiling glints
    renderLayer0({ ctx, W, H, tension, time }) {
      drawNativePipelineDome(ctx, W, H, "NEON_HYPER_ARCADE", ["#09081c", "#18133d", "#2c1f63"], tension, time);
      for (let i = 0; i < GLINTS.length; i += 1) {
        const g = GLINTS[i];
        const tw = 0.5 + 0.5 * Math.sin(time * 2.6 + g.ph);
        ctx.fillStyle = hexAlpha(g.col, 0.25 + tw * 0.6);
        const x = g.fx * W;
        const y = g.fy * H + 4;
        ctx.beginPath();
        ctx.moveTo(x, y - 2 - tw);
        ctx.lineTo(x + 1.2, y);
        ctx.lineTo(x, y + 2 + tw);
        ctx.lineTo(x - 1.2, y);
        ctx.closePath();
        ctx.fill();
      }
    },

    // L1: far cavern ridge with glinting veins + glowing seep-fall
    renderLayer1({ ctx, glowCtx, W, H, time }) {
      const drift = Math.sin(time * 0.2) * 4;
      ctx.fillStyle = "#171338";
      ctx.beginPath();
      ctx.moveTo(0, H * 0.6);
      ctx.lineTo(W * 0.12, H * 0.44);
      ctx.lineTo(W * 0.24 + drift, H * 0.36);
      ctx.lineTo(W * 0.38, H * 0.47);
      ctx.lineTo(W * 0.52, H * 0.5);
      ctx.lineTo(W * 0.64, H * 0.4);
      ctx.lineTo(W * 0.78 - drift, H * 0.34);
      ctx.lineTo(W, H * 0.56);
      ctx.lineTo(W, H);
      ctx.lineTo(0, H);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = "#2e2766";
      ctx.lineWidth = 1;
      ctx.stroke();
      // Seep-fall of bioluminescent water
      const fx = W * 0.62;
      const grad = ctx.createLinearGradient(fx, H * 0.4, fx, H * 0.7);
      grad.addColorStop(0, "rgba(94, 200, 248, 0.05)");
      grad.addColorStop(1, "rgba(94, 200, 248, 0.45)");
      ctx.fillStyle = grad;
      ctx.fillRect(fx - 3, H * 0.4, 6, H * 0.3);
      ctx.fillStyle = "rgba(200, 240, 255, 0.5)";
      for (let i = 0; i < 4; i += 1) ctx.fillRect(fx - 2 + (i % 2) * 3, H * 0.4 + ((time * 40 + i * 20) % (H * 0.3)), 1, 6);
      if (glowCtx) {
        glowCtx.fillStyle = "rgba(94, 200, 248, 0.18)";
        glowCtx.fillRect(fx - 8, H * 0.42, 16, H * 0.28);
      }
      // distant vein glints along the ridge
      for (let i = 0; i < 6; i += 1) {
        ctx.fillStyle = hexAlpha(GEM_COLORS[i % 4], 0.4 + 0.3 * Math.sin(time * 3 + i));
        ctx.fillRect(W * (0.08 + i * 0.16), H * (0.5 + (i % 2) * 0.04), 2, 2);
      }
    },

    // L2: neon timber supports, cross beams, dripping stalactites
    renderLayer2({ ctx, W, H, time }) {
      for (const fx of [0.15, 0.48, 0.82]) {
        drawTexturedBevelPanel(ctx, W * fx - 12, 0, 24, H * 0.72, { baseColor: "#1d1942", litColor: "#3b3480", textureId: "neon_circuit", textureAlpha: 0.3, radius: 0, rivets: false });
      }
      drawTexturedBevelPanel(ctx, W * 0.15 - 14, H * 0.1, W * 0.33 + 28, 8, { baseColor: "#3b2a24", textureId: "oak_wood", radius: 1, rivets: true });
      drawTexturedBevelPanel(ctx, W * 0.48 - 14, H * 0.14, W * 0.34 + 28, 8, { baseColor: "#3b2a24", textureId: "oak_wood", radius: 1, rivets: true });
      for (let i = 0; i < STALACTITES.length; i += 1) {
        const s = STALACTITES[i];
        const sx = s.fx * W;
        const g = ctx.createLinearGradient(sx - s.w, 0, sx + s.w, 0);
        g.addColorStop(0, "#2c2560");
        g.addColorStop(0.5, "#221c4d");
        g.addColorStop(1, "#140f33");
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.moveTo(sx - s.w, 0);
        ctx.lineTo(sx + s.w, 0);
        ctx.lineTo(sx, s.h);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = "rgba(155, 248, 255, 0.25)";
        ctx.beginPath();
        ctx.moveTo(sx - s.w * 0.6, 0);
        ctx.lineTo(sx, s.h);
        ctx.stroke();
        const t = (time * 0.6 + s.drip) % 1;
        ctx.fillStyle = "rgba(140, 242, 255, 0.75)";
        ctx.fillRect(sx - 0.6, s.h + t * t * H * 0.5, 1.2, 2.4);
      }
    },

    // L3: ceiling-crack light shafts + crystal spores
    renderLayer3({ ctx, glowCtx, W, H, time, dt, vfx, isPreview }) {
      for (let i = 0; i < 3; i += 1) {
        const x = W * (0.3 + i * 0.22) + Math.sin(time * 0.4 + i) * 6;
        drawSmoothVolumetricCone(ctx, isPreview ? null : glowCtx, x, 0, x + 20, H * 0.72, 8, 54, i === 1 ? "#c56bff" : "#fad02c", 0.1);
      }
      if (Math.random() < dt * (isPreview ? 6 : 12)) vfx?.spawnWeather?.(W, H, "spores", 1);
    },

    // L4: swinging lanterns, gem moths, ore-bucket cableway, neon pick sign
    renderLayer4({ ctx, glowCtx, W, H, time }) {
      // Cableway with moving ore buckets
      const cy0 = H * 0.06;
      ctx.strokeStyle = "#5c6f9e";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(0, cy0);
      ctx.quadraticCurveTo(W * 0.5, cy0 + 14, W, cy0);
      ctx.stroke();
      for (let b = 0; b < 4; b += 1) {
        const u = ((time * 0.05 + b * 0.25) % 1);
        const bx = u * W;
        const by = cy0 + 4 * 14 * u * (1 - u) * 1;
        const sway = Math.sin(time * 2 + b) * 1.5;
        ctx.strokeStyle = "#3b4770";
        ctx.beginPath();
        ctx.moveTo(bx, by);
        ctx.lineTo(bx + sway, by + 6);
        ctx.stroke();
        ctx.fillStyle = "#4d3a2c";
        ctx.fillRect(bx + sway - 4, by + 6, 8, 5);
        ctx.fillStyle = b % 2 ? "#fad02c" : "#c56bff";
        ctx.fillRect(bx + sway - 3, by + 5, 6, 2);
      }
      // Swinging lanterns
      for (let l = 0; l < 3; l += 1) {
        const ax = W * (0.2 + l * 0.3);
        const lx = ax + Math.sin(time * 2.1 + l) * 6;
        const ly = H * 0.18;
        ctx.strokeStyle = "#5c6f9e";
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(ax, 0);
        ctx.lineTo(lx, ly);
        ctx.stroke();
        ctx.fillStyle = "#2b2f4f";
        ctx.fillRect(lx - 4, ly, 8, 2);
        ctx.fillStyle = "#fad02c";
        ctx.beginPath();
        ctx.arc(lx, ly + 6, 4.6, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#fff0a6";
        ctx.beginPath();
        ctx.arc(lx - 1, ly + 5, 1.6, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#2b2f4f";
        ctx.fillRect(lx - 3, ly + 10, 6, 2);
        if (glowCtx) {
          glowCtx.fillStyle = "rgba(255, 184, 77, 0.45)";
          glowCtx.beginPath();
          glowCtx.arc(lx, ly + 6, 14, 0, Math.PI * 2);
          glowCtx.fill();
        }
      }
      // Gem moths fluttering
      for (let i = 0; i < MOTHS.length; i += 1) {
        const m = MOTHS[i];
        const x = W * m.fx + Math.sin(time * 0.7 + m.ph) * 26;
        const y = H * m.fy + Math.sin(time * 1.9 + m.ph) * 10;
        const flap = Math.abs(Math.sin(time * 14 + m.ph)) * 3 + 0.6;
        ctx.fillStyle = hexAlpha(m.col, 0.85);
        ctx.beginPath();
        ctx.ellipse(x - 2, y, flap, 2.2, -0.5, 0, Math.PI * 2);
        ctx.ellipse(x + 2, y, flap, 2.2, 0.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#fdf6e2";
        ctx.fillRect(x - 0.5, y - 1.5, 1, 3);
      }
      // Neon crossed-pick sign on the centre support (pictogram, no text)
      const sx = W * 0.48;
      const sy = H * 0.3;
      const on = Math.sin(time * 5) > -0.6;
      ctx.strokeStyle = on ? "#fad02c" : "#5c4a20";
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(sx - 7, sy + 7);
      ctx.lineTo(sx + 7, sy - 7);
      ctx.moveTo(sx + 7, sy + 7);
      ctx.lineTo(sx - 7, sy - 7);
      ctx.moveTo(sx + 3, sy - 9);
      ctx.quadraticCurveTo(sx + 9, sy - 9, sx + 9, sy - 3);
      ctx.moveTo(sx - 3, sy - 9);
      ctx.quadraticCurveTo(sx - 9, sy - 9, sx - 9, sy - 3);
      ctx.stroke();
      if (on && glowCtx) {
        glowCtx.fillStyle = "rgba(250, 208, 44, 0.3)";
        glowCtx.beginPath();
        glowCtx.arc(sx, sy, 12, 0, Math.PI * 2);
        glowCtx.fill();
      }
    },

    // L5: mine floor, chrome rail with sleepers, ore rocks, caustic pool
    renderLayer5({ ctx, glowCtx, W, H, time }) {
      const floorY = H * 0.71;
      drawTexturedBevelPanel(ctx, 0, floorY, W, 28, { baseColor: "#212045", litColor: "#6372a6", textureId: "brushed_metal", textureAlpha: 0.18, radius: 0, rivets: false });
      ctx.fillStyle = "#3b2a24";
      for (let x = 6; x < W; x += 18) ctx.fillRect(x, floorY + 1, 8, 6);
      ctx.strokeStyle = sim.alarm > 0 && Math.floor(time * 10) % 2 === 0 ? "#ff5964" : "#9bf8ff";
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(0, floorY + 2);
      ctx.lineTo(W, floorY + 2);
      ctx.moveTo(0, floorY + 6);
      ctx.lineTo(W, floorY + 6);
      ctx.stroke();
      for (let i = 0; i < ORE_ROCKS.length; i += 1) {
        const r = ORE_ROCKS[i];
        const x = r.fx * W;
        const y = floorY + 18;
        ctx.fillStyle = "#2e2a52";
        ctx.beginPath();
        ctx.ellipse(x, y, r.r * 1.4, r.r, 0, Math.PI, 0);
        ctx.fill();
        ctx.fillStyle = "#4a4580";
        ctx.beginPath();
        ctx.ellipse(x - r.r * 0.4, y - r.r * 0.5, r.r * 0.6, r.r * 0.3, -0.3, 0, Math.PI * 2);
        ctx.fill();
        if (r.vein) {
          ctx.strokeStyle = "#fad02c";
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(x - r.r, y - 1);
          ctx.lineTo(x - 1, y - r.r * 0.7);
          ctx.lineTo(x + r.r * 0.8, y - 2);
          ctx.stroke();
        }
      }
      const poolY = H * 0.79;
      drawCausticLiquid(ctx, glowCtx, 0, poolY, W, H - poolY, 1, "#5ec8f8", "#182c59", time);
    },

    // L6: pool reflection + contact shadows
    renderLayer6({ ctx, W, H, time, drawScanlineReflection }) {
      const poolY = H * 0.79;
      drawScanlineReflection(poolY, 38, 0.28, 1.4, (rCtx) => {
        for (let i = 0; i < VEINS.length; i += 1) drawCrystalCluster(rCtx, null, W * VEINS[i].fx, poolY - 10, 1.2, VEINS[i].col, time);
        drawNuggetCart(rCtx, null, sim.cartX, poolY - 14, 1.1, time, sim.heap);
      });
      const floorY = H * 0.71;
      ctx.fillStyle = "rgba(9, 8, 28, 0.45)";
      ctx.beginPath();
      ctx.ellipse(sim.cartX, floorY + 1, 24, 3.5, 0, 0, Math.PI * 2);
      for (let i = 0; i < sim.miners; i += 1) {
        const m = minerPos(i, W, H);
        ctx.moveTo(m.x + 10, floorY);
        ctx.ellipse(m.x, floorY, 10 * m.sc * 0.7, 2.6, 0, 0, Math.PI * 2);
      }
      for (let i = 0; i < VEINS.length; i += 1) {
        const x = W * VEINS[i].fx;
        ctx.moveTo(x + 16, floorY);
        ctx.ellipse(x, floorY, 16, 3, 0, 0, Math.PI * 2);
      }
      ctx.fill();
      if (sim.showChests) {
        ctx.fillStyle = "rgba(250, 208, 44, 0.12)";
        for (let i = 0; i < 3; i += 1) {
          ctx.beginPath();
          ctx.ellipse(W * CHEST_FX[i], floorY - 2, 14, 2.5, 0, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    },

    // L7: crystal clusters, miners with picks, nugget cart, holo chests
    renderLayer7({ ctx, glowCtx, W, H, time, isPreview }) {
      for (let i = 0; i < VEINS.length; i += 1) drawCrystalCluster(ctx, glowCtx, W * VEINS[i].fx, H * 0.7, VEINS[i].sc, VEINS[i].col, time);

      for (let i = 0; i < sim.miners; i += 1) {
        const m = minerPos(i, W, H);
        const swing = Math.sin(time * 5.5 + i * 1.3);
        drawArticulatedAvatar(ctx, glowCtx, { x: m.x, y: m.y, scale: m.sc, color: m.col, pose: swing > 0.6 ? "cheer" : "idle", anim: time * 1.5 + i });
        // Pickaxe
        const dir = i === 0 ? 1 : -1;
        const pxv = m.x + dir * 5;
        const pyv = m.y - 14 * m.sc * 0.8;
        const ang = dir * (-0.9 + swing * 1.1);
        ctx.save();
        ctx.translate(pxv, pyv);
        ctx.rotate(ang);
        ctx.strokeStyle = "#6b4a2c";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(dir * 13, 0);
        ctx.stroke();
        ctx.strokeStyle = "#c9d3e6";
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.moveTo(dir * 13, -5);
        ctx.quadraticCurveTo(dir * 16, 0, dir * 13, 5);
        ctx.stroke();
        ctx.restore();
      }

      drawNuggetCart(ctx, glowCtx, sim.cartX, sim.cartY, 1.3, time, sim.heap);
      if (sim.alarm > 0 && Math.floor(time * 10) % 2 === 0) {
        ctx.fillStyle = "#ff5964";
        ctx.beginPath();
        ctx.arc(sim.cartX, sim.cartY - 22, 2.5, 0, Math.PI * 2);
        ctx.fill();
      }

      if (sim.showChests) {
        const list = isPreview ? [1] : [0, 1, 2];
        for (const i of list) {
          const cx = W * CHEST_FX[i];
          const cy = H * 0.43 + sim.chestDrop + Math.sin(time * 4 + i) * 3;
          const k = sim.chestOpenIdx === i ? sim.chestOpenK : 0;
          // holo pedestal beam
          ctx.fillStyle = hexAlpha("#9bf8ff", 0.08);
          ctx.beginPath();
          ctx.moveTo(cx - 8, cy + 10);
          ctx.lineTo(cx + 8, cy + 10);
          ctx.lineTo(cx + 16, H * 0.7);
          ctx.lineTo(cx - 16, H * 0.7);
          ctx.closePath();
          ctx.fill();
          drawHoloChest(ctx, glowCtx, cx, cy, isPreview ? 1.15 : 1.45, k);
        }
      }
    },

    // L8: girder frame + foreground crystal silhouettes
    renderLayer8({ ctx, W, H, time }) {
      drawForegroundFrame(ctx, W, H, time, "girders");
      const sil = [
        [0, H, 0, H - 40, 14, H - 58, 22, H - 30, 34, H - 48, 44, H],
        [W, H, W, H - 36, W - 12, H - 52, W - 22, H - 26, W - 30, H - 44, W - 42, H]
      ];
      for (const s of sil) {
        ctx.fillStyle = "#0d0b1c";
        ctx.beginPath();
        ctx.moveTo(s[0], s[1]);
        for (let i = 2; i < s.length; i += 2) ctx.lineTo(s[i], s[i + 1]);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = hexAlpha("#c56bff", 0.45 + 0.2 * Math.sin(time * 2));
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(s[4], s[5]);
        ctx.lineTo(s[6], s[7]);
        ctx.moveTo(s[8], s[9]);
        ctx.lineTo(s[10], s[11]);
        ctx.stroke();
      }
    },

    // L9: lanterns, crystals, cart and chest lighting
    renderLayer9({ setAmbient, addLight, W, H, time }) {
      setAmbient("#0e0b24", 0.3);
      for (let l = 0; l < 3; l += 1) addLight(W * (0.2 + l * 0.3) + Math.sin(time * 2.1 + l) * 6, H * 0.18 + 6, 88, "#ffb84d", 0.78, 0.1);
      for (let i = 0; i < VEINS.length; i += 1) addLight(W * VEINS[i].fx, H * 0.7 - 10, 58, VEINS[i].col, 0.58, 0.08);
      addLight(sim.cartX, sim.cartY - 10, 56, sim.alarm > 0 ? "#ff5964" : "#fad02c", 0.55, 0.08);
      if (sim.chestOpenIdx >= 0) addLight(W * CHEST_FX[sim.chestOpenIdx], H * 0.43, 86, "#fad02c", 0.5 + sim.chestOpenK * 0.4, 0.08);
    },

    // ===== ENGINE B GPU 2D LAYER (PixiJS v8) =====
    // Camera-aligned with the canvas: halos sit on drawn lanterns/crystals/chests, spores drift through the cavern.
    setupPixi(kit) {
      pixi.kit = kit;
      pixi.crystalGlows = VEINS.map((v) => kit.makeGlowSprite(v.col, 0.7));
      pixi.lanternHalos = [0, 1, 2].map(() => kit.makeGlowSprite("#ffb84d", 0.8));
      pixi.cartGlow = kit.makeGlowSprite("#fad02c", 0.6);
      pixi.chestGlows = CHEST_FX.map(() => kit.makeGlowSprite("#fad02c", 0.55));
      pixi.motes = [];
      for (let i = 0; i < 36; i += 1) {
        const s = kit.makeGlowSprite(GEM_COLORS[i % 4], 0.08 + (i % 3) * 0.04);
        pixi.motes.push({ s, x: ((i * 0.271) % 1) * 480, y: ((i * 0.613) % 1) * 270, vy: -(5 + (i % 5) * 3), ph: i * 0.9 });
      }
    },
    updatePixi(kit, { dt = 0.016, time, revealCalm }) {
      if (!pixi.motes) return;
      const W = sim.W;
      const H = sim.H;
      const calm = 1 - (revealCalm || 0);
      for (const m of pixi.motes) {
        m.y += m.vy * dt;
        if (m.y < -6) {
          m.y = H + 4;
          m.x = Math.random() * W;
        }
        m.s.x = m.x + Math.sin(time * 1.3 + m.ph) * 6;
        m.s.y = m.y;
        m.s.alpha = 0.35 + 0.35 * Math.sin(time * 3 + m.ph);
      }
      for (let i = 0; i < VEINS.length; i += 1) {
        const s = pixi.crystalGlows[i];
        s.x = W * VEINS[i].fx;
        s.y = H * 0.7 - 8;
        s.alpha = 0.3 + 0.15 * Math.sin(time * 4.2 + i);
      }
      for (let l = 0; l < 3; l += 1) {
        const s = pixi.lanternHalos[l];
        s.x = W * (0.2 + l * 0.3) + Math.sin(time * 2.1 + l) * 6;
        s.y = H * 0.18 + 6;
        s.alpha = 0.4 + 0.08 * Math.sin(time * 11 + l * 3);
      }
      pixi.cartGlow.x = sim.cartX;
      pixi.cartGlow.y = sim.cartY - 8;
      pixi.cartGlow.alpha = 0.35;
      if (Math.abs(sim.cartVX) > 20 && Math.random() < 0.5) {
        kit.trail(sim.cartX - Math.sign(sim.cartVX) * 16, sim.cartY + 10, sim.cartVX, 0, "#9bf8ff", 0.18);
        kit.emit(sim.cartX - Math.sign(sim.cartVX) * 12, sim.cartY + 12, 1, { kind: "spark", color: "#fae69e", speed: 40, life: 0.25, size: 0.16 });
      }
      for (let i = 0; i < 3; i += 1) {
        const s = pixi.chestGlows[i];
        s.x = W * CHEST_FX[i];
        s.y = H * 0.43 + sim.chestDrop + Math.sin(time * 4 + i) * 3;
        s.alpha = sim.chestOpenIdx === i ? 0.4 + sim.chestOpenK * 0.5 * calm : 0.18;
      }
      // Pick strike sparks
      while (sim.strikeQueue.length) {
        const p = sim.strikeQueue.pop();
        kit.emit(p.x, p.y, Math.round(8 * calm) + 2, { kind: "spark", colors: ["#fae69e", "#fad02c", "#c56bff"], speed: 90, angle: -Math.PI / 2, spread: 2.2, gravity: 220, life: 0.4, size: 0.2 });
      }
      // Chest-burst gold showers
      while (sim.burstQueue.length) {
        const b = sim.burstQueue.pop();
        goldShower(kit, b.x, b.y, b.big, calm);
      }
    },
    onEventPixi(ev, kit) {
      const type = ev?.type || ev?.kind || "";
      const calm = 1 - (kit.calm || 0);
      if (type === "minecart_steal" || type === "steal") {
        kit.shockwave(sim.cartX, sim.cartY, { color: "#ff5964", radius: 60, life: 0.5 });
        kit.emit(sim.cartX, sim.cartY - 10, 18, { kind: "square", colors: ["#fad02c", "#ff5964"], speed: 120, gravity: 260, life: 0.8, size: 0.28 });
      } else if (type === "gold_shower" || type === "chest_opened" || type === "chest_burst") {
        goldShower(kit, sim.W * 0.5, sim.H * 0.43, type === "gold_shower", calm);
      } else {
        kit.emit(sim.W * 0.5, sim.H * 0.6, 14, { kind: "glow", colors: GEM_COLORS, speed: 50, life: 0.8, size: 0.22 });
      }
    },
    disposePixi() {
      pixi.kit = null;
      pixi.crystalGlows = null;
      pixi.lanternHalos = null;
      pixi.cartGlow = null;
      pixi.chestGlows = null;
      pixi.motes = null;
      sim.strikeQueue.length = 0;
      sim.burstQueue.length = 0;
    }
  };
}

export { createGoldRushArena };
export default createMode;
