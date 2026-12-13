// 32-Bit Web Audio API SFX + Exclusive OSRS MIDI Shuffle Engine for DEFEND!
// Shuffles attack_1.mid, dangerous_road.mid, and dark.mid at 20% volume via RuneScape MIDI Suite
// plus crisp SFX for Bonds, building, bubbles, lightning, catapults, Knights, sirens & fanfares.

import { getRuneScapeMidiPlayer } from "../hub/rs-midi-player.js?v=5";

const DEFEND_BGM_VOLUME = 0.2;
const DEFEND_MIDI_TRACKS = [
  { label: "Attack 1", fileName: "attack_1.mid", url: "/defend/assets/attack_1.mid?v=1" },
  { label: "Dangerous Road", fileName: "dangerous_road.mid", url: "/defend/assets/dangerous_road.mid?v=1" },
  { label: "Dark", fileName: "dark.mid", url: "/defend/assets/dark.mid?v=1" }
];
const DEFEND_TRACK_URLS = new Set(DEFEND_MIDI_TRACKS.map((t) => t.url));

function shuffleTracks(list, avoidFirstUrl = null) {
  const arr = list.slice();
  for (let i = arr.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    const tmp = arr[i];
    arr[i] = arr[j];
    arr[j] = tmp;
  }
  if (avoidFirstUrl && arr.length > 1 && arr[0].url === avoidFirstUrl) {
    const swapIdx = 1 + Math.floor(Math.random() * (arr.length - 1));
    const tmp = arr[0];
    arr[0] = arr[swapIdx];
    arr[swapIdx] = tmp;
  }
  return arr;
}

export function createDefendAudio() {
  let ctx = null;
  let master = null;
  let sfxGain = null;
  let muted = false;
  let bgmActive = false;
  let bossMode = false;
  let bgmToken = 0;
  let queue = [];
  let queueIdx = 0;

  function ensureCtx() {
    if (muted) return null;
    if (!ctx && typeof window !== "undefined") {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return null;
      ctx = new AudioCtx();
      master = ctx.createGain();
      master.gain.value = 0.72;
      sfxGain = ctx.createGain();
      sfxGain.gain.value = 0.85;
      sfxGain.connect(master);
      master.connect(ctx.destination);
    }
    if (ctx && ctx.state === "suspended") {
      ctx.resume().catch(() => {});
    }
    return ctx;
  }

  function tone(dest, freq, dur, type = "triangle", vol = 0.08, delay = 0, slideTo = null) {
    const c = ensureCtx();
    if (!c || !dest) return;
    try {
      const t0 = c.currentTime + delay;
      const osc = c.createOscillator();
      const g = c.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(Math.max(30, freq), t0);
      if (slideTo) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(30, slideTo), t0 + dur * 0.9);
      }
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.linearRampToValueAtTime(vol, t0 + 0.012);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      osc.connect(g);
      g.connect(dest);
      osc.start(t0);
      osc.stop(t0 + dur + 0.025);
    } catch {
      // Ignore pre-gesture errors
    }
  }

  function noise(dest, dur = 0.09, vol = 0.05, bandHz = 1800, q = 1.5, delay = 0) {
    const c = ensureCtx();
    if (!c || !dest) return;
    try {
      const t0 = c.currentTime + delay;
      const len = Math.max(48, Math.floor(c.sampleRate * dur));
      const buf = c.createBuffer(1, len, c.sampleRate);
      const ch = buf.getChannelData(0);
      for (let i = 0; i < len; i += 1) {
        ch[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 1.4);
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
      g.connect(dest);
      src.start(t0);
    } catch {
      // Ignore
    }
  }

  function playCurrentMidiTrack() {
    if (!bgmActive || muted) return;
    const player = getRuneScapeMidiPlayer?.();
    if (!player) return;
    if (!queue.length) {
      queue = shuffleTracks(DEFEND_MIDI_TRACKS);
      queueIdx = 0;
    }
    const track = queue[queueIdx];
    if (!track) return;
    const myToken = bgmToken;
    if (typeof player.setSoundFont === "function" && player.selectedSoundFont !== "osrs-hq") {
      void player.setSoundFont("osrs-hq");
    }
    player.setMuted(false, { persist: false });
    void player.playUrl(track.url, {
      volume: DEFEND_BGM_VOLUME,
      loop: false,
      muted: false,
      sourceTag: "game-bgm",
      label: track.label,
      fileName: track.fileName,
      autoplay: true,
      force: true,
      onEnded: () => {
        if (!bgmActive || muted || myToken !== bgmToken) return;
        queueIdx += 1;
        if (queueIdx >= queue.length) {
          queue = shuffleTracks(DEFEND_MIDI_TRACKS, track.url);
          queueIdx = 0;
        }
        playCurrentMidiTrack();
      }
    });
  }

  async function startBgm({ isBoss = false } = {}) {
    bossMode = Boolean(isBoss);
    if (muted) return;
    const player = getRuneScapeMidiPlayer?.();
    if (
      bgmActive &&
      player &&
      player.sourceTag === "game-bgm" &&
      DEFEND_TRACK_URLS.has(player.currentUrl) &&
      (player.status === "playing" || player.status === "loading" || player.status === "waiting-gesture")
    ) {
      if (player.status === "waiting-gesture") {
        void player.resume();
      }
      return;
    }
    bgmActive = true;
    const myToken = ++bgmToken;
    const pendingFade = typeof window !== "undefined" ? window.__funengBgmFadePromise : null;
    if (pendingFade) {
      await pendingFade.catch(() => {});
    }
    if (!bgmActive || muted || myToken !== bgmToken) return;
    queue = shuffleTracks(DEFEND_MIDI_TRACKS);
    queueIdx = 0;
    playCurrentMidiTrack();
  }

  function stopBgm({ forceStop = false } = {}) {
    bgmActive = false;
    bgmToken += 1;
    if (!forceStop && typeof window !== "undefined" && window.__funengBgmFadingOut) {
      return;
    }
    const player = getRuneScapeMidiPlayer?.();
    if (player && player.sourceTag === "game-bgm" && DEFEND_TRACK_URLS.has(player.currentUrl)) {
      player.stop();
    }
  }

  return {
    isMuted() {
      return muted;
    },
    setMuted(next) {
      muted = Boolean(next);
      if (master) {
        master.gain.value = muted ? 0 : 0.72;
      }
      if (muted) {
        stopBgm({ forceStop: true });
        if (ctx && ctx.state === "running") {
          ctx.suspend().catch(() => {});
        }
      } else {
        if (ctx && ctx.state === "suspended") {
          ctx.resume().catch(() => {});
        }
        startBgm({ isBoss: bossMode });
      }
      return muted;
    },
    unlock() {
      ensureCtx();
      const player = getRuneScapeMidiPlayer?.();
      if (!muted && bgmActive && player && player.status === "waiting-gesture") {
        void player.resume();
      }
    },
    startBgm,
    stopBgm,
    setBossMode(nextBoss) {
      bossMode = Boolean(nextBoss);
    },
    playBondDeposit() {
      [523.25, 659.25, 783.99, 1046.5].forEach((hz, i) => tone(sfxGain, hz, 0.13, "triangle", 0.09, i * 0.05));
    },
    playBuild() {
      tone(sfxGain, 210, 0.09, "triangle", 0.1, 0, 140);
      tone(sfxGain, 440, 0.12, "square", 0.06, 0.06, 660);
    },
    playUpgrade() {
      [392, 523.25, 659.25, 783.99].forEach((hz, i) => tone(sfxGain, hz, 0.12, "square", 0.065, i * 0.045));
    },
    playRelicForge() {
      [440, 554.37, 659.25, 880, 1108.73].forEach((hz, i) => tone(sfxGain, hz, 0.16, "triangle", 0.085, i * 0.05));
    },
    playBubblePop() {
      tone(sfxGain, 420, 0.09, "sine", 0.08, 0, 960);
    },
    playRuneZap() {
      tone(sfxGain, 980, 0.08, "sawtooth", 0.055, 0, 320);
      noise(sfxGain, 0.06, 0.04, 3400, 2.0, 0);
    },
    playChainLightning() {
      tone(sfxGain, 1320, 0.09, "square", 0.055, 0, 660);
      tone(sfxGain, 1568, 0.11, "sine", 0.06, 0.04, 880);
    },
    playCatapultLaunch() {
      tone(sfxGain, 160, 0.18, "triangle", 0.1, 0, 420);
      noise(sfxGain, 0.12, 0.045, 900, 1.2, 0.02);
    },
    playKnightClash() {
      tone(sfxGain, 880, 0.06, "square", 0.045, 0, 440);
      noise(sfxGain, 0.05, 0.035, 3200, 2.2, 0);
    },
    playParachutePop() {
      tone(sfxGain, 330, 0.16, "sine", 0.06, 0, 660);
    },
    playAegisHum() {
      tone(sfxGain, 392, 0.2, "sine", 0.055, 0, 523.25);
    },
    playDiscordBell() {
      tone(sfxGain, 784, 0.32, "sine", 0.09, 0);
      tone(sfxGain, 1174.66, 0.28, "triangle", 0.06, 0.02);
    },
    playGearBurst() {
      tone(sfxGain, 540, 0.08, "triangle", 0.075, 0, 880);
      tone(sfxGain, 740, 0.07, "sine", 0.06, 0.03, 1120);
    },
    playBossSiren() {
      tone(sfxGain, 260, 0.28, "sawtooth", 0.08, 0, 520);
      tone(sfxGain, 520, 0.28, "sawtooth", 0.08, 0.3, 240);
      tone(sfxGain, 260, 0.28, "sawtooth", 0.08, 0.62, 560);
    },
    playVictoryFanfare() {
      [523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((hz, i) => {
        tone(sfxGain, hz, 0.22, "square", 0.07, i * 0.09);
        tone(sfxGain, hz * 0.5, 0.24, "triangle", 0.06, i * 0.09);
      });
    },
    playCitadelAlarm() {
      tone(sfxGain, 220, 0.16, "sawtooth", 0.075, 0, 175);
      tone(sfxGain, 196, 0.18, "sawtooth", 0.075, 0.18, 146);
    },
    playSwordClash() {
      tone(sfxGain, 1250 + Math.random() * 300, 0.07, "square", 0.04, 0, 620);
      noise(sfxGain, 0.06, 0.035, 4200, 2.4, 0);
    },
    playMaceCrunch() {
      tone(sfxGain, 140, 0.1, "triangle", 0.09, 0, 70);
      noise(sfxGain, 0.08, 0.05, 700, 1.1, 0);
    },
    playBowTwang() {
      tone(sfxGain, 520 + Math.random() * 80, 0.09, "triangle", 0.045, 0, 260);
    },
    playCannonBoom() {
      tone(sfxGain, 90, 0.22, "sawtooth", 0.09, 0, 40);
      noise(sfxGain, 0.22, 0.08, 500, 0.8, 0);
    },
    playTrebuchetLaunch() {
      tone(sfxGain, 180, 0.3, "triangle", 0.06, 0, 90);
      noise(sfxGain, 0.18, 0.04, 1200, 1.5, 0.05);
      tone(sfxGain, 70, 0.25, "sine", 0.08, 0.3, 45);
    },
    playBoulderThud() {
      tone(sfxGain, 75, 0.2, "sine", 0.1, 0, 45);
      noise(sfxGain, 0.14, 0.05, 420, 0.9, 0);
    },
    playRamThump() {
      tone(sfxGain, 95, 0.16, "triangle", 0.1, 0, 55);
      noise(sfxGain, 0.1, 0.04, 600, 1.0, 0.01);
    },
    playForgeClang(tier = 1) {
      const base = 520 + Math.max(1, Math.min(7, tier)) * 90;
      tone(sfxGain, base, 0.4, "triangle", 0.09, 0);
      tone(sfxGain, base * 2.01, 0.32, "sine", 0.05, 0.01);
      tone(sfxGain, base * 2.76, 0.22, "sine", 0.035, 0.02);
      if (tier >= 7) [1046.5, 1318.5, 1568].forEach((hz, i) => tone(sfxGain, hz, 0.18, "sine", 0.05, 0.12 + i * 0.06));
    },
    playRepairHammer() {
      [0, 0.22, 0.44, 0.66].forEach((d) => {
        tone(sfxGain, 900 + Math.random() * 120, 0.06, "square", 0.045, d, 450);
        noise(sfxGain, 0.04, 0.03, 3000, 2, d);
      });
    },
    playAlarmHorn() {
      tone(sfxGain, 233, 0.55, "sawtooth", 0.07, 0, 220);
      tone(sfxGain, 175, 0.55, "sawtooth", 0.05, 0, 165);
    },
    playWaveCleared() {
      [659.25, 783.99, 987.77, 1318.5].forEach((hz, i) => tone(sfxGain, hz, 0.14, "square", 0.06, i * 0.07));
    },
    playPortcullisShockwave() {
      tone(sfxGain, 130, 0.36, "sawtooth", 0.095, 0, 52);
      tone(sfxGain, 660, 0.28, "sine", 0.08, 0.02, 1480);
      noise(sfxGain, 0.22, 0.06, 1600, 1.4, 0.02);
    },
    playChampionRally() {
      [392.0, 523.25, 659.25, 783.99].forEach((hz, i) => {
        tone(sfxGain, hz, 0.2, "sawtooth", 0.06, i * 0.065);
        tone(sfxGain, hz * 0.5, 0.22, "triangle", 0.055, i * 0.065);
      });
    },
    playVictoryFirework() {
      tone(sfxGain, 480, 0.18, "sine", 0.055, 0, 1380);
      noise(sfxGain, 0.16, 0.06, 2600, 1.3, 0.16);
      [1046.5, 1318.5, 1568.0, 2093.0].forEach((hz, i) => tone(sfxGain, hz, 0.14, "triangle", 0.06, 0.18 + i * 0.045));
    }
  };
}
