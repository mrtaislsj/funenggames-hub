/**
 * Fishing Zone Procedural Web Audio & Exclusive MIDI Soundscape
 * -------------------------------------------------------------
 * Zero-asset Web Audio API synthesis + exclusive active-session fishing.mid loop:
 * - Respects hub mute (arcade_muted), RuneScape MIDI player mute, and local toggle
 * - Plays /hub/assets/audio/fishing.mid?v=2 strictly during active 1:30 gameplay
 * - Continuous filtered biome ambient bed (creek, sakura, mangrove, night_sea, grotto)
 * - Pitch-swept cast whip (+ Tier 3 Celestial chime), Helmholtz water plop & bubbles
 * - Nibble plink, dip bloop, strike bell, speed-locked reel ratchet, drag ziiiiip whine
 * - Escalating 6-tier chiptune catch fanfare arpeggios (very_common -> mystical)
 */

import { getRuneScapeMidiPlayer } from "./rs-midi-player.js?v=5";

const FISHING_MIDI_URL = "/hub/assets/audio/fishing.mid?v=2";
const FISHING_MIDI_TAG = "game-bgm";

const BIOME_AMBIENT_PRESETS = {
  creek: { filterType: "bandpass", freq: 680, q: 1.5, lfoHz: 0.36, lfoDepth: 180, gain: 0.022 },
  sakura: { filterType: "lowpass", freq: 430, q: 0.9, lfoHz: 0.22, lfoDepth: 95, gain: 0.017 },
  mangrove: { filterType: "bandpass", freq: 520, q: 1.1, lfoHz: 0.19, lfoDepth: 145, gain: 0.02 },
  night_sea: { filterType: "lowpass", freq: 310, q: 1.2, lfoHz: 0.15, lfoDepth: 130, gain: 0.026 },
  grotto: { filterType: "bandpass", freq: 490, q: 2.6, lfoHz: 0.27, lfoDepth: 140, gain: 0.019 }
};

const FANFARE_SCALES = {
  very_common: { notes: [523.25, 659.25, 783.99], step: 0.075, dur: 0.15, wave: "triangle", harmony: false },
  common: { notes: [523.25, 659.25, 783.99, 1046.5], step: 0.07, dur: 0.16, wave: "triangle", harmony: false },
  uncommon: { notes: [587.33, 739.99, 880.0, 1108.73, 1174.66], step: 0.068, dur: 0.17, wave: "square", harmony: false },
  rare: { notes: [659.25, 830.61, 987.77, 1318.51, 1661.22], step: 0.066, dur: 0.19, wave: "square", harmony: true },
  epic: { notes: [698.46, 880.0, 1046.5, 1318.51, 1396.91, 1760.0], step: 0.064, dur: 0.22, wave: "square", harmony: true },
  mystical: {
    notes: [523.25, 659.25, 783.99, 987.77, 1046.5, 1318.51, 1567.98, 2093.0],
    step: 0.06,
    dur: 0.28,
    wave: "square",
    harmony: true,
    celestial: true
  }
};

function readHubArcadeMuted() {
  try {
    return typeof localStorage !== "undefined" && localStorage.getItem("arcade_muted") === "1";
  } catch {
    return false;
  }
}

export function createFishingAudioEngine() {
  let ctx = null;
  let noiseBuffer = null;
  let localMuted = false;
  let sessionActive = false;
  let pageHidden = false;
  let currentBiome = "creek";
  let bgmToken = 0;
  let midiPlayer = null;
  let unsubMidi = null;

  // Continuous nodes
  let ambientNodes = null;
  let dragNodes = null;

  function isMuted() {
    if (localMuted || readHubArcadeMuted()) return true;
    const player = midiPlayer || (typeof window !== "undefined" ? getRuneScapeMidiPlayer() : null);
    if (player && player.muted) return true;
    return false;
  }

  function ensureCtx() {
    if (typeof window === "undefined") return null;
    if (!ctx) {
      const AudioCtor = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtor) return null;
      ctx = new AudioCtor();
    }
    if (ctx.state === "suspended" && !pageHidden && !isMuted()) {
      ctx.resume().catch(() => {});
    }
    return ctx;
  }

  function getPinkNoiseBuffer(audioCtx) {
    if (noiseBuffer && noiseBuffer.sampleRate === audioCtx.sampleRate) {
      return noiseBuffer;
    }
    const seconds = 3;
    const len = Math.floor(audioCtx.sampleRate * seconds);
    const buf = audioCtx.createBuffer(1, len, audioCtx.sampleRate);
    const data = buf.getChannelData(0);
    let b0 = 0;
    let b1 = 0;
    let b2 = 0;
    let b3 = 0;
    let b4 = 0;
    let b5 = 0;
    let b6 = 0;
    for (let i = 0; i < len; i += 1) {
      const white = Math.random() * 2 - 1;
      b0 = 0.99886 * b0 + white * 0.0555179;
      b1 = 0.99332 * b1 + white * 0.0750759;
      b2 = 0.96900 * b2 + white * 0.1538520;
      b3 = 0.86650 * b3 + white * 0.3104856;
      b4 = 0.55000 * b4 + white * 0.5329522;
      b5 = -0.7616 * b5 - white * 0.0168980;
      const sample = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.045;
      b6 = white * 0.115926;
      // Cross-fade endpoints slightly so loop boundary is click-free
      const edge = Math.min(i, len - 1 - i);
      const fade = edge < 512 ? edge / 512 : 1;
      data[i] = sample * fade;
    }
    noiseBuffer = buf;
    return buf;
  }

  function ensureMidiSubscription() {
    if (unsubMidi || typeof window === "undefined") return;
    const player = getRuneScapeMidiPlayer();
    if (!player || typeof player.subscribe !== "function") return;
    midiPlayer = player;
    unsubMidi = player.subscribe(() => {
      syncAmbientGain();
      if (isMuted()) {
        stopDragWhine();
      }
    });
  }

  function syncAmbientGain() {
    if (!ambientNodes || !ctx) return;
    const preset = BIOME_AMBIENT_PRESETS[currentBiome] || BIOME_AMBIENT_PRESETS.creek;
    const shouldPlay = sessionActive && !pageHidden && !isMuted();
    const target = shouldPlay ? preset.gain : 0.0001;
    try {
      ambientNodes.gain.gain.cancelScheduledValues(ctx.currentTime);
      ambientNodes.gain.gain.setTargetAtTime(target, ctx.currentTime, 0.08);
    } catch {
      // Ignore context state race
    }
  }

  function startAmbientBed(biome = currentBiome) {
    currentBiome = biome || "creek";
    if (!sessionActive || pageHidden || isMuted()) return;
    const audioCtx = ensureCtx();
    if (!audioCtx) return;

    const preset = BIOME_AMBIENT_PRESETS[currentBiome] || BIOME_AMBIENT_PRESETS.creek;
    if (ambientNodes) {
      try {
        ambientNodes.filter.type = preset.filterType;
        ambientNodes.filter.frequency.setTargetAtTime(preset.freq, audioCtx.currentTime, 0.12);
        ambientNodes.filter.Q.setTargetAtTime(preset.q, audioCtx.currentTime, 0.12);
        ambientNodes.lfo.frequency.setTargetAtTime(preset.lfoHz, audioCtx.currentTime, 0.12);
        ambientNodes.lfoGain.gain.setTargetAtTime(preset.lfoDepth, audioCtx.currentTime, 0.12);
        syncAmbientGain();
        return;
      } catch {
        stopAmbientBed();
      }
    }

    try {
      const src = audioCtx.createBufferSource();
      src.buffer = getPinkNoiseBuffer(audioCtx);
      src.loop = true;

      const filter = audioCtx.createBiquadFilter();
      filter.type = preset.filterType;
      filter.frequency.value = preset.freq;
      filter.Q.value = preset.q;

      const lfo = audioCtx.createOscillator();
      lfo.type = "sine";
      lfo.frequency.value = preset.lfoHz;

      const lfoGain = audioCtx.createGain();
      lfoGain.gain.value = preset.lfoDepth;
      lfo.connect(lfoGain);
      lfoGain.connect(filter.frequency);

      const gain = audioCtx.createGain();
      gain.gain.setValueAtTime(0.0001, audioCtx.currentTime);
      gain.gain.setTargetAtTime(preset.gain, audioCtx.currentTime, 0.18);

      src.connect(filter);
      filter.connect(gain);
      gain.connect(audioCtx.destination);

      src.start();
      lfo.start();
      ambientNodes = { src, filter, lfo, lfoGain, gain };
    } catch {
      ambientNodes = null;
    }
  }

  function stopAmbientBed() {
    if (!ambientNodes) return;
    const nodes = ambientNodes;
    ambientNodes = null;
    try {
      if (ctx) {
        nodes.gain.gain.cancelScheduledValues(ctx.currentTime);
        nodes.gain.gain.setTargetAtTime(0.0001, ctx.currentTime, 0.04);
      }
      setTimeout(() => {
        try {
          nodes.src.stop();
          nodes.lfo.stop();
          nodes.src.disconnect();
          nodes.gain.disconnect();
        } catch {
          // Ignore cleanup errors
        }
      }, 140);
    } catch {
      // Ignore
    }
  }

  function stopDragWhine() {
    if (!dragNodes) return;
    const nodes = dragNodes;
    dragNodes = null;
    try {
      if (ctx) {
        nodes.master.gain.cancelScheduledValues(ctx.currentTime);
        nodes.master.gain.setTargetAtTime(0.0001, ctx.currentTime, 0.025);
      }
      setTimeout(() => {
        try {
          nodes.carrier.stop();
          nodes.ratchet.stop();
          nodes.carrier.disconnect();
          nodes.master.disconnect();
        } catch {
          // Ignore
        }
      }, 90);
    } catch {
      // Ignore
    }
  }

  function updateDragWhine(active, intensity = 0.6, rarityOrder = 3) {
    if (!active || !sessionActive || pageHidden || isMuted()) {
      stopDragWhine();
      return;
    }
    const audioCtx = ensureCtx();
    if (!audioCtx) return;

    const clamped = Math.max(0.15, Math.min(1, intensity));
    const baseFreq = 1280 + rarityOrder * 135 + clamped * 380;
    const ratchetHz = 36 + rarityOrder * 4.5 + clamped * 18;
    const targetVol = (0.016 + Math.min(0.028, rarityOrder * 0.0045)) * clamped;

    if (!dragNodes) {
      try {
        const carrier = audioCtx.createOscillator();
        carrier.type = "sawtooth";
        carrier.frequency.value = baseFreq;

        const filter = audioCtx.createBiquadFilter();
        filter.type = "bandpass";
        filter.frequency.value = baseFreq * 1.1;
        filter.Q.value = 4.2;

        const modGain = audioCtx.createGain();
        modGain.gain.value = 0.55;

        const ratchet = audioCtx.createOscillator();
        ratchet.type = "square";
        ratchet.frequency.value = ratchetHz;

        const ratchetDepth = audioCtx.createGain();
        ratchetDepth.gain.value = 0.45;
        ratchet.connect(ratchetDepth);
        ratchetDepth.connect(modGain.gain);

        const master = audioCtx.createGain();
        master.gain.setValueAtTime(0.0001, audioCtx.currentTime);
        master.gain.setTargetAtTime(targetVol, audioCtx.currentTime, 0.02);

        carrier.connect(filter);
        filter.connect(modGain);
        modGain.connect(master);
        master.connect(audioCtx.destination);

        carrier.start();
        ratchet.start();
        dragNodes = { carrier, filter, ratchet, master };
      } catch {
        dragNodes = null;
      }
      return;
    }

    try {
      const now = audioCtx.currentTime;
      dragNodes.carrier.frequency.setTargetAtTime(baseFreq, now, 0.03);
      dragNodes.filter.frequency.setTargetAtTime(baseFreq * 1.1, now, 0.03);
      dragNodes.ratchet.frequency.setTargetAtTime(ratchetHz, now, 0.03);
      dragNodes.master.gain.setTargetAtTime(targetVol, now, 0.03);
    } catch {
      stopDragWhine();
    }
  }

  function scheduleOsc({
    freq,
    endFreq = null,
    midFreq = null,
    midAt = 0.5,
    dur = 0.12,
    type = "triangle",
    vol = 0.07,
    delay = 0
  }) {
    if (pageHidden || isMuted()) return;
    const audioCtx = ensureCtx();
    if (!audioCtx) return;
    try {
      const t0 = audioCtx.currentTime + delay;
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(Math.max(20, freq), t0);
      if (midFreq && endFreq) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(20, midFreq), t0 + dur * midAt);
        osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), t0 + dur);
      } else if (endFreq) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), t0 + dur);
      }
      gain.gain.setValueAtTime(0.0001, t0);
      gain.gain.linearRampToValueAtTime(vol, t0 + Math.min(0.014, dur * 0.25));
      gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.start(t0);
      osc.stop(t0 + dur + 0.02);
    } catch {
      // Ignore pre-gesture restriction
    }
  }

  function scheduleFilteredNoise({
    dur = 0.18,
    vol = 0.07,
    delay = 0,
    filterType = "bandpass",
    startFreq = 900,
    endFreq = 900,
    q = 1.4
  }) {
    if (pageHidden || isMuted()) return;
    const audioCtx = ensureCtx();
    if (!audioCtx) return;
    try {
      const t0 = audioCtx.currentTime + delay;
      const src = audioCtx.createBufferSource();
      src.buffer = getPinkNoiseBuffer(audioCtx);
      const maxOffset = Math.max(0, src.buffer.duration - dur - 0.05);
      const offset = Math.random() * maxOffset;

      const filter = audioCtx.createBiquadFilter();
      filter.type = filterType;
      filter.Q.value = q;
      filter.frequency.setValueAtTime(Math.max(40, startFreq), t0);
      if (endFreq !== startFreq) {
        filter.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), t0 + dur);
      }

      const gain = audioCtx.createGain();
      gain.gain.setValueAtTime(0.0001, t0);
      gain.gain.linearRampToValueAtTime(vol, t0 + Math.min(0.018, dur * 0.2));
      gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);

      src.connect(filter);
      filter.connect(gain);
      gain.connect(audioCtx.destination);
      src.start(t0, offset, dur + 0.03);
      src.stop(t0 + dur + 0.04);
    } catch {
      // Ignore
    }
  }

  async function startSessionAudio(biome = "creek") {
    sessionActive = true;
    currentBiome = biome || "creek";
    ensureMidiSubscription();
    startAmbientBed(currentBiome);

    if (pageHidden || isMuted() || typeof window === "undefined") return;
    const myToken = (bgmToken += 1);
    const pendingFade = window.__funengBgmFadePromise;
    if (pendingFade) {
      await pendingFade.catch(() => {});
    }
    if (!sessionActive || pageHidden || isMuted() || myToken !== bgmToken) return;

    const player = getRuneScapeMidiPlayer();
    if (!player) return;
    midiPlayer = player;
    if (typeof player.setSoundFont === "function" && player.selectedSoundFont !== "osrs-hq") {
      void player.setSoundFont("osrs-hq");
    }
    void player.playUrl(FISHING_MIDI_URL, {
      volume: 0.2,
      loop: true,
      muted: isMuted(),
      sourceTag: FISHING_MIDI_TAG,
      label: "Fishing Zone Expedition",
      fileName: "fishing.mid",
      autoplay: true,
      force: true
    });
  }

  function stopSessionAudio({ forceStop = true } = {}) {
    sessionActive = false;
    bgmToken += 1;
    stopDragWhine();
    stopAmbientBed();
    const player = midiPlayer || (typeof window !== "undefined" ? getRuneScapeMidiPlayer() : null);
    if (player && (forceStop || player.sourceTag === FISHING_MIDI_TAG)) {
      if (player.sourceTag === FISHING_MIDI_TAG) {
        player.stop();
      }
    }
  }

  function setPageHidden(hidden) {
    const next = Boolean(hidden);
    if (pageHidden === next) return;
    pageHidden = next;
    if (pageHidden) {
      stopDragWhine();
      syncAmbientGain();
      const player = midiPlayer || (typeof window !== "undefined" ? getRuneScapeMidiPlayer() : null);
      if (player && player.sourceTag === FISHING_MIDI_TAG && player.status === "playing") {
        player.pause();
      }
      if (ctx && ctx.state === "running") {
        ctx.suspend().catch(() => {});
      }
    } else if (sessionActive) {
      if (ctx && ctx.state === "suspended" && !isMuted()) {
        ctx.resume().catch(() => {});
      }
      startAmbientBed(currentBiome);
      if (!isMuted()) {
        const player = midiPlayer || (typeof window !== "undefined" ? getRuneScapeMidiPlayer() : null);
        if (player && player.sourceTag === FISHING_MIDI_TAG && player.status === "paused") {
          void player.resume();
        } else {
          void startSessionAudio(currentBiome);
        }
      }
    }
  }

  function toggleLocalMute() {
    localMuted = !localMuted;
    const player = midiPlayer || (typeof window !== "undefined" ? getRuneScapeMidiPlayer() : null);
    if (!localMuted) {
      // If user explicitly unmutes inside Fishing Zone while hub/midi was muted, unmute MIDI transiently
      if (player && player.muted) {
        player.setMuted(false, { persist: false });
      }
      if (sessionActive && !pageHidden) {
        void startSessionAudio(currentBiome);
      }
    } else {
      stopDragWhine();
      syncAmbientGain();
      if (player && player.sourceTag === FISHING_MIDI_TAG) {
        player.pause();
      }
    }
    return isMuted();
  }

  return {
    ensureCtx,
    isMuted,
    toggleLocalMute,
    startSessionAudio,
    stopSessionAudio,
    setPageHidden,
    setBiome(biome) {
      currentBiome = biome || "creek";
      if (sessionActive) startAmbientBed(currentBiome);
    },
    updateDragWhine,
    stopDragWhine,

    playWindup() {
      scheduleOsc({ freq: 165, endFreq: 225, dur: 0.11, type: "sine", vol: 0.032 });
    },

    playCastWhoosh(power = 0.7, rodTier = 1) {
      const p = Math.max(0.15, Math.min(1, power));
      const dur = 0.15 + p * 0.11;
      scheduleFilteredNoise({
        dur,
        vol: 0.065 + p * 0.04,
        filterType: "bandpass",
        startFreq: 320,
        endFreq: 1350 + p * 1100,
        q: 2.1
      });
      scheduleOsc({
        freq: 210,
        endFreq: 560 + p * 440,
        dur: dur * 0.85,
        type: "triangle",
        vol: 0.055
      });
      if (rodTier === 3) {
        // Shimmering celestial starlight chime on Tier 3 casts
        const chime = [1318.51, 1760.0, 2637.02];
        chime.forEach((f, idx) => {
          scheduleOsc({
            freq: f,
            endFreq: f * 1.015,
            dur: 0.24,
            type: "sine",
            vol: 0.038,
            delay: 0.03 + idx * 0.042
          });
        });
      }
    },

    playSplashdown(intensity = 0.8) {
      const k = Math.max(0.3, Math.min(1.2, intensity));
      // Helmholtz resonant water plop: pitch dips then rises as air cavity collapses
      scheduleOsc({
        freq: 410,
        midFreq: 145,
        endFreq: 540,
        midAt: 0.34,
        dur: 0.12,
        type: "sine",
        vol: 0.075 * k
      });
      scheduleFilteredNoise({
        dur: 0.22 * k,
        vol: 0.075 * k,
        filterType: "bandpass",
        startFreq: 1350,
        endFreq: 620,
        q: 1.3,
        delay: 0.01
      });
      // Staggered bubble pops
      scheduleOsc({ freq: 720, endFreq: 1080, dur: 0.048, type: "sine", vol: 0.038 * k, delay: 0.09 });
      scheduleOsc({ freq: 860, endFreq: 1290, dur: 0.042, type: "sine", vol: 0.03 * k, delay: 0.155 });
    },

    playNibble() {
      scheduleOsc({ freq: 940, endFreq: 1360, dur: 0.055, type: "sine", vol: 0.048 });
      scheduleFilteredNoise({
        dur: 0.05,
        vol: 0.025,
        filterType: "highpass",
        startFreq: 1800,
        endFreq: 2400,
        q: 1.0
      });
    },

    playDip() {
      scheduleOsc({
        freq: 360,
        midFreq: 195,
        endFreq: 420,
        midAt: 0.45,
        dur: 0.1,
        type: "sine",
        vol: 0.058
      });
      scheduleFilteredNoise({
        dur: 0.09,
        vol: 0.035,
        filterType: "bandpass",
        startFreq: 950,
        endFreq: 680,
        q: 1.4
      });
    },

    playStrike() {
      // Sharp strike alarm bell + plunge splash
      scheduleOsc({ freq: 1174.66, endFreq: 1182, dur: 0.16, type: "triangle", vol: 0.095 });
      scheduleOsc({ freq: 1760.0, endFreq: 1768, dur: 0.22, type: "sine", vol: 0.08, delay: 0.045 });
      scheduleOsc({ freq: 2349.32, dur: 0.14, type: "sine", vol: 0.045, delay: 0.05 });
      scheduleFilteredNoise({
        dur: 0.26,
        vol: 0.095,
        filterType: "bandpass",
        startFreq: 1500,
        endFreq: 520,
        q: 1.1
      });
    },

    playReelClick(speedNorm = 0.6) {
      const s = Math.max(0.1, Math.min(1.4, speedNorm));
      scheduleOsc({
        freq: 520 + s * 280 + (Math.random() - 0.5) * 35,
        endFreq: 310 + s * 140,
        dur: 0.022,
        type: "triangle",
        vol: 0.038
      });
      scheduleFilteredNoise({
        dur: 0.016,
        vol: 0.024,
        filterType: "highpass",
        startFreq: 2200,
        endFreq: 2800,
        q: 1.2
      });
    },

    playWaterDrip() {
      scheduleOsc({ freq: 1120, endFreq: 1580, dur: 0.045, type: "sine", vol: 0.02 });
    },

    playBreach() {
      scheduleFilteredNoise({
        dur: 0.34,
        vol: 0.09,
        filterType: "bandpass",
        startFreq: 700,
        endFreq: 1900,
        q: 1.1
      });
      scheduleOsc({ freq: 330, endFreq: 880, dur: 0.26, type: "triangle", vol: 0.055, delay: 0.03 });
    },

    playCatchFanfare(rarityId = "common") {
      stopDragWhine();
      const spec = FANFARE_SCALES[rarityId] || FANFARE_SCALES.common;
      spec.notes.forEach((f, idx) => {
        const d = idx * spec.step;
        const isLast = idx === spec.notes.length - 1;
        const noteDur = isLast ? spec.dur * 1.75 : spec.dur;
        scheduleOsc({
          freq: f,
          dur: noteDur,
          type: spec.wave,
          vol: 0.078,
          delay: d
        });
        if (spec.harmony && idx >= 1) {
          scheduleOsc({
            freq: f * 0.75,
            dur: noteDur,
            type: "triangle",
            vol: 0.045,
            delay: d
          });
        }
      });
      if (spec.celestial) {
        const endAt = spec.notes.length * spec.step;
        [1046.5, 1318.51, 1567.98, 2093.0].forEach((cf, i) => {
          scheduleOsc({
            freq: cf,
            endFreq: cf * 1.008,
            dur: 0.55,
            type: "sine",
            vol: 0.042,
            delay: endAt + i * 0.03
          });
        });
      }
    },

    playEscape() {
      stopDragWhine();
      scheduleOsc({ freq: 392, endFreq: 330, dur: 0.14, type: "sawtooth", vol: 0.055, delay: 0 });
      scheduleOsc({ freq: 293.66, endFreq: 196, dur: 0.25, type: "sawtooth", vol: 0.055, delay: 0.13 });
    },

    playTimesUp() {
      stopDragWhine();
      [783.99, 659.25, 523.25].forEach((f, idx) => {
        scheduleOsc({ freq: f, dur: 0.22, type: "triangle", vol: 0.08, delay: idx * 0.15 });
      });
    },

    dispose() {
      stopSessionAudio({ forceStop: true });
      if (unsubMidi) {
        unsubMidi();
        unsubMidi = null;
      }
    }
  };
}
