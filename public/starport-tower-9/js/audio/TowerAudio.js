// TowerAudio.js - Procedural Web Audio Sci-Fi ATC Comms & Thruster Synthesizer
// Strict Zero-SVG, Zero-Emoji module

export class TowerAudio {
  constructor() {
    this.ctx = null;
    this.muted = false;
  }

  setMuted(flag) {
    this.muted = Boolean(flag);
  }

  _ensureCtx() {
    if (this.muted || typeof window === "undefined") return null;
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

  _tone(freq, startOffset, duration, type = "square", gainPeak = 0.07) {
    const ctx = this._ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime + startOffset;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(gainPeak, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  playCommsUnlock() {
    this._tone(523.25, 0, 0.09, "triangle", 0.08);
    this._tone(659.25, 0.07, 0.1, "triangle", 0.08);
    this._tone(1046.5, 0.14, 0.18, "sine", 0.09);
  }

  playDualBayLink() {
    this._tone(587.33, 0, 0.11, "triangle", 0.08);
    this._tone(880, 0.08, 0.14, "sine", 0.07);
  }

  playGentleNudge() {
    this._tone(440, 0, 0.12, "sine", 0.06);
    this._tone(493.88, 0.1, 0.12, "sine", 0.05);
  }

  playSquelchStatic() {
    const ctx = this._ensureCtx();
    if (!ctx) return;
    const len = Math.floor(ctx.sampleRate * 0.28);
    const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i++) {
      data[i] = (Math.random() * 2 - 1) * 0.45;
    }
    const noise = ctx.createBufferSource();
    noise.buffer = buffer;

    const filter = ctx.createBiquadFilter();
    filter.type = "bandpass";
    filter.frequency.value = 1350;
    filter.Q.value = 1.6;

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.09, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.28);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    noise.start();
    this._tone(155, 0.04, 0.22, "sawtooth", 0.06);
  }

  playClearanceSuccess(isRushHour = false) {
    const notes = isRushHour ? [523.25, 659.25, 783.99, 1046.5] : [523.25, 659.25, 783.99];
    notes.forEach((n, idx) => {
      this._tone(n, idx * 0.075, 0.18, "triangle", 0.08);
    });
  }

  playDiversionAlarm() {
    this._tone(240, 0, 0.16, "sawtooth", 0.08);
    this._tone(180, 0.16, 0.22, "sawtooth", 0.08);
  }

  playPromotionFanfare() {
    [523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((n, idx) => {
      this._tone(n, idx * 0.09, 0.24, "triangle", 0.09);
    });
  }
}
