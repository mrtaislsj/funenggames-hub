// MatchFSM.js - Halftime Tactician Close-Reading Strategy FSM (Whistle Lock, T/F Bypass, Playmaker Streak)
// Strict Zero-SVG, Zero-Emoji module

import { AntiSpamClock } from "./AntiSpamClock.js";
import { getRosterStats } from "./RosterMath.js";

export const STATES = {
  LOCKER_ROOM: "LOCKER_ROOM",
  WHISTLE_LOCKED: "WHISTLE_LOCKED",
  CLIPBOARD_OPEN: "CLIPBOARD_OPEN",
  OVERTIME_HUDDLE: "OVERTIME_HUDDLE",
  POST_MATCH: "POST_MATCH"
};

export function isTrueFalseQuestion(question) {
  if (!question) return false;
  if (question.isTrueFalse === true || question.requiresEvidence === false) return true;
  return /which of the following is (not )?true/i.test(String(question.prompt || ""));
}

export class MatchFSM {
  constructor() {
    this.state = STATES.LOCKER_ROOM;
    this.antiSpam = new AntiSpamClock();
    this.match = null;
    this.rosterStats = getRosterStats({});
    this.playIndex = 0;

    this.homeScore = 14;
    this.awayScore = 24;
    this.xpEarned = 0;
    this.creditsEarned = 0;

    this.answerStreak = 0;
    this.bestAnswerStreak = 0;
    this.firstTapStreak = 0;
    this.bestFirstTapStreak = 0;
    this.playmakerCharge = 0;
    this.playmakerActivations = 0;
    this.strikerActivations = 0;

    this.totalWrongEvidenceTaps = 0;
    this.totalWrongOptions = 0;
    this.firstTryPlayClears = 0;
    this.overtimeUsedCount = 0;

    this.foundSentenceIds = [];
    this.bookmarkedSentenceIds = [];
    this.eliminatedIndices = [];
    this.wrongEvidenceThisPlay = 0;
    this.wrongOptionsThisPlay = 0;
    this.filmScanActive = false;
    this.playmakerTriggeredThisPlay = false;

    this.tools = {
      scan: 1,
      cut: 0,
      breather: 0
    };
    this.playLogs = [];
  }

  get currentQuestion() {
    if (!this.match || !Array.isArray(this.match.questions)) return null;
    return this.match.questions[this.playIndex] || null;
  }

  startMatch(matchData, rawRoster = {}) {
    this.match = matchData;
    this.rosterStats = getRosterStats(rawRoster);
    this.antiSpam.reset(this.rosterStats);

    this.playIndex = 0;
    this.homeScore = matchData?.homeTeam?.halftimeScore ?? 14;
    this.awayScore = matchData?.awayTeam?.halftimeScore ?? 24;
    this.xpEarned = 0;
    this.creditsEarned = 0;

    this.answerStreak = 0;
    this.bestAnswerStreak = 0;
    this.firstTapStreak = 0;
    this.bestFirstTapStreak = 0;
    this.playmakerCharge = 0;
    this.playmakerActivations = 0;
    this.strikerActivations = 0;

    this.totalWrongEvidenceTaps = 0;
    this.totalWrongOptions = 0;
    this.firstTryPlayClears = 0;
    this.overtimeUsedCount = 0;
    this.playLogs = [];

    this.tools = {
      scan: this.rosterStats.scanCharges,
      cut: this.rosterStats.cutCharges,
      breather: this.rosterStats.breatherCharges
    };

    this._enterPlay(0);
    return this.getSnapshot();
  }

  _enterPlay(index) {
    this.playIndex = index;
    const q = this.currentQuestion;
    this.foundSentenceIds = [];
    this.bookmarkedSentenceIds = [];
    this.eliminatedIndices = [];
    this.wrongEvidenceThisPlay = 0;
    this.wrongOptionsThisPlay = 0;
    this.filmScanActive = false;
    this.playmakerTriggeredThisPlay = false;

    if (!q) {
      this.state = STATES.POST_MATCH;
      return;
    }

    if (isTrueFalseQuestion(q)) {
      // True/False statement questions NEVER require tapping evidence
      this.state = STATES.CLIPBOARD_OPEN;
    } else {
      this.state = STATES.WHISTLE_LOCKED;
    }
  }

  _pickWrongIndicesToEliminate(count) {
    const q = this.currentQuestion;
    if (!q) return [];
    const candidates = [];
    for (let i = 0; i < q.options.length; i += 1) {
      if (i !== q.correctIndex && !this.eliminatedIndices.includes(i)) {
        candidates.push(i);
      }
    }
    // Deterministic tactical elimination order based on play number + index so behavior is reproducible
    const picked = [];
    let seed = (q.number || 1) * 7 + this.playIndex * 3;
    while (picked.length < count && candidates.length > 0) {
      const pickPos = seed % candidates.length;
      picked.push(candidates.splice(pickPos, 1)[0]);
      seed += 5;
    }
    return picked;
  }

  tapSentence(sentenceId, nowMs = Date.now()) {
    if (this.state === STATES.LOCKER_ROOM || this.state === STATES.POST_MATCH || this.state === STATES.OVERTIME_HUDDLE) {
      return { valid: false, inactive: true, snapshot: this.getSnapshot(nowMs) };
    }

    if (this.antiSpam.isBooLocked(nowMs)) {
      return {
        valid: false,
        booLocked: true,
        remainingMs: this.antiSpam.getBooRemainingMs(nowMs),
        snapshot: this.getSnapshot(nowMs)
      };
    }

    const q = this.currentQuestion;
    if (!q) {
      return { valid: false, inactive: true, snapshot: this.getSnapshot(nowMs) };
    }

    // True/False questions or already-open clipboards allow harmless tactical bookmarking with ZERO penalty
    if (isTrueFalseQuestion(q) || this.state === STATES.CLIPBOARD_OPEN) {
      if (this.bookmarkedSentenceIds.includes(sentenceId)) {
        this.bookmarkedSentenceIds = this.bookmarkedSentenceIds.filter((id) => id !== sentenceId);
      } else {
        this.bookmarkedSentenceIds = [...this.bookmarkedSentenceIds, sentenceId];
      }
      return {
        valid: true,
        referenceBookmark: true,
        sentenceId,
        snapshot: this.getSnapshot(nowMs)
      };
    }

    // Check if tapped sentence matches valid evidence
    const validIds = Array.isArray(q.evidenceIds) ? q.evidenceIds : [];
    if (validIds.includes(sentenceId)) {
      const highlightGroup = Array.isArray(q.highlightIds) && q.highlightIds.length > 0
        ? q.highlightIds
        : [sentenceId];
      this.foundSentenceIds = Array.from(new Set([...this.foundSentenceIds, ...highlightGroup]));
      this.state = STATES.CLIPBOARD_OPEN;

      const wasFirstTap = this.wrongEvidenceThisPlay === 0;
      let playmakerActivated = false;
      let eliminatedByPlaymaker = [];
      let clockRestored = 0;

      if (wasFirstTap) {
        this.firstTapStreak += 1;
        this.bestFirstTapStreak = Math.max(this.bestFirstTapStreak, this.firstTapStreak);
        this.playmakerCharge += 1;

        if (this.rosterStats.playmakerLv >= 1 && this.playmakerCharge >= 2) {
          this.playmakerCharge = 0;
          this.playmakerActivations += 1;
          this.playmakerTriggeredThisPlay = true;
          playmakerActivated = true;
          eliminatedByPlaymaker = this._pickWrongIndicesToEliminate(this.rosterStats.playmakerElimCount);
          this.eliminatedIndices = [...this.eliminatedIndices, ...eliminatedByPlaymaker];

          if (this.rosterStats.playmakerClockBonus > 0) {
            this.antiSpam.restoreClock(this.rosterStats.playmakerClockBonus);
            clockRestored = this.rosterStats.playmakerClockBonus;
          }
          if (this.rosterStats.playmakerXpBonus > 0) {
            this.xpEarned += this.rosterStats.playmakerXpBonus;
          }
        }
      } else {
        this.firstTapStreak = 0;
        this.playmakerCharge = 0;
      }

      this.xpEarned += wasFirstTap ? 25 : 15;

      return {
        valid: true,
        unlocked: true,
        wasFirstTap,
        sentenceId,
        playmakerActivated,
        eliminatedByPlaymaker,
        clockRestored,
        snapshot: this.getSnapshot(nowMs)
      };
    }

    // Gentle adjacent scout echo (no timeout loss, no 2s boo static)
    if (Array.isArray(q.gentleEchoIds) && q.gentleEchoIds.includes(sentenceId)) {
      return {
        valid: false,
        gentleEcho: true,
        hint: q.gentleEchoHint || q.scoutClue,
        sentenceId,
        snapshot: this.getSnapshot(nowMs)
      };
    }

    // Wrong sentence tapped -> Anti-Spam penalty: burns Timeout + Play-Clock & locks clipboard for 2s while crowd boos
    this.wrongEvidenceThisPlay += 1;
    this.totalWrongEvidenceTaps += 1;
    this.firstTapStreak = 0;
    this.playmakerCharge = 0;

    const penalty = this.antiSpam.registerWrongSentenceTap(nowMs);
    if (penalty.clockExpired) {
      this.state = STATES.OVERTIME_HUDDLE;
    }

    return {
      valid: false,
      booTriggered: true,
      clockDrain: penalty.clockDrain,
      timeoutBurned: penalty.timeoutBurned,
      booMs: penalty.booMs,
      clutchSaved: penalty.clutchSaved,
      overtimeTriggered: penalty.clockExpired,
      snapshot: this.getSnapshot(nowMs)
    };
  }

  attemptPlayCall(optionIndex, nowMs = Date.now()) {
    if (this.antiSpam.isBooLocked(nowMs)) {
      return {
        ok: false,
        booLocked: true,
        remainingMs: this.antiSpam.getBooRemainingMs(nowMs),
        snapshot: this.getSnapshot(nowMs)
      };
    }

    if (this.state === STATES.WHISTLE_LOCKED) {
      return {
        ok: false,
        blocked: true,
        reason: "whistle_locked",
        snapshot: this.getSnapshot(nowMs)
      };
    }

    if (this.state !== STATES.CLIPBOARD_OPEN) {
      return {
        ok: false,
        blocked: true,
        reason: "inactive_state",
        snapshot: this.getSnapshot(nowMs)
      };
    }

    const q = this.currentQuestion;
    if (!q || optionIndex < 0 || optionIndex >= q.options.length) {
      return { ok: false, invalidOption: true, snapshot: this.getSnapshot(nowMs) };
    }

    if (this.eliminatedIndices.includes(optionIndex)) {
      return { ok: false, eliminated: true, snapshot: this.getSnapshot(nowMs) };
    }

    if (optionIndex === q.correctIndex) {
      this.answerStreak += 1;
      this.bestAnswerStreak = Math.max(this.bestAnswerStreak, this.answerStreak);

      const cleanPlay = this.wrongEvidenceThisPlay === 0 && this.wrongOptionsThisPlay === 0;
      if (cleanPlay) {
        this.firstTryPlayClears += 1;
      }

      // Check Wing Striker (#7 Maya) Momentum Surge streak trait
      let strikerActivated = false;
      let bonusPoints = 0;
      let creditMult = 1.0;
      if (
        this.rosterStats.strikerLv >= 1 &&
        this.answerStreak >= this.rosterStats.strikerStreakThreshold
      ) {
        strikerActivated = true;
        this.strikerActivations += 1;
        bonusPoints = this.rosterStats.strikerBonusPoints;
        creditMult = this.rosterStats.strikerCreditMult;
      }

      const pointsScored = (q.pointsValue || 2) + bonusPoints;
      this.homeScore += pointsScored;

      const baseCredits = cleanPlay ? 22 : 14;
      const playCredits = Math.round(baseCredits * creditMult);
      const playXp = cleanPlay ? 45 : 28;
      this.creditsEarned += playCredits;
      this.xpEarned += playXp;

      this.playLogs.push({
        questionId: q.id,
        number: q.number,
        prompt: q.prompt,
        chosenOption: q.options[optionIndex],
        cleanPlay,
        pointsScored,
        strikerActivated,
        playmakerAssisted: this.playmakerTriggeredThisPlay
      });

      const completedQuestion = q;
      const isFinalPlay = this.playIndex >= this.match.questions.length - 1;

      if (isFinalPlay) {
        this.state = STATES.POST_MATCH;
      } else {
        this._enterPlay(this.playIndex + 1);
      }

      return {
        ok: true,
        correct: true,
        cleanPlay,
        pointsScored,
        playCredits,
        playXp,
        strikerActivated,
        completedQuestion,
        completedMatch: isFinalPlay,
        snapshot: this.getSnapshot(nowMs)
      };
    }

    // Wrong MC option picked
    this.wrongOptionsThisPlay += 1;
    this.totalWrongOptions += 1;
    this.answerStreak = 0;
    this.eliminatedIndices = [...this.eliminatedIndices, optionIndex];

    const penalty = this.antiSpam.registerWrongPlayCall();
    if (penalty.clockExpired) {
      this.state = STATES.OVERTIME_HUDDLE;
    }

    return {
      ok: true,
      correct: false,
      eliminatedOption: optionIndex,
      clockDrain: penalty.clockDrain,
      clutchSaved: penalty.clutchSaved,
      overtimeTriggered: penalty.clockExpired,
      snapshot: this.getSnapshot(nowMs)
    };
  }

  useTool(toolId, nowMs = Date.now()) {
    if (this.antiSpam.isBooLocked(nowMs)) {
      return { ok: false, reason: "boo_locked", snapshot: this.getSnapshot(nowMs) };
    }
    if (this.state !== STATES.WHISTLE_LOCKED && this.state !== STATES.CLIPBOARD_OPEN) {
      return { ok: false, reason: "inactive_state", snapshot: this.getSnapshot(nowMs) };
    }

    const q = this.currentQuestion;
    if (!q) return { ok: false, reason: "no_question", snapshot: this.getSnapshot(nowMs) };

    if (toolId === "scan") {
      if (this.tools.scan <= 0 || this.filmScanActive) {
        return { ok: false, reason: "unavailable", snapshot: this.getSnapshot(nowMs) };
      }
      this.tools.scan -= 1;
      this.filmScanActive = true;
      return { ok: true, toolId, snapshot: this.getSnapshot(nowMs) };
    }

    if (toolId === "cut") {
      if (this.tools.cut <= 0) {
        return { ok: false, reason: "unavailable", snapshot: this.getSnapshot(nowMs) };
      }
      const picks = this._pickWrongIndicesToEliminate(1);
      if (picks.length === 0) {
        return { ok: false, reason: "no_candidates", snapshot: this.getSnapshot(nowMs) };
      }
      this.tools.cut -= 1;
      this.eliminatedIndices = [...this.eliminatedIndices, ...picks];
      return { ok: true, toolId, eliminatedIndex: picks[0], snapshot: this.getSnapshot(nowMs) };
    }

    if (toolId === "breather") {
      if (this.tools.breather <= 0 || this.antiSpam.playClock >= this.antiSpam.maxPlayClock) {
        return { ok: false, reason: "unavailable", snapshot: this.getSnapshot(nowMs) };
      }
      this.tools.breather -= 1;
      this.antiSpam.restoreClock(this.rosterStats.breatherRestoreSec);
      return {
        ok: true,
        toolId,
        restoredSec: this.rosterStats.breatherRestoreSec,
        snapshot: this.getSnapshot(nowMs)
      };
    }

    return { ok: false, reason: "unknown_tool", snapshot: this.getSnapshot(nowMs) };
  }

  retryOvertimeCheckpoint(nowMs = Date.now()) {
    if (this.state !== STATES.OVERTIME_HUDDLE) return null;
    this.overtimeUsedCount += 1;
    this.antiSpam.refillOvertimeCheckpoint();
    const q = this.currentQuestion;
    if (!q) {
      this.state = STATES.POST_MATCH;
    } else if (isTrueFalseQuestion(q) || this.foundSentenceIds.length > 0) {
      this.state = STATES.CLIPBOARD_OPEN;
    } else {
      this.state = STATES.WHISTLE_LOCKED;
    }
    return this.getSnapshot(nowMs);
  }

  getBoxScoreReport() {
    const totalPlays = this.match?.questions?.length || 9;
    const mistakes = this.totalWrongEvidenceTaps + this.totalWrongOptions + this.overtimeUsedCount * 2;
    const comebackWon = this.homeScore > this.awayScore;

    let grade = "C";
    if (mistakes === 0 && comebackWon) {
      grade = "S";
    } else if (mistakes <= 2 && comebackWon) {
      grade = "A";
    } else if (mistakes <= 5) {
      grade = "B";
    }

    const gradeBonusCredits = { S: 65, A: 40, B: 20, C: 10 }[grade] || 10;
    const gradeBonusXp = { S: 110, A: 70, B: 35, C: 15 }[grade] || 15;
    const totalCredits = this.creditsEarned + gradeBonusCredits;
    const totalXp = this.xpEarned + gradeBonusXp;
    const hubPoints = grade === "S" ? 32 : grade === "A" ? 26 : grade === "B" ? 20 : 14;

    return {
      matchId: this.match?.id || "p3_wendy_letter_championship",
      matchTitle: this.match?.title || "Wendy's Letter to Her Aunt",
      grade,
      comebackWon,
      homeScore: this.homeScore,
      awayScore: this.awayScore,
      scoreMargin: this.homeScore - this.awayScore,
      totalPlays,
      firstTryPlayClears: this.firstTryPlayClears,
      bestAnswerStreak: this.bestAnswerStreak,
      bestFirstTapStreak: this.bestFirstTapStreak,
      playmakerActivations: this.playmakerActivations,
      strikerActivations: this.strikerActivations,
      totalWrongEvidenceTaps: this.totalWrongEvidenceTaps,
      totalWrongOptions: this.totalWrongOptions,
      playClockLeft: this.antiSpam.playClock,
      timeoutsLeft: this.antiSpam.timeouts,
      creditsEarned: totalCredits,
      xpEarned: totalXp,
      coinsEarned: hubPoints,
      playLogs: [...this.playLogs]
    };
  }

  getSnapshot(nowMs = Date.now()) {
    const q = this.currentQuestion;
    const totalPlays = this.match?.questions?.length || 9;
    const trueFalseMode = isTrueFalseQuestion(q);

    return {
      state: this.state,
      playIndex: this.playIndex,
      playNumber: q ? q.number : totalPlays,
      totalPlays,
      question: q,
      isTrueFalse: trueFalseMode,
      whistleLocked: this.state === STATES.WHISTLE_LOCKED,
      booLocked: this.antiSpam.isBooLocked(nowMs),
      booRemainingMs: this.antiSpam.getBooRemainingMs(nowMs),
      playClock: this.antiSpam.playClock,
      maxPlayClock: this.antiSpam.maxPlayClock,
      timeouts: this.antiSpam.timeouts,
      maxTimeouts: this.antiSpam.maxTimeouts,
      homeCode: this.match?.homeTeam?.code || "UND",
      awayCode: this.match?.awayTeam?.code || "RVL",
      homeScore: this.homeScore,
      awayScore: this.awayScore,
      answerStreak: this.answerStreak,
      firstTapStreak: this.firstTapStreak,
      playmakerCharge: this.playmakerCharge,
      playmakerTriggeredThisPlay: this.playmakerTriggeredThisPlay,
      strikerActive:
        this.rosterStats.strikerLv >= 1 &&
        this.answerStreak >= this.rosterStats.strikerStreakThreshold,
      xpEarned: this.xpEarned,
      creditsEarned: this.creditsEarned,
      foundSentenceIds: [...this.foundSentenceIds],
      bookmarkedSentenceIds: [...this.bookmarkedSentenceIds],
      eliminatedIndices: [...this.eliminatedIndices],
      filmScanActive: this.filmScanActive,
      targetParagraphId: q?.targetParagraphId || null,
      tools: { ...this.tools },
      rosterStats: this.rosterStats
    };
  }
}
