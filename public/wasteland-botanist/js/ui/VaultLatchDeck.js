// VaultLatchDeck.js - Seed-Vault Latch Question Deck & Passive Heirloom Inference Hint Banner
// Strict Zero-SVG, Zero-Emoji module

import { HEIRLOOM_CATALOG } from "../../data/passage_may_alice.js";
import { STATES } from "../core/BotanistFSM.js";
import { createIconCanvas } from "../render/BotanistSpriteAtlas.js";

export class VaultLatchDeck {
  constructor({ containerEl, onSelectOption }) {
    this.containerEl = containerEl;
    this.onSelectOption = onSelectOption || (() => {});
    this.lastQuestionId = null;
    this.wasLocked = true;
  }

  render(snapshot) {
    if (!this.containerEl || !snapshot || !snapshot.question) return;
    const q = snapshot.question;
    const isLocked = snapshot.state === STATES.EVIDENCE_SCAN;
    const justUnlatched = this.lastQuestionId === q.id && this.wasLocked && !isLocked;
    this.lastQuestionId = q.id;
    this.wasLocked = isLocked;

    this.containerEl.innerHTML = "";
    this.containerEl.classList.toggle("vault-just-unlatched", justUnlatched);

    // Top row: Vault stage tag + Latch status badge
    const headerRow = document.createElement("div");
    headerRow.className = "vault-header-row";

    const stageTag = document.createElement("span");
    stageTag.className = "vault-stage-tag";
    stageTag.textContent = `${q.vaultLabel}  //  PLOT ${q.number} OF ${snapshot.totalQuestions}`;

    const statusPill = document.createElement("span");
    statusPill.className = `vault-status-pill ${isLocked ? "locked" : "open"}`;
    if (snapshot.skipEvidence) {
      statusPill.textContent = "AUTO-UNLATCHED // TRUE-FALSE AUDIT";
    } else if (isLocked) {
      statusPill.textContent = "LATCHED // TAP DIARY EVIDENCE FIRST";
    } else {
      statusPill.textContent = "UNLATCHED // CHOOSE SEED PACKET";
    }

    headerRow.append(stageTag, statusPill);
    this.containerEl.appendChild(headerRow);

    // Botanical directive strip
    const directive = document.createElement("div");
    directive.className = "vault-directive-bar";
    directive.textContent = q.botanicalDirective || "";
    this.containerEl.appendChild(directive);

    // Passive Heirloom Seed Resonance Hint Banner (active on inference stages when heirloom seeds unlocked)
    if (snapshot.activePassiveHint) {
      const hintMeta = snapshot.activePassiveHint;
      const seedDef = HEIRLOOM_CATALOG.find((h) => h.id === hintMeta.seedId);
      const hintBanner = document.createElement("div");
      hintBanner.className = "passive-heirloom-banner";

      const seedIcon = createIconCanvas("heirloom", 22, seedDef?.palette || ["#34d399", "#fde047"]);
      if (seedIcon) hintBanner.appendChild(seedIcon);

      const hintCopy = document.createElement("div");
      hintCopy.textContent = `[${hintMeta.seedName}] ${hintMeta.text}`;
      hintBanner.appendChild(hintCopy);
      this.containerEl.appendChild(hintBanner);
    }

    // Verbatim Question Prompt
    const promptEl = document.createElement("h3");
    promptEl.className = "vault-question-prompt";
    promptEl.textContent = `${q.number}. ${q.prompt}`;
    this.containerEl.appendChild(promptEl);

    // 4 Multiple-Choice Seed-Vault Latch Buttons
    const grid = document.createElement("div");
    grid.className = "vault-options-grid";
    const elimSet = new Set(snapshot.eliminatedOptions || []);

    q.options.forEach((optText, idx) => {
      const letter = String.fromCharCode(65 + idx);
      const isElim = elimSet.has(idx);

      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = `vault-option-btn${isLocked ? " vault-latched" : ""}${isElim ? " eliminated" : ""}`;
      btn.dataset.optionIndex = String(idx);
      btn.disabled = isElim;

      const badge = document.createElement("span");
      badge.className = "vault-option-letter";
      badge.textContent = letter;

      const label = document.createElement("span");
      label.textContent = optText;

      btn.append(badge, label);

      if (isLocked) {
        const clamp = document.createElement("span");
        clamp.className = "latch-clamp-bar";
        const lockCanvas = createIconCanvas("latch_locked", 14);
        if (lockCanvas) clamp.appendChild(lockCanvas);
        const lockTxt = document.createElement("span");
        lockTxt.textContent = "LOCKED";
        clamp.appendChild(lockTxt);
        btn.appendChild(clamp);
      }

      btn.addEventListener("click", () => this.onSelectOption(idx, btn));
      grid.appendChild(btn);
    });

    this.containerEl.appendChild(grid);
  }
}
