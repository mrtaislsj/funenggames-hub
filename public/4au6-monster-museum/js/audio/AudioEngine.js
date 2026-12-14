// Monster Museum: Fossil Restorers -- Procedural 16-Bit Web Audio Synth & Museum BGM
// Zero external audio files, strictly printable ASCII.

export class AudioEngine {
  constructor() {
    this.ctx = null;
    this.masterGain = null;
    this.bgmGain = null;
    this.sfxGain = null;
    this.bgmEnabled = true;
    this.sfxEnabled = true;
    this.bgmTimer = null;
    this.bgmStep = 0;
    this.feverMode = false;
  }

  ensureBooted() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return false;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = 0.85;
      this.masterGain.connect(this.ctx.destination);

      this.bgmGain = this.ctx.createGain();
      this.bgmGain.gain.value = this.bgmEnabled ? 0.16 : 0;
      this.bgmGain.connect(this.masterGain);

      this.sfxGain = this.ctx.createGain();
      this.sfxGain.gain.value = this.sfxEnabled ? 0.48 : 0;
      this.sfxGain.connect(this.masterGain);
    }
    if (this.ctx.state === "suspended") {
      this.ctx.resume().catch(() => {});
    }
    if (this.bgmEnabled && !this.bgmTimer) {
      this._startBgmLoop();
    }
    return true;
  }

  setBgmEnabled(enabled) {
    this.bgmEnabled = Boolean(enabled);
    if (this.bgmGain && this.ctx) {
      this.bgmGain.gain.setTargetAtTime(this.bgmEnabled ? 0.16 : 0, this.ctx.currentTime, 0.06);
    }
    if (this.bgmEnabled && this.ctx && !this.bgmTimer) {
      this._startBgmLoop();
    }
  }

  setSfxEnabled(enabled) {
    this.sfxEnabled = Boolean(enabled);
    if (this.sfxGain && this.ctx) {
      this.sfxGain.gain.setTargetAtTime(this.sfxEnabled ? 0.48 : 0, this.ctx.currentTime, 0.03);
    }
  }

  _tone({ freq, endFreq = null, type = "triangle", dur = 0.15, delay = 0, gain = 0.25, bus = "sfx" }) {
    if (!this.ensureBooted()) return;
    const targetBus = bus === "bgm" ? this.bgmGain : this.sfxGain;
    if (!targetBus) return;
    if (bus === "sfx" && !this.sfxEnabled) return;
    if (bus === "bgm" && !this.bgmEnabled) return;

    const now = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const env = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(Math.max(40, freq), now);
    if (endFreq !== null) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), now + dur);
    }

    env.gain.setValueAtTime(0.0001, now);
    env.gain.linearRampToValueAtTime(gain, now + 0.015);
    env.gain.exponentialRampToValueAtTime(0.0001, now + dur);

    osc.connect(env);
    env.connect(targetBus);
    osc.start(now);
    osc.stop(now + dur + 0.02);
  }

  _noiseBurst({ dur = 0.12, delay = 0, gain = 0.22, filterFreq = 900, filterType = "bandpass" }) {
    if (!this.ensureBooted() || !this.sfxEnabled) return;
    const sampleRate = this.ctx.sampleRate;
    const length = Math.max(1, Math.floor(sampleRate * dur));
    const buffer = this.ctx.createBuffer(1, length, sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) {
      data[i] = (Math.random() * 2 - 1) * (1 - i / length);
    }

    const src = this.ctx.createBufferSource();
    src.buffer = buffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = filterType;
    filter.frequency.value = filterFreq;
    const env = this.ctx.createGain();
    const now = this.ctx.currentTime + delay;
    env.gain.setValueAtTime(gain, now);
    env.gain.exponentialRampToValueAtTime(0.0001, now + dur);

    src.connect(filter);
    filter.connect(env);
    env.connect(this.sfxGain);
    src.start(now);
  }

  setFeverMode(active) {
    const next = Boolean(active);
    if (this.feverMode === next) return;
    this.feverMode = next;
    if (this.bgmTimer) {
      clearInterval(this.bgmTimer);
      this.bgmTimer = null;
      if (this.bgmEnabled && this.ctx) {
        this._startBgmLoop();
      }
    }
  }

  _startBgmLoop() {
    if (this.bgmTimer) return;
    // Cozy 16-bit museum gallery waltz-gavotte (F major / D minor)
    const melody = [
      349.23, 0, 440.0, 523.25, 587.33, 0, 523.25, 440.0,
      392.0, 0, 440.0, 466.16, 440.0, 0, 349.23, 0,
      293.66, 0, 349.23, 440.0, 523.25, 0, 466.16, 440.0,
      392.0, 440.0, 392.0, 329.63, 349.23, 0, 0, 0
    ];
    const bass = [
      174.61, 261.63, 220.0, 261.63, 146.83, 220.0, 174.61, 220.0,
      196.0, 293.66, 174.61, 261.63, 130.81, 196.0, 174.61, 220.0
    ];
    const feverSparkle = [698.46, 880.0, 1046.5, 1174.66];
    const stepMs = this.feverMode ? 195 : 280;

    this.bgmTimer = setInterval(() => {
      if (!this.bgmEnabled || !this.ctx || this.ctx.state !== "running") return;
      if (document.visibilityState === "hidden") return;
      const idx = this.bgmStep % melody.length;
      const mFreq = melody[idx];
      if (mFreq > 0) {
        this._tone({
          freq: mFreq,
          type: this.feverMode ? "square" : "triangle",
          dur: this.feverMode ? 0.17 : 0.24,
          gain: this.feverMode ? 0.14 : 0.22,
          bus: "bgm"
        });
      }
      if (idx % 2 === 0) {
        const bFreq = bass[(idx / 2) % bass.length];
        this._tone({ freq: bFreq, type: "sine", dur: this.feverMode ? 0.26 : 0.38, gain: 0.25, bus: "bgm" });
      }
      if (this.feverMode && idx % 2 === 1) {
        const sFreq = feverSparkle[Math.floor(idx / 2) % feverSparkle.length];
        this._tone({ freq: sFreq, type: "triangle", dur: 0.11, gain: 0.12, bus: "bgm" });
      }
      this.bgmStep++;
    }, stepMs);
  }

  slabHover() {
    this._tone({ freq: 520, endFreq: 610, type: "triangle", dur: 0.045, gain: 0.08 });
  }

  slabSelect() {
    this._noiseBurst({ dur: 0.06, gain: 0.18, filterFreq: 680, filterType: "lowpass" });
    this._tone({ freq: 240, endFreq: 165, type: "square", dur: 0.08, gain: 0.14 });
  }

  loupeSweep() {
    this._tone({ freq: 640, endFreq: 1280, type: "sine", dur: 0.28, delay: 0.04, gain: 0.16 });
    this._tone({ freq: 980, endFreq: 1480, type: "triangle", dur: 0.22, delay: 0.12, gain: 0.12 });
  }

  runePing(index = 0) {
    const scale = [523.25, 659.25, 783.99, 987.77, 1046.5];
    const freq = scale[index % scale.length];
    this._tone({ freq, type: "sine", dur: 0.22, delay: 0.1 + index * 0.09, gain: 0.16 });
  }

  mountGolden() {
    this._noiseBurst({ dur: 0.09, gain: 0.24, filterFreq: 1200, filterType: "lowpass" });
    const chord = [523.25, 659.25, 783.99, 1046.5, 1318.51];
    chord.forEach((freq, i) => {
      this._tone({ freq, type: "triangle", dur: 0.34, delay: i * 0.045, gain: 0.22 });
    });
  }

  mountPlaster() {
    this._noiseBurst({ dur: 0.11, gain: 0.2, filterFreq: 520, filterType: "lowpass" });
    this._tone({ freq: 260, endFreq: 190, type: "triangle", dur: 0.18, gain: 0.16 });
  }

  goofySplat(sfxType = "duck") {
    this._noiseBurst({ dur: 0.14, gain: 0.28, filterFreq: 750, filterType: "bandpass" });
    if (sfxType === "duck") {
      this._tone({ freq: 420, endFreq: 290, type: "sawtooth", dur: 0.13, delay: 0.05, gain: 0.2 });
      this._tone({ freq: 450, endFreq: 270, type: "sawtooth", dur: 0.15, delay: 0.2, gain: 0.2 });
    } else if (sfxType === "toaster") {
      this._tone({ freq: 280, endFreq: 680, type: "square", dur: 0.1, delay: 0.04, gain: 0.18 });
      this._tone({ freq: 1480, type: "sine", dur: 0.35, delay: 0.15, gain: 0.24 });
    } else if (sfxType === "whistle") {
      this._tone({ freq: 720, endFreq: 1580, type: "sine", dur: 0.32, delay: 0.05, gain: 0.22 });
    } else if (sfxType === "bell") {
      for (let i = 0; i < 4; i++) {
        this._tone({ freq: i % 2 === 0 ? 1180 : 1380, type: "square", dur: 0.08, delay: 0.04 + i * 0.07, gain: 0.15 });
      }
    } else {
      this._tone({ freq: 180, endFreq: 560, type: "sine", dur: 0.24, delay: 0.04, gain: 0.25 });
    }
  }

  vipFanfare() {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((f, i) => {
      this._tone({ freq: f, type: "square", dur: 0.16, delay: i * 0.08, gain: 0.14 });
    });
    this._tone({ freq: 1567.98, type: "sine", dur: 0.28, delay: 0.34, gain: 0.2 });
  }

  wingComplete() {
    const notes = [392.0, 523.25, 659.25, 783.99, 659.25, 1046.5];
    const times = [0, 0.1, 0.2, 0.32, 0.44, 0.56];
    notes.forEach((f, i) => {
      this._tone({ freq: f, type: "triangle", dur: i === notes.length - 1 ? 0.55 : 0.18, delay: times[i], gain: 0.24 });
    });
  }

  feverStart() {
    const arp = [523.25, 659.25, 783.99, 1046.5, 1318.51, 1567.98];
    arp.forEach((f, i) => {
      this._tone({ freq: f, type: "square", dur: 0.16, delay: i * 0.055, gain: 0.15 });
    });
    this._tone({ freq: 2093.0, type: "sine", dur: 0.35, delay: 0.34, gain: 0.18 });
  }

  eventAlert(eventId = "amber_surge") {
    if (eventId === "fossil_bandit") {
      // Sneaky tiptoe minor sting
      const notes = [311.13, 293.66, 261.63, 233.08];
      notes.forEach((f, i) => {
        this._tone({ freq: f, type: "sawtooth", dur: 0.11, delay: i * 0.08, gain: 0.12 });
      });
    } else if (eventId === "critic_visit") {
      // Royal brass announcement
      this._tone({ freq: 440, type: "triangle", dur: 0.11, delay: 0, gain: 0.2 });
      this._tone({ freq: 440, type: "triangle", dur: 0.11, delay: 0.12, gain: 0.2 });
      this._tone({ freq: 659.25, type: "triangle", dur: 0.28, delay: 0.24, gain: 0.22 });
    } else {
      // Amber surge crystalline chime
      const chime = [783.99, 987.77, 1174.66, 1567.98];
      chime.forEach((f, i) => {
        this._tone({ freq: f, type: "sine", dur: 0.24, delay: i * 0.06, gain: 0.18 });
      });
    }
  }

  banditFoiled() {
    this._noiseBurst({ dur: 0.1, gain: 0.24, filterFreq: 1600, filterType: "highpass" });
    this._tone({ freq: 880, endFreq: 180, type: "sawtooth", dur: 0.32, delay: 0.05, gain: 0.16 });
    this._tone({ freq: 1046.5, type: "triangle", dur: 0.24, delay: 0.28, gain: 0.22 });
  }

  cameraShutter() {
    this._noiseBurst({ dur: 0.035, delay: 0, gain: 0.16, filterFreq: 2400, filterType: "highpass" });
    this._noiseBurst({ dur: 0.035, delay: 0.055, gain: 0.12, filterFreq: 1900, filterType: "highpass" });
  }
}
