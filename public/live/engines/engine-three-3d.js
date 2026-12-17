// Engine A — 3D WebGPU / WebGL 2 Scene Engine (Three.js r187+ with Automatic Fallback)
// Uses WebGPURenderer when navigator.gpu is supported and healthy, falling back seamlessly to
// Three.js WebGLRenderer (WebGL 2), and finally to Engine E (High-DPI Artistic Canvas 2D) if
// WebGL contexts are unavailable or blocked offline.
// Avoids deprecated Clock, renderAsync, computeAsync, PostProcessing, and PCFSoftShadowMap.
// Strictly ZERO SVGs, ZERO Unicode emojis, and ZERO camera shake on the DOM Readability Plane.

import { Spring1D } from "../live-vfx.js?v=5";
import {
  Instanced3DParticlePool,
  setupCinematic3DEnvironment
} from "./three-kit.js?v=1";
import { clamp } from "../render-kit/palettes.js?v=2";

let _threeModulePromise = null;
let _threeWebGpuPromise = null;

async function loadThreeCore() {
  if (!_threeModulePromise) {
    _threeModulePromise = import("three").catch(() =>
      import("https://cdn.jsdelivr.net/npm/three@0.187.0/build/three.module.js")
    );
  }
  return _threeModulePromise;
}

async function loadThreeWebGpu() {
  if (!_threeWebGpuPromise) {
    _threeWebGpuPromise = import("three/webgpu").catch(() =>
      import("https://cdn.jsdelivr.net/npm/three@0.187.0/build/three.webgpu.js")
    );
  }
  return _threeWebGpuPromise;
}

export class Three3DEngineAdapter {
  constructor() {
    this.id = "ENGINE_A_THREE_3D";
    this.badge = "3D";
    this.container = null;
    this.canvas = null;
    this.THREE = null;
    this.renderer = null;
    this.scene = null;
    this.camera = null;
    this.particles = null;
    this.envLights = null;
    this.modeModule = null;
    this.modeCtx = null;
    this.disposables = [];
    this.disposed = false;
    this.ready = false;
    this.failed = false;

    this.time = 0;
    this.trauma = 0;
    this.hitStopSec = 0;
    this.revealCalm = 0;
    this.zoomSpring = new Spring1D(1, 185, 17);
    this.baseCamPos = [0, 6.5, 16.5];
    this.baseLookAt = [0, 2.4, 0];
    this.dprCap = 2;

    this._onContextLost = (e) => {
      e.preventDefault?.();
      this.failed = true;
      if (typeof this.onFallbackNeeded === "function") {
        this.onFallbackNeeded("webglcontextlost");
      }
    };
  }

  async mount(containerEl, modeModule, hostContext = {}) {
    this.container = containerEl;
    this.modeModule = modeModule;
    this.disposed = false;
    this.dprCap = hostContext.dprCap || 2;

    let THREE = hostContext.injectedThree || null;
    let WebGPURendererCtor = null;

    if (!THREE) {
      const preferWebGpu =
        typeof navigator !== "undefined" &&
        Boolean(navigator.gpu) &&
        hostContext.allowWebGpu !== false;

      if (preferWebGpu) {
        try {
          const gpuMod = await loadThreeWebGpu();
          if (gpuMod?.WebGPURenderer) {
            THREE = gpuMod;
            WebGPURendererCtor = gpuMod.WebGPURenderer;
          }
        } catch {
          // Fall through cleanly to standard Three.js WebGL 2 module
        }
      }
      if (!THREE) {
        THREE = await loadThreeCore();
      }
    }

    if (this.disposed) return false;
    this.THREE = THREE;

    const canvas = document.createElement("canvas");
    canvas.className = "live-theater-canvas live-engine-three-canvas";
    canvas.style.width = "100%";
    canvas.style.height = "100%";
    canvas.style.display = "block";
    canvas.addEventListener("webglcontextlost", this._onContextLost, false);
    this.canvas = canvas;

    let renderer = null;
    if (WebGPURendererCtor) {
      try {
        const gpuRenderer = new WebGPURendererCtor({ canvas, antialias: true, powerPreference: "high-performance" });
        await gpuRenderer.init();
        gpuRenderer.isWebGPURenderer = true;
        renderer = gpuRenderer;
      } catch {
        renderer = null;
      }
    }

    if (!renderer) {
      renderer = new THREE.WebGLRenderer({
        canvas,
        antialias: true,
        alpha: false,
        powerPreference: "high-performance"
      });
    }

    if (this.disposed) {
      renderer.dispose?.();
      return false;
    }

    this.renderer = renderer;
    containerEl.innerHTML = "";
    containerEl.appendChild(canvas);

    this.scene = new THREE.Scene();
    const rect = containerEl.getBoundingClientRect?.() || { width: 960, height: 540 };
    const aspect = Math.max(0.5, (rect.width || 960) / Math.max(1, rect.height || 540));

    const camOpts = modeModule.cameraConfig || {};
    this.baseCamPos = camOpts.position ? [...camOpts.position] : [0, 6.4, 16.2];
    this.baseLookAt = camOpts.lookAt ? [...camOpts.lookAt] : [0, 2.3, 0];

    this.camera = new THREE.PerspectiveCamera(camOpts.fov || 42, aspect, 0.2, 260);
    this.camera.position.set(this.baseCamPos[0], this.baseCamPos[1], this.baseCamPos[2]);
    this.camera.lookAt(this.baseLookAt[0], this.baseLookAt[1], this.baseLookAt[2]);

    this.envLights = setupCinematic3DEnvironment(
      THREE,
      renderer,
      this.scene,
      modeModule.environmentConfig || {},
      this.disposables
    );

    this.particles = new Instanced3DParticlePool(
      THREE,
      this.scene,
      modeModule.particleCapacity || 1800,
      this.disposables
    );

    this.resize(rect.width || 960, rect.height || 540, this.dprCap);

    this.modeCtx = {
      THREE,
      scene: this.scene,
      camera: this.camera,
      renderer: this.renderer,
      lights: this.envLights,
      particles: this.particles,
      disposables: this.disposables,
      audio: hostContext.audio,
      isPreview: Boolean(hostContext.isPreview),
      addTrauma: (amt = 0.45) => {
        this.trauma = Math.min(1, this.trauma + Math.max(0, amt));
      },
      zoomPunch: (amt = 0.055) => {
        this.zoomSpring.impulse(amt * 15);
      },
      triggerHitStop: (ms = 44) => {
        this.hitStopSec = Math.max(this.hitStopSec, Math.min(0.06, ms / 1000));
      }
    };

    if (typeof modeModule.setup3D === "function") {
      modeModule.setup3D(this.modeCtx);
    }

    this.ready = true;
    return true;
  }

  resize(cssWidth, cssHeight, dprCap = 2) {
    if (!this.renderer || !this.camera) return;
    const w = Math.max(160, Math.round(cssWidth || 960));
    const h = Math.max(100, Math.round(cssHeight || 540));
    const rawDpr = typeof window !== "undefined" ? window.devicePixelRatio || 1 : 1;
    const dpr = Math.min(dprCap, rawDpr, 2);
    this.dprCap = dpr;
    this.renderer.setPixelRatio?.(dpr);
    this.renderer.setSize?.(w, h, false);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
  }

  setRevealCalm(active) {
    this._targetCalm = active ? 1 : 0;
  }

  onEvent(ev) {
    if (!this.ready || !this.modeModule) return;
    if (typeof this.modeModule.onEvent3D === "function") {
      this.modeModule.onEvent3D(ev, this.modeCtx);
    } else if (typeof this.modeModule.onEvent === "function") {
      this.modeModule.onEvent(ev, this.modeCtx);
    }
  }

  renderFrame(rawDt, snapshot, tension = 0) {
    if (!this.ready || this.disposed || !this.renderer || !this.scene || !this.camera) return;

    const dtClamped = clamp(rawDt, 0.001, 0.05);
    this.revealCalm += ((this._targetCalm || 0) - this.revealCalm) * Math.min(1, dtClamped * 6);

    if (this.hitStopSec > 0) {
      this.hitStopSec = Math.max(0, this.hitStopSec - dtClamped);
      this.renderer.render(this.scene, this.camera);
      return;
    }

    this.time += dtClamped;
    this.trauma = Math.max(0, this.trauma - dtClamped * 1.65);
    this.zoomSpring.step(dtClamped);

    if (this.envLights?.domeMat?.uniforms?.uTime) {
      this.envLights.domeMat.uniforms.uTime.value = this.time;
    }
    if (this.renderer.toneMappingExposure !== undefined) {
      const baseExp = this.modeModule?.environmentConfig?.exposure ?? 1.18;
      this.renderer.toneMappingExposure = baseExp * (1 - this.revealCalm * 0.22);
    }

    // Subtle breathing orbital sway + trauma shake (applied ONLY to 3D camera, NEVER to DOM UI!)
    const shake = this.trauma * this.trauma * (1 - this.revealCalm * 0.7);
    const sx = (Math.sin(this.time * 53.7) * 0.6 + Math.cos(this.time * 83.1) * 0.4) * 0.48 * shake;
    const sy = (Math.cos(this.time * 61.3) * 0.6 + Math.sin(this.time * 91.7) * 0.4) * 0.36 * shake;
    const swayX = Math.sin(this.time * 0.45) * 0.38;
    const swayY = Math.cos(this.time * 0.32) * 0.14;
    const zoomFactor = 1 / Math.max(0.75, Math.min(1.35, this.zoomSpring.value));

    const [bx, by, bz] = this.baseCamPos;
    const [lx, ly, lz] = this.baseLookAt;
    this.camera.position.set(
      (bx + swayX) * zoomFactor + sx,
      (by + swayY) * zoomFactor + sy,
      bz * zoomFactor
    );
    this.camera.lookAt(lx + sx * 0.35, ly + sy * 0.35, lz);

    if (typeof this.modeModule?.update3D === "function") {
      this.modeModule.update3D({
        ...this.modeCtx,
        dt: dtClamped,
        time: this.time,
        tension,
        revealCalm: this.revealCalm,
        snapshot,
        modeState: snapshot?.room?.mode_state || {},
        room: snapshot?.room || {},
        players: snapshot?.players || []
      });
    }

    this.particles?.step(dtClamped);
    this.renderer.render(this.scene, this.camera);
  }

  dispose() {
    if (this.disposed) return;
    this.disposed = true;
    this.ready = false;

    if (typeof this.modeModule?.dispose3D === "function") {
      try {
        this.modeModule.dispose3D(this.modeCtx);
      } catch {
        // Ignore mode cleanup errors
      }
    }

    if (this.canvas) {
      this.canvas.removeEventListener("webglcontextlost", this._onContextLost, false);
    }

    if (this.scene) {
      this.scene.traverse?.((obj) => {
        if (obj.geometry && typeof obj.geometry.dispose === "function") {
          obj.geometry.dispose();
        }
        if (obj.material) {
          const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
          for (const m of mats) {
            for (const val of Object.values(m)) {
              if (val && typeof val.dispose === "function") val.dispose();
            }
            m.dispose?.();
          }
        }
      });
      this.scene.clear?.();
    }

    for (const d of this.disposables) {
      try {
        d?.dispose?.();
      } catch {
        // Safe cleanup
      }
    }
    this.disposables.length = 0;

    if (this.renderer) {
      try {
        this.renderer.dispose?.();
        this.renderer.forceContextLoss?.();
      } catch {
        // Safe context release
      }
    }

    if (this.canvas && this.canvas.parentNode) {
      this.canvas.parentNode.removeChild(this.canvas);
    }

    this.renderer = null;
    this.scene = null;
    this.camera = null;
    this.particles = null;
    this.canvas = null;
    this.modeCtx = null;
  }
}
