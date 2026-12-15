// ScoutingReportReader.js - Interactive P.3 Reading Passage ("Dear Aunt,") with Chalk Highlights & Film Scan
// Strict Zero-SVG, Zero-Emoji module

export class ScoutingReportReader {
  constructor(scrollBodyEl, headerMetaEl) {
    this.scrollBodyEl = scrollBodyEl;
    this.headerMetaEl = headerMetaEl;
    this.sentenceMap = new Map();
    this.onSentenceTap = null;
  }

  renderPassage(matchData, snapshot, handlers = {}) {
    if (!this.scrollBodyEl || !matchData) return;
    this.onSentenceTap = handlers.onSentenceTap || null;

    if (this.headerMetaEl) {
      if (snapshot?.isTrueFalse) {
        this.headerMetaEl.textContent = "DIRECT CHECK // NO EVIDENCE TAP NEEDED";
      } else if (snapshot?.whistleLocked) {
        this.headerMetaEl.textContent = "TAP PROVING SENTENCE TO UNLOCK PLAYS";
      } else {
        this.headerMetaEl.textContent = "EVIDENCE CONFIRMED // PICK PLAY-CALL";
      }
    }

    this.scrollBodyEl.innerHTML = "";
    this.sentenceMap.clear();

    const docHeader = document.createElement("div");
    docHeader.className = "scouting-doc-title-card";
    docHeader.innerHTML = `
      <div class="doc-kicker">OPPONENT &amp; MATCH TRANSCRIPT ARCHIVE // P.3 READING</div>
      <h2 class="doc-heading">${matchData.title}</h2>
      <div class="doc-clue-bar">${snapshot?.question?.scoutClue || matchData.instruction}</div>
    `;
    this.scrollBodyEl.appendChild(docHeader);

    const letterSheet = document.createElement("article");
    letterSheet.className = "letter-parchment-sheet";

    for (const para of matchData.paragraphs) {
      const block = document.createElement("div");
      block.className = `letter-paragraph letter-${para.kind || "body"}`;
      block.dataset.paragraphId = para.id;

      if (
        snapshot?.filmScanActive &&
        snapshot?.targetParagraphId &&
        para.id !== snapshot.targetParagraphId
      ) {
        block.classList.add("film-dimmed");
      } else if (snapshot?.filmScanActive && para.id === snapshot.targetParagraphId) {
        block.classList.add("film-spotlight");
      }

      for (let i = 0; i < para.sentences.length; i += 1) {
        const sent = para.sentences[i];
        const span = document.createElement("span");
        span.className = "scouting-sentence";
        span.dataset.sentenceId = sent.id;
        span.tabIndex = 0;
        span.setAttribute("role", "button");
        span.textContent = sent.text;

        if (snapshot?.foundSentenceIds?.includes(sent.id)) {
          span.classList.add("evidence-locked");
        }
        if (snapshot?.bookmarkedSentenceIds?.includes(sent.id)) {
          span.classList.add("reference-bookmarked");
        }

        const triggerTap = (evt) => {
          evt.preventDefault();
          if (typeof this.onSentenceTap === "function") {
            this.onSentenceTap(sent.id, span);
          }
        };

        span.addEventListener("click", triggerTap);
        span.addEventListener("keydown", (evt) => {
          if (evt.key === "Enter" || evt.key === " ") {
            triggerTap(evt);
          }
        });

        this.sentenceMap.set(sent.id, span);
        block.appendChild(span);

        if (para.kind === "signoff" && i === 0) {
          block.appendChild(document.createElement("br"));
        } else if (i < para.sentences.length - 1) {
          block.appendChild(document.createTextNode(" "));
        }
      }

      letterSheet.appendChild(block);
    }

    this.scrollBodyEl.appendChild(letterSheet);
  }

  getSentenceElement(sentenceId) {
    return this.sentenceMap.get(sentenceId) || null;
  }

  flashSentenceState(sentenceId, cssClass, durationMs = 950) {
    const el = this.getSentenceElement(sentenceId);
    if (!el) return;
    el.classList.add(cssClass);
    setTimeout(() => {
      el.classList.remove(cssClass);
    }, durationMs);
  }

  pulseEvidenceSentences(sentenceIds = []) {
    for (const id of sentenceIds) {
      this.flashSentenceState(id, "evidence-pulse", 1100);
    }
  }
}
