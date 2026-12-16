// Kid-Safe Classroom Image Picker Modal for Class Pinboard
// Strictly ZERO Unicode emojis and ZERO SVG elements anywhere in this file.

import { createPadletIconCanvas } from "./padlet-icons.js?v=1";
import { checkPadletContent, KIND_LANGUAGE_WARNING } from "./padlet-profanity.js?v=2";

const SAFE_QUICK_TOPICS = [
  "Animals",
  "Hong Kong",
  "Delicious Food",
  "Primary School",
  "Sunny Weather",
  "Sports",
  "Nature Park",
  "Outer Space"
];

export function createPadletImagePicker({ onSelect }) {
  let backdrop = null;
  let activeFetchId = 0;

  function close() {
    if (backdrop) {
      backdrop.remove();
      backdrop = null;
    }
  }

  function open(initialQuery = "") {
    close();

    backdrop = document.createElement("div");
    backdrop.className = "padlet-modal-backdrop";
    backdrop.setAttribute("role", "dialog");
    backdrop.setAttribute("aria-modal", "true");
    backdrop.setAttribute("aria-label", "Kid-Safe Picture Search");

    const card = document.createElement("div");
    card.className = "padlet-modal-card padlet-image-picker-card";

    const head = document.createElement("div");
    head.className = "padlet-modal-head";

    const titleWrap = document.createElement("div");
    titleWrap.className = "padlet-row-inline";
    titleWrap.appendChild(createPadletIconCanvas("image_frame", 2));
    const titleEl = document.createElement("h3");
    titleEl.className = "padlet-modal-title";
    titleEl.textContent = "Kid-Safe Picture Search";
    titleWrap.appendChild(titleEl);

    const closeBtn = document.createElement("button");
    closeBtn.type = "button";
    closeBtn.className = "padlet-btn padlet-btn-ghost";
    closeBtn.textContent = "Close";
    closeBtn.addEventListener("click", close);

    head.append(titleWrap, closeBtn);

    const searchRow = document.createElement("form");
    searchRow.className = "padlet-img-search-bar";

    const input = document.createElement("input");
    input.type = "search";
    input.className = "padlet-input";
    input.placeholder = "Type a safe English topic (e.g. panda, dim sum, tram, rainbow)...";
    input.maxLength = 60;
    input.value = initialQuery;

    const searchBtn = document.createElement("button");
    searchBtn.type = "submit";
    searchBtn.className = "padlet-btn padlet-btn-primary";
    searchBtn.textContent = "Search";

    searchRow.append(input, searchBtn);

    const warnBanner = document.createElement("div");
    warnBanner.className = "padlet-kind-warning hidden";
    warnBanner.appendChild(createPadletIconCanvas("warning_shield", 1));
    const warnText = document.createElement("span");
    warnText.textContent = KIND_LANGUAGE_WARNING;
    warnBanner.appendChild(warnText);

    const topicsRow = document.createElement("div");
    topicsRow.className = "padlet-chip-row";
    for (const topic of SAFE_QUICK_TOPICS) {
      const chip = document.createElement("button");
      chip.type = "button";
      chip.className = "padlet-chip";
      chip.textContent = topic;
      chip.addEventListener("click", () => {
        input.value = topic;
        warnBanner.classList.add("hidden");
        void runSearch(topic);
      });
      topicsRow.appendChild(chip);
    }

    const statusEl = document.createElement("div");
    statusEl.className = "padlet-img-status";
    statusEl.textContent = "Pick a topic button above or search for a classroom picture.";

    const grid = document.createElement("div");
    grid.className = "padlet-img-grid";

    input.addEventListener("input", () => {
      const check = checkPadletContent(input.value, { checkEmoji: true });
      warnBanner.classList.toggle("hidden", check.ok);
    });

    async function runSearch(rawQ) {
      const q = String(rawQ || "").trim();
      if (q.length < 2) {
        statusEl.textContent = "Please enter at least 2 letters.";
        return;
      }
      const check = checkPadletContent(q, { checkEmoji: true });
      if (!check.ok) {
        warnBanner.classList.remove("hidden");
        grid.innerHTML = "";
        statusEl.textContent = KIND_LANGUAGE_WARNING;
        return;
      }

      warnBanner.classList.add("hidden");
      const reqId = ++activeFetchId;
      statusEl.textContent = "Searching kid-safe educational pictures...";
      grid.innerHTML = "";
      searchBtn.disabled = true;

      try {
        const res = await fetch(`/api/padlet/image-search?q=${encodeURIComponent(q)}`, {
          credentials: "same-origin"
        });
        const data = await res.json().catch(() => null);
        if (reqId !== activeFetchId) return;

        if (!res.ok || !data?.ok) {
          if (data?.blocked) warnBanner.classList.remove("hidden");
          statusEl.textContent = data?.error || KIND_LANGUAGE_WARNING;
          return;
        }

        const results = Array.isArray(data.results) ? data.results : [];
        if (results.length === 0) {
          statusEl.textContent = "No safe pictures matched that search. Try a simpler word like 'cat' or 'bus'.";
          return;
        }

        statusEl.textContent = `Tap a picture to attach it to your sticky note (${results.length} safe results):`;
        for (const item of results) {
          const tile = document.createElement("button");
          tile.type = "button";
          tile.className = "padlet-img-tile";

          const img = document.createElement("img");
          img.src = item.thumbUrl || item.imageUrl;
          img.alt = item.title || q;
          img.loading = "lazy";
          img.referrerPolicy = "no-referrer";
          img.addEventListener("error", () => {
            tile.remove();
          });

          const cap = document.createElement("span");
          cap.className = "padlet-img-caption";
          cap.textContent = item.title || q;

          tile.append(img, cap);
          tile.addEventListener("click", () => {
            if (typeof onSelect === "function") {
              onSelect({
                imageUrl: item.imageUrl,
                thumbUrl: item.thumbUrl || item.imageUrl,
                title: item.title || q
              });
            }
            close();
          });
          grid.appendChild(tile);
        }
      } catch {
        if (reqId === activeFetchId) {
          statusEl.textContent = "Could not load pictures right now. Please try again.";
        }
      } finally {
        if (reqId === activeFetchId) {
          searchBtn.disabled = false;
        }
      }
    }

    searchRow.addEventListener("submit", (e) => {
      e.preventDefault();
      void runSearch(input.value);
    });

    backdrop.addEventListener("click", (e) => {
      if (e.target === backdrop) close();
    });

    card.append(head, searchRow, warnBanner, topicsRow, statusEl, grid);
    backdrop.appendChild(card);
    document.body.appendChild(backdrop);

    if (initialQuery && initialQuery.trim().length >= 2) {
      void runSearch(initialQuery);
    } else {
      input.focus();
    }
  }

  return { open, close };
}
