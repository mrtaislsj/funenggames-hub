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
} from "../../live-stage.js?v=7";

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
  // Trench-coat agents crossing the far concourse (bounded, pre-seeded).
  const agents = [];
  for (let i = 0; i < 5; i += 1) {
    agents.push({ off: i * 113, speed: (i % 2 ? -1 : 1) * (14 + (i * 5) % 9), y: 150 + (i % 3) * 9, s: 0.75 + (i % 3) * 0.14, ph: i * 1.9 });
  }

  function drawAgent(ctx, x, y, s, dir, walk) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(s * dir, s);
    const leg = Math.sin(walk) * 4;
    ctx.strokeStyle = "#080b17";
    ctx.lineWidth = 2.4;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(0, -10);
    ctx.lineTo(leg, 0);
    ctx.moveTo(0, -10);
    ctx.lineTo(-leg, 0);
    ctx.stroke();
    // Coat with flaring hem
    ctx.fillStyle = "#0d1226";
    ctx.beginPath();
    ctx.moveTo(-4, -30);
    ctx.lineTo(4, -30);
    ctx.lineTo(6 + Math.abs(leg) * 0.4, -9);
    ctx.lineTo(-7 - Math.abs(leg) * 0.6, -8);
    ctx.closePath();
    ctx.fill();
    // Rim light from the red searchlight
    ctx.strokeStyle = "rgba(255, 107, 139, 0.45)";
    ctx.lineWidth = 0.8;
    ctx.beginPath();
    ctx.moveTo(4, -30);
    ctx.lineTo(6 + Math.abs(leg) * 0.4, -9);
    ctx.stroke();
    // Head + fedora
    ctx.fillStyle = "#0d1226";
    ctx.beginPath();
    ctx.arc(0, -33, 3.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(-6, -36.5, 12, 1.6);
    ctx.fillRect(-3.4, -40, 6.8, 4);
    // Briefcase
    ctx.fillRect(3.5, -16 + Math.sin(walk) * 0.8, 5, 4);
    ctx.restore();
  }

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
        stage?.audio?.play?.("tribunal_gong");
        stage?.audio?.play?.(ev.caught ? "steal_alarm" : "spotlight_on");
      } else if (ev.type === "room_scanned") {
        stage?.audio?.play?.("scanner_ping");
      } else if (ev.type === "security_badge_stamped" || ev.type === "reactor_core_fixed") {
        stage?.audio?.play?.("badge_stamp");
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
    renderLayer4({ ctx, glowCtx, W, time, isPreview }) {
      // Rotating rooftop searchlights sweeping the concourse haze
      for (const [lx, ph, col] of [[44, 0, "#9ef2ff"], [W - 44, 2.2, "#ff6b8b"]]) {
        const ang = Math.PI * 0.5 + Math.sin(time * 0.9 + ph) * 0.7;
        const tx = lx + Math.cos(ang) * 190;
        const ty = 18 + Math.sin(ang) * 190;
        if (!isPreview) drawSmoothVolumetricCone(ctx, glowCtx, lx, 18, tx, ty, 4, 44, col, 0.1);
        drawTexturedBevelPanel(ctx, lx - 8, 10, 16, 12, { baseColor: "#1d2944", litColor: col, radius: 3 });
        ctx.fillStyle = col;
        ctx.beginPath();
        ctx.arc(lx + Math.cos(ang) * 4, 18 + Math.sin(ang) * 3, 2.4, 0, Math.PI * 2);
        ctx.fill();
        if (glowCtx) {
          glowCtx.fillStyle = col === "#9ef2ff" ? "rgba(158, 242, 255, 0.4)" : "rgba(255, 107, 139, 0.4)";
          glowCtx.beginPath();
          glowCtx.arc(lx, 18, 8, 0, Math.PI * 2);
          glowCtx.fill();
        }
      }
      // Trench-coat silhouettes crossing behind the dais
      const span = W + 60;
      const n = isPreview ? 3 : agents.length;
      for (let i = 0; i < n; i += 1) {
        const a = agents[i];
        let x = (a.off + time * a.speed) % span;
        if (x < 0) x += span;
        x -= 30;
        const dir = a.speed > 0 ? 1 : -1;
        const walk = time * Math.abs(a.speed) * 0.45 + a.ph;
        drawAgent(ctx, x, a.y + Math.abs(Math.sin(walk)) * -0.8, a.s, dir, walk);
      }
      // Flickering exit sign glow over the far doors
      const flick = Math.sin(time * 23) > 0.85 ? 0.25 : 0.7;
      ctx.fillStyle = `rgba(91, 224, 166, ${flick})`;
      ctx.fillRect(226, 96, 28, 5);
      if (glowCtx) {
        glowCtx.fillStyle = `rgba(91, 224, 166, ${flick * 0.4})`;
        glowCtx.fillRect(220, 92, 40, 13);
      }
    },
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
