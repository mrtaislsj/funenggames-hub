/* ==========================================================================
   js/audio-engine.js — Zero-dependency SMF parser + Web Audio synth + SFX
   --------------------------------------------------------------------------
   • Parses Standard MIDI Files (format 0 & 1) incl. RIFF/RMID wrappers
     ("attack 1.mid" is an RMID file) with full tempo-map support.
   • Look-ahead scheduler plays GM-ish retro synth voices + synthesized drums.
   • musicGain bus locked to 0.25 (25% volume). Tracks crossfade ~250 ms.
       cursed.mid  → MC question waves
       attack 1.mid → boss battles
   • Separate SFX bus for retro combat foley (all synthesized, offline-safe).
   • Loads local assets/audio/*.mid via fetch, falls back to the Base64 copies
     in assets/audio/midi-data.js so music still plays from file://.
   ========================================================================== */
(function (root) {
  "use strict";
  const G = (root.Gielinor = root.Gielinor || {});

  const MUSIC_VOLUME = 0.25; // locked: 25% background music
  const SFX_VOLUME = 0.7;
  const CROSSFADE = 0.25;

  const TRACKS = {
    cursed: { url: "assets/audio/cursed.mid", b64: "cursed", name: "Cursed" },
    attack: { url: "assets/audio/attack 1.mid", b64: "attack", name: "Attack 1" }
  };

  /* ====================================================================== *
   *  1. STANDARD MIDI FILE PARSER
   * ====================================================================== */
  function parseMidi(buffer) {
    let bytes = new Uint8Array(buffer);
    // RIFF RMID wrapper → locate the embedded MThd chunk
    if (bytes[0] === 0x52 && bytes[1] === 0x49 && bytes[2] === 0x46 && bytes[3] === 0x46) {
      for (let i = 12; i < bytes.length - 4; i++) {
        if (bytes[i] === 0x4d && bytes[i + 1] === 0x54 && bytes[i + 2] === 0x68 && bytes[i + 3] === 0x64) {
          bytes = bytes.subarray(i);
          break;
        }
      }
    }
    const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    const str4 = (o) => String.fromCharCode(bytes[o], bytes[o + 1], bytes[o + 2], bytes[o + 3]);
    if (str4(0) !== "MThd") throw new Error("Not a MIDI file");
    const hdrLen = dv.getUint32(4);
    const format = dv.getUint16(8);
    const nTracks = dv.getUint16(10);
    const division = dv.getUint16(12);
    if (division & 0x8000) throw new Error("SMPTE timing not supported");
    let p = 8 + hdrLen;

    const raw = []; // {tick, type, ...}
    for (let t = 0; t < nTracks && p < bytes.length; t++) {
      // skip unknown chunks
      while (p < bytes.length && str4(p) !== "MTrk") p += 8 + dv.getUint32(p + 4);
      if (p >= bytes.length) break;
      const len = dv.getUint32(p + 4);
      let q = p + 8;
      const end = q + len;
      p = end;
      let tick = 0;
      let status = 0;
      const vlq = () => {
        let v = 0;
        let b;
        do {
          b = bytes[q++];
          v = (v << 7) | (b & 0x7f);
        } while (b & 0x80 && q < end);
        return v;
      };
      while (q < end) {
        tick += vlq();
        let b = bytes[q];
        if (b & 0x80) {
          status = b;
          q++;
        }
        if (status === 0xff) {
          const type = bytes[q++];
          const l = vlq();
          if (type === 0x51 && l === 3) {
            raw.push({ tick, kind: "tempo", uspq: (bytes[q] << 16) | (bytes[q + 1] << 8) | bytes[q + 2], track: t });
          }
          q += l;
          if (type === 0x2f) break;
          continue;
        }
        if (status === 0xf0 || status === 0xf7) {
          q += vlq();
          continue;
        }
        const hi = status & 0xf0;
        const ch = status & 0x0f;
        const d1 = bytes[q++];
        if (hi === 0xc0 || hi === 0xd0) {
          if (hi === 0xc0) raw.push({ tick, kind: "program", ch, program: d1, track: t });
          continue;
        }
        const d2 = bytes[q++];
        if (hi === 0x90 && d2 > 0) raw.push({ tick, kind: "on", ch, note: d1, vel: d2, track: t });
        else if (hi === 0x80 || (hi === 0x90 && d2 === 0)) raw.push({ tick, kind: "off", ch, note: d1, track: t });
        else if (hi === 0xb0) raw.push({ tick, kind: "cc", ch, cc: d1, val: d2, track: t });
        else if (hi === 0xe0) raw.push({ tick, kind: "bend", ch, val: ((d2 << 7) | d1) - 8192, track: t });
      }
    }

    // stable sort by tick (tempo before notes at same tick)
    const order = { tempo: 0, program: 1, cc: 2, bend: 3, off: 4, on: 5 };
    raw.forEach((e, i) => (e.i = i));
    raw.sort((a, b) => a.tick - b.tick || order[a.kind] - order[b.kind] || a.i - b.i);

    // tick → seconds via tempo map
    let uspq = 500000;
    let lastTick = 0;
    let lastSec = 0;
    const toSec = (tick) => lastSec + ((tick - lastTick) * uspq) / 1e6 / division;

    const chState = [];
    for (let c = 0; c < 16; c++) chState.push({ program: 0, vol: 100 / 127, expr: 1, pan: 0 });
    const open = {}; // key ch:note → stack of note objects
    const notes = [];
    for (const e of raw) {
      const sec = toSec(e.tick);
      if (e.kind === "tempo") {
        lastSec = sec;
        lastTick = e.tick;
        uspq = e.uspq;
        continue;
      }
      const cs = chState[e.ch];
      if (e.kind === "program") cs.program = e.program;
      else if (e.kind === "cc") {
        if (e.cc === 7) cs.vol = e.val / 127;
        else if (e.cc === 11) cs.expr = e.val / 127;
        else if (e.cc === 10) cs.pan = (e.val - 64) / 64;
      } else if (e.kind === "on") {
        const n = { t: sec, d: 0, ch: e.ch, note: e.note, vel: e.vel / 127, program: cs.program, vol: cs.vol * cs.expr, pan: cs.pan };
        const k = e.ch * 128 + e.note;
        (open[k] = open[k] || []).push(n);
        notes.push(n);
      } else if (e.kind === "off") {
        const k = e.ch * 128 + e.note;
        const st = open[k];
        if (st && st.length) {
          const n = st.shift();
          n.d = Math.max(0.03, sec - n.t);
        }
      }
    }
    let duration = 0;
    for (const n of notes) {
      if (!n.d) n.d = 0.4;
      duration = Math.max(duration, n.t + n.d);
    }
    notes.sort((a, b) => a.t - b.t);
    return { format, division, notes, duration };
  }

  /* ====================================================================== *
   *  2. INSTRUMENT PATCHES (GM program → retro synth recipe)
   * ====================================================================== */
  function patchFor(program, ch) {
    if (ch === 9) return { drum: true };
    const fam = Math.floor(program / 8);
    // defaults
    const P = { wave: "triangle", a: 0.005, d: 0.25, s: 0.5, r: 0.18, gain: 0.5, cutoff: 0, q: 0.7, detune: 0, vib: 0, layer: null, pitchDrop: 0 };
    switch (fam) {
      case 0: // piano
        return Object.assign(P, { wave: "triangle", a: 0.003, d: 0.6, s: 0.25, r: 0.25, gain: 0.55, layer: { wave: "sine", mult: 2, gain: 0.18 } });
      case 1: // chromatic perc (celesta, glock, music box, vibraphone, marimba, xylo, bells, dulcimer)
        if (program === 14) return Object.assign(P, { wave: "sine", a: 0.002, d: 1.6, s: 0.0, r: 0.8, gain: 0.5, layer: { wave: "sine", mult: 2.76, gain: 0.25 } });
        return Object.assign(P, { wave: "sine", a: 0.002, d: 0.7, s: 0.05, r: 0.35, gain: 0.55, layer: { wave: "sine", mult: 4, gain: 0.12 } });
      case 2: // organ
        return Object.assign(P, { wave: "square", a: 0.02, d: 0.1, s: 0.85, r: 0.12, gain: 0.22, cutoff: 2200 });
      case 3: // guitar
        return Object.assign(P, { wave: "sawtooth", a: 0.003, d: 0.5, s: 0.2, r: 0.2, gain: 0.3, cutoff: 1800 });
      case 4: // bass
        return Object.assign(P, { wave: "sawtooth", a: 0.004, d: 0.3, s: 0.6, r: 0.1, gain: 0.45, cutoff: 700, q: 2, layer: { wave: "sine", mult: 1, gain: 0.5 } });
      case 5: // strings / orchestral
        if (program === 45) return Object.assign(P, { wave: "triangle", a: 0.002, d: 0.22, s: 0.0, r: 0.12, gain: 0.55, cutoff: 2500 }); // pizzicato
        if (program === 46) return Object.assign(P, { wave: "triangle", a: 0.002, d: 0.9, s: 0.0, r: 0.5, gain: 0.5, layer: { wave: "sine", mult: 2, gain: 0.2 } }); // harp
        if (program === 47) return Object.assign(P, { wave: "sine", a: 0.002, d: 0.5, s: 0.0, r: 0.3, gain: 0.9, pitchDrop: 0.25, layer: { noise: true, gain: 0.15, cutoff: 500 } }); // timpani
        return Object.assign(P, { wave: "sawtooth", a: 0.12, d: 0.3, s: 0.8, r: 0.35, gain: 0.22, cutoff: 2400, vib: 4, detune: 7 });
      case 6: // ensemble / choir
        if (program >= 52 && program <= 54) return Object.assign(P, { wave: "triangle", a: 0.15, d: 0.2, s: 0.85, r: 0.4, gain: 0.4, vib: 5, layer: { wave: "sine", mult: 2, gain: 0.15 } });
        if (program === 55) return Object.assign(P, { wave: "sawtooth", a: 0.002, d: 0.6, s: 0.0, r: 0.4, gain: 0.3, cutoff: 1500 }); // orchestra hit
        return Object.assign(P, { wave: "sawtooth", a: 0.18, d: 0.3, s: 0.85, r: 0.5, gain: 0.2, cutoff: 2000, detune: 9 });
      case 7: // brass
        return Object.assign(P, { wave: "sawtooth", a: 0.03, d: 0.25, s: 0.7, r: 0.15, gain: 0.26, cutoff: 1600, q: 1.5, filterEnv: true });
      case 8: // reed
        return Object.assign(P, { wave: "square", a: 0.03, d: 0.2, s: 0.75, r: 0.12, gain: 0.2, cutoff: 1800, vib: 4 });
      case 9: // pipe / flute
        return Object.assign(P, { wave: "sine", a: 0.05, d: 0.2, s: 0.8, r: 0.15, gain: 0.5, vib: 5, layer: { wave: "triangle", mult: 1, gain: 0.2 } });
      case 10: // synth lead
        return Object.assign(P, { wave: program % 2 ? "sawtooth" : "square", a: 0.01, d: 0.2, s: 0.7, r: 0.15, gain: 0.2, cutoff: 3000 });
      case 11: // synth pad
        return Object.assign(P, { wave: "sawtooth", a: 0.3, d: 0.4, s: 0.8, r: 0.7, gain: 0.18, cutoff: 1400, detune: 10 });
      case 12: // synth fx
        return Object.assign(P, { wave: "sine", a: 0.01, d: 1.0, s: 0.3, r: 0.8, gain: 0.4, layer: { wave: "triangle", mult: 3, gain: 0.15 } });
      case 13: // ethnic
        return Object.assign(P, { wave: "triangle", a: 0.004, d: 0.4, s: 0.2, r: 0.2, gain: 0.45 });
      case 14: // percussive (taiko, melodic tom, synth drum, reverse cymbal)
        if (program === 119) return Object.assign(P, { noiseOnly: true, a: 0.6, d: 0.1, s: 0.6, r: 0.1, gain: 0.25, cutoff: 6000 });
        return Object.assign(P, { wave: "sine", a: 0.002, d: 0.35, s: 0.0, r: 0.2, gain: 0.8, pitchDrop: 0.4, layer: { noise: true, gain: 0.18, cutoff: 900 } });
      default: // sfx
        return Object.assign(P, { noiseOnly: true, a: 0.05, d: 0.4, s: 0.2, r: 0.3, gain: 0.2, cutoff: 3000 });
    }
  }

  const mtof = (n) => 440 * Math.pow(2, (n - 69) / 12);

  /* ====================================================================== *
   *  3. AUDIO ENGINE
   * ====================================================================== */
  class AudioEngine {
    constructor() {
      this.ctx = null;
      this.ready = false;
      this.muted = false;
      this.musicEnabled = true;
      this.songs = {};
      this.current = null; // { key, song, gain, startAt, idx, voices:Set }
      this.pending = null;
      this.scheduler = null;
      this.loadPromise = null;
      try {
        this.muted = root.localStorage && localStorage.getItem("gielinor_gauntlet_muted") === "1";
      } catch (e) {}
    }

    /* ------------------------------ setup ------------------------------ */
    unlock() {
      if (!this.ctx) {
        const AC = root.AudioContext || root.webkitAudioContext;
        if (!AC) return;
        this.ctx = new AC();
        const c = this.ctx;
        this.master = c.createGain();
        this.master.gain.value = this.muted ? 0 : 1;
        this.comp = c.createDynamicsCompressor();
        this.comp.threshold.value = -14;
        this.comp.knee.value = 12;
        this.comp.ratio.value = 4;
        this.comp.attack.value = 0.004;
        this.comp.release.value = 0.2;
        this.master.connect(this.comp);
        this.comp.connect(c.destination);

        this.musicGain = c.createGain();
        this.musicGain.gain.value = MUSIC_VOLUME; // locked 25%
        this.musicGain.connect(this.master);

        this.sfxGain = c.createGain();
        this.sfxGain.gain.value = SFX_VOLUME;
        this.sfxGain.connect(this.master);

        // shared noise buffer
        const len = c.sampleRate * 2;
        this.noiseBuf = c.createBuffer(1, len, c.sampleRate);
        const d = this.noiseBuf.getChannelData(0);
        for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;

        this.ready = true;
        this.loadAll();
        document.addEventListener("visibilitychange", () => this.tick());
      }
      if (this.ctx.state === "suspended") this.ctx.resume();
    }

    async loadTrack(key) {
      if (this.songs[key]) return this.songs[key];
      const t = TRACKS[key];
      let buf = null;
      if (location.protocol !== "file:") {
        try {
          const res = await fetch(encodeURI(t.url));
          if (res.ok) buf = await res.arrayBuffer();
        } catch (e) {
          buf = null;
        }
      }
      if (!buf && G.MIDI_DATA && G.MIDI_DATA[t.b64]) {
        const bin = atob(G.MIDI_DATA[t.b64]);
        const u8 = new Uint8Array(bin.length);
        for (let i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i);
        buf = u8.buffer;
      }
      if (!buf) throw new Error("Could not load " + t.url);
      const song = parseMidi(buf);
      song.notes.forEach((n) => (n.patch = patchFor(n.program, n.ch)));
      this.songs[key] = song;
      return song;
    }

    loadAll() {
      if (!this.loadPromise) {
        this._registerSuiteTracks();
        this.loadPromise = Promise.all(Object.keys(TRACKS).map((k) => this.loadTrack(k).catch((e) => console.warn("[audio]", e))));
      }
      return this.loadPromise;
    }

    _getSuitePlayer() {
      if (this.rsPlayer) return Promise.resolve(this.rsPlayer);
      if (typeof root.ensureRuneScapeMidiPlayer === "function") {
        return root.ensureRuneScapeMidiPlayer().then((p) => {
          this.rsPlayer = p || null;
          return this.rsPlayer;
        });
      }
      if (root.FunEngMidiPlayer) {
        this.rsPlayer = root.FunEngMidiPlayer;
        return Promise.resolve(this.rsPlayer);
      }
      return Promise.resolve(null);
    }

    _registerSuiteTracks() {
      void this._getSuitePlayer().then((player) => {
        if (!player) return;
        for (const k of Object.keys(TRACKS)) {
          const t = TRACKS[k];
          player.registerTrackOption({
            label: t.name,
            url: t.url,
            volume: MUSIC_VOLUME,
            loop: true,
            sourceTag: "game-bgm",
            b64Fallback: (G.MIDI_DATA && G.MIDI_DATA[t.b64]) || null
          });
        }
      });
    }

    setMuted(m) {
      this.muted = !!m;
      try {
        localStorage.setItem("gielinor_gauntlet_muted", this.muted ? "1" : "0");
      } catch (e) {}
      if (this.rsPlayer) {
        this.rsPlayer.setMuted(this.muted, { persist: false });
      }
      if (this.master) {
        const now = this.ctx.currentTime;
        this.master.gain.cancelScheduledValues(now);
        this.master.gain.setTargetAtTime(this.muted ? 0 : 1, now, 0.05);
      }
    }
    toggleMute() {
      this.setMuted(!this.muted);
      return this.muted;
    }

    /* ------------------------------ music ------------------------------ */
    /** Crossfade to a track: 'cursed' | 'attack' | null */
    async playMusic(key) {
      if (!this.ready) return;
      if (this.current && this.current.key === key) return;
      this.pending = key;

      const player = await this._getSuitePlayer();
      if (this.pending !== key) return;
      if (player) {
        if (!key) {
          player.pause();
          this.current = null;
          return;
        }
        const t = TRACKS[key];
        if (t) {
          const ok = await player.playUrl(t.url, {
            volume: MUSIC_VOLUME,
            loop: true,
            muted: this.muted,
            sourceTag: "game-bgm",
            label: t.name,
            fileName: t.url.split("/").pop(),
            b64Fallback: (G.MIDI_DATA && G.MIDI_DATA[t.b64]) || null,
            autoplay: true
          });
          if (this.pending !== key) return;
          if (ok) {
            this.current = { key, usingSuite: true };
            return;
          }
        }
      }

      if (key && !this.songs[key]) {
        try {
          await this.loadTrack(key);
        } catch (e) {
          console.warn("[audio] music unavailable", e);
          return;
        }
        if (this.pending !== key) return;
      }
      const c = this.ctx;
      const now = c.currentTime;
      // fade out old
      if (this.current) {
        const old = this.current;
        old.gain.gain.cancelScheduledValues(now);
        old.gain.gain.setValueAtTime(old.gain.gain.value, now);
        old.gain.gain.linearRampToValueAtTime(0, now + CROSSFADE);
        old.stopped = true;
        setTimeout(() => {
          old.voices.forEach((v) => {
            try {
              v.stop();
            } catch (e) {}
          });
          old.gain.disconnect();
        }, CROSSFADE * 1000 + 120);
      }
      this.current = null;
      if (!key) return;
      const g = c.createGain();
      g.gain.setValueAtTime(0, now);
      g.gain.linearRampToValueAtTime(1, now + CROSSFADE);
      g.connect(this.musicGain);
      this.current = { key, song: this.songs[key], gain: g, startAt: now + 0.08, idx: 0, voices: new Set(), stopped: false };
      if (!this.scheduler) this.scheduler = setInterval(() => this.tick(), 60);
      this.tick();
    }

    tick() {
      const cur = this.current;
      if (!cur || cur.stopped || !this.ctx) return;
      const c = this.ctx;
      const song = cur.song;
      const look = document.hidden ? 1.6 : 0.4;
      const horizon = c.currentTime + look;
      let guard = 0;
      while (guard++ < 600) {
        if (cur.idx >= song.notes.length) {
          // loop: next pass starts after the song ends (+ short breath)
          cur.startAt += song.duration + 0.6;
          cur.idx = 0;
          if (cur.startAt > horizon) break;
        }
        const n = song.notes[cur.idx];
        const when = cur.startAt + n.t;
        if (when > horizon) break;
        cur.idx++;
        if (when < c.currentTime - 0.05) continue; // fell behind; skip
        this.playNote(cur, n, Math.max(when, c.currentTime));
      }
    }

    playNote(cur, n, when) {
      if (cur.voices.size > 56) return; // polyphony guard
      const c = this.ctx;
      const P = n.patch;
      const amp = n.vel * n.vel * n.vol * 0.16;
      if (amp < 0.002) return;
      const out = c.createGain();
      let dest = cur.gain;
      if (c.createStereoPanner && n.pan) {
        const pan = c.createStereoPanner();
        pan.pan.value = n.pan * 0.7;
        pan.connect(cur.gain);
        dest = pan;
      }
      out.connect(dest);
      const track = (node, stopAt) => {
        cur.voices.add(node);
        node.onended = () => {
          cur.voices.delete(node);
          try {
            node.disconnect();
          } catch (e) {}
        };
        node.stop(stopAt);
      };

      if (P.drum) {
        this.drum(n.note, amp * 1.6, when, out, track);
        return;
      }

      const dur = Math.min(n.d, 6);
      const A = P.a;
      const D = P.d;
      const S = P.s;
      const R = P.r;
      const peak = amp * P.gain * 2.2;
      const g = out.gain;
      g.setValueAtTime(0, when);
      g.linearRampToValueAtTime(peak, when + A);
      g.setTargetAtTime(peak * S, when + A, D / 3 + 0.001);
      const relAt = when + Math.max(dur, A + 0.02);
      g.setTargetAtTime(0, relAt, R / 3 + 0.001);
      const stopAt = relAt + R + 0.05;

      let target = out;
      if (P.cutoff) {
        const f = c.createBiquadFilter();
        f.type = "lowpass";
        f.Q.value = P.q;
        const fc = Math.min(12000, P.cutoff * (0.6 + n.vel * 0.8));
        if (P.filterEnv) {
          f.frequency.setValueAtTime(fc * 0.35, when);
          f.frequency.linearRampToValueAtTime(fc, when + 0.06);
          f.frequency.setTargetAtTime(fc * 0.7, when + 0.06, 0.2);
        } else f.frequency.value = fc;
        f.connect(out);
        target = f;
      }
      const freq = mtof(n.note);

      if (P.noiseOnly) {
        const src = c.createBufferSource();
        src.buffer = this.noiseBuf;
        src.connect(target);
        src.start(when, Math.random());
        track(src, stopAt);
        return;
      }

      const mk = (wave, mult, gainMul, det) => {
        const o = c.createOscillator();
        o.type = wave;
        o.frequency.setValueAtTime(freq * mult, when);
        if (P.pitchDrop) o.frequency.exponentialRampToValueAtTime(freq * mult * (1 - P.pitchDrop), when + 0.25);
        if (det) o.detune.value = det;
        let node = o;
        if (gainMul !== 1) {
          const gg = c.createGain();
          gg.gain.value = gainMul;
          o.connect(gg);
          node = gg;
        }
        node.connect(target);
        if (P.vib && dur > 0.25) {
          const lfo = c.createOscillator();
          const lg = c.createGain();
          lfo.frequency.value = P.vib + Math.random();
          lg.gain.setValueAtTime(0, when);
          lg.gain.linearRampToValueAtTime(freq * mult * 0.006, when + 0.3);
          lfo.connect(lg);
          lg.connect(o.frequency);
          lfo.start(when);
          track(lfo, stopAt);
        }
        o.start(when);
        track(o, stopAt);
      };
      mk(P.wave, 1, 1, 0);
      if (P.detune) mk(P.wave, 1, 0.6, P.detune);
      if (P.layer) {
        if (P.layer.noise) {
          const src = c.createBufferSource();
          src.buffer = this.noiseBuf;
          const f = c.createBiquadFilter();
          f.type = "lowpass";
          f.frequency.value = P.layer.cutoff || 1000;
          const gg = c.createGain();
          gg.gain.setValueAtTime(P.layer.gain, when);
          gg.gain.exponentialRampToValueAtTime(0.001, when + 0.15);
          src.connect(f);
          f.connect(gg);
          gg.connect(out);
          src.start(when, Math.random());
          track(src, when + 0.2);
        } else mk(P.layer.wave, P.layer.mult, P.layer.gain, 0);
      }
    }

    drum(note, amp, when, out, track) {
      const c = this.ctx;
      out.gain.value = 1;
      const noise = (dur, type, freq, q, gain, decay) => {
        const src = c.createBufferSource();
        src.buffer = this.noiseBuf;
        const f = c.createBiquadFilter();
        f.type = type;
        f.frequency.value = freq;
        f.Q.value = q || 0.7;
        const g = c.createGain();
        g.gain.setValueAtTime(gain, when);
        g.gain.exponentialRampToValueAtTime(0.0008, when + decay);
        src.connect(f);
        f.connect(g);
        g.connect(out);
        src.start(when, Math.random());
        track(src, when + dur);
      };
      const tone = (f0, f1, decay, gain, wave) => {
        const o = c.createOscillator();
        o.type = wave || "sine";
        o.frequency.setValueAtTime(f0, when);
        o.frequency.exponentialRampToValueAtTime(f1, when + decay * 0.8);
        const g = c.createGain();
        g.gain.setValueAtTime(gain, when);
        g.gain.exponentialRampToValueAtTime(0.0008, when + decay);
        o.connect(g);
        g.connect(out);
        o.start(when);
        track(o, when + decay + 0.02);
      };
      if (note === 35 || note === 36) {
        tone(150, 45, 0.32, amp * 1.6);
        noise(0.03, "lowpass", 1200, 0.7, amp * 0.4, 0.02);
      } else if (note === 38 || note === 40 || note === 37 || note === 39) {
        tone(240, 160, 0.12, amp * 0.7, "triangle");
        noise(0.22, "highpass", 1400, 0.7, amp * 0.9, 0.18);
      } else if (note === 42 || note === 44 || note === 46) {
        noise(note === 46 ? 0.3 : 0.08, "highpass", 7000, 0.7, amp * 0.45, note === 46 ? 0.25 : 0.05);
      } else if (note === 49 || note === 57 || note === 52 || note === 55 || note === 51 || note === 59 || note === 53) {
        noise(1.2, "highpass", 5000, 0.5, amp * 0.5, note === 51 || note === 59 ? 0.4 : 1.1);
      } else if (note >= 41 && note <= 50) {
        const f = 70 + (note - 41) * 18;
        tone(f * 1.6, f, 0.3, amp * 1.1);
      } else {
        noise(0.12, "bandpass", 2500 + (note % 12) * 300, 2, amp * 0.5, 0.1);
      }
    }

    /* ====================================================================
     *  4. SFX / FOLEY (procedural)
     * ==================================================================== */
    _env(node, when, a, peak, decay) {
      node.gain.setValueAtTime(0.0001, when);
      node.gain.linearRampToValueAtTime(peak, when + a);
      node.gain.exponentialRampToValueAtTime(0.0008, when + a + decay);
    }
    _osc(type, f0, f1, dur, peak, when, dest, a) {
      const c = this.ctx;
      const o = c.createOscillator();
      const g = c.createGain();
      o.type = type;
      o.frequency.setValueAtTime(f0, when);
      if (f1 && f1 !== f0) o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), when + dur);
      this._env(g, when, a || 0.005, peak, dur);
      o.connect(g);
      g.connect(dest || this.sfxGain);
      o.start(when);
      o.stop(when + dur + 0.05);
      return o;
    }
    _noise(type, f0, f1, dur, peak, when, q, dest, a) {
      const c = this.ctx;
      const src = c.createBufferSource();
      src.buffer = this.noiseBuf;
      const f = c.createBiquadFilter();
      f.type = type;
      f.Q.value = q || 0.8;
      f.frequency.setValueAtTime(f0, when);
      if (f1 && f1 !== f0) f.frequency.exponentialRampToValueAtTime(f1, when + dur);
      const g = c.createGain();
      this._env(g, when, a || 0.004, peak, dur);
      src.connect(f);
      f.connect(g);
      g.connect(dest || this.sfxGain);
      src.start(when, Math.random());
      src.stop(when + dur + 0.05);
    }

    sfx(name, opt) {
      if (!this.ready || !this.ctx) return;
      const t = this.ctx.currentTime + 0.01;
      opt = opt || {};
      const N = (...a) => this._noise(...a);
      const O = (...a) => this._osc(...a);
      switch (name) {
        case "click":
          O("square", 1200, 900, 0.04, 0.08, t);
          break;
        case "hover":
          O("sine", 900, 900, 0.03, 0.03, t);
          break;
        case "slash":
          N("bandpass", 3200, 700, 0.16, 0.5, t, 2.5);
          O("triangle", 220, 90, 0.1, 0.25, t + 0.03);
          break;
        case "punch":
          O("sine", 160, 60, 0.1, 0.5, t);
          N("lowpass", 900, 300, 0.06, 0.3, t);
          break;
        case "hit":
          O("sine", 140, 50, 0.14, 0.6, t);
          N("lowpass", 1400, 300, 0.08, 0.35, t);
          break;
        case "miss":
          N("highpass", 2500, 5000, 0.12, 0.18, t, 0.7);
          break;
        case "playerHit":
          O("square", 180, 70, 0.12, 0.22, t);
          N("lowpass", 800, 200, 0.12, 0.4, t);
          break;
        case "block":
          O("sine", 1300, 1300, 0.25, 0.18, t);
          O("sine", 1950, 1950, 0.22, 0.1, t);
          N("highpass", 4000, 4000, 0.05, 0.15, t);
          break;
        case "roar": {
          const d = opt.dur || 0.9;
          N("lowpass", 300, 1400, d * 0.5, 0.55, t, 1.2, null, 0.08);
          N("lowpass", 1400, 200, d * 0.6, 0.45, t + d * 0.45, 1.2);
          const o = this.ctx.createOscillator();
          const g = this.ctx.createGain();
          const lfo = this.ctx.createOscillator();
          const lg = this.ctx.createGain();
          o.type = "sawtooth";
          o.frequency.setValueAtTime(70, t);
          o.frequency.linearRampToValueAtTime(55, t + d);
          lfo.frequency.value = 23;
          lg.gain.value = 18;
          lfo.connect(lg);
          lg.connect(o.frequency);
          this._env(g, t, 0.1, 0.2, d);
          const f = this.ctx.createBiquadFilter();
          f.type = "lowpass";
          f.frequency.value = 600;
          o.connect(f);
          f.connect(g);
          g.connect(this.sfxGain);
          o.start(t);
          lfo.start(t);
          o.stop(t + d + 0.2);
          lfo.stop(t + d + 0.2);
          break;
        }
        case "fire":
          N("bandpass", 600, 2400, 0.7, 0.45, t, 0.6, null, 0.05);
          N("lowpass", 400, 150, 0.9, 0.35, t + 0.1, 0.8);
          break;
        case "ice":
          for (let i = 0; i < 6; i++) O("sine", 2000 + Math.random() * 2500, 1500, 0.08, 0.1, t + i * 0.05);
          N("highpass", 6000, 3000, 0.5, 0.2, t, 0.5);
          break;
        case "poison":
          for (let i = 0; i < 5; i++) O("sine", 300 + i * 60, 600 + i * 80, 0.09, 0.15, t + i * 0.07);
          N("bandpass", 900, 500, 0.4, 0.15, t, 2);
          break;
        case "magic":
          O("sine", 500, 1600, 0.35, 0.22, t);
          O("triangle", 750, 2400, 0.3, 0.1, t + 0.02);
          break;
        case "chaos":
          for (let i = 0; i < 4; i++) O("square", 300 + Math.random() * 900, 120 + Math.random() * 400, 0.12, 0.08, t + i * 0.06);
          break;
        case "arrow":
          N("bandpass", 1800, 5000, 0.2, 0.3, t, 4);
          break;
        case "smash":
          O("sine", 90, 30, 0.45, 0.9, t);
          N("lowpass", 900, 100, 0.5, 0.7, t, 0.7);
          break;
        case "shockwave":
          O("sawtooth", 120, 40, 0.6, 0.3, t);
          N("lowpass", 500, 80, 0.7, 0.6, t, 1);
          break;
        case "slam":
          O("sine", 110, 40, 0.3, 0.7, t);
          N("lowpass", 700, 120, 0.35, 0.5, t);
          break;
        case "bite":
          N("bandpass", 1600, 600, 0.1, 0.4, t, 2);
          N("bandpass", 1400, 500, 0.1, 0.35, t + 0.09, 2);
          break;
        case "telegraph":
          O("square", 880, 880, 0.07, 0.07, t);
          O("square", 660, 660, 0.07, 0.07, t + 0.09);
          break;
        case "prayerOn":
          O("sine", 880, 880, 0.35, 0.16, t);
          O("sine", 1320, 1320, 0.45, 0.1, t + 0.04);
          break;
        case "prayerOff":
          O("sine", 660, 520, 0.2, 0.1, t);
          break;
        case "eat":
          for (let i = 0; i < 3; i++) N("bandpass", 1800 + Math.random() * 800, 900, 0.06, 0.35, t + i * 0.09, 1.5);
          break;
        case "combo":
          for (let i = 0; i < 3; i++) N("bandpass", 1800, 900, 0.05, 0.3, t + i * 0.07, 1.5);
          O("triangle", 660, 990, 0.18, 0.15, t + 0.2);
          break;
        case "drink":
          for (let i = 0; i < 4; i++) O("sine", 380 + i * 40, 700 + i * 50, 0.08, 0.14, t + i * 0.1);
          break;
        case "spec":
          N("bandpass", 400, 3800, 0.35, 0.45, t, 1.2);
          O("sawtooth", 110, 220, 0.4, 0.15, t);
          O("sawtooth", 165, 330, 0.4, 0.1, t);
          break;
        case "agsSpec":
          [523, 659, 784, 1047].forEach((f, i) => O("triangle", f, f, 0.5, 0.12, t + i * 0.05));
          O("sine", 80, 30, 0.6, 0.8, t + 0.3);
          N("lowpass", 1200, 100, 0.6, 0.6, t + 0.3);
          break;
        case "claws":
          for (let i = 0; i < 4; i++) N("bandpass", 4200, 900, 0.09, 0.4, t + i * 0.11, 3);
          break;
        case "whip":
          N("highpass", 2500, 8000, 0.08, 0.5, t + 0.05, 1);
          O("sine", 400, 120, 0.15, 0.2, t + 0.05);
          break;
        case "freeze":
          N("highpass", 8000, 2000, 0.6, 0.3, t, 0.5);
          O("sine", 3000, 1200, 0.4, 0.08, t);
          break;
        case "disarm":
          O("square", 1500, 1400, 0.25, 0.15, t);
          O("square", 2200, 2100, 0.2, 0.1, t + 0.03);
          N("highpass", 3000, 3000, 0.08, 0.3, t);
          break;
        case "rearm":
          N("bandpass", 2500, 5000, 0.15, 0.3, t, 3);
          O("triangle", 880, 1320, 0.12, 0.12, t + 0.08);
          break;
        case "scramble":
          for (let i = 0; i < 8; i++) O("sine", 200 + Math.random() * 1200, 200 + Math.random() * 1200, 0.07, 0.07, t + i * 0.04);
          break;
        case "correct":
          [784, 988, 1175, 1568].forEach((f, i) => O("square", f, f, 0.14, 0.09, t + i * 0.07));
          O("triangle", 1568, 1568, 0.5, 0.08, t + 0.3);
          break;
        case "wrong":
          O("sawtooth", 220, 110, 0.45, 0.16, t);
          O("sawtooth", 207, 98, 0.5, 0.12, t + 0.12);
          break;
        case "loot":
          [523, 659, 784, 1047, 1319].forEach((f, i) => O("triangle", f, f, 0.18, 0.12, t + i * 0.06));
          N("highpass", 7000, 9000, 0.6, 0.06, t + 0.2, 0.5);
          break;
        case "levelup":
          [392, 523, 659, 784, 1047].forEach((f, i) => O("square", f, f, 0.16, 0.09, t + i * 0.09));
          [523, 659, 784].forEach((f) => O("triangle", f * 2, f * 2, 0.9, 0.06, t + 0.5));
          break;
        case "enrage":
          O("sawtooth", 80, 60, 1.2, 0.3, t);
          O("sawtooth", 82, 58, 1.2, 0.25, t);
          N("lowpass", 300, 1200, 1.0, 0.4, t, 1);
          break;
        case "minion":
          N("bandpass", 1500, 600, 0.12, 0.25, t, 2);
          break;
        case "bossDeath":
          O("sawtooth", 200, 30, 1.6, 0.3, t);
          N("lowpass", 3000, 80, 1.8, 0.6, t, 0.6);
          for (let i = 0; i < 10; i++) N("bandpass", 2000 + Math.random() * 3000, 800, 0.1, 0.2, t + 0.3 + i * 0.09, 3);
          break;
        case "death":
          [392, 370, 349, 330, 311, 294].forEach((f, i) => O("triangle", f, f * 0.98, 0.3, 0.15, t + i * 0.22));
          O("sine", 196, 98, 1.5, 0.15, t + 1.3);
          break;
        case "victory":
          [523, 523, 523, 659, 784, 659, 784, 1047].forEach((f, i) => O("square", f, f, i === 7 ? 0.9 : 0.15, 0.1, t + [0, 0.15, 0.3, 0.45, 0.65, 0.85, 1.0, 1.2][i]));
          [262, 330, 392].forEach((f) => O("triangle", f, f, 1.5, 0.08, t + 1.2));
          break;
        case "heart":
          O("sine", 120, 60, 0.15, 0.6, t);
          O("sine", 110, 55, 0.18, 0.5, t + 0.22);
          break;
        case "upgrade":
          [659, 784, 988, 1319].forEach((f, i) => O("triangle", f, f, 0.25, 0.13, t + i * 0.08));
          N("bandpass", 3000, 6000, 0.3, 0.15, t, 2);
          break;
      }
    }
  }

  G.parseMidi = parseMidi;
  G.Audio = new AudioEngine();
})(typeof window !== "undefined" ? window : globalThis);
