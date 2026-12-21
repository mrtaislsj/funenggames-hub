// Mode 22: Torch Relay Track — Floodlit Twilight Stadium Oval & Fiery Baton Trails
// Primary Engine: ENGINE_B_PIXI_GPU2D (PixiJS v8 + WebGL 2 2,600-Particle Instanced GPU Batcher)
// Fallback / Preview: ENGINE_E_CANVAS_ART (NEON_HYPER_ARCADE)
// Readability Surface: dark-frosted
// Strictly ZERO SVGs, ZERO Unicode emojis, and ZERO pure #000000/#FFFFFF shading.

import {
  drawArticulatedAvatar,
  drawDiegeticBar,
  drawForegroundFrame,
  drawNativePipelineDome,
  drawSmoothVolumetricCone,
  drawTexturedBevelPanel,
  hexAlpha
} from "../../live-stage.js?v=7";

function clampNum(val, lo, hi, fallback) {
  const n = Number(val);
  return Number.isFinite(n) ? Math.max(lo, Math.min(hi, n)) : fallback;
}

const TOWERS = [58, 180, 300, 422];
const TRACK_Y = 150;
const LANE_A = 168;
const LANE_B = 198;
const COL_A = "#f97316";
const COL_B = "#14c2e8";

export function createMode() {
  // Pre-computed rain puddles on the wet track surface.
  const PUDDLES = [
    { x: 96, y: 186, w: 34, h: 4 },
    { x: 230, y: 214, w: 46, h: 5 },
    { x: 352, y: 180, w: 28, h: 3.5 },
    { x: 150, y: 236, w: 40, h: 5 },
    { x: 404, y: 222, w: 36, h: 4.5 }
  ];

  // Shared runner state (canvas + GPU read the same positions).
  const RUN = [
    { team: "A", x: 52, y: LANE_A, vx: 0, col: COL_A, boost: 0, stumble: 0 },
    { team: "B", x: 52, y: LANE_B, vx: 0, col: COL_B, boost: 0, stumble: 0 }
  ];
  const S = { calm: 0, handoff: 0, lapA: 58, lapB: 50 };
  const pixi = {};

  function runnerFor(team) {
    return team === "B" ? RUN[1] : RUN[0];
  }

  return {
    id: "torch_relay",
    name: "Torch Relay Track",
    engine: "ENGINE_B_PIXI_GPU2D",
    fallbackEngine: "ENGINE_E_CANVAS_ART",
    pipeline: "NEON_HYPER_ARCADE",
    readabilitySurface: "dark-frosted",
    primary: "#f97316",
    accent: "#14c2e8",

    onEventGpu2D(ev, gpuOverlay) {
      const col = ev.team === "B" ? "#14c2e8" : "#f97316";
      gpuOverlay.burstNormalized(0.55, ev.team === "B" ? 0.72 : 0.62, ev.type === "torch_handoff" ? 130 : 52, {
        colors: [col, "#fad02c", "#fdf6e2"],
        speed: 0.48,
        size: 13
      });
    },

    onEvent(ev, stage) {
      if (ev.type === "torch_boost" || ev.type === "baton_pass_surge") {
        stage?.audio?.play?.(ev.type === "baton_pass_surge" ? "flame_surge" : "turbo_sweep");
        runnerFor(ev.team).boost = 1;
      } else if (ev.type === "pennant_cheer_boost") {
        stage?.audio?.play?.("stadium_cheer");
        runnerFor(ev.team).boost = 0.6;
      } else if (ev.type === "torch_handoff") {
        stage?.audio?.play?.("baton_whoosh");
        stage?.audio?.play?.("crowd_cheer");
        stage?.vfx?.spawnCallout?.(240, 122, "HANDOFF!", { color: "#fad02c" });
        S.handoff = 1;
      } else if (ev.type === "hurdle_stumble") {
        stage?.audio?.play?.("wrong_buzz");
        runnerFor(ev.team).stumble = 1;
      }
    },

    step({ dt, vfx, W, H, modeState, stage }) {
      S.calm = Math.max(0, Math.min(1, stage?.revealCalm || 0));
      if (Math.random() < dt * 8 * (1 - S.calm * 0.8)) vfx.spawnSpeedLines(W, H, -1, 1, "#fad02c");
      S.lapA = clampNum(modeState.lap_a, 0, 100, 58);
      S.lapB = clampNum(modeState.lap_b, 0, 100, 50);
      S.handoff = Math.max(0, S.handoff - dt * 1.5);
      const idt = dt > 0 ? 1 / dt : 0;
      for (let i = 0; i < 2; i += 1) {
        const r = RUN[i];
        const tx = 52 + ((i === 0 ? S.lapA : S.lapB) / 100) * 372;
        const nx = r.x + (tx - r.x) * Math.min(1, dt * 5);
        r.vx = (nx - r.x) * idt;
        r.x = nx;
        r.boost = Math.max(0, r.boost - dt * 1.2);
        r.stumble = Math.max(0, r.stumble - dt * 1.8);
      }
    },

    renderLayer0({ ctx, W, H, tension, time }) {
      drawNativePipelineDome(ctx, W, H, "NEON_HYPER_ARCADE", ["#0a0a24", "#1b1c4d", "#36286e"], tension, time);
    },
    renderLayer1({ ctx }) {
      for (const tx of TOWERS) {
        drawTexturedBevelPanel(ctx, tx - 5, 22, 10, 96, { baseColor: "#242c54", litColor: "#eef8fc", radius: 2 });
        ctx.fillStyle = "#fdf6e2";
        ctx.fillRect(tx - 12, 18, 24, 8);
      }
    },
    renderLayer2({ ctx, W, time }) {
      drawTexturedBevelPanel(ctx, 0, 98, W, 52, { baseColor: "#171c3d", radius: 0 });
      for (let i = 0; i < 16; i += 1) {
        if ((i + Math.floor(time * 9)) % 7 === 0) {
          ctx.fillStyle = "#fdf6e2";
          ctx.beginPath();
          ctx.arc(20 + ((i * 31) % (W - 40)), 108 + (i % 3) * 12, 2.4, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    },
    renderLayer3({ ctx, glowCtx, H }) {
      drawSmoothVolumetricCone(ctx, glowCtx, 58, 22, 160, H, 16, 86, "#eef8fc", 0.13);
      drawSmoothVolumetricCone(ctx, glowCtx, 422, 22, 320, H, 16, 86, "#9bf8ff", 0.13);
    },
    renderLayer4({ ctx, W }) {
      ctx.strokeStyle = "#fad02c";
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(W - 48, 148);
      ctx.lineTo(W - 48, 224);
      ctx.stroke();
    },
    renderLayer5({ ctx, W, H }) {
      const track = ctx.createLinearGradient(0, 150, 0, H);
      track.addColorStop(0, "#751f47");
      track.addColorStop(1, "#3b1230");
      ctx.fillStyle = track;
      ctx.fillRect(0, 150, W, H - 150);
      ctx.strokeStyle = "rgba(253, 246, 226, 0.45)";
      ctx.lineWidth = 1.4;
      for (const ly of [176, 204, 230]) {
        ctx.beginPath();
        ctx.moveTo(0, ly);
        ctx.lineTo(W, ly);
        ctx.stroke();
      }
    },
    // L6: Rain-slick track mirroring floodlights and stands, puddle glints, runner reflections + shadows.
    renderLayer6({ ctx, time, isPreview, drawScanlineReflection }) {
      drawScanlineReflection(TRACK_Y + 1, 70, 0.3, 1.8, (rCtx) => {
        // Stand edge and flashbulbs mirror at the track lip
        rCtx.fillStyle = "#2a2f5e";
        rCtx.fillRect(0, 140, 480, 10);
        // Floodlight heads remapped near the lip so they streak down the wet asphalt
        for (let t = 0; t < TOWERS.length; t += 1) {
          const tx = TOWERS[t];
          const col = t < 2 ? "#eef8fc" : "#9bf8ff";
          rCtx.fillStyle = col;
          rCtx.fillRect(tx - 11, 136, 22, 6);
          rCtx.fillStyle = hexAlpha(col, 0.4);
          rCtx.fillRect(tx - 4, 92, 8, 44);
        }
        // Torch flames as long warm streaks
        for (let i = 0; i < 2; i += 1) {
          const r = RUN[i];
          rCtx.fillStyle = hexAlpha(i === 0 ? "#fad02c" : "#ffb86b", 0.85);
          rCtx.fillRect(r.x + 6, 104 + i * 10, 6, 40 - i * 10);
        }
      });
      // Puddles: dark glassy pools with floodlight glints
      for (let p = 0; p < PUDDLES.length; p += 1) {
        const pd = PUDDLES[p];
        ctx.fillStyle = "rgba(20, 16, 48, 0.45)";
        ctx.beginPath();
        ctx.ellipse(pd.x, pd.y, pd.w * 0.5, pd.h, 0, 0, Math.PI * 2);
        ctx.fill();
        const shimmer = 0.25 + 0.2 * Math.sin(time * 3 + p * 1.7);
        ctx.fillStyle = `rgba(238, 248, 252, ${shimmer.toFixed(3)})`;
        ctx.fillRect(pd.x - pd.w * 0.3 + Math.sin(time * 2 + p) * 3, pd.y - 0.6, pd.w * 0.35, 1);
        if (!isPreview) {
          const rr = ((time * 0.8 + p * 0.37) % 1);
          ctx.strokeStyle = `rgba(155, 248, 255, ${((1 - rr) * 0.3).toFixed(3)})`;
          ctx.lineWidth = 0.7;
          ctx.beginPath();
          ctx.ellipse(pd.x + pd.w * 0.15, pd.y, 2 + rr * 8, 0.8 + rr * 2, 0, 0, Math.PI * 2);
          ctx.stroke();
        }
      }
      // Runner reflections (inverted, faded) and grounded contact shadows
      for (let i = 0; i < 2; i += 1) {
        const r = RUN[i];
        ctx.save();
        ctx.globalAlpha = 0.2;
        ctx.translate(0, r.y * 2 + 2);
        ctx.scale(1, -1);
        drawArticulatedAvatar(ctx, null, { x: r.x, y: r.y, scale: 1.45, color: r.col, pose: "cheer", anim: time * 2, label: "" });
        ctx.restore();
        const fg = ctx.createLinearGradient(0, r.y + 2, 0, r.y + 24);
        fg.addColorStop(0, hexAlpha("#fad02c", 0.32));
        fg.addColorStop(1, hexAlpha("#fad02c", 0));
        ctx.fillStyle = fg;
        ctx.fillRect(r.x + 6.5, r.y + 2, 5, 22);
        ctx.fillStyle = "rgba(10, 8, 30, 0.5)";
        ctx.beginPath();
        ctx.ellipse(r.x, r.y + 1.5, 11, 2.8, 0, 0, Math.PI * 2);
        ctx.fill();
        // Floodlight cross-shadows fanning away from the two main towers
        ctx.fillStyle = "rgba(10, 8, 30, 0.18)";
        ctx.beginPath();
        ctx.ellipse(r.x + (r.x - 180) * 0.06, r.y + 2.5, 15, 2, 0, 0, Math.PI * 2);
        ctx.fill();
      }
    },
    renderLayer7({ ctx, glowCtx, time }) {
      const lapA = S.lapA;
      const lapB = S.lapB;

      const drawRunner = (r) => {
        const rx = r.x;
        const y = r.y + Math.sin(r.stumble * 18) * r.stumble * 2;
        const len = 56 + r.boost * 30;
        const rg = ctx.createLinearGradient(rx - len - 2, y, rx, y);
        rg.addColorStop(0, hexAlpha(r.col, 0));
        rg.addColorStop(1, hexAlpha(r.col, 0.65));
        ctx.fillStyle = rg;
        ctx.fillRect(rx - len - 2, y - 5, len, 8);

        drawArticulatedAvatar(ctx, glowCtx, {
          x: rx,
          y,
          scale: 1.45,
          color: r.col,
          pose: "cheer",
          anim: time * 2,
          label: ""
        });
        // Torch: handle + layered flame tongue
        ctx.fillStyle = "#8a5a2a";
        ctx.fillRect(rx + 8, y - 6, 2, 6);
        const fl = Math.sin(time * 16 + r.y) * 0.8;
        ctx.fillStyle = "#f97316";
        ctx.beginPath();
        ctx.moveTo(rx + 5.5, y - 7);
        ctx.quadraticCurveTo(rx + 7 - fl, y - 16 - r.boost * 4, rx + 10 + fl, y - 18 - r.boost * 5);
        ctx.quadraticCurveTo(rx + 13, y - 11, rx + 12.5, y - 7);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = "#fad02c";
        ctx.beginPath();
        ctx.arc(rx + 9, y - 8, 3.8 + fl, 0, Math.PI * 2);
        ctx.fill();
        if (glowCtx) {
          glowCtx.fillStyle = r.col;
          glowCtx.beginPath();
          glowCtx.arc(rx + 9, y - 8, 10, 0, Math.PI * 2);
          glowCtx.fill();
        }
      };

      drawRunner(RUN[0]);
      drawRunner(RUN[1]);

      drawDiegeticBar(ctx, glowCtx, { x: 24, y: 242, w: 176, h: 13, ratio: lapA / 100, colorA: "#f97316", colorB: "#fad02c", label: "BLAZE LEG", valueText: `${lapA}%` });
      drawDiegeticBar(ctx, glowCtx, { x: 280, y: 242, w: 176, h: 13, ratio: lapB / 100, colorA: "#14c2e8", colorB: "#9bf8ff", label: "VOLT LEG", valueText: `${lapB}%` });
    },
    renderLayer8({ ctx, W, H, time }) {
      drawForegroundFrame(ctx, W, H, time, "girders");
    },
    renderLayer9({ setAmbient, addLight }) {
      setAmbient("#0b0924", 0.22);
      addLight(180, 40, 110, "#eef8fc", 0.65, 0.03);
      addLight(300, 40, 110, "#9bf8ff", 0.65, 0.03);
      for (let i = 0; i < 2; i += 1) {
        const r = RUN[i];
        addLight(r.x + 9, r.y - 8, 34 + r.boost * 14, "#f97316", 0.7, 0.18);
      }
    },

    // ===== ENGINE B GPU 2D LAYER (PixiJS v8) =====
    // Living torch fire + comet trails on each runner, floodlight blooms and stadium flashbulbs.
    setupPixi(kit) {
      pixi.kit = kit;
      pixi.flames = RUN.map((r) => kit.makeGlowSprite(r.team === "A" ? "#f97316" : "#ffb86b", 0.5));
      pixi.flameCores = RUN.map(() => kit.makeGlowSprite("#fad02c", 0.22));
      pixi.floods = TOWERS.map((tx, t) => {
        const s = kit.makeGlowSprite(t < 2 ? "#eef8fc" : "#9bf8ff", 0.75);
        s.position.set(tx, 22);
        return s;
      });
      pixi.floodPools = TOWERS.map((tx, t) => {
        const s = kit.makeGlowSprite(t < 2 ? "#eef8fc" : "#9bf8ff", 1.1);
        s.position.set(tx < 240 ? tx + 90 : tx - 90, 200);
        s.scale.set(1.3, 0.35);
        return s;
      });
      pixi.finish = kit.makeGlowSprite("#fad02c", 0.6);
      pixi.finish.position.set((kit.W || 480) - 48, 186);
    },
    updatePixi(kit, { time, dt, revealCalm }) {
      if (!pixi.flames) return;
      const calm = revealCalm || 0;
      const dim = 1 - calm * 0.55;
      for (let i = 0; i < 2; i += 1) {
        const r = RUN[i];
        const fx = r.x + 9;
        const fy = r.y - 9;
        const fl = 0.85 + 0.15 * Math.sin(time * 16 + i * 2);
        pixi.flames[i].position.set(fx, fy);
        pixi.flames[i].scale.set((0.42 + r.boost * 0.25) * fl);
        pixi.flames[i].alpha = 0.75 * dim;
        pixi.flameCores[i].position.set(fx, fy + 1);
        pixi.flameCores[i].alpha = 0.9 * dim;
        if (Math.random() < dt * (26 + r.boost * 30) * dim) {
          kit.emit(fx, fy - 2, 1, { kind: "glow", colors: ["#f97316", "#fad02c", "#ff5a2a"], speed: 26, angle: -Math.PI / 2, spread: 0.7, gravity: -60, life: 0.55, size: 0.22, endSize: 0.05 });
        }
        if (Math.random() < dt * 8 * dim) {
          kit.emit(fx, fy - 4, 1, { kind: "spark", color: "#fad02c", speed: 40, angle: -Math.PI / 2 - 0.4, spread: 0.8, gravity: 40, life: 0.6, size: 0.12 });
        }
        if (r.vx > 4 || r.boost > 0.1) {
          kit.trail(fx, fy, -120 - r.boost * 160, 0, i === 0 ? "#f97316" : "#14c2e8", 0.24 + r.boost * 0.12);
        }
      }
      for (let t = 0; t < TOWERS.length; t += 1) {
        const fk = 0.9 + 0.1 * Math.sin(time * 13 + t * 3.1);
        pixi.floods[t].alpha = 0.55 * fk * dim;
        pixi.floodPools[t].alpha = 0.08 * fk;
      }
      pixi.finish.alpha = (0.3 + 0.15 * Math.sin(time * 4)) * dim;
      // Crowd camera flashbulbs in the stands (kept out of the reveal centre band by the calm gate)
      if (calm < 0.5 && Math.random() < dt * 5) {
        kit.halo(20 + Math.random() * 440, 104 + Math.random() * 40, "#fdf6e2", 0.22, 0.9, 0.12);
      }
    },
    onEventPixi(ev, kit) {
      const r = runnerFor(ev.team);
      const col = ev.team === "B" ? COL_B : COL_A;
      if (ev.type === "torch_handoff") {
        kit.shockwave(r.x + 9, r.y - 8, { color: "#fad02c", radius: 60, life: 0.6, ripple: true });
        kit.emit(r.x + 9, r.y - 8, 40, { kind: "glow", colors: ["#f97316", "#fad02c", col], speed: 120, angle: -Math.PI / 2, spread: Math.PI * 1.2, gravity: 60, life: 0.8, size: 0.3 });
        kit.emit(r.x, r.y - 10, 24, { kind: "square", colors: [col, "#fad02c", "#fdf6e2"], speed: 110, angle: -Math.PI / 2, spread: Math.PI * 0.8, gravity: 200, life: 1, size: 0.3, spin: 12 });
      } else if (ev.type === "torch_boost") {
        kit.emit(r.x - 6, r.y - 6, 26, { kind: "streak", colors: [col, "#fad02c"], speed: 200, angle: Math.PI, spread: 0.35, life: 0.4, size: 0.3, stretch: 0.015 });
        kit.shockwave(r.x, r.y - 6, { color: col, radius: 34, life: 0.35 });
      } else if (ev.type === "hurdle_stumble") {
        kit.emit(r.x, r.y, 16, { kind: "shard", colors: ["#3b1230", "#751f47", "#9bf8ff"], speed: 70, angle: -Math.PI / 2, spread: Math.PI * 0.9, gravity: 220, life: 0.6, size: 0.22, spin: 10 });
        kit.shockwave(r.x, r.y + 1, { color: "#9bf8ff", radius: 24, life: 0.35 });
      }
    },
    disposePixi() {
      pixi.kit = null;
      pixi.flames = null;
      pixi.flameCores = null;
      pixi.floods = null;
      pixi.floodPools = null;
      pixi.finish = null;
    }
  };
}
