// Pure JS canonical data for DEFEND! (ZERO Three.js, ZERO DOM, ZERO Emojis, ZERO SVG).
// Padless War Council Armory: OSRS Metals (Bronze -> Dragon), OSRS Weapons, and AoE2 Troop Rosters.
// All classes share one enlarged battlefield per week, rotating every Monday 00:00:00 HKT (UTC+8),
// facing map-specific Enemy Factions across a 15-Wave Campaign.

export const WARFARE_CLASSES = ["3A", "3B", "3C", "3D", "4A", "4B", "4C", "4D", "staff"];
export const STUDENT_WARFARE_CLASSES = ["3A", "3B", "3C", "3D", "4A", "4B", "4C"];

export const STARTER_BONDS_BY_CLASS = {
  "3A": 150,
  "3B": 150,
  "3C": 150,
  "3D": 150,
  "4A": 150,
  "4B": 150,
  "4C": 150,
  "4D": 150,
  staff: 9999
};

export const CLASS_BANNER_COLORS = {
  "3A": "#38bdf8",
  "3B": "#f97316",
  "3C": "#22c55e",
  "3D": "#2dd4bf",
  "4A": "#facc15",
  "4B": "#a855f7",
  "4C": "#818cf8",
  "4D": "#f472b6",
  staff: "#f43f5e"
};

/* ------------------------------------------------------------------------- */
/* Campaign, Timers & Victory Rewards                                        */
/* ------------------------------------------------------------------------- */

export const MAX_CAMPAIGN_WAVES = 15;
export const REBUILD_DURATION_MS = 3600 * 1000; // 1 hour Keep rebuild
export const GRACE_DURATION_MS = 300 * 1000; // 5 minute rally grace period
export const VICTORY_CLASS_COINS = 300;
export const VICTORY_CHAMPION_BONUS_COINS = 200;

export const CITADEL_REPAIR_COST = 35;
export const CITADEL_REPAIR_PCT = 0.3;
export const BASE_CITADEL_HP = 100;

/* ------------------------------------------------------------------------- */
/* Monday 00:00 HKT synchronized weekly map rotation                          */
/* ------------------------------------------------------------------------- */

export const HKT_OFFSET_MS = 8 * 3600 * 1000;
export const DAY_MS = 86400 * 1000;
export const WEEK_MS = 7 * DAY_MS;
export const MON_EPOCH_MS = Date.UTC(2026, 0, 5, 0, 0, 0); // Monday 5 Jan 2026 (HKT-shifted epoch)

export const WEEKLY_MAP_ROTATION = [
  "river_valley",
  "ember_pass",
  "bamboo_grove",
  "crystal_cavern",
  "windmill_highlands",
  "clockwork_ruins",
  "starlight_ridge"
];

export function getWeeklyMapWindow(nowMs = Date.now()) {
  const safeNow = Number.isFinite(nowMs) ? nowMs : Date.now();
  const weekIndex = Math.floor((safeNow + HKT_OFFSET_MS - MON_EPOCH_MS) / WEEK_MS);
  const mapIndex = ((weekIndex % WEEKLY_MAP_ROTATION.length) + WEEKLY_MAP_ROTATION.length) % WEEKLY_MAP_ROTATION.length;
  const startsAtMs = MON_EPOCH_MS - HKT_OFFSET_MS + weekIndex * WEEK_MS;
  const endsAtMs = startsAtMs + WEEK_MS;
  const remainingMs = Math.max(0, endsAtMs - safeNow);
  const dayNumber = Math.min(7, Math.max(1, Math.floor((safeNow - startsAtMs) / DAY_MS) + 1));
  return {
    weekIndex,
    weekKey: `wk${weekIndex}`,
    campaignKey: `wk${weekIndex}`,
    mapId: WEEKLY_MAP_ROTATION[mapIndex],
    mapIndex,
    startsAtMs,
    endsAtMs,
    remainingMs,
    dayNumber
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

export function formatClockMmSs(remainingMs) {
  const secTotal = Math.max(0, Math.ceil((Number(remainingMs) || 0) / 1000));
  const mins = Math.floor(secTotal / 60);
  const secs = secTotal % 60;
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

/* ------------------------------------------------------------------------- */
/* Category 1: 7 OSRS Metal Tiers                                             */
/* ------------------------------------------------------------------------- */

export const OSRS_METALS = [
  { tier: 1, id: "bronze", name: "Bronze", hex: "#9c643b", metalness: 0.72, roughness: 0.36, hpMult: 1.0, dmgMult: 1.0, armor: 2, upgradeCost: 0 },
  { tier: 2, id: "iron", name: "Iron", hex: "#7a7e85", metalness: 0.78, roughness: 0.34, hpMult: 1.26, dmgMult: 1.24, armor: 5, upgradeCost: 55 },
  { tier: 3, id: "steel", name: "Steel", hex: "#b8c0c8", metalness: 0.86, roughness: 0.24, hpMult: 1.56, dmgMult: 1.5, armor: 9, upgradeCost: 85 },
  { tier: 4, id: "mithril", name: "Mithril", hex: "#3b5ba5", metalness: 0.85, roughness: 0.22, hpMult: 1.95, dmgMult: 1.82, armor: 14, upgradeCost: 125 },
  { tier: 5, id: "adamant", name: "Adamant", hex: "#387c54", metalness: 0.85, roughness: 0.22, hpMult: 2.42, dmgMult: 2.22, armor: 20, upgradeCost: 175 },
  { tier: 6, id: "rune", name: "Rune", hex: "#38b6d8", metalness: 0.88, roughness: 0.18, hpMult: 3.0, dmgMult: 2.7, armor: 27, upgradeCost: 230 },
  { tier: 7, id: "dragon", name: "Dragon", hex: "#c81d25", metalness: 0.84, roughness: 0.2, hpMult: 3.75, dmgMult: 3.35, armor: 36, upgradeCost: 300, goldTrim: true, emissive: true }
];
export const MAX_METAL_TIER = OSRS_METALS.length;

export function getMetal(tier = 1) {
  const t = Math.max(1, Math.min(MAX_METAL_TIER, Math.round(Number(tier) || 1)));
  return OSRS_METALS[t - 1];
}

export function getMetalUpgradeCost(nextTier) {
  const t = Math.round(Number(nextTier) || 0);
  if (t < 2 || t > MAX_METAL_TIER) return 0;
  return OSRS_METALS[t - 1].upgradeCost;
}

/* ------------------------------------------------------------------------- */
/* Category 2: 5 OSRS Weapons (Unlock & Switch)                               */
/* ------------------------------------------------------------------------- */

export const OSRS_WEAPONS = [
  {
    id: "scimitar",
    name: "Scimitar",
    shortName: "Scimitar",
    unlockCost: 0,
    starter: true,
    speedMult: 1.24,
    dmgMult: 1.0,
    crit: 0.08,
    cleave: 0,
    reach: 0,
    armorPierce: 0,
    bonusVs: {},
    desc: "Curved OSRS blade with fast, balanced slash DPS."
  },
  {
    id: "dagger",
    name: "Dagger",
    shortName: "Dagger",
    unlockCost: 35,
    starter: false,
    speedMult: 1.48,
    dmgMult: 0.84,
    crit: 0.3,
    cleave: 0,
    reach: 0,
    armorPierce: 0,
    bonusVs: {},
    desc: "Rapid stabs with a 30% critical strike chance."
  },
  {
    id: "longsword",
    name: "Longsword / 2H",
    shortName: "Longsword",
    unlockCost: 50,
    starter: false,
    speedMult: 0.86,
    dmgMult: 1.45,
    crit: 0.06,
    cleave: 1.45,
    reach: 0.18,
    armorPierce: 0,
    bonusVs: {},
    desc: "Heavy two-handed cleave with high single-target impact."
  },
  {
    id: "mace",
    name: "Mace / Warhammer",
    shortName: "Warhammer",
    unlockCost: 60,
    starter: false,
    speedMult: 0.96,
    dmgMult: 1.15,
    crit: 0.05,
    cleave: 0,
    reach: 0,
    armorPierce: 1,
    bonusVs: {},
    desc: "Crushing blows that ignore heavy armor plating."
  },
  {
    id: "battleaxe",
    name: "Battleaxe / Halberd",
    shortName: "Battleaxe",
    unlockCost: 75,
    starter: false,
    speedMult: 0.82,
    dmgMult: 1.38,
    crit: 0.05,
    cleave: 1.8,
    reach: 0.8,
    armorPierce: 0,
    bonusVs: { scout: 1.35, brute: 1.35 },
    desc: "Wide sweeping cleave + anti-rush reach against rushers and brutes."
  }
];
export const OSRS_WEAPONS_BY_ID = Object.fromEntries(OSRS_WEAPONS.map((w) => [w.id, w]));

/* ------------------------------------------------------------------------- */
/* Category 3: AoE2 Troop Rosters & Unit Lines                                */
/* ------------------------------------------------------------------------- */

export const AOE2_UNIT_LINES = {
  // Infantry
  swordsman: {
    id: "swordsman",
    category: "infantry",
    unlockTier: 1,
    role: "infantry",
    names: ["Militia", "Man-at-Arms", "Champion"],
    hp: 125,
    dmg: 14,
    cooldown: 1.0,
    speed: 2.15,
    range: 0.95,
    holdFrac: 0.56,
    usesWeapon: true,
    garrisonable: true,
    popCap: 5,
    desc: "Frontline swordsmen that hold choke points and garrison Rams and the Keep."
  },
  spearman: {
    id: "spearman",
    category: "infantry",
    unlockTier: 2,
    role: "infantry",
    names: ["Spearman", "Pikeman", "Halberdier"],
    hp: 112,
    dmg: 12,
    cooldown: 1.05,
    speed: 2.15,
    range: 1.45,
    holdFrac: 0.58,
    garrisonable: true,
    popCap: 4,
    bonusVs: { scout: 1.5, heavy: 1.5 },
    weaponForm: "polearm",
    desc: "Long polearms with bonus damage against fast scouts and heavy walkers."
  },
  eagle: {
    id: "eagle",
    category: "infantry",
    unlockTier: 3,
    role: "infantry",
    names: ["Eagle Scout", "Eagle Warrior", "Elite Eagle Warrior"],
    hp: 105,
    dmg: 13,
    cooldown: 0.88,
    speed: 3.15,
    range: 0.95,
    holdFrac: 0.42,
    usesWeapon: true,
    garrisonable: true,
    popCap: 4,
    baseArmor: 3,
    desc: "Fast armored raiders striking far down the road."
  },
  // Cavalry & Mounted
  scout_cav: {
    id: "scout_cav",
    category: "cavalry",
    unlockTier: 1,
    role: "cavalry",
    names: ["Scout Cavalry", "Light Cavalry", "Hussar"],
    hp: 160,
    dmg: 12,
    cooldown: 0.92,
    speed: 4.5,
    range: 1.05,
    holdFrac: 0.28,
    usesWeapon: true,
    popCap: 3,
    mount: "horse",
    bonusVs: { scout: 1.35 },
    desc: "Fast mounted interceptors charging down the road."
  },
  knight: {
    id: "knight",
    category: "cavalry",
    unlockTier: 2,
    role: "cavalry",
    names: ["Knight", "Cavalier", "Paladin"],
    hp: 255,
    dmg: 19,
    cooldown: 1.08,
    speed: 3.65,
    range: 1.2,
    holdFrac: 0.34,
    usesWeapon: true,
    popCap: 3,
    mount: "horse",
    desc: "Armored warhorses with OSRS barding intercepting waves early."
  },
  camel: {
    id: "camel",
    category: "cavalry",
    unlockTier: 3,
    role: "cavalry",
    names: ["Camel Rider", "Heavy Camel", "Imperial Camel"],
    hp: 215,
    dmg: 15,
    cooldown: 0.98,
    speed: 3.85,
    range: 1.15,
    holdFrac: 0.32,
    usesWeapon: true,
    popCap: 3,
    mount: "camel",
    bonusVs: { heavy: 1.65 },
    desc: "Swift desert mounts specializing in dismantling heavy mechs."
  },
  cav_archer: {
    id: "cav_archer",
    category: "cavalry",
    unlockTier: 4,
    role: "ranged",
    names: ["Cavalry Archer", "Heavy Cavalry Archer", "Imperial Cavalry Archer"],
    hp: 140,
    dmg: 11,
    cooldown: 1.35,
    speed: 3.8,
    range: 6.2,
    holdFrac: 0.44,
    popCap: 3,
    mount: "horse",
    projectile: "arrow",
    canHitAir: true,
    desc: "Mounted ranged skirmishers firing arrows on the move."
  },
  elephant: {
    id: "elephant",
    category: "cavalry",
    unlockTier: 5,
    role: "cavalry",
    names: ["Battle Elephant", "Elite Battle Elephant", "Royal Battle Elephant"],
    hp: 540,
    dmg: 26,
    cooldown: 1.55,
    speed: 2.0,
    range: 1.55,
    holdFrac: 0.4,
    popCap: 2,
    mount: "elephant",
    trample: 1.85,
    spawnMult: 1.45,
    desc: "Armored trampling tanks crushing clusters of enemy units."
  },
  // Archers & Ranged
  archer: {
    id: "archer",
    category: "archers",
    unlockTier: 1,
    role: "ranged",
    names: ["Archer", "Crossbowman", "Arbalester"],
    hp: 75,
    dmg: 12,
    cooldown: 1.42,
    speed: 2.05,
    range: 7.6,
    holdFrac: 0.66,
    popCap: 5,
    projectile: "arrow",
    canHitAir: true,
    desc: "Backline bows and crossbows raining volleys over infantry."
  },
  skirmisher: {
    id: "skirmisher",
    category: "archers",
    unlockTier: 2,
    role: "ranged",
    names: ["Skirmisher", "Elite Skirmisher", "Imperial Skirmisher"],
    hp: 85,
    dmg: 9,
    cooldown: 1.25,
    speed: 2.2,
    range: 6.8,
    holdFrac: 0.62,
    popCap: 4,
    projectile: "javelin",
    canHitAir: true,
    bonusVs: { air: 1.75 },
    desc: "Anti-air javelin throwers deadly against flying drones."
  },
  slinger: {
    id: "slinger",
    category: "archers",
    unlockTier: 3,
    role: "ranged",
    names: ["Slinger", "Genitour", "Elite Genitour"],
    hp: 80,
    dmg: 10,
    cooldown: 1.08,
    speed: 2.4,
    range: 6.2,
    holdFrac: 0.6,
    popCap: 4,
    projectile: "stone",
    canHitAir: true,
    knockback: 0.48,
    desc: "Rapid sling projectiles that stagger and push enemies back."
  },
  hand_cannoneer: {
    id: "hand_cannoneer",
    category: "archers",
    unlockTier: 4,
    role: "ranged",
    names: ["Hand Cannoneer", "Elite Hand Cannoneer", "Royal Cannoneer"],
    hp: 82,
    dmg: 32,
    cooldown: 2.45,
    speed: 1.95,
    range: 6.2,
    holdFrac: 0.62,
    popCap: 3,
    projectile: "bullet",
    canHitAir: true,
    armorPierce: 0.6,
    desc: "High-impact gunpowder blasts punching through heavy plating."
  },
  // Siege
  battering_ram: {
    id: "battering_ram",
    category: "siege",
    unlockTier: 1,
    role: "siege",
    names: ["Battering Ram", "Capped Ram", "Siege Ram"],
    hp: 430,
    dmg: 36,
    cooldown: 1.95,
    speed: 1.3,
    range: 1.35,
    holdFrac: 0.38,
    popCap: 2,
    bonusVs: { heavy: 2.5 },
    ramGarrison: 3,
    baseArmor: 6,
    desc: "Covered rolling rams; garrisoned infantry boost ram speed and armor."
  },
  scorpion: {
    id: "scorpion",
    category: "siege",
    unlockTier: 2,
    role: "siege",
    names: ["Scorpion", "Heavy Scorpion", "Imperial Scorpion"],
    hp: 170,
    dmg: 24,
    cooldown: 2.15,
    speed: 1.42,
    range: 9.2,
    holdFrac: 0.66,
    popCap: 2,
    projectile: "bolt",
    pierce: 4,
    canHitAir: true,
    desc: "Heavy ballistae firing bolts that pierce lines of invaders."
  },
  mangonel: {
    id: "mangonel",
    category: "siege",
    unlockTier: 3,
    role: "siege",
    names: ["Mangonel", "Onager", "Siege Onager"],
    hp: 180,
    dmg: 32,
    cooldown: 3.1,
    speed: 1.32,
    range: 9.6,
    minRange: 2.0,
    holdFrac: 0.68,
    popCap: 2,
    projectile: "boulder",
    aoe: 2.1,
    groundOnly: true,
    desc: "Torsion catapults lobbing area-splash boulders."
  },
  siege_tower: {
    id: "siege_tower",
    category: "siege",
    unlockTier: 4,
    role: "siege",
    names: ["Siege Tower", "Reinforced Siege Tower", " Bastion Siege Tower"],
    hp: 620,
    dmg: 10,
    cooldown: 0.98,
    speed: 1.32,
    range: 6.6,
    holdFrac: 0.48,
    popCap: 1,
    projectile: "arrow",
    volley: 3,
    canHitAir: true,
    baseArmor: 9,
    desc: "Rolling armored tower soaking hits while firing triple arrow volleys."
  },
  trebuchet: {
    id: "trebuchet",
    category: "siege",
    unlockTier: 5,
    role: "siege",
    names: ["Trebuchet", "Warwolf Trebuchet", "Royal Trebuchet"],
    hp: 340,
    dmg: 58,
    cooldown: 5.0,
    speed: 0,
    range: 64,
    minRange: 4.0,
    holdFrac: 0,
    popCap: 2,
    projectile: "boulder",
    aoe: 2.7,
    groundOnly: true,
    stationary: true,
    spawnMult: 1.5,
    desc: "Deployed beside the Keep courtyard to hurl boulders across the map."
  }
};

export const AOE2_TROOP_CATEGORIES = [
  {
    id: "infantry",
    name: "Infantry",
    icon: "barracks",
    color: "#b45309",
    starterTier: 1,
    maxTier: 5,
    baseInterval: 4.8,
    tierCosts: [0, 45, 70, 100, 135],
    lines: ["swordsman", "spearman", "eagle"],
    tierLabels: [
      "Locked",
      "Tier 1: Militia Rally",
      "Tier 2: Pikemen & Man-at-Arms",
      "Tier 3: Eagle Warriors & Keep Garrison",
      "Tier 4: Champions & Halberdiers",
      "Tier 5: Imperial Guard Drills"
    ],
    garrisonNote: "Garrisons Battering Rams (+speed/armor) and reinforces the Keep."
  },
  {
    id: "cavalry",
    name: "Cavalry & Mounted",
    icon: "stable",
    color: "#92400e",
    starterTier: 0,
    maxTier: 5,
    baseInterval: 6.8,
    tierCosts: [55, 75, 95, 120, 155],
    lines: ["scout_cav", "knight", "camel", "cav_archer", "elephant"],
    tierLabels: [
      "Not Unlocked",
      "Tier 1: Scout Cavalry -> Hussar",
      "Tier 2: Knights -> Paladins",
      "Tier 3: Camel Riders",
      "Tier 4: Cavalry Archers",
      "Tier 5: Armored Battle Elephants"
    ],
    garrisonNote: "Charges rapidly from the Keep Gatehouse to intercept waves early."
  },
  {
    id: "archers",
    name: "Archers & Ranged",
    icon: "archery_range",
    color: "#15803d",
    starterTier: 0,
    maxTier: 5,
    baseInterval: 5.4,
    tierCosts: [50, 70, 90, 115, 145],
    lines: ["archer", "skirmisher", "slinger", "hand_cannoneer"],
    tierLabels: [
      "Not Unlocked",
      "Tier 1: Archers + 2 Keep Watchtower Archers",
      "Tier 2: Anti-Air Skirmishers + 4 Watchtower Archers",
      "Tier 3: Slingers & Genitours",
      "Tier 4: Hand Cannoneers",
      "Tier 5: Arbalesters + Rapid Watchtower Volleys"
    ],
    garrisonNote: "Stations miniature archers atop the Keep's 4 corner watchtowers."
  },
  {
    id: "siege",
    name: "Siege Engines",
    icon: "siege_workshop",
    color: "#475569",
    starterTier: 0,
    maxTier: 5,
    baseInterval: 10.5,
    tierCosts: [65, 90, 115, 140, 175],
    lines: ["battering_ram", "scorpion", "mangonel", "siege_tower", "trebuchet"],
    tierLabels: [
      "Not Unlocked",
      "Tier 1: Battering Rams",
      "Tier 2: Scorpions + Rooftop Keep Scorpions",
      "Tier 3: Mangonels & Onagers",
      "Tier 4: Siege Towers + Arcane Portcullis",
      "Tier 5: Courtyard & Battlement Trebuchets"
    ],
    garrisonNote: "Mounts rooftop Scorpions and deploys Trebuchets beside the Keep."
  }
];
export const AOE2_TROOP_CATEGORIES_BY_ID = Object.fromEntries(AOE2_TROOP_CATEGORIES.map((c) => [c.id, c]));

/* ------------------------------------------------------------------------- */
/* Padless War Council Armory State Helpers (stored in grid_json)             */
/* ------------------------------------------------------------------------- */

export function createDefaultArmory() {
  return {
    v: 3,
    metalTier: 1,
    unlockedWeapons: ["scimitar"],
    activeWeapon: "scimitar",
    troops: {
      infantry: { tier: 1, activeLine: "swordsman" },
      cavalry: { tier: 0, activeLine: "scout_cav" },
      archers: { tier: 0, activeLine: "archer" },
      siege: { tier: 0, activeLine: "battering_ram" }
    }
  };
}

export function normalizeArmoryState(raw) {
  const base = createDefaultArmory();
  let parsed = raw;
  if (typeof raw === "string") {
    try {
      parsed = JSON.parse(raw || "{}");
    } catch {
      return base;
    }
  }
  if (!parsed || typeof parsed !== "object") return base;

  // Gracefully migrate legacy Rev-2 pad array if encountered
  if (Array.isArray(parsed)) {
    let bestMetal = 1;
    const weapons = new Set(["scimitar"]);
    for (const item of parsed) {
      if (!item || typeof item !== "object") continue;
      bestMetal = Math.max(bestMetal, Number(item.metalTier) || 1);
      if (OSRS_WEAPONS_BY_ID[item.weaponType]) weapons.add(item.weaponType);
      if (item.buildingType === "barracks") base.troops.infantry.tier = Math.max(base.troops.infantry.tier, 2);
      if (item.buildingType === "stable") base.troops.cavalry.tier = Math.max(base.troops.cavalry.tier, 1);
      if (item.buildingType === "archery_range") base.troops.archers.tier = Math.max(base.troops.archers.tier, 1);
      if (item.buildingType === "siege_workshop") base.troops.siege.tier = Math.max(base.troops.siege.tier, 1);
    }
    base.metalTier = Math.max(1, Math.min(MAX_METAL_TIER, bestMetal));
    base.unlockedWeapons = Array.from(weapons);
    return base;
  }

  base.metalTier = Math.max(1, Math.min(MAX_METAL_TIER, Math.round(Number(parsed.metalTier) || 1)));
  const unlocked = Array.isArray(parsed.unlockedWeapons)
    ? parsed.unlockedWeapons.filter((w) => Boolean(OSRS_WEAPONS_BY_ID[w]))
    : [];
  if (!unlocked.includes("scimitar")) unlocked.unshift("scimitar");
  base.unlockedWeapons = Array.from(new Set(unlocked));
  base.activeWeapon = base.unlockedWeapons.includes(parsed.activeWeapon) ? parsed.activeWeapon : "scimitar";

  const srcTroops = parsed.troops && typeof parsed.troops === "object" ? parsed.troops : {};
  for (const cat of AOE2_TROOP_CATEGORIES) {
    const entry = srcTroops[cat.id] || {};
    const minT = cat.starterTier;
    const tier = Math.max(minT, Math.min(cat.maxTier, Math.round(Number(entry.tier) ?? minT)));
    const unlockedLines = getUnlockedLinesForCategory(cat.id, tier);
    const reqLine = String(entry.activeLine || "");
    const activeLine = unlockedLines.includes(reqLine) ? reqLine : unlockedLines[unlockedLines.length - 1] || cat.lines[0];
    base.troops[cat.id] = { tier, activeLine };
  }
  return base;
}

export function getUnlockedLinesForCategory(catId, tier = 0) {
  const cat = AOE2_TROOP_CATEGORIES_BY_ID[catId];
  if (!cat || tier <= 0) return [];
  return cat.lines.filter((lineId) => (AOE2_UNIT_LINES[lineId]?.unlockTier || 1) <= tier);
}

export function getTroopCategoryUpgradeCost(catId, nextTier) {
  const cat = AOE2_TROOP_CATEGORIES_BY_ID[catId];
  if (!cat) return 0;
  const t = Math.round(Number(nextTier) || 0);
  if (t < 1 || t > cat.maxTier) return 0;
  if (t <= cat.starterTier) return 0;
  return cat.tierCosts[t - 1] || 0;
}

export function getKeepGarrisonConfig(armoryInput) {
  const armory = normalizeArmoryState(armoryInput);
  const archTier = armory.troops.archers.tier;
  const siegeTier = armory.troops.siege.tier;
  const infTier = armory.troops.infantry.tier;
  return {
    watchtowerArchers: archTier >= 2 ? 4 : archTier >= 1 ? 2 : 0,
    watchtowerDoubleVolley: archTier >= 5,
    watchtowerRangeBonus: archTier >= 3 ? 2.5 : 0,
    rooftopScorpions: siegeTier >= 2 ? 2 : 0,
    courtyardTrebuchet: siegeTier >= 5,
    portcullisShockwaveDmg: Math.round((28 + siegeTier * 10 + infTier * 5) * getMetal(armory.metalTier).dmgMult),
    portcullisCooldown: siegeTier >= 4 ? 7.5 : 10.5
  };
}

export function getAgeIndex(metalTier = 1, categoryTier = 1) {
  const score = (Number(metalTier) || 1) + Math.max(0, (Number(categoryTier) || 1) - 1) * 0.7;
  if (score >= 6.2) return 2;
  if (score >= 3.2) return 1;
  return 0;
}

export function getUnitDisplayName(lineId, metalTier = 1, categoryTier = 1) {
  const line = AOE2_UNIT_LINES[lineId];
  if (!line) return "Soldier";
  return line.names[Math.min(line.names.length - 1, getAgeIndex(metalTier, categoryTier))].trim();
}

export function computeUnitStats(lineId, metalTier = 1, weaponId = "scimitar", categoryTier = 1) {
  const line = AOE2_UNIT_LINES[lineId] || AOE2_UNIT_LINES.swordsman;
  const metal = getMetal(metalTier);
  const catTier = Math.max(1, Number(categoryTier) || 1);
  const age = getAgeIndex(metal.tier, catTier);
  const ageMult = [1, 1.14, 1.28][age];
  const tierMult = 1 + (catTier - 1) * 0.08;
  let hp = line.hp * metal.hpMult * ageMult * tierMult;
  let dmg = line.dmg * metal.dmgMult * ageMult * tierMult;
  let cooldown = line.cooldown;
  let range = line.range;
  const armor = (line.role === "siege" ? Math.round(metal.armor * 0.65) : metal.armor) + (line.baseArmor || 0);
  let crit = 0;
  let cleave = 0;
  let armorPierce = line.armorPierce || 0;
  const bonusVs = { ...(line.bonusVs || {}) };
  const weapon = OSRS_WEAPONS_BY_ID[weaponId] || OSRS_WEAPONS_BY_ID.scimitar;
  if (line.usesWeapon) {
    cooldown /= weapon.speedMult;
    dmg *= weapon.dmgMult;
    crit = weapon.crit;
    cleave = weapon.cleave;
    range += weapon.reach;
    armorPierce = Math.max(armorPierce, weapon.armorPierce);
    for (const [k, v] of Object.entries(weapon.bonusVs)) bonusVs[k] = (bonusVs[k] || 1) * v;
  }
  return {
    lineId: line.id,
    category: line.category,
    role: line.role,
    name: line.names[Math.min(line.names.length - 1, age)].trim(),
    ageIndex: age,
    metalTier: metal.tier,
    weaponId: line.usesWeapon ? weapon.id : null,
    hp: Math.round(hp),
    dmg: Math.round(dmg * 10) / 10,
    cooldown: Math.round(cooldown * 100) / 100,
    range,
    speed: line.speed,
    armor,
    crit,
    critMult: 1.75,
    cleave,
    armorPierce,
    bonusVs,
    projectile: line.projectile || null,
    aoe: line.aoe || 0,
    pierce: line.pierce || 0,
    volley: line.volley || 1,
    canHitAir: Boolean(line.canHitAir),
    groundOnly: Boolean(line.groundOnly),
    minRange: line.minRange || 0,
    holdFrac: line.holdFrac,
    garrisonable: Boolean(line.garrisonable),
    ramGarrison: line.ramGarrison || 0,
    trample: line.trample || 0,
    knockback: line.knockback || 0,
    stationary: Boolean(line.stationary),
    popCap: line.popCap || 3,
    spawnMult: line.spawnMult || 1,
    mount: line.mount || null,
    weaponForm: line.weaponForm || null,
    usesWeapon: Boolean(line.usesWeapon)
  };
}

export function computeChampionStats(metalTier = 1, weaponId = "scimitar") {
  const base = computeUnitStats("knight", metalTier, weaponId, 5);
  return {
    ...base,
    lineId: "royal_champion",
    role: "champion",
    name: "Royal Paladin Champion",
    mount: "horse",
    isChampion: true,
    hp: Math.round(base.hp * 2.35),
    dmg: Math.round(base.dmg * 1.95 * 10) / 10,
    armor: base.armor + 10,
    speed: 3.75,
    range: Math.max(1.45, base.range + 0.25),
    cleave: Math.max(1.6, base.cleave),
    crit: Math.max(0.18, base.crit),
    holdFrac: 0.3
  };
}

/* ------------------------------------------------------------------------- */
/* 7 Map-Specific Enemy Factions & Wave 15 Final Bosses                       */
/* ------------------------------------------------------------------------- */

export const INVADER_ARCHETYPES = {
  scout: { id: "scout", hp: 58, armor: 0, speed: 2.65, dmg: 6, cooldown: 0.85, citadelDmg: 2, flying: false, heavy: false, radius: 0.48 },
  saucer: { id: "saucer", hp: 74, armor: 2, speed: 2.0, dmg: 0, cooldown: 1.0, citadelDmg: 3, flying: true, heavy: false, radius: 0.54 },
  brute: { id: "brute", hp: 215, armor: 8, speed: 1.18, dmg: 16, cooldown: 1.25, citadelDmg: 5, flying: false, heavy: true, radius: 0.68 },
  siege_walker: { id: "siege_walker", hp: 290, armor: 10, speed: 0.94, dmg: 14, cooldown: 2.2, range: 5.2, citadelDmg: 6, flying: false, heavy: true, ranged: true, radius: 0.82 },
  megabot: { id: "megabot", hp: 1650, armor: 14, speed: 0.72, dmg: 34, cooldown: 1.75, citadelDmg: 12, flying: false, heavy: true, isBoss: true, radius: 1.2 }
};

export const MAP_ENEMY_FACTIONS = {
  river_valley: {
    id: "amphibious_raiders",
    factionName: "Amphibious Clockwork Raiders",
    style: "amphibious",
    primaryHex: 0x0ea5e9,
    secondaryHex: 0xb45309,
    glowHex: 0x38bdf8,
    roster: {
      scout: "Aqua-Tread Scout",
      saucer: "Sub-Drone",
      brute: "Steam Brute",
      siege_walker: "Depth-Charge Strider",
      vanguard: "Tidal Ironclad Captain",
      megabot: "Leviathan Dread-Walker"
    }
  },
  ember_pass: {
    id: "magma_automatons",
    factionName: "Magma Forge Automatons",
    style: "magma",
    primaryHex: 0x3f3f46,
    secondaryHex: 0xea580c,
    glowHex: 0xf97316,
    roster: {
      scout: "Cinder Wheel-Bot",
      saucer: "Obsidian Jet-Drone",
      brute: "Molten Golem",
      siege_walker: "Slag Bombard",
      vanguard: "Crucible Forge-Warden",
      megabot: "Vulcan Colossus"
    }
  },
  bamboo_grove: {
    id: "bramble_biomechs",
    factionName: "Bramble-Tech Bio-Mechs",
    style: "biomech",
    primaryHex: 0x166534,
    secondaryHex: 0x854d0e,
    glowHex: 0x4ade80,
    roster: {
      scout: "Vine-Runner",
      saucer: "Canopy Ninja-Drone",
      brute: "Timber Mech",
      siege_walker: "Thorn Mortar-Rig",
      vanguard: "Ronin Saw-Stalker",
      megabot: "Shogun Cyber-Mantis"
    }
  },
  crystal_cavern: {
    id: "prism_constructs",
    factionName: "Prism Construct Bloc",
    style: "prism",
    primaryHex: 0x0f766e,
    secondaryHex: 0x6366f1,
    glowHex: 0x2dd4bf,
    roster: {
      scout: "Quartz Strider",
      saucer: "Laser-Prism Saucer",
      brute: "Geode Juggernaut",
      siege_walker: "Refractor Beam-Rig",
      vanguard: "Crystal Spire Archon",
      megabot: "Aether Prism Overlord"
    }
  },
  windmill_highlands: {
    id: "sky_pirates",
    factionName: "Aero-Zeppelin Sky Pirates",
    style: "airship",
    primaryHex: 0xb45309,
    secondaryHex: 0x991b1b,
    glowHex: 0xfacc15,
    roster: {
      scout: "Propeller Skiff",
      saucer: "Gyro-Bomber",
      brute: "Brass Airship Bruiser",
      siege_walker: "Broadside Cannon-Rig",
      vanguard: "Corsair Dread-Dirigible",
      megabot: "Sky-Galleon Flagship"
    }
  },
  clockwork_ruins: {
    id: "relic_guardians",
    factionName: "Ancient Relic Guardians",
    style: "relic",
    primaryHex: 0x78716c,
    secondaryHex: 0x92400e,
    glowHex: 0xc084fc,
    roster: {
      scout: "Rusted Sentinel",
      saucer: "Glyph-Core Orb",
      brute: "Stone-Gear Titan",
      siege_walker: "Obelisk Arc-Walker",
      vanguard: "Pendulum Warden",
      megabot: "Chronos Prime Titan"
    }
  },
  starlight_ridge: {
    id: "nebula_invaders",
    factionName: "Cosmic Nebula Invaders",
    style: "cosmic",
    primaryHex: 0x312e81,
    secondaryHex: 0x475569,
    glowHex: 0x818cf8,
    roster: {
      scout: "Star-Dart Scout",
      saucer: "Plasma-Ring UFO",
      brute: "Gravity Mech",
      siege_walker: "Singularity Pod",
      vanguard: "Nova Star-Cruiser",
      megabot: "Astral Mothership Omega"
    }
  }
};

export function getMapFaction(mapId) {
  return MAP_ENEMY_FACTIONS[mapId] || MAP_ENEMY_FACTIONS.river_valley;
}

export function getFactionEnemySpec(mapId, typeId, waveNumber = 1) {
  const faction = getMapFaction(mapId);
  const base = INVADER_ARCHETYPES[typeId] || INVADER_ARCHETYPES.scout;
  const isFinalBoss = typeId === "megabot" && Number(waveNumber) >= MAX_CAMPAIGN_WAVES;
  const isVanguardBoss = typeId === "megabot" && !isFinalBoss;
  const name = isFinalBoss
    ? faction.roster.megabot
    : isVanguardBoss
      ? faction.roster.vanguard
      : faction.roster[typeId] || faction.roster.scout;
  return {
    ...base,
    name,
    factionId: faction.id,
    factionName: faction.factionName,
    factionStyle: faction.style,
    primaryHex: faction.primaryHex,
    secondaryHex: faction.secondaryHex,
    glowHex: faction.glowHex,
    isFinalBoss,
    hpMult: isFinalBoss ? 1.45 : isVanguardBoss ? 0.85 : 1.0
  };
}

export function getWaveQuota(waveNumber = 1) {
  const w = Math.max(1, Math.min(MAX_CAMPAIGN_WAVES, Math.round(Number(waveNumber) || 1)));
  return 10 + w * 2;
}

export function getWaveStartCumulative(waveNumber = 1) {
  const w = Math.max(1, Math.min(MAX_CAMPAIGN_WAVES + 1, Math.round(Number(waveNumber) || 1)));
  let total = 0;
  for (let i = 1; i < w; i += 1) total += getWaveQuota(i);
  return total;
}

export function getWaveHpScale(waveNumber = 1) {
  return 1 + (Math.max(1, Number(waveNumber) || 1) - 1) * 0.17;
}

export function pickInvaderTypeForWave(waveNumber, rand = Math.random) {
  const w = Math.max(1, Number(waveNumber) || 1);
  const weights = [
    ["scout", 5],
    ["saucer", w >= 2 ? 2 + w * 0.22 : 0],
    ["brute", w >= 2 ? 1.5 + w * 0.26 : 0.6],
    ["siege_walker", w >= 4 ? 0.8 + w * 0.18 : 0]
  ];
  const total = weights.reduce((a, [, v]) => a + v, 0);
  let r = rand() * total;
  for (const [id, v] of weights) {
    if (r < v) return id;
    r -= v;
  }
  return "scout";
}

/* ------------------------------------------------------------------------- */
/* Bond economy                                                               */
/* ------------------------------------------------------------------------- */

export function computeBondsFromGameScore({ score = 0, pointsAwarded = 20, kind = "complete" } = {}) {
  if (kind === "practice") return 10;
  const scoreFactor = Math.max(0, Math.min(1, (Number(score) || 0) / 1000));
  const coinFactor = Math.max(0, Math.min(1, ((Number(pointsAwarded) || 15) - 10) / 20));
  const ratio = Math.max(scoreFactor, coinFactor);
  return Math.max(10, Math.min(25, Math.round(10 + ratio * 15)));
}

export function computeWaveMilestoneBonds(waveNumber = 1) {
  const w = Math.max(1, Math.round(Number(waveNumber) || 1));
  return Math.min(90, 15 + w * 4 + (w % 5 === 0 ? 20 : 0));
}
