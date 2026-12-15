// DepthLockDeck.js - Brass Depth-Gauge Lock Question Deck (Visible Options + Auto-Open on True/False)
// Strict Zero-SVG, Zero-Emoji module

import { STATES } from "../core/DiveFSM.js";
import { createPixelIcon } from "../render/AbyssalSpriteAtlas.js";

const LETTERS = ["A", "B", "C", "D"];

export class DepthLockDeck {
  constructor(rootEl) {
    this.rootEl = rootEl;
  }

  render(snapshot, { onOptionClick }) {
    const q = snapshot.question;
    if (!q || !this.rootEl) return;

    const isUnlocked = snapshot.state === STATES.LOCKS_OPEN || snapshot.isDirectTrueFalse;
    const isTfDirect = snapshot.isDirectTrueFalse;
    const isBoss = q.mode === "LEVIATHAN_DUAL";
    const reqCount = (q.requiredSentenceIds || []).length;
    const foundCount = snapshot.foundSentenceIds.length;

    this.rootEl.textContent = "";
    this.rootEl.classList.toggle("boss-mode", isBoss);

    // Top metadata bar
    const metaRow = document.createElement("div");
    metaRow.className = "deck-meta-row";
    const qCounter = document.createElement("span");
    qCounter.className = "deck-stage-pill";
    qCounter.textContent = `DIVE STAGE ${snapshot.qIndex + 1} / ${snapshot.totalQuestions} // ${(q.skill || "CLOSE READING").toUpperCase()}`;
    const depthLabel = document.createElement("span");
    depthLabel.className = "deck-depth-pill";
    depthLabel.textContent = q.partLabel || `DEPTH ${q.depthMeters}M`;
    metaRow.append(qCounter, depthLabel);
    this.rootEl.appendChild(metaRow);

    // Question Prompt
    const promptEl = document.createElement("h3");
    promptEl.className = "deck-question-prompt";
    promptEl.textContent = `${q.number}. ${q.prompt}`;
    this.rootEl.appendChild(promptEl);

    // Numbered Sub-Items Box (e.g., Q3: 1. paper plates, 2. paper spoons, 3. rubbish bins, 4. bags)
    if (Array.isArray(q.subItems) && q.subItems.length > 0) {
      const subGrid = document.createElement("div");
      subGrid.className = "sub-items-grid";
      q.subItems.forEach((itemText, idx) => {
        const item = document.createElement("div");
        item.className = "sub-item-chip";
        const num = document.createElement("span");
        num.className = "sub-item-num";
        num.textContent = `${idx + 1}.`;
        const txt = document.createElement("span");
        txt.textContent = itemText;
        item.append(num, txt);
        subGrid.appendChild(item);
      });
      this.rootEl.appendChild(subGrid);
    }

    // Brass Depth-Gauge Lock Status Strip
    const lockStrip = document.createElement("div");
    lockStrip.className = `brass-lock-strip${isUnlocked ? " unlocked" : " locked"}`;
    lockStrip.appendChild(createPixelIcon(isUnlocked ? "unlock" : "lock", 18));
    const stripLabel = document.createElement("span");
    stripLabel.textContent = isTfDirect
      ? "TRUE / FALSE STATEMENT — NO EVIDENCE TAP NEEDED · SELECT ANSWER DIRECTLY"
      : isUnlocked
        ? "BRASS DEPTH-GAUGE LOCKS RETRACTED — SELECT NAVIGATION ACTION"
        : isBoss
          ? `LEVIATHAN DUAL LOCK (${foundCount}/${reqCount}) — TAP 1 EVIDENCE LINE IN LOG A & 1 IN LOG B`
          : `BRASS DEPTH-GAUGE LOCKED (${foundCount}/${reqCount}) — TAP EXACT SENTENCE IN EXPEDITION LOG`;
    lockStrip.appendChild(stripLabel);
    this.rootEl.appendChild(lockStrip);

    // 4 Visible, Unblurred Multiple-Choice Actions Inside Brass Depth-Gauge Plates
    const optionsGrid = document.createElement("div");
    optionsGrid.className = "mc-brass-grid";

    q.options.forEach((optText, idx) => {
      const btn = document.createElement("button");
      btn.type = "button";
      const eliminated = snapshot.eliminatedOptions.has(idx);
      btn.className = `brass-option-btn ${isUnlocked ? "unlocked" : "locked"}${eliminated ? " eliminated" : ""}`;
      btn.dataset.idx = String(idx);
      btn.disabled = eliminated;

      const leftGroup = document.createElement("span");
      leftGroup.className = "option-text-group";
      const letterBadge = document.createElement("span");
      letterBadge.className = "option-letter-dial";
      letterBadge.textContent = LETTERS[idx] || String(idx + 1);
      const labelSpan = document.createElement("span");
      labelSpan.className = "option-copy";
      labelSpan.textContent = optText;
      leftGroup.append(letterBadge, labelSpan);
      btn.appendChild(leftGroup);

      // Brass Depth-Gauge Clasp Indicator
      const clasp = document.createElement("span");
      clasp.className = `brass-clasp-tag${isUnlocked ? " open" : ""}`;
      clasp.appendChild(createPixelIcon(isUnlocked ? "unlock" : "lock", 14));
      const cText = document.createElement("span");
      cText.textContent = eliminated ? "FILTERED" : isUnlocked ? "READY" : "DEPTH LOCK";
      clasp.appendChild(cText);
      btn.appendChild(clasp);

      btn.addEventListener("click", () => onOptionClick(idx, btn));
      optionsGrid.appendChild(btn);
    });

    this.rootEl.appendChild(optionsGrid);
  }

  rattleLockedButton(btn) {
    if (!btn) return;
    btn.classList.remove("clasp-rattle");
    void btn.offsetWidth;
    btn.classList.add("clasp-rattle");
    setTimeout(() => btn.classList.remove("clasp-rattle"), 380);
  }
}
