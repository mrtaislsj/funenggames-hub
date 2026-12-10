// AdaptiveWardAudio.js — 4-Layer Procedural Web Audio Synth, Delay Space & Real-Time EKG Monitor Beep
export class AdaptiveWardAudio {
  constructor() {
    this.ctx = null;
    this.masterGain = null;
    this.delayNode = null;
    this.muted = false;
    this.volume = 0.65;
    this.stability = 100;
    this.streak = 0;
    this.running = false;
    this.step = 0;
    this.timerId = null;
  }

  ensureContext() {
    if (this.ctx) {
      if (this.ctx.state === "suspended") this.ctx.resume().catch(() => {});
      return this.ctx;
    }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    this.ctx = new AC();
    this.masterGain = this.ctx.createGain();
    this.masterGain.gain.value = this.muted ? 0 : this.volume;

    // Algorithmic feedback delay for lush theatrical clinical ambience
    this.delayNode = this.ctx.createDelay(0.5);
    this.delayNode.delayTime.value = 0.24;
    const fb = this.ctx.createGain();
    fb.gain.value = 0.22;
    const wet = this.ctx.createGain();
    wet.gain.value = 0.18;
    this.delayNode.connect(fb);
    fb.connect(this.delayNode);
    this.delayNode.connect(wet);
    wet.connect(this.masterGain);

    this.masterGain.connect(this.ctx.destination);
    return this.ctx;
  }

  setMute(muted) {
    this.muted = Boolean(muted);
    if (this.masterGain) this.masterGain.gain.value = this.muted ? 0 : this.volume;
  }

  setVolume(vol) {
    this.volume = Math.max(0, Math.min(1, Number(vol)));
    if (this.masterGain && !this.muted) this.masterGain.gain.value = this.volume;
  }

  updateTelemetry(stability, streak) {
    this.stability = stability;
    this.streak = streak;
  }

  startMusic() {
    if (this.running) return;
    this.ensureContext();
    this.running = true;
    const tick = () => {
      if (!this.running) return;
      this._playStep();
      const tempoMs = this.stability < 35 ? 165 : this.streak >= 3 ? 190 : 230;
      this.timerId = setTimeout(tick, tempoMs);
    };
    tick();
  }

  stopMusic() {
    this.running = false;
    if (this.timerId) clearTimeout(this.timerId);
    this.timerId = null;
  }

  _playStep() {
    if (!this.ctx || this.muted || this.ctx.state !== "running") return;
    const now = this.ctx.currentTime;
    const s = this.step++;

    // Layer 1: Calm clinical sub-bass pulse
    const bassNotes = [110, 110, 130.81, 98, 110, 110, 146.83, 130.81];
    if (s % 2 === 0) {
      this._tone(bassNotes[(s >> 1) % bassNotes.length], "triangle", 0.08, 0.22, now, 320);
    }

    // Layer 2: Soft diagnostic arpeggio when active
    const arpNotes = [220, 261.63, 329.63, 392, 440, 392, 329.63, 293.66];
    const cutoff = this.stability < 45 ? 1900 : 1100;
    this._tone(arpNotes[s % arpNotes.length], "sine", 0.045, 0.14, now, cutoff, true);

    // Layer 3: Driving high-streak / climax lead
    if (this.streak >= 2 && s % 4 === 0) {
      const lead = [523.25, 659.25, 587.33, 783.99];
      this._tone(lead[(s >> 2) % lead.length], "sawtooth", 0.032, 0.16, now, 1600, true);
    }

    // Layer 4: Low stability tension pulse
    if (this.stability < 40 && s % 4 === 2) {
      this._tone(65.41, "sawtooth", 0.07, 0.12, now, 220);
    }
  }

  _tone(freq, type, gainPeak, dur, startTime, filterHz = 1200, sendDelay = false) {
    const osc = this.ctx.createOscillator();
    const filter = this.ctx.createBiquadFilter();
    const g = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, startTime);
    filter.type = "lowpass";
    filter.frequency.setValueAtTime(filterHz, startTime);

    g.gain.setValueAtTime(0.0001, startTime);
    g.gain.exponentialRampToValueAtTime(gainPeak, startTime + 0.015);
    g.gain.exponentialRampToValueAtTime(0.0001, startTime + dur);

    osc.connect(filter);
    filter.connect(g);
    g.connect(this.masterGain);
    if (sendDelay && this.delayNode) g.connect(this.delayNode);
    osc.start(startTime);
    osc.stop(startTime + dur + 0.02);
  }

  // Real-time EKG R-wave monitor beep triggered by EkgCanvas
  playEkgBeep(stability = 100) {
    if (!this.ctx || this.muted || this.ctx.state !== "running") return;
    const now = this.ctx.currentTime;
    const freq = stability <= 0 ? 440 : stability < 35 ? 1180 : 880;
    const dur = stability <= 0 ? 0.55 : 0.065;
    this._tone(freq, "sine", 0.055, dur, now, 2400);
  }
}
