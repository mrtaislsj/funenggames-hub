/* ==========================================================================
   DETECTIVE NOIR '49 — LIVE PROCEDURAL 76 BPM NOIR JAZZ QUARTET (Web Audio)
   Upright Double Bass + Brushed Jazz Kit + Smoky Muted Trumpet/Sax Lead
   + Dynamic Case Escalation (Act 1 Lounge -> Act 2 Pier Piano -> Act 3 Tension)
   ========================================================================== */

(function (global) {
  'use strict';

  const Noir49 = (global.Noir49 = global.Noir49 || {});

  function midiToFreq(midi) {
    return 440 * Math.pow(2, (midi - 69) / 12);
  }

  // 16-beat walking bass line in C minor blues (Cm7 -> Fm7 -> Cm7 -> G7alt)
  const BASS_LINE = [
    36, 39, 41, 42, // Cm7 walk
    43, 46, 48, 43, // Cm7 turnaround
    41, 44, 46, 47, // Fm7 walk
    43, 41, 39, 38  // G7alt -> Cm7
  ];

  // C minor blues scale notes for sparse midnight muted trumpet phrases
  const BLUES_LEAD = [60, 63, 65, 66, 67, 70, 72, 75];

  // Dark piano minor-9th voicings (Act 2 & Act 3)
  const CHORD_VOICINGS = [
    [48, 51, 55, 58, 62], // Cm9
    [53, 56, 60, 63, 67], // Fm9
    [48, 51, 55, 58, 62], // Cm9
    [55, 59, 61, 65, 68]  // G7alt
  ];

  Noir49.NoirJazzEngine = {
    ctx: null,
    masterGain: null,
    noiseBuffer: null,
    isPlaying: false,
    isMuted: false,
    currentAct: 1,
    step: 0,
    timerId: null,
    bpm: 76,

    init: function () {
      if (this.ctx) return this.ctx;
      const AudioCtx = global.AudioContext || global.webkitAudioContext;
      if (!AudioCtx) return null;

      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.isMuted ? 0 : 0.28;
      this.masterGain.connect(this.ctx.destination);

      // Shared white-noise buffer for brushed drums
      const bufSize = this.ctx.sampleRate * 1.0;
      const buffer = this.ctx.createBuffer(1, bufSize, this.ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < bufSize; i++) {
        data[i] = Math.random() * 2 - 1;
      }
      this.noiseBuffer = buffer;
      return this.ctx;
    },

    unlock: function () {
      const ctx = this.init();
      if (!ctx) return;
      if (ctx.state === 'suspended') {
        ctx.resume().catch(function () {});
      }
      if (!this.isPlaying) {
        this.start();
      }
    },

    setAct: function (act) {
      this.currentAct = Math.max(1, Math.min(3, act || 1));
    },

    setMuted: function (muted) {
      this.isMuted = Boolean(muted);
      if (this.masterGain && this.ctx) {
        this.masterGain.gain.setTargetAtTime(
          this.isMuted ? 0 : 0.28,
          this.ctx.currentTime,
          0.06
        );
      }
    },

    start: function () {
      if (this.isPlaying || !this.ctx) return;
      this.isPlaying = true;
      this.step = 0;
      const self = this;

      const tick = function () {
        if (!self.isPlaying) return;
        const beatSec = 60 / self.bpm;
        const isSwingOffbeat = self.step % 2 === 1;
        const nextDelayMs = (isSwingOffbeat ? beatSec * 0.38 : beatSec * 0.62) * 1000;

        if (!self.isMuted && self.ctx && self.ctx.state === 'running') {
          self.playStep(self.step, self.ctx.currentTime);
        }

        self.step = (self.step + 1) % 32;
        self.timerId = setTimeout(tick, nextDelayMs);
      };

      tick();
    },

    stop: function () {
      this.isPlaying = false;
      if (this.timerId) {
        clearTimeout(this.timerId);
        this.timerId = null;
      }
    },

    playStep: function (step, now) {
      const beatIndex = Math.floor(step / 2);
      const isDownbeat = step % 2 === 0;

      // 1. Upright Double Bass on every quarter-note beat
      if (isDownbeat) {
        const bassMidi = BASS_LINE[beatIndex % BASS_LINE.length];
        this.playUprightBass(midiToFreq(bassMidi), now, 0.55);
      }

      // 2. Brushed Ride Cymbal & Snare Swish
      if (isDownbeat) {
        this.playBrushRide(now, 0.14);
        if (beatIndex % 4 === 1 || beatIndex % 4 === 3) {
          this.playBrushSnare(now, 0.18);
        }
      } else if (beatIndex % 2 === 1) {
        // Swing skip beat on ride
        this.playBrushRide(now, 0.08);
      }

      // 3. Act 2 & Act 3: Dark Minor-9th Piano Comping
      if (this.currentAct >= 2 && (step === 0 || step === 10 || step === 16 || step === 26)) {
        const chordIdx = Math.floor(beatIndex / 4) % CHORD_VOICINGS.length;
        this.playNoirPianoChord(CHORD_VOICINGS[chordIdx], now);
      }

      // 4. Act 3: Brooding Low Tension String Pulse
      if (this.currentAct === 3 && step % 8 === 0) {
        this.playTensionDrone(midiToFreq(36), now, 1.4);
      }

      // 5. Smoky Muted Trumpet / Saxophone Sparse Lead Phrases
      if (isDownbeat && Math.random() < (this.currentAct === 3 ? 0.34 : 0.25)) {
        const note = BLUES_LEAD[Math.floor(Math.random() * BLUES_LEAD.length)];
        this.playMutedTrumpet(midiToFreq(note), now, 0.72 + Math.random() * 0.45);
      }
    },

    playUprightBass: function (freq, now, dur) {
      const ctx = this.ctx;
      const osc = ctx.createOscillator();
      const filter = ctx.createBiquadFilter();
      const gain = ctx.createGain();

      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq * 1.015, now);
      osc.frequency.exponentialRampToValueAtTime(freq, now + 0.055);

      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(340, now);
      filter.frequency.exponentialRampToValueAtTime(140, now + dur);

      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.42, now + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, now + dur);

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(this.masterGain);

      osc.start(now);
      osc.stop(now + dur + 0.04);
    },

    playBrushRide: function (now, vol) {
      if (!this.noiseBuffer) return;
      const ctx = this.ctx;
      const src = ctx.createBufferSource();
      src.buffer = this.noiseBuffer;

      const hp = ctx.createBiquadFilter();
      hp.type = 'bandpass';
      hp.frequency.value = 6800;
      hp.Q.value = 2.4;

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(vol, now + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);

      src.connect(hp);
      hp.connect(gain);
      gain.connect(this.masterGain);

      src.start(now);
      src.stop(now + 0.16);
    },

    playBrushSnare: function (now, vol) {
      if (!this.noiseBuffer) return;
      const ctx = this.ctx;
      const src = ctx.createBufferSource();
      src.buffer = this.noiseBuffer;

      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.value = 1900;
      bp.Q.value = 1.2;

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(vol, now + 0.025);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);

      src.connect(bp);
      bp.connect(gain);
      gain.connect(this.masterGain);

      src.start(now);
      src.stop(now + 0.24);
    },

    playMutedTrumpet: function (freq, now, dur) {
      const ctx = this.ctx;
      const osc = ctx.createOscillator();
      const lfo = ctx.createOscillator();
      const lfoGain = ctx.createGain();
      const formant = ctx.createBiquadFilter();
      const gain = ctx.createGain();

      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(freq * 0.985, now);
      osc.frequency.exponentialRampToValueAtTime(freq, now + 0.08);

      // Gentle 5 Hz noir vibrato
      lfo.frequency.value = 5.1;
      lfoGain.gain.value = 3.2;
      lfo.connect(lfoGain);
      lfoGain.connect(osc.frequency);

      // Harmon-mute resonant nasal tone
      formant.type = 'bandpass';
      formant.frequency.value = 1280;
      formant.Q.value = 3.6;

      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.16, now + 0.09);
      gain.gain.setValueAtTime(0.14, now + dur * 0.65);
      gain.gain.exponentialRampToValueAtTime(0.001, now + dur);

      osc.connect(formant);
      formant.connect(gain);
      gain.connect(this.masterGain);

      lfo.start(now);
      osc.start(now);
      lfo.stop(now + dur + 0.05);
      osc.stop(now + dur + 0.05);
    },

    playNoirPianoChord: function (midiNotes, now) {
      const ctx = this.ctx;
      for (let i = 0; i < midiNotes.length; i++) {
        const osc = ctx.createOscillator();
        const filter = ctx.createBiquadFilter();
        const gain = ctx.createGain();

        osc.type = 'triangle';
        osc.frequency.value = midiToFreq(midiNotes[i]);
        filter.type = 'lowpass';
        filter.frequency.value = 1100;

        const t0 = now + i * 0.018;
        gain.gain.setValueAtTime(0.001, t0);
        gain.gain.linearRampToValueAtTime(0.055, t0 + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.001, t0 + 1.15);

        osc.connect(filter);
        filter.connect(gain);
        gain.connect(this.masterGain);
        osc.start(t0);
        osc.stop(t0 + 1.2);
      }
    },

    playTensionDrone: function (freq, now, dur) {
      const ctx = this.ctx;
      const osc = ctx.createOscillator();
      const lp = ctx.createBiquadFilter();
      const gain = ctx.createGain();

      osc.type = 'sawtooth';
      osc.frequency.value = freq;
      lp.type = 'lowpass';
      lp.frequency.value = 180;

      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.16, now + 0.35);
      gain.gain.exponentialRampToValueAtTime(0.001, now + dur);

      osc.connect(lp);
      lp.connect(gain);
      gain.connect(this.masterGain);

      osc.start(now);
      osc.stop(now + dur + 0.05);
    }
  };
})(window);
