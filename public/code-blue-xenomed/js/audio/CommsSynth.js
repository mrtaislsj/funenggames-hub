// CommsSynth.js — Stereo-Panned Clinical Foley & Radio Voice Blips (Web Audio API)
export class CommsSynth {
  constructor(wardAudio) {
    this.wardAudio = wardAudio;
  }

  _play({ freq = 440, endFreq = null, type = "sine", dur = 0.1, gain = 0.14, pan = 0 }) {
    const ctx = this.wardAudio.ensureContext();
    if (!ctx || this.wardAudio.muted || ctx.state !== "running") return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq) osc.frequency.exponentialRampToValueAtTime(endFreq, now + dur);

    g.gain.setValueAtTime(0.0001, now);
    g.gain.exponentialRampToValueAtTime(gain, now + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, now + dur);

    osc.connect(g);
    if (typeof ctx.createStereoPanner === "function") {
      const p = ctx.createStereoPanner();
      p.pan.value = pan;
      g.connect(p);
      p.connect(this.wardAudio.masterGain);
    } else {
      g.connect(this.wardAudio.masterGain);
    }
    osc.start(now);
    osc.stop(now + dur + 0.02);
  }

  playClick() {
    this._play({ freq: 720, endFreq: 480, type: "triangle", dur: 0.05, gain: 0.1 });
  }

  playLatchRattle() {
    this._play({ freq: 185, endFreq: 110, type: "square", dur: 0.07, gain: 0.14, pan: 0.2 });
    setTimeout(() => this._play({ freq: 150, endFreq: 95, type: "square", dur: 0.08, gain: 0.14, pan: -0.2 }), 65);
  }

  playUnlatch() {
    this._play({ freq: 520, endFreq: 1040, type: "triangle", dur: 0.12, gain: 0.16, pan: 0.15 });
    setTimeout(() => this._play({ freq: 780, endFreq: 1560, type: "sine", dur: 0.16, gain: 0.16, pan: -0.15 }), 90);
  }

  playScannerSweep() {
    this._play({ freq: 900, endFreq: 220, type: "sawtooth", dur: 0.34, gain: 0.12 });
  }

  playWrongTrap() {
    this._play({ freq: 240, endFreq: 120, type: "sawtooth", dur: 0.22, gain: 0.16 });
  }

  playCorrectTreatment(streak = 1) {
    const base = 523.25 * Math.pow(1.06, Math.min(6, streak));
    [base, base * 1.25, base * 1.5].forEach((f, idx) => {
      setTimeout(() => this._play({ freq: f, type: "triangle", dur: 0.18, gain: 0.16, pan: (idx - 1) * 0.25 }), idx * 75);
    });
  }

  playHypospray() {
    this._play({ freq: 1400, endFreq: 420, type: "sine", dur: 0.18, gain: 0.14 });
    setTimeout(() => this._play({ freq: 660, endFreq: 990, type: "triangle", dur: 0.2, gain: 0.12 }), 90);
  }

  playRadioBlip() {
    this._play({ freq: 640 + Math.random() * 180, type: "square", dur: 0.035, gain: 0.05 });
  }
}
