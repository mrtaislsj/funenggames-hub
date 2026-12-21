// Mode 18: Prism Relay — Dark Obsidian Optical Chamber & Spectral Rainbow Dispersion
// Primary Engine: ENGINE_C_WEBGL2_SHADER (GLSL ES 3.00 Refractive Rainbow Caustics & Laser Beams)
// Fallback / Preview: ENGINE_E_CANVAS_ART (CINEMATIC_NOIR_VOLUMETRIC)
// Readability Surface: dark-frosted
// Strictly ZERO SVGs, ZERO Unicode emojis, and ZERO pure #000000/#FFFFFF shading.

import { triggerMaterialFoley } from "../../audio/foley-synth.js?v=3";
import {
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

const PRISM_RELAY_GLSL = `
void main() {
  vec2 uv = v_uv;
  float aspect = u_res.x / max(1.0, u_res.y);
  vec2 p = vec2((uv.x - 0.5) * aspect, uv.y - 0.5);

  // Obsidian optical vault dome + subtle FBM dust haze
  vec3 col = mix(u_colMid, u_colTop, smoothstep(0.06, 0.96, uv.y));
  float dust = fbm4(p * 4.2 + vec2(u_time * 0.11, -u_time * 0.05));
  col += vec3(0.05, 0.11, 0.22) * dust;

  // Overhead zenith calibration cone
  float zenith = volumetricCone(uv, vec2(0.50, 0.99), vec2(0.50 + sin(u_time * 0.7) * 0.04, 0.14), 0.03, 0.24);
  col += vec3(0.45, 0.84, 0.96) * zenith * (0.18 + 0.15 * dust);

  // Team A (Ruby left) & Team B (Cyan right) bounced optical beams into central crystal (0.50, 0.52)
  float chA = u_stateA.x;
  float chB = u_stateA.y;
  float splitA = u_stateA.z;
  float splitB = u_stateA.w;

  vec2 a0 = vec2(0.09, 0.38);
  vec2 a1 = vec2(0.20, 0.62);
  vec2 a2 = vec2(0.34, 0.40);
  vec2 core = vec2(0.50, 0.52);

  vec2 b0 = vec2(0.91, 0.38);
  vec2 b1 = vec2(0.80, 0.62);
  vec2 b2 = vec2(0.66, 0.40);

  float beamA = beamGlow(uv, a0, a1, 0.005, 0.026)
              + beamGlow(uv, a1, a2, 0.005, 0.026) * smoothstep(0.2, 0.5, chA)
              + beamGlow(uv, a2, core, 0.006, 0.032) * smoothstep(0.45, 0.85, chA);
  if (splitA > 0.5) {
    beamA += beamGlow(uv, a1, core, 0.004, 0.022) * 0.85;
  }

  float beamB = beamGlow(uv, b0, b1, 0.005, 0.026)
              + beamGlow(uv, b1, b2, 0.005, 0.026) * smoothstep(0.2, 0.5, chB)
              + beamGlow(uv, b2, core, 0.006, 0.032) * smoothstep(0.45, 0.85, chB);
  if (splitB > 0.5) {
    beamB += beamGlow(uv, b1, core, 0.004, 0.022) * 0.85;
  }

  col += vec3(0.96, 0.36, 0.52) * beamA * (0.55 + 0.45 * chA);
  col += vec3(0.28, 0.80, 0.98) * beamB * (0.55 + 0.45 * chB);

  // Refractive Spectral Rainbow Caustic Rings around Central Crystal Core
  vec2 coreP = vec2(0.0, 0.02);
  float r = length(p - coreP);
  float ang = atan(p.y - coreP.y, p.x - coreP.x);
  float wave = sin(ang * 5.0 + u_time * 2.2) * 0.015;
  float ringBand = exp(-abs(r - (0.15 + wave)) * 34.0);
  vec3 rainbow = spectralColor(fract((r - 0.09) * 5.5 - u_time * 0.25));
  col += rainbow * ringBand * (0.38 + 0.42 * (chA + chB) * 0.5);
  col += vec3(0.96, 0.88, 0.62) * exp(-r * 13.0) * (0.55 + 0.35 * sin(u_time * 4.5) * 0.2);

  // Polished obsidian marble floor reflection (lower 26%)
  if (uv.y < 0.26) {
    float fy = (0.26 - uv.y) / 0.26;
    float rip = sin(fy * 62.0 - u_time * 5.8) * 0.009 * fy;
    float rL = exp(-abs(uv.x + rip - 0.26) * 11.0) * (1.0 - fy);
    float rC = exp(-abs(uv.x - rip - 0.50) * 12.0) * (1.0 - fy);
    float rR = exp(-abs(uv.x + rip - 0.74) * 11.0) * (1.0 - fy);
    col += vec3(0.96, 0.38, 0.54) * rL * 0.32
         + rainbow * rC * 0.34
         + vec3(0.28, 0.80, 0.98) * rR * 0.32;
  }

  fragColor = finishSceneColor(col, uv);
}
`;

export function createMode() {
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
    id: "prism_relay",
    name: "Prism Relay",
    engine: "ENGINE_C_WEBGL2_SHADER",
    fallbackEngine: "ENGINE_E_CANVAS_ART",
    pipeline: "CINEMATIC_NOIR_VOLUMETRIC",
    readabilitySurface: "dark-frosted",
    primary: "#ff6b8b",
    accent: "#5ec8f8",
    shaderColors: { top: "#090e20", mid: "#12213d" },
    fragmentShaderBody: PRISM_RELAY_GLSL,

    computeShaderStateA(ms) {
      const chA = clampNum(ms?.charge_a, 0, 100, 62) / 100;
      const chB = clampNum(ms?.charge_b, 0, 100, 50) / 100;
      return [chA, chB, ms?.splitter_a ? 1 : 0, ms?.splitter_b ? 1 : 0];
    },

    onEvent(ev, stage) {
      if (ev.type === "prism_align" || ev.type === "prism_beam_routed") {
        triggerMaterialFoley("glass_chime");
        stage?.audio?.play?.(ev.type === "prism_beam_routed" ? "prism_chime" : "glass_harp", { pan: ev.team === "A" ? -0.5 : 0.5 });
        stage?.vfx?.burstSparks?.(240, 128, 18, { color: ev.team === "A" ? "#ff859d" : "#9ef2ff" });
        if (ev.splitter) stage?.vfx?.spawnCallout?.(ev.team === "A" ? 130 : 350, 88, "SPLITTER!", { color: "#fae69e" });
      } else if (ev.type === "prism_lens_cleaned") {
        stage?.audio?.play?.("glass_chime");
      } else if (ev.type === "prism_crack") {
        stage?.audio?.play?.("wrong_buzz");
        stage?.vfx?.burstDebris?.(ev.team === "A" ? 130 : 350, 134, 8, { color: "#9ef2ff", groundY: 210 });
      } else if (ev.type === "beat3_climax") {
        stage?.audio?.play?.("reveal_swell");
      }
    },

    step({ dt, vfx, W, H }) {
      if (Math.random() < dt * 10) vfx.spawnWeather(W, H, "motes", 1, { color: "#9ef2ff" });
    },

    renderLayer0({ ctx, W, H, tension, time }) {
      drawNativePipelineDome(ctx, W, H, "CINEMATIC_NOIR_VOLUMETRIC", ["#090e1f", "#101b33", "#192d4d"], tension, time);
    },
    renderLayer1({ ctx, W }) {
      for (let x = 26; x < W; x += 68) {
        drawTexturedBevelPanel(ctx, x, 24, 44, 178, { baseColor: "#111b30", textureId: "noir_marble", radius: 3, rivets: false });
      }
    },
    renderLayer2({ ctx, W }) {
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
      setAmbient("#090d1f", 0.32);
      addLight(240, 128, 92, "#fae69e", 0.85, 0.06);
      addLight(118, 138, 66, "#ff6b8b", 0.68, 0.05);
      addLight(362, 138, 66, "#5ec8f8", 0.68, 0.05);
    }
  };
}
