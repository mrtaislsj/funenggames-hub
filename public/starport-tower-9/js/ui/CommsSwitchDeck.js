// CommsSwitchDeck.js - Mechanical Comms Switch & Radio Clearance MC Command Deck
// Strict Zero-SVG, Zero-Emoji module

import { createPixelIconCanvas } from "../render/StarportSpriteAtlas.js";

const LETTERS = ["A", "B", "C", "D"];

export class CommsSwitchDeck {
  constructor({ container, onAttemptClearance }) {
    this.container = container;
    this.onAttemptClearance = onAttemptClearance;
  }

  render(snapshot) {
    if (!this.container || !snapshot || !snapshot.question) return;
    const q = snapshot.question;
    const unlocked = Boolean(snapshot.commsUnlocked);
    const eliminated = new Set(snapshot.eliminatedOptions || []);

    this.container.innerHTML = "";

    // Mechanical Comms Switch Bar
    const switchBar = document.createElement("div");
    switchBar.id = "commsSwitchHeaderBar";
    switchBar.className = `comms-switch-bar ${unlocked ? "unlocked" : "locked"}`;

    const leftCluster = document.createElement("div");
    leftCluster.className = "comms-switch-left";
    const icon = createPixelIconCanvas(unlocked ? "unlock" : "lock", 20);
    if (icon) leftCluster.appendChild(icon);

    const statusText = document.createElement("span");
    if (snapshot.isTrueFalse) {
      statusText.textContent = "COMMS SWITCH AUTO-OPEN // TRUE/FALSE STATEMENT (NO EVIDENCE TAP NEEDED)";
    } else if (unlocked) {
      statusText.textContent = "COMMS SWITCH OPEN // SELECT RADIO CLEARANCE COMMAND";
    } else if (q.mode === "RUSH_HOUR_DUAL") {
      statusText.textContent = `DUAL-BAY COMMS LOCKED (${snapshot.foundSentenceIds.length}/${snapshot.requiredCount}) // TAP BOTH BAY-A & BAY-B GIFT LINES`;
    } else {
      statusText.textContent = "COMMS SWITCH LOCKED // TAP PROOF LINE IN SHIP MANIFEST TO UNLOCK";
    }
    leftCluster.appendChild(statusText);

    const rightTag = document.createElement("span");
    rightTag.textContent = unlocked ? "[FREQ: LIVE]" : "[FREQ: GUARDED]";

    switchBar.appendChild(leftCluster);
    switchBar.appendChild(rightTag);
    this.container.appendChild(switchBar);

    // Question Meta Row
    const metaRow = document.createElement("div");
    metaRow.className = "question-meta-row";
    const leftMeta = document.createElement("span");
    leftMeta.textContent = `QUESTION ${q.number} OF ${snapshot.totalQuestions} // ${q.skill.toUpperCase()}`;
    const rightMeta = document.createElement("span");
    rightMeta.textContent = `${q.bayLabel} :: ${q.clearanceType}`;
    metaRow.appendChild(leftMeta);
    metaRow.appendChild(rightMeta);
    this.container.appendChild(metaRow);

    // Verbatim Curriculum Question Prompt
    const promptEl = document.createElement("h3");
    promptEl.className = "question-prompt-text";
    promptEl.textContent = q.prompt;
    this.container.appendChild(promptEl);

    // 4 Radio Clearance Command Buttons
    const grid = document.createElement("div");
    grid.className = "mc-options-grid";

    q.options.forEach((optText, idx) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "mc-option-btn";
      btn.dataset.optionIndex = String(idx);

      const isElim = eliminated.has(idx);
      if (!unlocked) {
        btn.classList.add("locked-switch");
      }
      if (isElim) {
        btn.classList.add("diverted-eliminated");
        btn.disabled = true;
      }

      const keyBox = document.createElement("span");
      keyBox.className = "mc-letter-key";
      keyBox.textContent = LETTERS[idx] || String(idx + 1);

      const labelSpan = document.createElement("span");
      labelSpan.textContent = optText;

      btn.appendChild(keyBox);
      btn.appendChild(labelSpan);

      btn.addEventListener("click", () => {
        if (typeof this.onAttemptClearance === "function") {
          this.onAttemptClearance(idx);
        }
      });

      grid.appendChild(btn);
    });

    this.container.appendChild(grid);
  }
}
