// Question-Answering-First Deck Adapter for Mode B Multiplayer
// Renders the calm Phase 1 4:3 question gate using LiveVisualTokens from /live/live-canvas.js,
// enforces the 1.2s anti-spam guard and 3.0s Study Card on wrong answers, and unlocks
// Phase 2 interactive action windows upon correct answers.
// Strictly ZERO Unicode emojis and ZERO SVG elements anywhere in this file.

import {
  LiveVisualTokens,
  mountInteractivePinCanvas,
  mountInteractiveSliderCanvas
} from "../live/live-canvas.js?v=7";
import { createMpPixelIconCanvas } from "./mp-pixel-art.js?v=1";

const ANTI_SPAM_MS = 1200;
const STUDY_CARD_MS = 3000;

export function createMpDeckAdapter({
  overlayEl,
  deck,
  pin,
  audio,
  onEarnedAction,
  onStateUpdated,
  onMatchFinished
}) {
  const items = Array.isArray(deck?.items) ? deck.items : [];
  const order = Array.isArray(deck?.question_order) && deck.question_order.length === items.length
    ? deck.question_order.slice()
    : items.map((_, i) => i);

  let cursor = 0;
  let shownAtMs = performance.now();
  let busy = false;
  let studyTimer = null;
  let studyRaf = 0;
  let antiSpamTimer = null;
  let destroyed = false;

  function currentItem() {
    if (items.length === 0) return null;
    const idx = order[cursor % order.length];
    return items[idx] || items[0];
  }

  function advanceCursor() {
    cursor += 1;
    if (cursor % order.length === 0 && order.length > 1) {
      // Reshuffle locally for next sprint pass
      for (let i = order.length - 1; i > 0; i -= 1) {
        const j = Math.floor(Math.random() * (i + 1));
        const t = order[i];
        order[i] = order[j];
        order[j] = t;
      }
    }
  }

  function showPhase1() {
    if (destroyed) return;
    overlayEl.classList.remove("hidden");
    renderCurrentQuestion();
  }

  function hidePhase1() {
    if (destroyed) return;
    overlayEl.classList.add("hidden");
  }

  function showAntiSpamPause(msg = "Read carefully!") {
    audio?.playAntiSpam?.();
    const existing = overlayEl.querySelector(".mp-antispam-banner");
    if (existing) existing.remove();

    const banner = document.createElement("div");
    banner.className = "mp-antispam-banner";
    const card = document.createElement("div");
    card.className = "mp-study-card";
    card.style.borderColor = "#38bdf8";

    const icon = createMpPixelIconCanvas("clock", 3);
    const title = document.createElement("h3");
    title.style.margin = "10px 0 6px";
    title.style.fontFamily = "Orbitron, sans-serif";
    title.style.color = "#67e8f9";
    title.textContent = msg;

    const sub = document.createElement("p");
    sub.style.margin = "0";
    sub.style.color = "#cbd5e1";
    sub.style.fontWeight = "800";
    sub.textContent = "Take a moment to read the whole question before tapping.";

    card.append(icon, title, sub);
    banner.appendChild(card);
    overlayEl.appendChild(banner);

    if (antiSpamTimer) clearTimeout(antiSpamTimer);
    antiSpamTimer = setTimeout(() => {
      banner.remove();
      busy = false;
      shownAtMs = performance.now();
    }, 1250);
  }

  function showStudyCard(item, yourDisplay, correctDisplay) {
    if (destroyed) return;
    const existing = overlayEl.querySelector(".mp-study-overlay");
    if (existing) existing.remove();

    const ov = document.createElement("div");
    ov.className = "mp-study-overlay";

    const card = document.createElement("div");
    card.className = "mp-study-card";

    const head = document.createElement("div");
    head.style.display = "flex";
    head.style.alignItems = "center";
    head.style.justifyContent = "center";
    head.style.gap = "8px";
    head.appendChild(createMpPixelIconCanvas("star", 2));
    const hTitle = document.createElement("span");
    hTitle.style.fontFamily = "Orbitron, sans-serif";
    hTitle.style.fontWeight = "900";
    hTitle.style.color = "#fbbf24";
    hTitle.textContent = "STUDY CARD — CHECK THE ANSWER";
    head.appendChild(hTitle);

    const promptP = document.createElement("p");
    promptP.style.fontWeight = "800";
    promptP.style.color = "#e2e8f0";
    promptP.style.margin = "10px 0 8px";
    promptP.textContent = item.prompt || "";

    const yoursDiv = document.createElement("div");
    yoursDiv.style.fontSize = "13px";
    yoursDiv.style.fontWeight = "800";
    yoursDiv.style.color = "#fca5a5";
    yoursDiv.textContent = `Your answer: ${yourDisplay || "-"}`;

    const ansDiv = document.createElement("div");
    ansDiv.className = "mp-study-answer";
    ansDiv.textContent = `Correct Answer: ${correctDisplay || "-"}`;

    const barCvs = document.createElement("canvas");
    barCvs.width = 460;
    barCvs.height = 14;
    barCvs.style.width = "100%";
    barCvs.style.height = "14px";
    barCvs.style.borderRadius = "7px";
    barCvs.style.marginTop = "8px";

    const foot = document.createElement("div");
    foot.style.fontSize = "12px";
    foot.style.color = "#94a3b8";
    foot.style.fontWeight = "800";
    foot.style.marginTop = "6px";
    foot.textContent = "Next question unlocks in 3 seconds...";

    card.append(head, promptP, yoursDiv, ansDiv, barCvs, foot);
    ov.appendChild(card);
    overlayEl.appendChild(ov);

    const tStart = performance.now();
    const bCtx = barCvs.getContext("2d");
    function stepBar(now) {
      if (destroyed) return;
      const pct = Math.min(1, (now - tStart) / STUDY_CARD_MS);
      bCtx.fillStyle = "#081020";
      bCtx.fillRect(0, 0, barCvs.width, barCvs.height);
      bCtx.fillStyle = "#f59e0b";
      bCtx.fillRect(0, 0, barCvs.width * (1 - pct), barCvs.height);
      if (pct < 1) {
        studyRaf = requestAnimationFrame(stepBar);
      }
    }
    studyRaf = requestAnimationFrame(stepBar);

    if (studyTimer) clearTimeout(studyTimer);
    studyTimer = setTimeout(() => {
      if (studyRaf) cancelAnimationFrame(studyRaf);
      ov.remove();
      busy = false;
      advanceCursor();
      renderCurrentQuestion();
    }, STUDY_CARD_MS);
  }

  async function submitAnswer(item, answerPayload, { onFeedback } = {}) {
    if (busy || destroyed) return { ok: false, ignored: true };
    const elapsedMs = Math.round(performance.now() - shownAtMs);
    if (elapsedMs < ANTI_SPAM_MS) {
      busy = true;
      showAntiSpamPause("Read carefully!");
      return { ok: false, antiSpam: true };
    }

    busy = true;
    try {
      const res = await fetch("/api/mp/progress", {
        method: "POST",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          pin,
          phase: "answer",
          item_index: item.item_index,
          response_ms: elapsedMs,
          answer: answerPayload
        })
      });
      const data = await res.json().catch(() => null);

      if (data?.anti_spam) {
        showAntiSpamPause(data.message || "Read carefully!");
        return { ok: false, antiSpam: true };
      }

      if (data?.state && typeof onStateUpdated === "function") {
        onStateUpdated(data.state);
      }

      if (!res.ok || !data?.ok) {
        busy = false;
        if (typeof onFeedback === "function") {
          onFeedback(data?.error || "Could not submit answer. Please try again.");
        }
        if (data?.finished && typeof onMatchFinished === "function") {
          onMatchFinished(data.state);
        }
        return { ok: false, error: data?.error || "Could not submit answer." };
      }

      if (data.finished || data.state?.room?.status === "finished") {
        hidePhase1();
        if (typeof onMatchFinished === "function") {
          onMatchFinished(data.state);
        }
        return { ok: true, finished: true };
      }

      if (data.is_correct) {
        audio?.playCorrect?.();
        audio?.playPhase2Unlock?.();
        advanceCursor();
        hidePhase1();
        busy = false;
        if (typeof onEarnedAction === "function") {
          onEarnedAction({
            item,
            actionToken: data.action_token,
            streak: data.streak,
            pointsAwarded: data.points_awarded,
            multiplierUsed: data.multiplier_used || 1
          });
        }
        return { ok: true, isCorrect: true };
      } else {
        audio?.playWrong?.();
        showStudyCard(item, data.your_answer_display, data.correct_display);
        return { ok: true, isCorrect: false };
      }
    } catch {
      busy = false;
      if (typeof onFeedback === "function") {
        onFeedback("Network error sending answer. Please try again.");
      }
      return { ok: false, error: "Network error sending answer." };
    }
  }

  function renderCurrentQuestion() {
    if (destroyed) return;
    const item = currentItem();
    overlayEl.innerHTML = "";

    if (!item) {
      const msg = document.createElement("div");
      msg.style.textAlign = "center";
      msg.style.padding = "24px";
      msg.textContent = "No questions found in this LIVE deck.";
      overlayEl.appendChild(msg);
      return;
    }

    shownAtMs = performance.now();

    const header = document.createElement("div");
    header.className = "mp-q-header";
    const badge = document.createElement("div");
    badge.className = "mp-q-badge";
    badge.appendChild(createMpPixelIconCanvas("lightning", 1));
    const badgeTxt = document.createElement("span");
    badgeTxt.textContent = `ANSWER TO ACTIVATE (${(cursor % order.length) + 1}/${order.length})`;
    badge.appendChild(badgeTxt);

    const hint = document.createElement("span");
    hint.style.fontSize = "12px";
    hint.style.fontWeight = "800";
    hint.style.color = "#94a3b8";
    hint.textContent = deck?.title || "LIVE Deck";
    header.append(badge, hint);

    const promptCard = document.createElement("div");
    promptCard.className = "mp-q-prompt-card";
    const promptEl = document.createElement("p");
    promptEl.className = "mp-q-prompt-text";
    promptEl.textContent = item.prompt || "";
    promptCard.appendChild(promptEl);

    if (item.image_url && item.type !== "pin_answer") {
      const img = document.createElement("img");
      img.className = "mp-q-image";
      img.src = item.image_url;
      img.alt = "Question visual";
      promptCard.appendChild(img);
    }

    overlayEl.append(header, promptCard);

    if (item.type === "quiz" || item.type === "true_false") {
      const grid = document.createElement("div");
      grid.className = `mp-q-choices-grid ${item.type === "true_false" ? "cols-tf" : ""}`;
      const opts = item.type === "true_false" ? ["TRUE", "FALSE"] : (item.options || []);
      const selectedSet = new Set();

      opts.forEach((optText, idx) => {
        const style = LiveVisualTokens.getChoiceStyle(item.type, idx);
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "mp-choice-btn";
        LiveVisualTokens.applyChoiceButtonStyle(btn, style);

        const glyphCvs = document.createElement("canvas");
        LiveVisualTokens.drawGlyph(glyphCvs, style.glyph, "#ffffff", { size: 30 });

        const labelSpan = document.createElement("span");
        labelSpan.style.flex = "1";
        labelSpan.textContent = item.type === "quiz" ? `${style.label}. ${optText}` : String(optText);

        btn.append(glyphCvs, labelSpan);
        btn.addEventListener("click", () => {
          if (item.multi_select) {
            if (selectedSet.has(idx)) {
              selectedSet.delete(idx);
              btn.classList.remove("is-selected");
            } else {
              selectedSet.add(idx);
              btn.classList.add("is-selected");
            }
          } else {
            submitAnswer(item, item.type === "true_false" ? { index: idx } : { selected: [idx] });
          }
        });
        grid.appendChild(btn);
      });

      overlayEl.appendChild(grid);
      if (item.multi_select) {
        const submitBtn = document.createElement("button");
        submitBtn.type = "button";
        submitBtn.className = "mp-btn mp-btn-gold";
        submitBtn.style.marginTop = "10px";
        submitBtn.style.alignSelf = "center";
        submitBtn.textContent = "SUBMIT SELECTED";
        submitBtn.addEventListener("click", () => {
          if (selectedSet.size === 0) return;
          submitAnswer(item, { selected: [...selectedSet] });
        });
        overlayEl.appendChild(submitBtn);
      }
      return;
    }

    if (item.type === "type_answer") {
      const box = document.createElement("form");
      box.className = "mp-type-box";
      box.noValidate = true;

      const input = document.createElement("input");
      input.type = "text";
      input.maxLength = 20;
      input.enterKeyHint = "send";
      input.className = "mp-type-input";
      input.placeholder = "Type your answer (max 20 chars)...";
      input.autocomplete = "off";
      input.autocapitalize = "off";
      input.spellcheck = false;

      const feedbackEl = document.createElement("div");
      feedbackEl.style.minHeight = "18px";
      feedbackEl.style.fontSize = "12.5px";
      feedbackEl.style.fontWeight = "800";
      feedbackEl.style.color = "#fca5a5";
      feedbackEl.style.textAlign = "center";

      const btn = document.createElement("button");
      btn.type = "submit";
      btn.className = "mp-btn mp-btn-primary";
      btn.style.touchAction = "manipulation";
      btn.textContent = "SUBMIT ANSWER";

      let touchSubmitAtMs = 0;
      const go = async () => {
        if (busy) return;
        const val = input.value.trim().slice(0, 20).trim();
        if (!val) {
          feedbackEl.textContent = "Please type an answer first.";
          input.focus();
          return;
        }
        feedbackEl.textContent = "";
        input.blur();
        btn.disabled = true;
        btn.textContent = "CHECKING...";
        const res = await submitAnswer(item, { text: val }, {
          onFeedback(msg) {
            feedbackEl.textContent = msg;
          }
        });
        if (!res?.ok && btn.isConnected) {
          btn.disabled = false;
          btn.textContent = "SUBMIT ANSWER";
        }
      };

      btn.addEventListener("pointerdown", (e) => {
        if (e.pointerType === "touch" || e.pointerType === "pen") {
          e.preventDefault();
          touchSubmitAtMs = Date.now();
          go();
        }
      });
      btn.addEventListener("click", (e) => {
        e.preventDefault();
        if (Date.now() - touchSubmitAtMs < 450) return;
        go();
      });
      input.addEventListener("input", () => {
        if (feedbackEl.textContent) feedbackEl.textContent = "";
      });
      input.addEventListener("keydown", (e) => {
        if (e.key === "Enter" && !e.isComposing) {
          e.preventDefault();
          go();
        }
      });
      box.addEventListener("submit", (e) => {
        e.preventDefault();
        if (Date.now() - touchSubmitAtMs < 450) return;
        go();
      });

      box.append(input, btn, feedbackEl);
      overlayEl.appendChild(box);
      return;
    }

    if (item.type === "puzzle") {
      const tiles = Array.isArray(item.scrambled_items) ? item.scrambled_items.slice() : [];
      const listEl = document.createElement("div");
      listEl.className = "mp-puzzle-list";

      function drawTiles() {
        listEl.innerHTML = "";
        tiles.forEach((txt, idx) => {
          const row = document.createElement("div");
          row.className = "mp-puzzle-row";
          const left = document.createElement("div");
          left.style.display = "flex";
          left.style.alignItems = "center";
          left.style.gap = "8px";
          left.appendChild(LiveVisualTokens.createPuzzleBadgeElement(idx));
          const span = document.createElement("span");
          span.textContent = txt;
          left.appendChild(span);

          const btns = document.createElement("div");
          btns.style.display = "flex";
          btns.style.gap = "6px";
          const up = document.createElement("button");
          up.type = "button";
          up.className = "mp-btn";
          up.style.minHeight = "34px";
          up.textContent = "UP";
          up.disabled = idx === 0;
          up.addEventListener("click", () => {
            const tmp = tiles[idx - 1];
            tiles[idx - 1] = tiles[idx];
            tiles[idx] = tmp;
            drawTiles();
          });

          const down = document.createElement("button");
          down.type = "button";
          down.className = "mp-btn";
          down.style.minHeight = "34px";
          down.textContent = "DOWN";
          down.disabled = idx === tiles.length - 1;
          down.addEventListener("click", () => {
            const tmp = tiles[idx + 1];
            tiles[idx + 1] = tiles[idx];
            tiles[idx] = tmp;
            drawTiles();
          });

          btns.append(up, down);
          row.append(left, btns);
          listEl.appendChild(row);
        });
      }
      drawTiles();

      const submitBtn = document.createElement("button");
      submitBtn.type = "button";
      submitBtn.className = "mp-btn mp-btn-gold";
      submitBtn.style.marginTop = "10px";
      submitBtn.style.alignSelf = "center";
      submitBtn.textContent = "LOCK IN ORDER";
      submitBtn.addEventListener("click", () => submitAnswer(item, { order: tiles.slice() }));

      overlayEl.append(listEl, submitBtn);
      return;
    }

    if (item.type === "slider") {
      const mount = document.createElement("div");
      mount.style.width = "100%";
      let pickedVal = Math.round(((item.min || 0) + (item.max || 100)) / 2);
      mountInteractiveSliderCanvas(mount, {
        min: item.min ?? 0,
        max: item.max ?? 100,
        step: item.step ?? 1,
        unit: item.unit || "",
        initialValue: pickedVal,
        onChange: (v) => {
          pickedVal = v;
        }
      });
      const submitBtn = document.createElement("button");
      submitBtn.type = "button";
      submitBtn.className = "mp-btn mp-btn-gold";
      submitBtn.style.marginTop = "8px";
      submitBtn.style.alignSelf = "center";
      submitBtn.textContent = "SUBMIT VALUE";
      submitBtn.addEventListener("click", () => submitAnswer(item, { value: pickedVal }));
      overlayEl.append(mount, submitBtn);
      return;
    }

    if (item.type === "pin_answer") {
      const mount = document.createElement("div");
      mount.style.width = "100%";
      mount.style.maxHeight = "250px";
      let pickedPin = null;
      mountInteractivePinCanvas(mount, {
        imageUrl: item.image_url || "",
        interactive: true,
        onSelect: (pt) => {
          pickedPin = pt;
        }
      });
      const submitBtn = document.createElement("button");
      submitBtn.type = "button";
      submitBtn.className = "mp-btn mp-btn-gold";
      submitBtn.style.marginTop = "8px";
      submitBtn.style.alignSelf = "center";
      submitBtn.textContent = "CONFIRM PIN";
      submitBtn.addEventListener("click", () => {
        if (!pickedPin) return;
        submitAnswer(item, { x: pickedPin.x, y: pickedPin.y });
      });
      overlayEl.append(mount, submitBtn);
    }
  }

  showPhase1();

  return {
    showPhase1,
    hidePhase1,
    resumeNextQuestion() {
      showPhase1();
    },
    destroy() {
      destroyed = true;
      if (studyTimer) clearTimeout(studyTimer);
      if (antiSpamTimer) clearTimeout(antiSpamTimer);
      if (studyRaf) cancelAnimationFrame(studyRaf);
    }
  };
}
