// Zero-Asset Multi-Bank Procedural Web Audio Engine for Mode B Multiplayer
// Respects hub mute state (localStorage "funeng_hub_muted" / window.__hubAudioMuted).
// Strictly ZERO Unicode emojis and ZERO SVG elements anywhere in this file.

const MUTE_KEY = "funeng_hub_muted";

export function createMpAudioController() {
  let ctx = null;
  let muted = false;

  try {
    muted = localStorage.getItem(MUTE_KEY) === "1" || Boolean(window.__hubAudioMuted);
  } catch {
    muted = false;
  }

  function ensureCtx() {
    if (muted) return null;
    if (!ctx && typeof window !== "undefined") {
      const Ctor = window.AudioContext || window.webkitAudioContext;
      if (Ctor) {
        try {
          ctx = new Ctor();
        } catch {
          ctx = null;
        }
      }
    }
    if (ctx && ctx.state === "suspended") {
      ctx.resume().catch(() => {});
    }
    return ctx;
  }

  function tone(freq, dur, { type = "triangle", gain = 0.14, delay = 0, endFreq = null } = {}) {
    const c = ensureCtx();
    if (!c) return;
    const t0 = c.currentTime + delay;
    const osc = c.createOscillator();
    const g = c.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(Math.max(40, freq), t0);
    if (endFreq !== null) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), t0 + dur);
    }
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.linearRampToValueAtTime(gain, t0 + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(g);
    g.connect(c.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  }

  function noiseBurst(dur, { filterFreq = 900, gain = 0.12, delay = 0 } = {}) {
    const c = ensureCtx();
    if (!c) return;
    const t0 = c.currentTime + delay;
    const len = Math.max(256, Math.floor(c.sampleRate * dur));
    const buf = c.createBuffer(1, len, c.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i += 1) data[i] = Math.random() * 2 - 1;
    const src = c.createBufferSource();
    src.buffer = buf;
    const filt = c.createBiquadFilter();
    filt.type = "lowpass";
    filt.frequency.setValueAtTime(filterFreq, t0);
    const g = c.createGain();
    g.gain.setValueAtTime(gain, t0);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    src.connect(filt);
    filt.connect(g);
    g.connect(c.destination);
    src.start(t0);
  }

  return {
    isMuted() {
      return muted;
    },
    setMuted(nextMuted) {
      muted = Boolean(nextMuted);
      try {
        localStorage.setItem(MUTE_KEY, muted ? "1" : "0");
        window.__hubAudioMuted = muted;
      } catch {
        // ignore
      }
      return muted;
    },
    toggleMute() {
      return this.setMuted(!muted);
    },

    // Phase 1 & Core UI
    playCorrect() {
      tone(523.25, 0.11, { type: "triangle", gain: 0.15 });
      tone(659.25, 0.12, { type: "triangle", gain: 0.15, delay: 0.06 });
      tone(783.99, 0.18, { type: "sine", gain: 0.16, delay: 0.12 });
    },
    playWrong() {
      tone(240, 0.16, { type: "sawtooth", gain: 0.1, endFreq: 165 });
      tone(165, 0.22, { type: "triangle", gain: 0.12, delay: 0.1, endFreq: 120 });
    },
    playAntiSpam() {
      tone(320, 0.07, { type: "square", gain: 0.08 });
      tone(280, 0.09, { type: "square", gain: 0.08, delay: 0.09 });
    },
    playPhase2Unlock() {
      tone(440, 0.1, { type: "square", gain: 0.09 });
      tone(554.37, 0.11, { type: "square", gain: 0.09, delay: 0.06 });
      tone(880, 0.22, { type: "triangle", gain: 0.14, delay: 0.12 });
    },
    playTensionPulse(intensity = 0.5) {
      tone(110 + intensity * 60, 0.08, { type: "triangle", gain: 0.06 + intensity * 0.04 });
    },

    // Boss Raid Bank
    playDragonRoar() {
      tone(115, 0.42, { type: "sawtooth", gain: 0.16, endFreq: 62 });
      noiseBurst(0.36, { filterFreq: 520, gain: 0.14 });
    },
    playSwordImpact(isCrit = false) {
      noiseBurst(0.09, { filterFreq: 2600, gain: 0.15 });
      tone(isCrit ? 980 : 620, 0.14, { type: "square", gain: 0.12, endFreq: 220 });
      if (isCrit) {
        tone(1318, 0.22, { type: "triangle", gain: 0.14, delay: 0.04 });
      }
    },

    // Grand Prix Bank
    playLaneWhoosh() {
      noiseBurst(0.09, { filterFreq: 1400, gain: 0.09 });
      tone(340, 0.09, { type: "sine", gain: 0.08, endFreq: 480 });
    },
    playTurboSweep() {
      tone(220, 0.28, { type: "sawtooth", gain: 0.11, endFreq: 760 });
      tone(440, 0.24, { type: "triangle", gain: 0.1, delay: 0.05, endFreq: 980 });
    },

    // Gold Rush Bank
    playChestCreak() {
      tone(190, 0.11, { type: "sawtooth", gain: 0.08, endFreq: 250 });
      noiseBurst(0.08, { filterFreq: 900, gain: 0.07, delay: 0.06 });
    },
    playCoinCascade(count = 4) {
      const notes = [987.77, 1174.66, 1318.51, 1567.98, 1760];
      const n = Math.min(5, Math.max(2, count));
      for (let i = 0; i < n; i += 1) {
        tone(notes[i], 0.12, { type: "sine", gain: 0.12, delay: i * 0.055 });
      }
    },
    playStealAlarm() {
      tone(660, 0.1, { type: "square", gain: 0.1, endFreq: 880 });
      tone(880, 0.1, { type: "square", gain: 0.1, delay: 0.11, endFreq: 660 });
    },

    // Territory Siege Bank
    playTileCapture() {
      tone(220, 0.11, { type: "triangle", gain: 0.15, endFreq: 140 });
      tone(523.25, 0.14, { type: "triangle", gain: 0.12, delay: 0.06 });
    },
    playWatchtowerBuild() {
      noiseBurst(0.12, { filterFreq: 700, gain: 0.14 });
      tone(150, 0.14, { type: "square", gain: 0.1, endFreq: 95 });
      tone(659.25, 0.16, { type: "triangle", gain: 0.11, delay: 0.09 });
    },

    // Pet Arena & Podium Bank
    playElementalBeam() {
      tone(380, 0.25, { type: "sawtooth", gain: 0.1, endFreq: 920 });
      tone(760, 0.25, { type: "sine", gain: 0.12, delay: 0.04, endFreq: 1240 });
    },
    playPodiumFanfare() {
      const fanfare = [
        [523.25, 0.14, 0],
        [659.25, 0.14, 0.12],
        [783.99, 0.14, 0.24],
        [1046.5, 0.36, 0.36]
      ];
      for (const [f, d, del] of fanfare) {
        tone(f, d, { type: "triangle", gain: 0.15, delay: del });
        tone(f * 0.5, d, { type: "sine", gain: 0.1, delay: del });
      }
    }
  };
}
