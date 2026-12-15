// ChronoBgCanvas.js - Fullscreen 32-Bit Art Deco Grand Chrono-Terminal Backdrop
// Zero vector markup, Zero pictographs

export class ChronoBgCanvas {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas ? canvas.getContext("2d") : null;
    this.width = 960;
    this.height = 540;
    this.reducedMotion = false;
    this.urgency = "calm";
    this.comboTier = 0;
    this.motes = [];

    for (let i = 0; i < 46; i++) {
      this.motes.push({
        x: Math.random(),
        y: Math.random(),
        speed: 0.012 + Math.random() * 0.028,
        size: Math.random() > 0.65 ? 3 : 2,
        cyan: i % 2 === 0,
        phase: Math.random() * Math.PI * 2
      });
    }

    this.resize();
  }

  resize() {
    if (!this.canvas) return;
    // Render on crisp 32-bit pixel-scaled logical buffer (max 640px wide for true 32-bit pixel aesthetic)
    const vw = typeof window !== "undefined" ? window.innerWidth : 1280;
    const vh = typeof window !== "undefined" ? window.innerHeight : 720;
    const scale = 2;
    this.width = Math.max(320, Math.floor(vw / scale));
    this.height = Math.max(200, Math.floor(vh / scale));
    this.canvas.width = this.width;
    this.canvas.height = this.height;
    if (this.ctx) {
      this.ctx.imageSmoothingEnabled = false;
    }
  }

  setMood({ urgency = "calm", comboTier = 0, reducedMotion = false } = {}) {
    this.urgency = urgency;
    this.comboTier = comboTier;
    this.reducedMotion = !!reducedMotion;
  }

  render(timeSec) {
    if (!this.ctx) return;
    const ctx = this.ctx;
    const w = this.width;
    const h = this.height;
    const t = this.reducedMotion ? 0 : timeSec;

    // Deep midnight obsidian-indigo sky gradient
    const grad = ctx.createLinearGradient(0, 0, 0, h);
    if (this.urgency === "critical") {
      grad.addColorStop(0, "#190914");
      grad.addColorStop(0.55, "#121329");
      grad.addColorStop(1, "#070a14");
    } else if (this.comboTier >= 3) {
      grad.addColorStop(0, "#081b26");
      grad.addColorStop(0.55, "#0d162c");
      grad.addColorStop(1, "#070b15");
    } else {
      grad.addColorStop(0, "#0b1326");
      grad.addColorStop(0.55, "#0d152b");
      grad.addColorStop(1, "#060912");
    }
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    const cx = Math.floor(w * 0.5);
    const cy = Math.floor(h * 0.42);

    // Art Deco Sunburst Rays
    ctx.save();
    ctx.strokeStyle = this.urgency === "critical"
      ? "rgba(255, 77, 109, 0.06)"
      : "rgba(244, 197, 83, 0.055)";
    ctx.lineWidth = 2;
    for (let i = 0; i < 16; i++) {
      const angle = (i / 16) * Math.PI * 2 + t * 0.025;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(cx + Math.cos(angle) * w, cy + Math.sin(angle) * w);
      ctx.stroke();
    }
    ctx.restore();

    // Rotating Pixelated Astrolabe Brass Rings
    this._drawPixelRing(ctx, cx, cy, Math.min(w, h) * 0.34, t * 0.14, 24, "rgba(244, 197, 83, 0.16)");
    this._drawPixelRing(ctx, cx, cy, Math.min(w, h) * 0.25, -t * 0.22, 18, "rgba(61, 232, 255, 0.17)");

    // Grand Art Deco Brass Pillars on Left & Right Edges
    const pillarW = 18;
    ctx.fillStyle = "rgba(244, 197, 83, 0.07)";
    ctx.fillRect(10, 0, pillarW, h);
    ctx.fillRect(w - 10 - pillarW, 0, pillarW, h);
    ctx.fillStyle = "rgba(244, 197, 83, 0.14)";
    ctx.fillRect(14, 0, 2, h);
    ctx.fillRect(w - 16, 0, 2, h);

    // Drifting Chronon Dust Motes
    for (const m of this.motes) {
      const my = ((m.y - t * m.speed) % 1 + 1) % 1;
      const mx = (m.x + Math.sin(t * 0.8 + m.phase) * 0.015 + 1) % 1;
      const px = Math.floor(mx * w);
      const py = Math.floor(my * h);
      const alpha = 0.2 + 0.25 * Math.sin(t * 2 + m.phase);
      ctx.fillStyle = m.cyan
        ? `rgba(61, 232, 255, ${alpha.toFixed(2)})`
        : `rgba(255, 225, 125, ${alpha.toFixed(2)})`;
      ctx.fillRect(px, py, m.size, m.size);
    }
  }

  _drawPixelRing(ctx, cx, cy, radius, rot, ticks, color) {
    ctx.fillStyle = color;
    const steps = 72;
    for (let i = 0; i < steps; i++) {
      const a = (i / steps) * Math.PI * 2 + rot;
      const x = Math.round(cx + Math.cos(a) * radius);
      const y = Math.round(cy + Math.sin(a) * radius);
      ctx.fillRect(x, y, 2, 2);
    }
    for (let j = 0; j < ticks; j++) {
      const a = (j / ticks) * Math.PI * 2 + rot;
      const x = Math.round(cx + Math.cos(a) * (radius + 5));
      const y = Math.round(cy + Math.sin(a) * (radius + 5));
      ctx.fillRect(x - 1, y - 1, 3, 3);
    }
  }
}
