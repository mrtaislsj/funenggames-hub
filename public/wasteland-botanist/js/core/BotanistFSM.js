// BotanistFSM.js - Finite State Machine for Wasteland Botanist Close-Reading RPG
// Strict Zero-SVG, Zero-Emoji module

import { BIOME_PLOTS, HEIRLOOM_CATALOG } from "../../data/passage_may_alice.js";
import { RationAntiSpam } from "./RationAntiSpam.js";
import { calculateStageReward, computeHarvestGrade, getUpgradeStats } from "./BotanistMath.js";

export const STATES = {
  OUTPOST: "OUTPOST",
  EVIDENCE_SCAN: "EVIDENCE_SCAN",
  VAULT_OPEN: "VAULT_OPEN",
  EMERGENCY_REFILL: "EMERGENCY_REFILL",
  HARVEST_AUDIT: "HARVEST_AUDIT"
};

export function isTrueFalseQuestion(q) {
  if (!q) return false;
  if (q.skipEvidence === true) return true;
  if (/true\s*\/?\s*false/i.test(String(q.skill || ""))) return true;
  return /which\b.*?\bis\s+(not\s+)?(true|false)\b/i.test(String(q.prompt || ""));
}

export class BotanistFSM {
  constructor() {
    this.state = STATES.OUTPOST;
    this.antiSpam = new RationAntiSpam();
    this.expedition = null;
    this.upgradeStats = getUpgradeStats({});

    this.qIndex = 0;
    this.streak = 0;
    this.maxStreak = 0;
    this.xpEarned = 0;
    this.creditsEarned = 0;
    this.coinsEarned = 0;
    this.firstTryMcCount = 0;

    this.pulseCharges = 0;
    this.filterCharges = 0;
    this.pulseActiveParagraphId = null;

    this.foundSentenceIds = new Set();
    this.referenceSentenceId = null;
    this.clearedSentenceMap = new Map();
    this.contaminatedSentenceIds = new Set();
    this.eliminatedOptions = new Set();

    this.restoredBiomes = [];
    this.unlockedHeirlooms = new Set();
    this.newlyUnlockedHeirlooms = [];
    this.activePassiveHint = null;
    this.questionLogs = [];
  }

  startExpedition(expedition, upgrades = {}, savedHeirlooms = []) {
    this.expedition = expedition;
    this.upgradeStats = getUpgradeStats(upgrades);
    this.antiSpam.resetExpedition({
      hasDewShield: this.upgradeStats.dewShield,
      damageScale: this.upgradeStats.damageScale,
      lockoutDurationMs: this.upgradeStats.lockoutMs
    });

    this.qIndex = 0;
    this.streak = 0;
    this.maxStreak = 0;
    this.xpEarned = 0;
    this.creditsEarned = 0;
    this.coinsEarned = 0;
    this.firstTryMcCount = 0;

    this.pulseCharges = this.upgradeStats.pulseCharges;
    this.filterCharges = this.upgradeStats.filterCharges;
    this.pulseActiveParagraphId = null;

    this.clearedSentenceMap.clear();
    this.contaminatedSentenceIds.clear();
    this.restoredBiomes = [];
    this.unlockedHeirlooms = new Set(Array.isArray(savedHeirlooms) ? savedHeirlooms : []);
    this.newlyUnlockedHeirlooms = [];
    this.questionLogs = [];

    this._enterQuestion(0);
    return this.getSnapshot();
  }

  get currentQuestion() {
    return this.expedition?.questions?.[this.qIndex] || null;
  }

  _findSentenceParagraphId(sentenceId) {
    if (!this.expedition?.paragraphs || !sentenceId) return null;
    for (const p of this.expedition.paragraphs) {
      if (p.sentences.some((s) => s.id === sentenceId)) return p.id;
    }
    return null;
  }

  _resolvePassiveHint(q) {
    if (!q || !q.isInference) return null;
    const hasSeed = this.unlockedHeirlooms.size > 0;
    if (!hasSeed && !this.upgradeStats.starterResonance) return null;

    const latestSeedId = Array.from(this.unlockedHeirlooms).pop();
    const seedMeta =
      HEIRLOOM_CATALOG.find((h) => h.id === latestSeedId) || {
        id: "seed_mycelium_relay",
        name: "Mycelium Relay Spore",
        code: "SYS-MYC"
      };

    return {
      seedId: seedMeta.id,
      seedName: seedMeta.name,
      seedCode: seedMeta.code,
      paragraphId: q.passiveHintParagraphId || this._findSentenceParagraphId(q.requiredSentenceIds?.[0]),
      text: q.passiveHintText || "HEIRLOOM RESONANCE: Inspect the glowing journal entry carefully."
    };
  }

  _enterQuestion(idx, now = Date.now()) {
    this.qIndex = idx;
    this.foundSentenceIds.clear();
    this.referenceSentenceId = null;
    this.contaminatedSentenceIds.clear();
    this.eliminatedOptions.clear();
    this.pulseActiveParagraphId = null;
    this.antiSpam.onQuestionLoaded(now);

    const q = this.currentQuestion;
    this.activePassiveHint = this._resolvePassiveHint(q);

    if (isTrueFalseQuestion(q)) {
      this.state = STATES.VAULT_OPEN;
    } else {
      this.state = STATES.EVIDENCE_SCAN;
    }
  }

  tapSentence(sentenceId, now = Date.now()) {
    const q = this.currentQuestion;
    if (!q || !sentenceId) {
      return { ignored: true, snapshot: this.getSnapshot(now) };
    }

    if (this.state === STATES.EMERGENCY_REFILL || this.state === STATES.HARVEST_AUDIT) {
      return { blocked: true, snapshot: this.getSnapshot(now) };
    }

    // When latches are already open (including True/False Q9-Q10), sentence taps act as harmless reading bookmarks
    if (this.state === STATES.VAULT_OPEN) {
      this.referenceSentenceId = this.referenceSentenceId === sentenceId ? null : sentenceId;
      return {
        referenceBookmark: true,
        sentenceId,
        snapshot: this.getSnapshot(now)
      };
    }

    if (this.antiSpam.isContaminationActive(now)) {
      return {
        contaminationLocked: true,
        remainingMs: this.antiSpam.getContaminationRemainingMs(now),
        snapshot: this.getSnapshot(now)
      };
    }

    const anyList = Array.isArray(q.anyOfSentenceIds) && q.anyOfSentenceIds.length > 0 ? q.anyOfSentenceIds : null;
    const reqList = Array.isArray(q.requiredSentenceIds) ? q.requiredSentenceIds : [];

    const isValid = anyList ? anyList.includes(sentenceId) : reqList.includes(sentenceId);

    if (isValid) {
      this.foundSentenceIds.add(sentenceId);
      const allFound = anyList
        ? this.foundSentenceIds.size >= 1
        : reqList.every((id) => this.foundSentenceIds.has(id));

      if (allFound) {
        this.state = STATES.VAULT_OPEN;
        this.clearedSentenceMap.set(q.id, sentenceId);
      }

      return {
        valid: true,
        allFound,
        sentenceId,
        message: allFound
          ? "SOIL EVIDENCE VERIFIED // SEED-VAULT LATCHES RETRACTED!"
          : "PARTIAL EVIDENCE LOGGED // TAP REMAINING PROOF LINE.",
        snapshot: this.getSnapshot(now)
      };
    }

    // Wrong / careless tap -> drains Freshwater Rations & triggers 2.0s Soil Contamination Warning lockout
    this.contaminatedSentenceIds.add(sentenceId);
    const penalty = this.antiSpam.onIrrelevantTap(now);
    if (penalty.depleted) {
      this.state = STATES.EMERGENCY_REFILL;
    }

    const customNote =
      q.redHerrings?.[sentenceId] ||
      "CONTAMINATION ALERT: That line does not verify this seed-vault requirement. Freshwater Rations lost!";

    return {
      valid: false,
      sentenceId,
      waterDrain: penalty.waterDrain,
      soilDrain: penalty.soilDrain,
      lockoutMs: penalty.lockoutMs,
      shieldSaved: penalty.shieldSaved,
      depleted: penalty.depleted,
      message: customNote,
      snapshot: this.getSnapshot(now)
    };
  }

  attemptOption(optionIndex, now = Date.now()) {
    const q = this.currentQuestion;
    if (!q) return { blocked: true, snapshot: this.getSnapshot(now) };

    if (this.state !== STATES.VAULT_OPEN) {
      return {
        blocked: true,
        reason: "SEED-VAULT LOCKED // Tap the proving sentence in the diary first!",
        snapshot: this.getSnapshot(now)
      };
    }

    const idx = Number(optionIndex);
    if (this.eliminatedOptions.has(idx)) {
      return {
        blocked: true,
        reason: "Option already quarantined as toxic.",
        snapshot: this.getSnapshot(now)
      };
    }

    if (idx === q.correctIndex) {
      const firstTryMc = this.eliminatedOptions.size === 0;
      if (firstTryMc) this.firstTryMcCount += 1;

      this.streak += 1;
      if (this.streak > this.maxStreak) this.maxStreak = this.streak;
      this.antiSpam.rewardCleanPlot();

      const reward = calculateStageReward({
        firstTryMc,
        wrongTapsOnQ: this.antiSpam.wrongTapsCurrentQ,
        streak: this.streak,
        creditMultiplier: this.upgradeStats.creditMultiplier
      });

      this.xpEarned += reward.xp;
      this.creditsEarned += reward.credits;
      this.coinsEarned += reward.coins;

      // Grow biome plot on Outpost Map
      const plotMeta = BIOME_PLOTS[q.plotIndex] || BIOME_PLOTS[this.qIndex] || null;
      if (plotMeta && !this.restoredBiomes.some((b) => b.id === plotMeta.id)) {
        this.restoredBiomes.push(plotMeta);
      }

      // Unlock rare Heirloom Seed if scheduled for this stage
      let unlockedHeirloom = null;
      if (q.heirloomRewardId) {
        const seedMeta = HEIRLOOM_CATALOG.find((h) => h.id === q.heirloomRewardId) || null;
        if (seedMeta) {
          if (!this.unlockedHeirlooms.has(seedMeta.id)) {
            this.newlyUnlockedHeirlooms.push(seedMeta);
          }
          this.unlockedHeirlooms.add(seedMeta.id);
          unlockedHeirloom = seedMeta;
        }
      }

      this.questionLogs.push({
        id: q.id,
        number: q.number,
        prompt: q.prompt,
        chosenOption: q.options[idx],
        skill: q.skill,
        skippedEvidence: isTrueFalseQuestion(q),
        firstTryMc,
        wrongTaps: this.antiSpam.wrongTapsCurrentQ,
        explanation: q.explanation,
        biomeName: plotMeta?.name || q.biomeName
      });

      const nextIdx = this.qIndex + 1;
      const expeditionComplete = nextIdx >= (this.expedition?.questions?.length || 0);

      if (expeditionComplete) {
        this.state = STATES.HARVEST_AUDIT;
      } else {
        this._enterQuestion(nextIdx, now);
      }

      return {
        correct: true,
        firstTryMc,
        reward,
        grownBiome: plotMeta,
        unlockedHeirloom,
        explanation: q.explanation,
        expeditionComplete,
        snapshot: this.getSnapshot(now)
      };
    }

    // Wrong multiple-choice selection
    this.eliminatedOptions.add(idx);
    this.streak = 0;
    const penalty = this.antiSpam.onWrongVaultChoice();
    if (penalty.depleted) {
      this.state = STATES.EMERGENCY_REFILL;
    }

    return {
      correct: false,
      optionIndex: idx,
      waterDrain: penalty.waterDrain,
      soilDrain: penalty.soilDrain,
      shieldSaved: penalty.shieldSaved,
      depleted: penalty.depleted,
      message: "TOXIC GRAFT REJECTED // Freshwater Rations lost. Re-check the diary clue!",
      snapshot: this.getSnapshot(now)
    };
  }

  useMyceliumPulse(now = Date.now()) {
    const q = this.currentQuestion;
    if (!q || this.pulseCharges <= 0) {
      return { ok: false, reason: "No Mycelium Pulse charges remaining.", snapshot: this.getSnapshot(now) };
    }
    const targetSentenceId = (q.anyOfSentenceIds && q.anyOfSentenceIds[0]) || q.requiredSentenceIds?.[0];
    const pId = q.passiveHintParagraphId || this._findSentenceParagraphId(targetSentenceId) || "p1";
    if (this.pulseActiveParagraphId === pId) {
      return { ok: false, reason: "Mycelium Pulse already highlighting target journal entry.", snapshot: this.getSnapshot(now) };
    }
    this.pulseCharges -= 1;
    this.pulseActiveParagraphId = pId;
    return {
      ok: true,
      paragraphId: pId,
      message: `MYCELIUM PULSE ACTIVE // Root sensors locked onto ${pId.toUpperCase()}!`,
      snapshot: this.getSnapshot(now)
    };
  }

  useBlightFilter(now = Date.now()) {
    const q = this.currentQuestion;
    if (!q || this.filterCharges <= 0) {
      return { ok: false, reason: "No Blight Filter charges remaining.", snapshot: this.getSnapshot(now) };
    }
    if (this.state !== STATES.VAULT_OPEN) {
      return {
        ok: false,
        reason: "Unlatch the Seed Vault first before filtering toxic seed choices!",
        snapshot: this.getSnapshot(now)
      };
    }
    const candidates = q.options
      .map((_, i) => i)
      .filter((i) => i !== q.correctIndex && !this.eliminatedOptions.has(i));
    if (candidates.length === 0) {
      return { ok: false, reason: "No remaining wrong options to quarantine.", snapshot: this.getSnapshot(now) };
    }

    const pick = candidates[0];
    this.filterCharges -= 1;
    this.eliminatedOptions.add(pick);
    return {
      ok: true,
      eliminatedIndex: pick,
      message: `BLIGHT FILTER DEPLOYED // Option ${String.fromCharCode(65 + pick)} quarantined!`,
      snapshot: this.getSnapshot(now)
    };
  }

  resumeFromEmergencyRefill(now = Date.now()) {
    this.antiSpam.emergencyCisternRefill();
    const q = this.currentQuestion;
    const anyList = Array.isArray(q?.anyOfSentenceIds) && q.anyOfSentenceIds.length > 0 ? q.anyOfSentenceIds : null;
    const reqList = Array.isArray(q?.requiredSentenceIds) ? q.requiredSentenceIds : [];
    const alreadyUnlocked =
      isTrueFalseQuestion(q) ||
      (anyList ? this.foundSentenceIds.size >= 1 : reqList.every((id) => this.foundSentenceIds.has(id)));

    this.state = alreadyUnlocked ? STATES.VAULT_OPEN : STATES.EVIDENCE_SCAN;
    return this.getSnapshot(now);
  }

  returnToOutpost() {
    this.state = STATES.OUTPOST;
    return this.getSnapshot();
  }

  getHarvestSummary() {
    const totalQuestions = this.expedition?.questions?.length || 10;
    const gradeInfo = computeHarvestGrade({
      firstTryCount: this.firstTryMcCount,
      totalQuestions,
      freshwater: this.antiSpam.freshwater,
      wrongTapsTotal: this.antiSpam.wrongTapsTotal
    });

    return {
      grade: gradeInfo.grade,
      gradeLabel: gradeInfo.label,
      firstTryCount: this.firstTryMcCount,
      totalQuestions,
      freshwaterRemaining: this.antiSpam.freshwater,
      soilRemaining: this.antiSpam.soilVitality,
      wrongTapsTotal: this.antiSpam.wrongTapsTotal,
      maxStreak: this.maxStreak,
      xpEarned: this.xpEarned,
      creditsEarned: this.creditsEarned,
      coinsEarned: this.coinsEarned,
      biomesRestored: [...this.restoredBiomes],
      restorationPct: Math.round((this.restoredBiomes.length / totalQuestions) * 100),
      unlockedHeirlooms: HEIRLOOM_CATALOG.filter((h) => this.unlockedHeirlooms.has(h.id)),
      newlyUnlockedHeirlooms: [...this.newlyUnlockedHeirlooms],
      questionLogs: [...this.questionLogs]
    };
  }

  getSnapshot(now = Date.now()) {
    const q = this.currentQuestion;
    const totalQ = this.expedition?.questions?.length || 10;
    return {
      state: this.state,
      qIndex: this.qIndex,
      totalQuestions: totalQ,
      question: q,
      skipEvidence: isTrueFalseQuestion(q),
      freshwater: this.antiSpam.freshwater,
      soilVitality: this.antiSpam.soilVitality,
      contaminationActive: this.antiSpam.isContaminationActive(now),
      contaminationRemainingMs: this.antiSpam.getContaminationRemainingMs(now),
      streak: this.streak,
      maxStreak: this.maxStreak,
      xpEarned: this.xpEarned,
      creditsEarned: this.creditsEarned,
      coinsEarned: this.coinsEarned,
      pulseCharges: this.pulseCharges,
      filterCharges: this.filterCharges,
      pulseActiveParagraphId: this.pulseActiveParagraphId,
      activePassiveHint: this.activePassiveHint,
      foundSentenceIds: Array.from(this.foundSentenceIds),
      referenceSentenceId: this.referenceSentenceId,
      contaminatedSentenceIds: Array.from(this.contaminatedSentenceIds),
      eliminatedOptions: Array.from(this.eliminatedOptions),
      restoredBiomes: [...this.restoredBiomes],
      restorationPct: Math.round((this.restoredBiomes.length / totalQ) * 100),
      unlockedHeirloomIds: Array.from(this.unlockedHeirlooms)
    };
  }
}
