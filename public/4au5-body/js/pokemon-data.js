// 31-Entry Expedition Roster (30 Pokémon with exact National Dex IDs + #031 Kirby as Cosmic Mythical)
const RARITY_TIERS = {
  1: { id: 1, name: "VERY COMMON",     weight: 41.0, multiplier: 1.0,  color: "#94a3b8" },
  2: { id: 2, name: "COMMON",          weight: 28.0, multiplier: 1.25, color: "#4ade80" },
  3: { id: 3, name: "UNCOMMON",        weight: 16.0, multiplier: 1.55, color: "#38bdf8" },
  4: { id: 4, name: "RARE",            weight: 8.8,  multiplier: 2.0,  color: "#c084fc" },
  5: { id: 5, name: "LEGENDARY",       weight: 4.2,  multiplier: 2.8,  color: "#fbbf24" },
  6: { id: 6, name: "MYTHICAL",        weight: 1.5,  multiplier: 3.6,  color: "#f472b6" },
  7: { id: 7, name: "COSMIC MYTHICAL", weight: 0.5,  multiplier: 5.0,  color: "#ff85b3" }
};

const BIOME_CONFIG = {
  forest: { name: "VIRIDIAN SUNLIT MEADOW",   accent: "#4ade80", bgFile: "assets/bg-forest.jpg" },
  river:  { name: "CERULEAN MISTY RIVERBANK", accent: "#38bdf8", bgFile: "assets/bg-river.jpg" },
  ruins:  { name: "MT. PYRE TWILIGHT RUINS",  accent: "#c084fc", bgFile: "assets/bg-ruins.jpg" },
  summit: { name: "STARLIGHT SUMMIT",         accent: "#f472b6", bgFile: "assets/bg-summit.jpg" }
};

const POKEMON_ROSTER = [
  // Tier 1: Very Common (7 entries)
  { dexNo: 1,  nationalId: 10,  code: "001", name: "Caterpie",   title: "Worm Pokémon",        tier: 1, biome: "forest", scale: 2.4, moveType: "hop",     aura: "#86efac", cry: "bug",       notes: "Loves nibbling sunlit leaves on mossy boulders. Releases a sweet aroma when startled by a camera flash." },
  { dexNo: 2,  nationalId: 16,  code: "002", name: "Pidgey",     title: "Tiny Bird Pokémon",   tier: 1, biome: "forest", scale: 2.5, moveType: "hop",     aura: "#fde68a", cry: "bird",      notes: "Prefers hopping along open meadow paths rather than flying away unless approached too quickly." },
  { dexNo: 3,  nationalId: 19,  code: "003", name: "Rattata",    title: "Mouse Pokémon",       tier: 1, biome: "forest", scale: 2.4, moveType: "hop",     aura: "#d8b4fe", cry: "squeak",    notes: "Twitches its long whiskers to sense vibrations in the tall grass before peeking out." },
  { dexNo: 4,  nationalId: 43,  code: "004", name: "Oddish",     title: "Weed Pokémon",        tier: 1, biome: "forest", scale: 2.4, moveType: "hop",     aura: "#4ade80", cry: "chirp",     notes: "Often mistaken for a clump of wildflowers until its bright red eyes blink open." },
  { dexNo: 5,  nationalId: 60,  code: "005", name: "Poliwag",    title: "Tadpole Pokémon",     tier: 1, biome: "river",  scale: 2.4, moveType: "swim",    aura: "#7dd3fc", cry: "bubble",    notes: "Its translucent belly swirl spins gently as it paddles between smooth river stepping stones." },
  { dexNo: 6,  nationalId: 129, code: "006", name: "Magikarp",   title: "Fish Pokémon",        tier: 1, biome: "river",  scale: 2.6, moveType: "hop",     aura: "#fca5a5", cry: "splash",    notes: "Famous for splashing dramatically out of shallow streams right in front of wildlife lenses." },
  { dexNo: 7,  nationalId: 399, code: "007", name: "Bidoof",     title: "Plump Mouse Pokémon", tier: 1, biome: "river",  scale: 2.5, moveType: "hop",     aura: "#fcd34d", cry: "gnaw",      notes: "Unfazed by photographers; happily poses beside freshly stacked riverside branches." },

  // Tier 2: Common (7 entries)
  { dexNo: 8,  nationalId: 25,  code: "008", name: "Pikachu",    title: "Mouse Pokémon",       tier: 2, biome: "forest", scale: 2.7, moveType: "hop",     aura: "#fde047", cry: "pika",      notes: "Stores static electricity in its crimson cheeks, sending tiny golden sparks dancing in the breeze." },
  { dexNo: 9,  nationalId: 133, code: "009", name: "Eevee",      title: "Evolution Pokémon",   tier: 2, biome: "forest", scale: 2.6, moveType: "hop",     aura: "#fed7aa", cry: "eevee",     notes: "Curious and playful; tilts its fluffy ears toward the click of a mechanical SLR shutter." },
  { dexNo: 10, nationalId: 39,  code: "010", name: "Jigglypuff", title: "Balloon Pokémon",     tier: 2, biome: "forest", scale: 2.5, moveType: "float",   aura: "#f9a8d4", cry: "sing",      notes: "Puffs up like a marshmallow and hums a soothing lullaby whenever a crowd gathers." },
  { dexNo: 11, nationalId: 54,  code: "011", name: "Psyduck",    title: "Duck Pokémon",        tier: 2, biome: "river",  scale: 2.6, moveType: "hop",     aura: "#fef08a", cry: "quack",     notes: "Stands motionless on riverside rocks holding its head, occasionally emitting psychic ripples." },
  { dexNo: 12, nationalId: 52,  code: "012", name: "Meowth",     title: "Scratch Cat Pokémon", tier: 2, biome: "ruins",  scale: 2.6, moveType: "prowl",   aura: "#fde68a", cry: "meow",      notes: "Drawn to the shiny metallic lens ring of expedition cameras during twilight patrols." },
  { dexNo: 13, nationalId: 1,   code: "013", name: "Bulbasaur",  title: "Seed Pokémon",        tier: 2, biome: "forest", scale: 2.6, moveType: "hop",     aura: "#6ee7b7", cry: "bulba",     notes: "Basks peacefully inside sunbeams breaking through the Viridian canopy to charge its back bulb." },
  { dexNo: 14, nationalId: 7,   code: "014", name: "Squirtle",   title: "Tiny Turtle Pokémon", tier: 2, biome: "river",  scale: 2.6, moveType: "swim",    aura: "#67e8f9", cry: "squirt",    notes: "Polishes its rounded shell on wet river stones and waves cheerfully at passing boats." },

  // Tier 3: Uncommon (6 entries)
  { dexNo: 15, nationalId: 4,   code: "015", name: "Charmander", title: "Lizard Pokémon",      tier: 3, biome: "ruins",  scale: 2.6, moveType: "hop",     aura: "#fb923c", cry: "char",      notes: "Its tail flame casts warm amber reflections across ancient stone carvings at dusk." },
  { dexNo: 16, nationalId: 143, code: "016", name: "Snorlax",    title: "Sleeping Pokémon",    tier: 3, biome: "forest", scale: 3.1, moveType: "breathe", aura: "#93c5fd", cry: "snore",     notes: "Naps soundly in sunlit clearings; even a bright Xenon flash barely interrupts its dream." },
  { dexNo: 17, nationalId: 94,  code: "017", name: "Gengar",     title: "Shadow Pokémon",      tier: 3, biome: "ruins",  scale: 2.8, moveType: "float",   aura: "#c084fc", cry: "ghost",     notes: "Materializes out of twilight pillars with a mischievous grin before vanishing into mist." },
  { dexNo: 18, nationalId: 59,  code: "018", name: "Arcanine",   title: "Legendary Pokémon",   tier: 3, biome: "ruins",  scale: 3.0, moveType: "prowl",   aura: "#fdba74", cry: "roar",      notes: "Stands proudly atop windswept ruin steps with its cream mane billowing like silk." },
  { dexNo: 19, nationalId: 131, code: "019", name: "Lapras",     title: "Transport Pokémon",   tier: 3, biome: "river",  scale: 3.0, moveType: "swim",    aura: "#7dd3fc", cry: "whale",     notes: "Glides effortlessly across misty lakes, singing gentle harmonic notes that echo off cliffs." },
  { dexNo: 20, nationalId: 123, code: "020", name: "Scyther",    title: "Mantis Pokémon",      tier: 3, biome: "forest", scale: 2.9, moveType: "prowl",   aura: "#86efac", cry: "slash",     notes: "Moves like a green blur through tall grass before freezing in a razor-sharp heroic stance." },

  // Tier 4: Rare (5 entries)
  { dexNo: 21, nationalId: 149, code: "021", name: "Dragonite",  title: "Dragon Pokémon",      tier: 4, biome: "river",  scale: 3.0, moveType: "float",   aura: "#fcd34d", cry: "dragon",    notes: "Despite its huge size, it hovers gently above waterfalls with a warm, friendly expression." },
  { dexNo: 22, nationalId: 130, code: "022", name: "Gyarados",   title: "Atrocious Pokémon",   tier: 4, biome: "river",  scale: 3.2, moveType: "swim",    aura: "#38bdf8", cry: "leviathan", notes: "Rises dramatically from deep river pools, sending cascades of sparkling spray into the air." },
  { dexNo: 23, nationalId: 282, code: "023", name: "Gardevoir",  title: "Embrace Pokémon",     tier: 4, biome: "ruins",  scale: 2.9, moveType: "float",   aura: "#a7f3d0", cry: "psychic",   notes: "Levitate-glides between moss-covered pillars surrounded by soft emerald psychic motes." },
  { dexNo: 24, nationalId: 448, code: "024", name: "Lucario",    title: "Aura Pokémon",        tier: 4, biome: "ruins",  scale: 2.8, moveType: "prowl",   aura: "#60a5fa", cry: "aura",      notes: "Senses the photographer's calm focus and strikes a disciplined martial pose on the altar." },
  { dexNo: 25, nationalId: 248, code: "025", name: "Tyranitar",  title: "Armor Pokémon",       tier: 4, biome: "ruins",  scale: 3.1, moveType: "breathe", aura: "#86efac", cry: "titan",     notes: "Towers like a living mountain against the twilight sky, shaking loose dust with every step." },

  // Tier 5: Legendary (3 entries)
  { dexNo: 26, nationalId: 144, code: "026", name: "Articuno",   title: "Freeze Pokémon",      tier: 5, biome: "summit", scale: 3.1, moveType: "float",   aura: "#bae6fd", cry: "icebird",   notes: "Trails shimmering ribbons of diamond dust across the aurora-lit mountain summit." },
  { dexNo: 27, nationalId: 145, code: "027", name: "Zapdos",     title: "Electric Pokémon",    tier: 5, biome: "summit", scale: 3.1, moveType: "float",   aura: "#fef08a", cry: "thunder",   notes: "Crackles with high-voltage arcs that illuminate surrounding crystal formations like daylight." },
  { dexNo: 28, nationalId: 384, code: "028", name: "Rayquaza",   title: "Sky High Pokémon",    tier: 5, biome: "summit", scale: 3.3, moveType: "float",   aura: "#6ee7b7", cry: "sky",       notes: "Coils gracefully beneath the northern lights, trailing emerald cosmic energy." },

  // Tier 6: Mythical (2 entries)
  { dexNo: 29, nationalId: 151, code: "029", name: "Mew",        title: "New Species Pokémon", tier: 6, biome: "summit", scale: 2.7, moveType: "float",   aura: "#f9a8d4", cry: "mew",       notes: "Floats inside a translucent pink bubble, playfully somersaulting right in front of the lens." },
  { dexNo: 30, nationalId: 251, code: "030", name: "Celebi",     title: "Time Travel Pokémon", tier: 6, biome: "forest", scale: 2.7, moveType: "float",   aura: "#bef264", cry: "celebi",    notes: "Appears in a swirl of glowing forest spores and time-ripples before darting into the canopy." },

  // Tier 7: Cosmic Mythical — Rarest Entry in the Entire Expedition (0.5% base rate)
  { dexNo: 31, nationalId: null, code: "031", name: "Kirby",     title: "Starlight Visitor",   tier: 7, biome: "summit", scale: 3.0, moveType: "warpstar", aura: "#ff85b3", cry: "poyo",     notes: "RAREST COSMIC GUEST! Drifted in from Planet Popstar atop a gleaming golden Warp Star. Waves cheerfully with a bright 'Poyo!'" }
];
