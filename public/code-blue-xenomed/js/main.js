// main.js — Bootstrapper, Ward Preloader, FSM Wiring & Hub Sync for Code Blue: Xenomed
import { TriageFSM, STATES } from "./core/TriageFSM.js";
import { MedRecordStore } from "./core/MedRecordStore.js";
import { getRankForXp } from "./core/ClinicalMath.js";
import { AdaptiveWardAudio } from "./audio/AdaptiveWardAudio.js";
import { CommsSynth } from "./audio/CommsSynth.js";
import { EkgCanvas } from "./render/EkgCanvas.js";
import { HoloBayCanvas } from "./render/HoloBayCanvas.js";
import { ChartParser } from "./render/ChartParser.js";
import { TraumaCutInFX } from "./render/TraumaCutInFX.js";
import { TreatmentDeck } from "./ui/TreatmentDeck.js";
import { DiagnosticBar } from "./ui/DiagnosticBar.js";
import { ShiftSelect } from "./ui/ShiftSelect.js";
import { PostOpDossier } from "./ui/PostOpDossier.js";
import { getMedSpriteCanvas, renderMedSpriteToCanvas } from "./sprites/med-sprites.js";

const WARD_FILES = [
  "./wards/ward_01_orbital_flu.json",
  "./wards/ward_02_silicon_blight.json",
  "./wards/ward_03_outbreak_omega.json"
];

const store = new MedRecordStore();
const fsm = new TriageFSM();
const wardAudio = new AdaptiveWardAudio();
const comms = new CommsSynth(wardAudio);

const envCanvas = document.getElementById("envParallaxCanvas");
const bayCanvas = document.getElementById("holoBayCanvas");
const vfxCanvas = document.getElementById("vfxOverlayCanvas");
const ekgCanvasEl = document.getElementById("ekgCanvas");
const threadCanvas = document.getElementById("logicThreadCanvas");

const holoBay = new HoloBayCanvas(envCanvas, bayCanvas, vfxCanvas);
const ekg = new EkgCanvas(ekgCanvasEl, (stab) => wardAudio.playEkgBeep(stab));
const chartParser = new ChartParser(
  document.getElementById("chartScrollBody"),
  document.getElementById("chartTabs"),
  threadCanvas
);
const cutInFx = new TraumaCutInFX(
  document.getElementById("cutInBanner"),
  document.getElementById("chiefToast"),
  document.getElementById("appShell")
);

const treatmentDeck = new TreatmentDeck(document.getElementById("treatmentDeckCard"));
const diagnosticBar = new DiagnosticBar(document.getElementById("diagnosticBarCard"));
const shiftSelect = new ShiftSelect(document.getElementById("viewLobby"));
const postOpDossier = new PostOpDossier(document.getElementById("viewDossier"));

let wards = [];
let selectedWardId = "ward_01_orbital_flu";
let selectedSpecialty = "surgeon";
let lockoutTickId = null;
let inspectHandle = null;

function drawBrandCrest() {
  const c = document.getElementById("brandCrestCanvas");
  if (!c) return;
  const ctx = c.getContext("2d");
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(getMedSpriteCanvas("xenobiologist"), 0, 0, 44, 44);
}

function updateTopHud(snapshot = null) {
  const xp = (store.profile.xp || 0) + (snapshot?.xpEarned || 0);
  const rank = getRankForXp(xp);
  document.getElementById("hudRankPill").textContent = `RANK: ${rank.name.toUpperCase()}`;
  document.getElementById("hudStreakPill").textContent = `STREAK: ${snapshot?.streak || 0}x`;
  document.getElementById("hudXpPill").textContent = `XP: ${xp}`;

  const stab = snapshot ? snapshot.stability : 100;
  const fill = document.getElementById("stabilityBarFill");
  const pct = document.getElementById("stabilityPctText");
  if (fill) {
    fill.style.width = `${stab}%`;
    fill.style.background =
      stab < 25 ? "linear-gradient(90deg, #be123c, #f43f5e)"
        : stab < 55 ? "linear-gradient(90deg, #d97706, #fbbf24)"
          : "linear-gradient(90deg, #10b981, #34d399)";
  }
  if (pct) pct.textContent = `${stab}%`;

  const lighting = snapshot?.miracleFlowActive
    ? "flow"
    : stab < 25
      ? "critical"
      : stab < 55
        ? "tachy"
        : "stable";
  document.body.dataset.lighting = lighting;

  ekg.setStability(stab);
  wardAudio.updateTelemetry(stab, snapshot?.streak || 0);
  holoBay.setTelemetry({
    stability: stab,
    symptomZone: snapshot?.question?.symptomZone || "chest",
    wardId: snapshot?.ward?.id || selectedWardId
  });
}

function showView(name) {
  document.getElementById("viewLobby").classList.toggle("hidden", name !== "lobby");
  document.getElementById("viewTriage").classList.toggle("hidden", name !== "triage");
  document.getElementById("viewDossier").classList.toggle("hidden", name !== "dossier");
  document.getElementById("codeBlueModal").classList.add("hidden");
}

function renderLobby() {
  showView("lobby");
  updateTopHud(null);
  shiftSelect.render({
    wards,
    selectedWardId,
    selectedSpecialty,
    profile: store.profile,
    onSelectSpecialty: (id) => {
      comms.playClick();
      selectedSpecialty = id;
      store.save({ specialty: id });
      renderLobby();
    },
    onSelectWard: (id) => {
      comms.playClick();
      selectedWardId = id;
      renderLobby();
    },
    onInspectSprite: (id, title, desc) => {
      comms.playClick();
      openInspectModal(id, title, desc);
    },
    onStartShift: () => startSelectedShift()
  });
}

function openInspectModal(spriteId, title, desc) {
  const modal = document.getElementById("inspectModal");
  const canvas = document.getElementById("inspectStageCanvas");
  document.getElementById("inspectModalTitle").textContent = title;
  document.getElementById("inspectModalDesc").textContent = desc || "";
  if (inspectHandle) inspectHandle.stop();
  inspectHandle = renderMedSpriteToCanvas(spriteId, canvas, true);
  modal.classList.remove("hidden");
}

function closeInspectModal() {
  if (inspectHandle) {
    inspectHandle.stop();
    inspectHandle = null;
  }
  document.getElementById("inspectModal").classList.add("hidden");
}

function startSelectedShift() {
  const ward = wards.find((w) => w.id === selectedWardId) || wards[0];
  if (!ward) return;
  wardAudio.startMusic();
  comms.playUnlatch();
  const hasDefibGear = (store.profile.xp || 0) >= 300;
  const snap = fsm.startShift(ward, selectedSpecialty, { hasDefibGear });
  chartParser.activeTab = "all";
  document.getElementById("chartWardLabel").textContent = ward.title;
  showView("triage");
  renderTriage(snap);
  cutInFx.fireCutIn("SHIFT INITIATED", `${ward.title} · EXTRACT BIOMARKERS FIRST`, "cyan", 1200);
}

function updateLockoutOverlay() {
  const overlay = document.getElementById("scannerLockoutOverlay");
  const timerEl = document.getElementById("scannerLockoutTimer");
  if (!fsm.antiSpam.isChartLocked()) {
    overlay.classList.add("hidden");
    if (lockoutTickId) {
      clearInterval(lockoutTickId);
      lockoutTickId = null;
    }
    return;
  }
  overlay.classList.remove("hidden");
  const rem = (fsm.antiSpam.getLockoutRemainingMs() / 1000).toFixed(1);
  timerEl.textContent = `${rem}s`;
  if (!lockoutTickId) {
    lockoutTickId = setInterval(updateLockoutOverlay, 100);
  }
}

function renderTriage(snapshot) {
  updateTopHud(snapshot);
  const hasCompendiumGear = (store.profile.xp || 0) >= 700;

  chartParser.renderChart(snapshot, {
    hasCompendiumGear,
    onSentenceTap: (sentenceId, el) => handleSentenceTap(sentenceId, el)
  });

  treatmentDeck.render(snapshot, {
    onOptionClick: (idx, btn) => handleMcClick(idx, btn),
    onMultiSubmit: () => handleMultiSubmit()
  });

  diagnosticBar.render(snapshot, {
    onUseSkill: (skillId) => handleUseSkill(skillId)
  });

  updateLockoutOverlay();
}

function handleSentenceTap(sentenceId, el) {
  const res = fsm.tapSentence(sentenceId);
  if (res.ignored || res.alreadyFound) return;
  if (res.locked) {
    comms.playLatchRattle();
    updateLockoutOverlay();
    return;
  }

  if (res.valid) {
    comms.playUnlatch();
    const deckCard = document.getElementById("treatmentDeckCard");
    const rect = el.getBoundingClientRect();
    holoBay.burst(rect.left + rect.width / 2, rect.top + rect.height / 2, "#22d3ee", 26);

    // If dual-bed outbreak and 2 sentences found, link Bed A -> Bed B AND Deck!
    if (res.snapshot.foundSentenceIds.length >= 2) {
      const firstId = res.snapshot.foundSentenceIds[0];
      const firstEl = document.querySelector(`.sentence[data-id="${firstId}"]`);
      chartParser.fireLogicBeam(firstEl, el, "#fbbf24");
    }
    chartParser.fireLogicBeam(el, deckCard, "#22d3ee");

    if (res.hasty) {
      cutInFx.showChiefToast("MALPRACTICE RISK: UNREAD CHART", "Tapped under 1.5s dwell time — streak & S-rank bonus voided for this turn.", "amber");
    }

    if (res.allFound) {
      cutInFx.fireCutIn(
        "BIOMARKER LOCKED!",
        res.chargeAwarded ? "SAFETY LATCHES RETRACTED · +1 DIAGNOSTIC CHARGE" : "SAFETY LATCHES RETRACTED",
        "cyan"
      );
      if (res.miracleAutoSolve) {
        const auto = fsm.autoSolveMiracle();
        handleSubmissionOutcome(auto);
        return;
      }
    } else {
      cutInFx.showChiefToast("PARTIAL BIOMARKER EXTRACTED", "Locate the remaining supporting evidence sentence to unlatch the Containment Deck.", "cyan", 3200);
    }
    renderTriage(res.snapshot);
    return;
  }

  // Wrong sentence or Red Herring trap
  el.classList.add("wrong-tap");
  setTimeout(() => el.classList.remove("wrong-tap"), 700);
  comms.playWrongTrap();
  cutInFx.shake(9, 260);
  if (res.lockoutMs > 0) comms.playScannerSweep();

  if (res.defibSaved) {
    cutInFx.fireCutIn("DEFIBRILLATOR FAILSAFE!", "SHOCK DELIVERED — RESTORED TO 15% STABILITY", "gold", 1500);
  } else if (res.redHerringHint) {
    cutInFx.showChiefToast("ATTENDING CHIEF REBUTTAL (-15% STABILITY)", res.redHerringHint, "danger", 5000);
  } else {
    cutInFx.showChiefToast(
      `IRRELEVANT CHART LINE (-${res.damage}% STABILITY)`,
      res.lockoutMs ? `Bio-Scanner locked for ${(res.lockoutMs / 1000).toFixed(1)}s. Read carefully!` : "That sentence does not prove the current query.",
      "danger",
      3500
    );
  }

  if (res.flatline) {
    triggerCodeBlue(res.snapshot);
  } else {
    renderTriage(res.snapshot);
  }
}

function handleMcClick(idx, btn) {
  const res = fsm.attemptMcChoice(idx);
  if (res.ignored) return;

  if (res.blocked) {
    comms.playLatchRattle();
    treatmentDeck.rattleButton(btn);
    cutInFx.shake(6, 200);
    cutInFx.showChiefToast(
      "AUTHORIZATION DENIED — EXTRACT BIOMARKER FIRST",
      res.rattle.penalty
        ? `Repeated locked clicks triggered -${res.rattle.penalty}% Stability impatience penalty! Tap the chart evidence first.`
        : "Tap the exact supporting sentence(s) in the left medical chart to retract the safety latches.",
      "amber",
      3600
    );
    if (res.flatline) triggerCodeBlue(res.snapshot);
    else updateTopHud(res.snapshot);
    return;
  }

  if (res.reReadGated) {
    comms.playLatchRattle();
    cutInFx.showChiefToast("CONTRAINDICATION RE-READ GATE", "Re-examine the highlighted biomarker in the chart before retrying.", "amber", 2200);
    return;
  }

  if (res.multiToggle) {
    comms.playClick();
    renderTriage(res.snapshot);
    return;
  }

  handleSubmissionOutcome(res);
}

function handleMultiSubmit() {
  const res = fsm.submitMultiSelection();
  if (res.ignored) return;
  if (res.reReadGated) {
    comms.playLatchRattle();
    return;
  }
  handleSubmissionOutcome(res);
}

function handleSubmissionOutcome(res) {
  window.FunEngHub?.reportAnswer?.(!!res.correct);
  if (res.correct) {
    comms.playCorrectTreatment(res.snapshot.streak);
    const deckRect = document.getElementById("treatmentDeckCard").getBoundingClientRect();
    holoBay.burst(deckRect.left + deckRect.width / 2, deckRect.top + 80, "#34d399", 34);
    cutInFx.fireCutIn(
      "TREATMENT AUTHORIZED!",
      `+${res.reward.xp} XP · +${res.reward.heal}% STABILITY · ${res.reward.multiplier}x MULT`,
      "gold",
      1150
    );
    if (res.explanation) {
      cutInFx.showChiefToast("CLINICAL CONFIRMATION", res.explanation, "success", 4200);
    }

    if (res.completedWard) {
      finishWardShift();
    } else {
      renderTriage(res.snapshot);
    }
    return;
  }

  // Wrong unlocked MC
  comms.playWrongTrap();
  cutInFx.shake(11, 300);
  chartParser.pulseReRead(res.snapshot.foundSentenceIds);
  if (res.defibSaved) {
    cutInFx.fireCutIn("DEFIBRILLATOR FAILSAFE!", "FATAL BLOW CONVERTED TO 15% STABILITY", "gold", 1500);
  } else {
    cutInFx.showChiefToast(
      `CONTRAINDICATION ERROR (-${res.damage}% STABILITY)`,
      "Wrong option eliminated & XP halved. Re-read the pulsing cyan biomarker for 2.5s before retrying!",
      "danger",
      3800
    );
  }

  if (res.flatline) {
    triggerCodeBlue(res.snapshot);
  } else {
    renderTriage(res.snapshot);
  }
}

function handleUseSkill(skillId) {
  const res = fsm.useSkill(skillId);
  if (!res.ok) {
    comms.playLatchRattle();
    return;
  }
  comms.playHypospray();
  const labels = {
    stat_labs: ["ORDER STAT LABS", "IRRELEVANT CHART SECTIONS DIMMED TO 20%"],
    rule_out: ["RULE OUT DIFFERENTIAL", "2 INCORRECT TREATMENT OPTIONS ELIMINATED"],
    epinephrine: ["EPINEPHRINE PUSH", "+35% STABILITY & SCANNER LOCKOUT RESET"],
    miracle: ["MIRACLE SYNTHESIS", "SURGICAL FLOW ACTIVE — NEXT BIOMARKER AUTO-SOLVES (3x)"]
  };
  const [h, s] = labels[skillId] || ["SKILL ACTIVATED", ""];
  cutInFx.fireCutIn(h, s, skillId === "miracle" ? "gold" : "cyan", 1200);
  renderTriage(res.snapshot);
}

function triggerCodeBlue(snapshot) {
  updateTopHud(snapshot);
  cutInFx.fireCutIn("CODE BLUE — FLATLINE", "PATIENT STABILITY REACHED 0%", "danger", 1500);
  document.getElementById("codeBlueModal").classList.remove("hidden");
}

async function finishWardShift() {
  const report = fsm.getAuditReport();
  const prevXp = store.profile.xp || 0;
  const completedWards = { ...(store.profile.completedWards || {}), [report.wardId]: report.grade };
  await store.save({
    xp: prevXp + report.xpEarned,
    totalCasesCleared: (store.profile.totalCasesCleared || 0) + 1,
    bestScore: Math.max(store.profile.bestScore || 0, report.xpEarned),
    completedWards
  });
  store.syncHubPoints(report.coinsEarned, report.wardId, report.xpEarned);

  showView("dossier");
  updateTopHud(fsm.getSnapshot());
  postOpDossier.render(report, fsm.ward, {
    onReturnLobby: () => renderLobby(),
    onReplay: () => startSelectedShift()
  });
}

function wireControls() {
  document.getElementById("btnHomeLobby").addEventListener("click", () => {
    comms.playClick();
    renderLobby();
  });

  const btnHyper = document.getElementById("btnHyperlegible");
  btnHyper.addEventListener("click", () => {
    const next = !document.body.classList.contains("a11y-hyperlegible");
    document.body.classList.toggle("a11y-hyperlegible", next);
    btnHyper.setAttribute("aria-pressed", String(next));
    store.save({ hyperlegible: next });
  });

  const btnContrast = document.getElementById("btnHighContrast");
  btnContrast.addEventListener("click", () => {
    const next = !document.body.classList.contains("a11y-high-contrast");
    document.body.classList.toggle("a11y-high-contrast", next);
    btnContrast.setAttribute("aria-pressed", String(next));
    store.save({ highContrast: next });
  });

  const btnAudio = document.getElementById("btnAudioMute");
  btnAudio.addEventListener("click", () => {
    const nextMuted = !wardAudio.muted;
    wardAudio.setMute(nextMuted);
    btnAudio.textContent = nextMuted ? "AUDIO MUTED" : "AUDIO ON";
    btnAudio.setAttribute("aria-pressed", String(nextMuted));
    store.save({ muted: nextMuted });
  });

  document.getElementById("btnRetryCheckpoint").addEventListener("click", () => {
    comms.playHypospray();
    document.getElementById("codeBlueModal").classList.add("hidden");
    const snap = fsm.retryCheckpoint();
    renderTriage(snap);
  });

  document.getElementById("btnFlatlineLobby").addEventListener("click", () => {
    document.getElementById("codeBlueModal").classList.add("hidden");
    renderLobby();
  });

  document.getElementById("btnCloseInspect").addEventListener("click", closeInspectModal);
  document.getElementById("inspectModal").addEventListener("click", (e) => {
    if (e.target.id === "inspectModal") closeInspectModal();
  });
}

async function boot() {
  await store.init();
  selectedSpecialty = store.profile.specialty || "surgeon";
  if (store.profile.hyperlegible) document.body.classList.add("a11y-hyperlegible");
  if (store.profile.highContrast) document.body.classList.add("a11y-high-contrast");
  if (store.profile.muted) {
    wardAudio.setMute(true);
    document.getElementById("btnAudioMute").textContent = "AUDIO MUTED";
  }

  drawBrandCrest();
  wireControls();
  holoBay.start();
  ekg.start();

  const loaded = await Promise.all(
    WARD_FILES.map((url) => fetch(url).then((r) => r.json()))
  );
  wards = loaded;
  selectedWardId = wards[0]?.id || "ward_01_orbital_flu";
  renderLobby();
}

boot();
