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
    // ==================== WAVE 1 (Easy · Part 1: Q1–5) ====================
    {
      id: 1,
      difficulty: 1,
      sentence: "May I have a slice of [[pizzas]] and a glass of water, please?",
      choices: ["pizza", "pizzaz", "pizza's", "pizzeria"],
      answer: "A",
      explanation: "'Pizza' is uncountable after 'a slice of' and does not take -s."
    },
    {
      id: 2,
      difficulty: 1,
      sentence: "I would like a [[bowl]] of orange juice, please.",
      choices: ["plate", "glass", "slice", "loaf"],
      answer: "B",
      explanation: "Liquids like orange juice are served in a 'glass' (not a 'bowl')."
    },
    {
      id: 3,
      difficulty: 1,
      sentence: "[[Where]] is the new zookeeper? He is feeding the animals.",
      choices: ["What", "Which", "Who", "When"],
      answer: "C",
      explanation: "Use 'Who' when asking about a person."
    },
    {
      id: 4,
      difficulty: 1,
      sentence: "[[When]] do you live? I live in Kowloon Tong.",
      choices: ["Who", "Why", "Which", "Where"],
      answer: "D",
      explanation: "Use 'Where' when asking about a place."
    },
    {
      id: 5,
      difficulty: 1,
      sentence: "[[Which]] are you late for school? Because I missed the bus.",
      choices: ["Why", "Where", "Who", "What"],
      answer: "A",
      explanation: "Use 'Why' when asking for a reason ('Because...')."
    },

    // ==================== WAVE 2 (Easy · Part 1: Q6–10) ====================
    {
      id: 6,
      difficulty: 2,
      sentence: "I [[go]] camping with my classmates yesterday.",
      choices: ["goes", "went", "going", "gone"],
      answer: "B",
      explanation: "'Yesterday' requires the irregular past tense 'went'."
    },
    {
      id: 7,
      difficulty: 2,
      sentence: "We [[danceed]] and chatted around the campfire last night.",
      choices: ["dance", "dances", "danced", "dancing"],
      answer: "C",
      explanation: "For verbs ending in -e, add only -d (dance → danced)."
    },
    {
      id: 8,
      difficulty: 2,
      sentence: "There [[were]] a big birthday cake at Sam's party yesterday.",
      choices: ["are", "has", "have", "was"],
      answer: "D",
      explanation: "Use 'There was' with a singular noun ('a big birthday cake')."
    },
    {
      id: 9,
      difficulty: 2,
      sentence: "Look! Sam can [[paints]] very beautiful pictures.",
      choices: ["paint", "painted", "painting", "to paint"],
      answer: "A",
      explanation: "Always use the base form of the verb after 'can'."
    },
    {
      id: 10,
      difficulty: 2,
      sentence: "When Jenny was three, she couldn't get dressed by [[himself]].",
      choices: ["itself", "herself", "myself", "yourself"],
      answer: "B",
      explanation: "Matches the singular female subject 'she'."
    },

    // ==================== WAVE 3 (Medium · Part 2: Q11–15) ====================
    {
      id: 11,
      difficulty: 3,
      sentence: "We bought two [[jar]] of jam from the supermarket.",
      choices: ["jams", "jared", "jars", "jar's"],
      answer: "C",
      explanation: "With 'two', pluralize the container noun 'jar' to 'jars'."
    },
    {
      id: 12,
      difficulty: 3,
      sentence: "There are two [[bunch]] of bananas on the kitchen table.",
      choices: ["bunchs", "bunching", "bunched", "bunches"],
      answer: "D",
      explanation: "Nouns ending in -ch add -es in the plural ('bunches')."
    },
    {
      id: 13,
      difficulty: 3,
      sentence: "Lion's exam result is [[badder]] than Panda's result.",
      choices: ["worse", "worst", "bad", "more bad"],
      answer: "A",
      explanation: "The irregular comparative form of 'bad' is 'worse'."
    },
    {
      id: 14,
      difficulty: 3,
      sentence: "Rabbit has the [[goodest]] result in Class 4B this term.",
      choices: ["better", "best", "good", "most good"],
      answer: "B",
      explanation: "The irregular superlative form of 'good' is 'best'."
    },
    {
      id: 15,
      difficulty: 3,
      sentence: "This burger is much more [[deliciouser]] than the burgers at McGrill.",
      choices: ["most delicious", "deliciousest", "delicious", "deliciously"],
      answer: "C",
      explanation: "Use 'more delicious' (never 'more + -er') for long adjectives."
    },

    // ==================== WAVE 4 (Medium · Part 2: Q16–20) ====================
    {
      id: 16,
      difficulty: 4,
      sentence: "I [[tryed]] rock climbing at the holiday camp last week.",
      choices: ["try", "tries", "trying", "tried"],
      answer: "D",
      explanation: "Change -y to -ied after a consonant (try → tried)."
    },
    {
      id: 17,
      difficulty: 4,
      sentence: "Peter and Bob [[chated]] happily around the fire last night.",
      choices: ["chatted", "chat", "chats", "chatting"],
      answer: "A",
      explanation: "Double the final 't' after a short vowel before adding -ed."
    },
    {
      id: 18,
      difficulty: 4,
      sentence: "No, I didn't [[went]] to the cinema last night.",
      choices: ["goes", "go", "going", "gone"],
      answer: "B",
      explanation: "Always use the base form of the verb after 'didn't'."
    },
    {
      id: 19,
      difficulty: 4,
      sentence: "She could not [[packed]] her school bag when she was six years old.",
      choices: ["packs", "packing", "pack", "to pack"],
      answer: "C",
      explanation: "Always use the base form of the verb after 'could not'."
    },
    {
      id: 20,
      difficulty: 4,
      sentence: "The children cooked the whole dinner by [[themself]].",
      choices: ["ourselves", "yourselves", "himself", "themselves"],
      answer: "D",
      explanation: "Matches the plural subject 'The children'."
    },

    // ==================== WAVE 5 (Hard · Part 3: Q21–25) ====================
    {
      id: 21,
      difficulty: 5,
      sentence: "The boys ate two packets of potato [[chip]] after school.",
      choices: ["chips", "chipped", "chipping", "chip's"],
      answer: "A",
      explanation: "'Potato chips' is a plural countable noun in 'two packets of potato chips'."
    },
    {
      id: 22,
      difficulty: 5,
      sentence: "[[What]] tie do you think is better, the white one or the green one?",
      choices: ["Who", "Which", "Where", "Why"],
      answer: "B",
      explanation: "Use 'Which' when choosing between specific options ('the white one or the green one')."
    },
    {
      id: 23,
      difficulty: 5,
      sentence: "Rainbow Cafe is good, but Sunshine Cafe is even [[best]].",
      choices: ["good", "gooder", "better", "well"],
      answer: "C",
      explanation: "Comparing two cafes takes the comparative form 'better' (often paired with 'even')."
    },
    {
      id: 24,
      difficulty: 5,
      sentence: "The bathroom on Uncle John's farm is even [[large]] than our whole flat!",
      choices: ["largest", "more large", "largely", "larger"],
      answer: "D",
      explanation: "'Than' requires the comparative form 'larger'."
    },
    {
      id: 25,
      difficulty: 5,
      sentence: "In 2009, there [[had]] not any spaceships in Hong Kong.",
      choices: ["were", "was", "have", "are"],
      answer: "A",
      explanation: "Use 'There were not' (not 'There had not') for plural things in the past."
    },

    // ==================== WAVE 6 (Hard · Part 3: Q26–30) ====================
    {
      id: 26,
      difficulty: 6,
      sentence: "Yesterday Dad took us to Water World and he [[feed]] a shark by himself.",
      choices: ["feeds", "fed", "feeding", "feeded"],
      answer: "B",
      explanation: "Both actions happened yesterday, so use the irregular past tense 'fed'."
    },
    {
      id: 27,
      difficulty: 6,
      sentence: "When Grandma was young, nobody in her class [[play]] hopscotch.",
      choices: ["plays", "playing", "played", "is playing"],
      answer: "C",
      explanation: "'When Grandma was young' sets the sentence in the simple past tense ('played')."
    },
    {
      id: 28,
      difficulty: 6,
      sentence: "Eric and Lily could climb the stairs when they [[was]] five.",
      choices: ["is", "are", "am", "were"],
      answer: "D",
      explanation: "Use the plural past verb 'were' with 'they'."
    },
    {
      id: 29,
      difficulty: 6,
      sentence: "Yesterday Dad took [[we]] to Water World to see the dolphins.",
      choices: ["us", "our", "ourselves", "ours"],
      answer: "A",
      explanation: "After the action verb 'took', use the object pronoun 'us'."
    },
    {
      id: 30,
      difficulty: 6,
      sentence: "Mum ate a whole jumbo ice cream by herself, but I could not finish one by [[yourself]].",
      choices: ["herself", "myself", "ourselves", "himself"],
      answer: "B",
      explanation: "The clause's subject is 'I', so the matching reflexive pronoun is 'myself'."
    }
  ];
})(typeof window !== "undefined" ? window : globalThis);
