/**
 * ANALOG DARKROOM: 1988 — TURNTABLE MIDI & FOLEY ENGINE
 * Parses and plays "autumn voyage.mid" through a warm analog vinyl-filtered
 * electric-piano synthesizer at 30% volume, layered with turntable surface crackle
 * and mechanical Nikon SLR + darkroom liquid Foley.
 */
class DarkroomAudio {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.masterGain = null;
    this.musicGain = null;
    this.musicVolume = 0.30; // 30% volume for "autumn voyage.mid"
    this.lastSloshTime = 0;

    // MIDI playback state
    this.midiFileName = "autumn voyage.mid";
    this.midiSong = null;
    this.midiLoading = false;
    this.midiLoopTimer = null;
    this.activeOscillators = [];
    this.fallbackTimer = null;
    this.fallbackStep = 0;
    this.rsPlayer = null;
  }

  init() {
    if (this.ctx) {
      if (this.ctx.state === "suspended") this.ctx.resume();
      return;
    }
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;

    this.ctx = new AudioCtx();

    // Master bus for SFX & Foley
    this.masterGain = this.ctx.createGain();
    this.masterGain.gain.value = this.muted ? 0 : 0.45;
    this.masterGain.connect(this.ctx.destination);

    // Dedicated Turntable Music Bus set strictly to 30% volume
    this.musicGain = this.ctx.createGain();
    this.musicGain.gain.value = this.muted ? 0 : this.musicVolume;

    // Warm vinyl record tone shaping (gentle low-pass warmth)
    this.vinylFilter = this.ctx.createBiquadFilter();
    this.vinylFilter.type = "lowpass";
    this.vinylFilter.frequency.value = 1850;
    this.vinylFilter.Q.value = 0.7;

    this.musicGain.connect(this.vinylFilter);
    this.vinylFilter.connect(this.ctx.destination);

    this.startVinylCrackle();
    this.loadAndPlayMidi();
  }

  toggleMute() {
    this.init();
    this.muted = !this.muted;
    const now = this.ctx.currentTime;
    if (this.masterGain) {
      this.masterGain.gain.setTargetAtTime(this.muted ? 0 : 0.45, now, 0.05);
    }
    if (this.musicGain) {
      this.musicGain.gain.setTargetAtTime(this.muted ? 0 : this.musicVolume, now, 0.05);
    }
    if (this.rsPlayer) {
      this.rsPlayer.setMuted(!!this.muted, { persist: false });
      if (!this.muted) {
        void this.rsPlayer.ensureUnlocked?.();
        if (this.rsPlayer.status !== "playing") void this.rsPlayer.play();
      }
    }
    return !this.muted;
  }

  // Subtle warm analog turntable surface crackle
  startVinylCrackle() {
    if (!this.ctx) return;
    const bufferSize = this.ctx.sampleRate * 3;
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      const r = Math.random();
      data[i] = r > 0.9985 ? (Math.random() * 0.28 - 0.14) : (Math.random() * 0.006 - 0.003);
    }

    const noise = this.ctx.createBufferSource();
    noise.buffer = buffer;
    noise.loop = true;

    const filter = this.ctx.createBiquadFilter();
    filter.type = "bandpass";
    filter.frequency.value = 1900;
    filter.Q.value = 0.9;

    const crackleGain = this.ctx.createGain();
    crackleGain.gain.value = 0.14;

    noise.connect(filter);
    filter.connect(crackleGain);
    crackleGain.connect(this.musicGain);
    noise.start();
  }

  // Load "autumn voyage.mid" and play through the site-wide RuneScape MIDI Player Suite
  async loadAndPlayMidi() {
    if (this.midiLoading || this.midiSong || this.rsPlayer) return;
    this.midiLoading = true;

    try {
      const loader =
        typeof window.ensureRuneScapeMidiPlayer === "function"
          ? window.ensureRuneScapeMidiPlayer()
          : window.FunEngMidiPlayer
            ? Promise.resolve(window.FunEngMidiPlayer)
            : import("/hub/rs-midi-player.js?v=1").then((m) => m.getRuneScapeMidiPlayer()).catch(() => null);
      const player = await loader;
      if (player) {
        this.rsPlayer = player;
        const ok = await player.playUrl(encodeURI(this.midiFileName), {
          volume: this.musicVolume,
          loop: true,
          muted: this.muted,
          sourceTag: "game-bgm",
          label: "Autumn Voyage (RS)",
          fileName: this.midiFileName,
          autoplay: true
        });
        if (ok) {
          this.midiSong = { usingSuite: true };
          return;
        }
      }

      const response = await fetch(encodeURI(this.midiFileName));
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const arrayBuffer = await response.arrayBuffer();
      this.midiSong = this.parseStandardMidi(arrayBuffer);

      if (this.midiSong && this.midiSong.notes.length > 0) {
        this.scheduleMidiLoop();
      } else {
        this.startFallbackTurntableLoop();
      }
    } catch (err) {
      console.warn(`Could not fetch "${this.midiFileName}" directly (using built-in warm record synth):`, err);
      this.startFallbackTurntableLoop();
    } finally {
      this.midiLoading = false;
    }
  }

  // Zero-dependency Standard MIDI File (SMF Format 0 & 1) binary parser
  parseStandardMidi(arrayBuffer) {
    const view = new DataView(arrayBuffer);
    let pos = 0;

    const readStr = (len) => {
      let s = "";
      for (let i = 0; i < len && pos < view.byteLength; i++) {
        s += String.fromCharCode(view.getUint8(pos++));
      }
      return s;
    };

    const readVLQ = () => {
      let value = 0;
      while (pos < view.byteLength) {
        const b = view.getUint8(pos++);
        value = (value << 7) | (b & 0x7f);
        if ((b & 0x80) === 0) break;
      }
      return value;
    };

    if (readStr(4) !== "MThd") return null;
    const headerLen = view.getUint32(pos); pos += 4;
    const format = view.getUint16(pos); pos += 2;
    const ntrks = view.getUint16(pos); pos += 2;
    const division = view.getUint16(pos); pos += 2;
    if (headerLen > 6) pos += (headerLen - 6);

    const ticksPerQuarter = (division & 0x8000) ? 480 : division;
    const allEvents = [];

    for (let t = 0; t < ntrks && pos + 8 <= view.byteLength; t++) {
      const chunkId = readStr(4);
      const trackLen = view.getUint32(pos); pos += 4;
      const trackEnd = Math.min(view.byteLength, pos + trackLen);

      if (chunkId !== "MTrk") {
        pos = trackEnd;
        continue;
      }

      let absTick = 0;
      let runningStatus = 0;

      while (pos < trackEnd) {
        const delta = readVLQ();
        absTick += delta;
        if (pos >= trackEnd) break;

        let status = view.getUint8(pos);
        if (status < 0x80) {
          status = runningStatus;
        } else {
          pos++;
          if (status < 0xf0) runningStatus = status;
        }

        if (status === 0xff) {
          // Meta event
          const metaType = view.getUint8(pos++);
          const len = readVLQ();
          if (metaType === 0x51 && len === 3 && pos + 3 <= trackEnd) {
            const mpqn = (view.getUint8(pos) << 16) | (view.getUint8(pos + 1) << 8) | view.getUint8(pos + 2);
            allEvents.push({ tick: absTick, type: "tempo", mpqn });
          }
          pos += len;
        } else if (status === 0xf0 || status === 0xf7) {
          const len = readVLQ();
          pos += len;
        } else {
          const cmd = status & 0xf0;
          const channel = status & 0x0f;
          const d1 = pos < trackEnd ? view.getUint8(pos++) : 0;
          const hasTwoBytes = (cmd !== 0xc0 && cmd !== 0xd0);
          const d2 = (hasTwoBytes && pos < trackEnd) ? view.getUint8(pos++) : 0;

          if (cmd === 0x90 && d2 > 0) {
            allEvents.push({ tick: absTick, type: "on", note: d1, vel: d2, channel });
          } else if (cmd === 0x80 || (cmd === 0x90 && d2 === 0)) {
            allEvents.push({ tick: absTick, type: "off", note: d1, channel });
          }
        }
      }
      pos = trackEnd;
    }

    // Sort events chronologically
    allEvents.sort((a, b) => a.tick - b.tick);

    let currentMpqn = 500000; // Default 120 BPM
    let lastTick = 0;
    let currentTimeSec = 0;
    const openNotes = new Map();
    const notes = [];

    for (const ev of allEvents) {
      const deltaTicks = ev.tick - lastTick;
      currentTimeSec += (deltaTicks / ticksPerQuarter) * (currentMpqn / 1000000);
      lastTick = ev.tick;

      if (ev.type === "tempo") {
        currentMpqn = ev.mpqn;
      } else if (ev.type === "on") {
        const key = `${ev.channel}_${ev.note}`;
        openNotes.set(key, { start: currentTimeSec, vel: ev.vel, note: ev.note, channel: ev.channel });
      } else if (ev.type === "off") {
        const key = `${ev.channel}_${ev.note}`;
        const active = openNotes.get(key);
        if (active) {
          notes.push({
            time: active.start,
            duration: Math.max(0.08, Math.min(4.0, currentTimeSec - active.start)),
            note: active.note,
            vel: active.vel,
            channel: active.channel
          });
          openNotes.delete(key);
        }
      }
    }

    // Close any lingering notes
    for (const active of openNotes.values()) {
      notes.push({
        time: active.start,
        duration: 0.6,
        note: active.note,
        vel: active.vel,
        channel: active.channel
      });
    }

    const totalDuration = Math.max(2, currentTimeSec + 0.6);
    return { notes, totalDuration, format };
  }

  scheduleMidiLoop() {
    if (!this.ctx || !this.midiSong) return;

    const playPass = () => {
      if (!this.ctx || !this.midiSong) return;
      const startBase = this.ctx.currentTime + 0.08;

      for (const n of this.midiSong.notes) {
        // Skip MIDI percussion channel 9 (0-indexed) on melodic oscillators
        if (n.channel === 9) continue;

        const t0 = startBase + n.time;
        const t1 = t0 + n.duration;
        const freq = 440 * Math.pow(2, (n.note - 69) / 12);
        const amp = Math.min(0.16, (n.vel / 127) * 0.13);

        // Warm Rhodes / Vinyl Electric Piano dual-oscillator voice
        const osc1 = this.ctx.createOscillator();
        const osc2 = this.ctx.createOscillator();
        const noteGain = this.ctx.createGain();

        osc1.type = "triangle";
        osc1.frequency.setValueAtTime(freq, t0);

        osc2.type = "sine";
        osc2.frequency.setValueAtTime(freq * 2, t0); // Gentle bell overtone
        osc2.detune.setValueAtTime(3.5, t0);       // Subtle analog tape chorus

        const overtoneGain = this.ctx.createGain();
        overtoneGain.gain.value = 0.22;

        noteGain.gain.setValueAtTime(0.0001, t0);
        noteGain.gain.linearRampToValueAtTime(amp, t0 + 0.022);
        noteGain.gain.exponentialRampToValueAtTime(Math.max(0.0008, amp * 0.45), t0 + n.duration * 0.65);
        noteGain.gain.exponentialRampToValueAtTime(0.0001, t1 + 0.18);

        osc1.connect(noteGain);
        osc2.connect(overtoneGain);
        overtoneGain.connect(noteGain);
        noteGain.connect(this.musicGain);

        osc1.start(t0);
        osc2.start(t0);
        osc1.stop(t1 + 0.2);
        osc2.stop(t1 + 0.2);
      }

      this.midiLoopTimer = setTimeout(playPass, this.midiSong.totalDuration * 1000);
    };

    playPass();
  }

  // Fallback warm record synth if "autumn voyage.mid" cannot be loaded over file://
  startFallbackTurntableLoop() {
    if (this.fallbackTimer || !this.ctx) return;

    const chords = [
      [174.61, 220.00, 261.63, 329.63],
      [164.81, 196.00, 246.94, 293.66],
      [146.83, 174.61, 220.00, 261.63],
      [196.00, 246.94, 293.66, 329.63]
    ];

    const stepTick = () => {
      if (!this.ctx || this.muted) return;
      const now = this.ctx.currentTime;
      const bar = Math.floor(this.fallbackStep / 4) % chords.length;
      const beat = this.fallbackStep % 4;

      if (beat === 0 || beat === 2) {
        chords[bar].forEach((freq, idx) => {
          const osc = this.ctx.createOscillator();
          const gain = this.ctx.createGain();
          osc.type = idx % 2 === 0 ? "triangle" : "sine";
          osc.frequency.setValueAtTime(freq, now);

          gain.gain.setValueAtTime(0.001, now);
          gain.gain.linearRampToValueAtTime(0.075, now + 0.05);
          gain.gain.exponentialRampToValueAtTime(0.0008, now + 1.35);

          osc.connect(gain);
          gain.connect(this.musicGain);
          osc.start(now);
          osc.stop(now + 1.4);
        });
      }
      this.fallbackStep++;
    };

    stepTick();
    this.fallbackTimer = setInterval(stepTick, 540);
  }

  // Mechanical SLR Aperture Dial Click
  playHoverTick() {
    this.init();
    if (!this.ctx || this.muted) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = "triangle";
    osc.frequency.setValueAtTime(1400, now);
    osc.frequency.exponentialRampToValueAtTime(420, now + 0.025);
    gain.gain.setValueAtTime(0.06, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.025);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.03);
  }

  // Authentic Mechanical SLR Shutter Slap + Film Advance + Xenon Flash
  playShutterSnap() {
    this.init();
    if (!this.ctx || this.muted) return;
    const now = this.ctx.currentTime;

    const buf = this.ctx.createBuffer(1, this.ctx.sampleRate * 0.14, this.ctx.sampleRate);
    const ch = buf.getChannelData(0);
    for (let i = 0; i < ch.length; i++) {
      const env = Math.exp(-i / (this.ctx.sampleRate * 0.028));
      ch[i] = (Math.random() * 2 - 1) * env;
    }
    const noise = this.ctx.createBufferSource();
    noise.buffer = buf;

    const filter = this.ctx.createBiquadFilter();
    filter.type = "bandpass";
    filter.frequency.setValueAtTime(2200, now);

    const nGain = this.ctx.createGain();
    nGain.gain.setValueAtTime(0.55, now);
    nGain.gain.exponentialRampToValueAtTime(0.01, now + 0.14);

    noise.connect(filter);
    filter.connect(nGain);
    nGain.connect(this.masterGain);
    noise.start(now);

    const flashOsc = this.ctx.createOscillator();
    const flashGain = this.ctx.createGain();
    flashOsc.type = "sine";
    flashOsc.frequency.setValueAtTime(3200, now + 0.01);
    flashOsc.frequency.exponentialRampToValueAtTime(980, now + 0.18);
    flashGain.gain.setValueAtTime(0.14, now + 0.01);
    flashGain.gain.exponentialRampToValueAtTime(0.001, now + 0.19);
    flashOsc.connect(flashGain);
    flashGain.connect(this.masterGain);
    flashOsc.start(now + 0.01);
    flashOsc.stop(now + 0.2);

    for (let k = 0; k < 4; k++) {
      const t = now + 0.22 + k * 0.032;
      const rOsc = this.ctx.createOscillator();
      const rGain = this.ctx.createGain();
      rOsc.type = "square";
      rOsc.frequency.setValueAtTime(900 + k * 140, t);
      rGain.gain.setValueAtTime(0.07, t);
      rGain.gain.exponentialRampToValueAtTime(0.001, t + 0.022);
      rOsc.connect(rGain);
      rGain.connect(this.masterGain);
      rOsc.start(t);
      rOsc.stop(t + 0.025);
    }
  }

  // Wrong answer mechanical shutter lock buzz
  playErrorBuzz() {
    this.init();
    if (!this.ctx || this.muted) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = "sawtooth";
    osc.frequency.setValueAtTime(145, now);
    osc.frequency.linearRampToValueAtTime(92, now + 0.24);
    gain.gain.setValueAtTime(0.22, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.26);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.27);
  }

  // Developer tray liquid slosh Foley
  playTraySlosh(intensity = 0.5) {
    this.init();
    if (!this.ctx || this.muted) return;
    const now = this.ctx.currentTime;
    if (now - this.lastSloshTime < 0.16) return;
    this.lastSloshTime = now;

    const dur = 0.18;
    const buf = this.ctx.createBuffer(1, this.ctx.sampleRate * dur, this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < data.length; i++) {
      const env = Math.sin((i / data.length) * Math.PI);
      data[i] = (Math.random() * 2 - 1) * env;
    }

    const src = this.ctx.createBufferSource();
    src.buffer = buf;

    const filter = this.ctx.createBiquadFilter();
    filter.type = "bandpass";
    filter.frequency.setValueAtTime(420 + intensity * 550, now);
    filter.Q.value = 3.2;

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.08 + intensity * 0.12, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + dur);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);
    src.start(now);
  }

  // Rarity-scaled harmonic reveal fanfare
  playRevealFanfare(rarityLevel = 1) {
    this.init();
    if (!this.ctx || this.muted) return;
    const now = this.ctx.currentTime;

    const baseArp = [523.25, 659.25, 783.99, 1046.50];
    const epicArp = [523.25, 659.25, 783.99, 987.77, 1174.66, 1567.98];
    const notes = rarityLevel >= 4 ? epicArp : baseArp;

    notes.forEach((freq, idx) => {
      const t = now + idx * 0.075;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = rarityLevel >= 5 ? "triangle" : "sine";
      osc.frequency.setValueAtTime(freq, t);

      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(0.14, t + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0008, t + 0.75);

      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start(t);
      osc.stop(t + 0.78);
    });
  }
}
