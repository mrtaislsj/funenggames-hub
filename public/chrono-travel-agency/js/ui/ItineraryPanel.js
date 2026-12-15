// ItineraryPanel.js - Traveler Proofreading Console, A-D Stamp Controls & Paused Grammar Explanation
// Zero vector markup, Zero pictographs

import { GRAMMAR_TAG_LABELS } from "../../data/itineraries_p3.js";

const OPTION_KEYS = ["A", "B", "C", "D"];

function esc(str) {
  return String(str ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function formatItinerarySentence(sentence, outcome) {
  const parts = String(sentence || "").split("______");
  if (parts.length < 2) return esc(sentence);

  let blankHtml = `<span class="blank-slot">______</span>`;
  if (outcome) {
    if (outcome.correct) {
      blankHtml = `<span class="blank-slot filled-correct">${esc(outcome.correctAnswer)}</span>`;
    } else {
      blankHtml = `<span class="blank-slot filled-wrong">${esc(outcome.correctAnswer)}</span>`;
    }
  }
  return `${esc(parts[0])}${blankHtml}${esc(parts.slice(1).join("______"))}`;
}

export class ItineraryPanel {
  constructor(mountEl, { onSelectOption, onNextClient } = {}) {
    this.mountEl = mountEl;
    this.onSelectOption = onSelectOption;
    this.onNextClient = onNextClient;
  }

  render({ client, outcome = null, index = 0, total = 20, nextComboMult = 1 }) {
    if (!this.mountEl || !client) return;

    const tagLabel = GRAMMAR_TAG_LABELS[client.grammarTag] || "GRAMMAR RULE";
    const isAnswered = !!outcome;
    const isLast = index + 1 >= total;

    const optionsHtml = client.options.map((opt, idx) => {
      let stateClass = "";
      if (isAnswered) {
        if (idx === client.correctIndex) {
          stateClass = "is-correct";
        } else if (idx === outcome.selectedIndex && !outcome.correct) {
          stateClass = "is-wrong";
        }
      }
      return `
        <button
          type="button"
          class="option-stamp-btn ${stateClass}"
          data-opt-idx="${idx}"
          ${isAnswered ? "disabled" : ""}
        >
          <span class="option-key">${OPTION_KEYS[idx]}</span>
          <span>${esc(opt)}</span>
        </button>
      `;
    }).join("");

    let explanationHtml = "";
    if (isAnswered) {
      const verdictText = outcome.correct
        ? `BOARDING PASS CLEARED // ${OPTION_KEYS[outcome.correctIndex]} (${outcome.correctAnswer})`
        : outcome.timedOut
          ? `PATIENCE EXPIRED // CORRECT PHRASING: ${OPTION_KEYS[outcome.correctIndex]} (${outcome.correctAnswer})`
          : `PARADOX HOLD // CORRECT PHRASING: ${OPTION_KEYS[outcome.correctIndex]} (${outcome.correctAnswer})`;

      const rewardText = outcome.correct
        ? `+${outcome.pointsAwarded} PTS (+${outcome.tipEarned}G TIP @ ${outcome.comboMultiplier}X)`
        : "TIP COMBO RESET TO 1X";

      explanationHtml = `
        <div class="explanation-card ${outcome.correct ? "" : "is-paradox"}" role="region" aria-label="Grammar Explanation">
          <div class="explanation-header">
            <span class="explanation-verdict">${esc(verdictText)}</span>
            <span class="explanation-reward">${esc(rewardText)}</span>
          </div>
          <p class="explanation-body">${esc(outcome.explanation)}</p>
          <div class="explanation-actions">
            <button type="button" id="btnNextTraveler" class="chrono-btn primary-cta">
              ${isLast ? "FINISH SHIFT &amp; CLAIM COINS [ENTER]" : "CALL NEXT TRAVELER [ENTER]"}
            </button>
          </div>
        </div>
      `;
    }

    this.mountEl.innerHTML = `
      <div class="client-dossier-header">
        <div class="client-name-block">
          <span class="client-name">${esc(client.clientName)}</span>
          <span class="client-era">DESTINATION: ${esc(client.eraDestination)} // CLIENT ${index + 1} OF ${total}</span>
        </div>
        <div class="tag-cluster">
          <span class="flight-badge">${esc(client.flightCode)}</span>
          <span class="grammar-badge">${esc(tagLabel)}</span>
        </div>
      </div>

      <p class="client-quote">"${esc(client.greetingQuote)}"</p>

      <div class="itinerary-ticket-box">
        <div class="ticket-box-label">
          ${isAnswered ? "PROOFREAD CLAUSE // TIMER PAUSED FOR EXPLANATION" : `SELECT PHRASING TO STAMP PASS (NEXT CLEAR: ${nextComboMult}X TIP)`}
        </div>
        <div class="itinerary-sentence">${formatItinerarySentence(client.sentence, outcome)}</div>
      </div>

      <div class="options-grid">
        ${optionsHtml}
      </div>

      ${explanationHtml}
    `;

    if (!isAnswered) {
      this.mountEl.querySelectorAll("[data-opt-idx]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const idx = Number(btn.getAttribute("data-opt-idx"));
          if (typeof this.onSelectOption === "function") {
            this.onSelectOption(idx);
          }
        });
      });
    } else {
      const nextBtn = this.mountEl.querySelector("#btnNextTraveler");
      if (nextBtn) {
        nextBtn.addEventListener("click", () => {
          if (typeof this.onNextClient === "function") {
            this.onNextClient();
          }
        });
      }
    }
  }
}
