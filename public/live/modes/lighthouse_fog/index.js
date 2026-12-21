// Mode 29: Lighthouse Fogbreak — Custom WebGL 2 GLSL ES 3.00 Stormy Harbor Fog & Fresnel Beam
// Primary Engine: ENGINE_C_WEBGL2_SHADER (Multi-Octave FBM Fog, Rain Streaks & Fresnel Light Cone)
// Fallback / Preview: ENGINE_E_CANVAS_ART (CINEMATIC_NOIR_VOLUMETRIC)
// Readability Surface: dark-frosted
// Strictly ZERO SVGs, ZERO Unicode emojis, and ZERO pure #000000/#FFFFFF shading.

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

const LIGHTHOUSE_FOG_GLSL = `
void main() {
  vec2 uv = v_uv;
  float aspect = u_res.x / max(1.0, u_res.y);
  vec2 p = vec2((uv.x - 0.5) * aspect, uv.y - 0.5);

  float watt = u_stateA.x;
  float shipU = u_stateA.y;

  // Stormy night sky + distant sheet lightning flicker
  vec3 col = mix(u_colMid, u_colTop, smoothstep(0.18, 0.96, uv.y));
  float flash = pow(max(0.0, sin(u_time * 0.9) * sin(u_time * 4.7)), 14.0);
  col += vec3(0.24, 0.36, 0.54) * flash;

  // Multi-octave rolling FBM harbor fog banks
  float fogA = fbm4(p * 3.1 + vec2(-u_time * 0.14, 0.03));
  float fogB = fbm4(p * 5.8 + vec2(-u_time * 0.24, -0.07));
  float fog = mix(fogA, fogB, 0.45);
  col += vec3(0.10, 0.18, 0.28) * fog * (1.25 - watt * 0.35);

  // Rotating Fresnel Lighthouse Beam Cone from Left Tower Lantern (0.156, 0.79)
  vec2 lantern = vec2(0.156, 0.79);
  vec2 target = vec2(0.70 + sin(u_time * 1.1) * 0.14, 0.26);
  float cone = volumetricCone(uv, lantern, target, 0.022, 0.08 + watt * 0.24);
  col += vec3(0.98, 0.89, 0.58) * cone * (0.34 + watt * 0.58) * (0.72 + 0.45 * fog);
  col += vec3(0.98, 0.92, 0.72) * exp(-length(uv - lantern) * 26.0) * (0.65 + watt * 0.35);

  // Slanted storm rain streaks lit inside the beam
  float rainCoord = (uv.x * 46.0 + uv.y * 12.0) + u_time * 18.0;
  float rain = smoothstep(0.92, 0.99, sin(rainCoord) * 0.5 + 0.5) * noise2d(uv * 28.0 + u_time * 9.0);
  col += vec3(0.62, 0.82, 0.96) * rain * (0.14 + cone * 0.45);

  // Rippled storm-sea reflections below horizon (uv.y < 0.30)
  if (uv.y < 0.30) {
    float fy = (0.30 - uv.y) / 0.30;
    float wave = sin(fy * 54.0 - u_time * 6.4 + fbm4(uv * 10.0) * 4.0) * 0.015 * fy;
    float towerRef = exp(-abs(uv.x + wave - 0.16) * 14.0) * (1.0 - fy);
    float beamRef = exp(-abs(uv.x - wave - mix(0.32, target.x, fy)) * 6.0) * (1.0 - fy * 0.7);
    float shipX = mix(0.82, 0.34, shipU);
    float shipRef = exp(-abs(uv.x + wave - shipX) * 22.0) * (1.0 - fy);
    col = mix(col, vec3(0.05, 0.11, 0.20), 0.55);
    col += vec3(0.98, 0.88, 0.56) * (towerRef * 0.48 + beamRef * 0.26 * watt)
         + vec3(0.38, 0.84, 0.96) * shipRef * 0.28;
  }

  fragColor = finishSceneColor(col, uv);
}
`;

export function createMode() {
  return {
    id: "lighthouse_fog",
    name: "Lighthouse Fogbreak",
    engine: "ENGINE_C_WEBGL2_SHADER",
    fallbackEngine: "ENGINE_E_CANVAS_ART",
    pipeline: "CINEMATIC_NOIR_VOLUMETRIC",
    readabilitySurface: "dark-frosted",
    primary: "#fae69e",
    accent: "#5ec8f8",
    shaderColors: { top: "#090f1e", mid: "#152847" },
    fragmentShaderBody: LIGHTHOUSE_FOG_GLSL,

    computeShaderStateA(ms) {
      const watt = clampNum(ms?.beam_wattage, 15, 100, 76) / 100;
      const prog = clampNum(ms?.ship_progress, 0, 100, 52) / 100;
      return [watt, prog, 0, 0];
    },

    onEvent(ev, stage) {
      if (ev.type === "fresnel_polish" || ev.type === "fresnel_sector_swept") {
        stage?.audio?.play?.(ev.sector === "channel" ? "bell_buoy" : "charge_sweep");
      } else if (ev.type === "fresnel_spray_wiped" || ev.type === "salt_spray_glare") {
        stage?.audio?.play?.("wave_wash");
      } else if (ev.type === "ship_channel_clear") {
        stage?.audio?.play?.("foghorn_drone");
        stage?.vfx?.spawnCallout?.(260, 134, "CLEAR!", { color: "#fae69e" });
      }
    },
    step({ dt, vfx, W, H }) {
      if (Math.random() < dt * 22) vfx.spawnWeather(W, H, "rain", 2, { groundY: 202 });
    },
    renderLayer0({ ctx, W, H, tension, time }) {
      drawNativePipelineDome(ctx, W, H, "CINEMATIC_NOIR_VOLUMETRIC", ["#090e1c", "#12213b", "#1e3759"], tension, time);
    },
    renderLayer1({ ctx, W }) {
      ctx.fillStyle = "#0e1729";
      ctx.beginPath();
      ctx.moveTo(0, 196);
      ctx.lineTo(48, 92);
      ctx.lineTo(118, 186);
      ctx.lineTo(318, 192);
      ctx.lineTo(392, 114);
      ctx.lineTo(W, 178);
      ctx.lineTo(W, 210);
      ctx.lineTo(0, 210);
      ctx.closePath();
      ctx.fill();
    },
    renderLayer2({ ctx }) {
      drawTexturedBevelPanel(ctx, 62, 62, 26, 124, { baseColor: "#263854", litColor: "#eef8fc", textureId: "noir_marble", radius: 3, rivets: false });
      drawTexturedBevelPanel(ctx, 58, 46, 34, 18, { baseColor: "#c98a32", litColor: "#fdf6e2", radius: 3 });
    },
    renderLayer3({ ctx, glowCtx, modeState, time }) {
      const watt = clampNum(modeState.beam_wattage, 15, 100, 76);
      const dstX = 340 + Math.sin(time * 1.1) * 70;
      const coneW = 36 + (watt / 100) * 110;
      drawSmoothVolumetricCone(ctx, glowCtx, 75, 55, dstX, 198, 12, coneW, "#fae69e", 0.14 + (watt / 100) * 0.24);
    },
    renderLayer4({ ctx, W, time }) {
      ctx.fillStyle = "rgba(158, 196, 224, 0.12)";
      for (let i = 0; i < 4; i += 1) {
        const fx = ((i * 140 + time * 18) % (W + 120)) - 60;
        ctx.beginPath();
        ctx.ellipse(fx, 156 + (i % 2) * 16, 78, 14, 0, 0, Math.PI * 2);
        ctx.fill();
      }
    },
    renderLayer5({ ctx, glowCtx, W, H, time }) {
      drawCausticLiquid(ctx, glowCtx, 0, 188, W, H - 188, 1, "#5ec8f8", "#0b182e", time);
    },
    renderLayer6({ drawScanlineReflection }) {
      drawScanlineReflection(190, 36, 0.32, 1.8, (rCtx) => {
        rCtx.fillStyle = "#fae69e";
        rCtx.fillRect(64, 48, 22, 130);
      });
    },
    renderLayer7({ ctx, glowCtx, modeState, time }) {
      const prog = clampNum(modeState.ship_progress, 0, 100, 52);
      const watt = clampNum(modeState.beam_wattage, 15, 100, 76);
      const sx = 392 - (prog / 100) * 230;
      const sy = 184 + Math.sin(time * 2.6) * 2.5;

      ctx.save();
      ctx.translate(sx, sy);
      ctx.rotate(Math.sin(time * 2.2) * 0.04);
      ctx.fillStyle = "#192a45";
      ctx.strokeStyle = "#9ef2ff";
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(-28, -4);
      ctx.lineTo(26, -4);
      ctx.lineTo(20, 7);
      ctx.lineTo(-22, 7);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#d95b43";
      ctx.fillRect(-12, -12, 18, 8);
      ctx.fillStyle = "#fae69e";
      ctx.fillRect(8, -15, 8, 11);
      ctx.restore();

      drawDiegeticBar(ctx, glowCtx, { x: 84, y: 242, w: 312, h: 13, ratio: watt / 100, colorA: "#20a4c9", colorB: "#fae69e", label: `FRESNEL ${watt}%`, valueText: `HARBOR ${prog}%` });
    },
    renderLayer8({ ctx, W, H, time }) {
      drawForegroundFrame(ctx, W, H, time, "pillars");
    },
    renderLayer9({ setAmbient, addLight }) {
      setAmbient("#090f1f", 0.34);
      addLight(75, 55, 95, "#fae69e", 0.92, 0.04);
    }
  };
}
