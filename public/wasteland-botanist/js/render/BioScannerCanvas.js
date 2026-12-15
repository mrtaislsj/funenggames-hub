// BioScannerCanvas.js - 32-Bit Circular Soil Bio-Scanner & Heirloom Resonance Scope
// Strict Zero-SVG, Zero-Emoji module

export class BioScannerCanvas {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas ? canvas.getContext("2d") : null;
    this.soilVitality = 100;
    this.freshwater = 100;
    this.contaminationActive = false;
    this.heirloomActive = false;
    this.restoredCount = 0;
    this.reducedMotion = false;
  }

  syncState(snapshot) {
    if (!snapshot) return;
    this.soilVitality = snapshot.soilVitality ?? 100;
    this.freshwater = snapshot.freshwater ?? 100;
    this.contaminationActive = Boolean(snapshot.contaminationActive);
    this.heirloomActive = Boolean(snapshot.activePassiveHint);
    this.restoredCount = snapshot.restoredBiomes?.length || 0;
  }

  setReducedMotion(flag) {
    this.reducedMotion = Boolean(flag);
  }

  renderFrame(ts = 0) {
    if (!this.ctx || !this.canvas) return;
    const ctx = this.ctx;
    const w = this.canvas.width;
    const h = this.canvas.height;
    const cx = w / 2;
    const cy = h / 2;
    const r = Math.min(cx, cy) - 8;

    ctx.clearRect(0, 0, w, h);

    // Outer circular CRT dial
    ctx.fillStyle = this.contaminationActive ? "#1f0906" : "#06130e";
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = this.contaminationActive
      ? "#ef4444"
      : this.heirloomActive
        ? "#facc15"
        : "#10b981";
    ctx.lineWidth = 3;
    ctx.stroke();

    // Concentric grid rings
    ctx.strokeStyle = this.contaminationActive
      ? "rgba(249, 115, 22, 0.28)"
      : "rgba(52, 211, 153, 0.22)";
    ctx.lineWidth = 1;
    for (const frac of [0.35, 0.68]) {
      ctx.beginPath();
      ctx.arc(cx, cy, r * frac, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Crosshairs
    ctx.beginPath();
    ctx.moveTo(cx - r + 6, cy);
    ctx.lineTo(cx + r - 6, cy);
    ctx.moveTo(cx, cy - r + 6);
    ctx.lineTo(cx, cy + r - 6);
    ctx.stroke();

    // Rotating bio-radar sweep
    if (!this.reducedMotion) {
      const angle = (ts * 0.0022) % (Math.PI * 2);
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(angle);
      const sweepGrad = ctx.createLinearGradient(0, 0, r, 0);
      sweepGrad.addColorStop(
        0,
        this.contaminationActive ? "rgba(239, 68, 68, 0.45)" : "rgba(52, 211, 153, 0.4)"
      );
      sweepGrad.addColorStop(1, "rgba(16, 185, 129, 0)");
      ctx.fillStyle = sweepGrad;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.arc(0, 0, r - 3, -0.35, 0);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    // Live Soil pH / Vitality Waveform
    ctx.strokeStyle = this.contaminationActive ? "#fb923c" : "#6ee7b7";
    ctx.lineWidth = 2;
    ctx.beginPath();
    const amp = this.contaminationActive ? 18 : 7 + (this.soilVitality / 100) * 7;
    const freq = this.contaminationActive ? 0.22 : 0.09;
    const phase = this.reducedMotion ? 0 : ts * 0.007;
    for (let x = -r + 16; x <= r - 16; x += 4) {
      const y = Math.sin(x * freq + phase) * amp * (1 - Math.abs(x) / r);
      if (x === -r + 16) ctx.moveTo(cx + x, cy + y);
      else ctx.lineTo(cx + x, cy + y);
    }
    ctx.stroke();

    // Glowing biome nodes around outer ring (10 slots)
    for (let i = 0; i < 10; i++) {
      const a = -Math.PI / 2 + (i / 10) * Math.PI * 2;
      const nx = cx + Math.cos(a) * (r - 12);
      const ny = cy + Math.sin(a) * (r - 12);
      ctx.fillStyle = i < this.restoredCount ? "#fde047" : "rgba(148, 163, 184, 0.25)";
      ctx.fillRect(Math.round(nx - 2), Math.round(ny - 2), 5, 5);
    }

    // Status readout text
    ctx.fillStyle = this.contaminationActive ? "#fca5a5" : "#a7f3d0";
    ctx.font = "bold 10px Courier New, monospace";
    ctx.textAlign = "center";
    ctx.fillText(
      this.contaminationActive
        ? "TOXIN LOCK!"
        : this.heirloomActive
          ? "SEED HINT ON"
          : `PH OPTIMAL`,
      cx,
      cy + r - 20
    );
  }
}
