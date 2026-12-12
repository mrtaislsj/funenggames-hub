// Responsive Wordwall Arena modal controller & pixel-art canvas icons.
// Strictly zero Unicode emojis and zero SVG elements; all icons use <canvas> with imageSmoothingEnabled = false.

const WORDWALL_TIERS = [
  { id: "bronze", label: "Bronze", sub: "Completed / Practice", minSeconds: 45, coins: 10, bonds: 10 },
  { id: "silver", label: "Silver", sub: "Good Score", minSeconds: 50, coins: 15, bonds: 15 },
  { id: "gold", label: "Gold", sub: "Full Marks / Top Score", minSeconds: 60, coins: 25, bonds: 25 }
];

function drawPixelGrid(canvas, grid, palette) {
  if (!canvas) return;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  ctx.imageSmoothingEnabled = false;
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  const rows = grid.length;
  const cols = grid[0]?.length || 1;
  const scaleX = canvas.width / cols;
  const scaleY = canvas.height / rows;

  for (let y = 0; y < rows; y++) {
    const row = grid[y];
    for (let x = 0; x < cols; x++) {
      const ch = row[x];
      const color = palette[ch];
      if (!color) continue;
      ctx.fillStyle = color;
      ctx.fillRect(
        Math.floor(x * scaleX),
        Math.floor(y * scaleY),
        Math.ceil(scaleX),
        Math.ceil(scaleY)
      );
    }
  }
}

const WORDWALL_EMBLEM_GRID = [
  "................",
  ".bbbbbbbbbbbbbb.",
  ".bcccccbmmmmmmb.",
  ".bcCCCcbmMMMMmb.",
  ".bcCcccbmMmmMmb.",
  ".bcCcccbmMmmMmb.",
  ".bcccccbmmmmmmb.",
  ".bbbbbbbbbbbbbb.",
  ".bgggggbppppppb.",
  ".bgGGGgbpPPPPpb.",
  ".bgGgggbpPppPpb.",
  ".bgGgggbpPppPpb.",
  ".bgggggbppppppb.",
  ".bbbbbbbbbbbbbb.",
  "................",
  "................"
];

const WORDWALL_EMBLEM_PALETTE = {
  b: "#061126",
  c: "#0284c7",
  C: "#38bdf8",
  m: "#db2777",
  M: "#f472b6",
  g: "#d97706",
  G: "#fbbf24",
  p: "#059669",
  P: "#34d399"
};

const TIMER_GRID = [
  "......kkkk......",
  "......kWWk......",
  ".......kk.......",
  "....kkkkkkkk....",
  "...kDDDDDDDDk...",
  "..kDDWWWWWWDDk..",
  "..kDWWkkkWWWDk..",
  "..kDWWkWWkWWDk..",
  "..kDWWkWAAWWDk..",
  "..kDWWkAAWWWDk..",
  "..kDWWWWWWWWDk..",
  "..kDDWWWWWWDDk..",
  "...kDDDDDDDDk...",
  "....kkkkkkkk....",
  "................",
  "................"
];

const MEDAL_GRID = [
  "....rrrrrrrr....",
  "...rrRRRRRRrr...",
  "...rrRRwwRRrr...",
  "....rrRRRRrr....",
  ".....rrRRrr.....",
  "......kkkk......",
  "....kkmmmmkk....",
  "...kmmMMMMmmk...",
  "..kmMMHHHHMMmk..",
  "..kmMHHmmHHMmk..",
  "..kmMHMmmMHMmk..",
  "..kmMHHmmHHMmk..",
  "..kmMMHHHHMMmk..",
  "...kmmMMMMmmk...",
  "....kkmmmmkk....",
  "......kkkk......"
];

const STAR_TOAST_GRID = [
  ".......kk.......",
  "......kYYk......",
  "......kHYk......",
  ".....kHYYYk.....",
  ".kkkkHYYYYYkkkk.",
  "kYYYYYYYYYYYYYYk",
  ".kHYYYYYYYYYYYk.",
  "..kHYYYYYYYYYk..",
  "...kYYYYYYYYk...",
  "..kYYYYkkYYYYk..",
  "..kYYYk..kYYYk..",
  ".kYYYk....kYYYk.",
  ".kYYk......kYYk.",
  "..kk........kk..",
  "................",
  "................"
];

const INFO_TOAST_GRID = [
  "....kkkkkkkk....",
  "..kkCCCCCCCCkk..",
  ".kCCcCCCCCCcCCk.",
  ".kCCcCCCCCCcCCk.",
  "kCCCcCCwwCCcCCCk",
  "kCCCcCCwwCCcCCCk",
  "kCCCcCCCCCCcCCCk",
  "kCCCcCCwwCCcCCCk",
  "kCCCcCCwwCCcCCCk",
  "kCCCcCCwwCCcCCCk",
  "kCCCcCCwwCCcCCCk",
  ".kCCcCCCCCCcCCk.",
  ".kCCcCCCCCCcCCk.",
  "..kkCCCCCCCCkk..",
  "....kkkkkkkk....",
  "................"
];

const MEDAL_PALETTES = {
  bronze: {
    r: "#9a3412",
    R: "#ea580c",
    w: "#fed7aa",
    k: "#1e1b18",
    m: "#92400e",
    M: "#d97706",
    H: "#fdba74"
  },
  silver: {
    r: "#1d4ed8",
    R: "#3b82f6",
    w: "#dbeafe",
    k: "#111827",
    m: "#64748b",
    M: "#cbd5e1",
    H: "#f8fafc"
  },
  gold: {
    r: "#991b1b",
    R: "#ef4444",
    w: "#fef08a",
    k: "#1c1917",
    m: "#b45309",
    M: "#f59e0b",
    H: "#fef08a"
  },
  locked: {
    r: "#1e293b",
    R: "#334155",
    w: "#475569",
    k: "#0f172a",
    m: "#334155",
    M: "#475569",
    H: "#64748b"
  }
};

export function createWordwallCardIconCanvas() {
  const canvas = document.createElement("canvas");
  canvas.width = 16;
  canvas.height = 16;
  canvas.className = "ww-pixel-canvas ww-card-icon-canvas";
  canvas.setAttribute("aria-hidden", "true");
  drawPixelGrid(canvas, WORDWALL_EMBLEM_GRID, WORDWALL_EMBLEM_PALETTE);
  return canvas;
}

function drawTimerIcon(canvas, paused) {
  drawPixelGrid(canvas, TIMER_GRID, {
    k: "#081226",
    W: paused ? "#94a3b8" : "#e0f2fe",
    D: paused ? "#475569" : "#0284c7",
    A: paused ? "#f59e0b" : "#22d3ee"
  });
}

function drawMedalIcon(canvas, tierId, unlocked) {
  const pal = unlocked ? MEDAL_PALETTES[tierId] || MEDAL_PALETTES.bronze : MEDAL_PALETTES.locked;
  drawPixelGrid(canvas, MEDAL_GRID, pal);
}

function drawToastIcon(canvas, kind) {
  if (kind === "error") {
    drawPixelGrid(canvas, INFO_TOAST_GRID, {
      k: "#2b0912",
      C: "#ef4444",
      c: "#b91c1c",
      w: "#fff1f2"
    });
    return;
  }
  if (kind === "info") {
    drawPixelGrid(canvas, INFO_TOAST_GRID, {
      k: "#071a2b",
      C: "#38bdf8",
      c: "#0284c7",
      w: "#f0f9ff"
    });
    return;
  }
  drawPixelGrid(canvas, STAR_TOAST_GRID, {
    k: "#291804",
    Y: "#fbbf24",
    H: "#fef9c3"
  });
}

function formatClock(totalSeconds) {
  const s = Math.max(0, Math.floor(totalSeconds));
  const mins = Math.floor(s / 60);
  const secs = s % 60;
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

export function createWordwallController({ getUser, onClaimSuccess, playSound }) {
  const modal = document.getElementById("wordwallModal");
  const titleEl = document.getElementById("wordwallModalTitle");
  const subEl = document.getElementById("wordwallModalSub");
  const headCanvas = document.getElementById("wordwallHeadCanvas");
  const timerPill = document.getElementById("wordwallTimerPill");
  const timerCanvas = document.getElementById("wordwallTimerCanvas");
  const timerLabel = document.getElementById("wordwallTimerLabel");
  const timerValue = document.getElementById("wordwallTimerValue");
  const closeBtn = document.getElementById("wordwallModalCloseBtn");
  const iframe = document.getElementById("wordwallIframe");
  const statusEl = document.getElementById("wordwallRewardStatus");
  const countdownPill = document.getElementById("wordwallCountdownPill");
  const progressFill = document.getElementById("wordwallProgressFill");
  const tierGrid = document.getElementById("wordwallTierGrid");
  const claimedBanner = document.getElementById("wordwallClaimedBanner");
  const toastEl = document.getElementById("wordwallToast");
  const toastCanvas = document.getElementById("wordwallToastCanvas");
  const toastText = document.getElementById("wordwallToastText");

  const session = {
    open: false,
    game: null,
    activeSeconds: 0,
    claimedToday: false,
    claiming: false,
    intervalId: null,
    toastTimerId: null
  };

  if (headCanvas) {
    drawPixelGrid(headCanvas, WORDWALL_EMBLEM_GRID, WORDWALL_EMBLEM_PALETTE);
  }

  function showToast(message, kind = "success") {
    if (!toastEl || !toastText) return;
    toastText.textContent = message;
    toastEl.classList.remove("hidden", "ww-toast-success", "ww-toast-info", "ww-toast-error");
    toastEl.classList.add(
      kind === "error" ? "ww-toast-error" : kind === "info" ? "ww-toast-info" : "ww-toast-success"
    );
    drawToastIcon(toastCanvas, kind);
    clearTimeout(session.toastTimerId);
    session.toastTimerId = setTimeout(() => {
      toastEl.classList.add("hidden");
    }, 5500);
  }

  function hideToast() {
    clearTimeout(session.toastTimerId);
    toastEl?.classList.add("hidden");
  }

  function renderTimerUi() {
    const paused = Boolean(document.hidden);
    if (timerValue) timerValue.textContent = formatClock(session.activeSeconds);
    if (timerLabel) timerLabel.textContent = paused ? "PAUSED" : "ACTIVE";
    if (timerPill) timerPill.classList.toggle("is-paused", paused);
    drawTimerIcon(timerCanvas, paused);
  }

  function renderRewardBar() {
    renderTimerUi();

    const secs = session.activeSeconds;
    const pct = Math.min(100, Math.round((secs / 60) * 100));
    if (progressFill) {
      progressFill.style.width = `${secs < 45 ? Math.round((secs / 45) * 100) : pct}%`;
      progressFill.classList.toggle("is-unlocked", secs >= 45 || session.claimedToday);
    }

    if (session.claimedToday) {
      if (statusEl) statusEl.textContent = "Daily reward already claimed for this game today.";
      if (countdownPill) {
        countdownPill.textContent = "CLAIMED TODAY";
        countdownPill.classList.add("is-ready");
      }
      tierGrid?.classList.add("hidden");
      claimedBanner?.classList.remove("hidden");
      return;
    }

    claimedBanner?.classList.add("hidden");

    if (secs < 45) {
      const remaining = Math.max(1, 45 - secs);
      if (statusEl) statusEl.textContent = "Play at least 45s to unlock rewards...";
      if (countdownPill) {
        countdownPill.textContent = `${remaining}s left`;
        countdownPill.classList.remove("is-ready");
      }
      tierGrid?.classList.add("hidden");
      return;
    }

    tierGrid?.classList.remove("hidden");
    if (secs >= 60) {
      if (statusEl) statusEl.textContent = "All reward tiers unlocked! Claim based on your Wordwall result:";
      if (countdownPill) {
        countdownPill.textContent = "GOLD READY";
        countdownPill.classList.add("is-ready");
      }
    } else if (secs >= 50) {
      if (statusEl) statusEl.textContent = "Bronze & Silver unlocked! Play to 60s for Gold:";
      if (countdownPill) {
        countdownPill.textContent = `Gold in ${60 - secs}s`;
        countdownPill.classList.add("is-ready");
      }
    } else {
      if (statusEl) statusEl.textContent = "Bronze unlocked! Play to 50s for Silver or 60s for Gold:";
      if (countdownPill) {
        countdownPill.textContent = `Silver in ${50 - secs}s`;
        countdownPill.classList.add("is-ready");
      }
    }

    WORDWALL_TIERS.forEach((tier) => {
      const btn = tierGrid?.querySelector(`[data-ww-tier="${tier.id}"]`);
      if (!btn) return;
      const unlocked = secs >= tier.minSeconds;
      btn.disabled = session.claiming || !unlocked;
      btn.classList.toggle("is-locked", !unlocked);
      btn.classList.toggle("is-unlocked", unlocked);

      const canvas = btn.querySelector("canvas");
      drawMedalIcon(canvas, tier.id, unlocked);

      const stateTag = btn.querySelector(".ww-tier-state");
      if (stateTag) {
        if (session.claiming) {
          stateTag.textContent = "Claiming...";
        } else if (unlocked) {
          stateTag.textContent = "CLAIM NOW";
        } else {
          stateTag.textContent = `Unlocks in ${tier.minSeconds - secs}s`;
        }
      }
    });
  }

  async function handleClaim(tierId) {
    if (!session.open || !session.game || session.claiming || session.claimedToday) return;
    const tier = WORDWALL_TIERS.find((t) => t.id === tierId);
    if (!tier) return;
    if (session.activeSeconds < tier.minSeconds) {
      playSound?.("error");
      showToast(`Play at least ${tier.minSeconds}s active time to claim ${tier.label} rewards.`, "error");
      return;
    }

    const user = getUser?.();
    if (!user?.login_id) {
      playSound?.("error");
      showToast("Please log in again before claiming rewards.", "error");
      return;
    }

    session.claiming = true;
    renderRewardBar();

    try {
      const res = await fetch("/api/wordwall/claim", {
        method: "POST",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          login_id: user.login_id,
          game_id: session.game.folder,
          tier: tier.id,
          active_seconds: session.activeSeconds
        })
      });
      const data = await res.json().catch(() => null);
      if (!res.ok || !data?.ok) {
        playSound?.("error");
        showToast(data?.error || "Could not claim reward. Please try again.", "error");
        return;
      }

      session.claimedToday = true;
      session.game.wordwallClaimedToday = true;

      if (data.alreadyClaimed) {
        playSound?.("click");
        showToast(data.message || "Practice complete! Daily reward already claimed today.", "info");
      } else {
        playSound?.("coin");
        showToast(
          data.message || `${tier.label} reward claimed! +${tier.coins} Coins and +${tier.bonds} DEFEND! Bonds.`,
          "success"
        );
      }

      onClaimSuccess?.(session.game, data);
    } catch {
      playSound?.("error");
      showToast("Network error while claiming reward. Please try again.", "error");
    } finally {
      session.claiming = false;
      renderRewardBar();
    }
  }

  function handleVisibilityChange() {
    if (!session.open) return;
    renderTimerUi();
  }

  function stopTimer() {
    if (session.intervalId !== null) {
      clearInterval(session.intervalId);
      session.intervalId = null;
    }
    document.removeEventListener("visibilitychange", handleVisibilityChange);
  }

  function startTimer() {
    stopTimer();
    document.addEventListener("visibilitychange", handleVisibilityChange);
    session.intervalId = setInterval(() => {
      if (!session.open) return;
      if (!document.hidden) {
        session.activeSeconds += 1;
        renderRewardBar();
      } else {
        renderTimerUi();
      }
    }, 1000);
  }

  function open(game) {
    if (!modal || !iframe || !game || !game.embedUrl) return;
    session.open = true;
    session.game = game;
    session.activeSeconds = 0;
    session.claimedToday = Boolean(game.wordwallClaimedToday);
    session.claiming = false;

    if (titleEl) titleEl.textContent = game.title || "Wordwall Arena";
    if (subEl) subEl.textContent = `${game.tag || "P.3"} Wordwall Arena - ${game.track || "Practice"}`;

    hideToast();
    iframe.src = game.embedUrl;
    modal.classList.remove("hidden");
    document.body.classList.add("ww-modal-open");

    renderRewardBar();
    startTimer();
  }

  function close() {
    if (!session.open) return;
    stopTimer();
    hideToast();
    session.open = false;
    session.game = null;
    session.claiming = false;
    if (iframe) iframe.src = "about:blank";
    modal?.classList.add("hidden");
    document.body.classList.remove("ww-modal-open");
  }

  function isOpen() {
    return session.open;
  }

  closeBtn?.addEventListener("click", () => {
    playSound?.("click");
    close();
  });

  modal?.addEventListener("click", (e) => {
    if (e.target === modal) {
      playSound?.("click");
      close();
    }
  });

  tierGrid?.addEventListener("click", (e) => {
    const btn = e.target.closest("[data-ww-tier]");
    if (!btn || btn.disabled) return;
    void handleClaim(btn.dataset.wwTier);
  });

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && session.open) {
      playSound?.("click");
      close();
    }
  });

  // Pre-render tier medal icons once on boot
  WORDWALL_TIERS.forEach((tier) => {
    const canvas = tierGrid?.querySelector(`[data-ww-tier="${tier.id}"] canvas`);
    drawMedalIcon(canvas, tier.id, false);
  });
  drawTimerIcon(timerCanvas, false);

  return { open, close, isOpen };
}
