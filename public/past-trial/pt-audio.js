// The SLSJ Past Tense Championship — Procedural Web Audio Synthesizer (TrialAudioEngine)
// AudioContext -> [Dry + Stereo Algorithmic Reverb Bus] -> DynamicsCompressorNode -> Master Gain
// Strictly ZERO external audio files, ZERO Unicode emojis, and ZERO SVG elements.

const STORAGE_VOL_KEY = "slsj_past_trial_vol";
const STORAGE_MUTE_KEY = "slsj_past_trial_muted";

export class TrialAudioEngine {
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
      // Ignore storage restrictions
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
    this.dryBus.gain.setValueAtTime(0.9, ac.currentTime);

    this.reverbSend = ac.createGain();
    this.reverbSend.gain.setValueAtTime(0.32, ac.currentTime);

    this.convolver = ac.createConvolver();
    this.convolver.buffer = this._createAmphitheaterImpulse(ac, 1.55, 2.7);

    this.dryBus.connect(this.compressor);
    this.reverbSend.connect(this.convolver);
    this.convolver.connect(this.compressor);
    this.compressor.connect(this.masterGain);
    this.masterGain.connect(ac.destination);

    this.noiseBuffer = this._createNoiseBuffer(ac, 1.6);
    return ac;
  }

  _createAmphitheaterImpulse(ac, durationSec = 1.5, decay = 2.7) {
    const rate = ac.sampleRate;
    const len = Math.max(1, Math.floor(rate * durationSec));
    const buf = ac.createBuffer(2, len, rate);
    for (let ch = 0; ch < 2; ch += 1) {
      const data = buf.getChannelData(ch);
      for (let i = 0; i < len; i += 1) {
        const t = i / len;
        const env = Math.pow(1 - t, decay);
        data[i] = (Math.random() * 2 - 1) * env * (i < rate * 0.022 ? 0.52 : 1);
      }
    }
    return buf;
  }

  _createNoiseBuffer(ac, durationSec = 1.6) {
    const len = Math.max(1, Math.floor(ac.sampleRate * durationSec));
    const buf = ac.createBuffer(1, len, ac.sampleRate);
    const data = buf.getChannelData(0);
    let b0 = 0;
    let b1 = 0;
    let b2 = 0;
    for (let i = 0; i < len; i += 1) {
      const w = Math.random() * 2 - 1;
      b0 = 0.997 * b0 + w * 0.029;
      b1 = 0.985 * b1 + w * 0.032;
      b2 = 0.95 * b2 + w * 0.048;
      data[i] = Math.max(-1, Math.min(1, (b0 + b1 + b2 + w * 0.4) * 0.85));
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

  setVolume(v) {
    this.volume = Math.max(0, Math.min(1, Number(v) || 0));
    try {
      window.localStorage?.setItem(STORAGE_VOL_KEY, String(this.volume));
    } catch {}
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(this.muted ? 0 : this.volume, this.ctx.currentTime, 0.02);
    }
  }

  setMuted(m) {
    this.muted = Boolean(m);
    try {
      window.localStorage?.setItem(STORAGE_MUTE_KEY, this.muted ? "1" : "0");
    } catch {}
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(this.muted ? 0 : this.volume, this.ctx.currentTime, 0.02);
    }
  }

  toggleMute() {
    this.setMuted(!this.muted);
    return this.muted;
  }

  _rand(base, spread = 0.05) {
    return base * (1 + (Math.random() * 2 - 1) * spread);
  }

  // Tactile carved-marble tile click (MC shield or QWERTY key)
  playMarbleClick(pitchScale = 1) {
    const ac = this._ready();
    if (!ac) return;
    const now = ac.currentTime;

    const osc = ac.createOscillator();
    const g = ac.createGain();
    osc.type = "triangle";
    const f0 = this._rand(1180 * pitchScale, 0.06);
    osc.frequency.setValueAtTime(f0, now);
    osc.frequency.exponentialRampToValueAtTime(f0 * 0.34, now + 0.042);

    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(0.18, now + 0.004);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.05);

    osc.connect(g);
    g.connect(this.dryBus);
    osc.start(now);
    osc.stop(now + 0.055);

    // Crisp stone transient
    if (this.noiseBuffer) {
      const src = ac.createBufferSource();
      src.buffer = this.noiseBuffer;
      const bp = ac.createBiquadFilter();
      bp.type = "bandpass";
      bp.frequency.setValueAtTime(this._rand(2600, 0.1), now);
      bp.Q.setValueAtTime(3.2, now);
      const ng = ac.createGain();
      ng.gain.setValueAtTime(0.14, now);
      ng.gain.exponentialRampToValueAtTime(0.0001, now + 0.028);
      src.connect(bp);
      bp.connect(ng);
      ng.connect(this.dryBus);
      src.start(now);
      src.stop(now + 0.032);
    }
  }

  // Correct answer: sub-bass stone drop + band-passed marble shatter + bright lyre pluck
  playShieldShatter(multiplier = 1) {
    const ac = this._ready();
    if (!ac) return;
    const now = ac.currentTime;

    // 1. Sub-bass stone pitch drop
    const sub = ac.createOscillator();
    const subG = ac.createGain();
    sub.type = "sine";
    sub.frequency.setValueAtTime(this._rand(148, 0.04), now);
    sub.frequency.exponentialRampToValueAtTime(42, now + 0.19);
    subG.gain.setValueAtTime(0.32, now);
    subG.gain.exponentialRampToValueAtTime(0.0001, now + 0.21);
    sub.connect(subG);
    subG.connect(this.dryBus);
    sub.start(now);
    sub.stop(now + 0.22);

    // 2. Band-passed marble shatter noise burst
    if (this.noiseBuffer) {
      const src = ac.createBufferSource();
      src.buffer = this.noiseBuffer;
      const bp = ac.createBiquadFilter();
      bp.type = "bandpass";
      bp.frequency.setValueAtTime(this._rand(1850, 0.12), now);
      bp.frequency.exponentialRampToValueAtTime(620, now + 0.16);
      bp.Q.setValueAtTime(1.8, now);
      const ng = ac.createGain();
      ng.gain.setValueAtTime(0.24, now);
      ng.gain.exponentialRampToValueAtTime(0.0001, now + 0.18);
      src.connect(bp);
      bp.connect(ng);
      ng.connect(this.dryBus);
      ng.connect(this.reverbSend);
      src.start(now);
      src.stop(now + 0.19);
    }

    // 3. Ascending Ancient Greek lyre triad accent
    const notes = [523.25, 659.25, 783.99, 1046.5];
    const baseIdx = Math.min(notes.length - 2, Math.max(0, multiplier - 1));
    [notes[baseIdx], notes[baseIdx + 1]].forEach((freq, i) => {
      const t = now + i * 0.045;
      const osc = ac.createOscillator();
      const g = ac.createGain();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(this._rand(freq, 0.015), t);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(0.16, t + 0.008);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.26);
      osc.connect(g);
      g.connect(this.dryBus);
      g.connect(this.reverbSend);
      osc.start(t);
      osc.stop(t + 0.28);
    });
  }

  // Overdrive charge: modulated FM bronze gong resonance + rising sweep
  playOverdriveCharge(multiplier = 2) {
    const ac = this._ready();
    if (!ac) return;
    const now = ac.currentTime;

    const carrier = ac.createOscillator();
    const mod = ac.createOscillator();
    const modGain = ac.createGain();
    const outG = ac.createGain();

    const baseF = 180 + multiplier * 48;
    carrier.type = "sine";
    carrier.frequency.setValueAtTime(baseF, now);
    carrier.frequency.exponentialRampToValueAtTime(baseF * 1.45, now + 0.42);

    mod.type = "sine";
    mod.frequency.setValueAtTime(baseF * 2.41, now);
    modGain.gain.setValueAtTime(160, now);
    modGain.gain.exponentialRampToValueAtTime(18, now + 0.55);

    outG.gain.setValueAtTime(0.0001, now);
    outG.gain.linearRampToValueAtTime(0.24, now + 0.02);
    outG.gain.exponentialRampToValueAtTime(0.0001, now + 0.65);

    mod.connect(modGain);
    modGain.connect(carrier.frequency);
    carrier.connect(outG);
    outG.connect(this.dryBus);
    outG.connect(this.reverbSend);

    mod.start(now);
    carrier.start(now);
    mod.stop(now + 0.68);
    carrier.stop(now + 0.68);
  }

  // Metallic sword & bronze shield clang on streak milestones
  playMilestoneClang() {
    const ac = this._ready();
    if (!ac) return;
    const now = ac.currentTime;
    const partials = [740, 1185, 1790, 2410];
    partials.forEach((f, idx) => {
      const osc = ac.createOscillator();
      const g = ac.createGain();
      osc.type = idx % 2 === 0 ? "square" : "triangle";
      osc.frequency.setValueAtTime(this._rand(f, 0.02), now);
      g.gain.setValueAtTime(0.08 / (idx + 1), now);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 0.34 - idx * 0.05);
      osc.connect(g);
      g.connect(this.dryBus);
      g.connect(this.reverbSend);
      osc.start(now);
      osc.stop(now + 0.36);
    });
  }

  // Mistake / Sudden-Death strike: low dull stone thud + dissonant bronze buzz
  playMistakeStrike(isFatal = false) {
    const ac = this._ready();
    if (!ac) return;
    const now = ac.currentTime;

    const osc = ac.createOscillator();
    const g = ac.createGain();
    osc.type = "sawtooth";
    osc.frequency.setValueAtTime(isFatal ? 130 : 170, now);
    osc.frequency.exponentialRampToValueAtTime(isFatal ? 48 : 78, now + (isFatal ? 0.38 : 0.22));

    const lp = ac.createBiquadFilter();
    lp.type = "lowpass";
    lp.frequency.setValueAtTime(480, now);

    g.gain.setValueAtTime(0.24, now);
    g.gain.exponentialRampToValueAtTime(0.0001, now + (isFatal ? 0.42 : 0.24));

    osc.connect(lp);
    lp.connect(g);
    g.connect(this.dryBus);
    g.connect(this.reverbSend);
    osc.start(now);
    osc.stop(now + (isFatal ? 0.45 : 0.26));
  }

  // Final 5s Blitz tympani tick or Sudden Death heartbeat pulse
  playTensionPulse(urgency = 1) {
    const ac = this._ready();
    if (!ac) return;
    const now = ac.currentTime;

    const osc = ac.createOscillator();
    const g = ac.createGain();
    osc.type = "sine";
    const startF = 105 + urgency * 24;
    osc.frequency.setValueAtTime(startF, now);
    osc.frequency.exponentialRampToValueAtTime(44, now + 0.14);

    g.gain.setValueAtTime(0.26, now);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.16);

    osc.connect(g);
    g.connect(this.dryBus);
    osc.start(now);
    osc.stop(now + 0.17);
  }

  // Harmonic lyre-and-brass chord swell (MC -> Typing phase shift or New Personal Best)
  playFanfareSwell(isPersonalBest = false) {
    const ac = this._ready();
    if (!ac) return;
    const now = ac.currentTime;
    const chord = isPersonalBest
      ? [261.63, 329.63, 392.0, 523.25, 659.25, 783.99]
      : [293.66, 369.99, 440.0, 587.33];

    chord.forEach((freq, i) => {
      const t = now + i * 0.055;
      const osc = ac.createOscillator();
      const lp = ac.createBiquadFilter();
      const g = ac.createGain();

      osc.type = i < 2 ? "sawtooth" : "triangle";
      osc.frequency.setValueAtTime(freq, t);

      lp.type = "lowpass";
      lp.frequency.setValueAtTime(900, t);
      lp.frequency.linearRampToValueAtTime(2800, t + 0.35);

      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(isPersonalBest ? 0.12 : 0.095, t + 0.09);
      g.gain.exponentialRampToValueAtTime(0.0001, t + (isPersonalBest ? 0.95 : 0.62));

      osc.connect(lp);
      lp.connect(g);
      g.connect(this.dryBus);
      g.connect(this.reverbSend);
      osc.start(t);
      osc.stop(t + (isPersonalBest ? 1.0 : 0.66));
    });
  }

  // Fast 1.5x Critical Answer: golden lightning snap + bright harmonic crackle
  playCriticalLightning() {
    const ac = this._ready();
    if (!ac) return;
    const now = ac.currentTime;

    if (this.noiseBuffer) {
      const src = ac.createBufferSource();
      src.buffer = this.noiseBuffer;
      const hp = ac.createBiquadFilter();
      hp.type = "highpass";
      hp.frequency.setValueAtTime(2400, now);
      const ng = ac.createGain();
      ng.gain.setValueAtTime(0.22, now);
      ng.gain.exponentialRampToValueAtTime(0.0001, now + 0.14);
      src.connect(hp);
      hp.connect(ng);
      ng.connect(this.dryBus);
      ng.connect(this.reverbSend);
      src.start(now);
      src.stop(now + 0.15);
    }

    const zap = ac.createOscillator();
    const zg = ac.createGain();
    zap.type = "sawtooth";
    zap.frequency.setValueAtTime(1680, now);
    zap.frequency.exponentialRampToValueAtTime(320, now + 0.13);
    zg.gain.setValueAtTime(0.14, now);
    zg.gain.exponentialRampToValueAtTime(0.0001, now + 0.14);
    zap.connect(zg);
    zg.connect(this.dryBus);
    zap.start(now);
    zap.stop(now + 0.15);
  }

  // Amphitheater Crowd Roar Swell on streak milestones (5, 10, 15, 20, 25+)
  playCrowdRoarSwell(intensity = 1) {
    const ac = this._ready();
    if (!ac || !this.noiseBuffer) return;
    const now = ac.currentTime;

    const src = ac.createBufferSource();
    src.buffer = this.noiseBuffer;
    src.loop = true;

    const bp = ac.createBiquadFilter();
    bp.type = "bandpass";
    bp.frequency.setValueAtTime(580, now);
    bp.frequency.linearRampToValueAtTime(980, now + 0.35);
    bp.frequency.linearRampToValueAtTime(640, now + 0.85);
    bp.Q.setValueAtTime(0.95, now);

    const g = ac.createGain();
    const peak = Math.min(0.24, 0.13 + intensity * 0.03);
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(peak, now + 0.22);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.92);

    src.connect(bp);
    bp.connect(g);
    g.connect(this.dryBus);
    g.connect(this.reverbSend);
    src.start(now);
    src.stop(now + 0.95);
  }
}
