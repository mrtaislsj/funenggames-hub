// ToolBar.js - Submersible Tactical Console (Floodlight Spotlight, Sonar Decoy Filter, O2 Scrubber)
// Strict Zero-SVG, Zero-Emoji module

import { createPixelIcon } from "../render/AbyssalSpriteAtlas.js";

export class ToolBar {
  constructor(rootEl) {
    this.rootEl = rootEl;
  }

  render(snapshot, { onUseTool }) {
    if (!this.rootEl || !snapshot.question) return;
    this.rootEl.textContent = "";

    const tools = [
      {
        id: "spotlight",
        icon: "floodlight",
        label: "LOG SPOTLIGHT",
        costLabel: snapshot.spotlightCharges > 0 ? `FREE (${snapshot.spotlightCharges})` : "22% BAT",
        disabled:
          snapshot.spotlightActive ||
          snapshot.isDirectTrueFalse ||
          snapshot.isBoss ||
          (snapshot.spotlightCharges <= 0 && snapshot.battery < 22)
      },
      {
        id: "filter",
        icon: "sonar",
        label: "FILTER 1 DECOY",
        costLabel: snapshot.filterCharges > 0 ? `FREE (${snapshot.filterCharges})` : "24% BAT",
        disabled:
          snapshot.eliminatedOptions.size >= 2 ||
          (snapshot.filterCharges <= 0 && snapshot.battery < 24)
      },
      {
        id: "o2_scrub",
        icon: "o2",
        label: "SCRUB +20% O2",
        costLabel: "20% BAT",
        disabled: snapshot.oxygen >= 95 || snapshot.battery < 20
      }
    ];

    for (const tool of tools) {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "abyssal-btn tool-console-btn";
      btn.disabled = tool.disabled;
      btn.appendChild(createPixelIcon(tool.icon, 16));

      const copy = document.createElement("span");
      copy.className = "tool-btn-copy";
      const tName = document.createElement("span");
      tName.className = "tool-btn-name";
      tName.textContent = tool.label;
      const tCost = document.createElement("span");
      tCost.className = "tool-btn-cost";
      tCost.textContent = tool.costLabel;
      copy.append(tName, tCost);

      btn.appendChild(copy);
      btn.addEventListener("click", () => onUseTool(tool.id));
      this.rootEl.appendChild(btn);
    }
  }
}
