(() => {
  if (window.top !== window.self) return;

  const host = document.getElementById("funeng-hub-bar");
  if (!host || host.dataset.initialized === "1") return;
  host.dataset.initialized = "1";

  const gameFolder = host.dataset.game || location.pathname.split("/").filter(Boolean)[0] || "game";
  const shadow = host.attachShadow({ mode: "open" });

  shadow.innerHTML = `
    <style>
      :host {
        position: fixed;
        left: 12px;
        bottom: 12px;
        z-index: 2147483647;
        font-family: system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
        pointer-events: none;
      }
      .wrap {
        display: inline-flex;
        align-items: center;
        gap: 8px;
        background: rgba(15, 23, 42, 0.92);
        color: #f8fafc;
        border: 1px solid rgba(56, 189, 248, 0.45);
        border-radius: 999px;
        padding: 6px 10px;
        box-shadow: 0 8px 24px rgba(0, 0, 0, 0.38);
        backdrop-filter: blur(8px);
        font-size: 13px;
        line-height: 1;
        pointer-events: auto;
      }
      .hub-link {
        display: inline-flex;
        align-items: center;
        gap: 4px;
        text-decoration: none;
        background: #38bdf8;
        color: #0f172a;
        font-weight: 700;
        padding: 5px 10px;
        border-radius: 999px;
        transition: background 0.15s ease;
      }
      .hub-link:hover {
        background: #7dd3fc;
      }
      .meta {
        display: inline-flex;
        align-items: center;
        gap: 6px;
        color: #e2e8f0;
        font-weight: 600;
        white-space: nowrap;
      }
      .pts {
        color: #fbbf24;
        font-weight: 700;
      }
      .toggle-btn {
        background: transparent;
        border: none;
        color: #94a3b8;
        cursor: pointer;
        font-size: 14px;
        padding: 2px 4px;
        line-height: 1;
      }
      .toggle-btn:hover {
        color: #f8fafc;
      }
      .wrap.collapsed .meta {
        display: none;
      }
      .toast {
        position: fixed;
        left: 12px;
        bottom: 54px;
        background: #0f172a;
        color: #4ade80;
        border: 1px solid rgba(74, 222, 128, 0.5);
        border-radius: 10px;
        padding: 7px 12px;
        font-size: 12px;
        font-weight: 700;
        box-shadow: 0 8px 20px rgba(0, 0, 0, 0.35);
        opacity: 0;
        transform: translateY(6px);
        transition: opacity 0.2s ease, transform 0.2s ease;
        pointer-events: none;
      }
      .toast.show {
        opacity: 1;
        transform: translateY(0);
      }
    </style>
    <div class="toast" id="toast"></div>
    <div class="wrap" id="bar">
      <a class="hub-link" href="/" title="Back to Fun Eng Games Hub">← Hub</a>
      <span class="meta">
        <span id="userLabel">Student</span>
        <span>·</span>
        <span class="pts" id="ptsLabel">★ -- pts</span>
      </span>
      <button class="toggle-btn" id="toggleBtn" type="button" title="Collapse or expand">▾</button>
    </div>
  `;

  const barEl = shadow.getElementById("bar");
  const userEl = shadow.getElementById("userLabel");
  const ptsEl = shadow.getElementById("ptsLabel");
  const toastEl = shadow.getElementById("toast");
  const toggleBtn = shadow.getElementById("toggleBtn");

  let toastTimer = null;
  let completionCount = 0;
  let lastCompletionAt = 0;
  let activeSeconds = 0;
  let lastInteractionAt = Date.now();
  let practiceAwarded = false;
  const pageNonce =
    typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
      ? crypto.randomUUID().slice(0, 8)
      : Math.random().toString(36).slice(2, 10);

  function showToast(text) {
    toastEl.textContent = text;
    toastEl.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.remove("show"), 2600);
  }

  function updatePointsDisplay(points) {
    if (typeof points === "number" && Number.isFinite(points)) {
      ptsEl.textContent = `★ ${points} pts`;
    }
  }

  toggleBtn.addEventListener("click", () => {
    const collapsed = barEl.classList.toggle("collapsed");
    toggleBtn.textContent = collapsed ? "▸" : "▾";
  });

  async function refreshUser() {
    try {
      const res = await fetch("/api/me", { credentials: "same-origin", cache: "no-store" });
      if (!res.ok) return;
      const data = await res.json();
      if (data.ok && data.user) {
        userEl.textContent = data.user.display_name;
        updatePointsDisplay(data.user.points);
      }
    } catch {
      // Non-fatal: bar still works as navigation link
    }
  }

  async function awardPoints({ points = 10, score = 0, runId, reason } = {}) {
    const clampedPoints = Math.max(1, Math.min(100, Math.round(Number(points) || 10)));
    const normalizedScore = Math.max(0, Math.round(Number(score) || 0));
    const finalRunId = runId || `${gameFolder}-${pageNonce}-${Date.now()}`;

    try {
      const res = await fetch("/api/points", {
        method: "POST",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          game: gameFolder,
          points: clampedPoints,
          score: normalizedScore,
          runId: finalRunId
        })
      });
      if (!res.ok) return null;
      const data = await res.json();
      if (data.ok) {
        updatePointsDisplay(data.points);
        if (!data.duplicate && data.pointsAwarded > 0) {
          showToast(`+${data.pointsAwarded} pts saved!${reason ? ` (${reason})` : ""}`);
        }
      }
      return data;
    } catch {
      return null;
    }
  }

  function recordCompletion(source, score = 0, points = 25, cooldownMs = 5000) {
    const now = Date.now();
    if (now - lastCompletionAt < cooldownMs) return;
    lastCompletionAt = now;
    completionCount += 1;
    const runId = `${gameFolder}-done-${pageNonce}-${completionCount}`;
    awardPoints({ points, score, runId, reason: source || "Game completed" });
  }

  window.FunEngHub = {
    game: gameFolder,
    awardPoints,
    recordCompletion
  };

  window.addEventListener("funeng:complete", (e) => {
    const detail = (e && e.detail) || {};
    recordCompletion(detail.source || "Completed", detail.score || 0, detail.points || 25, detail.cooldownMs || 1500);
  });

  // Wrap known global completion functions exposed by single-file games
  const COMPLETION_FN_NAMES = [
    "completeQuest",
    "finishGrandPrix",
    "showVictoryScreen",
    "handleFloorVictory",
    "endArcadeCycle",
    "showFinalResults",
    "showResults",
    "showEndScreen",
    "showEnd",
    "finishMatch"
  ];

  function wrapCompletionFunctions() {
    for (const fnName of COMPLETION_FN_NAMES) {
      const orig = window[fnName];
      if (typeof orig === "function" && !orig.__funengWrapped) {
        const wrapped = function (...args) {
          const result = orig.apply(this, args);
          recordCompletion("Completed", 0, 25);
          return result;
        };
        wrapped.__funengWrapped = true;
        window[fnName] = wrapped;
      }
    }
  }

  // Watch common completion modal/panel elements transitioning from hidden to visible
  const MODAL_SELECTORS = [
    "#victoryScreen",
    "#result-panel",
    "#endgame-modal",
    "#panel-summary",
    "#end-summary",
    "#modal-summary",
    "#debrief-modal",
    "#report-modal",
    "#result-view",
    "#finale-modal",
    "#screen-win"
  ];
  const seenVisibleModals = new Set();

  function isElementVisible(el) {
    if (!el) return false;
    if (el.hidden || el.classList.contains("hidden")) return false;
    const style = window.getComputedStyle(el);
    return style.display !== "none" && style.visibility !== "hidden" && style.opacity !== "0";
  }

  function scanCompletionModals() {
    for (const sel of MODAL_SELECTORS) {
      const el = document.querySelector(sel);
      if (!el) continue;
      const visible = isElementVisible(el);
      if (visible && !seenVisibleModals.has(sel)) {
        seenVisibleModals.add(sel);
        recordCompletion("Stage complete", 0, 25);
      } else if (!visible && seenVisibleModals.has(sel)) {
        seenVisibleModals.delete(sel);
      }
    }
  }

  // Active practice bonus for arcade/endless games (60s of active play)
  function markInteraction() {
    lastInteractionAt = Date.now();
  }
  window.addEventListener("pointerdown", markInteraction, { passive: true });
  window.addEventListener("keydown", markInteraction, { passive: true });

  setInterval(() => {
    if (practiceAwarded || document.visibilityState !== "visible") return;
    if (Date.now() - lastInteractionAt <= 15000) {
      activeSeconds += 5;
      if (activeSeconds >= 60) {
        practiceAwarded = true;
        awardPoints({
          points: 10,
          score: 0,
          runId: `${gameFolder}-practice-${pageNonce}`,
          reason: "Active practice"
        });
      }
    }
  }, 5000);

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", () => {
      wrapCompletionFunctions();
      scanCompletionModals();
    });
  } else {
    wrapCompletionFunctions();
    scanCompletionModals();
  }
  window.addEventListener("load", wrapCompletionFunctions);

  let modalScanScheduled = false;
  const observer = new MutationObserver(() => {
    if (modalScanScheduled) return;
    modalScanScheduled = true;
    requestAnimationFrame(() => {
      modalScanScheduled = false;
      scanCompletionModals();
    });
  });
  observer.observe(document.documentElement, {
    attributes: true,
    childList: true,
    subtree: true,
    attributeFilter: ["class", "style", "hidden"]
  });

  refreshUser();
})();
