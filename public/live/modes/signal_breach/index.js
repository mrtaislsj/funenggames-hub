// Mode 39: Signal Breach — Custom GLSL ES 3.00 Submarine Cipher Firewall vs. Glitch Virus
// Primary Engine: ENGINE_C_WEBGL2_SHADER (Radar Sweep, Forcefield Dome & Glitch Distortion Tendrils)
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

const SIGNAL_BREACH_GLSL = `
void main() {
  vec2 uv = v_uv;
  float aspect = u_res.x / max(1.0, u_res.y);
  vec2 p = vec2((uv.x - 0.5) * aspect, uv.y - 0.54);

  float shieldHp = u_stateA.x;
  float cipherProg = u_stateA.y;

  vec3 col = mix(u_colMid, u_colTop, smoothstep(0.08, 0.96, uv.y));
  float sonarCone = volumetricCone(uv, vec2(0.50, 0.96), vec2(0.50, 0.14), 0.04, 0.30);
  col += vec3(0.14, 0.65, 0.82) * sonarCone * 0.24;

  // Rotating Submarine Sonar Sweep & Concentric Firewall Dome
  float r = length(p);
  float ang = atan(p.y, p.x);
  float sweep = fract((ang + 3.14159) / 6.28318 - u_time * 0.32);
  float radarGlow = pow(sweep, 5.0) * smoothstep(0.32, 0.02, r);
  float ringOuter = exp(-abs(r - 0.24) * 58.0);
  float ringInner = exp(-abs(r - 0.19) * 64.0);

  vec3 shieldCol = mix(vec3(0.98, 0.34, 0.50), vec3(0.38, 0.88, 0.98), shieldHp);
  col += shieldCol * (radarGlow * 0.38 + ringOuter * 0.72 + ringInner * 0.45);
  col += vec3(0.98, 0.88, 0.56) * exp(-r * 14.0) * (0.25 + cipherProg * 0.55);

  // Encroaching Red Glitch Virus Scan-Bars from Left & Right Edges
  float bandY = floor(uv.y * 28.0);
  float glitchNoise = hash21(vec2(bandY, floor(u_time * 9.0)));
  float edgeDist = min(uv.x, 1.0 - uv.x);
  float virusReach = (1.0 - shieldHp) * 0.32 + 0.08;
  float glitchMask = smoothstep(virusReach, 0.0, edgeDist) * step(0.58, glitchNoise);
  col += vec3(0.96, 0.22, 0.44) * glitchMask * 0.68;

  fragColor = finishSceneColor(col, uv);
}
`;

export function createMode() {
  function drawCipherGlyph(ctx, cx, cy, r, kind, col) {
    ctx.save();
    ctx.strokeStyle = col;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    if (kind === "DELTA") {
      ctx.moveTo(cx, cy - r);
      ctx.lineTo(cx + r, cy + r * 0.8);
      ctx.lineTo(cx - r, cy + r * 0.8);
      ctx.closePath();
    } else if (kind === "DIAMOND") {
      ctx.moveTo(cx, cy - r);
      ctx.lineTo(cx + r, cy);
      ctx.lineTo(cx, cy + r);
      ctx.lineTo(cx - r, cy);
      ctx.closePath();
    } else if (kind === "CROSS") {
      ctx.moveTo(cx - r, cy);
      ctx.lineTo(cx + r, cy);
      ctx.moveTo(cx, cy - r);
      ctx.lineTo(cx, cy + r);
    } else {
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
    }
    ctx.stroke();
    ctx.restore();
  }

  return {
    id: "signal_breach",
    name: "Signal Breach",
    engine: "ENGINE_C_WEBGL2_SHADER",
    fallbackEngine: "ENGINE_E_CANVAS_ART",
    pipeline: "CINEMATIC_NOIR_VOLUMETRIC",
    readabilitySurface: "dark-frosted",
    primary: "#20a4c9",
    accent: "#ff6b8b",
    shaderColors: { top: "#090e1e", mid: "#122645" },
    fragmentShaderBody: SIGNAL_BREACH_GLSL,

    computeShaderStateA(ms) {
      const hp = clampNum(ms?.firewall_hp, 0, 100, 82) / 100;
      const ciphers = Array.isArray(ms?.cipher_target) ? ms.cipher_target : ["DELTA", "DIAMOND", "RING"];
      const prog = Math.min(1, (Number(ms?.cipher_progress) || 1) / Math.max(1, ciphers.length));
      return [hp, prog, 0, 0];
    },

    onEvent(ev, stage) {
      if (ev.type === "cipher_sealed" || ev.type === "firewall_boost") {
        triggerMaterialFoley("sonar_ping");
        stage.audio?.play("sonar_ping");
        stage.vfx.spawnShockwave(240, 128, { color: "#9ef2ff", endSize: 88 });
      } else if (ev.type === "virus_glitch") {
        stage.audio?.play("anti_spam");
        stage.vfx.triggerChromatic(0.85);
      }
    },
    step({ dt, vfx, W, H }) {
      if (Math.random() < dt * 8) vfx.spawnWeather(W, H, "spores", 1, { color: "#ff6b8b" });
    },
    renderLayer0({ ctx, W, H, tension, time }) {
      drawNativePipelineDome(ctx, W, H, "CINEMATIC_NOIR_VOLUMETRIC", ["#090e1e", "#0f1e38", "#152b4a"], tension, time);
    },
    renderLayer1({ ctx, W }) {
      for (let x = 36; x < W; x += 82) {
        drawTexturedBevelPanel(ctx, x, 16, 18, 198, { baseColor: "#132038", textureId: "noir_marble", radius: 3 });
      }
    },
    renderLayer2({ ctx, time }) {
      ctx.strokeStyle = "rgba(255, 77, 121, 0.42)";
      ctx.lineWidth = 2;
      for (let i = 0; i < 6; i += 1) {
        const y = 54 + i * 26;
        const reach = 74 + Math.sin(time * 4 + i) * 18;
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(reach, y);
        ctx.moveTo(480, y);
        ctx.lineTo(480 - reach, y);
        ctx.stroke();
      }
    },
    renderLayer3({ ctx, glowCtx, H }) {
      drawSmoothVolumetricCone(ctx, glowCtx, 240, 10, 240, H, 24, 150, "#20a4c9", 0.16);
    },
    renderLayer4() {},
    renderLayer5({ ctx, W, H }) {
      drawTexturedBevelPanel(ctx, 18, 206, W - 36, H - 206, { baseColor: "#0e172b", textureId: "noir_marble", radius: 4 });
    },
    renderLayer6() {},
    renderLayer7({ ctx, glowCtx, modeState, time }) {
      const hp = clampNum(modeState.firewall_hp, 0, 100, 82);
      const ciphers = Array.isArray(modeState.cipher_target) ? modeState.cipher_target : ["DELTA", "DIAMOND", "RING"];
      const prog = Number(modeState.cipher_progress) || 1;

      ctx.save();
      ctx.translate(240, 124);
      ctx.strokeStyle = hp > 40 ? "#9ef2ff" : "#ff6b8b";
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.arc(0, 0, 56, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([8, 6]);
      ctx.rotate(time * 1.2);
      ctx.beginPath();
      ctx.arc(0, 0, 64, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();

      ciphers.forEach((g, idx) => {
        const gx = 204 + idx * 36;
        const active = idx < prog;
        drawCipherGlyph(ctx, gx, 124, 10, g, active ? "#fae69e" : "#9ef2ff");
        if (glowCtx && active) {
          glowCtx.fillStyle = "rgba(250, 230, 158, 0.5)";
          glowCtx.beginPath();
          glowCtx.arc(gx, 124, 14, 0, Math.PI * 2);
          glowCtx.fill();
        }
      });

      drawDiegeticBar(ctx, glowCtx, {
        x: 84,
        y: 242,
        w: 312,
        h: 13,
        ratio: hp / 100,
        colorA: "#20a4c9",
        colorB: "#9ef2ff",
        label: `FIREWALL SHIELD ${hp}%`,
        valueText: `CIPHER ${prog}/${ciphers.length}`
      });
    },
    renderLayer8({ ctx, W, H, time }) {
      drawForegroundFrame(ctx, W, H, time, "pillars");
    },
    renderLayer9({ setAmbient, addLight }) {
      setAmbient("#090d1e", 0.34);
      addLight(240, 124, 110, "#20a4c9", 0.84, 0.05);
    }
  };
}
