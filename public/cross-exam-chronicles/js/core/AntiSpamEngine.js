// Cross-Exam Chronicles — Multi-Layer Anti-Spam & Pacing Engine

export class AntiSpamEngine {
  constructor() {
    this.questionLoadedAt = 0;
    this.consecutiveWrongTaps = 0;
    this.lastTapTime = 0;
    this.gavelEscalationLevel = 0; // 0 -> 2s, 1 -> 4s, 2+ -> 6s
    this.lockoutUntil = 0;
    this.rereadUntil = 0;
    this.hastyFlagged = false;
    this.xpHalvedForQuestion = false;
    this.wrongAttemptsOnQuestion = 0;
  }

  onQuestionStart() {
    this.questionLoadedAt = performance.now();
    this.consecutiveWrongTaps = 0;
    this.hastyFlagged = false;
    this.xpHalvedForQuestion = false;
    this.wrongAttemptsOnQuestion = 0;
    this.rereadUntil = 0;
  }

  clearGavelEscalation() {
    this.consecutiveWrongTaps = 0;
    this.gavelEscalationLevel = 0;
    this.lockoutUntil = 0;
  }

  isDocumentLocked() {
    return performance.now() < this.lockoutUntil;
  }

  getRemainingLockoutMs() {
    return Math.max(0, this.lockoutUntil - performance.now());
  }

  isRereadLocked() {
    return performance.now() < this.rereadUntil;
  }

  getRemainingRereadMs() {
    return Math.max(0, this.rereadUntil - performance.now());
  }

  checkDwellTime() {
    const elapsed = performance.now() - this.questionLoadedAt;
    if (elapsed < 1500) {
      this.hastyFlagged = true;
      return { hasty: true, elapsedMs: elapsed };
    }
    return { hasty: false, elapsedMs: elapsed };
  }

  evaluateSentenceTap(sentenceId, question, alreadyFoundIds) {
    if (this.isDocumentLocked()) {
      return { status: "locked", remainingMs: this.getRemainingLockoutMs() };
    }

    const now = performance.now();
    const dwell = this.checkDwellTime();
    const isRequired = question.requiredEvidence.includes(sentenceId);

    if (alreadyFoundIds.includes(sentenceId)) {
      return { status: "already_found" };
    }

    if (isRequired) {
      this.consecutiveWrongTaps = 0;
      const isFirstTapClean = this.wrongAttemptsOnQuestion === 0;
      return {
        status: "valid",
        hasty: dwell.hasty,
        firstTapClean: isFirstTapClean,
        elapsedMs: dwell.elapsedMs
      };
    }

    // Wrong tap!
    this.wrongAttemptsOnQuestion += 1;
    const isRapid = (now - this.lastTapTime) < 3500;
    this.lastTapTime = now;
    this.consecutiveWrongTaps = isRapid ? this.consecutiveWrongTaps + 1 : 1;

    let lockoutSeconds = 0;
    if (this.consecutiveWrongTaps >= 2) {
      const durations = [2.0, 4.0, 6.0];
      lockoutSeconds = durations[Math.min(this.gavelEscalationLevel, durations.length - 1)];
      this.gavelEscalationLevel = Math.min(this.gavelEscalationLevel + 1, 2);
      this.lockoutUntil = now + lockoutSeconds * 1000;
    }

    const trapMessage = question.traps && question.traps[sentenceId];
    return {
      status: trapMessage ? "trap" : "irrelevant",
      trapMessage: trapMessage || "That sentence doesn't prove or refute the witness's claim! Read carefully.",
      hpPenalty: 15,
      lockoutSeconds,
      hasty: dwell.hasty
    };
  }

  onWrongMcChoice() {
    this.xpHalvedForQuestion = true;
    this.rereadUntil = performance.now() + 2500;
    return {
      hpPenalty: 25,
      rereadSeconds: 2.5
    };
  }
}
