/* ==========================================================================
   data/questions.js — English Grammar Proofreading Deck (30 Questions)
   --------------------------------------------------------------------------
   Format:
     sentence:    Raw sentence where the faulty word or phrase is wrapped in
                  [[...]] (stripped before display so students must spot and
                  tap the mistake themselves!)
     choices:     4 candidate corrections (shuffled dynamically on every draw)
     answer:      "A" | "B" | "C" | "D"
     explanation: Clear grammar rule shown on feedback and Study Scroll
     difficulty:  1–6 (5 questions per Slayer Wave → 6 waves + surprise Boss 7)
   ========================================================================== */
(function (root) {
  "use strict";
  const G = (root.Gielinor = root.Gielinor || {});

  G.QUESTION_SET_TITLE = "Grammar Proofreading Trials (30 Questions)";

  G.QUESTIONS = [
    // ==================== WAVE 1 (Easy · Plurals & Quantifiers) ====================
    {
      id: 1,
      difficulty: 1,
      sentence: "May I have two [[loaf]] of bread, please?",
      choices: ["loafs", "loaves", "bars", "slices"],
      answer: "B",
      explanation: "Nouns ending in -f change to -ves in the plural form (two loaves of bread)."
    },
    {
      id: 2,
      difficulty: 1,
      sentence: "The monkeys at the zoo are eating three [[bunch]] of bananas.",
      choices: ["bunchs", "bunches", "packets", "jars"],
      answer: "B",
      explanation: "Nouns ending in -ch take -es in the plural form (three bunches of bananas)."
    },
    {
      id: 3,
      difficulty: 1,
      sentence: "I am thirsty. I would like a [[bar]] of orange juice, please.",
      choices: ["loaf", "bunch", "carton", "slice"],
      answer: "C",
      explanation: "Orange juice comes in a carton, can, or glass, not a bar."
    },
    {
      id: 4,
      difficulty: 1,
      sentence: "Mum bought four [[packet]] of biscuits from the supermarket.",
      choices: ["packets", "packetes", "tins", "loaves"],
      answer: "A",
      explanation: "Counting 'four' requires the plural noun packets."
    },
    {
      id: 5,
      difficulty: 1,
      sentence: "Grandma: How much [[are]] a jar of peanut butter?  Mandy: It’s fifteen dollars sixty.",
      choices: ["is", "were", "am", "be"],
      answer: "A",
      explanation: "The subject is singular (a jar), so we ask 'How much is...?'."
    },

    // ==================== WAVE 2 (Easy-Med · Quantifiers & Comparatives) ====================
    {
      id: 6,
      difficulty: 2,
      sentence: "Please pass me a [[tin]] of strawberry jam so I can put it on my toast.",
      choices: ["bar", "jar", "bunch", "carton"],
      answer: "B",
      explanation: "Jam comes in a jar (a jar of jam), whereas tins are used for items like peanuts or tuna fish."
    },
    {
      id: 7,
      difficulty: 2,
      sentence: "An elephant is [[more bigger]] than a rabbit.",
      choices: ["biger", "bigger", "most bigger", "the biggest"],
      answer: "B",
      explanation: "Never put 'more' before a 1-syllable comparative adjective (bigger, not 'more bigger')."
    },
    {
      id: 8,
      difficulty: 2,
      sentence: "I think the strawberry cake is [[deliciouser]] than the mango cake.",
      choices: ["more delicious", "most delicious", "deliciousest", "more deliciouser"],
      answer: "A",
      explanation: "'Delicious' is a 3-syllable adjective, so its comparative form is 'more delicious' (never 'deliciouser')."
    },
    {
      id: 9,
      difficulty: 2,
      sentence: "Ben makes everyone laugh. He is [[more funny]] than his brother.",
      choices: ["funnyer", "funnier", "the funniest", "most funny"],
      answer: "B",
      explanation: "'Funny' is a 2-syllable adjective ending in -y, so change -y to -i and add -er (funnier)."
    },
    {
      id: 10,
      difficulty: 2,
      sentence: "This doll costs $500! It is [[the expensivest]] toy in the shop.",
      choices: ["more expensive", "expensiver", "the most expensive", "most expensive"],
      answer: "C",
      explanation: "'Expensive' has 3 syllables, so the superlative form is 'the most expensive'."
    },

    // ==================== WAVE 3 (Medium · Irregulars & Wh-Questions) ====================
    {
      id: 11,
      difficulty: 3,
      sentence: "Monkey got B and Tiger got B- in the exam. Monkey’s result is [[gooder]] than Tiger’s.",
      choices: ["best", "better", "more good", "the best"],
      answer: "B",
      explanation: "'Good' is an irregular adjective; its comparative form is 'better'."
    },
    {
      id: 12,
      difficulty: 3,
      sentence: "Cherry Cafe is No. 1 in Hong Kong. It is [[the better]] cafe in town.",
      choices: ["good", "better", "the best", "the most good"],
      answer: "C",
      explanation: "Being No. 1 among all cafes in Hong Kong requires the superlative form 'the best'."
    },
    {
      id: 13,
      difficulty: 3,
      sentence: "Sea Hotel has two sad faces and Happy Hotel has one sad face. Sea Hotel is [[worst]] than Happy Hotel.",
      choices: ["bad", "badder", "worse", "the worst"],
      answer: "C",
      explanation: "Comparing two hotels with the irregular adjective 'bad' requires 'worse' (not 'worst')."
    },
    {
      id: 14,
      difficulty: 3,
      sentence: "Robo broke all the plates in the kitchen. He is [[the baddest]] helper!",
      choices: ["worse", "the worse", "the worst", "bad"],
      answer: "C",
      explanation: "'Bad' is an irregular adjective; its superlative form is 'the worst' (never 'the baddest')."
    },
    {
      id: 15,
      difficulty: 3,
      sentence: "A: [[Where]] is that lady?  B: She is my aunt.",
      choices: ["What", "When", "Who", "Which"],
      answer: "C",
      explanation: "Use 'Who' to ask about a person (my aunt)."
    },

    // ==================== WAVE 4 (Med-Hard · Wh-Questions & Polite Requests) ====================
    {
      id: 16,
      difficulty: 4,
      sentence: "A: [[What]] are you crying?  B: Because I can’t find my mother.",
      choices: ["Why", "Where", "When", "Who"],
      answer: "A",
      explanation: "Use 'Why' to ask for a reason, which is answered with 'Because...'."
    },
    {
      id: 17,
      difficulty: 4,
      sentence: "A: [[Where]] is Father’s Day?  B: It’s next Sunday.",
      choices: ["Who", "Why", "When", "Which"],
      answer: "C",
      explanation: "Use 'When' to ask about a date or time (next Sunday)."
    },
    {
      id: 18,
      difficulty: 4,
      sentence: "Which would you like, orange juice [[and]] blackcurrant juice?",
      choices: ["but", "or", "so", "because"],
      answer: "B",
      explanation: "Use 'or' (not 'and') when offering a choice in a 'Which' question."
    },
    {
      id: 19,
      difficulty: 4,
      sentence: "Waiter: What would you like?  Bob: [[I’d liked]] soup noodles, please.",
      choices: ["I liked", "I’m like", "I’d like", "I like"],
      answer: "C",
      explanation: "Use 'I’d like' (short for 'I would like') when ordering food politely."
    },
    {
      id: 20,
      difficulty: 4,
      sentence: "Waiter: What [[do]] you like?  Sue: I’d like prawn salad, please.",
      choices: ["are", "did", "would", "can"],
      answer: "C",
      explanation: "The polite question matching 'I’d like...' is 'What would you like?'."
    },

    // ==================== WAVE 5 (Hard · Which, Past Spelling & There Was) ====================
    {
      id: 21,
      difficulty: 5,
      sentence: "[[What]] tie is better, the white one or the green one?",
      choices: ["Which", "Who", "Where", "Why"],
      answer: "A",
      explanation: "Use 'Which' when asking someone to choose between two specific options (the white one or the green one)."
    },
    {
      id: 22,
      difficulty: 5,
      sentence: "Ben [[droped]] his wallet on the street an hour ago.",
      choices: ["drops", "dropped", "dropping", "was drop"],
      answer: "B",
      explanation: "'Drop' ends in a short vowel + single consonant (o + p), so double the p before adding -ed (dropped)."
    },
    {
      id: 23,
      difficulty: 5,
      sentence: "The baby [[cryed]] loudly last night because she was hungry.",
      choices: ["cries", "cried", "crying", "is crying"],
      answer: "B",
      explanation: "'Cry' ends in a consonant + -y, so change -y to -i before adding -ed (cried)."
    },
    {
      id: 24,
      difficulty: 5,
      sentence: "Peter [[goed]] camping with his classmates last week.",
      choices: ["goes", "going", "went", "was go"],
      answer: "C",
      explanation: "'Go' is an irregular verb; its simple past form is 'went'."
    },
    {
      id: 25,
      difficulty: 5,
      sentence: "There [[had]] an airport on the island thirty years ago.",
      choices: ["have", "has", "was", "were"],
      answer: "C",
      explanation: "Use 'There was' (not 'There had') to say a singular thing existed in the past."
    },

    // ==================== WAVE 6 (Master · Past Questions & Negatives) ====================
    {
      id: 26,
      difficulty: 6,
      sentence: "There [[wasn’t]] any tall buildings in this village sixty years ago.",
      choices: ["isn’t", "aren’t", "weren’t", "didn’t"],
      answer: "C",
      explanation: "'Any tall buildings' is plural in the past ('sixty years ago'), so use 'There weren’t'."
    },
    {
      id: 27,
      difficulty: 6,
      sentence: "A: Did you [[went]] to the cinema last night?  B: Yes, I did.",
      choices: ["go", "goes", "going", "gone"],
      answer: "A",
      explanation: "Never change the main verb into the past tense after 'Did'; keep it in the base form (go)."
    },
    {
      id: 28,
      difficulty: 6,
      sentence: "I didn’t [[bought]] a doll yesterday. I bought a robot instead.",
      choices: ["buys", "buy", "buying", "was buy"],
      answer: "B",
      explanation: "Never change the main verb into the past tense after 'didn’t'; keep it in the base form (buy)."
    },
    {
      id: 29,
      difficulty: 6,
      sentence: "A: [[Was]] you at home last night?  B: No, I wasn’t.",
      choices: ["Are", "Did", "Were", "Do"],
      answer: "C",
      explanation: "The pronoun 'you' always pairs with 'Were' (not 'Was') in past questions without an action verb."
    },
    {
      id: 30,
      difficulty: 6,
      sentence: "Last month, Teddy [[go]] to Beijing and climbed the Great Wall.",
      choices: ["goes", "going", "went", "is going"],
      answer: "C",
      explanation: "'Last month' indicates a completed past action, requiring the simple past form 'went'."
    }
  ];
})(typeof window !== "undefined" ? window : globalThis);
