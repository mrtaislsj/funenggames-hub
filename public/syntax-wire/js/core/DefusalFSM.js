// DefusalFSM.js - Pure Bomb Defusal State Machine (Clock-Speed Doubling, Explanations, Scoring & Hub Coins)
// Strict Zero-SVG, Zero-Emoji module

import { PREPOSITION_CIRCUITS, PREPOSITION_TAGS, VAULT_SECTORS } from "../../data/prepositions_p3.js";

export const STATES = {
  BRIEFING: "BRIEFING",
  ACTIVE_WIRE: "ACTIVE_WIRE",
  EXPLANATION_PAUSE: "EXPLANATION_PAUSE",
  OVERTIME_REBOOT: "OVERTIME_REBOOT",
  DEBRIEF: "DEBRIEF"
};

export const DIFFICULTY_PRESETS = {
  agent: {
    id: "agent",
    label: "JUNIOR AGENT",
    desc: "240s Countdown // Max 4X Clock Hazard",
    baseSeconds: 240,
    sectorSeconds: 75,
    maxMultiplier: 4,
    coinBonusFactor: 0.9
  },
  operative: {
    id: "operative",
    label: "FIELD OPERATIVE",
    desc: "180s Countdown // Max 8X Clock Hazard",
    baseSeconds: 180,
    sectorSeconds: 60,
    maxMultiplier: 8,
    coinBonusFactor: 1.0
  },
  master: {
    id: "master",
    label: "MASTER DEFUSER",
    desc: "120s Countdown // Max 8X Clock Hazard",
    baseSeconds: 120,
    sectorSeconds: 42,
    maxMultiplier: 8,
    coinBonusFactor: 1.15
  }
};

export class DefusalFSM {
  constructor() {
    this.resetToBriefing();
  }

  resetToBriefing() {
    this.state = STATES.BRIEFING;
    this.difficultyId = "operative";
    this.sectorFilter = "all";
    this.missionId = "full-vault";
    this.circuits = [...PREPOSITION_CIRCUITS];
    this.currentIndex = 0;
    this.totalSeconds = DIFFICULTY_PRESETS.operative.baseSeconds;
    this.remainingSec = this.totalSeconds;
    this.clockMultiplier = 1;
    this.maxMultiplier = DIFFICULTY_PRESETS.operative.maxMultiplier;
    this.score = 0;
    this.streak = 0;
    this.bestStreak = 0;
    this.correctCount = 0;
    this.wrongCount = 0;
    this.rebootsUsed = 0;
    this.history = [];
    this.lastSnip = null;
    this.elapsedRealSec = 0;
    return this.getSnapshot();
  }

  startOperation({ difficultyId = "operative", sectorFilter = "all" } = {}) {
    const preset = DIFFICULTY_PRESETS[difficultyId] || DIFFICULTY_PRESETS.operative;
    const isSingleSector = sectorFilter !== "all" && Number.isInteger(Number(sectorFilter));
    const sectorNum = isSingleSector ? Number(sectorFilter) : null;

    const selected = sectorNum
      ? PREPOSITION_CIRCUITS.filter((c) => c.sector === sectorNum)
      : [...PREPOSITION_CIRCUITS];

    this.difficultyId = preset.id;
    this.sectorFilter = sectorNum ? String(sectorNum) : "all";
    this.missionId = sectorNum ? `sector-${sectorNum}-${preset.id}` : `full-vault-${preset.id}`;
    this.circuits = selected.length > 0 ? selected : [...PREPOSITION_CIRCUITS];
    this.currentIndex = 0;
    this.totalSeconds = sectorNum ? preset.sectorSeconds : preset.baseSeconds;
    this.remainingSec = this.totalSeconds;
    this.clockMultiplier = 1;
    this.maxMultiplier = preset.maxMultiplier;
    this.score = 0;
    this.streak = 0;
    this.bestStreak = 0;
    this.correctCount = 0;
    this.wrongCount = 0;
    this.rebootsUsed = 0;
    this.history = [];
    this.lastSnip = null;
    this.elapsedRealSec = 0;
    this.state = STATES.ACTIVE_WIRE;

    return this.getSnapshot();
  }

  tick(deltaSec) {
    if (this.state !== STATES.ACTIVE_WIRE) {
      return { ticked: false, expired: false, snapshot: this.getSnapshot() };
    }
    const dt = Math.max(0, Number(deltaSec) || 0);
    if (dt <= 0) {
      return { ticked: false, expired: false, snapshot: this.getSnapshot() };
    }

    this.elapsedRealSec += dt;
    const burned = dt * this.clockMultiplier;
    this.remainingSec = Math.max(0, this.remainingSec - burned);

    if (this.remainingSec <= 0) {
      this.remainingSec = 0;
      this.state = STATES.OVERTIME_REBOOT;
      return { ticked: true, expired: true, snapshot: this.getSnapshot() };
    }

    return { ticked: true, expired: false, snapshot: this.getSnapshot() };
  }

  snipWire(optionIndex) {
    if (this.state !== STATES.ACTIVE_WIRE) {
      return { ok: false, reason: "not_active", snapshot: this.getSnapshot() };
    }
    const idx = Number(optionIndex);
    const circuit = this.circuits[this.currentIndex];
    if (!circuit || !Number.isInteger(idx) || idx < 0 || idx >= circuit.options.length) {
      return { ok: false, reason: "invalid_wire", snapshot: this.getSnapshot() };
    }

    const isCorrect = idx === circuit.correctIndex;
    const prevMultiplier = this.clockMultiplier;
    let pointsAwarded = 0;

    if (isCorrect) {
      this.correctCount += 1;
      this.streak += 1;
      this.bestStreak = Math.max(this.bestStreak, this.streak);
      pointsAwarded = 100 + Math.min(this.streak, 10) * 25 + Math.round(15 * prevMultiplier);
      this.score += pointsAwarded;
      this.clockMultiplier = Math.max(1, Math.floor(this.clockMultiplier / 2));
    } else {
      this.wrongCount += 1;
      this.streak = 0;
      this.clockMultiplier = Math.min(this.maxMultiplier, this.clockMultiplier * 2);
    }

    const record = {
      circuitId: circuit.id,
      code: circuit.code,
      sector: circuit.sector,
      before: circuit.before,
      after: circuit.after,
      options: [...circuit.options],
      chosenIndex: idx,
      chosenWord: circuit.options[idx],
      correctIndex: circuit.correctIndex,
      correctWord: circuit.answer,
      prepositionTag: circuit.prepositionTag,
      ruleCategory: circuit.ruleCategory,
      explanation: circuit.explanation,
      correct: isCorrect,
      pointsAwarded,
      prevMultiplier,
      nextMultiplier: this.clockMultiplier,
      speedDoubled: !isCorrect && this.clockMultiplier > prevMultiplier
    };

    this.history.push(record);
    this.lastSnip = record;
    this.state = STATES.EXPLANATION_PAUSE;

    return {
      ok: true,
      correct: isCorrect,
      speedDoubled: record.speedDoubled,
      prevMultiplier,
      clockMultiplier: this.clockMultiplier,
      pointsAwarded,
      record,
      isLastCircuit: this.currentIndex >= this.circuits.length - 1,
      snapshot: this.getSnapshot()
    };
  }

  advanceCircuit() {
    if (this.state !== STATES.EXPLANATION_PAUSE) {
      return { ok: false, completed: false, snapshot: this.getSnapshot() };
    }

    if (this.currentIndex + 1 >= this.circuits.length) {
      this.state = STATES.DEBRIEF;
      return { ok: true, completed: true, snapshot: this.getSnapshot() };
    }

    this.currentIndex += 1;
    this.lastSnip = null;
    this.state = STATES.ACTIVE_WIRE;
    return { ok: true, completed: false, snapshot: this.getSnapshot() };
  }

  rebootClock() {
    if (this.state !== STATES.OVERTIME_REBOOT) {
      return { ok: false, snapshot: this.getSnapshot() };
    }
    this.rebootsUsed += 1;
    this.streak = 0;
    this.clockMultiplier = 1;
    this.remainingSec = Math.min(this.totalSeconds, 45);
    this.state = STATES.ACTIVE_WIRE;
    return { ok: true, restoredSec: this.remainingSec, snapshot: this.getSnapshot() };
  }

  getAlertLevel() {
    if (this.clockMultiplier >= 4 || (this.remainingSec > 0 && this.remainingSec <= 20)) {
      return "critical";
    }
    if (this.clockMultiplier >= 2 || (this.remainingSec > 0 && this.remainingSec <= 45)) {
      return "warning";
    }
    return "normal";
  }

  getSnapshot() {
    const circuit = this.circuits[this.currentIndex] || null;
    const sectorObj = circuit
      ? VAULT_SECTORS.find((s) => s.id === circuit.sector) || VAULT_SECTORS[0]
      : VAULT_SECTORS[0];

    return {
      state: this.state,
      difficultyId: this.difficultyId,
      sectorFilter: this.sectorFilter,
      missionId: this.missionId,
      currentIndex: this.currentIndex,
      totalCircuits: this.circuits.length,
      circuit,
      sector: sectorObj,
      remainingSec: this.remainingSec,
      totalSeconds: this.totalSeconds,
      clockPct: this.totalSeconds > 0 ? Math.max(0, Math.min(100, (this.remainingSec / this.totalSeconds) * 100)) : 0,
      clockMultiplier: this.clockMultiplier,
      maxMultiplier: this.maxMultiplier,
      alertLevel: this.getAlertLevel(),
      score: this.score,
      streak: this.streak,
      bestStreak: this.bestStreak,
      correctCount: this.correctCount,
      wrongCount: this.wrongCount,
      rebootsUsed: this.rebootsUsed,
      lastSnip: this.lastSnip,
      history: [...this.history]
    };
  }

  getDebriefReport() {
    const total = this.circuits.length || 1;
    const accuracyPct = Math.round((this.correctCount / total) * 100);
    const timeRatio = this.totalSeconds > 0 ? this.remainingSec / this.totalSeconds : 0;
    const timeBonusScore = Math.round(this.remainingSec * 4);
    const finalScore = this.score + timeBonusScore;

    let grade = "C";
    if (accuracyPct >= 95 && this.rebootsUsed === 0) {
      grade = "S";
    } else if (accuracyPct >= 80) {
      grade = "A";
    } else if (accuracyPct >= 65) {
      grade = "B";
    }

    const preset = DIFFICULTY_PRESETS[this.difficultyId] || DIFFICULTY_PRESETS.operative;
    const isFullVault = this.circuits.length >= 20;
    const baseCoins = isFullVault ? 12 : 4;
    const correctCoins = Math.round(this.correctCount * (isFullVault ? 1.6 : 1.2));
    const streakCoins = Math.min(10, Math.floor(this.bestStreak / 2));
    const timeCoins = Math.round(timeRatio * (isFullVault ? 10 : 4));
    const rebootPenalty = this.rebootsUsed * 5;
    const rawCoins = Math.round((baseCoins + correctCoins + streakCoins + timeCoins - rebootPenalty) * preset.coinBonusFactor);
    const maxCap = isFullVault ? 65 : 22;
    const minFloor = this.correctCount > 0 ? (isFullVault ? 8 : 3) : 2;
    const coinsEarned = Math.max(minFloor, Math.min(maxCap, rawCoins));
    const xpEarned = this.correctCount * 30 + this.bestStreak * 15 + (grade === "S" ? 120 : grade === "A" ? 60 : 25);

    const masteryByTag = {};
    for (const tag of PREPOSITION_TAGS) {
      masteryByTag[tag] = { tag, total: 0, correct: 0, pct: 0 };
    }
    for (const item of this.history) {
      const bucket = masteryByTag[item.prepositionTag];
      if (bucket) {
        bucket.total += 1;
        if (item.correct) bucket.correct += 1;
      }
    }
    for (const tag of PREPOSITION_TAGS) {
      const b = masteryByTag[tag];
      b.pct = b.total > 0 ? Math.round((b.correct / b.total) * 100) : 0;
    }

    const missedCircuits = this.history.filter((h) => !h.correct);

    return {
      missionId: this.missionId,
      difficultyId: this.difficultyId,
      difficultyLabel: preset.label,
      isFullVault,
      totalCircuits: this.circuits.length,
      correctCount: this.correctCount,
      wrongCount: this.wrongCount,
      accuracyPct,
      bestStreak: this.bestStreak,
      remainingSec: Number(this.remainingSec.toFixed(1)),
      elapsedRealSec: Number(this.elapsedRealSec.toFixed(1)),
      rebootsUsed: this.rebootsUsed,
      timeBonusScore,
      finalScore,
      grade,
      coinsEarned,
      xpEarned,
      masteryList: PREPOSITION_TAGS.map((t) => masteryByTag[t]),
      missedCircuits
    };
  }
}
