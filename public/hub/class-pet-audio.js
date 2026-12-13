/**
 * Class Pet Sanctuary — AAA Procedural Web Audio SFX & Habitat Soundscape Engine
 * ------------------------------------------------------------------------------
 * - Zero external audio bloat; 100% real-time multi-layered Web Audio synthesis
 * - Master soft-knee DynamicsCompressor + warm shimmer delay send (iPad speaker safe)
 * - Respects Hub mute (arcade_muted), RuneScape MIDI player mute, visibility, & local toggle
 * - 5 Living Habitat Ambient Soundscapes (Sunny Fort, Rainy Soggy Fort, Shark Tank, UFO Bridge, HK Disneyland)
 * - Stage-aware character voice/foley, dual-formant rubber chicken honk, chomp sync, & JRPG evolution symphony
 */

import { getRuneScapeMidiPlayer } from "./rs-midi-player.js?v=5";

function readHubArcadeMuted() {
  try {
    return typeof localStorage !== "undefined" && localStorage.getItem("arcade_muted") === "1";
  } catch {
    return false;
  }
}

export function createClassPetAudioEngine() {
  let ctx = null;
  let masterBus = null;
  let shimmerBus = null;
  let noiseBuf = null;
  let pinkNoiseBuf = null;

  let localMuted = false;
  let mounted = false;
  let currentHabitat = "box_fort";
  let currentSoggy = false;

  let ambientCleanup = null;
  let ambientTimer = null;

  function isMuted() {
    if (localMuted || readHubArcadeMuted()) return true;
    try {
      const midi = typeof window !== "undefined" ? getRuneScapeMidiPlayer?.() : null;
      if (midi && midi.muted) return true;
    } catch {
      // ignore
    }
    return false;
  }

  function ensureCtx() {
    if (typeof window === "undefined") return null;
    if (!ctx) {
      const AudioCtor = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtor) return null;
      ctx = new AudioCtor();

      const comp = ctx.createDynamicsCompressor();
      comp.threshold.value = -14;
      comp.knee.value = 16;
      comp.ratio.value = 4;
      comp.attack.value = 0.003;
      comp.release.value = 0.18;

      const outGain = ctx.createGain();
      outGain.gain.value = 0.88;
      comp.connect(outGain);
      outGain.connect(ctx.destination);
      masterBus = comp;

      // Subtle studio shimmer slap-delay bus for magical / celestial cues
      const delay = ctx.createDelay(0.5);
      delay.delayTime.value = 0.092;
      const fb = ctx.createGain();
      fb.gain.value = 0.24;
      const damp = ctx.createBiquadFilter();
      damp.type = "lowpass";
      damp.frequency.value = 2600;
      const wet = ctx.createGain();
      wet.gain.value = 0.22;

      delay.connect(damp);
      damp.connect(fb);
      fb.connect(delay);
      damp.connect(wet);
      wet.connect(masterBus);
      shimmerBus = delay;
    }
    if (ctx.state === "suspended" && !document.hidden && !isMuted()) {
      ctx.resume().catch(() => {});
    }
    return ctx;
  }

  function getWhiteNoiseBuffer(ac) {
    if (noiseBuf && noiseBuf.sampleRate === ac.sampleRate) return noiseBuf;
    const len = ac.sampleRate * 2;
    noiseBuf = ac.createBuffer(1, len, ac.sampleRate);
    const ch = noiseBuf.getChannelData(0);
    for (let i = 0; i < len; i += 1) {
      ch[i] = Math.random() * 2 - 1;
    }
    return noiseBuf;
  }

  function getPinkNoiseBuffer(ac) {
    if (pinkNoiseBuf && pinkNoiseBuf.sampleRate === ac.sampleRate) return pinkNoiseBuf;
    const len = ac.sampleRate * 3;
    pinkNoiseBuf = ac.createBuffer(1, len, ac.sampleRate);
    const ch = pinkNoiseBuf.getChannelData(0);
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
      ch[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.045;
      b6 = white * 0.115926;
    }
    return pinkNoiseBuf;
  }

  function playVoice({
    freq = 440,
    endFreq = null,
    midFreq = null,
    midAt = 0.5,
    dur = 0.16,
    delay = 0,
    type = "triangle",
    vol = 0.08,
    attack = 0.008,
    pan = 0,
    shimmer = false,
    vibratoHz = 0,
    vibratoDepth = 0
  } = {}) {
    if (isMuted() || (typeof document !== "undefined" && document.hidden)) return;
    const ac = ensureCtx();
    if (!ac || !masterBus) return;
    try {
      const t0 = ac.currentTime + delay;
      const osc = ac.createOscillator();
      osc.type = type;
      osc.frequency.setValueAtTime(Math.max(24, freq), t0);
      if (midFreq) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(24, midFreq), t0 + dur * midAt);
      }
      if (endFreq) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(24, endFreq), t0 + dur);
      }

      let lfo = null;
      if (vibratoHz > 0 && vibratoDepth > 0) {
        lfo = ac.createOscillator();
        const lfoGain = ac.createGain();
        lfo.frequency.setValueAtTime(vibratoHz, t0);
        lfoGain.gain.setValueAtTime(vibratoDepth, t0);
        lfo.connect(lfoGain);
        lfoGain.connect(osc.frequency);
        lfo.start(t0);
        lfo.stop(t0 + dur + 0.04);
      }

      const g = ac.createGain();
      const atk = Math.min(attack, dur * 0.35);
      g.gain.setValueAtTime(0.0005, t0);
      g.gain.linearRampToValueAtTime(vol, t0 + atk);
      g.gain.exponentialRampToValueAtTime(0.0004, t0 + dur);

      let tailNode = g;
      if (pan !== 0 && typeof ac.createStereoPanner === "function") {
        const panner = ac.createStereoPanner();
        panner.pan.setValueAtTime(Math.max(-1, Math.min(1, pan)), t0);
        g.connect(panner);
        tailNode = panner;
      }

      osc.connect(g);
      tailNode.connect(masterBus);
      if (shimmer && shimmerBus) {
        tailNode.connect(shimmerBus);
      }
      osc.start(t0);
      osc.stop(t0 + dur + 0.03);
    } catch {
      // ignore pre-gesture block
    }
  }

  function playFilteredNoise({
    dur = 0.1,
    delay = 0,
    filterType = "bandpass",
    freq = 1200,
    endFreq = null,
    q = 2.0,
    vol = 0.07,
    attack = 0.005,
    pink = false,
    shimmer = false
  } = {}) {
    if (isMuted() || (typeof document !== "undefined" && document.hidden)) return;
    const ac = ensureCtx();
    if (!ac || !masterBus) return;
    try {
      const t0 = ac.currentTime + delay;
      const src = ac.createBufferSource();
      src.buffer = pink ? getPinkNoiseBuffer(ac) : getWhiteNoiseBuffer(ac);
      src.loop = true;

      const flt = ac.createBiquadFilter();
      flt.type = filterType;
      flt.frequency.setValueAtTime(freq, t0);
      if (endFreq) {
        flt.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), t0 + dur);
      }
      flt.Q.setValueAtTime(q, t0);

      const g = ac.createGain();
      g.gain.setValueAtTime(0.0005, t0);
      g.gain.linearRampToValueAtTime(vol, t0 + Math.min(attack, dur * 0.4));
      g.gain.exponentialRampToValueAtTime(0.0004, t0 + dur);

      src.connect(flt);
      flt.connect(g);
      g.connect(masterBus);
      if (shimmer && shimmerBus) g.connect(shimmerBus);
      src.start(t0, Math.random() * 0.8);
      src.stop(t0 + dur + 0.03);
    } catch {
      // ignore
    }
  }

  // -------------------------------------------------------------------------
  // Living Habitat Ambient Bed (Lightweight Zero-Churn Scheduled Nodes)
  // -------------------------------------------------------------------------
  function stopAmbient() {
    if (ambientTimer) {
      clearInterval(ambientTimer);
      ambientTimer = null;
    }
    if (ambientCleanup) {
      try {
        ambientCleanup();
      } catch {
        // ignore
      }
      ambientCleanup = null;
    }
  }

  function startAmbient() {
    stopAmbient();
    if (!mounted || isMuted() || (typeof document !== "undefined" && document.hidden)) return;
    const ac = ensureCtx();
    if (!ac || !masterBus || ac.state !== "running") return;

    try {
      const nodesToStop = [];
      const ambGain = ac.createGain();
      ambGain.gain.setValueAtTime(0.0005, ac.currentTime);

      if (currentHabitat === "shark_tank") {
        // Deep-sea muffled aquatic current + periodic Helmholtz bubble bloops
        const src = ac.createBufferSource();
        src.buffer = getPinkNoiseBuffer(ac);
        src.loop = true;
        const lp = ac.createBiquadFilter();
        lp.type = "lowpass";
        lp.frequency.value = 230;
        lp.Q.value = 1.4;
        const lfo = ac.createOscillator();
        const lfoG = ac.createGain();
        lfo.frequency.value = 0.18;
        lfoG.gain.value = 85;
        lfo.connect(lfoG);
        lfoG.connect(lp.frequency);
        src.connect(lp);
        lp.connect(ambGain);
        ambGain.gain.linearRampToValueAtTime(0.035, ac.currentTime + 0.8);
        ambGain.connect(masterBus);
        src.start();
        lfo.start();
        nodesToStop.push(src, lfo);

        ambientTimer = setInterval(() => {
          if (isMuted() || document.hidden) return;
          const base = 320 + Math.random() * 240;
          playVoice({ freq: base, endFreq: base * 1.95, dur: 0.085, type: "sine", vol: 0.022, pan: (Math.random() - 0.5) * 0.6 });
        }, 2800);
      } else if (currentHabitat === "ufo_station") {
        // Warm retro-sci-fi orbital bridge harmonic pad + crystal radar pings
        const o1 = ac.createOscillator();
        const o2 = ac.createOscillator();
        o1.type = "sine";
        o2.type = "triangle";
        o1.frequency.value = 110;
        o2.frequency.value = 164.81;
        const lp = ac.createBiquadFilter();
        lp.type = "lowpass";
        lp.frequency.value = 340;
        o1.connect(lp);
        o2.connect(lp);
        lp.connect(ambGain);
        ambGain.gain.linearRampToValueAtTime(0.016, ac.currentTime + 1.0);
        ambGain.connect(masterBus);
        o1.start();
        o2.start();
        nodesToStop.push(o1, o2);

        const pingNotes = [1046.5, 1318.5, 1567.98, 1975.5];
        ambientTimer = setInterval(() => {
          if (isMuted() || document.hidden) return;
          const f = pingNotes[Math.floor(Math.random() * pingNotes.length)];
          playVoice({ freq: f, dur: 0.24, type: "sine", vol: 0.016, shimmer: true, pan: (Math.random() - 0.5) * 0.7 });
        }, 3400);
      } else if (currentHabitat === "hk_disneyland") {
        // Magical twilight celesta starlight twinkles (fireworks trigger dynamically from canvas!)
        const celesta = [523.25, 659.25, 783.99, 987.77, 1046.5, 1318.51];
        ambientTimer = setInterval(() => {
          if (isMuted() || document.hidden) return;
          const f = celesta[Math.floor(Math.random() * celesta.length)];
          playVoice({ freq: f, dur: 0.32, type: "sine", vol: 0.018, shimmer: true, pan: (Math.random() - 0.5) * 0.6 });
        }, 2600);
      } else if (currentSoggy) {
        // Soggy Cardboard Box Fort: gentle classroom window rainstorm + tin-bucket drips!
        const src = ac.createBufferSource();
        src.buffer = getPinkNoiseBuffer(ac);
        src.loop = true;
        const bp = ac.createBiquadFilter();
        bp.type = "bandpass";
        bp.frequency.value = 950;
        bp.Q.value = 0.75;
        src.connect(bp);
        bp.connect(ambGain);
        ambGain.gain.linearRampToValueAtTime(0.032, ac.currentTime + 0.7);
        ambGain.connect(masterBus);
        src.start();
        nodesToStop.push(src);

        ambientTimer = setInterval(() => {
          if (isMuted() || document.hidden) return;
          // Tin-bucket resonant water plink
          const f = 680 + Math.random() * 190;
          playVoice({ freq: f, endFreq: f * 1.48, dur: 0.07, type: "sine", vol: 0.025, shimmer: true });
        }, 2200);
      } else {
        // Sunny Cardboard Box Fort: warm gentle classroom wind-chime harmonics
        const chimes = [587.33, 659.25, 783.99, 880.0, 1046.5];
        ambientTimer = setInterval(() => {
          if (isMuted() || document.hidden) return;
          const f = chimes[Math.floor(Math.random() * chimes.length)];
          playVoice({ freq: f, dur: 0.28, type: "triangle", vol: 0.014, shimmer: true });
        }, 4200);
      }

      ambientCleanup = () => {
        const now = ac.currentTime;
        try {
          ambGain.gain.cancelScheduledValues(now);
          ambGain.gain.setValueAtTime(ambGain.gain.value || 0.01, now);
          ambGain.gain.linearRampToValueAtTime(0.0001, now + 0.12);
        } catch {
          // ignore
        }
        setTimeout(() => {
          for (const n of nodesToStop) {
            try {
              n.stop();
              n.disconnect();
            } catch {
              // ignore
            }
          }
          try {
            ambGain.disconnect();
          } catch {
            // ignore
          }
        }, 150);
      };
    } catch {
      // ignore
    }
  }

  // -------------------------------------------------------------------------
  // Production Sound Effects Library
  // -------------------------------------------------------------------------
  const sfx = {
    water() {
      // Crystal ice clink
      playVoice({ freq: 2860, dur: 0.06, type: "sine", vol: 0.04, delay: 0.01 });
      playVoice({ freq: 3640, dur: 0.05, type: "sine", vol: 0.035, delay: 0.055 });
      // 3 Helmholtz resonant water-gulp sweeps
      [270, 320, 380].forEach((f, i) => {
        playVoice({
          freq: f,
          endFreq: f * 2.05,
          dur: 0.115,
          delay: 0.08 + i * 0.105,
          type: "sine",
          vol: 0.095
        });
        playFilteredNoise({
          dur: 0.07,
          delay: 0.08 + i * 0.105,
          freq: 900 + i * 250,
          endFreq: 1800,
          q: 3.2,
          vol: 0.035
        });
      });
      // Refreshing hydration C-add9 bell chord
      [523.25, 659.25, 783.99, 1174.66].forEach((f, i) => {
        playVoice({ freq: f, dur: 0.24, delay: 0.41 + i * 0.035, type: "triangle", vol: 0.052, shimmer: true });
      });
    },

    boba() {
      // Straw slurp sweep
      playFilteredNoise({ dur: 0.18, delay: 0, freq: 520, endFreq: 2100, q: 3.5, vol: 0.065 });
      // 4 Bouncy tapioca pearl pops!
      [380, 470, 560, 690].forEach((f, i) => {
        playVoice({
          freq: f * 0.55,
          endFreq: f * 1.75,
          dur: 0.065,
          delay: 0.14 + i * 0.065,
          type: "sine",
          vol: 0.095
        });
      });
      // Turbo 32-bit electric energy arpeggio
      [587.33, 739.99, 880.0, 1174.66, 1479.98].forEach((f, i) => {
        playVoice({
          freq: f,
          dur: 0.16,
          delay: 0.4 + i * 0.048,
          type: "square",
          vol: 0.042,
          shimmer: true,
          pan: (i - 2) * 0.2
        });
      });
    },

    eat() {
      // 3 Crisp savory Siu Mai bites (crunch noise + warm low-mid thump + cute nom chirp)
      [0, 0.145, 0.29].forEach((d, i) => {
        playFilteredNoise({ dur: 0.085, delay: d, freq: 1250 + i * 260, q: 1.9, vol: 0.095 });
        playVoice({ freq: 185 + i * 25, endFreq: 95, dur: 0.075, delay: d, type: "triangle", vol: 0.085 });
        playVoice({ freq: 440 + i * 60, endFreq: 590 + i * 70, dur: 0.07, delay: d + 0.03, type: "sine", vol: 0.055 });
      });
      // Happy culinary satisfaction chord
      [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => {
        playVoice({ freq: f, dur: 0.19, delay: 0.44 + i * 0.052, type: "triangle", vol: 0.068, shimmer: true });
      });
    },

    drink() {
      // Smart alias if catalog calls sfx: "drink"
      sfx.water();
    },

    goldenApple() {
      // Enchanted 8-note Lydian golden harp glissando + stereo shimmer swell
      const lydian = [523.25, 587.33, 659.25, 739.99, 783.99, 880.0, 987.77, 1046.5, 1318.51, 1567.98];
      lydian.forEach((f, i) => {
        playVoice({
          freq: f,
          dur: 0.34,
          delay: i * 0.048,
          type: i % 2 === 0 ? "triangle" : "sine",
          vol: 0.068,
          shimmer: true,
          pan: Math.sin(i * 0.8) * 0.55
        });
      });
      // Warm choir fifth pad underneath
      playVoice({ freq: 261.63, dur: 0.78, delay: 0.08, type: "sine", vol: 0.07, attack: 0.12, shimmer: true });
      playVoice({ freq: 392.0, dur: 0.78, delay: 0.08, type: "triangle", vol: 0.055, attack: 0.12, shimmer: true });
    },

    play() {
      // Authentic Dual-Formant Comedy Screaming Rubber Chicken HONK-SQUEAK!
      if (isMuted() || (typeof document !== "undefined" && document.hidden)) return;
      const ac = ensureCtx();
      if (!ac || !masterBus) return;
      try {
        const t0 = ac.currentTime;
        // Squeeze IN honk (0.00 -> 0.18s) + Dramatic release SQUEEEAAAK (0.20 -> 0.58s)
        const honks = [
          { start: 0.0, dur: 0.17, f0: 285, fMid: 540, f1: 460, vol: 0.11 },
          { start: 0.19, dur: 0.38, f0: 510, fMid: 430, f1: 215, vol: 0.125 }
        ];
        for (const h of honks) {
          const hs = t0 + h.start;
          const osc = ac.createOscillator();
          osc.type = "sawtooth";
          osc.frequency.setValueAtTime(h.f0, hs);
          osc.frequency.exponentialRampToValueAtTime(h.fMid, hs + h.dur * 0.35);
          osc.frequency.exponentialRampToValueAtTime(h.f1, hs + h.dur);

          // Nasal chicken vibrato wobble
          const vib = ac.createOscillator();
          const vibG = ac.createGain();
          vib.frequency.setValueAtTime(22, hs);
          vibG.gain.setValueAtTime(16, hs);
          vib.connect(vibG);
          vibG.connect(osc.frequency);

          // Dual vocal-tract nasal formant filters (F1 ~ 760Hz, F2 ~ 1980Hz)
          const fA = ac.createBiquadFilter();
          fA.type = "bandpass";
          fA.frequency.setValueAtTime(760, hs);
          fA.Q.value = 3.8;

          const fB = ac.createBiquadFilter();
          fB.type = "bandpass";
          fB.frequency.setValueAtTime(1980, hs);
          fB.Q.value = 5.2;

          const g = ac.createGain();
          g.gain.setValueAtTime(0.0005, hs);
          g.gain.linearRampToValueAtTime(h.vol, hs + 0.025);
          g.gain.exponentialRampToValueAtTime(0.0005, hs + h.dur);

          osc.connect(fA);
          osc.connect(fB);
          fA.connect(g);
          fB.connect(g);
          g.connect(masterBus);

          osc.start(hs);
          vib.start(hs);
          osc.stop(hs + h.dur + 0.03);
          vib.stop(hs + h.dur + 0.03);
        }
      } catch {
        // ignore
      }
      // Playful bounce boing tail
      playVoice({ freq: 330, endFreq: 880, dur: 0.16, delay: 0.56, type: "triangle", vol: 0.065 });
    },

    pet() {
      // Soft plush hand-rub brush whooshes
      playFilteredNoise({ dur: 0.15, delay: 0.0, freq: 720, endFreq: 1180, q: 1.6, vol: 0.042 });
      playFilteredNoise({ dur: 0.15, delay: 0.2, freq: 1120, endFreq: 740, q: 1.6, vol: 0.038 });
      // Cozy purring vibrato trill
      playVoice({
        freq: 293.66,
        endFreq: 349.23,
        dur: 0.26,
        delay: 0.03,
        type: "sine",
        vol: 0.065,
        vibratoHz: 19,
        vibratoDepth: 11
      });
      // Warm ascending heart-bell dyad
      playVoice({ freq: 698.46, endFreq: 880, dur: 0.18, delay: 0.22, type: "triangle", vol: 0.072, shimmer: true });
      playVoice({ freq: 1046.5, dur: 0.24, delay: 0.33, type: "sine", vol: 0.075, shimmer: true });
    },

    tap(stageNum = 2) {
      if (stageNum === 1) {
        // Mystery Egg: hollow shell double-knock + mystical inner rune bell
        playVoice({ freq: 420, endFreq: 190, dur: 0.048, delay: 0, type: "triangle", vol: 0.1 });
        playVoice({ freq: 510, endFreq: 230, dur: 0.048, delay: 0.085, type: "triangle", vol: 0.09 });
        playVoice({ freq: 1174.66, dur: 0.22, delay: 0.14, type: "sine", vol: 0.055, shimmer: true });
      } else if (stageNum === 2) {
        // Baby Blob: elastic water-jelly bloop-boing!
        playVoice({ freq: 290, midFreq: 720, midAt: 0.45, endFreq: 520, dur: 0.14, type: "sine", vol: 0.095 });
        playVoice({ freq: 587.33, endFreq: 987.77, dur: 0.12, delay: 0.09, type: "triangle", vol: 0.065 });
      } else if (stageNum === 3) {
        // Sprout Knight: crisp wooden pencil-sword swish + brave heroic squeak!
        playFilteredNoise({ dur: 0.09, delay: 0, freq: 1500, endFreq: 650, q: 2.2, vol: 0.06 });
        playVoice({ freq: 523.25, endFreq: 783.99, dur: 0.09, delay: 0.04, type: "square", vol: 0.048 });
        playVoice({ freq: 1046.5, dur: 0.14, delay: 0.11, type: "triangle", vol: 0.075 });
      } else if (stageNum === 4) {
        // Robo-Dragon: cybernetic R2 servo chirp + plasma vent shimmer
        playVoice({ freq: 920, midFreq: 1480, midAt: 0.4, endFreq: 1120, dur: 0.11, type: "square", vol: 0.045 });
        playVoice({ freq: 1760, endFreq: 1320, dur: 0.09, delay: 0.1, type: "sine", vol: 0.065, shimmer: true });
      } else {
        // Cosmic Phoenix: crystalline celestial bird trill + starlight harmonic
        [1046.5, 1318.51, 1567.98, 2093.0].forEach((f, i) => {
          playVoice({
            freq: f,
            dur: 0.16,
            delay: i * 0.042,
            type: "sine",
            vol: 0.06,
            shimmer: true,
            vibratoHz: 14,
            vibratoDepth: 15
          });
        });
      }
    },

    coin() {
      playVoice({ freq: 987.77, dur: 0.085, delay: 0, type: "square", vol: 0.052 });
      playVoice({ freq: 1318.51, dur: 0.22, delay: 0.075, type: "square", vol: 0.058, shimmer: true });
      playVoice({ freq: 2637.02, dur: 0.15, delay: 0.08, type: "sine", vol: 0.035 });
    },

    donate() {
      sfx.coin();
      // Ceramic piggy-bank coin rattle cascade
      [1567.98, 1760, 2093].forEach((f, i) => {
        playVoice({ freq: f, dur: 0.07, delay: 0.19 + i * 0.055, type: "triangle", vol: 0.048, pan: (i - 1) * 0.35 });
      });
    },

    equip() {
      playFilteredNoise({ dur: 0.11, delay: 0, freq: 650, endFreq: 2200, q: 2.0, vol: 0.05 });
      [587.33, 739.99, 1174.66].forEach((f, i) => {
        playVoice({ freq: f, dur: 0.14, delay: 0.05 + i * 0.045, type: "triangle", vol: 0.06, shimmer: true });
      });
    },

    unlock() {
      const notes = [523.25, 659.25, 783.99, 1046.5, 1318.51, 1567.98];
      notes.forEach((f, i) => {
        playVoice({ freq: f, dur: 0.24, delay: i * 0.068, type: "square", vol: 0.05, shimmer: true });
        playVoice({ freq: f * 0.5, dur: 0.24, delay: i * 0.068, type: "triangle", vol: 0.055 });
      });
    },

    evolve() {
      // Buildup shimmer sweep (0.0 -> 0.48s)
      playVoice({ freq: 220, endFreq: 880, dur: 0.46, delay: 0, type: "sawtooth", vol: 0.045, shimmer: true });
      playFilteredNoise({ dur: 0.45, delay: 0, freq: 500, endFreq: 3200, q: 2.5, vol: 0.05, shimmer: true });

      // Glorious 32-bit JRPG Evolution Fanfare Arpeggio + Final Sustain Chord
      const fanfare = [
        { f: 523.25, d: 0.46, dur: 0.16 },
        { f: 659.25, d: 0.57, dur: 0.16 },
        { f: 783.99, d: 0.68, dur: 0.16 },
        { f: 1046.5, d: 0.79, dur: 0.22 },
        { f: 987.77, d: 0.98, dur: 0.14 },
        { f: 1046.5, d: 1.12, dur: 0.68 }
      ];
      for (const n of fanfare) {
        playVoice({ freq: n.f, dur: n.dur, delay: n.d, type: "square", vol: 0.058, shimmer: true });
        playVoice({ freq: n.f * 0.5, dur: n.dur, delay: n.d, type: "triangle", vol: 0.072, shimmer: true });
      }
      // Final chord harmony fifth + ninth + high sparkle
      [659.25, 783.99, 1318.51, 1567.98, 2093.0].forEach((f, i) => {
        playVoice({
          freq: f,
          dur: 0.75,
          delay: 1.12 + i * 0.03,
          type: i < 2 ? "triangle" : "sine",
          vol: 0.052,
          shimmer: true,
          pan: (i - 2) * 0.25
        });
      });
    },

    crown() {
      sfx.evolve();
    },

    fireworkBurst(pan = 0) {
      // Soft distant Disneyland firework pop + sparkling crackle shimmer!
      playVoice({ freq: 135, endFreq: 48, dur: 0.14, type: "sine", vol: 0.038, pan });
      playFilteredNoise({
        dur: 0.22,
        delay: 0.02,
        filterType: "bandpass",
        freq: 2400,
        endFreq: 1100,
        q: 1.4,
        vol: 0.022,
        shimmer: true
      });
    }
  };

  function handleVisibility() {
    if (typeof document === "undefined") return;
    if (document.hidden) {
      stopAmbient();
    } else if (mounted && !isMuted()) {
      startAmbient();
    }
  }

  return {
    sfx,
    isLocalMuted: () => localMuted,
    isMuted,
    setLocalMuted(next) {
      localMuted = Boolean(next);
      if (localMuted) {
        stopAmbient();
      } else if (mounted) {
        startAmbient();
      }
    },
    unlockFromGesture() {
      const ac = ensureCtx();
      if (ac && mounted && !ambientTimer && !ambientCleanup && !isMuted()) {
        startAmbient();
      }
    },
    setHabitat(habitatId, isSoggy = false) {
      const nextHab = habitatId || "box_fort";
      const nextSog = Boolean(isSoggy);
      if (nextHab === currentHabitat && nextSog === currentSoggy && (ambientTimer || ambientCleanup)) {
        return;
      }
      currentHabitat = nextHab;
      currentSoggy = nextSog;
      if (mounted && !isMuted()) {
        startAmbient();
      }
    },
    mount() {
      mounted = true;
      if (typeof document !== "undefined") {
        document.addEventListener("visibilitychange", handleVisibility);
      }
      startAmbient();
    },
    unmount() {
      mounted = false;
      if (typeof document !== "undefined") {
        document.removeEventListener("visibilitychange", handleVisibility);
      }
      stopAmbient();
    }
  };
}
