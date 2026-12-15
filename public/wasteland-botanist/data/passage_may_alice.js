// passage_may_alice.js - Archival Seed & Trader Journal #01: "May and Alice" (10 Verbatim P.3 Questions)
// Strict Zero-SVG, Zero-Emoji module

export const HEIRLOOM_CATALOG = [
  {
    id: "seed_sun_clover",
    name: "Sun-Glass Clover",
    code: "HLM-01",
    rarity: "RARE CULTIVAR",
     unlockedAtQuestion: 2,
    palette: ["#34d399", "#fde047"],
    perk: "Passive Resonance: Highlights pronoun and reason paragraphs on inference stages."
  },
  {
    id: "seed_amber_fern",
    name: "Amber Dew-Fern",
    code: "HLM-02",
    rarity: "ANCIENT SPORE",
    unlockedAtQuestion: 4,
    palette: ["#fbbf24", "#10b981"],
    perk: "Passive Resonance: Reveals cause-and-effect clue notes on 'Why' inference locks."
  },
  {
    id: "seed_rosehip_bloom",
    name: "Pink Paper-Rosehip",
    code: "HLM-03",
    rarity: "HEIRLOOM GRAFT",
    unlockedAtQuestion: 5,
    palette: ["#f472b6", "#4ade80"],
    perk: "Passive Resonance: Decodes feeling & tone context clues on vocabulary inference stages."
  },
  {
    id: "seed_indigo_pod",
    name: "Indigo Canopy Pod",
    code: "HLM-04",
    rarity: "VAULT RELIC",
    unlockedAtQuestion: 7,
    palette: ["#60a5fa", "#34d399"],
    perk: "Passive Resonance: Stabilizes greenhouse root sensors across all P.3 archive passages."
  },
  {
    id: "seed_eden_lotus",
    name: "Eden Heart-Lotus",
    code: "HLM-05",
    rarity: "MYTHIC SEED",
    unlockedAtQuestion: 10,
    palette: ["#fde047", "#2dd4bf"],
    perk: "Passive Resonance: Full Biosphere Crown unlocked -- grants maximum passive inference resonance."
  }
];

export const BIOME_PLOTS = [
  {
    index: 0,
    id: "plot_moss_nursery",
    name: "Dew-Moss Nursery Bed",
    sectorCode: "PLOT 01 // NORTH BED",
    cropType: "moss",
    soilColor: "#3f6212",
    accentColor: "#84cc16",
    xPct: 0.16,
    yPct: 0.72,
    summary: "Nitrogen-fixing cushion moss detoxifies the top layer of ash."
  },
  {
    index: 1,
    id: "plot_ruler_reed",
    name: "Sun-Reed Drafting Terrace",
    sectorCode: "PLOT 02 // WEST TERRACE",
    cropType: "reed",
    soilColor: "#365314",
    accentColor: "#bef264",
    xPct: 0.28,
    yPct: 0.63,
    summary: "Straight golden reeds filter dust winds and stabilize dry ridges."
  },
  {
    index: 2,
    id: "plot_thyme_hedge",
    name: "Silver-Thyme Border Hedge",
    sectorCode: "PLOT 03 // WEST PERIMETER",
    cropType: "shrub",
    soilColor: "#14532d",
    accentColor: "#4ade80",
    xPct: 0.12,
    yPct: 0.56,
    summary: "Hardy aromatic shrubs anchor loose topsoil against erosion."
  },
  {
    index: 3,
    id: "plot_dew_fern",
    name: "Rain-Calendar Fern Hollow",
    sectorCode: "PLOT 04 // AQUEDUCT BANK",
    cropType: "fern",
    soilColor: "#064e3b",
    accentColor: "#34d399",
    xPct: 0.37,
    yPct: 0.77,
    summary: "Broad fronds condense morning mist directly into the cistern channels."
  },
  {
    index: 4,
    id: "plot_pink_blossom",
    name: "Pink Blossom Paper-Arbor",
    sectorCode: "PLOT 05 // CENTRAL ARBOR",
    cropType: "pink_flower",
    soilColor: "#166534",
    accentColor: "#f472b6",
    xPct: 0.52,
    yPct: 0.74,
    summary: "Vivid pink nectar blooms attract surviving wild honey-pollinators."
  },
  {
    index: 5,
    id: "plot_indigo_lupine",
    name: "Cobalt Lupine Shelter Belt",
    sectorCode: "PLOT 06 // EAST RIDGE",
    cropType: "blue_lupine",
    soilColor: "#1e3a8a",
    accentColor: "#60a5fa",
    xPct: 0.68,
    yPct: 0.64,
    summary: "Deep taproots draw clean groundwater beneath the blue ridge."
  },
  {
    index: 6,
    id: "plot_gold_marigold",
    name: "Golden Marigold Shield Plot",
    sectorCode: "PLOT 07 // SOUTH BED",
    cropType: "marigold",
    soilColor: "#713f12",
    accentColor: "#facc15",
    xPct: 0.64,
    yPct: 0.79,
    summary: "Companion marigolds repel root blight across neighboring beds."
  },
  {
    index: 7,
    id: "plot_nectar_clover",
    name: "Sunbeam Nectar Meadow",
    sectorCode: "PLOT 08 // EAST MEADOW",
    cropType: "meadow",
    soilColor: "#14532d",
    accentColor: "#a3e635",
    xPct: 0.81,
    yPct: 0.72,
    summary: "Pollinator meadow hums with restored life and rich humus."
  },
  {
    index: 8,
    id: "plot_bamboo_grove",
    name: "Emerald Canopy Windbreak",
    sectorCode: "PLOT 09 // OUTER GROVE",
    cropType: "grove",
    soilColor: "#065f46",
    accentColor: "#10b981",
    xPct: 0.86,
    yPct: 0.57,
    summary: "Tall emerald canopy trees cool the entire outpost microclimate."
  },
  {
    index: 9,
    id: "plot_eden_orchard",
    name: "Eden Biosphere Heart-Tree",
    sectorCode: "PLOT 10 // SANCTUARY CORE",
    cropType: "heart_tree",
    soilColor: "#0f766e",
    accentColor: "#2dd4bf",
    xPct: 0.49,
    yPct: 0.56,
    summary: "Full ecological restoration achieved -- clean water and fertile soil unlocked."
  }
];

export const MAY_ALICE_EXPEDITION = {
  id: "exp_01_may_and_alice",
  code: "ARCHIVE-01",
  title: "May and Alice",
  subTitle: "Recovered Pre-Blight Schoolhouse Seed & Friendship Diary // Sector 03",
  difficulty: "P.3 CLOSE READING // 10 SEED-VAULT STAGES",
  brief:
    "Lead Greenhouse Outpost Demeter! Study the surviving pre-blight diary 'May and Alice' to verify each seed-vault code. Tap proving evidence sentences to unlatch planting choices, conserve Freshwater Rations against 2-second Soil Contamination lockouts, and grow 10 living biomes across the wasteland.",
  paragraphs: [
    {
      id: "p1",
      zoneLabel: "JOURNAL ENTRY 01 // CLASSROOM IDEAS",
      sentences: [
        { id: "s1", text: "May and Alice are in the same class." },
        { id: "s2", text: "Alice always has a lot of fun ideas and makes her classmates happy." },
        { id: "s3", text: "She teaches them how to use pencils and rulers to draw pictures on their erasers." },
        { id: "s4", text: "They all have fun." },
        { id: "s5", text: "May tells Alice to draw on notebooks, but she does not listen." }
      ]
    },
    {
      id: "p2",
      zoneLabel: "JOURNAL ENTRY 02 // THE SECRET BIRTHDAY BOX",
      sentences: [
        { id: "s6", text: "May knows Alice's birthday is next week." },
        { id: "s7", text: "Today, she prepares a pink paper flower and a yellow birthday card." },
        { id: "s8", text: "Then, she puts them in a big green box." },
        { id: "s9", text: "She hides the box behind her blue school bag because she does not want Alice to know." }
      ]
    },
    {
      id: "p3",
      zoneLabel: "JOURNAL ENTRY 03 // RECESS GIFT PROMISE",
      sentences: [
        { id: "s10", text: "At recess, Alice sees the box." },
        { id: "s11", text: "She asks May to open it." },
        { id: "s12", text: "May says, \"This is my birthday gift for you. I plan to give it to you tomorrow.\"" },
        { id: "s13", text: "Alice is pleased and says, \"Thank you! You are my good friend.\"" }
      ]
    }
  ],
  questions: [
    {
      id: "q1",
      number: 1,
      plotIndex: 0,
      biomeName: "DEW-MOSS NURSERY BED",
      vaultLabel: "SEED VAULT 01 // PRONOUN SOIL LOCK",
      botanicalDirective: "CLIMATE TOLERANCE CHECK: Verify who 'them' refers to before unlatching Dew-Moss spores.",
      skill: "Pronoun Reference",
      isInference: true,
      passiveHintParagraphId: "p1",
      passiveHintText:
        "HEIRLOOM RESONANCE: Check Entry 01 right before 'She teaches them' -- who does Alice make happy?",
      prompt: "The word 'them' refers to ______.",
      requiredSentenceIds: ["s2"],
      anyOfSentenceIds: ["s2", "s3"],
      redHerrings: {
        s1: "That says May and Alice are in the same class, not who Alice teaches.",
        s5: "That sentence is about drawing on notebooks. Look earlier in Entry 01 for who Alice makes happy and teaches!",
        s8: "Entry 02 also uses 'them' for the gift items, but Question 1 asks about 'She teaches them' in Entry 01!"
      },
      options: ["May and Alice", "Alice's classmates", "pencils", "erasers"],
      correctIndex: 1,
      explanation:
        "In Entry 01, Alice makes 'her classmates' happy and teaches 'them' how to draw pictures, so 'them' refers to Alice's classmates."
    },
    {
      id: "q2",
      number: 2,
      plotIndex: 1,
      biomeName: "SUN-REED DRAFTING TERRACE",
      vaultLabel: "SEED VAULT 02 // GRAFTING TOOL LOCK",
      botanicalDirective: "POLLINATOR & TOOL SURVEY: Tap the exact sentence naming the tools Alice uses to draw.",
      skill: "Literal Detail",
      isInference: false,
      prompt: "What does Alice use to draw pictures?",
      requiredSentenceIds: ["s3"],
      redHerrings: {
        s2: "That says Alice has fun ideas, not which tools she uses to draw pictures.",
        s5: "May mentions notebooks, but read the sentence telling what Alice actually uses to draw!"
      },
      options: [
        "pencils and rulers",
        "pencils and erasers",
        "rulers and notebooks",
        "erasers and notebooks"
      ],
      correctIndex: 0,
      heirloomRewardId: "seed_sun_clover",
      explanation:
        "Sentence 3 states: 'She teaches them how to use pencils and rulers to draw pictures on their erasers.' Erasers are what they draw ON, while pencils and rulers are what they USE."
    },
    {
      id: "q3",
      number: 3,
      plotIndex: 2,
      biomeName: "SILVER-THYME BORDER HEDGE",
      vaultLabel: "SEED VAULT 03 // TOXICITY WARNING LOCK",
      botanicalDirective: "SOIL RESISTANCE CHECK: Tap the sentence proving what Alice does NOT do.",
      skill: "Literal Detail",
      isInference: false,
      prompt: "Alice does not ______.",
      requiredSentenceIds: ["s5"],
      redHerrings: {
        s2: "Sentence 2 tells what Alice always does, not what she does NOT do.",
        s4: "Sentence 4 says 'They all have fun.' Look right below it for 'does not'!"
      },
      options: ["feel happy", "have fun", "help her classmates", "listen to May"],
      correctIndex: 3,
      explanation:
        "Sentence 5 states: 'May tells Alice to draw on notebooks, but she does not listen.' So Alice does not listen to May."
    },
    {
      id: "q4",
      number: 4,
      plotIndex: 3,
      biomeName: "RAIN-CALENDAR FERN HOLLOW",
      vaultLabel: "SEED VAULT 04 // SEASONAL TIMING LOCK",
      botanicalDirective: "PLANTING CALENDAR CHECK: Tap the sentence specifying when Alice's birthday is.",
      skill: "Literal Detail",
      isInference: false,
      prompt: "Alice's birthday is ______.",
      requiredSentenceIds: ["s6"],
      redHerrings: {
        s7: "'Today' is when May prepares the flower and card, not Alice's birthday!",
        s12: "'Tomorrow' is when May plans to give the gift, not the actual birthday timing in Entry 02!"
      },
      options: ["next week", "this week", "today", "tomorrow"],
      correctIndex: 0,
      heirloomRewardId: "seed_amber_fern",
      explanation: "Sentence 6 clearly states: 'May knows Alice's birthday is next week.'"
    },
    {
      id: "q5",
      number: 5,
      plotIndex: 4,
      biomeName: "PINK BLOSSOM PAPER-ARBOR",
      vaultLabel: "SEED VAULT 05 // PETAL PIGMENT LOCK",
      botanicalDirective: "POLLINATOR PIGMENT CHECK: Tap the sentence describing the colour of the paper flower.",
      skill: "Literal Detail",
      isInference: false,
      prompt: "What colour is the paper flower?",
      requiredSentenceIds: ["s7"],
      redHerrings: {
        s8: "Green is the colour of the big box, not the paper flower!",
        s9: "Blue is the colour of May's school bag, not the paper flower!"
      },
      options: ["blue", "green", "pink", "yellow"],
      correctIndex: 2,
      heirloomRewardId: "seed_rosehip_bloom",
      explanation:
        "Sentence 7 says: 'Today, she prepares a pink paper flower and a yellow birthday card.' The paper flower is pink."
    },
    {
      id: "q6",
      number: 6,
      plotIndex: 5,
      biomeName: "COBALT LUPINE SHELTER BELT",
      vaultLabel: "SEED VAULT 06 // SHADE SHELTER LOCK",
      botanicalDirective: "SHADE TOLERANCE CHECK: Tap the sentence showing where May hides the big green box.",
      skill: "Literal Detail",
      isInference: false,
      prompt: "May hides the box behind her ______.",
      requiredSentenceIds: ["s9"],
      redHerrings: {
        s8: "Sentence 8 tells us May puts the flower and card IN the box, not where she hides the box.",
        s10: "Sentence 10 says Alice sees the box at recess. Check Entry 02 for where May hid it!"
      },
      options: ["classmate", "notebooks", "pictures", "school bag"],
      correctIndex: 3,
      explanation:
        "Sentence 9 states: 'She hides the box behind her blue school bag because she does not want Alice to know.'"
    },
    {
      id: "q7",
      number: 7,
      plotIndex: 6,
      biomeName: "GOLDEN MARIGOLD SHIELD PLOT",
      vaultLabel: "SEED VAULT 07 // ROOT CAUSE LOCK",
      botanicalDirective: "CAUSE & TOXICITY CHECK: Tap the sentence explaining WHY May hides the box.",
      skill: "Cause and Effect",
      isInference: true,
      passiveHintParagraphId: "p2",
      passiveHintText:
        "HEIRLOOM RESONANCE: Scan Entry 02 for the connector word 'because' to verify May's exact reason.",
      prompt: "Why does May hide the box?",
      requiredSentenceIds: ["s9"],
      redHerrings: {
        s8: "Sentence 8 says the box is big and green, which is not the reason May hides it.",
        s11: "Alice asks to open it later at recess (Entry 03). Look in Entry 02 for why May hid it earlier!"
      },
      options: [
        "Alice wants to open the box.",
        "She does not want Alice to know.",
        "She wants to have fun.",
        "The box is big."
      ],
      correctIndex: 1,
      heirloomRewardId: "seed_indigo_pod",
      explanation:
        "Sentence 9 explains: 'She hides the box behind her blue school bag because she does not want Alice to know.'"
    },
    {
      id: "q8",
      number: 8,
      plotIndex: 7,
      biomeName: "SUNBEAM NECTAR MEADOW",
      vaultLabel: "SEED VAULT 08 // BIO-TONE INFERENCE LOCK",
      botanicalDirective: "POLLINATOR HARMONY CHECK: Tap the sentence showing Alice is 'pleased' to infer her feeling.",
      skill: "Vocabulary Inference",
      isInference: true,
      passiveHintParagraphId: "p3",
      passiveHintText:
        "HEIRLOOM RESONANCE: Check the final sentence of Entry 03 -- what does Alice say right after 'Alice is pleased'?",
      prompt: "Alice is pleased. How does she feel?",
      requiredSentenceIds: ["s13"],
      redHerrings: {
        s2: "Sentence 2 mentions making classmates happy, but tap the sentence in Entry 03 where Alice is 'pleased'!",
        s12: "That is what May says. Tap the next sentence showing Alice's reaction!"
      },
      options: ["happy", "naughty", "confused", "angry"],
      correctIndex: 0,
      explanation:
        "In Sentence 13, 'Alice is pleased and says, \"Thank you! You are my good friend.\"' Saying thank you warmly shows 'pleased' means happy."
    },
    {
      id: "q9",
      number: 9,
      plotIndex: 8,
      biomeName: "EMERALD CANOPY WINDBREAK",
      vaultLabel: "SEED VAULT 09 // DIRECT BIO-VERIFICATION (OPEN LATCH)",
      botanicalDirective: "TRUE STATEMENT AUDIT: Vault latches auto-opened! Compare all 4 statements with the diary.",
      skill: "True / False Statement",
      skipEvidence: true,
      isInference: false,
      prompt: "Which of the following is true?",
      requiredSentenceIds: [],
      options: [
        "May and Alice are classmates.",
        "Alice draws pictures on her notebooks.",
        "May's school bag is green.",
        "May gives the gift to Alice at recess."
      ],
      correctIndex: 0,
      explanation:
        "'May and Alice are in the same class' means they are classmates. (Alice draws on erasers, May's bag is blue, and May plans to give the gift tomorrow.)"
    },
    {
      id: "q10",
      number: 10,
      plotIndex: 9,
      biomeName: "EDEN BIOSPHERE HEART-TREE",
      vaultLabel: "SEED VAULT 10 // BLIGHT ANOMALY FILTER (OPEN LATCH)",
      botanicalDirective: "FALSE STATEMENT AUDIT: Vault latches auto-opened! Spot the statement that is NOT true.",
      skill: "True / False Statement",
      skipEvidence: true,
      isInference: false,
      prompt: "Which of the following is NOT true?",
      requiredSentenceIds: [],
      options: [
        "May makes a yellow birthday card for Alice.",
        "The box is big and green.",
        "Alice sees the box at recess.",
        "May opens the box for Alice at recess."
      ],
      correctIndex: 3,
      heirloomRewardId: "seed_eden_lotus",
      explanation:
        "Alice asks May to open the box at recess, and May says she plans to give it tomorrow -- May does NOT open the box at recess."
    }
  ]
};
