// The SLSJ Past Tense Championship — 32-Bit 480x360 8-Layer Parallax Colosseum Renderer
// Native 480x360 4:3 internal pixel framebuffer upscaled with imageSmoothingEnabled = false,
// 8 living parallax layers, 168 Mexican-wave spectators, 6-state Greek Champion,
// cracking/shattering Verb Monolith, and additive pixel-bloom post-processing.
// Strictly ZERO Unicode emojis and ZERO SVG elements anywhere in this module.

import {
  BAYER4,
  BUF_H,
  BUF_W,
  PAL,
  drawPixelAudioIcon,
  drawPixelColosseumCrest,
  drawPixelDirectionBadge,
  drawPixelLaurelMedallion,
  getSpriteAtlas
} from "./pt-sprites32.js";
import { Spring1D, VFXEngine } from "./pt-vfx.js";

export const STAGE_W = BUF_W;
export const STAGE_H = BUF_H;

const CHAMP_BASE_X = 104;
const CHAMP_FLOOR_Y = 228;
const MONOLITH_X = 374;
const MONOLITH_FLOOR_Y = 230;

export class TrialStageRenderer {
  constructor(canvas, { audio = null } = {}) {
    this.canvas = canvas;
    this.displayCtx = canvas.getContext("2d", { alpha: false });
    this.displayCtx.imageSmoothingEnabled = false;
    this.audio = audio;
    this.atlas = getSpriteAtlas();
    this.vfx = new VFXEngine();

    // Native 480x360 32-bit internal pixel framebuffer
    this.bufCanvas = document.createElement("canvas");
    this.bufCanvas.width = BUF_W;
    this.bufCanvas.height = BUF_H;
    this.bufCtx = this.bufCanvas.getContext("2d", { alpha: false });
    this.bufCtx.imageSmoothingEnabled = false;

    // Offscreen 240x180 additive pixel-bloom buffer
    this.bloomScale = 0.5;
    this.bloomCanvas = document.createElement("canvas");
    this.bloomCanvas.width = BUF_W * this.bloomScale;
    this.bloomCanvas.height = BUF_H * this.bloomScale;
    this.bloomCtx = this.bloomCanvas.getContext("2d");
    this.bloomCtx.imageSmoothingEnabled = false;

    this.time = 0;
    this.running = false;
    this.rafId = 0;
    this.lastTs = 0;

    // World & Parallax Scroll State
    this.scrollX = 0;
    this.overdriveMix = 0;
    this.targetOverdrive = 0;
    this.multiplier = 1;
    this.streak = 0;
    this.phase = 1;
    this.modeId = "blitz_100";
    this.isPlaying = false;
    this.progressRatio = 0;

    // Champion Animation State Machine ("idle" | "sprint" | "attack" | "stagger" | "victory")
    this.champState = "idle";
    this.champAnimTimer = 0;
    this.champLockSec = 0;
    this.champX = new Spring1D(CHAMP_BASE_X, 150, 16);
    this.champYOffset = new Spring1D(0, 260, 17);

    // Verb Target Monolith State
    this.monolithCharge = 0; // 0..3 cracks as letters are typed
    this.monolithPop = new Spring1D(1, 260, 15);
    this.monolithHiddenSec = 0;

    // Sun-Spear / Critical 1.5x Golden Lightning Bolt
    this.beamTimer = 0;
    this.beamCritical = false;

    // Crowd Mexican-Wave Celebration
    this.waveTimer = -1; // -1 = inactive, 0..1.4s = wave traveling across 84 columns

    this.emberAccum = 0;
    this.sandAccum = 0;

    // Layer 1 pixel cumulus clouds
    this.clouds = Array.from({ length: 7 }, (_, i) => ({
      x: i * 76 + 12,
      y: 26 + (i % 3) * 16,
      w: 42 + (i % 4) * 14,
      h: 10 + (i % 2) * 4,
      spd: 4 + (i % 3) * 2.2
    }));

    // Layer 4 sunlit pixel dust motes
    this.motes = Array.from({ length: 34 }, (_, i) => ({
      x: (i * 97) % BUF_W,
      y: (i * 61) % 245,
      vx: -4 + (i % 5) * 1.5,
      vy: -5 - (i % 3) * 2,
      phase: i * 0.7
    }));

    // Layer 7 drifting green/gold pixel olive leaves
    this.leaves = Array.from({ length: 18 }, (_, i) => ({
      x: (i * 83) % BUF_W,
      y: (i * 53) % BUF_H,
      vx: -18 - (i % 4) * 6,
      vy: 8 + (i % 3) * 4,
      gold: i % 2 === 0,
      phase: i * 0.9
    }));

    this._onVisibility = () => {
      if (document.hidden) {
        this._pauseRaf();
      } else if (this.running) {
        this.lastTs = performance.now();
        this._scheduleRaf();
      }
    };
    document.addEventListener("visibilitychange", this._onVisibility);
  }

  resize() {
    // Keep display canvas crisp integer multiple or native 480x360 with CSS pixelated upscale
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const rect = this.canvas.getBoundingClientRect();
    const targetW = Math.max(BUF_W, Math.round((rect.width || BUF_W * 2) * dpr));
    const targetH = Math.max(BUF_H, Math.round((rect.height || BUF_H * 2) * dpr));
    if (this.canvas.width !== targetW || this.canvas.height !== targetH) {
      this.canvas.width = targetW;
      this.canvas.height = targetH;
      this.displayCtx.imageSmoothingEnabled = false;
    }
  }

  start() {
    if (this.running) return;
    this.running = true;
    this.resize();
    this.lastTs = performance.now();
    if (!document.hidden) {
      this._scheduleRaf();
    }
  }

  stop() {
    this.running = false;
    this._pauseRaf();
  }

  _pauseRaf() {
    if (this.rafId) {
      cancelAnimationFrame(this.rafId);
      this.rafId = 0;
    }
  }

  _scheduleRaf() {
    if (this.rafId || !this.running) return;
    this.rafId = requestAnimationFrame((ts) => this._loop(ts));
  }

  setChampionPose(pose) {
    this.champState = pose;
    this.champAnimTimer = 0;
    this.champLockSec = pose === "victory" ? 999 : 0;
  }

  setMonolithCharge(ratio = 0) {
    const clamped = Math.max(0, Math.min(1, Number(ratio) || 0));
    if (clamped <= 0) this.monolithCharge = 0;
    else if (clamped < 0.45) this.monolithCharge = 1;
    else if (clamped < 0.85) this.monolithCharge = 2;
    else this.monolithCharge = 3;
  }

  syncHudState(hud) {
    if (!hud) return;
    this.modeId = hud.modeId || "blitz_100";
    this.phase = hud.phase || 1;
    this.multiplier = hud.multiplier || 1;
    this.streak = hud.streak || 0;
    this.isPlaying = hud.state === "playing" || hud.state === "correction";

    // Shift sky into Crimson & Molten Gold Olympic Overdrive during Typing Phase 2, 3x-4x combo, or Sudden Death 10+ streak
    const isOverdrive =
      this.phase === 2 ||
      this.multiplier >= 3 ||
      (this.modeId === "sudden_death" && this.streak >= 10);
    this.targetOverdrive = isOverdrive ? 1 : this.multiplier === 2 ? 0.35 : 0;

    if (this.modeId === "sprint_30") {
      this.progressRatio = Math.min(1, (hud.totalAnswered || 0) / 30);
    } else if (this.modeId === "blitz_100") {
      this.progressRatio = Math.min(1, Math.max(0, 1 - (hud.remainingMs || 0) / 100000));
    } else {
      this.progressRatio = Math.min(1, (hud.streak || 0) / 25);
    }

    this.champX.setTarget(CHAMP_BASE_X + this.progressRatio * 76);

    if (this.champLockSec <= 0) {
      if (hud.state === "finished") {
        this.champState = "victory";
      } else if (this.isPlaying) {
        this.champState = "sprint";
      } else {
        this.champState = "idle";
      }
    }
  }

  triggerKeySpark(normX = 0.5, normY = 0.82) {
    const fx = Math.round(normX * BUF_W);
    const fy = Math.round(normY * BUF_H);
    this.vfx.burstHomingRuneSparks(fx, fy, MONOLITH_X, MONOLITH_FLOOR_Y - 34);
    this.monolithPop.impulse(1.8);
  }

  triggerCorrectImpact({
    multiplier = 1,
    streak = 1,
    milestone = false,
    phaseChanged = false,
    isCritical = false,
    gained = 100
  } = {}) {
    // 1. Champion leaping sun-spear attack animation
    this.champState = "attack";
    this.champAnimTimer = 0;
    this.champLockSec = 0.38;
    this.champYOffset.impulse(-125);

    // 2. Sun-spear / 1.5x golden lightning bolt
    this.beamTimer = isCritical ? 0.32 : 0.22;
    this.beamCritical = Boolean(isCritical);

    // 3. Monolith 64-100 debris shatter explosion + brief respawn pop
    this.monolithCharge = 0;
    this.monolithHiddenSec = 0.24;
    this.monolithPop.snap(0.45);
    this.vfx.burstMonolithShatter(MONOLITH_X, MONOLITH_FLOOR_Y - 32, multiplier, isCritical);

    const label = isCritical ? `CRIT +${gained}!` : `+${gained}`;
    this.vfx.spawnCallout(MONOLITH_X, MONOLITH_FLOOR_Y - 64, label, isCritical ? PAL.cyanHi : PAL.goldHi);

    // 4. Trigger Mexican-wave crowd celebration on any 2+ streak
    if (streak >= 2) {
      this.waveTimer = 0;
    }

    // 5. Camera shake, 45ms milestone hit-stop & zoom-punch
    this.vfx.addTrauma(milestone || isCritical ? 0.52 : 0.28);
    this.vfx.triggerFlash(isCritical ? PAL.cyanHi : PAL.goldHi, milestone ? 0.24 : 0.14);

    const isCriticalMilestone = streak > 0 && streak % 5 === 0;
    if (isCriticalMilestone || phaseChanged || multiplier >= 4) {
      this.vfx.triggerHitStop(45);
      this.vfx.zoomPunch(phaseChanged ? 0.95 : 0.72);
      this.vfx.triggerChromatic(0.6);
    }
  }

  triggerMistakeImpact(isFatal = false) {
    this.champState = "stagger";
    this.champAnimTimer = 0;
    this.champLockSec = 0.45;
    this.monolithCharge = 0;

    this.vfx.addTrauma(isFatal ? 0.85 : 0.48);
    this.vfx.triggerChromatic(isFatal ? 1.0 : 0.6);
    this.vfx.triggerFlash(PAL.crimson1, isFatal ? 0.35 : 0.22);
    if (isFatal) {
      this.vfx.triggerHitStop(45);
      this.vfx.zoomPunch(-0.75);
    }
  }

  triggerVictoryCelebration(isPersonalBest = false, isChampionS = false) {
    this.setChampionPose("victory");
    this.waveTimer = 0;
    if (isPersonalBest || isChampionS) {
      this.vfx.burstVictoryConfetti();
      this.vfx.zoomPunch(1.05);
      this.vfx.triggerHitStop(45);
      this.vfx.triggerFlash(PAL.goldHi, 0.28);
      if (isPersonalBest) {
        this.vfx.spawnCallout(BUF_W * 0.5, 96, "NEW PERSONAL BEST!", PAL.goldHi);
      }
    }
  }

  _loop(ts) {
    this.rafId = 0;
    if (!this.running || document.hidden) return;
    const dt = Math.min(0.05, Math.max(0.001, (ts - this.lastTs) / 1000));
    this.lastTs = ts;

    this._update(dt);
    this._render();
    this._scheduleRaf();
  }

  _update(dt) {
    const frozen = this.vfx.step(dt);
    if (frozen) return;

    this.time += dt;
    this.overdriveMix += (this.targetOverdrive - this.overdriveMix) * Math.min(1, dt * 2.5);

    // Parallax track advance when sprinting
    const scrollSpd = this.isPlaying ? 34 + this.multiplier * 12 : 6;
    this.scrollX = (this.scrollX + scrollSpd * dt) % 9600;

    // Champion animation timer
    this.champAnimTimer += dt;
    if (this.champLockSec > 0 && this.champLockSec < 900) {
      this.champLockSec = Math.max(0, this.champLockSec - dt);
      if (this.champLockSec <= 0) {
        this.champState = this.isPlaying ? "sprint" : "idle";
        this.champAnimTimer = 0;
      }
    }

    this.champX.step(dt);
    this.champYOffset.step(dt);

    if (this.monolithHiddenSec > 0) {
      this.monolithHiddenSec = Math.max(0, this.monolithHiddenSec - dt);
    } else {
      this.monolithPop.setTarget(1);
      this.monolithPop.step(dt);
    }

    this.beamTimer = Math.max(0, this.beamTimer - dt);

    if (this.waveTimer >= 0) {
      this.waveTimer += dt;
      if (this.waveTimer > 1.55) this.waveTimer = -1;
    }

    // Layer 1 clouds
    for (const c of this.clouds) {
      c.x += c.spd * dt;
      if (c.x > BUF_W + 20) c.x = -c.w - 10;
    }

    // Layer 4 dust motes
    for (const m of this.motes) {
      m.x += m.vx * dt;
      m.y += m.vy * dt;
      if (m.x < 0) m.x += BUF_W;
      if (m.x >= BUF_W) m.x -= BUF_W;
      if (m.y < 20) m.y = 240;
    }

    // Layer 7 drifting olive leaves
    for (const lf of this.leaves) {
      lf.x += (lf.vx - this.multiplier * 5) * dt;
      lf.y += (lf.vy + Math.sin(this.time * 2.5 + lf.phase) * 5) * dt;
      if (lf.x < -8) lf.x = BUF_W + 8;
      if (lf.y > BUF_H + 8) lf.y = -6;
    }

    // Continuous brazier embers
    this.emberAccum += dt * (9 + this.multiplier * 4);
    while (this.emberAccum >= 1) {
      this.emberAccum -= 1;
      const bx = Math.random() < 0.5 ? 46 : 434;
      this.vfx.spawnBrazierEmber(bx, 168, 1 + this.overdriveMix * 0.6);
    }

    // Champion sprint sand-kick puffs
    if (this.isPlaying && this.champState === "sprint") {
      this.sandAccum += dt * (5 + this.multiplier * 1.5);
      if (this.sandAccum >= 1) {
        this.sandAccum -= 1;
        this.vfx.spawnSandKick(this.champX.value - 8, CHAMP_FLOOR_Y);
      }
    }
  }

  _render() {
    const ctx = this.bufCtx;
    const bCtx = this.bloomCtx;
    const bs = this.bloomScale;

    bCtx.clearRect(0, 0, this.bloomCanvas.width, this.bloomCanvas.height);

    ctx.save();
    // Apply pixel-snapped camera zoom & shake
    const zoom = Math.max(0.96, Math.min(1.07, this.vfx.zoomSpring.value));
    if (Math.abs(zoom - 1) > 0.002 || this.vfx.camOffsetX !== 0 || this.vfx.camOffsetY !== 0) {
      ctx.translate(Math.round(BUF_W * 0.5 + this.vfx.camOffsetX), Math.round(BUF_H * 0.5 + this.vfx.camOffsetY));
      ctx.scale(zoom, zoom);
      ctx.translate(-Math.round(BUF_W * 0.5), -Math.round(BUF_H * 0.5));
    }

    // 1. LAYER 0 — Dithered Aegean Sky & Celestial Dome
    this._drawLayer0Sky(ctx, bCtx, bs);

    // 2. LAYER 1 — Distant Mount Olympus & Cloud Sea
    this._drawLayer1OlympusAndClouds(ctx);

    // 3. LAYER 2 — Far Parthenon Acropolis & Cypress Ridge
    this._drawLayer2AcropolisRidge(ctx);

    // 4. LAYER 3 — Outer Colosseum Upper Tier, Banners & 168 Mexican-Wave Spectators
    this._drawLayer3ColosseumUpper(ctx);

    // 5. LAYER 4 — Volumetric Pixel God-Rays & Sunlit Dust Motes
    this._drawLayer4GodRaysAndMotes(ctx);

    // 6. LAYER 5 — Midground Marble Wall, Lion Statues, Olympic Braziers & Victory Gate
    this._drawLayer5MidgroundWall(ctx, bCtx, bs);
    this.vfx.renderLayer(ctx, 5, this.atlas, bCtx, bs);

    // 7. LAYER 6 — Perspective 32-Bit Flagstone & Sand Track + Champion & Verb Monolith
    this._drawLayer6TrackAndEntities(ctx, bCtx, bs);
    this.vfx.renderLayer(ctx, 6, this.atlas, bCtx, bs);

    // 8. LAYER 7 — Foreground Balustrades, Drifting Olive Leaves, Particles & Vignette
    this.vfx.renderLayer(ctx, 7, this.atlas, bCtx, bs);
    this._drawLayer7Foreground(ctx);

    ctx.restore();

    // Additive Pixel-Bloom Post-Processing Pass
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    ctx.globalAlpha = 0.42 + this.overdriveMix * 0.16;
    ctx.drawImage(this.bloomCanvas, 0, 0, BUF_W, BUF_H);
    ctx.restore();

    // Screen impact flash
    if (this.vfx.flashAlpha > 0.01) {
      ctx.save();
      ctx.globalAlpha = this.vfx.flashAlpha;
      ctx.fillStyle = this.vfx.flashColor;
      ctx.fillRect(0, 0, BUF_W, BUF_H);
      ctx.restore();
    }

    // Crisp nearest-neighbor upscale blit to viewport-locked 4:3 display canvas
    const dW = this.canvas.width;
    const dH = this.canvas.height;
    this.displayCtx.imageSmoothingEnabled = false;
    this.displayCtx.drawImage(this.bufCanvas, 0, 0, dW, dH);

    // Pixel-shifted RGB chromatic impact flash on display canvas
    if (this.vfx.chromatic > 0.06) {
      const pxShift = Math.max(2, Math.round(this.vfx.chromatic * 6));
      this.displayCtx.save();
      this.displayCtx.globalCompositeOperation = "lighter";
      this.displayCtx.globalAlpha = 0.22 * this.vfx.chromatic;
      this.displayCtx.drawImage(this.bufCanvas, -pxShift, 0, dW, dH);
      this.displayCtx.drawImage(this.bufCanvas, pxShift, 0, dW, dH);
      this.displayCtx.restore();
    }
  }

  _drawLayer0Sky(ctx, bCtx, bs) {
    ctx.drawImage(this.atlas.skyDay, 0, 0);
    if (this.overdriveMix > 0.02) {
      ctx.save();
      ctx.globalAlpha = Math.min(1, this.overdriveMix);
      ctx.drawImage(this.atlas.skyOverdrive, 0, 0);
      ctx.restore();
    }

    // Twinkling pixel stars in upper celestial dome
    for (let i = 0; i < 22; i += 1) {
      const sx = (i * 67 + 19) % BUF_W;
      const sy = 8 + ((i * 29) % 54);
      const blink = Math.sin(this.time * (2.5 + (i % 3)) + i) > 0.15;
      if (blink) {
        ctx.fillStyle = this.overdriveMix > 0.5 ? PAL.gold1 : PAL.marbleHi;
        ctx.fillRect(sx, sy, i % 5 === 0 ? 2 : 1, 1);
      }
    }

    // Stepped 32-bit pixel Solar Disc & Halo
    const sunX = 382;
    const sunY = Math.round(48 + this.overdriveMix * 18);
    const rings = [
      [26, this.overdriveMix > 0.5 ? PAL.crimson1 : PAL.skyDay4],
      [18, PAL.gold2],
      [12, PAL.gold1],
      [7, PAL.goldHi]
    ];
    for (const [rad, col] of rings) {
      ctx.fillStyle = col;
      for (let dy = -rad; dy <= rad; dy += 1) {
        const span = Math.round(Math.sqrt(Math.max(0, rad * rad - dy * dy)));
        if (rad === 26 && ((dy + sunY) & 1) === 1) continue; // dithered outer halo
        ctx.fillRect(sunX - span, sunY + dy, span * 2, 1);
      }
    }

    bCtx.fillStyle = PAL.gold1;
    bCtx.fillRect(Math.round((sunX - 10) * bs), Math.round((sunY - 10) * bs), 10, 10);
  }

  _drawLayer1OlympusAndClouds(ctx) {
    const pOff = Math.floor(this.scrollX * 0.06) % BUF_W;
    const mtnDark = this.overdriveMix > 0.5 ? "#3b1429" : "#1f3f73";
    const mtnMid = this.overdriveMix > 0.5 ? "#5e1f33" : "#315b96";
    const snowCol = this.overdriveMix > 0.5 ? PAL.gold1 : PAL.marble1;

    const peaks = [
      [40, 118, 72],
      [140, 96, 90],
      [255, 82, 108],
      [370, 102, 86],
      [455, 114, 70]
    ];

    for (let pass = 0; pass < 2; pass += 1) {
      const baseShift = pass * BUF_W - pOff;
      for (const [px, topY, halfW] of peaks) {
        const cx = px + baseShift;
        if (cx + halfW < -10 || cx - halfW > BUF_W + 10) continue;
        const baseH = 148 - topY;
        for (let y = 0; y < baseH; y += 1) {
          const span = Math.max(1, Math.round((y / baseH) * halfW));
          ctx.fillStyle = mtnDark;
          ctx.fillRect(cx - span, topY + y, span * 2, 1);
          // Sunlit right slope & snow cap
          ctx.fillStyle = y < 14 + ((cx + y) % 5) ? snowCol : mtnMid;
          ctx.fillRect(cx, topY + y, span, 1);
        }
      }

      // Distant summit temple silhouette on Mount Olympus peak (px=255)
      const tx = 247 + baseShift;
      if (tx > -30 && tx < BUF_W + 30) {
        ctx.fillStyle = mtnDark;
        ctx.fillRect(tx, 76, 16, 2);
        ctx.fillRect(tx + 3, 74, 10, 2);
        for (let c = 0; c < 4; c += 1) {
          ctx.fillRect(tx + 2 + c * 4, 78, 2, 5);
        }
      }
    }

    // Layered scrolling pixel cumulus cloud sea
    for (const c of this.clouds) {
      const cx = Math.round(c.x);
      const cy = Math.round(c.y);
      ctx.fillStyle = this.overdriveMix > 0.5 ? PAL.terra1 : PAL.skyDay4;
      ctx.fillRect(cx + 2, cy + 4, c.w - 4, c.h - 2);
      ctx.fillStyle = this.overdriveMix > 0.5 ? PAL.gold1 : PAL.marbleHi;
      ctx.fillRect(cx + 4, cy + 1, c.w - 8, c.h - 3);
      ctx.fillRect(cx + 10, cy - 2, Math.max(8, c.w - 22), 4);
    }
  }

  _drawLayer2AcropolisRidge(ctx) {
    const pOff = Math.floor(this.scrollX * 0.14) % BUF_W;
    const cliffDark = this.overdriveMix > 0.5 ? "#451c27" : "#3a4d5c";
    const cliffHi = this.overdriveMix > 0.5 ? "#783132" : "#5e7482";

    ctx.fillStyle = cliffDark;
    ctx.fillRect(0, 126, BUF_W, 26);

    const swayFrame = Math.floor(this.time * 2.2) % 3;
    const cypSpr = this.atlas.cypress[swayFrame];

    for (let pass = 0; pass < 2; pass += 1) {
      const ox = pass * BUF_W - pOff;
      // Cliff ridge steps
      ctx.fillStyle = cliffHi;
      ctx.fillRect(ox + 30, 122, 180, 6);
      ctx.fillRect(ox + 260, 120, 170, 8);

      // Far Parthenon Acropolis Marble Colonnade
      const ax = ox + 298;
      if (ax > -90 && ax < BUF_W + 90) {
        // Stepped stylobate
        ctx.fillStyle = PAL.marble3;
        ctx.fillRect(ax - 4, 115, 76, 5);
        // 8 pixel columns
        for (let i = 0; i < 8; i += 1) {
          ctx.fillStyle = PAL.marble1;
          ctx.fillRect(ax + i * 9, 98, 3, 17);
          ctx.fillStyle = PAL.marble3;
          ctx.fillRect(ax + i * 9 + 3, 98, 1, 17);
        }
        // Entablature & triangular pediment
        ctx.fillStyle = PAL.marble2;
        ctx.fillRect(ax - 2, 94, 72, 4);
        for (let py = 0; py < 8; py += 1) {
          const span = 68 - py * 8;
          ctx.fillStyle = py === 0 ? PAL.gold2 : PAL.marble1;
          ctx.fillRect(ax + 34 - Math.floor(span * 0.5), 93 - py, span, 1);
        }
      }

      // Swaying Mediterranean cypress trees along the ridge
      const treeXs = [22, 58, 92, 198, 252, 392, 436];
      for (let i = 0; i < treeXs.length; i += 1) {
        const tx = ox + treeXs[i];
        if (tx > -24 && tx < BUF_W + 24) {
          const cSpr = this.atlas.cypress[(swayFrame + i) % 3];
          ctx.drawImage(cSpr, tx, 86 + (i % 2) * 4);
        }
      }
    }
  }

  _drawLayer3ColosseumUpper(ctx) {
    // Monumental Colosseum Upper Travertine Gallery (y: 132..188)
    ctx.fillStyle = PAL.ink;
    ctx.fillRect(0, 131, BUF_W, 1);
    ctx.fillStyle = PAL.marble1;
    ctx.fillRect(0, 132, BUF_W, 4);
    ctx.fillStyle = PAL.marble2;
    ctx.fillRect(0, 136, BUF_W, 52);

    // Curved pixel stone arches (15 arches across 480px -> 32px pitch)
    const bannerFrame = Math.floor(this.time * 8) % 6;
    const bannerKeys = ["crimson", "gold", "cobalt"];

    for (let i = 0; i < 15; i += 1) {
      const ax = i * 32;
      // Arch dark opening
      ctx.fillStyle = PAL.inkSoft;
      ctx.fillRect(ax + 6, 145, 20, 22);
      ctx.fillRect(ax + 8, 142, 16, 3);
      ctx.fillRect(ax + 11, 140, 10, 2);

      // Specular pixel keystone & arch rim
      ctx.fillStyle = PAL.marbleHi;
      ctx.fillRect(ax + 14, 139, 4, 2);
      ctx.fillRect(ax + 5, 145, 1, 22);

      // Fluted Corinthian Pilaster between arches
      ctx.fillStyle = PAL.marble1;
      ctx.fillRect(ax + 1, 137, 4, 31);
      ctx.fillStyle = PAL.marble3;
      ctx.fillRect(ax + 3, 137, 1, 31);
      ctx.fillStyle = PAL.gold2;
      ctx.fillRect(ax, 137, 6, 2);

      // Fluttering 6-frame Olympic Silk Banner on alternating pillars
      if (i % 2 === 1) {
        const bKey = bannerKeys[(i >> 1) % 3];
        const bSpr = this.atlas.banners[bKey][(bannerFrame + i) % 6];
        ctx.drawImage(bSpr, ax - 4, 139);
      }
    }

    // Tiered spectator bleachers & 168 animated pixel spectators (2 rows x 48 + upper arch watchers)
    ctx.fillStyle = PAL.marble4;
    ctx.fillRect(0, 168, BUF_W, 20);
    ctx.fillStyle = PAL.marble3;
    ctx.fillRect(0, 168, BUF_W, 2);
    ctx.fillRect(0, 177, BUF_W, 2);

    const waveCol = this.waveTimer >= 0 ? (this.waveTimer / 1.45) * 64 : -99;

    for (let row = 0; row < 2; row += 1) {
      const count = 56;
      const baseY = row === 0 ? 158 : 169;
      for (let s = 0; s < count; s += 1) {
        const sx = s * 9 + (row * 4) - 4;
        const dist = Math.abs(s - waveCol);
        let pose = 0;
        let jumpY = 0;
        if (dist < 4.5) {
          pose = 2;
          jumpY = -3;
        } else if (dist < 8.5 || (this.streak >= 5 && ((s + Math.floor(this.time * 6)) % 5 === 0))) {
          pose = 1;
          jumpY = -1;
        } else if (((s + row + Math.floor(this.time * 3)) % 9) === 0) {
          pose = 1;
        }
        const specSet = this.atlas.spectators[(s * 3 + row * 2) % this.atlas.spectators.length];
        ctx.drawImage(specSet[pose], sx, baseY + jumpY);
      }
    }
  }

  _drawLayer4GodRaysAndMotes(ctx) {
    // Diagonal 4x4 Bayer-dithered golden pixel god-rays streaming through Colosseum arches
    const rayCol = this.overdriveMix > 0.5 ? PAL.gold2 : PAL.goldHi;
    ctx.fillStyle = rayCol;
    for (let r = 0; r < 4; r += 1) {
      const baseX = 76 + r * 112 + Math.round(Math.sin(this.time * 0.6 + r) * 8);
      for (let y = 138; y < 236; y += 2) {
        const dy = y - 138;
        const xLeft = baseX - Math.floor(dy * 0.45);
        const width = 18 + Math.floor(dy * 0.22);
        const bRow = BAYER4[y & 3];
        for (let dx = 0; dx < width; dx += 2) {
          if (bRow[(xLeft + dx) & 3] < 4) {
            ctx.fillRect(xLeft + dx, y, 1, 1);
          }
        }
      }
    }

    // Sunlit pixel dust motes
    for (const m of this.motes) {
      if (Math.sin(this.time * 3 + m.phase) > -0.2) {
        ctx.fillStyle = PAL.goldHi;
        ctx.fillRect(Math.round(m.x), Math.round(m.y), 1, 1);
      }
    }
  }

  _drawLayer5MidgroundWall(ctx, bCtx, bs) {
    // Midground Parian Marble Arena Podium Wall (y: 186..212)
    ctx.fillStyle = PAL.ink;
    ctx.fillRect(0, 186, BUF_W, 1);
    ctx.fillStyle = PAL.marbleHi;
    ctx.fillRect(0, 187, BUF_W, 2);
    ctx.fillStyle = PAL.marble1;
    ctx.fillRect(0, 189, BUF_W, 21);
    ctx.fillStyle = PAL.marble3;
    ctx.fillRect(0, 208, BUF_W, 3);
    ctx.fillStyle = PAL.ink;
    ctx.fillRect(0, 211, BUF_W, 1);

    // Scrolling Carved Greek Key Meander & Relief Frieze Panels
    const wOff = Math.floor(this.scrollX * 0.45) % 48;
    for (let x = -wOff; x < BUF_W + 48; x += 48) {
      ctx.fillStyle = PAL.marble2;
      ctx.fillRect(x + 4, 192, 40, 13);
      ctx.fillStyle = PAL.marble3;
      ctx.fillRect(x + 6, 194, 36, 1);
      // Carved Greek relief figures inside frieze
      ctx.fillStyle = PAL.marbleHi;
      ctx.fillRect(x + 12, 196, 6, 7);
      ctx.fillRect(x + 22, 195, 8, 8);
      ctx.fillRect(x + 34, 196, 5, 7);
      ctx.fillStyle = PAL.gold2;
      ctx.fillRect(x + 1, 194, 2, 9);
    }

    // Carved Stone Lion Statues perched on marble pedestals
    ctx.drawImage(this.atlas.lion, 82, 165);
    ctx.drawImage(this.atlas.lion, 336, 165);

    // Monumental Laurel-Crowned Victory Archway on right horizon
    const vx = 414;
    const vy = 150;
    ctx.fillStyle = PAL.ink;
    ctx.fillRect(vx - 1, vy - 1, 46, 63);
    ctx.fillStyle = PAL.marble1;
    ctx.fillRect(vx, vy, 44, 61);
    ctx.fillStyle = PAL.marbleHi;
    ctx.fillRect(vx, vy, 44, 3);
    ctx.fillStyle = PAL.gold2;
    ctx.fillRect(vx + 2, vy + 5, 40, 3);
    // Arch portal
    ctx.fillStyle = PAL.inkSoft;
    ctx.fillRect(vx + 11, vy + 18, 22, 43);
    ctx.fillRect(vx + 14, vy + 15, 16, 3);
    // Golden Laurel Wreath Crown on Archway
    ctx.fillStyle = PAL.gold1;
    ctx.fillRect(vx + 18, vy + 9, 8, 2);
    ctx.fillRect(vx + 16, vy + 11, 2, 3);
    ctx.fillRect(vx + 26, vy + 11, 2, 3);

    // Twin Bronze Olympic Tripods with 8-Frame Pixel Fire
    const fireFrame = Math.floor(this.time * 13) % 8;
    ctx.drawImage(this.atlas.brazier[fireFrame], 30, 164);
    ctx.drawImage(this.atlas.brazier[(fireFrame + 4) % 8], 418, 164);

    // Brazier fire bloom on additive buffer
    bCtx.fillStyle = PAL.gold2;
    bCtx.fillRect(Math.round(38 * bs), Math.round(170 * bs), 8, 9);
    bCtx.fillRect(Math.round(426 * bs), Math.round(170 * bs), 8, 9);
  }

  _drawLayer6TrackAndEntities(ctx, bCtx, bs) {
    // Perspective 32-Bit Sandstone & Travertine Flagstone Arena Track (y: 212..360)
    const bandColors = [
      [212, 10, PAL.sandHi],
      [222, 16, PAL.sand1],
      [238, 26, PAL.sand2],
      [264, 38, PAL.sand3],
      [302, 58, PAL.sand4]
    ];
    for (const [by, bh, col] of bandColors) {
      ctx.fillStyle = col;
      ctx.fillRect(0, by, BUF_W, bh);
    }

    // Bayer-dithered transitions between sand bands
    for (const seamY of [222, 238, 264, 302]) {
      ctx.fillStyle = PAL.sand3;
      for (let x = 0; x < BUF_W; x += 2) {
        if ((x & 3) === 0) ctx.fillRect(x, seamY - 1, 1, 1);
      }
    }

    // Carved Travertine Track Lane Lines & Scrolling Perspective Flagstone Joints
    ctx.fillStyle = PAL.marble1;
    ctx.fillRect(0, 218, BUF_W, 2);
    ctx.fillRect(0, 244, BUF_W, 2);
    ctx.fillStyle = PAL.marble4;
    ctx.fillRect(0, 220, BUF_W, 1);
    ctx.fillRect(0, 246, BUF_W, 1);

    const tOff = Math.floor(this.scrollX) % 40;
    for (let x = -tOff; x < BUF_W + 40; x += 40) {
      ctx.fillStyle = PAL.sand3;
      ctx.fillRect(x, 220, 2, 24);
      // Fallen pixel olive leaves & stone pebbles scrolling on the sand
      ctx.fillStyle = PAL.olive2;
      ctx.fillRect(x + 14, 228, 3, 2);
      ctx.fillStyle = PAL.marble3;
      ctx.fillRect(x + 27, 236, 2, 2);
      ctx.fillStyle = PAL.sand4;
      ctx.fillRect(x + 8, 256, 3, 2);
    }

    // World-Space Pixel Track Progress Stones (x: 84..396, y: 249)
    ctx.fillStyle = PAL.ink;
    ctx.fillRect(83, 249, 314, 5);
    const fillW = Math.round(Math.max(0, Math.min(1, this.progressRatio)) * 312);
    if (fillW > 0) {
      ctx.fillStyle = this.overdriveMix > 0.5 ? PAL.crimson1 : PAL.gold2;
      ctx.fillRect(84, 250, fillW, 3);
      ctx.fillStyle = PAL.goldHi;
      ctx.fillRect(84, 250, fillW, 1);
    }

    // --- Animated Verb Target Monolith / Shield ---
    if (this.monolithHiddenSec <= 0) {
      const mScale = Math.max(0.5, Math.min(1.18, this.monolithPop.value));
      const mSpr = this.atlas.monolith[this.monolithCharge] || this.atlas.monolith[0];
      const mw = Math.round(mSpr.width * mScale);
      const mh = Math.round(mSpr.height * mScale);
      const mx = Math.round(MONOLITH_X - mw * 0.5);
      const my = Math.round(MONOLITH_FLOOR_Y - mh + Math.sin(this.time * 3.5) * 2);

      // Dynamic pixel contact shadow beneath Monolith
      ctx.fillStyle = PAL.inkSoft;
      ctx.fillRect(MONOLITH_X - 20, MONOLITH_FLOOR_Y - 1, 40, 4);
      ctx.fillRect(MONOLITH_X - 15, MONOLITH_FLOOR_Y - 2, 30, 6);

      ctx.drawImage(mSpr, mx, my, mw, mh);

      if (this.monolithCharge >= 1) {
        bCtx.fillStyle = this.monolithCharge >= 2 ? PAL.cyan1 : PAL.gold1;
        bCtx.fillRect(Math.round((MONOLITH_X - 8) * bs), Math.round((my + 22) * bs), 8, 10);
      }
    }

    // --- Articulated 32-Bit Greek Champion Sprite ---
    const cx = Math.round(this.champX.value);
    const cy = Math.round(CHAMP_FLOOR_Y + this.champYOffset.value);

    // Dynamic pixel contact shadow beneath Champion
    const shadowShrink = Math.max(6, Math.round(16 + this.champYOffset.value * 0.25));
    ctx.fillStyle = PAL.inkSoft;
    ctx.fillRect(cx - shadowShrink, CHAMP_FLOOR_Y - 1, shadowShrink * 2, 4);

    // Crackling Overdrive Pixel Energy Aura (2x -> 4x)
    if (this.multiplier >= 2) {
      const auraFrame = Math.floor(this.time * 14) % 4;
      const aSpr = this.atlas.overdriveAura[auraFrame];
      ctx.drawImage(aSpr, cx - 28, cy - 56);
      bCtx.fillStyle = this.multiplier >= 3 ? PAL.gold2 : PAL.cyan1;
      bCtx.fillRect(Math.round((cx - 12) * bs), Math.round((cy - 40) * bs), 12, 18);
    }

    const champSet = this.overdriveMix > 0.5 ? this.atlas.championCrimson : this.atlas.championCobalt;
    const frames = champSet[this.champState] || champSet.idle;
    const fps =
      this.champState === "sprint"
        ? 11 + this.multiplier * 2
        : this.champState === "attack"
          ? 15
          : this.champState === "stagger"
            ? 10
            : 6;
    const frameIdx =
      this.champState === "attack"
        ? Math.min(frames.length - 1, Math.floor(this.champAnimTimer * fps))
        : Math.floor(this.champAnimTimer * fps) % frames.length;
    const cSpr = frames[frameIdx];
    ctx.drawImage(cSpr, cx - 24, cy - 53);

    // --- Kinetic Pixel Sun-Spear / 1.5x Golden Lightning Bolt ---
    if (this.beamTimer > 0) {
      const x0 = cx + 18;
      const y0 = cy - 26;
      const x1 = MONOLITH_X;
      const y1 = MONOLITH_FLOOR_Y - 34;
      const segs = 10;
      let prevX = x0;
      let prevY = y0;
      for (let s = 1; s <= segs; s += 1) {
        const t = s / segs;
        const jitter = this.beamCritical && s < segs ? Math.round((Math.random() - 0.5) * 14) : 0;
        const nx = Math.round(x0 + (x1 - x0) * t);
        const ny = Math.round(y0 + (y1 - y0) * t + jitter);
        this._drawPixelLine(ctx, prevX, prevY, nx, ny, this.beamCritical ? PAL.cyanHi : PAL.goldHi, this.beamCritical ? 3 : 2);
        this._drawPixelLine(bCtx, Math.round(prevX * bs), Math.round(prevY * bs), Math.round(nx * bs), Math.round(ny * bs), PAL.gold1, 2);
        prevX = nx;
        prevY = ny;
      }
      // Vertical sky-to-monolith lightning bolt on 1.5x fast critical hit!
      if (this.beamCritical) {
        let lx = MONOLITH_X;
        for (let ly = 0; ly < y1; ly += 14) {
          const nextLx = MONOLITH_X + Math.round((Math.random() - 0.5) * 16);
          this._drawPixelLine(ctx, lx, ly, nextLx, Math.min(y1, ly + 14), PAL.goldHi, 2);
          this._drawPixelLine(bCtx, Math.round(lx * bs), Math.round(ly * bs), Math.round(nextLx * bs), Math.round(Math.min(y1, ly + 14) * bs), PAL.cyanHi, 2);
          lx = nextLx;
        }
      }
    }
  }

  _drawPixelLine(ctx, x0, y0, x1, y1, color, size = 2) {
    const steps = Math.max(1, Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)));
    ctx.fillStyle = color;
    for (let i = 0; i <= steps; i += 1) {
      const x = Math.round(x0 + ((x1 - x0) * i) / steps);
      const y = Math.round(y0 + ((y1 - y0) * i) / steps);
      ctx.fillRect(x, y, size, size);
    }
  }

  _drawLayer7Foreground(ctx) {
    // Drifting green & gold pixel olive leaves blowing across the arena
    for (const lf of this.leaves) {
      const lx = Math.round(lf.x);
      const ly = Math.round(lf.y);
      ctx.fillStyle = PAL.ink;
      ctx.fillRect(lx - 1, ly - 1, 5, 4);
      ctx.fillStyle = lf.gold ? PAL.gold1 : PAL.olive1;
      ctx.fillRect(lx, ly, 3, 2);
    }

    // Foreground Stone Balustrade Silhouettes at bottom-left & bottom-right corners
    const drawCornerBalustrade = (startX, flip) => {
      ctx.fillStyle = PAL.ink;
      ctx.fillRect(startX, 326, 62, 34);
      ctx.fillStyle = PAL.inkSoft;
      ctx.fillRect(startX + (flip ? 0 : 2), 328, 58, 4);
      for (let b = 0; b < 3; b += 1) {
        const bx = startX + 8 + b * 18;
        ctx.fillStyle = PAL.marble5;
        ctx.fillRect(bx, 334, 8, 26);
        ctx.fillStyle = PAL.ink;
        ctx.fillRect(bx + 10, 334, 8, 26);
      }
    };
    drawCornerBalustrade(0, false);
    drawCornerBalustrade(BUF_W - 62, true);

    // Stepped 32-bit pixel edge vignette
    ctx.fillStyle = "rgba(14, 8, 5, 0.34)";
    ctx.fillRect(0, 0, BUF_W, 4);
    ctx.fillRect(0, BUF_H - 4, BUF_W, 4);
    ctx.fillRect(0, 0, 4, BUF_H);
    ctx.fillRect(BUF_W - 4, 0, 4, BUF_H);
  }
}

// Re-export 32-Bit Pixel UI Icons so all imports across HUD, menu & leaderboard render crisp pixel art
export const drawLaurelMedallion = drawPixelLaurelMedallion;
export const drawColosseumCrest = drawPixelColosseumCrest;
export const drawAudioIcon = drawPixelAudioIcon;
export const drawDirectionBadgeCanvas = drawPixelDirectionBadge;
