// main.js - Bootstrapper, 4-Canvas Loop, MatchFSM Wiring, Roster Upgrades & FunEngHub Sync
// Strict Zero-SVG, Zero-Emoji module

import { WENDY_MATCH } from "../data/match_wendy_letter.js";
import { StadiumAudio } from "./audio/StadiumAudio.js";
import { MatchFSM, STATES } from "./core/MatchFSM.js";
import { getCoachRank, getRosterStats, normalizeRoster } from "./core/RosterMath.js";
import { TacticianStore } from "./core/TacticianStore.js";
import { ScoutingReportReader } from "./render/ScoutingReportReader.js";
import { StadiumStageCanvas } from "./render/StadiumStageCanvas.js";
import { TacticalRadarCanvas } from "./render/TacticalRadarCanvas.js";
import { createPixelIcon, drawBrandCrest } from "./render/TacticianSpriteAtlas.js";
import { VfxEngine } from "./render/VfxEngine.js";
import { LockerRoomBay } from "./ui/LockerRoomBay.js";
import { PlayCallClipboard } from "./ui/PlayCallClipboard.js";
import { PostMatchDossier } from "./ui/PostMatchDossier.js";
import { RosterStrip } from "./ui/RosterStrip.js";

const store = new TacticianStore();
const fsm = new MatchFSM();
const audio = new StadiumAudio();

const stadiumStage = new StadiumStageCanvas(
  document.getElementById("stadiumBgCanvas"),
  document.getElementById("tacticalStageCanvas")
);
const tacticalRadar = new TacticalRadarCanvas(document.getElementById("tacticalRadarCanvas"));
const vfx = new VfxEngine({
  threadCanvas: document.getElementById("logicThreadCanvas"),
  vfxCanvas: document.getElementById("vfxOverlayCanvas"),
  cutInEl: document.getElementById("cutInBanner"),
  toastEl: document.getElementById("coachToast"),
  shellEl: document.getElementById("appShell")
});

const reportReader = new ScoutingReportReader(
  document.getElementById("reportScrollBody"),
  document.getElementById("reportHeaderMeta")
);
const lockerBay = new LockerRoomBay(document.getElementById("viewLocker"));
const clipboard = new PlayCallClipboard(document.getElementById("clipboardCard"));
const rosterStrip = new RosterStrip(document.getElementById("rosterStripCard"));
const postMatchDossier = new PostMatchDossier(document.getElementById("viewBoxScore"));

let booIntervalId = null;

function mountHeaderIcons() {
  drawBrandCrest(document.getElementById("brandCrestCanvas"));
  const clkSlot = document.getElementById("iconSlotClock");
  const toSlot = document.getElementById("iconSlotTimeouts");
  const crSlot = document.getElementById("iconSlotCredits");
  if (clkSlot && !clkSlot.hasChildNodes()) clkSlot.appendChild(createPixelIcon("clock", 16));
  if (toSlot && !toSlot.hasChildNodes()) toSlot.appendChild(createPixelIcon("timeout", 16));
  if (crSlot && !crSlot.hasChildNodes()) crSlot.appendChild(createPixelIcon("credit", 16));
}

function showView(viewName) {
  document.getElementById("viewLocker").classList.toggle("hidden", viewName !== "locker");
  document.getElementById("viewMatch").classList.toggle("hidden", viewName !== "match");
  document.getElementById("viewBoxScore").classList.toggle("hidden", viewName !== "boxscore");
  document.getElementById("overtimeHuddleModal").classList.add("hidden");
  if (viewName !== "locker") {
    stadiumStage.attachLockerCanvas(null);
  }
}

function updateScoreboardHud(snapshot = null) {
  const roster = normalizeRoster(store.profile.roster);
  const baseStats = getRosterStats(roster);
  const totalXp = (store.profile.xp || 0) + (snapshot?.xpEarned || 0);
  const liveCredits = (store.profile.credits || 0) + (snapshot?.creditsEarned || 0);
  const rank = getCoachRank(totalXp);

  const homeCode = snapshot?.homeCode || WENDY_MATCH.homeTeam.code;
  const awayCode = snapshot?.awayCode || WENDY_MATCH.awayTeam.code;
  const homeScore = snapshot ? snapshot.homeScore : WENDY_MATCH.homeTeam.halftimeScore;
  const awayScore = snapshot ? snapshot.awayScore : WENDY_MATCH.awayTeam.halftimeScore;

  const playClock = snapshot ? snapshot.playClock : baseStats.maxPlayClock;
  const maxPlayClock = snapshot ? snapshot.maxPlayClock : baseStats.maxPlayClock;
  const timeouts = snapshot ? snapshot.timeouts : baseStats.maxTimeouts;
  const maxTimeouts = snapshot ? snapshot.maxTimeouts : baseStats.maxTimeouts;

  const scoreEl = document.getElementById("hudScoreboardPill");
  if (scoreEl) {
    scoreEl.textContent = `${homeCode} ${homeScore} - ${awayScore} ${awayCode}`;
    scoreEl.dataset.leading = homeScore > awayScore ? "1" : "0";
  }

  document.getElementById("hudPlayPill").textContent = snapshot
    ? `PLAY ${snapshot.playNumber} / ${snapshot.totalPlays}`
    : "LOCKER ROOM";
  document.getElementById("hudRankPill").textContent = `COACH: ${rank.title.toUpperCase()}`;
  document.getElementById("hudStreakPill").textContent = `STREAK: ${snapshot?.answerStreak || 0}X`;
  document.getElementById("hudCreditsText").textContent = `${liveCredits} CR`;

  const clkPct = Math.max(0, Math.min(100, Math.round((playClock / Math.max(1, maxPlayClock)) * 100)));
  const clkFill = document.getElementById("clockBarFill");
  if (clkFill) clkFill.style.width = `${clkPct}%`;
  document.getElementById("clockSecText").textContent = `${playClock}S`;

  // Render Timeout Pips
  const pipsRow = document.getElementById("timeoutPipsRow");
  if (pipsRow) {
    pipsRow.innerHTML = "";
    for (let i = 0; i < maxTimeouts; i += 1) {
      const pip = document.createElement("span");
      pip.className = `timeout-pip ${i < timeouts ? "pip-active" : "pip-burned"}`;
      pipsRow.appendChild(pip);
    }
  }
  document.getElementById("timeoutCountText").textContent = `${timeouts}/${maxTimeouts}`;

  document.body.dataset.alert = playClock <= 25 ? "danger" : "normal";
}

function renderLockerRoom() {
  clearBooOverlay();
  showView("locker");
  updateScoreboardHud(null);

  const previewCanvas = lockerBay.render(store.profile, WENDY_MATCH, {
    onKickoff: () => kickoffSecondHalf(),
    onUpgradeAthlete: async (athleteId) => {
      const res = await store.upgradeAthlete(athleteId);
      if (!res.ok) {
        audio.playLockedRattle();
        return;
      }
      audio.playTraitActivate();
      vfx.fireCutIn(
        res.wasRecruit ? "ATHLETE RECRUITED TO SQUAD!" : `SQUAD UPGRADED TO LV ${res.newLevel}!`,
        "READING-STREAK RPG TRAIT ENHANCED",
        "gold",
        1250
      );
      renderLockerRoom();
    }
  });
  stadiumStage.attachLockerCanvas(previewCanvas);
}

function kickoffSecondHalf() {
  audio.playWhistleUnlock();
  const snap = fsm.startMatch(WENDY_MATCH, store.profile.roster);
  showView("match");
  vfx.fireCutIn(
    "2ND HALF KICKOFF // TRAILING 14 - 24",
    "TAP PROVING SENTENCE IN WENDY'S LETTER TO UNLOCK PLAYS",
    "cyan",
    1450
  );
  renderMatchState(snap);
}

function renderMatchState(snapshot) {
  updateScoreboardHud(snapshot);
  stadiumStage.syncState(snapshot);
  tacticalRadar.syncState(snapshot);

  reportReader.renderPassage(WENDY_MATCH, snapshot, {
    onSentenceTap: (sentenceId, spanEl) => handleSentenceTap(sentenceId, spanEl)
  });

  clipboard.render(snapshot, {
    onSelectOption: (optionIdx, btnEl) => handleSelectPlayCall(optionIdx, btnEl)
  });

  rosterStrip.render(snapshot, {
    onUseTool: (toolId) => handleUseTool(toolId)
  });
}

function clearBooOverlay() {
  if (booIntervalId) {
    clearInterval(booIntervalId);
    booIntervalId = null;
  }
  const overlay = document.getElementById("crowdBooOverlay");
  if (overlay) overlay.classList.add("hidden");
}

function startCrowdBooCountdown(durationMs) {
  clearBooOverlay();
  const overlay = document.getElementById("crowdBooOverlay");
  const timerEl = document.getElementById("crowdBooTimer");
  if (!overlay || !timerEl) return;

  const endMs = Date.now() + durationMs;
  overlay.classList.remove("hidden");

  const tick = () => {
    const rem = Math.max(0, endMs - Date.now());
    timerEl.textContent = `${(rem / 1000).toFixed(1)}S`;
    if (rem <= 0) {
      clearBooOverlay();
      const freshSnap = fsm.getSnapshot();
      if (freshSnap.state !== STATES.OVERTIME_HUDDLE && freshSnap.state !== STATES.POST_MATCH) {
        renderMatchState(freshSnap);
      }
    }
  };
  tick();
  booIntervalId = setInterval(tick, 80);
}

function handleSentenceTap(sentenceId, spanEl) {
  const res = fsm.tapSentence(sentenceId, Date.now());

  if (res.booLocked || res.inactive) {
    audio.playLockedRattle();
    return;
  }

  // Harmless reference bookmark on True/False questions or already-unlocked clipboard
  if (res.referenceBookmark) {
    audio.playClick();
    renderMatchState(res.snapshot);
    return;
  }

  // Gentle adjacent scout hint (zero penalty, zero boo lockout)
  if (res.gentleEcho) {
    audio.playClick();
    reportReader.flashSentenceState(sentenceId, "gentle-echo-flash", 1000);
    vfx.showToast("CLOSE SCOUTING READ!", res.hint, "warn", 3200);
    return;
  }

  // Correct evidence sentence tapped -> Whistle Lock shatters!
  if (res.valid && res.unlocked) {
    audio.playWhistleUnlock();
    const clipEl = document.getElementById("clipboardCard");
    vfx.fireEvidencePassBeam(spanEl, clipEl, "#00f0ff");

    if (res.playmakerActivated) {
      setTimeout(() => audio.playTraitActivate(), 140);
      const clockNote = res.clockRestored > 0 ? ` +${res.clockRestored}S CLOCK!` : "";
      vfx.fireCutIn(
        "#10 KAI // PLAYMAKER VISION SPLIT!",
        `2ND CONSECUTIVE 1ST-TAP FIND - 2 WRONG OPTIONS SCRATCHED!${clockNote}`,
        "gold",
        1650
      );
    } else {
      vfx.fireCutIn(
        "WHISTLE BLOWN // CLIPBOARD UNLOCKED!",
        res.wasFirstTap
          ? `1ST-TAP EVIDENCE STREAK: ${res.snapshot.firstTapStreak}X`
          : "SCOUTING EVIDENCE CONFIRMED - CALL YOUR PLAY",
        "cyan",
        1150
      );
    }

    renderMatchState(res.snapshot);
    return;
  }

  // Wrong sentence tapped -> Anti-Spam Timeout & Play-Clock burn + 2.0s Crowd-Boo Lockout
  if (res.booTriggered) {
    audio.playCrowdBoo();
    stadiumStage.triggerCrowdBoo();
    vfx.shake(11, 320);

    if (res.clutchSaved) {
      vfx.fireCutIn("#01 TARIQ // CAPTAIN CLUTCH SAVE!", "EMERGENCY +30S PLAY-CLOCK RESTORED", "gold", 1500);
    }

    renderMatchState(res.snapshot);
    reportReader.flashSentenceState(sentenceId, "wrong-tap-flash", 1100);

    if (res.overtimeTriggered) {
      triggerOvertimeModal(res.snapshot);
      return;
    }

    startCrowdBooCountdown(res.booMs || 2000);
  }
}

function handleSelectPlayCall(optionIdx, btnEl) {
  const res = fsm.attemptPlayCall(optionIdx, Date.now());

  if (res.booLocked) {
    audio.playLockedRattle();
    return;
  }

  if (res.blocked && res.reason === "whistle_locked") {
    audio.playLockedRattle();
    clipboard.rattleWhistleLock();
    vfx.showToast(
      "CLIPBOARD WHISTLE-LOCKED!",
      "Tap the sentence in Wendy's letter on the left that proves the answer first!",
      "warn",
      2800
    );
    return;
  }

  if (!res.ok) return;

  if (res.correct) {
    audio.playGoalCheer(res.completedMatch);
    stadiumStage.triggerGoalBurst(res.completedMatch);

    if (btnEl) {
      const r = btnEl.getBoundingClientRect();
      vfx.spawnBurst(r.left + r.width * 0.5, r.top + r.height * 0.5, "#fde047", 26);
    }

    if (res.completedMatch) {
      vfx.fireCutIn(
        "FINAL WHISTLE // CHAMPIONSHIP COMEBACK!",
        `FINAL SCORE: UND ${res.snapshot.homeScore} - ${res.snapshot.awayScore} RVL`,
        "gold",
        1800
      );
      completeMatch();
      return;
    }

    const nextIsTF = res.snapshot.isTrueFalse;
    if (res.strikerActivated) {
      vfx.fireCutIn(
        `#07 MAYA // MOMENTUM SURGE (+${res.pointsScored} PTS)!`,
        nextIsTF
          ? "NEXT PLAY IS TRUE/FALSE - CLIPBOARD AUTO-UNLOCKED!"
          : res.completedQuestion.coachFeedback,
        "gold",
        1500
      );
    } else if (nextIsTF) {
      vfx.fireCutIn(
        `SCORE! UND ${res.snapshot.homeScore} - ${res.snapshot.awayScore} RVL`,
        "TRUE/FALSE PLAY AHEAD - NO EVIDENCE TAP REQUIRED!",
        "emerald",
        1450
      );
    } else {
      vfx.showToast(
        `PLAY EXECUTED (+${res.pointsScored} PTS // +${res.playCredits} CR)`,
        res.completedQuestion.coachFeedback,
        "success",
        3000
      );
    }

    renderMatchState(res.snapshot);
    return;
  }

  // Wrong MC option chosen
  audio.playWrongBuzzer();
  vfx.shake(9, 280);
  reportReader.pulseEvidenceSentences(res.snapshot.foundSentenceIds);

  if (res.clutchSaved) {
    vfx.fireCutIn("#01 TARIQ // CAPTAIN CLUTCH SAVE!", "+30S PLAY-CLOCK RESTORED", "gold", 1450);
  } else {
    vfx.showToast(
      `TURNOVER ON PLAY-CALL (-${res.clockDrain}S CLOCK)`,
      "Wrong option scratched. Re-read the highlighted sentence in Wendy's letter!",
      "danger",
      3400
    );
  }

  if (res.overtimeTriggered) {
    triggerOvertimeModal(res.snapshot);
  } else {
    renderMatchState(res.snapshot);
  }
}

function handleUseTool(toolId) {
  const res = fsm.useTool(toolId, Date.now());
  if (!res.ok) {
    audio.playLockedRattle();
    return;
  }
  audio.playTraitActivate();
  const labels = {
    scan: ["#24 SORA // FILM ROOM SCAN", "NON-TARGET LETTER PARAGRAPHS DIMMED"],
    cut: ["#24 SORA // PLAYBOOK CUT", "1 WRONG PLAY-CALL OPTION SCRATCHED"],
    breather: ["#24 SORA // HUDDLE BREATHER", `+${res.restoredSec || 20}S PLAY-CLOCK RESTORED`]
  };
  const [h, s] = labels[toolId] || ["TACTICAL TOOL ACTIVE", ""];
  vfx.fireCutIn(h, s, "cyan", 1150);
  renderMatchState(res.snapshot);
}

function triggerOvertimeModal(snapshot) {
  clearBooOverlay();
  updateScoreboardHud(snapshot);
  vfx.fireCutIn("PLAY-CLOCK AT 0S // OVERTIME HUDDLE", "RALLY YOUR SQUAD TO RESUME CURRENT PLAY", "danger", 1500);
  document.getElementById("overtimeHuddleModal").classList.remove("hidden");
}

async function completeMatch() {
  clearBooOverlay();
  const report = fsm.getBoxScoreReport();
  const rankOrder = { S: 4, A: 3, B: 2, C: 1 };
  const prevBest = store.profile.completedMatches?.[report.matchId] || "";
  const bestGrade = (rankOrder[report.grade] || 0) >= (rankOrder[prevBest] || 0) ? report.grade : prevBest;

  await store.save({
    xp: (store.profile.xp || 0) + report.xpEarned,
    credits: (store.profile.credits || 0) + report.creditsEarned,
    matchesCleared: (store.profile.matchesCleared || 0) + 1,
    bestGrade,
    bestMargin: Math.max(store.profile.bestMargin || 0, report.scoreMargin),
    completedMatches: {
      ...(store.profile.completedMatches || {}),
      [report.matchId]: bestGrade
    }
  });

  store.syncHubPoints(report.coinsEarned, report.matchId, report.xpEarned);

  showView("boxscore");
  updateScoreboardHud(null);
  postMatchDossier.render(report, store.profile, {
    onReturnLocker: () => renderLockerRoom(),
    onReplayMatch: () => kickoffSecondHalf()
  });
}

function applyAccessibilityFromProfile() {
  const p = store.profile;
  document.documentElement.style.setProperty("--report-font-scale", String(p.fontScale || 1));
  document.body.classList.toggle("hyperlegible", Boolean(p.hyperlegible));
  document.body.classList.toggle("high-contrast", Boolean(p.highContrast));
  document.body.classList.toggle("reduced-motion", Boolean(p.reducedMotion));

  document.getElementById("btnHyperlegible")?.setAttribute("aria-pressed", String(Boolean(p.hyperlegible)));
  document.getElementById("btnHighContrast")?.setAttribute("aria-pressed", String(Boolean(p.highContrast)));
  document.getElementById("btnReducedMotion")?.setAttribute("aria-pressed", String(Boolean(p.reducedMotion)));

  stadiumStage.setReducedMotion(Boolean(p.reducedMotion));
  vfx.setReducedMotion(Boolean(p.reducedMotion));

  audio.setMute(Boolean(p.muted));
  const btnAudio = document.getElementById("btnAudioMute");
  if (btnAudio) {
    btnAudio.textContent = p.muted ? "AUDIO MUTED" : "AUDIO ON";
    btnAudio.setAttribute("aria-pressed", String(Boolean(p.muted)));
  }
}

function wireHeaderControls() {
  document.getElementById("btnLockerNav").addEventListener("click", () => {
    audio.playClick();
    renderLockerRoom();
  });

  document.getElementById("btnFontDown").addEventListener("click", () => {
    audio.playClick();
    const next = Math.max(0.9, Number(((store.profile.fontScale || 1) - 0.1).toFixed(2)));
    store.save({ fontScale: next }).then(applyAccessibilityFromProfile);
  });

  document.getElementById("btnFontUp").addEventListener("click", () => {
    audio.playClick();
    const next = Math.min(1.35, Number(((store.profile.fontScale || 1) + 0.1).toFixed(2)));
    store.save({ fontScale: next }).then(applyAccessibilityFromProfile);
  });

  document.getElementById("btnHyperlegible").addEventListener("click", () => {
    audio.playClick();
    store.save({ hyperlegible: !store.profile.hyperlegible }).then(applyAccessibilityFromProfile);
  });

  document.getElementById("btnHighContrast").addEventListener("click", () => {
    audio.playClick();
    store.save({ highContrast: !store.profile.highContrast }).then(applyAccessibilityFromProfile);
  });

  document.getElementById("btnReducedMotion").addEventListener("click", () => {
    audio.playClick();
    store.save({ reducedMotion: !store.profile.reducedMotion }).then(applyAccessibilityFromProfile);
  });

  document.getElementById("btnAudioMute").addEventListener("click", () => {
    store.save({ muted: !store.profile.muted }).then(applyAccessibilityFromProfile);
  });

  document.getElementById("btnRetryOvertime").addEventListener("click", () => {
    audio.playWhistleUnlock();
    document.getElementById("overtimeHuddleModal").classList.add("hidden");
    const snap = fsm.retryOvertimeCheckpoint();
    if (snap) renderMatchState(snap);
  });

  document.getElementById("btnReturnLockerModal").addEventListener("click", () => {
    audio.playClick();
    document.getElementById("overtimeHuddleModal").classList.add("hidden");
    renderLockerRoom();
  });
}

async function boot() {
  await store.init();
  mountHeaderIcons();
  applyAccessibilityFromProfile();
  wireHeaderControls();

  stadiumStage.start();
  tacticalRadar.start();
  vfx.start();

  renderLockerRoom();
}

boot();
