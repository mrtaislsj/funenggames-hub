/**
 * Shared Class Pet (Tamagotchi) Catalog
 * -------------------------------------
 * Each class (3A, 4A) raises a shared Class Pet together!
 * - Water, gentle patting, and bubble baths are FREE (0 coins).
 * - Feeds and toys are reasonably priced (6 – 40 coins).
 * - Pet evolves across 4 adorable 32-bit stages as the class earns Care XP.
 */

export const CLASS_PET_CONFIG = {
  decayPerHour: {
    hunger: 3.4,
    thirst: 4.2,
    happiness: 2.8,
    cleanliness: 2.2
  },
  freeActionCooldownMs: 12_000, // 12s personal cooldown on free water/pat/bath to avoid spam
  assetVersion: 1
};

export const CLASS_PET_DEFAULTS = {
  "3A": { className: "3A", petName: "Mochi", speciesTitle: "Class 3A Starlight Pup" },
  "4A": { className: "4A", petName: "Yuzu", speciesTitle: "Class 4A Cloud Kitsune" }
};

export const CLASS_PET_STAGES = [
  {
    stage: 1,
    id: "egg",
    title: "Starlight Egg",
    minLevel: 1,
    idleSprite: "/hub/assets/pet/pet_egg.png?v=1",
    happySprite: "/hub/assets/pet/pet_egg.png?v=1",
    desc: "A warm speckled egg wiggling with excitement! Keep it cozy and hydrated to hatch!"
  },
  {
    stage: 2,
    id: "baby",
    title: "Baby Sproutling",
    minLevel: 3,
    idleSprite: "/hub/assets/pet/pet_baby.png?v=1",
    happySprite: "/hub/assets/pet/pet_baby_happy.png?v=1",
    desc: "Freshly hatched chibi fluffball with rosy cheeks and a tiny leaf sprout!"
  },
  {
    stage: 3,
    id: "junior",
    title: "Fluffy Companion",
    minLevel: 7,
    idleSprite: "/hub/assets/pet/pet_junior.png?v=1",
    happySprite: "/hub/assets/pet/pet_junior_happy.png?v=1",
    desc: "Playful scarf-wearing class mascot who loves biscuits, toys, and reading streaks!"
  },
  {
    stage: 4,
    id: "guardian",
    title: "Radiant Class Guardian",
    minLevel: 14,
    idleSprite: "/hub/assets/pet/pet_guardian.png?v=1",
    happySprite: "/hub/assets/pet/pet_guardian_happy.png?v=1",
    desc: "Golden-crowned celestial guardian raised by the entire class's teamwork!"
  }
];

export const CLASS_PET_ITEMS = [
  // Drinks (Water is FREE!)
  {
    id: "pet_water",
    category: "drink",
    name: "Fresh Spring Water",
    price: 0,
    isFree: true,
    effects: { thirst: 34, happiness: 5, cleanliness: 2 },
    xp: 6,
    sfx: "drink",
    particle: "droplet",
    image: "/hub/assets/pet/pet_water.png?v=1",
    desc: "Cool, crystal-clear water! Always 100% FREE so your class pet stays hydrated."
  },
  {
    id: "pet_milk",
    category: "drink",
    name: "Warm Strawberry Milk",
    price: 8,
    isFree: false,
    effects: { thirst: 45, hunger: 12, happiness: 14 },
    xp: 12,
    sfx: "drink",
    particle: "heart",
    image: "/hub/assets/pet/pet_milk.png?v=1",
    desc: "Sweet pastel strawberry milk topped with creamy foam."
  },

  // Feeds (Reasonably priced 6 – 35 coins)
  {
    id: "pet_kibble",
    category: "food",
    name: "Crunchy Star Kibble",
    price: 6,
    isFree: false,
    effects: { hunger: 25, happiness: 6 },
    xp: 8,
    sfx: "eat",
    particle: "crumb",
    image: "/hub/assets/pet/pet_kibble.png?v=1",
    desc: "Wholesome star-shaped biscuits for everyday snacking."
  },
  {
    id: "pet_biscuit",
    category: "food",
    name: "Honey Paw Biscuit",
    price: 12,
    isFree: false,
    effects: { hunger: 36, happiness: 14 },
    xp: 14,
    sfx: "eat",
    particle: "crumb",
    image: "/hub/assets/pet/pet_biscuit.png?v=1",
    desc: "Golden baked paw-print cookie drizzled with sweet clover honey."
  },
  {
    id: "pet_fishcake",
    category: "food",
    name: "Warm HK Fishball Skewer",
    price: 18,
    isFree: false,
    effects: { hunger: 48, happiness: 18 },
    xp: 20,
    sfx: "eat",
    particle: "sparkle",
    image: "/hub/assets/pet/pet_fishcake.png?v=1",
    desc: "Pet-safe bouncy steamed fishballs — a Hong Kong classroom favorite!"
  },
  {
    id: "pet_bento",
    category: "food",
    name: "Deluxe Smiling Bento",
    price: 26,
    isFree: false,
    effects: { hunger: 66, thirst: 10, happiness: 24 },
    xp: 28,
    sfx: "eat",
    particle: "sparkle",
    image: "/hub/assets/pet/pet_bento.png?v=1",
    desc: "Hearty lunchbox with rice balls, tamago egg, and broccoli trees."
  },
  {
    id: "pet_cake",
    category: "food",
    name: "Rainbow Berry Shortcake",
    price: 35,
    isFree: false,
    effects: { hunger: 82, happiness: 36 },
    xp: 40,
    sfx: "eat",
    particle: "heart",
    image: "/hub/assets/pet/pet_cake.png?v=1",
    desc: "Fluffy celebration slice crowned with a glossy red strawberry!"
  },

  // Toys & Free Care (Free Pat + Free Bath + Toys 10 – 40 coins)
  {
    id: "pet_pat",
    category: "toy",
    name: "Gentle Head Pat",
    price: 0,
    isFree: true,
    effects: { happiness: 14 },
    xp: 5,
    sfx: "pet",
    particle: "heart",
    image: "/hub/assets/pet/pet_pat.png?v=1",
    desc: "Give your class pet a warm cuddle and ear scratch — always FREE!"
  },
  {
    id: "pet_bath",
    category: "toy",
    name: "Warm Bubble Bath",
    price: 0,
    isFree: true,
    effects: { cleanliness: 38, happiness: 8 },
    xp: 6,
    sfx: "bath",
    particle: "bubble",
    image: "/hub/assets/pet/pet_bath.png?v=1",
    desc: "Sparkling soapy scrub to keep fluffy fur squeaky clean — always FREE!"
  },
  {
    id: "pet_ball",
    category: "toy",
    name: "Bouncy Squeaky Ball",
    price: 10,
    isFree: false,
    effects: { happiness: 28, hunger: -4 },
    xp: 13,
    sfx: "play",
    particle: "sparkle",
    image: "/hub/assets/pet/pet_ball.png?v=1",
    desc: "Bright striped rubber ball that squeaks on every bounce!"
  },
  {
    id: "pet_yarn",
    category: "toy",
    name: "Rainbow Yarn Roller",
    price: 16,
    isFree: false,
    effects: { happiness: 38, hunger: -5 },
    xp: 19,
    sfx: "play",
    particle: "sparkle",
    image: "/hub/assets/pet/pet_yarn.png?v=1",
    desc: "Soft pastel rainbow yarn ball for endless tumbling chase games."
  },
  {
    id: "pet_bubbles",
    category: "toy",
    name: "Magic Bubble Wand",
    price: 22,
    isFree: false,
    effects: { happiness: 48, cleanliness: 18 },
    xp: 24,
    sfx: "bath",
    particle: "bubble",
    image: "/hub/assets/pet/pet_bubbles.png?v=1",
    desc: "Fills the classroom corner with giant shimmering rainbow soap bubbles!"
  },
  {
    id: "pet_plush",
    category: "toy",
    name: "Cuddly Duckling Plush",
    price: 30,
    isFree: false,
    effects: { happiness: 64, cleanliness: 8 },
    xp: 32,
    sfx: "play",
    particle: "heart",
    image: "/hub/assets/pet/pet_plush.png?v=1",
    desc: "Ultra-soft yellow duckling pillow friend for cozy afternoon naps."
  },
  {
    id: "pet_musicbox",
    category: "toy",
    name: "Starlight Lullaby Music Box",
    price: 40,
    isFree: false,
    effects: { happiness: 82, cleanliness: 24 },
    xp: 45,
    sfx: "music",
    particle: "note",
    image: "/hub/assets/pet/pet_musicbox.png?v=1",
    desc: "Wind-up golden star music box playing soothing twinkling melodies!"
  }
];

export const CLASS_PET_ITEM_BY_ID = Object.fromEntries(CLASS_PET_ITEMS.map((i) => [i.id, i]));

export function computePetLevelFromXp(xp) {
  const safeXp = Math.max(0, Math.floor(Number(xp) || 0));
  // Smooth curve: Lv 1=0, Lv 2=45, Lv 3=105 (hatches!), Lv 7=480 (junior!), Lv 14=1600 (guardian!)
  let level = 1;
  let needed = 45;
  let remaining = safeXp;
  while (remaining >= needed && level < 99) {
    remaining -= needed;
    level += 1;
    needed = Math.round(45 + (level - 1) * 20);
  }
  return {
    level,
    xpIntoLevel: remaining,
    xpForNextLevel: needed,
    progressPct: Math.min(100, Math.round((remaining / Math.max(1, needed)) * 100))
  };
}

export function getPetStageForLevel(level) {
  let chosen = CLASS_PET_STAGES[0];
  for (const s of CLASS_PET_STAGES) {
    if (level >= s.minLevel) chosen = s;
  }
  return chosen;
}

export function normalizePetClassKey(rawClass) {
  const clean = String(rawClass || "").trim().toUpperCase();
  if (clean.startsWith("3")) return "3A";
  return "4A";
}
