// dive_zoo_expedition.js - Recovered Capsule #03: "Let's Clean Up the Zoo!" (10 Verbatim Questions + Q11 Leviathan Dual-Log Boss)
// Strict Zero-SVG, Zero-Emoji module

export const ZOO_DIVE = {
  id: "dive_01_zoo_capsule",
  code: "CAPSULE-03",
  title: "Let's Clean Up the Zoo!",
  subTitle: "Sunken Research Buoy Archive // Trench Sector 03",
  difficulty: "P.3 CLOSE READING // 10 CORE + LEVIATHAN BOSS",
  startDepthMeters: 400,
  maxDepthMeters: 3800,
  brief:
    "Descend into the Mariana Research Trench aboard DSV Nautilus-III. Read the recovered waterproof story log 'Let's Clean Up the Zoo!', tap exact evidence lines to release brass depth-gauge locks, avoid 2-second sonar interference static, and link dual log entries at 3,800m to repel the Trench Leviathan.",
  paragraphs: [
    {
      id: "p1",
      zoneLabel: "PARAGRAPH 01 // KEN'S HOME",
      sentences: [
        { id: "s1", text: "Ken the monkey lives in a zoo." },
        { id: "s2", text: "He does not like other animals to come near his home." }
      ]
    },
    {
      id: "p2",
      zoneLabel: "PARAGRAPH 02 // DAYTIME VISITORS",
      sentences: [
        { id: "s3", text: "Many people come to the zoo every day." },
        {
          id: "s4",
          text: "They bring their lunchboxes and drinks, but they throw away their paper plates and paper spoons after lunch."
        },
        { id: "s5", text: "They do not put them in the rubbish bins." },
        { id: "s6", text: "Ken is sad." }
      ]
    },
    {
      id: "p3",
      zoneLabel: "PARAGRAPH 03 // NIGHT RUBBISH PATROL",
      sentences: [
        { id: "s7", text: "At night, Donna the bear walks near Ken's home with some bags." },
        { id: "s8", text: "Ken is angry because Donna collects the rubbish near his home." },
        { id: "s9", text: "Donna steps on a glass bottle and hurts her foot." },
        { id: "s10", text: "She cannot walk." }
      ]
    },
    {
      id: "p4",
      zoneLabel: "PARAGRAPH 04 // ANIMAL RESCUE TEAM",
      sentences: [
        { id: "s11", text: "Ken tells other animals to help Donna." },
        { id: "s12", text: "The horse, elephant and panda come, but Tom the tiger cannot." },
        { id: "s13", text: "He is ill." },
        { id: "s14", text: "Then, Sam the camel joins them." },
        { id: "s15", text: "He has four long legs and a very long neck." },
        { id: "s16", text: "He carries the rubbish on his back." }
      ]
    },
    {
      id: "p5",
      zoneLabel: "PARAGRAPH 05 // CLEAN ZOO FINALE",
      sentences: [
        { id: "s17", text: "Now the zoo is clean." },
        { id: "s18", text: "Ken is happy." }
      ]
    }
  ],

  bossLogs: [
    {
      id: "log_a",
      code: "SONAR LOG A",
      title: "LOG ENTRY A // NIGHT WATCH TRANSCRIPT",
      hintLabel: "SLOT 1: TAP WHAT HURT DONNA'S FOOT",
      paragraphs: [
        {
          id: "la_p1",
          sentences: [
            { id: "la_s7", text: "At night, Donna the bear walks near Ken's home with some bags." },
            { id: "la_s8", text: "Ken is angry because Donna collects the rubbish near his home." },
            { id: "la_s9", text: "Donna steps on a glass bottle and hurts her foot." },
            { id: "la_s10", text: "She cannot walk." }
          ]
        }
      ]
    },
    {
      id: "log_b",
      code: "SONAR LOG B",
      title: "LOG ENTRY B // RESCUE TEAM FIELD NOTES",
      hintLabel: "SLOT 2: TAP HOW SAM CARRIED THE RUBBISH",
      paragraphs: [
        {
          id: "lb_p1",
          sentences: [
            { id: "lb_s12", text: "The horse, elephant and panda come, but Tom the tiger cannot." },
            { id: "lb_s14", text: "Then, Sam the camel joins them." },
            { id: "lb_s15", text: "He has four long legs and a very long neck." },
            { id: "lb_s16", text: "He carries the rubbish on his back." }
          ]
        }
      ]
    }
  ],

  questions: [
    {
      id: "q1",
      number: 1,
      depthMeters: 400,
      zoneName: "SUNLIT SHELF",
      partLabel: "DEPTH 400M // EVIDENCE LOCK",
      skill: "Literal Detail",
      prompt: "Ken does not want other animals to come ______.",
      requiredSentenceIds: ["s2"],
      redHerrings: {
        s1: "That tells us Ken lives in a zoo, not where he does not want other animals to come.",
        s7: "Donna walks near his home at night, but find the sentence in Paragraph 1 about what Ken does not like!"
      },
      options: ["after lunch", "near his home", "near the people", "to the zoo"],
      correctIndex: 1,
      explanation: "Paragraph 1 states: 'He does not like other animals to come near his home.'"
    },
    {
      id: "q2",
      number: 2,
      depthMeters: 700,
      zoneName: "TWILIGHT DROP",
      partLabel: "DEPTH 700M // PRONOUN SONAR",
      skill: "Pronoun Reference",
      prompt: "The word 'They' refers to ______.",
      highlightWord: { sentenceId: "s4", word: "They" },
      requiredSentenceIds: ["s3"],
      gentleEchoIds: {
        s4: "Good eye — that sentence starts with 'They'! Now tap the sentence right BEFORE it to show WHO 'They' refers to."
      },
      redHerrings: {
        s2: "'Other animals' is in Paragraph 1. Look right before 'They bring their lunchboxes...' in Paragraph 2!",
        s5: "That sentence also uses 'They' — look at the first sentence of Paragraph 2 to see who 'They' means."
      },
      options: ["other animals", "many people", "the lunchboxes", "the drinks"],
      correctIndex: 1,
      explanation: "Paragraph 2 begins: 'Many people come to the zoo every day. They bring their lunchboxes and drinks...' So 'They' refers to many people."
    },
    {
      id: "q3",
      number: 3,
      depthMeters: 1000,
      zoneName: "KELP CANYON",
      partLabel: "DEPTH 1,000M // ITEM SCAN",
      skill: "Information Grouping",
      prompt: "People throw away their ______ at the zoo.",
      subItems: ["paper plates", "paper spoons", "rubbish bins", "bags"],
      requiredSentenceIds: ["s4"],
      redHerrings: {
        s5: "They do NOT put rubbish in the rubbish bins — they do not throw away the bins!",
        s7: "Donna brings bags at night; visitors do not throw away bags."
      },
      options: ["1 and 2", "2 and 3", "1 and 4", "3 and 4"],
      correctIndex: 0,
      explanation: "Paragraph 2 states: '...they throw away their paper plates and paper spoons after lunch.' (1 and 2)."
    },
    {
      id: "q4",
      number: 4,
      depthMeters: 1300,
      zoneName: "THERMAL RIDGE",
      partLabel: "DEPTH 1,300M // CAUSE & EFFECT",
      skill: "Cause & Effect",
      prompt: "Why is Ken angry?",
      requiredSentenceIds: ["s8"],
      redHerrings: {
        s6: "That says Ken is SAD earlier in the day. Look in Paragraph 3 for why Ken is ANGRY!",
        s7: "Close! That says Donna walks near his home — tap the very next sentence that says 'Ken is angry because...'!"
      },
      options: [
        "Donna breaks her bags.",
        "Donna cannot walk.",
        "Donna collects the rubbish near his home.",
        "No one helps Donna."
      ],
      correctIndex: 2,
      explanation: "Paragraph 3 states: 'Ken is angry because Donna collects the rubbish near his home.'"
    },
    {
      id: "q5",
      number: 5,
      depthMeters: 1600,
      zoneName: "SUNKEN HULL",
      partLabel: "DEPTH 1,600M // HAZARD TRACE",
      skill: "Literal Detail",
      prompt: "A ______ hurts Donna's foot.",
      requiredSentenceIds: ["s9"],
      redHerrings: {
        s10: "'She cannot walk' is what happens AFTER she gets hurt. Tap the sentence naming what she steps on!"
      },
      options: ["rubbish bin", "bear", "bag", "glass bottle"],
      correctIndex: 3,
      explanation: "Paragraph 3 states: 'Donna steps on a glass bottle and hurts her foot.'"
    },
    {
      id: "q6",
      number: 6,
      depthMeters: 1900,
      zoneName: "MIDNIGHT REEF",
      partLabel: "DEPTH 1,900M // CREW MANIFEST",
      skill: "Literal Detail",
      prompt: "Which animal cannot help Donna?",
      requiredSentenceIds: ["s12"],
      redHerrings: {
        s13: "'He is ill' tells us WHY he cannot help — tap the sentence right before it that names WHICH animal cannot help!"
      },
      options: ["the horse", "the panda", "the elephant", "the tiger"],
      correctIndex: 3,
      explanation: "Paragraph 4 states: 'The horse, elephant and panda come, but Tom the tiger cannot.'"
    },
    {
      id: "q7",
      number: 7,
      depthMeters: 2200,
      zoneName: "BIOLUMINESCENT BASIN",
      partLabel: "DEPTH 2,200M // SPECIES ID",
      skill: "Character Identification",
      prompt: "Sam has four long legs and a very long neck. What animal is Sam?",
      requiredSentenceIds: ["s14"],
      redHerrings: {
        s15: "That repeats Sam's four long legs and long neck — tap the sentence right BEFORE it that tells us what animal Sam is!"
      },
      options: ["a camel", "a kangaroo", "a peacock", "a rabbit"],
      correctIndex: 0,
      explanation: "Paragraph 4 states: 'Then, Sam the camel joins them.'"
    },
    {
      id: "q8",
      number: 8,
      depthMeters: 2500,
      zoneName: "BASALT CHASM",
      partLabel: "DEPTH 2,500M // STORY ARC",
      skill: "Story Sequence",
      prompt: "At the end of the story, Ken is ______.",
      requiredSentenceIds: ["s18"],
      redHerrings: {
        s6: "Ken was sad in Paragraph 2 — check the very END of the story!",
        s8: "Ken was angry at night in Paragraph 3 — check the very END of the story!",
        s17: "Almost! 'Now the zoo is clean.' is right before how Ken feels — tap the last sentence!"
      },
      options: ["angry", "dizzy", "happy", "sad"],
      correctIndex: 2,
      explanation: "At the end of Paragraph 5, the story concludes: 'Now the zoo is clean. Ken is happy.'"
    },
    {
      id: "q9",
      number: 9,
      depthMeters: 2900,
      zoneName: "PRESSURE GATE",
      partLabel: "DEPTH 2,900M // TRUE STATEMENT (LOCKS OPEN)",
      skill: "True / False Verification",
      skipEvidence: true,
      prompt: "Which of the following is true?",
      requiredSentenceIds: [],
      options: [
        "People put their rubbish in the bins.",
        "Donna hurts her foot in the morning.",
        "Tom the tiger does not help Donna because he is sick.",
        "Ken carries the rubbish on his back."
      ],
      correctIndex: 2,
      explanation: "'Tom the tiger cannot. He is ill.' ('ill' means sick, so C is true!)."
    },
    {
      id: "q10",
      number: 10,
      depthMeters: 3300,
      zoneName: "ABYSSAL RIM",
      partLabel: "DEPTH 3,300M // NOT TRUE CHECK (LOCKS OPEN)",
      skill: "True / False Verification",
      skipEvidence: true,
      prompt: "Which of the following is NOT true?",
      requiredSentenceIds: [],
      options: [
        "People bring drinks to the zoo.",
        "Donna has some bags with her at night.",
        "The panda helps Donna clean up the zoo.",
        "Ken is happy when Donna walks near his home."
      ],
      correctIndex: 3,
      explanation: "Ken is ANGRY (not happy) when Donna walks near his home and collects rubbish at night."
    },
    {
      id: "q11_boss",
      number: 11,
      mode: "LEVIATHAN_DUAL",
      isBoss: true,
      depthMeters: 3800,
      zoneName: "LEVIATHAN TRENCH",
      partLabel: "DEPTH 3,800M // LEVIATHAN DUAL-LOG BOSS",
      skill: "Dual-Log Synthesis",
      prompt:
        "LEVIATHAN ENCOUNTER: Link TWO separate log entries — tap what hurt Donna's foot in Log Entry A AND how Sam carried the rubbish in Log Entry B — to fire the Harmonic Repulsor!",
      requiredSentenceIds: ["la_s9", "lb_s16"],
      redHerrings: {
        la_s7: "That tells us Donna walked with bags — tap the sentence in Log A showing what hurt her foot!",
        la_s8: "That explains why Ken was angry — tap the sentence in Log A showing what hurt Donna's foot!",
        lb_s12: "That lists the horse, elephant, panda, and Tom — tap the sentence in Log B showing how Sam carried the rubbish!",
        lb_s15: "That describes Sam's legs and neck — tap the next sentence in Log B showing how he carried the rubbish!"
      },
      options: [
        "Donna hurt her foot on a glass bottle, so Sam the camel carried the rubbish on his back to help clean the zoo.",
        "Tom the tiger carried the rubbish on his back because Donna stepped on a paper spoon.",
        "Ken stepped on a glass bottle in the morning, so visitors put their lunchboxes in the bins.",
        "Sam the camel was ill at night, so Donna carried all the bags home by herself."
      ],
      correctIndex: 0,
      explanation:
        "Dual-Log Link Verified: Log A confirms Donna hurt her foot on a glass bottle, and Log B confirms Sam the camel carried the rubbish on his back!"
    }
  ]
};
