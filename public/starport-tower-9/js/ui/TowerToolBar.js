// TowerToolBar.js - Orbital Radar Ping & False-Vector Filter Tactical Subsystem Controls
// Strict Zero-SVG, Zero-Emoji module

import { createPixelIconCanvas } from "../render/StarportSpriteAtlas.js";

export class TowerToolBar {
  constructor({ container, onRadarPing, onVectorFilter }) {
    this.container = container;
    this.onRadarPing = onRadarPing;
    this.onVectorFilter = onVectorFilter;
  }

  render(snapshot) {
    if (!this.container || !snapshot) return;
    this.container.innerHTML = "";

    const caption = document.createElement("div");
    caption.style.fontFamily = "var(--font-mono)";
    caption.style.fontSize = "0.74rem";
    caption.style.color = "var(--text-muted)";
    caption.textContent = snapshot.isTrueFalse
      ? "TOWER ASSIST // DIRECT CLEARANCE WAVE (BOOKMARK ANY LINE FREELY)"
      : "TOWER ASSIST SUBSYSTEMS";
    this.container.appendChild(caption);

    const actions = document.createElement("div");
    actions.className = "toolbar-actions";

    const pingBtn = document.createElement("button");
    pingBtn.type = "button";
    pingBtn.className = "tower-btn tool-btn";
    const pingIcon = createPixelIconCanvas("ping", 18);
    if (pingIcon) pingBtn.appendChild(pingIcon);
    pingBtn.appendChild(document.createTextNode(`RADAR PING (${snapshot.pingCharges})`));
    pingBtn.disabled =
      snapshot.pingCharges <= 0 ||
      snapshot.radarPingActive ||
      snapshot.isTrueFalse ||
      snapshot.commsUnlocked;
    pingBtn.addEventListener("click", () => {
      if (typeof this.onRadarPing === "function") this.onRadarPing();
    });

    const filterBtn = document.createElement("button");
    filterBtn.type = "button";
    filterBtn.className = "tower-btn tool-btn";
    const filterIcon = createPixelIconCanvas("filter", 18);
    if (filterIcon) filterBtn.appendChild(filterIcon);
    filterBtn.appendChild(document.createTextNode(`VECTOR FILTER (${snapshot.filterCharges})`));
    filterBtn.disabled = snapshot.filterCharges <= 0 || !snapshot.commsUnlocked;
    filterBtn.addEventListener("click", () => {
      if (typeof this.onVectorFilter === "function") this.onVectorFilter();
    });

    actions.appendChild(pingBtn);
    actions.appendChild(filterBtn);
    this.container.appendChild(actions);
  }
}
