// CuratorAudio.js - Procedural Web Audio Synthesizer for Auction House Forensics & Baroque Chimes
// Strict Zero-SVG, Zero-Emoji module

export class CuratorAudio {
  constructor() {
    this.ctx = null;
    this.muted = false;
  }

  setMuted(flag) {
    this.muted = Boolean(flag);
  }

  _ensureCtx() {
    if (this.muted) return null;
    if (typeof window === "undefined") return null;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return null;
    if (!this.ctx) {
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === "suspended") {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  _tone({ freq = 440, endFreq = null, type = "triangle", duration = 0.16, gain = 0.12, delay = 0 }) {
    const ctx = this._ensureCtx();
    if (!ctx) return;
    const t0 = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const amp = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (endFreq) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), t0 + duration);
    }
    amp.gain.setValueAtTime(0.0001, t0);
    amp.gain.linearRampToValueAtTime(gain, t0 + 0.012);
    amp.gain.exponentialRampToValueAtTime(0.0001, t0 + duration);
    osc.connect(amp);
    amp.connect(ctx.destination);
    osc.start(t0);
    osc.stop(t0 + duration + 0.02);
  }

  playVelvetUnlatch() {
    // Crisp brass latch click + ascending golden triad
    this._tone({ freq: 920, endFreq: 1380, type: "square", duration: 0.055, gain: 0.07, delay: 0 });
    this._tone({ freq: 523.25, type: "triangle", duration: 0.18, gain: 0.12, delay: 0.05 });
    this._tone({ freq: 659.25, type: "triangle", duration: 0.2, gain: 0.12, delay: 0.11 });
    this._tone({ freq: 783.99, type: "sine", duration: 0.28, gain: 0.14, delay: 0.17 });
  }

  playFalseClueCooldown() {
    // Low optical recalibration buzz
    this._tone({ freq: 240, endFreq: 135, type: "sawtooth", duration: 0.24, gain: 0.1, delay: 0 });
    this._tone({ freq: 185, endFreq: 110, type: "square", duration: 0.28, gain: 0.08, delay: 0.09 });
  }

  playGavelVerdict() {
    // Resonant mahogany gavel strike + bright harpsichord chord
    this._tone({ freq: 155, endFreq: 58, type: "triangle", duration: 0.14, gain: 0.22, delay: 0 });
    const notes = [587.33, 739.99, 880, 1174.66];
    notes.forEach((n, idx) => {
      this._tone({ freq: n, type: "triangle", duration: 0.24, gain: 0.1, delay: 0.06 + idx * 0.055 });
    });
  }

  playWrongVerdict() {
    this._tone({ freq: 210, endFreq: 140, type: "sawtooth", duration: 0.2, gain: 0.1, delay: 0 });
  }

  playUvToggle() {
    this._tone({ freq: 330, endFreq: 660, type: "sine", duration: 0.22, gain: 0.1, delay: 0 });
    this._tone({ freq: 990, type: "triangle", duration: 0.18, gain: 0.07, delay: 0.08 });
  }

  playXrayToggle() {
    this._tone({ freq: 1046.5, endFreq: 1567.98, type: "sine", duration: 0.18, gain: 0.09, delay: 0 });
    this._tone({ freq: 1318.5, type: "sine", duration: 0.22, gain: 0.07, delay: 0.09 });
  }

  playBookmarkTap() {
    this._tone({ freq: 740, type: "sine", duration: 0.08, gain: 0.06, delay: 0 });
  }

  playUpgradeForge() {
    const notes = [440, 554.37, 659.25, 880];
    notes.forEach((n, idx) => {
      this._tone({ freq: n, type: "triangle", duration: 0.18, gain: 0.11, delay: idx * 0.06 });
    });
  }

  playCertificateFanfare() {
    const notes = [523.25, 659.25, 783.99, 1046.5, 1318.51];
    notes.forEach((n, idx) => {
      this._tone({ freq: n, type: "triangle", duration: 0.32, gain: 0.12, delay: idx * 0.09 });
    });
  }
}
