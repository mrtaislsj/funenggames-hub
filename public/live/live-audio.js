// Procedural Web Audio Synthesizer for LIVE Room Stage & Game Modes
// AudioContext -> [Dry + Stereo Algorithmic Reverb Bus] -> DynamicsCompressorNode -> Master Gain
// Strictly ZERO external audio files, ZERO Unicode emojis, and ZERO SVG elements.

const STORAGE_VOL_KEY = "slsj_live_master_vol";
const STORAGE_MUTE_KEY = "slsj_live_muted";

export class LiveAudioEngine {
  constructor() {
    this.ctx = null;
    this.masterGain = null;
    this.compressor = null;
    this.dryBus = null;
    this.reverbSend = null;
    this.convolver = null;
    this.noiseBuffer = null;
    this.cueDryBus = null;
    this.cueWetBus = null;
    this.cueBus = null;
    this._cueVoices = new Set();
    this._cueTimers = new Set();

    let savedVol = 0.78;
    let savedMute = false;
    try {
      const rawV = window.localStorage?.getItem(STORAGE_VOL_KEY);
      if (rawV !== null && Number.isFinite(Number(rawV))) {
        savedVol = Math.max(0, Math.min(1, Number(rawV)));
      }
      savedMute = window.localStorage?.getItem(STORAGE_MUTE_KEY) === "1";
    } catch {
      // Ignore storage errors in private browsing
    }

    this.volume = savedVol;
    this.muted = savedMute;

    // Quantized 6-Stem Live Synchronized Sequencer State
    this.stemGains = null;
    this.stemLevels = {
      percussion: 0,
      bass: 0,
      woodwinds: 0,
      strings: 0,
      brass: 0,
      lead: 0
    };
    this.stemRunning = false;
    this.stemLoopAllowed = true;
    this.stemBpm = 114;
    this.stemStep = 0;
    this.stemNextTime = 0;
    this.stemTimer = null;
    this._lightStemProfile =
      typeof navigator !== "undefined" &&
      (Number(navigator.maxTouchPoints) > 1 || (Number(navigator.hardwareConcurrency) > 0 && Number(navigator.hardwareConcurrency) <= 4));

    this._unlockBound = () => this.unlock();
    if (typeof window !== "undefined") {
      window.addEventListener("pointerdown", this._unlockBound, { passive: true });
      window.addEventListener("keydown", this._unlockBound, { passive: true });
    }
  }

  _buildGraph() {
    if (this.ctx) return this.ctx;
    const AudioCtx = typeof window !== "undefined" ? window.AudioContext || window.webkitAudioContext : null;
    if (!AudioCtx) return null;

    const ac = new AudioCtx();
    this.ctx = ac;

    this.compressor = ac.createDynamicsCompressor();
    this.compressor.threshold.setValueAtTime(-16, ac.currentTime);
    this.compressor.knee.setValueAtTime(18, ac.currentTime);
    this.compressor.ratio.setValueAtTime(6, ac.currentTime);
    this.compressor.attack.setValueAtTime(0.003, ac.currentTime);
    this.compressor.release.setValueAtTime(0.18, ac.currentTime);

    this.masterGain = ac.createGain();
    this.masterGain.gain.setValueAtTime(this.muted ? 0 : this.volume, ac.currentTime);

    this.dryBus = ac.createGain();
    this.dryBus.gain.setValueAtTime(0.92, ac.currentTime);

    this.reverbSend = ac.createGain();
    this.reverbSend.gain.setValueAtTime(0.28, ac.currentTime);

    this.convolver = ac.createConvolver();
    this.convolver.buffer = this._createStereoImpulse(ac, 1.35, 2.8);

    this.dryBus.connect(this.compressor);
    this.reverbSend.connect(this.convolver);
    this.convolver.connect(this.compressor);
    this.compressor.connect(this.masterGain);
    this.masterGain.connect(ac.destination);

    this.noiseBuffer = this._createNoiseBuffer(ac, 1.8);
    this._initCueBuses(ac);

    this.stemGains = {};
    for (const stem of ["percussion", "bass", "woodwinds", "strings", "brass", "lead"]) {
      const g = ac.createGain();
      g.gain.setValueAtTime(this.stemLevels[stem] || 0, ac.currentTime);
      g.connect(this.dryBus);
      const rev = ac.createGain();
      rev.gain.setValueAtTime(stem === "percussion" || stem === "bass" ? 0.14 : 0.34, ac.currentTime);
      g.connect(rev);
      rev.connect(this.reverbSend);
      this.stemGains[stem] = g;
    }

    return ac;
  }

  _createStereoImpulse(ac, durationSec = 1.3, decay = 2.6) {
    const rate = ac.sampleRate;
    const len = Math.max(1, Math.floor(rate * durationSec));
    const buf = ac.createBuffer(2, len, rate);
    for (let ch = 0; ch < 2; ch += 1) {
      const data = buf.getChannelData(ch);
      for (let i = 0; i < len; i += 1) {
        const t = i / len;
        const env = Math.pow(1 - t, decay);
        data[i] = (Math.random() * 2 - 1) * env * (i < rate * 0.025 ? 0.55 : 1);
      }
    }
    return buf;
  }

  _createNoiseBuffer(ac, durationSec = 1.8) {
    const len = Math.max(1, Math.floor(ac.sampleRate * durationSec));
    const buf = ac.createBuffer(1, len, ac.sampleRate);
    const data = buf.getChannelData(0);
    let b0 = 0;
    let b1 = 0;
    let b2 = 0;
    for (let i = 0; i < len; i += 1) {
      const white = Math.random() * 2 - 1;
      b0 = 0.997 * b0 + white * 0.029;
      b1 = 0.985 * b1 + white * 0.032;
      b2 = 0.95 * b2 + white * 0.048;
      data[i] = Math.max(-1, Math.min(1, (b0 + b1 + b2 + white * 0.42) * 0.85));
    }
    return buf;
  }

  unlock() {
    const ac = this._buildGraph();
    if (ac && ac.state === "suspended") {
      ac.resume().catch(() => {});
    }
    return ac;
  }

  _ready() {
    if (this.muted || this.volume <= 0.001) return null;
    return this.unlock();
  }

  _jitter(amount = 0.04) {
    return 1 + (Math.random() * 2 - 1) * amount;
  }

  isEnabled() {
    return !this.muted;
  }

  isMuted() {
    return this.muted;
  }

  getVolume() {
    return this.volume;
  }

  setVolume(nextVol) {
    this.volume = Math.max(0, Math.min(1, Number(nextVol) || 0));
    if (this.volume > 0 && this.muted) {
      this.muted = false;
    }
    try {
      window.localStorage?.setItem(STORAGE_VOL_KEY, String(this.volume));
      window.localStorage?.setItem(STORAGE_MUTE_KEY, this.muted ? "1" : "0");
    } catch {
      // Ignore storage errors
    }
    if (this.ctx && this.masterGain) {
      this.masterGain.gain.setTargetAtTime(this.muted ? 0 : this.volume, this.ctx.currentTime, 0.015);
    }
  }

  setMuted(flag) {
    this.muted = Boolean(flag);
    try {
      window.localStorage?.setItem(STORAGE_MUTE_KEY, this.muted ? "1" : "0");
    } catch {
      // Ignore storage errors
    }
    if (this.ctx && this.masterGain) {
      this.masterGain.gain.setTargetAtTime(this.muted ? 0 : this.volume, this.ctx.currentTime, 0.015);
    }
    if (!this.muted) {
      this.play("lock_in");
    }
    return !this.muted;
  }

  toggle() {
    return this.setMuted(!this.muted);
  }

  _initCueBuses(ac) {
    if (!ac || !this.dryBus || !this.reverbSend) return;
    const dry = ac.createGain();
    dry.gain.setValueAtTime(1, ac.currentTime);
    dry.connect(this.dryBus);
    const wet = ac.createGain();
    wet.gain.setValueAtTime(1, ac.currentTime);
    wet.connect(this.reverbSend);
    this.cueDryBus = dry;
    this.cueWetBus = wet;
    this.cueBus = dry;
  }

  _trackCueVoice(src) {
    if (!src) return;
    this._cueVoices.add(src);
    src.onended = () => {
      this._cueVoices.delete(src);
    };
  }

  playDelayed(delayMs, kind, opts = {}) {
    const ms = Math.max(0, Number(delayMs) || 0);
    if (ms <= 0) {
      this.play(kind, opts);
      return null;
    }
    const id = setTimeout(() => {
      this._cueTimers.delete(id);
      this.play(kind, opts);
    }, ms);
    this._cueTimers.add(id);
    return id;
  }

  cancelPendingCues() {
    for (const tid of this._cueTimers) {
      clearTimeout(tid);
    }
    this._cueTimers.clear();

    for (const v of this._cueVoices) {
      try {
        v.onended = null;
        v.stop(0);
      } catch {
        // Already stopped
      }
      try {
        v.disconnect();
      } catch {
        // Ignore disconnect error
      }
    }
    this._cueVoices.clear();

    if (this.ctx && (this.cueDryBus || this.cueWetBus)) {
      const oldDry = this.cueDryBus;
      const oldWet = this.cueWetBus;
      this._initCueBuses(this.ctx);
      const t = this.ctx.currentTime;
      for (const oldBus of [oldDry, oldWet]) {
        if (!oldBus) continue;
        try {
          oldBus.gain.cancelScheduledValues(t);
          oldBus.gain.setValueAtTime(0.0001, t);
          oldBus.disconnect();
        } catch {
          // Ignore old bus teardown errors
        }
      }
    }
  }

  hasCue(kind) {
    return LIVE_AUDIO_CUE_IDS.has(String(kind || ""));
  }

  _connectOut(node, wet = 0.2, panVal = 0) {
    const ac = this.ctx;
    let outNode = node;
    if (typeof ac.createStereoPanner === "function" && Math.abs(panVal) > 0.01) {
      const panner = ac.createStereoPanner();
      panner.pan.setValueAtTime(Math.max(-1, Math.min(1, panVal)), ac.currentTime);
      node.connect(panner);
      outNode = panner;
    }
    outNode.connect(this.cueDryBus || this.dryBus);
    if (wet > 0.01) {
      const send = ac.createGain();
      send.gain.setValueAtTime(wet, ac.currentTime);
      outNode.connect(send);
      send.connect(this.cueWetBus || this.reverbSend);
    }
  }

  _osc({
    type = "triangle",
    freq = 440,
    endFreq = null,
    dur = 0.14,
    gain = 0.12,
    attack = 0.004,
    delay = 0,
    filterType = "lowpass",
    filterFreq = 5200,
    filterEndFreq = null,
    q = 1,
    wet = 0.2,
    pan = 0
  }) {
    const ac = this._ready();
    if (!ac) return;
    const t0 = ac.currentTime + delay;
    const osc = ac.createOscillator();
    const filt = ac.createBiquadFilter();
    const amp = ac.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(Math.max(16, freq), t0);
    if (endFreq && endFreq > 12) {
      osc.frequency.exponentialRampToValueAtTime(endFreq, t0 + dur);
    }

    filt.type = filterType;
    filt.frequency.setValueAtTime(Math.max(40, filterFreq), t0);
    filt.Q.setValueAtTime(q, t0);
    if (filterEndFreq && filterEndFreq > 40) {
      filt.frequency.exponentialRampToValueAtTime(filterEndFreq, t0 + dur);
    }

    amp.gain.setValueAtTime(0.0001, t0);
    amp.gain.linearRampToValueAtTime(gain, t0 + attack);
    amp.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);

    osc.connect(filt);
    filt.connect(amp);
    this._connectOut(amp, wet, pan);

    this._trackCueVoice(osc);
    osc.start(t0);
    osc.stop(t0 + dur + 0.03);
  }

  _noise({
    dur = 0.22,
    gain = 0.16,
    attack = 0.004,
    delay = 0,
    filterType = "bandpass",
    filterFreq = 900,
    filterEndFreq = null,
    q = 1.4,
    wet = 0.25,
    pan = 0
  }) {
    const ac = this._ready();
    if (!ac || !this.noiseBuffer) return;
    const t0 = ac.currentTime + delay;
    const src = ac.createBufferSource();
    src.buffer = this.noiseBuffer;
    src.playbackRate.setValueAtTime(this._jitter(0.12), t0);

    const filt = ac.createBiquadFilter();
    filt.type = filterType;
    filt.frequency.setValueAtTime(Math.max(40, filterFreq), t0);
    filt.Q.setValueAtTime(q, t0);
    if (filterEndFreq && filterEndFreq > 40) {
      filt.frequency.exponentialRampToValueAtTime(filterEndFreq, t0 + dur);
    }

    const amp = ac.createGain();
    amp.gain.setValueAtTime(0.0001, t0);
    amp.gain.linearRampToValueAtTime(gain, t0 + attack);
    amp.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);

    src.connect(filt);
    filt.connect(amp);
    this._connectOut(amp, wet, pan);

    this._trackCueVoice(src);
    src.start(t0, Math.random() * 0.4);
    src.stop(t0 + dur + 0.03);
  }

  _fmClang({ carrier = 320, modRatio = 2.41, modIndex = 240, dur = 0.28, gain = 0.12, delay = 0, wet = 0.32, pan = 0 }) {
    const ac = this._ready();
    if (!ac) return;
    const t0 = ac.currentTime + delay;
    const car = ac.createOscillator();
    const mod = ac.createOscillator();
    const modGain = ac.createGain();
    const amp = ac.createGain();

    const j = this._jitter(0.045);
    car.type = "sine";
    car.frequency.setValueAtTime(carrier * j, t0);
    mod.type = "triangle";
    mod.frequency.setValueAtTime(carrier * modRatio * j, t0);

    modGain.gain.setValueAtTime(modIndex, t0);
    modGain.gain.exponentialRampToValueAtTime(1, t0 + dur * 0.85);

    amp.gain.setValueAtTime(0.0001, t0);
    amp.gain.linearRampToValueAtTime(gain, t0 + 0.003);
    amp.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);

    mod.connect(modGain);
    modGain.connect(car.frequency);
    car.connect(amp);
    this._connectOut(amp, wet, pan);

    this._trackCueVoice(mod);
    this._trackCueVoice(car);
    mod.start(t0);
    car.start(t0);
    mod.stop(t0 + dur + 0.03);
    car.stop(t0 + dur + 0.03);
  }

  play(kind, opts = {}) {
    const ac = this._ready();
    if (!ac) return;
    const j = this._jitter(0.04);
    const pan = Number(opts.pan) || 0;

    switch (kind) {
      // --- TACTILE UI & TENSION CUES ---
      case "lock":
      case "lock_in":
        this._noise({ dur: 0.025, gain: 0.09, filterType: "highpass", filterFreq: 2400, wet: 0.05, pan });
        this._osc({ type: "triangle", freq: 620 * j, endFreq: 930 * j, dur: 0.085, gain: 0.1, wet: 0.18, pan });
        break;

      case "tick":
      case "countdown_tick": {
        const urgency = Math.max(1, Math.min(5, Number(opts.urgency) || 2));
        const subF = 68 + urgency * 10;
        this._osc({ type: "sine", freq: subF * 1.4, endFreq: subF * 0.65, dur: 0.11, gain: 0.14, wet: 0.08 });
        this._osc({ type: "square", freq: (820 + urgency * 95) * j, dur: 0.04, gain: 0.045, filterFreq: 2800, wet: 0.12 });
        break;
      }

      case "join":
        this._osc({ type: "triangle", freq: 523.25 * j, dur: 0.1, gain: 0.09, wet: 0.25 });
        this._osc({ type: "triangle", freq: 783.99 * j, dur: 0.15, gain: 0.1, delay: 0.065, wet: 0.3 });
        break;

      case "reveal":
      case "reveal_swell":
        [261.63, 329.63, 392.0, 523.25, 659.25].forEach((f, idx) => {
          this._osc({
            type: idx % 2 === 0 ? "sawtooth" : "triangle",
            freq: f * this._jitter(0.008),
            dur: 0.58,
            attack: 0.06 + idx * 0.02,
            gain: 0.055,
            filterFreq: 650,
            filterEndFreq: 4400,
            wet: 0.48,
            pan: (idx - 2) * 0.22
          });
        });
        break;

      case "podium":
      case "victory_climax":
        [523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((f, idx) => {
          this._osc({
            type: "sawtooth",
            freq: f,
            dur: idx === 4 ? 0.65 : 0.24,
            delay: idx * 0.095,
            gain: 0.085,
            filterFreq: 3800,
            wet: 0.45,
            pan: (idx - 2) * 0.18
          });
        });
        this._osc({ type: "sine", freq: 130.81, endFreq: 65.4, dur: 0.6, gain: 0.18, delay: 0.36, wet: 0.2 });
        break;

      case "penalty":
      case "defeat_climax":
        this._osc({ type: "sawtooth", freq: 196 * j, endFreq: 98, dur: 0.34, gain: 0.12, filterFreq: 900, wet: 0.3 });
        this._osc({ type: "sawtooth", freq: 146.8 * j, endFreq: 62, dur: 0.46, delay: 0.16, gain: 0.13, filterFreq: 720, wet: 0.35 });
        break;

      // --- HEAVY IMPACTS & EXPLOSIONS ---
      case "boulder_launch":
        this._noise({ dur: 0.28, gain: 0.15, filterType: "bandpass", filterFreq: 340, filterEndFreq: 1200, wet: 0.22, pan });
        this._osc({ type: "triangle", freq: 110 * j, endFreq: 240, dur: 0.22, gain: 0.11, pan });
        break;

      case "boulder_smash":
      case "meteor_shatter":
      case "boss_slam":
        this._osc({ type: "sine", freq: 145 * j, endFreq: 28, dur: 0.38, gain: 0.26, wet: 0.18, pan });
        this._noise({ dur: 0.42, gain: 0.22, filterType: "bandpass", filterFreq: 720, filterEndFreq: 180, q: 0.9, wet: 0.42, pan });
        this._fmClang({ carrier: 210, modRatio: 3.17, modIndex: 180, dur: 0.22, gain: 0.09, pan });
        break;

      case "crystal_shatter":
        [1480, 1960, 2480, 3120].forEach((f, i) => {
          this._fmClang({ carrier: f, modRatio: 1.73, modIndex: 420, dur: 0.32, gain: 0.07, delay: i * 0.03, wet: 0.5, pan });
        });
        this._osc({ type: "sine", freq: 120, endFreq: 32, dur: 0.42, gain: 0.22 });
        break;

      case "reactor_blast":
        this._osc({ type: "sine", freq: 180, endFreq: 26, dur: 0.52, gain: 0.28, wet: 0.25 });
        this._osc({ type: "sawtooth", freq: 420 * j, endFreq: 75, dur: 0.45, gain: 0.14, filterFreq: 3200, filterEndFreq: 220, wet: 0.45 });
        this._noise({ dur: 0.5, gain: 0.22, filterType: "lowpass", filterFreq: 2400, filterEndFreq: 240, wet: 0.45 });
        break;

      case "blast_door_slam":
        this._osc({ type: "sine", freq: 130, endFreq: 30, dur: 0.36, gain: 0.26, wet: 0.2 });
        this._fmClang({ carrier: 145, modRatio: 2.76, modIndex: 310, dur: 0.38, gain: 0.15, wet: 0.45 });
        this._noise({ dur: 0.26, gain: 0.16, filterType: "bandpass", filterFreq: 480, wet: 0.35 });
        break;

      // --- ENERGY & SCI-FI ---
      case "plasma_hum":
      case "charge_sweep":
        this._osc({
          type: "sawtooth",
          freq: 180 * j,
          endFreq: 680 * j,
          dur: 0.34,
          attack: 0.04,
          gain: 0.09,
          filterFreq: 500,
          filterEndFreq: 3800,
          q: 3.5,
          wet: 0.32,
          pan
        });
        break;

      case "laser_zap":
      case "railgun_volley":
        this._osc({
          type: "sawtooth",
          freq: 1450 * j,
          endFreq: 165,
          dur: 0.16,
          gain: 0.11,
          filterFreq: 4600,
          q: 2.2,
          wet: 0.24,
          pan
        });
        this._noise({ dur: 0.08, gain: 0.08, filterType: "highpass", filterFreq: 1800, wet: 0.15, pan });
        break;

      case "tractor_snap":
        this._osc({ type: "sawtooth", freq: 320, endFreq: 1680, dur: 0.18, gain: 0.13, q: 4, wet: 0.3 });
        this._noise({ dur: 0.32, gain: 0.2, delay: 0.12, filterType: "bandpass", filterFreq: 2200, filterEndFreq: 400, wet: 0.45 });
        this._fmClang({ carrier: 880, modRatio: 2.13, modIndex: 500, dur: 0.28, delay: 0.12, gain: 0.11 });
        break;

      case "shield_tap":
        this._fmClang({ carrier: 640 * j, modRatio: 1.5, modIndex: 160, dur: 0.11, gain: 0.09, wet: 0.22 });
        break;

      case "shield_block":
        [440, 659.25, 880, 1318.5].forEach((f, i) => {
          this._fmClang({ carrier: f, modRatio: 2.0, modIndex: 220, dur: 0.35, delay: i * 0.02, gain: 0.08, wet: 0.48 });
        });
        this._osc({ type: "sine", freq: 110, endFreq: 45, dur: 0.28, gain: 0.2 });
        break;

      case "telegraph_alarm":
        for (let i = 0; i < 3; i += 1) {
          this._osc({
            type: "sawtooth",
            freq: 440,
            endFreq: 587.33,
            dur: 0.16,
            delay: i * 0.2,
            gain: 0.1,
            filterFreq: 2200,
            wet: 0.3
          });
        }
        break;

      // --- MECHANICAL & PHYSICAL ---
      case "mech_clang":
      case "weld_spark":
        this._fmClang({ carrier: 370 * j, modRatio: 2.83, modIndex: 380, dur: 0.24, gain: 0.12, pan });
        this._noise({ dur: 0.14, gain: 0.11, filterType: "highpass", filterFreq: 2800, wet: 0.2, pan });
        break;

      case "winch_ratchet":
      case "minecart_rail":
        for (let i = 0; i < 3; i += 1) {
          this._fmClang({ carrier: (520 + i * 70) * j, modRatio: 3.1, modIndex: 180, dur: 0.055, delay: i * 0.048, gain: 0.08, wet: 0.12 });
        }
        break;

      case "canyon_jump":
        this._osc({ type: "triangle", freq: 240, endFreq: 960, dur: 0.38, attack: 0.03, gain: 0.14, wet: 0.4 });
        this._noise({ dur: 0.34, gain: 0.12, filterType: "bandpass", filterFreq: 900, filterEndFreq: 2600, wet: 0.35 });
        break;

      case "oar_splash":
        this._noise({
          dur: 0.22,
          attack: 0.015,
          gain: 0.13,
          filterType: "bandpass",
          filterFreq: 750 * j,
          filterEndFreq: 280,
          q: 1.2,
          wet: 0.26,
          pan
        });
        break;

      case "sync_drum":
        this._osc({ type: "sine", freq: 125 * j, endFreq: 46, dur: 0.34, gain: 0.24, wet: 0.32 });
        this._noise({ dur: 0.12, gain: 0.12, filterType: "bandpass", filterFreq: 360, wet: 0.25 });
        break;

      case "peg_chime": {
        const notes = [587.33, 659.25, 783.99, 880, 1046.5, 1174.66];
        const pick = notes[Math.floor(Math.random() * notes.length)];
        this._fmClang({ carrier: pick * j, modRatio: 2.0, modIndex: 130, dur: 0.16, gain: 0.085, wet: 0.32, pan });
        break;
      }

      case "rope_strain":
        this._osc({ type: "sawtooth", freq: 95 * j, endFreq: 132 * j, dur: 0.15, gain: 0.08, filterFreq: 540, pan });
        break;

      case "mega_yank_snap":
        this._noise({ dur: 0.18, gain: 0.2, filterType: "bandpass", filterFreq: 1800, filterEndFreq: 420, wet: 0.35, pan });
        this._osc({ type: "sine", freq: 160, endFreq: 34, dur: 0.34, gain: 0.25, pan });
        this._osc({ type: "sawtooth", freq: 330, endFreq: 880, dur: 0.22, gain: 0.11, pan });
        break;

      case "grapple_zip":
        this._osc({ type: "triangle", freq: 380 * j, endFreq: 1240 * j, dur: 0.16, gain: 0.095, wet: 0.22, pan });
        this._fmClang({ carrier: 980, modRatio: 2.4, modIndex: 200, dur: 0.09, delay: 0.13, gain: 0.08, pan });
        break;

      // --- LIQUID, KITCHEN & ATMOSPHERIC ---
      case "bubble_pop":
        this._osc({ type: "sine", freq: 340 * j, endFreq: 860 * j, dur: 0.085, gain: 0.1, wet: 0.2, pan });
        break;

      case "potion_overflow":
        [523.25, 659.25, 783.99, 987.77, 1318.5].forEach((f, i) => {
          this._osc({ type: "sine", freq: f * j, endFreq: f * 1.12, dur: 0.24, delay: i * 0.045, gain: 0.09, wet: 0.45, pan });
        });
        break;

      case "slime_splat":
        this._osc({ type: "sawtooth", freq: 240 * j, endFreq: 78, dur: 0.24, gain: 0.12, filterFreq: 680, q: 4.5, pan });
        this._noise({ dur: 0.18, gain: 0.11, filterType: "bandpass", filterFreq: 420, q: 2.5, pan });
        break;

      case "broth_sizzle":
      case "steam_hiss":
        this._noise({
          dur: 0.28,
          attack: 0.03,
          gain: 0.11,
          filterType: "highpass",
          filterFreq: 3200 * j,
          wet: 0.22,
          pan
        });
        break;

      case "register_ding":
        this._fmClang({ carrier: 1567.98, modRatio: 2.0, modIndex: 180, dur: 0.36, gain: 0.11, wet: 0.4 });
        this._fmClang({ carrier: 2093.0, modRatio: 2.0, modIndex: 210, dur: 0.48, delay: 0.075, gain: 0.12, wet: 0.45 });
        break;

      case "burner_whoosh":
        this._noise({
          dur: 0.32,
          attack: 0.04,
          gain: 0.15,
          filterType: "bandpass",
          filterFreq: 320,
          filterEndFreq: 920,
          q: 0.9,
          wet: 0.24,
          pan
        });
        break;

      case "thunder_crack":
        this._noise({ dur: 0.48, gain: 0.22, filterType: "lowpass", filterFreq: 1900, filterEndFreq: 160, wet: 0.5 });
        this._osc({ type: "sine", freq: 95, endFreq: 28, dur: 0.45, gain: 0.22 });
        break;

      // --- CLASSIC CHAMPIONSHIP STAGE & SHARED MULTIPLAYER (MODE B) FOLEY ---
      case "spotlight_on":
        this._osc({ type: "sine", freq: 110, endFreq: 220, dur: 0.14, gain: 0.14, wet: 0.3, pan });
        this._fmClang({ carrier: 880 * j, modRatio: 1.5, modIndex: 90, dur: 0.16, gain: 0.06, wet: 0.35, pan });
        break;

      case "confetti_burst":
        this._noise({ dur: 0.16, gain: 0.16, filterType: "bandpass", filterFreq: 1400, filterEndFreq: 3200, wet: 0.3, pan });
        [523.25, 659.25, 783.99, 1046.5].forEach((f, idx) => {
          this._osc({ type: "triangle", freq: f * j, dur: 0.22, delay: idx * 0.04, gain: 0.075, wet: 0.38, pan });
        });
        break;

      case "correct_chime":
        [523.25, 659.25, 783.99].forEach((f, idx) => {
          this._osc({ type: idx === 2 ? "sine" : "triangle", freq: f * j, dur: 0.16, delay: idx * 0.055, gain: 0.11, wet: 0.28, pan });
        });
        break;

      case "wrong_buzz":
        this._osc({ type: "sawtooth", freq: 235 * j, endFreq: 155, dur: 0.18, gain: 0.1, filterFreq: 950, wet: 0.2, pan });
        this._osc({ type: "triangle", freq: 162 * j, endFreq: 112, dur: 0.24, delay: 0.09, gain: 0.11, wet: 0.24, pan });
        break;

      case "anti_spam":
        this._osc({ type: "square", freq: 320, dur: 0.065, gain: 0.065, filterFreq: 1800, wet: 0.1 });
        this._osc({ type: "square", freq: 275, dur: 0.085, delay: 0.085, gain: 0.065, filterFreq: 1600, wet: 0.1 });
        break;

      case "phase2_unlock":
        [440, 554.37, 880].forEach((f, idx) => {
          this._osc({ type: idx === 2 ? "triangle" : "square", freq: f * j, dur: idx === 2 ? 0.22 : 0.1, delay: idx * 0.06, gain: 0.085, filterFreq: 3200, wet: 0.26 });
        });
        break;

      case "dragon_roar":
        this._osc({ type: "sawtooth", freq: 122 * j, endFreq: 54, dur: 0.46, gain: 0.18, filterFreq: 680, filterEndFreq: 210, wet: 0.42, pan });
        this._noise({ dur: 0.4, gain: 0.16, filterType: "bandpass", filterFreq: 480, filterEndFreq: 190, q: 1.1, wet: 0.38, pan });
        break;

      case "sword_impact": {
        const isCrit = Boolean(opts.crit);
        this._noise({ dur: 0.09, gain: 0.14, filterType: "highpass", filterFreq: 2500, wet: 0.18, pan });
        this._fmClang({ carrier: (isCrit ? 920 : 580) * j, modRatio: 2.37, modIndex: 280, dur: 0.18, gain: 0.11, wet: 0.28, pan });
        this._osc({ type: "sine", freq: 135, endFreq: 42, dur: 0.18, gain: isCrit ? 0.22 : 0.14, pan });
        if (isCrit) {
          this._osc({ type: "triangle", freq: 1318.5, endFreq: 1760, dur: 0.22, delay: 0.035, gain: 0.11, wet: 0.4, pan });
        }
        break;
      }

      case "lane_whoosh":
        this._noise({ dur: 0.11, gain: 0.095, filterType: "bandpass", filterFreq: 900, filterEndFreq: 2100, wet: 0.18, pan });
        this._osc({ type: "sine", freq: 320 * j, endFreq: 490 * j, dur: 0.095, gain: 0.075, wet: 0.15, pan });
        break;

      case "turbo_sweep":
        this._osc({ type: "sawtooth", freq: 210 * j, endFreq: 820 * j, dur: 0.3, gain: 0.1, filterFreq: 800, filterEndFreq: 4600, q: 2.4, wet: 0.34, pan });
        this._noise({ dur: 0.26, gain: 0.11, filterType: "bandpass", filterFreq: 1200, filterEndFreq: 3400, wet: 0.28, pan });
        break;

      case "pickaxe_clink":
      case "chest_creak":
        this._fmClang({ carrier: 1180 * j, modRatio: 2.71, modIndex: 310, dur: 0.16, gain: 0.095, wet: 0.3, pan });
        this._osc({ type: "sawtooth", freq: 195 * j, endFreq: 265, dur: 0.11, gain: 0.065, filterFreq: 950, pan });
        break;

      case "coin_cascade": {
        const notes = [987.77, 1174.66, 1318.51, 1567.98, 1975.53];
        const cnt = Math.min(5, Math.max(2, Number(opts.count) || 4));
        for (let i = 0; i < cnt; i += 1) {
          this._fmClang({ carrier: notes[i] * j, modRatio: 2.0, modIndex: 140, dur: 0.15, delay: i * 0.052, gain: 0.09, wet: 0.36, pan });
        }
        break;
      }

      case "steal_alarm":
        this._osc({ type: "square", freq: 660, endFreq: 880, dur: 0.1, gain: 0.085, filterFreq: 2600, wet: 0.22 });
        this._osc({ type: "square", freq: 880, endFreq: 660, dur: 0.11, delay: 0.11, gain: 0.085, filterFreq: 2600, wet: 0.22 });
        break;

      case "tile_capture":
        this._osc({ type: "sine", freq: 190 * j, endFreq: 85, dur: 0.14, gain: 0.16, wet: 0.18, pan });
        this._osc({ type: "triangle", freq: 523.25 * j, endFreq: 659.25, dur: 0.16, delay: 0.05, gain: 0.1, wet: 0.3, pan });
        break;

      case "watchtower_build":
      case "triumph_horn":
        [261.63, 392.0, 523.25].forEach((f, idx) => {
          this._osc({ type: "sawtooth", freq: f * j, dur: 0.32, delay: idx * 0.07, gain: 0.08, filterFreq: 2200, wet: 0.42, pan });
        });
        this._osc({ type: "sine", freq: 130.81, endFreq: 65.4, dur: 0.24, gain: 0.16 });
        break;

      case "elemental_beam":
        this._osc({ type: "sawtooth", freq: 360 * j, endFreq: 960 * j, dur: 0.28, gain: 0.095, filterFreq: 1200, filterEndFreq: 4800, q: 2.8, wet: 0.36, pan });
        this._osc({ type: "sine", freq: 720 * j, endFreq: 1320 * j, dur: 0.26, delay: 0.035, gain: 0.1, wet: 0.4, pan });
        break;

      // --- EXTENDED 50-MODE PROCEDURAL FOLEY LIBRARY ---
      case "crowd_cheer":
        this._noise({ dur: 0.65, attack: 0.08, gain: 0.14, filterType: "bandpass", filterFreq: 950, filterEndFreq: 1650, q: 0.85, wet: 0.45, pan });
        this._noise({ dur: 0.55, attack: 0.12, delay: 0.05, gain: 0.1, filterType: "bandpass", filterFreq: 1850, filterEndFreq: 1200, q: 1.1, wet: 0.45, pan: -pan });
        break;

      case "glass_harp": {
        const chord = [587.33, 739.99, 880, 1174.66, 1479.98];
        chord.forEach((f, idx) => {
          this._osc({ type: "sine", freq: f * j, dur: 0.42, attack: 0.015, delay: idx * 0.055, gain: 0.08, wet: 0.55, pan: (idx - 2) * 0.18 });
          this._fmClang({ carrier: f * 2, modRatio: 1.5, modIndex: 75, dur: 0.24, delay: idx * 0.055, gain: 0.035, wet: 0.5 });
        });
        break;
      }

      case "domino_clack": {
        const stepPitch = Math.min(16, Math.max(0, Number(opts.step) || 0));
        const f = (420 + stepPitch * 46) * j;
        this._fmClang({ carrier: f, modRatio: 2.38, modIndex: 190, dur: 0.09, gain: 0.1, wet: 0.22, pan });
        this._noise({ dur: 0.03, gain: 0.07, filterType: "bandpass", filterFreq: 1600 + stepPitch * 90, wet: 0.1, pan });
        break;
      }

      case "domino_gong":
        this._fmClang({ carrier: 130.81, modRatio: 1.414, modIndex: 320, dur: 1.15, gain: 0.22, wet: 0.62, pan });
        this._fmClang({ carrier: 261.63, modRatio: 2.828, modIndex: 210, dur: 0.9, delay: 0.02, gain: 0.12, wet: 0.58, pan });
        this._osc({ type: "sine", freq: 65.4, endFreq: 58, dur: 0.95, gain: 0.24, wet: 0.35 });
        break;

      case "paper_fold":
        this._noise({ dur: 0.13, attack: 0.01, gain: 0.12, filterType: "bandpass", filterFreq: 2100 * j, filterEndFreq: 3800, q: 1.6, wet: 0.16, pan });
        this._osc({ type: "triangle", freq: 660 * j, endFreq: 880 * j, dur: 0.09, delay: 0.04, gain: 0.07, wet: 0.22, pan });
        break;

      case "puppet_clack":
      case "pentatonic_pluck": {
        const pent = [392.0, 440.0, 523.25, 587.33, 659.25, 783.99];
        const note = pent[Math.floor(Math.random() * pent.length)];
        this._fmClang({ carrier: 820 * j, modRatio: 2.9, modIndex: 140, dur: 0.055, gain: 0.09, wet: 0.14, pan });
        this._osc({ type: "triangle", freq: note * j, endFreq: note * 0.992, dur: 0.26, attack: 0.003, gain: 0.11, filterFreq: 2800, filterEndFreq: 800, wet: 0.34, pan });
        break;
      }

      case "magnet_clink": {
        const mass = Math.max(0.6, Math.min(2.2, Number(opts.mass) || 1));
        this._fmClang({ carrier: (780 / mass) * j, modRatio: 2.17, modIndex: 240, dur: 0.14, gain: 0.11, wet: 0.24, pan });
        this._osc({ type: "sine", freq: 110 / mass, endFreq: 58, dur: 0.14, gain: 0.14, pan });
        break;
      }

      case "whistle_drop":
        this._osc({ type: "sine", freq: 1280 * j, endFreq: 260, dur: 0.34, attack: 0.015, gain: 0.09, wet: 0.28, pan });
        break;

      case "piano_plonk":
        [130.81, 166.0, 198.4, 277.18].forEach((f, idx) => {
          this._fmClang({ carrier: f * j, modRatio: 2.02, modIndex: 190, dur: 0.42, delay: idx * 0.012, gain: 0.09, wet: 0.35, pan });
        });
        break;

      case "rubber_squeak":
        this._osc({ type: "sine", freq: 920 * j, endFreq: 1480 * j, dur: 0.075, gain: 0.1, wet: 0.15, pan });
        this._osc({ type: "sine", freq: 1420 * j, endFreq: 860 * j, dur: 0.085, delay: 0.07, gain: 0.09, wet: 0.15, pan });
        break;

      case "wood_creak":
        this._osc({ type: "sawtooth", freq: 115 * j, endFreq: 84, dur: 0.24, gain: 0.085, filterFreq: 420, q: 3.2, wet: 0.2, pan });
        break;

      case "kite_twang":
        this._noise({ dur: 0.26, attack: 0.04, gain: 0.1, filterType: "bandpass", filterFreq: 1100, filterEndFreq: 2400, wet: 0.28, pan });
        this._osc({ type: "sawtooth", freq: 440 * j, endFreq: 659.25 * j, dur: 0.22, gain: 0.085, filterFreq: 2600, wet: 0.35, pan });
        break;

      case "sonar_ping":
        this._osc({ type: "sine", freq: 1174.66 * j, dur: 0.48, attack: 0.006, gain: 0.12, filterFreq: 2200, wet: 0.65, pan });
        this._osc({ type: "sine", freq: 1174.66 * j, dur: 0.34, delay: 0.24, gain: 0.045, filterFreq: 1400, wet: 0.72, pan });
        break;

      case "hull_groan":
        this._osc({ type: "sawtooth", freq: 68 * j, endFreq: 52, dur: 0.55, attack: 0.08, gain: 0.14, filterFreq: 260, q: 2.6, wet: 0.48, pan });
        break;

      case "foghorn_drone":
        this._osc({ type: "sawtooth", freq: 87.31 * j, endFreq: 82.41, dur: 0.72, attack: 0.09, gain: 0.16, filterFreq: 380, q: 1.8, wet: 0.55, pan });
        this._osc({ type: "triangle", freq: 130.81 * j, endFreq: 123.47, dur: 0.68, attack: 0.09, gain: 0.1, filterFreq: 520, wet: 0.55, pan });
        break;

      case "breaker_snap":
        this._noise({ dur: 0.04, gain: 0.16, filterType: "bandpass", filterFreq: 1900, wet: 0.15, pan });
        this._fmClang({ carrier: 280 * j, modRatio: 3.2, modIndex: 280, dur: 0.12, gain: 0.13, wet: 0.22, pan });
        this._osc({ type: "sawtooth", freq: 120, endFreq: 240, dur: 0.2, delay: 0.04, gain: 0.08, filterFreq: 1200, wet: 0.28, pan });
        break;

      case "sour_trombone":
        this._osc({ type: "sawtooth", freq: 233.08 * j, endFreq: 196.0, dur: 0.22, gain: 0.12, filterFreq: 920, wet: 0.3, pan });
        this._osc({ type: "sawtooth", freq: 185.0 * j, endFreq: 130.81, dur: 0.38, delay: 0.2, gain: 0.13, filterFreq: 760, wet: 0.35, pan });
        break;

      case "ant_marimba": {
        const notes = [523.25, 659.25, 783.99, 1046.5];
        notes.forEach((f, idx) => {
          this._osc({ type: "sine", freq: f * j, dur: 0.11, attack: 0.002, delay: idx * 0.048, gain: 0.1, wet: 0.2, pan });
        });
        break;
      }

      case "sneaker_thump":
        this._osc({ type: "sine", freq: 92, endFreq: 32, dur: 0.28, gain: 0.24, filterFreq: 220, wet: 0.2, pan });
        break;

      case "stealth_pluck":
        this._osc({ type: "triangle", freq: 293.66 * j, dur: 0.12, attack: 0.003, gain: 0.11, filterFreq: 1400, wet: 0.24, pan });
        this._osc({ type: "triangle", freq: 349.23 * j, dur: 0.12, attack: 0.003, delay: 0.11, gain: 0.1, filterFreq: 1500, wet: 0.24, pan });
        break;

      case "claw_servo":
        this._osc({ type: "sawtooth", freq: 220 * j, endFreq: 310 * j, dur: 0.22, gain: 0.075, filterFreq: 1150, q: 2.5, wet: 0.15, pan });
        break;

      case "prize_chute":
        this._fmClang({ carrier: 240, modRatio: 2.4, modIndex: 200, dur: 0.18, gain: 0.13, wet: 0.25, pan });
        [523.25, 659.25, 783.99, 1046.5].forEach((f, idx) => {
          this._osc({ type: "triangle", freq: f, dur: 0.18, delay: 0.1 + idx * 0.05, gain: 0.09, wet: 0.35, pan });
        });
        break;

      case "pinball_flipper":
        this._noise({ dur: 0.035, gain: 0.13, filterType: "bandpass", filterFreq: 1500, wet: 0.12, pan });
        this._osc({ type: "triangle", freq: 190 * j, endFreq: 420 * j, dur: 0.08, gain: 0.13, wet: 0.14, pan });
        break;

      case "bumper_bell": {
        const bells = [1046.5, 1318.51, 1567.98, 2093.0];
        const b = bells[Math.floor(Math.random() * bells.length)];
        this._fmClang({ carrier: b * j, modRatio: 2.0, modIndex: 220, dur: 0.22, gain: 0.11, wet: 0.38, pan });
        break;
      }

      case "gyro_clank":
        this._fmClang({ carrier: 1320 * j, modRatio: 2.63, modIndex: 380, dur: 0.16, gain: 0.12, wet: 0.28, pan });
        this._osc({ type: "sawtooth", freq: 640, endFreq: 980, dur: 0.12, gain: 0.08, filterFreq: 3400, pan });
        break;

      case "gavel_slam":
        this._osc({ type: "sine", freq: 165, endFreq: 48, dur: 0.16, gain: 0.22, wet: 0.24, pan });
        this._fmClang({ carrier: 480 * j, modRatio: 2.9, modIndex: 170, dur: 0.1, gain: 0.11, wet: 0.24, pan });
        break;

      case "ticker_bell":
        this._fmClang({ carrier: 1760 * j, modRatio: 2.01, modIndex: 260, dur: 0.35, gain: 0.11, wet: 0.4, pan });
        break;

      // --- MATERIAL FOLEY (previously unmapped cues that fell back to a generic beep) ---
      case "vault_ratchet":
        // Brushed-brass pawl clicking across a toothed ratchet wheel
        for (let k = 0; k < 5; k += 1) {
          this._noise({ dur: 0.018, gain: 0.1, filterType: "bandpass", filterFreq: 3200 * j, q: 6, delay: k * 0.045, wet: 0.08, pan });
          this._fmClang({ carrier: 1240 * j, modRatio: 3.5, modIndex: 90, dur: 0.05, gain: 0.04, delay: k * 0.045, wet: 0.12, pan });
        }
        break;

      case "glass_chime":
        // Optical crystal: inharmonic partials with long shimmer tail
        [1.0, 2.76, 5.4].forEach((r, idx) => {
          this._osc({ type: "sine", freq: 1320 * r * j, dur: 0.9 - idx * 0.2, gain: 0.06 / (idx + 1), attack: 0.002, wet: 0.55, pan: pan + (idx - 1) * 0.2 });
        });
        break;

      case "gong_strike":
        // Brass gong: low FM bloom + sub thump + slow shimmer
        this._osc({ type: "sine", freq: 92 * j, endFreq: 70, dur: 1.4, gain: 0.2, attack: 0.01, wet: 0.5, pan });
        this._fmClang({ carrier: 184 * j, modRatio: 1.414, modIndex: 320, dur: 1.2, gain: 0.1, wet: 0.6, pan });
        this._noise({ dur: 0.9, gain: 0.05, filterType: "bandpass", filterFreq: 2400, q: 3, attack: 0.05, wet: 0.6, pan });
        break;

      case "metal_slam":
        // Heavy steel door / clamp slam
        this._osc({ type: "sine", freq: 120 * j, endFreq: 36, dur: 0.32, gain: 0.24, wet: 0.2, pan });
        this._fmClang({ carrier: 260 * j, modRatio: 3.73, modIndex: 260, dur: 0.4, gain: 0.1, wet: 0.36, pan });
        this._noise({ dur: 0.12, gain: 0.14, filterType: "highpass", filterFreq: 1800, wet: 0.2, pan });
        break;

      case "servo_whir":
        // Geared motor spin-up and settle
        this._osc({ type: "sawtooth", freq: 140 * j, endFreq: 420, dur: 0.38, gain: 0.05, filterFreq: 1400, filterEndFreq: 3000, q: 4, wet: 0.12, pan });
        this._osc({ type: "square", freq: 280 * j, endFreq: 840, dur: 0.38, gain: 0.018, filterFreq: 2200, wet: 0.1, pan });
        break;

      case "solenoid_flipper":
        // Coil kick + plastic flipper bat thwack
        this._osc({ type: "sine", freq: 210 * j, endFreq: 70, dur: 0.07, gain: 0.2, wet: 0.08, pan });
        this._noise({ dur: 0.04, gain: 0.15, filterType: "bandpass", filterFreq: 1600, q: 2, wet: 0.1, pan });
        break;

      case "string_twang":
        // Taut kite line plucked by the wind
        this._osc({ type: "sawtooth", freq: 196 * j, dur: 0.5, gain: 0.07, filterFreq: 2400, filterEndFreq: 500, q: 2, wet: 0.3, pan });
        this._osc({ type: "triangle", freq: 196.8 * j, dur: 0.5, gain: 0.05, wet: 0.3, pan: pan + 0.15 });
        break;

      case "surf_wash":
        // Rolling wave: slow-swelling filtered noise
        this._noise({ dur: 1.3, gain: 0.16, attack: 0.45, filterType: "lowpass", filterFreq: 500, filterEndFreq: 2200, q: 0.7, wet: 0.45, pan });
        this._noise({ dur: 0.8, gain: 0.06, attack: 0.5, delay: 0.4, filterType: "highpass", filterFreq: 3800, wet: 0.5, pan: -pan });
        break;

      case "wet_sand":
        // Packing damp sand with a palm
        this._noise({ dur: 0.12, gain: 0.16, filterType: "lowpass", filterFreq: 700, q: 1.2, wet: 0.1, pan });
        this._osc({ type: "sine", freq: 90 * j, endFreq: 60, dur: 0.1, gain: 0.08, wet: 0.05, pan });
        break;

      case "wood_clack":
        // Hardwood block knock
        this._osc({ type: "triangle", freq: 880 * j, endFreq: 640, dur: 0.06, gain: 0.12, filterType: "bandpass", filterFreq: 1200, q: 5, wet: 0.16, pan });
        this._noise({ dur: 0.02, gain: 0.08, filterType: "bandpass", filterFreq: 2600, q: 4, wet: 0.1, pan });
        break;

      case "drum_sync":
        // Dragon-boat drum: tight membrane hit with low body
        this._osc({ type: "sine", freq: 110 * j, endFreq: 52, dur: 0.26, gain: 0.26, wet: 0.24, pan });
        this._noise({ dur: 0.05, gain: 0.12, filterType: "bandpass", filterFreq: 900, q: 1.5, wet: 0.2, pan });
        break;

      case "mecha_dock":
        // Hydraulic hiss + armour plate bolt-on clunk
        this._noise({ dur: 0.36, gain: 0.1, filterType: "highpass", filterFreq: 2600, filterEndFreq: 5200, wet: 0.2, pan });
        this._fmClang({ carrier: 150 * j, modRatio: 2.2, modIndex: 200, dur: 0.3, gain: 0.12, delay: 0.18, wet: 0.3, pan });
        this._osc({ type: "sine", freq: 80, endFreq: 40, dur: 0.24, gain: 0.18, delay: 0.18, wet: 0.15, pan });
        break;

      case "potion_bubble":
        // Viscous cauldron bubbles rising and popping
        for (let k = 0; k < 3; k += 1) {
          const f = (260 + Math.random() * 220) * j;
          this._osc({ type: "sine", freq: f, endFreq: f * 2.2, dur: 0.07, gain: 0.07, delay: k * 0.07 + Math.random() * 0.03, filterFreq: 1800, wet: 0.3, pan });
        }
        break;

      case "reactor_surge":
        // Plasma core charge: rising detuned saws + crackle
        this._osc({ type: "sawtooth", freq: 70 * j, endFreq: 280, dur: 0.6, gain: 0.07, filterFreq: 500, filterEndFreq: 3600, q: 3, wet: 0.3, pan });
        this._osc({ type: "sawtooth", freq: 71.5 * j, endFreq: 286, dur: 0.6, gain: 0.06, filterFreq: 500, filterEndFreq: 3600, q: 3, wet: 0.3, pan: -pan });
        this._noise({ dur: 0.4, gain: 0.06, delay: 0.25, filterType: "highpass", filterFreq: 4200, wet: 0.25, pan });
        break;

      // --- PHASE 3A BATCH A DEDICATED MATERIAL FOLEY ---
      case "prism_chime":
        [987.77, 1318.51, 1975.53].forEach((f, idx) => {
          this._osc({ type: "sine", freq: f * j, dur: 0.52 - idx * 0.08, delay: idx * 0.04, gain: 0.075, wet: 0.55, pan: pan + (idx - 1) * 0.16 });
        });
        break;

      case "domino_click":
        this._fmClang({ carrier: 620 * j, modRatio: 2.42, modIndex: 175, dur: 0.085, gain: 0.1, wet: 0.2, pan });
        this._noise({ dur: 0.025, gain: 0.075, filterType: "bandpass", filterFreq: 2100, wet: 0.08, pan });
        break;

      case "gong_resonance":
        this._fmClang({ carrier: 146.83 * j, modRatio: 1.414, modIndex: 290, dur: 1.1, gain: 0.18, wet: 0.6, pan });
        this._osc({ type: "sine", freq: 73.42, endFreq: 65.4, dur: 0.95, gain: 0.22, wet: 0.35, pan });
        break;

      case "neon_zap":
      case "plasma_zap":
        this._osc({ type: "sawtooth", freq: 920 * j, endFreq: 210, dur: 0.14, gain: 0.1, filterFreq: 3800, q: 3.2, wet: 0.24, pan });
        this._noise({ dur: 0.07, gain: 0.08, filterType: "highpass", filterFreq: 2600, wet: 0.16, pan });
        break;

      case "combo_chime":
        [587.33, 739.99, 880, 1174.66].forEach((f, idx) => {
          this._osc({ type: "triangle", freq: f * j, dur: 0.16, delay: idx * 0.042, gain: 0.09, wet: 0.3, pan });
        });
        break;

      case "sumo_bump":
        this._osc({ type: "sine", freq: 148 * j, endFreq: 42, dur: 0.24, gain: 0.24, wet: 0.18, pan });
        this._fmClang({ carrier: 310 * j, modRatio: 1.85, modIndex: 210, dur: 0.16, gain: 0.1, wet: 0.26, pan });
        break;

      case "ring_out":
        this._osc({ type: "sawtooth", freq: 520 * j, endFreq: 86, dur: 0.36, gain: 0.12, filterFreq: 2200, filterEndFreq: 320, wet: 0.36, pan });
        this._fmClang({ carrier: 240, modRatio: 2.7, modIndex: 240, dur: 0.26, delay: 0.12, gain: 0.11, wet: 0.32, pan });
        break;

      case "sand_pack":
        this._noise({ dur: 0.11, gain: 0.15, filterType: "lowpass", filterFreq: 780, q: 1.1, wet: 0.1, pan });
        this._osc({ type: "sine", freq: 96 * j, endFreq: 58, dur: 0.1, gain: 0.1, wet: 0.06, pan });
        break;

      case "tide_crash":
      case "wave_wash":
        this._noise({ dur: 0.72, attack: 0.12, gain: 0.16, filterType: "bandpass", filterFreq: 620, filterEndFreq: 1950, q: 0.8, wet: 0.42, pan });
        break;

      case "crab_snap":
        for (let k = 0; k < 2; k += 1) {
          this._osc({ type: "triangle", freq: (1180 + k * 190) * j, endFreq: 680, dur: 0.045, delay: k * 0.055, gain: 0.1, wet: 0.12, pan });
        }
        break;

      case "baton_whoosh":
        this._noise({ dur: 0.15, attack: 0.02, gain: 0.11, filterType: "bandpass", filterFreq: 880, filterEndFreq: 2600, wet: 0.2, pan });
        this._osc({ type: "triangle", freq: 659.25 * j, endFreq: 987.77 * j, dur: 0.12, delay: 0.04, gain: 0.09, wet: 0.26, pan });
        break;

      case "flame_surge":
      case "lantern_whoosh":
        this._noise({ dur: 0.28, attack: 0.035, gain: 0.14, filterType: "bandpass", filterFreq: 380, filterEndFreq: 1350, q: 1.1, wet: 0.26, pan });
        this._osc({ type: "sawtooth", freq: 140 * j, endFreq: 280, dur: 0.22, gain: 0.065, filterFreq: 900, wet: 0.22, pan });
        break;

      case "stadium_cheer":
        this._noise({ dur: 0.52, attack: 0.07, gain: 0.13, filterType: "bandpass", filterFreq: 1050, filterEndFreq: 1750, q: 0.9, wet: 0.42, pan });
        this._osc({ type: "triangle", freq: 523.25 * j, endFreq: 783.99 * j, dur: 0.2, gain: 0.08, wet: 0.3, pan });
        break;

      case "bamboo_clack":
        this._osc({ type: "triangle", freq: 940 * j, endFreq: 590, dur: 0.055, gain: 0.12, filterType: "bandpass", filterFreq: 1450, q: 4.5, wet: 0.18, pan });
        break;

      case "chime_spark":
      case "gold_chime":
        [1046.5, 1318.51, 1567.98, 2093.0].forEach((f, idx) => {
          this._fmClang({ carrier: f * j, modRatio: 2.0, modIndex: 110, dur: 0.22, delay: idx * 0.038, gain: 0.075, wet: 0.42, pan });
        });
        break;

      case "coil_hum":
      case "power_hum":
        this._osc({ type: "sawtooth", freq: 120 * j, endFreq: 180 * j, dur: 0.28, attack: 0.03, gain: 0.085, filterFreq: 680, q: 2.8, wet: 0.22, pan });
        this._osc({ type: "sine", freq: 240 * j, endFreq: 360 * j, dur: 0.24, gain: 0.06, wet: 0.2, pan });
        break;

      case "metal_clang":
        this._fmClang({ carrier: 420 * j, modRatio: 2.71, modIndex: 310, dur: 0.28, gain: 0.13, wet: 0.32, pan });
        this._osc({ type: "sine", freq: 128, endFreq: 48, dur: 0.2, gain: 0.16, pan });
        break;

      case "wind_whoosh":
      case "ring_whoosh":
        this._noise({ dur: 0.32, attack: 0.05, gain: 0.12, filterType: "bandpass", filterFreq: 640, filterEndFreq: 2100, q: 1.2, wet: 0.3, pan });
        break;

      case "spark_snap":
      case "spark_crackle":
        for (let k = 0; k < 3; k += 1) {
          this._noise({ dur: 0.03, gain: 0.11, delay: k * 0.035, filterType: "highpass", filterFreq: 3100, wet: 0.14, pan });
        }
        this._osc({ type: "square", freq: 1260 * j, endFreq: 480, dur: 0.09, gain: 0.065, filterFreq: 3200, pan });
        break;

      case "vault_click":
      case "gantry_click":
        this._noise({ dur: 0.02, gain: 0.12, filterType: "bandpass", filterFreq: 2900, q: 5, wet: 0.08, pan });
        this._fmClang({ carrier: 1120 * j, modRatio: 2.5, modIndex: 150, dur: 0.09, gain: 0.095, wet: 0.18, pan });
        break;

      case "gear_grind":
        for (let k = 0; k < 4; k += 1) {
          this._fmClang({ carrier: (380 + k * 35) * j, modRatio: 3.15, modIndex: 200, dur: 0.055, delay: k * 0.042, gain: 0.075, wet: 0.14, pan });
        }
        break;

      case "bolt_slide":
        this._noise({ dur: 0.14, gain: 0.12, filterType: "bandpass", filterFreq: 950, filterEndFreq: 480, wet: 0.16, pan });
        this._osc({ type: "sine", freq: 140, endFreq: 52, dur: 0.18, delay: 0.06, gain: 0.2, wet: 0.2, pan });
        break;

      case "alarm_blip":
        this._osc({ type: "square", freq: 880 * j, dur: 0.075, gain: 0.075, filterFreq: 2600, wet: 0.16, pan });
        this._osc({ type: "square", freq: 1174.66 * j, dur: 0.085, delay: 0.09, gain: 0.075, filterFreq: 2800, wet: 0.16, pan });
        break;

      case "bell_buoy":
        this._fmClang({ carrier: 698.46 * j, modRatio: 2.01, modIndex: 185, dur: 0.65, gain: 0.12, wet: 0.52, pan });
        break;

      case "grid_surge":
        [261.63, 329.63, 392.0, 523.25].forEach((f, idx) => {
          this._osc({ type: "sawtooth", freq: f * j, dur: 0.24, delay: idx * 0.04, gain: 0.07, filterFreq: 2800, wet: 0.34, pan });
        });
        break;

      case "bubble_burst":
        for (let k = 0; k < 3; k += 1) {
          const bf = (320 + k * 140) * j;
          this._osc({ type: "sine", freq: bf, endFreq: bf * 2.1, dur: 0.075, delay: k * 0.048, gain: 0.085, wet: 0.28, pan });
        }
        break;

      case "leaf_rustle":
        this._noise({ dur: 0.14, attack: 0.015, gain: 0.11, filterType: "bandpass", filterFreq: 2400 * j, filterEndFreq: 3900, q: 1.5, wet: 0.15, pan });
        break;

      case "march_thump":
        this._osc({ type: "sine", freq: 118 * j, endFreq: 46, dur: 0.14, gain: 0.18, wet: 0.14, pan });
        this._osc({ type: "triangle", freq: 392 * j, dur: 0.08, delay: 0.03, gain: 0.07, wet: 0.18, pan });
        break;

      case "crumb_pop":
      case "capsule_pop":
        this._osc({ type: "sine", freq: 420 * j, endFreq: 960 * j, dur: 0.09, gain: 0.11, wet: 0.22, pan });
        this._osc({ type: "triangle", freq: 1046.5 * j, dur: 0.13, delay: 0.05, gain: 0.085, wet: 0.3, pan });
        break;

      case "owl_hoot":
        this._osc({ type: "sine", freq: 392 * j, endFreq: 370 * j, dur: 0.2, attack: 0.03, gain: 0.1, wet: 0.45, pan });
        this._osc({ type: "sine", freq: 329.63 * j, endFreq: 311.13 * j, dur: 0.28, attack: 0.03, delay: 0.22, gain: 0.1, wet: 0.48, pan });
        break;

      case "swatch_shimmer":
        [659.25, 880, 1174.66].forEach((f, idx) => {
          this._osc({ type: "sine", freq: f * j, dur: 0.18, delay: idx * 0.035, gain: 0.07, wet: 0.38, pan });
        });
        break;

      case "claw_whir":
        this._osc({ type: "sawtooth", freq: 195 * j, endFreq: 340 * j, dur: 0.2, gain: 0.07, filterFreq: 1350, q: 2.6, wet: 0.14, pan });
        break;

      case "flipper_clack":
        this._osc({ type: "sine", freq: 225 * j, endFreq: 76, dur: 0.07, gain: 0.18, wet: 0.09, pan });
        this._noise({ dur: 0.035, gain: 0.13, filterType: "bandpass", filterFreq: 1700, wet: 0.1, pan });
        break;

      case "bumper_ding":
      case "idol_chime":
        this._fmClang({ carrier: 1396.91 * j, modRatio: 2.0, modIndex: 210, dur: 0.22, gain: 0.11, wet: 0.38, pan });
        break;

      case "multiball_fanfare":
        [523.25, 659.25, 783.99, 1046.5, 1318.51].forEach((f, idx) => {
          this._fmClang({ carrier: f * j, modRatio: 2.0, modIndex: 160, dur: 0.24, delay: idx * 0.05, gain: 0.09, wet: 0.42, pan: (idx - 2) * 0.15 });
        });
        break;

      case "ripcord_zip":
        for (let k = 0; k < 5; k += 1) {
          this._osc({ type: "sawtooth", freq: (360 + k * 145) * j, dur: 0.04, delay: k * 0.028, gain: 0.075, filterFreq: 3200, wet: 0.15, pan });
        }
        break;

      case "top_clash":
        this._fmClang({ carrier: 1440 * j, modRatio: 2.57, modIndex: 390, dur: 0.17, gain: 0.12, wet: 0.28, pan });
        this._noise({ dur: 0.05, gain: 0.1, filterType: "highpass", filterFreq: 2800, wet: 0.15, pan });
        break;

      // --- PHASE 3B BATCH B DEDICATED MATERIAL FOLEY ---
      case "turf_flip_cascade":
        for (let k = 0; k < 5; k += 1) {
          this._osc({ type: "square", freq: (392 + k * 98) * j, dur: 0.06, delay: k * 0.045, gain: 0.06, filterFreq: 2400, wet: 0.2, pan: pan + (k - 2) * 0.12 });
        }
        break;

      case "hex_claim_thud":
        this._osc({ type: "sine", freq: 132 * j, endFreq: 58, dur: 0.16, gain: 0.2, wet: 0.12, pan });
        this._osc({ type: "square", freq: 523.25 * j, dur: 0.05, delay: 0.02, gain: 0.05, filterFreq: 2000, wet: 0.14, pan });
        break;

      case "nexus_charge":
        this._osc({ type: "sawtooth", freq: 220 * j, endFreq: 880 * j, dur: 0.42, attack: 0.05, gain: 0.07, filterFreq: 700, filterEndFreq: 4200, q: 3, wet: 0.36, pan });
        this._fmClang({ carrier: 1760 * j, modRatio: 2, modIndex: 120, dur: 0.24, delay: 0.38, gain: 0.07, wet: 0.4, pan });
        break;

      case "cipher_beep":
        this._osc({ type: "square", freq: 1046.5 * j, dur: 0.06, gain: 0.07, filterFreq: 3200, wet: 0.12, pan });
        this._osc({ type: "square", freq: 1567.98 * j, dur: 0.05, delay: 0.07, gain: 0.06, filterFreq: 3400, wet: 0.12, pan });
        break;

      case "firewall_seal":
        [349.23, 523.25, 698.46].forEach((f, idx) => {
          this._osc({ type: "triangle", freq: f * j, dur: 0.3, delay: idx * 0.05, gain: 0.08, filterFreq: 3000, wet: 0.38, pan });
        });
        this._osc({ type: "sine", freq: 98, endFreq: 49, dur: 0.3, gain: 0.14, pan });
        break;

      case "static_glitch":
        for (let k = 0; k < 4; k += 1) {
          this._noise({ dur: 0.025, gain: 0.1, delay: k * 0.03 + Math.random() * 0.02, filterType: "bandpass", filterFreq: 1800 + k * 900, q: 3, wet: 0.08, pan });
        }
        break;

      case "crane_release":
        this._noise({ dur: 0.06, gain: 0.1, filterType: "bandpass", filterFreq: 2400, q: 4, wet: 0.1, pan });
        this._osc({ type: "sawtooth", freq: 260 * j, endFreq: 140, dur: 0.22, gain: 0.06, filterFreq: 1200, wet: 0.2, pan });
        break;

      case "cable_creak":
        this._osc({ type: "sawtooth", freq: 92 * j, endFreq: 118 * j, dur: 0.36, attack: 0.05, gain: 0.07, filterFreq: 520, q: 5, wet: 0.26, pan });
        this._osc({ type: "triangle", freq: 184 * j, endFreq: 150 * j, dur: 0.3, delay: 0.08, gain: 0.04, filterFreq: 900, wet: 0.24, pan });
        break;

      case "steel_thud":
        this._osc({ type: "sine", freq: 110 * j, endFreq: 38, dur: 0.3, gain: 0.24, wet: 0.2, pan });
        this._fmClang({ carrier: 340 * j, modRatio: 3.41, modIndex: 220, dur: 0.3, gain: 0.09, wet: 0.3, pan });
        break;

      case "mimic_snap":
        this._noise({ dur: 0.05, gain: 0.16, filterType: "bandpass", filterFreq: 1100, q: 2, wet: 0.12, pan });
        this._osc({ type: "sawtooth", freq: 180 * j, endFreq: 70, dur: 0.2, gain: 0.12, filterFreq: 900, wet: 0.2, pan });
        this._osc({ type: "square", freq: 140 * j, endFreq: 95, dur: 0.16, delay: 0.1, gain: 0.07, filterFreq: 700, wet: 0.22, pan });
        break;

      case "key_click":
        this._fmClang({ carrier: 1880 * j, modRatio: 2.2, modIndex: 140, dur: 0.07, gain: 0.08, wet: 0.14, pan });
        this._noise({ dur: 0.015, gain: 0.09, delay: 0.05, filterType: "highpass", filterFreq: 3600, wet: 0.08, pan });
        break;

      case "thruster_whoosh":
        this._noise({ dur: 0.36, attack: 0.04, gain: 0.13, filterType: "bandpass", filterFreq: 420, filterEndFreq: 1600, q: 1, wet: 0.24, pan });
        this._osc({ type: "sawtooth", freq: 70 * j, endFreq: 140, dur: 0.32, gain: 0.05, filterFreq: 400, wet: 0.16, pan });
        break;

      case "gem_snatch":
        this._osc({ type: "triangle", freq: 1318.51 * j, endFreq: 1975.53 * j, dur: 0.1, gain: 0.08, wet: 0.3, pan });
        this._osc({ type: "sine", freq: 2637 * j, dur: 0.12, delay: 0.06, gain: 0.04, wet: 0.4, pan });
        break;

      case "debris_scrape":
        this._noise({ dur: 0.22, gain: 0.12, filterType: "bandpass", filterFreq: 1300, filterEndFreq: 600, q: 2.5, wet: 0.16, pan });
        break;

      case "brush_dab":
        this._noise({ dur: 0.07, attack: 0.008, gain: 0.1, filterType: "lowpass", filterFreq: 1600, q: 0.8, wet: 0.12, pan });
        break;

      case "palette_click":
        this._osc({ type: "triangle", freq: 1240 * j, endFreq: 880, dur: 0.04, gain: 0.09, filterType: "bandpass", filterFreq: 1800, q: 4, wet: 0.1, pan });
        break;

      case "sparkle_reveal":
        [1567.98, 1975.53, 2349.32, 3135.96].forEach((f, idx) => {
          this._osc({ type: "sine", freq: f * j, dur: 0.22, delay: idx * 0.05, gain: 0.05, wet: 0.5, pan: pan + (idx - 1.5) * 0.15 });
        });
        break;

      case "scanner_ping":
        this._osc({ type: "sine", freq: 1760 * j, endFreq: 1320 * j, dur: 0.18, gain: 0.08, wet: 0.35, pan });
        this._osc({ type: "sine", freq: 880 * j, dur: 0.12, delay: 0.12, gain: 0.05, wet: 0.35, pan });
        break;

      case "badge_stamp":
        this._osc({ type: "sine", freq: 160 * j, endFreq: 60, dur: 0.1, gain: 0.18, wet: 0.08, pan });
        this._noise({ dur: 0.04, gain: 0.1, filterType: "lowpass", filterFreq: 1400, wet: 0.08, pan });
        break;

      case "tribunal_gong":
        this._fmClang({ carrier: 110 * j, modRatio: 1.414, modIndex: 260, dur: 1.0, gain: 0.16, wet: 0.55, pan });
        this._osc({ type: "sine", freq: 55, endFreq: 50, dur: 0.8, gain: 0.16, wet: 0.3, pan });
        break;

      case "holo_hum":
        this._osc({ type: "sine", freq: 220 * j, dur: 0.4, attack: 0.08, gain: 0.07, wet: 0.36, pan });
        this._osc({ type: "sine", freq: 223.5 * j, dur: 0.4, attack: 0.08, gain: 0.06, wet: 0.36, pan: -pan });
        break;

      case "poll_swell":
        [293.66, 369.99, 440, 587.33].forEach((f, idx) => {
          this._osc({ type: "triangle", freq: f * j, dur: 0.45, attack: 0.08 + idx * 0.03, gain: 0.05, filterFreq: 900, filterEndFreq: 3600, wet: 0.45, pan });
        });
        break;

      case "solo_jackpot":
        [783.99, 987.77, 1174.66, 1567.98].forEach((f, idx) => {
          this._fmClang({ carrier: f * j, modRatio: 2, modIndex: 150, dur: 0.2, delay: idx * 0.06, gain: 0.08, wet: 0.4, pan });
        });
        break;

      case "cloche_ring":
        this._fmClang({ carrier: 2093 * j, modRatio: 2.76, modIndex: 160, dur: 0.6, gain: 0.08, wet: 0.5, pan });
        this._fmClang({ carrier: 3136 * j, modRatio: 2.01, modIndex: 90, dur: 0.45, delay: 0.02, gain: 0.04, wet: 0.55, pan });
        break;

      case "feast_chime":
        [659.25, 830.61, 987.77].forEach((f, idx) => {
          this._osc({ type: "sine", freq: f * j, dur: 0.26, delay: idx * 0.07, gain: 0.08, wet: 0.4, pan });
        });
        break;

      case "pepper_sizzle":
        this._noise({ dur: 0.34, attack: 0.02, gain: 0.1, filterType: "highpass", filterFreq: 4200, wet: 0.18, pan });
        this._osc({ type: "square", freq: 196 * j, endFreq: 147, dur: 0.18, gain: 0.05, filterFreq: 900, wet: 0.15, pan });
        break;

      case "fuse_crackle":
        for (let k = 0; k < 6; k += 1) {
          this._noise({ dur: 0.018, gain: 0.08, delay: k * 0.04 + Math.random() * 0.02, filterType: "highpass", filterFreq: 3800, wet: 0.08, pan });
        }
        break;

      case "fuse_pass_zip":
        this._osc({ type: "sawtooth", freq: 300 * j, endFreq: 1200 * j, dur: 0.14, gain: 0.08, filterFreq: 2600, wet: 0.2, pan: -0.5 });
        this._osc({ type: "sine", freq: 1200 * j, dur: 0.06, delay: 0.12, gain: 0.05, wet: 0.2, pan: 0.5 });
        break;

      case "deflect_ping":
        this._fmClang({ carrier: 980 * j, modRatio: 1.5, modIndex: 200, dur: 0.18, gain: 0.1, wet: 0.3, pan });
        break;

      case "bid_chip_clink":
        this._fmClang({ carrier: 2400 * j, modRatio: 3.1, modIndex: 140, dur: 0.06, gain: 0.07, wet: 0.14, pan });
        this._fmClang({ carrier: 2650 * j, modRatio: 3.1, modIndex: 120, dur: 0.05, delay: 0.05, gain: 0.05, wet: 0.14, pan });
        break;

      case "wax_seal_crack":
        this._noise({ dur: 0.05, gain: 0.13, filterType: "bandpass", filterFreq: 1500, q: 2.5, wet: 0.1, pan });
        this._noise({ dur: 0.03, gain: 0.08, delay: 0.05, filterType: "bandpass", filterFreq: 2600, q: 3, wet: 0.1, pan });
        break;

      case "ticker_click":
        this._osc({ type: "square", freq: 2200 * j, dur: 0.018, gain: 0.05, filterFreq: 4000, wet: 0.05, pan });
        this._osc({ type: "square", freq: 1800 * j, dur: 0.018, delay: 0.04, gain: 0.04, filterFreq: 3800, wet: 0.05, pan });
        break;

      case "profit_chime":
        [523.25, 783.99, 1046.5].forEach((f, idx) => {
          this._osc({ type: "triangle", freq: f * j, dur: 0.18, delay: idx * 0.05, gain: 0.08, wet: 0.3, pan });
        });
        break;

      case "dip_buzz":
        this._osc({ type: "triangle", freq: 330 * j, endFreq: 220, dur: 0.22, gain: 0.08, filterFreq: 1400, wet: 0.2, pan });
        break;

      case "chop_thud":
        this._osc({ type: "sine", freq: 150 * j, endFreq: 70, dur: 0.08, gain: 0.18, wet: 0.08, pan });
        this._noise({ dur: 0.03, gain: 0.1, filterType: "bandpass", filterFreq: 2200, q: 3, wet: 0.08, pan });
        break;

      case "pan_sear":
        this._noise({ dur: 0.45, attack: 0.03, gain: 0.1, filterType: "bandpass", filterFreq: 5200, filterEndFreq: 3600, q: 0.8, wet: 0.14, pan });
        this._osc({ type: "sine", freq: 90 * j, endFreq: 70, dur: 0.2, gain: 0.06, wet: 0.1, pan });
        break;

      case "plate_slide":
        this._noise({ dur: 0.2, attack: 0.03, gain: 0.08, filterType: "bandpass", filterFreq: 900, filterEndFreq: 1800, q: 1.5, wet: 0.14, pan });
        this._fmClang({ carrier: 1480 * j, modRatio: 2.4, modIndex: 90, dur: 0.12, delay: 0.18, gain: 0.05, wet: 0.24, pan });
        break;

      case "service_bell":
        this._fmClang({ carrier: 2637 * j, modRatio: 1.41, modIndex: 260, dur: 0.7, gain: 0.1, wet: 0.45, pan });
        break;

      default:
        this._osc({ type: "triangle", freq: 520 * j, dur: 0.08, gain: 0.08 });
        break;
    }
  }

  /* =========================================================================
     QUANTIZED 6-STEM LIVE SYNCHRONIZED SEQUENCER (Midnight Orchestra & Fever)
     Stems: percussion -> bass -> woodwinds -> strings -> brass -> lead
     ========================================================================= */

  setStemLoopAllowed(flag) {
    this.stemLoopAllowed = Boolean(flag);
    if (!this.stemLoopAllowed && this.stemRunning) {
      this.stopStemLoop();
    }
    return this.stemLoopAllowed;
  }

  setStemLevels(nextLevels = {}) {
    const order = ["percussion", "bass", "woodwinds", "strings", "brass", "lead"];
    let anyActive = false;
    for (let i = 0; i < order.length; i += 1) {
      const k = order[i];
      if (k in nextLevels) {
        this.stemLevels[k] = Math.max(0, Math.min(1, Number(nextLevels[k]) || 0));
      }
      if (this.stemLevels[k] > 0.01) anyActive = true;
      if (this.ctx && this.stemGains?.[k]) {
        this.stemGains[k].gain.setTargetAtTime(this.stemLevels[k], this.ctx.currentTime, 0.08);
      }
    }
    if (!this.stemLoopAllowed) {
      if (this.stemRunning) this.stopStemLoop();
      return;
    }
    if (anyActive && !this.stemRunning) {
      this.startStemLoop(this.stemBpm);
    } else if (!anyActive && this.stemRunning) {
      this.stopStemLoop();
    }
  }

  syncOrchestraSections(unlockedCount = 0, bpm = 114) {
    this.stemBpm = Math.max(72, Math.min(168, Number(bpm) || 114));
    const n = Math.max(0, Math.min(6, Math.floor(Number(unlockedCount) || 0)));
    this.setStemLevels({
      percussion: n >= 1 ? 0.95 : 0,
      bass: n >= 2 ? 0.9 : 0,
      woodwinds: n >= 3 ? 0.85 : 0,
      strings: n >= 4 ? 0.88 : 0,
      brass: n >= 5 ? 0.92 : 0,
      lead: n >= 6 ? 0.95 : 0
    });
  }

  startStemLoop(bpm = 114) {
    this.stemBpm = Math.max(72, Math.min(168, Number(bpm) || 114));
    if (!this.stemLoopAllowed || this.stemRunning) return;
    const ac = this._buildGraph();
    if (!ac) return;
    this.stemRunning = true;
    this.stemStep = 0;
    this.stemNextTime = ac.currentTime + 0.06;
    // 55ms tick + 0.18s lookahead keeps older iPadOS 14/15/16 Safari timer wakeups light and glitch-free.
    this.stemTimer = setInterval(() => this._tickStemScheduler(), 55);
  }

  stopStemLoop() {
    this.stemRunning = false;
    if (this.stemTimer) {
      clearInterval(this.stemTimer);
      this.stemTimer = null;
    }
  }

  _scheduleStemTone(stem, t0, { type = "triangle", freq = 220, endFreq = null, dur = 0.18, gain = 0.1, filterFreq = 2600 }) {
    const ac = this.ctx;
    const bus = this.stemGains?.[stem];
    if (!ac || !bus || (this.stemLevels[stem] || 0) <= 0.01 || this.muted) return;
    const osc = ac.createOscillator();
    const filt = ac.createBiquadFilter();
    const amp = ac.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (endFreq) osc.frequency.exponentialRampToValueAtTime(endFreq, t0 + dur);
    filt.type = "lowpass";
    filt.frequency.setValueAtTime(filterFreq, t0);
    amp.gain.setValueAtTime(0.0001, t0);
    amp.gain.linearRampToValueAtTime(gain, t0 + 0.008);
    amp.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(filt);
    filt.connect(amp);
    amp.connect(bus);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  }

  _scheduleStemNoise(stem, t0, { dur = 0.06, gain = 0.08, filterFreq = 4200, filterType = "highpass" }) {
    const ac = this.ctx;
    const bus = this.stemGains?.[stem];
    if (!ac || !bus || !this.noiseBuffer || (this.stemLevels[stem] || 0) <= 0.01 || this.muted) return;
    const src = ac.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filt = ac.createBiquadFilter();
    filt.type = filterType;
    filt.frequency.setValueAtTime(filterFreq, t0);
    const amp = ac.createGain();
    amp.gain.setValueAtTime(0.0001, t0);
    amp.gain.linearRampToValueAtTime(gain, t0 + 0.003);
    amp.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    src.connect(filt);
    filt.connect(amp);
    amp.connect(bus);
    src.start(t0, 0.1);
    src.stop(t0 + dur + 0.02);
  }

  _tickStemScheduler() {
    if (!this.stemRunning || !this.ctx) return;
    if (typeof document !== "undefined" && document.hidden) return;
    const ac = this.ctx;
    if (ac.state === "suspended") return;

    const sixteenth = 60 / this.stemBpm / 4;
    const light = Boolean(this._lightStemProfile);
    while (this.stemNextTime < ac.currentTime + 0.18) {
      const s = this.stemStep % 16;
      const bar = Math.floor(this.stemStep / 16) % 4;
      const t = this.stemNextTime;

      // 1. Percussion: Kick on 0, 8, 10; Snare on 4, 12; Hat on evens (quarter-hats on light iPad profile)
      if (s === 0 || s === 8 || s === 10) {
        this._scheduleStemTone("percussion", t, { type: "sine", freq: 125, endFreq: 38, dur: 0.14, gain: 0.18, filterFreq: 300 });
      }
      if (s === 4 || s === 12) {
        this._scheduleStemNoise("percussion", t, { dur: 0.11, gain: 0.11, filterFreq: 1400, filterType: "bandpass" });
      }
      if (light ? s % 4 === 0 : s % 2 === 0) {
        this._scheduleStemNoise("percussion", t, { dur: 0.035, gain: 0.045, filterFreq: 5600, filterType: "highpass" });
      }

      // Harmonic progression roots across 4 bars (Cm - Ab - Fm - G)
      const roots = [130.81, 103.83, 87.31, 98.0];
      const root = roots[bar];

      // 2. Bass: Driving 8th-note motif
      if (s % 2 === 0) {
        const mult = s === 6 || s === 14 ? 1.5 : 1;
        this._scheduleStemTone("bass", t, { type: "sawtooth", freq: root * mult, dur: sixteenth * 1.7, gain: 0.11, filterFreq: 540 });
      }

      // 3. Woodwinds: Airy syncopated counter-motif
      if (s === 2 || s === 6 || s === 11 || s === 14) {
        const wMult = s === 6 ? 3 : s === 11 ? 2.4 : 2;
        this._scheduleStemTone("woodwinds", t, { type: "sine", freq: root * wMult, dur: sixteenth * 2.1, gain: 0.075, filterFreq: 2800 });
      }

      // 4. Strings: Warm sustained chord swells on beat 0 and 8
      if (s === 0 || s === 8) {
        [2, 2.4, 3].forEach((m) => {
          this._scheduleStemTone("strings", t, { type: "triangle", freq: root * m, dur: sixteenth * 7.5, gain: 0.055, filterFreq: 2100 });
        });
      }

      // 5. Brass: Bold heroic fifth stabs on 0, 6, 12
      if (s === 0 || s === 6 || s === 12) {
        this._scheduleStemTone("brass", t, { type: "sawtooth", freq: root * 2, dur: sixteenth * 2.4, gain: 0.075, filterFreq: 1900 });
        this._scheduleStemTone("brass", t, { type: "sawtooth", freq: root * 3, dur: sixteenth * 2.4, gain: 0.065, filterFreq: 2100 });
      }

      // 6. Lead Synth / Grand Organ: Sparkling 16th arpeggio (8th on light iPad profile to cap voices)
      if (!light || s % 2 === 0) {
        const arp = [4, 4.8, 6, 8];
        this._scheduleStemTone("lead", t, {
          type: "triangle",
          freq: root * arp[s % 4],
          dur: sixteenth * (light ? 2.1 : 1.35),
          gain: 0.06,
          filterFreq: 4200
        });
      }

      this.stemNextTime += sixteenth;
      this.stemStep = (this.stemStep + 1) % 64;
    }
  }
}

let _sharedAudioInstance = null;
export function getSharedLiveAudio() {
  if (!_sharedAudioInstance) {
    _sharedAudioInstance = new LiveAudioEngine();
  }
  return _sharedAudioInstance;
}

export const LIVE_AUDIO_CUE_IDS = Object.freeze(
  new Set([
    "lock",
    "lock_in",
    "tick",
    "countdown_tick",
    "join",
    "reveal",
    "reveal_swell",
    "podium",
    "victory_climax",
    "penalty",
    "defeat_climax",
    "boulder_launch",
    "boulder_smash",
    "meteor_shatter",
    "boss_slam",
    "crystal_shatter",
    "reactor_blast",
    "blast_door_slam",
    "plasma_hum",
    "charge_sweep",
    "laser_zap",
    "railgun_volley",
    "tractor_snap",
    "shield_tap",
    "shield_block",
    "telegraph_alarm",
    "mech_clang",
    "weld_spark",
    "winch_ratchet",
    "minecart_rail",
    "canyon_jump",
    "oar_splash",
    "sync_drum",
    "peg_chime",
    "rope_strain",
    "mega_yank_snap",
    "grapple_zip",
    "bubble_pop",
    "potion_overflow",
    "slime_splat",
    "broth_sizzle",
    "steam_hiss",
    "register_ding",
    "burner_whoosh",
    "thunder_crack",
    "spotlight_on",
    "confetti_burst",
    "correct_chime",
    "wrong_buzz",
    "anti_spam",
    "phase2_unlock",
    "dragon_roar",
    "sword_impact",
    "lane_whoosh",
    "turbo_sweep",
    "pickaxe_clink",
    "chest_creak",
    "coin_cascade",
    "steal_alarm",
    "tile_capture",
    "watchtower_build",
    "triumph_horn",
    "elemental_beam",
    "crowd_cheer",
    "glass_harp",
    "domino_clack",
    "domino_gong",
    "paper_fold",
    "puppet_clack",
    "pentatonic_pluck",
    "magnet_clink",
    "whistle_drop",
    "piano_plonk",
    "rubber_squeak",
    "wood_creak",
    "kite_twang",
    "sonar_ping",
    "hull_groan",
    "foghorn_drone",
    "breaker_snap",
    "sour_trombone",
    "ant_marimba",
    "sneaker_thump",
    "stealth_pluck",
    "claw_servo",
    "prize_chute",
    "pinball_flipper",
    "bumper_bell",
    "gyro_clank",
    "gavel_slam",
    "ticker_bell",
    "vault_ratchet",
    "glass_chime",
    "gong_strike",
    "metal_slam",
    "servo_whir",
    "solenoid_flipper",
    "string_twang",
    "surf_wash",
    "wet_sand",
    "wood_clack",
    "drum_sync",
    "mecha_dock",
    "potion_bubble",
    "reactor_surge",
    "prism_chime",
    "domino_click",
    "gong_resonance",
    "neon_zap",
    "plasma_zap",
    "combo_chime",
    "sumo_bump",
    "ring_out",
    "sand_pack",
    "tide_crash",
    "wave_wash",
    "crab_snap",
    "baton_whoosh",
    "flame_surge",
    "lantern_whoosh",
    "stadium_cheer",
    "bamboo_clack",
    "chime_spark",
    "gold_chime",
    "coil_hum",
    "power_hum",
    "metal_clang",
    "wind_whoosh",
    "ring_whoosh",
    "spark_snap",
    "spark_crackle",
    "vault_click",
    "gantry_click",
    "gear_grind",
    "bolt_slide",
    "alarm_blip",
    "bell_buoy",
    "grid_surge",
    "bubble_burst",
    "leaf_rustle",
    "march_thump",
    "crumb_pop",
    "capsule_pop",
    "owl_hoot",
    "swatch_shimmer",
    "claw_whir",
    "flipper_clack",
    "bumper_ding",
    "idol_chime",
    "multiball_fanfare",
    "ripcord_zip",
    "top_clash",
    "turf_flip_cascade",
    "hex_claim_thud",
    "nexus_charge",
    "cipher_beep",
    "firewall_seal",
    "static_glitch",
    "crane_release",
    "cable_creak",
    "steel_thud",
    "mimic_snap",
    "key_click",
    "thruster_whoosh",
    "gem_snatch",
    "debris_scrape",
    "brush_dab",
    "palette_click",
    "sparkle_reveal",
    "scanner_ping",
    "badge_stamp",
    "tribunal_gong",
    "holo_hum",
    "poll_swell",
    "solo_jackpot",
    "cloche_ring",
    "feast_chime",
    "pepper_sizzle",
    "fuse_crackle",
    "fuse_pass_zip",
    "deflect_ping",
    "bid_chip_clink",
    "wax_seal_crack",
    "ticker_click",
    "profit_chime",
    "dip_buzz",
    "chop_thud",
    "pan_sear",
    "plate_slide",
    "service_bell"
  ])
);

// Procedural Canvas Speaker + Signal Waves Icon (Zero SVG, Zero Emoji)
export function paintProceduralAudioIcon(canvas, { muted = false, volume = 0.8 } = {}) {
  if (!canvas) return;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  const w = canvas.width;
  const h = canvas.height;
  ctx.clearRect(0, 0, w, h);

  const cx = w * 0.36;
  const cy = h * 0.5;
  ctx.fillStyle = muted ? "#94a3b8" : "#38bdf8";
  ctx.beginPath();
  ctx.moveTo(w * 0.14, cy - h * 0.15);
  ctx.lineTo(cx - w * 0.04, cy - h * 0.15);
  ctx.lineTo(cx + w * 0.14, cy - h * 0.34);
  ctx.lineTo(cx + w * 0.14, cy + h * 0.34);
  ctx.lineTo(cx - w * 0.04, cy + h * 0.15);
  ctx.lineTo(w * 0.14, cy + h * 0.15);
  ctx.closePath();
  ctx.fill();

  if (muted || volume <= 0.01) {
    ctx.strokeStyle = "#f43f5e";
    ctx.lineWidth = Math.max(2, w * 0.09);
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(w * 0.6, cy - h * 0.2);
    ctx.lineTo(w * 0.86, cy + h * 0.2);
    ctx.moveTo(w * 0.86, cy - h * 0.2);
    ctx.lineTo(w * 0.6, cy + h * 0.2);
    ctx.stroke();
  } else {
    ctx.strokeStyle = "#7dd3fc";
    ctx.lineWidth = Math.max(1.8, w * 0.075);
    ctx.lineCap = "round";
    const rings = volume > 0.55 ? 2 : 1;
    for (let i = 1; i <= rings; i += 1) {
      ctx.beginPath();
      ctx.arc(cx + w * 0.12, cy, w * (0.15 + i * 0.12), -0.65, 0.65);
      ctx.stroke();
    }
  }
}
