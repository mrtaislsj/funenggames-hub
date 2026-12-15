// VfxEngine.js - 60fps Bioluminescent Sonar Tether Beams, Rivet Shatter Particles, Shockwaves & Cut-Ins
// Strict Zero-SVG, Zero-Emoji module

export class VfxEngine {
  constructor({ threadCanvas, vfxCanvas, cutInEl, toastEl, shellEl }) {
    this.threadCanvas = threadCanvas;
    this.threadCtx = threadCanvas ? threadCanvas.getContext("2d") : null;
    this.vfxCanvas = vfxCanvas;
    this.vfxCtx = vfxCanvas ? vfxCanvas.getContext("2d") : null;
    this.cutInEl = cutInEl;
    this.toastEl = toastEl;
    this.shellEl = shellEl;

    this.tethers = [];
    this.particles = [];
    this.shockwaves = [];
    this.reducedMotion = false;
    this.cutInTimer = null;
    this.toastTimer = null;
    this.running = false;

    if (typeof window !== "undefined") {
      this._onResize = () => this.resize();
      window.addEventListener("resize", this._onResize);
      this.resize();
    }
  }

  resize() {
    if (typeof window === "undefined") return;
    const w = window.innerWidth;
    const h = window.innerHeight;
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

  start() {
    if (this.running) return;
    this.running = true;
    let last = performance.now();
    const tick = (now) => {
      if (!this.running) return;
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      this._renderStep(dt, now / 1000);
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }

  fireSonarTether(fromEl, toEl, color = "#22d3ee") {
    if (!fromEl || !toEl) return;
    const a = fromEl.getBoundingClientRect();
    const b = toEl.getBoundingClientRect();
    const x1 = a.left + a.width * 0.65;
    const y1 = a.top + a.height * 0.5;
    const x2 = b.left + Math.min(90, b.width * 0.25);
    const y2 = b.top + Math.min(70, b.height * 0.35);

    this.tethers.push({
      x1,
      y1,
      x2,
      y2,
      color,
      life: 1.05,
      maxLife: 1.05
    });
    this.burstParticles(x1, y1, color, 20);
    this.burstParticles(x2, y2, "#fbbf24", 26);
    this.fireShockwave(x2, y2, color);
  }

  fireShockwave(x, y, color = "#67e8f9", maxRadius = 150) {
    if (this.reducedMotion) return;
    this.shockwaves.push({ x, y, color, radius: 10, maxRadius, life: 0.55, maxLife: 0.55 });
  }

  burstParticles(x, y, color = "#22d3ee", count = 24) {
    const actual = this.reducedMotion ? Math.min(6, count) : count;
    for (let i = 0; i < actual; i += 1) {
      const ang = (Math.PI * 2 * i) / actual + (Math.random() - 0.5) * 0.4;
      const spd = 70 + Math.random() * 210;
      this.particles.push({
        x,
        y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 35,
        size: 3 + (i % 3) * 2,
        color: i % 4 === 0 ? "#fef08a" : color,
        life: 0.45 + Math.random() * 0.45
      });
    }
  }

  shake(intensity = 8, durationMs = 260) {
    if (this.reducedMotion || !this.shellEl) return;
    const start = performance.now();
    const step = (now) => {
      const t = (now - start) / durationMs;
      if (t >= 1) {
        this.shellEl.style.transform = "";
        return;
      }
      const damp = 1 - t;
      const dx = Math.round((Math.random() - 0.5) * 2 * intensity * damp);
      const dy = Math.round((Math.random() - 0.5) * 2 * intensity * damp);
      this.shellEl.style.transform = `translate3d(${dx}px, ${dy}px, 0)`;
      requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }

  fireCutIn(headline, subline = "", theme = "cyan", durationMs = 1250) {
    if (!this.cutInEl) return;
    const hEl = this.cutInEl.querySelector(".cutin-headline");
    const sEl = this.cutInEl.querySelector(".cutin-sub");
    if (hEl) hEl.textContent = headline;
    if (sEl) sEl.textContent = subline;
    this.cutInEl.dataset.theme = theme;
    this.cutInEl.classList.add("active");
    if (this.cutInTimer) clearTimeout(this.cutInTimer);
    this.cutInTimer = setTimeout(() => {
      this.cutInEl.classList.remove("active");
    }, durationMs);
  }

  showCommsToast(title, body, tone = "info", durationMs = 4000) {
    if (!this.toastEl) return;
    this.toastEl.textContent = "";
    this.toastEl.dataset.tone = tone;
    const t = document.createElement("div");
    t.className = "comms-toast-title";
    t.textContent = title;
    const b = document.createElement("div");
    b.className = "comms-toast-body";
    b.textContent = body;
    this.toastEl.append(t, b);
    this.toastEl.classList.remove("hidden");
    if (this.toastTimer) clearTimeout(this.toastTimer);
    this.toastTimer = setTimeout(() => {
      this.toastEl.classList.add("hidden");
    }, durationMs);
  }

  _renderStep(dt, timeSec) {
    if (this.threadCtx && this.threadCanvas) {
      const ctx = this.threadCtx;
      ctx.clearRect(0, 0, this.threadCanvas.width, this.threadCanvas.height);

      for (let i = this.tethers.length - 1; i >= 0; i -= 1) {
        const t = this.tethers[i];
        t.life -= dt;
        if (t.life <= 0) {
          this.tethers.splice(i, 1);
          continue;
        }
        const alpha = Math.min(1, t.life / t.maxLife);
        const midX = (t.x1 + t.x2) * 0.5;
        const midY = Math.min(t.y1, t.y2) - 44;

        // Outer bioluminescent aura curve
        ctx.save();
        ctx.globalAlpha = alpha * 0.55;
        ctx.strokeStyle = t.color;
        ctx.lineWidth = 8;
        ctx.beginPath();
        ctx.moveTo(t.x1, t.y1);
        ctx.quadraticCurveTo(midX, midY, t.x2, t.y2);
        ctx.stroke();

        // Crackling core electric filament
        ctx.globalAlpha = alpha;
        ctx.strokeStyle = "#fef08a";
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        const segs = 12;
        for (let s = 0; s <= segs; s += 1) {
          const u = s / segs;
          const inv = 1 - u;
          let px = inv * inv * t.x1 + 2 * inv * u * midX + u * u * t.x2;
          let py = inv * inv * t.y1 + 2 * inv * u * midY + u * u * t.y2;
          if (s > 0 && s < segs && !this.reducedMotion) {
            py += Math.sin(timeSec * 36 + s * 2.1) * 5;
          }
          if (s === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.stroke();
        ctx.restore();
      }
    }

    if (this.vfxCtx && this.vfxCanvas) {
      const ctx = this.vfxCtx;
      ctx.imageSmoothingEnabled = false;
      ctx.clearRect(0, 0, this.vfxCanvas.width, this.vfxCanvas.height);

      for (let i = this.shockwaves.length - 1; i >= 0; i -= 1) {
        const sw = this.shockwaves[i];
        sw.life -= dt;
        if (sw.life <= 0) {
          this.shockwaves.splice(i, 1);
          continue;
        }
        const prog = 1 - sw.life / sw.maxLife;
        const rad = 10 + prog * sw.maxRadius;
        ctx.save();
        ctx.globalAlpha = (1 - prog) * 0.75;
        ctx.strokeStyle = sw.color;
        ctx.lineWidth = 4 * (1 - prog) + 1;
        ctx.beginPath();
        ctx.arc(sw.x, sw.y, rad, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      for (let i = this.particles.length - 1; i >= 0; i -= 1) {
        const p = this.particles[i];
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vy += 290 * dt;
        p.life -= dt;
        if (p.life <= 0) {
          this.particles.splice(i, 1);
          continue;
        }
        ctx.fillStyle = p.color;
        ctx.fillRect(Math.round(p.x), Math.round(p.y), p.size, p.size);
      }
    }
  }
}
