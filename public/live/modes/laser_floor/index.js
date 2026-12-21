// Mode 15: Laser Floor — Custom WebGL 2 GLSL ES 3.00 Obsidian Marble Vault & Sweeping Lasers
// Primary Engine: ENGINE_C_WEBGL2_SHADER (Volumetric Security Cones, Wet Marble Reflections & Crimson Lasers)
// Fallback / Preview: ENGINE_E_CANVAS_ART (CINEMATIC_NOIR_VOLUMETRIC)
// Readability Surface: dark-frosted
// Strictly ZERO SVGs, ZERO Unicode emojis, and ZERO pure #000000/#FFFFFF shading.

import {
  drawArticulatedAvatar,
  drawForegroundFrame,
  drawNativePipelineDome,
  drawSmoothVolumetricCone,
  drawTexturedBevelPanel,
  hexAlpha,
  traceRoundRect
} from "../../live-stage.js?v=7";

const LASER_FLOOR_GLSL = `
void main() {
  vec2 uv = v_uv;
  vec3 bg = mix(vec3(0.06, 0.10, 0.20), vec3(0.04, 0.06, 0.12), smoothstep(0.0, 1.0, uv.y));

  // Sweeping Dual Volumetric Security Searchlights
  float sway = sin(u_time * 1.1) * 0.09;
  float cL = volumetricCone(uv, vec2(0.22, 0.98), vec2(0.22 + sway, 0.10), 0.03, 0.22);
  float cR = volumetricCone(uv, vec2(0.78, 0.98), vec2(0.78 - sway, 0.10), 0.03, 0.22);
  vec3 col = bg + vec3(0.95, 0.28, 0.42) * cL * 0.42 + vec3(0.35, 0.85, 0.98) * cR * 0.42;

  // Crimson Laser Scan Line + Wet Obsidian Marble Reflection
  float laserY = clamp(u_stateA.x, 0.18, 0.55);
  float laser = beamGlow(uv, vec2(0.05, laserY), vec2(0.95, laserY), 0.005, 0.035);
  col += vec3(0.98, 0.22, 0.38) * laser * 0.95;

  if (uv.y < 0.36) {
    float fy = (0.36 - uv.y) / 0.36;
    float rip = sin(fy * 68.0 - u_time * 6.0) * 0.012 * fy;
    float vein = fbm4(vec2((uv.x + rip) * 8.0, fy * 6.0));
    col += vec3(0.08, 0.14, 0.26) * vein * 0.35;
    col += vec3(0.96, 0.25, 0.40) * exp(-abs(fy - 0.35) * 8.0) * 0.24;
  }

  fragColor = finishSceneColor(col, uv);
}
`;

export function createMode() {
  let sweepAnim = 0;

  function drawVaultPlayers(ctx, glowCtx, modeState, players, time) {
    const tileMap = modeState.tile_by_player || {};
    const safeTiles = Array.isArray(modeState.safe_tiles) ? modeState.safe_tiles : [];
    const hasReveal = safeTiles.length > 0;
    const list = players.length
      ? players.slice(0, 12)
      : [{ login_id: "p1" }, { login_id: "p2" }, { login_id: "p3" }, { login_id: "p4" }];

    list.forEach((p, idx) => {
      const lk = String(p.login_id || "").toLowerCase();
      const tile = tileMap[lk] !== undefined ? Number(tileMap[lk]) : idx % 4;
      if (hasReveal && !safeTiles.includes(tile)) return;
      const tx = 54 + tile * 96 + 18 + ((idx * 17) % 50);
      const ty = 176 + ((idx * 11) % 18);
      drawArticulatedAvatar(ctx, glowCtx, {
        x: tx,
        y: ty,
        scale: 1.38,
        color: "#8cf2ff",
        pose: hasReveal ? "cheer" : "idle",
        anim: time + idx,
        label: ""
      });
    });
  }

  return {
    id: "laser_floor",
    name: "Laser Floor",
    engine: "ENGINE_C_WEBGL2_SHADER",
    fallbackEngine: "ENGINE_E_CANVAS_ART",
    pipeline: "CINEMATIC_NOIR_VOLUMETRIC",
    readabilitySurface: "dark-frosted",
    primary: "#d9385a",
    accent: "#9ef2ff",
    shaderColors: { top: "#0a0f1f", mid: "#13223d" },
    fragmentShaderBody: LASER_FLOOR_GLSL,

    computeShaderStateA(_ms, time) {
      const ly = sweepAnim > 0 ? 0.42 - (1 - sweepAnim / 1.3) * 0.2 : 0.42 + Math.sin(time * 2.5) * 0.03;
      return [ly, 0, 0, 0];
    },

    onEnter() {
      sweepAnim = 0;
    },
    onEvent(ev, stage) {
      if (ev.type === "tile_step") {
        stage.audio?.play("lock_in");
      } else if (ev.type === "laser_floor_sweep") {
        sweepAnim = 1.3;
        stage.audio?.play("laser_zap");
        stage.audio?.play("blast_door_slam");
        stage.vfx.heavyImpact(240, 178, "#d9385a", 1.05, 210);
        stage.vfx.spawnCallout(240, 118, `${ev.dropped_count || 0} DROPPED!`, { color: "#ff859d" });
      } else if (ev.type === "laser_sweep_dodge") {
        stage?.audio?.play?.("shield_tap");
      } else if (ev.type === "alarm_node_jammed") {
        stage?.audio?.play?.("glass_chime");
      }
    },
    step({ dt }) {
      if (sweepAnim > 0) sweepAnim = Math.max(0, sweepAnim - dt);
    },
    renderLayer0({ ctx, W, H, tension, time }) {
      drawNativePipelineDome(ctx, W, H, "CINEMATIC_NOIR_VOLUMETRIC", ["#0a0f1f", "#111e38", "#1d3354"], tension, time);
    },
    renderLayer1({ ctx, W }) {
      for (let x = 22; x < W - 20; x += 48) {
        drawTexturedBevelPanel(ctx, x, 28, 36, 138, { baseColor: "#142038", textureId: "noir_marble", radius: 3 });
      }
    },
    renderLayer2({ ctx, time }) {
      ctx.save();
      ctx.translate(240, 96);
      ctx.fillStyle = "#182742";
      ctx.strokeStyle = "#3f5f8a";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(0, 0, 42, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.rotate(Math.sin(time * 0.7) * 0.35);
      ctx.strokeStyle = "#8cf2ff";
      ctx.lineWidth = 1.8;
      for (let i = 0; i < 6; i += 1) {
        const a = (i / 6) * Math.PI * 2;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * 12, Math.sin(a) * 12);
        ctx.lineTo(Math.cos(a) * 36, Math.sin(a) * 36);
        ctx.stroke();
      }
      ctx.restore();
    },
    renderLayer3({ ctx, glowCtx, H, time }) {
      const sway = Math.sin(time * 1.1) * 24;
      drawSmoothVolumetricCone(ctx, glowCtx, 108, 8, 108 + sway, H, 12, 74, "#ff7a8a", 0.18);
      drawSmoothVolumetricCone(ctx, glowCtx, 372, 8, 372 - sway, H, 12, 74, "#8cf2ff", 0.18);
    },
    renderLayer4({ ctx, glowCtx, time }) {
      const pulse = 0.55 + 0.45 * Math.sin(time * 9);
      for (const y of [154, 174, 194]) {
        ctx.fillStyle = "#ff5c7c";
        ctx.beginPath();
        ctx.arc(24, y, 2.8, 0, Math.PI * 2);
        ctx.arc(456, y, 2.8, 0, Math.PI * 2);
        ctx.fill();
        if (glowCtx) {
          glowCtx.fillStyle = hexAlpha("#ff5c7c", 0.5 * pulse);
          glowCtx.beginPath();
          ctx.arc(24, y, 7, 0, Math.PI * 2);
          glowCtx.fill();
        }
      }
    },
    renderLayer5({ ctx, glowCtx, W, H, modeState }) {
      drawTexturedBevelPanel(ctx, 12, 152, W - 24, H - 152, {
        baseColor: "#10182b",
        textureId: "noir_marble",
        textureAlpha: 0.34,
        radius: 4
      });

      const trims = ["#ff7a8a", "#5ec8f8", "#fad02c", "#5be0a6"];
      const letters = ["A", "B", "C", "D"];
      const safeTiles = Array.isArray(modeState.safe_tiles) ? modeState.safe_tiles : [];
      const hasReveal = safeTiles.length > 0;

      for (let i = 0; i < 4; i += 1) {
        const tx = 52 + i * 96;
        const dropped = hasReveal && !safeTiles.includes(i);
        if (dropped) {
          ctx.fillStyle = "#080b16";
          traceRoundRect(ctx, tx, 162, 86, 58, 5);
          ctx.fill();
          ctx.strokeStyle = "#33476b";
          ctx.lineWidth = 1.6;
          ctx.stroke();
        } else {
          ctx.save();
          traceRoundRect(ctx, tx, 162, 86, 58, 5);
          const g = ctx.createLinearGradient(tx, 162, tx + 86, 220);
          g.addColorStop(0, hexAlpha(trims[i], 0.28));
          g.addColorStop(0.5, "rgba(18, 30, 54, 0.86)");
          g.addColorStop(1, hexAlpha(trims[i], 0.16));
          ctx.fillStyle = g;
          ctx.fill();
          ctx.strokeStyle = trims[i];
          ctx.lineWidth = 1.8;
          ctx.stroke();

          ctx.font = '800 17px "Plus Jakarta Sans", "Nunito", system-ui, sans-serif';
          ctx.textAlign = "center";
          ctx.textBaseline = "middle";
          ctx.fillStyle = trims[i];
          ctx.fillText(letters[i], tx + 43, 191);
          ctx.restore();

          if (glowCtx) {
            glowCtx.strokeStyle = hexAlpha(trims[i], 0.55);
            glowCtx.lineWidth = 3;
            traceRoundRect(glowCtx, tx, 162, 86, 58, 5);
            glowCtx.stroke();
          }
        }
      }
    },
    renderLayer6({ modeState, players, time, drawScanlineReflection }) {
      drawScanlineReflection(200, 32, 0.3, 1.1, (rCtx) => drawVaultPlayers(rCtx, null, modeState, players, time));
    },
    renderLayer7({ ctx, glowCtx, modeState, players, time }) {
      drawVaultPlayers(ctx, glowCtx, modeState, players, time);
      const hasReveal = Array.isArray(modeState.safe_tiles) && modeState.safe_tiles.length > 0;
      if (sweepAnim > 0 || !hasReveal) {
        const by = sweepAnim > 0 ? 158 + (1 - sweepAnim / 1.3) * 52 : 154 + Math.sin(time * 2.5) * 6;
        ctx.strokeStyle = "#ff4268";
        ctx.lineWidth = 3.2;
        ctx.beginPath();
        ctx.moveTo(24, by);
        ctx.lineTo(456, by);
        ctx.stroke();
      }
    },
    renderLayer8({ ctx, W, H, time }) {
      drawForegroundFrame(ctx, W, H, time, "pillars");
    },
    renderLayer9({ setAmbient, addLight, time }) {
      setAmbient("#080d1c", 0.34);
      for (let i = 0; i < 4; i += 1) {
        addLight(95 + i * 96, 190, 56, i === 0 ? "#ff7a8a" : "#8cf2ff", 0.72, 0.05);
      }
      addLight(240, 158 + Math.sin(time * 2.5) * 6, 92, "#ff4268", 0.7, 0.08);
    }
  };
}

export default createMode;
