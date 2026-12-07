/**
 * AQUA-LINE SUNSET '88 — Complex Multi-Track 80s City Pop / Synthwave Audio Engine
 * Pure Web Audio API (no external audio files required, zero network latency).
 *
 * Features:
 * - Complex 6-track 1988 Japanese City Pop / OutRun composition (32-bar arrangement)
 *   playing at 30% default volume with mute & volume slider support
 * - Real-time procedural Concrete Tunnel Echo Reverb (ConvolverNode) for 海底トンネル
 * - 8 unique procedural supercar engine timbres + showroom rev preview
 * - City Pop Nitro Clear chords, Umihotaru checkpoint fanfare, Tokyo finale fireworks
 * - 6 custom comedic obstacle crash sound suites
 */

window.AquaLine = window.AquaLine || {};

(function (NS) {
  "use strict";

  // Helper: MIDI note number -> frequency in Hz
  function midiToHz(midi) {
    return 440 * Math.pow(2, (midi - 69) / 12);
  }

  /**
   * 32-Bar Japanese City Pop / OutRun Song Data (Key: C Major / A Minor / F Lydian)
   * Classic "Royal Road" (王道進行: IVmaj7 -> V7 -> IIIm7 -> VIm7) + OutRun sunset cruise lifts!
   * Each bar = 16 sixteenth-note steps.
   */
  const CHORD_PROGRESSION = [
    // Section A (Bars 0–7): Sunset Aqua-Bridge Cruise (Warm City Pop Royal Road)
    { root: 41, pad: [53, 57, 60, 64, 67], arp: [65, 69, 72, 76, 79, 76, 72, 69] }, // Bar 0: Fmaj9
    { root: 43, pad: [55, 59, 62, 65, 69], arp: [67, 71, 74, 77, 81, 77, 74, 71] }, // Bar 1: G13
    { root: 40, pad: [52, 55, 59, 62, 67], arp: [64, 67, 71, 74, 79, 74, 71, 67] }, // Bar 2: Em7
    { root: 45, pad: [57, 60, 64, 67, 71], arp: [69, 72, 76, 79, 83, 79, 76, 72] }, // Bar 3: Am9
    { root: 38, pad: [50, 53, 57, 60, 64], arp: [62, 65, 69, 72, 76, 72, 69, 65] }, // Bar 4: Dm9
    { root: 43, pad: [55, 59, 62, 65, 67], arp: [67, 71, 74, 77, 79, 77, 74, 71] }, // Bar 5: G7
    { root: 36, pad: [48, 52, 55, 59, 62], arp: [60, 64, 67, 71, 74, 71, 67, 64] }, // Bar 6: Cmaj9
    { root: 36, pad: [48, 52, 55, 58, 64], arp: [60, 64, 67, 70, 76, 70, 67, 64] }, // Bar 7: C9 (turnaround)

    // Section B (Bars 8–15): Tokyo Bay Chorus (Uplifting OutRun Drive)
    { root: 41, pad: [53, 57, 60, 64, 67], arp: [69, 72, 76, 79, 84, 79, 76, 72] }, // Bar 8: Fmaj9
    { root: 42, pad: [54, 57, 60, 64, 69], arp: [66, 69, 72, 76, 81, 76, 72, 69] }, // Bar 9: F#m7b5
    { root: 40, pad: [52, 55, 59, 62, 67], arp: [67, 71, 74, 79, 83, 79, 74, 71] }, // Bar 10: Em7
    { root: 45, pad: [57, 61, 64, 67, 71], arp: [69, 73, 76, 79, 83, 79, 76, 73] }, // Bar 11: A9
    { root: 38, pad: [50, 53, 57, 60, 64], arp: [65, 69, 72, 76, 81, 76, 72, 69] }, // Bar 12: Dm9
    { root: 43, pad: [55, 59, 62, 65, 69], arp: [67, 71, 74, 77, 81, 77, 74, 71] }, // Bar 13: G13
    { root: 40, pad: [52, 56, 59, 62, 67], arp: [64, 68, 71, 74, 79, 74, 71, 68] }, // Bar 14: E7#9
    { root: 45, pad: [57, 60, 64, 67, 71], arp: [69, 72, 76, 79, 83, 79, 76, 72] }, // Bar 15: Am9

    // Section C (Bars 16–23): Midnight Tunnel / Synth Solo Groove (Cool Minor Modulation)
    { root: 41, pad: [53, 56, 60, 63, 67], arp: [65, 68, 72, 75, 79, 75, 72, 68] }, // Bar 16: Fm9 (City Pop modal borrow!)
    { root: 46, pad: [58, 62, 65, 68, 72], arp: [70, 74, 77, 80, 84, 80, 77, 74] }, // Bar 17: Bb9
    { root: 39, pad: [51, 55, 58, 62, 65], arp: [63, 67, 70, 74, 77, 74, 70, 67] }, // Bar 18: Ebmaj9
    { root: 44, pad: [56, 60, 63, 67, 70], arp: [68, 72, 75, 79, 82, 79, 75, 72] }, // Bar 19: Abmaj9
    { root: 38, pad: [50, 53, 57, 60, 64], arp: [62, 65, 69, 72, 76, 72, 69, 65] }, // Bar 20: Dm9
    { root: 43, pad: [55, 59, 62, 65, 69], arp: [67, 71, 74, 77, 81, 77, 74, 71] }, // Bar 21: G13
    { root: 41, pad: [53, 57, 60, 64, 67], arp: [65, 69, 72, 76, 79, 76, 72, 69] }, // Bar 22: Fmaj9
    { root: 43, pad: [55, 59, 62, 65, 71], arp: [67, 71, 74, 79, 83, 79, 74, 71] }  // Bar 23: G13sus -> resolve!
  ];

  // Lead synth melodies (indexed per bar 0..23; array of [step0..15, midiNote, durationSteps])
  const LEAD_PHRASES = [
    // Section A: Breezy Sunset Lead
    [[0, 76, 3], [3, 79, 3], [6, 81, 4], [12, 79, 2], [14, 76, 2]],
    [[0, 74, 4], [6, 71, 2], [8, 74, 4], [12, 76, 4]],
    [[0, 79, 6], [6, 76, 2], [8, 74, 4], [12, 71, 4]],
    [[0, 72, 6], [8, 74, 2], [10, 76, 2], [12, 79, 4]],
    [[0, 81, 4], [4, 79, 2], [6, 76, 4], [12, 74, 4]],
    [[0, 74, 3], [3, 76, 3], [6, 79, 6], [12, 74, 4]],
    [[0, 76, 8], [10, 79, 2], [12, 83, 4]],
    [[0, 84, 4], [6, 83, 2], [8, 79, 4], [12, 76, 4]],

    // Section B: High-Energy OutRun Chorus Hook!
    [[0, 84, 3], [3, 83, 3], [6, 81, 4], [10, 79, 2], [12, 81, 4]],
    [[0, 81, 4], [6, 79, 2], [8, 76, 4], [12, 79, 4]],
    [[0, 83, 4], [4, 81, 2], [6, 79, 6], [12, 76, 4]],
    [[0, 79, 3], [3, 81, 3], [6, 85, 6], [12, 81, 4]],
    [[0, 86, 4], [4, 84, 2], [6, 81, 4], [10, 79, 2], [12, 81, 4]],
    [[0, 83, 4], [6, 79, 2], [8, 83, 4], [12, 86, 4]],
    [[0, 88, 6], [6, 86, 2], [8, 83, 4], [12, 80, 4]],
    [[0, 81, 8], [10, 79, 2], [12, 76, 4]],

    // Section C: Neon City-Pop Jazz-Synth Bridge
    [[0, 80, 3], [3, 79, 3], [6, 75, 4], [10, 72, 2], [12, 75, 4]],
    [[0, 77, 4], [4, 79, 2], [6, 80, 4], [12, 82, 4]],
    [[0, 82, 6], [6, 79, 2], [8, 77, 4], [12, 74, 4]],
    [[0, 75, 4], [4, 79, 2], [6, 82, 6], [12, 79, 4]],
    [[0, 81, 3], [3, 79, 3], [6, 76, 4], [10, 74, 2], [12, 76, 4]],
    [[0, 79, 4], [6, 77, 2], [8, 79, 4], [12, 83, 4]],
    [[0, 84, 4], [4, 83, 2], [6, 81, 4], [10, 79, 2], [12, 81, 4]],
    [[0, 83, 6], [8, 86, 4], [12, 83, 2], [14, 79, 2]]
  ];

  // Funky 16th-step City Pop slap-bass pattern (offset in semitones from bar root; null = rest)
  const BASS_PATTERNS = [
    [0, null, 0, 12, null, 0, 10, 12, 0, null, 7, null, 12, null, 10, 7],
    [0, null, 12, null, 0, 0, 12, null, 0, null, 10, 12, null, 7, 10, 12]
  ];

  // Rhodes E-Piano rhythmic comp hits (step indices within 16 steps)
  const RHODES_STEPS = [0, 3, 6, 10, 14];

  class AudioEngine {
    constructor() {
      this.ctx = null;
      this.initialized = false;
      this.muted = false;
      this.bgmVolume = 0.30; // Explicit 30% default volume for Synthwave BGM
      this.sfxVolume = 0.55;
      this.engineVolume = 0.14;

      // Bus nodes
      this.masterGain = null;
      this.bgmGain = null;
      this.sfxGain = null;
      this.engineGain = null;

      // Tunnel echo reverb bus
      this.dryBus = null;
      this.tunnelSendGain = null;
      this.tunnelConvolver = null;
      this.tunnelFilter = null;
      this.inTunnel = false;

      // Stereo delay for synthwave lead & arps
      this.delayNode = null;
      this.delayFeedback = null;
      this.delayWet = null;

      // Noise buffer for drums & crashes
      this.noiseBuffer = null;

      // Sequencer state
      this.isPlayingBgm = false;
      this.bpm = 118;
      this.currentStep = 0; // 0..383 (24 bars * 16 steps)
      this.nextNoteTime = 0;
      this.schedulerId = null;

      // Continuous car engine oscillators
      this.engineNodes = null;
      this.currentCar = null;
      this.engineTargetRpm = 0.35;
    }

    init() {
      if (this.initialized) {
        if (this.ctx && this.ctx.state === "suspended") {
          this.ctx.resume().catch(function () {});
        }
        return true;
      }

      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return false;

      try {
        this.ctx = new AudioCtx();
      } catch (e) {
        return false;
      }

      // Master compressor to keep big production mix warm, punchy, and clip-free
      const comp = this.ctx.createDynamicsCompressor();
      comp.threshold.value = -14;
      comp.knee.value = 18;
      comp.ratio.value = 4;
      comp.attack.value = 0.008;
      comp.release.value = 0.18;

      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.muted ? 0 : 1.0;

      // Sub-buses
      this.bgmGain = this.ctx.createGain();
      this.bgmGain.gain.value = this.bgmVolume;

      this.sfxGain = this.ctx.createGain();
      this.sfxGain.gain.value = this.sfxVolume;

      this.engineGain = this.ctx.createGain();
      this.engineGain.gain.value = 0.0001; // Ramps up smoothly when driving

      // Dry + Concrete Tunnel Echo Reverb parallel routing
      this.dryBus = this.ctx.createGain();
      this.dryBus.gain.value = 1.0;

      this.tunnelSendGain = this.ctx.createGain();
      this.tunnelSendGain.gain.value = 0.06; // Light bay air sheen outside tunnel

      this.tunnelFilter = this.ctx.createBiquadFilter();
      this.tunnelFilter.type = "bandpass";
      this.tunnelFilter.frequency.value = 950;
      this.tunnelFilter.Q.value = 0.55;

      this.tunnelConvolver = this.ctx.createConvolver();
      this.tunnelConvolver.buffer = this._createTunnelImpulse(1.55, 2.8);

      // Dotted-8th Synthwave Stereo Delay for Lead & Arp sparkle
      this.delayNode = this.ctx.createDelay(1.0);
      this.delayNode.delayTime.value = (60 / this.bpm) * 0.75;
      this.delayFeedback = this.ctx.createGain();
      this.delayFeedback.gain.value = 0.34;
      this.delayWet = this.ctx.createGain();
      this.delayWet.gain.value = 0.24;
      const delayFilter = this.ctx.createBiquadFilter();
      delayFilter.type = "lowpass";
      delayFilter.frequency.value = 2600;

      this.delayNode.connect(delayFilter);
      delayFilter.connect(this.delayFeedback);
      this.delayFeedback.connect(this.delayNode);
      delayFilter.connect(this.delayWet);
      this.delayWet.connect(this.bgmGain);

      // Connect buses -> Dry/Tunnel -> Compressor -> Master -> Destination
      this.bgmGain.connect(this.dryBus);
      this.sfxGain.connect(this.dryBus);
      this.engineGain.connect(this.dryBus);

      // Engine + SFX + subtle BGM feed into concrete tunnel reverb!
      const bgmTunnelTap = this.ctx.createGain();
      bgmTunnelTap.gain.value = 0.38;
      this.bgmGain.connect(bgmTunnelTap);
      bgmTunnelTap.connect(this.tunnelSendGain);
      this.engineGain.connect(this.tunnelSendGain);
      this.sfxGain.connect(this.tunnelSendGain);

      this.tunnelSendGain.connect(this.tunnelConvolver);
      this.tunnelConvolver.connect(this.tunnelFilter);
      this.tunnelFilter.connect(comp);

      this.dryBus.connect(comp);
      comp.connect(this.masterGain);
      this.masterGain.connect(this.ctx.destination);

      this.noiseBuffer = this._createNoiseBuffer(2.0);
      this.initialized = true;
      return true;
    }

    _createNoiseBuffer(durationSec) {
      const length = Math.floor(this.ctx.sampleRate * durationSec);
      const buffer = this.ctx.createBuffer(1, length, this.ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < length; i++) {
        data[i] = Math.random() * 2 - 1;
      }
      return buffer;
    }

    /**
     * Generates a realistic concrete tunnel reverb impulse response with early slaps
     * and smooth resonant decay.
     */
    _createTunnelImpulse(seconds, decay) {
      const rate = this.ctx.sampleRate;
      const len = Math.floor(rate * seconds);
      const impulse = this.ctx.createBuffer(2, len, rate);
      for (let ch = 0; ch < 2; ch++) {
        const buf = impulse.getChannelData(ch);
        for (let i = 0; i < len; i++) {
          const t = i / len;
          // Early discrete cylindrical slap reflections + diffuse tail
          let slap = 1.0;
          if (i % Math.floor(rate * 0.042 + ch * 110) < 12 && t < 0.25) {
            slap = 1.75;
          }
          buf[i] = (Math.random() * 2 - 1) * Math.pow(1 - t, decay) * slap;
        }
      }
      return impulse;
    }

    setVolume(percent) {
      const norm = Math.max(0, Math.min(1, percent / 100));
      this.bgmVolume = norm;
      this.sfxVolume = Math.min(0.85, norm * 1.65 + (norm > 0 ? 0.1 : 0));
      this.engineVolume = norm * 0.42;
      if (this.initialized && this.ctx) {
        const now = this.ctx.currentTime;
        this.bgmGain.gain.setTargetAtTime(this.bgmVolume, now, 0.04);
        this.sfxGain.gain.setTargetAtTime(this.sfxVolume, now, 0.04);
        if (this.engineNodes) {
          this.engineGain.gain.setTargetAtTime(this.engineVolume, now, 0.06);
        }
      }
    }

    setMuted(flag) {
      this.muted = !!flag;
      if (this.initialized && this.ctx) {
        this.masterGain.gain.setTargetAtTime(this.muted ? 0 : 1.0, this.ctx.currentTime, 0.03);
      }
    }

    toggleMute() {
      this.setMuted(!this.muted);
      return this.muted;
    }

    /**
     * Smoothly engages/disengages 海底トンネル (Undersea Tunnel) concrete echo reverb!
     */
    setTunnelMode(active) {
      if (this.inTunnel === !!active) return;
      this.inTunnel = !!active;
      if (!this.initialized || !this.ctx) return;
      const now = this.ctx.currentTime;
      this.tunnelSendGain.gain.setTargetAtTime(this.inTunnel ? 0.62 : 0.06, now, 0.28);
      this.tunnelFilter.frequency.setTargetAtTime(this.inTunnel ? 1180 : 850, now, 0.28);
    }

    // =========================================================================
    // SYNTHWAVE / CITY POP MULTI-TRACK SEQUENCER
    // =========================================================================
    startBgm() {
      if (!this.init()) return;
      if (this.isPlayingBgm) return;
      if (this.ctx.state === "suspended") {
        this.ctx.resume().catch(function () {});
      }
      this.isPlayingBgm = true;
      this.nextNoteTime = this.ctx.currentTime + 0.06;
      const self = this;
      this.schedulerId = window.setInterval(function () {
        self._scheduleLookahead();
      }, 28);
    }

    stopBgm() {
      this.isPlayingBgm = false;
      if (this.schedulerId !== null) {
        clearInterval(this.schedulerId);
        this.schedulerId = null;
      }
    }

    _scheduleLookahead() {
      if (!this.isPlayingBgm || !this.ctx) return;
      const stepDuration = (60 / this.bpm) / 4; // 16th note duration
      while (this.nextNoteTime < this.ctx.currentTime + 0.14) {
        this._scheduleStep(this.currentStep, this.nextNoteTime, stepDuration);
        this.nextNoteTime += stepDuration;
        this.currentStep = (this.currentStep + 1) % (CHORD_PROGRESSION.length * 16);
      }
    }

    _scheduleStep(globalStep, time, stepDur) {
      const bar = Math.floor(globalStep / 16);
      const step = globalStep % 16;
      const chord = CHORD_PROGRESSION[bar];
      const section = Math.floor(bar / 8); // 0 = A, 1 = B, 2 = C

      // 1. Warm Analog Juno-106 Poly-Pad on beat 0 of every bar
      if (step === 0) {
        this._playPadChord(chord.pad, time, stepDur * 15.8, section === 1 ? 0.13 : 0.10);
      }

      // 2. Funky City Pop DX7 Slap/Synth Bass
      const bassPat = BASS_PATTERNS[bar % 2];
      const bassInterval = bassPat[step];
      if (bassInterval !== null) {
        this._playSlapBass(midiToHz(chord.root + bassInterval), time, stepDur * 1.4, step % 4 === 0 ? 0.25 : 0.18);
      }

      // 3. Sparkling FM Electric Piano (Rhodes) chord stabs
      if (RHODES_STEPS.indexOf(step) !== -1) {
        const accent = step === 0 || step === 6 ? 0.10 : 0.07;
        this._playRhodesChord(chord.pad.slice(1, 5), time, stepDur * 2.2, accent);
      }

      // 4. Shimmering 16th-note OutRun Synthwave Arpeggiator (active in Section B & C, subtle in A)
      if (section >= 1 || step % 2 === 0) {
        const arpMidi = chord.arp[step % chord.arp.length];
        const arpGain = section === 1 ? 0.095 : (section === 2 ? 0.08 : 0.048);
        this._playArpNote(midiToHz(arpMidi), time, stepDur * 0.9, arpGain);
      }

      // 5. Soaring City Pop Brass/Lead Melody
      const leadNotes = LEAD_PHRASES[bar];
      if (leadNotes) {
        for (let i = 0; i < leadNotes.length; i++) {
          if (leadNotes[i][0] === step) {
            this._playLeadNote(
              midiToHz(leadNotes[i][1]),
              time,
              leadNotes[i][2] * stepDur * 0.94,
              section === 1 ? 0.145 : 0.12
            );
          }
        }
      }

      // 6. 80s LinnDrum / TR-707 Drum Groove + Bar-8 / Bar-16 / Bar-24 Tom Fills!
      const isFillBar = (bar % 8 === 7) && step >= 10;
      if (!isFillBar) {
        // Kick on 0, 4, 8, 12 + funky syncopated ghost kick on 10
        if (step === 0 || step === 4 || step === 8 || step === 12 || (section >= 1 && step === 10)) {
          this._playKick(time, step === 10 ? 0.22 : 0.34);
        }
        // Gated-reverb 80s Snare on 4 & 12
        if (step === 4 || step === 12) {
          this._playSnare(time, 0.24);
        }
        // Driving 16th hi-hats with open-hat shimmer on 14
        if (step === 14) {
          this._playHiHat(time, true, 0.09);
        } else {
          const hatVel = (step % 4 === 2) ? 0.095 : (step % 2 === 0 ? 0.06 : 0.036);
          this._playHiHat(time, false, hatVel);
        }
        // Crash cymbal at start of every 8-bar section
        if (bar % 8 === 0 && step === 0) {
          this._playHiHat(time, true, 0.15, 0.55);
        }
      } else {
        // Classic 80s descending electronic tom fill!
        if (step === 10) this._playTom(time, 220, 0.24);
        if (step === 12) this._playTom(time, 175, 0.25);
        if (step === 13) this._playTom(time, 155, 0.22);
        if (step === 14) this._playTom(time, 125, 0.27);
        if (step === 15) this._playSnare(time, 0.22);
      }
    }

    _playPadChord(notes, time, dur, gainLevel) {
      const ctx = this.ctx;
      const filter = ctx.createBiquadFilter();
      filter.type = "lowpass";
      filter.frequency.setValueAtTime(650, time);
      filter.frequency.linearRampToValueAtTime(1650, time + dur * 0.55);
      filter.frequency.linearRampToValueAtTime(850, time + dur);
      filter.Q.value = 1.6;

      const env = ctx.createGain();
      env.gain.setValueAtTime(0.0001, time);
      env.gain.linearRampToValueAtTime(gainLevel, time + 0.14);
      env.gain.setValueAtTime(gainLevel * 0.85, time + dur - 0.18);
      env.gain.exponentialRampToValueAtTime(0.0001, time + dur);

      filter.connect(env);
      env.connect(this.bgmGain);

      const perVoice = 1 / notes.length;
      for (let i = 0; i < notes.length; i++) {
        const freq = midiToHz(notes[i]);
        // Dual detuned saw/triangle oscillators for lush Juno chorus warmth
        const osc1 = ctx.createOscillator();
        const osc2 = ctx.createOscillator();
        osc1.type = "sawtooth";
        osc2.type = "triangle";
        osc1.frequency.setValueAtTime(freq, time);
        osc2.frequency.setValueAtTime(freq, time);
        osc1.detune.value = -7;
        osc2.detune.value = +7;

        const vg = ctx.createGain();
        vg.gain.value = perVoice;
        osc1.connect(vg);
        osc2.connect(vg);
        vg.connect(filter);

        osc1.start(time);
        osc2.start(time);
        osc1.stop(time + dur + 0.03);
        osc2.stop(time + dur + 0.03);
      }
    }

    _playSlapBass(freq, time, dur, gainLevel) {
      const ctx = this.ctx;
      const osc = ctx.createOscillator();
      const sub = ctx.createOscillator();
      osc.type = "sawtooth";
      sub.type = "triangle";
      osc.frequency.setValueAtTime(freq, time);
      sub.frequency.setValueAtTime(freq * 0.5, time);

      const filter = ctx.createBiquadFilter();
      filter.type = "lowpass";
      filter.frequency.setValueAtTime(2100, time);
      filter.frequency.exponentialRampToValueAtTime(210, time + Math.min(0.16, dur));
      filter.Q.value = 4.2;

      const env = ctx.createGain();
      env.gain.setValueAtTime(0.0001, time);
      env.gain.linearRampToValueAtTime(gainLevel, time + 0.008);
      env.gain.exponentialRampToValueAtTime(0.0001, time + dur);

      osc.connect(filter);
      sub.connect(filter);
      filter.connect(env);
      env.connect(this.bgmGain);

      osc.start(time);
      sub.start(time);
      osc.stop(time + dur + 0.02);
      sub.stop(time + dur + 0.02);
    }

    _playRhodesChord(notes, time, dur, gainLevel) {
      const ctx = this.ctx;
      const env = ctx.createGain();
      env.gain.setValueAtTime(0.0001, time);
      env.gain.linearRampToValueAtTime(gainLevel, time + 0.007);
      env.gain.exponentialRampToValueAtTime(0.0001, time + dur);
      env.connect(this.bgmGain);
      env.connect(this.delayNode);

      const perVoice = 1 / notes.length;
      for (let i = 0; i < notes.length; i++) {
        const freq = midiToHz(notes[i]);
        // Classic DX7 FM Electric Piano (carrier sine + decaying 3x harmonic modulator)
        const carrier = ctx.createOscillator();
        const mod = ctx.createOscillator();
        const modGain = ctx.createGain();
        carrier.type = "sine";
        mod.type = "sine";
        carrier.frequency.setValueAtTime(freq, time);
        mod.frequency.setValueAtTime(freq * 3, time);
        modGain.gain.setValueAtTime(freq * 1.4, time);
        modGain.gain.exponentialRampToValueAtTime(1, time + 0.12);

        const vg = ctx.createGain();
        vg.gain.value = perVoice;

        mod.connect(modGain);
        modGain.connect(carrier.frequency);
        carrier.connect(vg);
        vg.connect(env);

        carrier.start(time);
        mod.start(time);
        carrier.stop(time + dur + 0.02);
        mod.stop(time + dur + 0.02);
      }
    }

    _playArpNote(freq, time, dur, gainLevel) {
      const ctx = this.ctx;
      const osc = ctx.createOscillator();
      osc.type = "square";
      osc.frequency.setValueAtTime(freq, time);

      const filter = ctx.createBiquadFilter();
      filter.type = "lowpass";
      filter.frequency.setValueAtTime(3200, time);
      filter.frequency.exponentialRampToValueAtTime(650, time + dur);
      filter.Q.value = 2.5;

      const env = ctx.createGain();
      env.gain.setValueAtTime(0.0001, time);
      env.gain.linearRampToValueAtTime(gainLevel, time + 0.006);
      env.gain.exponentialRampToValueAtTime(0.0001, time + dur);

      osc.connect(filter);
      filter.connect(env);
      env.connect(this.bgmGain);
      env.connect(this.delayNode);

      osc.start(time);
      osc.stop(time + dur + 0.02);
    }

    _playLeadNote(freq, time, dur, gainLevel) {
      const ctx = this.ctx;
      const osc1 = ctx.createOscillator();
      const osc2 = ctx.createOscillator();
      osc1.type = "sawtooth";
      osc2.type = "sawtooth";
      osc1.frequency.setValueAtTime(freq, time);
      osc2.frequency.setValueAtTime(freq, time);
      osc1.detune.value = -5;
      osc2.detune.value = +6;

      // Expressive 80s City Pop vibrato LFO
      const lfo = ctx.createOscillator();
      const lfoGain = ctx.createGain();
      lfo.frequency.value = 5.6;
      lfoGain.gain.setValueAtTime(0, time);
      lfoGain.gain.linearRampToValueAtTime(8.5, time + Math.min(0.22, dur * 0.6));
      lfo.connect(lfoGain);
      lfoGain.connect(osc1.detune);
      lfoGain.connect(osc2.detune);

      const filter = ctx.createBiquadFilter();
      filter.type = "lowpass";
      filter.frequency.setValueAtTime(900, time);
      filter.frequency.linearRampToValueAtTime(3400, time + 0.055);
      filter.frequency.exponentialRampToValueAtTime(1400, time + dur);
      filter.Q.value = 2.0;

      const env = ctx.createGain();
      env.gain.setValueAtTime(0.0001, time);
      env.gain.linearRampToValueAtTime(gainLevel, time + 0.022);
      env.gain.setValueAtTime(gainLevel * 0.78, time + dur * 0.75);
      env.gain.exponentialRampToValueAtTime(0.0001, time + dur);

      osc1.connect(filter);
      osc2.connect(filter);
      filter.connect(env);
      env.connect(this.bgmGain);
      env.connect(this.delayNode);

      osc1.start(time);
      osc2.start(time);
      lfo.start(time);
      osc1.stop(time + dur + 0.03);
      osc2.stop(time + dur + 0.03);
      lfo.stop(time + dur + 0.03);
    }

    _playKick(time, gainLevel) {
      const ctx = this.ctx;
      const osc = ctx.createOscillator();
      const env = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(148, time);
      osc.frequency.exponentialRampToValueAtTime(42, time + 0.09);
      env.gain.setValueAtTime(gainLevel, time);
      env.gain.exponentialRampToValueAtTime(0.0001, time + 0.22);
      osc.connect(env);
      env.connect(this.bgmGain);
      osc.start(time);
      osc.stop(time + 0.24);
    }

    _playSnare(time, gainLevel) {
      const ctx = this.ctx;
      // Snare body tone
      const osc = ctx.createOscillator();
      const oscEnv = ctx.createGain();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(215, time);
      osc.frequency.exponentialRampToValueAtTime(115, time + 0.09);
      oscEnv.gain.setValueAtTime(gainLevel * 0.65, time);
      oscEnv.gain.exponentialRampToValueAtTime(0.0001, time + 0.13);
      osc.connect(oscEnv);
      oscEnv.connect(this.bgmGain);
      osc.start(time);
      osc.stop(time + 0.14);

      // Gated-reverb 80s white noise snap
      const noise = ctx.createBufferSource();
      noise.buffer = this.noiseBuffer;
      const bp = ctx.createBiquadFilter();
      bp.type = "bandpass";
      bp.frequency.value = 1850;
      bp.Q.value = 0.7;
      const nEnv = ctx.createGain();
      nEnv.gain.setValueAtTime(gainLevel * 0.9, time);
      nEnv.gain.setValueAtTime(gainLevel * 0.55, time + 0.09);
      nEnv.gain.exponentialRampToValueAtTime(0.0001, time + 0.18); // iconic 80s gate cut!
      noise.connect(bp);
      bp.connect(nEnv);
      nEnv.connect(this.bgmGain);
      noise.start(time);
      noise.stop(time + 0.2);
    }

    _playHiHat(time, open, gainLevel, customDur) {
      const ctx = this.ctx;
      const dur = customDur || (open ? 0.22 : 0.045);
      const noise = ctx.createBufferSource();
      noise.buffer = this.noiseBuffer;
      const hp = ctx.createBiquadFilter();
      hp.type = "highpass";
      hp.frequency.value = open ? 6500 : 8800;
      const env = ctx.createGain();
      env.gain.setValueAtTime(gainLevel, time);
      env.gain.exponentialRampToValueAtTime(0.0001, time + dur);
      noise.connect(hp);
      hp.connect(env);
      env.connect(this.bgmGain);
      noise.start(time);
      noise.stop(time + dur + 0.02);
    }

    _playTom(time, startHz, gainLevel) {
      const ctx = this.ctx;
      const osc = ctx.createOscillator();
      const env = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(startHz, time);
      osc.frequency.exponentialRampToValueAtTime(startHz * 0.45, time + 0.16);
      env.gain.setValueAtTime(gainLevel, time);
      env.gain.exponentialRampToValueAtTime(0.0001, time + 0.20);
      osc.connect(env);
      env.connect(this.bgmGain);
      osc.start(time);
      osc.stop(time + 0.22);
    }

    // =========================================================================
    // PER-CAR PROCEDURAL ENGINE SYNTHESIZER
    // =========================================================================
    startEngine(car) {
      if (!this.init()) return;
      this.stopEngine();
      this.currentCar = car;
      const ctx = this.ctx;
      const now = ctx.currentTime;

      const osc1 = ctx.createOscillator();
      const osc2 = ctx.createOscillator();
      const filter = ctx.createBiquadFilter();
      filter.type = "lowpass";
      filter.Q.value = 3.0;

      // Distinct waveform pairing per 80s engine architecture!
      switch (car.engineType) {
        case "v12":
        case "flat12":
          osc1.type = "sawtooth";
          osc2.type = "sawtooth";
          osc2.detune.value = 1200 + 8; // screaming upper octave harmonic
          filter.frequency.value = 460;
          break;
        case "rotary":
          osc1.type = "sawtooth";
          osc2.type = "square";
          osc2.detune.value = 702; // 5th harmonic rotary brap whine
          filter.frequency.value = 620;
          break;
        case "flux":
          osc1.type = "triangle";
          osc2.type = "sine";
          osc2.detune.value = 1902; // sci-fi harmonic shimmer
          filter.frequency.value = 880;
          break;
        case "rb26":
        case "v8tt":
          osc1.type = "sawtooth";
          osc2.type = "triangle";
          osc2.detune.value = 498;
          filter.frequency.value = 390;
          break;
        default: // flat6, inline4
          osc1.type = "sawtooth";
          osc2.type = "square";
          osc2.detune.value = -1200 + 5;
          filter.frequency.value = 350;
      }

      osc1.frequency.setValueAtTime(car.engineBaseHz, now);
      osc2.frequency.setValueAtTime(car.engineBaseHz, now);

      const mix = ctx.createGain();
      mix.gain.value = 0.5;
      osc1.connect(filter);
      osc2.connect(mix);
      mix.connect(filter);
      filter.connect(this.engineGain);

      osc1.start(now);
      osc2.start(now);
      this.engineGain.gain.setTargetAtTime(this.engineVolume, now, 0.25);

      this.engineNodes = { osc1: osc1, osc2: osc2, filter: filter };
    }

    updateEngine(speedNorm, nitro) {
      if (!this.engineNodes || !this.currentCar || !this.ctx) return;
      const now = this.ctx.currentTime;
      const base = this.currentCar.engineBaseHz;
      const pitchMult = 0.72 + speedNorm * 1.15 + nitro * 0.55;
      this.engineNodes.osc1.frequency.setTargetAtTime(base * pitchMult, now, 0.08);
      this.engineNodes.osc2.frequency.setTargetAtTime(base * pitchMult, now, 0.08);
      this.engineNodes.filter.frequency.setTargetAtTime(
        260 + speedNorm * 520 + nitro * 950,
        now,
        0.09
      );
    }

    stopEngine() {
      if (!this.engineNodes) return;
      try {
        this.engineNodes.osc1.stop();
        this.engineNodes.osc2.stop();
      } catch (e) {}
      this.engineNodes = null;
      if (this.engineGain && this.ctx) {
        this.engineGain.gain.setTargetAtTime(0.0001, this.ctx.currentTime, 0.06);
      }
    }

    /**
     * Play a punchy 0.65s engine rev blip when switching or testing cars in the Garage!
     */
    playCarRev(car) {
      if (!this.init()) return;
      const ctx = this.ctx;
      const now = ctx.currentTime;
      const osc1 = ctx.createOscillator();
      const osc2 = ctx.createOscillator();
      const filter = ctx.createBiquadFilter();
      const env = ctx.createGain();

      osc1.type = car.engineType === "flux" ? "triangle" : "sawtooth";
      osc2.type = car.engineType === "rotary" ? "square" : "sawtooth";
      const base = car.engineBaseHz;

      osc1.frequency.setValueAtTime(base * 0.9, now);
      osc1.frequency.exponentialRampToValueAtTime(base * 2.45, now + 0.22);
      osc1.frequency.exponentialRampToValueAtTime(base * 1.1, now + 0.62);

      const mult2 = car.engineType === "flux" ? 2.5 : (car.engineType === "rotary" ? 1.5 : 2.01);
      osc2.frequency.setValueAtTime(base * 0.9 * mult2, now);
      osc2.frequency.exponentialRampToValueAtTime(base * 2.45 * mult2, now + 0.22);
      osc2.frequency.exponentialRampToValueAtTime(base * 1.1 * mult2, now + 0.62);

      filter.type = "lowpass";
      filter.frequency.setValueAtTime(450, now);
      filter.frequency.exponentialRampToValueAtTime(2400, now + 0.22);
      filter.frequency.exponentialRampToValueAtTime(380, now + 0.62);
      filter.Q.value = 3.5;

      env.gain.setValueAtTime(0.0001, now);
      env.gain.linearRampToValueAtTime(0.28, now + 0.04);
      env.gain.exponentialRampToValueAtTime(0.0001, now + 0.65);

      osc1.connect(filter);
      osc2.connect(filter);
      filter.connect(env);
      env.connect(this.sfxGain);

      osc1.start(now);
      osc2.start(now);
      osc1.stop(now + 0.67);
      osc2.stop(now + 0.67);
    }

    // =========================================================================
    // GAMEPLAY SFX: LANE STEER, NITRO CLEAR, CHECKPOINT, FINALE & 6 COMEDIC CRASHES
    // =========================================================================
    playLaneSteer(dir) {
      if (!this.init()) return;
      const ctx = this.ctx;
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const env = ctx.createGain();
      osc.type = "triangle";
      const startF = dir < 0 ? 520 : 440;
      const endF = dir < 0 ? 420 : 620;
      osc.frequency.setValueAtTime(startF, now);
      osc.frequency.exponentialRampToValueAtTime(endF, now + 0.08);
      env.gain.setValueAtTime(0.14, now);
      env.gain.exponentialRampToValueAtTime(0.0001, now + 0.09);
      osc.connect(env);
      env.connect(this.sfxGain);
      osc.start(now);
      osc.stop(now + 0.1);
    }

    playNitroClear(streak) {
      if (!this.init()) return;
      const ctx = this.ctx;
      const now = ctx.currentTime;

      // 1. Crisp City Pop Major-9th Brass/Bell Chord Swell!
      const shift = Math.min(4, Math.max(0, (streak || 1) - 1));
      const chord = [60 + shift, 64 + shift, 67 + shift, 71 + shift, 74 + shift];
      chord.forEach(function (midi, idx) {
        const osc = ctx.createOscillator();
        const env = ctx.createGain();
        osc.type = idx % 2 === 0 ? "triangle" : "sawtooth";
        const t = now + idx * 0.032;
        osc.frequency.setValueAtTime(midiToHz(midi), t);

        const filt = ctx.createBiquadFilter();
        filt.type = "lowpass";
        filt.frequency.setValueAtTime(3400, t);
        filt.frequency.exponentialRampToValueAtTime(1100, t + 0.55);

        env.gain.setValueAtTime(0.0001, t);
        env.gain.linearRampToValueAtTime(0.12, t + 0.02);
        env.gain.exponentialRampToValueAtTime(0.0001, t + 0.62);

        osc.connect(filt);
        filt.connect(env);
        env.connect(this.sfxGain);
        osc.start(t);
        osc.stop(t + 0.65);
      }, this);

      // 2. Twin-Turbo Nitro Afterburner Whoosh!
      const noise = ctx.createBufferSource();
      noise.buffer = this.noiseBuffer;
      const bp = ctx.createBiquadFilter();
      bp.type = "bandpass";
      bp.frequency.setValueAtTime(350, now);
      bp.frequency.exponentialRampToValueAtTime(3600, now + 0.25);
      bp.frequency.exponentialRampToValueAtTime(700, now + 0.72);
      bp.Q.value = 1.8;
      const nEnv = ctx.createGain();
      nEnv.gain.setValueAtTime(0.0001, now);
      nEnv.gain.linearRampToValueAtTime(0.28, now + 0.08);
      nEnv.gain.exponentialRampToValueAtTime(0.0001, now + 0.75);
      noise.connect(bp);
      bp.connect(nEnv);
      nEnv.connect(this.sfxGain);
      noise.start(now);
      noise.stop(now + 0.78);
    }

    playCheckpointFanfare() {
      if (!this.init()) return;
      const ctx = this.ctx;
      const now = ctx.currentTime;
      const notes = [67, 72, 76, 79, 84, 88];
      notes.forEach(function (midi, idx) {
        const t = now + idx * 0.075;
        const osc = ctx.createOscillator();
        const env = ctx.createGain();
        osc.type = "sawtooth";
        osc.frequency.setValueAtTime(midiToHz(midi), t);
        const filt = ctx.createBiquadFilter();
        filt.type = "lowpass";
        filt.frequency.value = 3200;
        env.gain.setValueAtTime(0.0001, t);
        env.gain.linearRampToValueAtTime(0.16, t + 0.02);
        env.gain.exponentialRampToValueAtTime(0.0001, t + 0.55);
        osc.connect(filt);
        filt.connect(env);
        env.connect(this.sfxGain);
        osc.start(t);
        osc.stop(t + 0.58);
      }, this);
    }

    playFinaleFanfare() {
      if (!this.init()) return;
      const ctx = this.ctx;
      const now = ctx.currentTime;
      const fanfare = [
        [0, 72, 0.14], [0.14, 76, 0.14], [0.28, 79, 0.14],
        [0.44, 84, 0.32], [0.78, 83, 0.16], [0.96, 84, 0.85]
      ];
      fanfare.forEach(function (item) {
        const t = now + item[0];
        const freq = midiToHz(item[1]);
        const osc1 = ctx.createOscillator();
        const osc2 = ctx.createOscillator();
        osc1.type = "sawtooth";
        osc2.type = "triangle";
        osc1.frequency.setValueAtTime(freq, t);
        osc2.frequency.setValueAtTime(freq * 0.5, t);
        const filt = ctx.createBiquadFilter();
        filt.type = "lowpass";
        filt.frequency.value = 3600;
        const env = ctx.createGain();
        env.gain.setValueAtTime(0.0001, t);
        env.gain.linearRampToValueAtTime(0.19, t + 0.02);
        env.gain.exponentialRampToValueAtTime(0.0001, t + item[2]);
        osc1.connect(filt);
        osc2.connect(filt);
        filt.connect(env);
        env.connect(this.sfxGain);
        osc1.start(t);
        osc2.start(t);
        osc1.stop(t + item[2] + 0.04);
        osc2.stop(t + item[2] + 0.04);
      }, this);
    }

    playFireworkPop() {
      if (!this.init()) return;
      const ctx = this.ctx;
      const now = ctx.currentTime;
      const noise = ctx.createBufferSource();
      noise.buffer = this.noiseBuffer;
      const bp = ctx.createBiquadFilter();
      bp.type = "bandpass";
      bp.frequency.setValueAtTime(900 + Math.random() * 1400, now);
      bp.Q.value = 1.0;
      const env = ctx.createGain();
      env.gain.setValueAtTime(0.22, now);
      env.gain.exponentialRampToValueAtTime(0.0001, now + 0.35);
      noise.connect(bp);
      bp.connect(env);
      env.connect(this.sfxGain);
      noise.start(now);
      noise.stop(now + 0.37);
    }

    /**
     * Comedic obstacle crash sound suites (tire screech + unique silly SFX per obstacle!)
     */
    playObstacleCrash(obstacleType) {
      if (!this.init()) return;
      const ctx = this.ctx;
      const now = ctx.currentTime;

      // Universal comic tire screech
      this._playTireScreech(now, 0.34);

      switch (obstacleType) {
        case "shiba":
          // Playful dog "ARF!" + giant cartoon rubber belly BOING!
          this._playPitchSweep(now + 0.04, 340, 620, 0.11, "sawtooth", 0.24);
          this._playPitchSweep(now + 0.16, 420, 260, 0.10, "sawtooth", 0.20);
          this._playBoing(now + 0.18, 155, 0.55);
          break;
        case "ramen":
          // Cart smash + wet cartoon noodle splat + ceramic bowl clatter!
          this._playNoiseBurst(now + 0.02, 1200, 0.28, 0.32);
          this._playPitchSweep(now + 0.12, 480, 110, 0.24, "sine", 0.30);
          this._playPitchSweep(now + 0.22, 1450, 920, 0.12, "triangle", 0.18);
          this._playPitchSweep(now + 0.34, 1780, 1240, 0.14, "triangle", 0.14);
          break;
        case "vending":
          // Metallic clang + cascading rattling fizzy soda cans + hiss!
          this._playPitchSweep(now + 0.02, 260, 95, 0.20, "square", 0.28);
          for (let i = 0; i < 6; i++) {
            const t = now + 0.10 + i * 0.075;
            this._playPitchSweep(t, 1200 + i * 190, 950 + i * 140, 0.08, "triangle", 0.15);
          }
          this._playNoiseBurst(now + 0.22, 5200, 0.45, 0.20);
          break;
        case "tanuki":
          // Shrill Japanese police whistle trill ("ピピーッ!") + comic bonk!
          this._playWhistle(now + 0.06, 0.48);
          this._playPitchSweep(now + 0.02, 520, 190, 0.14, "triangle", 0.25);
          break;
        case "vhs":
          // Heavy CRT bonk + authentic 80s TV static burst + tape warble!
          this._playPitchSweep(now + 0.02, 190, 62, 0.22, "sawtooth", 0.34);
          this._playNoiseBurst(now + 0.08, 2800, 0.55, 0.28);
          this._playPitchSweep(now + 0.20, 680, 180, 0.42, "sawtooth", 0.18);
          break;
        case "kaiju":
          // Squeaky-toy inflatable roar + massive springy bounce-back BOING!
          this._playPitchSweep(now + 0.04, 920, 1650, 0.12, "sine", 0.24);
          this._playPitchSweep(now + 0.16, 1500, 480, 0.16, "sawtooth", 0.20);
          this._playBoing(now + 0.12, 120, 0.65);
          break;
        default:
          this._playBoing(now + 0.08, 160, 0.45);
      }
    }

    _playTireScreech(time, dur) {
      const ctx = this.ctx;
      const osc = ctx.createOscillator();
      const env = ctx.createGain();
      osc.type = "sawtooth";
      osc.frequency.setValueAtTime(1180, time);
      osc.frequency.linearRampToValueAtTime(1420, time + dur * 0.45);
      osc.frequency.linearRampToValueAtTime(840, time + dur);
      const bp = ctx.createBiquadFilter();
      bp.type = "bandpass";
      bp.frequency.value = 1350;
      bp.Q.value = 6.0;
      env.gain.setValueAtTime(0.0001, time);
      env.gain.linearRampToValueAtTime(0.18, time + 0.03);
      env.gain.exponentialRampToValueAtTime(0.0001, time + dur);
      osc.connect(bp);
      bp.connect(env);
      env.connect(this.sfxGain);
      osc.start(time);
      osc.stop(time + dur + 0.02);
    }

    _playBoing(time, baseHz, dur) {
      const ctx = this.ctx;
      const osc = ctx.createOscillator();
      const lfo = ctx.createOscillator();
      const lfoG = ctx.createGain();
      const env = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(baseHz, time);
      osc.frequency.exponentialRampToValueAtTime(baseHz * 2.4, time + dur * 0.45);
      osc.frequency.exponentialRampToValueAtTime(baseHz * 1.4, time + dur);
      lfo.frequency.value = 18;
      lfoG.gain.value = 55;
      lfo.connect(lfoG);
      lfoG.connect(osc.frequency);
      env.gain.setValueAtTime(0.32, time);
      env.gain.exponentialRampToValueAtTime(0.0001, time + dur);
      osc.connect(env);
      env.connect(this.sfxGain);
      osc.start(time);
      lfo.start(time);
      osc.stop(time + dur + 0.02);
      lfo.stop(time + dur + 0.02);
    }

    _playWhistle(time, dur) {
      const ctx = this.ctx;
      const osc = ctx.createOscillator();
      const lfo = ctx.createOscillator();
      const lfoG = ctx.createGain();
      const env = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(2750, time);
      lfo.frequency.value = 34; // authentic pea-whistle trill!
      lfoG.gain.value = 180;
      lfo.connect(lfoG);
      lfoG.connect(osc.frequency);
      env.gain.setValueAtTime(0.0001, time);
      env.gain.linearRampToValueAtTime(0.22, time + 0.03);
      env.gain.setValueAtTime(0.20, time + dur - 0.08);
      env.gain.exponentialRampToValueAtTime(0.0001, time + dur);
      osc.connect(env);
      env.connect(this.sfxGain);
      osc.start(time);
      lfo.start(time);
      osc.stop(time + dur + 0.02);
      lfo.stop(time + dur + 0.02);
    }

    _playPitchSweep(time, f1, f2, dur, wave, gain) {
      const ctx = this.ctx;
      const osc = ctx.createOscillator();
      const env = ctx.createGain();
      osc.type = wave;
      osc.frequency.setValueAtTime(f1, time);
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, f2), time + dur);
      env.gain.setValueAtTime(gain, time);
      env.gain.exponentialRampToValueAtTime(0.0001, time + dur);
      osc.connect(env);
      env.connect(this.sfxGain);
      osc.start(time);
      osc.stop(time + dur + 0.02);
    }

    _playNoiseBurst(time, centerHz, dur, gain) {
      const ctx = this.ctx;
      const src = ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      const bp = ctx.createBiquadFilter();
      bp.type = "bandpass";
      bp.frequency.value = centerHz;
      bp.Q.value = 0.9;
      const env = ctx.createGain();
      env.gain.setValueAtTime(gain, time);
      env.gain.exponentialRampToValueAtTime(0.0001, time + dur);
      src.connect(bp);
      bp.connect(env);
      env.connect(this.sfxGain);
      src.start(time);
      src.stop(time + dur + 0.02);
    }
  }

  NS.AudioEngine = AudioEngine;
})(window.AquaLine);
