// The SLSJ Past Tense Championship — AAA 5-Layer Ancient Greek Colosseum Stage Renderer
// Virtual 1200x900 (4:3 iPad Stage), DPR <= 2, Clamped dt <= 0.05, Offscreen Bloom Buffer,
// Dynamic Light Halos, RGB Chromatic Aberration, and Procedural Canvas Icon Kit.
// Strictly ZERO Unicode emojis and ZERO SVG elements anywhere in this module.

import { Spring1D, VFXEngine, computeSquashStretch } from "./pt-vfx.js";

export const STAGE_W = 1200;
export const STAGE_H = 900;

function lerp(a, b, t) {
  return a + (b - a) * t;
}

function lerpColor(hexA, hexB, t) {
  const pa = parseInt(hexA.slice(1), 16);
  const pb = parseInt(hexB.slice(1), 16);
  const r = Math.round(lerp((pa >> 16) & 255, (pb >> 16) & 255, t));
  const g = Math.round(lerp((pa >> 8) & 255, (pb >> 8) & 255, t));
  const b = Math.round(lerp(pa & 255, pb & 255, t));
  return `rgb(${r},${g},${b})`;
}

export class TrialStageRenderer {
  constructor(canvas, { audio = null } = {}) {
    this.canvas = canvas;
    this.ctx = canvas.getContext("2d", { alpha: false });
    this.audio = audio;
    this.vfx = new VFXEngine();

    // Offscreen downsampled glow buffer (0.35x) for true real-time bloom
    this.glowScale = 0.35;
    this.glowCanvas = document.createElement("canvas");
    this.glowCanvas.width = Math.round(STAGE_W * this.glowScale);
    this.glowCanvas.height = Math.round(STAGE_H * this.glowScale);
    this.glowCtx = this.glowCanvas.getContext("2d");

    // Offscreen chromatic aberration snapshot buffer (0.5x)
    this.chromaCanvas = document.createElement("canvas");
    this.chromaCanvas.width = Math.round(STAGE_W * 0.5);
    this.chromaCanvas.height = Math.round(STAGE_H * 0.5);
    this.chromaCtx = this.chromaCanvas.getContext("2d");

    this.time = 0;
    this.running = false;
    this.rafId = 0;
    this.lastTs = 0;
    this.dpr = 1;

    // Gameplay visual state
    this.twilightMix = 0; // 0 = sunlit Aegean day, 1 = crimson-gold Olympic twilight
    this.targetTwilight = 0;
    this.multiplier = 1;
    this.streak = 0;
    this.progressRatio = 0; // 0..1 track progress
    this.modeId = "blitz_100";
    this.phase = 1;
    this.isPlaying = false;

    // Articulated champion avatar & spring-damper physics
    this.championX = new Spring1D(235, 130, 15);
    this.championJump = new Spring1D(0, 260, 16);
    this.shieldScale = new Spring1D(1, 240, 15);
    this.progressSpring = new Spring1D(0, 120, 16);
    this.spearTimer = 0;
    this.spearFromX = 270;
    this.spearFromY = 420;
    this.spearToX = 880;
    this.spearToY = 390;
    this.crowdCheer = 0;
    this.emberAccum = 0;
    this.sandAccum = 0;

    // Layer 0 clouds
    this.clouds = Array.from({ length: 6 }, (_, i) => ({
      x: i * 240 + 40,
      y: 78 + (i % 3) * 42,
      w: 150 + (i % 4) * 38,
      spd: 7 + (i % 3) * 4
    }));

    // Layer 4 drifting golden olive/laurel leaves & sunlit dust motes
    this.leaves = Array.from({ length: 16 }, (_, i) => ({
      x: (i * 197) % STAGE_W,
      y: (i * 131) % STAGE_H,
      vx: -24 - (i % 4) * 11,
      vy: 14 + (i % 3) * 9,
      rot: i * 0.9,
      vRot: 0.8 + (i % 3) * 0.5,
      size: 6 + (i % 3) * 2.5
    }));

    this.motes = Array.from({ length: 38 }, (_, i) => ({
      x: (i * 251) % STAGE_W,
      y: (i * 173) % STAGE_H,
      r: 1.4 + (i % 4) * 0.7,
      vx: -9 + (i % 5) * 4,
      vy: -14 - (i % 4) * 5,
      phase: i * 0.65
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
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = Math.round(STAGE_W * this.dpr);
    const h = Math.round(STAGE_H * this.dpr);
    if (this.canvas.width !== w || this.canvas.height !== h) {
      this.canvas.width = w;
      this.canvas.height = h;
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

  syncHudState(hud) {
    if (!hud) return;
    this.modeId = hud.modeId || "blitz_100";
    this.phase = hud.phase || 1;
    this.multiplier = hud.multiplier || 1;
    this.streak = hud.streak || 0;
    this.isPlaying = hud.state === "playing" || hud.state === "correction";

    // Shift into crimson-gold Olympic twilight during Typing Phase 2 or 3x-4x Overdrive
    this.targetTwilight = this.phase === 2 || this.multiplier >= 3 ? 1 : this.multiplier === 2 ? 0.35 : 0;

    if (this.modeId === "sprint_30") {
      this.progressRatio = Math.min(1, (hud.totalAnswered || 0) / 30);
    } else if (this.modeId === "blitz_100") {
      this.progressRatio = Math.min(1, Math.max(0, 1 - (hud.remainingMs || 0) / 100000));
    } else {
      this.progressRatio = Math.min(1, (hud.streak || 0) / 25);
    }
    this.progressSpring.setTarget(this.progressRatio);
    this.championX.setTarget(215 + this.progressRatio * 295);
  }

  triggerCorrectImpact({ multiplier = 1, milestone = false, phaseChanged = false, gained = 100 } = {}) {
    this.spearTimer = 0.28;
    this.spearFromX = this.championX.value + 44;
    this.spearFromY = 445;
    this.spearToX = 870;
    this.spearToY = 395;

    this.championJump.impulse(-380);
    this.shieldScale.impulse(-6.5);
    this.crowdCheer = 1.0;

    this.vfx.burstShieldShatter(this.spearToX, this.spearToY, multiplier);
    this.vfx.spawnCallout(this.spearToX, this.spearToY - 46, `+${gained}`, multiplier >= 3 ? "#fb923c" : "#fef08a");
    this.vfx.addTrauma(milestone ? 0.42 : 0.22);
    this.vfx.triggerFlash(multiplier >= 3 ? "#fb923c" : "#fef08a", milestone ? 0.24 : 0.14);

    if (milestone || phaseChanged) {
      this.vfx.triggerHitStop(44);
      this.vfx.zoomPunch(phaseChanged ? 1.15 : 0.82);
      this.vfx.triggerChromatic(0.55);
    }
  }

  triggerMistakeImpact(isFatal = false) {
    this.vfx.addTrauma(isFatal ? 0.78 : 0.44);
    this.vfx.triggerChromatic(isFatal ? 0.95 : 0.55);
    this.vfx.triggerFlash("#ef4444", isFatal ? 0.36 : 0.22);
    if (isFatal) {
      this.vfx.triggerHitStop(50);
      this.vfx.zoomPunch(-0.85);
    }
  }

  triggerPersonalBestBurst() {
    this.crowdCheer = 1.4;
    this.vfx.zoomPunch(1.3);
    this.vfx.triggerHitStop(46);
    this.vfx.triggerFlash("#fde047", 0.34);
    this.vfx.burstShieldShatter(STAGE_W * 0.5, STAGE_H * 0.38, 4);
    this.vfx.spawnCallout(STAGE_W * 0.5, STAGE_H * 0.3, "NEW PERSONAL BEST", "#fef08a");
  }

  triggerKeySpark(normX = 0.5, normY = 0.8) {
    this.vfx.burstRuneSparks(normX * STAGE_W, normY * STAGE_H, 10);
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
    this.twilightMix += (this.targetTwilight - this.twilightMix) * Math.min(1, dt * 2.4);
    this.crowdCheer = Math.max(0, this.crowdCheer - dt * 1.1);
    this.spearTimer = Math.max(0, this.spearTimer - dt);

    this.championX.step(dt);
    this.championJump.step(dt);
    this.shieldScale.step(dt);
    this.progressSpring.step(dt);

    // Clouds drift
    for (const c of this.clouds) {
      c.x += c.spd * dt;
      if (c.x - c.w > STAGE_W + 40) c.x = -c.w;
    }

    // Olive leaves & motes
    for (const lf of this.leaves) {
      lf.x += (lf.vx - this.multiplier * 8) * dt;
      lf.y += (lf.vy + Math.sin(this.time * 2 + lf.rot) * 14) * dt;
      lf.rot += lf.vRot * dt;
      if (lf.x < -30) lf.x = STAGE_W + 30;
      if (lf.y > STAGE_H + 30) lf.y = -20;
    }
    for (const m of this.motes) {
      m.x += m.vx * dt;
      m.y += m.vy * dt;
      if (m.x < -10) m.x = STAGE_W + 10;
      if (m.x > STAGE_W + 10) m.x = -10;
      if (m.y < -10) m.y = STAGE_H + 10;
    }

    // Brazier embers
    this.emberAccum += dt * (8 + this.multiplier * 4);
    while (this.emberAccum >= 1) {
      this.emberAccum -= 1;
      const bx = Math.random() < 0.5 ? 118 : 1082;
      this.vfx.spawnBrazierEmber(bx, 378, 1 + this.twilightMix * 0.6);
    }

    // Champion stride sand puffs while playing
    if (this.isPlaying) {
      this.sandAccum += dt * (3 + this.multiplier * 1.5);
      if (this.sandAccum >= 1) {
        this.sandAccum -= 1;
        this.vfx.spawnSandPuff(this.championX.value - 18, 535);
      }
    }
  }

  _render() {
    const ctx = this.ctx;
    const gCtx = this.glowCtx;
    const gs = this.glowScale;

    gCtx.clearRect(0, 0, this.glowCanvas.width, this.glowCanvas.height);

    ctx.save();
    ctx.scale(this.dpr, this.dpr);

    // Camera rig transform (shake + zoom punch)
    const zoom = Math.max(0.95, Math.min(1.08, this.vfx.zoomSpring.value));
    ctx.translate(STAGE_W * 0.5 + this.vfx.camOffsetX, STAGE_H * 0.5 + this.vfx.camOffsetY);
    ctx.rotate(this.vfx.camAngle);
    ctx.scale(zoom, zoom);
    ctx.translate(-STAGE_W * 0.5, -STAGE_H * 0.5);

    // LAYER 0: Deep Aegean Sky Backdrop (shifting to crimson-gold twilight)
    this._drawLayer0Sky(ctx);

    // LAYER 1: Mount Olympus, Parthenon Silhouettes, Cypress & God-Rays
    this._drawLayer1FarParallax(ctx, gCtx, gs);

    // LAYER 2: Monumental Colosseum Arena, Columns, Crowd, Braziers & Track Lanes
    this._drawLayer2Colosseum(ctx, gCtx, gs);
    this.vfx.renderLayer(ctx, 2, gCtx, gs);

    // LAYER 3: Articulated Champion Avatar, Sun-Spear Beam, Verb Shield & Overdrive Rings
    this._drawLayer3Entities(ctx, gCtx, gs);
    this.vfx.renderLayer(ctx, 3, gCtx, gs);

    // LAYER 4: Drifting Golden Olive Leaves, Dust Motes, Embers & Vignette
    this.vfx.renderLayer(ctx, 4, gCtx, gs);
    this._drawLayer4Foreground(ctx);

    // Composite offscreen downsampled bloom glow buffer
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    ctx.globalAlpha = 0.62 + this.twilightMix * 0.16;
    ctx.filter = "blur(8px)";
    ctx.drawImage(this.glowCanvas, 0, 0, STAGE_W, STAGE_H);
    ctx.filter = "none";
    ctx.restore();

    // Screen flash
    if (this.vfx.flashAlpha > 0.01) {
      ctx.save();
      ctx.globalAlpha = this.vfx.flashAlpha;
      ctx.fillStyle = this.vfx.flashColor;
      ctx.fillRect(0, 0, STAGE_W, STAGE_H);
      ctx.restore();
    }

    ctx.restore();

    // Brief RGB chromatic aberration offset on heavy impacts & Sudden-Death strikes
    if (this.vfx.chromatic > 0.05) {
      const cw = this.chromaCanvas.width;
      const ch = this.chromaCanvas.height;
      this.chromaCtx.clearRect(0, 0, cw, ch);
      this.chromaCtx.drawImage(this.canvas, 0, 0, cw, ch);
      const shift = this.vfx.chromatic * 9 * this.dpr;
      ctx.save();
      ctx.globalCompositeOperation = "screen";
      ctx.globalAlpha = 0.24 * this.vfx.chromatic;
      ctx.drawImage(this.chromaCanvas, -shift, 0, this.canvas.width, this.canvas.height);
      ctx.drawImage(this.chromaCanvas, shift, 0, this.canvas.width, this.canvas.height);
      ctx.restore();
    }
  }

  _drawLayer0Sky(ctx) {
    const t = this.twilightMix;
    const topCol = lerpColor("#0e3a78", "#2d0b22", t);
    const midCol = lerpColor("#2b78b8", "#9a2a2a", t);
    const horCol = lerpColor("#f5c77a", "#f59e0b", t);

    const skyGrad = ctx.createLinearGradient(0, 0, 0, 420);
    skyGrad.addColorStop(0, topCol);
    skyGrad.addColorStop(0.55, midCol);
    skyGrad.addColorStop(1, horCol);
    ctx.fillStyle = skyGrad;
    ctx.fillRect(0, 0, STAGE_W, STAGE_H);

    // Sun / Olympic solar disc
    const sunX = 940;
    const sunY = lerp(128, 205, t);
    const sunGrad = ctx.createRadialGradient(sunX, sunY, 12, sunX, sunY, 190);
    sunGrad.addColorStop(0, "rgba(255, 251, 224, 0.96)");
    sunGrad.addColorStop(0.32, t > 0.5 ? "rgba(251, 146, 60, 0.55)" : "rgba(253, 224, 71, 0.45)");
    sunGrad.addColorStop(1, "rgba(251, 191, 36, 0)");
    ctx.fillStyle = sunGrad;
    ctx.beginPath();
    ctx.arc(sunX, sunY, 190, 0, Math.PI * 2);
    ctx.fill();

    // Drifting sunlit cumulus clouds
    for (const c of this.clouds) {
      ctx.save();
      ctx.fillStyle = t > 0.5 ? "rgba(254, 215, 170, 0.24)" : "rgba(255, 252, 240, 0.42)";
      ctx.beginPath();
      ctx.ellipse(c.x, c.y, c.w * 0.45, 22, 0, 0, Math.PI * 2);
      ctx.ellipse(c.x - c.w * 0.24, c.y + 6, c.w * 0.28, 16, 0, 0, Math.PI * 2);
      ctx.ellipse(c.x + c.w * 0.24, c.y + 8, c.w * 0.3, 15, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  _drawLayer1FarParallax(ctx, gCtx, gs) {
    const t = this.twilightMix;

    // Distant Mount Olympus mountain ridge
    ctx.fillStyle = lerpColor("#3b5b8c", "#471d35", t);
    ctx.beginPath();
    ctx.moveTo(0, 340);
    ctx.lineTo(130, 240);
    ctx.lineTo(270, 275);
    ctx.lineTo(440, 195);
    ctx.lineTo(590, 258);
    ctx.lineTo(770, 180);
    ctx.lineTo(940, 245);
    ctx.lineTo(1090, 210);
    ctx.lineTo(STAGE_W, 270);
    ctx.lineTo(STAGE_W, 380);
    ctx.lineTo(0, 380);
    ctx.closePath();
    ctx.fill();

    // Parthenon colonnade temple silhouette atop Olympus acropolis
    const px = 710;
    const py = 188;
    ctx.fillStyle = lerpColor("#5b7499", "#5c273b", t);
    ctx.beginPath();
    ctx.moveTo(px - 6, py);
    ctx.lineTo(px + 60, py - 24);
    ctx.lineTo(px + 126, py);
    ctx.closePath();
    ctx.fill();
    ctx.fillRect(px, py, 120, 7);
    for (let i = 0; i < 7; i += 1) {
      ctx.fillRect(px + 6 + i * 17, py + 7, 7, 26);
    }
    ctx.fillRect(px - 8, py + 33, 136, 9);

    // Slender Mediterranean cypress silhouettes
    const cypressXs = [86, 154, 212, 995, 1068, 1134];
    ctx.fillStyle = lerpColor("#23474d", "#2b1628", t);
    for (let i = 0; i < cypressXs.length; i += 1) {
      const cx = cypressXs[i];
      const h = 48 + (i % 3) * 14;
      ctx.beginPath();
      ctx.moveTo(cx, 310 - h);
      ctx.quadraticCurveTo(cx + 10, 310 - h * 0.4, cx + 6, 312);
      ctx.lineTo(cx - 6, 312);
      ctx.quadraticCurveTo(cx - 10, 310 - h * 0.4, cx, 310 - h);
      ctx.fill();
    }

    // Sweeping golden volumetric god-rays
    ctx.save();
    for (let i = 0; i < 4; i += 1) {
      const sway = Math.sin(this.time * 0.45 + i * 1.3) * 28;
      const rx = 240 + i * 240 + sway;
      const grad = ctx.createLinearGradient(rx + 180, 0, rx - 140, 540);
      grad.addColorStop(0, "rgba(254, 240, 138, 0.16)");
      grad.addColorStop(0.6, "rgba(251, 191, 36, 0.05)");
      grad.addColorStop(1, "rgba(251, 191, 36, 0)");
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(rx + 130, 0);
      ctx.lineTo(rx + 235, 0);
      ctx.lineTo(rx - 40, 560);
      ctx.lineTo(rx - 180, 560);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();

    // Sun halo on glow buffer
    const sGlow = gCtx.createRadialGradient(940 * gs, lerp(128, 205, t) * gs, 4, 940 * gs, lerp(128, 205, t) * gs, 75);
    sGlow.addColorStop(0, "rgba(254, 240, 138, 0.45)");
    sGlow.addColorStop(1, "rgba(251, 191, 36, 0)");
    gCtx.fillStyle = sGlow;
    gCtx.fillRect(0, 0, this.glowCanvas.width, this.glowCanvas.height);
  }

  _drawLayer2Colosseum(ctx, gCtx, gs) {
    const t = this.twilightMix;

    // Multi-tiered Travertine & Parian marble Colosseum outer wall
    const wallGrad = ctx.createLinearGradient(0, 260, 0, 460);
    wallGrad.addColorStop(0, lerpColor("#f2e5ce", "#d4a68a", t));
    wallGrad.addColorStop(1, lerpColor("#c7ae88", "#7d4e3d", t));
    ctx.fillStyle = wallGrad;
    ctx.fillRect(0, 272, STAGE_W, 190);

    // Cornice bands
    ctx.fillStyle = lerpColor("#faf4e6", "#eab88e", t);
    ctx.fillRect(0, 268, STAGE_W, 12);
    ctx.fillRect(0, 344, STAGE_W, 10);
    ctx.fillRect(0, 424, STAGE_W, 12);

    // Two tiers of monumental Colosseum arches
    for (let row = 0; row < 2; row += 1) {
      const ay = row === 0 ? 286 : 360;
      const ah = 54;
      for (let i = 0; i < 15; i += 1) {
        const ax = 18 + i * 79;
        ctx.fillStyle = lerpColor("#5c4a3c", "#2e161d", t);
        ctx.beginPath();
        ctx.moveTo(ax, ay + ah);
        ctx.lineTo(ax, ay + 20);
        ctx.arc(ax + 24, ay + 20, 24, Math.PI, 0);
        ctx.lineTo(ax + 48, ay + ah);
        ctx.closePath();
        ctx.fill();

        // Rim highlight on arch curve
        ctx.strokeStyle = "rgba(255, 248, 225, 0.35)";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(ax + 24, ay + 20, 24, Math.PI * 1.15, Math.PI * 1.85);
        ctx.stroke();
      }
    }

    // Animated cheering crowd silhouettes in the tiered amphitheater stands
    const cheerWave = this.crowdCheer > 0.05 ? 1 : 0.22;
    ctx.fillStyle = lerpColor("#423128", "#221017", t);
    for (let i = 0; i < 42; i += 1) {
      const cx = 22 + i * 28.5;
      const bounce = Math.abs(Math.sin(this.time * (5.5 + (i % 4)) + i * 0.9)) * 7 * cheerWave;
      const cy = 414 - bounce;
      ctx.beginPath();
      ctx.arc(cx, cy - 11, 5.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillRect(cx - 7, cy - 5, 14, 15);
    }

    // Fluted Corinthian Columns framing the arena
    const colXs = [48, 1110];
    for (const cx of colXs) {
      const cGrad = ctx.createLinearGradient(cx, 0, cx + 42, 0);
      cGrad.addColorStop(0, lerpColor("#fbf7ee", "#e7c3a8", t));
      cGrad.addColorStop(0.55, lerpColor("#e2d4bc", "#b6856e", t));
      cGrad.addColorStop(1, lerpColor("#a69072", "#694136", t));
      ctx.fillStyle = cGrad;
      ctx.fillRect(cx, 246, 42, 236);
      // Fluting lines
      ctx.strokeStyle = "rgba(80, 56, 36, 0.28)";
      ctx.lineWidth = 2;
      for (let f = 1; f <= 4; f += 1) {
        ctx.beginPath();
        ctx.moveTo(cx + f * 8.4, 256);
        ctx.lineTo(cx + f * 8.4, 476);
        ctx.stroke();
      }
      // Corinthian capital & base plinth
      ctx.fillStyle = lerpColor("#f5e8cc", "#d8a47f", t);
      ctx.fillRect(cx - 8, 236, 58, 14);
      ctx.fillRect(cx - 10, 478, 62, 16);
    }

    // Golden-sand & flagstone arena track floor (y: 448..900)
    const floorGrad = ctx.createLinearGradient(0, 448, 0, STAGE_H);
    floorGrad.addColorStop(0, lerpColor("#e6c387", "#b5744a", t));
    floorGrad.addColorStop(0.32, lerpColor("#cfa161", "#7a432e", t));
    floorGrad.addColorStop(1, lerpColor("#4a3322", "#1f1114", t));
    ctx.fillStyle = floorGrad;
    ctx.fillRect(0, 448, STAGE_W, STAGE_H - 448);

    // Arena track lane lines & marble flagstones
    ctx.strokeStyle = "rgba(255, 244, 214, 0.35)";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(0, 488);
    ctx.lineTo(STAGE_W, 488);
    ctx.moveTo(0, 548);
    ctx.lineTo(STAGE_W, 548);
    ctx.stroke();

    // Laurel-draped Victory Gate at right side of track
    this._drawVictoryGate(ctx, 1020, 452);

    // Twin Carved Bronze Olympic Tripods / Braziers with flickering fire
    this._drawOlympicBrazier(ctx, gCtx, gs, 118, 412);
    this._drawOlympicBrazier(ctx, gCtx, gs, 1082, 412);

    // World-space progress stones along the track (0%..100%)
    const trackX0 = 190;
    const trackX1 = 980;
    const trackY = 556;
    ctx.fillStyle = "rgba(32, 20, 12, 0.45)";
    ctx.fillRect(trackX0, trackY, trackX1 - trackX0, 8);
    const fillW = Math.max(0, Math.min(1, this.progressSpring.value)) * (trackX1 - trackX0);
    const progGrad = ctx.createLinearGradient(trackX0, 0, trackX1, 0);
    progGrad.addColorStop(0, "#f59e0b");
    progGrad.addColorStop(1, "#fef08a");
    ctx.fillStyle = progGrad;
    ctx.fillRect(trackX0, trackY, fillW, 8);
  }

  _drawVictoryGate(ctx, x, y) {
    ctx.save();
    // Stone pillars
    ctx.fillStyle = "#e8dcc4";
    ctx.fillRect(x - 36, y - 62, 14, 96);
    ctx.fillRect(x + 22, y - 62, 14, 96);
    // Arch lintel
    ctx.fillStyle = "#f5ebd6";
    ctx.fillRect(x - 44, y - 76, 88, 16);
    // Golden laurel garland across lintel
    ctx.strokeStyle = "#f59e0b";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(x, y - 66, 26, 0.15 * Math.PI, 0.85 * Math.PI);
    ctx.stroke();
    ctx.restore();
  }

  _drawOlympicBrazier(ctx, gCtx, gs, x, y) {
    // Bronze tripod legs & bowl
    ctx.save();
    ctx.strokeStyle = "#78350f";
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(x - 16, y + 48);
    ctx.lineTo(x - 8, y);
    ctx.moveTo(x + 16, y + 48);
    ctx.lineTo(x + 8, y);
    ctx.moveTo(x, y + 50);
    ctx.lineTo(x, y + 4);
    ctx.stroke();

    const bowlGrad = ctx.createLinearGradient(x - 24, y - 10, x + 24, y + 10);
    bowlGrad.addColorStop(0, "#b45309");
    bowlGrad.addColorStop(0.5, "#f59e0b");
    bowlGrad.addColorStop(1, "#78350f");
    ctx.fillStyle = bowlGrad;
    ctx.beginPath();
    ctx.arc(x, y - 6, 24, 0, Math.PI);
    ctx.closePath();
    ctx.fill();

    // Animated procedural flame
    const flicker = Math.sin(this.time * 16 + x) * 5;
    const flameH = 38 + this.multiplier * 7 + Math.sin(this.time * 11 + x) * 6;
    const fGrad = ctx.createLinearGradient(x, y - 8, x, y - 8 - flameH);
    fGrad.addColorStop(0, "#fffbeb");
    fGrad.addColorStop(0.35, "#fbbf24");
    fGrad.addColorStop(0.75, "#ea580c");
    fGrad.addColorStop(1, "rgba(220, 38, 38, 0)");
    ctx.fillStyle = fGrad;
    ctx.beginPath();
    ctx.moveTo(x - 16, y - 8);
    ctx.quadraticCurveTo(x - 14 + flicker * 0.5, y - 8 - flameH * 0.6, x + flicker, y - 8 - flameH);
    ctx.quadraticCurveTo(x + 14 + flicker * 0.5, y - 8 - flameH * 0.6, x + 16, y - 8);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    // Dynamic radial light halo on glow buffer
    const halo = gCtx.createRadialGradient(x * gs, (y - 24) * gs, 3, x * gs, (y - 24) * gs, (48 + this.multiplier * 8) * gs);
    halo.addColorStop(0, "rgba(253, 224, 71, 0.85)");
    halo.addColorStop(0.5, "rgba(249, 115, 22, 0.35)");
    halo.addColorStop(1, "rgba(249, 115, 22, 0)");
    gCtx.fillStyle = halo;
    gCtx.beginPath();
    gCtx.arc(x * gs, (y - 24) * gs, (48 + this.multiplier * 8) * gs, 0, Math.PI * 2);
    gCtx.fill();
  }

  _drawLayer3Entities(ctx, gCtx, gs) {
    const cx = this.championX.value;
    const cy = 516 + this.championJump.value;
    const { sx, sy } = computeSquashStretch(this.championJump.velocity);

    // Contact shadow under champion
    ctx.save();
    ctx.fillStyle = "rgba(35, 20, 10, 0.38)";
    ctx.beginPath();
    ctx.ellipse(cx, 536, 36, 10, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Flaming Olympic Overdrive Aura Ring (when multiplier >= 2)
    if (this.multiplier >= 2) {
      const auraR = 54 + Math.sin(this.time * 9) * 5 + this.multiplier * 5;
      ctx.save();
      ctx.strokeStyle = this.multiplier >= 4 ? "#fb923c" : this.multiplier === 3 ? "#f59e0b" : "#fde047";
      ctx.lineWidth = 3 + this.multiplier;
      ctx.globalAlpha = 0.72;
      ctx.beginPath();
      ctx.arc(cx, cy - 36, auraR, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();

      const og = gCtx.createRadialGradient(cx * gs, (cy - 36) * gs, 4, cx * gs, (cy - 36) * gs, auraR * 1.45 * gs);
      og.addColorStop(0, "rgba(254, 240, 138, 0.55)");
      og.addColorStop(1, "rgba(249, 115, 22, 0)");
      gCtx.fillStyle = og;
      gCtx.beginPath();
      gCtx.arc(cx * gs, (cy - 36) * gs, auraR * 1.45 * gs, 0, Math.PI * 2);
      gCtx.fill();
    }

    // Articulated Procedural Ancient Greek Champion Avatar
    this._drawGreekChampion(ctx, cx, cy, sx, sy);

    // Target Carved-Marble & Bronze Verb Shield floating on right
    const shScale = Math.max(0.75, Math.min(1.25, this.shieldScale.value));
    const shY = 404 + Math.sin(this.time * 3.1) * 7;
    this._drawTargetVerbShield(ctx, gCtx, gs, 870, shY, shScale);

    // Kinetic Sun-Spear / Lightning Beam on correct hit
    if (this.spearTimer > 0) {
      const alpha = this.spearTimer / 0.28;
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.strokeStyle = "#fffbeb";
      ctx.lineWidth = 10 * alpha;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(this.spearFromX, this.spearFromY);
      ctx.lineTo(this.spearToX, this.spearToY);
      ctx.stroke();

      ctx.strokeStyle = this.multiplier >= 3 ? "#fb923c" : "#facc15";
      ctx.lineWidth = 22 * alpha;
      ctx.globalAlpha = alpha * 0.45;
      ctx.stroke();
      ctx.restore();

      gCtx.save();
      gCtx.strokeStyle = "#fde047";
      gCtx.lineWidth = 12 * gs;
      gCtx.globalAlpha = alpha * 0.9;
      gCtx.beginPath();
      gCtx.moveTo(this.spearFromX * gs, this.spearFromY * gs);
      gCtx.lineTo(this.spearToX * gs, this.spearToY * gs);
      gCtx.stroke();
      gCtx.restore();
    }
  }

  _drawGreekChampion(ctx, x, y, sx, sy) {
    const runCycle = this.isPlaying ? this.time * (9 + this.multiplier * 1.8) : this.time * 2.4;
    const legSwing = Math.sin(runCycle) * (this.isPlaying ? 16 : 3);
    const capeWave = Math.sin(this.time * 8) * 10;

    ctx.save();
    ctx.translate(x, y);
    ctx.scale(sx, sy);

    // Flowing crimson/cobalt cape
    ctx.fillStyle = this.phase === 2 ? "#b91c1c" : "#1d4ed8";
    ctx.beginPath();
    ctx.moveTo(-6, -54);
    ctx.quadraticCurveTo(-48, -46 + capeWave, -64, -14 + capeWave * 0.8);
    ctx.lineTo(-26, -8);
    ctx.closePath();
    ctx.fill();

    // Legs & bronze greaves
    ctx.strokeStyle = "#d97706";
    ctx.lineWidth = 9;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(-6, -24);
    ctx.lineTo(-8 - legSwing, 8);
    ctx.moveTo(8, -24);
    ctx.lineTo(10 + legSwing, 8);
    ctx.stroke();

    // White chiton tunic & bronze cuirass
    ctx.fillStyle = "#f8f4e8";
    ctx.fillRect(-15, -34, 30, 18);
    const armorGrad = ctx.createLinearGradient(-16, -62, 16, -32);
    armorGrad.addColorStop(0, "#fbbf24");
    armorGrad.addColorStop(1, "#92400e");
    ctx.fillStyle = armorGrad;
    ctx.beginPath();
    ctx.roundRect(-15, -60, 30, 30, 7);
    ctx.fill();

    // Corinthian bronze helmet & crimson crest
    ctx.fillStyle = "#dc2626";
    ctx.beginPath();
    ctx.arc(0, -82, 17, Math.PI * 0.95, Math.PI * 2.15);
    ctx.lineTo(6, -74);
    ctx.closePath();
    ctx.fill();

    const helmGrad = ctx.createRadialGradient(-3, -76, 2, 0, -72, 16);
    helmGrad.addColorStop(0, "#fef08a");
    helmGrad.addColorStop(0.55, "#d97706");
    helmGrad.addColorStop(1, "#78350f");
    ctx.fillStyle = helmGrad;
    ctx.beginPath();
    ctx.arc(0, -72, 14, 0, Math.PI * 2);
    ctx.fill();

    // Visor slit
    ctx.fillStyle = "#1c1917";
    ctx.fillRect(3, -74, 9, 4);

    // Golden sun-spear held forward
    ctx.strokeStyle = "#f59e0b";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(-12, -40);
    ctx.lineTo(44, -52);
    ctx.stroke();
    ctx.fillStyle = "#fef08a";
    ctx.beginPath();
    ctx.moveTo(44, -52);
    ctx.lineTo(58, -55);
    ctx.lineTo(46, -46);
    ctx.closePath();
    ctx.fill();

    ctx.restore();
  }

  _drawTargetVerbShield(ctx, gCtx, gs, x, y, scale) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale, scale);

    // Outer bronze rim
    const rimGrad = ctx.createLinearGradient(-46, -46, 46, 46);
    rimGrad.addColorStop(0, "#fde047");
    rimGrad.addColorStop(0.5, "#b45309");
    rimGrad.addColorStop(1, "#78350f");
    ctx.fillStyle = rimGrad;
    ctx.beginPath();
    ctx.arc(0, 0, 48, 0, Math.PI * 2);
    ctx.fill();

    // Inner carved Parian marble disc
    ctx.fillStyle = "#f8f3e6";
    ctx.beginPath();
    ctx.arc(0, 0, 39, 0, Math.PI * 2);
    ctx.fill();

    // Geometric Greek key / laurel emblem inside shield
    ctx.strokeStyle = this.phase === 2 ? "#b91c1c" : "#1d4ed8";
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.arc(0, 0, 26, 0, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = "#d97706";
    ctx.beginPath();
    ctx.moveTo(0, -16);
    ctx.lineTo(14, 0);
    ctx.lineTo(0, 16);
    ctx.lineTo(-14, 0);
    ctx.closePath();
    ctx.fill();

    ctx.restore();

    // Subtle shield halo on glow buffer
    const sg = gCtx.createRadialGradient(x * gs, y * gs, 4, x * gs, y * gs, 64 * gs);
    sg.addColorStop(0, this.phase === 2 ? "rgba(251, 146, 60, 0.4)" : "rgba(253, 224, 71, 0.35)");
    sg.addColorStop(1, "rgba(251, 191, 36, 0)");
    gCtx.fillStyle = sg;
    gCtx.beginPath();
    gCtx.arc(x * gs, y * gs, 64 * gs, 0, Math.PI * 2);
    gCtx.fill();
  }

  _drawLayer4Foreground(ctx) {
    // Drifting golden olive/laurel leaves
    for (const lf of this.leaves) {
      ctx.save();
      ctx.translate(lf.x, lf.y);
      ctx.rotate(lf.rot);
      ctx.fillStyle = "rgba(250, 204, 21, 0.65)";
      ctx.beginPath();
      ctx.ellipse(0, 0, lf.size, lf.size * 0.42, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Sunlit dust motes
    for (const m of this.motes) {
      const pulse = 0.25 + 0.35 * Math.sin(this.time * 2.2 + m.phase);
      ctx.fillStyle = `rgba(255, 251, 224, ${pulse.toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(m.x, m.y, m.r, 0, Math.PI * 2);
      ctx.fill();
    }

    // Warm amphitheater edge vignette
    const vig = ctx.createRadialGradient(STAGE_W * 0.5, STAGE_H * 0.46, STAGE_W * 0.28, STAGE_W * 0.5, STAGE_H * 0.5, STAGE_W * 0.68);
    vig.addColorStop(0, "rgba(0,0,0,0)");
    vig.addColorStop(1, "rgba(18, 10, 6, 0.52)");
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, STAGE_W, STAGE_H);
  }
}

// =========================================================================
// Procedural Canvas Icon Kit (100% Vector-Free, Zero SVG, Zero Emoji)
// =========================================================================

export function drawLaurelMedallion(canvas, tier = "gold", label = "") {
  if (!canvas) return;
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const w = canvas.clientWidth || 36;
  const h = canvas.clientHeight || 36;
  canvas.width = Math.round(w * dpr);
  canvas.height = Math.round(h * dpr);
  const ctx = canvas.getContext("2d");
  ctx.scale(dpr, dpr);
  ctx.clearRect(0, 0, w, h);

  const cx = w * 0.5;
  const cy = h * 0.5;
  const r = Math.min(w, h) * 0.42;

  const palettes = {
    gold: ["#fef08a", "#eab308", "#854d0e"],
    silver: ["#f8fafc", "#cbd5e1", "#475569"],
    bronze: ["#fed7aa", "#d97706", "#7c2d12"],
    champion: ["#fffbeb", "#f59e0b", "#9a3412"]
  };
  const pal = palettes[tier] || palettes.gold;

  // Laurel wreath arcs
  ctx.strokeStyle = pal[1];
  ctx.lineWidth = Math.max(2, r * 0.16);
  ctx.beginPath();
  ctx.arc(cx, cy, r * 0.96, Math.PI * 0.68, Math.PI * 1.38);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(cx, cy, r * 0.96, -Math.PI * 0.38, Math.PI * 0.32);
  ctx.stroke();

  // Inner coin disc
  const grad = ctx.createRadialGradient(cx - r * 0.25, cy - r * 0.25, 1, cx, cy, r * 0.78);
  grad.addColorStop(0, pal[0]);
  grad.addColorStop(0.65, pal[1]);
  grad.addColorStop(1, pal[2]);
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(cx, cy, r * 0.76, 0, Math.PI * 2);
  ctx.fill();

  if (label) {
    ctx.fillStyle = "#1c1917";
    ctx.font = `900 ${Math.max(10, Math.round(r * 0.85))}px 'Cinzel', Georgia, serif`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(String(label), cx, cy + 0.5);
  }
}

export function drawColosseumCrest(canvas) {
  if (!canvas) return;
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const w = canvas.clientWidth || 44;
  const h = canvas.clientHeight || 44;
  canvas.width = Math.round(w * dpr);
  canvas.height = Math.round(h * dpr);
  const ctx = canvas.getContext("2d");
  ctx.scale(dpr, dpr);
  ctx.clearRect(0, 0, w, h);

  const cx = w * 0.5;
  const cy = h * 0.5;
  const r = Math.min(w, h) * 0.44;

  // Gold crest circle
  const g = ctx.createRadialGradient(cx - r * 0.3, cy - r * 0.3, 2, cx, cy, r);
  g.addColorStop(0, "#fef3c7");
  g.addColorStop(0.55, "#d97706");
  g.addColorStop(1, "#78350f");
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.fill();

  // Inner sapphire medallion
  ctx.fillStyle = "#172554";
  ctx.beginPath();
  ctx.arc(cx, cy, r * 0.8, 0, Math.PI * 2);
  ctx.fill();

  // Parthenon pediment & 4 marble columns
  ctx.fillStyle = "#fef3c7";
  ctx.beginPath();
  ctx.moveTo(cx - r * 0.52, cy - r * 0.14);
  ctx.lineTo(cx, cy - r * 0.52);
  ctx.lineTo(cx + r * 0.52, cy - r * 0.14);
  ctx.closePath();
  ctx.fill();

  for (let i = 0; i < 4; i += 1) {
    const colX = cx - r * 0.42 + i * (r * 0.25);
    ctx.fillRect(colX, cy - r * 0.08, r * 0.12, r * 0.44);
  }
  ctx.fillRect(cx - r * 0.52, cy + r * 0.36, r * 1.04, r * 0.12);
}

export function drawAudioIcon(canvas, muted = false) {
  if (!canvas) return;
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const w = canvas.clientWidth || 26;
  const h = canvas.clientHeight || 26;
  canvas.width = Math.round(w * dpr);
  canvas.height = Math.round(h * dpr);
  const ctx = canvas.getContext("2d");
  ctx.scale(dpr, dpr);
  ctx.clearRect(0, 0, w, h);

  ctx.fillStyle = muted ? "#94a3b8" : "#fef08a";
  ctx.beginPath();
  ctx.moveTo(w * 0.16, h * 0.38);
  ctx.lineTo(w * 0.36, h * 0.38);
  ctx.lineTo(w * 0.56, h * 0.2);
  ctx.lineTo(w * 0.56, h * 0.8);
  ctx.lineTo(w * 0.36, h * 0.62);
  ctx.lineTo(w * 0.16, h * 0.62);
  ctx.closePath();
  ctx.fill();

  if (muted) {
    ctx.strokeStyle = "#f87171";
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(w * 0.66, h * 0.34);
    ctx.lineTo(w * 0.88, h * 0.66);
    ctx.moveTo(w * 0.88, h * 0.34);
    ctx.lineTo(w * 0.66, h * 0.66);
    ctx.stroke();
  } else {
    ctx.strokeStyle = "#fde047";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(w * 0.58, h * 0.5, w * 0.16, -0.7, 0.7);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(w * 0.58, h * 0.5, w * 0.28, -0.75, 0.75);
    ctx.stroke();
  }
}

export function drawDirectionBadgeCanvas(canvas, direction = "forward") {
  if (!canvas) return;
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const w = canvas.clientWidth || 184;
  const h = canvas.clientHeight || 34;
  canvas.width = Math.round(w * dpr);
  canvas.height = Math.round(h * dpr);
  const ctx = canvas.getContext("2d");
  ctx.scale(dpr, dpr);
  ctx.clearRect(0, 0, w, h);

  const isFwd = direction !== "reverse";
  const grad = ctx.createLinearGradient(0, 0, w, h);
  if (isFwd) {
    grad.addColorStop(0, "#78350f");
    grad.addColorStop(0.5, "#d97706");
    grad.addColorStop(1, "#92400e");
  } else {
    grad.addColorStop(0, "#581c87");
    grad.addColorStop(0.5, "#b45309");
    grad.addColorStop(1, "#7c2d12");
  }

  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.roundRect(1.5, 1.5, w - 3, h - 3, 16);
  ctx.fill();

  ctx.strokeStyle = "#fef08a";
  ctx.lineWidth = 1.8;
  ctx.stroke();

  ctx.fillStyle = "#fffbeb";
  ctx.font = "800 13px 'Orbitron', 'Cinzel', sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(isFwd ? "BASE -> PAST" : "PAST -> BASE", w * 0.5, h * 0.52);
}
