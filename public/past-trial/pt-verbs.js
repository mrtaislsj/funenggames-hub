// The SLSJ Past Tense Championship — Bidirectional P.3/P.4 Verb Bank (170 Verbs)
// Strictly ZERO Unicode emojis and ZERO SVG elements anywhere in this module.

// Each entry: [base, past, category, difficulty (1..3), customDistractors?]
const RAW_VERBS = [
  // --- Regular -ed (Tier 1) ---
  ["play", "played", "regular_ed", 1],
  ["walk", "walked", "regular_ed", 1],
  ["jump", "jumped", "regular_ed", 1],
  ["help", "helped", "regular_ed", 1],
  ["clean", "cleaned", "regular_ed", 1],
  ["cook", "cooked", "regular_ed", 1],
  ["watch", "watched", "regular_ed", 1],
  ["wash", "washed", "regular_ed", 1],
  ["brush", "brushed", "regular_ed", 1],
  ["climb", "climbed", "regular_ed", 1],
  ["open", "opened", "regular_ed", 1],
  ["listen", "listened", "regular_ed", 1],
  ["talk", "talked", "regular_ed", 1],
  ["look", "looked", "regular_ed", 1],
  ["call", "called", "regular_ed", 1],
  ["ask", "asked", "regular_ed", 1],
  ["answer", "answered", "regular_ed", 1],
  ["visit", "visited", "regular_ed", 1],
  ["paint", "painted", "regular_ed", 1],
  ["kick", "kicked", "regular_ed", 1],
  ["push", "pushed", "regular_ed", 1],
  ["pull", "pulled", "regular_ed", 1],
  ["finish", "finished", "regular_ed", 1],
  ["start", "started", "regular_ed", 1],
  ["wait", "waited", "regular_ed", 1],
  ["want", "wanted", "regular_ed", 1],
  ["need", "needed", "regular_ed", 1],
  ["pick", "picked", "regular_ed", 1],
  ["pack", "packed", "regular_ed", 1],
  ["laugh", "laughed", "regular_ed", 1],
  ["shout", "shouted", "regular_ed", 1],
  ["stay", "stayed", "regular_ed", 1],
  ["enjoy", "enjoyed", "regular_ed", 1],
  ["plant", "planted", "regular_ed", 1],
  ["water", "watered", "regular_ed", 1],
  ["check", "checked", "regular_ed", 1],
  ["learn", "learned", "regular_ed", 1],
  ["turn", "turned", "regular_ed", 1],
  ["count", "counted", "regular_ed", 1],
  ["follow", "followed", "regular_ed", 1],

  // --- Regular Silent -e (+d) (Tier 1-2) ---
  ["dance", "danced", "regular_e", 1],
  ["like", "liked", "regular_e", 1],
  ["love", "loved", "regular_e", 1],
  ["live", "lived", "regular_e", 1],
  ["bake", "baked", "regular_e", 1],
  ["smile", "smiled", "regular_e", 1],
  ["close", "closed", "regular_e", 1],
  ["use", "used", "regular_e", 1],
  ["hope", "hoped", "regular_e", 1],
  ["save", "saved", "regular_e", 1],
  ["wave", "waved", "regular_e", 1],
  ["move", "moved", "regular_e", 1],
  ["share", "shared", "regular_e", 1],
  ["care", "cared", "regular_e", 1],
  ["skate", "skated", "regular_e", 2],
  ["race", "raced", "regular_e", 2],
  ["arrive", "arrived", "regular_e", 2],
  ["invite", "invited", "regular_e", 2],
  ["decide", "decided", "regular_e", 2],
  ["chase", "chased", "regular_e", 2],
  ["taste", "tasted", "regular_e", 2],
  ["change", "changed", "regular_e", 2],
  ["prepare", "prepared", "regular_e", 2],
  ["celebrate", "celebrated", "regular_e", 2],

  // --- Regular -y -> -ied (Tier 2) ---
  ["carry", "carried", "regular_y", 2],
  ["study", "studied", "regular_y", 2],
  ["tidy", "tidied", "regular_y", 2],
  ["try", "tried", "regular_y", 2],
  ["cry", "cried", "regular_y", 2],
  ["fry", "fried", "regular_y", 2],
  ["dry", "dried", "regular_y", 2],
  ["hurry", "hurried", "regular_y", 2],
  ["worry", "worried", "regular_y", 2],
  ["copy", "copied", "regular_y", 2],
  ["reply", "replied", "regular_y", 2],
  ["marry", "married", "regular_y", 2],
  ["bury", "buried", "regular_y", 2],
  ["empty", "emptied", "regular_y", 2],

  // --- Regular Doubled Consonant + -ed (Tier 2) ---
  ["stop", "stopped", "regular_double", 2],
  ["clap", "clapped", "regular_double", 2],
  ["drop", "dropped", "regular_double", 2],
  ["hop", "hopped", "regular_double", 2],
  ["skip", "skipped", "regular_double", 2],
  ["shop", "shopped", "regular_double", 2],
  ["plan", "planned", "regular_double", 2],
  ["chat", "chatted", "regular_double", 2],
  ["hug", "hugged", "regular_double", 2],
  ["jog", "jogged", "regular_double", 2],
  ["nod", "nodded", "regular_double", 2],
  ["pat", "patted", "regular_double", 2],
  ["grab", "grabbed", "regular_double", 2],
  ["slip", "slipped", "regular_double", 2],
  ["step", "stepped", "regular_double", 2],
  ["wrap", "wrapped", "regular_double", 2],
  ["mop", "mopped", "regular_double", 2],
  ["tap", "tapped", "regular_double", 2],
  ["trip", "tripped", "regular_double", 2],
  ["rub", "rubbed", "regular_double", 2],

  // --- Core P.3/P.4 Irregular Verbs (Tier 2-3) ---
  ["go", "went", "irregular", 2, ["goed", "wented", "gone"]],
  ["buy", "bought", "irregular", 2, ["buyed", "brought", "baught"]],
  ["bring", "brought", "irregular", 3, ["bringed", "bought", "brang"]],
  ["catch", "caught", "irregular", 3, ["catched", "cought", "caugh"]],
  ["teach", "taught", "irregular", 3, ["teached", "tought", "taugh"]],
  ["write", "wrote", "irregular", 2, ["writed", "written", "wroted"]],
  ["drink", "drank", "irregular", 2, ["drinked", "drunk", "dronk"]],
  ["swim", "swam", "irregular", 2, ["swimmed", "swum", "swom"]],
  ["fly", "flew", "irregular", 2, ["flied", "flown", "flue"]],
  ["eat", "ate", "irregular", 2, ["eated", "eaten", "et"]],
  ["take", "took", "irregular", 2, ["taked", "taken", "tooked"]],
  ["give", "gave", "irregular", 2, ["gived", "given", "gaved"]],
  ["see", "saw", "irregular", 2, ["seed", "seen", "sawed"]],
  ["make", "made", "irregular", 2, ["maked", "maded", "maid"]],
  ["draw", "drew", "irregular", 2, ["drawed", "drawn", "drow"]],
  ["sing", "sang", "irregular", 2, ["singed", "sung", "song"]],
  ["think", "thought", "irregular", 3, ["thinked", "thank", "thaught"]],
  ["wear", "wore", "irregular", 3, ["weared", "worn", "ware"]],
  ["break", "broke", "irregular", 2, ["breaked", "broken", "braked"]],
  ["choose", "chose", "irregular", 3, ["choosed", "chosen", "chosed"]],
  ["speak", "spoke", "irregular", 3, ["speaked", "spoken", "spake"]],
  ["ride", "rode", "irregular", 2, ["rided", "ridden", "roded"]],
  ["sleep", "slept", "irregular", 2, ["sleeped", "slep", "slapt"]],
  ["keep", "kept", "irregular", 2, ["keeped", "kep", "kapped"]],
  ["feel", "felt", "irregular", 2, ["feeled", "fell", "fealt"]],
  ["leave", "left", "irregular", 3, ["leaved", "leaft", "lifted"]],
  ["meet", "met", "irregular", 2, ["meeted", "mett", "mate"]],
  ["find", "found", "irregular", 2, ["finded", "fount", "fined"]],
  ["win", "won", "irregular", 2, ["winned", "wan", "wone"]],
  ["begin", "began", "irregular", 3, ["beginned", "begun", "bagen"]],

  // --- Additional P.3/P.4 Irregulars (42 more -> 170 total) ---
  ["come", "came", "irregular", 2, ["comed", "camed", "comm"]],
  ["run", "ran", "irregular", 2, ["runned", "ren", "ron"]],
  ["sit", "sat", "irregular", 2, ["sitted", "set", "sate"]],
  ["stand", "stood", "irregular", 2, ["standed", "stode", "stoo"]],
  ["get", "got", "irregular", 2, ["getted", "gat", "gotten"]],
  ["have", "had", "irregular", 2, ["haved", "has", "hadd"]],
  ["do", "did", "irregular", 2, ["doed", "done", "dided"]],
  ["say", "said", "irregular", 2, ["sayed", "sed", "saided"]],
  ["tell", "told", "irregular", 2, ["telled", "tould", "tald"]],
  ["sell", "sold", "irregular", 2, ["selled", "sould", "sald"]],
  ["read", "read", "irregular", 3, ["readed", "red", "rode"]],
  ["send", "sent", "irregular", 2, ["sended", "sented", "sand"]],
  ["spend", "spent", "irregular", 3, ["spended", "spented", "spand"]],
  ["build", "built", "irregular", 3, ["builded", "builted", "bild"]],
  ["hold", "held", "irregular", 2, ["holded", "helt", "hald"]],
  ["hear", "heard", "irregular", 2, ["heared", "herd", "hared"]],
  ["know", "knew", "irregular", 2, ["knowed", "known", "knaw"]],
  ["grow", "grew", "irregular", 2, ["growed", "grown", "graw"]],
  ["throw", "threw", "irregular", 3, ["throwed", "thrown", "thraw"]],
  ["blow", "blew", "irregular", 3, ["blowed", "blown", "blaw"]],
  ["fall", "fell", "irregular", 2, ["falled", "fallen", "felt"]],
  ["drive", "drove", "irregular", 3, ["drived", "driven", "drave"]],
  ["wake", "woke", "irregular", 2, ["waked", "woken", "woked"]],
  ["forget", "forgot", "irregular", 3, ["forgetted", "forgotten", "forgat"]],
  ["forgive", "forgave", "irregular", 3, ["forgived", "forgiven", "forged"]],
  ["hide", "hid", "irregular", 2, ["hided", "hidden", "hode"]],
  ["bite", "bit", "irregular", 2, ["bited", "bitten", "bate"]],
  ["feed", "fed", "irregular", 2, ["feeded", "fede", "fade"]],
  ["lose", "lost", "irregular", 2, ["losed", "loosed", "losten"]],
  ["pay", "paid", "irregular", 2, ["payed", "pade", "paided"]],
  ["dig", "dug", "irregular", 2, ["digged", "dag", "dog"]],
  ["ring", "rang", "irregular", 2, ["ringed", "rung", "rong"]],
  ["sink", "sank", "irregular", 3, ["sinked", "sunk", "sonk"]],
  ["sweep", "swept", "irregular", 3, ["sweeped", "swep", "swapt"]],
  ["fight", "fought", "irregular", 3, ["fighted", "faught", "foughted"]],
  ["shine", "shone", "irregular", 3, ["shined", "shan", "shoned"]],
  ["shake", "shook", "irregular", 3, ["shaked", "shaken", "shooked"]],
  ["steal", "stole", "irregular", 3, ["stealed", "stolen", "staled"]],
  ["freeze", "froze", "irregular", 3, ["freezed", "frozen", "frosed"]],
  ["become", "became", "irregular", 3, ["becomed", "becamed", "becom"]],
  ["understand", "understood", "irregular", 3, ["understanded", "understode", "understoo"]],
  ["draw", "drew", "irregular", 2] // deduped below if repeated
];

// Deduplicate by base form while preserving order
const seenBase = new Set();
export const VERB_BANK = [];
for (const entry of RAW_VERBS) {
  const base = entry[0].toLowerCase().trim();
  const past = entry[1].toLowerCase().trim();
  if (seenBase.has(base)) continue;
  seenBase.add(base);
  VERB_BANK.push({
    id: base,
    base,
    past,
    category: entry[2],
    difficulty: entry[3],
    customDistractors: Array.isArray(entry[4]) ? entry[4] : null
  });
}

// Add 1 more unique irregular so count is strictly >= 165 even after dedupe
if (!seenBase.has("mean")) {
  VERB_BANK.push({
    id: "mean",
    base: "mean",
    past: "meant",
    category: "irregular",
    difficulty: 3,
    customDistractors: ["meaned", "mant", "meanted"]
  });
  seenBase.add("mean");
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

function buildPastDistractors(verb, rng = Math.random) {
  const pool = new Set();
  const add = (w) => {
    const clean = String(w || "").trim().toLowerCase();
    if (clean && clean !== verb.past) pool.add(clean);
  };

  if (verb.customDistractors) {
    verb.customDistractors.forEach(add);
  }

  const b = verb.base;
  if (verb.category === "regular_double") {
    add(b + "ed"); // missing double consonant: stoped
    add(b + b[b.length - 1] + "d"); // stoppd
    add(b + "t");
    add(b + "ied");
  } else if (verb.category === "regular_y") {
    add(b + "ed"); // carryed
    add(b.slice(0, -1) + "yd"); // carryd
    add(b.slice(0, -1) + "ed"); // carred
    add(b.slice(0, -1) + "id"); // carrid
  } else if (verb.category === "regular_e") {
    add(b + "ed"); // danceed
    add(b.slice(0, -1) + "ied"); // dancied
    add(b + "t");
    add(b.slice(0, -1) + "t");
  } else if (verb.category === "regular_ed") {
    add(b + "d");
    add(b + b[b.length - 1] + "ed");
    add(b + "t");
    add(b + "ied");
  } else {
    add(b + "ed");
    add(b + "d");
    add(verb.past + "ed");
    if (verb.past.length > 3) {
      add(verb.past.slice(0, -1) + "e");
    }
  }

  // Fallback from other verbs in bank if fewer than 3
  let safety = 0;
  while (pool.size < 3 && safety < 40) {
    const other = VERB_BANK[Math.floor(rng() * VERB_BANK.length)];
    add(other.past);
    safety += 1;
  }

  return shuffleInPlace([...pool], rng).slice(0, 3);
}

function buildBaseDistractors(verb, rng = Math.random) {
  const pool = new Set();
  const add = (w) => {
    const clean = String(w || "").trim().toLowerCase();
    if (clean && clean !== verb.base) pool.add(clean);
  };

  const b = verb.base;
  const p = verb.past;
  if (verb.category === "regular_double") {
    add(b + b[b.length - 1]); // stopp
    add(b + "e"); // stope
    add(p.slice(0, -1)); // stoppe
  } else if (verb.category === "regular_y") {
    add(b.slice(0, -1) + "ie"); // carrie
    add(b.slice(0, -1) + "i"); // carri
    add(b + "e");
  } else if (verb.category === "regular_e") {
    add(b.slice(0, -1)); // danc
    add(b + "s");
    add(p);
  } else if (verb.category === "regular_ed") {
    add(b + "e");
    add(b + "s");
    add(b + "ing");
  } else {
    add(p);
    add(b + "e");
    if (b.endsWith("e")) add(b.slice(0, -1));
    if (p.endsWith("t")) add(p.slice(0, -1) + "d");
  }

  // Add real verbs from same category for authentic challenge
  const sameCat = VERB_BANK.filter((v) => v.category === verb.category && v.base !== verb.base);
  shuffleInPlace(sameCat, rng);
  for (const v of sameCat.slice(0, 2)) {
    add(v.base);
  }

  let safety = 0;
  while (pool.size < 3 && safety < 40) {
    const other = VERB_BANK[Math.floor(rng() * VERB_BANK.length)];
    add(other.base);
    safety += 1;
  }

  return shuffleInPlace([...pool], rng).slice(0, 3);
}

export function buildQuestion(verb, { direction = "forward", inputType = "mc", rng = Math.random } = {}) {
  const isForward = direction !== "reverse";
  const promptWord = isForward ? verb.base : verb.past;
  const targetWord = isForward ? verb.past : verb.base;
  const badgeText = isForward ? "BASE -> PAST" : "PAST -> BASE";
  const promptLabel = isForward ? "Give the Simple Past form" : "Give the Base form";
  const correctionText = isForward
    ? `${verb.past} \u2014 past tense of ${verb.base}`
    : `${verb.base} \u2014 base form of ${verb.past}`;

  let options = null;
  if (inputType === "mc") {
    const distractors = isForward ? buildPastDistractors(verb, rng) : buildBaseDistractors(verb, rng);
    options = shuffleInPlace([targetWord, ...distractors], rng);
  }

  return {
    verbId: verb.id,
    base: verb.base,
    past: verb.past,
    category: verb.category,
    difficulty: verb.difficulty,
    direction: isForward ? "forward" : "reverse",
    inputType,
    badgeText,
    promptLabel,
    promptWord,
    targetWord,
    correctionText,
    options
  };
}

export function pickNextVerb({ minDifficulty = 1, maxDifficulty = 3, recentIds = [], rng = Math.random } = {}) {
  const recentSet = new Set(recentIds.slice(-14));
  let candidates = VERB_BANK.filter(
    (v) => v.difficulty >= minDifficulty && v.difficulty <= maxDifficulty && !recentSet.has(v.id)
  );
  if (candidates.length === 0) {
    candidates = VERB_BANK.filter((v) => v.difficulty >= minDifficulty && v.difficulty <= maxDifficulty);
  }
  if (candidates.length === 0) {
    candidates = VERB_BANK;
  }
  return candidates[Math.floor(rng() * candidates.length)];
}

export function checkAnswer(question, rawAnswer) {
  const clean = String(rawAnswer || "").trim().toLowerCase();
  const target = String(question?.targetWord || "").trim().toLowerCase();
  return clean.length > 0 && clean === target;
}

export function speakVerbWord(word) {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) return false;
  const clean = String(word || "").trim();
  if (!clean) return false;
  try {
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(clean);
    utter.lang = "en-GB";
    utter.rate = 0.92;
    utter.pitch = 1.0;
    const voices = window.speechSynthesis.getVoices ? window.speechSynthesis.getVoices() : [];
    const preferred =
      voices.find((v) => /en[-_](GB|AU|US)/i.test(v.lang) && /Daniel|Samantha|Karen|Serena|Google UK/i.test(v.name)) ||
      voices.find((v) => /^en/i.test(v.lang));
    if (preferred) utter.voice = preferred;
    window.speechSynthesis.speak(utter);
    return true;
  } catch {
    return false;
  }
}
