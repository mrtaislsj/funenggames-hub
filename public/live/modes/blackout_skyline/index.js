// Mode 30: Blackout Skyline — Custom WebGL 2 GLSL ES 3.00 Rain-Soaked Awakening Metropolis
// Primary Engine: ENGINE_C_WEBGL2_SHADER (District Grid Energization, Cable Arcs & River Reflections)
// Fallback / Preview: ENGINE_E_CANVAS_ART (CINEMATIC_NOIR_VOLUMETRIC)
// Readability Surface: dark-frosted
// Strictly ZERO SVGs, ZERO Unicode emojis, and ZERO pure #000000/#FFFFFF shading.

import { triggerMaterialFoley } from "../../audio/foley-synth.js?v=3";
import {
  drawCausticLiquid,
  drawDiegeticBar,
  drawForegroundFrame,
  drawNativePipelineDome,
  drawSmoothVolumetricCone,
  drawTexturedBevelPanel
} from "../../live-stage.js?v=7";

function clampNum(val, lo, hi, fallback) {
  const n = Number(val);
  return Number.isFinite(n) ? Math.max(lo, Math.min(hi, n)) : fallback;
}

const BLACKOUT_SKYLINE_GLSL = `
void main() {
  vec2 uv = v_uv;
  float aspect = u_res.x / max(1.0, u_res.y);
  vec2 p = vec2((uv.x - 0.5) * aspect, uv.y - 0.5);

  float litRatio = u_stateA.x; // 0..1 across 6 districts
  float gridCharge = u_stateA.y;

  // Rainy storm sky dome
  vec3 col = mix(u_colMid, u_colTop, smoothstep(0.15, 0.96, uv.y));
  float cloud = fbm4(p * 3.0 + vec2(u_time * 0.09, 0.02));
  col += vec3(0.06, 0.11, 0.20) * cloud;

  // 6 District Skyscraper Beacons & Rooftop Searchlights
  for (int i = 0; i < 6; i++) {
    float fi = float(i);
    float dx = 0.11 + fi * 0.15;
    float on = smoothstep(fi / 6.0, (fi + 0.5) / 6.0, litRatio);
    if (on > 0.02) {
      vec3 dCol = mod(fi, 2.0) < 0.5 ? vec3(0.98, 0.88, 0.58) : vec3(0.36, 0.84, 0.98);
      float cone = volumetricCone(uv, vec2(dx, 0.68), vec2(dx + sin(u_time * 0.8 + fi) * 0.08, 0.98), 0.015, 0.09);
      float aura = exp(-length(vec2((uv.x - dx) * 2.4, uv.y - 0.45)) * 6.5);
      col += dCol * (cone * 0.26 + aura * 0.30) * on;
    }
  }

  // Overhead high-voltage surge arc traveling across lit districts
  float arcMaxX = mix(0.12, 0.86, max(0.16, litRatio));
  float surgeX = mix(0.11, arcMaxX, fract(u_time * 0.45));
  float cableGlow = beamGlow(uv, vec2(0.11, 0.62), vec2(arcMaxX, 0.62), 0.003, 0.018);
  col += vec3(0.45, 0.88, 0.98) * cableGlow * (0.35 + gridCharge * 0.45);
  col += vec3(0.98, 0.92, 0.68) * exp(-length(uv - vec2(surgeX, 0.62)) * 34.0);

  // Wet harbor river scanline reflections below uv.y < 0.27
  if (uv.y < 0.27) {
    float fy = (0.27 - uv.y) / 0.27;
    float rip = sin(fy * 64.0 - u_time * 6.0) * 0.012 * fy;
    col = mix(col, vec3(0.05, 0.09, 0.18), 0.58);
    for (int i = 0; i < 6; i++) {
      float fi = float(i);
      float dx = 0.11 + fi * 0.15;
      float on = smoothstep(fi / 6.0, (fi + 0.5) / 6.0, litRatio);
      vec3 dCol = mod(fi, 2.0) < 0.5 ? vec3(0.98, 0.86, 0.54) : vec3(0.36, 0.84, 0.98);
      float streak = exp(-abs(uv.x + rip - dx) * 18.0) * (1.0 - fy * 0.85);
      col += dCol * streak * 0.38 * on;
    }
  }

  fragColor = finishSceneColor(col, uv);
}
`;

export function createMode() {
  return {
    id: "blackout_skyline",
    name: "Blackout Skyline",
    engine: "ENGINE_C_WEBGL2_SHADER",
    fallbackEngine: "ENGINE_E_CANVAS_ART",
    pipeline: "CINEMATIC_NOIR_VOLUMETRIC",
    readabilitySurface: "dark-frosted",
    primary: "#fae69e",
    accent: "#5ec8f8",
    shaderColors: { top: "#090e1c", mid: "#13223d" },
    fragmentShaderBody: BLACKOUT_SKYLINE_GLSL,

    computeShaderStateA(ms) {
      const lit = clampNum(ms?.districts_lit, 0, 6, 4) / 6;
      const charge = clampNum(ms?.grid_charge, 0, 100, 55) / 100;
      return [lit, charge, 0, 0];
    },

    onEvent(ev, stage) {
      if (ev.type === "relay_arc" || ev.type === "breaker_fuse_reset") {
        stage?.audio?.play?.(ev.type === "breaker_fuse_reset" ? "power_hum" : "charge_sweep");
      } else if (ev.type === "district_energized" || ev.type === "district_circuit_routed") {
        triggerMaterialFoley("plasma_arc");
        stage?.audio?.play?.("breaker_snap");
        stage?.audio?.play?.(ev.type === "district_circuit_routed" ? "grid_surge" : "correct_chime");
        stage?.vfx?.heavyImpact?.(60 + (Number(ev.districts_lit) || 1) * 62, 136, "#fae69e", 0.95, 200);
      } else if (ev.type === "transformer_fault") {
        stage?.audio?.play?.("wrong_buzz");
        stage?.vfx?.burstSparks?.(240, 120, 16, { color: "#ff6b8b" });
      }
    },
    step({ dt, vfx, W, H }) {
      if (Math.random() < dt * 20) vfx.spawnWeather(W, H, "rain", 2, { groundY: 202 });
    },
    renderLayer0({ ctx, W, H, tension, time }) {
      drawNativePipelineDome(ctx, W, H, "CINEMATIC_NOIR_VOLUMETRIC", ["#090e1c", "#0f1a30", "#1a2d4d"], tension, time);
    },
    renderLayer1({ ctx, W }) {
      ctx.strokeStyle = "#1c3052";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, 164);
      ctx.quadraticCurveTo(W * 0.5, 128, W, 164);
      ctx.stroke();
    },
    renderLayer2({ ctx, glowCtx, modeState }) {
      const litCount = clampNum(modeState.districts_lit, 0, 6, 4);
      for (let d = 0; d < 6; d += 1) {
        const bx = 26 + d * 72;
        const bh = 78 + ((d * 23) % 48);
        const by = 196 - bh;
        const isLit = d < litCount;

        drawTexturedBevelPanel(ctx, bx, by, 54, bh, {
          baseColor: isLit ? "#192b4a" : "#0d1424",
          textureId: "noir_marble",
          radius: 2,
          rivets: false
        });

        if (isLit) {
          for (let wy = by + 8; wy < 190; wy += 9) {
            for (let wx = bx + 6; wx < bx + 48; wx += 9) {
              if ((wx + wy + d) % 3 !== 0) {
                ctx.fillStyle = (wx + d) % 2 === 0 ? "#fae69e" : "#9ef2ff";
                ctx.fillRect(wx, wy, 4, 5);
              }
            }
          }
          if (glowCtx) {
            glowCtx.fillStyle = "rgba(250, 230, 158, 0.25)";
            glowCtx.fillRect(bx, by, 54, bh);
          }
        }
      }
    },
    renderLayer3({ ctx, glowCtx, modeState, H }) {
      const litCount = clampNum(modeState.districts_lit, 0, 6, 4);
      for (let d = 0; d < litCount; d += 2) {
        drawSmoothVolumetricCone(ctx, glowCtx, 53 + d * 72, 92, 53 + d * 72, H, 8, 56, "#9ef2ff", 0.12);
      }
    },
    renderLayer4({ ctx, glowCtx, modeState, time }) {
      const litCount = clampNum(modeState.districts_lit, 0, 6, 4);
      ctx.strokeStyle = "#3b5882";
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      for (let d = 0; d < 5; d += 1) {
        const x0 = 53 + d * 72;
        const x1 = 53 + (d + 1) * 72;
        ctx.moveTo(x0, 96);
        ctx.quadraticCurveTo((x0 + x1) * 0.5, 112, x1, 96);
      }
      ctx.stroke();

      const px = 53 + ((time * 95) % Math.max(72, litCount * 72));
      ctx.fillStyle = "#9ef2ff";
      ctx.beginPath();
      ctx.arc(px, 102, 3.5, 0, Math.PI * 2);
      ctx.fill();
      if (glowCtx) {
        glowCtx.fillStyle = "#9ef2ff";
        glowCtx.beginPath();
        glowCtx.arc(px, 102, 10, 0, Math.PI * 2);
        glowCtx.fill();
      }
    },
    renderLayer5({ ctx, glowCtx, W, H, time }) {
      drawCausticLiquid(ctx, glowCtx, 0, 196, W, H - 196, 1, "#5ec8f8", "#0a1326", time);
    },
    renderLayer6({ modeState, drawScanlineReflection }) {
      const litCount = clampNum(modeState.districts_lit, 0, 6, 4);
      drawScanlineReflection(198, 36, 0.34, 1.6, (rCtx) => {
        for (let d = 0; d < litCount; d += 1) {
          rCtx.fillStyle = d % 2 === 0 ? "#fae69e" : "#9ef2ff";
          rCtx.fillRect(32 + d * 72, 140, 42, 54);
        }
      });
    },
    renderLayer7({ ctx, glowCtx, modeState }) {
      const litCount = clampNum(modeState.districts_lit, 0, 6, 4);
      drawDiegeticBar(ctx, glowCtx, {
        x: 84,
        y: 242,
        w: 312,
        h: 13,
        ratio: litCount / 6,
        colorA: "#20a4c9",
        colorB: "#fae69e",
        label: `DISTRICTS LIT ${litCount}/6`,
        valueText: `${modeState.grid_charge || 0}% RELAY`,
        segments: 6
      });
    },
    renderLayer8({ ctx, W, H, time }) {
      drawForegroundFrame(ctx, W, H, time, "pillars");
    },
    renderLayer9({ setAmbient, addLight, modeState }) {
      const litCount = clampNum(modeState.districts_lit, 0, 6, 4);
      setAmbient("#090e1c", 0.36 - litCount * 0.03);
      for (let d = 0; d < litCount; d += 1) {
        addLight(53 + d * 72, 148, 64, d % 2 === 0 ? "#fae69e" : "#9ef2ff", 0.72, 0.05);
      }
    }
  };
}
