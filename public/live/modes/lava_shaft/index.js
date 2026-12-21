// Mode 11: Lava Shaft Escape — Custom WebGL 2 GLSL ES 3.00 Heat-Shimmer Magma Lift Shaft
// Primary Engine: ENGINE_C_WEBGL2_SHADER (Incandescent Magma FBM Turbulence & Heat Shimmer)
// Fallback / Preview: ENGINE_E_CANVAS_ART (NEON_HYPER_ARCADE)
// Readability Surface: dark-frosted
// Strictly ZERO SVGs, ZERO Unicode emojis, and ZERO pure #000000/#FFFFFF shading.

import { Spring1D } from "../../live-vfx.js?v=5";
import {
  drawArticulatedAvatar,
  drawCausticLiquid,
  drawDiegeticBar,
  drawForegroundFrame,
  drawNativePipelineDome,
  drawSmoothVolumetricCone,
  drawTexturedBevelPanel
} from "../../live-stage.js?v=7";

const LAVA_SHAFT_GLSL = `
void main() {
  vec2 uv = v_uv;
  float heat = 0.012 * sin(uv.y * 42.0 - u_time * 6.5) * (1.0 - uv.y);
  vec2 huv = vec2(uv.x + heat, uv.y);

  vec3 bg = mix(vec3(0.38, 0.09, 0.12), vec3(0.08, 0.05, 0.14), smoothstep(0.0, 0.92, uv.y));
  float rock = fbm4(vec2(huv.x * 6.0, huv.y * 4.0 - u_time * 0.45));
  bg += vec3(0.16, 0.06, 0.08) * rock;

  // Flashing crimson emergency strobes along shaft walls
  float strobe = 0.5 + 0.5 * sin(u_time * 8.0);
  float wallGlow = (exp(-abs(uv.x - 0.21) * 18.0) + exp(-abs(uv.x - 0.79) * 18.0)) * strobe;
  vec3 col = bg + vec3(0.95, 0.20, 0.34) * wallGlow * 0.45;

  // Central shaft volumetric magma updraft
  float shaftCone = volumetricCone(uv, vec2(0.5, 0.0), vec2(0.5, 0.98), 0.32, 0.18);
  col += vec3(0.98, 0.48, 0.16) * shaftCone * (0.35 + 0.35 * rock);

  // Rising incandescent magma column at u_stateA.x height
  float lavaTop = clamp(u_stateA.x, 0.12, 0.48);
  if (uv.y < lavaTop + 0.02 * sin(uv.x * 24.0 + u_time * 5.0)) {
    float crust = fbm4(vec2(huv.x * 10.0 + u_time * 0.4, huv.y * 12.0 - u_time * 0.8));
    vec3 magma = mix(vec3(0.78, 0.14, 0.16), vec3(0.98, 0.84, 0.28), smoothstep(0.25, 0.78, crust));
    col = mix(col, magma, 0.92);
  }

  fragColor = finishSceneColor(col, uv);
}
`;

export function createMode() {
  const liftSpring = new Spring1D(60, 85, 14);
  const magmaSpring = new Spring1D(0, 65, 14);

  return {
    id: "lava_shaft",
    name: "Lava Shaft Escape",
    engine: "ENGINE_C_WEBGL2_SHADER",
    fallbackEngine: "ENGINE_E_CANVAS_ART",
    pipeline: "NEON_HYPER_ARCADE",
    readabilitySurface: "dark-frosted",
    primary: "#f78e2c",
    accent: "#d9264e",
    shaderColors: { top: "#14081c", mid: "#421124" },
    fragmentShaderBody: LAVA_SHAFT_GLSL,

    computeShaderStateA() {
      const gap = Math.max(0, Math.min(140, liftSpring.value - magmaSpring.value));
      const lavaNorm = 0.16 + ((140 - gap) / 140) * 0.26;
      return [lavaNorm, 0, 0, 0];
    },

    onEnter() {
      liftSpring.snap(60);
      magmaSpring.snap(0);
    },
    onEvent(ev, stage) {
      if (ev.type === "winch_pull") {
        stage.audio?.play("winch_ratchet");
      } else if (ev.type === "blast_door_slam") {
        stage.audio?.play("blast_door_slam");
        stage.vfx.heavyImpact(240, 174, "#f78e2c", 1.0, 176);
        stage.vfx.spawnCallout(240, 128, `DECK #${ev.deck} SEALED!`, { color: "#8cf0b6" });
      } else if (ev.type === "magma_surge") {
        stage?.audio?.play?.("boss_slam");
        stage?.vfx?.addTrauma?.(0.45);
      } else if (ev.type === "classmate_rescued") {
        stage?.audio?.play?.("grapple_zip");
        stage?.vfx?.burstSparks?.(240, 146, 18, { color: "#5be0a6" });
        stage?.vfx?.spawnCallout?.(240, 116, `RESCUED ${ev.target || "SQUADMATE"}!`, { color: "#8cf0b6" });
      } else if (ev.type === "airlock_locked") {
        stage?.audio?.play?.("metal_slam");
      } else if (ev.type === "rung_cooled") {
        stage?.audio?.play?.("steam_hiss");
      }
    },
    step({ modeState, dt, vfx, W, H }) {
      liftSpring.setTarget(Number(modeState.lift_altitude ?? modeState.lift_y) || 60);
      magmaSpring.setTarget(Number(modeState.magma_altitude ?? modeState.lava_y) || 0);
      liftSpring.step(dt);
      magmaSpring.step(dt);
      if (Math.random() < dt * 18) vfx.spawnWeather(W, H, "ash", 1);
    },
    renderLayer0({ ctx, W, H, tension, time }) {
      drawNativePipelineDome(ctx, W, H, "NEON_HYPER_ARCADE", ["#14081c", "#331026", "#6b1d28"], tension, time);
    },
    renderLayer1({ ctx, H, time }) {
      const sy = (time * 18) % 36;
      ctx.strokeStyle = "rgba(247, 142, 44, 0.22)";
      ctx.lineWidth = 1;
      for (let y = -36; y < H; y += 36) {
        ctx.strokeRect(108, y + sy, 264, 30);
      }
    },
    renderLayer2({ ctx, H, time }) {
      const sy = (time * 28) % 48;
      for (let y = -48; y < H; y += 48) {
        drawTexturedBevelPanel(ctx, 96, y + sy, 288, 8, { baseColor: "#2b2a4a", radius: 0 });
      }
    },
    renderLayer3({ ctx, glowCtx, H }) {
      drawSmoothVolumetricCone(ctx, glowCtx, 240, 0, 240, H, 40, 150, "#ff8e52", 0.14);
    },
    renderLayer4({ ctx, time }) {
      for (const wx of [158, 322]) {
        ctx.save();
        ctx.translate(wx, 20);
        ctx.rotate(time * 3.5);
        ctx.fillStyle = "#47567a";
        ctx.strokeStyle = "#fad02c";
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.arc(0, 0, 12, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }
    },
    renderLayer5({ ctx, W, H, modeState }) {
      drawTexturedBevelPanel(ctx, 0, 0, 102, H, { baseColor: "#191c38", textureId: "neon_circuit", radius: 0 });
      drawTexturedBevelPanel(ctx, W - 102, 0, 102, H, { baseColor: "#191c38", textureId: "neon_circuit", radius: 0 });
      if ((Number(modeState.doors_sealed) || 0) > 0) {
        drawTexturedBevelPanel(ctx, 102, 174, 136, 12, { baseColor: "#384870", litColor: "#fad02c", radius: 2 });
        drawTexturedBevelPanel(ctx, 242, 174, 136, 12, { baseColor: "#384870", litColor: "#fad02c", radius: 2 });
      }
    },
    renderLayer6({ drawScanlineReflection }) {
      drawScanlineReflection(206, 22, 0.32, 1.8, (rCtx) => {
        rCtx.fillStyle = "#fad02c";
        rCtx.fillRect(136, 140, 208, 12);
      });
    },
    renderLayer7({ ctx, glowCtx, modeState, players, time, H }) {
      const gap = Math.max(0, Math.min(140, liftSpring.value - magmaSpring.value));
      const liftY = 142;
      const magmaY = Math.min(238, Math.max(154, 230 - (140 - gap) * 0.52));

      ctx.strokeStyle = (Number(modeState.overheat_seconds) || 0) > 0 ? "#f78e2c" : "#9bf8ff";
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(158, 0);
      ctx.lineTo(158, liftY);
      ctx.moveTo(322, 0);
      ctx.lineTo(322, liftY);
      ctx.stroke();

      drawTexturedBevelPanel(ctx, 134, liftY, 212, 12, { baseColor: "#2d3b63", litColor: "#fad02c", radius: 3 });

      const riders = players.length ? players.slice(0, 6) : [{ display_name: "Crew 1" }, { display_name: "Crew 2" }];
      riders.forEach((p, idx) => {
        const rx = riders.length === 1 ? 240 : 158 + (idx / (riders.length - 1)) * 164;
        drawArticulatedAvatar(ctx, glowCtx, {
          x: rx,
          y: liftY - 8,
          scale: 1.32,
          color: "#14c2e8",
          anim: time + idx
        });
      });

      drawCausticLiquid(ctx, glowCtx, 102, magmaY, 276, H - magmaY, 1, "#fad02c", "#d92638", time);

      drawDiegeticBar(ctx, glowCtx, {
        x: 112,
        y: 244,
        w: 256,
        h: 13,
        ratio: (Number(modeState.deck ?? modeState.deck_level) || 0) / Math.max(1, Number(modeState.target_decks) || 8),
        colorA: "#f78e2c",
        colorB: "#5be0a6",
        label: `DECK ${modeState.deck ?? modeState.deck_level ?? 0}/${modeState.target_decks || 8}`,
        valueText: `+${Math.round(liftSpring.value - magmaSpring.value)}M`
      });
    },
    renderLayer8({ ctx, W, H, time }) {
      drawForegroundFrame(ctx, W, H, time, "girders");
    },
    renderLayer9({ setAmbient, addLight }) {
      setAmbient("#170a18", 0.28);
      addLight(240, 224, 135, "#f78e2c", 0.9, 0.12);
      addLight(240, 136, 78, "#9bf8ff", 0.7, 0.05);
    }
  };
}

export default createMode;
