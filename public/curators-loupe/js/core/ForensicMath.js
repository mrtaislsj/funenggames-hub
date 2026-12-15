// ForensicMath.js - RPG Forensic Tool Upgrades, Curator Ranks, Appraisal Grades & Reward Math
// Strict Zero-SVG, Zero-Emoji module

export const UPGRADE_TRACKS = {
  uvLight: {
    id: "uvLight",
    name: "UV Light Filter",
    code: "365NM FLUORESCENCE",
    maxLevel: 3,
    costs: [0, 90, 180],
    descriptions: [
      "Lv.1 Standard Lamp: 2 UV charges per appraisal. Highlights key date, sport, and material nouns.",
      "Lv.2 Quartz Array: 4 UV charges per appraisal. Reveals deeper causal & contrast markers (because, but not).",
      "Lv.3 Master Blacklight: 6 UV charges per appraisal + +10% Sovereign appraisal bonus."
    ]
  },
  xrayOverlay: {
    id: "xrayOverlay",
    name: "X-Ray Overlay",
    code: "SUBTEXT RADIOGRAPH",
    maxLevel: 3,
    costs: [0, 100, 200],
    descriptions: [
      "Lv.1 Pinhole Scan: 2 X-Ray charges per appraisal. Reveals curator subtext notes on tough questions.",
      "Lv.2 Spectral Plate: 4 X-Ray charges. Unlocks deep inference & pronoun annotations + target paragraph band.",
      "Lv.3 Quantum Radiograph: 6 X-Ray charges + deep subtext + +15% Sovereign appraisal bonus."
    ]
  },
  loupePrecision: {
    id: "loupePrecision",
    name: "Brass Loupe Optics",
    code: "ACHROMATIC DOUBLET",
    maxLevel: 3,
    costs: [0, 85, 170],
    descriptions: [
      "Lv.1 10x Brass Lens: Standard Credibility loss (-15%) and 2.5s Recalibrating Magnifier cooldown.",
      "Lv.2 Ruby Gimbal Lens: Softens Credibility loss (-11%) and trims recalibration to 2.1s.",
      "Lv.3 Royal Chronometer Loupe: Minimal Credibility loss (-8%), 1.8s recalibration + 1 Affidavit Shield."
    ]
  }
};

export function normalizeUpgrades(raw = {}) {
  const clamp = (val) => Math.max(1, Math.min(3, Math.round(Number(val) || 1)));
  return {
    uvLight: clamp(raw?.uvLight),
    xrayOverlay: clamp(raw?.xrayOverlay),
    loupePrecision: clamp(raw?.loupePrecision)
  };
}

export function getUpgradeStats(rawUpgrades = {}) {
  const u = normalizeUpgrades(rawUpgrades);

  const uvCharges = [2, 4, 6][u.uvLight - 1];
  const uvDeep = u.uvLight >= 2;

  const xrayCharges = [2, 4, 6][u.xrayOverlay - 1];
  const xrayDeep = u.xrayOverlay >= 2;

  const tapDrain = [15, 11, 8][u.loupePrecision - 1];
  const verdictDrain = [12, 9, 7][u.loupePrecision - 1];
  const cooldownMs = [2500, 2100, 1800][u.loupePrecision - 1];
  const affidavitShield = u.loupePrecision >= 3;

  const rewardMult =
    1 +
    (u.uvLight === 3 ? 0.1 : 0) +
    (u.xrayOverlay === 3 ? 0.15 : 0);

  return {
    levels: u,
    uvCharges,
    uvDeep,
    xrayCharges,
    xrayDeep,
    tapDrain,
    verdictDrain,
    cooldownMs,
    affidavitShield,
    rewardMult
  };
}

export function applyUpgradePurchase(rawUpgrades, currentCredits, trackId) {
  const track = UPGRADE_TRACKS[trackId];
  if (!track) {
    return { ok: false, reason: "Unknown forensic instrument." };
  }
  const upgrades = normalizeUpgrades(rawUpgrades);
  const currentLvl = upgrades[trackId];
  if (currentLvl >= track.maxLevel) {
    return { ok: false, reason: "Instrument already at maximum tier." };
  }
  const cost = track.costs[currentLvl];
  const credits = Math.max(0, Math.floor(Number(currentCredits) || 0));
  if (credits < cost) {
    return { ok: false, reason: `Requires ${cost} Sovereigns.` };
  }
  const nextUpgrades = {
    ...upgrades,
    [trackId]: currentLvl + 1
  };
  return {
    ok: true,
    trackId,
    newLevel: currentLvl + 1,
    cost,
    credits: credits - cost,
    upgrades: nextUpgrades
  };
}

export function getCuratorRank(xp = 0) {
  const val = Math.max(0, Number(xp) || 0);
  if (val >= 1400) return "GRAND ANTIQUARIAN";
  if (val >= 850) return "MASTER CURATOR";
  if (val >= 420) return "SENIOR AUTHENTICATOR";
  if (val >= 160) return "ARCHIVE CATALOGUER";
  return "APPRENTICE";
}

export function calculateLotReward({
  streak = 1,
  isDirectTrueFalse = false,
  wrongTapCount = 0,
  wrongVerdictCount = 0,
  rewardMult = 1
}) {
  const baseCredits = isDirectTrueFalse ? 18 : 22;
  const streakBonus = Math.min(14, Math.max(0, (streak - 1) * 2));
  const cleanBonus = wrongTapCount === 0 && wrongVerdictCount === 0 ? 6 : 0;
  const rawCredits = (baseCredits + streakBonus + cleanBonus) * rewardMult;
  const credits = Math.max(8, Math.round(rawCredits));

  const xp = Math.round(credits * 1.25);
  const hubPoints = wrongVerdictCount === 0 ? 3 : 2;
  const credibilityHeal = wrongTapCount === 0 && wrongVerdictCount === 0 ? 4 : 0;

  return {
    credits,
    xp,
    hubPoints,
    credibilityHeal
  };
}

export function computeAppraisalGrade({
  firstTryCount = 0,
  totalQuestions = 10,
  credibilityRemaining = 100,
  totalWrongTaps = 0
}) {
  const ratio = totalQuestions > 0 ? firstTryCount / totalQuestions : 0;
  if (ratio >= 0.9 && credibilityRemaining >= 75 && totalWrongTaps <= 2) {
    return "S";
  }
  if (ratio >= 0.8 && credibilityRemaining >= 50) {
    return "A";
  }
  if (ratio >= 0.6) {
    return "B";
  }
  return "C";
}
