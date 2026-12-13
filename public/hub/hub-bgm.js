/**
 * Normal-Day Site-Wide OSRS MIDI Shuffle & Loop Playlist
 * ------------------------------------------------------
 * On normal days (no seasonal/festival theme), shuffles and continuously loops
 * 9 classic OSRS MIDI tracks on the Hub website (never during games) strictly
 * using the OSRS MIDI Player engine (Old School RuneScape HQ SoundFont).
 */

import { getRuneScapeMidiPlayer } from "./rs-midi-player.js?v=5";
import { getSeasonalHudMode } from "./bg-canvas.js?v=4";

export const HUB_BGM_VOLUME = 0.2;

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

export const VIEW_BGM_TRACKS = {
  shop: {
    type: "audio",
    label: "The Trade Parade",
    url: "/hub/assets/bgm/trade_parade.mp3?v=1",
    volume: HUB_BGM_VOLUME
  },
  poh: {
    type: "audio",
    label: "Home Sweet Home",
    url: "/hub/assets/bgm/home_sweet_home.mp3?v=1",
    volume: HUB_BGM_VOLUME
  },
  pet: {
    type: "midi",
    label: "Serene",
    fileName: "serene.mid",
    url: "/hub/assets/bgm/serene.mid?v=1",
    volume: HUB_BGM_VOLUME
  },
  city: {
    type: "midi",
    label: "Trinity",
    fileName: "trinity.mid",
    url: "/hub/assets/bgm/trinity.mid?v=1",
    volume: HUB_BGM_VOLUME
  }
};

const EXCLUSIVE_BGM_VIEWS = new Set(["defend", "pet", "shop", "poh", "fishing", "city"]);
const FADE_OUT_MS = 380;

let activeView = "home";
let lastBgmGroup = "hub";
let bgmTransitionToken = 0;
let viewAudioEl = null;
let viewAudioUrl = "";
let viewAudioGestureCleanup = null;
let viewAudioFadeTimer = null;
let viewAudioFadePromise = null;
let viewAudioFadeResolve = null;
let playerSubscribed = false;
const viewMuted = { shop: false, poh: false, pet: false, city: false };

function getViewBgmGroup(view) {
  return EXCLUSIVE_BGM_VIEWS.has(view) ? view : "hub";
}

function clearViewAudioFade() {
  if (viewAudioFadeTimer) {
    clearInterval(viewAudioFadeTimer);
    viewAudioFadeTimer = null;
  }
  const resolve = viewAudioFadeResolve;
  viewAudioFadeResolve = null;
  viewAudioFadePromise = null;
  if (resolve) resolve();
}

function stopViewAudio() {
  clearViewAudioFade();
  if (viewAudioGestureCleanup) {
    viewAudioGestureCleanup();
    viewAudioGestureCleanup = null;
  }
  if (viewAudioEl) {
    viewAudioEl.pause();
    try {
      viewAudioEl.currentTime = 0;
    } catch {
      // ignore
    }
    viewAudioEl.volume = HUB_BGM_VOLUME;
  }
}

function fadeOutViewAudio(durationMs = FADE_OUT_MS) {
  if (!viewAudioEl || viewAudioEl.paused || viewAudioEl.ended || viewAudioEl.muted) {
    stopViewAudio();
    return Promise.resolve();
  }
  if (viewAudioFadePromise) return viewAudioFadePromise;
  if (viewAudioGestureCleanup) {
    viewAudioGestureCleanup();
    viewAudioGestureCleanup = null;
  }
  const startVol = Math.max(0, Number(viewAudioEl.volume) || HUB_BGM_VOLUME);
  const startAt = performance.now();
  viewAudioFadePromise = new Promise((resolve) => {
    viewAudioFadeResolve = resolve;
    viewAudioFadeTimer = setInterval(() => {
      if (!viewAudioEl) {
        clearViewAudioFade();
        return;
      }
      const elapsed = performance.now() - startAt;
      const frac = Math.min(1, elapsed / Math.max(60, durationMs));
      viewAudioEl.volume = Math.max(0, startVol * (1 - frac));
      if (frac >= 1) {
        stopViewAudio();
      }
    }, 25);
  });
  return viewAudioFadePromise;
}

function playViewLoopAudio(view, spec, player) {
  if (typeof Audio === "undefined") return;
  clearViewAudioFade();
  if (!viewAudioEl) {
    viewAudioEl = new Audio();
    viewAudioEl.loop = true;
    viewAudioEl.preload = "auto";
  }
  if (viewAudioUrl !== spec.url) {
    viewAudioEl.src = spec.url;
    viewAudioUrl = spec.url;
  }
  viewAudioEl.loop = true;
  viewAudioEl.volume = spec.volume ?? HUB_BGM_VOLUME;
  viewAudioEl.muted = Boolean(viewMuted[view] || player?.muted);

  const attemptPlay = () => {
    if (activeView !== view || !viewAudioEl) return;
    viewAudioEl.volume = spec.volume ?? HUB_BGM_VOLUME;
    viewAudioEl.muted = Boolean(viewMuted[view] || player?.muted);
    const p = viewAudioEl.play();
    if (p && typeof p.catch === "function") {
      p.catch(() => {
        if (viewAudioGestureCleanup || activeView !== view) return;
        const onGesture = () => {
          if (viewAudioGestureCleanup) {
            viewAudioGestureCleanup();
            viewAudioGestureCleanup = null;
          }
          if (activeView === view && viewAudioEl && !viewAudioEl.muted) {
            void viewAudioEl.play().catch(() => {});
          }
        };
        window.addEventListener("pointerdown", onGesture, true);
        window.addEventListener("keydown", onGesture, true);
        window.addEventListener("touchstart", onGesture, true);
        viewAudioGestureCleanup = () => {
          window.removeEventListener("pointerdown", onGesture, true);
          window.removeEventListener("keydown", onGesture, true);
          window.removeEventListener("touchstart", onGesture, true);
        };
      });
    }
  };

  attemptPlay();
}

function ensurePlayerSubscription(player) {
  if (playerSubscribed || !player || typeof player.subscribe !== "function") return;
  playerSubscribed = true;
  player.subscribe((st) => {
    if (viewAudioEl && (activeView === "shop" || activeView === "poh")) {
      viewAudioEl.muted = Boolean(viewMuted[activeView] || st.muted);
    }
  });
}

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
  ensurePlayerSubscription(player);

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
  let suspendedByView = Boolean(window.__funengExclusiveBgmView);

  const playCurrent = (force = true) => {
    if (suspendedByView || window.__funengExclusiveBgmView) return;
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
        if (suspendedByView || window.__funengExclusiveBgmView) return;
        idx += 1;
        if (idx >= queue.length) {
          queue = shuffleTracks(HUB_NORMAL_TRACKS, track.url);
          idx = 0;
        }
        playCurrent(true);
      }
    });
  };

  // Start immediately on site load (unless an exclusive view is active)
  if (!suspendedByView) {
    playCurrent(true);
  }

  // If browser autoplay policy suspends AudioContext until first interaction, resume once on first tap/key
  const unlockOnce = () => {
    if (!suspendedByView && !window.__funengExclusiveBgmView && player.status === "waiting-gesture") {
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

  const ctrl = {
    active: true,
    next() {
      if (suspendedByView || window.__funengExclusiveBgmView) return;
      const prev = queue[idx];
      idx += 1;
      if (idx >= queue.length) {
        queue = shuffleTracks(HUB_NORMAL_TRACKS, prev?.url);
        idx = 0;
      }
      playCurrent(true);
    },
    pauseForView() {
      suspendedByView = true;
      if (player.sourceTag === "hub-bgm") {
        player.pause();
      }
    },
    resumeAfterView() {
      suspendedByView = false;
      if (window.__funengExclusiveBgmView) return;
      if (player.sourceTag === "hub-bgm" && player.status === "paused") {
        player.setVolume(targetVol, { persist: false });
        void player.play();
      } else if (player.sourceTag !== "hub-bgm" || player.status !== "playing") {
        playCurrent(true);
      }
    },
    getPlayer: () => player
  };

  window.__funengHubBgmCtrl = ctrl;
  return ctrl;
}

export function syncHubViewBgm(view, { prevView = null, skipFade = false } = {}) {
  if (typeof window === "undefined") return;
  const nextView = String(view || "home");
  const prevGroup = prevView !== null ? getViewBgmGroup(String(prevView)) : lastBgmGroup;
  const nextGroup = getViewBgmGroup(nextView);

  activeView = nextView;
  lastBgmGroup = nextGroup;

  const player = getRuneScapeMidiPlayer();
  ensurePlayerSubscription(player);

  const isExclusive = EXCLUSIVE_BGM_VIEWS.has(nextView);
  window.__funengExclusiveBgmView = isExclusive ? nextView : "";

  const musicChanged = !skipFade && prevGroup !== nextGroup;
  const myToken = ++bgmTransitionToken;

  const startNextBgm = () => {
    if (myToken !== bgmTransitionToken) return;
    const viewSpec = VIEW_BGM_TRACKS[nextView];
    if (viewSpec) {
      window.__funengHubBgmCtrl?.pauseForView?.();
      window.__funengXmasBgmCtrl?.pauseForView?.();

      if (viewSpec.type === "audio") {
        if (player && player.status !== "idle" && player.status !== "paused") {
          player.pause();
        }
        playViewLoopAudio(nextView, viewSpec, player);
        return;
      }

      stopViewAudio();
      if (viewSpec.type === "midi" && player) {
        if (viewMuted[nextView]) {
          player.pause();
          return;
        }
        if (typeof player.setSoundFont === "function" && player.selectedSoundFont !== "osrs-hq") {
          void player.setSoundFont("osrs-hq");
        }
        void player.playUrl(viewSpec.url, {
          volume: viewSpec.volume ?? HUB_BGM_VOLUME,
          loop: true,
          muted: false,
          sourceTag: "game-bgm",
          label: viewSpec.label,
          fileName: viewSpec.fileName,
          autoplay: true,
          force: true
        });
      }
      return;
    }

    stopViewAudio();

    if (nextView === "defend" || nextView === "fishing") {
      window.__funengHubBgmCtrl?.pauseForView?.();
      window.__funengXmasBgmCtrl?.pauseForView?.();
      if (player && player.status !== "idle" && player.status !== "paused") {
        player.pause();
      }
      return;
    }

    // Default Hub views: restore seasonal Christmas BGM or normal 9-track OSRS shuffle
    if (window.__funengXmasBgmCtrl?.resumeAfterView) {
      window.__funengXmasBgmCtrl.resumeAfterView();
    } else if (window.__funengHubBgmCtrl?.resumeAfterView) {
      window.__funengHubBgmCtrl.resumeAfterView();
    }
  };

  if (musicChanged) {
    const fadeTasks = [];
    if (viewAudioEl && !viewAudioEl.paused && !viewAudioEl.ended && !viewAudioEl.muted) {
      fadeTasks.push(fadeOutViewAudio(FADE_OUT_MS));
    } else {
      stopViewAudio();
    }
    if (player && player.status === "playing" && !player.muted) {
      fadeTasks.push(player.fadeOutAndPause(FADE_OUT_MS));
    }

    if (fadeTasks.length > 0) {
      window.__funengHubBgmCtrl?.pauseForView?.();
      window.__funengXmasBgmCtrl?.pauseForView?.();
      window.__funengBgmFadingOut = true;
      const combined = Promise.all(fadeTasks).finally(() => {
        if (window.__funengBgmFadePromise === combined) {
          window.__funengBgmFadePromise = null;
          window.__funengBgmFadingOut = false;
        }
      });
      window.__funengBgmFadePromise = combined;
      void combined.then(() => {
        startNextBgm();
      });
      return combined;
    }
  }

  // No active fade needed (same music group, e.g. home <-> profile, or nothing was playing)
  if (!musicChanged && nextGroup === "hub") {
    return;
  }
  startNextBgm();
  return Promise.resolve();
}

export function setHubViewAudioMuted(view, muted) {
  if (!(view in viewMuted)) return;
  viewMuted[view] = Boolean(muted);
  if (activeView === view) {
    syncHubViewBgm(view, { skipFade: true });
  }
}

if (typeof window !== "undefined") {
  window.__funengSetViewAudioMuted = setHubViewAudioMuted;
}
