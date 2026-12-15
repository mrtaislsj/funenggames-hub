// VaultBgCanvas.js - 60fps 32-Bit Espionage Vault Chamber, Blast-Door Gear & Volumetric Alarm Lights
// Strict Zero-SVG, Zero-Emoji module

export class VaultBgCanvas {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas ? canvas.getContext("2d") : null;
    this.width = 0;
    this.height = 0;
    this.time = 0;
    this.alertLevel = "normal";
    this.clockMultiplier = 1;
    this.reducedMotion = false;

    this.motes = Array.from({ length: 42 }, (_, i) => ({
      x: ((i * 97) % 100) / 100,
      y: ((i * 53) % 100) / 100,
      vx: (((i % 7) - 3) * 0.004),
      vy: -0.006 - (i % 5) * 0.003,
      size: 1.5 + (i % 3),
      phase: i * 0.7
    }));

    this.handleResize = this.resize.bind(this);
    if (typeof window !== "undefined") {
      window.addEventListener("resize", this.handleResize);
      this.resize();
    }
  }

  setTelemetry({ alertLevel = "normal", clockMultiplier = 1, reducedMotion = false } = {}) {
    this.alertLevel = alertLevel;
    this.clockMultiplier = clockMultiplier;
    this.reducedMotion = Boolean(reducedMotion);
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

  render(dt = 0.016) {
    const ctx = this.ctx;
    if (!ctx || !this.width || !this.height) return;

    const speedScale = this.reducedMotion ? 0.15 : 1;
    this.time += dt * speedScale * (0.7 + Math.min(8, this.clockMultiplier) * 0.35);

    const w = this.width;
    const h = this.height;

    // 1. Deep titanium vault gradient
    const bgGrad = ctx.createLinearGradient(0, 0, 0, h);
    if (this.alertLevel === "critical") {
      bgGrad.addColorStop(0, "#14070c");
      bgGrad.addColorStop(0.5, "#0b101d");
      bgGrad.addColorStop(1, "#05070e");
    } else if (this.alertLevel === "warning") {
      bgGrad.addColorStop(0, "#120e08");
      bgGrad.addColorStop(0.5, "#0a111e");
      bgGrad.addColorStop(1, "#05080f");
    } else {
      bgGrad.addColorStop(0, "#07111e");
      bgGrad.addColorStop(0.55, "#091423");
      bgGrad.addColorStop(1, "#040811");
    }
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, w, h);

    // 2. Perspective tactical floor grid
    const horizonY = h * 0.64;
    ctx.save();
    ctx.strokeStyle =
      this.alertLevel === "critical"
        ? "rgba(239, 68, 68, 0.14)"
        : this.alertLevel === "warning"
          ? "rgba(245, 158, 11, 0.12)"
          : "rgba(56, 189, 248, 0.11)";
    ctx.lineWidth = 1;

    for (let i = 0; i <= 10; i++) {
      const t = i / 10;
      const y = horizonY + Math.pow(t, 1.65) * (h - horizonY);
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
      ctx.stroke();
    }

    const centerX = w * 0.5;
    for (let i = -8; i <= 8; i++) {
      ctx.beginPath();
      ctx.moveTo(centerX + i * (w * 0.045), horizonY);
      ctx.lineTo(centerX + i * (w * 0.16), h);
      ctx.stroke();
    }
    ctx.restore();

    // 3. Giant vault blast-door wheel silhouette in deep background
    const wheelR = Math.min(w, h) * 0.34;
    const wheelX = w * 0.5;
    const wheelY = h * 0.44;
    ctx.save();
    ctx.translate(wheelX, wheelY);
    ctx.rotate(this.time * 0.08);
    ctx.strokeStyle = "rgba(100, 116, 139, 0.12)";
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.arc(0, 0, wheelR, 0, Math.PI * 2);
    ctx.stroke();

    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(0, 0, wheelR * 0.74, 0, Math.PI * 2);
    ctx.stroke();

    for (let s = 0; s < 8; s++) {
      const ang = (s * Math.PI) / 4;
      ctx.beginPath();
      ctx.moveTo(Math.cos(ang) * (wheelR * 0.22), Math.sin(ang) * (wheelR * 0.22));
      ctx.lineTo(Math.cos(ang) * wheelR, Math.sin(ang) * wheelR);
      ctx.stroke();
    }
    ctx.restore();

    // 4. Volumetric rotating searchlights / klaxon cones
    this.drawAlarmBeams(ctx, w, h);

    // 5. Riveted steel side pillars
    const pillarW = Math.max(20, Math.min(44, w * 0.032));
    ctx.fillStyle = "rgba(15, 23, 42, 0.72)";
    ctx.fillRect(0, 0, pillarW, h);
    ctx.fillRect(w - pillarW, 0, pillarW, h);
    ctx.fillStyle = "rgba(148, 163, 184, 0.18)";
    for (let y = 24; y < h; y += 38) {
      ctx.fillRect(8, y, 4, 4);
      ctx.fillRect(w - 12, y, 4, 4);
    }

    // 6. Atmospheric dust motes
    const moteColor =
      this.alertLevel === "critical"
        ? "252, 165, 165"
        : this.alertLevel === "warning"
          ? "253, 224, 71"
          : "125, 211, 252";

    for (const m of this.motes) {
      if (!this.reducedMotion) {
        m.x = (m.x + m.vx * dt + 1) % 1;
        m.y = (m.y + m.vy * dt + 1) % 1;
      }
      const alpha = 0.18 + 0.2 * Math.sin(this.time * 1.6 + m.phase);
      ctx.fillStyle = `rgba(${moteColor}, ${alpha.toFixed(3)})`;
      ctx.fillRect(Math.round(m.x * w), Math.round(m.y * h), m.size, m.size);
    }
  }

  drawAlarmBeams(ctx, w, h) {
    let beamRgb = "16, 185, 129";
    let baseAlpha = 0.065;
    if (this.alertLevel === "critical") {
      beamRgb = "239, 68, 68";
      baseAlpha = this.reducedMotion ? 0.08 : 0.11 + 0.05 * Math.sin(this.time * 5.5);
    } else if (this.alertLevel === "warning") {
      beamRgb = "245, 158, 11";
      baseAlpha = 0.09;
    }

    const origins = [
      { x: w * 0.14, y: 0, phase: 0 },
      { x: w * 0.86, y: 0, phase: Math.PI }
    ];

    for (const o of origins) {
      const sweep = Math.sin(this.time * 0.9 + o.phase) * 0.55;
      const spread = 0.24;
      const len = Math.max(w, h) * 1.1;

      ctx.save();
      const grad = ctx.createRadialGradient(o.x, o.y, 10, o.x, o.y, len * 0.85);
      grad.addColorStop(0, `rgba(${beamRgb}, ${(baseAlpha * 1.8).toFixed(3)})`);
      grad.addColorStop(1, `rgba(${beamRgb}, 0)`);
      ctx.fillStyle = grad;

      ctx.beginPath();
      ctx.moveTo(o.x, o.y);
      ctx.lineTo(o.x + Math.sin(sweep - spread) * len, o.y + Math.cos(sweep - spread) * len);
      ctx.lineTo(o.x + Math.sin(sweep + spread) * len, o.y + Math.cos(sweep + spread) * len);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
  }
}
