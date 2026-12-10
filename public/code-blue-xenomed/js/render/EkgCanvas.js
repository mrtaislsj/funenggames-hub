// EkgCanvas.js — 60fps Procedural P-QRS-T EKG Oscilloscope
export class EkgCanvas {
  constructor(canvas, onRWave = null) {
    this.canvas = canvas;
    this.ctx = canvas.getContext("2d");
    this.onRWave = onRWave;
    this.stability = 100;
    this.phase = 0;
    this.prevPhase = 0;
    this.samples = new Float32Array(260).fill(0);
    this.writeIdx = 0;
    this.rafId = 0;
    this.lastTime = 0;
  }

  setStability(val) {
    this.stability = Math.max(0, Math.min(100, val));
  }

  getBpm() {
    if (this.stability <= 0) return 0;
    if (this.stability < 20) return 172;
    if (this.stability < 50) return 145;
    if (this.stability < 75) return 96;
    return 68;
  }

  _waveValue(p) {
    if (this.stability <= 0) return 0;
    if (this.stability < 20) {
      // Erratic ventricular fibrillation
      return (Math.sin(p * 37) * 0.4 + Math.cos(p * 61) * 0.32 + (Math.random() - 0.5) * 0.35);
    }
    // Realistic P-QRS-T waveform over phase p in [0, 1)
    if (p > 0.12 && p < 0.2) return Math.sin(((p - 0.12) / 0.08) * Math.PI) * 0.16; // P wave
    if (p >= 0.26 && p < 0.29) return -0.18; // Q dip
    if (p >= 0.29 && p < 0.33) return 0.96 - Math.abs(p - 0.31) * 45; // R spike
    if (p >= 0.33 && p < 0.37) return -0.34; // S dip
    if (p >= 0.48 && p < 0.64) return Math.sin(((p - 0.48) / 0.16) * Math.PI) * 0.28; // T wave
    return 0;
  }

  start() {
    if (this.rafId) return;
    this.lastTime = performance.now();
    const loop = (now) => {
      const dt = Math.min(0.05, (now - this.lastTime) / 1000);
      this.lastTime = now;
      this._step(dt);
      this._draw();
      this.rafId = requestAnimationFrame(loop);
    };
    this.rafId = requestAnimationFrame(loop);
  }

  stop() {
    if (this.rafId) cancelAnimationFrame(this.rafId);
    this.rafId = 0;
  }

  _step(dt) {
    const bpm = this.getBpm();
    const beatsPerSec = bpm / 60;
    const steps = Math.max(1, Math.round(dt * 120));
    for (let i = 0; i < steps; i++) {
      this.prevPhase = this.phase;
      this.phase = (this.phase + (beatsPerSec * dt) / steps) % 1;
      if (this.stability > 0 && this.prevPhase < 0.3 && this.phase >= 0.3) {
        if (this.onRWave) this.onRWave(this.stability);
      }
      this.samples[this.writeIdx] = this._waveValue(this.phase);
      this.writeIdx = (this.writeIdx + 1) % this.samples.length;
    }
  }

  _draw() {
    const ctx = this.ctx;
    const w = this.canvas.width;
    const h = this.canvas.height;
    ctx.imageSmoothingEnabled = false;

    // Clinical oscilloscope grid
    ctx.fillStyle = "#030912";
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = "rgba(34, 211, 238, 0.08)";
    ctx.lineWidth = 1;
    for (let x = 0; x < w; x += 20) {
      ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, h); ctx.stroke();
    }
    for (let y = 0; y < h; y += 20) {
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke();
    }

    const color =
      this.stability <= 0 ? "#f43f5e"
        : this.stability < 20 ? "#fb7185"
          : this.stability < 50 ? "#fbbf24"
            : "#34d399";

    const midY = h * 0.56;
    const amp = h * 0.36;
    const len = this.samples.length;

    ctx.save();
    ctx.strokeStyle = color;
    ctx.lineWidth = 2.2;
    ctx.shadowColor = color;
    ctx.shadowBlur = 8;
    ctx.beginPath();
    for (let i = 0; i < len; i++) {
      const idx = (this.writeIdx + i) % len;
      const x = (i / (len - 1)) * w;
      const y = midY - this.samples[idx] * amp;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
    ctx.restore();

    // Crisp HUD BPM & Rhythm Readout
    const bpm = this.getBpm();
    const label =
      this.stability <= 0 ? "FLATLINE"
        : this.stability < 20 ? "V-FIB CRITICAL"
          : this.stability < 50 ? "TACHYCARDIA"
            : "SINUS RHYTHM";
    ctx.fillStyle = color;
    ctx.font = "bold 12px monospace";
    ctx.fillText(`BPM ${bpm} · ${label}`, 10, 18);
  }
}
