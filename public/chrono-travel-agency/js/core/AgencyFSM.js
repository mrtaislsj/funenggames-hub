// AgencyFSM.js - Pure Deterministic State Machine for Chrono-Travel Agency
// Zero DOM dependency, Zero vector markup, Zero pictographs

import { CHRONO_ITINERARIES, DESK_SHIFTS, GRAMMAR_TAGS } from "../../data/itineraries_p3.js";

export const STATES = {
  LOBBY: "LOBBY",
  ACTIVE_CLIENT: "ACTIVE_CLIENT",
  EXPLANATION_PAUSE: "EXPLANATION_PAUSE",
  SHIFT_COMPLETE: "SHIFT_COMPLETE"
};

export const DIFFICULTIES = {
  trainee: {
    id: "trainee",
    label: "TRAINEE CLERK",
    patienceSec: 30,
    baseFare: 100,
    maxSpeedTip: 50,
    coinMult: 1.0
  },
  agent: {
    id: "agent",
    label: "SENIOR AGENT",
    patienceSec: 20,
    baseFare: 120,
    maxSpeedTip: 75,
    coinMult: 1.15
  },
  chronomancer: {
    id: "chronomancer",
    label: "CHRONOMANCER",
    patienceSec: 14,
    baseFare: 150,
    maxSpeedTip: 100,
    coinMult: 1.35
  }
};

export class AgencyFSM {
  constructor(customItineraries = null) {
    this.allItineraries = Array.isArray(customItineraries) && customItineraries.length > 0
      ? customItineraries
      : CHRONO_ITINERARIES;
    this.resetToLobby();
  }

  resetToLobby() {
    this.state = STATES.LOBBY;
    this.difficulty = DIFFICULTIES.agent;
    this.filterId = "all";
    this.queue = [];
    this.currentIndex = 0;
    this.patienceSec = 20;
    this.maxPatienceSec = 20;
    this.tipCombo = 0;
    this.maxTipCombo = 0;
    this.dailyTips = 0;
    this.score = 0;
    this.clearedCount = 0;
    this.history = [];
    this.missedItineraries = [];
    this.lastOutcome = null;
  }

  startShift({ difficultyId = "agent", filterId = "all", customQueue = null } = {}) {
    this.difficulty = DIFFICULTIES[difficultyId] || DIFFICULTIES.agent;
    this.filterId = filterId || "all";

    let pool = [...this.allItineraries];
    if (Array.isArray(customQueue) && customQueue.length > 0) {
      pool = [...customQueue];
    } else if (GRAMMAR_TAGS.includes(this.filterId)) {
      pool = pool.filter((item) => item.grammarTag === this.filterId);
    } else if (DESK_SHIFTS.some((d) => d.id === this.filterId)) {
      pool = pool.filter((item) => item.deskId === this.filterId);
    }
    if (pool.length === 0) {
      pool = [...this.allItineraries];
    }

    this.queue = pool;
    this.currentIndex = 0;
    this.maxPatienceSec = this.difficulty.patienceSec;
    this.patienceSec = this.maxPatienceSec;
    this.tipCombo = 0;
    this.maxTipCombo = 0;
    this.dailyTips = 0;
    this.score = 0;
    this.clearedCount = 0;
    this.history = [];
    this.missedItineraries = [];
    this.lastOutcome = null;
    this.state = STATES.ACTIVE_CLIENT;

    return {
      ok: true,
      totalClients: this.queue.length,
      client: this.getCurrentClient(),
      patienceSec: this.patienceSec
    };
  }

  getCurrentClient() {
    if (this.currentIndex < 0 || this.currentIndex >= this.queue.length) {
      return null;
    }
    return this.queue[this.currentIndex];
  }

  getComboMultiplier() {
    // 0 consecutive -> 1x, 1 -> 1x, 2 -> 2x, 3 -> 3x, 4 -> 4x, 5+ -> 5x
    if (this.tipCombo <= 1) return 1;
    return Math.min(5, this.tipCombo);
  }

  getNextComboMultiplierIfCleared() {
    const nextCombo = this.tipCombo + 1;
    return nextCombo <= 1 ? 1 : Math.min(5, nextCombo);
  }

  getUrgencyLevel() {
    if (this.maxPatienceSec <= 0) return "calm";
    const ratio = this.patienceSec / this.maxPatienceSec;
    if (ratio <= 0.28) return "critical";
    if (ratio <= 0.58) return "hurried";
    return "calm";
  }

  tick(dtSec) {
    if (this.state !== STATES.ACTIVE_CLIENT) {
      return { ticked: false, expired: false, patienceSec: this.patienceSec };
    }
    const delta = Math.max(0, Number(dtSec) || 0);
    if (delta === 0) {
      return { ticked: false, expired: false, patienceSec: this.patienceSec };
    }

    this.patienceSec = Math.max(0, Number((this.patienceSec - delta).toFixed(3)));
    if (this.patienceSec <= 0) {
      const timeoutOutcome = this._resolveClient({
        selectedIndex: -1,
        timedOut: true
      });
      return {
        ticked: true,
        expired: true,
        patienceSec: 0,
        outcome: timeoutOutcome
      };
    }

    return {
      ticked: true,
      expired: false,
      patienceSec: this.patienceSec,
      urgency: this.getUrgencyLevel()
    };
  }

  submitOption(optionIndex) {
    if (this.state !== STATES.ACTIVE_CLIENT) {
      return { ok: false, reason: "not_active_client" };
    }
    const idx = Number(optionIndex);
    const client = this.getCurrentClient();
    if (!client || !Number.isInteger(idx) || idx < 0 || idx >= client.options.length) {
      return { ok: false, reason: "invalid_option" };
    }
    return this._resolveClient({ selectedIndex: idx, timedOut: false });
  }

  _resolveClient({ selectedIndex, timedOut }) {
    const client = this.getCurrentClient();
    const correct = !timedOut && selectedIndex === client.correctIndex;
    const patienceRatio = this.maxPatienceSec > 0
      ? Math.max(0, Math.min(1, this.patienceSec / this.maxPatienceSec))
      : 0;

    let stampStatus = "PARADOX";
    let tipEarned = 0;
    let pointsAwarded = 0;
    let comboMult = 1;

    if (correct) {
      stampStatus = "CLEARED";
      this.clearedCount += 1;
      this.tipCombo += 1;
      if (this.tipCombo > this.maxTipCombo) {
        this.maxTipCombo = this.tipCombo;
      }
      comboMult = this.getComboMultiplier();
      const rawTip = Math.round(15 + this.difficulty.maxSpeedTip * patienceRatio);
      tipEarned = rawTip * comboMult;
      pointsAwarded = this.difficulty.baseFare + tipEarned;
      this.dailyTips += tipEarned;
      this.score += pointsAwarded;
    } else {
      stampStatus = timedOut ? "EXPIRED" : "PARADOX";
      this.tipCombo = 0;
      comboMult = 1;
      this.missedItineraries.push(client);
    }

    const record = {
      itineraryId: client.id,
      clientName: client.clientName,
      flightCode: client.flightCode,
      sentence: client.sentence,
      options: client.options,
      selectedIndex,
      selectedText: selectedIndex >= 0 ? client.options[selectedIndex] : "(TIMED OUT)",
      correctIndex: client.correctIndex,
      correctAnswer: client.answer,
      explanation: client.explanation,
      grammarTag: client.grammarTag,
      correct,
      timedOut,
      stampStatus,
      tipEarned,
      pointsAwarded,
      tipCombo: this.tipCombo,
      comboMultiplier: comboMult,
      remainingPatienceSec: this.patienceSec
    };

    this.history.push(record);
    this.lastOutcome = record;
    this.state = STATES.EXPLANATION_PAUSE;

    return {
      ok: true,
      correct,
      timedOut,
      stampStatus,
      tipEarned,
      pointsAwarded,
      tipCombo: this.tipCombo,
      comboMultiplier: comboMult,
      dailyTips: this.dailyTips,
      score: this.score,
      record
    };
  }

  nextClient() {
    if (this.state !== STATES.EXPLANATION_PAUSE) {
      return { ok: false, reason: "not_in_explanation_pause" };
    }

    if (this.currentIndex + 1 >= this.queue.length) {
      this.state = STATES.SHIFT_COMPLETE;
      return {
        ok: true,
        completed: true,
        report: this.getDebriefReport()
      };
    }

    this.currentIndex += 1;
    this.patienceSec = this.maxPatienceSec;
    this.lastOutcome = null;
    this.state = STATES.ACTIVE_CLIENT;

    return {
      ok: true,
      completed: false,
      currentIndex: this.currentIndex,
      client: this.getCurrentClient(),
      patienceSec: this.patienceSec
    };
  }

  getDebriefReport() {
    const total = this.queue.length || 1;
    const accuracyPct = Math.round((this.clearedCount / total) * 100);

    let grade = "C";
    if (accuracyPct >= 95 && this.maxTipCombo >= 4) {
      grade = "S";
    } else if (accuracyPct >= 85) {
      grade = "A";
    } else if (accuracyPct >= 70) {
      grade = "B";
    }

    // Fair Hub Coin payout (8 to 65 coins, scaled by shift size, accuracy, combo, and difficulty)
    const sizeFactor = Math.min(1, total / 20);
    const baseCoins = Math.round((8 + (accuracyPct / 100) * 32 + Math.min(12, this.maxTipCombo * 2.4)) * sizeFactor);
    const scaledCoins = Math.round(baseCoins * this.difficulty.coinMult);
    const minFloor = this.clearedCount > 0 ? Math.max(4, Math.round(8 * sizeFactor)) : 2;
    const coinsEarned = Math.max(minFloor, Math.min(65, scaledCoins));

    const xpEarned = Math.round(this.clearedCount * 25 + this.maxTipCombo * 20 + (grade === "S" ? 120 : grade === "A" ? 60 : 25));

    return {
      grade,
      totalClients: this.queue.length,
      clearedCount: this.clearedCount,
      accuracyPct,
      finalScore: this.score,
      dailyTips: this.dailyTips,
      maxTipCombo: this.maxTipCombo,
      coinsEarned,
      xpEarned,
      difficultyId: this.difficulty.id,
      difficultyLabel: this.difficulty.label,
      filterId: this.filterId,
      missedItineraries: [...this.missedItineraries],
      history: [...this.history]
    };
  }
}
