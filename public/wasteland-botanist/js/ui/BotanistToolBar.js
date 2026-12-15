// BotanistToolBar.js - Active Greenhouse Scanners & Unlocked Heirloom Seed Tray
// Strict Zero-SVG, Zero-Emoji module

import { HEIRLOOM_CATALOG } from "../../data/passage_may_alice.js";
import { STATES } from "../core/BotanistFSM.js";
import { createIconCanvas } from "../render/BotanistSpriteAtlas.js";

export class BotanistToolBar {
  constructor({ containerEl, onMyceliumPulse, onBlightFilter }) {
    this.containerEl = containerEl;
    this.onMyceliumPulse = onMyceliumPulse || (() => {});
    this.onBlightFilter = onBlightFilter || (() => {});
  }

  render(snapshot) {
    if (!this.containerEl || !snapshot) return;
    this.containerEl.innerHTML = "";

    const toolsWrap = document.createElement("div");
    toolsWrap.className = "active-tools-cluster";

    const pulseBtn = document.createElement("button");
    pulseBtn.type = "button";
    pulseBtn.id = "btnMyceliumPulse";
    pulseBtn.className = "botanist-btn mini-btn";
    pulseBtn.disabled =
      snapshot.pulseCharges <= 0 || snapshot.state !== STATES.EVIDENCE_SCAN;
    pulseBtn.textContent = `MYCELIUM PULSE (${snapshot.pulseCharges})`;
    pulseBtn.title = "Highlight the journal entry containing the proving evidence";
    pulseBtn.addEventListener("click", () => this.onMyceliumPulse());

    const filterBtn = document.createElement("button");
    filterBtn.type = "button";
    filterBtn.id = "btnBlightFilter";
    filterBtn.className = "botanist-btn mini-btn";
    filterBtn.disabled =
      snapshot.filterCharges <= 0 || snapshot.state !== STATES.VAULT_OPEN;
    filterBtn.textContent = `BLIGHT FILTER (${snapshot.filterCharges})`;
    filterBtn.title = "Quarantine 1 wrong seed choice once latches are open";
    filterBtn.addEventListener("click", () => this.onBlightFilter());

    toolsWrap.append(pulseBtn, filterBtn);

    const trayWrap = document.createElement("div");
    trayWrap.className = "heirloom-tray-cluster";

    const trayLabel = document.createElement("span");
    trayLabel.style.fontSize = "0.72rem";
    trayLabel.style.fontWeight = "800";
    trayLabel.style.color = "var(--text-muted)";
    trayLabel.textContent = "HEIRLOOM SEEDS:";
    trayWrap.appendChild(trayLabel);

    const unlockedIds = new Set(snapshot.unlockedHeirloomIds || []);
    if (unlockedIds.size === 0) {
      const empty = document.createElement("span");
      empty.style.fontSize = "0.74rem";
      empty.style.color = "var(--text-muted)";
      empty.textContent = "Solve Plot 02 to unlock first rare cultivar";
      trayWrap.appendChild(empty);
    } else {
      for (const seed of HEIRLOOM_CATALOG) {
        if (!unlockedIds.has(seed.id)) continue;
        const chip = document.createElement("span");
        chip.className = "seed-chip";
        chip.title = seed.perk;
        const icon = createIconCanvas("heirloom", 15, seed.palette);
        if (icon) chip.appendChild(icon);
        const txt = document.createElement("span");
        txt.textContent = seed.name;
        chip.appendChild(txt);
        trayWrap.appendChild(chip);
      }
    }

    this.containerEl.append(toolsWrap, trayWrap);
  }
}
