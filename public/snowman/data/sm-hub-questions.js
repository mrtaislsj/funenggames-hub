// Build a Snowman Together - Verbatim Easier Hub Game Question Bank
// Every prompt, option set, answer, and explanation is extracted directly from existing P.3 & P.4 Hub games.
// Strictly filtered for short, single-sentence, self-contained confidence-building items.
// Excludes all long reading RPGs (Code Blue: Xenomed, Cross-Exam Chronicles, Halftime Tactician, etc.),
// audio dictations, picture-dependent items, and dense multi-error paragraphs.
// Strictly ZERO emojis and ZERO SVG.

export const SNOWMAN_QUESTION_SOURCES = Object.freeze([
  Object.freeze({ key: "p3exam2qwords", badge: "From: P3 Exam 2 Q-Words", grade: "P.3", file: "public/p3exam2qwords/data/questions.js" }),
  Object.freeze({ key: "syntax-wire", badge: "From: P.3 Exam 2 Prepositions", grade: "P.3", file: "public/syntax-wire/data/prepositions_p3.js" }),
  Object.freeze({ key: "chrono-travel-agency", badge: "From: P.3 Exam 2 Tenses", grade: "P.3", file: "public/chrono-travel-agency/data/itineraries_p3.js" }),
  Object.freeze({ key: "3au2", badge: "From: 3A Unit 2", grade: "P.3", file: "public/3au2/index.html" }),
  Object.freeze({ key: "3au6andorbut", badge: "From: 3A U6 And / Or / But", grade: "P.3", file: "public/3au6andorbut/index.html" }),
  Object.freeze({ key: "3aexam1proofreading", badge: "From: 3A Exam 1 Proofreading", grade: "P.3", file: "public/3aexam1proofreading/index.html" }),
  Object.freeze({ key: "p4exam2qwords", badge: "From: P4 Exam 2 Q-Words", grade: "P.4", file: "public/p4exam2qwords/data/questions.js" }),
  Object.freeze({ key: "4aexam2tenses", badge: "From: 4A Exam 2 Tenses", grade: "P.4", file: "public/4aexam2tenses/questions.js" }),
  Object.freeze({ key: "4au5-body", badge: "From: 4A U5 Body", grade: "P.4", file: "public/4au5-body/questions.js" }),
  Object.freeze({ key: "4au4", badge: "From: 4A Unit 4", grade: "P.4", file: "public/4au4/questions.js" }),
  Object.freeze({ key: "4au3", badge: "From: 4A Unit 3", grade: "P.4", file: "public/4au3/index.html" }),
  Object.freeze({ key: "4au2-3", badge: "From: 4A Units 2-3", grade: "P.4", file: "public/4au2-3/index.html" }),
  Object.freeze({ key: "p4presenttense", badge: "From: P4 Present Tense", grade: "P.4", file: "public/p4presenttense/index.html" }),
  Object.freeze({ key: "4aexam1proofreading", badge: "From: 4A Exam 1 Proofreading", grade: "P.4", file: "public/4aexam1proofreading/index.html" })
]);

export const P3_HUB_QUESTIONS = Object.freeze([
  // 1. P3 Exam 2 Q-Words (public/p3exam2qwords/data/questions.js)
  {
    id: "p3_qw_01",
    grade: "P.3",
    sourceKey: "p3exam2qwords",
    sourceBadge: "From: P3 Exam 2 Q-Words",
    topic: "Question Words",
    prompt: "A: ______ is that girl?  B: She is my sister, May.",
    options: ["What", "Who", "Where", "When"],
    answerIndex: 1,
    explanation: "We use Who to ask about a person (my sister, May)."
  },
  {
    id: "p3_qw_02",
    grade: "P.3",
    sourceKey: "p3exam2qwords",
    sourceBadge: "From: P3 Exam 2 Q-Words",
    topic: "Question Words",
    prompt: "A: ______ is your name?  B: My name is Tim.",
    options: ["What", "Who", "Where", "How"],
    answerIndex: 0,
    explanation: "We use What to ask about a thing or name (Tim)."
  },
  {
    id: "p3_qw_03",
    grade: "P.3",
    sourceKey: "p3exam2qwords",
    sourceBadge: "From: P3 Exam 2 Q-Words",
    topic: "Question Words",
    prompt: "A: ______ is my school bag?  B: It is under the chair.",
    options: ["When", "Who", "Where", "Why"],
    answerIndex: 2,
    explanation: "We use Where to ask about a place or position (under the chair)."
  },
  {
    id: "p3_qw_04",
    grade: "P.3",
    sourceKey: "p3exam2qwords",
    sourceBadge: "From: P3 Exam 2 Q-Words",
    topic: "Question Words",
    prompt: "A: ______ are you?  B: I am eight years old.",
    options: ["How many", "How old", "How", "Who"],
    answerIndex: 1,
    explanation: "We use How old to ask about age (eight years old)."
  },
  {
    id: "p3_qw_05",
    grade: "P.3",
    sourceKey: "p3exam2qwords",
    sourceBadge: "From: P3 Exam 2 Q-Words",
    topic: "Question Words",
    prompt: "A: ______ is Christmas?  B: It is in December.",
    options: ["Where", "What", "Who", "When"],
    answerIndex: 3,
    explanation: "We use When to ask about a month, date, or time (in December)."
  },
  {
    id: "p3_qw_06",
    grade: "P.3",
    sourceKey: "p3exam2qwords",
    sourceBadge: "From: P3 Exam 2 Q-Words",
    topic: "Question Words",
    prompt: "A: ______ are you sad?  B: Because I lost my pencil.",
    options: ["Why", "Where", "How", "When"],
    answerIndex: 0,
    explanation: "We use Why to ask for a reason, which is answered with Because..."
  },
  {
    id: "p3_qw_07",
    grade: "P.3",
    sourceKey: "p3exam2qwords",
    sourceBadge: "From: P3 Exam 2 Q-Words",
    topic: "Question Words",
    prompt: "A: ______ pencils do you have?  B: I have five pencils.",
    options: ["How old", "How many", "How", "What"],
    answerIndex: 1,
    explanation: "We use How many before plural countable nouns (pencils) to ask about the number of things."
  },
  {
    id: "p3_qw_08",
    grade: "P.3",
    sourceKey: "p3exam2qwords",
    sourceBadge: "From: P3 Exam 2 Q-Words",
    topic: "Question Words",
    prompt: "A: ______ colour is the banana?  B: It is yellow.",
    options: ["Who", "Where", "What", "When"],
    answerIndex: 2,
    explanation: "We use What colour to ask about the colour of something (yellow)."
  },
  {
    id: "p3_qw_09",
    grade: "P.3",
    sourceKey: "p3exam2qwords",
    sourceBadge: "From: P3 Exam 2 Q-Words",
    topic: "Question Words",
    prompt: "A: ______ do you live?  B: I live in Sha Tin.",
    options: ["When", "What", "Where", "Who"],
    answerIndex: 2,
    explanation: "We use Where to ask about the place someone lives (in Sha Tin)."
  },
  {
    id: "p3_qw_10",
    grade: "P.3",
    sourceKey: "p3exam2qwords",
    sourceBadge: "From: P3 Exam 2 Q-Words",
    topic: "Question Words",
    prompt: "A: ______ do you go to school?  B: I go to school on foot.",
    options: ["What", "Where", "How", "When"],
    answerIndex: 2,
    explanation: "We use How to ask about the way we travel (on foot)."
  },
  {
    id: "p3_qw_11",
    grade: "P.3",
    sourceKey: "p3exam2qwords",
    sourceBadge: "From: P3 Exam 2 Q-Words",
    topic: "Question Words",
    prompt: "A: ______ do you like, apples or oranges?  B: I like apples.",
    options: ["What", "Which", "Who", "Whose"],
    answerIndex: 1,
    explanation: "We use Which when choosing between two specific items (apples or oranges)."
  },
  {
    id: "p3_qw_12",
    grade: "P.3",
    sourceKey: "p3exam2qwords",
    sourceBadge: "From: P3 Exam 2 Q-Words",
    topic: "Question Words",
    prompt: "A: ______ ruler is this?  B: It is Tom's ruler.",
    options: ["Who", "Whose", "Which", "What"],
    answerIndex: 1,
    explanation: "We use Whose before a noun (ruler) to ask who owns it (Tom's)."
  },
  {
    id: "p3_qw_13",
    grade: "P.3",
    sourceKey: "p3exam2qwords",
    sourceBadge: "From: P3 Exam 2 Q-Words",
    topic: "Question Words",
    prompt: "A: ______ do you have English lessons?  B: On Mondays and Wednesdays.",
    options: ["Where", "Why", "When", "What"],
    answerIndex: 2,
    explanation: "We use When to ask about days or times (On Mondays and Wednesdays)."
  },
  {
    id: "p3_qw_14",
    grade: "P.3",
    sourceKey: "p3exam2qwords",
    sourceBadge: "From: P3 Exam 2 Q-Words",
    topic: "Question Words",
    prompt: "A: ______ is your baby brother?  B: He is two years old.",
    options: ["How many", "How old", "How", "Who"],
    answerIndex: 1,
    explanation: "We use How old to ask about someone's age (two years old)."
  },
  {
    id: "p3_qw_15",
    grade: "P.3",
    sourceKey: "p3exam2qwords",
    sourceBadge: "From: P3 Exam 2 Q-Words",
    topic: "Question Words",
    prompt: "A: ______ are you today, Lily?  B: I am fine, thank you.",
    options: ["What", "Why", "How", "Who"],
    answerIndex: 2,
    explanation: "We use How to ask about someone's feelings or health (I am fine)."
  },
  {
    id: "p3_qw_16",
    grade: "P.3",
    sourceKey: "p3exam2qwords",
    sourceBadge: "From: P3 Exam 2 Q-Words",
    topic: "Question Words",
    prompt: "A: ______ birds are there in the tree?  B: There are six birds.",
    options: ["How old", "How", "How many", "Which"],
    answerIndex: 2,
    explanation: "Birds is a plural countable noun, so we use How many to ask about the number of birds."
  },

  // 2. P.3 Exam 2 Prepositions (public/syntax-wire/data/prepositions_p3.js)
  {
    id: "p3_prep_01",
    grade: "P.3",
    sourceKey: "syntax-wire",
    sourceBadge: "From: P.3 Exam 2 Prepositions",
    topic: "Prepositions",
    prompt: "There are three sharp pencils ______ my pencil case.",
    options: ["in", "on", "under", "to"],
    answerIndex: 0,
    explanation: "Use in when something is inside an enclosed container or space (such as a pencil case or box)."
  },
  {
    id: "p3_prep_02",
    grade: "P.3",
    sourceKey: "syntax-wire",
    sourceBadge: "From: P.3 Exam 2 Prepositions",
    topic: "Prepositions",
    prompt: "Mum puts a bowl of fresh fruit ______ the dining table.",
    options: ["into", "on", "at", "from"],
    answerIndex: 1,
    explanation: "Use on when something is resting on top of a flat surface (the dining table)."
  },
  {
    id: "p3_prep_03",
    grade: "P.3",
    sourceKey: "syntax-wire",
    sourceBadge: "From: P.3 Exam 2 Prepositions",
    topic: "Prepositions",
    prompt: "Tom wakes up ______ seven o'clock every morning.",
    options: ["in", "on", "at", "to"],
    answerIndex: 2,
    explanation: "Use at for exact clock times (e.g., at seven o'clock, at half past eight)."
  },
  {
    id: "p3_prep_04",
    grade: "P.3",
    sourceKey: "syntax-wire",
    sourceBadge: "From: P.3 Exam 2 Prepositions",
    topic: "Prepositions",
    prompt: "Look! Our lazy cat is sleeping ______ the sofa.",
    options: ["under", "into", "from", "to"],
    answerIndex: 0,
    explanation: "Use under to show that something is directly below or beneath another object."
  },
  {
    id: "p3_prep_05",
    grade: "P.3",
    sourceKey: "syntax-wire",
    sourceBadge: "From: P.3 Exam 2 Prepositions",
    topic: "Prepositions",
    prompt: "Every morning, Peter goes ______ the library to read storybooks.",
    options: ["at", "on", "to", "under"],
    answerIndex: 2,
    explanation: "Use to after movement verbs like go or walk to show the destination."
  },
  {
    id: "p3_prep_06",
    grade: "P.3",
    sourceKey: "syntax-wire",
    sourceBadge: "From: P.3 Exam 2 Prepositions",
    topic: "Prepositions",
    prompt: "The art lesson is ______ two o'clock to three o'clock.",
    options: ["at", "from", "in", "on"],
    answerIndex: 1,
    explanation: "Use from ... to ... to show the starting time and ending time of an activity."
  },
  {
    id: "p3_prep_07",
    grade: "P.3",
    sourceKey: "syntax-wire",
    sourceBadge: "From: P.3 Exam 2 Prepositions",
    topic: "Prepositions",
    prompt: "Please put all your storybooks ______ your school bag before you leave.",
    options: ["at", "on", "into", "from"],
    answerIndex: 2,
    explanation: "Use into to show movement from the outside to the inside of something."
  },
  {
    id: "p3_prep_08",
    grade: "P.3",
    sourceKey: "syntax-wire",
    sourceBadge: "From: P.3 Exam 2 Prepositions",
    topic: "Prepositions",
    prompt: "We like eating ice cream and swimming ______ summer.",
    options: ["on", "at", "under", "in"],
    answerIndex: 3,
    explanation: "Use in for seasons (in spring, in summer, in autumn, in winter) and months."
  },
  {
    id: "p3_prep_09",
    grade: "P.3",
    sourceKey: "syntax-wire",
    sourceBadge: "From: P.3 Exam 2 Prepositions",
    topic: "Prepositions",
    prompt: "I have piano lessons ______ Saturday afternoons.",
    options: ["in", "on", "at", "to"],
    answerIndex: 1,
    explanation: "Use on for days of the week, even when paired with a part of the day (on Saturday afternoons)."
  },
  {
    id: "p3_prep_10",
    grade: "P.3",
    sourceKey: "syntax-wire",
    sourceBadge: "From: P.3 Exam 2 Prepositions",
    topic: "Prepositions",
    prompt: "Many people are waiting for the bus ______ the bus stop.",
    options: ["in", "under", "at", "into"],
    answerIndex: 2,
    explanation: "Use at for a specific point or meeting place (at the bus stop, at the door)."
  },
  {
    id: "p3_prep_11",
    grade: "P.3",
    sourceKey: "syntax-wire",
    sourceBadge: "From: P.3 Exam 2 Prepositions",
    topic: "Prepositions",
    prompt: "Mrs Chan usually waters the flowers in her garden ______ the morning.",
    options: ["on", "at", "to", "in"],
    answerIndex: 3,
    explanation: "Use in with parts of the day (in the morning, in the afternoon, in the evening)."
  },
  {
    id: "p3_prep_12",
    grade: "P.3",
    sourceKey: "syntax-wire",
    sourceBadge: "From: P.3 Exam 2 Prepositions",
    topic: "Prepositions",
    prompt: "Owls sleep during the day and hunt for food ______ night.",
    options: ["in", "on", "at", "under"],
    answerIndex: 2,
    explanation: "Unlike in the morning/afternoon/evening, we always say at night as a fixed time phrase."
  },
  {
    id: "p3_prep_13",
    grade: "P.3",
    sourceKey: "syntax-wire",
    sourceBadge: "From: P.3 Exam 2 Prepositions",
    topic: "Prepositions",
    prompt: "Our school sports day is ______ 12th November this year.",
    options: ["in", "on", "at", "from"],
    answerIndex: 1,
    explanation: "Use on for specific calendar dates (on 12th November)."
  },
  {
    id: "p3_prep_14",
    grade: "P.3",
    sourceKey: "syntax-wire",
    sourceBadge: "From: P.3 Exam 2 Prepositions",
    topic: "Prepositions",
    prompt: "The school library is open ______ Monday to Friday.",
    options: ["at", "on", "from", "in"],
    answerIndex: 2,
    explanation: "Use from ... to ... to show the range of days (from Monday to Friday)."
  },

  // 3. P.3 Exam 2 Tenses (public/chrono-travel-agency/data/itineraries_p3.js)
  {
    id: "p3_ten_01",
    grade: "P.3",
    sourceKey: "chrono-travel-agency",
    sourceBadge: "From: P.3 Exam 2 Tenses",
    topic: "Tenses",
    prompt: "Every morning, my father ______ the newspaper before going to work.",
    options: ["read", "reads", "reading", "is reading"],
    answerIndex: 1,
    explanation: "Every morning shows a daily habit (simple present tense). Because my father is singular (he), add -s to the verb (reads)."
  },
  {
    id: "p3_ten_02",
    grade: "P.3",
    sourceKey: "chrono-travel-agency",
    sourceBadge: "From: P.3 Exam 2 Tenses",
    topic: "Tenses",
    prompt: "Look! The children ______ happily in the playground.",
    options: ["play", "plays", "are playing", "is playing"],
    answerIndex: 2,
    explanation: "Look! shows an action happening right now (present continuous tense). Use are + -ing (are playing) for plural subjects."
  },
  {
    id: "p3_ten_03",
    grade: "P.3",
    sourceKey: "chrono-travel-agency",
    sourceBadge: "From: P.3 Exam 2 Tenses",
    topic: "Tenses",
    prompt: "Jenny ______ eat spicy food because she hates chillies.",
    options: ["do not", "does not", "is not", "are not"],
    answerIndex: 1,
    explanation: "This states a general fact about Jenny (simple present tense). For a singular subject, use does not + base verb (eat)."
  },
  {
    id: "p3_ten_04",
    grade: "P.3",
    sourceKey: "chrono-travel-agency",
    sourceBadge: "From: P.3 Exam 2 Tenses",
    topic: "Tenses",
    prompt: "Be quiet! Grandpa ______ on the armchair right now.",
    options: ["sleeps", "sleep", "is sleeping", "are sleeping"],
    answerIndex: 2,
    explanation: "Be quiet! and right now show an action happening at this moment (present continuous tense). Use is sleeping for Grandpa."
  },
  {
    id: "p3_ten_05",
    grade: "P.3",
    sourceKey: "chrono-travel-agency",
    sourceBadge: "From: P.3 Exam 2 Tenses",
    topic: "Tenses",
    prompt: "Tim always ______ his face and brushes his teeth at seven o'clock.",
    options: ["wash", "washes", "washing", "is washing"],
    answerIndex: 1,
    explanation: "Always signals a regular habit (simple present tense). For singular Tim, verbs ending in -sh take -es (washes)."
  },
  {
    id: "p3_ten_06",
    grade: "P.3",
    sourceKey: "chrono-travel-agency",
    sourceBadge: "From: P.3 Exam 2 Tenses",
    topic: "Tenses",
    prompt: "Mum is in the kitchen. She ______ a cake for Grandma at the moment.",
    options: ["bakes", "bake", "is baking", "are baking"],
    answerIndex: 2,
    explanation: "At the moment signals present continuous tense. Drop silent -e before adding -ing (is baking)."
  },
  {
    id: "p3_ten_07",
    grade: "P.3",
    sourceKey: "chrono-travel-agency",
    sourceBadge: "From: P.3 Exam 2 Tenses",
    topic: "Tenses",
    prompt: "A: ______ Peter play football on Sundays?  B: Yes, he does.",
    options: ["Do", "Is", "Does", "Are"],
    answerIndex: 2,
    explanation: "On Sundays indicates a weekly habit (simple present tense). For singular Peter, start the question with Does."
  },
  {
    id: "p3_ten_08",
    grade: "P.3",
    sourceKey: "chrono-travel-agency",
    sourceBadge: "From: P.3 Exam 2 Tenses",
    topic: "Tenses",
    prompt: "Little Kitty often ______ when she cannot find her favourite doll.",
    options: ["cry", "crys", "cries", "is crying"],
    answerIndex: 2,
    explanation: "Often signals a repeated action (simple present tense). Verbs ending in consonant + y change y to -ies (cries)."
  },
  {
    id: "p3_ten_09",
    grade: "P.3",
    sourceKey: "chrono-travel-agency",
    sourceBadge: "From: P.3 Exam 2 Tenses",
    topic: "Tenses",
    prompt: "Listen! Someone ______ the piano in the music room.",
    options: ["plays", "play", "are playing", "is playing"],
    answerIndex: 3,
    explanation: "Listen! shows an action happening right now (present continuous tense). Someone takes a singular verb (is playing)."
  },
  {
    id: "p3_ten_10",
    grade: "P.3",
    sourceKey: "chrono-travel-agency",
    sourceBadge: "From: P.3 Exam 2 Tenses",
    topic: "Recipe Steps",
    prompt: "To make fruit salad, first ______ the strawberries and grapes with clean water.",
    options: ["washes", "wash", "washing", "is washing"],
    answerIndex: 1,
    explanation: "Recipe steps use imperatives to give instructions. Use the base form of the verb (wash) after first."
  },
  {
    id: "p3_ten_11",
    grade: "P.3",
    sourceKey: "chrono-travel-agency",
    sourceBadge: "From: P.3 Exam 2 Tenses",
    topic: "Tenses",
    prompt: "Look at the swimming pool! Sam ______ very fast now.",
    options: ["swims", "is swiming", "is swimming", "are swimming"],
    answerIndex: 2,
    explanation: "Look! and now signal present continuous tense. Double the final m in swim before adding -ing (is swimming)."
  },
  {
    id: "p3_ten_12",
    grade: "P.3",
    sourceKey: "chrono-travel-agency",
    sourceBadge: "From: P.3 Exam 2 Tenses",
    topic: "Tenses",
    prompt: "Penguins have wings, but they ______ fly in the sky.",
    options: ["does not", "are not", "do not", "is not"],
    answerIndex: 2,
    explanation: "This states a general fact about penguins (simple present tense). Because they is plural, use do not + base verb."
  },

  // 4. 3A Unit 2 (public/3au2/index.html)
  {
    id: "p3_u2_01",
    grade: "P.3",
    sourceKey: "3au2",
    sourceBadge: "From: 3A Unit 2",
    topic: "There is / There are",
    prompt: "Look at the bowl. There ______ some rice in it.",
    options: ["is", "are", "isn't", "aren't"],
    answerIndex: 0,
    explanation: "Rice is an uncountable noun, so we use the singular verb There is in positive sentences."
  },
  {
    id: "p3_u2_02",
    grade: "P.3",
    sourceKey: "3au2",
    sourceBadge: "From: 3A Unit 2",
    topic: "There is / There are",
    prompt: "There ______ some vegetables in the basket.",
    options: ["is", "are", "isn't", "aren't"],
    answerIndex: 1,
    explanation: "Vegetables is a plural countable noun (more than one), so we use There are."
  },
  {
    id: "p3_u2_03",
    grade: "P.3",
    sourceKey: "3au2",
    sourceBadge: "From: 3A Unit 2",
    topic: "There is / There are",
    prompt: "The plate is empty. There ______ any noodles on it.",
    options: ["is", "are", "isn't", "aren't"],
    answerIndex: 3,
    explanation: "Noodles is a plural countable noun. Since the plate is empty (negative), we use There aren't."
  },
  {
    id: "p3_u2_04",
    grade: "P.3",
    sourceKey: "3au2",
    sourceBadge: "From: 3A Unit 2",
    topic: "There is / There are",
    prompt: "I am thirsty, but there ______ any juice in the glass.",
    options: ["is", "are", "isn't", "aren't"],
    answerIndex: 2,
    explanation: "Juice is an uncountable noun. Because there is no juice in the glass (negative), we use There isn't."
  },
  {
    id: "p3_u2_05",
    grade: "P.3",
    sourceKey: "3au2",
    sourceBadge: "From: 3A Unit 2",
    topic: "Some & Any",
    prompt: "There aren't ______ sausages left on the plate.",
    options: ["some", "any", "a little", "a"],
    answerIndex: 1,
    explanation: "We use any in negative sentences (aren't) and questions."
  },
  {
    id: "p3_u2_06",
    grade: "P.3",
    sourceKey: "3au2",
    sourceBadge: "From: 3A Unit 2",
    topic: "Quantifiers",
    prompt: "Look at all those bowls! There ______ soup on the table.",
    options: ["is a lot of", "are a lot of", "is a few", "are any"],
    answerIndex: 0,
    explanation: "Soup is an uncountable noun, so it takes There is paired with a lot of for a large quantity."
  },
  {
    id: "p3_u2_07",
    grade: "P.3",
    sourceKey: "3au2",
    sourceBadge: "From: 3A Unit 2",
    topic: "Some & Any",
    prompt: "There are ______ sandwiches in my lunchbox. Let's share them!",
    options: ["any", "a little", "some", "an"],
    answerIndex: 2,
    explanation: "This is a positive sentence with a plural countable noun (sandwiches), so we use some."
  },
  {
    id: "p3_u2_08",
    grade: "P.3",
    sourceKey: "3au2",
    sourceBadge: "From: 3A Unit 2",
    topic: "A few & A little",
    prompt: "There are only two apples in the basket. There are ______ apples.",
    options: ["a little", "a few", "any", "a"],
    answerIndex: 1,
    explanation: "Apples is a plural countable noun. For a small number of countable items, we use a few."
  },
  {
    id: "p3_u2_09",
    grade: "P.3",
    sourceKey: "3au2",
    sourceBadge: "From: 3A Unit 2",
    topic: "A few & A little",
    prompt: "There is only a tiny bit of juice in the glass. There is ______ juice.",
    options: ["a few", "any", "a little", "many"],
    answerIndex: 2,
    explanation: "Juice is an uncountable noun. For a small amount of an uncountable item, we use a little."
  },
  {
    id: "p3_u2_10",
    grade: "P.3",
    sourceKey: "3au2",
    sourceBadge: "From: 3A Unit 2",
    topic: "There is / There are",
    prompt: "______ there any soup in the bowl?",
    options: ["Are", "Is", "Am", "Do"],
    answerIndex: 1,
    explanation: "Soup is an uncountable noun, so we begin the question with Is there...?"
  },
  {
    id: "p3_u2_11",
    grade: "P.3",
    sourceKey: "3au2",
    sourceBadge: "From: 3A Unit 2",
    topic: "Some & Any",
    prompt: "Are there ______ sandwiches on the table?",
    options: ["some", "a little", "any", "a"],
    answerIndex: 2,
    explanation: "In questions (Are there...?), we use any before plural countable nouns (sandwiches)."
  },
  {
    id: "p3_u2_12",
    grade: "P.3",
    sourceKey: "3au2",
    sourceBadge: "From: 3A Unit 2",
    topic: "Short Answers",
    prompt: "A: Are there any sausages?  B: Yes, ______.",
    options: ["there is", "there are", "they are", "there aren't"],
    answerIndex: 1,
    explanation: "Questions starting with Are there...? are answered positively with Yes, there are."
  },
  {
    id: "p3_u2_13",
    grade: "P.3",
    sourceKey: "3au2",
    sourceBadge: "From: 3A Unit 2",
    topic: "There is / There are",
    prompt: "______ there any apples in the crate?",
    options: ["Is", "Are", "Isn't", "Does"],
    answerIndex: 1,
    explanation: "Apples is a plural countable noun (more than one), so we begin the question with Are there...?"
  },

  // 5. 3A U6 And / Or / But (public/3au6andorbut/index.html)
  {
    id: "p3_u6_01",
    grade: "P.3",
    sourceKey: "3au6andorbut",
    sourceBadge: "From: 3A U6 And / Or / But",
    topic: "Connectives",
    prompt: "Kiki likes to eat apples ______ oranges for breakfast.",
    options: ["and", "or", "but"],
    answerIndex: 0,
    explanation: "Use and to join two things Kiki likes in a positive sentence."
  },
  {
    id: "p3_u6_02",
    grade: "P.3",
    sourceKey: "3au6andorbut",
    sourceBadge: "From: 3A U6 And / Or / But",
    topic: "Connectives",
    prompt: "Anna is small, ______ she can run very fast.",
    options: ["and", "or", "but"],
    answerIndex: 2,
    explanation: "Use but to connect two contrasting or surprising ideas (small, yet very fast)."
  },
  {
    id: "p3_u6_03",
    grade: "P.3",
    sourceKey: "3au6andorbut",
    sourceBadge: "From: 3A U6 And / Or / But",
    topic: "Connectives",
    prompt: "Mira doesn't want to drink milk ______ apple juice.",
    options: ["and", "or", "but"],
    answerIndex: 1,
    explanation: "Use or to join two items in a negative sentence (doesn't want milk or apple juice)."
  },
  {
    id: "p3_u6_04",
    grade: "P.3",
    sourceKey: "3au6andorbut",
    sourceBadge: "From: 3A U6 And / Or / But",
    topic: "Connectives",
    prompt: "Justin wants to go to the playground, ______ it is raining heavily.",
    options: ["and", "or", "but"],
    answerIndex: 2,
    explanation: "Use but to show contrast between what Justin wants and the heavy rain stopping him."
  },
  {
    id: "p3_u6_05",
    grade: "P.3",
    sourceKey: "3au6andorbut",
    sourceBadge: "From: 3A U6 And / Or / But",
    topic: "Connectives",
    prompt: "The little puppy is cute ______ very friendly.",
    options: ["and", "or", "but"],
    answerIndex: 0,
    explanation: "Use and to connect two similar positive descriptions (cute and very friendly)."
  },

  // 6. 3A Exam 1 Proofreading (public/3aexam1proofreading/index.html)
  {
    id: "p3_pr_01",
    grade: "P.3",
    sourceKey: "3aexam1proofreading",
    sourceBadge: "From: 3A Exam 1 Proofreading",
    topic: "Want to + Verb",
    prompt: "Fix [buys]: Allen wants to [buys] a card at the gift shop.",
    options: ["buy", "buying", "bought", "is buy"],
    answerIndex: 0,
    explanation: "Use the base form of the verb after want to (wants to buy)."
  },
  {
    id: "p3_pr_02",
    grade: "P.3",
    sourceKey: "3aexam1proofreading",
    sourceBadge: "From: 3A Exam 1 Proofreading",
    topic: "Want / Wants",
    prompt: "Fix [want]: Lucas [want] to watch a film at the cinema.",
    options: ["wanting", "wants", "is want", "are want"],
    answerIndex: 1,
    explanation: "Use wants for third-person singular subjects (Lucas / he)."
  },
  {
    id: "p3_pr_03",
    grade: "P.3",
    sourceKey: "3aexam1proofreading",
    sourceBadge: "From: 3A Exam 1 Proofreading",
    topic: "Want / Wants",
    prompt: "Fix [wants]: Lucas and Marco [wants] to go to the cafe.",
    options: ["want", "wanting", "is want", "are wants"],
    answerIndex: 0,
    explanation: "Plural subjects (Lucas and Marco / they) take the base form want."
  },
  {
    id: "p3_pr_04",
    grade: "P.3",
    sourceKey: "3aexam1proofreading",
    sourceBadge: "From: 3A Exam 1 Proofreading",
    topic: "Question Words",
    prompt: "Fix [What]: \"[What] do you want to go?\" — \"I want to go to the book shop.\"",
    options: ["When", "Where", "Why", "Who"],
    answerIndex: 1,
    explanation: "Use the question word Where when asking about a place (Where do you want to go?)."
  },
  {
    id: "p3_pr_05",
    grade: "P.3",
    sourceKey: "3aexam1proofreading",
    sourceBadge: "From: 3A Exam 1 Proofreading",
    topic: "Question Words",
    prompt: "Fix [Where]: \"[Where] do you want to do at the restaurant?\" — \"I want to eat dim sum.\"",
    options: ["What", "Why", "Who", "When"],
    answerIndex: 0,
    explanation: "Use What when asking about an action or activity (What do you want to do?)."
  },
  {
    id: "p3_pr_06",
    grade: "P.3",
    sourceKey: "3aexam1proofreading",
    sourceBadge: "From: 3A Exam 1 Proofreading",
    topic: "Question Words",
    prompt: "Fix [Where]: \"[Where] do you want to buy a card?\" — \"Because it is Suey's birthday.\"",
    options: ["What", "Why", "Who", "How"],
    answerIndex: 1,
    explanation: "When the answer gives a reason starting with Because, the question begins with Why."
  },
  {
    id: "p3_pr_07",
    grade: "P.3",
    sourceKey: "3aexam1proofreading",
    sourceBadge: "From: 3A Exam 1 Proofreading",
    topic: "Prepositions",
    prompt: "Fix [at]: I want to go [at] the sweet shop to buy some chocolate.",
    options: ["on", "in", "to", "for"],
    answerIndex: 2,
    explanation: "The correct phrase for direction is go to the [place]."
  },
  {
    id: "p3_pr_08",
    grade: "P.3",
    sourceKey: "3aexam1proofreading",
    sourceBadge: "From: 3A Exam 1 Proofreading",
    topic: "Want to + Verb",
    prompt: "Fix [drink]: Stella wants [drink] some water because she is thirsty.",
    options: ["to drink", "drinks", "drinking", "drank"],
    answerIndex: 0,
    explanation: "The structure is want + to + base verb (wants to drink)."
  }
]);

export const P4_HUB_QUESTIONS = Object.freeze([
  // 7. P4 Exam 2 Q-Words (public/p4exam2qwords/data/questions.js)
  {
    id: "p4_qw_01",
    grade: "P.4",
    sourceKey: "p4exam2qwords",
    sourceBadge: "From: P4 Exam 2 Q-Words",
    topic: "Question Words",
    prompt: "A: ______ is that man over there?  B: He is our new English teacher, Mr Chan.",
    options: ["Who", "Whose", "Which", "Where"],
    answerIndex: 0,
    explanation: "We use Who to ask about a person's identity (Mr Chan)."
  },
  {
    id: "p4_qw_02",
    grade: "P.4",
    sourceKey: "p4exam2qwords",
    sourceBadge: "From: P4 Exam 2 Q-Words",
    topic: "Question Words",
    prompt: "A: ______ do you live?  B: I live in Kowloon Tong.",
    options: ["When", "What", "Where", "How"],
    answerIndex: 2,
    explanation: "We use Where to ask about a place or location (in Kowloon Tong)."
  },
  {
    id: "p4_qw_03",
    grade: "P.4",
    sourceKey: "p4exam2qwords",
    sourceBadge: "From: P4 Exam 2 Q-Words",
    topic: "Question Words",
    prompt: "A: ______ is your birthday?  B: It's on the twelfth of October.",
    options: ["Where", "When", "Who", "Why"],
    answerIndex: 1,
    explanation: "We use When to ask about a date or time (on the twelfth of October)."
  },
  {
    id: "p4_qw_04",
    grade: "P.4",
    sourceKey: "p4exam2qwords",
    sourceBadge: "From: P4 Exam 2 Q-Words",
    topic: "Question Words",
    prompt: "A: ______ is your favourite festival?  B: Mid-Autumn Festival.",
    options: ["Who", "What", "Where", "When"],
    answerIndex: 1,
    explanation: "We use What to ask about things, names, or ideas (Mid-Autumn Festival)."
  },
  {
    id: "p4_qw_05",
    grade: "P.4",
    sourceKey: "p4exam2qwords",
    sourceBadge: "From: P4 Exam 2 Q-Words",
    topic: "Question Words",
    prompt: "A: ______ are you wearing a thick coat?  B: Because it is very cold today.",
    options: ["Why", "What", "How", "When"],
    answerIndex: 0,
    explanation: "We use Why to ask for a reason, which is usually answered with Because..."
  },
  {
    id: "p4_qw_06",
    grade: "P.4",
    sourceKey: "p4exam2qwords",
    sourceBadge: "From: P4 Exam 2 Q-Words",
    topic: "Question Words",
    prompt: "A: ______ is your little sister?  B: She is six years old.",
    options: ["How many", "How old", "How", "Who"],
    answerIndex: 1,
    explanation: "We use How old to ask about someone's age (six years old)."
  },
  {
    id: "p4_qw_07",
    grade: "P.4",
    sourceKey: "p4exam2qwords",
    sourceBadge: "From: P4 Exam 2 Q-Words",
    topic: "Question Words",
    prompt: "A: ______ storybooks do you have in your bag?  B: I have three.",
    options: ["How old", "How", "How many", "Which"],
    answerIndex: 2,
    explanation: "We use How many before plural countable nouns (storybooks) to ask about quantity."
  },
  {
    id: "p4_qw_08",
    grade: "P.4",
    sourceKey: "p4exam2qwords",
    sourceBadge: "From: P4 Exam 2 Q-Words",
    topic: "Question Words",
    prompt: "A: ______ would you like, apple juice or lemon tea?  B: Lemon tea, please.",
    options: ["What", "Which", "Who", "Whose"],
    answerIndex: 1,
    explanation: "We use Which when asking someone to make a choice between specific options (apple juice or lemon tea)."
  },
  {
    id: "p4_qw_09",
    grade: "P.4",
    sourceKey: "p4exam2qwords",
    sourceBadge: "From: P4 Exam 2 Q-Words",
    topic: "Question Words",
    prompt: "A: ______ water bottle is this?  B: It's Amy's. Look, her name is on it.",
    options: ["Who", "Whose", "Which", "What"],
    answerIndex: 1,
    explanation: "We use Whose before a noun (water bottle) to ask who owns something (Amy's)."
  },
  {
    id: "p4_qw_10",
    grade: "P.4",
    sourceKey: "p4exam2qwords",
    sourceBadge: "From: P4 Exam 2 Q-Words",
    topic: "Question Words",
    prompt: "A: ______ do you go to school every morning?  B: I go to school by MTR.",
    options: ["Where", "What", "How", "When"],
    answerIndex: 2,
    explanation: "We use How to ask about the way or means of transport (by MTR)."
  },
  {
    id: "p4_qw_11",
    grade: "P.4",
    sourceKey: "p4exam2qwords",
    sourceBadge: "From: P4 Exam 2 Q-Words",
    topic: "Question Words",
    prompt: "A: ______ did the zookeeper come here?  B: He came here yesterday afternoon.",
    options: ["Where", "Why", "When", "Who"],
    answerIndex: 2,
    explanation: "We use When to ask about the time an event happened (yesterday afternoon)."
  },
  {
    id: "p4_qw_12",
    grade: "P.4",
    sourceKey: "p4exam2qwords",
    sourceBadge: "From: P4 Exam 2 Q-Words",
    topic: "Question Words",
    prompt: "A: ______ are you going now?  B: I am going to the library.",
    options: ["Where", "When", "What", "Which"],
    answerIndex: 0,
    explanation: "We use Where to ask about a destination or place (to the library)."
  },

  // 8. 4A Exam 2 Tenses (public/4aexam2tenses/questions.js)
  {
    id: "p4_ten_01",
    grade: "P.4",
    sourceKey: "4aexam2tenses",
    sourceBadge: "From: 4A Exam 2 Tenses",
    topic: "Present Continuous",
    prompt: "Look! The dog ______ in the garden now.",
    options: ["run", "runs", "is running", "ran"],
    answerIndex: 2,
    explanation: "'Look!' and 'now' show that the action is happening right now, so we use the present continuous tense (is running)."
  },
  {
    id: "p4_ten_02",
    grade: "P.4",
    sourceKey: "4aexam2tenses",
    sourceBadge: "From: 4A Exam 2 Tenses",
    topic: "Simple Present",
    prompt: "My brother ______ his teeth every morning before breakfast.",
    options: ["brush", "brushes", "is brushing", "brushed"],
    answerIndex: 1,
    explanation: "'Every morning' describes a daily habit (simple present). With singular 'My brother', add -es (brushes)."
  },
  {
    id: "p4_ten_03",
    grade: "P.4",
    sourceKey: "4aexam2tenses",
    sourceBadge: "From: 4A Exam 2 Tenses",
    topic: "Simple Past",
    prompt: "We ______ a funny cartoon at the cinema yesterday.",
    options: ["watch", "watches", "are watching", "watched"],
    answerIndex: 3,
    explanation: "'Yesterday' indicates a completed action in the past, so we use the simple past tense (watched)."
  },
  {
    id: "p4_ten_04",
    grade: "P.4",
    sourceKey: "4aexam2tenses",
    sourceBadge: "From: 4A Exam 2 Tenses",
    topic: "Simple Present Questions",
    prompt: "______ you like playing table tennis after school?",
    options: ["Do", "Does", "Are", "Did"],
    answerIndex: 0,
    explanation: "We use 'Do' to form simple present questions about habits or likes with the subject 'you'."
  },
  {
    id: "p4_ten_05",
    grade: "P.4",
    sourceKey: "4aexam2tenses",
    sourceBadge: "From: 4A Exam 2 Tenses",
    topic: "Simple Past (Irregular)",
    prompt: "Sam ______ to the library with his mum last Saturday.",
    options: ["go", "goes", "is going", "went"],
    answerIndex: 3,
    explanation: "'Last Saturday' refers to the past. 'Go' is an irregular verb whose simple past form is 'went'."
  },
  {
    id: "p4_ten_06",
    grade: "P.4",
    sourceKey: "4aexam2tenses",
    sourceBadge: "From: 4A Exam 2 Tenses",
    topic: "Simple Present Negatives",
    prompt: "Sarah ______ eat spicy food because she hates chillies.",
    options: ["don't", "doesn't", "isn't", "didn't"],
    answerIndex: 1,
    explanation: "This describes a general habit (simple present). With singular 'Sarah', use doesn't + base verb (eat)."
  },
  {
    id: "p4_ten_07",
    grade: "P.4",
    sourceKey: "4aexam2tenses",
    sourceBadge: "From: 4A Exam 2 Tenses",
    topic: "Simple Past Spelling",
    prompt: "The children ______ happily around the campfire last night.",
    options: ["chat", "chated", "chatted", "are chatting"],
    answerIndex: 2,
    explanation: "'Last night' requires simple past tense. 'Chat' doubles the final 't' before adding -ed (chatted)."
  },
  {
    id: "p4_ten_08",
    grade: "P.4",
    sourceKey: "4aexam2tenses",
    sourceBadge: "From: 4A Exam 2 Tenses",
    topic: "There Was / Were",
    prompt: "______ there any tall buildings in this village fifty years ago?",
    options: ["Was", "Were", "Did", "Are"],
    answerIndex: 1,
    explanation: "'Fifty years ago' is in the past, and 'any tall buildings' is plural, so we begin with 'Were there...?'."
  },

  // 9. 4A U5 Body (public/4au5-body/questions.js)
  {
    id: "p4_u5_01",
    grade: "P.4",
    sourceKey: "4au5-body",
    sourceBadge: "From: 4A U5 Body",
    topic: "Simple Past",
    prompt: "When Grandma was young, everybody ______ a DVD player.",
    options: ["have", "has", "had", "having"],
    answerIndex: 2,
    explanation: "'When Grandma was young' refers to the past, so we use the simple past form of have (had)."
  },
  {
    id: "p4_u5_02",
    grade: "P.4",
    sourceKey: "4au5-body",
    sourceBadge: "From: 4A U5 Body",
    topic: "Simple Past",
    prompt: "Nobody in Grandma's class ______ hopscotch when she was young.",
    options: ["play", "plays", "played", "playing"],
    answerIndex: 2,
    explanation: "'When she was young' is in the past, so we use the simple past form of play (played)."
  },
  {
    id: "p4_u5_03",
    grade: "P.4",
    sourceKey: "4au5-body",
    sourceBadge: "From: 4A U5 Body",
    topic: "Everybody & Nobody",
    prompt: "All the children loved outdoor games. ______ in my class played hide-and-seek!",
    options: ["Nobody", "Everybody", "Nothing", "Anyone"],
    answerIndex: 1,
    explanation: "'All the children' means every single person in the group, which matches Everybody."
  },
  {
    id: "p4_u5_04",
    grade: "P.4",
    sourceKey: "4au5-body",
    sourceBadge: "From: 4A U5 Body",
    topic: "Everybody & Nobody",
    prompt: "Radios were too expensive fifty years ago, so ______ in Grandma's family had a radio.",
    options: ["everybody", "nobody", "someone", "all"],
    answerIndex: 1,
    explanation: "Because radios were too expensive, zero people owned one, which requires nobody."
  },
  {
    id: "p4_u5_05",
    grade: "P.4",
    sourceKey: "4au5-body",
    sourceBadge: "From: 4A U5 Body",
    topic: "Prepositions",
    prompt: "Everybody ______ my family had a digital camera when I was young.",
    options: ["on", "at", "in", "of"],
    answerIndex: 2,
    explanation: "We use the preposition in with family and class (in my family, in my class)."
  },
  {
    id: "p4_u5_06",
    grade: "P.4",
    sourceKey: "4au5-body",
    sourceBadge: "From: 4A U5 Body",
    topic: "Everybody & Nobody",
    prompt: "When Grandpa was young, nobody ______ a mobile phone.",
    options: ["had", "didn't have", "hadn't", "don't have"],
    answerIndex: 0,
    explanation: "Nobody already has a negative meaning, so we pair it with a positive past verb (had)."
  },
  {
    id: "p4_u5_07",
    grade: "P.4",
    sourceKey: "4au5-body",
    sourceBadge: "From: 4A U5 Body",
    topic: "Articles",
    prompt: "Nobody in my family had ______ MP3 player when Dad was a boy.",
    options: ["a", "an", "the", "some"],
    answerIndex: 1,
    explanation: "MP3 is pronounced starting with a vowel sound (/em/), so we use an (an MP3 player)."
  },

  // 10. 4A Unit 4 (public/4au4/questions.js)
  {
    id: "p4_u4_01",
    grade: "P.4",
    sourceKey: "4au4",
    sourceBadge: "From: 4A Unit 4",
    topic: "Question Words",
    prompt: "A: ______ is that lady?  B: She is my aunt.",
    options: ["Where", "When", "Who", "What"],
    answerIndex: 2,
    explanation: "We use 'Who' to ask about a person ('my aunt')."
  },
  {
    id: "p4_u4_02",
    grade: "P.4",
    sourceKey: "4au4",
    sourceBadge: "From: 4A Unit 4",
    topic: "Question Words",
    prompt: "A: ______ is the post office?  B: It is next to the MTR station.",
    options: ["Where", "Who", "Why", "Which"],
    answerIndex: 0,
    explanation: "We use 'Where' to ask about a place or location ('next to the MTR station')."
  },
  {
    id: "p4_u4_03",
    grade: "P.4",
    sourceKey: "4au4",
    sourceBadge: "From: 4A Unit 4",
    topic: "Question Words",
    prompt: "A: ______ are you crying?  B: Because I can't find my mother.",
    options: ["What", "When", "Which", "Why"],
    answerIndex: 3,
    explanation: "We use 'Why' to ask for a reason, which is usually answered with 'Because...'."
  },
  {
    id: "p4_u4_04",
    grade: "P.4",
    sourceKey: "4au4",
    sourceBadge: "From: 4A Unit 4",
    topic: "Question Words",
    prompt: "A: ______ is Father's Day?  B: It's next Sunday.",
    options: ["Where", "When", "Who", "Why"],
    answerIndex: 1,
    explanation: "We use 'When' to ask about a date or time ('next Sunday')."
  },
  {
    id: "p4_u4_05",
    grade: "P.4",
    sourceKey: "4au4",
    sourceBadge: "From: 4A Unit 4",
    topic: "Polite Requests",
    prompt: "Waiter: What would you like?  Sue: ______ spaghetti with mushrooms, please.",
    options: ["I liked", "I'd liked", "I'd like", "I'm like"],
    answerIndex: 2,
    explanation: "To reply politely to 'What would you like?', use 'I'd like' (never 'I'd liked')."
  },
  {
    id: "p4_u4_06",
    grade: "P.4",
    sourceKey: "4au4",
    sourceBadge: "From: 4A Unit 4",
    topic: "Question Words",
    prompt: "A: ______ would you like, orange juice or apple juice?  B: Apple juice, please.",
    options: ["What", "Which", "Where", "Who"],
    answerIndex: 1,
    explanation: "We use 'Which' when asking someone to make a choice between specific options."
  },
  {
    id: "p4_u4_07",
    grade: "P.4",
    sourceKey: "4au4",
    sourceBadge: "From: 4A Unit 4",
    topic: "Connectives",
    prompt: "Which tie is better, the white one ______ the green one?",
    options: ["and", "but", "or", "so"],
    answerIndex: 2,
    explanation: "When offering a choice in a 'Which' question, join the options with 'or' (not 'and')."
  },
  {
    id: "p4_u4_08",
    grade: "P.4",
    sourceKey: "4au4",
    sourceBadge: "From: 4A Unit 4",
    topic: "Hobbies & Likes",
    prompt: "A: What do you like doing in your spare time?  B: ______",
    options: ["Going ice-skating.", "I'd like a peach cake.", "Because it is fun.", "Next to the park."],
    answerIndex: 0,
    explanation: "'What do you like doing...?' asks about an activity or hobby ('Going ice-skating.')."
  },
  {
    id: "p4_u4_09",
    grade: "P.4",
    sourceKey: "4au4",
    sourceBadge: "From: 4A Unit 4",
    topic: "Irregular Comparatives",
    prompt: "Seasons Cafe has two thumbs up and Ocean Cafe has one. Seasons Cafe is ______ Ocean Cafe.",
    options: ["good than", "better than", "the best", "more good than"],
    answerIndex: 1,
    explanation: "'Good' is an irregular adjective. Comparing two cafes requires 'better than'."
  },
  {
    id: "p4_u4_10",
    grade: "P.4",
    sourceKey: "4au4",
    sourceBadge: "From: 4A Unit 4",
    topic: "Question Words",
    prompt: "A: ______ do you want to buy?  B: A tie for my father.",
    options: ["What", "Who", "Where", "When"],
    answerIndex: 0,
    explanation: "We use 'What' to ask about an object or thing ('a tie')."
  },

  // 11. 4A Unit 3 (public/4au3/index.html)
  {
    id: "p4_u3_01",
    grade: "P.4",
    sourceKey: "4au3",
    sourceBadge: "From: 4A Unit 3",
    topic: "Containers",
    prompt: "May I have two ______ of bread, please?",
    options: ["loaf", "loaves", "loafs", "packets"],
    answerIndex: 1,
    explanation: "When counting more than one, the plural form of loaf changes -f to -ves (two loaves of bread)."
  },
  {
    id: "p4_u3_02",
    grade: "P.4",
    sourceKey: "4au3",
    sourceBadge: "From: 4A Unit 3",
    topic: "Containers",
    prompt: "Look at the monkeys! They are eating three ______ of bananas.",
    options: ["bunch", "bunchs", "bunches", "bars"],
    answerIndex: 2,
    explanation: "Words ending in -ch take -es in the plural form (three bunches of bananas)."
  },
  {
    id: "p4_u3_03",
    grade: "P.4",
    sourceKey: "4au3",
    sourceBadge: "From: 4A Unit 3",
    topic: "Containers",
    prompt: "I am thirsty. I would like a ______ of cola and a ______ of water.",
    options: ["can / bottle", "bar / carton", "jar / tin", "loaf / bunch"],
    answerIndex: 0,
    explanation: "Cola typically comes in a can, and water comes in a bottle."
  },
  {
    id: "p4_u3_04",
    grade: "P.4",
    sourceKey: "4au3",
    sourceBadge: "From: 4A Unit 3",
    topic: "Containers",
    prompt: "Grandma wants to buy two ______ of jam at the supermarket.",
    options: ["jar", "jars", "tins", "packets"],
    answerIndex: 1,
    explanation: "Jam comes in a jar; because there are 'two', we use the plural jars."
  },
  {
    id: "p4_u3_05",
    grade: "P.4",
    sourceKey: "4au3",
    sourceBadge: "From: 4A Unit 3",
    topic: "Containers",
    prompt: "Which phrase of quantity is INCORRECT?",
    options: ["a bar of chocolate", "a carton of soya milk", "a tin of bread", "a packet of potato chips"],
    answerIndex: 2,
    explanation: "Bread is measured in loaves or slices, not tins (tins are used for items like peanuts or tuna fish)."
  },
  {
    id: "p4_u3_06",
    grade: "P.4",
    sourceKey: "4au3",
    sourceBadge: "From: 4A Unit 3",
    topic: "Comparatives",
    prompt: "Yummy Dark Chocolate is ______ than any other chocolate.",
    options: ["delicious", "more delicious", "most delicious", "the most delicious"],
    answerIndex: 1,
    explanation: "Delicious is a 3-syllable adjective. When comparing with than, add more before the adjective (more delicious)."
  },
  {
    id: "p4_u3_07",
    grade: "P.4",
    sourceKey: "4au3",
    sourceBadge: "From: 4A Unit 3",
    topic: "Superlatives",
    prompt: "This strawberry cake has a cute kitten on it. It is ______ cake in the shop!",
    options: ["pretty", "prettier", "more pretty", "the prettiest"],
    answerIndex: 3,
    explanation: "Pretty ends in -y, so change -y to -iest (plus the) when comparing it to all other cakes in the shop."
  },
  {
    id: "p4_u3_08",
    grade: "P.4",
    sourceKey: "4au3",
    sourceBadge: "From: 4A Unit 3",
    topic: "Prices",
    prompt: "A: How much is a packet of sour plums?  B: ______ eight dollars fifty.",
    options: ["It's", "They're", "It has", "There is"],
    answerIndex: 0,
    explanation: "Even though 'sour plums' is plural, the question asks about 'a packet' (singular), so we answer with It's."
  },
  {
    id: "p4_u3_09",
    grade: "P.4",
    sourceKey: "4au3",
    sourceBadge: "From: 4A Unit 3",
    topic: "Adjectives",
    prompt: "My sister is very ______. She always helps our mum with the housework.",
    options: ["helpful", "more helpful", "most helpful", "the most helpful"],
    answerIndex: 0,
    explanation: "There is no comparison being made here, so we use the base form of the adjective (helpful)."
  },
  {
    id: "p4_u3_10",
    grade: "P.4",
    sourceKey: "4au3",
    sourceBadge: "From: 4A Unit 3",
    topic: "Prices",
    prompt: "A: ______ is a jar of peanut butter?  B: It's fifteen dollars sixty.",
    options: ["How many", "How much", "What", "Which"],
    answerIndex: 1,
    explanation: "We use How much to ask about the price of an item."
  },
  {
    id: "p4_u3_11",
    grade: "P.4",
    sourceKey: "4au3",
    sourceBadge: "From: 4A Unit 3",
    topic: "Containers",
    prompt: "Please give me a ______ of pizza and a ______ of green salad.",
    options: ["slice / bowl", "cup / plate", "glass / bar", "carton / slice"],
    answerIndex: 0,
    explanation: "Pizza is served by the slice and salad is served in a bowl."
  },

  // 12. 4A Units 2-3 (public/4au2-3/index.html)
  {
    id: "p4_u23_01",
    grade: "P.4",
    sourceKey: "4au2-3",
    sourceBadge: "From: 4A Units 2-3",
    topic: "Comparatives",
    prompt: "An elephant is ______ than a horse.",
    options: ["biger", "bigger", "more big", "biggest"],
    answerIndex: 1,
    explanation: "One-syllable adjectives ending in a single vowel + single consonant double the last letter (big -> bigger)."
  },
  {
    id: "p4_u23_02",
    grade: "P.4",
    sourceKey: "4au2-3",
    sourceBadge: "From: 4A Units 2-3",
    topic: "Superlatives",
    prompt: "What is the correct superlative form of the adjective 'lazy'?",
    options: ["lazeyest", "laziest", "most lazy", "lazierst"],
    answerIndex: 1,
    explanation: "For two-syllable adjectives ending in -y, drop the -y and add -iest (lazy -> laziest)."
  },
  {
    id: "p4_u23_03",
    grade: "P.4",
    sourceKey: "4au2-3",
    sourceBadge: "From: 4A Units 2-3",
    topic: "Superlatives",
    prompt: "Sam is ______ dog among the three pets.",
    options: ["thinnest", "thinner", "the thinnest", "more thin"],
    answerIndex: 2,
    explanation: "Superlatives comparing three or more items require 'the' before the -est form (the thinnest)."
  },
  {
    id: "p4_u23_04",
    grade: "P.4",
    sourceKey: "4au2-3",
    sourceBadge: "From: 4A Units 2-3",
    topic: "Superlatives",
    prompt: "This ring is ______ item in the entire jewellery shop.",
    options: ["more expensive", "the expensivest", "expensiver than", "the most expensive"],
    answerIndex: 3,
    explanation: "Expensive is a 3-syllable adjective; comparing it across the entire shop requires the most expensive."
  },
  {
    id: "p4_u23_05",
    grade: "P.4",
    sourceKey: "4au2-3",
    sourceBadge: "From: 4A Units 2-3",
    topic: "Comparatives",
    prompt: "Mary is 7 years old and Lucy is 10 years old. Which sentence is correct?",
    options: [
      "Mary is younger than Lucy.",
      "Mary is youngest than Lucy.",
      "Mary is more young than Lucy.",
      "Mary is the youngest than Lucy."
    ],
    answerIndex: 0,
    explanation: "Young is a short adjective; comparing two people requires -er followed by than (younger than)."
  },
  {
    id: "p4_u23_06",
    grade: "P.4",
    sourceKey: "4au2-3",
    sourceBadge: "From: 4A Units 2-3",
    topic: "Comparatives",
    prompt: "The chocolate cake is $150 and the mango cake is $98. The mango cake is ______ the chocolate cake.",
    options: ["more cheap than", "cheapest than", "cheaper than", "the cheapest"],
    answerIndex: 2,
    explanation: "Cheap is a one-syllable adjective, so its comparative form is cheaper than (not more cheap)."
  },

  // 13. P4 Present Tense (public/p4presenttense/index.html)
  {
    id: "p4_pt_01",
    grade: "P.4",
    sourceKey: "p4presenttense",
    sourceBadge: "From: P4 Present Tense",
    topic: "Simple Present",
    prompt: "How ______ you ______ to school?",
    options: ["do ... goes", "does ... go", "do ... go", "does ... goes"],
    answerIndex: 2,
    explanation: "With the subject 'you', use 'do' and keep the main verb in its base form ('do ... go')."
  },
  {
    id: "p4_pt_02",
    grade: "P.4",
    sourceKey: "p4presenttense",
    sourceBadge: "From: P4 Present Tense",
    topic: "Simple Present",
    prompt: "What ______ Jimmy ______ doing in his spare time?",
    options: ["do ... likes", "does ... likes", "do ... like", "does ... like"],
    answerIndex: 3,
    explanation: "With singular 'Jimmy', use 'does' and keep the main verb in its base form ('does ... like')."
  },
  {
    id: "p4_pt_03",
    grade: "P.4",
    sourceKey: "p4presenttense",
    sourceBadge: "From: P4 Present Tense",
    topic: "Short Answers",
    prompt: "Is Mr Tai handsome?",
    options: ["Yes, he has.", "Yes, he does.", "Yes, he isn't.", "Yes, he is."],
    answerIndex: 3,
    explanation: "Questions beginning with 'Is he...?' are answered positively with 'Yes, he is.'."
  },
  {
    id: "p4_pt_04",
    grade: "P.4",
    sourceKey: "p4presenttense",
    sourceBadge: "From: P4 Present Tense",
    topic: "There is / There are",
    prompt: "______ there toilets on the ground floor?",
    options: ["Do", "Are", "Is", "Does"],
    answerIndex: 1,
    explanation: "'Toilets' is plural, so we begin a 'there is/are' question with 'Are there...?'."
  },

  // 14. 4A Exam 1 Proofreading (public/4aexam1proofreading/index.html)
  {
    id: "p4_pr_01",
    grade: "P.4",
    sourceKey: "4aexam1proofreading",
    sourceBadge: "From: 4A Exam 1 Proofreading",
    topic: "Like + -ing",
    prompt: "Fix [play]: I like [play] computer games in my spare time.",
    options: ["playing", "plays", "played", "am playing"],
    answerIndex: 0,
    explanation: "Use the -ing form (gerund) after the verb like (like playing)."
  },
  {
    id: "p4_pr_02",
    grade: "P.4",
    sourceKey: "4aexam1proofreading",
    sourceBadge: "From: 4A Exam 1 Proofreading",
    topic: "Simple Present",
    prompt: "Fix [like]: My brother [like] reading comics after school.",
    options: ["liking", "likes", "is like", "is liking"],
    answerIndex: 1,
    explanation: "With a third-person singular subject (My brother), add -s to the verb in the simple present tense (likes)."
  },
  {
    id: "p4_pr_03",
    grade: "P.4",
    sourceKey: "4aexam1proofreading",
    sourceBadge: "From: 4A Exam 1 Proofreading",
    topic: "Spelling (-ing)",
    prompt: "Fix [swiming]: Kate likes [swiming] with her friends on Sundays.",
    options: ["swim", "swims", "swimming", "is swimming"],
    answerIndex: 2,
    explanation: "Double the final consonant before adding -ing (swim -> swimming)."
  },
  {
    id: "p4_pr_04",
    grade: "P.4",
    sourceKey: "4aexam1proofreading",
    sourceBadge: "From: 4A Exam 1 Proofreading",
    topic: "Articles",
    prompt: "Fix [piano]: Sam likes playing [piano] on Sunday mornings.",
    options: ["the piano", "a piano", "an piano", "pianos"],
    answerIndex: 0,
    explanation: "Use the definite article 'the' before musical instruments with play (play the piano)."
  },
  {
    id: "p4_pr_05",
    grade: "P.4",
    sourceKey: "4aexam1proofreading",
    sourceBadge: "From: 4A Exam 1 Proofreading",
    topic: "Articles",
    prompt: "Fix [the football]: Ben and Tim often play [the football] on Wednesdays.",
    options: ["a football", "football", "footballs", "the footballs"],
    answerIndex: 1,
    explanation: "Do not put 'the' before sports and games (play football)."
  },
  {
    id: "p4_pr_06",
    grade: "P.4",
    sourceKey: "4aexam1proofreading",
    sourceBadge: "From: 4A Exam 1 Proofreading",
    topic: "Simple Present",
    prompt: "Fix [play]: Ben always [play] Chinese checkers on Saturdays.",
    options: ["playing", "plays", "is playing", "played"],
    answerIndex: 1,
    explanation: "For singular third-person subjects (Ben), use plays with adverbs of frequency in the simple present tense."
  },
  {
    id: "p4_pr_07",
    grade: "P.4",
    sourceKey: "4aexam1proofreading",
    sourceBadge: "From: 4A Exam 1 Proofreading",
    topic: "Simple Present",
    prompt: "Fix [tidys]: Ken often [tidys] his bedroom at the weekend.",
    options: ["tidy", "tidying", "tidies", "is tidy"],
    answerIndex: 2,
    explanation: "For verbs ending in a consonant + y, change y to -ies (tidy -> tidies)."
  },
  {
    id: "p4_pr_08",
    grade: "P.4",
    sourceKey: "4aexam1proofreading",
    sourceBadge: "From: 4A Exam 1 Proofreading",
    topic: "Have & Has",
    prompt: "Fix [have]: Sue sometimes [have] afternoon tea with her mother.",
    options: ["haves", "has", "having", "is have"],
    answerIndex: 1,
    explanation: "The third-person singular form of have is has (Sue has)."
  }
]);

export const ALL_SNOWMAN_HUB_QUESTIONS = Object.freeze([...P3_HUB_QUESTIONS, ...P4_HUB_QUESTIONS]);

export function getDefaultQuestionModeForClass(className = "") {
  const cls = String(className || "").trim().toUpperCase();
  if (cls.startsWith("3")) return "p3";
  return "mix";
}

function shuffleInPlace(arr, rng = Math.random) {
  for (let i = arr.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    const tmp = arr[i];
    arr[i] = arr[j];
    arr[j] = tmp;
  }
  return arr;
}

/**
 * Shuffles questions without replacement so a 5-Action admission pass
 * never repeats a question, and randomizes option positions safely.
 */
export class SnowmanQuestionDeck {
  constructor(mode = "mix", rng = Math.random) {
    this.rng = rng;
    this.mode = mode === "p3" ? "p3" : "mix";
    this.seenIds = new Set();
    this.queue = [];
    this._refill();
  }

  setMode(nextMode) {
    const clean = nextMode === "p3" ? "p3" : "mix";
    if (clean === this.mode && this.queue.length > 0) return;
    this.mode = clean;
    this.queue = [];
    this._refill();
  }

  resetPassMemory() {
    if (this.seenIds.size > this._getPool().length - 8) {
      this.seenIds.clear();
    }
  }

  _getPool() {
    return this.mode === "p3" ? P3_HUB_QUESTIONS : ALL_SNOWMAN_HUB_QUESTIONS;
  }

  _refill() {
    const pool = this._getPool();
    let unseen = pool.filter((q) => !this.seenIds.has(q.id));
    if (unseen.length < 5) {
      this.seenIds.clear();
      unseen = pool.slice();
    }
    this.queue = shuffleInPlace(unseen.slice(), this.rng);
  }

  drawNext() {
    if (this.queue.length === 0) {
      this._refill();
    }
    const raw = this.queue.pop();
    this.seenIds.add(raw.id);

    // Shuffle option display order while preserving exact correct answer mapping
    const indexed = raw.options.map((text, idx) => ({
      text,
      isCorrect: idx === raw.answerIndex
    }));
    shuffleInPlace(indexed, this.rng);
    const newAnswerIndex = indexed.findIndex((o) => o.isCorrect);

    return {
      id: raw.id,
      grade: raw.grade,
      sourceKey: raw.sourceKey,
      sourceBadge: raw.sourceBadge,
      topic: raw.topic,
      prompt: raw.prompt,
      options: indexed.map((o) => o.text),
      answerIndex: newAnswerIndex,
      correctText: raw.options[raw.answerIndex],
      explanation: raw.explanation
    };
  }
}
