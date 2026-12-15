// main.js - Starport Tower 9 Orchestrator (32-Bit Orbital ATC & Cargo Control Close-Reading RPG)
// Strict Zero-SVG, Zero-Emoji module

import { CLEVER_MOUSE_MISSION } from "../data/mission_clever_mouse.js";
import { TowerAudio } from "./audio/TowerAudio.js";
import { getPromotionRank } from "./core/PromotionMath.js";
import { STATES, TowerFSM } from "./core/TowerFSM.js";
import { TowerStore } from "./core/TowerStore.js";
import { ManifestReader } from "./render/ManifestReader.js";
import { OrbitalStageCanvas } from "./render/OrbitalStageCanvas.js";
import { RadarScopeCanvas } from "./render/RadarScopeCanvas.js";
import { drawPromotionStripes, drawTowerCrest, mountPixelIcon } from "./render/StarportSpriteAtlas.js";
import { VfxEngine } from "./render/VfxEngine.js";
import { CommsSwitchDeck } from "./ui/CommsSwitchDeck.js";
import { FlightAuditDossier } from "./ui/FlightAuditDossier.js";
import { TowerHubBay } from "./ui/TowerHubBay.js";
import { TowerToolBar } from "./ui/TowerToolBar.js";

class StarportTowerApp {
  constructor() {
    this.store = new TowerStore();
    this.fsm = new TowerFSM();
    this.audio = new TowerAudio();

    this.els = {
      appShell: document.getElementById("appShell"),
      brandCrestCanvas: document.getElementById("brandCrestCanvas"),
      hudStripesCanvas: document.getElementById("hudStripesCanvas"),
      hudRankText: document.getElementById("hudRankText"),
      hudSectorPill: document.getElementById("hudSectorPill"),
      hudStreakPill: document.getElementById("hudStreakPill"),
      hudCreditsText: document.getElementById("hudCreditsText"),
      congestionBarFill: document.getElementById("congestionBarFill"),
      congestionPctText: document.getElementById("congestionPctText"),
      safetyBarFill: document.getElementById("safetyBarFill"),
      safetyPctText: document.getElementById("safetyPctText"),

      viewTowerHub: document.getElementById("viewTowerHub"),
      viewDispatch: document.getElementById("viewDispatch"),
      viewAudit: document.getElementById("viewAudit"),

      squelchOverlay: document.getElementById("squelchOverlay"),
      squelchTimerText: document.getElementById("squelchTimerText"),
      cutInBanner: document.getElementById("cutInBanner"),
      cutInHeadline: document.getElementById("cutInHeadline"),
      cutInSub: document.getElementById("cutInSub"),
      commsToast: document.getElementById("commsToast"),
      holdingPatternModal: document.getElementById("holdingPatternModal")
    };

    this.orbitalStage = new OrbitalStageCanvas({
      parallaxCanvas: document.getElementById("orbitalParallaxCanvas"),
      dockingCanvas: document.getElementById("dockingStageCanvas")
    });
    this.radarScope = new RadarScopeCanvas(document.getElementById("radarScopeCanvas"));
    this.vfx = new VfxEngine({
      beamCanvas: document.getElementById("commsBeamCanvas"),
      vfxCanvas: document.getElementById("vfxOverlayCanvas"),
      appShell: this.els.appShell
    });

    this.hubBay = new TowerHubBay({
      container: this.els.viewTowerHub,
      onLaunchShift: () => this.launchShift(),
      onBuyUpgrade: (trackId) => this.handleBuyUpgrade(trackId)
    });

    this.manifestReader = new ManifestReader({
      scrollContainer: document.getElementById("manifestScrollBody"),
      badgeEl: document.getElementById("manifestPaneBadge"),
      metaEl: document.getElementById("manifestHeaderMeta"),
      advisoryEl: document.getElementById("manifestAdvisoryBar"),
      onTapSentence: (sentId, sourceEl) => this.handleTapSentence(sentId, sourceEl)
    });

    this.commsDeck = new CommsSwitchDeck({
      container: document.getElementById("commsSwitchCard"),
      onAttemptClearance: (idx) => this.handleAttemptClearance(idx)
    });

    this.toolBar = new TowerToolBar({
      container: document.getElementById("towerToolBarCard"),
      onRadarPing: () => this.handleRadarPing(),
      onVectorFilter: () => this.handleVectorFilter()
    });

    this.auditDossier = new FlightAuditDossier({
      container: this.els.viewAudit,
      onReplayShift: () => this.launchShift(),
      onReturnHub: () => this.showTowerHub()
    });

    this.toastTimer = 0;
    this.cutInTimer = 0;
    this.squelchInterval = 0;
  }

  async init() {
    drawTowerCrest(this.els.brandCrestCanvas);
    mountPixelIcon(document.getElementById("iconSlotCongestion"), "congestion", 20);
    mountPixelIcon(document.getElementById("iconSlotSafety"), "safety", 20);
    mountPixelIcon(document.getElementById("iconSlotCredits"), "credits", 20);

    const profile = await this.store.init();
    this._applyAccessibility(profile);
    this._bindBridgeControls();

    this.orbitalStage.start();
    this.radarScope.start();
    this.vfx.start();

    this.showTowerHub();
  }

  _bindBridgeControls() {
    document.getElementById("btnTowerHubNav")?.addEventListener("click", () => {
      this.showTowerHub();
    });

    document.getElementById("btnFontDown")?.addEventListener("click", async () => {
      const next = Math.max(0.85, Number((this.store.profile.fontScale - 0.1).toFixed(2)));
      const p = await this.store.save({ fontScale: next });
      this._applyAccessibility(p);
    });

    document.getElementById("btnFontUp")?.addEventListener("click", async () => {
      const next = Math.min(1.45, Number((this.store.profile.fontScale + 0.1).toFixed(2)));
      const p = await this.store.save({ fontScale: next });
      this._applyAccessibility(p);
    });

    document.getElementById("btnHyperlegible")?.addEventListener("click", async () => {
      const p = await this.store.save({ hyperlegible: !this.store.profile.hyperlegible });
      this._applyAccessibility(p);
    });

    document.getElementById("btnHighContrast")?.addEventListener("click", async () => {
      const p = await this.store.save({ highContrast: !this.store.profile.highContrast });
      this._applyAccessibility(p);
    });

    document.getElementById("btnReducedMotion")?.addEventListener("click", async () => {
      const p = await this.store.save({ reducedMotion: !this.store.profile.reducedMotion });
      this._applyAccessibility(p);
    });

    document.getElementById("btnAudioMute")?.addEventListener("click", async () => {
      const p = await this.store.save({ muted: !this.store.profile.muted });
      this._applyAccessibility(p);
    });

    document.getElementById("btnResumeFlight")?.addEventListener("click", () => {
      const res = this.fsm.resumeFromHoldingPattern(Date.now());
      this.els.holdingPatternModal?.classList.add("hidden");
      this._renderDispatchSnapshot(res.snapshot);
      this.showToast("Airspace holding pattern stabilized! Resume current flight wave.", "good");
    });

    document.getElementById("btnAbortToTower")?.addEventListener("click", () => {
      this.els.holdingPatternModal?.classList.add("hidden");
      this.showTowerHub();
    });

    // Keyboard 1-4 / A-D clearance shortcuts when Comms Switch is unlocked
    window.addEventListener("keydown", (ev) => {
      if (this.fsm.state !== STATES.COMMS_OPEN) return;
      const tag = document.activeElement?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA") return;
      const key = ev.key.toUpperCase();
      const idx = ["1", "2", "3", "4"].indexOf(key);
      const letIdx = ["A", "B", "C", "D"].indexOf(key);
      const chosen = idx >= 0 ? idx : letIdx;
      if (chosen >= 0) {
        this.handleAttemptClearance(chosen);
      }
    });
  }

  _applyAccessibility(profile) {
    document.documentElement.style.setProperty("--manifest-font-scale", String(profile.fontScale || 1));
    document.body.classList.toggle("hyperlegible-mode", Boolean(profile.hyperlegible));
    document.body.classList.toggle("high-contrast-mode", Boolean(profile.highContrast));
    document.body.classList.toggle("reduced-motion-mode", Boolean(profile.reducedMotion));

    document.getElementById("btnHyperlegible")?.setAttribute("aria-pressed", String(Boolean(profile.hyperlegible)));
    document.getElementById("btnHighContrast")?.setAttribute("aria-pressed", String(Boolean(profile.highContrast)));
    document.getElementById("btnReducedMotion")?.setAttribute("aria-pressed", String(Boolean(profile.reducedMotion)));

    const muteBtn = document.getElementById("btnAudioMute");
    if (muteBtn) {
      muteBtn.setAttribute("aria-pressed", String(Boolean(profile.muted)));
      muteBtn.textContent = profile.muted ? "AUDIO OFF" : "AUDIO ON";
    }

    this.audio.setMuted(Boolean(profile.muted));
    this.orbitalStage.setReducedMotion(Boolean(profile.reducedMotion));
    this.radarScope.setReducedMotion(Boolean(profile.reducedMotion));
    this.vfx.setReducedMotion(Boolean(profile.reducedMotion));
  }

  _syncTopBridge(snapshot = null) {
    const profile = this.store.profile;
    const rank = getPromotionRank(profile.xp + (snapshot?.xpEarned || 0));
    drawPromotionStripes(this.els.hudStripesCanvas, rank.stripes);
    if (this.els.hudRankText) this.els.hudRankText.textContent = rank.title;
    if (this.els.hudCreditsText) {
      this.els.hudCreditsText.textContent = `${profile.credits + (snapshot?.creditsEarned || 0)} CR`;
    }

    const cong = snapshot ? snapshot.congestion : 0;
    const safe = snapshot ? snapshot.safetyRating : 100;

    if (this.els.congestionBarFill) this.els.congestionBarFill.style.width = `${cong}%`;
    if (this.els.congestionPctText) this.els.congestionPctText.textContent = `${cong}%`;
    if (this.els.safetyBarFill) this.els.safetyBarFill.style.width = `${safe}%`;
    if (this.els.safetyPctText) this.els.safetyPctText.textContent = `${safe}%`;

    if (this.els.hudStreakPill) {
      this.els.hudStreakPill.textContent = `STREAK: ${snapshot ? snapshot.streak : 0}X`;
    }
    if (this.els.hudSectorPill) {
      this.els.hudSectorPill.textContent = snapshot?.question
        ? `WAVE ${snapshot.qIndex + 1}/${snapshot.totalQuestions}`
        : "TOWER DECK";
    }
  }

  showTowerHub() {
    this._clearSquelchTimer();
    this.fsm.returnToHub();
    this.els.viewTowerHub?.classList.remove("hidden");
    this.els.viewDispatch?.classList.add("hidden");
    this.els.viewAudit?.classList.add("hidden");
    this.hubBay.render(this.store.profile, CLEVER_MOUSE_MISSION);
    this._syncTopBridge(null);
  }

  launchShift() {
    this._clearSquelchTimer();
    const snap = this.fsm.startShift(CLEVER_MOUSE_MISSION, this.store.profile.upgrades, Date.now());
    this.els.viewTowerHub?.classList.add("hidden");
    this.els.viewAudit?.classList.add("hidden");
    this.els.viewDispatch?.classList.remove("hidden");

    this._renderDispatchSnapshot(snap);
    this.triggerCutIn("TOWER 9 SHIFT LIVE", "SCAN MANIFEST EVIDENCE TO UNLOCK COMMS", "cyan");
  }

  async handleBuyUpgrade(trackId) {
    const res = await this.store.buyUpgrade(trackId);
    if (!res.ok) {
      this.showToast("Not enough Dispatch Credits for this upgrade yet.", "warn");
      return;
    }
    this.audio.playCommsUnlock();
    this.hubBay.render(this.store.profile, CLEVER_MOUSE_MISSION);
    this._syncTopBridge(null);
    this.showToast(`System upgraded to Lv.${res.newLevel}!`, "good");
  }

  handleTapSentence(sentId, sourceEl) {
    const res = this.fsm.tapSentence(sentId, Date.now());
    if (res.ignored) return;

    if (res.squelchLocked) {
      this.showToast("Radio Squelch active! Wait for the 2-second interference lockout to clear.", "danger");
      return;
    }

    if (res.referenceBookmark) {
      this._renderDispatchSnapshot(res.snapshot);
      this.showToast("Bookmark toggled -- True/False Comms Switch is already open!", "good");
      return;
    }

    if (res.alreadyUnlocked || res.alreadyFound) {
      this._renderDispatchSnapshot(res.snapshot);
      return;
    }

    if (res.valid) {
      const switchBar = document.getElementById("commsSwitchHeaderBar");
      this.vfx.fireTelemetryBeam(sourceEl, switchBar, res.allFound ? "#34d399" : "#fbbf24");

      if (res.allFound) {
        this.audio.playCommsUnlock();
        this.triggerCutIn(
          res.snapshot.question?.mode === "RUSH_HOUR_DUAL"
            ? "TWIN-BAY MANIFESTS LINKED!"
            : "COMMS SWITCH UNLOCKED!",
          res.unlockNote || "RADIO CLEARANCE COMMANDS ACTIVE",
          "emerald"
        );
      } else {
        this.audio.playDualBayLink();
        this.showToast(res.unlockNote, "warn");
      }
      this._renderDispatchSnapshot(res.snapshot);
      return;
    }

    if (res.gentleNudge) {
      this.audio.playGentleNudge();
      this.showToast(res.hint, "warn");
      return;
    }

    // Wrong manifest line tap -> Congestion spike + 2.0s Radio Squelch Lockout!
    this.audio.playSquelchStatic();
    this.vfx.shakeScreen("heavy");
    this._renderDispatchSnapshot(res.snapshot);
    this._startSquelchCountdown();

    if (res.stabilizerUsed) {
      this.showToast("Tractor Auto-Stabilizer prevented airspace gridlock!", "warn");
    } else if (res.holdingPatternRequired) {
      this.els.holdingPatternModal?.classList.remove("hidden");
    }
  }

  async handleAttemptClearance(optionIndex) {
    const res = this.fsm.attemptClearance(optionIndex, Date.now());
    if (res.ignored) return;

    if (res.blocked) {
      this.vfx.shakeScreen("light");
      if (res.reason === "COMMS_SWITCH_LOCKED") {
        this.showToast("Comms Switch is LOCKED! Tap the exact proof sentence in the ship's manifest first.", "warn");
      } else if (res.reason === "RADIO_SQUELCH") {
        this.showToast("Wait for the 2-second Radio Squelch lockout to clear!", "danger");
      }
      return;
    }

    if (res.correct) {
      this.audio.playClearanceSuccess(res.isRushHourClear);
      this.orbitalStage.triggerClearanceAnim(res.clearanceType || "LANDING");

      if (res.completedShift) {
        await this._finishShift();
        return;
      }

      const nextQ = res.snapshot.question;
      if (nextQ?.mode === "RUSH_HOUR_DUAL") {
        this.triggerCutIn(
          "MULTI-BAY RUSH HOUR!",
          "TWO SHIPS ON APPROACH -- CROSS-CHECK BAY-A & BAY-B MANIFESTS!",
          "amber"
        );
      } else if (res.snapshot.isTrueFalse) {
        this.triggerCutIn(
          "DIRECT CLEARANCE WAVE",
          "TRUE/FALSE STATEMENT -- COMMS AUTO-UNLOCKED!",
          "cyan"
        );
      } else {
        this.showToast(`Flight cleared! +${res.reward.credits} CR // ${res.explain}`, "good");
      }

      this._renderDispatchSnapshot(res.snapshot);
      return;
    }

    // Wrong MC command -> Ship Diverted & Safety Rating drops!
    this.audio.playDiversionAlarm();
    this.orbitalStage.triggerDiversionAnim();
    this.vfx.shakeScreen("heavy");
    this.triggerCutIn(
      "SHIP DIVERTED!",
      `WRONG CLEARANCE VECTOR -- SAFETY RATING -${res.safetyDrop}%`,
      "crimson"
    );
    this._renderDispatchSnapshot(res.snapshot);

    if (res.holdingPatternRequired) {
      this.els.holdingPatternModal?.classList.remove("hidden");
    }
  }

  handleRadarPing() {
    const res = this.fsm.activateRadarPing(Date.now());
    if (!res.ok) return;
    this.audio.playGentleNudge();
    this._renderDispatchSnapshot(res.snapshot);
    this.showToast("Orbital Radar Ping active -- target manifest log highlighted!", "good");
  }

  handleVectorFilter() {
    const res = this.fsm.activateVectorFilter(Date.now());
    if (!res.ok) return;
    this.audio.playGentleNudge();
    this._renderDispatchSnapshot(res.snapshot);
    this.showToast("False clearance vector filtered from Comms Deck!", "good");
  }

  async _finishShift() {
    this._clearSquelchTimer();
    const audit = this.fsm.getAuditReport();
    const promoRes = await this.store.recordCompletedShift(CLEVER_MOUSE_MISSION.id, audit);
    const hubRes = await this.store.syncHubPoints(audit.hubPointsEarned, CLEVER_MOUSE_MISSION.id, audit.score);

    if (promoRes.promoted) {
      this.audio.playPromotionFanfare();
      this.triggerCutIn(
        "PROMOTION EARNED!",
        `RANK UP: ${promoRes.nextRank.title} (${promoRes.nextRank.stripes} STRIPES)`,
        "amber"
      );
    }

    this.els.viewDispatch?.classList.add("hidden");
    this.els.viewTowerHub?.classList.add("hidden");
    this.els.viewAudit?.classList.remove("hidden");

    this.auditDossier.render({
      audit,
      rankInfo: promoRes.nextRank,
      promoted: promoRes.promoted,
      hubSynced: hubRes.synced
    });
    this._syncTopBridge(null);
  }

  _renderDispatchSnapshot(snap) {
    if (!snap) return;
    this.manifestReader.render(CLEVER_MOUSE_MISSION, snap);
    this.commsDeck.render(snap);
    this.toolBar.render(snap);
    this.orbitalStage.syncSnapshot(snap);
    this.radarScope.syncSnapshot(snap);
    this._syncTopBridge(snap);
  }

  _startSquelchCountdown() {
    this._clearSquelchTimer();
    const updateOverlay = () => {
      const now = Date.now();
      const rem = this.fsm.antiSpam.getSquelchRemainingMs(now);
      if (rem <= 0) {
        this._clearSquelchTimer();
        const snap = this.fsm.getSnapshot(now);
        this.orbitalStage.syncSnapshot(snap);
        this.radarScope.syncSnapshot(snap);
        return;
      }
      this.els.squelchOverlay?.classList.remove("hidden");
      if (this.els.squelchTimerText) {
        this.els.squelchTimerText.textContent = `${(rem / 1000).toFixed(1)}S`;
      }
    };
    updateOverlay();
    this.squelchInterval = window.setInterval(updateOverlay, 80);
  }

  _clearSquelchTimer() {
    if (this.squelchInterval) {
      clearInterval(this.squelchInterval);
      this.squelchInterval = 0;
    }
    this.els.squelchOverlay?.classList.add("hidden");
  }

  triggerCutIn(headline, sub, theme = "cyan") {
    const b = this.els.cutInBanner;
    if (!b) return;
    b.dataset.theme = theme;
    if (this.els.cutInHeadline) this.els.cutInHeadline.textContent = headline;
    if (this.els.cutInSub) this.els.cutInSub.textContent = sub;
    b.classList.add("active");
    if (this.cutInTimer) clearTimeout(this.cutInTimer);
    this.cutInTimer = window.setTimeout(() => {
      b.classList.remove("active");
    }, 1550);
  }

  showToast(msg, tone = "info") {
    const t = this.els.commsToast;
    if (!t) return;
    t.dataset.tone = tone;
    t.textContent = msg;
    t.classList.remove("hidden");
    if (this.toastTimer) clearTimeout(this.toastTimer);
    this.toastTimer = window.setTimeout(() => {
      t.classList.add("hidden");
    }, 3200);
  }
}

if (typeof document !== "undefined") {
  const app = new StarportTowerApp();
  app.init();
}
