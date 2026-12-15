// ShiftDebriefView.js - End-of-Shift Concierge Evaluation, Missed Rule Review & Hub Coin Payout
// Zero vector markup, Zero pictographs

const OPTION_KEYS = ["A", "B", "C", "D"];

function esc(str) {
  return String(str ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

const GRADE_TITLES = {
  S: "MASTER TIMELINE GUARDIAN // ZERO PARADOX DRIFT",
  A: "FIRST-CLASS TEMPORAL CONCIERGE",
  B: "CERTIFIED DEPARTURE AGENT",
  C: "TRAINEE COUNTER CLERK -- REVIEW TIMELINE RULES"
};

export class ShiftDebriefView {
  constructor(mountEl, { onReplayShift, onRetryMissed, onReturnLobby } = {}) {
    this.mountEl = mountEl;
    this.onReplayShift = onReplayShift;
    this.onRetryMissed = onRetryMissed;
    this.onReturnLobby = onReturnLobby;
  }

  render(report, syncStatus = { state: "syncing" }) {
    if (!this.mountEl || !report) return;

    const headline = GRADE_TITLES[report.grade] || GRADE_TITLES.B;
    let syncText = `SYNCING +${report.coinsEarned} HUB COINS TO ACCOUNT...`;
    if (syncStatus.state === "synced") {
      const bal = syncStatus.totalPoints != null ? ` // NEW BALANCE: ${syncStatus.totalPoints} COINS` : "";
      syncText = `HUB PAYOUT CONFIRMED: +${syncStatus.awarded ?? report.coinsEarned} HUB COINS${bal}`;
    } else if (syncStatus.state === "offline") {
      syncText = `LOCAL PRACTICE COMPLETE // +${report.coinsEarned} HUB COINS CALCULATED (LOG IN ON HUB TO SYNC)`;
    }

    const missed = report.missedItineraries || [];
    const missedHtml = missed.length === 0
      ? `<div class="rule-tile"><div class="rule-tile-title">PERFECT TIMELINE RECORD</div><div class="rule-tile-body">Every single traveler boarded with a valid itinerary clause. Zero paradoxes detected!</div></div>`
      : `
        <h3 class="config-section-label">PARADOX LOG // REVIEW MISSED ITINERARIES (${missed.length})</h3>
        <div class="missed-list">
          ${missed.map((item) => `
            <div class="missed-item">
              <div class="missed-item-q">#${item.id} (${esc(item.clientName)}): ${esc(item.sentence)}</div>
              <div class="missed-item-ans">CORRECT STAMP: ${OPTION_KEYS[item.correctIndex]} (${esc(item.answer)})</div>
              <div class="missed-item-exp">${esc(item.explanation)}</div>
            </div>
          `).join("")}
        </div>
      `;

    this.mountEl.innerHTML = `
      <section class="chrono-card debrief-shell">
        <div class="debrief-top-row">
          <div class="grade-seal-box">
            <div class="grade-badge" aria-label="Shift Grade ${esc(report.grade)}">${esc(report.grade)}</div>
            <div>
              <span class="deco-eyebrow">END-OF-SHIFT AUDIT // ${esc(report.difficultyLabel)}</span>
              <h2 class="lobby-headline" style="margin-bottom:4px;">${esc(headline)}</h2>
              <div class="brand-sub">+${report.xpEarned} CONCIERGE XP AWARDED</div>
            </div>
          </div>

          <div class="debrief-actions">
            <button type="button" id="btnReplayShift" class="chrono-btn primary-cta">NEW SHIFT (SAME DESK)</button>
            ${missed.length > 0 ? `<button type="button" id="btnRetryMissed" class="chrono-btn">RETRY MISSED (${missed.length})</button>` : ""}
            <button type="button" id="btnReturnLobby" class="chrono-btn">RETURN TO LOBBY</button>
          </div>
        </div>

        <div class="coin-sync-banner" id="debriefCoinBanner">
          <span>CHRONO-AGENCY PAYROLL // HUB COIN TRANSFER</span>
          <strong>${esc(syncText)}</strong>
        </div>

        <div class="debrief-metrics-grid">
          <div class="metric-box">
            <div class="metric-box-label">PASSES CLEARED</div>
            <div class="metric-box-val">${report.clearedCount} / ${report.totalClients}</div>
          </div>
          <div class="metric-box">
            <div class="metric-box-label">ACCURACY</div>
            <div class="metric-box-val">${report.accuracyPct}%</div>
          </div>
          <div class="metric-box">
            <div class="metric-box-label">DAILY TIPS</div>
            <div class="metric-box-val">${report.dailyTips}G</div>
          </div>
          <div class="metric-box">
            <div class="metric-box-label">MAX TIP COMBO</div>
            <div class="metric-box-val">${report.maxTipCombo}X</div>
          </div>
          <div class="metric-box">
            <div class="metric-box-label">FINAL SCORE</div>
            <div class="metric-box-val">${report.finalScore}</div>
          </div>
        </div>

        ${missedHtml}
      </section>
    `;

    this.mountEl.querySelector("#btnReplayShift")?.addEventListener("click", () => {
      if (typeof this.onReplayShift === "function") this.onReplayShift();
    });
    this.mountEl.querySelector("#btnRetryMissed")?.addEventListener("click", () => {
      if (typeof this.onRetryMissed === "function") this.onRetryMissed(missed);
    });
    this.mountEl.querySelector("#btnReturnLobby")?.addEventListener("click", () => {
      if (typeof this.onReturnLobby === "function") this.onReturnLobby();
    });
  }
}
