// VfxEngine.js - Full-Viewport Tactical Pass-Line Laser, 32-Bit Confetti/Spark Particles, Cut-Ins & Screen Shake
// Strict Zero-SVG, Zero-Emoji module

export class VfxEngine {
  constructor({ threadCanvas, vfxCanvas, cutInEl, toastEl, shellEl }) {
    this.threadCanvas = threadCanvas;
    this.vfxCanvas = vfxCanvas;
    this.cutInEl = cutInEl;
    this.toastEl = toastEl;
    this.shellEl = shellEl;

    this.reducedMotion = false;
    this.running = false;
    this.rafId = null;

    this.threads = [];
    this.particles = [];
    this.cutInTimer = null;
    this.toastTimer = null;

    this._handleResize = this._handleResize.bind(this);
    if (typeof window !== "undefined") {
      window.addEventListener("resize", this._handleResize);
      this._handleResize();
    }
  }

  _handleResize() {
    if (typeof window === "undefined") return;
    const W = Math.max(320, window.innerWidth);
    const H = Math.max(320, window.innerHeight);
    if (this.threadCanvas) {
      this.threadCanvas.width = W;
      this.threadCanvas.height = H;
    }
    if (this.vfxCanvas) {
      this.vfxCanvas.width = W;
      this.vfxCanvas.height = H;
    }
  }

  setReducedMotion(flag) {
    this.reducedMotion = Boolean(flag);
  }

  start() {
    if (this.running) return;
    this.running = true;
    const loop = () => {
      if (!this.running) return;
      this._drawThreads();
      this._drawParticles();
      this.rafId = requestAnimationFrame(loop);
    };
    this.rafId = requestAnimationFrame(loop);
  }

  stop() {
    this.running = false;
    if (this.rafId) cancelAnimationFrame(this.rafId);
  }

  fireEvidencePassBeam(fromEl, toEl, color = "#00f0ff") {
    if (!fromEl || !toEl) return;
    const r1 = fromEl.getBoundingClientRect();
    const r2 = toEl.getBoundingClientRect();
    const x1 = r1.left + r1.width * 0.65;
    const y1 = r1.top + r1.height * 0.5;
    const x2 = r2.left + r2.width * 0.25;
    const y2 = r2.top + 38;

    this.threads.push({
      x1,
      y1,
      x2,
      y2,
      color,
      life: 44,
      maxLife: 44
    });

    this.spawnBurst(x1, y1, color, 16);
    this.spawnBurst(x2, y2, "#fde047", 22);
  }

  spawnBurst(x, y, primaryColor = "#fde047", count = 20) {
    if (this.reducedMotion) return;
    for (let i = 0; i < count; i += 1) {
      const ang = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.35;
      const spd = 1.8 + Math.random() * 4.2;
      this.particles.push({
        x,
        y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 1.1,
        size: i % 3 === 0 ? 5 : 3,
        color: i % 2 === 0 ? primaryColor : "#ffffff",
        life: 30 + Math.floor(Math.random() * 18)
      });
    }
  }

  shake(intensity = 8, durationMs = 260) {
    if (this.reducedMotion || !this.shellEl) return;
    this.shellEl.classList.remove("stadium-shake");
    void this.shellEl.offsetWidth;
    this.shellEl.style.setProperty("--shake-px", `${intensity}px`);
    this.shellEl.classList.add("stadium-shake");
    setTimeout(() => {
      this.shellEl?.classList.remove("stadium-shake");
    }, durationMs);
  }

  fireCutIn(headline, sub, theme = "cyan", durationMs = 1350) {
    if (!this.cutInEl) return;
    const hEl = this.cutInEl.querySelector(".cutin-headline");
    const sEl = this.cutInEl.querySelector(".cutin-sub");
    if (hEl) hEl.textContent = headline;
    if (sEl) sEl.textContent = sub;
    this.cutInEl.dataset.theme = theme;
    this.cutInEl.classList.add("active");

    if (this.cutInTimer) clearTimeout(this.cutInTimer);
    this.cutInTimer = setTimeout(() => {
      this.cutInEl.classList.remove("active");
    }, durationMs);
  }

  showToast(title, body, tone = "info", durationMs = 3400) {
    if (!this.toastEl) return;
    this.toastEl.dataset.tone = tone;
    this.toastEl.innerHTML = `
      <div class="toast-title">${title}</div>
      <div class="toast-body">${body}</div>
    `;
    this.toastEl.classList.remove("hidden");

    if (this.toastTimer) clearTimeout(this.toastTimer);
    this.toastTimer = setTimeout(() => {
      this.toastEl.classList.add("hidden");
    }, durationMs);
  }

  _drawThreads() {
    const c = this.threadCanvas;
    if (!c) return;
    const ctx = c.getContext("2d");
    if (!ctx) return;
    ctx.clearRect(0, 0, c.width, c.height);

    for (let i = this.threads.length - 1; i >= 0; i -= 1) {
      const t = this.threads[i];
      t.life -= 1;
      if (t.life <= 0) {
        this.threads.splice(i, 1);
        continue;
      }

      const alpha = t.life / t.maxLife;
      const midX = (t.x1 + t.x2) / 2;
      const midY = Math.min(t.y1, t.y2) - 48;

      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.strokeStyle = t.color;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(t.x1, t.y1);
      ctx.quadraticCurveTo(midX, midY, t.x2, t.y2);
      ctx.stroke();

      ctx.strokeStyle = "#fde047";
      ctx.lineWidth = 2;
      ctx.setLineDash([8, 6]);
      ctx.beginPath();
      ctx.moveTo(t.x1, t.y1);
      ctx.quadraticCurveTo(midX, midY, t.x2, t.y2);
      ctx.stroke();
      ctx.restore();
    }
  }

  _drawParticles() {
    const c = this.vfxCanvas;
    if (!c) return;
    const ctx = c.getContext("2d");
    if (!ctx) return;
    ctx.clearRect(0, 0, c.width, c.height);

    for (let i = this.particles.length - 1; i >= 0; i -= 1) {
      const p = this.particles[i];
      p.x += p.vx;
      p.y += p.vy;
      p.vy += 0.14;
      p.life -= 1;
      if (p.life <= 0) {
        this.particles.splice(i, 1);
        continue;
      }
      ctx.fillStyle = p.color;
      ctx.fillRect(Math.round(p.x), Math.round(p.y), p.size, p.size);
    }
  }
}
