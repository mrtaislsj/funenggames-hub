// Track 2 AAA 2D Arena Orchestrator & Shared 4:3 Match HUD
// Coordinates Phase 1 Calm Question Gate (mp-deck-adapter.js) and Phase 2 interactive
// bursts across all 5 dedicated arena modules under public/mp/arenas/.
// Strictly ZERO Unicode emojis and ZERO SVG elements anywhere in this file.

import { createArenaLoop } from "./mp-canvas.js?v=7";
import { createMpDeckAdapter } from "./mp-deck-adapter.js?v=2";
import { paintProceduralAudioIcon } from "./mp-audio.js?v=2";
import { MultiRenderHost } from "../live/engines/multi-render-host.js?v=2";
import createBossRaidScene, { createBossRaidArena } from "./arenas/mp_boss_raid/index.js?v=2";
import createGrandPrixScene, { createGrandPrixArena } from "./arenas/mp_grand_prix/index.js?v=2";
import createGoldRushScene, { createGoldRushArena } from "./arenas/mp_gold_rush/index.js?v=2";
import createTerritoryScene, { createTerritoryArena } from "./arenas/mp_territory/index.js?v=2";
import createPetArenaScene, { createPetArena } from "./arenas/mp_pet_arena/index.js?v=2";

const ARENA_ART_STYLE = Object.freeze({
  mp_boss_raid: "PIXEL_HD2D",
  mp_grand_prix: "NEON_HYPER_ARCADE",
  mp_gold_rush: "NEON_HYPER_ARCADE",
  mp_territory: "PAINTERLY_STORYBOOK",
  mp_pet_arena: "PAINTERLY_STORYBOOK"
});

const MP_SCENE_FACTORIES = Object.freeze({
  mp_boss_raid: createBossRaidScene,
  mp_grand_prix: createGrandPrixScene,
  mp_gold_rush: createGoldRushScene,
  mp_territory: createTerritoryScene,
  mp_pet_arena: createPetArenaScene
});

function buildArenaInstance(gameId, deps) {
  if (gameId === "mp_boss_raid") return createBossRaidArena(deps);
  if (gameId === "mp_grand_prix") return createGrandPrixArena(deps);
  if (gameId === "mp_gold_rush") return createGoldRushArena(deps);
  if (gameId === "mp_territory") return createTerritoryArena(deps);
  return createPetArena(deps);
}

export function createMpArenaController({
  stageEl,
  initialState,
  deck,
  me,
  audio,
  onStateUpdated,
  onMatchFinished
}) {
  let latestState = initialState;
  let destroyed = false;

  stageEl.innerHTML = "";
  const frameBox = document.createElement("div");
  frameBox.className = "mp-stage-4x3";

  // Top Match HUD Bar
  const hud = document.createElement("div");
  hud.className = "mp-stage-hud";

  const hudLeft = document.createElement("div");
  hudLeft.className = "mp-hud-left";
  const titlePill = document.createElement("span");
  titlePill.className = "mp-hud-pill cyan";
  titlePill.textContent = latestState?.room?.game_title || "MULTIPLAYER ARENA";
  const rankPill = document.createElement("span");
  rankPill.className = "mp-hud-pill gold";
  hudLeft.append(titlePill, rankPill);

  const hudCenter = document.createElement("div");
  hudCenter.className = "mp-hud-center";
  const eventTicker = document.createElement("span");
  eventTicker.style.fontSize = "12px";
  eventTicker.style.fontWeight = "800";
  eventTicker.style.color = "#cbd5e1";
  eventTicker.style.whiteSpace = "nowrap";
  eventTicker.style.overflow = "hidden";
  eventTicker.style.textOverflow = "ellipsis";
  eventTicker.style.maxWidth = "260px";
  hudCenter.appendChild(eventTicker);

  const hudRight = document.createElement("div");
  hudRight.className = "mp-hud-right";
  const scorePill = document.createElement("span");
  scorePill.className = "mp-hud-pill green";
  const timerPill = document.createElement("span");
  timerPill.className = "mp-hud-pill";
  const audioCluster = document.createElement("div");
  audioCluster.className = "mp-audio-cluster";
  const muteBtn = document.createElement("button");
  muteBtn.type = "button";
  muteBtn.className = "mp-btn";
  muteBtn.style.minHeight = "30px";
  muteBtn.style.padding = "3px 8px";
  const muteIcon = document.createElement("canvas");
  muteIcon.width = 20;
  muteIcon.height = 20;
  paintProceduralAudioIcon(muteIcon, {
    muted: Boolean(audio?.isMuted?.()),
    volume: audio?.getVolume?.() ?? 0.8
  });
  muteBtn.appendChild(muteIcon);

  const volSlider = document.createElement("input");
  volSlider.type = "range";
  volSlider.min = "0";
  volSlider.max = "100";
  volSlider.value = String(Math.round((audio?.getVolume?.() ?? 0.8) * 100));
  volSlider.className = "mp-volume-slider";
  volSlider.title = "Master Procedural Synth Volume";

  muteBtn.addEventListener("click", () => {
    const nextMuted = audio?.toggleMute?.();
    paintProceduralAudioIcon(muteIcon, {
      muted: Boolean(nextMuted),
      volume: audio?.getVolume?.() ?? 0.8
    });
  });
  volSlider.addEventListener("input", () => {
    audio?.setVolume?.(Number(volSlider.value) / 100);
    paintProceduralAudioIcon(muteIcon, {
      muted: Boolean(audio?.isMuted?.()),
      volume: audio?.getVolume?.() ?? 0.8
    });
  });
  audioCluster.append(muteBtn, volSlider);
  hudRight.append(scorePill, timerPill, audioCluster);
  hud.append(hudLeft, hudCenter, hudRight);

  const viewport = document.createElement("div");
  viewport.className = "mp-stage-viewport";
  const multiRenderBg = document.createElement("div");
  multiRenderBg.className = "mp-multirender-bg-layer";
  const canvas = document.createElement("canvas");
  canvas.className = "mp-arena-canvas";
  canvas.style.position = "relative";
  canvas.style.zIndex = "2";
  const phase2Controls = document.createElement("div");
  phase2Controls.className = "mp-phase2-controls";
  const questionOverlay = document.createElement("div");
  questionOverlay.className = "mp-question-overlay";

  viewport.append(multiRenderBg, canvas, phase2Controls, questionOverlay);
  frameBox.append(hud, viewport);
  stageEl.appendChild(frameBox);

  const activeGameId = latestState?.room?.game_id || "mp_boss_raid";
  const sceneFactory = MP_SCENE_FACTORIES[activeGameId] || createBossRaidScene;
  const sceneMod = sceneFactory();
  let multiHost = null;
  if (sceneMod.engine === "ENGINE_A_THREE_3D") {
    multiHost = new MultiRenderHost(multiRenderBg, { audio, aspect: "4:3", isPreview: false });
    multiHost.registerMode(activeGameId, sceneMod);
    multiHost.setMode(activeGameId).then(() => {
      if (multiHost?.activeEngineId === "ENGINE_A_THREE_3D") {
        canvas.style.opacity = "0";
      }
    });
    multiHost.updateSnapshot({
      room: { game_mode: activeGameId, mode_state: latestState?.room?.arena_state || {} },
      players: latestState?.players || []
    });
    multiHost.start();
  }
  let arena = null;
  const loop = createArenaLoop(canvas, {
    artStyle: ARENA_ART_STYLE[activeGameId] || "pixel32",
    getRenderer() {
      return arena;
    },
    onUpdate(dt, t, w, h) {
      arena?.update?.(dt, t, w, h);
    },
    onRender(ctx, w, h, t, isHitStop) {
      arena?.render?.(ctx, w, h, t, isHitStop);
    }
  });

  arena = buildArenaInstance(latestState?.room?.game_id, {
    controlsEl: phase2Controls,
    audio,
    loop,
    initialState: latestState,
    me
  });

  canvas.addEventListener("pointerdown", (e) => {
    const rect = canvas.getBoundingClientRect();
    const rawX = e.clientX - rect.left;
    const rawY = e.clientY - rect.top;
    const nx = rect.width > 0 ? rawX / rect.width : 0.5;
    const ny = rect.height > 0 ? rawY / rect.height : 0.5;
    const { width: vw, height: vh } = loop.getSize();
    const px = nx * vw;
    const py = ny * vh;
    arena?.handleTouchStart?.(px);
    arena?.handlePointerDown?.(nx, ny, px, py);
  });
  canvas.addEventListener("pointerup", (e) => {
    const rect = canvas.getBoundingClientRect();
    const nx = rect.width > 0 ? (e.clientX - rect.left) / rect.width : 0.5;
    const { width: vw } = loop.getSize();
    arena?.handleTouchEnd?.(nx * vw);
  });

  function syncHud(st) {
    const players = st?.players || [];
    const myLogin = String(me?.login_id || "").toLowerCase();
    const myRow = players.find((p) => p.login_id.toLowerCase() === myLogin);
    rankPill.textContent = `RANK #${myRow?.rank || 1}/${players.length}`;
    scorePill.textContent = `${myRow?.score || 0} PTS | STREAK ${myRow?.streak || 0}`;

    if (st?.room?.win_mode === "target") {
      timerPill.textContent = `${myRow?.correct_count || 0}/${st?.room?.win_value || 15} GOAL`;
    } else {
      const sec = Math.max(0, Number(st?.room?.time_remaining_sec) || 0);
      timerPill.textContent = `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, "0")}`;
    }

    const latestEvt = st?.arena?.recent_events?.[0];
    eventTicker.textContent = latestEvt?.text || "Answer accurately to unleash attacks!";
  }
  syncHud(latestState);

  async function submitPhase2Action(actionToken, actionPayload) {
    try {
      const res = await fetch("/api/mp/progress", {
        method: "POST",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          pin: latestState?.room?.pin,
          phase: "action",
          action_token: actionToken,
          ...(actionPayload || {})
        })
      });
      const data = await res.json();
      if (data?.state) {
        latestState = data.state;
        arena?.updateState?.(data.state);
        syncHud(data.state);
        onStateUpdated?.(data.state);
        if (data.state.room?.status === "finished") {
          onMatchFinished?.(data.state);
          return;
        }
      }
      if (data?.action_result?.summary) {
        eventTicker.textContent = data.action_result.summary;
      }
    } catch {
      // Continue smoothly on transient hiccup
    }
    if (!destroyed && latestState?.room?.status === "playing") {
      adapter.resumeNextQuestion();
    }
  }

  const adapter = createMpDeckAdapter({
    overlayEl: questionOverlay,
    deck,
    pin: latestState?.room?.pin,
    audio,
    onStateUpdated(nextState) {
      latestState = nextState;
      arena?.updateState?.(nextState);
      syncHud(nextState);
      onStateUpdated?.(nextState);
    },
    onMatchFinished(finalState) {
      onMatchFinished?.(finalState);
    },
    onEarnedAction(info) {
      if (destroyed) return;
      arena.startActionWindow(info, (actionPayload) => {
        submitPhase2Action(info.actionToken, actionPayload);
      });
    }
  });

  return {
    updateState(nextState) {
      latestState = nextState;
      arena?.updateState?.(nextState);
      multiHost?.updateSnapshot({
        room: { game_mode: activeGameId, mode_state: nextState?.room?.arena_state || {} },
        players: nextState?.players || []
      });
      syncHud(nextState);
    },
    destroy() {
      destroyed = true;
      adapter.destroy();
      arena?.destroy?.();
      multiHost?.dispose();
      loop.destroy();
    }
  };
}
