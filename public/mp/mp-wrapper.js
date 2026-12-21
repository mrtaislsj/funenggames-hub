// Track 1: Existing Hub Game Wrapper for Mode B Multiplayer
// Injects window.MP_DECK_OVERRIDE into the framed hub game, pins a 52px 32-bit <canvas>
// Live Classmate Race Ribbon across the top of the 4:3 stage (culling up to 50 players cleanly),
// and alternates Phase 1 Calm Question Gate with 4.0s active arcade play windows.
// Strictly ZERO Unicode emojis and ZERO SVG elements anywhere in this file.

import { createArenaLoop, createSpring, drawBevelBar } from "./mp-canvas.js?v=7";
import { createMpDeckAdapter } from "./mp-deck-adapter.js?v=2";
import { mpSprites } from "./mp-sprites.js";

const PHASE2_ARCADE_MS = 4000;

export function createMpHubGameWrapper({
  stageEl,
  initialState,
  deck,
  me,
  audio,
  onStateUpdated,
  onMatchFinished
}) {
  let latestState = initialState;
  let phase2Timer = null;
  let phase2DeadlineMs = 0;
  let destroyed = false;
  const smoothProgress = new Map();

  stageEl.innerHTML = "";
  const frameBox = document.createElement("div");
  frameBox.className = "mp-stage-4x3";

  // 52px Live Classmate Race Ribbon (<canvas>)
  const ribbonWrap = document.createElement("div");
  ribbonWrap.className = "mp-race-ribbon-wrap";
  const ribbonCanvas = document.createElement("canvas");
  ribbonCanvas.className = "mp-race-ribbon-canvas";
  ribbonWrap.appendChild(ribbonCanvas);

  const viewport = document.createElement("div");
  viewport.className = "mp-stage-viewport";

  const gameFolder = encodeURIComponent(latestState?.room?.game_id || "");
  const pin = encodeURIComponent(latestState?.room?.pin || "");
  const iframe = document.createElement("iframe");
  iframe.className = "mp-wrapper-iframe";
  iframe.src = `/${gameFolder}/?mp_pin=${pin}`;
  iframe.title = latestState?.room?.game_title || "Multiplayer Arcade Stage";

  const injectDeckOverride = () => {
    try {
      if (iframe.contentWindow) {
        iframe.contentWindow.MP_DECK_OVERRIDE = {
          pin: latestState?.room?.pin || "",
          title: deck?.title || "",
          items: deck?.items || [],
          questionOrder: deck?.question_order || []
        };
      }
    } catch {
      // Same-origin safety guard
    }
  };
  iframe.addEventListener("load", injectDeckOverride);

  const phase2Banner = document.createElement("div");
  phase2Banner.className = "mp-phase2-controls hidden";
  const boostBtn = document.createElement("button");
  boostBtn.type = "button";
  boostBtn.className = "mp-action-btn gold";
  boostBtn.textContent = "ARCADE WINDOW ACTIVE — PLAY!";
  phase2Banner.appendChild(boostBtn);

  const questionOverlay = document.createElement("div");
  questionOverlay.className = "mp-question-overlay";

  viewport.append(iframe, phase2Banner, questionOverlay);
  frameBox.append(ribbonWrap, viewport);
  stageEl.appendChild(frameBox);

  // Mute click handler on the right side of the 52px Race Ribbon
  ribbonCanvas.addEventListener("click", (e) => {
    const rect = ribbonCanvas.getBoundingClientRect();
    if (e.clientX - rect.left >= rect.width - 48) {
      audio?.toggleMute?.();
    }
  });

  function pickVisibleRacers(players, myLogin) {
    if (players.length <= 10) return players;
    const picked = new Map();
    for (let i = 0; i < Math.min(3, players.length); i += 1) {
      picked.set(players[i].login_id, players[i]);
    }
    const myIdx = players.findIndex((p) => p.login_id.toLowerCase() === myLogin);
    if (myIdx >= 0) {
      for (let k = Math.max(0, myIdx - 3); k <= Math.min(players.length - 1, myIdx + 3); k += 1) {
        picked.set(players[k].login_id, players[k]);
      }
    }
    return [...picked.values()].slice(0, 11);
  }

  const ribbonLoop = createArenaLoop(ribbonCanvas, {
    onUpdate(dt) {
      const players = latestState?.players || [];
      const maxGoal = latestState?.room?.win_mode === "target"
        ? Math.max(5, Number(latestState.room.win_value) || 15)
        : Math.max(10, ...players.map((p) => p.correct_count || 0), 10);

      for (const p of players) {
        mpSprites.getCompanionAsset(p.pet_id);
        let sp = smoothProgress.get(p.login_id);
        if (!sp) {
          sp = createSpring(0, 140, 18);
          smoothProgress.set(p.login_id, sp);
        }
        const pct = Math.min(1, ((Number(p.correct_count) || 0) + (Number(p.progress_value) || 0) * 0.25) / maxGoal);
        sp.setTarget(pct);
        sp.update(dt);
      }
    },
    onRender(ctx, w, h, t) {
      ctx.fillStyle = "#060e22";
      ctx.fillRect(0, 0, w, h);

      const players = latestState?.players || [];
      const myLogin = String(me?.login_id || "").toLowerCase();
      const myEntry = players.find((p) => p.login_id.toLowerCase() === myLogin);
      const myRank = myEntry ? myEntry.rank : 1;

      // Left Rank & Clock plaque
      const leftW = Math.min(188, w * 0.28);
      ctx.fillStyle = "#0c193a";
      ctx.fillRect(0, 0, leftW, h);
      ctx.strokeStyle = "rgba(56,189,248,0.45)";
      ctx.strokeRect(0.5, 0.5, leftW - 1, h - 1);

      const sec = Number(latestState?.room?.time_remaining_sec) || 0;
      const clockTxt = latestState?.room?.win_mode === "target"
        ? `TARGET ${myEntry?.correct_count || 0}/${latestState?.room?.win_value || 15}`
        : `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, "0")}`;

      ctx.fillStyle = "#facc15";
      ctx.font = "900 12px Orbitron, sans-serif";
      ctx.textBaseline = "middle";
      ctx.fillText(`RANK #${myRank}/${players.length}`, 10, 17);
      ctx.fillStyle = "#67e8f9";
      ctx.font = "800 11px Orbitron, monospace";
      ctx.fillText(clockTxt, 10, 36);

      // Center Race Track Lane
      const rightW = 46;
      const trackX = leftW + 12;
      const trackW = Math.max(80, w - leftW - rightW - 24);
      ctx.fillStyle = "#09132c";
      ctx.fillRect(trackX, 10, trackW, h - 20);
      ctx.strokeStyle = "rgba(148,163,184,0.35)";
      ctx.strokeRect(trackX, 10, trackW, h - 20);

      // Finish checkered flag line
      ctx.fillStyle = "#facc15";
      ctx.fillRect(trackX + trackW - 4, 10, 4, h - 20);

      if (phase2DeadlineMs > performance.now()) {
        const pctLeft = Math.max(0, (phase2DeadlineMs - performance.now()) / PHASE2_ARCADE_MS);
        drawBevelBar(ctx, trackX, h - 7, trackW, 5, pctLeft, "#fde047", "#ca8a04");
      }

      const visible = pickVisibleRacers(players, myLogin);
      for (let i = visible.length - 1; i >= 0; i -= 1) {
        const p = visible[i];
        const sp = smoothProgress.get(p.login_id);
        const pct = sp ? sp.value : 0;
        const rx = trackX + 16 + pct * Math.max(20, trackW - 36);
        const ry = 25 + Math.sin(t * 6 + i) * 2;
        const isMe = p.login_id.toLowerCase() === myLogin;

        if (p.streak >= 2) {
          mpSprites.drawSprite(ctx, "flame", rx - 14, ry, 14, 14);
        }
        if (isMe) {
          ctx.save();
          ctx.strokeStyle = "#facc15";
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(rx, ry, 15, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();
        }
        const comp = mpSprites.getCompanionAsset(p.pet_id);
        mpSprites.drawSprite(ctx, comp, rx, ry, 26, 26);
      }

      // Right Mute Icon
      const iconKey = audio?.isMuted?.() ? "sound_off" : "sound_on";
      mpSprites.drawSprite(ctx, iconKey, w - 23, h / 2, 22, 22, { fallbackKey: iconKey });
    }
  });

  async function redeemArcadeWindow(actionToken) {
    try {
      const res = await fetch("/api/mp/progress", {
        method: "POST",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          pin: latestState?.room?.pin,
          phase: "action",
          action_token: actionToken,
          bonus_points: 85
        })
      });
      const data = await res.json();
      if (data?.state) {
        latestState = data.state;
        onStateUpdated?.(data.state);
      }
    } catch {
      // Ignore transient network errors
    }
  }

  const adapter = createMpDeckAdapter({
    overlayEl: questionOverlay,
    deck,
    pin: latestState?.room?.pin,
    audio,
    onStateUpdated(nextState) {
      latestState = nextState;
      onStateUpdated?.(nextState);
    },
    onMatchFinished(finalState) {
      onMatchFinished?.(finalState);
    },
    onEarnedAction({ actionToken }) {
      if (destroyed) return;
      phase2Banner.classList.remove("hidden");
      phase2DeadlineMs = performance.now() + PHASE2_ARCADE_MS;
      redeemArcadeWindow(actionToken);
      if (phase2Timer) clearTimeout(phase2Timer);
      phase2Timer = setTimeout(() => {
        if (destroyed) return;
        phase2DeadlineMs = 0;
        phase2Banner.classList.add("hidden");
        adapter.resumeNextQuestion();
      }, PHASE2_ARCADE_MS);
    }
  });

  return {
    updateState(nextState) {
      latestState = nextState;
    },
    destroy() {
      destroyed = true;
      if (phase2Timer) clearTimeout(phase2Timer);
      ribbonLoop.destroy();
      adapter.destroy();
    }
  };
}
