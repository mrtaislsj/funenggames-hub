// CredibilityAntiSpam.js - Auction House Credibility Meter & 2.5s "Recalibrating Magnifier" Cooldown
// Strict Zero-SVG, Zero-Emoji module

export class CredibilityAntiSpam {
  constructor() {
    this.credibility = 100;
    this.tapDrain = 15;
    this.verdictDrain = 12;
    this.cooldownDurationMs = 2500;
    this.affidavitShieldReady = false;

    this.cooldownUntil = 0;
    this.wrongTapCountThisQ = 0;
    this.wrongVerdictCountThisQ = 0;
    this.totalWrongTaps = 0;
    this.totalWrongVerdicts = 0;
  }

  resetAppraisal({
    tapDrain = 15,
    verdictDrain = 12,
    cooldownMs = 2500,
    affidavitShield = false
  } = {}) {
    this.credibility = 100;
    this.tapDrain = tapDrain;
    this.verdictDrain = verdictDrain;
    this.cooldownDurationMs = cooldownMs;
    this.affidavitShieldReady = Boolean(affidavitShield);

    this.cooldownUntil = 0;
    this.wrongTapCountThisQ = 0;
    this.wrongVerdictCountThisQ = 0;
    this.totalWrongTaps = 0;
    this.totalWrongVerdicts = 0;
  }

  onQuestionLoaded() {
    this.wrongTapCountThisQ = 0;
    this.wrongVerdictCountThisQ = 0;
    this.cooldownUntil = 0;
  }

  isCooldownActive(now = Date.now()) {
    return now < this.cooldownUntil;
  }

  getRemainingCooldownMs(now = Date.now()) {
    return Math.max(0, this.cooldownUntil - now);
  }

  recordWrongClueTap(now = Date.now()) {
    this.wrongTapCountThisQ += 1;
    this.totalWrongTaps += 1;

    // Progressive anti-spam escalation on consecutive wild tapping within one question
    const extraPenalty = Math.min(6, (this.wrongTapCountThisQ - 1) * 2);
    const drain = this.tapDrain + extraPenalty;
    this.cooldownUntil = now + this.cooldownDurationMs;

    const hit = this._applyCredibilityLoss(drain);
    return {
      credibilityDrain: hit.actualDrain,
      cooldownMs: this.cooldownDurationMs,
      shieldSaved: hit.shieldSaved,
      depleted: hit.depleted,
      credibility: this.credibility
    };
  }

  recordWrongVerdict() {
    this.wrongVerdictCountThisQ += 1;
    this.totalWrongVerdicts += 1;
    const hit = this._applyCredibilityLoss(this.verdictDrain);
    return {
      credibilityDrain: hit.actualDrain,
      shieldSaved: hit.shieldSaved,
      depleted: hit.depleted,
      credibility: this.credibility
    };
  }

  restoreCredibility(amount = 0) {
    this.credibility = Math.min(100, Math.max(0, this.credibility + Math.round(amount)));
    return this.credibility;
  }

  emergencyAffidavitRestore() {
    this.credibility = 65;
    this.cooldownUntil = 0;
    return this.credibility;
  }

  _applyCredibilityLoss(amount) {
    const next = this.credibility - amount;
    if (next <= 0) {
      if (this.affidavitShieldReady) {
        this.affidavitShieldReady = false;
        const actualDrain = Math.max(0, this.credibility - 15);
        this.credibility = 15;
        return { actualDrain, shieldSaved: true, depleted: false };
      }
      const actualDrain = this.credibility;
      this.credibility = 0;
      return { actualDrain, shieldSaved: false, depleted: true };
    }
    this.credibility = next;
    return { actualDrain: amount, shieldSaved: false, depleted: false };
  }
}
