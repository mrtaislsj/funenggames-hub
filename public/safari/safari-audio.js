// Safari Zone One-Shot SFX Engine (Music/BGM is handled exclusively by the site-wide OSRS MIDI synth engine)
// Strictly ZERO external audio assets required, ZERO SVG/emojis.

import { getRuneScapeMidiPlayer } from "../hub/rs-midi-player.js?v=4";

export function createSafariAudio() {
  let ctx = null;
  let master = null;
  let muted = false;

  function ensureCtx() {
    if (muted) return null;
    if (!ctx && typeof window !== "undefined") {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return null;
      ctx = new AudioCtx();
      master = ctx.createGain();
      master.gain.value = 0.78;
      master.connect(ctx.destination);
    }
    if (ctx && ctx.state === "suspended") {
      ctx.resume().catch(() => {});
    }
    return ctx;
  }

  function playNote(freq, dur, type = "square", vol = 0.06, delay = 0, slideTo = null) {
    const c = ensureCtx();
    if (!c || !master) return;
    try {
      const t0 = c.currentTime + delay;
      const osc = c.createOscillator();
      const g = c.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(Math.max(24, freq), t0);
      if (slideTo) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(24, slideTo), t0 + dur * 0.9);
      }
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.linearRampToValueAtTime(vol, t0 + 0.012);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      osc.connect(g);
      g.connect(master);
      osc.start(t0);
      osc.stop(t0 + dur + 0.025);
    } catch {
      // Ignore autoplay restrictions prior to user gesture
    }
  }

  function playNoise(dur = 0.14, vol = 0.06, bandHz = 1400, q = 1.6, delay = 0) {
    const c = ensureCtx();
    if (!c || !master) return;
    try {
      const t0 = c.currentTime + delay;
      const len = Math.max(64, Math.floor(c.sampleRate * dur));
      const buf = c.createBuffer(1, len, c.sampleRate);
      const ch = buf.getChannelData(0);
      for (let i = 0; i < len; i += 1) {
        ch[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 1.35);
      }
      const src = c.createBufferSource();
      src.buffer = buf;
      const filter = c.createBiquadFilter();
      filter.type = "bandpass";
      filter.frequency.setValueAtTime(bandHz, t0);
      filter.Q.value = q;
      const g = c.createGain();
      g.gain.setValueAtTime(vol, t0);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      src.connect(filter);
      filter.connect(g);
      g.connect(master);
      src.start(t0);
    } catch {
      // Ignore
    }
  }

  // All BGM is handled exclusively by the site-wide OSRS MIDI synth engine.
  function stopBgm() {}
  function startBiomeBgm() {}
  function startBattleBgm({ isIntense = false } = {}) {
    if (muted) return;
    // Brief encounter alert stinger only (no competing oscillator BGM loop)
    const sweep = isIntense ? [523, 659, 784, 1046, 1318] : [392, 494, 587, 784];
    sweep.forEach((hz, i) => playNote(hz, 0.08, "triangle", 0.05, i * 0.045));
  }

  /**
   * Procedural Pokemon cry synthesizer deterministic per dexId (1..493).
   */
  function playPokemonCry(dexId = 25, isShiny = false) {
    const c = ensureCtx();
    if (!c || !master) return;
    const id = Math.max(1, Number(dexId) || 25);
    const baseHz = 210 + ((id * 53) % 470);
    const modHz = 140 + ((id * 97) % 520);
    const dur = 0.34 + ((id * 17) % 18) * 0.012;

    try {
      const t0 = c.currentTime;
      const carrier = c.createOscillator();
      const lfo = c.createOscillator();
      const lfoGain = c.createGain();
      const filter = c.createBiquadFilter();
      const out = c.createGain();

      carrier.type = id % 3 === 0 ? "sawtooth" : id % 2 === 0 ? "square" : "triangle";
      carrier.frequency.setValueAtTime(baseHz, t0);
      carrier.frequency.linearRampToValueAtTime(modHz, t0 + dur * 0.45);
      carrier.frequency.exponentialRampToValueAtTime(Math.max(95, baseHz * 0.78), t0 + dur);

      lfo.type = "sine";
      lfo.frequency.setValueAtTime(18 + (id % 22), t0);
      lfoGain.gain.setValueAtTime(34 + (id % 45), t0);
      lfo.connect(lfoGain);
      lfoGain.connect(carrier.frequency);

      filter.type = "bandpass";
      filter.frequency.setValueAtTime(baseHz * 2.1, t0);
      filter.Q.value = 2.2;

      out.gain.setValueAtTime(0.001, t0);
      out.gain.linearRampToValueAtTime(0.085, t0 + 0.025);
      out.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);

      carrier.connect(filter);
      filter.connect(out);
      out.connect(master);

      carrier.start(t0);
      lfo.start(t0);
      carrier.stop(t0 + dur + 0.03);
      lfo.stop(t0 + dur + 0.03);
    } catch {
      // Ignore
    }

    if (isShiny) {
      playShinySparkle(0.18);
    }
  }

  function playShinySparkle(delay = 0) {
    [1046.5, 1318.5, 1568.0, 2093.0, 2637.0].forEach((hz, i) => {
      playNote(hz, 0.13, "sine", 0.065, delay + i * 0.055);
    });
  }

  return {
    isMuted() {
      const midi = getRuneScapeMidiPlayer?.();
      return midi ? Boolean(midi.muted && muted) : muted;
    },
    setMuted(next) {
      muted = Boolean(next);
      const midi = getRuneScapeMidiPlayer?.();
      if (midi && typeof midi.setMuted === "function") {
        midi.setMuted(muted, { persist: false });
      }
      return muted;
    },
    unlock() {
      ensureCtx();
    },
    startBiomeBgm,
    startBattleBgm,
    stopBgm,
    playPokemonCry,
    playShinySparkle,
    playGrassRustle() {
      playNoise(0.11, 0.045, 2100 + Math.random() * 500, 1.9, 0);
    },
    playStep() {
      playNote(135 + Math.random() * 25, 0.045, "triangle", 0.035, 0, 85);
    },
    playHop() {
      playNote(230, 0.15, "sine", 0.07, 0, 520);
    },
    playBikeBell() {
      playNote(1760, 0.18, "sine", 0.075, 0);
      playNote(2349, 0.24, "sine", 0.075, 0.07);
    },
    playMachBoost() {
      playNote(240, 0.18, "sawtooth", 0.045, 0, 620);
      playNoise(0.14, 0.03, 1800, 1.4, 0.02);
    },
    playAcroWheelie() {
      playNote(330, 0.11, "triangle", 0.065, 0, 660);
      playNote(660, 0.12, "triangle", 0.055, 0.09, 880);
    },
    playFeederPlace() {
      [523.25, 659.25, 783.99, 1046.5].forEach((hz, i) => {
        playNote(hz, 0.14, "triangle", 0.065, i * 0.055);
      });
    },
    playBallThrow() {
      playNote(360, 0.28, "sine", 0.07, 0, 920);
      playNoise(0.12, 0.035, 2400, 1.5, 0);
    },
    playBallBeam() {
      playNote(980, 0.16, "square", 0.055, 0, 420);
      playNote(1320, 0.12, "sine", 0.05, 0.05, 660);
    },
    playBallBounce() {
      playNote(210, 0.07, "triangle", 0.065, 0, 110);
    },
    playBallWobble(idx = 1) {
      const base = 310 + idx * 36;
      playNote(base, 0.08, "sine", 0.065, 0, base * 1.18);
      playNote(base * 0.85, 0.07, "triangle", 0.05, 0.085);
    },
    playPokeblockToss() {
      playNote(480, 0.14, "triangle", 0.06, 0, 760);
      playNote(880, 0.11, "sine", 0.055, 0.12);
    },
    playGoNear() {
      playNote(180, 0.08, "triangle", 0.065, 0, 125);
      playNote(220, 0.08, "triangle", 0.065, 0.11, 155);
    },
    playCaptureFanfare() {
      stopBgm();
      const notes = [
        [523.25, 0.13, 0.0],
        [523.25, 0.13, 0.14],
        [523.25, 0.13, 0.28],
        [523.25, 0.26, 0.42],
        [415.30, 0.24, 0.70],
        [466.16, 0.24, 0.96],
        [523.25, 0.18, 1.22],
        [466.16, 0.11, 1.43],
        [523.25, 0.52, 1.56]
      ];
      notes.forEach(([hz, dur, d]) => {
        playNote(hz, dur, "square", 0.072, d);
        playNote(hz * 0.5, dur, "triangle", 0.06, d);
      });
    },
    playBreakFree() {
      playNote(520, 0.12, "sawtooth", 0.06, 0, 260);
      playNoise(0.16, 0.05, 1600, 1.2, 0.02);
    },
    playFlee() {
      playNote(440, 0.12, "triangle", 0.06, 0, 280);
      playNote(330, 0.18, "triangle", 0.055, 0.11, 175);
      playNoise(0.22, 0.045, 1900, 1.4, 0.04);
    }
  };
}
