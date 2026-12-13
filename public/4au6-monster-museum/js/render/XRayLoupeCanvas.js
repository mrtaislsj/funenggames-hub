// Monster Museum: Fossil Restorers -- X-Ray Curator's Loupe & Glowing Grammar Rune Canvas
// Overlays the Study Scroll sentence tokens and connects structural grammar parts with animated runes.
// Zero SVGs, zero external images, strictly printable ASCII.

export class XRayLoupeCanvas {
  constructor(canvas, scrollContainer) {
    this.canvas = canvas;
    this.container = scrollContainer;
    this.ctx = canvas.getContext("2d");

    this.active = false;
    this.reducedMotion = false;
    this.links = [];
    this.isCorrect = true;
    this.animProgress = 0;
    this.loupeTime = 0;
    this.rafId = null;
    this.lastFrame = 0;

    this._onResize = () => this.syncSize();
    window.addEventListener("resize", this._onResize);
    this.syncSize();
  }

  setReducedMotion(val) {
    this.reducedMotion = Boolean(val);
  }

  syncSize() {
    if (!this.canvas || !this.container) return;
    const rect = this.container.getBoundingClientRect();
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const w = Math.max(100, Math.floor(rect.width));
    const h = Math.max(60, Math.floor(rect.height));
    if (this.canvas.width !== Math.floor(w * dpr) || this.canvas.height !== Math.floor(h * dpr)) {
      this.canvas.width = Math.floor(w * dpr);
      this.canvas.height = Math.floor(h * dpr);
    }
    this.cssWidth = w;
    this.cssHeight = h;
    this.dpr = dpr;
  }

  clear() {
    this.active = false;
    this.links = [];
    this.animProgress = 0;
    if (this.rafId) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    if (this.ctx) {
      this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
    }
  }

  activate(runeLinks = [], isCorrect = true) {
    this.syncSize();
    this.links = Array.isArray(runeLinks) ? runeLinks : [];
    this.isCorrect = Boolean(isCorrect);
    this.active = true;
    this.animProgress = this.reducedMotion ? 1 : 0;
    this.loupeTime = 0;
    this.lastFrame = performance.now();

    if (!this.rafId) {
      const step = (now) => {
        if (!this.active) {
          this.rafId = null;
          return;
        }
        const dt = Math.min(0.05, Math.max(0.001, (now - this.lastFrame) / 1000));
        this.lastFrame = now;
        this.loupeTime += dt;
        if (this.animProgress < 1) {
          this.animProgress = Math.min(1, this.animProgress + dt / 0.65);
        }
        this.draw();
        this.rafId = requestAnimationFrame(step);
      };
      this.rafId = requestAnimationFrame(step);
    } else {
      this.draw();
    }
  }

  _getTokenCenter(tokenId) {
    if (!this.container) return null;
    const el = this.container.querySelector(`[data-token-id="${tokenId}"]`);
    if (!el) return null;
    const cRect = this.container.getBoundingClientRect();
    const eRect = el.getBoundingClientRect();
    return {
      x: eRect.left - cRect.left + eRect.width * 0.5,
      y: eRect.top - cRect.top + eRect.height * 0.5,
      top: eRect.top - cRect.top,
      bottom: eRect.bottom - cRect.top,
      width: eRect.width
    };
  }

  draw() {
    const ctx = this.ctx;
    if (!ctx) return;
    this.syncSize();
    const w = this.cssWidth || 600;
    const h = this.cssHeight || 110;
    const dpr = this.dpr || 1;

    ctx.save();
    ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
    ctx.scale(dpr, dpr);

    if (!this.active) {
      ctx.restore();
      return;
    }

    let lastTargetPt = { x: w * 0.5, y: h * 0.5 };

    // Draw structural grammar rune arcs
    this.links.forEach((link, idx) => {
      const a = this._getTokenCenter(link.fromId);
      const b = this._getTokenCenter(link.toId);
      if (!a || !b) return;
      lastTargetPt = b;

      const arcColor = link.color || "#5ef2ff";
      const dir = idx % 2 === 0 ? -1 : 1;
      const startY = dir < 0 ? a.top + 2 : a.bottom - 2;
      const endY = dir < 0 ? b.top + 2 : b.bottom - 2;
      const midX = (a.x + b.x) * 0.5;
      const arch = Math.min(34, Math.max(18, Math.abs(b.x - a.x) * 0.16));
      const ctrlY = dir < 0 ? Math.min(startY, endY) - arch : Math.max(startY, endY) + arch;

      // Glowing outer arc
      ctx.save();
      ctx.strokeStyle = arcColor;
      ctx.globalAlpha = 0.35 + 0.25 * Math.sin(this.loupeTime * 4 + idx);
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(a.x, startY);
      ctx.quadraticCurveTo(midX, ctrlY, b.x, endY);
      ctx.stroke();

      // Core rune beam
      ctx.globalAlpha = 0.95;
      ctx.lineWidth = 2;
      ctx.setLineDash([5, 4]);
      ctx.lineDashOffset = this.reducedMotion ? 0 : -this.loupeTime * 28;
      ctx.beginPath();
      ctx.moveTo(a.x, startY);
      ctx.quadraticCurveTo(midX, ctrlY, b.x, endY);
      ctx.stroke();
      ctx.setLineDash([]);

      // Traveling rune orb
      const u = this.reducedMotion ? 0.5 : (this.loupeTime * 0.85 + idx * 0.3) % 1;
      const inv = 1 - u;
      const px = inv * inv * a.x + 2 * inv * u * midX + u * u * b.x;
      const py = inv * inv * startY + 2 * inv * u * ctrlY + u * u * endY;
      ctx.fillStyle = "#ffffff";
      ctx.beginPath();
      ctx.arc(px, py, 3.5, 0, Math.PI * 2);
      ctx.fill();

      // Diamond rune anchors
      this._drawDiamond(ctx, a.x, startY, 4.5, arcColor);
      this._drawDiamond(ctx, b.x, endY, 4.5, arcColor);

      // Compact rule label pill near arc apex
      if (link.label) {
        ctx.font = "bold 9px Courier New, monospace";
        const tw = ctx.measureText(link.label).width;
        const lx = Math.max(tw / 2 + 8, Math.min(w - tw / 2 - 8, midX));
        const ly = dir < 0 ? Math.max(10, (startY + ctrlY) * 0.5 - 3) : Math.min(h - 10, (startY + ctrlY) * 0.5 + 7);
        ctx.fillStyle = "rgba(18, 12, 10, 0.9)";
        ctx.fillRect(lx - tw / 2 - 5, ly - 7, tw + 10, 13);
        ctx.strokeStyle = arcColor;
        ctx.lineWidth = 1;
        ctx.strokeRect(lx - tw / 2 - 5, ly - 7, tw + 10, 13);
        ctx.fillStyle = arcColor;
        ctx.textAlign = "center";
        ctx.fillText(link.label, lx, ly + 2);
      }
      ctx.restore();
    });

    // Draw sweeping Brass X-Ray Curator's Loupe
    const sweepT = this.animProgress;
    const loupeX = sweepT < 1
      ? 36 + (lastTargetPt.x - 36) * (1 - Math.pow(1 - sweepT, 3))
      : lastTargetPt.x;
    const loupeY = lastTargetPt.y + (this.reducedMotion ? 0 : Math.sin(this.loupeTime * 2.2) * 2);
    this._drawLoupe(ctx, loupeX, loupeY);

    ctx.restore();
  }

  _drawDiamond(ctx, x, y, r, color) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(x, y - r);
    ctx.lineTo(x + r, y);
    ctx.lineTo(x, y + r);
    ctx.lineTo(x - r, y);
    ctx.closePath();
    ctx.fill();
  }

  _drawLoupe(ctx, x, y) {
    const r = 28;
    const lensCol = this.isCorrect ? "rgba(94, 242, 255, 0.22)" : "rgba(255, 138, 158, 0.22)";
    const gridCol = this.isCorrect ? "rgba(94, 242, 255, 0.55)" : "rgba(255, 138, 158, 0.55)";

    ctx.save();
    // Brass handle
    ctx.strokeStyle = "#8a5a26";
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.moveTo(x + r * 0.72, y + r * 0.72);
    ctx.lineTo(x + r * 1.45, y + r * 1.45);
    ctx.stroke();

    // X-Ray glass lens fill
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fillStyle = lensCol;
    ctx.fill();
    ctx.clip();

    // Scanline grid inside lens
    ctx.strokeStyle = gridCol;
    ctx.lineWidth = 1;
    const scanOffset = this.reducedMotion ? 0 : (this.loupeTime * 24) % 8;
    for (let gy = y - r + scanOffset; gy <= y + r; gy += 8) {
      ctx.beginPath();
      ctx.moveTo(x - r, gy);
      ctx.lineTo(x + r, gy);
      ctx.stroke();
    }
    // Crosshair
    ctx.beginPath();
    ctx.moveTo(x - 8, y);
    ctx.lineTo(x + 8, y);
    ctx.moveTo(x, y - 8);
    ctx.lineTo(x, y + 8);
    ctx.stroke();
    ctx.restore();

    // Outer hammered brass bezel
    ctx.strokeStyle = "#d4a24c";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = "#fff2ba";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(x, y, r - 2, -Math.PI * 0.85, -Math.PI * 0.35);
    ctx.stroke();
  }

  destroy() {
    this.clear();
    window.removeEventListener("resize", this._onResize);
  }
}
