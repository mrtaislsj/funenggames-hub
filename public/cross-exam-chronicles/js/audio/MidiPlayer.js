// Cross-Exam Chronicles — 16-Bit Web Audio SMF MIDI Player for tiptoe.mid
// Plays assets/audio/tiptoe.mid throughout the game in a seamless loop at 30% volume.
import { TIPTOE_MID_BASE64 } from "./TiptoeData.js";

function base64ToArrayBuffer(b64) {
  const bin = atob(b64);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return bytes.buffer;
}

function midiNoteToFreq(note) {
  return 440 * Math.pow(2, (note - 69) / 12);
}

// Parse Standard MIDI File (Format 0/1) into sorted timed note events
function parseMidi(buffer) {
  const view = new DataView(buffer);
  let pos = 0;
  const readStr = (n) => {
    let s = "";
    for (let i = 0; i < n; i++) s += String.fromCharCode(view.getUint8(pos++));
    return s;
  };
  const readU32 = () => { const v = view.getUint32(pos); pos += 4; return v; };
  const readU16 = () => { const v = view.getUint16(pos); pos += 2; return v; };

  if (readStr(4) !== "MThd") throw new Error("Invalid MIDI header");
  const headerLen = readU32();
  const format = readU16();
  const numTracks = readU16();
  const division = readU16();
  pos = 8 + headerLen;

  const tempoEvents = []; // { tick, usPerQuarter }
  const rawNotes = []; // { startTick, endTick, channel, program, note, velocity }

  for (let t = 0; t < numTracks; t++) {
    if (pos + 8 > buffer.byteLength) break;
    const chunkId = readStr(4);
    const chunkLen = readU32();
    const trackEnd = pos + chunkLen;
    if (chunkId !== "MTrk") {
      pos = trackEnd;
      continue;
    }

    let tick = 0;
    let runningStatus = 0;
    const channelPrograms = new Int16Array(16).fill(0);
    const activeNotes = new Map(); // `${ch}:${note}` -> { startTick, velocity, program }

    const readVLQ = () => {
      let val = 0;
      while (pos < trackEnd) {
        const b = view.getUint8(pos++);
        val = (val << 7) | (b & 0x7f);
        if ((b & 0x80) === 0) break;
      }
      return val;
    };

    while (pos < trackEnd) {
      tick += readVLQ();
      if (pos >= trackEnd) break;
      let status = view.getUint8(pos);
      if (status & 0x80) {
        runningStatus = status;
        pos++;
      } else {
        status = runningStatus;
      }

      if (status === 0xff) {
        const metaType = view.getUint8(pos++);
        const len = readVLQ();
        if (metaType === 0x51 && len === 3) {
          const us =
            (view.getUint8(pos) << 16) |
            (view.getUint8(pos + 1) << 8) |
            view.getUint8(pos + 2);
          tempoEvents.push({ tick, usPerQuarter: us });
        }
        pos += len;
      } else if (status === 0xf0 || status === 0xf7) {
        const len = readVLQ();
        pos += len;
      } else {
        const cmd = status & 0xf0;
        const ch = status & 0x0f;
        if (cmd === 0xc0) {
          channelPrograms[ch] = view.getUint8(pos++);
        } else if (cmd === 0xd0) {
          pos++;
        } else {
          const d1 = view.getUint8(pos++);
          const d2 = view.getUint8(pos++);
          const key = `${ch}:${d1}`;
          if (cmd === 0x90 && d2 > 0) {
            if (activeNotes.has(key)) {
              const prev = activeNotes.get(key);
              rawNotes.push({
                startTick: prev.startTick,
                endTick: Math.max(prev.startTick + 1, tick),
                channel: ch,
                program: prev.program,
                note: d1,
                velocity: prev.velocity
              });
            }
            activeNotes.set(key, { startTick: tick, velocity: d2, program: channelPrograms[ch] });
          } else if (cmd === 0x80 || (cmd === 0x90 && d2 === 0)) {
            if (activeNotes.has(key)) {
              const prev = activeNotes.get(key);
              rawNotes.push({
                startTick: prev.startTick,
                endTick: Math.max(prev.startTick + 1, tick),
                channel: ch,
                program: prev.program,
                note: d1,
                velocity: prev.velocity
              });
              activeNotes.delete(key);
            }
          }
        }
      }
    }

    // Flush hanging notes
    for (const [key, prev] of activeNotes.entries()) {
      const [chStr, noteStr] = key.split(":");
      rawNotes.push({
        startTick: prev.startTick,
        endTick: prev.startTick + division,
        channel: Number(chStr),
        program: prev.program,
        note: Number(noteStr),
        velocity: prev.velocity
      });
    }

    pos = trackEnd;
  }

  // Build tempo map to convert ticks -> seconds
  tempoEvents.sort((a, b) => a.tick - b.tick);
  if (tempoEvents.length === 0 || tempoEvents[0].tick > 0) {
    tempoEvents.unshift({ tick: 0, usPerQuarter: 500000 });
  }

  const tempoSegments = [];
  let accSec = 0;
  for (let i = 0; i < tempoEvents.length; i++) {
    const cur = tempoEvents[i];
    if (i > 0) {
      const prev = tempoEvents[i - 1];
      accSec += ((cur.tick - prev.tick) / division) * (prev.usPerQuarter / 1e6);
    }
    tempoSegments.push({ tick: cur.tick, time: accSec, secPerTick: (cur.usPerQuarter / 1e6) / division });
  }

  const tickToSec = (t) => {
    let seg = tempoSegments[0];
    for (let i = 1; i < tempoSegments.length; i++) {
      if (tempoSegments[i].tick <= t) seg = tempoSegments[i];
      else break;
    }
    return seg.time + (t - seg.tick) * seg.secPerTick;
  };

  let maxTime = 0;
  const events = rawNotes
    .map((n) => {
      const startTime = tickToSec(n.startTick);
      const endTime = tickToSec(n.endTick);
      const duration = Math.max(0.05, Math.min(endTime - startTime, 3.2));
      if (startTime + duration > maxTime) maxTime = startTime + duration;
      return {
        startTime,
        duration,
        channel: n.channel,
        program: n.program,
        note: n.note,
        velocity: n.velocity / 127
      };
    })
    .sort((a, b) => a.startTime - b.startTime);

  return { format, events, duration: maxTime + 0.35 };
}

export class MidiPlayer {
  constructor() {
    this.ctx = null;
    this.masterGain = null;
    this.filterNode = null;
    this.noiseBuffer = null;
    this.midi = null;
    this.isPlaying = false;
    this.isMuted = false;
    this.volume = 0.30; // Exact 30% default volume as requested!
    this.schedulerId = null;
    this.songStartTime = 0;
    this.eventCursor = 0;
    this.mistrialFilterActive = false;
    this.rsPlayer = null;
  }

  async _getSuitePlayer() {
    if (this.rsPlayer) return this.rsPlayer;
    try {
      const p =
        typeof window.ensureRuneScapeMidiPlayer === "function"
          ? await window.ensureRuneScapeMidiPlayer()
          : window.FunEngMidiPlayer ||
            (await import("/hub/rs-midi-player.js?v=1").then((m) => m.getRuneScapeMidiPlayer()));
      this.rsPlayer = p || null;
      return this.rsPlayer;
    } catch {
      return null;
    }
  }

  async init(audioCtx) {
    this.ctx = audioCtx;
    this.filterNode = this.ctx.createBiquadFilter();
    this.filterNode.type = "lowpass";
    this.filterNode.frequency.value = 14000;

    this.masterGain = this.ctx.createGain();
    this.masterGain.gain.value = this.isMuted ? 0 : this.volume;

    this.filterNode.connect(this.masterGain);
    this.masterGain.connect(this.ctx.destination);

    // Pre-generate 16-bit percussion noise buffer
    const sr = this.ctx.sampleRate;
    this.noiseBuffer = this.ctx.createBuffer(1, sr * 0.4, sr);
    const data = this.noiseBuffer.getChannelData(0);
    for (let i = 0; i < data.length; i++) {
      data[i] = (Math.random() * 2 - 1);
    }

    await this._getSuitePlayer();
    await this.loadTrack();
  }

  async loadTrack() {
    if (this.midi) return;
    let buffer = null;
    try {
      const resp = await fetch("./assets/audio/tiptoe.mid");
      if (resp.ok) {
        buffer = await resp.arrayBuffer();
      }
    } catch {
      // Fallback to embedded binary (e.g. file:// protocol)
    }
    if (!buffer) {
      buffer = base64ToArrayBuffer(TIPTOE_MID_BASE64);
    }
    this._rawBuffer = buffer;
    this.midi = parseMidi(buffer);
  }

  setVolume(vol) {
    this.volume = Math.max(0, Math.min(1, vol));
    if (this.rsPlayer) {
      this.rsPlayer.setVolume(this.volume, { persist: false });
    }
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(this.isMuted ? 0 : this.volume, this.ctx.currentTime, 0.04);
    }
  }

  toggleMute() {
    this.isMuted = !this.isMuted;
    if (this.rsPlayer) {
      this.rsPlayer.setMuted(this.isMuted, { persist: false });
    }
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(this.isMuted ? 0 : this.volume, this.ctx.currentTime, 0.04);
    }
    return this.isMuted;
  }

  setMistrialFilter(active) {
    this.mistrialFilterActive = active;
    if (this.rsPlayer) {
      this.rsPlayer.setFilter(active ? 950 : 22000, 0.25);
    }
    if (this.filterNode && this.ctx) {
      this.filterNode.frequency.setTargetAtTime(active ? 950 : 14000, this.ctx.currentTime, 0.25);
    }
  }

  start() {
    if (this.isPlaying) return;
    if (this.rsPlayer && this._rawBuffer) {
      this.isPlaying = true;
      void this.rsPlayer.playBuffer(this._rawBuffer.slice(0), {
        url: "./assets/audio/tiptoe.mid",
        fileName: "tiptoe.mid",
        volume: this.volume,
        loop: true,
        muted: this.isMuted,
        sourceTag: "game-bgm",
        autoplay: true
      }).then((ok) => {
        if (ok) {
          this.rsPlayer.setFilter(this.mistrialFilterActive ? 950 : 22000, 0.25);
        }
      });
      return;
    }
    if (!this.ctx || !this.midi) return;
    if (this.ctx.state === "suspended") {
      this.ctx.resume();
    }
    this.isPlaying = true;
    this.songStartTime = this.ctx.currentTime + 0.06;
    this.eventCursor = 0;

    this.schedulerId = setInterval(() => this._scheduleAhead(), 45);
  }

  stop() {
    this.isPlaying = false;
    if (this.rsPlayer && this.rsPlayer.sourceTag === "game-bgm") {
      this.rsPlayer.pause();
    }
    if (this.schedulerId) {
      clearInterval(this.schedulerId);
      this.schedulerId = null;
    }
  }

  _scheduleAhead() {
    if (!this.isPlaying || !this.midi) return;
    const lookahead = 0.18;
    const now = this.ctx.currentTime;
    const songPos = now - this.songStartTime;

    // Loop seamlessly when reaching the end of tiptoe.mid
    if (songPos >= this.midi.duration) {
      this.songStartTime += this.midi.duration;
      this.eventCursor = 0;
    }

    const horizon = (now - this.songStartTime) + lookahead;
    const events = this.midi.events;

    while (this.eventCursor < events.length && events[this.eventCursor].startTime <= horizon) {
      const ev = events[this.eventCursor++];
      const playAt = this.songStartTime + ev.startTime;
      if (playAt >= now - 0.05) {
        this._triggerNote(ev, Math.max(now, playAt));
      }
    }
  }

  _triggerNote(ev, time) {
    const dest = this.filterNode;
    if (ev.channel === 9) {
      this._triggerDrum(ev.note, ev.velocity, time, dest);
      return;
    }

    const freq = midiNoteToFreq(ev.note);
    const prog = ev.program;
    const vel = ev.velocity * 0.22; // Balanced polyphonic headroom so 30% master feels lush & clear
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    const noteFilter = this.ctx.createBiquadFilter();

    let attack = 0.01;
    let decay = Math.min(ev.duration, 0.35);
    let sustain = 0.45;
    let release = 0.08;
    let level = vel;

    if (prog === 45 || prog === 46) {
      // Pizzicato / Harp: crisp 16-bit pluck
      osc.type = "triangle";
      noteFilter.type = "lowpass";
      noteFilter.frequency.setValueAtTime(freq * 4.5, time);
      noteFilter.frequency.exponentialRampToValueAtTime(Math.max(220, freq * 1.2), time + 0.2);
      attack = 0.005;
      decay = 0.18;
      sustain = 0.05;
      release = 0.06;
      level = vel * 1.15;
    } else if (prog === 32 || prog === 47) {
      // Acoustic Bass / Timpani
      osc.type = "triangle";
      noteFilter.type = "lowpass";
      noteFilter.frequency.setValueAtTime(480, time);
      attack = 0.008;
      decay = 0.28;
      sustain = 0.25;
      release = 0.09;
      level = vel * 1.35;
    } else if (prog === 78) {
      // Whistle: playful 16-bit sine lead
      osc.type = "sine";
      noteFilter.type = "lowpass";
      noteFilter.frequency.setValueAtTime(6000, time);
      attack = 0.025;
      decay = 0.1;
      sustain = 0.72;
      release = 0.08;
      level = vel * 0.85;
    } else if (prog === 98) {
      // Crystal: bright chime
      osc.type = "sine";
      noteFilter.type = "highpass";
      noteFilter.frequency.setValueAtTime(300, time);
      attack = 0.005;
      decay = 0.25;
      sustain = 0.18;
      release = 0.12;
      level = vel * 0.65;
    } else if (prog === 60) {
      // French Horns: warm 16-bit brass
      osc.type = "sawtooth";
      noteFilter.type = "lowpass";
      noteFilter.frequency.setValueAtTime(1100, time);
      attack = 0.035;
      decay = 0.18;
      sustain = 0.55;
      release = 0.1;
      level = vel * 0.55;
    } else if (prog === 49) {
      // Slow Strings: warm mellow pad
      osc.type = "sawtooth";
      noteFilter.type = "lowpass";
      noteFilter.frequency.setValueAtTime(900, time);
      attack = 0.09;
      decay = 0.2;
      sustain = 0.5;
      release = 0.2;
      level = vel * 0.42;
    } else if (prog === 12 || prog === 115) {
      // Marimba / Woodblock: woody percussive mallet
      osc.type = "sine";
      noteFilter.type = "bandpass";
      noteFilter.frequency.setValueAtTime(freq, time);
      noteFilter.Q.value = prog === 115 ? 4.0 : 1.5;
      attack = 0.003;
      decay = prog === 115 ? 0.07 : 0.16;
      sustain = 0.02;
      release = 0.04;
      level = vel * 1.1;
    } else if (prog === 71) {
      // Clarinet: warm square
      osc.type = "square";
      noteFilter.type = "lowpass";
      noteFilter.frequency.setValueAtTime(1350, time);
      attack = 0.02;
      decay = 0.15;
      sustain = 0.55;
      release = 0.08;
      level = vel * 0.45;
    } else {
      osc.type = "triangle";
      noteFilter.type = "lowpass";
      noteFilter.frequency.setValueAtTime(2400, time);
    }

    osc.frequency.setValueAtTime(freq, time);

    const end = time + Math.min(ev.duration, 1.8);
    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.linearRampToValueAtTime(level, time + attack);
    gain.gain.exponentialRampToValueAtTime(Math.max(0.0001, level * sustain), time + attack + decay);
    gain.gain.setValueAtTime(Math.max(0.0001, level * sustain), Math.max(time + attack + decay, end));
    gain.gain.exponentialRampToValueAtTime(0.0001, Math.max(time + attack + decay, end) + release);

    osc.connect(noteFilter);
    noteFilter.connect(gain);
    gain.connect(dest);

    osc.start(time);
    osc.stop(Math.max(time + attack + decay, end) + release + 0.02);
  }

  _triggerDrum(note, vel, time, dest) {
    const v = vel * 0.18;
    if (note === 35 || note === 36) {
      // Kick
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(130, time);
      osc.frequency.exponentialRampToValueAtTime(42, time + 0.09);
      g.gain.setValueAtTime(v * 1.4, time);
      g.gain.exponentialRampToValueAtTime(0.0001, time + 0.12);
      osc.connect(g);
      g.connect(dest);
      osc.start(time);
      osc.stop(time + 0.13);
    } else if (note === 38 || note === 40) {
      // Snare
      const src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      const filt = this.ctx.createBiquadFilter();
      filt.type = "bandpass";
      filt.frequency.value = 1800;
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(v * 0.9, time);
      g.gain.exponentialRampToValueAtTime(0.0001, time + 0.11);
      src.connect(filt);
      filt.connect(g);
      g.connect(dest);
      src.start(time);
      src.stop(time + 0.12);
    } else {
      // Hi-hat / Cymbal / Rim
      const src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      const filt = this.ctx.createBiquadFilter();
      filt.type = "highpass";
      filt.frequency.value = 5500;
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(v * 0.45, time);
      g.gain.exponentialRampToValueAtTime(0.0001, time + 0.06);
      src.connect(filt);
      filt.connect(g);
      g.connect(dest);
      src.start(time);
      src.stop(time + 0.07);
    }
  }
}
