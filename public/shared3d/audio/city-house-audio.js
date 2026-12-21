// Procedural Web Audio Synthesizer for 3D Main Street & Home Interiors (Zero External Audio Files)
// Routed through DynamicsCompressorNode + stereo reverb bus with safe iPadOS Safari gesture unlock.
// Zero vector markup, zero emojis.

export class CityHouseAudioEngine {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.compressor = null;
    this.reverb = null;
    this.reverbSend = null;
    this.muted = false;
    this.volume = 0.72;
    this._noiseBuf = null;
    this._ambientTimer = null;
    this._ambientMode = "none";
    this._timeOfDay = "morning";
    this._lastStepAt = 0;
  }

  _ensureContext() {
    if (this.muted || typeof window === "undefined") return null;
    if (!this.ctx) {
      const AudioCtor = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtor) return null;
      try {
        this.ctx = new AudioCtor();
      } catch (_) {
        return null;
      }
      this.compressor = this.ctx.createDynamicsCompressor();
      this.compressor.threshold.value = -18;
      this.compressor.knee.value = 18;
      this.compressor.ratio.value = 4;
      this.compressor.attack.value = 0.004;
      this.compressor.release.value = 0.18;

      this.master = this.ctx.createGain();
      this.master.gain.value = this.volume;

      this.reverb = this.ctx.createConvolver();
      this.reverb.buffer = this._buildImpulseBuffer(1.15, 2.8);
      this.reverbSend = this.ctx.createGain();
      this.reverbSend.gain.value = 0.22;

      this.compressor.connect(this.master);
      this.compressor.connect(this.reverbSend);
      this.reverbSend.connect(this.reverb);
      this.reverb.connect(this.master);
      this.master.connect(this.ctx.destination);

      this._noiseBuf = this._buildNoiseBuffer(0.6);
    }
    if (this.ctx.state === "suspended") {
      try {
        this.ctx.resume();
      } catch (_) {
        // ignore until next gesture
      }
    }
    return this.ctx;
  }

  _buildImpulseBuffer(seconds, decay) {
    const sr = this.ctx.sampleRate;
    const len = Math.max(1, Math.floor(sr * seconds));
    const buf = this.ctx.createBuffer(2, len, sr);
    for (let ch = 0; ch < 2; ch += 1) {
      const data = buf.getChannelData(ch);
      for (let i = 0; i < len; i += 1) {
        const env = Math.pow(1 - i / len, decay);
        data[i] = (Math.random() * 2 - 1) * env * 0.45;
      }
    }
    return buf;
  }

  _buildNoiseBuffer(seconds) {
    const sr = this.ctx.sampleRate;
    const len = Math.max(1, Math.floor(sr * seconds));
    const buf = this.ctx.createBuffer(1, len, sr);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i += 1) {
      data[i] = Math.random() * 2 - 1;
    }
    return buf;
  }

  unlock() {
    this._ensureContext();
  }

  setMuted(nextMuted) {
    this.muted = Boolean(nextMuted);
    if (this.master && this.ctx) {
      this.master.gain.setTargetAtTime(this.muted ? 0 : this.volume, this.ctx.currentTime, 0.02);
    }
    return this.muted;
  }

  toggleMuted() {
    return this.setMuted(!this.muted);
  }

  playUiTick(kind = "tap") {
    const ctx = this._ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    if (kind === "error") {
      osc.type = "sawtooth";
      osc.frequency.setValueAtTime(175, now);
      osc.frequency.exponentialRampToValueAtTime(110, now + 0.14);
      gain.gain.setValueAtTime(0.11, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.15);
      osc.connect(gain);
      gain.connect(this.compressor);
      osc.start(now);
      osc.stop(now + 0.16);
      return;
    }
    const base = kind === "flip" ? 560 : 720;
    osc.type = "triangle";
    osc.frequency.setValueAtTime(base * (0.97 + Math.random() * 0.06), now);
    osc.frequency.exponentialRampToValueAtTime(base * 1.28, now + 0.045);
    gain.gain.setValueAtTime(0.075, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.055);
    osc.connect(gain);
    gain.connect(this.compressor);
    osc.start(now);
    osc.stop(now + 0.06);
  }

  playFootstep(surface = "cobble") {
    const ctx = this._ensureContext();
    if (!ctx || !this._noiseBuf) return;
    const perfNow = typeof performance !== "undefined" ? performance.now() : Date.now();
    if (perfNow - this._lastStepAt < 230) return;
    this._lastStepAt = perfNow;

    const now = ctx.currentTime;
    const profiles = {
      cobble: { freq: 950, q: 2.2, dur: 0.055, vol: 0.075, thump: 165 },
      grass: { freq: 2100, q: 0.9, dur: 0.075, vol: 0.045, thump: 0 },
      gravel: { freq: 2600, q: 1.4, dur: 0.068, vol: 0.06, thump: 120 },
      hardwood: { freq: 620, q: 2.8, dur: 0.052, vol: 0.07, thump: 135 },
      marble: { freq: 1480, q: 3.5, dur: 0.045, vol: 0.068, thump: 210 },
      rug: { freq: 380, q: 1.1, dur: 0.06, vol: 0.038, thump: 92 }
    };
    const p = profiles[surface] || profiles.cobble;
    const jitter = 0.9 + Math.random() * 0.22;

    const src = ctx.createBufferSource();
    src.buffer = this._noiseBuf;
    const filt = ctx.createBiquadFilter();
    filt.type = "bandpass";
    filt.frequency.setValueAtTime(p.freq * jitter, now);
    filt.Q.value = p.q;
    const g = ctx.createGain();
    g.gain.setValueAtTime(p.vol, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + p.dur);
    src.connect(filt);
    filt.connect(g);
    g.connect(this.compressor);
    src.start(now);
    src.stop(now + p.dur + 0.01);

    if (p.thump > 0) {
      const osc = ctx.createOscillator();
      const og = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(p.thump * jitter, now);
      osc.frequency.exponentialRampToValueAtTime(55, now + 0.045);
      og.gain.setValueAtTime(p.vol * 0.65, now);
      og.gain.exponentialRampToValueAtTime(0.001, now + 0.05);
      osc.connect(og);
      og.connect(this.compressor);
      osc.start(now);
      osc.stop(now + 0.055);
    }
  }

  playDoorTransition(entering = true) {
    const ctx = this._ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    // Wooden latch click + warm welcoming two-note chime
    const click = ctx.createOscillator();
    const cg = ctx.createGain();
    click.type = "triangle";
    click.frequency.setValueAtTime(220, now);
    click.frequency.exponentialRampToValueAtTime(115, now + 0.07);
    cg.gain.setValueAtTime(0.11, now);
    cg.gain.exponentialRampToValueAtTime(0.001, now + 0.08);
    click.connect(cg);
    cg.connect(this.compressor);
    click.start(now);
    click.stop(now + 0.09);

    const notes = entering ? [523.25, 659.25, 783.99] : [783.99, 659.25, 523.25];
    notes.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = "sine";
      const t0 = now + 0.06 + i * 0.065;
      osc.frequency.setValueAtTime(freq, t0);
      g.gain.setValueAtTime(0.085, t0);
      g.gain.exponentialRampToValueAtTime(0.001, t0 + 0.28);
      osc.connect(g);
      g.connect(this.compressor);
      osc.start(t0);
      osc.stop(t0 + 0.3);
    });
  }

  playPlotPurchaseFanfare() {
    const ctx = this._ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    // Stake hammer pop
    const pop = ctx.createOscillator();
    const pg = ctx.createGain();
    pop.type = "triangle";
    pop.frequency.setValueAtTime(280, now);
    pop.frequency.exponentialRampToValueAtTime(85, now + 0.09);
    pg.gain.setValueAtTime(0.18, now);
    pg.gain.exponentialRampToValueAtTime(0.001, now + 0.1);
    pop.connect(pg);
    pg.connect(this.compressor);
    pop.start(now);
    pop.stop(now + 0.11);

    // 4-note brass-like celebratory arpeggio
    const chord = [392.0, 493.88, 587.33, 783.99];
    chord.forEach((freq, idx) => {
      const t0 = now + 0.08 + idx * 0.085;
      const dur = idx === chord.length - 1 ? 0.55 : 0.24;
      const osc = ctx.createOscillator();
      const filt = ctx.createBiquadFilter();
      const g = ctx.createGain();
      osc.type = "sawtooth";
      osc.frequency.setValueAtTime(freq, t0);
      filt.type = "lowpass";
      filt.frequency.setValueAtTime(1900, t0);
      g.gain.setValueAtTime(0.001, t0);
      g.gain.linearRampToValueAtTime(0.1, t0 + 0.02);
      g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
      osc.connect(filt);
      filt.connect(g);
      g.connect(this.compressor);
      osc.start(t0);
      osc.stop(t0 + dur + 0.02);
    });
  }

  playFurniturePlace() {
    const ctx = this._ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(175 + Math.random() * 25, now);
    osc.frequency.exponentialRampToValueAtTime(68, now + 0.095);
    g.gain.setValueAtTime(0.16, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.11);
    osc.connect(g);
    g.connect(this.compressor);
    osc.start(now);
    osc.stop(now + 0.12);
  }

  playFurnitureRotate() {
    const ctx = this._ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    [0, 0.032].forEach((offset, idx) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = "square";
      osc.frequency.setValueAtTime(idx === 0 ? 880 : 1120, now + offset);
      g.gain.setValueAtTime(0.05, now + offset);
      g.gain.exponentialRampToValueAtTime(0.001, now + offset + 0.025);
      osc.connect(g);
      g.connect(this.compressor);
      osc.start(now + offset);
      osc.stop(now + offset + 0.03);
    });
  }

  playWaveEmote() {
    const ctx = this._ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    [659.25, 880, 1046.5].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = "triangle";
      const t0 = now + i * 0.055;
      osc.frequency.setValueAtTime(freq, t0);
      g.gain.setValueAtTime(0.08, t0);
      g.gain.exponentialRampToValueAtTime(0.001, t0 + 0.22);
      osc.connect(g);
      g.connect(this.compressor);
      osc.start(t0);
      osc.stop(t0 + 0.24);
    });
  }

  setAmbientLoop(mode = "street", timeOfDay = "morning") {
    this._ambientMode = mode;
    this._timeOfDay = timeOfDay;
    if (this._ambientTimer) {
      clearInterval(this._ambientTimer);
      this._ambientTimer = null;
    }
    if (mode === "none") return;
    this._ambientTimer = setInterval(() => {
      if (this.muted || (typeof document !== "undefined" && document.hidden)) return;
      const ctx = this.ctx;
      if (!ctx || ctx.state !== "running") return;
      if (this._ambientMode !== "street") return;
      const now = ctx.currentTime;
      if (this._timeOfDay === "night") {
        // Gentle nocturnal cricket chirp
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = "sine";
        osc.frequency.setValueAtTime(3950 + Math.random() * 220, now);
        g.gain.setValueAtTime(0.014, now);
        g.gain.exponentialRampToValueAtTime(0.0008, now + 0.11);
        osc.connect(g);
        g.connect(this.compressor);
        osc.start(now);
        osc.stop(now + 0.12);
      } else if (Math.random() < 0.65) {
        // Soft sunlit songbird chirp
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = "sine";
        const f0 = 1850 + Math.random() * 650;
        osc.frequency.setValueAtTime(f0, now);
        osc.frequency.exponentialRampToValueAtTime(f0 * 1.24, now + 0.08);
        g.gain.setValueAtTime(0.018, now);
        g.gain.exponentialRampToValueAtTime(0.0008, now + 0.12);
        osc.connect(g);
        g.connect(this.compressor);
        osc.start(now);
        osc.stop(now + 0.13);
      }
    }, 2800);
  }

  pause() {
    if (this._ambientTimer) {
      clearInterval(this._ambientTimer);
      this._ambientTimer = null;
    }
  }

  dispose() {
    this.pause();
    if (this.ctx) {
      try {
        this.ctx.close();
      } catch (_) {
        // ignore
      }
      this.ctx = null;
    }
  }
}
