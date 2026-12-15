// VfxEngine.js - 60fps Mycelium Evidence Tether & Botanical Particle Burst Engine
// Strict Zero-SVG, Zero-Emoji module

export class VfxEngine {
  constructor({ threadCanvas, vfxCanvas }) {
    this.threadCanvas = threadCanvas;
    this.threadCtx = threadCanvas ? threadCanvas.getContext("2d") : null;
    this.vfxCanvas = vfxCanvas;
    this.vfxCtx = vfxCanvas ? vfxCanvas.getContext("2d") : null;

    this.particles = [];
    this.tetherSourceEl = null;
    this.tetherTargetEl = null;
    this.tetherUntil = 0;
    this.reducedMotion = false;

    this._resize();
    if (typeof window !== "undefined") {
      window.addEventListener("resize", () => this._resize());
    }
  }

  _resize() {
    if (typeof window === "undefined") return;
    const w = Math.max(320, window.innerWidth);
    const h = Math.max(240, window.innerHeight);
    if (this.threadCanvas) {
      this.threadCanvas.width = w;
      this.threadCanvas.height = h;
    }
    if (this.vfxCanvas) {
      this.vfxCanvas.width = w;
      this.vfxCanvas.height = h;
    }
  }

  setReducedMotion(flag) {
    this.reducedMotion = Boolean(flag);
  }

  connectMyceliumTether(sourceEl, targetEl, durationMs = 2600) {
    this.tetherSourceEl = sourceEl;
    this.tetherTargetEl = targetEl;
    this.tetherUntil = performance.now() + durationMs;
  }

  clearTether() {
    this.tetherUntil = 0;
    this.tetherSourceEl = null;
  }

  spawnPollenBurst(x, y, count = 26, palette = ["#34d399", "#fde047", "#a7f3d0"]) {
    if (this.reducedMotion) return;
    for (let i = 0; i < count; i++) {
      const angle = (Math.PI * 2 * i) / count + Math.random() * 0.4;
      const speed = 1.6 + Math.random() * 4.2;
      this.particles.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 1.2,
        gravity: 0.07,
        size: 3 + Math.floor(Math.random() * 4),
        life: 1,
        decay: 0.02 + Math.random() * 0.018,
        color: palette[i % palette.length]
      });
    }
  }

  spawnContaminationSparks(x, y) {
    this.spawnPollenBurst(x, y, 22, ["#ef4444", "#f97316", "#fde047"]);
  }

  spawnBiomeBloomOnCanvas(canvasEl, canvasX, canvasY, accentColor = "#34d399") {
    if (!canvasEl || this.reducedMotion) return;
    const rect = canvasEl.getBoundingClientRect();
    if (!rect.width) return;
    const sx = rect.left + (canvasX / canvasEl.width) * rect.width;
    const sy = rect.top + (canvasY / canvasEl.height) * rect.height;
    this.spawnPollenBurst(sx, sy, 34, [accentColor, "#fde047", "#6ee7b7", "#ffffff"]);
  }

  renderFrame(ts = performance.now()) {
    this._renderTether(ts);
    this._renderParticles();
  }

  _renderTether(ts) {
    if (!this.threadCtx || !this.threadCanvas) return;
    const ctx = this.threadCtx;
    ctx.clearRect(0, 0, this.threadCanvas.width, this.threadCanvas.height);

    if (ts >= this.tetherUntil || !this.tetherSourceEl || !this.tetherTargetEl) return;
    if (!this.tetherSourceEl.isConnected || !this.tetherTargetEl.isConnected) return;

    const sRect = this.tetherSourceEl.getBoundingClientRect();
    const tRect = this.tetherTargetEl.getBoundingClientRect();
    const sx = sRect.right - 8;
    const sy = sRect.top + sRect.height / 2;
    const tx = tRect.left + 14;
    const ty = tRect.top + 36;

    const remainRatio = Math.min(1, (this.tetherUntil - ts) / 600);
    const cpx1 = sx + (tx - sx) * 0.45;
    const cpy1 = sy - 38;
    const cpx2 = sx + (tx - sx) * 0.65;
    const cpy2 = ty + 24;

    ctx.save();
    ctx.globalAlpha = remainRatio;
    ctx.strokeStyle = "rgba(16, 185, 129, 0.38)";
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.moveTo(sx, sy);
    ctx.bezierCurveTo(cpx1, cpy1, cpx2, cpy2, tx, ty);
    ctx.stroke();

    ctx.strokeStyle = "#fde047";
    ctx.lineWidth = 2.4;
    ctx.setLineDash([8, 6]);
    ctx.lineDashOffset = this.reducedMotion ? 0 : -(ts * 0.08);
    ctx.beginPath();
    ctx.moveTo(sx, sy);
    ctx.bezierCurveTo(cpx1, cpy1, cpx2, cpy2, tx, ty);
    ctx.stroke();
    ctx.restore();
  }

  _renderParticles() {
    if (!this.vfxCtx || !this.vfxCanvas) return;
    const ctx = this.vfxCtx;
    ctx.clearRect(0, 0, this.vfxCanvas.width, this.vfxCanvas.height);

    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.x += p.vx;
      p.y += p.vy;
      p.vy += p.gravity;
      p.life -= p.decay;
      if (p.life <= 0) {
        this.particles.splice(i, 1);
        continue;
      }
      ctx.globalAlpha = Math.max(0, p.life);
      ctx.fillStyle = p.color;
      ctx.fillRect(Math.round(p.x), Math.round(p.y), p.size, p.size);
    }
    ctx.globalAlpha = 1;
  }
}
