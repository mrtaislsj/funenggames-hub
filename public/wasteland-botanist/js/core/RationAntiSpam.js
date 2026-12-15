// RationAntiSpam.js - Freshwater Rations & 2.0-Second Soil Contamination Warning Lockout Engine
// Strict Zero-SVG, Zero-Emoji module

export class RationAntiSpam {
  constructor() {
    this.freshwater = 100;
    this.soilVitality = 100;
    this.damageScale = 1;
    this.lockoutDurationMs = 2000;
    this.graceDurationMs = 350;
    this.dewShieldAvailable = false;
    this.dewShieldTriggered = false;

    this.questionLoadedAt = 0;
    this.contaminationUntil = 0;
    this.wrongTapsTotal = 0;
    this.wrongTapsCurrentQ = 0;
  }

  resetExpedition({
    hasDewShield = false,
    damageScale = 1,
    lockoutDurationMs = 2000
  } = {}) {
    this.freshwater = 100;
    this.soilVitality = 100;
    this.damageScale = Math.max(0.5, Number(damageScale) || 1);
    this.lockoutDurationMs = Math.max(1200, Number(lockoutDurationMs) || 2000);
    this.dewShieldAvailable = Boolean(hasDewShield);
    this.dewShieldTriggered = false;
    this.questionLoadedAt = 0;
    this.contaminationUntil = 0;
    this.wrongTapsTotal = 0;
    this.wrongTapsCurrentQ = 0;
  }

  onQuestionLoaded(now = Date.now()) {
    this.questionLoadedAt = Number(now) || Date.now();
    this.contaminationUntil = 0;
    this.wrongTapsCurrentQ = 0;
  }

  isGracePeriod(now = Date.now()) {
    return (Number(now) || Date.now()) - this.questionLoadedAt < this.graceDurationMs;
  }

  isContaminationActive(now = Date.now()) {
    return (Number(now) || Date.now()) < this.contaminationUntil;
  }

  getContaminationRemainingMs(now = Date.now()) {
    return Math.max(0, this.contaminationUntil - (Number(now) || Date.now()));
  }

  onIrrelevantTap(now = Date.now()) {
    const ts = Number(now) || Date.now();
    this.wrongTapsTotal += 1;
    this.wrongTapsCurrentQ += 1;

    const waterDrain = Math.max(6, Math.round(15 * this.damageScale));
    const soilDrain = Math.max(5, Math.round(12 * this.damageScale));

    this.freshwater = Math.max(0, this.freshwater - waterDrain);
    this.soilVitality = Math.max(0, this.soilVitality - soilDrain);
    this.contaminationUntil = ts + this.lockoutDurationMs;

    let shieldSaved = false;
    if (this.freshwater <= 0 && this.dewShieldAvailable && !this.dewShieldTriggered) {
      this.dewShieldAvailable = false;
      this.dewShieldTriggered = true;
      this.freshwater = 20;
      this.soilVitality = Math.max(20, this.soilVitality);
      shieldSaved = true;
    }

    return {
      waterDrain,
      soilDrain,
      lockoutMs: this.lockoutDurationMs,
      contaminationUntil: this.contaminationUntil,
      freshwater: this.freshwater,
      soilVitality: this.soilVitality,
      depleted: this.freshwater <= 0,
      shieldSaved
    };
  }

  onWrongVaultChoice() {
    const waterDrain = Math.max(6, Math.round(14 * this.damageScale));
    const soilDrain = Math.max(4, Math.round(10 * this.damageScale));

    this.freshwater = Math.max(0, this.freshwater - waterDrain);
    this.soilVitality = Math.max(0, this.soilVitality - soilDrain);

    let shieldSaved = false;
    if (this.freshwater <= 0 && this.dewShieldAvailable && !this.dewShieldTriggered) {
      this.dewShieldAvailable = false;
      this.dewShieldTriggered = true;
      this.freshwater = 20;
      this.soilVitality = Math.max(20, this.soilVitality);
      shieldSaved = true;
    }

    return {
      waterDrain,
      soilDrain,
      freshwater: this.freshwater,
      soilVitality: this.soilVitality,
      depleted: this.freshwater <= 0,
      shieldSaved
    };
  }

  rewardCleanPlot() {
    this.freshwater = Math.min(100, this.freshwater + 4);
    this.soilVitality = Math.min(100, this.soilVitality + 6);
  }

  emergencyCisternRefill() {
    this.freshwater = Math.max(this.freshwater, 75);
    this.soilVitality = Math.max(this.soilVitality, 80);
    this.contaminationUntil = 0;
  }
}
