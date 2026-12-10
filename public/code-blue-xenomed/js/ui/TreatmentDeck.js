// TreatmentDeck.js — Legible-but-Locked MC Treatment Containment Deck (Single & Multi-Select Support)
import { createPixelIcon } from "../sprites/ui-icons.js";
import { STATES, isTrueFalseQuestion } from "../core/TriageFSM.js";

const LETTERS = ["A", "B", "C", "D"];

export class TreatmentDeck {
  constructor(rootEl) {
    this.rootEl = rootEl;
  }

  render(snapshot, { onOptionClick, onMultiSubmit }) {
    const q = snapshot.question;
    if (!q) return;
    const isUnlocked = snapshot.state === STATES.DECK_UNLATCHED;
    const isTfDirect = isTrueFalseQuestion(q);
    const canAnswer = isUnlocked || isTfDirect;
    const isMulti = Array.isArray(q.correctIndices);
    const reqCount = (q.requiredSentenceIds || []).length;
    const foundCount = snapshot.foundSentenceIds.length;

    this.rootEl.textContent = "";

    // Meta row
    const meta = document.createElement("div");
    meta.className = "question-meta";
    const qTag = document.createElement("span");
    qTag.textContent = `CASE QUERY ${snapshot.qIndex + 1} / ${snapshot.totalQuestions} · ${(q.skill || "TRIAGE").toUpperCase()}`;
    const partTag = document.createElement("span");
    partTag.textContent = q.partLabel || (q.mode === "OUTBREAK_DUAL" ? "OUTBREAK BOSS WAVE" : "CLINICAL ANALYSIS");
    meta.append(qTag, partTag);
    this.rootEl.appendChild(meta);

    // Question prompt
    const prompt = document.createElement("h3");
    prompt.className = "question-prompt";
    prompt.textContent = q.prompt;
    this.rootEl.appendChild(prompt);

    if (isMulti) {
      const mNote = document.createElement("div");
      mNote.className = "multi-select-banner";
      mNote.textContent = "MULTI-TREATMENT PROTOCOL: Select ALL matching answers, then click CONFIRM SELECTION.";
      this.rootEl.appendChild(mNote);
    }

    // Lock status strip
    const strip = document.createElement("div");
    strip.className = `lock-status-strip${canAnswer ? " unlocked" : ""}`;
    const stripLeft = document.createElement("span");
    stripLeft.style.display = "inline-flex";
    stripLeft.style.alignItems = "center";
    stripLeft.style.gap = "8px";
    stripLeft.appendChild(createPixelIcon(canAnswer ? "unlock" : "lock", 16));
    const stripText = document.createElement("span");
    stripText.textContent = isUnlocked
      ? "SAFETY LATCHES RETRACTED — AUTHORIZE TREATMENT"
      : isTfDirect
        ? "TRUE / FALSE STATEMENT — CHOOSE ANSWER DIRECTLY (OR TAP CHART EVIDENCE FIRST)"
        : q.mode === "OUTBREAK_DUAL"
          ? `OUTBREAK LINK REQUIRED: TAP EVIDENCE IN BOTH BIO-BED A & BIO-BED B (${foundCount}/${reqCount})`
          : `BIOMARKER REQUIRED: TAP SUPPORTING SENTENCE IN CHART (${foundCount}/${reqCount})`;
    stripLeft.appendChild(stripText);
    strip.appendChild(stripLeft);
    this.rootEl.appendChild(strip);

    // 4 Legible, Unblurred MC Options
    const grid = document.createElement("div");
    grid.className = "mc-grid";
    q.options.forEach((optText, idx) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = `mc-option-btn${canAnswer ? " unlocked" : " locked"}`;
      if (snapshot.eliminatedOptions.has(idx)) btn.classList.add("eliminated");
      if (isMulti && snapshot.selectedMultiOptions.has(idx)) btn.classList.add("selected-multi");
      btn.dataset.idx = String(idx);

      const labelWrap = document.createElement("span");
      labelWrap.className = "mc-label";
      const keyBadge = document.createElement("span");
      keyBadge.className = "mc-key";
      keyBadge.textContent = LETTERS[idx] || String(idx + 1);
      const txt = document.createElement("span");
      txt.textContent = optText;
      labelWrap.append(keyBadge, txt);
      btn.appendChild(labelWrap);

      if (!canAnswer) {
        const latch = document.createElement("span");
        latch.className = "mc-latch-badge";
        latch.appendChild(createPixelIcon("lock", 14));
        const lTxt = document.createElement("span");
        lTxt.textContent = "BIOMARKER REQUIRED";
        latch.appendChild(lTxt);
        btn.appendChild(latch);
      } else if (isMulti && snapshot.selectedMultiOptions.has(idx)) {
        const sel = document.createElement("span");
        sel.className = "mc-latch-badge";
        sel.style.borderColor = "#34d399";
        sel.style.color = "#a7f3d0";
        sel.textContent = "SELECTED";
        btn.appendChild(sel);
      }

      btn.addEventListener("click", () => onOptionClick(idx, btn));
      grid.appendChild(btn);
    });
    this.rootEl.appendChild(grid);

    if (isMulti) {
      const submitBtn = document.createElement("button");
      submitBtn.type = "button";
      submitBtn.className = "clinical-btn emerald";
      submitBtn.textContent = canAnswer
        ? `CONFIRM SELECTION (${snapshot.selectedMultiOptions.size} SELECTED)`
        : "EXTRACT BIOMARKER TO CONFIRM";
      submitBtn.disabled = !canAnswer || snapshot.selectedMultiOptions.size === 0;
      submitBtn.addEventListener("click", () => onMultiSubmit());
      this.rootEl.appendChild(submitBtn);
    }
  }

  rattleButton(btn) {
    if (!btn) return;
    btn.classList.remove("latch-rattle");
    void btn.offsetWidth;
    btn.classList.add("latch-rattle");
    setTimeout(() => btn.classList.remove("latch-rattle"), 380);
  }
}
