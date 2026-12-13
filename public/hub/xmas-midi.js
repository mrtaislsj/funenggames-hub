/**
 * Site-wide Christmas Theme MIDI Player (Dec 18 – Jan 1)
 * --------------------------------------------------------
 * Plays & loops /hub/assets/xmas/scape_santa.mid at 20% volume (0.20)
 * strictly using the OSRS MIDI Player engine (Old School RuneScape HQ SoundFont).
 */

import { getRuneScapeMidiPlayer } from "./rs-midi-player.js?v=5";

export const XMAS_MIDI_URL = "/hub/assets/xmas/scape_santa.mid?v=1";
export const XMAS_BGM_VOLUME = 0.2; // 20% volume

export function startSiteWideChristmasBgm({ volume = XMAS_BGM_VOLUME } = {}) {
  if (typeof window === "undefined") return null;
  if (window.__funengXmasBgmCtrl) return window.__funengXmasBgmCtrl;

  const targetVol = Number.isFinite(Number(volume)) ? Math.max(0, Math.min(1, Number(volume))) : XMAS_BGM_VOLUME;
  const player = getRuneScapeMidiPlayer();
  let muted = false;
  try {
    muted = localStorage.getItem("xmas_bgm_muted") === "1";
  } catch {
    muted = false;
  }

  // Strictly enforce the OSRS MIDI engine (osrs-hq SoundFont)
  if (player) {
    if (typeof player.setSoundFont === "function" && player.selectedSoundFont !== "osrs-hq") {
      void player.setSoundFont("osrs-hq");
    }
    player.registerTrackOption({
      label: "Christmas Theme (Scape Santa)",
      url: XMAS_MIDI_URL,
      volume: targetVol,
      loop: true,
      sourceTag: "xmas-hud"
    });
  }

  let suspendedForView = false;

  const isExclusiveViewActive = () =>
    typeof window !== "undefined" && Boolean(window.__funengExclusiveBgmView);

  const triggerPlay = (force = false) => {
    if (!player || muted || suspendedForView || isExclusiveViewActive()) return;
    if (typeof player.setSoundFont === "function" && player.selectedSoundFont !== "osrs-hq") {
      void player.setSoundFont("osrs-hq");
    }
    void player.playUrl(XMAS_MIDI_URL, {
      volume: targetVol,
      loop: true,
      muted: false,
      sourceTag: "xmas-hud",
      label: "Christmas Theme (Scape Santa)",
      fileName: "scape_santa.mid",
      autoplay: true,
      force
    });
  };

  // Start immediately on site load (unless an exclusive view is already active)
  if (player) {
    if (muted) {
      player.setMuted(true, { persist: false });
    } else if (!isExclusiveViewActive()) {
      triggerPlay(true);
    }

    // If the browser blocks autoplay until first user gesture, resume once on first interaction
    const unlockOnce = () => {
      if (muted || suspendedForView || isExclusiveViewActive()) return;
      if (player.status === "waiting-gesture") {
        void player.resume();
      }
      if (player.status === "playing") {
        window.removeEventListener("pointerdown", unlockOnce, true);
        window.removeEventListener("keydown", unlockOnce, true);
        window.removeEventListener("touchstart", unlockOnce, true);
      }
    };
    window.addEventListener("pointerdown", unlockOnce, true);
    window.addEventListener("keydown", unlockOnce, true);
    window.addEventListener("touchstart", unlockOnce, true);
  }

  const ctrl = {
    isMuted: () => (player ? player.muted : muted),
    getVolume: () => targetVol,
    getPlayer: () => player,
    pauseForView() {
      suspendedForView = true;
      if (player && player.sourceTag === "xmas-hud") {
        player.pause();
      }
    },
    resumeAfterView() {
      suspendedForView = false;
      if (!player || muted || isExclusiveViewActive()) return;
      player.setMuted(false, { persist: false });
      if (player.sourceTag === "xmas-hud" && player.status === "paused") {
        void player.play();
      } else if (player.sourceTag !== "xmas-hud" || player.status !== "playing") {
        triggerPlay(true);
      }
    },
    setMuted(nextMuted) {
      muted = !!nextMuted;
      try {
        localStorage.setItem("xmas_bgm_muted", muted ? "1" : "0");
      } catch {
        // ignore
      }
      if (player) {
        player.setMuted(muted, { persist: false });
        if (!muted && !suspendedForView && !isExclusiveViewActive()) {
          triggerPlay(true);
        }
      }
    }
  };

  window.__funengXmasBgmCtrl = ctrl;
  return ctrl;
}
