// RosterMath.js - 4-Athlete Squad Definitions, Streak Trait Scaling, Recruitment & Coach Ranks
// Strict Zero-SVG, Zero-Emoji module

export const ROSTER_ATHLETES = [
  {
    id: "playmaker",
    number: "10",
    name: "KAI \"VISION\" CHEN",
    role: "PLAYMAKER",
    traitName: "VISION SPLIT",
    accent: "#00f0ff",
    jerseyPrimary: "#0284c7",
    jerseyTrim: "#38bdf8",
    defaultLevel: 1,
    maxLevel: 3,
    costs: [0, 120, 240],
    summary: "Eliminates 2 wrong play-calls after 2 consecutive first-tap evidence finds.",
    tiers: [
      "BENCHED",
      "LV 1: 2 consecutive first-tap finds eliminate 2 wrong MC options.",
      "LV 2: Vision Split also restores +6s Play-Clock when triggered.",
      "LV 3: Vision Split restores +10s Play-Clock and awards +25 bonus XP."
    ]
  },
  {
    id: "striker",
    number: "07",
    name: "MAYA \"BLITZ\" SILVA",
    role: "WING STRIKER",
    traitName: "MOMENTUM SURGE",
    accent: "#fbbf24",
    jerseyPrimary: "#d97706",
    jerseyTrim: "#fde047",
    defaultLevel: 1,
    maxLevel: 3,
    costs: [0, 120, 240],
    summary: "Reading streaks supercharge scoreboard points and Match Credits.",
    tiers: [
      "BENCHED",
      "LV 1: At 3x+ answer streak, +1 bonus score point & 1.25x Credits.",
      "LV 2: At 3x+ answer streak, +2 bonus score points & 1.40x Credits.",
      "LV 3: Activates early at 2x+ answer streak with +2 score & 1.60x Credits."
    ]
  },
  {
    id: "captain",
    number: "01",
    name: "TARIQ \"ANCHOR\" OSEI",
    role: "TEAM CAPTAIN",
    traitName: "CLOCK SHIELD",
    accent: "#34d399",
    jerseyPrimary: "#059669",
    jerseyTrim: "#6ee7b7",
    defaultLevel: 0,
    maxLevel: 3,
    costs: [90, 160, 260],
    summary: "Adds extra Timeouts, shields Play-Clock loss, and shortens Crowd-Boo lockouts.",
    tiers: [
      "NOT RECRUITED (90 CR): Base 3 Timeouts, 100s Play-Clock, 2.0s Boo Lockout.",
      "LV 1: +1 Extra Timeout (4 total) and -25% Play-Clock penalty.",
      "LV 2: 110s Max Play-Clock, -40% Clock penalty, 1.6s Boo Lockout.",
      "LV 3: 120s Max Play-Clock, -50% Clock penalty, 1.3s Boo Lockout + 1 Clutch Clock Save."
    ]
  },
  {
    id: "analyst",
    number: "24",
    name: "SORA \"LENS\" TAKAHASHI",
    role: "VIDEO ANALYST",
    traitName: "FILM ROOM SCAN",
    accent: "#c084fc",
    jerseyPrimary: "#7c3aed",
    jerseyTrim: "#d8b4fe",
    defaultLevel: 0,
    maxLevel: 3,
    costs: [80, 150, 250],
    summary: "Unlocks tactical Film Scan paragraph dimming, Playbook Cut, and Huddle Breathers.",
    tiers: [
      "NOT RECRUITED (80 CR): 1 starter Film Scan charge per half.",
      "LV 1: 2 Film Scans (dims non-target blocks) + 1 Playbook Cut (-1 wrong option).",
      "LV 2: 3 Film Scans + 2 Playbook Cuts + 1 Huddle Breather (+20s Clock).",
      "LV 3: 4 Film Scans + 3 Playbook Cuts + 2 Huddle Breathers (+25s Clock)."
    ]
  }
];

export const COACH_RANKS = [
  { minXp: 0, title: "Rookie Scout" },
  { minXp: 250, title: "Assistant Tactician" },
  { minXp: 650, title: "Halftime Coordinator" },
  { minXp: 1200, title: "Head Strategist" },
  { minXp: 2000, title: "Championship Mastermind" }
];

export function normalizeRoster(raw = {}) {
  const clean = {};
  for (const athlete of ROSTER_ATHLETES) {
    const val = raw && typeof raw[athlete.id] === "number" ? Math.floor(raw[athlete.id]) : athlete.defaultLevel;
    clean[athlete.id] = Math.max(athlete.defaultLevel, Math.min(athlete.maxLevel, val));
  }
  return clean;
}

export function getRosterStats(rawRoster = {}) {
  const roster = normalizeRoster(rawRoster);

  // Playmaker (#10 Kai)
  const playmakerLv = roster.playmaker;
  const playmakerElimCount = playmakerLv >= 1 ? 2 : 0;
  const playmakerClockBonus = playmakerLv === 2 ? 6 : playmakerLv >= 3 ? 10 : 0;
  const playmakerXpBonus = playmakerLv >= 3 ? 25 : 0;

  // Wing Striker (#7 Maya)
  const strikerLv = roster.striker;
  const strikerStreakThreshold = strikerLv >= 3 ? 2 : 3;
  const strikerBonusPoints = strikerLv >= 2 ? 2 : strikerLv === 1 ? 1 : 0;
  const strikerCreditMult = strikerLv >= 3 ? 1.6 : strikerLv === 2 ? 1.4 : strikerLv === 1 ? 1.25 : 1.0;

  // Team Captain (#1 Tariq)
  const captainLv = roster.captain;
  const maxTimeouts = captainLv >= 1 ? 4 : 3;
  const maxPlayClock = captainLv >= 3 ? 120 : captainLv === 2 ? 110 : 100;
  const clockPenaltyScale = captainLv >= 3 ? 0.5 : captainLv === 2 ? 0.6 : captainLv === 1 ? 0.75 : 1.0;
  const booDurationMs = captainLv >= 3 ? 1300 : captainLv === 2 ? 1600 : 2000;
  const clutchSaveAvailable = captainLv >= 3;

  // Video Analyst (#24 Sora)
  const analystLv = roster.analyst;
  const scanCharges = analystLv >= 3 ? 4 : analystLv === 2 ? 3 : analystLv === 1 ? 2 : 1;
  const cutCharges = analystLv >= 3 ? 3 : analystLv === 2 ? 2 : analystLv === 1 ? 1 : 0;
  const breatherCharges = analystLv >= 3 ? 2 : analystLv === 2 ? 1 : 0;
  const breatherRestoreSec = analystLv >= 3 ? 25 : 20;

  return {
    roster,
    playmakerLv,
    playmakerElimCount,
    playmakerClockBonus,
    playmakerXpBonus,
    strikerLv,
    strikerStreakThreshold,
    strikerBonusPoints,
    strikerCreditMult,
    captainLv,
    maxTimeouts,
    maxPlayClock,
    clockPenaltyScale,
    booDurationMs,
    clutchSaveAvailable,
    analystLv,
    scanCharges,
    cutCharges,
    breatherCharges,
    breatherRestoreSec
  };
}

export function getNextUpgradeCost(rawRoster, athleteId) {
  const roster = normalizeRoster(rawRoster);
  const meta = ROSTER_ATHLETES.find((a) => a.id === athleteId);
  if (!meta) return null;
  const currentLv = roster[athleteId];
  if (currentLv >= meta.maxLevel) return null;
  return meta.costs[currentLv];
}

export function applyRosterUpgrade(rawRoster, currentCredits, athleteId) {
  const roster = normalizeRoster(rawRoster);
  const credits = Math.max(0, Math.floor(Number(currentCredits) || 0));
  const meta = ROSTER_ATHLETES.find((a) => a.id === athleteId);
  if (!meta) {
    return { ok: false, reason: "unknown_athlete", roster, credits };
  }
  const currentLv = roster[athleteId];
  if (currentLv >= meta.maxLevel) {
    return { ok: false, reason: "max_level", roster, credits };
  }
  const cost = meta.costs[currentLv];
  if (credits < cost) {
    return { ok: false, reason: "insufficient_credits", cost, roster, credits };
  }

  const nextRoster = {
    ...roster,
    [athleteId]: currentLv + 1
  };
  return {
    ok: true,
    athleteId,
    wasRecruit: currentLv === 0,
    newLevel: currentLv + 1,
    cost,
    credits: credits - cost,
    roster: nextRoster
  };
}

export function getCoachRank(totalXp = 0) {
  const xp = Math.max(0, Math.floor(Number(totalXp) || 0));
  let active = COACH_RANKS[0];
  for (const tier of COACH_RANKS) {
    if (xp >= tier.minXp) active = tier;
  }
  return active;
}
