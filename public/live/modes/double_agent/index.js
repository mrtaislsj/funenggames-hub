// Mode 44: Double Agent — Custom GLSL ES 3.00 Noir Reactor Room & Accusation Spotlight
// Primary Engine: ENGINE_C_WEBGL2_SHADER (Emergency Accusation Cone, Holo Briefing Ring & Marble Reflections)
// Fallback / Preview: ENGINE_E_CANVAS_ART (CINEMATIC_NOIR_VOLUMETRIC)
// Readability Surface: dark-frosted
// Strictly ZERO SVGs, ZERO Unicode emojis, and ZERO pure #000000/#FFFFFF shading.

import {
  drawArticulatedAvatar,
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

const DOUBLE_AGENT_GLSL = `
void main() {
  vec2 uv = v_uv;
  float aspect = u_res.x / max(1.0, u_res.y);
  vec2 p = vec2((uv.x - 0.5) * aspect, uv.y - 0.5);

  float stability = u_stateA.x;
  float voteOpen = u_stateA.y;

  vec3 col = mix(u_colMid, u_colTop, smoothstep(0.08, 0.96, uv.y));
  float smoke = fbm4(p * 3.6 + vec2(u_time * 0.08, 0.04));
  col += vec3(0.06, 0.10, 0.19) * smoke;

  // Sweeping Noir Accusation Spotlight Cone
  float spotTargetX = 0.50 + sin(u_time * (1.4 + voteOpen * 1.1)) * 0.24;
  float cone = volumetricCone(uv, vec2(0.50, 0.96), vec2(spotTargetX, 0.14), 0.025, 0.18);
  vec3 coneCol = mix(vec3(0.36, 0.82, 0.98), vec3(0.98, 0.34, 0.50), max(voteOpen, 1.0 - stability));
  col += coneCol * cone * (0.34 + 0.24 * smoke);

  // Circular Holo-Briefing Table Ring at (0.50, 0.33)
  vec2 tableDelta = vec2((uv.x - 0.50) * aspect, (uv.y - 0.33) * 3.2);
  float tableR = length(tableDelta);
  col += vec3(0.28, 0.80, 0.98) * exp(-abs(tableR - 0.24) * 42.0) * (0.55 + stability * 0.35);

  // Polished Obsidian Marble Reflections (uv.y < 0.24)
  if (uv.y < 0.24) {
    float fy = (0.24 - uv.y) / 0.24;
    float rip = sin(fy * 58.0 - u_time * 5.0) * 0.008 * fy;
    col = mix(col, vec3(0.05, 0.08, 0.16), 0.45);
    col += coneCol * exp(-abs(uv.x + rip - spotTargetX) * 12.0) * (1.0 - fy) * 0.34;
  }

  fragColor = finishSceneColor(col, uv);
}
`;

export function createMode() {
  return {
    id: "double_agent",
    name: "Double Agent",
    engine: "ENGINE_C_WEBGL2_SHADER",
    fallbackEngine: "ENGINE_E_CANVAS_ART",
    pipeline: "CINEMATIC_NOIR_VOLUMETRIC",
    readabilitySurface: "dark-frosted",
    primary: "#ff6b8b",
    accent: "#5ec8f8",
    shaderColors: { top: "#090d1c", mid: "#15213b" },
    fragmentShaderBody: DOUBLE_AGENT_GLSL,

    computeShaderStateA(ms) {
      const stab = clampNum(ms?.reactor_stability, 0, 100, 74) / 100;
      return [stab, ms?.vote_open ? 1 : 0, 0, 0];
    },

    onEvent(ev, stage) {
      if (ev.type === "spotlight_accuse") {
        stage.audio?.play("stealth_pluck");
        stage.audio?.play("spotlight_on");
      }
    },
    step({ dt, vfx, W, H }) {
      if (Math.random() < dt * 7) vfx.spawnWeather(W, H, "motes", 1, { color: "#ff859d" });
    },
    renderLayer0({ ctx, W, H, tension, time }) {
      drawNativePipelineDome(ctx, W, H, "CINEMATIC_NOIR_VOLUMETRIC", ["#090d1c", "#131c33", "#1e2a47"], tension, time);
    },
    renderLayer1({ ctx, W }) {
      for (let x = 28; x < W; x += 74) {
        drawTexturedBevelPanel(ctx, x, 24, 48, 168, { baseColor: "#11192e", textureId: "noir_marble", radius: 3 });
      }
    },
    renderLayer2({ ctx }) {
      drawTexturedBevelPanel(ctx, 168, 34, 144, 52, { baseColor: "#162642", litColor: "#9ef2ff", radius: 4 });
    },
    renderLayer3({ ctx, glowCtx, H, time }) {
      const sx = 240 + Math.sin(time * 1.5) * 96;
      drawSmoothVolumetricCone(ctx, glowCtx, 240, 12, sx, H, 14, 78, "#ff6b8b", 0.22);
    },
    renderLayer4() {},
    renderLayer5({ ctx, W, H }) {
      drawTexturedBevelPanel(ctx, 12, 186, W - 24, H - 186, { baseColor: "#0e1526", textureId: "noir_marble", radius: 4 });
      ctx.fillStyle = "#182742";
      ctx.strokeStyle = "#5ec8f8";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(240, 182, 108, 24, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    },
    renderLayer6({ players, time, drawScanlineReflection }) {
      drawScanlineReflection(208, 22, 0.25, 1.0, (rCtx) => {
        const list = players.length ? players.slice(0, 6) : [{}, {}, {}, {}];
        list.forEach((_, idx) => {
          const ax = 96 + idx * (288 / Math.max(1, list.length - 1));
          drawArticulatedAvatar(rCtx, null, { x: ax, y: 174, scale: 1.25, color: "#5ec8f8", anim: time + idx });
        });
      });
    },
    renderLayer7({ ctx, glowCtx, modeState, players, time }) {
      const stab = clampNum(modeState.reactor_stability, 0, 100, 74);
      const list = players.length ? players.slice(0, 6) : [{}, {}, {}, {}];

      list.forEach((_, idx) => {
        const ax = 96 + idx * (288 / Math.max(1, list.length - 1));
        drawArticulatedAvatar(ctx, glowCtx, {
          x: ax,
          y: 172,
          scale: 1.32,
          color: idx === 1 ? "#ff6b8b" : "#9ef2ff",
          anim: time + idx,
          label: ""
        });
      });

      drawDiegeticBar(ctx, glowCtx, {
        x: 84,
        y: 242,
        w: 312,
        h: 13,
        ratio: stab / 100,
        colorA: "#d9385a",
        colorB: "#9ef2ff",
        label: `REACTOR INTEGRITY ${stab}%`,
        valueText: modeState.vote_open ? "EMERGENCY VOTE!" : "SCANNING MOLES"
      });
    },
    renderLayer8({ ctx, W, H, time }) {
      drawForegroundFrame(ctx, W, H, time, "pillars");
    },
    renderLayer9({ setAmbient, addLight, time }) {
      setAmbient("#090d1c", 0.34);
      addLight(240 + Math.sin(time * 1.5) * 96, 168, 76, "#ff6b8b", 0.85, 0.05);
    }
  };
}
