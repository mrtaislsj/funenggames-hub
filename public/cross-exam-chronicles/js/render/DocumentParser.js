// Cross-Exam Chronicles — Semantic Document Reader & Canvas Crimson Logic-Thread Overlay
// Strictly ZERO line numbers and ZERO SVG!

export class DocumentParser {
  constructor(scrollWrap, contentEl, logicCanvas, onSentenceClick) {
    this.scrollWrap = scrollWrap;
    this.contentEl = contentEl;
    this.logicCanvas = logicCanvas;
    this.ctx = logicCanvas.getContext("2d");
    this.onSentenceClick = onSentenceClick;

    this.sentenceElements = new Map();
    this.sectionElements = new Map();
    this.paragraphElements = new Map();
    this.activeThreadIds = [];
    this.threadProgress = 0;
    this.animId = null;

    window.addEventListener("resize", () => this.resizeCanvas());
    this.scrollWrap.addEventListener("scroll", () => this.drawThreads());
  }

  renderPassage(caseData, options = {}) {
    this.contentEl.innerHTML = "";
    this.sentenceElements.clear();
    this.sectionElements.clear();
    this.paragraphElements.clear();

    const stamp = document.createElement("div");
    stamp.className = "case-stamp";
    stamp.textContent = `${caseData.caseNumber} • COURT EXHIBIT`;
    this.contentEl.appendChild(stamp);

    for (const sec of caseData.sections) {
      const secEl = document.createElement("section");
      secEl.className = "passage-section";
      secEl.dataset.sectionId = sec.id;

      const heading = document.createElement("h2");
      heading.className = "passage-heading";
      const headingText = document.createElement("span");
      headingText.textContent = sec.heading;
      heading.appendChild(headingText);

      const note = document.createElement("span");
      note.className = "section-cleared-note hidden";
      note.textContent = "CLEARED";
      heading.appendChild(note);

      secEl.appendChild(heading);

      for (const para of sec.paragraphs) {
        const pEl = document.createElement("p");
        pEl.className = "passage-paragraph";
        if (options.showParagraphBounds) pEl.classList.add("literalist-outline");
        pEl.dataset.paragraphId = para.id;

        para.sentences.forEach((s, idx) => {
          const span = document.createElement("span");
          span.className = "sentence";
          span.dataset.sid = s.id;
          span.textContent = s.text;
          span.addEventListener("click", () => this.onSentenceClick(s.id));
          pEl.appendChild(span);

          if (idx < para.sentences.length - 1) {
            pEl.appendChild(document.createTextNode(" "));
          }
          this.sentenceElements.set(s.id, span);
        });

        secEl.appendChild(pEl);
        this.paragraphElements.set(para.id, pEl);
      }

      this.contentEl.appendChild(secEl);
      this.sectionElements.set(sec.id, secEl);
    }

    requestAnimationFrame(() => this.resizeCanvas());
  }

  resizeCanvas() {
    const w = this.scrollWrap.scrollWidth;
    const h = this.scrollWrap.scrollHeight;
    this.logicCanvas.width = Math.max(1, w);
    this.logicCanvas.height = Math.max(1, h);
    this.logicCanvas.style.width = `${w}px`;
    this.logicCanvas.style.height = `${h}px`;
    this.drawThreads();
  }

  clearHighlights() {
    for (const el of this.sentenceElements.values()) {
      el.classList.remove(
        "evidence-locked",
        "evidence-a",
        "evidence-b",
        "trap-hit",
        "wrong-hit",
        "reread-pulse",
        "profiler-shimmer"
      );
    }
    for (const sec of this.sectionElements.values()) {
      sec.classList.remove("dimmed");
    }
    this.activeThreadIds = [];
    this.drawThreads();
  }

  applyProfilerHints(question, enabled) {
    if (!enabled || !question) return;
    if (question.skill === "inference" || question.evidenceType === "dual") {
      for (const sid of question.requiredEvidence) {
        const el = this.sentenceElements.get(sid);
        if (el) el.classList.add("profiler-shimmer");
      }
    }
  }

  applyPressDimming(targetParagraphId) {
    for (const sec of this.sectionElements.values()) {
      const hasTarget = !!sec.querySelector(`[data-paragraph-id="${targetParagraphId}"]`);
      if (!hasTarget) sec.classList.add("dimmed");
    }
  }

  updateClearedSections(clearedSet, hasHighlighterRelic) {
    if (!hasHighlighterRelic) return;
    for (const [secId, secEl] of this.sectionElements.entries()) {
      const badge = secEl.querySelector(".section-cleared-note");
      if (badge) {
        badge.classList.toggle("hidden", !clearedSet.has(secId));
      }
    }
  }

  markEvidenceFound(foundIds, isDual) {
    foundIds.forEach((sid, idx) => {
      const el = this.sentenceElements.get(sid);
      if (!el) return;
      el.classList.remove("profiler-shimmer");
      if (isDual) {
        el.classList.add(idx === 0 ? "evidence-a" : "evidence-b");
      } else {
        el.classList.add("evidence-locked");
      }
    });

    if (foundIds.length >= 1) {
      this.activeThreadIds = [...foundIds];
      this.animateThread();
    }
  }

  flashWrongSentence(sid, isTrap) {
    const el = this.sentenceElements.get(sid);
    if (!el) return;
    const cls = isTrap ? "trap-hit" : "wrong-hit";
    el.classList.remove(cls);
    void el.offsetWidth;
    el.classList.add(cls);
    setTimeout(() => el.classList.remove(cls), 750);
  }

  setRereadPulse(foundIds, active) {
    for (const sid of foundIds) {
      const el = this.sentenceElements.get(sid);
      if (el) el.classList.toggle("reread-pulse", active);
    }
  }

  animateThread() {
    if (this.animId) cancelAnimationFrame(this.animId);
    this.threadProgress = 0;
    const step = () => {
      this.threadProgress = Math.min(1, this.threadProgress + 0.08);
      this.drawThreads();
      if (this.threadProgress < 1) {
        this.animId = requestAnimationFrame(step);
      } else {
        this.animId = null;
      }
    };
    this.animId = requestAnimationFrame(step);
  }

  _getSentenceCenter(sid) {
    const el = this.sentenceElements.get(sid);
    if (!el) return null;
    const wrapRect = this.scrollWrap.getBoundingClientRect();
    const rect = el.getBoundingClientRect();
    return {
      x: rect.left - wrapRect.left + this.scrollWrap.scrollLeft + rect.width / 2,
      y: rect.top - wrapRect.top + this.scrollWrap.scrollTop + rect.height / 2
    };
  }

  // Draws animated 16-bit Canvas crimson "Red String" logic threads (NO SVG!)
  drawThreads() {
    const ctx = this.ctx;
    ctx.clearRect(0, 0, this.logicCanvas.width, this.logicCanvas.height);
    if (this.activeThreadIds.length === 0) return;

    const pts = this.activeThreadIds
      .map((id) => this._getSentenceCenter(id))
      .filter(Boolean);

    if (pts.length === 2) {
      // Dual-Exhibit Synthesis: Crimson Red String connecting Exhibit A <-> Exhibit B
      const [a, b] = pts;
      const midX = (a.x + b.x) / 2 - 42;
      const midY = (a.y + b.y) / 2;

      ctx.save();
      ctx.lineCap = "round";

      // Outer crimson glow
      ctx.strokeStyle = "rgba(232, 59, 59, 0.45)";
      ctx.lineWidth = 7;
      this._strokePartialQuadratic(ctx, a, { x: midX, y: midY }, b, this.threadProgress);

      // Core crimson thread
      ctx.strokeStyle = "#d91c2b";
      ctx.lineWidth = 3;
      this._strokePartialQuadratic(ctx, a, { x: midX, y: midY }, b, this.threadProgress);

      // Bright gold dashed highlight
      ctx.strokeStyle = "#ffd659";
      ctx.lineWidth = 1.5;
      ctx.setLineDash([6, 6]);
      this._strokePartialQuadratic(ctx, a, { x: midX, y: midY }, b, this.threadProgress);
      ctx.setLineDash([]);

      // Pin nodes
      this._drawPin(ctx, a.x, a.y, "A");
      if (this.threadProgress >= 0.95) {
        this._drawPin(ctx, b.x, b.y, "B");
      }
      ctx.restore();
    } else if (pts.length === 1) {
      // Single-Exhibit: Golden pin + thread leading toward the courtroom stage on the right
      const a = pts[0];
      const edge = { x: this.logicCanvas.width - 8, y: a.y - 18 };
      const ctrl = { x: (a.x + edge.x) / 2, y: a.y - 36 };

      ctx.save();
      ctx.strokeStyle = "rgba(255, 214, 89, 0.45)";
      ctx.lineWidth = 5;
      this._strokePartialQuadratic(ctx, a, ctrl, edge, this.threadProgress);

      ctx.strokeStyle = "#c98600";
      ctx.lineWidth = 2;
      ctx.setLineDash([5, 5]);
      this._strokePartialQuadratic(ctx, a, ctrl, edge, this.threadProgress);
      ctx.setLineDash([]);

      this._drawPin(ctx, a.x, a.y, "★");
      ctx.restore();
    }
  }

  _strokePartialQuadratic(ctx, p0, p1, p2, tMax) {
    const steps = 28;
    const limit = Math.max(1, Math.floor(steps * tMax));
    ctx.beginPath();
    ctx.moveTo(p0.x, p0.y);
    for (let i = 1; i <= limit; i++) {
      const t = i / steps;
      const inv = 1 - t;
      const x = inv * inv * p0.x + 2 * inv * t * p1.x + t * t * p2.x;
      const y = inv * inv * p0.y + 2 * inv * t * p1.y + t * t * p2.y;
      ctx.lineTo(x, y);
    }
    ctx.stroke();
  }

  _drawPin(ctx, x, y, label) {
    ctx.fillStyle = "#140b07";
    ctx.fillRect(Math.round(x - 10), Math.round(y - 10), 20, 20);
    ctx.fillStyle = label === "B" ? "#d91c2b" : "#d4961a";
    ctx.fillRect(Math.round(x - 8), Math.round(y - 8), 16, 16);
    ctx.fillStyle = "#ffffff";
    ctx.font = "bold 9px 'Press Start 2P', monospace";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(label, Math.round(x), Math.round(y + 1));
  }
}
