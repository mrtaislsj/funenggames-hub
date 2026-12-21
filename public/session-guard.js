/**
 * Site-Wide Session Revocation & Offline Guard (Zero Emoji, Zero SVG)
 * -------------------------------------------------------------------
 * - Wraps window.fetch to intercept any HTTP 401 with { force_logout: true }
 *   (or { timedOut: true } during an active session), clears localStorage &
 *   sessionStorage, and redirects immediately to /?reason=timeout.
 * - Re-verifies /api/me on visibilitychange (iPad wake), pageshow (Safari
 *   bfcache restore), focus, online, and a lightweight 5-second heartbeat.
 * - Locks the viewport with a Shadow DOM CSS/Canvas overlay if Wi-Fi drops
 *   while a session is active, preventing offline timeout bypass on iPads.
 */
(() => {
  if (typeof window === "undefined" || window.__funengSessionGuardInstalled) return;
  window.__funengSessionGuardInstalled = true;

  const pathname = String(window.location.pathname || "/");
  const isRootPage = pathname === "/" || pathname === "/index.html";
  const isProtectedPage = !isRootPage;

  let sessionActive = isProtectedPage;
  let redirecting = false;
  let inFlightVerify = null;
  let inFlightVerifyController = null;
  let consecutiveNetFails = 0;
  let currentUserRole = "";
  let overlayHost = null;
  let overlayShadow = null;
  let overlayStatusEl = null;
  let rateToastHost = null;
  let rateToastTimer = null;

  const nativeFetch = typeof window.fetch === "function" ? window.fetch.bind(window) : null;

  function syncKnownRole(userObj) {
    const r = String(userObj?.role || "").trim().toLowerCase();
    if (r) currentUserRole = r;
  }

  function isCurrentUserAdmin() {
    const r = String(currentUserRole || window.__arcadeUser?.role || "").trim().toLowerCase();
    return r === "admin";
  }

  function showRateLimitToast(message = "Too fast—please wait a moment") {
    if (redirecting || isCurrentUserAdmin()) return;
    if (!document.body && !document.documentElement) return;
    if (!rateToastHost || !rateToastHost.isConnected) {
      rateToastHost = document.createElement("div");
      rateToastHost.id = "funeng-rate-toast-root";
      const sh = rateToastHost.attachShadow({ mode: "open" });
      sh.innerHTML = `
        <style>
          :host {
            position: fixed;
            top: 14px;
            left: 50%;
            transform: translateX(-50%);
            z-index: 2147483646;
            pointer-events: none;
            font-family: system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
          }
          .pill {
            padding: 8px 16px;
            border-radius: 999px;
            background: rgba(15, 23, 42, 0.94);
            border: 1.5px solid #fbbf24;
            color: #fef3c7;
            font-size: 13px;
            font-weight: 800;
            letter-spacing: 0.01em;
            box-shadow: 0 8px 22px rgba(0, 0, 0, 0.55);
            opacity: 0;
            transform: translateY(-6px);
            transition: opacity 0.16s ease, transform 0.16s ease;
            white-space: nowrap;
          }
          .pill.show {
            opacity: 1;
            transform: translateY(0);
          }
        </style>
        <div class="pill" id="rtPill" role="status" aria-live="polite"></div>
      `;
      (document.body || document.documentElement).appendChild(rateToastHost);
    }
    const pill = rateToastHost.shadowRoot?.getElementById("rtPill");
    if (!pill) return;
    pill.textContent = message;
    pill.classList.add("show");
    if (rateToastTimer) clearTimeout(rateToastTimer);
    rateToastTimer = setTimeout(() => {
      pill.classList.remove("show");
    }, 1800);
  }

  function isHubVisible() {
    const hubEl = document.getElementById("hubView");
    return Boolean(hubEl && !hubEl.classList.contains("hidden"));
  }

  function hasActiveSession() {
    if (sessionActive) return true;
    if (isProtectedPage || isHubVisible()) {
      sessionActive = true;
      return true;
    }
    return false;
  }

  function clearClientStorage() {
    try {
      window.localStorage?.clear();
    } catch {
      // Ignore restricted storage contexts
    }
    try {
      window.sessionStorage?.clear();
    } catch {
      // Ignore restricted storage contexts
    }
  }

  function forceRedirectToLogin(reason = "timeout") {
    if (redirecting) return;
    redirecting = true;
    sessionActive = false;
    clearClientStorage();
    const target = reason === "account_locked" ? "/?account_locked=1" : "/?reason=timeout";
    window.location.replace(target);
  }

  function paintLockCanvas(cvs) {
    if (!cvs) return;
    const grid = [
      "....KKKK....",
      "...KWWWWK...",
      "..KWWKKWWK..",
      "..KWK..KWK..",
      "..KWK..KWK..",
      ".KKKKKKKKKK.",
      ".KRRRRRRRRK.",
      ".KRRYYYYRRK.",
      ".KRRYKKYRRK.",
      ".KRRYYYYRRK.",
      ".KRRRRRRRRK.",
      ".KKKKKKKKKK."
    ];
    const pal = {
      K: "#090d16",
      W: "#e2e8f0",
      R: "#ef4444",
      Y: "#fbbf24"
    };
    const scale = 4;
    cvs.width = 12 * scale;
    cvs.height = 12 * scale;
    const ctx = cvs.getContext("2d");
    if (!ctx) return;
    ctx.imageSmoothingEnabled = false;
    ctx.clearRect(0, 0, cvs.width, cvs.height);
    for (let y = 0; y < grid.length; y += 1) {
      const row = grid[y];
      for (let x = 0; x < row.length; x += 1) {
        const hex = pal[row[x]];
        if (!hex) continue;
        ctx.fillStyle = hex;
        ctx.fillRect(x * scale, y * scale, scale, scale);
      }
    }
  }

  function ensureOverlay() {
    if (overlayHost && overlayHost.isConnected) return;
    overlayHost = document.createElement("div");
    overlayHost.id = "funeng-session-guard-root";
    overlayShadow = overlayHost.attachShadow({ mode: "open" });
    overlayShadow.innerHTML = `
      <style>
        :host {
          position: fixed;
          inset: 0;
          z-index: 2147483647;
          display: none;
          align-items: center;
          justify-content: center;
          padding: 20px;
          background: rgba(2, 6, 23, 0.94);
          backdrop-filter: blur(8px);
          font-family: system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
          color: #f8fafc;
        }
        :host(.visible) {
          display: flex;
        }
        .card {
          width: min(440px, 100%);
          background: linear-gradient(160deg, #172038 0%, #0b1120 100%);
          border: 2px solid #ef4444;
          border-radius: 16px;
          padding: 26px 22px;
          text-align: center;
          box-shadow: 0 24px 64px rgba(0, 0, 0, 0.85), 0 0 28px rgba(239, 68, 68, 0.35);
        }
        .icon-wrap {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          width: 68px;
          height: 68px;
          border-radius: 14px;
          background: rgba(239, 68, 68, 0.14);
          border: 1.5px solid rgba(248, 113, 113, 0.55);
          margin-bottom: 14px;
        }
        canvas {
          display: block;
          width: 48px;
          height: 48px;
          image-rendering: pixelated;
          image-rendering: crisp-edges;
        }
        .title {
          margin: 0 0 8px;
          font-size: 20px;
          font-weight: 900;
          letter-spacing: 0.04em;
          text-transform: uppercase;
          color: #fca5a5;
        }
        .msg {
          margin: 0 0 14px;
          font-size: 14px;
          line-height: 1.55;
          color: #e2e8f0;
          font-weight: 600;
        }
        .status {
          margin: 0 0 16px;
          font-size: 12px;
          font-weight: 800;
          letter-spacing: 0.05em;
          text-transform: uppercase;
          color: #fbbf24;
        }
        .btn {
          appearance: none;
          border: 1.5px solid #38bdf8;
          background: linear-gradient(180deg, #0284c7 0%, #0369a1 100%);
          color: #f8fafc;
          font-weight: 900;
          font-size: 13px;
          letter-spacing: 0.05em;
          text-transform: uppercase;
          padding: 10px 18px;
          border-radius: 9px;
          cursor: pointer;
        }
        .btn:hover {
          filter: brightness(1.1);
        }
      </style>
      <div class="card" role="alertdialog" aria-modal="true" aria-labelledby="sgTitle">
        <div class="icon-wrap"><canvas id="sgLockCanvas" width="48" height="48" aria-hidden="true"></canvas></div>
        <h2 class="title" id="sgTitle">Connection Lost — Session Locked</h2>
        <p class="msg">Your device went offline while a school session was active. Reconnect Wi-Fi so your session can be verified before continuing.</p>
        <div class="status" id="sgStatus">WAITING FOR NETWORK...</div>
        <button type="button" class="btn" id="sgRetryBtn">Reverify Session</button>
      </div>
    `;
    paintLockCanvas(overlayShadow.getElementById("sgLockCanvas"));
    overlayStatusEl = overlayShadow.getElementById("sgStatus");
    overlayShadow.getElementById("sgRetryBtn")?.addEventListener("click", () => {
      if (overlayStatusEl) overlayStatusEl.textContent = "CHECKING SESSION...";
      void verifySessionNow({ force: true });
    });
    (document.body || document.documentElement).appendChild(overlayHost);
  }

  function showOfflineLock(statusText = "WAITING FOR NETWORK...") {
    if (redirecting) return;
    ensureOverlay();
    if (overlayStatusEl) overlayStatusEl.textContent = statusText;
    overlayHost.classList.add("visible");
  }

  function hideOfflineLock() {
    if (overlayHost) {
      overlayHost.classList.remove("visible");
    }
  }

  function getRequestUrl(input) {
    try {
      if (typeof input === "string") return new URL(input, window.location.origin);
      if (input && typeof input.url === "string") return new URL(input.url, window.location.origin);
    } catch {
      // ignore malformed URL
    }
    return null;
  }

  function isSameOriginApi(urlObj) {
    return Boolean(urlObj && urlObj.origin === window.location.origin && urlObj.pathname.startsWith("/api/"));
  }

  if (nativeFetch) {
    window.fetch = async function wrappedSessionGuardFetch(input, init) {
      const urlObj = getRequestUrl(input);
      const isApi = isSameOriginApi(urlObj);
      let res;
      try {
        res = await nativeFetch(input, init);
      } catch (err) {
        // Never treat aborted requests (rapid UI toggling / AbortController) as session errors
        throw err;
      }
      if (!isApi || redirecting) return res;

      const path = urlObj.pathname;
      if (path === "/api/logout" || path === "/api/logout-all") {
        sessionActive = false;
        currentUserRole = "";
        hideOfflineLock();
        return res;
      }

      if (res.ok && (path === "/api/login" || path === "/api/me" || path === "/api/hub")) {
        sessionActive = true;
        consecutiveNetFails = 0;
        hideOfflineLock();
        res
          .clone()
          .json()
          .then((d) => syncKnownRole(d?.user))
          .catch(() => {});
        return res;
      }

      if (res.status === 401) {
        try {
          const data = await res.clone().json();
          if (data?.force_logout === true) {
            forceRedirectToLogin("timeout");
          }
        } catch {
          // Ignore non-JSON 401 bodies
        }
      } else if (res.status === 403) {
        try {
          const data = await res.clone().json();
          if (data?.accountLocked === true && hasActiveSession() && !isCurrentUserAdmin()) {
            forceRedirectToLogin("account_locked");
          }
        } catch {
          // Ignore non-JSON 403 bodies
        }
      } else if (res.status === 429) {
        try {
          const data = await res.clone().json();
          if (data?.rate_limited === true && !isCurrentUserAdmin()) {
            showRateLimitToast("Too fast—please wait a moment");
          }
        } catch {
          // Ignore non-JSON 429 bodies
        }
      }
      return res;
    };
  }

  async function verifySessionNow({ force = false } = {}) {
    if (redirecting || !nativeFetch) return;
    const active = hasActiveSession();
    if (!active && !force) return;

    if (navigator.onLine === false) {
      if (active && !isCurrentUserAdmin()) showOfflineLock("WI-FI DISCONNECTED");
      return;
    }

    if (inFlightVerify) return inFlightVerify;
    inFlightVerify = (async () => {
      const controller = typeof AbortController === "function" ? new AbortController() : null;
      inFlightVerifyController = controller;
      const timerId = controller ? setTimeout(() => { try { controller.abort(); } catch {} }, 10000) : null;
      try {
        const res = await nativeFetch("/api/me", {
          method: "GET",
          credentials: "same-origin",
          cache: "no-store",
          signal: controller ? controller.signal : undefined
        });
        consecutiveNetFails = 0;

        if (res.status === 401) {
          let data = null;
          try {
            data = await res.json();
          } catch {
            data = null;
          }
          if (data?.force_logout === true) {
            forceRedirectToLogin("timeout");
          }
          return;
        }
        if (res.status === 403) {
          let data = null;
          try {
            data = await res.json();
          } catch {
            data = null;
          }
          if (data?.accountLocked === true && active && !isCurrentUserAdmin()) {
            forceRedirectToLogin("account_locked");
          }
          return;
        }
        if (res.ok) {
          sessionActive = true;
          hideOfflineLock();
          try {
            const data = await res.json();
            syncKnownRole(data?.user);
          } catch {
            // ignore
          }
        }
      } catch {
        consecutiveNetFails += 1;
        if (
          hasActiveSession() &&
          !isCurrentUserAdmin() &&
          (navigator.onLine === false || consecutiveNetFails >= 3)
        ) {
          showOfflineLock("NETWORK UNREACHABLE — RECONNECT WI-FI");
        }
      } finally {
        if (timerId !== null) clearTimeout(timerId);
        if (inFlightVerifyController === controller) {
          inFlightVerifyController = null;
        }
        inFlightVerify = null;
      }
    })();

    return inFlightVerify;
  }

  // Heartbeat every 5s while tab is visible and a session is active
  setInterval(() => {
    if (!redirecting && document.visibilityState === "visible" && hasActiveSession()) {
      void verifySessionNow();
    }
  }, 5000);

  // Re-check immediately on iPad wake / tab switch
  document.addEventListener("visibilitychange", () => {
    if (!redirecting && document.visibilityState === "visible" && hasActiveSession()) {
      void verifySessionNow({ force: true });
    }
  });

  // Re-check immediately on Safari Back-Forward Cache (bfcache) restore
  window.addEventListener("pageshow", (event) => {
    if (redirecting) return;
    if (event.persisted && inFlightVerifyController) {
      try {
        inFlightVerifyController.abort();
      } catch {}
      inFlightVerifyController = null;
      inFlightVerify = null;
    }
    if (isProtectedPage || isHubVisible()) {
      sessionActive = true;
    }
    if (isProtectedPage || hasActiveSession()) {
      void verifySessionNow({ force: Boolean(event.persisted || isProtectedPage) });
    }
  });

  window.addEventListener("focus", () => {
    if (!redirecting && hasActiveSession()) {
      void verifySessionNow();
    }
  });

  window.addEventListener("offline", () => {
    if (!redirecting && hasActiveSession()) {
      showOfflineLock("WI-FI DISCONNECTED");
    }
  });

  window.addEventListener("online", () => {
    if (!redirecting && hasActiveSession()) {
      if (overlayStatusEl) overlayStatusEl.textContent = "RECONNECTED — VERIFYING SESSION...";
      void verifySessionNow({ force: true });
    }
  });

  // Initial check on protected pages (telex, live, standalone games)
  if (isProtectedPage) {
    if (navigator.onLine === false) {
      showOfflineLock("WI-FI DISCONNECTED");
    } else {
      void verifySessionNow({ force: true });
    }
  }

  window.FunEngSessionGuard = {
    verifyNow: () => verifySessionNow({ force: true }),
    isLockedOffline: () => Boolean(overlayHost && overlayHost.classList.contains("visible"))
  };
})();
