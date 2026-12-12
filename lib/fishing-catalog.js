/**
 * Fishing Zone Catalog
 * --------------------
 * 5 distinct fishing locations (featuring crisp multi-layered foliage),
 * 3 selectable rods with distinct tension/luck mechanics,
 * and 70 exclusive fish species (14 strictly per location, spanning
 * very_common -> common -> uncommon -> rare -> epic -> mystical).
 */

export const FISHING_CONFIG = {
  admissionCoins: 40,
  durationMs: 1.5 * 60 * 1000, // 1.5 minutes server-enforced
  catchGraceMs: 4000,
  totalSpecies: 70,
  speciesPerLocation: 14,
  assetVersion: 1
};

export const FISHING_RARITIES = {
  very_common: {
    id: "very_common",
    label: "Very Common",
    order: 1,
    color: "#94a3b8",
    badgeBg: "rgba(148, 163, 184, 0.22)",
    baseWeight: 38,
    luckExponent: 0,
    gainRate: 31,
    lossRate: 11,
    zoneWidth: 32,
    zoneSpeed: 20,
    scoreValue: 10
  },
  common: {
    id: "common",
    label: "Common",
    order: 2,
    color: "#4ade80",
    badgeBg: "rgba(74, 222, 128, 0.2)",
    baseWeight: 28,
    luckExponent: 0.15,
    gainRate: 28,
    lossRate: 12.5,
    zoneWidth: 28,
    zoneSpeed: 26,
    scoreValue: 25
  },
  uncommon: {
    id: "uncommon",
    label: "Uncommon",
    order: 3,
    color: "#38bdf8",
    badgeBg: "rgba(56, 189, 248, 0.22)",
    baseWeight: 18,
    luckExponent: 0.45,
    gainRate: 25.5,
    lossRate: 14,
    zoneWidth: 25,
    zoneSpeed: 34,
    scoreValue: 55
  },
  rare: {
    id: "rare",
    label: "Rare",
    order: 4,
    color: "#a78bfa",
    badgeBg: "rgba(167, 139, 250, 0.25)",
    baseWeight: 9.5,
    luckExponent: 0.9,
    gainRate: 23,
    lossRate: 16,
    zoneWidth: 22,
    zoneSpeed: 43,
    scoreValue: 120
  },
  epic: {
    id: "epic",
    label: "Epic",
    order: 5,
    color: "#f59e0b",
    badgeBg: "rgba(245, 158, 11, 0.26)",
    baseWeight: 4.5,
    luckExponent: 1.35,
    gainRate: 21,
    lossRate: 17.5,
    zoneWidth: 19,
    zoneSpeed: 53,
    scoreValue: 260
  },
  mystical: {
    id: "mystical",
    label: "Mystical",
    order: 6,
    color: "#fb7185",
    badgeBg: "rgba(244, 63, 94, 0.28)",
    baseWeight: 2.0,
    luckExponent: 1.75,
    gainRate: 19.5,
    lossRate: 19.5,
    zoneWidth: 17,
    zoneSpeed: 62,
    scoreValue: 600
  }
};

export const FISHING_RARITY_ORDER = ["very_common", "common", "uncommon", "rare", "epic", "mystical"];

export const FISHING_RODS = [
  {
    id: "rod_bamboo",
    name: "Jade Bamboo Splitter",
    subtitle: "Tier 1 · Nimble Stream Rod",
    rodTier: 1,
    tier: 1,
    slot: "fishing_rod",
    category: "fishing",
    price: 40,
    image: "/hub/assets/fishing/rod_bamboo.png?v=1",
    biteMsMin: 1700,
    biteMsMax: 3200,
    zoneBonus: 3,
    speedControl: 1.0,
    gainBonus: 1.05,
    luckMultiplier: 1.0,
    rodColor: "#84cc16",
    gripColor: "#b45309",
    floatColor: "#ef4444",
    desc: "Tier 1 Mega Store Rod: Hand-lacquered bamboo cane with fast bite strikes and classic tension balance."
  },
  {
    id: "rod_carbon",
    name: "Iso Carbon Pro 540",
    subtitle: "Tier 2 · Harbour Precision Rod",
    rodTier: 2,
    tier: 2,
    slot: "fishing_rod",
    category: "fishing",
    price: 220,
    image: "/hub/assets/fishing/rod_carbon.png?v=1",
    biteMsMin: 1500,
    biteMsMax: 2900,
    zoneBonus: 6,
    speedControl: 0.87,
    gainBonus: 1.15,
    luckMultiplier: 1.45,
    rodColor: "#38bdf8",
    gripColor: "#1e293b",
    floatColor: "#4ade80",
    desc: "Tier 2 Mega Store Rod: Tournament iso breakwater rod inspired by Sai Kung! Widens green zone & boosts Rare/Epic bites."
  },
  {
    id: "rod_moonlight",
    name: "Celestial Starlight Rod",
    subtitle: "Tier 3 · Mythic Sovereign Rod",
    rodTier: 3,
    tier: 3,
    slot: "fishing_rod",
    category: "fishing",
    price: 750,
    image: "/hub/assets/fishing/rod_moonlight.png?v=1",
    biteMsMin: 1400,
    biteMsMax: 2650,
    zoneBonus: 10,
    speedControl: 0.76,
    gainBonus: 1.24,
    luckMultiplier: 2.05,
    rodColor: "#fbbf24",
    gripColor: "#4c1d95",
    floatColor: "#f472b6",
    desc: "Tier 3 Mega Store Rod: Enchanted golden twin-reel for trophy anglers! Steadies swift fish & doubles Mystical luck."
  }
];

export const FISHING_ROD_BY_ID = Object.fromEntries(FISHING_RODS.map((r) => [r.id, r]));

export const FISHING_LOCATIONS = [
  {
    id: "loc_emerald_creek",
    name: "Emerald Bamboo Creek",
    badge: "Freshwater Brook",
    biome: "creek",
    image: "/hub/assets/fishing/loc_emerald_creek.png?v=1",
    waterTint: "#166534",
    waterHighlight: "#86efac",
    bobberGlow: "#fde047",
    castOriginX: 0.21,
    castOriginY: 0.56,
    waterLineY: 0.63,
    ambientParticle: "leaf",
    desc: "Sun-dappled forest stream beneath ancient multi-layered willow canopies, mossy stones, and bamboo groves."
  },
  {
    id: "loc_sakura_koipond",
    name: "Sakura Lantern Sanctuary",
    badge: "Imperial Garden Lake",
    biome: "sakura",
    image: "/hub/assets/fishing/loc_sakura_koipond.png?v=1",
    waterTint: "#1e3a5f",
    waterHighlight: "#f9a8d4",
    bobberGlow: "#fda4af",
    castOriginX: 0.23,
    castOriginY: 0.55,
    waterLineY: 0.62,
    ambientParticle: "petal",
    desc: "Blossoming weeping cherry-blossom boughs overlooking a carved lantern pier and mirror-calm temple pools."
  },
  {
    id: "loc_mangrove_wetland",
    name: "Mai Po Golden Mangroves",
    badge: "Estuary Wetlands",
    biome: "mangrove",
    image: "/hub/assets/fishing/loc_mangrove_wetland.png?v=1",
    waterTint: "#78350f",
    waterHighlight: "#fcd34d",
    bobberGlow: "#fb923c",
    castOriginX: 0.2,
    castOriginY: 0.57,
    waterLineY: 0.64,
    ambientParticle: "golden_mote",
    desc: "Lush subtropical mangrove roots, emerald reeds, and golden-hour tidal flats inspired by Hong Kong nature reserves."
  },
  {
    id: "loc_moonlit_breakwater",
    name: "Sai Kung Night Breakwater",
    badge: "Coastal Iso Pier",
    biome: "night_sea",
    image: "/hub/assets/fishing/loc_moonlit_breakwater.png?v=1",
    waterTint: "#0c2d48",
    waterHighlight: "#38bdf8",
    bobberGlow: "#4ade80",
    castOriginX: 0.22,
    castOriginY: 0.54,
    waterLineY: 0.61,
    ambientParticle: "firefly",
    desc: "Moonlit tetrapod sea wall beside lush coastal hillside foliage, glowing green iso floats, and deep-channel swells."
  },
  {
    id: "loc_abyssal_lagoon",
    name: "Starlight Coral Grotto",
    badge: "Bioluminescent Cove",
    biome: "grotto",
    image: "/hub/assets/fishing/loc_abyssal_lagoon.png?v=1",
    waterTint: "#1e1b4b",
    waterHighlight: "#67e8f9",
    bobberGlow: "#22d3ee",
    castOriginX: 0.21,
    castOriginY: 0.56,
    waterLineY: 0.63,
    ambientParticle: "spore",
    desc: "Hidden sanctuary curtained with bioluminescent hanging vines, glowing reef gardens, and aurora crystal caves."
  }
];

export const FISHING_LOCATION_BY_ID = Object.fromEntries(FISHING_LOCATIONS.map((l) => [l.id, l]));

function fish(
  id,
  locationId,
  name,
  rarity,
  minCm,
  maxCm,
  shape,
  primaryColor,
  secondaryColor,
  accentColor,
  bellyColor,
  pattern,
  fact
) {
  const rMeta = FISHING_RARITIES[rarity];
  return {
    id,
    locationId,
    name,
    rarity,
    minCm,
    maxCm,
    scoreValue: rMeta ? rMeta.scoreValue : 10,
    shape,
    primaryColor,
    secondaryColor,
    accentColor,
    bellyColor,
    pattern,
    fact,
    image: `/hub/assets/fishing/${id}.png?v=${FISHING_CONFIG.assetVersion}`
  };
}

/**
 * 70 Exclusive Fish Species (14 per location, zero overlap between locations).
 * Distribution per location:
 *   3 very_common, 3 common, 3 uncommon, 2 rare, 2 epic, 1 mystical = 14
 */
export const FISHING_FISH = [
  // =========================================================================
  // 1. EMERALD BAMBOO CREEK (loc_emerald_creek) — 14 Exclusive Species
  // =========================================================================
  fish("fish_ec_minnow", "loc_emerald_creek", "Emerald Brook Minnow", "very_common", 6, 14, "minnow", "#4ade80", "#15803d", "#bbf7d0", "#ecfccb", "stripes", "Darts in shimmering schools under sunny bamboo shadows."),
  fish("fish_ec_loach", "loc_emerald_creek", "Moss-Stone Weather Loach", "very_common", 9, 19, "catfish", "#65a30d", "#365314", "#bef264", "#fef3c7", "spots", "Feels air-pressure drops before summer rainstorms!"),
  fish("fish_ec_goby", "loc_emerald_creek", "Pebble Cling Goby", "very_common", 7, 15, "perch", "#14b8a6", "#0f766e", "#5eead4", "#e0f2fe", "bands", "Uses fused belly fins like tiny suction cups on smooth creek stones."),
  fish("fish_ec_dace", "loc_emerald_creek", "Silver Leaf Dace", "common", 14, 26, "minnow", "#93c5fd", "#2563eb", "#e0f2fe", "#f8fafc", "gradient", "Leaps over miniature leaf dams after heavy mountain showers."),
  fish("fish_ec_chub", "loc_emerald_creek", "jade-Backed Creek Chub", "common", 16, 31, "carp", "#22c55e", "#166534", "#fde047", "#fefce8", "scales", "Guards pebble nests near submerged willow roots."),
  fish("fish_ec_barbel", "loc_emerald_creek", "Whisper Whisker Barbel", "common", 18, 36, "catfish", "#d97706", "#78350f", "#fcd34d", "#fef3c7", "spots", "Tastes buried insect larvae with four sensitive chin barbels."),
  fish("fish_ec_rainbow_trout", "loc_emerald_creek", "Cascade Prism Trout", "uncommon", 24, 48, "minnow", "#38bdf8", "#0369a1", "#f472b6", "#f1f5f9", "spots", "Named for the iridescent rose ribbon along its speckled flank."),
  fish("fish_ec_mandarin_perch", "loc_emerald_creek", "Bamboo Tiger Perch", "uncommon", 22, 42, "perch", "#eab308", "#854d0e", "#22c55e", "#fef9c3", "bands", "Lurks motionless beside green reeds waiting for tiny shrimp."),
  fish("fish_ec_moss_terrapin_fish", "loc_emerald_creek", "Verdant Leaf-Fin Carp", "uncommon", 28, 52, "carp", "#10b981", "#065f46", "#a7f3d0", "#ecfdf5", "scales", "Its broad emerald pectoral fins open just like floating fern fronds."),
  fish("fish_ec_waterfall_eel", "loc_emerald_creek", "Waterfall Silver Eel", "rare", 45, 92, "eel", "#0ea5e9", "#0f172a", "#7dd3fc", "#cbd5e1", "gradient", "Can climb damp mossy rocks beside foaming cascades!"),
  fish("fish_ec_amber_pike", "loc_emerald_creek", "Sunbeam Amber Pike", "rare", 48, 86, "billfish", "#f59e0b", "#92400e", "#fef08a", "#fffbeb", "stripes", "Shoots forward like a golden arrow when a frog splashes overhead."),
  fish("fish_ec_emerald_arowana", "loc_emerald_creek", "Canopy Jade Arowana", "epic", 62, 110, "carp", "#059669", "#022c22", "#34d399", "#a7f3d0", "scales", "Armored with coin-sized emerald scales that glint through clear water."),
  fish("fish_ec_cloud_salmo", "loc_emerald_creek", "Misty Peak Sapphire Salmon", "epic", 58, 98, "minnow", "#6366f1", "#312e81", "#a5b4fc", "#e0e7ff", "biolum", "Swims thousands of kilometers back to the exact brook where it hatched."),
  fish("fish_ec_forest_kirin", "loc_emerald_creek", "Verdant Spirit Kirin-Koi", "mystical", 88, 165, "mystic_leviathan", "#10b981", "#064e3b", "#fde047", "#d1fae5", "runes", "Mythic guardian of ancient bamboo brooks; ripples bloom where it turns!"),

  // =========================================================================
  // 2. SAKURA LANTERN SANCTUARY (loc_sakura_koipond) — 14 Exclusive Species
  // =========================================================================
  fish("fish_sk_rosy_bitterling", "loc_sakura_koipond", "Rosy Blossom Bitterling", "very_common", 5, 11, "minnow", "#f472b6", "#be185d", "#fbcfe8", "#fdf2f8", "gradient", "Shimmers pink like fallen petals whenever spring arrives."),
  fish("fish_sk_petal_medaka", "loc_sakura_koipond", "Sakura Ricefish", "very_common", 4, 8, "minnow", "#fda4af", "#e11d48", "#fff1f2", "#ffffff", "scales", "Tiny crystal ricefish famous for visiting space habitats!"),
  fish("fish_sk_gold_fan", "loc_sakura_koipond", "Temple Comet Goldfish", "very_common", 10, 22, "carp", "#fb923c", "#c2410c", "#fef08a", "#fff7ed", "koi_patch", "Trained by temple caretakers to rise at the sound of wooden clappers."),
  fish("fish_sk_calico_koi", "loc_sakura_koipond", "Sanke Tri-Color Koi", "common", 24, 48, "carp", "#f8fafc", "#ef4444", "#1e293b", "#ffffff", "koi_patch", "Prized for living jewels of snowy white, crimson ink, and charcoal."),
  fish("fish_sk_lantern_shiner", "loc_sakura_koipond", "Paper-Lantern Glow Shiner", "common", 12, 24, "perch", "#f59e0b", "#b45309", "#fef08a", "#fefce8", "biolum", "Golden gill covers catch warm lantern light along the bridge."),
  fish("fish_sk_plum_chub", "loc_sakura_koipond", "Plum-Crest Temple Carp", "common", 20, 39, "carp", "#e879f9", "#86198f", "#f5d0fe", "#fdf4ff", "scales", "Feeds gently on lotus stems beneath mossy cedar arches."),
  fish("fish_sk_silk_veiltail", "loc_sakura_koipond", "Imperial Silk Veiltail", "uncommon", 18, 34, "carp", "#fb7185", "#9f1239", "#fde047", "#ffe4e6", "gradient", "Twin ribbon tails unfold in slow eddies like painted silk sleeves."),
  fish("fish_sk_jade_terrapin_loach", "loc_sakura_koipond", "Bonsai Striped Loach", "uncommon", 14, 28, "catfish", "#34d399", "#065f46", "#fda4af", "#f0fdf4", "bands", "Wriggles between stone lantern bases where stray snacks settle."),
  fish("fish_sk_moon_butterflyfish", "loc_sakura_koipond", "Lotus Fan Butterfly-Koi", "uncommon", 26, 52, "perch", "#a855f7", "#581c87", "#f9a8d4", "#faf5ff", "koi_patch", "Trailing long-finned carp whose shadow looks like a fluttering moth."),
  fish("fish_sk_crimson_shogun", "loc_sakura_koipond", "Tancho Crown Kohaku", "rare", 44, 78, "carp", "#ffffff", "#dc2626", "#f59e0b", "#f8fafc", "koi_patch", "Bears a single flawless crimson sun crest on its snow-white head."),
  fish("fish_sk_ink_calligraphy", "loc_sakura_koipond", "Sumi Brushstroke Ribbonfish", "rare", 52, 95, "eel", "#1e293b", "#64748b", "#f472b6", "#f1f5f9", "stripes", "Silvery-ink streamer arcs across tranquil reflection ponds at dusk."),
  fish("fish_sk_golden_yamabuki", "loc_sakura_koipond", "Imperial Yamabuki Gold-Koi", "epic", 60, 108, "carp", "#facc15", "#ca8a04", "#fef9c3", "#fffbeb", "scales", "Gleams like hammered twenty-four-karat temple gold under cherry petals."),
  fish("fish_sk_bell_lantern_seahorse", "loc_sakura_koipond", "Lotus Dew Pond-Dragon", "epic", 32, 60, "seadragon", "#f472b6", "#7e22ce", "#fde047", "#fae8ff", "biolum", "Miniature freshwater relative carrying glowing pollen pouches along its crest."),
  fish("fish_sk_sakura_dragon_koi", "loc_sakura_koipond", "Blooming Dragon-Gate Koi", "mystical", 92, 180, "mystic_leviathan", "#fb7185", "#be123c", "#fde047", "#ffe4e6", "runes", "Legend tells the koi that leaps the misty gate becomes an eastern sky dragon!"),

  // =========================================================================
  // 3. MAI PO GOLDEN MANGROVES (loc_mangrove_wetland) — 14 Exclusive Species
  // =========================================================================
  fish("fish_mp_mudskipper", "loc_mangrove_wetland", "Bouncing Mudskipper", "very_common", 8, 18, "perch", "#a16207", "#422006", "#38bdf8", "#fef3c7", "spots", "Walks on muscular pectoral fins across damp mangrove mudflats!"),
  fish("fish_mp_glass_perchlet", "loc_mangrove_wetland", "Golden Tideline Mullet", "very_common", 14, 28, "minnow", "#d4d4d8", "#52525b", "#fcd34d", "#fafafa", "scales", "Hops clear over cast ripples in glittering shallow estuaries."),
  fish("fish_mp_archer", "loc_mangrove_wetland", "Mangrove Archerfish", "very_common", 12, 24, "perch", "#eab308", "#18181b", "#fef08a", "#f4f4f5", "bands", "Shoots pinpoint jets of water to knock beetles off low mangrove leaves!"),
  fish("fish_mp_tilapia_sunset", "loc_mangrove_wetland", "Sunset Brackish Bream", "common", 18, 35, "perch", "#fb923c", "#9a3412", "#fde047", "#ffedd5", "scales", "Thrives where warm river currents mix with rising ocean tides."),
  fish("fish_mp_spotted_scat", "loc_mangrove_wetland", "Jade-Spot Estuary Scat", "common", 16, 30, "flat", "#84cc16", "#3f6212", "#facc15", "#ecfccb", "spots", "Polishes sunken mangrove stilts clean of fuzzy estuarine algae."),
  fish("fish_mp_catfish_amber", "loc_mangrove_wetland", "Estuary Golden Catfish", "common", 24, 46, "catfish", "#d97706", "#451a03", "#fed7aa", "#fffbeb", "gradient", "Cruises twilight mud channels guided by six whisker sensors."),
  fish("fish_mp_fiddler_puffer", "loc_mangrove_wetland", "Checkered Tide Puffer", "uncommon", 15, 29, "puffer", "#facc15", "#713f12", "#38bdf8", "#fef9c3", "spots", "Gulps tidal water to triple its size if a hungry heron swoops close."),
  fish("fish_mp_four_eye_flounder", "loc_mangrove_wetland", "Reed-Camo Mud Flounder", "uncommon", 22, 44, "flat", "#b45309", "#451a03", "#fde68a", "#fef3c7", "spots", "Both eyes sit on one side so it can peek above warm silt!"),
  fish("fish_mp_bronze_snapper", "loc_mangrove_wetland", "Mangrove Root Snapper", "uncommon", 28, 56, "perch", "#ea580c", "#7c2d12", "#fca5a5", "#ffedd5", "scales", "Wedges deep into tangled prop-root mazes when larger hunters patrol."),
  fish("fish_mp_barramundi", "loc_mangrove_wetland", "Silver-Gold Barramundi", "rare", 52, 110, "perch", "#f59e0b", "#334155", "#fef08a", "#f8fafc", "gradient", "Explosive golden-eyed predator of brackish channels."),
  fish("fish_mp_stingray_amber", "loc_mangrove_wetland", "Sun-Dappled Mudflat Ray", "rare", 46, 92, "ray", "#ca8a04", "#422006", "#fde047", "#fefce8", "spots", "Glides softly like an autumn kite just millimeters over sandy bottoms."),
  fish("fish_mp_marsh_sawfish", "loc_mangrove_wetland", "Gilded Mangrove Sawfish", "epic", 85, 160, "billfish", "#d97706", "#451a03", "#fef08a", "#fef3c7", "stripes", "Senses tiny crabs hiding beneath murky water with its toothed rostrum."),
  fish("fish_mp_emerald_moray", "loc_mangrove_wetland", "Root-Labyrinth Golden Eel", "epic", 68, 125, "eel", "#eab308", "#065f46", "#84cc16", "#fef9c3", "spots", "Weaves silently from submerged tree hollow to tidal oyster reef."),
  fish("fish_mp_phoenix_heronfish", "loc_mangrove_wetland", "Sunfire Mangrove Phoenix-Fin", "mystical", 95, 175, "mystic_leviathan", "#f97316", "#9a3412", "#fde047", "#fff7ed", "runes", "Rare dusk sovereign whose amber plumes set wetland clouds aglow!"),

  // =========================================================================
  // 4. SAI KUNG NIGHT BREAKWATER (loc_moonlit_breakwater) — 14 Exclusive Species
  // =========================================================================
  fish("fish_sb_sardine", "loc_moonlit_breakwater", "Midnight Silver Sardine", "very_common", 10, 20, "minnow", "#94a3b8", "#334155", "#e2e8f0", "#ffffff", "gradient", "Swirls in glowing moonlit baitballs just outside the tetrapods."),
  fish("fish_sb_rockfish", "loc_moonlit_breakwater", "Tetrapod Rock-Scorpion", "very_common", 14, 28, "perch", "#dc2626", "#450a0a", "#fca5a5", "#fee2e2", "spots", "Spends sunny hours wedged snugly between harbour boulders."),
  fish("fish_sb_black_porgy", "loc_moonlit_breakwater", "Sai Kung Black Seabream", "very_common", 18, 36, "perch", "#64748b", "#0f172a", "#38bdf8", "#e2e8f0", "bands", "Hong Kong iso anglers' favorite sly night-time nibbler!"),
  fish("fish_sb_horse_mackerel", "loc_moonlit_breakwater", "harbour Horse Mackerel", "common", 16, 34, "minnow", "#38bdf8", "#075985", "#bae6fd", "#f0f9ff", "stripes", "Carries a bony keel ridge near its forked tail for sudden sprints."),
  fish("fish_sb_garfish", "loc_moonlit_breakwater", "Moonbeam Needle Garfish", "common", 24, 48, "billfish", "#2dd4bf", "#115e59", "#99f6e4", "#f0fdfa", "gradient", "Its green translucent backbone can literally shimmer in lantern light!"),
  fish("fish_sb_squid", "loc_moonlit_breakwater", "Harbour Reef Cuttle-Squid", "common", 18, 38, "squid", "#e879f9", "#701a75", "#67e8f9", "#fae8ff", "biolum", "Flashes neon color ripples across its mantle when excited."),
  fish("fish_sb_hairtail", "loc_moonlit_breakwater", "Chrome Ribbon Scabbardfish", "uncommon", 58, 120, "eel", "#cbd5e1", "#475569", "#38bdf8", "#ffffff", "gradient", "Hovering upright beneath pier lamps like a floating mirror sword."),
  fish("fish_sb_porcupine_puffer", "loc_moonlit_breakwater", "Starry Night Puffer", "uncommon", 18, 35, "puffer", "#0284c7", "#0f172a", "#fde047", "#e0f2fe", "spots", "Constellation spots cover its belly like a pocket night sky."),
  fish("fish_sb_red_grouper", "loc_moonlit_breakwater", "Coral Breakwater Grouper", "uncommon", 28, 56, "perch", "#ef4444", "#7f1d1d", "#7dd3fc", "#fee2e2", "spots", "Patrols rocky breakwater ledges waiting for midnight shrimp."),
  fish("fish_sb_sea_bass", "loc_moonlit_breakwater", "Night Iso Black-Fin Seabass", "rare", 46, 95, "minnow", "#0ea5e9", "#0f172a", "#7dd3fc", "#f1f5f9", "scales", "Strikes glowing green night floats cleanly right at tide turn!"),
  fish("fish_sb_yellowtail", "loc_moonlit_breakwater", "Tide-Rip Amberjack", "rare", 54, 108, "minnow", "#22c55e", "#1e3a8a", "#fde047", "#f8fafc", "stripes", "Powerful coastal sprinter that bends iso carbon rods into full arcs!"),
  fish("fish_sb_sword_marlin", "loc_moonlit_breakwater", "Midnight Blue Striped Marlin", "epic", 98, 210, "billfish", "#2563eb", "#0f172a", "#38bdf8", "#f8fafc", "stripes", "Lights up electric cobalt stripes along its flanks during high-speed chases."),
  fish("fish_sb_tiger_shark", "loc_moonlit_breakwater", "Harbour Reef Hammerhead", "epic", 90, 185, "billfish", "#64748b", "#1e293b", "#67e8f9", "#f8fafc", "gradient", "Sweeps its wide sensory head like radar over deep sand channels."),
  fish("fish_sb_lunar_oarfish", "loc_moonlit_breakwater", "Lunar Lighthouse Oarfish", "mystical", 140, 290, "mystic_leviathan", "#38bdf8", "#1e1b4b", "#f43f5e", "#e0f2fe", "runes", "Fabled silver serpent of moonlit swells wearing a flaming scarlet crown!"),

  // =========================================================================
  // 5. STARLIGHT CORAL GROTTO (loc_abyssal_lagoon) — 14 Exclusive Species
  // =========================================================================
  fish("fish_ag_neon_chromis", "loc_abyssal_lagoon", "Cyan Grotto Chromis", "very_common", 7, 14, "minnow", "#06b6d4", "#155e75", "#67e8f9", "#ecfeff", "biolum", "Twinkles like drifting blue stardust beneath cavern coral overhangs."),
  fish("fish_ag_coral_mandarinfish", "loc_abyssal_lagoon", "Psychedelic Mandarin Dragonet", "very_common", 8, 16, "perch", "#3b82f6", "#f97316", "#22d3ee", "#fef3c7", "bands", "Painted naturally with cobalt waves and bright neon tangerine stripes!"),
  fish("fish_ag_glow_cardinal", "loc_abyssal_lagoon", "Aurora Pyjama Cardinal", "very_common", 8, 15, "perch", "#a855f7", "#3b0764", "#fde047", "#faf5ff", "bands", "Shelters among sea anemones sporting glowing polka-dot tails."),
  fish("fish_ag_crown_seahorse", "loc_abyssal_lagoon", "Crystal Reef Seahorse", "common", 11, 22, "seadragon", "#f472b6", "#831843", "#67e8f9", "#fdf2f8", "biolum", "Anchors its curled tail onto glowing purple sea fans."),
  fish("fish_ag_ribbon_eel", "loc_abyssal_lagoon", "Sapphire Cave Ribbon-Eel", "common", 36, 72, "eel", "#2563eb", "#facc15", "#67e8f9", "#eff6ff", "stripes", "Peeks open-mouthed from crystal crevices looking like a living blue streamer."),
  fish("fish_ag_prism_tang", "loc_abyssal_lagoon", "Prism Veil Surgeon-Tang", "common", 16, 32, "flat", "#7c3aed", "#1e1b4b", "#fde047", "#f5f3ff", "gradient", "Shimmery ultraviolet fins reflect every ripple of cave light."),
  fish("fish_ag_lantern_angler", "loc_abyssal_lagoon", "Biolume Fairy Angler", "uncommon", 20, 40, "angler", "#6366f1", "#1e1b4b", "#22d3ee", "#e0e7ff", "biolum", "Dangles a friendly sky-blue glowing lure to light up shadowed reefs."),
  fish("fish_ag_comet_squid", "loc_abyssal_lagoon", "Nebula Firefly Squid", "uncommon", 16, 32, "squid", "#0ea5e9", "#312e81", "#f472b6", "#e0f2fe", "biolum", "Hundreds of tiny bioluminescent photophores sparkle along its tentacles."),
  fish("fish_ag_prism_lionfish", "loc_abyssal_lagoon", "Starlight Coral Lionfish", "uncommon", 24, 46, "puffer", "#e11d48", "#4c0519", "#67e8f9", "#fff1f2", "bands", "Spreads majestic feathery plumes like an underwater firework burst."),
  fish("fish_ag_electric_manta", "loc_abyssal_lagoon", "Aurora Reef Manta", "rare", 72, 145, "ray", "#312e81", "#0f172a", "#22d3ee", "#e0f2fe", "biolum", "Glides through glowing cave arches leaving trails of cyan sparkle."),
  fish("fish_ag_leafy_seadragon", "loc_abyssal_lagoon", "Emerald Crystal Seadragon", "rare", 32, 58, "seadragon", "#10b981", "#064e3b", "#67e8f9", "#ecfdf5", "biolum", "Delicate leaf-shaped appendages disguise it seamlessly beside kelp vines."),
  fish("fish_ag_celestial_coelacanth", "loc_abyssal_lagoon", "Ancient Starlit Coelacanth", "epic", 82, 165, "perch", "#1d4ed8", "#0f172a", "#67e8f9", "#dbeafe", "spots", "Living fossil 400 million years old with silver constellation speckles!"),
  fish("fish_ag_void_nautilus", "loc_abyssal_lagoon", "Chambered Opal Nautilus", "epic", 34, 68, "squid", "#c084fc", "#4c1d95", "#fde047", "#faf5ff", "runes", "Steers through deep grottoes using natural pearl-walled buoyancy chambers."),
  fish("fish_ag_abyssal_leviathan", "loc_abyssal_lagoon", "Cosmic Astraea Leviathan", "mystical", 160, 320, "mystic_leviathan", "#a855f7", "#1e1b4b", "#22d3ee", "#f5f3ff", "runes", "Legendary starry Sovereign of the Grotto — scales mirror the Milky Way!")
];

export const FISHING_FISH_BY_ID = Object.fromEntries(FISHING_FISH.map((f) => [f.id, f]));

export const FISHING_FISH_BY_LOCATION = Object.fromEntries(
  FISHING_LOCATIONS.map((loc) => [loc.id, FISHING_FISH.filter((f) => f.locationId === loc.id)])
);

/** Weighted random roll strictly inside the chosen location (server-authoritative). */
export function rollExclusiveFishForLocation(locationId, rodId, randomFn = Math.random) {
  const pool = FISHING_FISH_BY_LOCATION[locationId];
  if (!pool || pool.length === 0) return null;
  const rod = FISHING_ROD_BY_ID[rodId] || FISHING_RODS[0];
  const luck = Math.max(1, Number(rod?.luckMultiplier) || 1);

  const weighted = pool.map((f) => {
    const r = FISHING_RARITIES[f.rarity] || FISHING_RARITIES.very_common;
    const weight = r.baseWeight * Math.pow(luck, r.luckExponent);
    return { fish: f, weight };
  });

  const total = weighted.reduce((sum, w) => sum + w.weight, 0);
  let target = randomFn() * total;
  let picked = weighted[weighted.length - 1].fish;
  for (const w of weighted) {
    target -= w.weight;
    if (target <= 0) {
      picked = w.fish;
      break;
    }
  }

  const min = picked.minCm;
  const max = picked.maxCm;
  const lengthCm = Math.round((min + randomFn() * (max - min)) * 10) / 10;
  return { fish: picked, lengthCm };
}
