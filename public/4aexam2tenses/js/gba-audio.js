// Authentic 4-Channel Game Boy Advance Web Audio Synthesizer
// Channels: 2 Custom Duty-Cycle Pulse Waves + 1 Triangle Bass + 1 LFSR Noise Percussion

class GBASoundSystem {
  constructor() {
    this.ctx = null;
    this.pulseWave25 = null;
    this.muted = false;
    this.bgmTimer = null;
    this.step = 0;
    this.track = "elite4"; // "elite4" | "champion"
    this.lowHpTimer = null;
  }

  init() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      this.ctx = new AudioCtx();
      // Build authentic GBA 25% pulse duty-cycle harmonic wave
      const real = new Float32Array(16);
      const imag = new Float32Array(16);
      for (let n = 1; n < 16; n++) {
        imag[n] = (2 / (n * Math.PI)) * Math.sin(n * Math.PI * 0.25);
      }
      this.pulseWave25 = this.ctx.createPeriodicWave(real, imag);
    }
    if (this.ctx.state === "suspended") this.ctx.resume();
  }

  toggleMute() {
    this.muted = !this.muted;
    if (this.muted) {
      this.stopBGM();
      this.setLowHpAlarm(false);
    } else {
      this.init();
      this.startBGM(this.track);
    }
    return this.muted;
  }

  tone(freq, dur, wave = "pulse25", vol = 0.07, delay = 0, slideTo = null) {
    if (this.muted) return;
    this.init();
    const t = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    if (wave === "pulse25" && this.pulseWave25) {
      osc.setPeriodicWave(this.pulseWave25);
    } else {
      osc.type = wave === "pulse25" ? "square" : wave;
    }

    osc.frequency.setValueAtTime(freq, t);
    if (slideTo) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(25, slideTo), t + dur);
    }

    gain.gain.setValueAtTime(vol, t);
    gain.gain.exponentialRampToValueAtTime(0.0008, t + dur);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(t);
    osc.stop(t + dur + 0.01);
  }

  noise(dur, vol = 0.06, delay = 0, cutoff = 900) {
    if (this.muted) return;
    this.init();
    const t = this.ctx.currentTime + delay;
    const len = Math.floor(this.ctx.sampleRate * dur);
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;

    const src = this.ctx.createBufferSource();
    src.buffer = buf;

    const filter = this.ctx.createBiquadFilter();
    filter.type = "bandpass";
    filter.frequency.setValueAtTime(cutoff, t);

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(vol, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + dur);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.ctx.destination);
    src.start(t);
  }

  playBlip() {
    this.tone(1046.5, 0.045, "pulse25", 0.06);
  }

  playAnswerRight() {
    this.tone(587.33, 0.08, "pulse25", 0.08, 0);
    this.tone(880.0, 0.15, "pulse25", 0.09, 0.07);
  }

  playAnswerWrong() {
    this.tone(185, 0.14, "sawtooth", 0.09, 0, 140);
    this.tone(140, 0.22, "sawtooth", 0.09, 0.12, 105);
  }

  playCry(pitch = 320, isShiny = false) {
    this.tone(pitch, 0.1, "pulse25", 0.07, 0, pitch * 1.42);
    this.tone(pitch * 1.3, 0.15, "sawtooth", 0.06, 0.08, pitch * 0.76);
    if (isShiny) {
      [1046, 1318, 1568, 2093].forEach((f, idx) => {
        this.tone(f, 0.11, "triangle", 0.08, 0.18 + idx * 0.06);
      });
    }
  }

  playMoveSFX(vfxType, effectiveness = 1) {
    if (vfxType === "electric") {
      this.noise(0.24, 0.1, 0, 1600);
      this.tone(1280, 0.08, "pulse25", 0.08, 0, 380);
      this.tone(1560, 0.12, "pulse25", 0.08, 0.08, 290);
    } else if (vfxType === "fire") {
      this.noise(0.32, 0.11, 0, 480);
      this.tone(250, 0.25, "sawtooth", 0.08, 0, 110);
    } else if (vfxType === "water" || vfxType === "ice") {
      this.noise(0.28, 0.09, 0, 800);
      this.tone(660, 0.18, "triangle", 0.08, 0, 990);
    } else if (vfxType === "leaf" || vfxType === "slash" || vfxType === "claw") {
      this.noise(0.14, 0.09, 0, 2100);
      this.tone(780, 0.12, "pulse25", 0.08, 0.02, 260);
    } else {
      this.noise(0.22, 0.1, 0, 350);
      this.tone(220, 0.2, "triangle", 0.09, 0, 90);
    }

    // Authentic GBA Hit Impact Sound
    const d = 0.24;
    if (effectiveness >= 2) {
      this.tone(175, 0.11, "pulse25", 0.1, d, 75);
      this.tone(235, 0.18, "pulse25", 0.11, d + 0.08, 60);
    } else {
      this.tone(190, 0.14, "pulse25", 0.09, d, 80);
    }
  }

  playFaint() {
    this.tone(410, 0.34, "pulse25", 0.08, 0, 92);
  }

  setLowHpAlarm(active) {
    if (active && !this.lowHpTimer && !this.muted) {
      this.lowHpTimer = setInterval(() => {
        if (this.muted) return;
        this.tone(987.77, 0.09, "pulse25", 0.045, 0);
        this.tone(783.99, 0.09, "pulse25", 0.045, 0.11);
      }, 950);
    } else if (!active && this.lowHpTimer) {
      clearInterval(this.lowHpTimer);
      this.lowHpTimer = null;
    }
  }

  startBGM(track = "elite4") {
    this.track = track;
    if (this.muted) return;
    this.init();
    this.stopBGM();
    this.step = 0;

    const e4Lead = [
      329.63, 0, 329.63, 392.0, 440.0, 0, 493.88, 440.0,
      392.0, 0, 329.63, 293.66, 329.63, 0, 246.94, 0,
      329.63, 0, 392.0, 440.0, 523.25, 0, 493.88, 440.0,
      493.88, 0, 587.33, 0, 659.25, 0, 0, 0
    ];
    const e4Bass = [
      164.81, 164.81, 196.0, 164.81, 220.0, 220.0, 196.0, 220.0,
      146.83, 146.83, 164.81, 146.83, 123.47, 123.47, 146.83, 164.81
    ];
    const champLead = [
      440.0, 0, 523.25, 587.33, 659.25, 0, 587.33, 659.25,
      783.99, 0, 659.25, 587.33, 523.25, 0, 587.33, 0,
      440.0, 0, 523.25, 659.25, 880.0, 0, 783.99, 659.25,
      587.33, 659.25, 783.99, 880.0, 987.77, 0, 0, 0
    ];
    const champBass = [
      220.0, 220.0, 261.63, 220.0, 174.61, 174.61, 220.0, 174.61,
      196.0, 196.0, 246.94, 196.0, 164.81, 164.81, 196.0, 246.94
    ];

    const ms = track === "champion" ? 132 : 148;
    this.bgmTimer = setInterval(() => {
      if (this.muted) return;
      const lead = this.track === "champion" ? champLead : e4Lead;
      const bass = this.track === "champion" ? champBass : e4Bass;
      const n1 = lead[this.step % lead.length];
      const n2 = bass[this.step % bass.length];
      if (n1 > 0) this.tone(n1, 0.11, "pulse25", 0.028, 0);
      if (n2 > 0) this.tone(n2, 0.12, "triangle", 0.044, 0);
      if (this.step % 2 === 1) this.noise(0.03, 0.016, 0, 2400);
      this.step++;
    }, ms);
  }

  stopBGM() {
    if (this.bgmTimer) {
      clearInterval(this.bgmTimer);
      this.bgmTimer = null;
    }
  }

  playVictoryFanfare() {
    this.stopBGM();
    this.setLowHpAlarm(false);
    const fanfare = [
      { f: 523.25, d: 0.12, t: 0.00 },
      { f: 523.25, d: 0.12, t: 0.14 },
      { f: 523.25, d: 0.12, t: 0.28 },
      { f: 523.25, d: 0.34, t: 0.42 },
      { f: 415.30, d: 0.34, t: 0.78 },
      { f: 466.16, d: 0.34, t: 1.14 },
      { f: 523.25, d: 0.22, t: 1.50 },
      { f: 466.16, d: 0.14, t: 1.74 },
      { f: 523.25, d: 0.65, t: 1.92 }
    ];
    fanfare.forEach((n) => {
      this.tone(n.f, n.d, "pulse25", 0.08, n.t);
      this.tone(n.f * 0.5, n.d, "triangle", 0.08, n.t);
    });
  }
}

const gbaAudio = new GBASoundSystem();