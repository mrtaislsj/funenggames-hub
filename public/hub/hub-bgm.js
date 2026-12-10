/**
 * Normal-Day Site-Wide OSRS MIDI Shuffle & Loop Playlist
 * ------------------------------------------------------
 * On normal days (no seasonal/festival theme), shuffles and continuously loops
 * 9 classic OSRS MIDI tracks on the Hub website (never during games) strictly
 * using the OSRS MIDI Player engine (Old School RuneScape HQ SoundFont).
 */

import { getRuneScapeMidiPlayer } from "./rs-midi-player.js?v=1";
import { getSeasonalHudMode } from "./bg-canvas.js?v=4";

export const HUB_BGM_VOLUME = 0.22;

export const HUB_NORMAL_TRACKS = [
  { label: "Alone", fileName: "alone.mid", url: "/hub/assets/bgm/alone.mid?v=1" },
  { label: "Autumn Voyage", fileName: "autumn_voyage.mid", url: "/hub/assets/bgm/autumn_voyage.mid?v=1" },
  { label: "Spirit", fileName: "spirit.mid", url: "/hub/assets/bgm/spirit.mid?v=1" },
  { label: "Dream", fileName: "dream.mid", url: "/hub/assets/bgm/dream.mid?v=1" },
  { label: "Adventure", fileName: "adventure.mid", url: "/hub/assets/bgm/adventure.mid?v=1" },
  { label: "Start", fileName: "start.mid", url: "/hub/assets/bgm/start.mid?v=1" },
  { label: "Garden", fileName: "garden.mid", url: "/hub/assets/bgm/garden.mid?v=1" },
  { label: "Background", fileName: "background.mid", url: "/hub/assets/bgm/background.mid?v=1" },
  { label: "Scape Soft", fileName: "scape_soft.mid", url: "/hub/assets/bgm/scape_soft.mid?v=1" }
];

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

export function startHubNormalDayBgm({ volume = HUB_BGM_VOLUME } = {}) {
  if (typeof window === "undefined") return null;
  if (window.__funengHubBgmCtrl) return window.__funengHubBgmCtrl;

  // Only run on normal days (no special/festival theme)
  const season = getSeasonalHudMode();
  if (season !== "cyberpunk") {
    return { active: false, reason: `season:${season}` };
  }

  const player = getRuneScapeMidiPlayer();
  if (!player) return { active: false, reason: "no-player" };

  const targetVol = Number.isFinite(Number(volume)) ? Math.max(0, Math.min(1, Number(volume))) : HUB_BGM_VOLUME;

  // Strictly enforce OSRS MIDI engine & keep audio unmuted
  if (typeof player.setSoundFont === "function" && player.selectedSoundFont !== "osrs-hq") {
    void player.setSoundFont("osrs-hq");
  }
  player.setMuted(false, { persist: false });

  for (const track of HUB_NORMAL_TRACKS) {
    player.registerTrackOption({
      label: track.label,
      url: track.url,
      volume: targetVol,
      loop: false,
      sourceTag: "hub-bgm"
    });
  }

  let queue = shuffleTracks(HUB_NORMAL_TRACKS);
  let idx = 0;

  const playCurrent = (force = true) => {
    const track = queue[idx];
    if (!track) return;
    if (typeof player.setSoundFont === "function" && player.selectedSoundFont !== "osrs-hq") {
      void player.setSoundFont("osrs-hq");
    }
    player.setMuted(false, { persist: false });
    void player.playUrl(track.url, {
      volume: targetVol,
      loop: false,
      muted: false,
      sourceTag: "hub-bgm",
      label: track.label,
      fileName: track.fileName,
      autoplay: true,
      force,
      onEnded: () => {
        idx += 1;
        if (idx >= queue.length) {
          queue = shuffleTracks(HUB_NORMAL_TRACKS, track.url);
          idx = 0;
        }
        playCurrent(true);
      }
    });
  };

  // Start immediately on site load
  playCurrent(true);

  // If browser autoplay policy suspends AudioContext until first interaction, resume immediately on first tap/key
  const unlockOnce = () => {
    if (player.status === "waiting-gesture" || player.status === "idle" || player.status === "paused") {
      if (typeof player.resume === "function" && player.sourceTag === "hub-bgm") {
        void player.resume();
      } else {
        playCurrent(true);
      }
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

  const ctrl = {
    active: true,
    next() {
      const prev = queue[idx];
      idx += 1;
      if (idx >= queue.length) {
        queue = shuffleTracks(HUB_NORMAL_TRACKS, prev?.url);
        idx = 0;
      }
      playCurrent(true);
    },
    getPlayer: () => player
  };

  window.__funengHubBgmCtrl = ctrl;
  return ctrl;
}
