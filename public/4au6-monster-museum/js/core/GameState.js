// Monster Museum: Fossil Restorers -- Game State, Wing Progress & Performance Reward Calculator
// Strictly printable ASCII.

import { QUESTIONS, QUICK_SHOWCASE_INDICES, WINGS } from "../data/questions.js";
import { getFieldEventForQuestion, pickGoofyPart, pickVipDonorForStreak } from "../data/showcaseCatalog.js";

const STORAGE_KEY = "monster_museum_4au6_v1";

export const SPEED_WINDOW_SEC = 14;
export const FEVER_TURNS_DURATION = 3;

export function computeSpeedBonus(elapsedSec = 99) {
  const t = Number(elapsedSec);
  if (!Number.isFinite(t) || t < 0) {
    return { bonusPoints: 0, feverGain: 20, tier: "steady", label: "NO RUSH" };
  }
  if (t <= 5) {
    return { bonusPoints: 75, feverGain: 35, tier: "lightning", label: "LIGHTNING DIG!" };
  }
  if (t <= 10) {
    return { bonusPoints: 45, feverGain: 28, tier: "swift", label: "SWIFT DIG!" };
  }
  if (t <= SPEED_WINDOW_SEC) {
    return { bonusPoints: 20, feverGain: 22, tier: "brisk", label: "STEADY DIG" };
  }
  return { bonusPoints: 0, feverGain: 20, tier: "steady", label: "NO RUSH" };
}

export function computeSoloRewards({ correctCount, totalCount, isReexcavation = false }) {
  const safeTotal = Math.max(1, Number(totalCount) || 25);
  const accuracy = Math.round((Math.max(0, Number(correctCount) || 0) / safeTotal) * 100);

  if (isReexcavation) {
    return {
      accuracy,
      rankTitle: accuracy === 100 ? "Golden Polish Specialist" : "Field Salvage Curator",
      baseCoins: 10,
      normalizedScore: Math.round(accuracy * 10),
      kind: "practice"
    };
  }

  let baseCoins = 10;
  let rankTitle = "Museum Intern";
  if (accuracy >= 96) {
    baseCoins = 30;
    rankTitle = "Golden Curator Seal";
  } else if (accuracy >= 84) {
    baseCoins = 25;
    rankTitle = "Master Paleontologist";
  } else if (accuracy >= 68) {
    baseCoins = 20;
    rankTitle = "Senior Restorer";
  } else if (accuracy >= 48) {
    baseCoins = 15;
    rankTitle = "Field Apprentice";
  }

  return {
    accuracy,
    rankTitle,
    baseCoins,
    normalizedScore: Math.round(accuracy * 10),
    kind: "complete"
  };
}

export function computeMultiplayerRewards({ accuracy, rank = 1 }) {
  const acc = Math.max(0, Math.min(100, Math.round(Number(accuracy) || 0)));
  let accCoins = 10;
  if (acc >= 90) accCoins = 25;
  else if (acc >= 75) accCoins = 22;
  else if (acc >= 60) accCoins = 18;
  else if (acc >= 45) accCoins = 14;

  const podiumBonus = rank === 1 ? 5 : rank === 2 ? 3 : rank === 3 ? 1 : 0;
  const baseCoins = Math.max(10, Math.min(30, accCoins + podiumBonus));
  const bondBonus = rank === 1 ? 150 : rank === 2 ? 90 : rank === 3 ? 40 : 0;
  const normalizedScore = Math.min(1000, Math.round(acc * 8.5) + bondBonus);

  let rankTitle = "Showcase Challenger";
  if (rank === 1) rankTitle = "Grand Showcase Champion";
  else if (rank === 2) rankTitle = "Silver Curio Medalist";
  else if (rank === 3) rankTitle = "Bronze Fossil Laureate";

  return {
    accuracy: acc,
    rankTitle,
    baseCoins,
    normalizedScore,
    kind: "complete"
  };
}

export class GameState {
  constructor() {
    this.mode = "solo"; // solo | multiplayer
    this.phase = "TITLE"; // TITLE | PLAYING | REVEAL_LOUPE | MOUNTING | WING_BANNER | FINISHED
    this.avatarId = "diggs";

    this.deckIndices = QUESTIONS.map((_, idx) => idx);
    this.deckPos = 0;
    this.isReexcavation = false;

    this.score = 0;
    this.streak = 0;
    this.bestStreak = 0;
    this.correctCount = 0;
    this.answeredCount = 0;
    this.vipDonorsCount = 0;
    this.feverCharge = 0;
    this.feverTurnsLeft = 0;
    this.soloMissCount = 0;

    // qid -> "correct" | "missed"
    this.questionOutcomes = {};
    // qid -> goofyPartId (for Solo mode comedy misses; cleared on re-excavation)
    this.questionGoofyParts = {};
    this.selectedOptionIndex = null;
    this.lastResult = null;
    this.completedWingsSeen = new Set();

    this._loadPersisted();
  }

  get isFeverActive() {
    return this.feverTurnsLeft > 0;
  }

  _loadPersisted() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === "object") {
        if (typeof parsed.avatarId === "string") this.avatarId = parsed.avatarId;
        if (parsed.questionOutcomes && typeof parsed.questionOutcomes === "object") {
          this.questionOutcomes = { ...parsed.questionOutcomes };
        }
        if (parsed.questionGoofyParts && typeof parsed.questionGoofyParts === "object") {
          this.questionGoofyParts = { ...parsed.questionGoofyParts };
        }
      }
    } catch {
      // ignore storage failure
    }
  }

  savePersisted() {
    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({
          avatarId: this.avatarId,
          questionOutcomes: this.questionOutcomes,
          questionGoofyParts: this.questionGoofyParts
        })
      );
    } catch {
      // ignore
    }
  }

  startSolo({ preserveOutcomes = false, questionIdFilter = null } = {}) {
    this.mode = "solo";
    this.phase = "PLAYING";
    this.score = 0;
    this.streak = 0;
    this.bestStreak = 0;
    this.correctCount = 0;
    this.answeredCount = 0;
    this.vipDonorsCount = 0;
    this.feverCharge = 0;
    this.feverTurnsLeft = 0;
    this.soloMissCount = 0;
    this.selectedOptionIndex = null;
    this.lastResult = null;
    this.completedWingsSeen = new Set();

    if (Array.isArray(questionIdFilter) && questionIdFilter.length > 0) {
      this.isReexcavation = true;
      this.deckIndices = QUESTIONS.reduce((acc, q, idx) => {
        if (questionIdFilter.includes(q.id)) acc.push(idx);
        return acc;
      }, []);
    } else {
      this.isReexcavation = false;
      this.deckIndices = QUESTIONS.map((_, idx) => idx);
      if (!preserveOutcomes) {
        this.questionOutcomes = {};
        this.questionGoofyParts = {};
      }
    }
    this.deckPos = 0;
  }

  startMultiplayerDeck({ lengthMode = "quick" } = {}) {
    this.mode = "multiplayer";
    this.phase = "PLAYING";
    this.isReexcavation = false;
    this.score = 0;
    this.streak = 0;
    this.bestStreak = 0;
    this.correctCount = 0;
    this.answeredCount = 0;
    this.vipDonorsCount = 0;
    this.feverCharge = 0;
    this.feverTurnsLeft = 0;
    this.selectedOptionIndex = null;
    this.lastResult = null;
    this.deckIndices =
      lengthMode === "full"
        ? QUESTIONS.map((_, idx) => idx)
        : QUICK_SHOWCASE_INDICES.slice();
    this.deckPos = 0;
  }

  get currentQuestion() {
    const qIdx = this.deckIndices[this.deckPos];
    return QUESTIONS[qIdx] || QUESTIONS[0];
  }

  get currentWing() {
    const q = this.currentQuestion;
    return WINGS[q.wingIndex] || WINGS[0];
  }

  get totalQuestions() {
    return this.deckIndices.length;
  }

  getWingLayerStates(wing) {
    return wing.questionIds.map((qid) => {
      const status = this.questionOutcomes[qid];
      if (status === "correct") return "gold";
      if (status === "missed") return "plaster";
      return "none";
    });
  }

  getWingGoofyParts(wing) {
    const out = [];
    for (const qid of wing.questionIds) {
      if (this.questionOutcomes[qid] === "missed" && this.questionGoofyParts[qid]) {
        out.push(this.questionGoofyParts[qid]);
      }
    }
    return out;
  }

  get currentFieldEvent() {
    return getFieldEventForQuestion(this.currentQuestion.id);
  }

  isWingRestored(wing) {
    return wing.questionIds.every((qid) => Boolean(this.questionOutcomes[qid]));
  }

  evaluateSelection(optionIndex, missCounter = 0, playerSeed = 0, { elapsedSec = 99 } = {}) {
    const q = this.currentQuestion;
    const isCorrect = optionIndex === q.answerIndex;
    const event = getFieldEventForQuestion(q.id);
    this.selectedOptionIndex = optionIndex;
    this.answeredCount += 1;

    let pointsEarned = 0;
    let speedBonus = 0;
    let speedLabel = "NO RUSH";
    let eventBonus = 0;
    let feverActivated = false;
    let feverMultiplier = this.isFeverActive ? 2 : 1;
    let donor = null;
    let goofyPart = null;

    if (isCorrect) {
      this.correctCount += 1;
      this.streak += 1;
      if (this.streak > this.bestStreak) this.bestStreak = this.streak;

      const speed = computeSpeedBonus(elapsedSec);
      speedBonus = speed.bonusPoints;
      speedLabel = speed.label;

      if (this.isFeverActive) {
        this.feverTurnsLeft = Math.max(0, this.feverTurnsLeft - 1);
        if (this.feverTurnsLeft === 0) {
          this.feverCharge = 0;
        }
      } else {
        this.feverCharge = Math.min(100, this.feverCharge + speed.feverGain);
        if (this.feverCharge >= 100) {
          this.feverTurnsLeft = FEVER_TURNS_DURATION;
          feverActivated = true;
          feverMultiplier = 2;
        }
      }

      const basePts = 100 + Math.min(60, (this.streak - 1) * 15);
      if (event) {
        eventBonus = event.bonusPoints;
      }

      pointsEarned = (basePts + speedBonus + eventBonus) * feverMultiplier;

      donor = pickVipDonorForStreak(this.streak);
      if (donor) {
        this.vipDonorsCount += 1;
        pointsEarned += donor.bonusPoints;
      }
      this.score += pointsEarned;
      if (this.mode === "solo") {
        this.questionOutcomes[q.id] = "correct";
        delete this.questionGoofyParts[q.id];
        this.savePersisted();
      }
    } else {
      this.streak = 0;
      this.feverCharge = 0;
      this.feverTurnsLeft = 0;
      feverMultiplier = 1;
      if (this.mode === "solo") {
        this.soloMissCount += 1;
        goofyPart = pickGoofyPart(this.soloMissCount - 1, q.id);
        if (this.questionOutcomes[q.id] !== "correct") {
          this.questionOutcomes[q.id] = "missed";
          this.questionGoofyParts[q.id] = goofyPart.id;
        }
        this.savePersisted();
      } else {
        goofyPart = pickGoofyPart(missCounter, playerSeed);
      }
    }

    this.phase = "REVEAL_LOUPE";
    this.lastResult = {
      question: q,
      selectedIndex: optionIndex,
      isCorrect,
      pointsEarned,
      speedBonus,
      speedLabel,
      event,
      eventBonus,
      feverActivated,
      feverMultiplier,
      donor,
      goofyPart
    };
    return this.lastResult;
  }

  advanceDeck() {
    this.selectedOptionIndex = null;
    this.lastResult = null;
    if (this.deckPos + 1 >= this.deckIndices.length) {
      this.phase = "FINISHED";
      return { finished: true, wingCompleted: null };
    }
    const prevWing = this.currentWing;
    this.deckPos += 1;
    const nextWing = this.currentWing;
    this.phase = "PLAYING";

    const wingChanged = this.mode === "solo" && !this.isReexcavation && prevWing.id !== nextWing.id;
    return {
      finished: false,
      wingCompleted: wingChanged ? prevWing : null
    };
  }
}
