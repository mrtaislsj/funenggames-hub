// Pure JS canonical data for DEFEND! (ZERO Three.js, ZERO DOM, ZERO Emojis, ZERO SVG).
// Age of Empires II military production buildings x Old School RuneScape metals & weapons.
// All classes share one battlefield per week, rotating every Monday 00:00:00 HKT (UTC+8).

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

export const CLASS_BANNER_COLORS = {
  "3A": "#38bdf8",
  "3B": "#f97316",
  "3C": "#22c55e",
  "3D": "#2dd4bf",
  "4A": "#facc15",
  "4B": "#a855f7",
  "4C": "#818cf8",
  staff: "#f43f5e"
};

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

/* ------------------------------------------------------------------------- */
/* 7 OSRS Metal Tiers                                                         */
/* ------------------------------------------------------------------------- */

export const OSRS_METALS = [
  { tier: 1, id: "bronze", name: "Bronze", hex: "#9c643b", metalness: 0.72, roughness: 0.36, hpMult: 1.0, dmgMult: 1.0, armor: 2, upgradeCost: 0 },
  { tier: 2, id: "iron", name: "Iron", hex: "#7a7e85", metalness: 0.78, roughness: 0.34, hpMult: 1.25, dmgMult: 1.22, armor: 5, upgradeCost: 45 },
  { tier: 3, id: "steel", name: "Steel", hex: "#b8c0c8", metalness: 0.86, roughness: 0.24, hpMult: 1.55, dmgMult: 1.48, armor: 9, upgradeCost: 65 },
  { tier: 4, id: "mithril", name: "Mithril", hex: "#3b5ba5", metalness: 0.85, roughness: 0.22, hpMult: 1.92, dmgMult: 1.8, armor: 14, upgradeCost: 90 },
  { tier: 5, id: "adamant", name: "Adamant", hex: "#387c54", metalness: 0.85, roughness: 0.22, hpMult: 2.38, dmgMult: 2.18, armor: 20, upgradeCost: 125 },
  { tier: 6, id: "rune", name: "Rune", hex: "#38b6d8", metalness: 0.88, roughness: 0.18, hpMult: 2.95, dmgMult: 2.65, armor: 27, upgradeCost: 165 },
  { tier: 7, id: "dragon", name: "Dragon", hex: "#c81d25", metalness: 0.84, roughness: 0.2, hpMult: 3.7, dmgMult: 3.3, armor: 36, upgradeCost: 220, goldTrim: true, emissive: true }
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
/* 5 OSRS Weapons                                                             */
/* ------------------------------------------------------------------------- */

export const OSRS_WEAPONS = [
  { id: "dagger", name: "Dagger", speedMult: 1.45, dmgMult: 0.82, crit: 0.28, cleave: 0, reach: 0, armorPierce: 0, bonusVs: {}, desc: "Rapid stabs with a 28% critical chance." },
  { id: "scimitar", name: "Scimitar", speedMult: 1.22, dmgMult: 1.0, crit: 0.08, cleave: 0, reach: 0, armorPierce: 0, bonusVs: {}, desc: "Iconic curved OSRS blade with fast, balanced slash DPS." },
  { id: "longsword", name: "Longsword", speedMult: 0.85, dmgMult: 1.42, crit: 0.05, cleave: 1.35, reach: 0.15, armorPierce: 0, bonusVs: {}, desc: "Heavy two-handed sweeps with high single-target damage and cleave." },
  { id: "mace", name: "Mace", speedMult: 0.95, dmgMult: 1.12, crit: 0.04, cleave: 0, reach: 0, armorPierce: 1, bonusVs: {}, desc: "Crushing warhammer blows that ignore robot armor plating." },
  { id: "battleaxe", name: "Battleaxe", speedMult: 0.8, dmgMult: 1.35, crit: 0.04, cleave: 1.75, reach: 0.75, armorPierce: 0, bonusVs: { scout: 1.3, brute: 1.3 }, desc: "Halberd-length sweeping cleave with extra reach versus rushers and brutes." }
];
export const OSRS_WEAPONS_BY_ID = Object.fromEntries(OSRS_WEAPONS.map((w) => [w.id, w]));

/* ------------------------------------------------------------------------- */
/* AoE2 unit lines                                                            */
/* ------------------------------------------------------------------------- */

export const AOE2_UNIT_LINES = {
  // Barracks
  swordsman: { id: "swordsman", building: "barracks", role: "infantry", names: ["Militia", "Man-at-Arms", "Champion"], hp: 120, dmg: 14, cooldown: 1.0, speed: 2.1, range: 0.95, holdFrac: 0.56, usesWeapon: true, garrisonable: true, popCap: 4, desc: "Cheap frontline infantry that holds choke points and garrisons the Keep and Rams." },
  spearman: { id: "spearman", building: "barracks", role: "infantry", names: ["Spearman", "Pikeman", "Halberdier"], hp: 105, dmg: 11, cooldown: 1.05, speed: 2.1, range: 1.4, holdFrac: 0.58, garrisonable: true, popCap: 4, bonusVs: { scout: 1.45, heavy: 1.45 }, weaponForm: "polearm", desc: "Long polearms with bonus damage against rushing Scouts and heavy walkers." },
  eagle: { id: "eagle", building: "barracks", role: "infantry", names: ["Eagle Scout", "Eagle Warrior", "Elite Eagle Warrior"], hp: 95, dmg: 12, cooldown: 0.9, speed: 3.1, range: 0.95, holdFrac: 0.42, usesWeapon: true, garrisonable: true, popCap: 4, baseArmor: 3, desc: "Fast armored raiders that strike far up the road." },
  // Stable
  knight: { id: "knight", building: "stable", role: "cavalry", names: ["Knight", "Cavalier", "Paladin"], hp: 240, dmg: 18, cooldown: 1.1, speed: 3.6, range: 1.2, holdFrac: 0.34, usesWeapon: true, popCap: 3, mount: "horse", desc: "Armored warhorses with OSRS barding that intercept waves far from the Keep." },
  scout_cav: { id: "scout_cav", building: "stable", role: "cavalry", names: ["Scout Cavalry", "Light Cavalry", "Hussar"], hp: 150, dmg: 10, cooldown: 0.95, speed: 4.6, range: 1.05, holdFrac: 0.26, usesWeapon: true, popCap: 3, mount: "horse", bonusVs: { scout: 1.3 }, desc: "Lightning-fast road interceptors." },
  camel: { id: "camel", building: "stable", role: "cavalry", names: ["Camel Rider", "Heavy Camel", "Imperial Camel"], hp: 200, dmg: 14, cooldown: 1.0, speed: 3.8, range: 1.15, holdFrac: 0.32, usesWeapon: true, popCap: 3, mount: "camel", bonusVs: { heavy: 1.6 }, desc: "Desert mounts with bonus damage against heavy mechanical walkers." },
  elephant: { id: "elephant", building: "stable", role: "cavalry", names: ["Battle Elephant", "Elite Battle Elephant", "Elite Battle Elephant"], hp: 520, dmg: 24, cooldown: 1.6, speed: 2.0, range: 1.5, holdFrac: 0.4, popCap: 2, mount: "elephant", trample: 1.8, spawnMult: 1.5, desc: "Massive high-HP tanks that trample every bot around them." },
  cav_archer: { id: "cav_archer", building: "stable", role: "ranged", names: ["Cavalry Archer", "Heavy Cavalry Archer", "Heavy Cavalry Archer"], hp: 130, dmg: 10, cooldown: 1.4, speed: 3.8, range: 6.0, holdFrac: 0.44, popCap: 3, mount: "horse", projectile: "arrow", canHitAir: true, desc: "Mounted skirmishers firing on the move." },
  // Archery Range
  archer: { id: "archer", building: "archery_range", role: "ranged", names: ["Archer", "Crossbowman", "Arbalester"], hp: 70, dmg: 11, cooldown: 1.5, speed: 2.0, range: 7.5, holdFrac: 0.66, popCap: 4, projectile: "arrow", canHitAir: true, desc: "Backline bows and crossbows raining arrows over the infantry." },
  skirmisher: { id: "skirmisher", building: "archery_range", role: "ranged", names: ["Skirmisher", "Elite Skirmisher", "Imperial Skirmisher"], hp: 80, dmg: 8, cooldown: 1.3, speed: 2.2, range: 6.5, holdFrac: 0.62, popCap: 4, projectile: "javelin", canHitAir: true, bonusVs: { air: 1.65 }, desc: "Anti-air javelins that shred hovering Saucer Drones." },
  hand_cannoneer: { id: "hand_cannoneer", building: "archery_range", role: "ranged", names: ["Hand Cannoneer", "Hand Cannoneer", "Elite Hand Cannoneer"], hp: 75, dmg: 30, cooldown: 2.6, speed: 1.9, range: 6.0, holdFrac: 0.62, popCap: 3, projectile: "bullet", canHitAir: true, armorPierce: 0.5, desc: "High-damage gunpowder bursts that punch through armor." },
  slinger: { id: "slinger", building: "archery_range", role: "ranged", names: ["Slinger", "Genitour", "Elite Genitour"], hp: 75, dmg: 9, cooldown: 1.1, speed: 2.4, range: 6.0, holdFrac: 0.6, popCap: 4, projectile: "stone", canHitAir: true, knockback: 0.45, desc: "Rapid sling stones that nudge invaders backward." },
  // Siege Workshop & Castle
  battering_ram: { id: "battering_ram", building: "siege_workshop", role: "siege", names: ["Battering Ram", "Capped Ram", "Siege Ram"], hp: 420, dmg: 34, cooldown: 2.0, speed: 1.25, range: 1.3, holdFrac: 0.38, popCap: 2, bonusVs: { heavy: 2.5 }, ramGarrison: 3, baseArmor: 6, desc: "Covered rams that smash heavy walkers; garrisoned infantry speed them up." },
  scorpion: { id: "scorpion", building: "siege_workshop", role: "siege", names: ["Scorpion", "Heavy Scorpion", "Heavy Scorpion"], hp: 160, dmg: 22, cooldown: 2.2, speed: 1.4, range: 9.0, holdFrac: 0.66, popCap: 2, projectile: "bolt", pierce: 4, canHitAir: true, desc: "Heavy ballistae firing bolts that pierce through lines of bots." },
  mangonel: { id: "mangonel", building: "siege_workshop", role: "siege", names: ["Mangonel", "Onager", "Siege Onager"], hp: 170, dmg: 30, cooldown: 3.2, speed: 1.3, range: 9.5, minRange: 2.0, holdFrac: 0.68, popCap: 2, projectile: "boulder", aoe: 2.0, groundOnly: true, desc: "Torsion catapults lobbing explosive boulders for crowd control." },
  siege_tower: { id: "siege_tower", building: "siege_workshop", role: "siege", names: ["Siege Tower", "Siege Tower", "Siege Tower"], hp: 600, dmg: 9, cooldown: 1.0, speed: 1.3, range: 6.5, holdFrac: 0.48, popCap: 1, projectile: "arrow", volley: 3, canHitAir: true, baseArmor: 8, desc: "Armored rolling bastion firing arrow volleys while soaking damage." },
  trebuchet: { id: "trebuchet", building: "siege_workshop", role: "siege", names: ["Trebuchet", "Trebuchet", "Trebuchet"], hp: 300, dmg: 55, cooldown: 5.5, speed: 0, range: 60, minRange: 4.0, holdFrac: 0, popCap: 1, projectile: "boulder", aoe: 2.6, groundOnly: true, stationary: true, spawnMult: 1.6, desc: "Packs and unpacks beside its workshop, hurling boulders across the whole map." }
};

export const AOE2_BUILDINGS = [
  { id: "barracks", name: "Barracks", shortName: "Barracks", cost: 40, color: "#b45309", spawnInterval: 6.0, lines: ["swordsman", "spearman", "eagle"], desc: "Infantry: cheap frontline swords, polearms, and Eagle raiders that garrison the Keep and Rams." },
  { id: "stable", name: "Stable", shortName: "Stable", cost: 65, color: "#92400e", spawnInterval: 8.0, lines: ["knight", "scout_cav", "camel", "elephant", "cav_archer"], desc: "Cavalry: fast shock charges, raiders, camels, Battle Elephants, and mounted archers." },
  { id: "archery_range", name: "Archery Range", shortName: "Archery", cost: 55, color: "#15803d", spawnInterval: 6.5, lines: ["archer", "skirmisher", "hand_cannoneer", "slinger"], desc: "Ranged: backline archers, anti-air skirmishers, hand cannons, and slingers." },
  { id: "siege_workshop", name: "Siege Workshop & Castle", shortName: "Siege", cost: 95, color: "#475569", spawnInterval: 13.0, lines: ["battering_ram", "scorpion", "mangonel", "siege_tower", "trebuchet"], desc: "Siege: rams, scorpions, mangonels, siege towers, and map-spanning trebuchets." }
];
export const AOE2_BUILDINGS_BY_ID = Object.fromEntries(AOE2_BUILDINGS.map((b) => [b.id, b]));

export const LOADOUT_SWAP_COST = 15;
export const CITADEL_REPAIR_COST = 35;
export const CITADEL_REPAIR_PCT = 0.3;
export const BASE_CITADEL_HP = 100;

export function getAgeIndex(metalTier = 1) {
  const t = Number(metalTier) || 1;
  if (t >= 6) return 2;
  if (t >= 3) return 1;
  return 0;
}

export function getUnitDisplayName(lineId, metalTier = 1) {
  const line = AOE2_UNIT_LINES[lineId];
  if (!line) return "Soldier";
  return line.names[Math.min(line.names.length - 1, getAgeIndex(metalTier))];
}

export function getBuildingInvestedBonds(entry) {
  const b = AOE2_BUILDINGS_BY_ID[entry?.buildingType];
  if (!b) return 0;
  let total = b.cost;
  const tier = Math.max(1, Math.min(MAX_METAL_TIER, Number(entry.metalTier) || 1));
  for (let t = 2; t <= tier; t += 1) total += getMetalUpgradeCost(t);
  return total;
}

export function getBuildingRefund(entry) {
  return Math.floor(getBuildingInvestedBonds(entry) * 0.5);
}

export function computeUnitStats(lineId, metalTier = 1, weaponId = "scimitar") {
  const line = AOE2_UNIT_LINES[lineId] || AOE2_UNIT_LINES.swordsman;
  const metal = getMetal(metalTier);
  const age = getAgeIndex(metal.tier);
  const ageMult = [1, 1.12, 1.25][age];
  let hp = line.hp * metal.hpMult * ageMult;
  let dmg = line.dmg * metal.dmgMult * ageMult;
  let cooldown = line.cooldown;
  let range = line.range;
  const armor = (line.role === "siege" ? Math.round(metal.armor * 0.6) : metal.armor) + (line.baseArmor || 0);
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
    building: line.building,
    role: line.role,
    name: line.names[Math.min(line.names.length - 1, age)],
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

/* ------------------------------------------------------------------------- */
/* Alien / Robot invaders & constant wave pacing                              */
/* ------------------------------------------------------------------------- */

export const INVADER_ARCHETYPES = {
  scout: { id: "scout", name: "Sprocket Scout", hp: 60, armor: 0, speed: 2.7, dmg: 6, cooldown: 0.8, citadelDmg: 2, flying: false, heavy: false, radius: 0.45 },
  saucer: { id: "saucer", name: "Saucer Drone", hp: 75, armor: 2, speed: 2.0, dmg: 0, cooldown: 1, citadelDmg: 3, flying: true, heavy: false, radius: 0.52 },
  brute: { id: "brute", name: "Tin-Can Brute", hp: 220, armor: 8, speed: 1.2, dmg: 16, cooldown: 1.2, citadelDmg: 5, flying: false, heavy: true, radius: 0.65 },
  siege_walker: { id: "siege_walker", name: "Siege Walker", hp: 300, armor: 10, speed: 0.95, dmg: 14, cooldown: 2.2, range: 5.0, citadelDmg: 6, flying: false, heavy: true, ranged: true, radius: 0.8 },
  megabot: { id: "megabot", name: "Mothership Megabot", hp: 1600, armor: 14, speed: 0.75, dmg: 32, cooldown: 1.8, citadelDmg: 10, flying: false, heavy: true, isBoss: true, radius: 1.1 }
};

export function getWaveQuota(waveNumber = 1) {
  const w = Math.max(1, Math.round(Number(waveNumber) || 1));
  return Math.min(60, 10 + w * 2);
}

export function getWaveStartCumulative(waveNumber = 1) {
  const w = Math.max(1, Math.round(Number(waveNumber) || 1));
  let total = 0;
  for (let i = 1; i < w; i += 1) total += getWaveQuota(i);
  return total;
}

export function getWaveHpScale(waveNumber = 1) {
  return 1 + (Math.max(1, Number(waveNumber) || 1) - 1) * 0.18;
}

export function pickInvaderTypeForWave(waveNumber, rand = Math.random) {
  const w = Math.max(1, Number(waveNumber) || 1);
  const weights = [
    ["scout", 5],
    ["saucer", w >= 2 ? 2 + w * 0.2 : 0],
    ["brute", w >= 2 ? 1.5 + w * 0.25 : 0.6],
    ["siege_walker", w >= 4 ? 0.8 + w * 0.15 : 0]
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
  const base = 12 + Math.min(30, w * 2);
  return w % 5 === 0 ? base * 2 : base;
}
