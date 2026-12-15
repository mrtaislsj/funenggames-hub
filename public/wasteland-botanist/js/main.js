// main.js - Wasteland Botanist Application Bootstrap & 60fps Canvas Loop
// Strict Zero-SVG, Zero-Emoji module

import { MAY_ALICE_EXPEDITION } from "../data/passage_may_alice.js";
import { BotanistAudio } from "./audio/BotanistAudio.js";
import { BotanistFSM, STATES } from "./core/BotanistFSM.js";
import { getBotanistRank } from "./core/BotanistMath.js";
import { BotanistStore } from "./core/BotanistStore.js";
import { BioScannerCanvas } from "./render/BioScannerCanvas.js";
import { createIconCanvas, drawBrandCrest } from "./render/BotanistSpriteAtlas.js";
import { JournalReader } from "./render/JournalReader.js";
import { OutpostCanvas } from "./render/OutpostCanvas.js";
import { VfxEngine } from "./render/VfxEngine.js";
import { BotanistToolBar } from "./ui/BotanistToolBar.js";
import { HarvestDossier } from "./ui/HarvestDossier.js";
import { OutpostHub } from "./ui/OutpostHub.js";
import { VaultLatchDeck } from "./ui/VaultLatchDeck.js";

const store = new BotanistStore();
const fsm = new BotanistFSM();
const audio = new BotanistAudio();

const els = {
  brandCrest: document.getElementById("brandCrestCanvas"),
  iconWater: document.getElementById("iconSlotWater"),
  iconSoil: document.getElementById("iconSlotSoil"),
  iconCredits: document.getElementById("iconSlotCredits"),
  waterFill: document.getElementById("waterBarFill"),
  waterPct: document.getElementById("waterPctText"),
  soilFill: document.getElementById("soilBarFill"),
  soilPct: document.getElementById("soilPctText"),
  biomePill: document.getElementById("hudBiomePill"),
  rankPill: document.getElementById("hudRankPill"),
  streakPill: document.getElementById("hudStreakPill"),
  creditsText: document.getElementById("hudCreditsText"),

  btnOutpostNav: document.getElementById("btnOutpostNav"),
  btnFontDown: document.getElementById("btnFontDown"),
  btnFontUp: document.getElementById("btnFontUp"),
  btnHyperlegible: document.getElementById("btnHyperlegible"),
  btnHighContrast: document.getElementById("btnHighContrast"),
  btnReducedMotion: document.getElementById("btnReducedMotion"),
  btnAudioMute: document.getElementById("btnAudioMute"),

  viewOutpost: document.getElementById("viewOutpost"),
  viewField: document.getElementById("viewField"),
  viewDossier: document.getElementById("viewDossier"),

  envCanvas: document.getElementById("envParallaxCanvas"),
  threadCanvas: document.getElementById("logicThreadCanvas"),
  vfxCanvas: document.getElementById("vfxOverlayCanvas"),
  outpostCanvas: document.getElementById("outpostCanvas"),
  bioScannerCanvas: document.getElementById("bioScannerCanvas"),
  inspectorText: document.getElementById("inspectorText"),

  journalMeta: document.getElementById("journalHeaderMeta"),
  journalBody: document.getElementById("journalScrollBody"),
  contamOverlay: document.getElementById("contaminationOverlay"),
  contamTimer: document.getElementById("contaminationTimer"),
  contamReason: document.getElementById("contaminationReason"),

  vaultDeck: document.getElementById("vaultLatchDeckCard"),
  toolBar: document.getElementById("botanistToolBarCard"),

  cutInBanner: document.getElementById("cutInBanner"),
  commsToast: document.getElementById("commsToast"),
  refillModal: document.getElementById("emergencyRefillModal"),
  btnRefillResume: document.getElementById("btnRefillResume"),
  btnReturnOutpostModal: document.getElementById("btnReturnOutpostModal")
};

let toastTimer = null;
let cutInTimer = null;

function showToast(msg, duration = 2900) {
  if (!els.commsToast || !msg) return;
  els.commsToast.textContent = msg;
  els.commsToast.classList.remove("hidden");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    els.commsToast.classList.add("hidden");
  }, duration);
}

function triggerCutIn(headline, sub, theme = "emerald") {
  if (!els.cutInBanner) return;
  els.cutInBanner.dataset.theme = theme;
  const h = els.cutInBanner.querySelector(".cutin-headline");
  const s = els.cutInBanner.querySelector(".cutin-sub");
  if (h) h.textContent = headline;
  if (s) s.textContent = sub;
  els.cutInBanner.classList.add("active");
  clearTimeout(cutInTimer);
  cutInTimer = setTimeout(() => {
    els.cutInBanner.classList.remove("active");
  }, 1150);
}

function triggerRationShake() {
  if (store.profile.reducedMotion) return;
  document.body.classList.remove("ration-shake");
  void document.body.offsetWidth;
  document.body.classList.add("ration-shake");
}

const outpostRenderer = new OutpostCanvas({
  outpostCanvas: els.outpostCanvas,
  envCanvas: els.envCanvas,
  onInspectPlot: (plot, isRestored) => {
    if (!els.inspectorText || !plot) return;
    els.inspectorText.textContent = isRestored
      ? `${plot.sectorCode} [${plot.name}]: ${plot.summary}`
      : `${plot.sectorCode} [BLIGHTED SOIL]: Solve Vault 0${plot.index + 1} to cultivate ${plot.name}.`;
  }
});

const bioScanner = new BioScannerCanvas(els.bioScannerCanvas);
const vfx = new VfxEngine({
  threadCanvas: els.threadCanvas,
  vfxCanvas: els.vfxCanvas
});

const journalReader = new JournalReader({
  scrollBodyEl: els.journalBody,
  metaEl: els.journalMeta,
  overlayEl: els.contamOverlay,
  timerEl: els.contamTimer,
  reasonEl: els.contamReason,
  onSentenceTap: (sentenceId, sentenceEl, evt) => handleSentenceTap(sentenceId, sentenceEl, evt)
});

const outpostHub = new OutpostHub({
  containerEl: els.viewOutpost,
  onLaunch: () => launchExpedition(),
  onBuyUpgrade: async (trackId) => {
    const res = await store.buyUpgrade(trackId);
    if (res.ok) {
      audio.playLatchOpen();
      showToast(`OUTPOST UPGRADED // System advanced to Level ${res.newLevel}!`);
      syncAllViews();
    } else {
      showToast(res.reason || "Insufficient Seed Credits.");
    }
  }
});

const vaultDeck = new VaultLatchDeck({
  containerEl: els.vaultDeck,
  onSelectOption: (optionIndex, btnEl) => handleOptionAttempt(optionIndex, btnEl)
});

const toolBar = new BotanistToolBar({
  containerEl: els.toolBar,
  onMyceliumPulse: () => {
    const res = fsm.useMyceliumPulse();
    if (res.ok) {
      audio.playPulseScan();
      showToast(res.message);
      syncAllViews();
    } else {
      showToast(res.reason);
    }
  },
  onBlightFilter: () => {
    const res = fsm.useBlightFilter();
    if (res.ok) {
      audio.playPulseScan();
      showToast(res.message);
      syncAllViews();
    } else {
      showToast(res.reason);
    }
  }
});

const harvestDossier = new HarvestDossier({
  containerEl: els.viewDossier,
  onReplay: () => launchExpedition(),
  onReturnOutpost: () => {
    fsm.returnToOutpost();
    syncAllViews();
  }
});

function launchExpedition() {
  vfx.clearTether();
  journalReader.mountExpedition(MAY_ALICE_EXPEDITION);
  const snap = fsm.startExpedition(
    MAY_ALICE_EXPEDITION,
    store.profile.upgrades,
    store.profile.unlockedHeirlooms
  );
  audio.playPulseScan();
  if (els.inspectorText) {
    els.inspectorText.textContent =
      "PLOT 01 TARGETED: Tap proving diary evidence in 'May and Alice' to unlatch Dew-Moss spores.";
  }
  syncAllViews(snap);
}

function handleSentenceTap(sentenceId, sentenceEl, evt) {
  const res = fsm.tapSentence(sentenceId);
  const cx = evt?.clientX || window.innerWidth * 0.35;
  const cy = evt?.clientY || window.innerHeight * 0.5;

  if (res.contaminationLocked || res.blocked || res.ignored) return;

  if (res.referenceBookmark) {
    syncAllViews(res.snapshot);
    return;
  }

  if (res.valid) {
    audio.playLatchOpen();
    vfx.spawnPollenBurst(cx, cy, 28);
    if (res.allFound) {
      vfx.connectMyceliumTether(sentenceEl, els.vaultDeck, 2800);
      triggerCutIn(
        "SEED-VAULT LATCHES RETRACTED!",
        "SOIL EVIDENCE VERIFIED -- SELECT YOUR PLANTING CHOICE",
        "emerald"
      );
    }
    showToast(res.message);
    syncAllViews(res.snapshot);
    return;
  }

  // Wrong / careless tap -> Freshwater Rations drained + 2-second Soil Contamination lockout
  audio.playContaminationBuzz();
  triggerRationShake();
  vfx.spawnContaminationSparks(cx, cy);
  showToast(`${res.message} (-${res.waterDrain}% H2O // 2.0s Soil Contamination Lockout)`);
  syncAllViews(res.snapshot, res.message);
}

async function handleOptionAttempt(optionIndex, btnEl) {
  const prevQuestion = fsm.currentQuestion;
  const res = fsm.attemptOption(optionIndex);

  if (res.blocked) {
    audio.playContaminationBuzz();
    triggerRationShake();
    showToast(res.reason || "Seed-Vault Latches are still locked! Tap proving diary evidence first.");
    return;
  }

  const rect = btnEl?.getBoundingClientRect();
  const bx = rect ? rect.left + rect.width / 2 : window.innerWidth * 0.65;
  const by = rect ? rect.top + rect.height / 2 : window.innerHeight * 0.6;

  if (res.correct) {
    vfx.clearTether();
    audio.playBiomeSprout();
    vfx.spawnPollenBurst(bx, by, 30);

    if (res.grownBiome) {
      const coords = outpostRenderer.getPlotCanvasCoords(res.grownBiome.index);
      vfx.spawnBiomeBloomOnCanvas(els.outpostCanvas, coords.x, coords.y, res.grownBiome.accentColor);
      if (els.inspectorText) {
        els.inspectorText.textContent = `GROWN! ${res.grownBiome.sectorCode} [${res.grownBiome.name}]: ${res.grownBiome.summary}`;
      }
    }

    if (res.unlockedHeirloom) {
      audio.playHeirloomUnlock();
      triggerCutIn(
        `RARE HEIRLOOM UNLOCKED: ${res.unlockedHeirloom.name.toUpperCase()}!`,
        "PASSIVE INFERENCE RESONANCE ADDED TO SEED VAULT",
        "gold"
      );
    } else if (res.grownBiome) {
      triggerCutIn(
        `BIOME GROWN: ${res.grownBiome.name.toUpperCase()}!`,
        `+${res.reward.credits} SEED CREDITS  //  STREAK ${res.snapshot.streak}X`,
        "emerald"
      );
    }

    showToast(`VERIFIED: ${res.explanation}`, 3400);

    if (res.expeditionComplete) {
      await finalizeHarvestRun();
      return;
    }

    if (res.snapshot.skipEvidence) {
      showToast(
        `STAGE ${res.snapshot.question.number}: True/False Statement Audit -- Latches auto-opened!`,
        3200
      );
    }
    syncAllViews(res.snapshot);
    return;
  }

  // Wrong multiple-choice selection
  audio.playContaminationBuzz();
  triggerRationShake();
  vfx.spawnContaminationSparks(bx, by);
  showToast(
    `${res.message} (-${res.waterDrain}% H2O${prevQuestion ? ` // Re-read Entry for Q${prevQuestion.number}` : ""})`
  );
  syncAllViews(res.snapshot);
}

async function finalizeHarvestRun() {
  audio.playHarvestFanfare();
  const summary = fsm.getHarvestSummary();
  const gradeRank = { S: 4, A: 3, B: 2, C: 1 };
  const prevBest = store.profile.bestGrade || "";
  const bestGrade =
    (gradeRank[summary.grade] || 0) >= (gradeRank[prevBest] || 0) ? summary.grade : prevBest;

  await store.save({
    xp: (store.profile.xp || 0) + summary.xpEarned,
    credits: (store.profile.credits || 0) + summary.creditsEarned,
    harvestsCleared: (store.profile.harvestsCleared || 0) + 1,
    bestGrade,
    bestRestorationPct: Math.max(store.profile.bestRestorationPct || 0, summary.restorationPct),
    unlockedHeirlooms: summary.unlockedHeirlooms.map((h) => h.id),
    restoredBiomeIds: summary.biomesRestored.map((b) => b.id),
    completedExpeditions: {
      [MAY_ALICE_EXPEDITION.id]: {
        grade: summary.grade,
        clearedAt: Date.now()
      }
    }
  });

  const syncRes = await store.syncHubPoints(
    summary.coinsEarned,
    MAY_ALICE_EXPEDITION.id,
    summary.xpEarned
  );

  syncAllViews(fsm.getSnapshot());
  harvestDossier.render(summary, syncRes);
}

function updateTopHud(snap) {
  const isField = snap.state === STATES.EVIDENCE_SCAN || snap.state === STATES.VAULT_OPEN || snap.state === STATES.EMERGENCY_REFILL;
  const waterVal = isField ? snap.freshwater : 100;
  const soilVal = isField ? snap.soilVitality : 100;

  if (els.waterFill) els.waterFill.style.width = `${waterVal}%`;
  if (els.waterPct) els.waterPct.textContent = `${waterVal}%`;
  if (els.soilFill) els.soilFill.style.width = `${soilVal}%`;
  if (els.soilPct) els.soilPct.textContent = `${soilVal}%`;

  if (els.biomePill) {
    els.biomePill.textContent = isField
      ? `BIOMES: ${snap.restoredBiomes.length}/10 (${snap.restorationPct}%)`
      : `OUTPOST RESTORED: ${(store.profile.restoredBiomeIds || []).length}/10`;
  }

  const totalXp = (store.profile.xp || 0) + (isField ? snap.xpEarned : 0);
  if (els.rankPill) els.rankPill.textContent = `RANK: ${getBotanistRank(totalXp)}`;
  if (els.streakPill) els.streakPill.textContent = `STREAK: ${isField ? snap.streak : 0}X`;

  const displayCredits = (store.profile.credits || 0) + (isField ? snap.creditsEarned : 0);
  if (els.creditsText) els.creditsText.textContent = `${displayCredits} SEEDS`;
}

function applyAccessibilityFlags() {
  const p = store.profile;
  document.documentElement.style.setProperty("--journal-font-scale", String(p.fontScale || 1));
  document.body.classList.toggle("hyperlegible", Boolean(p.hyperlegible));
  document.body.classList.toggle("high-contrast", Boolean(p.highContrast));
  document.body.classList.toggle("reduced-motion", Boolean(p.reducedMotion));

  outpostRenderer.setReducedMotion(Boolean(p.reducedMotion));
  bioScanner.setReducedMotion(Boolean(p.reducedMotion));
  vfx.setReducedMotion(Boolean(p.reducedMotion));
  audio.setMuted(Boolean(p.muted));

  if (els.btnHyperlegible) els.btnHyperlegible.setAttribute("aria-pressed", String(Boolean(p.hyperlegible)));
  if (els.btnHighContrast) els.btnHighContrast.setAttribute("aria-pressed", String(Boolean(p.highContrast)));
  if (els.btnReducedMotion) els.btnReducedMotion.setAttribute("aria-pressed", String(Boolean(p.reducedMotion)));
  if (els.btnAudioMute) {
    els.btnAudioMute.setAttribute("aria-pressed", String(!p.muted));
    els.btnAudioMute.textContent = p.muted ? "AUDIO OFF" : "AUDIO ON";
  }
}

function syncAllViews(snapshot = fsm.getSnapshot(), lockoutReason = "") {
  updateTopHud(snapshot);
  outpostRenderer.syncState(snapshot);
  bioScanner.syncState(snapshot);

  const inOutpost = snapshot.state === STATES.OUTPOST;
  const inDossier = snapshot.state === STATES.HARVEST_AUDIT;
  const inField = !inOutpost && !inDossier;

  els.viewOutpost?.classList.toggle("hidden", !inOutpost);
  els.viewField?.classList.toggle("hidden", !inField);
  els.viewDossier?.classList.toggle("hidden", !inDossier);
  els.refillModal?.classList.toggle("hidden", snapshot.state !== STATES.EMERGENCY_REFILL);

  if (inOutpost) {
    outpostRenderer.setCareerBiomes(store.profile.restoredBiomeIds);
    outpostHub.render(store.profile);
  } else if (inField) {
    journalReader.syncState(snapshot, lockoutReason);
    vaultDeck.render(snapshot);
    toolBar.render(snapshot);
  }
}

function mountHeaderSprites() {
  drawBrandCrest(els.brandCrest);
  const waterIcon = createIconCanvas("water", 18);
  const soilIcon = createIconCanvas("soil", 18);
  const seedIcon = createIconCanvas("seed_credit", 18);
  if (waterIcon && els.iconWater) els.iconWater.replaceChildren(waterIcon);
  if (soilIcon && els.iconSoil) els.iconSoil.replaceChildren(soilIcon);
  if (seedIcon && els.iconCredits) els.iconCredits.replaceChildren(seedIcon);
}

function bindGlobalControls() {
  els.btnOutpostNav?.addEventListener("click", () => {
    vfx.clearTether();
    fsm.returnToOutpost();
    syncAllViews();
  });

  els.btnFontDown?.addEventListener("click", async () => {
    const next = Math.max(0.85, Number(((store.profile.fontScale || 1) - 0.1).toFixed(2)));
    await store.save({ fontScale: next });
    applyAccessibilityFlags();
  });

  els.btnFontUp?.addEventListener("click", async () => {
    const next = Math.min(1.45, Number(((store.profile.fontScale || 1) + 0.1).toFixed(2)));
    await store.save({ fontScale: next });
    applyAccessibilityFlags();
  });

  els.btnHyperlegible?.addEventListener("click", async () => {
    await store.save({ hyperlegible: !store.profile.hyperlegible });
    applyAccessibilityFlags();
  });

  els.btnHighContrast?.addEventListener("click", async () => {
    await store.save({ highContrast: !store.profile.highContrast });
    applyAccessibilityFlags();
  });

  els.btnReducedMotion?.addEventListener("click", async () => {
    await store.save({ reducedMotion: !store.profile.reducedMotion });
    applyAccessibilityFlags();
  });

  els.btnAudioMute?.addEventListener("click", async () => {
    await store.save({ muted: !store.profile.muted });
    applyAccessibilityFlags();
  });

  els.btnRefillResume?.addEventListener("click", () => {
    audio.playLatchOpen();
    const snap = fsm.resumeFromEmergencyRefill();
    showToast("RESERVE MIST-CISTERN OPENED // 75% Freshwater Rations restored!");
    syncAllViews(snap);
  });

  els.btnReturnOutpostModal?.addEventListener("click", () => {
    fsm.returnToOutpost();
    syncAllViews();
  });

  window.addEventListener("keydown", (evt) => {
    if (fsm.state !== STATES.VAULT_OPEN) return;
    const key = evt.key.toLowerCase();
    const map = { "1": 0, "2": 1, "3": 2, "4": 3, a: 0, b: 1, c: 2, d: 3 };
    if (Object.prototype.hasOwnProperty.call(map, key)) {
      const idx = map[key];
      const btn = els.vaultDeck?.querySelector(`[data-option-index="${idx}"]`);
      handleOptionAttempt(idx, btn);
    }
  });
}

function startRenderLoop() {
  let wasContaminated = false;
  const tick = (ts) => {
    const now = Date.now();
    const rem = fsm.antiSpam.getContaminationRemainingMs(now);
    if (rem > 0) {
      wasContaminated = true;
      journalReader.updateLockoutClock(rem);
      outpostRenderer.contaminationActive = true;
      bioScanner.contaminationActive = true;
    } else if (wasContaminated) {
      wasContaminated = false;
      journalReader.updateLockoutClock(0);
      outpostRenderer.contaminationActive = false;
      bioScanner.contaminationActive = false;
    }

    outpostRenderer.renderFrame(ts);
    bioScanner.renderFrame(ts);
    vfx.renderFrame(ts);
    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
}

async function boot() {
  mountHeaderSprites();
  bindGlobalControls();
  await store.init();
  applyAccessibilityFlags();
  syncAllViews();
  startRenderLoop();
}

boot();
