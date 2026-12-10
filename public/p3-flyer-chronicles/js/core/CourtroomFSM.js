// Cross-Exam Chronicles — Courtroom Finite State Machine
import { AntiSpamEngine } from "./AntiSpamEngine.js";
import { ATTORNEY_CLASSES, CombatMath } from "./CombatMath.js";

export class CourtroomFSM {
  constructor(caseData) {
    this.caseData = caseData;
    this.antiSpam = new AntiSpamEngine();
    this.listeners = new Map();
    this.reset("literalist", ["highlighter", "ironclad"]);
  }

  on(event, handler) {
    if (!this.listeners.has(event)) this.listeners.set(event, []);
    this.listeners.get(event).push(handler);
  }

  emit(event, payload) {
    const handlers = this.listeners.get(event) || [];
    for (const fn of handlers) fn(payload);
  }

  reset(classId = "literalist", relicIds = ["highlighter", "ironclad"]) {
    const cls = ATTORNEY_CLASSES[classId] || ATTORNEY_CLASSES.literalist;
    this.state = {
      phase: "TITLE", // TITLE | EVIDENCE | REBUTTAL | VERDICT | MISTRIAL
      attorneyClass: cls,
      relics: [...relicIds],
      questionIndex: 0,
      hp: 100,
      maxHp: 100,
      armor: 0,
      ironcladUsed: false,
      composure: this.caseData.bossComposureMax || 1200,
      maxComposure: this.caseData.bossComposureMax || 1200,
      focus: cls.startFocus,
      maxFocus: 4,
      streak: 0,
      maxStreak: 0,
      xpEarned: 0,
      foundEvidence: [],
      struckOptions: [],
      wrongOptions: [],
      pressActive: false,
      zoneModeActive: false,
      clearedSections: new Set(),
      // Telemetry for Post-Trial Dossier
      evidenceMap: {}, // sentenceId -> [questionNumbers]
      trapHits: {}, // sentenceId -> count
      skillStats: {
        literal: { correct: 0, attempts: 0 },
        cause_effect: { correct: 0, attempts: 0 },
        inference: { correct: 0, attempts: 0 },
        true_false: { correct: 0, attempts: 0 }
      },
      totalTaps: 0,
      validTaps: 0,
      hastyWarnings: 0,
      mistrials: 0
    };
  }

  get currentQuestion() {
    return this.caseData.questions[this.state.questionIndex] || null;
  }

  startTrial(classId, relicIds) {
    this.reset(classId, relicIds);
    this.loadQuestion(0);
    this.emit("trial_started", this.state);
  }

  loadQuestion(index) {
    if (index >= this.caseData.questions.length) {
      this.state.phase = "VERDICT";
      this.emit("verdict", { won: true, state: this.state });
      return;
    }

    this.state.questionIndex = index;
    this.state.phase = "EVIDENCE";
    this.state.foundEvidence = [];
    this.state.struckOptions = [];
    this.state.wrongOptions = [];
    this.state.pressActive = false;
    this.antiSpam.onQuestionStart();

    this.emit("question_loaded", {
      question: this.currentQuestion,
      state: this.state
    });
  }

  handleSentenceTap(sentenceId) {
    if (this.state.phase !== "EVIDENCE") return;
    const q = this.currentQuestion;
    if (!q) return;

    this.state.totalTaps += 1;
    const result = this.antiSpam.evaluateSentenceTap(sentenceId, q, this.state.foundEvidence);

    if (result.status === "locked") {
      this.emit("gavel_locked", result);
      return;
    }
    if (result.status === "already_found") return;

    if (result.hasty) {
      this.state.hastyWarnings += 1;
      this.emit("hasty_warning", { elapsedMs: result.elapsedMs });
    }

    if (result.status === "valid") {
      this.state.validTaps += 1;
      this.state.foundEvidence.push(sentenceId);

      // Record for Dossier heatmap
      if (!this.state.evidenceMap[sentenceId]) this.state.evidenceMap[sentenceId] = [];
      if (!this.state.evidenceMap[sentenceId].includes(q.number)) {
        this.state.evidenceMap[sentenceId].push(q.number);
      }

      // First-tap clean grants +1 Focus Charge
      let gainedFocus = false;
      if (result.firstTapClean && this.state.foundEvidence.length === 1 && this.state.focus < this.state.maxFocus) {
        this.state.focus += 1;
        gainedFocus = true;
      }

      const allFound = q.requiredEvidence.every((id) => this.state.foundEvidence.includes(id));

      this.emit("evidence_hit", {
        sentenceId,
        allFound,
        foundEvidence: [...this.state.foundEvidence],
        requiredCount: q.requiredEvidence.length,
        gainedFocus,
        question: q,
        state: this.state
      });

      if (allFound) {
        this.state.phase = "REBUTTAL";
        this.emit("evidence_unlocked", { question: q, state: this.state });

        // If Final Summation (Zone Mode) was active, auto-solve MC for 3x Crit!
        if (this.state.zoneModeActive) {
          this.state.zoneModeActive = false;
          setTimeout(() => {
            if (this.state.phase === "REBUTTAL") {
              this.handleMcChoice(q.correctKey, true);
            }
          }, 850);
        }
      }
      return;
    }

    // Wrong tap or Keyword Trap
    this.state.streak = 0;
    this.state.trapHits[sentenceId] = (this.state.trapHits[sentenceId] || 0) + 1;

    const dmg = CombatMath.applyDamageToJudge(
      this.state,
      result.hpPenalty,
      this.state.relics.includes("ironclad")
    );

    this.emit("evidence_miss", {
      sentenceId,
      isTrap: result.status === "trap",
      message: result.trapMessage,
      lockoutSeconds: result.lockoutSeconds,
      damage: dmg,
      state: this.state
    });

    if (dmg.isMistrial) {
      this.state.phase = "MISTRIAL";
      this.state.mistrials += 1;
      this.emit("verdict", { won: false, state: this.state });
    }
  }

  handleMcChoice(optionKey, fromZoneAutoSolve = false) {
    const q = this.currentQuestion;
    const isTfDirect =
      q &&
      (String(q.skill || "").toLowerCase() === "true_false" ||
        /true\s*(or|\/)\s*false/i.test(String(q.part || "")) ||
        /which\b.*\b(statement|statements)\b.*\bis\s+(true|false)\b/i.test(String(q.prompt || "")));
    if (this.state.phase !== "REBUTTAL" && !(this.state.phase === "EVIDENCE" && isTfDirect)) return;
    if (this.antiSpam.isRereadLocked() && !fromZoneAutoSolve) {
      this.emit("reread_blocked", { remainingMs: this.antiSpam.getRemainingRereadMs() });
      return;
    }
    if (this.state.wrongOptions.includes(optionKey) || this.state.struckOptions.includes(optionKey)) {
      return;
    }
    const skillBucket = this.state.skillStats[q.skill] || this.state.skillStats.literal;
    skillBucket.attempts += 1;

    if (optionKey === q.correctKey) {
      skillBucket.correct += 1;

      if (!this.antiSpam.hastyFlagged) {
        this.state.streak += this.state.attorneyClass.streakGrowth;
        if (this.state.streak > this.state.maxStreak) this.state.maxStreak = this.state.streak;
      }

      const combat = CombatMath.computeRebuttalDamage({
        attorneyClass: this.state.attorneyClass,
        question: q,
        streak: this.state.streak,
        hasty: this.antiSpam.hastyFlagged,
        isFinalSummation: fromZoneAutoSolve,
        elapsedMs: performance.now() - this.antiSpam.questionLoadedAt
      });

      const finalXp = this.antiSpam.xpHalvedForQuestion ? Math.round(combat.xpGain * 0.5) : combat.xpGain;
      this.state.xpEarned += finalXp;
      this.state.composure = Math.max(0, this.state.composure - combat.damage);

      // Mark section cleared if Annotated Highlighter relic is equipped
      if (q.targetParagraph === "p1" || q.targetParagraph === "p2") this.state.clearedSections.add("sec_sunny");
      if (q.targetParagraph === "p3" || q.targetParagraph === "p4") this.state.clearedSections.add("sec_mimi");

      this.emit("rebuttal_correct", {
        optionKey,
        question: q,
        damage: combat.damage,
        xpGain: finalXp,
        isCrit: combat.isCrit,
        fromZoneAutoSolve,
        state: this.state
      });
      return;
    }

    // Wrong MC Choice!
    this.state.streak = 0;
    this.state.wrongOptions.push(optionKey);
    const gate = this.antiSpam.onWrongMcChoice();
    const dmg = CombatMath.applyDamageToJudge(
      this.state,
      gate.hpPenalty,
      this.state.relics.includes("ironclad")
    );

    this.emit("rebuttal_wrong", {
      optionKey,
      rereadSeconds: gate.rereadSeconds,
      damage: dmg,
      question: q,
      state: this.state
    });

    if (dmg.isMistrial) {
      this.state.phase = "MISTRIAL";
      this.state.mistrials += 1;
      this.emit("verdict", { won: false, state: this.state });
    }
  }

  advanceToNextQuestion() {
    if (this.state.phase === "REBUTTAL") {
      this.loadQuestion(this.state.questionIndex + 1);
    }
  }

  useSkill(skillId) {
    const q = this.currentQuestion;
    if (!q) return false;

    if (skillId === "press") {
      if (this.state.focus < 1 || this.state.phase !== "EVIDENCE" || this.state.pressActive) return false;
      this.state.focus -= 1;
      this.state.pressActive = true;
      this.emit("skill_used", { skillId: "press", targetParagraph: q.targetParagraph, state: this.state });
      return true;
    }

    if (skillId === "strike") {
      if (this.state.focus < 2 || this.state.phase !== "REBUTTAL") return false;
      const availableWrong = q.options
        .map((o) => o.key)
        .filter((k) => k !== q.correctKey && !this.state.wrongOptions.includes(k) && !this.state.struckOptions.includes(k));
      if (availableWrong.length === 0) return false;

      this.state.focus -= 2;
      const toStrike = availableWrong.slice(0, 2);
      this.state.struckOptions.push(...toStrike);
      this.emit("skill_used", { skillId: "strike", struck: toStrike, state: this.state });
      return true;
    }

    if (skillId === "recess") {
      if (this.state.focus < 3) return false;
      this.state.focus -= 3;
      this.antiSpam.clearGavelEscalation();
      const healRes = CombatMath.applyRecessHeal(this.state, 35, this.state.attorneyClass);
      this.emit("skill_used", { skillId: "recess", ...healRes, state: this.state });
      return true;
    }

    if (skillId === "summation") {
      if (this.state.focus < 4 || this.state.phase !== "EVIDENCE" || this.state.zoneModeActive) return false;
      this.state.focus -= 4;
      this.state.zoneModeActive = true;
      this.emit("skill_used", { skillId: "summation", state: this.state });
      return true;
    }

    return false;
  }
}
