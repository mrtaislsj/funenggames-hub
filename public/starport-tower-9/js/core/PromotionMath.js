// PromotionMath.js - Promotion Stripes, Tower Upgrades, Reward & Grade Math for Starport Tower 9
// Strict Zero-SVG, Zero-Emoji module

export const PROMOTION_RANKS = [
  { stripes: 1, minXp: 0, title: "FLIGHT CADET", rushTier: "TIER 1 // DUAL-BAY TRAINEE" },
  { stripes: 2, minXp: 250, title: "FLIGHT OFFICER", rushTier: "TIER 2 // ORBITAL VECTOR LEAD" },
  { stripes: 3, minXp: 600, title: "SENIOR CONTROLLER", rushTier: "TIER 3 // SOLAR-STORM SPECIALIST" },
  { stripes: 4, minXp: 1100, title: "BAY COMMANDER", rushTier: "TIER 4 // MULTI-BAY RUSH MASTER" },
  { stripes: 5, minXp: 1750, title: "TOWER 9 ADMIRAL", rushTier: "TIER 5 // SUPREME STARPORT ACE" }
];

export const UPGRADE_CATALOG = {
  squelch: {
    id: "squelch",
    name: "COMMS SQUELCH FILTER",
    maxLevel: 3,
    costs: [0, 120, 260],
    descriptions: [
      "Lv.1 Standard Orbital Radio (2.0s squelch lockout, 100% congestion spike)",
      "Lv.2 Adaptive Bandpass Filter (1.7s squelch lockout, -20% congestion spike)",
      "Lv.3 Quantum Noise Suppressor (1.4s squelch lockout, -40% congestion spike)"
    ]
  },
  radar: {
    id: "radar",
    name: "ORBITAL RADAR ARRAY",
    maxLevel: 3,
    costs: [0, 130, 280],
    descriptions: [
      "Lv.1 Sector Dish (1 Radar Ping, 1 False-Vector Filter, 1.0x Credits)",
      "Lv.2 Phased Telemetry Array (2 Radar Pings, 2 Filters, 1.25x Credits)",
      "Lv.3 Deep-Orbit Horizon Grid (3 Radar Pings, 3 Filters, 1.5x Credits)"
    ]
  },
  clamps: {
    id: "clamps",
    name: "TRACTOR DOCKING CLAMPS",
    maxLevel: 3,
    costs: [0, 140, 300],
    descriptions: [
      "Lv.1 Magnetic Landing Pads (Standard Safety Rating buffer)",
      "Lv.2 Hydraulic Approach Dampers (-25% diversion Safety loss)",
      "Lv.3 Auto-Stabilizer Beacon (-45% Safety loss + 1 Auto Holding-Pattern Save)"
    ]
  }
};

export function normalizeUpgrades(raw = {}) {
  const clampLv = (v) => Math.max(1, Math.min(3, Math.floor(Number(v) || 1)));
  return {
    squelch: clampLv(raw.squelch),
    radar: clampLv(raw.radar),
    clamps: clampLv(raw.clamps)
  };
}

export function getUpgradeStats(rawUpgrades = {}) {
  const u = normalizeUpgrades(rawUpgrades);

  const squelchMsByLv = [2000, 1700, 1400];
  const congestionScaleByLv = [1.0, 0.8, 0.6];

  const pingChargesByLv = [1, 2, 3];
  const filterChargesByLv = [1, 2, 3];
  const rewardMultByLv = [1.0, 1.25, 1.5];

  const safetyScaleByLv = [1.0, 0.75, 0.55];
  const emergencyStabilizer = u.clamps >= 3;

  return {
    upgrades: u,
    squelchMs: squelchMsByLv[u.squelch - 1],
    congestionScale: congestionScaleByLv[u.squelch - 1],
    pingCharges: pingChargesByLv[u.radar - 1],
    filterCharges: filterChargesByLv[u.radar - 1],
    rewardMult: rewardMultByLv[u.radar - 1],
    safetyScale: safetyScaleByLv[u.clamps - 1],
    emergencyStabilizer
  };
}

export function applyUpgradePurchase(currentUpgrades, currentCredits, trackId) {
  const spec = UPGRADE_CATALOG[trackId];
  if (!spec) {
    return { ok: false, reason: "UNKNOWN_UPGRADE", upgrades: normalizeUpgrades(currentUpgrades), credits: currentCredits };
  }
  const normalized = normalizeUpgrades(currentUpgrades);
  const curLv = normalized[trackId];
  if (curLv >= spec.maxLevel) {
    return { ok: false, reason: "MAX_LEVEL", upgrades: normalized, credits: currentCredits };
  }
  const cost = spec.costs[curLv];
  if ((Number(currentCredits) || 0) < cost) {
    return { ok: false, reason: "INSUFFICIENT_CREDITS", cost, upgrades: normalized, credits: currentCredits };
  }
  const nextUpgrades = { ...normalized, [trackId]: curLv + 1 };
  return {
    ok: true,
    trackId,
    newLevel: curLv + 1,
    cost,
    upgrades: nextUpgrades,
    credits: Math.round(Number(currentCredits) - cost)
  };
}

export function getPromotionRank(xp = 0) {
  const cleanXp = Math.max(0, Math.floor(Number(xp) || 0));
  let current = PROMOTION_RANKS[0];
  let next = null;
  for (let i = 0; i < PROMOTION_RANKS.length; i++) {
    if (cleanXp >= PROMOTION_RANKS[i].minXp) {
      current = PROMOTION_RANKS[i];
      next = PROMOTION_RANKS[i + 1] || null;
    }
  }
  const span = next ? next.minXp - current.minXp : 1;
  const into = next ? cleanXp - current.minXp : 1;
  const pct = next ? Math.max(0, Math.min(100, Math.round((into / span) * 100))) : 100;
  return {
    ...current,
    xp: cleanXp,
    nextRank: next,
    progressPct: pct
  };
}

export function calculateFlightReward({ isRushHour = false, firstTry = true, streak = 1, rewardMult = 1.0 }) {
  const baseCredits = isRushHour ? 60 : 22;
  const baseXp = isRushHour ? 85 : 30;
  const firstTryBonus = firstTry ? (isRushHour ? 20 : 10) : 0;
  const streakBonus = Math.min(25, Math.max(0, (streak - 1) * 4));

  const credits = Math.round((baseCredits + firstTryBonus + streakBonus) * rewardMult);
  const xp = Math.round(baseXp + firstTryBonus + streakBonus * 1.2);
  const hubPoints = isRushHour ? (firstTry ? 6 : 4) : firstTry ? 3 : 2;

  return { credits, xp, hubPoints };
}

export function computeShiftGrade({ firstTryCount, totalQuestions, safetyRating, airspaceCongestion, diversions }) {
  const total = Math.max(1, totalQuestions);
  const accRatio = firstTryCount / total;
  if (accRatio >= 0.9 && safetyRating >= 80 && diversions === 0 && airspaceCongestion <= 36) return "S";
  if (accRatio >= 0.75 && safetyRating >= 60) return "A";
  if (accRatio >= 0.55) return "B";
  return "C";
}
