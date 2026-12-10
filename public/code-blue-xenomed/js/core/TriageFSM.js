// TriageFSM.js — Finite State Machine for Code Blue: Xenomed
import { VitalsAntiSpam } from "./VitalsAntiSpam.js";
import { SPECIALTIES, calculateQuestionReward, computeGrade } from "./ClinicalMath.js";

export const STATES = {
  SHIFT_SELECT: "SHIFT_SELECT",
  CHART_SCAN: "CHART_SCAN",
  OUTBREAK_DUAL: "OUTBREAK_DUAL",
  DECK_UNLATCHED: "DECK_UNLATCHED",
  CODE_BLUE: "CODE_BLUE",
  POST_OP_AUDIT: "POST_OP_AUDIT"
};

export function isTrueFalseQuestion(q) {
  if (!q) return false;
  if (String(q.skill || "").toLowerCase() === "true_false") return true;
  if (/true\s*(or|\/)\s*false/i.test(String(q.partLabel || q.part || ""))) return true;
  return /which\b.*\b(statement|statements)\b.*\bis\s+(true|false)\b/i.test(String(q.prompt || ""));
}

export class TriageFSM {
  constructor() {
    this.state = STATES.SHIFT_SELECT;
    this.antiSpam = new VitalsAntiSpam();
    this.ward = null;
    this.specialtyId = "surgeon";
    this.qIndex = 0;
    this.charges = 0;
    this.streak = 0;
    this.maxStreak = 0;
    this.xpEarned = 0;
    this.coinsEarned = 0;
    this.foundSentenceIds = new Set();
    this.clearedSentenceMap = new Map(); // sentenceId -> questionNum
    this.trappedSentenceIds = new Set();
    this.eliminatedOptions = new Set();
    this.selectedMultiOptions = new Set();
    this.dimIrrelevantActive = false;
    this.miracleFlowActive = false;
    this.hastyCount = 0;
    this.skillStats = {}; // skill -> { correct, total }
    this.questionLogs = [];
    this.hasDefibGear = false;
  }

  startShift(ward, specialtyId, { hasDefibGear = false } = {}) {
    this.ward = ward;
    this.specialtyId = specialtyId || "surgeon";
    this.hasDefibGear = hasDefibGear;
    this.antiSpam.resetShift();
    this.qIndex = 0;
    this.charges = SPECIALTIES[this.specialtyId]?.startingCharges || 0;
    this.streak = 0;
    this.maxStreak = 0;
    this.xpEarned = 0;
    this.coinsEarned = 0;
    this.clearedSentenceMap.clear();
    this.trappedSentenceIds.clear();
    this.hastyCount = 0;
    this.skillStats = {};
    this.questionLogs = [];
    this._enterQuestion(0);
    return this.getSnapshot();
  }

  get currentQuestion() {
    return this.ward?.questions?.[this.qIndex] || null;
  }

  _enterQuestion(idx) {
    this.qIndex = idx;
    this.foundSentenceIds.clear();
    this.eliminatedOptions.clear();
    this.selectedMultiOptions.clear();
    this.dimIrrelevantActive = false;
    this.miracleFlowActive = false;
    this.antiSpam.onQuestionLoaded();
    const q = this.currentQuestion;
    this.state = q?.mode === "OUTBREAK_DUAL" ? STATES.OUTBREAK_DUAL : STATES.CHART_SCAN;
  }

  tapSentence(sentenceId) {
    const q = this.currentQuestion;
    if (!q || (this.state !== STATES.CHART_SCAN && this.state !== STATES.OUTBREAK_DUAL)) {
      return { ignored: true };
    }
    if (this.antiSpam.isChartLocked()) {
      return { locked: true, remainingMs: this.antiSpam.getLockoutRemainingMs() };
    }

    const dwell = this.antiSpam.checkDwellTime();
    if (dwell.hasty) this.hastyCount += 1;

    const reqIds = q.requiredSentenceIds || [];
    if (reqIds.includes(sentenceId)) {
      if (this.foundSentenceIds.has(sentenceId)) {
        return { alreadyFound: true, sentenceId };
      }
      this.foundSentenceIds.add(sentenceId);
      const validMeta = this.antiSpam.recordValidSentenceTap();
      const allFound = reqIds.every((id) => this.foundSentenceIds.has(id));

      let chargeAwarded = false;
      if (allFound) {
        if (validMeta.firstTap && !validMeta.hasty && this.charges < 4) {
          this.charges += 1;
          chargeAwarded = true;
        }
        for (const id of reqIds) {
          this.clearedSentenceMap.set(id, this.qIndex + 1);
        }
        this.state = STATES.DECK_UNLATCHED;
      }

      return {
        valid: true,
        sentenceId,
        allFound,
        chargeAwarded,
        hasty: dwell.hasty,
        miracleAutoSolve: allFound && this.miracleFlowActive,
        snapshot: this.getSnapshot()
      };
    }

    // Wrong sentence or Red Herring trap
    const trapHint = q.redHerrings?.[sentenceId] || null;
    if (trapHint) this.trappedSentenceIds.add(sentenceId);
    const res = this.antiSpam.recordWrongSentenceTap(Boolean(trapHint));
    this.streak = 0;
    let defibSaved = false;
    if (res.flatline) {
      if (this.hasDefibGear && this.antiSpam.triggerDefibSave()) {
        defibSaved = true;
      } else {
        this.state = STATES.CODE_BLUE;
      }
    }
    return {
      valid: false,
      sentenceId,
      redHerringHint: trapHint,
      damage: res.damage,
      lockoutMs: res.lockoutMs,
      defibSaved,
      flatline: this.state === STATES.CODE_BLUE,
      snapshot: this.getSnapshot()
    };
  }

  attemptMcChoice(optionIndex) {
    const q = this.currentQuestion;
    if (!q) return { ignored: true };

    if (this.state !== STATES.DECK_UNLATCHED && !isTrueFalseQuestion(q)) {
      const rattle = this.antiSpam.recordLockedMcAttempt();
      let defibSaved = false;
      if (rattle.flatline) {
        if (this.hasDefibGear && this.antiSpam.triggerDefibSave()) {
          defibSaved = true;
        } else {
          this.state = STATES.CODE_BLUE;
        }
      }
      return {
        blocked: true,
        rattle,
        defibSaved,
        flatline: this.state === STATES.CODE_BLUE,
        snapshot: this.getSnapshot()
      };
    }

    if (this.antiSpam.isReReadGated()) {
      return { reReadGated: true };
    }
    if (this.eliminatedOptions.has(optionIndex)) {
      return { ignored: true };
    }

    // Multi-select question support (e.g., Q3: Choose A and D)
    if (Array.isArray(q.correctIndices)) {
      if (this.selectedMultiOptions.has(optionIndex)) {
        this.selectedMultiOptions.delete(optionIndex);
      } else {
        this.selectedMultiOptions.add(optionIndex);
      }
      return { multiToggle: true, selected: [...this.selectedMultiOptions], snapshot: this.getSnapshot() };
    }

    return this._evaluateSubmission([optionIndex]);
  }

  submitMultiSelection() {
    const q = this.currentQuestion;
    if (!q || !Array.isArray(q.correctIndices) || this.state !== STATES.DECK_UNLATCHED) {
      return { ignored: true };
    }
    if (this.antiSpam.isReReadGated()) return { reReadGated: true };
    return this._evaluateSubmission([...this.selectedMultiOptions]);
  }

  autoSolveMiracle() {
    const q = this.currentQuestion;
    const canAnswer = this.state === STATES.DECK_UNLATCHED || isTrueFalseQuestion(q);
    if (!q || !canAnswer) return { ignored: true };
    const ans = Array.isArray(q.correctIndices) ? q.correctIndices : [q.correctIndex];
    return this._evaluateSubmission(ans, true);
  }

  _evaluateSubmission(chosenIndices, isMiracle = false) {
    const q = this.currentQuestion;
    const expected = (Array.isArray(q.correctIndices) ? q.correctIndices : [q.correctIndex]).slice().sort();
    const chosen = chosenIndices.slice().sort();
    const isCorrect = expected.length === chosen.length && expected.every((v, i) => v === chosen[i]);

    const skillKey = q.skill || "Literal Recall";
    if (!this.skillStats[skillKey]) this.skillStats[skillKey] = { correct: 0, total: 0 };

    if (isCorrect) {
      this.skillStats[skillKey].total += 1;
      if (this.antiSpam.wrongMcCountThisQ === 0) this.skillStats[skillKey].correct += 1;
      this.streak = this.antiSpam.hastyFlagged ? 0 : this.streak + 1;
      if (this.streak > this.maxStreak) this.maxStreak = this.streak;

      const reward = calculateQuestionReward({
        specialtyId: this.specialtyId,
        streak: this.streak,
        isBoss: q.mode === "OUTBREAK_DUAL",
        isExposure: Boolean(q.isExposure),
        wrongMcCount: this.antiSpam.wrongMcCountThisQ,
        hastyFlagged: this.antiSpam.hastyFlagged,
        miracleActive: isMiracle || this.miracleFlowActive
      });

      this.xpEarned += reward.xp;
      this.coinsEarned += reward.coins;
      this.antiSpam.heal(reward.heal);
      this.questionLogs.push({
        qNum: this.qIndex + 1,
        skill: skillKey,
        firstTryMc: this.antiSpam.wrongMcCountThisQ === 0,
        wrongTaps: this.antiSpam.wrongTapCountThisQ,
        xp: reward.xp,
        explanation: q.explanation || ""
      });

      const isFinal = this.qIndex >= this.ward.questions.length - 1;
      if (isFinal) {
        this.state = STATES.POST_OP_AUDIT;
      } else {
        this._enterQuestion(this.qIndex + 1);
      }
      return {
        correct: true,
        reward,
        explanation: q.explanation || "",
        completedWard: isFinal,
        snapshot: this.getSnapshot()
      };
    }

    // Incorrect MC choice
    for (const idx of chosen) {
      if (!expected.includes(idx)) this.eliminatedOptions.add(idx);
    }
    this.selectedMultiOptions.clear();
    this.streak = 0;
    const res = this.antiSpam.recordWrongMcChoice();
    let defibSaved = false;
    if (res.flatline) {
      if (this.hasDefibGear && this.antiSpam.triggerDefibSave()) {
        defibSaved = true;
      } else {
        this.state = STATES.CODE_BLUE;
      }
    }
    return {
      correct: false,
      damage: res.damage,
      reReadMs: res.reReadMs,
      defibSaved,
      flatline: this.state === STATES.CODE_BLUE,
      snapshot: this.getSnapshot()
    };
  }

  useSkill(skillId) {
    const q = this.currentQuestion;
    if (!q || this.state === STATES.CODE_BLUE || this.state === STATES.POST_OP_AUDIT) {
      return { ok: false };
    }
    if (skillId === "stat_labs" && this.charges >= 1) {
      this.charges -= 1;
      this.dimIrrelevantActive = true;
      return { ok: true, skillId, snapshot: this.getSnapshot() };
    }
    if (skillId === "rule_out" && this.charges >= 2) {
      const expected = new Set(Array.isArray(q.correctIndices) ? q.correctIndices : [q.correctIndex]);
      const candidates = q.options
        .map((_, idx) => idx)
        .filter((idx) => !expected.has(idx) && !this.eliminatedOptions.has(idx));
      if (candidates.length === 0) return { ok: false, reason: "No remaining wrong options to rule out." };
      this.charges -= 2;
      for (const idx of candidates.slice(0, 2)) this.eliminatedOptions.add(idx);
      return { ok: true, skillId, eliminated: candidates.slice(0, 2), snapshot: this.getSnapshot() };
    }
    if (skillId === "epinephrine" && this.charges >= 3) {
      this.charges -= 3;
      this.antiSpam.heal(35);
      this.antiSpam.resetLockoutEscalation();
      return { ok: true, skillId, snapshot: this.getSnapshot() };
    }
    if (skillId === "miracle" && this.charges >= 4) {
      this.charges -= 4;
      this.miracleFlowActive = true;
      return { ok: true, skillId, snapshot: this.getSnapshot() };
    }
    return { ok: false };
  }

  retryCheckpoint() {
    this.antiSpam.stability = 60;
    this.antiSpam.resetLockoutEscalation();
    this._enterQuestion(this.qIndex);
    return this.getSnapshot();
  }

  getAuditReport() {
    const total = this.questionLogs.length || 1;
    const firstTry = this.questionLogs.filter((l) => l.firstTryMc).length;
    const accuracy = Math.round((firstTry / total) * 100);
    return {
      wardId: this.ward?.id,
      wardTitle: this.ward?.title,
      specialty: this.specialtyId,
      accuracy,
      grade: computeGrade(accuracy, this.hastyCount),
      xpEarned: this.xpEarned,
      coinsEarned: this.coinsEarned,
      maxStreak: this.maxStreak,
      finalStability: this.antiSpam.stability,
      skillStats: this.skillStats,
      clearedSentenceMap: Object.fromEntries(this.clearedSentenceMap),
      trappedSentenceIds: [...this.trappedSentenceIds],
      logs: this.questionLogs
    };
  }

  getSnapshot() {
    return {
      state: this.state,
      ward: this.ward,
      specialtyId: this.specialtyId,
      qIndex: this.qIndex,
      totalQuestions: this.ward?.questions?.length || 0,
      question: this.currentQuestion,
      stability: this.antiSpam.stability,
      charges: this.charges,
      streak: this.streak,
      xpEarned: this.xpEarned,
      coinsEarned: this.coinsEarned,
      foundSentenceIds: [...this.foundSentenceIds],
      clearedSentenceMap: new Map(this.clearedSentenceMap),
      eliminatedOptions: new Set(this.eliminatedOptions),
      selectedMultiOptions: new Set(this.selectedMultiOptions),
      dimIrrelevantActive: this.dimIrrelevantActive,
      miracleFlowActive: this.miracleFlowActive
    };
  }
}
