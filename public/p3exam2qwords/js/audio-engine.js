// 6-Biome Adaptive 16-Bit Chiptune Synth + Authentic Pokémon Cry MP3 Player + SLR Foley
class AudioEngine {
  constructor() {
    this.ctx = null;
    this.masterGain = null;
    this.volume = 0.35;
    this.muted = false;
    this.bgmTimer = null;
    this.step = 0;
    this.streak = 0;
    this.biome = "forest";
    this.cryCache = {};
  }

  unlock() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.muted ? 0 : this.volume;
      this.masterGain.connect(this.ctx.destination);
      this._startBgmLoop();
    }
    if (this.ctx && this.ctx.state === "suspended") {
      this.ctx.resume();
    }
  }

  setBiome(biomeKey) {
    if (BIOME_CONFIG[biomeKey]) {
      this.biome = biomeKey;
    }
  }

  setVolume(val) {
    this.volume = Math.max(0, Math.min(1, val));
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(this.muted ? 0 : this.volume, this.ctx.currentTime, 0.02);
    }
  }

  toggleMute() {
    this.muted = !this.muted;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(this.muted ? 0 : this.volume, this.ctx.currentTime, 0.02);
    }
    return this.muted;
  }

  setStreak(streak) {
    this.streak = streak;
  }

  // 6 Original Biome Soundtracks (bass, lead, sparkle arpeggios, waveform timbre)
  _getBiomeTrack() {
    const tracks = {
      forest: {
        bass: [130.81, 130.81, 164.81, 196.0, 174.61, 174.61, 146.83, 196.0],
        lead: [523.25, 0, 659.25, 587.33, 523.25, 392.0, 440.0, 493.88, 523.25, 659.25, 783.99, 659.25, 587.33, 0, 493.88, 0],
        arp:  [1046.5, 1318.5, 1567.98, 1318.5],
        leadWave: "sine",
        bassWave: "triangle"
      },
      river: {
        bass: [146.83, 146.83, 196.0, 220.0, 174.61, 174.61, 164.81, 196.0],
        lead: [587.33, 659.25, 783.99, 0, 880.0, 783.99, 659.25, 587.33, 523.25, 0, 587.33, 659.25, 783.99, 659.25, 587.33, 0],
        arp:  [1174.66, 1318.51, 1567.98, 1760.0],
        leadWave: "triangle",
        bassWave: "sine"
      },
      volcano: {
        bass: [110.0, 110.0, 130.81, 146.83, 123.47, 110.0, 98.0, 130.81],
        lead: [440.0, 0, 523.25, 587.33, 659.25, 587.33, 523.25, 440.0, 392.0, 440.0, 523.25, 0, 587.33, 523.25, 493.88, 0],
        arp:  [880.0, 1046.5, 1318.5, 1174.66],
        leadWave: "triangle",
        bassWave: "sawtooth"
      },
      glacier: {
        bass: [164.81, 164.81, 196.0, 246.94, 220.0, 196.0, 164.81, 146.83],
        lead: [987.77, 0, 880.0, 783.99, 659.25, 0, 783.99, 987.77, 1174.66, 987.77, 880.0, 0, 783.99, 659.25, 587.33, 0],
        arp:  [1318.51, 1567.98, 1975.53, 1567.98],
        leadWave: "sine",
        bassWave: "sine"
      },
      ruins: {
        bass: [110.0, 110.0, 103.83, 110.0, 130.81, 123.47, 98.0, 103.83],
        lead: [440.0, 523.25, 0, 622.25, 587.33, 523.25, 440.0, 0, 392.0, 493.88, 587.33, 0, 523.25, 493.88, 415.3, 0],
        arp:  [880.0, 1046.5, 1244.51, 1046.5],
        leadWave: "triangle",
        bassWave: "triangle"
      },
      summit: {
        bass: [130.81, 164.81, 196.0, 246.94, 220.0, 196.0, 174.61, 196.0],
        lead: [659.25, 783.99, 987.77, 1046.5, 987.77, 783.99, 739.99, 0, 659.25, 783.99, 1174.66, 1046.5, 987.77, 0, 783.99, 0],
        arp:  [1046.5, 1318.51, 1567.98, 1975.53],
        leadWave: "sine",
        bassWave: "triangle"
      }
    };
    return tracks[this.biome] || tracks.forest;
  }

  _startBgmLoop() {
    if (this.bgmTimer) return;
    this.bgmTimer = setInterval(() => {
      if (!this.ctx || this.muted || this.ctx.state !== "running") return;
      const now = this.ctx.currentTime;
      const s = this.step % 16;
      const tr = this._getBiomeTrack();

      if (s % 2 === 0) {
        const bFreq = tr.bass[(s / 2) % tr.bass.length];
        const bGain = tr.bassWave === "sawtooth" ? 0.05 : 0.11;
        this._playTone(bFreq, tr.bassWave, 0.22, bGain, now);
      }

      const lFreq = tr.lead[s];
      if (lFreq > 0) {
        this._playTone(lFreq, tr.leadWave, 0.24, 0.095, now);
      }

      if (this.streak >= 3) {
        const aFreq = tr.arp[s % tr.arp.length];
        this._playTone(aFreq, "triangle", 0.11, 0.042, now);
      }

      if (this.streak >= 5 && s % 4 === 0) {
        this._playTone(tr.arp[2], "sine", 0.34, 0.038, now);
      }

      this.step++;
    }, 220);
  }

  _playTone(freq, type, duration, gainVal, startTime, endFreq = null) {
    if (!this.ctx || !this.masterGain) return;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, startTime);
    if (endFreq) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), startTime + duration);
    }

    g.gain.setValueAtTime(0.0001, startTime);
    g.gain.linearRampToValueAtTime(gainVal, startTime + 0.014);
    g.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

    osc.connect(g);
    g.connect(this.masterGain);
    osc.start(startTime);
    osc.stop(startTime + duration + 0.02);
  }

  playRustle(biome = "forest") {
    this.unlock();
    if (!this.ctx || this.muted) return;
    const now = this.ctx.currentTime;
    const bufferSize = Math.floor(this.ctx.sampleRate * 0.2);
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) data[i] = Math.random() * 2 - 1;

    const noise = this.ctx.createBufferSource();
    noise.buffer = buffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = "bandpass";
    const freqMap = { forest: 1450, river: 900, volcano: 650, glacier: 2400, ruins: 1100, summit: 2800 };
    filter.frequency.setValueAtTime(freqMap[biome] || 1400, now);
    filter.Q.value = 2.4;

    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.14, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.2);

    noise.connect(filter);
    filter.connect(g);
    g.connect(this.masterGain);
    noise.start(now);
  }

  playZoneTransition() {
    this.unlock();
    if (!this.ctx || this.muted) return;
    const now = this.ctx.currentTime;
    const chord = [392.0, 523.25, 659.25, 783.99, 1046.5];
    chord.forEach((f, idx) => {
      this._playTone(f, "triangle", 0.32, 0.14, now + idx * 0.055);
    });
  }

  playLockOn(tier = 1, isShiny = false) {
    this.unlock();
    if (!this.ctx || this.muted) return;
    const now = this.ctx.currentTime;

    // Crisp SLR Autofocus Double-Beep
    this._playTone(2200, "sine", 0.045, 0.12, now);
    this._playTone(2640, "sine", 0.055, 0.14, now + 0.06);

    const notes = tier >= 5
      ? [523.25, 659.25, 783.99, 1046.5, 1318.5]
      : [523.25, 659.25, 783.99];
    notes.forEach((f, idx) => {
      this._playTone(f, "triangle", 0.18, 0.18, now + 0.1 + idx * 0.06);
    });

    if (isShiny) {
      this.playShinySparkle(now + 0.22);
    }
  }

  playShinySparkle(startOffset = null) {
    this.unlock();
    if (!this.ctx || this.muted) return;
    const now = startOffset || this.ctx.currentTime;
    const sparkles = [1046.5, 1318.5, 1567.98, 2093.0, 2637.02, 3135.96];
    sparkles.forEach((f, i) => {
      this._playTone(f, "sine", 0.28, 0.16, now + i * 0.055);
    });
  }

  playBerryToss() {
    this.unlock();
    if (!this.ctx || this.muted) return;
    const now = this.ctx.currentTime;
    this._playTone(320, "sine", 0.16, 0.15, now, 760);
    setTimeout(() => {
      if (!this.ctx || this.muted) return;
      const t = this.ctx.currentTime;
      this._playTone(659.25, "triangle", 0.12, 0.18, t, 880);
      this._playTone(880.0, "triangle", 0.18, 0.2, t + 0.09, 1174.66);
    }, 300);
  }

  playZoomClick(zoomedIn) {
    this.unlock();
    if (!this.ctx || this.muted) return;
    const now = this.ctx.currentTime;
    this._playTone(zoomedIn ? 480 : 680, "triangle", 0.09, 0.14, now, zoomedIn ? 780 : 420);
  }

  playWrong() {
    this.unlock();
    if (!this.ctx || this.muted) return;
    const now = this.ctx.currentTime;
    this._playTone(220, "sawtooth", 0.16, 0.13, now, 165);
    this._playTone(175, "sawtooth", 0.22, 0.13, now + 0.13, 128);
  }

  playShutterAndReveal(tier = 1, isShiny = false) {
    this.unlock();
    if (!this.ctx || this.muted) return;
    const now = this.ctx.currentTime;

    // Mechanical SLR mirror slap + curtain + motor film advance
    this._playTone(170, "square", 0.042, 0.28, now, 62);
    this._playTone(1120, "triangle", 0.032, 0.22, now + 0.035, 320);
    this._playTone(250, "sawtooth", 0.16, 0.085, now + 0.09, 430);

    if (tier === 7) {
      const melody = [783.99, 987.77, 1174.66, 1318.51, 1567.98, 2093.0];
      melody.forEach((f, i) => this._playTone(f, "triangle", 0.26, 0.2, now + 0.26 + i * 0.072));
    } else if (tier >= 5 || isShiny) {
      const fanfare = [523.25, 659.25, 783.99, 1046.5, 1318.5];
      fanfare.forEach((f, i) => this._playTone(f, "triangle", 0.24, 0.19, now + 0.26 + i * 0.075));
    } else {
      const chime = [587.33, 739.99, 880.0];
      chime.forEach((f, i) => this._playTone(f, "sine", 0.2, 0.17, now + 0.26 + i * 0.075));
    }
  }

  playVictoryFanfare() {
    this.unlock();
    if (!this.ctx || this.muted) return;
    const now = this.ctx.currentTime;
    const notes = [523.25, 659.25, 783.99, 1046.5, 783.99, 1046.5, 1318.51, 1567.98];
    const times = [0, 0.1, 0.2, 0.32, 0.48, 0.58, 0.72, 0.88];
    notes.forEach((f, i) => {
      this._playTone(f, "triangle", 0.28, 0.22, now + times[i]);
    });
  }

  // Plays authentic MP3 Pokémon cry when available, with zero-latency synth fallback!
  playCreatureCry(entryOrProfile) {
    this.unlock();
    if (this.muted) return;

    const isObj = typeof entryOrProfile === "object" && entryOrProfile !== null;
    const code = isObj ? entryOrProfile.code : null;
    const profile = isObj ? entryOrProfile.cry : entryOrProfile;

    if (code && code !== "060") {
      try {
        let audio = this.cryCache[code];
        if (!audio) {
          audio = new Audio(`assets/cries/${code}.mp3`);
          this.cryCache[code] = audio;
        }
        audio.currentTime = 0;
        audio.volume = Math.min(1, this.volume * 1.15);
        const playPromise = audio.play();
        if (playPromise && typeof playPromise.catch === "function") {
          playPromise.catch(() => this._playSynthCry(profile));
        }
        return;
      } catch {
        // Fallback below
      }
    }

    this._playSynthCry(profile);
  }

  _playSynthCry(profile) {
    if (!this.ctx || this.muted) return;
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
      default:
        this._playTone(440, "triangle", 0.14, 0.18, now, 587);
        this._playTone(523, "sine", 0.16, 0.16, now + 0.11, 493);
        break;
    }
  }
}
