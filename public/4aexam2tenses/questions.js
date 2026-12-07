// Complete 25-Question Tenses Quiz (Pre-loaded for the 5 Hoenn League Chambers)
const QUESTION_BANK = [
  {
    id: 1,
    topic: "Present Continuous",
    prompt: "Look! The dog ______ in the garden now.",
    options: { A: "run", B: "runs", C: "is running", D: "ran" },
    answer: "C",
    explanation: "'Look!' and 'now' show that the action is happening right now, so we use the present continuous tense (is running)."
  },
  {
    id: 2,
    topic: "Simple Present",
    prompt: "My brother ______ his teeth every morning before breakfast.",
    options: { A: "brush", B: "brushes", C: "is brushing", D: "brushed" },
    answer: "B",
    explanation: "'Every morning' describes a daily habit (simple present). With a singular third-person subject (My brother), add -es to verbs ending in -sh (brushes)."
  },
  {
    id: 3,
    topic: "Simple Past",
    prompt: "We ______ a funny cartoon at the cinema yesterday.",
    options: { A: "watch", B: "watches", C: "are watching", D: "watched" },
    answer: "D",
    explanation: "'Yesterday' indicates a completed action in the past, so we use the simple past tense (watched)."
  },
  {
    id: 4,
    topic: "Simple Present Questions",
    prompt: "______ you like playing table tennis after school?",
    options: { A: "Do", B: "Does", C: "Are", D: "Did" },
    answer: "A",
    explanation: "We use 'Do' to form simple present questions about habits or likes with the subject 'you'."
  },
  {
    id: 5,
    topic: "Simple Past (Irregular)",
    prompt: "Sam ______ to the library with his mum last Saturday.",
    options: { A: "go", B: "goes", C: "is going", D: "went" },
    answer: "D",
    explanation: "'Last Saturday' refers to the past. 'Go' is an irregular verb whose simple past form is 'went'."
  },
  {
    id: 6,
    topic: "Present Continuous Questions",
    prompt: "Listen! ______ the baby ______ in the bedroom?",
    options: { A: "Does / cry", B: "Is / crying", C: "Did / cried", D: "Are / crying" },
    answer: "B",
    explanation: "'Listen!' indicates an action happening at the moment of speaking (present continuous). Because 'the baby' is singular, we use 'Is ... crying'."
  },
  {
    id: 7,
    topic: "Simple Present Negatives",
    prompt: "Sarah ______ eat spicy food because she hates chillies.",
    options: { A: "don’t", B: "doesn’t", C: "isn’t", D: "didn’t" },
    answer: "B",
    explanation: "This describes a general fact/habit (simple present). With 'Sarah' (singular), use doesn’t + base verb (eat)."
  },
  {
    id: 8,
    topic: "Simple Past Spelling",
    prompt: "The children ______ happily around the campfire last night.",
    options: { A: "chat", B: "chated", C: "chatted", D: "are chatting" },
    answer: "C",
    explanation: "'Last night' requires the simple past tense. 'Chat' ends in a short vowel + single consonant (a + t), so double the 't' before adding -ed (chatted)."
  },
  {
    id: 9,
    topic: "Simple Past Questions",
    prompt: "______ your sister ______ her homework an hour ago?",
    options: { A: "Does / finish", B: "Did / finish", C: "Did / finished", D: "Is / finishing" },
    answer: "B",
    explanation: "'An hour ago' requires a simple past question (Did + subject + base verb 'finish'). Never use the past form (finished) after 'Did'."
  },
  {
    id: 10,
    topic: "Simple Present Wh-Questions",
    prompt: "What time ______ Mr Chan usually ______ work in the morning?",
    options: { A: "do / start", B: "does / starts", C: "does / start", D: "is / starting" },
    answer: "C",
    explanation: "'Usually' indicates the simple present tense. With 'Mr Chan' (singular), use 'does' and keep the main verb in its base form (start)."
  },
  {
    id: 11,
    topic: "Present Continuous Contrast",
    prompt: "Be quiet! The pupils ______ a test at the moment. They ______ talking.",
    options: { A: "take / aren’t", B: "are taking / aren’t", C: "took / weren’t", D: "are taking / don’t" },
    answer: "B",
    explanation: "'Be quiet!' and 'at the moment' show actions happening right now, so both verbs use the present continuous (are taking / aren’t [talking])."
  },
  {
    id: 12,
    topic: "Simple Past Negatives & Irregulars",
    prompt: "I ______ to school yesterday because I ______ a bad cold.",
    options: { A: "didn’t went / had", B: "didn’t go / have", C: "didn’t go / had", D: "don’t go / had" },
    answer: "C",
    explanation: "'Yesterday' places both actions in the past. After 'didn’t', use the base verb (go); the past form of 'have' is 'had'."
  },
  {
    id: 13,
    topic: "Past 'There Was / There Were'",
    prompt: "______ there any tall buildings in this village fifty years ago?",
    options: { A: "Was", B: "Were", C: "Did", D: "Are" },
    answer: "B",
    explanation: "'Fifty years ago' is in the past, and 'any tall buildings' is plural, so we begin the question with 'Were there...?'."
  },
  {
    id: 14,
    topic: "Routine vs. Happening Now",
    prompt: "Uncle Tom usually ______ a bus to work, but today he ______ his new car.",
    options: { A: "takes / drives", B: "is taking / drives", C: "takes / is driving", D: "took / is driving" },
    answer: "C",
    explanation: "'Usually' describes a regular routine (simple present: takes), while 'today' describes a temporary action happening around now (present continuous: is driving)."
  },
  {
    id: 15,
    topic: "Simple Past Spelling & Irregulars",
    prompt: "Ben ______ his wallet on the street this morning, and a kind lady ______ it back to him.",
    options: { A: "droped / gave", B: "dropped / gived", C: "dropped / gave", D: "drops / gives" },
    answer: "C",
    explanation: "'This morning' refers to an earlier completed event (simple past). 'Drop' doubles the final 'p' (dropped), and 'give' is irregular (gave)."
  },
  {
    id: 16,
    topic: "Dialogue: Present Continuous",
    prompt: "A: Where ______ Amy ______ right now?  B: She ______ in the swimming pool.",
    options: { A: "does / go / swims", B: "is / going / is swimming", C: "did / go / swam", D: "is / going / swimming" },
    answer: "B",
    explanation: "'Right now' indicates the present continuous tense in both the question (is Amy going) and the answer (is swimming)."
  },
  {
    id: 17,
    topic: "Past Simple of 'To Be'",
    prompt: "A: ______ you at home last night?  B: No, I ______. I visited my grandma.",
    options: { A: "Did / didn’t", B: "Were / wasn’t", C: "Was / wasn’t", D: "Are / am not" },
    answer: "B",
    explanation: "There is no action verb in the question (only the prepositional phrase 'at home' + 'last night'), so we use the past form of 'to be': 'Were' with 'you', and 'wasn’t' with 'I'."
  },
  {
    id: 18,
    topic: "Action vs. Stative Verbs",
    prompt: "Look at Peter! He ______ an ice cream now. He ______ strawberry ice cream very much!",
    options: { A: "eats / is liking", B: "is eating / likes", C: "is eating / is liking", D: "ate / liked" },
    answer: "B",
    explanation: "'Look!' and 'now' require the present continuous (is eating) for the action, while 'like' is a stative verb (describing a feeling/preference) that stays in the simple present (likes)."
  },
  {
    id: 19,
    topic: "Frequency Questions",
    prompt: "A: How often ______ your cousins ______ Hong Kong?  B: They come here once a year.",
    options: { A: "are / visiting", B: "did / visit", C: "do / visit", D: "does / visit" },
    answer: "C",
    explanation: "'How often' and 'once a year' ask about a repeated habit (simple present). Because 'your cousins' is plural, use 'do ... visit'."
  },
  {
    id: 20,
    topic: "Three-Tense Timeline",
    prompt: "Yesterday my mum ______ some fresh fish, and right now she ______ it in the kitchen. We always ______ fish for dinner on Fridays!",
    options: { A: "bought / is cooking / have", B: "buyed / cooks / are having", C: "bought / cooks / have", D: "is buying / is cooking / had" },
    answer: "A",
    explanation: "Three time markers guide the three tenses: 'Yesterday' → simple past (bought); 'right now' → present continuous (is cooking); 'always ... on Fridays' → simple present (have)."
  },
  {
    id: 21,
    topic: "Recent Past Dialogue",
    prompt: "A: Why ______ Leo ______ so loudly just now?  B: Because he ______ his favourite toy robot!",
    options: { A: "did / cried / breaked", B: "was / cry / broke", C: "did / cry / broke", D: "does / cry / breaks" },
    answer: "C",
    explanation: "'Just now' refers to the recent past (simple past). Use did + base verb (cry) in the question, and the irregular past form 'broke' in the answer."
  },
  {
    id: 22,
    topic: "Irregular Past 'Read'",
    prompt: "Last night I ______ half of this storybook, and I ______ the rest of it at the moment.",
    options: { A: "read / read", B: "readed / am reading", C: "read / am reading", D: "am reading / read" },
    answer: "C",
    explanation: "'Last night' requires the simple past (read, pronounced /red/), while 'at the moment' requires the present continuous (am reading)."
  },
  {
    id: 23,
    topic: "Grammar Proofreading",
    prompt: "Which sentence is CORRECT?",
    options: {
      A: "Did your brother bought a new bicycle last week?",
      B: "Does your sister studies at this primary school?",
      C: "Why didn’t you came to my birthday party yesterday?",
      D: "Where were you and your parents at eight o’clock last night?"
    },
    answer: "D",
    explanation: "'You and your parents' is plural and 'last night' is in the past, so 'were' is correct. (A should be 'Did your brother buy'; B should be 'Does your sister study'; C should be 'Why didn't you come'.)"
  },
  {
    id: 24,
    topic: "Grammar Proofreading",
    prompt: "Which sentence is CORRECT?",
    options: {
      A: "Look! The boys are swiming in the sea right now.",
      B: "My cat is wanting some milk because it is thirsty now.",
      C: "Mary didn’t drink any cola yesterday, so she drank water instead.",
      D: "Every Sunday, Dad is washing his car in front of our house."
    },
    answer: "C",
    explanation: "Both clauses correctly use the simple past (didn’t drink and drank). (A misspells 'swimming'; B wrongly puts the stative verb 'want' in the continuous form; D uses 'Every Sunday', which requires the simple present 'washes'.)"
  },
  {
    id: 25,
    topic: "Champion Finale: Past vs. Present",
    prompt: "When Grandma ______ young, there ______ any computers, so children ______ hide-and-seek after school; nowadays, most children ______ computer games at home.",
    options: {
      A: "is / aren’t / play / are playing",
      B: "was / wasn’t / played / play",
      C: "was / weren’t / played / play",
      D: "were / weren’t / were playing / played"
    },
    answer: "C",
    explanation: "'When Grandma was young' sets the first three blanks in the simple past: singular 'was', plural negative 'weren’t' (computers), and past action 'played'. 'Nowadays' shifts the final clause to a present habit, requiring the simple present 'play'."
  }
];