// VfxEngine.js - 60fps Sparks, Branching Plasma Lightning Arcs, Shockwaves, Screen-Shake & Slash Cut-In
// Strict Zero-SVG, Zero-Emoji module

export class VfxEngine {
  constructor({ vfxCanvas, shellEl, cutInEl, toastEl } = {}) {
    this.canvas = vfxCanvas;
    this.ctx = vfxCanvas ? vfxCanvas.getContext("2d") : null;
    this.shellEl = shellEl;
    this.cutInEl = cutInEl;
    this.toastEl = toastEl;

    this.width = 0;
    this.height = 0;
    this.reducedMotion = false;

    this.sparks = [];
    this.rings = [];
    this.bolts = [];

    this.shakeTimeLeft = 0;
    this.shakeDuration = 0;
    this.shakeIntensity = 0;
    this.cutInTimer = null;
    this.toastTimer = null;

    this.handleResize = this.resize.bind(this);
    if (typeof window !== "undefined") {
      window.addEventListener("resize", this.handleResize);
      this.resize();
    }
  }

  setReducedMotion(flag) {
    this.reducedMotion = Boolean(flag);
    if (this.reducedMotion && this.shellEl) {
      this.shellEl.style.transform = "";
      this.shakeTimeLeft = 0;
    }
  }

  resize() {
    if (!this.canvas || typeof window === "undefined") return;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    this.width = window.innerWidth;
    this.height = window.innerHeight;
    this.canvas.width = Math.floor(this.width * dpr);
    this.canvas.height = Math.floor(this.height * dpr);
    if (this.ctx) {
      this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
  }

  spawnWireSparks(x, y, color = "#10b981", count = 28) {
    const total = this.reducedMotion ? Math.min(8, count) : count;
    for (let i = 0; i < total; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = 90 + Math.random() * 290;
      this.sparks.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 70,
        size: 2 + Math.random() * 3,
        color,
        life: 0,
        maxLife: 0.38 + Math.random() * 0.34
      });
    }
    this.rings.push({
      x,
      y,
      r: 8,
      maxR: 88,
      color,
      life: 0,
      maxLife: 0.36
    });
  }

  spawnShortCircuitBurst(x, y) {
    this.spawnWireSparks(x, y, "#ef4444", 36);
    this.spawnWireSparks(x, y, "#fde047", 16);

    if (this.reducedMotion) return;

    for (let b = 0; b < 6; b++) {
      const baseAngle = (b / 6) * Math.PI * 2 + Math.random() * 0.5;
      const points = [{ x, y }];
      let cx = x;
      let cy = y;
      const steps = 6;
      for (let s = 1; s <= steps; s++) {
        const len = 18 + Math.random() * 22;
        const jitter = (Math.random() - 0.5) * 0.9;
        cx += Math.cos(baseAngle + jitter) * len;
        cy += Math.sin(baseAngle + jitter) * len;
        points.push({ x: cx, y: cy });
      }
      this.bolts.push({
        points,
        color: b % 2 === 0 ? "#fca5a5" : "#fef08a",
        life: 0,
        maxLife: 0.24
      });
    }
  }

  spawnVictoryBurst() {
    if (!this.width || !this.height) return;
    const palette = ["#10b981", "#38bdf8", "#fde047", "#a7f3d0"];
    palette.forEach((col, i) => {
      const px = this.width * (0.24 + i * 0.17);
      const py = this.height * (0.28 + (i % 2) * 0.12);
      this.spawnWireSparks(px, py, col, 30);
    });
  }

  shake(intensity = 12, durationMs = 380) {
    if (this.reducedMotion || !this.shellEl) return;
    this.shakeIntensity = intensity;
    this.shakeDuration = Math.max(0.05, durationMs / 1000);
    this.shakeTimeLeft = this.shakeDuration;
  }

  fireCutIn(headline, subtext = "", theme = "emerald", durationMs = 1350) {
    if (!this.cutInEl) return;
    const hEl = this.cutInEl.querySelector(".cutin-headline");
    const sEl = this.cutInEl.querySelector(".cutin-sub");
    if (hEl) hEl.textContent = headline;
    if (sEl) sEl.textContent = subtext;
    this.cutInEl.dataset.theme = theme;
    this.cutInEl.classList.add("active");

    if (this.cutInTimer) clearTimeout(this.cutInTimer);
    this.cutInTimer = setTimeout(() => {
      this.cutInEl.classList.remove("active");
    }, durationMs);
  }

  showToast(message, tone = "info", durationMs = 2600) {
    if (!this.toastEl) return;
    this.toastEl.textContent = message;
    this.toastEl.dataset.tone = tone;
    this.toastEl.classList.remove("hidden");
    if (this.toastTimer) clearTimeout(this.toastTimer);
    this.toastTimer = setTimeout(() => {
      this.toastEl.classList.add("hidden");
    }, durationMs);
  }

  render(dt = 0.016) {
    // Update screen shake
    if (this.shakeTimeLeft > 0 && this.shellEl) {
      this.shakeTimeLeft = Math.max(0, this.shakeTimeLeft - dt);
      if (this.shakeTimeLeft === 0) {
        this.shellEl.style.transform = "";
      } else {
        const decay = this.shakeTimeLeft / this.shakeDuration;
        const mag = this.shakeIntensity * decay;
        const ox = ((Math.random() * 2 - 1) * mag).toFixed(1);
        const oy = ((Math.random() * 2 - 1) * mag * 0.75).toFixed(1);
        this.shellEl.style.transform = `translate3d(${ox}px, ${oy}px, 0)`;
      }
    }

    const ctx = this.ctx;
    if (!ctx || !this.width || !this.height) return;
    ctx.clearRect(0, 0, this.width, this.height);

    // Expanding shockwave rings
    for (let i = this.rings.length - 1; i >= 0; i--) {
      const r = this.rings[i];
      r.life += dt;
      if (r.life >= r.maxLife) {
        this.rings.splice(i, 1);
        continue;
      }
      const p = r.life / r.maxLife;
      const radius = r.r + (r.maxR - r.r) * p;
      ctx.save();
      ctx.globalAlpha = 1 - p;
      ctx.strokeStyle = r.color;
      ctx.lineWidth = 3 * (1 - p * 0.6);
      ctx.beginPath();
      ctx.arc(r.x, r.y, radius, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // Branching plasma lightning arcs
    for (let i = this.bolts.length - 1; i >= 0; i--) {
      const b = this.bolts[i];
      b.life += dt;
      if (b.life >= b.maxLife) {
        this.bolts.splice(i, 1);
        continue;
      }
      const alpha = 1 - b.life / b.maxLife;
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.strokeStyle = b.color;
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      b.points.forEach((pt, idx) => (idx === 0 ? ctx.moveTo(pt.x, pt.y) : ctx.lineTo(pt.x, pt.y)));
      ctx.stroke();
      ctx.restore();
    }

    // Metallic sparks with gravity
    for (let i = this.sparks.length - 1; i >= 0; i--) {
      const s = this.sparks[i];
      s.life += dt;
      if (s.life >= s.maxLife) {
        this.sparks.splice(i, 1);
        continue;
      }
      s.vy += 540 * dt;
      s.vx *= 0.98;
      s.x += s.vx * dt;
      s.y += s.vy * dt;

      const alpha = 1 - s.life / s.maxLife;
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.fillStyle = s.color;
      ctx.fillRect(s.x - s.size * 0.5, s.y - s.size * 0.5, s.size, s.size);
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(s.x - 1, s.y - 1, 2, 2);
      ctx.restore();
    }
  }
}
