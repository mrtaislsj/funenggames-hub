// Monster Museum: Fossil Restorers -- Curators, Goofy Mismatched Parts & VIP Donors
// Strict printable ASCII only.

export const CURATOR_AVATARS = [
  { id: "diggs", name: "Prof. Diggs", title: "Senior Bonewright", accent: "#f2c15a", coat: "#8c5230", hat: "#c9974c" },
  { id: "amber", name: "Dr. Amber", title: "Quartz Specialist", accent: "#ff7eb6", coat: "#3b5b7a", hat: "#e8b954" },
  { id: "brass", name: "Sir Brass", title: "Clockwork Engineer", accent: "#5ef2ff", coat: "#5a3222", hat: "#d4a24c" },
  { id: "pip", name: "Scout Pip", title: "Field Apprentice", accent: "#6bf29c", coat: "#2f6b47", hat: "#a3683b" },
  { id: "quartz", name: "Lady Quartz", title: "Gem Archivist", accent: "#c58aff", coat: "#4b2c63", hat: "#8ce8ff" },
  { id: "kai", name: "Curator Kai", title: "Shogun Historian", accent: "#ff8c5a", coat: "#782431", hat: "#2b2433" }
];

export const GOOFY_PARTS = [
  {
    id: "rubber_duck_skull",
    name: "Rubber Duck Skull",
    slot: "head",
    sfx: "duck",
    gag: "Quack-osaurus Rex?! Not peer-reviewed!"
  },
  {
    id: "toaster_ribcage",
    name: "Chrome Toaster Ribcage",
    slot: "torso",
    sfx: "toaster",
    gag: "Pops buttered toast every 65 million years!"
  },
  {
    id: "banana_pelvis",
    name: "Giant Banana Pelvis",
    slot: "hip",
    sfx: "boing",
    gag: "High in potassium, terrible for posture!"
  },
  {
    id: "teapot_tail",
    name: "Porcelain Teapot Tail",
    slot: "tail",
    sfx: "whistle",
    gag: "Certified Early Earl Grey era specimen!"
  },
  {
    id: "traffic_cone_horn",
    name: "Traffic Cone Crest",
    slot: "crest",
    sfx: "boing",
    gag: "Caution: Grammar Hazard Ahead!"
  },
  {
    id: "alarm_clock_spine",
    name: "Twin-Bell Clock Spine",
    slot: "back",
    sfx: "bell",
    gag: "Ringing loudly in the wrong tense!"
  },
  {
    id: "rainboot_foot",
    name: "Yellow Rainboot Claw",
    slot: "foot",
    sfx: "splat",
    gag: "Built for Jurassic puddle jumping!"
  },
  {
    id: "umbrella_wing",
    name: "Polka-Dot Umbrella Fin",
    slot: "wing",
    sfx: "boing",
    gag: "Mary Poppins Period fossil discovery!"
  }
];

export const GOOFY_PARTS_BY_ID = Object.fromEntries(GOOFY_PARTS.map((p) => [p.id, p]));

export const VIP_DONORS = [
  {
    id: "aurelia",
    minStreak: 3,
    name: "Lady Aurelia Goldtooth",
    title: "Royal Patron",
    bonusPoints: 150,
    coat: "#8d1f4d",
    accent: "#ffd86b",
    quip: "Magnificent grammar restoration! Accept this grant!"
  },
  {
    id: "clocksworth",
    minStreak: 5,
    name: "Prof. Clocksworth",
    title: "Guild Horologist",
    bonusPoints: 250,
    coat: "#265578",
    accent: "#5ef2ff",
    quip: "Tick-tock! Impeccable tense precision!"
  },
  {
    id: "baroness",
    minStreak: 8,
    name: "Baroness Amber",
    title: "Amber Syndicate",
    bonusPoints: 400,
    coat: "#5b3275",
    accent: "#ff9be0",
    quip: "A flawless specimen! Take my museum patronage!"
  },
  {
    id: "trilobite",
    minStreak: 12,
    name: "Lord Trilobite",
    title: "Grand Benefactor",
    bonusPoints: 600,
    coat: "#1b5944",
    accent: "#ffe680",
    quip: "Legendary Master Curator! Endowing a Grand Wing!"
  }
];

export function pickVipDonorForStreak(streak) {
  if (streak === 3) return VIP_DONORS[0];
  if (streak === 5) return VIP_DONORS[1];
  if (streak === 8) return VIP_DONORS[2];
  if (streak >= 12 && streak % 4 === 0) return VIP_DONORS[3];
  return null;
}

export function pickGoofyPart(missIndex = 0, seedOffset = 0) {
  const idx = Math.abs(missIndex + seedOffset) % GOOFY_PARTS.length;
  return GOOFY_PARTS[idx];
}

export const FIELD_EVENTS = {
  amber_surge: {
    id: "amber_surge",
    title: "GOLDEN AMBER SURGE!",
    shortTag: "AMBER SURGE +150",
    bonusPoints: 150,
    accent: "#ffd257",
    winText: "AMBER SURGE HARVESTED! +150 PTS!",
    failText: "AMBER SURGE SLIPPED AWAY!",
    bannerPrompt: "Rare amber crystal overhead -- restore right for +150 PTS!"
  },
  fossil_bandit: {
    id: "fossil_bandit",
    title: "RIVAL BANDIT: BARON VON BONE!",
    shortTag: "STOP THE BANDIT +120",
    bonusPoints: 120,
    accent: "#ff6b81",
    winText: "BANDIT FOILED! BARON BLASTED OFF! +120 PTS!",
    failText: "THE BANDIT LAUGHS & GLUES A GOOFY PART!",
    bannerPrompt: "Baron Von Bone is sneaking in! Answer right to blast him away!"
  },
  critic_visit: {
    id: "critic_visit",
    title: "ROYAL CRITIC INSPECTION!",
    shortTag: "CRITIC VISIT +150",
    bonusPoints: 150,
    accent: "#c58aff",
    winText: "5-STAR MUSEUM REVIEW! +150 PTS!",
    failText: "CRITIC: '...BOLD MODERN ART?!'",
    bannerPrompt: "The Royal Critic is watching! Impress them for a 5-Star Bonus!"
  }
};

const EVENT_SCHEDULE = {
  4: "amber_surge",
  6: "fossil_bandit",
  9: "critic_visit",
  11: "amber_surge",
  14: "fossil_bandit",
  16: "critic_visit",
  18: "amber_surge",
  21: "fossil_bandit",
  24: "amber_surge",
  25: "critic_visit"
};

export function getFieldEventForQuestion(questionId) {
  const key = EVENT_SCHEDULE[Number(questionId)];
  return key ? FIELD_EVENTS[key] : null;
}

export const VISITOR_QUIPS = {
  gold: ["WHOA!!", "SO SHINY!", "PURE GOLD!", "GENIUS!", "AMAZING!"],
  fever: ["FEVER TIME!", "UNSTOPPABLE!", "LEGENDARY!", "ENCORE!!"],
  goofy: ["QUACK?!", "HAHAHA!", "IS THAT TOAST?!", "SELFIE TIME!", "WHAT IS THAT?!"],
  bandit_win: ["GOTCHA!", "NICE SHOT!", "BYE BARON!", "HERO CURATOR!"],
  bandit_fail: ["OH NO!!", "SNEAKY!", "HE GOT AWAY!"],
  critic_win: ["5 STARS!", "BRAVO!", "MASTERPIECE!"],
  critic_fail: ["MODERN ART?", "BOLD CHOICE!", "HMMM..."]
};

export function pickVisitorQuip(kind = "gold", seed = 0) {
  const list = VISITOR_QUIPS[kind] || VISITOR_QUIPS.gold;
  return list[Math.abs(seed) % list.length];
}
