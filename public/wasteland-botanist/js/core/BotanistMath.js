// BotanistMath.js - Outpost Upgrades, Botanist Ranks, Harvest Grades & Seed Rewards
// Strict Zero-SVG, Zero-Emoji module

export const UPGRADE_TRACKS = {
  cistern: {
    id: "cistern",
    name: "Rain-Catcher Cistern",
    code: "SYS-H2O",
    levels: [
      {
        level: 1,
        title: "Patchwork Tarps",
        cost: 0,
        desc: "Standard 100% Freshwater Rations tank."
      },
      {
        level: 2,
        title: "Copper Mist Condenser",
        cost: 120,
        desc: "Reduces Freshwater & Soil drain from careless taps by 20%."
      },
      {
        level: 3,
        title: "Atmospheric Dew Shield",
        cost: 260,
        desc: "Reduces ration drain by 35% and auto-rescues once at 0% H2O."
      }
    ]
  },
  mycelium: {
    id: "mycelium",
    name: "Mycelium Sensor Grid",
    code: "SYS-MYC",
    levels: [
      {
        level: 1,
        title: "Root-Tip Probe",
        cost: 0,
        desc: "2 Mycelium Pulse charges per run + Heirloom passive resonance."
      },
      {
        level: 2,
        title: "Fungal Relay Mesh",
        cost: 130,
        desc: "3 Mycelium Pulse charges + starter Dawn-Spore inference resonance."
      },
      {
        level: 3,
        title: "Biosphere Neural Web",
        cost: 280,
        desc: "4 Mycelium Pulse charges + deep heirloom inference guidance."
      }
    ]
  },
  purifier: {
    id: "purifier",
    name: "Bio-Char Soil Purifier",
    code: "SYS-PUR",
    levels: [
      {
        level: 1,
        title: "Charcoal Sieve",
        cost: 0,
        desc: "1 Blight Filter (eliminates 1 toxic choice) + 2.0s lockout recovery."
      },
      {
        level: 2,
        title: "Alkaline Kiln Bed",
        cost: 140,
        desc: "2 Blight Filters + +15% Seed Credits harvest yield."
      },
      {
        level: 3,
        title: "Zero-Toxin Bioreactor",
        cost: 300,
        desc: "3 Blight Filters + +30% Seed Credits harvest yield."
      }
    ]
  }
};

export function normalizeUpgrades(raw = {}) {
  const clampLvl = (v) => Math.max(1, Math.min(3, Math.round(Number(v) || 1)));
  return {
    cistern: clampLvl(raw?.cistern),
    mycelium: clampLvl(raw?.mycelium),
    purifier: clampLvl(raw?.purifier)
  };
}

export function getUpgradeStats(raw = {}) {
  const u = normalizeUpgrades(raw);
  const damageScales = { 1: 1.0, 2: 0.8, 3: 0.65 };
  const creditMultipliers = { 1: 1.0, 2: 1.15, 3: 1.3 };

  return {
    levels: u,
    damageScale: damageScales[u.cistern] || 1.0,
    dewShield: u.cistern >= 3,
    pulseCharges: 1 + u.mycelium,
    starterResonance: u.mycelium >= 2,
    filterCharges: u.purifier,
    creditMultiplier: creditMultipliers[u.purifier] || 1.0,
    lockoutMs: 2000
  };
}

export function applyUpgradePurchase(currentUpgrades, currentCredits, trackId) {
  const track = UPGRADE_TRACKS[trackId];
  if (!track) return { ok: false, reason: "Unknown outpost system." };

  const norm = normalizeUpgrades(currentUpgrades);
  const curLvl = norm[trackId];
  if (curLvl >= 3) return { ok: false, reason: "System already at maximum tier." };

  const nextTier = track.levels[curLvl];
  const credits = Math.max(0, Math.round(Number(currentCredits) || 0));
  if (credits < nextTier.cost) {
    return { ok: false, reason: `Need ${nextTier.cost} Seed Credits.` };
  }

  return {
    ok: true,
    trackId,
    newLevel: curLvl + 1,
    cost: nextTier.cost,
    credits: credits - nextTier.cost,
    upgrades: {
      ...norm,
      [trackId]: curLvl + 1
    }
  };
}

export function getBotanistRank(xp = 0) {
  const val = Math.max(0, Number(xp) || 0);
  if (val >= 1600) return "EDEN ARCHITECT";
  if (val >= 1000) return "BIOME KEEPER";
  if (val >= 500) return "GREENHOUSE WARDEN";
  if (val >= 200) return "SOIL SURVEYOR";
  return "SEEDLING SCOUT";
}

export function calculateStageReward({
  firstTryMc = true,
  wrongTapsOnQ = 0,
  streak = 1,
  creditMultiplier = 1
} = {}) {
  const baseXp = firstTryMc ? 45 : 25;
  const cleanBonusXp = wrongTapsOnQ === 0 ? 15 : 0;
  const streakXp = Math.min(30, Math.max(0, (streak - 1) * 5));
  const xp = baseXp + cleanBonusXp + streakXp;

  const baseCredits = firstTryMc ? 32 : 18;
  const cleanCredits = wrongTapsOnQ === 0 ? 10 : 0;
  const credits = Math.round((baseCredits + cleanCredits + Math.min(20, streak * 3)) * creditMultiplier);

  const coins = firstTryMc ? (wrongTapsOnQ === 0 ? 4 : 3) : 2;
  return { xp, credits, coins };
}

export function computeHarvestGrade({
  firstTryCount = 0,
  totalQuestions = 10,
  freshwater = 100,
  wrongTapsTotal = 0
} = {}) {
  const total = Math.max(1, Number(totalQuestions) || 10);
  const accuracyRatio = firstTryCount / total;
  if (accuracyRatio >= 0.9 && freshwater >= 70 && wrongTapsTotal <= 2) {
    return { grade: "S", label: "EDEN RESTORATION MASTERWORK" };
  }
  if (accuracyRatio >= 0.75 && freshwater >= 45) {
    return { grade: "A", label: "THRIVING GREENHOUSE HARVEST" };
  }
  if (accuracyRatio >= 0.55) {
    return { grade: "B", label: "STABLE OUTPOST CULTIVATION" };
  }
  return { grade: "C", label: "SURVIVAL SEEDLING RECOVERY" };
}
