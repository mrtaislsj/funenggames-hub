// Question Words: Multiple-Choice Quiz (25 Questions — Arranged Easy to Hard)
// Strictly progresses Q1 -> Q25 across the 6 Expedition Biomes!
const QUESTION_BANK = [
  // =========================================================================
  // ZONE 1: VIRIDIAN SUNLIT MEADOW (Easy — Spots 1–4)
  // =========================================================================
  {
    id: 1,
    biome: "forest",
    difficulty: "easy",
    skill: "Who",
    lineA: "______ is that girl?",
    lineB: "She is my sister, May.",
    highlight: "my sister, May",
    options: ["What", "Who", "Where", "When"],
    answer: 1,
    explanation: "We use Who to ask about a person (my sister, May)."
  },
  {
    id: 2,
    biome: "forest",
    difficulty: "easy",
    skill: "What",
    lineA: "______ is your name?",
    lineB: "My name is Tim.",
    highlight: "My name is Tim",
    options: ["What", "Who", "Where", "How"],
    answer: 0,
    explanation: "We use What to ask about a thing or name (Tim)."
  },
  {
    id: 3,
    biome: "forest",
    difficulty: "easy",
    skill: "Where",
    lineA: "______ is my school bag?",
    lineB: "It is under the chair.",
    highlight: "under the chair",
    options: ["When", "Who", "Where", "Why"],
    answer: 2,
    explanation: "We use Where to ask about a place or position (under the chair)."
  },
  {
    id: 4,
    biome: "forest",
    difficulty: "easy",
    skill: "How old",
    lineA: "______ are you?",
    lineB: "I am eight years old.",
    highlight: "eight years old",
    options: ["How many", "How old", "How", "Who"],
    answer: 1,
    explanation: "We use How old to ask about age (eight years old)."
  },

  // =========================================================================
  // ZONE 2: CERULEAN MISTY RIVERBANK (Easy+ — Spots 5–8)
  // =========================================================================
  {
    id: 5,
    biome: "river",
    difficulty: "easy",
    skill: "When",
    lineA: "______ is Christmas?",
    lineB: "It is in December.",
    highlight: "in December",
    options: ["Where", "What", "Who", "When"],
    answer: 3,
    explanation: "We use When to ask about a month, date, or time (in December)."
  },
  {
    id: 6,
    biome: "river",
    difficulty: "easy",
    skill: "Why",
    lineA: "______ are you sad?",
    lineB: "Because I lost my pencil.",
    highlight: "Because",
    options: ["Why", "Where", "How", "When"],
    answer: 0,
    explanation: "We use Why to ask for a reason, which is answered with Because..."
  },
  {
    id: 7,
    biome: "river",
    difficulty: "normal",
    skill: "How many",
    lineA: "______ pencils do you have?",
    lineB: "I have five pencils.",
    highlight: "five pencils",
    options: ["How old", "How many", "How", "What"],
    answer: 1,
    explanation: "We use How many before plural countable nouns (pencils) to ask about the number of things."
  },
  {
    id: 8,
    biome: "river",
    difficulty: "normal",
    skill: "What",
    lineA: "______ colour is the banana?",
    lineB: "It is yellow.",
    highlight: "yellow",
    options: ["Who", "Where", "What", "When"],
    answer: 2,
    explanation: "We use What colour to ask about the colour of something (yellow)."
  },

  // =========================================================================
  // ZONE 3: CINNABAR EMBER CALDERA (Medium — Spots 9–12)
  // =========================================================================
  {
    id: 9,
    biome: "volcano",
    difficulty: "normal",
    skill: "Where",
    lineA: "______ do you live?",
    lineB: "I live in Sha Tin.",
    highlight: "in Sha Tin",
    options: ["When", "What", "Where", "Who"],
    answer: 2,
    explanation: "We use Where to ask about the place someone lives (in Sha Tin)."
  },
  {
    id: 10,
    biome: "volcano",
    difficulty: "normal",
    skill: "How",
    lineA: "______ do you go to school?",
    lineB: "I go to school on foot.",
    highlight: "on foot",
    options: ["What", "Where", "How", "When"],
    answer: 2,
    explanation: "We use How to ask about the way we travel (on foot)."
  },
  {
    id: 11,
    biome: "volcano",
    difficulty: "medium",
    skill: "Which",
    lineA: "______ do you like, apples or oranges?",
    lineB: "I like apples.",
    highlight: "apples or oranges",
    options: ["What", "Which", "Who", "Whose"],
    answer: 1,
    explanation: "We use Which when choosing between two specific items (apples or oranges)."
  },
  {
    id: 12,
    biome: "volcano",
    difficulty: "medium",
    skill: "Whose",
    lineA: "______ ruler is this?",
    lineB: "It is Tom’s ruler.",
    highlight: "Tom’s ruler",
    options: ["Who", "Whose", "Which", "What"],
    answer: 1,
    explanation: "We use Whose before a noun (ruler) to ask who owns it (Tom’s)."
  },

  // =========================================================================
  // ZONE 4: SNOWPOINT CRYSTAL GLACIER (Medium+ — Spots 13–16)
  // =========================================================================
  {
    id: 13,
    biome: "glacier",
    difficulty: "medium",
    skill: "When",
    lineA: "______ do you have English lessons?",
    lineB: "On Mondays and Wednesdays.",
    highlight: "On Mondays and Wednesdays",
    options: ["Where", "Why", "When", "What"],
    answer: 2,
    explanation: "We use When to ask about days or times (On Mondays and Wednesdays)."
  },
  {
    id: 14,
    biome: "glacier",
    difficulty: "medium",
    skill: "How old",
    lineA: "______ is your baby brother?",
    lineB: "He is two years old.",
    highlight: "two years old",
    options: ["How many", "How old", "How", "Who"],
    answer: 1,
    explanation: "We use How old to ask about someone’s age (two years old)."
  },
  {
    id: 15,
    biome: "glacier",
    difficulty: "medium",
    skill: "How",
    lineA: "______ are you today, Lily?",
    lineB: "I am fine, thank you.",
    highlight: "I am fine",
    options: ["What", "Why", "How", "Who"],
    answer: 2,
    explanation: "We use How to ask about someone’s feelings or health (I am fine)."
  },
  {
    id: 16,
    biome: "glacier",
    difficulty: "medium",
    skill: "What",
    lineA: "______ do you like doing after school?",
    lineB: "I like drawing pictures.",
    highlight: "drawing pictures",
    options: ["What", "Where", "Which", "When"],
    answer: 0,
    explanation: "We use What to ask about an activity (drawing pictures)."
  },

  // =========================================================================
  // ZONE 5: MT. PYRE TWILIGHT RUINS (Hard — Rare Lure — Spots 17–20)
  // =========================================================================
  {
    id: 17,
    biome: "ruins",
    difficulty: "hard",
    skill: "Why",
    lineA: "______ is Ben running?",
    lineB: "Because he is late for school.",
    highlight: "Because",
    options: ["Where", "When", "Why", "How"],
    answer: 2,
    explanation: "The answer begins with Because..., so the question must begin with Why."
  },
  {
    id: 18,
    biome: "ruins",
    difficulty: "hard",
    skill: "How many",
    lineA: "______ birds are there in the tree?",
    lineB: "There are six birds.",
    highlight: "six birds",
    options: ["How old", "How", "How many", "Which"],
    answer: 2,
    explanation: "Birds is a plural countable noun, so we use How many to ask about the number of birds."
  },
  {
    id: 19,
    biome: "ruins",
    difficulty: "hard",
    skill: "Which",
    lineA: "______ toy is bigger, the teddy bear or the robot?",
    lineB: "The teddy bear is bigger.",
    highlight: "the teddy bear or the robot",
    options: ["What", "Which", "Whose", "Who"],
    answer: 1,
    explanation: "When comparing two specific choices joined by or (the teddy bear or the robot), we use Which."
  },
  {
    id: 20,
    biome: "ruins",
    difficulty: "hard",
    skill: "Whose",
    lineA: "______ socks are these on the floor?",
    lineB: "They are my brother’s socks.",
    highlight: "my brother’s socks",
    options: ["Who", "Which", "Whose", "What"],
    answer: 2,
    explanation: "We use Whose to ask who owns something, including plural items (socks → my brother’s socks)."
  },

  // =========================================================================
  // ZONE 6: STARLIGHT AURORA SUMMIT (Master & Apex Boss — Spots 21–25)
  // =========================================================================
  {
    id: 21,
    biome: "summit",
    difficulty: "master",
    skill: "Who",
    lineA: "______ is playing with the cat in the garden?",
    lineB: "My grandma is playing with it.",
    highlight: "My grandma",
    options: ["Where", "Who", "Whose", "What"],
    answer: 1,
    explanation: "We use Who to ask which person is doing the action (My grandma)."
  },
  {
    id: 22,
    biome: "summit",
    difficulty: "master",
    skill: "Where",
    lineA: "______ are Mum and Dad going?",
    lineB: "They are going to the supermarket.",
    highlight: "to the supermarket",
    options: ["When", "What", "Where", "Who"],
    answer: 2,
    explanation: "We use Where to ask about the place someone is going (to the supermarket)."
  },
  {
    id: 23,
    biome: "summit",
    difficulty: "master",
    skill: "How many",
    lineA: "______ packets of biscuits are there?",
    lineB: "There are three packets.",
    highlight: "three packets",
    options: ["How old", "How many", "How", "What"],
    answer: 1,
    explanation: "Packets is a plural countable noun, so we use How many to ask about the number of packets."
  },
  {
    id: 24,
    biome: "summit",
    difficulty: "master",
    skill: "Whose",
    lineA: "Look at this red cap. ______ is it?",
    lineB: "It’s mine!",
    highlight: "It’s mine!",
    options: ["Who", "Who’s", "Whose", "Which"],
    answer: 2,
    explanation: "The answer is It’s mine!, so we use Whose to ask who owns the cap (not Who’s, which means Who is)."
  },
  {
    id: 25,
    biome: "summit",
    difficulty: "boss",
    skill: "Which",
    isBoss: true,
    promptTitle: "Which question and answer is CORRECT?",
    highlight: "CORRECT",
    options: [
      { a: "How old pencils do you have?", b: "I have four." },
      { a: "Where is your birthday?", b: "It is in May." },
      { a: "Which drink would you like, milk or tea?", b: "Milk, please." },
      { a: "Whose is that man?", b: "He is my uncle." }
    ],
    answer: 2,
    explanation: "Which is used properly for choosing between two drinks (milk or tea). (A should use How many instead of How old; B should use When instead of Where; D should use Who instead of Whose.)"
  }
];
