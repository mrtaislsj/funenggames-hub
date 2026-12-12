// Isomorphic 275-Species Gen 1-4 Emerald Safari Zone Roster & Spawn Math
// Shared by Cloudflare Worker (worker.js / lib/db.js / lib/poh.js) and Three.js Client.
// Strictly ZERO emojis and ZERO SVG.

export const SAFARI_CONFIG = {
  admissionCoins: 40,
  durationMs: 2 * 60 * 1000, // 2 minutes server-enforced
  catchGraceMs: 4000,
  initialBalls: 30,
  initialSteps: 500,
  shinyOdds: 64, // 1 / 64 encounter chance
  shinyBonusCoins: 25,
  feederDurationSteps: 25,
  totalSpecies: 275
};

/* Weekly biome rotation: one biome open at a time, rotating every Monday 00:00 Singapore time
   (UTC+8) in the order Savanna -> Wetlands -> Crater -> Lagoon -> Ruins. Shared by client & server. */
export const SAFARI_ROTATION_ORDER = ["savanna", "wetlands", "crater", "lagoon", "ruins"];
const ROTATION_TZ_OFFSET_MS = 8 * 60 * 60 * 1000;
const DAY_MS = 24 * 60 * 60 * 1000;
function safariWeekIndex(nowMs) {
  const localDay = Math.floor((Number(nowMs) + ROTATION_TZ_OFFSET_MS) / DAY_MS);
  return Math.floor((localDay + 3) / 7); // epoch day 0 was a Thursday; weeks start Monday
}
// Week of Monday 7 Dec 2026 (SGT) is Savanna.
const ROTATION_ANCHOR_WEEK = safariWeekIndex(Date.UTC(2026, 11, 6, 16, 0, 0));

export function getWeeklySafariBiome(nowMs = Date.now()) {
  const n = SAFARI_ROTATION_ORDER.length;
  const idx = (((safariWeekIndex(nowMs) - ROTATION_ANCHOR_WEEK) % n) + n) % n;
  return SAFARI_ROTATION_ORDER[idx];
}

export function getNextSafariRotationMs(nowMs = Date.now()) {
  const nextMondayLocalDay = (safariWeekIndex(nowMs) + 1) * 7 - 3;
  return nextMondayLocalDay * DAY_MS - ROTATION_TZ_OFFSET_MS;
}

export const SAFARI_BIOMES = [
  {
    id: "savanna",
    name: "Emerald Tall-Grass Savanna",
    shortName: "Savanna",
    order: 1,
    accent: "#4ade80",
    skyHex: 0x86d7ff,
    fogHex: 0xa7e6c4,
    fogDensity: 0.011,
    sunHex: 0xfff3c4,
    groundHex: 0x3b8c47,
    bikeFeature: "Acro Bike White Stepping-Stone Rails",
    desc: "Rolling sunlit grasslands, wind-parting tall grass, drifting dandelion seeds, and Acro Bike white rail enclaves."
  },
  {
    id: "wetlands",
    name: "Misty Lotus Wetlands",
    shortName: "Wetlands",
    order: 2,
    accent: "#2dd4bf",
    skyHex: 0x6ea8b8,
    fogHex: 0x7fb5ad,
    fogDensity: 0.017,
    sunHex: 0xd9f7ee,
    groundHex: 0x28594d,
    bikeFeature: "Mach Bike Steep Mud Slopes",
    desc: "Caustic shallow marshes, floating lotus pads, mossy cypress roots, glowing fireflies, and Mach Bike mud slopes."
  },
  {
    id: "crater",
    name: "Scorched Obsidian Crater",
    shortName: "Crater",
    order: 3,
    accent: "#fb923c",
    skyHex: 0x451d1a,
    fogHex: 0x5c261c,
    fogDensity: 0.015,
    sunHex: 0xffa86b,
    groundHex: 0x2c2224,
    bikeFeature: "Acro Bike Basalt Stepping Rails",
    desc: "Jagged basalt spires, glowing emissive magma fissures, rising ember sparks, falling volcanic ash, and heat shimmer."
  },
  {
    id: "lagoon",
    name: "Crystal Tide Coral Lagoon",
    shortName: "Lagoon",
    order: 4,
    accent: "#38bdf8",
    skyHex: 0x67d4ff,
    fogHex: 0x8be2f7,
    fogDensity: 0.011,
    sunHex: 0xe6fbff,
    groundHex: 0x2a9bb5,
    bikeFeature: "Mach Bike Tidal Sandbar Slopes",
    desc: "Turquoise tidal shallows, rolling ocean wave crests, 3D coral gardens, underwater light shafts, and sea spray."
  },
  {
    id: "ruins",
    name: "Moonlit Sky Pillar Ruins",
    shortName: "Ruins",
    order: 5,
    accent: "#c084fc",
    skyHex: 0x0f1734,
    fogHex: 0x19234a,
    fogDensity: 0.014,
    sunHex: 0x9ec5ff,
    groundHex: 0x333c57,
    bikeFeature: "Acro & Mach Sky Pillar Sanctuary",
    desc: "Weathered ancient stone pillars with glowing cyan runes, starry night sky, moonlight shadows, and arcane motes."
  }
];

export const SAFARI_BIOME_BY_ID = Object.fromEntries(SAFARI_BIOMES.map((b) => [b.id, b]));

export const SAFARI_RARITIES = {
  common: {
    id: "common",
    label: "Common",
    order: 1,
    color: "#94a3b8",
    spawnWeight: 75,
    baseCatchRate: 0.58,
    baseFleeRate: 0.08,
    firstCatchCoins: 5,
    pohLuxury: 25
  },
  uncommon: {
    id: "uncommon",
    label: "Uncommon",
    order: 2,
    color: "#4ade80",
    spawnWeight: 45,
    baseCatchRate: 0.41,
    baseFleeRate: 0.14,
    firstCatchCoins: 10,
    pohLuxury: 45
  },
  rare: {
    id: "rare",
    label: "Rare",
    order: 3,
    color: "#38bdf8",
    spawnWeight: 30,
    baseCatchRate: 0.27,
    baseFleeRate: 0.20,
    firstCatchCoins: 15,
    pohLuxury: 80
  },
  epic: {
    id: "epic",
    label: "Epic",
    order: 4,
    color: "#f59e0b",
    spawnWeight: 18,
    baseCatchRate: 0.16,
    baseFleeRate: 0.27,
    firstCatchCoins: 25,
    pohLuxury: 145
  },
  apex: {
    id: "apex",
    label: "Apex Mythical",
    order: 5,
    color: "#e879f9",
    spawnWeight: 22,
    baseCatchRate: 0.11,
    baseFleeRate: 0.31,
    firstCatchCoins: 40,
    pohLuxury: 280
  }
};

export const SAFARI_RARITY_ORDER = ["common", "uncommon", "rare", "epic", "apex"];

export const POKEBLOCK_TYPES = [
  { id: "red", name: "Red Pokeblock", flavor: "spicy", color: "#ef4444", hi: "#fca5a5" },
  { id: "blue", name: "Blue Pokeblock", flavor: "dry", color: "#3b82f6", hi: "#93c5fd" },
  { id: "pink", name: "Pink Pokeblock", flavor: "sweet", color: "#ec4899", hi: "#f9a8d4" },
  { id: "green", name: "Green Pokeblock", flavor: "bitter", color: "#22c55e", hi: "#86efac" },
  { id: "yellow", name: "Yellow Pokeblock", flavor: "sour", color: "#eab308", hi: "#fde047" }
];

export const SAFARI_NATURES = [
  { id: "Jolly", likes: "sweet", dislikes: "dry" },
  { id: "Timid", likes: "sweet", dislikes: "spicy" },
  { id: "Brave", likes: "spicy", dislikes: "sweet" },
  { id: "Modest", likes: "dry", dislikes: "spicy" },
  { id: "Calm", likes: "bitter", dislikes: "spicy" },
  { id: "Adamant", likes: "spicy", dislikes: "dry" },
  { id: "Hardy", likes: "any", dislikes: "none" }
];

const GITHUB_ANIM_BASE =
  "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/versions/generation-v/black-white/animated";
const GITHUB_STATIC_BASE =
  "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon";

export function getPokemonSpriteUrls(dexId, isShiny = false) {
  const id = Number(dexId) || 1;
  return {
    animUrl: isShiny ? `${GITHUB_ANIM_BASE}/shiny/${id}.gif` : `${GITHUB_ANIM_BASE}/${id}.gif`,
    normalAnimUrl: `${GITHUB_ANIM_BASE}/${id}.gif`,
    shinyAnimUrl: `${GITHUB_ANIM_BASE}/shiny/${id}.gif`,
    staticUrl: isShiny ? `${GITHUB_STATIC_BASE}/shiny/${id}.png` : `${GITHUB_STATIC_BASE}/${id}.png`,
    fallbackPngUrl: `${GITHUB_STATIC_BASE}/${id}.png`
  };
}

function sp(dexId, name, biomes, rarity, catchAdj = 0, fleeAdj = 0) {
  const r = SAFARI_RARITIES[rarity];
  const biomeList = Array.isArray(biomes) ? biomes : [biomes];
  return {
    dexId,
    name,
    biome: biomeList[0],
    biomes: biomeList,
    rarity,
    spawnWeight: r.spawnWeight,
    baseCatchRate: Math.max(0.06, Math.min(0.78, Number((r.baseCatchRate + catchAdj).toFixed(3)))),
    baseFleeRate: Math.max(0.04, Math.min(0.45, Number((r.baseFleeRate + fleeAdj).toFixed(3)))),
    firstCatchCoins: r.firstCatchCoins
  };
}

export function speciesInBiome(species, biomeId) {
  if (!species || !biomeId) return false;
  return Array.isArray(species.biomes) ? species.biomes.includes(biomeId) : species.biome === biomeId;
}

// 275 Distinct Gen 1-4 Species assigned to natural habitats (species may inhabit 1 or more biomes)
export const SAFARI_ROSTER = [
  // =========================================================================
  // 1. EMERALD TALL-GRASS SAVANNA (Primary)
  // Habitat: Sunlit open grasslands, rolling plains, clover meadows, oak groves
  // =========================================================================
  sp(10, "Caterpie", "savanna", "common", 0.06, -0.02),
  sp(13, "Weedle", "savanna", "common", 0.06, -0.02),
  sp(16, "Pidgey", "savanna", "common", 0.04, 0),
  sp(19, "Rattata", "savanna", "common", 0.04, 0.01),
  sp(21, "Spearow", "savanna", "common", 0.03, 0.01),
  sp(29, "Nidoran-F", "savanna", "common", 0.01, 0),
  sp(32, "Nidoran-M", "savanna", "common", 0.01, 0),
  sp(39, "Jigglypuff", "savanna", "common", 0.02, 0),
  sp(43, "Oddish", ["savanna", "wetlands"], "common", 0.03, -0.01),
  sp(52, "Meowth", "savanna", "common", 0.03, 0.01),
  sp(56, "Mankey", ["savanna", "crater"], "common", 0.01, 0.01),
  sp(69, "Bellsprout", ["savanna", "wetlands"], "common", 0.03, -0.01),
  sp(84, "Doduo", "savanna", "common", -0.01, 0.02),
  sp(161, "Sentret", "savanna", "common", 0.05, 0),
  sp(165, "Ledyba", "savanna", "common", 0.04, -0.01),
  sp(179, "Mareep", "savanna", "common", 0.02, -0.01),
  sp(187, "Hoppip", "savanna", "common", 0.03, 0.01),
  sp(263, "Zigzagoon", "savanna", "common", 0.04, 0),
  sp(273, "Seedot", "savanna", "common", 0.04, 0),
  sp(276, "Taillow", "savanna", "common", 0.03, 0.02),
  sp(396, "Starly", "savanna", "common", 0.03, 0.01),
  sp(403, "Shinx", "savanna", "common", 0, 0.01),

  sp(12, "Butterfree", "savanna", "uncommon", 0.01, 0.01),
  sp(17, "Pidgeotto", "savanna", "uncommon", 0, 0.01),
  sp(25, "Pikachu", "savanna", "uncommon", -0.03, 0.02),
  sp(58, "Growlithe", ["savanna", "crater"], "uncommon", -0.01, 0.01),
  sp(77, "Ponyta", ["savanna", "crater"], "uncommon", -0.01, 0.02),
  sp(108, "Lickitung", "savanna", "uncommon", -0.02, 0),
  sp(123, "Scyther", "savanna", "uncommon", -0.05, 0.03),
  sp(128, "Tauros", "savanna", "uncommon", -0.05, 0.04),
  sp(152, "Chikorita", "savanna", "uncommon", -0.02, 0),
  sp(180, "Flaaffy", "savanna", "uncommon", 0.01, 0),
  sp(203, "Girafarig", "savanna", "uncommon", -0.01, 0.01),
  sp(241, "Miltank", "savanna", "uncommon", -0.02, 0),
  sp(252, "Treecko", ["savanna", "wetlands"], "uncommon", -0.02, 0.01),
  sp(309, "Electrike", "savanna", "uncommon", 0, 0.02),
  sp(387, "Turtwig", ["savanna", "wetlands"], "uncommon", -0.02, -0.01),
  sp(404, "Luxio", "savanna", "uncommon", -0.02, 0.01),

  sp(1, "Bulbasaur", ["savanna", "wetlands"], "rare", 0, 0),
  sp(78, "Rapidash", ["savanna", "crater"], "rare", -0.02, 0.03),
  sp(85, "Dodrio", "savanna", "rare", -0.02, 0.03),
  sp(115, "Kangaskhan", "savanna", "rare", -0.03, 0.03),
  sp(127, "Pinsir", "savanna", "rare", -0.03, 0.02),
  sp(133, "Eevee", "savanna", "rare", -0.01, 0.02),
  sp(135, "Jolteon", "savanna", "rare", -0.02, 0.03),
  sp(212, "Scizor", "savanna", "rare", -0.04, 0.02),
  sp(214, "Heracross", "savanna", "rare", -0.03, 0.02),
  sp(470, "Leafeon", ["savanna", "wetlands"], "rare", -0.02, 0.01),

  sp(3, "Venusaur", ["savanna", "wetlands"], "epic", 0, -0.01),
  sp(59, "Arcanine", ["savanna", "crater"], "epic", -0.01, 0.02),
  sp(143, "Snorlax", "savanna", "epic", 0.01, -0.05),
  sp(254, "Sceptile", ["savanna", "wetlands"], "epic", -0.01, 0.02),
  sp(389, "Torterra", ["savanna", "wetlands"], "epic", 0.01, -0.03),

  sp(243, "Raikou", "savanna", "apex", -0.02, 0.03),
  sp(492, "Shaymin", ["savanna", "wetlands"], "apex", 0, 0.01),

  // =========================================================================
  // 2. MISTY LOTUS WETLANDS (Primary)
  // Habitat: Freshwater marshes, lotus ponds, cypress swamps, misty bayous
  // =========================================================================
  sp(23, "Ekans", ["wetlands", "savanna"], "common", 0.03, 0),
  sp(46, "Paras", "wetlands", "common", 0.03, -0.01),
  sp(48, "Venonat", ["wetlands", "savanna"], "common", 0.02, 0),
  sp(54, "Psyduck", ["wetlands", "lagoon"], "common", 0.02, -0.01),
  sp(60, "Poliwag", "wetlands", "common", 0.04, 0.01),
  sp(79, "Slowpoke", ["wetlands", "lagoon"], "common", 0.05, -0.03),
  sp(88, "Grimer", "wetlands", "common", 0.03, -0.02),
  sp(118, "Goldeen", ["wetlands", "lagoon"], "common", 0.03, 0.01),
  sp(194, "Wooper", "wetlands", "common", 0.05, -0.02),
  sp(265, "Wurmple", ["wetlands", "savanna"], "common", 0.06, -0.02),
  sp(270, "Lotad", "wetlands", "common", 0.04, -0.01),
  sp(283, "Surskit", "wetlands", "common", 0.01, 0.02),
  sp(285, "Shroomish", ["wetlands", "savanna"], "common", 0.02, -0.01),
  sp(313, "Volbeat", ["wetlands", "savanna"], "common", 0.02, 0.01),
  sp(316, "Gulpin", "wetlands", "common", 0.03, -0.01),
  sp(341, "Corphish", ["wetlands", "lagoon"], "common", 0.02, 0),
  sp(349, "Feebas", ["wetlands", "lagoon"], "common", 0.04, 0.01),
  sp(399, "Bidoof", ["wetlands", "savanna"], "common", 0.06, -0.02),
  sp(406, "Budew", ["wetlands", "savanna"], "common", 0.03, 0.01),
  sp(451, "Skorupi", ["wetlands", "crater"], "common", 0, 0.01),
  sp(453, "Croagunk", "wetlands", "common", 0, 0.01),
  sp(167, "Spinarak", ["wetlands", "savanna"], "common", 0.04, -0.01),

  sp(47, "Parasect", "wetlands", "uncommon", 0, -0.01),
  sp(55, "Golduck", ["wetlands", "lagoon"], "uncommon", -0.01, 0.01),
  sp(61, "Poliwhirl", "wetlands", "uncommon", 0.01, 0),
  sp(80, "Slowbro", ["wetlands", "lagoon"], "uncommon", 0.01, -0.03),
  sp(114, "Tangela", ["wetlands", "savanna"], "uncommon", -0.01, 0.01),
  sp(158, "Totodile", ["wetlands", "lagoon"], "uncommon", -0.02, 0),
  sp(183, "Marill", ["wetlands", "savanna"], "uncommon", 0.03, 0),
  sp(193, "Yanma", "wetlands", "uncommon", -0.03, 0.03),
  sp(195, "Quagsire", "wetlands", "uncommon", 0.02, -0.02),
  sp(258, "Mudkip", "wetlands", "uncommon", -0.02, 0),
  sp(271, "Lombre", "wetlands", "uncommon", 0.01, 0),
  sp(286, "Breloom", ["wetlands", "savanna"], "uncommon", -0.03, 0.01),
  sp(339, "Barboach", "wetlands", "uncommon", 0.02, 0.01),
  sp(400, "Bibarel", ["wetlands", "savanna"], "uncommon", 0.02, -0.01),
  sp(418, "Buizel", ["wetlands", "lagoon"], "uncommon", 0, 0.02),
  sp(455, "Carnivine", "wetlands", "uncommon", -0.02, 0),

  sp(62, "Poliwrath", "wetlands", "rare", -0.01, 0),
  sp(186, "Politoed", "wetlands", "rare", -0.01, 0.01),
  sp(199, "Slowking", ["wetlands", "lagoon"], "rare", 0, -0.02),
  sp(272, "Ludicolo", "wetlands", "rare", 0, 0),
  sp(340, "Whiscash", "wetlands", "rare", 0.01, -0.01),
  sp(342, "Crawdaunt", ["wetlands", "lagoon"], "rare", -0.01, 0.01),
  sp(407, "Roserade", ["wetlands", "savanna"], "rare", -0.02, 0.01),
  sp(454, "Toxicroak", "wetlands", "rare", -0.02, 0.02),
  sp(465, "Tangrowth", ["wetlands", "savanna"], "rare", -0.02, -0.01),
  sp(469, "Yanmega", "wetlands", "rare", -0.03, 0.03),

  sp(160, "Feraligatr", ["wetlands", "lagoon"], "epic", 0, 0),
  sp(260, "Swampert", "wetlands", "epic", 0, -0.01),
  sp(350, "Milotic", ["wetlands", "lagoon"], "epic", -0.02, 0.02),
  sp(357, "Tropius", ["wetlands", "savanna", "lagoon"], "epic", 0, -0.01),
  sp(452, "Drapion", ["wetlands", "crater"], "epic", -0.01, 0.01),

  sp(245, "Suicune", ["wetlands", "lagoon"], "apex", -0.02, 0.02),
  sp(251, "Celebi", ["wetlands", "ruins"], "apex", -0.01, 0.02),

  // =========================================================================
  // 3. SCORCHED OBSIDIAN CRATER (Primary)
  // Habitat: Volcanic basalt cliffs, magma pools, obsidian spires, arid badlands
  // =========================================================================
  sp(27, "Sandshrew", "crater", "common", 0.03, 0),
  sp(37, "Vulpix", ["crater", "savanna"], "common", 0.01, 0.02),
  sp(50, "Diglett", ["crater", "savanna"], "common", 0.02, 0.03),
  sp(66, "Machop", "crater", "common", 0.02, -0.01),
  sp(74, "Geodude", "crater", "common", 0.04, -0.02),
  sp(104, "Cubone", ["crater", "ruins"], "common", 0.01, 0),
  sp(109, "Koffing", "crater", "common", 0.02, 0),
  sp(111, "Rhyhorn", ["crater", "savanna"], "common", -0.02, -0.01),
  sp(207, "Gligar", ["crater", "ruins"], "common", 0, 0.02),
  sp(213, "Shuckle", "crater", "common", 0.02, -0.03),
  sp(218, "Slugma", "crater", "common", 0.03, -0.02),
  sp(228, "Houndour", ["crater", "ruins"], "common", -0.01, 0.02),
  sp(231, "Phanpy", ["crater", "savanna"], "common", 0.02, 0),
  sp(240, "Magby", "crater", "common", 0, 0.01),
  sp(299, "Nosepass", "crater", "common", 0.02, -0.02),
  sp(304, "Aron", "crater", "common", 0.02, -0.02),
  sp(322, "Numel", "crater", "common", 0.03, -0.02),
  sp(328, "Trapinch", "crater", "common", 0, -0.01),
  sp(331, "Cacnea", "crater", "common", 0.02, 0),
  sp(343, "Baltoy", ["crater", "ruins"], "common", 0.02, 0),
  sp(390, "Chimchar", "crater", "common", -0.02, 0.02),
  sp(449, "Hippopotas", ["crater", "savanna"], "common", 0, -0.01),

  sp(28, "Sandslash", "crater", "uncommon", 0, 0),
  sp(38, "Ninetales", ["crater", "savanna"], "uncommon", -0.02, 0.02),
  sp(75, "Graveler", "crater", "uncommon", 0.02, -0.02),
  sp(95, "Onix", "crater", "uncommon", -0.03, -0.01),
  sp(105, "Marowak", ["crater", "ruins"], "uncommon", -0.01, 0),
  sp(110, "Weezing", "crater", "uncommon", 0, -0.01),
  sp(126, "Magmar", "crater", "uncommon", -0.03, 0.01),
  sp(155, "Cyndaquil", ["crater", "savanna"], "uncommon", -0.02, 0.01),
  sp(219, "Magcargo", "crater", "uncommon", 0.01, -0.02),
  sp(229, "Houndoom", ["crater", "ruins"], "uncommon", -0.03, 0.02),
  sp(232, "Donphan", ["crater", "savanna"], "uncommon", -0.01, -0.01),
  sp(255, "Torchic", ["crater", "savanna"], "uncommon", -0.02, 0.01),
  sp(305, "Lairon", "crater", "uncommon", 0, -0.02),
  sp(323, "Camerupt", "crater", "uncommon", 0, -0.02),
  sp(324, "Torkoal", "crater", "uncommon", 0, -0.02),
  sp(408, "Cranidos", "crater", "uncommon", -0.02, 0.01),

  sp(4, "Charmander", "crater", "rare", 0, 0.01),
  sp(112, "Rhydon", ["crater", "savanna"], "rare", -0.02, -0.01),
  sp(136, "Flareon", "crater", "rare", -0.02, 0.01),
  sp(142, "Aerodactyl", ["crater", "ruins"], "rare", -0.04, 0.04),
  sp(208, "Steelix", "crater", "rare", -0.03, -0.02),
  sp(246, "Larvitar", "crater", "rare", -0.01, 0),
  sp(330, "Flygon", "crater", "rare", -0.03, 0.02),
  sp(443, "Gible", "crater", "rare", -0.02, 0.01),
  sp(467, "Magmortar", "crater", "rare", -0.03, 0.01),
  sp(472, "Gliscor", ["crater", "ruins"], "rare", -0.02, 0.02),

  sp(6, "Charizard", "crater", "epic", -0.01, 0.01),
  sp(248, "Tyranitar", "crater", "epic", -0.02, -0.01),
  sp(257, "Blaziken", ["crater", "savanna"], "epic", -0.01, 0.01),
  sp(306, "Aggron", "crater", "epic", -0.01, -0.02),
  sp(445, "Garchomp", "crater", "epic", -0.02, 0.02),

  sp(250, "Ho-Oh", ["crater", "ruins"], "apex", -0.02, 0.02),
  sp(383, "Groudon", "crater", "apex", -0.02, 0.01),

  // =========================================================================
  // 4. CRYSTAL TIDE CORAL LAGOON (Primary)
  // Habitat: Turquoise tidal ocean, coral reefs, white-sand palm beaches
  // =========================================================================
  sp(72, "Tentacool", "lagoon", "common", 0.04, 0),
  sp(86, "Seel", "lagoon", "common", 0.03, -0.01),
  sp(90, "Shellder", "lagoon", "common", 0.03, -0.01),
  sp(98, "Krabby", "lagoon", "common", 0.04, 0),
  sp(102, "Exeggcute", ["lagoon", "savanna"], "common", 0.01, 0),
  sp(116, "Horsea", "lagoon", "common", 0.02, 0.01),
  sp(120, "Staryu", "lagoon", "common", 0.02, 0.01),
  sp(129, "Magikarp", ["lagoon", "wetlands"], "common", 0.12, -0.02),
  sp(170, "Chinchou", "lagoon", "common", 0.03, 0),
  sp(222, "Corsola", "lagoon", "common", 0.01, -0.01),
  sp(223, "Remoraid", "lagoon", "common", 0.03, 0.01),
  sp(278, "Wingull", "lagoon", "common", 0.04, 0.01),
  sp(318, "Carvanha", ["lagoon", "wetlands"], "common", 0, 0.01),
  sp(320, "Wailmer", "lagoon", "common", 0.02, -0.02),
  sp(345, "Lileep", "lagoon", "common", 0.01, -0.02),
  sp(347, "Anorith", "lagoon", "common", 0.01, 0),
  sp(363, "Spheal", "lagoon", "common", 0.05, -0.02),
  sp(366, "Clamperl", "lagoon", "common", 0.03, -0.02),
  sp(370, "Luvdisc", "lagoon", "common", 0.04, 0.01),
  sp(422, "Shellos", ["lagoon", "wetlands"], "common", 0.04, -0.01),
  sp(456, "Finneon", "lagoon", "common", 0.03, 0.01),
  sp(458, "Mantyke", "lagoon", "common", 0.02, 0),

  sp(73, "Tentacruel", "lagoon", "uncommon", -0.01, 0.01),
  sp(87, "Dewgong", "lagoon", "uncommon", 0.01, -0.01),
  sp(91, "Cloyster", "lagoon", "uncommon", -0.01, -0.01),
  sp(99, "Kingler", "lagoon", "uncommon", 0, 0),
  sp(103, "Exeggutor", ["lagoon", "savanna"], "uncommon", -0.01, -0.01),
  sp(117, "Seadra", "lagoon", "uncommon", -0.01, 0.01),
  sp(121, "Starmie", "lagoon", "uncommon", -0.02, 0.02),
  sp(171, "Lanturn", "lagoon", "uncommon", 0.01, -0.01),
  sp(211, "Qwilfish", "lagoon", "uncommon", 0, 0.01),
  sp(224, "Octillery", "lagoon", "uncommon", 0, -0.01),
  sp(226, "Mantine", "lagoon", "uncommon", -0.03, 0.01),
  sp(279, "Pelipper", "lagoon", "uncommon", 0.01, 0.01),
  sp(319, "Sharpedo", "lagoon", "uncommon", -0.02, 0.02),
  sp(393, "Piplup", "lagoon", "uncommon", -0.02, 0),
  sp(423, "Gastrodon", ["lagoon", "wetlands"], "uncommon", 0.01, -0.02),
  sp(457, "Lumineon", "lagoon", "uncommon", 0, 0.01),

  sp(7, "Squirtle", ["lagoon", "wetlands"], "rare", 0, 0),
  sp(131, "Lapras", "lagoon", "rare", -0.03, -0.01),
  sp(134, "Vaporeon", ["lagoon", "wetlands"], "rare", -0.02, 0.01),
  sp(138, "Omanyte", "lagoon", "rare", 0, -0.01),
  sp(140, "Kabuto", "lagoon", "rare", 0, 0),
  sp(230, "Kingdra", "lagoon", "rare", -0.03, 0.02),
  sp(321, "Wailord", "lagoon", "rare", -0.01, -0.03),
  sp(365, "Walrein", "lagoon", "rare", -0.02, -0.01),
  sp(369, "Relicanth", "lagoon", "rare", -0.03, -0.02),
  sp(471, "Glaceon", "lagoon", "rare", -0.02, 0.01),

  sp(9, "Blastoise", ["lagoon", "wetlands"], "epic", 0, -0.01),
  sp(130, "Gyarados", ["lagoon", "wetlands"], "epic", -0.01, 0.01),
  sp(141, "Kabutops", "lagoon", "epic", -0.01, 0.01),
  sp(348, "Armaldo", "lagoon", "epic", -0.01, -0.01),
  sp(395, "Empoleon", "lagoon", "epic", -0.01, -0.01),

  sp(249, "Lugia", "lagoon", "apex", -0.02, 0.02),
  sp(382, "Kyogre", "lagoon", "apex", -0.02, 0.01),

  // =========================================================================
  // 5. MOONLIT SKY PILLAR RUINS (Primary)
  // Habitat: Ancient runic limestone ruins, starry night sky, Sky Pillar sanctuary
  // =========================================================================
  sp(35, "Clefairy", "ruins", "common", 0, 0.01),
  sp(41, "Zubat", ["ruins", "crater"], "common", 0.05, 0.01),
  sp(63, "Abra", "ruins", "common", -0.04, 0.08),
  sp(81, "Magnemite", ["ruins", "crater"], "common", 0.02, -0.01),
  sp(92, "Gastly", "ruins", "common", 0.02, 0.02),
  sp(96, "Drowzee", ["ruins", "savanna"], "common", 0.03, -0.01),
  sp(163, "Hoothoot", ["ruins", "savanna"], "common", 0.04, 0),
  sp(173, "Cleffa", "ruins", "common", 0.03, 0.01),
  sp(177, "Natu", "ruins", "common", 0.02, 0.02),
  sp(198, "Murkrow", ["ruins", "wetlands"], "common", -0.02, 0.02),
  sp(200, "Misdreavus", "ruins", "common", -0.02, 0.02),
  sp(201, "Unown", "ruins", "common", 0.03, 0),
  sp(280, "Ralts", ["ruins", "savanna"], "common", -0.01, 0.03),
  sp(302, "Sableye", ["ruins", "crater"], "common", -0.02, 0),
  sp(307, "Meditite", ["ruins", "crater"], "common", 0.02, 0),
  sp(333, "Swablu", ["ruins", "savanna"], "common", 0.03, 0.01),
  sp(353, "Shuppet", "ruins", "common", 0.02, 0.01),
  sp(355, "Duskull", "ruins", "common", 0.02, 0.01),
  sp(358, "Chimecho", "ruins", "common", 0, 0.01),
  sp(425, "Drifloon", "ruins", "common", 0.02, 0.01),
  sp(433, "Chingling", "ruins", "common", 0.03, 0.01),
  sp(436, "Bronzor", "ruins", "common", 0.01, -0.01),

  sp(36, "Clefable", "ruins", "uncommon", -0.01, 0),
  sp(42, "Golbat", ["ruins", "crater"], "uncommon", 0, 0.02),
  sp(64, "Kadabra", "ruins", "uncommon", -0.02, 0.04),
  sp(82, "Magneton", ["ruins", "crater"], "uncommon", -0.01, -0.01),
  sp(93, "Haunter", "ruins", "uncommon", -0.01, 0.02),
  sp(164, "Noctowl", ["ruins", "savanna"], "uncommon", 0.01, 0),
  sp(175, "Togepi", ["ruins", "savanna"], "uncommon", 0, 0.01),
  sp(178, "Xatu", "ruins", "uncommon", -0.01, 0.02),
  sp(215, "Sneasel", "ruins", "uncommon", -0.03, 0.03),
  sp(303, "Mawile", ["ruins", "crater"], "uncommon", -0.01, 0),
  sp(337, "Lunatone", "ruins", "uncommon", -0.01, 0),
  sp(338, "Solrock", ["crater", "ruins"], "uncommon", -0.01, 0),
  sp(344, "Claydol", ["ruins", "crater"], "uncommon", -0.01, -0.01),
  sp(354, "Banette", "ruins", "uncommon", -0.01, 0.01),
  sp(359, "Absol", ["ruins", "crater"], "uncommon", -0.04, 0.02),
  sp(447, "Riolu", ["ruins", "crater"], "uncommon", -0.02, 0.01),

  sp(65, "Alakazam", "ruins", "rare", -0.02, 0.04),
  sp(94, "Gengar", "ruins", "rare", -0.02, 0.02),
  sp(196, "Espeon", ["ruins", "savanna"], "rare", -0.02, 0.02),
  sp(197, "Umbreon", "ruins", "rare", -0.02, 0),
  sp(282, "Gardevoir", ["ruins", "savanna"], "rare", -0.02, 0.01),
  sp(334, "Altaria", ["ruins", "savanna"], "rare", -0.01, 0.01),
  sp(437, "Bronzong", "ruins", "rare", -0.01, -0.02),
  sp(442, "Spiritomb", "ruins", "rare", -0.03, 0),
  sp(461, "Weavile", "ruins", "rare", -0.03, 0.03),
  sp(477, "Dusknoir", "ruins", "rare", -0.01, 0),

  sp(149, "Dragonite", ["ruins", "lagoon"], "epic", -0.02, 0.01),
  sp(373, "Salamence", ["ruins", "crater"], "epic", -0.02, 0.02),
  sp(376, "Metagross", ["ruins", "crater"], "epic", -0.03, -0.01),
  sp(448, "Lucario", ["ruins", "crater"], "epic", -0.01, 0.01),
  sp(468, "Togekiss", ["ruins", "savanna"], "epic", -0.02, 0.02),

  sp(384, "Rayquaza", "ruins", "apex", -0.02, 0.02),
  sp(150, "Mewtwo", "ruins", "apex", -0.02, 0.02)
];

export const SAFARI_BY_DEX_ID = Object.fromEntries(SAFARI_ROSTER.map((p) => [p.dexId, p]));

export const SAFARI_BY_BIOME = Object.fromEntries(
  SAFARI_BIOMES.map((b) => [b.id, SAFARI_ROSTER.filter((p) => p.biomes.includes(b.id))])
);

/**
 * Parses a Profile Picture / POH equipped Pokemon token:
 * - "pokemon_25" -> { token: "pokemon_25", dexId: 25, isShiny: false, species, urls }
 * - "pokemon_shiny_25" -> { token: "pokemon_shiny_25", dexId: 25, isShiny: true, species, urls }
 */
export function parseEquippedPokemonId(itemId) {
  if (typeof itemId !== "string" || !itemId.startsWith("pokemon_")) return null;
  const m = /^pokemon_(shiny_)?(\d{1,3})$/.exec(itemId.trim());
  if (!m) return null;
  const isShiny = Boolean(m[1]);
  const dexId = Number(m[2]);
  if (!Number.isInteger(dexId) || dexId < 1 || dexId > 493) return null;
  const species = SAFARI_BY_DEX_ID[dexId] || null;
  if (!species) return null;
  const urls = getPokemonSpriteUrls(dexId, isShiny);
  return {
    token: isShiny ? `pokemon_shiny_${dexId}` : `pokemon_${dexId}`,
    dexId,
    isShiny,
    species,
    displayName: isShiny ? `Shiny ${species.name}` : species.name,
    urls
  };
}

export function formatEquippedPokemonToken(dexId, isShiny = false) {
  const id = Number(dexId);
  return isShiny ? `pokemon_shiny_${id}` : `pokemon_${id}`;
}

/**
 * Weighted wild encounter roller for a biome, applying:
 * - Bike Enclave multipliers (Rare x1.8, Epic x2.5, Apex x3.0)
 * - Active Pokeblock Feeder multipliers (Uncommon x1.4, Rare x1.4)
 * - 1/64 Shiny encounter chance
 * - Hidden Emerald Nature (Jolly, Timid, Brave, Modest, Calm, Adamant, Hardy)
 */
export function rollSafariEncounter(biomeId, { isEnclave = false, feederActive = false } = {}, rng = Math.random) {
  const pool = SAFARI_BY_BIOME[biomeId] || SAFARI_BY_BIOME.savanna;
  let totalWeight = 0;
  const weighted = pool.map((entry) => {
    let w = entry.spawnWeight;
    if (isEnclave) {
      if (entry.rarity === "rare") w *= 1.8;
      else if (entry.rarity === "epic") w *= 2.5;
      else if (entry.rarity === "apex") w *= 3.0;
    }
    if (feederActive) {
      if (entry.rarity === "uncommon" || entry.rarity === "rare") {
        w *= 1.4;
      }
    }
    totalWeight += w;
    return { entry, weight: w };
  });

  let roll = rng() * totalWeight;
  let chosen = weighted[0].entry;
  for (const item of weighted) {
    roll -= item.weight;
    if (roll <= 0) {
      chosen = item.entry;
      break;
    }
  }

  const isShiny = Math.floor(rng() * SAFARI_CONFIG.shinyOdds) === 0;
  const nature = SAFARI_NATURES[Math.floor(rng() * SAFARI_NATURES.length)] || SAFARI_NATURES[6];
  const urls = getPokemonSpriteUrls(chosen.dexId, isShiny);

  const resolvedBiome = SAFARI_BIOME_BY_ID[biomeId] ? biomeId : chosen.biome;
  return {
    ...chosen,
    biome: resolvedBiome,
    isShiny,
    isEnclave,
    feederActive,
    nature,
    rarityMeta: SAFARI_RARITIES[chosen.rarity],
    biomeMeta: SAFARI_BIOME_BY_ID[resolvedBiome],
    urls
  };
}
