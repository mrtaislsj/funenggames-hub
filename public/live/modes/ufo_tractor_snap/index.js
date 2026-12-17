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
} from "../../live-stage.js?v=6";

export function createMode() {
  const crateSpring = new Spring1D(45, 110, 15);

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
        stage.vfx.spawnLightning(tx, 198, 240, 118, { color: "#14c2e8", thickness: 2 });
        stage.vfx.burstSparks(240, 118, 14, { color: "#5be0a6" });
      } else if (ev.type === "tractor_beam_snapped") {
        stage.audio?.play("tractor_snap");
        stage.vfx.heavyImpact(240, 130, "#5be0a6", 1.15, 206);
        stage.vfx.spawnCallout(240, 96, "BEAM SNAPPED!", { color: "#5be0a6" });
      }
    },
    step({ modeState, dt }) {
      crateSpring.setTarget(Number(modeState.crate_height ?? 45));
      crateSpring.step(dt);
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
    renderLayer4({ ctx, time }) {
      ctx.fillStyle = "rgba(74, 96, 148, 0.25)";
      ctx.beginPath();
      ctx.ellipse(120 + Math.sin(time * 0.4) * 14, 44, 52, 12, 0, 0, Math.PI * 2);
      ctx.ellipse(360 - Math.sin(time * 0.4) * 14, 52, 48, 11, 0, 0, Math.PI * 2);
      ctx.fill();
    },
    renderLayer5({ ctx, glowCtx, W, H, time }) {
      drawHolographicGrid(ctx, glowCtx, W, H, 204, time, "#5be0a6", 18);
      drawTexturedBevelPanel(ctx, 206, 192, 62, 14, { baseColor: "#33436e", litColor: "#fad02c", radius: 3 });
      drawTexturedBevelPanel(ctx, 254, 182, 20, 24, { baseColor: "#d96b27", radius: 3 });
    },
    renderLayer6({ ctx, time }) {
      const ux = 240 + Math.sin(time * 1.8) * 10;
      ctx.fillStyle = "rgba(91, 224, 166, 0.22)";
      ctx.beginPath();
      ctx.ellipse(ux, 206, 42, 6, 0, 0, Math.PI * 2);
      ctx.fill();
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
    }
  };
}

export default createMode;
