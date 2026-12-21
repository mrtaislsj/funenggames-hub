// Build a Snowman Together - Procedural Web Audio Foley & Music Box Synthesizer
// Zero external audio files. Routed through DynamicsCompressorNode + stereo reverb bus
// with pitch/filter randomization. Safe on older iPadOS 14/15/16 Safari (webkitAudioContext).
// Cleanly suspends/disconnects all timers & nodes when the modal closes.
// Strictly ZERO emojis and ZERO SVG.

export class SnowmanAudioEngine {
  constructor() {
    this.ctx = null;
    this.masterGain = null;
    this.compressor = null;
    this.reverbSend = null;
    this.noiseBuffer = null;
    this.muted = false;
    this.volume = 0.72;
    this.crackleTimer = null;
    this.active = false;
  }

  _ensureContext() {
    if (this.ctx) return this.ctx;
    if (typeof window === "undefined") return null;
    const AudioCtor = window.AudioContext || window.webkitAudioContext;
    if (typeof AudioCtor !== "function") return null;

    try {
      const ctx = new AudioCtor();
      const comp = ctx.createDynamicsCompressor();
      comp.threshold.value = -18;
      comp.knee.value = 18;
      comp.ratio.value = 5;
      comp.attack.value = 0.004;
      comp.release.value = 0.18;

      const master = ctx.createGain();
      master.gain.value = this.muted ? 0 : this.volume;

      // Lightweight stereo feedback delay / impulse reverb bus
      const delayL = ctx.createDelay(0.5);
      const delayR = ctx.createDelay(0.5);
      delayL.delayTime.value = 0.11;
      delayR.delayTime.value = 0.17;
      const fbL = ctx.createGain();
      const fbR = ctx.createGain();
      fbL.gain.value = 0.24;
      fbR.gain.value = 0.22;
      const revFilter = ctx.createBiquadFilter();
      revFilter.type = "lowpass";
      revFilter.frequency.value = 2600;
      const revSend = ctx.createGain();
      revSend.gain.value = 0.22;

      revSend.connect(revFilter);
      revFilter.connect(delayL);
      revFilter.connect(delayR);
      delayL.connect(fbL);
      fbL.connect(delayR);
      delayR.connect(fbR);
      fbR.connect(delayL);
      delayL.connect(comp);
      delayR.connect(comp);

      comp.connect(master);
      master.connect(ctx.destination);

      // Shared 1.2s white-noise buffer for snow crunch, splat, sleigh bells & bonfire crackle
      const sampleCount = Math.floor(ctx.sampleRate * 1.2);
      const buf = ctx.createBuffer(1, sampleCount, ctx.sampleRate);
      const ch = buf.getChannelData(0);
      for (let i = 0; i < sampleCount; i += 1) {
        ch[i] = Math.random() * 2 - 1;
      }

      this.ctx = ctx;
      this.compressor = comp;
      this.masterGain = master;
      this.reverbSend = revSend;
      this.noiseBuffer = buf;
      return ctx;
    } catch {
      return null;
    }
  }

  unlockOnGesture() {
    const ctx = this._ensureContext();
    if (!ctx) return;
    if (ctx.state === "suspended") {
      try {
        const p = ctx.resume();
        if (p && typeof p.catch === "function") p.catch(() => {});
      } catch {
        // ignore Safari gesture restriction before user tap
      }
    }
  }

  startAmbientCrackle() {
    this.active = true;
    if (this.crackleTimer) clearInterval(this.crackleTimer);
    this.crackleTimer = setInterval(() => {
      if (!this.active || this.muted) return;
      if (typeof document !== "undefined" && document.hidden) return;
      if (this.ctx && this.ctx.state === "running" && Math.random() < 0.55) {
        this._playMicroCrackle();
      }
    }, 650);
  }

  stopAndSuspend() {
    this.active = false;
    if (this.crackleTimer) {
      clearInterval(this.crackleTimer);
      this.crackleTimer = null;
    }
    if (this.ctx && this.ctx.state === "running") {
      try {
        const p = this.ctx.suspend();
        if (p && typeof p.catch === "function") p.catch(() => {});
      } catch {
        // ignore
      }
    }
  }

  setMuted(nextMuted) {
    this.muted = Boolean(nextMuted);
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setValueAtTime(this.muted ? 0 : this.volume, this.ctx.currentTime);
    }
    return this.muted;
  }

  toggleMute() {
    return this.setMuted(!this.muted);
  }

  setVolume(vol) {
    this.volume = Math.max(0, Math.min(1, Number(vol) || 0));
    if (this.masterGain && this.ctx && !this.muted) {
      this.masterGain.gain.setValueAtTime(this.volume, this.ctx.currentTime);
    }
  }

  _tone({ freq = 440, endFreq = null, type = "triangle", startOffset = 0, duration = 0.14, gain = 0.14, reverb = true }) {
    const ctx = this._ensureContext();
    if (!ctx || this.muted || ctx.state !== "running") return;
    const t0 = ctx.currentTime + startOffset;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (endFreq && endFreq > 20) {
      osc.frequency.exponentialRampToValueAtTime(endFreq, t0 + duration);
    }
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.linearRampToValueAtTime(gain, t0 + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + duration);

    osc.connect(g);
    g.connect(this.compressor);
    if (reverb && this.reverbSend) {
      g.connect(this.reverbSend);
    }
    osc.start(t0);
    osc.stop(t0 + duration + 0.02);
  }

  _noiseBurst({ filterType = "bandpass", freq = 1400, q = 1.6, startOffset = 0, duration = 0.09, gain = 0.12 }) {
    const ctx = this._ensureContext();
    if (!ctx || !this.noiseBuffer || this.muted || ctx.state !== "running") return;
    const t0 = ctx.currentTime + startOffset;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const flt = ctx.createBiquadFilter();
    flt.type = filterType;
    flt.frequency.setValueAtTime(freq * (0.9 + Math.random() * 0.22), t0);
    flt.Q.setValueAtTime(q, t0);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.linearRampToValueAtTime(gain, t0 + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + duration);

    src.connect(flt);
    flt.connect(g);
    g.connect(this.compressor);
    src.start(t0, Math.random() * 0.6, duration + 0.02);
  }

  _playMicroCrackle() {
    this._noiseBurst({
      filterType: "highpass",
      freq: 2400 + Math.random() * 1600,
      q: 2.2,
      duration: 0.035,
      gain: 0.028
    });
  }

  playSnowCrunch() {
    this.unlockOnGesture();
    this._noiseBurst({
      filterType: "bandpass",
      freq: 1150 + Math.random() * 350,
      q: 1.4,
      duration: 0.085,
      gain: 0.11
    });
  }

  playSnowballSplat() {
    this.unlockOnGesture();
    this._tone({
      freq: 155 + Math.random() * 25,
      endFreq: 56,
      type: "sine",
      duration: 0.13,
      gain: 0.2,
      reverb: false
    });
    this._noiseBurst({
      filterType: "lowpass",
      freq: 1650,
      q: 0.9,
      duration: 0.12,
      gain: 0.13
    });
  }

  playChiselClink(isPerfect = true) {
    this.unlockOnGesture();
    const base = isPerfect ? 1320 : 980;
    const jitter = 0.96 + Math.random() * 0.08;
    this._tone({
      freq: base * jitter,
      endFreq: base * 1.45 * jitter,
      type: "triangle",
      duration: 0.11,
      gain: 0.15
    });
    this._noiseBurst({
      filterType: "highpass",
      freq: 3200,
      q: 2.5,
      duration: 0.04,
      gain: 0.07
    });
  }

  playCoinClatter() {
    this.unlockOnGesture();
    const notes = [987.77, 1318.51, 1567.98, 1975.53];
    for (let i = 0; i < notes.length; i += 1) {
      this._tone({
        freq: notes[i],
        type: "sine",
        startOffset: i * 0.055,
        duration: 0.18,
        gain: 0.14
      });
    }
  }

  playAnswerRight() {
    this.unlockOnGesture();
    const notes = [523.25, 659.25, 783.99, 1046.5];
    for (let i = 0; i < notes.length; i += 1) {
      this._tone({
        freq: notes[i],
        type: "triangle",
        startOffset: i * 0.06,
        duration: 0.22,
        gain: 0.15
      });
    }
  }

  playAnswerGentleHint() {
    this.unlockOnGesture();
    // Gentle supportive wooden marimba two-note nudge (zero harsh error buzzer)
    this._tone({ freq: 392, type: "sine", startOffset: 0, duration: 0.15, gain: 0.12 });
    this._tone({ freq: 349.23, type: "sine", startOffset: 0.11, duration: 0.18, gain: 0.11 });
  }

  playCoopSync() {
    this.unlockOnGesture();
    const chord = [587.33, 880, 1174.66, 1760];
    for (let i = 0; i < chord.length; i += 1) {
      this._tone({
        freq: chord[i],
        type: "triangle",
        startOffset: i * 0.045,
        duration: 0.28,
        gain: 0.14
      });
    }
  }

  playStageUnlock() {
    this.unlockOnGesture();
    // Celesta + sleigh-bell shimmer
    const scale = [523.25, 659.25, 783.99, 987.77, 1046.5, 1318.51];
    for (let i = 0; i < scale.length; i += 1) {
      this._tone({
        freq: scale[i],
        type: "sine",
        startOffset: i * 0.065,
        duration: 0.34,
        gain: 0.14
      });
    }
    this._noiseBurst({
      filterType: "bandpass",
      freq: 4600,
      q: 4.5,
      startOffset: 0.08,
      duration: 0.26,
      gain: 0.08
    });
  }

  playFireworkFanfare() {
    this.unlockOnGesture();
    // Brass fanfare triad + festive firework pop
    const brass = [
      { f: 523.25, t: 0, d: 0.22 },
      { f: 659.25, t: 0.14, d: 0.22 },
      { f: 783.99, t: 0.28, d: 0.24 },
      { f: 1046.5, t: 0.44, d: 0.52 },
      { f: 783.99, t: 0.44, d: 0.52 }
    ];
    for (const n of brass) {
      this._tone({
        freq: n.f,
        type: "sawtooth",
        startOffset: n.t,
        duration: n.d,
        gain: 0.09
      });
    }
    this._noiseBurst({
      filterType: "bandpass",
      freq: 1800,
      q: 1.1,
      startOffset: 0.46,
      duration: 0.24,
      gain: 0.13
    });
  }
}
