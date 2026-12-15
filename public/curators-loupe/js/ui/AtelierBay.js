// AtelierBay.js - Curator's Atelier Lobby & Forensic Instrument Upgrade Vault
// Strict Zero-SVG, Zero-Emoji module

import { UPGRADE_TRACKS, getCuratorRank, normalizeUpgrades } from "../core/ForensicMath.js";
import { mountPixelIcon } from "../render/CuratorSpriteAtlas.js";

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

export class AtelierBay {
  constructor(rootEl, { onStartAppraisal, onBuyUpgrade }) {
    this.rootEl = rootEl;
    this.onStartAppraisal = onStartAppraisal;
    this.onBuyUpgrade = onBuyUpgrade;
  }

  render(lot, profile) {
    if (!this.rootEl) return null;

    const upgrades = normalizeUpgrades(profile?.upgrades);
    const credits = Math.max(0, Math.floor(Number(profile?.credits) || 0));
    const rank = getCuratorRank(profile?.xp || 0);
    const bestGrade = profile?.bestGrade ? `BEST GRADE: ${profile.bestGrade}` : "UNAPPRAISED LOT";

    const upgradeCardsHtml = Object.values(UPGRADE_TRACKS)
      .map((track) => {
        const lvl = upgrades[track.id] || 1;
        const isMax = lvl >= track.maxLevel;
        const nextCost = isMax ? 0 : track.costs[lvl];
        const canAfford = !isMax && credits >= nextCost;

        const pips = Array.from({ length: track.maxLevel }, (_, idx) => {
          const filled = idx < lvl ? "tier-pip filled" : "tier-pip";
          return `<span class="${filled}"></span>`;
        }).join("");

        return `
          <article class="gilded-panel upgrade-card" data-track="${escapeHtml(track.id)}">
            <div>
              <div class="upgrade-card-top">
                <div class="upgrade-icon-frame" data-upgrade-icon="${escapeHtml(track.id)}"></div>
                <div style="flex:1">
                  <div class="upgrade-title-row">
                    <h3 class="upgrade-name">${escapeHtml(track.name)}</h3>
                    <span class="upgrade-lvl-badge">LV.${lvl} / ${track.maxLevel}</span>
                  </div>
                  <div style="font-size:0.68rem;font-weight:800;letter-spacing:0.1em;color:#b89f74;margin-top:2px">
                    ${escapeHtml(track.code)}
                  </div>
                </div>
              </div>
              <p class="upgrade-desc">${escapeHtml(track.descriptions[lvl - 1])}</p>
            </div>

            <div style="display:flex;flex-direction:column;gap:10px">
              <div class="upgrade-tier-pips">${pips}</div>
              ${
                isMax
                  ? `<div class="upgrade-perk-note">MASTERWORK CALIBRATION COMPLETE</div>`
                  : `<div class="upgrade-perk-note">NEXT TIER: ${escapeHtml(track.descriptions[lvl])}</div>`
              }
              <button
                type="button"
                class="curator-btn btn-buy-upgrade"
                data-buy-track="${escapeHtml(track.id)}"
                ${isMax || !canAfford ? "disabled" : ""}
              >
                ${
                  isMax
                    ? "MAX LEVEL INSTALLED"
                    : `UPGRADE TO LV.${lvl + 1} (${nextCost} SOV)`
                }
              </button>
            </div>
          </article>
        `;
      })
      .join("");

    this.rootEl.innerHTML = `
      <section class="atelier-hero-grid">
        <div class="gilded-panel atelier-lot-showcase">
          <div>
            <div class="lot-eyebrow">
              <span id="atelierSealIcon"></span>
              <span>ROYAL AUCTION HOUSE // ${escapeHtml(lot.lotCode)}</span>
            </div>
            <h2 class="lot-hero-title">${escapeHtml(lot.title)}</h2>
            <p class="lot-hero-premise">
              You are the Master Authenticator inspecting an illustrated provenance manuscript to expose subtle contradictions and certify every statement across 10 high-stakes plates.
            </p>
          </div>

          <div class="lot-rules-strip">
            <div class="lot-rule-chip">
              <strong>EVIDENCE-TAP -&gt; UNLOCK</strong>
              <span>Plates 1-8 stay latched under crimson velvet until you tap the exact clue in the text.</span>
            </div>
            <div class="lot-rule-chip">
              <strong>DIRECT TRUE / FALSE</strong>
              <span>Plates 9-10 (True / NOT True statements) auto-unlatch with no evidence tap needed.</span>
            </div>
            <div class="lot-rule-chip">
              <strong>2.5S LOUPE COOLDOWN</strong>
              <span>Misidentifying a clue drains Credibility and forces a 2.5s optical recalibration.</span>
            </div>
          </div>

          <div style="display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:12px">
            <button type="button" id="btnBeginAppraisal" class="curator-btn primary-cta">
              UNSEAL LOT #407 &amp; BEGIN APPRAISAL
            </button>
            <span class="auction-pill">${escapeHtml(bestGrade)}</span>
          </div>
        </div>

        <div class="gilded-panel atelier-preview-card">
          <canvas id="atelierDioramaCanvas" width="544" height="216" class="atelier-diorama-canvas"></canvas>
          <div class="atelier-career-bar">
            <span>RANK: ${escapeHtml(rank)}</span>
            <span>SOVEREIGNS: ${credits} SOV</span>
            <span>AUTHENTICATED: ${profile?.lotsAuthenticated || 0}</span>
          </div>
        </div>
      </section>

      <div class="upgrades-section-header">
        <h2 class="upgrades-section-title">FORENSIC INSTRUMENT VAULT // LEVEL UP TOOLS</h2>
        <span style="font-size:0.82rem;color:#e7d7b9;font-weight:700">
          Spend Sovereigns earned from appraisals to upgrade UV Light, X-Ray Subtext, and Brass Optics
        </span>
      </div>

      <section class="atelier-upgrades-grid">
        ${upgradeCardsHtml}
      </section>
    `;

    mountPixelIcon(this.rootEl.querySelector("#atelierSealIcon"), "waxSeal", 18);
    this.rootEl.querySelectorAll("[data-upgrade-icon]").forEach((el) => {
      mountPixelIcon(el, el.dataset.upgradeIcon, 34);
    });

    const startBtn = this.rootEl.querySelector("#btnBeginAppraisal");
    if (startBtn) {
      startBtn.addEventListener("click", () => {
        if (typeof this.onStartAppraisal === "function") this.onStartAppraisal();
      });
    }

    this.rootEl.querySelectorAll(".btn-buy-upgrade").forEach((btn) => {
      btn.addEventListener("click", () => {
        const trackId = btn.dataset.buyTrack;
        if (trackId && typeof this.onBuyUpgrade === "function") {
          this.onBuyUpgrade(trackId);
        }
      });
    });

    return this.rootEl.querySelector("#atelierDioramaCanvas");
  }
}
