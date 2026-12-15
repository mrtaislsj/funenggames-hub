// ManifestReader.js - Ship Flight Log & Cargo Manifest Passage Renderer (Single + Dual-Bay Rush Hour)
// Strict Zero-SVG, Zero-Emoji module

export class ManifestReader {
  constructor({ scrollContainer, badgeEl, metaEl, advisoryEl, onTapSentence }) {
    this.scrollContainer = scrollContainer;
    this.badgeEl = badgeEl;
    this.metaEl = metaEl;
    this.advisoryEl = advisoryEl;
    this.onTapSentence = onTapSentence;
  }

  render(mission, snapshot) {
    if (!this.scrollContainer || !mission || !snapshot) return;
    const q = snapshot.question;
    const foundSet = new Set(snapshot.foundSentenceIds || []);
    const flaggedSet = new Set(snapshot.flaggedSentenceIds || []);
    const clearedMap = snapshot.clearedSentenceMap || {};
    const refId = snapshot.referenceSentenceId;
    const pingTarget = snapshot.radarPingActive ? q?.targetParagraphId : null;

    if (this.badgeEl) {
      this.badgeEl.textContent =
        q?.mode === "RUSH_HOUR_DUAL"
          ? "MULTI-BAY RUSH HOUR // DUAL CARGO MANIFESTS"
          : `${mission.gradeTag.toUpperCase()} // ${mission.title.toUpperCase()}`;
    }

    if (this.metaEl) {
      this.metaEl.textContent = q
        ? `WAVE ${snapshot.qIndex + 1}/${snapshot.totalQuestions} :: ${q.callsign}`
        : mission.sectorCode;
    }

    if (this.advisoryEl) {
      this.advisoryEl.textContent = q?.advisory || mission.advisoryBanner;
    }

    this.scrollContainer.innerHTML = "";

    const titleEl = document.createElement("h2");
    titleEl.className = "manifest-title-banner";
    titleEl.textContent =
      q?.mode === "RUSH_HOUR_DUAL"
        ? `${mission.title} — Simultaneous Twin-Bay Cargo Cross-Check`
        : mission.title;
    this.scrollContainer.appendChild(titleEl);

    if (q?.mode === "RUSH_HOUR_DUAL" && Array.isArray(q.dualManifests)) {
      const grid = document.createElement("div");
      grid.className = "dual-bay-grid";

      q.dualManifests.forEach((bay, idx) => {
        const col = document.createElement("div");
        col.className = `dual-bay-column ${idx === 1 ? "bay-b-col" : "bay-a-col"}`;

        const head = document.createElement("div");
        head.className = "dual-bay-header";
        const bayLocked = bay.paragraphs.some((p) => p.sentences.some((s) => foundSet.has(s.id)));
        const leftSpan = document.createElement("span");
        leftSpan.textContent = bay.bayTitle;
        const rightSpan = document.createElement("span");
        rightSpan.textContent = bayLocked ? "[VERIFIED]" : `[${bay.bayDirective}]`;
        head.appendChild(leftSpan);
        head.appendChild(rightSpan);
        col.appendChild(head);

        for (const para of bay.paragraphs) {
          col.appendChild(
            this._buildParagraphBlock(para, {
              foundSet,
              flaggedSet,
              clearedMap,
              refId,
              isPinged: snapshot.radarPingActive
            })
          );
        }
        grid.appendChild(col);
      });

      this.scrollContainer.appendChild(grid);
      return;
    }

    for (const para of mission.paragraphs) {
      this.scrollContainer.appendChild(
        this._buildParagraphBlock(para, {
          foundSet,
          flaggedSet,
          clearedMap,
          refId,
          isPinged: pingTarget === para.id
        })
      );
    }
  }

  _buildParagraphBlock(para, { foundSet, flaggedSet, clearedMap, refId, isPinged }) {
    const block = document.createElement("div");
    block.className = "manifest-paragraph-block";
    if (isPinged) block.classList.add("radar-ping-target");

    const tag = document.createElement("div");
    tag.className = "manifest-log-tag";
    tag.textContent = isPinged ? `${para.logTag} // [RADAR PING MATCH]` : para.logTag;
    block.appendChild(tag);

    const pEl = document.createElement("div");
    para.sentences.forEach((sent, idx) => {
      const span = document.createElement("span");
      span.className = "manifest-sentence";
      span.dataset.sentenceId = sent.id;
      span.tabIndex = 0;
      span.setAttribute("role", "button");
      span.textContent = sent.text;

      if (foundSet.has(sent.id)) {
        span.classList.add("evidence-locked");
        const chip = document.createElement("span");
        chip.className = "sent-tag-chip";
        chip.textContent = "LOCKED";
        span.appendChild(chip);
      } else if (refId === sent.id) {
        span.classList.add("reference-bookmark");
        const chip = document.createElement("span");
        chip.className = "sent-tag-chip";
        chip.textContent = "BOOKMARK";
        span.appendChild(chip);
      } else if (clearedMap[sent.id]) {
        span.classList.add("evidence-history");
        const chip = document.createElement("span");
        chip.className = "sent-tag-chip";
        chip.textContent = `Q${clearedMap[sent.id]}`;
        span.appendChild(chip);
      } else if (flaggedSet.has(sent.id)) {
        span.classList.add("evidence-flagged");
      }

      const handleActivate = (ev) => {
        ev.preventDefault();
        if (typeof this.onTapSentence === "function") {
          this.onTapSentence(sent.id, span);
        }
      };

      span.addEventListener("click", handleActivate);
      span.addEventListener("keydown", (ev) => {
        if (ev.key === "Enter" || ev.key === " ") {
          handleActivate(ev);
        }
      });

      pEl.appendChild(span);
      if (idx < para.sentences.length - 1) {
        pEl.appendChild(document.createTextNode(" "));
      }
    });

    block.appendChild(pEl);
    return block;
  }
}
