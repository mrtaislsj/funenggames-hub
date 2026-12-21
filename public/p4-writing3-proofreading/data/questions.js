/* ==========================================================================
   data/questions.js — P.4 Writing 3 Proofreading Deck (20 Questions)
   --------------------------------------------------------------------------
   Format:
     sentence:    Raw sentence where the faulty word or phrase is wrapped in
                  [[...]] (stripped before display so students must spot and
                  tap the mistake themselves!)
     choices:     4 candidate corrections (shuffled dynamically on every draw)
     answer:      "A" | "B" | "C" | "D"
     explanation: Clear spelling/grammar rule shown on feedback and Study Scroll
     difficulty:  1–4 (5 questions per Slayer Wave → 4 waves + surprise Boss 5)
   ========================================================================== */
(function (root) {
  "use strict";
  const G = (root.Gielinor = root.Gielinor || {});

  G.QUESTION_SET_TITLE = "P.4 Writing 3 Proofreading (20 Questions)";

  G.QUESTIONS = [
    // ==================== WAVE 1 (Initiate · Q1–5) ====================
    {
      id: 1,
      difficulty: 1,
      sentence: "Back then, everybody played football in the [[playgroand]] after school.",
      choices: ["playgroud", "plaground", "playground", "playgrount"],
      answer: "C",
      explanation: "Spelling: 'play' + 'ground' → 'playground'."
    },
    {
      id: 2,
      difficulty: 1,
      sentence: "Back then, everybody played hide-and-seek and [[play]] football after school.",
      choices: ["played", "playing", "plays", "to play"],
      answer: "A",
      explanation: "Past tense 'played' to match 'played hide-and-seek'."
    },
    {
      id: 3,
      difficulty: 1,
      sentence: "[[Nowdays]], everybody has electronic games at home.",
      choices: ["Nowaday", "Nowdays'", "Nowaday's", "Nowadays"],
      answer: "D",
      explanation: "Missing 'a' after 'Now' → 'Nowadays'."
    },
    {
      id: 4,
      difficulty: 1,
      sentence: "However, they were still happy because they [[can]] play with their neighbours.",
      choices: ["will", "could", "may", "shall"],
      answer: "B",
      explanation: "Past tense modal 'could' to match 'were'."
    },
    {
      id: 5,
      difficulty: 1,
      sentence: "Playing [[electonic]] games for too long is bad for our eyes.",
      choices: ["electronic", "electrinic", "electronick", "electrionic"],
      answer: "A",
      explanation: "Missing 'r' after 't' → 'electronic'."
    },

    // ==================== WAVE 2 (Apprentice · Q6–10) ====================
    {
      id: 6,
      difficulty: 2,
      sentence: "Nowadays, there [[is]] bright classrooms and large school halls in modern schools.",
      choices: ["was", "be", "are", "been"],
      answer: "C",
      explanation: "Plural verb 'are' to match 'bright classrooms and large school halls'."
    },
    {
      id: 7,
      difficulty: 2,
      sentence: "They threw bean bags to see who could [[thow]] the farthest.",
      choices: ["throwed", "throuw", "throwe", "throw"],
      answer: "D",
      explanation: "Missing 'r' after 'th' → 'throw'."
    },
    {
      id: 8,
      difficulty: 2,
      sentence: "Nowadays, everybody [[have]] electronic games to play at home.",
      choices: ["having", "has", "had", "are having"],
      answer: "B",
      explanation: "'Everybody' takes a singular verb ('has')."
    },
    {
      id: 9,
      difficulty: 2,
      sentence: "Children today have many more [[choises]] of games.",
      choices: ["choices", "choicess", "choyces", "choicies"],
      answer: "A",
      explanation: "Spelled with 'c', not 's' → 'choices'."
    },
    {
      id: 10,
      difficulty: 2,
      sentence: "Back then, everybody played outside. That was why [[they happy]].",
      choices: ["they are happy", "they was happy", "they were happy", "they happy were"],
      answer: "C",
      explanation: "Missing past-tense verb 'were' → 'they were happy'."
    },

    // ==================== WAVE 3 (Veteran · Q11–15) ====================
    {
      id: 11,
      difficulty: 3,
      sentence: "However, [[fify]] years ago, children spent more time playing outside.",
      choices: ["fivety", "fiftie", "fivty", "fifty"],
      answer: "D",
      explanation: "Missing 't' after 'fif' → 'fifty'."
    },
    {
      id: 12,
      difficulty: 3,
      sentence: "Playing electronic games [[are]] bad for our eyes.",
      choices: ["were", "is", "be", "am"],
      answer: "B",
      explanation: "Gerund subject ('Playing electronic games') is singular → 'is'."
    },
    {
      id: 13,
      difficulty: 3,
      sentence: "Games 50 years ago were greatly [[diffrent]] from games today.",
      choices: ["different", "diffirent", "diferent", "differant"],
      answer: "A",
      explanation: "Missing 'e' between 'f' and 'r' → 'different'."
    },
    {
      id: 14,
      difficulty: 3,
      sentence: "Fifty years ago, they were still happy [[so]] they could play marbles together.",
      choices: ["or", "but", "because", "unless"],
      answer: "C",
      explanation: "Gives a reason, not a result — use 'because'."
    },
    {
      id: 15,
      difficulty: 3,
      sentence: "Children often stay at home and play with their [[frinds]] online.",
      choices: ["freinds", "frends", "friendes", "friends"],
      answer: "D",
      explanation: "Missing 'e' before 'n' → 'friends'."
    },

    // ==================== WAVE 4 (Grandmaster · Q16–20) ====================
    {
      id: 16,
      difficulty: 4,
      sentence: "Back then, they were happy because [[we]] could play with their neighbours.",
      choices: ["she", "they", "he", "you"],
      answer: "B",
      explanation: "Pronoun must match 'they' and 'their' → 'they'."
    },
    {
      id: 17,
      difficulty: 4,
      sentence: "[[Childen]] often play computer games indoors instead of going out.",
      choices: ["Children", "Childern", "Childs", "Childrens"],
      answer: "A",
      explanation: "Missing 'r' before 'e' → 'Children'."
    },
    {
      id: 18,
      difficulty: 4,
      sentence: "Children should play fewer [[gamer]] and go outside more often.",
      choices: ["game", "gaming", "games", "gamers"],
      answer: "C",
      explanation: "Wrong noun and number; 'fewer' needs plural 'games'."
    },
    {
      id: 19,
      difficulty: 4,
      sentence: "Therefore, children should go outside and get close to [[mature]].",
      choices: ["natuer", "natrue", "nuture", "nature"],
      answer: "D",
      explanation: "Wrong word ('mature' instead of 'nature')."
    },
    {
      id: 20,
      difficulty: 4,
      sentence: "We need to [[learn more study]].",
      choices: ["learn more studying", "study more", "more study", "studying more"],
      answer: "B",
      explanation: "Wordy/incorrect verb phrase; use 'study more'."
    }
  ];

  if (typeof module !== "undefined" && module.exports) module.exports = G;
})(typeof window !== "undefined" ? window : globalThis);
