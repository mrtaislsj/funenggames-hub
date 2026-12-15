// lot_luca_robot.js - Archival Provenance Lot #407: "Luca the Robot" (Verbatim Curriculum Passage & 10 Questions)
// Strict Zero-SVG, Zero-Emoji module

export const LUCA_LOT = {
  id: "lot-407-luca-robot",
  lotCode: "LOT #407",
  provenanceHeader: "ROYAL AUTOMATON ARCHIVE // PROVENANCE MANUSCRIPT",
  catalogStamp: "SEALED FOLIO 407-A",
  title: "Luca the Robot",
  subtitle: "Provenance Folio & Domestic Automaton Ledger",
  paragraphs: [
    {
      id: "p1",
      sentences: [
        {
          id: "s1",
          text: "Dad buys Jack a robot because he studies hard.",
          uvBasic: ["robot", "studies hard"],
          uvDeep: ["Dad", "Jack", "because"]
        },
        {
          id: "s2",
          text: "Jack calls it Luca.",
          uvBasic: ["Luca"],
          uvDeep: ["Jack", "calls"]
        },
        {
          id: "s3",
          text: "Luca plays cards, chess and basketball with Jack, but not computer games.",
          uvBasic: ["cards", "chess", "basketball", "computer games"],
          uvDeep: ["but not"]
        },
        {
          id: "s4",
          text: "Jack feels happy to play with Luca.",
          uvBasic: ["happy"],
          uvDeep: ["Luca"]
        }
      ]
    },
    {
      id: "p2",
      sentences: [
        {
          id: "s5",
          text: "Jack likes many sports.",
          uvBasic: ["sports"],
          uvDeep: ["many"]
        },
        {
          id: "s6",
          text: "He likes tennis, football and volleyball.",
          uvBasic: ["tennis", "football", "volleyball"],
          uvDeep: ["likes"]
        },
        {
          id: "s7",
          text: "One night, he wants to watch football on TV.",
          uvBasic: ["One night", "football", "TV"],
          uvDeep: ["watch"]
        },
        {
          id: "s8",
          text: "But he has lots of homework.",
          uvBasic: ["homework"],
          uvDeep: ["lots of"]
        },
        {
          id: "s9",
          text: "He asks Luca to help him.",
          uvBasic: ["Luca"],
          uvDeep: ["help"]
        },
        {
          id: "s10",
          text: "Luca finishes all the homework for him.",
          uvBasic: ["finishes", "homework"],
          uvDeep: ["Luca", "all"]
        },
        {
          id: "s11",
          text: "Jack is excited.",
          uvBasic: ["excited"],
          uvDeep: ["Jack"]
        }
      ]
    },
    {
      id: "p3",
      sentences: [
        {
          id: "s12",
          text: "On another day, Luca does Jack's homework again.",
          uvBasic: ["On another day", "homework"],
          uvDeep: ["again"]
        },
        {
          id: "s13",
          text: "Jack just listens to music and goes to sleep.",
          uvBasic: ["music", "sleep"],
          uvDeep: ["listens", "goes"]
        },
        {
          id: "s14",
          text: "After one month, Jack takes his exam.",
          uvBasic: ["After one month", "exam"],
          uvDeep: ["Jack"]
        },
        {
          id: "s15",
          text: "He gets bad results.",
          uvBasic: ["bad results"],
          uvDeep: ["gets"]
        },
        {
          id: "s16",
          text: "Dad feels disappointed and shakes his head.",
          uvBasic: ["disappointed", "shakes his head"],
          uvDeep: ["Dad"]
        },
        {
          id: "s17",
          text: "Jack is sad.",
          uvBasic: ["sad"],
          uvDeep: ["Jack"]
        }
      ]
    },
    {
      id: "p4",
      sentences: [
        {
          id: "s18",
          text: "The next day, Luca wants to do Jack's homework again.",
          uvBasic: ["The next day", "homework"],
          uvDeep: ["wants", "again"]
        },
        {
          id: "s19",
          text: 'Jack says, "Stop! Let me do it!',
          uvBasic: ["Stop", "it"],
          uvDeep: ["Let me"]
        },
        {
          id: "s20",
          text: 'But Luca, you can teach me when I have questions."',
          uvBasic: ["teach me", "questions"],
          uvDeep: ["Luca", "when"]
        }
      ]
    }
  ],
  questions: [
    {
      id: "q1",
      number: 1,
      lotTag: "PLATE 01 // PROVENANCE MOTIVE",
      stageBeat: "gift_study",
      stageCaption: "EXHIBIT 01 // CLOCKWORK GIFT & STUDY LEDGER",
      skill: "Cause & Effect",
      prompt: "Why does Dad give Jack a robot?",
      options: [
        "Jack studies hard.",
        "Jack likes sports.",
        "Jack plays many games.",
        "Jack likes playing with robots."
      ],
      correctIndex: 0,
      validEvidenceIds: ["s1"],
      gentleEchoIds: ["s2"],
      focusParagraphId: "p1",
      xrayBasic: 'Look for the reason word "because" in Paragraph 1.',
      xrayDeep: 'SUBTEXT // "because he studies hard" directly links Dad buying the robot to Jack\'s effort in his studies.',
      explanation: 'Paragraph 1 states: "Dad buys Jack a robot because he studies hard."'
    },
    {
      id: "q2",
      number: 2,
      lotTag: "PLATE 02 // MECHANISM EXCLUSION",
      stageBeat: "games_filter",
      stageCaption: "EXHIBIT 02 // CHESS KNIGHT, BASKETBALL & CRT EXCLUSION",
      skill: "Negative Detail",
      prompt: "Luca does not play ______ with Jack.",
      options: [
        "basketball",
        "cards",
        "chess",
        "computer games"
      ],
      correctIndex: 3,
      validEvidenceIds: ["s3"],
      gentleEchoIds: ["s4"],
      focusParagraphId: "p1",
      xrayBasic: 'Check Paragraph 1 for the contrast words "but not".',
      xrayDeep: 'SUBTEXT // Luca plays three games (cards, chess, basketball), followed by "but not computer games."',
      explanation: 'Paragraph 1 notes Luca plays cards, chess and basketball with Jack, "but not computer games."'
    },
    {
      id: "q3",
      number: 3,
      lotTag: "PLATE 03 // EVENING BROADCAST",
      stageBeat: "tv_football",
      stageCaption: "EXHIBIT 03 // NIGHTTIME TELEVISION BROADCAST LOG",
      skill: "Specific Detail",
      prompt: "Jack wants to watch ______ on TV one night.",
      options: [
        "basketball",
        "football",
        "tennis",
        "volleyball"
      ],
      correctIndex: 1,
      validEvidenceIds: ["s7"],
      gentleEchoIds: ["s6"],
      focusParagraphId: "p2",
      xrayBasic: 'Find the time phrase "One night" in Paragraph 2.',
      xrayDeep: 'SUBTEXT // Jack likes tennis, football and volleyball, but "One night" he specifically wants to watch football on TV.',
      explanation: 'Paragraph 2 states: "One night, he wants to watch football on TV."'
    },
    {
      id: "q4",
      number: 4,
      lotTag: "PLATE 04 // EMOTIONAL IMPRINT",
      stageBeat: "quill_homework",
      stageCaption: "EXHIBIT 04 // AUTOMATED HOMEWORK QUILL & REACTION",
      skill: "Sequence & Feeling",
      prompt: "After Luca finishes the homework, Jack feels ______.",
      options: [
        "bad",
        "excited",
        "sad",
        "sleepy"
      ],
      correctIndex: 1,
      validEvidenceIds: ["s11", "s10"],
      gentleEchoIds: ["s9"],
      focusParagraphId: "p2",
      xrayBasic: 'Look right after Luca finishes all the homework in Paragraph 2.',
      xrayDeep: 'SUBTEXT // Immediately after "Luca finishes all the homework for him," the manuscript records: "Jack is excited."',
      explanation: 'Right after Luca finishes all the homework in Paragraph 2, "Jack is excited."'
    },
    {
      id: "q5",
      number: 5,
      lotTag: "PLATE 05 // SECOND INCIDENT",
      stageBeat: "music_sleep",
      stageCaption: "EXHIBIT 05 // PHONOGRAPH MELODY & SLUMBER TRACE",
      skill: "Concurrent Action",
      prompt: "When Luca does Jack's homework, Jack ______.",
      options: [
        "plays basketball and goes to sleep",
        "plays the guitar and does homework",
        "listens to music and goes to sleep",
        "watches TV and plays cards"
      ],
      correctIndex: 2,
      validEvidenceIds: ["s13", "s12"],
      gentleEchoIds: ["s10"],
      focusParagraphId: "p3",
      xrayBasic: 'Inspect the start of Paragraph 3 ("On another day...").',
      xrayDeep: 'SUBTEXT // While Luca does Jack\'s homework again, "Jack just listens to music and goes to sleep."',
      explanation: 'Paragraph 3 records: "On another day, Luca does Jack\'s homework again. Jack just listens to music and goes to sleep."'
    },
    {
      id: "q6",
      number: 6,
      lotTag: "PLATE 06 // EXPRESSION INFERENCE",
      stageBeat: "exam_disappointed",
      stageCaption: "EXHIBIT 06 // EXAM REPORT & PATERNAL EXPRESSION",
      skill: "Inference & Vocabulary",
      prompt: "Dad feels disappointed. How does he look?",
      options: [
        "unhappy",
        "sleepy",
        "happy",
        "afraid"
      ],
      correctIndex: 0,
      validEvidenceIds: ["s16"],
      gentleEchoIds: ["s15", "s17"],
      focusParagraphId: "p3",
      xrayBasic: 'INFERENCE // Read how Dad reacts to Jack\'s bad exam results in Paragraph 3.',
      xrayDeep: 'INFERENCE SUBTEXT // "Disappointed" + "shakes his head" after bad exam results means Dad looks let down and unhappy.',
      explanation: '"Disappointed" and shaking his head at bad exam results means Dad looks unhappy.'
    },
    {
      id: "q7",
      number: 7,
      lotTag: "PLATE 07 // PRONOUN TRACE",
      stageBeat: "stop_do_it",
      stageCaption: "EXHIBIT 07 // PRONOUN ANTECEDENT LINK ('IT')",
      skill: "Pronoun Reference",
      prompt: "The word 'it' refers to ______.",
      options: [
        "the exam",
        "the homework",
        "the next day",
        "the TV"
      ],
      correctIndex: 1,
      validEvidenceIds: ["s18", "s19"],
      gentleEchoIds: ["s20"],
      focusParagraphId: "p4",
      xrayBasic: 'REFERENCE // Read the sentence right before Jack says "Stop! Let me do it!"',
      xrayDeep: 'REFERENCE SUBTEXT // Luca wants to do "Jack\'s homework" again -> Jack says "Let me do it!" Therefore, "it" = the homework.',
      explanation: 'Luca wants to do Jack\'s homework again, and Jack says "Let me do it!" — so "it" refers to the homework.'
    },
    {
      id: "q8",
      number: 8,
      lotTag: "PLATE 08 // FINAL RESOLUTION",
      stageBeat: "teach_jack",
      stageCaption: "EXHIBIT 08 // TUTOR AUTOMATON CHALKBOARD PROTOCOL",
      skill: "Story Resolution",
      prompt: "What can Luca do at the end of the story?\nLuca can ______.",
      options: [
        "ask Dad to help",
        "do Jack's homework",
        "stop listening to music",
        "teach Jack"
      ],
      correctIndex: 3,
      validEvidenceIds: ["s20"],
      gentleEchoIds: ["s19"],
      focusParagraphId: "p4",
      xrayBasic: 'INFERENCE // Read Jack\'s final spoken line at the end of Paragraph 4.',
      xrayDeep: 'INFERENCE SUBTEXT // Jack says, "you can teach me when I have questions." Luca\'s new job is to teach Jack.',
      explanation: 'At the end of the story, Jack tells Luca: "you can teach me when I have questions."'
    },
    {
      id: "q9",
      number: 9,
      lotTag: "PLATE 09 // DIRECT VERIFICATION (TRUE)",
      stageBeat: "scales_truth",
      stageCaption: "EXHIBIT 09 // GRAND BALANCE OF AUTHENTIC STATEMENTS",
      skill: "True / False Statement",
      skipEvidence: true,
      prompt: "Which of the following is true?",
      options: [
        "Jack buys Luca for his dad.",
        "Luca can play chess and basketball.",
        "Jack gets good results in his exam.",
        "Luca does Jack's homework at the end of the story."
      ],
      correctIndex: 1,
      validEvidenceIds: ["s3"],
      focusParagraphId: "p1",
      xrayBasic: 'COMPARE // Test each option against Paragraphs 1, 3, and 4.',
      xrayDeep: 'AUDIT // A is reversed (Dad buys Luca for Jack); C is false (bad results); D is false (Jack stops Luca). B matches Paragraph 1!',
      explanation: 'Paragraph 1 confirms: "Luca plays cards, chess and basketball with Jack."'
    },
    {
      id: "q10",
      number: 10,
      lotTag: "PLATE 10 // FORGERY DETECTION (NOT TRUE)",
      stageBeat: "scales_forgery",
      stageCaption: "EXHIBIT 10 // FINAL FORGERY STATEMENT EXPOSURE",
      skill: "True / False Statement",
      skipEvidence: true,
      prompt: "Which of the following is NOT true?",
      options: [
        "Jack likes playing tennis and volleyball.",
        "Luca helps Jack finish his homework twice.",
        "Dad shakes his head when he sees Jack's exam results.",
        "Jack plays computer games with Luca."
      ],
      correctIndex: 3,
      validEvidenceIds: ["s3"],
      focusParagraphId: "p1",
      xrayBasic: 'FORGERY HUNT // Three statements match the manuscript; spot the one contradiction!',
      xrayDeep: 'AUDIT // A (P2), B (P2 + P3 = twice), and C (P3) are all true. Paragraph 1 explicitly says "but not computer games" — so D is NOT true!',
      explanation: 'Paragraph 1 explicitly states Luca plays cards, chess and basketball with Jack, "but not computer games."'
    }
  ]
};
