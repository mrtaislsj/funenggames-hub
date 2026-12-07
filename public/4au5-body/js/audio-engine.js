// Zero-Dependency Web Audio API 16-Bit Soundtrack, SLR Foley & 31 Creature Cries
class AudioEngine {
  constructor() {
    this.ctx = null;
    this.masterGain = null;
    this.volume = 0.35;
    this.muted = false;
    this.bgmTimer = null;
    this.step = 0;
    this.streak = 0;
  }

  unlock() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.muted ? 0 : this.volume;
      this.masterGain.connect(this.ctx.destination);
      this._startBgmLoop();
    }
    if (this.ctx.state === "suspended") {
      this.ctx.resume();
    }
  }

  setVolume(val) {
    this.volume = Math.max(0, Math.min(1, val));
    if (this.masterGain) {
      this.masterGain.gain.setTargetAtTime(this.muted ? 0 : this.volume, this.ctx.currentTime, 0.02);
    }
  }

  toggleMute() {
    this.muted = !this.muted;
    if (this.masterGain) {
      this.masterGain.gain.setTargetAtTime(this.muted ? 0 : this.volume, this.ctx.currentTime, 0.02);
    }
    return this.muted;
  }

  setStreak(streak) {
    this.streak = streak;
  }

  _startBgmLoop() {
    if (this.bgmTimer) return;
    const bassNotes = [130.81, 130.81, 164.81, 196.0, 174.61, 174.61, 146.83, 196.0];
    const leadNotes = [523.25, 0, 659.25, 587.33, 523.25, 392.0, 440.0, 493.88, 523.25, 659.25, 783.99, 659.25, 587.33, 0, 493.88, 0];
    const arpNotes  = [1046.5, 1318.5, 1567.98, 1318.5];

    this.bgmTimer = setInterval(() => {
      if (!this.ctx || this.muted || this.ctx.state !== "running") return;
      const now = this.ctx.currentTime;
      const s = this.step % 16;

      if (s % 2 === 0) {
        const bFreq = bassNotes[(s / 2) % bassNotes.length];
        this._playTone(bFreq, "triangle", 0.22, 0.14, now);
      }

      const lFreq = leadNotes[s];
      if (lFreq > 0) {
        this._playTone(lFreq, "sine", 0.24, 0.11, now);
      }

      if (this.streak >= 3) {
        const aFreq = arpNotes[s % arpNotes.length];
        this._playTone(aFreq, "triangle", 0.1, 0.05, now);
      }

      if (this.streak >= 5 && s % 4 === 0) {
        this._playTone(1567.98, "sine", 0.35, 0.045, now);
      }

      this.step++;
    }, 230);
  }

  _playTone(freq, type, duration, gainVal, startTime, endFreq = null) {
    if (!this.ctx) return;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, startTime);
    if (endFreq) {
      osc.frequency.exponentialRampToValueAtTime(endFreq, startTime + duration);
    }

    g.gain.setValueAtTime(0.0001, startTime);
    g.gain.linearRampToValueAtTime(gainVal, startTime + 0.015);
    g.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

    osc.connect(g);
    g.connect(this.masterGain);
    osc.start(startTime);
    osc.stop(startTime + duration + 0.02);
  }

  playRustle() {
    this.unlock();
    const now = this.ctx.currentTime;
    const bufferSize = this.ctx.sampleRate * 0.18;
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) data[i] = Math.random() * 2 - 1;

    const noise = this.ctx.createBufferSource();
    noise.buffer = buffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = "bandpass";
    filter.frequency.setValueAtTime(1400, now);
    filter.Q.value = 2.5;

    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.14, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.18);

    noise.connect(filter);
    filter.connect(g);
    g.connect(this.masterGain);
    noise.start(now);
  }

  playLockOn(tier = 1) {
    this.unlock();
    const now = this.ctx.currentTime;
    const notes = tier >= 5 ? [523.25, 659.25, 783.99, 1046.5, 1318.5] : [523.25, 659.25, 783.99];
    notes.forEach((f, idx) => {
      this._playTone(f, "triangle", 0.18, 0.2, now + idx * 0.065);
    });
  }

  playWrong() {
    this.unlock();
    const now = this.ctx.currentTime;
    this._playTone(220, "sawtooth", 0.18, 0.15, now, 165);
    this._playTone(175, "sawtooth", 0.24, 0.15, now + 0.14, 130);
  }

  playShutterAndReveal(tier = 1) {
    this.unlock();
    const now = this.ctx.currentTime;

    this._playTone(180, "square", 0.045, 0.28, now, 65);
    this._playTone(950, "triangle", 0.035, 0.22, now + 0.04, 300);
    this._playTone(260, "sawtooth", 0.16, 0.09, now + 0.09, 440);

    if (tier === 7) {
      const melody = [783.99, 987.77, 1174.66, 1318.51, 1567.98, 2093.0];
      melody.forEach((f, i) => this._playTone(f, "triangle", 0.26, 0.22, now + 0.28 + i * 0.075));
    } else if (tier >= 5) {
      const fanfare = [523.25, 659.25, 783.99, 1046.5, 1318.5];
      fanfare.forEach((f, i) => this._playTone(f, "triangle", 0.24, 0.2, now + 0.28 + i * 0.08));
    } else {
      const chime = [587.33, 739.99, 880.0];
      chime.forEach((f, i) => this._playTone(f, "sine", 0.2, 0.18, now + 0.28 + i * 0.08));
    }
  }

  playCreatureCry(profile) {
    this.unlock();
    const now = this.ctx.currentTime;

    switch (profile) {
      case "poyo":
        this._playTone(660, "sine", 0.11, 0.26, now, 880);
        this._playTone(784, "triangle", 0.22, 0.28, now + 0.12, 1175);
        break;
      case "pika":
        this._playTone(740, "square", 0.09, 0.15, now, 980);
        this._playTone(1120, "triangle", 0.18, 0.2, now + 0.09, 880);
        break;
      case "mew":
      case "celebi":
        this._playTone(1046.5, "sine", 0.16, 0.2, now, 1568);
        this._playTone(1318.5, "sine", 0.24, 0.18, now + 0.14, 1760);
        break;
      case "dragon":
      case "leviathan":
      case "titan":
      case "sky":
        this._playTone(165, "sawtooth", 0.28, 0.22, now, 95);
        this._playTone(220, "square", 0.24, 0.16, now + 0.1, 130);
        break;
      case "icebird":
      case "thunder":
        this._playTone(880, "sawtooth", 0.14, 0.18, now, 1320);
        this._playTone(1174, "triangle", 0.22, 0.2, now + 0.12, 660);
        break;
      case "ghost":
      case "psychic":
        this._playTone(540, "sine", 0.26, 0.18, now, 390);
        this._playTone(620, "triangle", 0.22, 0.14, now + 0.12, 460);
        break;
      case "bird":
      case "chirp":
        this._playTone(920, "triangle", 0.09, 0.18, now, 1240);
        this._playTone(1100, "triangle", 0.11, 0.18, now + 0.09, 960);
        break;
      default:
        this._playTone(440, "triangle", 0.14, 0.18, now, 587);
        this._playTone(523, "sine", 0.16, 0.16, now + 0.11, 493);
        break;
    }
  }
}
