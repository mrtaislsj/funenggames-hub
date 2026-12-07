(() => {
  if (window.top !== window.self) return;

  const host = document.getElementById("funeng-hub-bar");
  if (!host || host.dataset.initialized === "1") return;
  host.dataset.initialized = "1";

  const AVATAR_ICONS = {
    rookie: "🕹️",
    knight: "🛡️",
    astronaut: "🚀",
    detective: "🕵️",
    snapper: "📸",
    angler: "🎣",
    dragon: "🐉",
    champion: "👑"
  };

  const gameFolder = host.dataset.game || location.pathname.split("/").filter(Boolean)[0] || "game";
  const shadow = host.attachShadow({ mode: "open" });

  shadow.innerHTML = `
    <style>
      :host {
        position: fixed;
        top: 10px;
        right: 10px;
        z-index: 2147483647;
        font-family: system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
        pointer-events: none;
      }
      .wrap {
        display: inline-flex;
        align-items: center;
        gap: 8px;
        background: rgba(8, 12, 28, 0.94);
        color: #f8fafc;
        border: 1.5px solid #00f0ff;
        border-radius: 11px;
        padding: 5px 10px;
        box-shadow: 0 4px 0 #020617, 0 0 18px rgba(0, 240, 255, 0.32), 0 10px 24px rgba(0, 0, 0, 0.55);
        backdrop-filter: blur(10px);
        font-size: 13px;
        line-height: 1;
        pointer-events: auto;
      }
      .hub-link {
        display: inline-flex;
        align-items: center;
        gap: 4px;
        text-decoration: none;
        background: linear-gradient(180deg, #22d3ee 0%, #0284c7 100%);
        color: #020617;
        font-weight: 900;
        padding: 6px 10px;
        border-radius: 7px;
        border: 1px solid rgba(224, 242, 254, 0.7);
        box-shadow: 0 2px 0 #075985, 0 0 12px rgba(0, 240, 255, 0.45);
        transition: filter 0.15s ease, box-shadow 0.15s ease;
        white-space: nowrap;
      }
      .hub-link:hover {
        filter: brightness(1.1);
        box-shadow: 0 2px 0 #075985, 0 0 18px rgba(0, 240, 255, 0.75);
      }
      .meta {
        display: inline-flex;
        align-items: center;
        gap: 6px;
        color: #e2e8f0;
        font-weight: 700;
        white-space: nowrap;
      }
      .pts {
        color: #fbbf24;
        font-weight: 800;
      }
      .toggle-btn {
        background: #1e293b;
        border: 1px solid #475569;
        border-radius: 6px;
        color: #cbd5e1;
        cursor: pointer;
        font-size: 12px;
        padding: 4px 6px;
        line-height: 1;
      }
      .toggle-btn:hover {
        color: #fff;
        border-color: #38bdf8;
      }
      .wrap.collapsed .user-name {
        display: none;
      }
      .toast {
        position: fixed;
        top: 52px;
        right: 10px;
        background: #0b1021;
        color: #4ade80;
        border: 2px solid #4ade80;
        border-radius: 8px;
        padding: 7px 12px;
        font-size: 12px;
        font-weight: 800;
        box-shadow: 0 4px 0 #020617;
        opacity: 0;
        transform: translateY(-6px);
        transition: opacity 0.2s ease, transform 0.2s ease;
        pointer-events: none;
      }
      .toast.info {
        color: #fbbf24;
        border-color: #fbbf24;
      }
      .toast.show {
        opacity: 1;
        transform: translateY(0);
      }
    </style>
    <div class="toast" id="toast"></div>
    <div class="wrap" id="bar">
      <a class="hub-link" href="/" title="Back to Shek Lei St. John's Catholic Primary School — English Arcade">← Hub</a>
      <span class="meta">
        <span id="avatarIcon">🕹️</span>
        <span class="user-name" id="userLabel">Student</span>
        <span class="pts" id="ptsLabel">🪙 --</span>
      </span>
      <button class="toggle-btn" id="toggleBtn" type="button" title="Collapse or expand">▴</button>
    </div>
  `;

  const barEl = shadow.getElementById("bar");
  const avatarEl = shadow.getElementById("avatarIcon");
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

  function showToast(text, isInfo = false) {
    toastEl.textContent = text;
    toastEl.classList.toggle("info", isInfo);
    toastEl.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.remove("show"), 2800);
  }

  function updatePointsDisplay(points) {
    if (typeof points === "number" && Number.isFinite(points)) {
      ptsEl.textContent = `🪙 ${points}`;
    }
  }

  toggleBtn.addEventListener("click", () => {
    const collapsed = barEl.classList.toggle("collapsed");
    toggleBtn.textContent = collapsed ? "▾" : "▴";
  });

  async function refreshUser() {
    try {
      const res = await fetch("/api/me", { credentials: "same-origin", cache: "no-store" });
      if (!res.ok) return;
      const data = await res.json();
      if (data.ok && data.user) {
        avatarEl.textContent = AVATAR_ICONS[data.user.equipped_avatar] || "🕹️";
        userEl.textContent = data.user.display_name;
        updatePointsDisplay(data.user.points);
      }
    } catch {
      // Non-fatal: bar still works as navigation link
    }
  }

  async function awardPoints({ points = 15, score = 0, runId, reason, kind = "complete" } = {}) {
    const clampedPoints = Math.max(1, Math.min(100, Math.round(Number(points) || 15)));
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
          runId: finalRunId,
          kind
        })
      });
      const data = await res.json().catch(() => null);
      if (!data) return null;

      if (typeof data.points === "number") {
        updatePointsDisplay(data.points);
      }

      if (res.status === 429 && data.cooldown) {
        showToast(`⏳ Wait ${data.retryAfterSeconds}s before next score`, true);
        return data;
      }
      if (!res.ok) return data;

      if (data.capped && data.message) {
        showToast(data.message, true);
      } else if (!data.duplicate && data.pointsAwarded > 0) {
        const dqTag = data.dailyQuestBonus ? "2× DAILY QUEST! " : "";
        showToast(`🪙 ${dqTag}+${data.pointsAwarded} pts!${reason ? ` (${reason})` : ""}`);
      }
      return data;
    } catch {
      return null;
    }
  }

  function computePerformanceCoins(score, explicitPoints) {
    if (typeof explicitPoints === "number" && Number.isFinite(explicitPoints)) {
      return Math.max(15, Math.min(30, Math.round(explicitPoints)));
    }
    const text = document.body ? document.body.innerText : "";
    const pctMatch = text.match(/(\d{1,3})\s*%/);
    if (pctMatch) {
      const pct = Number(pctMatch[1]);
      if (pct >= 90) return 30;
      if (pct >= 75) return 25;
      if (pct >= 50) return 20;
      return 15;
    }
    const s = Number(score) || 0;
    if (s >= 1000) return 30;
    if (s >= 500) return 25;
    if (s > 0) return 20;
    return 20;
  }

  function recordCompletion(source, score = 0, points, cooldownMs = 5000) {
    const now = Date.now();
    if (now - lastCompletionAt < cooldownMs) return;
    lastCompletionAt = now;
    completionCount += 1;
    const runId = `${gameFolder}-done-${pageNonce}-${completionCount}`;
    const reward = computePerformanceCoins(score, points);
    awardPoints({ points: reward, score, runId, reason: source || "Completed", kind: "complete" });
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
          reason: "Active practice",
          kind: "practice"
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
