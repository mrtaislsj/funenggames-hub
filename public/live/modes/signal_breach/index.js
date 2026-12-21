// Mode 39: Signal Breach — Custom GLSL ES 3.00 Submarine Cipher Firewall vs. Glitch Virus
// Primary Engine: ENGINE_C_WEBGL2_SHADER (Radar Sweep, Forcefield Dome & Glitch Distortion Tendrils)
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

  // Pre-computed hex data-stream columns (bit glyphs as 3x5 pixel masks) and console LEDs.
  const HEX_MASKS = [0x7b6f, 0x2c97, 0x73e7, 0x73cf, 0x5bc9, 0x79cf, 0x79ef, 0x7249, 0x7bef, 0x7bcf, 0x7bed, 0x6bae, 0x7927, 0x6b6e, 0x79e7, 0x79e4];
  const streams = [];
  for (let i = 0; i < 8; i += 1) {
    const side = i < 4 ? 0 : 1;
    const k = i % 4;
    streams.push({ x: side ? 336 + k * 22 : 62 + k * 22, speed: 18 + ((i * 7) % 5) * 6, seed: i * 31 + 7, red: (i * 3) % 5 === 0 });
  }
  const consoles = [
    { x: 28, y: 166, w: 86, h: 36 },
    { x: 366, y: 166, w: 86, h: 36 }
  ];

  function drawHexGlyph(ctx, x, y, mask, px) {
    for (let b = 0; b < 15; b += 1) {
      if ((mask >> (14 - b)) & 1) ctx.fillRect(x + (b % 3) * px, y + Math.floor(b / 3) * px, px, px);
    }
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
        stage?.audio?.play?.("firewall_seal");
        stage?.vfx?.spawnShockwave?.(240, 128, { color: "#9ef2ff", endSize: 88 });
      } else if (ev.type === "cipher_step") {
        stage?.audio?.play?.("cipher_beep");
      } else if (ev.type === "firewall_static_scrubbed") {
        stage?.audio?.play?.("charge_sweep");
      } else if (ev.type === "virus_glitch") {
        stage?.audio?.play?.("static_glitch");
        stage?.vfx?.triggerChromatic?.(0.85);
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
    renderLayer4({ ctx, glowCtx, time, isPreview }) {
      // Cascading hex data streams between the bulkhead pillars
      ctx.save();
      const rows = 9;
      const cnt = isPreview ? 4 : streams.length;
      for (let s = 0; s < cnt; s += 1) {
        const st = isPreview ? streams[s * 2] : streams[s];
        const scroll = time * st.speed;
        const baseRow = Math.floor(scroll / 16);
        const frac = scroll % 16;
        for (let r = 0; r < rows; r += 1) {
          const gy = 30 + r * 16 + frac;
          const idx = (baseRow - r) * 7 + st.seed;
          const mask = HEX_MASKS[((idx % 16) + 16) % 16];
          const head = r === 0;
          const a = head ? 0.85 : 0.5 * (1 - r / rows);
          ctx.fillStyle = st.red
            ? `rgba(255, 107, 139, ${a.toFixed(2)})`
            : `rgba(94, 200, 248, ${a.toFixed(2)})`;
          drawHexGlyph(ctx, st.x, gy, mask, 1.6);
          drawHexGlyph(ctx, st.x + 6, gy, HEX_MASKS[((idx * 3) % 16 + 16) % 16], 1.6);
        }
        if (glowCtx && !isPreview) {
          glowCtx.fillStyle = st.red ? "rgba(255, 107, 139, 0.22)" : "rgba(94, 200, 248, 0.2)";
          glowCtx.fillRect(st.x - 2, 28 + frac, 15, 12);
        }
      }
      // Blinking sonar/cipher consoles
      for (let c = 0; c < consoles.length; c += 1) {
        const k = consoles[c];
        drawTexturedBevelPanel(ctx, k.x, k.y, k.w, k.h, { baseColor: "#142238", litColor: "#5ec8f8", textureId: "brushed_metal", textureAlpha: 0.3, radius: 3, rivets: true });
        ctx.fillStyle = "#071222";
        ctx.fillRect(k.x + 6, k.y + 5, 42, 18);
        ctx.strokeStyle = c ? "#ff6b8b" : "#5be0a6";
        ctx.lineWidth = 1;
        ctx.beginPath();
        for (let x = 0; x <= 40; x += 4) {
          const y = k.y + 14 + Math.sin(x * 0.4 + time * (c ? 7 : 4)) * (c ? 5 : 3);
          if (x === 0) ctx.moveTo(k.x + 7 + x, y);
          else ctx.lineTo(k.x + 7 + x, y);
        }
        ctx.stroke();
        for (let l = 0; l < 8; l += 1) {
          const on = ((l * 5 + Math.floor(time * 6) + c * 3) % 7) < 3;
          ctx.fillStyle = on ? (l % 3 === 0 ? "#ff6b8b" : "#9ef2ff") : "#1d2e48";
          ctx.fillRect(k.x + 54 + (l % 4) * 7, k.y + 7 + Math.floor(l / 4) * 8, 4, 4);
        }
        ctx.fillStyle = "#0c1628";
        ctx.fillRect(k.x + 6, k.y + 27, k.w - 12, 4);
        if (glowCtx) {
          glowCtx.fillStyle = c ? "rgba(255, 107, 139, 0.16)" : "rgba(91, 224, 166, 0.16)";
          glowCtx.fillRect(k.x + 4, k.y + 3, 46, 22);
        }
      }
      ctx.restore();
    },
    renderLayer5({ ctx, W, H }) {
      drawTexturedBevelPanel(ctx, 18, 206, W - 36, H - 206, { baseColor: "#0e172b", textureId: "noir_marble", radius: 4 });
    },
    renderLayer6({ ctx, glowCtx, W, H, modeState, time, isPreview, drawScanlineReflection }) {
      const floorY = 206;
      const hp = clampNum(modeState.firewall_hp, 0, 100, 82);
      const ringCol = hp > 40 ? "#9ef2ff" : "#ff6b8b";
      // Tempered glass deck mirroring the firewall rings and consoles
      if (drawScanlineReflection && !isPreview) {
        drawScanlineReflection(floorY, Math.min(40, H - floorY), 0.26, 0.9, (rCtx) => {
          rCtx.strokeStyle = ringCol;
          rCtx.lineWidth = 2.6;
          rCtx.beginPath();
          rCtx.arc(240, 124, 56, 0, Math.PI * 2);
          rCtx.stroke();
          rCtx.fillStyle = "#142238";
          rCtx.fillRect(28, 166, 86, 40);
          rCtx.fillRect(366, 166, 86, 40);
          rCtx.fillStyle = "#5be0a6";
          rCtx.fillRect(34, 171, 42, 18);
          rCtx.fillStyle = "#ff6b8b";
          rCtx.fillRect(372, 171, 42, 18);
        });
      }
      ctx.save();
      // Glass seam grid in forced perspective
      ctx.strokeStyle = "rgba(94, 200, 248, 0.16)";
      ctx.lineWidth = 0.8;
      ctx.beginPath();
      for (let i = -6; i <= 6; i += 1) {
        ctx.moveTo(240 + i * 22, floorY);
        ctx.lineTo(240 + i * 58, H);
      }
      for (let r = 1; r < 5; r += 1) {
        const y = floorY + (r * r) * 2.4;
        if (y >= H) break;
        ctx.moveTo(18, y);
        ctx.lineTo(W - 18, y);
      }
      ctx.stroke();
      // Sweeping specular glint
      const gx = ((time * 60) % (W + 160)) - 80;
      const gg = ctx.createLinearGradient(gx - 30, 0, gx + 30, 0);
      gg.addColorStop(0, "rgba(158, 242, 255, 0)");
      gg.addColorStop(0.5, "rgba(158, 242, 255, 0.12)");
      gg.addColorStop(1, "rgba(158, 242, 255, 0)");
      ctx.fillStyle = gg;
      ctx.fillRect(gx - 30, floorY + 1, 60, H - floorY - 1);
      // Contact shadows under consoles
      ctx.fillStyle = "rgba(5, 9, 20, 0.5)";
      ctx.beginPath();
      ctx.ellipse(71, floorY + 2, 46, 3.5, 0, 0, Math.PI * 2);
      ctx.ellipse(409, floorY + 2, 46, 3.5, 0, 0, Math.PI * 2);
      ctx.fill();
      if (glowCtx) {
        glowCtx.fillStyle = hp > 40 ? "rgba(32, 164, 201, 0.18)" : "rgba(255, 107, 139, 0.18)";
        glowCtx.beginPath();
        glowCtx.ellipse(240, floorY + 8, 74, 8, 0, 0, Math.PI * 2);
        glowCtx.fill();
      }
      ctx.restore();
    },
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
