// Skyline Greenhouse - Zero-asset Web Audio engine (weather ambience bus + botanical one-shots).
// Pattern modelled on safari-audio.js. Strictly ZERO emojis and ZERO SVG.
// Honors the hub mute key ("arcade_muted" === "1") and mirrors it to "gh_muted".

const HUB_MUTE_KEY = "arcade_muted";
const LOCAL_MUTE_KEY = "gh_muted";

function readStoredMute() {
  try {
    const keys = [HUB_MUTE_KEY, "funeng_muted", LOCAL_MUTE_KEY];
    for (const k of keys) {
      const v = localStorage.getItem(k);
      if (v === "1" || v === "true") return true;
    }
  } catch (_) {}
  return false;
}

export function createGreenhouseAudio() {
  let ctx = null;
  let master = null;
  let sfxBus = null;
  let ambBus = null;
  let muted = readStoredMute();
  let paused = false;
  let noiseBuf = null;
  let weather = "sunny";
  let zone = 0;
  let ambNodes = null;
  let zoneState = null;
  let zoneTimer = null;
  let rainTimer = null;
  let thunderTimer = null;
  let unlocked = false;

  function ensureCtx() {
    if (muted || paused) return null;
    if (!ctx && typeof window !== "undefined") {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return null;
      try {
        ctx = new AudioCtx();
      } catch (_) {
        return null;
      }
      master = ctx.createGain();
      master.gain.value = 0.8;
      master.connect(ctx.destination);
      sfxBus = ctx.createGain();
      sfxBus.gain.value = 0.9;
      sfxBus.connect(master);
      ambBus = ctx.createGain();
      ambBus.gain.value = 0.0001;
      ambBus.connect(master);
      const len = ctx.sampleRate * 2;
      noiseBuf = ctx.createBuffer(1, len, ctx.sampleRate);
      const ch = noiseBuf.getChannelData(0);
      for (let i = 0; i < len; i += 1) ch[i] = Math.random() * 2 - 1;
    }
    if (ctx && ctx.state === "suspended") ctx.resume().catch(() => {});
    return ctx;
  }

  function tone(freq, dur, type = "sine", vol = 0.06, delay = 0, slideTo = null, dest = null) {
    const c = ensureCtx();
    if (!c) return;
    try {
      const t0 = c.currentTime + delay;
      const osc = c.createOscillator();
      const g = c.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(Math.max(20, freq), t0);
      if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t0 + dur * 0.9);
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.linearRampToValueAtTime(vol, t0 + 0.01);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      osc.connect(g);
      g.connect(dest || sfxBus);
      osc.start(t0);
      osc.stop(t0 + dur + 0.03);
    } catch (_) {}
  }

  function noise(dur = 0.15, vol = 0.05, type = "bandpass", hz = 1500, q = 1.2, delay = 0, opts = {}) {
    const c = ensureCtx();
    if (!c || !noiseBuf) return;
    try {
      const t0 = c.currentTime + delay;
      const src = c.createBufferSource();
      src.buffer = noiseBuf;
      src.playbackRate.value = opts.rate || 1;
      const f = c.createBiquadFilter();
      f.type = type;
      f.frequency.setValueAtTime(hz, t0);
      if (opts.sweepTo) f.frequency.exponentialRampToValueAtTime(Math.max(30, opts.sweepTo), t0 + dur);
      f.Q.value = q;
      const g = c.createGain();
      const atk = opts.attack || 0.005;
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.linearRampToValueAtTime(vol, t0 + atk);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      src.connect(f);
      f.connect(g);
      g.connect(opts.dest || sfxBus);
      src.start(t0, Math.random() * 1.5);
      src.stop(t0 + dur + 0.05);
    } catch (_) {}
  }

  /* ---------------- Ambience bus ---------------- */

  function stopZoneAmbience(immediate = false) {
    if (zoneTimer) {
      clearInterval(zoneTimer);
      zoneTimer = null;
    }
    if (!zoneState) return;
    const prev = zoneState;
    zoneState = null;
    if (!ctx || immediate) {
      try { prev.src && prev.src.stop(); } catch (_) {}
      try { prev.lfo && prev.lfo.stop(); } catch (_) {}
      try { prev.bus && prev.bus.disconnect(); } catch (_) {}
      return;
    }
    try {
      const t0 = ctx.currentTime;
      prev.bus.gain.cancelScheduledValues(t0);
      prev.bus.gain.setValueAtTime(Math.max(0.0001, prev.bus.gain.value || 0.0001), t0);
      prev.bus.gain.linearRampToValueAtTime(0.0001, t0 + 1.15);
      setTimeout(() => {
        try { prev.src && prev.src.stop(); } catch (_) {}
        try { prev.lfo && prev.lfo.stop(); } catch (_) {}
        try { prev.bus && prev.bus.disconnect(); } catch (_) {}
      }, 1250);
    } catch (_) {}
  }

  function startZoneAmbience() {
    const c = ensureCtx();
    if (!c || !noiseBuf) return;
    stopZoneAmbience(false);
    try {
      const bus = c.createGain();
      bus.gain.setValueAtTime(0.0001, c.currentTime);
      bus.gain.linearRampToValueAtTime(0.95, c.currentTime + 1.2);
      bus.connect(master);

      const src = c.createBufferSource();
      src.buffer = noiseBuf;
      src.loop = true;
      const filt = c.createBiquadFilter();
      const gain = c.createGain();
      const lfo = c.createOscillator();
      const lfoGain = c.createGain();

      if (zone === 1) {
        // Wing 1: Sunlit Meadow - crisp warm garden leaf rustle
        filt.type = "bandpass";
        filt.frequency.value = 1850;
        filt.Q.value = 0.75;
        gain.gain.value = 0.024;
        lfo.frequency.value = 0.14;
        lfoGain.gain.value = 0.011;
      } else if (zone === 2) {
        // Wing 2: HK & Cloudforest - soothing cascading waterfall rush
        filt.type = "bandpass";
        filt.frequency.value = 920;
        filt.Q.value = 0.55;
        gain.gain.value = 0.036;
        lfo.frequency.value = 0.19;
        lfoGain.gain.value = 0.009;
      } else if (zone === 3) {
        // Wing 3: Exotic Hybrid Lab - calm airy glass prism resonance
        filt.type = "bandpass";
        filt.frequency.value = 1420;
        filt.Q.value = 1.8;
        gain.gain.value = 0.011;
        lfo.frequency.value = 0.09;
        lfoGain.gain.value = 0.004;
      } else if (zone === 4) {
        // Wing 4: Bioluminescent Night Dome - tranquil deep nocturnal hush
        filt.type = "lowpass";
        filt.frequency.value = 340;
        filt.Q.value = 0.6;
        gain.gain.value = 0.018;
        lfo.frequency.value = 0.06;
        lfoGain.gain.value = 0.006;
      } else {
        // 0: Central Rotunda - gentle fountain water cascade & atrium air
        filt.type = "bandpass";
        filt.frequency.value = 1280;
        filt.Q.value = 1.35;
        gain.gain.value = 0.022;
        lfo.frequency.value = 0.22;
        lfoGain.gain.value = 0.007;
      }

      lfo.connect(lfoGain);
      lfoGain.connect(gain.gain);
      src.connect(filt);
      filt.connect(gain);
      gain.connect(bus);
      src.start();
      lfo.start();
      zoneState = { bus, src, lfo };

      // Periodic subtle zone micro-details (water droplets, mist hiss, crystal chimes, nocturnal crickets)
      zoneTimer = setInterval(() => {
        if (muted || paused || !ctx || !zoneState) return;
        const dst = zoneState.bus;
        if (zone === 0) {
          // Gentle fountain water droplet plinks
          if (Math.random() < 0.65) {
            const f = 920 + Math.random() * 680;
            tone(f, 0.09, "sine", 0.01, Math.random() * 0.4, f * 1.35, dst);
          }
        } else if (zone === 1) {
          // Soft sunlit breeze rustle & distant meadow harmonic
          if (Math.random() < 0.45) {
            noise(0.55, 0.014, "bandpass", 2400 + Math.random() * 900, 1.4, 0, { attack: 0.16, dest: dst });
          }
        } else if (zone === 2) {
          // Periodic fine mist-nozzle hiss + water trickle
          if (Math.random() < 0.55) {
            noise(0.65, 0.018, "highpass", 4100, 0.6, 0, { attack: 0.12, dest: dst });
          }
          tone(680 + Math.random() * 520, 0.08, "sine", 0.008, 0.25, 1180, dst);
        } else if (zone === 3) {
          // Delicate crystalline prism chime undertones
          if (Math.random() < 0.6) {
            const notes = [1318.5, 1567.98, 1760, 1975.53, 2349.32, 2637.02];
            const n = notes[Math.floor(Math.random() * notes.length)];
            tone(n, 0.85, "sine", 0.011, 0, null, dst);
            tone(n * 1.5, 0.55, "sine", 0.005, 0.08, null, dst);
          }
        } else if (zone === 4) {
          // Tranquil nocturnal cricket trills & soft starlight chime
          if (Math.random() < 0.65) {
            for (let k = 0; k < 3; k += 1) {
              tone(4180 + (k % 2) * 90, 0.038, "sine", 0.008, k * 0.055, 4320, dst);
            }
          }
          if (Math.random() < 0.45) {
            const nightNotes = [523.25, 659.25, 783.99, 987.77, 1174.66];
            const n = nightNotes[Math.floor(Math.random() * nightNotes.length)];
            tone(n, 1.25, "sine", 0.012, 0.15, null, dst);
          }
        }
      }, 2400);
    } catch (_) {}
  }

  function setZone(wingId = 0) {
    const next = Math.max(0, Math.min(4, Number(wingId) || 0));
    if (next === zone && zoneState) return;
    zone = next;
    if (ctx && unlocked && !muted && !paused) startZoneAmbience();
  }

  function stopAmbience() {
    stopZoneAmbience(true);
    if (rainTimer) clearInterval(rainTimer);
    if (thunderTimer) clearTimeout(thunderTimer);
    rainTimer = null;
    thunderTimer = null;
    if (ambNodes) {
      try {
        ambNodes.src.stop();
      } catch (_) {}
      try {
        ambNodes.lfo.stop();
      } catch (_) {}
      ambNodes = null;
    }
    if (ambBus && ctx) {
      try {
        ambBus.gain.cancelScheduledValues(ctx.currentTime);
        ambBus.gain.setValueAtTime(0.0001, ctx.currentTime);
      } catch (_) {}
    }
  }

  function startAmbience() {
    const c = ensureCtx();
    if (!c) return;
    stopAmbience();
    const wet = weather === "rain" || weather === "thunderstorm";
    try {
      const src = c.createBufferSource();
      src.buffer = noiseBuf;
      src.loop = true;
      const f = c.createBiquadFilter();
      f.type = wet ? "highpass" : "lowpass";
      f.frequency.value = wet ? 900 : weather === "windy_dry" ? 700 : 420;
      f.Q.value = 0.4;
      const g = c.createGain();
      g.gain.value = wet ? 0.05 : weather === "windy_dry" ? 0.07 : 0.035;
      // Slow LFO = gusting breeze
      const lfo = c.createOscillator();
      lfo.frequency.value = wet ? 0.11 : 0.07;
      const lfoGain = c.createGain();
      lfoGain.gain.value = wet ? 0.012 : 0.025;
      lfo.connect(lfoGain);
      lfoGain.connect(g.gain);
      src.connect(f);
      f.connect(g);
      g.connect(ambBus);
      src.start();
      lfo.start();
      ambNodes = { src, lfo };
      ambBus.gain.cancelScheduledValues(c.currentTime);
      ambBus.gain.setValueAtTime(0.0001, c.currentTime);
      ambBus.gain.linearRampToValueAtTime(0.9, c.currentTime + 2.2);
    } catch (_) {}

    if (wet) {
      // Granular pattering rain-on-glass: short bright ticks scattered in time
      const density = weather === "thunderstorm" ? 22 : 14;
      rainTimer = setInterval(() => {
        if (muted || paused || !ctx) return;
        for (let i = 0; i < density; i += 1) {
          const hz = 2500 + Math.random() * 5000;
          noise(0.018 + Math.random() * 0.03, 0.006 + Math.random() * 0.016, "bandpass", hz, 6, Math.random() * 0.25, { dest: ambBus });
        }
      }, 250);
    }
    if (weather === "thunderstorm") scheduleThunder();
    startZoneAmbience();
  }

  function scheduleThunder() {
    thunderTimer = setTimeout(() => {
      thunder();
      if (weather === "thunderstorm") scheduleThunder();
    }, 14000 + Math.random() * 22000);
  }

  function thunder(intensity = 1) {
    if (!ensureCtx()) return;
    noise(3.2, 0.16 * intensity, "lowpass", 220, 0.7, 0, { attack: 0.08, sweepTo: 60, rate: 0.5, dest: ambBus });
    noise(1.4, 0.08 * intensity, "lowpass", 600, 0.7, 0.05, { attack: 0.02, sweepTo: 90, rate: 0.6, dest: ambBus });
  }

  function setWeather(condition) {
    const next = String(condition || "sunny");
    if (next === weather && ambNodes) return;
    weather = next;
    if (ctx && !muted && !paused) startAmbience();
  }

  /* ---------------- One-shots ---------------- */

  const sfx = {
    pour(velocity = 0.7) {
      const v = Math.max(0.1, Math.min(1, velocity));
      for (let i = 0; i < 9; i += 1) {
        noise(0.12, 0.03 * v, "bandpass", 700 + Math.random() * 1600, 3, i * 0.07);
        tone(500 + Math.random() * 700, 0.06, "sine", 0.012 * v, i * 0.07 + 0.02, 1400);
      }
      noise(0.9, 0.035 * v, "lowpass", 1200, 0.6, 0, { attack: 0.08 });
    },
    mist() {
      noise(0.55, 0.06, "highpass", 3800, 0.5, 0, { attack: 0.02 });
      noise(0.3, 0.03, "highpass", 5200, 0.5, 0.42);
    },
    snip() {
      noise(0.04, 0.09, "highpass", 4200, 1, 0);
      tone(2400, 0.05, "square", 0.025, 0, 1500);
      noise(0.04, 0.08, "highpass", 4800, 1, 0.11);
      tone(2600, 0.05, "square", 0.02, 0.11, 1700);
      tone(660, 0.25, "sine", 0.03, 0.22, 990);
    },
    lampClick() {
      noise(0.025, 0.1, "bandpass", 2600, 4, 0);
      tone(180, 0.08, "square", 0.03, 0.005);
      tone(880, 0.35, "sine", 0.025, 0.05, 1320);
    },
    potClink(glass = false) {
      if (glass) {
        tone(2093, 0.6, "sine", 0.04);
        tone(3136, 0.4, "sine", 0.02, 0.01);
      } else {
        tone(420, 0.18, "triangle", 0.06);
        noise(0.06, 0.05, "bandpass", 900, 2);
      }
    },
    beeBuzz() {
      const c = ensureCtx();
      if (!c) return;
      try {
        const t0 = c.currentTime;
        const osc = c.createOscillator();
        const lfo = c.createOscillator();
        const lg = c.createGain();
        const f = c.createBiquadFilter();
        const g = c.createGain();
        osc.type = "sawtooth";
        osc.frequency.value = 210;
        lfo.frequency.value = 9;
        lg.gain.value = 18;
        lfo.connect(lg);
        lg.connect(osc.frequency);
        f.type = "bandpass";
        f.frequency.value = 600;
        f.Q.value = 2;
        g.gain.setValueAtTime(0.0001, t0);
        g.gain.linearRampToValueAtTime(0.035, t0 + 0.15);
        g.gain.linearRampToValueAtTime(0.02, t0 + 0.7);
        g.gain.exponentialRampToValueAtTime(0.0001, t0 + 1.3);
        osc.connect(f);
        f.connect(g);
        g.connect(sfxBus);
        osc.start(t0);
        lfo.start(t0);
        osc.stop(t0 + 1.35);
        lfo.stop(t0 + 1.35);
      } catch (_) {}
    },
    butterflyChime() {
      [1318, 1568, 1976, 2637].forEach((hz, i) => tone(hz, 0.5, "sine", 0.03, i * 0.09));
    },
    pestRustle() {
      for (let i = 0; i < 6; i += 1) noise(0.07, 0.03, "bandpass", 1800 + Math.random() * 1500, 2, i * 0.05 + Math.random() * 0.03);
    },
    crowCaw() {
      for (let i = 0; i < 2; i += 1) {
        tone(620, 0.28, "sawtooth", 0.045, i * 0.36, 380);
        noise(0.26, 0.03, "bandpass", 1300, 2, i * 0.36);
      }
    },
    shooWhoosh() {
      noise(0.45, 0.09, "bandpass", 400, 1.2, 0, { attack: 0.06, sweepTo: 2600 });
      tone(330, 0.2, "triangle", 0.03, 0.2, 660);
    },
    fireflyArpeggio() {
      [784, 988, 1175, 1568, 1976].forEach((hz, i) => tone(hz, 0.45, "sine", 0.026, i * 0.11));
    },
    seedRustle() {
      for (let i = 0; i < 10; i += 1) noise(0.05, 0.035, "highpass", 2800 + Math.random() * 2400, 1, i * 0.035);
    },
    chime(rarity = "common") {
      const order = { very_common: 0, common: 1, uncommon: 2, rare: 3, epic: 4, mystical: 5 }[rarity] ?? 1;
      const scale = [523, 659, 784, 1046, 1318, 1568, 2093];
      const n = 2 + order;
      for (let i = 0; i < n; i += 1) tone(scale[i % scale.length] * (i >= 7 ? 2 : 1), 0.6, "sine", 0.035, i * 0.08);
      if (order >= 4) tone(2093, 1.4, "triangle", 0.02, n * 0.08);
    },
    bloomFanfare() {
      // Warm music-box arpeggio
      const notes = [523, 659, 784, 1046, 784, 1046, 1318, 1568];
      notes.forEach((hz, i) => {
        tone(hz, 0.9, "sine", 0.04, i * 0.12);
        tone(hz * 2, 0.4, "sine", 0.012, i * 0.12);
      });
      tone(262, 1.6, "triangle", 0.03, 0.96);
      tone(392, 1.6, "triangle", 0.025, 0.96);
    },
    uiClick() {
      tone(1200, 0.05, "triangle", 0.03);
    },
    error() {
      tone(220, 0.16, "square", 0.035);
      tone(165, 0.22, "square", 0.035, 0.12);
    }
  };

  function unlock() {
    if (unlocked) return;
    if (!ensureCtx()) return;
    unlocked = true;
    startAmbience();
  }

  if (typeof window !== "undefined") {
    const onGesture = () => {
      unlock();
      if (unlocked) {
        window.removeEventListener("pointerdown", onGesture, true);
        window.removeEventListener("keydown", onGesture, true);
      }
    };
    window.addEventListener("pointerdown", onGesture, true);
    window.addEventListener("keydown", onGesture, true);
  }

  function setMuted(next) {
    muted = Boolean(next);
    try {
      localStorage.setItem(LOCAL_MUTE_KEY, muted ? "1" : "0");
      localStorage.setItem(HUB_MUTE_KEY, muted ? "1" : "0");
    } catch (_) {}
    if (muted) {
      stopAmbience();
      if (ctx) ctx.suspend().catch(() => {});
    } else {
      unlocked = false;
      unlock();
    }
  }

  function setPaused(next) {
    paused = Boolean(next);
    if (!ctx) return;
    if (paused) {
      stopAmbience();
      ctx.suspend().catch(() => {});
    } else if (!muted) {
      ctx.resume().catch(() => {});
      if (unlocked) startAmbience();
    }
  }

  return {
    ...sfx,
    thunder,
    unlock,
    setWeather,
    setZone,
    setMuted,
    isMuted: () => muted,
    toggleMuted() {
      setMuted(!muted);
      return muted;
    },
    setPaused
  };
}
