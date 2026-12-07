// 6 Scenic Wildlife Biomes & 6-Stage Easy-to-Hard Expedition Route Configuration
const RARITY_TIERS = {
  1: { id: 1, name: "VERY COMMON",     short: "V. COMMON", weight: 34.0, multiplier: 1.0,  color: "#94a3b8", bg: "#475569" },
  2: { id: 2, name: "COMMON",          short: "COMMON",    weight: 27.0, multiplier: 1.25, color: "#4ade80", bg: "#16a34a" },
  3: { id: 3, name: "UNCOMMON",        short: "UNCOMMON",  weight: 18.0, multiplier: 1.6,  color: "#38bdf8", bg: "#0284c7" },
  4: { id: 4, name: "RARE",            short: "RARE",      weight: 11.0, multiplier: 2.1,  color: "#c084fc", bg: "#9333ea" },
  5: { id: 5, name: "LEGENDARY",       short: "LEGENDARY", weight: 6.2,  multiplier: 3.0,  color: "#fbbf24", bg: "#d97706" },
  6: { id: 6, name: "MYTHICAL",        short: "MYTHICAL",  weight: 3.0,  multiplier: 4.0,  color: "#f472b6", bg: "#db2777" },
  7: { id: 7, name: "COSMIC MYTHICAL", short: "COSMIC",    weight: 0.8,  multiplier: 6.0,  color: "#ff85b3", bg: "#ec4899" }
};

const BIOME_CONFIG = {
  forest: {
    id: "forest",
    zoneNo: 1,
    name: "VIRIDIAN SUNLIT MEADOW",
    shortName: "MEADOW",
    subtitle: "Lush sunlit clearings & moss-covered boulders",
    accent: "#4ade80",
    glow: "rgba(74, 222, 128, 0.35)",
    bgFile: "assets/bg-forest.jpg",
    weather: "sunbeams",
    groundY: 356,
    coverType: "bush",
    musicKey: "forest",
    spotRange: [1, 4],
    lureLabel: "STANDARD LURE • ROOKIE TRAIL",
    tierBias: { 1: 1.4, 2: 1.3, 3: 0.9, 4: 0.5, 5: 0.25, 6: 0.3, 7: 0.1 }
  },
  river: {
    id: "river",
    zoneNo: 2,
    name: "CERULEAN MISTY RIVERBANK",
    shortName: "RIVER",
    subtitle: "Stepping stones beneath cascading willow waterfalls",
    accent: "#38bdf8",
    glow: "rgba(56, 189, 248, 0.35)",
    bgFile: "assets/bg-river.jpg",
    weather: "mist",
    groundY: 364,
    coverType: "ripples",
    musicKey: "river",
    spotRange: [5, 8],
    lureLabel: "RIVER LURE • FLOWING RAPIDS",
    tierBias: { 1: 1.15, 2: 1.25, 3: 1.15, 4: 0.85, 5: 0.55, 6: 0.4, 7: 0.15 }
  },
  volcano: {
    id: "volcano",
    zoneNo: 3,
    name: "CINNABAR EMBER CALDERA",
    shortName: "CALDERA",
    subtitle: "Obsidian ledges encircled by glowing magma streams",
    accent: "#fb923c",
    glow: "rgba(251, 146, 60, 0.38)",
    bgFile: "assets/bg-volcano.jpg",
    weather: "embers",
    groundY: 362,
    coverType: "lava",
    musicKey: "volcano",
    spotRange: [9, 12],
    lureLabel: "SUPER LURE • EMBER RIDGE",
    tierBias: { 1: 0.7, 2: 1.0, 3: 1.35, 4: 1.35, 5: 1.0, 6: 0.85, 7: 0.25 }
  },
  glacier: {
    id: "glacier",
    zoneNo: 4,
    name: "SNOWPOINT CRYSTAL GLACIER",
    shortName: "GLACIER",
    subtitle: "Frosted sanctuary ledge & shimmering diamond crystals",
    accent: "#67e8f9",
    glow: "rgba(103, 232, 249, 0.38)",
    bgFile: "assets/bg-glacier.jpg",
    weather: "snow",
    groundY: 382,
    coverType: "frost",
    musicKey: "glacier",
    spotRange: [13, 16],
    lureLabel: "FROST LURE • CRYSTAL PASS",
    tierBias: { 1: 0.5, 2: 0.9, 3: 1.4, 4: 1.65, 5: 1.5, 6: 1.1, 7: 0.4 }
  },
  ruins: {
    id: "ruins",
    zoneNo: 5,
    name: "MT. PYRE TWILIGHT RUINS",
    shortName: "RUINS",
    subtitle: "Ancient carved stone altar bathed in violet dusk",
    accent: "#c084fc",
    glow: "rgba(192, 132, 252, 0.4)",
    bgFile: "assets/bg-ruins.jpg",
    weather: "wisps",
    groundY: 342,
    coverType: "shadow",
    musicKey: "ruins",
    spotRange: [17, 20],
    lureLabel: "★ RARE LURE • ANCIENT SANCTUM",
    tierBias: { 1: 0.2, 2: 0.5, 3: 1.2, 4: 2.2, 5: 2.4, 6: 2.2, 7: 0.8 }
  },
  summit: {
    id: "summit",
    zoneNo: 6,
    name: "STARLIGHT AURORA SUMMIT",
    shortName: "SUMMIT",
    subtitle: "Celestial mountain crest beneath dancing northern lights",
    accent: "#f472b6",
    glow: "rgba(244, 114, 182, 0.45)",
    bgFile: "assets/bg-summit.jpg",
    weather: "aurora",
    groundY: 360,
    coverType: "starlight",
    musicKey: "summit",
    spotRange: [21, 25],
    lureLabel: "★★ LEGENDARY LURE • AURORA PEAK",
    tierBias: { 1: 0.08, 2: 0.2, 3: 0.6, 4: 1.8, 5: 3.6, 6: 3.8, 7: 2.4 }
  }
};

const BIOME_ORDER = ["forest", "river", "volcano", "glacier", "ruins", "summit"];

const TYPE_COLORS = {
  Normal:   "#a8a29e",
  Fire:     "#f97316",
  Water:    "#38bdf8",
  Grass:    "#4ade80",
  Electric: "#facc15",
  Ice:      "#67e8f9",
  Fighting: "#ef4444",
  Poison:   "#a855f7",
  Ground:   "#d97706",
  Flying:   "#93c5fd",
  Psychic:  "#ec4899",
  Bug:      "#84cc16",
  Rock:     "#b45309",
  Ghost:    "#7c3aed",
  Dragon:   "#6366f1",
  Dark:     "#475569",
  Steel:    "#94a3b8",
  Fairy:    "#f9a8d4",
  Cosmic:   "#ff6b9d",
  Star:     "#fde047"
};

const QUESTION_WORD_GUIDE = [
  { word: "Who",      asks: "Person / People",       clue: "my sister, Tim, grandma, uncle",          example: "Who is that girl? — She is my sister, May." },
  { word: "What",     asks: "Thing / Colour / Action", clue: "name, yellow, drawing pictures",        example: "What colour is the banana? — It is yellow." },
  { word: "Where",    asks: "Place / Position",      clue: "under the chair, in Sha Tin, supermarket", example: "Where do you live? — I live in Sha Tin." },
  { word: "When",     asks: "Time / Day / Month",    clue: "in December, on Mondays, in May",         example: "When is Christmas? — It is in December." },
  { word: "Why",      asks: "Reason",                clue: "Always matches 'Because...'",             example: "Why are you sad? — Because I lost my pencil." },
  { word: "How",      asks: "Way / Feeling",         clue: "on foot, by bus, I am fine",              example: "How do you go to school? — On foot." },
  { word: "How old",  asks: "Age",                   clue: "eight years old, two years old",          example: "How old are you? — I am eight years old." },
  { word: "How many", asks: "Number (plural noun)",  clue: "five pencils, six birds, three packets",  example: "How many birds are there? — Six birds." },
  { word: "Which",    asks: "Choice (A or B)",       clue: "apples or oranges, milk or tea",          example: "Which do you like, apples or oranges?" },
  { word: "Whose",    asks: "Owner (NOT Who's!)",    clue: "Tom's ruler, my brother's, It's mine!",   example: "Whose cap is it? — It's mine!" }
];
