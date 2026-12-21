// Mode 34: Chameleon Camouflage Stealth — Custom GLSL ES 3.00 Moonlit Gallery & Owl Searchlight
// Primary Engine: ENGINE_C_WEBGL2_SHADER (Procedural Gallery Wallpaper Shader & Volumetric Owl Sweep)
// Fallback / Preview: ENGINE_E_CANVAS_ART (CINEMATIC_NOIR_VOLUMETRIC)
// Readability Surface: dark-frosted
// Strictly ZERO SVGs, ZERO Unicode emojis, and ZERO pure #000000/#FFFFFF shading.

import {
  drawDiegeticBar,
  drawForegroundFrame,
  drawNativePipelineDome,
  drawSmoothVolumetricCone,
  drawTexturedBevelPanel,
  lerpHex
} from "../../live-stage.js?v=7";

function clampNum(val, lo, hi, fallback) {
  const n = Number(val);
  return Number.isFinite(n) ? Math.max(lo, Math.min(hi, n)) : fallback;
}

const CHAMELEON_GLSL = `
vec3 galleryPattern(vec2 uv, float patIdx) {
  int id = int(mod(patIdx, 4.0));
  if (id == 0) {
    float s = step(0.5, fract(uv.x * 16.0));
    return mix(vec3(0.09, 0.18, 0.30), vec3(0.17, 0.33, 0.52), s);
  } else if (id == 1) {
    vec2 g = floor(uv * vec2(20.0, 12.0));
    float c = mod(g.x + g.y, 2.0);
    return mix(vec3(0.14, 0.11, 0.26), vec3(0.29, 0.21, 0.49), c);
  } else if (id == 2) {
    vec2 f = fract(uv * vec2(16.0, 10.0)) - 0.5;
    float dotMask = smoothstep(0.24, 0.18, length(f));
    return mix(vec3(0.09, 0.20, 0.22), vec3(0.18, 0.42, 0.40), dotMask);
  }
  vec2 d = abs(fract(uv * vec2(15.0, 9.0)) - 0.5);
  float dia = smoothstep(0.42, 0.36, d.x + d.y);
  return mix(vec3(0.17, 0.11, 0.22), vec3(0.39, 0.20, 0.44), dia);
}

void main() {
  vec2 uv = v_uv;
  float patId = u_stateA.x;
  float camoMatch = u_stateA.y;
  float owlAlert = u_stateA.z;

  // Moonlit gallery wall pattern framed by dark wainscoting
  vec3 wall = galleryPattern(uv, patId);
  if (uv.y < 0.26 || uv.y > 0.90 || uv.x < 0.06 || uv.x > 0.94) {
    wall = mix(vec3(0.06, 0.09, 0.17), vec3(0.10, 0.14, 0.24), uv.y);
  }

  // Arched moonlight shafts + Sweeping Mechanical Owl Crimson Searchlight Cone
  float moon = volumetricCone(uv, vec2(0.22, 0.98), vec2(0.32, 0.18), 0.04, 0.18)
             + volumetricCone(uv, vec2(0.78, 0.98), vec2(0.68, 0.18), 0.04, 0.18);
  vec2 owlTarget = vec2(0.50 + sin(u_time * 1.4) * 0.30, 0.12);
  float owlCone = volumetricCone(uv, vec2(0.50, 0.93), owlTarget, 0.025, 0.19);

  vec3 col = wall * (0.62 + 0.38 * moon);
  col += vec3(0.45, 0.76, 0.96) * moon * 0.16;
  col += mix(vec3(0.98, 0.45, 0.62), vec3(0.98, 0.22, 0.38), owlAlert) * owlCone * (0.34 + owlAlert * 0.28);

  // Subtle camo shimmer halo around chameleon perch (0.50, 0.44)
  float dCham = length((uv - vec2(0.50, 0.44)) * vec2(1.4, 2.2));
  col += mix(vec3(0.98, 0.30, 0.58), vec3(0.45, 0.92, 0.80), camoMatch) * exp(-dCham * 9.0) * 0.22;

  fragColor = finishSceneColor(col, uv);
}
`;

export function createMode() {
  const WALL_COLORS = [
    ["#182d4d", "#2c5484"],
    ["#231b42", "#4b367d"],
    ["#163336", "#2a6663"],
    ["#2b1b36", "#63326e"]
  ];

  function fillGalleryPattern(ctx, x, y, w, h, patId) {
    const [c0, c1] = WALL_COLORS[patId % 4];
    ctx.save();
    ctx.beginPath();
    ctx.rect(x, y, w, h);
    ctx.clip();
    ctx.fillStyle = c0;
    ctx.fillRect(x, y, w, h);
    ctx.fillStyle = c1;
    if (patId % 4 === 0) {
      for (let sx = x; sx < x + w; sx += 20) ctx.fillRect(sx, y, 10, h);
    } else if (patId % 4 === 1) {
      for (let gy = y; gy < y + h; gy += 18) {
        for (let gx = x; gx < x + w; gx += 18) {
          if ((Math.floor(gx / 18) + Math.floor(gy / 18)) % 2 === 0) ctx.fillRect(gx, gy, 18, 18);
        }
      }
    } else {
      for (let gx = x + 10; gx < x + w; gx += 24) {
        for (let gy = y + 10; gy < y + h; gy += 24) {
          ctx.beginPath();
          ctx.arc(gx, gy, 5.5, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }
    ctx.restore();
  }

  // Pre-computed wet leaves scattered on the gallery floor + hanging branch geometry.
  const wetLeaves = [];
  for (let i = 0; i < 14; i += 1) {
    wetLeaves.push({
      x: 40 + ((i * 71) % 400),
      y: 200 + ((i * 17) % 26),
      r: 4 + ((i * 7) % 4),
      rot: (i * 0.9) % Math.PI,
      ph: i * 1.7,
      tone: i % 3
    });
  }

  return {
    id: "chameleon_stealth",
    name: "Chameleon Camouflage Stealth",
    engine: "ENGINE_C_WEBGL2_SHADER",
    fallbackEngine: "ENGINE_E_CANVAS_ART",
    pipeline: "CINEMATIC_NOIR_VOLUMETRIC",
    readabilitySurface: "dark-frosted",
    primary: "#5be0a6",
    accent: "#ff5c7c",
    shaderColors: { top: "#090d1c", mid: "#15223d" },
    fragmentShaderBody: CHAMELEON_GLSL,

    computeShaderStateA(ms) {
      const patId = Number(ms?.pattern_id) || 0;
      const match = clampNum(ms?.camo_match, 0, 100, 82) / 100;
      const alert = clampNum(ms?.owl_alert, 0, 100, 18) / 100;
      return [patId, match, alert, 0];
    },

    onEvent(ev, stage) {
      if (ev.type === "camo_blend" || ev.type === "owl_sweep_evaded" || ev.type === "stealth_breath_calmed") {
        stage?.audio?.play?.("stealth_pluck");
      } else if (ev.type === "chameleon_pattern_locked") {
        stage?.audio?.play?.(ev.exact ? "swatch_shimmer" : "owl_hoot");
      } else if (ev.type === "pollen_sneeze" || ev.type === "owl_alert_spike") {
        stage?.audio?.play?.("steal_alarm");
        stage?.vfx?.burstSmoke?.(240, 146, 12, { color: "#ff8ec4" });
      }
    },
    step({ dt, vfx, W, H }) {
      if (Math.random() < dt * 7) vfx.spawnWeather(W, H, "motes", 1, { color: "#fae69e" });
    },
    renderLayer0({ ctx, W, H, tension, time }) {
      drawNativePipelineDome(ctx, W, H, "CINEMATIC_NOIR_VOLUMETRIC", ["#090d1c", "#111b33", "#1b2b4a"], tension, time);
    },
    renderLayer1({ ctx, W, modeState }) {
      const patId = Number(modeState.pattern_id) || 0;
      fillGalleryPattern(ctx, 28, 30, W - 56, 168, patId);
    },
    renderLayer2({ ctx }) {
      for (const fx of [72, 336]) {
        drawTexturedBevelPanel(ctx, fx, 58, 72, 54, { baseColor: "#8c6527", litColor: "#fae69e", radius: 4 });
      }
    },
    renderLayer3({ ctx, glowCtx, time, H }) {
      const dstX = 240 + Math.sin(time * 1.4) * 145;
      drawSmoothVolumetricCone(ctx, glowCtx, 240, 18, dstX, H, 14, 92, "#ff859d", 0.19);
    },
    renderLayer4({ ctx, glowCtx }) {
      drawTexturedBevelPanel(ctx, 224, 10, 32, 22, { baseColor: "#3b4c73", litColor: "#fae69e", radius: 6 });
      ctx.fillStyle = "#ff5c7c";
      ctx.beginPath();
      ctx.arc(234, 20, 3.2, 0, Math.PI * 2);
      ctx.arc(246, 20, 3.2, 0, Math.PI * 2);
      ctx.fill();
      if (glowCtx) {
        glowCtx.fillStyle = "#ff5c7c";
        glowCtx.beginPath();
        glowCtx.arc(240, 20, 10, 0, Math.PI * 2);
        glowCtx.fill();
      }
    },
    renderLayer5({ ctx, W, H }) {
      drawTexturedBevelPanel(ctx, 18, 194, W - 36, H - 194, { baseColor: "#141c30", textureId: "noir_marble", radius: 3 });
    },
    renderLayer6({ ctx, glowCtx, W, H, time, isPreview, drawScanlineReflection }) {
      const floorY = 194;
      const dstX = 240 + Math.sin(time * 1.4) * 145;
      // Waxed marble mirror of the chameleon and gilt frames
      if (drawScanlineReflection && !isPreview) {
        drawScanlineReflection(floorY, Math.min(34, H - floorY), 0.2, 1.1, (rCtx) => {
          rCtx.fillStyle = "#2f6b58";
          rCtx.beginPath();
          rCtx.ellipse(240, floorY - 18, 34, 12, 0, 0, Math.PI * 2);
          rCtx.fill();
          rCtx.fillStyle = "#5a4a2a";
          rCtx.fillRect(200, floorY - 8, 80, 6);
        });
      }
      ctx.save();
      // Owl-searchlight pool sliding across the floor
      const pool = ctx.createRadialGradient(dstX, floorY + 18, 2, dstX, floorY + 18, 70);
      pool.addColorStop(0, "rgba(255, 133, 157, 0.2)");
      pool.addColorStop(1, "rgba(255, 133, 157, 0)");
      ctx.fillStyle = pool;
      ctx.beginPath();
      ctx.ellipse(dstX, floorY + 18, 70, 14, 0, 0, Math.PI * 2);
      ctx.fill();

      // Branch perch contact shadow + chameleon shadow (skewed away from owl light)
      const skew = (240 - dstX) * 0.08;
      ctx.fillStyle = "rgba(7, 10, 22, 0.42)";
      ctx.beginPath();
      ctx.ellipse(240 + skew, floorY + 4, 54, 5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "rgba(7, 10, 22, 0.3)";
      ctx.beginPath();
      ctx.moveTo(150, floorY + 9);
      ctx.quadraticCurveTo(240 + skew, floorY + 4, 330 + skew * 1.4, floorY + 11);
      ctx.lineTo(330 + skew * 1.4, floorY + 14);
      ctx.quadraticCurveTo(240 + skew, floorY + 8, 150, floorY + 12);
      ctx.closePath();
      ctx.fill();

      // Rain-wet leaves with shimmering specular glints
      const n = isPreview ? 6 : wetLeaves.length;
      for (let i = 0; i < n; i += 1) {
        const L = wetLeaves[i];
        if (L.y > H - 2) continue;
        ctx.save();
        ctx.translate(L.x, L.y);
        ctx.rotate(L.rot + Math.sin(time * 0.7 + L.ph) * 0.05);
        ctx.fillStyle = L.tone === 0 ? "#1f4d3c" : L.tone === 1 ? "#2c6154" : "#3d5a2a";
        ctx.beginPath();
        ctx.ellipse(0, 0, L.r * 1.7, L.r * 0.7, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = "rgba(157, 224, 190, 0.45)";
        ctx.lineWidth = 0.6;
        ctx.beginPath();
        ctx.moveTo(-L.r * 1.5, 0);
        ctx.lineTo(L.r * 1.5, 0);
        ctx.stroke();
        const sh = 0.5 + 0.5 * Math.sin(time * 2.6 + L.ph + (L.x - dstX) * 0.02);
        ctx.fillStyle = `rgba(238, 248, 252, ${(0.15 + sh * 0.45).toFixed(3)})`;
        ctx.beginPath();
        ctx.ellipse(-L.r * 0.4, -L.r * 0.2, L.r * 0.5, 0.8, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
        if (glowCtx && sh > 0.8 && Math.abs(L.x - dstX) < 80) {
          glowCtx.fillStyle = "rgba(255, 190, 200, 0.35)";
          glowCtx.beginPath();
          glowCtx.arc(L.x, L.y, 3, 0, Math.PI * 2);
          glowCtx.fill();
        }
      }
      // Puddle glint streak
      ctx.strokeStyle = "rgba(250, 230, 158, 0.18)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(60 + (time * 12) % 60, floorY + 22);
      ctx.lineTo(120 + (time * 12) % 60, floorY + 22);
      ctx.moveTo(W - 140, floorY + 28);
      ctx.lineTo(W - 92, floorY + 28);
      ctx.stroke();
      ctx.restore();
    },
    renderLayer7({ ctx, glowCtx, modeState, time }) {
      const patId = Number(modeState.pattern_id) || 0;
      const match = clampNum(modeState.camo_match, 0, 100, 82);
      const blend = match / 100;

      ctx.save();
      ctx.beginPath();
      ctx.ellipse(240, 152, 34, 18, 0, 0, Math.PI * 2);
      ctx.arc(272, 148, 13, 0, Math.PI * 2);
      ctx.arc(198, 158, 11, 0, Math.PI * 2);
      ctx.clip();

      fillGalleryPattern(ctx, 180, 126, 115, 48, patId);
      ctx.globalAlpha = 1 - blend * 0.85;
      ctx.fillStyle = "#ff4d94";
      ctx.fillRect(180, 126, 115, 48);
      ctx.restore();

      ctx.strokeStyle = lerpHex("#ff8ec4", "#9ef2ff", blend);
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.ellipse(240, 152, 34, 18, 0, 0, Math.PI * 2);
      ctx.stroke();

      ctx.fillStyle = "#eef8fc";
      ctx.beginPath();
      ctx.arc(275, 145, 4.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#0a0e1a";
      ctx.beginPath();
      ctx.arc(275 + Math.cos(time * 3) * 1.6, 145 + Math.sin(time * 3) * 1.6, 1.8, 0, Math.PI * 2);
      ctx.fill();

      drawDiegeticBar(ctx, glowCtx, {
        x: 84,
        y: 242,
        w: 312,
        h: 13,
        ratio: blend,
        colorA: "#20a4c9",
        colorB: "#9de0be",
        label: `CAMO BLEND ${match}%`,
        valueText: `OWL ALERT ${modeState.owl_alert || 0}%`
      });
    },
    renderLayer8({ ctx, W, H, time }) {
      drawForegroundFrame(ctx, W, H, time, "pillars");
    },
    renderLayer9({ setAmbient, addLight, time }) {
      setAmbient("#090d1c", 0.34);
      addLight(240 + Math.sin(time * 1.4) * 145, 160, 88, "#ff859d", 0.78, 0.04);
    }
  };
}
