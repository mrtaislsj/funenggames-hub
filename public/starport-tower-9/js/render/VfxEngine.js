// VfxEngine.js - Glowing Telemetry Tether Beam, Particle Explosions, Hit-Stop & Screen Shake
// Strict Zero-SVG, Zero-Emoji module

export class VfxEngine {
  constructor({ beamCanvas, vfxCanvas, appShell }) {
    this.beamCanvas = beamCanvas;
    this.vfxCanvas = vfxCanvas;
    this.appShell = appShell;
    this.bCtx = beamCanvas ? beamCanvas.getContext("2d") : null;
    this.vCtx = vfxCanvas ? vfxCanvas.getContext("2d") : null;

    this.particles = [];
    this.beams = [];
    this.reducedMotion = false;
    this.rafId = 0;
    this.lastTs = 0;

    this._onResize = () => this.resize();
    if (typeof window !== "undefined") {
      window.addEventListener("resize", this._onResize);
      this.resize();
    }
  }

  resize() {
    if (typeof window === "undefined") return;
    const w = Math.max(320, window.innerWidth);
    const h = Math.max(240, window.innerHeight);
    if (this.beamCanvas) {
      this.beamCanvas.width = w;
      this.beamCanvas.height = h;
    }
    if (this.vfxCanvas) {
      this.vfxCanvas.width = w;
      this.vfxCanvas.height = h;
    }
  }

  setReducedMotion(flag) {
    this.reducedMotion = Boolean(flag);
  }

  fireTelemetryBeam(sourceEl, targetEl, color = "#22d3ee") {
    if (!sourceEl || !targetEl || this.reducedMotion) return;
    const sRect = sourceEl.getBoundingClientRect();
    const tRect = targetEl.getBoundingClientRect();
    const x1 = sRect.left + sRect.width * 0.65;
    const y1 = sRect.top + sRect.height * 0.5;
    const x2 = tRect.left + tRect.width * 0.25;
    const y2 = tRect.top + 28;

    this.beams.push({
      x1,
      y1,
      x2,
      y2,
      color,
      life: 0,
      maxLife: 0.75
    });
    this.spawnBurst(x2, y2, color, 22);
  }

  spawnBurst(x, y, color = "#34d399", count = 24) {
    if (this.reducedMotion) return;
    for (let i = 0; i < count; i++) {
      const ang = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.35;
      const spd = 70 + Math.random() * 190;
      this.particles.push({
        x,
        y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd,
        size: 3 + Math.floor(Math.random() * 4),
        color,
        life: 0,
        maxLife: 0.45 + Math.random() * 0.35
      });
    }
  }

  shakeScreen(kind = "light") {
    if (!this.appShell || this.reducedMotion) return;
    const cls = kind === "heavy" ? "shake-heavy" : "shake-light";
    this.appShell.classList.remove("shake-light", "shake-heavy");
    // Trigger reflow for repeatable animation
    void this.appShell.offsetWidth;
    this.appShell.classList.add(cls);
    setTimeout(() => {
      this.appShell?.classList.remove(cls);
    }, 360);
  }

  start() {
    if (this.rafId) return;
    const loop = (ts) => {
      const dt = this.lastTs ? Math.min(0.05, (ts - this.lastTs) / 1000) : 0.016;
      this.lastTs = ts;
      this._updateAndRender(dt);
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

  _updateAndRender(dt) {
    if (this.bCtx && this.beamCanvas) {
      this.bCtx.clearRect(0, 0, this.beamCanvas.width, this.beamCanvas.height);
      const nextBeams = [];
      for (const b of this.beams) {
        b.life += dt;
        if (b.life >= b.maxLife) continue;
        nextBeams.push(b);
        const alpha = 1 - b.life / b.maxLife;
        const midX = (b.x1 + b.x2) * 0.5;
        const midY = Math.min(b.y1, b.y2) - 48;

        this.bCtx.save();
        this.bCtx.globalAlpha = alpha;
        this.bCtx.strokeStyle = b.color;
        this.bCtx.lineWidth = 4;
        this.bCtx.beginPath();
        this.bCtx.moveTo(b.x1, b.y1);
        this.bCtx.quadraticCurveTo(midX, midY, b.x2, b.y2);
        this.bCtx.stroke();

        this.bCtx.strokeStyle = "#ecfeff";
        this.bCtx.lineWidth = 1.5;
        this.bCtx.stroke();
        this.bCtx.restore();
      }
      this.beams = nextBeams;
    }

    if (this.vCtx && this.vfxCanvas) {
      this.vCtx.clearRect(0, 0, this.vfxCanvas.width, this.vfxCanvas.height);
      const nextParticles = [];
      for (const p of this.particles) {
        p.life += dt;
        if (p.life >= p.maxLife) continue;
        nextParticles.push(p);
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vy += 180 * dt;
        const alpha = 1 - p.life / p.maxLife;
        this.vCtx.globalAlpha = alpha;
        this.vCtx.fillStyle = p.color;
        this.vCtx.fillRect(Math.round(p.x), Math.round(p.y), p.size, p.size);
      }
      this.vCtx.globalAlpha = 1;
      this.particles = nextParticles;
    }
  }
}
