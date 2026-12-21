// Student iPad Touch Console for LIVE Whole-Class Interactive System (Mode A)
// Viewport-bounded 4:3 stage modal, visualViewport keyboard-safe, unified LiveVisualTokens pads.
// Strictly ZERO Unicode emojis and ZERO SVG elements anywhere in this file.

import {
  LiveVisualTokens,
  createCompanionElement,
  createLivePixelIconCanvas,
  mountInteractivePinCanvas,
  mountInteractiveSliderCanvas,
  paintLivePixelIcon,
  renderCountdownBarCanvas
} from "./live-canvas.js?v=7";
import { getSharedLiveAudio } from "./live-audio.js?v=8";
import { createModeCrestCanvas } from "./live-stage.js?v=7";
import { getClientModeMeta } from "./modes/index.js?v=11";
import {
  getBatchBStripSignature,
  isClientBatchBMode,
  mountBatchBPlayerControls
} from "./live-player-batch-b.js?v=1";
import {
  mountBeat2Panel,
  mountBeatCues,
  mountPrechoiceBar
} from "./ui/beat-orchestrator.js?v=4";
import { renderMedallionStrip } from "./ui/medallions.js?v=1";

// Skyline Greenhouse "Seed Packet Found" canvas badge (zero SVG, zero emoji)
const GH_SEED_COLORS = {
  meadow: ["#84cc16", "#d9f99d", "#365314"],
  cloudforest: ["#14b8a6", "#99f6e4", "#134e4a"],
  celestial: ["#8b5cf6", "#facc15", "#2e1065"]
};
function paintGreenhouseSeedPacket(cvs, tier) {
  const [main, foil, dark] = GH_SEED_COLORS[tier] || GH_SEED_COLORS.meadow;
  const g = cvs.getContext("2d");
  if (!g) return;
  g.clearRect(0, 0, cvs.width, cvs.height);
  g.fillStyle = dark;
  g.fillRect(6, 6, 32, 42);
  g.fillStyle = main;
  g.fillRect(8, 10, 28, 36);
  g.fillStyle = foil;
  for (let x = 8; x < 36; x += 4) g.fillRect(x, 6, 2, 4);
  g.fillStyle = "#fef3c7";
  g.fillRect(11, 18, 22, 16);
  g.fillStyle = main;
  g.beginPath();
  g.ellipse(22, 26, 3, 6, 0, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = "#4d7c0f";
  g.fillRect(21, 30, 2, 4);
  g.fillStyle = foil;
  g.fillRect(11, 38, 22, 3);
}

const SCORED_TYPES = new Set([
  "quiz",
  "true_false",
  "type_answer",
  "puzzle",
  "slider",
  "pin_answer"
]);

export function createLivePlayerController({
  container,
  user,
  headerActionsEl,
  headerPinEl,
  onThemeChanged,
  onVisualStateChanged,
  onLiveActiveChanged,
  onPointsChanged,
  onNotify
}) {
  const audio = getSharedLiveAudio();
  audio.setStemLoopAllowed?.(false);
  const isAdminPlayer = String(user?.role || "").trim().toLowerCase() === "admin";
  const myLoginLower = String(user?.login_id || "").trim().toLowerCase();

  const state = {
    pin: "",
    joined: false,
    joining: false,
    submitting: false,
    themeId: "stadium",
    renderedThemeId: "stadium",
    snapshot: null,
    stageRenderKey: "",
    modeStripKey: "",
    sceneState: "lobby",
    lastBurstKey: "",
    serverOffsetMs: 0,
    antiMashTimer: null,
    pendingShieldTaps: 0,
    shieldFlushTimer: null,
    pendingModePayload: null,
    lastRoundIndex: -1,
    pollSeq: 0,
    latestAppliedPollSeq: 0
  };

  let modeTriggerHostEl = null;
  let currentStageFrameEl = null;
  let beat2Ctl = null;

  function teardownBeat2() {
    if (beat2Ctl) {
      try {
        beat2Ctl.destroy();
      } catch {}
      beat2Ctl = null;
    }
  }

  function modePalette() {
    const meta = getClientModeMeta(String(state.snapshot?.room?.game_mode || "classic"));
    return { primary: meta.primary || "#3c84f5", accent: meta.accent || "#f7c631" };
  }

  async function sendPlayerModeAction(actionPayload) {
    if (!state.pin) return null;
    try {
      const res = await fetch("/api/live/action", {
        method: "POST",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ pin: state.pin, ...actionPayload })
      });
      const data = await res.json().catch(() => null);
      if (!res.ok || !data?.ok) {
        if (data?.error) notify(data.error);
        return null;
      }
      await pollStateOnce();
      return data;
    } catch {
      return null;
    }
  }

  function queueShieldMashTap() {
    audio.play("shield_tap");
    state.pendingShieldTaps = Math.min(4, state.pendingShieldTaps + 1);
    if (state.shieldFlushTimer) return;
    state.shieldFlushTimer = setTimeout(async () => {
      const taps = Math.max(1, state.pendingShieldTaps);
      state.pendingShieldTaps = 0;
      state.shieldFlushTimer = null;
      await sendPlayerModeAction({ action: "shield_tap", taps });
    }, 160);
  }

  let pollTimer = null;
  let clockTimer = null;
  let ipadCountdownCanvas = null;

  function notify(msg) {
    if (typeof onNotify === "function") onNotify(msg);
  }

  function emitSceneState(nextScene, burstKind = "") {
    const changed = state.sceneState !== nextScene;
    state.sceneState = nextScene;
    if (typeof onVisualStateChanged === "function" && (changed || burstKind)) {
      onVisualStateChanged({ sceneState: nextScene, burst: burstKind });
    }
  }

  function createStageFrame(layoutClass = "is-center-layout") {
    teardownBeat2();
    container.innerHTML = "";
    ipadCountdownCanvas = null;
    modeTriggerHostEl = document.createElement("div");
    modeTriggerHostEl.className = "live-mode-trigger-host";
    const frame = document.createElement("section");
    frame.className = `live-student-stage-frame ${layoutClass}`;
    currentStageFrameEl = frame;
    frame.appendChild(modeTriggerHostEl);
    container.appendChild(frame);
    state.modeStripKey = "";
    syncModeTriggerStrip();
    return frame;
  }

  function setModeTriggerVisibility() {
    if (!currentStageFrameEl || !modeTriggerHostEl) return;
    currentStageFrameEl.classList.toggle("has-mode-trigger", modeTriggerHostEl.childElementCount > 0);
  }

  function syncModeTriggerStrip() {
    if (!modeTriggerHostEl) return;
    const snap = state.snapshot;
    const room = snap?.room;
    const gm = String(room?.game_mode || "classic");
    if (!room || gm === "classic" || room.phase === "podium" || room.phase === "ended") {
      modeTriggerHostEl.innerHTML = "";
      state.modeStripKey = "";
      setModeTriggerVisibility();
      return;
    }

    const ms = room.mode_state || {};
    const myP = snap.my_player;
    const teamId = myP?.team_id || "";
    const myClass = ms.player_classes?.[myLoginLower] || myP?.role_class || "striker";
    const megaReady = Boolean(ms.mega_yank_ready?.[myLoginLower]);
    const tel = ms.telegraph;
    const telActive = Boolean(tel?.active && !tel?.resolved);
    const hasSoot = Boolean(ms.soot_players?.[myLoginLower]);
    const hasStatic = Array.isArray(ms.static_players) && ms.static_players.includes(myLoginLower);
    const slimeBlocks = Number(ms.cauldrons?.[teamId || "A"]?.slime_blocks) || 0;
    const showClassPicker =
      gm === "boss_raid" &&
      !telActive &&
      (room.phase === "lobby" || room.phase === "reveal" || room.phase === "leaderboard" || Boolean(snap.my_answer?.locked_in));

    const batchBSig = getBatchBStripSignature(gm, ms, myLoginLower);

    const stripKey = [
      gm,
      room.phase,
      teamId,
      myClass,
      megaReady ? "1" : "0",
      telActive ? `tel:${tel.shield_taps}:${tel.target_taps}` : "notel",
      showClassPicker ? "cls" : "nocls",
      hasSoot ? "soot" : "",
      hasStatic ? "stat" : "",
      slimeBlocks,
      batchBSig
    ].join("|");

    if (stripKey === state.modeStripKey) return;
    state.modeStripKey = stripKey;
    modeTriggerHostEl.innerHTML = "";

    // 1. Urgent Boss Raid 5-Second Telegraph Shield Mash Trigger
    if (gm === "boss_raid" && telActive) {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "live-shield-mash-btn";
      btn.textContent = `MASH SHIELD! (${tel.shield_taps || 0}/${tel.target_taps || 6}) — BLOCK ${
        ms.boss_attack_name || "BOSS ATTACK"
      }!`;
      btn.addEventListener("pointerdown", (e) => {
        e.preventDefault();
        queueShieldMashTap();
      });
      btn.addEventListener("click", (e) => {
        if (e.detail === 0) queueShieldMashTap();
      });
      modeTriggerHostEl.appendChild(btn);
      setModeTriggerVisibility();
      return;
    }

    // 2. Charged Tug-of-War Mega Yank Trigger
    if (gm === "tug_of_war" && megaReady && (room.phase === "question" || room.phase === "reveal")) {
      const yankBtn = document.createElement("button");
      yankBtn.type = "button";
      yankBtn.className = "live-mega-yank-btn";
      yankBtn.textContent = "MEGA YANK! (3x STREAK CHARGED — TAP NOW!)";
      yankBtn.addEventListener("click", () => {
        audio.play("mega_yank_snap");
        sendPlayerModeAction({ action: "mega_yank" });
      });
      modeTriggerHostEl.appendChild(yankBtn);
      setModeTriggerVisibility();
      return;
    }

    // 3. Boss Raid Class Picker Bar (Striker / Medic / Tank) or Status Strip
    if (showClassPicker || hasSoot || hasStatic || slimeBlocks > 0) {
      const bar = document.createElement("div");
      bar.className = "live-player-mode-bar";

      if (showClassPicker) {
        const picker = document.createElement("div");
        picker.className = "live-class-picker-row";
        [
          { id: "striker", label: "STRIKER (DMG)", icon: "sword", col: "#f87171" },
          { id: "medic", label: "MEDIC (HEAL)", icon: "medic", col: "#34d399" },
          { id: "tank", label: "TANK (SHIELD)", icon: "shield", col: "#38bdf8" }
        ].forEach((c) => {
          const b = document.createElement("button");
          b.type = "button";
          b.className = `live-class-btn ${myClass === c.id ? "is-active" : ""}`;
          b.append(createModeCrestCanvas(c.icon, 16, c.col, "#fef08a"), document.createTextNode(c.label));
          b.addEventListener("click", () => {
            audio.play("lock_in");
            sendPlayerModeAction({ action: "select_class", role_class: c.id });
          });
          picker.appendChild(b);
        });
        bar.appendChild(picker);
      }

      if (hasSoot) {
        const chip = document.createElement("span");
        chip.className = "live-team-badge";
        chip.style.borderColor = "#94a3b8";
        chip.textContent = "CATAPULT SOOT (3s NEXT RELOAD)";
        bar.appendChild(chip);
      }
      if (hasStatic) {
        const chip = document.createElement("span");
        chip.className = "live-team-badge";
        chip.style.borderColor = "#f43f5e";
        chip.textContent = "RADAR STATIC ACTIVE";
        bar.appendChild(chip);
      }
      if (slimeBlocks > 0) {
        const chip = document.createElement("span");
        chip.className = "live-team-badge";
        chip.style.borderColor = "#84cc16";
        chip.textContent = `SOUR SLIME (${slimeBlocks} HITS TO CLEAR)`;
        bar.appendChild(chip);
      }

      modeTriggerHostEl.appendChild(bar);
    }

    // 4. Batch B Extended Strategy & Social Mode Controller Strip (Modes 38-50)
    if (isClientBatchBMode(gm)) {
      mountBatchBPlayerControls({
        hostEl: modeTriggerHostEl,
        gameMode: gm,
        snapshot: snap,
        myLoginLower,
        audio,
        setPendingModePayload: (payload) => {
          state.pendingModePayload =
            payload && typeof payload === "object"
              ? { ...(state.pendingModePayload || {}), ...payload }
              : null;
        },
        sendModeAction: (actionObj) => sendPlayerModeAction(actionObj)
      });
    }
    setModeTriggerVisibility();
  }

  function showPenaltyModal(messageText) {
    audio.play("penalty");
    const existing = document.getElementById("livePenaltyModal");
    if (existing) existing.remove();

    const backdrop = document.createElement("div");
    backdrop.id = "livePenaltyModal";
    backdrop.className = "live-modal-backdrop";
    backdrop.setAttribute("role", "dialog");
    backdrop.setAttribute("aria-modal", "true");

    const card = document.createElement("div");
    card.className = "live-penalty-modal-card";

    const warnIcon = createLivePixelIconCanvas("warning", 4);
    const title = document.createElement("div");
    title.style.fontFamily = "var(--live-font-display)";
    title.style.fontSize = "13px";
    title.style.fontWeight = "900";
    title.style.letterSpacing = "0.09em";
    title.style.color = "#fca5a5";
    title.textContent = "LIVE CLASSROOM RULE VIOLATION";

    const lines = document.createElement("p");
    lines.className = "live-penalty-modal-lines";
    lines.textContent =
      messageText || "You tried to post bad things.\nPenalty: a 50-coin fine.";

    const dismiss = document.createElement("button");
    dismiss.type = "button";
    dismiss.className = "live-btn live-btn-danger";
    dismiss.style.minWidth = "180px";
    dismiss.textContent = "I Understand";
    dismiss.addEventListener("click", () => backdrop.remove());

    card.append(warnIcon, title, lines, dismiss);
    backdrop.appendChild(card);
    document.body.appendChild(backdrop);
  }

  function renderHeader() {
    if (headerPinEl) {
      if (state.pin) {
        headerPinEl.classList.remove("hidden");
        headerPinEl.textContent = `PIN ${state.pin}`;
      } else {
        headerPinEl.classList.add("hidden");
      }
    }
    if (!headerActionsEl) return;
    headerActionsEl.innerHTML = "";

    if (state.snapshot?.my_player) {
      const mp = state.snapshot.my_player;
      const room = state.snapshot.room;
      const gm = String(room?.game_mode || "classic");
      if (gm !== "classic") {
        const meta = getClientModeMeta(gm);
        const ms = room?.mode_state || {};
        const teamMeta = (ms.teams_meta || []).find((t) => t.id === mp.team_id);
        const badge = document.createElement("span");
        badge.className = "live-team-badge";
        if (teamMeta) {
          badge.style.borderColor = teamMeta.color;
          badge.textContent = teamMeta.name.toUpperCase();
        } else if (gm === "boss_raid") {
          const rc = (ms.player_classes?.[myLoginLower] || mp.role_class || "striker").toUpperCase();
          badge.textContent = `RAID: ${rc}`;
        } else {
          badge.textContent = meta.name.toUpperCase();
        }
        headerActionsEl.appendChild(badge);
      }

      const scoreChip = document.createElement("span");
      scoreChip.className = "live-score-pill";
      scoreChip.textContent = `#${mp.rank || "-"} | ${mp.score} PTS${mp.streak >= 2 ? ` (${mp.streak}x)` : ""}`;
      headerActionsEl.appendChild(scoreChip);
    }

    const sfxBtn = document.createElement("button");
    sfxBtn.type = "button";
    sfxBtn.className = "live-btn";
    sfxBtn.style.padding = "5px 9px";
    const sfxIcon = createLivePixelIconCanvas(audio.isEnabled() ? "audio_on" : "audio_off", 2);
    sfxBtn.appendChild(sfxIcon);
    sfxBtn.addEventListener("click", () => {
      const on = audio.toggle();
      paintLivePixelIcon(sfxIcon, on ? "audio_on" : "audio_off", 2);
    });
    headerActionsEl.appendChild(sfxBtn);

    const roomStatus = state.snapshot?.room?.status;
    if (!state.joined || roomStatus === "ended" || state.snapshot?.is_kicked) {
      const hubLink = document.createElement("a");
      hubLink.href = "/";
      hubLink.className = "live-btn";
      hubLink.style.textDecoration = "none";
      hubLink.textContent = "Hub";
      headerActionsEl.appendChild(hubLink);
    }
  }

  function renderPinJoinForm(errorMessage = "") {
    emitSceneState("lobby");
    renderHeader();
    const frame = createStageFrame("is-center-layout");

    const box = document.createElement("div");
    box.style.width = "min(420px, 100%)";
    box.style.textAlign = "center";
    box.innerHTML = `
      <h1 style="margin:0 0 8px; font-family:var(--live-font-display); font-size:clamp(18px, 2.8vh, 24px);">JOIN LIVE CLASSROOM</h1>
      <p style="margin:0 0 14px; font-size:clamp(12px, 1.7vh, 14px); color:var(--live-muted);">
        Enter the 6-digit Room PIN on your teacher's screen, or wait for automatic session start.
      </p>
      <form data-join-form="1" style="display:flex; flex-direction:column; gap:10px;">
        <input type="text" inputmode="numeric" pattern="\\d{6}" maxlength="6" class="live-input"
          style="text-align:center; font-family:var(--live-font-num); font-variant-numeric:tabular-nums; font-size:clamp(20px, 3.2vh, 28px); letter-spacing:0.18em;"
          placeholder="000000" name="pin" required />
        <button type="submit" class="live-btn live-btn-success live-ipad-submit-bar">
          ENTER LIVE ROOM
        </button>
      </form>
      <div data-join-err="1" style="margin-top:8px; font-size:12.5px; font-weight:800; color:#fca5a5;"></div>
    `;

    const errEl = box.querySelector("[data-join-err]");
    if (errorMessage) errEl.textContent = errorMessage;

    const form = box.querySelector("[data-join-form]");
    form.addEventListener("submit", (e) => {
      e.preventDefault();
      joinRoomByPin(form.elements.pin.value.trim());
    });

    frame.appendChild(box);
  }

  async function joinRoomByPin(pin) {
    if (state.joining) return;
    const cleanPin = String(pin || "").trim();
    if (!/^\d{6}$/.test(cleanPin)) {
      renderPinJoinForm("Please enter a valid 6-digit Room PIN.");
      return;
    }
    state.joining = true;
    try {
      const res = await fetch("/api/live/join", {
        method: "POST",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ pin: cleanPin })
      });
      const data = await res.json();
      state.joining = false;
      if (!res.ok || !data.ok) {
        renderPinJoinForm(data?.error || "Could not join Live room.");
        return;
      }
      state.pin = cleanPin;
      state.joined = true;
      state.stageRenderKey = "";
      if (data.theme_id) {
        state.themeId = data.theme_id;
        state.renderedThemeId = data.theme_id;
        LiveVisualTokens.applyThemeTokens(state.themeId);
        if (typeof onThemeChanged === "function") {
          onThemeChanged(state.themeId);
        }
      }
      if (typeof onLiveActiveChanged === "function") onLiveActiveChanged(true);
      const nextUrl = new URL(window.location.href);
      nextUrl.searchParams.set("pin", cleanPin);
      window.history.replaceState({}, "", nextUrl.toString());
      audio.play("join");
      startPolling();
    } catch {
      state.joining = false;
      renderPinJoinForm("Network error while joining room.");
    }
  }

  function stopPolling() {
    if (pollTimer) {
      clearInterval(pollTimer);
      pollTimer = null;
    }
    if (clockTimer) {
      clearInterval(clockTimer);
      clockTimer = null;
    }
    if (state.antiMashTimer) {
      clearTimeout(state.antiMashTimer);
      state.antiMashTimer = null;
    }
  }

  function tickIpadClock() {
    if (document.hidden) return;
    const snap = state.snapshot;
    if (!snap?.room || !snap?.item) return;
    if (snap.room.phase !== "question") return;
    const totalSec = Number(snap.item.time_limit) || 0;
    if (totalSec <= 0) return;

    const nowServer = Date.now() + state.serverOffsetMs;
    const elapsedSec = Math.max(0, (nowServer - (Number(snap.room.phase_started_ms) || nowServer)) / 1000);
    const rem = Math.max(0, totalSec - elapsedSec);
    if (ipadCountdownCanvas) {
      renderCountdownBarCanvas(ipadCountdownCanvas, rem, totalSec, snap.room.theme_id || state.themeId);
    }
    if (!snap.my_answer?.locked_in) {
      emitSceneState(rem > 0 && rem <= 5 ? "urgent" : "question");
    }
  }

  function startPolling() {
    stopPolling();
    pollStateOnce();
    // Strictly 1.2s polling, pausing automatically when document.hidden is true
    pollTimer = setInterval(() => {
      if (!document.hidden) {
        pollStateOnce();
      }
    }, 1200);
    clockTimer = setInterval(tickIpadClock, 250);
  }

  function handleVisibilityChange() {
    if (!document.hidden && state.joined && state.pin) {
      pollStateOnce();
    }
  }
  document.addEventListener("visibilitychange", handleVisibilityChange);

  async function pollStateOnce() {
    if (!state.pin) return;
    const myPollSeq = ++state.pollSeq;
    try {
      const res = await fetch(`/api/live/state?pin=${encodeURIComponent(state.pin)}`, {
        credentials: "same-origin",
        cache: "no-store"
      });
      const data = await res.json();
      if (!res.ok || !data.ok) return;
      if (myPollSeq < state.latestAppliedPollSeq) return;
      state.latestAppliedPollSeq = myPollSeq;

      const prevPhase = state.snapshot?.room?.phase;
      if ((data.room?.current_index ?? -1) !== state.lastRoundIndex) {
        state.lastRoundIndex = data.room?.current_index ?? -1;
        state.pendingModePayload = null;
      }
      state.snapshot = data;
      if (data.server_now_ms) {
        state.serverOffsetMs = Number(data.server_now_ms) - Date.now();
      }

      if (data.room?.theme_id) {
        state.themeId = data.room.theme_id;
        LiveVisualTokens.applyThemeTokens(state.themeId);
        if (typeof onThemeChanged === "function") {
          onThemeChanged(state.themeId);
        }
      }
      if (typeof onLiveActiveChanged === "function") {
        onLiveActiveChanged(data.room?.status !== "ended");
      }

      if (prevPhase && prevPhase !== data.room.phase) {
        if (data.room.phase === "reveal") audio.play("reveal");
        else if (data.room.phase === "podium") audio.play("podium");
      }

      renderHeader();

      const activeTag = document.activeElement?.tagName;
      const isTyping = activeTag === "INPUT" || activeTag === "TEXTAREA";
      if (!isTyping) {
        state.renderedThemeId = state.themeId;
      }

      const voteKey =
        data.room.phase === "voting"
          ? (data.my_votes || []).join(",") + ":" + (data.aggregates?.ideas?.length || 0)
          : "";
      const myTeamIdNow = data.my_player?.team_id || "";
      const lobbyTeamKey =
        data.room.phase === "lobby"
          ? [
              data.room.game_mode || "",
              myTeamIdNow,
              (data.players || [])
                .map((p) => `${p.team_id || ""}:${p.pin_label || p.display_name || ""}`)
                .join(",")
            ].join("~")
          : myTeamIdNow;
      const nextStageKey = [
        data.is_kicked ? "kicked" : "ok",
        data.room.status,
        data.room.phase,
        data.room.current_index,
        data.room.mirror_on_ipad,
        state.renderedThemeId,
        data.my_answer?.locked_in ? "locked" : "open",
        voteKey,
        lobbyTeamKey,
        data.my_reward ? data.my_reward.total_coins : ""
      ].join("|");

      if (nextStageKey !== state.stageRenderKey) {
        state.stageRenderKey = nextStageKey;
        renderPlayerStage();
      } else {
        syncModeTriggerStrip();
      }
    } catch {
      // Ignore transient offline hiccup
    }
  }

  async function submitAnswer(answerPayload) {
    if (state.submitting || !state.pin || !state.snapshot?.room) return { ok: false, ignored: true };
    state.submitting = true;
    const submitRoomIndex = state.snapshot.room.current_index;
    const submitSeqGuard = ++state.pollSeq;
    try {
      const res = await fetch("/api/live/answer", {
        method: "POST",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          pin: state.pin,
          item_index: submitRoomIndex,
          answer: answerPayload,
          ...(state.pendingModePayload ? { mode_payload: state.pendingModePayload } : {})
        })
      });
      const data = await res.json().catch(() => null);

      if (!res.ok || !data?.ok) {
        if (data?.penalized || data?.fine === 50) {
          if (typeof data.points === "number" && typeof onPointsChanged === "function") {
            onPointsChanged(data.points);
          }
          showPenaltyModal(data.error);
          return { ok: false, penalized: true };
        }
        notify(data?.error || "Could not submit answer.");
        if (data?.alreadyAnswered || data?.staleItem || data?.closed) {
          pollStateOnce();
        }
        return { ok: false, error: data?.error || "Could not submit answer." };
      }

      // Advance poll guard so any older in-flight poll cannot revert our locked-in state
      state.latestAppliedPollSeq = Math.max(state.latestAppliedPollSeq, submitSeqGuard);
      state.pendingModePayload = null;
      if (state.snapshot && state.snapshot.room?.current_index === submitRoomIndex) {
        state.snapshot.my_answer = {
          ...(state.snapshot.my_answer || {}),
          locked_in: true,
          answer: data.answer || answerPayload,
          beat2_branch: data.beat2_branch || "toy",
          is_correct: data.is_correct,
          points_awarded: data.points_awarded,
          explanation: data.explanation || ""
        };
      }
      audio.play("lock");
      await pollStateOnce();
      // Fallback: if pollStateOnce failed transiently, still transition student UI to Locked In
      if (state.snapshot?.my_answer?.locked_in && !state.stageRenderKey.includes("|locked|")) {
        renderPlayerStage();
      }
      return { ok: true, data };
    } catch {
      notify("Network error sending answer.");
      return { ok: false, error: "Network error sending answer." };
    } finally {
      state.submitting = false;
    }
  }

  async function castBrainstormVote(targetLoginId) {
    if (!state.pin) return;
    try {
      const res = await fetch("/api/live/vote", {
        method: "POST",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ pin: state.pin, target_login_id: targetLoginId })
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        notify(data?.error || "Could not record vote.");
        return;
      }
      audio.play("lock");
      await pollStateOnce();
    } catch {
      notify("Network error while voting.");
    }
  }

  function buildPromptBand(room, item, customSub = "") {
    const band = document.createElement("header");
    band.className = "live-ipad-prompt-band";

    const topRow = document.createElement("div");
    topRow.className = "live-ipad-prompt-top";

    const badge = document.createElement("span");
    badge.className = "live-ipad-qbadge";
    badge.textContent = `Q${room.current_index + 1} / ${room.total_items} // ${item.type.replace("_", " ")}${
      customSub ? ` (${customSub})` : ""
    }`;
    topRow.appendChild(badge);

    if (room.phase === "question" && Number(item.time_limit) > 0) {
      ipadCountdownCanvas = document.createElement("canvas");
      ipadCountdownCanvas.dataset.cssW = "132";
      ipadCountdownCanvas.dataset.cssH = "24";
      ipadCountdownCanvas.style.width = "132px";
      ipadCountdownCanvas.style.height = "24px";
      topRow.appendChild(ipadCountdownCanvas);
    }

    const bodyRow = document.createElement("div");
    bodyRow.className = "live-ipad-prompt-body";

    const promptText = document.createElement("div");
    promptText.className = "live-ipad-prompt-text";
    promptText.textContent =
      item.mirrored && item.prompt
        ? item.prompt
        : "Look at the Big Classroom Screen for the Question!";
    bodyRow.appendChild(promptText);

    if (item.mirrored && item.image_url && item.type !== "pin_answer" && item.type !== "drop_pin") {
      const thumb = document.createElement("img");
      thumb.className = "live-ipad-prompt-thumb";
      thumb.src = item.image_url;
      thumb.alt = "";
      bodyRow.appendChild(thumb);
    }

    band.append(topRow, bodyRow);
    return band;
  }

  function renderPlayerStage() {
    if (state.antiMashTimer) {
      clearTimeout(state.antiMashTimer);
      state.antiMashTimer = null;
    }

    const snap = state.snapshot;
    if (!snap?.room) return;

    if (snap.is_kicked) {
      try {
        sessionStorage.setItem("live_kicked_pin", String(snap.room.pin || ""));
      } catch {}
      emitSceneState("lobby");
      const frame = createStageFrame("is-center-layout");
      const box = document.createElement("div");
      box.style.textAlign = "center";
      box.innerHTML = `
        <h2 style="font-family:var(--live-font-display); color:#fca5a5; margin:0 0 8px;">REMOVED FROM LIVE ROOM</h2>
        <p style="color:var(--live-muted); margin:0 0 14px;">Your teacher removed you from this session.</p>
        <a href="/" class="live-btn live-btn-primary" style="text-decoration:none;">Return to Hub</a>
      `;
      frame.appendChild(box);
      return;
    }

    const { room, item, my_player: myPlayer, my_answer: myAnswer } = snap;
    const activeTheme = room.theme_id || state.themeId || "stadium";
    const petId = myPlayer?.pet_id || user?.equipped_pet || "";
    const burstKey = `${room.pin}:${room.current_index}:${room.phase}`;

    // 1. LOBBY WAITING STAGE
    if (room.phase === "lobby") {
      emitSceneState("lobby");
      const frame = createStageFrame("is-center-layout");
      const gm = String(room.game_mode || "classic");
      const modeMeta = getClientModeMeta(gm);
      const ms = room.mode_state || {};
      const teamsMeta = Array.isArray(ms.teams_meta) ? ms.teams_meta : [];
      const isTeamMode = modeMeta.category === "team" || teamsMeta.length >= 2;

      if (isTeamMode) {
        const myTeamId = String(myPlayer?.team_id || "");
        const myTeam = teamsMeta.find((t) => t.id === myTeamId) || null;
        const teamColor = myTeam?.color || modeMeta.primary || "#38bdf8";
        const allPlayers = Array.isArray(snap.players) ? snap.players : [];
        const myPinLabel = String(myPlayer?.pin_label || user?.class || "").trim();
        const myDisplayName = String(myPlayer?.display_name || user?.display_name || "Player").trim();

        const card = document.createElement("div");
        card.className = "live-team-lobby-card";
        card.style.setProperty("--team-color", teamColor);
        card.style.setProperty("--team-bg-soft", hexToRgba(teamColor, 0.2));
        card.style.setProperty("--team-bg-tint", hexToRgba(teamColor, 0.1));
        card.style.setProperty("--team-glow", hexToRgba(teamColor, 0.42));

        // Mode Kicker Pill
        const kicker = document.createElement("div");
        kicker.className = "live-team-lobby-kicker";
        kicker.append(
          createModeCrestCanvas(modeMeta.icon || "shield", 20, teamColor, "#fef08a"),
          document.createTextNode(`TEAM VS. TEAM // ${modeMeta.name.toUpperCase()}`)
        );
        card.appendChild(kicker);

        // Hero Team Identity Banner
        const hero = document.createElement("div");
        hero.className = "live-team-lobby-hero";

        const emblemCluster = document.createElement("div");
        emblemCluster.className = "live-team-lobby-emblems";
        const crestWrap = document.createElement("div");
        crestWrap.className = "live-team-lobby-crest";
        crestWrap.appendChild(createModeCrestCanvas(modeMeta.icon || "shield", 46, teamColor, "#fef08a"));
        emblemCluster.append(crestWrap, createCompanionElement(petId, 58));

        const titleWrap = document.createElement("div");
        titleWrap.className = "live-team-lobby-title-wrap";
        const eyebrow = document.createElement("div");
        eyebrow.className = "live-team-lobby-eyebrow";
        eyebrow.textContent = "YOU ARE ON TEAM";
        const teamTitle = document.createElement("h2");
        teamTitle.className = "live-team-lobby-name";
        teamTitle.textContent = myTeam ? myTeam.name.toUpperCase() : "ASSIGNING YOUR TEAM...";
        const playerSub = document.createElement("div");
        playerSub.className = "live-team-lobby-player";
        playerSub.textContent = myPinLabel ? `${myPinLabel} — ${myDisplayName}` : myDisplayName;
        titleWrap.append(eyebrow, teamTitle, playerSub);

        hero.append(emblemCluster, titleWrap);
        card.appendChild(hero);

        // Live Matchup Strip (All Teams + Headcounts)
        if (teamsMeta.length >= 2) {
          const vsRow = document.createElement("div");
          vsRow.className = "live-team-lobby-versus";
          teamsMeta.forEach((tm, idx) => {
            if (idx > 0) {
              const vsDiv = document.createElement("span");
              vsDiv.className = "live-team-lobby-vs-sep";
              vsDiv.textContent = "VS";
              vsRow.appendChild(vsDiv);
            }
            const cnt = allPlayers.filter((p) => p.team_id === tm.id).length;
            const pill = document.createElement("span");
            pill.className = `live-team-lobby-vs-pill ${tm.id === myTeamId ? "is-mine" : ""}`;
            pill.style.borderColor = tm.id === myTeamId ? tm.color : hexToRgba(tm.color, 0.45);
            if (tm.id === myTeamId) {
              pill.style.background = hexToRgba(tm.color, 0.22);
            }
            const dot = document.createElement("span");
            dot.className = "live-team-lobby-dot";
            dot.style.background = tm.color;
            pill.append(dot, document.createTextNode(`${tm.name.toUpperCase()} (${cnt})`));
            vsRow.appendChild(pill);
          });
          card.appendChild(vsRow);
        }

        // Teammates Roster Strip
        if (myTeamId) {
          const squad = allPlayers.filter((p) => p.team_id === myTeamId);
          const isSelfPlayer = (p) =>
            String(p.display_name || "").trim().toLowerCase() === myDisplayName.toLowerCase() &&
            (!myPinLabel || String(p.pin_label || p.class_name || "").trim().toLowerCase() === myPinLabel.toLowerCase());
          const sortedSquad = [...squad].sort((a, b) => (isSelfPlayer(b) ? 1 : 0) - (isSelfPlayer(a) ? 1 : 0));

          const rosterBox = document.createElement("div");
          rosterBox.className = "live-team-lobby-roster";
          const rosterHdr = document.createElement("div");
          rosterHdr.className = "live-team-lobby-roster-title";
          rosterHdr.textContent = `YOUR SQUAD (${squad.length})`;
          const chipsWrap = document.createElement("div");
          chipsWrap.className = "live-team-lobby-chips";

          const maxVisible = 10;
          sortedSquad.slice(0, maxVisible).forEach((p) => {
            const self = isSelfPlayer(p);
            const chip = document.createElement("span");
            chip.className = `live-team-lobby-chip ${self ? "is-self" : ""}`;
            const labelText = p.pin_label ? `${p.pin_label} ${p.display_name}` : p.display_name || "Player";
            chip.textContent = self ? `${labelText} (YOU)` : labelText;
            chipsWrap.appendChild(chip);
          });
          if (sortedSquad.length > maxVisible) {
            const more = document.createElement("span");
            more.className = "live-team-lobby-chip is-more";
            more.textContent = `+${sortedSquad.length - maxVisible} MORE`;
            chipsWrap.appendChild(more);
          }

          rosterBox.append(rosterHdr, chipsWrap);
          card.appendChild(rosterBox);
        }

        // Footer Waiting Prompt
        const waitBox = document.createElement("div");
        waitBox.className = "live-team-lobby-wait";
        waitBox.innerHTML = `Eyes on the projector! Waiting for your teacher to start <strong>${escapeHtml(
          room.set_title
        )}</strong>...`;
        card.appendChild(waitBox);

        frame.appendChild(card);
        return;
      }

      const box = document.createElement("div");
      box.style.textAlign = "center";
      box.style.maxWidth = "520px";
      box.appendChild(createCompanionElement(petId, 82));
      const info = document.createElement("div");
      info.innerHTML = `
        <h2 style="margin:10px 0 4px; font-family:var(--live-font-display); font-size:clamp(20px, 3vh, 28px); color:#86efac;">
          YOU ARE IN!
        </h2>
        <div style="font-size:clamp(15px, 2.2vh, 20px); font-weight:900;">
          ${escapeHtml(myPlayer?.pin_label || user?.class || "")} — ${escapeHtml(
            myPlayer?.display_name || user?.display_name || "Player"
          )}
        </div>
        <p style="color:var(--live-muted); font-size:clamp(12.5px, 1.8vh, 15px); margin:10px 0 0;">
          Eyes on the projector! Waiting for your teacher to start <strong>${escapeHtml(room.set_title)}</strong>...
        </p>
      `;
      box.appendChild(info);
      frame.appendChild(box);
      return;
    }

    // 2. PODIUM / FINAL PERSONALIZED REWARDS STAGE
    if (room.phase === "podium" || room.phase === "ended") {
      const shouldBurst = room.phase === "podium" && state.lastBurstKey !== burstKey;
      if (shouldBurst) state.lastBurstKey = burstKey;
      emitSceneState("podium", shouldBurst ? "podium" : "");

      const frame = createStageFrame("is-center-layout");
      const rw = snap.my_reward;
      const box = document.createElement("div");
      box.style.textAlign = "center";
      box.style.width = "min(560px, 100%)";

      const topIcons = document.createElement("div");
      topIcons.style.display = "flex";
      topIcons.style.alignItems = "center";
      topIcons.style.justifyContent = "center";
      topIcons.style.gap = "14px";
      const trophyName =
        rw?.rank === 1 ? "trophy_1" : rw?.rank === 2 ? "trophy_2" : rw?.rank === 3 ? "trophy_3" : "coin";
      topIcons.append(createLivePixelIconCanvas(trophyName, 4), createCompanionElement(petId, 58));
      box.appendChild(topIcons);

      const rankNum = rw?.rank || myPlayer?.rank || "-";
      const totalPts = rw?.score ?? myPlayer?.score ?? 0;

      const summary = document.createElement("div");
      summary.innerHTML = `
        <h2 style="margin:8px 0 4px; font-family:var(--live-font-num); font-variant-numeric:tabular-nums; font-size:clamp(18px, 2.8vh, 25px); color:var(--live-accent);">
          RANK #${escapeHtml(rankNum)} — ${escapeHtml(totalPts)} PTS
        </h2>
      `;

      if (rw) {
        const medalHost = document.createElement("div");
        renderMedallionStrip(medalHost, room.mode_state?.beats?.medallions || [], { size: 60, onlyMine: true });
        if (medalHost.childElementCount) {
          summary.appendChild(medalHost);
        }
        summary.insertAdjacentHTML("beforeend", `
          <div style="margin:10px 0; padding:clamp(10px, 1.6vh, 14px); border-radius:12px; background:rgba(6,11,26,0.88); border:2px solid #4ade80; text-align:left; font-size:clamp(12px, 1.7vh, 14.5px);">
            <div style="font-family:var(--live-font-display); font-size:12px; color:#86efac; margin-bottom:6px;">
              YOUR LIVE SESSION REWARDS CREDITED
            </div>
            <div style="display:flex; justify-content:space-between; font-weight:800; margin-bottom:4px;">
              <span>Performance (${rw.correct_count}/${rw.scored_items_count} correct):</span>
              <strong>+${rw.perf_coins} Coins &amp; +${rw.perf_coins} Bonds</strong>
            </div>
            <div style="display:flex; justify-content:space-between; font-weight:800; margin-bottom:8px;">
              <span>${escapeHtml(rw.bonus_label || "Podium / Active Bonus")}:</span>
              <strong>+${rw.bonus_coins} Coins &amp; +${rw.bonus_coins} Bonds</strong>
            </div>
            <div style="display:flex; justify-content:space-between; padding-top:6px; border-top:1.5px dashed rgba(148,163,184,0.4); font-size:clamp(13.5px, 2vh, 16px); color:#fde047; font-weight:900;">
              <span>TOTAL EARNED:</span>
              <span>+${rw.total_coins} COINS &amp; +${rw.total_bonds} BONDS</span>
            </div>
          </div>
        `);
        if (rw.seed_drop && rw.seed_drop.tier) {
          summary.insertAdjacentHTML("beforeend", `
            <div style="margin:8px 0 10px; padding:10px 12px; border-radius:12px; background:linear-gradient(135deg,#052e16,#0b1021); border:2px solid #facc15; display:flex; align-items:center; gap:12px; text-align:left;">
              <canvas data-gh-seed-tier="${escapeHtml(rw.seed_drop.tier)}" width="44" height="52"></canvas>
              <div>
                <div style="font-family:var(--live-font-display); font-size:12px; color:#fde047;">SEED PACKET FOUND</div>
                <div style="font-weight:800; color:#bbf7d0;">${escapeHtml(rw.seed_drop.label || "Seed Packet")} - plant it in Skyline Greenhouse</div>
              </div>
            </div>
          `);
        }
      }

      if (room.status === "ended") {
        summary.insertAdjacentHTML("beforeend", `
          <a href="/" class="live-btn live-btn-success live-ipad-submit-bar" style="text-decoration:none;">
            SESSION ENDED — RETURN TO ARCADE HUB
          </a>
        `);
      } else {
        summary.insertAdjacentHTML("beforeend", `
          <div style="font-size:clamp(11.5px, 1.6vh, 13.5px); color:var(--live-muted); font-weight:800;">
            Reviewing Top Questions on the Projector... Your teacher will unlock the Hub shortly!
          </div>
        `);
      }
      box.appendChild(summary);
      summary.querySelectorAll("canvas[data-gh-seed-tier]").forEach((cvs) => paintGreenhouseSeedPacket(cvs, cvs.dataset.ghSeedTier));
      frame.appendChild(box);
      return;
    }

    // 3. LEADERBOARD STAGE ON IPAD
    if (room.phase === "leaderboard") {
      emitSceneState("reveal");
      const frame = createStageFrame("is-center-layout");
      const box = document.createElement("div");
      box.style.textAlign = "center";
      box.appendChild(createCompanionElement(petId, 82));
      const d = document.createElement("div");
      d.innerHTML = `
        <h2 style="margin:10px 0 4px; font-family:var(--live-font-num); font-variant-numeric:tabular-nums; font-size:clamp(20px, 3vh, 28px); color:var(--live-accent);">
          CURRENT RANK: #${escapeHtml(myPlayer?.rank || "-")}
        </h2>
        <div style="font-size:clamp(16px, 2.3vh, 21px); font-weight:900;">${escapeHtml(myPlayer?.score || 0)} Points</div>
        <div style="font-size:13px; color:var(--live-muted); margin-top:8px;">Get ready for the next item!</div>
      `;
      box.appendChild(d);
      frame.appendChild(box);
      return;
    }

    if (!item) return;

    // 4. SLIDE INTERLUDE STAGE
    if (item.type === "slide" || room.phase === "slide") {
      emitSceneState("lobby");
      const frame = createStageFrame("is-center-layout");
      const box = document.createElement("div");
      box.style.textAlign = "center";
      box.style.maxWidth = "520px";
      box.appendChild(createCompanionElement(petId, 96));
      const txt = document.createElement("div");
      txt.innerHTML = `
        <h2 style="margin:12px 0 6px; font-family:var(--live-font-display); font-size:clamp(19px, 3vh, 26px); color:var(--live-accent);">
          EYES ON THE BIG SCREEN!
        </h2>
        <div style="font-size:clamp(15px, 2.2vh, 19px); font-weight:900;">
          ${escapeHtml(item.title || item.prompt || "Lesson Slide")}
        </div>
        <p style="font-size:13px; color:var(--live-muted); margin-top:8px;">
          Listen carefully — the next interactive challenge is coming right up!
        </p>
      `;
      box.appendChild(txt);
      frame.appendChild(box);
      return;
    }

    // 5. REVEAL STAGE ON IPAD
    if (room.phase === "reveal") {
      const isScored = SCORED_TYPES.has(item.type);
      const ok = Boolean(myAnswer?.is_correct);
      const shouldBurst = isScored && ok && state.lastBurstKey !== burstKey;
      if (shouldBurst) state.lastBurstKey = burstKey;
      emitSceneState("reveal", shouldBurst ? "reveal" : "");

      const frame = createStageFrame("is-center-layout");
      const box = document.createElement("div");
      box.style.textAlign = "center";

      if (!myAnswer) {
        box.appendChild(createLivePixelIconCanvas("clock", 4));
        const d = document.createElement("div");
        d.innerHTML = `<h2 style="font-family:var(--live-font-display); color:#94a3b8; margin:10px 0 6px;">TIME UP</h2>
          <p style="color:var(--live-muted); margin:0;">No response submitted. Stay ready for the next item!</p>`;
        box.appendChild(d);
      } else if (isScored) {
        const iconWrap = document.createElement("div");
        iconWrap.style.display = "flex";
        iconWrap.style.justifyContent = "center";
        iconWrap.style.alignItems = "center";
        iconWrap.style.gap = "12px";
        iconWrap.append(
          LiveVisualTokens.createChoiceEmblemCanvas(activeTheme, "true_false", ok ? 0 : 1, 52),
          createCompanionElement(petId, 64)
        );
        box.appendChild(iconWrap);

        const d = document.createElement("div");
        d.innerHTML = `
          <h2 style="margin:10px 0 4px; font-family:var(--live-font-display); font-size:clamp(20px, 3.2vh, 28px); color:${
            ok ? "#4ade80" : "#f87171"
          };">
            ${ok ? `CORRECT! +${myAnswer.points_awarded || 0} PTS` : "NOT QUITE!"}
          </h2>
          <div style="font-size:clamp(14px, 2vh, 17px); font-weight:800; color:var(--live-muted);">
            Rank #${escapeHtml(myPlayer?.rank || "-")} | Score: ${myPlayer?.score || 0} pts ${
              (myPlayer?.streak || 0) >= 2 ? `| ${myPlayer.streak}x Streak!` : ""
            }
          </div>
        `;
        box.appendChild(d);
        if (!ok && myAnswer.explanation) {
          const tip = document.createElement("div");
          tip.className = "live-beat2-explain is-reveal";
          const strong = document.createElement("strong");
          strong.textContent = "Why?";
          const p = document.createElement("p");
          p.textContent = myAnswer.explanation;
          tip.append(strong, p);
          box.appendChild(tip);
        }
      } else {
        box.appendChild(LiveVisualTokens.createChoiceEmblemCanvas(activeTheme, "true_false", 0, 50));
        const d = document.createElement("div");
        d.innerHTML = `<h2 style="font-family:var(--live-font-display); color:var(--live-accent); margin:10px 0 6px;">RESPONSE SHARED!</h2>
          <p style="color:var(--live-muted); margin:0;">Check out the class results on the projector screen.</p>`;
        box.appendChild(d);
      }
      frame.appendChild(box);

      // Late answerers (auto-reveal) still get their Beat 2 toy/chore during the reveal grace window
      const beatsNow = room.mode_state?.beats;
      const pend = beatsNow?.my_pending;
      const revealAgeMs = Date.now() + state.serverOffsetMs - (Number(room.phase_started_ms) || 0);
      if (isScored && myAnswer && pend && !pend.done && pend.item === Number(room.current_index) && revealAgeMs < 6500) {
        const lateHost = document.createElement("div");
        lateHost.className = "live-beat2-host is-reveal-grace";
        frame.appendChild(lateHost);
        beat2Ctl = mountBeat2Panel({
          host: lateHost,
          snapshot: snap,
          sendAction: sendPlayerModeAction,
          audio,
          palette: modePalette()
        });
      }
      return;
    }

    // 6. BRAINSTORM PHASE 2: CLASS VOTING (INSIDE 4:3 STAGE)
    if (room.phase === "voting" && item.type === "brainstorm") {
      emitSceneState("question");
      const myVotes = Array.isArray(snap.my_votes) ? snap.my_votes : [];
      const ideas = snap.aggregates?.ideas || [];
      const votesLeft = Math.max(0, 2 - myVotes.length);

      const frame = createStageFrame("is-question-layout");
      frame.appendChild(buildPromptBand(room, item, `VOTES LEFT: ${votesLeft} / 2`));

      const zone = document.createElement("div");
      zone.className = "live-ipad-answer-zone";
      const grid = document.createElement("div");
      grid.className = "live-ipad-vote-grid";

      ideas.forEach((idea) => {
        const voted = myVotes.some((v) => String(v).toLowerCase() === String(idea.id).toLowerCase());
        const card = document.createElement("button");
        card.type = "button";
        card.className = `live-idea-card ${voted ? "is-voted" : ""}`;
        card.style.textAlign = "left";
        card.style.cursor = "pointer";
        card.style.padding = "9px 11px";
        card.innerHTML = `
          ${idea.group ? `<div style="font-size:10.5px; font-weight:900; color:var(--live-accent);">${escapeHtml(idea.group)}</div>` : ""}
          <div class="live-idea-text" style="font-size:clamp(12.5px, 1.8vh, 15px);">${escapeHtml(idea.text)}</div>
          <div class="live-idea-meta">
            <span>${voted ? "[VOTED - UNDO]" : "[TAP TO VOTE]"}</span>
            <strong>${idea.votes_count}</strong>
          </div>
        `;
        card.addEventListener("click", () => castBrainstormVote(idea.id));
        grid.appendChild(card);
      });

      zone.appendChild(grid);
      frame.appendChild(zone);
      return;
    }

    // 7. BEAT 2 — ACTION TOY (correct) / RECOVERY CHORE + TIP (wrong). No dead waiting screens.
    if (myAnswer?.locked_in) {
      emitSceneState("question");
      const frame = createStageFrame("is-center-layout is-beat2-layout");
      const beatsNow = room.mode_state?.beats;
      if (beatsNow?.spec && SCORED_TYPES.has(item.type)) {
        const hostEl = document.createElement("div");
        hostEl.className = "live-beat2-host";
        frame.appendChild(hostEl);
        beat2Ctl = mountBeat2Panel({
          host: hostEl,
          snapshot: snap,
          sendAction: sendPlayerModeAction,
          audio,
          palette: modePalette()
        });
        return;
      }
      const box = document.createElement("div");
      box.style.textAlign = "center";
      box.appendChild(createCompanionElement(petId, 82));
      const d = document.createElement("div");
      d.innerHTML = `
        <h2 style="margin:12px 0 6px; font-family:var(--live-font-display); font-size:clamp(19px, 3vh, 26px); color:var(--live-accent);">
          RESPONSE SHARED!
        </h2>
        <p style="color:var(--live-muted); font-size:clamp(12.5px, 1.8vh, 15px); margin:0;">
          Watch the projector as the class responses come in.
        </p>
      `;
      box.appendChild(d);
      frame.appendChild(box);
      return;
    }

    // 8. ACTIVE INTERACTIVE QUESTION STAGE (24% Prompt Band / 76% Answer Zone inside 4:3 Modal)
    emitSceneState("question");
    const frame = createStageFrame("is-question-layout");
    const multiHint = item.type === "quiz" && item.multi_select ? "MULTI-SELECT" : "";
    frame.appendChild(buildPromptBand(room, item, multiHint));
    if (SCORED_TYPES.has(item.type)) {
      const beatBar = document.createElement("div");
      beatBar.className = "live-beat1-bar";
      mountBeatCues({ host: beatBar, snapshot: snap, compact: true });
      mountPrechoiceBar({ host: beatBar, snapshot: snap, sendAction: sendPlayerModeAction, audio });
      if (beatBar.childElementCount) frame.appendChild(beatBar);
    }

    const zone = document.createElement("div");
    zone.className = "live-ipad-answer-zone";

    const elapsedMs = Date.now() + state.serverOffsetMs - (Number(room.phase_started_ms) || 0);
    const isSootLocked =
      room.game_mode === "trebuchet_siege" &&
      room.mode_state?.reload_lock_item?.[myLoginLower] === Number(room.current_index);
    const guardWindowMs = isSootLocked ? 3050 : 1250;
    const guardRemainingMs =
      !isAdminPlayer && SCORED_TYPES.has(item.type)
        ? Math.min(guardWindowMs, Math.max(0, guardWindowMs - elapsedMs))
        : 0;

    if (guardRemainingMs > 40) {
      const guardOverlay = document.createElement("div");
      guardOverlay.className = "live-ipad-guard-overlay";
      guardOverlay.textContent = isSootLocked
        ? "CATAPULT COVERED IN SOOT... RELOADING (3.0s)"
        : "READ CAREFULLY... UNLOCKING PADS (1.2s)";
      zone.appendChild(guardOverlay);

      state.antiMashTimer = setTimeout(() => {
        guardOverlay.remove();
      }, guardRemainingMs);
    }

    renderInputControlForItem(item, zone, activeTheme);
    frame.appendChild(zone);
    tickIpadClock();
  }

  function renderInputControlForItem(item, zoneEl, activeTheme = "stadium") {
    // QUIZ & POLL (2 to 6 options sharing 4:3 zone equally)
    if (item.type === "quiz" || item.type === "poll") {
      const multi = item.type === "quiz" && Boolean(item.multi_select);
      const selected = new Set();
      const opts = item.options || [];
      const gridClass =
        opts.length <= 2
          ? "cols-2-rows-1"
          : opts.length <= 4
            ? "cols-2-rows-2"
            : "cols-2-rows-3";

      const grid = document.createElement("div");
      grid.className = `live-ipad-pad-grid ${gridClass}`;

      opts.forEach((optText, idx) => {
        const tok = LiveVisualTokens.getChoiceStyle(activeTheme, item.type, idx);
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "live-choice-btn";
        LiveVisualTokens.applyChoiceButtonStyle(btn, tok);

        const emblemSize = opts.length >= 5 ? 28 : 34;
        btn.appendChild(LiveVisualTokens.createChoiceEmblemCanvas(activeTheme, item.type, idx, emblemSize));

        const span = document.createElement("span");
        span.className = "live-ipad-pad-label";
        span.textContent = item.mirrored ? optText : `Option ${tok.letter}`;
        btn.appendChild(span);

        btn.addEventListener("click", () => {
          if (!multi) {
            if (item.type === "poll") submitAnswer({ index: idx });
            else submitAnswer({ selected: [idx] });
            return;
          }
          if (selected.has(idx)) selected.delete(idx);
          else selected.add(idx);
          btn.classList.toggle("is-selected", selected.has(idx));
        });
        grid.appendChild(btn);
      });
      zoneEl.appendChild(grid);

      if (multi) {
        const subBtn = document.createElement("button");
        subBtn.type = "button";
        subBtn.className = "live-btn live-btn-success live-ipad-submit-bar";
        subBtn.textContent = "Lock In Selected Options";
        subBtn.addEventListener("click", () => {
          if (selected.size === 0) {
            notify("Select at least one option first.");
            return;
          }
          submitAnswer({ selected: [...selected].sort((a, b) => a - b) });
        });
        zoneEl.appendChild(subBtn);
      }
      return;
    }

    // TRUE / FALSE (Side-by-side 2x1 Emerald Green TRUE + Tick, Crimson Red FALSE + Cross)
    if (item.type === "true_false") {
      const grid = document.createElement("div");
      grid.className = "live-ipad-pad-grid cols-2-rows-1 is-tf";
      [0, 1].forEach((idx) => {
        const tok = LiveVisualTokens.getChoiceStyle(activeTheme, "true_false", idx);
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "live-choice-btn";
        LiveVisualTokens.applyChoiceButtonStyle(btn, tok);
        btn.appendChild(LiveVisualTokens.createChoiceEmblemCanvas(activeTheme, "true_false", idx, 48));
        const sp = document.createElement("span");
        sp.textContent = tok.label;
        btn.appendChild(sp);
        btn.addEventListener("click", () => submitAnswer({ index: idx }));
        grid.appendChild(btn);
      });
      zoneEl.appendChild(grid);
      return;
    }

    // TEXT INPUT FORMATS (Keyboard-safe inside --safe-vh 4:3 stage)
    if (
      item.type === "type_answer" ||
      item.type === "word_cloud" ||
      item.type === "brainstorm" ||
      item.type === "open_ended"
    ) {
      const maxLen =
        item.type === "type_answer"
          ? 20
          : item.type === "word_cloud"
            ? 25
            : item.type === "brainstorm"
              ? 120
              : 200;

      const form = document.createElement("form");
      form.noValidate = true;
      form.style.width = "100%";
      form.style.flex = "1";
      form.style.minHeight = "0";
      form.style.display = "flex";
      form.style.flexDirection = "column";
      form.style.justifyContent = maxLen > 30 ? "space-between" : "flex-start";
      form.style.gap = "10px";
      form.style.padding = "2px";
      form.style.boxSizing = "border-box";
      form.style.overflowY = "auto";

      const isMultiline = maxLen > 30;
      const inputEl = document.createElement(isMultiline ? "textarea" : "input");
      if (isMultiline) {
        inputEl.className = "live-textarea";
        inputEl.style.flex = "1 1 0";
        inputEl.style.minHeight = "44px";
        inputEl.style.resize = "none";
        inputEl.style.fontSize = "clamp(14px, 2.1vh, 18px)";
      } else {
        inputEl.type = "text";
        inputEl.enterKeyHint = "send";
        inputEl.className = "live-input";
        inputEl.style.fontSize = "clamp(16px, 2.6vh, 22px)";
        inputEl.style.padding = "12px 14px";
      }
      inputEl.maxLength = maxLen;
      inputEl.autocomplete = "off";
      inputEl.autocapitalize = "off";
      inputEl.spellcheck = false;
      inputEl.placeholder = `Type your response (max ${maxLen} chars, kind words only, no emojis)...`;

      const footRow = document.createElement("div");
      footRow.style.width = "100%";
      footRow.style.display = "flex";
      footRow.style.alignItems = "center";
      footRow.style.justifyContent = "space-between";
      footRow.style.gap = "10px";
      footRow.style.flexShrink = "0";

      const countEl = document.createElement("span");
      countEl.style.fontSize = "12px";
      countEl.style.fontWeight = "800";
      countEl.style.color = "var(--live-muted)";
      countEl.style.whiteSpace = "nowrap";
      countEl.textContent = `0 / ${maxLen}`;
      inputEl.addEventListener("input", () => {
        countEl.textContent = `${inputEl.value.length} / ${maxLen}`;
      });

      const sub = document.createElement("button");
      sub.type = "submit";
      sub.className = "live-btn live-btn-success live-ipad-submit-bar";
      sub.style.flex = "1 1 0";
      sub.style.width = "auto";
      sub.style.minWidth = "0";
      sub.style.touchAction = "manipulation";
      sub.textContent = "Submit Response";

      let touchSubmitAtMs = 0;
      const handleTextSubmit = async () => {
        if (state.submitting) return;
        const rawTxt = inputEl.value.trim();
        if (!rawTxt) {
          notify("Please type an answer first.");
          inputEl.focus();
          return;
        }
        const txt = rawTxt.slice(0, maxLen).trim();
        if (!txt) {
          notify("Please type an answer first.");
          inputEl.focus();
          return;
        }
        inputEl.blur();
        sub.disabled = true;
        sub.textContent = "Submitting...";
        const result = await submitAnswer({ text: txt });
        if (!result?.ok && sub.isConnected) {
          sub.disabled = false;
          sub.textContent = "Submit Response";
        }
      };

      // On touch/pen (iPad/tablet), submit on pointerdown before keyboard blur shifts viewport layout.
      // On desktop mouse, let native click / form submit handle activation cleanly with button press feedback.
      sub.addEventListener("pointerdown", (e) => {
        if (e.pointerType === "touch" || e.pointerType === "pen") {
          e.preventDefault();
          touchSubmitAtMs = Date.now();
          handleTextSubmit();
        }
      });
      sub.addEventListener("click", (e) => {
        e.preventDefault();
        if (Date.now() - touchSubmitAtMs < 450) return;
        handleTextSubmit();
      });
      if (!isMultiline) {
        inputEl.addEventListener("keydown", (e) => {
          if (e.key === "Enter" && !e.isComposing) {
            e.preventDefault();
            handleTextSubmit();
          }
        });
      }

      footRow.append(countEl, sub);
      form.append(inputEl, footRow);
      form.addEventListener("submit", (e) => {
        e.preventDefault();
        if (Date.now() - touchSubmitAtMs < 450) return;
        handleTextSubmit();
      });
      zoneEl.appendChild(form);
      return;
    }

    // PUZZLE (Compact 3-4 row stack with unified badges + pinned Lock Order button)
    if (item.type === "puzzle") {
      const tiles = (item.shuffled_items || item.items || []).slice();
      let swapIdx = null;

      const listEl = document.createElement("div");
      listEl.className = "live-ipad-puzzle-stack";
      listEl.style.gridTemplateRows = `repeat(${Math.max(1, tiles.length)}, minmax(0, 1fr))`;
      zoneEl.appendChild(listEl);

      function paintTiles() {
        listEl.innerHTML = "";
        tiles.forEach((txt, idx) => {
          const row = document.createElement("div");
          row.className = `live-puzzle-tile ${swapIdx === idx ? "is-swap-active" : ""}`;

          const left = document.createElement("div");
          left.style.display = "flex";
          left.style.alignItems = "center";
          left.style.gap = "10px";
          left.style.flex = "1";
          left.style.minWidth = "0";
          left.appendChild(LiveVisualTokens.createPuzzleBadgeElement(idx, activeTheme));

          const lbl = document.createElement("span");
          lbl.style.overflow = "hidden";
          lbl.style.textOverflow = "ellipsis";
          lbl.style.whiteSpace = "nowrap";
          lbl.textContent = txt;
          left.appendChild(lbl);

          row.addEventListener("click", () => {
            if (swapIdx === null) {
              swapIdx = idx;
            } else if (swapIdx === idx) {
              swapIdx = null;
            } else {
              const tmp = tiles[swapIdx];
              tiles[swapIdx] = tiles[idx];
              tiles[idx] = tmp;
              swapIdx = null;
            }
            paintTiles();
          });

          const arrows = document.createElement("div");
          arrows.style.display = "flex";
          arrows.style.gap = "5px";
          arrows.style.flexShrink = "0";

          const upBtn = document.createElement("button");
          upBtn.type = "button";
          upBtn.className = "live-btn";
          upBtn.style.padding = "4px 7px";
          upBtn.style.minHeight = "30px";
          upBtn.disabled = idx === 0;
          upBtn.appendChild(createLivePixelIconCanvas("arrow_up", 2));
          upBtn.addEventListener("click", (e) => {
            e.stopPropagation();
            if (idx > 0) {
              const tmp = tiles[idx - 1];
              tiles[idx - 1] = tiles[idx];
              tiles[idx] = tmp;
              swapIdx = null;
              paintTiles();
            }
          });

          const dnBtn = document.createElement("button");
          dnBtn.type = "button";
          dnBtn.className = "live-btn";
          dnBtn.style.padding = "4px 7px";
          dnBtn.style.minHeight = "30px";
          dnBtn.disabled = idx === tiles.length - 1;
          dnBtn.appendChild(createLivePixelIconCanvas("arrow_down", 2));
          dnBtn.addEventListener("click", (e) => {
            e.stopPropagation();
            if (idx < tiles.length - 1) {
              const tmp = tiles[idx + 1];
              tiles[idx + 1] = tiles[idx];
              tiles[idx] = tmp;
              swapIdx = null;
              paintTiles();
            }
          });

          arrows.append(upBtn, dnBtn);
          row.append(left, arrows);
          listEl.appendChild(row);
        });
      }
      paintTiles();

      const sub = document.createElement("button");
      sub.type = "button";
      sub.className = "live-btn live-btn-success live-ipad-submit-bar";
      sub.textContent = "Lock Order";
      sub.addEventListener("click", () => submitAnswer({ order: tiles.slice() }));
      zoneEl.appendChild(sub);
      return;
    }

    // SLIDER (Centered 2.5D Canvas track + pinned Submit button)
    if (item.type === "slider") {
      const centerWrap = document.createElement("div");
      centerWrap.style.flex = "1";
      centerWrap.style.minHeight = "0";
      centerWrap.style.display = "flex";
      centerWrap.style.alignItems = "center";
      centerWrap.style.justifyContent = "center";

      const ctrl = mountInteractiveSliderCanvas(centerWrap, {
        min: item.min,
        max: item.max,
        step: item.step,
        unit: item.unit,
        themeId: activeTheme,
        disabled: false
      });
      zoneEl.appendChild(centerWrap);

      const sub = document.createElement("button");
      sub.type = "button";
      sub.className = "live-btn live-btn-success live-ipad-submit-bar";
      sub.textContent = "Submit Slider Value";
      sub.addEventListener("click", () => submitAnswer({ value: ctrl.getValue() }));
      zoneEl.appendChild(sub);
      return;
    }

    // PIN ANSWER & DROP PIN (Contain-mapped interactive image + pinned Confirm Pin bar)
    if (item.type === "pin_answer" || item.type === "drop_pin") {
      const pinHost = document.createElement("div");
      pinHost.className = "live-ipad-pin-canvas-wrap";
      let chosen = null;

      const sub = document.createElement("button");
      sub.type = "button";
      sub.className = "live-btn live-btn-success live-ipad-submit-bar";
      sub.disabled = true;
      sub.textContent = "Tap Image Above to Place Pin";

      mountInteractivePinCanvas(pinHost, {
        imageUrl: item.image_url,
        themeId: activeTheme,
        interactive: true,
        onSelect: (pt) => {
          chosen = pt;
          sub.disabled = false;
          sub.textContent = "Confirm Pin";
        }
      });

      sub.addEventListener("click", () => {
        if (!chosen) return;
        submitAnswer({ x: chosen.x, y: chosen.y });
      });

      zoneEl.append(pinHost, sub);
      return;
    }

    // SCALE / NPS (Centered rating card with live numeric readout + pinned Submit button)
    if (item.type === "scale_nps") {
      let pickedVal = null;

      const card = document.createElement("div");
      card.style.flex = "1";
      card.style.minHeight = "0";
      card.style.display = "flex";
      card.style.flexDirection = "column";
      card.style.justifyContent = "center";
      card.style.gap = "12px";

      const readout = document.createElement("div");
      readout.style.textAlign = "center";
      readout.style.fontFamily = "var(--live-font-num)";
      readout.style.fontVariantNumeric = "tabular-nums";
      readout.style.fontSize = "clamp(16px, 2.5vh, 22px)";
      readout.style.fontWeight = "900";
      readout.style.color = "var(--live-accent)";
      readout.textContent = "SELECT A RATING";

      const ends = document.createElement("div");
      ends.style.display = "flex";
      ends.style.justifyContent = "space-between";
      ends.style.fontSize = "12.5px";
      ends.style.fontWeight = "800";
      ends.style.color = "var(--live-muted)";
      ends.innerHTML = `<span>${item.min}: ${escapeHtml(item.low_label)}</span><span>${item.max}: ${escapeHtml(
        item.high_label
      )}</span>`;

      const row = document.createElement("div");
      row.className = "live-scale-row";

      const sub = document.createElement("button");
      sub.type = "button";
      sub.className = "live-btn live-btn-success live-ipad-submit-bar";
      sub.disabled = true;
      sub.textContent = "Submit Rating";

      const buttons = [];
      for (let v = item.min; v <= item.max; v += 1) {
        const b = document.createElement("button");
        b.type = "button";
        b.className = "live-scale-btn";
        b.textContent = String(v);
        b.addEventListener("click", () => {
          pickedVal = v;
          readout.textContent = `SELECTED: ${v} / ${item.max}`;
          sub.disabled = false;
          buttons.forEach((el, idx) => el.classList.toggle("is-selected", item.min + idx === v));
        });
        buttons.push(b);
        row.appendChild(b);
      }

      sub.addEventListener("click", () => {
        if (pickedVal === null) return;
        submitAnswer({ value: pickedVal });
      });

      card.append(readout, row, ends);
      zoneEl.append(card, sub);
    }
  }

  return {
    async mount(initialPin = "") {
      if (initialPin && /^\d{6}$/.test(initialPin)) {
        await joinRoomByPin(initialPin);
        return;
      }
      try {
        const res = await fetch("/api/live/active", { credentials: "same-origin" });
        const data = await res.json();
        if (data?.active && data?.room?.pin) {
          await joinRoomByPin(data.room.pin);
          return;
        }
      } catch {
        // Fall through to manual PIN entry
      }
      renderPinJoinForm();
    },
    destroy() {
      stopPolling();
      document.removeEventListener("visibilitychange", handleVisibilityChange);
    }
  };
}

function hexToRgba(hex, alpha = 0.2) {
  const clean = String(hex || "").replace("#", "").trim();
  if (/^[0-9a-f]{6}$/i.test(clean)) {
    const r = parseInt(clean.slice(0, 2), 16);
    const g = parseInt(clean.slice(2, 4), 16);
    const b = parseInt(clean.slice(4, 6), 16);
    return `rgba(${r}, ${g}, ${b}, ${alpha})`;
  }
  return `rgba(56, 189, 248, ${alpha})`;
}

function escapeHtml(s) {
  return String(s ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}
