// Procedural Web Audio Synthesizer & Studio Foley Engine for Standalone Class Pinboard
// Routes all synthesis through a DynamicsCompressorNode and procedural stereo ConvolverNode reverb bus.
// Zero external audio files, subtle per-trigger pitch/filter randomization.
// Strictly ZERO Unicode emojis and ZERO SVG elements anywhere in this module.

const MUTE_STORAGE_KEY = "funeng_pinboard_muted";
const HUB_MUTE_KEYS = ["funeng_muted", "arcade_muted", "hub_muted"];
const VOL_STORAGE_KEY = "funeng_pinboard_volume";

export class PinboardAudioEngine {
  constructor() {
    this.ctx = null;
    this.masterGain = null;
    this.compressor = null;
    this.dryBus = null;
    this.reverbSend = null;
    this.convolver = null;
    this.noiseBuffer = null;

    this.muted = this._readInitialMute();
    this.volume = this._readInitialVolume();
    this.unlocked = false;

    this._unlockHandler = () => {
      this.unlock();
    };
    if (typeof window !== "undefined") {
      window.addEventListener("pointerdown", this._unlockHandler, { passive: true });
      window.addEventListener("keydown", this._unlockHandler, { passive: true });
    }
  }

  _readInitialMute() {
    try {
      const own = localStorage.getItem(MUTE_STORAGE_KEY);
      if (own === "1" || own === "true") return true;
      if (own === "0" || own === "false") return false;
      for (const key of HUB_MUTE_KEYS) {
        const val = localStorage.getItem(key);
        if (val === "1" || val === "true") return true;
      }
    } catch {
      // Ignore storage restrictions
    }
    return false;
  }

  _readInitialVolume() {
    try {
      const raw = Number(localStorage.getItem(VOL_STORAGE_KEY));
      if (Number.isFinite(raw) && raw >= 0 && raw <= 1) return raw;
    } catch {
      // Ignore storage restrictions
    }
    return 0.78;
  }

  _ensureContext() {
    if (this.ctx) return this.ctx;
    if (typeof window === "undefined") return null;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return null;

    const ctx = new AudioCtx();
    this.ctx = ctx;

    this.compressor = ctx.createDynamicsCompressor();
    this.compressor.threshold.setValueAtTime(-16, ctx.currentTime);
    this.compressor.knee.setValueAtTime(18, ctx.currentTime);
    this.compressor.ratio.setValueAtTime(4.5, ctx.currentTime);
    this.compressor.attack.setValueAtTime(0.003, ctx.currentTime);
    this.compressor.release.setValueAtTime(0.18, ctx.currentTime);

    this.masterGain = ctx.createGain();
    this.masterGain.gain.setValueAtTime(this.muted ? 0 : this.volume, ctx.currentTime);

    this.dryBus = ctx.createGain();
    this.dryBus.gain.setValueAtTime(0.92, ctx.currentTime);

    this.reverbSend = ctx.createGain();
    this.reverbSend.gain.setValueAtTime(0.28, ctx.currentTime);

    this.convolver = ctx.createConvolver();
    this.convolver.buffer = this._buildStereoImpulse(ctx, 1.35, 2.9);

    this.dryBus.connect(this.compressor);
    this.reverbSend.connect(this.convolver);
    this.convolver.connect(this.compressor);
    this.compressor.connect(this.masterGain);
    this.masterGain.connect(ctx.destination);

    this.noiseBuffer = this._buildNoiseBuffer(ctx, 1.5);
    return ctx;
  }

  _buildStereoImpulse(ctx, durationSec = 1.35, decay = 2.9) {
    const rate = ctx.sampleRate;
    const len = Math.max(1, Math.floor(rate * durationSec));
    const buf = ctx.createBuffer(2, len, rate);
    for (let ch = 0; ch < 2; ch += 1) {
      const data = buf.getChannelData(ch);
      for (let i = 0; i < len; i += 1) {
        const t = i / len;
        const env = Math.pow(1 - t, decay);
        const early = i < rate * 0.035 ? Math.sin(i * (ch === 0 ? 0.09 : 0.11)) * 0.25 : 0;
        data[i] = ((Math.random() * 2 - 1) * 0.85 + early) * env;
      }
    }
    return buf;
  }

  _buildNoiseBuffer(ctx, durationSec = 1.5) {
    const rate = ctx.sampleRate;
    const len = Math.max(1, Math.floor(rate * durationSec));
    const buf = ctx.createBuffer(1, len, rate);
    const data = buf.getChannelData(0);
    let b0 = 0;
    let b1 = 0;
    let b2 = 0;
    for (let i = 0; i < len; i += 1) {
      const white = Math.random() * 2 - 1;
      b0 = 0.99765 * b0 + white * 0.099046;
      b1 = 0.963 * b1 + white * 0.2965164;
      b2 = 0.57 * b2 + white * 1.0526913;
      const pink = (b0 + b1 + b2 + white * 0.1848) * 0.22;
      data[i] = Math.max(-1, Math.min(1, pink * 0.65 + white * 0.35));
    }
    return buf;
  }

  unlock() {
    const ctx = this._ensureContext();
    if (!ctx) return;
    if (ctx.state === "suspended") {
      ctx.resume().catch(() => {});
    }
    this.unlocked = true;
  }

  setMuted(nextMuted) {
    this.muted = Boolean(nextMuted);
    try {
      localStorage.setItem(MUTE_STORAGE_KEY, this.muted ? "1" : "0");
    } catch {
      // Ignore storage errors
    }
    if (this.ctx && this.masterGain) {
      const now = this.ctx.currentTime;
      this.masterGain.gain.cancelScheduledValues(now);
      this.masterGain.gain.setTargetAtTime(this.muted ? 0 : this.volume, now, 0.02);
    }
    return this.muted;
  }

  toggleMute() {
    this.unlock();
    const next = this.setMuted(!this.muted);
    if (!next) this.playUiClick();
    return next;
  }

  setVolume(vol) {
    const clamped = Math.max(0, Math.min(1, Number(vol) || 0));
    this.volume = clamped;
    try {
      localStorage.setItem(VOL_STORAGE_KEY, String(clamped));
    } catch {
      // Ignore storage errors
    }
    if (clamped > 0 && this.muted) {
      this.muted = false;
      try {
        localStorage.setItem(MUTE_STORAGE_KEY, "0");
      } catch {
        // Ignore
      }
    }
    if (this.ctx && this.masterGain) {
      const now = this.ctx.currentTime;
      this.masterGain.gain.cancelScheduledValues(now);
      this.masterGain.gain.setTargetAtTime(this.muted ? 0 : this.volume, now, 0.02);
    }
  }

  _rand(min, max) {
    return min + Math.random() * (max - min);
  }

  _ready() {
    if (this.muted || this.volume <= 0.001) return null;
    const ctx = this._ensureContext();
    if (!ctx) return null;
    if (ctx.state === "suspended") {
      ctx.resume().catch(() => {});
    }
    return ctx;
  }

  _routeNode(node, { dry = 1, wet = 0.25, pan = 0 } = {}) {
    const ctx = this.ctx;
    let tail = node;
    if (typeof ctx.createStereoPanner === "function" && Math.abs(pan) > 0.01) {
      const panner = ctx.createStereoPanner();
      panner.pan.setValueAtTime(Math.max(-0.85, Math.min(0.85, pan)), ctx.currentTime);
      node.connect(panner);
      tail = panner;
    }
    if (dry > 0) {
      const dg = ctx.createGain();
      dg.gain.setValueAtTime(dry, ctx.currentTime);
      tail.connect(dg);
      dg.connect(this.dryBus);
    }
    if (wet > 0) {
      const wg = ctx.createGain();
      wg.gain.setValueAtTime(wet, ctx.currentTime);
      tail.connect(wg);
      wg.connect(this.reverbSend);
    }
  }

  _triggerNoise({ startOffset = 0, duration = 0.12, filterType = "bandpass", freq = 1800, freqEnd = null, q = 1.6, peak = 0.22, wet = 0.14, pan = 0 }) {
    const ctx = this.ctx;
    if (!ctx || !this.noiseBuffer) return;
    const t0 = ctx.currentTime + startOffset;

    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    src.playbackRate.setValueAtTime(this._rand(0.9, 1.14), t0);

    const filter = ctx.createBiquadFilter();
    filter.type = filterType;
    filter.frequency.setValueAtTime(freq, t0);
    if (freqEnd && freqEnd !== freq) {
      filter.frequency.exponentialRampToValueAtTime(Math.max(40, freqEnd), t0 + duration);
    }
    filter.Q.setValueAtTime(q, t0);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.linearRampToValueAtTime(peak, t0 + Math.min(0.012, duration * 0.25));
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + duration);

    src.connect(filter);
    filter.connect(gain);
    this._routeNode(gain, { dry: 1, wet, pan });

    const randOffset = this._rand(0, Math.max(0.05, 1.2 - duration));
    src.start(t0, randOffset, duration + 0.02);
    src.stop(t0 + duration + 0.03);
  }

  _triggerTone({ startOffset = 0, duration = 0.22, type = "sine", freq = 440, freqEnd = null, peak = 0.18, attack = 0.006, wet = 0.25, pan = 0 }) {
    const ctx = this.ctx;
    if (!ctx) return;
    const t0 = ctx.currentTime + startOffset;

    const osc = ctx.createOscillator();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (freqEnd && freqEnd !== freq) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(24, freqEnd), t0 + duration);
    }

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.linearRampToValueAtTime(peak, t0 + attack);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + duration);

    osc.connect(gain);
    this._routeNode(gain, { dry: 1, wet, pan });

    osc.start(t0);
    osc.stop(t0 + duration + 0.02);
  }

  // Crisp paper rustle + push-pin thwack / washi-tape rip / paperclip snap
  playPinNote(fastenerType = "pin_ruby", pan = 0) {
    const ctx = this._ready();
    if (!ctx) return;
    const jitter = this._rand(0.94, 1.07);

    // 1. Paper rustle flutter
    this._triggerNoise({
      startOffset: 0,
      duration: 0.13,
      filterType: "bandpass",
      freq: 1550 * jitter,
      freqEnd: 2650 * jitter,
      q: 1.35,
      peak: 0.22,
      wet: 0.12,
      pan
    });

    const fStr = String(fastenerType || "pin_ruby");
    if (fStr.startsWith("tape_")) {
      // Washi tape strip rip
      this._triggerNoise({
        startOffset: 0.045,
        duration: 0.16,
        filterType: "highpass",
        freq: 2600 * jitter,
        freqEnd: 4600 * jitter,
        q: 0.9,
        peak: 0.2,
        wet: 0.1,
        pan
      });
      this._triggerTone({
        startOffset: 0.16,
        duration: 0.08,
        type: "triangle",
        freq: 310 * jitter,
        freqEnd: 170 * jitter,
        peak: 0.16,
        wet: 0.1,
        pan
      });
    } else if (fStr === "paperclip") {
      // Crisp metallic paperclip snap
      this._triggerTone({
        startOffset: 0.06,
        duration: 0.11,
        type: "sine",
        freq: 2480 * jitter,
        freqEnd: 2120 * jitter,
        peak: 0.13,
        attack: 0.002,
        wet: 0.22,
        pan
      });
      this._triggerTone({
        startOffset: 0.062,
        duration: 0.09,
        type: "triangle",
        freq: 3890 * jitter,
        peak: 0.08,
        attack: 0.002,
        wet: 0.2,
        pan
      });
    } else {
      // 3D Glossy Push-Pin sharp cork thwack
      this._triggerTone({
        startOffset: 0.065,
        duration: 0.095,
        type: "sine",
        freq: 240 * jitter,
        freqEnd: 78 * jitter,
        peak: 0.34,
        attack: 0.002,
        wet: 0.12,
        pan
      });
      this._triggerNoise({
        startOffset: 0.063,
        duration: 0.042,
        filterType: "bandpass",
        freq: 3200 * jitter,
        q: 2.6,
        peak: 0.26,
        wet: 0.09,
        pan
      });
    }
  }

  // Mechanical dual-curtain SLR shutter click + soft flash harmonic chime for Add Picture
  playCameraShutter() {
    const ctx = this._ready();
    if (!ctx) return;
    const jitter = this._rand(0.96, 1.05);

    // First curtain snap
    this._triggerNoise({
      startOffset: 0,
      duration: 0.026,
      filterType: "bandpass",
      freq: 3400 * jitter,
      q: 2.4,
      peak: 0.32,
      wet: 0.08
    });
    this._triggerTone({
      startOffset: 0,
      duration: 0.022,
      type: "square",
      freq: 920 * jitter,
      freqEnd: 360 * jitter,
      peak: 0.12,
      attack: 0.001,
      wet: 0.05
    });

    // Second curtain release
    this._triggerNoise({
      startOffset: 0.042,
      duration: 0.032,
      filterType: "bandpass",
      freq: 2650 * jitter,
      q: 2.1,
      peak: 0.27,
      wet: 0.1
    });

    // Soft flash capacitor harmonic chime
    const notes = [1046.5, 1318.5, 1567.98, 2093.0];
    notes.forEach((f, idx) => {
      this._triggerTone({
        startOffset: 0.07 + idx * 0.024,
        duration: 0.36,
        type: idx % 2 === 0 ? "sine" : "triangle",
        freq: f * jitter,
        peak: 0.075 - idx * 0.01,
        attack: 0.01,
        wet: 0.45,
        pan: (idx - 1.5) * 0.2
      });
    });
  }

  // Soft paper lift & cork release when picking up a note
  playPickup(pan = 0) {
    const ctx = this._ready();
    if (!ctx) return;
    const jitter = this._rand(0.95, 1.06);
    this._triggerNoise({
      startOffset: 0,
      duration: 0.075,
      filterType: "bandpass",
      freq: 1400 * jitter,
      freqEnd: 2400 * jitter,
      q: 1.5,
      peak: 0.16,
      wet: 0.08,
      pan
    });
    this._triggerTone({
      startOffset: 0.005,
      duration: 0.075,
      type: "sine",
      freq: 185 * jitter,
      freqEnd: 290 * jitter,
      peak: 0.17,
      attack: 0.004,
      wet: 0.08,
      pan
    });
  }

  // Soft cork/wood thud when dropping a dragged note
  playDrop(pan = 0) {
    const ctx = this._ready();
    if (!ctx) return;
    const jitter = this._rand(0.94, 1.06);
    this._triggerTone({
      startOffset: 0,
      duration: 0.11,
      type: "sine",
      freq: 168 * jitter,
      freqEnd: 64 * jitter,
      peak: 0.3,
      attack: 0.003,
      wet: 0.12,
      pan
    });
    this._triggerNoise({
      startOffset: 0.004,
      duration: 0.065,
      filterType: "lowpass",
      freq: 1100 * jitter,
      freqEnd: 420 * jitter,
      q: 1.0,
      peak: 0.17,
      wet: 0.08,
      pan
    });
  }

  // Warm harmonic stamp reaction chime + ink pad thump
  playReaction(type = "star", pan = 0) {
    const ctx = this._ready();
    if (!ctx) return;
    const jitter = this._rand(0.985, 1.015);

    // Subtle rubber stamp thump
    this._triggerTone({
      startOffset: 0,
      duration: 0.06,
      type: "sine",
      freq: 195 * jitter,
      freqEnd: 92 * jitter,
      peak: 0.19,
      attack: 0.002,
      wet: 0.08,
      pan
    });

    const chords = {
      star: [523.25, 659.25, 783.99, 1046.5],
      applause: [587.33, 739.99, 880.0, 1174.66],
      lightbulb: [659.25, 830.61, 987.77, 1318.51],
      heart: [440.0, 554.37, 659.25, 880.0]
    };
    const freqs = chords[type] || chords.star;
    freqs.forEach((f, idx) => {
      this._triggerTone({
        startOffset: 0.015 + idx * 0.032,
        duration: 0.34 + idx * 0.04,
        type: idx === freqs.length - 1 ? "triangle" : "sine",
        freq: f * jitter,
        peak: 0.1 - idx * 0.012,
        attack: 0.008,
        wet: 0.4,
        pan: pan + (idx - 1.5) * 0.12
      });
    });
  }

  // Warm major-9th studio chord chime when a teacher spotlights a note
  playSpotlight() {
    const ctx = this._ready();
    if (!ctx) return;
    const chord = [261.63, 329.63, 392.0, 493.88, 587.33, 783.99];
    chord.forEach((f, idx) => {
      this._triggerTone({
        startOffset: idx * 0.042,
        duration: 0.78,
        type: idx % 2 === 0 ? "sine" : "triangle",
        freq: f,
        peak: 0.11 - idx * 0.01,
        attack: 0.018,
        wet: 0.55,
        pan: (idx - 2.5) * 0.18
      });
    });
  }

  // Gentle classroom broadcast bell when starting or ending a class session
  playSessionBell(mode = "start") {
    const ctx = this._ready();
    if (!ctx) return;
    const seq =
      mode === "end"
        ? [783.99, 659.25, 523.25]
        : [523.25, 659.25, 783.99, 1046.5];
    seq.forEach((f, idx) => {
      const offset = idx * 0.13;
      this._triggerTone({
        startOffset: offset,
        duration: 0.68,
        type: "sine",
        freq: f,
        peak: 0.15,
        attack: 0.008,
        wet: 0.52,
        pan: (idx - 1) * 0.15
      });
      // Bell overtone shimmer
      this._triggerTone({
        startOffset: offset,
        duration: 0.32,
        type: "triangle",
        freq: f * 2.0,
        peak: 0.045,
        attack: 0.004,
        wet: 0.48,
        pan: (idx - 1) * 0.15
      });
    });
  }

  playDeleteDust() {
    const ctx = this._ready();
    if (!ctx) return;
    this._triggerNoise({
      startOffset: 0,
      duration: 0.18,
      filterType: "bandpass",
      freq: 1900,
      freqEnd: 520,
      q: 1.1,
      peak: 0.18,
      wet: 0.2
    });
  }

  playThemeSwitch() {
    const ctx = this._ready();
    if (!ctx) return;
    const jitter = this._rand(0.97, 1.03);
    this._triggerNoise({
      startOffset: 0,
      duration: 0.14,
      filterType: "bandpass",
      freq: 950 * jitter,
      freqEnd: 2100 * jitter,
      q: 1.4,
      peak: 0.12,
      wet: 0.25
    });
    this._triggerTone({
      startOffset: 0.02,
      duration: 0.2,
      type: "sine",
      freq: 587.33 * jitter,
      freqEnd: 880 * jitter,
      peak: 0.08,
      attack: 0.01,
      wet: 0.35
    });
  }

  playUiClick() {
    const ctx = this._ready();
    if (!ctx) return;
    const jitter = this._rand(0.95, 1.06);
    this._triggerTone({
      startOffset: 0,
      duration: 0.042,
      type: "triangle",
      freq: 760 * jitter,
      freqEnd: 460 * jitter,
      peak: 0.09,
      attack: 0.002,
      wet: 0.06
    });
  }

  // Crisp paper-snap + airy whoosh on 2.5D Post Reveal card-flip
  playCardFlip(pan = 0) {
    const ctx = this._ready();
    if (!ctx) return;
    const jitter = this._rand(0.95, 1.06);
    this._triggerNoise({
      startOffset: 0,
      duration: 0.14,
      filterType: "bandpass",
      freq: 820 * jitter,
      freqEnd: 2900 * jitter,
      q: 1.25,
      peak: 0.25,
      wet: 0.16,
      pan
    });
    this._triggerTone({
      startOffset: 0.075,
      duration: 0.09,
      type: "triangle",
      freq: 420 * jitter,
      freqEnd: 780 * jitter,
      peak: 0.15,
      attack: 0.003,
      wet: 0.24,
      pan
    });
  }

  // Mechanical cassette tape deck button clunk (REC / PLAY / STOP)
  playCassetteClunk(mode = "engage") {
    const ctx = this._ready();
    if (!ctx) return;
    const down = mode !== "stop";
    this._triggerNoise({
      startOffset: 0,
      duration: 0.032,
      filterType: "bandpass",
      freq: down ? 2200 : 1750,
      q: 2.2,
      peak: 0.28,
      wet: 0.06
    });
    this._triggerTone({
      startOffset: 0.004,
      duration: 0.055,
      type: "square",
      freq: down ? 320 : 240,
      freqEnd: down ? 135 : 98,
      peak: 0.16,
      attack: 0.002,
      wet: 0.05
    });
    if (down) {
      // Subtle capstan pinch-roller engagement click
      this._triggerTone({
        startOffset: 0.038,
        duration: 0.045,
        type: "triangle",
        freq: 640,
        freqEnd: 520,
        peak: 0.09,
        attack: 0.002,
        wet: 0.08
      });
    }
  }

  // Royal wax-stamp thud + golden major-9th bell cascade for Teacher Mastery Seal
  playMasterySeal() {
    const ctx = this._ready();
    if (!ctx) return;
    this._triggerTone({
      startOffset: 0,
      duration: 0.12,
      type: "sine",
      freq: 175,
      freqEnd: 62,
      peak: 0.34,
      attack: 0.002,
      wet: 0.15
    });
    const notes = [523.25, 659.25, 783.99, 987.77, 1174.66, 1567.98];
    notes.forEach((f, idx) => {
      this._triggerTone({
        startOffset: 0.035 + idx * 0.045,
        duration: 0.72,
        type: idx % 2 === 0 ? "sine" : "triangle",
        freq: f,
        peak: 0.12 - idx * 0.012,
        attack: 0.01,
        wet: 0.55,
        pan: (idx - 2.5) * 0.18
      });
    });
  }

  // Bright gold-foil sticker pop for 3-Sticker Dot Voting
  playDotSticker(pan = 0) {
    const ctx = this._ready();
    if (!ctx) return;
    const jitter = this._rand(0.96, 1.05);
    this._triggerTone({
      startOffset: 0,
      duration: 0.085,
      type: "sine",
      freq: 540 * jitter,
      freqEnd: 1120 * jitter,
      peak: 0.16,
      attack: 0.003,
      wet: 0.25,
      pan
    });
  }

  // Green check stamp chime when accepting a Peer Proofreading Slip (+3 Coins)
  playProofreadStamp() {
    const ctx = this._ready();
    if (!ctx) return;
    this._triggerTone({ startOffset: 0, duration: 0.065, type: "sine", freq: 210, freqEnd: 88, peak: 0.22, attack: 0.002, wet: 0.1 });
    this._triggerTone({ startOffset: 0.03, duration: 0.26, type: "triangle", freq: 659.25, peak: 0.12, attack: 0.006, wet: 0.35 });
    this._triggerTone({ startOffset: 0.09, duration: 0.34, type: "sine", freq: 880.0, peak: 0.13, attack: 0.006, wet: 0.4 });
  }

  // Crimson warning buzzer alert when a student triggers the -50 Coins profanity filter
  playProfanityBuzzer() {
    const ctx = this._ready();
    if (!ctx) return;
    [0, 0.19].forEach((offset) => {
      this._triggerTone({
        startOffset: offset,
        duration: 0.16,
        type: "sawtooth",
        freq: 146.83,
        freqEnd: 130.81,
        peak: 0.22,
        attack: 0.004,
        wet: 0.18
      });
      this._triggerTone({
        startOffset: offset,
        duration: 0.16,
        type: "square",
        freq: 155.56,
        freqEnd: 138.59,
        peak: 0.14,
        attack: 0.004,
        wet: 0.16
      });
    });
  }

  destroy() {
    if (typeof window !== "undefined") {
      window.removeEventListener("pointerdown", this._unlockHandler);
      window.removeEventListener("keydown", this._unlockHandler);
    }
    if (this.ctx && typeof this.ctx.close === "function") {
      this.ctx.close().catch(() => {});
      this.ctx = null;
    }
  }
}
