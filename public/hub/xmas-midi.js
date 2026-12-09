/**
 * Site-wide Christmas Theme MIDI Player (Dec 18 – Dec 31)
 * --------------------------------------------------------
 * Plays & loops /hub/assets/xmas/scape_santa.mid at 20% volume (0.20)
 * powered by the shared RuneScape MIDI Player Suite (/hub/rs-midi-player.js).
 */

import { getRuneScapeMidiPlayer } from "./rs-midi-player.js?v=1";

export const XMAS_MIDI_URL = "/hub/assets/xmas/scape_santa.mid?v=1";
export const XMAS_BGM_VOLUME = 0.2; // 20% volume as requested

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

  player?.registerTrackOption({
    label: "Christmas Theme (Scape Santa)",
    url: XMAS_MIDI_URL,
    volume: targetVol,
    loop: true,
    sourceTag: "xmas-hud"
  });

  // Start site-wide Christmas BGM via the shared RuneScape SoundFont synthesizer.
  // Priority guard inside playUrl prevents overwriting a game's own active BGM if already started.
  if (player) {
    if (muted) player.setMuted(true, { persist: false });
    void player.playUrl(XMAS_MIDI_URL, {
      volume: targetVol,
      loop: true,
      muted,
      sourceTag: "xmas-hud",
      label: "Christmas Theme (Scape Santa)",
      fileName: "scape_santa.mid",
      autoplay: true
    });
  }

  const ctrl = {
    isMuted: () => (player ? player.muted : muted),
    getVolume: () => targetVol,
    getPlayer: () => player,
    setMuted(nextMuted) {
      muted = !!nextMuted;
      try {
        localStorage.setItem("xmas_bgm_muted", muted ? "1" : "0");
      } catch {
        // ignore
      }
      if (player) {
        player.setMuted(muted, { persist: false });
        if (!muted) {
          void player.playUrl(XMAS_MIDI_URL, {
            volume: targetVol,
            loop: true,
            muted: false,
            sourceTag: "xmas-hud",
            label: "Christmas Theme (Scape Santa)",
            fileName: "scape_santa.mid",
            autoplay: true,
            force: true
          });
        }
      }
    }
  };

  window.__funengXmasBgmCtrl = ctrl;
  return ctrl;
}
