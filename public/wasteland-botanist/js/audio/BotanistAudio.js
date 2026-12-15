// BotanistAudio.js - Procedural Web Audio Synthesizer for Wasteland Botanist
// Strict Zero-SVG, Zero-Emoji module

export class BotanistAudio {
  constructor() {
    this.ctx = null;
    this.muted = false;
  }

  _ensureCtx() {
    if (this.muted) return null;
    if (typeof window === "undefined") return null;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return null;
    if (!this.ctx) {
      try {
        this.ctx = new AudioCtx();
      } catch (_) {
        return null;
      }
    }
    if (this.ctx.state === "suspended") {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  setMuted(flag) {
    this.muted = Boolean(flag);
  }

  _tone(freq, startOffset, duration, type = "triangle", peakGain = 0.11) {
    const ctx = this._ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime + startOffset;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(peakGain, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  playLatchOpen() {
    this._tone(210, 0, 0.08, "square", 0.09);
    this._tone(523.25, 0.06, 0.14, "triangle", 0.11);
    this._tone(659.25, 0.13, 0.18, "triangle", 0.12);
    this._tone(783.99, 0.2, 0.24, "sine", 0.11);
  }

  playBiomeSprout() {
    const notes = [523.25, 659.25, 783.99, 987.77, 1174.66];
    notes.forEach((n, idx) => {
      this._tone(n, idx * 0.065, 0.22, "triangle", 0.11);
    });
  }

  playHeirloomUnlock() {
    const notes = [587.33, 880, 1174.66, 1567.98];
    notes.forEach((n, idx) => {
      this._tone(n, idx * 0.075, 0.28, "sine", 0.12);
    });
  }

  playContaminationBuzz() {
    this._tone(135, 0, 0.18, "sawtooth", 0.12);
    this._tone(112, 0.14, 0.24, "sawtooth", 0.11);
  }

  playPulseScan() {
    this._tone(440, 0, 0.12, "sine", 0.09);
    this._tone(660, 0.09, 0.18, "sine", 0.1);
  }

  playHarvestFanfare() {
    const chord = [523.25, 659.25, 783.99, 1046.5];
    chord.forEach((n, idx) => {
      this._tone(n, idx * 0.09, 0.36, "triangle", 0.12);
    });
  }
}
