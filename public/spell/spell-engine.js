// Spelling Boss Raid — Core State Machine, Strict Grade Loader, Tier 1/2/3 Mechanics,
// Input Normalization, Co-Op Role Synergy, Solo & Classroom Room Sync Adapters, and visualViewport HUD.
// Strictly ZERO SVG elements, ZERO Unicode emojis, and ZERO pure black/white shading ramps.

import { LiveVisualTokens } from "../live/live-canvas.js?v=7";
import {
  Pixel32Engine,
  PreviewStageManager,
  formatClassNameplate,
  getSharedAudioEngine,
  paintAudioMuteCanvas
} from "../shared/pixel32/index.js?v=2";
import {
  buildPreviewDemoState,
  createSpellSceneMap,
  paintPixelCrestCanvas,
  paintReflexiveCueCanvas
} from "./spell-scenes.js?v=2";

export const VALID_GRADES = Object.freeze(["p3", "p4"]);
export const COOP_ROLES = Object.freeze(["striker", "tank", "medic"]);
const POSSESSIVE_WORDS = Object.freeze(["my", "his", "her", "our", "their", "your"]);

/* =========================================================================
   1. PURE NORMALIZATION, POSSESSIVE EXPANSION & STRICT ISOLATION HELPERS
   ========================================================================= */

export function normalizeSpellInput(rawInput, { keepTrailingPeriod = false } = {}) {
  if (rawInput === null || rawInput === undefined) return "";
  let s = String(rawInput)
    .replace(/[\u2018\u2019\u201B\u2032`]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/\s+/g, " ")
    .trim();
  if (!keepTrailingPeriod && s.length > 1 && s.endsWith(".")) {
    s = s.slice(0, -1).trim();
  }
  return s;
}

export function normalizeForCompare(rawInput) {
  return normalizeSpellInput(rawInput, { keepTrailingPeriod: false }).toLowerCase();
}

export function expandPossessiveVariants(canonicalAnswer) {
  const base = String(canonicalAnswer || "").trim();
  if (!base) return [];
  const out = new Set([base]);

  if (/\ba\s+/i.test(base)) {
    for (const pos of POSSESSIVE_WORDS) {
      out.add(base.replace(/\ba\s+/i, `${pos} `));
    }
  } else {
    const parts = base.split(" ");
    if (parts.length === 2) {
      for (const pos of POSSESSIVE_WORDS) {
        out.add(`${parts[0]} ${pos} ${parts[1]}`);
      }
      if (parts[1].toLowerCase() === "stairs") {
        out.add(`${parts[0]} the ${parts[1]}`);
      }
    } else if (parts.length === 3 && parts[1].toLowerCase() === "up") {
      for (const pos of POSSESSIVE_WORDS) {
        out.add(`${parts[0]} ${parts[1]} ${pos} ${parts[2]}`);
      }
    }
  }
  return Array.from(out);
}

export function validateIsolatedDeck(deck, expectedGrade) {
  const normExpected = String(expectedGrade || "").trim().toLowerCase();
  if (!VALID_GRADES.includes(normExpected)) {
    throw new Error(`Invalid grade "${expectedGrade}". Expected "p3" or "p4".`);
  }
  if (!deck || typeof deck !== "object") {
    throw new Error("Invalid deck payload.");
  }
  if (String(deck.grade || "").toLowerCase() !== normExpected) {
    throw new Error(`Grade isolation violation: expected "${normExpected}", got "${deck.grade}".`);
  }
  if (!Array.isArray(deck.items) || deck.items.length === 0) {
    throw new Error(`Deck "${normExpected}" contains zero items.`);
  }
  for (const item of deck.items) {
    if (String(item.grade || "").toLowerCase() !== normExpected) {
      throw new Error(`Cross-grade item detected in ${normExpected} deck: ${item.id} (${item.grade}).`);
    }
  }
  return deck;
}

export function computeRaidPhase(grade, bossHp, bossMaxHp) {
  const maxHp = Math.max(1, Number(bossMaxHp) || 900);
  const pct = (Math.max(0, Number(bossHp) ?? maxHp) / maxHp) * 100;
  if (String(grade).toLowerCase() === "p4") {
    if (pct > 70) return 1;
    if (pct > 45) return 2;
    if (pct > 20) return 3;
    return 4;
  }
  if (pct > 65) return 1;
  if (pct > 30) return 2;
  return 3;
}

export function buildHighlightedCorrection(item) {
  if (!item) return "";
  if (item.kind === "binary") return String(item.answer || "");
  const parts = item.tier2?.parts;
  if (!Array.isArray(parts)) return String(item.answer || "");
  return parts
    .map((p) => (typeof p === "string" ? p : `[${p.slot}]`))
    .join("");
}

export function evaluateSpellAttempt(
  item,
  rawAttempt,
  {
    tier = 2,
    role = "striker",
    streak = 0,
    shieldDamaged = false,
    telegraphActive = false,
    answerElapsedMs = 3000
  } = {}
) {
  if (!item) {
    return { outcome: "invalid", correct: false, error: "Missing question item." };
  }

  const normTier = Math.max(1, Math.min(3, Number(tier) || 2));
  const normRole = COOP_ROLES.includes(role) ? role : "striker";

  // Binary item grading
  if (item.kind === "binary") {
    let chosenIdx = -1;
    if (typeof rawAttempt === "number") {
      chosenIdx = rawAttempt;
    } else {
      const clean = normalizeForCompare(rawAttempt);
      if (clean === "0" || clean === "1") {
        chosenIdx = Number(clean);
      } else if (Array.isArray(item.options)) {
        chosenIdx = item.options.findIndex((opt) => normalizeForCompare(opt) === clean);
      }
    }
    const isCorrect = chosenIdx === Number(item.correctIndex);
    if (!isCorrect) {
      return {
        outcome: "miss",
        correct: false,
        preserveElimination: true,
        shieldFlash: true,
        nextStreak: 0,
        damage: 0,
        heal: 0,
        shieldBlock: 0,
        correctionPattern: buildHighlightedCorrection(item),
        canonicalAnswer: item.answer,
        callout: "SHIELD FLASH"
      };
    }
    return buildSuccessPayload({
      item,
      normTier,
      normRole,
      streak,
      shieldDamaged,
      telegraphActive,
      answerElapsedMs
    });
  }

  const attemptNorm = normalizeForCompare(rawAttempt);
  if (!attemptNorm) {
    return { outcome: "empty", correct: false, preserveStreak: true };
  }

  // Gentle UK/HK spelling nudge (e.g., "center" -> "Try HK spelling: centre") without penalty!
  if (item.ukNudge) {
    const usWord = String(item.ukNudge.usPattern || "center").toLowerCase();
    const hkWord = String(item.ukNudge.hkWord || "centre").toLowerCase();
    if (attemptNorm.includes(usWord)) {
      const converted = attemptNorm.replaceAll(usWord, hkWord);
      if (converted === normalizeForCompare(item.answer)) {
        return {
          outcome: "nudge",
          correct: false,
          preserveStreak: true,
          preserveElimination: true,
          shieldFlash: false,
          nextStreak: streak,
          damage: 0,
          heal: 0,
          shieldBlock: 0,
          nudgeMessage: item.ukNudge.message || `Try HK spelling: ${item.ukNudge.hkWord}`,
          canonicalAnswer: item.answer
        };
      }
    }
  }

  const validCandidates = new Set([normalizeForCompare(item.answer)]);
  if (Array.isArray(item.accepted)) {
    for (const acc of item.accepted) {
      validCandidates.add(normalizeForCompare(acc));
    }
  }
  if (item.allowPossessives) {
    for (const variant of expandPossessiveVariants(item.answer)) {
      validCandidates.add(normalizeForCompare(variant));
    }
  }

  if (!validCandidates.has(attemptNorm)) {
    return {
      outcome: "miss",
      correct: false,
      preserveElimination: true,
      shieldFlash: true,
      nextStreak: 0,
      damage: 0,
      heal: 0,
      shieldBlock: 0,
      correctionPattern: buildHighlightedCorrection(item),
      canonicalAnswer: item.answer,
      callout: "SHIELD FLASH"
    };
  }

  return buildSuccessPayload({
    item,
    normTier,
    normRole,
    streak,
    shieldDamaged,
    telegraphActive,
    answerElapsedMs
  });
}

function buildSuccessPayload({
  item,
  normTier,
  normRole,
  streak,
  shieldDamaged,
  telegraphActive,
  answerElapsedMs
}) {
  const nextStreak = Math.max(0, Number(streak) || 0) + 1;
  // Base damage scales across Tier 1, Tier 2, and Tier 3 (1.5x Full Spell Strike crit bonus)
  const tierBase = normTier === 3 ? 52 : normTier === 2 ? 36 : 28;
  let mult = 1;
  let crit = normTier === 3;

  if (normRole === "striker" && nextStreak >= 2) {
    mult *= 1.35;
    crit = true;
  } else if (nextStreak >= 4) {
    mult *= 1.2;
    crit = true;
  }

  const damage = Math.round(tierBase * mult);
  const heal = normRole === "medic" ? (shieldDamaged ? 20 : 10) : shieldDamaged && nextStreak >= 3 ? 8 : 0;
  const fastTank = normRole === "tank" && answerElapsedMs <= 7000;
  const shieldBlock = telegraphActive ? (normRole === "tank" ? 2 : 1) : fastTank ? 1 : 0;

  let callout = `-${damage}`;
  if (telegraphActive && shieldBlock > 0) callout = "SHIELD UP!";
  else if (normRole === "medic" && shieldDamaged) callout = "SHIELD UP!";
  else if (nextStreak >= 5 && nextStreak % 5 === 0) callout = `COMBO x${nextStreak}`;
  else if (crit) callout = "CRIT!";

  return {
    outcome: "hit",
    correct: true,
    crit,
    nextStreak,
    damage,
    heal,
    shieldBlock,
    canonicalAnswer: item.answer,
    callout
  };
}

/* =========================================================================
   2. STANDALONE SOLO RAID STATE MACHINE
   ========================================================================= */

export class SoloRaidStateMachine {
  constructor(deck, { tier = 2, player = null } = {}) {
    validateIsolatedDeck(deck, deck.grade);
    this.deck = deck;
    this.grade = deck.grade;
    this.tier = Math.max(1, Math.min(3, Number(tier) || 2));
    // Scale solo boss HP so a single student clears the full 3-phase or 4-phase raid in ~6-10 mins (~14-18 hits)
    this.bossMaxHp = this.grade === "p4" ? 640 : 500;
    this.bossHp = this.bossMaxHp;
    this.shieldMaxHp = 100;
    this.shieldHp = 100;
    this.phase = 1;
    this.status = "playing"; // "playing" | "victory"
    this.streak = 0;
    this.maxStreak = 0;
    this.score = 0;
    this.answeredCount = 0;
    this.roleIndex = 0;
    this.player = player || {
      login_id: "solo",
      display_name: "RAIDER",
      class_name: this.grade === "p4" ? "4A" : "3A",
      class_number: 1
    };

    this.telegraph = {
      active: false,
      endsAtMs: 0,
      remainingSec: 0,
      power: 0,
      requiredPower: 1,
      shieldReady: false
    };
    this.telegraphTriggeredForPhase = new Set();
    this.usedIds = new Set();
    this.events = [];
    this.eventSeq = 0;
    this.itemStartedMs = Date.now();
    this.currentItem = this._pickNextItem();
  }

  get currentRole() {
    if (this.telegraph.active) return "tank";
    if (this.shieldHp <= 70) return "medic";
    return COOP_ROLES[this.roleIndex % COOP_ROLES.length];
  }

  _pushEvent(ev) {
    this.eventSeq += 1;
    this.events.push({ ...ev, seq: this.eventSeq, ts: Date.now() });
    if (this.events.length > 24) this.events.shift();
  }

  _pickNextItem(preferBinary = false) {
    const phasePool = this.deck.items.filter((it) => Number(it.phase) === this.phase);
    const pool = phasePool.length > 0 ? phasePool : this.deck.items;
    let candidates = pool.filter((it) => !this.usedIds.has(it.id));
    if (candidates.length === 0) {
      for (const it of pool) this.usedIds.delete(it.id);
      candidates = pool.slice();
    }
    if (preferBinary) {
      const bins = candidates.filter((it) => it.kind === "binary");
      if (bins.length > 0) candidates = bins;
    }
    const chosen = candidates[Math.floor(Math.random() * candidates.length)];
    if (chosen) this.usedIds.add(chosen.id);
    this.itemStartedMs = Date.now();
    return chosen || pool[0];
  }

  setTier(nextTier) {
    this.tier = Math.max(1, Math.min(3, Number(nextTier) || 2));
  }

  startTelegraph(nowMs = Date.now()) {
    if (this.status !== "playing" || this.telegraph.active) return;
    this.telegraph = {
      active: true,
      endsAtMs: nowMs + 5000,
      remainingSec: 5,
      power: 0,
      requiredPower: 1,
      shieldReady: false
    };
    this._pushEvent({ type: "telegraph_start", callout: "5S CHARGE! TANK DOME!" });
    // Offer a crisp fast-check item if available so a student can react within 5s
    this.currentItem = this._pickNextItem(true);
  }

  tick(nowMs = Date.now()) {
    if (!this.telegraph.active) return null;
    const rem = Math.max(0, (this.telegraph.endsAtMs - nowMs) / 1000);
    this.telegraph.remainingSec = Number(rem.toFixed(2));
    if (nowMs >= this.telegraph.endsAtMs) {
      const blocked = this.telegraph.shieldReady || this.telegraph.power >= this.telegraph.requiredPower;
      this.telegraph.active = false;
      this.telegraph.remainingSec = 0;
      if (blocked) {
        this._pushEvent({ type: "charge_blocked", callout: "BLOCKED!" });
        return { event: "blocked" };
      }
      this.shieldHp = Math.max(15, this.shieldHp - 24);
      this._pushEvent({ type: "boss_blast", callout: "TRAP HIT!" });
      return { event: "blast" };
    }
    return null;
  }

  submit(rawAttempt, nowMs = Date.now()) {
    if (this.status !== "playing" || !this.currentItem) {
      return { outcome: "ended", correct: false };
    }
    const role = this.currentRole;
    const elapsed = Math.max(200, nowMs - this.itemStartedMs);
    const res = evaluateSpellAttempt(this.currentItem, rawAttempt, {
      tier: this.tier,
      role,
      streak: this.streak,
      shieldDamaged: this.shieldHp < this.shieldMaxHp,
      telegraphActive: this.telegraph.active,
      answerElapsedMs: elapsed
    });

    if (res.outcome === "nudge" || res.outcome === "empty") {
      return res;
    }

    if (!res.correct) {
      this.streak = 0;
      this.shieldHp = Math.max(20, this.shieldHp - 8);
      this._pushEvent({ type: "shield_flash", role, callout: "SHIELD FLASH" });
      return res;
    }

    this.answeredCount += 1;
    this.streak = res.nextStreak;
    this.maxStreak = Math.max(this.maxStreak, this.streak);
    this.score += res.damage * 10;
    if (res.heal > 0) {
      this.shieldHp = Math.min(this.shieldMaxHp, this.shieldHp + res.heal);
      this._pushEvent({ type: "medic_heal", role, heal: res.heal, callout: "SHIELD UP!" });
    }

    if (this.telegraph.active && res.shieldBlock > 0) {
      this.telegraph.power += res.shieldBlock;
      if (this.telegraph.power >= this.telegraph.requiredPower) {
        this.telegraph.shieldReady = true;
        this.telegraph.active = false;
        this._pushEvent({ type: "charge_blocked", role: "tank", callout: "SHIELD UP!" });
      }
    }

    const prevPhase = this.phase;
    this.bossHp = Math.max(0, this.bossHp - res.damage);
    this.phase = computeRaidPhase(this.grade, this.bossHp, this.bossMaxHp);

    this._pushEvent({
      type: res.crit ? "crit_hit" : "player_hit",
      role,
      crit: res.crit,
      dmg: res.damage,
      callout: res.callout
    });

    if (this.bossHp <= 0) {
      this.status = "victory";
      this.telegraph.active = false;
      this._pushEvent({
        type: "boss_defeated",
        campaignId: this.deck.campaignId,
        callout: "PHASE BREAK!"
      });
      return { ...res, victory: true, phaseChanged: this.phase !== prevPhase };
    }

    const phaseChanged = this.phase !== prevPhase;
    if (phaseChanged) {
      this._pushEvent({
        type: "phase_break",
        campaignId: this.deck.campaignId,
        phase: this.phase,
        callout: "PHASE BREAK!"
      });
    }

    // Trigger 5-second telegraphed charge interrupt lock once in Phase 2 (P.3) or Phase 3 (P.4)
    const chargePhase = this.grade === "p4" ? 3 : 2;
    if (
      this.phase === chargePhase &&
      !this.telegraphTriggeredForPhase.has(chargePhase) &&
      this.answeredCount >= 2 &&
      !phaseChanged
    ) {
      this.telegraphTriggeredForPhase.add(chargePhase);
      this.startTelegraph(nowMs);
    } else {
      this.roleIndex = (this.roleIndex + 1) % COOP_ROLES.length;
      this.currentItem = this._pickNextItem(false);
    }

    return { ...res, phaseChanged, phase: this.phase };
  }

  getSnapshot() {
    const phaseMeta =
      this.deck.phases.find((p) => Number(p.phase) === this.phase) || this.deck.phases[0];
    return {
      mode: "solo",
      campaignId: this.deck.campaignId,
      grade: this.grade,
      title: this.deck.title,
      bossName: this.deck.bossName,
      bossHp: this.bossHp,
      bossMaxHp: this.bossMaxHp,
      shieldHp: this.shieldHp,
      shieldMaxHp: this.shieldMaxHp,
      phase: this.phase,
      maxPhases: this.deck.phases.length,
      phaseName: phaseMeta?.name || `Phase ${this.phase}`,
      phaseFocus: phaseMeta?.focus || "",
      tier: this.tier,
      status: this.status,
      streak: this.streak,
      maxStreak: this.maxStreak,
      score: this.score,
      myRole: this.currentRole,
      telegraph: { ...this.telegraph },
      players: [
        { ...this.player, role: this.currentRole, streak: this.streak, score: this.score },
        {
          login_id: "ally_t",
          display_name: "AEGIS",
          class_name: /^(ADMIN|STAFF|TEACHER)$/i.test(String(this.player.class_name || ""))
            ? this.grade === "p4"
              ? "4A"
              : "3A"
            : this.player.class_name,
          class_number: 12,
          role: "tank",
          streak: 1
        },
        {
          login_id: "ally_m",
          display_name: "LUMEN",
          class_name: /^(ADMIN|STAFF|TEACHER)$/i.test(String(this.player.class_name || ""))
            ? this.grade === "p4"
              ? "4A"
              : "3A"
            : this.player.class_name,
          class_number: 19,
          role: "medic",
          streak: 1
        }
      ],
      events: this.events.slice()
    };
  }
}

/* =========================================================================
   3. STRICT GRADE DECK FETCHER (NEVER POOLS P.3 AND P.4)
   ========================================================================= */

export async function loadIsolatedDeck(grade, fetchImpl = fetch) {
  const norm = String(grade || "").trim().toLowerCase();
  if (!VALID_GRADES.includes(norm)) {
    throw new Error(`Unsupported grade "${grade}". Must be "p3" or "p4".`);
  }
  const url = norm === "p4" ? "/spell/decks/p4-deck.json" : "/spell/decks/p3-deck.json";
  const res = await fetchImpl(url, { credentials: "same-origin", cache: "no-cache" });
  if (!res.ok) {
    throw new Error(`Failed to load ${norm.toUpperCase()} deck (${res.status}).`);
  }
  const json = await res.json();
  return validateIsolatedDeck(json, norm);
}

/* =========================================================================
   4. BROWSER UI CONTROLLER (LAUNCH PICKER + HOST 16:9 + IPAD 4:3 HUD)
   ========================================================================= */

export function mountSpellBossRaidApp(rootEl) {
  if (!rootEl) return null;

  LiveVisualTokens.applyThemeTokens("arcade");
  const audio = getSharedAudioEngine();
  const sceneMap = createSpellSceneMap();

  const params = new URLSearchParams(window.location.search);
  const initialGrade = VALID_GRADES.includes((params.get("grade") || "").toLowerCase())
    ? params.get("grade").toLowerCase()
    : "p3";
  const initialRoom = (params.get("room") || "").trim().toUpperCase();
  const initialTier = [1, 2, 3].includes(Number(params.get("tier"))) ? Number(params.get("tier")) : 2;

  const uiState = {
    screen: "launch", // "launch" | "raid"
    user: null,
    isStaff: false,
    grade: initialGrade,
    launchMode: initialRoom ? "raid" : "solo", // "solo" | "raid"
    roomCode: initialRoom,
    classFilter: "",
    tier: initialTier,
    isHostView: false,
    deck: null,
    soloMachine: null,
    roomSnapshot: null,
    localItem: null,
    localUsedIds: new Set(),
    localStreak: 0,
    localScore: 0,
    localStartedMs: Date.now(),
    tier1Picked: [],
    tier2Slots: [],
    activeSlotIdx: 0,
    feedback: null, // { kind: "hit" | "miss" | "nudge", text: "" }
    previewManager: null,
    stageEngine: null,
    pollTimer: null,
    tickTimer: null,
    cueAnimTimer: null
  };

  const els = {
    launchView: document.getElementById("spellLaunchView"),
    raidView: document.getElementById("spellRaidView"),
    userBadge: document.getElementById("spellUserBadge"),
    cardP3: document.getElementById("spellCardP3"),
    cardP4: document.getElementById("spellCardP4"),
    previewP3: document.getElementById("spellPreviewP3"),
    previewP4: document.getElementById("spellPreviewP4"),
    crestP3: document.getElementById("spellCrestP3"),
    crestP4: document.getElementById("spellCrestP4"),
    modeSoloBtn: document.getElementById("spellModeSoloBtn"),
    modeRaidBtn: document.getElementById("spellModeRaidBtn"),
    roomControlsRow: document.getElementById("spellRoomControlsRow"),
    roomCodeInput: document.getElementById("spellRoomCodeInput"),
    hostRoomWrap: document.getElementById("spellHostRoomWrap"),
    classFilterSelect: document.getElementById("spellClassFilterSelect"),
    hostCreateBtn: document.getElementById("spellHostCreateBtn"),
    tierBtns: Array.from(document.querySelectorAll("[data-spell-tier]")),
    launchStartBtn: document.getElementById("spellLaunchStartBtn"),
    launchError: document.getElementById("spellLaunchError"),

    // Raid Stage & HUD
    stageShell: document.getElementById("spellStageShell"),
    stageCanvas: document.getElementById("spellStageCanvas"),
    hudGradeTag: document.getElementById("spellHudGradeTag"),
    hudPhaseTitle: document.getElementById("spellHudPhaseTitle"),
    hudBossHpText: document.getElementById("spellHudBossHpText"),
    hudRoomPill: document.getElementById("spellHudRoomPill"),
    hudRoleCrest: document.getElementById("spellHudRoleCrest"),
    hudRoleName: document.getElementById("spellHudRoleName"),
    hudPlayerTag: document.getElementById("spellHudPlayerTag"),
    hudStreakVal: document.getElementById("spellHudStreakVal"),
    muteBtn: document.getElementById("spellMuteBtn"),
    muteCanvas: document.getElementById("spellMuteCanvas"),
    volSlider: document.getElementById("spellVolSlider"),
    exitRaidBtn: document.getElementById("spellExitRaidBtn"),
    telegraphBanner: document.getElementById("spellTelegraphBanner"),

    // Host Console Dock (16:9 Projector)
    hostDock: document.getElementById("spellHostDock"),
    hostPinBig: document.getElementById("spellHostPinBig"),
    hostPhaseFocus: document.getElementById("spellHostPhaseFocus"),
    hostRosterList: document.getElementById("spellHostRosterList"),
    hostTierBtns: Array.from(document.querySelectorAll("[data-host-tier]")),
    hostChargeBtn: document.getElementById("spellHostChargeBtn"),
    hostResetBtn: document.getElementById("spellHostResetBtn"),

    // Student / Solo Interaction Dock (4:3 visualViewport-safe)
    playDock: document.getElementById("spellPlayDock"),
    priceBadge: document.getElementById("spellPriceBadge"),
    hazardBadge: document.getElementById("spellHazardBadge"),
    promptText: document.getElementById("spellPromptText"),
    cueText: document.getElementById("spellCueText"),
    reflexiveCanvas: document.getElementById("spellReflexiveCanvas"),
    feedbackBar: document.getElementById("spellFeedbackBar"),
    workspace: document.getElementById("spellWorkspace"),
    submitBtn: document.getElementById("spellSubmitBtn"),
    victoryPanel: document.getElementById("spellVictoryPanel"),
    victorySummary: document.getElementById("spellVictorySummary"),
    victoryReplayBtn: document.getElementById("spellVictoryReplayBtn")
  };

  // --- visualViewport iPad Software-Keyboard Safety Manager ---
  function syncVisualViewport() {
    const vv = window.visualViewport;
    const h = vv ? Math.round(vv.height) : window.innerHeight;
    const top = vv ? Math.round(vv.offsetTop) : 0;
    const kbOpen = vv ? window.innerHeight - vv.height > 110 : false;
    document.documentElement.style.setProperty("--spell-vv-h", `${h}px`);
    document.documentElement.style.setProperty("--spell-vv-top", `${top}px`);
    rootEl.classList.toggle("is-keyboard-open", kbOpen);
    if (uiState.stageEngine) uiState.stageEngine.resize();
  }

  if (window.visualViewport) {
    window.visualViewport.addEventListener("resize", syncVisualViewport);
    window.visualViewport.addEventListener("scroll", syncVisualViewport);
  }
  window.addEventListener("resize", syncVisualViewport);
  syncVisualViewport();

  // --- Audio HUD Wiring ---
  function refreshAudioHud() {
    paintAudioMuteCanvas(els.muteCanvas, audio.isMuted(), audio.getVolume());
    if (els.volSlider) {
      els.volSlider.value = String(Math.round((audio.isMuted() ? 0 : audio.getVolume()) * 100));
    }
  }
  els.muteBtn?.addEventListener("click", () => {
    audio.toggleMute();
    refreshAudioHud();
  });
  els.volSlider?.addEventListener("input", (e) => {
    audio.setVolume(Number(e.target.value) / 100);
    refreshAudioHud();
  });
  refreshAudioHud();

  // --- Launch Screen Twin-Cartridge Live 160x90 Previews ---
  function mountLaunchPreviews() {
    paintPixelCrestCanvas(els.crestP3, "banquet");
    paintPixelCrestCanvas(els.crestP4, "clockwork");
    if (uiState.previewManager) uiState.previewManager.destroy();
    uiState.previewManager = new PreviewStageManager();
    uiState.previewManager.mount(els.previewP3, sceneMap, "obsidian_banquet", buildPreviewDemoState);
    uiState.previewManager.mount(els.previewP4, sceneMap, "neon_nostalgia", buildPreviewDemoState);
  }

  function syncLaunchSelectionUi() {
    els.cardP3?.classList.toggle("is-selected", uiState.grade === "p3");
    els.cardP4?.classList.toggle("is-selected", uiState.grade === "p4");
    els.cardP3?.setAttribute("aria-pressed", uiState.grade === "p3" ? "true" : "false");
    els.cardP4?.setAttribute("aria-pressed", uiState.grade === "p4" ? "true" : "false");

    els.modeSoloBtn?.classList.toggle("is-active", uiState.launchMode === "solo");
    els.modeRaidBtn?.classList.toggle("is-active", uiState.launchMode === "raid");
    if (els.roomControlsRow) {
      els.roomControlsRow.hidden = uiState.launchMode !== "raid";
    }
    if (els.hostRoomWrap) {
      els.hostRoomWrap.hidden = !uiState.isStaff;
    }

    for (const btn of els.tierBtns) {
      const t = Number(btn.dataset.spellTier);
      btn.classList.toggle("is-active", t === uiState.tier);
    }

    if (els.launchStartBtn) {
      if (uiState.launchMode === "solo") {
        els.launchStartBtn.textContent =
          uiState.grade === "p4"
            ? "LAUNCH P.4 SOLO RAID — NEON NOSTALGIA CITADEL"
            : "LAUNCH P.3 SOLO RAID — THE OBSIDIAN BANQUET";
      } else {
        els.launchStartBtn.textContent = "JOIN CLASSROOM RAID ROOM";
      }
    }
  }

  function setLaunchError(msg = "") {
    if (!els.launchError) return;
    els.launchError.textContent = msg;
    els.launchError.hidden = !msg;
  }

  els.cardP3?.addEventListener("click", () => {
    uiState.grade = "p3";
    audio.play("tile_click");
    syncLaunchSelectionUi();
  });
  els.cardP4?.addEventListener("click", () => {
    uiState.grade = "p4";
    audio.play("tile_click");
    syncLaunchSelectionUi();
  });
  els.modeSoloBtn?.addEventListener("click", () => {
    uiState.launchMode = "solo";
    audio.play("tile_click");
    syncLaunchSelectionUi();
  });
  els.modeRaidBtn?.addEventListener("click", () => {
    uiState.launchMode = "raid";
    audio.play("tile_click");
    syncLaunchSelectionUi();
  });
  for (const btn of els.tierBtns) {
    btn.addEventListener("click", () => {
      uiState.tier = Number(btn.dataset.spellTier) || 2;
      audio.play("tile_click");
      syncLaunchSelectionUi();
    });
  }

  // --- Hydrate Session Identity (/api/me) ---
  async function hydrateUser() {
    try {
      const res = await fetch("/api/me", { credentials: "same-origin", cache: "no-store" });
      const data = await res.json().catch(() => null);
      if (res.ok && data?.ok && data.user) {
        uiState.user = data.user;
        window.__arcadeUser = data.user;
        const role = String(data.user.role || "").toLowerCase();
        const cls = String(data.user.class || "").toUpperCase();
        uiState.isStaff = role === "admin" || role === "teacher" || cls === "STAFF";
        if (els.userBadge) {
          els.userBadge.textContent = formatClassNameplate(data.user);
        }
        // Admin-only 4D option in Host Class Filter
        if (uiState.isStaff && els.classFilterSelect && !els.classFilterSelect.querySelector('option[value="4D"]')) {
          const opt4d = document.createElement("option");
          opt4d.value = "4D";
          opt4d.textContent = "Class 4D (Hidden)";
          els.classFilterSelect.appendChild(opt4d);
        }
        // Auto-select grade matching student's own class if no explicit ?grade query was set
        if (!params.has("grade") && !uiState.isStaff) {
          if (cls.startsWith("4")) uiState.grade = "p4";
          else if (cls.startsWith("3")) uiState.grade = "p3";
        }
        syncLaunchSelectionUi();

        if (initialRoom) {
          await joinClassroomRaid(initialRoom);
        }
      }
    } catch {
      // Offline / guest fallback for local standalone practice
    }
  }

  // --- Pick Local Question Aligned With Synced Room Phase ---
  function pickRoomPhaseItem(phase, preferBinary = false) {
    if (!uiState.deck) return null;
    const pool = uiState.deck.items.filter((it) => Number(it.phase) === Number(phase));
    const list = pool.length > 0 ? pool : uiState.deck.items;
    let cands = list.filter((it) => !uiState.localUsedIds.has(it.id));
    if (cands.length === 0) {
      uiState.localUsedIds.clear();
      cands = list.slice();
    }
    if (preferBinary) {
      const bins = cands.filter((it) => it.kind === "binary");
      if (bins.length > 0) cands = bins;
    }
    const item = cands[Math.floor(Math.random() * cands.length)] || list[0];
    if (item) uiState.localUsedIds.add(item.id);
    uiState.localStartedMs = Date.now();
    return item;
  }

  function resetQuestionInputs(item) {
    uiState.tier1Picked = [];
    uiState.activeSlotIdx = 0;
    if (item?.kind === "spell" && Array.isArray(item.tier2?.parts)) {
      const slotCount = item.tier2.parts.filter((p) => typeof p === "object").length;
      uiState.tier2Slots = new Array(slotCount).fill("");
    } else {
      uiState.tier2Slots = [];
    }
  }

  // --- Enter Raid Stage (Solo or Room Host or Room Student) ---
  function mountRaidStage(aspect = "4:3") {
    if (uiState.previewManager) {
      uiState.previewManager.destroy();
      uiState.previewManager = null;
    }
    els.launchView.hidden = true;
    els.raidView.hidden = false;
    uiState.screen = "raid";

    rootEl.classList.toggle("is-host-projector", aspect === "16:9");
    rootEl.classList.toggle("is-ipad-stage", aspect === "4:3");

    if (!uiState.stageEngine) {
      uiState.stageEngine = new Pixel32Engine(els.stageCanvas, {
        audio,
        aspect
      });
      uiState.stageEngine.registerScenes(sceneMap);
    } else {
      uiState.stageEngine.setAspect(aspect);
    }
    uiState.stageEngine.setScene(uiState.deck.campaignId);
    uiState.stageEngine.start();
    syncVisualViewport();
  }

  function teardownRaidStage() {
    if (uiState.pollTimer) {
      clearInterval(uiState.pollTimer);
      uiState.pollTimer = null;
    }
    if (uiState.tickTimer) {
      clearInterval(uiState.tickTimer);
      uiState.tickTimer = null;
    }
    if (uiState.stageEngine) {
      uiState.stageEngine.stop();
    }
    uiState.soloMachine = null;
    uiState.roomSnapshot = null;
    uiState.isHostView = false;
    els.raidView.hidden = true;
    els.launchView.hidden = false;
    uiState.screen = "launch";
    mountLaunchPreviews();
    syncLaunchSelectionUi();
  }

  // --- Launch Solo Raid ---
  async function startSoloRaid() {
    setLaunchError("");
    try {
      const deck = await loadIsolatedDeck(uiState.grade);
      uiState.deck = deck;
      uiState.isHostView = false;
      uiState.feedback = null;
      const player = uiState.user
        ? {
            login_id: uiState.user.login_id,
            display_name: uiState.user.display_name,
            class_name: uiState.user.class,
            class_number: uiState.user.class_number
          }
        : null;
      uiState.soloMachine = new SoloRaidStateMachine(deck, {
        tier: uiState.tier,
        player
      });
      resetQuestionInputs(uiState.soloMachine.currentItem);
      mountRaidStage("4:3");
      renderRaidHud();
      renderQuestionWorkspace();

      uiState.tickTimer = setInterval(() => {
        if (!uiState.soloMachine) return;
        const prevItem = uiState.soloMachine.currentItem;
        const ev = uiState.soloMachine.tick(Date.now());
        const snap = uiState.soloMachine.getSnapshot();
        uiState.stageEngine?.updateState(snap);
        renderTopAndTelegraphHud(snap);
        if (ev || uiState.soloMachine.currentItem !== prevItem) {
          resetQuestionInputs(uiState.soloMachine.currentItem);
          renderQuestionWorkspace();
        }
      }, 180);
    } catch (err) {
      setLaunchError(err instanceof Error ? err.message : "Unable to launch Solo Raid.");
    }
  }

  // --- Create Host Projector Classroom Raid Room ---
  async function createHostClassroomRoom() {
    setLaunchError("");
    try {
      const classFilter = els.classFilterSelect?.value || "";
      const res = await fetch("/api/spell/room/create", {
        method: "POST",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          grade: uiState.grade,
          tier: uiState.tier,
          class_filter: classFilter
        })
      });
      const data = await res.json().catch(() => null);
      if (!res.ok || !data?.ok) {
        setLaunchError(data?.error || `Could not create room (${res.status}).`);
        return;
      }
      uiState.roomCode = data.room.code;
      uiState.grade = data.room.grade;
      uiState.tier = data.room.tier;
      uiState.deck = await loadIsolatedDeck(uiState.grade);
      uiState.isHostView = true;
      uiState.roomSnapshot = data.snapshot;

      const nextUrl = new URL(window.location.href);
      nextUrl.searchParams.set("grade", uiState.grade);
      nextUrl.searchParams.set("room", uiState.roomCode);
      window.history.replaceState({}, "", nextUrl.toString());

      mountRaidStage("16:9");
      renderRaidHud();
      startRoomPolling();
    } catch (err) {
      setLaunchError(err instanceof Error ? err.message : "Network error creating room.");
    }
  }

  // --- Join Classroom Raid Room (Student iPad or Staff) ---
  async function joinClassroomRaid(rawCode) {
    setLaunchError("");
    const code = String(rawCode || els.roomCodeInput?.value || "")
      .trim()
      .toUpperCase();
    if (!/^[A-Z0-9]{6}$/.test(code)) {
      setLaunchError("Enter a valid 6-character Room Code (e.g. S4K9M2).");
      return;
    }
    try {
      const res = await fetch("/api/spell/room/join", {
        method: "POST",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code })
      });
      const data = await res.json().catch(() => null);
      if (!res.ok || !data?.ok) {
        setLaunchError(data?.error || `Unable to join room (${res.status}).`);
        return;
      }
      uiState.roomCode = data.room.code;
      uiState.grade = data.room.grade;
      uiState.tier = data.room.tier;
      uiState.isHostView = Boolean(data.isHost);
      uiState.deck = await loadIsolatedDeck(uiState.grade);
      uiState.roomSnapshot = data.snapshot;
      uiState.localUsedIds.clear();
      uiState.localStreak = data.me?.streak || 0;
      uiState.localItem = pickRoomPhaseItem(data.room.phase, Boolean(data.snapshot?.telegraph?.active));
      resetQuestionInputs(uiState.localItem);

      mountRaidStage(uiState.isHostView ? "16:9" : "4:3");
      renderRaidHud();
      if (!uiState.isHostView) renderQuestionWorkspace();
      startRoomPolling();
    } catch (err) {
      setLaunchError(err instanceof Error ? err.message : "Network error joining room.");
    }
  }

  async function pollRoomOnce() {
    if (!uiState.roomCode) return;
    try {
      const res = await fetch(`/api/spell/room/state?room=${encodeURIComponent(uiState.roomCode)}`, {
        credentials: "same-origin",
        cache: "no-store"
      });
      const data = await res.json().catch(() => null);
      if (!res.ok || !data?.ok || !data.snapshot) return;

      const prevPhase = uiState.roomSnapshot?.phase;
      const prevTier = uiState.roomSnapshot?.tier;
      const prevTel = Boolean(uiState.roomSnapshot?.telegraph?.active);
      uiState.roomSnapshot = data.snapshot;
      uiState.tier = data.snapshot.tier;
      uiState.stageEngine?.updateState(data.snapshot);

      if (!uiState.isHostView) {
        const nowTel = Boolean(data.snapshot.telegraph?.active);
        if (data.snapshot.phase !== prevPhase || (nowTel && !prevTel)) {
          uiState.localItem = pickRoomPhaseItem(data.snapshot.phase, nowTel);
          resetQuestionInputs(uiState.localItem);
          renderQuestionWorkspace();
        } else if (data.snapshot.tier !== prevTier) {
          resetQuestionInputs(uiState.localItem);
          renderQuestionWorkspace();
        }
      }
      renderRaidHud();
    } catch {
      // Ignore transient network hiccups
    }
  }

  function startRoomPolling() {
    if (uiState.pollTimer) clearInterval(uiState.pollTimer);
    pollRoomOnce();
    uiState.pollTimer = setInterval(() => {
      if (!document.hidden) pollRoomOnce();
    }, 1200);
  }

  // --- Render HUD & Host / Student Docks ---
  function getActiveSnapshot() {
    if (uiState.soloMachine) return uiState.soloMachine.getSnapshot();
    return uiState.roomSnapshot;
  }

  function renderTopAndTelegraphHud(snap) {
    if (!snap) return;
    if (els.hudGradeTag) {
      els.hudGradeTag.textContent = snap.grade === "p4" ? "P.4 ONLY" : "P.3 ONLY";
      els.hudGradeTag.dataset.grade = snap.grade;
    }
    if (els.hudPhaseTitle) {
      els.hudPhaseTitle.textContent = `PHASE ${snap.phase}/${snap.maxPhases}: ${snap.phaseName.toUpperCase()}`;
    }
    if (els.hudBossHpText) {
      els.hudBossHpText.textContent = `${snap.bossName} · ${snap.bossHp}/${snap.bossMaxHp} HP`;
    }
    if (els.hudRoomPill) {
      els.hudRoomPill.hidden = !uiState.roomCode;
      els.hudRoomPill.textContent = uiState.roomCode ? `ROOM ${uiState.roomCode}` : "";
    }

    const myRole = snap.myRole || "striker";
    paintPixelCrestCanvas(els.hudRoleCrest, myRole);
    if (els.hudRoleName) els.hudRoleName.textContent = myRole.toUpperCase();
    if (els.hudPlayerTag) {
      els.hudPlayerTag.textContent = uiState.user ? formatClassNameplate(uiState.user) : "SOLO RAIDER";
    }
    if (els.hudStreakVal) {
      els.hudStreakVal.textContent = String(uiState.soloMachine ? snap.streak : uiState.localStreak);
    }

    if (els.telegraphBanner) {
      if (snap.telegraph?.active) {
        els.telegraphBanner.hidden = false;
        const sec = Math.max(0, Number(snap.telegraph.remainingSec) || 0).toFixed(1);
        els.telegraphBanner.textContent = `BOSS CHARGE TELEGRAPH (${sec}s) — FAST ACCURATE CHECK RAISES TANK DOME!`;
      } else {
        els.telegraphBanner.hidden = true;
      }
    }
  }

  function renderRaidHud() {
    const snap = getActiveSnapshot();
    if (!snap) return;
    uiState.stageEngine?.updateState(snap);
    renderTopAndTelegraphHud(snap);

    if (uiState.isHostView) {
      els.hostDock.hidden = false;
      els.playDock.hidden = true;
      if (els.hostPinBig) els.hostPinBig.textContent = uiState.roomCode;
      if (els.hostPhaseFocus) els.hostPhaseFocus.textContent = snap.phaseFocus || snap.phaseName;
      for (const btn of els.hostTierBtns) {
        btn.classList.toggle("is-active", Number(btn.dataset.hostTier) === Number(snap.tier));
      }
      if (els.hostRosterList) {
        els.hostRosterList.innerHTML = "";
        const players = Array.isArray(snap.players) ? snap.players : [];
        if (players.length === 0) {
          const empty = document.createElement("div");
          empty.className = "spell-roster-empty";
          empty.textContent = `Waiting for raiders to join at /spell?room=${uiState.roomCode}`;
          els.hostRosterList.appendChild(empty);
        } else {
          for (const p of players) {
            const chip = document.createElement("div");
            chip.className = `spell-roster-chip role-${p.role || "striker"}`;
            const crest = document.createElement("canvas");
            crest.width = 18;
            crest.height = 18;
            crest.dataset.cssSize = "18";
            paintPixelCrestCanvas(crest, p.role || "striker");
            const label = document.createElement("span");
            label.textContent = `${formatClassNameplate(p)} [${(p.role || "striker").toUpperCase()}] x${p.streak || 0}`;
            chip.append(crest, label);
            els.hostRosterList.appendChild(chip);
          }
        }
      }
      return;
    }

    els.hostDock.hidden = true;
    els.playDock.hidden = false;

    if (snap.status === "victory") {
      els.victoryPanel.hidden = false;
      els.workspace.hidden = true;
      els.submitBtn.hidden = true;
      if (els.victorySummary) {
        els.victorySummary.textContent = `${snap.bossName} defeated! Final Score: ${uiState.soloMachine ? snap.score : uiState.localScore} · Best Streak: ${snap.maxStreak || uiState.localStreak}`;
      }
    } else {
      els.victoryPanel.hidden = true;
      els.workspace.hidden = false;
    }
  }

  // --- Render Tier 1 / Tier 2 / Tier 3 / Binary Question Workspace ---
  function getActiveQuestionItem() {
    if (uiState.soloMachine) return uiState.soloMachine.currentItem;
    return uiState.localItem;
  }

  function renderFeedbackBar() {
    if (!els.feedbackBar) return;
    if (!uiState.feedback) {
      els.feedbackBar.hidden = true;
      return;
    }
    els.feedbackBar.hidden = false;
    els.feedbackBar.dataset.kind = uiState.feedback.kind;
    els.feedbackBar.textContent = uiState.feedback.text;
  }

  function renderQuestionWorkspace() {
    const item = getActiveQuestionItem();
    const snap = getActiveSnapshot();
    if (!item || !els.workspace || uiState.isHostView) return;

    if (els.promptText) els.promptText.textContent = item.prompt;
    if (els.cueText) els.cueText.textContent = item.cue || "";

    // Price mode explicit badge ("ANSWER IN WORDS" vs "ANSWER IN DIGITS")
    if (els.priceBadge) {
      if (item.priceMode === "words") {
        els.priceBadge.hidden = false;
        els.priceBadge.textContent = "PRICE FORMAT: ANSWER IN WORDS";
      } else if (item.priceMode === "digits") {
        els.priceBadge.hidden = false;
        els.priceBadge.textContent = "PRICE FORMAT: ANSWER IN DIGITS ($XX.XX)";
      } else {
        els.priceBadge.hidden = true;
      }
    }

    if (els.hazardBadge) {
      els.hazardBadge.textContent = `TIER ${uiState.tier} · ${String(item.hazardTag || "SPELLING").replace(/_/g, " ").toUpperCase()}`;
    }

    // Reflexive sprite cue (1 highlighted student sprite for "yourself" vs 3 for "yourselves")
    if (els.reflexiveCanvas) {
      if (Number(item.spriteCueCount) > 0) {
        els.reflexiveCanvas.hidden = false;
        paintReflexiveCueCanvas(els.reflexiveCanvas, Number(item.spriteCueCount), performance.now() / 1000);
      } else {
        els.reflexiveCanvas.hidden = true;
      }
    }

    renderFeedbackBar();
    els.workspace.innerHTML = "";

    if (snap?.status === "victory") {
      els.submitBtn.hidden = true;
      return;
    }

    // 1. BINARY CHECKS (Reuses LiveVisualTokens unified true_false tick/cross colors & Canvas glyphs!)
    if (item.kind === "binary") {
      els.submitBtn.hidden = true;
      const row = document.createElement("div");
      row.className = "spell-binary-grid";
      (item.options || []).forEach((optLabel, idx) => {
        const style = LiveVisualTokens.getChoiceStyle("arcade", "true_false", idx);
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "spell-binary-pad";
        LiveVisualTokens.applyChoiceButtonStyle(btn, style);

        const glyphCvs = document.createElement("canvas");
        glyphCvs.width = 28;
        glyphCvs.height = 28;
        glyphCvs.dataset.cssSize = "28";
        LiveVisualTokens.drawGlyph(glyphCvs, idx === 0 ? "tick" : "cross", style.glyphColor, {
          size: 28,
          glyphMode: "pixel",
          strokeColor: style.glyphStroke,
          accentColor: style.glyphAccent
        });

        const txt = document.createElement("span");
        txt.className = "spell-binary-label";
        txt.textContent = optLabel;

        btn.append(glyphCvs, txt);
        btn.addEventListener("click", () => handleSubmitAttempt(idx));
        row.appendChild(btn);
      });
      els.workspace.appendChild(row);
      return;
    }

    els.submitBtn.hidden = false;

    // 2. TIER 1 — GUIDED CHUNKS (Ordered tappable pixel letter-blocks / phrase chunks)
    if (uiState.tier === 1) {
      const allChunks = [...(item.tier1?.chunks || [item.answer]), ...(item.tier1?.distractors || [])];
      // Deterministic shuffle by item.id
      const indexed = allChunks.map((text, idx) => ({ text, idx }));
      indexed.sort((a, b) => {
        const ha = (a.text.charCodeAt(0) * 31 + a.idx * 17 + item.id.charCodeAt(item.id.length - 1)) % 19;
        const hb = (b.text.charCodeAt(0) * 31 + b.idx * 17 + item.id.charCodeAt(item.id.length - 1)) % 19;
        return ha - hb;
      });

      const slotBox = document.createElement("div");
      slotBox.className = "spell-chunk-answer-tray";
      if (uiState.tier1Picked.length === 0) {
        const ph = document.createElement("span");
        ph.className = "spell-tray-placeholder";
        ph.textContent = "Tap pixel blocks below in order...";
        slotBox.appendChild(ph);
      } else {
        uiState.tier1Picked.forEach((entry, pIdx) => {
          const pill = document.createElement("button");
          pill.type = "button";
          pill.className = "spell-chunk-tile is-placed";
          pill.textContent = entry.text;
          pill.addEventListener("click", () => {
            uiState.tier1Picked.splice(pIdx, 1);
            audio.play("tile_click");
            renderQuestionWorkspace();
          });
          slotBox.appendChild(pill);
        });
      }

      const bankBox = document.createElement("div");
      bankBox.className = "spell-chunk-bank";
      for (const entry of indexed) {
        const used = uiState.tier1Picked.some((p) => p.idx === entry.idx);
        const tile = document.createElement("button");
        tile.type = "button";
        tile.className = "spell-chunk-tile";
        tile.disabled = used;
        tile.textContent = entry.text;
        tile.addEventListener("click", () => {
          uiState.tier1Picked.push(entry);
          audio.play("tile_click");
          renderQuestionWorkspace();
        });
        bankBox.appendChild(tile);
      }

      els.workspace.append(slotBox, bankBox);
      return;
    }

    // 3. TIER 2 — TRAP-LETTER FOCUS (Default: word/phrase frame + blanked curriculum hazard slots)
    if (uiState.tier === 2 && Array.isArray(item.tier2?.parts)) {
      const frameRow = document.createElement("div");
      frameRow.className = "spell-trap-frame";
      let slotCursor = 0;
      for (const part of item.tier2.parts) {
        if (typeof part === "string") {
          const span = document.createElement("span");
          span.className = "spell-frame-static";
          span.textContent = part;
          frameRow.appendChild(span);
        } else {
          const sIdx = slotCursor;
          slotCursor += 1;
          const slotInput = document.createElement("input");
          slotInput.type = "text";
          slotInput.className = "spell-trap-slot";
          if (sIdx === uiState.activeSlotIdx) slotInput.classList.add("is-focused");
          slotInput.value = uiState.tier2Slots[sIdx] || "";
          slotInput.placeholder = "_".repeat(Math.max(1, part.slot.length));
          slotInput.style.width = `${Math.max(2.6, part.slot.length * 1.05 + 1.2)}ch`;
          slotInput.setAttribute("autocorrect", "off");
          slotInput.setAttribute("autocapitalize", "off");
          slotInput.setAttribute("spellcheck", "false");
          slotInput.setAttribute("aria-label", `Hazard slot ${sIdx + 1}`);
          slotInput.addEventListener("focus", () => {
            uiState.activeSlotIdx = sIdx;
          });
          slotInput.addEventListener("input", (e) => {
            uiState.tier2Slots[sIdx] = e.target.value;
          });
          slotInput.addEventListener("keydown", (e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              handleSubmitAttempt();
            }
          });
          frameRow.appendChild(slotInput);
        }
      }

      const bankRow = document.createElement("div");
      bankRow.className = "spell-chunk-bank";
      const bankList = item.tier2.bank || [];
      bankList.forEach((chipText) => {
        const chip = document.createElement("button");
        chip.type = "button";
        chip.className = "spell-chunk-tile is-hazard-chip";
        chip.textContent = chipText;
        chip.addEventListener("click", () => {
          audio.play("tile_click");
          const targetIdx = Math.min(uiState.activeSlotIdx, Math.max(0, uiState.tier2Slots.length - 1));
          uiState.tier2Slots[targetIdx] = chipText;
          const nextEmpty = uiState.tier2Slots.findIndex((v, idx) => idx > targetIdx && !v);
          if (nextEmpty !== -1) uiState.activeSlotIdx = nextEmpty;
          else if (targetIdx + 1 < uiState.tier2Slots.length) uiState.activeSlotIdx = targetIdx + 1;
          renderQuestionWorkspace();
        });
        bankRow.appendChild(chip);
      });

      els.workspace.append(frameRow, bankRow);
      return;
    }

    // 4. TIER 3 — FULL SPELL STRIKE (Open keyboard typing with 1.5x critical damage bonus!)
    const wrap = document.createElement("div");
    wrap.className = "spell-full-input-wrap";
    const inp = document.createElement("input");
    inp.type = "text";
    inp.id = "spellTier3Input";
    inp.className = "spell-full-input";
    inp.placeholder = "Type full word or phrase (1.5x CRIT Strike)...";
    inp.setAttribute("autocorrect", "off");
    inp.setAttribute("autocapitalize", "off");
    inp.setAttribute("spellcheck", "false");
    inp.setAttribute("autocomplete", "off");
    inp.addEventListener("keydown", (e) => {
      if (e.key === "Enter") {
        e.preventDefault();
        handleSubmitAttempt();
      }
    });
    wrap.appendChild(inp);
    els.workspace.appendChild(wrap);
    setTimeout(() => inp.focus({ preventScroll: true }), 20);
  }

  function collectCurrentAttempt(item, explicitBinaryIdx = null) {
    if (explicitBinaryIdx !== null && explicitBinaryIdx !== undefined) return explicitBinaryIdx;
    if (!item) return "";
    if (uiState.tier === 1) {
      return uiState.tier1Picked.map((p) => p.text).join("");
    }
    if (uiState.tier === 2 && Array.isArray(item.tier2?.parts)) {
      if (uiState.tier2Slots.some((s) => !String(s || "").trim())) return "";
      let idx = 0;
      return item.tier2.parts
        .map((p) => (typeof p === "string" ? p : uiState.tier2Slots[idx++] || ""))
        .join("");
    }
    const inp = document.getElementById("spellTier3Input");
    return inp ? inp.value : "";
  }

  async function handleSubmitAttempt(explicitBinaryIdx = null) {
    const item = getActiveQuestionItem();
    if (!item) return;
    const rawAttempt = collectCurrentAttempt(item, explicitBinaryIdx);

    // Solo mode
    if (uiState.soloMachine) {
      const res = uiState.soloMachine.submit(rawAttempt, Date.now());
      if (res.outcome === "empty") return;
      if (res.outcome === "nudge") {
        audio.play("nudge_soft");
        uiState.feedback = { kind: "nudge", text: res.nudgeMessage };
        renderFeedbackBar();
        return;
      }
      if (!res.correct) {
        uiState.feedback = {
          kind: "miss",
          text: `Shield absorbed the slip! Pattern: ${res.correctionPattern}`
        };
        resetQuestionInputs(uiState.soloMachine.currentItem);
        renderRaidHud();
        renderQuestionWorkspace();
        return;
      }
      uiState.feedback = {
        kind: "hit",
        text: `${res.callout} (${res.canonicalAnswer})`
      };
      resetQuestionInputs(uiState.soloMachine.currentItem);
      renderRaidHud();
      renderQuestionWorkspace();
      return;
    }

    // Classroom Raid synced mode
    const snap = uiState.roomSnapshot;
    if (!snap || !uiState.roomCode) return;
    const elapsed = Math.max(200, Date.now() - uiState.localStartedMs);
    const localEval = evaluateSpellAttempt(item, rawAttempt, {
      tier: uiState.tier,
      role: snap.myRole || "striker",
      streak: uiState.localStreak,
      shieldDamaged: snap.shieldHp < snap.shieldMaxHp,
      telegraphActive: Boolean(snap.telegraph?.active),
      answerElapsedMs: elapsed
    });

    if (localEval.outcome === "empty") return;
    if (localEval.outcome === "nudge") {
      audio.play("nudge_soft");
      uiState.feedback = { kind: "nudge", text: localEval.nudgeMessage };
      renderFeedbackBar();
      return;
    }

    if (!localEval.correct) {
      uiState.localStreak = 0;
      uiState.feedback = {
        kind: "miss",
        text: `Shield absorbed the slip! Pattern: ${localEval.correctionPattern}`
      };
    } else {
      uiState.localStreak = localEval.nextStreak;
      uiState.localScore += localEval.damage * 10;
      uiState.feedback = {
        kind: "hit",
        text: `${localEval.callout} (${localEval.canonicalAnswer})`
      };
    }

    try {
      const res = await fetch("/api/spell/room/submit", {
        method: "POST",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          code: uiState.roomCode,
          itemId: item.id,
          grade: uiState.grade,
          correct: localEval.correct,
          crit: Boolean(localEval.crit),
          damage: localEval.damage || 0,
          heal: localEval.heal || 0,
          shieldBlock: localEval.shieldBlock || 0,
          callout: localEval.callout || ""
        })
      });
      const data = await res.json().catch(() => null);
      if (res.ok && data?.ok && data.snapshot) {
        uiState.roomSnapshot = data.snapshot;
        uiState.stageEngine?.updateState(data.snapshot);
      }
    } catch {
      // Next poll syncs state
    }

    if (localEval.correct) {
      const nextSnap = uiState.roomSnapshot || snap;
      uiState.localItem = pickRoomPhaseItem(nextSnap.phase, Boolean(nextSnap.telegraph?.active));
    }
    resetQuestionInputs(uiState.localItem);
    renderRaidHud();
    renderQuestionWorkspace();
  }

  // --- Host Controls & Button Listeners ---
  async function sendHostControl(action, extra = {}) {
    if (!uiState.roomCode) return;
    try {
      const res = await fetch("/api/spell/room/control", {
        method: "POST",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code: uiState.roomCode, action, ...extra })
      });
      const data = await res.json().catch(() => null);
      if (res.ok && data?.ok && data.snapshot) {
        uiState.roomSnapshot = data.snapshot;
        renderRaidHud();
      }
    } catch {
      // Ignore transient control error
    }
  }

  els.launchStartBtn?.addEventListener("click", () => {
    audio.unlock();
    if (uiState.launchMode === "solo") startSoloRaid();
    else joinClassroomRaid();
  });
  els.hostCreateBtn?.addEventListener("click", () => {
    audio.unlock();
    createHostClassroomRoom();
  });
  els.submitBtn?.addEventListener("click", () => handleSubmitAttempt());
  els.exitRaidBtn?.addEventListener("click", () => teardownRaidStage());
  els.victoryReplayBtn?.addEventListener("click", () => {
    if (uiState.soloMachine) startSoloRaid();
    else teardownRaidStage();
  });

  for (const btn of els.hostTierBtns) {
    btn.addEventListener("click", () => {
      const t = Number(btn.dataset.hostTier) || 2;
      sendHostControl("set_tier", { tier: t });
    });
  }
  els.hostChargeBtn?.addEventListener("click", () => sendHostControl("trigger_telegraph"));
  els.hostResetBtn?.addEventListener("click", () => sendHostControl("reset"));

  mountLaunchPreviews();
  syncLaunchSelectionUi();
  hydrateUser();

  return { uiState, teardownRaidStage };
}

if (typeof document !== "undefined") {
  const boot = () => {
    const root = document.getElementById("spellAppRoot");
    if (root) mountSpellBossRaidApp(root);
  };
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot);
  } else {
    boot();
  }
}
