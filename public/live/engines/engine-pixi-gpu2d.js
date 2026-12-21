// Engine B — GPU-Accelerated 2D WebGL / WebGPU Batch Engine (PixiJS v8 Core + Native WebGL2 Instanced Batcher)
// Powers high-entity-count 2D spectacles, multi-ball physics, domino chains, sumo rings, gyro arenas,
// and 2,500+ smooth additive GPU particles with selective bloom & canvas-only RGB impact split.
// Automatically falls back to Engine E (High-DPI Canvas 2D) if WebGL is unavailable or lost.
// Strictly ZERO SVGs, ZERO Unicode emojis, and ZERO pure #000000/#FFFFFF shading.

import { StageRenderer } from "../live-stage.js?v=7";
import { clamp } from "../render-kit/palettes.js?v=2";
import { createPixiKit } from "./pixi-kit.js?v=2";

let _pixiPromise = null;
async function tryLoadPixiV8() {
  if (!_pixiPromise) {
    _pixiPromise = import("pixi.js")
      .catch(() => import("https://cdn.jsdelivr.net/npm/pixi.js@8.23.0/dist/pixi.min.mjs"))
      .catch(() => null);
  }
  return _pixiPromise;
}

const GPU_PARTICLE_VERT = `#version 300 es
precision highp float;
layout(location = 0) in vec2 a_quad;
layout(location = 1) in vec4 a_posSizeRot; // x, y (0..1), sizePx, rot
layout(location = 2) in vec4 a_color;      // r, g, b, alpha

uniform vec2 u_res;
out vec2 v_local;
out vec4 v_color;

void main() {
  float c = cos(a_posSizeRot.w);
  float s = sin(a_posSizeRot.w);
  vec2 rotQuad = vec2(a_quad.x * c - a_quad.y * s, a_quad.x * s + a_quad.y * c);
  vec2 pxPos = a_posSizeRot.xy * u_res + rotQuad * a_posSizeRot.z;
  vec2 clip = (pxPos / max(vec2(1.0), u_res)) * 2.0 - 1.0;
  clip.y = -clip.y;
  v_local = a_quad;
  v_color = a_color;
  gl_Position = vec4(clip, 0.0, 1.0);
}
`;

const GPU_PARTICLE_FRAG = `#version 300 es
precision highp float;
in vec2 v_local;
in vec4 v_color;
out vec4 fragColor;

void main() {
  float d = length(v_local);
  if (d > 1.0) discard;
  float glow = pow(1.0 - d, 1.9);
  vec3 col = clamp(v_color.rgb * (0.65 + glow * 0.85), vec3(0.04), vec3(0.97));
  fragColor = vec4(col * glow * v_color.a, glow * v_color.a);
}
`;

function parseRgb01(hex) {
  const s = String(hex || "#38d6f5").replace("#", "");
  const n = parseInt(s.slice(0, 6), 16) || 0x38d6f5;
  return [
    clamp(((n >> 16) & 255) / 255, 0.04, 0.98),
    clamp(((n >> 8) & 255) / 255, 0.04, 0.98),
    clamp((n & 255) / 255, 0.04, 0.98)
  ];
}

/**
 * Hardware-instanced WebGL 2 additive particle accelerator (2,600 concurrent glowing particles
 * in 1 single `drawArraysInstanced` GPU call).
 */
class NativeWebGL2ParticleOverlay {
  constructor(canvas, capacity = 2600) {
    this.canvas = canvas;
    this.capacity = capacity;
    this.gl = null;
    this.prog = null;
    this.vao = null;
    this.quadBuf = null;
    this.posBuf = null;
    this.colBuf = null;
    this.posData = new Float32Array(capacity * 4);
    this.colData = new Float32Array(capacity * 4);
    this.cursor = 0;

    this.pool = Array.from({ length: capacity }, () => ({
      active: false,
      x: 0.5,
      y: 0.5,
      vx: 0,
      vy: 0,
      size: 10,
      rot: 0,
      r: 0.3,
      g: 0.8,
      b: 0.96,
      alpha: 0.9,
      life: 0,
      maxLife: 1
    }));

    this._initGL();
  }

  _initGL() {
    const gl = this.canvas.getContext?.("webgl2", {
      alpha: true,
      antialias: false,
      premultipliedAlpha: true,
      powerPreference: "high-performance"
    });
    if (!gl || typeof gl.createProgram !== "function") return;

    try {
      const compile = (type, src) => {
        const sh = gl.createShader(type);
        gl.shaderSource(sh, src);
        gl.compileShader(sh);
        if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
          gl.deleteShader(sh);
          return null;
        }
        return sh;
      };
      const vs = compile(gl.VERTEX_SHADER, GPU_PARTICLE_VERT);
      const fs = compile(gl.FRAGMENT_SHADER, GPU_PARTICLE_FRAG);
      if (!vs || !fs) return;

      const prog = gl.createProgram();
      gl.attachShader(prog, vs);
      gl.attachShader(prog, fs);
      gl.linkProgram(prog);
      gl.deleteShader(vs);
      gl.deleteShader(fs);
      if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
        gl.deleteProgram(prog);
        return;
      }

      this.gl = gl;
      this.prog = prog;
      this.uRes = gl.getUniformLocation(prog, "u_res");

      this.vao = gl.createVertexArray();
      gl.bindVertexArray(this.vao);

      this.quadBuf = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, this.quadBuf);
      gl.bufferData(
        gl.ARRAY_BUFFER,
        new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]),
        gl.STATIC_DRAW
      );
      gl.enableVertexAttribArray(0);
      gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);

      this.posBuf = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, this.posBuf);
      gl.bufferData(gl.ARRAY_BUFFER, this.posData.byteLength, gl.DYNAMIC_DRAW);
      gl.enableVertexAttribArray(1);
      gl.vertexAttribPointer(1, 4, gl.FLOAT, false, 0, 0);
      gl.vertexAttribDivisor(1, 1);

      this.colBuf = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, this.colBuf);
      gl.bufferData(gl.ARRAY_BUFFER, this.colData.byteLength, gl.DYNAMIC_DRAW);
      gl.enableVertexAttribArray(2);
      gl.vertexAttribPointer(2, 4, gl.FLOAT, false, 0, 0);
      gl.vertexAttribDivisor(2, 1);

      gl.bindVertexArray(null);
    } catch {
      this.gl = null;
    }
  }

  burstNormalized(nx, ny, count = 48, opts = {}) {
    const colors = opts.colors || [opts.color || "#24d8f2", "#f5c242", "#f23d91", "#9ef2ff"];
    const speed = opts.speed ?? 0.42;
    const baseSize = opts.size ?? 14;

    for (let i = 0; i < count; i += 1) {
      const p = this.pool[this.cursor];
      this.cursor = (this.cursor + 1) % this.capacity;
      const ang = Math.random() * Math.PI * 2;
      const spd = speed * (0.25 + Math.random() * 0.9);
      const [r, g, b] = parseRgb01(colors[i % colors.length]);

      p.active = true;
      p.x = nx + (Math.random() - 0.5) * 0.02;
      p.y = ny + (Math.random() - 0.5) * 0.02;
      p.vx = Math.cos(ang) * spd;
      p.vy = Math.sin(ang) * spd - 0.08;
      p.size = baseSize * (0.55 + Math.random() * 0.95);
      p.rot = Math.random() * 6.28;
      p.r = r;
      p.g = g;
      p.b = b;
      p.alpha = opts.alpha ?? 0.92;
      p.life = 0;
      p.maxLife = (opts.maxLife || 0.9) * (0.65 + Math.random() * 0.65);
    }
  }

  stepAndRender(dt, revealCalm = 0) {
    const gl = this.gl;
    if (!gl || !this.prog) return;

    let activeCount = 0;
    const calmScale = 1 - revealCalm * 0.45;
    for (let i = 0; i < this.capacity; i += 1) {
      const p = this.pool[i];
      if (!p.active) continue;
      p.life += dt;
      if (p.life >= p.maxLife) {
        p.active = false;
        continue;
      }
      p.vy += 0.38 * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      const inv = 1 - p.life / p.maxLife;
      const base = activeCount * 4;
      this.posData[base] = p.x;
      this.posData[base + 1] = p.y;
      this.posData[base + 2] = p.size * (0.4 + inv * 0.85);
      this.posData[base + 3] = p.rot + p.life * 3.0;

      this.colData[base] = p.r;
      this.colData[base + 1] = p.g;
      this.colData[base + 2] = p.b;
      this.colData[base + 3] = p.alpha * inv * calmScale;
      activeCount += 1;
    }

    gl.viewport(0, 0, this.canvas.width, this.canvas.height);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);

    if (activeCount === 0) return;

    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE);
    gl.useProgram(this.prog);
    gl.uniform2f(this.uRes, this.canvas.width, this.canvas.height);

    gl.bindVertexArray(this.vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.posBuf);
    gl.bufferSubData(gl.ARRAY_BUFFER, 0, this.posData.subarray(0, activeCount * 4));
    gl.bindBuffer(gl.ARRAY_BUFFER, this.colBuf);
    gl.bufferSubData(gl.ARRAY_BUFFER, 0, this.colData.subarray(0, activeCount * 4));

    gl.drawArraysInstanced(gl.TRIANGLES, 0, 6, activeCount);
    gl.bindVertexArray(null);
  }

  dispose() {
    const gl = this.gl;
    if (gl) {
      if (this.quadBuf) gl.deleteBuffer(this.quadBuf);
      if (this.posBuf) gl.deleteBuffer(this.posBuf);
      if (this.colBuf) gl.deleteBuffer(this.colBuf);
      if (this.vao) gl.deleteVertexArray(this.vao);
      if (this.prog) gl.deleteProgram(this.prog);
      gl.getExtension?.("WEBGL_lose_context")?.loseContext?.();
    }
    this.gl = null;
    this.prog = null;
  }
}

export class PixiGpu2DEngineAdapter {
  constructor() {
    this.id = "ENGINE_B_PIXI_GPU2D";
    this.badge = "GPU 2D";
    this.container = null;
    this.baseCanvas = null;
    this.pixiWrapper = null;
    this.gpuOverlayCanvas = null;
    this.stageRenderer = null;
    this.pixiApp = null;
    this.gpuOverlay = null;
    this.modeModule = null;
    this.disposed = false;
    this.ready = false;
    this.revealCalm = 0;
    this._targetCalm = 0;
    this._ambientTimer = 0;
    this.pixiKit = null;
    this.time = 0;
    this._cssW = 960;
    this._cssH = 540;
  }

  async mount(containerEl, modeModule, hostContext = {}) {
    this.container = containerEl;
    this.modeModule = modeModule;
    this.disposed = false;

    containerEl.innerHTML = "";

    // Layer 1: High-DPI 10-Layer Scene Canvas (suppresses canvas HUD text so DOM Readability Plane owns text)
    const baseCanvas = document.createElement("canvas");
    baseCanvas.className = "live-theater-canvas live-engine-gpu2d-base";
    baseCanvas.style.width = "100%";
    baseCanvas.style.height = "100%";
    baseCanvas.style.display = "block";
    containerEl.appendChild(baseCanvas);
    this.baseCanvas = baseCanvas;

    this.stageRenderer = new StageRenderer(baseCanvas, {
      aspect: hostContext.aspect || "16:9",
      audio: hostContext.audio || null,
      isPreview: Boolean(hostContext.isPreview),
      suppressHudText: true
    });
    this.stageRenderer.registerMode(modeModule.id || "gpu2d_mode", modeModule);
    this.stageRenderer.setMode(modeModule.id || "gpu2d_mode");

    // Layer 2: Optional PixiJS v8 GPU Stage Overlay (if mode defines setupPixi & CDN available)
    if (!hostContext.isPreview && typeof modeModule.setupPixi === "function") {
      const PIXI = await tryLoadPixiV8();
      if (PIXI?.Application && !this.disposed) {
        try {
          const app = new PIXI.Application();
          const rect = containerEl.getBoundingClientRect?.() || { width: 960, height: 540 };
          await app.init({
            width: Math.max(200, rect.width || 960),
            height: Math.max(120, rect.height || 540),
            backgroundAlpha: 0,
            antialias: true,
            resolution: Math.min(hostContext.dprCap || 2, 2),
            autoDensity: true
          });
          if (this.disposed) {
            app.destroy(true, { children: true, texture: true });
            return false;
          }
          app.canvas.style.position = "absolute";
          app.canvas.style.inset = "0";
          app.canvas.style.width = "100%";
          app.canvas.style.height = "100%";
          app.canvas.style.pointerEvents = "none";
          containerEl.appendChild(app.canvas);
          this.pixiApp = app;
          const lowPower = (rect.width || 960) * Math.min(hostContext.dprCap || 2, 2) < 900;
          this.pixiKit = createPixiKit({
            PIXI,
            app,
            W: this.stageRenderer.virtW || 480,
            H: this.stageRenderer.virtH || 270,
            lowPower
          });
          this.pixiKit._resize(rect.width || 960, rect.height || 540);
          modeModule.setupPixi(this.pixiKit);
        } catch {
          try {
            this.pixiKit?.destroy();
            this.pixiApp?.destroy(true, { children: true, texture: true });
          } catch {
            // Safe cleanup
          }
          this.pixiKit = null;
          this.pixiApp = null;
        }
      }
    }

    // Layer 3: Hardware-Instanced WebGL 2 Additive Particle Overlay (ONLY when PixiJS is unavailable,
    // guaranteeing a single active GPU context on the mounted stage)
    if (!hostContext.isPreview && !this.pixiApp) {
      const gpuCanvas = document.createElement("canvas");
      gpuCanvas.className = "live-engine-gpu2d-particles";
      gpuCanvas.style.position = "absolute";
      gpuCanvas.style.inset = "0";
      gpuCanvas.style.width = "100%";
      gpuCanvas.style.height = "100%";
      gpuCanvas.style.pointerEvents = "none";
      containerEl.appendChild(gpuCanvas);
      this.gpuOverlayCanvas = gpuCanvas;
      this.gpuOverlay = new NativeWebGL2ParticleOverlay(gpuCanvas, 2600);
    }

    const rect = containerEl.getBoundingClientRect?.() || { width: 960, height: 540 };
    this.resize(rect.width || 960, rect.height || 540, hostContext.dprCap || 2);

    this.ready = true;
    return true;
  }

  resize(cssWidth, cssHeight, dprCap = 2) {
    const w = Math.max(160, Math.round(cssWidth || 960));
    const h = Math.max(100, Math.round(cssHeight || 540));
    const rawDpr = typeof window !== "undefined" ? window.devicePixelRatio || 1 : 1;
    const dpr = Math.min(dprCap, rawDpr, 2);

    this.stageRenderer?.resize();
    if (this.gpuOverlayCanvas) {
      this.gpuOverlayCanvas.width = Math.round(w * dpr);
      this.gpuOverlayCanvas.height = Math.round(h * dpr);
    }
    if (this.pixiApp?.renderer) {
      this.pixiApp.renderer.resize(w, h);
    }
    this._cssW = w;
    this._cssH = h;
    this.pixiKit?._resize(w, h);
  }

  setRevealCalm(active) {
    this._targetCalm = active ? 1 : 0;
    if (this.stageRenderer) {
      this.stageRenderer.revealCalm = active ? 1 : 0;
    }
  }

  onEvent(ev) {
    if (!this.ready) return;
    if (this.stageRenderer?.modeRenderer?.onEvent) {
      this.stageRenderer.modeRenderer.onEvent(ev, this.stageRenderer);
    }
    if (this.pixiKit && typeof this.modeModule?.onEventPixi === "function") {
      try {
        this.modeModule.onEventPixi(ev, this.pixiKit);
      } catch {
        // Never let a VFX hook break the stage
      }
    } else if (typeof this.modeModule?.onEventGpu2D === "function" && this.gpuOverlay) {
      this.modeModule.onEventGpu2D(ev, this.gpuOverlay);
    } else {
      this.gpuOverlay?.burstNormalized(
        0.28 + Math.random() * 0.44,
        0.32 + Math.random() * 0.36,
        64,
        { colors: [this.modeModule?.primary || "#24d8f2", this.modeModule?.accent || "#fad02c", "#faeed7"] }
      );
    }
  }

  renderFrame(rawDt, snapshot, tension = 0) {
    if (!this.ready || this.disposed) return;
    const dt = clamp(rawDt, 0.001, 0.05);
    this.time += dt;
    this.revealCalm += (this._targetCalm - this.revealCalm) * Math.min(1, dt * 6);

    if (this.stageRenderer) {
      this.stageRenderer.updateSnapshot(snapshot);
      this.stageRenderer.renderSingleFrame(dt);
    }

    if (this.pixiKit) {
      const camera = this.stageRenderer?.lastCamera || null;
      const frozen = (this.stageRenderer?.vfx?.hitStopSec || 0) > 0;
      const stepDt = frozen ? 0 : dt;
      this.pixiKit._frame(stepDt, camera, this.revealCalm);
      if (typeof this.modeModule?.updatePixi === "function") {
        try {
          this.modeModule.updatePixi(this.pixiKit, {
            dt: stepDt,
            time: this.time,
            tension,
            revealCalm: this.revealCalm,
            snapshot,
            modeState: snapshot?.room?.mode_state || {},
            players: snapshot?.players || [],
            stage: this.stageRenderer
          });
        } catch {
          // Never let a VFX hook break the stage
        }
      }
    }

    if (this.gpuOverlay) {
      this._ambientTimer += dt;
      if (this._ambientTimer >= 0.09) {
        this._ambientTimer = 0;
        this.gpuOverlay.burstNormalized(
          0.1 + Math.random() * 0.8,
          0.18 + Math.random() * 0.65,
          4,
          {
            colors: [this.modeModule?.primary || "#24d8f2", this.modeModule?.accent || "#fad02c"],
            speed: 0.14,
            size: 8.5,
            alpha: 0.55,
            maxLife: 1.1
          }
        );
      }
      this.gpuOverlay.stepAndRender(dt, this.revealCalm);
    }
  }

  dispose() {
    if (this.disposed) return;
    this.disposed = true;
    this.ready = false;

    this.stageRenderer?.stop();
    this.stageRenderer = null;

    if (typeof this.modeModule?.disposePixi === "function") {
      try {
        this.modeModule.disposePixi(this.pixiKit);
      } catch {
        // Safe cleanup
      }
    }
    try {
      this.pixiKit?.destroy();
    } catch {
      // Safe cleanup
    }
    this.pixiKit = null;

    if (this.pixiApp) {
      try {
        this.pixiApp.destroy(true, { children: true, texture: true });
      } catch {
        // Safe cleanup
      }
      this.pixiApp = null;
    }

    this.gpuOverlay?.dispose();
    this.gpuOverlay = null;

    if (this.container) {
      this.container.innerHTML = "";
    }
  }
}
