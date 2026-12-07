// Complete Hoenn League Database: 17-Type Chart, 39 Gen III Moves, 6 Random Player Squads, & 5 League Bosses

const TYPE_COLORS = {
  normal: "#9099a1", fire: "#ff9c54", water: "#4d90d5", grass: "#63bb5b",
  electric: "#f3d23b", ice: "#74cec0", fighting: "#ce4069", poison: "#ab6ac8",
  ground: "#d97746", flying: "#8fa8dd", psychic: "#f97176", bug: "#90c12c",
  rock: "#c7b78b", ghost: "#5269ac", dragon: "#0a6dc4", dark: "#5a5366",
  steel: "#5a8ea1"
};

const TYPE_CHART = {
  normal: { rock: 0.5, ghost: 0, steel: 0.5 },
  fire: { fire: 0.5, water: 0.5, grass: 2, ice: 2, bug: 2, rock: 0.5, dragon: 0.5, steel: 2 },
  water: { fire: 2, water: 0.5, grass: 0.5, ground: 2, rock: 2, dragon: 0.5 },
  grass: { fire: 0.5, water: 2, grass: 0.5, poison: 0.5, ground: 2, flying: 0.5, bug: 0.5, rock: 2, dragon: 0.5, steel: 0.5 },
  electric: { water: 2, grass: 0.5, electric: 0.5, ground: 0, flying: 2, dragon: 0.5 },
  ice: { fire: 0.5, water: 0.5, grass: 2, ice: 0.5, ground: 2, flying: 2, dragon: 2, steel: 0.5 },
  fighting: { normal: 2, ice: 2, poison: 0.5, flying: 0.5, psychic: 0.5, bug: 0.5, rock: 2, ghost: 0, dark: 2, steel: 2 },
  poison: { grass: 2, poison: 0.5, ground: 0.5, rock: 0.5, ghost: 0.5, steel: 0 },
  ground: { fire: 2, grass: 0.5, electric: 2, poison: 2, flying: 0, bug: 0.5, rock: 2, steel: 2 },
  flying: { grass: 2, electric: 0.5, fighting: 2, bug: 2, rock: 0.5, steel: 0.5 },
  psychic: { fighting: 2, poison: 2, psychic: 0.5, dark: 0, steel: 0.5 },
  bug: { fire: 0.5, grass: 2, fighting: 0.5, poison: 0.5, flying: 0.5, psychic: 2, ghost: 0.5, dark: 2, steel: 0.5 },
  rock: { fire: 2, ice: 2, fighting: 0.5, ground: 0.5, flying: 2, bug: 2, steel: 0.5 },
  ghost: { normal: 0, psychic: 2, ghost: 2, dark: 0.5, steel: 0.5 },
  dragon: { dragon: 2, steel: 0.5 },
  dark: { fighting: 0.5, psychic: 2, ghost: 2, dark: 0.5, steel: 0.5 },
  steel: { fire: 0.5, water: 0.5, electric: 0.5, ice: 2, rock: 2, steel: 0.5 }
};

function getTypeEffectiveness(moveType, targetTypes) {
  let mult = 1;
  const chart = TYPE_CHART[moveType] || {};
  for (const t of targetTypes) {
    if (chart[t] !== undefined) mult *= chart[t];
  }
  return mult;
}

const MOVES_DB = {
  "Leaf Blade": { type: "grass", vfx: "leaf" },
  "Dragon Claw": { type: "dragon", vfx: "claw" },
  "Aerial Ace": { type: "flying", vfx: "slash" },
  "Crunch": { type: "dark", vfx: "bite" },
  "Blaze Kick": { type: "fire", vfx: "fire" },
  "Sky Uppercut": { type: "fighting", vfx: "impact" },
  "Rock Slide": { type: "rock", vfx: "rock" },
  "Slash": { type: "normal", vfx: "slash" },
  "Muddy Water": { type: "water", vfx: "water" },
  "Earthquake": { type: "ground", vfx: "quake" },
  "Ice Beam": { type: "ice", vfx: "ice" },
  "Brick Break": { type: "fighting", vfx: "impact" },
  "Meteor Mash": { type: "steel", vfx: "meteor" },
  "Psychic": { type: "psychic", vfx: "psychic" },
  "Shadow Ball": { type: "ghost", vfx: "ghost" },
  "Flamethrower": { type: "fire", vfx: "fire" },
  "Fly": { type: "flying", vfx: "slash" },
  "Thunderbolt": { type: "electric", vfx: "electric" },
  "Magical Leaf": { type: "grass", vfx: "leaf" },
  "Iron Tail": { type: "steel", vfx: "meteor" },
  "Overheat": { type: "fire", vfx: "fire" },
  "Bite": { type: "dark", vfx: "bite" },
  "Cross Chop": { type: "fighting", vfx: "impact" },
  "Faint Attack": { type: "dark", vfx: "ghost" },
  "Dragon Breath": { type: "dragon", vfx: "dragon" },
  "Surf": { type: "water", vfx: "water" },
  "Waterfall": { type: "water", vfx: "water" },
  "Giga Drain": { type: "grass", vfx: "leaf" },
  "Mach Punch": { type: "fighting", vfx: "impact" },
  "Sludge Bomb": { type: "poison", vfx: "poison" },
  "Air Cutter": { type: "flying", vfx: "slash" },
  "Body Slam": { type: "normal", vfx: "impact" },
  "Needle Arm": { type: "grass", vfx: "leaf" },
  "Thunder Punch": { type: "electric", vfx: "electric" },
  "Dynamic Punch": { type: "fighting", vfx: "impact" },
  "Dragon Ascent": { type: "flying", vfx: "dragon" },
  "Outrage": { type: "dragon", vfx: "dragon" },
  "Water Spout": { type: "water", vfx: "water" },
  "Eruption": { type: "fire", vfx: "fire" }
};

// All 36 Hoenn Species with custom GBA 5-shade color palettes and sprite templates
const SPECIES_DB = {
  // Player Squad Species (21)
  sceptile:   { id: 254, name: "SCEPTILE",   types: ["grass"],            tpl: "sceptile",   B: "#38a858", L: "#68d878", S: "#206838", A: "#e84838", E: "#f8d838", pitch: 420, enemyMove: "Leaf Blade" },
  blaziken:   { id: 257, name: "BLAZIKEN",   types: ["fire", "fighting"], tpl: "blaziken",   B: "#d83828", L: "#f86848", S: "#881818", A: "#f8d838", E: "#48b8ff", pitch: 340, enemyMove: "Blaze Kick" },
  swampert:   { id: 260, name: "SWAMPERT",   types: ["water", "ground"],  tpl: "swampert",   B: "#3878c8", L: "#68a8f8", S: "#204888", A: "#f08828", E: "#f8d838", pitch: 210, enemyMove: "Muddy Water" },
  metagross:  { id: 376, name: "METAGROSS",  types: ["steel", "psychic"], tpl: "metagross",  B: "#5888b8", L: "#88b8e8", S: "#305078", A: "#e8eef8", E: "#e83838", pitch: 180, enemyMove: "Meteor Mash" },
  salamence:  { id: 373, name: "SALAMENCE",  types: ["dragon", "flying"], tpl: "dragon_wing",B: "#3878c8", L: "#68a8f8", S: "#1e4888", A: "#e84838", E: "#f8d838", pitch: 240, enemyMove: "Dragon Claw" },
  gardevoir:  { id: 282, name: "GARDEVOIR",  types: ["psychic"],          tpl: "gardevoir",  B: "#f2f8f4", L: "#ffffff", S: "#b8c8c0", A: "#48c878", E: "#e84858", pitch: 520, enemyMove: "Psychic" },
  manectric:  { id: 310, name: "MANECTRIC",  types: ["electric"],         tpl: "quad_beast", B: "#3868c8", L: "#6898f8", S: "#203888", A: "#f8e038", E: "#e84838", pitch: 460, enemyMove: "Thunderbolt" },
  absol:      { id: 359, name: "ABSOL",      types: ["dark"],             tpl: "quad_beast", B: "#f4f6f8", L: "#ffffff", S: "#b8c0cc", A: "#38485c", E: "#e84838", pitch: 380, enemyMove: "Shadow Ball" },
  flygon:     { id: 330, name: "FLYGON",     types: ["ground", "dragon"], tpl: "dragon_wing",B: "#58c868", L: "#88f098", S: "#2e883e", A: "#e84838", E: "#e83838", pitch: 390, enemyMove: "Earthquake" },
  aggron:     { id: 306, name: "AGGRON",     types: ["steel", "rock"],    tpl: "armor_kaiju",B: "#98a8b8", L: "#c8d8e8", S: "#485460", A: "#38424c", E: "#48b8ff", pitch: 150, enemyMove: "Iron Tail" },
  hariyama:   { id: 297, name: "HARIYAMA",   types: ["fighting"],         tpl: "sumo_heavy", B: "#e8b868", L: "#f8d898", S: "#a87830", A: "#2c4870", E: "#181818", pitch: 165, enemyMove: "Cross Chop" },
  altaria:    { id: 334, name: "ALTARIA",    types: ["dragon", "flying"], tpl: "cloud_bird", B: "#58a8e8", L: "#88d0ff", S: "#3070b0", A: "#ffffff", E: "#181818", pitch: 540, enemyMove: "Dragon Breath" },
  milotic:    { id: 350, name: "MILOTIC",    types: ["water"],            tpl: "serpent",    B: "#f6e8c8", L: "#fff8e8", S: "#c4b088", A: "#e85878", E: "#e83838", pitch: 490, enemyMove: "Surf" },
  breloom:    { id: 286, name: "BRELOOM",    types: ["grass", "fighting"],tpl: "sceptile",   B: "#58b858", L: "#88e888", S: "#307830", A: "#e84838", E: "#181818", pitch: 440, enemyMove: "Sky Uppercut" },
  crobat:     { id: 169, name: "CROBAT",     types: ["poison", "flying"], tpl: "bat_wings",  B: "#7848b8", L: "#a878e8", S: "#482878", A: "#48b8d8", E: "#f8d838", pitch: 510, enemyMove: "Sludge Bomb" },
  claydol:    { id: 344, name: "CLAYDOL",    types: ["ground", "psychic"],tpl: "round_idol", B: "#48423e", L: "#6e6660", S: "#282422", A: "#e84858", E: "#f8d838", pitch: 280, enemyMove: "Psychic" },
  walrein:    { id: 365, name: "WALREIN",    types: ["ice", "water"],     tpl: "sumo_heavy", B: "#4888c8", L: "#78b8f8", S: "#285888", A: "#ffffff", E: "#f8d838", pitch: 170, enemyMove: "Ice Beam" },
  cacturne:   { id: 332, name: "CACTURNE",   types: ["grass", "dark"],    tpl: "gardevoir",  B: "#3b8c42", L: "#68b86e", S: "#205824", A: "#28382a", E: "#f8d838", pitch: 310, enemyMove: "Needle Arm" },
  rayquaza:   { id: 384, name: "RAYQUAZA",   types: ["dragon", "flying"], tpl: "serpent",    B: "#2ea85b", L: "#5ce088", S: "#186838", A: "#f8d838", E: "#f8d838", pitch: 290, enemyMove: "Outrage" },
  kyogre:     { id: 382, name: "KYOGRE",     types: ["water"],            tpl: "leviathan",  B: "#2668c8", L: "#5898f8", S: "#163e80", A: "#e84848", E: "#f8d838", pitch: 190, enemyMove: "Water Spout" },
  groudon:    { id: 383, name: "GROUDON",    types: ["ground"],           tpl: "armor_kaiju",B: "#c83828", L: "#f86848", S: "#781810", A: "#303030", E: "#f8d838", pitch: 140, enemyMove: "Eruption" },

  // Elite Four & Champion Opponents (15)
  mightyena:  { id: 262, name: "MIGHTYENA",  types: ["dark"],             tpl: "quad_beast", B: "#606874", L: "#8892a0", S: "#343840", A: "#22262c", E: "#e83838", pitch: 300, enemyMove: "Crunch" },
  shiftry:    { id: 275, name: "SHIFTRY",    types: ["grass", "dark"],    tpl: "gardevoir",  B: "#8c6239", L: "#b88858", S: "#58381c", A: "#f4f6f8", E: "#f8d838", pitch: 270, enemyMove: "Leaf Blade" },
  crawdaunt:  { id: 342, name: "CRAWDAUNT",  types: ["water", "dark"],    tpl: "armor_kaiju",B: "#d84438", L: "#f87064", S: "#882218", A: "#f8d838", E: "#181818", pitch: 250, enemyMove: "Crunch" },
  dusclops:   { id: 356, name: "DUSCLOPS",   types: ["ghost"],            tpl: "sumo_heavy", B: "#5c5468", L: "#887e98", S: "#34303c", A: "#d8c8b8", E: "#e83838", pitch: 200, enemyMove: "Shadow Ball" },
  banette:    { id: 354, name: "BANETTE",    types: ["ghost"],            tpl: "gardevoir",  B: "#484458", L: "#706a88", S: "#282430", A: "#f8d838", E: "#e83868", pitch: 470, enemyMove: "Shadow Ball" },
  sableye:    { id: 302, name: "SABLEYE",    types: ["dark", "ghost"],    tpl: "gardevoir",  B: "#685498", L: "#947ec8", S: "#3c2e5c", A: "#48e0f0", E: "#88f8ff", pitch: 450, enemyMove: "Faint Attack" },
  misdreavus: { id: 200, name: "MISDREAVUS", types: ["ghost"],            tpl: "round_idol", B: "#485878", L: "#7488b0", S: "#283248", A: "#e84868", E: "#f8d838", pitch: 530, enemyMove: "Shadow Ball" },
  sealeo:     { id: 364, name: "SEALEO",     types: ["ice", "water"],     tpl: "swampert",   B: "#68a8d8", L: "#98d4ff", S: "#3c74a0", A: "#f4f8fc", E: "#181818", pitch: 330, enemyMove: "Ice Beam" },
  glalie:     { id: 362, name: "GLALIE",     types: ["ice"],              tpl: "round_idol", B: "#485460", L: "#748494", S: "#283038", A: "#a8e8ff", E: "#48b8ff", pitch: 230, enemyMove: "Ice Beam" },
  shelgon:    { id: 372, name: "SHELGON",    types: ["dragon"],           tpl: "round_idol", B: "#d8dee8", L: "#ffffff", S: "#98a4b4", A: "#586878", E: "#f8d838", pitch: 260, enemyMove: "Dragon Breath" },
  kingdra:    { id: 230, name: "KINGDRA",    types: ["water", "dragon"],  tpl: "serpent",    B: "#4888c8", L: "#78b8f8", S: "#285888", A: "#f8e088", E: "#e83838", pitch: 350, enemyMove: "Dragon Breath" },
  wailord:    { id: 321, name: "WAILORD",    types: ["water"],            tpl: "leviathan",  B: "#4888d8", L: "#78b8ff", S: "#285898", A: "#f6f4e4", E: "#181818", pitch: 130, enemyMove: "Surf" },
  ludicolo:   { id: 272, name: "LUDICOLO",   types: ["water", "grass"],   tpl: "sumo_heavy", B: "#68b848", L: "#98e878", S: "#3c7824", A: "#f0d048", E: "#181818", pitch: 410, enemyMove: "Giga Drain" },
  tentacruel: { id: 73,  name: "TENTACRUEL", types: ["water", "poison"],  tpl: "round_idol", B: "#4878b8", L: "#78a8e8", S: "#284878", A: "#e83848", E: "#181818", pitch: 320, enemyMove: "Sludge Bomb" },
  gyarados:   { id: 130, name: "GYARADOS",   types: ["water", "flying"],  tpl: "serpent",    B: "#3578c8", L: "#68a8f8", S: "#1e4888", A: "#f6e8c8", E: "#e83838", pitch: 175, enemyMove: "Waterfall" }
};

// 6 Balanced Random Player Squads (4 authentic Gen III moves mapped to A, B, C, D)
const PLAYER_SQUADS = [
  {
    name: "HOENN STARTER TRIO",
    members: [
      { species: "sceptile",  level: 56, moves: ["Leaf Blade", "Dragon Claw", "Aerial Ace", "Crunch"] },
      { species: "blaziken",  level: 56, moves: ["Blaze Kick", "Sky Uppercut", "Rock Slide", "Slash"] },
      { species: "swampert",  level: 56, moves: ["Muddy Water", "Earthquake", "Ice Beam", "Brick Break"] }
    ]
  },
  {
    name: "SKY & STEEL TITANS",
    members: [
      { species: "metagross", level: 57, moves: ["Meteor Mash", "Psychic", "Earthquake", "Shadow Ball"] },
      { species: "salamence", level: 57, moves: ["Dragon Claw", "Flamethrower", "Fly", "Crunch"] },
      { species: "gardevoir", level: 56, moves: ["Psychic", "Thunderbolt", "Magical Leaf", "Shadow Ball"] }
    ]
  },
  {
    name: "STORM & SHADOW",
    members: [
      { species: "manectric", level: 56, moves: ["Thunderbolt", "Crunch", "Iron Tail", "Overheat"] },
      { species: "absol",     level: 56, moves: ["Bite", "Shadow Ball", "Ice Beam", "Aerial Ace"] },
      { species: "flygon",    level: 57, moves: ["Earthquake", "Dragon Claw", "Flamethrower", "Crunch"] }
    ]
  },
  {
    name: "IRONCLAD FORTRESS",
    members: [
      { species: "aggron",    level: 56, moves: ["Iron Tail", "Rock Slide", "Earthquake", "Thunderbolt"] },
      { species: "hariyama",  level: 56, moves: ["Cross Chop", "Rock Slide", "Earthquake", "Faint Attack"] },
      { species: "altaria",   level: 56, moves: ["Dragon Breath", "Ice Beam", "Aerial Ace", "Flamethrower"] }
    ]
  },
  {
    name: "TIDE & TEMPEST",
    members: [
      { species: "milotic",   level: 57, moves: ["Surf", "Ice Beam", "Dragon Breath", "Waterfall"] },
      { species: "breloom",   level: 56, moves: ["Sky Uppercut", "Giga Drain", "Mach Punch", "Sludge Bomb"] },
      { species: "crobat",    level: 56, moves: ["Sludge Bomb", "Air Cutter", "Shadow Ball", "Bite"] }
    ]
  },
  {
    name: "ANCIENT RELIC CREW",
    members: [
      { species: "claydol",   level: 56, moves: ["Earthquake", "Psychic", "Ice Beam", "Shadow Ball"] },
      { species: "walrein",   level: 56, moves: ["Ice Beam", "Surf", "Body Slam", "Earthquake"] },
      { species: "cacturne",  level: 56, moves: ["Needle Arm", "Faint Attack", "Thunder Punch", "Dynamic Punch"] }
    ]
  }
];

const WEATHER_TRIO_GUESTS = [
  { species: "rayquaza", level: 60, moves: ["Dragon Ascent", "Outrage", "Thunderbolt", "Flamethrower"] },
  { species: "kyogre",   level: 60, moves: ["Water Spout", "Ice Beam", "Thunderbolt", "Earthquake"] },
  { species: "groudon",  level: 60, moves: ["Eruption", "Earthquake", "Rock Slide", "Dragon Claw"] }
];

// 5 League Bosses × 5 Pokémon = 25 League Battles
const LEAGUE_CHAMBERS = [
  {
    chamberNum: 1,
    role: "ELITE FOUR · CHAMBER 1",
    bossName: "SIDNEY",
    arenaTheme: "dark",
    bossColor: "#8b5cf6",
    quote: "I like that look you're giving me! Let's test your tense mastery!",
    team: [
      { species: "mightyena", level: 46, gender: "♂" },
      { species: "shiftry",   level: 48, gender: "♂" },
      { species: "cacturne",  level: 46, gender: "♀" },
      { species: "crawdaunt", level: 48, gender: "♂" },
      { species: "absol",     level: 49, gender: "♀" }
    ]
  },
  {
    chamberNum: 2,
    role: "ELITE FOUR · CHAMBER 2",
    bossName: "PHOEBE",
    arenaTheme: "ghost",
    bossColor: "#38bdf8",
    quote: "Ahaha! The bond between my Ghost Pokémon and grammar is unbreakable!",
    team: [
      { species: "dusclops",   level: 48, gender: "♀" },
      { species: "banette",    level: 49, gender: "♀" },
      { species: "sableye",    level: 50, gender: "♂" },
      { species: "misdreavus", level: 49, gender: "♀" },
      { species: "dusclops",   level: 51, gender: "♂", title: "DUSCLOPS" }
    ]
  },
  {
    chamberNum: 3,
    role: "ELITE FOUR · CHAMBER 3",
    bossName: "GLACIA",
    arenaTheme: "ice",
    bossColor: "#7dd3fc",
    quote: "Keep a cool head! One tense slip and my Ice team will freeze you solid!",
    team: [
      { species: "sealeo",  level: 50, gender: "♀" },
      { species: "glalie",  level: 50, gender: "♂" },
      { species: "glalie",  level: 52, gender: "♀" },
      { species: "walrein", level: 53, gender: "♂" },
      { species: "walrein", level: 55, gender: "♀", title: "WALREIN" }
    ]
  },
  {
    chamberNum: 4,
    role: "ELITE FOUR · CHAMBER 4",
    bossName: "DRAKE",
    arenaTheme: "dragon",
    bossColor: "#fb923c",
    quote: "Only a trainer of true discipline can withstand the fury of Dragons!",
    team: [
      { species: "shelgon",   level: 52, gender: "♂" },
      { species: "altaria",   level: 54, gender: "♀" },
      { species: "kingdra",   level: 53, gender: "♂" },
      { species: "flygon",    level: 53, gender: "♂" },
      { species: "salamence", level: 55, gender: "♂" }
    ]
  },
  {
    chamberNum: 5,
    role: "HOENN CHAMPION · HALL",
    bossName: "WALLACE",
    arenaTheme: "water",
    bossColor: "#34d399",
    quote: "Welcome to the Champion's Hall! Show me the elegance of flawless English!",
    team: [
      { species: "wailord",    level: 57, gender: "♂" },
      { species: "ludicolo",   level: 56, gender: "♂" },
      { species: "tentacruel", level: 55, gender: "♀" },
      { species: "gyarados",   level: 56, gender: "♂" },
      { species: "milotic",    level: 58, gender: "♀" }
    ]
  }
];