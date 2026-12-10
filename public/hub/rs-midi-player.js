/**
 * RuneScape MIDI Player Suite (Web Edition)
 * -----------------------------------------
 * Site-wide SoundFont2 MIDI player inspired by and built around
 * hlwgroups/RuneScape-MIDI-Player-Suite:
 *   - Authentic OSRS (HQ) & RuneScape 2 (Classic) .sf2 SoundFonts
 *   - loopStart / loopEnd marker looping + seamless Playlist/Bgm/Fanfare support
 *   - Optional OSRS Bank-2 MIDI Fixer transform (ported from MidiFixerOSRS.java)
 *   - AudioWorklet synthesis via bundled SpessaSynth (zero external CDN calls)
 *   - CacheStorage persistence so SoundFonts download once per browser
 *   - Retro RuneScape beveled UI drawer + zero-SVG controls across Hub & all games
 */

import { Sequencer, WorkletSynthesizer } from "./vendor/spessasynth/spessasynth_lib.js?v=1";
import { BasicMIDI } from "./vendor/spessasynth/spessasynth_core.js?v=1";

const VENDOR_WORKLET_URL = "/hub/vendor/spessasynth/spessasynth_processor.min.js?v=1";
const SOUNDFONT_CACHE_NAME = "rs-midi-soundbanks-v1";
const PREF_SF_KEY = "funeng_rs_midi_sf_pref";
const PREF_FIX_KEY = "funeng_rs_midi_fix_osrs";
const PREF_VOL_KEY = "funeng_rs_midi_volume";
const PREF_MUTED_KEY = "funeng_rs_midi_muted";

export const RS_SOUNDFONTS = {
  "osrs-hq": {
    id: "osrs-hq",
    label: "Old School RuneScape (HQ)",
    shortLabel: "OSRS (HQ)",
    cacheKey: "/hub/assets/soundfonts/Old_School_RuneScape_HQ.sf2",
    parts: [
      "/hub/assets/soundfonts/osrs_hq.sf2.part0?v=1",
      "/hub/assets/soundfonts/osrs_hq.sf2.part1?v=1"
    ],
    expectedBytes: 39483168
  },
  rs2: {
    id: "rs2",
    label: "RuneScape 2 (2006 Classic)",
    shortLabel: "RS2 Classic",
    cacheKey: "/hub/assets/soundfonts/RuneScape_2.sf2",
    parts: ["/hub/assets/soundfonts/RuneScape_2.sf2?v=1"],
    expectedBytes: 2867248
  }
};

function clamp01(val) {
  const n = Number(val);
  if (!Number.isFinite(n)) return 0.2;
  return Math.max(0, Math.min(1, n));
}

function readStorage(key, fallback = null) {
  try {
    const v = localStorage.getItem(key);
    return v === null ? fallback : v;
  } catch {
    return fallback;
  }
}

function writeStorage(key, value) {
  try {
    localStorage.setItem(key, String(value));
  } catch {
    // Ignore restricted storage contexts
  }
}

function formatClock(sec) {
  const s = Math.max(0, Math.floor(Number(sec) || 0));
  const m = Math.floor(s / 60);
  const rem = s % 60;
  return `${String(m).padStart(2, "0")}:${String(rem).padStart(2, "0")}`;
}

function readSmfString(bytes, offset, length) {
  let out = "";
  const end = Math.min(bytes.length, offset + length);
  for (let i = offset; i < end; i += 1) {
    out += String.fromCharCode(bytes[i]);
  }
  return out;
}

function isValidSoundFontBuffer(buf) {
  if (!(buf instanceof ArrayBuffer) || buf.byteLength < 64) return false;
  const u8 = new Uint8Array(buf, 0, 12);
  return (
    u8[0] === 0x52 && u8[1] === 0x49 && u8[2] === 0x46 && u8[3] === 0x46 &&
    u8[8] === 0x73 && u8[9] === 0x66 && u8[10] === 0x62 && u8[11] === 0x6b
  );
}

/**
 * Applies MidiFixerOSRS.java's custom-bank correction directly on SMF MTrk bytes
 * when enabled for unfixed RuneScape cache MIDI dumps:
 *  - Remaps Bank 2 Programs 0/1/2 to Choir (52) + note shift (+12/+24/+36) when
 *    not already natively mapped by OSRS HQ Bank 2.
 *  - Normalizes Channel 9 drum Bank LSB to 1.
 */
export function applyOsrsMidiFix(arrayBuffer) {
  if (!(arrayBuffer instanceof ArrayBuffer) || arrayBuffer.byteLength < 14) return arrayBuffer;
  const src = new Uint8Array(arrayBuffer);
  if (readSmfString(src, 0, 4) !== "MThd") {
    return arrayBuffer;
  }
  const copy = new Uint8Array(src.slice(0));
  const view = new DataView(copy.buffer);
  const headerLen = view.getUint32(4, false);
  let pos = 8 + headerLen;

  const readVlq = (arr, idxObj) => {
    let val = 0;
    while (idxObj.pos < arr.length) {
      const b = arr[idxObj.pos++];
      val = (val << 7) | (b & 0x7f);
      if ((b & 0x80) === 0) break;
    }
    return val;
  };

  while (pos + 8 <= copy.length) {
    const chunkId = readSmfString(copy, pos, 4);
    const chunkLen = view.getUint32(pos + 4, false);
    const trackStart = pos + 8;
    const trackEnd = Math.min(copy.length, trackStart + chunkLen);
    pos = trackEnd;
    if (chunkId !== "MTrk") continue;

    const cursor = { pos: trackStart };
    let runningStatus = 0;
    const channelBankLsb = new Uint8Array(16);
    const channelShift = new Int8Array(16);

    while (cursor.pos < trackEnd) {
      readVlq(copy, cursor);
      if (cursor.pos >= trackEnd) break;
      let status = copy[cursor.pos];
      if (status < 0x80) {
        status = runningStatus;
      } else {
        cursor.pos += 1;
        if (status < 0xf0) runningStatus = status;
      }
      if (status === 0xff) {
        if (cursor.pos >= trackEnd) break;
        cursor.pos += 1; // meta type
        const len = readVlq(copy, cursor);
        cursor.pos = Math.min(trackEnd, cursor.pos + len);
        continue;
      }
      if (status === 0xf0 || status === 0xf7) {
        const len = readVlq(copy, cursor);
        cursor.pos = Math.min(trackEnd, cursor.pos + len);
        continue;
      }

      const cmd = status & 0xf0;
      const ch = status & 0x0f;
      if (cmd === 0xc0 || cmd === 0xd0) {
        if (cursor.pos >= trackEnd) break;
        if (cmd === 0xc0) {
          const prog = copy[cursor.pos];
          const bankLsb = channelBankLsb[ch];
          if (bankLsb === 2 && (prog === 0 || prog === 1 || prog === 2)) {
            copy[cursor.pos] = 52; // Choir Aahs
            channelShift[ch] = (prog + 1) * 12;
          } else {
            channelShift[ch] = 0;
          }
        }
        cursor.pos += 1;
      } else {
        if (cursor.pos + 1 >= trackEnd) break;
        if (cmd === 0xb0) {
          const cc = copy[cursor.pos];
          if (cc === 32) {
            if (ch === 9) copy[cursor.pos + 1] = 1;
            channelBankLsb[ch] = copy[cursor.pos + 1];
          }
        } else if (cmd === 0x90 || cmd === 0x80) {
          const shift = channelShift[ch];
          if (shift !== 0) {
            const shifted = Math.max(0, Math.min(127, copy[cursor.pos] + shift));
            copy[cursor.pos] = shifted;
          }
        }
        cursor.pos += 2;
      }
    }
  }
  return copy.buffer;
}

/**
 * Lightweight zero-Worklet WebAudio fallback for non-secure LAN contexts
 * (e.g. http://192.168.x.x where browsers disable AudioWorklet).
 */
class FallbackMidiRenderer {
  constructor(ctx, outputNode) {
    this.ctx = ctx;
    this.outputNode = outputNode;
    this.timer = null;
    this.notes = [];
    this.duration = 0;
    this.cursor = 0;
    this.startTime = 0;
    this.playing = false;
    this.loop = true;
    this.onEnded = null;
  }

  loadBasicMidi(midi) {
    this.stop();
    const notes = [];
    const tempos = [...(midi.tempoChanges || [{ tempo: 120, ticks: 0 }])].sort((a, b) => a.ticks - b.ticks);
    const tpq = midi.timeDivision || 480;
    const ticksToSec = (targetTick) => {
      let sec = 0;
      let prevTick = 0;
      let bpm = 120;
      for (const tc of tempos) {
        if (tc.ticks >= targetTick) break;
        sec += ((tc.ticks - prevTick) * 60) / (bpm * tpq);
        prevTick = tc.ticks;
        bpm = tc.tempo || 120;
      }
      sec += ((targetTick - prevTick) * 60) / (bpm * tpq);
      return sec;
    };

    const active = new Map();
    midi.iterate((msg, ticks) => {
      const sb = msg.messageStatusByte || 0;
      const ev = sb & 0xf0;
      const ch = sb & 0x0f;
      if (ev === 0x90 && msg.messageData?.[1] > 0) {
        const note = msg.messageData[0];
        const vel = msg.messageData[1];
        active.set(`${ch}:${note}`, { note, ch, vel, sec: ticksToSec(ticks) });
      } else if (ev === 0x80 || (ev === 0x90 && msg.messageData?.[1] === 0)) {
        const note = msg.messageData[0];
        const key = `${ch}:${note}`;
        const open = active.get(key);
        if (open) {
          const endSec = ticksToSec(ticks);
          notes.push({
            start: open.sec,
            dur: Math.max(0.05, Math.min(2.5, endSec - open.sec)),
            note: open.note,
            ch: open.ch,
            vel: open.vel / 127
          });
          active.delete(key);
        }
      }
    });
    notes.sort((a, b) => a.start - b.start);
    this.notes = notes;
    this.duration = Math.max(midi.duration || 1, notes.length ? notes[notes.length - 1].start + 0.5 : 1);
  }

  play(offsetSec = 0) {
    if (!this.notes.length) return;
    this.pause();
    this.playing = true;
    this.startTime = this.ctx.currentTime - offsetSec;
    this.cursor = 0;
    while (this.cursor < this.notes.length && this.notes[this.cursor].start < offsetSec) {
      this.cursor += 1;
    }
    this.timer = setInterval(() => this._tick(), 40);
  }

  pause() {
    this.playing = false;
    if (this.timer) {
      clearInterval(this.timer);
      this.timer = null;
    }
  }

  stop() {
    this.pause();
    this.cursor = 0;
  }

  get currentTime() {
    if (!this.playing) return 0;
    return Math.max(0, Math.min(this.duration, this.ctx.currentTime - this.startTime));
  }

  _tick() {
    if (!this.playing || !this.notes.length) return;
    const now = this.ctx.currentTime;
    const pos = now - this.startTime;
    if (pos >= this.duration) {
      if (this.loop) {
        this.startTime += this.duration;
        this.cursor = 0;
      } else {
        this.stop();
        this.onEnded?.();
        return;
      }
    }
    const horizon = (now - this.startTime) + 0.16;
    while (this.cursor < this.notes.length && this.notes[this.cursor].start <= horizon) {
      const n = this.notes[this.cursor++];
      const at = Math.max(now, this.startTime + n.start);
      if (n.ch === 9) continue;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = n.note < 52 ? "triangle" : "sine";
      osc.frequency.setValueAtTime(440 * Math.pow(2, (n.note - 69) / 12), at);
      const gainVal = Math.max(0.005, n.vel * 0.16);
      g.gain.setValueAtTime(0.0001, at);
      g.gain.linearRampToValueAtTime(gainVal, at + 0.015);
      g.gain.exponentialRampToValueAtTime(0.0001, at + n.dur + 0.05);
      osc.connect(g);
      g.connect(this.outputNode);
      osc.start(at);
      osc.stop(at + n.dur + 0.08);
    }
  }
}

class RuneScapeMidiSuiteEngine {
  constructor() {
    this.ctx = null;
    this.filterNode = null;
    this.masterGain = null;
    this.synth = null;
    this.sequencer = null;
    this.fallback = null;
    this.usingFallback = false;

    this.loadedSoundBankIds = [];
    this.soundFontBuffers = new Map();
    this.selectedSoundFont = RS_SOUNDFONTS[readStorage(PREF_SF_KEY, "osrs-hq")] ? readStorage(PREF_SF_KEY, "osrs-hq") : "osrs-hq";
    this.customSoundFontName = "";
    this.activeSoundFontLabel = "Loading...";
    this.hqDownloadProgress = 0;

    this.fixOsrs = readStorage(PREF_FIX_KEY, "0") === "1";
    this.loop = true;
    const savedVol = readStorage(PREF_VOL_KEY, null);
    this.volume = savedVol !== null ? clamp01(savedVol) : 0.2;
    this.muted = readStorage(PREF_MUTED_KEY, "0") === "1";

    this.rawMidiBuffer = null;
    this.currentUrl = "";
    this.currentTitle = "No MIDI loaded";
    this.currentAuthor = "RuneScape SoundFont Suite";
    this.currentFileName = "";
    this.sourceTag = "idle"; // "xmas-hud" | "game-bgm" | "game-fanfare" | "user-suite"
    this.duration = 0;
    this.currentBpm = 120;
    this.status = "idle"; // "idle" | "loading" | "waiting-gesture" | "playing" | "paused" | "ended" | "error"
    this.wantPlay = false;
    this.onEndedCallback = null;
    this.trackOptions = new Map();
    this.listeners = new Set();
    this.initPromise = null;
    this.loadToken = 0;
    this.gestureBound = false;
    this.progressTimer = null;
    this.suiteOpen = false;
    this.uiRefs = null;
  }

  subscribe(fn) {
    if (typeof fn !== "function") return () => {};
    this.listeners.add(fn);
    try {
      fn(this.getState());
    } catch {
      // ignore subscriber failure
    }
    return () => this.listeners.delete(fn);
  }

  _emit() {
    const snap = this.getState();
    this._syncSuiteUi(snap);
    for (const fn of this.listeners) {
      try {
        fn(snap);
      } catch {
        // ignore subscriber errors
      }
    }
  }

  getState() {
    let currentTime = 0;
    if (this.sequencer) {
      currentTime = Number(this.sequencer.currentHighResolutionTime ?? this.sequencer.currentTime ?? 0) || 0;
    } else if (this.fallback) {
      currentTime = this.fallback.currentTime;
    }
    return {
      status: this.status,
      playing: this.status === "playing",
      paused: this.status === "paused",
      muted: this.muted,
      volume: this.volume,
      loop: this.loop,
      fixOsrs: this.fixOsrs,
      soundFont: this.selectedSoundFont,
      activeSoundFontLabel: this.activeSoundFontLabel,
      hqDownloadProgress: this.hqDownloadProgress,
      currentUrl: this.currentUrl,
      currentTitle: this.currentTitle,
      currentAuthor: this.currentAuthor,
      sourceTag: this.sourceTag,
      duration: this.duration,
      currentTime: this.duration > 0 ? Math.max(0, Math.min(this.duration, currentTime)) : 0,
      bpm: this.currentBpm,
      usingFallback: this.usingFallback,
      tracks: Array.from(this.trackOptions.values())
    };
  }

  registerTrackOption({ label, url, volume = 0.2, loop = true, sourceTag = "user-suite", b64Fallback = null }) {
    if (!url) return;
    const key = String(url);
    this.trackOptions.set(key, {
      label: label || key.split("/").pop()?.split("?")[0] || "Track.mid",
      url: key,
      volume: clamp01(volume),
      loop: !!loop,
      sourceTag,
      b64Fallback
    });
    this._emit();
  }

  ensureGestureUnlockListeners() {
    if (this.gestureBound || typeof window === "undefined") return;
    this.gestureBound = true;
    const onGesture = () => {
      this.ensureUnlocked();
    };
    window.addEventListener("pointerdown", onGesture, { passive: true, capture: true });
    window.addEventListener("keydown", onGesture, { passive: true, capture: true });
    window.addEventListener("touchstart", onGesture, { passive: true, capture: true });
  }

  ensureUnlocked() {
    if (!this.ctx) return Promise.resolve(false);
    const startIfReady = () => {
      if (this.wantPlay && this.ctx?.state === "running") {
        this._startLoadedSequence();
      }
    };
    if (this.ctx.state === "running") {
      startIfReady();
      return Promise.resolve(true);
    }
    return this.ctx
      .resume()
      .then(() => {
        startIfReady();
        return this.ctx?.state === "running";
      })
      .catch(() => false);
  }

  _ensureAudioNodes() {
    if (!this.ctx) {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) throw new Error("Web Audio API unavailable");
      this.ctx = new Ctx();
      this.filterNode = this.ctx.createBiquadFilter();
      this.filterNode.type = "lowpass";
      this.filterNode.frequency.value = 22000;
      this.filterNode.Q.value = 0.7;

      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.muted ? 0 : this.volume;

      this.filterNode.connect(this.masterGain);
      this.masterGain.connect(this.ctx.destination);
    }
    this.ensureGestureUnlockListeners();
    return this.ctx;
  }

  async _fetchSoundFontBuffer(sfId) {
    if (this.soundFontBuffers.has(sfId)) {
      const cachedMem = this.soundFontBuffers.get(sfId);
      if (cachedMem && cachedMem.byteLength > 64) return cachedMem;
    }
    const spec = RS_SOUNDFONTS[sfId];
    if (!spec) throw new Error(`Unknown SoundFont: ${sfId}`);

    // 1. Check CacheStorage so students never re-download the SoundFont across games/tabs
    if (typeof caches !== "undefined") {
      try {
        const cache = await caches.open(SOUNDFONT_CACHE_NAME);
        const match = await cache.match(spec.cacheKey);
        if (match) {
          const buf = await match.arrayBuffer();
          if (isValidSoundFontBuffer(buf) && buf.byteLength >= spec.expectedBytes * 0.9) {
            this.soundFontBuffers.set(sfId, buf);
            if (sfId === "osrs-hq") this.hqDownloadProgress = 100;
            return buf;
          }
        }
      } catch {
        // Ignore restricted cache environments
      }
    }

    // 2. Fetch SoundFont parts (chunked cleanly for <25MiB Cloudflare Workers assets)
    if (sfId === "osrs-hq") this.hqDownloadProgress = 10;
    const partBuffers = await Promise.all(
      spec.parts.map(async (url, idx) => {
        const res = await fetch(url);
        if (!res.ok) throw new Error(`HTTP ${res.status} fetching ${url}`);
        const buf = await res.arrayBuffer();
        if (sfId === "osrs-hq") {
          this.hqDownloadProgress = Math.max(this.hqDownloadProgress, idx === 0 ? 55 : 95);
          this._emit();
        }
        return buf;
      })
    );

    let fullBuf;
    if (partBuffers.length === 1) {
      fullBuf = partBuffers[0];
    } else {
      const total = partBuffers.reduce((acc, b) => acc + b.byteLength, 0);
      const merged = new Uint8Array(total);
      let offset = 0;
      for (const b of partBuffers) {
        merged.set(new Uint8Array(b), offset);
        offset += b.byteLength;
      }
      fullBuf = merged.buffer;
    }

    if (!isValidSoundFontBuffer(fullBuf)) {
      throw new Error(`Invalid RIFF/sfbk SoundFont buffer for ${sfId}`);
    }

    this.soundFontBuffers.set(sfId, fullBuf);
    if (sfId === "osrs-hq") this.hqDownloadProgress = 100;

    if (typeof caches !== "undefined") {
      try {
        const cache = await caches.open(SOUNDFONT_CACHE_NAME);
        await cache.put(
          spec.cacheKey,
          new Response(fullBuf.slice(0), {
            headers: { "Content-Type": "application/octet-stream" }
          })
        );
      } catch {
        // Ignore quota errors
      }
    }
    return fullBuf;
  }

  async _checkCachedSoundFont(sfId) {
    if (this.soundFontBuffers.has(sfId)) return true;
    const spec = RS_SOUNDFONTS[sfId];
    if (!spec || typeof caches === "undefined") return false;
    try {
      const cache = await caches.open(SOUNDFONT_CACHE_NAME);
      const match = await cache.match(spec.cacheKey);
      return !!match;
    } catch {
      return false;
    }
  }

  _silenceSynth() {
    if (!this.synth) return;
    try {
      this.synth.stopAll(true);
    } catch {
      // ignore
    }
    try {
      if (typeof this.synth.resetControllers === "function") {
        this.synth.resetControllers();
      }
    } catch {
      // ignore
    }
    // Explicitly release Sustain (CC 64), Sostenuto (CC 66), All Sound Off (CC 120), All Notes Off (CC 123) on all 16 channels
    if (typeof this.synth.controllerChange === "function") {
      for (let ch = 0; ch < 16; ch += 1) {
        try {
          this.synth.controllerChange(ch, 64, 0);
          this.synth.controllerChange(ch, 66, 0);
          this.synth.controllerChange(ch, 120, 0);
          this.synth.controllerChange(ch, 123, 0);
        } catch {
          // ignore
        }
      }
    }
  }

  async _installSoundBank(buf, bankId, label) {
    if (!this.synth) return;
    this._silenceSynth();
    await this.synth.soundBankManager.addSoundBank(buf.slice(0), bankId);
    const previous = [...this.loadedSoundBankIds];
    this.loadedSoundBankIds = [bankId];
    for (const oldId of previous) {
      if (oldId !== bankId) {
        try {
          await this.synth.soundBankManager.deleteSoundBank(oldId);
        } catch {
          // SpessaSynth keeps at least one soundbank; ignore safe races
        }
      }
    }
    this._silenceSynth();
    this.activeSoundFontLabel = label;
    this._emit();
  }

  async _ensureInitialized() {
    if (this.initPromise) return this.initPromise;
    this.initPromise = (async () => {
      const ctx = this._ensureAudioNodes();
      const canUseWorklet = Boolean(window.isSecureContext && ctx.audioWorklet && typeof ctx.audioWorklet.addModule === "function");

      if (!canUseWorklet) {
        this.usingFallback = true;
        this.activeSoundFontLabel = "Fallback Synth";
        this.fallback = new FallbackMidiRenderer(ctx, this.filterNode);
        this.fallback.onEnded = () => this._handleTrackEnded();
        return;
      }

      try {
        await ctx.audioWorklet.addModule(VENDOR_WORKLET_URL);
        this.synth = new WorkletSynthesizer(ctx);
        this.synth.connect(this.filterNode);
        await this.synth.isReady;

        // Instant startup strategy:
        // If user wants OSRS (HQ) and it's already in CacheStorage, load HQ directly (~50ms).
        // Otherwise load RuneScape 2 (2.7MB) immediately so audio starts right away,
        // and silently warm/upgrade to OSRS (HQ) in the background once cached!
        const pref = this.selectedSoundFont;
        if (pref === "osrs-hq") {
          const hqCached = await this._checkCachedSoundFont("osrs-hq");
          if (hqCached) {
            const hqBuf = await this._fetchSoundFontBuffer("osrs-hq");
            await this._installSoundBank(hqBuf, "osrs-hq", RS_SOUNDFONTS["osrs-hq"].shortLabel);
          } else {
            const rs2Buf = await this._fetchSoundFontBuffer("rs2");
            await this._installSoundBank(rs2Buf, "rs2-init", `${RS_SOUNDFONTS.rs2.shortLabel} (Upgrading HQ...)`);
            this._fetchSoundFontBuffer("osrs-hq")
              .then(async (hqBuf) => {
                if (this.selectedSoundFont === "osrs-hq" && this.synth) {
                  await this._installSoundBank(hqBuf, "osrs-hq", RS_SOUNDFONTS["osrs-hq"].shortLabel);
                }
              })
              .catch(() => {
                if (this.activeSoundFontLabel.includes("Upgrading")) {
                  this.activeSoundFontLabel = RS_SOUNDFONTS.rs2.shortLabel;
                  this._emit();
                }
              });
          }
        } else {
          const rs2Buf = await this._fetchSoundFontBuffer("rs2");
          await this._installSoundBank(rs2Buf, "rs2", RS_SOUNDFONTS.rs2.shortLabel);
        }

        this.sequencer = new Sequencer(this.synth, { skipToFirstNoteOn: true });
        this.sequencer.eventHandler.addEvent("songChange", "rs-suite", (songData) => {
          if (songData && Number.isFinite(songData.duration)) {
            this.duration = songData.duration;
          }
          if (songData && songData.tempoChanges?.length) {
            this.currentBpm = Math.round(songData.tempoChanges[0].tempo || 120);
          }
          this._emit();
        });
        this.sequencer.eventHandler.addEvent("songEnded", "rs-suite", () => {
          this._silenceSynth();
          if (!this.loop) {
            this._handleTrackEnded();
          }
        });
      } catch (err) {
        console.warn("[RuneScapeMidiSuite] Worklet init failed, using SMF fallback:", err);
        this.initPromise = null;
        this.usingFallback = true;
        this.activeSoundFontLabel = "Fallback Synth";
        this.fallback = new FallbackMidiRenderer(ctx, this.filterNode);
        this.fallback.onEnded = () => this._handleTrackEnded();
      }
    })();

    return this.initPromise;
  }

  _handleTrackEnded() {
    this.wantPlay = false;
    this.status = "ended";
    this._stopProgressPoll();
    this._emit();
    const cb = this.onEndedCallback;
    this.onEndedCallback = null;
    if (typeof cb === "function") {
      try {
        cb();
      } catch {
        // ignore
      }
    }
  }

  _startProgressPoll() {
    if (this.progressTimer) return;
    this.progressTimer = setInterval(() => {
      if (this.status !== "playing") {
        this._stopProgressPoll();
        return;
      }
      if (this.sequencer) {
        this.currentBpm = Math.round(this.sequencer.currentTempo || this.currentBpm || 120);
        if (this.sequencer.paused && !this.loop) {
          this._handleTrackEnded();
          return;
        }
      }
      this._syncSuiteUi(this.getState());
    }, 250);
  }

  _stopProgressPoll() {
    if (this.progressTimer) {
      clearInterval(this.progressTimer);
      this.progressTimer = null;
    }
  }

/**
 * Sanitizes overlapping same-pitch NoteOn events (common in OSRS MIDI exports like scape_soft.mid)
 * by inserting a delta=0 NoteOff immediately before re-triggering an active (channel, pitch)
 * and closing any unclosed notes before End-of-Track so synth voices can never stack or drone.
 */
  _sanitizeOverlappingNotes(rawBuffer) {
  try {
    const src = new Uint8Array(rawBuffer);
    if (src.length < 14 || src[0] !== 0x4d || src[1] !== 0x54 || src[2] !== 0x68 || src[3] !== 0x64) {
      return rawBuffer;
    }
    const ntrks = (src[10] << 8) | src[11];
    const chunks = [src.slice(0, 14)];
    let pos = 14;

    const writeVlq = (out, val) => {
      let v = Math.max(0, val | 0);
      const bytes = [v & 0x7f];
      v >>= 7;
      while (v > 0) {
        bytes.push((v & 0x7f) | 0x80);
        v >>= 7;
      }
      for (let k = bytes.length - 1; k >= 0; k -= 1) out.push(bytes[k]);
    };

    for (let t = 0; t < ntrks && pos + 8 <= src.length; t += 1) {
      if (src[pos] !== 0x4d || src[pos + 1] !== 0x54 || src[pos + 2] !== 0x72 || src[pos + 3] !== 0x6b) {
        return rawBuffer;
      }
      const tlen = ((src[pos + 4] << 24) >>> 0) | (src[pos + 5] << 16) | (src[pos + 6] << 8) | src[pos + 7];
      const end = Math.min(src.length, pos + 8 + tlen);
      let i = pos + 8;
      let running = 0;
      const active = new Set();
      const out = [];
      let pendingDelta = 0;

      while (i < end) {
        let delta = 0;
        while (i < end) {
          const b = src[i++];
          delta = (delta << 7) | (b & 0x7f);
          if (!(b & 0x80)) break;
        }
        if (i >= end) break;
        pendingDelta += delta;

        let st = src[i];
        if (st & 0x80) {
          i += 1;
          if (st < 0xf0) running = st;
        } else {
          st = running;
        }

        if (st === 0xff) {
          const metaType = src[i++];
          let mlen = 0;
          while (i < end) {
            const b = src[i++];
            mlen = (mlen << 7) | (b & 0x7f);
            if (!(b & 0x80)) break;
          }
          const payload = src.slice(i, Math.min(end, i + mlen));
          i += mlen;

          // Before End-of-Track, close any still-active notes
          if (metaType === 0x2f && active.size > 0) {
            for (const key of active) {
              const ch = key >> 8;
              const note = key & 0x7f;
              writeVlq(out, pendingDelta);
              pendingDelta = 0;
              out.push(0x80 | ch, note, 0);
            }
            active.clear();
          }

          writeVlq(out, pendingDelta);
          pendingDelta = 0;
          out.push(0xff, metaType);
          writeVlq(out, payload.length);
          for (let k = 0; k < payload.length; k += 1) out.push(payload[k]);
        } else if (st === 0xf0 || st === 0xf7) {
          let mlen = 0;
          while (i < end) {
            const b = src[i++];
            mlen = (mlen << 7) | (b & 0x7f);
            if (!(b & 0x80)) break;
          }
          const payload = src.slice(i, Math.min(end, i + mlen));
          i += mlen;
          writeVlq(out, pendingDelta);
          pendingDelta = 0;
          out.push(st);
          writeVlq(out, payload.length);
          for (let k = 0; k < payload.length; k += 1) out.push(payload[k]);
        } else {
          const hi = st & 0xf0;
          const ch = st & 0x0f;
          if (hi === 0xc0 || hi === 0xd0) {
            const d1 = src[i++];
            writeVlq(out, pendingDelta);
            pendingDelta = 0;
            out.push(st, d1);
          } else {
            const d1 = src[i++];
            const d2 = src[i++];
            const key = (ch << 8) | (d1 & 0x7f);
            if (hi === 0x90 && d2 > 0) {
              if (active.has(key)) {
                // Close previous overlapping voice cleanly before re-triggering
                writeVlq(out, pendingDelta);
                pendingDelta = 0;
                out.push(0x80 | ch, d1, 0);
              }
              active.add(key);
              writeVlq(out, pendingDelta);
              pendingDelta = 0;
              out.push(0x90 | ch, d1, d2);
            } else if (hi === 0x80 || (hi === 0x90 && d2 === 0)) {
              if (active.has(key)) {
                active.delete(key);
                writeVlq(out, pendingDelta);
                pendingDelta = 0;
                out.push(0x80 | ch, d1, 0);
              }
              // Drop redundant NoteOff for already-closed voice (preserving pendingDelta)
            } else {
              writeVlq(out, pendingDelta);
              pendingDelta = 0;
              out.push(st, d1, d2);
            }
          }
        }
      }

      const hdr = new Uint8Array(8);
      hdr[0] = 0x4d; hdr[1] = 0x54; hdr[2] = 0x72; hdr[3] = 0x6b;
      const len = out.length;
      hdr[4] = (len >>> 24) & 0xff;
      hdr[5] = (len >>> 16) & 0xff;
      hdr[6] = (len >>> 8) & 0xff;
      hdr[7] = len & 0xff;
      chunks.push(hdr, new Uint8Array(out));
      pos = end;
    }

    let totalLen = 0;
    for (const c of chunks) totalLen += c.length;
    const merged = new Uint8Array(totalLen);
    let offset = 0;
    for (const c of chunks) {
      merged.set(c, offset);
      offset += c.length;
    }
    return merged.buffer;
  } catch {
    return rawBuffer;
  }
}

  _prepareMidiBuffer(rawBuffer) {
    let effective = this._sanitizeOverlappingNotes(rawBuffer);
    if (this.fixOsrs && this.selectedSoundFont !== "osrs-hq") {
      effective = applyOsrsMidiFix(effective);
    }
    return effective;
  }

  _extractMetadata(buf, fileName) {
    try {
      const midi = BasicMIDI.fromArrayBuffer(buf.slice(0), fileName);
      this.duration = Number(midi.duration || 0);
      this.currentBpm = Math.round(midi.tempoChanges?.[0]?.tempo || 120);
      let title = "";
      let copyright = "";
      if (midi.getName) {
        title = midi.getName() || "";
      }
      for (const msg of midi.extraMetadata || []) {
        const text = msg.messageData ? new TextDecoder("latin1").decode(msg.messageData).trim() : "";
        if (!text) continue;
        if (/copyright|jagex|written by/i.test(text) && !copyright) copyright = text;
        else if (!title && text.length < 48) title = text;
      }
      const fallbackBase = (fileName || this.currentUrl || "track.mid")
        .split("/")
        .pop()
        .split("?")[0]
        .replace(/%20/g, " ")
        .replace(/\.(mid|midi|rmi)$/i, "");
      this.currentTitle = title && !/^written by/i.test(title) ? `${title}` : fallbackBase;
      if (title && /^written by/i.test(title)) {
        this.currentTitle = fallbackBase;
        this.currentAuthor = title;
      } else {
        this.currentAuthor = copyright || "RuneScape SoundFont Engine";
      }
      return midi;
    } catch {
      const base = (fileName || "track.mid").split("/").pop().split("?")[0].replace(/%20/g, " ");
      this.currentTitle = base;
      this.currentAuthor = "RuneScape SoundFont Engine";
      return null;
    }
  }

  _startLoadedSequence() {
    if (!this.rawMidiBuffer) return;
    if (!this.ctx || this.ctx.state !== "running") {
      this.status = "waiting-gesture";
      this._emit();
      return;
    }
    if (this.sequencer) {
      this.sequencer.loopCount = this.loop ? Infinity : 0;
      this.sequencer.play();
      this.status = "playing";
      this._startProgressPoll();
      this._emit();
    } else if (this.fallback) {
      this.fallback.loop = this.loop;
      this.fallback.play(0);
      this.status = "playing";
      this._startProgressPoll();
      this._emit();
    }
  }

  async playUrl(url, opts = {}) {
    const cleanUrl = String(url || "");
    if (!cleanUrl) return false;
    const sourceTag = opts.sourceTag || "game-bgm";

    // Prevent Xmas HUD auto-start from clobbering a game's own active BGM or user selection
    if (
      sourceTag === "xmas-hud" &&
      !opts.force &&
      (this.sourceTag === "game-bgm" || this.sourceTag === "game-fanfare" || this.sourceTag === "user-suite") &&
      (this.status === "playing" || this.status === "loading" || this.status === "waiting-gesture")
    ) {
      this.registerTrackOption({
        label: "Christmas Theme (Scape Santa)",
        url: cleanUrl,
        volume: opts.volume ?? 0.2,
        loop: opts.loop ?? true,
        sourceTag: "xmas-hud"
      });
      return false;
    }

    const token = ++this.loadToken;
    this.sourceTag = sourceTag;
    this.currentUrl = cleanUrl;
    this.currentFileName = opts.fileName || cleanUrl.split("/").pop().split("?")[0];
    this.onEndedCallback = typeof opts.onEnded === "function" ? opts.onEnded : null;
    if (opts.volume !== undefined) this.setVolume(opts.volume, { persist: false });
    if (opts.muted !== undefined) this.setMuted(opts.muted, { persist: false });
    if (opts.loop !== undefined) this.loop = !!opts.loop;
    this.wantPlay = opts.autoplay !== false;
    this.status = "loading";

    // Synchronously unlock AudioContext inside user-gesture stack before awaiting network fetch (iOS Safari fix)
    if (this.wantPlay) {
      try {
        const ctx = this._ensureAudioNodes();
        if (ctx.state === "suspended") ctx.resume().catch(() => {});
      } catch {
        // ignore if AudioContext unavailable
      }
    }

    this.registerTrackOption({
      label: opts.label || this.currentFileName.replace(/%20/g, " ").replace(/\.(mid|midi|rmi)$/i, ""),
      url: cleanUrl,
      volume: this.volume,
      loop: this.loop,
      sourceTag,
      b64Fallback: opts.b64Fallback || null
    });
    this._emit();

    let buffer = null;
    try {
      let fetchUrl = cleanUrl;
      try {
        fetchUrl = encodeURI(decodeURI(cleanUrl));
      } catch {
        fetchUrl = encodeURI(cleanUrl);
      }
      const res = await fetch(fetchUrl);
      if (res.ok) buffer = await res.arrayBuffer();
    } catch {
      buffer = null;
    }
    if (!buffer && opts.b64Fallback) {
      try {
        const bin = atob(opts.b64Fallback);
        const u8 = new Uint8Array(bin.length);
        for (let i = 0; i < bin.length; i += 1) u8[i] = bin.charCodeAt(i);
        buffer = u8.buffer;
      } catch {
        buffer = null;
      }
    }
    if (token !== this.loadToken) return false;
    if (!buffer) {
      this.status = "error";
      this._emit();
      return false;
    }
    return this.playBuffer(buffer, { ...opts, url: cleanUrl, fileName: this.currentFileName, _token: token });
  }

  async playBuffer(arrayBuffer, opts = {}) {
    if (!(arrayBuffer instanceof ArrayBuffer)) return false;
    const token = opts._token ?? ++this.loadToken;
    this.rawMidiBuffer = arrayBuffer.slice(0);
    if (opts.url !== undefined) this.currentUrl = String(opts.url);
    if (opts.fileName) this.currentFileName = opts.fileName;
    if (opts.sourceTag) this.sourceTag = opts.sourceTag;
    if (opts.volume !== undefined) this.setVolume(opts.volume, { persist: false });
    if (opts.muted !== undefined) this.setMuted(opts.muted, { persist: false });
    if (opts.loop !== undefined) this.loop = !!opts.loop;
    this.onEndedCallback = typeof opts.onEnded === "function" ? opts.onEnded : this.onEndedCallback;
    this.wantPlay = opts.autoplay !== false;

    const prepared = this._prepareMidiBuffer(this.rawMidiBuffer);
    const parsedMidi = this._extractMetadata(prepared, this.currentFileName);

    await this._ensureInitialized();
    if (token !== this.loadToken) return false;

    if (this.sequencer) {
      this._silenceSynth();
      this.sequencer.loadNewSongList([{ binary: prepared.slice(0), fileName: this.currentFileName || "track.mid" }]);
      this.sequencer.loopCount = this.loop ? Infinity : 0;
    } else if (this.fallback && parsedMidi) {
      this.fallback.loadBasicMidi(parsedMidi);
    }

    if (this.wantPlay) {
      await this.ensureUnlocked();
      if (this.ctx?.state === "running") {
        this._startLoadedSequence();
      } else {
        this.status = "waiting-gesture";
        this._emit();
      }
    } else {
      this.status = "paused";
      this._emit();
    }
    return true;
  }

  async play() {
    if (!this.rawMidiBuffer) return false;
    this.wantPlay = true;
    await this._ensureInitialized();
    await this.ensureUnlocked();
    this._startLoadedSequence();
    return this.status === "playing";
  }

  pause() {
    this.wantPlay = false;
    if (this.sequencer) this.sequencer.pause();
    if (this.fallback) this.fallback.pause();
    this._silenceSynth();
    this._stopProgressPoll();
    if (this.rawMidiBuffer) this.status = "paused";
    this._emit();
  }

  stop() {
    this.wantPlay = false;
    if (this.sequencer) {
      this.sequencer.pause();
      this.sequencer.currentTime = 0;
    }
    if (this.fallback) this.fallback.stop();
    this._silenceSynth();
    this._stopProgressPoll();
    this.status = this.rawMidiBuffer ? "paused" : "idle";
    this._emit();
  }

  togglePlay() {
    if (this.status === "playing") {
      this.pause();
    } else {
      void this.play();
    }
  }

  seek(seconds) {
    const target = Math.max(0, Math.min(this.duration || 0, Number(seconds) || 0));
    if (this.sequencer) {
      this.sequencer.currentTime = target;
    } else if (this.fallback && this.status === "playing") {
      this.fallback.play(target);
    }
    this._emit();
  }

  setVolume(val, { persist = true } = {}) {
    this.volume = clamp01(val);
    if (persist) writeStorage(PREF_VOL_KEY, this.volume);
    if (this.masterGain && this.ctx) {
      const target = this.muted ? 0 : this.volume;
      this.masterGain.gain.setTargetAtTime(target, this.ctx.currentTime, 0.03);
    }
    this._emit();
  }

  setMuted(nextMuted, { persist = true } = {}) {
    this.muted = !!nextMuted;
    if (persist) writeStorage(PREF_MUTED_KEY, this.muted ? "1" : "0");
    if (this.masterGain && this.ctx) {
      const target = this.muted ? 0 : this.volume;
      this.masterGain.gain.setTargetAtTime(target, this.ctx.currentTime, 0.03);
    }
    this._emit();
  }

  setLoop(nextLoop) {
    this.loop = !!nextLoop;
    if (this.sequencer) this.sequencer.loopCount = this.loop ? Infinity : 0;
    if (this.fallback) this.fallback.loop = this.loop;
    this._emit();
  }

  setFilter(freqHz = 22000, rampSec = 0.2) {
    const hz = Math.max(120, Math.min(22000, Number(freqHz) || 22000));
    if (this.filterNode && this.ctx) {
      this.filterNode.frequency.setTargetAtTime(hz, this.ctx.currentTime, Math.max(0.01, rampSec));
    }
  }

  async setSoundFont(sfId) {
    if (!RS_SOUNDFONTS[sfId]) return false;
    this.selectedSoundFont = sfId;
    writeStorage(PREF_SF_KEY, sfId);
    this._emit();
    if (!this.synth) return true;
    const prevLabel = this.activeSoundFontLabel;
    this.activeSoundFontLabel = `Loading ${RS_SOUNDFONTS[sfId].shortLabel}...`;
    this._emit();
    try {
      const buf = await this._fetchSoundFontBuffer(sfId);
      await this._installSoundBank(buf, sfId, RS_SOUNDFONTS[sfId].shortLabel);
      return true;
    } catch (err) {
      console.warn("[RuneScapeMidiSuite] SoundFont switch error:", err);
      this.activeSoundFontLabel = prevLabel;
      this._emit();
      return false;
    }
  }

  async loadCustomSoundFontFile(file) {
    if (!file) return false;
    const buf = await file.arrayBuffer();
    if (!buf || buf.byteLength < 64) return false;
    this.selectedSoundFont = "custom";
    this.customSoundFontName = file.name.replace(/\.(sf2|sf3|dls)$/i, "");
    await this._ensureInitialized();
    if (this.synth) {
      await this._installSoundBank(buf, `custom-${Date.now()}`, this.customSoundFontName);
      return true;
    }
    return false;
  }

  async loadCustomMidiFile(file) {
    if (!file) return false;
    const buf = await file.arrayBuffer();
    return this.playBuffer(buf, {
      fileName: file.name,
      url: `file://${file.name}`,
      sourceTag: "user-suite",
      autoplay: true
    });
  }

  async setFixOsrs(enabled) {
    this.fixOsrs = !!enabled;
    writeStorage(PREF_FIX_KEY, this.fixOsrs ? "1" : "0");
    if (this.rawMidiBuffer) {
      const pos = this.getState().currentTime;
      const wasPlaying = this.status === "playing";
      await this.playBuffer(this.rawMidiBuffer.slice(0), {
        fileName: this.currentFileName,
        url: this.currentUrl,
        sourceTag: this.sourceTag,
        autoplay: wasPlaying
      });
      if (pos > 0.25) this.seek(pos);
    } else {
      this._emit();
    }
  }

  /**
   * Automatically bridges `<audio>` elements targeting `.mid`/`.midi` sources
   * (browsers have no native MIDI codec in HTMLAudioElement) through the
   * RuneScape MIDI Player Suite so legacy `<audio><source src="*.mid">` games work!
   */
  bridgeMidiAudioElements(root = document) {
    const audioEls = Array.from(root.querySelectorAll("audio"));
    for (const el of audioEls) {
      if (el.dataset.rsMidiBridged === "1") continue;
      const sources = Array.from(el.querySelectorAll("source"));
      const midiSrc =
        sources.find((s) => /\.midi?($|\?)/i.test(s.getAttribute("src") || "") || /midi/i.test(s.type || ""))?.getAttribute("src") ||
        (/\.midi?($|\?)/i.test(el.getAttribute("src") || "") ? el.getAttribute("src") : "");
      if (!midiSrc) continue;

      el.dataset.rsMidiBridged = "1";
      const isLoop = el.loop || el.hasAttribute("loop");
      const engine = this;
      const isFanfare = /questcomplete|victory|fanfare/i.test(midiSrc);

      this.registerTrackOption({
        label: decodeURIComponent(midiSrc.split("/").pop() || "Track.mid").replace(/\.midi?$/i, ""),
        url: midiSrc,
        volume: clamp01(el.volume || 0.25),
        loop: isLoop,
        sourceTag: isFanfare ? "game-fanfare" : "game-bgm"
      });

      el.play = () => {
        try {
          const ctx = engine._ensureAudioNodes();
          if (ctx.state === "suspended") ctx.resume().catch(() => {});
        } catch {
          // ignore
        }
        return engine
          .playUrl(midiSrc, {
            loop: isLoop,
            volume: clamp01(el.volume > 0 ? el.volume : 0.25),
            sourceTag: isFanfare ? "game-fanfare" : "game-bgm",
            autoplay: true
          })
          .then((ok) => {
            if (!ok) throw new Error("RuneScape MIDI fallback");
          });
      };

      el.pause = () => {
        if (engine.currentUrl === midiSrc || engine.currentUrl?.endsWith(`/${midiSrc}`)) {
          engine.pause();
        }
      };
    }
  }

  /* ------------------------------------------------------------------------
   * Retro RuneScape Beveled Floating Suite Drawer (Zero SVG)
   * --------------------------------------------------------------------- */
  _ensureSuiteStylesAndDom() {
    if (typeof document === "undefined") return null;
    if (!document.getElementById("rsMidiSuiteStyle")) {
      const st = document.createElement("style");
      st.id = "rsMidiSuiteStyle";
      st.textContent = `
        #rsMidiSuiteModal {
          position: fixed;
          bottom: 54px;
          right: 14px;
          width: min(360px, calc(100vw - 24px));
          z-index: 2147483000;
          background: linear-gradient(180deg, #493f35 0%, #372e26 100%);
          border: 3px solid #1b140d;
          box-shadow: inset 2px 2px 0 #70604f, inset -2px -2px 0 #231a12, 0 14px 34px rgba(0,0,0,0.82);
          border-radius: 6px;
          color: #ffef99;
          font-family: ui-sans-serif, system-ui, -apple-system, "Segoe UI", sans-serif;
          padding: 12px 13px;
          display: none;
        }
        #rsMidiSuiteModal.open { display: block; }
        .rsm-head { display: flex; align-items: center; justify-content: space-between; gap: 8px; border-bottom: 1px solid #221911; padding-bottom: 7px; margin-bottom: 8px; }
        .rsm-title { font-size: 12px; font-weight: 900; letter-spacing: 0.4px; color: #ffcf33; text-shadow: 1px 1px 0 #000; }
        .rsm-close { background: #5a221d; color: #ffe4e6; border: 1px solid #22120f; border-radius: 4px; font-size: 11px; font-weight: 800; padding: 3px 8px; cursor: pointer; min-height: 0; }
        .rsm-now { background: #1e1812; border: 1px solid #120d09; box-shadow: inset 1px 1px 0 #0d0906; border-radius: 4px; padding: 7px 9px; margin-bottom: 8px; }
        .rsm-track-name { font-size: 13px; font-weight: 800; color: #4ade80; text-shadow: 1px 1px 0 #000; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
        .rsm-track-sub { font-size: 11px; color: #facc15; opacity: 0.88; margin-top: 2px; display: flex; justify-content: space-between; gap: 6px; }
        .rsm-row { display: flex; align-items: center; gap: 6px; margin-bottom: 8px; flex-wrap: wrap; }
        .rsm-btn {
          background: linear-gradient(180deg, #5d4f40 0%, #43372c 100%);
          color: #fff3b0;
          border: 1.5px solid #1d150e;
          box-shadow: inset 1px 1px 0 #7a6957;
          border-radius: 4px;
          padding: 5px 9px;
          font-size: 11px;
          font-weight: 800;
          cursor: pointer;
          min-height: 0;
        }
        .rsm-btn:hover { filter: brightness(1.1); }
        .rsm-btn.active { background: linear-gradient(180deg, #256f36 0%, #174c23 100%); color: #dcfce7; border-color: #14532d; }
        .rsm-slider { flex: 1; min-width: 90px; accent-color: #f59e0b; cursor: pointer; }
        .rsm-label { font-size: 11px; font-weight: 700; color: #fcd34d; min-width: 44px; }
        .rsm-select {
          flex: 1;
          min-width: 0;
          background: #1d1711;
          color: #fef08a;
          border: 1px solid #6b5847;
          border-radius: 4px;
          padding: 4px 6px;
          font-size: 11px;
          font-weight: 700;
        }
        .rsm-check { display: inline-flex; align-items: center; gap: 5px; font-size: 11px; color: #fde68a; cursor: pointer; }
        .rsm-foot { display: flex; justify-content: space-between; align-items: center; gap: 6px; font-size: 10px; color: #d6c5ae; border-top: 1px solid #221911; padding-top: 6px; }
      `;
      document.head.appendChild(st);
    }

    if (!document.getElementById("rsMidiSuiteModal")) {
      const modal = document.createElement("div");
      modal.id = "rsMidiSuiteModal";
      modal.setAttribute("role", "dialog");
      modal.setAttribute("aria-label", "RuneScape MIDI Player Suite");
      modal.innerHTML = `
        <div class="rsm-head">
          <div class="rsm-title">🎹 RuneScape MIDI Player Suite</div>
          <button type="button" class="rsm-close" id="rsmCloseBtn">✕</button>
        </div>
        <div class="rsm-now">
          <div class="rsm-track-name" id="rsmTrackName">Ready</div>
          <div class="rsm-track-sub">
            <span id="rsmTrackAuthor">OSRS SoundFont Engine</span>
            <span id="rsmTimeBadge">00:00 / 00:00</span>
          </div>
        </div>
        <div class="rsm-row">
          <button type="button" class="rsm-btn" id="rsmPlayBtn">▶ Play</button>
          <button type="button" class="rsm-btn" id="rsmStopBtn">⏹ Stop</button>
          <button type="button" class="rsm-btn active" id="rsmLoopBtn">🔁 Loop</button>
          <button type="button" class="rsm-btn" id="rsmMuteBtn">🔊 Sound</button>
        </div>
        <div class="rsm-row">
          <span class="rsm-label">Seek</span>
          <input type="range" class="rsm-slider" id="rsmSeekSlider" min="0" max="100" step="0.5" value="0" />
          <span class="rsm-label" id="rsmBpmBadge" style="text-align:right">120 BPM</span>
        </div>
        <div class="rsm-row">
          <span class="rsm-label">Volume</span>
          <input type="range" class="rsm-slider" id="rsmVolSlider" min="0" max="100" step="1" value="20" />
          <span class="rsm-label" id="rsmVolVal" style="text-align:right">20%</span>
        </div>
        <div class="rsm-row">
          <span class="rsm-label">Bank</span>
          <select class="rsm-select" id="rsmSfSelect">
            <option value="osrs-hq">Old School RuneScape (HQ)</option>
            <option value="rs2">RuneScape 2 (2006 Fast)</option>
          </select>
          <button type="button" class="rsm-btn" id="rsmOpenSfBtn" title="Load custom .sf2 / .sf3">SF2…</button>
          <input type="file" id="rsmSfFileInput" accept=".sf2,.sf3,.dls" style="display:none" />
        </div>
        <div class="rsm-row" id="rsmTrackRow">
          <span class="rsm-label">Track</span>
          <select class="rsm-select" id="rsmTrackSelect"></select>
          <button type="button" class="rsm-btn" id="rsmOpenMidiBtn" title="Load .mid / .rmi file">MID…</button>
          <input type="file" id="rsmMidiFileInput" accept=".mid,.midi,.rmi" style="display:none" />
        </div>
        <div class="rsm-foot">
          <label class="rsm-check" title="Fix unfixed OSRS cache MIDIs (MidiFixerOSRS)">
            <input type="checkbox" id="rsmFixOsrsChk" />
            <span>Fix OSRS MIDI</span>
          </label>
          <span id="rsmBankBadge">Bank: Loading...</span>
        </div>
      `;
      document.body.appendChild(modal);

      this.uiRefs = {
        modal,
        trackName: modal.querySelector("#rsmTrackName"),
        trackAuthor: modal.querySelector("#rsmTrackAuthor"),
        timeBadge: modal.querySelector("#rsmTimeBadge"),
        playBtn: modal.querySelector("#rsmPlayBtn"),
        stopBtn: modal.querySelector("#rsmStopBtn"),
        loopBtn: modal.querySelector("#rsmLoopBtn"),
        muteBtn: modal.querySelector("#rsmMuteBtn"),
        seekSlider: modal.querySelector("#rsmSeekSlider"),
        bpmBadge: modal.querySelector("#rsmBpmBadge"),
        volSlider: modal.querySelector("#rsmVolSlider"),
        volVal: modal.querySelector("#rsmVolVal"),
        sfSelect: modal.querySelector("#rsmSfSelect"),
        trackSelect: modal.querySelector("#rsmTrackSelect"),
        fixOsrsChk: modal.querySelector("#rsmFixOsrsChk"),
        bankBadge: modal.querySelector("#rsmBankBadge")
      };

      modal.querySelector("#rsmCloseBtn")?.addEventListener("click", () => this.closeSuiteModal());
      this.uiRefs.playBtn?.addEventListener("click", () => this.togglePlay());
      this.uiRefs.stopBtn?.addEventListener("click", () => this.stop());
      this.uiRefs.loopBtn?.addEventListener("click", () => this.setLoop(!this.loop));
      this.uiRefs.muteBtn?.addEventListener("click", () => this.setMuted(!this.muted));
      this.uiRefs.seekSlider?.addEventListener("input", (e) => {
        this.seek(Number(e.target.value));
      });
      this.uiRefs.volSlider?.addEventListener("input", (e) => {
        this.setVolume(Number(e.target.value) / 100);
      });
      this.uiRefs.sfSelect?.addEventListener("change", (e) => {
        void this.setSoundFont(e.target.value);
      });
      this.uiRefs.trackSelect?.addEventListener("change", (e) => {
        const chosen = this.trackOptions.get(e.target.value);
        if (chosen) {
          void this.playUrl(chosen.url, {
            volume: chosen.volume,
            loop: chosen.loop,
            sourceTag: "user-suite",
            b64Fallback: chosen.b64Fallback,
            force: true
          });
        }
      });
      this.uiRefs.fixOsrsChk?.addEventListener("change", (e) => {
        void this.setFixOsrs(e.target.checked);
      });

      const sfInput = modal.querySelector("#rsmSfFileInput");
      modal.querySelector("#rsmOpenSfBtn")?.addEventListener("click", () => sfInput?.click());
      sfInput?.addEventListener("change", (e) => {
        const f = e.target.files?.[0];
        if (f) void this.loadCustomSoundFontFile(f);
        e.target.value = "";
      });

      const midiInput = modal.querySelector("#rsmMidiFileInput");
      modal.querySelector("#rsmOpenMidiBtn")?.addEventListener("click", () => midiInput?.click());
      midiInput?.addEventListener("change", (e) => {
        const f = e.target.files?.[0];
        if (f) void this.loadCustomMidiFile(f);
        e.target.value = "";
      });
    }
    return this.uiRefs;
  }

  _syncSuiteUi(snap) {
    if (!this.uiRefs) return;
    const r = this.uiRefs;
    const st = snap || this.getState();
    r.trackName.textContent =
      st.status === "waiting-gesture"
        ? `▶ Tap anywhere: ${st.currentTitle}`
        : st.status === "loading"
          ? `Loading ${st.currentTitle}...`
          : st.currentTitle;
    r.trackAuthor.textContent = st.currentAuthor;
    r.timeBadge.textContent = `${formatClock(st.currentTime)} / ${formatClock(st.duration)}`;
    r.playBtn.textContent = st.playing ? "⏸ Pause" : "▶ Play";
    r.playBtn.classList.toggle("active", st.playing);
    r.loopBtn.classList.toggle("active", st.loop);
    r.muteBtn.textContent = st.muted ? "🔇 Muted" : "🔊 Sound";
    r.muteBtn.classList.toggle("active", !st.muted);
    r.bpmBadge.textContent = `${st.bpm || 120} BPM`;

    if (st.duration > 0) {
      r.seekSlider.max = String(Math.ceil(st.duration));
      if (document.activeElement !== r.seekSlider) {
        r.seekSlider.value = String(Math.floor(st.currentTime));
      }
    }
    const volPct = Math.round(st.volume * 100);
    if (document.activeElement !== r.volSlider) {
      r.volSlider.value = String(volPct);
    }
    r.volVal.textContent = `${volPct}%`;
    if (r.sfSelect && RS_SOUNDFONTS[st.soundFont]) {
      r.sfSelect.value = st.soundFont;
    }
    r.fixOsrsChk.checked = !!st.fixOsrs;
    r.bankBadge.textContent = `Bank: ${st.activeSoundFontLabel}`;

    const trackKeySignature = st.tracks.map((t) => `${t.url}|${t.label}`).join(";");
    if (r.trackSelect.dataset.sig !== trackKeySignature) {
      r.trackSelect.dataset.sig = trackKeySignature;
      r.trackSelect.innerHTML = "";
      if (st.tracks.length === 0) {
        const opt = document.createElement("option");
        opt.value = "";
        opt.textContent = "No track loaded (open .mid)";
        r.trackSelect.appendChild(opt);
      } else {
        for (const t of st.tracks) {
          const opt = document.createElement("option");
          opt.value = t.url;
          opt.textContent = t.label;
          r.trackSelect.appendChild(opt);
        }
      }
    }
    if (st.currentUrl && r.trackSelect.value !== st.currentUrl && this.trackOptions.has(st.currentUrl)) {
      r.trackSelect.value = st.currentUrl;
    }
  }

  openSuiteModal() {
    this._ensureSuiteStylesAndDom();
    this.suiteOpen = true;
    this.uiRefs?.modal?.classList.add("open");
    this._syncSuiteUi(this.getState());
  }

  closeSuiteModal() {
    this.suiteOpen = false;
    this.uiRefs?.modal?.classList.remove("open");
  }

  toggleSuiteModal() {
    if (this.suiteOpen) this.closeSuiteModal();
    else this.openSuiteModal();
  }
}

export function getRuneScapeMidiPlayer() {
  if (typeof window === "undefined") return null;
  if (!window.__funengRsMidiSuite) {
    const engine = new RuneScapeMidiSuiteEngine();
    window.__funengRsMidiSuite = engine;
    window.FunEngMidiPlayer = engine;
    if (window.FunEngHub && typeof window.FunEngHub === "object") {
      window.FunEngHub.midi = engine;
    }
  }
  return window.__funengRsMidiSuite;
}

export const rsMidiPlayer = getRuneScapeMidiPlayer();
