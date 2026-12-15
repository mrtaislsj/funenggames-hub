// main.js - 60fps Multi-Canvas Loop, Interactive Wire Snipping, Audio, Accessibility & FunEngHub Coin Sync
// Strict Zero-SVG, Zero-Emoji module

import { WIRE_CHANNELS } from "../data/prepositions_p3.js";
import { VaultAudio } from "./audio/VaultAudio.js";
import { DefusalFSM, STATES } from "./core/DefusalFSM.js";
import { VaultStore, getOperativeRank } from "./core/VaultStore.js";
import { CircuitBoardCanvas } from "./render/CircuitBoardCanvas.js";
import { createPixelIcon, drawVaultCrest } from "./render/VaultSpriteAtlas.js";
import { VaultBgCanvas } from "./render/VaultBgCanvas.js";
import { VfxEngine } from "./render/VfxEngine.js";
import { BriefingView } from "./ui/BriefingView.js";
import { ConsolePanel } from "./ui/ConsolePanel.js";
import { DebriefView } from "./ui/DebriefView.js";

const store = new VaultStore();
const fsm = new DefusalFSM();
const audio = new VaultAudio();

const vaultBg = new VaultBgCanvas(document.getElementById("vaultBgCanvas"));
const vfx = new VfxEngine({
  vfxCanvas: document.getElementById("vfxOverlayCanvas"),
  shellEl: document.getElementById("appShell"),
  cutInEl: document.getElementById("cutInBanner"),
  toastEl: document.getElementById("operativeToast")
});

let lastRunConfig = { difficultyId: "operative", sectorFilter: "all" };

const circuitBoard = new CircuitBoardCanvas(document.getElementById("circuitBoardCanvas"), {
  onWireSelect: (wireIdx) => handleWireSnip(wireIdx),
  onWireHover: (wireIdx) => {
    if (wireIdx >= 0) audio.playHoverClick();
    consolePanel.highlightCanvasHoveredWire(wireIdx);
  }
});

const briefingView = new BriefingView(document.getElementById("viewBriefing"), {
  onHover: () => audio.playHoverClick(),
  onSelectDifficulty: async (diffId) => {
    await store.save({ preferredDifficulty: diffId });
    briefingView.render(store.profile);
  },
  onStartOperation: (cfg) => launchOperation(cfg)
});

const consolePanel = new ConsolePanel(document.getElementById("consoleMount"), {
  onWireSnip: (wireIdx) => handleWireSnip(wireIdx),
  onNextCircuit: () => handleAdvanceCircuit(),
  onTerminalHover: (wireIdx) => {
    if (wireIdx >= 0) audio.playHoverClick();
    circuitBoard.setExternalHover(wireIdx);
  }
});

const debriefView = new DebriefView(document.getElementById("viewDebrief"), {
  onReplay: () => launchOperation(lastRunConfig),
  onReturnDossier: () => returnToBriefing()
});

function mountHudIcons() {
  drawVaultCrest(document.getElementById("brandCrestCanvas"));
  const slots = [
    ["iconSlotClock", "clock"],
    ["iconSlotHazard", "hazard"],
    ["iconSlotStreak", "streak"],
    ["iconSlotCoin", "coin"]
  ];
  for (const [id, kind] of slots) {
    const el = document.getElementById(id);
    if (el && !el.hasChildNodes()) {
      el.appendChild(createPixelIcon(kind, 16));
    }
  }
}

function showView(viewKey) {
  document.getElementById("viewBriefing").classList.toggle("hidden", viewKey !== "briefing");
  document.getElementById("viewDefusal").classList.toggle("hidden", viewKey !== "defusal");
  document.getElementById("viewDebrief").classList.toggle("hidden", viewKey !== "debrief");
  document.getElementById("overtimeModal").classList.add("hidden");
}

function updateTopHud(snapshot) {
  const snap = snapshot || fsm.getSnapshot();
  document.body.dataset.alert = snap.state === STATES.BRIEFING || snap.state === STATES.DEBRIEF ? "normal" : snap.alertLevel;

  const clockFill = document.getElementById("clockBarFill");
  const clockText = document.getElementById("hudClockText");
  if (clockFill) clockFill.style.width = `${snap.clockPct.toFixed(1)}%`;
  if (clockText) clockText.textContent = `${snap.remainingSec.toFixed(1)}S`;

  const hazardPill = document.getElementById("hudHazardPill");
  const hazardText = document.getElementById("hudHazardText");
  if (hazardPill) hazardPill.dataset.mult = String(snap.clockMultiplier);
  if (hazardText) hazardText.textContent = `SPEED: ${snap.clockMultiplier}X`;

  const nodePill = document.getElementById("hudNodePill");
  if (nodePill) {
    if (snap.state === STATES.BRIEFING) {
      nodePill.textContent = "DOSSIER";
    } else if (snap.state === STATES.DEBRIEF) {
      nodePill.textContent = "VAULT CLEARED";
    } else {
      nodePill.textContent = `NODE ${snap.currentIndex + 1}/${snap.totalCircuits}`;
    }
  }

  const streakText = document.getElementById("hudStreakText");
  if (streakText) streakText.textContent = `STREAK: ${snap.streak}X`;

  const rankText = document.getElementById("hudRankText");
  if (rankText) rankText.textContent = getOperativeRank(store.profile.xp || 0);

  const coinsText = document.getElementById("hudCoinsText");
  if (coinsText) coinsText.textContent = `${store.profile.totalCoinsSynced || 0} COINS`;

  const pcbSector = document.getElementById("pcbSectorLabel");
  if (pcbSector && snap.sector) {
    pcbSector.textContent = `${snap.sector.code} // ${snap.sector.title}`;
  }
  const pcbScore = document.getElementById("pcbScoreLabel");
  if (pcbScore) pcbScore.textContent = `SCORE: ${snap.score} PTS`;

  vaultBg.setTelemetry({
    alertLevel: document.body.dataset.alert,
    clockMultiplier: snap.clockMultiplier,
    reducedMotion: store.profile.reducedMotion
  });
}

function launchOperation(cfg = {}) {
  lastRunConfig = {
    difficultyId: cfg.difficultyId || store.profile.preferredDifficulty || "operative",
    sectorFilter: cfg.sectorFilter || "all"
  };
  const snap = fsm.startOperation(lastRunConfig);
  circuitBoard.setExternalHover(-1);
  circuitBoard.syncSnapshot(snap);
  showView("defusal");
  consolePanel.render(snap);
  updateTopHud(snap);
  vfx.fireCutIn(
    `${snap.sector.code} // ${snap.sector.title}`,
    `SNIP THE CORRECT PREPOSITION WIRE (${snap.totalCircuits} CIRCUITS)`,
    "emerald",
    1300
  );
}

function returnToBriefing() {
  const snap = fsm.resetToBriefing();
  circuitBoard.syncSnapshot(snap);
  showView("briefing");
  briefingView.render(store.profile);
  updateTopHud(snap);
}

function handleWireSnip(wireIndex) {
  const res = fsm.snipWire(wireIndex);
  if (!res.ok) return;

  circuitBoard.setExternalHover(-1);
  circuitBoard.syncSnapshot(res.snapshot);
  circuitBoard.triggerSnipAnimation({
    chosenIndex: wireIndex,
    correctIndex: res.record.correctIndex,
    correct: res.correct
  });

  const pos = circuitBoard.getWireMidpointScreenPos(wireIndex) || {
    x: window.innerWidth * 0.36,
    y: window.innerHeight * 0.48
  };

  if (res.correct) {
    audio.playWireSnip(res.isLastCircuit);
    const wireHex = WIRE_CHANNELS[wireIndex]?.hex || "#10b981";
    vfx.spawnWireSparks(pos.x, pos.y, wireHex, 30);
    vfx.spawnWireSparks(pos.x, pos.y, "#6ee7b7", 14);

    if (res.prevMultiplier > res.clockMultiplier) {
      vfx.showToast(
        `SAFE CUT! CLOCK SPEED COOLED (${res.prevMultiplier}X -> ${res.clockMultiplier}X)`,
        "success",
        2400
      );
    }
  } else {
    // Wrong answer: double clock speed + heavy screen-shake + short-circuit lightning burst
    audio.playShortCircuit(res.clockMultiplier);
    vfx.spawnShortCircuitBurst(pos.x, pos.y);
    vfx.shake(14, 420);
    vfx.fireCutIn(
      `SHORT CIRCUIT // CLOCK SPEED ${res.clockMultiplier}X!`,
      `SAFE WIRE WAS ${WIRE_CHANNELS[res.record.correctIndex]?.letter}: "${res.record.correctWord}"`,
      "danger",
      1450
    );
  }

  consolePanel.render(res.snapshot);
  updateTopHud(res.snapshot);
}

async function handleAdvanceCircuit() {
  const res = fsm.advanceCircuit();
  if (!res.ok) return;

  circuitBoard.syncSnapshot(res.snapshot);

  if (res.completed) {
    await completeVaultOperation();
    return;
  }

  consolePanel.render(res.snapshot);
  updateTopHud(res.snapshot);
}

async function completeVaultOperation() {
  audio.playMissionComplete();
  vfx.spawnVictoryBurst();
  vfx.fireCutIn("VAULT DEFUSED // ALL CIRCUITS SECURED!", "SYNCHRONIZING HUB COINS...", "gold", 1700);

  const report = fsm.getDebriefReport();
  const rankOrder = { S: 4, A: 3, B: 2, C: 1 };
  const prevBest = store.profile.bestGrade || "";
  const bestGrade = (rankOrder[report.grade] || 0) >= (rankOrder[prevBest] || 0) ? report.grade : prevBest;

  const prevSectorGrade = store.profile.sectorGrades?.[report.missionId] || "";
  const bestSectorGrade =
    (rankOrder[report.grade] || 0) >= (rankOrder[prevSectorGrade] || 0) ? report.grade : prevSectorGrade;

  await store.save({
    xp: (store.profile.xp || 0) + report.xpEarned,
    totalCoinsSynced: (store.profile.totalCoinsSynced || 0) + report.coinsEarned,
    missionsCleared: (store.profile.missionsCleared || 0) + 1,
    bestGrade,
    bestScore: Math.max(store.profile.bestScore || 0, report.finalScore),
    bestStreak: Math.max(store.profile.bestStreak || 0, report.bestStreak),
    sectorGrades: {
      ...(store.profile.sectorGrades || {}),
      [report.missionId]: bestSectorGrade
    }
  });

  showView("debrief");
  debriefView.render(report);
  updateTopHud(fsm.getSnapshot());

  const syncRes = await store.syncHubPoints(report.coinsEarned, report.missionId, report.finalScore);
  debriefView.updateSyncBadge(syncRes);
}

function applyAccessibility() {
  const p = store.profile;
  document.documentElement.style.setProperty("--font-scale", String(p.fontScale || 1));
  document.body.classList.toggle("mode-hyperlegible", Boolean(p.hyperlegible));
  document.body.classList.toggle("mode-high-contrast", Boolean(p.highContrast));
  document.body.classList.toggle("mode-reduced-motion", Boolean(p.reducedMotion));

  audio.setMuted(Boolean(p.muted));
  vfx.setReducedMotion(Boolean(p.reducedMotion));
  circuitBoard.setReducedMotion(Boolean(p.reducedMotion));

  const setBtn = (id, pressed, text) => {
    const el = document.getElementById(id);
    if (!el) return;
    el.setAttribute("aria-pressed", pressed ? "true" : "false");
    if (text) el.textContent = text;
  };
  setBtn("btnHyperlegible", p.hyperlegible);
  setBtn("btnHighContrast", p.highContrast);
  setBtn("btnReducedMotion", p.reducedMotion);
  setBtn("btnAudioMute", !p.muted, p.muted ? "AUDIO OFF" : "AUDIO ON");
}

function bindControlsAndKeyboard() {
  document.getElementById("btnBriefingNav")?.addEventListener("click", () => returnToBriefing());

  document.getElementById("btnFontDown")?.addEventListener("click", async () => {
    const next = Math.max(0.85, Number(((store.profile.fontScale || 1) - 0.08).toFixed(2)));
    await store.save({ fontScale: next });
    applyAccessibility();
  });

  document.getElementById("btnFontUp")?.addEventListener("click", async () => {
    const next = Math.min(1.25, Number(((store.profile.fontScale || 1) + 0.08).toFixed(2)));
    await store.save({ fontScale: next });
    applyAccessibility();
  });

  document.getElementById("btnHyperlegible")?.addEventListener("click", async () => {
    await store.save({ hyperlegible: !store.profile.hyperlegible });
    applyAccessibility();
  });

  document.getElementById("btnHighContrast")?.addEventListener("click", async () => {
    await store.save({ highContrast: !store.profile.highContrast });
    applyAccessibility();
  });

  document.getElementById("btnReducedMotion")?.addEventListener("click", async () => {
    await store.save({ reducedMotion: !store.profile.reducedMotion });
    applyAccessibility();
  });

  document.getElementById("btnAudioMute")?.addEventListener("click", async () => {
    await store.save({ muted: !store.profile.muted });
    applyAccessibility();
  });

  document.getElementById("btnDeployReboot")?.addEventListener("click", () => {
    const res = fsm.rebootClock();
    if (!res.ok) return;
    audio.playRebootCoolant();
    document.getElementById("overtimeModal").classList.add("hidden");
    circuitBoard.syncSnapshot(res.snapshot);
    consolePanel.render(res.snapshot);
    updateTopHud(res.snapshot);
    vfx.fireCutIn("CRYO-COOLANT DEPLOYED // +45.0S", "CLOCK DRAIN RESET TO 1X", "emerald", 1300);
  });

  document.getElementById("btnAbortToDossier")?.addEventListener("click", () => {
    returnToBriefing();
  });

  window.addEventListener("keydown", (e) => {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    const key = e.key.toLowerCase();

    if (fsm.state === STATES.ACTIVE_WIRE) {
      const map = { a: 0, "1": 0, b: 1, "2": 1, c: 2, "3": 2, d: 3, "4": 3 };
      if (Object.prototype.hasOwnProperty.call(map, key)) {
        e.preventDefault();
        handleWireSnip(map[key]);
      }
    } else if (fsm.state === STATES.EXPLANATION_PAUSE) {
      if (key === "enter" || key === " ") {
        e.preventDefault();
        handleAdvanceCircuit();
      }
    }
  });
}

let lastFrameTs = performance.now();

function animationLoop(now) {
  const dt = Math.min(0.1, Math.max(0.001, (now - lastFrameTs) / 1000));
  lastFrameTs = now;

  if (fsm.state === STATES.ACTIVE_WIRE) {
    const tickRes = fsm.tick(dt);
    circuitBoard.syncSnapshot(tickRes.snapshot);
    updateTopHud(tickRes.snapshot);
    audio.updateCountdownTick(dt, true, tickRes.snapshot.clockMultiplier);

    if (tickRes.expired) {
      audio.playShortCircuit(4);
      vfx.shake(15, 450);
      document.getElementById("overtimeModal").classList.remove("hidden");
    }
  } else {
    audio.updateCountdownTick(dt, false, 1);
  }

  vaultBg.render(dt);
  if (fsm.state === STATES.ACTIVE_WIRE || fsm.state === STATES.EXPLANATION_PAUSE || fsm.state === STATES.OVERTIME_REBOOT) {
    circuitBoard.render(dt);
  }
  vfx.render(dt);

  requestAnimationFrame(animationLoop);
}

async function boot() {
  mountHudIcons();
  await store.init();
  applyAccessibility();
  bindControlsAndKeyboard();
  returnToBriefing();
  lastFrameTs = performance.now();
  requestAnimationFrame(animationLoop);
}

boot();
