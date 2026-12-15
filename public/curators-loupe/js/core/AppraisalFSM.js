// AppraisalFSM.js - Finite State Machine for The Curator's Loupe Close-Reading RPG
// Strict Zero-SVG, Zero-Emoji module

import { CredibilityAntiSpam } from "./CredibilityAntiSpam.js";
import { calculateLotReward, computeAppraisalGrade, getUpgradeStats } from "./ForensicMath.js";

export const STATES = {
  ATELIER: "ATELIER",
  INSPECTING: "INSPECTING",
  VERDICT_UNLOCKED: "VERDICT_UNLOCKED",
  CREDIBILITY_CRISIS: "CREDIBILITY_CRISIS",
  CERTIFICATE: "CERTIFICATE"
};

export function isTrueFalseQuestion(q) {
  if (!q) return false;
  if (q.skipEvidence === true) return true;
  if (/true\s*\/?\s*false/i.test(String(q.skill || ""))) return true;
  return /which\b.*?\bis\s+(not\s+)?(true|false)\b/i.test(String(q.prompt || ""));
}

export class AppraisalFSM {
  constructor() {
    this.state = STATES.ATELIER;
    this.antiSpam = new CredibilityAntiSpam();
    this.lot = null;
    this.upgradeStats = getUpgradeStats({});

    this.qIndex = 0;
    this.streak = 0;
    this.maxStreak = 0;
    this.xpEarned = 0;
    this.creditsEarned = 0;
    this.hubPointsEarned = 0;
    this.firstTryCount = 0;

    this.uvCharges = 0;
    this.xrayCharges = 0;
    this.uvActive = false;
    this.xrayActive = false;

    this.authenticatedSentenceId = null;
    this.referenceBookmarkId = null;
    this.falseClueIds = new Set();
    this.verifiedHistoryIds = new Set();
    this.eliminatedOptions = new Set();
    this.lastSealedNote = null;
    this.questionLogs = [];
  }

  startAppraisal(lot, upgrades = {}, now = Date.now()) {
    this.lot = lot;
    this.upgradeStats = getUpgradeStats(upgrades);
    this.antiSpam.resetAppraisal({
      tapDrain: this.upgradeStats.tapDrain,
      verdictDrain: this.upgradeStats.verdictDrain,
      cooldownMs: this.upgradeStats.cooldownMs,
      affidavitShield: this.upgradeStats.affidavitShield
    });

    this.qIndex = 0;
    this.streak = 0;
    this.maxStreak = 0;
    this.xpEarned = 0;
    this.creditsEarned = 0;
    this.hubPointsEarned = 0;
    this.firstTryCount = 0;

    this.uvCharges = this.upgradeStats.uvCharges;
    this.xrayCharges = this.upgradeStats.xrayCharges;

    this.verifiedHistoryIds.clear();
    this.lastSealedNote = null;
    this.questionLogs = [];

    this._enterQuestion(0, now);
    return this.getSnapshot(now);
  }

  get currentQuestion() {
    return this.lot?.questions?.[this.qIndex] || null;
  }

  _enterQuestion(idx, now = Date.now()) {
    this.qIndex = idx;
    this.authenticatedSentenceId = null;
    this.referenceBookmarkId = null;
    this.falseClueIds.clear();
    this.eliminatedOptions.clear();
    this.uvActive = false;
    this.xrayActive = false;
    this.antiSpam.onQuestionLoaded(now);

    const q = this.currentQuestion;
    if (isTrueFalseQuestion(q)) {
      this.state = STATES.VERDICT_UNLOCKED;
    } else {
      this.state = STATES.INSPECTING;
    }
  }

  activateUvFilter(now = Date.now()) {
    if (this.state !== STATES.INSPECTING && this.state !== STATES.VERDICT_UNLOCKED) {
      return { ok: false, reason: "Not inspecting a folio." };
    }
    if (this.uvActive) {
      return { ok: false, alreadyActive: true, snapshot: this.getSnapshot(now) };
    }
    if (this.uvCharges <= 0) {
      return { ok: false, reason: "No UV Light charges remaining." };
    }
    this.uvCharges -= 1;
    this.uvActive = true;
    return {
      ok: true,
      uvCharges: this.uvCharges,
      uvDeep: this.upgradeStats.uvDeep,
      snapshot: this.getSnapshot(now)
    };
  }

  activateXrayOverlay(now = Date.now()) {
    if (this.state !== STATES.INSPECTING && this.state !== STATES.VERDICT_UNLOCKED) {
      return { ok: false, reason: "Not inspecting a folio." };
    }
    if (this.xrayActive) {
      return { ok: false, alreadyActive: true, snapshot: this.getSnapshot(now) };
    }
    if (this.xrayCharges <= 0) {
      return { ok: false, reason: "No X-Ray Overlay charges remaining." };
    }
    this.xrayCharges -= 1;
    this.xrayActive = true;
    return {
      ok: true,
      xrayCharges: this.xrayCharges,
      xrayDeep: this.upgradeStats.xrayDeep,
      snapshot: this.getSnapshot(now)
    };
  }

  tapSentence(sentenceId, now = Date.now()) {
    const q = this.currentQuestion;
    if (!q) return { ignored: true };

    if (this.state === STATES.CREDIBILITY_CRISIS || this.state === STATES.CERTIFICATE || this.state === STATES.ATELIER) {
      return { ignored: true };
    }

    if (this.antiSpam.isCooldownActive(now)) {
      return {
        cooldownLocked: true,
        remainingMs: this.antiSpam.getRemainingCooldownMs(now),
        snapshot: this.getSnapshot(now)
      };
    }

    // When verdicts are already unlocked (including True/False Q9-Q10), tapping acts as a harmless reference bookmark
    if (this.state === STATES.VERDICT_UNLOCKED) {
      this.referenceBookmarkId = this.referenceBookmarkId === sentenceId ? null : sentenceId;
      return {
        referenceBookmark: true,
        sentenceId: this.referenceBookmarkId,
        snapshot: this.getSnapshot(now)
      };
    }

    const validList = Array.isArray(q.validEvidenceIds) ? q.validEvidenceIds : [];
    if (validList.includes(sentenceId)) {
      this.authenticatedSentenceId = sentenceId;
      this.verifiedHistoryIds.add(sentenceId);
      this.state = STATES.VERDICT_UNLOCKED;
      return {
        valid: true,
        unlocked: true,
        sentenceId,
        snapshot: this.getSnapshot(now)
      };
    }

    // Misidentified clue -> deduct Credibility and trigger 2.5s "Recalibrating Magnifier" cooldown
    this.falseClueIds.add(sentenceId);
    this.streak = 0;
    const penalty = this.antiSpam.recordWrongClueTap(now);
    if (penalty.depleted) {
      this.state = STATES.CREDIBILITY_CRISIS;
    }

    return {
      valid: false,
      sentenceId,
      credibilityDrain: penalty.credibilityDrain,
      cooldownMs: penalty.cooldownMs,
      shieldSaved: penalty.shieldSaved,
      crisis: this.state === STATES.CREDIBILITY_CRISIS,
      snapshot: this.getSnapshot(now)
    };
  }

  attemptVerdict(optionIndex, now = Date.now()) {
    const q = this.currentQuestion;
    if (!q) return { ignored: true };

    if (this.state === STATES.INSPECTING) {
      return {
        blocked: true,
        reason: "Velvet Display Lock is latched! Tap the supporting clue in the manuscript first.",
        snapshot: this.getSnapshot(now)
      };
    }

    if (this.state !== STATES.VERDICT_UNLOCKED) {
      return { ignored: true };
    }

    if (this.antiSpam.isCooldownActive(now)) {
      return {
        cooldownLocked: true,
        remainingMs: this.antiSpam.getRemainingCooldownMs(now),
        snapshot: this.getSnapshot(now)
      };
    }

    if (this.eliminatedOptions.has(optionIndex)) {
      return { ignored: true };
    }

    const directTf = isTrueFalseQuestion(q);
    const isCorrect = optionIndex === q.correctIndex;

    if (isCorrect) {
      const firstTry = this.antiSpam.wrongVerdictCountThisQ === 0;
      if (firstTry) {
        this.firstTryCount += 1;
      }
      this.streak += 1;
      if (this.streak > this.maxStreak) {
        this.maxStreak = this.streak;
      }

      const reward = calculateLotReward({
        streak: this.streak,
        isDirectTrueFalse: directTf,
        wrongTapCount: this.antiSpam.wrongTapCountThisQ,
        wrongVerdictCount: this.antiSpam.wrongVerdictCountThisQ,
        rewardMult: this.upgradeStats.rewardMult
      });

      this.creditsEarned += reward.credits;
      this.xpEarned += reward.xp;
      this.hubPointsEarned += reward.hubPoints;
      if (reward.credibilityHeal > 0) {
        this.antiSpam.restoreCredibility(reward.credibilityHeal);
      }

      const sealedEntry = {
        qNum: q.number || this.qIndex + 1,
        lotTag: q.lotTag || `PLATE ${this.qIndex + 1}`,
        skill: q.skill || "Close Reading",
        prompt: q.prompt,
        chosenAnswer: q.options[optionIndex],
        firstTry,
        directTf,
        wrongTaps: this.antiSpam.wrongTapCountThisQ,
        credits: reward.credits,
        explanation: q.explanation || ""
      };
      this.questionLogs.push(sealedEntry);
      this.lastSealedNote = sealedEntry;

      const isFinal = this.qIndex >= this.lot.questions.length - 1;
      if (isFinal) {
        this.state = STATES.CERTIFICATE;
      } else {
        this._enterQuestion(this.qIndex + 1, now);
      }

      return {
        correct: true,
        reward,
        explanation: q.explanation || "",
        completedAppraisal: isFinal,
        snapshot: this.getSnapshot(now)
      };
    }

    // Wrong verdict option selected
    this.eliminatedOptions.add(optionIndex);
    this.streak = 0;
    const penalty = this.antiSpam.recordWrongVerdict();
    if (penalty.depleted) {
      this.state = STATES.CREDIBILITY_CRISIS;
    }

    return {
      correct: false,
      optionIndex,
      credibilityDrain: penalty.credibilityDrain,
      shieldSaved: penalty.shieldSaved,
      crisis: this.state === STATES.CREDIBILITY_CRISIS,
      snapshot: this.getSnapshot(now)
    };
  }

  resumeFromCrisis(now = Date.now()) {
    if (this.state !== STATES.CREDIBILITY_CRISIS) {
      return this.getSnapshot(now);
    }
    this.antiSpam.emergencyAffidavitRestore();
    const q = this.currentQuestion;
    if (isTrueFalseQuestion(q) || this.authenticatedSentenceId) {
      this.state = STATES.VERDICT_UNLOCKED;
    } else {
      this.state = STATES.INSPECTING;
    }
    return this.getSnapshot(now);
  }

  returnToAtelier(now = Date.now()) {
    this.state = STATES.ATELIER;
    return this.getSnapshot(now);
  }

  getCertificateReport() {
    const totalQuestions = this.lot?.questions?.length || 10;
    const grade = computeAppraisalGrade({
      firstTryCount: this.firstTryCount,
      totalQuestions,
      credibilityRemaining: this.antiSpam.credibility,
      totalWrongTaps: this.antiSpam.totalWrongTaps
    });

    const bonusCredits = grade === "S" ? 45 : grade === "A" ? 25 : 10;
    const totalCredits = this.creditsEarned + bonusCredits;
    const totalXp = this.xpEarned + (grade === "S" ? 60 : 30);
    const totalHubPoints = Math.min(40, this.hubPointsEarned + (grade === "S" ? 8 : 4));

    return {
      lotId: this.lot?.id || "lot-407-luca-robot",
      lotTitle: this.lot?.title || "Luca the Robot",
      grade,
      firstTryCount: this.firstTryCount,
      totalQuestions,
      credibilityRemaining: this.antiSpam.credibility,
      maxStreak: this.maxStreak,
      totalWrongTaps: this.antiSpam.totalWrongTaps,
      creditsEarned: totalCredits,
      xpEarned: totalXp,
      hubPointsEarned: totalHubPoints,
      logs: [...this.questionLogs]
    };
  }

  getSnapshot(now = Date.now()) {
    const q = this.currentQuestion;
    const directTf = isTrueFalseQuestion(q);
    return {
      state: this.state,
      qIndex: this.qIndex,
      totalQuestions: this.lot?.questions?.length || 10,
      question: q,
      isDirectTrueFalse: directTf,
      credibility: this.antiSpam.credibility,
      cooldownActive: this.antiSpam.isCooldownActive(now),
      cooldownRemainingMs: this.antiSpam.getRemainingCooldownMs(now),
      streak: this.streak,
      maxStreak: this.maxStreak,
      creditsEarned: this.creditsEarned,
      xpEarned: this.xpEarned,
      uvCharges: this.uvCharges,
      xrayCharges: this.xrayCharges,
      uvActive: this.uvActive,
      xrayActive: this.xrayActive,
      uvDeep: this.upgradeStats.uvDeep,
      xrayDeep: this.upgradeStats.xrayDeep,
      authenticatedSentenceId: this.authenticatedSentenceId,
      referenceBookmarkId: this.referenceBookmarkId,
      falseClueIds: [...this.falseClueIds],
      verifiedHistoryIds: [...this.verifiedHistoryIds],
      eliminatedOptions: [...this.eliminatedOptions],
      lastSealedNote: this.lastSealedNote
    };
  }
}
