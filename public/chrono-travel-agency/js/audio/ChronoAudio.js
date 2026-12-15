// ChronoAudio.js - Procedural Web Audio Synthesizer for Brass Stamp, Split-Flap & Tip Chimes
// Zero external media files, Zero vector markup, Zero pictographs

export class ChronoAudio {
  constructor() {
    this.ctx = null;
    this.muted = false;
  }

  setMuted(flag) {
    this.muted = !!flag;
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

  _tone(freq, startOffset, duration, type = "triangle", peakGain = 0.12) {
    const ctx = this._ensureCtx();
    if (!ctx) return;
    const t0 = ctx.currentTime + startOffset;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.exponentialRampToValueAtTime(peakGain, t0 + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(t0);
    osc.stop(t0 + duration + 0.02);
  }

  playClientArrive() {
    // Split-flap flutter + brass desk bell ding
    this._tone(210, 0.0, 0.04, "square", 0.05);
    this._tone(260, 0.045, 0.04, "square", 0.05);
    this._tone(880, 0.09, 0.22, "sine", 0.11);
    this._tone(1320, 0.11, 0.26, "triangle", 0.07);
  }

  playStampCleared(combo = 1) {
    // Heavy brass stamp THUNK + ascending combo tip register arpeggio
    this._tone(92, 0.0, 0.11, "sine", 0.22);
    this._tone(145, 0.01, 0.07, "square", 0.09);

    const semitoneBoost = Math.min(7, Math.max(0, combo - 1));
    const mult = Math.pow(2, semitoneBoost / 12);
    this._tone(523.25 * mult, 0.1, 0.14, "triangle", 0.12);
    this._tone(659.25 * mult, 0.16, 0.16, "triangle", 0.12);
    this._tone(783.99 * mult, 0.22, 0.24, "sine", 0.14);
  }

  playStampParadox() {
    // Stamp thud + descending detuned paradox buzz
    this._tone(88, 0.0, 0.1, "sine", 0.18);
    this._tone(230, 0.06, 0.18, "sawtooth", 0.09);
    this._tone(168, 0.18, 0.26, "sawtooth", 0.09);
  }

  playPatienceTick() {
    this._tone(1150, 0.0, 0.03, "square", 0.045);
  }

  playShiftComplete(grade = "A") {
    const notes = grade === "S" || grade === "A"
      ? [523.25, 659.25, 783.99, 1046.5]
      : [440, 523.25, 659.25];
    notes.forEach((n, idx) => {
      this._tone(n, idx * 0.09, 0.32, "triangle", 0.13);
    });
  }
}
