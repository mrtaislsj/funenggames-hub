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

  _connectOut(node, wet = 0.2, panVal = 0) {
    const ac = this.ctx;
    let outNode = node;
    if (typeof ac.createStereoPanner === "function" && Math.abs(panVal) > 0.01) {
      const panner = ac.createStereoPanner();
      panner.pan.setValueAtTime(Math.max(-1, Math.min(1, panVal)), ac.currentTime);
      node.connect(panner);
      outNode = panner;
    }
    outNode.connect(this.dryBus);
    if (wet > 0.01) {
      const send = ac.createGain();
      send.gain.setValueAtTime(wet, ac.currentTime);
      outNode.connect(send);
      send.connect(this.reverbSend);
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

      default:
        this._osc({ type: "triangle", freq: 520 * j, dur: 0.08, gain: 0.08 });
        break;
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
