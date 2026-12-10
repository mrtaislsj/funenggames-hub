// ChartParser.js — Semantic Sentence Wrapper (NO Line Numbers) & HTML5 Canvas Bioluminescent Logic Threads (ZERO SVG)
export class ChartParser {
  constructor(scrollEl, tabsEl, threadCanvas) {
    this.scrollEl = scrollEl;
    this.tabsEl = tabsEl;
    this.threadCanvas = threadCanvas;
    this.threadCtx = threadCanvas.getContext("2d");
    this.activeTab = "all";
    this.beams = [];
    this.rafId = 0;
    this._onResize = () => this.resizeCanvas();
    window.addEventListener("resize", this._onResize);
    this.resizeCanvas();
  }

  resizeCanvas() {
    this.threadCanvas.width = window.innerWidth;
    this.threadCanvas.height = window.innerHeight;
  }

  renderChart(snapshot, { hasCompendiumGear = false, onSentenceTap }) {
    const ward = snapshot.ward;
    const q = snapshot.question;
    if (!ward || !q) return;

    const isDual = q.mode === "OUTBREAK_DUAL";
    this.tabsEl.textContent = "";

    if (!isDual) {
      const tabs = [{ id: "all", label: "FULL CHART" }, ...(ward.tabs || [])];
      for (const tab of tabs) {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = `chart-tab-btn${this.activeTab === tab.id ? " active" : ""}`;
        btn.textContent = tab.label;
        btn.addEventListener("click", () => {
          this.activeTab = tab.id;
          this.renderChart(snapshot, { hasCompendiumGear, onSentenceTap });
        });
        this.tabsEl.appendChild(btn);
      }
    } else {
      const badge = document.createElement("span");
      badge.className = "chart-tab-btn active";
      badge.textContent = "OUTBREAK BOSS: DUAL-BED BIO-BED A + BIO-BED B";
      this.tabsEl.appendChild(badge);
    }

    this.scrollEl.textContent = "";

    if (isDual && ward.outbreakBeds) {
      const grid = document.createElement("div");
      grid.className = "dual-bed-grid";
      for (const bed of ward.outbreakBeds) {
        const col = document.createElement("div");
        col.className = "bed-column";
        const head = document.createElement("div");
        head.className = "bed-header";
        head.textContent = bed.title;
        col.appendChild(head);
        for (const para of bed.paragraphs) {
          col.appendChild(this._renderParagraph(para, snapshot, { hasCompendiumGear, onSentenceTap }));
        }
        grid.appendChild(col);
      }
      this.scrollEl.appendChild(grid);
      return;
    }

    const reqSet = new Set(q.requiredSentenceIds || []);
    const sections = (ward.sections || []).filter(
      (sec) => this.activeTab === "all" || sec.tabId === this.activeTab
    );

    for (const sec of sections) {
      const hasTarget = sec.paragraphs.some((p) => p.sentences.some((s) => reqSet.has(s.id)));
      const block = document.createElement("div");
      block.className = "chart-section-block";
      if (snapshot.dimIrrelevantActive && !hasTarget) block.classList.add("dimmed");
      if (snapshot.specialtyId === "surgeon" && sec.phase) {
        block.classList.add(`phase-${sec.phase}`);
      }

      const title = document.createElement("div");
      title.className = "chart-section-title";
      const tLeft = document.createElement("span");
      tLeft.textContent = sec.title;
      title.appendChild(tLeft);
      if (snapshot.specialtyId === "surgeon" && sec.phaseLabel) {
        const phaseTag = document.createElement("span");
        phaseTag.textContent = `[${sec.phaseLabel}]`;
        title.appendChild(phaseTag);
      }
      block.appendChild(title);

      for (const para of sec.paragraphs) {
        block.appendChild(this._renderParagraph(para, snapshot, { hasCompendiumGear, onSentenceTap }));
      }
      this.scrollEl.appendChild(block);
    }
  }

  _renderParagraph(para, snapshot, { hasCompendiumGear, onSentenceTap }) {
    const p = document.createElement("p");
    p.className = "chart-paragraph";
    for (const sent of para.sentences) {
      const span = document.createElement("span");
      span.className = "sentence";
      span.dataset.id = sent.id;
      span.textContent = sent.text;

      if (snapshot.specialtyId === "toxicologist" && /\d|%|am|pm|seafood|shelter|silicon|spore|toxin/i.test(sent.text)) {
        span.classList.add("chem-hint");
      }
      if (snapshot.foundSentenceIds.includes(sent.id)) {
        span.classList.add("biomarker-locked");
      } else if (hasCompendiumGear && snapshot.clearedSentenceMap.has(sent.id)) {
        span.style.borderBottom = "1px dashed rgba(52, 211, 153, 0.55)";
      }

      span.addEventListener("click", () => onSentenceTap(sent.id, span));
      p.appendChild(span);
      p.appendChild(document.createTextNode(" "));

      if (snapshot.specialtyId === "xenobiologist" && sent.baselineNote) {
        const note = document.createElement("span");
        note.className = "baseline-note";
        note.textContent = sent.baselineNote;
        p.appendChild(note);
        p.appendChild(document.createTextNode(" "));
      }
    }
    return p;
  }

  pulseReRead(sentenceIds) {
    for (const id of sentenceIds) {
      const el = this.scrollEl.querySelector(`.sentence[data-id="${id}"]`);
      if (el) {
        el.classList.add("reread-pulse");
        setTimeout(() => el.classList.remove("reread-pulse"), 2500);
      }
    }
  }

  fireLogicBeam(fromEl, toEl, color = "#22d3ee") {
    if (!fromEl || !toEl) return;
    const r1 = fromEl.getBoundingClientRect();
    const r2 = toEl.getBoundingClientRect();
    this.beams.push({
      x0: r1.left + r1.width * 0.5,
      y0: r1.top + r1.height * 0.5,
      x1: r2.left + r2.width * 0.5,
      y1: r2.top + r2.height * 0.5,
      color,
      life: 1.15,
      maxLife: 1.15
    });
    this._ensureBeamLoop();
  }

  _ensureBeamLoop() {
    if (this.rafId) return;
    let last = performance.now();
    const step = (now) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const ctx = this.threadCtx;
      ctx.clearRect(0, 0, this.threadCanvas.width, this.threadCanvas.height);

      for (let i = this.beams.length - 1; i >= 0; i--) {
        const b = this.beams[i];
        b.life -= dt;
        if (b.life <= 0) {
          this.beams.splice(i, 1);
          continue;
        }
        const alpha = Math.min(1, b.life / 0.35);
        const mx = (b.x0 + b.x1) * 0.5;
        const my = Math.min(b.y0, b.y1) - 55;
        ctx.save();
        ctx.globalCompositeOperation = "lighter";
        ctx.globalAlpha = alpha;
        ctx.strokeStyle = b.color;
        ctx.lineWidth = 3.5;
        ctx.shadowColor = b.color;
        ctx.shadowBlur = 14;
        ctx.beginPath();
        ctx.moveTo(b.x0, b.y0);
        ctx.quadraticCurveTo(mx, my, b.x1, b.y1);
        ctx.stroke();

        // Traveling synaptic energy node
        const prog = 1 - b.life / b.maxLife;
        const mt = 1 - prog;
        const px = mt * mt * b.x0 + 2 * mt * prog * mx + prog * prog * b.x1;
        const py = mt * mt * b.y0 + 2 * mt * prog * my + prog * prog * b.y1;
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(Math.round(px - 4), Math.round(py - 4), 8, 8);
        ctx.restore();
      }

      if (this.beams.length > 0) {
        this.rafId = requestAnimationFrame(step);
      } else {
        this.rafId = 0;
      }
    };
    this.rafId = requestAnimationFrame(step);
  }
}
