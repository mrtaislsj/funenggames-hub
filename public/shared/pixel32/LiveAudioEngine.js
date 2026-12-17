// LiveAudioEngine — Shared Procedural Web Audio Synthesizer (Zero External Audio Files)
// Signal Chain: [Dry Bus + Short Stereo Algorithmic Reverb Bus] -> DynamicsCompressorNode -> Master Gain
// Synthesizes tile lock-in clicks, escalating final-5s sub-pulse ticks, sword/rune hits, shield hums,
// cauldron steam, stone crumble, brass gear clanks, crowd cheer bursts, and boss roars aligned with hit-stop.
// Strictly ZERO external audio files, ZERO SVG elements, and ZERO Unicode emojis.

const STORAGE_VOL_KEY = "slsj_pixel32_vol";
const STORAGE_MUTE_KEY = "slsj_pixel32_muted";

export class LiveAudioEngine {
  constructor() {
    this.ctx = null;
    this.masterGain = null;
    this.compressor = null;
    this.dryBus = null;
    this.reverbSend = null;
    this.convolver = null;
    this.noiseBuffer = null;

    let savedVol = 0.76;
    let savedMute = false;
    try {
      const rawV = typeof window !== "undefined" ? window.localStorage?.getItem(STORAGE_VOL_KEY) : null;
      if (rawV !== null && rawV !== undefined && Number.isFinite(Number(rawV))) {
        savedVol = Math.max(0, Math.min(1, Number(rawV)));
      }
      savedMute = typeof window !== "undefined" && window.localStorage?.getItem(STORAGE_MUTE_KEY) === "1";
    } catch {
      // Ignore private storage errors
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
    this.reverbSend.gain.setValueAtTime(0.26, ac.currentTime);

    this.convolver = ac.createConvolver();
    this.convolver.buffer = this._createStereoImpulse(ac, 0.95, 3.1);

    this.dryBus.connect(this.compressor);
    this.reverbSend.connect(this.convolver);
    this.convolver.connect(this.compressor);
    this.compressor.connect(this.masterGain);
    this.masterGain.connect(ac.destination);

    this.noiseBuffer = this._createPinkNoiseBuffer(ac, 1.6);
    return ac;
  }

  _createStereoImpulse(ac, durationSec = 0.95, decay = 3.1) {
    const rate = ac.sampleRate;
    const len = Math.max(1, Math.floor(rate * durationSec));
    const buf = ac.createBuffer(2, len, rate);
    for (let ch = 0; ch < 2; ch += 1) {
      const data = buf.getChannelData(ch);
      for (let i = 0; i < len; i += 1) {
        const t = i / len;
        const env = Math.pow(1 - t, decay);
        data[i] = (Math.random() * 2 - 1) * env * (i < rate * 0.02 ? 0.52 : 1);
      }
    }
    return buf;
  }

  _createPinkNoiseBuffer(ac, durationSec = 1.6) {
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

  _jitter(amount = 0.045) {
    return 1 + (Math.random() * 2 - 1) * amount;
  }

  isMuted() {
    return this.muted;
  }

  getVolume() {
    return this.volume;
  }

  setVolume(nextVol) {
    this.volume = Math.max(0, Math.min(1, Number(nextVol) || 0));
    if (this.volume > 0 && this.muted) this.muted = false;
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
    if (!this.muted) this.play("tile_click");
    return !this.muted;
  }

  toggleMute() {
    return this.setMuted(!this.muted);
  }

  _connectOut(node, wet = 0.22, panVal = 0) {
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
    filterFreq = 5000,
    filterEndFreq = null,
    q = 1.1,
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
    osc.frequency.setValueAtTime(Math.max(18, freq), t0);
    if (endFreq && endFreq > 14) {
      osc.frequency.exponentialRampToValueAtTime(endFreq, t0 + dur);
    }

    filt.type = filterType;
    filt.frequency.setValueAtTime(Math.max(45, filterFreq * this._jitter(0.06)), t0);
    filt.Q.setValueAtTime(q, t0);
    if (filterEndFreq && filterEndFreq > 45) {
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
    gain = 0.15,
    attack = 0.004,
    delay = 0,
    filterType = "bandpass",
    filterFreq = 950,
    filterEndFreq = null,
    q = 1.5,
    wet = 0.25,
    pan = 0
  }) {
    const ac = this._ready();
    if (!ac || !this.noiseBuffer) return;
    const t0 = ac.currentTime + delay;
    const src = ac.createBufferSource();
    src.buffer = this.noiseBuffer;
    src.playbackRate.setValueAtTime(this._jitter(0.11), t0);

    const filt = ac.createBiquadFilter();
    filt.type = filterType;
    filt.frequency.setValueAtTime(Math.max(45, filterFreq * this._jitter(0.08)), t0);
    filt.Q.setValueAtTime(q, t0);
    if (filterEndFreq && filterEndFreq > 45) {
      filt.frequency.exponentialRampToValueAtTime(filterEndFreq, t0 + dur);
    }

    const amp = ac.createGain();
    amp.gain.setValueAtTime(0.0001, t0);
    amp.gain.linearRampToValueAtTime(gain, t0 + attack);
    amp.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);

    src.connect(filt);
    filt.connect(amp);
    this._connectOut(amp, wet, pan);

    src.start(t0, Math.random() * 0.35);
    src.stop(t0 + dur + 0.03);
  }

  _fmClang({ carrier = 320, modRatio = 2.41, modIndex = 240, dur = 0.26, gain = 0.12, delay = 0, wet = 0.3, pan = 0 }) {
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
    const j = this._jitter(0.045);
    const pan = Number(opts.pan) || 0;

    switch (kind) {
      case "tile_click":
      case "lock_in":
        this._noise({ dur: 0.024, gain: 0.085, filterType: "highpass", filterFreq: 2500, wet: 0.05, pan });
        this._osc({ type: "triangle", freq: 640 * j, endFreq: 960 * j, dur: 0.08, gain: 0.1, wet: 0.16, pan });
        break;

      case "countdown_tick": {
        const urgency = Math.max(1, Math.min(5, Number(opts.urgency) || 2));
        const subF = 66 + urgency * 11;
        this._osc({ type: "sine", freq: subF * 1.45, endFreq: subF * 0.64, dur: 0.11, gain: 0.145, wet: 0.08 });
        this._osc({ type: "square", freq: (810 + urgency * 105) * j, dur: 0.042, gain: 0.046, filterFreq: 2900, wet: 0.12 });
        break;
      }

      case "sword_hit":
      case "rune_hit":
        this._noise({ dur: 0.12, gain: 0.14, filterType: "bandpass", filterFreq: 2100, filterEndFreq: 680, wet: 0.22, pan });
        this._fmClang({ carrier: 410, modRatio: 1.73, modIndex: 280, dur: 0.2, gain: 0.12, wet: 0.28, pan });
        this._osc({ type: "sawtooth", freq: 523.25 * j, endFreq: 783.99 * j, dur: 0.15, gain: 0.08, filterFreq: 3400, wet: 0.26, pan });
        break;

      case "crit_burst":
        this._fmClang({ carrier: 540, modRatio: 2.38, modIndex: 360, dur: 0.28, gain: 0.13, wet: 0.34, pan });
        [523.25, 659.25, 783.99, 1046.5].forEach((f, idx) => {
          this._osc({
            type: "triangle",
            freq: f * this._jitter(0.015),
            dur: 0.22,
            delay: idx * 0.028,
            gain: 0.08,
            filterFreq: 4800,
            wet: 0.35,
            pan
          });
        });
        break;

      case "shield_hum":
      case "shield_up":
        this._osc({ type: "sine", freq: 220 * j, endFreq: 330 * j, dur: 0.34, attack: 0.03, gain: 0.11, wet: 0.4, pan });
        this._osc({ type: "triangle", freq: 440 * j, endFreq: 660 * j, dur: 0.3, attack: 0.04, gain: 0.075, filterFreq: 2400, wet: 0.44, pan });
        break;

      case "shield_block":
        this._fmClang({ carrier: 480, modRatio: 1.41, modIndex: 320, dur: 0.32, gain: 0.14, wet: 0.4, pan });
        this._osc({ type: "sine", freq: 140 * j, endFreq: 56, dur: 0.24, gain: 0.15, wet: 0.15 });
        break;

      case "cauldron_steam":
        this._noise({
          dur: 0.36,
          attack: 0.05,
          gain: 0.11,
          filterType: "bandpass",
          filterFreq: 1650,
          filterEndFreq: 3200,
          q: 2.1,
          wet: 0.35,
          pan
        });
        break;

      case "stone_crumble":
        this._noise({
          dur: 0.44,
          attack: 0.01,
          gain: 0.18,
          filterType: "lowpass",
          filterFreq: 520,
          filterEndFreq: 140,
          q: 1.2,
          wet: 0.32,
          pan
        });
        this._osc({ type: "sine", freq: 95 * j, endFreq: 38, dur: 0.35, gain: 0.16, wet: 0.14 });
        break;

      case "gear_clank":
        this._fmClang({ carrier: 275, modRatio: 2.76, modIndex: 310, dur: 0.16, gain: 0.12, wet: 0.22, pan });
        this._fmClang({ carrier: 390, modRatio: 2.14, modIndex: 210, dur: 0.12, delay: 0.06, gain: 0.09, wet: 0.22, pan });
        break;

      case "crowd_cheer":
        this._noise({
          dur: 0.55,
          attack: 0.08,
          gain: 0.13,
          filterType: "bandpass",
          filterFreq: 1150,
          filterEndFreq: 2100,
          q: 1.1,
          wet: 0.48
        });
        [392.0, 493.88, 587.33, 783.99].forEach((f, idx) => {
          this._osc({
            type: "triangle",
            freq: f * this._jitter(0.01),
            dur: 0.42,
            delay: idx * 0.055,
            gain: 0.075,
            wet: 0.42
          });
        });
        break;

      case "boss_roar":
      case "phase_break":
        // Delay roar peak by ~45ms to align directly with the 35-55ms hit-stop release!
        this._osc({ type: "sawtooth", freq: 118 * j, endFreq: 46, dur: 0.56, delay: 0.045, gain: 0.16, filterFreq: 620, filterEndFreq: 190, wet: 0.42 });
        this._fmClang({ carrier: 145, modRatio: 1.62, modIndex: 420, dur: 0.52, delay: 0.045, gain: 0.14, wet: 0.38 });
        this._noise({ dur: 0.48, delay: 0.045, gain: 0.16, filterType: "bandpass", filterFreq: 420, filterEndFreq: 160, wet: 0.36 });
        break;

      case "nudge_soft":
      case "shield_flash":
        this._osc({ type: "sine", freq: 370 * j, endFreq: 310 * j, dur: 0.16, gain: 0.085, wet: 0.22, pan });
        this._osc({ type: "triangle", freq: 260 * j, dur: 0.14, delay: 0.05, gain: 0.065, wet: 0.2, pan });
        break;

      default:
        this._osc({ type: "triangle", freq: 520 * j, dur: 0.09, gain: 0.08, wet: 0.18, pan });
        break;
    }
  }
}

/**
 * Procedural 16x16 Pixel-Art Speaker / Mute Icon Painter for Host & Student HUDs
 * (Zero SVG, zero emoji, chromatic ink outline).
 */
export function paintAudioMuteCanvas(canvas, muted = false, volume = 0.76) {
  if (!canvas || typeof canvas.getContext !== "function") return;
  const dpr = Math.min(2, typeof window !== "undefined" ? window.devicePixelRatio || 1 : 1);
  const cssSize = Number(canvas.dataset.cssSize) || canvas.width || 24;
  canvas.dataset.cssSize = String(cssSize);
  canvas.width = Math.round(cssSize * dpr);
  canvas.height = Math.round(cssSize * dpr);
  canvas.style.width = `${cssSize}px`;
  canvas.style.height = `${cssSize}px`;
  canvas.style.imageRendering = "pixelated";

  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.imageSmoothingEnabled = false;

  const isOff = muted || volume <= 0.01;
  const grid = isOff
    ? [
        "......YY........",
        ".....YYY........",
        "..YYYYYY..CC..CC",
        ".YYYYYYY...CCCC.",
        ".YYYYYYY....CC..",
        ".YYYYYYY...CCCC.",
        "..YYYYYY..CC..CC",
        ".....YYY........",
        "......YY........"
      ]
    : volume < 0.45
      ? [
          "......YY........",
          ".....YYY..TT....",
          "..YYYYYY...TT...",
          ".YYYYYYY....T...",
          ".YYYYYYY....T...",
          ".YYYYYYY....T...",
          "..YYYYYY...TT...",
          ".....YYY..TT....",
          "......YY........"
        ]
      : [
          "......YY....TT..",
          ".....YYY..T..TT.",
          "..YYYYYY...T..TT",
          ".YYYYYYY...T...T",
          ".YYYYYYY...T...T",
          ".YYYYYYY...T...T",
          "..YYYYYY...T..TT",
          ".....YYY..T..TT.",
          "......YY....TT.."
        ];

  const rows = grid.length;
  const cols = grid[0].length;
  const px = Math.max(1, Math.floor(Math.min(canvas.width / (cols + 2), canvas.height / (rows + 2))));
  const ox = Math.round((canvas.width - cols * px) * 0.5);
  const oy = Math.round((canvas.height - rows * px) * 0.5);

  const colorOf = (ch) => {
    if (ch === "Y") return isOff ? "#8593b8" : "#fff0a6";
    if (ch === "T") return "#8cf2ff";
    if (ch === "C") return "#f25774";
    return null;
  };

  for (let r = 0; r < rows; r += 1) {
    for (let c = 0; c < cols; c += 1) {
      if (!colorOf(grid[r][c])) continue;
      ctx.fillStyle = "#0d0b1c";
      ctx.fillRect(ox + c * px - 1, oy + r * px - 1, px + 2, px + 2);
    }
  }
  for (let r = 0; r < rows; r += 1) {
    for (let c = 0; c < cols; c += 1) {
      const col = colorOf(grid[r][c]);
      if (!col) continue;
      ctx.fillStyle = col;
      ctx.fillRect(ox + c * px, oy + r * px, px, px);
    }
  }
}

let _sharedAudio = null;
export function getSharedAudioEngine() {
  if (!_sharedAudio) _sharedAudio = new LiveAudioEngine();
  return _sharedAudio;
}
