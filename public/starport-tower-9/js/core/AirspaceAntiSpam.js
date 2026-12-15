// AirspaceAntiSpam.js - Airspace Congestion, 2-Second Radio Squelch Lockout & Safety Rating Engine
// Strict Zero-SVG, Zero-Emoji module

export class AirspaceAntiSpam {
  constructor() {
    this.resetShift();
  }

  resetShift({
    squelchDurationMs = 2000,
    congestionScale = 1.0,
    safetyScale = 1.0,
    hasEmergencyStabilizer = false
  } = {}) {
    this.congestion = 0; // 0% (clear sky) -> 100% (gridlock)
    this.safetyRating = 100; // 100% (pristine) -> 0% (grounded)
    this.squelchDurationMs = squelchDurationMs;
    this.congestionScale = congestionScale;
    this.safetyScale = safetyScale;
    this.emergencyStabilizerAvailable = Boolean(hasEmergencyStabilizer);
    this.emergencyStabilizerTriggered = false;

    this.squelchUntil = 0;
    this.questionLoadedAt = 0;
    this.wrongLineTaps = 0;
    this.diversions = 0;
  }

  onQuestionLoaded(now = Date.now()) {
    this.questionLoadedAt = Number(now) || 0;
  }

  isSquelchActive(now = Date.now()) {
    return (Number(now) || 0) < this.squelchUntil;
  }

  getSquelchRemainingMs(now = Date.now()) {
    return Math.max(0, this.squelchUntil - (Number(now) || 0));
  }

  checkRapidRush(now = Date.now()) {
    const elapsed = (Number(now) || 0) - this.questionLoadedAt;
    return elapsed >= 0 && elapsed < 450;
  }

  recordValidEvidenceTap() {
    // Clearing valid telemetry relieves a small slice of airspace congestion
    this.congestion = Math.max(0, this.congestion - 4);
  }

  recordWrongLineTap(now = Date.now()) {
    const ts = Number(now) || 0;
    this.wrongLineTaps += 1;
    const baseSpike = 18;
    const spike = Math.max(6, Math.round(baseSpike * this.congestionScale));
    this.congestion = Math.min(100, this.congestion + spike);
    this.squelchUntil = ts + this.squelchDurationMs;

    let holdingPatternRequired = false;
    let stabilizerUsed = false;

    if (this.congestion >= 100) {
      if (this.emergencyStabilizerAvailable && !this.emergencyStabilizerTriggered) {
        this.emergencyStabilizerTriggered = true;
        this.congestion = 62;
        stabilizerUsed = true;
      } else {
        holdingPatternRequired = true;
      }
    }

    return {
      congestionSpike: spike,
      squelchMs: this.squelchDurationMs,
      congestion: this.congestion,
      safetyRating: this.safetyRating,
      holdingPatternRequired,
      stabilizerUsed
    };
  }

  recordShipDiversion(now = Date.now()) {
    this.diversions += 1;
    const rushed = this.checkRapidRush(now);
    const baseDrop = rushed ? 26 : 20;
    const safetyDrop = Math.max(8, Math.round(baseDrop * this.safetyScale));
    this.safetyRating = Math.max(0, this.safetyRating - safetyDrop);
    this.congestion = Math.min(100, this.congestion + Math.max(4, Math.round(8 * this.congestionScale)));

    let holdingPatternRequired = false;
    let stabilizerUsed = false;

    if (this.safetyRating <= 0 || this.congestion >= 100) {
      if (this.emergencyStabilizerAvailable && !this.emergencyStabilizerTriggered) {
        this.emergencyStabilizerTriggered = true;
        this.safetyRating = Math.max(38, this.safetyRating);
        this.congestion = Math.min(68, this.congestion);
        stabilizerUsed = true;
      } else {
        holdingPatternRequired = true;
      }
    }

    return {
      safetyDrop,
      rushed,
      safetyRating: this.safetyRating,
      congestion: this.congestion,
      diversions: this.diversions,
      holdingPatternRequired,
      stabilizerUsed
    };
  }

  stabilizeHoldingPattern() {
    this.congestion = 25;
    this.safetyRating = 75;
    this.squelchUntil = 0;
  }
}
