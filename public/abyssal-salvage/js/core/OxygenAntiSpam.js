// OxygenAntiSpam.js - Oxygen & Battery Reserves + 2-Second Sonar Interference Static Engine
// Strict Zero-SVG, Zero-Emoji module

const nowDefault = () => (typeof performance !== "undefined" ? performance.now() : Date.now());

export class OxygenAntiSpam {
  constructor() {
    this.resetDive();
  }

  resetDive({ hasEmergencyBubble = false, damageScale = 1.0, staticDurationMs = 2000 } = {}) {
    this.oxygen = 100;
    this.battery = 100;
    this.hasEmergencyBubble = Boolean(hasEmergencyBubble);
    this.damageScale = Number(damageScale) || 1.0;
    this.staticDurationMs = Number(staticDurationMs) || 2000;
    this.emergencyBubbleUsed = false;
    this.emergencySurfaceCount = 0;

    this.staticUntil = 0;
    this.reReadUntil = 0;
    this.questionLoadedAt = nowDefault();
    this.hastyFlagged = false;
    this.lockedMcClicks = 0;
    this.wrongTapCountThisQ = 0;
    this.wrongMcCountThisQ = 0;
    this.totalWrongTaps = 0;
    this.totalWrongMc = 0;
  }

  onQuestionLoaded(now = nowDefault()) {
    this.questionLoadedAt = now;
    this.hastyFlagged = false;
    this.lockedMcClicks = 0;
    this.wrongTapCountThisQ = 0;
    this.wrongMcCountThisQ = 0;
    this.reReadUntil = 0;
  }

  isStaticActive(now = nowDefault()) {
    return now < this.staticUntil;
  }

  getStaticRemainingMs(now = nowDefault()) {
    return Math.max(0, this.staticUntil - now);
  }

  isReReadGated(now = nowDefault()) {
    return now < this.reReadUntil;
  }

  checkDwellTime(now = nowDefault()) {
    const elapsed = now - this.questionLoadedAt;
    if (elapsed < 1100) {
      this.hastyFlagged = true;
      return { hasty: true, elapsedMs: elapsed };
    }
    return { hasty: false, elapsedMs: elapsed };
  }

  recordValidEvidenceTap() {
    return {
      firstTap: this.wrongTapCountThisQ === 0,
      hasty: this.hastyFlagged
    };
  }

  recordGentleEchoTap() {
    const batDrain = Math.max(2, Math.round(4 * this.damageScale));
    this.battery = Math.max(0, this.battery - batDrain);
    return {
      o2Drain: 0,
      batDrain,
      staticMs: 0,
      oxygen: this.oxygen,
      battery: this.battery,
      surfaced: false
    };
  }

  recordIrrelevantTap(now = nowDefault()) {
    this.wrongTapCountThisQ += 1;
    this.totalWrongTaps += 1;
    const o2Drain = Math.max(5, Math.round(14 * this.damageScale));
    const batDrain = Math.max(4, Math.round(12 * this.damageScale));
    this.staticUntil = now + this.staticDurationMs;
    const outcome = this._applyReserveDrain(o2Drain, batDrain);
    return {
      o2Drain,
      batDrain,
      staticMs: this.staticDurationMs,
      oxygen: this.oxygen,
      battery: this.battery,
      bubbleSaved: outcome.bubbleSaved,
      surfaced: outcome.surfaced
    };
  }

  recordLockedOptionClick() {
    this.lockedMcClicks += 1;
    let o2Drain = 0;
    let batDrain = 0;
    if (this.lockedMcClicks >= 3) {
      batDrain = Math.max(2, Math.round(5 * this.damageScale));
      if (this.lockedMcClicks >= 4) {
        o2Drain = Math.max(2, Math.round(4 * this.damageScale));
      }
    }
    const outcome = this._applyReserveDrain(o2Drain, batDrain);
    return {
      clicks: this.lockedMcClicks,
      o2Drain,
      batDrain,
      oxygen: this.oxygen,
      battery: this.battery,
      bubbleSaved: outcome.bubbleSaved,
      surfaced: outcome.surfaced
    };
  }

  recordWrongMcChoice(now = nowDefault()) {
    this.wrongMcCountThisQ += 1;
    this.totalWrongMc += 1;
    const o2Drain = Math.max(8, Math.round(20 * this.damageScale));
    const batDrain = Math.max(5, Math.round(10 * this.damageScale));
    this.reReadUntil = now + 1800;
    const outcome = this._applyReserveDrain(o2Drain, batDrain);
    return {
      o2Drain,
      batDrain,
      reReadMs: 1800,
      oxygen: this.oxygen,
      battery: this.battery,
      bubbleSaved: outcome.bubbleSaved,
      surfaced: outcome.surfaced
    };
  }

  spendBattery(cost) {
    if (this.battery < cost) return false;
    this.battery = Math.max(0, this.battery - cost);
    return true;
  }

  restoreReserves(o2Gain = 0, batGain = 0) {
    this.oxygen = Math.min(100, this.oxygen + Math.max(0, o2Gain));
    this.battery = Math.min(100, this.battery + Math.max(0, batGain));
  }

  recoverFromEmergencySurface() {
    this.emergencySurfaceCount += 1;
    this.oxygen = Math.max(this.oxygen, 60);
    this.battery = Math.max(this.battery, 60);
    this.staticUntil = 0;
    this.reReadUntil = 0;
    this.lockedMcClicks = 0;
  }

  _applyReserveDrain(o2Drain, batDrain) {
    this.oxygen = Math.max(0, this.oxygen - o2Drain);
    this.battery = Math.max(0, this.battery - batDrain);
    if (this.oxygen <= 0) {
      if (this.hasEmergencyBubble && !this.emergencyBubbleUsed) {
        this.emergencyBubbleUsed = true;
        this.oxygen = 28;
        this.battery = Math.max(this.battery, 25);
        return { bubbleSaved: true, surfaced: false };
      }
      return { bubbleSaved: false, surfaced: true };
    }
    return { bubbleSaved: false, surfaced: false };
  }
}
