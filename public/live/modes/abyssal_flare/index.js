// Mode 31: Abyssal Flare Dive — Custom WebGL 2 GLSL ES 3.00 Deep-Ocean Trench Caustics & Sonar
// Primary Engine: ENGINE_C_WEBGL2_SHADER (Underwater Caustic Veils, Sonar Rings & Bell Floodlights)
// Fallback / Preview: ENGINE_E_CANVAS_ART (CINEMATIC_NOIR_VOLUMETRIC)
// Readability Surface: dark-frosted
// Strictly ZERO SVGs, ZERO Unicode emojis, and ZERO pure #000000/#FFFFFF shading.

import { triggerMaterialFoley } from "../../audio/foley-synth.js?v=1";
import {
  drawDiegeticBar,
  drawForegroundFrame,
  drawNativePipelineDome,
  drawSmoothVolumetricCone,
  drawTexturedBevelPanel
} from "../../live-stage.js?v=6";

function clampNum(val, lo, hi, fallback) {
  const n = Number(val);
  return Number.isFinite(n) ? Math.max(lo, Math.min(hi, n)) : fallback;
}

const ABYSSAL_FLARE_GLSL = `
void main() {
  vec2 uv = v_uv;
  float aspect = u_res.x / max(1.0, u_res.y);
  vec2 p = vec2((uv.x - 0.5) * aspect, uv.y - 0.5);

  float depthNorm = u_stateA.x;
  float shadowDist = u_stateA.y;
  float flarePulse = u_stateA.z;

  // Deep abyssal trench gradient + bioluminescent underwater caustic curtains
  vec3 col = mix(u_colTop, u_colMid, smoothstep(0.05, 0.88, uv.y) * (1.0 - depthNorm * 0.35));
  float caust = fbm4(vec2(p.x * 6.2 + sin(u_time * 0.7 + p.y * 3.0) * 0.4, p.y * 3.4 - u_time * 0.25));
  col += vec3(0.05, 0.26, 0.38) * pow(caust, 2.2) * uv.y;

  // Twin Diving-Bell Floodlight Cones sweeping the abyssal floor
  vec2 bell = vec2(0.50, 0.56 + sin(u_time * 2.0) * 0.015);
  float sway = sin(u_time * 1.2) * 0.08;
  float coneCyan = volumetricCone(uv, bell, vec2(0.36 + sway, 0.02), 0.03, 0.22);
  float coneAmber = volumetricCone(uv, bell, vec2(0.64 + sway, 0.02), 0.03, 0.22);
  col += vec3(0.32, 0.86, 0.98) * coneCyan * (0.35 + shadowDist * 0.35);
  col += vec3(0.98, 0.84, 0.48) * coneAmber * (0.28 + shadowDist * 0.30);

  // Expanding Sonar Ping Ring + Porthole Specular Bloom
  float dBell = length(p - vec2(0.0, 0.06));
  float pingR = fract(u_time * 0.45) * 0.85;
  float sonarRing = exp(-abs(dBell - pingR) * 42.0) * (1.0 - pingR);
  col += vec3(0.45, 0.92, 0.98) * sonarRing * (0.55 + flarePulse * 0.65);
  col += vec3(0.98, 0.88, 0.58) * exp(-dBell * 12.0) * (0.55 + flarePulse * 0.45);

  // Encroaching trench darkness vignette from left & right walls when shadowDist drops
  float trenchEdge = smoothstep(0.24 + shadowDist * 0.36, 0.05, 0.5 - abs(uv.x - 0.5));
  col *= (1.0 - trenchEdge * 0.52);

  fragColor = finishSceneColor(col, uv);
}
`;

export function createMode() {
  let flareTimer = 0;

  return {
    id: "abyssal_flare",
    name: "Abyssal Flare Dive",
    engine: "ENGINE_C_WEBGL2_SHADER",
    fallbackEngine: "ENGINE_E_CANVAS_ART",
    pipeline: "CINEMATIC_NOIR_VOLUMETRIC",
    readabilitySurface: "dark-frosted",
    primary: "#5ec8f8",
    accent: "#fae69e",
    shaderColors: { top: "#090f20", mid: "#0e2845" },
    fragmentShaderBody: ABYSSAL_FLARE_GLSL,

    computeShaderStateA(ms) {
      const depth = clampNum(ms?.depth_m, 200, 1000, 640) / 1000;
      const dist = clampNum(ms?.shadow_dist, 15, 100, 68) / 100;
      return [depth, dist, flareTimer > 0 ? Math.min(1, flareTimer) : 0, 0];
    },

    onEvent(ev, stage) {
      if (ev.type === "sonar_pulse" || ev.type === "abyssal_flare_launch") {
        flareTimer = 1.0;
        triggerMaterialFoley("sonar_ping");
        stage.audio?.play("sonar_ping");
        stage.vfx.spawnShockwave(240, 128, { color: "#9ef2ff", endSize: 110, maxLife: 0.55 });
      } else if (ev.type === "floodlight_dim") {
        stage.audio?.play("hull_groan");
      }
    },
    step({ dt, vfx, W, H }) {
      if (flareTimer > 0) flareTimer = Math.max(0, flareTimer - dt * 1.4);
      if (Math.random() < dt * 12) vfx.spawnWeather(W, H, "spores", 1, { color: "#9ef2ff" });
    },
    renderLayer0({ ctx, W, H, tension, time }) {
      drawNativePipelineDome(ctx, W, H, "CINEMATIC_NOIR_VOLUMETRIC", ["#090f1f", "#0c1c36", "#102c4a"], tension, time);
    },
    renderLayer1({ ctx, W, H }) {
      ctx.fillStyle = "#091326";
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(78, 0);
      ctx.lineTo(52, H * 0.5);
      ctx.lineTo(92, H);
      ctx.lineTo(0, H);
      ctx.closePath();
      ctx.fill();

      ctx.beginPath();
      ctx.moveTo(W, 0);
      ctx.lineTo(W - 78, 0);
      ctx.lineTo(W - 52, H * 0.5);
      ctx.lineTo(W - 92, H);
      ctx.lineTo(W, H);
      ctx.closePath();
      ctx.fill();
    },
    renderLayer2({ ctx, glowCtx, time }) {
      for (let j = 0; j < 4; j += 1) {
        const jx = 96 + j * 94 + Math.sin(time * 1.4 + j) * 10;
        const jy = 186 - ((time * 14 + j * 38) % 120);
        ctx.fillStyle = "rgba(158, 242, 255, 0.42)";
        ctx.beginPath();
        ctx.arc(jx, jy, 6, Math.PI, 0);
        ctx.fill();
        if (glowCtx) {
          glowCtx.fillStyle = "rgba(32, 164, 201, 0.36)";
          glowCtx.beginPath();
          glowCtx.arc(jx, jy, 12, 0, Math.PI * 2);
          glowCtx.fill();
        }
      }
    },
    renderLayer3({ ctx, glowCtx, H, time }) {
      const sway = Math.sin(time * 1.2) * 32;
      drawSmoothVolumetricCone(ctx, glowCtx, 240, 134, 180 + sway, H, 18, 96, "#9ef2ff", 0.2);
      drawSmoothVolumetricCone(ctx, glowCtx, 240, 134, 300 + sway, H, 18, 96, "#fae69e", 0.16);
    },
    renderLayer4({ ctx, modeState, time }) {
      const dist = clampNum(modeState.shadow_dist, 15, 100, 68);
      const reach = (100 - dist) * 1.2;
      ctx.strokeStyle = "#090d1c";
      ctx.lineWidth = 7;
      ctx.lineCap = "round";
      for (let i = 0; i < 4; i += 1) {
        const isLeft = i % 2 === 0;
        const sy = 90 + i * 32;
        const tipX = isLeft ? 54 + reach : 426 - reach;
        ctx.beginPath();
        ctx.moveTo(isLeft ? 0 : 480, sy);
        ctx.quadraticCurveTo(isLeft ? 28 : 452, sy + Math.sin(time * 3 + i) * 14, tipX, sy - 6);
        ctx.stroke();
      }
    },
    renderLayer5() {},
    renderLayer6() {},
    renderLayer7({ ctx, glowCtx, modeState, time }) {
      const depth = clampNum(modeState.depth_m, 200, 1000, 640);
      const by = 118 + Math.sin(time * 2) * 4;

      ctx.strokeStyle = "#5c7599";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(240, 0);
      ctx.lineTo(240, by - 28);
      ctx.stroke();

      drawTexturedBevelPanel(ctx, 214, by - 26, 52, 54, {
        baseColor: "#263b5e",
        litColor: "#9ef2ff",
        textureId: "brushed_metal",
        radius: 22,
        rivets: true
      });
      ctx.fillStyle = "#fae69e";
      ctx.beginPath();
      ctx.arc(240, by, 11, 0, Math.PI * 2);
      ctx.fill();
      if (glowCtx) {
        glowCtx.fillStyle = "rgba(250, 230, 158, 0.62)";
        glowCtx.beginPath();
        glowCtx.arc(240, by, 24, 0, Math.PI * 2);
        glowCtx.fill();
      }

      drawDiegeticBar(ctx, glowCtx, {
        x: 84,
        y: 242,
        w: 312,
        h: 13,
        ratio: depth / 1000,
        colorA: "#20a4c9",
        colorB: "#9ef2ff",
        label: `DEPTH ${depth}M / 1000M`,
        valueText: `HULL ${modeState.hull_hp ?? 100}%`
      });
    },
    renderLayer8({ ctx, W, H, time }) {
      drawForegroundFrame(ctx, W, H, time, "pillars");
    },
    renderLayer9({ setAmbient, addLight, time }) {
      setAmbient("#090d1c", 0.38);
      addLight(240, 118 + Math.sin(time * 2) * 4, 115, "#9ef2ff", 0.88, 0.05);
    }
  };
}
