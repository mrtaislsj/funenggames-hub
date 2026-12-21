// Mode 32: Midnight Orchestra Rescue — Custom GLSL ES 3.00 6-Spotlight Concert Hall + Live 6-Stem Symphony
// Primary Engine: ENGINE_C_WEBGL2_SHADER (6 Volumetric Section Cones + Beat-Synced Golden Harmonic Ribbons)
// Fallback / Preview: ENGINE_E_CANVAS_ART (CINEMATIC_NOIR_VOLUMETRIC)
// Readability Surface: dark-frosted
// Strictly ZERO SVGs, ZERO Unicode emojis, and ZERO pure #000000/#FFFFFF shading.

import {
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

const MIDNIGHT_ORCHESTRA_GLSL = `
void main() {
  vec2 uv = v_uv;
  float aspect = u_res.x / max(1.0, u_res.y);
  vec2 p = vec2((uv.x - 0.5) * aspect, uv.y - 0.5);

  float awakeCount = u_stateA.x * 6.0; // 1..6 sections

  vec3 col = mix(u_colMid, u_colTop, smoothstep(0.08, 0.95, uv.y));
  float hallDust = fbm4(p * 3.8 + vec2(u_time * 0.07, u_time * 0.04));
  col += vec3(0.08, 0.06, 0.14) * hallDust;

  vec3 secCols[6] = vec3[6](
    vec3(0.95, 0.42, 0.51),
    vec3(0.97, 0.58, 0.22),
    vec3(0.36, 0.88, 0.65),
    vec3(0.37, 0.78, 0.97),
    vec3(0.98, 0.90, 0.62),
    vec3(0.81, 0.66, 0.97)
  );

  // 6 Individual Concert Spotlights Awakening Across the Mahogany Stage
  for (int i = 0; i < 6; i++) {
    float fi = float(i);
    float on = smoothstep(fi, fi + 0.5, awakeCount);
    if (on > 0.01) {
      float sx = 0.142 + fi * 0.143;
      float beat = 0.82 + 0.18 * abs(sin(u_time * 5.96 + fi * 0.5));
      float cone = volumetricCone(uv, vec2(sx, 0.96), vec2(sx, 0.22), 0.016, 0.095);
      col += secCols[i] * cone * 0.34 * on * beat * (0.78 + 0.35 * hallDust);
    }
  }

  // Beat-synced Golden Harmonic Waveform Ribbons floating across upper hall
  float amp = 0.015 + u_stateA.x * 0.045;
  float waveY1 = 0.68 + sin(uv.x * 13.0 - u_time * 4.8) * amp;
  float waveY2 = 0.66 + cos(uv.x * 17.0 + u_time * 3.9) * amp * 0.75;
  float rib1 = exp(-abs(uv.y - waveY1) * 78.0);
  float rib2 = exp(-abs(uv.y - waveY2) * 86.0);
  col += vec3(0.98, 0.88, 0.58) * rib1 * (0.35 + u_stateA.x * 0.55);
  col += vec3(0.45, 0.86, 0.98) * rib2 * (0.25 + u_stateA.x * 0.42);

  // Polished mahogany stage reflections (uv.y < 0.26)
  if (uv.y < 0.26) {
    float fy = (0.26 - uv.y) / 0.26;
    col = mix(col, vec3(0.16, 0.09, 0.08), 0.42);
    for (int i = 0; i < 6; i++) {
      float fi = float(i);
      float on = smoothstep(fi, fi + 0.5, awakeCount);
      float sx = 0.142 + fi * 0.143;
      col += secCols[i] * exp(-abs(uv.x - sx) * 20.0) * (1.0 - fy) * 0.32 * on;
    }
  }

  fragColor = finishSceneColor(col, uv);
}
`;

export function createMode() {
  const SEC_COLORS = ["#f26b83", "#f79438", "#5be0a6", "#5ec8f8", "#fae69e", "#cfa8f8"];
  let lastSyncedCount = -1;

  return {
    id: "midnight_orchestra",
    name: "Midnight Orchestra Rescue",
    engine: "ENGINE_C_WEBGL2_SHADER",
    fallbackEngine: "ENGINE_E_CANVAS_ART",
    pipeline: "CINEMATIC_NOIR_VOLUMETRIC",
    readabilitySurface: "dark-frosted",
    primary: "#fae69e",
    accent: "#cfa8f8",
    shaderColors: { top: "#0a0b1c", mid: "#221936" },
    fragmentShaderBody: MIDNIGHT_ORCHESTRA_GLSL,

    computeShaderStateA(ms) {
      const awake = clampNum(ms?.sections_awake, 1, 6, 4) / 6;
      return [awake, 0, 0, 0];
    },

    onEnter() {
      lastSyncedCount = -1;
    },
    onExit(stage) {
      lastSyncedCount = -1;
      if (!stage?.isPreview) stage?.audio?.stopStemLoop?.();
    },
    onEvent(ev, stage) {
      if (ev.type === "note_spark" || ev.type === "orchestra_section_awake" || ev.type === "orchestra_stem_cued") {
        stage?.audio?.play?.(ev.type === "orchestra_section_awake" ? "triumph_horn" : "glass_harp");
        stage?.vfx?.spawnMusicGlyphs?.(100 + Math.random() * 280, 156, 6);
      } else if (ev.type === "metronome_steadied") {
        stage?.audio?.play?.("wood_clack");
      } else if (ev.type === "sour_note") {
        stage?.audio?.play?.("sour_trombone");
        stage?.vfx?.burstDebris?.(240, 168, 8, { color: "#eef8fc", groundY: 214 });
      } else if (ev.type === "beat3_climax") {
        stage?.audio?.play?.("reveal_swell");
      }
    },
    step({ modeState, audio, isPreview, dt, vfx }) {
      const awake = clampNum(modeState.sections_awake, 1, 6, 4);
      if (!isPreview && audio?.syncOrchestraSections && awake !== lastSyncedCount) {
        lastSyncedCount = awake;
        audio.syncOrchestraSections(awake, 114);
      }
      if (Math.random() < dt * (2 + awake * 1.4)) {
        const idx = Math.floor(Math.random() * awake);
        vfx.spawnMusicGlyphs(68 + idx * 68, 164, 1, { colors: [SEC_COLORS[idx]] });
      }
    },
    renderLayer0({ ctx, W, H, tension, time }) {
      drawNativePipelineDome(ctx, W, H, "CINEMATIC_NOIR_VOLUMETRIC", ["#0a0b1a", "#17142e", "#2b1e3d"], tension, time);
    },
    renderLayer1({ ctx, modeState }) {
      const organLit = clampNum(modeState.sections_awake, 1, 6, 4) >= 6;
      for (let p = 0; p < 13; p += 1) {
        const ph = 42 + (6 - Math.abs(p - 6)) * 9;
        const px = 166 + p * 12;
        drawTexturedBevelPanel(ctx, px, 128 - ph, 9, ph, {
          baseColor: organLit ? "#c99236" : "#262842",
          litColor: organLit ? "#fdf6e2" : "#4a5278",
          radius: 2,
          rivets: false
        });
      }
    },
    renderLayer2({ ctx, W }) {
      drawTexturedBevelPanel(ctx, 18, 92, 96, 26, { baseColor: "#4a1730", radius: 4 });
      drawTexturedBevelPanel(ctx, W - 114, 92, 96, 26, { baseColor: "#4a1730", radius: 4 });
    },
    renderLayer3({ ctx, glowCtx, modeState, H }) {
      const awake = clampNum(modeState.sections_awake, 1, 6, 4);
      for (let i = 0; i < awake; i += 1) {
        const sx = 68 + i * 68;
        drawSmoothVolumetricCone(ctx, glowCtx, sx, 12, sx, H - 48, 10, 52, SEC_COLORS[i], 0.2);
      }
    },
    renderLayer4({ ctx, glowCtx, modeState, time }) {
      const awake = clampNum(modeState.sections_awake, 1, 6, 4);
      ctx.strokeStyle = "#fae69e";
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      for (let x = 36; x <= 444; x += 12) {
        const y = 74 + Math.sin(x * 0.03 + time * 5) * (3 + awake * 2);
        if (x === 36) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
      if (glowCtx) {
        glowCtx.strokeStyle = "rgba(250, 230, 158, 0.45)";
        glowCtx.lineWidth = 4;
        glowCtx.stroke();
      }
    },
    renderLayer5({ ctx, W, H }) {
      drawTexturedBevelPanel(ctx, 14, 186, W - 28, H - 186, {
        baseColor: "#4f2b22",
        textureId: "oak_wood",
        textureAlpha: 0.35,
        radius: 6
      });
    },
    renderLayer6({ modeState, drawScanlineReflection }) {
      const awake = clampNum(modeState.sections_awake, 1, 6, 4);
      drawScanlineReflection(192, 26, 0.26, 0.9, (rCtx) => {
        for (let i = 0; i < awake; i += 1) {
          rCtx.fillStyle = SEC_COLORS[i];
          rCtx.beginPath();
          rCtx.arc(68 + i * 68, 174, 12, 0, Math.PI * 2);
          rCtx.fill();
        }
      });
    },
    renderLayer7({ ctx, glowCtx, modeState, time }) {
      const awake = clampNum(modeState.sections_awake, 1, 6, 4);
      for (let i = 0; i < 6; i += 1) {
        const sx = 68 + i * 68;
        const lit = i < awake;
        const beat = lit ? Math.abs(Math.sin(time * 5.9 + i * 0.4)) * 3.5 : 0;

        drawTexturedBevelPanel(ctx, sx - 18, 174, 36, 12, {
          baseColor: lit ? "#78482c" : "#1c2036",
          litColor: lit ? SEC_COLORS[i] : "#323859",
          radius: 3
        });
        ctx.fillStyle = lit ? SEC_COLORS[i] : "#252a45";
        ctx.beginPath();
        ctx.arc(sx, 162 - beat, 8.5, 0, Math.PI * 2);
        ctx.fill();
      }

      drawDiegeticBar(ctx, glowCtx, {
        x: 84,
        y: 242,
        w: 312,
        h: 13,
        ratio: awake / 6,
        colorA: "#d9385a",
        colorB: "#fae69e",
        label: `SYMPHONY STEMS ${awake}/6`,
        valueText: "114 BPM SYNC",
        segments: 6
      });
    },
    renderLayer8({ ctx, W, H, time }) {
      drawForegroundFrame(ctx, W, H, time, "pillars");
    },
    renderLayer9({ setAmbient, addLight, modeState }) {
      const awake = clampNum(modeState.sections_awake, 1, 6, 4);
      setAmbient("#090a1a", 0.36 - awake * 0.03);
      for (let i = 0; i < awake; i += 1) {
        addLight(68 + i * 68, 166, 58, SEC_COLORS[i], 0.78, 0.05);
      }
    }
  };
}
