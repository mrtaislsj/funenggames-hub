// mission_clever_mouse.js - Verbatim P.3 Reading Passage ("A Clever Mouse") & Starport Tower 9 Flight Waves
// Strict Zero-SVG, Zero-Emoji module

export const CLEVER_MOUSE_MISSION = {
  id: "a_clever_mouse_p3",
  title: "A Clever Mouse",
  gradeTag: "P.3 Reading",
  sectorCode: "ORBITAL SECTOR 09 // FOREST-BEACH RELAY",
  advisoryBanner: "SOLAR-STORM ADVISORY LEVEL 2 // CROSS-CHECK PILOT LOGS & CARGO MANIFESTS BEFORE CLEARANCE",
  paragraphs: [
    {
      id: "p1",
      logTag: "FLIGHT LOG 01 // FOREST SECTOR INCIDENT",
      sentences: [
        { id: "s1", text: "In the forest, Leo the lion and Tim the tiger sometimes fight." },
        { id: "s2", text: "They throw bananas and tomatoes near the river." },
        { id: "s3", text: "They also break houses." }
      ]
    },
    {
      id: "p2",
      logTag: "FLIGHT LOG 02 // SHELTER & CREW REPORT",
      sentences: [
        { id: "s4", text: "Many animals are sad because they have no place to live." },
        { id: "s5", text: "But no one can stop Leo and Tim." },
        { id: "s6", text: "The elephant, bear and monkey are afraid to talk to them, but Mary the mouse is not." },
        { id: "s7", text: "The animals ask Mary to help." }
      ]
    },
    {
      id: "p3",
      logTag: "CARGO MANIFEST 03 // GIFT PARCEL ROUTING",
      sentences: [
        {
          id: "s8",
          text: 'Mary gives Leo chocolates and says, "Tim gives them to you. He wants to be friends with you. Please come to the party at the beach tomorrow."'
        },
        { id: "s9", text: "Then Mary gives Tim cookies and says the same thing." }
      ]
    },
    {
      id: "p4",
      logTag: "FLIGHT LOG 04 // BEACH LANDING RENDEZVOUS",
      sentences: [
        { id: "s10", text: "The next day, all the animals come to the party." },
        { id: "s11", text: "When Leo meets Tim, they laugh and shake hands." },
        { id: "s12", text: "They don't fight again." }
      ]
    },
    {
      id: "p5",
      logTag: "TOWER COMMENDATION 05 // ALL-CLEAR BROADCAST",
      sentences: [
        { id: "s13", text: "All animals smile and clap." },
        { id: "s14", text: 'They praise Mary for her good job and say, "You are clever!".' }
      ]
    }
  ],

  questions: [
    {
      id: "q1",
      number: 1,
      callsign: "FLT-101 // HAULER-LEO",
      shipClass: "HAULER",
      clearanceType: "QUARANTINE",
      bayLabel: "BAY-A",
      advisory: "DAMAGE REPORT: Spot the exact structural violation in Flight Log 01 to unlock quarantine comms.",
      skill: "Detail Retrieval",
      prompt: "Leo and Tim break ______ when they fight.",
      options: ["the forest", "bananas", "tomatoes", "houses"],
      correctIndex: 3,
      requiredSentenceIds: ["s3"],
      gentleSentenceIds: ["s1", "s2"],
      targetParagraphId: "p1",
      gentleHint: "Right sector! That line mentions fighting or throwing fruit -- tap the exact sentence stating what they break.",
      unlockNote: "Structural damage confirmed: 'They also break houses.' Comms switch disengaged!",
      explain: "Paragraph 1 states: 'They also break houses.'"
    },
    {
      id: "q2",
      number: 2,
      callsign: "FLT-102 // RELIEF-ARK",
      shipClass: "TANKER",
      clearanceType: "LANDING",
      bayLabel: "BAY-B",
      advisory: "EVACUATION MANIFEST: Tap the exact reason the animals need emergency housing clearance.",
      skill: "Cause & Effect",
      prompt: "Why are many animals sad?",
      options: [
        "No one helps them.",
        "No one likes the lion and the tiger.",
        "They have no place to live.",
        "They have no food."
      ],
      correctIndex: 2,
      requiredSentenceIds: ["s4"],
      gentleSentenceIds: ["s5"],
      targetParagraphId: "p2",
      gentleHint: "Close! Look one sentence higher in Flight Log 02 for why many animals are sad.",
      unlockNote: "Shelter anomaly verified: 'Many animals are sad because they have no place to live.'",
      explain: "Paragraph 2 says: 'Many animals are sad because they have no place to live.'"
    },
    {
      id: "q3",
      number: 3,
      callsign: "FLT-103 // SCOUT-MARY",
      shipClass: "SHUTTLE",
      clearanceType: "LANDING",
      bayLabel: "BAY-A",
      advisory: "PILOT ROSTER CHECK: Verify which brave pilot is NOT afraid to hail Leo and Tim.",
      skill: "Character Comparison",
      prompt: "Which animal is not afraid of Leo and Tim?",
      options: ["the bear", "the elephant", "the monkey", "the mouse"],
      correctIndex: 3,
      requiredSentenceIds: ["s6"],
      gentleSentenceIds: ["s7"],
      targetParagraphId: "p2",
      gentleHint: "Almost there! Tap the sentence just above that compares the elephant, bear, monkey, and Mary the mouse.",
      unlockNote: "Pilot clearance verified: Mary the mouse is not afraid!",
      explain: "Paragraph 2 says: 'The elephant, bear and monkey are afraid to talk to them, but Mary the mouse is not.'"
    },
    {
      id: "q4",
      number: 4,
      callsign: "FLT-104 // PARCEL-ALPHA",
      shipClass: "HAULER",
      clearanceType: "LANDING",
      bayLabel: "BAY-B",
      advisory: "CARGO TAG AUDIT: Trace the pronoun 'them' in Mary's radio message to Leo.",
      skill: "Pronoun Reference",
      prompt: "The word 'them' refers to ______.",
      options: ["chocolates", "cookies", "friends", "Mary and Leo"],
      correctIndex: 0,
      requiredSentenceIds: ["s8"],
      gentleSentenceIds: ["s6"],
      targetParagraphId: "p3",
      gentleHint: "Check Cargo Manifest 03 where Mary hands a gift to Leo and says 'Tim gives them to you.'",
      unlockNote: "Cargo tag traced: Mary gives Leo chocolates and says 'Tim gives them to you.'",
      explain: "In Paragraph 3, Mary gives Leo chocolates and says 'Tim gives them to you', so 'them' refers to chocolates."
    },
    {
      id: "q5",
      number: 5,
      callsign: "FLT-105 // SOLAR-BEACH",
      shipClass: "SHUTTLE",
      clearanceType: "LANDING",
      bayLabel: "BAY-A",
      advisory: "VECTOR VERIFICATION: Confirm the exact landing zone coordinates for tomorrow's party.",
      skill: "Setting & Location",
      prompt: "Where is the party?",
      options: ["at the beach", "in Mary's house", "near the forest", "near the river"],
      correctIndex: 0,
      requiredSentenceIds: ["s8"],
      gentleSentenceIds: ["s10"],
      targetParagraphId: "p3",
      gentleHint: " Flight Log 04 mentions coming to the party -- check Cargo Manifest 03 for WHERE the party is held!",
      unlockNote: "Landing vector locked: 'Please come to the party at the beach tomorrow.'",
      explain: "Mary invites Leo and Tim to 'the party at the beach tomorrow.'"
    },
    {
      id: "q6",
      number: 6,
      callsign: "FLT-106 // PARCEL-BETA",
      shipClass: "CORVETTE",
      clearanceType: "LANDING",
      bayLabel: "BAY-B",
      advisory: "MANIFEST CROSS-CHECK: Confirm the exact cargo item Mary delivers to Tim.",
      skill: "Detail Retrieval",
      prompt: "What does Mary give Tim?",
      options: ["bananas", "cookies", "chocolates", "tomatoes"],
      correctIndex: 1,
      requiredSentenceIds: ["s9"],
      gentleSentenceIds: ["s8"],
      targetParagraphId: "p3",
      gentleHint: "That line lists Leo's chocolates -- tap the very next sentence for what Mary gives Tim!",
      unlockNote: "Manifest item verified: 'Then Mary gives Tim cookies and says the same thing.'",
      explain: "Paragraph 3 states: 'Then Mary gives Tim cookies and says the same thing.'"
    },
    {
      id: "q7",
      number: 7,
      callsign: "FLT-107 // DIPLOMAT-07",
      shipClass: "SHUTTLE",
      clearanceType: "LANDING",
      bayLabel: "BAY-A",
      advisory: "DOCKING TELEMETRY: Verify how Leo and Tim greet each other upon landing at the party.",
      skill: "Sequence & Action",
      prompt: "When Leo and Tim meet at the party, they ______.",
      options: [
        "laugh and shake hands",
        "look surprised and shake hands",
        "clap their hands",
        "fight with each other"
      ],
      correctIndex: 0,
      requiredSentenceIds: ["s11"],
      gentleSentenceIds: ["s10", "s12"],
      targetParagraphId: "p4",
      gentleHint: "Right log! Tap the exact middle sentence showing what happens the moment Leo meets Tim.",
      unlockNote: "Peaceful docking confirmed: 'When Leo meets Tim, they laugh and shake hands.'",
      explain: "Paragraph 4 states: 'When Leo meets Tim, they laugh and shake hands.'"
    },
    {
      id: "q8",
      number: 8,
      callsign: "FLT-108 // STAR-HERALD",
      shipClass: "TANKER",
      clearanceType: "LANDING",
      bayLabel: "BAY-B",
      advisory: "COMMS DECODER: Tap the commendation broadcast in Log 05 to decode the word 'praise'.",
      skill: "Vocabulary in Context",
      prompt: "The word 'praise' means ______.",
      options: ["fight", "make friends", "say nice words", "stop"],
      correctIndex: 2,
      requiredSentenceIds: ["s14"],
      gentleSentenceIds: ["s13"],
      targetParagraphId: "p5",
      gentleHint: "Close! Tap the next sentence where the animals praise Mary and tell her 'You are clever!'.",
      unlockNote: "Signal decoded: Saying 'You are clever!' for her good job means saying nice words!",
      explain: "The animals praise Mary for her good job and say 'You are clever!', which means saying nice words."
    },
    {
      id: "q9",
      number: 9,
      callsign: "FLT-109 // SOLAR-ADVISORY",
      shipClass: "CORVETTE",
      clearanceType: "LANDING",
      bayLabel: "BAY-A",
      advisory: "TRUE / FALSE DIRECT CLEARANCE: Comms switch auto-unlocked! Review the full log freely (no tap needed).",
      skill: "True / False Statement",
      skipEvidence: true,
      prompt: "Which of the following is true?",
      options: [
        "Tim gives chocolates to Leo.",
        "The bear is not afraid of Leo and Tim.",
        "Leo and Tim throw fruit near the river.",
        "Only Leo and Tim go to the party."
      ],
      correctIndex: 2,
      requiredSentenceIds: [],
      gentleSentenceIds: [],
      targetParagraphId: "p1",
      unlockNote: "Direct Clearance Active -- no evidence tap required for True/False statements.",
      explain: "Leo and Tim throw bananas and tomatoes (which are fruit) near the river."
    },
    {
      id: "q10",
      number: 10,
      callsign: "FLT-110 // CUSTOMS-SWEEP",
      shipClass: "CORVETTE",
      clearanceType: "QUARANTINE",
      bayLabel: "BAY-B",
      advisory: "TRUE / FALSE SMUGGLER AUDIT: Comms switch auto-unlocked! Spot the false claim to quarantine the fake manifest.",
      skill: "True / False Statement",
      skipEvidence: true,
      prompt: "Which of the following is NOT true?",
      options: [
        "Leo and Tim break houses in the forest.",
        "The animals ask Mary for help.",
        "Leo and Tim become friends at the party.",
        "The party is in the forest."
      ],
      correctIndex: 3,
      requiredSentenceIds: [],
      gentleSentenceIds: [],
      targetParagraphId: "p3",
      unlockNote: "Direct Clearance Active -- no evidence tap required for True/False statements.",
      explain: "The party is at the beach, NOT in the forest."
    },
    {
      id: "q11",
      number: 11,
      mode: "RUSH_HOUR_DUAL",
      callsign: "RUSH-900 // TWIN-BAY APPROACH",
      shipClass: "HAULER",
      secondaryShipClass: "SHUTTLE",
      clearanceType: "DUAL_LANDING",
      bayLabel: "BAY-A + BAY-B",
      advisory: "MULTI-BAY RUSH HOUR: Two ships request simultaneous clearance! Tap Leo's gift line in Bay A AND Tim's gift line in Bay B to resolve the cargo conflict.",
      skill: "Dual-Manifest Cross-Check",
      prompt: "Multi-Bay Rush Hour: After checking both Bay A and Bay B manifests, which dual-bay cargo clearance is accurate?",
      options: [
        "Bay A carries chocolates for Leo; Bay B carries cookies for Tim.",
        "Bay A carries cookies for Leo; Bay B carries chocolates for Tim.",
        "Both Bay A and Bay B carry bananas to the forest.",
        "Bay A lands in the forest; Bay B diverts to the river."
      ],
      correctIndex: 0,
      requiredSentenceIds: ["bayA_s8", "bayB_s9"],
      gentleSentenceIds: ["bayA_s9", "bayB_s8"],
      gentleHint: "Lock Leo's gift line in Bay A ('Mary gives Leo chocolates...') AND Tim's gift line in Bay B ('Then Mary gives Tim cookies...')!",
      unlockNote: "TWIN-BAY CARGO VERIFIED: Bay A (Chocolates -> Leo) & Bay B (Cookies -> Tim) synchronized!",
      explain: "Mary gives Leo chocolates (Bay A) and gives Tim cookies (Bay B) before they meet at the beach party.",
      dualManifests: [
        {
          bayId: "BAY_A",
          bayTitle: "BAY-A // FREIGHTER LEO-08",
          bayDirective: "TAP LEO'S GIFT CARGO LINE IN BAY-A",
          paragraphs: [
            {
              id: "bayA_p1",
              logTag: "BAY-A LOG // FOREST DISPATCH",
              sentences: [
                { id: "bayA_s1", text: "In the forest, Leo the lion and Tim the tiger sometimes fight." },
                { id: "bayA_s3", text: "They also break houses." }
              ]
            },
            {
              id: "bayA_p3",
              logTag: "BAY-A CARGO // PARCEL FOR LEO",
              sentences: [
                {
                  id: "bayA_s8",
                  text: 'Mary gives Leo chocolates and says, "Tim gives them to you. He wants to be friends with you. Please come to the party at the beach tomorrow."'
                },
                { id: "bayA_s9", text: "Then Mary gives Tim cookies and says the same thing." }
              ]
            }
          ]
        },
        {
          bayId: "BAY_B",
          bayTitle: "BAY-B // SHUTTLE TIM-09",
          bayDirective: "TAP TIM'S GIFT CARGO LINE IN BAY-B",
          paragraphs: [
            {
              id: "bayB_p3",
              logTag: "BAY-B CARGO // PARCEL FOR TIM",
              sentences: [
                {
                  id: "bayB_s8",
                  text: 'Mary gives Leo chocolates and says, "Tim gives them to you. He wants to be friends with you. Please come to the party at the beach tomorrow."'
                },
                { id: "bayB_s9", text: "Then Mary gives Tim cookies and says the same thing." }
              ]
            },
            {
              id: "bayB_p4",
              logTag: "BAY-B RUNWAY // BEACH VECTOR",
              sentences: [
                { id: "bayB_s10", text: "The next day, all the animals come to the party." },
                { id: "bayB_s11", text: "When Leo meets Tim, they laugh and shake hands." }
              ]
            }
          ]
        }
      ]
    }
  ]
};
