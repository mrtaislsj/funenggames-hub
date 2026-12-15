// ManuscriptReader.js - Archival Provenance Folio Renderer with UV Fluorescence & X-Ray Subtext Layers
// Strict Zero-SVG, Zero-Emoji module

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function escapeRegExp(str) {
  return String(str).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function highlightUvTerms(text, terms = []) {
  const escapedText = escapeHtml(text);
  if (!terms.length) return escapedText;

  const unique = [...new Set(terms.filter(Boolean))].sort((a, b) => b.length - a.length);
  if (!unique.length) return escapedText;

  const pattern = unique.map((term) => `\\b${escapeRegExp(escapeHtml(term))}\\b`).join("|");
  const regex = new RegExp(`(${pattern})`, "gi");
  return escapedText.replace(regex, '<mark class="uv-glow">$1</mark>');
}

export class ManuscriptReader {
  constructor(scrollBodyEl, headerMetaEl, spectralBannerEl, onSentenceTap) {
    this.scrollBodyEl = scrollBodyEl;
    this.headerMetaEl = headerMetaEl;
    this.spectralBannerEl = spectralBannerEl;
    this.onSentenceTap = onSentenceTap;

    if (this.scrollBodyEl) {
      this.scrollBodyEl.addEventListener("click", (e) => {
        const target = e.target.closest(".folio-sentence");
        if (!target) return;
        const sentId = target.dataset.sentenceId;
        if (sentId && typeof this.onSentenceTap === "function") {
          this.onSentenceTap(sentId, target);
        }
      });

      this.scrollBodyEl.addEventListener("keydown", (e) => {
        if (e.key !== "Enter" && e.key !== " ") return;
        const target = e.target.closest(".folio-sentence");
        if (!target) return;
        e.preventDefault();
        const sentId = target.dataset.sentenceId;
        if (sentId && typeof this.onSentenceTap === "function") {
          this.onSentenceTap(sentId, target);
        }
      });
    }
  }

  render(lot, snapshot) {
    if (!this.scrollBodyEl || !lot) return;

    const q = snapshot.question;
    if (this.headerMetaEl) {
      this.headerMetaEl.textContent = snapshot.isDirectTrueFalse
        ? "DIRECT VERDICT // OPTIONAL REFERENCE TAP"
        : snapshot.authenticatedSentenceId
          ? "CLUE VERIFIED // VERDICTS UNLATCHED"
          : "TAP PROVENANCE CLUE TO UNLOCK VERDICTS";
    }

    // Top spectral active-tool banner
    if (this.spectralBannerEl) {
      if (snapshot.uvActive && snapshot.xrayActive) {
        this.spectralBannerEl.className = "folio-spectral-banner uv-banner";
        this.spectralBannerEl.textContent = "DUAL SPECTRUM ACTIVE // 365NM UV FLUORESCENCE + X-RAY SUBTEXT OVERLAY";
      } else if (snapshot.uvActive) {
        this.spectralBannerEl.className = "folio-spectral-banner uv-banner";
        this.spectralBannerEl.textContent = snapshot.uvDeep
          ? "UV LIGHT FILTER (DEEP QUARTZ) // KEY NOUNS, DATES & CAUSAL MARKERS ILLUMINATED"
          : "UV LIGHT FILTER ACTIVE // KEY DATE, SPORT & DETAIL NOUNS ILLUMINATED";
      } else if (snapshot.xrayActive) {
        this.spectralBannerEl.className = "folio-spectral-banner xray-banner";
        this.spectralBannerEl.textContent = snapshot.xrayDeep
          ? "X-RAY OVERLAY (SPECTRAL PLATE) // DEEP SUBTEXT & TARGET PARAGRAPH REVEALED"
          : "X-RAY OVERLAY ACTIVE // CURATOR SUBTEXT ANNOTATION REVEALED";
      } else {
        this.spectralBannerEl.className = "folio-spectral-banner hidden";
        this.spectralBannerEl.textContent = "";
      }
    }

    const falseSet = new Set(snapshot.falseClueIds || []);
    const historySet = new Set(snapshot.verifiedHistoryIds || []);

    let xrayHtml = "";
    if (snapshot.xrayActive && q) {
      const note = snapshot.xrayDeep ? q.xrayDeep || q.xrayBasic : q.xrayBasic;
      if (note) {
        xrayHtml = `
          <aside class="xray-subtext-box" role="note">
            <div class="xray-subtext-tag">X-RAY SUBTEXT RADIOGRAPH // PLATE ${q.number}</div>
            <div class="xray-subtext-copy">${escapeHtml(note)}</div>
          </aside>
        `;
      }
    }

    const paragraphsHtml = lot.paragraphs
      .map((para) => {
        const isFocusBand =
          snapshot.xrayActive && snapshot.xrayDeep && q && q.focusParagraphId === para.id;
        const pClasses = ["manuscript-paragraph"];
        if (isFocusBand) pClasses.push("xray-focus-band");

        const sentencesHtml = para.sentences
          .map((sent) => {
            const classes = ["folio-sentence"];
            if (snapshot.authenticatedSentenceId === sent.id) {
              classes.push("authenticated-clue");
            } else if (falseSet.has(sent.id)) {
              classes.push("false-clue");
            } else if (snapshot.referenceBookmarkId === sent.id) {
              classes.push("reference-bookmark");
            } else if (historySet.has(sent.id)) {
              classes.push("previously-verified");
            }

            let innerHtml = escapeHtml(sent.text);
            if (snapshot.uvActive) {
              const terms = snapshot.uvDeep
                ? [...(sent.uvBasic || []), ...(sent.uvDeep || [])]
                : [...(sent.uvBasic || [])];
              innerHtml = highlightUvTerms(sent.text, terms);
            }

            return `<span class="${classes.join(" ")}" role="button" tabindex="0" data-sentence-id="${escapeHtml(sent.id)}">${innerHtml}</span>`;
          })
          .join(" ");

        return `<p class="${pClasses.join(" ")}" data-paragraph-id="${escapeHtml(para.id)}">${sentencesHtml}</p>`;
      })
      .join("");

    this.scrollBodyEl.innerHTML = `
      <header class="folio-document-header">
        <div>
          <div class="folio-story-kicker">${escapeHtml(lot.provenanceHeader)}</div>
          <h2 class="folio-story-title">${escapeHtml(lot.title)}</h2>
        </div>
        <div class="folio-catalog-stamp">${escapeHtml(lot.catalogStamp)}</div>
      </header>
      ${xrayHtml}
      <div class="folio-paragraphs-wrap">${paragraphsHtml}</div>
    `;
  }
}
