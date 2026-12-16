// Shared Procedural Web Audio Adapter for Mode B Multiplayer
// Bridges Mode B directly onto LiveAudioEngine (DynamicsCompressorNode + Stereo Reverb Bus)
// while respecting Hub mute state (localStorage "funeng_hub_muted" / window.__hubAudioMuted).
// Strictly ZERO Unicode emojis and ZERO SVG elements anywhere in this file.

import { getSharedLiveAudio, paintProceduralAudioIcon } from "../live/live-audio.js?v=2";

const MUTE_KEY = "funeng_hub_muted";

export { paintProceduralAudioIcon };

export function createMpAudioController() {
  const engine = getSharedLiveAudio();

  try {
    const hubMuted = localStorage.getItem(MUTE_KEY) === "1" || Boolean(window.__hubAudioMuted);
    if (hubMuted && !engine.isMuted()) {
      engine.setMuted(true);
    }
  } catch {
    // Ignore storage restrictions
  }

  function syncMuteFlag(nextMuted) {
    engine.setMuted(Boolean(nextMuted));
    try {
      localStorage.setItem(MUTE_KEY, engine.isMuted() ? "1" : "0");
      if (typeof window !== "undefined") {
        window.__hubAudioMuted = engine.isMuted();
      }
    } catch {
      // Ignore storage restrictions
    }
    return engine.isMuted();
  }

  return {
    engine,
    isMuted() {
      return engine.isMuted();
    },
    setMuted(nextMuted) {
      return syncMuteFlag(nextMuted);
    },
    toggleMute() {
      return syncMuteFlag(!engine.isMuted());
    },
    getVolume() {
      return engine.getVolume();
    },
    setVolume(nextVol) {
      engine.setVolume(nextVol);
      try {
        localStorage.setItem(MUTE_KEY, engine.isMuted() ? "1" : "0");
      } catch {
        // Ignore
      }
    },
    play(kind, opts) {
      engine.play(kind, opts);
    },

    // Phase 1 & Core UI
    playCorrect() {
      engine.play("correct_chime");
    },
    playWrong() {
      engine.play("wrong_buzz");
    },
    playAntiSpam() {
      engine.play("anti_spam");
    },
    playPhase2Unlock() {
      engine.play("phase2_unlock");
    },
    playTensionPulse(intensity = 0.5) {
      engine.play("countdown_tick", { urgency: Math.round(1 + Math.max(0, Math.min(1, intensity)) * 4) });
    },

    // Boss Raid Bank
    playDragonRoar() {
      engine.play("dragon_roar");
    },
    playSwordImpact(isCrit = false) {
      engine.play("sword_impact", { crit: Boolean(isCrit) });
    },

    // Grand Prix Bank
    playLaneWhoosh() {
      engine.play("lane_whoosh");
    },
    playTurboSweep() {
      engine.play("turbo_sweep");
    },

    // Gold Rush Bank
    playChestCreak() {
      engine.play("chest_creak");
    },
    playCoinCascade(count = 4) {
      engine.play("coin_cascade", { count });
    },
    playStealAlarm() {
      engine.play("steal_alarm");
    },

    // Territory Siege Bank
    playTileCapture() {
      engine.play("tile_capture");
    },
    playWatchtowerBuild() {
      engine.play("watchtower_build");
    },

    // Pet Arena & Podium Bank
    playElementalBeam() {
      engine.play("elemental_beam");
    },
    playPodiumFanfare() {
      engine.play("victory_climax");
    }
  };
}
