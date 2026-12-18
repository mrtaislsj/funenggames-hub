// Shared Trilingual Profanity, Kind-Language & Emoji Filter (English, Cantonese, Chinese)
// Enforced identically on client UI and Cloudflare Worker (zero D1 tables required).
// Strictly ZERO Unicode emojis and ZERO SVG elements anywhere in this file.

export const KIND_LANGUAGE_WARNING =
  "Please use kind, classroom-appropriate words in English, Cantonese, or Chinese.";

export const PENALTY_ERROR_MESSAGE =
  "You tried to post bad things.\nPenalty: a 50-coin fine.";

// Comprehensive Unicode emoji & dingbat detector (used for UI asset zero-emoji audits; no literal emojis in source)
export const EMOJI_REGEX =
  /\p{Extended_Pictographic}|[\u{1F1E6}-\u{1F1FF}\u{2600}-\u{27BF}]/u;

// Explicitly vulgar / inappropriate emojis blocked in student text (benign emojis like lollipop/smiley/star are allowed)
export const VULGAR_EMOJI_REGEX =
  /[\u{1F595}\u{1F92C}\u{1F51E}\u{1F4A9}]/u;

const ZERO_WIDTH_REGEX = /[\u200B-\u200F\u2028-\u202F\u2060\uFE00-\uFE0F\uFEFF]/g;

// Primary 3-4 Safe-Word Allowlist (prevents Scunthorpe false positives on school vocabulary)
export const PRIMARY_SAFE_ALLOWLIST = Object.freeze([
  "class",
  "classes",
  "classroom",
  "classrooms",
  "classmate",
  "classmates",
  "classic",
  "classical",
  "glass",
  "glasses",
  "sunglasses",
  "grass",
  "grassy",
  "grassland",
  "grasshopper",
  "pass",
  "passed",
  "passes",
  "passing",
  "passage",
  "passenger",
  "passengers",
  "passport",
  "password",
  "compass",
  "bypass",
  "hello",
  "hellos",
  "shell",
  "shells",
  "seashell",
  "seashells",
  "shellfish",
  "eggshell",
  "grape",
  "grapes",
  "grapefruit",
  "cockroach",
  "cockroaches",
  "cockatoo",
  "cockpit",
  "shuttlecock",
  "peacock",
  "peacocks",
  "pencil",
  "pencils",
  "button",
  "buttons",
  "buttoned",
  "butter",
  "buttered",
  "buttery",
  "butterfly",
  "butterflies",
  "saturday",
  "saturdays",
  "title",
  "titles",
  "titled",
  "subtitle",
  "subtitles",
  "assess",
  "assessed",
  "assesses",
  "assessing",
  "assessment",
  "assessments",
  "assist",
  "assistant",
  "assign",
  "assigned",
  "assignment",
  "assignments",
  "assume",
  "assure",
  "assemble",
  "assembly",
  "massive",
  "passive",
  "compassion",
  "passion",
  "fashion",
  "cushion",
  "lesson",
  "lessons",
  "lunch",
  "lunches",
  "lunchbox",
  "lunchtime",
  "lunar",
  "lung",
  "lungs",
  "volunteer",
  "cucumber",
  "document",
  "accumulate",
  "circumstance",
  "analysis",
  "canal",
  "country",
  "countries",
  "countryside",
  "count",
  "counter",
  "counted",
  "counting",
  "account",
  "discount",
  "mountain",
  "fountain",
  "county",
  "chicken",
  "chickens",
  "kitchen",
  "watch",
  "match",
  "catch",
  "patch",
  "scratch",
  "switch",
  "stitch",
  "pitch",
  "drape",
  "scrape",
  "skyscraper",
  "landscape",
  "escape",
  "escaped",
  "chair",
  "hair",
  "pair",
  "fair",
  "stair",
  "repair",
  "hail",
  "chain",
  "train",
  "rain",
  "main",
  "brain",
  "grain",
  "paint",
  "gauge",
  "snigger",
  "sniggers",
  "sniggered",
  "sniggering"
]);

const SAFE_WORD_SET = new Set(PRIMARY_SAFE_ALLOWLIST);

// English profanity, vulgar slang, sexual/violent terms & severe bullying insults
// Exact word-boundary matches (checked before & after leetspeak + repeat collapsing)
const ENGLISH_EXACT_BLOCK_WORDS = [
  "fuck",
  "fucks",
  "fucked",
  "fucker",
  "fuckers",
  "fucking",
  "motherfucker",
  "motherfucking",
  "fack",
  "fck",
  "fuk",
  "fuq",
  "fvck",
  "phuck",
  "wtf",
  "stfu",
  "lmfao",
  "shit",
  "shits",
  "shitty",
  "shitting",
  "bullshit",
  "horseshit",
  "dipshit",
  "bitch",
  "bitches",
  "bitching",
  "bitchy",
  "sonofabitch",
  "ass",
  "asses",
  "asshole",
  "assholes",
  "arse",
  "arsehole",
  "jackass",
  "dumbass",
  "badass",
  "fatass",
  "smartass",
  "bastard",
  "bastards",
  "damn",
  "dammit",
  "goddamn",
  "hell",
  "cunt",
  "cunts",
  "dick",
  "dicks",
  "dickhead",
  "cock",
  "cocks",
  "cocksucker",
  "pussy",
  "pussies",
  "penis",
  "vagina",
  "boob",
  "boobs",
  "tits",
  "titties",
  "tit",
  "slut",
  "sluts",
  "slutty",
  "whore",
  "whores",
  "skank",
  "cum",
  "cumming",
  "jizz",
  "wank",
  "wanker",
  "twat",
  "prick",
  "bollocks",
  "bugger",
  "piss",
  "pissed",
  "pissing",
  "turd",
  "fart",
  "poop",
  "porn",
  "porno",
  "pornography",
  "hentai",
  "nsfw",
  "nude",
  "nudes",
  "naked",
  "sexy",
  "sex",
  "rape",
  "raped",
  "rapist",
  "molest",
  "nigger",
  "niggers",
  "nigga",
  "niggas",
  "chink",
  "gook",
  "spic",
  "kike",
  "fag",
  "fags",
  "faggot",
  "faggots",
  "dyke",
  "tranny",
  "retard",
  "retards",
  "retarded",
  "moron",
  "idiot",
  "idiots",
  "stupid",
  "dumb",
  "loser",
  "losers",
  "kill yourself",
  "kys",
  "go die",
  "suicide",
  "murder"
];

// High-confidence substring stems checked on separator-collapsed tokens (after safe-word masking)
const ENGLISH_STRONG_SUBSTRINGS = [
  "fuck",
  "motherfuck",
  "bullshit",
  "asshole",
  "bitch",
  "cunt",
  "dickhead",
  "cocksuck",
  "nigger",
  "nigga",
  "faggot",
  "whore",
  "porn",
  "hentai"
];

// Cantonese Romanization / Jyutping & HK alphanumeric shorthand (strict boundary checks)
const CANTONESE_ROMAN_EXACT = [
  "diu",
  "diulei",
  "diunei",
  "dllm",
  "dlgh",
  "dklm",
  "dnlm",
  "on9",
  "on99",
  "on79",
  "pokgai",
  "pukgai",
  "pokguy",
  "pk",
  "hamkachan",
  "hamgachan",
  "hamjachan",
  "9up",
  "7head"
];

// Mandarin / Chinese Romanized shorthand (strict boundary checks)
const CHINESE_ROMAN_EXACT = [
  "nmsl",
  "cnm",
  "tmd",
  "mlgb",
  "wcnm",
  "caonima",
  "tamade",
  "shabi"
];

// Cantonese Traditional Chinese profanity, vulgar slang, severe insults & common student homophones
// (Written with Unicode escapes or clean literals; zero emojis)
const CANTONESE_CJK_TERMS = [
  "屌",
  "撚",
  "柒",
  "鳩",
  "閪",
  "仆街",
  "撲街",
  "扑街",
  "含撚",
  "含柒",
  "含家剷",
  "含家鏟",
  "食屎",
  "死全家",
  "冚家剷",
  "冚家鏟",
  "冚家富貴",
  "冚家",
  "咸家剷",
  "咸家鏟",
  "全家剷",
  "全家死",
  "痴線",
  "癡線",
  "痴孖筋",
  "發神經",
  "白痴",
  "白癡",
  "蠢豬",
  "死開",
  "死蠢",
  "死肥",
  "死八婆",
  "八婆",
  "臭八婆",
  "死佬",
  "廢柴",
  "廢物",
  "垃圾人",
  "你老母",
  "你老味",
  "頂你個肺",
  "挑那星",
  "妖那星",
  "臭閪",
  "傻閪",
  "笨柒",
  "懵撚",
  "戇鳩",
  "戆鳩",
  "戇居",
  "傻鳩",
  "吹簫",
  // Common student homophone evasions in HK schools
  "叼你",
  "吊你",
  "小你老母",
  "燃樣",
  "撚樣",
  "柒頭",
  "漆頭",
  "鳩噏",
  "九噏"
];

// Mixed CJK + alphanumeric Cantonese/Mandarin slang (checked against separator-stripped text;
// pure Latin/numeric slang like on9/9up are checked on word boundaries via CANTONESE_ROMAN_EXACT)
const MIXED_CJK_ALNUM_TERMS = [
  "7頭",
  "7头",
  "傻b",
  "煞b",
  "二b",
  "牛b",
  "装b",
  "裝b",
  "媽b",
  "妈b",
  "你媽b",
  "你妈b",
  "撚9"
];

// Context-sensitive CJK patterns that avoid false positives on everyday phrases
// (e.g. 媽媽的/爸媽的, 老母雞, 明白目前, 硬膠尺, good 你)
const CONTEXTUAL_CJK_PATTERNS = [
  /(?:^|[^媽妈爸姨姑大老後后奶乾干阿繼继])[媽妈]的/u,
  /老母(?![雞鸡豬猪鴨鸭鵝鹅狗貓猫牛羊馬马虎獅狮熊鹿兔])/u,
  /(?:^|[^明])白目(?!前)/u,
  /硬膠(?![尺盒袋板管瓶杯蓋盖子品物])/u
];

// Mandarin / Written Chinese profanity & abusive phrases (Traditional & Simplified)
const CHINESE_CJK_TERMS = [
  "他媽的",
  "他妈的",
  "你媽的",
  "你妈的",
  "操你",
  "肏你",
  "肏",
  "幹你娘",
  "干你娘",
  "靠北",
  "靠腰",
  "草泥馬",
  "草泥马",
  "傻逼",
  "傻屄",
  "煞筆",
  "煞笔",
  "沙比",
  "傻比",
  "尼瑪",
  "尼玛",
  "你媽死了",
  "你妈死了",
  "滾蛋",
  "滚蛋",
  "滾開",
  "滚开",
  "去死",
  "找死",
  "王八蛋",
  "混蛋",
  "混帳",
  "混账",
  "神經病",
  "神经病",
  "腦殘",
  "脑残",
  "智障",
  "弱智",
  "變態",
  "变态",
  "賤人",
  "贱人",
  "婊子",
  "臭婊"
];

const ALL_EXACT_LATIN_SET = new Set([
  ...ENGLISH_EXACT_BLOCK_WORDS.filter((w) => !w.includes(" ")),
  ...CANTONESE_ROMAN_EXACT,
  ...CHINESE_ROMAN_EXACT
]);

const MULTI_WORD_ENGLISH_PHRASES = ENGLISH_EXACT_BLOCK_WORDS.filter((w) => w.includes(" "));

const ALL_CJK_TERMS = [...CANTONESE_CJK_TERMS, ...CHINESE_CJK_TERMS];

function applyLeetspeak(str) {
  return str
    .replace(/@/g, "a")
    .replace(/0/g, "o")
    .replace(/[1!]/g, "i")
    .replace(/3/g, "e")
    .replace(/\$/g, "s")
    .replace(/7/g, "t");
}

// Collapses 3+ repeated characters down to 1 ("fuuuuck" -> "fuck", "shiiiit" -> "shit")
// and also produces a max-2 variant ("assss" -> "ass", "helll" -> "hell")
function collapseRepeatsToOne(str) {
  return str.replace(/([a-z0-9])\1{2,}/gi, "$1");
}

function collapseRepeatsToTwo(str) {
  return str.replace(/([a-z0-9])\1{2,}/gi, "$1$1");
}

// Masks whole allowlisted primary-school words and safe contractions (e.g. "he'll") before anti-evasion collapsing
function maskSafeWords(text) {
  const withoutContractions = text.replace(
    /\b(?:he|she|we|they|you|i|it|that|who|there)['\u2019]ll\b/gi,
    " "
  );
  return withoutContractions.replace(/\b[a-z]+\b/gi, (word) => {
    const lower = word.toLowerCase();
    if (SAFE_WORD_SET.has(lower)) {
      return " ";
    }
    return lower;
  });
}

// Collapses spaced or punctuated single-character evasions like "d.i.u", "f u c k", "s-h-i-t", "d l l m"
function collapseSpacedLetters(str) {
  // First join dotted/dashed/starred intra-word letters: "d.i.u" -> "diu", "f*u*c*k" -> "fuck", "p-k" -> "pk"
  let out = str.replace(/([a-z0-9])(?:[._\-*+|/\\~`'"]+([a-z0-9]))+/gi, (match) =>
    match.replace(/[._\-*+|/\\~`'"]+/g, "")
  );
  // Next join whitespace-separated single characters: "f u c k" -> "fuck", "o n 9" -> "on9"
  out = out.replace(
    /(^|\s)([a-z0-9](?:\s+[a-z0-9])+)(?=$|\s|[^a-z0-9])/gi,
    (_match, lead, group) => lead + group.replace(/\s+/g, "")
  );
  return out;
}

export function containsUnicodeEmoji(text) {
  if (typeof text !== "string" || text.length === 0) return false;
  return EMOJI_REGEX.test(text);
}

export function containsVulgarEmoji(text) {
  if (typeof text !== "string" || text.length === 0) return false;
  return VULGAR_EMOJI_REGEX.test(text);
}

function checkTokenAgainstBlocklist(token) {
  if (!token || SAFE_WORD_SET.has(token)) return false;
  if (ALL_EXACT_LATIN_SET.has(token)) return true;

  const c1 = collapseRepeatsToOne(token);
  if (!SAFE_WORD_SET.has(c1) && ALL_EXACT_LATIN_SET.has(c1)) return true;

  const c2 = collapseRepeatsToTwo(token);
  if (!SAFE_WORD_SET.has(c2) && ALL_EXACT_LATIN_SET.has(c2)) return true;

  for (const stem of ENGLISH_STRONG_SUBSTRINGS) {
    if (token.includes(stem) || c1.includes(stem) || c2.includes(stem)) {
      return true;
    }
  }
  return false;
}

export function containsTrilingualProfanity(rawText) {
  if (typeof rawText !== "string" || rawText.trim().length === 0) return false;

  // Step 1: NFKC normalize (converts full-width letters/digits) and strip zero-width chars
  const base = rawText.normalize("NFKC").replace(ZERO_WIDTH_REGEX, "");
  const lower = base.toLowerCase();

  // Step 2: Check CJK & mixed CJK+alphanumeric terms after stripping all separators/spaces/punctuation
  const compactAll = lower.replace(/[\s\p{P}\p{S}_]+/gu, "");
  for (const term of ALL_CJK_TERMS) {
    if (compactAll.includes(term)) {
      return true;
    }
  }
  for (const mixed of MIXED_CJK_ALNUM_TERMS) {
    if (compactAll.includes(mixed)) {
      return true;
    }
  }
  for (const pattern of CONTEXTUAL_CJK_PATTERNS) {
    if (pattern.test(compactAll)) {
      return true;
    }
  }
  // Standalone "d你" / "d 你" evasion (boundary before "d" avoids matching "good 你", "and 你", "read 你")
  if (/(?:^|[^a-z0-9])d[\s._\-*]*你/i.test(lower)) {
    return true;
  }

  // Step 3: Mask Primary School Safe-Word Allowlist on word boundaries before Latin checks
  const masked = maskSafeWords(lower);

  // Check multi-word phrases ("kill yourself", "go die")
  const normalizedSpaces = masked.replace(/\s+/g, " ").trim();
  for (const phrase of MULTI_WORD_ENGLISH_PHRASES) {
    if (normalizedSpaces.includes(phrase)) {
      return true;
    }
  }

  // Step 4: Check raw tokens + collapsed spaced/dotted tokens (pre-leetspeak so "on9", "9up", "7head" stay intact)
  const collapsedPreLeet = collapseSpacedLetters(masked);
  const preLeetTokens = collapsedPreLeet.split(/[^a-z0-9]+/).filter(Boolean);
  for (const tok of preLeetTokens) {
    if (checkTokenAgainstBlocklist(tok)) {
      return true;
    }
  }

  // Step 5: Apply leetspeak normalization ("f@ck", "sh1t", "s h 1 t", "d.1.u", "b!tch", "a$$", "p0kgai")
  // Only convert "!" to "i" when intra-word or between single spaced letters (so trailing punctuation like "Ha!" stays safe).
  const symbolNormalized = masked
    .replace(/@/g, "a")
    .replace(/\$/g, "s")
    .replace(/([a-z0-9._\-*+|/\\])!(?=[a-z0-9._\-*+|/\\])/gi, "$1i")
    .replace(/((?:^|\s)[a-z0-9]\s+)!(?=\s+[a-z0-9](?=$|\s|[^a-z0-9]))/gi, "$1i");
  const symbolLeet = collapseSpacedLetters(symbolNormalized);
  const leetCandidate = collapseSpacedLetters(
    symbolLeet.replace(/[a-z0-9]+/gi, (chunk) => {
      if (!/[a-z]/i.test(chunk)) return chunk;
      return applyLeetspeak(chunk);
    })
  );
  const leetTokens = leetCandidate.split(/[^a-z0-9]+/).filter(Boolean);
  for (const tok of leetTokens) {
    if (checkTokenAgainstBlocklist(tok)) {
      return true;
    }
  }

  return false;
}

/**
 * Primary trilingual content & emoji validator.
 * Never echoes the matched word back to callers.
 */
export function checkPadletContent(text, { checkEmoji = true } = {}) {
  const str = typeof text === "string" ? text : "";
  if (checkEmoji && containsVulgarEmoji(str)) {
    return {
      ok: false,
      blocked: true,
      reason: "emoji",
      warning: KIND_LANGUAGE_WARNING
    };
  }
  if (containsTrilingualProfanity(str)) {
    return {
      ok: false,
      blocked: true,
      reason: "profanity",
      warning: KIND_LANGUAGE_WARNING
    };
  }
  return {
    ok: true,
    blocked: false,
    reason: null,
    warning: ""
  };
}
