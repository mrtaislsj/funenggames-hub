// Mode 6: Reactor Overload — Custom WebGL 2 GLSL ES 3.00 Magnetic Plasma Containment Bay
// Primary Engine: ENGINE_C_WEBGL2_SHADER (Real-time FBM Plasma Turbulence, Volumetric Cones & Beam Clash)
// Fallback / Preview: ENGINE_E_CANVAS_ART (NEON_HYPER_ARCADE)
// Readability Surface: dark-frosted
// Strictly ZERO SVGs, ZERO Unicode emojis, and ZERO pure #000000/#FFFFFF shading.

import {
  drawDiegeticBar,
  drawForegroundFrame,
  drawHolographicGrid,
  drawNativePipelineDome,
  drawSmoothVolumetricCone,
  drawTexturedBevelPanel,
  hexAlpha
} from "../../live-stage.js?v=7";

const REACTOR_GLSL_BODY = `
void main() {
  vec2 uv = v_uv;
  float aspect = u_res.x / max(1.0, u_res.y);
  vec2 p = vec2((uv.x - 0.5) * aspect, uv.y - 0.5);

  vec3 bg = mix(u_colMid, u_colTop, smoothstep(0.05, 0.96, uv.y));
  float neb = fbm4(p * 3.4 + vec2(u_time * 0.16, -u_time * 0.08));
  bg += vec3(0.08, 0.14, 0.28) * neb;

  // Twin Magnetic Containment Volumetric Cones
  float cL = volumetricCone(uv, vec2(0.26, 0.96), vec2(0.26, 0.18), 0.04, 0.22);
  float cR = volumetricCone(uv, vec2(0.74, 0.96), vec2(0.74, 0.18), 0.04, 0.22);
  vec3 col = bg + vec3(0.96, 0.55, 0.18) * cL * (0.35 + u_stateA.x * 0.45)
                + vec3(0.10, 0.78, 0.94) * cR * (0.35 + u_stateA.y * 0.45);

  // Twin FBM Plasma Spheres
  vec2 coreL = vec2((0.26 - 0.5) * aspect, 0.47 - 0.5);
  vec2 coreR = vec2((0.74 - 0.5) * aspect, 0.47 - 0.5);
  float dL = length(p - coreL);
  float dR = length(p - coreR);
  float turbL = fbm4(p * 9.0 + vec2(u_time * 2.2, u_time));
  float turbR = fbm4(p * 9.0 - vec2(u_time * 2.2, u_time));
  col += vec3(0.98, 0.62, 0.20) * exp(-dL * (11.0 - u_stateA.x * 4.0)) * (0.75 + 0.55 * turbL);
  col += vec3(0.12, 0.82, 0.98) * exp(-dR * (11.0 - u_stateA.y * 4.0)) * (0.75 + 0.55 * turbR);

  // Plasma Beam Clash when u_stateA.z > 0.01
  if (u_stateA.z > 0.01) {
    float b = beamGlow(uv, vec2(0.26, 0.47), vec2(0.74, 0.47), 0.014, 0.075);
    col += mix(vec3(0.98, 0.62, 0.20), vec3(0.14, 0.85, 0.98), uv.x) * b * u_stateA.z * 1.4;
  }

  // Wet containment floor scanline reflection
  if (uv.y < 0.24) {
    float fy = (0.24 - uv.y) / 0.24;
    float rip = sin(fy * 60.0 - u_time * 7.0) * 0.01 * fy;
    float rL = exp(-abs(uv.x + rip - 0.26) * 14.0) * (1.0 - fy);
    float rR = exp(-abs(uv.x + rip - 0.74) * 14.0) * (1.0 - fy);
    col += vec3(0.98, 0.58, 0.18) * rL * 0.35 + vec3(0.12, 0.80, 0.96) * rR * 0.35;
  }

  fragColor = finishSceneColor(col, uv);
}
`;

export function createMode() {
  let beamTimer = 0;
  let beamFrom = "A";

  return {
    id: "reactor_overload",
    name: "Reactor Overload",
    engine: "ENGINE_C_WEBGL2_SHADER",
    fallbackEngine: "ENGINE_E_CANVAS_ART",
    pipeline: "NEON_HYPER_ARCADE",
    readabilitySurface: "dark-frosted",
    primary: "#f78e2c",
    accent: "#14c2e8",
    shaderColors: { top: "#090c20", mid: "#151f4a" },
    fragmentShaderBody: REACTOR_GLSL_BODY,

    computeShaderStateA(ms) {
      const cA = (Number(ms?.cores?.A?.charge ?? ms?.charge_a) || 55) / 100;
      const cB = (Number(ms?.cores?.B?.charge ?? ms?.charge_b) || 50) / 100;
      return [Math.min(1, cA), Math.min(1, cB), beamTimer > 0 ? Math.min(1, beamTimer / 0.75) : 0, 0];
    },

    onEnter() {
      beamTimer = 0;
    },
    onEvent(ev, stage) {
      if (ev.type === "core_charge") {
        stage.audio?.play("charge_sweep");
      } else if (ev.type === "coolant_leak") {
        stage.audio?.play("steam_hiss");
        stage.vfx.burstSmoke(ev.team === "A" ? 124 : 356, 142, 14, { color: "#cfe2f5", size: 6 });
      } else if (ev.type === "reactor_beam_fire") {
        beamTimer = 0.75;
        beamFrom = ev.from || "A";
        stage.audio?.play("reactor_blast");
        const hx = ev.to === "A" ? 124 : 356;
        stage.vfx.heavyImpact(hx, 142, beamFrom === "A" ? "#f78e2c" : "#14c2e8", 1.2, 206);
        stage.vfx.spawnCallout(hx, 102, "ARMOUR SHATTERED!", { color: "#fff0a6" });
      } else if (ev.type === "reactor_vent" || ev.type === "coolant_pumped") {
        stage?.audio?.play?.("steam_hiss");
      } else if (ev.type === "reactor_zap") {
        stage?.audio?.play?.("reactor_surge");
      }
    },
    step({ dt, modeState, vfx }) {
      if (beamTimer > 0) beamTimer = Math.max(0, beamTimer - dt);
      if (Math.random() < dt * 10) {
        const side = Math.random() > 0.5 ? 124 : 356;
        vfx.spawnLightning(side - 18, 142, side + 18, 142 + (Math.random() - 0.5) * 24, {
          color: side < 240 ? "#fad02c" : "#14c2e8",
          thickness: 1.4,
          maxLife: 0.12
        });
      }
      if ((Number(modeState.cores?.A?.charge ?? modeState.charge_a) || 0) > 40 && Math.random() < dt * 8) {
        vfx.burstSmoke(104, 102, 1, { color: "#cfe2f5", vy: -38 });
      }
    },
    renderLayer0({ ctx, W, H, tension, time }) {
      drawNativePipelineDome(ctx, W, H, "NEON_HYPER_ARCADE", ["#090c20", "#131b42", "#222c63"], tension, time);
    },
    renderLayer1({ ctx, W }) {
      for (let x = 24; x < W; x += 64) {
        drawTexturedBevelPanel(ctx, x, 30, 44, 174, { baseColor: "#151d3b", textureId: "neon_circuit", radius: 3 });
      }
    },
    renderLayer2({ ctx, W }) {
      drawTexturedBevelPanel(ctx, 0, 74, W, 10, { baseColor: "#263359", radius: 0 });
    },
    renderLayer3({ ctx, glowCtx, H }) {
      drawSmoothVolumetricCone(ctx, glowCtx, 124, 10, 124, H, 18, 84, "#ffb36b", 0.18);
      drawSmoothVolumetricCone(ctx, glowCtx, 356, 10, 356, H, 18, 84, "#14c2e8", 0.18);
    },
    renderLayer4({ ctx, time }) {
      ctx.save();
      ctx.translate(240, 142);
      ctx.rotate(time * 1.6);
      ctx.strokeStyle = "#3f558c";
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.arc(0, 0, 24, 0, Math.PI * 2);
      ctx.stroke();
      for (let i = 0; i < 6; i += 1) {
        const a = (i / 6) * Math.PI * 2;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(Math.cos(a) * 24, Math.sin(a) * 24);
        ctx.stroke();
      }
      ctx.restore();
    },
    renderLayer5({ ctx, glowCtx, W, H, time }) {
      drawHolographicGrid(ctx, glowCtx, W, H, 202, time, "#14c2e8", 22);
      for (let x = 0; x < W; x += 18) {
        ctx.fillStyle = (x / 18) % 2 === 0 ? "#fad02c" : "#15132e";
        ctx.fillRect(x, 202, 9, 4);
      }
    },
    renderLayer6({ drawScanlineReflection }) {
      drawScanlineReflection(206, 28, 0.28, 1.2, (rCtx) => {
        rCtx.fillStyle = "#f78e2c";
        rCtx.beginPath();
        rCtx.arc(124, 142, 18, 0, Math.PI * 2);
        rCtx.fill();
        rCtx.fillStyle = "#14c2e8";
        rCtx.beginPath();
        rCtx.arc(356, 142, 18, 0, Math.PI * 2);
        rCtx.fill();
      });
    },
    renderLayer7({ ctx, glowCtx, modeState, time }) {
      const cA = modeState.cores?.A || { charge: modeState.charge_a ?? 55, armor: modeState.plates_a ?? 3 };
      const cB = modeState.cores?.B || { charge: modeState.charge_b ?? 50, armor: modeState.plates_b ?? 3 };

      const drawCore = (cx, core, outerCol, innerCol, isLeft, title) => {
        const charge = Math.min(100, Math.max(0, Number(core.charge) || 0));
        const rad = 16 + (charge / 100) * 10 + Math.sin(time * 7) * 1.5;

        drawTexturedBevelPanel(ctx, cx - 28, 184, 56, 18, { baseColor: "#1d274a", radius: 3 });
        drawTexturedBevelPanel(ctx, cx - 26, 94, 52, 12, { baseColor: "#1d274a", radius: 3 });

        ctx.save();
        ctx.translate(cx, 142);
        ctx.strokeStyle = innerCol;
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.ellipse(0, 0, rad + 6, (rad + 6) * 0.42, time * 2.4 * (isLeft ? 1 : -1), 0, Math.PI * 2);
        ctx.stroke();
        ctx.beginPath();
        ctx.ellipse(0, 0, rad + 5, (rad + 5) * 0.42, -time * 1.9 * (isLeft ? 1 : -1), 0, Math.PI * 2);
        ctx.stroke();

        const g = ctx.createRadialGradient(0, 0, 2, 0, 0, rad);
        g.addColorStop(0, "#fdf6e2");
        g.addColorStop(0.45, innerCol);
        g.addColorStop(1, outerCol);
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(0, 0, rad, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();

        if (glowCtx) {
          glowCtx.fillStyle = hexAlpha(outerCol, 0.55);
          glowCtx.beginPath();
          glowCtx.arc(cx, 142, rad + 10, 0, Math.PI * 2);
          glowCtx.fill();
        }

        const dir = isLeft ? 1 : -1;
        for (let p = 0; p < 3; p += 1) {
          const px = cx + dir * (38 + p * 8);
          const intact = p < (Number(core.armor) ?? 3);
          ctx.strokeStyle = intact ? innerCol : "#252c4d";
          ctx.lineWidth = intact ? 2.6 : 1.2;
          ctx.beginPath();
          ctx.moveTo(px, 114 + p * 4);
          ctx.lineTo(px + dir * 4, 142);
          ctx.lineTo(px, 170 - p * 4);
          ctx.stroke();
        }

        drawDiegeticBar(ctx, glowCtx, {
          x: cx - 78,
          y: 242,
          w: 156,
          h: 13,
          ratio: charge / 100,
          colorA: outerCol,
          colorB: innerCol,
          label: title,
          valueText: `${charge}% | ${core.armor ?? 3}A`
        });
      };

      drawCore(124, cA, "#f78e2c", "#fad02c", true, "AMBER");
      drawCore(356, cB, "#14c2e8", "#9bf8ff", false, "CYAN");

      if (beamTimer > 0) {
        const col = beamFrom === "A" ? "#f78e2c" : "#14c2e8";
        const bh = Math.max(3, 18 * (beamTimer / 0.75));
        ctx.fillStyle = col;
        ctx.fillRect(136, 142 - bh * 0.5, 208, bh);
        ctx.fillStyle = "#fdf6e2";
        ctx.fillRect(136, 142 - bh * 0.22, 208, bh * 0.44);
      }
    },
    renderLayer8({ ctx, W, H, time }) {
      drawForegroundFrame(ctx, W, H, time, "girders");
    },
    renderLayer9({ setAmbient, addLight, modeState }) {
      setAmbient("#090d22", 0.28);
      addLight(124, 142, 72 + (Number(modeState.cores?.A?.charge) || 0) * 0.3, "#ffb36b", 0.85, 0.08);
      addLight(356, 142, 72 + (Number(modeState.cores?.B?.charge) || 0) * 0.3, "#8cf2ff", 0.85, 0.08);
    }
  };
}

export default createMode;
