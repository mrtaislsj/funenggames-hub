/**
 * Interactive Class Pet Sanctuary Catalog (funenggames.uk)
 * --------------------------------------------------------
 * Shared living classroom mascot for Class 3A and Class 4A:
 * - 5 Evolution Stages (Mystery Egg -> Baby Blob -> Sprout Knight -> Robo-Dragon -> Cosmic Phoenix)
 * - 3 Live Meters (Hunger, Happiness, Energy) decaying ~2 pts/hour
 * - Tamagotchi Pantry (Free Water/Pat + Siu Mai, Bubble Tea, Rubber Chicken, Golden Grammar Apple)
 * - Class Piggy Bank Collaborative Unlocks (4 Habitats + 4 Costumes)
 * - Weekly Best Carer Competition (1 Coin = 1 Care Point, +20 Coins every Monday HKT)
 * - Grade-calibrated curriculum speech bubbles & 2x Daily Quest nudges
 */

export const CLASS_PET_CONFIG = {
  decayPerHour: {
    hunger: 2.0,
    happiness: 2.0,
    energy: 2.0
  },
  weeklyWinnerBonusCoins: 20,
  freeActionCooldownMs: 12_000,
  assetVersion: 4
};

export const ALL_SCHOOL_CLASSES = ["3A", "3B", "3C", "3D", "4A", "4B", "4C"];

export const CLASS_PET_DEFAULTS = {
  "3A": { className: "3A", petName: "Mochi", speciesTitle: "Class 3A Sanctuary Mascot" },
  "3B": { className: "3B", petName: "Matcha", speciesTitle: "Class 3B Sanctuary Mascot" },
  "3C": { className: "3C", petName: "Taro", speciesTitle: "Class 3C Sanctuary Mascot" },
  "3D": { className: "3D", petName: "Boba", speciesTitle: "Class 3D Sanctuary Mascot" },
  "4A": { className: "4A", petName: "Yuzu", speciesTitle: "Class 4A Sanctuary Mascot" },
  "4B": { className: "4B", petName: "Mango", speciesTitle: "Class 4B Sanctuary Mascot" },
  "4C": { className: "4C", petName: "Lychee", speciesTitle: "Class 4C Sanctuary Mascot" }
};

export const SECRET_PET_STAGE_SPRITE = "/hub/assets/pet/stage_secret.png?v=4";

export const CLASS_PET_STAGES = [
  {
    stage: 1,
    id: "egg",
    title: "Mystery Egg",
    minXp: 0,
    idleSprite: "/hub/assets/pet/stage1_egg.png?v=4",
    happySprite: "/hub/assets/pet/stage1_egg_happy.png?v=4",
    spriteSheet: "/hub/assets/pet/stage1_egg_sheet.png?v=4",
    desc: "Wobbles when tapped! Feed and care together to hatch your class mascot."
  },
  {
    stage: 2,
    id: "blob",
    title: "Baby Blob",
    minXp: 150,
    idleSprite: "/hub/assets/pet/stage2_blob.png?v=4",
    happySprite: "/hub/assets/pet/stage2_blob_happy.png?v=4",
    spriteSheet: "/hub/assets/pet/stage2_blob_sheet.png?v=4",
    desc: "Bouncy starter creature with sparkling crystal eyes and rosy cheeks!"
  },
  {
    stage: 3,
    id: "sprout_knight",
    title: "Sprout Knight",
    minXp: 450,
    idleSprite: "/hub/assets/pet/stage3_sprout_knight.png?v=4",
    happySprite: "/hub/assets/pet/stage3_sprout_knight_happy.png?v=4",
    spriteSheet: "/hub/assets/pet/stage3_sprout_knight_sheet.png?v=4",
    desc: "Wears an emerald knight helmet and waves a trusty golden pencil sword!"
  },
  {
    stage: 4,
    id: "robo_dragon",
    title: "Robo-Dragon",
    minXp: 1000,
    idleSprite: "/hub/assets/pet/stage4_robo_dragon.png?v=4",
    happySprite: "/hub/assets/pet/stage4_robo_dragon_happy.png?v=4",
    spriteSheet: "/hub/assets/pet/stage4_robo_dragon_sheet.png?v=4",
    desc: "Cybernetic mini-wyvern powered by glowing cyan grammar boosters!"
  },
  {
    stage: 5,
    id: "cosmic_phoenix",
    title: "Cosmic Phoenix",
    minXp: 2000,
    idleSprite: "/hub/assets/pet/stage5_cosmic_phoenix.png?v=4",
    happySprite: "/hub/assets/pet/stage5_cosmic_phoenix_happy.png?v=4",
    spriteSheet: "/hub/assets/pet/stage5_cosmic_phoenix_sheet.png?v=4",
    desc: "Radiant endgame guardian surrounded by floating starlight!"
  }
];

export const CLASS_PET_ITEMS = [
  {
    id: "pet_water",
    category: "free",
    name: "Fresh Spring Water",
    price: 0,
    isFree: true,
    effects: { energy: 12, happiness: 5 },
    xp: 2,
    sfx: "water",
    animMode: "drink",
    particle: "droplet",
    image: "/hub/assets/pet/pet_water.png?v=4",
    desc: "Cool crystal water — always 100% FREE so your class pet stays refreshed!"
  },
  {
    id: "pet_pat",
    category: "free",
    name: "Gentle Head Pat",
    price: 0,
    isFree: true,
    effects: { happiness: 10 },
    xp: 2,
    sfx: "pet",
    animMode: "pet",
    particle: "heart",
    image: "/hub/assets/pet/pet_pat.png?v=4",
    desc: "Give your class pet a warm pat on the head — always FREE!"
  },
  {
    id: "siu_mai",
    category: "pantry",
    name: "Siu Mai on a Stick",
    price: 15,
    isFree: false,
    effects: { hunger: 15 },
    xp: 5,
    sfx: "eat",
    animMode: "eat",
    particle: "crumb",
    image: "/hub/assets/pet/item_siu_mai.png?v=4",
    desc: "+15 Hunger, +5 Pet XP · Classic Hong Kong street-snack skewer!"
  },
  {
    id: "bubble_tea",
    category: "pantry",
    name: "Bubble Tea Turbo Boost",
    price: 35,
    isFree: false,
    effects: { energy: 25 },
    xp: 12,
    sfx: "boba",
    animMode: "drink",
    particle: "boba",
    image: "/hub/assets/pet/item_bubble_tea.png?v=4",
    desc: "+25 Energy, +12 Pet XP · Creamy milk tea with turbo tapioca pearls!"
  },
  {
    id: "rubber_chicken",
    category: "pantry",
    name: "Screaming Rubber Chicken",
    price: 50,
    isFree: false,
    effects: { happiness: 30 },
    xp: 18,
    sfx: "play",
    animMode: "play",
    particle: "note",
    image: "/hub/assets/pet/item_rubber_chicken.png?v=4",
    desc: "+30 Happiness, +18 Pet XP · Hilarious honking comedy toy!"
  },
  {
    id: "golden_apple",
    category: "pantry",
    name: "Golden Grammar Apple",
    price: 120,
    isFree: false,
    maxAll: true,
    effects: { hunger: 100, happiness: 100, energy: 100 },
    xp: 60,
    sfx: "goldenApple",
    animMode: "eat",
    particle: "gold",
    image: "/hub/assets/pet/item_golden_apple.png?v=4",
    desc: "Maxes all 3 meters (100%) + 60 Pet XP · Enchanted golden harvest!"
  }
];

export const CLASS_PET_HABITATS = [
  {
    id: "box_fort",
    name: "Cardboard Box Fort",
    cost: 0,
    isStarter: true,
    image: "/hub/assets/pet/hab_box_fort.png?v=4",
    soggyImage: "/hub/assets/pet/hab_box_fort_soggy.png?v=4",
    desc: "Starter cardboard castle (gets soggy if meters drop below 40%!)."
  },
  {
    id: "shark_tank",
    name: "Deep-Sea Shark Tank",
    cost: 600,
    isStarter: false,
    image: "/hub/assets/pet/hab_shark_tank.png?v=4",
    desc: "Underwater glass oceanarium with swimming clownfish & cruising sharks!"
  },
  {
    id: "ufo_station",
    name: "UFO Space Station",
    cost: 1800,
    isStarter: false,
    image: "/hub/assets/pet/hab_ufo_station.png?v=4",
    desc: "Zero-gravity orbital bridge with glowing Earth & patrolling mini UFOs!"
  },
  {
    id: "hk_disneyland",
    name: "Hong Kong Disneyland Castle",
    cost: 4000,
    isStarter: false,
    image: "/hub/assets/pet/hab_hk_disneyland.png?v=4",
    desc: "Magical twilight castle spires with searchlights & live fireworks!"
  }
];

export const CLASS_PET_COSTUMES = [
  {
    id: "none",
    name: "No Costume",
    cost: 0,
    isStarter: true,
    image: "",
    previewImage: "/hub/assets/pet/costume_none.png?v=4",
    desc: "Natural 32-bit mascot look."
  },
  {
    id: "pixel_sunglasses",
    name: "Pixel Sunglasses",
    cost: 250,
    isStarter: false,
    image: "/hub/assets/pet/costume_pixel_sunglasses.png?v=4",
    desc: "Glossy obsidian-and-gold deal-with-it aviator shades!"
  },
  {
    id: "minibus_sign",
    name: "HK Red Minibus Sign",
    cost: 500,
    isStarter: false,
    image: "/hub/assets/pet/costume_minibus_sign.png?v=4",
    badgeText: "SHEK LEI 終點站",
    desc: 'Pet holds an iconic "SHEK LEI 終點站" red minibus destination sign!'
  },
  {
    id: "rocket_jetpack",
    name: "Rocket Jetpack",
    cost: 1200,
    isStarter: false,
    hovers: true,
    image: "/hub/assets/pet/costume_rocket_jetpack.png?v=4",
    desc: "Pet hovers above the stage with twin Mach-diamond plasma flames!"
  },
  {
    id: "rayquaza_wings",
    name: "Shiny Rayquaza Wings",
    cost: 2500,
    isStarter: false,
    hasAura: true,
    image: "/hub/assets/pet/costume_rayquaza_wings.png?v=4",
    desc: "Articulated obsidian-and-gold dragon wings with a glowing emerald aura!"
  }
];

export const CLASS_PET_ITEM_BY_ID = Object.fromEntries(CLASS_PET_ITEMS.map((item) => [item.id, item]));
export const CLASS_PET_HABITAT_BY_ID = Object.fromEntries(CLASS_PET_HABITATS.map((h) => [h.id, h]));
export const CLASS_PET_COSTUME_BY_ID = Object.fromEntries(CLASS_PET_COSTUMES.map((c) => [c.id, c]));

const P3_CURRICULUM = {
  dailyQuests: [
    { game: "3au6andorbut", label: "Conjunction Quest (and / or / but)", line: "2x Daily Quest Nudge: Practise 'and / or / but' in Conjunction Quest!" },
    { game: "3au5days", label: "Ordinal Dungeon (Days & Dates)", line: "2x Daily Quest Nudge: Master 1st, 2nd, 3rd in Ordinal Dungeon today!" },
    { game: "3aexam1proofreading", label: "P3 Proofreading Trial", line: "2x Daily Quest Nudge: Spot grammar mistakes in P3 Proofreading Trial!" }
  ],
  tips: [
    "P3 Word Tip: Use 'but' to show a contrast — e.g. 'It is sunny, but it is windy.'",
    "P3 Time Tip: Use 'at' for clock time ('at 7:30') and 'on' for days ('on Monday')!",
    "P3 Weather Idiom: 'Under the weather' means feeling a little bit sick!",
    "P3 Connective Tip: Use 'or' in negative sentences — 'I don't like frogs or snakes.'"
  ]
};

const P4_CURRICULUM = {
  dailyQuests: [
    { game: "4aexam2tenses", label: "P4 Tenses Revision", line: "2x Daily Quest Nudge: Double-check your verb tenses on 4aexam2tenses today!" },
    { game: "4au2comparatives", label: "Comparatives & Superlatives", line: "2x Daily Quest Nudge: Compare like a pro in 4au2comparatives!" },
    { game: "cross-exam-chronicles", label: "Cross-Exam Chronicles", line: "2x Daily Quest Nudge: Find reading clues in Cross-Exam Chronicles!" }
  ],
  tips: [
    "P4 Grammar Tip: Never say 'more bigger' — short adjectives use '-er' ('bigger')!",
    "P4 Tense Tip: Use Simple Past after 'yesterday' or 'last week' ('went', 'saw').",
    "P4 Idiom of the Day: 'A piece of cake' means a task is super easy!",
    "P4 Proofreading Tip: Always check subject-verb agreement — 'She goes', 'They go'!"
  ]
};

export const CLASS_PET_CURRICULUM = {
  "3A": P3_CURRICULUM,
  "3B": P3_CURRICULUM,
  "3C": P3_CURRICULUM,
  "3D": P3_CURRICULUM,
  "4A": P4_CURRICULUM,
  "4B": P4_CURRICULUM,
  "4C": P4_CURRICULUM
};

export function normalizePetClassKey(rawClass) {
  const clean = String(rawClass || "").trim().toUpperCase();
  if (CLASS_PET_DEFAULTS[clean]) return clean;
  if (clean.startsWith("3")) return "3A";
  return "4A";
}

export function getRivalClassKey(className) {
  const norm = normalizePetClassKey(className);
  const rivals = {
    "3A": "3B",
    "3B": "3C",
    "3C": "3D",
    "3D": "3A",
    "4A": "4B",
    "4B": "4C",
    "4C": "4A"
  };
  return rivals[norm] || "4A";
}

export function getPetStageForXp(totalXp) {
  const xp = Math.max(0, Math.floor(Number(totalXp) || 0));
  let active = CLASS_PET_STAGES[0];
  let next = null;
  for (let i = 0; i < CLASS_PET_STAGES.length; i += 1) {
    if (xp >= CLASS_PET_STAGES[i].minXp) {
      active = CLASS_PET_STAGES[i];
      next = CLASS_PET_STAGES[i + 1] || null;
    }
  }
  const span = next ? Math.max(1, next.minXp - active.minXp) : 1;
  const intoStage = next ? Math.max(0, xp - active.minXp) : 1;
  const progressPct = next ? Math.min(100, Math.round((intoStage / span) * 100)) : 100;
  return {
    ...active,
    xp,
    nextStage: next,
    xpIntoStage: next ? intoStage : xp,
    xpForNextStage: next ? span : xp,
    xpRemaining: next ? Math.max(0, next.minXp - xp) : 0,
    progressPct
  };
}

/**
 * Returns ISO week string in Hong Kong Time (UTC+8), e.g. '2026-W50'.
 * Monday 00:00 HKT begins a new ISO week cleanly without cron jobs.
 */
export function getHktIsoWeekKey(nowMs = Date.now()) {
  const hkt = new Date(nowMs + 8 * 3_600_000);
  const year = hkt.getUTCFullYear();
  const month = hkt.getUTCMonth();
  const day = hkt.getUTCDate();
  const tmp = new Date(Date.UTC(year, month, day));
  const dayNum = tmp.getUTCDay() || 7;
  tmp.setUTCDate(tmp.getUTCDate() + 4 - dayNum);
  const isoYear = tmp.getUTCFullYear();
  const yearStart = new Date(Date.UTC(isoYear, 0, 1));
  const weekNo = Math.ceil((((tmp - yearStart) / 86_400_000) + 1) / 7);
  return `${isoYear}-W${String(weekNo).padStart(2, "0")}`;
}
