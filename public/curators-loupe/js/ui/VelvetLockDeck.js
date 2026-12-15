// VelvetLockDeck.js - Velvet Display Lock Status & 4 Appraisal Verdict Buttons
// Strict Zero-SVG, Zero-Emoji module

import { STATES } from "../core/AppraisalFSM.js";
import { mountPixelIcon } from "../render/CuratorSpriteAtlas.js";

const LETTERS = ["A", "B", "C", "D"];

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

export class VelvetLockDeck {
  constructor(rootEl, onSelectVerdict) {
    this.rootEl = rootEl;
    this.onSelectVerdict = onSelectVerdict;

    if (this.rootEl) {
      this.rootEl.addEventListener("click", (e) => {
        const btn = e.target.closest(".verdict-option-btn");
        if (!btn) return;
        const idx = Number(btn.dataset.optionIndex);
        if (Number.isInteger(idx) && typeof this.onSelectVerdict === "function") {
          this.onSelectVerdict(idx, btn);
        }
      });
    }
  }

  pulseUnlatch() {
    if (!this.rootEl) return;
    this.rootEl.classList.remove("velvet-unlatch-burst");
    void this.rootEl.offsetWidth;
    this.rootEl.classList.add("velvet-unlatch-burst");
  }

  render(snapshot) {
    if (!this.rootEl || !snapshot.question) return;

    const q = snapshot.question;
    const isLocked = snapshot.state === STATES.INSPECTING;
    const isDirectTf = snapshot.isDirectTrueFalse;
    const eliminatedSet = new Set(snapshot.eliminatedOptions || []);

    let bannerClass = "velvet-lock-banner is-unlocked";
    let iconKey = "lockOpen";
    let lockTitle = "VELVET DISPLAY LOCK UNLATCHED // SELECT YOUR APPRAISAL VERDICT";
    let lockSub = "Provenance clue verified! Seal the correct appraisal verdict below (A-D).";

    if (isLocked) {
      bannerClass = "velvet-lock-banner is-locked";
      iconKey = "lockClosed";
      lockTitle = "VELVET DISPLAY LOCK LATCHED // TAP EVIDENCE IN FOLIO";
      lockSub = "The four appraisal verdicts remain locked until you tap the supporting sentence on the left.";
    } else if (isDirectTf) {
      bannerClass = "velvet-lock-banner is-direct-tf";
      iconKey = "directSeal";
      lockTitle = "DIRECT STATEMENT APPRAISAL // NO EVIDENCE TAP REQUIRED";
      lockSub = "True / False statement plate — velvet clasps are open! Cross-check the manuscript and choose A-D.";
    }

    const optionsHtml = q.options
      .map((optText, idx) => {
        const isEliminated = eliminatedSet.has(idx);
        const btnClasses = ["verdict-option-btn"];
        if (isLocked) btnClasses.push("velvet-latched");
        if (isEliminated) btnClasses.push("wrong-verdict");

        return `
          <button
            type="button"
            class="${btnClasses.join(" ")}"
            data-option-index="${idx}"
            ${isEliminated ? "disabled" : ""}
          >
            <span class="verdict-letter-seal">${LETTERS[idx]}</span>
            <span>${escapeHtml(optText)}</span>
          </button>
        `;
      })
      .join("");

    const lastNoteHtml = snapshot.lastSealedNote
      ? `
        <div class="verdict-feedback-box">
          <div class="verdict-feedback-copy">
            <strong>LAST SEALED (PLATE ${snapshot.lastSealedNote.qNum}):</strong>
            ${escapeHtml(snapshot.lastSealedNote.explanation)}
          </div>
          <span class="auction-pill">+${snapshot.lastSealedNote.credits} SOV</span>
        </div>
      `
      : "";

    this.rootEl.innerHTML = `
      <div class="question-meta-row">
        <span class="question-lot-tag">${escapeHtml(q.lotTag || `PLATE ${q.number}`)} (${snapshot.qIndex + 1} / ${snapshot.totalQuestions})</span>
        <span class="question-skill-tag">SKILL // ${escapeHtml(q.skill || "Close Reading")}</span>
      </div>

      <h3 class="question-prompt-text">${escapeHtml(q.prompt)}</h3>

      <div id="velvetLockBanner" class="${bannerClass}">
        <span id="velvetLockIconSlot" class="meter-icon-slot"></span>
        <div>
          <div class="velvet-lock-title">${escapeHtml(lockTitle)}</div>
          <div class="velvet-lock-sub">${escapeHtml(lockSub)}</div>
        </div>
      </div>

      <div class="verdict-options-grid">
        ${optionsHtml}
      </div>

      ${lastNoteHtml}
    `;

    mountPixelIcon(this.rootEl.querySelector("#velvetLockIconSlot"), iconKey, 28);
  }
}
