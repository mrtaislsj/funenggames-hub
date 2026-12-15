// main.js - Chrono-Travel Agency Application Orchestrator
// Connects AgencyFSM, AgencyStore, 32-Bit Multi-Canvas Renderer, Audio & UI Views

import { DESK_SHIFTS } from "../data/itineraries_p3.js";
import { ChronoAudio } from "./audio/ChronoAudio.js";
import { AgencyFSM, STATES } from "./core/AgencyFSM.js";
import { AgencyStore, getConciergeRank } from "./core/AgencyStore.js";
import { ChronoBgCanvas } from "./render/ChronoBgCanvas.js";
import { createHudIcon, drawBrandCrest } from "./render/ChronoSpriteAtlas.js";
import { ChronoVfxEngine } from "./render/ChronoVfxEngine.js";
import { DeskStageCanvas } from "./render/DeskStageCanvas.js";
import { ItineraryPanel } from "./ui/ItineraryPanel.js";
import { LobbyView } from "./ui/LobbyView.js";
import { ShiftDebriefView } from "./ui/ShiftDebriefView.js";

const GRADE_ORDER = { "": 0, C: 1, B: 2, A: 3, S: 4 };

class ChronoTravelApp {
  constructor() {
    this.store = new AgencyStore();
    this.fsm = new AgencyFSM();
    this.audio = new ChronoAudio();

    // DOM mounts
    this.viewLobbyEl = document.getElementById("viewLobby");
    this.viewCounterEl = document.getElementById("viewCounter");
    this.viewDebriefEl = document.getElementById("viewDebrief");
    this.itineraryMountEl = document.getElementById("itineraryMount");
    this.stageFrameEl = document.getElementById("stageCanvasFrame");

    // HUD elements
    this.patienceFillEl = document.getElementById("patienceBarFill");
    this.hudPatienceTextEl = document.getElementById("hudPatienceText");
    this.hudComboPillEl = document.getElementById("hudComboPill");
    this.hudComboTextEl = document.getElementById("hudComboText");
    this.hudTipsTextEl = document.getElementById("hudTipsText");
    this.hudQueuePillEl = document.getElementById("hudQueuePill");
    this.hudRankTextEl = document.getElementById("hudRankText");
    this.hudCoinsTextEl = document.getElementById("hudCoinsText");
    this.stageDeskLabelEl = document.getElementById("stageDeskLabel");
    this.stageScoreLabelEl = document.getElementById("stageScoreLabel");
    this.cutInBannerEl = document.getElementById("cutInBanner");
    this.cutInHeadlineEl = document.getElementById("cutInHeadline");
    this.cutInSubEl = document.getElementById("cutInSub");
    this.toastEl = document.getElementById("conciergeToast");

    // 32-Bit Canvases
    this.bgCanvas = new ChronoBgCanvas(document.getElementById("chronoBgCanvas"));
    this.deskCanvas = new DeskStageCanvas(document.getElementById("deskStageCanvas"));
    this.vfx = new ChronoVfxEngine(document.getElementById("vfxOverlayCanvas"));

    // UI Views
    this.lobbyView = new LobbyView(this.viewLobbyEl, {
      onStartShift: (cfg) => this.startShift(cfg)
    });
    this.itineraryPanel = new ItineraryPanel(this.itineraryMountEl, {
      onSelectOption: (idx) => this.handleSelectOption(idx),
      onNextClient: () => this.handleNextClient()
    });
    this.debriefView = new ShiftDebriefView(this.viewDebriefEl, {
      onReplayShift: () => this.startShift({
        difficultyId: this.fsm.difficulty.id,
        filterId: this.fsm.filterId
      }),
      onRetryMissed: (missedList) => this.startShift({
        difficultyId: this.fsm.difficulty.id,
        filterId: "retry",
        customQueue: missedList
      }),
      onReturnLobby: () => this.showLobby()
    });

    this.lastFrameMs = performance.now();
    this.elapsedSec = 0;
    this.lastWarnSecond = -1;
    this.cutInTimer = null;
    this.toastTimer = null;
  }

  async init() {
    drawBrandCrest(document.getElementById("brandCrestCanvas"));
    this._mountHudIcons();

    const profile = await this.store.init();
    this._applyAccessibilityFromProfile(profile);
    this._bindHeaderControls();
    this._bindKeyboardShortcuts();

    window.addEventListener("resize", () => {
      this.bgCanvas.resize();
      this.vfx.resize();
    });

    this.showLobby();
    requestAnimationFrame((ts) => this._loop(ts));
  }

  _mountHudIcons() {
    const slots = [
      ["iconSlotPatience", "patience"],
      ["iconSlotCombo", "combo"],
      ["iconSlotTips", "tips"],
      ["iconSlotCoin", "coin"]
    ];
    for (const [id, kind] of slots) {
      const el = document.getElementById(id);
      const icon = createHudIcon(kind);
      if (el && icon) {
        el.innerHTML = "";
        el.appendChild(icon);
      }
    }
  }

  showLobby() {
    this.fsm.resetToLobby();
    document.body.setAttribute("data-urgency", "calm");
    this.viewLobbyEl.classList.remove("hidden");
    this.viewCounterEl.classList.add("hidden");
    this.viewDebriefEl.classList.add("hidden");
    this.lobbyView.render(this.store.profile);
    this._syncTopHud();
  }

  startShift({ difficultyId = "agent", filterId = "all", customQueue = null } = {}) {
    this.store.save({ preferredDifficulty: difficultyId });
    this.fsm.startShift({ difficultyId, filterId, customQueue });
    this.lastWarnSecond = -1;

    this.viewLobbyEl.classList.add("hidden");
    this.viewDebriefEl.classList.add("hidden");
    this.viewCounterEl.classList.remove("hidden");

    this._presentCurrentClient();
  }

  _presentCurrentClient() {
    const client = this.fsm.getCurrentClient();
    if (!client) return;
    this.lastWarnSecond = -1;

    this.audio.playClientArrive();
    this.deskCanvas.setClient(client, this.elapsedSec);
    this.itineraryPanel.render({
      client,
      outcome: null,
      index: this.fsm.currentIndex,
      total: this.fsm.queue.length,
      nextComboMult: this.fsm.getNextComboMultiplierIfCleared()
    });

    const deskMeta = DESK_SHIFTS.find((d) => d.id === client.deskId);
    if (this.stageDeskLabelEl) {
      this.stageDeskLabelEl.textContent = deskMeta ? deskMeta.title : "CHRONO COUNTER";
    }
    this._syncTopHud();
  }

  handleSelectOption(optionIndex) {
    if (this.fsm.state !== STATES.ACTIVE_CLIENT) return;
    const result = this.fsm.submitOption(optionIndex);
    if (!result.ok) return;
    this._presentOutcome(result);
  }

  _presentOutcome(result) {
    const client = this.fsm.getCurrentClient();
    const rect = this.stageFrameEl
      ? this.stageFrameEl.getBoundingClientRect()
      : { left: 320, top: 220, width: 600, height: 300 };
    const stampScreenX = rect.left + rect.width * 0.72;
    const stampScreenY = rect.top + rect.height * 0.5;

    this.deskCanvas.triggerStamp({
      status: result.stampStatus,
      tipEarned: result.tipEarned,
      filledAnswer: result.record.correctAnswer
    }, this.elapsedSec);

    if (result.correct) {
      this.audio.playStampCleared(result.comboMultiplier);
      this.vfx.spawnClearedBurst(stampScreenX, stampScreenY, result.tipEarned, result.comboMultiplier);
      this._triggerStageShake("stamp-slam-shake");
      this._showCutIn(
        "gold",
        `BOARDING PASS CLEARED // ${client.flightCode}`,
        `+${result.tipEarned}G DAILY TIP (${result.comboMultiplier}X COMBO)`
      );
    } else {
      this.audio.playStampParadox();
      const label = result.timedOut ? "PATIENCE EXPIRED" : "PARADOX HOLD";
      this.vfx.spawnParadoxGlitch(stampScreenX, stampScreenY, label, this.elapsedSec);
      this._triggerStageShake("paradox-glitch-shake");
      this._showCutIn(
        "crimson",
        result.timedOut ? "CLIENT LEFT COUNTER // PATIENCE 0.0S" : "TIMELINE PARADOX // PASS HELD",
        `CORRECT RULE: ${result.record.correctAnswer.toUpperCase()}`
      );
    }

    document.body.setAttribute("data-urgency", "calm");
    this.itineraryPanel.render({
      client,
      outcome: result.record,
      index: this.fsm.currentIndex,
      total: this.fsm.queue.length,
      nextComboMult: this.fsm.getNextComboMultiplierIfCleared()
    });
    this._syncTopHud();
  }

  handleNextClient() {
    if (this.fsm.state !== STATES.EXPLANATION_PAUSE) return;
    const step = this.fsm.nextClient();
    if (!step.ok) return;

    if (step.completed) {
      this._completeShift(step.report);
    } else {
      this._presentCurrentClient();
    }
  }

  async _completeShift(report) {
    this.audio.playShiftComplete(report.grade);
    document.body.setAttribute("data-urgency", "calm");
    this.viewCounterEl.classList.add("hidden");
    this.viewLobbyEl.classList.add("hidden");
    this.viewDebriefEl.classList.remove("hidden");

    this.debriefView.render(report, { state: "syncing" });

    // Update career persistence
    const prev = this.store.profile;
    const prevFilterGrade = prev.shiftGrades?.[report.filterId] || "";
    const bestFilterGrade = (GRADE_ORDER[report.grade] || 0) >= (GRADE_ORDER[prevFilterGrade] || 0)
      ? report.grade
      : prevFilterGrade;
    const bestOverallGrade = (GRADE_ORDER[report.grade] || 0) >= (GRADE_ORDER[prev.bestGrade] || 0)
      ? report.grade
      : prev.bestGrade;

    await this.store.save({
      xp: (prev.xp || 0) + report.xpEarned,
      shiftsCompleted: (prev.shiftsCompleted || 0) + 1,
      totalClientsCleared: (prev.totalClientsCleared || 0) + report.clearedCount,
      bestGrade: bestOverallGrade,
      bestScore: Math.max(prev.bestScore || 0, report.finalScore),
      bestTipCombo: Math.max(prev.bestTipCombo || 0, report.maxTipCombo),
      shiftGrades: { [report.filterId]: bestFilterGrade }
    });
    this._syncTopHud();

    // Sync Hub Coins
    const syncRes = await this.store.syncHubPoints(
      report.coinsEarned,
      `${report.filterId}-${report.difficultyId}`,
      report.finalScore
    );

    if (syncRes.synced) {
      const added = Number(syncRes.awarded ?? report.coinsEarned) || 0;
      await this.store.save({
        totalCoinsSynced: (this.store.profile.totalCoinsSynced || 0) + added
      });
      this._syncTopHud();
      this.debriefView.render(report, {
        state: "synced",
        awarded: added,
        totalPoints: syncRes.totalPoints
      });
      this._showToast(`+${added} HUB COINS SYNCED TO ACCOUNT`);
    } else {
      this.debriefView.render(report, { state: "offline" });
    }
  }

  _loop(nowMs) {
    const dtSec = Math.min(0.1, Math.max(0, (nowMs - this.lastFrameMs) / 1000));
    this.lastFrameMs = nowMs;
    this.elapsedSec += dtSec;

    if (this.fsm.state === STATES.ACTIVE_CLIENT) {
      const tickRes = this.fsm.tick(dtSec);
      if (tickRes.expired && tickRes.outcome) {
        this._presentOutcome(tickRes.outcome);
      } else if (tickRes.ticked) {
        const wholeSec = Math.ceil(this.fsm.patienceSec);
        if (wholeSec <= 5 && wholeSec > 0 && wholeSec !== this.lastWarnSecond) {
          this.lastWarnSecond = wholeSec;
          this.audio.playPatienceTick();
        }
        this._syncLivePatienceHud();
      }
    }

    const urgency = this.fsm.state === STATES.ACTIVE_CLIENT ? this.fsm.getUrgencyLevel() : "calm";
    const comboMult = this.fsm.getComboMultiplier();

    this.bgCanvas.setMood({
      urgency,
      comboTier: comboMult,
      reducedMotion: this.store.profile.reducedMotion
    });
    this.bgCanvas.render(this.elapsedSec);

    if (!this.viewCounterEl.classList.contains("hidden")) {
      this.deskCanvas.updateTelemetry({
        patienceSec: this.fsm.patienceSec,
        maxPatienceSec: this.fsm.maxPatienceSec,
        urgency,
        tipCombo: this.fsm.tipCombo,
        comboMultiplier: comboMult,
        dailyTips: this.fsm.dailyTips,
        reducedMotion: this.store.profile.reducedMotion
      });
      this.deskCanvas.render(this.elapsedSec);
    }

    this.vfx.render(dtSec, this.elapsedSec);
    requestAnimationFrame((ts) => this._loop(ts));
  }

  _syncLivePatienceHud() {
    const pct = this.fsm.maxPatienceSec > 0
      ? Math.max(0, Math.min(100, (this.fsm.patienceSec / this.fsm.maxPatienceSec) * 100))
      : 100;
    if (this.patienceFillEl) {
      this.patienceFillEl.style.width = `${pct.toFixed(1)}%`;
    }
    if (this.hudPatienceTextEl) {
      this.hudPatienceTextEl.textContent = `${this.fsm.patienceSec.toFixed(1)}S`;
    }
    const urgency = this.fsm.getUrgencyLevel();
    if (document.body.getAttribute("data-urgency") !== urgency) {
      document.body.setAttribute("data-urgency", urgency);
    }
  }

  _syncTopHud() {
    this._syncLivePatienceHud();
    const comboMult = this.fsm.getComboMultiplier();
    if (this.hudComboPillEl) {
      this.hudComboPillEl.setAttribute("data-combo", String(comboMult));
    }
    if (this.hudComboTextEl) {
      this.hudComboTextEl.textContent = `TIP COMBO: ${comboMult}X`;
    }
    if (this.hudTipsTextEl) {
      this.hudTipsTextEl.textContent = `TIPS: ${this.fsm.dailyTips}G`;
    }
    if (this.hudQueuePillEl) {
      if (this.fsm.state === STATES.LOBBY) {
        this.hudQueuePillEl.textContent = "LOBBY";
      } else if (this.fsm.state === STATES.SHIFT_COMPLETE) {
        this.hudQueuePillEl.textContent = "DEBRIEF";
      } else {
        this.hudQueuePillEl.textContent = `CLIENT ${this.fsm.currentIndex + 1}/${this.fsm.queue.length}`;
      }
    }
    if (this.stageScoreLabelEl) {
      this.stageScoreLabelEl.textContent = `SCORE: ${this.fsm.score} PTS`;
    }
    if (this.hudRankTextEl) {
      this.hudRankTextEl.textContent = getConciergeRank(this.store.profile.xp || 0);
    }
    if (this.hudCoinsTextEl) {
      this.hudCoinsTextEl.textContent = `${this.store.profile.totalCoinsSynced || 0} COINS`;
    }
  }

  _triggerStageShake(cls) {
    if (this.store.profile.reducedMotion || !this.stageFrameEl) return;
    this.stageFrameEl.classList.remove("stamp-slam-shake", "paradox-glitch-shake");
    void this.stageFrameEl.offsetWidth;
    this.stageFrameEl.classList.add(cls);
  }

  _showCutIn(theme, headline, sub) {
    if (!this.cutInBannerEl) return;
    this.cutInBannerEl.setAttribute("data-theme", theme);
    if (this.cutInHeadlineEl) this.cutInHeadlineEl.textContent = headline;
    if (this.cutInSubEl) this.cutInSubEl.textContent = sub;
    this.cutInBannerEl.classList.add("active");
    clearTimeout(this.cutInTimer);
    this.cutInTimer = setTimeout(() => {
      this.cutInBannerEl.classList.remove("active");
    }, 1500);
  }

  _showToast(msg) {
    if (!this.toastEl) return;
    this.toastEl.textContent = msg;
    this.toastEl.classList.remove("hidden");
    clearTimeout(this.toastTimer);
    this.toastTimer = setTimeout(() => {
      this.toastEl.classList.add("hidden");
    }, 2800);
  }

  _applyAccessibilityFromProfile(p) {
    const scale = Math.max(0.85, Math.min(1.25, Number(p.fontScale) || 1));
    document.documentElement.style.setProperty("--ui-scale", String(scale));
    document.body.classList.toggle("hyperlegible", !!p.hyperlegible);
    document.body.classList.toggle("high-contrast", !!p.highContrast);
    document.body.classList.toggle("reduced-motion", !!p.reducedMotion);

    this.audio.setMuted(!!p.muted);
    this.vfx.setReducedMotion(!!p.reducedMotion);

    const setPressed = (id, flag, textOn, textOff) => {
      const btn = document.getElementById(id);
      if (!btn) return;
      btn.setAttribute("aria-pressed", flag ? "true" : "false");
      if (textOn && textOff) btn.textContent = flag ? textOn : textOff;
    };
    setPressed("btnHyperlegible", !!p.hyperlegible);
    setPressed("btnHighContrast", !!p.highContrast);
    setPressed("btnReducedMotion", !!p.reducedMotion);
    setPressed("btnAudioMute", !!p.muted, "MUTED", "AUDIO ON");
  }

  _bindHeaderControls() {
    document.getElementById("btnLobbyNav")?.addEventListener("click", () => {
      this.showLobby();
    });

    document.getElementById("btnFontDown")?.addEventListener("click", async () => {
      const next = Math.max(0.85, Number(((this.store.profile.fontScale || 1) - 0.08).toFixed(2)));
      const p = await this.store.save({ fontScale: next });
      this._applyAccessibilityFromProfile(p);
    });

    document.getElementById("btnFontUp")?.addEventListener("click", async () => {
      const next = Math.min(1.25, Number(((this.store.profile.fontScale || 1) + 0.08).toFixed(2)));
      const p = await this.store.save({ fontScale: next });
      this._applyAccessibilityFromProfile(p);
    });

    document.getElementById("btnHyperlegible")?.addEventListener("click", async () => {
      const p = await this.store.save({ hyperlegible: !this.store.profile.hyperlegible });
      this._applyAccessibilityFromProfile(p);
    });

    document.getElementById("btnHighContrast")?.addEventListener("click", async () => {
      const p = await this.store.save({ highContrast: !this.store.profile.highContrast });
      this._applyAccessibilityFromProfile(p);
    });

    document.getElementById("btnReducedMotion")?.addEventListener("click", async () => {
      const p = await this.store.save({ reducedMotion: !this.store.profile.reducedMotion });
      this._applyAccessibilityFromProfile(p);
    });

    document.getElementById("btnAudioMute")?.addEventListener("click", async () => {
      const p = await this.store.save({ muted: !this.store.profile.muted });
      this._applyAccessibilityFromProfile(p);
    });
  }

  _bindKeyboardShortcuts() {
    window.addEventListener("keydown", (e) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const key = e.key.toLowerCase();

      if (this.fsm.state === STATES.ACTIVE_CLIENT) {
        const map = { a: 0, b: 1, c: 2, d: 3, "1": 0, "2": 1, "3": 2, "4": 3 };
        if (Object.prototype.hasOwnProperty.call(map, key)) {
          e.preventDefault();
          this.handleSelectOption(map[key]);
        }
      } else if (this.fsm.state === STATES.EXPLANATION_PAUSE) {
        if (key === "enter" || key === " ") {
          e.preventDefault();
          this.handleNextClient();
        }
      }
    });
  }
}

const app = new ChronoTravelApp();
app.init();
