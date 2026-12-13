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
        top: 0;
        left: 0;
        right: 0;
        height: 42px;
        z-index: 2147483647;
        font-family: system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
        pointer-events: auto;
      }
      * {
        box-sizing: border-box;
      }
      .wrap {
        width: 100%;
        height: 42px;
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 10px;
        background: rgba(8, 12, 28, 0.96);
        color: #f8fafc;
        border-bottom: 2px solid #00f0ff;
        padding: 0 12px;
        box-shadow: 0 3px 14px rgba(0, 0, 0, 0.55);
        backdrop-filter: blur(10px);
        font-size: 13px;
        line-height: 1;
      }
      .nav-left,
      .nav-right {
        display: inline-flex;
        align-items: center;
        gap: 8px;
        min-width: 0;
      }
      .hub-link {
        display: inline-flex;
        align-items: center;
        gap: 4px;
        text-decoration: none;
        background: linear-gradient(180deg, #22d3ee 0%, #0284c7 100%);
        color: #020617;
        font-weight: 900;
        padding: 6px 12px;
        border-radius: 7px;
        border: 1px solid rgba(224, 242, 254, 0.7);
        box-shadow: 0 2px 0 #075985, 0 0 10px rgba(0, 240, 255, 0.4);
        transition: filter 0.15s ease, box-shadow 0.15s ease;
        white-space: nowrap;
      }
      .hub-link:hover {
        filter: brightness(1.1);
        box-shadow: 0 2px 0 #075985, 0 0 16px rgba(0, 240, 255, 0.7);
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
        padding: 4px 7px;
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
        top: 50px;
        right: 12px;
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
      .guard-backdrop {
        position: fixed;
        inset: 0;
        background: rgba(2, 6, 23, 0.88);
        backdrop-filter: blur(8px);
        display: none;
        align-items: center;
        justify-content: center;
        padding: 20px;
        pointer-events: auto;
        z-index: 2147483647;
      }
      .guard-backdrop.show {
        display: flex;
      }
      .guard-card {
        width: min(460px, 100%);
        background: linear-gradient(155deg, #1e1b4b 0%, #0f172a 100%);
        border: 3px solid #f43f5e;
        border-radius: 20px;
        padding: 26px 24px;
        text-align: center;
        color: #f8fafc;
        box-shadow: 0 22px 60px rgba(0, 0, 0, 0.82), 0 0 36px rgba(244, 63, 94, 0.45);
      }
      .guard-icon {
        font-size: 52px;
        line-height: 1;
        margin-bottom: 10px;
      }
      .guard-title {
        margin: 0 0 8px;
        font-size: 24px;
        font-weight: 900;
        color: #fda4af;
        letter-spacing: 0.03em;
        text-transform: uppercase;
      }
      .guard-msg {
        margin: 0 0 16px;
        font-size: 15px;
        line-height: 1.5;
        color: #e2e8f0;
        font-weight: 600;
      }
      .guard-countdown {
        display: inline-block;
        padding: 8px 16px;
        border-radius: 999px;
        background: rgba(244, 63, 94, 0.22);
        border: 1.5px solid #fb7185;
        color: #fef08a;
        font-size: 14px;
        font-weight: 900;
        margin-bottom: 14px;
      }
      .guard-bar {
        height: 9px;
        border-radius: 999px;
        background: rgba(148, 163, 184, 0.22);
        overflow: hidden;
      }
      .guard-bar-fill {
        height: 100%;
        width: 100%;
        background: linear-gradient(90deg, #f43f5e, #fbbf24);
        transform-origin: left center;
        transition: width 0.25s linear;
      }
    </style>
    <div class="toast" id="toast"></div>
    <div class="guard-backdrop" id="guardModal" role="alertdialog" aria-modal="true" aria-labelledby="guardTitle">
      <div class="guard-card">
        <div class="guard-icon">⚠️</div>
        <h2 class="guard-title" id="guardTitle">Play the game seriously!</h2>
        <p class="guard-msg">Blind-guessing answers all the way through is not allowed. Please read each question carefully and try your best!</p>
        <div class="guard-countdown" id="guardCountdown">Returning to Home Page in 7s...</div>
        <div class="guard-bar"><div class="guard-bar-fill" id="guardBarFill"></div></div>
      </div>
    </div>
    <div class="wrap" id="bar">
      <div class="nav-left">
        <a class="hub-link" href="/" title="Return Home — Shek Lei St. John's Catholic Primary School English Arcade">🏠 Home</a>
      </div>
      <div class="nav-right">
        <span class="meta">
          <span id="avatarIcon">🕹️</span>
          <span class="user-name" id="userLabel">Student</span>
          <span class="pts" id="ptsLabel">🪙 --</span>
        </span>
        <button class="toggle-btn" id="toggleBtn" type="button" title="Collapse or expand">▴</button>
      </div>
    </div>
  `;

  // Reserve 42px at the very top of the page so the nav bar never covers game buttons
  if (document.documentElement) {
    document.documentElement.style.paddingTop = "42px";
    document.documentElement.style.boxSizing = "border-box";
  }

  const barEl = shadow.getElementById("bar");
  const avatarEl = shadow.getElementById("avatarIcon");
  const userEl = shadow.getElementById("userLabel");
  const ptsEl = shadow.getElementById("ptsLabel");
  const toastEl = shadow.getElementById("toast");
  const toggleBtn = shadow.getElementById("toggleBtn");
  const guardModalEl = shadow.getElementById("guardModal");
  const guardCountdownEl = shadow.getElementById("guardCountdown");
  const guardBarFillEl = shadow.getElementById("guardBarFill");

  let toastTimer = null;
  let completionCount = 0;
  let lastCompletionAt = 0;
  let activeSeconds = 0;
  let lastInteractionAt = Date.now();
  let practiceAwarded = false;
  let sessionRedirecting = false;
  let blindGuessTriggered = false;
  const pageOpenedAt = Date.now();
  const pageNonce =
    typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
      ? crypto.randomUUID().slice(0, 8)
      : Math.random().toString(36).slice(2, 10);

  function redirectToLoginImmediately(reason = "timed_out") {
    if (sessionRedirecting) return;
    sessionRedirecting = true;
    try {
      localStorage.clear();
      sessionStorage.clear();
    } catch {
      // ignore
    }
    const target = reason === "account_locked" ? "/?account_locked=1" : "/?reason=timeout";
    window.location.replace(target);
  }

  function triggerBlindGuessWarning() {
    if (blindGuessTriggered || sessionRedirecting) return;
    blindGuessTriggered = true;
    // Immediately revoke session & apply server-side anti-spam timeout so refresh cannot bypass it
    fetch("/api/anti-spam/timeout", {
      method: "POST",
      credentials: "same-origin",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ game: gameFolder, reason: "blind_guess_spam" })
    }).catch(() => {});
    guardModalEl.classList.add("show");
    const totalMs = 5000;
    const startedAt = Date.now();

    const updateTimer = () => {
      const elapsed = Date.now() - startedAt;
      const remMs = Math.max(0, totalMs - elapsed);
      const remSec = Math.ceil(remMs / 1000);
      guardCountdownEl.textContent = `Returning to Home Page in ${remSec}s...`;
      guardBarFillEl.style.width = `${Math.max(0, (remMs / totalMs) * 100)}%`;
      if (remMs <= 0) {
        clearInterval(intervalId);
        window.location.replace("/?blind_guess=1");
      }
    };
    updateTimer();
    const intervalId = setInterval(updateTimer, 200);
    setTimeout(() => {
      clearInterval(intervalId);
      window.location.replace("/?blind_guess=1");
    }, totalMs + 150);
  }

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
    if (sessionRedirecting) return;
    try {
      const res = await fetch("/api/me", { credentials: "same-origin", cache: "no-store" });
      if (res.status === 401) {
        redirectToLoginImmediately("timed_out");
        return;
      }
      const data = await res.json().catch(() => null);
      if (res.status === 403 && data?.accountLocked) {
        redirectToLoginImmediately("account_locked");
        return;
      }
      if (!res.ok) return;
      if (data?.ok && data.user) {
        avatarEl.textContent = AVATAR_ICONS[data.user.equipped_avatar] || "🕹️";
        userEl.textContent = data.user.display_name;
        updatePointsDisplay(data.user.points);
      }
    } catch {
      // Non-fatal: bar still works as navigation link
    }
  }

  let lastExplicitAwardAt = 0;

  async function awardPoints({ points = 15, score = 0, runId, reason, kind = "complete" } = {}) {
    if (blindGuessTriggered || sessionRedirecting) return null;
    if (kind !== "practice") {
      lastExplicitAwardAt = Date.now();
    }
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
      if (res.status === 401) {
        redirectToLoginImmediately("timed_out");
        return null;
      }
      const data = await res.json().catch(() => null);
      if (res.status === 403 && data?.accountLocked) {
        redirectToLoginImmediately("account_locked");
        return null;
      }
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
        const bondTag = data.bondsAwarded > 0 ? ` · +${data.bondsAwarded} ${data.bondClass || "Class"} Bonds!` : "";
        showToast(`🪙 ${dqTag}+${data.pointsAwarded} pts!${reason ? ` (${reason})` : ""}${bondTag}`);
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
    if (blindGuessTriggered || sessionRedirecting) return;
    // Heuristic 3: Ultra-fast low-accuracy speed-run completion = blind-guessing
    const text = document.body ? document.body.innerText : "";
    const pctMatch = text.match(/(\d{1,3})\s*%/);
    const pct = pctMatch ? Number(pctMatch[1]) : null;
    if (pct !== null && pct <= 25 && Date.now() - pageOpenedAt < 25000) {
      triggerBlindGuessWarning();
      return;
    }
    const now = Date.now();
    if (now - lastCompletionAt < cooldownMs) return;
    lastCompletionAt = now;
    completionCount += 1;
    const runId = `${gameFolder}-done-${pageNonce}-${completionCount}`;
    const reward = computePerformanceCoins(score, points);
    awardPoints({ points: reward, score, runId, reason: source || "Completed", kind: "complete" });
  }

  // =========================================================
  // ANTI-BLIND-GUESSING DETECTOR (Works across all 24 games)
  // =========================================================
  let wrongStreak = 0;
  let fastWrongCount = 0;
  let lastWrongAt = 0;
  let lastCorrectAt = 0;
  let lastOptionClickAt = 0;
  const recentOptionClicks = [];

  const IGNORE_CTRL_RE =
    /\b(mute|sound|audio|music|sfx|volume|start|play|next|continue|retry|again|restart|close|back|hub|menu|pause|help|hint|reel|cast|fish|bag|dex|shop|skip)\b|開始|下一題|再玩|聲音|音樂/i;
  const WRONG_CLASS_RE = /(?:^|[\s_-])(wrong|incorrect|bad|error|miss|shake)(?:$|[\s_-])/i;
  const CORRECT_CLASS_RE = /(?:^|[\s_-])(correct|right|success|good)(?:$|[\s_-])/i;
  const WRONG_TEXT_RE = /\b(wrong|incorrect|try again|not quite|oops)\b|❌|✘|答錯/i;
  const CORRECT_TEXT_RE = /\b(correct|well done|great job|awesome|perfect)\b|✅|✔|答對/i;

  function reportAnswer(isCorrect) {
    if (blindGuessTriggered || sessionRedirecting) return;
    const now = Date.now();
    if (isCorrect) {
      if (now - lastCorrectAt < 350) return;
      lastCorrectAt = now;
      wrongStreak = 0;
      fastWrongCount = 0;
      return;
    }
    if (now - lastWrongAt < 450) return;
    const sinceClick = now - lastOptionClickAt;
    lastWrongAt = now;
    wrongStreak += 1;
    if (sinceClick <= 2600) {
      fastWrongCount += 1;
    }
    if ((wrongStreak >= 5 && fastWrongCount >= 3) || wrongStreak >= 7) {
      triggerBlindGuessWarning();
    }
  }

  document.addEventListener(
    "click",
    (e) => {
      if (blindGuessTriggered || sessionRedirecting) return;
      if (host.contains(e.target)) return;
      const btn = e.target?.closest?.(
        'button, [role="button"], .option, .choice, .opt-btn, .answer-btn, .ans-btn, .choice-btn, .word-btn, .quiz-opt, .tile, input[type="radio"]'
      );
      if (!btn) return;
      const metaText = `${btn.id || ""} ${btn.className || ""} ${(btn.textContent || "").slice(0, 60)}`;
      if (IGNORE_CTRL_RE.test(metaText)) return;

      const now = Date.now();
      lastOptionClickAt = now;
      recentOptionClicks.push(now);
      while (recentOptionClicks.length > 0 && now - recentOptionClicks[0] > 7500) {
        recentOptionClicks.shift();
      }
      // 8+ rapid answer-option clicks inside 7.5 seconds = blind-guessing button mashing
      if (recentOptionClicks.length >= 8) {
        triggerBlindGuessWarning();
      }
    },
    true
  );

  const midiSuitePromise = import("/hub/rs-midi-player.js?v=1")
    .then((m) => m.getRuneScapeMidiPlayer?.() || null)
    .catch(() => null);

  window.ensureRuneScapeMidiPlayer = () => midiSuitePromise;

  // Pre-hook <audio> elements pointing to .mid/.midi files immediately so even early clicks
  // use the RuneScape MIDI Player Suite rather than failing native HTMLAudioElement playback.
  function installEarlyMidiAudioBridge() {
    const audioEls = Array.from(document.querySelectorAll("audio"));
    for (const el of audioEls) {
      if (el.dataset.rsEarlyBridged === "1") continue;
      const sources = Array.from(el.querySelectorAll("source"));
      const midiSrc =
        sources.find((s) => /\.midi?($|\?)/i.test(s.getAttribute("src") || "") || /midi/i.test(s.type || ""))?.getAttribute("src") ||
        (/\.midi?($|\?)/i.test(el.getAttribute("src") || "") ? el.getAttribute("src") : "");
      if (!midiSrc) continue;
      el.dataset.rsEarlyBridged = "1";
      const isLoop = el.loop || el.hasAttribute("loop");
      const isFanfare = /questcomplete|victory|fanfare/i.test(midiSrc);
      el.play = () => {
        try {
          if (window.FunEngMidiPlayer && typeof window.FunEngMidiPlayer._ensureAudioNodes === "function") {
            const c = window.FunEngMidiPlayer._ensureAudioNodes();
            if (c && c.state === "suspended") c.resume().catch(() => {});
          }
        } catch {
          // ignore
        }
        return midiSuitePromise.then((player) => {
          if (!player) throw new Error("RuneScape MIDI player unavailable");
          const ok = player.playUrl(midiSrc, {
            loop: isLoop,
            volume: Math.max(0, Math.min(1, Number(el.volume) > 0 ? Number(el.volume) : 0.2)),
            sourceTag: isFanfare ? "game-fanfare" : "game-bgm",
            autoplay: true
          });
          return ok.then((started) => {
            if (!started) throw new Error("MIDI load failed");
          });
        });
      };
      el.pause = () => {
        void midiSuitePromise.then((player) => {
          if (player && (player.currentUrl === midiSrc || player.currentUrl?.endsWith("/" + midiSrc))) {
            player.pause();
          }
        });
      };
    }
  }

  installEarlyMidiAudioBridge();
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", installEarlyMidiAudioBridge);
  }

  midiSuitePromise.then((player) => {
    if (!player) return;
    window.FunEngMidiPlayer = player;
    if (window.FunEngHub) window.FunEngHub.midi = player;
    player.bridgeMidiAudioElements(document);
  });

  window.FunEngHub = {
    game: gameFolder,
    midi: null,
    ensureMidiPlayer: window.ensureRuneScapeMidiPlayer,
    awardPoints,
    recordCompletion,
    reportAnswer,
    triggerBlindGuessWarning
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
          if (Date.now() - lastExplicitAwardAt >= 10000) {
            recordCompletion("Completed", 0);
          }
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
      if (!el || el.dataset.hubExplicit === "1") continue;
      const visible = isElementVisible(el);
      if (visible && !seenVisibleModals.has(sel)) {
        seenVisibleModals.add(sel);
        if (Date.now() - lastExplicitAwardAt >= 10000) {
          recordCompletion("Stage complete", 0);
        }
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
  const observer = new MutationObserver((mutations) => {
    if (!blindGuessTriggered && !sessionRedirecting) {
      for (const m of mutations) {
        const target = m.target;
        if (!target || host.contains(target)) continue;
        if (m.type === "attributes" && m.attributeName === "class" && target instanceof Element) {
          const cls = String(target.className || "");
          if (WRONG_CLASS_RE.test(cls)) {
            reportAnswer(false);
          } else if (CORRECT_CLASS_RE.test(cls)) {
            reportAnswer(true);
          }
        } else if (m.type === "childList" && m.addedNodes && m.addedNodes.length > 0) {
          for (const node of m.addedNodes) {
            if (!node || host.contains(node)) continue;
            const txt = (node.textContent || "").trim();
            if (!txt || txt.length > 140) continue;
            if (WRONG_TEXT_RE.test(txt)) {
              reportAnswer(false);
              break;
            }
            if (CORRECT_TEXT_RE.test(txt)) {
              reportAnswer(true);
              break;
            }
          }
        }
      }
    }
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

  // Immediate session-timeout heartbeat (polls every 1.5s while visible & on focus so Teacher Timeout boots immediately)
  setInterval(() => {
    if (!sessionRedirecting && document.visibilityState === "visible") {
      refreshUser();
    }
  }, 1500);
  window.addEventListener("focus", () => {
    if (!sessionRedirecting) refreshUser();
  });
  document.addEventListener("visibilitychange", () => {
    if (!sessionRedirecting && document.visibilityState === "visible") {
      refreshUser();
    }
  });

  refreshUser();

  // Site-wide Christmas side HUD & 20% volume MIDI theme (Dec 18 – Dec 31) across every game page
  try {
    import("/hub/xmas-hud.js?v=4")
      .then((m) => m.initChristmasSideHud?.())
      .catch(() => {});
  } catch {
    // ignore
  }
})();
