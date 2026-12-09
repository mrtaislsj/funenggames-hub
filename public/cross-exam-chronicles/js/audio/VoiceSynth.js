// Cross-Exam Chronicles — 16-Bit Procedural Voice Blips & Courtroom Foley

export class VoiceSynth {
  constructor() {
    this.ctx = null;
    this.sfxGain = null;
    this.muted = false;
  }

  init(audioCtx) {
    this.ctx = audioCtx;
    this.sfxGain = this.ctx.createGain();
    this.sfxGain.gain.value = 0.42;
    this.sfxGain.connect(this.ctx.destination);
  }

  setMuted(m) {
    this.muted = m;
    if (this.sfxGain && this.ctx) {
      this.sfxGain.gain.setTargetAtTime(m ? 0 : 0.42, this.ctx.currentTime, 0.03);
    }
  }

  // Classic 16-bit Ace Attorney typewriter voice blip
  playBlip(speaker = "grandpa") {
    if (!this.ctx || this.muted) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();

    const profiles = {
      judge: { freq: 155, type: "sawtooth", dur: 0.045 },
      grandpa: { freq: 245, type: "triangle", dur: 0.04 },
      grandma: { freq: 390, type: "sine", dur: 0.038 },
      defense: { freq: 310, type: "square", dur: 0.035 },
      both: { freq: 330, type: "triangle", dur: 0.04 }
    };

    const p = profiles[speaker] || profiles.grandpa;
    const jitter = (Math.random() - 0.5) * 18;
    osc.type = p.type;
    osc.frequency.setValueAtTime(p.freq + jitter, now);

    g.gain.setValueAtTime(0.14, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + p.dur);

    osc.connect(g);
    g.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + p.dur + 0.01);
  }

  // Wet highlighter / golden ink chime on valid sentence tap
  playEvidenceChime(isDualComplete = false) {
    if (!this.ctx || this.muted) return;
    const now = this.ctx.currentTime;
    const notes = isDualComplete ? [523.25, 659.25, 783.99, 1046.5] : [587.33, 880];
    notes.forEach((f, idx) => {
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(f, now + idx * 0.055);
      g.gain.setValueAtTime(0.24, now + idx * 0.055);
      g.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.055 + 0.24);
      osc.connect(g);
      g.connect(this.sfxGain);
      osc.start(now + idx * 0.055);
      osc.stop(now + idx * 0.055 + 0.26);
    });
  }

  // Dramatic 16-bit "OBJECTION!" / "HOLD IT!" brass hit
  playObjectionChord() {
    if (!this.ctx || this.muted) return;
    const now = this.ctx.currentTime;
    [220, 329.63, 440, 554.37].forEach((f) => {
      const osc = this.ctx.createOscillator();
      const filt = this.ctx.createBiquadFilter();
      const g = this.ctx.createGain();
      osc.type = "sawtooth";
      osc.frequency.setValueAtTime(f, now);
      filt.type = "lowpass";
      filt.frequency.setValueAtTime(2600, now);
      filt.frequency.exponentialRampToValueAtTime(600, now + 0.35);
      g.gain.setValueAtTime(0.18, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.38);
      osc.connect(filt);
      filt.connect(g);
      g.connect(this.sfxGain);
      osc.start(now);
      osc.stop(now + 0.4);
    });
  }

  // Reverberant wooden gavel slam
  playGavelSlam() {
    if (!this.ctx || this.muted) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = "triangle";
    osc.frequency.setValueAtTime(160, now);
    osc.frequency.exponentialRampToValueAtTime(45, now + 0.14);
    g.gain.setValueAtTime(0.55, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
    osc.connect(g);
    g.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.24);
  }

  // Mistake / keyword trap buzzer
  playPenaltyBuzz() {
    if (!this.ctx || this.muted) return;
    const now = this.ctx.currentTime;
    [140, 105].forEach((f, idx) => {
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = "sawtooth";
      osc.frequency.setValueAtTime(f, now + idx * 0.09);
      g.gain.setValueAtTime(0.24, now + idx * 0.09);
      g.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.09 + 0.16);
      osc.connect(g);
      g.connect(this.sfxGain);
      osc.start(now + idx * 0.09);
      osc.stop(now + idx * 0.09 + 0.18);
    });
  }

  // Victory fanfare
  playFanfare() {
    if (!this.ctx || this.muted) return;
    const now = this.ctx.currentTime;
    const seq = [523.25, 659.25, 783.99, 1046.5, 783.99, 1046.5];
    const times = [0, 0.1, 0.2, 0.32, 0.48, 0.6];
    seq.forEach((f, i) => {
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = "square";
      osc.frequency.setValueAtTime(f, now + times[i]);
      g.gain.setValueAtTime(0.16, now + times[i]);
      g.gain.exponentialRampToValueAtTime(0.001, now + times[i] + 0.26);
      osc.connect(g);
      g.connect(this.sfxGain);
      osc.start(now + times[i]);
      osc.stop(now + times[i] + 0.28);
    });
  }
}
