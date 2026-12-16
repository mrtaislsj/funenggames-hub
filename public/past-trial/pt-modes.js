// The SLSJ Past Tense Championship — Three Selectable Mode State Machines
// 1. blitz_100 (100-Second Blitz)
// 2. sudden_death (Sudden Death Streak until first mistake)
// 3. sprint_30 (30-Question Sprint: Q1-15 MC -> Q16-30 Type-In)
// Strictly ZERO Unicode emojis and ZERO SVG elements anywhere in this module.

import { buildQuestion, checkAnswer, pickNextVerb } from "./pt-verbs.js";

export const MODE_DEFINITIONS = Object.freeze({
  blitz_100: {
    id: "blitz_100",
    title: "100-Second Blitz",
    shortTitle: "100s Blitz",
    tagline: "Alternating MC & Typing waves with 1x-4x Olympic Overdrive",
    rankLabel: "Best Score",
    durationMs: 100_000
  },
  sudden_death: {
    id: "sudden_death",
    title: "Sudden Death Streak",
    shortTitle: "Sudden Death",
    tagline: "Q1-10 MC, Q11+ pure Typing — one mistake ends the run",
    rankLabel: "Best Streak",
    durationMs: 0
  },
  sprint_30: {
    id: "sprint_30",
    title: "30-Question Sprint",
    shortTitle: "30Q Sprint",
    tagline: "Q1-15 MC, then Q16-30 Typing (+3.0s mistake penalty, 80%+ Medal)",
    rankLabel: "Fastest Time",
    totalQuestions: 30,
    penaltyMs: 3000
  }
});

export class TrialModeSession {
  constructor(modeId, { rng = Math.random, nowMs = () => Date.now() } = {}) {
    this.modeId = MODE_DEFINITIONS[modeId] ? modeId : "blitz_100";
    this.def = MODE_DEFINITIONS[this.modeId];
    this.rng = rng;
    this.nowMs = nowMs;

    this.state = "idle"; // "idle" | "playing" | "correction" | "finished"
    this.startMs = 0;
    this.elapsedMs = 0;
    this.remainingMs = this.modeId === "blitz_100" ? 100_000 : 0;
    this.penaltyMs = 0;

    this.score = 0;
    this.streak = 0;
    this.bestStreak = 0;
    this.multiplier = 1;
    this.overdriveCharge = 0; // 0..1 visual meter
    this.correctCount = 0;
    this.totalAnswered = 0;
    this.questionIndex = 0; // 0-based count of started questions
    this.questionStartMs = 0;
    this.phase = 1; // 1 = MC / Early, 2 = Typing / High-Intensity
    this.isTypingWave = false;

    this.correctionTimerMs = 0;
    this.correctionText = "";
    this.lastOutcome = null;

    this.recentVerbIds = [];
    this.currentQuestion = null;
    this.finishReason = "";
  }

  start() {
    this.state = "playing";
    this.startMs = this.nowMs();
    this.elapsedMs = 0;
    this.remainingMs = this.modeId === "blitz_100" ? 100_000 : 0;
    this.penaltyMs = 0;
    this.score = 0;
    this.streak = 0;
    this.bestStreak = 0;
    this.multiplier = 1;
    this.overdriveCharge = 0;
    this.correctCount = 0;
    this.totalAnswered = 0;
    this.questionIndex = 0;
    this.phase = 1;
    this.correctionTimerMs = 0;
    this.correctionText = "";
    this.recentVerbIds = [];
    this.finishReason = "";
    this._nextQuestion();
    return this.getHudState();
  }

  _resolveInputType(qNum1Based) {
    if (this.modeId === "blitz_100") {
      // Alternate rapid 5-question MC waves and 4-question Type-In Spelling waves
      const cyclePos = (qNum1Based - 1) % 9;
      return cyclePos < 5 ? "mc" : "type";
    }
    if (this.modeId === "sudden_death") {
      // Q1-10 MC, Q11 onward pure Type-In Spelling
      return qNum1Based <= 10 ? "mc" : "type";
    }
    // sprint_30: Phase 1 (Q1-15) MC, Phase 2 (Q16-30) Type-In Spelling
    return qNum1Based <= 15 ? "mc" : "type";
  }

  _resolveDifficultyRange(qNum1Based) {
    if (this.modeId === "sudden_death") {
      if (qNum1Based <= 4) return [1, 1];
      if (qNum1Based <= 10) return [1, 2];
      if (qNum1Based <= 16) return [2, 2];
      return [2, 3];
    }
    if (this.modeId === "sprint_30") {
      if (qNum1Based <= 8) return [1, 2];
      if (qNum1Based <= 15) return [1, 3];
      if (qNum1Based <= 22) return [2, 3];
      return [2, 3];
    }
    // blitz_100 scales smoothly as streak climbs
    if (qNum1Based <= 4) return [1, 2];
    return [1, 3];
  }

  _resolveDirection(qNum1Based) {
    // Dynamically alternate BASE -> PAST and PAST -> BASE (~60% forward, 40% reverse, never 4 identical in a row)
    if (qNum1Based === 1) return "forward";
    return this.rng() < 0.56 ? "forward" : "reverse";
  }

  _nextQuestion() {
    const prevPhase = this.phase;
    this.questionIndex += 1;
    const inputType = this._resolveInputType(this.questionIndex);
    this.isTypingWave = inputType === "type";

    if (this.modeId === "sprint_30") {
      this.phase = this.questionIndex <= 15 ? 1 : 2;
    } else if (this.modeId === "sudden_death") {
      this.phase = this.questionIndex <= 10 ? 1 : 2;
    } else {
      this.phase = this.isTypingWave ? 2 : 1;
    }

    const [minDifficulty, maxDifficulty] = this._resolveDifficultyRange(this.questionIndex);
    const verb = pickNextVerb({
      minDifficulty,
      maxDifficulty,
      recentIds: this.recentVerbIds,
      rng: this.rng
    });
    this.recentVerbIds.push(verb.id);
    if (this.recentVerbIds.length > 24) this.recentVerbIds.shift();

    const direction = this._resolveDirection(this.questionIndex);
    this.currentQuestion = buildQuestion(verb, {
      direction,
      inputType,
      rng: this.rng
    });
    this.questionStartMs = this.nowMs();
    return { phaseChanged: this.phase !== prevPhase && this.questionIndex > 1 };
  }

  tick(dtMs) {
    if (this.state !== "playing" && this.state !== "correction") return { events: [] };
    const events = [];
    const safeDt = Math.max(0, Math.min(250, Number(dtMs) || 0));
    this.elapsedMs += safeDt;

    if (this.modeId === "blitz_100") {
      const prevSec = Math.ceil(this.remainingMs / 1000);
      this.remainingMs = Math.max(0, this.remainingMs - safeDt);
      const nextSec = Math.ceil(this.remainingMs / 1000);
      if (nextSec !== prevSec && nextSec > 0 && nextSec <= 5) {
        events.push({ type: "countdown_tick", secondsLeft: nextSec });
      }
      if (this.remainingMs <= 0) {
        this._finish("time_up");
        events.push({ type: "finished", reason: "time_up" });
        return { events };
      }
    }

    if (this.state === "correction") {
      this.correctionTimerMs = Math.max(0, this.correctionTimerMs - safeDt);
      if (this.correctionTimerMs <= 0) {
        this.state = "playing";
        this.correctionText = "";
        const { phaseChanged } = this._nextQuestion();
        events.push({ type: "correction_done", phaseChanged });
      }
    }

    return { events };
  }

  submitAnswer(rawAnswer) {
    if (this.state !== "playing" || !this.currentQuestion) {
      return { ignored: true };
    }

    const q = this.currentQuestion;
    const responseMs = Math.max(50, this.nowMs() - this.questionStartMs);
    const isCorrect = checkAnswer(q, rawAnswer);
    this.totalAnswered += 1;

    if (isCorrect) {
      this.correctCount += 1;
      this.streak += 1;
      if (this.streak > this.bestStreak) this.bestStreak = this.streak;

      // Update Olympic Overdrive Multiplier (1x -> 2x -> 3x -> 4x)
      const prevMult = this.multiplier;
      const fastHitBonus = responseMs <= 3400 ? 1 : 0;
      const effectiveStreak = this.streak + fastHitBonus;
      if (effectiveStreak >= 12) this.multiplier = 4;
      else if (effectiveStreak >= 7) this.multiplier = 3;
      else if (effectiveStreak >= 3) this.multiplier = 2;
      else this.multiplier = 1;
      this.overdriveCharge = Math.min(1, this.streak / 12);

      const isCritical = responseMs <= (q.inputType === "type" ? 2800 : 1900);
      const basePoints = q.inputType === "type" ? 150 : 100;
      const speedBonus = Math.max(0, Math.round((4500 - Math.min(4500, responseMs)) / 45));
      const gained = Math.round((basePoints + speedBonus) * this.multiplier * (isCritical ? 1.5 : 1));
      this.score += gained;

      const multUp = this.multiplier > prevMult;
      const milestone = this.streak >= 5 && this.streak % 5 === 0;

      // Check Sprint completion
      if (this.modeId === "sprint_30" && this.totalAnswered >= 30) {
        this._finish("completed");
        return {
          correct: true,
          gained,
          streak: this.streak,
          multiplier: this.multiplier,
          multUp,
          milestone,
          isCritical,
          finished: true,
          phaseChanged: false,
          question: q
        };
      }

      const { phaseChanged } = this._nextQuestion();
      return {
        correct: true,
        gained,
        streak: this.streak,
        multiplier: this.multiplier,
        multUp,
        milestone,
        isCritical,
        finished: false,
        phaseChanged,
        question: q
      };
    }

    // Wrong answer handling
    const prevStreak = this.streak;
    this.streak = 0;
    this.multiplier = 1;
    this.overdriveCharge = 0;
    this.correctionText = q.correctionText;

    if (this.modeId === "sudden_death") {
      this._finish("sudden_death_ko");
      return {
        correct: false,
        gained: 0,
        prevStreak,
        correctionText: q.correctionText,
        finished: true,
        penaltyMs: 0,
        question: q
      };
    }

    let addedPenalty = 0;
    if (this.modeId === "sprint_30") {
      addedPenalty = 3000;
      this.penaltyMs += addedPenalty;
      if (this.totalAnswered >= 30) {
        this._finish("completed");
        return {
          correct: false,
          gained: 0,
          prevStreak,
          correctionText: q.correctionText,
          finished: true,
          penaltyMs: addedPenalty,
          question: q
        };
      }
    }

    // 1.2s inline stone-tablet correction flash
    this.state = "correction";
    this.correctionTimerMs = 1200;
    return {
      correct: false,
      gained: 0,
      prevStreak,
      correctionText: q.correctionText,
      finished: false,
      penaltyMs: addedPenalty,
      question: q
    };
  }

  _finish(reason) {
    this.state = "finished";
    this.finishReason = reason;
  }

  getEffectiveTimeMs() {
    if (this.modeId === "sprint_30") {
      return Math.round(this.elapsedMs + this.penaltyMs);
    }
    return Math.round(this.elapsedMs);
  }

  getAccuracyPct() {
    if (this.totalAnswered <= 0) return 0;
    return Math.round((this.correctCount / this.totalAnswered) * 1000) / 10;
  }

  getSubmissionPayload() {
    return {
      mode_id: this.modeId,
      score: this.score,
      streak: this.bestStreak,
      correct_count: this.correctCount,
      total_answered: this.totalAnswered,
      time_ms: this.getEffectiveTimeMs(),
      elapsed_ms: Math.round(this.elapsedMs),
      penalty_ms: this.penaltyMs,
      remaining_ms: Math.round(this.remainingMs)
    };
  }

  getHudState() {
    return {
      modeId: this.modeId,
      state: this.state,
      phase: this.phase,
      isTypingWave: this.isTypingWave,
      score: this.score,
      streak: this.streak,
      bestStreak: this.bestStreak,
      multiplier: this.multiplier,
      overdriveCharge: this.overdriveCharge,
      correctCount: this.correctCount,
      totalAnswered: this.totalAnswered,
      questionIndex: this.questionIndex,
      accuracyPct: this.getAccuracyPct(),
      elapsedMs: this.elapsedMs,
      remainingMs: this.remainingMs,
      penaltyMs: this.penaltyMs,
      effectiveTimeMs: this.getEffectiveTimeMs(),
      correctionText: this.correctionText,
      question: this.currentQuestion,
      finishReason: this.finishReason
    };
  }
}
