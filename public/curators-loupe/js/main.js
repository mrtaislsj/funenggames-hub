// main.js - Master Orchestrator for The Curator's Loupe (32-Bit Art & Antiquities Forgery Detective)
// Strict Zero-SVG, Zero-Emoji module

import { LUCA_LOT } from "../data/lot_luca_robot.js";
import { CuratorAudio } from "./audio/CuratorAudio.js";
import { AppraisalFSM, STATES } from "./core/AppraisalFSM.js";
import { CuratorStore } from "./core/CuratorStore.js";
import { getCuratorRank } from "./core/ForensicMath.js";
import { AppraisalStageCanvas } from "./render/AppraisalStageCanvas.js";
import { drawSpriteToCanvas, mountPixelIcon } from "./render/CuratorSpriteAtlas.js";
import { LoupeScopeCanvas } from "./render/LoupeScopeCanvas.js";
import { ManuscriptReader } from "./render/ManuscriptReader.js";
import { VfxEngine } from "./render/VfxEngine.js";
import { AppraisalCertificate } from "./ui/AppraisalCertificate.js";
import { AtelierBay } from "./ui/AtelierBay.js";
import { ForensicToolBar } from "./ui/ForensicToolBar.js";
import { VelvetLockDeck } from "./ui/VelvetLockDeck.js";

class CuratorsLoupeApp {
  constructor() {
    this.store = new CuratorStore();
    this.fsm = new AppraisalFSM();
    this.audio = new CuratorAudio();

    this.el = {
      appShell: document.getElementById("appShell"),
      brandCrest: document.getElementById("brandCrestCanvas"),
      iconCredibility: document.getElementById("iconSlotCredibility"),
      iconSovereigns: document.getElementById("iconSlotSovereigns"),
      iconWaxSeal: document.getElementById("iconSlotWaxSeal"),

      credibilityBar: document.getElementById("credibilityBarFill"),
      credibilityPct: document.getElementById("credibilityPctText"),
      hudLotPill: document.getElementById("hudLotPill"),
      hudRankPill: document.getElementById("hudRankPill"),
      hudStreakPill: document.getElementById("hudStreakPill"),
      hudCreditsText: document.getElementById("hudCreditsText"),

      btnAtelierNav: document.getElementById("btnAtelierNav"),
      btnFontDown: document.getElementById("btnFontDown"),
      btnFontUp: document.getElementById("btnFontUp"),
      btnHyperlegible: document.getElementById("btnHyperlegible"),
      btnHighContrast: document.getElementById("btnHighContrast"),
      btnReducedMotion: document.getElementById("btnReducedMotion"),
      btnAudioMute: document.getElementById("btnAudioMute"),

      viewAtelier: document.getElementById("viewAtelier"),
      viewAppraisal: document.getElementById("viewAppraisal"),
      viewCertificate: document.getElementById("viewCertificate"),

      folioHeaderMeta: document.getElementById("folioHeaderMeta"),
      folioSpectralBanner: document.getElementById("folioSpectralBanner"),
      manuscriptScrollBody: document.getElementById("manuscriptScrollBody"),
      cooldownOverlay: document.getElementById("magnifierCooldownOverlay"),
      cooldownTimer: document.getElementById("magnifierCooldownTimer"),

      stageBeatCaption: document.getElementById("stageBeatCaption"),
      loupeModeCaption: document.getElementById("loupeModeCaption"),
      velvetLockDeckCard: document.getElementById("velvetLockDeckCard"),
      forensicToolBarCard: document.getElementById("forensicToolBarCard"),

      cutInBanner: document.getElementById("cutInBanner"),
      curatorToast: document.getElementById("curatorToast"),
      crisisModal: document.getElementById("credibilityCrisisModal"),
      btnRestoreCredibility: document.getElementById("btnRestoreCredibility"),
      btnReturnAtelier: document.getElementById("btnReturnAtelier")
    };

    this.stageRenderer = new AppraisalStageCanvas(
      document.getElementById("galleryParallaxCanvas"),
      document.getElementById("appraisalStageCanvas")
    );
    this.loupeRenderer = new LoupeScopeCanvas(document.getElementById("loupeScopeCanvas"));
    this.vfx = new VfxEngine(
      document.getElementById("evidenceThreadCanvas"),
      document.getElementById("vfxOverlayCanvas"),
      this.el.appShell
    );

    this.reader = new ManuscriptReader(
      this.el.manuscriptScrollBody,
      this.el.folioHeaderMeta,
      this.el.folioSpectralBanner,
      (sentenceId, domEl) => this.handleSentenceTap(sentenceId, domEl)
    );

    this.atelierUI = new AtelierBay(this.el.viewAtelier, {
      onStartAppraisal: () => this.beginAppraisal(),
      onBuyUpgrade: (trackId) => this.handleUpgradePurchase(trackId)
    });

    this.velvetDeckUI = new VelvetLockDeck(
      this.el.velvetLockDeckCard,
      (optionIdx, btnEl) => this.handleVerdictAttempt(optionIdx, btnEl)
    );

    this.toolBarUI = new ForensicToolBar(this.el.forensicToolBarCard, {
      onActivateUv: () => this.handleUvActivate(),
      onActivateXray: () => this.handleXrayActivate()
    });

    this.certificateUI = new AppraisalCertificate(this.el.viewCertificate, {
      onReturnAtelier: () => this.openAtelier(),
      onReplayLot: () => this.beginAppraisal()
    });

    this._cutInTimeout = null;
    this._toastTimeout = null;
    this._lastRaf = performance.now();
  }

  async init() {
    drawSpriteToCanvas(this.el.brandCrest, "crest");
    mountPixelIcon(this.el.iconCredibility, "credibility", 20);
    mountPixelIcon(this.el.iconSovereigns, "sovereign", 20);
    mountPixelIcon(this.el.iconWaxSeal, "waxSeal", 20);

    await this.store.init();
    this.applyAccessibilityFromProfile();
    this.bindControls();
    this.openAtelier();

    const tick = (now) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - this._lastRaf) / 1000));
      this._lastRaf = now;
      this.onFrame(now / 1000, dt);
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }

  bindControls() {
    this.el.btnAtelierNav?.addEventListener("click", () => this.openAtelier());

    this.el.btnFontDown?.addEventListener("click", () => {
      const next = Math.max(0.85, Number((this.store.profile.fontScale - 0.1).toFixed(2)));
      this.store.save({ fontScale: next });
      this.applyAccessibilityFromProfile();
    });

    this.el.btnFontUp?.addEventListener("click", () => {
      const next = Math.min(1.35, Number((this.store.profile.fontScale + 0.1).toFixed(2)));
      this.store.save({ fontScale: next });
      this.applyAccessibilityFromProfile();
    });

    this.el.btnHyperlegible?.addEventListener("click", () => {
      this.store.save({ hyperlegible: !this.store.profile.hyperlegible });
      this.applyAccessibilityFromProfile();
    });

    this.el.btnHighContrast?.addEventListener("click", () => {
      this.store.save({ highContrast: !this.store.profile.highContrast });
      this.applyAccessibilityFromProfile();
    });

    this.el.btnReducedMotion?.addEventListener("click", () => {
      this.store.save({ reducedMotion: !this.store.profile.reducedMotion });
      this.applyAccessibilityFromProfile();
    });

    this.el.btnAudioMute?.addEventListener("click", () => {
      this.store.save({ muted: !this.store.profile.muted });
      this.applyAccessibilityFromProfile();
    });

    this.el.btnRestoreCredibility?.addEventListener("click", () => {
      const snap = this.fsm.resumeFromCrisis();
      this.el.crisisModal?.classList.add("hidden");
      this.audio.playVelvetUnlatch();
      this.showToast("Emergency affidavit accepted — Credibility restored to 65%!");
      this.syncViews(snap);
    });

    this.el.btnReturnAtelier?.addEventListener("click", () => {
      this.el.crisisModal?.classList.add("hidden");
      this.openAtelier();
    });

    window.addEventListener("keydown", (e) => {
      if (this.fsm.state !== STATES.INSPECTING && this.fsm.state !== STATES.VERDICT_UNLOCKED) {
        return;
      }
      if (e.target && (e.target.tagName === "INPUT" || e.target.tagName === "TEXTAREA")) return;

      const key = e.key.toLowerCase();
      if (key === "u") {
        this.handleUvActivate();
      } else if (key === "x") {
        this.handleXrayActivate();
      } else if (this.fsm.state === STATES.VERDICT_UNLOCKED) {
        const map = { a: 0, b: 1, c: 2, d: 3, "1": 0, "2": 1, "3": 2, "4": 3 };
        if (Object.prototype.hasOwnProperty.call(map, key)) {
          const idx = map[key];
          const btn = this.el.velvetLockDeckCard?.querySelector(`[data-option-index="${idx}"]`);
          this.handleVerdictAttempt(idx, btn);
        }
      }
    });
  }

  applyAccessibilityFromProfile() {
    const p = this.store.profile;
    document.documentElement.style.setProperty("--folio-font-scale", String(p.fontScale || 1));
    document.body.classList.toggle("hyperlegible", Boolean(p.hyperlegible));
    document.body.classList.toggle("high-contrast", Boolean(p.highContrast));
    document.body.classList.toggle("reduced-motion", Boolean(p.reducedMotion));

    this.el.btnHyperlegible?.setAttribute("aria-pressed", String(Boolean(p.hyperlegible)));
    this.el.btnHighContrast?.setAttribute("aria-pressed", String(Boolean(p.highContrast)));
    this.el.btnReducedMotion?.setAttribute("aria-pressed", String(Boolean(p.reducedMotion)));
    this.el.btnAudioMute?.setAttribute("aria-pressed", String(Boolean(p.muted)));
    if (this.el.btnAudioMute) {
      this.el.btnAudioMute.textContent = p.muted ? "AUDIO OFF" : "AUDIO ON";
    }

    this.audio.setMuted(Boolean(p.muted));
    this.stageRenderer.setReducedMotion(Boolean(p.reducedMotion));
    this.vfx.setReducedMotion(Boolean(p.reducedMotion));
  }

  openAtelier() {
    const snap = this.fsm.returnToAtelier();
    this.el.viewAtelier?.classList.remove("hidden");
    this.el.viewAppraisal?.classList.add("hidden");
    this.el.viewCertificate?.classList.add("hidden");
    this.el.crisisModal?.classList.add("hidden");

    const dioramaCanvas = this.atelierUI.render(LUCA_LOT, this.store.profile);
    this.stageRenderer.setAtelierCanvas(dioramaCanvas);
    this.updateTopTelemetry(snap);
  }

  beginAppraisal() {
    this.stageRenderer.setAtelierCanvas(null);
    const snap = this.fsm.startAppraisal(LUCA_LOT, this.store.profile.upgrades);

    this.el.viewAtelier?.classList.add("hidden");
    this.el.viewCertificate?.classList.add("hidden");
    this.el.viewAppraisal?.classList.remove("hidden");

    this.audio.playVelvetUnlatch();
    this.showCutIn("LOT #407 UNSEALED", "INSPECT PROVENANCE CLUES TO UNLATCH VERDICTS", "gold");
    this.syncViews(snap);
  }

  async handleUpgradePurchase(trackId) {
    const res = await this.store.buyUpgrade(trackId);
    if (!res.ok) {
      this.showToast(res.reason || "Unable to upgrade instrument.");
      return;
    }
    this.audio.playUpgradeForge();
    this.showCutIn("INSTRUMENT UPGRADED!", `CALIBRATED TO LEVEL ${res.newLevel}`, "gold");
    const dioramaCanvas = this.atelierUI.render(LUCA_LOT, this.store.profile);
    this.stageRenderer.setAtelierCanvas(dioramaCanvas);
    this.updateTopTelemetry(this.fsm.getSnapshot());
  }

  handleUvActivate() {
    const res = this.fsm.activateUvFilter();
    if (!res.ok) {
      if (!res.alreadyActive && res.reason) this.showToast(res.reason);
      return;
    }
    this.audio.playUvToggle();
    this.showCutIn("UV LIGHT FILTER ACTIVE", "365NM FLUORESCENCE ILLUMINATING KEY NOUNS", "violet");
    this.syncViews(res.snapshot);
  }

  handleXrayActivate() {
    const res = this.fsm.activateXrayOverlay();
    if (!res.ok) {
      if (!res.alreadyActive && res.reason) this.showToast(res.reason);
      return;
    }
    this.audio.playXrayToggle();
    this.showCutIn("X-RAY OVERLAY DEPLOYED", "HIDDEN SUBTEXT RADIOGRAPH REVEALED", "cyan");
    this.syncViews(res.snapshot);
  }

  handleSentenceTap(sentenceId, domEl) {
    const res = this.fsm.tapSentence(sentenceId);
    if (res.ignored) return;

    if (res.cooldownLocked) {
      this.audio.playFalseClueCooldown();
      return;
    }

    if (res.referenceBookmark) {
      this.audio.playBookmarkTap();
      this.syncViews(res.snapshot);
      return;
    }

    if (res.valid) {
      this.audio.playVelvetUnlatch();
      this.stageRenderer.triggerEureka();
      this.loupeRenderer.triggerLockPulse();

      const theme = res.snapshot.uvActive
        ? "violet"
        : res.snapshot.xrayActive
          ? "cyan"
          : "gold";
      this.vfx.fireEvidenceTether(domEl, this.el.velvetLockDeckCard, theme);
      this.velvetDeckUI.pulseUnlatch();
      this.showCutIn("PROVENANCE CLUE VERIFIED!", "VELVET DISPLAY LOCK UNLATCHED", "emerald");
      this.syncViews(res.snapshot);
      return;
    }

    // False clue tapped -> Credibility cost + 2.5s Recalibrating Magnifier cooldown
    this.audio.playFalseClueCooldown();
    this.stageRenderer.triggerRecoil();
    this.vfx.triggerDeskShake();
    if (domEl) {
      const r = domEl.getBoundingClientRect();
      this.vfx.spawnBurst(r.left + r.width * 0.5, r.top + r.height * 0.5, "crimson", 18);
    }

    if (res.shieldSaved) {
      this.showToast("Royal Chronometer Affidavit Shield absorbed a fatal Credibility drop!");
    } else {
      this.showToast(
        `False clue! -${res.credibilityDrain}% Credibility. Recalibrating Magnifier (${(res.cooldownMs / 1000).toFixed(1)}s)...`
      );
    }
    this.syncViews(res.snapshot);
  }

  async handleVerdictAttempt(optionIdx, btnEl) {
    const res = this.fsm.attemptVerdict(optionIdx);
    if (res.ignored) return;

    if (res.blocked) {
      this.audio.playFalseClueCooldown();
      this.vfx.triggerDeskShake();
      this.showToast("Velvet Display Lock is latched! Tap the clue sentence in the manuscript first.");
      return;
    }

    if (res.cooldownLocked) return;

    if (res.correct) {
      this.audio.playGavelVerdict();
      this.stageRenderer.triggerGavelStrike();
      if (btnEl) {
        const r = btnEl.getBoundingClientRect();
        this.vfx.spawnBurst(r.left + r.width * 0.5, r.top + r.height * 0.5, "gold", 30);
      }

      if (res.completedAppraisal) {
        await this.finishAppraisal();
        return;
      }

      const nextIsTf = res.snapshot.isDirectTrueFalse;
      this.showCutIn(
        "VERDICT AUTHENTICATED!",
        nextIsTf
          ? "NEXT PLATE: TRUE/FALSE — AUTO-UNLOCKED!"
          : `+${res.reward.credits} SOVEREIGNS // NEXT PLATE LOADED`,
        "gold"
      );
      this.syncViews(res.snapshot);
      return;
    }

    // Wrong MC verdict
    this.audio.playWrongVerdict();
    this.stageRenderer.triggerRecoil();
    this.vfx.triggerDeskShake();
    if (btnEl) {
      const r = btnEl.getBoundingClientRect();
      this.vfx.spawnBurst(r.left + r.width * 0.5, r.top + r.height * 0.5, "crimson", 16);
    }
    this.showToast(`Contradicted by manuscript! -${res.credibilityDrain}% Credibility.`);
    this.syncViews(res.snapshot);
  }

  async finishAppraisal() {
    const report = this.fsm.getCertificateReport();
    await this.store.recordCertificate(report);

    this.el.viewAppraisal?.classList.add("hidden");
    this.el.viewAtelier?.classList.add("hidden");
    this.el.viewCertificate?.classList.remove("hidden");

    this.audio.playCertificateFanfare();
    this.showCutIn(
      `LOT #407 CERTIFIED // GRADE ${report.grade}`,
      `+${report.creditsEarned} SOVEREIGNS ADDED TO VAULT`,
      "emerald"
    );

    this.certificateUI.render(report, "SYNCING REWARD POINTS WITH FUNENG HUB...");
    this.updateTopTelemetry(this.fsm.getSnapshot());

    const scoreVal = report.firstTryCount * 100 + report.credibilityRemaining;
    const syncRes = await this.store.syncHubPoints(report.hubPointsEarned, report.lotId, scoreVal);
    this.certificateUI.updateHubSyncBadge(
      syncRes.synced
        ? `HUB SYNC COMPLETE // +${report.hubPointsEarned} HUB POINTS AWARDED`
        : `LOCAL VAULT SAVED // +${report.creditsEarned} SOVEREIGNS`
    );
  }

  syncViews(snapshot) {
    this.updateTopTelemetry(snapshot);

    if (snapshot.state === STATES.CREDIBILITY_CRISIS) {
      this.el.crisisModal?.classList.remove("hidden");
    } else {
      this.el.crisisModal?.classList.add("hidden");
    }

    if (
      snapshot.state === STATES.INSPECTING ||
      snapshot.state === STATES.VERDICT_UNLOCKED ||
      snapshot.state === STATES.CREDIBILITY_CRISIS
    ) {
      this.reader.render(LUCA_LOT, snapshot);
      this.velvetDeckUI.render(snapshot);
      this.toolBarUI.render(snapshot, this.store.profile.upgrades);

      const q = snapshot.question;
      if (this.el.stageBeatCaption && q) {
        this.el.stageBeatCaption.textContent = q.stageCaption || "LOT #407 // ARCHIVAL FOLIO";
      }

      this.stageRenderer.syncState({
        beat: q?.stageBeat || "gift_study",
        velvetOpen: snapshot.state === STATES.VERDICT_UNLOCKED,
        directTf: snapshot.isDirectTrueFalse,
        uvActive: snapshot.uvActive,
        xrayActive: snapshot.xrayActive,
        cooldownActive: snapshot.cooldownActive,
        credibility: snapshot.credibility,
        streak: snapshot.streak
      });
    }
  }

  updateTopTelemetry(snapshot) {
    const cred = Math.max(0, Math.min(100, Math.round(snapshot.credibility ?? 100)));
    if (this.el.credibilityBar) {
      this.el.credibilityBar.style.width = `${cred}%`;
      this.el.credibilityBar.classList.toggle("danger", cred <= 35);
    }
    if (this.el.credibilityPct) {
      this.el.credibilityPct.textContent = `${cred}%`;
    }

    if (this.el.hudLotPill) {
      if (snapshot.state === STATES.ATELIER) {
        this.el.hudLotPill.textContent = "CURATOR ATELIER";
      } else if (snapshot.state === STATES.CERTIFICATE) {
        this.el.hudLotPill.textContent = "LOT #407 CERTIFIED";
      } else {
        this.el.hudLotPill.textContent = `PLATE ${snapshot.qIndex + 1} / ${snapshot.totalQuestions}`;
      }
    }

    const totalXp = (this.store.profile.xp || 0) + (snapshot.xpEarned || 0);
    if (this.el.hudRankPill) {
      this.el.hudRankPill.textContent = `RANK: ${getCuratorRank(totalXp)}`;
    }
    if (this.el.hudStreakPill) {
      this.el.hudStreakPill.textContent = `STREAK: ${snapshot.streak || 0}X`;
    }
    const displaySov =
      snapshot.state === STATES.ATELIER || snapshot.state === STATES.CERTIFICATE
        ? this.store.profile.credits
        : (this.store.profile.credits || 0) + (snapshot.creditsEarned || 0);
    if (this.el.hudCreditsText) {
      this.el.hudCreditsText.textContent = `${displaySov} SOV`;
    }
  }

  onFrame(tSec, dt) {
    const now = Date.now();
    const cooldownActive = this.fsm.antiSpam.isCooldownActive(now);
    const remMs = this.fsm.antiSpam.getRemainingCooldownMs(now);

    if (this.el.cooldownOverlay) {
      if (cooldownActive && this.fsm.state === STATES.INSPECTING) {
        this.el.cooldownOverlay.classList.remove("hidden");
        if (this.el.cooldownTimer) {
          this.el.cooldownTimer.textContent = `${(remMs / 1000).toFixed(1)}S`;
        }
      } else {
        this.el.cooldownOverlay.classList.add("hidden");
      }
    }

    // Update circular Optical Loupe Scope shader mode
    let loupeMode = "normal";
    let loupeLabel = "OPTICAL LOUPE // 10X";
    if (cooldownActive) {
      loupeMode = "cooldown";
      loupeLabel = "RECALIBRATING OPTICS";
    } else if (this.fsm.uvActive) {
      loupeMode = "uv";
      loupeLabel = "UV FILTER // 365NM";
    } else if (this.fsm.xrayActive) {
      loupeMode = "xray";
      loupeLabel = "X-RAY // SUBTEXT";
    } else if (this.fsm.state === STATES.VERDICT_UNLOCKED) {
      loupeMode = "locked";
      loupeLabel = this.fsm.currentQuestion?.skipEvidence
        ? "DIRECT T/F // OPEN"
        : "CLUE VERIFIED // OPEN";
    }

    this.loupeRenderer.setMode(loupeMode);
    if (this.el.loupeModeCaption && this.el.loupeModeCaption.textContent !== loupeLabel) {
      this.el.loupeModeCaption.textContent = loupeLabel;
    }
    this.stageRenderer.syncState({ cooldownActive });

    this.stageRenderer.render(tSec, dt);
    this.loupeRenderer.render(tSec);
    this.vfx.render(dt);
  }

  showCutIn(headline, sub, theme = "gold") {
    const b = this.el.cutInBanner;
    if (!b) return;
    b.dataset.theme = theme;
    const hEl = b.querySelector(".cutin-headline");
    const sEl = b.querySelector(".cutin-sub");
    if (hEl) hEl.textContent = headline;
    if (sEl) sEl.textContent = sub;

    b.classList.add("active");
    if (this._cutInTimeout) clearTimeout(this._cutInTimeout);
    this._cutInTimeout = setTimeout(() => {
      b.classList.remove("active");
    }, 1250);
  }

  showToast(msg) {
    const t = this.el.curatorToast;
    if (!t) return;
    t.textContent = msg;
    t.classList.remove("hidden");
    if (this._toastTimeout) clearTimeout(this._toastTimeout);
    this._toastTimeout = setTimeout(() => {
      t.classList.add("hidden");
    }, 2800);
  }
}

if (typeof document !== "undefined") {
  const app = new CuratorsLoupeApp();
  app.init();
}
