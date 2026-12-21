// Mode 12: UFO Tractor Snap — Chrome Saucer & Ground Laser Turrets
// Primary Engine: ENGINE_B_PIXI_GPU2D (PixiJS v8 + 2,600-Particle GPU Plasma Overlay)
// Fallback / Preview: ENGINE_E_CANVAS_ART (NEON_HYPER_ARCADE)
// Readability Surface: dark-frosted
// Strictly ZERO SVGs, ZERO Unicode emojis, and ZERO pure #000000/#FFFFFF shading.

import { Spring1D } from "../../live-vfx.js?v=5";
import {
  drawDiegeticBar,
  drawForegroundFrame,
  drawHolographicGrid,
  drawNativePipelineDome,
  drawSmoothVolumetricCone,
  drawTexturedBevelPanel
} from "../../live-stage.js?v=7";

const TURRETS = [92, 144, 336, 388];

export function createMode() {
  const crateSpring = new Spring1D(45, 110, 15);
  // Shared simulation state (read by both canvas layers and the GPU 2D overlay)
  const sim = { ux: 240, uy: 58, integrity: 80, crateY: 135, snapFlash: 0, zapFlash: [0, 0, 0, 0], zapQueue: 0, snapQueue: 0, pixiHandled: 0 };
  const pixi = {};
  // Pre-computed scout drone lanes for L4 (living background)
  const DRONES = [
    { lane: 34, speed: 18, phase: 0, col: "#14c2e8" },
    { lane: 48, speed: -13, phase: 160, col: "#fad02c" },
    { lane: 26, speed: 9, phase: 320, col: "#5be0a6" }
  ];

  function laserVolley(kit, calm = 1) {
    const { ux, uy } = sim;
    for (let i = 0; i < TURRETS.length; i += 1) {
      const tx = TURRETS[i];
      const ang = Math.atan2(uy + 50 - 190, ux - tx);
      sim.zapFlash[i] = 1;
      kit.emit(tx, 190, Math.round(10 * calm) + 3, { kind: "streak", colors: ["#14c2e8", "#9bf8ff", "#d8fff0"], speed: 420, angle: ang, spread: 0.08, life: 0.35, size: 0.3, stretch: 0.012 });
      kit.emit(tx, 192, 6, { kind: "spark", color: "#9bf8ff", speed: 70, life: 0.25, size: 0.2 });
    }
    kit.emit(ux, uy + 50, Math.round(18 * calm) + 4, { kind: "spark", colors: ["#5be0a6", "#14c2e8"], speed: 120, life: 0.4, size: 0.24 });
  }

  function snapStorm(kit, calm = 1) {
    const { ux, uy } = sim;
    kit.shockwave(ux, uy + 30, { color: "#5be0a6", radius: 110 * (0.5 + calm * 0.5), life: 0.7, ripple: calm > 0.5 });
    kit.shockwave(ux, 204, { color: "#14c2e8", radius: 70, life: 0.5 });
    kit.emit(ux, uy + 40, Math.round(70 * calm) + 10, { kind: "spark", colors: ["#5be0a6", "#d8fff0", "#fad02c"], speed: 220, life: 0.8, size: 0.3, gravity: 120, stretch: 0.008 });
    kit.emit(ux, uy + 90, Math.round(30 * calm) + 6, { kind: "shard", colors: ["#5be0a6", "#9bf8ff"], speed: 150, life: 0.9, size: 0.3, gravity: 200, spin: 10 });
  }

  function drawChromeSaucer(ctx, glowCtx, cx, cy, time) {
    ctx.save();
    ctx.translate(cx, cy);
    const dome = ctx.createRadialGradient(-3, -10, 2, 0, -6, 15);
    dome.addColorStop(0, "#eef8fc");
    dome.addColorStop(0.55, "#5be0a6");
    dome.addColorStop(1, "#184e59");
    ctx.fillStyle = dome;
    ctx.beginPath();
    ctx.arc(0, -3, 14, Math.PI, 0);
    ctx.closePath();
    ctx.fill();

    const hull = ctx.createLinearGradient(-34, -4, 34, 8);
    hull.addColorStop(0, "#eef8fc");
    hull.addColorStop(0.45, "#5a7099");
    hull.addColorStop(1, "#1c2242");
    ctx.fillStyle = hull;
    ctx.strokeStyle = "#9bf8ff";
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.ellipse(0, 1, 34, 8.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    for (let i = 0; i < 7; i += 1) {
      const a = (i / 7) * Math.PI + ((time * 4) % (Math.PI / 3.5));
      const lx = Math.cos(a) * 26;
      const ly = 1 + Math.sin(a) * 4.5;
      ctx.fillStyle = i % 2 === 0 ? "#5be0a6" : "#fad02c";
      ctx.beginPath();
      ctx.arc(lx, ly, 2.2, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
    if (glowCtx) {
      glowCtx.fillStyle = "rgba(91, 224, 166, 0.45)";
      glowCtx.beginPath();
      glowCtx.ellipse(cx, cy + 2, 36, 12, 0, 0, Math.PI * 2);
      glowCtx.fill();
    }
  }

  return {
    id: "ufo_tractor_snap",
    name: "UFO Tractor Snap",
    engine: "ENGINE_B_PIXI_GPU2D",
    fallbackEngine: "ENGINE_E_CANVAS_ART",
    pipeline: "NEON_HYPER_ARCADE",
    readabilitySurface: "dark-frosted",
    primary: "#5be0a6",
    accent: "#14c2e8",

    onEnter() {
      crateSpring.snap(45);
    },
    onEvent(ev, stage) {
      if (ev.type === "turret_zap") {
        stage.audio?.play("laser_zap");
        const tx = Math.random() > 0.5 ? 92 : 388;
        sim.zapQueue = Math.min(3, sim.zapQueue + 1);
        sim.zapFlash[tx === 92 ? 0 : 3] = 1;
        stage.vfx.spawnLightning(tx, 198, 240, 118, { color: "#14c2e8", thickness: 2 });
        stage.vfx.burstSparks(240, 118, 14, { color: "#5be0a6" });
      } else if (ev.type === "tractor_beam_snapped") {
        stage.audio?.play("tractor_snap");
        sim.snapQueue = Math.min(2, sim.snapQueue + 1);
        sim.snapFlash = 1;
        stage.vfx.heavyImpact(240, 130, "#5be0a6", 1.15, 206);
        stage.vfx.spawnCallout(240, 96, "BEAM SNAPPED!", { color: "#5be0a6" });
      } else if (ev.type === "tether_cable_snipped") {
        stage?.audio?.play?.("tractor_snap");
        sim.zapQueue = Math.min(3, sim.zapQueue + 1);
        stage?.vfx?.burstSparks?.(240, 124, 20, { color: "#fae27a" });
        stage?.vfx?.spawnCallout?.(240, 108, "CABLE SNIPPED!", { color: "#fae27a" });
      } else if (ev.type === "turret_battery_charged") {
        stage?.audio?.play?.("charge_sweep");
      }
    },
    step({ modeState, dt, time }) {
      crateSpring.setTarget(Number(modeState.crate_height ?? 45));
      crateSpring.step(dt);
      sim.ux = 240 + Math.sin(time * 1.8) * 10;
      sim.uy = 58 + Math.cos(time * 2.4) * 3;
      sim.integrity = Math.max(0, Math.min(100, Number(modeState.beam_integrity ?? modeState.beam_hp ?? 80)));
      sim.crateY = 182 - (Math.max(0, Math.min(100, crateSpring.value)) / 100) * 104;
      sim.snapFlash = Math.max(0, sim.snapFlash - dt * 1.6);
      for (let i = 0; i < 4; i += 1) sim.zapFlash[i] = Math.max(0, sim.zapFlash[i] - dt * 3);
    },
    renderLayer0({ ctx, W, H, tension, time }) {
      drawNativePipelineDome(ctx, W, H, "NEON_HYPER_ARCADE", ["#080b1f", "#141c45", "#273166"], tension, time);
      for (let s = 0; s < 26; s += 1) {
        ctx.fillStyle = (s + Math.floor(time * 4)) % 3 === 0 ? "#fad02c" : "#eef8fc";
        ctx.beginPath();
        ctx.arc((s * 73) % W, (s * 29) % 124, 0.9, 0, Math.PI * 2);
        ctx.fill();
      }
    },
    renderLayer1({ ctx, W }) {
      ctx.fillStyle = "#161d3d";
      ctx.beginPath();
      ctx.moveTo(0, 202);
      ctx.lineTo(86, 162);
      ctx.lineTo(188, 188);
      ctx.lineTo(312, 156);
      ctx.lineTo(W, 194);
      ctx.lineTo(W, 212);
      ctx.lineTo(0, 212);
      ctx.closePath();
      ctx.fill();
    },
    renderLayer2({ ctx, W }) {
      drawTexturedBevelPanel(ctx, 18, 168, 66, 38, { baseColor: "#1d284d", radius: 4 });
      drawTexturedBevelPanel(ctx, W - 84, 168, 66, 38, { baseColor: "#1d284d", radius: 4 });
    },
    renderLayer3({ ctx, glowCtx, time }) {
      const sway = Math.sin(time * 1.1) * 44;
      drawSmoothVolumetricCone(ctx, glowCtx, 52, 168, 180 + sway, 10, 6, 48, "#14c2e8", 0.14);
      drawSmoothVolumetricCone(ctx, glowCtx, 428, 168, 300 - sway, 10, 6, 48, "#14c2e8", 0.14);
    },
    renderLayer4({ ctx, glowCtx, time, W, isPreview }) {
      ctx.fillStyle = "rgba(74, 96, 148, 0.25)";
      ctx.beginPath();
      ctx.ellipse(120 + Math.sin(time * 0.4) * 14, 44, 52, 12, 0, 0, Math.PI * 2);
      ctx.ellipse(360 - Math.sin(time * 0.4) * 14, 52, 48, 11, 0, 0, Math.PI * 2);
      ctx.fill();
      // Scout drones patrolling the night sky with blinking nav lights
      for (let i = 0; i < DRONES.length; i += 1) {
        const d = DRONES[i];
        const span = W + 60;
        const x = ((((d.phase + time * d.speed) % span) + span) % span) - 30;
        const y = d.lane + Math.sin(time * 2 + i) * 2;
        ctx.fillStyle = "#2a3766";
        ctx.beginPath();
        ctx.ellipse(x, y, 7, 2.2, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#9bf8ff";
        ctx.fillRect(x - 2, y - 2.6, 4, 1.2);
        if (Math.sin(time * 7 + i * 2) > 0.4) {
          ctx.fillStyle = d.col;
          ctx.beginPath();
          ctx.arc(x + (d.speed > 0 ? 6 : -6), y, 1.2, 0, Math.PI * 2);
          ctx.fill();
          if (glowCtx && !isPreview) {
            glowCtx.fillStyle = "rgba(20, 194, 232, 0.35)";
            glowCtx.beginPath();
            glowCtx.arc(x, y, 6, 0, Math.PI * 2);
            glowCtx.fill();
          }
        }
      }
      // Radar dish on the left bunker sweeping the sky
      const a = Math.sin(time * 0.9) * 0.7 - Math.PI / 2;
      ctx.strokeStyle = "#5a7099";
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(51, 168);
      ctx.lineTo(51 + Math.cos(a) * 9, 168 + Math.sin(a) * 9);
      ctx.stroke();
      ctx.fillStyle = "#9bb2d9";
      ctx.beginPath();
      ctx.ellipse(51 + Math.cos(a) * 9, 168 + Math.sin(a) * 9, 6, 2.4, a + Math.PI / 2, 0, Math.PI * 2);
      ctx.fill();
    },
    renderLayer5({ ctx, glowCtx, W, H, time }) {
      drawHolographicGrid(ctx, glowCtx, W, H, 204, time, "#5be0a6", 18);
      drawTexturedBevelPanel(ctx, 206, 192, 62, 14, { baseColor: "#33436e", litColor: "#fad02c", radius: 3 });
      drawTexturedBevelPanel(ctx, 254, 182, 20, 24, { baseColor: "#d96b27", radius: 3 });
    },
    renderLayer6({ ctx, time, drawScanlineReflection }) {
      const ux = 240 + Math.sin(time * 1.8) * 10;
      drawScanlineReflection(206, 14, 0.2, 0.8, (rCtx) => {
        rCtx.fillStyle = "#5be0a6";
        rCtx.fillRect(ux - 20, 196, 40, 10);
        rCtx.fillStyle = "#d96b27";
        rCtx.fillRect(254, 186, 20, 20);
      });
      ctx.fillStyle = "rgba(91, 224, 166, 0.22)";
      ctx.beginPath();
      ctx.ellipse(ux, 206, 42, 6, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "rgba(8, 11, 31, 0.45)";
      for (const tx of TURRETS) {
        ctx.beginPath();
        ctx.ellipse(tx, 207, 12, 2.4, 0, 0, Math.PI * 2);
        ctx.fill();
      }
    },
    renderLayer7({ ctx, glowCtx, modeState, time }) {
      const ux = 240 + Math.sin(time * 1.8) * 10;
      const uy = 58 + Math.cos(time * 2.4) * 3;
      const integrity = Math.max(0, Math.min(100, Number(modeState.beam_integrity ?? modeState.beam_hp ?? 80)));

      if (integrity > 0) {
        drawSmoothVolumetricCone(ctx, glowCtx, ux, uy + 6, ux, 204, 22, 94, "#5be0a6", 0.28 * (integrity / 100) + 0.08);
      }
      drawChromeSaucer(ctx, glowCtx, ux, uy, time);

      const crateY = 182 - (Math.max(0, Math.min(100, crateSpring.value)) / 100) * 104;
      drawTexturedBevelPanel(ctx, ux - 11, crateY - 9, 22, 18, { baseColor: "#c98a2c", litColor: "#fae69e", radius: 3 });

      for (const tx of [92, 144, 336, 388]) {
        drawTexturedBevelPanel(ctx, tx - 9, 196, 18, 10, { baseColor: "#26365e", litColor: "#9bf8ff", radius: 2 });
        ctx.strokeStyle = "#9bf8ff";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(tx, 196);
        ctx.lineTo(tx + (ux - tx) * 0.08, 186);
        ctx.stroke();
      }

      drawDiegeticBar(ctx, glowCtx, {
        x: 96,
        y: 244,
        w: 288,
        h: 13,
        ratio: integrity / 100,
        colorA: "#1fb879",
        colorB: "#5be0a6",
        label: `BEAM ${integrity}%`,
        valueText: `SAVED:${modeState.crates_saved || 0}`
      });
    },
    renderLayer8({ ctx, W, H, time }) {
      drawForegroundFrame(ctx, W, H, time, "girders");
    },
    renderLayer9({ setAmbient, addLight, time }) {
      const ux = 240 + Math.sin(time * 1.8) * 10;
      setAmbient("#0a1026", 0.3);
      addLight(ux, 118, 98, "#5be0a6", 0.82, 0.08);
      addLight(240, 194, 54, "#ffd275", 0.65, 0.04);
      for (let i = 0; i < 4; i += 1) {
        if (sim.zapFlash[i] > 0.05) addLight(TURRETS[i], 192, 40, "#14c2e8", sim.zapFlash[i], 0);
      }
    },

    // ===== ENGINE B GPU 2D LAYER (PixiJS v8) =====
    // Camera-aligned with the canvas: motes ride the simulated beam, lasers fire from the drawn turrets.
    setupPixi(kit) {
      pixi.kit = kit;
      pixi.motes = [];
      for (let i = 0; i < 26; i += 1) {
        const s = kit.makeGlowSprite(i % 3 === 0 ? "#d8fff0" : "#5be0a6", 0.12 + (i % 4) * 0.03);
        pixi.motes.push({ s, t: i / 26, off: ((i * 0.618) % 1) - 0.5, speed: 0.22 + (i % 5) * 0.05 });
      }
      pixi.rimLights = Array.from({ length: 7 }, (_, i) => kit.makeGlowSprite(i % 2 === 0 ? "#5be0a6" : "#fad02c", 0.16));
      pixi.saucerGlow = kit.makeGlowSprite("#5be0a6", 1.1);
      pixi.crateGlow = kit.makeGlowSprite("#fad02c", 0.5);
      pixi.turretGlows = TURRETS.map((tx) => {
        const s = kit.makeGlowSprite("#14c2e8", 0.3);
        s.x = tx;
        s.y = 194;
        return s;
      });
      pixi.groundPool = kit.makeGlowSprite("#5be0a6", 1.4);
      pixi.groundPool.y = 204;
    },
    updatePixi(kit, { dt = 0.016, time, revealCalm }) {
      if (!pixi.motes) return;
      const calm = 1 - (revealCalm || 0);
      const beam = sim.integrity / 100;
      const { ux, uy } = sim;
      // Tractor-beam rising motes spiralling up the cone toward the saucer
      for (const m of pixi.motes) {
        m.t += dt * m.speed * (0.6 + beam);
        if (m.t > 1) m.t -= 1;
        const yy = 204 - m.t * (204 - (uy + 8));
        const width = 47 - m.t * 36;
        const swirl = Math.sin(time * 3 + m.off * 12 + m.t * 6) * 0.5;
        m.s.x = ux + (m.off + swirl * 0.4) * width;
        m.s.y = yy;
        m.s.alpha = beam > 0 ? (0.25 + 0.6 * Math.sin(m.t * Math.PI)) * (0.35 + beam * 0.65) : 0;
      }
      for (let i = 0; i < pixi.rimLights.length; i += 1) {
        const s = pixi.rimLights[i];
        const a = (i / 7) * Math.PI + ((time * 4) % (Math.PI / 3.5));
        s.x = ux + Math.cos(a) * 26;
        s.y = uy + 1 + Math.sin(a) * 4.5;
        s.alpha = 0.55 + 0.35 * Math.sin(time * 9 + i);
      }
      pixi.saucerGlow.x = ux;
      pixi.saucerGlow.y = uy + 2;
      pixi.saucerGlow.alpha = 0.32 + sim.snapFlash * 0.5 * calm;
      pixi.crateGlow.x = ux;
      pixi.crateGlow.y = sim.crateY;
      pixi.crateGlow.alpha = 0.25 + 0.1 * Math.sin(time * 5);
      pixi.groundPool.x = ux;
      pixi.groundPool.alpha = 0.12 + beam * 0.22;
      for (let i = 0; i < 4; i += 1) pixi.turretGlows[i].alpha = 0.15 + sim.zapFlash[i] * 0.8 * calm;
      if (beam > 0.15 && Math.random() < 0.3) {
        kit.emit(ux + (Math.random() - 0.5) * 60, 204, 1, { kind: "glow", color: "#9bf8ff", speed: 26, angle: -Math.PI / 2, spread: 0.4, life: 1.1, size: 0.14 });
      }
      // Fallback: drain canvas-queued events when the GPU host did not dispatch onEventPixi
      if (sim.pixiHandled > 0) {
        sim.pixiHandled -= 1;
        sim.zapQueue = 0;
        sim.snapQueue = 0;
      }
      for (; sim.zapQueue > 0; sim.zapQueue -= 1) laserVolley(kit, calm);
      for (; sim.snapQueue > 0; sim.snapQueue -= 1) snapStorm(kit, calm);
    },
    onEventPixi(ev, kit) {
      const calm = 1 - (kit.calm || 0);
      if (ev.type === "turret_zap") laserVolley(kit, calm);
      else if (ev.type === "tractor_beam_snapped") snapStorm(kit, calm);
      else return;
      sim.pixiHandled = 6;
      sim.zapQueue = 0;
      sim.snapQueue = 0;
    },
    disposePixi() {
      pixi.kit = null;
      pixi.motes = null;
      pixi.rimLights = null;
      pixi.saucerGlow = null;
      pixi.crateGlow = null;
      pixi.turretGlows = null;
      pixi.groundPool = null;
    }
  };
}

export default createMode;
