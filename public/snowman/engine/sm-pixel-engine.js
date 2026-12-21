// Build a Snowman Together - HD-2D 32-Bit Integer Pixel Engine (10-Layer Winter Diorama)
// Internal integer pixel buffer: 480x270 (16:9 desktop/projector) or 480x360 (4:3 iPad).
// Upscaled crisply via imageSmoothingEnabled = false (zero extra WebGL context).
//
// 10-Layer Depth Stack (Every Frame While Modal Is Open):
//  Layer 0: 4x4 Bayer-dithered sky shifting by stage (cobalt morning -> rose-gold sunset -> starlit aurora)
//  Layer 1: Far snow-capped alpine peaks with ski-lodge windows
//  Layer 2: Mid-far frosted pine ridge with horizon mist
//  Layer 3: Volumetric winter sunbeams (Stages 1-4) / undulating aurora ribbons (Stages 5-7) + far snow
//  Layer 4: Living alpine village (timber cottages, smoke, waterwheel, bunting, snow-bunnies & robins)
//  Layer 5: Midground snow-covered plaza (16x16/32x32 tiles, rails, streetlamps, cocoa stall, frozen pond)
//  Layer 6: Scanline sine-rippled ice reflections (+-1-2px) on frozen pond + dithered contact shadows
//  Layer 7: Multi-frame 32-bit Giant Snowman (7 stages + 4 themes) & articulated live classmate builders
//  Layer 8: Foreground framing pine silhouettes & close soft-focus snowflakes
//  Layer 9: Subtractive twilight darkness buffer punched open with flickering amber light pools + additive bloom
// Strictly ZERO emojis and ZERO SVG.

import {
  createPixelBuffer,
  drawDitheredOval,
  fillDitheredBand,
  SM_PALETTE
} from "./sm-palette.js";
import { PKIND, SnowmanParticlePool } from "./sm-particles.js";
import { SnowmanPlazaTileset } from "../tiles/sm-plaza-tiles.js";
import { SnowmanVillageRenderer } from "../sprites/sm-village-sprites.js";
import { drawGiantSnowman } from "../sprites/sm-snowman-sprites.js";
import { SnowmanBuildersDirector } from "../sprites/sm-builder-sprites.js";

export class SnowmanPixelEngine {
  constructor(displayCanvas, { onAnchorsUpdated } = {}) {
    this.displayCanvas = displayCanvas;
    this.displayCtx = displayCanvas.getContext("2d", { alpha: false });
    this.onAnchorsUpdated = onAnchorsUpdated || null;

    this.bufferW = 480;
    this.bufferH = 270;
    this.buffer = createPixelBuffer(this.bufferW, this.bufferH);
    this.bloom = createPixelBuffer(this.bufferW >> 2, this.bufferH >> 2);
    this.lightMask = createPixelBuffer(this.bufferW >> 1, this.bufferH >> 1);

    this.particles = new SnowmanParticlePool(this.bufferW, this.bufferH);
    this.plaza = new SnowmanPlazaTileset();
    this.village = new SnowmanVillageRenderer();
    this.builders = new SnowmanBuildersDirector();

    this.stageIndex = 1;
    this.themeId = "classic_tophat";
    this.isCompleted = false;

    this.running = false;
    this.rafId = null;
    this.lastFrameMs = 0;
    this.timeSec = 0;
    this.emberAcc = 0;
    this.fireworkAcc = 0;
    this.buildPulse = 0;
    this.cameraShake = 0;
    this.lastLayout = null;

    this._boundLoop = this._loop.bind(this);
  }

  setAspectProfile(containerWidth, containerHeight) {
    const ratio = containerWidth / Math.max(1, containerHeight);
    const targetW = 480;
    const clampedRatio = Math.max(1.0, Math.min(1.85, ratio));
    const targetH = Math.max(260, Math.min(440, Math.round(targetW / clampedRatio)));

    if (targetW !== this.bufferW || targetH !== this.bufferH) {
      this.bufferW = targetW;
      this.bufferH = targetH;
      this.buffer = createPixelBuffer(targetW, targetH);
      this.bloom = createPixelBuffer(targetW >> 2, targetH >> 2);
      this.lightMask = createPixelBuffer(targetW >> 1, targetH >> 1);
      this.particles.resize(targetW, targetH);
    }

    this.displayCanvas.width = this.bufferW;
    this.displayCanvas.height = this.bufferH;
    if (this.displayCtx) {
      this.displayCtx.imageSmoothingEnabled = false;
    }
  }

  syncState({ stageIndex = 1, theme = "classic_tophat", isCompleted = false, activeBuilders = [] } = {}) {
    const nextStage = Math.max(1, Math.min(7, Number(stageIndex) || 1));
    if (nextStage > this.stageIndex && this.lastLayout) {
      this.particles.spawnStageUpgradeStars(this.lastLayout.snowmanX, this.lastLayout.snowmanBaseY - 38, 85);
      this.builders.triggerAllCheer(2.2);
      this.cameraShake = 0.25;
    }
    this.stageIndex = nextStage;
    this.themeId = theme || "classic_tophat";
    this.isCompleted = Boolean(isCompleted || nextStage >= 7);

    const smX = this.lastLayout ? this.lastLayout.snowmanX : Math.round(this.bufferW * 0.34);
    const smY = this.lastLayout ? this.lastLayout.snowmanBaseY : Math.round(this.bufferH * 0.82);
    this.builders.syncBuilders(activeBuilders, smX, smY);
  }

  triggerContributionVisual({ loginId, coopSync = false, stageAdvanced = false, triggeredFinale = false } = {}) {
    const smX = this.lastLayout ? this.lastLayout.snowmanX : Math.round(this.bufferW * 0.34);
    const smY = this.lastLayout ? this.lastLayout.snowmanBaseY - 28 : Math.round(this.bufferH * 0.72);
    this.builders.triggerContributionArc({
      loginId,
      targetX: smX,
      targetY: smY,
      coopSync
    });
    if (stageAdvanced) {
      this.builders.triggerAllCheer(2.2);
    }
    if (triggeredFinale) {
      this.triggerFinaleFireworksBurst();
    }
  }

  triggerFinaleFireworksBurst() {
    this.particles.spawnFireworkBurst(Math.round(this.bufferW * 0.24), Math.round(this.bufferH * 0.18));
    this.particles.spawnFireworkBurst(Math.round(this.bufferW * 0.56), Math.round(this.bufferH * 0.15));
    this.particles.spawnFireworkBurst(Math.round(this.bufferW * 0.78), Math.round(this.bufferH * 0.22));
    this.builders.triggerAllCheer(3.5);
  }

  start() {
    if (this.running) return;
    this.running = true;
    this.lastFrameMs = performance.now();
    this.rafId = requestAnimationFrame(this._boundLoop);
  }

  stop() {
    this.running = false;
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
  }

  dispose() {
    this.stop();
    this.particles.clearAll();
  }

  _loop(nowMs) {
    if (!this.running) return;
    this.rafId = requestAnimationFrame(this._boundLoop);

    // Pause simulation & GPU blits cleanly when browser tab is hidden
    if (typeof document !== "undefined" && document.hidden) {
      this.lastFrameMs = nowMs;
      return;
    }

    const rawDt = (nowMs - this.lastFrameMs) / 1000;
    this.lastFrameMs = nowMs;
    const dt = Math.max(0.001, Math.min(0.05, rawDt));
    this.timeSec += dt;

    if (this.buildPulse > 0) {
      this.buildPulse = Math.max(0, this.buildPulse - dt * 2.8);
    }
    if (this.cameraShake > 0) {
      this.cameraShake = Math.max(0, this.cameraShake - dt);
    }

    this._updateSimulation(dt);
    this._renderFrame();
  }

  _updateSimulation(dt) {
    this.particles.update(dt);
    this.builders.update(dt, this.particles, () => {
      this.buildPulse = 1.0;
    });

    if (this.lastLayout) {
      this.emberAcc += dt;
      if (this.emberAcc >= 0.14) {
        this.emberAcc = 0;
        this.particles.spawnAmbientEmber(this.lastLayout.bonfire.x, this.lastLayout.bonfire.y);
      }
    }

    if (this.stageIndex >= 7 || this.isCompleted) {
      this.fireworkAcc += dt;
      if (this.fireworkAcc >= 1.15) {
        this.fireworkAcc = 0;
        const fx = Math.round(this.bufferW * (0.16 + Math.random() * 0.68));
        const fy = Math.round(this.bufferH * (0.12 + Math.random() * 0.22));
        this.particles.spawnFireworkBurst(fx, fy);
      }
    }
  }

  _drawLayer0Sky(ctx, w, h) {
    const horizonY = Math.round(h * 0.62);
    const bandH = Math.ceil(horizonY / 3);

    if (this.stageIndex <= 2) {
      // Cobalt Alpine Morning
      fillDitheredBand(ctx, 0, 0, w, bandH, SM_PALETTE.skyCobaltTop, SM_PALETTE.skyCobaltMid);
      fillDitheredBand(ctx, 0, bandH, w, bandH, SM_PALETTE.skyCobaltMid, SM_PALETTE.skyCobaltLow);
      fillDitheredBand(ctx, 0, bandH * 2, w, horizonY - bandH * 2, SM_PALETTE.skyCobaltLow, SM_PALETTE.skyMorningGlow);
    } else if (this.stageIndex <= 4) {
      // Rose-Gold Alpine Sunset
      fillDitheredBand(ctx, 0, 0, w, bandH, SM_PALETTE.skySunsetTop, SM_PALETTE.skySunsetViolet);
      fillDitheredBand(ctx, 0, bandH, w, bandH, SM_PALETTE.skySunsetViolet, SM_PALETTE.skySunsetRose);
      fillDitheredBand(ctx, 0, bandH * 2, w, horizonY - bandH * 2, SM_PALETTE.skySunsetRose, SM_PALETTE.skySunsetGold);
    } else {
      // Starlit Indigo Aurora Night
      fillDitheredBand(ctx, 0, 0, w, bandH, SM_PALETTE.inkDeep, SM_PALETTE.inkNight);
      fillDitheredBand(ctx, 0, bandH, w, bandH, SM_PALETTE.inkNight, SM_PALETTE.inkViolet);
      fillDitheredBand(ctx, 0, bandH * 2, w, horizonY - bandH * 2, SM_PALETTE.inkViolet, SM_PALETTE.inkSlate);

      // Twinkling pixel starfield
      for (let s = 0; s < 36; s += 1) {
        const sx = (s * 73 + 19) % w;
        const sy = (s * 41 + 7) % Math.max(20, Math.round(horizonY * 0.65));
        const twinkle = Math.sin(this.timeSec * 3.2 + s) > 0.25;
        ctx.fillStyle = twinkle ? SM_PALETTE.snowCreamHi : SM_PALETTE.snowMidCool;
        ctx.fillRect(sx, sy, 1, 1);
      }
    }
  }

  _drawLayer3Atmosphere(ctx, bloomCtx, w, h) {
    const horizonY = Math.round(h * 0.62);

    if (this.stageIndex <= 4) {
      // Slanting dithered winter sunbeams across mountain mist
      const beamCol = this.stageIndex <= 2 ? SM_PALETTE.snowCreamHi : SM_PALETTE.amberBright;
      ctx.save();
      ctx.globalAlpha = 0.12;
      ctx.fillStyle = beamCol;
      for (let b = 0; b < 3; b += 1) {
        const bx = 54 + b * 124 + Math.round(Math.sin(this.timeSec * 0.4 + b) * 6);
        for (let y = 0; y < horizonY; y += 2) {
          ctx.fillRect(bx + (y >> 1), y, 22, 1);
        }
      }
      ctx.restore();
    } else {
      // Undulating Emerald-Magenta Aurora Borealis Ribbons
      for (let x = 0; x < w; x += 2) {
        const wave1 = Math.sin(x * 0.022 + this.timeSec * 1.15) * 11 + Math.cos(x * 0.048 - this.timeSec * 0.8) * 5;
        const ay = 24 + Math.round(wave1);
        const curtainH = 12 + Math.round((Math.sin(x * 0.07 + this.timeSec * 1.7) + 1) * 5);

        ctx.fillStyle = SM_PALETTE.auroraMagenta;
        ctx.fillRect(x, ay - 4, 2, 4);
        ctx.fillStyle = SM_PALETTE.auroraTeal;
        ctx.fillRect(x, ay, 2, curtainH);
        ctx.fillStyle = SM_PALETTE.auroraEmerald;
        ctx.fillRect(x, ay + curtainH - 4, 2, 4);

        if (bloomCtx && (x & 3) === 0) {
          bloomCtx.fillStyle = SM_PALETTE.auroraEmerald;
          bloomCtx.fillRect(x >> 2, (ay + 4) >> 2, 1, 2);
        }
      }
    }

    // Far background snowdrift + firework bursts in upper sky
    this.particles.drawLayer(
      ctx,
      bloomCtx,
      (k) => k === PKIND.SNOW_FAR || k === PKIND.FIREWORK_SPARK
    );
  }

  _drawLayer6IceReflectionsAndShadows(ctx, layout) {
    const { pond, lamps, bonfire, snowmanX, snowmanBaseY } = layout;

    // Horizontally sine-rippled (+-1-2px) scanline reflections on the frozen fountain pond!
    for (let dy = -pond.ry + 2; dy <= pond.ry - 2; dy += 2) {
      const py = pond.cy + dy;
      const spanRatio = Math.sqrt(Math.max(0, 1 - (dy * dy) / (pond.ry * pond.ry)));
      const maxDx = Math.round(pond.rx * spanRatio) - 3;
      if (maxDx <= 2) continue;

      const ripple = Math.round(Math.sin(this.timeSec * 4.5 + dy * 0.65) * 1.8);

      // Reflect aurora ribbons on ice during Stages 5-7
      if (this.stageIndex >= 5) {
        const ax = pond.cx + ripple * 2 - Math.round(maxDx * 0.45);
        ctx.fillStyle = dy % 4 === 0 ? SM_PALETTE.auroraTeal : SM_PALETTE.auroraMagenta;
        ctx.fillRect(ax, py, Math.max(4, Math.round(maxDx * 0.9)), 1);
      }

      // Reflect streetlamps & bonfire warm golden streaks across the ice
      for (const src of [...lamps, bonfire]) {
        const dx = src.x - pond.cx;
        if (Math.abs(dx) < pond.rx + 28) {
          const rx = Math.max(pond.cx - maxDx, Math.min(pond.cx + maxDx - 3, src.x + ripple));
          ctx.fillStyle = dy % 4 === 0 ? SM_PALETTE.amberCore : SM_PALETTE.amberMid;
          ctx.fillRect(rx - 1, py, 3, 1);
        }
      }
    }

    // Dithered oval contact shadows under Giant Snowman & Live Builders
    drawDitheredOval(ctx, snowmanX + 2, snowmanBaseY + 4, 28, 7, SM_PALETTE.inkNight, SM_PALETTE.snowDeepShadow);
    this.builders.drawShadows(ctx);
  }

  _drawLayer9DynamicLightingAndBloom(ctx, bloomCtx, layout, w, h) {
    // Emit lamp & bonfire glow into downsampled bloom canvas
    const flicker = Math.sin(this.timeSec * 11) * 1.5;
    for (const lp of layout.lamps) {
      bloomCtx.fillStyle = SM_PALETTE.amberBright;
      bloomCtx.fillRect((lp.x >> 2) - 1, (lp.y >> 2) - 1, 3, 3);
    }
    bloomCtx.fillStyle = SM_PALETTE.emberOrange;
    bloomCtx.fillRect((layout.bonfire.x >> 2) - 2, (layout.bonfire.y >> 2) - 1, 4, 3);
    bloomCtx.fillStyle = SM_PALETTE.amberMid;
    bloomCtx.fillRect((layout.cocoaLight.x >> 2) - 2, (layout.cocoaLight.y >> 2) - 1, 5, 2);
    for (const il of layout.iceLanterns) {
      bloomCtx.fillStyle = SM_PALETTE.amberCore;
      bloomCtx.fillRect(il.x >> 2, il.y >> 2, 1, 1);
    }

    // Subtractive twilight darkness buffer punched open with flickering amber light pools (Stages 3..7)
    if (this.stageIndex >= 3) {
      const lw = this.lightMask.cvs.width;
      const lh = this.lightMask.cvs.height;
      const lctx = this.lightMask.ctx;
      lctx.globalCompositeOperation = "source-over";
      lctx.clearRect(0, 0, lw, lh);
      lctx.fillStyle = this.stageIndex >= 5 ? "rgba(14, 20, 42, 0.34)" : "rgba(42, 24, 56, 0.16)";
      lctx.fillRect(0, 0, lw, lh);

      // Punch out warm radial pools around streetlamps, cocoa stall, bonfire & snowman
      lctx.globalCompositeOperation = "destination-out";
      const pools = [
        ...layout.lamps.map((l) => ({ x: l.x >> 1, y: l.y >> 1, r: 26 + flicker })),
        { x: layout.cocoaLight.x >> 1, y: layout.cocoaLight.y >> 1, r: 30 },
        { x: layout.bonfire.x >> 1, y: layout.bonfire.y >> 1, r: 32 + flicker },
        { x: layout.snowmanX >> 1, y: (layout.snowmanBaseY - 28) >> 1, r: this.stageIndex >= 6 ? 44 : 28 }
      ];
      for (const p of pools) {
        const grad = lctx.createRadialGradient(p.x, p.y, 2, p.x, p.y, Math.max(6, p.r));
        grad.addColorStop(0, "rgba(0,0,0,1)");
        grad.addColorStop(1, "rgba(0,0,0,0)");
        lctx.fillStyle = grad;
        lctx.beginPath();
        lctx.arc(p.x, p.y, Math.max(6, p.r), 0, Math.PI * 2);
        lctx.fill();
      }
      lctx.globalCompositeOperation = "source-over";

      ctx.drawImage(this.lightMask.cvs, 0, 0, w, h);
    }

    // Additive downsampled bloom pass (fairy lights, aurora, star crown, fireworks, streetlamps)
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    ctx.globalAlpha = this.stageIndex >= 5 ? 0.38 : 0.24;
    ctx.imageSmoothingEnabled = true; // Soft halo upscale ONLY for the additive bloom pass
    ctx.drawImage(this.bloom.cvs, 0, 0, w, h);
    ctx.restore();
    ctx.imageSmoothingEnabled = false;

    // Subtle pixel corner framing vignette (strictly inside canvas — NEVER over DOM UI text)
    ctx.fillStyle = "rgba(11, 16, 32, 0.22)";
    ctx.fillRect(0, 0, w, 3);
    ctx.fillRect(0, h - 3, w, 3);
    ctx.fillRect(0, 0, 3, h);
    ctx.fillRect(w - 3, 0, 3, h);
  }

  _renderFrame() {
    const ctx = this.buffer.ctx;
    const bloomCtx = this.bloom.ctx;
    const w = this.bufferW;
    const h = this.bufferH;
    if (!ctx || !bloomCtx || !this.displayCtx) return;

    bloomCtx.clearRect(0, 0, this.bloom.cvs.width, this.bloom.cvs.height);

    // Layer 0: Bayer-Dithered Time-of-Day Sky
    this._drawLayer0Sky(ctx, w, h);

    // Layer 1 & 2: Far Alpine Peaks & Frosted Pine Ridge
    this.village.drawPeaksAndPines(ctx, w, h, this.stageIndex);

    // Layer 3: Volumetric Sunbeams / Shimmering Aurora & Far Snowfall
    this._drawLayer3Atmosphere(ctx, bloomCtx, w, h);

    // Layer 4: Living Alpine Timber Village, Smoke, Waterwheel, Bunting & Wildlife
    this.village.drawLivingVillage(ctx, w, h, this.timeSec, 0.016, this.particles);
    this.particles.drawLayer(ctx, bloomCtx, (k) => k === PKIND.SMOKE);

    // Layer 5: Midground Seamless Plaza Tiles, Cocoa Stall, Streetlamps, Bonfire & Frozen Pond
    const layout = this.plaza.drawPlaza(ctx, w, h, this.timeSec, this.stageIndex);
    this.lastLayout = layout;

    // Layer 6: Scanline-Rippled Ice Reflections & Contact Shadows
    this._drawLayer6IceReflectionsAndShadows(ctx, layout);

    // Layer 7: Multi-Frame 32-Bit Giant Snowman & Articulated Live Classmate Builders
    drawGiantSnowman(ctx, bloomCtx, {
      cx: layout.snowmanX,
      baseY: layout.snowmanBaseY,
      stageIndex: this.stageIndex,
      themeId: this.themeId,
      timeSec: this.timeSec,
      buildPulse: this.buildPulse
    });
    this.builders.drawActorsAndProjectiles(ctx, bloomCtx, this.timeSec, this.stageIndex);
    this.particles.drawLayer(
      ctx,
      bloomCtx,
      (k) =>
        k === PKIND.SNOW_MID ||
        k === PKIND.SNOW_CLOD ||
        k === PKIND.CHISEL_CHIP ||
        k === PKIND.EMBER ||
        k === PKIND.FROST_STAR ||
        k === PKIND.CONFETTI
    );

    // Layer 8: Foreground Framing Silhouettes & Close Soft-Focus Snowflakes
    this.village.drawForegroundFraming(ctx, w, h);
    this.particles.drawLayer(ctx, bloomCtx, (k) => k === PKIND.SNOW_FG);

    // Layer 9: Dynamic Lighting, Additive Bloom & Post-FX
    this._drawLayer9DynamicLightingAndBloom(ctx, bloomCtx, layout, w, h);

    // Blit integer pixel buffer to display canvas (canvas-only micro camera shake on stage unlocks; UI DOM stays 100% stationary!)
    const shakeX = this.cameraShake > 0 ? Math.round((Math.random() - 0.5) * 3) : 0;
    const shakeY = this.cameraShake > 0 ? Math.round((Math.random() - 0.5) * 2) : 0;
    this.displayCtx.fillStyle = SM_PALETTE.inkDeep;
    if (shakeX !== 0 || shakeY !== 0) {
      this.displayCtx.fillRect(0, 0, w, h);
    }
    this.displayCtx.drawImage(this.buffer.cvs, shakeX, shakeY);

    if (this.onAnchorsUpdated) {
      this.onAnchorsUpdated(this.builders.getOverheadAnchors(w, h));
    }
  }
}
