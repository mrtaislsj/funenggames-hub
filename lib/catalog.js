export const GAMES_CATALOG = [
  // Exam Revision
  {
    folder: "p3exam2qwords",
    title: "P3 Exam 2 Q-Words",
    desc: "PokéSnap DX wildlife question words expedition",
    tag: "3A",
    track: "Exam Revision"
  },
  {
    folder: "3aexam1proofreading",
    title: "3A Exam 1 Proofreading",
    desc: "Old School RuneScape proofreading quest",
    tag: "3A",
    track: "Exam Revision"
  },
  {
    folder: "4aexam1proofreading",
    title: "4A Exam 1 Proofreading",
    desc: "Old School RuneScape exam 1 proofreading",
    tag: "4A",
    track: "Exam Revision"
  },
  {
    folder: "4aexam2proofreading",
    title: "4A Exam 2 Proofreading",
    desc: "Trials of Gielinor boss proofreading gauntlet",
    tag: "4A",
    track: "Exam Revision"
  },
  {
    folder: "p4exam2qwords",
    title: "P4 Exam 2 Q-Words",
    desc: "Detective Noir '49 interrogation challenge",
    tag: "4A",
    track: "Exam Revision"
  },
  {
    folder: "4aexam2tenses",
    title: "4A Exam 2 Tenses",
    desc: "Pokémon Emerald Hoenn League championship",
    tag: "4A",
    track: "Exam Revision"
  },

  // Grammar & Tenses
  {
    folder: "3au2",
    title: "3A Unit 2",
    desc: "Who Wants to Be a Millionaire grammar quiz",
    tag: "3A",
    track: "Grammar & Tenses"
  },
  {
    folder: "3au6andorbut",
    title: "3A U6 And / Or / But",
    desc: "Old School RuneScape conjunction quest",
    tag: "3A",
    track: "Grammar & Tenses"
  },
  {
    folder: "3aspacetownu13",
    title: "3A Space Town U13",
    desc: "Mario Kart preposition grand prix",
    tag: "3A",
    track: "Grammar & Tenses"
  },
  {
    folder: "4au2-3",
    title: "4A Units 2–3",
    desc: "OSRS King Black Dragon lair revision",
    tag: "4A",
    track: "Grammar & Tenses"
  },
  {
    folder: "4au2comparatives",
    title: "4A U2 Comparatives",
    desc: "Super Mario Bros 3 comparative adjectives",
    tag: "4A",
    track: "Grammar & Tenses"
  },
  {
    folder: "4au3",
    title: "4A Unit 3",
    desc: "Who Wants to Be a Millionaire unit 3",
    tag: "4A",
    track: "Grammar & Tenses"
  },
  {
    folder: "p4presenttense",
    title: "P4 Present Tense",
    desc: "Class 4A simple present tense quest",
    tag: "4A",
    track: "Grammar & Tenses"
  },
  {
    folder: "4au5",
    title: "4A Unit 5",
    desc: "UFO Claw Arcade grammar grabber",
    tag: "4A",
    track: "Grammar & Tenses"
  },

  // Vocabulary
  {
    folder: "3au5days",
    title: "3A Unit 5 Days",
    desc: "Ordinal Dungeon: days of the month",
    tag: "3A",
    track: "Vocabulary"
  },
  {
    folder: "4au4",
    title: "4A Unit 4",
    desc: "Analog Darkroom '88 world skylines",
    tag: "4A",
    track: "Vocabulary"
  },
  {
    folder: "4au5-body",
    title: "4A U5 Body",
    desc: "PokéSnap 16-bit body parts expedition",
    tag: "4A",
    track: "Vocabulary"
  },

  // Humanities & Science
  {
    folder: "HU4AU1",
    title: "Humanities 4A U1",
    desc: "Mario Kart 地圖知識大賽車",
    tag: "4A Hum & Sci",
    track: "Humanities & Science"
  },
  {
    folder: "hu4au4",
    title: "Humanities 4A U4",
    desc: "百萬富翁：發現地球",
    tag: "4A Hum & Sci",
    track: "Humanities & Science"
  },
  {
    folder: "hu4au6",
    title: "Humanities 4A U6",
    desc: "Akihabara '95 retro tech clinic",
    tag: "4A Hum & Sci",
    track: "Humanities & Science"
  },
  {
    folder: "sci4au4",
    title: "Science 4A U4",
    desc: "百萬富翁：動植物與環境",
    tag: "4A Hum & Sci",
    track: "Humanities & Science"
  },
  {
    folder: "sci4au4v2",
    title: "Science 4A U4 (v2)",
    desc: "Night Angler 夜釣磯竿大挑戰",
    tag: "4A Hum & Sci",
    track: "Humanities & Science"
  },
  {
    folder: "sci4au6",
    title: "Science 4A U6",
    desc: "Aqua-Line Sunset '88 植物繁殖與遺傳",
    tag: "4A Hum & Sci",
    track: "Humanities & Science"
  },

  // Tools
  {
    folder: "countdown",
    title: "Countdown",
    desc: "Studio broadcast letters, numbers & conundrum",
    tag: "Tools",
    track: "Tools"
  }
];

export const GAMES_BY_FOLDER = Object.fromEntries(GAMES_CATALOG.map((g) => [g.folder, g]));

export const COMING_SOON_GAMES = [
  {
    id: "3a-spelling-raid",
    title: "3A Spelling Boss Raid",
    desc: "Co-op phonics & spelling challenge",
    tag: "3A",
    track: "Vocabulary"
  },
  {
    id: "4a-past-tense-gp",
    title: "4A Past Tense Time Trial",
    desc: "High-speed irregular verb circuit",
    tag: "4A",
    track: "Grammar & Tenses"
  },
  {
    id: "live-arcade-rooms",
    title: "Live Multiplayer Quiz Rooms",
    desc: "Join 4-letter classroom race codes (Next Phase)",
    tag: "All Classes",
    track: "Tools"
  }
];

export const SHOP_ITEMS = [
  // Avatars (rookie is starter)
  { id: "rookie", type: "avatar", name: "Pixel Cadet", icon: "🕹️", price: 0, desc: "Starter SLSJ Arcade avatar" },
  { id: "knight", type: "avatar", name: "Gielinor Knight", icon: "🛡️", price: 50, desc: "Armored defender of grammar" },
  { id: "astronaut", type: "avatar", name: "Space Pilot", icon: "🚀", price: 75, desc: "Preposition Grand Prix flyer" },
  { id: "detective", type: "avatar", name: "Rain City Sleuth", icon: "🕵️", price: 100, desc: "Master of tricky Q-words" },
  { id: "snapper", type: "avatar", name: "PokéSnap Ace", icon: "📸", price: 125, desc: "16-bit wildlife photographer" },
  { id: "angler", type: "avatar", name: "Night Angler", icon: "🎣", price: 150, desc: "Calm midnight quiz fisher" },
  { id: "dragon", type: "avatar", name: "King Black Dragon", icon: "🐉", price: 250, desc: "Legendary boss companion" },
  { id: "champion", type: "avatar", name: "Arcade Legend", icon: "👑", price: 400, desc: "Crowned champion of SLSJ" },

  // Profile Frames (none is starter)
  { id: "none", type: "frame", name: "Classic Frame", icon: "⬜", price: 0, desc: "Default cabinet border", cssClass: "frame-none" },
  { id: "frame_gold", type: "frame", name: "Gold Pixel Frame", icon: "🟨", price: 60, desc: "Shiny 16-bit gold trim", cssClass: "frame-gold" },
  { id: "frame_neon", type: "frame", name: "Akihabara Neon", icon: "🟦", price: 90, desc: "Electric cyan arcade glow", cssClass: "frame-neon" },
  { id: "frame_emerald", type: "frame", name: "Hoenn Emerald", icon: "🟩", price: 120, desc: "Championship emerald border", cssClass: "frame-emerald" },
  { id: "frame_crimson", type: "frame", name: "Boss Arena Aura", icon: "🟥", price: 200, desc: "Fierce crimson pixel aura", cssClass: "frame-crimson" },

  // Title Banners
  { id: "title_none", type: "title", name: "Arcade Explorer", icon: "🏷️", price: 0, desc: "Starter arcade title", badgeText: "Arcade Explorer" },
  { id: "title_grammar", type: "title", name: "Grammar Master", icon: "📘", price: 80, desc: "Show off your grammar skills", badgeText: "Grammar Master" },
  { id: "title_proofread", type: "title", name: "Proofreading Pro", icon: "🔍", price: 100, desc: "No typo escapes your eyes", badgeText: "Proofreading Pro" },
  { id: "title_vocab", type: "title", name: "Vocab Hunter", icon: "🧭", price: 120, desc: "Collector of tricky words", badgeText: "Vocab Hunter" },
  { id: "title_sci_whiz", type: "title", name: "Sci & Hum Whiz", icon: "🔬", price: 150, desc: "Explorer of Earth & Science", badgeText: "Sci & Hum Whiz" },
  { id: "title_champion", type: "title", name: "SLSJ Champion", icon: "🏆", price: 300, desc: "Top-tier English scholar", badgeText: "SLSJ Champion" },

  // Collectible Dex Badges
  { id: "badge_owl", type: "badge", name: "Wise Owl Card", icon: "🦉", price: 40, desc: "Collectible Dex Card #01" },
  { id: "badge_kart", type: "badge", name: "Turbo Trophy", icon: "🏎️", price: 60, desc: "Collectible Dex Card #02" },
  { id: "badge_claw", type: "badge", name: "UFO Claw Plush", icon: "🛸", price: 80, desc: "Collectible Dex Card #03" },
  { id: "badge_film", type: "badge", name: "Darkroom Reel", icon: "🎞️", price: 110, desc: "Collectible Dex Card #04" },
  { id: "badge_clock", type: "badge", name: "Conundrum Clock", icon: "⏱️", price: 140, desc: "Collectible Dex Card #05" },
  { id: "badge_crest", type: "badge", name: "SLSJ Golden Crest", icon: "⚜️", price: 350, desc: "Rare School Trophy Card #06" }
];

export const SHOP_BY_ID = Object.fromEntries(SHOP_ITEMS.map((item) => [item.id, item]));

/** Pick a deterministic Daily Quest game for a Hong Kong YYYY-MM-DD date, skipping locked games when possible. */
export function pickDailyQuestFolder(hkDateStr, lockedFoldersSet = new Set()) {
  const candidates = GAMES_CATALOG.filter((g) => g.track !== "Tools" && !lockedFoldersSet.has(g.folder));
  const pool = candidates.length > 0 ? candidates : GAMES_CATALOG.filter((g) => g.track !== "Tools");
  let hash = 0;
  for (let i = 0; i < hkDateStr.length; i += 1) {
    hash = (hash * 31 + hkDateStr.charCodeAt(i)) >>> 0;
  }
  return pool[hash % pool.length].folder;
}
