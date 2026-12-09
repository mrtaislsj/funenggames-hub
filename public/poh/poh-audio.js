// POH 32-Bit Polyphonic Web Audio Synthesizer (ZERO external audio dependencies)

const PIANO_PHRASES = [
  [523.25, 659.25, 783.99, 1046.5, 783.99, 659.25], // C major bright arpeggio
  [587.33, 698.46, 880.0, 1174.66, 880.0, 698.46], // D minor lyrical
  [392.0, 493.88, 587.33, 783.99, 987.77, 783.99], // G major royal
  [440.0, 523.25, 659.25, 880.0, 1046.5, 880.0]    // A minor gentle
];

export function createPohAudio() {
  let ctx = null;
  let master = null;
  let muted = false;
  let phraseIdx = 0;

  function ensureCtx() {
    if (muted) return null;
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = 0.35;
      master.connect(ctx.destination);
    }
    if (ctx.state === "suspended") {
      ctx.resume().catch(() => {});
    }
    return ctx;
  }

  function playTone(freq, { type = "triangle", startOffset = 0, dur = 0.25, vol = 0.22, filterFreq = 3200 } = {}) {
    const c = ensureCtx();
    if (!c || !master) return;
    const t = c.currentTime + startOffset;
    const osc = c.createOscillator();
    const filt = c.createBiquadFilter();
    const g = c.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    filt.type = "lowpass";
    filt.frequency.setValueAtTime(filterFreq, t);

    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(vol, t + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);

    osc.connect(filt);
    filt.connect(g);
    g.connect(master);

    osc.start(t);
    osc.stop(t + dur + 0.03);
  }

  return {
    isMuted() {
      return muted;
    },
    setMuted(next) {
      muted = Boolean(next);
      if (master && ctx) {
        master.gain.setTargetAtTime(muted ? 0 : 0.35, ctx.currentTime, 0.03);
      }
      return muted;
    },
    toggleMute() {
      return this.setMuted(!muted);
    },
    playFootstep() {
      const c = ensureCtx();
      if (!c || !master) return;
      const t = c.currentTime;
      const osc = c.createOscillator();
      const g = c.createGain();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(125 + Math.random() * 20, t);
      osc.frequency.exponentialRampToValueAtTime(55, t + 0.045);
      g.gain.setValueAtTime(0.08, t);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.055);
      osc.connect(g);
      g.connect(master);
      osc.start(t);
      osc.stop(t + 0.06);
    },
    playHammerClank() {
      // OSRS-inspired crisp wood + iron hammer tap
      playTone(440, { type: "square", startOffset: 0, dur: 0.09, vol: 0.16, filterFreq: 1800 });
      playTone(660, { type: "triangle", startOffset: 0.07, dur: 0.14, vol: 0.2, filterFreq: 2600 });
      playTone(880, { type: "sine", startOffset: 0.13, dur: 0.2, vol: 0.16 });
    },
    playRotateClick() {
      playTone(540, { type: "triangle", startOffset: 0, dur: 0.06, vol: 0.18, filterFreq: 2400 });
      playTone(720, { type: "sine", startOffset: 0.04, dur: 0.07, vol: 0.15 });
    },
    playBubbleChime() {
      const notes = [587.33, 739.99, 880, 1174.66];
      notes.forEach((f, idx) => {
        playTone(f, { type: "sine", startOffset: idx * 0.065, dur: 0.22, vol: 0.14 });
      });
    },
    playHoloHum() {
      playTone(261.63, { type: "sawtooth", startOffset: 0, dur: 0.45, vol: 0.09, filterFreq: 900 });
      playTone(392.0, { type: "triangle", startOffset: 0.06, dur: 0.42, vol: 0.12, filterFreq: 1600 });
      playTone(783.99, { type: "sine", startOffset: 0.12, dur: 0.35, vol: 0.12 });
    },
    playPianoPhrase() {
      const seq = PIANO_PHRASES[phraseIdx % PIANO_PHRASES.length];
      phraseIdx += 1;
      // Warm left-hand chord root
      playTone(seq[0] * 0.5, { type: "triangle", startOffset: 0, dur: 0.85, vol: 0.18, filterFreq: 1400 });
      playTone(seq[1] * 0.5, { type: "triangle", startOffset: 0.02, dur: 0.82, vol: 0.14, filterFreq: 1400 });
      // Right-hand melody arpeggio
      seq.forEach((f, idx) => {
        playTone(f, { type: "triangle", startOffset: idx * 0.13, dur: 0.48, vol: 0.19, filterFreq: 2800 });
        playTone(f * 2, { type: "sine", startOffset: idx * 0.13, dur: 0.25, vol: 0.05 });
      });
    },
    playLikeChime() {
      [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => {
        playTone(f, { type: "triangle", startOffset: i * 0.08, dur: 0.3, vol: 0.2 });
      });
    }
  };
}
