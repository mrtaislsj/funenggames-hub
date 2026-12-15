// VaultAudio.js - Procedural Web Audio Espionage Bomb-Defusal Synthesizer
// Strict Zero-SVG, Zero-Emoji module

export class VaultAudio {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.tickAccumulator = 0;
  }

  ensureContext() {
    if (this.muted) return null;
    if (!this.ctx && typeof window !== "undefined") {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) {
        try {
          this.ctx = new AudioCtx();
        } catch (_) {
          this.ctx = null;
        }
      }
    }
    if (this.ctx && this.ctx.state === "suspended") {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  setMuted(flag) {
    this.muted = Boolean(flag);
  }

  updateCountdownTick(deltaSec, isActive, clockMultiplier = 1) {
    if (!isActive || this.muted) {
      this.tickAccumulator = 0;
      return;
    }
    const interval = Math.max(0.14, 1.0 / Math.max(1, clockMultiplier));
    this.tickAccumulator += deltaSec;
    if (this.tickAccumulator >= interval) {
      this.tickAccumulator %= interval;
      this.playClockTick(clockMultiplier);
    }
  }

  playClockTick(multiplier = 1) {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    const baseFreq = 780 + Math.min(8, multiplier) * 95;
    osc.type = multiplier >= 4 ? "square" : "triangle";
    osc.frequency.setValueAtTime(baseFreq, now);
    osc.frequency.exponentialRampToValueAtTime(baseFreq * 0.55, now + 0.045);

    const vol = multiplier >= 4 ? 0.055 : 0.035;
    gain.gain.setValueAtTime(vol, now);
    gain.gain.exponentialRampToValueAtTime(0.0008, now + 0.05);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.055);
  }

  playHoverClick() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(1320, now);
    osc.frequency.exponentialRampToValueAtTime(880, now + 0.022);
    gain.gain.setValueAtTime(0.022, now);
    gain.gain.exponentialRampToValueAtTime(0.0008, now + 0.025);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.028);
  }

  playWireSnip(isFinal = false) {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    // Metallic plier snip transient (highpass noise burst)
    const bufferSize = Math.floor(ctx.sampleRate * 0.06);
    const noiseBuffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = noiseBuffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (bufferSize * 0.25));
    }
    const noise = ctx.createBufferSource();
    noise.buffer = noiseBuffer;

    const filter = ctx.createBiquadFilter();
    filter.type = "bandpass";
    filter.frequency.setValueAtTime(2600, now);
    filter.Q.setValueAtTime(2.4, now);

    const nGain = ctx.createGain();
    nGain.gain.setValueAtTime(0.16, now);
    nGain.gain.exponentialRampToValueAtTime(0.001, now + 0.06);

    noise.connect(filter);
    filter.connect(nGain);
    nGain.connect(ctx.destination);
    noise.start(now);

    // Stabilization harmonic chime
    const notes = isFinal ? [523.25, 659.25, 783.99, 1046.5] : [587.33, 880.0];
    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const t0 = now + 0.03 + idx * 0.055;
      osc.type = "triangle";
      osc.frequency.setValueAtTime(freq, t0);
      gain.gain.setValueAtTime(0.08, t0);
      gain.gain.exponentialRampToValueAtTime(0.0008, t0 + 0.28);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t0);
      osc.stop(t0 + 0.3);
    });
  }

  playShortCircuit(multiplier = 2) {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    // Electric arc zap
    const zap = ctx.createOscillator();
    const zapGain = ctx.createGain();
    zap.type = "sawtooth";
    zap.frequency.setValueAtTime(420, now);
    zap.frequency.linearRampToValueAtTime(140, now + 0.14);
    zap.frequency.linearRampToValueAtTime(310, now + 0.22);
    zap.frequency.exponentialRampToValueAtTime(75, now + 0.38);

    zapGain.gain.setValueAtTime(0.13, now);
    zapGain.gain.exponentialRampToValueAtTime(0.001, now + 0.4);
    zap.connect(zapGain);
    zapGain.connect(ctx.destination);
    zap.start(now);
    zap.stop(now + 0.42);

    // Vault klaxon double-pulse
    [0.06, 0.22].forEach((offset) => {
      const klax = ctx.createOscillator();
      const kGain = ctx.createGain();
      const t0 = now + offset;
      const hiFreq = 260 + Math.min(8, multiplier) * 20;
      klax.type = "square";
      klax.frequency.setValueAtTime(hiFreq, t0);
      klax.frequency.linearRampToValueAtTime(hiFreq * 0.72, t0 + 0.12);
      kGain.gain.setValueAtTime(0.065, t0);
      kGain.gain.exponentialRampToValueAtTime(0.001, t0 + 0.13);
      klax.connect(kGain);
      kGain.connect(ctx.destination);
      klax.start(t0);
      klax.stop(t0 + 0.14);
    });
  }

  playRebootCoolant() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(220, now);
    osc.frequency.exponentialRampToValueAtTime(660, now + 0.35);
    gain.gain.setValueAtTime(0.08, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.38);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.4);
  }

  playMissionComplete() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const fanfare = [392.0, 493.88, 587.33, 783.99, 987.77];
    fanfare.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const t0 = now + i * 0.085;
      const dur = i === fanfare.length - 1 ? 0.55 : 0.22;
      osc.type = "triangle";
      osc.frequency.setValueAtTime(freq, t0);
      gain.gain.setValueAtTime(0.095, t0);
      gain.gain.exponentialRampToValueAtTime(0.0009, t0 + dur);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t0);
      osc.stop(t0 + dur + 0.02);
    });
  }
}
