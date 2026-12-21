// Mode 5: Gravity Pegboard — Neon-Brass Tokyo Pachinko Cabinet
// Primary Engine: ENGINE_B_PIXI_GPU2D (PixiJS v8 + Native WebGL2 2,600-Particle Additive GPU Overlay)
// Fallback / Preview: ENGINE_E_CANVAS_ART (BRUSHED_TACTILE_DIORAMA)
// Readability Surface: dark-frosted
// Strictly ZERO SVGs, ZERO Unicode emojis, and ZERO pure #000000/#FFFFFF shading.

import {
  drawDiegeticBar,
  drawForegroundFrame,
  drawNativePipelineDome,
  drawSmoothVolumetricCone,
  drawTexturedBevelPanel,
  hexAlpha,
  traceRoundRect
} from "../../live-stage.js?v=7";

function drawBrassWheel(ctx, cx, cy, r, teeth, angle, rimCol = "#f2c45a", coreCol = "#3b2c20") {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(angle);
  ctx.fillStyle = rimCol;
  ctx.strokeStyle = "#161a2e";
  ctx.lineWidth = 1.1;
  for (let i = 0; i < teeth; i += 1) {
    const a = (i / teeth) * Math.PI * 2;
    ctx.save();
    ctx.rotate(a);
    ctx.fillRect(-2.2, -r - 2.6, 4.4, 3.6);
    ctx.restore();
  }
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = coreCol;
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.45, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

export function createMode() {
  const pegs = [];
  for (let r = 0; r < 6; r += 1) {
    const cols = r % 2 === 0 ? 7 : 6;
    const sx = 240 - ((cols - 1) * 24) * 0.5;
    for (let c = 0; c < cols; c += 1) {
      pegs.push({ x: sx + c * 24, y: 68 + r * 22, lit: 0 });
    }
  }
  let orbs = [];
  const SLOTS = [10, 25, 50, 100, 50, 25, 10];
  const pixi = {};

  return {
    id: "gravity_pegboard",
    name: "Gravity Pegboard",
    engine: "ENGINE_B_PIXI_GPU2D",
    fallbackEngine: "ENGINE_E_CANVAS_ART",
    pipeline: "BRUSHED_TACTILE_DIORAMA",
    readabilitySurface: "dark-frosted",
    primary: "#e84a5f",
    accent: "#f7c631",

    onEnter() {
      orbs = [];
    },
    onEvent(ev, stage) {
      if (ev.type === "orb_queued") {
        stage.audio?.play("peg_chime");
      } else if (ev.type === "pegboard_slot_drop") {
        stage.audio?.play("bumper_bell", { pan: ev.team === "A" ? -0.35 : 0.35 });
        const slot = Math.max(1, Math.min(5, Number(ev.slot) || 3));
        orbs.push({
          team: ev.team || "A",
          golden: (Number(ev.points) || 0) >= 45,
          points: Number(ev.points) || 35,
          x: 192 + (slot - 1) * 24,
          y: 40,
          vx: (Math.random() - 0.5) * 18,
          vy: 16,
          targetX: 240 + (slot - 3) * 22
        });
      } else if (ev.type === "bumper_relit") {
        stage.audio?.play("glass_chime");
      } else if (ev.type === "pegboard_drop") {
        const drop = stage.snapshot?.room?.mode_state?.last_drop;
        if (!drop) return;
        for (const tk of ["A", "B"]) {
          (drop.drops?.[tk] || []).forEach((item, idx) => {
            orbs.push({
              team: tk,
              golden: Boolean(item.golden),
              points: item.points,
              x: (tk === "A" ? 210 : 270) + (Math.random() - 0.5) * 24,
              y: 44 - idx * 8,
              vx: (Math.random() - 0.5) * 24,
              vy: 12,
              targetX: 240 + (item.slot - 3) * 24
            });
          });
        }
      }
    },
    step({ dt, stage, isPreview }) {
      for (const peg of pegs) peg.lit = Math.max(0, peg.lit - dt * 3.5);
      if (orbs.length < 3 && Math.random() < dt * (isPreview ? 3.2 : 1.1)) {
        orbs.push({
          team: Math.random() > 0.5 ? "A" : "B",
          golden: Math.random() > 0.55,
          points: 50,
          x: 220 + Math.random() * 40,
          y: 42,
          vx: (Math.random() - 0.5) * 20,
          vy: 14,
          targetX: 240 + (Math.floor(Math.random() * 5) - 2) * 24
        });
      }
      const keep = [];
      for (const o of orbs) {
        o.vy += 210 * dt;
        o.vx = o.vx * 0.98 + (o.targetX - o.x) * 1.6 * dt;
        o.x += o.vx * dt;
        o.y += o.vy * dt;
        for (const peg of pegs) {
          const dx = o.x - peg.x;
          const dy = o.y - peg.y;
          const d = Math.hypot(dx, dy);
          if (d > 0.01 && d < 7) {
            o.x = peg.x + (dx / d) * 7;
            o.y = peg.y + (dy / d) * 7;
            o.vx = (dx / d) * 52 + (o.targetX - o.x) * 0.5;
            o.vy = -Math.abs(o.vy) * 0.48;
            if (peg.lit < 0.2 && !isPreview) stage.audio?.play("peg_chime");
            peg.lit = 1;
            stage.vfx.burstSparks(peg.x, peg.y, 4, { color: "#fae69e", speed: 60, maxLife: 0.2 });
          }
        }
        if (o.y >= 216) {
          if (o.golden && !isPreview) stage.audio?.play("coin_cascade", { count: 3 });
          stage.vfx.burstConfetti(o.x, 216, o.golden ? 14 : 6);
          if (!isPreview) stage.vfx.spawnCallout(o.x, 202, `+${o.points}`, { color: o.golden ? "#fff0a6" : "#8cf2ff" });
        } else {
          keep.push(o);
        }
      }
      orbs = keep;
    },
    renderLayer0({ ctx, W, H, tension, time }) {
      drawNativePipelineDome(ctx, W, H, "BRUSHED_TACTILE_DIORAMA", ["#1b122e", "#2d1d4a", "#4a2759"], tension, time);
    },
    renderLayer1({ ctx, W }) {
      for (let x = 18; x < W; x += 72) {
        drawTexturedBevelPanel(ctx, x, 64, 42, 165, { baseColor: "#242242", textureId: "brushed_metal", radius: 5, rivets: true });
      }
    },
    renderLayer2({ ctx, time }) {
      drawBrassWheel(ctx, 92, 135, 19, 10, time * 2.1, "#f2c45a", "#4f321e");
      drawBrassWheel(ctx, 388, 135, 19, 10, -time * 2.1, "#f2c45a", "#4f321e");
    },
    renderLayer3({ ctx, glowCtx, H }) {
      drawSmoothVolumetricCone(ctx, glowCtx, 240, 12, 240, H, 120, 210, "#ff9de6", 0.14);
    },
    renderLayer4({ ctx, time }) {
      for (let i = 0; i < 15; i += 1) {
        const lit = (i + Math.floor(time * 8)) % 2 === 0;
        ctx.fillStyle = lit ? "#fdf6e2" : "#e84a5f";
        ctx.beginPath();
        ctx.arc(138 + i * 14.5, 24, 2.1, 0, Math.PI * 2);
        ctx.fill();
      }
    },
    renderLayer5({ ctx, modeState }) {
      drawTexturedBevelPanel(ctx, 126, 16, 228, 236, {
        baseColor: "#824e2c",
        litColor: "#c98b56",
        textureId: "oak_wood",
        textureAlpha: 0.34,
        radius: 8,
        rivets: true
      });
      traceRoundRect(ctx, 138, 32, 204, 204, 5);
      ctx.fillStyle = "#161233";
      ctx.fill();

      for (const peg of pegs) {
        ctx.fillStyle = peg.lit > 0.1 ? "#fdf6e2" : "#f2c45a";
        ctx.beginPath();
        ctx.arc(peg.x, peg.y, peg.lit > 0.1 ? 3.1 : 2.3, 0, Math.PI * 2);
        ctx.fill();
      }

      SLOTS.forEach((v, idx) => {
        const sx = 240 + (idx - 3) * 24;
        drawTexturedBevelPanel(ctx, sx - 11, 214, 22, 18, {
          baseColor: v === 100 ? "#c98a2c" : "#2b3b5e",
          textureId: "brushed_metal",
          radius: 3
        });
      });

      drawTexturedBevelPanel(ctx, 18, 96, 86, 68, { baseColor: "#4a2736", textureId: "oak_wood", radius: 5 });
      drawTexturedBevelPanel(ctx, 376, 96, 86, 68, { baseColor: "#223659", textureId: "oak_wood", radius: 5 });
      drawDiegeticBar(ctx, null, {
        x: 22,
        y: 142,
        w: 78,
        h: 12,
        ratio: 1,
        colorA: "#d9264e",
        colorB: "#ff7a8a",
        label: `R:${modeState.team_scores?.A ?? modeState.score_a ?? 0}`
      });
      drawDiegeticBar(ctx, null, {
        x: 380,
        y: 142,
        w: 78,
        h: 12,
        ratio: 1,
        colorA: "#1f4bc4",
        colorB: "#8cf2ff",
        label: `B:${modeState.team_scores?.B ?? modeState.score_b ?? 0}`
      });
    },
    renderLayer6({ drawScanlineReflection }) {
      drawScanlineReflection(236, 16, 0.22, 0.8, (rCtx) => {
        rCtx.fillStyle = "#fae69e";
        rCtx.fillRect(150, 216, 180, 14);
      });
    },
    renderLayer7({ ctx, glowCtx }) {
      for (const o of orbs) {
        const col = o.golden ? "#fad02c" : o.team === "A" ? "#ff6b8b" : "#5ec8f8";
        ctx.fillStyle = col;
        ctx.beginPath();
        ctx.arc(o.x, o.y, 4.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#fdf6e2";
        ctx.beginPath();
        ctx.arc(o.x - 1.3, o.y - 1.3, 1.3, 0, Math.PI * 2);
        ctx.fill();
        if (glowCtx) {
          glowCtx.fillStyle = hexAlpha(col, 0.55);
          glowCtx.beginPath();
          glowCtx.arc(o.x, o.y, 8, 0, Math.PI * 2);
          glowCtx.fill();
        }
      }
      ctx.save();
      ctx.fillStyle = "rgba(253, 246, 226, 0.07)";
      ctx.beginPath();
      ctx.moveTo(152, 32);
      ctx.lineTo(186, 32);
      ctx.lineTo(142, 168);
      ctx.lineTo(138, 128);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    },
    renderLayer8({ ctx, W, H, time }) {
      drawForegroundFrame(ctx, W, H, time, "pillars");
    },
    renderLayer9({ setAmbient, addLight }) {
      setAmbient("#140c29", 0.22);
      addLight(240, 130, 118, "#ff9de6", 0.65, 0.05);
      for (const o of orbs) {
        addLight(o.x, o.y, 24, o.golden ? "#fae69e" : "#8cf2ff", 0.78, 0);
      }
    },

    // ===== ENGINE B GPU 2D LAYER (PixiJS v8) =====
    // Camera-aligned with the canvas above, so every halo sits exactly on its simulated peg/orb.
    setupPixi(kit) {
      pixi.kit = kit;
      pixi.pegHalos = pegs.map((peg) => {
        const s = kit.makeGlowSprite("#fae69e", 0.22);
        s.x = peg.x;
        s.y = peg.y;
        s.alpha = 0;
        return s;
      });
      pixi.slotGlows = SLOTS.map((v, idx) => {
        const s = kit.makeGlowSprite(v === 100 ? "#fad02c" : "#8cf2ff", v === 100 ? 0.7 : 0.45);
        s.x = 240 + (idx - 3) * 24;
        s.y = 223;
        s.alpha = 0.18;
        return s;
      });
      pixi.marquee = Array.from({ length: 15 }, (_, i) => {
        const s = kit.makeGlowSprite(i % 2 ? "#e84a5f" : "#fae69e", 0.16);
        s.x = 138 + i * 14.5;
        s.y = 24;
        return s;
      });
      pixi.wheelGlowL = kit.makeGlowSprite("#f2c45a", 0.9);
      pixi.wheelGlowL.position.set(92, 135);
      pixi.wheelGlowR = kit.makeGlowSprite("#f2c45a", 0.9);
      pixi.wheelGlowR.position.set(388, 135);
      pixi.orbGlows = new Map();
    },
    updatePixi(kit, { time, revealCalm }) {
      if (!pixi.pegHalos) return;
      for (let i = 0; i < pegs.length; i += 1) {
        const lit = pegs[i].lit;
        pixi.pegHalos[i].alpha = lit * 0.95;
        pixi.pegHalos[i].scale.set(0.16 + lit * 0.22);
      }
      const chase = Math.floor(time * 8);
      pixi.marquee.forEach((s, i) => {
        s.alpha = (i + chase) % 2 === 0 ? 0.75 : 0.18;
      });
      pixi.slotGlows.forEach((s, idx) => {
        const pulse = 0.18 + 0.12 * Math.sin(time * 3 + idx);
        s.alpha = Math.max(pulse, s.alpha - 0.02);
      });
      pixi.wheelGlowL.alpha = 0.22 + 0.08 * Math.sin(time * 2.1);
      pixi.wheelGlowR.alpha = pixi.wheelGlowL.alpha;

      // Orb halos + comet trails (glow sprite pool keyed by orb object)
      const seen = new Set();
      for (const o of orbs) {
        seen.add(o);
        let s = pixi.orbGlows.get(o);
        if (!s) {
          s = kit.makeGlowSprite(o.golden ? "#fad02c" : o.team === "A" ? "#ff6b8b" : "#5ec8f8", o.golden ? 0.55 : 0.4);
          pixi.orbGlows.set(o, s);
        }
        s.x = o.x;
        s.y = o.y;
        s.alpha = 0.9 - revealCalm * 0.4;
        kit.trail(o.x, o.y, o.vx, o.vy, o.golden ? "#fae69e" : o.team === "A" ? "#ff9db4" : "#9ee6ff", o.golden ? 0.3 : 0.22);
        if (o.golden && Math.random() < 0.35) {
          kit.emit(o.x, o.y, 1, { kind: "spark", color: "#fff0a6", speed: 18, life: 0.35, size: 0.22 });
        }
        if (o.y > 205 && !o._landed) {
          o._landed = true;
          const idx = Math.max(0, Math.min(6, Math.round((o.x - 240) / 24) + 3));
          pixi.slotGlows[idx].alpha = 1;
          kit.emit(o.x, 216, o.golden ? 46 : 18, {
            kind: o.golden ? "square" : "glow",
            colors: o.golden ? ["#fad02c", "#fff0a6", "#f2a93b"] : ["#8cf2ff", "#fdf2c4"],
            speed: o.golden ? 150 : 90,
            angle: -Math.PI / 2,
            spread: Math.PI * 0.9,
            gravity: 260,
            life: 0.9,
            size: o.golden ? 0.38 : 0.28,
            spin: 12
          });
          if (o.golden) kit.shockwave(o.x, 218, { color: "#fad02c", radius: 46, life: 0.5 });
        }
      }
      for (const [o, s] of pixi.orbGlows) {
        if (!seen.has(o)) {
          s.destroy();
          pixi.orbGlows.delete(o);
        }
      }
    },
    onEventPixi(ev, kit) {
      if (ev.type === "pegboard_drop") {
        kit.shockwave(240, 40, { color: "#ff9de6", radius: 120, life: 0.7, ripple: true });
        kit.emit(240, 40, 60, { kind: "spark", colors: ["#fae69e", "#ff9de6", "#8cf2ff"], speed: 160, life: 0.7, size: 0.3, stretch: 0.01 });
      } else if (ev.type === "orb_queued") {
        kit.emit(ev.team === "B" ? 270 : 210, 40, 10, { color: ev.team === "B" ? "#5ec8f8" : "#ff6b8b", speed: 50, life: 0.5 });
      }
    },
    disposePixi() {
      pixi.kit = null;
      pixi.pegHalos = null;
      pixi.slotGlows = null;
      pixi.marquee = null;
      pixi.orbGlows = null;
    }
  };
}

export default createMode;
