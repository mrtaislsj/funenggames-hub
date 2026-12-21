// Mode 36: Pinball Fever Cabinet — GPU-Accelerated 1980s Chrome Multiball Arcade Table
// Primary Engine: ENGINE_B_PIXI_GPU2D (PixiJS v8 + WebGL 2 2,600-Particle Instanced GPU Batcher)
// Fallback / Preview: ENGINE_E_CANVAS_ART (BRUSHED_TACTILE_DIORAMA)
// Readability Surface: dark-frosted
// Strictly ZERO SVGs, ZERO Unicode emojis, and ZERO pure #000000/#FFFFFF shading.

import { triggerMaterialFoley } from "../../audio/foley-synth.js?v=3";
import {
  drawDiegeticBar,
  drawForegroundFrame,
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

const MAX_BALLS = 12;
const BUMPERS = [
  { x: 192, y: 98, col: "#e84a5f", hi: "#ff9db4" },
  { x: 288, y: 98, col: "#2b7de0", hi: "#9ef2ff" },
  { x: 240, y: 134, col: "#fad02c", hi: "#fff0a6" }
];
const FLIPPERS = [
  { x: 186, y: 202, dir: 1 },
  { x: 294, y: 202, dir: -1 }
];
const FEVER_COLORS = ["#fad02c", "#e84a5f", "#2b7de0", "#9ef2ff", "#fdf6e2"];

export function createMode() {
  // ---- Simulated entities (canvas + GPU share these) ----
  const balls = [];
  for (let b = 0; b < MAX_BALLS; b += 1) balls.push({ x: 240, y: 136, vx: 0, vy: 0, on: false });
  const bumperFlash = [0, 0, 0];
  const flip = [0, 0];
  const S = {
    count: 1,
    prevMulti: -1,
    fever: 0,
    tilt: 0,
    jackpotPulse: 0,
    pendingFever: 0,
    pendingTilt: false,
    pendingBumper: [false, false, false],
    pendingFlip: [false, false],
    dropTargets: [1, 1, 1],
    spinner: 0,
    spinVel: 0
  };

  // ---- Pre-computed playfield art ----
  const RAYS = [];
  for (let i = 0; i < 16; i += 1) {
    const a0 = (i / 16) * Math.PI * 2;
    RAYS.push({ a0, a1: a0 + Math.PI / 16, col: i % 2 ? "#1d2550" : "#251c4a" });
  }
  const INSERTS = [];
  for (let i = 0; i < 6; i += 1) INSERTS.push({ x: 240 + (i - 2.5) * 22, y: 172 - Math.abs(i - 2.5) * 6, col: i % 2 ? "#e84a5f" : "#fad02c" });
  const TOP_LANES = [206, 240, 274];
  const CHASE_L = [];
  const CHASE_R = [];
  for (let k = 0; k < 14; k += 1) {
    CHASE_L.push({ x: 82, y: 30 + k * 14.5 });
    CHASE_R.push({ x: 398, y: 30 + k * 14.5 });
  }

  const pixi = {};

  function flipAngle(i) {
    const f = FLIPPERS[i];
    return f.dir * (0.34 - flip[i] * 0.7);
  }
  function flipTip(i) {
    const f = FLIPPERS[i];
    const a = flipAngle(i);
    return { x: f.x + Math.cos(a) * 36 * f.dir, y: f.y + Math.sin(a) * 36 * f.dir };
  }

  return {
    id: "pinball_fever",
    name: "Pinball Fever Cabinet",
    engine: "ENGINE_B_PIXI_GPU2D",
    fallbackEngine: "ENGINE_E_CANVAS_ART",
    pipeline: "BRUSHED_TACTILE_DIORAMA",
    readabilitySurface: "dark-frosted",
    primary: "#e84a5f",
    accent: "#fad02c",

    onEventGpu2D(ev, gpuOverlay) {
      gpuOverlay.burstNormalized(0.5 + (Math.random() - 0.5) * 0.16, 0.42, ev.type === "pinball_bumper_hit" ? 95 : 44, {
        colors: ["#fad02c", "#e84a5f", "#2b7de0", "#9ef2ff"],
        speed: 0.54,
        size: 14
      });
    },

    onEvent(ev, stage) {
      if (ev.type === "pinball_bumper_hit" || ev.type === "pinball_flipper_smack") {
        triggerMaterialFoley("solenoid_flipper");
        stage?.audio?.play?.(ev.type === "pinball_flipper_smack" ? "flipper_clack" : "pinball_flipper");
        stage?.audio?.play?.("bumper_bell");
        stage?.vfx?.spawnShockwave?.(240, 112, { color: "#fad02c", endSize: 42 });
        for (let i = 0; i < 3; i += 1) {
          bumperFlash[i] = 1;
          S.pendingBumper[i] = true;
        }
        flip[0] = 1;
        flip[1] = 1;
        S.pendingFlip[0] = true;
        S.pendingFlip[1] = true;
        S.jackpotPulse = 1;
        S.spinVel = 30;
      } else if (ev.type === "pinball_multiball_surge") {
        stage?.audio?.play?.("multiball_fanfare");
      } else if (ev.type === "bumper_coils_relit") {
        stage?.audio?.play?.("bumper_ding");
      } else if (ev.type === "pinball_tilt_warn") {
        stage?.audio?.play?.("wrong_buzz");
        stage?.vfx?.addTrauma?.(0.35);
        S.tilt = 1;
        S.pendingTilt = true;
      }
    },

    step({ dt, vfx, time, modeState, isPreview }) {
      if (Math.random() < dt * 8) vfx.burstSparks(200 + Math.random() * 80, 110, 2, { color: "#fad02c", speed: 60, maxLife: 0.2 });
      const multi = clampNum(modeState.multiball, 1, 12, 4);
      if (S.prevMulti >= 0 && multi > S.prevMulti) {
        S.fever = 1;
        S.pendingFever = Math.min(4, S.pendingFever + 1);
        if (!isPreview) vfx.spawnCallout?.(240, 60, "MULTIBALL", { color: "#fad02c" });
      }
      S.prevMulti = multi;
      S.count = multi;
      const safeDt = dt > 0 ? dt : 0.016;
      for (let b = 0; b < MAX_BALLS; b += 1) {
        const o = balls[b];
        const was = o.on;
        o.on = b < multi;
        if (!o.on) continue;
        const nx = 240 + Math.sin(time * (3.6 + b * 0.5) + b * 1.7) * 86;
        const ny = 136 + Math.cos(time * (4.3 + b * 0.4) + b * 2.1) * 54;
        o.vx = was ? (nx - o.x) / safeDt : 0;
        o.vy = was ? (ny - o.y) / safeDt : 0;
        o.x = nx;
        o.y = ny;
        // Pop-bumper contact
        for (let i = 0; i < 3; i += 1) {
          const bp = BUMPERS[i];
          const dx = o.x - bp.x;
          const dy = o.y - bp.y;
          if (dx * dx + dy * dy < 22 * 22 && bumperFlash[i] < 0.25) {
            bumperFlash[i] = 1;
            S.pendingBumper[i] = true;
          }
        }
        // Flipper kick when a ball drops into the flipper zone
        if (o.y > 182 && o.vy > 0) {
          const side = o.x < 240 ? 0 : 1;
          if (flip[side] < 0.2) {
            flip[side] = 1;
            S.pendingFlip[side] = true;
          }
        }
        // Spinner and drop targets
        if (o.x < 150 && Math.abs(o.y - 80) < 10) S.spinVel = Math.max(S.spinVel, 24);
        if (o.x > 320 && o.y < 110) {
          const t = Math.max(0, Math.min(2, Math.floor((o.y - 60) / 16)));
          S.dropTargets[t] = 0;
        }
      }
      for (let i = 0; i < 3; i += 1) bumperFlash[i] = Math.max(0, bumperFlash[i] - dt * 4);
      for (let i = 0; i < 2; i += 1) flip[i] = Math.max(0, flip[i] - dt * 5);
      for (let i = 0; i < 3; i += 1) if (S.dropTargets[i] < 1) S.dropTargets[i] = Math.min(1, S.dropTargets[i] + dt * 0.5);
      S.spinVel *= Math.max(0, 1 - dt * 1.5);
      S.spinner += S.spinVel * dt;
      S.fever = Math.max(0, S.fever - dt * 0.4);
      S.tilt = Math.max(0, S.tilt - dt * 1.2);
      S.jackpotPulse = Math.max(0, S.jackpotPulse - dt * 2);
    },

    // L0: Arcade parlour back wall with neon tube signs flanking the cabinet
    renderLayer0({ ctx, glowCtx, W, H, tension, time }) {
      drawNativePipelineDome(ctx, W, H, "BRUSHED_TACTILE_DIORAMA", ["#12152b", "#202852", "#3b2863"], tension, time);
      ctx.save();
      ctx.lineCap = "round";
      const on = Math.sin(time * 7) > -0.85;
      // Left: neon star tube
      ctx.strokeStyle = on ? "#ff8ec4" : "#4a2a44";
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      for (let k = 0; k <= 10; k += 1) {
        const a = -Math.PI / 2 + (k / 10) * Math.PI * 2;
        const r = k % 2 ? 8 : 18;
        const x = 38 + Math.cos(a) * r;
        const y = 60 + Math.sin(a) * r;
        if (k) ctx.lineTo(x, y);
        else ctx.moveTo(x, y);
      }
      ctx.stroke();
      // Right: neon lightning bolt tube
      ctx.strokeStyle = "#9ef2ff";
      ctx.beginPath();
      ctx.moveTo(448, 40);
      ctx.lineTo(436, 62);
      ctx.lineTo(446, 62);
      ctx.lineTo(434, 86);
      ctx.stroke();
      // Lower: chrome stripes
      ctx.strokeStyle = "rgba(250, 208, 44, 0.5)";
      for (const x of [20, 446]) {
        ctx.beginPath();
        ctx.moveTo(x, 130);
        ctx.lineTo(x + 14, 130);
        ctx.moveTo(x, 136);
        ctx.lineTo(x + 14, 136);
        ctx.stroke();
      }
      ctx.restore();
      if (glowCtx) {
        glowCtx.fillStyle = on ? "rgba(255, 142, 196, 0.22)" : "rgba(255, 142, 196, 0.05)";
        glowCtx.beginPath();
        glowCtx.arc(38, 60, 24, 0, Math.PI * 2);
        glowCtx.fill();
        glowCtx.fillStyle = "rgba(158, 242, 255, 0.18)";
        glowCtx.beginPath();
        glowCtx.arc(442, 62, 22, 0, Math.PI * 2);
        glowCtx.fill();
      }
    },

    // L1: Oak cabinet body with chasing rail bulbs
    renderLayer1({ ctx, glowCtx, W, time }) {
      drawTexturedBevelPanel(ctx, 74, 14, W - 148, 224, { baseColor: "#6e4228", litColor: "#d99b52", textureId: "oak_wood", radius: 8, rivets: true });
      const chase = Math.floor(time * (10 + S.fever * 14));
      const rails = [CHASE_L, CHASE_R];
      for (let r = 0; r < 2; r += 1) {
        const arr = rails[r];
        for (let k = 0; k < arr.length; k += 1) {
          const lit = (k + chase + r * 3) % 4 === 0;
          const p = arr[k];
          ctx.fillStyle = lit ? "#fdf6e2" : "#7a4a2a";
          ctx.beginPath();
          ctx.arc(p.x, p.y, 1.8, 0, Math.PI * 2);
          ctx.fill();
          if (lit && glowCtx) {
            glowCtx.fillStyle = "rgba(250, 208, 44, 0.45)";
            glowCtx.beginPath();
            glowCtx.arc(p.x, p.y, 4.5, 0, Math.PI * 2);
            glowCtx.fill();
          }
        }
      }
    },

    // L2: Playfield with starburst art, lane guides and inlane rails
    renderLayer2({ ctx, W, isPreview }) {
      traceRoundRect(ctx, 90, 26, W - 180, 200, 5);
      ctx.fillStyle = "#131938";
      ctx.fill();
      ctx.save();
      traceRoundRect(ctx, 90, 26, W - 180, 200, 5);
      ctx.clip();
      if (!isPreview) {
        for (const r of RAYS) {
          ctx.fillStyle = r.col;
          ctx.beginPath();
          ctx.moveTo(240, 120);
          ctx.arc(240, 120, 220, r.a0, r.a1);
          ctx.closePath();
          ctx.fill();
        }
      }
      // Central jackpot medallion
      const g = ctx.createRadialGradient(240, 120, 4, 240, 120, 56);
      g.addColorStop(0, "rgba(232, 74, 95, 0.22)");
      g.addColorStop(1, "rgba(19, 25, 56, 0)");
      ctx.fillStyle = g;
      ctx.fillRect(184, 64, 112, 112);
      // Top lane guides
      ctx.fillStyle = "#c9d4ea";
      for (const lx of TOP_LANES) {
        ctx.fillRect(lx - 17, 58, 2, 14);
        ctx.fillRect(lx + 15, 58, 2, 14);
      }
      // Inlane / outlane rails converging on the flippers
      ctx.strokeStyle = "#b8cbe6";
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(110, 150);
      ctx.lineTo(110, 182);
      ctx.lineTo(184, 206);
      ctx.moveTo(370, 150);
      ctx.lineTo(370, 182);
      ctx.lineTo(296, 206);
      ctx.moveTo(98, 140);
      ctx.lineTo(98, 196);
      ctx.moveTo(382, 140);
      ctx.lineTo(382, 196);
      ctx.stroke();
      // Plunger lane
      ctx.fillStyle = "#0d1230";
      ctx.fillRect(374, 40, 10, 184);
      ctx.restore();
    },

    // L3: Backbox spotlight cone + light leakage
    renderLayer3({ ctx, glowCtx, time, isPreview }) {
      drawSmoothVolumetricCone(ctx, glowCtx, 240, 26, 240, 224, 120, 240, "#ff8ec4", 0.12);
      if (!isPreview) {
        const sw = Math.sin(time * 0.9) * 30;
        drawSmoothVolumetricCone(ctx, glowCtx, 110, 26, 160 + sw, 200, 8, 50, "#9ef2ff", 0.05 + S.fever * 0.06);
        drawSmoothVolumetricCone(ctx, glowCtx, 370, 26, 320 - sw, 200, 8, 50, "#fad02c", 0.05 + S.fever * 0.06);
      }
    },

    // L4: Lettered lamp bank, chasing arrow inserts, spinner and drop targets
    renderLayer4({ ctx, glowCtx, modeState, time }) {
      const lit = clampNum(modeState.letters_lit, 1, 5, 4);
      for (let i = 0; i < 5; i += 1) {
        const lx = 152 + i * 44;
        drawTexturedBevelPanel(ctx, lx - 12, 36, 24, 18, {
          baseColor: i < lit ? "#c98a2c" : "#222b4d",
          litColor: i < lit ? "#fdf6e2" : "#4a5678",
          radius: 4,
          rivets: false
        });
        if (i < lit && glowCtx) {
          glowCtx.fillStyle = "rgba(250, 208, 44, 0.3)";
          glowCtx.fillRect(lx - 12, 36, 24, 18);
        }
      }
      // Arrow inserts chasing towards the jackpot
      const chase = Math.floor(time * 6);
      INSERTS.forEach((ins, i) => {
        const on = (i + chase) % 3 === 0 || S.jackpotPulse > 0.3;
        ctx.fillStyle = on ? ins.col : hexAlpha(ins.col, 0.25);
        ctx.beginPath();
        ctx.moveTo(ins.x, ins.y - 5);
        ctx.lineTo(ins.x + 4, ins.y + 3);
        ctx.lineTo(ins.x - 4, ins.y + 3);
        ctx.closePath();
        ctx.fill();
        if (on && glowCtx) {
          glowCtx.fillStyle = hexAlpha(ins.col, 0.4);
          glowCtx.beginPath();
          glowCtx.arc(ins.x, ins.y, 6, 0, Math.PI * 2);
          glowCtx.fill();
        }
      });
      // Spinner gate on the left orbit
      const sp = Math.cos(S.spinner * 2);
      ctx.fillStyle = "#c9d4ea";
      ctx.fillRect(122, 72, 2, 16);
      ctx.fillRect(140, 72, 2, 16);
      ctx.fillStyle = sp > 0 ? "#e8edf8" : "#8090b8";
      ctx.fillRect(124, 80 - Math.abs(sp) * 4, 16, Math.max(0.8, Math.abs(sp) * 8));
      // Drop target bank on the right
      for (let i = 0; i < 3; i += 1) {
        const up = S.dropTargets[i];
        const ty = 62 + i * 16;
        ctx.fillStyle = "#0d1230";
        ctx.fillRect(334, ty, 12, 10);
        ctx.fillStyle = i === 1 ? "#2b7de0" : "#e84a5f";
        ctx.fillRect(334, ty + (1 - up) * 10, 12, up * 10);
        ctx.fillStyle = "rgba(253, 246, 226, 0.5)";
        ctx.fillRect(334, ty + (1 - up) * 10, 12, Math.min(1, up * 10));
      }
    },

    // L5: Chrome pop bumpers, slingshots and flippers
    renderLayer5({ ctx, glowCtx, time }) {
      // Slingshots
      for (const [x0, dir] of [[150, 1], [330, -1]]) {
        const kick = Math.max(0, Math.sin(time * 5 + dir)) > 0.95 ? 1.5 : 0;
        ctx.fillStyle = "#e8edf8";
        ctx.beginPath();
        ctx.moveTo(x0, 160);
        ctx.lineTo(x0, 188);
        ctx.lineTo(x0 + dir * 22, 196);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = "#e84a5f";
        ctx.beginPath();
        ctx.moveTo(x0 + dir * 3, 166);
        ctx.lineTo(x0 + dir * 3, 185);
        ctx.lineTo(x0 + dir * (16 + kick), 191);
        ctx.closePath();
        ctx.fill();
      }
      // Pop bumpers: skirt, chrome ring, coloured cap, star top
      BUMPERS.forEach((bp, idx) => {
        const f = bumperFlash[idx];
        const pulse = 1 + Math.max(0, Math.sin(time * 9 + idx * 2)) * 0.06 + f * 0.14;
        ctx.save();
        ctx.translate(bp.x, bp.y);
        ctx.scale(pulse, pulse);
        ctx.fillStyle = "#2a2f58";
        ctx.beginPath();
        ctx.arc(0, 2, 18, 0, Math.PI * 2);
        ctx.fill();
        const cg = ctx.createRadialGradient(-5, -5, 2, 0, 0, 16);
        cg.addColorStop(0, f > 0.2 ? "#fdf6e2" : bp.hi);
        cg.addColorStop(0.6, bp.col);
        cg.addColorStop(1, "#1a1438");
        ctx.fillStyle = cg;
        ctx.strokeStyle = "#fdf6e2";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(0, 0, 16, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = "#c9d4ea";
        ctx.beginPath();
        ctx.arc(0, 0, 8, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = bp.col;
        ctx.beginPath();
        for (let k = 0; k <= 10; k += 1) {
          const a = -Math.PI / 2 + (k / 10) * Math.PI * 2 + time * 0.5;
          const r = k % 2 ? 2.5 : 6;
          if (k) ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
          else ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
        }
        ctx.fill();
        ctx.restore();
        if (glowCtx) {
          glowCtx.fillStyle = hexAlpha(bp.col, 0.45 + f * 0.4);
          glowCtx.beginPath();
          glowCtx.arc(bp.x, bp.y, 23 + f * 6, 0, Math.PI * 2);
          glowCtx.fill();
        }
      });
      // Flippers
      for (let i = 0; i < 2; i += 1) {
        const f = FLIPPERS[i];
        ctx.save();
        ctx.translate(f.x, f.y);
        ctx.rotate(flipAngle(i));
        drawTexturedBevelPanel(ctx, f.dir > 0 ? 0 : -38, -4, 38, 8, { baseColor: "#e84a5f", litColor: "#fdf6e2", radius: 4, rivets: false });
        ctx.fillStyle = "#c9d4ea";
        ctx.beginPath();
        ctx.arc(0, 0, 3, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    },

    // L6: Polished playfield reflection + grounded contact shadows
    renderLayer6({ ctx, drawScanlineReflection, isPreview }) {
      drawScanlineReflection(206, 18, 0.24, 0.8, (rCtx) => {
        rCtx.fillStyle = "#fad02c";
        rCtx.beginPath();
        rCtx.arc(240, 134, 16, 0, Math.PI * 2);
        rCtx.fill();
        if (!isPreview) {
          rCtx.fillStyle = "#b8cbe6";
          for (const o of balls) {
            if (!o.on || o.y < 170) continue;
            rCtx.beginPath();
            rCtx.arc(o.x, o.y, 5.8, 0, Math.PI * 2);
            rCtx.fill();
          }
        }
      });
      ctx.fillStyle = "rgba(10, 8, 24, 0.35)";
      for (const bp of BUMPERS) {
        ctx.beginPath();
        ctx.ellipse(bp.x + 3, bp.y + 14, 15, 4, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = "rgba(10, 8, 24, 0.42)";
      for (const o of balls) {
        if (!o.on) continue;
        ctx.beginPath();
        ctx.ellipse(o.x + 2.5, o.y + 5, 5.5, 2.2, 0, 0, Math.PI * 2);
        ctx.fill();
      }
    },

    // L7: Chrome balls, glass glare and jackpot bar
    renderLayer7({ ctx, glowCtx, modeState }) {
      const balls_n = S.count;
      for (const o of balls) {
        if (!o.on) continue;
        if (glowCtx) {
          glowCtx.fillStyle = "rgba(124, 198, 255, 0.55)";
          glowCtx.beginPath();
          glowCtx.arc(o.x, o.y, 10, 0, Math.PI * 2);
          glowCtx.fill();
        }
        const g = ctx.createRadialGradient(o.x - 2, o.y - 2, 1, o.x, o.y, 6);
        g.addColorStop(0, "#fdf6e2");
        g.addColorStop(0.55, "#b8cbe6");
        g.addColorStop(1, "#334266");
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(o.x, o.y, 5.8, 0, Math.PI * 2);
        ctx.fill();
        // Environment reflection band on the chrome
        ctx.fillStyle = "rgba(232, 74, 95, 0.45)";
        ctx.fillRect(o.x - 4, o.y + 1, 8, 1.2);
        ctx.fillStyle = "#fdf6e2";
        ctx.fillRect(o.x - 2.6, o.y - 3.2, 1.6, 1.6);
      }
      // Glass glare sweeping the playfield
      ctx.save();
      ctx.fillStyle = "rgba(253, 246, 226, 0.06)";
      ctx.beginPath();
      ctx.moveTo(104, 26);
      ctx.lineTo(150, 26);
      ctx.lineTo(96, 150);
      ctx.lineTo(92, 100);
      ctx.closePath();
      ctx.fill();
      ctx.restore();

      const pts = Number(modeState.jackpot_pts) || 1240;
      const targ = Math.max(500, Number(modeState.target_pts) || 2500);
      drawDiegeticBar(ctx, glowCtx, {
        x: 78,
        y: 242,
        w: 324,
        h: 13,
        ratio: pts / targ,
        colorA: "#2b7de0",
        colorB: "#fad02c",
        label: `MULTIBALL x${balls_n}`,
        valueText: `${pts} / ${targ} PTS`
      });
    },

    // L8: Cabinet pillars, lockdown bar and glass edge reflections
    renderLayer8({ ctx, W, H, time }) {
      drawForegroundFrame(ctx, W, H, time, "pillars");
      ctx.save();
      // Lockdown bar
      const lg = ctx.createLinearGradient(0, H - 10, 0, H);
      lg.addColorStop(0, "#3a3f62");
      lg.addColorStop(1, "#0d0b1c");
      ctx.fillStyle = lg;
      ctx.fillRect(60, H - 9, W - 120, 9);
      ctx.fillStyle = "rgba(201, 212, 234, 0.35)";
      ctx.fillRect(60, H - 9, W - 120, 1);
      // Flipper buttons on the cabinet sides
      for (const [x, col] of [[64, "#e84a5f"], [W - 64, "#e84a5f"]]) {
        ctx.fillStyle = "#0d0b1c";
        ctx.fillRect(x - 5, 186, 10, 16);
        ctx.fillStyle = col;
        ctx.fillRect(x - 3, 189 + (x < 240 ? flip[0] : flip[1]) * 2, 6, 10);
      }
      // Glass edge reflection streak
      ctx.strokeStyle = "rgba(253, 246, 226, 0.08)";
      ctx.lineWidth = 3;
      const sx = 120 + ((time * 30) % 300);
      ctx.beginPath();
      ctx.moveTo(sx, 26);
      ctx.lineTo(sx - 40, 226);
      ctx.stroke();
      ctx.restore();
    },

    // L9: Lighting registration
    renderLayer9({ setAmbient, addLight, isPreview }) {
      setAmbient(S.tilt > 0.1 ? "#2a0e1c" : "#0e1026", 0.22 + S.tilt * 0.1);
      addLight(240, 124, 118, "#fad02c", 0.78, 0.06);
      BUMPERS.forEach((bp, i) => {
        if (bumperFlash[i] > 0.1) addLight(bp.x, bp.y, 40, bp.hi, bumperFlash[i], 0);
      });
      if (!isPreview) {
        let n = 0;
        for (const o of balls) {
          if (!o.on || n >= 4) continue;
          n += 1;
          addLight(o.x, o.y, 22, "#9ef2ff", 0.6, 0);
        }
      }
    },

    // ===== ENGINE B GPU 2D LAYER (PixiJS v8) =====
    // Ball halos, bumper flashes and flipper sparks share the canvas coordinates exactly.
    setupPixi(kit) {
      pixi.kit = kit;
      pixi.ballHalos = balls.map(() => {
        const s = kit.makeGlowSprite("#9ef2ff", 0.36);
        s.alpha = 0;
        return s;
      });
      pixi.bumpers = BUMPERS.map((bp) => {
        const s = kit.makeGlowSprite(bp.col, 0.8);
        s.position.set(bp.x, bp.y);
        s.alpha = 0.2;
        return s;
      });
      pixi.letters = [];
      for (let i = 0; i < 5; i += 1) {
        const s = kit.makeGlowSprite("#fad02c", 0.32);
        s.position.set(152 + i * 44, 45);
        pixi.letters.push(s);
      }
      pixi.chase = CHASE_L.concat(CHASE_R).map((p) => {
        const s = kit.makeGlowSprite("#fad02c", 0.1);
        s.position.set(p.x, p.y);
        s.alpha = 0;
        return s;
      });
      pixi.tiltL = kit.makeGlowSprite("#e84a5f", 2.2);
      pixi.tiltL.position.set(92, 130);
      pixi.tiltL.alpha = 0;
      pixi.tiltR = kit.makeGlowSprite("#e84a5f", 2.2);
      pixi.tiltR.position.set(388, 130);
      pixi.tiltR.alpha = 0;
    },

    updatePixi(kit, { time, revealCalm = 0, modeState = {} }) {
      if (!pixi.ballHalos) return;
      const calm = 1 - revealCalm;
      // Chrome ball halos + comet trails
      for (let b = 0; b < MAX_BALLS; b += 1) {
        const o = balls[b];
        const s = pixi.ballHalos[b];
        if (!o.on) {
          s.alpha = 0;
          continue;
        }
        s.x = o.x;
        s.y = o.y;
        s.alpha = 0.55 + calm * 0.3;
        kit.trail(o.x, o.y, o.vx, o.vy, b % 3 === 0 ? "#fff0a6" : "#9ef2ff", 0.26);
        if (S.fever > 0.2 && Math.random() < 0.3) {
          kit.emit(o.x, o.y, 1, { kind: "spark", colors: FEVER_COLORS, speed: 20, life: 0.3, size: 0.2 });
        }
      }

      // Pop-bumper flash rings
      for (let i = 0; i < 3; i += 1) {
        const bp = BUMPERS[i];
        const f = bumperFlash[i];
        const s = pixi.bumpers[i];
        s.alpha = (0.18 + f * 0.8) * (0.5 + calm * 0.5);
        s.scale.set(0.7 + f * 0.5);
        if (S.pendingBumper[i]) {
          S.pendingBumper[i] = false;
          kit.shockwave(bp.x, bp.y, { color: bp.hi, radius: 34 + calm * 16, life: 0.35 });
          kit.emit(bp.x, bp.y, Math.round(8 + calm * 10), { kind: "spark", colors: [bp.hi, "#fdf6e2"], speed: 110, life: 0.35, size: 0.24 });
        }
      }

      // Flipper solenoid sparks at the tip
      for (let i = 0; i < 2; i += 1) {
        if (!S.pendingFlip[i]) continue;
        S.pendingFlip[i] = false;
        const tip = flipTip(i);
        const f = FLIPPERS[i];
        kit.emit(tip.x, tip.y, 10, { kind: "spark", colors: ["#fff0a6", "#fdf6e2", "#ff9db4"], speed: 120, angle: -Math.PI / 2 - f.dir * 0.4, spread: 1.1, gravity: 260, life: 0.4, size: 0.22, stretch: 0.01 });
        kit.emit(f.x, f.y, 3, { kind: "glow", color: "#e84a5f", speed: 20, life: 0.3, size: 0.3 });
      }

      // Lamp bank and chasing rail bulbs
      const lit = clampNum(modeState.letters_lit, 1, 5, 4);
      pixi.letters.forEach((s, i) => {
        s.alpha = i < lit ? 0.35 + 0.15 * Math.sin(time * 5 + i) + S.jackpotPulse * 0.4 : 0.04;
      });
      const chase = Math.floor(time * (10 + S.fever * 14));
      const nL = CHASE_L.length;
      pixi.chase.forEach((s, k) => {
        const r = k < nL ? 0 : 1;
        const idx = k % nL;
        s.alpha = (idx + chase + r * 3) % 4 === 0 ? 0.6 : 0;
      });

      // Tilt warning: red wash on the playfield edges (kept out of the centre band)
      pixi.tiltL.alpha = S.tilt * 0.6;
      pixi.tiltR.alpha = S.tilt * 0.6;
      if (S.pendingTilt) {
        S.pendingTilt = false;
        kit.ripple(240, 130, 18, 0.4);
      }

      // Multiball fever confetti raining from the backbox
      if (S.pendingFever > 0) {
        S.pendingFever -= 1;
        const k = 0.4 + calm * 0.6;
        kit.emit(130, 30, Math.round(40 * k), { kind: "square", colors: FEVER_COLORS, speed: 150, angle: Math.PI * 0.3, spread: 1.2, gravity: 160, life: 1.6, size: 0.38, spin: 16 });
        kit.emit(350, 30, Math.round(40 * k), { kind: "square", colors: FEVER_COLORS, speed: 150, angle: Math.PI * 0.7, spread: 1.2, gravity: 160, life: 1.6, size: 0.38, spin: 16 });
        kit.shockwave(240, 45, { color: "#fad02c", radius: 90, life: 0.7, alpha: 0.5 + calm * 0.4 });
      }
      if (S.fever > 0.3 && Math.random() < S.fever * 0.5 * calm) {
        kit.emit(100 + Math.random() * 280, 28, 2, { kind: "square", colors: FEVER_COLORS, speed: 30, angle: Math.PI / 2, spread: 0.6, gravity: 90, life: 1.4, size: 0.3, spin: 12 });
      }
    },

    onEventPixi(ev, kit) {
      const calm = 1 - (kit.calm || 0);
      if (ev.type === "pinball_bumper_hit") {
        for (const bp of BUMPERS) {
          kit.shockwave(bp.x, bp.y, { color: bp.col, radius: 46, life: 0.45 });
        }
        kit.emit(240, 110, Math.round(16 + calm * 20), { kind: "glow", colors: ["#fad02c", "#e84a5f", "#2b7de0"], speed: 120, life: 0.6, size: 0.3 });
        if ((Number(ev.multiball) || 0) >= 3) S.pendingFever = Math.min(4, S.pendingFever + 1);
      } else if (ev.type === "pinball_tilt_warn") {
        kit.emit(92, 130, 12, { kind: "shard", colors: ["#e84a5f", "#5a1c3e"], speed: 60, gravity: 200, life: 0.6, size: 0.26, spin: 10 });
        kit.emit(388, 130, 12, { kind: "shard", colors: ["#e84a5f", "#5a1c3e"], speed: 60, gravity: 200, life: 0.6, size: 0.26, spin: 10 });
      }
    },

    disposePixi() {
      pixi.kit = null;
      pixi.ballHalos = null;
      pixi.bumpers = null;
      pixi.letters = null;
      pixi.chase = null;
      pixi.tiltL = null;
      pixi.tiltR = null;
    }
  };
}
