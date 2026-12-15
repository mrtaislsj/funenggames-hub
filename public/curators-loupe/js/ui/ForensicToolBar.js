// ForensicToolBar.js - UV Light Filter & X-Ray Overlay Active Forensic Instrument Deck
// Strict Zero-SVG, Zero-Emoji module

import { mountPixelIcon } from "../render/CuratorSpriteAtlas.js";

export class ForensicToolBar {
  constructor(rootEl, { onActivateUv, onActivateXray }) {
    this.rootEl = rootEl;
    this.onActivateUv = onActivateUv;
    this.onActivateXray = onActivateXray;

    if (this.rootEl) {
      this.rootEl.addEventListener("click", (e) => {
        if (e.target.closest("#btnToolUv")) {
          if (typeof this.onActivateUv === "function") this.onActivateUv();
        } else if (e.target.closest("#btnToolXray")) {
          if (typeof this.onActivateXray === "function") this.onActivateXray();
        }
      });
    }
  }

  render(snapshot, upgrades = {}) {
    if (!this.rootEl) return;

    const uvLvl = upgrades?.uvLight || 1;
    const xrayLvl = upgrades?.xrayOverlay || 1;

    const uvDisabled = !snapshot.uvActive && snapshot.uvCharges <= 0;
    const xrayDisabled = !snapshot.xrayActive && snapshot.xrayCharges <= 0;

    this.rootEl.innerHTML = `
      <div class="toolbar-label-block">
        <span class="toolbar-heading">FORENSIC INSTRUMENTS</span>
        <span class="toolbar-hint">Deploy UV Light [U] for key nouns/dates or X-Ray [X] for subtext</span>
      </div>

      <div class="forensic-tools-row">
        <button
          type="button"
          id="btnToolUv"
          class="tool-action-btn uv-tool ${snapshot.uvActive ? "is-active" : ""}"
          ${uvDisabled ? "disabled" : ""}
        >
          <span id="toolIconUv" class="meter-icon-slot"></span>
          <span class="tool-btn-copy">
            <span class="tool-btn-name">UV LIGHT FILTER (LV.${uvLvl})</span>
            <span class="tool-btn-charges">${snapshot.uvActive ? "ACTIVE ON PLATE" : `CHARGES: ${snapshot.uvCharges}`}</span>
          </span>
        </button>

        <button
          type="button"
          id="btnToolXray"
          class="tool-action-btn xray-tool ${snapshot.xrayActive ? "is-active" : ""}"
          ${xrayDisabled ? "disabled" : ""}
        >
          <span id="toolIconXray" class="meter-icon-slot"></span>
          <span class="tool-btn-copy">
            <span class="tool-btn-name">X-RAY OVERLAY (LV.${xrayLvl})</span>
            <span class="tool-btn-charges">${snapshot.xrayActive ? "ACTIVE ON PLATE" : `CHARGES: ${snapshot.xrayCharges}`}</span>
          </span>
        </button>
      </div>
    `;

    mountPixelIcon(this.rootEl.querySelector("#toolIconUv"), "uvLight", 28);
    mountPixelIcon(this.rootEl.querySelector("#toolIconXray"), "xrayOverlay", 28);
  }
}
