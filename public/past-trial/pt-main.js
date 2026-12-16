// The SLSJ Past Tense Championship — Main Game & Stage Orchestrator
// 4:3 iPad visualViewport Fitting, Carved-Marble QWERTY Pad (Anti-Autocorrect),
// Physical Keyboard Support, Mode Loop, Rewards Podium & Leaderboard Integration.
// Strictly ZERO Unicode emojis and ZERO SVG elements anywhere in this module.

import { TrialAudioEngine } from "./pt-audio.js";
import { TrialLeaderboardController } from "./pt-leaderboard.js";
import { MODE_DEFINITIONS, TrialModeSession } from "./pt-modes.js";
import {
  TrialStageRenderer,
  drawAudioIcon,
  drawColosseumCrest,
  drawDirectionBadgeCanvas,
  drawLaurelMedallion
} from "./pt-stage.js";
import { speakVerbWord } from "./pt-verbs.js";

const QWERTY_ROWS = [
  ["Q", "W", "E", "R", "T", "Y", "U", "I", "O", "P"],
  ["A", "S", "D", "F", "G", "H", "J", "K", "L"],
  ["Z", "X", "C", "V", "B", "N", "M", "DEL", "ENTER"]
];

const dom = {
  stageShell: document.getElementById("ptStageShell"),
  canvas: document.getElementById("ptCanvas"),
  crestCanvas: document.getElementById("ptCrestCanvas"),
  playerTag: document.getElementById("ptPlayerTag"),
  campaignPill: document.getElementById("ptCampaignPill"),
  timerVal: document.getElementById("ptTimerVal"),
  scoreVal: document.getElementById("ptScoreVal"),
  streakVal: document.getElementById("ptStreakVal"),
  multBadge: document.getElementById("ptMultBadge"),
  muteBtn: document.getElementById("ptMuteBtn"),
  muteCanvas: document.getElementById("ptMuteCanvas"),
  volSlider: document.getElementById("ptVolSlider"),
  lbBtn: document.getElementById("ptLbBtn"),
  menuOverlay: document.getElementById("ptMenuOverlay"),
  modeCardsWrap: document.getElementById("ptModeCards"),
  playOverlay: document.getElementById("ptPlayOverlay"),
  wavePill: document.getElementById("ptWavePill"),
  dirBadgeCanvas: document.getElementById("ptDirBadgeCanvas"),
  promptWord: document.getElementById("ptPromptWord"),
  promptSub: document.getElementById("ptPromptSub"),
  speakBtn: document.getElementById("ptSpeakBtn"),
  speakCanvas: document.getElementById("ptSpeakCanvas"),
  mcGrid: document.getElementById("ptMcGrid"),
  typeArea: document.getElementById("ptTypeArea"),
  typedDisplay: document.getElementById("ptTypedDisplay"),
  qwertyPad: document.getElementById("ptQwertyPad"),
  correctionBar: document.getElementById("ptCorrectionBar"),
  quitBtn: document.getElementById("ptQuitBtn"),
  resultOverlay: document.getElementById("ptResultOverlay"),
  resultMedalCanvas: document.getElementById("ptResultMedalCanvas"),
  resultPbBanner: document.getElementById("ptResultPbBanner"),
  resultTitle: document.getElementById("ptResultTitle"),
  resultStatsGrid: document.getElementById("ptResultStatsGrid"),
  resultRewardsGrid: document.getElementById("ptResultRewardsGrid"),
  resultStatusMsg: document.getElementById("ptResultStatusMsg"),
  playAgainBtn: document.getElementById("ptPlayAgainBtn"),
  resultLbBtn: document.getElementById("ptResultLbBtn"),
  resultMenuBtn: document.getElementById("ptResultMenuBtn"),
  lbModal: document.getElementById("ptLeaderboardModal")
};

const audio = new TrialAudioEngine();
const stage = new TrialStageRenderer(dom.canvas, { audio });
const leaderboard = new TrialLeaderboardController(dom.lbModal, { audio });

let currentUser = null;
let myBests = {};
let activeSession = null;
let activeModeId = "blitz_100";
let typedBuffer = "";
let tickTimerId = 0;
let lastTickMs = 0;
let heartbeatAccumMs = 0;

function formatNameplate(u) {
  if (!u) return "Challenger";
  const role = String(u.role || "").trim().toLowerCase();
  const cls = String(u.class || "").trim().toUpperCase();
  if (role === "admin" || role === "teacher" || cls === "STAFF") {
    return `${u.display_name || u.login_id} \u00b7 Staff`;
  }
  const num = String(u.class_number ?? "").trim().replace(/^no\.?\s*/i, "");
  return num ? `${u.display_name || u.login_id} \u00b7 ${num}` : `${u.display_name || u.login_id} \u00b7 ${cls}`;
}

function fitFourThreeStage() {
  const vv = window.visualViewport;
  const vw = Math.max(320, (vv ? vv.width : window.innerWidth) - 16);
  const vh = Math.max(240, (vv ? vv.height : window.innerHeight) - 16);
  let targetW = vw;
  let targetH = Math.round(targetW * 0.75);
  if (targetH > vh) {
    targetH = vh;
    targetW = Math.round(targetH * (4 / 3));
  }
  dom.stageShell.style.width = `${targetW}px`;
  dom.stageShell.style.height = `${targetH}px`;
  stage.resize();
}

function renderAudioControls() {
  drawAudioIcon(dom.muteCanvas, audio.muted);
  drawAudioIcon(dom.speakCanvas, false);
  dom.volSlider.value = String(Math.round(audio.volume * 100));
}

function buildQwertyPad() {
  dom.qwertyPad.innerHTML = "";
  QWERTY_ROWS.forEach((row) => {
    const rowEl = document.createElement("div");
    rowEl.className = "pt-qwerty-row";
    row.forEach((key) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = `pt-key-btn${key === "DEL" ? " pt-key-del" : key === "ENTER" ? " pt-key-enter" : ""}`;
      btn.dataset.key = key;
      btn.textContent = key === "DEL" ? "BKSP" : key === "ENTER" ? "STRIKE" : key;
      btn.addEventListener("pointerdown", (e) => {
        e.preventDefault();
        handleVirtualKey(key, e.currentTarget);
      });
      rowEl.appendChild(btn);
    });
    dom.qwertyPad.appendChild(rowEl);
  });
}

function renderTypedDisplay() {
  const q = activeSession?.currentQuestion;
  const len = q ? q.targetWord.length : 6;
  stage.setMonolithCharge(len > 0 ? typedBuffer.length / len : 0);
  const chars = typedBuffer.toUpperCase().split("");
  const slots = [];
  const totalSlots = Math.max(len, chars.length);
  for (let i = 0; i < totalSlots; i += 1) {
    const ch = chars[i] || "";
    const isActive = i === chars.length;
    slots.push(`<span class="pt-rune-slot${ch ? " filled" : ""}${isActive ? " active" : ""}">${ch || "\u00a0"}</span>`);
  }
  dom.typedDisplay.innerHTML = slots.join("");
}

function flashKeycapButton(key) {
  const btn = dom.qwertyPad.querySelector(`[data-key="${key}"]`);
  if (!btn) return null;
  btn.classList.add("pressed");
  setTimeout(() => btn.classList.remove("pressed"), 115);
  return btn;
}

function handleVirtualKey(key, el = null) {
  if (!activeSession || activeSession.state !== "playing") return;
  if (activeSession.currentQuestion?.inputType !== "type") return;

  const targetEl = el || flashKeycapButton(key);
  if (el) {
    el.classList.add("pressed");
    setTimeout(() => el.classList.remove("pressed"), 115);
  }

  if (key === "DEL") {
    if (typedBuffer.length > 0) {
      typedBuffer = typedBuffer.slice(0, -1);
      audio.playMarbleClick(0.84);
      renderTypedDisplay();
    }
    return;
  }
  if (key === "ENTER") {
    if (typedBuffer.trim().length > 0) {
      submitCurrentAnswer(typedBuffer);
    }
    return;
  }
  if (/^[A-Z]$/.test(key) && typedBuffer.length < 18) {
    typedBuffer += key.toLowerCase();
    audio.playMarbleClick(1.0 + typedBuffer.length * 0.025);
    if (targetEl) {
      const rect = targetEl.getBoundingClientRect();
      const sRect = dom.stageShell.getBoundingClientRect();
      const nx = (rect.left + rect.width * 0.5 - sRect.left) / Math.max(1, sRect.width);
      const ny = (rect.top + rect.height * 0.5 - sRect.top) / Math.max(1, sRect.height);
      stage.triggerKeySpark(nx, ny);
    } else {
      stage.triggerKeySpark(0.5, 0.82);
    }
    renderTypedDisplay();
  }
}

function renderModeMenu() {
  dom.modeCardsWrap.innerHTML = "";
  const order = ["blitz_100", "sudden_death", "sprint_30"];
  const tiers = { blitz_100: "gold", sudden_death: "champion", sprint_30: "silver" };
  const badges = { blitz_100: "100S", sudden_death: "KO", sprint_30: "30Q" };

  order.forEach((id) => {
    const def = MODE_DEFINITIONS[id];
    const pb = myBests[id];
    let pbText = "No Personal Best yet";
    if (pb) {
      if (id === "blitz_100") pbText = `PB: ${Number(pb.best_score).toLocaleString()} pts (${pb.best_accuracy}%)`;
      else if (id === "sudden_death") pbText = `PB: ${pb.best_streak} Streak (${Number(pb.best_score).toLocaleString()} pts)`;
      else pbText = `PB: ${(pb.best_time_ms / 1000).toFixed(2)}s (${pb.best_accuracy}%)`;
    }

    const card = document.createElement("button");
    card.type = "button";
    card.className = "pt-mode-card";
    card.innerHTML = `
      <div class="pt-mode-top">
        <canvas class="pt-mode-medal" width="46" height="46"></canvas>
        <span class="pt-mode-rank-tag">${def.rankLabel}</span>
      </div>
      <div class="pt-mode-title">${def.title}</div>
      <div class="pt-mode-desc">${def.tagline}</div>
      <div class="pt-mode-pb">${pbText}</div>
      <div class="pt-mode-cta">ENTER ARENA</div>
    `;
    card.addEventListener("click", () => {
      audio.unlock();
      audio.playFanfareSwell(false);
      startModeRun(id);
    });
    dom.modeCardsWrap.appendChild(card);
    drawLaurelMedallion(card.querySelector(".pt-mode-medal"), tiers[id], badges[id]);
  });
}

function startModeRun(modeId) {
  activeModeId = modeId;
  activeSession = new TrialModeSession(modeId);
  activeSession.start();
  stage.setChampionPose("sprint");
  stage.setMonolithCharge(0);
  typedBuffer = "";
  heartbeatAccumMs = 0;

  dom.menuOverlay.hidden = true;
  dom.resultOverlay.hidden = true;
  dom.playOverlay.hidden = false;
  dom.correctionBar.hidden = true;

  renderQuestionUi();
  updateHudReadout();

  lastTickMs = performance.now();
  if (tickTimerId) clearInterval(tickTimerId);
  tickTimerId = setInterval(onGameTick, 33);
}

function stopGameLoop() {
  if (tickTimerId) {
    clearInterval(tickTimerId);
    tickTimerId = 0;
  }
}

function onGameTick() {
  if (!activeSession || document.hidden) {
    lastTickMs = performance.now();
    return;
  }
  const now = performance.now();
  const dtMs = Math.min(120, Math.max(0, now - lastTickMs));
  lastTickMs = now;

  const { events } = activeSession.tick(dtMs);
  updateHudReadout();

  // Sudden Death heartbeat tension pulse when streak >= 8
  if (activeSession.modeId === "sudden_death" && activeSession.state === "playing" && activeSession.streak >= 8) {
    heartbeatAccumMs += dtMs;
    const interval = Math.max(480, 1050 - activeSession.streak * 22);
    if (heartbeatAccumMs >= interval) {
      heartbeatAccumMs = 0;
      audio.playTensionPulse(0.7);
    }
  }

  for (const ev of events) {
    if (ev.type === "countdown_tick") {
      audio.playTensionPulse(6 - ev.secondsLeft);
    } else if (ev.type === "correction_done") {
      dom.correctionBar.hidden = true;
      typedBuffer = "";
      if (ev.phaseChanged) {
        audio.playFanfareSwell(false);
      }
      renderQuestionUi();
    } else if (ev.type === "finished") {
      finishRun();
    }
  }
}

function updateHudReadout() {
  if (!activeSession) {
    dom.timerVal.textContent = "--";
    dom.scoreVal.textContent = "0";
    dom.streakVal.textContent = "0";
    dom.multBadge.textContent = "1x";
    dom.multBadge.dataset.mult = "1";
    return;
  }
  const hud = activeSession.getHudState();
  stage.syncHudState(hud);

  if (hud.modeId === "blitz_100") {
    dom.timerVal.textContent = `${(hud.remainingMs / 1000).toFixed(2)}s`;
    dom.timerVal.classList.toggle("urgent", hud.remainingMs <= 5000);
  } else if (hud.modeId === "sprint_30") {
    dom.timerVal.textContent = `${(hud.effectiveTimeMs / 1000).toFixed(2)}s`;
    dom.timerVal.classList.remove("urgent");
  } else {
    dom.timerVal.textContent = `Q${hud.questionIndex}`;
    dom.timerVal.classList.remove("urgent");
  }

  dom.scoreVal.textContent = hud.score.toLocaleString();
  dom.streakVal.textContent = String(hud.streak);
  dom.multBadge.textContent = `${hud.multiplier}x`;
  dom.multBadge.dataset.mult = String(hud.multiplier);
}

function renderQuestionUi() {
  if (!activeSession || !activeSession.currentQuestion) return;
  const hud = activeSession.getHudState();
  const q = hud.question;

  // Wave / Phase pill
  if (hud.modeId === "sprint_30") {
    dom.wavePill.textContent =
      hud.phase === 1
        ? `PHASE 1: 4-CHOICE MC \u00b7 Q${hud.questionIndex} / 30`
        : `PHASE 2: TYPE-IN SPELLING \u00b7 Q${hud.questionIndex} / 30`;
  } else if (hud.modeId === "sudden_death") {
    dom.wavePill.textContent =
      q.inputType === "mc"
        ? `SUDDEN DEATH MC \u00b7 Q${hud.questionIndex} (Typing begins Q11)`
        : `SUDDEN DEATH TYPING \u00b7 Q${hud.questionIndex} (One mistake ends run)`;
  } else {
    dom.wavePill.textContent =
      q.inputType === "mc"
        ? `BLITZ WAVE: 4-CHOICE MC \u00b7 Q${hud.questionIndex}`
        : `BLITZ WAVE: TYPE-IN SPELLING \u00b7 Q${hud.questionIndex}`;
  }
  dom.wavePill.classList.toggle("phase-two", hud.phase === 2);

  drawDirectionBadgeCanvas(dom.dirBadgeCanvas, q.direction);
  dom.promptWord.textContent = q.promptWord.toUpperCase();
  dom.promptSub.textContent = q.promptLabel;

  if (q.inputType === "mc") {
    stage.setMonolithCharge(0);
    dom.mcGrid.hidden = false;
    dom.typeArea.hidden = true;
    dom.mcGrid.innerHTML = "";
    (q.options || []).forEach((opt, idx) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "pt-mc-btn";
      btn.innerHTML = `<span class="pt-mc-idx">${idx + 1}</span><span class="pt-mc-text">${opt}</span>`;
      btn.addEventListener("pointerdown", (e) => {
        e.preventDefault();
        audio.playMarbleClick(1.0 + idx * 0.05);
        submitCurrentAnswer(opt);
      });
      dom.mcGrid.appendChild(btn);
    });
  } else {
    dom.mcGrid.hidden = true;
    dom.mcGrid.innerHTML = "";
    dom.typeArea.hidden = false;
    typedBuffer = "";
    renderTypedDisplay();
  }
}

function submitCurrentAnswer(answer) {
  if (!activeSession || activeSession.state !== "playing") return;
  const res = activeSession.submitAnswer(answer);
  if (res.ignored) return;

  if (res.correct) {
    audio.playShieldShatter(res.multiplier);
    if (res.isCritical) audio.playCriticalLightning();
    if (res.multUp) audio.playOverdriveCharge(res.multiplier);
    if (res.milestone) {
      audio.playMilestoneClang();
      audio.playCrowdRoarSwell(res.multiplier);
    }
    if (res.phaseChanged) audio.playFanfareSwell(false);
    stage.triggerCorrectImpact({
      multiplier: res.multiplier,
      streak: res.streak,
      milestone: res.milestone,
      phaseChanged: res.phaseChanged,
      isCritical: res.isCritical,
      gained: res.gained
    });
    updateHudReadout();
    if (res.finished) {
      finishRun();
    } else {
      typedBuffer = "";
      renderQuestionUi();
    }
  } else {
    const isFatal = activeSession.modeId === "sudden_death";
    audio.playMistakeStrike(isFatal);
    stage.triggerMistakeImpact(isFatal);
    updateHudReadout();

    if (res.finished) {
      dom.correctionBar.hidden = false;
      dom.correctionBar.textContent = res.correctionText;
      setTimeout(() => finishRun(), isFatal ? 650 : 250);
    } else {
      dom.correctionBar.hidden = false;
      dom.correctionBar.textContent =
        res.penaltyMs > 0 ? `${res.correctionText}  (+3.0s Penalty)` : res.correctionText;
    }
  }
}

async function finishRun() {
  stopGameLoop();
  if (!activeSession) return;
  const payload = activeSession.getSubmissionPayload();
  const hud = activeSession.getHudState();

  dom.playOverlay.hidden = true;
  dom.resultOverlay.hidden = false;
  dom.resultPbBanner.hidden = true;
  dom.resultTitle.textContent = `${MODE_DEFINITIONS[hud.modeId].title} Complete`;
  dom.resultStatusMsg.textContent = "Recording Championship result and rolling Olympic rewards...";

  dom.resultStatsGrid.innerHTML = `
    <div class="pt-stat-box"><span>Score</span><strong>${hud.score.toLocaleString()}</strong></div>
    <div class="pt-stat-box"><span>Best Streak</span><strong>${hud.bestStreak}</strong></div>
    <div class="pt-stat-box"><span>Accuracy</span><strong>${hud.accuracyPct.toFixed(1)}%</strong></div>
    <div class="pt-stat-box"><span>Time</span><strong>${(hud.effectiveTimeMs / 1000).toFixed(2)}s</strong></div>
  `;
  dom.resultRewardsGrid.innerHTML = "";
  drawLaurelMedallion(dom.resultMedalCanvas, "bronze", "...");

  try {
    const res = await fetch("/api/past-trial/submit", {
      method: "POST",
      credentials: "same-origin",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload)
    });
    const data = await res.json();
    if (!res.ok || !data.ok) {
      throw new Error(data.error || "Could not submit run.");
    }

    if (!data.qualified) {
      drawLaurelMedallion(dom.resultMedalCanvas, "bronze", "WARM");
      dom.resultStatusMsg.textContent = data.reason || "Run did not meet the minimum effort floor.";
      return;
    }

    const tierKey = data.tier?.key || "bronze";
    const medalTier =
      tierKey === "champion_s"
        ? "champion"
        : tierKey === "gold"
          ? "gold"
          : tierKey === "silver"
            ? "silver"
            : "bronze";
    const medalShort =
      tierKey === "champion_s" ? "S" : tierKey === "gold" ? "AU" : tierKey === "silver" ? "AG" : "BR";
    drawLaurelMedallion(dom.resultMedalCanvas, medalTier, medalShort);
    dom.resultTitle.textContent = `${data.tier?.label || "Laurel Earned"}`;

    if (data.is_new_pb) {
      dom.resultPbBanner.hidden = false;
      audio.playFanfareSwell(true);
      audio.playCrowdRoarSwell(4);
    } else {
      audio.playFanfareSwell(false);
    }
    stage.triggerVictoryCelebration(Boolean(data.is_new_pb), tierKey === "champion_s");

    const r = data.rewards || {};
    dom.resultRewardsGrid.innerHTML = `
      <div class="pt-reward-chip"><span>Arcade Coins</span><strong>+${r.coins || 0}</strong></div>
      <div class="pt-reward-chip"><span>DEFEND! Bonds</span><strong>+${r.bonds || 0}</strong></div>
      <div class="pt-reward-chip"><span>Greenhouse Seed</span><strong>${r.seed ? r.seed.label : "None this run"}</strong></div>
    `;
    dom.resultStatusMsg.textContent = data.is_new_pb
      ? "NEW PERSONAL BEST BONUS applied (+5 Coins, +3 Bonds, +10% Seed Chance)!"
      : "Unlimited attempts enabled — challenge again to beat your Personal Best!";

    // Refresh personal bests silently
    fetchMyBests();
  } catch (err) {
    dom.resultStatusMsg.textContent = String(err?.message || "Submission failed.");
  }
}

async function fetchMyBests() {
  try {
    const res = await fetch("/api/past-trial/leaderboard?mode_id=blitz_100&scope=class", {
      credentials: "same-origin",
      cache: "no-store"
    });
    const data = await res.json();
    if (data?.ok) {
      myBests = data.my_bests || {};
      if (data.campaign?.endsLabel) {
        dom.campaignPill.textContent = data.campaign.endsLabel;
      }
      renderModeMenu();
    }
  } catch {}
}

function wireEvents() {
  window.addEventListener("resize", fitFourThreeStage);
  window.visualViewport?.addEventListener("resize", fitFourThreeStage);

  dom.muteBtn.addEventListener("click", () => {
    audio.toggleMute();
    renderAudioControls();
  });
  dom.volSlider.addEventListener("input", (e) => {
    audio.setVolume(Number(e.target.value) / 100);
    if (audio.muted && audio.volume > 0) audio.setMuted(false);
    renderAudioControls();
  });

  dom.speakBtn.addEventListener("click", () => {
    const word = activeSession?.currentQuestion?.promptWord;
    if (word) {
      audio.playMarbleClick(1.15);
      speakVerbWord(word);
    }
  });

  dom.lbBtn.addEventListener("click", () => {
    audio.playMarbleClick(1.05);
    leaderboard.open({ modeId: activeModeId, scope: "class" });
  });

  dom.quitBtn.addEventListener("click", () => {
    stopGameLoop();
    activeSession = null;
    dom.playOverlay.hidden = true;
    dom.menuOverlay.hidden = false;
    stage.setChampionPose("idle");
    stage.setMonolithCharge(0);
    stage.syncHudState({ modeId: activeModeId, state: "idle", phase: 1, multiplier: 1, streak: 0 });
    updateHudReadout();
    renderModeMenu();
  });

  dom.playAgainBtn.addEventListener("click", () => {
    audio.playMarbleClick(1.1);
    startModeRun(activeModeId);
  });

  dom.resultLbBtn.addEventListener("click", () => {
    audio.playMarbleClick(1.05);
    leaderboard.open({ modeId: activeModeId, scope: "class" });
  });

  dom.resultMenuBtn.addEventListener("click", () => {
    audio.playMarbleClick(0.95);
    dom.resultOverlay.hidden = true;
    dom.menuOverlay.hidden = false;
    activeSession = null;
    stage.setChampionPose("idle");
    stage.setMonolithCharge(0);
    renderModeMenu();
  });

  // Physical keyboard support (zero native <input> focus -> zero iPad autocorrect)
  window.addEventListener("keydown", (e) => {
    if (!dom.lbModal.hidden) {
      if (e.key === "Escape") leaderboard.close();
      return;
    }
    if (!activeSession || activeSession.state !== "playing") return;
    const q = activeSession.currentQuestion;
    if (!q) return;

    if (q.inputType === "mc") {
      if (["1", "2", "3", "4"].includes(e.key)) {
        const idx = Number(e.key) - 1;
        if (q.options && q.options[idx]) {
          e.preventDefault();
          audio.playMarbleClick(1.0 + idx * 0.05);
          submitCurrentAnswer(q.options[idx]);
        }
      }
      return;
    }

    if (e.key === "Backspace") {
      e.preventDefault();
      handleVirtualKey("DEL");
    } else if (e.key === "Enter") {
      e.preventDefault();
      handleVirtualKey("ENTER");
    } else if (/^[a-zA-Z]$/.test(e.key) && !e.metaKey && !e.ctrlKey && !e.altKey) {
      e.preventDefault();
      handleVirtualKey(e.key.toUpperCase());
    }
  });
}

async function bootstrap() {
  drawColosseumCrest(dom.crestCanvas);
  buildQwertyPad();
  renderAudioControls();
  fitFourThreeStage();
  wireEvents();
  stage.start();

  try {
    const res = await fetch("/api/me", { credentials: "same-origin", cache: "no-store" });
    if (res.status === 401) {
      window.location.href = "/";
      return;
    }
    const me = await res.json();
    currentUser = me?.user || me;
    window.__arcadeUser = currentUser;
    dom.playerTag.textContent = formatNameplate(currentUser);
  } catch {
    dom.playerTag.textContent = "Challenger";
  }

  await fetchMyBests();
}

bootstrap();
