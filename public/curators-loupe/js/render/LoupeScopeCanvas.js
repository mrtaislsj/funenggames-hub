// LoupeScopeCanvas.js - 32-Bit Circular Optical Jeweler's Loupe Scope with UV/X-Ray/Calibration Shaders
// Strict Zero-SVG, Zero-Emoji module

export class LoupeScopeCanvas {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas ? canvas.getContext("2d") : null;
    this.mode = "normal"; // normal | uv | xray | cooldown | locked
    this.lockPulse = 0;
  }

  setMode(mode) {
    if (this.mode !== mode && mode === "locked") {
      this.lockPulse = 1;
    }
    this.mode = mode;
  }

  triggerLockPulse() {
    this.lockPulse = 1;
  }

  render(tSec = 0) {
    const ctx = this.ctx;
    const c = this.canvas;
    if (!ctx || !c) return;

    const w = c.width;
    const h = c.height;
    const cx = w * 0.5;
    const cy = h * 0.5;
    const outerR = Math.min(w, h) * 0.47;
    const lensR = outerR - 14;

    if (this.lockPulse > 0) {
      this.lockPulse = Math.max(0, this.lockPulse - 0.025);
    }

    ctx.clearRect(0, 0, w, h);

    const jitterX = this.mode === "cooldown" ? Math.sin(tSec * 44) * 2.6 : 0;
    const jitterY = this.mode === "cooldown" ? Math.cos(tSec * 39) * 2.2 : 0;

    ctx.save();
    ctx.translate(jitterX, jitterY);

    // 1. Interior Optical Glass Backdrop
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, lensR, 0, Math.PI * 2);
    ctx.clip();

    const grad = ctx.createRadialGradient(cx - 12, cy - 14, 6, cx, cy, lensR);
    if (this.mode === "uv") {
      grad.addColorStop(0, "#4c1d95");
      grad.addColorStop(0.65, "#2e1065");
      grad.addColorStop(1, "#120428");
    } else if (this.mode === "xray") {
      grad.addColorStop(0, "#0e7490");
      grad.addColorStop(0.65, "#083344");
      grad.addColorStop(1, "#031620");
    } else if (this.mode === "cooldown") {
      grad.addColorStop(0, "#881337");
      grad.addColorStop(0.7, "#3f0718");
      grad.addColorStop(1, "#180309");
    } else if (this.mode === "locked") {
      grad.addColorStop(0, "#065f46");
      grad.addColorStop(0.68, "#052e22");
      grad.addColorStop(1, "#021610");
    } else {
      grad.addColorStop(0, "#3b2310");
      grad.addColorStop(0.68, "#1f1108");
      grad.addColorStop(1, "#0c0603");
    }
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    // Magnified parchment weave & micro-ink fibers scrolling gently
    const weaveOffset = (tSec * 14) % 12;
    ctx.strokeStyle =
      this.mode === "uv"
        ? "rgba(216, 180, 254, 0.2)"
        : this.mode === "xray"
          ? "rgba(103, 232, 249, 0.24)"
          : "rgba(247, 213, 116, 0.14)";
    ctx.lineWidth = 1;
    for (let x = -12; x < w + 12; x += 12) {
      ctx.beginPath();
      ctx.moveTo(x + weaveOffset, 0);
      ctx.lineTo(x + weaveOffset, h);
      ctx.stroke();
    }
    for (let y = -12; y < h + 12; y += 12) {
      ctx.beginPath();
      ctx.moveTo(0, y + weaveOffset * 0.6);
      ctx.lineTo(w, y + weaveOffset * 0.6);
      ctx.stroke();
    }

    // Simulated magnified calligraphic ink strokes or clockwork gear teeth inside lens
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(Math.sin(tSec * 0.7) * 0.14);
    ctx.strokeStyle =
      this.mode === "uv"
        ? "#e9d5ff"
        : this.mode === "xray"
          ? "#67e8f9"
          : this.mode === "cooldown"
            ? "#fda4af"
            : this.mode === "locked"
              ? "#6ee7b7"
              : "#fde68a";
    ctx.lineWidth = 2;

    // Inner precision vernier circle
    ctx.beginPath();
    ctx.arc(0, 0, lensR * 0.56, 0, Math.PI * 2);
    ctx.stroke();

    // Rotating optical tick marks
    const tickRot = this.mode === "cooldown" ? tSec * 4.2 : tSec * 0.55;
    for (let i = 0; i < 16; i += 1) {
      const a = tickRot + (i * Math.PI * 2) / 16;
      const r1 = lensR * 0.64;
      const r2 = i % 4 === 0 ? lensR * 0.78 : lensR * 0.71;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * r1, Math.sin(a) * r1);
      ctx.lineTo(Math.cos(a) * r2, Math.sin(a) * r2);
      ctx.stroke();
    }
    ctx.restore();

    // Active spectral scanline inside lens
    const scanY = cy + Math.sin(tSec * 2.6) * (lensR * 0.72);
    ctx.fillStyle =
      this.mode === "uv"
        ? "rgba(192, 132, 252, 0.34)"
        : this.mode === "xray"
          ? "rgba(34, 211, 238, 0.36)"
          : this.mode === "cooldown"
            ? "rgba(251, 113, 133, 0.42)"
            : "rgba(253, 224, 71, 0.22)";
    ctx.fillRect(cx - lensR, scanY - 2, lensR * 2, 4);

    // Center lock-on brackets
    const bracketSpread = 16 - this.lockPulse * 5 + (this.mode === "cooldown" ? 6 : 0);
    ctx.strokeStyle = this.mode === "locked" ? "#6ee7b7" : "#fef08a";
    ctx.lineWidth = 2;
    const corners = [
      [-1, -1],
      [1, -1],
      [-1, 1],
      [1, 1]
    ];
    for (const [sx, sy] of corners) {
      const bx = cx + sx * bracketSpread;
      const by = cy + sy * bracketSpread;
      ctx.beginPath();
      ctx.moveTo(bx, by - sy * 7);
      ctx.lineTo(bx, by);
      ctx.lineTo(bx - sx * 7, by);
      ctx.stroke();
    }

    // Chromatic glass specular highlight arc
    ctx.strokeStyle = "rgba(255, 255, 255, 0.32)";
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(cx, cy, lensR - 9, -Math.PI * 0.78, -Math.PI * 0.38);
    ctx.stroke();

    ctx.restore();

    // 2. Bevelled 32-Bit Brass Outer Bezel & Ruby Bearings
    const bezelGrad = ctx.createLinearGradient(0, 0, w, h);
    bezelGrad.addColorStop(0, "#fef08a");
    bezelGrad.addColorStop(0.35, "#d9a438");
    bezelGrad.addColorStop(0.7, "#78490a");
    bezelGrad.addColorStop(1, "#f59e0b");

    ctx.strokeStyle = bezelGrad;
    ctx.lineWidth = 12;
    ctx.beginPath();
    ctx.arc(cx, cy, outerR - 6, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = "#422006";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(cx, cy, outerR, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(cx, cy, lensR, 0, Math.PI * 2);
    ctx.stroke();

    // 12 Brass rivets + 4 cardinal ruby jewel bearings
    for (let i = 0; i < 12; i += 1) {
      const a = (i * Math.PI * 2) / 12;
      const rx = cx + Math.cos(a) * (outerR - 6);
      const ry = cy + Math.sin(a) * (outerR - 6);
      const isCardinal = i % 3 === 0;
      ctx.fillStyle = isCardinal ? "#e11d48" : "#fef9c3";
      ctx.beginPath();
      ctx.arc(rx, ry, isCardinal ? 3.2 : 1.9, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }
}
