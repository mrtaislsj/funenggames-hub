// RadarScopeCanvas.js - 60fps Circular Phosphor ATC Airspace Radar & Squelch Snow Renderer
// Strict Zero-SVG, Zero-Emoji module

export class RadarScopeCanvas {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas ? canvas.getContext("2d") : null;
    this.angle = 0;
    this.reducedMotion = false;
    this.state = {
      congestion: 0,
      commsUnlocked: false,
      squelchActive: false,
      isRushHour: false
    };
    this.rafId = 0;
    this.lastTs = 0;
  }

  setReducedMotion(flag) {
    this.reducedMotion = Boolean(flag);
  }

  syncSnapshot(snap) {
    if (!snap) return;
    this.state = {
      congestion: Number(snap.congestion) || 0,
      commsUnlocked: Boolean(snap.commsUnlocked),
      squelchActive: Boolean(snap.squelchActive),
      isRushHour: snap.question?.mode === "RUSH_HOUR_DUAL"
    };
  }

  start() {
    if (this.rafId) return;
    const loop = (ts) => {
      const dt = this.lastTs ? Math.min(0.05, (ts - this.lastTs) / 1000) : 0.016;
      this.lastTs = ts;
      if (!this.reducedMotion) {
        this.angle = (this.angle + dt * 2.1) % (Math.PI * 2);
      }
      this.render();
      this.rafId = requestAnimationFrame(loop);
    };
    this.rafId = requestAnimationFrame(loop);
  }

  stop() {
    if (this.rafId) {
      cancelAnimationFrame(this.rafId);
      this.rafId = 0;
    }
  }

  render() {
    const ctx = this.ctx;
    if (!ctx || !this.canvas) return;
    const w = this.canvas.width;
    const h = this.canvas.height;
    const cx = w / 2;
    const cy = h / 2;
    const r = Math.min(cx, cy) - 8;

    ctx.clearRect(0, 0, w, h);

    // Circular CRT phosphor dish
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fillStyle = "#03111c";
    ctx.fill();
    ctx.clip();

    // Range rings & runway vector crosshairs
    const primaryHue = this.state.congestion >= 70
      ? "239, 68, 68"
      : this.state.commsUnlocked
        ? "16, 185, 129"
        : "34, 211, 238";

    ctx.strokeStyle = `rgba(${primaryHue}, 0.25)`;
    ctx.lineWidth = 1;
    for (const frac of [0.33, 0.66, 0.96]) {
      ctx.beginPath();
      ctx.arc(cx, cy, r * frac, 0, Math.PI * 2);
      ctx.stroke();
    }

    ctx.beginPath();
    ctx.moveTo(cx - r, cy);
    ctx.lineTo(cx + r, cy);
    ctx.moveTo(cx, cy - r);
    ctx.lineTo(cx, cy + r);
    ctx.stroke();

    // Rotating phosphor sweep wedge
    const sweepGrad = ctx.createRadialGradient(cx, cy, 2, cx, cy, r);
    sweepGrad.addColorStop(0, `rgba(${primaryHue}, 0.35)`);
    sweepGrad.addColorStop(1, `rgba(${primaryHue}, 0.05)`);
    ctx.fillStyle = sweepGrad;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.arc(cx, cy, r, this.angle - 0.55, this.angle);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = `rgba(${primaryHue}, 0.92)`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx + Math.cos(this.angle) * r, cy + Math.sin(this.angle) * r);
    ctx.stroke();

    // Target blips
    const drawBlip = (bx, by, tag, color) => {
      ctx.fillStyle = color;
      ctx.fillRect(Math.round(bx - 3), Math.round(by - 3), 6, 6);
      ctx.font = "bold 9px monospace";
      ctx.fillText(tag, Math.round(bx + 6), Math.round(by + 3));
    };

    if (this.state.isRushHour) {
      drawBlip(cx - 26, cy - 18, "BY-A", "#fbbf24");
      drawBlip(cx + 22, cy + 16, "BY-B", "#38bdf8");
    } else {
      const orbitX = cx + Math.cos(this.angle * 0.35) * 26;
      const orbitY = cy - 18 + Math.sin(this.angle * 0.35) * 14;
      drawBlip(orbitX, orbitY, "FLT", this.state.commsUnlocked ? "#34d399" : "#38bdf8");
    }

    // Extra congestion traffic blips as congestion climbs
    const extraBlips = Math.floor(this.state.congestion / 20);
    for (let i = 0; i < extraBlips; i++) {
      const ang = i * 1.45 + 0.6;
      const dist = 24 + (i % 3) * 18;
      ctx.fillStyle = "#f97316";
      ctx.fillRect(Math.round(cx + Math.cos(ang) * dist), Math.round(cy + Math.sin(ang) * dist), 4, 4);
    }

    // 2-Second Radio Squelch Static Snow Overlay
    if (this.state.squelchActive) {
      for (let i = 0; i < 95; i++) {
        const sx = (i * 47 + Math.floor(this.angle * 200)) % w;
        const sy = (i * 83 + Math.floor(this.angle * 310)) % h;
        ctx.fillStyle = i % 2 === 0 ? "rgba(248, 113, 113, 0.78)" : "rgba(226, 232, 240, 0.65)";
        ctx.fillRect(sx, sy, 4, 2);
      }
    }

    ctx.restore();

    // Bezel ring
    ctx.strokeStyle = this.state.squelchActive ? "#ef4444" : "#1e3a5f";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.stroke();
  }
}
