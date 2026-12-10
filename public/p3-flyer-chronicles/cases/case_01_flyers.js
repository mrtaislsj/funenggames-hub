// Case 01 (P.3): Sunny Cafe & Mimi's Bakery Flyers — Reading Comprehension Trial
// NOTE: Strictly NO line numbers anywhere in passage, questions, hints, or explanations.

export const CASE_01_FLYERS = {
  id: "case_01_flyers",
  caseNumber: "P.3 EXHIBIT 01",
  title: "Lunch & Snacks: The Two Flyers",
  subtitle: "Lily & Sam's Cafe and Bakery Investigation",
  difficulty: "P.3 Reading · Courtroom Flyers",
  bossComposureMax: 1000,
  passageTitle: "Lily and Sam are buying lunch and snacks. Read the two flyers and answer the questions.",
  sections: [
    {
      id: "sec_sunny",
      heading: "Flyer 1: Sunny Cafe",
      witness: "grandma",
      paragraphs: [
        {
          id: "p1",
          sentences: [
            { id: "s1", text: "Address: 18 Star Road, Wan Chai, Hong Kong." },
            { id: "s2", text: "Tel: 2555 6123." },
            { id: "s3", text: "Opening hours: Open Wednesday to Monday, 11:30 a.m. – 9:30 p.m." }
          ]
        },
        {
          id: "p2",
          sentences: [
            { id: "s4", text: "Menu: Spaghetti with meatballs — $38." },
            { id: "s5", text: "Spaghetti with prawns — $42." },
            { id: "s6", text: "Fried rice with vegetables — $28." },
            { id: "s7", text: "Fried rice with chicken — $32." },
            { id: "s8", text: "Fried rice with pork — $32." },
            { id: "s9", text: "Hot drinks — $10 · Cold drinks — $13." },
            { id: "s10", text: "Lunchtime offer: Get a free drink with every plate of fried rice!" }
          ]
        }
      ]
    },
    {
      id: "sec_mimi",
      heading: "Flyer 2: Mimi’s Bakery & Snacks",
      witness: "grandpa",
      paragraphs: [
        {
          id: "p3",
          sentences: [
            { id: "s11", text: "Address: 45 Moon Street, Tsuen Wan, New Territories." },
            { id: "s12", text: "Tel: 2412 8890." },
            { id: "s13", text: "Opening hours: Open Monday to Saturday, 8:00 a.m. – 8:30 p.m." }
          ]
        },
        {
          id: "p4",
          sentences: [
            { id: "s14", text: "Menu: All tarts — $18." },
            { id: "s15", text: "All sandwiches — $16." },
            { id: "s16", text: "Chicken wings (3 pcs) — $22." },
            { id: "s17", text: "Drinks (bottle) — $11." },
            { id: "s18", text: "Drinks (can) — $9." },
            { id: "s19", text: "Special offer: Buy 3 tarts and get 1 free!" }
          ]
        }
      ]
    }
  ],
  questions: [
    // PART A: MULTIPLE-CHOICE QUESTIONS (1–8)
    {
      id: "q1",
      number: 1,
      part: "Part A: Multiple-Choice",
      skill: "literal",
      witness: "grandpa",
      evidenceType: "single",
      requiredEvidence: ["s11"],
      targetParagraph: "p3",
      testimony: "Welcome to my bakery! Can you point to our exact street address on Flyer 2?",
      prompt: "1. Where is Mimi’s Bakery & Snacks?",
      options: [
        { key: "A", text: "in Wan Chai" },
        { key: "B", text: "in Tsuen Wan" },
        { key: "C", text: "in Mong Kok" },
        { key: "D", text: "in Sha Tin" }
      ],
      correctKey: "B",
      explanation: "Flyer 2 (Mimi’s Bakery & Snacks) – Address: \"45 Moon Street, Tsuen Wan, New Territories\".",
      traps: {
        s1: "Careful! That's Sunny Cafe's address in Wan Chai, not Mimi's Bakery & Snacks!",
        s12: "That is our phone number! Check the line right above it for our address."
      }
    },
    {
      id: "q2",
      number: 2,
      part: "Part A: Multiple-Choice",
      skill: "literal",
      witness: "grandpa",
      evidenceType: "single",
      requiredEvidence: ["s17"],
      targetParagraph: "p4",
      testimony: "Sam wants a bottle of apple juice at Mimi’s Bakery & Snacks! Find the price on Flyer 2!",
      prompt: "2. How much is a bottle of apple juice at Mimi’s Bakery & Snacks?",
      options: [
        { key: "A", text: "$9" },
        { key: "B", text: "$10" },
        { key: "C", text: "$11" },
        { key: "D", text: "$13" }
      ],
      correctKey: "C",
      explanation: "Flyer 2 (Mimi’s Bakery & Snacks) – Menu: \"Drinks (bottle) — $11\".",
      traps: {
        s18: "Watch out! $9 is for a CAN of drink, not a bottle!",
        s9: "Hey! Hot/Cold drinks ($10/$13) are at Sunny Cafe on Flyer 1!"
      }
    },
    {
      id: "q3",
      number: 3,
      part: "Part A: Multiple-Choice",
      skill: "inference",
      witness: "grandma",
      evidenceType: "single",
      requiredEvidence: ["s3"],
      targetParagraph: "p1",
      testimony: "Sunny Cafe isn't open seven days a week! Check our Opening hours to see which day is closed!",
      prompt: "3. When can people NOT eat at Sunny Cafe?",
      options: [
        { key: "A", text: "on Mondays" },
        { key: "B", text: "on Tuesdays" },
        { key: "C", text: "on Wednesdays" },
        { key: "D", text: "on Sundays" }
      ],
      correctKey: "B",
      explanation: "Flyer 1 says \"Open Wednesday to Monday, 11:30 a.m. – 9:30 p.m.\". Tuesday is the only day it is closed!",
      traps: {
        s13: "Hold on! That is Mimi's Bakery & Snacks' opening hours (closed Sundays), not Sunny Cafe!"
      }
    },
    {
      id: "q4",
      number: 4,
      part: "Part A: Multiple-Choice",
      skill: "inference",
      witness: "grandma",
      evidenceType: "single",
      requiredEvidence: ["s6"],
      targetParagraph: "p2",
      testimony: "Lily is at Sunny Cafe and she does NOT eat meat. Tap the dish on Flyer 1 she can order!",
      prompt: "4. Lily is at Sunny Cafe. She does not eat meat. Which dish does she order?",
      options: [
        { key: "A", text: "spaghetti with meatballs" },
        { key: "B", text: "fried rice with chicken" },
        { key: "C", text: "fried rice with vegetables" },
        { key: "D", text: "spaghetti with prawns" }
      ],
      correctKey: "C",
      explanation: "Menu Item 3 at Sunny Cafe is \"Fried rice with vegetables — $28\". Meatballs, chicken, and prawns contain meat/seafood.",
      traps: {
        s4: "Meatballs are meat! Try a meat-free dish for Lily.",
        s7: "Chicken is meat! Keep reading Sunny Cafe's menu."
      }
    },
    {
      id: "q5",
      number: 5,
      part: "Part A: Multiple-Choice",
      skill: "synthesis",
      witness: "grandma",
      evidenceType: "dual",
      requiredEvidence: ["s7", "s10"],
      targetParagraph: "p2",
      testimony: "Sam orders fried rice with chicken AND hot milk tea at 1:00 p.m.! Tap BOTH the dish AND the lunchtime deal!",
      prompt: "5. Sam goes to Sunny Cafe at 1:00 p.m. He orders fried rice with chicken and a cup of hot milk tea. How much does he pay?",
      options: [
        { key: "A", text: "$32" },
        { key: "B", text: "$35" },
        { key: "C", text: "$42" },
        { key: "D", text: "$45" }
      ],
      correctKey: "A",
      explanation: "Fried rice with chicken is $32, and the Lunchtime offer gives a free drink with every plate of fried rice — so hot milk tea is free ($32 total)!",
      traps: {
        s9: "Don't add $10 for the hot drink before checking the Lunchtime offer below!"
      }
    },
    {
      id: "q6",
      number: 6,
      part: "Part A: Multiple-Choice",
      skill: "synthesis",
      witness: "grandpa",
      evidenceType: "dual",
      requiredEvidence: ["s14", "s19"],
      targetParagraph: "p4",
      testimony: "Lily wants 4 tarts from Mimi’s Bakery! Pin BOTH the tart price AND our Special offer!",
      prompt: "6. Lily wants to buy 4 tarts at Mimi’s Bakery & Snacks for her family. How much does she pay?",
      options: [
        { key: "A", text: "$18" },
        { key: "B", text: "$36" },
        { key: "C", text: "$54" },
        { key: "D", text: "$72" }
      ],
      correctKey: "C",
      explanation: "All tarts are $18 each, and \"Buy 3 tarts and get 1 free!\". To get 4 tarts, Lily only pays for 3 tarts ($18 × 3 = $54).",
      traps: {
        s15: "That's the price of sandwiches ($16), not tarts!"
      }
    },
    {
      id: "q7",
      number: 7,
      part: "Part A: Multiple-Choice",
      skill: "literal",
      witness: "grandma",
      evidenceType: "single",
      requiredEvidence: ["s2"],
      targetParagraph: "p1",
      testimony: "Sam wants to book a table at Sunny Cafe! Tap the telephone line on Flyer 1!",
      prompt: "7. Sam wants to call Sunny Cafe to book a table. Which telephone number should he call?",
      options: [
        { key: "A", text: "2412 8890" },
        { key: "B", text: "2555 6123" },
        { key: "C", text: "2663 4882" },
        { key: "D", text: "2999 2888" }
      ],
      correctKey: "B",
      explanation: "Flyer 1 (Sunny Cafe) – Tel: \"2555 6123\".",
      traps: {
        s12: "Aha! 2412 8890 is Mimi's Bakery & Snacks, not Sunny Cafe!"
      }
    },
    {
      id: "q8",
      number: 8,
      part: "Part A: Multiple-Choice",
      skill: "synthesis",
      witness: "both",
      evidenceType: "dual",
      requiredEvidence: ["s3", "s13"],
      targetParagraph: "p1",
      testimony: "Compare BOTH shops! Tap Sunny Cafe's opening hours AND Mimi's Bakery's opening hours!",
      prompt: "8. Both shops are open on ______.",
      options: [
        { key: "A", text: "Sundays at 10:00 a.m." },
        { key: "B", text: "Tuesdays at 2:00 p.m." },
        { key: "C", text: "Saturdays at 1:00 p.m." },
        { key: "D", text: "Mondays at 9:00 a.m." }
      ],
      correctKey: "C",
      explanation: "Sunny Cafe (Wed–Mon, 11:30 a.m.–9:30 p.m.) and Mimi’s Bakery (Mon–Sat, 8:00 a.m.–8:30 p.m.) are both open on Saturdays at 1:00 p.m.!",
      traps: {
        s1: "Opening days and times aren't in the street address—tap Opening hours on both flyers!"
      }
    },
    // PART B: TRUE OR FALSE (Directly answerable BEFORE tapping evidence!)
    {
      id: "q9",
      number: 9,
      part: "Part B: True or False",
      skill: "true_false",
      witness: "grandpa",
      evidenceType: "dual",
      requiredEvidence: ["s17", "s18"],
      targetParagraph: "p4",
      testimony: "Carefully check every detail on the two flyers! Which of these four statements is actually TRUE?",
      prompt: "9. Which of the following statements is TRUE?",
      options: [
        { key: "A", text: "Sunny Cafe is located in Kowloon." },
        { key: "B", text: "A can of drink at Mimi’s Bakery & Snacks is cheaper than a bottle of drink." },
        { key: "C", text: "Mimi’s Bakery & Snacks closes at 9:30 p.m. every day." },
        { key: "D", text: "Spaghetti with prawns is the cheapest dish at Sunny Cafe." }
      ],
      correctKey: "B",
      explanation: "A can of drink ($9) is cheaper than a bottle of drink ($11) at Mimi’s Bakery & Snacks! (Wan Chai is on Hong Kong Island; Mimi's closes at 8:30 p.m.; spaghetti with prawns $42 is the most expensive.)",
      traps: {}
    },
    {
      id: "q10",
      number: 10,
      part: "Part B: True or False",
      skill: "true_false",
      witness: "both",
      evidenceType: "single",
      requiredEvidence: ["s13"],
      targetParagraph: "p3",
      isFinale: true,
      testimony: "Final Question! Three of these statements are true, and ONE is FALSE. Which statement is FALSE?",
      prompt: "10. Which of the following statements is FALSE?",
      options: [
        { key: "A", text: "Sunny Cafe is open six days a week." },
        { key: "B", text: "At Sunny Cafe, cold drinks cost more than hot drinks." },
        { key: "C", text: "People can buy sandwiches at Mimi’s Bakery & Snacks for $16 each." },
        { key: "D", text: "Mimi’s Bakery & Snacks is open on Sunday afternoons." }
      ],
      correctKey: "D",
      explanation: "Mimi’s Bakery & Snacks is open Monday to Saturday (closed on Sundays), so D is FALSE!",
      traps: {}
    }
  ]
};
