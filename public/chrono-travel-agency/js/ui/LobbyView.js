// LobbyView.js - Art Deco Grand Departure Hall Shift Briefing & Mode Select
// Zero vector markup, Zero pictographs

import { DESK_SHIFTS } from "../../data/itineraries_p3.js";
import { DIFFICULTIES } from "../core/AgencyFSM.js";
import { getConciergeRank } from "../core/AgencyStore.js";

function esc(str) {
  return String(str ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

const FILTER_OPTIONS = [
  { id: "all", name: "FULL AGENCY SHIFT", meta: "All 20 Travelers (Q1-Q20)" },
  { id: "simple-present", name: "HABITS & FACTS", meta: "Simple Present Tense (10)" },
  { id: "present-continuous", name: "HAPPENING NOW", meta: "Present Continuous (8)" },
  { id: "recipe-steps", name: "GALLEY RECIPES", meta: "Imperative Recipe Steps (2)" },
  ...DESK_SHIFTS.map((d) => ({
    id: d.id,
    name: d.id.toUpperCase().replace("-", " "),
    meta: d.shortTitle
  }))
];

export class LobbyView {
  constructor(mountEl, { onStartShift } = {}) {
    this.mountEl = mountEl;
    this.onStartShift = onStartShift;
    this.selectedDifficulty = "agent";
    this.selectedFilter = "all";
  }

  render(profile = {}) {
    if (!this.mountEl) return;
    if (profile.preferredDifficulty && DIFFICULTIES[profile.preferredDifficulty]) {
      this.selectedDifficulty = profile.preferredDifficulty;
    }

    const rank = getConciergeRank(profile.xp || 0);
    const shiftGrades = profile.shiftGrades || {};

    this.mountEl.innerHTML = `
      <div class="lobby-shell">
        <section class="chrono-card lobby-hero-card">
          <span class="deco-eyebrow">TEMPORAL DEPARTURE CONCIERGE // P.3 GRAMMAR</span>
          <h2 class="lobby-headline">PROTECT THE TIMELINE. STAMP EVERY BOARDING PASS.</h2>
          <p class="lobby-lead">
            Eccentric time travelers are lining up at your brass counter! Proofread their itinerary clauses for
            <strong>Simple Present Tense</strong>, <strong>Present Continuous Tense</strong>, and
            <strong>Recipe Imperatives</strong> before their patience runs out.
          </p>

          <div class="rules-grid">
            <div class="rule-tile">
              <div class="rule-tile-title">01 // SLIDING PATIENCE</div>
              <div class="rule-tile-body">Each traveler slides in with a live patience gauge. Proofread quickly for bigger speed tips!</div>
            </div>
            <div class="rule-tile">
              <div class="rule-tile-title">02 // STAMP &amp; TIP COMBO</div>
              <div class="rule-tile-body">Correct phrasing slams a CLEARED seal onto their pass and stacks your Daily Tip Combo up to 5X.</div>
            </div>
            <div class="rule-tile">
              <div class="rule-tile-title">03 // PAUSED EXPLANATIONS</div>
              <div class="rule-tile-body">Every stamp pauses the clock and reveals the full grammar rule. Finish shifts to earn Hub Coins!</div>
            </div>
          </div>

          <div class="career-strip">
            <div class="career-stat">
              <div class="career-stat-label">CONCIERGE RANK</div>
              <div class="career-stat-val">${esc(rank)}</div>
            </div>
            <div class="career-stat">
              <div class="career-stat-label">SHIFTS CLEARED</div>
              <div class="career-stat-val">${Number(profile.shiftsCompleted || 0)}</div>
            </div>
            <div class="career-stat">
              <div class="career-stat-label">BEST TIP COMBO</div>
              <div class="career-stat-val">${Number(profile.bestTipCombo || 0)}X</div>
            </div>
            <div class="career-stat">
              <div class="career-stat-label">HUB COINS EARNED</div>
              <div class="career-stat-val">${Number(profile.totalCoinsSynced || 0)}</div>
            </div>
          </div>
        </section>

        <section class="chrono-card lobby-config-card">
          <h3 class="config-section-label">SELECT CONCIERGE CLEARANCE TIER</h3>
          <div class="tier-selector">
            ${Object.values(DIFFICULTIES).map((d) => `
              <button type="button" class="choice-tile ${this.selectedDifficulty === d.id ? "active" : ""}" data-diff="${esc(d.id)}">
                <span class="choice-tile-name">${esc(d.label)}</span>
                <span class="choice-tile-meta">${d.patienceSec}S PATIENCE // ${d.coinMult}X COINS</span>
              </button>
            `).join("")}
          </div>

          <h3 class="config-section-label">SELECT DEPARTURE DESK / GRAMMAR TRACK</h3>
          <div class="filter-selector">
            ${FILTER_OPTIONS.map((f) => {
              const badge = shiftGrades[f.id] ? ` [${shiftGrades[f.id]}]` : "";
              return `
                <button type="button" class="choice-tile ${this.selectedFilter === f.id ? "active" : ""}" data-filter="${esc(f.id)}">
                  <span class="choice-tile-name">${esc(f.name)}${esc(badge)}</span>
                  <span class="choice-tile-meta">${esc(f.meta)}</span>
                </button>
              `;
            }).join("")}
          </div>

          <div class="lobby-cta-row">
            <span class="brand-sub">READY AT COUNTER // ZERO TIMELINE DRIFT</span>
            <button type="button" id="btnOpenCounter" class="chrono-btn primary-cta">OPEN COUNTER &amp; CALL CLIENT</button>
          </div>
        </section>
      </div>
    `;

    this.mountEl.querySelectorAll("[data-diff]").forEach((btn) => {
      btn.addEventListener("click", () => {
        this.selectedDifficulty = btn.getAttribute("data-diff");
        this.render(profile);
      });
    });

    this.mountEl.querySelectorAll("[data-filter]").forEach((btn) => {
      btn.addEventListener("click", () => {
        this.selectedFilter = btn.getAttribute("data-filter");
        this.render(profile);
      });
    });

    const startBtn = this.mountEl.querySelector("#btnOpenCounter");
    if (startBtn) {
      startBtn.addEventListener("click", () => {
        if (typeof this.onStartShift === "function") {
          this.onStartShift({
            difficultyId: this.selectedDifficulty,
            filterId: this.selectedFilter
          });
        }
      });
    }
  }
}
