// Batch A — 10 Bespoke 10-Layer Team vs. Team Renderers (Modes 18-27)
// 18. Prism Relay (CINEMATIC_NOIR_VOLUMETRIC)
// 19. Neon Domino Chain (NEON_HYPER_ARCADE)
// 20. Cyber Sumo Ring (NEON_HYPER_ARCADE)
// 21. Sandcastle Tide Duel (PAINTERLY_STORYBOOK)
// 22. Torch Relay Track (NEON_HYPER_ARCADE)
// 23. Origami Fold-Off (PAPERCRAFT_SHADOWTHEATER)
// 24. Shadowbox Puppet Duel (PAPERCRAFT_SHADOWTHEATER)
// 25. Scrap-Magnet Roll-Up (BRUSHED_TACTILE_DIORAMA)
// 26. Grand Balance Seesaw (BRUSHED_TACTILE_DIORAMA)
// 27. Kite-String Sky Duel (PAINTERLY_STORYBOOK)
// Strictly ZERO Unicode emojis, ZERO SVG elements, ZERO style mixing, ZERO pure #000000/#FFFFFF.

import { Spring1D } from "../live-vfx.js?v=5";
import {
  drawArticulatedAvatar,
  drawCausticLiquid,
  drawCutPaperLayer,
  drawDiegeticBar,
  drawForegroundFrame,
  drawGouacheCluster,
  drawHolographicGrid,
  drawNativePipelineDome,
  drawSmoothVolumetricCone,
  drawTexturedBevelPanel,
  hexAlpha,
  lerpHex,
  traceRoundRect
} from "../live-stage.js?v=5";

/* =========================================================================
   18. PRISM RELAY — Dark Obsidian Optical Chamber (CINEMATIC_NOIR_VOLUMETRIC)
   ========================================================================= */
function createPrismRelayMode() {
  function drawGlassPrism(ctx, glowCtx, cx, cy, angle, color, cracked = false) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(angle);
    const g = ctx.createLinearGradient(-11, -11, 11, 11);
    g.addColorStop(0, hexAlpha("#eef8fc", 0.52));
    g.addColorStop(0.5, hexAlpha(color, 0.34));
    g.addColorStop(1, "rgba(18, 30, 56, 0.72)");
    ctx.fillStyle = g;
    ctx.strokeStyle = color;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(0, -12);
    ctx.lineTo(11, 9);
    ctx.lineTo(-11, 9);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    if (cracked) {
      ctx.strokeStyle = "#ff859d";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(-2, -6);
      ctx.lineTo(2, 1);
      ctx.lineTo(-3, 7);
      ctx.stroke();
    }
    ctx.restore();
    if (glowCtx) {
      glowCtx.fillStyle = hexAlpha(color, 0.36);
      glowCtx.beginPath();
      glowCtx.arc(cx, cy, 15, 0, Math.PI * 2);
      glowCtx.fill();
    }
  }

  return {
    pipeline: "CINEMATIC_NOIR_VOLUMETRIC",
    onEvent(ev, stage) {
      if (ev.type === "prism_align") {
        stage.audio?.play("glass_harp", { pan: ev.team === "A" ? -0.5 : 0.5 });
        stage.vfx.burstSparks(240, 128, 16, { color: ev.team === "A" ? "#ff859d" : "#9ef2ff" });
        if (ev.splitter) stage.vfx.spawnCallout(ev.team === "A" ? 130 : 350, 88, "SPLITTER BEAM!", { color: "#fae69e" });
      } else if (ev.type === "prism_crack") {
        stage.audio?.play("wrong_buzz");
        stage.vfx.burstDebris(ev.team === "A" ? 130 : 350, 134, 8, { color: "#9ef2ff", groundY: 210 });
      }
    },
    step({ dt, vfx, W, H }) {
      if (Math.random() < dt * 10) vfx.spawnWeather(W, H, "motes", 1, { color: "#9ef2ff" });
    },
    renderLayer0({ ctx, W, H, tension, time }) {
      drawNativePipelineDome(ctx, W, H, "CINEMATIC_NOIR_VOLUMETRIC", ["#080c1a", "#101b33", "#192d4d"], tension, time);
    },
    renderLayer1({ ctx, W }) {
      for (let x = 26; x < W; x += 68) {
        drawTexturedBevelPanel(ctx, x, 24, 44, 178, { baseColor: "#111b30", textureId: "noir_marble", radius: 3, rivets: false });
      }
    },
    renderLayer2({ ctx, W }) {
      // Optical Calibration Rings in Upper Chamber
      ctx.strokeStyle = "rgba(130, 216, 248, 0.18)";
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.arc(W * 0.5, 126, 74, 0, Math.PI * 2);
      ctx.arc(W * 0.5, 126, 108, 0, Math.PI * 2);
      ctx.stroke();
    },
    renderLayer3({ ctx, glowCtx, H, time }) {
      drawSmoothVolumetricCone(ctx, glowCtx, 240, 0, 240 + Math.sin(time * 0.8) * 14, H, 18, 96, "#9ef2ff", 0.14);
    },
    renderLayer4({ ctx, time }) {
      // Refractive Rainbow Caustic Arcs on Back Vault Wall
      const colors = ["#ff6b8b", "#fad02c", "#5be0a6", "#5ec8f8", "#c56bff"];
      colors.forEach((c, idx) => {
        ctx.strokeStyle = hexAlpha(c, 0.18);
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.arc(240, 128, 38 + idx * 4 + Math.sin(time * 2 + idx) * 2, -0.8, 0.8);
        ctx.arc(240, 128, 38 + idx * 4 + Math.sin(time * 2 + idx) * 2, Math.PI - 0.8, Math.PI + 0.8);
        ctx.stroke();
      });
    },
    renderLayer5({ ctx, W, H }) {
      drawTexturedBevelPanel(ctx, 10, 198, W - 20, H - 198, {
        baseColor: "#0e1629",
        textureId: "noir_marble",
        textureAlpha: 0.36,
        radius: 4,
        rivets: false
      });
    },
    renderLayer6({ drawScanlineReflection, time }) {
      drawScanlineReflection(200, 32, 0.28, 1.1, (rCtx) => {
        drawGlassPrism(rCtx, null, 118, 152, time * 0.6, "#ff6b8b");
        drawGlassPrism(rCtx, null, 240, 128, -time * 0.4, "#fae69e");
        drawGlassPrism(rCtx, null, 362, 152, -time * 0.6, "#5ec8f8");
      });
    },
    renderLayer7({ ctx, glowCtx, modeState, time }) {
      const mA = clampNum(modeState.mirror_a, 1, 6, 4);
      const mB = clampNum(modeState.mirror_b, 1, 6, 3);
      const chA = clampNum(modeState.charge_a, 0, 100, 62);
      const chB = clampNum(modeState.charge_b, 0, 100, 50);

      const nodesA = [[42, 168], [92, 104], [148, 164], [186, 116], [240, 128]];
      const nodesB = [[438, 168], [388, 104], [332, 164], [294, 116], [240, 128]];

      const drawRoute = (nodes, activeSteps, col, splitter, cracked) => {
        const limit = Math.min(nodes.length - 1, activeSteps);
        for (let i = 0; i < limit; i += 1) {
          const [x0, y0] = nodes[i];
          const [x1, y1] = nodes[i + 1];
          ctx.strokeStyle = col;
          ctx.lineWidth = splitter ? 3.8 : 2.4;
          ctx.beginPath();
          ctx.moveTo(x0, y0);
          ctx.lineTo(x1, y1);
          ctx.stroke();
          ctx.strokeStyle = "#eef8fc";
          ctx.lineWidth = 1;
          ctx.stroke();
          if (glowCtx) {
            glowCtx.strokeStyle = col;
            glowCtx.lineWidth = 7;
            glowCtx.beginPath();
            glowCtx.moveTo(x0, y0);
            glowCtx.lineTo(x1, y1);
            glowCtx.stroke();
          }
        }
        for (let i = 0; i < nodes.length - 1; i += 1) {
          drawGlassPrism(ctx, glowCtx, nodes[i][0], nodes[i][1], i * 0.8 + Math.sin(time + i) * 0.15, col, cracked && i === limit - 1);
        }
      };

      drawRoute(nodesA, mA, "#ff6b8b", Boolean(modeState.splitter_a), (Number(modeState.crack_a) || 0) > 0);
      drawRoute(nodesB, mB, "#5ec8f8", Boolean(modeState.splitter_b), (Number(modeState.crack_b) || 0) > 0);

      // Central Faceted Crystal Core
      const pulse = 1 + Math.sin(time * 5) * 0.06;
      ctx.save();
      ctx.translate(240, 128);
      ctx.scale(pulse, pulse);
      const cg = ctx.createRadialGradient(0, 0, 2, 0, 0, 22);
      cg.addColorStop(0, "#fdf6e2");
      cg.addColorStop(0.5, "#fae69e");
      cg.addColorStop(1, "#20a4c9");
      ctx.fillStyle = cg;
      ctx.beginPath();
      for (let i = 0; i < 8; i += 1) {
        const a = (i / 8) * Math.PI * 2;
        const r = i % 2 === 0 ? 20 : 13;
        if (i === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
        else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
      }
      ctx.closePath();
      ctx.fill();
      ctx.restore();

      drawDiegeticBar(ctx, glowCtx, { x: 24, y: 242, w: 176, h: 13, ratio: chA / 100, colorA: "#d9385a", colorB: "#ff859d", label: "RUBY PRISM", valueText: `${chA}%` });
      drawDiegeticBar(ctx, glowCtx, { x: 280, y: 242, w: 176, h: 13, ratio: chB / 100, colorA: "#20a4c9", colorB: "#9ef2ff", label: "CYAN PRISM", valueText: `${chB}%` });
    },
    renderLayer8({ ctx, W, H, time }) {
      drawForegroundFrame(ctx, W, H, time, "pillars");
    },
    renderLayer9({ setAmbient, addLight }) {
      setAmbient("#080c1c", 0.34);
      addLight(240, 128, 92, "#fae69e", 0.85, 0.06);
      addLight(118, 138, 66, "#ff6b8b", 0.68, 0.05);
      addLight(362, 138, 66, "#5ec8f8", 0.68, 0.05);
    }
  };
}

function clampNum(val, lo, hi, fallback) {
  const n = Number(val);
  return Number.isFinite(n) ? Math.max(lo, Math.min(hi, n)) : fallback;
}

/* =========================================================================
   19. NEON DOMINO CHAIN — Synthwave Kinetic Track (NEON_HYPER_ARCADE)
   ========================================================================= */
function createNeonDominoMode() {
  return {
    pipeline: "NEON_HYPER_ARCADE",
    onEvent(ev, stage) {
      if (ev.type === "domino_raise") {
        stage.audio?.play("domino_clack", { step: ev.count, pan: ev.team === "A" ? -0.45 : 0.45 });
        stage.vfx.spawnShockwave(ev.team === "A" ? 130 : 350, 168, { color: ev.team === "A" ? "#ff4d8d" : "#14c2e8", endSize: 32 });
      } else if (ev.type === "domino_gong_hit") {
        stage.audio?.play("domino_gong");
        stage.vfx.heavyImpact(240, 96, "#fad02c", 1.25, 200);
        stage.vfx.spawnCallout(240, 68, "GONG CLIMAX!", { color: "#fad02c" });
      }
    },
    step({ dt, vfx, W, H }) {
      if (Math.random() < dt * 7) vfx.spawnWeather(W, H, "motes", 1, { color: "#ff8ec4" });
    },
    renderLayer0({ ctx, W, H, tension, time }) {
      drawNativePipelineDome(ctx, W, H, "NEON_HYPER_ARCADE", ["#0b0820", "#1e1348", "#4d1e6b"], tension, time);
    },
    renderLayer1({ ctx, W }) {
      ctx.fillStyle = "#18123d";
      for (let i = 0; i < 12; i += 1) {
        const bh = 24 + ((i * 17) % 44);
        ctx.fillRect(i * (W / 11.5), 156 - bh, 28, bh);
      }
    },
    renderLayer2({ ctx }) {
      // Suspended Brass Gong Arch in Center Rear
      drawTexturedBevelPanel(ctx, 198, 44, 84, 10, { baseColor: "#5c3b24", litColor: "#fad02c", radius: 3 });
      drawTexturedBevelPanel(ctx, 204, 54, 8, 66, { baseColor: "#422b20", radius: 2 });
      drawTexturedBevelPanel(ctx, 268, 54, 8, 66, { baseColor: "#422b20", radius: 2 });
    },
    renderLayer3({ ctx, glowCtx, H }) {
      drawSmoothVolumetricCone(ctx, glowCtx, 240, 20, 240, H, 28, 120, "#fad02c", 0.14);
    },
    renderLayer4({ ctx, glowCtx, time }) {
      // Shimmering Suspended Brass Gong Disc
      const swing = Math.sin(time * 2.4) * 1.5;
      const g = ctx.createRadialGradient(236 + swing, 82, 3, 240 + swing, 86, 24);
      g.addColorStop(0, "#fdf6e2");
      g.addColorStop(0.55, "#fad02c");
      g.addColorStop(1, "#9c6218");
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(240 + swing, 86, 23, 0, Math.PI * 2);
      ctx.fill();
      if (glowCtx) {
        glowCtx.fillStyle = "rgba(250, 208, 44, 0.38)";
        glowCtx.beginPath();
        glowCtx.arc(240 + swing, 86, 30, 0, Math.PI * 2);
        glowCtx.fill();
      }
    },
    renderLayer5({ ctx, glowCtx, W, H, time }) {
      drawHolographicGrid(ctx, glowCtx, W, H, 154, time, "#f02e7e", 20);
    },
    renderLayer6({ drawScanlineReflection }) {
      drawScanlineReflection(206, 24, 0.25, 1.1, (rCtx) => {
        rCtx.fillStyle = "#ff4d8d";
        rCtx.fillRect(60, 178, 120, 18);
        rCtx.fillStyle = "#14c2e8";
        rCtx.fillRect(300, 178, 120, 18);
      });
    },
    renderLayer7({ ctx, glowCtx, modeState, time }) {
      const domA = clampNum(modeState.domino_a, 0, 12, 7);
      const domB = clampNum(modeState.domino_b, 0, 12, 6);
      const gapA = Number(modeState.gap_a) || 0;
      const gapB = Number(modeState.gap_b) || 0;

      const drawChain = (isLeft, count, gaps, color) => {
        for (let i = 0; i < 12; i += 1) {
          const u = i / 11;
          const x = isLeft ? 34 + u * 182 : 446 - u * 182;
          const y = 212 - Math.sin(u * Math.PI * 0.65) * 86;
          const active = i < count;
          const isGap = gaps > 0 && i === count;
          const tilt = count >= 12 ? (isLeft ? 0.55 : -0.55) : Math.sin(time * 4 + i * 0.4) * 0.04;

          ctx.save();
          ctx.translate(x, y);
          ctx.rotate(tilt);
          if (isGap) {
            ctx.strokeStyle = "#ff5c7c";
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
            if (active && glowCtx) {
              glowCtx.fillStyle = hexAlpha(color, 0.45);
              glowCtx.fillRect(x - 6, y - 15, 12, 24);
            }
          }
          ctx.restore();
        }
      };

      drawChain(true, domA, gapA, "#ff4d8d");
      drawChain(false, domB, gapB, "#14c2e8");

      drawDiegeticBar(ctx, glowCtx, { x: 24, y: 242, w: 176, h: 13, ratio: domA / 12, colorA: "#f02e7e", colorB: "#ff8ec4", label: "MAGENTA", valueText: `${domA}/12`, segments: 12 });
      drawDiegeticBar(ctx, glowCtx, { x: 280, y: 242, w: 176, h: 13, ratio: domB / 12, colorA: "#14c2e8", colorB: "#9bf8ff", label: "CYAN", valueText: `${domB}/12`, segments: 12 });
    },
    renderLayer8({ ctx, W, H, time }) {
      drawForegroundFrame(ctx, W, H, time, "girders");
    },
    renderLayer9({ setAmbient, addLight }) {
      setAmbient("#0c0824", 0.26);
      addLight(240, 86, 84, "#fad02c", 0.8, 0.05);
      addLight(120, 174, 72, "#ff4d8d", 0.68, 0.05);
      addLight(360, 174, 72, "#14c2e8", 0.68, 0.05);
    }
  };
}

/* =========================================================================
   20. CYBER SUMO RING — Scuffed Steel & Plasma Bumpers (NEON_HYPER_ARCADE)
   ========================================================================= */
function createCyberSumoMode() {
  const posSpring = new Spring1D(0, 150, 15);
  return {
    pipeline: "NEON_HYPER_ARCADE",
    onEnter() { posSpring.snap(0); },
    onEvent(ev, stage) {
      if (ev.type === "sumo_charge") stage.audio?.play("charge_sweep");
      else if (ev.type === "sumo_slam") {
        stage.audio?.play("reactor_blast");
        stage.vfx.heavyImpact(240 + (Number(ev.puck_pos) || 0) * 0.8, 148, "#fad02c", 1.15, 200);
      }
    },
    step({ modeState, dt }) {
      posSpring.setTarget(Number(modeState.puck_pos) || 0);
      posSpring.step(dt);
    },
    renderLayer0({ ctx, W, H, tension, time }) {
      drawNativePipelineDome(ctx, W, H, "NEON_HYPER_ARCADE", ["#080a1f", "#141a42", "#262863"], tension, time);
    },
    renderLayer1({ ctx, W, H, time }) {
      drawHolographicGrid(ctx, null, W, H, 82, time, "#14c2e8", 16);
    },
    renderLayer2({ ctx }) {
      // Outer Stadium Hazard Ring Pylons
      for (let i = 0; i < 8; i += 1) {
        const a = (i / 8) * Math.PI * 2;
        const px = 240 + Math.cos(a) * 158;
        const py = 148 + Math.sin(a) * 68;
        drawTexturedBevelPanel(ctx, px - 6, py - 14, 12, 20, { baseColor: "#242c54", litColor: "#fad02c", radius: 2 });
      }
    },
    renderLayer3({ ctx, glowCtx, H }) {
      drawSmoothVolumetricCone(ctx, glowCtx, 240, 0, 240, H, 56, 210, "#9bf8ff", 0.11);
    },
    renderLayer4({ ctx, time }) {
      // Rotating Arena Telemetry Ring
      ctx.strokeStyle = "rgba(250, 208, 44, 0.28)";
      ctx.lineWidth = 1.5;
      ctx.setLineDash([8, 6]);
      ctx.lineDashOffset = time * 24;
      ctx.beginPath();
      ctx.ellipse(240, 152, 148, 62, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
    },
    renderLayer5({ ctx, glowCtx }) {
      // Angled Top-Down Scuffed Brushed-Steel Sumo Disc with Glowing Plasma Bumper Rim
      ctx.save();
      const g = ctx.createRadialGradient(240, 146, 12, 240, 152, 138);
      g.addColorStop(0, "#2c3663");
      g.addColorStop(0.75, "#192042");
      g.addColorStop(1, "#0f132b");
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.ellipse(240, 152, 136, 56, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "#f02e7e";
      ctx.lineWidth = 3.2;
      ctx.stroke();
      ctx.restore();
      if (glowCtx) {
        glowCtx.strokeStyle = "rgba(240, 46, 126, 0.55)";
        glowCtx.lineWidth = 7;
        glowCtx.beginPath();
        glowCtx.ellipse(240, 152, 136, 56, 0, 0, Math.PI * 2);
        glowCtx.stroke();
      }
    },
    renderLayer6({ ctx }) {
      const off = (posSpring.value / 100) * 78;
      ctx.fillStyle = "rgba(10, 8, 24, 0.48)";
      ctx.beginPath();
      ctx.ellipse(212 + off, 158, 24, 10, 0, 0, Math.PI * 2);
      ctx.ellipse(268 + off, 158, 24, 10, 0, 0, Math.PI * 2);
      ctx.fill();
    },
    renderLayer7({ ctx, glowCtx, modeState, vfx, time }) {
      const mA = clampNum(modeState.mass_a, 20, 140, 68);
      const mB = clampNum(modeState.mass_b, 20, 140, 60);
      const off = (posSpring.value / 100) * 78;
      const rA = 16 + (mA / 140) * 10;
      const rB = 16 + (mB / 140) * 10;
      const xA = 240 + off - rA * 0.92;
      const xB = 240 + off + rB * 0.92;

      const drawPuck = (cx, r, col, hi) => {
        const pg = ctx.createRadialGradient(cx - 4, 146, 2, cx, 150, r);
        pg.addColorStop(0, "#eef8fc");
        pg.addColorStop(0.5, col);
        pg.addColorStop(1, "#18143b");
        ctx.fillStyle = pg;
        ctx.strokeStyle = hi;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.ellipse(cx, 150, r, r * 0.62, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        if (glowCtx) {
          glowCtx.fillStyle = hexAlpha(col, 0.5);
          glowCtx.beginPath();
          glowCtx.arc(cx, 150, r + 6, 0, Math.PI * 2);
          glowCtx.fill();
        }
      };

      drawPuck(xA, rA, "#f97316", "#fad02c");
      drawPuck(xB, rB, "#14c2e8", "#9bf8ff");

      if (Math.sin(time * 14) > 0.65) {
        vfx.spawnLightning(240 + off, 138, 240 + off + (Math.random() - 0.5) * 14, 162, { color: "#fad02c", thickness: 1.5, maxLife: 0.07 });
      }

      drawDiegeticBar(ctx, glowCtx, { x: 24, y: 242, w: 176, h: 13, ratio: mA / 140, colorA: "#f97316", colorB: "#fad02c", label: "SOLAR MASS", valueText: `${Math.round(mA)}` });
      drawDiegeticBar(ctx, glowCtx, { x: 280, y: 242, w: 176, h: 13, ratio: mB / 140, colorA: "#14c2e8", colorB: "#9bf8ff", label: "ION MASS", valueText: `${Math.round(mB)}` });
    },
    renderLayer8({ ctx, W, H, time }) {
      drawForegroundFrame(ctx, W, H, time, "girders");
    },
    renderLayer9({ setAmbient, addLight }) {
      const off = (posSpring.value / 100) * 78;
      setAmbient("#090b22", 0.26);
      addLight(240 + off, 150, 96, "#fad02c", 0.84, 0.08);
    }
  };
}

/* =========================================================================
   21. SANDCASTLE TIDE DUEL — Sunset Twin-Beach Bay (PAINTERLY_STORYBOOK)
   ========================================================================= */
function createSandcastleTideMode() {
  return {
    pipeline: "PAINTERLY_STORYBOOK",
    onEvent(ev, stage) {
      if (ev.type === "sand_pack") stage.audio?.play("oar_splash");
      else if (ev.type === "crab_leak") {
        stage.audio?.play("rubber_squeak");
        stage.vfx.spawnCallout(ev.team === "A" ? 110 : 370, 140, "CRAB LEAK!", { color: "#ff8ca3" });
      } else if (ev.type === "tide_surge") {
        stage.audio?.play("oar_splash");
        stage.vfx.burstLiquid(240, 186, 22, { color: "#d8f8ff" });
      }
    },
    step({ dt, vfx, W, H }) {
      if (Math.random() < dt * 6) vfx.spawnWeather(W, H, "motes", 1, { color: "#fcf4dc" });
    },
    renderLayer0({ ctx, W, H, tension, time }) {
      drawNativePipelineDome(ctx, W, H, "PAINTERLY_STORYBOOK", ["#3b5284", "#c96e68", "#fad493"], tension, time);
    },
    renderLayer1({ ctx, W }) {
      // Warm Sunset Sun & Distant Headland Cliffs
      ctx.fillStyle = "#fcf4dc";
      ctx.beginPath();
      ctx.arc(240, 96, 24, 0, Math.PI * 2);
      ctx.fill();
      drawGouacheCluster(ctx, 48, 128, 56, 24, { baseColor: "#635275", shadeColor: "#3b3152", dabs: 5 });
      drawGouacheCluster(ctx, W - 48, 128, 56, 24, { baseColor: "#635275", shadeColor: "#3b3152", dabs: 5 });
    },
    renderLayer2({ ctx, glowCtx, W, time }) {
      // Shimmering Turquoise Bay Ocean
      drawCausticLiquid(ctx, glowCtx, 0, 126, W, 62, 1, "#8ce8eb", "#2c7399", time);
    },
    renderLayer3({ ctx, glowCtx, H }) {
      drawSmoothVolumetricCone(ctx, glowCtx, 240, 88, 240, H, 36, 150, "#fae69e", 0.16);
    },
    renderLayer4({ ctx, W, time }) {
      // Rolling Gouache Whitecap Surf Waves
      const surge = Math.sin(time * 2.4) * 10;
      ctx.strokeStyle = "#fcf4dc";
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      for (let x = 0; x <= W; x += 24) {
        const y = 166 + surge + Math.sin(x * 0.08 + time * 4) * 3;
        if (x === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
    },
    renderLayer5({ ctx, W, H }) {
      // Golden Wet-Sand Beach Shore
      const sand = ctx.createLinearGradient(0, 168, 0, H);
      sand.addColorStop(0, "#d9a96c");
      sand.addColorStop(0.4, "#edd098");
      sand.addColorStop(1, "#c4945a");
      ctx.fillStyle = sand;
      ctx.fillRect(0, 168, W, H - 168);
    },
    renderLayer6({ ctx }) {
      ctx.fillStyle = "rgba(92, 62, 38, 0.28)";
      ctx.beginPath();
      ctx.ellipse(112, 206, 44, 7, 0, 0, Math.PI * 2);
      ctx.ellipse(368, 206, 44, 7, 0, 0, Math.PI * 2);
      ctx.fill();
    },
    renderLayer7({ ctx, glowCtx, modeState, time }) {
      const wA = clampNum(modeState.wall_a, 0, 120, 85);
      const wB = clampNum(modeState.wall_b, 0, 120, 72);

      const drawSandcastle = (cx, hp, flagCol, crabs) => {
        const tiers = Math.ceil((hp / 100) * 3);
        for (let t = 0; t < Math.max(1, tiers); t += 1) {
          const tw = 56 - t * 16;
          const th = 16;
          const ty = 190 - t * 15;
          drawTexturedBevelPanel(ctx, cx - tw * 0.5, ty, tw, th, {
            baseColor: "#deb376",
            litColor: "#fae4b8",
            textureId: "watercolor_paper",
            textureAlpha: 0.35,
            radius: 4,
            rivets: false,
            outline: "#6e4c2e"
          });
        }
        // Flapping Flag on Top Turret
        const topY = 190 - (Math.max(1, tiers) - 1) * 15;
        ctx.strokeStyle = "#4f3222";
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(cx, topY);
        ctx.lineTo(cx, topY - 18);
        ctx.stroke();
        ctx.fillStyle = flagCol;
        ctx.beginPath();
        ctx.moveTo(cx, topY - 18);
        ctx.lineTo(cx + 14, topY - 14 + Math.sin(time * 6 + cx) * 2);
        ctx.lineTo(cx, topY - 9);
        ctx.closePath();
        ctx.fill();

        if (crabs > 0) {
          const crabX = cx + 22 + Math.sin(time * 8) * 4;
          ctx.fillStyle = "#e04848";
          ctx.beginPath();
          ctx.ellipse(crabX, 204, 5.5, 3.8, 0, 0, Math.PI * 2);
          ctx.fill();
        }
      };

      drawSandcastle(112, wA, "#e05368", Number(modeState.crabs_a) || 0);
      drawSandcastle(368, wB, "#3f8fc9", Number(modeState.crabs_b) || 1);

      drawDiegeticBar(ctx, glowCtx, { x: 24, y: 242, w: 176, h: 13, ratio: wA / 120, colorA: "#e05368", colorB: "#f7b977", label: "CORAL WALL", valueText: `${wA}%` });
      drawDiegeticBar(ctx, glowCtx, { x: 280, y: 242, w: 176, h: 13, ratio: wB / 120, colorA: "#3f8fc9", colorB: "#9de0be", label: "LAGOON WALL", valueText: `${wB}%` });
    },
    renderLayer8({ ctx, W, H, time }) {
      drawForegroundFrame(ctx, W, H, time, "ferns");
    },
    renderLayer9({ setAmbient, addLight }) {
      setAmbient("#2b1e36", 0.14);
      addLight(240, 96, 130, "#fae69e", 0.76, 0.03);
    }
  };
}

/* =========================================================================
   22. TORCH RELAY TRACK — Twilight Floodlit Stadium Oval (NEON_HYPER_ARCADE)
   ========================================================================= */
function createTorchRelayMode() {
  return {
    pipeline: "NEON_HYPER_ARCADE",
    onEvent(ev, stage) {
      if (ev.type === "torch_boost") stage.audio?.play("turbo_sweep");
      else if (ev.type === "torch_handoff") stage.audio?.play("crowd_cheer");
      else if (ev.type === "hurdle_stumble") stage.audio?.play("wrong_buzz");
    },
    step({ dt, vfx, W, H }) {
      if (Math.random() < dt * 8) vfx.spawnSpeedLines(W, H, -1, 1, "#fad02c");
    },
    renderLayer0({ ctx, W, H, tension, time }) {
      drawNativePipelineDome(ctx, W, H, "NEON_HYPER_ARCADE", ["#0a0a24", "#1b1c4d", "#36286e"], tension, time);
    },
    renderLayer1({ ctx, W }) {
      // Stadium Floodlight Towers
      for (const tx of [58, 180, 300, 422]) {
        drawTexturedBevelPanel(ctx, tx - 5, 22, 10, 96, { baseColor: "#242c54", litColor: "#eef8fc", radius: 2 });
        ctx.fillStyle = "#fdf6e2";
        ctx.fillRect(tx - 12, 18, 24, 8);
      }
      void W;
    },
    renderLayer2({ ctx, W, time }) {
      // Tiered Stadium Bleachers + Camera Flash Pops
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
      // Finish Tape Posts
      ctx.strokeStyle = "#fad02c";
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(W - 48, 148);
      ctx.lineTo(W - 48, 224);
      ctx.stroke();
    },
    renderLayer5({ ctx, W, H }) {
      // Red/Neon-Trimmed Tartan Running Lanes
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
    renderLayer6() {},
    renderLayer7({ ctx, glowCtx, modeState, time }) {
      const lapA = clampNum(modeState.lap_a, 0, 100, 58);
      const lapB = clampNum(modeState.lap_b, 0, 100, 50);

      const drawRunner = (lap, y, col, bearer) => {
        const rx = 52 + (lap / 100) * 372;
        // Drafting Wind-Trail Ribbon
        const rg = ctx.createLinearGradient(rx - 58, y, rx, y);
        rg.addColorStop(0, hexAlpha(col, 0));
        rg.addColorStop(1, hexAlpha(col, 0.65));
        ctx.fillStyle = rg;
        ctx.fillRect(rx - 58, y - 5, 56, 8);

        drawArticulatedAvatar(ctx, glowCtx, {
          x: rx,
          y,
          scale: 1.45,
          color: col,
          pose: "cheer",
          anim: time * 2,
          label: bearer || ""
        });
        // Blazing Relay Torch Baton
        ctx.fillStyle = "#fad02c";
        ctx.beginPath();
        ctx.arc(rx + 9, y - 8, 3.8 + Math.sin(time * 16) * 0.8, 0, Math.PI * 2);
        ctx.fill();
        if (glowCtx) {
          glowCtx.fillStyle = col;
          glowCtx.beginPath();
          glowCtx.arc(rx + 9, y - 8, 10, 0, Math.PI * 2);
          glowCtx.fill();
        }
      };

      drawRunner(lapA, 168, "#f97316", modeState.bearer_a || "BLAZE");
      drawRunner(lapB, 198, "#14c2e8", modeState.bearer_b || "VOLT");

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
    }
  };
}

/* =========================================================================
   23. ORIGAMI FOLD-OFF — Warm Desk-Lamp Cutting Mats (PAPERCRAFT_SHADOWTHEATER)
   ========================================================================= */
function createOrigamiFoldMode() {
  function drawOrigamiStage(ctx, cx, cy, folds, baseCol, time) {
    const hover = folds >= 10 ? Math.sin(time * 4 + cx) * 6 - 8 : 0;
    const wingFlap = folds >= 7 ? Math.sin(time * 7) * 8 : 0;
    const y = cy + hover;

    if (folds <= 3) {
      // Diamond / Square Creased Sheet
      drawCutPaperLayer(ctx, [[cx, y - 30], [cx + 30, y], [cx, y + 30], [cx - 30, y]], {
        fill: baseCol,
        creaseSplit: true,
        elevation: 4,
        foilEdge: true
      });
    } else if (folds <= 7) {
      // Kite / Dart Base Fold
      drawCutPaperLayer(ctx, [[cx, y - 34], [cx + 22, y + 4], [cx, y + 28], [cx - 22, y + 4]], {
        fill: baseCol,
        creaseSplit: true,
        elevation: 5,
        foilEdge: true
      });
      drawCutPaperLayer(ctx, [[cx, y - 34], [cx + 12, y + 8], [cx, y + 2]], {
        fill: lerpHex(baseCol, "#faeed7", 0.28),
        elevation: 6,
        foilEdge: true
      });
    } else {
      // Articulated 2.5D Origami Paper Dragon!
      drawCutPaperLayer(ctx, [[cx - 6, y], [cx - 36, y - 18 + wingFlap], [cx - 16, y + 10]], {
        fill: lerpHex(baseCol, "#e8b44c", 0.25),
        elevation: 6,
        foilEdge: true
      });
      drawCutPaperLayer(ctx, [[cx + 6, y], [cx + 36, y - 18 + wingFlap], [cx + 16, y + 10]], {
        fill: lerpHex(baseCol, "#e8b44c", 0.25),
        elevation: 6,
        foilEdge: true
      });
      drawCutPaperLayer(ctx, [[cx, y - 28], [cx + 10, y + 4], [cx, y + 28], [cx - 10, y + 4]], {
        fill: baseCol,
        creaseSplit: true,
        elevation: 7,
        foilEdge: true
      });
      // Origami Dragon Head Crest
      drawCutPaperLayer(ctx, [[cx, y - 28], [cx + 11, y - 34], [cx + 4, y - 20]], {
        fill: "#faeed7",
        elevation: 8,
        foilEdge: true
      });
    }
  }

  return {
    pipeline: "PAPERCRAFT_SHADOWTHEATER",
    onEvent(ev, stage) {
      if (ev.type === "origami_crease" || ev.type === "origami_smooth") {
        stage.audio?.play("paper_fold", { pan: ev.team === "A" ? -0.45 : 0.45 });
        stage.vfx.burstDebris(ev.team === "A" ? 132 : 348, 146, 5, { color: "#faeed7", groundY: 220 });
      } else if (ev.type === "origami_crumple") {
        stage.audio?.play("wrong_buzz");
      }
    },
    step({ dt, vfx, W, H }) {
      if (Math.random() < dt * 5) vfx.spawnWeather(W, H, "motes", 1, { color: "#faeed7" });
    },
    renderLayer0({ ctx, W, H, tension, time }) {
      drawNativePipelineDome(ctx, W, H, "PAPERCRAFT_SHADOWTHEATER", ["#211726", "#3d2738", "#6e4244"], tension, time);
    },
    renderLayer1({ ctx, W }) {
      // Warm Wooden Craft Studio Desk Backdrop
      drawTexturedBevelPanel(ctx, 0, 36, W, 196, { baseColor: "#4f3224", textureId: "oak_wood", radius: 0, rivets: false });
    },
    renderLayer2({ ctx }) {
      // Twin Charcoal Self-Healing Cutting Mats with Ruled Grid Lines
      for (const mx of [38, 254]) {
        drawTexturedBevelPanel(ctx, mx, 62, 188, 152, { baseColor: "#262c3b", textureId: "washi_cardstock", radius: 5, rivets: false });
        ctx.strokeStyle = "rgba(232, 180, 76, 0.18)";
        ctx.lineWidth = 0.8;
        for (let gx = mx + 18; gx < mx + 180; gx += 18) {
          ctx.beginPath();
          ctx.moveTo(gx, 70);
          ctx.lineTo(gx, 206);
          ctx.stroke();
        }
        for (let gy = 78; gy < 206; gy += 18) {
          ctx.beginPath();
          ctx.moveTo(mx + 10, gy);
          ctx.lineTo(mx + 178, gy);
          ctx.stroke();
        }
      }
    },
    renderLayer3({ ctx, glowCtx, H }) {
      drawSmoothVolumetricCone(ctx, glowCtx, 240, -10, 240, H, 64, 280, "#faeed7", 0.18);
    },
    renderLayer4({ ctx }) {
      // Brass Bone-Folder & Ruler Props on Desk
      drawCutPaperLayer(ctx, [[234, 80], [246, 80], [244, 188], [236, 188]], { fill: "#e8b44c", elevation: 3, foilEdge: true });
    },
    renderLayer5() {},
    renderLayer6() {},
    renderLayer7({ ctx, glowCtx, modeState, time }) {
      const fA = clampNum(modeState.fold_a, 0, 12, 7);
      const fB = clampNum(modeState.fold_b, 0, 12, 5);
      drawOrigamiStage(ctx, 132, 140, fA, "#c94a38", time);
      drawOrigamiStage(ctx, 348, 140, fB, "#2d7a78", time + 0.8);

      drawDiegeticBar(ctx, glowCtx, { x: 38, y: 242, w: 188, h: 13, ratio: fA / 12, colorA: "#c94a38", colorB: "#f29f67", label: "VERMILION", valueText: `FOLD ${fA}/12`, segments: 12 });
      drawDiegeticBar(ctx, glowCtx, { x: 254, y: 242, w: 188, h: 13, ratio: fB / 12, colorA: "#2d7a78", colorB: "#7fd1be", label: "JADE", valueText: `FOLD ${fB}/12`, segments: 12 });
    },
    renderLayer8({ ctx, W, H, time }) {
      drawForegroundFrame(ctx, W, H, time, "pillars");
    },
    renderLayer9({ setAmbient, addLight }) {
      setAmbient("#1c1121", 0.24);
      addLight(132, 136, 95, "#faeed7", 0.78, 0.03);
      addLight(348, 136, 95, "#faeed7", 0.78, 0.03);
    }
  };
}

/* =========================================================================
   24. SHADOWBOX PUPPET DUEL — Backlit Parchment Theater (PAPERCRAFT_SHADOWTHEATER)
   ========================================================================= */
function createShadowboxPuppetMode() {
  const pearlSpring = new Spring1D(0, 140, 15);
  return {
    pipeline: "PAPERCRAFT_SHADOWTHEATER",
    onEnter() { pearlSpring.snap(0); },
    onEvent(ev, stage) {
      if (ev.type === "lantern_parry") {
        stage.audio?.play("pentatonic_pluck", { pan: ev.team === "A" ? -0.4 : 0.4 });
        stage.vfx.burstSparks(240 + (Number(ev.pearl_pos) || 0) * 0.9, 134, 14, { color: "#7fd1be" });
      } else if (ev.type === "rod_tangle") {
        stage.audio?.play("puppet_clack");
      }
    },
    step({ modeState, dt, vfx, W, H }) {
      pearlSpring.setTarget(Number(modeState.pearl_pos) || 0);
      pearlSpring.step(dt);
      if (Math.random() < dt * 8) vfx.spawnAmbientEmber(60 + Math.random() * 360, H - 30, { color: "#f29f67" });
      void W;
    },
    renderLayer0({ ctx, W, H, tension, time }) {
      drawNativePipelineDome(ctx, W, H, "PAPERCRAFT_SHADOWTHEATER", ["#2b1420", "#8c382c", "#f2b866"], tension, time);
    },
    renderLayer1({ ctx, W }) {
      // Translucent Backlit Parchment Screen with Cut-Paper Cloud Scrolls
      drawCutPaperLayer(ctx, [[30, 34], [W - 30, 34], [W - 30, 214], [30, 214]], {
        fill: "#e6c48c",
        elevation: 2,
        foilEdge: true
      });
    },
    renderLayer2({ ctx, time }) {
      // Soft Silhouette Pagoda Mountain behind Screen
      ctx.fillStyle = "rgba(64, 30, 38, 0.24)";
      ctx.beginPath();
      ctx.moveTo(60, 212);
      ctx.lineTo(160, 118);
      ctx.lineTo(240, 158);
      ctx.lineTo(330, 108);
      ctx.lineTo(420, 212);
      ctx.closePath();
      ctx.fill();
      void time;
    },
    renderLayer3({ ctx, glowCtx, time }) {
      const fl = 1 + Math.sin(time * 12) * 0.05;
      drawSmoothVolumetricCone(ctx, glowCtx, 240, 210, 240, 34, 180 * fl, 260, "#f7b955", 0.22);
    },
    renderLayer4() {},
    renderLayer5({ ctx, W, H }) {
      drawTexturedBevelPanel(ctx, 20, 212, W - 40, H - 212, { baseColor: "#361e26", textureId: "oak_wood", radius: 3 });
    },
    renderLayer6() {},
    renderLayer7({ ctx, glowCtx, time }) {
      const px = 240 + (pearlSpring.value / 100) * 105;

      // Glowing Jade Pearl
      ctx.fillStyle = "#7fd1be";
      ctx.beginPath();
      ctx.arc(px, 134 + Math.sin(time * 4) * 3, 10, 0, Math.PI * 2);
      ctx.fill();
      if (glowCtx) {
        glowCtx.fillStyle = "rgba(127, 209, 190, 0.65)";
        glowCtx.beginPath();
        glowCtx.arc(px, 134, 20, 0, Math.PI * 2);
        glowCtx.fill();
      }

      const drawShadowWarrior = (wx, facingRight) => {
        const dir = facingRight ? 1 : -1;
        const armAng = Math.sin(time * 7 + wx) * 8;
        // Hinged Control Rods
        ctx.strokeStyle = "rgba(42, 22, 28, 0.55)";
        ctx.lineWidth = 1.3;
        ctx.beginPath();
        ctx.moveTo(wx, 152);
        ctx.lineTo(wx - dir * 6, 212);
        ctx.moveTo(wx + dir * 22, 136 + armAng);
        ctx.lineTo(wx + dir * 16, 212);
        ctx.stroke();

        // Crisp Layered Silhouette Puppet with Brass Brads
        drawCutPaperLayer(
          ctx,
          [[wx - 10, 122], [wx + 10, 122], [wx + 14, 174], [wx - 14, 174]],
          { fill: "#21121c", elevation: 3.5, foilEdge: true, bradAt: [wx, 134] }
        );
        drawCutPaperLayer(
          ctx,
          [[wx, 102], [wx + dir * 12, 110], [wx, 122], [wx - dir * 9, 112]],
          { fill: "#21121c", elevation: 4, foilEdge: true }
        );
        // Articulated Spear / Claw Arm
        drawCutPaperLayer(
          ctx,
          [[wx + dir * 6, 132], [wx + dir * 32, 128 + armAng], [wx + dir * 28, 138 + armAng], [wx + dir * 6, 140]],
          { fill: "#2b1622", elevation: 4.5, foilEdge: true, bradAt: [wx + dir * 8, 136] }
        );
      };

      drawShadowWarrior(Math.max(66, px - 52), true);
      drawShadowWarrior(Math.min(414, px + 52), false);

      const norm = (100 - Math.max(-100, Math.min(100, pearlSpring.value))) / 200;
      drawDiegeticBar(ctx, glowCtx, { x: 110, y: 242, w: 260, h: 13, ratio: norm, colorA: "#c94a38", colorB: "#e8b44c", label: "PHOENIX", valueText: "DRAGON", segments: 10 });
    },
    renderLayer8({ ctx, W, H, time }) {
      drawForegroundFrame(ctx, W, H, time, "pillars");
    },
    renderLayer9({ setAmbient, addLight, time }) {
      const px = 240 + (pearlSpring.value / 100) * 105;
      setAmbient("#1c0e18", 0.3);
      addLight(240, 142, 145, "#f5b659", 0.85, 0.08);
      addLight(px, 134 + Math.sin(time * 4) * 3, 46, "#7fd1be", 0.8, 0.05);
    }
  };
}

/* =========================================================================
   25. SCRAP-MAGNET ROLL-UP — Sunlit Toy Workshop (BRUSHED_TACTILE_DIORAMA)
   ========================================================================= */
function createScrapMagnetMode() {
  return {
    pipeline: "BRUSHED_TACTILE_DIORAMA",
    onEvent(ev, stage) {
      if (ev.type === "magnet_accrete") {
        stage.audio?.play("magnet_clink", { mass: (Number(ev.size) || 40) / 50, pan: ev.team === "A" ? -0.4 : 0.4 });
        stage.vfx.burstSparks(ev.team === "A" ? 180 : 220, 168, 10, { color: "#7cc6ff" });
      } else if (ev.type === "magnet_repel") {
        stage.audio?.play("wrong_buzz");
      }
    },
    step({ dt, vfx, W, H }) {
      if (Math.random() < dt * 6) vfx.spawnWeather(W, H, "motes", 1, { color: "#fae69e" });
    },
    renderLayer0({ ctx, W, H, tension, time }) {
      drawNativePipelineDome(ctx, W, H, "BRUSHED_TACTILE_DIORAMA", ["#24304d", "#455a82", "#8ca4c9"], tension, time);
    },
    renderLayer1({ ctx, W }) {
      // Toy-Workshop Pegboard & Tool Cabinets
      drawTexturedBevelPanel(ctx, 16, 22, W - 32, 92, { baseColor: "#5c3c26", textureId: "oak_wood", radius: 5 });
    },
    renderLayer2({ ctx }) {
      // Stacked Red-Striped Bowling Pins at Right Finish Line
      for (const baseY of [138, 196]) {
        for (let p = 0; p < 3; p += 1) {
          const px = 426 + p * 8;
          const py = baseY + (p - 1) * 7;
          ctx.fillStyle = "#faf3e3";
          ctx.strokeStyle = "#161a2e";
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.ellipse(px, py, 3.8, 8.5, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = "#e84a5f";
          ctx.fillRect(px - 3.2, py - 2, 6.4, 2.2);
        }
      }
    },
    renderLayer3({ ctx, glowCtx, H }) {
      drawSmoothVolumetricCone(ctx, glowCtx, 120, 0, 210, H, 46, 170, "#fae69e", 0.16);
    },
    renderLayer4() {},
    renderLayer5({ ctx, W, H }) {
      // Varnished Oak Workshop Floor Lanes
      drawTexturedBevelPanel(ctx, 0, 114, W, H - 114, { baseColor: "#8c5934", textureId: "oak_wood", textureAlpha: 0.36, radius: 0, rivets: false });
      ctx.strokeStyle = "rgba(250, 243, 227, 0.3)";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(20, 168);
      ctx.lineTo(W - 20, 168);
      ctx.stroke();
    },
    renderLayer6({ ctx, modeState }) {
      const sA = clampNum(modeState.magnet_a, 10, 100, 62);
      const sB = clampNum(modeState.magnet_b, 10, 100, 52);
      const xA = 56 + (sA / 100) * 340;
      const xB = 56 + (sB / 100) * 340;
      ctx.fillStyle = "rgba(18, 16, 30, 0.38)";
      ctx.beginPath();
      ctx.ellipse(xA, 152, 12 + sA * 0.14, 5, 0, 0, Math.PI * 2);
      ctx.ellipse(xB, 212, 12 + sB * 0.14, 5, 0, 0, Math.PI * 2);
      ctx.fill();
    },
    renderLayer7({ ctx, glowCtx, modeState, time }) {
      const sA = clampNum(modeState.magnet_a, 10, 100, 62);
      const sB = clampNum(modeState.magnet_b, 10, 100, 52);

      const drawMagnetBall = (size, y, coreCol, timeSign) => {
        const x = 56 + (size / 100) * 340;
        const r = 11 + (size / 100) * 14;
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(time * 3.2 * timeSign);
        const g = ctx.createRadialGradient(-r * 0.3, -r * 0.3, 2, 0, 0, r);
        g.addColorStop(0, "#faf3e3");
        g.addColorStop(0.45, coreCol);
        g.addColorStop(1, "#182038");
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(0, 0, r, 0, Math.PI * 2);
        ctx.fill();

        // Accreted Brass Gears, Bolts & Rubber Duck Crust!
        const items = Math.max(3, Math.floor(size / 12));
        for (let i = 0; i < items; i += 1) {
          const a = (i / items) * Math.PI * 2;
          const ix = Math.cos(a) * (r - 1);
          const iy = Math.sin(a) * (r - 1);
          ctx.fillStyle = i % 3 === 0 ? "#fad02c" : i % 3 === 1 ? "#c98a32" : "#7cc6ff";
          ctx.beginPath();
          ctx.arc(ix, iy, 3.2, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
        if (glowCtx) {
          glowCtx.strokeStyle = "rgba(124, 198, 255, 0.45)";
          glowCtx.lineWidth = 2.5;
          glowCtx.beginPath();
          glowCtx.arc(x, y, r + 4, 0, Math.PI * 2);
          glowCtx.stroke();
        }
      };

      drawMagnetBall(sA, 140, "#e84a5f", 1);
      drawMagnetBall(sB, 198, "#2b7de0", -1);

      drawDiegeticBar(ctx, glowCtx, { x: 24, y: 242, w: 176, h: 13, ratio: sA / 100, colorA: "#e84a5f", colorB: "#f7d47c", label: "CRIMSON COIL", valueText: `${Math.round(sA)}%` });
      drawDiegeticBar(ctx, glowCtx, { x: 280, y: 242, w: 176, h: 13, ratio: sB / 100, colorA: "#2b7de0", colorB: "#7cc6ff", label: "COBALT COIL", valueText: `${Math.round(sB)}%` });
    },
    renderLayer8({ ctx, W, H, time }) {
      drawForegroundFrame(ctx, W, H, time, "pillars");
    },
    renderLayer9({ setAmbient, addLight }) {
      setAmbient("#161a2e", 0.16);
      addLight(210, 120, 140, "#fae69e", 0.72, 0.03);
    }
  };
}

/* =========================================================================
   26. GRAND BALANCE SEESAW — Sunny Circus Big-Top (BRUSHED_TACTILE_DIORAMA)
   ========================================================================= */
function createGrandSeesawMode() {
  const tiltSpring = new Spring1D(0, 120, 12);
  return {
    pipeline: "BRUSHED_TACTILE_DIORAMA",
    onEnter() { tiltSpring.snap(0); },
    onEvent(ev, stage) {
      if (ev.type === "seesaw_drop" || ev.type === "seesaw_misfire") {
        stage.audio?.play("whistle_drop");
        const snd = ev.weight === "piano" ? "piano_plonk" : ev.weight === "duck" ? "rubber_squeak" : "boulder_smash";
        stage.audio?.play(snd);
        stage.audio?.play("wood_creak");
        stage.vfx.addTrauma(0.28);
      }
    },
    step({ modeState, dt, vfx, W, H }) {
      tiltSpring.setTarget(Number(modeState.tilt_deg) || 0);
      tiltSpring.step(dt);
      if (Math.random() < dt * 6) vfx.burstConfetti(40 + Math.random() * 400, 18, 1);
      void W;
      void H;
    },
    renderLayer0({ ctx, W, H, tension, time }) {
      drawNativePipelineDome(ctx, W, H, "BRUSHED_TACTILE_DIORAMA", ["#2b1e45", "#6e2c52", "#c9624c"], tension, time);
    },
    renderLayer1({ ctx, W }) {
      // Striped Red-and-Cream Circus Tent Canopy
      const stripes = 12;
      const sw = W / stripes;
      for (let i = 0; i < stripes; i += 1) {
        ctx.fillStyle = i % 2 === 0 ? "#b8324a" : "#efe2c8";
        ctx.fillRect(i * sw, 0, sw + 1, 146);
      }
    },
    renderLayer2({ ctx, W, time }) {
      // Swinging Bunting Pennants
      for (let i = 0; i < 11; i += 1) {
        const px = 20 + i * 42;
        const sway = Math.sin(time * 3 + i) * 2;
        ctx.fillStyle = i % 2 === 0 ? "#fad02c" : "#2b7de0";
        ctx.beginPath();
        ctx.moveTo(px, 34);
        ctx.lineTo(px + 22, 34);
        ctx.lineTo(px + 11 + sway, 52);
        ctx.closePath();
        ctx.fill();
      }
      void W;
    },
    renderLayer3({ ctx, glowCtx, H }) {
      drawSmoothVolumetricCone(ctx, glowCtx, 240, 0, 240, H, 60, 220, "#fae69e", 0.16);
    },
    renderLayer4() {},
    renderLayer5({ ctx, W, H, time }) {
      // Colorful Foam Ball Pit Below Seesaw + Brass Fulcrum Pedestal
      const cols = ["#e84a5f", "#2b7de0", "#fad02c", "#5be0a6", "#c56bff"];
      for (let i = 0; i < 38; i += 1) {
        const bx = 18 + (i * 12.4);
        const by = 216 + (i % 3) * 7 + Math.sin(time * 3 + i) * 1.2;
        ctx.fillStyle = cols[i % cols.length];
        ctx.beginPath();
        ctx.arc(bx, by, 7.5, 0, Math.PI * 2);
        ctx.fill();
      }
      // Riveted Brass Fulcrum Triangle
      ctx.fillStyle = "#c99236";
      ctx.strokeStyle = "#161a2e";
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(240, 152);
      ctx.lineTo(266, 214);
      ctx.lineTo(214, 214);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      void W;
      void H;
    },
    renderLayer6() {},
    renderLayer7({ ctx, glowCtx }) {
      const rad = (tiltSpring.value * Math.PI) / 180;
      ctx.save();
      ctx.translate(240, 152);
      ctx.rotate(rad);

      // Giant Varnished Oak Plank
      drawTexturedBevelPanel(ctx, -168, -6, 336, 12, {
        baseColor: "#8c5630",
        litColor: "#cfa06b",
        textureId: "oak_wood",
        radius: 3
      });

      // Left Weights (Watermelon & Duck) vs Right Weights (Upright Piano & Iron Anvil)
      // Watermelon
      ctx.fillStyle = "#389c5e";
      ctx.beginPath();
      ctx.ellipse(-122, -16, 13, 10, 0, 0, Math.PI * 2);
      ctx.fill();
      // Rubber Duck
      ctx.fillStyle = "#fad02c";
      ctx.beginPath();
      ctx.arc(-84, -13, 7, 0, Math.PI * 2);
      ctx.arc(-79, -20, 4.5, 0, Math.PI * 2);
      ctx.fill();

      // Upright Piano on Right
      drawTexturedBevelPanel(ctx, 68, -28, 28, 22, { baseColor: "#4a281d", textureId: "oak_wood", radius: 2 });
      ctx.fillStyle = "#faf3e3";
      ctx.fillRect(71, -15, 22, 4);
      // Heavy Iron Anvil
      drawTexturedBevelPanel(ctx, 114, -20, 26, 14, { baseColor: "#364059", textureId: "brushed_metal", radius: 2 });

      ctx.restore();

      const norm = 0.5 + tiltSpring.value / 70;
      drawDiegeticBar(ctx, glowCtx, { x: 110, y: 242, w: 260, h: 13, ratio: norm, colorA: "#e84a5f", colorB: "#2b7de0", label: "RUBY TORQUE", valueText: "AZURE TORQUE", segments: 10 });
    },
    renderLayer8({ ctx, W, H, time }) {
      drawForegroundFrame(ctx, W, H, time, "pillars");
    },
    renderLayer9({ setAmbient, addLight }) {
      setAmbient("#1b132b", 0.16);
      addLight(240, 135, 135, "#fae69e", 0.78, 0.03);
    }
  };
}

/* =========================================================================
   27. KITE-STRING SKY DUEL — Windy Coastal Ridge (PAINTERLY_STORYBOOK)
   ========================================================================= */
function createKiteDuelMode() {
  return {
    pipeline: "PAINTERLY_STORYBOOK",
    onEvent(ev, stage) {
      if (ev.type === "kite_climb") stage.audio?.play("kite_twang");
      else if (ev.type === "kite_squall_cut") {
        stage.audio?.play("kite_twang");
        stage.vfx.burstSparks(240, 118, 20, { color: "#fae69e" });
        stage.vfx.spawnCallout(240, 90, "CROSSWIND SQUALL!", { color: "#fae69e" });
      }
    },
    step({ dt, vfx, W, H }) {
      if (Math.random() < dt * 9) vfx.spawnWeather(W, H, "leaves", 1, { color: "#f7b977" });
    },
    renderLayer0({ ctx, W, H, tension, time }) {
      drawNativePipelineDome(ctx, W, H, "PAINTERLY_STORYBOOK", ["#323f73", "#8a6894", "#f7c288"], tension, time);
    },
    renderLayer1({ ctx, W, time }) {
      for (let i = 0; i < 5; i += 1) {
        drawGouacheCluster(ctx, ((i * 112 + time * 16) % (W + 80)) - 40, 74 + (i % 2) * 18, 46, 14, {
          baseColor: "#f5cfa0",
          litColor: "#fcf4dc",
          shadeColor: "#8c7299",
          dabs: 5,
          seed: i
        });
      }
    },
    renderLayer2({ ctx, glowCtx, W, time }) {
      drawCausticLiquid(ctx, glowCtx, 0, 196, W, 42, 1, "#8ce0e8", "#2d688c", time);
    },
    renderLayer3({ ctx, W, time }) {
      // Slanted Golden Wind Ribbons
      ctx.strokeStyle = "rgba(252, 244, 220, 0.22)";
      ctx.lineWidth = 1.4;
      for (let i = 0; i < 6; i += 1) {
        const wx = ((time * 90 + i * 86) % (W + 90)) - 45;
        const wy = 48 + i * 24;
        ctx.beginPath();
        ctx.moveTo(wx, wy);
        ctx.quadraticCurveTo(wx + 24, wy - 6, wx + 48, wy - 2);
        ctx.stroke();
      }
    },
    renderLayer4() {},
    renderLayer5({ ctx, W, H }) {
      // Grassy Coastal Cliff Headlands
      drawGouacheCluster(ctx, 56, 224, 92, 32, { baseColor: "#488c68", litColor: "#9ee0b4", shadeColor: "#264d42", dabs: 6 });
      drawGouacheCluster(ctx, W - 56, 224, 92, 32, { baseColor: "#488c68", litColor: "#9ee0b4", shadeColor: "#264d42", dabs: 6 });
      void H;
    },
    renderLayer6() {},
    renderLayer7({ ctx, glowCtx, modeState, time }) {
      const kA = clampNum(modeState.kite_a, 10, 100, 74);
      const kB = clampNum(modeState.kite_b, 10, 100, 66);

      const drawDiamondKite = (anchorX, kx, ky, col, accent) => {
        // Taut Braided Kite String
        ctx.strokeStyle = "#fcf4dc";
        ctx.lineWidth = 1.1;
        ctx.beginPath();
        ctx.moveTo(anchorX, 206);
        ctx.quadraticCurveTo((anchorX + kx) * 0.5, (206 + ky) * 0.5 + 14, kx, ky);
        ctx.stroke();

        // Multi-segment Flowing Ribbon Tail with Paper Lantern Tags
        ctx.strokeStyle = accent;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(kx, ky + 14);
        for (let s = 1; s <= 5; s += 1) {
          const tx = kx - s * 7 + Math.sin(time * 7 + s) * 6;
          const ty = ky + 14 + s * 8;
          ctx.lineTo(tx, ty);
        }
        ctx.stroke();

        // Braided Gouache Diamond Kite
        ctx.save();
        ctx.translate(kx, ky);
        ctx.rotate(Math.sin(time * 3.5 + kx) * 0.12);
        ctx.fillStyle = col;
        ctx.strokeStyle = "#241d36";
        ctx.lineWidth = 1.3;
        ctx.beginPath();
        ctx.moveTo(0, -16);
        ctx.lineTo(13, 0);
        ctx.lineTo(0, 16);
        ctx.lineTo(-13, 0);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      };

      const yA = 176 - (kA / 100) * 124;
      const yB = 176 - (kB / 100) * 124;
      drawDiamondKite(76, 196 + Math.sin(time * 2.2) * 16, yA, "#d96b43", "#fae69e");
      drawDiamondKite(404, 284 - Math.sin(time * 2.0) * 16, yB, "#3f8f7b", "#9de0be");

      drawDiegeticBar(ctx, glowCtx, { x: 24, y: 242, w: 176, h: 13, ratio: kA / 100, colorA: "#d96b43", colorB: "#fae69e", label: "SUNBURST", valueText: `${Math.round(kA)}M` });
      drawDiegeticBar(ctx, glowCtx, { x: 280, y: 242, w: 176, h: 13, ratio: kB / 100, colorA: "#3f8f7b", colorB: "#9de0be", label: "ZEPHYR", valueText: `${Math.round(kB)}M` });
    },
    renderLayer8({ ctx, W, H, time }) {
      drawForegroundFrame(ctx, W, H, time, "ferns");
    },
    renderLayer9({ setAmbient, addLight }) {
      setAmbient("#241c38", 0.14);
      addLight(240, 82, 130, "#fae69e", 0.72, 0.03);
    }
  };
}

export function createBatchATeamRenderers() {
  return {
    prism_relay: createPrismRelayMode(),
    neon_domino: createNeonDominoMode(),
    cyber_sumo: createCyberSumoMode(),
    sandcastle_tide: createSandcastleTideMode(),
    torch_relay: createTorchRelayMode(),
    origami_fold: createOrigamiFoldMode(),
    shadowbox_puppet: createShadowboxPuppetMode(),
    scrap_magnet: createScrapMagnetMode(),
    grand_seesaw: createGrandSeesawMode(),
    kite_duel: createKiteDuelMode()
  };
}
