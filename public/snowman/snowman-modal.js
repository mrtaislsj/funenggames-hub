// Build a Snowman Together - Lazy-Loaded Main Hub Modal Entry & Clean Lifecycle Manager
// Mounts directly inside #snowmanModal in public/index.html (zero snowman.html, zero /snowman route).
// Safe on older iPadOS 14/15/16 Safari:
// - Classic AbortController + setTimeout cleared in finally (safe on iPadOS 14/15/16 Safari)
// - Guarded window.visualViewport, AudioContext, document.hidden
// - Polls every 4s ONLY while modal is open and !document.hidden
// - Cleanly halts RAF, polling, and Web Audio immediately on Close, Escape, or live-watchdog redirect.
// Strictly ZERO emojis and ZERO SVG.

import { SnowmanAudioEngine } from "./audio/sm-audio-engine.js";
import { SnowmanPixelEngine } from "./engine/sm-pixel-engine.js";
import { SnowmanUiController } from "./ui/sm-ui-controller.js";

const POLL_INTERVAL_MS = 4000;

let _activeModalInstance = null;

function safeFetchJson(url, options = {}, timeoutMs = 12000) {
  const controller = typeof AbortController === "function" ? new AbortController() : null;
  const timerId = controller ? setTimeout(() => controller.abort(), timeoutMs) : null;

  const fetchOpts = {
    credentials: "same-origin",
    cache: "no-store",
    ...options
  };
  if (controller) {
    fetchOpts.signal = controller.signal;
  }

  return fetch(url, fetchOpts)
    .then(async (res) => {
      let data = null;
      try {
        data = await res.json();
      } catch {
        data = null;
      }
      return { ok: Boolean(res && res.ok), status: res ? res.status : 0, data, controller };
    })
    .finally(() => {
      if (timerId !== null) clearTimeout(timerId);
    });
}

class SnowmanModalSession {
  constructor(backdropEl, { onCoinsChanged, onClosed } = {}) {
    this.backdropEl = backdropEl;
    this.onCoinsChanged = onCoinsChanged || null;
    this.onClosed = onClosed || null;

    this.isOpen = false;
    this.selectedClass = "";
    this.pollTimer = null;
    this.pollInFlight = false;
    this.prevBodyOverflow = "";

    this.audio = new SnowmanAudioEngine();
    this.ui = null;
    this.engine = null;

    this._onKeyDown = this._handleKeyDown.bind(this);
    this._onResize = this._handleResize.bind(this);
    this._onVisibilityChange = this._handleVisibilityChange.bind(this);
    this._onBackdropClick = this._handleBackdropClick.bind(this);
    this._onWatchdogInterrupt = this._handleWatchdogInterrupt.bind(this);
  }

  open({ initialClass = "" } = {}) {
    if (this.isOpen) return;
    this.isOpen = true;
    this.selectedClass = String(initialClass || "");

    this.prevBodyOverflow = document.body ? document.body.style.overflow : "";
    if (document.body) {
      document.body.style.overflow = "hidden";
    }

    this.backdropEl.classList.remove("hidden");

    this.ui = new SnowmanUiController(this.backdropEl, {
      audio: this.audio,
      onAdmit: () => this._handleAdmit(),
      onContribute: (payload) => this._handleContribute(payload),
      onNewRound: (theme) => this._handleNewRound(theme),
      onSwitchClass: (cls) => {
        this.selectedClass = cls;
        void this._fetchState({ preserveActiveAction: false });
      },
      onClose: () => this.close()
    });

    this.engine = new SnowmanPixelEngine(this.ui.getDioramaCanvas(), {
      onAnchorsUpdated: (anchors) => {
        if (this.isOpen && this.ui) {
          this.ui.updateOverheadNameplates(anchors);
        }
      }
    });

    this._syncViewportSizing();
    this.engine.start();
    this._syncRafId = requestAnimationFrame(() => {
      this._syncRafId = null;
      if (this.isOpen) this._syncViewportSizing();
    });
    this.audio.unlockOnGesture();
    this.audio.startAmbientCrackle();

    this.backdropEl.addEventListener("pointerdown", this._onBackdropClick);
    window.addEventListener("keydown", this._onKeyDown);
    window.addEventListener("resize", this._onResize);
    if (typeof window !== "undefined" && window.visualViewport) {
      window.visualViewport.addEventListener("resize", this._onResize);
      window.visualViewport.addEventListener("scroll", this._onResize);
    }
    document.addEventListener("visibilitychange", this._onVisibilityChange);
    window.addEventListener("live:status", this._onWatchdogInterrupt);
    window.addEventListener("pinboard:status", this._onWatchdogInterrupt);
    window.addEventListener("pagehide", this._onWatchdogInterrupt);

    void this._fetchState({ preserveActiveAction: false });
    this._startPolling();
  }

  close() {
    if (!this.isOpen) return;
    this.isOpen = false;

    this._stopPolling();
    if (this._syncRafId) {
      cancelAnimationFrame(this._syncRafId);
      this._syncRafId = null;
    }

    this.backdropEl.removeEventListener("pointerdown", this._onBackdropClick);
    window.removeEventListener("keydown", this._onKeyDown);
    window.removeEventListener("resize", this._onResize);
    if (typeof window !== "undefined" && window.visualViewport) {
      window.visualViewport.removeEventListener("resize", this._onResize);
      window.visualViewport.removeEventListener("scroll", this._onResize);
    }
    document.removeEventListener("visibilitychange", this._onVisibilityChange);
    window.removeEventListener("live:status", this._onWatchdogInterrupt);
    window.removeEventListener("pinboard:status", this._onWatchdogInterrupt);
    window.removeEventListener("pagehide", this._onWatchdogInterrupt);

    if (this.engine) {
      this.engine.dispose();
      this.engine = null;
    }
    if (this.ui) {
      this.ui.dispose();
      this.ui = null;
    }
    if (this.audio) {
      this.audio.stopAndSuspend();
    }

    this.backdropEl.classList.add("hidden");
    this.backdropEl.textContent = "";

    if (document.body) {
      document.body.style.overflow = this.prevBodyOverflow || "";
    }

    if (_activeModalInstance === this) {
      _activeModalInstance = null;
    }
    if (this.onClosed) {
      this.onClosed();
    }
  }

  _startPolling() {
    this._stopPolling();
    this.pollTimer = setInterval(() => {
      if (!this.isOpen) return;
      if (typeof document !== "undefined" && document.hidden) return;
      void this._fetchState({ preserveActiveAction: true });
    }, POLL_INTERVAL_MS);
  }

  _stopPolling() {
    if (this.pollTimer !== null) {
      clearInterval(this.pollTimer);
      this.pollTimer = null;
    }
  }

  _handleKeyDown(e) {
    if (!this.isOpen) return;
    if (e.key === "Escape") {
      e.preventDefault();
      e.stopPropagation();
      this.close();
    }
  }

  _handleBackdropClick(e) {
    if (e.target === this.backdropEl) {
      this.close();
    }
  }

  _handleResize() {
    if (!this.isOpen) return;
    this._syncViewportSizing();
  }

  _handleVisibilityChange() {
    if (!this.isOpen) return;
    if (!document.hidden) {
      void this._fetchState({ preserveActiveAction: true });
    }
  }

  _handleWatchdogInterrupt(e) {
    if (!this.isOpen) return;
    if (e?.type === "pagehide") {
      this.close();
      return;
    }
    const detail = e?.detail;
    if (e?.type === "live:status" && detail?.role === "student" && detail?.active && detail?.room?.pin) {
      this.close();
      return;
    }
    if (e?.type === "pinboard:status" && detail?.active && detail?.session?.board_id) {
      const role = String(window.__arcadeUser?.role || "").toLowerCase();
      if (role !== "admin") {
        this.close();
      }
    }
  }

  _syncViewportSizing() {
    if (!this.backdropEl || !this.ui || !this.engine) return;
    if (typeof window !== "undefined" && window.visualViewport) {
      const vv = window.visualViewport;
      this.backdropEl.style.height = `${Math.round(vv.height)}px`;
      this.backdropEl.style.top = `${Math.round(vv.offsetTop)}px`;
    } else {
      this.backdropEl.style.height = "";
      this.backdropEl.style.top = "";
    }
    const rect = this.ui.getDioramaRect();
    this.engine.setAspectProfile(rect.width || 640, rect.height || 360);
  }

  _applyServerPayload(data, { preserveActiveAction = true } = {}) {
    if (!this.isOpen || !data || !data.board) return;
    if (data.className) {
      this.selectedClass = data.className;
    }
    if (typeof data.user?.coins === "number" && this.onCoinsChanged) {
      this.onCoinsChanged(data.user.coins);
    }
    this.ui?.applySnapshot(data, { preserveActiveAction });
    this.engine?.syncState({
      stageIndex: data.board.stageIndex,
      theme: data.board.theme,
      isCompleted: data.board.isCompleted,
      activeBuilders: data.activeBuilders || []
    });
  }

  async _fetchState({ preserveActiveAction = true } = {}) {
    if (!this.isOpen || this.pollInFlight) return;
    this.pollInFlight = true;
    try {
      const qs = this.selectedClass ? `?class=${encodeURIComponent(this.selectedClass)}` : "";
      const res = await safeFetchJson(`/api/snowman/state${qs}`, { method: "GET" });
      if (!this.isOpen) return;
      if (res.ok && res.data?.ok) {
        this._applyServerPayload(res.data, { preserveActiveAction });
      } else if (res.data?.error && !preserveActiveAction) {
        this.ui?.showError(res.data.error);
      }
    } catch {
      // Transient offline errors handled by session-guard.js
    } finally {
      this.pollInFlight = false;
    }
  }

  async _handleAdmit() {
    if (!this.isOpen) return false;
    try {
      const res = await safeFetchJson("/api/snowman/admit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ className: this.selectedClass })
      });
      if (!this.isOpen) return false;
      if (res.ok && res.data?.ok) {
        this._applyServerPayload(res.data, { preserveActiveAction: true });
        return true;
      }
      this.ui?.showError(res.data?.error || "Could not stamp Builder Pass. Please check your Coins.");
      return false;
    } catch {
      this.ui?.showError("Network connection interrupted while stamping your Builder Pass.");
      return false;
    }
  }

  async _handleContribute(payload) {
    if (!this.isOpen) return false;
    try {
      const res = await safeFetchJson("/api/snowman/contribute", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          className: this.selectedClass,
          ...payload
        })
      });
      if (!this.isOpen) return false;
      if (res.ok && res.data?.ok) {
        const contrib = res.data.contribution || {};
        this._applyServerPayload(res.data, { preserveActiveAction: false });
        this.engine?.triggerContributionVisual({
          loginId: res.data.user?.loginId,
          coopSync: Boolean(contrib.coopSync),
          stageAdvanced: Boolean(contrib.stageAdvanced),
          triggeredFinale: Boolean(contrib.triggeredFinale)
        });

        if (contrib.triggeredFinale) {
          this.audio?.playFireworkFanfare();
          this.ui?.showCoopBanner("GRAND STARLIGHT AWAKENING! 100% COMPLETE!", 5200);
        } else if (contrib.coopSync) {
          this.audio?.playCoopSync();
          this.ui?.showCoopBanner(
            `CO-OP SYNC WITH ${contrib.coopPartnerLabel || "CLASSMATE"}! +50% SNOW PACK (+${contrib.pointsAdded} PTS)`
          );
        } else if (contrib.stageAdvanced) {
          this.audio?.playStageUnlock();
          this.ui?.showCoopBanner(`STAGE ${contrib.newStage} UNLOCKED! +${contrib.pointsAdded} SNOW PTS`);
        } else {
          this.audio?.playSnowballSplat();
          this.ui?.showCoopBanner(
            `+${contrib.pointsAdded} SNOW PTS · +${contrib.coinsKickback || 1} COIN${
              (contrib.coinsKickback || 1) > 1 ? "S" : ""
            }`,
            2400
          );
        }
        return true;
      }
      this.ui?.showError(res.data?.error || "Could not submit Snowman action.");
      return false;
    } catch {
      this.ui?.showError("Network connection interrupted while packing snow.");
      return false;
    }
  }

  async _handleNewRound(theme) {
    if (!this.isOpen) return false;
    try {
      const res = await safeFetchJson("/api/snowman/new-round", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ className: this.selectedClass, theme })
      });
      if (!this.isOpen) return false;
      if (res.ok && res.data?.ok) {
        this.audio?.playStageUnlock();
        this._applyServerPayload(res.data, { preserveActiveAction: false });
        return true;
      }
      this.ui?.showError(res.data?.error || "Could not start new snowman round.");
      return false;
    } catch {
      this.ui?.showError("Network error while starting new snowman round.");
      return false;
    }
  }
}

export function openSnowmanModal({ backdropEl, onCoinsChanged, onClosed, initialClass = "" } = {}) {
  const el = backdropEl || document.getElementById("snowmanModal");
  if (!el) return null;
  if (_activeModalInstance && _activeModalInstance.isOpen) {
    return _activeModalInstance;
  }
  _activeModalInstance = new SnowmanModalSession(el, { onCoinsChanged, onClosed });
  _activeModalInstance.open({ initialClass });
  return _activeModalInstance;
}

export function closeSnowmanModal() {
  if (_activeModalInstance) {
    _activeModalInstance.close();
  }
}

if (typeof window !== "undefined") {
  window.__funengCloseSnowmanModal = closeSnowmanModal;
}
