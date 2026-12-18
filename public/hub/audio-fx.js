// Studio-grade synthesized 16-bit Neon Arcade Web Audio Engine
export function createArcadeAudio() {
  let muted = false;
  try {
    muted = localStorage.getItem("arcade_muted") === "1";
  } catch {
    muted = false;
  }
  let audioCtx = null;
  let lastHoverAt = 0;

  function ensureCtx() {
    const AudioCtor =
      (window.FunEngCompat && typeof window.FunEngCompat.getAudioContextCtor === "function"
        ? window.FunEngCompat.getAudioContextCtor()
        : null) ||
      window.AudioContext ||
      window.webkitAudioContext;
    if (!AudioCtor) return null;
    if (!audioCtx) audioCtx = new AudioCtor();
    if (audioCtx.state === "suspended" && typeof audioCtx.resume === "function") {
      const p = audioCtx.resume();
      if (p && typeof p.catch === "function") p.catch(() => {});
    }
    return audioCtx;
  }

  function tone(ctx, { freq, endFreq, start, duration, type = "square", peak = 0.05 }) {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, start);
    if (endFreq) {
      osc.frequency.exponentialRampToValueAtTime(endFreq, start + duration);
    }
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.linearRampToValueAtTime(peak, start + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0008, start + duration);
    osc.connect(gain).connect(ctx.destination);
    osc.start(start);
    osc.stop(start + duration + 0.01);
  }

  function play(kind = "click") {
    if (muted) return;
    try {
      const ctx = ensureCtx();
      if (!ctx) return;
      const now = ctx.currentTime;

      if (kind === "hover") {
        const ms = performance.now();
        if (ms - lastHoverAt < 55) return;
        lastHoverAt = ms;
        tone(ctx, { freq: 760, endFreq: 920, start: now, duration: 0.028, type: "triangle", peak: 0.018 });
        return;
      }

      if (kind === "coin") {
        tone(ctx, { freq: 987.77, start: now, duration: 0.08, type: "square", peak: 0.055 });
        tone(ctx, { freq: 1318.51, start: now + 0.075, duration: 0.22, type: "square", peak: 0.06 });
        tone(ctx, { freq: 1975.53, start: now + 0.09, duration: 0.2, type: "triangle", peak: 0.035 });
        return;
      }

      if (kind === "portal") {
        tone(ctx, { freq: 330, endFreq: 660, start: now, duration: 0.11, type: "sawtooth", peak: 0.04 });
        tone(ctx, { freq: 523.25, endFreq: 1046.5, start: now + 0.07, duration: 0.16, type: "triangle", peak: 0.05 });
        return;
      }

      if (kind === "error") {
        tone(ctx, { freq: 190, endFreq: 120, start: now, duration: 0.14, type: "sawtooth", peak: 0.05 });
        return;
      }

      if (kind === "squawk") {
        tone(ctx, { freq: 520, endFreq: 960, start: now, duration: 0.12, type: "sawtooth", peak: 0.055 });
        tone(ctx, { freq: 920, endFreq: 310, start: now + 0.11, duration: 0.22, type: "sawtooth", peak: 0.05 });
        return;
      }

      // Default tactile arcade button click
      tone(ctx, { freq: 580, endFreq: 740, start: now, duration: 0.055, type: "square", peak: 0.038 });
    } catch {
      // Ignore autoplay errors
    }
  }

  return {
    play,
    isMuted: () => muted,
    toggleMute() {
      muted = !muted;
      try {
        localStorage.setItem("arcade_muted", muted ? "1" : "0");
      } catch {
        // Ignore restricted storage contexts
      }
      if (!muted) play("click");
      return muted;
    }
  };
}
