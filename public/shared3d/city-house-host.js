// Centralized Single-Context 3D Lifecycle Manager (CityHouse3DHost)
// Coordinates zero-leak transitions between 3D Main Street (city) and 3D Walk-Around Home Interiors (house)
// inside ONE shared WebGL2/WebGL1 canvas with post-processing, sky IBL, FPS auto-stepdown, and context recovery.
// Zero vector markup, zero emojis.

import * as THREE from "three";
import { EffectComposer } from "three/addons/postprocessing/EffectComposer.js";
import { RenderPass } from "three/addons/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/addons/postprocessing/UnrealBloomPass.js";
import { OutputPass } from "three/addons/postprocessing/OutputPass.js";
import {
  QUALITY_PRESETS,
  resolveQualityPreset,
  subscribeViewportResize,
  TIME_OF_DAY_PRESETS
} from "./compat-3d.js";
import { SHARED_STYLE_UNIFORMS } from "./shaders/atmosphere-shaders.js";
import { ParticleVfxPool } from "./particles/vfx-pool.js";
import { CityHouseAudioEngine } from "./audio/city-house-audio.js";

export class CityHouse3DHost {
  constructor(callbacks = {}) {
    this.callbacks = callbacks;
    this.renderer = null;
    this.composer = null;
    this.renderPass = null;
    this.bloomPass = null;
    this.outputPass = null;
    this.pmrem = null;
    this.envRT = null;

    this.stageEl = null;
    this.canvasEl = null;
    this.uiOverlayEl = null;
    this.transitionCurtainEl = null;
    this.contextBannerEl = null;

    this.audio = new CityHouseAudioEngine();
    this.vfx = null;

    this.activeMode = null; // 'city' | 'house'
    this.activeController = null;
    this.cityControllerFactory = null;
    this.houseControllerFactory = null;

    this.qualitySelection = "auto";
    this.qualityPreset = resolveQualityPreset("auto");
    this.currentDprCap = this.qualityPreset.maxDpr;
    this.timeOfDay = "morning";

    this._rafId = null;
    this._paused = true;
    this._contextLost = false;
    this._lastFrameMs = 0;
    this._elapsedTime = 0;
    this._fpsFrames = 0;
    this._fpsAccum = 0;
    this._lowFpsStreaks = 0;
    this._unsubViewport = null;

    this._boundLoop = this._loop.bind(this);
    this._boundVisChange = this._onVisibilityChange.bind(this);
    this._boundContextLost = this._onContextLost.bind(this);
    this._boundContextRestored = this._onContextRestored.bind(this);
  }

  registerControllers({ createCityController, createHouseController }) {
    this.cityControllerFactory = createCityController;
    this.houseControllerFactory = createHouseController;
  }

  _ensureDomAndRenderer() {
    if (this.stageEl && this.renderer) return true;

    this.stageEl = document.createElement("div");
    this.stageEl.className = "ch3d-host-stage";
    this.stageEl.dataset.uiTheme = TIME_OF_DAY_PRESETS[this.timeOfDay]?.uiTheme || "day";

    this.canvasEl = document.createElement("canvas");
    this.canvasEl.className = "ch3d-webgl-canvas";
    this.canvasEl.addEventListener("webglcontextlost", this._boundContextLost, false);
    this.canvasEl.addEventListener("webglcontextrestored", this._boundContextRestored, false);

    this.uiOverlayEl = document.createElement("div");
    this.uiOverlayEl.className = "ch3d-ui-plane";

    this.transitionCurtainEl = document.createElement("div");
    this.transitionCurtainEl.className = "ch3d-door-curtain";

    this.contextBannerEl = document.createElement("div");
    this.contextBannerEl.className = "ch3d-context-banner hidden";
    this.contextBannerEl.textContent = "Restoring 3D graphics context...";

    this.stageEl.append(this.canvasEl, this.uiOverlayEl, this.transitionCurtainEl, this.contextBannerEl);
    this.stageEl.addEventListener("pointerdown", () => this.audio.unlock(), { passive: true });

    try {
      this.renderer = new THREE.WebGLRenderer({
        canvas: this.canvasEl,
        antialias: this.qualityPreset.id !== "legacy_ipad",
        powerPreference: "high-performance",
        alpha: false,
        stencil: false
      });
    } catch (_) {
      return false;
    }

    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = TIME_OF_DAY_PRESETS[this.timeOfDay].exposure;
    this.renderer.shadowMap.enabled = Boolean(this.qualityPreset.shadows);
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    this.pmrem = new THREE.PMREMGenerator(this.renderer);
    this.vfx = new ParticleVfxPool(1800);
    this.vfx.setActiveLimit(this.qualityPreset.maxParticles);

    document.addEventListener("visibilitychange", this._boundVisChange);
    this._unsubViewport = subscribeViewportResize(() => this.resize());
    return true;
  }

  _rebuildPostPipeline(scene, camera, w, h) {
    if (this.composer) {
      this.composer.dispose();
      this.composer = null;
      this.renderPass = null;
      this.bloomPass = null;
      this.outputPass = null;
    }
    if (!this.renderer || !scene || !camera || !this.qualityPreset.bloom) return;

    const isWebGL2 = Boolean(this.renderer.capabilities?.isWebGL2);
    if (!isWebGL2) return;

    this.composer = new EffectComposer(this.renderer);
    this.composer.setPixelRatio(this._computeEffectiveDpr());
    this.composer.setSize(w, h);

    this.renderPass = new RenderPass(scene, camera);
    this.bloomPass = new UnrealBloomPass(
      new THREE.Vector2(Math.max(1, w), Math.max(1, h)),
      this.qualityPreset.bloomStrength,
      0.38,
      0.86
    );
    this.outputPass = new OutputPass();

    this.composer.addPass(this.renderPass);
    this.composer.addPass(this.bloomPass);
    this.composer.addPass(this.outputPass);
  }

  _bakeSkyEnvironment(scene) {
    if (!this.pmrem || !this.renderer || !scene) return;
    const preset = TIME_OF_DAY_PRESETS[this.timeOfDay] || TIME_OF_DAY_PRESETS.morning;
    const envScene = new THREE.Scene();
    const skyMat = new THREE.MeshBasicMaterial({ color: preset.hemiSky, side: THREE.BackSide });
    const dome = new THREE.Mesh(new THREE.SphereGeometry(20, 16, 12), skyMat);
    const groundMat = new THREE.MeshBasicMaterial({ color: preset.hemiGround, side: THREE.DoubleSide });
    const floor = new THREE.Mesh(new THREE.CircleGeometry(20, 16), groundMat);
    floor.rotation.x = -Math.PI * 0.5;
    floor.position.y = -2;
    envScene.add(dome, floor);

    const nextRT = this.pmrem.fromScene(envScene, 0.04);
    if (this.envRT) this.envRT.dispose();
    this.envRT = nextRT;
    scene.environment = this.envRT.texture;

    dome.geometry.dispose();
    skyMat.dispose();
    floor.geometry.dispose();
    groundMat.dispose();
  }

  _computeEffectiveDpr() {
    const native = typeof window !== "undefined" ? window.devicePixelRatio || 1 : 1;
    return Math.min(native, this.currentDprCap, 2.0);
  }

  setQuality(qualityId = "auto") {
    this.qualitySelection = qualityId;
    this.qualityPreset = resolveQualityPreset(qualityId);
    this.currentDprCap = this.qualityPreset.maxDpr;
    this._lowFpsStreaks = 0;

    if (this.renderer) {
      this.renderer.shadowMap.enabled = Boolean(this.qualityPreset.shadows);
      if (this.vfx) this.vfx.setActiveLimit(this.qualityPreset.maxParticles);
      this.resize();
      if (this.activeController) {
        this._rebuildPostPipeline(
          this.activeController.scene,
          this.activeController.camera,
          this._width || 800,
          this._height || 520
        );
        if (typeof this.activeController.onQualityChanged === "function") {
          this.activeController.onQualityChanged(this.qualityPreset);
        }
      }
    }
  }

  setTimeOfDay(presetKey = "morning") {
    if (!TIME_OF_DAY_PRESETS[presetKey]) return;
    this.timeOfDay = presetKey;
    const preset = TIME_OF_DAY_PRESETS[presetKey];
    if (this.stageEl) this.stageEl.dataset.uiTheme = preset.uiTheme;
    if (this.renderer) this.renderer.toneMappingExposure = preset.exposure;
    SHARED_STYLE_UNIFORMS.uLampGlow.value = preset.lampGlow;
    SHARED_STYLE_UNIFORMS.uWindowGlow.value = preset.windowGlow;

    if (this.activeController) {
      this._bakeSkyEnvironment(this.activeController.scene);
      if (typeof this.activeController.onTimeOfDayChanged === "function") {
        this.activeController.onTimeOfDayChanged(presetKey, preset);
      }
    }
    this.audio.setAmbientLoop(this.activeMode === "city" ? "street" : "house", presetKey);
  }

  async mount(containerEl, mode = "city", options = {}) {
    if (!containerEl) return;
    const ok = this._ensureDomAndRenderer();
    if (!ok) {
      containerEl.innerHTML = `<div class="ch3d-fallback-notice">3D Graphics could not be started on this browser. Please refresh Safari and close extra background tabs.</div>`;
      return;
    }

    const isDoorwaySwitch = this.activeMode && this.activeMode !== mode && options.doorTransition;
    if (isDoorwaySwitch && this.transitionCurtainEl) {
      this.transitionCurtainEl.classList.add("is-closing");
      this.audio.playDoorTransition(mode === "house");
      await new Promise((r) => setTimeout(r, 180));
    }

    // Reparent the single shared stage element into the active view container
    if (this.stageEl.parentNode !== containerEl) {
      containerEl.innerHTML = "";
      containerEl.appendChild(this.stageEl);
    }

    // Tear down inactive controller cleanly so zero geometries/timers/DOM nodes leak
    if (this.activeController) {
      if (this.vfx && this.vfx.points.parent) {
        this.vfx.points.parent.remove(this.vfx.points);
      }
      this.vfx.clearAll();
      this.activeController.dispose();
      this.activeController = null;
    }
    this.uiOverlayEl.innerHTML = "";
    this.activeMode = mode;

    const factory = mode === "house" ? this.houseControllerFactory : this.cityControllerFactory;
    if (typeof factory === "function") {
      this.activeController = factory({
        host: this,
        uiRoot: this.uiOverlayEl,
        audio: this.audio,
        vfx: this.vfx,
        qualityPreset: this.qualityPreset,
        timeOfDay: this.timeOfDay,
        callbacks: this.callbacks
      });
      if (this.activeController.scene && this.vfx) {
        this.activeController.scene.add(this.vfx.points);
        this._bakeSkyEnvironment(this.activeController.scene);
      }
    }

    this.resize();
    if (this.activeController) {
      this._rebuildPostPipeline(
        this.activeController.scene,
        this.activeController.camera,
        this._width || 800,
        this._height || 520
      );
      await this.activeController.mount(options);
    }

    this.audio.setAmbientLoop(mode === "city" ? "street" : "house", this.timeOfDay);
    this.resume();

    if (this.transitionCurtainEl) {
      requestAnimationFrame(() => {
        this.transitionCurtainEl.classList.remove("is-closing");
      });
    }
  }

  resize() {
    if (!this.stageEl || !this.renderer) return;
    const rect = this.stageEl.getBoundingClientRect();
    const w = Math.max(320, Math.floor(rect.width || 920));
    const h = Math.max(420, Math.floor(rect.height || 580));
    this._width = w;
    this._height = h;

    const dpr = this._computeEffectiveDpr();
    this.renderer.setPixelRatio(dpr);
    this.renderer.setSize(w, h, false);

    if (this.composer) {
      this.composer.setPixelRatio(dpr);
      this.composer.setSize(w, h);
    }
    if (this.activeController && typeof this.activeController.resize === "function") {
      this.activeController.resize(w, h);
    }
  }

  resume() {
    if (!this._paused) return;
    if (typeof document !== "undefined" && document.hidden) return;
    this._paused = false;
    this._lastFrameMs = typeof performance !== "undefined" ? performance.now() : Date.now();
    if (this._rafId === null) {
      this._rafId = requestAnimationFrame(this._boundLoop);
    }
  }

  pause() {
    this._paused = true;
    if (this._rafId !== null) {
      cancelAnimationFrame(this._rafId);
      this._rafId = null;
    }
    this.audio.pause();
  }

  unmountView() {
    this.pause();
    if (this.activeController) {
      if (this.vfx && this.vfx.points.parent) {
        this.vfx.points.parent.remove(this.vfx.points);
      }
      this.vfx.clearAll();
      this.activeController.dispose();
      this.activeController = null;
    }
    if (this.uiOverlayEl) this.uiOverlayEl.innerHTML = "";
    this.activeMode = null;
  }

  _onVisibilityChange() {
    if (typeof document === "undefined") return;
    if (document.hidden) {
      this.pause();
    } else if (this.activeController) {
      this.resume();
    }
  }

  _onContextLost(event) {
    event.preventDefault();
    this._contextLost = true;
    this.pause();
    if (this.contextBannerEl) this.contextBannerEl.classList.remove("hidden");
  }

  _onContextRestored() {
    this._contextLost = false;
    if (this.contextBannerEl) this.contextBannerEl.classList.add("hidden");
    if (this.activeController) {
      this._bakeSkyEnvironment(this.activeController.scene);
      this.resize();
      this.resume();
    }
  }

  _monitorFramePacing(dt) {
    if (this.qualitySelection !== "auto") return;
    this._fpsFrames += 1;
    this._fpsAccum += dt;
    if (this._fpsAccum < 1.2) return;

    const avgFps = this._fpsFrames / this._fpsAccum;
    this._fpsFrames = 0;
    this._fpsAccum = 0;

    if (avgFps < 42 && this.currentDprCap > 1.25) {
      this._lowFpsStreaks += 1;
      if (this._lowFpsStreaks >= 2) {
        this._lowFpsStreaks = 0;
        this.currentDprCap = this.currentDprCap > 1.55 ? 1.5 : 1.25;
        this.resize();
      }
    } else {
      this._lowFpsStreaks = 0;
    }
  }

  _loop(nowMs) {
    if (this._paused || this._contextLost) {
      this._rafId = null;
      return;
    }
    this._rafId = requestAnimationFrame(this._boundLoop);

    const rawDt = Math.max(0.001, (nowMs - this._lastFrameMs) / 1000);
    this._lastFrameMs = nowMs;
    const dt = Math.min(0.05, rawDt);
    this._elapsedTime += dt;
    SHARED_STYLE_UNIFORMS.uTime.value = this._elapsedTime;

    this._monitorFramePacing(rawDt);

    const ctrl = this.activeController;
    if (!ctrl || !ctrl.scene || !ctrl.camera) return;

    ctrl.update(dt, this._elapsedTime);

    if (this.composer && this.renderPass) {
      this.renderPass.scene = ctrl.scene;
      this.renderPass.camera = ctrl.camera;
      this.composer.render(dt);
    } else if (this.renderer) {
      this.renderer.render(ctrl.scene, ctrl.camera);
    }
  }

  dispose() {
    this.unmountView();
    document.removeEventListener("visibilitychange", this._boundVisChange);
    if (this._unsubViewport) {
      this._unsubViewport();
      this._unsubViewport = null;
    }
    if (this.canvasEl) {
      this.canvasEl.removeEventListener("webglcontextlost", this._boundContextLost);
      this.canvasEl.removeEventListener("webglcontextrestored", this._boundContextRestored);
    }
    if (this.composer) {
      this.composer.dispose();
      this.composer = null;
    }
    if (this.envRT) {
      this.envRT.dispose();
      this.envRT = null;
    }
    if (this.pmrem) {
      this.pmrem.dispose();
      this.pmrem = null;
    }
    if (this.vfx) {
      this.vfx.dispose();
      this.vfx = null;
    }
    if (this.renderer) {
      this.renderer.dispose();
      this.renderer = null;
    }
    this.audio.dispose();
    if (this.stageEl && this.stageEl.parentNode) {
      this.stageEl.parentNode.removeChild(this.stageEl);
    }
    this.stageEl = null;
  }
}
