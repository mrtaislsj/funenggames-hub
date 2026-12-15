// PlayCallClipboard.js - Halftime Tactical Clipboard with Whistle Lock, Visible Play-Calls & T/F Bypass
// Strict Zero-SVG, Zero-Emoji module

import { createPixelIcon } from "../render/TacticianSpriteAtlas.js";

const OPTION_LETTERS = ["A", "B", "C", "D"];

export class PlayCallClipboard {
  constructor(rootEl) {
    this.rootEl = rootEl;
  }

  render(snapshot, handlers = {}) {
    if (!this.rootEl || !snapshot || !snapshot.question) return;
    const q = snapshot.question;
    const locked = Boolean(snapshot.whistleLocked);
    const isTF = Boolean(snapshot.isTrueFalse);
    const booLocked = Boolean(snapshot.booLocked);

    this.rootEl.innerHTML = "";
    this.rootEl.dataset.locked = locked ? "1" : "0";

    // Top Clipboard Clamp & Whistle Status Header
    const header = document.createElement("div");
    header.className = "clipboard-header";

    const leftMeta = document.createElement("div");
    leftMeta.className = "clipboard-play-meta";
    leftMeta.innerHTML = `
      <span class="play-code-tag">${q.playCode || `PLAY 0${snapshot.playNumber}`}</span>
      <span class="play-counter-tag">PLAY ${snapshot.playNumber} OF ${snapshot.totalPlays} // +${q.pointsValue || 2} PTS</span>
    `;

    const lockPill = document.createElement("div");
    if (isTF) {
      lockPill.className = "whistle-status-pill status-tf-direct";
      lockPill.appendChild(createPixelIcon("unlocked", 16));
      const txt = document.createElement("span");
      txt.textContent = "TRUE/FALSE CHECK // AUTO-UNLOCKED";
      lockPill.appendChild(txt);
    } else if (locked) {
      lockPill.className = "whistle-status-pill status-locked";
      lockPill.appendChild(createPixelIcon("whistle", 16));
      const txt = document.createElement("span");
      txt.textContent = "WHISTLE LOCKED // TAP EVIDENCE SENTENCE";
      lockPill.appendChild(txt);
    } else {
      lockPill.className = "whistle-status-pill status-open";
      lockPill.appendChild(createPixelIcon("unlocked", 16));
      const txt = document.createElement("span");
      txt.textContent = "WHISTLE BLOWN // PLAY-CALLS UNLOCKED";
      lockPill.appendChild(txt);
    }

    header.appendChild(leftMeta);
    header.appendChild(lockPill);
    this.rootEl.appendChild(header);

    // Active Playmaker Trait Notification Banner on Clipboard
    if (snapshot.playmakerTriggeredThisPlay) {
      const traitBar = document.createElement("div");
      traitBar.className = "clipboard-trait-banner";
      traitBar.textContent = "#10 KAI VISION SPLIT ACTIVE // 2 WRONG PLAY-CALLS ELIMINATED!";
      this.rootEl.appendChild(traitBar);
    }

    // Question Prompt Box
    const promptBox = document.createElement("div");
    promptBox.className = "clipboard-prompt-box";
    promptBox.innerHTML = `
      <div class="prompt-instruction">CHOOSE THE BEST ANSWER:</div>
      <h3 class="prompt-question-text">${q.number}. ${q.prompt}</h3>
    `;
    this.rootEl.appendChild(promptBox);

    // 4 Tactical Play-Call Buttons (Always Visible! Guarded by Whistle Lock clasp when locked)
    const grid = document.createElement("div");
    grid.className = `playcall-options-grid ${locked ? "grid-whistle-locked" : "grid-unlocked"}`;

    q.options.forEach((optText, idx) => {
      const isEliminated = snapshot.eliminatedIndices?.includes(idx);
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "playcall-option-btn";
      btn.dataset.optionIndex = String(idx);

      if (locked) btn.classList.add("is-whistle-locked");
      if (isEliminated) {
        btn.classList.add("is-eliminated");
        btn.disabled = true;
      }
      if (booLocked) {
        btn.disabled = true;
      }

      const letterBadge = document.createElement("span");
      letterBadge.className = "option-letter-badge";
      letterBadge.textContent = OPTION_LETTERS[idx] || String(idx + 1);

      const textWrap = document.createElement("span");
      textWrap.className = "option-text-body";
      textWrap.textContent = optText;

      const lockTag = document.createElement("span");
      lockTag.className = "option-right-tag";
      if (isEliminated) {
        lockTag.textContent = "SCRATCHED";
      } else if (locked) {
        lockTag.textContent = "LOCKED";
      } else {
        lockTag.textContent = "CALL PLAY";
      }

      btn.appendChild(letterBadge);
      btn.appendChild(textWrap);
      btn.appendChild(lockTag);

      btn.addEventListener("click", () => {
        if (typeof handlers.onSelectOption === "function") {
          handlers.onSelectOption(idx, btn);
        }
      });

      grid.appendChild(btn);
    });

    this.rootEl.appendChild(grid);
  }

  rattleWhistleLock() {
    if (!this.rootEl) return;
    this.rootEl.classList.remove("whistle-rattle");
    void this.rootEl.offsetWidth;
    this.rootEl.classList.add("whistle-rattle");
    setTimeout(() => {
      this.rootEl?.classList.remove("whistle-rattle");
    }, 360);
  }
}
