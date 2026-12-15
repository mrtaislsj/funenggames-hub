// SubmersibleMath.js - Drydock Upgrade Tracks (Hull, Floodlights, Sonar Array), Rewards & Grading
// Strict Zero-SVG, Zero-Emoji module

export const UPGRADE_TRACKS = {
  hull: {
    id: "hull",
    name: "PRESSURE HULL",
    iconId: "hull",
    tagline: "Mitigates Oxygen & Battery loss under trench hazards",
    tiers: [
      {
        level: 1,
        cost: 0,
        title: "Riveted Iron Sphere",
        desc: "Standard bathysphere shell (0% hazard drain reduction).",
        damageScale: 1.0,
        emergencyBubble: false
      },
      {
        level: 2,
        cost: 80,
        title: "Brass-Ribbed Titanium",
        desc: "-25% Oxygen & Battery drain from wrong taps or hazard strikes.",
        damageScale: 0.75,
        emergencyBubble: false
      },
      {
        level: 3,
        cost: 180,
        title: "Abyssal Dreadnought Shell",
        desc: "-45% drain + 1x Emergency Air Bubble auto-save per dive at 0% O2.",
        damageScale: 0.55,
        emergencyBubble: true
      }
    ]
  },
  floodlights: {
    id: "floodlights",
    name: "FLOODLIGHT ARRAY",
    iconId: "floodlight",
    tagline: "Expands volumetric dive beam & illuminates target log zones",
    tiers: [
      {
        level: 1,
        cost: 0,
        title: "Single Halogen Lamp",
        desc: "Narrow forward beam cone (0 free Spotlight pings).",
        spotlightCharges: 0,
        beamTier: 1,
        markCleared: false
      },
      {
        level: 2,
        cost: 80,
        title: "Twin Deep-Beam Projectors",
        desc: "Wide volumetric light cone + 1 free Log Spotlight charge per dive.",
        spotlightCharges: 1,
        beamTier: 2,
        markCleared: false
      },
      {
        level: 3,
        cost: 180,
        title: "Xenon Trench Sunburst",
        desc: "Maximum abyssal beam + 2 free Log Spotlights + marks cleared sentences.",
        spotlightCharges: 2,
        beamTier: 3,
        markCleared: true
      }
    ]
  },
  sonar: {
    id: "sonar",
    name: "SONAR TRANSDUCER",
    iconId: "sonar",
    tagline: "Boosts Salvage Credits, filters decoys & speeds static recovery",
    tiers: [
      {
        level: 1,
        cost: 0,
        title: "Basic Hydrophone",
        desc: "1.0x Salvage Credits & 2.0s sonar static recovery.",
        rewardMult: 1.0,
        staticMs: 2000,
        filterCharges: 0,
        bossFrequencyHint: false
      },
      {
        level: 2,
        cost: 90,
        title: "Pulse-Doppler Array",
        desc: "+25% Salvage Credits & XP + 1 free Decoy Filter charge per dive.",
        rewardMult: 1.25,
        staticMs: 2000,
        filterCharges: 1,
        bossFrequencyHint: false
      },
      {
        level: 3,
        cost: 200,
        title: "Leviathan Harmonic Array",
        desc: "+50% Credits & XP, faster 1.4s static recovery, 2 Filters & Boss pulse.",
        rewardMult: 1.5,
        staticMs: 1400,
        filterCharges: 2,
        bossFrequencyHint: true
      }
    ]
  }
};

export const CAPTAIN_RANKS = [
  { minXp: 0, title: "Deckhand" },
  { minXp: 250, title: "Sonar Ensign" },
  { minXp: 600, title: "Dive Officer" },
  { minXp: 1100, title: "Trench Captain" },
  { minXp: 1800, title: "Abyssal Commander" }
];

export function normalizeUpgrades(upgrades = {}) {
  const clampLvl = (v) => Math.max(1, Math.min(3, Math.floor(Number(v) || 1)));
  return {
    hull: clampLvl(upgrades.hull),
    floodlights: clampLvl(upgrades.floodlights),
    sonar: clampLvl(upgrades.sonar)
  };
}

export function getUpgradeStats(upgrades = {}) {
  const norm = normalizeUpgrades(upgrades);
  const hullTier = UPGRADE_TRACKS.hull.tiers[norm.hull - 1];
  const lightTier = UPGRADE_TRACKS.floodlights.tiers[norm.floodlights - 1];
  const sonarTier = UPGRADE_TRACKS.sonar.tiers[norm.sonar - 1];
  return {
    levels: norm,
    hullTier,
    lightTier,
    sonarTier,
    damageScale: hullTier.damageScale,
    emergencyBubble: hullTier.emergencyBubble,
    spotlightCharges: lightTier.spotlightCharges,
    beamTier: lightTier.beamTier,
    markCleared: lightTier.markCleared,
    rewardMult: sonarTier.rewardMult,
    staticMs: sonarTier.staticMs,
    filterCharges: sonarTier.filterCharges,
    bossFrequencyHint: sonarTier.bossFrequencyHint
  };
}

export function canPurchaseUpgrade(upgrades, credits, trackId) {
  const track = UPGRADE_TRACKS[trackId];
  if (!track) return { ok: false, reason: "Unknown system track." };
  const norm = normalizeUpgrades(upgrades);
  const currentLevel = norm[trackId];
  if (currentLevel >= 3) return { ok: false, reason: "Maximum upgrade tier reached." };
  const nextTier = track.tiers[currentLevel];
  const avail = Math.max(0, Math.floor(Number(credits) || 0));
  if (avail < nextTier.cost) {
    return { ok: false, reason: `Need ${nextTier.cost} CR (have ${avail} CR).`, cost: nextTier.cost };
  }
  return { ok: true, nextLevel: nextTier.level, cost: nextTier.cost, tier: nextTier };
}

export function applyUpgradePurchase(upgrades, credits, trackId) {
  const check = canPurchaseUpgrade(upgrades, credits, trackId);
  if (!check.ok) return check;
  const norm = normalizeUpgrades(upgrades);
  return {
    ok: true,
    trackId,
    newLevel: check.nextLevel,
    cost: check.cost,
    tier: check.tier,
    upgrades: { ...norm, [trackId]: check.nextLevel },
    credits: Math.max(0, Math.floor(Number(credits) || 0) - check.cost)
  };
}

export function calculateStageReward({
  streak = 1,
  isBoss = false,
  isDirectTrueFalse = false,
  wrongTapCount = 0,
  wrongMcCount = 0,
  hasty = false,
  rewardMult = 1.0
} = {}) {
  const baseCredits = isBoss ? 52 : 18;
  const baseXp = isBoss ? 90 : 32;
  const cleanEvidenceBonus = !isDirectTrueFalse && wrongTapCount === 0 && !hasty ? 6 : 0;
  const streakMult = Math.min(1.6, 1 + Math.max(0, streak - 1) * 0.08);
  const penaltyScale = wrongMcCount === 0 ? 1.0 : Math.max(0.45, 1 - wrongMcCount * 0.3);

  const credits = Math.max(6, Math.round((baseCredits + cleanEvidenceBonus) * streakMult * penaltyScale * rewardMult));
  const xp = Math.max(12, Math.round(baseXp * streakMult * penaltyScale * rewardMult));
  const coins = isBoss ? (wrongMcCount === 0 ? 10 : 6) : wrongMcCount === 0 ? 3 : 2;
  const o2Heal = isBoss ? 25 : wrongMcCount === 0 ? 8 : 3;
  const batHeal = isBoss ? 25 : wrongTapCount === 0 ? 7 : 3;

  return {
    credits,
    xp,
    coins,
    o2Heal,
    batHeal,
    multiplier: Number((streakMult * rewardMult).toFixed(2))
  };
}

export function computeDiveGrade({ firstTryMcCount = 0, totalQuestions = 11, totalWrongTaps = 0, surfaceCount = 0 } = {}) {
  const acc = totalQuestions > 0 ? firstTryMcCount / totalQuestions : 0;
  if (acc >= 0.9 && totalWrongTaps <= 2 && surfaceCount === 0) return "S";
  if (acc >= 0.75 && totalWrongTaps <= 6 && surfaceCount <= 1) return "A";
  if (acc >= 0.55) return "B";
  return "C";
}

export function getCaptainRank(xp = 0) {
  const val = Math.max(0, Number(xp) || 0);
  let chosen = CAPTAIN_RANKS[0];
  for (const r of CAPTAIN_RANKS) {
    if (val >= r.minXp) chosen = r;
  }
  return chosen;
}
