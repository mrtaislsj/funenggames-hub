// JournalReader.js - Archival Field Diary Reader & 2-Second Soil Contamination Lockout Overlay
// Strict Zero-SVG, Zero-Emoji module

export class JournalReader {
  constructor({ scrollBodyEl, metaEl, overlayEl, timerEl, reasonEl, onSentenceTap }) {
    this.scrollBodyEl = scrollBodyEl;
    this.metaEl = metaEl;
    this.overlayEl = overlayEl;
    this.timerEl = timerEl;
    this.reasonEl = reasonEl;
    this.onSentenceTap = onSentenceTap || (() => {});
    this.sentenceEls = new Map();
    this.paragraphEls = new Map();
  }

  mountExpedition(expedition) {
    if (!this.scrollBodyEl || !expedition) return;
    this.scrollBodyEl.innerHTML = "";
    this.sentenceEls.clear();
    this.paragraphEls.clear();

    if (this.metaEl) {
      this.metaEl.textContent = expedition.code || "ARCHIVE-01";
    }

    const banner = document.createElement("div");
    banner.className = "journal-title-banner";
    const h2 = document.createElement("h2");
    h2.className = "journal-story-title";
    h2.textContent = expedition.title;
    const sub = document.createElement("div");
    sub.className = "journal-story-sub";
    sub.textContent = expedition.subTitle || "";
    banner.append(h2, sub);
    this.scrollBodyEl.appendChild(banner);

    for (const para of expedition.paragraphs) {
      const block = document.createElement("article");
      block.className = "journal-paragraph-block";
      block.dataset.paragraphId = para.id;

      const tag = document.createElement("div");
      tag.className = "paragraph-zone-tag";
      tag.textContent = para.zoneLabel;

      const wrap = document.createElement("div");
      wrap.className = "paragraph-sentences-wrap";

      for (const sent of para.sentences) {
        const span = document.createElement("span");
        span.className = "journal-sentence";
        span.dataset.sentenceId = sent.id;
        span.tabIndex = 0;
        span.setAttribute("role", "button");
        span.textContent = sent.text;

        span.addEventListener("click", (evt) => {
          this.onSentenceTap(sent.id, span, evt);
        });
        span.addEventListener("keydown", (evt) => {
          if (evt.key === "Enter" || evt.key === " ") {
            evt.preventDefault();
            this.onSentenceTap(sent.id, span, evt);
          }
        });

        wrap.appendChild(span);
        wrap.appendChild(document.createTextNode(" "));
        this.sentenceEls.set(sent.id, span);
      }

      block.append(tag, wrap);
      this.scrollBodyEl.appendChild(block);
      this.paragraphEls.set(para.id, block);
    }
  }

  getSentenceElement(sentenceId) {
    return this.sentenceEls.get(sentenceId) || null;
  }

  syncState(snapshot, customLockoutReason = "") {
    if (!snapshot) return;

    const foundSet = new Set(snapshot.foundSentenceIds || []);
    const contamSet = new Set(snapshot.contaminatedSentenceIds || []);
    const bookmarkId = snapshot.referenceSentenceId || null;

    for (const [id, el] of this.sentenceEls.entries()) {
      el.classList.toggle("evidence-verified", foundSet.has(id));
      el.classList.toggle("contaminated-mark", contamSet.has(id) && !foundSet.has(id));
      el.classList.toggle("bookmark-mark", bookmarkId === id && !foundSet.has(id));
    }

    const highlightParaId =
      snapshot.pulseActiveParagraphId || snapshot.activePassiveHint?.paragraphId || null;
    for (const [pid, block] of this.paragraphEls.entries()) {
      block.classList.toggle("mycelium-highlighted", pid === highlightParaId);
    }

    if (customLockoutReason && this.reasonEl) {
      this.reasonEl.textContent = customLockoutReason;
    }

    this.updateLockoutClock(snapshot.contaminationRemainingMs || 0);
  }

  updateLockoutClock(remainingMs) {
    if (!this.overlayEl) return;
    if (remainingMs > 0) {
      this.overlayEl.classList.remove("hidden");
      if (this.timerEl) {
        this.timerEl.textContent = `${(remainingMs / 1000).toFixed(1)}S`;
      }
    } else {
      this.overlayEl.classList.add("hidden");
    }
  }
}
