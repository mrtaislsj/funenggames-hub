// BriefingView.js - Vault Mission Dossier, Difficulty Selector, Sector Drills & Preposition Cipher Guide
// Strict Zero-SVG, Zero-Emoji module

import { VAULT_SECTORS } from "../../data/prepositions_p3.js";
import { DIFFICULTY_PRESETS } from "../core/DefusalFSM.js";
import { getOperativeRank } from "../core/VaultStore.js";

function esc(str) {
  return String(str ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

const CIPHER_RULES = [
  { prep: "in", rule: "Inside enclosed containers (in my pencil case), seasons (in summer), & morning/afternoon/evening." },
  { prep: "on", rule: "Resting on flat surfaces (on the dining table), days (on Saturday afternoons), & dates (on 12th November)." },
  { prep: "at", rule: "Exact clock times (at seven o'clock), specific meeting points (at the bus stop), & fixed phrase at night." },
  { prep: "from", rule: "Starting time, day, or place in ranges paired with to (from two o'clock to three o'clock, from Monday to Friday)." },
  { prep: "to", rule: "Destination after movement or travel verbs (goes to the library, fly to Tokyo)." },
  { prep: "under", rule: "Directly below or beneath an object or shade (under the sofa, under that big tree, under his desk)." },
  { prep: "into", rule: "Movement from outside to inside a space, container, or water (into your school bag, jumped into the pond)." }
];

export class BriefingView {
  constructor(rootEl, { onStartOperation, onSelectDifficulty, onHover } = {}) {
    this.rootEl = rootEl;
    this.onStartOperation = onStartOperation || null;
    this.onSelectDifficulty = onSelectDifficulty || null;
    this.onHover = onHover || null;
  }

  render(profile) {
    if (!this.rootEl) return;
    const diffId = profile?.preferredDifficulty || "operative";
    const rank = getOperativeRank(profile?.xp || 0);
    const fullGrade = profile?.sectorGrades?.[`full-vault-${diffId}`] || profile?.bestGrade || "--";

    const diffCardsHtml = Object.values(DIFFICULTY_PRESETS)
      .map((d) => {
        const selected = d.id === diffId ? "selected" : "";
        return `
          <button type="button" class="diff-card ${selected}" data-diff="${esc(d.id)}">
            <div class="diff-title">${esc(d.label)}</div>
            <div class="diff-sub">${esc(d.desc)}</div>
          </button>
        `;
      })
      .join("");

    const sectorsHtml = VAULT_SECTORS.map((sec) => {
      const savedGrade = profile?.sectorGrades?.[`sector-${sec.id}-${diffId}`] || "--";
      return `
        <button type="button" class="sector-btn" data-sector="${sec.id}">
          <div class="sector-top">
            <span>${esc(sec.code)}</span>
            <span>BEST: ${esc(savedGrade)}</span>
          </div>
          <div class="sector-name">${esc(sec.title)}</div>
          <div class="sector-desc">${esc(sec.subtitle)}</div>
        </button>
      `;
    }).join("");

    const cipherHtml = CIPHER_RULES.map(
      (c) => `
        <div class="cipher-rule-row">
          <span class="cipher-prep-badge">${esc(c.prep)}</span>
          <span>${esc(c.rule)}</span>
        </div>
      `
    ).join("");

    this.rootEl.innerHTML = `
      <div class="briefing-grid">
        <section class="vault-card">
          <div class="dossier-kicker">CLASSIFIED OPERATION // PRIMARY 3 GRAMMAR VAULT</div>
          <h2 class="dossier-headline">DEFUSE 20 PREPOSITION OVERRIDE CIRCUITS</h2>
          <p class="dossier-lead">
            A security device is counting down inside the vault! Each colored wire on the 32-bit circuit board maps to a preposition option. Snip the right wire to stabilize the node and read the grammar debrief. Careful: snipping a wrong wire triggers an electric short-circuit, shakes the chamber, and <strong>doubles the countdown clock speed</strong>!
          </p>

          <div class="dossier-kicker">1. SELECT CLOCK HAZARD CLEARANCE</div>
          <div class="difficulty-row">${diffCardsHtml}</div>

          <div class="briefing-actions">
            <button type="button" id="btnStartFullVault" class="vault-btn primary-cta">
              ENTER VAULT // FULL 20-CIRCUIT DEFUSAL
            </button>
            <span class="dossier-kicker">BEST CLEAR: ${esc(fullGrade)} // EARNS UP TO 65 HUB COINS</span>
          </div>

          <div class="dossier-kicker">2. OR LAUNCH A 5-CIRCUIT SECTOR DRILL</div>
          <div class="sector-grid">${sectorsHtml}</div>
        </section>

        <aside class="vault-card">
          <div class="dossier-kicker">OPERATIVE SERVICE RECORD</div>
          <div class="career-stats-strip">
            <div class="stat-tile">
              <div class="stat-label">RANK</div>
              <div class="stat-val">${esc(rank)}</div>
            </div>
            <div class="stat-tile">
              <div class="stat-label">VAULTS CLEARED</div>
              <div class="stat-val">${Number(profile?.missionsCleared || 0)}</div>
            </div>
            <div class="stat-tile">
              <div class="stat-label">BEST STREAK</div>
              <div class="stat-val">${Number(profile?.bestStreak || 0)}X</div>
            </div>
          </div>

          <div class="dossier-kicker">FIELD CIPHER // 7 TARGET PREPOSITIONS</div>
          <div class="cipher-guide-list">${cipherHtml}</div>
        </aside>
      </div>
    `;

    this.rootEl.querySelectorAll("[data-diff]").forEach((btn) => {
      btn.addEventListener("mouseenter", () => this.onHover && this.onHover());
      btn.addEventListener("click", () => {
        if (this.onSelectDifficulty) this.onSelectDifficulty(btn.dataset.diff);
      });
    });

    const startBtn = this.rootEl.querySelector("#btnStartFullVault");
    if (startBtn) {
      startBtn.addEventListener("mouseenter", () => this.onHover && this.onHover());
      startBtn.addEventListener("click", () => {
        if (this.onStartOperation) {
          this.onStartOperation({ difficultyId: diffId, sectorFilter: "all" });
        }
      });
    }

    this.rootEl.querySelectorAll("[data-sector]").forEach((btn) => {
      btn.addEventListener("mouseenter", () => this.onHover && this.onHover());
      btn.addEventListener("click", () => {
        if (this.onStartOperation) {
          this.onStartOperation({ difficultyId: diffId, sectorFilter: btn.dataset.sector });
        }
      });
    });
  }
}
