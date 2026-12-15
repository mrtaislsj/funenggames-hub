// AppraisalCertificate.js - Official Post-Appraisal Auction House Provenance Certificate
// Strict Zero-SVG, Zero-Emoji module

import { mountPixelIcon } from "../render/CuratorSpriteAtlas.js";

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

export class AppraisalCertificate {
  constructor(rootEl, { onReturnAtelier, onReplayLot }) {
    this.rootEl = rootEl;
    this.onReturnAtelier = onReturnAtelier;
    this.onReplayLot = onReplayLot;
  }

  render(report, syncStatusText = "SYNCING WITH HUB...") {
    if (!this.rootEl || !report) return;

    const ledgerHtml = report.logs
      .map(
        (entry) => `
          <div class="audit-ledger-row">
            <div style="display:flex;justify-content:space-between;gap:8px;font-weight:800;color:#fde68a">
              <span>PLATE ${entry.qNum} // ${escapeHtml(entry.skill)}</span>
              <span>${entry.firstTry ? "FIRST-TRY SEAL" : "RE-APPRAISED"}</span>
            </div>
            <div style="margin-top:4px;color:#fdf8ee;font-weight:700">
              Verdict: ${escapeHtml(entry.chosenAnswer)}
            </div>
            <div style="margin-top:3px;color:#e7d7b9;font-size:0.78rem">
              ${escapeHtml(entry.explanation)}
            </div>
          </div>
        `
      )
      .join("");

    this.rootEl.innerHTML = `
      <section class="gilded-panel certificate-card">
        <header class="certificate-header">
          <div>
            <div class="lot-eyebrow">
              <span id="certWaxIcon"></span>
              <span>OFFICIAL CERTIFICATE OF AUTHENTICITY</span>
            </div>
            <h2 class="lot-hero-title" style="margin-top:10px">
              LOT #407: ${escapeHtml(report.lotTitle)}
            </h2>
            <div id="certHubSyncBadge" class="auction-pill" style="margin-top:6px">
              ${escapeHtml(syncStatusText)}
            </div>
          </div>

          <div class="grade-medallion" aria-label="Appraisal Grade ${escapeHtml(report.grade)}">
            <span class="grade-letter">${escapeHtml(report.grade)}</span>
            <span class="grade-caption">GRADE</span>
          </div>
        </header>

        <div class="certificate-stats-grid">
          <div class="cert-stat-box">
            <div class="cert-stat-label">FIRST-TRY VERDICTS</div>
            <div class="cert-stat-val">${report.firstTryCount} / ${report.totalQuestions}</div>
          </div>
          <div class="cert-stat-box">
            <div class="cert-stat-label">CREDIBILITY LEFT</div>
            <div class="cert-stat-val">${report.credibilityRemaining}%</div>
          </div>
          <div class="cert-stat-box">
            <div class="cert-stat-label">SOVEREIGNS EARNED</div>
            <div class="cert-stat-val">+${report.creditsEarned} SOV</div>
          </div>
          <div class="cert-stat-box">
            <div class="cert-stat-label">MAX STREAK</div>
            <div class="cert-stat-val">${report.maxStreak}X</div>
          </div>
        </div>

        <div>
          <h3 style="margin:0 0 10px;font-family:var(--font-display);color:var(--brass-bright)">
            PROVENANCE AUDIT LEDGER (10 PLATES)
          </h3>
          <div class="audit-ledger-list">
            ${ledgerHtml}
          </div>
        </div>

        <div style="display:flex;flex-wrap:wrap;gap:12px;justify-content:space-between;align-items:center">
          <button type="button" id="btnCertToAtelier" class="curator-btn primary-cta">
            VISIT ATELIER &amp; UPGRADE FORENSIC TOOLS
          </button>
          <button type="button" id="btnCertReplay" class="curator-btn">
            RE-APPRAISE LOT #407
          </button>
        </div>
      </section>
    `;

    mountPixelIcon(this.rootEl.querySelector("#certWaxIcon"), "waxSeal", 18);

    const btnAtelier = this.rootEl.querySelector("#btnCertToAtelier");
    if (btnAtelier) {
      btnAtelier.addEventListener("click", () => {
        if (typeof this.onReturnAtelier === "function") this.onReturnAtelier();
      });
    }

    const btnReplay = this.rootEl.querySelector("#btnCertReplay");
    if (btnReplay) {
      btnReplay.addEventListener("click", () => {
        if (typeof this.onReplayLot === "function") this.onReplayLot();
      });
    }
  }

  updateHubSyncBadge(text) {
    const el = this.rootEl?.querySelector("#certHubSyncBadge");
    if (el) el.textContent = text;
  }
}
