// Monster Museum: Fossil Restorers -- Interactive 4-Wing Museum Panorama & Field Journal
// Zero SVGs, zero external images, strictly printable ASCII.

import { WINGS, QUESTIONS } from "../data/questions.js";

export class GalleryPanorama {
  constructor(modalEl, atlas, onReExcavate, onJumpWing) {
    this.modalEl = modalEl;
    this.atlas = atlas;
    this.onReExcavate = onReExcavate;
    this.onJumpWing = onJumpWing;
    this.rafId = null;
    this.canvases = [];
    this.stateRef = null;
  }

  open(gameState) {
    this.stateRef = gameState;
    this._renderDom();
    this.modalEl.classList.remove("hidden");
    this._startAnim();
  }

  close() {
    this.modalEl.classList.add("hidden");
    if (this.rafId) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    this.canvases = [];
  }

  _renderDom() {
    const g = this.stateRef;
    const cardsHtml = WINGS.map((w) => {
      const layerStates = w.questionIds.map((qid) => {
        const res = g.questionOutcomes[qid];
        if (res === "correct") return "gold";
        if (res === "missed") return "plaster";
        return "none";
      });
      const goldCount = layerStates.filter((s) => s === "gold").length;
      const patchCount = layerStates.filter((s) => s === "plaster").length;
      const total = w.questionIds.length;
      const isComplete = goldCount === total;
      return `
        <div class="wing-card ${isComplete ? "wing-gold" : ""}" data-wing-id="${w.id}">
          <div class="wing-card-head">
            <span class="wing-era-tag">${w.eraTag}</span>
            <span class="wing-count-pill">${goldCount}/${total} GOLD${patchCount ? ` | ${patchCount} PATCH` : ""}</span>
          </div>
          <canvas class="wing-preview-canvas" width="220" height="128" data-exhibit="${w.exhibitId}" data-wing-index="${w.wingNumber - 1}"></canvas>
          <div class="wing-card-title">${w.title}</div>
          <div class="wing-card-exhibit">${w.exhibitName}</div>
          <p class="wing-card-lore">${w.lore}</p>
          <button type="button" class="px-btn px-btn-brass wing-visit-btn" data-wing-idx="${w.wingNumber - 1}">
            ${isComplete ? "ANIMATE DIORAMA" : "VISIT WING"}
          </button>
        </div>
      `;
    }).join("");

    const patchedIds = Object.entries(g.questionOutcomes)
      .filter(([, v]) => v === "missed")
      .map(([k]) => Number(k));

    const journalHtml = patchedIds.length > 0
      ? `
        <div class="field-journal-box">
          <div class="journal-title">CURATOR'S FIELD JOURNAL -- ${patchedIds.length} GOOFY / PATCHED FOSSIL(S)</div>
          <p class="journal-sub">Re-excavate missed questions to peel off goofy parts and restore pure Golden Exhibits!</p>
          <div class="journal-items">
            ${patchedIds.map((qid) => {
              const q = QUESTIONS.find((item) => item.id === qid);
              return `<span class="journal-chip">Q${qid}: ${q ? q.ruleTag : ""}</span>`;
            }).join("")}
          </div>
          <button type="button" id="btn-reexcavate-patched" class="px-btn px-btn-emerald">RE-EXCAVATE &amp; RESTORE GOLD</button>
        </div>
      `
      : `
        <div class="field-journal-box journal-clean">
          <div class="journal-title">CURATOR'S FIELD JOURNAL -- PRISTINE RECORD</div>
          <p class="journal-sub">No plaster patches recorded! Every restored bone shines in authentic museum gold.</p>
        </div>
      `;

    this.modalEl.innerHTML = `
      <div class="modal-panel panorama-panel">
        <div class="modal-header">
          <div>
            <div class="modal-kicker">GRAND MUSEUM ARCHIVE</div>
            <h2 class="modal-title">4-WING CURIO GALLERY PANORAMA</h2>
          </div>
          <button type="button" id="btn-close-panorama" class="px-btn px-btn-crimson">CLOSE [ESC]</button>
        </div>
        <div class="wings-grid">${cardsHtml}</div>
        ${journalHtml}
      </div>
    `;

    this.canvases = Array.from(this.modalEl.querySelectorAll(".wing-preview-canvas")).map((c) => ({
      canvas: c,
      ctx: c.getContext("2d"),
      exhibitId: c.dataset.exhibit,
      wingIdx: Number(c.dataset.wingIndex),
      boostUntil: 0
    }));

    this.modalEl.querySelector("#btn-close-panorama")?.addEventListener("click", () => this.close());
    this.modalEl.querySelectorAll(".wing-visit-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        const wIdx = Number(btn.dataset.wingIdx);
        const item = this.canvases.find((c) => c.wingIdx === wIdx);
        if (item) item.boostUntil = performance.now() + 2600;
        if (this.onJumpWing) {
          this.onJumpWing(wIdx);
        }
      });
    });
    this.modalEl.querySelector("#btn-reexcavate-patched")?.addEventListener("click", () => {
      this.close();
      if (this.onReExcavate) this.onReExcavate(patchedIds);
    });
  }

  _startAnim() {
    if (this.rafId) cancelAnimationFrame(this.rafId);
    const tick = (now) => {
      if (this.modalEl.classList.contains("hidden")) {
        this.rafId = null;
        return;
      }
      const t = now / 1000;
      const g = this.stateRef;
      for (const item of this.canvases) {
        const w = WINGS[item.wingIdx];
        const ctx = item.ctx;
        ctx.imageSmoothingEnabled = false;
        ctx.fillStyle = w.palette.wallMid;
        ctx.fillRect(0, 0, 220, 128);
        ctx.fillStyle = w.palette.velvet;
        ctx.fillRect(0, 96, 220, 32);
        ctx.fillStyle = w.palette.trim;
        ctx.fillRect(0, 95, 220, 3);

        const layerStates = w.questionIds.map((qid) => {
          const res = g.questionOutcomes[qid];
          if (res === "correct") return "gold";
          if (res === "missed") return "plaster";
          return "none";
        });
        const allRestored = layerStates.every((s) => s !== "none");
        const goofyParts = typeof g.getWingGoofyParts === "function" ? g.getWingGoofyParts(w) : [];
        this.atlas.drawExhibit(ctx, item.exhibitId, 110, 66, {
          scale: 2,
          layerStates,
          goofyParts,
          t,
          completed: allRestored || now < item.boostUntil
        });
      }
      this.rafId = requestAnimationFrame(tick);
    };
    this.rafId = requestAnimationFrame(tick);
  }
}
