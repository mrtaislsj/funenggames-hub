// SonarScopeCanvas.js - 32-Bit CRT Hydrophone Radar Scope + 2.0s Sonar Interference Static Glitch
// Strict Zero-SVG, Zero-Emoji module

export class SonarScopeCanvas {
  constructor(canvasEl) {
    this.canvas = canvasEl;
    this.ctx = canvasEl ? canvasEl.getContext("2d") : null;
    this.running = false;
    this.angle = 0;
    this.state = {
      staticActive: false,
      isBoss: false,
      locksOpen: false,
      oxygen: 100,
      battery: 100
    };
  }

  setState(next = {}) {
    this.state = { ...this.state, ...next };
  }

  start() {
    if (this.running || !this.ctx) return;
    this.running = true;
    let last = performance.now();
    const loop = (now) => {
      if (!this.running) return;
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      this.angle = (this.angle + dt * 2.4) % (Math.PI * 2);
      this.draw(now / 1000);
      requestAnimationFrame(loop);
    };
    requestAnimationFrame(loop);
  }

  draw(timeSec) {
    const ctx = this.ctx;
    const w = this.canvas.width;
    const h = this.canvas.height;
    const cx = w / 2;
    const cy = h / 2;
    const r = Math.min(cx, cy) - 10;
    ctx.imageSmoothingEnabled = false;

    ctx.fillStyle = "#030b14";
    ctx.fillRect(0, 0, w, h);

    // 2-Second Sonar Interference Static Burst!
    if (this.state.staticActive) {
      for (let y = 0; y < h; y += 4) {
        const tear = Math.round((Math.random() - 0.5) * 14);
        const lum = 40 + Math.floor(Math.random() * 175);
        ctx.fillStyle = y % 8 === 0 ? `rgba(244, 63, 94, 0.55)` : `rgba(${lum}, ${Math.min(255, lum + 30)}, 255, 0.42)`;
        ctx.fillRect(Math.max(0, tear), y, w - Math.abs(tear), 3);
      }
      ctx.strokeStyle = "#f43f5e";
      ctx.lineWidth = 3;
      ctx.strokeRect(3, 3, w - 6, h - 6);
      ctx.fillStyle = "#050b16";
      ctx.fillRect(14, cy - 13, w - 28, 26);
      ctx.fillStyle = "#fda4af";
      ctx.font = "bold 11px ui-monospace, SFMono-Regular, Menlo, monospace";
      ctx.textAlign = "center";
      ctx.fillText("SONAR STATIC", cx, cy + 4);
      ctx.textAlign = "start";
      return;
    }

    // Brass outer bezel ring
    ctx.strokeStyle = "#b45309";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(cx, cy, r + 4, 0, Math.PI * 2);
    ctx.stroke();

    // Phosphor radar grid
    const ringColor = this.state.isBoss ? "rgba(244, 63, 94, 0.35)" : "rgba(34, 211, 238, 0.28)";
    ctx.strokeStyle = ringColor;
    ctx.lineWidth = 1;
    for (const frac of [0.35, 0.68, 1]) {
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
    const sweepColor = this.state.isBoss
      ? "rgba(244, 63, 94, 0.30)"
      : this.state.locksOpen
        ? "rgba(16, 185, 129, 0.30)"
        : "rgba(34, 211, 238, 0.28)";
    ctx.fillStyle = sweepColor;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.arc(cx, cy, r, this.angle - 0.65, this.angle);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = this.state.isBoss ? "#fda4af" : this.state.locksOpen ? "#6ee7b7" : "#67e8f9";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx + Math.cos(this.angle) * r, cy + Math.sin(this.angle) * r);
    ctx.stroke();

    // Blips (Dual crimson blips on Leviathan Boss, emerald locked blip when evidence found)
    const pulse = 0.5 + 0.5 * Math.sin(timeSec * 7);
    if (this.state.isBoss) {
      ctx.fillStyle = "#f43f5e";
      ctx.fillRect(Math.round(cx + r * 0.42), Math.round(cy - r * 0.28), 6, 6);
      ctx.fillRect(Math.round(cx + r * 0.26), Math.round(cy + r * 0.36), 5, 5);
    } else {
      ctx.fillStyle = this.state.locksOpen ? "#34d399" : "#fde68a";
      const bx = cx + Math.cos(1.1) * r * (this.state.locksOpen ? 0.22 : 0.56);
      const by = cy + Math.sin(1.1) * r * (this.state.locksOpen ? 0.22 : 0.56);
      const sz = pulse > 0.5 ? 5 : 4;
      ctx.fillRect(Math.round(bx), Math.round(by), sz, sz);
    }

    // Center bathysphere marker
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(Math.round(cx - 2), Math.round(cy - 2), 4, 4);
  }
}
