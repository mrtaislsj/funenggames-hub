// Case 01: The Chronicles of 1955 & 1953 — "When Grandpa was a Boy" & "When Grandma was a Girl"
// NOTE: Strictly NO line numbers anywhere in passage, questions, hints, or explanations.

export const CASE_01_GRANDPARENTS = {
  id: "case_01_grandparents",
  caseNumber: "CASE NO. 01",
  title: "The Chronicles of Grandpa & Grandma",
  subtitle: "A Close-Reading Inquiry into Childhoods Past",
  difficulty: "Trial I • Classic Archive",
  bossComposureMax: 1200,
  passageTitle: "Memories of Yesterday",
  sections: [
    {
      id: "sec_grandpa",
      heading: "When Grandpa was a Boy",
      witness: "grandpa",
      paragraphs: [
        {
          id: "p1",
          sentences: [
            { id: "s1", text: "Grandpa was born on a farm in 1955." },
            { id: "s2", text: "When he was a boy, life was very simple." },
            { id: "s3", text: "There were no computers, MP3 players or smartwatches." },
            { id: "s4", text: "Grandpa loved playing outdoors in the woods behind his house." },
            { id: "s5", text: "His favourite game was marbles." },
            { id: "s6", text: "He thought it was fun." },
            { id: "s7", text: "He also liked climbing tall trees." },
            { id: "s8", text: "He could climb to the top quickly because he was strong and nimble." },
            { id: "s9", text: "Sometimes he played Chinese chess with his cousin." },
            { id: "s10", text: "On rainy days, he read comic books with his elder brother in the bedroom." },
            { id: "s11", text: "He often says, ‘Kids today are lucky because they can play online games and chat with friends on mobile phones.’" }
          ]
        }
      ]
    },
    {
      id: "sec_grandma",
      heading: "When Grandma was a Girl",
      witness: "grandma",
      paragraphs: [
        {
          id: "p2",
          sentences: [
            { id: "s12", text: "Grandma was two years older than Grandpa." },
            { id: "s13", text: "My Grandma could look after her little sister when she was only six." },
            { id: "s14", text: "She could wash the dishes and sweep the floor every afternoon." },
            { id: "s15", text: "She helped her sister tie her shoelaces because the little girl couldn’t do it by herself." },
            { id: "s16", text: "She also helped her pack her school bag." },
            { id: "s17", text: "Grandma could take a ferry to school by herself when she was seven." },
            { id: "s18", text: "One day, she missed the last ferry home." },
            { id: "s19", text: "She couldn’t call her dad because there were no mobile phones then." },
            { id: "s20", text: "She didn’t panic." },
            { id: "s21", text: "Instead, she asked a policeman for help." },
            { id: "s22", text: "I think she was very clever!" }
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
      requiredEvidence: ["s4"],
      targetParagraph: "p1",
      testimony: "Heh! Let's see if you truly read my boyhood story, Counselor! Where did I love to play outdoors?",
      prompt: "Where did Grandpa play outdoors when he was a boy?",
      options: [
        { key: "A", text: "In the meadow near his home" },
        { key: "B", text: "In the woods behind his house" },
        { key: "C", text: "On a farm in front of his school" },
        { key: "D", text: "In his elder brother’s bedroom" }
      ],
      correctKey: "B",
      explanation: "The passage states: \"Grandpa loved playing outdoors in the woods behind his house.\"",
      traps: {
        s1: "Aha! I was born on a farm, yes—but that doesn't tell you where I played outdoors!",
        s10: "Nice try! Reading comic books in the bedroom was for rainy days, not playing outdoors!"
      }
    },
    {
      id: "q2",
      number: 2,
      part: "Part A: Multiple-Choice",
      skill: "literal",
      witness: "grandpa",
      evidenceType: "single",
      requiredEvidence: ["s3"],
      targetParagraph: "p1",
      testimony: "Back in my day, life was simple! Find the sentence proving which modern item I could NOT use!",
      prompt: "Which of the following could Grandpa NOT use when he was young?",
      options: [
        { key: "A", text: "Comic books" },
        { key: "B", text: "Marbles" },
        { key: "C", text: "MP3 players" },
        { key: "D", text: "Chinese chess" }
      ],
      correctKey: "C",
      explanation: "The passage explains: \"There were no computers, MP3 players or smartwatches.\"",
      traps: {
        s5: "Careful, Counselor! Marbles were my favourite game—I definitely played with those!",
        s9: "I played Chinese chess with my cousin! Look for what did NOT exist back then.",
        s10: "We had plenty of comic books on rainy days! Keep looking!"
      }
    },
    {
      id: "q3",
      number: 3,
      part: "Part A: Multiple-Choice",
      skill: "cause_effect",
      witness: "grandpa",
      evidenceType: "single",
      requiredEvidence: ["s8"],
      targetParagraph: "p1",
      testimony: "I could scale the tallest trees in a flash! Pinpoint the exact reason WHY I could climb so quickly!",
      prompt: "Why could Grandpa climb to the top of tall trees quickly?",
      options: [
        { key: "A", text: "Because the trees were very short." },
        { key: "B", text: "Because his elder brother pushed him." },
        { key: "C", text: "Because he was strong and nimble." },
        { key: "D", text: "Because he wanted to find his cousin." }
      ],
      correctKey: "C",
      explanation: "The passage states: \"He could climb to the top quickly because he was strong and nimble.\"",
      traps: {
        s7: "Close! That sentence says I liked climbing tall trees, but it doesn't explain WHY I could climb quickly!",
        s10: "My elder brother read comic books with me—he wasn't pushing me up trees!"
      }
    },
    {
      id: "q4",
      number: 4,
      part: "Part A: Multiple-Choice",
      skill: "literal",
      witness: "grandpa",
      evidenceType: "single",
      requiredEvidence: ["s10"],
      targetParagraph: "p1",
      testimony: "When storm clouds rolled in and rain poured outside, we moved indoors. Prove what I did on rainy days!",
      prompt: "What did Grandpa do when it was raining?",
      options: [
        { key: "A", text: "He played Chinese chess with his cousin." },
        { key: "B", text: "He played marbles in the woods." },
        { key: "C", text: "He read comic books with his elder brother." },
        { key: "D", text: "He chatted with friends on the phone." }
      ],
      correctKey: "C",
      explanation: "The passage says: \"On rainy days, he read comic books with his elder brother in the bedroom.\"",
      traps: {
        s9: "Chinese chess was something I played sometimes, but the text doesn't say that was my rainy-day activity!",
        s4: "Playing outdoors in the woods? Not in the pouring rain, Counselor!",
        s11: "Chatting on mobile phones is what kids today do—not me as a boy!"
      }
    },
    {
      id: "q5",
      number: 5,
      part: "Part A: Multiple-Choice",
      skill: "cause_effect",
      witness: "grandpa",
      evidenceType: "single",
      requiredEvidence: ["s11"],
      targetParagraph: "p1",
      testimony: "I often tell my grandchildren how lucky kids are nowadays. Find my exact words in the record!",
      prompt: "Why does Grandpa think children nowadays are lucky?",
      options: [
        { key: "A", text: "Because they do not need to do housework." },
        { key: "B", text: "Because they can play online games and chat on mobile phones." },
        { key: "C", text: "Because they can read comic books in their bedrooms." },
        { key: "D", text: "Because they can take a ferry to school by themselves." }
      ],
      correctKey: "B",
      explanation: "Grandpa says: \"‘Kids today are lucky because they can play online games and chat with friends on mobile phones.’\"",
      traps: {
        s3: "That tells you what we lacked in the past, not why I call kids today lucky!",
        s10: "Reading comic books was my own childhood pastime, not why I think kids today are lucky."
      }
    },
    {
      id: "q6",
      number: 6,
      part: "Part A: Multiple-Choice • DUAL-EXHIBIT SYNTHESIS",
      skill: "inference",
      witness: "grandma",
      evidenceType: "dual",
      requiredEvidence: ["s1", "s12"],
      targetParagraph: "p2",
      testimony: "Now it's my turn on the stand! My birth year isn't written directly—connect TWO clues with the Red String to deduce when I was born!",
      prompt: "When was Grandma born?",
      options: [
        { key: "A", text: "In 1950" },
        { key: "B", text: "In 1953" },
        { key: "C", text: "In 1955" },
        { key: "D", text: "In 1957" }
      ],
      correctKey: "B",
      explanation: "\"Grandpa was born on a farm in 1955\" and \"Grandma was two years older than Grandpa\" — two years earlier than 1955 is 1953!",
      traps: {
        s13: "Being six years old tells you my age when I looked after my sister, not my birth year!",
        s17: "Taking a ferry at seven doesn't give you my birth year—link Grandpa's birth year with our age difference!"
      }
    },
    {
      id: "q7",
      number: 7,
      part: "Part A: Multiple-Choice",
      skill: "cause_effect",
      witness: "grandma",
      evidenceType: "single",
      requiredEvidence: ["s15"],
      targetParagraph: "p2",
      testimony: "I always took good care of my little sister. Show the court WHY I helped her tie her shoelaces!",
      prompt: "Why did Grandma help her little sister tie her shoelaces?",
      options: [
        { key: "A", text: "Because her little sister was only six years old." },
        { key: "B", text: "Because her little sister couldn’t tie them by herself." },
        { key: "C", text: "Because they were late for the ferry." },
        { key: "D", text: "Because her dad asked her to do it." }
      ],
      correctKey: "B",
      explanation: "The passage states: \"She helped her sister tie her shoelaces because the little girl couldn’t do it by herself.\"",
      traps: {
        s13: "Hold on! *I* was six years old when I looked after her—that's not the reason I tied her shoelaces!",
        s16: "Packing her school bag was another way I helped, not the reason for tying her shoelaces."
      }
    },
    {
      id: "q8",
      number: 8,
      part: "Part A: Multiple-Choice",
      skill: "literal",
      witness: "grandma",
      evidenceType: "single",
      requiredEvidence: ["s21"],
      targetParagraph: "p2",
      testimony: "Oh, I remember the evening I missed the last ferry home! Show the court what action I took to solve the problem!",
      prompt: "What did Grandma do when she missed the last ferry home?",
      options: [
        { key: "A", text: "She cried and waited at the pier." },
        { key: "B", text: "She called her dad on a mobile phone." },
        { key: "C", text: "She walked home by herself." },
        { key: "D", text: "She asked a policeman for help." }
      ],
      correctKey: "D",
      explanation: "After missing the last ferry, \"Instead, she asked a policeman for help.\"",
      traps: {
        s18: "That's the predicament I was in—now tap the sentence showing what I *did* to get help!",
        s19: "That explains what I couldn't do (call Dad). Keep reading to see what I actually did!",
        s20: "Staying calm was important, but look at the very next sentence for the action I took!"
      }
    },

    // PART B: TRUE OR FALSE QUESTIONS (9–12)
    {
      id: "q9",
      number: 9,
      part: "Part B: True or False",
      skill: "true_false",
      witness: "grandpa",
      evidenceType: "single",
      requiredEvidence: ["s1"],
      targetParagraph: "p1",
      testimony: "Three of those four statements about me are bogus! Pinpoint the evidence sentence that proves the ONE TRUE statement!",
      prompt: "Which of the following statements is TRUE about Grandpa?",
      options: [
        { key: "A", text: "Grandpa thought playing marbles was boring." },
        { key: "B", text: "Grandpa played Chinese chess with his elder brother." },
        { key: "C", text: "Grandpa was born on a farm in 1955." },
        { key: "D", text: "Grandpa had a smartwatch when he was a boy." }
      ],
      correctKey: "C",
      explanation: "The passage opens with: \"Grandpa was born on a farm in 1955.\" The other three statements contradict the text (marbles were fun; chess was with his cousin; there were no smartwatches).",
      traps: {
        s6: "Aha! That proves marbles were *fun*, which makes statement A false—find the sentence proving the TRUE statement!",
        s9: "Wait a second! I played Chinese chess with my *cousin*, not my elder brother!",
        s3: "There were *no* smartwatches! That makes statement D false, Counselor!"
      }
    },
    {
      id: "q10",
      number: 10,
      part: "Part B: True or False",
      skill: "true_false",
      witness: "grandpa",
      evidenceType: "single",
      requiredEvidence: ["s10"],
      targetParagraph: "p1",
      testimony: "Watch closely! Three statements about me are true, and ONE is a sneaky lie! Expose the sentence that catches the FALSE claim!",
      prompt: "Which of the following statements is FALSE about Grandpa?",
      options: [
        { key: "A", text: "Grandpa liked climbing tall trees." },
        { key: "B", text: "Grandpa read comic books in the woods." },
        { key: "C", text: "Grandpa’s favourite game was marbles." },
        { key: "D", text: "Grandpa played outdoors behind his house." }
      ],
      correctKey: "B",
      explanation: "The text says \"On rainy days, he read comic books with his elder brother in the bedroom\"—NOT in the woods!",
      traps: {
        s4: "Playing outdoors behind my house is TRUE! You're hunting for the sentence that exposes the FALSE statement!",
        s5: "Marbles really was my favourite game—that's TRUE! Look for the contradiction!",
        s7: "I really did like climbing tall trees—that's TRUE! Check where I read comic books!"
      }
    },
    {
      id: "q11",
      number: 11,
      part: "Part B: True or False",
      skill: "true_false",
      witness: "grandma",
      evidenceType: "single",
      requiredEvidence: ["s16"],
      targetParagraph: "p2",
      testimony: "Let's test your precision, Counselor! Find the exact sentence in my testimony that proves the ONE TRUE statement about me!",
      prompt: "Which of the following statements is TRUE about Grandma?",
      options: [
        { key: "A", text: "Grandma could take a ferry to school by herself at age six." },
        { key: "B", text: "Grandma washed the dishes and swept the floor every morning." },
        { key: "C", text: "Grandma helped her little sister pack her school bag." },
        { key: "D", text: "Grandma was younger than Grandpa." }
      ],
      correctKey: "C",
      explanation: "The text confirms: \"She also helped her pack her school bag.\" (She took the ferry at seven, did chores every afternoon, and was older than Grandpa.)",
      traps: {
        s17: "Careful! I took the ferry by myself when I was *seven*, not six!",
        s14: "Look closely—I washed dishes and swept the floor every *afternoon*, not every morning!",
        s12: "I was two years *older* than Grandpa, not younger!"
      }
    },
    {
      id: "q12",
      number: 12,
      part: "Part B: True or False",
      skill: "true_false",
      witness: "grandma",
      evidenceType: "single",
      requiredEvidence: ["s20"],
      targetParagraph: "p2",
      testimony: "Final cross-examination before Closing Summation! Find the short sentence that directly refutes the FALSE statement about me!",
      prompt: "Which of the following statements is FALSE about Grandma?",
      options: [
        { key: "A", text: "Grandma looked after her little sister when she was six." },
        { key: "B", text: "Grandma panicked and cried when she missed the last ferry." },
        { key: "C", text: "Grandma could not call her dad because there were no mobile phones." },
        { key: "D", text: "The writer thinks Grandma was very clever." }
      ],
      correctKey: "B",
      explanation: "The passage directly states: \"She didn’t panic.\" Therefore, claiming she panicked and cried is FALSE.",
      traps: {
        s13: "I really did look after my little sister when I was six—that statement is TRUE!",
        s19: "There really were no mobile phones then—that statement is TRUE!",
        s22: "The writer really does call me very clever—that statement is TRUE!"
      }
    },

    // PHASE IV: CLOSING SUMMATION (BOSS FINALE)
    {
      id: "q13",
      number: 13,
      part: "Phase IV: Closing Summation (Boss Finale)",
      skill: "inference",
      witness: "both",
      isFinale: true,
      evidenceType: "dual",
      requiredEvidence: ["s2", "s19"],
      targetParagraph: "p1",
      testimony: "COURTROOM FINALE! Connect TWO exhibits—one from Grandpa's story and one from Grandma's—that together prove how life in the 1950s differed from today's connected world!",
      prompt: "CLOSING SUMMATION: What central contrast ties Grandpa's and Grandma's childhood stories together?",
      options: [
        { key: "A", text: "Children in the past had no friends and stayed indoors all day." },
        { key: "B", text: "Without modern technology or mobile phones, both grandparents lived simply and relied on resourcefulness and independence." },
        { key: "C", text: "Grandpa and Grandma grew up in the exact same year and took the same ferry to school." },
        { key: "D", text: "Modern children are stronger tree climbers than children in the 1950s." }
      ],
      correctKey: "B",
      explanation: "Linking \"When he was a boy, life was very simple.\" with \"She couldn’t call her dad because there were no mobile phones then.\" reveals the central theme: despite lacking modern gadgets, both grandparents were independent and resourceful.",
      traps: {
        s3: "Very close! For Grandpa's side, look at the sentence right before that describing life as 'very simple'!",
        s11: "That's about kids today—pair the sentence about Grandpa's simple life with Grandma's lack of mobile phones!"
      }
    }
  ]
};
