// VitalsAntiSpam.js — Multi-layer Vitals Flatline Anti-Spam & Pacing Engine
export class VitalsAntiSpam {
  constructor() {
    this.resetShift();
  }

  resetShift() {
    this.stability = 100;
    this.consecutiveBadTaps = 0;
    this.lockoutUntil = 0;
    this.lockedMcClicks = 0;
    this.questionLoadedAt = performance.now();
    this.hastyFlagged = false;
    this.reReadUntil = 0;
    this.wrongTapCountThisQ = 0;
    this.wrongMcCountThisQ = 0;
    this.defibUsed = false;
  }

  onQuestionLoaded() {
    this.questionLoadedAt = performance.now();
    this.lockedMcClicks = 0;
    this.hastyFlagged = false;
    this.wrongTapCountThisQ = 0;
    this.wrongMcCountThisQ = 0;
    this.reReadUntil = 0;
  }

  isChartLocked(now = performance.now()) {
    return now < this.lockoutUntil;
  }

  getLockoutRemainingMs(now = performance.now()) {
    return Math.max(0, this.lockoutUntil - now);
  }

  isReReadGated(now = performance.now()) {
    return now < this.reReadUntil;
  }

  recordLockedMcAttempt() {
    this.lockedMcClicks += 1;
    let penalty = 0;
    if (this.lockedMcClicks >= 3) {
      penalty = 5;
      this.applyDamage(penalty);
    }
    return {
      clicks: this.lockedMcClicks,
      penalty,
      stability: this.stability,
      flatline: this.stability <= 0
    };
  }

  checkDwellTime(now = performance.now()) {
    const elapsed = now - this.questionLoadedAt;
    if (elapsed < 1500) {
      this.hastyFlagged = true;
      return { hasty: true, elapsedMs: elapsed };
    }
    return { hasty: false, elapsedMs: elapsed };
  }

  recordWrongSentenceTap(isRedHerring = false, now = performance.now()) {
    this.wrongTapCountThisQ += 1;
    this.consecutiveBadTaps += 1;
    const damage = 15;
    this.applyDamage(damage);

    // Escalating Bio-Scanner Lockout: 2.0s -> 4.0s -> 6.0s on consecutive wrong taps
    let lockoutMs = 0;
    if (this.consecutiveBadTaps >= 2) {
      const tier = Math.min(3, this.consecutiveBadTaps - 1);
      lockoutMs = tier * 2000; // 2000 -> 4000 -> 6000
      this.lockoutUntil = now + lockoutMs;
    }

    return {
      damage,
      isRedHerring,
      lockoutMs,
      stability: this.stability,
      flatline: this.stability <= 0
    };
  }

  recordValidSentenceTap() {
    const firstTap = this.wrongTapCountThisQ === 0;
    this.consecutiveBadTaps = 0;
    return { firstTap, hasty: this.hastyFlagged };
  }

  recordWrongMcChoice(now = performance.now()) {
    this.wrongMcCountThisQ += 1;
    const damage = 25;
    this.applyDamage(damage);
    this.reReadUntil = now + 2500;
    return {
      damage,
      reReadMs: 2500,
      stability: this.stability,
      flatline: this.stability <= 0
    };
  }

  applyDamage(amount) {
    this.stability = Math.max(0, this.stability - amount);
  }

  heal(amount) {
    this.stability = Math.min(100, this.stability + amount);
    return this.stability;
  }

  resetLockoutEscalation() {
    this.consecutiveBadTaps = 0;
    this.lockoutUntil = 0;
  }

  triggerDefibSave() {
    if (this.defibUsed) return false;
    this.defibUsed = true;
    this.stability = 15;
    return true;
  }
}
