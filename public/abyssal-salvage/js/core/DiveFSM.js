// DiveFSM.js - Finite State Machine for Abyssal Salvage Close-Reading RPG
// Strict Zero-SVG, Zero-Emoji module

import { OxygenAntiSpam } from "./OxygenAntiSpam.js";
import { calculateStageReward, computeDiveGrade, getUpgradeStats } from "./SubmersibleMath.js";

export const STATES = {
  DRYDOCK: "DRYDOCK",
  LOG_SCAN: "LOG_SCAN",
  LEVIATHAN_DUAL: "LEVIATHAN_DUAL",
  LOCKS_OPEN: "LOCKS_OPEN",
  EMERGENCY_SURFACE: "EMERGENCY_SURFACE",
  SALVAGE_AUDIT: "SALVAGE_AUDIT"
};

export function isTrueFalseQuestion(q) {
  if (!q) return false;
  if (q.skipEvidence === true) return true;
  if (/true\s*\/?\s*false/i.test(String(q.skill || ""))) return true;
  return /which\b.*?\bis\s+(not\s+)?(true|false)\b/i.test(String(q.prompt || ""));
}

export class DiveFSM {
  constructor() {
    this.state = STATES.DRYDOCK;
    this.antiSpam = new OxygenAntiSpam();
    this.dive = null;
    this.upgradeStats = getUpgradeStats({});
    this.qIndex = 0;
    this.streak = 0;
    this.maxStreak = 0;
    this.xpEarned = 0;
    this.creditsEarned = 0;
    this.coinsEarned = 0;
    this.firstTryMcCount = 0;

    this.spotlightCharges = 0;
    this.filterCharges = 0;
    this.spotlightActive = false;

    this.foundSentenceIds = new Set();
    this.referenceSentenceId = null;
    this.clearedSentenceMap = new Map();
    this.trappedSentenceIds = new Set();
    this.eliminatedOptions = new Set();
    this.questionLogs = [];
  }

  startDive(dive, upgrades = {}) {
    this.dive = dive;
    this.upgradeStats = getUpgradeStats(upgrades);
    this.antiSpam.resetDive({
      hasEmergencyBubble: this.upgradeStats.emergencyBubble,
      damageScale: this.upgradeStats.damageScale,
      staticDurationMs: this.upgradeStats.staticMs
    });

    this.qIndex = 0;
    this.streak = 0;
    this.maxStreak = 0;
    this.xpEarned = 0;
    this.creditsEarned = 0;
    this.coinsEarned = 0;
    this.firstTryMcCount = 0;

    this.spotlightCharges = this.upgradeStats.spotlightCharges;
    this.filterCharges = this.upgradeStats.filterCharges;

    this.clearedSentenceMap.clear();
    this.trappedSentenceIds.clear();
    this.questionLogs = [];
    this._enterQuestion(0);
    return this.getSnapshot();
  }

  get currentQuestion() {
    return this.dive?.questions?.[this.qIndex] || null;
  }

  _enterQuestion(idx, now) {
    this.qIndex = idx;
    this.foundSentenceIds.clear();
    this.referenceSentenceId = null;
    this.trappedSentenceIds.clear();
    this.eliminatedOptions.clear();
    this.spotlightActive = false;
    this.antiSpam.onQuestionLoaded(now);

    const q = this.currentQuestion;
    if (isTrueFalseQuestion(q)) {
      // Explicit rule: no need to tap evidence for true/false statement questions
      this.state = STATES.LOCKS_OPEN;
    } else if (q?.mode === "LEVIATHAN_DUAL") {
      this.state = STATES.LEVIATHAN_DUAL;
    } else {
      this.state = STATES.LOG_SCAN;
    }
  }

  tapSentence(sentenceId, now) {
    const q = this.currentQuestion;
    if (!q || this.state === STATES.DRYDOCK || this.state === STATES.EMERGENCY_SURFACE || this.state === STATES.SALVAGE_AUDIT) {
      return { ignored: true };
    }

    // True/False statement questions: brass locks are already open; tapping a line acts as a free reading bookmark
    if (isTrueFalseQuestion(q)) {
      this.referenceSentenceId = this.referenceSentenceId === sentenceId ? null : sentenceId;
      return {
        referenceBookmark: true,
        sentenceId,
        snapshot: this.getSnapshot(now)
      };
    }

    if (this.state === STATES.LOCKS_OPEN) {
      return { alreadyUnlocked: true, snapshot: this.getSnapshot(now) };
    }

    if (this.antiSpam.isStaticActive(now)) {
      return {
        staticLocked: true,
        remainingMs: this.antiSpam.getStaticRemainingMs(now),
        snapshot: this.getSnapshot(now)
      };
    }

    const dwell = this.antiSpam.checkDwellTime(now);
    const reqIds = q.requiredSentenceIds || [];

    if (reqIds.includes(sentenceId)) {
      if (this.foundSentenceIds.has(sentenceId)) {
        return { alreadyFound: true, sentenceId, snapshot: this.getSnapshot(now) };
      }
      this.foundSentenceIds.add(sentenceId);
      this.antiSpam.recordValidEvidenceTap();
      const allFound = reqIds.every((id) => this.foundSentenceIds.has(id));
      if (allFound) {
        for (const id of reqIds) {
          this.clearedSentenceMap.set(id, q.number || this.qIndex + 1);
        }
        this.state = STATES.LOCKS_OPEN;
      }
      return {
        valid: true,
        sentenceId,
        allFound,
        hasty: dwell.hasty,
        foundCount: this.foundSentenceIds.size,
        requiredCount: reqIds.length,
        snapshot: this.getSnapshot(now)
      };
    }

    // Gentle pronoun echo check (e.g., Q2 tapping s4 containing 'They')
    const gentleHint = q.gentleEchoIds?.[sentenceId];
    if (gentleHint) {
      const echo = this.antiSpam.recordGentleEchoTap();
      return {
        valid: false,
        gentleEcho: true,
        sentenceId,
        hint: gentleHint,
        batDrain: echo.batDrain,
        snapshot: this.getSnapshot(now)
      };
    }

    // Irrelevant sentence or Red Herring -> drains Oxygen/Battery & triggers 2s Sonar Interference Static
    const redHerringHint = q.redHerrings?.[sentenceId] || null;
    this.trappedSentenceIds.add(sentenceId);
    this.streak = 0;
    const penalty = this.antiSpam.recordIrrelevantTap(now);
    if (penalty.surfaced) {
      this.state = STATES.EMERGENCY_SURFACE;
    }

    return {
      valid: false,
      sentenceId,
      redHerringHint,
      o2Drain: penalty.o2Drain,
      batDrain: penalty.batDrain,
      staticMs: penalty.staticMs,
      bubbleSaved: penalty.bubbleSaved,
      surfaced: this.state === STATES.EMERGENCY_SURFACE,
      snapshot: this.getSnapshot(now)
    };
  }

  attemptOption(optionIndex, now) {
    const q = this.currentQuestion;
    if (!q || this.state === STATES.DRYDOCK || this.state === STATES.EMERGENCY_SURFACE || this.state === STATES.SALVAGE_AUDIT) {
      return { ignored: true };
    }

    const directTf = isTrueFalseQuestion(q);
    if (this.state !== STATES.LOCKS_OPEN && !directTf) {
      const rattle = this.antiSpam.recordLockedOptionClick();
      if (rattle.surfaced) {
        this.state = STATES.EMERGENCY_SURFACE;
      }
      return {
        blocked: true,
        rattle,
        bubbleSaved: rattle.bubbleSaved,
        surfaced: this.state === STATES.EMERGENCY_SURFACE,
        snapshot: this.getSnapshot(now)
      };
    }

    if (this.antiSpam.isReReadGated(now)) {
      return { reReadGated: true, snapshot: this.getSnapshot(now) };
    }

    if (this.eliminatedOptions.has(optionIndex)) {
      return { ignored: true };
    }

    const isCorrect = optionIndex === q.correctIndex;
    if (isCorrect) {
      if (this.antiSpam.wrongMcCountThisQ === 0) {
        this.firstTryMcCount += 1;
      }
      this.streak = this.antiSpam.hastyFlagged ? 1 : this.streak + 1;
      if (this.streak > this.maxStreak) this.maxStreak = this.streak;

      const reward = calculateStageReward({
        streak: this.streak,
        isBoss: Boolean(q.isBoss || q.mode === "LEVIATHAN_DUAL"),
        isDirectTrueFalse: directTf,
        wrongTapCount: this.antiSpam.wrongTapCountThisQ,
        wrongMcCount: this.antiSpam.wrongMcCountThisQ,
        hasty: this.antiSpam.hastyFlagged,
        rewardMult: this.upgradeStats.rewardMult
      });

      this.creditsEarned += reward.credits;
      this.xpEarned += reward.xp;
      this.coinsEarned += reward.coins;
      this.antiSpam.restoreReserves(reward.o2Heal, reward.batHeal);

      this.questionLogs.push({
        qNum: q.number || this.qIndex + 1,
        depthMeters: q.depthMeters || 400,
        skill: q.skill || "Close Reading",
        firstTryMc: this.antiSpam.wrongMcCountThisQ === 0,
        wrongTaps: this.antiSpam.wrongTapCountThisQ,
        credits: reward.credits,
        explanation: q.explanation || ""
      });

      const isFinal = this.qIndex >= this.dive.questions.length - 1;
      if (isFinal) {
        this.state = STATES.SALVAGE_AUDIT;
      } else {
        this._enterQuestion(this.qIndex + 1, now);
      }

      return {
        correct: true,
        isBossClear: Boolean(q.isBoss || q.mode === "LEVIATHAN_DUAL"),
        reward,
        explanation: q.explanation || "",
        completedDive: isFinal,
        snapshot: this.getSnapshot(now)
      };
    }

    // Wrong option selected while locks open
    this.eliminatedOptions.add(optionIndex);
    this.streak = 0;
    const penalty = this.antiSpam.recordWrongMcChoice(now);
    if (penalty.surfaced) {
      this.state = STATES.EMERGENCY_SURFACE;
    }

    return {
      correct: false,
      optionIndex,
      o2Drain: penalty.o2Drain,
      batDrain: penalty.batDrain,
      reReadMs: penalty.reReadMs,
      bubbleSaved: penalty.bubbleSaved,
      surfaced: this.state === STATES.EMERGENCY_SURFACE,
      snapshot: this.getSnapshot(now)
    };
  }

  useTool(toolId, now) {
    const q = this.currentQuestion;
    if (!q || this.state === STATES.EMERGENCY_SURFACE || this.state === STATES.SALVAGE_AUDIT || this.state === STATES.DRYDOCK) {
      return { ok: false };
    }

    if (toolId === "spotlight") {
      if (this.spotlightActive || isTrueFalseQuestion(q)) return { ok: false, reason: "Spotlight not needed here." };
      if (this.spotlightCharges > 0) {
        this.spotlightCharges -= 1;
      } else if (!this.antiSpam.spendBattery(22)) {
        return { ok: false, reason: "Need 22% Battery or Floodlight Array upgrade." };
      }
      this.spotlightActive = true;
      return { ok: true, toolId, snapshot: this.getSnapshot(now) };
    }

    if (toolId === "filter") {
      const candidates = q.options
        .map((_, idx) => idx)
        .filter((idx) => idx !== q.correctIndex && !this.eliminatedOptions.has(idx));
      if (candidates.length <= 1) return { ok: false, reason: "No decoys left to filter." };
      if (this.filterCharges > 0) {
        this.filterCharges -= 1;
      } else if (!this.antiSpam.spendBattery(24)) {
        return { ok: false, reason: "Need 24% Battery or Sonar Array upgrade." };
      }
      this.eliminatedOptions.add(candidates[0]);
      return { ok: true, toolId, eliminatedIndex: candidates[0], snapshot: this.getSnapshot(now) };
    }

    if (toolId === "o2_scrub") {
      if (this.antiSpam.oxygen >= 95) return { ok: false, reason: "Oxygen tanks already full." };
      if (!this.antiSpam.spendBattery(20)) return { ok: false, reason: "Need 20% Battery for O2 Scrubber." };
      this.antiSpam.restoreReserves(20, 0);
      return { ok: true, toolId, snapshot: this.getSnapshot(now) };
    }

    return { ok: false };
  }

  retryCheckpoint(now) {
    if (!this.dive) return null;
    this.antiSpam.recoverFromEmergencySurface();
    const q = this.currentQuestion;
    if (isTrueFalseQuestion(q)) {
      this.state = STATES.LOCKS_OPEN;
    } else if (this.foundSentenceIds.size > 0 && (q.requiredSentenceIds || []).every((id) => this.foundSentenceIds.has(id))) {
      this.state = STATES.LOCKS_OPEN;
    } else if (q?.mode === "LEVIATHAN_DUAL") {
      this.state = STATES.LEVIATHAN_DUAL;
    } else {
      this.state = STATES.LOG_SCAN;
    }
    return this.getSnapshot(now);
  }

  getAuditReport() {
    const totalQuestions = this.dive?.questions?.length || 11;
    const grade = computeDiveGrade({
      firstTryMcCount: this.firstTryMcCount,
      totalQuestions,
      totalWrongTaps: this.antiSpam.totalWrongTaps,
      surfaceCount: this.antiSpam.emergencySurfaceCount
    });
    const gradeBonusCoins = grade === "S" ? 12 : grade === "A" ? 8 : grade === "B" ? 4 : 0;
    const totalCoins = Math.max(10, Math.min(60, this.coinsEarned + gradeBonusCoins));

    return {
      diveId: this.dive?.id || "dive_01_zoo_capsule",
      diveTitle: this.dive?.title || "Let's Clean Up the Zoo!",
      maxDepthMeters: this.dive?.maxDepthMeters || 3800,
      grade,
      xpEarned: this.xpEarned,
      creditsEarned: this.creditsEarned,
      coinsEarned: totalCoins,
      firstTryMcCount: this.firstTryMcCount,
      totalQuestions,
      totalWrongTaps: this.antiSpam.totalWrongTaps,
      maxStreak: this.maxStreak,
      oxygenRemaining: this.antiSpam.oxygen,
      batteryRemaining: this.antiSpam.battery,
      questionLogs: [...this.questionLogs]
    };
  }

  getSnapshot(now) {
    const q = this.currentQuestion;
    return {
      state: this.state,
      dive: this.dive,
      question: q,
      qIndex: this.qIndex,
      totalQuestions: this.dive?.questions?.length || 0,
      depthMeters: q?.depthMeters || this.dive?.startDepthMeters || 400,
      zoneName: q?.zoneName || "TRENCH DESCENT",
      isDirectTrueFalse: isTrueFalseQuestion(q),
      isBoss: Boolean(q?.isBoss || q?.mode === "LEVIATHAN_DUAL"),
      oxygen: this.antiSpam.oxygen,
      battery: this.antiSpam.battery,
      staticActive: this.antiSpam.isStaticActive(now),
      staticRemainingMs: this.antiSpam.getStaticRemainingMs(now),
      streak: this.streak,
      xpEarned: this.xpEarned,
      creditsEarned: this.creditsEarned,
      spotlightCharges: this.spotlightCharges,
      filterCharges: this.filterCharges,
      spotlightActive: this.spotlightActive,
      upgradeStats: this.upgradeStats,
      foundSentenceIds: [...this.foundSentenceIds],
      referenceSentenceId: this.referenceSentenceId,
      clearedSentenceMap: new Map(this.clearedSentenceMap),
      trappedSentenceIds: new Set(this.trappedSentenceIds),
      eliminatedOptions: new Set(this.eliminatedOptions)
    };
  }
}
