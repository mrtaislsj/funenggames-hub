// Site-Wide Live & Pinboard Session Watchdog, Force-Redirect Banner & Hub Status Broadcaster
// Included across index.html (Hub), pinboard.html, greenhouse.html, telex.html, live.html & standalone games.
// Strictly ZERO Unicode emojis and ZERO SVG elements anywhere in this file.

(function () {
  if (window.__liveWatchdogMounted) return;
  window.__liveWatchdogMounted = true;

  var POLL_MS = 3000;
  var pollTimer = null;
  var redirecting = false;
  var inFlight = false;
  var inFlightController = null;

  function isAdminUser() {
    var u = window.__arcadeUser;
    if (u && String(u.role || "").trim().toLowerCase() === "admin") {
      return true;
    }
    if (window.__liveActiveState && String(window.__liveActiveState.role || "").trim().toLowerCase() === "admin") {
      return true;
    }
    try {
      var cached = sessionStorage.getItem("funeng_telex_user");
      if (cached) {
        var parsed = JSON.parse(cached);
        if (parsed && String(parsed.role || "").trim().toLowerCase() === "admin") {
          return true;
        }
      }
    } catch (_) {}
    return false;
  }

  function stopWatchdog() {
    if (pollTimer) {
      clearInterval(pollTimer);
      pollTimer = null;
    }
    var oldBanner = document.getElementById("liveForceRedirectBanner");
    if (oldBanner) oldBanner.remove();
  }

  function draw32BitBroadcastCanvas() {
    var cvs = document.createElement("canvas");
    var scale = 5;
    cvs.width = 12 * scale;
    cvs.height = 12 * scale;
    cvs.style.imageRendering = "pixelated";
    var ctx = cvs.getContext("2d");
    ctx.imageSmoothingEnabled = false;
    var pal = {
      K: "#080d1a",
      C: "#22d3ee",
      R: "#ef4444",
      S: "#e2e8f0",
      Y: "#facc15"
    };
    var grid = [
      "..CC....CC..",
      ".C..C..C..C.",
      "C.CC.KK.CC.C",
      "C.C.KRRK.C.C",
      "C.C.KRRK.C.C",
      "..C..KK..C..",
      ".....KK.....",
      "....KYYK....",
      "....KSSK....",
      "...KSSSSK...",
      "..KKKKKKKK..",
      "............"
    ];
    for (var y = 0; y < grid.length; y += 1) {
      var row = grid[y];
      for (var x = 0; x < row.length; x += 1) {
        var hex = pal[row.charAt(x)];
        if (hex) {
          ctx.fillStyle = hex;
          ctx.fillRect(x * scale, y * scale, scale, scale);
        }
      }
    }
    return cvs;
  }

  function drawProceduralPinboardCanvas() {
    var cvs = document.createElement("canvas");
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    var size = 64;
    cvs.width = size * dpr;
    cvs.height = size * dpr;
    cvs.style.width = size + "px";
    cvs.style.height = size + "px";
    var ctx = cvs.getContext("2d");
    ctx.scale(dpr, dpr);

    function traceRoundedRect(c, x, y, w, h, r) {
      if (typeof c.roundRect === "function") {
        c.roundRect(x, y, w, h, r);
        return;
      }
      var rad = Math.min(r, w / 2, h / 2);
      c.moveTo(x + rad, y);
      c.lineTo(x + w - rad, y);
      c.quadraticCurveTo(x + w, y, x + w, y + rad);
      c.lineTo(x + w, y + h - rad);
      c.quadraticCurveTo(x + w, y + h, x + w - rad, y + h);
      c.lineTo(x + rad, y + h);
      c.quadraticCurveTo(x, y + h, x, y + h - rad);
      c.lineTo(x, y + rad);
      c.quadraticCurveTo(x, y, x + rad, y);
      c.closePath();
    }

    // Cork & oak frame
    ctx.fillStyle = "#7c4a1e";
    ctx.beginPath();
    traceRoundedRect(ctx, 6, 8, 52, 48, 8);
    ctx.fill();
    ctx.fillStyle = "#b87a3d";
    ctx.beginPath();
    traceRoundedRect(ctx, 10, 12, 44, 40, 5);
    ctx.fill();

    // Canary sticky note
    ctx.save();
    ctx.translate(32, 33);
    ctx.rotate(-0.08);
    ctx.fillStyle = "rgba(0,0,0,0.28)";
    ctx.fillRect(-13, -11, 28, 26);
    ctx.fillStyle = "#fef08a";
    ctx.fillRect(-14, -13, 28, 26);
    ctx.fillStyle = "#ca8a04";
    ctx.fillRect(-9, -4, 18, 2.2);
    ctx.fillRect(-9, 2, 13, 2.2);
    ctx.restore();

    // 3D Ruby Push-Pin
    var grad = ctx.createRadialGradient(30, 17, 1, 32, 19, 7);
    grad.addColorStop(0, "#fecaca");
    grad.addColorStop(0.4, "#ef4444");
    grad.addColorStop(1, "#991b1b");
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(32, 19, 6.5, 0, Math.PI * 2);
    ctx.fill();

    return cvs;
  }

  function showPinboardRedirectBannerAndGo(boardId, boardTitle) {
    if (redirecting) return;
    redirecting = true;

    if (typeof window.__funengCloseSnowmanModal === "function") {
      try {
        window.__funengCloseSnowmanModal();
      } catch (_) {}
    }

    if (document.pointerLockElement && typeof document.exitPointerLock === "function") {
      try {
        document.exitPointerLock();
      } catch (_) {}
    }

    var overlay = document.createElement("div");
    overlay.id = "liveForceRedirectBanner";
    overlay.setAttribute("role", "alert");
    overlay.style.position = "fixed";
    overlay.style.inset = "0";
    overlay.style.zIndex = "2147483646";
    overlay.style.background = "radial-gradient(circle at center, #1e293b 0%, #050816 100%)";
    overlay.style.border = "6px solid #f59e0b";
    overlay.style.display = "flex";
    overlay.style.flexDirection = "column";
    overlay.style.alignItems = "center";
    overlay.style.justifyContent = "center";
    overlay.style.gap = "16px";
    overlay.style.padding = "24px";
    overlay.style.textAlign = "center";
    overlay.style.color = "#ffffff";
    overlay.style.fontFamily = "'Press Start 2P', 'Orbitron', Consolas, monospace";

    overlay.appendChild(drawProceduralPinboardCanvas());

    var title = document.createElement("div");
    title.style.fontSize = "clamp(15px, 2.5vw, 22px)";
    title.style.fontWeight = "900";
    title.style.lineHeight = "1.65";
    title.style.color = "#fde68a";
    title.style.maxWidth = "760px";
    title.textContent = "TEACHER STARTED CLASS PINBOARD — OPENING PINBOARD...";
    overlay.appendChild(title);

    var sub = document.createElement("div");
    sub.style.fontSize = "13px";
    sub.style.fontWeight = "800";
    sub.style.color = "#bae6fd";
    sub.style.fontFamily = "system-ui, -apple-system, sans-serif";
    sub.textContent = boardTitle ? String(boardTitle) : "Collaborative Class Pinboard";
    overlay.appendChild(sub);

    if (document.body) {
      document.body.appendChild(overlay);
    }

    var targetUrl = "/pinboard?boardId=" + encodeURIComponent(String(boardId));
    setTimeout(function () {
      window.location.href = targetUrl;
    }, 280);
  }

  function isAlreadyOnPinboard(boardId) {
    var path = window.location.pathname || "";
    if (path !== "/pinboard" && path !== "/pinboard.html" && path !== "/pinboard/") return false;
    var curId = new URLSearchParams(window.location.search).get("boardId") || "";
    if (!curId) return true;
    return curId.trim() === String(boardId).trim();
  }

  function showForceRedirectBannerAndGo(pin, roomTitle) {
    if (redirecting) return;
    redirecting = true;

    if (typeof window.__funengCloseSnowmanModal === "function") {
      try {
        window.__funengCloseSnowmanModal();
      } catch (_) {}
    }

    if (document.pointerLockElement && typeof document.exitPointerLock === "function") {
      try {
        document.exitPointerLock();
      } catch (_) {}
    }

    var overlay = document.createElement("div");
    overlay.id = "liveForceRedirectBanner";
    overlay.setAttribute("role", "alert");
    overlay.style.position = "fixed";
    overlay.style.inset = "0";
    overlay.style.zIndex = "2147483646";
    overlay.style.background = "radial-gradient(circle at center, #2d0a16 0%, #050816 100%)";
    overlay.style.border = "6px solid #ef4444";
    overlay.style.display = "flex";
    overlay.style.flexDirection = "column";
    overlay.style.alignItems = "center";
    overlay.style.justifyContent = "center";
    overlay.style.gap = "16px";
    overlay.style.padding = "24px";
    overlay.style.textAlign = "center";
    overlay.style.color = "#ffffff";
    overlay.style.fontFamily = "'Press Start 2P', 'Orbitron', Consolas, monospace";

    overlay.appendChild(draw32BitBroadcastCanvas());

    var title = document.createElement("div");
    title.style.fontSize = "clamp(15px, 2.5vw, 22px)";
    title.style.fontWeight = "900";
    title.style.lineHeight = "1.65";
    title.style.color = "#fef08a";
    title.style.maxWidth = "760px";
    title.textContent = "TEACHER STARTED A LIVE SESSION — ENTERING LIVE ROOM...";
    overlay.appendChild(title);

    var sub = document.createElement("div");
    sub.style.fontSize = "13px";
    sub.style.fontWeight = "800";
    sub.style.color = "#fca5a5";
    sub.style.fontFamily = "system-ui, -apple-system, sans-serif";
    sub.textContent = (roomTitle ? roomTitle + " | " : "") + "ROOM PIN " + pin;
    overlay.appendChild(sub);

    if (document.body) {
      document.body.appendChild(overlay);
    }

    var targetUrl = "/live.html?pin=" + encodeURIComponent(pin);
    setTimeout(function () {
      window.location.href = targetUrl;
    }, 320);
  }

  function isAlreadyInRoom(pin) {
    var path = window.location.pathname || "";
    if (path !== "/live.html" && path !== "/live") return false;
    var curPin = new URLSearchParams(window.location.search).get("pin") || "";
    return curPin.trim() === String(pin).trim();
  }

  function isWaitingAtRootLogin() {
    var path = String(window.location.pathname || "/");
    if (path !== "/" && path !== "/index.html") return false;
    if (window.__arcadeUser) return false;
    var hubEl = document.getElementById("hubView");
    if (hubEl && !hubEl.classList.contains("hidden")) return false;
    return true;
  }

  async function checkActiveLiveSession() {
    if (isAdminUser()) {
      stopWatchdog();
      return;
    }
    if (isWaitingAtRootLogin()) return;
    if (inFlight || redirecting) return;
    if (document.hidden) return;
    inFlight = true;
    var controller = typeof AbortController === "function" ? new AbortController() : null;
    inFlightController = controller;
    var timerId = controller ? setTimeout(function () { try { controller.abort(); } catch (_) {} }, 8000) : null;
    try {
      var clsHint = (window.__arcadeUser && window.__arcadeUser.class) || "";
      var qs = clsHint ? "?class=" + encodeURIComponent(clsHint) : "";
      var res = await fetch("/api/live/active" + qs, {
        credentials: "same-origin",
        cache: "no-store",
        signal: controller ? controller.signal : undefined
      });
      if (!res.ok) return;
      var data = await res.json();
      if (!data || data.ok === false) return;

      if (String(data.role || "").trim().toLowerCase() === "admin" || isAdminUser()) {
        window.__liveActiveState = data;
        stopWatchdog();
        return;
      }

      window.__liveActiveState = data;
      window.dispatchEvent(new CustomEvent("live:status", { detail: data }));
      window.dispatchEvent(new CustomEvent("mp:status", { detail: data.mp_open || { open: false, count: 0, titles: [] } }));
      window.dispatchEvent(
        new CustomEvent("pinboard:status", {
          detail: data.pinboard_session || { active: false, session: null }
        })
      );

      if (!data.authenticated) return;

      if (data.role === "student" && data.active && data.room && data.room.pin) {
        var kickedPin = "";
        try {
          kickedPin = sessionStorage.getItem("live_kicked_pin") || "";
        } catch (_) {}
        if (kickedPin === String(data.room.pin)) {
          return;
        }
        if (!isAlreadyInRoom(data.room.pin)) {
          showForceRedirectBannerAndGo(data.room.pin, data.room.title || "");
        }
        return;
      }

      var pb = data.pinboard_session;
      if (data.role === "student" && pb && pb.active && pb.session && pb.session.board_id) {
        if (!isAlreadyOnPinboard(pb.session.board_id)) {
          showPinboardRedirectBannerAndGo(pb.session.board_id, pb.session.board_title || "");
        }
      }
    } catch (_) {
      // Ignore offline/network transients
    } finally {
      if (timerId !== null) clearTimeout(timerId);
      if (inFlightController === controller) inFlightController = null;
      inFlight = false;
    }
  }

  function startWatchdog() {
    if (isAdminUser()) {
      stopWatchdog();
      return;
    }
    checkActiveLiveSession();
    if (pollTimer) clearInterval(pollTimer);
    pollTimer = setInterval(function () {
      if (isAdminUser()) {
        stopWatchdog();
        return;
      }
      if (!document.hidden) {
        checkActiveLiveSession();
      }
    }, POLL_MS);
  }

  document.addEventListener("visibilitychange", function () {
    if (!document.hidden) {
      checkActiveLiveSession();
    }
  });

  window.addEventListener("pageshow", function (event) {
    redirecting = false;
    if (event && event.persisted && inFlightController) {
      try {
        inFlightController.abort();
      } catch (_) {}
      inFlightController = null;
      inFlight = false;
    }
    var oldBanner = document.getElementById("liveForceRedirectBanner");
    if (oldBanner) oldBanner.remove();
    checkActiveLiveSession();
  });

  window.__triggerLiveWatchdogCheck = checkActiveLiveSession;

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", startWatchdog);
  } else {
    startWatchdog();
  }
})();
