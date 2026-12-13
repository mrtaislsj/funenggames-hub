// Monster Museum: Fossil Restorers -- P.4 4A Unit 6 Curriculum Data
// Strict printable ASCII only.

export const WINGS = [
  {
    id: "clockwork_hall",
    wingNumber: 1,
    title: "Clockwork Cretaceous Hall",
    shortTitle: "Wing 1: Clockwork Hall",
    exhibitId: "clockwork_trex",
    exhibitName: "Clockwork T-Rex Automaton",
    eraTag: "BRASS CRETACEOUS WING",
    lore: "A Victorian brass-and-bone Tyrannosaur powered by pendulum ribs and emerald optical lenses.",
    questionIds: [1, 2, 3, 4, 5, 6],
    layerNames: [
      "Brass Hind Talons",
      "Articulated Tail Gear",
      "Pendulum Ribcage",
      "Spring-Loaded Forelimbs",
      "Jawbone & Chomp Pistons",
      "Emerald Optical Crown"
    ],
    palette: {
      wallTop: "#2c1b18",
      wallMid: "#472922",
      wainscot: "#5e3628",
      trim: "#d4a24c",
      accent: "#5ef2ff",
      velvet: "#6d1d30",
      beam: "rgba(255, 224, 150, 0.14)"
    }
  },
  {
    id: "crystal_grotto",
    wingNumber: 2,
    title: "Crystal Trilobite Grotto",
    shortTitle: "Wing 2: Crystal Grotto",
    exhibitId: "crystal_trilobite",
    exhibitName: "Prismatic Crystal Trilobite",
    eraTag: "AMETHYST CAMBRIAN WING",
    lore: "An ancient sea-floor titan crystallized in violet quartz and bioluminescent mineral veins.",
    questionIds: [7, 8, 9, 10, 11, 12],
    layerNames: [
      "Limestone Grotto Plinth",
      "Segmented Mineral Legs",
      "Obsidian Lower Carapace",
      "Amethyst Dorsal Ridges",
      "Turquoise Cephalon Shield",
      "Bioluminescent Antennae"
    ],
    palette: {
      wallTop: "#1a1f36",
      wallMid: "#273152",
      wainscot: "#352c4a",
      trim: "#8ce8ff",
      accent: "#c58aff",
      velvet: "#23425c",
      beam: "rgba(165, 238, 255, 0.14)"
    }
  },
  {
    id: "shogun_pavilion",
    wingNumber: 3,
    title: "Shogun Curio Pavilion",
    shortTitle: "Wing 3: Shogun Pavilion",
    exhibitId: "samurai_armor",
    exhibitName: "Spectral Samurai Armor & Dragon Kabuto",
    eraTag: "LACQUER DYNASTY WING",
    lore: "Ceremonial crimson-lacquered armor guarded by lantern wisps and a gilded crescent crest.",
    questionIds: [13, 14, 15, 16, 17, 18],
    layerNames: [
      "Cedar Armor Stand",
      "Iron Greaves & Kusazuri",
      "Crimson Lacquer Cuirass",
      "Pauldrons & Katana Mount",
      "Mempo Mask & Kabuto",
      "Golden Dragon Crest"
    ],
    palette: {
      wallTop: "#2b161b",
      wallMid: "#442127",
      wainscot: "#572a28",
      trim: "#f0b95b",
      accent: "#ff8c5a",
      velvet: "#1d4a3a",
      beam: "rgba(255, 200, 130, 0.14)"
    }
  },
  {
    id: "amber_rotunda",
    wingNumber: 4,
    title: "Grand Amber Rotunda",
    shortTitle: "Wing 4: Amber Rotunda",
    exhibitId: "amber_plesiosaur",
    exhibitName: "Amber Sky-Plesiosaur & Celestial Orrery",
    eraTag: "CELESTIAL ROTUNDA",
    lore: "A glowing amber sea-dragon suspended inside rotating brass planetary rings beneath the glass dome.",
    questionIds: [19, 20, 21, 22, 23, 24, 25],
    layerNames: [
      "Marble Star Plinth",
      "Rear Paddle Fins",
      "Brass Celestial Orrery",
      "Articulated Spine Arch",
      "Front Hydro-Flippers",
      "Swan-Neck & Dragon Skull",
      "Solar Amber Heart-Core"
    ],
    palette: {
      wallTop: "#172729",
      wallMid: "#223b3b",
      wainscot: "#4a3321",
      trim: "#ffd46b",
      accent: "#5effb8",
      velvet: "#5c2138",
      beam: "rgba(255, 234, 168, 0.16)"
    }
  }
];

export const QUICK_SHOWCASE_INDICES = [0, 1, 2, 4, 6, 8, 9, 13, 16, 17, 20, 23];

export const QUESTIONS = [
  {
    id: 1,
    wingId: "clockwork_hall",
    wingIndex: 0,
    layerIndex: 0,
    fossilName: "Brass Hind Talons",
    prompt: "Look! Sam ______ paint beautiful pictures now.",
    tokens: [
      { id: "t1", text: "Look!" },
      { id: "t2", text: "Sam" },
      { id: "b1", text: "______", blankIndex: 0 },
      { id: "t3", text: "paint beautiful pictures" },
      { id: "t4", text: "now." }
    ],
    options: ["can", "could", "couldn't", "cans"],
    answerIndex: 0,
    ruleTag: "PRESENT ABILITY: CAN",
    explanation: "Look! and now show present ability, so we use can.",
    runeLinks: [
      { fromId: "t1", toId: "b1", color: "#ffd257", label: "LOOK! -> NOW" },
      { fromId: "t4", toId: "b1", color: "#5ef2ff", label: "PRESENT -> CAN" }
    ]
  },
  {
    id: 2,
    wingId: "clockwork_hall",
    wingIndex: 0,
    layerIndex: 1,
    fossilName: "Articulated Tail Gear",
    prompt: "When I was a baby, I ______ walk or talk. I could only crawl.",
    tokens: [
      { id: "t1", text: "When I was a baby," },
      { id: "t2", text: "I" },
      { id: "b1", text: "______", blankIndex: 0 },
      { id: "t3", text: "walk or talk. I" },
      { id: "t4", text: "could only crawl." }
    ],
    options: ["can", "could", "couldn't", "can't"],
    answerIndex: 2,
    ruleTag: "PAST INABILITY: COULDN'T",
    explanation: "When I was a baby refers to the past, and I could only crawl shows the baby was unable to walk or talk, requiring couldn't.",
    runeLinks: [
      { fromId: "t1", toId: "b1", color: "#ffd257", label: "PAST TIME" },
      { fromId: "t4", toId: "b1", color: "#5ef2ff", label: "ONLY CRAWL -> COULDN'T" }
    ]
  },
  {
    id: 3,
    wingId: "clockwork_hall",
    wingIndex: 0,
    layerIndex: 2,
    fossilName: "Pendulum Ribcage",
    prompt: "Daniel could ______ the guitar when he was six years old.",
    tokens: [
      { id: "t1", text: "Daniel" },
      { id: "t2", text: "could" },
      { id: "b1", text: "______", blankIndex: 0 },
      { id: "t3", text: "the guitar when he was six years old." }
    ],
    options: ["play", "plays", "played", "playing"],
    answerIndex: 0,
    ruleTag: "MODAL + BASE VERB",
    explanation: "Never change the verb after could or could not into the simple past tense; always use the base form (play).",
    runeLinks: [
      { fromId: "t2", toId: "b1", color: "#5ef2ff", label: "COULD + BASE VERB" }
    ]
  },
  {
    id: 4,
    wingId: "clockwork_hall",
    wingIndex: 0,
    layerIndex: 3,
    fossilName: "Spring-Loaded Forelimbs",
    prompt: "Jenny is nine now. She can comb her hair by ______.",
    tokens: [
      { id: "t1", text: "Jenny" },
      { id: "t2", text: "is nine now." },
      { id: "t3", text: "She" },
      { id: "t4", text: "can comb her hair" },
      { id: "t5", text: "by" },
      { id: "b1", text: "______", blankIndex: 0 },
      { id: "t6", text: "." }
    ],
    options: ["myself", "himself", "herself", "themselves"],
    answerIndex: 2,
    ruleTag: "REFLEXIVE: SHE -> HERSELF",
    explanation: "The subject is She (Jenny), so the matching reflexive pronoun is herself.",
    runeLinks: [
      { fromId: "t1", toId: "t3", color: "#ffd257", label: "JENNY = SHE" },
      { fromId: "t3", toId: "b1", color: "#ff8ad8", label: "SHE -> HERSELF" }
    ]
  },
  {
    id: 5,
    wingId: "clockwork_hall",
    wingIndex: 0,
    layerIndex: 4,
    fossilName: "Jawbone & Chomp Pistons",
    prompt: "Ben could have a shower by ______ when he was six.",
    tokens: [
      { id: "t1", text: "Ben" },
      { id: "t2", text: "could have a shower" },
      { id: "t3", text: "by" },
      { id: "b1", text: "______", blankIndex: 0 },
      { id: "t4", text: "when he was six." }
    ],
    options: ["himself", "herself", "myself", "itself"],
    answerIndex: 0,
    ruleTag: "REFLEXIVE: HE -> HIMSELF",
    explanation: "The subject is Ben (he), so the matching reflexive pronoun is himself.",
    runeLinks: [
      { fromId: "t1", toId: "b1", color: "#ff8ad8", label: "BEN (HE) -> HIMSELF" }
    ]
  },
  {
    id: 6,
    wingId: "clockwork_hall",
    wingIndex: 0,
    layerIndex: 5,
    fossilName: "Emerald Optical Crown",
    prompt: "She could not speak English ______ she was four years old.",
    tokens: [
      { id: "t1", text: "She could not speak English" },
      { id: "b1", text: "______", blankIndex: 0 },
      { id: "t2", text: "she was four years old." }
    ],
    options: ["what", "where", "when", "why"],
    answerIndex: 2,
    ruleTag: "TIME CLAUSE: WHEN",
    explanation: "We use when to connect a past ability (She could not speak English) with the age or time (she was four years old).",
    runeLinks: [
      { fromId: "t1", toId: "b1", color: "#5ef2ff", label: "PAST ABILITY" },
      { fromId: "t2", toId: "b1", color: "#ffd257", label: "AGE / TIME -> WHEN" }
    ]
  },
  {
    id: 7,
    wingId: "crystal_grotto",
    wingIndex: 1,
    layerIndex: 0,
    fossilName: "Limestone Grotto Plinth",
    prompt: "Eric and Lily ______ climb the stairs when they ______ five.",
    tokens: [
      { id: "t1", text: "Eric and Lily" },
      { id: "b1", text: "______", blankIndex: 0 },
      { id: "t2", text: "climb the stairs when" },
      { id: "t3", text: "they" },
      { id: "b2", text: "______", blankIndex: 1 },
      { id: "t4", text: "five." }
    ],
    options: ["can / are", "could / was", "could / were", "couldn't / was"],
    answerIndex: 2,
    ruleTag: "PAST: COULD + WERE",
    explanation: "When they were five is in the past, so we use could for past ability and were with the plural pronoun they.",
    runeLinks: [
      { fromId: "t1", toId: "b1", color: "#5ef2ff", label: "PAST ABILITY -> COULD" },
      { fromId: "t3", toId: "b2", color: "#ff8ad8", label: "PLURAL THEY -> WERE" }
    ]
  },
  {
    id: 8,
    wingId: "crystal_grotto",
    wingIndex: 1,
    layerIndex: 1,
    fossilName: "Segmented Mineral Legs",
    prompt: "The little puppy is clever. It can eat its food by ______.",
    tokens: [
      { id: "t1", text: "The little puppy is clever." },
      { id: "t2", text: "It" },
      { id: "t3", text: "can eat its food by" },
      { id: "b1", text: "______", blankIndex: 0 },
      { id: "t4", text: "." }
    ],
    options: ["himself", "herself", "itself", "myself"],
    answerIndex: 2,
    ruleTag: "REFLEXIVE: IT -> ITSELF",
    explanation: "For an animal or thing referred to as It, the matching reflexive pronoun is itself.",
    runeLinks: [
      { fromId: "t2", toId: "b1", color: "#ff8ad8", label: "ANIMAL (IT) -> ITSELF" }
    ]
  },
  {
    id: 9,
    wingId: "crystal_grotto",
    wingIndex: 1,
    layerIndex: 2,
    fossilName: "Obsidian Lower Carapace",
    prompt: "Sam and Lucy could go to school by ______ when they were eight.",
    tokens: [
      { id: "t1", text: "Sam and Lucy" },
      { id: "t2", text: "could go to school by" },
      { id: "b1", text: "______", blankIndex: 0 },
      { id: "t3", text: "when" },
      { id: "t4", text: "they" },
      { id: "t5", text: "were eight." }
    ],
    options: ["himself", "herself", "ourselves", "themselves"],
    answerIndex: 3,
    ruleTag: "PLURAL: THEY -> THEMSELVES",
    explanation: "Sam and Lucy (they) is plural, so the matching reflexive pronoun is themselves.",
    runeLinks: [
      { fromId: "t1", toId: "b1", color: "#ff8ad8", label: "SAM & LUCY -> THEMSELVES" },
      { fromId: "t4", toId: "b1", color: "#ffd257", label: "THEY" }
    ]
  },
  {
    id: 10,
    wingId: "crystal_grotto",
    wingIndex: 1,
    layerIndex: 3,
    fossilName: "Amethyst Dorsal Ridges",
    prompt: "Now we are nine years old. We can cook dinner ______ ourselves!",
    tokens: [
      { id: "t1", text: "Now we are nine years old. We can cook dinner" },
      { id: "b1", text: "______", blankIndex: 0 },
      { id: "t2", text: "ourselves!" }
    ],
    options: ["for", "with", "by", "on"],
    answerIndex: 2,
    ruleTag: "BY + REFLEXIVE = ALONE",
    explanation: "Use the preposition by before a reflexive pronoun (by ourselves) to mean alone or without help from anyone else.",
    runeLinks: [
      { fromId: "b1", toId: "t2", color: "#5effb0", label: "BY + OURSELVES = ALONE" }
    ]
  },
  {
    id: 11,
    wingId: "crystal_grotto",
    wingIndex: 1,
    layerIndex: 4,
    fossilName: "Turquoise Cephalon Shield",
    prompt: "I ______ finish the test yesterday because it was very difficult.",
    tokens: [
      { id: "t1", text: "I" },
      { id: "b1", text: "______", blankIndex: 0 },
      { id: "t2", text: "finish the test" },
      { id: "t3", text: "yesterday" },
      { id: "t4", text: "because it was" },
      { id: "t5", text: "very difficult." }
    ],
    options: ["can't", "couldn't", "could", "cannot"],
    answerIndex: 1,
    ruleTag: "YESTERDAY: COULDN'T",
    explanation: "Yesterday places the sentence in the past, and because it was very difficult shows inability, requiring couldn't.",
    runeLinks: [
      { fromId: "t3", toId: "b1", color: "#ffd257", label: "YESTERDAY -> PAST" },
      { fromId: "t5", toId: "b1", color: "#5ef2ff", label: "DIFFICULT -> COULDN'T" }
    ]
  },
  {
    id: 12,
    wingId: "crystal_grotto",
    wingIndex: 1,
    layerIndex: 5,
    fossilName: "Bioluminescent Antennae",
    prompt: "A: ______ you swim when you were six, Mum?  B: Yes, I could.",
    tokens: [
      { id: "t1", text: "A:" },
      { id: "b1", text: "______", blankIndex: 0 },
      { id: "t2", text: "you swim" },
      { id: "t3", text: "when you were six," },
      { id: "t4", text: "Mum?  B:" },
      { id: "t5", text: "Yes, I could." }
    ],
    options: ["Can", "Do", "Could", "Did"],
    answerIndex: 2,
    ruleTag: "PAST QUESTION: COULD YOU",
    explanation: "When you were six asks about past ability, and the short answer Yes, I could confirms the question starts with Could.",
    runeLinks: [
      { fromId: "t3", toId: "b1", color: "#ffd257", label: "PAST AGE" },
      { fromId: "t5", toId: "b1", color: "#5ef2ff", label: "ANSWER: COULD" }
    ]
  },
  {
    id: 13,
    wingId: "shogun_pavilion",
    wingIndex: 2,
    layerIndex: 0,
    fossilName: "Cedar Armor Stand",
    prompt: "A: Hi, Connie! Did you enjoy flying on the plane by ______?  B: Yes, I did!",
    tokens: [
      { id: "t1", text: "A: Hi," },
      { id: "t2", text: "Connie!" },
      { id: "t3", text: "Did" },
      { id: "t4", text: "you" },
      { id: "t5", text: "enjoy flying on the plane by" },
      { id: "b1", text: "______", blankIndex: 0 },
      { id: "t6", text: "?  B: Yes, I did!" }
    ],
    options: ["yourself", "yourselves", "herself", "myself"],
    answerIndex: 0,
    ruleTag: "SINGULAR YOU -> YOURSELF",
    explanation: "Connie is one person (singular you), so the correct reflexive pronoun is yourself.",
    runeLinks: [
      { fromId: "t2", toId: "t4", color: "#ffd257", label: "1 PERSON" },
      { fromId: "t4", toId: "b1", color: "#ff8ad8", label: "SINGULAR YOU -> YOURSELF" }
    ]
  },
  {
    id: 14,
    wingId: "shogun_pavilion",
    wingIndex: 2,
    layerIndex: 1,
    fossilName: "Iron Greaves & Kusazuri",
    prompt: "\"Children! You should finish your homework by ______,\" says Miss Lee.",
    tokens: [
      { id: "t1", text: "\"Children!" },
      { id: "t2", text: "You" },
      { id: "t3", text: "should finish your homework by" },
      { id: "b1", text: "______", blankIndex: 0 },
      { id: "t4", text: ",\" says Miss Lee." }
    ],
    options: ["yourself", "yourselves", "themselves", "ourselves"],
    answerIndex: 1,
    ruleTag: "PLURAL YOU -> YOURSELVES",
    explanation: "Miss Lee is speaking to Children (plural you), so the plural reflexive pronoun yourselves is required.",
    runeLinks: [
      { fromId: "t1", toId: "b1", color: "#ffd257", label: "CHILDREN (PLURAL)" },
      { fromId: "t2", toId: "b1", color: "#ff8ad8", label: "PLURAL YOU -> YOURSELVES" }
    ]
  },
  {
    id: 15,
    wingId: "shogun_pavilion",
    wingIndex: 2,
    layerIndex: 2,
    fossilName: "Crimson Lacquer Cuirass",
    prompt: "Simon and I are ten now, so we can go home by ______ after school.",
    tokens: [
      { id: "t1", text: "Simon and I" },
      { id: "t2", text: "are ten now, so" },
      { id: "t3", text: "we" },
      { id: "t4", text: "can go home by" },
      { id: "b1", text: "______", blankIndex: 0 },
      { id: "t5", text: "after school." }
    ],
    options: ["themselves", "yourselves", "ourselves", "myself"],
    answerIndex: 2,
    ruleTag: "SIMON AND I = OURSELVES",
    explanation: "Simon and I equals we, so the matching reflexive pronoun is ourselves.",
    runeLinks: [
      { fromId: "t1", toId: "t3", color: "#ffd257", label: "SIMON + I = WE" },
      { fromId: "t3", toId: "b1", color: "#ff8ad8", label: "WE -> OURSELVES" }
    ]
  },
  {
    id: 16,
    wingId: "shogun_pavilion",
    wingIndex: 2,
    layerIndex: 3,
    fossilName: "Pauldrons & Katana Mount",
    prompt: "When he was six, Ken could ______ e-mails by ______.",
    tokens: [
      { id: "t1", text: "When he was six," },
      { id: "t2", text: "Ken" },
      { id: "t3", text: "could" },
      { id: "b1", text: "______", blankIndex: 0 },
      { id: "t4", text: "e-mails by" },
      { id: "b2", text: "______", blankIndex: 1 },
      { id: "t5", text: "." }
    ],
    options: ["sent / himself", "send / myself", "send / himself", "sends / himself"],
    answerIndex: 2,
    ruleTag: "COULD + BASE & HIMSELF",
    explanation: "Use the base verb send after could, and himself to match the male subject Ken (he).",
    runeLinks: [
      { fromId: "t3", toId: "b1", color: "#5ef2ff", label: "COULD + SEND" },
      { fromId: "t2", toId: "b2", color: "#ff8ad8", label: "KEN -> HIMSELF" }
    ]
  },
  {
    id: 17,
    wingId: "shogun_pavilion",
    wingIndex: 2,
    layerIndex: 4,
    fossilName: "Mempo Mask & Kabuto",
    prompt: "Five years ago, my little brothers couldn't do up their buttons by ______, so Mum helped ______.",
    tokens: [
      { id: "t1", text: "Five years ago," },
      { id: "t2", text: "my little brothers" },
      { id: "t3", text: "couldn't do up their buttons by" },
      { id: "b1", text: "______", blankIndex: 0 },
      { id: "t4", text: ", so Mum" },
      { id: "t5", text: "helped" },
      { id: "b2", text: "______", blankIndex: 1 },
      { id: "t6", text: "." }
    ],
    options: ["themselves / they", "themselves / them", "himself / him", "ourselves / us"],
    answerIndex: 1,
    ruleTag: "REFLEXIVE VS OBJECT PRONOUN",
    explanation: "My little brothers (they) takes the reflexive pronoun themselves after by, and the object pronoun them after the verb helped.",
    runeLinks: [
      { fromId: "t2", toId: "b1", color: "#ff8ad8", label: "BY -> THEMSELVES" },
      { fromId: "t5", toId: "b2", color: "#5effb0", label: "VERB + OBJECT -> THEM" }
    ]
  },
  {
    id: 18,
    wingId: "shogun_pavilion",
    wingIndex: 2,
    layerIndex: 5,
    fossilName: "Golden Dragon Crest",
    prompt: "Yesterday Dad took ______ to Water World. We saw some dolphins and they waved to ______.",
    tokens: [
      { id: "t1", text: "Yesterday Dad" },
      { id: "t2", text: "took" },
      { id: "b1", text: "______", blankIndex: 0 },
      { id: "t3", text: "to Water World. We saw some dolphins and they waved" },
      { id: "t4", text: "to" },
      { id: "b2", text: "______", blankIndex: 1 },
      { id: "t5", text: "." }
    ],
    options: ["we / us", "us / us", "ourselves / we", "us / ourselves"],
    answerIndex: 1,
    ruleTag: "OBJECT PRONOUNS: US / US",
    explanation: "Both blanks follow a verb or preposition (took and to), so both require the object pronoun us (not subject we or reflexive ourselves).",
    runeLinks: [
      { fromId: "t2", toId: "b1", color: "#5effb0", label: "TOOK + OBJECT (US)" },
      { fromId: "t4", toId: "b2", color: "#5ef2ff", label: "TO + OBJECT (US)" }
    ]
  },
  {
    id: 19,
    wingId: "amber_rotunda",
    wingIndex: 3,
    layerIndex: 0,
    fossilName: "Marble Star Plinth",
    prompt: "I could not eat a whole 'Jumbo Ice Cream' ______, so I shared one with Winnie.",
    tokens: [
      { id: "t1", text: "I" },
      { id: "t2", text: "could not eat a whole 'Jumbo Ice Cream'" },
      { id: "b1", text: "______", blankIndex: 0 },
      { id: "t3", text: ", so I" },
      { id: "t4", text: "shared" },
      { id: "t5", text: "one with Winnie." }
    ],
    options: ["by me", "myself", "by myself", "by yourself"],
    answerIndex: 2,
    ruleTag: "BY + REFLEXIVE: BY MYSELF",
    explanation: "To express doing something alone without help, use by + reflexive pronoun (by myself) matching the subject I.",
    runeLinks: [
      { fromId: "t1", toId: "b1", color: "#ff8ad8", label: "I -> BY MYSELF" },
      { fromId: "t4", toId: "b1", color: "#ffd257", label: "NOT ALONE -> SHARED" }
    ]
  },
  {
    id: 20,
    wingId: "amber_rotunda",
    wingIndex: 3,
    layerIndex: 1,
    fossilName: "Rear Paddle Fins",
    prompt: "Mrs Chow ______ to play badminton when she ______ five, and she even ______ some competitions!",
    tokens: [
      { id: "t1", text: "Mrs Chow" },
      { id: "b1", text: "______", blankIndex: 0 },
      { id: "t2", text: "to play badminton when" },
      { id: "t3", text: "she" },
      { id: "b2", text: "______", blankIndex: 1 },
      { id: "t4", text: "five, and she even" },
      { id: "b3", text: "______", blankIndex: 2 },
      { id: "t5", text: "some competitions!" }
    ],
    options: [
      "learns / is / enters",
      "learnt / was / entered",
      "could learnt / was / entered",
      "learnt / were / entered"
    ],
    answerIndex: 1,
    ruleTag: "PAST NARRATIVE CHAIN",
    explanation: "All three actions happened in the past (when she was five), requiring simple past forms: learnt, singular was (with she), and entered.",
    runeLinks: [
      { fromId: "t1", toId: "b1", color: "#5ef2ff", label: "PAST -> LEARNT" },
      { fromId: "t3", toId: "b2", color: "#ff8ad8", label: "SHE -> WAS" },
      { fromId: "t4", toId: "b3", color: "#ffd257", label: "PAST -> ENTERED" }
    ]
  },
  {
    id: 21,
    wingId: "amber_rotunda",
    wingIndex: 3,
    layerIndex: 2,
    fossilName: "Brass Celestial Orrery",
    prompt: "Two years ago, Tom ______ tie his shoelaces by ______, ______ he can do it easily now!",
    tokens: [
      { id: "t1", text: "Two years ago," },
      { id: "t2", text: "Tom" },
      { id: "b1", text: "______", blankIndex: 0 },
      { id: "t3", text: "tie his shoelaces by" },
      { id: "b2", text: "______", blankIndex: 1 },
      { id: "t4", text: "," },
      { id: "b3", text: "______", blankIndex: 2 },
      { id: "t5", text: "he can do it easily now!" }
    ],
    options: [
      "can't / himself / and",
      "couldn't / himself / but",
      "couldn't / myself / so",
      "didn't / himself / or"
    ],
    answerIndex: 1,
    ruleTag: "PAST VS NOW CONTRAST",
    explanation: "Two years ago requires past couldn't; Tom takes himself; and but contrasts past inability with present ability (he can do it easily now).",
    runeLinks: [
      { fromId: "t1", toId: "b1", color: "#ffd257", label: "AGO -> COULDN'T" },
      { fromId: "t2", toId: "b2", color: "#ff8ad8", label: "TOM -> HIMSELF" },
      { fromId: "t5", toId: "b3", color: "#5effb0", label: "CONTRAST -> BUT" }
    ]
  },
  {
    id: 22,
    wingId: "amber_rotunda",
    wingIndex: 3,
    layerIndex: 3,
    fossilName: "Articulated Spine Arch",
    prompt: "Look at the stray cat! Nobody feeds ______. It catches fish in the river ______.",
    tokens: [
      { id: "t1", text: "Look at the stray cat! Nobody" },
      { id: "t2", text: "feeds" },
      { id: "b1", text: "______", blankIndex: 0 },
      { id: "t3", text: "." },
      { id: "t4", text: "It" },
      { id: "t5", text: "catches fish in the river" },
      { id: "b2", text: "______", blankIndex: 1 },
      { id: "t6", text: "." }
    ],
    options: [
      "it / by it",
      "itself / by itself",
      "it / by itself",
      "its / itself"
    ],
    answerIndex: 2,
    ruleTag: "OBJECT IT VS BY ITSELF",
    explanation: "After the verb feeds, use the object pronoun it; at the end of the sentence, use by itself to show the cat catches fish without help.",
    runeLinks: [
      { fromId: "t2", toId: "b1", color: "#5effb0", label: "VERB + OBJECT -> IT" },
      { fromId: "t4", toId: "b2", color: "#ff8ad8", label: "IT -> BY ITSELF" }
    ]
  },
  {
    id: 23,
    wingId: "amber_rotunda",
    wingIndex: 3,
    layerIndex: 4,
    fossilName: "Front Hydro-Flippers",
    prompt: "Which sentence is CORRECT?",
    tokens: [
      { id: "t1", text: "Which sentence is" },
      { id: "t2", text: "CORRECT" },
      { id: "t3", text: "? Inspect all four carved tablets with the X-Ray Loupe!" }
    ],
    options: [
      "Judy could not flew a kite when she was three.",
      "When you were a baby, you couldn't walked or talked.",
      "David could not speak English when he was four.",
      "He could packed his school bag when he was six."
    ],
    answerIndex: 2,
    ruleTag: "PROOF CHECK: COULD + BASE VERB",
    explanation: "Could not is properly followed by the base verb speak. (A wrongly uses flew; B wrongly uses walked or talked; D wrongly uses packed.)",
    runeLinks: [
      { fromId: "t1", toId: "t2", color: "#5ef2ff", label: "BASE VERB AFTER COULD NOT" }
    ],
    optionDiagnostics: [
      "FAULT: 'flew' -> must be base verb 'fly'",
      "FAULT: 'walked or talked' -> must be 'walk or talk'",
      "VALID: 'could not speak' uses base verb!",
      "FAULT: 'packed' -> must be base verb 'pack'"
    ]
  },
  {
    id: 24,
    wingId: "amber_rotunda",
    wingIndex: 3,
    layerIndex: 5,
    fossilName: "Swan-Neck & Dragon Skull",
    prompt: "Which sentence is CORRECT?",
    tokens: [
      { id: "t1", text: "Which sentence is" },
      { id: "t2", text: "CORRECT" },
      { id: "t3", text: "? Check subject-to-reflexive agreement!" }
    ],
    options: [
      "Boys and girls, please tidy your desks by yourself.",
      "My sister and I can wash our faces by themselves now.",
      "I carried the heavy shopping bags by himself yesterday.",
      "Jane learnt to play the violin by herself last year."
    ],
    answerIndex: 3,
    ruleTag: "PROOF CHECK: SUBJECT-REFLEXIVE",
    explanation: "Jane (she) properly matches by herself. (A should be yourselves for Boys and girls; B should be ourselves for My sister and I; C should be myself for I.)",
    runeLinks: [
      { fromId: "t1", toId: "t2", color: "#ff8ad8", label: "SUBJECT MATCHES REFLEXIVE" }
    ],
    optionDiagnostics: [
      "FAULT: 'Boys and girls' -> needs 'yourselves'",
      "FAULT: 'My sister and I' -> needs 'ourselves'",
      "FAULT: 'I' -> needs 'by myself'",
      "VALID: 'Jane' properly matches 'by herself'!"
    ]
  },
  {
    id: 25,
    wingId: "amber_rotunda",
    wingIndex: 3,
    layerIndex: 6,
    fossilName: "Solar Amber Heart-Core",
    prompt: "Which sentence is CORRECT?",
    tokens: [
      { id: "t1", text: "Which sentence is" },
      { id: "t2", text: "CORRECT" },
      { id: "t3", text: "? Final Master Curator Verification!" }
    ],
    options: [
      "Winnie and I wanted to feed the shark by ourselves, but Dad said we were too young.",
      "Could you swam when you was six years old?",
      "Mum ate a whole cake by her, so Dad helped she wash the plate.",
      "When Sam was one, he couldn't did up his buttons by himself."
    ],
    answerIndex: 0,
    ruleTag: "MASTER GRAMMAR PROOF",
    explanation: "Winnie and I (we) properly matches by ourselves, and the past tense verbs (wanted, said, were) are used accurately. (B should be Could you swim and you were; C should be by herself and helped her; D should be couldn't do up.)",
    runeLinks: [
      { fromId: "t1", toId: "t2", color: "#ffd257", label: "WE -> OURSELVES + PAST TENSE" }
    ],
    optionDiagnostics: [
      "VALID: 'Winnie and I -> by ourselves' + past verbs!",
      "FAULT: 'swam / you was' -> 'swim / you were'",
      "FAULT: 'by her / helped she' -> 'by herself / her'",
      "FAULT: 'did up' -> 'couldn't do up'"
    ]
  }
];
