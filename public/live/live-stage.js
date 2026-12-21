// Pixel32Engine (StageRenderer) — Shared HD-2D 10-Layer 32-Bit Pixel-Art Rendering Pipeline
// Crisp Integer Internal Buffers: 480x270 (16:9 Projector), 480x360 (4:3 iPad/Mode B), 160x90 (Live Card Preview).
// Mandatory 10-Layer Stack: L0 Bayer Dome, L1 Far Horizon, L2 Mid-Far Parallax, L3 Volumetric Light/Weather,
// L4 Living BG Details, L5 Tiled Arena, L6 Scanline-Rippled Reflections & Shadows, L7 Multi-Frame Pixel Actors,
// L8 Foreground Framing Silhouettes, L9 Subtractive Ambient Lightmap + Additive Bloom + Chromatic Post-FX.
// Strictly ZERO Unicode emojis, ZERO SVG elements, and ZERO pure #000000 / #FFFFFF lazy shading.

import { VFXEngine } from "./live-vfx.js?v=5";
import {
  BIOME_PALETTES,
  drawBayerBackdrop,
  drawBayerLightCone,
  drawDitheredShadow,
  drawPainterlyGrainOverlay,
  drawPixelCallout,
  drawPixelSprite,
  fillTiledRect,
  prebakeAllPixelSprites
} from "./live-pixel-atlas.js?v=4";
import {
  PIPELINE_IDS,
  RENDER_PIPELINES,
  applyPipelineSurfaceOverlay,
  drawNativePipelineAvatar,
  drawNativePipelineBar,
  drawNativePipelineDome,
  drawNativePipelineForeground,
  resolvePipeline
} from "./render-kit/pipelines.js?v=1";
import { hexAlpha, lerpHex } from "./render-kit/palettes.js?v=2";
import {
  drawCutPaperLayer,
  drawGouacheCluster,
  drawSmoothVolumetricCone,
  drawTexturedBevelPanel,
  prebakeRenderKitTextures,
  traceRoundRect
} from "./render-kit/textures.js?v=1";

export {
  PIPELINE_IDS,
  RENDER_PIPELINES,
  drawBayerBackdrop,
  drawCutPaperLayer,
  drawGouacheCluster,
  drawNativePipelineDome,
  drawSmoothVolumetricCone,
  drawTexturedBevelPanel,
  hexAlpha,
  lerpHex,
  resolvePipeline,
  traceRoundRect
};

export const PIXEL16_W = 480;
export const PIXEL16_H = 270;
export const PIXEL32_W = 480;
export const PIXEL32_H = 360;
export const PREVIEW_W = 160;
export const PREVIEW_H = 90;

// Virtual stage aliases (480x270 32-bit integer coordinate grid)
export const STAGE_W = PIXEL16_W;
export const STAGE_H = PIXEL16_H;

export const ART_STYLE_META = Object.freeze({
  PIXEL_HD2D: RENDER_PIPELINES.PIXEL_HD2D,
  PAINTERLY_STORYBOOK: RENDER_PIPELINES.PAINTERLY_STORYBOOK,
  PAPERCRAFT_SHADOWTHEATER: RENDER_PIPELINES.PAPERCRAFT_SHADOWTHEATER,
  BRUSHED_TACTILE_DIORAMA: RENDER_PIPELINES.BRUSHED_TACTILE_DIORAMA,
  CINEMATIC_NOIR_VOLUMETRIC: RENDER_PIPELINES.CINEMATIC_NOIR_VOLUMETRIC,
  NEON_HYPER_ARCADE: RENDER_PIPELINES.NEON_HYPER_ARCADE,
  pixel32: RENDER_PIPELINES.PIXEL_HD2D,
  neon_volumetric: RENDER_PIPELINES.NEON_HYPER_ARCADE,
  painted_epic: RENDER_PIPELINES.PAINTERLY_STORYBOOK,
  tactile_studio: RENDER_PIPELINES.BRUSHED_TACTILE_DIORAMA
});

function createBuffer(w, h, alpha = true) {
  const cvs = document.createElement("canvas");
  cvs.width = w;
  cvs.height = h;
  const ctx = cvs.getContext("2d", { alpha });
  if (ctx) ctx.imageSmoothingEnabled = false;
  return { cvs, ctx };
}

export class StageRenderer {
  constructor(
    canvas,
    {
      audio = null,
      aspect = "16:9",
      isPreview = false,
      suppressHudText = false,
      transparentBackdrop = false
    } = {}
  ) {
    this.canvas = canvas;
    this.transparentBackdrop = Boolean(transparentBackdrop);
    this.suppressHudText = Boolean(suppressHudText);
    this.revealCalm = 0;
    this.latestHudOverlayItems = [];
    this.ctx = canvas.getContext("2d", { alpha: this.transparentBackdrop });
    if (this.ctx) this.ctx.imageSmoothingEnabled = false;
    this.audio = audio;
    this.vfx = new VFXEngine();
    this.isPreview = Boolean(isPreview);
    this.aspect = aspect === "4:3" ? "4:3" : "16:9";

    prebakeAllPixelSprites();
    prebakeRenderKitTextures();

    this.pipeline = RENDER_PIPELINES.PIXEL_HD2D;
    this.virtW = PIXEL16_W;
    this.virtH = this.aspect === "4:3" ? PIXEL32_H : PIXEL16_H;
    this.bufW = this.isPreview ? PREVIEW_W : this.virtW;
    this.bufH = this.isPreview ? PREVIEW_H : this.virtH;

    // 1. Primary Crisp Integer / Native-DPR World Buffer
    const mainBuf = createBuffer(this.bufW, this.bufH, this.transparentBackdrop);
    this.pixelCanvas = mainBuf.cvs;
    this.pixelCtx = mainBuf.ctx;

    // 2. Scanline Reflection Scratch Buffer (Layer 6)
    const reflBuf = createBuffer(this.virtW, this.virtH, true);
    this.reflectCanvas = reflBuf.cvs;
    this.reflectCtx = reflBuf.ctx;

    // 3. Subtractive Ambient Darkness Lightmap Buffer (Layer 9)
    const lmBuf = createBuffer(Math.max(80, Math.round(this.bufW * 0.5)), Math.max(45, Math.round(this.bufH * 0.5)), true);
    this.lightmapCanvas = lmBuf.cvs;
    this.lightmapCtx = lmBuf.ctx;

    // 4. Downsampled Additive Bloom Buffers (Layer 9)
    const gw = Math.max(80, Math.round(this.bufW * 0.5));
    const gh = Math.max(45, Math.round(this.bufH * 0.5));
    const glowBuf = createBuffer(gw, gh, true);
    this.glowCanvas = glowBuf.cvs;
    this.glowCtx = glowBuf.ctx;

    const blurBuf = createBuffer(gw, gh, true);
    this.bloomBlurCanvas = blurBuf.cvs;
    this.bloomBlurCtx = blurBuf.ctx;

    // 5. Chromatic Aberration Snapshot Buffer
    const chBuf = createBuffer(this.bufW, this.bufH, false);
    this.chromaCanvas = chBuf.cvs;
    this.chromaCtx = chBuf.ctx;

    this.lights = [];
    this._hiDpiQueue = [];
    this.ambientColor = "#120e26";
    this.ambientAlpha = 0.24;
    if (this.reflectCtx) {
      this.reflectCtx.__isReflection = true;
    }
    if (this.pixelCtx) {
      this.pixelCtx.__isPreview = this.isPreview;
      this.pixelCtx.__hiDpiQueue = this.isPreview ? null : this._hiDpiQueue;
    }

    this.modeId = "classic";
    this.modeRenderer = null;
    this.modeRegistry = new Map();
    this.snapshot = null;
    this.lastEventSeq = 0;

    this.time = 0;
    this.running = false;
    this.rafId = 0;
    this.lastTs = 0;
    this.dpr = 1;

    this._resizeObserver = null;
    this._onWindowResize = () => this.resize();
    this._tickBound = (now) => this._onRaf(now);
    this._onVisibilityChange = () => {
      if (!this.running) return;
      if (typeof document !== "undefined" && document.hidden) {
        if (this.rafId) {
          cancelAnimationFrame(this.rafId);
          this.rafId = 0;
        }
      } else if (!this.rafId) {
        this.lastTs = performance.now();
        this.rafId = requestAnimationFrame(this._tickBound);
      }
    };
  }

  setAspect(nextAspect) {
    const norm = nextAspect === "4:3" ? "4:3" : "16:9";
    if (this.aspect === norm) return;
    this.aspect = norm;
    this.virtH = norm === "4:3" ? PIXEL32_H : PIXEL16_H;
    this._syncPipelineBuffers();
  }

  _syncPipelineBuffers() {
    const isPix = Boolean(this.pipeline?.isPixel);
    if (this.canvas && this.canvas.style) {
      this.canvas.style.imageRendering = isPix ? "pixelated" : "auto";
    }
    if (isPix) {
      this.bufW = this.isPreview ? PREVIEW_W : this.virtW;
      this.bufH = this.isPreview ? PREVIEW_H : this.virtH;
    } else if (this.isPreview) {
      const pDpr = Math.min(1.5, typeof window !== "undefined" ? window.devicePixelRatio || 1 : 1);
      this.bufW = Math.round(PREVIEW_W * pDpr * 1.35);
      this.bufH = Math.round(PREVIEW_H * pDpr * 1.35);
    } else {
      const targetW = Math.max(this.virtW, Math.min(1280, this.canvas?.width || 960));
      const targetH = Math.round(targetW * (this.virtH / this.virtW));
      this.bufW = targetW;
      this.bufH = targetH;
    }

    if (this.pixelCanvas.width !== this.bufW || this.pixelCanvas.height !== this.bufH) {
      this.pixelCanvas.width = this.bufW;
      this.pixelCanvas.height = this.bufH;
      this.chromaCanvas.width = this.bufW;
      this.chromaCanvas.height = this.bufH;
      const gw = Math.max(80, Math.round(this.bufW * (isPix ? 0.5 : 0.4)));
      const gh = Math.max(45, Math.round(this.bufH * (isPix ? 0.5 : 0.4)));
      this.lightmapCanvas.width = gw;
      this.lightmapCanvas.height = gh;
      this.glowCanvas.width = gw;
      this.glowCanvas.height = gh;
      this.bloomBlurCanvas.width = gw;
      this.bloomBlurCanvas.height = gh;
    }
    if (this.reflectCanvas.width !== this.virtW || this.reflectCanvas.height !== this.virtH) {
      this.reflectCanvas.width = this.virtW;
      this.reflectCanvas.height = this.virtH;
    }
    if (this.pixelCtx) this.pixelCtx.imageSmoothingEnabled = !isPix;
    if (this.reflectCtx) this.reflectCtx.imageSmoothingEnabled = !isPix;
  }

  _onRaf(now) {
    if (!this.running) return;
    if (typeof document !== "undefined" && document.hidden) {
      this.rafId = 0;
      return;
    }
    const rawDt = Math.max(0.001, Math.min(0.05, (now - this.lastTs) / 1000));
    this.lastTs = now;
    this._frame(rawDt);
    this.rafId = requestAnimationFrame(this._tickBound);
  }

  registerMode(id, impl) {
    if (!id || !impl) return;
    this.modeRegistry.set(id, impl);
    if (this.modeId === id) {
      this.modeRenderer = impl;
    }
  }

  registerModes(modeMap) {
    if (!modeMap) return;
    for (const [id, impl] of Object.entries(modeMap)) {
      this.modeRegistry.set(id, impl);
    }
    if (this.modeRegistry.has(this.modeId)) {
      this.modeRenderer = this.modeRegistry.get(this.modeId);
    }
  }

  setMode(modeId) {
    const next = String(modeId || "classic");
    const changed = this.modeId !== next;
    if (changed) {
      if (this.modeRenderer?.onExit) {
        this.modeRenderer.onExit(this);
      }
      if (!this.isPreview && this.audio?.stopStemLoop) {
        this.audio.stopStemLoop();
      }
      this.modeId = next;
      this.vfx.reset();
      this.lastEventSeq = 0;
    }
    this.modeRenderer = this.modeRegistry.get(this.modeId) || null;
    const nextPipe = resolvePipeline(
      this.modeRenderer?.pipeline || this.modeRenderer?.artStyle || "PIXEL_HD2D"
    );
    if (this.pipeline.id !== nextPipe.id || changed) {
      this.pipeline = nextPipe;
      this._syncPipelineBuffers();
    }
    if (changed && this.modeRenderer?.onEnter) {
      this.modeRenderer.onEnter(this);
    }
  }

  updateSnapshot(snapshot) {
    this.snapshot = snapshot;
    const roomMode = snapshot?.room?.game_mode || this.modeId || "classic";
    if (roomMode !== this.modeId) {
      this.setMode(roomMode);
    }

    const events = snapshot?.room?.mode_state?.events;
    if (Array.isArray(events) && events.length > 0) {
      if (this.lastEventSeq === 0) {
        const nowServer = Number(snapshot?.server_now_ms) || Date.now();
        for (const ev of events) {
          if (nowServer - (Number(ev.ts) || 0) <= 1800) {
            this._dispatchModeEvent(ev);
          }
          this.lastEventSeq = Math.max(this.lastEventSeq, Number(ev.seq) || 0);
        }
      } else {
        for (const ev of events) {
          const seq = Number(ev.seq) || 0;
          if (seq > this.lastEventSeq) {
            this.lastEventSeq = seq;
            this._dispatchModeEvent(ev);
          }
        }
      }
    }
  }

  _dispatchModeEvent(ev) {
    if (this.modeRenderer?.onEvent) {
      this.modeRenderer.onEvent(ev, this);
    }
  }

  resize() {
    if (!this.canvas) return;
    const rect = this.canvas.getBoundingClientRect();
    const cssW = Math.max(this.isPreview ? 120 : 280, Math.round(rect.width || this.bufW));
    const cssH = Math.max(this.isPreview ? 68 : 180, Math.round(rect.height || this.bufH));
    const rawDpr = typeof window !== "undefined" ? window.devicePixelRatio || 1 : 1;
    this.dpr = this.isPreview ? Math.min(1.5, rawDpr) : Math.min(2, rawDpr);
    const isPix = Boolean(this.pipeline?.isPixel);
    const targetW = this.isPreview
      ? isPix
        ? PREVIEW_W
        : Math.round(PREVIEW_W * this.dpr * 1.35)
      : Math.round(cssW * this.dpr);
    const targetH = this.isPreview
      ? isPix
        ? PREVIEW_H
        : Math.round(PREVIEW_H * this.dpr * 1.35)
      : Math.round(cssH * this.dpr);
    if (this.canvas.width !== targetW || this.canvas.height !== targetH) {
      this.canvas.width = targetW;
      this.canvas.height = targetH;
      this._syncPipelineBuffers();
    }
  }

  start() {
    if (this.running) return;
    this.running = true;
    this.resize();
    if (!this.isPreview && typeof ResizeObserver === "function") {
      this._resizeObserver = new ResizeObserver(() => this.resize());
      this._resizeObserver.observe(this.canvas);
    }
    if (typeof window !== "undefined") {
      window.addEventListener("resize", this._onWindowResize);
    }
    if (typeof document !== "undefined") {
      document.addEventListener("visibilitychange", this._onVisibilityChange);
    }
    this.lastTs = performance.now();
    if (typeof document === "undefined" || !document.hidden) {
      this.rafId = requestAnimationFrame(this._tickBound);
    }
  }

  stop() {
    this.running = false;
    if (!this.isPreview && this.audio?.stopStemLoop) {
      this.audio.stopStemLoop();
    }
    this.vfx.reset();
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
  }

  setAmbient(color = "#120e26", alpha = 0.26) {
    this.ambientColor = color;
    this.ambientAlpha = Math.max(0, Math.min(0.68, alpha));
  }

  addLight(x, y, radius, color = "#ffe7a3", intensity = 0.72, flicker = 0.08) {
    if (radius <= 1) return;
    const fl = flicker > 0 ? 1 + Math.sin(this.time * 13.7 + x * 0.3) * flicker : 1;
    this.lights.push({
      x,
      y,
      r: radius * fl,
      color,
      intensity: Math.max(0.05, Math.min(1, intensity * fl))
    });
  }

  // Compatibility alias used across existing mode code
  addLightHalo(x, y, radius, color = "#ffe7a3", alpha = 0.55) {
    this.addLight(x, y, radius, color, alpha, 0.06);
  }

  /**
   * Layer 6 Scanline-Rippled Water / Wet-Stone / Ice / Polished-Vault Reflection Pass.
   * Renders `drawFn(rCtx)` into an offscreen buffer, then blits flipped 1px horizontal rows
   * displaced by a sine wave (`±1-2px`) below `surfaceY`.
   */
  drawScanlineReflection(targetCtx, surfaceY, height, alpha = 0.28, rippleAmp = 1.6, drawFn) {
    if (!this.reflectCtx || typeof drawFn !== "function" || height <= 2) return;
    const isPix = Boolean(this.pipeline?.isPixel);
    const rCtx = this.reflectCtx;
    const vw = this.virtW;
    const vh = this.virtH;
    rCtx.setTransform(1, 0, 0, 1, 0, 0);
    rCtx.clearRect(0, 0, vw, vh);
    rCtx.imageSmoothingEnabled = !isPix;
    rCtx.__pipelineId = this.pipeline.id;
    rCtx.__isReflection = true;
    drawFn(rCtx);

    const sy = Math.round(surfaceY);
    const maxRows = Math.min(Math.round(height), vh - sy);
    if (maxRows <= 1) return;

    targetCtx.save();
    targetCtx.imageSmoothingEnabled = !isPix;
    const step = isPix ? 1 : 2;
    for (let row = 0; row < maxRows; row += step) {
      const srcY = sy - 1 - row;
      if (srcY < 0 || srcY >= vh) continue;
      const fade = 1 - row / maxRows;
      const rawDx = Math.sin(row * 0.52 + this.time * 5.6) * rippleAmp;
      const dx = isPix ? Math.round(rawDx) : rawDx;
      targetCtx.globalAlpha = alpha * fade;
      targetCtx.drawImage(this.reflectCanvas, 0, srcY, vw, step, dx, sy + row, vw, step);
    }
    targetCtx.restore();
  }

  renderSingleFrame(rawDt = 0.016) {
    this._frame(rawDt);
  }

  _computeTension() {
    const snap = this.snapshot;
    if (!snap?.room) return 0;
    let tension = 0;
    const bp = Number(snap.room?.mode_state?.boss_phase) || 1;
    if (bp >= 3) tension = 0.75;
    else if (bp === 2) tension = 0.35;

    if (snap.room.phase === "question" && snap.item?.time_limit > 0) {
      const elapsed = Math.max(0, ((Number(snap.server_now_ms) || Date.now()) - (Number(snap.room.phase_started_ms) || 0)) / 1000);
      const rem = Math.max(0, Number(snap.item.time_limit) - elapsed);
      if (rem <= 5) {
        tension = Math.max(tension, (5 - rem) / 5);
      }
    }
    return Math.max(0, Math.min(1, tension));
  }

  _frame(rawDt) {
    const isPix = Boolean(this.pipeline?.isPixel);
    const pipeId = this.pipeline?.id || "PIXEL_HD2D";
    const simDt = this.vfx.step(rawDt, isPix);
    this.time += simDt;
    this.lights.length = 0;
    this._hiDpiQueue.length = 0;
    this.ambientColor = "#120e26";
    this.ambientAlpha = 0.22;

    const pCtx = this.pixelCtx;
    const gCtx = this.glowCtx;
    if (!pCtx || !gCtx) return;
    pCtx.__pipelineId = pipeId;
    pCtx.__isPreview = this.isPreview;
    pCtx.__hiDpiQueue = this.isPreview ? null : this._hiDpiQueue;
    gCtx.__pipelineId = pipeId;

    const vw = this.virtW;
    const vh = this.virtH;
    const scaleBufX = this.bufW / vw;
    const scaleBufY = this.bufH / vh;
    const scaleGlowX = this.glowCanvas.width / vw;
    const scaleGlowY = this.glowCanvas.height / vh;

    pCtx.setTransform(1, 0, 0, 1, 0, 0);
    pCtx.imageSmoothingEnabled = !isPix;
    if (this.transparentBackdrop) {
      pCtx.clearRect(0, 0, this.bufW, this.bufH);
    } else {
      pCtx.fillStyle = "#0d0b1c";
      pCtx.fillRect(0, 0, this.bufW, this.bufH);
    }

    gCtx.setTransform(1, 0, 0, 1, 0, 0);
    gCtx.imageSmoothingEnabled = !isPix;
    gCtx.clearRect(0, 0, this.glowCanvas.width, this.glowCanvas.height);

    // Reveal/explanation calm: damp camera trauma + zoom-punch so the scene settles behind open cards
    const calmDamp = 1 - Math.max(0, Math.min(1, this.revealCalm || 0)) * 0.75;
    const zoom = 1 + (this.vfx.zoomSpring.value - 1) * calmDamp;
    const camX = this.vfx.camOffsetX * calmDamp;
    const camY = this.vfx.camOffsetY * calmDamp;
    this.lastCamera = { zoom, camX, camY, vw, vh };

    const setParallax = (parallax = 1) => {
      const z = 1 + (zoom - 1) * parallax;
      const ox = isPix ? Math.round(camX * parallax) : camX * parallax;
      const oy = isPix ? Math.round(camY * parallax) : camY * parallax;

      pCtx.setTransform(1, 0, 0, 1, 0, 0);
      pCtx.translate(this.bufW * 0.5, this.bufH * 0.5);
      pCtx.scale(scaleBufX * z, scaleBufY * z);
      pCtx.translate(-vw * 0.5 + ox, -vh * 0.5 + oy);

      gCtx.setTransform(1, 0, 0, 1, 0, 0);
      gCtx.translate(this.glowCanvas.width * 0.5, this.glowCanvas.height * 0.5);
      gCtx.scale(scaleGlowX * z, scaleGlowY * z);
      gCtx.translate(-vw * 0.5 + ox, -vh * 0.5 + oy);
    };

    const tension = this._computeTension();
    const rc = {
      ctx: pCtx,
      glowCtx: gCtx,
      stage: this,
      pipeline: this.pipeline,
      pipelineId: pipeId,
      isPixel: isPix,
      vfx: this.vfx,
      audio: this.audio,
      time: this.time,
      dt: simDt,
      rawDt,
      tension,
      isPreview: this.isPreview,
      snapshot: this.snapshot,
      modeState: this.snapshot?.room?.mode_state || {},
      room: this.snapshot?.room || {},
      players: this.snapshot?.players || [],
      W: vw,
      H: vh,
      setAmbient: (col, a) => this.setAmbient(col, a),
      addLight: (x, y, r, col, inten, fl) => this.addLight(x, y, r, col, inten, fl),
      drawScanlineReflection: (sy, h, a, amp, fn) => this.drawScanlineReflection(pCtx, sy, h, a, amp, fn)
    };

    if (this.modeRenderer?.step) {
      this.modeRenderer.step(rc);
    }

    const r = this.modeRenderer;
    const has10Layer = Boolean(r?.renderLayer5 || r?.renderLayer7);

    if (has10Layer) {
      // MANDATORY 10-LAYER MULTI-STYLE COMPOSITING STACK
      // L0: Atmospheric Dome (skipped when transparent WebGL2 GLSL shader backdrop is active underneath)
      setParallax(0.06);
      if (!this.transparentBackdrop) {
        if (r.renderLayer0) r.renderLayer0(rc);
        else if (isPix) drawBayerBackdrop(pCtx, vw, vh, BIOME_PALETTES.colosseum.sky, tension);
        else drawNativePipelineDome(pCtx, vw, vh, pipeId, null, tension, this.time);
      }

      // L1: Far Horizon Landmarks
      setParallax(0.18);
      if (r.renderLayer1) r.renderLayer1(rc);

      // L2: Mid-Far Parallax Scenery
      setParallax(0.35);
      if (r.renderLayer2) r.renderLayer2(rc);

      // L3: Volumetric Light Shafts & Weather Plane
      setParallax(0.55);
      if (r.renderLayer3) r.renderLayer3(rc);

      // L4: Living Background Details
      setParallax(0.76);
      if (r.renderLayer4) r.renderLayer4(rc);

      // L5: Midground Playable Arena
      setParallax(1.0);
      if (r.renderLayer5) r.renderLayer5(rc);

      // L6: Reflections & Grounded Contact Shadows
      if (r.renderLayer6) r.renderLayer6(rc);

      // L7: Multi-Frame Articulated Entities + Layer-7 StageVFX
      if (r.renderLayer7) r.renderLayer7(rc);
      this.vfx.renderLayer(pCtx, gCtx, 7, pipeId);

      // L8: Foreground Framing Silhouettes & Depth-Pass Particles
      setParallax(1.2);
      if (r.renderLayer8) r.renderLayer8(rc);
      else if (isPix) drawDefaultForegroundSilhouettes(pCtx, vw, vh, this.time);
      else drawNativePipelineForeground(pCtx, vw, vh, this.time, pipeId, "pillars");
      this.vfx.renderLayer(pCtx, gCtx, 8, pipeId);

      // L9: Mode Custom Light Registration Hook
      setParallax(1.0);
      if (r.renderLayer9) r.renderLayer9(rc);
    } else if (r) {
      // Legacy 5-layer bridge (fallback safety)
      setParallax(0.15);
      if (r.renderLayer0) r.renderLayer0(rc);
      setParallax(0.45);
      if (r.renderLayer1) r.renderLayer1(rc);
      setParallax(1.0);
      if (r.renderLayer2) r.renderLayer2(rc);
      if (r.renderLayer3) r.renderLayer3(rc);
      this.vfx.renderLayer(pCtx, gCtx, 7, pipeId);
      setParallax(1.18);
      if (r.renderLayer4) r.renderLayer4(rc);
      this.vfx.renderLayer(pCtx, gCtx, 8, pipeId);
    } else {
      setParallax(0.1);
      if (isPix) drawBayerBackdrop(pCtx, vw, vh, BIOME_PALETTES.colosseum.sky, tension);
      else drawNativePipelineDome(pCtx, vw, vh, pipeId, null, tension, this.time);
    }

    // L9A: Composite Subtractive Ambient Darkness Lightmap punched open by Dynamic Point Lights
    if (!this.transparentBackdrop) {
      this._applyDynamicLightmap(vw, vh);
    }

    // Composite Scene Buffer onto Physical Display Canvas (Nearest-Neighbor ONLY for PIXEL_HD2D)
    const outCtx = this.ctx;
    const pw = this.canvas.width;
    const ph = this.canvas.height;
    outCtx.setTransform(1, 0, 0, 1, 0, 0);
    outCtx.imageSmoothingEnabled = !isPix;
    if (this.transparentBackdrop) {
      outCtx.clearRect(0, 0, pw, ph);
    } else {
      outCtx.fillStyle = "#0d0b1c";
      outCtx.fillRect(0, 0, pw, ph);
    }

    const fitScale = Math.max(pw / this.bufW, ph / this.bufH);
    const dstW = Math.round(this.bufW * fitScale);
    const dstH = Math.round(this.bufH * fitScale);
    const dstX = Math.round((pw - dstW) * 0.5);
    const dstY = Math.round((ph - dstH) * 0.5);
    outCtx.drawImage(this.pixelCanvas, dstX, dstY, dstW, dstH);

    // L9A-2: Baked Paper / Washi / Brushed-Metal / Marble / Circuit Surface Overlay
    if (!this.transparentBackdrop) {
      applyPipelineSurfaceOverlay(outCtx, pw, ph, this.pipeline);
    }

    // L9B: Downsampled Additive Bloom Composite
    this.bloomBlurCtx.setTransform(1, 0, 0, 1, 0, 0);
    this.bloomBlurCtx.clearRect(0, 0, this.bloomBlurCanvas.width, this.bloomBlurCanvas.height);
    if ("filter" in this.bloomBlurCtx) {
      this.bloomBlurCtx.filter = this.isPreview ? "blur(3px)" : "blur(7px)";
    }
    this.bloomBlurCtx.drawImage(this.glowCanvas, 0, 0);
    if ("filter" in this.bloomBlurCtx) {
      this.bloomBlurCtx.filter = "none";
    }

    const bloomBoost = this.pipeline?.bloomAlpha ?? 0.65;
    outCtx.save();
    outCtx.globalCompositeOperation = "lighter";
    outCtx.imageSmoothingEnabled = true;
    outCtx.globalAlpha = bloomBoost;
    outCtx.drawImage(this.bloomBlurCanvas, dstX, dstY, dstW, dstH);
    outCtx.globalAlpha = bloomBoost * 0.38;
    outCtx.drawImage(this.glowCanvas, dstX, dstY, dstW, dstH);
    outCtx.restore();

    // L9C: 2-Frame RGB Chromatic Aberration & Warm Ivory Impact Flash on Climaxes
    if (this.vfx.chromatic > 0.03) {
      const shift = Math.max(1, Math.round(this.vfx.chromatic * (this.isPreview ? 2 : 5) * this.dpr));
      this.chromaCtx.setTransform(1, 0, 0, 1, 0, 0);
      this.chromaCtx.imageSmoothingEnabled = !isPix;
      this.chromaCtx.drawImage(this.pixelCanvas, 0, 0);
      outCtx.save();
      outCtx.imageSmoothingEnabled = !isPix;
      outCtx.globalCompositeOperation = "lighter";
      outCtx.globalAlpha = Math.min(0.24, this.vfx.chromatic * 0.22) * (1 - (this.revealCalm || 0) * 0.8);
      outCtx.drawImage(this.chromaCanvas, dstX - shift, dstY, dstW, dstH);
      outCtx.drawImage(this.chromaCanvas, dstX + shift, dstY + 1, dstW, dstH);
      outCtx.restore();
    }

    if (this.vfx.flashAlpha > 0.01) {
      outCtx.save();
      outCtx.globalAlpha = this.vfx.flashAlpha * (1 - (this.revealCalm || 0) * 0.65);
      outCtx.fillStyle = this.vfx.flashColor;
      outCtx.fillRect(0, 0, pw, ph);
      outCtx.restore();
    }

    // L9D: Optional Faint Scanline Sheen (strictly <= 0.036 on retro/arcade modes) & Edge Vignette
    if (!this.transparentBackdrop) {
      const scanAlpha = this.pipeline?.scanlineAlpha ?? 0;
      if (!this.isPreview && scanAlpha > 0.005) {
        drawPainterlyGrainOverlay(outCtx, pw, ph, Math.min(0.04, scanAlpha));
      }

      const vigAlpha = this.pipeline?.vignetteAlpha ?? 0.44;
      const vig = outCtx.createRadialGradient(
        pw * 0.5,
        ph * 0.5,
        Math.min(pw, ph) * 0.36,
        pw * 0.5,
        ph * 0.5,
        Math.max(pw, ph) * 0.78
      );
      vig.addColorStop(0, "rgba(13, 11, 28, 0)");
      vig.addColorStop(1, `rgba(11, 9, 24, ${vigAlpha.toFixed(2)})`);
      outCtx.fillStyle = vig;
      outCtx.fillRect(0, 0, pw, ph);
    }

    // Layer 10: Razor-Sharp High-DPI Native Typography Overlay (Stationary — ZERO camera shake on readable text!)
    this.latestHudOverlayItems = this._hiDpiQueue.slice();
    if (!this.isPreview && this._hiDpiQueue.length > 0) {
      this._flushHiDpiOverlays(outCtx, { pw, ph, dstX, dstY, dstW, dstH, vw, vh, zoom: 1, camX: 0, camY: 0 });
    }

    // Climax Victory / Defeat Banner (only drawn on canvas when standalone; DOM Readability Plane renders it when suppressHudText is active)
    const winner = rc.modeState?.climax_winner;
    if (winner && !this.isPreview && !this.suppressHudText) {
      drawClimaxPixelBanner(outCtx, pw, ph, rc.modeState, this.time);
    }
  }

  _flushHiDpiOverlays(outCtx, { pw, ph, dstX, dstY, dstW, dstH, vw, vh, zoom, camX, camY }) {
    const dpr = Math.max(1, this.dpr || 1);
    const uiScale = Math.min(dstW / Math.max(1, vw), dstH / Math.max(1, vh));
    const padX = Math.round(6 * dpr);
    const padY = Math.round(5 * dpr);
    const visLeft = Math.max(0, dstX) + padX;
    const visRight = Math.min(pw, dstX + dstW) - padX;
    const visTop = Math.max(0, dstY) + padY;
    const visBottom = Math.min(ph, dstY + dstH) - padY;

    const mapX = (vx) => dstX + dstW * 0.5 + (((vx - vw * 0.5 + camX) * zoom) / vw) * dstW;
    const mapY = (vy) => dstY + dstH * 0.5 + (((vy - vh * 0.5 + camY) * zoom) / vh) * dstH;
    const fontFamily = '"Plus Jakarta Sans", "Nunito", system-ui, -apple-system, sans-serif';

    const bars = [];
    const nameplates = [];
    const popups = [];
    for (let i = 0; i < this._hiDpiQueue.length; i += 1) {
      const it = this._hiDpiQueue[i];
      if (it.kind === "bar_hud") bars.push(it);
      else if (it.kind === "nameplate") nameplates.push(it);
      else popups.push(it);
    }

    outCtx.save();
    outCtx.setTransform(1, 0, 0, 1, 0, 0);
    outCtx.imageSmoothingEnabled = true;
    outCtx.lineJoin = "round";
    outCtx.miterLimit = 2;

    // 1. Gauge & Bevel Bar HUD Typography
    const baseBarFs = Math.max(Math.round(11.5 * dpr), Math.min(Math.round(16 * dpr), Math.round(8.2 * uiScale)));
    for (let i = 0; i < bars.length; i += 1) {
      const b = bars[i];
      const bx = mapX(b.x);
      const by = mapY(b.y);
      const bw = Math.max(24 * dpr, ((b.w * zoom) / vw) * dstW);
      const bh = Math.max(10 * dpr, ((b.h * zoom) / vh) * dstH);
      const clampedX = Math.max(visLeft, Math.min(visRight - bw, bx));
      const clampedY = Math.max(visTop, Math.min(visBottom - bh, by));
      const midY = Math.round(clampedY + bh * 0.5 + 0.5 * dpr);
      const innerPad = Math.round(6 * dpr);

      if (b.centerText) {
        let fs = baseBarFs;
        outCtx.font = `900 ${fs}px ${fontFamily}`;
        const tw = outCtx.measureText?.(b.centerText)?.width || b.centerText.length * fs * 0.6;
        const maxW = Math.max(24 * dpr, bw - innerPad * 2);
        if (tw > maxW) {
          fs = Math.max(Math.round(9.5 * dpr), Math.floor(fs * (maxW / tw)));
          outCtx.font = `900 ${fs}px ${fontFamily}`;
        }
        if (bh < fs * 1.24) {
          const pillH = Math.round(fs * 1.38);
          traceRoundedRect(outCtx, clampedX, Math.round(midY - pillH * 0.5), bw, pillH, Math.round(4 * dpr));
          outCtx.fillStyle = "rgba(11, 9, 26, 0.78)";
          outCtx.fill();
        }
        outCtx.textAlign = "center";
        outCtx.textBaseline = "middle";
        outCtx.strokeStyle = "#0d0b1c";
        outCtx.lineWidth = Math.max(2.5 * dpr, Math.round(fs * 0.28));
        outCtx.strokeText(b.centerText, Math.round(clampedX + bw * 0.5), midY, maxW);
        outCtx.fillStyle = b.labelColor || "#fdf6e2";
        outCtx.fillText(b.centerText, Math.round(clampedX + bw * 0.5), midY, maxW);
        continue;
      }

      const lbl = b.label || "";
      const val = b.valueText || "";
      let fs = baseBarFs;
      outCtx.font = `900 ${fs}px ${fontFamily}`;
      const lw = lbl ? outCtx.measureText?.(lbl)?.width || lbl.length * fs * 0.62 : 0;
      const vwTxt = val ? outCtx.measureText?.(val)?.width || val.length * fs * 0.62 : 0;
      const gap = lbl && val ? Math.round(12 * dpr) : 0;
      const needW = lw + vwTxt + gap + innerPad * 2;
      if (needW > bw) {
        fs = Math.max(Math.round(9.5 * dpr), Math.floor(fs * ((bw - innerPad * 2) / Math.max(1, lw + vwTxt + gap))));
        outCtx.font = `900 ${fs}px ${fontFamily}`;
      }

      if (bh < fs * 1.22) {
        const pillH = Math.round(fs * 1.34);
        const py = Math.max(visTop, Math.min(visBottom - pillH, Math.round(midY - pillH * 0.5)));
        traceRoundedRect(outCtx, clampedX, py, bw, pillH, Math.round(4 * dpr));
        outCtx.fillStyle = "rgba(11, 9, 26, 0.72)";
        outCtx.fill();
      }

      outCtx.textBaseline = "middle";
      outCtx.strokeStyle = "#0d0b1c";
      outCtx.lineWidth = Math.max(2.4 * dpr, Math.round(fs * 0.28));

      const singleCentered = Boolean(lbl) !== Boolean(val) && bw < 145 * dpr;
      if (lbl) {
        outCtx.textAlign = singleCentered ? "center" : "left";
        const tx = singleCentered ? Math.round(clampedX + bw * 0.5) : Math.round(clampedX + innerPad);
        const maxLblW = val ? Math.max(20 * dpr, bw * 0.62) : Math.max(20 * dpr, bw - innerPad * 2);
        outCtx.strokeText(lbl, tx, midY, maxLblW);
        outCtx.fillStyle = b.labelColor || "#fdf6e2";
        outCtx.fillText(lbl, tx, midY, maxLblW);
      }
      if (val) {
        outCtx.textAlign = singleCentered ? "center" : "right";
        const tx = singleCentered ? Math.round(clampedX + bw * 0.5) : Math.round(clampedX + bw - innerPad);
        const maxValW = lbl ? Math.max(20 * dpr, bw * 0.56) : Math.max(20 * dpr, bw - innerPad * 2);
        outCtx.strokeText(val, tx, midY, maxValW);
        outCtx.fillStyle = b.valueColor || "#fff0a6";
        outCtx.fillText(val, tx, midY, maxValW);
      }
    }

    // 2. Player Nameplates with Automatic Collision-Free Vertical Staggering
    if (nameplates.length > 0) {
      nameplates.sort((a, b) => a.x - b.x);
      const npFs = Math.max(Math.round(11 * dpr), Math.min(Math.round(14 * dpr), Math.round(7.4 * uiScale)));
      const pillH = Math.round(npFs * 1.46);
      const pillPadX = Math.round(7 * dpr);
      const maxPillW = Math.round(176 * dpr);
      const placed = [];

      outCtx.font = `800 ${npFs}px ${fontFamily}`;
      outCtx.textAlign = "center";
      outCtx.textBaseline = "middle";

      const collides = (x, y, w, h) => {
        const mx = Math.round(3 * dpr);
        const my = Math.round(2 * dpr);
        for (let j = 0; j < placed.length; j += 1) {
          const r = placed[j];
          if (x < r.x + r.w + mx && x + w + mx > r.x && y < r.y + r.h + my && y + h + my > r.y) {
            return true;
          }
        }
        return false;
      };

      for (let i = 0; i < nameplates.length; i += 1) {
        const np = nameplates[i];
        const clean = String(np.text || "").trim().slice(0, 22);
        if (!clean) continue;
        const tw = outCtx.measureText?.(clean)?.width || clean.length * npFs * 0.58;
        const pillW = Math.min(maxPillW, Math.max(Math.round(36 * dpr), Math.ceil(tw) + pillPadX * 2));
        const px = Math.round(Math.max(visLeft, Math.min(visRight - pillW, mapX(np.x) - pillW * 0.5)));
        const stepY = pillH + Math.round(3 * dpr);
        let py = Math.round(mapY(np.y) + (np.row || 0) * stepY);

        if (collides(px, py, pillW, pillH)) {
          let resolved = false;
          for (const mult of [1, -1, 2, -2, 3]) {
            const candY = Math.round(py + mult * stepY);
            if (candY >= visTop && candY + pillH <= visBottom && !collides(px, candY, pillW, pillH)) {
              py = candY;
              resolved = true;
              break;
            }
          }
          if (!resolved) {
            py = Math.max(visTop, Math.min(visBottom - pillH, py));
          }
        } else {
          py = Math.max(visTop, Math.min(visBottom - pillH, py));
        }

        placed.push({ x: px, y: py, w: pillW, h: pillH });
        traceRoundedRect(outCtx, px, py, pillW, pillH, Math.round(4 * dpr));
        outCtx.fillStyle = np.bgColor || "rgba(11, 9, 26, 0.90)";
        outCtx.fill();
        outCtx.strokeStyle = np.borderColor || "rgba(140, 242, 255, 0.56)";
        outCtx.lineWidth = Math.max(1, Math.round(1.25 * dpr));
        outCtx.stroke();

        const tx = Math.round(px + pillW * 0.5);
        const ty = Math.round(py + pillH * 0.5 + 0.5 * dpr);
        outCtx.strokeStyle = "#0d0b1c";
        outCtx.lineWidth = Math.max(2, Math.round(npFs * 0.22));
        outCtx.strokeText(clean, tx, ty, pillW - pillPadX);
        outCtx.fillStyle = np.textColor || "#fdf6e2";
        outCtx.fillText(clean, tx, ty, pillW - pillPadX);
      }
    }

    // 3. Floating Callouts, Arena Status Labels & Hitsplats
    for (let i = 0; i < popups.length; i += 1) {
      const p = popups[i];
      outCtx.save();
      outCtx.globalAlpha = Math.max(0, Math.min(1, p.alpha ?? 1));

      if (p.kind === "hitsplat") {
        const fs = Math.max(Math.round(13 * dpr), Math.min(Math.round(20 * dpr), Math.round(10 * uiScale)));
        outCtx.font = `900 ${fs}px ${fontFamily}`;
        const txt = String(p.text || "");
        const tw = outCtx.measureText?.(txt)?.width || txt.length * fs * 0.65;
        const bw = Math.max(Math.round(34 * dpr), Math.ceil(tw) + Math.round(16 * dpr));
        const bh = Math.round(fs * 1.6);
        const cx = Math.round(Math.max(visLeft + bw * 0.5, Math.min(visRight - bw * 0.5, mapX(p.x))));
        const cy = Math.round(Math.max(visTop + bh * 0.5, Math.min(visBottom - bh * 0.5, mapY(p.y))));
        traceRoundedRect(outCtx, cx - bw * 0.5, cy - bh * 0.5, bw, bh, Math.round(6 * dpr));
        outCtx.fillStyle = p.bgColor || "#d92b3a";
        outCtx.fill();
        outCtx.strokeStyle = "#0d0b1c";
        outCtx.lineWidth = Math.max(2, Math.round(2 * dpr));
        outCtx.stroke();
        outCtx.textAlign = "center";
        outCtx.textBaseline = "middle";
        outCtx.lineWidth = Math.max(2.5 * dpr, Math.round(fs * 0.26));
        outCtx.strokeText(txt, cx, cy + 0.5 * dpr);
        outCtx.fillStyle = p.textColor || "#fdf6e2";
        outCtx.fillText(txt, cx, cy + 0.5 * dpr);
      } else {
        const sc = Math.max(0.65, Math.min(2.2, Number(p.scale) || 1));
        const fs = Math.max(Math.round(11.5 * dpr * Math.min(1.2, sc)), Math.min(Math.round(30 * dpr), Math.round(9.4 * uiScale * sc)));
        outCtx.font = `900 ${fs}px ${fontFamily}`;
        const txt = String(p.text || "");
        const tw = outCtx.measureText?.(txt)?.width || txt.length * fs * 0.62;
        const halfW = Math.min((visRight - visLeft) * 0.48, tw * 0.5 + Math.round(8 * dpr));
        const cx = Math.round(Math.max(visLeft + halfW, Math.min(visRight - halfW, mapX(p.x))));
        const cy = Math.round(Math.max(visTop + fs * 0.7, Math.min(visBottom - fs * 0.7, mapY(p.y))));

        if (p.pill) {
          const pillW = Math.round(halfW * 2);
          const pillH = Math.round(fs * 1.48);
          traceRoundedRect(outCtx, cx - pillW * 0.5, cy - pillH * 0.5, pillW, pillH, Math.round(5 * dpr));
          outCtx.fillStyle = "rgba(11, 9, 26, 0.84)";
          outCtx.fill();
          outCtx.strokeStyle = p.color || "#fff0a6";
          outCtx.lineWidth = Math.max(1, Math.round(1.2 * dpr));
          outCtx.stroke();
        }

        outCtx.textAlign = "center";
        outCtx.textBaseline = "middle";
        outCtx.strokeStyle = "#0d0b1c";
        outCtx.lineWidth = Math.max(3 * dpr, Math.round(fs * 0.3));
        const maxTxtW = Math.max(40 * dpr, visRight - visLeft - 12 * dpr);
        outCtx.strokeText(txt, cx, cy + Math.round(1 * dpr), maxTxtW);
        outCtx.fillStyle = p.color || "#fff0a6";
        outCtx.fillText(txt, cx, cy, maxTxtW);
      }

      outCtx.restore();
    }

    outCtx.restore();
  }

  _applyDynamicLightmap(vw, vh) {
    const lmCtx = this.lightmapCtx;
    if (!lmCtx || this.ambientAlpha <= 0.01) return;
    const lw = this.lightmapCanvas.width;
    const lh = this.lightmapCanvas.height;
    const sx = lw / vw;
    const sy = lh / vh;

    lmCtx.setTransform(1, 0, 0, 1, 0, 0);
    lmCtx.globalCompositeOperation = "source-over";
    lmCtx.clearRect(0, 0, lw, lh);
    lmCtx.globalAlpha = this.ambientAlpha;
    lmCtx.fillStyle = this.ambientColor;
    lmCtx.fillRect(0, 0, lw, lh);

    // Punch flickering radial holes into ambient darkness & feed additive bloom buffer
    lmCtx.globalCompositeOperation = "destination-out";
    const gCtx = this.glowCtx;
    const gx = this.glowCanvas.width / vw;
    const gy = this.glowCanvas.height / vh;
    gCtx.setTransform(1, 0, 0, 1, 0, 0);

    for (let i = 0; i < this.lights.length; i += 1) {
      const L = this.lights[i];
      const lx = L.x * sx;
      const ly = L.y * sy;
      const lr = Math.max(2, L.r * sx);

      const hole = lmCtx.createRadialGradient(lx, ly, 0, lx, ly, lr);
      hole.addColorStop(0, `rgba(253, 246, 226, ${Math.min(1, L.intensity * 1.15)})`);
      hole.addColorStop(0.55, `rgba(253, 246, 226, ${L.intensity * 0.55})`);
      hole.addColorStop(1, "rgba(253, 246, 226, 0)");
      lmCtx.globalAlpha = 1;
      lmCtx.fillStyle = hole;
      lmCtx.beginPath();
      lmCtx.arc(lx, ly, lr, 0, Math.PI * 2);
      lmCtx.fill();

      // Colored warm/neon light pool into additive bloom buffer
      const bx = L.x * gx;
      const by = L.y * gy;
      const br = Math.max(2, L.r * gx);
      const bloomGrad = gCtx.createRadialGradient(bx, by, 0, bx, by, br);
      bloomGrad.addColorStop(0, L.color);
      bloomGrad.addColorStop(0.45, L.color);
      bloomGrad.addColorStop(1, "rgba(13, 11, 28, 0)");
      gCtx.save();
      gCtx.globalAlpha = L.intensity * 0.58;
      gCtx.fillStyle = bloomGrad;
      gCtx.beginPath();
      gCtx.arc(bx, by, br, 0, Math.PI * 2);
      gCtx.fill();
      gCtx.restore();
    }

    this.pixelCtx.save();
    this.pixelCtx.setTransform(1, 0, 0, 1, 0, 0);
    this.pixelCtx.imageSmoothingEnabled = !this.pipeline?.isPixel;
    this.pixelCtx.drawImage(this.lightmapCanvas, 0, 0, this.bufW, this.bufH);
    this.pixelCtx.restore();
  }
}

export const StageRenderKit = StageRenderer;
export const Pixel32Engine = StageRenderer;

/* =========================================================================
   SHARED 32-BIT PIXEL ART HELPERS (FOREGROUND FRAMING, AVATARS, BARS, CRESTS)
   ========================================================================= */

export function drawForegroundFrame(ctx, W, H, time, kind = "pillars") {
  if (ctx.__pipelineId && ctx.__pipelineId !== "PIXEL_HD2D") {
    drawNativePipelineForeground(ctx, W, H, time, ctx.__pipelineId, kind);
    return;
  }
  ctx.save();
  ctx.fillStyle = "#0d0b1c";
  if (kind === "chains") {
    for (const cx of [22, W - 24]) {
      const sway = Math.round(Math.sin(time * 1.8 + cx) * 2);
      for (let y = -4; y < 74; y += 7) {
        ctx.fillRect(cx + sway, y, 4, 5);
        ctx.fillRect(cx + sway + 1, y + 5, 2, 2);
      }
    }
  } else if (kind === "ferns") {
    const sway = Math.round(Math.sin(time * 2.4) * 2);
    for (let i = 0; i < 6; i += 1) {
      const lx = i * 9;
      ctx.fillRect(lx + sway, H - 14 - (5 - i) * 3, 5, 18);
      ctx.fillRect(W - 8 - lx - sway, H - 14 - (5 - i) * 3, 5, 18);
    }
  } else if (kind === "girders") {
    ctx.fillRect(0, 0, 14, H);
    ctx.fillRect(W - 14, 0, 14, H);
    ctx.fillRect(0, 0, W, 9);
    for (let y = 14; y < H; y += 28) {
      ctx.fillRect(14, y, 4, 3);
      ctx.fillRect(W - 18, y, 4, 3);
    }
  } else {
    drawDefaultForegroundSilhouettes(ctx, W, H, time);
  }
  ctx.restore();
}

function drawDefaultForegroundSilhouettes(ctx, W, H, time) {
  const sway = Math.round(Math.sin(time * 1.6) * 1);
  ctx.fillStyle = "#0d0b1c";
  ctx.fillRect(0, 0, 10, H);
  ctx.fillRect(W - 10, 0, 10, H);
  ctx.fillRect(10, H - 16 + sway, 18, 16);
  ctx.fillRect(W - 28, H - 16 - sway, 18, 16);
}

export function drawVolumetricGodRays(ctx, W, H, time, color = "#ffe7a3", count = 4) {
  if (ctx.__pipelineId && ctx.__pipelineId !== "PIXEL_HD2D") {
    for (let i = 0; i < count; i += 1) {
      const bx = W * (0.16 + (i / Math.max(1, count - 1)) * 0.68) + Math.sin(time * 0.45 + i * 1.3) * 14;
      drawSmoothVolumetricCone(ctx, null, bx, -6, bx + 42, H * 0.92, 14, 48, color, 0.14);
    }
    return;
  }
  for (let i = 0; i < count; i += 1) {
    const bx = W * (0.16 + (i / Math.max(1, count - 1)) * 0.68) + Math.sin(time * 0.45 + i * 1.3) * 14;
    drawBayerLightCone(ctx, bx, -6, bx + 42, H * 0.9, 14, 46, color, 0.14);
  }
}

export function drawVolumetricSpotlight(ctx, glowCtx, srcX, srcY, dstX, dstY, topW, botW, color, alpha = 0.18) {
  if (ctx.__pipelineId && ctx.__pipelineId !== "PIXEL_HD2D") {
    drawSmoothVolumetricCone(ctx, glowCtx, srcX, srcY, dstX, dstY, topW, botW, color, alpha);
    return;
  }
  drawBayerLightCone(ctx, srcX, srcY, dstX, dstY, topW, botW, color, alpha);
}

export function drawStagePixelSprite(rc, spriteId, frameIdx, x, y, scale = 1, flipX = false, opts = {}) {
  drawPixelSprite(rc.ctx, spriteId, frameIdx, x, y, scale, flipX, opts);
}

/**
 * Multi-Frame 32-Bit Articulated Pixel Avatar with Dithered Shadow, Secondary Motion,
 * Soot/Static/Flash States, Crown, Role Class Sprite Selection, and Crisp Pixel Nameplate.
 */
export function drawArticulatedAvatar(
  ctx,
  glowCtx,
  opts = {}
) {
  if (ctx.__pipelineId && ctx.__pipelineId !== "PIXEL_HD2D") {
    drawNativePipelineAvatar(ctx, glowCtx, ctx.__pipelineId, opts);
    return;
  }
  const {
    x = 0,
    y = 0,
    scale = 1,
    color = "#3c84f5",
    label = "",
    pose = "idle",
    anim = 0,
    soot = false,
    staticGlitch = false,
    crowned = false,
    flash = false,
    roleClass = ""
  } = opts;
  const ix = Math.round(x);
  const iy = Math.round(y);
  const frame = Math.floor(anim * 7) % 6;
  const isRed = color.includes("ef44") || color.includes("f43f") || color.includes("dc26") || color.includes("fb71") || color.includes("d926");

  let spriteId = "knight_rune";
  let flipX = false;
  if (roleClass === "striker") spriteId = "knight_striker";
  else if (roleClass === "medic") spriteId = "knight_medic";
  else if (roleClass === "tank") spriteId = "knight_tank";
  else if (pose === "pull_left") {
    spriteId = "hero_puller_red";
    flipX = false;
  } else if (pose === "pull_right") {
    spriteId = "hero_puller_blue";
    flipX = false;
  } else if (isRed) {
    spriteId = "knight_striker";
  }

  const jump = pose === "cheer" ? Math.round(Math.abs(Math.sin(anim * 8)) * 4) : 0;
  drawDitheredShadow(ctx, ix, iy + Math.round(7 * scale), Math.round(6 * scale), Math.max(1, Math.round(2 * scale)));
  drawPixelSprite(ctx, spriteId, frame, ix, iy - jump, scale, flipX, {
    flash,
    sx: jump > 2 ? 0.92 : 1,
    sy: jump > 2 ? 1.08 : 1
  });

  if (soot) {
    ctx.fillStyle = "rgba(21, 19, 41, 0.72)";
    ctx.fillRect(ix - 5, iy - 5, 10, 9);
  }
  if (staticGlitch) {
    ctx.fillStyle = "#ff7a8a";
    ctx.fillRect(ix - 6, iy - 4 + (frame % 5), 12, 1);
    ctx.fillStyle = "#8cf2ff";
    ctx.fillRect(ix - 5, iy + (frame % 4), 10, 1);
  }
  if (crowned) {
    drawPixelSprite(ctx, "golden_crown", frame, ix, iy - Math.round(10 * scale) - jump, Math.max(1, scale * 0.85));
  }

  if (label && !ctx.__isReflection && !ctx.__isPreview) {
    const clean = String(label).trim().slice(0, 18);
    if (clean) {
      const ly = iy + Math.round(9 * scale);
      if (ctx.__hiDpiQueue) {
        ctx.__hiDpiQueue.push({
          kind: "nameplate",
          x: ix,
          y: ly,
          text: clean,
          textColor: "#fdf6e2",
          borderColor: color || "#8cf2ff",
          row: 0
        });
      } else {
        ctx.save();
        ctx.imageSmoothingEnabled = true;
        ctx.font = '800 10px "Plus Jakarta Sans", "Nunito", system-ui, sans-serif';
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        const tw = Math.min(84, Math.ceil((ctx.measureText?.(clean)?.width || clean.length * 6) + 10));
        ctx.fillStyle = "rgba(13, 11, 28, 0.88)";
        ctx.fillRect(Math.round(ix - tw * 0.5), ly, tw, 13);
        ctx.fillStyle = "#fdf6e2";
        ctx.fillText(clean, ix, ly + 7, tw - 6);
        ctx.restore();
      }
    }
  }
}

export function drawDiegeticBar(
  ctx,
  glowCtx,
  opts
) {
  if (ctx.__pipelineId && ctx.__pipelineId !== "PIXEL_HD2D") {
    drawNativePipelineBar(ctx, glowCtx, ctx.__pipelineId, opts);
    return;
  }
  const {
    x,
    y,
    w,
    h,
    ratio = 0,
    colorA = "#12a8c9",
    colorB = "#8cf2ff",
    label = "",
    valueText = "",
    segments = 0,
    glow = true
  } = opts;
  const ix = Math.round(x);
  const iy = Math.round(y);
  const iw = Math.max(12, Math.round(w));
  const ih = Math.max(7, Math.round(h));
  const clamped = Math.max(0, Math.min(1, Number(ratio) || 0));

  ctx.save();
  ctx.fillStyle = "#0d0b1c";
  ctx.fillRect(ix - 1, iy - 1, iw + 2, ih + 2);
  ctx.fillStyle = "#191c33";
  ctx.fillRect(ix, iy, iw, ih);
  ctx.fillStyle = "#4a5670";
  ctx.fillRect(ix, iy, iw, 1);

  if (clamped > 0.005) {
    const fw = Math.max(2, Math.round((iw - 2) * clamped));
    ctx.fillStyle = colorA;
    ctx.fillRect(ix + 1, iy + 1, fw, ih - 2);
    ctx.fillStyle = colorB;
    ctx.fillRect(ix + 1, iy + 1, fw, Math.max(1, Math.floor((ih - 2) * 0.45)));
    ctx.fillStyle = "#fdf6e2";
    ctx.fillRect(ix + 1, iy + 1, Math.max(1, fw - 1), 1);

    if (glowCtx && glow && clamped > 0.5) {
      glowCtx.fillStyle = colorB;
      glowCtx.fillRect(ix + 1, iy + 1, fw, ih - 2);
    }
  }

  if (segments > 1) {
    ctx.fillStyle = "#0d0b1c";
    for (let s = 1; s < segments; s += 1) {
      const sx = Math.round(ix + (iw / segments) * s);
      ctx.fillRect(sx, iy + 1, 1, ih - 2);
    }
  }

  if ((label || valueText) && !ctx.__isReflection && !ctx.__isPreview) {
    if (ctx.__hiDpiQueue) {
      ctx.__hiDpiQueue.push({
        kind: "bar_hud",
        x: ix,
        y: iy,
        w: iw,
        h: ih,
        label: String(label || ""),
        valueText: String(valueText || ""),
        labelColor: "#fdf6e2",
        valueColor: "#fff0a6",
        accentColor: colorB
      });
    } else {
      const fs = Math.max(9, Math.min(12, ih));
      ctx.imageSmoothingEnabled = true;
      ctx.font = `900 ${fs}px "Plus Jakarta Sans", "Nunito", system-ui, sans-serif`;
      ctx.textBaseline = "middle";
      ctx.lineJoin = "round";
      ctx.strokeStyle = "#0d0b1c";
      ctx.lineWidth = 2.5;
      const midY = iy + ih * 0.5 + 0.5;
      if (label) {
        ctx.textAlign = "left";
        ctx.strokeText(label, ix + 4, midY);
        ctx.fillStyle = "#fdf6e2";
        ctx.fillText(label, ix + 4, midY);
      }
      if (valueText) {
        ctx.textAlign = "right";
        ctx.strokeText(valueText, ix + iw - 4, midY);
        ctx.fillStyle = "#fff0a6";
        ctx.fillText(valueText, ix + iw - 4, midY);
      }
    }
  }
  ctx.restore();
}

export function drawHolographicGrid(ctx, glowCtx, W, H, horizonY, time, color = "#3c84f5", scrollSpeed = 24) {
  if (ctx.__pipelineId && ctx.__pipelineId !== "PIXEL_HD2D") {
    ctx.save();
    ctx.strokeStyle = color;
    ctx.lineWidth = 1.1;
    const shift = (time * scrollSpeed) % 14;
    for (let row = 0; row < 12; row += 1) {
      const p = Math.pow((row + (shift / 14)) / 12, 1.85);
      const y = horizonY + (H - horizonY) * p;
      ctx.globalAlpha = 0.14 + p * 0.36;
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(W, y);
      ctx.stroke();
    }
    for (let i = -8; i <= 8; i += 1) {
      const xTop = W * 0.5 + i * 16;
      const xBot = W * 0.5 + i * 74;
      ctx.globalAlpha = 0.24;
      ctx.beginPath();
      ctx.moveTo(xTop, horizonY);
      ctx.lineTo(xBot, H);
      ctx.stroke();
    }
    ctx.restore();
    if (glowCtx) {
      glowCtx.save();
      glowCtx.strokeStyle = color;
      glowCtx.globalAlpha = 0.32;
      glowCtx.lineWidth = 2;
      glowCtx.beginPath();
      glowCtx.moveTo(0, horizonY);
      glowCtx.lineTo(W, horizonY);
      glowCtx.stroke();
      glowCtx.restore();
    }
    return;
  }
  const hy = Math.round(horizonY);
  ctx.save();
  ctx.fillStyle = color;
  ctx.globalAlpha = 0.28;
  const shift = (time * scrollSpeed) % 12;
  for (let y = hy; y < H; y += Math.max(3, Math.round((y - hy) * 0.22 + 3))) {
    ctx.fillRect(0, Math.round(y + shift * 0.3), W, 1);
  }
  for (let i = -5; i <= 5; i += 1) {
    const x0 = Math.round(W * 0.5 + i * 18);
    const x1 = Math.round(W * 0.5 + i * 62);
    ctx.fillRect(Math.round((x0 + x1) * 0.5), hy, 1, H - hy);
  }
  ctx.restore();
}

export function drawCausticLiquid(ctx, glowCtx, x, y, w, h, fillRatio, colorTop, colorBot, time) {
  const clamped = Math.max(0.05, Math.min(1, fillRatio));
  const lh = Math.max(2, h * clamped);
  const ly = y + h - lh;
  if (ctx.__pipelineId && ctx.__pipelineId !== "PIXEL_HD2D") {
    ctx.save();
    const grad = ctx.createLinearGradient(x, ly, x, y + h);
    grad.addColorStop(0, colorTop || "#8cf2ff");
    grad.addColorStop(1, colorBot || "#184e77");
    ctx.beginPath();
    ctx.moveTo(x, y + h);
    ctx.lineTo(x, ly);
    const steps = 8;
    for (let i = 1; i <= steps; i += 1) {
      const px = x + (w / steps) * i;
      const py = ly + Math.sin(time * 5.2 + i * 1.1) * 1.8;
      ctx.lineTo(px, py);
    }
    ctx.lineTo(x + w, y + h);
    ctx.closePath();
    ctx.fillStyle = grad;
    ctx.fill();
    ctx.strokeStyle = "#fdf6e2";
    ctx.globalAlpha = 0.65;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    for (let i = 0; i <= steps; i += 1) {
      const px = x + (w / steps) * i;
      const py = ly + Math.sin(time * 5.2 + i * 1.1) * 1.8;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.stroke();
    ctx.restore();
    if (glowCtx) {
      glowCtx.save();
      glowCtx.fillStyle = hexAlpha(colorTop || "#8cf2ff", 0.42);
      glowCtx.fillRect(x, ly, w, lh);
      glowCtx.restore();
    }
    return;
  }
  fillTiledRect(ctx, "caustic_water", x, Math.round(ly), w, Math.round(lh), {
    frame: Math.floor(time * 7),
    topTrim: colorTop || "#bef8ff"
  });
}

// Crisp 16x16 Pixel-Art Crest Renderer (Zero SVG, Zero Emoji, Zero Smooth Vector Blur)
const CREST_GRIDS = {
  crown: [
    "y...yY...y",
    "Yy.yYYy.yY",
    "YYYYYYYYYY",
    "YCRYYYYTCY",
    "YYYYYYYYYY"
  ],
  shield: [
    "..UUUUUU..",
    ".UtWWWWtU.",
    ".UtUUUUU..",
    "..UtUUU...",
    "...UUU....",
    "....U....."
  ],
  sword: [
    "........IW",
    ".......IWI",
    "......IWI.",
    "..Y..IWI..",
    "...YIWI...",
    "..HYY.....",
    ".H..Y....."
  ],
  medic: [
    "...JJJJ...",
    "...JWJJ...",
    "JJJJWJJJJJ",
    "JWWWWWWWWJ",
    "JJJJJJJJJJ",
    "...JJJJ...",
    "...JJJJ..."
  ],
  rope: [
    "....yY....",
    "RRRyWWyUUU",
    "CCCCyYUUUU",
    "....yY...."
  ],
  catapult: [
    ".AA.......",
    "AAhh......",
    "...hh..SS.",
    "....hhhhSS",
    "..HHHHHHHH",
    ".SS......S"
  ],
  boat: [
    "........RR",
    ".......RCY",
    "RRRRRRRRRR",
    ".RYYYYYYR.",
    "..RRRRRR.."
  ],
  pegboard: [
    ".Y..Y..Y..",
    "...C......",
    "..Y..CC.Y.",
    ".Y.....Y..",
    "TTTTTTTTTT"
  ],
  reactor: [
    "..TTTTTT..",
    ".T..tt..T.",
    "T..tWWt..T",
    "T..tWWt..T",
    ".T..tt..T.",
    "..TTTTTT.."
  ],
  mecha: [
    ".O......O.",
    "OOSSSSSSOO",
    ".StWWWWtS.",
    ".SSSSSSSS.",
    "..SS..SS.."
  ],
  cauldron: [
    "..j..v..j.",
    ".SSSSSSSS.",
    "SjjjjjjjjS",
    "SVVVVVVVVS",
    ".SSSSSSSS."
  ],
  boss: [
    "R........R",
    "CR..RR..RC",
    ".CCCCCCCC.",
    ".CCyWWyCC.",
    "..CCCCCC.."
  ],
  minecart: [
    "..yYttVv..",
    "LLLLLLLLLL",
    ".SMMMMMMS.",
    "..SS..SS.."
  ],
  lava: [
    "....yW....",
    "...yAAy...",
    "..OOOOOO..",
    ".RRRRRRRR.",
    "SSSSSSSSSS"
  ],
  ufo: [
    "...tttt...",
    ".SSSSSSSS.",
    "SMjYMMYjMS",
    "..jjjjjj..",
    ".jjjjjjjj."
  ],
  meteor: [
    ".......yAA",
    ".....yAAOO",
    "..hhhhhOO.",
    ".hHHHHhh..",
    "..hhhhh..."
  ],
  ramen: [
    "..yyyyyy..",
    "WWWWWWWWWW",
    "RRRRRRRRRR",
    ".RYYYYYYR.",
    "..RRRRRR.."
  ],
  laser: [
    "C........C",
    ".CC....CC.",
    "...CCCC...",
    ".CC....CC.",
    "C........C"
  ],
  balloon: [
    "..CCCCCC..",
    ".CYYYYYYC.",
    ".CFFFFFFC.",
    "..CCCCCC..",
    "...hhhh..."
  ],
  broadcast: [
    "..T....T..",
    ".T.yWWy.T.",
    "T..yYYy..T",
    ".T..TT..T.",
    "....TT...."
  ],
  prism: [
    "....WW....",
    "...TYYT...",
    "..TWYYWT..",
    ".TYYYYYYT.",
    "TTTTTTTTTT"
  ],
  domino: [
    ".TTTTTTTT.",
    ".TW..T.WT.",
    ".T...T..T.",
    ".TW..T.WT.",
    ".TTTTTTTT."
  ],
  sumo: [
    "..YYYYYY..",
    ".TWWWWWWY.",
    "TWYYYYYYWT",
    ".YWWWWWWY.",
    "..YYYYYY.."
  ],
  sandcastle: [
    "Y.Y.YY.Y.Y",
    "YYYYYYYYYY",
    ".YYYYYYYY.",
    ".YYYTTYYY.",
    "TTTTTTTTTT"
  ],
  torch: [
    "....YW....",
    "...YWWY...",
    "....YY....",
    "....HH....",
    "....HH...."
  ],
  origami: [
    "Y........Y",
    "YY..WW..YY",
    ".YYYYYYYY.",
    "..YYYYYY..",
    "....YY...."
  ],
  puppet: [
    "..YYYYYY..",
    "..T.YY.T..",
    "...WWWW...",
    "..YYYYYY..",
    ".Y..YY..Y."
  ],
  magnet: [
    ".WW....WW.",
    ".TT....TT.",
    ".TT....TT.",
    "..TTTTTT..",
    "...TTTT..."
  ],
  seesaw: [
    ".YY......W",
    "YYYY....WW",
    "TTTTTTTTTT",
    "....YY....",
    "...YYYY..."
  ],
  kite: [
    "....YY....",
    "..YYWWYY..",
    ".YYYYYYYY.",
    "...YYYY...",
    "....T..T.."
  ],
  vault: [
    "..YYYYYY..",
    ".YTTWWTTY.",
    ".YTWYYWTY.",
    ".YTTWWTTY.",
    "..YYYYYY.."
  ],
  lighthouse: [
    "...YWWY...",
    "TT..YY..TT",
    "....TT....",
    "...TTTT...",
    "..TTTTTT.."
  ],
  skyline: [
    "..TT..YY..",
    "..TW..YW..",
    "TTTW..YWTT",
    "TWTW..YWTW",
    "TTTTTTTTTT"
  ],
  abyss: [
    "...YYYY...",
    "..YWWWWY..",
    "..YTTTTY..",
    ".TTTTTTTT.",
    "..T.TT.T.."
  ],
  orchestra: [
    "....YYYYYY",
    "....Y....Y",
    "....Y....Y",
    "..YYY..YYY",
    "..YY...YY."
  ],
  ant: [
    ".Y......Y.",
    "..TT..TT..",
    ".TTTTTTTT.",
    "..T.TT.T..",
    ".T......T."
  ],
  chameleon: [
    "..TTTTTT..",
    ".TWTTTTTT.",
    "TTTTTTTTYY",
    "..T....TYY",
    "........YY"
  ],
  claw: [
    "....SS....",
    "..SSSSSS..",
    ".TT....TT.",
    ".T..YY..T.",
    "..TT..TT.."
  ],
  pinball: [
    ".T..YY..T.",
    "..TT..TT..",
    "....WW....",
    "YY......YY",
    "..YY..YY.."
  ],
  spintop: [
    "....YY....",
    ".TTTTTTTT.",
    "TTWWWWWWTT",
    "..TTTTTT..",
    "....YY...."
  ],
  turf: [
    "..YY..TT..",
    ".YYYYTTTT.",
    "..YYWWTT..",
    ".TTTTYYYY.",
    "..TT..YY.."
  ],
  signal: [
    ".T......T.",
    "T.Y.WW.Y.T",
    "T.Y.WW.Y.T",
    ".T......T.",
    "....TT...."
  ],
  crane: [
    "YYYYYYYYYY",
    ".H.....T..",
    ".H....TTT.",
    ".H...TTTTT",
    "HHH..TTTTT"
  ],
  wager: [
    "...YYYY...",
    ".YYWWWWYY.",
    ".YYWYYWYY.",
    ".YYWWWWYY.",
    "...YYYY..."
  ],
  mosaic: [
    "YYTTWWYYTT",
    "YYTTWWYYTT",
    "TTWWYYTTWW",
    "TTWWYYTTWW",
    "WWYYTTWWYY"
  ],
  agent: [
    "...TTTT...",
    ".TTTTTTTT.",
    "..WW..WW..",
    "...YYYY...",
    "..TTTTTT.."
  ],
  hivemind: [
    "TT......YY",
    "TT..TT..YY",
    "TT..TT..YY",
    "TT..TT..YY",
    "TTTTTTTTYY"
  ],
  bluff: [
    ".YYYYYYYY.",
    ".YWWWWWWY.",
    ".YWTTTTWY.",
    ".YWWYYWWY.",
    ".YYYYYYYY."
  ],
  potato: [
    "......YYW.",
    "...TTTT...",
    "..TWWWWT..",
    "..TTTTTT..",
    "...TTTT..."
  ],
  auction: [
    ".YYYY.....",
    ".YYYYHH...",
    ".....HHH..",
    "......HHH.",
    "TTTTTTTTTT"
  ],
  stock: [
    "........YW",
    ".....YY.Y.",
    "..TT.Y....",
    ".T..T.....",
    "T........."
  ],
  kitchen: [
    "..WWWWWW..",
    ".WWWWWWWW.",
    "..WWWWWW..",
    "..YYYYYY..",
    "..TTTTTT.."
  ]
};

export function drawProceduralCrest(ctx, cx, cy, size, kind, primary = "#3c84f5", accent = "#f7c631") {
  const alias = kind === "tank" ? "shield" : kind === "striker" ? "sword" : kind;
  const grid = CREST_GRIDS[alias] || CREST_GRIDS.broadcast;
  const rows = grid.length;
  const cols = grid[0].length;
  const px = Math.max(1, Math.floor(size / Math.max(rows, cols)));
  const startX = Math.round(cx - (cols * px) * 0.5);
  const startY = Math.round(cy - (rows * px) * 0.5);

  const mapCol = (ch) => {
    if (ch === ".") return null;
    if (ch === "W") return "#fdf6e2";
    if (ch === "Y" || ch === "y" || ch === "A") return accent;
    if (ch === "S" || ch === "M" || ch === "L") return "#6d7da6";
    if (ch === "H" || ch === "h") return "#9e5527";
    return primary;
  };

  ctx.save();
  ctx.imageSmoothingEnabled = false;
  for (let r = 0; r < rows; r += 1) {
    for (let c = 0; c < cols; c += 1) {
      const col = mapCol(grid[r][c]);
      if (!col) continue;
      ctx.fillStyle = "#0d0b1c";
      ctx.fillRect(startX + c * px - 1, startY + r * px - 1, px + 2, px + 2);
    }
  }
  for (let r = 0; r < rows; r += 1) {
    for (let c = 0; c < cols; c += 1) {
      const col = mapCol(grid[r][c]);
      if (!col) continue;
      ctx.fillStyle = col;
      ctx.fillRect(startX + c * px, startY + r * px, px, px);
    }
  }
  ctx.restore();
}

export function createModeCrestCanvas(kind, size = 32, primary = "#3c84f5", accent = "#f7c631") {
  const cvs = document.createElement("canvas");
  const dpr = Math.min(2, typeof window !== "undefined" ? window.devicePixelRatio || 1 : 1);
  cvs.width = Math.round(size * dpr);
  cvs.height = Math.round(size * dpr);
  cvs.style.width = `${size}px`;
  cvs.style.height = `${size}px`;
  cvs.style.imageRendering = "pixelated";
  const ctx = cvs.getContext("2d");
  if (ctx) {
    ctx.imageSmoothingEnabled = false;
    ctx.scale(dpr, dpr);
    drawProceduralCrest(ctx, size * 0.5, size * 0.5, size * 0.86, kind, primary, accent);
  }
  return cvs;
}

function traceRoundedRect(ctx, x, y, w, h, r) {
  const rad = Math.max(0, Math.min(r, w * 0.5, h * 0.5));
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.lineTo(x + w - rad, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + rad);
  ctx.lineTo(x + w, y + h - rad);
  ctx.quadraticCurveTo(x + w, y + h, x + w - rad, y + h);
  ctx.lineTo(x + rad, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - rad);
  ctx.lineTo(x, y + rad);
  ctx.quadraticCurveTo(x, y, x + rad, y);
  ctx.closePath();
}

function drawClimaxPixelBanner(ctx, pw, ph, modeState, time) {
  const winner = modeState.climax_winner;
  const isLoss = winner === "coop_loss";
  const bannerColor = isLoss ? "#ff7a8a" : "#fff0a6";
  let title = "STAGE CLIMAX!";
  if (winner === "coop_win") title = "CO-OP VICTORY!";
  else if (winner === "coop_loss") title = "MISSION FAILED!";
  else {
    const teamMeta = (modeState.teams_meta || []).find((t) => t.id === winner);
    title = teamMeta ? `${teamMeta.name.toUpperCase()} WINS!` : `CHAMPION: ${String(winner).toUpperCase()}`;
  }

  const sc = Math.max(1, Math.min(pw / 640, ph / 360));
  const boxW = Math.min(Math.round(pw * 0.88), Math.round(440 * sc));
  const boxH = Math.round(66 * sc);
  const pulse = 1 + Math.sin(time * 5.5) * 0.018;
  ctx.save();
  ctx.imageSmoothingEnabled = true;
  ctx.translate(Math.round(pw * 0.5), Math.round(ph * 0.16));
  ctx.scale(pulse, pulse);
  traceRoundedRect(ctx, -boxW * 0.5, -boxH * 0.5, boxW, boxH, Math.round(10 * sc));
  ctx.fillStyle = "rgba(13, 11, 28, 0.94)";
  ctx.fill();
  ctx.strokeStyle = bannerColor;
  ctx.lineWidth = Math.max(2, Math.round(3 * sc));
  ctx.stroke();

  const titleFs = Math.max(16, Math.round(22 * sc));
  ctx.font = `900 ${titleFs}px "Plus Jakarta Sans", "Nunito", system-ui, sans-serif`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.lineJoin = "round";
  ctx.strokeStyle = "#0d0b1c";
  ctx.lineWidth = Math.max(3, Math.round(titleFs * 0.24));
  ctx.strokeText(title, 0, Math.round(-8 * sc), boxW - 24 * sc);
  ctx.fillStyle = bannerColor;
  ctx.fillText(title, 0, Math.round(-8 * sc), boxW - 24 * sc);

  if (modeState.climax_reason) {
    const subFs = Math.max(11, Math.round(13 * sc));
    ctx.font = `800 ${subFs}px "Plus Jakarta Sans", "Nunito", system-ui, sans-serif`;
    ctx.fillStyle = "#cfe2f5";
    ctx.fillText(String(modeState.climax_reason).slice(0, 68), 0, Math.round(16 * sc), boxW - 24 * sc);
  }
  ctx.restore();
}
