/* ==========================================================================
   DETECTIVE NOIR '49 — 25-QUESTION BANK (QUESTION WORDS: EASY → HARD)
   Questions are preserved strictly in Easy → Hard progression across 3 Cases.
   Answer option order (A / B / C / D) is randomized dynamically on every load.
   ========================================================================== */

(function (global) {
  'use strict';

  const Noir49 = (global.Noir49 = global.Noir49 || {});

  Noir49.QUESTION_BANK = [
    /* ======================================================================
       CASE 1 — THE CRIMSON SAXOPHONE (EASY: LEADS 1–8)
       ====================================================================== */
    {
      id: 1,
      caseId: 1,
      difficulty: 1,
      mode: 'magnifier',
      suspectId: 'sal',
      clueName: 'Dropped Brass Cufflink',
      clueIcon: 'cufflink',
      hotspot: { x: 0.34, y: 0.66 },
      leadLine: 'Rain drips off the Blue Moon awning. A gleaming cufflink sits beside a torn guest note...',
      prompt: 'A: ______ is that man over there? B: He is our new English teacher, Mr Chan.',
      options: ['Who', 'Whose', 'Which', 'Where'],
      answer: 'Who',
      polaroidCaption: 'WHO — identifies a person (Mr Chan)',
      explanation: 'We use <strong>Who</strong> to ask about a person’s identity (<em>Mr Chan</em>).'
    },
    {
      id: 2,
      caseId: 1,
      difficulty: 1,
      mode: 'interrogation',
      suspectId: 'sal',
      leadLine: 'Sal wipes a whiskey glass under the swinging lamp, eyeing the door nervously.',
      prompt: 'A: ______ do you live? B: I live in Kowloon Tong.',
      options: ['When', 'What', 'Where', 'How'],
      answer: 'Where',
      polaroidCaption: 'WHERE — asks about a place (Kowloon Tong)',
      explanation: 'We use <strong>Where</strong> to ask about a place or location (<em>in Kowloon Tong</em>).'
    },
    {
      id: 3,
      caseId: 1,
      difficulty: 1,
      mode: 'interrogation',
      suspectId: 'sal',
      leadLine: 'A bead of sweat slides past Sal’s fedora brim as you tap the datebook.',
      prompt: 'A: ______ is your birthday? B: It’s on the twelfth of October.',
      options: ['Where', 'When', 'Who', 'Why'],
      answer: 'When',
      polaroidCaption: 'WHEN — asks about a date or time',
      explanation: 'We use <strong>When</strong> to ask about a date or time (<em>on the twelfth of October</em>).'
    },
    {
      id: 4,
      caseId: 1,
      difficulty: 1,
      mode: 'magnifier',
      suspectId: 'velvet',
      clueName: 'Torn Velvet Playbill',
      clueIcon: 'playbill',
      hotspot: { x: 0.68, y: 0.58 },
      leadLine: 'Under the stage spotlight lies a crumpled crimson playbill with a scribbled question...',
      prompt: 'A: ______ is your favourite festival? B: Mid-Autumn Festival.',
      options: ['Who', 'What', 'Where', 'When'],
      answer: 'What',
      polaroidCaption: 'WHAT — asks about things, names, or ideas',
      explanation: 'We use <strong>What</strong> to ask about things, names, or ideas (<em>Mid-Autumn Festival</em>).'
    },
    {
      id: 5,
      caseId: 1,
      difficulty: 1,
      mode: 'interrogation',
      suspectId: 'velvet',
      leadLine: 'Velvet Vance pulls her wool coat tighter even inside the smoky booth.',
      prompt: 'A: ______ are you wearing a thick coat? B: Because it is very cold today.',
      options: ['Why', 'What', 'How', 'When'],
      answer: 'Why',
      polaroidCaption: 'WHY — asks for a reason (Because...)',
      explanation: 'We use <strong>Why</strong> to ask for a reason, which is usually answered with <em>Because...</em>'
    },
    {
      id: 6,
      caseId: 1,
      difficulty: 1,
      mode: 'interrogation',
      suspectId: 'velvet',
      leadLine: 'Velvet glances toward a silver locket on the table and hesitates.',
      prompt: 'A: ______ is your little sister? B: She is six years old.',
      options: ['How many', 'How old', 'How', 'Who'],
      answer: 'How old',
      polaroidCaption: 'HOW OLD — asks about someone’s age',
      explanation: 'We use <strong>How old</strong> to ask about someone’s age (<em>six years old</em>).'
    },
    {
      id: 7,
      caseId: 1,
      difficulty: 1,
      mode: 'interrogation',
      suspectId: 'artie',
      leadLine: 'Artie Reed grips his brass saxophone case like it holds state secrets.',
      prompt: 'A: ______ storybooks do you have in your bag? B: I have three.',
      options: ['How old', 'How', 'How many', 'Which'],
      answer: 'How many',
      polaroidCaption: 'HOW MANY — quantity before plural nouns',
      explanation: 'We use <strong>How many</strong> before plural countable nouns (<em>storybooks</em>) to ask about quantity.'
    },
    {
      id: 8,
      caseId: 1,
      difficulty: 1,
      mode: 'interrogation',
      suspectId: 'artie',
      leadLine: 'Artie’s pupils dart sideways when you mention the hound barking in the alley.',
      prompt: 'A: ______ is your pet dog? B: He is five years old.',
      options: ['How many', 'How old', 'What', 'How'],
      answer: 'How old',
      polaroidCaption: 'HOW OLD — asks age of a pet or animal',
      explanation: 'We use <strong>How old</strong> to ask about the age of a pet or animal (<em>five years old</em>).'
    },

    /* ======================================================================
       CASE 2 — FOG OVER PIER 14 (MEDIUM: LEADS 9–17)
       ====================================================================== */
    {
      id: 9,
      caseId: 2,
      difficulty: 2,
      mode: 'magnifier',
      suspectId: 'mack',
      clueName: 'Smuggler’s Tea Crate',
      clueIcon: 'crate',
      hotspot: { x: 0.27, y: 0.62 },
      leadLine: 'Harbor fog curls over Pier 14. Two unlabeled drink crates sit glowing under the neon sign...',
      prompt: 'A: ______ would you like, apple juice or lemon tea? B: Lemon tea, please.',
      options: ['What', 'Which', 'Who', 'Whose'],
      answer: 'Which',
      polaroidCaption: 'WHICH — choice between specific options',
      explanation: 'We use <strong>Which</strong> when asking someone to make a choice between specific options (<em>apple juice or lemon tea</em>).'
    },
    {
      id: 10,
      caseId: 2,
      difficulty: 2,
      mode: 'interrogation',
      suspectId: 'mack',
      leadLine: 'Mack "Anchors" Callahan folds his thick arms and pretends not to notice the label.',
      prompt: 'A: ______ water bottle is this? B: It’s Amy’s. Look, her name is on it.',
      options: ['Who', 'Whose', 'Which', 'What'],
      answer: 'Whose',
      polaroidCaption: 'WHOSE + noun — asks who owns something',
      explanation: 'We use <strong>Whose</strong> before a noun (<em>water bottle</em>) to ask who owns something (<em>Amy’s</em>).'
    },
    {
      id: 11,
      caseId: 2,
      difficulty: 2,
      mode: 'interrogation',
      suspectId: 'mack',
      leadLine: 'The distant harbor horn wails as Mack dodges your question about his morning route.',
      prompt: 'A: ______ do you go to school every morning? B: I go to school by MTR.',
      options: ['Where', 'What', 'How', 'When'],
      answer: 'How',
      polaroidCaption: 'HOW — asks about means of transport',
      explanation: 'We use <strong>How</strong> to ask about the way or means of transport (<em>by MTR</em>).'
    },
    {
      id: 12,
      caseId: 2,
      difficulty: 2,
      mode: 'interrogation',
      suspectId: 'mack',
      leadLine: 'You connect Mack’s statement back to Artie’s sheet music from the Blue Moon Lounge.',
      prompt: 'A: ______ do you like doing in your spare time? B: I like playing the piano.',
      options: ['What', 'Which', 'How', 'Where'],
      answer: 'What',
      polaroidCaption: 'WHAT — asks about an activity or action',
      explanation: 'We use <strong>What</strong> to ask about an activity or action (<em>playing the piano</em>).'
    },
    {
      id: 13,
      caseId: 2,
      difficulty: 2,
      mode: 'magnifier',
      suspectId: 'evelyn',
      clueName: 'Stamped Harbor Logbook',
      clueIcon: 'logbook',
      hotspot: { x: 0.72, y: 0.64 },
      leadLine: 'A leather customs logbook lies half-buried in wet newspapers beside the pier lamp...',
      prompt: 'A: ______ did the zookeeper come here? B: He came here yesterday afternoon.',
      options: ['Where', 'Why', 'When', 'Who'],
      answer: 'When',
      polaroidCaption: 'WHEN — time an event happened',
      explanation: 'We use <strong>When</strong> to ask about the time an event happened (<em>yesterday afternoon</em>).'
    },
    {
      id: 14,
      caseId: 2,
      difficulty: 2,
      mode: 'interrogation',
      suspectId: 'evelyn',
      leadLine: 'Evelyn Cross adjusts her spectacles sharply as the lighthouse beam sweeps past.',
      prompt: 'A: ______ are you going now? B: I am going to the library to borrow some books.',
      options: ['Where', 'When', 'What', 'Which'],
      answer: 'Where',
      polaroidCaption: 'WHERE — asks about destination or place',
      explanation: 'We use <strong>Where</strong> to ask about a destination or place (<em>to the library</em>).'
    },
    {
      id: 15,
      caseId: 2,
      difficulty: 2,
      mode: 'interrogation',
      suspectId: 'evelyn',
      leadLine: 'Evelyn checks her pocket watch and softens her tone for just a fraction of a second.',
      prompt: 'A: ______ are you feeling today, Ben? B: Much better, thank you!',
      options: ['What', 'How', 'Why', 'Who'],
      answer: 'How',
      polaroidCaption: 'HOW — asks about feelings or health',
      explanation: 'We use <strong>How</strong> to ask about someone’s health, feelings, or condition (<em>Much better</em>).'
    },
    {
      id: 16,
      caseId: 2,
      difficulty: 2,
      mode: 'interrogation',
      suspectId: 'silas',
      leadLine: 'Watchman Silas Gray squints through the fog at two evening gowns on the cargo manifest.',
      prompt: 'A: ______ dress is prettier, the blue one or the yellow one? B: I think the blue one is prettier.',
      options: ['What', 'Which', 'Whose', 'How'],
      answer: 'Which',
      polaroidCaption: 'WHICH — comparing two specific items',
      explanation: 'When comparing two specific items connected with <em>or</em> (<em>the blue one or the yellow one</em>), we use <strong>Which</strong>.'
    },
    {
      id: 17,
      caseId: 2,
      difficulty: 2,
      mode: 'interrogation',
      suspectId: 'silas',
      leadLine: 'Silas’s lantern trembles slightly as you press him on the passenger headcount.',
      prompt: 'A: ______ people are there in your family? B: There are four—my parents, my brother and me.',
      options: ['How old', 'How', 'How many', 'Who'],
      answer: 'How many',
      polaroidCaption: 'HOW MANY — plural countable noun (people)',
      explanation: '<em>People</em> is a plural countable noun, so we use <strong>How many</strong> to ask about the number of family members.'
    },

    /* ======================================================================
       CASE 3 — THE CLOCKTOWER SYNDICATE (HARD: LEADS 18–25)
       ====================================================================== */
    {
      id: 18,
      caseId: 3,
      difficulty: 3,
      mode: 'magnifier',
      suspectId: 'thorne',
      clueName: 'Muddy Dress Shoes',
      clueIcon: 'shoes',
      hotspot: { x: 0.36, y: 0.68 },
      leadLine: 'Lightning cracks behind the colossal clock gears. A pair of muddy shoes sits outside the belfry door...',
      prompt: 'A: ______ shoes are those outside the door? B: They are Dad’s shoes.',
      options: ['Who', 'Whose', 'Which', 'What'],
      answer: 'Whose',
      polaroidCaption: 'WHOSE — possession with plural items',
      explanation: 'We use <strong>Whose</strong> to ask about possession, even when the item is plural (<em>shoes</em> → <em>Dad’s shoes</em>).'
    },
    {
      id: 19,
      caseId: 3,
      difficulty: 3,
      mode: 'interrogation',
      suspectId: 'thorne',
      leadLine: 'Inspector Thorne’s badge glints crimson in the stormlight. His alibi has a hole wide enough to drive a tram through.',
      prompt: 'A: ______ did you visit last Sunday? B: I visited my grandparents in Sha Tin.',
      options: ['Whose', 'Where', 'Who', 'What'],
      answer: 'Who',
      polaroidCaption: 'WHO — asks about the person visited',
      explanation: 'We use <strong>Who</strong> to ask about the person someone visited (<em>my grandparents</em>).'
    },
    {
      id: 20,
      caseId: 3,
      difficulty: 3,
      mode: 'interrogation',
      suspectId: 'thorne',
      leadLine: 'Thorne tugs his precinct collar as thunder shakes the stained-glass clockface.',
      prompt: 'A: ______ didn’t Sam come to school yesterday? B: Because he had a high fever.',
      options: ['When', 'How', 'Why', 'What'],
      answer: 'Why',
      polaroidCaption: 'WHY — matches "Because..." reason',
      explanation: 'The answer starts with <em>Because...</em>, which gives a reason, so the question must start with <strong>Why</strong>.'
    },
    {
      id: 21,
      caseId: 3,
      difficulty: 3,
      mode: 'interrogation',
      suspectId: 'thorne',
      leadLine: 'One final crack in Thorne’s story — he slips up about last night’s theater alibi.',
      prompt: 'A: ______ was the magic show last night? B: It was amazing! Everyone clapped loudly.',
      options: ['What', 'Which', 'How', 'Why'],
      answer: 'How',
      polaroidCaption: 'HOW — opinion or description of experience',
      explanation: 'We use <strong>How</strong> to ask for someone’s opinion or description of an experience (<em>It was amazing!</em>).'
    },
    {
      id: 22,
      caseId: 3,
      difficulty: 3,
      mode: 'magnifier',
      suspectId: 'sterling',
      clueName: 'Shattered Pocketwatch & Receipt',
      clueIcon: 'watch',
      hotspot: { x: 0.66, y: 0.56 },
      leadLine: 'Beside the master gear lies Victor Sterling’s grocery ledger—a trap built on countable containers...',
      prompt: 'A: ______ cartons of soya milk did Mum buy? B: She bought four cartons.',
      options: ['How much', 'How many', 'How old', 'What'],
      answer: 'How many',
      polaroidCaption: 'HOW MANY + cartons (plural countable)',
      explanation: 'Even though <em>soya milk</em> is uncountable, the word right after the blank is <strong>cartons</strong> (plural countable), so we must use <strong>How many</strong>.'
    },
    {
      id: 23,
      caseId: 3,
      difficulty: 3,
      mode: 'interrogation',
      suspectId: 'sterling',
      leadLine: 'Victor Sterling — "The Puppeteer" — twirls a silver monocle. Stage 1 of the final cross-examination.',
      prompt: 'A: Look at this cute pencil case! ______ is it? B: It’s mine. Thank you for finding it!',
      options: ['Who’s', 'Who', 'Whose', 'Which'],
      answer: 'Whose',
      polaroidCaption: 'WHOSE — matches possessive "It’s mine"',
      explanation: 'The answer is a possessive pronoun (<em>It’s mine</em>), so we use <strong>Whose</strong> to ask who the pencil case belongs to.'
    },
    {
      id: 24,
      caseId: 3,
      difficulty: 3,
      mode: 'interrogation',
      suspectId: 'sterling',
      leadLine: 'Sterling’s cool composure cracks as crimson beacons sweep the tower. Stage 2 — watch the apostrophe!',
      prompt: 'A: ______ sitting next to Miss Lee? B: That’s our monitor, Peter.',
      options: ['Whose', 'Who’s', 'Which', 'What'],
      answer: 'Who’s',
      polaroidCaption: 'WHO’S = Who is (not Whose!)',
      explanation: '<strong>Who’s</strong> is the short form of <strong>Who is</strong> (<em>Who is sitting next to Miss Lee?</em>). Do not confuse it with <em>Whose</em> (which asks about ownership).'
    },
    {
      id: 25,
      caseId: 3,
      difficulty: 3,
      mode: 'interrogation',
      suspectId: 'sterling',
      leadLine: 'FINAL SHOWDOWN! Midnight strikes across Rain City. Slam the ONE airtight statement to put Sterling away for good!',
      prompt: 'Which question and answer pair is CORRECT?',
      options: [
        'A: Whose is that boy? B: He is my cousin.',
        'A: How many juice is there? B: There are two glasses.',
        'A: Which subject do you like best, English or Maths? B: I like English best.',
        'A: When do you live? B: I live in Tsuen Wan.'
      ],
      answer: 'A: Which subject do you like best, English or Maths? B: I like English best.',
      polaroidCaption: 'MASTERMIND CRACKED — Which + choice pair',
      explanation: '<strong>Which</strong> is used properly for a choice between two subjects. (<em>Whose is that boy?</em> should use <em>Who</em>; <em>How many juice</em> cannot precede uncountable <em>juice</em>; <em>When do you live?</em> should use <em>Where</em>.)'
    }
  ];
})(window);
