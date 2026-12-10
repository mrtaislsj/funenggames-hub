// HoloBayCanvas.js — 3-Layer Canvas Compositor (Parallax Env + Bio-Bay Patient Readout + VFX Particles)
import { getMedSpriteCanvas } from "../sprites/med-sprites.js";

export class HoloBayCanvas {
  constructor(envCanvas, bayCanvas, vfxCanvas) {
    this.envCanvas = envCanvas;
    this.bayCanvas = bayCanvas;
    this.vfxCanvas = vfxCanvas;
    this.envCtx = envCanvas.getContext("2d");
    this.bayCtx = bayCanvas.getContext("2d");
    this.vfxCtx = vfxCanvas.getContext("2d");
    this.stability = 100;
    this.symptomZone = "chest";
    this.wardId = "ward_01_orbital_flu";
    this.particles = [];
    this.rafId = 0;
    this.t = 0;
    this.lastTime = 0;
    this._onResize = () => this.resize();
    window.addEventListener("resize", this._onResize);
    this.resize();
  }

  resize() {
    const w = window.innerWidth;
    const h = window.innerHeight;
    this.envCanvas.width = Math.max(320, Math.floor(w / 2));
    this.envCanvas.height = Math.max(200, Math.floor(h / 2));
    this.vfxCanvas.width = w;
    this.vfxCanvas.height = h;
  }

  setTelemetry({ stability, symptomZone, wardId }) {
    if (typeof stability === "number") this.stability = stability;
    if (symptomZone) this.symptomZone = symptomZone;
    if (wardId) this.wardId = wardId;
  }

  burst(x, y, color = "#22d3ee", count = 24) {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = 70 + Math.random() * 210;
      this.particles.push({
        x,
        y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd - 35,
        life: 0.55 + Math.random() * 0.45,
        maxLife: 1.0,
        size: 3 + Math.floor(Math.random() * 4),
        color
      });
    }
  }

  start() {
    if (this.rafId) return;
    this.lastTime = performance.now();
    const loop = (now) => {
      const dt = Math.min(0.05, (now - this.lastTime) / 1000);
      this.lastTime = now;
      this.t += dt;
      this._drawEnv();
      this._drawBioBay();
      this._drawVfx(dt);
      this.rafId = requestAnimationFrame(loop);
    };
    this.rafId = requestAnimationFrame(loop);
  }

  stop() {
    if (this.rafId) cancelAnimationFrame(this.rafId);
    this.rafId = 0;
  }

  _drawEnv() {
    const ctx = this.envCtx;
    const w = this.envCanvas.width;
    const h = this.envCanvas.height;
    ctx.imageSmoothingEnabled = false;

    const grad = ctx.createLinearGradient(0, 0, 0, h);
    if (this.stability < 30) {
      grad.addColorStop(0, "#14060d");
      grad.addColorStop(1, "#070b14");
    } else {
      grad.addColorStop(0, "#061121");
      grad.addColorStop(1, "#040811");
    }
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    // Subtle parallax clinical coordinate grid
    const offX = (this.t * 10) % 32;
    const offY = (this.t * 6) % 32;
    ctx.strokeStyle = this.stability < 30 ? "rgba(244, 63, 94, 0.08)" : "rgba(34, 211, 238, 0.06)";
    ctx.lineWidth = 1;
    for (let x = -32 + offX; x < w; x += 32) {
      ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, h); ctx.stroke();
    }
    for (let y = -32 + offY; y < h; y += 32) {
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke();
    }

    // Volumetric diagonal clinical light shaft
    ctx.save();
    ctx.fillStyle = this.stability < 30 ? "rgba(244, 63, 94, 0.04)" : "rgba(56, 189, 248, 0.045)";
    const sx = ((Math.sin(this.t * 0.25) + 1) * 0.5) * w * 0.6;
    ctx.beginPath();
    ctx.moveTo(sx, 0);
    ctx.lineTo(sx + 110, 0);
    ctx.lineTo(sx + 210, h);
    ctx.lineTo(sx + 60, h);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  _drawBioBay() {
    const ctx = this.bayCtx;
    const w = this.bayCanvas.width;
    const h = this.bayCanvas.height;
    ctx.imageSmoothingEnabled = false;
    ctx.fillStyle = "#040a16";
    ctx.fillRect(0, 0, w, h);

    // Holographic pedestal rings
    const ringCol = this.stability < 35 ? "#f43f5e" : this.stability < 65 ? "#fbbf24" : "#22d3ee";
    ctx.strokeStyle = ringCol;
    ctx.globalAlpha = 0.35;
    ctx.beginPath();
    ctx.ellipse(w * 0.5, h * 0.84, w * 0.36, 11, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.globalAlpha = 1;

    // Ward specimen / patient holographic readout
    const sprite = getMedSpriteCanvas(this.wardId);
    const bob = Math.sin(this.t * 2.6) * 4;
    const size = Math.min(w, h) * 0.72;
    ctx.drawImage(sprite, (w - size) / 2, (h - size) / 2 - 4 + bob, size, size);

    // Localized symptom pulse reticle
    const pulse = 0.5 + 0.5 * Math.sin(this.t * 6);
    const sy = this.symptomZone === "head" ? h * 0.3 : this.symptomZone === "limbs" ? h * 0.68 : h * 0.48;
    ctx.strokeStyle = ringCol;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(w * 0.5, sy + bob, 10 + pulse * 6, 0, Math.PI * 2);
    ctx.stroke();

    // Sweeping bio-scanline
    const scanY = (this.t * 48) % h;
    ctx.fillStyle = "rgba(34, 211, 238, 0.14)";
    ctx.fillRect(0, scanY, w, 3);
  }

  _drawVfx(dt) {
    const ctx = this.vfxCtx;
    ctx.clearRect(0, 0, this.vfxCanvas.width, this.vfxCanvas.height);
    if (this.particles.length === 0) return;

    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life -= dt;
      if (p.life <= 0) {
        this.particles.splice(i, 1);
        continue;
      }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += 240 * dt;
      ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
      ctx.fillStyle = p.color;
      ctx.fillRect(Math.round(p.x), Math.round(p.y), p.size, p.size);
    }
    ctx.restore();
  }
}
