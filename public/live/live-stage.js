// Shared AAA 5-Layer 2D/2.5D HTML5 Canvas StageRenderer + Procedural Art Kit
// Virtual 1600x900 Stage, DPR Scaling, Clamped dt <= 0.05, Offscreen Downsampled Bloom,
// Dynamic Light Halos, RGB Chromatic Aberration, and 100% Vector-Free Procedural Icons & Avatars.
// Strictly ZERO Unicode emojis and ZERO SVG elements anywhere in this module.

import { VFXEngine } from "./live-vfx.js";
import {
  drawBayerBackdrop,
  drawPainterlyGrainOverlay,
  drawPixelSprite,
  prebakeAllPixelSprites
} from "./live-pixel-atlas.js";

export const STAGE_W = 1600;
export const STAGE_H = 900;
export const PIXEL32_W = 480;
export const PIXEL32_H = 360;

export const ART_STYLE_META = Object.freeze({
  pixel32: Object.freeze({ id: "pixel32", badge: "32-BIT PIXEL", bloomBoost: 0.76 }),
  neon_volumetric: Object.freeze({ id: "neon_volumetric", badge: "NEON BLOOM", bloomBoost: 1.0 }),
  painted_epic: Object.freeze({ id: "painted_epic", badge: "PAINTED EPIC", bloomBoost: 0.72 }),
  tactile_studio: Object.freeze({ id: "tactile_studio", badge: "TACTILE FX", bloomBoost: 0.84 })
});

export class StageRenderer {
  constructor(canvas, { audio = null } = {}) {
    this.canvas = canvas;
    this.ctx = canvas.getContext("2d", { alpha: false });
    this.audio = audio;
    this.vfx = new VFXEngine();

    prebakeAllPixelSprites();

    // 480x360 internal 4:3 pixel buffer for `pixel32` 32-Bit Arcade Pixel-Art pass
    this.pixelCanvas = document.createElement("canvas");
    this.pixelCanvas.width = PIXEL32_W;
    this.pixelCanvas.height = PIXEL32_H;
    this.pixelCtx = this.pixelCanvas.getContext("2d", { alpha: false });
    if (this.pixelCtx) {
      this.pixelCtx.imageSmoothingEnabled = false;
    }

    // Offscreen downsampled glow buffer for real-time bloom (0.35x virtual stage)
    this.glowCanvas = document.createElement("canvas");
    this.glowCanvas.width = Math.round(STAGE_W * 0.35);
    this.glowCanvas.height = Math.round(STAGE_H * 0.35);
    this.glowCtx = this.glowCanvas.getContext("2d");

    // Secondary blur pass buffer so bloom works identically across Safari/Chrome/Firefox
    this.bloomBlurCanvas = document.createElement("canvas");
    this.bloomBlurCanvas.width = this.glowCanvas.width;
    this.bloomBlurCanvas.height = this.glowCanvas.height;
    this.bloomBlurCtx = this.bloomBlurCanvas.getContext("2d");

    // Offscreen chromatic aberration snapshot buffer (0.5x for zero-lag RGB channel shift)
    this.chromaCanvas = document.createElement("canvas");
    this.chromaCanvas.width = Math.round(STAGE_W * 0.5);
    this.chromaCanvas.height = Math.round(STAGE_H * 0.5);
    this.chromaCtx = this.chromaCanvas.getContext("2d");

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
    this.pixelW = STAGE_W;
    this.pixelH = STAGE_H;

    // Persistent foreground dust motes (Layer 4)
    this.motes = Array.from({ length: 34 }, (_, i) => ({
      x: ((i * 271) % STAGE_W),
      y: ((i * 193) % STAGE_H),
      r: 1.3 + (i % 4) * 0.75,
      vx: -12 + (i % 7) * 4,
      vy: -18 - (i % 5) * 6,
      phase: i * 0.7
    }));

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
    if (this.modeId !== next) {
      this.modeId = next;
      this.vfx.reset();
      this.lastEventSeq = 0;
    }
    this.modeRenderer = this.modeRegistry.get(this.modeId) || null;
    if (this.modeRenderer?.onEnter) {
      this.modeRenderer.onEnter(this);
    }
  }

  updateSnapshot(snapshot) {
    this.snapshot = snapshot;
    const roomMode = snapshot?.room?.game_mode || "classic";
    if (roomMode !== this.modeId) {
      this.setMode(roomMode);
    }

    const events = snapshot?.room?.mode_state?.events;
    if (Array.isArray(events) && events.length > 0) {
      if (this.lastEventSeq === 0) {
        // On initial mount, catch up to prior events except the very latest fresh one (< 1.8s old)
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
    const cssW = Math.max(320, Math.round(rect.width || STAGE_W));
    const cssH = Math.max(200, Math.round(rect.height || STAGE_H));
    this.dpr = Math.min(2, window.devicePixelRatio || 1);
    const targetW = Math.round(cssW * this.dpr);
    const targetH = Math.round(cssH * this.dpr);
    if (this.canvas.width !== targetW || this.canvas.height !== targetH) {
      this.canvas.width = targetW;
      this.canvas.height = targetH;
      this.pixelW = targetW;
      this.pixelH = targetH;
    }
  }

  start() {
    if (this.running) return;
    this.running = true;
    this.resize();
    if (typeof ResizeObserver === "function") {
      this._resizeObserver = new ResizeObserver(() => this.resize());
      this._resizeObserver.observe(this.canvas);
    }
    window.addEventListener("resize", this._onWindowResize);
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
    if (this.rafId) {
      cancelAnimationFrame(this.rafId);
      this.rafId = 0;
    }
    if (this._resizeObserver) {
      this._resizeObserver.disconnect();
      this._resizeObserver = null;
    }
    window.removeEventListener("resize", this._onWindowResize);
    if (typeof document !== "undefined") {
      document.removeEventListener("visibilitychange", this._onVisibilityChange);
    }
  }

  addLightHalo(x, y, radius, color, alpha = 0.55) {
    const g = this.glowCtx;
    if (!g || radius <= 1) return;
    g.save();
    g.globalAlpha = alpha;
    const grad = g.createRadialGradient(x, y, 0, x, y, radius);
    grad.addColorStop(0, color);
    grad.addColorStop(0.45, color);
    grad.addColorStop(1, "rgba(0,0,0,0)");
    g.fillStyle = grad;
    g.beginPath();
    g.arc(x, y, radius, 0, Math.PI * 2);
    g.fill();
    g.restore();
  }

  _frame(rawDt) {
    const simDt = this.vfx.step(rawDt);
    this.time += simDt;

    for (const m of this.motes) {
      m.x = (m.x + m.vx * simDt + STAGE_W) % STAGE_W;
      m.y = (m.y + m.vy * simDt + STAGE_H) % STAGE_H;
    }

    const ctx = this.ctx;
    const glowCtx = this.glowCtx;
    const pw = this.canvas.width;
    const ph = this.canvas.height;

    // Clear glow buffer and set virtual coordinate scale (0.35x)
    glowCtx.setTransform(1, 0, 0, 1, 0, 0);
    glowCtx.clearRect(0, 0, this.glowCanvas.width, this.glowCanvas.height);
    const gs = this.glowCanvas.width / STAGE_W;

    // Compute cover/fit transform from virtual 1600x900 onto high-DPI physical canvas
    const scale = Math.max(pw / STAGE_W, ph / STAGE_H);
    const ox = (pw - STAGE_W * scale) * 0.5;
    const oy = (ph - STAGE_H * scale) * 0.5;

    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = "#050811";
    ctx.fillRect(0, 0, pw, ph);

    const zoom = this.vfx.zoomSpring.value;
    const camX = this.vfx.camOffsetX;
    const camY = this.vfx.camOffsetY;
    const camRot = this.vfx.camAngle;

    const artStyle = this.modeRenderer?.artStyle || "neon_volumetric";
    const styleMeta = ART_STYLE_META[artStyle] || ART_STYLE_META.neon_volumetric;
    const isPixel32 = artStyle === "pixel32" && Boolean(this.pixelCtx);
    const drawCtx = isPixel32 ? this.pixelCtx : ctx;

    const applyStageTransform = (targetCtx, baseScaleX, baseScaleY, baseOx, baseOy, parallax = 1) => {
      targetCtx.setTransform(1, 0, 0, 1, 0, 0);
      targetCtx.translate(baseOx + (STAGE_W * baseScaleX) * 0.5, baseOy + (STAGE_H * baseScaleY) * 0.5);
      const z = 1 + (zoom - 1) * parallax;
      targetCtx.scale(baseScaleX * z, baseScaleY * z);
      if (parallax > 0.25 && Math.abs(camRot) > 0.0001) {
        targetCtx.rotate(camRot * parallax);
      }
      targetCtx.translate(-STAGE_W * 0.5 + camX * parallax, -STAGE_H * 0.5 + camY * parallax);
    };

    const pScaleX = isPixel32 ? PIXEL32_W / STAGE_W : scale;
    const pScaleY = isPixel32 ? PIXEL32_H / STAGE_H : scale;
    const pOx = isPixel32 ? 0 : ox;
    const pOy = isPixel32 ? 0 : oy;

    if (isPixel32) {
      this.pixelCtx.setTransform(1, 0, 0, 1, 0, 0);
      this.pixelCtx.imageSmoothingEnabled = false;
      this.pixelCtx.fillStyle = "#090a14";
      this.pixelCtx.fillRect(0, 0, PIXEL32_W, PIXEL32_H);
    }

    const rc = {
      ctx: drawCtx,
      hiCtx: ctx,
      glowCtx,
      stage: this,
      vfx: this.vfx,
      audio: this.audio,
      time: this.time,
      dt: simDt,
      rawDt,
      artStyle,
      isPixelPass: isPixel32,
      snapshot: this.snapshot,
      modeState: this.snapshot?.room?.mode_state || {},
      room: this.snapshot?.room || {},
      players: this.snapshot?.players || [],
      W: STAGE_W,
      H: STAGE_H
    };

    if (this.modeRenderer?.step) {
      this.modeRenderer.step(rc);
    }

    // PASS 0: Deep Backdrop (0.15x camera parallax)
    applyStageTransform(drawCtx, pScaleX, pScaleY, pOx, pOy, 0.15);
    applyStageTransform(glowCtx, gs, gs, 0, 0, 0.15);
    if (this.modeRenderer?.renderLayer0) {
      this.modeRenderer.renderLayer0(rc);
    } else {
      renderFallbackBackdrop(rc);
    }

    // PASS 1: Far Parallax & Volumetric God-Rays (0.45x camera parallax)
    applyStageTransform(drawCtx, pScaleX, pScaleY, pOx, pOy, 0.45);
    applyStageTransform(glowCtx, gs, gs, 0, 0, 0.45);
    if (this.modeRenderer?.renderLayer1) {
      this.modeRenderer.renderLayer1(rc);
    }

    // PASS 2: Midground Interactive Arena Structures (1.0x camera parallax)
    applyStageTransform(drawCtx, pScaleX, pScaleY, pOx, pOy, 1.0);
    applyStageTransform(glowCtx, gs, gs, 0, 0, 1.0);
    if (this.modeRenderer?.renderLayer2) {
      this.modeRenderer.renderLayer2(rc);
    }

    // PASS 3: Active Entities, Diegetic UI & Layer-3 Particles (1.0x camera parallax)
    if (this.modeRenderer?.renderLayer3) {
      this.modeRenderer.renderLayer3(rc);
    }
    this.vfx.renderLayer(drawCtx, glowCtx, 3);

    // Upscale 480x360 pixel32 buffer crisply onto main high-DPI canvas with nearest-neighbor filtering
    if (isPixel32) {
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.save();
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(this.pixelCanvas, ox, oy, STAGE_W * scale, STAGE_H * scale);
      ctx.restore();
    } else if (artStyle === "painted_epic") {
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      drawPainterlyGrainOverlay(ctx, pw, ph, 0.15);
    }

    // PASS 4: High-DPI Foreground Dust Motes, Layer-4 Callouts/Particles, Real-Time Bloom, Chromatic Aberration & Vignette
    rc.ctx = ctx;
    rc.isPixelPass = false;
    applyStageTransform(ctx, scale, scale, ox, oy, 1.18);
    applyStageTransform(glowCtx, gs, gs, 0, 0, 1.18);
    this._renderForegroundMotes(rc);
    if (this.modeRenderer?.renderLayer4) {
      this.modeRenderer.renderLayer4(rc);
    }
    this.vfx.renderLayer(ctx, glowCtx, 4);

    // Composite Downsampled Real-Time Bloom Buffer over Main Canvas
    this.bloomBlurCtx.setTransform(1, 0, 0, 1, 0, 0);
    this.bloomBlurCtx.clearRect(0, 0, this.bloomBlurCanvas.width, this.bloomBlurCanvas.height);
    if ("filter" in this.bloomBlurCtx) {
      this.bloomBlurCtx.filter = "blur(9px)";
    }
    this.bloomBlurCtx.drawImage(this.glowCanvas, 0, 0);
    if ("filter" in this.bloomBlurCtx) {
      this.bloomBlurCtx.filter = "none";
    }

    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    ctx.globalAlpha = 0.78 * styleMeta.bloomBoost;
    ctx.drawImage(this.bloomBlurCanvas, ox, oy, STAGE_W * scale, STAGE_H * scale);
    ctx.globalAlpha = 0.36 * styleMeta.bloomBoost;
    ctx.drawImage(this.glowCanvas, ox, oy, STAGE_W * scale, STAGE_H * scale);
    ctx.restore();

    // Brief RGB Chromatic Aberration Offset on Heavy Impacts
    if (this.vfx.chromatic > 0.02) {
      const shift = Math.round(this.vfx.chromatic * 9 * this.dpr);
      if (shift >= 1) {
        this.chromaCtx.setTransform(1, 0, 0, 1, 0, 0);
        this.chromaCtx.clearRect(0, 0, this.chromaCanvas.width, this.chromaCanvas.height);
        this.chromaCtx.drawImage(this.canvas, 0, 0, this.chromaCanvas.width, this.chromaCanvas.height);
        ctx.save();
        ctx.globalCompositeOperation = "lighter";
        ctx.globalAlpha = Math.min(0.26, this.vfx.chromatic * 0.24);
        ctx.drawImage(this.chromaCanvas, -shift, 0, pw, ph);
        ctx.drawImage(this.chromaCanvas, shift, Math.round(shift * 0.35), pw, ph);
        ctx.restore();
      }
    }

    // Impact Flash & Cinematic Edge Vignette
    if (this.vfx.flashAlpha > 0.01) {
      ctx.save();
      ctx.globalAlpha = this.vfx.flashAlpha;
      ctx.fillStyle = this.vfx.flashColor;
      ctx.fillRect(0, 0, pw, ph);
      ctx.restore();
    }

    const vig = ctx.createRadialGradient(
      pw * 0.5,
      ph * 0.5,
      Math.min(pw, ph) * 0.34,
      pw * 0.5,
      ph * 0.5,
      Math.max(pw, ph) * 0.76
    );
    vig.addColorStop(0, "rgba(0,0,0,0)");
    vig.addColorStop(1, "rgba(2, 6, 18, 0.56)");
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, pw, ph);

    // Climax Victory / Defeat Diegetic Banner if mode reached a climax
    const winner = rc.modeState?.climax_winner;
    if (winner) {
      applyStageTransform(ctx, scale, scale, ox, oy, 1.0);
      drawClimaxBanner(ctx, rc.modeState, this.time);
    }
  }

  _renderForegroundMotes(rc) {
    const { ctx, glowCtx, time, modeState } = rc;
    const tint = modeState?.teams_meta?.[0]?.color || "#7dd3fc";
    ctx.save();
    for (const m of this.motes) {
      const pulse = 0.35 + 0.35 * Math.sin(time * 2.2 + m.phase);
      ctx.globalAlpha = pulse * 0.55;
      ctx.fillStyle = "#e2e8f0";
      ctx.beginPath();
      ctx.arc(m.x, m.y, m.r, 0, Math.PI * 2);
      ctx.fill();
      if (m.r > 2.4) {
        glowCtx.save();
        glowCtx.globalAlpha = pulse * 0.35;
        glowCtx.fillStyle = tint;
        glowCtx.beginPath();
        glowCtx.arc(m.x, m.y, m.r * 3, 0, Math.PI * 2);
        glowCtx.fill();
        glowCtx.restore();
      }
    }
    ctx.restore();
  }
}

/* =========================================================================
   PROCEDURAL VECTOR-FREE ART LIBRARY (100% CANVAS GEOMETRY, 0 SVG, 0 EMOJI)
   ========================================================================= */

function renderFallbackBackdrop({ ctx, W, H, time }) {
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, "#080f24");
  g.addColorStop(0.55, "#111c3a");
  g.addColorStop(1, "#070b17");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);

  ctx.save();
  ctx.globalAlpha = 0.14;
  const neb = ctx.createRadialGradient(
    W * (0.5 + Math.sin(time * 0.25) * 0.12),
    H * 0.38,
    30,
    W * 0.5,
    H * 0.42,
    560
  );
  neb.addColorStop(0, "#38bdf8");
  neb.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = neb;
  ctx.fillRect(0, 0, W, H);
  ctx.restore();
}

export function drawVolumetricGodRays(ctx, W, H, time, color = "rgba(255,244,214,0.09)", count = 5) {
  ctx.save();
  for (let i = 0; i < count; i += 1) {
    const baseX = W * (0.14 + (i / Math.max(1, count - 1)) * 0.72) + Math.sin(time * 0.35 + i * 1.4) * 45;
    const topW = 46 + (i % 3) * 22;
    const botW = topW * 3.4;
    const skew = 140 + Math.cos(time * 0.22 + i) * 35;
    const grad = ctx.createLinearGradient(baseX, 0, baseX + skew, H * 0.88);
    grad.addColorStop(0, color);
    grad.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(baseX - topW * 0.5, -20);
    ctx.lineTo(baseX + topW * 0.5, -20);
    ctx.lineTo(baseX + skew + botW * 0.5, H * 0.92);
    ctx.lineTo(baseX + skew - botW * 0.5, H * 0.92);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

export function drawArticulatedAvatar(
  ctx,
  glowCtx,
  {
    x = 0,
    y = 0,
    scale = 1,
    color = "#38bdf8",
    accent = "#f8fafc",
    label = "",
    pose = "idle", // "idle" | "pull_left" | "pull_right" | "row" | "cheer" | "shield" | "strike"
    anim = 0,
    soot = false,
    staticGlitch = false,
    crowned = false,
    roleClass = ""
  } = {}
) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);

  let lean = 0;
  let bob = Math.sin(anim * 4.5) * 2.5;
  if (pose === "pull_left") lean = -0.34;
  else if (pose === "pull_right") lean = 0.34;
  else if (pose === "row") lean = Math.sin(anim * 6) * 0.26;
  else if (pose === "cheer") bob = -Math.abs(Math.sin(anim * 8)) * 9;

  // Ground contact shadow
  ctx.fillStyle = "rgba(0, 0, 0, 0.42)";
  ctx.beginPath();
  ctx.ellipse(0, 26, 18, 5.5, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.translate(0, bob);
  ctx.rotate(lean);

  // Legs
  ctx.strokeStyle = "#1e293b";
  ctx.lineWidth = 6;
  ctx.lineCap = "round";
  const stride = pose === "pull_left" || pose === "pull_right" ? 7 : Math.sin(anim * 5) * 3;
  ctx.beginPath();
  ctx.moveTo(-6, 10);
  ctx.lineTo(-8 - stride * 0.5, 24);
  ctx.moveTo(6, 10);
  ctx.lineTo(8 + stride * 0.5, 24);
  ctx.stroke();

  // Shaded 2.5D Capsule Torso
  const bodyGrad = ctx.createLinearGradient(-14, -12, 14, 14);
  bodyGrad.addColorStop(0, accent);
  bodyGrad.addColorStop(0.28, color);
  bodyGrad.addColorStop(1, "#0f172a");
  ctx.fillStyle = bodyGrad;
  ctx.beginPath();
  ctx.roundRect(-13, -10, 26, 23, 8);
  ctx.fill();
  ctx.strokeStyle = "rgba(255,255,255,0.38)";
  ctx.lineWidth = 1.4;
  ctx.stroke();

  // Head with rim highlight
  const headGrad = ctx.createRadialGradient(-4, -24, 2, 0, -21, 14);
  headGrad.addColorStop(0, "#ffffff");
  headGrad.addColorStop(0.45, "#fde68a");
  headGrad.addColorStop(1, "#d97706");
  ctx.fillStyle = headGrad;
  ctx.beginPath();
  ctx.arc(0, -21, 11.5, 0, Math.PI * 2);
  ctx.fill();

  // Visor / Eyes
  ctx.fillStyle = "#0f172a";
  ctx.beginPath();
  ctx.roundRect(-7.5, -24.5, 15, 6, 3);
  ctx.fill();
  ctx.fillStyle = staticGlitch ? "#f43f5e" : "#7dd3fc";
  ctx.fillRect(-5, -23, 3.2, 3);
  ctx.fillRect(2, -23, 3.2, 3);

  // Articulated Arms
  ctx.strokeStyle = color;
  ctx.lineWidth = 5.2;
  ctx.beginPath();
  if (pose === "cheer") {
    ctx.moveTo(-12, -5);
    ctx.lineTo(-20, -22);
    ctx.moveTo(12, -5);
    ctx.lineTo(20, -22);
  } else if (pose === "pull_left") {
    ctx.moveTo(-10, -4);
    ctx.lineTo(18, -2);
    ctx.moveTo(10, -4);
    ctx.lineTo(21, 3);
  } else if (pose === "pull_right") {
    ctx.moveTo(10, -4);
    ctx.lineTo(-18, -2);
    ctx.moveTo(-10, -4);
    ctx.lineTo(-21, 3);
  } else {
    const swing = Math.cos(anim * 5) * 5;
    ctx.moveTo(-12, -5);
    ctx.lineTo(-17, 6 + swing);
    ctx.moveTo(12, -5);
    ctx.lineTo(17, 6 - swing);
  }
  ctx.stroke();

  // Role Class Badge (Striker Sword / Medic Cross / Tank Hex Shield)
  if (roleClass === "striker") {
    drawProceduralCrest(ctx, 18, -12, 16, "sword", "#f87171", "#fef08a");
  } else if (roleClass === "medic") {
    drawProceduralCrest(ctx, 18, -12, 16, "medic", "#34d399", "#ecfdf5");
  } else if (roleClass === "tank") {
    drawProceduralCrest(ctx, 18, -12, 17, "shield", "#38bdf8", "#e0f2fe");
  }

  // Soot Misfire Overlay
  if (soot) {
    ctx.fillStyle = "rgba(15, 23, 42, 0.72)";
    ctx.beginPath();
    ctx.arc(0, -10, 18, 0, Math.PI * 2);
    ctx.fill();
  }

  // Radar Static Glitch Bars
  if (staticGlitch) {
    ctx.fillStyle = "rgba(244, 63, 94, 0.75)";
    ctx.fillRect(-16, -26 + ((anim * 30) % 24), 32, 3);
    ctx.fillStyle = "rgba(56, 189, 248, 0.7)";
    ctx.fillRect(-14, -14 + ((anim * 47) % 18), 28, 2);
  }

  // Golden Crown
  if (crowned) {
    drawProceduralCrest(ctx, 0, -39, 22, "crown", "#facc15", "#fef08a");
    if (glowCtx) {
      glowCtx.save();
      glowCtx.fillStyle = "rgba(250, 204, 21, 0.55)";
      glowCtx.beginPath();
      glowCtx.arc(x, y - 38 * scale, 26 * scale, 0, Math.PI * 2);
      glowCtx.fill();
      glowCtx.restore();
    }
  }

  ctx.restore();

  if (label) {
    ctx.save();
    ctx.font = `800 ${Math.round(12 * Math.max(0.85, scale))}px "Plus Jakarta Sans", sans-serif`;
    ctx.textAlign = "center";
    ctx.fillStyle = "rgba(9, 13, 24, 0.82)";
    const tw = Math.min(110, ctx.measureText(label).width + 12);
    ctx.beginPath();
    ctx.roundRect(x - tw * 0.5, y + 30 * scale, tw, 17, 5);
    ctx.fill();
    ctx.fillStyle = "#f8fafc";
    ctx.fillText(label.slice(0, 12), x, y + 30 * scale + 12.5);
    ctx.restore();
  }
}

export function drawDiegeticBar(
  ctx,
  glowCtx,
  {
    x,
    y,
    w,
    h,
    ratio = 0,
    colorA = "#38bdf8",
    colorB = "#818cf8",
    label = "",
    valueText = "",
    segments = 0,
    glow = true
  }
) {
  const clamped = Math.max(0, Math.min(1, Number(ratio) || 0));
  const r = Math.min(h * 0.48, 10);

  ctx.save();
  // Drop shadow + dark metallic housing
  ctx.fillStyle = "rgba(3, 7, 18, 0.86)";
  ctx.beginPath();
  ctx.roundRect(x - 3, y - 3, w + 6, h + 6, r + 2);
  ctx.fill();

  ctx.strokeStyle = "rgba(148, 163, 184, 0.42)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  ctx.stroke();

  if (clamped > 0.005) {
    const fw = Math.max(r * 1.4, w * clamped);
    const fg = ctx.createLinearGradient(x, y, x + w, y);
    fg.addColorStop(0, colorA);
    fg.addColorStop(1, colorB);
    ctx.fillStyle = fg;
    ctx.beginPath();
    ctx.roundRect(x + 2, y + 2, Math.min(w - 4, fw), h - 4, Math.max(2, r - 2));
    ctx.fill();

    // Top specular glass highlight
    ctx.fillStyle = "rgba(255, 255, 255, 0.28)";
    ctx.beginPath();
    ctx.roundRect(x + 4, y + 3, Math.max(4, Math.min(w - 8, fw - 4)), Math.max(2, (h - 6) * 0.36), 3);
    ctx.fill();

    if (glowCtx && glow) {
      glowCtx.save();
      glowCtx.globalAlpha = 0.28 + clamped * 0.34;
      glowCtx.fillStyle = colorB;
      glowCtx.beginPath();
      glowCtx.roundRect(x, y, fw, h, r);
      glowCtx.fill();
      glowCtx.restore();
    }
  }

  if (segments > 1) {
    ctx.strokeStyle = "rgba(15, 23, 42, 0.68)";
    ctx.lineWidth = 1.5;
    for (let s = 1; s < segments; s += 1) {
      const sx = x + (w / segments) * s;
      ctx.beginPath();
      ctx.moveTo(sx, y + 2);
      ctx.lineTo(sx, y + h - 2);
      ctx.stroke();
    }
  }

  if (label || valueText) {
    ctx.font = `800 ${Math.max(11, Math.round(h * 0.56))}px "Orbitron", "Chakra Petch", sans-serif`;
    ctx.textBaseline = "middle";
    if (label) {
      ctx.textAlign = "left";
      ctx.fillStyle = "#f8fafc";
      ctx.fillText(label, x + 10, y + h * 0.5 + 0.5);
    }
    if (valueText) {
      ctx.textAlign = "right";
      ctx.fillStyle = "#fef08a";
      ctx.fillText(valueText, x + w - 10, y + h * 0.5 + 0.5);
    }
  }
  ctx.restore();
}

export function drawProceduralCrest(ctx, cx, cy, size, kind, primary = "#38bdf8", accent = "#facc15") {
  const r = size * 0.5;
  ctx.save();
  ctx.translate(cx, cy);

  switch (kind) {
    case "crown":
      ctx.fillStyle = primary;
      ctx.strokeStyle = accent;
      ctx.lineWidth = Math.max(1.4, size * 0.07);
      ctx.beginPath();
      ctx.moveTo(-r * 0.78, r * 0.55);
      ctx.lineTo(-r * 0.88, -r * 0.35);
      ctx.lineTo(-r * 0.35, r * 0.08);
      ctx.lineTo(0, -r * 0.65);
      ctx.lineTo(r * 0.35, r * 0.08);
      ctx.lineTo(r * 0.88, -r * 0.35);
      ctx.lineTo(r * 0.78, r * 0.55);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      break;

    case "shield":
    case "tank":
      ctx.fillStyle = primary;
      ctx.strokeStyle = accent;
      ctx.lineWidth = Math.max(1.5, size * 0.08);
      ctx.beginPath();
      ctx.moveTo(0, -r * 0.82);
      ctx.lineTo(r * 0.74, -r * 0.48);
      ctx.lineTo(r * 0.62, r * 0.22);
      ctx.lineTo(0, r * 0.85);
      ctx.lineTo(-r * 0.62, r * 0.22);
      ctx.lineTo(-r * 0.74, -r * 0.48);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      break;

    case "sword":
    case "striker":
      ctx.strokeStyle = accent;
      ctx.lineWidth = Math.max(2, size * 0.12);
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(-r * 0.55, r * 0.55);
      ctx.lineTo(r * 0.65, -r * 0.65);
      ctx.stroke();
      ctx.strokeStyle = primary;
      ctx.beginPath();
      ctx.moveTo(-r * 0.62, r * 0.14);
      ctx.lineTo(-r * 0.14, r * 0.62);
      ctx.stroke();
      break;

    case "medic":
      ctx.fillStyle = primary;
      ctx.beginPath();
      ctx.roundRect(-r * 0.24, -r * 0.72, r * 0.48, r * 1.44, 2);
      ctx.roundRect(-r * 0.72, -r * 0.24, r * 1.44, r * 0.48, 2);
      ctx.fill();
      break;

    case "rope":
      ctx.strokeStyle = primary;
      ctx.lineWidth = Math.max(2.5, size * 0.16);
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(-r * 0.82, 0);
      ctx.bezierCurveTo(-r * 0.3, -r * 0.45, r * 0.3, r * 0.45, r * 0.82, 0);
      ctx.stroke();
      ctx.fillStyle = accent;
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.26, 0, Math.PI * 2);
      ctx.fill();
      break;

    case "catapult":
      ctx.strokeStyle = primary;
      ctx.lineWidth = Math.max(2, size * 0.11);
      ctx.beginPath();
      ctx.moveTo(-r * 0.75, r * 0.62);
      ctx.lineTo(r * 0.75, r * 0.62);
      ctx.moveTo(-r * 0.25, r * 0.62);
      ctx.lineTo(0, -r * 0.1);
      ctx.lineTo(r * 0.28, r * 0.62);
      ctx.moveTo(-r * 0.62, -r * 0.48);
      ctx.lineTo(r * 0.55, r * 0.25);
      ctx.stroke();
      ctx.fillStyle = accent;
      ctx.beginPath();
      ctx.arc(-r * 0.62, -r * 0.52, r * 0.24, 0, Math.PI * 2);
      ctx.fill();
      break;

    case "boat":
      ctx.fillStyle = primary;
      ctx.beginPath();
      ctx.moveTo(-r * 0.82, 0);
      ctx.lineTo(r * 0.85, 0);
      ctx.lineTo(r * 0.52, r * 0.48);
      ctx.lineTo(-r * 0.56, r * 0.48);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = accent;
      ctx.beginPath();
      ctx.moveTo(r * 0.55, 0);
      ctx.lineTo(r * 0.88, -r * 0.48);
      ctx.lineTo(r * 0.35, -r * 0.18);
      ctx.closePath();
      ctx.fill();
      break;

    case "pegboard":
      ctx.fillStyle = accent;
      for (const [px, py] of [[-0.45, -0.4], [0, -0.4], [0.45, -0.4], [-0.24, 0.05], [0.24, 0.05], [0, 0.5]]) {
        ctx.beginPath();
        ctx.arc(px * r, py * r, r * 0.13, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = primary;
      ctx.beginPath();
      ctx.arc(0.18 * r, -0.18 * r, r * 0.22, 0, Math.PI * 2);
      ctx.fill();
      break;

    case "reactor":
      ctx.strokeStyle = primary;
      ctx.lineWidth = Math.max(1.8, size * 0.1);
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.72, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = accent;
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.34, 0, Math.PI * 2);
      ctx.fill();
      break;

    case "mecha":
      ctx.fillStyle = primary;
      ctx.beginPath();
      ctx.roundRect(-r * 0.58, -r * 0.42, r * 1.16, r * 0.96, 3);
      ctx.fill();
      ctx.fillStyle = accent;
      ctx.fillRect(-r * 0.38, -r * 0.14, r * 0.76, r * 0.24);
      ctx.beginPath();
      ctx.moveTo(-r * 0.62, -r * 0.42);
      ctx.lineTo(-r * 0.82, -r * 0.78);
      ctx.lineTo(-r * 0.32, -r * 0.42);
      ctx.moveTo(r * 0.62, -r * 0.42);
      ctx.lineTo(r * 0.82, -r * 0.78);
      ctx.lineTo(r * 0.32, -r * 0.42);
      ctx.fill();
      break;

    case "cauldron":
      ctx.fillStyle = primary;
      ctx.beginPath();
      ctx.arc(0, r * 0.12, r * 0.64, -0.2, Math.PI + 0.2);
      ctx.fill();
      ctx.fillStyle = accent;
      ctx.beginPath();
      ctx.ellipse(0, -r * 0.12, r * 0.54, r * 0.18, 0, 0, Math.PI * 2);
      ctx.fill();
      break;

    case "boss":
      ctx.fillStyle = primary;
      ctx.beginPath();
      ctx.moveTo(-r * 0.78, -r * 0.72);
      ctx.lineTo(-r * 0.35, -r * 0.25);
      ctx.lineTo(r * 0.35, -r * 0.25);
      ctx.lineTo(r * 0.78, -r * 0.72);
      ctx.lineTo(r * 0.62, r * 0.45);
      ctx.lineTo(0, r * 0.78);
      ctx.lineTo(-r * 0.62, r * 0.45);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = accent;
      ctx.fillRect(-r * 0.36, -r * 0.02, r * 0.22, r * 0.16);
      ctx.fillRect(r * 0.14, -r * 0.02, r * 0.22, r * 0.16);
      break;

    case "minecart":
      ctx.fillStyle = primary;
      ctx.beginPath();
      ctx.moveTo(-r * 0.75, -r * 0.35);
      ctx.lineTo(r * 0.75, -r * 0.35);
      ctx.lineTo(r * 0.54, r * 0.36);
      ctx.lineTo(-r * 0.54, r * 0.36);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = accent;
      ctx.beginPath();
      ctx.arc(-r * 0.36, r * 0.56, r * 0.2, 0, Math.PI * 2);
      ctx.arc(r * 0.36, r * 0.56, r * 0.2, 0, Math.PI * 2);
      ctx.fill();
      break;

    case "lava":
      ctx.fillStyle = primary;
      ctx.beginPath();
      ctx.moveTo(-r * 0.72, r * 0.7);
      ctx.lineTo(-r * 0.28, -r * 0.55);
      ctx.lineTo(r * 0.28, -r * 0.55);
      ctx.lineTo(r * 0.72, r * 0.7);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = accent;
      ctx.beginPath();
      ctx.moveTo(-r * 0.24, -r * 0.55);
      ctx.lineTo(0, -r * 0.88);
      ctx.lineTo(r * 0.24, -r * 0.55);
      ctx.closePath();
      ctx.fill();
      break;

    case "ufo":
      ctx.fillStyle = primary;
      ctx.beginPath();
      ctx.moveTo(-r * 0.24, 0);
      ctx.lineTo(r * 0.24, 0);
      ctx.lineTo(r * 0.56, r * 0.78);
      ctx.lineTo(-r * 0.56, r * 0.78);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = accent;
      ctx.beginPath();
      ctx.ellipse(0, -r * 0.14, r * 0.78, r * 0.26, 0, 0, Math.PI * 2);
      ctx.fill();
      break;

    case "meteor":
      ctx.fillStyle = primary;
      ctx.beginPath();
      ctx.moveTo(r * 0.65, -r * 0.65);
      ctx.lineTo(r * 0.15, r * 0.45);
      ctx.lineTo(-r * 0.5, -r * 0.15);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = accent;
      ctx.beginPath();
      ctx.arc(-r * 0.22, r * 0.22, r * 0.42, 0, Math.PI * 2);
      ctx.fill();
      break;

    case "ramen":
      ctx.fillStyle = primary;
      ctx.beginPath();
      ctx.arc(0, r * 0.08, r * 0.68, 0, Math.PI);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = accent;
      ctx.lineWidth = Math.max(1.6, size * 0.09);
      ctx.beginPath();
      ctx.moveTo(-r * 0.65, -r * 0.45);
      ctx.lineTo(r * 0.72, -r * 0.12);
      ctx.moveTo(-r * 0.65, -r * 0.22);
      ctx.lineTo(r * 0.72, -r * 0.02);
      ctx.stroke();
      break;

    case "laser":
      ctx.strokeStyle = primary;
      ctx.lineWidth = Math.max(2, size * 0.1);
      ctx.beginPath();
      ctx.moveTo(-r * 0.8, -r * 0.65);
      ctx.lineTo(r * 0.8, r * 0.65);
      ctx.moveTo(r * 0.8, -r * 0.65);
      ctx.lineTo(-r * 0.8, r * 0.65);
      ctx.stroke();
      ctx.strokeStyle = accent;
      ctx.strokeRect(-r * 0.52, -r * 0.52, r * 1.04, r * 1.04);
      break;

    case "balloon":
      ctx.fillStyle = primary;
      ctx.beginPath();
      ctx.arc(0, -r * 0.2, r * 0.55, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = accent;
      ctx.fillRect(-r * 0.22, r * 0.46, r * 0.44, r * 0.3);
      break;

    default:
      // Broadcast signal rings
      ctx.fillStyle = accent;
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.25, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = primary;
      ctx.lineWidth = Math.max(1.8, size * 0.1);
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.58, -0.8, 0.8);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.58, Math.PI - 0.8, Math.PI + 0.8);
      ctx.stroke();
      break;
  }

  ctx.restore();
}

export function createModeCrestCanvas(kind, size = 32, primary = "#38bdf8", accent = "#facc15") {
  const cvs = document.createElement("canvas");
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  cvs.width = Math.round(size * dpr);
  cvs.height = Math.round(size * dpr);
  cvs.style.width = `${size}px`;
  cvs.style.height = `${size}px`;
  const ctx = cvs.getContext("2d");
  if (ctx) {
    ctx.scale(dpr, dpr);
    drawProceduralCrest(ctx, size * 0.5, size * 0.5, size * 0.88, kind, primary, accent);
  }
  return cvs;
}

function drawClimaxBanner(ctx, modeState, time) {
  const winner = modeState.climax_winner;
  const isLoss = winner === "coop_loss";
  const bannerColor = isLoss ? "#ef4444" : "#facc15";
  let title = "STAGE CLIMAX!";
  if (winner === "coop_win") title = "CO-OP VICTORY!";
  else if (winner === "coop_loss") title = "MISSION FAILED!";
  else {
    const teamMeta = (modeState.teams_meta || []).find((t) => t.id === winner);
    title = teamMeta ? `${teamMeta.name.toUpperCase()} WINS!` : `CHAMPION: ${String(winner).toUpperCase()}`;
  }

  const pulse = 1 + Math.sin(time * 5.5) * 0.025;
  ctx.save();
  ctx.translate(STAGE_W * 0.5, 118);
  ctx.scale(pulse, pulse);

  ctx.fillStyle = "rgba(6, 10, 22, 0.9)";
  ctx.strokeStyle = bannerColor;
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  ctx.roundRect(-340, -44, 680, 88, 16);
  ctx.fill();
  ctx.stroke();

  ctx.font = '900 30px "Orbitron", sans-serif';
  ctx.textAlign = "center";
  ctx.fillStyle = bannerColor;
  ctx.fillText(title, 0, -6);

  if (modeState.climax_reason) {
    ctx.font = '700 15px "Plus Jakarta Sans", sans-serif';
    ctx.fillStyle = "#e2e8f0";
    ctx.fillText(String(modeState.climax_reason).slice(0, 72), 0, 24);
  }
  ctx.restore();
}

/* =========================================================================
   ART-STYLE PASS SHADER HELPERS (PIXEL32, NEON_VOLUMETRIC, TACTILE_STUDIO)
   ========================================================================= */

/**
 * Draws a pre-baked 32-bit sprite inside virtual 1600x900 coordinates while preserving
 * 1:1 square pixels inside the 480x360 `pixel32` pass!
 */
export function drawStagePixelSprite(rc, spriteId, frameIdx, x, y, scale = 5, flipX = false) {
  const ctx = rc.ctx;
  if (!ctx) return;
  const aspectCorrectionX = rc.isPixelPass ? (STAGE_W / STAGE_H) / (PIXEL32_W / PIXEL32_H) : 1;
  ctx.save();
  ctx.translate(x, y);
  if (aspectCorrectionX !== 1) {
    ctx.scale(aspectCorrectionX, 1);
  }
  drawPixelSprite(ctx, spriteId, frameIdx, 0, 0, scale, flipX);
  ctx.restore();
}

export { drawBayerBackdrop };

/**
 * `neon_volumetric` pass helper: Perspective holographic laser grid with horizon glow.
 */
export function drawHolographicGrid(ctx, glowCtx, W, H, horizonY, time, color = "#38bdf8", scrollSpeed = 80) {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.globalAlpha = 0.28;
  ctx.lineWidth = 1.6;
  const cx = W * 0.5;
  for (let i = -9; i <= 9; i += 1) {
    ctx.beginPath();
    ctx.moveTo(cx + i * 44, horizonY);
    ctx.lineTo(cx + i * 215, H + 20);
    ctx.stroke();
  }
  const phase = ((time * scrollSpeed) % 60) / 60;
  for (let r = 0; r < 9; r += 1) {
    const p = (r + phase) / 9;
    const y = horizonY + Math.pow(p, 1.85) * (H - horizonY);
    ctx.globalAlpha = 0.1 + p * 0.34;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(W, y);
    ctx.stroke();
  }
  ctx.restore();

  if (glowCtx) {
    glowCtx.save();
    glowCtx.globalAlpha = 0.32;
    const hg = glowCtx.createLinearGradient(0, horizonY - 24, 0, horizonY + 42);
    hg.addColorStop(0, "rgba(0,0,0,0)");
    hg.addColorStop(0.5, color);
    hg.addColorStop(1, "rgba(0,0,0,0)");
    glowCtx.fillStyle = hg;
    glowCtx.fillRect(0, horizonY - 24, W, 66);
    glowCtx.restore();
  }
}

/**
 * `neon_volumetric` / `painted_epic` pass helper: Volumetric spotlight cone.
 */
export function drawVolumetricSpotlight(ctx, glowCtx, srcX, srcY, dstX, dstY, topW, botW, color, alpha = 0.2) {
  const paintCone = (c, a) => {
    c.save();
    c.globalAlpha = a;
    const g = c.createLinearGradient(srcX, srcY, dstX, dstY);
    g.addColorStop(0, color);
    g.addColorStop(1, "rgba(0,0,0,0)");
    c.fillStyle = g;
    c.beginPath();
    c.moveTo(srcX - topW * 0.5, srcY);
    c.lineTo(srcX + topW * 0.5, srcY);
    c.lineTo(dstX + botW * 0.5, dstY);
    c.lineTo(dstX - botW * 0.5, dstY);
    c.closePath();
    c.fill();
    c.restore();
  };
  paintCone(ctx, alpha);
  if (glowCtx) paintCone(glowCtx, alpha * 0.85);
}

/**
 * `tactile_studio` pass helper: Specular glass vessel highlight & caustic wave surface.
 */
export function drawCausticLiquid(ctx, glowCtx, x, y, w, h, fillRatio, colorTop, colorBot, time) {
  const ratio = Math.max(0.04, Math.min(1, fillRatio));
  const liqH = h * ratio;
  const topY = y + h - liqH;

  ctx.save();
  const lg = ctx.createLinearGradient(x, topY, x, y + h);
  lg.addColorStop(0, colorTop);
  lg.addColorStop(1, colorBot);
  ctx.fillStyle = lg;
  ctx.beginPath();
  ctx.moveTo(x, y + h);
  const steps = 12;
  for (let i = 0; i <= steps; i += 1) {
    const px = x + (w / steps) * i;
    const wave = Math.sin(time * 4.4 + i * 0.85) * 4.5 + Math.cos(time * 2.9 - i * 0.6) * 2.5;
    ctx.lineTo(px, topY + wave);
  }
  ctx.lineTo(x + w, y + h);
  ctx.closePath();
  ctx.fill();

  // Surface foam meniscus highlight
  ctx.strokeStyle = "rgba(255,255,255,0.68)";
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  for (let i = 0; i <= steps; i += 1) {
    const px = x + (w / steps) * i;
    const wave = Math.sin(time * 4.4 + i * 0.85) * 4.5 + Math.cos(time * 2.9 - i * 0.6) * 2.5;
    if (i === 0) ctx.moveTo(px, topY + wave);
    else ctx.lineTo(px, topY + wave);
  }
  ctx.stroke();

  // Specular vertical glass reflection streak
  ctx.fillStyle = "rgba(255,255,255,0.22)";
  ctx.beginPath();
  ctx.roundRect(x + w * 0.1, y + 8, Math.max(5, w * 0.09), h - 16, 4);
  ctx.fill();
  ctx.restore();

  if (glowCtx) {
    glowCtx.save();
    glowCtx.globalAlpha = 0.36;
    glowCtx.fillStyle = colorTop;
    glowCtx.fillRect(x, topY, w, liqH);
    glowCtx.restore();
  }
}
