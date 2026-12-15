// LogReader.js - Semantic Expedition Log Renderer (Zero Line Numbers, Pronoun Emphasis & Dual-Log Boss View)
// Strict Zero-SVG, Zero-Emoji module

import { createPixelIcon } from "./AbyssalSpriteAtlas.js";

export class LogReader {
  constructor(scrollEl, headerMetaEl) {
    this.scrollEl = scrollEl;
    this.headerMetaEl = headerMetaEl;
  }

  render(snapshot, { onSentenceTap }) {
    const dive = snapshot.dive;
    const q = snapshot.question;
    if (!dive || !q || !this.scrollEl) return;

    const isBoss = q.mode === "LEVIATHAN_DUAL";
    const isTf = snapshot.isDirectTrueFalse;
    const reqSet = new Set(q.requiredSentenceIds || []);

    if (this.headerMetaEl) {
      this.headerMetaEl.textContent = isBoss
        ? "DUAL SONAR INTERCEPT // LINK LOG ENTRY A + LOG ENTRY B"
        : isTf
          ? `${dive.code} // TRUE-FALSE DIRECT MODE (NO EVIDENCE TAP NEEDED)`
          : `${dive.code} // TAP EXACT EVIDENCE SENTENCE TO UNLOCK BRASS GAUGES`;
    }

    this.scrollEl.textContent = "";

    // Passage Archive Banner
    const titleBanner = document.createElement("div");
    titleBanner.className = "log-archive-header";
    const icon = createPixelIcon(isBoss ? "warning" : "sonar", 20);
    const titleWrap = document.createElement("div");
    const hTitle = document.createElement("h2");
    hTitle.className = "log-story-title";
    hTitle.textContent = dive.title;
    const hSub = document.createElement("div");
    hSub.className = "log-story-sub";
    hSub.textContent = isBoss
      ? "HARMONIC CONVERGENCE: Tap 1 supporting sentence in Log Entry A and 1 in Log Entry B!"
      : isTf
        ? "Brass Depth-Gauge Locks are ALREADY OPEN for True / False statements. Read below to verify!"
        : dive.subTitle;
    titleWrap.append(hTitle, hSub);
    titleBanner.append(icon, titleWrap);
    this.scrollEl.appendChild(titleBanner);

    // Q11 Leviathan Boss: Side-by-Side Dual Log Panels
    if (isBoss && Array.isArray(dive.bossLogs)) {
      const dualGrid = document.createElement("div");
      dualGrid.className = "dual-log-grid";
      for (const panel of dive.bossLogs) {
        const panelCard = document.createElement("div");
        const panelSolved = panel.paragraphs.some((p) =>
          p.sentences.some((s) => snapshot.foundSentenceIds.includes(s.id))
        );
        panelCard.className = `dual-log-card${panelSolved ? " linked" : ""}`;
        if (snapshot.upgradeStats?.bossFrequencyHint && !panelSolved) {
          panelCard.classList.add("harmonic-hint");
        }

        const pHead = document.createElement("div");
        pHead.className = "dual-log-head";
        const pTitle = document.createElement("span");
        pTitle.textContent = panel.title;
        const pStatus = document.createElement("span");
        pStatus.className = "dual-log-slot";
        pStatus.textContent = panelSolved ? "LINKED" : panel.hintLabel;
        pHead.append(pTitle, pStatus);
        panelCard.appendChild(pHead);

        for (const para of panel.paragraphs) {
          panelCard.appendChild(this._renderParagraph(para, snapshot, { onSentenceTap }));
        }
        dualGrid.appendChild(panelCard);
      }
      this.scrollEl.appendChild(dualGrid);
      return;
    }

    // Standard Q1-Q10 Semantic Story View
    for (const para of dive.paragraphs) {
      const hasRequired = para.sentences.some((s) => reqSet.has(s.id));
      const section = document.createElement("div");
      section.className = "log-paragraph-card";
      if (snapshot.spotlightActive && !hasRequired && !isTf) {
        section.classList.add("spotlight-dimmed");
      } else if (snapshot.spotlightActive && hasRequired) {
        section.classList.add("spotlight-target");
      }

      const zoneTag = document.createElement("div");
      zoneTag.className = "log-zone-tag";
      zoneTag.textContent = para.zoneLabel;
      section.appendChild(zoneTag);

      section.appendChild(this._renderParagraph(para, snapshot, { onSentenceTap }));
      this.scrollEl.appendChild(section);
    }
  }

  _renderParagraph(para, snapshot, { onSentenceTap }) {
    const q = snapshot.question;
    const p = document.createElement("p");
    p.className = "log-paragraph";
    const markCleared = Boolean(snapshot.upgradeStats?.markCleared);

    para.sentences.forEach((sent, idx) => {
      const span = document.createElement("span");
      span.className = "log-sentence";
      span.dataset.id = sent.id;
      span.setAttribute("role", "button");
      span.tabIndex = 0;

      if (snapshot.foundSentenceIds.includes(sent.id)) {
        span.classList.add("evidence-locked");
      } else if (snapshot.referenceSentenceId === sent.id) {
        span.classList.add("reference-bookmark");
      } else if (snapshot.trappedSentenceIds.has(sent.id)) {
        span.classList.add("wrong-history");
      } else if (markCleared && snapshot.clearedSentenceMap.has(sent.id)) {
        span.classList.add("previously-cleared");
      }

      // Highlight target pronoun word cleanly (e.g., Q2: 'They' in s4) without altering verbatim sentence text
      if (q?.highlightWord && q.highlightWord.sentenceId === sent.id) {
        this._appendWithHighlightedWord(span, sent.text, q.highlightWord.word);
      } else {
        span.textContent = sent.text;
      }

      const activate = () => onSentenceTap(sent.id, span);
      span.addEventListener("click", activate);
      span.addEventListener("keydown", (e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          activate();
        }
      });

      p.appendChild(span);
      if (idx < para.sentences.length - 1) {
        p.appendChild(document.createTextNode(" "));
      }
    });

    return p;
  }

  _appendWithHighlightedWord(container, fullText, targetWord) {
    const idx = fullText.indexOf(targetWord);
    if (idx === -1) {
      container.textContent = fullText;
      return;
    }
    if (idx > 0) {
      container.appendChild(document.createTextNode(fullText.slice(0, idx)));
    }
    const mark = document.createElement("mark");
    mark.className = "target-pronoun-mark";
    mark.textContent = fullText.slice(idx, idx + targetWord.length);
    container.appendChild(mark);
    if (idx + targetWord.length < fullText.length) {
      container.appendChild(document.createTextNode(fullText.slice(idx + targetWord.length)));
    }
  }

  pulseEvidenceSentences(sentenceIds = []) {
    for (const id of sentenceIds) {
      const el = this.scrollEl?.querySelector(`.log-sentence[data-id="${id}"]`);
      if (el) {
        el.classList.remove("reread-pulse");
        void el.offsetWidth;
        el.classList.add("reread-pulse");
      }
    }
  }
}
