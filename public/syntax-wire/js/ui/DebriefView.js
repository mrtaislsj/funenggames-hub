// DebriefView.js - Mission Complete Grade, Hub Coin Award Banner, Preposition Mastery & Missed Review
// Strict Zero-SVG, Zero-Emoji module

import { WIRE_CHANNELS } from "../../data/prepositions_p3.js";

function esc(str) {
  return String(str ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

export class DebriefView {
  constructor(rootEl, { onReplay, onReturnDossier } = {}) {
    this.rootEl = rootEl;
    this.onReplay = onReplay || null;
    this.onReturnDossier = onReturnDossier || null;
  }

  updateSyncBadge(syncResult) {
    if (!this.rootEl) return;
    const badge = this.rootEl.querySelector("#hubSyncStatusTag");
    if (!badge) return;
    if (syncResult?.synced) {
      const totalTxt =
        typeof syncResult.totalPoints === "number" ? ` // BALANCE: ${syncResult.totalPoints}` : "";
      badge.textContent = `SYNCED TO FUNENGHUB (+${syncResult.awarded} COINS)${totalTxt}`;
      badge.style.borderColor = "#10b981";
      badge.style.color = "#6ee7b7";
    } else {
      badge.textContent = "LOCAL RECORD SAVED (SIGN IN ON HUB TO SYNC COINS)";
    }
  }

  render(report) {
    if (!this.rootEl || !report) return;

    const masteryHtml = report.masteryList
      .map((m) => {
        const label = m.total > 0 ? `${m.correct}/${m.total}` : "--";
        const widthPct = m.total > 0 ? m.pct : 0;
        return `
          <div class="mastery-row">
            <strong>${esc(m.tag)}</strong>
            <div class="mastery-track"><div class="mastery-fill" style="width:${widthPct}%"></div></div>
            <span>${esc(label)}</span>
          </div>
        `;
      })
      .join("");

    const missedHtml =
      report.missedCircuits.length === 0
        ? `
          <div class="missed-item" style="border-left-color:#10b981">
            <strong>FLAWLESS DEFUSAL — 0 SHORT CIRCUITS!</strong>
            <p style="margin:6px 0 0;color:#cbd5e1">
              Every single preposition wire was snipped cleanly on the first pass. Outstanding grammar precision, Operative!
            </p>
          </div>
        `
        : report.missedCircuits
            .map((item) => {
              const ch = WIRE_CHANNELS[item.correctIndex] || WIRE_CHANNELS[0];
              return `
                <div class="missed-item">
                  <div style="font-family:var(--font-mono);font-size:0.74rem;color:#fde68a">
                    ${esc(item.code)} // SAFE WIRE: ${esc(ch.letter)} (${esc(item.correctWord)}) // YOU CUT: ${esc(item.chosenWord)}
                  </div>
                  <div style="margin:4px 0;font-weight:700;color:#ffffff">
                    ${esc(item.before)} [${esc(item.correctWord)}] ${esc(item.after)}
                  </div>
                  <div style="color:#cbd5e1">${esc(item.explanation)}</div>
                </div>
              `;
            })
            .join("");

    this.rootEl.innerHTML = `
      <div class="debrief-grid">
        <section class="vault-card">
          <div class="dossier-kicker">VAULT SECURED // MISSION DEBRIEF</div>
          <div class="grade-hero-row">
            <div class="grade-emblem">${esc(report.grade)}</div>
            <div>
              <h2 class="dossier-headline" style="margin:0">OPERATION COMPLETE</h2>
              <div style="color:var(--text-secondary);font-size:0.9rem">
                ${esc(report.difficultyLabel)} // ${report.correctCount}/${report.totalCircuits} Safe Wires (${report.accuracyPct}%)
              </div>
            </div>
          </div>

          <div class="hub-coin-banner">
            <div>
              <div class="stat-label">FUNENGHUB REWARD</div>
              <div class="hub-coin-amount">+${report.coinsEarned} HUB COINS</div>
            </div>
            <span id="hubSyncStatusTag" class="hub-sync-tag">SYNCING WITH HUB...</span>
          </div>

          <div class="career-stats-strip">
            <div class="stat-tile">
              <div class="stat-label">FINAL SCORE</div>
              <div class="stat-val">${report.finalScore}</div>
            </div>
            <div class="stat-tile">
              <div class="stat-label">BEST STREAK</div>
              <div class="stat-val">${report.bestStreak}X</div>
            </div>
            <div class="stat-tile">
              <div class="stat-label">TIME LEFT</div>
              <div class="stat-val">${report.remainingSec.toFixed(1)}S</div>
            </div>
          </div>

          <div class="dossier-kicker">PREPOSITION MASTERY BREAKDOWN</div>
          <div class="mastery-bars">${masteryHtml}</div>

          <div class="briefing-actions" style="margin-top:16px;margin-bottom:0">
            <button type="button" id="btnReplayMission" class="vault-btn primary-cta">REPLAY OPERATION</button>
            <button type="button" id="btnBackToDossier" class="vault-btn">MISSION DOSSIER</button>
            <a href="/" class="vault-btn hub-link-btn">RETURN TO HUB</a>
          </div>
        </section>

        <section class="vault-card">
          <div class="dossier-kicker">POST-OPERATION GRAMMAR LOG (${report.missedCircuits.length} SHORT CIRCUITS)</div>
          <h3 style="margin:6px 0 12px;font-size:1.1rem">CIRCUIT EXPLANATION REVIEW</h3>
          <div class="missed-list">${missedHtml}</div>
        </section>
      </div>
    `;

    const replayBtn = this.rootEl.querySelector("#btnReplayMission");
    if (replayBtn) {
      replayBtn.addEventListener("click", () => this.onReplay && this.onReplay());
    }
    const dossierBtn = this.rootEl.querySelector("#btnBackToDossier");
    if (dossierBtn) {
      dossierBtn.addEventListener("click", () => this.onReturnDossier && this.onReturnDossier());
    }
  }
}
