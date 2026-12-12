// Pure JS canonical data for DEFEND! (ZERO Three.js, ZERO DOM, ZERO Emojis, ZERO SVG).
// 15 Total Items: 6 Core 3D Defenses + 9 SMITE-1-Inspired 3D Citadel Relics.
// Multi-day weekly campaigns conclude every Friday at 12:30:00 HKT (UTC+8).

export const WARFARE_CLASSES = ["3A", "3B", "3C", "3D", "4A", "4B", "4C", "staff"];
export const STUDENT_WARFARE_CLASSES = ["3A", "3B", "3C", "3D", "4A", "4B", "4C"];

export const STARTER_BONDS_BY_CLASS = {
  "3A": 150,
  "3B": 150,
  "3C": 150,
  "3D": 150,
  "4A": 150,
  "4B": 150,
  "4C": 150,
  staff: 9999
};

export const HKT_OFFSET_MS = 8 * 3600 * 1000;
const DAY_MS = 86400 * 1000;
const WEEK_MS = 7 * DAY_MS;

/**
 * Compute the active 7-day campaign window concluding Friday 12:30:00.000 HKT (04:30:00.000 UTC).
 */
export function getCampaignWindow(nowMs = Date.now()) {
  const safeNow = Number.isFinite(nowMs) ? nowMs : Date.now();
  const hktMs = safeNow + HKT_OFFSET_MS;
  const d = new Date(hktMs);
  const day = d.getUTCDay(); // 0=Sun..5=Fri..6=Sat
  const daysToFriday = (5 - day + 7) % 7;

  // Candidate Friday 12:30:00.000 HKT in the HKT-shifted epoch
  let fridayHktMs =
    Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate() + daysToFriday, 12, 30, 0, 0);

  if (hktMs >= fridayHktMs) {
    fridayHktMs += WEEK_MS;
  }

  const endsAtMs = fridayHktMs - HKT_OFFSET_MS;
  const startsAtMs = endsAtMs - WEEK_MS;
  const endDateHkt = new Date(fridayHktMs);
  const yyyy = endDateHkt.getUTCFullYear();
  const mm = String(endDateHkt.getUTCMonth() + 1).padStart(2, "0");
  const dd = String(endDateHkt.getUTCDate()).padStart(2, "0");
  const campaignKey = `${yyyy}-${mm}-${dd}`;

  const remainingMs = Math.max(0, endsAtMs - safeNow);
  const elapsedMs = Math.max(0, safeNow - startsAtMs);
  const dayNumber = Math.min(7, Math.max(1, Math.floor(elapsedMs / DAY_MS) + 1));
  const isFinalStand = remainingMs <= DAY_MS;

  return {
    campaignKey,
    startsAtMs,
    endsAtMs,
    remainingMs,
    elapsedMs,
    dayNumber,
    isFinalStand
  };
}

export function formatCampaignCountdown(remainingMs) {
  const secTotal = Math.max(0, Math.floor(remainingMs / 1000));
  const days = Math.floor(secTotal / 86400);
  const hours = Math.floor((secTotal % 86400) / 3600);
  const mins = Math.floor((secTotal % 3600) / 60);
  const secs = secTotal % 60;
  if (days > 0) {
    return `${days}d ${String(hours).padStart(2, "0")}h ${String(mins).padStart(2, "0")}m`;
  }
  return `${String(hours).padStart(2, "0")}h ${String(mins).padStart(2, "0")}m ${String(secs).padStart(2, "0")}s`;
}

export function getCampaignRankTier(highestWave = 1, winsCount = 0) {
  const hw = Number(highestWave) || 1;
  const wc = Number(winsCount) || 0;
  if (hw >= 15) return "Mythic Citadel";
  if (hw >= 10) return "Gold Bastion";
  if (hw >= 6) return "Silver Vanguard";
  if (hw >= 3 || wc >= 2) return "Bronze Defender";
  return "Rally Squad";
}

export const DEFEND_ITEMS = [
  // 6 Core Sculpted 3D Defenses
  {
    id: "wall",
    name: "Brick Wall",
    shortName: "Wall",
    category: "defense",
    slotKind: "road",
    cost: 30,
    color: "#ea580c",
    accent: "#fed7aa",
    desc: "Choke-point barricade made of beveled clay bricks. Blocks ground bots and upgrades into an iron-plated fortress gate.",
    stats: {
      maxHp: [420, 640, 940]
    }
  },
  {
    id: "bubble",
    name: "Bubble & Slime Cannon",
    shortName: "Bubble",
    category: "defense",
    slotKind: "tower",
    cost: 50,
    color: "#22d3ee",
    accent: "#a5f3fc",
    desc: "Brass-banded carriage firing iridescent bubbles that pop into rainbow splash rings, slowing robots by 40%.",
    stats: {
      range: [5.8, 6.2, 6.7],
      cooldown: [1.35, 1.2, 1.05],
      damage: [22, 33, 48],
      splashRadius: [2.1, 2.35, 2.65],
      slowPct: 0.4,
      slowSec: 3.2
    }
  },
  {
    id: "rune",
    name: "Arcane Magic Rune",
    shortName: "Rune",
    category: "defense",
    slotKind: "tower",
    cost: 65,
    color: "#a855f7",
    accent: "#e9d5ff",
    desc: "Carved stone dais with orbiting crystals and rotating sigil firing armor-piercing 3D lightning bolts.",
    stats: {
      range: [6.6, 7.1, 7.7],
      cooldown: [1.15, 1.02, 0.9],
      damage: [36, 54, 78],
      armorPierce: true
    }
  },
  {
    id: "barracks",
    name: "Clockwork Knight Barracks",
    shortName: "Knights",
    category: "defense",
    slotKind: "tower",
    cost: 80,
    color: "#3b82f6",
    accent: "#bfdbfe",
    desc: "Wind-up toy workshop deploying articulated Clockwork Knights onto nearby roads to duel Alien Scouts.",
    stats: {
      rallyRange: [4.8, 5.2, 5.8],
      maxKnights: [2, 3, 3],
      spawnInterval: [7.5, 6.4, 5.4],
      knightHp: [155, 230, 330],
      knightDmg: [20, 30, 44]
    }
  },
  {
    id: "catapult",
    name: "Acorn & Wind Catapult",
    shortName: "Catapult",
    category: "defense",
    slotKind: "tower",
    cost: 95,
    color: "#eab308",
    accent: "#fef08a",
    desc: "Articulated timber launcher hurling spinning golden acorns with wind ribbons for area knockback.",
    stats: {
      range: [8.2, 8.8, 9.5],
      cooldown: [2.5, 2.25, 2.0],
      damage: [46, 68, 98],
      splashRadius: [2.6, 2.9, 3.2],
      knockbackDist: [1.35, 1.65, 2.0]
    }
  },
  {
    id: "aegis",
    name: "Aegis Shield Generator",
    shortName: "Aegis",
    category: "defense",
    slotKind: "tower",
    cost: 120,
    color: "#38bdf8",
    accent: "#bae6fd",
    desc: "Copper Tesla coils projecting a hexagonal energy dome that regenerates shields on nearby Walls and Knights.",
    stats: {
      domeRadius: [5.4, 6.2, 7.0],
      pulseInterval: [2.2, 1.9, 1.65],
      shieldGrant: [36, 56, 82],
      maxShieldCap: [140, 210, 300]
    }
  },

  // 9 SMITE-1-Inspired 3D Citadel Relics
  {
    id: "thebes",
    name: "Gauntlet of Thebes Vault",
    shortName: "Thebes",
    category: "relic",
    slotKind: "relic",
    smiteRef: "Gauntlet of Thebes",
    cost: 75,
    color: "#f59e0b",
    accent: "#fde68a",
    desc: "Stacks +1 per wave cleared this week (max 10). Each stack adds +4%/5%/6% Citadel Max HP and +2.5%/3.2%/4% Wall/Knight armor.",
    stats: {
      maxStacks: 10,
      hpPctPerStack: [0.04, 0.05, 0.06],
      drPctPerStack: [0.025, 0.032, 0.04]
    }
  },
  {
    id: "sovereignty",
    name: "Sovereignty Banner",
    shortName: "Sovereignty",
    category: "relic",
    slotKind: "relic",
    smiteRef: "Sovereignty",
    cost: 85,
    color: "#eab308",
    accent: "#fef9c3",
    desc: "Royal crest aura granting +22%/32%/44% Max HP toughness and steady passive regeneration to all Brick Walls and Knights.",
    stats: {
      toughnessBonus: [0.22, 0.32, 0.44],
      regenPerSec: [14, 22, 32]
    }
  },
  {
    id: "mystical_mail",
    name: "Mystical Mail Brazier",
    shortName: "Mystical",
    category: "relic",
    slotKind: "relic",
    smiteRef: "Mystical Mail",
    cost: 90,
    color: "#fb923c",
    accent: "#ffedd5",
    desc: "Pulses a golden ember ring around every Brick Wall and Clockwork Knight dealing 14/22/32 DPS to nearby invaders.",
    stats: {
      auraRadius: [2.8, 3.1, 3.4],
      dps: [14, 22, 32]
    }
  },
  {
    id: "gem_isolation",
    name: "Gem of Isolation Prism",
    shortName: "Gem Iso",
    category: "relic",
    slotKind: "relic",
    smiteRef: "Gem of Isolation",
    cost: 95,
    color: "#06b6d4",
    accent: "#cffafe",
    desc: "Magic Rune bolts, Acorn blasts, and Starfall hits chill invaders with an extra 25%/32%/40% crystal slow for 2.5s.",
    stats: {
      slowPct: [0.25, 0.32, 0.4],
      slowSec: 2.5
    }
  },
  {
    id: "odysseus_bow",
    name: "Odysseus' Bow Turret",
    shortName: "Ody Bow",
    category: "relic",
    slotKind: "relic",
    smiteRef: "Odysseus' Bow",
    cost: 100,
    color: "#facc15",
    accent: "#fef08a",
    desc: "Every 4th hit from any tower or Knight unleashes golden chain-lightning arcing across up to 4 invaders for 28/42/60 damage.",
    stats: {
      everyNHits: 4,
      bounces: 4,
      damage: [28, 42, 60],
      bounceRange: 4.8
    }
  },
  {
    id: "chronos_pendant",
    name: "Chronos' Pendant Clocktower",
    shortName: "Chronos",
    category: "relic",
    slotKind: "relic",
    smiteRef: "Chronos' Pendant",
    cost: 105,
    color: "#38bdf8",
    accent: "#e0f2fe",
    desc: "Cuts all tower cooldowns and Knight spawn timers by 18%/24%/30%, plus a 10s Time Surge pulse shaving 1.0s/1.3s/1.6s off timers.",
    stats: {
      cdrPct: [0.18, 0.24, 0.3],
      surgeInterval: 10,
      surgeShaveSec: [1.0, 1.3, 1.6]
    }
  },
  {
    id: "rod_tahuti",
    name: "Rod of Tahuti Beacon",
    shortName: "Tahuti",
    category: "relic",
    slotKind: "relic",
    smiteRef: "Rod of Tahuti",
    cost: 110,
    color: "#c084fc",
    accent: "#f3e8ff",
    desc: "Boosts Magic Rune, Starfall & Odysseus lightning damage by +20%/28%/36%, surging to +40%/55%/70% below 50% target HP.",
    stats: {
      baseAmp: [0.2, 0.28, 0.36],
      executeAmp: [0.4, 0.55, 0.7]
    }
  },
  {
    id: "qins_sais",
    name: "Qin's Sais Forge",
    shortName: "Qin's",
    category: "relic",
    slotKind: "relic",
    smiteRef: "Qin's Sais",
    cost: 115,
    color: "#10b981",
    accent: "#d1fae5",
    desc: "Clockwork Knights, Bubble Cannons & Catapult direct hits shred an extra 3.5%/4.8%/6.2% of target Max HP per hit.",
    stats: {
      maxHpPct: [0.035, 0.048, 0.062],
      bossCap: [90, 130, 180]
    }
  },
  {
    id: "mantle_discord",
    name: "Mantle of Discord Bell",
    shortName: "Discord",
    category: "relic",
    slotKind: "relic",
    smiteRef: "Mantle of Discord",
    cost: 125,
    color: "#f43f5e",
    accent: "#ffe4e6",
    desc: "When the Citadel or a Brick Wall falls below 35% HP, rings a radiant shockwave stunning nearby bots for 1.8s/2.3s/2.8s.",
    stats: {
      hpThreshold: 0.35,
      stunRadius: 4.6,
      stunSec: [1.8, 2.3, 2.8],
      cooldownSec: [18, 15, 12]
    }
  }
];

export const DEFEND_ITEMS_BY_ID = Object.fromEntries(DEFEND_ITEMS.map((it) => [it.id, it]));
export const DEFENSE_ITEMS = DEFEND_ITEMS.filter((it) => it.category === "defense");
export const RELIC_ITEMS = DEFEND_ITEMS.filter((it) => it.category === "relic");

export function getItemCost(itemId, targetLevel = 1) {
  const item = DEFEND_ITEMS_BY_ID[itemId];
  if (!item) return 0;
  const lvl = Math.max(1, Math.min(3, Math.round(Number(targetLevel) || 1)));
  if (lvl === 1) return item.cost;
  if (lvl === 2) return Math.round(item.cost * 1.35);
  return Math.round(item.cost * 1.75);
}

export function getTotalInvestedBonds(itemId, currentLevel = 1) {
  const lvl = Math.max(1, Math.min(3, Math.round(Number(currentLevel) || 1)));
  let total = 0;
  for (let i = 1; i <= lvl; i += 1) {
    total += getItemCost(itemId, i);
  }
  return total;
}

export function getDemolishRefund(itemId, currentLevel = 1) {
  return Math.floor(getTotalInvestedBonds(itemId, currentLevel) * 0.5);
}

export function computeEffectiveMaxCitadelHp(baseMaxHp = 100, relics = []) {
  const base = Math.max(50, Math.round(Number(baseMaxHp) || 100));
  const thebes = Array.isArray(relics) ? relics.find((r) => r && r.itemId === "thebes") : null;
  if (!thebes) return base;
  const lvlIdx = Math.max(0, Math.min(2, (Number(thebes.level) || 1) - 1));
  const stacks = Math.max(0, Math.min(10, Number(thebes.stacks) || 0));
  const pctPerStack = DEFEND_ITEMS_BY_ID.thebes.stats.hpPctPerStack[lvlIdx];
  return Math.round(base * (1 + stacks * pctPerStack));
}

export const INVADER_ARCHETYPES = {
  scout: {
    id: "scout",
    name: "Sprocket Scout",
    speed: 2.65,
    hp: 75,
    armor: 0,
    citadelDmg: 6,
    wallDps: 18,
    flying: false,
    isBoss: false,
    radius: 0.45
  },
  saucer: {
    id: "saucer",
    name: "Saucer Drone",
    speed: 1.95,
    hp: 95,
    armor: 4,
    citadelDmg: 8,
    wallDps: 0,
    flying: true,
    isBoss: false,
    radius: 0.52
  },
  brute: {
    id: "brute",
    name: "Tin-Can Brute",
    speed: 1.15,
    hp: 250,
    armor: 14,
    citadelDmg: 14,
    wallDps: 46,
    flying: false,
    isBoss: false,
    radius: 0.65
  },
  megabot: {
    id: "megabot",
    name: "Mothership Megabot",
    speed: 0.78,
    hp: 1350,
    armor: 18,
    citadelDmg: 45,
    wallDps: 95,
    flying: false,
    isBoss: true,
    radius: 1.1
  }
};

/**
 * Deterministic wave roster generator. Every 5th wave spawns a Mothership Megabot Boss.
 */
export function generateWaveRoster(waveNumber = 1) {
  const w = Math.max(1, Math.round(Number(waveNumber) || 1));
  const isBossWave = w % 5 === 0;
  const hpScale = 1 + (w - 1) * 0.22;
  const spawns = [];

  const scoutCount = 4 + Math.min(12, Math.floor(w * 1.15));
  const saucerCount = w >= 2 ? 1 + Math.min(7, Math.floor(w * 0.65)) : 0;
  const bruteCount = w >= 2 ? Math.min(8, Math.floor((w + 1) * 0.6)) : 1;

  let t = 0.4;
  for (let i = 0; i < scoutCount; i += 1) {
    spawns.push({ type: "scout", delaySec: Number(t.toFixed(2)), hpScale, laneIndex: i % 2 });
    t += Math.max(0.55, 1.05 - w * 0.025);
  }
  for (let i = 0; i < saucerCount; i += 1) {
    spawns.push({ type: "saucer", delaySec: Number((1.6 + i * 1.45).toFixed(2)), hpScale, laneIndex: i % 2 });
  }
  for (let i = 0; i < bruteCount; i += 1) {
    spawns.push({ type: "brute", delaySec: Number((2.2 + i * 2.1).toFixed(2)), hpScale, laneIndex: i % 2 });
  }
  if (isBossWave) {
    const bossTier = Math.max(1, Math.floor(w / 5));
    spawns.push({
      type: "megabot",
      delaySec: Number((Math.max(4.5, scoutCount * 0.45)).toFixed(2)),
      hpScale: hpScale * (1 + (bossTier - 1) * 0.35),
      laneIndex: 0
    });
  }

  spawns.sort((a, b) => a.delaySec - b.delaySec);
  return {
    waveNumber: w,
    isBossWave,
    hpScale,
    spawns
  };
}

export function computeBondsFromGameScore({ score = 0, pointsAwarded = 20, kind = "complete", isFinalStand = false } = {}) {
  let base;
  if (kind === "practice") {
    base = 10;
  } else {
    const scoreFactor = Math.max(0, Math.min(1, (Number(score) || 0) / 1000));
    const coinFactor = Math.max(0, Math.min(1, ((Number(pointsAwarded) || 15) - 10) / 20));
    const ratio = Math.max(scoreFactor, coinFactor);
    base = Math.max(10, Math.min(25, Math.round(10 + ratio * 15)));
  }
  if (isFinalStand) {
    return Math.max(12, Math.min(32, Math.round(base * 1.25)));
  }
  return base;
}

export function computeWaveMilestoneBonds(waveNumber = 1) {
  const w = Math.max(1, Math.round(Number(waveNumber) || 1));
  return (w % 5 === 0 ? 90 : 35) + Math.min(60, w * 5);
}
