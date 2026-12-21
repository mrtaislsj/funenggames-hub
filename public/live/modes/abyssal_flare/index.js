// Mode 31: Abyssal Flare Dive — Custom WebGL 2 GLSL ES 3.00 Deep-Ocean Trench Caustics & Sonar
// Primary Engine: ENGINE_C_WEBGL2_SHADER (Underwater Caustic Veils, Sonar Rings & Bell Floodlights)
// Fallback / Preview: ENGINE_E_CANVAS_ART (CINEMATIC_NOIR_VOLUMETRIC)
// Readability Surface: dark-frosted
// Strictly ZERO SVGs, ZERO Unicode emojis, and ZERO pure #000000/#FFFFFF shading.

import { triggerMaterialFoley } from "../../audio/foley-synth.js?v=3";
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

  // Pre-computed jagged basalt trench ledge (top silhouette) + coral tuft anchors.
  const LEDGE_Y = 214;
  const ledgePts = [];
  for (let i = 0; i <= 24; i += 1) {
    const x = i * 20;
    const y = LEDGE_Y + Math.sin(i * 1.7) * 3.2 + Math.cos(i * 0.63) * 2.4 + ((i * 37) % 5) * 0.6;
    ledgePts.push(x, y);
  }
  const corals = [];
  for (let i = 0; i < 9; i += 1) {
    corals.push({ x: 34 + i * 52 + ((i * 29) % 17), h: 7 + ((i * 13) % 6), hue: i % 3, ph: i * 1.31 });
  }
  const ribRivets = [];
  for (let i = 0; i < 9; i += 1) ribRivets.push(18 + i * 24);

  function traceLedge(ctx, H) {
    ctx.beginPath();
    ctx.moveTo(0, H);
    for (let i = 0; i < ledgePts.length; i += 2) ctx.lineTo(ledgePts[i], ledgePts[i + 1]);
    ctx.lineTo(480, H);
    ctx.closePath();
  }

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
      if (ev.type === "sonar_pulse" || ev.type === "abyssal_flare_launch" || ev.type === "sonar_room_ping") {
        flareTimer = 1.0;
        triggerMaterialFoley("sonar_ping");
        stage?.audio?.play?.("sonar_ping");
        stage?.vfx?.spawnShockwave?.(240, 128, { color: "#9ef2ff", endSize: 110, maxLife: 0.55 });
      } else if (ev.type === "diving_hull_welded" || ev.type === "hull_rivets_sealed") {
        stage?.audio?.play?.("weld_spark");
      } else if (ev.type === "abyssal_dive_surge") {
        stage?.audio?.play?.("bubble_burst");
      } else if (ev.type === "floodlight_dim") {
        stage?.audio?.play?.("hull_groan");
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
    renderLayer5({ ctx, glowCtx, W, H, time, isPreview }) {
      // Riveted bathysphere hull ribs framing the porthole view
      ctx.save();
      for (const side of [-1, 1]) {
        const bx = side < 0 ? 30 : W - 30;
        const g = ctx.createLinearGradient(bx - 10, 0, bx + 10, 0);
        g.addColorStop(0, "#0b1424");
        g.addColorStop(0.5, side < 0 ? "#3a5578" : "#2a4262");
        g.addColorStop(1, "#0b1424");
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.moveTo(bx - 8 * side, 0);
        ctx.quadraticCurveTo(bx + 22 * side, H * 0.45, bx - 4 * side, LEDGE_Y + 4);
        ctx.lineTo(bx - 16 * side, LEDGE_Y + 4);
        ctx.quadraticCurveTo(bx + 8 * side, H * 0.45, bx - 20 * side, 0);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = "rgba(158, 242, 255, 0.28)";
        ctx.lineWidth = 1;
        ctx.stroke();
        for (let r = 0; r < ribRivets.length; r += 1) {
          const ry = ribRivets[r];
          const t = ry / (LEDGE_Y + 4);
          const rx = bx + side * (-14 + 30 * t * (1 - t) * 2) * 0.5 + side * 2;
          ctx.fillStyle = "#5c7599";
          ctx.beginPath();
          ctx.arc(rx, ry, 1.7, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = "rgba(238, 248, 252, 0.55)";
          ctx.fillRect(rx - 0.8, ry - 1.2, 0.9, 0.9);
        }
      }
      // Top hull arch band
      const ag = ctx.createLinearGradient(0, 0, 0, 16);
      ag.addColorStop(0, "#0b1424");
      ag.addColorStop(1, "#263b5e");
      ctx.fillStyle = ag;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(W, 0);
      ctx.lineTo(W, 12);
      ctx.quadraticCurveTo(W * 0.5, 22, 0, 12);
      ctx.closePath();
      ctx.fill();

      // Basalt trench ledge with hue-shifted strata
      const lg = ctx.createLinearGradient(0, LEDGE_Y - 6, 0, H);
      lg.addColorStop(0, "#1d3350");
      lg.addColorStop(0.18, "#122238");
      lg.addColorStop(1, "#070d1a");
      ctx.fillStyle = lg;
      traceLedge(ctx, H);
      ctx.fill();
      ctx.strokeStyle = "rgba(94, 200, 248, 0.45)";
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      for (let i = 0; i < ledgePts.length; i += 2) {
        if (i === 0) ctx.moveTo(ledgePts[i], ledgePts[i + 1]);
        else ctx.lineTo(ledgePts[i], ledgePts[i + 1]);
      }
      ctx.stroke();
      ctx.strokeStyle = "rgba(9, 13, 28, 0.6)";
      ctx.lineWidth = 1;
      for (let s = 0; s < 3; s += 1) {
        const sy = LEDGE_Y + 10 + s * 9;
        ctx.beginPath();
        ctx.moveTo(0, sy);
        ctx.bezierCurveTo(140, sy + 4, 300, sy - 5, W, sy + 2);
        ctx.stroke();
      }

      // Bioluminescent coral tufts swaying on the ledge
      for (let i = 0; i < corals.length; i += 1) {
        const c = corals[i];
        const baseY = LEDGE_Y + 1;
        const sway = Math.sin(time * 1.6 + c.ph) * 2.4;
        const col = c.hue === 0 ? "#5ec8f8" : c.hue === 1 ? "#c56bff" : "#5be0a6";
        ctx.strokeStyle = col;
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        for (let f = -1; f <= 1; f += 1) {
          ctx.moveTo(c.x + f * 2, baseY);
          ctx.quadraticCurveTo(c.x + f * 3, baseY - c.h * 0.6, c.x + f * 4 + sway, baseY - c.h);
        }
        ctx.stroke();
        if (glowCtx && !isPreview) {
          glowCtx.fillStyle = c.hue === 0 ? "rgba(94, 200, 248, 0.22)" : c.hue === 1 ? "rgba(197, 107, 255, 0.2)" : "rgba(91, 224, 166, 0.2)";
          glowCtx.beginPath();
          glowCtx.arc(c.x + sway, baseY - c.h, 6 + Math.sin(time * 3 + c.ph) * 1.5, 0, Math.PI * 2);
          glowCtx.fill();
        }
      }
      ctx.restore();
    },
    renderLayer6({ ctx, glowCtx, W, H, time, isPreview, drawScanlineReflection }) {
      const by = 118 + Math.sin(time * 2) * 4;
      // Polished wet basalt mirror of the bell + floodlight
      if (drawScanlineReflection && !isPreview) {
        drawScanlineReflection(LEDGE_Y + 2, Math.min(28, H - LEDGE_Y - 2), 0.22, 1.8, (rCtx) => {
          rCtx.fillStyle = "#263b5e";
          rCtx.beginPath();
          rCtx.arc(240, by + 70, 26, 0, Math.PI * 2);
          rCtx.fill();
          rCtx.fillStyle = "#fae69e";
          rCtx.beginPath();
          rCtx.arc(240, by + 70, 9, 0, Math.PI * 2);
          rCtx.fill();
        });
      }
      ctx.save();
      // Soft contact shadow of the bell on the ledge
      const shadowW = 46 - (by - 114) * 0.8;
      const sg = ctx.createRadialGradient(240, LEDGE_Y + 3, 2, 240, LEDGE_Y + 3, shadowW);
      sg.addColorStop(0, "rgba(5, 9, 20, 0.55)");
      sg.addColorStop(1, "rgba(5, 9, 20, 0)");
      ctx.fillStyle = sg;
      ctx.beginPath();
      ctx.ellipse(240, LEDGE_Y + 3, shadowW, 6, 0, 0, Math.PI * 2);
      ctx.fill();

      // Rippling caustic net across the ledge floor
      const lines = isPreview ? 3 : 6;
      ctx.lineWidth = 1;
      for (let k = 0; k < lines; k += 1) {
        const y0 = LEDGE_Y + 6 + k * 5;
        if (y0 > H - 2) break;
        ctx.strokeStyle = k % 2 ? "rgba(158, 242, 255, 0.16)" : "rgba(250, 230, 158, 0.12)";
        ctx.beginPath();
        for (let x = 36; x <= W - 36; x += 12) {
          const y = y0 + Math.sin(x * 0.07 + time * 1.9 + k * 1.3) * 1.6 + Math.sin(x * 0.023 - time * 0.8) * 1.2;
          if (x === 36) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();
      }
      if (glowCtx) {
        const sway = Math.sin(time * 1.2) * 32;
        for (const [px, col] of [[180 + sway, "rgba(158, 242, 255, 0.2)"], [300 + sway, "rgba(250, 230, 158, 0.16)"]]) {
          glowCtx.fillStyle = col;
          glowCtx.beginPath();
          glowCtx.ellipse(px, LEDGE_Y + 8, 42, 6, 0, 0, Math.PI * 2);
          glowCtx.fill();
        }
      }
      ctx.restore();
    },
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
