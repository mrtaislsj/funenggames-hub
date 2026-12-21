// Engine C — Custom Raw WebGL 2 Shader / Volumetric Optical Canvas (GLSL ES 3.00)
// Renders real-time multi-octave FBM fog, Fresnel ray-marched volumetric beams, refractive rainbow
// caustics, wet scanline reflections, and plasma cores on a dedicated WebGL 2 canvas, paired with
// a synced transparent high-DPI foreground prop/entity canvas and automatic Canvas 2D recovery.
// Strictly ZERO SVGs, ZERO Unicode emojis, and ZERO pure #000000/#FFFFFF shading.

import {
  SHARED_FULLSCREEN_VERT_ES300,
  buildVolumetricFragmentShader,
  compileWebGL2Program
} from "../shaders/volumetric-glsl.js?v=1";
import { StageRenderer } from "../live-stage.js?v=7";
import { clamp } from "../render-kit/palettes.js?v=2";

const DEFAULT_VOLUMETRIC_BODY = `
void main() {
  vec2 uv = v_uv;
  float aspect = u_res.x / max(1.0, u_res.y);
  vec2 p = vec2((uv.x - 0.5) * aspect, uv.y - 0.5);

  vec3 bg = mix(u_colMid, u_colTop, smoothstep(0.15, 0.95, uv.y));
  float fog = fbm4(p * 3.2 + vec2(u_time * 0.14, -u_time * 0.06));
  bg += u_colMid * fog * 0.35;

  float coneL = volumetricCone(uv, vec2(0.22, 0.96), vec2(0.45 + 0.12 * sin(u_time * 0.8), 0.12), 0.03, 0.26);
  float coneR = volumetricCone(uv, vec2(0.78, 0.96), vec2(0.55 - 0.12 * cos(u_time * 0.75), 0.12), 0.03, 0.26);
  vec3 col = bg + u_colAccent * coneL * (0.42 + 0.25 * fog) + u_colSecond * coneR * (0.38 + 0.22 * fog);

  // Wet scanline floor reflection in lower 24%
  if (uv.y < 0.24) {
    float fy = (0.24 - uv.y) / 0.24;
    float rip = sin(fy * 52.0 - u_time * 5.5) * 0.008 * fy;
    float refl = volumetricCone(vec2(uv.x + rip, 0.24 + fy * 0.45), vec2(0.5, 0.92), vec2(0.5, 0.24), 0.04, 0.34);
    col = mix(col, col + (u_colAccent + u_colSecond) * 0.25 * refl, 0.55 * (1.0 - fy));
  }

  col += vec3(0.22, 0.04, 0.08) * u_tension * 0.45;
  fragColor = finishSceneColor(col, uv);
}
`;

function hexToVec3(hex, fallback = [0.08, 0.12, 0.24]) {
  const s = String(hex || "").replace("#", "");
  if (s.length < 6) return fallback;
  const n = parseInt(s.slice(0, 6), 16);
  if (!Number.isFinite(n)) return fallback;
  return [
    clamp(((n >> 16) & 255) / 255, 0.035, 0.97),
    clamp(((n >> 8) & 255) / 255, 0.035, 0.97),
    clamp((n & 255) / 255, 0.035, 0.97)
  ];
}

export class WebGL2ShaderEngineAdapter {
  constructor() {
    this.id = "ENGINE_C_WEBGL2_SHADER";
    this.badge = "GLSL";
    this.container = null;
    this.glCanvas = null;
    this.propCanvas = null;
    this.gl = null;
    this.program = null;
    this.vao = null;
    this.uniforms = {};
    this.stageOverlay = null;
    this.modeModule = null;
    this.time = 0;
    this.revealCalm = 0;
    this._targetCalm = 0;
    this.disposed = false;
    this.ready = false;

    this._onContextLost = (e) => {
      e.preventDefault?.();
      this._destroyGLOnly();
    };
    this._onContextRestored = () => {
      if (!this.disposed && this.glCanvas) {
        this._initGLProgram();
      }
    };
  }

  _initGLProgram() {
    if (!this.glCanvas) return false;
    const gl = this.glCanvas.getContext?.("webgl2", {
      alpha: false,
      antialias: false,
      powerPreference: "high-performance"
    });
    if (!gl || typeof gl.createProgram !== "function") return false;

    try {
      const fragSrc = buildVolumetricFragmentShader(
        this.modeModule?.fragmentShaderBody || DEFAULT_VOLUMETRIC_BODY
      );
      const prog = compileWebGL2Program(gl, SHARED_FULLSCREEN_VERT_ES300, fragSrc);
      this.gl = gl;
      this.program = prog;
      this.vao = gl.createVertexArray();
      this.uniforms = {
        u_res: gl.getUniformLocation(prog, "u_res"),
        u_time: gl.getUniformLocation(prog, "u_time"),
        u_tension: gl.getUniformLocation(prog, "u_tension"),
        u_reveal_calm: gl.getUniformLocation(prog, "u_reveal_calm"),
        u_stateA: gl.getUniformLocation(prog, "u_stateA"),
        u_stateB: gl.getUniformLocation(prog, "u_stateB"),
        u_colTop: gl.getUniformLocation(prog, "u_colTop"),
        u_colMid: gl.getUniformLocation(prog, "u_colMid"),
        u_colAccent: gl.getUniformLocation(prog, "u_colAccent"),
        u_colSecond: gl.getUniformLocation(prog, "u_colSecond")
      };
      return true;
    } catch {
      this.gl = null;
      this.program = null;
      return false;
    }
  }

  async mount(containerEl, modeModule, hostContext = {}) {
    this.container = containerEl;
    this.modeModule = modeModule;
    this.disposed = false;
    containerEl.innerHTML = "";

    const glCanvas = document.createElement("canvas");
    glCanvas.className = "live-theater-canvas live-engine-glsl-bg";
    glCanvas.style.width = "100%";
    glCanvas.style.height = "100%";
    glCanvas.style.display = "block";
    glCanvas.addEventListener("webglcontextlost", this._onContextLost, false);
    glCanvas.addEventListener("webglcontextrestored", this._onContextRestored, false);
    containerEl.appendChild(glCanvas);
    this.glCanvas = glCanvas;

    const glOk = this._initGLProgram();

    // Foreground high-DPI articulated entity/prop layer (transparent background when GLSL is active,
    // or full 10-layer fallback if WebGL 2 is unavailable!)
    const propCanvas = document.createElement("canvas");
    propCanvas.className = "live-theater-canvas live-engine-glsl-props";
    propCanvas.style.position = "absolute";
    propCanvas.style.inset = "0";
    propCanvas.style.width = "100%";
    propCanvas.style.height = "100%";
    propCanvas.style.pointerEvents = "none";
    containerEl.appendChild(propCanvas);
    this.propCanvas = propCanvas;

    this.stageOverlay = new StageRenderer(propCanvas, {
      aspect: hostContext.aspect || "16:9",
      audio: hostContext.audio || null,
      isPreview: Boolean(hostContext.isPreview),
      suppressHudText: true,
      transparentBackdrop: glOk
    });
    this.stageOverlay.registerMode(modeModule.id || "glsl_mode", modeModule);
    this.stageOverlay.setMode(modeModule.id || "glsl_mode");

    const rect = containerEl.getBoundingClientRect?.() || { width: 960, height: 540 };
    this.resize(rect.width || 960, rect.height || 540, hostContext.dprCap || 2);

    this.ready = true;
    return true;
  }

  resize(cssWidth, cssHeight, dprCap = 2) {
    const w = Math.max(160, Math.round(cssWidth || 960));
    const h = Math.max(100, Math.round(cssHeight || 540));
    const rawDpr = typeof window !== "undefined" ? window.devicePixelRatio || 1 : 1;
    const dpr = Math.min(dprCap, rawDpr, 1.75);
    if (this.glCanvas) {
      this.glCanvas.width = Math.round(w * dpr);
      this.glCanvas.height = Math.round(h * dpr);
    }
    this.stageOverlay?.resize();
  }

  setRevealCalm(active) {
    this._targetCalm = active ? 1 : 0;
  }

  onEvent(ev) {
    if (this.stageOverlay && this.modeModule?.onEvent) {
      this.modeModule.onEvent(ev, this.stageOverlay);
    }
  }

  renderFrame(rawDt, snapshot, tension = 0) {
    if (!this.ready || this.disposed) return;
    const dt = clamp(rawDt, 0.001, 0.05);
    this.time += dt;
    this.revealCalm += (this._targetCalm - this.revealCalm) * Math.min(1, dt * 6);

    const gl = this.gl;
    if (gl && this.program && this.glCanvas) {
      if (this.stageOverlay) this.stageOverlay.transparentBackdrop = true;
      const ms = snapshot?.room?.mode_state || {};
      const [sAx, sAy, sAz, sAw] =
        typeof this.modeModule?.computeShaderStateA === "function"
          ? this.modeModule.computeShaderStateA(ms, this.time)
          : [0.5, 0.5, 0.5, 0.5];
      const [sBx, sBy, sBz, sBw] =
        typeof this.modeModule?.computeShaderStateB === "function"
          ? this.modeModule.computeShaderStateB(ms, this.time)
          : [0.25, 0.25, 0.25, 0.25];

      const cTop = hexToVec3(this.modeModule?.shaderColors?.top || "#0b1021");
      const cMid = hexToVec3(this.modeModule?.shaderColors?.mid || "#182848");
      const cAcc = hexToVec3(this.modeModule?.primary || "#20a4c9");
      const cSec = hexToVec3(this.modeModule?.accent || "#f2b644");

      gl.viewport(0, 0, this.glCanvas.width, this.glCanvas.height);
      gl.useProgram(this.program);
      gl.uniform2f(this.uniforms.u_res, this.glCanvas.width, this.glCanvas.height);
      gl.uniform1f(this.uniforms.u_time, this.time);
      gl.uniform1f(this.uniforms.u_tension, tension);
      gl.uniform1f(this.uniforms.u_reveal_calm, this.revealCalm);
      gl.uniform4f(this.uniforms.u_stateA, sAx, sAy, sAz, sAw);
      gl.uniform4f(this.uniforms.u_stateB, sBx, sBy, sBz, sBw);
      gl.uniform3f(this.uniforms.u_colTop, cTop[0], cTop[1], cTop[2]);
      gl.uniform3f(this.uniforms.u_colMid, cMid[0], cMid[1], cMid[2]);
      gl.uniform3f(this.uniforms.u_colAccent, cAcc[0], cAcc[1], cAcc[2]);
      gl.uniform3f(this.uniforms.u_colSecond, cSec[0], cSec[1], cSec[2]);

      gl.bindVertexArray(this.vao);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      gl.bindVertexArray(null);
    } else if (this.stageOverlay) {
      // Context lost or WebGL2 unavailable -> seamless full 10-layer Canvas 2D fallback!
      this.stageOverlay.transparentBackdrop = false;
    }

    if (this.stageOverlay) {
      this.stageOverlay.updateSnapshot(snapshot);
      this.stageOverlay.renderSingleFrame(dt);
    }
  }

  _destroyGLOnly() {
    const gl = this.gl;
    if (gl) {
      if (this.vao) gl.deleteVertexArray(this.vao);
      if (this.program) gl.deleteProgram(this.program);
    }
    this.gl = null;
    this.program = null;
    this.vao = null;
  }

  dispose() {
    if (this.disposed) return;
    this.disposed = true;
    this.ready = false;

    if (this.glCanvas) {
      this.glCanvas.removeEventListener("webglcontextlost", this._onContextLost, false);
      this.glCanvas.removeEventListener("webglcontextrestored", this._onContextRestored, false);
    }
    if (this.gl) {
      const ext = this.gl.getExtension?.("WEBGL_lose_context");
      this._destroyGLOnly();
      ext?.loseContext?.();
    }

    this.stageOverlay?.stop();
    this.stageOverlay = null;
    if (this.container) {
      this.container.innerHTML = "";
    }
  }
}
