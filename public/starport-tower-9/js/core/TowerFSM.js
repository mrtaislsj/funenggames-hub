// TowerFSM.js - Finite State Machine for Starport Tower 9 Close-Reading Dispatch RPG
// Strict Zero-SVG, Zero-Emoji module

import { AirspaceAntiSpam } from "./AirspaceAntiSpam.js";
import { calculateFlightReward, computeShiftGrade, getUpgradeStats } from "./PromotionMath.js";

export const STATES = {
  TOWER_HUB: "TOWER_HUB",
  MANIFEST_SCAN: "MANIFEST_SCAN",
  RUSH_HOUR_DUAL: "RUSH_HOUR_DUAL",
  COMMS_OPEN: "COMMS_OPEN",
  HOLDING_PATTERN: "HOLDING_PATTERN",
  FLIGHT_AUDIT: "FLIGHT_AUDIT"
};

export function isTrueFalseQuestion(q) {
  if (!q) return false;
  if (q.skipEvidence === true) return true;
  if (/true\s*\/?\s*false/i.test(String(q.skill || ""))) return true;
  return /which\b.*?\bis\s+(not\s+)?(true|false)\b/i.test(String(q.prompt || ""));
}

export class TowerFSM {
  constructor() {
    this.state = STATES.TOWER_HUB;
    this.antiSpam = new AirspaceAntiSpam();
    this.mission = null;
    this.upgradeStats = getUpgradeStats({});

    this.qIndex = 0;
    this.streak = 0;
    this.maxStreak = 0;
    this.xpEarned = 0;
    this.creditsEarned = 0;
    this.hubPointsEarned = 0;
    this.firstTryCount = 0;
    this.currentQuestionMistakes = 0;

    this.pingCharges = 0;
    this.filterCharges = 0;
    this.radarPingActive = false;

    this.foundSentenceIds = new Set();
    this.referenceSentenceId = null;
    this.clearedSentenceMap = new Map();
    this.flaggedSentenceIds = new Set();
    this.eliminatedOptions = new Set();
    this.flightLogs = [];
  }

  startShift(mission, upgrades = {}, now = Date.now()) {
    this.mission = mission;
    this.upgradeStats = getUpgradeStats(upgrades);
    this.antiSpam.resetShift({
      squelchDurationMs: this.upgradeStats.squelchMs,
      congestionScale: this.upgradeStats.congestionScale,
      safetyScale: this.upgradeStats.safetyScale,
      hasEmergencyStabilizer: this.upgradeStats.emergencyStabilizer
    });

    this.qIndex = 0;
    this.streak = 0;
    this.maxStreak = 0;
    this.xpEarned = 0;
    this.creditsEarned = 0;
    this.hubPointsEarned = 0;
    this.firstTryCount = 0;

    this.pingCharges = this.upgradeStats.pingCharges;
    this.filterCharges = this.upgradeStats.filterCharges;

    this.clearedSentenceMap.clear();
    this.flaggedSentenceIds.clear();
    this.flightLogs = [];

    this._enterQuestion(0, now);
    return this.getSnapshot(now);
  }

  get currentQuestion() {
    return this.mission?.questions?.[this.qIndex] || null;
  }

  _enterQuestion(idx, now = Date.now()) {
    this.qIndex = idx;
    this.currentQuestionMistakes = 0;
    this.foundSentenceIds.clear();
    this.referenceSentenceId = null;
    this.flaggedSentenceIds.clear();
    this.eliminatedOptions.clear();
    this.radarPingActive = false;
    this.antiSpam.onQuestionLoaded(now);

    const q = this.currentQuestion;
    if (isTrueFalseQuestion(q)) {
      // Explicit rule: no need to tap evidence for true/false statement questions
      this.state = STATES.COMMS_OPEN;
    } else if (q?.mode === "RUSH_HOUR_DUAL") {
      this.state = STATES.RUSH_HOUR_DUAL;
    } else {
      this.state = STATES.MANIFEST_SCAN;
    }
  }

  tapSentence(sentenceId, now = Date.now()) {
    const q = this.currentQuestion;
    if (
      !q ||
      this.state === STATES.TOWER_HUB ||
      this.state === STATES.HOLDING_PATTERN ||
      this.state === STATES.FLIGHT_AUDIT
    ) {
      return { ignored: true, snapshot: this.getSnapshot(now) };
    }

    // True/False statement questions: Comms Switch is already open; tapping acts as a free reading bookmark
    if (isTrueFalseQuestion(q)) {
      this.referenceSentenceId = this.referenceSentenceId === sentenceId ? null : sentenceId;
      return {
        referenceBookmark: true,
        sentenceId,
        snapshot: this.getSnapshot(now)
      };
    }

    if (this.state === STATES.COMMS_OPEN) {
      this.referenceSentenceId = this.referenceSentenceId === sentenceId ? null : sentenceId;
      return {
        alreadyUnlocked: true,
        sentenceId,
        snapshot: this.getSnapshot(now)
      };
    }

    if (this.antiSpam.isSquelchActive(now)) {
      return {
        squelchLocked: true,
        remainingMs: this.antiSpam.getSquelchRemainingMs(now),
        snapshot: this.getSnapshot(now)
      };
    }

    const reqIds = q.requiredSentenceIds || [];
    const gentleIds = q.gentleSentenceIds || [];

    if (reqIds.includes(sentenceId)) {
      if (this.foundSentenceIds.has(sentenceId)) {
        return {
          alreadyFound: true,
          sentenceId,
          allFound: false,
          snapshot: this.getSnapshot(now)
        };
      }
      this.foundSentenceIds.add(sentenceId);
      this.antiSpam.recordValidEvidenceTap();

      const allFound = reqIds.every((id) => this.foundSentenceIds.has(id));
      if (allFound) {
        for (const id of reqIds) {
          this.clearedSentenceMap.set(id, q.number || this.qIndex + 1);
        }
        this.state = STATES.COMMS_OPEN;
      }

      return {
        valid: true,
        sentenceId,
        allFound,
        foundCount: this.foundSentenceIds.size,
        requiredCount: reqIds.length,
        unlockNote: allFound ? q.unlockNote : "First bay manifest locked! Now tap the matching line in the other bay.",
        snapshot: this.getSnapshot(now)
      };
    }

    if (gentleIds.includes(sentenceId)) {
      return {
        valid: false,
        gentleNudge: true,
        sentenceId,
        hint: q.gentleHint || "Right log section -- look closely for the exact line that proves the answer!",
        snapshot: this.getSnapshot(now)
      };
    }

    // Wrong / irrelevant manifest tap -> Spike Airspace Congestion & trigger 2-second Radio Squelch Lockout
    this.flaggedSentenceIds.add(sentenceId);
    const penalty = this.antiSpam.recordWrongLineTap(now);
    if (penalty.holdingPatternRequired) {
      this.state = STATES.HOLDING_PATTERN;
    }

    return {
      valid: false,
      sentenceId,
      congestionSpike: penalty.congestionSpike,
      squelchMs: penalty.squelchMs,
      stabilizerUsed: penalty.stabilizerUsed,
      holdingPatternRequired: penalty.holdingPatternRequired,
      snapshot: this.getSnapshot(now)
    };
  }

  attemptClearance(optionIndex, now = Date.now()) {
    const q = this.currentQuestion;
    if (!q) return { ignored: true };

    if (this.state === STATES.HOLDING_PATTERN || this.state === STATES.TOWER_HUB || this.state === STATES.FLIGHT_AUDIT) {
      return { blocked: true, reason: "INACTIVE_STATE", snapshot: this.getSnapshot(now) };
    }

    if (this.antiSpam.isSquelchActive(now)) {
      return {
        blocked: true,
        reason: "RADIO_SQUELCH",
        remainingMs: this.antiSpam.getSquelchRemainingMs(now),
        snapshot: this.getSnapshot(now)
      };
    }

    if (this.state !== STATES.COMMS_OPEN) {
      return {
        blocked: true,
        reason: "COMMS_SWITCH_LOCKED",
        snapshot: this.getSnapshot(now)
      };
    }

    if (this.eliminatedOptions.has(optionIndex)) {
      return {
        blocked: true,
        reason: "OPTION_ALREADY_DIVERTED",
        snapshot: this.getSnapshot(now)
      };
    }

    if (optionIndex === q.correctIndex) {
      const firstTry = this.currentQuestionMistakes === 0;
      if (firstTry) this.firstTryCount += 1;
      this.streak += 1;
      if (this.streak > this.maxStreak) this.maxStreak = this.streak;

      const isRushHour = q.mode === "RUSH_HOUR_DUAL";
      const reward = calculateFlightReward({
        isRushHour,
        firstTry,
        streak: this.streak,
        rewardMult: this.upgradeStats.rewardMult
      });

      this.creditsEarned += reward.credits;
      this.xpEarned += reward.xp;
      this.hubPointsEarned += reward.hubPoints;

      this.flightLogs.push({
        qId: q.id,
        number: q.number,
        callsign: q.callsign,
        prompt: q.prompt,
        chosenAnswer: q.options[optionIndex],
        firstTry,
        isRushHour,
        explain: q.explain
      });

      const nextIndex = this.qIndex + 1;
      const completedShift = nextIndex >= (this.mission?.questions?.length || 0);
      if (completedShift) {
        this.state = STATES.FLIGHT_AUDIT;
      } else {
        this._enterQuestion(nextIndex, now);
      }

      return {
        correct: true,
        firstTry,
        isRushHourClear: isRushHour,
        completedShift,
        reward,
        explain: q.explain,
        clearanceType: q.clearanceType,
        snapshot: this.getSnapshot(now)
      };
    }

    // Wrong MC clearance -> Ship Diverted & Safety Rating drops!
    this.currentQuestionMistakes += 1;
    this.streak = 0;
    this.eliminatedOptions.add(optionIndex);
    const diversion = this.antiSpam.recordShipDiversion(now);

    if (diversion.holdingPatternRequired) {
      this.state = STATES.HOLDING_PATTERN;
    }

    return {
      correct: false,
      shipDiverted: true,
      optionIndex,
      safetyDrop: diversion.safetyDrop,
      rushed: diversion.rushed,
      stabilizerUsed: diversion.stabilizerUsed,
      holdingPatternRequired: diversion.holdingPatternRequired,
      snapshot: this.getSnapshot(now)
    };
  }

  activateRadarPing(now = Date.now()) {
    const q = this.currentQuestion;
    if (!q || this.pingCharges <= 0 || this.radarPingActive || isTrueFalseQuestion(q) || this.state === STATES.COMMS_OPEN) {
      return { ok: false, snapshot: this.getSnapshot(now) };
    }
    this.pingCharges -= 1;
    this.radarPingActive = true;
    return {
      ok: true,
      targetParagraphId: q.targetParagraphId || null,
      requiredSentenceIds: q.requiredSentenceIds || [],
      snapshot: this.getSnapshot(now)
    };
  }

  activateVectorFilter(now = Date.now()) {
    const q = this.currentQuestion;
    if (!q || this.filterCharges <= 0 || this.state !== STATES.COMMS_OPEN) {
      return { ok: false, snapshot: this.getSnapshot(now) };
    }
    const candidates = [0, 1, 2, 3].filter(
      (idx) => idx !== q.correctIndex && !this.eliminatedOptions.has(idx)
    );
    if (candidates.length === 0) {
      return { ok: false, snapshot: this.getSnapshot(now) };
    }
    this.filterCharges -= 1;
    const pick = candidates[0];
    this.eliminatedOptions.add(pick);
    return {
      ok: true,
      eliminatedIndex: pick,
      snapshot: this.getSnapshot(now)
    };
  }

  resumeFromHoldingPattern(now = Date.now()) {
    if (this.state !== STATES.HOLDING_PATTERN) {
      return { ok: false, snapshot: this.getSnapshot(now) };
    }
    this.antiSpam.stabilizeHoldingPattern();
    const q = this.currentQuestion;
    if (isTrueFalseQuestion(q)) {
      this.state = STATES.COMMS_OPEN;
    } else if (q?.mode === "RUSH_HOUR_DUAL") {
      const reqIds = q.requiredSentenceIds || [];
      this.state = reqIds.every((id) => this.foundSentenceIds.has(id)) ? STATES.COMMS_OPEN : STATES.RUSH_HOUR_DUAL;
    } else {
      const reqIds = q.requiredSentenceIds || [];
      this.state = reqIds.every((id) => this.foundSentenceIds.has(id)) ? STATES.COMMS_OPEN : STATES.MANIFEST_SCAN;
    }
    return { ok: true, snapshot: this.getSnapshot(now) };
  }

  returnToHub() {
    this.state = STATES.TOWER_HUB;
    return this.getSnapshot();
  }

  getAuditReport() {
    const totalQuestions = this.mission?.questions?.length || 11;
    const grade = computeShiftGrade({
      firstTryCount: this.firstTryCount,
      totalQuestions,
      safetyRating: this.antiSpam.safetyRating,
      airspaceCongestion: this.antiSpam.congestion,
      diversions: this.antiSpam.diversions
    });

    const gradeBonusCredits = grade === "S" ? 60 : grade === "A" ? 35 : grade === "B" ? 15 : 0;
    const gradeBonusPoints = grade === "S" ? 6 : grade === "A" ? 4 : 2;

    return {
      grade,
      totalQuestions,
      firstTryCount: this.firstTryCount,
      maxStreak: this.maxStreak,
      safetyRating: this.antiSpam.safetyRating,
      airspaceCongestion: this.antiSpam.congestion,
      wrongLineTaps: this.antiSpam.wrongLineTaps,
      diversions: this.antiSpam.diversions,
      xpEarned: this.xpEarned,
      creditsEarned: this.creditsEarned + gradeBonusCredits,
      hubPointsEarned: Math.min(45, this.hubPointsEarned + gradeBonusPoints),
      score: this.firstTryCount * 100 + this.antiSpam.safetyRating * 3 + this.maxStreak * 25,
      flightLogs: [...this.flightLogs]
    };
  }

  getSnapshot(now = Date.now()) {
    const q = this.currentQuestion;
    const reqIds = q?.requiredSentenceIds || [];
    return {
      state: this.state,
      qIndex: this.qIndex,
      totalQuestions: this.mission?.questions?.length || 0,
      question: q,
      isTrueFalse: isTrueFalseQuestion(q),
      commsUnlocked: this.state === STATES.COMMS_OPEN,
      congestion: this.antiSpam.congestion,
      safetyRating: this.antiSpam.safetyRating,
      squelchActive: this.antiSpam.isSquelchActive(now),
      squelchRemainingMs: this.antiSpam.getSquelchRemainingMs(now),
      diversions: this.antiSpam.diversions,
      streak: this.streak,
      maxStreak: this.maxStreak,
      xpEarned: this.xpEarned,
      creditsEarned: this.creditsEarned,
      pingCharges: this.pingCharges,
      filterCharges: this.filterCharges,
      radarPingActive: this.radarPingActive,
      foundSentenceIds: [...this.foundSentenceIds],
      requiredCount: reqIds.length,
      referenceSentenceId: this.referenceSentenceId,
      clearedSentenceMap: Object.fromEntries(this.clearedSentenceMap),
      flaggedSentenceIds: [...this.flaggedSentenceIds],
      eliminatedOptions: [...this.eliminatedOptions]
    };
  }
}
