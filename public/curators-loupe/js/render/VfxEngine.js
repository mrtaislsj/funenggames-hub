// VfxEngine.js - 60fps Silk-Laser Evidence Tether, Wax-Seal Particle Shatter & Desk Impact Shake
// Strict Zero-SVG, Zero-Emoji module

export class VfxEngine {
  constructor(threadCanvas, vfxCanvas, appShell) {
    this.threadCanvas = threadCanvas;
    this.tCtx = threadCanvas ? threadCanvas.getContext("2d") : null;
    this.vfxCanvas = vfxCanvas;
    this.vCtx = vfxCanvas ? vfxCanvas.getContext("2d") : null;
    this.appShell = appShell;

    this.reducedMotion = false;
    this.tethers = [];
    this.particles = [];
    this.rings = [];

    this._onResize = () => this.resize();
    if (typeof window !== "undefined") {
      window.addEventListener("resize", this._onResize);
      this.resize();
    }
  }

  setReducedMotion(flag) {
    this.reducedMotion = Boolean(flag);
  }

  resize() {
    if (typeof window === "undefined") return;
    const w = Math.max(320, window.innerWidth);
    const h = Math.max(320, window.innerHeight);
    if (this.threadCanvas) {
      this.threadCanvas.width = w;
      this.threadCanvas.height = h;
    }
    if (this.vfxCanvas) {
      this.vfxCanvas.width = w;
      this.vfxCanvas.height = h;
    }
  }

  fireEvidenceTether(fromEl, toEl, theme = "gold") {
    if (!fromEl || !toEl) return;
    const r1 = fromEl.getBoundingClientRect();
    const r2 = toEl.getBoundingClientRect();
    const x1 = r1.left + r1.width * 0.5;
    const y1 = r1.top + r1.height * 0.5;
    const x2 = r2.left + r2.width * 0.35;
    const y2 = r2.top + 28;

    this.tethers.push({
      x1,
      y1,
      x2,
      y2,
      cx: (x1 + x2) * 0.5,
      cy: Math.min(y1, y2) - 85,
      age: 0,
      duration: this.reducedMotion ? 0.25 : 0.85,
      theme
    });

    this.spawnBurst(x1, y1, theme, 18);
    this.spawnBurst(x2, y2, "emerald", 26);
  }

  spawnBurst(x, y, theme = "gold", count = 24) {
    const actualCount = this.reducedMotion ? Math.min(6, count) : count;
    const palettes = {
      gold: ["#fef08a", "#f59e0b", "#d97706", "#ffffff"],
      emerald: ["#6ee7b7", "#10b981", "#fde047", "#ecfdf5"],
      crimson: ["#fda4af", "#e11d48", "#9f1239", "#fef08a"],
      violet: ["#e9d5ff", "#c084fc", "#9333ea", "#ffffff"],
      cyan: ["#a5f3fc", "#22d3ee", "#0891b2", "#ffffff"]
    };
    const colors = palettes[theme] || palettes.gold;

    for (let i = 0; i < actualCount; i += 1) {
      const angle = (Math.PI * 2 * i) / actualCount + (Math.random() - 0.5) * 0.35;
      const speed = 75 + Math.random() * 195;
      this.particles.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 40,
        size: 3 + Math.floor(Math.random() * 5),
        color: colors[i % colors.length],
        age: 0,
        life: 0.48 + Math.random() * 0.42
      });
    }

    this.rings.push({
      x,
      y,
      color: colors[0],
      age: 0,
      life: 0.46
    });
  }

  triggerDeskShake() {
    if (this.reducedMotion || !this.appShell) return;
    this.appShell.classList.remove("shake-impact");
    // Force reflow so rapid consecutive events re-trigger cleanly
    void this.appShell.offsetWidth;
    this.appShell.classList.add("shake-impact");
  }

  render(dt = 0.016) {
    this._renderTethers(dt);
    this._renderParticles(dt);
  }

  _renderTethers(dt) {
    const ctx = this.tCtx;
    const c = this.threadCanvas;
    if (!ctx || !c) return;
    ctx.clearRect(0, 0, c.width, c.height);

    for (let i = this.tethers.length - 1; i >= 0; i -= 1) {
      const t = this.tethers[i];
      t.age += dt;
      if (t.age >= t.duration) {
        this.tethers.splice(i, 1);
        continue;
      }

      const p = t.age / t.duration;
      const alpha = p < 0.7 ? 1 : 1 - (p - 0.7) / 0.3;

      const strokeMain =
        t.theme === "violet"
          ? `rgba(216, 180, 254, ${alpha})`
          : t.theme === "cyan"
            ? `rgba(103, 232, 249, ${alpha})`
            : `rgba(253, 224, 71, ${alpha})`;

      ctx.save();
      ctx.strokeStyle = strokeMain;
      ctx.lineWidth = 4;
      ctx.shadowColor = strokeMain;
      ctx.shadowBlur = 14;
      ctx.beginPath();
      ctx.moveTo(t.x1, t.y1);
      ctx.quadraticCurveTo(t.cx, t.cy, t.x2, t.y2);
      ctx.stroke();

      // Travelling light pulse along quadratic Bezier
      const headT = Math.min(1, p * 1.45);
      const inv = 1 - headT;
      const hx = inv * inv * t.x1 + 2 * inv * headT * t.cx + headT * headT * t.x2;
      const hy = inv * inv * t.y1 + 2 * inv * headT * t.cy + headT * headT * t.y2;
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(hx - 5, hy - 5, 10, 10);
      ctx.restore();
    }
  }

  _renderParticles(dt) {
    const ctx = this.vCtx;
    const c = this.vfxCanvas;
    if (!ctx || !c) return;
    ctx.clearRect(0, 0, c.width, c.height);

    for (let i = this.rings.length - 1; i >= 0; i -= 1) {
      const r = this.rings[i];
      r.age += dt;
      if (r.age >= r.life) {
        this.rings.splice(i, 1);
        continue;
      }
      const p = r.age / r.life;
      ctx.save();
      ctx.globalAlpha = 1 - p;
      ctx.strokeStyle = r.color;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(r.x, r.y, 10 + p * 68, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    for (let i = this.particles.length - 1; i >= 0; i -= 1) {
      const pt = this.particles[i];
      pt.age += dt;
      if (pt.age >= pt.life) {
        this.particles.splice(i, 1);
        continue;
      }
      pt.vy += 320 * dt;
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;

      const alpha = 1 - pt.age / pt.life;
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.fillStyle = pt.color;
      ctx.fillRect(Math.round(pt.x), Math.round(pt.y), pt.size, pt.size);
      ctx.restore();
    }
  }
}
