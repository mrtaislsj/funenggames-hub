// main.js - Bootstrapper, 4-Canvas Loop, Dive FSM Wiring, Drydock Upgrades & FunEngHub Sync
// Strict Zero-SVG, Zero-Emoji module

import { ZOO_DIVE } from "../data/dive_zoo_expedition.js";
import { AbyssalAudio } from "./audio/AbyssalAudio.js";
import { DiveFSM, STATES } from "./core/DiveFSM.js";
import { SalvageStore } from "./core/SalvageStore.js";
import { getCaptainRank, normalizeUpgrades } from "./core/SubmersibleMath.js";
import { createPixelIcon, drawBrandCrest } from "./render/AbyssalSpriteAtlas.js";
import { BathysphereCanvas } from "./render/BathysphereCanvas.js";
import { LogReader } from "./render/LogReader.js";
import { SonarScopeCanvas } from "./render/SonarScopeCanvas.js";
import { VfxEngine } from "./render/VfxEngine.js";
import { DepthLockDeck } from "./ui/DepthLockDeck.js";
import { DrydockBay } from "./ui/DrydockBay.js";
import { SalvageDossier } from "./ui/SalvageDossier.js";
import { ToolBar } from "./ui/ToolBar.js";

const store = new SalvageStore();
const fsm = new DiveFSM();
const audio = new AbyssalAudio();

const bathysphereStage = new BathysphereCanvas(
  document.getElementById("envParallaxCanvas"),
  document.getElementById("bathysphereCanvas")
);
const sonarScope = new SonarScopeCanvas(document.getElementById("sonarScopeCanvas"));
const vfx = new VfxEngine({
  threadCanvas: document.getElementById("logicThreadCanvas"),
  vfxCanvas: document.getElementById("vfxOverlayCanvas"),
  cutInEl: document.getElementById("cutInBanner"),
  toastEl: document.getElementById("commsToast"),
  shellEl: document.getElementById("appShell")
});

const logReader = new LogReader(
  document.getElementById("logScrollBody"),
  document.getElementById("logHeaderMeta")
);
const drydockBay = new DrydockBay(document.getElementById("viewDrydock"));
const depthLockDeck = new DepthLockDeck(document.getElementById("depthLockDeckCard"));
const toolBar = new ToolBar(document.getElementById("subToolBarCard"));
const salvageDossier = new SalvageDossier(document.getElementById("viewAudit"));

let staticIntervalId = null;

function mountHeaderIcons() {
  drawBrandCrest(document.getElementById("brandCrestCanvas"));
  const o2Slot = document.getElementById("iconSlotO2");
  const batSlot = document.getElementById("iconSlotBat");
  const crSlot = document.getElementById("iconSlotCredits");
  if (o2Slot && !o2Slot.hasChildNodes()) o2Slot.appendChild(createPixelIcon("o2", 16));
  if (batSlot && !batSlot.hasChildNodes()) batSlot.appendChild(createPixelIcon("battery", 16));
  if (crSlot && !crSlot.hasChildNodes()) crSlot.appendChild(createPixelIcon("credit", 16));
}

function showView(viewName) {
  document.getElementById("viewDrydock").classList.toggle("hidden", viewName !== "drydock");
  document.getElementById("viewDive").classList.toggle("hidden", viewName !== "dive");
  document.getElementById("viewAudit").classList.toggle("hidden", viewName !== "audit");
  document.getElementById("emergencySurfaceModal").classList.add("hidden");
  if (viewName !== "drydock") {
    bathysphereStage.attachDrydockCanvas(null);
  }
}

function updateTelemetryHud(snapshot = null) {
  const upgrades = normalizeUpgrades(store.profile.upgrades);
  const totalXp = (store.profile.xp || 0) + (snapshot?.xpEarned || 0);
  const liveCredits = (store.profile.credits || 0) + (snapshot?.creditsEarned || 0);
  const rank = getCaptainRank(totalXp);

  const depth = snapshot ? snapshot.depthMeters : 0;
  const o2 = snapshot ? snapshot.oxygen : 100;
  const bat = snapshot ? snapshot.battery : 100;

  document.getElementById("hudDepthPill").textContent = snapshot ? `DEPTH: ${depth}M` : "DRYDOCK BAY";
  document.getElementById("hudRankPill").textContent = `RANK: ${rank.title.toUpperCase()}`;
  document.getElementById("hudStreakPill").textContent = `STREAK: ${snapshot?.streak || 0}X`;
  document.getElementById("hudCreditsText").textContent = `${liveCredits} CR`;

  const o2Fill = document.getElementById("o2BarFill");
  const batFill = document.getElementById("batBarFill");
  if (o2Fill) o2Fill.style.width = `${o2}%`;
  if (batFill) batFill.style.width = `${bat}%`;
  document.getElementById("o2PctText").textContent = `${o2}%`;
  document.getElementById("batPctText").textContent = `${bat}%`;

  document.body.dataset.alert = snapshot?.isBoss
    ? "leviathan"
    : o2 <= 28
      ? "critical"
      : "normal";

  bathysphereStage.setTelemetry({
    depthMeters: snapshot ? depth : 400,
    hullLevel: upgrades.hull,
    lightLevel: upgrades.floodlights,
    sonarLevel: upgrades.sonar,
    oxygen: o2,
    isBoss: Boolean(snapshot?.isBoss)
  });

  sonarScope.setState({
    staticActive: Boolean(snapshot?.staticActive),
    isBoss: Boolean(snapshot?.isBoss),
    locksOpen: snapshot?.state === STATES.LOCKS_OPEN || Boolean(snapshot?.isDirectTrueFalse),
    oxygen: o2,
    battery: bat
  });
}

function syncStaticOverlay() {
  const overlay = document.getElementById("sonarStaticOverlay");
  const timerEl = document.getElementById("sonarStaticTimer");
  const active = fsm.antiSpam.isStaticActive();
  sonarScope.setState({ staticActive: active });

  if (!active) {
    overlay.classList.add("hidden");
    if (staticIntervalId) {
      clearInterval(staticIntervalId);
      staticIntervalId = null;
    }
    return;
  }

  overlay.classList.remove("hidden");
  const remSec = (fsm.antiSpam.getStaticRemainingMs() / 1000).toFixed(1);
  timerEl.textContent = `${remSec}S`;
  if (!staticIntervalId) {
    staticIntervalId = setInterval(syncStaticOverlay, 80);
  }
}

function renderDrydock() {
  showView("drydock");
  updateTelemetryHud(null);
  drydockBay.render({
    dive: ZOO_DIVE,
    profile: store.profile,
    onShowcaseReady: (canvasEl) => bathysphereStage.attachDrydockCanvas(canvasEl),
    onBuyUpgrade: async (trackId) => {
      const res = await store.buyUpgrade(trackId);
      if (!res.ok) {
        audio.playBrassRattle();
        return;
      }
      audio.playDrydockWeld();
      bathysphereStage.triggerDrydockWeld();
      vfx.fireCutIn(
        `INSTALLED ${trackId.toUpperCase()} MK-${res.newLevel}!`,
        res.tier.title.toUpperCase(),
        "gold",
        1300
      );
      renderDrydock();
    },
    onLaunchDive: () => launchDive()
  });
}

function launchDive() {
  audio.startAmbience();
  audio.playSonarUnlock(true);
  const snap = fsm.startDive(ZOO_DIVE, store.profile.upgrades);
  showView("dive");
  renderDive(snap);
  vfx.fireCutIn("HATCH SEALED // DESCENDING", `${ZOO_DIVE.title.toUpperCase()} · 400M`, "cyan", 1300);
}

function renderDive(snapshot) {
  updateTelemetryHud(snapshot);
  logReader.render(snapshot, {
    onSentenceTap: (sentenceId, el) => handleSentenceTap(sentenceId, el)
  });
  depthLockDeck.render(snapshot, {
    onOptionClick: (idx, btn) => handleOptionClick(idx, btn)
  });
  toolBar.render(snapshot, {
    onUseTool: (toolId) => handleUseTool(toolId)
  });
  syncStaticOverlay();
}

function handleSentenceTap(sentenceId, el) {
  const res = fsm.tapSentence(sentenceId);
  if (res.ignored || res.alreadyFound || res.alreadyUnlocked) return;

  if (res.staticLocked) {
    audio.playBrassRattle();
    syncStaticOverlay();
    return;
  }

  // True/False statement questions: free reading highlight with zero drain or static
  if (res.referenceBookmark) {
    audio.playClick();
    renderDive(res.snapshot);
    return;
  }

  if (res.valid) {
    audio.playSonarUnlock(res.allFound);
    const deckEl = document.getElementById("depthLockDeckCard");

    if (res.snapshot.foundSentenceIds.length >= 2) {
      const firstId = res.snapshot.foundSentenceIds[0];
      const firstEl = document.querySelector(`.log-sentence[data-id="${firstId}"]`);
      vfx.fireSonarTether(firstEl, el, "#fbbf24");
    }
    vfx.fireSonarTether(el, deckEl, res.allFound ? "#22d3ee" : "#fbbf24");

    if (res.allFound) {
      vfx.fireCutIn(
        res.requiredCount > 1 ? "DUAL SONAR LINK LOCKED!" : "SONAR EVIDENCE LOCKED!",
        "BRASS DEPTH-GAUGE CLASPS RETRACTED",
        "cyan",
        1100
      );
    } else {
      vfx.showCommsToast(
        `LOG LINK 1 / ${res.requiredCount} ACQUIRED`,
        "Now tap the matching supporting sentence in the second Sonar Log panel to unlock the Repulsor!",
        "info",
        3400
      );
    }
    renderDive(res.snapshot);
    return;
  }

  // Gentle Pronoun Echo (Q2 tapping s4 containing 'They')
  if (res.gentleEcho) {
    audio.playSonarPing(0.09);
    vfx.showCommsToast("PRONOUN SONAR ECHO (-4% BAT)", res.hint, "warn", 4600);
    renderDive(res.snapshot);
    return;
  }

  // Irrelevant line tapped -> Drain Oxygen/Battery & trigger 2-second Sonar Interference Static!
  el.classList.add("wrong-flash");
  setTimeout(() => el.classList.remove("wrong-flash"), 650);
  audio.playSonarStaticBurst(0.42);
  audio.playHazardHit();
  vfx.shake(9, 280);

  if (res.bubbleSaved) {
    vfx.fireCutIn("DREADNOUGHT AIR BUBBLE!", "EMERGENCY HULL RESERVE DEPLOYED (+28% O2)", "gold", 1500);
  } else if (res.redHerringHint) {
    vfx.showCommsToast(
      `SONAR MISMATCH (-${res.o2Drain}% O2 / -${res.batDrain}% BAT)`,
      res.redHerringHint,
      "danger",
      4800
    );
  } else {
    vfx.showCommsToast(
      `IRRELEVANT LOG LINE (-${res.o2Drain}% O2 / -${res.batDrain}% BAT)`,
      `${(res.staticMs / 1000).toFixed(1)}s Sonar Interference Static triggered. Read the question carefully before tapping!`,
      "danger",
      3800
    );
  }

  if (res.surfaced) {
    triggerEmergencySurface(res.snapshot);
  } else {
    renderDive(res.snapshot);
  }
}

function handleOptionClick(idx, btn) {
  const res = fsm.attemptOption(idx);
  if (res.ignored) return;

  if (res.blocked) {
    audio.playBrassRattle();
    depthLockDeck.rattleLockedButton(btn);
    vfx.shake(5, 180);
    vfx.showCommsToast(
      "BRASS DEPTH-GAUGE LOCKED",
      res.rattle.batDrain > 0
        ? `Repeated locked clicks drained -${res.rattle.batDrain}% Battery! Tap the supporting sentence in the left Expedition Log first.`
        : "Tap the exact supporting sentence in the left Expedition Log to open the brass depth-gauge locks!",
      "warn",
      3500
    );
    if (res.surfaced) triggerEmergencySurface(res.snapshot);
    else updateTelemetryHud(res.snapshot);
    return;
  }

  if (res.reReadGated) {
    audio.playBrassRattle();
    vfx.showCommsToast("PRESSURE STABILIZING", "Re-read the highlighted evidence in the log for a moment before retrying.", "warn", 2100);
    return;
  }

  window.FunEngHub?.reportAnswer?.(!!res.correct);

  if (res.correct) {
    audio.playCorrectAction(res.snapshot.streak, res.isBossClear);
    bathysphereStage.triggerRepulsorBlast({ isBossKill: res.isBossClear });
    const rect = btn.getBoundingClientRect();
    vfx.burstParticles(rect.left + rect.width * 0.5, rect.top + rect.height * 0.5, "#34d399", 30);
    vfx.fireShockwave(rect.left + rect.width * 0.5, rect.top + rect.height * 0.5, "#fde68a", 190);

    if (res.isBossClear) {
      vfx.shake(12, 420);
      vfx.fireCutIn(
        "LEVIATHAN REPULSED!",
        `+${res.reward.credits} CR · TRENCH CAPSULE RECOVERED`,
        "gold",
        1600
      );
    } else {
      const nextQ = res.snapshot.question;
      vfx.fireCutIn(
        `DEPTH SURGE -> ${nextQ?.depthMeters || 3800}M`,
        nextQ?.mode === "LEVIATHAN_DUAL"
          ? "WARNING: MASSIVE SONAR CONTACT AT 3,800M!"
          : res.snapshot.isDirectTrueFalse
            ? `TRUE / FALSE CHECK · LOCKS AUTO-OPEN (+${res.reward.credits} CR)`
            : `+${res.reward.credits} CR · +${res.reward.o2Heal}% O2`,
        nextQ?.mode === "LEVIATHAN_DUAL" ? "danger" : "gold",
        1200
      );
    }

    if (res.explanation) {
      vfx.showCommsToast("SONAR LOG VERIFIED", res.explanation, "success", 4000);
    }

    if (res.completedDive) {
      completeDive();
    } else {
      renderDive(res.snapshot);
    }
    return;
  }

  // Wrong MC option chosen
  audio.playHazardHit();
  vfx.shake(10, 300);
  logReader.pulseEvidenceSentences(res.snapshot.foundSentenceIds);

  if (res.bubbleSaved) {
    vfx.fireCutIn("DREADNOUGHT AIR BUBBLE!", "HULL FAILSAFE RESTORED 28% OXYGEN", "gold", 1500);
  } else {
    vfx.showCommsToast(
      `NAVIGATION HAZARD (-${res.o2Drain}% O2 / -${res.batDrain}% BAT)`,
      "Incorrect action eliminated. Re-check the highlighted log evidence and choose carefully!",
      "danger",
      3800
    );
  }

  if (res.surfaced) {
    triggerEmergencySurface(res.snapshot);
  } else {
    renderDive(res.snapshot);
  }
}

function handleUseTool(toolId) {
  const res = fsm.useTool(toolId);
  if (!res.ok) {
    audio.playBrassRattle();
    return;
  }
  audio.playSonarUnlock(false);
  const messages = {
    spotlight: ["FLOODLIGHT SPOTLIGHT", "NON-TARGET LOG PARAGRAPHS DIMMED"],
    filter: ["SONAR DECOY FILTER", "1 INCORRECT OPTION ELIMINATED"],
    o2_scrub: ["BALLAST O2 SCRUBBER", "+20% OXYGEN RESERVE RESTORED"]
  };
  const [h, s] = messages[toolId] || ["SYSTEM ACTIVATED", ""];
  vfx.fireCutIn(h, s, "cyan", 1050);
  renderDive(res.snapshot);
}

function triggerEmergencySurface(snapshot) {
  updateTelemetryHud(snapshot);
  vfx.fireCutIn("OXYGEN DEPLETED // BALLAST BLOW", "REFILL TANKS AT CURRENT DEPTH CHECKPOINT", "danger", 1500);
  document.getElementById("emergencySurfaceModal").classList.remove("hidden");
}

async function completeDive() {
  const report = fsm.getAuditReport();
  const prevRankOrder = { S: 4, A: 3, B: 2, C: 1 };
  const prevBest = store.profile.completedDives?.[report.diveId] || "";
  const bestForDive =
    (prevRankOrder[report.grade] || 0) >= (prevRankOrder[prevBest] || 0) ? report.grade : prevBest;

  await store.save({
    xp: (store.profile.xp || 0) + report.xpEarned,
    credits: (store.profile.credits || 0) + report.creditsEarned,
    divesCleared: (store.profile.divesCleared || 0) + 1,
    bestGrade: bestForDive,
    bestDepth: Math.max(store.profile.bestDepth || 400, report.maxDepthMeters),
    completedDives: {
      ...(store.profile.completedDives || {}),
      [report.diveId]: bestForDive
    }
  });

  store.syncHubPoints(report.coinsEarned, report.diveId, report.xpEarned);

  showView("audit");
  updateTelemetryHud(null);
  salvageDossier.render(report, store.profile, {
    onReturnDrydock: () => renderDrydock(),
    onReplayDive: () => launchDive()
  });
}

function applyAccessibilityFromProfile() {
  const p = store.profile;
  document.body.classList.toggle("a11y-hyperlegible", Boolean(p.hyperlegible));
  document.body.classList.toggle("a11y-high-contrast", Boolean(p.highContrast));
  document.body.classList.toggle("a11y-reduced-motion", Boolean(p.reducedMotion));
  document.documentElement.style.setProperty("--log-font-scale", String(p.fontScale || 1));

  document.getElementById("btnHyperlegible")?.setAttribute("aria-pressed", String(Boolean(p.hyperlegible)));
  document.getElementById("btnHighContrast")?.setAttribute("aria-pressed", String(Boolean(p.highContrast)));
  document.getElementById("btnReducedMotion")?.setAttribute("aria-pressed", String(Boolean(p.reducedMotion)));

  bathysphereStage.setReducedMotion(Boolean(p.reducedMotion));
  vfx.setReducedMotion(Boolean(p.reducedMotion));

  audio.setMute(Boolean(p.muted));
  const btnAudio = document.getElementById("btnAudioMute");
  if (btnAudio) {
    btnAudio.textContent = p.muted ? "AUDIO MUTED" : "AUDIO ON";
    btnAudio.setAttribute("aria-pressed", String(Boolean(p.muted)));
  }
}

function wireHeaderControls() {
  document.getElementById("btnDrydockNav").addEventListener("click", () => {
    audio.playClick();
    renderDrydock();
  });

  document.getElementById("btnFontDown").addEventListener("click", () => {
    audio.playClick();
    const next = Math.max(0.9, Number(((store.profile.fontScale || 1) - 0.1).toFixed(2)));
    store.save({ fontScale: next }).then(applyAccessibilityFromProfile);
  });

  document.getElementById("btnFontUp").addEventListener("click", () => {
    audio.playClick();
    const next = Math.min(1.35, Number(((store.profile.fontScale || 1) + 0.1).toFixed(2)));
    store.save({ fontScale: next }).then(applyAccessibilityFromProfile);
  });

  document.getElementById("btnHyperlegible").addEventListener("click", () => {
    audio.playClick();
    store.save({ hyperlegible: !store.profile.hyperlegible }).then(applyAccessibilityFromProfile);
  });

  document.getElementById("btnHighContrast").addEventListener("click", () => {
    audio.playClick();
    store.save({ highContrast: !store.profile.highContrast }).then(applyAccessibilityFromProfile);
  });

  document.getElementById("btnReducedMotion").addEventListener("click", () => {
    audio.playClick();
    store.save({ reducedMotion: !store.profile.reducedMotion }).then(applyAccessibilityFromProfile);
  });

  document.getElementById("btnAudioMute").addEventListener("click", () => {
    store.save({ muted: !store.profile.muted }).then(applyAccessibilityFromProfile);
  });

  document.getElementById("btnRetryDepth").addEventListener("click", () => {
    audio.playSonarUnlock(true);
    document.getElementById("emergencySurfaceModal").classList.add("hidden");
    const snap = fsm.retryCheckpoint();
    if (snap) renderDive(snap);
  });

  document.getElementById("btnSurfaceDrydock").addEventListener("click", () => {
    audio.playClick();
    document.getElementById("emergencySurfaceModal").classList.add("hidden");
    renderDrydock();
  });
}

async function boot() {
  await store.init();
  mountHeaderIcons();
  applyAccessibilityFromProfile();
  wireHeaderControls();

  bathysphereStage.start();
  sonarScope.start();
  vfx.start();

  renderDrydock();
}

boot();
