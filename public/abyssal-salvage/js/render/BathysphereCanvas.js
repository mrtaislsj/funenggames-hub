// BathysphereCanvas.js - 5-Layer Full-Bleed Ocean Trench Stage + Panoramic 32-Bit Dive Viewport & Drydock Gantry
// Strict Zero-SVG, Zero-Emoji module

import {
  drawAnglerfish32,
  drawBathysphere32,
  drawBiolumJelly32,
  drawSunkenCapsule32,
  drawTrenchLeviathan32
} from "./AbyssalSpriteAtlas.js";

function lerp(a, b, t) {
  return a + (b - a) * t;
}

function lerpColorHex(hexA, hexB, t) {
  const a = parseInt(hexA.slice(1), 16);
  const b = parseInt(hexB.slice(1), 16);
  const r = Math.round(lerp((a >> 16) & 255, (b >> 16) & 255, t));
  const g = Math.round(lerp((a >> 8) & 255, (b >> 8) & 255, t));
  const bl = Math.round(lerp(a & 255, b & 255, t));
  return `rgb(${r}, ${g}, ${bl})`;
}

export class BathysphereCanvas {
  constructor(envCanvas, stageCanvas) {
    this.envCanvas = envCanvas;
    this.envCtx = envCanvas ? envCanvas.getContext("2d") : null;
    this.stageCanvas = stageCanvas;
    this.stageCtx = stageCanvas ? stageCanvas.getContext("2d") : null;
    this.drydockCanvas = null;

    this.running = false;
    this.rafId = 0;
    this.lastTime = 0;
    this.reducedMotion = false;

    this.targetDepth = 400;
    this.displayDepth = 400;
    this.surgeTimer = 0;
    this.repulsorFlash = 0;
    this.bossHitFlash = 0;
    this.bossRepulsed = 0;
    this.weldTimer = 0;

    this.telemetry = {
      hullLevel: 1,
      lightLevel: 1,
      sonarLevel: 1,
      oxygen: 100,
      isBoss: false
    };

    // Ambient marine snow & rising bubbles
    this.motes = Array.from({ length: 85 }, (_, i) => ({
      x: (i * 97) % 1000,
      y: (i * 173) % 1000,
      r: 1 + (i % 3),
      speedY: 10 + (i % 5) * 6,
      drift: (i % 7) - 3,
      hue: i % 4 === 0 ? "#67e8f9" : i % 5 === 0 ? "#fde68a" : "rgba(203, 213, 225, 0.55)"
    }));

    // Passing panoramic fauna
    this.fauna = [
      { kind: "jelly", x: 420, y: 74, speed: 18, phase: 0.4 },
      { kind: "jelly", x: 540, y: 178, speed: 14, phase: 2.1 },
      { kind: "angler", x: 485, y: 132, speed: 23, phase: 1.2 },
      { kind: "capsule", x: 355, y: 182, speed: 9, phase: 0 }
    ];

    this.weldSparks = [];

    if (typeof window !== "undefined") {
      this._onResize = () => this.resize();
      window.addEventListener("resize", this._onResize);
      this.resize();
    }
  }

  resize() {
    if (!this.envCanvas || typeof window === "undefined") return;
    // Crisp 2x pixel density curb for buttery 60fps full-bleed trench backdrop
    this.envCanvas.width = Math.max(480, Math.floor(window.innerWidth * 0.65));
    this.envCanvas.height = Math.max(320, Math.floor(window.innerHeight * 0.65));
  }

  attachDrydockCanvas(canvasEl) {
    this.drydockCanvas = canvasEl;
  }

  setReducedMotion(flag) {
    this.reducedMotion = Boolean(flag);
  }

  setTelemetry(next = {}) {
    const prevDepth = this.targetDepth;
    if (typeof next.depthMeters === "number" && next.depthMeters !== prevDepth) {
      this.targetDepth = next.depthMeters;
      if (next.depthMeters > prevDepth) {
        this.surgeTimer = 1.05;
      }
    }
    this.telemetry = { ...this.telemetry, ...next };
    if (!next.isBoss) {
      this.bossRepulsed = 0;
    }
  }

  triggerRepulsorBlast({ isBossKill = false } = {}) {
    this.repulsorFlash = 1.0;
    if (isBossKill) {
      this.bossHitFlash = 1.0;
      this.bossRepulsed = 0.01;
    }
  }

  triggerDrydockWeld() {
    this.weldTimer = 0.95;
    for (let i = 0; i < 34; i += 1) {
      const ang = Math.random() * Math.PI * 2;
      const spd = 45 + Math.random() * 140;
      this.weldSparks.push({
        x: 235 + (Math.random() - 0.5) * 70,
        y: 112 + (Math.random() - 0.5) * 44,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 45,
        life: 0.45 + Math.random() * 0.45,
        color: i % 2 === 0 ? "#fef08a" : "#fb923c"
      });
    }
  }

  start() {
    if (this.running) return;
    this.running = true;
    this.lastTime = performance.now();
    const tick = (now) => {
      if (!this.running) return;
      const dt = Math.min(0.05, Math.max(0.001, (now - this.lastTime) / 1000));
      this.lastTime = now;
      this.update(dt, now / 1000);
      this.renderEnv(now / 1000, dt);
      this.renderPanoramicStage(now / 1000, dt);
      this.renderDrydockShowcase(now / 1000, dt);
      this.rafId = requestAnimationFrame(tick);
    };
    this.rafId = requestAnimationFrame(tick);
  }

  update(dt) {
    const motionMult = this.reducedMotion ? 0.25 : 1;
    this.displayDepth = lerp(this.displayDepth, this.targetDepth, Math.min(1, dt * 4.2));
    if (this.surgeTimer > 0) this.surgeTimer = Math.max(0, this.surgeTimer - dt);
    if (this.repulsorFlash > 0) this.repulsorFlash = Math.max(0, this.repulsorFlash - dt * 2.1);
    if (this.bossHitFlash > 0) this.bossHitFlash = Math.max(0, this.bossHitFlash - dt * 2.5);
    if (this.bossRepulsed > 0 && this.bossRepulsed < 1.5) this.bossRepulsed += dt * 1.6;
    if (this.weldTimer > 0) this.weldTimer = Math.max(0, this.weldTimer - dt);

    const surgeBoost = 1 + this.surgeTimer * 5.5 * motionMult;
    for (const m of this.motes) {
      m.y -= m.speedY * surgeBoost * dt * motionMult;
      m.x += m.drift * 4 * dt * motionMult;
      if (m.y < -10) m.y = 1010;
      if (m.x < 0) m.x += 1000;
      if (m.x > 1000) m.x -= 1000;
    }

    for (const f of this.fauna) {
      f.x -= f.speed * dt * motionMult;
      f.phase += dt * 2.8 * motionMult;
      if (f.x < 210) {
        f.x = 640 + Math.random() * 80;
      }
    }

    for (let i = this.weldSparks.length - 1; i >= 0; i -= 1) {
      const s = this.weldSparks[i];
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      s.vy += 260 * dt;
      s.life -= dt;
      if (s.life <= 0) this.weldSparks.splice(i, 1);
    }
  }

  renderEnv(timeSec) {
    if (!this.envCtx || !this.envCanvas) return;
    const ctx = this.envCtx;
    const w = this.envCanvas.width;
    const h = this.envCanvas.height;
    ctx.imageSmoothingEnabled = false;

    // Depth factor 0.0 (400m sunlit shelf) -> 1.0 (3,800m abyssal volcanic trench)
    const depthT = Math.max(0, Math.min(1, (this.displayDepth - 400) / 3400));
    const topCol = lerpColorHex("#082f49", "#030712", depthT);
    const midCol = lerpColorHex("#0c4a6e", "#0a0f24", depthT);
    const botCol = this.telemetry.isBoss ? "#2a0a18" : lerpColorHex("#041e32", "#040814", depthT);

    const grad = ctx.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, topCol);
    grad.addColorStop(0.55, midCol);
    grad.addColorStop(1, botCol);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    // Volumetric surface god-rays fade out as we descend deeper
    const rayAlpha = Math.max(0.02, (1 - depthT * 0.88) * 0.14);
    ctx.save();
    for (let r = 0; r < 4; r += 1) {
      const rx = w * (0.14 + r * 0.24) + Math.sin(timeSec * 0.35 + r) * 24;
      ctx.fillStyle = `rgba(56, 189, 248, ${rayAlpha})`;
      ctx.beginPath();
      ctx.moveTo(rx - 22, 0);
      ctx.lineTo(rx + 36, 0);
      ctx.lineTo(rx + 125, h);
      ctx.lineTo(rx - 85, h);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();

    // Parallax basalt canyon walls (left & right stepped pixel ridges)
    const scrollY = (this.displayDepth * 0.35) % 120;
    ctx.fillStyle = "rgba(2, 6, 23, 0.58)";
    for (let y = -120; y < h + 120; y += 40) {
      const yy = Math.round(y - scrollY);
      const jutL = 26 + ((Math.abs(Math.floor((y + 400) / 40)) * 19) % 44);
      const jutR = 28 + ((Math.abs(Math.floor((y + 720) / 40)) * 23) % 48);
      ctx.fillRect(0, yy, jutL, 42);
      ctx.fillRect(w - jutR, yy, jutR, 42);
    }

    // Hydrothermal abyssal vent glow at deep levels (>1,800m)
    if (depthT > 0.35) {
      const ventGlow = ctx.createRadialGradient(w * 0.72, h * 1.02, 10, w * 0.72, h * 0.98, h * 0.48);
      const vAlpha = (depthT - 0.35) * (this.telemetry.isBoss ? 0.38 : 0.22);
      ventGlow.addColorStop(0, this.telemetry.isBoss ? `rgba(225, 29, 72, ${vAlpha})` : `rgba(245, 158, 11, ${vAlpha})`);
      ventGlow.addColorStop(1, "rgba(0, 0, 0, 0)");
      ctx.fillStyle = ventGlow;
      ctx.fillRect(0, 0, w, h);
    }

    // Drifting bioluminescent marine snow & surge streaks
    for (const m of this.motes) {
      const mx = Math.round((m.x / 1000) * w);
      const my = Math.round((m.y / 1000) * h);
      ctx.fillStyle = m.hue;
      const streakH = this.surgeTimer > 0.1 ? Math.round(m.r + this.surgeTimer * 14) : m.r;
      ctx.fillRect(mx, my, m.r, streakH);
    }
  }

  renderPanoramicStage(timeSec) {
    if (!this.stageCtx || !this.stageCanvas) return;
    const ctx = this.stageCtx;
    const w = this.stageCanvas.width;
    const h = this.stageCanvas.height;
    ctx.imageSmoothingEnabled = false;

    const depthT = Math.max(0, Math.min(1, (this.displayDepth - 400) / 3400));
    const bg = ctx.createLinearGradient(0, 0, w, h);
    bg.addColorStop(0, lerpColorHex("#0b3b5b", "#050918", depthT));
    bg.addColorStop(1, this.telemetry.isBoss ? "#2d0819" : lerpColorHex("#062338", "#020617", depthT));
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    // Distant sunken wreck hull & hydrothermal chimneys
    ctx.fillStyle = "rgba(5, 11, 26, 0.72)";
    ctx.fillRect(0, h - 28, w, 28);
    for (let cx = 20; cx < w; cx += 68) {
      const ch = 16 + ((cx * 13) % 34);
      ctx.fillRect(cx, h - 24 - ch, 26, ch);
      if (depthT > 0.4 && cx % 136 === 20) {
        // Thermal vent ember plume
        ctx.fillStyle = this.telemetry.isBoss ? "rgba(244, 63, 94, 0.35)" : "rgba(251, 191, 36, 0.28)";
        const py = h - 34 - ch - ((timeSec * 28 + cx) % 40);
        ctx.fillRect(cx + 8, Math.round(py), 8, 8);
        ctx.fillStyle = "rgba(5, 11, 26, 0.72)";
      }
    }

    // Submersible position with gentle hydro-hover & surge pitch
    const subX = 148;
    const subY = Math.round(h * 0.5 + Math.sin(timeSec * 2.2) * (this.reducedMotion ? 2 : 6) + this.surgeTimer * 10);
    const { hullLevel, lightLevel, sonarLevel, isBoss } = this.telemetry;

    // Real-time Volumetric Floodlight Cone (scales dramatically across Floodlights Lv 1 -> 3!)
    const coneLen = lightLevel === 3 ? 470 : lightLevel === 2 ? 360 : 250;
    const coneSpread = lightLevel === 3 ? 118 : lightLevel === 2 ? 84 : 52;
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    const beamGrad = ctx.createLinearGradient(subX + 46, subY, subX + 46 + coneLen, subY);
    beamGrad.addColorStop(
      0,
      lightLevel === 3 ? "rgba(103, 232, 249, 0.42)" : lightLevel === 2 ? "rgba(253, 230, 138, 0.34)" : "rgba(253, 230, 138, 0.22)"
    );
    beamGrad.addColorStop(0.55, lightLevel === 3 ? "rgba(34, 211, 238, 0.16)" : "rgba(245, 158, 11, 0.10)");
    beamGrad.addColorStop(1, "rgba(0, 0, 0, 0)");
    ctx.fillStyle = beamGrad;
    ctx.beginPath();
    ctx.moveTo(subX + 44, subY - 12);
    ctx.lineTo(subX + 44 + coneLen, subY - coneSpread);
    ctx.lineTo(subX + 44 + coneLen, subY + coneSpread);
    ctx.lineTo(subX + 44, subY + 12);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    // Passing 32-Bit Deep-Sea Fauna & Sunken Capsule (or Massive Articulated Trench Leviathan on Q11!)
    if (isBoss) {
      drawTrenchLeviathan32(ctx, w - 215, Math.round(h * 0.48), 3.1, timeSec, {
        hitFlash: this.bossHitFlash,
        repulsed: this.bossRepulsed
      });
    } else {
      for (const f of this.fauna) {
        if (f.kind === "jelly") drawBiolumJelly32(ctx, f.x, f.y, 2.2, f.phase);
        else if (f.kind === "angler" && depthT > 0.25) drawAnglerfish32(ctx, f.x, f.y, 2.3, f.phase);
        else if (f.kind === "capsule") drawSunkenCapsule32(ctx, f.x, f.y, 2.4, timeSec);
      }
    }

    // Sonar pulse rings radiating from dorsal array
    const pingProg = (timeSec * (0.55 + sonarLevel * 0.2)) % 1;
    ctx.strokeStyle = `rgba(103, 232, 249, ${(1 - pingProg) * 0.45})`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(subX - 6, subY - 42, 10 + pingProg * (75 + sonarLevel * 30), 0, Math.PI * 2);
    ctx.stroke();

    // Harmonic Repulsor Beam Blast when an answer is authorized!
    if (this.repulsorFlash > 0) {
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      const beamH = Math.round(18 * this.repulsorFlash);
      ctx.fillStyle = `rgba(103, 232, 249, ${this.repulsorFlash * 0.85})`;
      ctx.fillRect(subX + 48, subY - beamH, w - subX, beamH * 2);
      ctx.fillStyle = `rgba(254, 240, 138, ${this.repulsorFlash})`;
      ctx.fillRect(subX + 48, subY - Math.max(2, Math.round(beamH * 0.45)), w - subX, Math.max(4, Math.round(beamH * 0.9)));
      ctx.restore();
    }

    // Propeller bubble trail
    for (let b = 0; b < 7; b += 1) {
      const bx = subX - 80 - ((timeSec * 55 + b * 17) % 68);
      const by = subY + Math.sin(timeSec * 6 + b) * 7;
      ctx.fillStyle = "rgba(165, 243, 252, 0.55)";
      ctx.fillRect(Math.round(bx), Math.round(by), 3, 3);
    }

    // 32-Bit Bathysphere DSV Nautilus-III
    drawBathysphere32(ctx, subX, subY, 3.0, {
      hullLevel,
      lightLevel,
      sonarLevel,
      timeSec,
      firing: this.repulsorFlash
    });

    // Surge rushing bubble lines across viewport lens
    if (this.surgeTimer > 0.05) {
      ctx.fillStyle = `rgba(165, 243, 252, ${this.surgeTimer * 0.45})`;
      for (let s = 0; s < 16; s += 1) {
        const sx = (s * 43 + Math.round(timeSec * 40)) % w;
        const sy = ((s * 67 - Math.round(timeSec * 360)) % h + h) % h;
        ctx.fillRect(sx, sy, 2, 18);
      }
    }

    // HUD Telemetry Overlay burned cleanly into corner of brass observation lens
    ctx.fillStyle = "rgba(5, 11, 22, 0.72)";
    ctx.fillRect(10, 10, 178, 24);
    ctx.strokeStyle = "rgba(245, 158, 11, 0.55)";
    ctx.lineWidth = 1;
    ctx.strokeRect(10, 10, 178, 24);
    ctx.fillStyle = isBoss ? "#fda4af" : "#67e8f9";
    ctx.font = "bold 11px ui-monospace, SFMono-Regular, Menlo, monospace";
    ctx.fillText(`DEPTH: ${Math.round(this.displayDepth)}M // ${isBoss ? "LEVIATHAN" : "ACTIVE"}`, 18, 26);
  }

  renderDrydockShowcase(timeSec) {
    if (!this.drydockCanvas) return;
    const ctx = this.drydockCanvas.getContext("2d");
    const w = this.drydockCanvas.width;
    const h = this.drydockCanvas.height;
    ctx.imageSmoothingEnabled = false;

    // Underwater Illuminated Steel & Brass Drydock Gantry Bay
    const grad = ctx.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, "#09192f");
    grad.addColorStop(0.65, "#0d2847");
    grad.addColorStop(1, "#050d1a");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    // Gantry steel girders & crane cables
    ctx.fillStyle = "#1e293b";
    ctx.fillRect(0, 0, w, 18);
    ctx.fillRect(18, 18, 12, h - 18);
    ctx.fillRect(w - 30, 18, 12, h - 18);
    ctx.fillStyle = "#b45309";
    for (let gx = 12; gx < w; gx += 36) {
      ctx.fillRect(gx, 5, 14, 6);
    }
    // Twin crane suspension cables holding DSV Nautilus-III
    const bobY = Math.round(Math.sin(timeSec * 1.8) * 4);
    ctx.fillStyle = "#94a3b8";
    ctx.fillRect(Math.round(w * 0.44), 18, 3, Math.round(h * 0.34) + bobY);
    ctx.fillRect(Math.round(w * 0.56), 18, 3, Math.round(h * 0.34) + bobY);

    // Volumetric drydock bay spotlight
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    const bayLight = ctx.createRadialGradient(w * 0.5, h * 0.48, 12, w * 0.5, h * 0.5, w * 0.42);
    bayLight.addColorStop(0, this.weldTimer > 0 ? "rgba(254, 240, 138, 0.38)" : "rgba(56, 189, 248, 0.24)");
    bayLight.addColorStop(1, "rgba(0, 0, 0, 0)");
    ctx.fillStyle = bayLight;
    ctx.fillRect(0, 0, w, h);
    ctx.restore();

    // Suspended 32-Bit Bathysphere at Large Showcase Scale (3.6x pixel grid!)
    drawBathysphere32(ctx, Math.round(w * 0.48), Math.round(h * 0.53) + bobY, 3.6, {
      hullLevel: this.telemetry.hullLevel,
      lightLevel: this.telemetry.lightLevel,
      sonarLevel: this.telemetry.sonarLevel,
      timeSec,
      firing: this.weldTimer
    });

    // Welding spark shower on Drydock upgrade purchase!
    for (const s of this.weldSparks) {
      ctx.fillStyle = s.color;
      ctx.fillRect(Math.round(s.x), Math.round(s.y), 3, 3);
    }

    // Drydock specification watermark
    ctx.fillStyle = "rgba(5, 11, 22, 0.78)";
    ctx.fillRect(12, h - 30, w - 24, 20);
    ctx.fillStyle = "#fde68a";
    ctx.font = "bold 11px ui-monospace, SFMono-Regular, Menlo, monospace";
    ctx.fillText(
      `DSV NAUTILUS-III // HULL MK-${this.telemetry.hullLevel} · LIGHTS MK-${this.telemetry.lightLevel} · SONAR MK-${this.telemetry.sonarLevel}`,
      20,
      h - 16
    );
  }
}
