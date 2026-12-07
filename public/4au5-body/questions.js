// Everybody / Nobody & Simple Past Tense: Multiple-Choice Quiz (15 Questions)
// Questions marked difficulty: "hard" significantly boost the encounter odds of rarer Pokémon!
const QUESTION_BANK = [
  {
    prompt: "When Grandma was young, everybody ______ a DVD player.",
    highlight: "When Grandma was young",
    options: ["have", "has", "had", "having"],
    answer: 2,
    difficulty: "normal",
    explanation: "\"When Grandma was young\" refers to the past, so we use the simple past form of have (had)."
  },
  {
    prompt: "Nobody in Grandma’s class ______ hopscotch when she was young.",
    highlight: "when she was young",
    options: ["play", "plays", "played", "playing"],
    answer: 2,
    difficulty: "normal",
    explanation: "\"When she was young\" is in the past, so we use the simple past form of play (played)."
  },
  {
    prompt: "All the children in my class loved outdoor games. ______ in my class played hide-and-seek!",
    highlight: "All the children",
    options: ["Nobody", "Everybody", "Nothing", "Anyone"],
    answer: 1,
    difficulty: "normal",
    explanation: "\"All the children\" means every single person in the group, which matches Everybody."
  },
  {
    prompt: "Radios were too expensive fifty years ago, so ______ in Grandma’s family had a radio.",
    highlight: "too expensive",
    options: ["everybody", "nobody", "someone", "all"],
    answer: 1,
    difficulty: "normal",
    explanation: "Because radios were too expensive, zero people owned one, which requires nobody."
  },
  {
    prompt: "Everybody ______ my family had a digital camera when I was young.",
    highlight: "Everybody ______ my family",
    options: ["on", "at", "in", "of"],
    answer: 2,
    difficulty: "normal",
    explanation: "We use the preposition in with family and class (in my family, in my class)."
  },
  {
    prompt: "Nobody in my family had ______ MP3 player when Dad was a boy.",
    highlight: "______ MP3 player",
    options: ["a", "an", "the", "some"],
    answer: 1,
    difficulty: "hard",
    explanation: "Although MP3 starts with the letter M, it is pronounced starting with a vowel sound (/em/), so we use an (an MP3 player)."
  },
  {
    prompt: "When Grandpa was young, nobody ______ a mobile phone.",
    highlight: "nobody ______ a mobile phone",
    options: ["had", "didn’t have", "hadn’t", "don’t have"],
    answer: 0,
    difficulty: "hard",
    explanation: "Nobody already has a negative meaning, so we pair it with a positive verb (had)—never use a double negative like \"nobody didn't have\"."
  },
  {
    prompt: "Nobody in our class ______ electronic games during recess yesterday.",
    highlight: "Nobody ... yesterday",
    options: ["didn’t play", "played", "doesn’t play", "wasn’t play"],
    answer: 1,
    difficulty: "hard",
    explanation: "Yesterday requires the simple past tense, and nobody takes a positive past verb (played), not \"didn't play\"."
  },
  {
    prompt: "Grandma told Dido, “______ played electronic games when I was young.”",
    highlight: "Grandma told Dido",
    options: [
      "In my family everybody",
      "Everybody in my family",
      "Everybody of my family",
      "My family in everybody"
    ],
    answer: 1,
    difficulty: "hard",
    explanation: "The prepositional phrase in my family comes directly after Everybody (or Nobody) and before the verb."
  },
  {
    prompt: "Every student in my class ______ a mobile phone now, and they often ______ electronic games at weekends.",
    highlight: "Every student ... now",
    options: ["has / play", "plays / have", "had / play", "have / plays"],
    answer: 0,
    difficulty: "hard",
    explanation: "We have (possess) objects like a mobile phone, and we play games like electronic games. Since Every student is singular and now is in the simple present, the first verb is has; they is plural, so the second verb is play."
  },
  {
    prompt: "Nowadays, everybody in my family ______ a smartphone, but nobody ______ a DVD player anymore!",
    highlight: "Nowadays",
    options: ["have / have", "has / has", "has / have", "have / has"],
    answer: 1,
    difficulty: "hard",
    explanation: "In the simple present tense (Nowadays), both everybody and nobody are treated as singular subjects and take singular verbs (has)."
  },
  {
    prompt: "When Mum was a child, everybody in her class played ______ hopscotch and ______ hide-and-seek.",
    highlight: "played ______ hopscotch",
    options: ["a / a", "the / the", "— / —", "an / a"],
    answer: 2,
    difficulty: "hard",
    explanation: "Names of games such as hopscotch and hide-and-seek do not take an article (a, an, or the) after play."
  },
  {
    prompt: "When Dad was a boy, ______ in his class ______ an MP3 player because MP3 players were not invented yet.",
    highlight: "were not invented yet",
    options: ["everybody / had", "nobody / had", "nobody / didn’t have", "nobody / played"],
    answer: 1,
    difficulty: "hard",
    explanation: "Since MP3 players were not invented yet, zero classmates owned one (nobody). Nobody already carries a negative meaning, so it pairs with the positive past verb had (never a double negative like \"nobody didn't have\"), and we use have (not play) for owning a device."
  },
  {
    prompt: "Which sentence is CORRECT?",
    highlight: "CORRECT",
    options: [
      "Nobody in my family didn’t have an MP3 player.",
      "Everybody in my class had a mobile phone.",
      "Nobody in my family had a MP3 player.",
      "Everybody in my class play hide-and-seek yesterday."
    ],
    answer: 1,
    difficulty: "hard",
    explanation: "This correctly uses Everybody in my class + simple past had + a mobile phone. (A uses a double negative \"didn't have\" with Nobody; C wrongly uses \"a\" instead of \"an\" before MP3 player; D uses present \"play\" with \"yesterday\".)"
  },
  {
    prompt: "Which sentence is CORRECT?",
    highlight: "CORRECT",
    options: [
      "When I was young, nobody had a radio.",
      "When I was young, everybody in my family have a digital camera.",
      "When I was young, nobody played a hopscotch.",
      "When I was young, everybody in my class has a mobile phone."
    ],
    answer: 0,
    difficulty: "hard",
    explanation: "This correctly pairs nobody with the simple past verb had. (B and D wrongly use present verbs \"have\" and \"has\" for \"When I was young\"; C wrongly adds \"a\" before \"hopscotch\".)"
  }
];
