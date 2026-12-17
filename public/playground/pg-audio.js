// Class Playground - Zero-asset Procedural Web Audio Engine
// Respects hub mute ("arcade_muted" / "funeng_muted") and mirrors to "pg_muted".
// Surface-matched footsteps, sprint wind, tag impact, sonar lantern pulse, crystal freeze/thaw,
// final-15s zombie heartbeat, and victory fanfare. Strictly ZERO emojis and ZERO SVG.

const HUB_MUTE_KEY = "arcade_muted";
const LOCAL_MUTE_KEY = "pg_muted";

function readStoredMute() {
  try {
    for (const k of [HUB_MUTE_KEY, "funeng_muted", LOCAL_MUTE_KEY]) {
      const v = localStorage.getItem(k);
      if (v === "1" || v === "true") return true;
    }
  } catch (_) {}
  return false;
}

export function createPlaygroundAudio() {
  let ctx = null;
  let master = null;
  let sfxBus = null;
  let noiseBuf = null;
  let muted = readStoredMute();
  let paused = false;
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
      master.gain.value = 0.82;
      master.connect(ctx.destination);
      sfxBus = ctx.createGain();
      sfxBus.gain.value = 0.92;
      sfxBus.connect(master);
      const len = ctx.sampleRate * 2;
      noiseBuf = ctx.createBuffer(1, len, ctx.sampleRate);
      const ch = noiseBuf.getChannelData(0);
      for (let i = 0; i < len; i += 1) ch[i] = Math.random() * 2 - 1;
    }
    if (ctx && ctx.state === "suspended") ctx.resume().catch(() => {});
    return ctx;
  }

  function tone(freq, dur, type = "sine", vol = 0.08, delay = 0, slideTo = null) {
    const c = ensureCtx();
    if (!c) return;
    try {
      const t0 = c.currentTime + delay;
      const osc = c.createOscillator();
      const g = c.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(Math.max(25, freq), t0);
      if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(25, slideTo), t0 + dur * 0.92);
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.linearRampToValueAtTime(vol, t0 + 0.008);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      osc.connect(g);
      g.connect(sfxBus);
      osc.start(t0);
      osc.stop(t0 + dur + 0.03);
    } catch (_) {}
  }

  function noise(dur = 0.08, vol = 0.06, type = "bandpass", hz = 1200, q = 1.4, delay = 0, sweepTo = null) {
    const c = ensureCtx();
    if (!c || !noiseBuf) return;
    try {
      const t0 = c.currentTime + delay;
      const src = c.createBufferSource();
      src.buffer = noiseBuf;
      const f = c.createBiquadFilter();
      f.type = type;
      f.frequency.setValueAtTime(Math.max(40, hz), t0);
      if (sweepTo) f.frequency.exponentialRampToValueAtTime(Math.max(40, sweepTo), t0 + dur);
      f.Q.value = q;
      const g = c.createGain();
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.linearRampToValueAtTime(vol, t0 + 0.005);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      src.connect(f);
      f.connect(g);
      g.connect(sfxBus);
      src.start(t0, Math.random() * 1.4);
      src.stop(t0 + dur + 0.04);
    } catch (_) {}
  }

  function unlock() {
    if (unlocked) {
      if (ctx && ctx.state === "suspended" && !muted && !paused) ctx.resume().catch(() => {});
      return;
    }
    unlocked = true;
    ensureCtx();
  }

  function setMuted(next) {
    muted = Boolean(next);
    try {
      localStorage.setItem(LOCAL_MUTE_KEY, muted ? "1" : "0");
      localStorage.setItem(HUB_MUTE_KEY, muted ? "1" : "0");
    } catch (_) {}
    if (master && ctx) {
      master.gain.setTargetAtTime(muted ? 0.0001 : 0.82, ctx.currentTime, 0.03);
    }
    return muted;
  }

  function setPaused(p) {
    paused = Boolean(p);
    if (!ctx) return;
    if (paused && ctx.state === "running") ctx.suspend().catch(() => {});
    else if (!paused && !muted && ctx.state === "suspended") ctx.resume().catch(() => {});
  }

  function playFootstep(surface = "cobblestone", sprinting = false) {
    const v = sprinting ? 1.25 : 0.85;
    const jitter = 0.92 + Math.random() * 0.16;
    if (surface === "grass") {
      noise(0.075, 0.045 * v, "bandpass", 1900 * jitter, 1.0, 0, 1100);
    } else if (surface === "timber") {
      tone(128 * jitter, 0.065, "triangle", 0.075 * v, 0, 74);
      noise(0.045, 0.035 * v, "lowpass", 650, 0.8);
    } else if (surface === "snow") {
      noise(0.11, 0.065 * v, "highpass", 2400 * jitter, 1.3, 0, 1600);
      noise(0.06, 0.04 * v, "bandpass", 950, 1.8, 0.015);
    } else if (surface === "sand") {
      noise(0.095, 0.05 * v, "bandpass", 1450 * jitter, 0.75, 0, 780);
    } else if (surface === "water") {
      noise(0.14, 0.075 * v, "bandpass", 1800 * jitter, 1.8, 0, 620);
      tone(520 * jitter, 0.08, "sine", 0.045 * v, 0.01, 280);
    } else if (surface === "ice") {
      noise(0.085, 0.055 * v, "highpass", 3400 * jitter, 1.9, 0, 2200);
      tone(1480 * jitter, 0.045, "sine", 0.025 * v, 0, 1920);
    } else if (surface === "mud") {
      noise(0.12, 0.06 * v, "lowpass", 620 * jitter, 1.5, 0, 260);
      tone(140 * jitter, 0.07, "sine", 0.04 * v, 0, 82);
    } else if (surface === "rug") {
      tone(96 * jitter, 0.055, "sine", 0.05 * v, 0, 58);
      noise(0.04, 0.025 * v, "lowpass", 420, 0.9);
    } else if (surface === "crypt") {
      tone(240 * jitter, 0.045, "triangle", 0.055 * v, 0, 145);
      tone(235 * jitter, 0.075, "sine", 0.024 * v, 0.065, 130);
      noise(0.035, 0.04 * v, "bandpass", 2100 * jitter, 1.4);
    } else if (surface === "lava_rock") {
      noise(0.065, 0.058 * v, "highpass", 1850 * jitter, 1.3, 0, 1100);
      tone(155 * jitter, 0.042, "triangle", 0.05 * v, 0, 92);
    } else {
      // cobblestone / stone default
      tone(195 * jitter, 0.038, "triangle", 0.055 * v, 0, 115);
      noise(0.032, 0.048 * v, "highpass", 1700 * jitter, 1.1);
    }
  }

  function playSprintWhoosh() {
    noise(0.22, 0.065, "bandpass", 520, 0.9, 0, 1550);
  }

  function playTagImpact() {
    tone(330, 0.11, "triangle", 0.14, 0, 660);
    tone(523.25, 0.18, "sine", 0.11, 0.04, 784);
    noise(0.07, 0.07, "bandpass", 1100, 1.2);
  }

  function playLanternPulse() {
    tone(680, 0.42, "sine", 0.11, 0, 1180);
    tone(1020, 0.55, "triangle", 0.06, 0.05, 510);
    noise(0.28, 0.035, "bandpass", 2200, 2.5, 0, 900);
  }

  function playCrystalFreeze() {
    const notes = [880, 1174.66, 1567.98, 2093];
    notes.forEach((n, idx) => tone(n, 0.18, "sine", 0.075, idx * 0.035, n * 1.04));
    noise(0.18, 0.06, "highpass", 3200, 1.4, 0.02, 1800);
  }

  function playCrystalThaw() {
    tone(523.25, 0.18, "sine", 0.09, 0, 659.25);
    tone(659.25, 0.22, "sine", 0.09, 0.08, 783.99);
    tone(1046.5, 0.28, "triangle", 0.08, 0.15);
  }

  function playHeartbeat(intensity = 1) {
    const v = 0.09 + intensity * 0.06;
    tone(64, 0.12, "sine", v, 0, 42);
    tone(56, 0.15, "sine", v * 0.8, 0.16, 38);
  }

  function playCrownPickup() {
    [587.33, 739.99, 880, 1174.66].forEach((f, i) => tone(f, 0.18, "triangle", 0.09, i * 0.05));
  }

  function playCrownDrop() {
    tone(480, 0.16, "sawtooth", 0.065, 0, 180);
    noise(0.09, 0.05, "bandpass", 900, 1.3);
  }

  function playInviteChime() {
    tone(659.25, 0.15, "sine", 0.08, 0);
    tone(987.77, 0.24, "sine", 0.08, 0.08);
  }

  function playCountdownTick(final = false) {
    tone(final ? 880 : 440, final ? 0.26 : 0.11, "triangle", final ? 0.12 : 0.08);
  }

  function playVictoryFanfare() {
    const seq = [
      [523.25, 0, 0.14],
      [659.25, 0.1, 0.14],
      [783.99, 0.2, 0.16],
      [1046.5, 0.32, 0.42]
    ];
    for (const [f, d, dur] of seq) {
      tone(f, dur, "triangle", 0.11, d);
      tone(f * 0.5, dur, "sine", 0.06, d);
    }
  }

  let currentAmbienceId = "";
  let ambienceCleanup = null;

  function stopBiomeAmbience() {
    if (ambienceCleanup) {
      try {
        ambienceCleanup();
      } catch (_) {}
      ambienceCleanup = null;
    }
  }

  function startAmbienceGraph(biomeId) {
    stopBiomeAmbience();
    if (!biomeId || muted || paused) return;
    const c = ensureCtx();
    if (!c || !noiseBuf) return;
    try {
      const ambBus = c.createGain();
      ambBus.gain.setValueAtTime(0.0001, c.currentTime);
      ambBus.gain.linearRampToValueAtTime(1.0, c.currentTime + 0.8);
      ambBus.connect(master);

      const src = c.createBufferSource();
      src.buffer = noiseBuf;
      src.loop = true;
      const filt = c.createBiquadFilter();
      const bedGain = c.createGain();

      let filtType = "bandpass";
      let filtHz = 1250;
      let filtQ = 1.1;
      let bedVol = 0.016;
      let lfoHz = 0.16;
      let lfoDepth = 260;

      if (biomeId === "volcanic_jungle" || biomeId === "frontier_monastery") {
        filtType = "lowpass";
        filtHz = 165;
        filtQ = 0.9;
        bedVol = 0.028;
        lfoHz = 0.11;
        lfoDepth = 45;
      } else if (biomeId === "twilight_abbey" || biomeId === "willow_manor") {
        filtType = "bandpass";
        filtHz = 540;
        filtQ = 1.4;
        bedVol = 0.013;
        lfoHz = 0.14;
        lfoDepth = 140;
      } else if (biomeId === "frostfjord_harbor") {
        filtType = "bandpass";
        filtHz = 880;
        filtQ = 1.6;
        bedVol = 0.018;
        lfoHz = 0.22;
        lfoDepth = 320;
      } else if (biomeId === "canopy_village") {
        filtType = "bandpass";
        filtHz = 760;
        filtQ = 1.1;
        bedVol = 0.016;
        lfoHz = 0.18;
        lfoDepth = 220;
      } else if (biomeId === "sunstone_oasis") {
        filtType = "bandpass";
        filtHz = 680;
        filtQ = 1.2;
        bedVol = 0.015;
        lfoHz = 0.15;
        lfoDepth = 190;
      } else if (biomeId === "riverbank_pasture" || biomeId === "clockwork_courtyard") {
        filtType = "bandpass";
        filtHz = 1180;
        filtQ = 0.95;
        bedVol = 0.018;
        lfoHz = 0.24;
        lfoDepth = 240;
      } else if (biomeId === "starlight_glade") {
        filtType = "bandpass";
        filtHz = 920;
        filtQ = 1.6;
        bedVol = 0.014;
        lfoHz = 0.19;
        lfoDepth = 260;
      }

      filt.type = filtType;
      filt.frequency.setValueAtTime(filtHz, c.currentTime);
      filt.Q.value = filtQ;
      bedGain.gain.value = bedVol;

      const lfo = c.createOscillator();
      const lfoGain = c.createGain();
      lfo.frequency.value = lfoHz;
      lfoGain.gain.value = lfoDepth;
      lfo.connect(lfoGain);
      lfoGain.connect(filt.frequency);

      src.connect(filt);
      filt.connect(bedGain);
      bedGain.connect(ambBus);
      src.start();
      lfo.start();

      let tickFlip = false;
      const intervalMs = biomeId === "clockwork_courtyard" ? 1000 : 2800;
      const timer = setInterval(() => {
        if (muted || paused || (typeof document !== "undefined" && document.hidden)) return;
        if (biomeId === "clockwork_courtyard") {
          tickFlip = !tickFlip;
          tone(tickFlip ? 1120 : 860, 0.028, "triangle", 0.02);
        } else if (biomeId === "twilight_abbey" || biomeId === "willow_manor") {
          if (Math.random() < 0.65) {
            const base = 3750 + Math.random() * 450;
            tone(base, 0.045, "sine", 0.016, 0);
            tone(base * 1.03, 0.045, "sine", 0.015, 0.065);
          }
        } else if (biomeId === "frostfjord_harbor" || biomeId === "volcanic_jungle" || biomeId === "frontier_monastery") {
          if (Math.random() < 0.7) {
            noise(0.035, 0.022, "highpass", 2600 + Math.random() * 1200, 1.4);
          }
        } else if (biomeId === "riverbank_pasture" || biomeId === "canopy_village") {
          if (Math.random() < 0.55) {
            const f = 1560 + Math.random() * 620;
            tone(f, 0.07, "sine", 0.015, 0, f * 1.18);
          }
          if (biomeId === "riverbank_pasture" && Math.random() < 0.35) {
            // Subtle wooden windmill sail creak
            tone(118, 0.22, "sawtooth", 0.012, 0, 92);
          }
        } else if (biomeId === "starlight_glade") {
          if (Math.random() < 0.7) {
            const notes = [1046.5, 1318.5, 1567.98, 2093];
            const n = notes[Math.floor(Math.random() * notes.length)];
            tone(n, 0.28, "sine", 0.018, 0, n * 1.01);
          }
        }
      }, intervalMs);

      ambienceCleanup = () => {
        clearInterval(timer);
        try {
          src.stop();
          lfo.stop();
          ambBus.disconnect();
        } catch (_) {}
      };
    } catch (_) {}
  }

  function setBiomeAmbience(biomeId) {
    currentAmbienceId = String(biomeId || "");
    if (!unlocked || muted || paused) {
      if (!currentAmbienceId) stopBiomeAmbience();
      return;
    }
    startAmbienceGraph(currentAmbienceId);
  }

  function playToadstoolBounce() {
    tone(210, 0.26, "sine", 0.11, 0, 680);
    tone(880, 0.2, "triangle", 0.075, 0.04, 1318.5);
    tone(1318.5, 0.24, "sine", 0.06, 0.09, 1760);
  }

  function playLeafRustle() {
    noise(0.12, 0.042, "bandpass", 2500, 1.2, 0, 1500);
  }

  function playBurnSizzle() {
    noise(0.38, 0.11, "bandpass", 2400, 1.2, 0, 780);
    noise(0.28, 0.08, "highpass", 3600, 1.4, 0.04, 1600);
    tone(210, 0.24, "sawtooth", 0.08, 0, 88);
  }

  function playSpeedBoost() {
    [523.25, 659.25, 880, 1174.66].forEach((f, i) => tone(f, 0.14, "sine", 0.08, i * 0.035, f * 1.08));
    noise(0.18, 0.04, "bandpass", 1400, 1.6, 0, 3200);
  }

  function playSpringHop() {
    tone(240, 0.24, "triangle", 0.11, 0, 760);
    tone(380, 0.22, "sine", 0.08, 0.04, 980);
  }

  function playSandstormGust() {
    noise(0.75, 0.065, "bandpass", 640, 0.85, 0, 1180);
  }

  function playSlowSquish() {
    noise(0.16, 0.06, "lowpass", 540, 1.6, 0, 220);
    tone(165, 0.12, "sine", 0.05, 0, 92);
  }

  function playDoorSwing() {
    tone(165, 0.18, "sawtooth", 0.045, 0, 235);
    tone(110, 0.09, "triangle", 0.07, 0.14, 72);
    noise(0.08, 0.035, "lowpass", 620, 1.1, 0.12);
  }

  function playLadderClack() {
    [0, 0.09, 0.18, 0.27].forEach((d, idx) => {
      tone(220 + idx * 24, 0.055, "triangle", 0.07, d, 140);
      noise(0.035, 0.035, "bandpass", 1250, 1.2, d);
    });
  }

  function playSecretWall() {
    noise(0.55, 0.085, "lowpass", 320, 1.0, 0, 160);
    tone(82, 0.48, "sawtooth", 0.06, 0, 54);
  }

  function playLeverClunk() {
    tone(310, 0.07, "square", 0.065, 0, 160);
    tone(620, 0.16, "triangle", 0.075, 0.07, 940);
  }

  function playZiplineWhoosh() {
    noise(0.65, 0.07, "bandpass", 950, 1.4, 0, 2400);
    tone(440, 0.55, "sine", 0.045, 0, 880);
  }

  function playFenceVault() {
    tone(185, 0.14, "triangle", 0.08, 0, 420);
    noise(0.12, 0.045, "bandpass", 1100, 1.1, 0, 1800);
  }

  return {
    isMuted: () => muted,
    setMuted: (next) => {
      const m = setMuted(next);
      if (m) stopBiomeAmbience();
      else if (currentAmbienceId && unlocked) startAmbienceGraph(currentAmbienceId);
      return m;
    },
    toggleMute: () => {
      const m = setMuted(!muted);
      if (m) stopBiomeAmbience();
      else if (currentAmbienceId && unlocked) startAmbienceGraph(currentAmbienceId);
      return m;
    },
    setPaused,
    unlock: () => {
      unlock();
      if (currentAmbienceId && !ambienceCleanup && !muted && !paused) {
        startAmbienceGraph(currentAmbienceId);
      }
    },
    setBiomeAmbience,
    stopBiomeAmbience,
    playFootstep,
    playSprintWhoosh,
    playTagImpact,
    playLanternPulse,
    playCrystalFreeze,
    playCrystalThaw,
    playHeartbeat,
    playCrownPickup,
    playCrownDrop,
    playInviteChime,
    playCountdownTick,
    playVictoryFanfare,
    playBurnSizzle,
    playSpeedBoost,
    playSpringHop,
    playSandstormGust,
    playSlowSquish,
    playToadstoolBounce,
    playLeafRustle,
    playDoorSwing,
    playLadderClack,
    playSecretWall,
    playLeverClunk,
    playZiplineWhoosh,
    playFenceVault
  };
}
