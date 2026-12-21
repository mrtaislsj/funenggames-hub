// MultiRenderHost — Centralized Lifecycle Manager for All 6 Browser Rendering Engines
// Coordinates clean `mount`, `resize`, `updateSnapshot`, `renderSingleFrame`, `pause`, `resume`,
// and `dispose` across:
//   - ENGINE_A_THREE_3D      (Three.js r187+ WebGPU / WebGL 2 3D Scene Engine)
//   - ENGINE_B_PIXI_GPU2D    (PixiJS v8 + Native WebGL 2 2,600-Particle GPU Batcher)
//   - ENGINE_C_WEBGL2_SHADER (Custom Raw WebGL 2 GLSL ES 3.00 Volumetric Optical Engine)
//   - ENGINE_D_PIXEL_HD2D    (HD-2D 32-Bit Integer Pixel Buffer)
//   - ENGINE_E_CANVAS_ART    (High-DPI Artistic & Procedural Vector-Free Canvas 2D)
//   - ENGINE_F_CSS3D_HYBRID  (Hardware-Accelerated CSS 3D Hybrid + Canvas VFX Overlay)
// Guarantees at most ONE active WebGL/WebGPU context on the mounted stage, automatic fallback
// chains (`WebGPU -> WebGL2 -> Canvas2D`), dynamic FPS-aware DPR step-down (`2.0 -> 1.5`),
// `document.hidden` auto-pause, and a stationary DOM Classroom Readability Plane above the canvas.

import { Three3DEngineAdapter } from "./engine-three-3d.js?v=1";
import { PixiGpu2DEngineAdapter } from "./engine-pixi-gpu2d.js?v=2";
import { WebGL2ShaderEngineAdapter } from "./engine-webgl-shader.js?v=2";
import { PixelHd2dEngineAdapter } from "./engine-pixel-hd2d.js?v=2";
import { ArtisticCanvas2DEngineAdapter } from "./engine-canvas-art.js?v=2";
import { Css3DHybridEngineAdapter } from "./engine-css3d-hybrid.js?v=2";
import { ClassroomReadabilityPlane } from "./readability-plane.js?v=5";
import { clamp } from "../render-kit/palettes.js?v=2";

export const ENGINE_IDS = Object.freeze({
  THREE_3D: "ENGINE_A_THREE_3D",
  PIXI_GPU2D: "ENGINE_B_PIXI_GPU2D",
  WEBGL2_SHADER: "ENGINE_C_WEBGL2_SHADER",
  PIXEL_HD2D: "ENGINE_D_PIXEL_HD2D",
  CANVAS_ART: "ENGINE_E_CANVAS_ART",
  CSS3D_HYBRID: "ENGINE_F_CSS3D_HYBRID"
});

export const ENGINE_BADGES = Object.freeze({
  ENGINE_A_THREE_3D: "3D",
  ENGINE_B_PIXI_GPU2D: "GPU 2D",
  ENGINE_C_WEBGL2_SHADER: "GLSL",
  ENGINE_D_PIXEL_HD2D: "HD-2D",
  ENGINE_E_CANVAS_ART: "ART 2D",
  ENGINE_F_CSS3D_HYBRID: "CSS 3D"
});

function instantiateAdapter(engineId) {
  switch (engineId) {
    case ENGINE_IDS.THREE_3D:
      return new Three3DEngineAdapter();
    case ENGINE_IDS.PIXI_GPU2D:
      return new PixiGpu2DEngineAdapter();
    case ENGINE_IDS.WEBGL2_SHADER:
      return new WebGL2ShaderEngineAdapter();
    case ENGINE_IDS.PIXEL_HD2D:
      return new PixelHd2dEngineAdapter();
    case ENGINE_IDS.CSS3D_HYBRID:
      return new Css3DHybridEngineAdapter();
    case ENGINE_IDS.CANVAS_ART:
    default:
      return new ArtisticCanvas2DEngineAdapter();
  }
}

export class MultiRenderHost {
  constructor(containerEl = null, { audio = null, aspect = "16:9", isPreview = false, beatLoop = false } = {}) {
    this.container = containerEl;
    this.sceneMountEl = null;
    this.audio = audio;
    this.aspect = aspect === "4:3" ? "4:3" : "16:9";
    this.isPreview = Boolean(isPreview);

    this.modeRegistry = new Map();
    this.modeLoaders = new Map();
    this.modeId = "";
    this.activeModule = null;
    this.activeAdapter = null;
    this.activeEngineId = "";
    this.readabilityPlane = this.isPreview ? null : new ClassroomReadabilityPlane();

    this.snapshot = null;
    this.lastEventSeq = 0;
    // Beat 1 Calm Read: near-freeze motion + calm VFX while the class reads the question.
    // Opt-in (LIVE host only) so other MultiRenderHost users such as Multiplayer Mode B are untouched.
    this.beatLoop = Boolean(beatLoop);
    this.readingCalm = false;
    // Beat 2 events are buffered during the question and released together at Beat 3.
    this._beatBuffer = [];
    this.running = false;
    this.paused = false;
    this.rafId = 0;
    this.lastTs = 0;
    this.dprCap = this.isPreview ? 1.5 : 2.0;
    this._fpsEMA = 60;
    this._mountToken = 0;
    this._resizeObserver = null;

    this._onRafBound = (now) => this._onRaf(now);
    this._onWindowResize = () => this.resize();
    this._onVisibilityChange = () => {
      if (!this.running || this.paused) return;
      if (typeof document !== "undefined" && document.hidden) {
        if (this.rafId) {
          cancelAnimationFrame(this.rafId);
          this.rafId = 0;
        }
      } else if (!this.rafId) {
        this.lastTs = typeof performance !== "undefined" ? performance.now() : Date.now();
        this.rafId = requestAnimationFrame(this._onRafBound);
      }
    };

    if (containerEl) {
      this.attachContainer(containerEl);
    }
  }

  attachContainer(containerEl) {
    if (!containerEl || this.container === containerEl && this.sceneMountEl) return;
    this._teardownActiveAdapter();
    this.readabilityPlane?.dispose();
    this.container = containerEl;
    containerEl.innerHTML = "";

    const sceneMount = document.createElement("div");
    sceneMount.className = "live-multirender-scene-layer";
    sceneMount.style.position = "absolute";
    sceneMount.style.inset = "0";
    sceneMount.style.width = "100%";
    sceneMount.style.height = "100%";
    sceneMount.style.overflow = "hidden";
    sceneMount.style.zIndex = "1";
    containerEl.appendChild(sceneMount);
    this.sceneMountEl = sceneMount;

    if (this.readabilityPlane) {
      this.readabilityPlane.mount(containerEl, this.activeModule?.readabilitySurface || "dark-frosted");
    }

    if (this.modeId) {
      const target = this.modeId;
      this.modeId = "";
      this.setMode(target);
    }
  }

  registerMode(id, moduleOrFactory) {
    if (!id || !moduleOrFactory) return;
    if (typeof moduleOrFactory === "function") {
      this.modeLoaders.set(id, moduleOrFactory);
    } else {
      this.modeRegistry.set(id, moduleOrFactory);
    }
  }

  registerModes(modeMap) {
    if (!modeMap) return;
    for (const [id, val] of Object.entries(modeMap)) {
      this.registerMode(id, val);
    }
  }

  async _resolveModeModule(modeId) {
    if (this.modeRegistry.has(modeId)) {
      return this.modeRegistry.get(modeId);
    }
    const loader = this.modeLoaders.get(modeId);
    if (typeof loader === "function") {
      const loaded = await loader();
      const mod = loaded?.default || (typeof loaded?.createMode === "function" ? loaded.createMode() : loaded);
      if (mod) {
        this.modeRegistry.set(modeId, mod);
        return mod;
      }
    }
    return this.modeRegistry.get("classic") || null;
  }

  async setMode(nextModeId, opts = {}) {
    const targetId = String(nextModeId || "classic");
    if (targetId === this.modeId && this.activeAdapter && !opts.forceRemount) {
      return true;
    }

    const myToken = ++this._mountToken;
    this._teardownActiveAdapter();
    if (!this.isPreview) {
      this.audio?.stopStemLoop?.();
      this.audio?.cancelPendingCues?.();
    }

    this.modeId = targetId;
    this.lastEventSeq = 0;
    this._beatBuffer = [];

    const mod = await this._resolveModeModule(targetId);
    if (myToken !== this._mountToken || !mod || !this.sceneMountEl) return false;

    this.activeModule = mod;
    this.readabilityPlane?.setSurface(mod.readabilitySurface || "dark-frosted");

    // Previews ALWAYS run lightweight Canvas 2D (Engine D for pixel, Engine E for non-pixel)
    // so selector grids NEVER allocate multiple WebGL contexts on school iPads!
    let requestedEngine = mod.engine || ENGINE_IDS.CANVAS_ART;
    if (this.isPreview) {
      requestedEngine =
        requestedEngine === ENGINE_IDS.PIXEL_HD2D || mod.pipeline === "PIXEL_HD2D"
          ? ENGINE_IDS.PIXEL_HD2D
          : ENGINE_IDS.CANVAS_ART;
    } else if (opts.forceFallback) {
      requestedEngine = mod.fallbackEngine || ENGINE_IDS.CANVAS_ART;
    }

    let adapter = instantiateAdapter(requestedEngine);
    adapter.onFallbackNeeded = () => {
      if (myToken === this._mountToken && !this.isPreview) {
        this.setMode(targetId, { forceRemount: true, forceFallback: true });
      }
    };

    let mountedOk = false;
    try {
      mountedOk = await adapter.mount(this.sceneMountEl, mod, {
        audio: this.audio,
        aspect: this.aspect,
        isPreview: this.isPreview,
        dprCap: this.dprCap,
        injectedThree: opts.injectedThree || null
      });
    } catch {
      mountedOk = false;
    }

    if (myToken !== this._mountToken) {
      adapter.dispose?.();
      return false;
    }

    // Automatic Fallback Chain: WebGPU/WebGL2/Three/Pixi -> Mode's Fallback Engine (Canvas 2D)
    if (!mountedOk) {
      adapter.dispose?.();
      const fbEngine = mod.fallbackEngine || ENGINE_IDS.CANVAS_ART;
      adapter = instantiateAdapter(fbEngine);
      try {
        mountedOk = await adapter.mount(this.sceneMountEl, mod, {
          audio: this.audio,
          aspect: this.aspect,
          isPreview: this.isPreview,
          dprCap: this.dprCap
        });
      } catch {
        mountedOk = false;
      }
    }

    if (!mountedOk || myToken !== this._mountToken) {
      adapter.dispose?.();
      return false;
    }

    this.activeAdapter = adapter;
    this.activeEngineId = adapter.id;
    if (this.container) {
      this.container.dataset.activeEngine = adapter.id;
      this.container.dataset.engineBadge = adapter.badge || "";
    }

    if (this.snapshot) {
      this.readabilityPlane?.update(this.snapshot, mod);
    }
    return true;
  }

  setAspect(nextAspect) {
    const norm = nextAspect === "4:3" ? "4:3" : "16:9";
    if (this.aspect === norm) return;
    this.aspect = norm;
    if (this.activeAdapter?.stageRenderer) {
      this.activeAdapter.stageRenderer.setAspect(norm);
    }
    this.resize();
  }

  updateSnapshot(snapshot) {
    this.snapshot = snapshot;
    const nextMode = snapshot?.room?.game_mode;
    if (nextMode && nextMode !== this.modeId) {
      this.setMode(nextMode);
    }

    const phase = snapshot?.room?.phase || "question";
    const isCalmReveal = phase === "reveal" || phase === "leaderboard" || phase === "podium";
    this.setReadingCalm(phase === "question");
    this.activeAdapter?.setRevealCalm?.(isCalmReveal || this.readingCalm);

    const events = snapshot?.room?.mode_state?.events;
    if (Array.isArray(events) && events.length > 0 && this.activeAdapter) {
      if (this.lastEventSeq === 0) {
        const nowServer = Number(snapshot?.server_now_ms) || Date.now();
        for (const ev of events) {
          if (nowServer - (Number(ev.ts) || 0) <= 1800) {
            this._dispatchEvent(ev);
          }
          this.lastEventSeq = Math.max(this.lastEventSeq, Number(ev.seq) || 0);
        }
      } else {
        for (const ev of events) {
          const seq = Number(ev.seq) || 0;
          if (seq > this.lastEventSeq) {
            this.lastEventSeq = seq;
            this._dispatchEvent(ev);
          }
        }
      }
    }
    if (!this.readingCalm && this._beatBuffer.length) {
      this._flushBeatBuffer();
    }

    if (this.activeModule) {
      this.readabilityPlane?.update(snapshot, this.activeModule);
    }
  }

  setReadingCalm(isReading) {
    this.readingCalm = Boolean(isReading) && !this.isPreview && this.beatLoop;
  }

  _dispatchEvent(ev) {
    const t = String(ev?.type || "");
    if (this.readingCalm && (t === "beat2_toy" || t === "beat2_recovery")) {
      if (this._beatBuffer.length < 60) this._beatBuffer.push(ev);
      return;
    }
    this.activeAdapter?.onEvent?.(ev);
  }

  // Beat 3 Simultaneous Climax: release every buffered Beat 2 action in the same instant.
  _flushBeatBuffer() {
    const batch = this._beatBuffer.splice(0, this._beatBuffer.length);
    for (const ev of batch) {
      this.activeAdapter?.onEvent?.({ ...ev, climax: true });
    }
  }

  _computeTension() {
    const snap = this.snapshot;
    if (!snap?.room) return 0;
    let tension = 0;
    const bp = Number(snap.room?.mode_state?.boss_phase) || 1;
    if (bp >= 3) tension = 0.75;
    else if (bp === 2) tension = 0.35;

    if (snap.room.phase === "question" && snap.item?.time_limit > 0) {
      const elapsed = Math.max(
        0,
        ((Number(snap.server_now_ms) || Date.now()) - (Number(snap.room.phase_started_ms) || 0)) / 1000
      );
      const rem = Math.max(0, Number(snap.item.time_limit) - elapsed);
      if (rem <= 5) {
        tension = Math.max(tension, (5 - rem) / 5);
      }
    }
    return clamp(tension, 0, 1);
  }

  resize() {
    if (!this.container || !this.activeAdapter) return;
    const rect = this.container.getBoundingClientRect?.() || { width: 960, height: 540 };
    this.activeAdapter.resize?.(rect.width || 960, rect.height || 540, this.dprCap);
  }

  start() {
    if (this.running) return;
    this.running = true;
    this.paused = false;
    this.resize();
    if (!this.isPreview && typeof ResizeObserver === "function" && this.container) {
      this._resizeObserver = new ResizeObserver(() => this.resize());
      this._resizeObserver.observe(this.container);
    }
    if (typeof window !== "undefined") {
      window.addEventListener("resize", this._onWindowResize);
    }
    if (typeof document !== "undefined") {
      document.addEventListener("visibilitychange", this._onVisibilityChange);
    }
    this.lastTs = typeof performance !== "undefined" ? performance.now() : Date.now();
    if (typeof document === "undefined" || !document.hidden) {
      this.rafId = requestAnimationFrame(this._onRafBound);
    }
  }

  pause() {
    this.paused = true;
    if (this.rafId) {
      cancelAnimationFrame(this.rafId);
      this.rafId = 0;
    }
  }

  resume() {
    if (!this.running || !this.paused) return;
    this.paused = false;
    this.lastTs = typeof performance !== "undefined" ? performance.now() : Date.now();
    if (!this.rafId && (typeof document === "undefined" || !document.hidden)) {
      this.rafId = requestAnimationFrame(this._onRafBound);
    }
  }

  _onRaf(now) {
    if (!this.running || this.paused) return;
    if (typeof document !== "undefined" && document.hidden) {
      this.rafId = 0;
      return;
    }
    const rawDt = clamp((now - this.lastTs) / 1000, 0.001, 0.05);
    this.lastTs = now;

    // Dynamic FPS monitor: step down DPR from 2.0 to 1.5 if sustained FPS dips below 45 on older iPads
    const instFps = 1 / Math.max(0.004, rawDt);
    this._fpsEMA = this._fpsEMA * 0.92 + instFps * 0.08;
    if (!this.isPreview && this._fpsEMA < 44 && this.dprCap > 1.5) {
      this.dprCap = 1.5;
      this.resize();
    }

    this.renderSingleFrame(rawDt);
    this.rafId = requestAnimationFrame(this._onRafBound);
  }

  renderSingleFrame(rawDt = 0.016) {
    if (!this.activeAdapter) return;
    const dt = clamp(rawDt, 0.001, 0.05) * (this.readingCalm ? 0.15 : 1);
    this.activeAdapter.renderFrame(Math.max(0.001, dt), this.snapshot, this.readingCalm ? 0 : this._computeTension());
  }

  _teardownActiveAdapter() {
    if (this.activeAdapter) {
      try {
        this.activeAdapter.dispose?.();
      } catch {
        // Ensure cleanup never throws
      }
      this.activeAdapter = null;
      this.activeEngineId = "";
    }
  }

  stop() {
    this.running = false;
    this.paused = false;
    if (this.rafId) {
      cancelAnimationFrame(this.rafId);
      this.rafId = 0;
    }
    if (this._resizeObserver) {
      this._resizeObserver.disconnect();
      this._resizeObserver = null;
    }
    if (typeof window !== "undefined") {
      window.removeEventListener("resize", this._onWindowResize);
    }
    if (typeof document !== "undefined") {
      document.removeEventListener("visibilitychange", this._onVisibilityChange);
    }
    if (!this.isPreview) {
      this.audio?.stopStemLoop?.();
      this.audio?.cancelPendingCues?.();
    }
    this._teardownActiveAdapter();
  }

  dispose() {
    this._mountToken += 1;
    this.stop();
    this.readabilityPlane?.dispose();
    if (this.container) {
      this.container.innerHTML = "";
    }
    this.sceneMountEl = null;
  }
}
