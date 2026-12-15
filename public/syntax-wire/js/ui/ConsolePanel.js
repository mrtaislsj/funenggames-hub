// ConsolePanel.js - Encrypted Override Sentence, 4 Color-Coded Wire Terminals & Post-Answer Explanation Card
// Strict Zero-SVG, Zero-Emoji module

import { WIRE_CHANNELS } from "../../data/prepositions_p3.js";
import { STATES } from "../core/DefusalFSM.js";

function esc(str) {
  return String(str ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

export class ConsolePanel {
  constructor(rootEl, { onWireSnip, onNextCircuit, onTerminalHover } = {}) {
    this.rootEl = rootEl;
    this.onWireSnip = onWireSnip || null;
    this.onNextCircuit = onNextCircuit || null;
    this.onTerminalHover = onTerminalHover || null;
  }

  highlightCanvasHoveredWire(wireIndex) {
    if (!this.rootEl) return;
    this.rootEl.querySelectorAll(".wire-terminal-btn").forEach((btn) => {
      const idx = Number(btn.dataset.wire);
      btn.classList.toggle("canvas-hovered", idx === wireIndex);
    });
  }

  render(snapshot) {
    if (!this.rootEl || !snapshot || !snapshot.circuit) return;
    const c = snapshot.circuit;
    const isPaused = snapshot.state === STATES.EXPLANATION_PAUSE;
    const snip = snapshot.lastSnip;
    const isLast = snapshot.currentIndex >= snapshot.totalCircuits - 1;

    let blankHtml = `<span class="blank-slot">______</span>`;
    if (isPaused && snip) {
      const slotClass = snip.correct ? "filled-safe" : "filled-corrected";
      blankHtml = `<span class="blank-slot ${slotClass}">${esc(snip.correctWord)}</span>`;
    }

    const terminalsHtml = WIRE_CHANNELS.map((ch, idx) => {
      const word = c.options[idx] || "";
      let stateClass = "";
      if (isPaused && snip) {
        if (idx === snip.correctIndex) stateClass = "is-correct";
        else if (idx === snip.chosenIndex && !snip.correct) stateClass = "is-wrong";
      }
      return `
        <button
          type="button"
          class="wire-terminal-btn ${stateClass}"
          data-wire="${idx}"
          ${isPaused ? "disabled" : ""}
        >
          <span class="wire-key-badge">${esc(ch.letter)}</span>
          <span class="wire-option-word">${esc(word)}</span>
          <span class="wire-channel-tag">${esc(ch.name)}</span>
        </button>
      `;
    }).join("");

    let explanationHtml = "";
    if (isPaused && snip) {
      const correctChannel = WIRE_CHANNELS[snip.correctIndex] || WIRE_CHANNELS[0];
      const statusHeadline = snip.correct
        ? `SAFE WIRE SNIPPED (+${snip.pointsAwarded} PTS) // TIMER PAUSED`
        : `SHORT CIRCUIT! CLOCK SPEED DOUBLED (${snip.prevMultiplier}X -> ${snip.nextMultiplier}X)`;
      const answerSummary = snip.correct
        ? `Correct Wire: ${correctChannel.letter} (${snip.correctWord})`
        : `You snipped ${WIRE_CHANNELS[snip.chosenIndex]?.letter || "?"} (${snip.chosenWord}) — Safe Wire is ${correctChannel.letter} (${snip.correctWord})`;
      const nextLabel = isLast
        ? "COMPLETE VAULT DEFUSAL [ENTER]"
        : "NEXT OVERRIDE CIRCUIT [ENTER]";

      explanationHtml = `
        <div class="explanation-box ${snip.correct ? "" : "is-fault"}" role="region" aria-label="Grammar Explanation">
          <div class="explain-banner-row">
            <span class="explain-status">${esc(statusHeadline)}</span>
            <span class="explain-rule-chip">${esc(snip.ruleCategory)}</span>
          </div>
          <div class="explain-answer-line">${esc(answerSummary)}</div>
          <p class="explain-body-text">${esc(snip.explanation)}</p>
          <button type="button" id="btnNextCircuit" class="vault-btn primary-cta explain-next-btn">
            ${esc(nextLabel)}
          </button>
        </div>
      `;
    }

    this.rootEl.innerHTML = `
      <div class="override-header">
        <span>ENCRYPTED OVERRIDE SENTENCE // CIRCUIT ${snapshot.currentIndex + 1} OF ${snapshot.totalCircuits}</span>
        <span>${isPaused ? "STATUS: EXPLANATION REVIEW" : "STATUS: ARMED"}</span>
      </div>

      <div class="sentence-vault-box">
        ${esc(c.before)} ${blankHtml} ${esc(c.after)}
      </div>

      <div class="wire-terminals-grid">
        ${terminalsHtml}
      </div>

      ${explanationHtml}
    `;

    this.rootEl.querySelectorAll(".wire-terminal-btn").forEach((btn) => {
      const idx = Number(btn.dataset.wire);
      btn.addEventListener("mouseenter", () => {
        if (this.onTerminalHover) this.onTerminalHover(idx);
      });
      btn.addEventListener("mouseleave", () => {
        if (this.onTerminalHover) this.onTerminalHover(-1);
      });
      btn.addEventListener("click", () => {
        if (this.onWireSnip) this.onWireSnip(idx);
      });
    });

    const nextBtn = this.rootEl.querySelector("#btnNextCircuit");
    if (nextBtn) {
      nextBtn.addEventListener("click", () => {
        if (this.onNextCircuit) this.onNextCircuit();
      });
    }
  }
}
