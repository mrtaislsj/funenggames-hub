// match_wendy_letter.js - Verbatim P.3 Reading Passage ("Dear Aunt,") & 9 Championship Tactical Plays
// Strict Zero-SVG, Zero-Emoji module

export const WENDY_MATCH = {
  id: "p3_wendy_letter_championship",
  title: "Wendy's Letter to Her Aunt",
  subtitle: "HALFTIME SCOUTING DOSSIER // CHAMPIONSHIP SECOND-HALF GAME PLAN",
  instruction: "Choose the best answer.",
  homeTeam: {
    code: "UND",
    name: "UNDERDOG UNITED",
    halftimeScore: 14
  },
  awayTeam: {
    code: "RVL",
    name: "APEX RIVALS",
    halftimeScore: 24
  },
  paragraphs: [
    {
      id: "p0",
      kind: "salutation",
      label: "LETTER HEADER",
      sentences: [
        { id: "s1", text: "Dear Aunt," }
      ]
    },
    {
      id: "p1",
      kind: "body",
      label: "SCOUTING BLOCK 01 // TOYS & NEW ARRIVAL",
      sentences: [
        { id: "s2", text: "My brother Alan has many toys, like balls, toy cars and teddy bears." },
        { id: "s3", text: "Mum's friend gave him a robot yesterday." }
      ]
    },
    {
      id: "p2",
      kind: "body",
      label: "SCOUTING BLOCK 02 // FAVOURITE FOODS & HABITS",
      sentences: [
        { id: "s4", text: "Alan loves eating cakes, bread and fruit, but not ice cream!" },
        { id: "s5", text: "He always makes funny noises because he is learning to speak." },
        { id: "s6", text: "It makes me laugh." }
      ]
    },
    {
      id: "p3",
      kind: "body",
      label: "SCOUTING BLOCK 03 // KITCHEN & ICE CREAM INCIDENT",
      sentences: [
        { id: "s7", text: "Mum cooked in the kitchen today." },
        { id: "s8", text: "She told me to play with Alan." },
        { id: "s9", text: "When I ate ice cream, Alan pulled my arm." },
        { id: "s10", text: "I dropped my ice cream onto his coat." },
        { id: "s11", text: "He got dirty, so Mum changed his coat, T-shirt and trousers." },
        { id: "s12", text: "I had to clean the floor." }
      ]
    },
    {
      id: "p4",
      kind: "body",
      label: "SCOUTING BLOCK 04 // DAD'S SHOES & TOUGH SPIRIT",
      sentences: [
        { id: "s13", text: "Sometimes he wears Dad's shoes and walks around." },
        { id: "s14", text: "He always falls because the shoes are too big, but he never cries." },
        { id: "s15", text: "Alan is naughty, but I love him." }
      ]
    },
    {
      id: "p5",
      kind: "signoff",
      label: "LETTER SIGN-OFF",
      sentences: [
        { id: "s16", text: "Love," },
        { id: "s17", text: "Wendy" }
      ]
    }
  ],
  questions: [
    {
      id: "q1",
      number: 1,
      playCode: "PLAY 01 // OPENING KICKOFF PASS",
      playFormation: "wing_sweep",
      pointsValue: 2,
      prompt: "Who gets the letter?",
      options: [
        "Wendy",
        "Wendy's aunt",
        "Wendy's dad",
        "Wendy's mum"
      ],
      correctIndex: 1,
      isTrueFalse: false,
      requiresEvidence: true,
      targetParagraphId: "p0",
      evidenceIds: ["s1"],
      highlightIds: ["s1"],
      scoutClue: "Check the greeting at the very top of the letter to see who Wendy is writing to.",
      coachFeedback: "Clean opening pass! 'Dear Aunt,' proves Wendy's aunt receives the letter."
    },
    {
      id: "q2",
      number: 2,
      playCode: "PLAY 02 // FAST-BREAK COUNTER",
      playFormation: "fast_break",
      pointsValue: 2,
      prompt: "What toy did Alan get yesterday?",
      options: [
        "a ball",
        "a robot",
        "a teddy bear",
        "a toy car"
      ],
      correctIndex: 1,
      isTrueFalse: false,
      requiresEvidence: true,
      targetParagraphId: "p1",
      evidenceIds: ["s3"],
      highlightIds: ["s3"],
      gentleEchoIds: ["s2"],
      gentleEchoHint: "That lists Alan's older toys. Check the next sentence for what he got yesterday!",
      scoutClue: "Scan the first body paragraph for the time word 'yesterday'.",
      coachFeedback: "Pinpoint read! Mum's friend gave Alan a robot yesterday."
    },
    {
      id: "q3",
      number: 3,
      playCode: "PLAY 03 // BLINDSIDE SCREEN",
      playFormation: "screen_press",
      pointsValue: 2,
      prompt: "Alan does not like to eat ______.",
      options: [
        "bread",
        "cakes",
        "fruit",
        "ice cream"
      ],
      correctIndex: 3,
      isTrueFalse: false,
      requiresEvidence: true,
      targetParagraphId: "p2",
      evidenceIds: ["s4"],
      highlightIds: ["s4"],
      scoutClue: "Look in the food paragraph for the contrast phrase 'but not...'.",
      coachFeedback: "Defensive gap exposed! Alan loves cakes, bread and fruit, 'but not ice cream!'"
    },
    {
      id: "q4",
      number: 4,
      playCode: "PLAY 04 // MIDFIELD THROUGH-BALL",
      playFormation: "through_ball",
      pointsValue: 2,
      prompt: "Why does Alan make funny noises?",
      options: [
        "He is learning to speak.",
        "He likes to laugh.",
        "He always falls.",
        "He always cries."
      ],
      correctIndex: 0,
      isTrueFalse: false,
      requiresEvidence: true,
      targetParagraphId: "p2",
      evidenceIds: ["s5"],
      highlightIds: ["s5"],
      scoutClue: "Find the sentence with 'funny noises' and read the reason after 'because'.",
      coachFeedback: "Laser through-ball! He makes funny noises 'because he is learning to speak.'"
    },
    {
      id: "q5",
      number: 5,
      playCode: "PLAY 05 // PRONOUN PICK-AND-ROLL",
      playFormation: "pick_roll",
      pointsValue: 2,
      prompt: "The word 'She' refers to ______.",
      options: [
        "Wendy's aunt",
        "Wendy's friend",
        "Wendy's mum",
        "Mum's friend"
      ],
      correctIndex: 2,
      isTrueFalse: false,
      requiresEvidence: true,
      targetParagraphId: "p3",
      evidenceIds: ["s7", "s8"],
      highlightIds: ["s7", "s8"],
      scoutClue: "Find 'She told me to play with Alan.' and look right before it to see who 'She' is.",
      coachFeedback: "Textbook pronoun tracking! 'Mum cooked in the kitchen today. She told me to play with Alan.'"
    },
    {
      id: "q6",
      number: 6,
      playCode: "PLAY 06 // RED-ZONE BLITZ",
      playFormation: "red_zone",
      pointsValue: 2,
      prompt: "What happened to Wendy and Alan today?",
      options: [
        "Wendy dropped her ice cream onto Alan's coat.",
        "Alan fell on the floor while Wendy ate ice cream.",
        "Alan ate an ice cream cone.",
        "Wendy dropped her ice cream onto the floor."
      ],
      correctIndex: 0,
      isTrueFalse: false,
      requiresEvidence: true,
      targetParagraphId: "p3",
      evidenceIds: ["s10"],
      highlightIds: ["s9", "s10"],
      gentleEchoIds: ["s9"],
      gentleEchoHint: "Close! Alan pulled Wendy's arm first - tap the next sentence showing where the ice cream landed!",
      scoutClue: "Check the ice cream incident in paragraph 3 to see exactly where Wendy's ice cream landed.",
      coachFeedback: "Clutch execution! Wendy says: 'I dropped my ice cream onto his coat.'"
    },
    {
      id: "q7",
      number: 7,
      playCode: "PLAY 07 // SIDELINE OVERLAP",
      playFormation: "overlap_run",
      pointsValue: 2,
      prompt: "Alan sometimes wears Dad's ______.",
      options: [
        "coat",
        "shoes",
        "trousers",
        "T-shirt"
      ],
      correctIndex: 1,
      isTrueFalse: false,
      requiresEvidence: true,
      targetParagraphId: "p4",
      evidenceIds: ["s13"],
      highlightIds: ["s13"],
      scoutClue: "Scan the final body paragraph for the word 'Sometimes' and 'Dad's'.",
      coachFeedback: "Sideline sprint wide open! 'Sometimes he wears Dad's shoes and walks around.'"
    },
    {
      id: "q8",
      number: 8,
      playCode: "PLAY 08 // FULL-FIELD VAR CHECK (TRUE)",
      playFormation: "var_press",
      pointsValue: 3,
      prompt: "Which of the following is true?",
      options: [
        "Alan cries when he falls down.",
        "Wendy cooked in the kitchen today.",
        "Alan got dirty because of the ice cream.",
        "Dad's friend gave Alan a robot."
      ],
      correctIndex: 2,
      isTrueFalse: true,
      requiresEvidence: false,
      targetParagraphId: "p3",
      evidenceIds: [],
      highlightIds: ["s10", "s11"],
      scoutClue: "DIRECT PLAY-CALL UNLOCKED: Compare all four statements against the letter to find the TRUE one.",
      coachFeedback: "Go-ahead score! Wendy dropped ice cream onto Alan's coat and he got dirty."
    },
    {
      id: "q9",
      number: 9,
      playCode: "PLAY 09 // CHAMPIONSHIP DAGGER (NOT TRUE)",
      playFormation: "championship_dagger",
      pointsValue: 3,
      prompt: "Which of the following is NOT true?",
      options: [
        "Alan has balls and teddy bears.",
        "Mum changed Alan's trousers today.",
        "Wendy cleaned the floor today.",
        "Dad's shoes fit Alan very well."
      ],
      correctIndex: 3,
      isTrueFalse: true,
      requiresEvidence: false,
      targetParagraphId: "p4",
      evidenceIds: [],
      highlightIds: ["s14"],
      scoutClue: "DIRECT PLAY-CALL UNLOCKED: Three statements match the letter. Pick the ONE statement that is NOT true!",
      coachFeedback: "CHAMPIONSHIP WINNER! Dad's shoes are 'too big' so Alan always falls - they do NOT fit him well!"
    }
  ]
};
