/**
 * ANALOG DARKROOM: 1988 — QUESTION BANK
 * Includes Part 1 (Multiple Choice 1-15) and Part 2 (Fill in the Blanks 16-20)
 * with full grammar explanations and difficulty weights for rare Japan locations.
 */
const QUESTION_BANK = [
  // ==========================================
  // PART 1: MULTIPLE CHOICE QUESTIONS (1–15)
  // ==========================================
  {
    id: 1,
    part: 1,
    typeLabel: "PART 1 • MULTIPLE CHOICE",
    prompt: "A: ______ is that lady?   B: She is my aunt.",
    options: ["Where", "When", "Who", "What"],
    answer: 2, // C. Who
    difficulty: 1,
    explanation: "C. Who — We use 'Who' to ask about a person ('my aunt')."
  },
  {
    id: 2,
    part: 1,
    typeLabel: "PART 1 • MULTIPLE CHOICE",
    prompt: "A: ______ is the post office?   B: It is next to the MTR station.",
    options: ["Where", "Who", "Why", "Which"],
    answer: 0, // A. Where
    difficulty: 1,
    explanation: "A. Where — We use 'Where' to ask about a place or location ('next to the MTR station')."
  },
  {
    id: 3,
    part: 1,
    typeLabel: "PART 1 • MULTIPLE CHOICE",
    prompt: "A: ______ are you crying?   B: Because I can’t find my mother.",
    options: ["What", "When", "Which", "Why"],
    answer: 3, // D. Why
    difficulty: 1,
    explanation: "D. Why — We use 'Why' to ask for a reason, which is usually answered with 'Because...'."
  },
  {
    id: 4,
    part: 1,
    typeLabel: "PART 1 • MULTIPLE CHOICE",
    prompt: "A: ______ is Father’s Day?   B: It’s next Sunday.",
    options: ["Where", "When", "Who", "Why"],
    answer: 1, // B. When
    difficulty: 1,
    explanation: "B. When — We use 'When' to ask about a date or time ('next Sunday')."
  },
  {
    id: 5,
    part: 1,
    typeLabel: "PART 1 • MULTIPLE CHOICE",
    prompt: "Waiter: What would you like?   Sue: ______ spaghetti with mushrooms, please.",
    options: ["I liked", "I’d liked", "I’d like", "I’m like"],
    answer: 2, // C. I'd like
    difficulty: 1,
    explanation: "C. I’d like — To reply politely to 'What would you like?', use 'I’d like' (never 'I’d liked')."
  },
  {
    id: 6,
    part: 1,
    typeLabel: "PART 1 • MULTIPLE CHOICE",
    prompt: "A: ______ would you like, orange juice or apple juice?   B: Apple juice, please.",
    options: ["What", "Which", "Where", "Who"],
    answer: 1, // B. Which
    difficulty: 1,
    explanation: "B. Which — We use 'Which' when asking someone to make a choice between specific options (orange juice or apple juice)."
  },
  {
    id: 7,
    part: 1,
    typeLabel: "PART 1 • MULTIPLE CHOICE",
    prompt: "Which tie is better, the white one ______ the green one?",
    options: ["and", "but", "or", "so"],
    answer: 2, // C. or
    difficulty: 1,
    explanation: "C. or — When offering a choice in a 'Which' question, join the options with 'or' (not 'and')."
  },
  {
    id: 8,
    part: 1,
    typeLabel: "PART 1 • MULTIPLE CHOICE",
    prompt: "A: What do you like doing in your spare time?   B: ______",
    options: [
      "Going ice-skating.",
      "I’d like a peach cake.",
      "Because it is fun.",
      "Next to the park."
    ],
    answer: 0, // A
    difficulty: 2,
    explanation: "A. Going ice-skating. — 'What do you like doing...?' asks about an activity or hobby, not a food order ('I'd like...')."
  },
  {
    id: 9,
    part: 1,
    typeLabel: "PART 1 • MULTIPLE CHOICE",
    prompt: "Seasons Cafe has two thumbs up and Ocean Cafe has one thumb up. Seasons Cafe is ______ Ocean Cafe.",
    options: ["good than", "better than", "the best", "more good than"],
    answer: 1, // B. better than
    difficulty: 2,
    explanation: "B. better than — 'Good' is an irregular adjective. Comparing two cafes requires 'better than'."
  },
  {
    id: 10,
    part: 1,
    typeLabel: "PART 1 • MULTIPLE CHOICE",
    prompt: "Big Tree Hotel has three sad faces, Forest Hotel has two sad faces, and Sunny Hotel has one sad face. Big Tree Hotel is ______ hotel.",
    options: ["bad", "worse than", "the worse", "the worst"],
    answer: 3, // D. the worst
    difficulty: 2,
    explanation: "D. the worst — 'Bad' is an irregular adjective. Comparing three hotels requires the superlative 'the worst'."
  },
  {
    id: 11,
    part: 1,
    typeLabel: "PART 1 • MULTIPLE CHOICE",
    prompt: "Golden Cafe, Queen Cafe and Joy Cafe are all bad. Queen Cafe has two thumbs down and Golden Cafe has one thumb down, so Queen Cafe is ______ Golden Cafe.",
    options: ["badder than", "worst than", "worse than", "the worst"],
    answer: 2, // C. worse than
    difficulty: 2,
    explanation: "C. worse than — Comparing two cafes with the irregular adjective 'bad' requires 'worse than' (never 'worst than' or 'badder than')."
  },
  {
    id: 12,
    part: 1,
    typeLabel: "PART 1 • MULTIPLE CHOICE",
    prompt: "The hamburger on Uncle John’s farm was much ______ and ______ the hamburgers at McGrill.",
    options: [
      "bigger / more delicious than",
      "big / delicious than",
      "more bigger / more delicious than",
      "bigger / the most delicious"
    ],
    answer: 0, // A
    difficulty: 3,
    explanation: "A. bigger / more delicious than — 'Big' is a 1-syllable short-vowel + consonant adjective ('bigger'), while 'delicious' is a 3-syllable adjective ('more delicious than')."
  },
  {
    id: 13,
    part: 1,
    typeLabel: "PART 1 • MULTIPLE CHOICE",
    prompt: "David won 1st prize, Emma won 2nd prize, and Ken won 3rd prize in the drawing competition. David’s picture is ______, and Emma’s picture is ______ Ken’s.",
    options: [
      "better than / the best",
      "the best / better than",
      "the most good / better than",
      "good / better than"
    ],
    answer: 1, // B
    difficulty: 3,
    explanation: "B. the best / better than — 1st prize out of three is 'the best' (superlative), and comparing 2nd prize to 3rd prize uses 'better than' (comparative)."
  },
  {
    id: 14,
    part: 1,
    typeLabel: "PART 1 • MULTIPLE CHOICE",
    prompt: "Which sentence is CORRECT?",
    options: [
      "What do you like? — I’d like prawn salad, please.",
      "Which would you like, macaroni and spaghetti?",
      "I’d liked soup noodles, please.",
      "Which would you like, sandwiches or cakes?"
    ],
    answer: 3, // D
    difficulty: 3,
    explanation: "D. Which would you like, sandwiches or cakes? — Uses 'Which' and 'or' correctly. (A needs 'What would you like?'; B needs 'or' instead of 'and'; C needs 'I'd like'.)"
  },
  {
    id: 15,
    part: 1,
    typeLabel: "PART 1 • MULTIPLE CHOICE",
    prompt: "Which sentence is CORRECT?",
    options: [
      "Cherry Cafe is No. 1 in Hong Kong. It is the better cafe in town.",
      "Sea Hotel is worst than Happy Hotel.",
      "You are the best Dad in the world!",
      "My new camera is much good than my old one."
    ],
    answer: 2, // C
    difficulty: 3,
    explanation: "C. You are the best Dad in the world! — 'The best' is the correct superlative form of 'good'. (A should be 'the best'; B should be 'worse than'; D should be 'better than'.)"
  },

  // ==========================================
  // PART 2: FILL IN THE BLANKS (16–20)
  // ==========================================
  {
    id: 16,
    part: 2,
    typeLabel: "PART 2 • FILL IN THE BLANKS",
    prompt: "A: ______ do you want to buy?   B: A tie for my father.",
    options: ["What", "Who", "Where", "When"],
    answer: 0, // What
    difficulty: 2,
    explanation: "What — We use 'What' to ask about an object or thing ('a tie')."
  },
  {
    id: 17,
    part: 2,
    typeLabel: "PART 2 • FILL IN THE BLANKS",
    prompt: "Sue: ______ would you like, macaroni with ham ______ macaroni with beef?   Bob: ______ macaroni with ham, please.",
    options: [
      "Which / or / I’d like",
      "What / and / I’d like",
      "Which / or / I’d liked",
      "Where / or / I’m like"
    ],
    answer: 0, // Which / or / I'd like
    difficulty: 3,
    explanation: "Which / or / I’d like — Use 'Which ... or' to ask someone to choose between two dishes, and 'I’d like' to order politely."
  },
  {
    id: 18,
    part: 2,
    typeLabel: "PART 2 • FILL IN THE BLANKS",
    prompt: "Star Cafe has one thumb up, Rainbow Cafe has two thumbs up, and Sunshine Cafe has three thumbs up. Rainbow Cafe is ______ (good) Star Cafe, and Sunshine Cafe is ______ (good) cafe.",
    options: [
      "better than / the best",
      "good than / the best",
      "the best / better than",
      "more good than / the best"
    ],
    answer: 0, // better than / the best
    difficulty: 3,
    explanation: "better than / the best — Comparing two cafes (Rainbow vs. Star) uses 'better than', while comparing Sunshine Cafe to all three uses 'the best'."
  },
  {
    id: 19,
    part: 2,
    typeLabel: "PART 2 • FILL IN THE BLANKS",
    prompt: "The bathroom on Uncle John’s farm is even ______ (large) our whole flat! Uncle John also told me that fast food is ______ (popular) food in America!",
    options: [
      "larger than / the most popular",
      "more large than / the most popular",
      "larger than / more popular",
      "the largest / the most popular"
    ],
    answer: 0, // larger than / the most popular
    difficulty: 3,
    explanation: "larger than / the most popular — 'Large' is a 1-syllable adjective ('larger than'), and 'popular' is a 3-syllable adjective ('the most popular')."
  },
  {
    id: 20,
    part: 2,
    typeLabel: "PART 2 • FILL IN THE BLANKS",
    prompt: "A: ______ is Cherry Cafe?   B: It is in Causeway Bay. It is No. 1 in the Cafe Review, so I think it is ______ (good) cafe in Hong Kong!",
    options: [
      "Where / the best",
      "What / the best",
      "Where / better than",
      "When / the best"
    ],
    answer: 0, // Where / the best
    difficulty: 3,
    explanation: "Where / the best — Use 'Where' to ask about the cafe's location ('in Causeway Bay'), and 'the best' for the superlative form of 'good' ('No. 1 in Hong Kong')."
  }
];