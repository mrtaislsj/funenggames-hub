// AntiSpamClock.js - Play-Clock Seconds, Timeouts, Escalating Spam Penalty & 2.0s Crowd-Boo Lockout
// Strict Zero-SVG, Zero-Emoji module

export class AntiSpamClock {
  constructor() {
    this.reset({});
  }

  reset(stats = {}) {
    this.maxPlayClock = stats.maxPlayClock || 100;
    this.playClock = this.maxPlayClock;
    this.maxTimeouts = stats.maxTimeouts || 3;
    this.timeouts = this.maxTimeouts;
    this.clockPenaltyScale = stats.clockPenaltyScale || 1.0;
    this.booDurationMs = stats.booDurationMs || 2000;
    this.clutchSaveAvailable = Boolean(stats.clutchSaveAvailable);
    this.clutchSaveUsed = false;

    this.booLockUntilMs = 0;
    this.lastWrongTapMs = -99999;
    this.spamChain = 0;
  }

  isBooLocked(nowMs = Date.now()) {
    return nowMs < this.booLockUntilMs;
  }

  getBooRemainingMs(nowMs = Date.now()) {
    return Math.max(0, this.booLockUntilMs - nowMs);
  }

  restoreClock(seconds = 0) {
    const add = Math.max(0, Math.round(Number(seconds) || 0));
    this.playClock = Math.min(this.maxPlayClock, this.playClock + add);
    return this.playClock;
  }

  refillOvertimeCheckpoint() {
    this.playClock = Math.max(65, Math.round(this.maxPlayClock * 0.65));
    this.timeouts = Math.max(1, this.timeouts, Math.min(this.maxTimeouts, 2));
    this.booLockUntilMs = 0;
    this.spamChain = 0;
  }

  registerWrongSentenceTap(nowMs = Date.now()) {
    if (nowMs - this.lastWrongTapMs <= 4500) {
      this.spamChain += 1;
    } else {
      this.spamChain = 0;
    }
    this.lastWrongTapMs = nowMs;

    let timeoutBurned = 0;
    let zeroTimeoutExtraClock = 0;
    if (this.timeouts > 0) {
      this.timeouts -= 1;
      timeoutBurned = 1;
    } else {
      zeroTimeoutExtraClock = 6;
    }

    const rawDrain = 14 + this.spamChain * 4 + zeroTimeoutExtraClock;
    const clockDrain = Math.max(4, Math.round(rawDrain * this.clockPenaltyScale));
    this.playClock = Math.max(0, this.playClock - clockDrain);

    this.booLockUntilMs = nowMs + this.booDurationMs;

    let clutchSaved = false;
    if (this.playClock <= 0 && this.clutchSaveAvailable && !this.clutchSaveUsed) {
      this.clutchSaveUsed = true;
      this.playClock = 30;
      clutchSaved = true;
    }

    return {
      clockDrain,
      timeoutBurned,
      booMs: this.booDurationMs,
      spamChain: this.spamChain,
      clutchSaved,
      clockExpired: this.playClock <= 0
    };
  }

  registerWrongPlayCall() {
    const clockDrain = Math.max(5, Math.round(12 * this.clockPenaltyScale));
    this.playClock = Math.max(0, this.playClock - clockDrain);

    let clutchSaved = false;
    if (this.playClock <= 0 && this.clutchSaveAvailable && !this.clutchSaveUsed) {
      this.clutchSaveUsed = true;
      this.playClock = 30;
      clutchSaved = true;
    }

    return {
      clockDrain,
      clutchSaved,
      clockExpired: this.playClock <= 0
    };
  }
}
