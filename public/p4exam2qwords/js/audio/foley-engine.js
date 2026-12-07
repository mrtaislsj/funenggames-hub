/* ==========================================================================
   DETECTIVE NOIR '49 — CINEMA FOLEY & L.A. NOIRE INTERROGATION STINGS
   Rain Ambience, Thunder, Typewriter Clacks, Card Slam, Rubber Stamp,
   Flashbulb Pop, L.A. Noire Piano Sting & Blooper Muted Trumpet
   ========================================================================== */

(function (global) {
  'use strict';

  const Noir49 = (global.Noir49 = global.Noir49 || {});

  Noir49.FoleyEngine = {
    rainSource: null,
    rainGain: null,
    isMuted: false,

    getCtx: function () {
      if (!Noir49.NoirJazzEngine) return null;
      return Noir49.NoirJazzEngine.init();
    },

    setMuted: function (muted) {
      this.isMuted = Boolean(muted);
      if (this.rainGain && this.getCtx()) {
        this.rainGain.gain.setTargetAtTime(
          this.isMuted ? 0 : 0.055,
          this.getCtx().currentTime,
          0.08
        );
      }
    },

    startRainLoop: function () {
      const ctx = this.getCtx();
      if (!ctx || this.rainSource) return;

      // Generate 2-second smooth pink-ish rain noise buffer
      const length = ctx.sampleRate * 2;
      const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      let b0 = 0, b1 = 0, b2 = 0;
      for (let i = 0; i < length; i++) {
        const white = Math.random() * 2 - 1;
        b0 = 0.997 * b0 + white * 0.029;
        b1 = 0.985 * b1 + white * 0.032;
        b2 = 0.950 * b2 + white * 0.048;
        data[i] = (b0 + b1 + b2 + white * 0.12) * 0.45;
      }

      const src = ctx.createBufferSource();
      src.buffer = buffer;
      src.loop = true;

      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.value = 1400;
      filter.Q.value = 0.65;

      const gain = ctx.createGain();
      gain.gain.value = this.isMuted ? 0 : 0.055;

      src.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      src.start();

      this.rainSource = src;
      this.rainGain = gain;
    },

    playTypewriterClick: function () {
      if (this.isMuted) return;
      const ctx = this.getCtx();
      if (!ctx || ctx.state !== 'running') return;
      const now = ctx.currentTime;

      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'square';
      osc.frequency.setValueAtTime(980 + Math.random() * 260, now);
      osc.frequency.exponentialRampToValueAtTime(220, now + 0.018);

      gain.gain.setValueAtTime(0.035, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.02);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.025);
    },

    playCardSlamAndStamp: function () {
      if (this.isMuted) return;
      const ctx = this.getCtx();
      if (!ctx || ctx.state !== 'running') return;
      const now = ctx.currentTime;

      // Low desk thud
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(145, now);
      osc.frequency.exponentialRampToValueAtTime(42, now + 0.14);

      gain.gain.setValueAtTime(0.32, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.2);

      // Rubber stamp ker-chunk click
      const click = ctx.createOscillator();
      const cGain = ctx.createGain();
      click.type = 'triangle';
      click.frequency.setValueAtTime(420, now + 0.04);
      click.frequency.exponentialRampToValueAtTime(110, now + 0.09);
      cGain.gain.setValueAtTime(0.18, now + 0.04);
      cGain.gain.exponentialRampToValueAtTime(0.001, now + 0.11);
      click.connect(cGain);
      cGain.connect(ctx.destination);
      click.start(now + 0.04);
      click.stop(now + 0.12);
    },

    /**
     * Signature L.A. Noire 3-note Truth / Contradiction Piano Sting!
     */
    playContradictionSting: function () {
      if (this.isMuted) return;
      const ctx = this.getCtx();
      if (!ctx || ctx.state !== 'running') return;
      const now = ctx.currentTime;

      this.playCardSlamAndStamp();

      // Shimmering Cm9 -> Cmaj9 noir piano arpeggio
      const freqs = [261.63, 329.63, 392.0, 493.88, 587.33];
      for (let i = 0; i < freqs.length; i++) {
        const t0 = now + 0.06 + i * 0.055;
        const osc = ctx.createOscillator();
        const overtone = ctx.createOscillator();
        const gain = ctx.createGain();

        osc.type = 'triangle';
        osc.frequency.value = freqs[i];
        overtone.type = 'sine';
        overtone.frequency.value = freqs[i] * 2;

        const overGain = ctx.createGain();
        overGain.gain.value = 0.25;

        gain.gain.setValueAtTime(0.001, t0);
        gain.gain.linearRampToValueAtTime(0.16, t0 + 0.015);
        gain.gain.exponentialRampToValueAtTime(0.001, t0 + 1.15);

        osc.connect(gain);
        overtone.connect(overGain);
        overGain.connect(gain);
        gain.connect(ctx.destination);

        osc.start(t0);
        overtone.start(t0);
        osc.stop(t0 + 1.2);
        overtone.stop(t0 + 1.2);
      }
    },

    /**
     * Dry-humor muted trumpet "wah-wah-waaah" blooper sting.
     */
    playBlooperTrumpet: function () {
      if (this.isMuted) return;
      const ctx = this.getCtx();
      if (!ctx || ctx.state !== 'running') return;
      const now = ctx.currentTime;

      const notes = [
        { f0: 311.13, f1: 293.66, start: 0, dur: 0.22 },
        { f0: 277.18, f1: 261.63, start: 0.24, dur: 0.22 },
        { f0: 246.94, f1: 220.0, start: 0.48, dur: 0.48 }
      ];

      for (let i = 0; i < notes.length; i++) {
        const n = notes[i];
        const t0 = now + n.start;
        const osc = ctx.createOscillator();
        const filter = ctx.createBiquadFilter();
        const gain = ctx.createGain();

        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(n.f0, t0);
        osc.frequency.linearRampToValueAtTime(n.f1, t0 + n.dur);

        filter.type = 'bandpass';
        filter.frequency.setValueAtTime(1150, t0);
        filter.frequency.linearRampToValueAtTime(620, t0 + n.dur);
        filter.Q.value = 3.2;

        gain.gain.setValueAtTime(0.001, t0);
        gain.gain.linearRampToValueAtTime(0.17, t0 + 0.03);
        gain.gain.exponentialRampToValueAtTime(0.001, t0 + n.dur);

        osc.connect(filter);
        filter.connect(gain);
        gain.connect(ctx.destination);

        osc.start(t0);
        osc.stop(t0 + n.dur + 0.04);
      }
    },

    playFlashbulbPop: function () {
      if (this.isMuted) return;
      const ctx = this.getCtx();
      if (!ctx || ctx.state !== 'running') return;
      const now = ctx.currentTime;

      // Short capacitor pop + soft high whine
      const pop = ctx.createOscillator();
      const pGain = ctx.createGain();
      pop.type = 'triangle';
      pop.frequency.setValueAtTime(1800, now);
      pop.frequency.exponentialRampToValueAtTime(180, now + 0.07);
      pGain.gain.setValueAtTime(0.22, now);
      pGain.gain.exponentialRampToValueAtTime(0.001, now + 0.08);
      pop.connect(pGain);
      pGain.connect(ctx.destination);
      pop.start(now);
      pop.stop(now + 0.09);

      const whine = ctx.createOscillator();
      const wGain = ctx.createGain();
      whine.type = 'sine';
      whine.frequency.setValueAtTime(2200, now + 0.06);
      whine.frequency.exponentialRampToValueAtTime(5200, now + 0.45);
      wGain.gain.setValueAtTime(0.001, now + 0.06);
      wGain.gain.linearRampToValueAtTime(0.025, now + 0.14);
      wGain.gain.exponentialRampToValueAtTime(0.001, now + 0.46);
      whine.connect(wGain);
      wGain.connect(ctx.destination);
      whine.start(now + 0.06);
      whine.stop(now + 0.48);
    },

    playThunder: function () {
      if (this.isMuted) return;
      const ctx = this.getCtx();
      if (!ctx || ctx.state !== 'running' || !Noir49.NoirJazzEngine.noiseBuffer) return;
      const now = ctx.currentTime;

      const src = ctx.createBufferSource();
      src.buffer = Noir49.NoirJazzEngine.noiseBuffer;

      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(220, now);
      lp.frequency.exponentialRampToValueAtTime(65, now + 1.2);

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.32, now + 0.08);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 1.35);

      src.connect(lp);
      lp.connect(gain);
      gain.connect(ctx.destination);
      src.start(now);
      src.stop(now + 1.4);
    }
  };
})(window);
