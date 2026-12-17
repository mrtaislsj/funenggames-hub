// Pixel32Engine — Shared HD-2D 10-Layer 32-Bit Pixel-Art Compositing Pipeline
// Internal Pixel Buffers:
//   - 480x270 (16:9 Host Projector widescreen)
//   - 480x360 (4:3 Student iPad safe stage)
//   - 160x90  (Launch cartridge live mini-preview)
// iPad 60 FPS Discipline: DPR capped at <= 2, dt clamped <= 0.05, startup texture/sprite pre-bake,
// document.hidden RAF auto-pause, and IntersectionObserver offscreen preview pausing.
// Mandatory 10-Layer Stack (L0..L9) executed every frame.
// Strictly ZERO SVG elements, ZERO Unicode emojis, and ZERO pure black/white shading ramps.

import {
  CAMPAIGN_PALETTES,
  drawBayerBackdrop,
  drawCrtMicroLines,
  drawDitheredShadow,
  drawPixelCallout,
  drawPixelSprite,
  prebakeAllPixelAssets
} from "./PixelAtlas32.js";
import { PixelVFX } from "./PixelVFX.js";

export const HOST_W = 480;
export const HOST_H = 270;
export const IPAD_W = 480;
export const IPAD_H = 360;
export const PREVIEW_W = 160;
export const PREVIEW_H = 90;

export function clampDisplayDpr(rawDpr = null) {
  const d = rawDpr !== null ? Number(rawDpr) : typeof window !== "undefined" ? window.devicePixelRatio || 1 : 1;
  return Math.min(Math.max(1, d || 1), 2);
}

export function clampFrameDt(elapsedSec) {
  return Math.max(0.001, Math.min(0.05, Number(elapsedSec) || 0.016));
}

function makeCanvasBuffer(w, h, alpha = true, factory = null) {
  if (typeof factory === "function") {
    return factory(w, h, alpha);
  }
  if (typeof document !== "undefined" && typeof document.createElement === "function") {
    const cvs = document.createElement("canvas");
    cvs.width = w;
    cvs.height = h;
    const ctx = cvs.getContext("2d", { alpha });
    if (ctx) ctx.imageSmoothingEnabled = false;
    return { cvs, ctx };
  }
  return { cvs: null, ctx: null };
}

export class Pixel32Engine {
  constructor(
    canvas,
    {
      audio = null,
      aspect = "16:9",
      isPreview = false,
      observeVisibility = false,
      bufferFactory = null
    } = {}
  ) {
    this.canvas = canvas;
    this.ctx = canvas?.getContext ? canvas.getContext("2d", { alpha: false }) : null;
    if (this.ctx) this.ctx.imageSmoothingEnabled = false;

    this.audio = audio;
    this.vfx = new PixelVFX();
    this.isPreview = Boolean(isPreview);
    this.aspect = aspect === "4:3" ? "4:3" : "16:9";
    this._bufferFactory = bufferFactory;

    prebakeAllPixelAssets();

    this.virtW = HOST_W;
    this.virtH = this.aspect === "4:3" ? IPAD_H : HOST_H;
    this.bufW = this.isPreview ? PREVIEW_W : this.virtW;
    this.bufH = this.isPreview ? PREVIEW_H : this.virtH;

    const mainBuf = makeCanvasBuffer(this.bufW, this.bufH, false, bufferFactory);
    this.pixelCanvas = mainBuf.cvs;
    this.pixelCtx = mainBuf.ctx;

    const reflBuf = makeCanvasBuffer(this.virtW, this.virtH, true, bufferFactory);
    this.reflectCanvas = reflBuf.cvs;
    this.reflectCtx = reflBuf.ctx;

    const lmw = Math.max(80, Math.round(this.bufW * 0.5));
    const lmh = Math.max(45, Math.round(this.bufH * 0.5));
    const lmBuf = makeCanvasBuffer(lmw, lmh, true, bufferFactory);
    this.lightmapCanvas = lmBuf.cvs;
    this.lightmapCtx = lmBuf.ctx;

    const glowBuf = makeCanvasBuffer(lmw, lmh, true, bufferFactory);
    this.glowCanvas = glowBuf.cvs;
    this.glowCtx = glowBuf.ctx;

    const blurBuf = makeCanvasBuffer(lmw, lmh, true, bufferFactory);
    this.bloomBlurCanvas = blurBuf.cvs;
    this.bloomBlurCtx = blurBuf.ctx;

    const chBuf = makeCanvasBuffer(this.bufW, this.bufH, false, bufferFactory);
    this.chromaCanvas = chBuf.cvs;
    this.chromaCtx = chBuf.ctx;

    this.lights = [];
    this.ambientColor = "#130f2b";
    this.ambientAlpha = 0.26;
    this.crtOpacity = 0.04;

    this.sceneId = "";
    this.sceneRenderer = null;
    this.sceneRegistry = new Map();
    this.state = {};
    this.lastEventSeq = 0;

    // Frame & 10-layer telemetry for verification audits
    this.time = 0;
    this.frameCount = 0;
    this.lastLayerMask = 0;
    this.running = false;
    this.isInViewport = true;
    this.rafId = 0;
    this.lastTs = 0;
    this.dpr = clampDisplayDpr();

    this._resizeObserver = null;
    this._intersectionObserver = null;
    this._observeVisibility = Boolean(observeVisibility || isPreview);
    this._onWindowResize = () => this.resize();
    this._tickBound = (now) => this._onRaf(now);
    this._onVisibilityChange = () => this._syncRunLoop();
  }

  setAspect(nextAspect) {
    const norm = nextAspect === "4:3" ? "4:3" : "16:9";
    if (this.aspect === norm) return;
    this.aspect = norm;
    this.virtH = norm === "4:3" ? IPAD_H : HOST_H;
    this.bufH = this.isPreview ? PREVIEW_H : this.virtH;
    const lmw = Math.max(80, Math.round(this.bufW * 0.5));
    const lmh = Math.max(45, Math.round(this.bufH * 0.5));
    if (this.pixelCanvas) this.pixelCanvas.height = this.bufH;
    if (this.reflectCanvas) this.reflectCanvas.height = this.virtH;
    if (this.chromaCanvas) this.chromaCanvas.height = this.bufH;
    if (this.lightmapCanvas) {
      this.lightmapCanvas.width = lmw;
      this.lightmapCanvas.height = lmh;
    }
    if (this.glowCanvas) {
      this.glowCanvas.width = lmw;
      this.glowCanvas.height = lmh;
    }
    if (this.bloomBlurCanvas) {
      this.bloomBlurCanvas.width = lmw;
      this.bloomBlurCanvas.height = lmh;
    }
    if (this.pixelCtx) this.pixelCtx.imageSmoothingEnabled = false;
    if (this.reflectCtx) this.reflectCtx.imageSmoothingEnabled = false;
    this.resize();
  }

  registerScenes(sceneMap) {
    if (!sceneMap) return;
    for (const [id, impl] of Object.entries(sceneMap)) {
      this.sceneRegistry.set(id, impl);
    }
    if (this.sceneId && this.sceneRegistry.has(this.sceneId)) {
      this.sceneRenderer = this.sceneRegistry.get(this.sceneId);
    }
  }

  // Compatibility alias with LIVE StageRenderer
  registerModes(modeMap) {
    this.registerScenes(modeMap);
  }

  setScene(sceneId) {
    const next = String(sceneId || "");
    if (this.sceneId !== next) {
      this.sceneId = next;
      this.vfx.reset();
      this.lastEventSeq = 0;
    }
    this.sceneRenderer = this.sceneRegistry.get(this.sceneId) || null;
    if (this.sceneRenderer?.onEnter) {
      this.sceneRenderer.onEnter(this);
    }
  }

  setMode(modeId) {
    this.setScene(modeId);
  }

  updateState(nextState) {
    this.state = nextState || {};
    if (this.state.campaignId && this.state.campaignId !== this.sceneId && this.sceneRegistry.has(this.state.campaignId)) {
      this.setScene(this.state.campaignId);
    }
    const events = this.state.events;
    if (Array.isArray(events) && events.length > 0) {
      for (const ev of events) {
        const seq = Number(ev.seq) || 0;
        if (seq > this.lastEventSeq) {
          this.lastEventSeq = seq;
          if (this.sceneRenderer?.onEvent) {
            this.sceneRenderer.onEvent(ev, this);
          }
        }
      }
    }
  }

  resize() {
    if (!this.canvas) return;
    this.dpr = clampDisplayDpr();
    if (this.isPreview) {
      if (this.canvas.width !== PREVIEW_W || this.canvas.height !== PREVIEW_H) {
        this.canvas.width = PREVIEW_W;
        this.canvas.height = PREVIEW_H;
      }
      return;
    }
    const rect = typeof this.canvas.getBoundingClientRect === "function" ? this.canvas.getBoundingClientRect() : null;
    const cssW = Math.max(240, Math.round(rect?.width || this.bufW));
    const cssH = Math.max(160, Math.round(rect?.height || this.bufH));
    const targetW = Math.round(cssW * this.dpr);
    const targetH = Math.round(cssH * this.dpr);
    if (this.canvas.width !== targetW || this.canvas.height !== targetH) {
      this.canvas.width = targetW;
      this.canvas.height = targetH;
    }
  }

  _shouldAnimate() {
    if (!this.running) return false;
    if (typeof document !== "undefined" && document.hidden) return false;
    if (this._observeVisibility && !this.isInViewport) return false;
    return true;
  }

  _syncRunLoop() {
    if (this._shouldAnimate()) {
      if (!this.rafId && typeof requestAnimationFrame === "function") {
        this.lastTs = typeof performance !== "undefined" ? performance.now() : Date.now();
        this.rafId = requestAnimationFrame(this._tickBound);
      }
    } else if (this.rafId && typeof cancelAnimationFrame === "function") {
      cancelAnimationFrame(this.rafId);
      this.rafId = 0;
    }
  }

  _onRaf(now) {
    this.rafId = 0;
    if (!this._shouldAnimate()) return;
    const dt = clampFrameDt((now - this.lastTs) / 1000);
    this.lastTs = now;
    this._frame(dt);
    this._syncRunLoop();
  }

  start() {
    if (this.running) return;
    this.running = true;
    this.resize();

    if (!this.isPreview && typeof ResizeObserver === "function" && this.canvas) {
      this._resizeObserver = new ResizeObserver(() => this.resize());
      this._resizeObserver.observe(this.canvas);
    }
    if (this._observeVisibility && typeof IntersectionObserver === "function" && this.canvas) {
      this._intersectionObserver = new IntersectionObserver(
        (entries) => {
          for (const entry of entries) {
            if (entry.target === this.canvas) {
              this.isInViewport = entry.isIntersecting && entry.intersectionRatio > 0;
              this._syncRunLoop();
            }
          }
        },
        { threshold: [0, 0.05] }
      );
      this._intersectionObserver.observe(this.canvas);
    }
    if (typeof window !== "undefined") {
      window.addEventListener("resize", this._onWindowResize);
    }
    if (typeof document !== "undefined") {
      document.addEventListener("visibilitychange", this._onVisibilityChange);
    }
    this._syncRunLoop();
  }

  stop() {
    this.running = false;
    if (this.rafId && typeof cancelAnimationFrame === "function") {
      cancelAnimationFrame(this.rafId);
      this.rafId = 0;
    }
    if (this._resizeObserver) {
      this._resizeObserver.disconnect();
      this._resizeObserver = null;
    }
    if (this._intersectionObserver) {
      this._intersectionObserver.disconnect();
      this._intersectionObserver = null;
    }
    if (typeof window !== "undefined") {
      window.removeEventListener("resize", this._onWindowResize);
    }
    if (typeof document !== "undefined") {
      document.removeEventListener("visibilitychange", this._onVisibilityChange);
    }
  }

  setAmbient(color = "#130f2b", alpha = 0.26) {
    this.ambientColor = color;
    this.ambientAlpha = Math.max(0, Math.min(0.68, alpha));
  }

  addLight(x, y, radius, color = "#ffe49e", intensity = 0.75, flicker = 0.08) {
    if (radius <= 1) return;
    const fl = flicker > 0 ? 1 + Math.sin(this.time * 13.3 + x * 0.27) * flicker : 1;
    this.lights.push({
      x,
      y,
      r: radius * fl,
      color,
      intensity: Math.max(0.05, Math.min(1, intensity * fl))
    });
  }

  /**
   * Layer 6 Scanline-Rippled Reflections (+/-1-2px per-row sine displacement)
   * on lava channels, wet bazaar stone, or polished floors.
   */
  drawScanlineReflection(targetCtx, surfaceY, height, alpha = 0.28, rippleAmp = 1.6, drawFn) {
    if (!this.reflectCtx || typeof drawFn !== "function" || height <= 2) return;
    const rCtx = this.reflectCtx;
    const vw = this.virtW;
    const vh = this.virtH;
    rCtx.setTransform(1, 0, 0, 1, 0, 0);
    rCtx.clearRect(0, 0, vw, vh);
    rCtx.imageSmoothingEnabled = false;
    drawFn(rCtx);

    const sy = Math.round(surfaceY);
    const maxRows = Math.min(Math.round(height), vh - sy);
    if (maxRows <= 1) return;

    targetCtx.save();
    targetCtx.imageSmoothingEnabled = false;
    for (let row = 0; row < maxRows; row += 1) {
      const srcY = sy - 1 - row;
      if (srcY < 0 || srcY >= vh) continue;
      const fade = 1 - row / maxRows;
      const dx = Math.round(Math.sin(row * 0.52 + this.time * 5.4) * rippleAmp);
      targetCtx.globalAlpha = alpha * fade;
      if (this.reflectCanvas) {
        targetCtx.drawImage(this.reflectCanvas, 0, srcY, vw, 1, dx, sy + row, vw, 1);
      }
    }
    targetCtx.restore();
  }

  renderSingleFrame(rawDt = 0.016) {
    this._frame(clampFrameDt(rawDt));
  }

  _computeTension() {
    const st = this.state || {};
    let tension = 0;
    const hpRatio = st.bossMaxHp > 0 ? st.bossHp / st.bossMaxHp : 1;
    if (hpRatio <= 0.3) tension = 0.72;
    else if (hpRatio <= 0.65) tension = 0.34;
    if (st.telegraph?.active && st.telegraph.remainingSec <= 5) {
      tension = Math.max(tension, (5 - Math.max(0, st.telegraph.remainingSec)) / 5);
    }
    return Math.max(0, Math.min(1, tension));
  }

  _frame(clampedDt) {
    const simDt = this.vfx.step(clampedDt);
    this.time += simDt;
    this.frameCount += 1;
    this.lights.length = 0;
    this.ambientColor = "#130f2b";
    this.ambientAlpha = 0.25;

    const pCtx = this.pixelCtx;
    const gCtx = this.glowCtx;
    const outCtx = this.ctx;
    if (!pCtx || !outCtx) return;

    const vw = this.virtW;
    const vh = this.virtH;
    const scaleBufX = this.bufW / vw;
    const scaleBufY = this.bufH / vh;
    const gw = this.glowCanvas ? this.glowCanvas.width : Math.round(this.bufW * 0.5);
    const gh = this.glowCanvas ? this.glowCanvas.height : Math.round(this.bufH * 0.5);
    const scaleGlowX = gw / vw;
    const scaleGlowY = gh / vh;

    pCtx.setTransform(1, 0, 0, 1, 0, 0);
    pCtx.imageSmoothingEnabled = false;
    pCtx.fillStyle = "#0d0b1c";
    pCtx.fillRect(0, 0, this.bufW, this.bufH);

    if (gCtx) {
      gCtx.setTransform(1, 0, 0, 1, 0, 0);
      gCtx.clearRect(0, 0, gw, gh);
    }

    const zoom = this.vfx.zoomSpring.value;
    const camX = this.vfx.camOffsetX;
    const camY = this.vfx.camOffsetY;

    const setParallax = (parallax = 1) => {
      const z = 1 + (zoom - 1) * parallax;
      const ox = Math.round(camX * parallax);
      const oy = Math.round(camY * parallax);

      pCtx.setTransform(1, 0, 0, 1, 0, 0);
      pCtx.translate(this.bufW * 0.5, this.bufH * 0.5);
      pCtx.scale(scaleBufX * z, scaleBufY * z);
      pCtx.translate(-vw * 0.5 + ox, -vh * 0.5 + oy);

      if (gCtx) {
        gCtx.setTransform(1, 0, 0, 1, 0, 0);
        gCtx.translate(gw * 0.5, gh * 0.5);
        gCtx.scale(scaleGlowX * z, scaleGlowY * z);
        gCtx.translate(-vw * 0.5 + ox, -vh * 0.5 + oy);
      }
    };

    const tension = this._computeTension();
    const rc = {
      ctx: pCtx,
      glowCtx: gCtx,
      engine: this,
      vfx: this.vfx,
      audio: this.audio,
      time: this.time,
      dt: simDt,
      rawDt: clampedDt,
      tension,
      isPreview: this.isPreview,
      aspect: this.aspect,
      state: this.state,
      W: vw,
      H: vh,
      setAmbient: (col, a) => this.setAmbient(col, a),
      addLight: (x, y, r, col, inten, fl) => this.addLight(x, y, r, col, inten, fl),
      drawScanlineReflection: (sy, h, a, amp, fn) => this.drawScanlineReflection(pCtx, sy, h, a, amp, fn)
    };

    const r = this.sceneRenderer;
    if (r?.step) r.step(rc);

    let mask = 0;

    // Layer 0 — Dithered Atmospheric Dome
    setParallax(0.06);
    if (r?.renderLayer0) r.renderLayer0(rc);
    else drawBayerBackdrop(pCtx, vw, vh, CAMPAIGN_PALETTES.obsidian_banquet.phases[1].sky, tension);
    mask |= 1 << 0;

    // Layer 1 — Far Horizon Landmarks
    setParallax(0.16);
    if (r?.renderLayer1) r.renderLayer1(rc);
    mask |= 1 << 1;

    // Layer 2 — Mid-Far Parallax Scenery
    setParallax(0.34);
    if (r?.renderLayer2) r.renderLayer2(rc);
    mask |= 1 << 2;

    // Layer 3 — Volumetric Light Shafts & Weather Plane
    setParallax(0.54);
    if (r?.renderLayer3) r.renderLayer3(rc);
    mask |= 1 << 3;

    // Layer 4 — Living Background Details
    setParallax(0.76);
    if (r?.renderLayer4) r.renderLayer4(rc);
    mask |= 1 << 4;

    // Layer 5 — Midground Playable Arena
    setParallax(1.0);
    if (r?.renderLayer5) r.renderLayer5(rc);
    mask |= 1 << 5;

    // Layer 6 — Scanline-Rippled Reflections & Contact Shadows
    if (r?.renderLayer6) r.renderLayer6(rc);
    mask |= 1 << 6;

    // Layer 7 — Multi-Frame Active Pixel Entities + Entity VFX
    if (r?.renderLayer7) r.renderLayer7(rc);
    this.vfx.renderLayer(pCtx, gCtx, 7);
    mask |= 1 << 7;

    // Layer 8 — Foreground Silhouette & Depth-Pass Particles
    setParallax(1.18);
    if (r?.renderLayer8) r.renderLayer8(rc);
    this.vfx.renderLayer(pCtx, gCtx, 8);
    mask |= 1 << 8;

    // Layer 9 — HD-2D Dynamic Lighting, Bloom & Post-FX
    setParallax(1.0);
    if (r?.renderLayer9) r.renderLayer9(rc);
    this._applyDynamicLightmap(vw, vh);

    const pw = this.canvas?.width || this.bufW;
    const ph = this.canvas?.height || this.bufH;
    outCtx.setTransform(1, 0, 0, 1, 0, 0);
    outCtx.imageSmoothingEnabled = false;
    outCtx.fillStyle = "#0d0b1c";
    outCtx.fillRect(0, 0, pw, ph);

    const fitScale = Math.min(pw / this.bufW, ph / this.bufH);
    const dstW = Math.max(1, Math.round(this.bufW * fitScale));
    const dstH = Math.max(1, Math.round(this.bufH * fitScale));
    const dstX = Math.round((pw - dstW) * 0.5);
    const dstY = Math.round((ph - dstH) * 0.5);
    if (this.pixelCanvas) {
      outCtx.drawImage(this.pixelCanvas, dstX, dstY, dstW, dstH);
    }

    // Downsampled Additive Bloom Composite
    if (this.bloomBlurCtx && this.glowCanvas && this.bloomBlurCanvas) {
      this.bloomBlurCtx.setTransform(1, 0, 0, 1, 0, 0);
      this.bloomBlurCtx.clearRect(0, 0, this.bloomBlurCanvas.width, this.bloomBlurCanvas.height);
      if ("filter" in this.bloomBlurCtx) {
        this.bloomBlurCtx.filter = this.isPreview ? "blur(3px)" : "blur(6px)";
      }
      this.bloomBlurCtx.drawImage(this.glowCanvas, 0, 0);
      if ("filter" in this.bloomBlurCtx) {
        this.bloomBlurCtx.filter = "none";
      }

      outCtx.save();
      outCtx.globalCompositeOperation = "lighter";
      outCtx.imageSmoothingEnabled = true;
      outCtx.globalAlpha = 0.64;
      outCtx.drawImage(this.bloomBlurCanvas, dstX, dstY, dstW, dstH);
      outCtx.globalAlpha = 0.26;
      outCtx.drawImage(this.glowCanvas, dstX, dstY, dstW, dstH);
      outCtx.restore();
    }

    // 2-Frame RGB Chromatic Aberration + Warm Ivory Flash on Phase Breaks & Crit Finishes
    if (this.vfx.chromatic > 0.03 && this.chromaCtx && this.chromaCanvas && this.pixelCanvas) {
      const shift = Math.max(1, Math.round(this.vfx.chromatic * (this.isPreview ? 2 : 5) * this.dpr));
      this.chromaCtx.setTransform(1, 0, 0, 1, 0, 0);
      this.chromaCtx.imageSmoothingEnabled = false;
      this.chromaCtx.drawImage(this.pixelCanvas, 0, 0);
      outCtx.save();
      outCtx.imageSmoothingEnabled = false;
      outCtx.globalCompositeOperation = "lighter";
      outCtx.globalAlpha = Math.min(0.26, this.vfx.chromatic * 0.22);
      outCtx.drawImage(this.chromaCanvas, dstX - shift, dstY, dstW, dstH);
      outCtx.drawImage(this.chromaCanvas, dstX + shift, dstY + 1, dstW, dstH);
      outCtx.restore();
    }

    if (this.vfx.flashAlpha > 0.01) {
      outCtx.save();
      outCtx.globalAlpha = this.vfx.flashAlpha;
      outCtx.fillStyle = this.vfx.flashColor;
      outCtx.fillRect(0, 0, pw, ph);
      outCtx.restore();
    }

    if (!this.isPreview && this.crtOpacity > 0) {
      drawCrtMicroLines(outCtx, pw, ph, this.crtOpacity);
    }

    if (typeof outCtx.createRadialGradient === "function") {
      const vig = outCtx.createRadialGradient(
        pw * 0.5,
        ph * 0.5,
        Math.min(pw, ph) * 0.36,
        pw * 0.5,
        ph * 0.5,
        Math.max(pw, ph) * 0.78
      );
      vig.addColorStop(0, "rgba(13, 11, 28, 0)");
      vig.addColorStop(1, "rgba(11, 9, 24, 0.44)");
      outCtx.fillStyle = vig;
      outCtx.fillRect(0, 0, pw, ph);
    }

    mask |= 1 << 9;
    this.lastLayerMask = mask;
  }

  _applyDynamicLightmap(vw, vh) {
    const lmCtx = this.lightmapCtx;
    if (!lmCtx || !this.lightmapCanvas || !this.pixelCtx || this.ambientAlpha <= 0.01) return;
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

    lmCtx.globalCompositeOperation = "destination-out";
    const gCtx = this.glowCtx;
    const gx = this.glowCanvas ? this.glowCanvas.width / vw : sx;
    const gy = this.glowCanvas ? this.glowCanvas.height / vh : sy;
    if (gCtx) gCtx.setTransform(1, 0, 0, 1, 0, 0);

    for (let i = 0; i < this.lights.length; i += 1) {
      const L = this.lights[i];
      const lx = L.x * sx;
      const ly = L.y * sy;
      const lr = Math.max(2, L.r * sx);

      if (typeof lmCtx.createRadialGradient === "function") {
        const hole = lmCtx.createRadialGradient(lx, ly, 0, lx, ly, lr);
        hole.addColorStop(0, `rgba(253, 246, 226, ${Math.min(1, L.intensity * 1.15)})`);
        hole.addColorStop(0.55, `rgba(253, 246, 226, ${L.intensity * 0.55})`);
        hole.addColorStop(1, "rgba(253, 246, 226, 0)");
        lmCtx.globalAlpha = 1;
        lmCtx.fillStyle = hole;
        lmCtx.beginPath();
        lmCtx.arc(lx, ly, lr, 0, Math.PI * 2);
        lmCtx.fill();
      }

      if (gCtx && typeof gCtx.createRadialGradient === "function") {
        const bx = L.x * gx;
        const by = L.y * gy;
        const br = Math.max(2, L.r * gx);
        const bloomGrad = gCtx.createRadialGradient(bx, by, 0, bx, by, br);
        bloomGrad.addColorStop(0, L.color);
        bloomGrad.addColorStop(0.45, L.color);
        bloomGrad.addColorStop(1, "rgba(13, 11, 28, 0)");
        gCtx.save();
        gCtx.globalAlpha = L.intensity * 0.56;
        gCtx.fillStyle = bloomGrad;
        gCtx.beginPath();
        gCtx.arc(bx, by, br, 0, Math.PI * 2);
        gCtx.fill();
        gCtx.restore();
      }
    }

    this.pixelCtx.save();
    this.pixelCtx.setTransform(1, 0, 0, 1, 0, 0);
    this.pixelCtx.imageSmoothingEnabled = false;
    this.pixelCtx.drawImage(this.lightmapCanvas, 0, 0, this.bufW, this.bufH);
    this.pixelCtx.restore();
  }
}

export const StageRenderer = Pixel32Engine;

/* =========================================================================
   PREVIEW STAGE MANAGER (160x90 LIVE CARTRIDGE PREVIEWS WITH INTERSECTIONOBSERVER)
   ========================================================================= */

export class PreviewStageManager {
  constructor() {
    this.entries = [];
  }

  mount(canvas, sceneMap, sceneId, buildDemoStateFn) {
    if (!canvas) return null;
    canvas.width = PREVIEW_W;
    canvas.height = PREVIEW_H;
    canvas.style.imageRendering = "pixelated";

    const engine = new Pixel32Engine(canvas, {
      aspect: "16:9",
      isPreview: true,
      observeVisibility: true
    });
    engine.registerScenes(sceneMap);
    engine.setScene(sceneId);

    const origFrame = engine._frame.bind(engine);
    engine._frame = (dt) => {
      if (typeof buildDemoStateFn === "function") {
        engine.updateState(buildDemoStateFn(engine.time, sceneId));
      }
      origFrame(dt);
    };

    engine.start();
    this.entries.push(engine);
    return engine;
  }

  destroy() {
    for (const eng of this.entries) {
      eng.stop();
    }
    this.entries.length = 0;
  }
}

/* =========================================================================
   SHARED PIXEL RAID HELPERS (NAMEPLATES, STUDENT HEROES, DIEGETIC BARS)
   ========================================================================= */

export function formatClassNameplate(player) {
  if (!player) return "PLAYER";
  const name = String(player.display_name || player.displayName || player.login_id || "PLAYER").trim();
  const cls = String(player.class_name || player.class || "").trim().toUpperCase();
  const rawNum = player.class_number ?? player.classNumber ?? "";
  const numStr = rawNum !== "" && rawNum !== null && rawNum !== undefined ? String(rawNum).trim().padStart(2, "0") : "";
  const badge = cls && numStr ? `${cls}${numStr}` : numStr || cls;
  return badge ? `${name} · ${badge}` : name;
}

export function drawRaidStudentAvatar(
  ctx,
  {
    x = 0,
    y = 0,
    scale = 1.5,
    role = "striker",
    nameplate = "",
    pose = "idle",
    time = 0,
    flash = false,
    shieldFlash = false,
    crowned = false
  } = {}
) {
  const ix = Math.round(x);
  const iy = Math.round(y);
  const spriteId =
    role === "medic" ? "student_medic" : role === "tank" ? "student_tank" : "student_striker";
  let frame = Math.floor(time * 6.5) % 4;
  if (pose === "attack") frame = 4 + (Math.floor(time * 12) % 2);
  else if (pose === "cheer") frame = 6 + (Math.floor(time * 10) % 2);

  const bob = pose === "cheer" ? Math.round(Math.abs(Math.sin(time * 8)) * 4) : 0;
  drawDitheredShadow(ctx, ix, iy + Math.round(9 * scale), Math.round(7 * scale), Math.max(2, Math.round(2 * scale)));
  drawPixelSprite(ctx, spriteId, frame, ix, iy - bob, scale, false, {
    flash,
    sx: bob > 2 ? 0.92 : 1,
    sy: bob > 2 ? 1.08 : 1
  });

  if (shieldFlash) {
    ctx.save();
    ctx.strokeStyle = "#8cf2ff";
    ctx.lineWidth = 1;
    ctx.strokeRect(ix - Math.round(9 * scale), iy - Math.round(10 * scale), Math.round(18 * scale), Math.round(20 * scale));
    ctx.restore();
  }

  if (crowned) {
    drawPixelSprite(ctx, "golden_crown", Math.floor(time * 6), ix, iy - Math.round(11 * scale) - bob, Math.max(1, scale * 0.8));
  }

  if (nameplate) {
    ctx.save();
    ctx.font = '800 6px "Nunito", "Orbitron", sans-serif';
    ctx.textAlign = "center";
    const clean = String(nameplate).slice(0, 20);
    const tw = Math.min(86, Math.max(28, Math.ceil((ctx.measureText?.(clean)?.width || clean.length * 4) + 6)));
    const ly = iy + Math.round(10 * scale);
    ctx.fillStyle = "rgba(13, 11, 28, 0.88)";
    ctx.fillRect(Math.round(ix - tw * 0.5), ly, tw, 8);
    ctx.fillStyle = role === "medic" ? "#8cf0b6" : role === "tank" ? "#8cf2ff" : "#ffe49e";
    ctx.fillText(clean, ix, ly + 6);
    ctx.restore();
  }
}

export function drawPixelGaugeBar(
  ctx,
  glowCtx,
  { x, y, w, h, ratio = 1, colorMain = "#c9244d", colorTop = "#ff96a8", segments = 3, label = "", valueText = "" }
) {
  const ix = Math.round(x);
  const iy = Math.round(y);
  const iw = Math.max(16, Math.round(w));
  const ih = Math.max(7, Math.round(h));
  const clamped = Math.max(0, Math.min(1, Number(ratio) || 0));

  ctx.save();
  ctx.fillStyle = "#0d0b1c";
  ctx.fillRect(ix - 1, iy - 1, iw + 2, ih + 2);
  ctx.fillStyle = "#191c33";
  ctx.fillRect(ix, iy, iw, ih);
  ctx.fillStyle = "#53628f";
  ctx.fillRect(ix, iy, iw, 1);

  if (clamped > 0.004) {
    const fw = Math.max(2, Math.round((iw - 2) * clamped));
    ctx.fillStyle = colorMain;
    ctx.fillRect(ix + 1, iy + 1, fw, ih - 2);
    ctx.fillStyle = colorTop;
    ctx.fillRect(ix + 1, iy + 1, fw, Math.max(1, Math.floor((ih - 2) * 0.42)));
    ctx.fillStyle = "#fdf6e2";
    ctx.fillRect(ix + 1, iy + 1, Math.max(1, fw - 1), 1);

    if (glowCtx && clamped > 0.15) {
      glowCtx.fillStyle = colorTop;
      glowCtx.fillRect(Math.round(ix * 0.5), Math.round(iy * 0.5), Math.max(2, Math.round(fw * 0.5)), Math.max(2, Math.round(ih * 0.5)));
    }
  }

  if (segments > 1) {
    ctx.fillStyle = "#0d0b1c";
    for (let s = 1; s < segments; s += 1) {
      const sx = Math.round(ix + (iw / segments) * s);
      ctx.fillRect(sx, iy + 1, 1, ih - 2);
    }
  }

  if (label) {
    drawPixelCallout(ctx, ix + Math.round(iw * 0.5), iy - 5, label, "#fdf6e2", 0.72);
  }
  if (valueText) {
    ctx.font = '900 7px "Orbitron", monospace';
    ctx.textAlign = "right";
    ctx.fillStyle = "#fff0a6";
    ctx.fillText(valueText, ix + iw - 3, iy + ih - 2);
  }
  ctx.restore();
}
