// prepositions_p3.js - Primary 3 English Grammar: Prepositions (in, on, at, from, to, under, into)
// Strict Zero-SVG, Zero-Emoji curriculum module

export const PREPOSITION_TAGS = ["in", "on", "at", "from", "to", "under", "into"];

export const WIRE_CHANNELS = [
  { index: 0, letter: "A", name: "CRIMSON WIRE", hex: "#ef4444", glow: "#fca5a5", dark: "#7f1d1d" },
  { index: 1, letter: "B", name: "COBALT WIRE", hex: "#38bdf8", glow: "#bae6fd", dark: "#0c4a6e" },
  { index: 2, letter: "C", name: "AMBER WIRE", hex: "#f59e0b", glow: "#fde68a", dark: "#78350f" },
  { index: 3, letter: "D", name: "EMERALD WIRE", hex: "#10b981", glow: "#a7f3d0", dark: "#064e3b" }
];

export const VAULT_SECTORS = [
  { id: 1, code: "SEC-01", title: "VAULT ANTECHAMBER", subtitle: "Circuits 01-05 // Position & Clock Time" },
  { id: 2, code: "SEC-02", title: "LASER CORRIDOR", subtitle: "Circuits 06-10 // Ranges, Movement & Days" },
  { id: 3, code: "SEC-03", title: "CIPHER CORE", subtitle: "Circuits 11-15 // Shade, Splash & Day/Night" },
  { id: 4, code: "SEC-04", title: "MAIN DETONATOR", subtitle: "Circuits 16-20 // Dates, Travel & Final Lock" }
];

export const PREPOSITION_CIRCUITS = [
  {
    id: 1,
    sector: 1,
    code: "NODE-01",
    before: "There are three sharp pencils",
    after: "my pencil case.",
    options: ["in", "on", "under", "to"],
    correctIndex: 0,
    answer: "in",
    prepositionTag: "in",
    ruleCategory: "Enclosed Container",
    explanation: "Use in when something is inside an enclosed container or space (such as a pencil case or box)."
  },
  {
    id: 2,
    sector: 1,
    code: "NODE-02",
    before: "Mum puts a bowl of fresh fruit",
    after: "the dining table.",
    options: ["into", "on", "at", "from"],
    correctIndex: 1,
    answer: "on",
    prepositionTag: "on",
    ruleCategory: "Flat Surface",
    explanation: "Use on when something is resting on top of a flat surface (the dining table)."
  },
  {
    id: 3,
    sector: 1,
    code: "NODE-03",
    before: "Tom wakes up",
    after: "seven o'clock every morning.",
    options: ["in", "on", "at", "to"],
    correctIndex: 2,
    answer: "at",
    prepositionTag: "at",
    ruleCategory: "Exact Clock Time",
    explanation: "Use at for exact clock times (e.g., at seven o'clock, at half past eight)."
  },
  {
    id: 4,
    sector: 1,
    code: "NODE-04",
    before: "Look! Our lazy cat is sleeping",
    after: "the sofa.",
    options: ["under", "into", "from", "to"],
    correctIndex: 0,
    answer: "under",
    prepositionTag: "under",
    ruleCategory: "Position Below",
    explanation: "Use under to show that something is directly below or beneath another object."
  },
  {
    id: 5,
    sector: 1,
    code: "NODE-05",
    before: "Every morning, Peter goes",
    after: "the library to read storybooks.",
    options: ["at", "on", "to", "under"],
    correctIndex: 2,
    answer: "to",
    prepositionTag: "to",
    ruleCategory: "Movement Destination",
    explanation: "Use to after movement verbs like go or walk to show the destination."
  },
  {
    id: 6,
    sector: 2,
    code: "NODE-06",
    before: "The art lesson is",
    after: "two o'clock to three o'clock.",
    options: ["at", "from", "in", "on"],
    correctIndex: 1,
    answer: "from",
    prepositionTag: "from",
    ruleCategory: "Time Range (from ... to)",
    explanation: "Use from ... to ... to show the starting time and ending time of an activity."
  },
  {
    id: 7,
    sector: 2,
    code: "NODE-07",
    before: "Please put all your storybooks",
    after: "your school bag before you leave.",
    options: ["at", "on", "into", "from"],
    correctIndex: 2,
    answer: "into",
    prepositionTag: "into",
    ruleCategory: "Movement Inside",
    explanation: "Use into to show movement from the outside to the inside of something (putting books from outside into a bag)."
  },
  {
    id: 8,
    sector: 2,
    code: "NODE-08",
    before: "We like eating ice cream and swimming",
    after: "summer.",
    options: ["on", "at", "under", "in"],
    correctIndex: 3,
    answer: "in",
    prepositionTag: "in",
    ruleCategory: "Seasons & Months",
    explanation: "Use in for seasons (in spring, in summer, in autumn, in winter) and months."
  },
  {
    id: 9,
    sector: 2,
    code: "NODE-09",
    before: "I have piano lessons",
    after: "Saturday afternoons.",
    options: ["in", "on", "at", "to"],
    correctIndex: 1,
    answer: "on",
    prepositionTag: "on",
    ruleCategory: "Days of the Week",
    explanation: "Use on for days of the week, even when paired with a part of the day (on Saturday afternoons)."
  },
  {
    id: 10,
    sector: 2,
    code: "NODE-10",
    before: "Many people are waiting for the bus",
    after: "the bus stop.",
    options: ["in", "under", "at", "into"],
    correctIndex: 2,
    answer: "at",
    prepositionTag: "at",
    ruleCategory: "Specific Point / Place",
    explanation: "Use at for a specific point or meeting place (at the bus stop, at the door)."
  },
  {
    id: 11,
    sector: 3,
    code: "NODE-11",
    before: "It is very hot today. Let's sit",
    after: "that big tree in the shade.",
    options: ["into", "under", "on", "to"],
    correctIndex: 1,
    answer: "under",
    prepositionTag: "under",
    ruleCategory: "Position Beneath",
    explanation: "Use under to show a position beneath the branches and shade of a tree."
  },
  {
    id: 12,
    sector: 3,
    code: "NODE-12",
    before: "The frog hopped off the rock and jumped",
    after: "the pond with a big splash!",
    options: ["into", "under", "on", "at"],
    correctIndex: 0,
    answer: "into",
    prepositionTag: "into",
    ruleCategory: "Entering Water / Space",
    explanation: "Use into to show movement entering a space or body of water (jumped into the pond)."
  },
  {
    id: 13,
    sector: 3,
    code: "NODE-13",
    before: "How long does it take to walk",
    after: "your home to the MTR station?",
    options: ["to", "at", "from", "in"],
    correctIndex: 2,
    answer: "from",
    prepositionTag: "from",
    ruleCategory: "Place Range (from ... to)",
    explanation: "Use from ... to ... to show the starting place (from your home) and the destination (to the MTR station)."
  },
  {
    id: 14,
    sector: 3,
    code: "NODE-14",
    before: "Mrs Chan usually waters the flowers in her garden",
    after: "the morning.",
    options: ["on", "at", "to", "in"],
    correctIndex: 3,
    answer: "in",
    prepositionTag: "in",
    ruleCategory: "Parts of the Day",
    explanation: "Use in with parts of the day (in the morning, in the afternoon, in the evening)."
  },
  {
    id: 15,
    sector: 3,
    code: "NODE-15",
    before: "Owls sleep during the day and hunt for food",
    after: "night.",
    options: ["in", "on", "at", "under"],
    correctIndex: 2,
    answer: "at",
    prepositionTag: "at",
    ruleCategory: "Fixed Time Phrase",
    explanation: "Unlike in the morning/afternoon/evening, we always say at night as a fixed time phrase."
  },
  {
    id: 16,
    sector: 4,
    code: "NODE-16",
    before: "Our school sports day is",
    after: "12th November this year.",
    options: ["in", "on", "at", "from"],
    correctIndex: 1,
    answer: "on",
    prepositionTag: "on",
    ruleCategory: "Calendar Dates",
    explanation: "Use on for specific calendar dates (on 12th November)."
  },
  {
    id: 17,
    sector: 4,
    code: "NODE-17",
    before: "Aunt Mary lives in Japan. We are going to fly",
    after: "Tokyo next month.",
    options: ["in", "at", "to", "under"],
    correctIndex: 2,
    answer: "to",
    prepositionTag: "to",
    ruleCategory: "Travel Destination",
    explanation: "Use to to show the destination of travel (fly to Tokyo)."
  },
  {
    id: 18,
    sector: 4,
    code: "NODE-18",
    before: "When the bell rings, all the pupils walk quietly",
    after: "the hall.",
    options: ["under", "on", "into", "at"],
    correctIndex: 2,
    answer: "into",
    prepositionTag: "into",
    ruleCategory: "Entering a Room",
    explanation: "Use into when people or things move from outside to the inside of a room or building (walk into the hall)."
  },
  {
    id: 19,
    sector: 4,
    code: "NODE-19",
    before: "The school library is open",
    after: "Monday to Friday.",
    options: ["on", "at", "in", "from"],
    correctIndex: 3,
    answer: "from",
    prepositionTag: "from",
    ruleCategory: "Day Range (from ... to)",
    explanation: "Use from ... to ... to show the beginning and end of a range of days (from Monday to Friday)."
  },
  {
    id: 20,
    sector: 4,
    code: "NODE-20",
    before: "Sam dropped his eraser. He looked",
    after: "his desk and found it next to his shoe.",
    options: ["into", "on", "under", "at"],
    correctIndex: 2,
    answer: "under",
    prepositionTag: "under",
    ruleCategory: "Beneath an Object",
    explanation: "Because the eraser was on the floor next to his shoe, it was beneath the desk (under his desk)."
  }
];
