/**
 * Self-Contained Standard MIDI File (Format 0/1) Background Music Player
 * -----------------------------------------------------------------------
 * Loops /hub/assets/xmas/scape_santa.mid at 20% volume (masterVol = 0.20).
 * Uses WebAudioTinySynth when loaded, with a zero-dependency WebAudio SMF
 * fallback synthesizer so playback works even without third-party CDNs.
 */

export const XMAS_MIDI_URL = "/hub/assets/xmas/scape_santa.mid?v=1";
export const XMAS_BGM_VOLUME = 0.2; // 20% volume as requested

function midiToFreq(note) {
  return 440 * Math.pow(2, (note - 69) / 12);
}

/** Parses Format 0 or 1 SMF bytes into sorted note events [{ timeSec, note, vel, durSec, ch }] and total duration. */
export function parseMidiNotes(buffer) {
  const bytes = new Uint8Array(buffer);
  const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  if (bytes.length < 14 || String.fromCharCode(...bytes.slice(0, 4)) !== "MThd") {
    throw new Error("Invalid MIDI header");
  }
  const hdrLen = dv.getUint32(4);
  const nTracks = dv.getUint16(10);
  const division = dv.getUint16(12);
  let pos = 8 + hdrLen;

  const rawEvents = [];
  for (let trk = 0; trk < nTracks && pos + 8 <= bytes.length; trk += 1) {
    const tag = String.fromCharCode(...bytes.slice(pos, pos + 4));
    const len = dv.getUint32(pos + 4);
    pos += 8;
    const end = Math.min(bytes.length, pos + len);
    if (tag !== "MTrk") {
      pos = end;
      continue;
    }

    let p = pos;
    let tick = 0;
    let runningStatus = 0;

    const readVar = () => {
      let val = 0;
      while (p < end) {
        const b = bytes[p++];
        val = (val << 7) | (b & 0x7f);
        if ((b & 0x80) === 0) break;
      }
      return val;
    };

    while (p < end) {
      tick += readVar();
      if (p >= end) break;
      let status = bytes[p];
      if (status < 0x80) {
        status = runningStatus;
      } else {
        p += 1;
        if (status < 0xf0) runningStatus = status;
      }

      if (status === 0xff) {
        const metaType = bytes[p++];
        const mLen = readVar();
        if (metaType === 0x51 && mLen === 3 && p + 3 <= end) {
          const usPerQuarter = (bytes[p] << 16) | (bytes[p + 1] << 8) | bytes[p + 2];
          rawEvents.push({ tick, kind: "tempo", usPerQuarter });
        }
        p += mLen;
      } else if (status === 0xf0 || status === 0xf7) {
        const sLen = readVar();
        p += sLen;
      } else {
        const hi = status & 0xf0;
        const ch = status & 0x0f;
        if (hi === 0xc0 || hi === 0xd0) {
          p += 1;
        } else {
          const d1 = bytes[p++];
          const d2 = bytes[p++];
          if (hi === 0x90 && d2 > 0) {
            rawEvents.push({ tick, kind: "on", ch, note: d1, vel: d2 / 127 });
          } else if (hi === 0x80 || (hi === 0x90 && d2 === 0)) {
            rawEvents.push({ tick, kind: "off", ch, note: d1 });
          }
        }
      }
    }
    pos = end;
  }

  rawEvents.sort((a, b) => a.tick - b.tick);

  let curTick = 0;
  let curSec = 0;
  let usPerQuarter = 500000;
  const tpq = division > 0 && (division & 0x8000) === 0 ? division : 480;

  const activeMap = new Map();
  const notes = [];

  for (const ev of rawEvents) {
    if (ev.tick > curTick) {
      curSec += ((ev.tick - curTick) * (usPerQuarter / 1_000_000)) / tpq;
      curTick = ev.tick;
    }
    if (ev.kind === "tempo") {
      usPerQuarter = ev.usPerQuarter;
    } else if (ev.kind === "on") {
      if (ev.ch === 9) continue; // Skip noisy GM percussion on minimal fallback oscillator
      const key = `${ev.ch}:${ev.note}`;
      activeMap.set(key, { timeSec: curSec, note: ev.note, vel: ev.vel, ch: ev.ch });
    } else if (ev.kind === "off") {
      const key = `${ev.ch}:${ev.note}`;
      const start = activeMap.get(key);
      if (start) {
        const durSec = Math.max(0.06, Math.min(2.4, curSec - start.timeSec));
        notes.push({ timeSec: start.timeSec, note: start.note, vel: start.vel, ch: start.ch, durSec });
        activeMap.delete(key);
      }
    }
  }

  for (const rem of activeMap.values()) {
    notes.push({ timeSec: rem.timeSec, note: rem.note, vel: rem.vel, ch: rem.ch, durSec: 0.35 });
  }
  notes.sort((a, b) => a.timeSec - b.timeSec);
  const totalSec = Math.max(4, (notes[notes.length - 1]?.timeSec || 12) + 1.2);
  return { notes, totalSec };
}

function loadTinySynthScript() {
  if (typeof window === "undefined") return Promise.resolve(false);
  if (typeof window.WebAudioTinySynth === "function") return Promise.resolve(true);
  if (window.__funengTinySynthLoading) return window.__funengTinySynthLoading;
  window.__funengTinySynthLoading = new Promise((resolve) => {
    const s = document.createElement("script");
    s.src = "https://cdn.jsdelivr.net/npm/webaudio-tinysynth@1.1.3/webaudio-tinysynth.js";
    s.async = true;
    const timer = setTimeout(() => resolve(typeof window.WebAudioTinySynth === "function"), 2800);
    s.onload = () => {
      clearTimeout(timer);
      resolve(typeof window.WebAudioTinySynth === "function");
    };
    s.onerror = () => {
      clearTimeout(timer);
      resolve(false);
    };
    document.head.appendChild(s);
  });
  return window.__funengTinySynthLoading;
}

export function startSiteWideChristmasBgm({ volume = XMAS_BGM_VOLUME } = {}) {
  if (typeof window === "undefined") return null;
  if (window.__funengXmasBgmCtrl) return window.__funengXmasBgmCtrl;

  let muted = false;
  try {
    muted = localStorage.getItem("funeng_xmas_muted") === "1" || localStorage.getItem("funeng_hub_muted") === "1";
  } catch {
    muted = false;
  }

  let tinySynth = null;
  let midiBuffer = null;
  let parsed = null;
  let started = false;

  // Fallback polyphonic WebAudio scheduler state
  let ctx = null;
  let masterGain = null;
  let schedulerTimer = null;
  let songStartCtxTime = 0;
  let nextIdx = 0;

  function ensureFallbackAudio() {
    if (!ctx) {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) return null;
      ctx = new Ctx();
      masterGain = ctx.createGain();
      masterGain.gain.value = muted ? 0 : volume;
      masterGain.connect(ctx.destination);
    }
    if (ctx.state === "suspended") ctx.resume().catch(() => {});
    if (masterGain) masterGain.gain.setTargetAtTime(muted ? 0 : volume, ctx.currentTime, 0.03);
    return ctx;
  }

  function scheduleFallbackChunk() {
    if (!ctx || !parsed || !parsed.notes.length || muted) return;
    const ahead = ctx.currentTime + 0.45;
    while (nextIdx < parsed.notes.length) {
      const ev = parsed.notes[nextIdx];
      const when = songStartCtxTime + ev.timeSec;
      if (when > ahead) break;
      nextIdx += 1;
      if (when < ctx.currentTime - 0.05) continue;

      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = ev.note >= 72 ? "triangle" : "sine";
      osc.frequency.setValueAtTime(midiToFreq(ev.note), when);
      const pk = Math.min(0.18, ev.vel * 0.14);
      g.gain.setValueAtTime(0.0005, when);
      g.gain.exponentialRampToValueAtTime(pk, when + 0.015);
      g.gain.exponentialRampToValueAtTime(0.0001, when + ev.durSec);
      osc.connect(g);
      g.connect(masterGain);
      osc.start(when);
      osc.stop(when + ev.durSec + 0.02);
    }
    if (nextIdx >= parsed.notes.length && ctx.currentTime >= songStartCtxTime + parsed.totalSec) {
      songStartCtxTime = ctx.currentTime + 0.05;
      nextIdx = 0;
    }
  }

  async function initAndPlay() {
    if (started) {
      if (tinySynth) {
        const mCtx = tinySynth.getAudioContext?.();
        if (mCtx?.state === "suspended") mCtx.resume().catch(() => {});
        tinySynth.setMasterVol(muted ? 0 : volume);
      } else {
        ensureFallbackAudio();
      }
      return;
    }
    started = true;

    try {
      const res = await fetch(XMAS_MIDI_URL, { credentials: "same-origin", cache: "force-cache" });
      if (!res.ok) return;
      midiBuffer = await res.arrayBuffer();

      const hasTiny = await loadTinySynthScript();
      if (hasTiny && typeof window.WebAudioTinySynth === "function") {
        tinySynth = new window.WebAudioTinySynth({ voices: 64, quality: 1 });
        tinySynth.setLoop(1);
        tinySynth.setMasterVol(muted ? 0 : volume);
        tinySynth.loadMIDI(midiBuffer);
        const mCtx = tinySynth.getAudioContext?.();
        if (mCtx?.state === "suspended") mCtx.resume().catch(() => {});
        tinySynth.playMIDI();
        return;
      }

      parsed = parseMidiNotes(midiBuffer);
      const audio = ensureFallbackAudio();
      if (audio && parsed.notes.length > 0) {
        songStartCtxTime = audio.currentTime + 0.05;
        nextIdx = 0;
        schedulerTimer = setInterval(scheduleFallbackChunk, 120);
      }
    } catch {
      started = false;
    }
  }

  const unlockHandler = () => {
    initAndPlay();
  };
  window.addEventListener("pointerdown", unlockHandler, { passive: true, once: true });
  window.addEventListener("keydown", unlockHandler, { passive: true, once: true });
  // Attempt immediate playback if browser permits un-gestured WebAudio
  initAndPlay();

  const ctrl = {
    isMuted: () => muted,
    setMuted(nextMuted) {
      muted = Boolean(nextMuted);
      try {
        localStorage.setItem("funeng_xmas_muted", muted ? "1" : "0");
      } catch {
        // ignore
      }
      if (tinySynth) tinySynth.setMasterVol(muted ? 0 : volume);
      if (masterGain && ctx) masterGain.gain.setTargetAtTime(muted ? 0 : volume, ctx.currentTime, 0.03);
      if (!muted) initAndPlay();
    }
  };
  window.__funengXmasBgmCtrl = ctrl;
  return ctrl;
}
