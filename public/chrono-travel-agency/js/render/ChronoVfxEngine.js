// ChronoVfxEngine.js - Fullscreen 32-Bit Stamp Sparks, Tip Popups & Paradox Glitch Overlay
// Zero vector markup, Zero pictographs

export class ChronoVfxEngine {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas ? canvas.getContext("2d") : null;
    this.particles = [];
    this.labels = [];
    this.glitchUntil = 0;
    this.reducedMotion = false;
    this.resize();
  }

  resize() {
    if (!this.canvas) return;
    const vw = typeof window !== "undefined" ? window.innerWidth : 1280;
    const vh = typeof window !== "undefined" ? window.innerHeight : 720;
    this.canvas.width = vw;
    this.canvas.height = vh;
    if (this.ctx) {
      this.ctx.imageSmoothingEnabled = false;
    }
  }

  setReducedMotion(flag) {
    this.reducedMotion = !!flag;
    if (this.reducedMotion) {
      this.particles = [];
      this.glitchUntil = 0;
    }
  }

  spawnClearedBurst(x, y, tipEarned, comboMult) {
    if (this.reducedMotion || !this.canvas) return;
    const palette = ["#ffe17d", "#f4c553", "#2ee59d", "#3de8ff", "#ffffff"];
    const count = Math.min(48, 24 + comboMult * 5);

    for (let i = 0; i < count; i++) {
      const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.35;
      const speed = 110 + Math.random() * 240;
      this.particles.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 60,
        gravity: 340,
        size: 4 + Math.floor(Math.random() * 5),
        color: palette[i % palette.length],
        life: 0,
        maxLife: 0.55 + Math.random() * 0.35
      });
    }

    this.labels.push({
      x,
      y: y - 16,
      vy: -62,
      text: `CLEARED! +${tipEarned}G TIP`,
      color: "#ffe17d",
      life: 0,
      maxLife: 1.05
    });

    if (comboMult >= 2) {
      this.labels.push({
        x: x + 18,
        y: y - 44,
        vy: -74,
        text: `${comboMult}X TIP COMBO!`,
        color: "#2ee59d",
        life: 0,
        maxLife: 1.15
      });
    }
  }

  spawnParadoxGlitch(x, y, labelText = "PARADOX HOLD", nowSec = 0) {
    if (!this.canvas) return;
    if (!this.reducedMotion) {
      this.glitchUntil = nowSec + 0.32;
      for (let i = 0; i < 18; i++) {
        this.particles.push({
          x: x + (Math.random() - 0.5) * 80,
          y: y + (Math.random() - 0.5) * 40,
          vx: (Math.random() - 0.5) * 220,
          vy: (Math.random() - 0.5) * 180,
          gravity: 120,
          size: 5,
          color: i % 2 === 0 ? "#ff4d6d" : "#ff9fb0",
          life: 0,
          maxLife: 0.42
        });
      }
    }

    this.labels.push({
      x,
      y: y - 12,
      vy: -44,
      text: labelText,
      color: "#ff6b86",
      life: 0,
      maxLife: 0.95
    });
  }

  render(dtSec, nowSec) {
    if (!this.ctx || !this.canvas) return;
    const ctx = this.ctx;
    const w = this.canvas.width;
    const h = this.canvas.height;
    ctx.clearRect(0, 0, w, h);

    // Crimson temporal glitch scanlines
    if (!this.reducedMotion && nowSec < this.glitchUntil) {
      ctx.fillStyle = "rgba(255, 77, 109, 0.09)";
      for (let i = 0; i < 6; i++) {
        const gy = Math.floor(Math.random() * h);
        ctx.fillRect(0, gy, w, 6 + Math.floor(Math.random() * 12));
      }
    }

    // Update & render pixel particles
    const nextParticles = [];
    for (const p of this.particles) {
      p.life += dtSec;
      if (p.life >= p.maxLife) continue;
      p.vy += p.gravity * dtSec;
      p.x += p.vx * dtSec;
      p.y += p.vy * dtSec;
      const alpha = Math.max(0, 1 - p.life / p.maxLife);
      ctx.globalAlpha = alpha;
      ctx.fillStyle = p.color;
      ctx.fillRect(Math.round(p.x), Math.round(p.y), p.size, p.size);
      nextParticles.push(p);
    }
    this.particles = nextParticles;

    // Update & render floating pixel callouts
    const nextLabels = [];
    ctx.font = "900 16px 'Courier New', monospace";
    ctx.textAlign = "center";
    for (const lb of this.labels) {
      lb.life += dtSec;
      if (lb.life >= lb.maxLife) continue;
      lb.y += lb.vy * dtSec;
      const alpha = Math.max(0, 1 - Math.pow(lb.life / lb.maxLife, 1.6));
      ctx.globalAlpha = alpha;
      ctx.fillStyle = "#060912";
      ctx.fillText(lb.text, Math.round(lb.x) + 2, Math.round(lb.y) + 2);
      ctx.fillStyle = lb.color;
      ctx.fillText(lb.text, Math.round(lb.x), Math.round(lb.y));
      nextLabels.push(lb);
    }
    this.labels = nextLabels;
    ctx.globalAlpha = 1;
    ctx.textAlign = "left";
  }
}
