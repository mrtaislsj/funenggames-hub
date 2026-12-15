// Backend D1 & Kid-Safe Classroom Service for Class Pinboard (Padlet-style Collaborative Wall)
// Strictly ZERO Unicode emojis and ZERO SVG elements anywhere in this module.

import { DEFAULT_NOTE_STYLE, NOTE_STYLE_BY_ID } from "./catalog.js";
import { ensureHubTables, getUserOwnedIds, getUserProfile } from "./db.js";
import { depositExactClassBonds } from "./warfare.js";
import {
  checkPadletContent,
  KIND_LANGUAGE_WARNING,
  PENALTY_ERROR_MESSAGE
} from "../public/padlet/padlet-profanity.js";

export const PADLET_CLASSES = Object.freeze(["3A", "3B", "3C", "3D", "4A", "4B", "4C"]);
export const PADLET_ADMIN_CLASSES = Object.freeze(["3A", "3B", "3C", "3D", "4A", "4B", "4C", "4D"]);

export const PINBOARD_STATIC_THEMES = Object.freeze([
  "cork_studio",
  "chalkboard_classic",
  "linen_gallery",
  "pastel_grid",
  "blueprint_draft",
  "terracotta_plaster",
  "pegboard_workshop"
]);

export const PINBOARD_ANIMATED_THEMES = Object.freeze([
  "anim_starlight",
  "anim_sakura",
  "anim_rainy_cafe",
  "anim_synthwave",
  "anim_coral_reef",
  "anim_lantern_sky",
  "anim_aurora_night"
]);

export const PINBOARD_THEMES = Object.freeze([
  ...PINBOARD_STATIC_THEMES,
  ...PINBOARD_ANIMATED_THEMES
]);

const LEGACY_THEME_MAP = Object.freeze({
  corkboard: "cork_studio",
  chalkboard: "chalkboard_classic",
  ocean: "anim_coral_reef",
  arcade: "anim_synthwave"
});

export const PADLET_THEMES = Object.freeze([
  ...PINBOARD_THEMES,
  "corkboard",
  "chalkboard",
  "ocean",
  "arcade"
]);

export function normalizePinboardTheme(rawTheme, fallback = "cork_studio") {
  const key = String(rawTheme || "").trim().toLowerCase();
  if (LEGACY_THEME_MAP[key]) return LEGACY_THEME_MAP[key];
  if (PINBOARD_THEMES.includes(key)) return key;
  return fallback;
}

export const PINBOARD_NOTE_FORMATS = Object.freeze([
  "classic_sticky",
  "ruled_index",
  "polaroid_frame",
  "torn_notebook",
  "kraft_tag",
  "chalk_slate",
  "blueprint_spec",
  "speech_bubble",
  "holo_vip",
  "neon_acrylic",
  "ribbon_banner",
  "botanical_leaf"
]);

export const PINBOARD_FASTENERS = Object.freeze([
  "pin_ruby",
  "pin_brass",
  "pin_emerald",
  "pin_cobalt",
  "tape_striped",
  "tape_dots",
  "tape_kraft",
  "paperclip"
]);

export const PINBOARD_REACTION_TYPES = Object.freeze([
  "star",
  "applause",
  "lightbulb",
  "heart"
]);

export function formatPinboardAuthorTag({ displayName, classNumber, role, authorClass } = {}) {
  const name = String(displayName || "").trim() || "Student";
  const r = String(role || "").trim().toLowerCase();
  const c = String(authorClass || "").trim().toLowerCase();
  if (r === "admin" || r === "teacher" || c === "staff") {
    return `${name} \u00b7 Staff`;
  }
  const num = Number(classNumber);
  if (Number.isInteger(num) && num > 0) {
    return `${name} \u00b7 ${num}`;
  }
  return name;
}

export const PADLET_LAYOUTS = Object.freeze(["wall", "split_2", "columns", "comic_4"]);
export const PADLET_STATUSES = Object.freeze(["open", "locked", "saved"]);

export const GUIDED_PRAISE_CHIPS = Object.freeze([
  "Good sentence!",
  "Nice picture!",
  "Great idea!",
  "Well written!"
]);
const GUIDED_PRAISE_SET = new Set(GUIDED_PRAISE_CHIPS);

export const PADLET_CARD_COLORS = Object.freeze([
  "#fff9c4",
  "#fce7f3",
  "#e0f2fe",
  "#dcfce7",
  "#ede9fe",
  "#ffedd5"
]);

export const TIRED_WORDS = Object.freeze([
  "good",
  "nice",
  "happy",
  "sad",
  "big",
  "small",
  "fun",
  "bad",
  "very"
]);

export const RICH_WORDS = Object.freeze([
  "exciting",
  "delicious",
  "crowded",
  "cheerful",
  "enormous",
  "fascinating",
  "exhausted",
  "wonderful",
  "fantastic",
  "brilliant",
  "terrific",
  "delighted",
  "miserable",
  "gigantic",
  "tiny",
  "ancient",
  "peaceful",
  "colourful",
  "colorful",
  "generous",
  "courageous",
  "spectacular",
  "magnificent",
  "thrilled",
  "furious",
  "freezing",
  "boiling",
  "spotless",
  "hilarious",
  "grateful"
]);

// Extra visual / image-search kid-safety blocklist terms
const IMAGE_SAFETY_BLOCK_TERMS = [
  "blood",
  "gore",
  "corpse",
  "dead body",
  "weapon",
  "gun",
  "rifle",
  "pistol",
  "knife",
  "bomb",
  "terrorist",
  "horror",
  "scary ghost",
  "zombie",
  "bikini",
  "lingerie",
  "swimsuit",
  "underwear",
  "kissing",
  "dating",
  "alcohol",
  "beer",
  "vodka",
  "whiskey",
  "cigarette",
  "vape",
  "smoking",
  "drug",
  "cocaine",
  "heroin",
  "weed",
  "marijuana",
  "gambling",
  "casino"
];

const PADLET_PENALTY_FINE = 50;
const VOCAB_STAR_REWARD = 5;
const WORD_WIZARD_REWARD = 5;
const GOLDEN_PIN_REWARD = 15;
const MINIGAME_REWARD = 10;

const _padletReadyByDb = new WeakMap();

function isStaffUser(user) {
  const r = String(user?.role || "").toLowerCase();
  const c = String(user?.class || "").trim().toLowerCase();
  return r === "admin" || r === "teacher" || c === "staff";
}

function normalizeClassName(cls, fallback = "4A") {
  const upper = String(cls || "").trim().toUpperCase();
  return PADLET_ADMIN_CLASSES.includes(upper) ? upper : fallback;
}

function clampInt(val, min, max, fallback) {
  const n = Number(val);
  if (!Number.isFinite(n)) return fallback;
  return Math.max(min, Math.min(max, Math.round(n)));
}

function safeParseJsonArray(raw, fallback = []) {
  if (Array.isArray(raw)) {
    return raw.map((x) => String(x || "").trim()).filter(Boolean);
  }
  if (typeof raw !== "string" || !raw.trim()) return fallback;
  try {
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      return parsed.map((x) => String(x || "").trim()).filter(Boolean);
    }
  } catch {
    // ignore invalid json
  }
  return fallback;
}

function safeParseJsonObject(raw, fallback = {}) {
  if (raw && typeof raw === "object" && !Array.isArray(raw)) return raw;
  if (typeof raw !== "string" || !raw.trim()) return fallback;
  try {
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) return parsed;
  } catch {
    // ignore
  }
  return fallback;
}

function sanitizeStringList(input, maxItems = 16, maxLen = 64) {
  const list = Array.isArray(input)
    ? input
    : typeof input === "string"
      ? input.split(/[\n,]+/)
      : [];
  const seen = new Set();
  const out = [];
  for (const raw of list) {
    const clean = String(raw || "").trim().slice(0, maxLen);
    if (!clean) continue;
    const key = clean.toLowerCase();
    if (seen.has(key)) continue;
    const check = checkPadletContent(clean, { checkEmoji: true });
    if (!check.ok) continue;
    seen.add(key);
    out.push(clean);
    if (out.length >= maxItems) break;
  }
  return out;
}

function defaultColumnsForLayout(layoutType, existingCols = []) {
  const cols = sanitizeStringList(existingCols, 6, 48);
  if (layoutType === "split_2") {
    return cols.length >= 2 ? cols.slice(0, 2) : ["50 Years Ago", "Today"];
  }
  if (layoutType === "columns") {
    return cols.length >= 2 ? cols.slice(0, 4) : ["What", "Where", "When", "Why"];
  }
  if (layoutType === "comic_4") {
    return cols.length === 4 ? cols : ["Beginning", "Next", "Problem", "Ending"];
  }
  return cols;
}

function sanitizeImageUrl(urlStr) {
  const raw = typeof urlStr === "string" ? urlStr.trim() : "";
  if (!raw) return "";
  if (/^data:image\/(?:jpeg|jpg|png|webp);base64,[A-Za-z0-9+/=]+$/i.test(raw)) {
    if (raw.length > 180000) return "";
    return raw;
  }
  if (raw.length > 1024) return "";
  try {
    const parsed = new URL(raw);
    if (parsed.protocol !== "https:") return "";
    if (/\.svg(?:$|\?)/i.test(parsed.pathname)) return "";
    return parsed.toString();
  } catch {
    return "";
  }
}

function escapeRegex(str) {
  return str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

export function analyzePostVocabulary(bodyText, vocabList = []) {
  const text = String(bodyText || "");
  const lower = text.toLowerCase();

  const matchedVocab = [];
  for (const rawWord of vocabList) {
    const w = String(rawWord || "").trim();
    if (!w) continue;
    const wl = w.toLowerCase();
    const isAsciiWord = /^[a-z0-9\s'-]+$/i.test(wl);
    const hit = isAsciiWord
      ? new RegExp(`\\b${escapeRegex(wl)}(?:s|es|ed|ing|d)?\\b`, "i").test(text)
      : lower.includes(wl);
    if (hit) {
      matchedVocab.push(w);
    }
  }

  const tokens = lower.match(/\b[a-z]{2,}\b/g) || [];
  const tokenSet = new Set(tokens);

  const tiredWordsFound = TIRED_WORDS.filter((w) => tokenSet.has(w));
  const matchedRichWords = RICH_WORDS.filter(
    (w) => tokenSet.has(w) || new RegExp(`\\b${escapeRegex(w)}(?:ly|s|ed)?\\b`, "i").test(lower)
  );

  return {
    vocabMatched: matchedVocab.length > 0 ? 1 : 0,
    matchedVocab,
    wordWizard: matchedRichWords.length > 0 ? 1 : 0,
    matchedRichWords,
    tiredWordsFound
  };
}

export async function ensurePadletReady(db) {
  if (_padletReadyByDb.get(db) === true) return;
  await _runEnsurePadletReady(db);
  _padletReadyByDb.set(db, true);
}

async function _runEnsurePadletReady(db) {
  await ensureHubTables(db);

  const check = await db
    .prepare(
      "SELECT COUNT(*) AS cnt FROM sqlite_master WHERE type = 'table' AND name IN ('padlet_boards', 'padlet_posts', 'padlet_likes', 'padlet_comments', 'padlet_templates', 'pinboard_sessions', 'padlet_reactions')"
    )
    .first();

  if ((check?.cnt ?? 0) < 7) {
    await db.batch([
      db.prepare(`
        CREATE TABLE IF NOT EXISTS padlet_boards (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          class_name TEXT NOT NULL,
          title TEXT NOT NULL,
          prompt_text TEXT NOT NULL DEFAULT '',
          theme_id TEXT NOT NULL DEFAULT 'cork_studio',
          layout_type TEXT NOT NULL DEFAULT 'wall',
          columns_json TEXT NOT NULL DEFAULT '[]',
          starters_json TEXT NOT NULL DEFAULT '[]',
          vocab_json TEXT NOT NULL DEFAULT '[]',
          mystery_reveal INTEGER NOT NULL DEFAULT 0,
          max_posts_per_student INTEGER NOT NULL DEFAULT 0,
          status TEXT NOT NULL DEFAULT 'open',
          require_post_approval INTEGER NOT NULL DEFAULT 1,
          allow_likes INTEGER NOT NULL DEFAULT 1,
          allow_comments INTEGER NOT NULL DEFAULT 1,
          require_comment_approval INTEGER NOT NULL DEFAULT 1,
          reward_coins INTEGER NOT NULL DEFAULT 10,
          comic_rows INTEGER NOT NULL DEFAULT 1,
          spotlight_post_id INTEGER NOT NULL DEFAULT 0,
          created_by TEXT NOT NULL,
          created_ms INTEGER NOT NULL,
          updated_ms INTEGER NOT NULL
        )
      `),
      db.prepare(`
        CREATE TABLE IF NOT EXISTS padlet_posts (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          board_id INTEGER NOT NULL,
          comic_row INTEGER NOT NULL DEFAULT 0,
          column_index INTEGER NOT NULL DEFAULT 0,
          author_login_id TEXT NOT NULL,
          author_display_name TEXT NOT NULL,
          author_class TEXT NOT NULL,
          author_pet TEXT NOT NULL DEFAULT '',
          author_note_style TEXT NOT NULL DEFAULT 'pastel',
          note_format TEXT NOT NULL DEFAULT 'classic_sticky',
          fastener_type TEXT NOT NULL DEFAULT 'pin_ruby',
          card_color TEXT NOT NULL DEFAULT '#fff9c4',
          body_text TEXT NOT NULL,
          image_url TEXT NOT NULL DEFAULT '',
          image_thumb_url TEXT NOT NULL DEFAULT '',
          pos_x REAL NOT NULL DEFAULT 0,
          pos_y REAL NOT NULL DEFAULT 0,
          rotation REAL NOT NULL DEFAULT 0,
          is_golden_pin INTEGER NOT NULL DEFAULT 0,
          is_hall_of_fame INTEGER NOT NULL DEFAULT 0,
          vocab_matched INTEGER NOT NULL DEFAULT 0,
          word_wizard INTEGER NOT NULL DEFAULT 0,
          status TEXT NOT NULL DEFAULT 'pending',
          likes_count INTEGER NOT NULL DEFAULT 0,
          created_ms INTEGER NOT NULL
        )
      `),
      db.prepare(`
        CREATE TABLE IF NOT EXISTS padlet_likes (
          post_id INTEGER NOT NULL,
          login_id TEXT NOT NULL,
          PRIMARY KEY (post_id, login_id)
        )
      `),
      db.prepare(`
        CREATE TABLE IF NOT EXISTS padlet_reactions (
          post_id INTEGER NOT NULL,
          login_id TEXT NOT NULL,
          reaction_type TEXT NOT NULL,
          created_ms INTEGER NOT NULL,
          PRIMARY KEY (post_id, login_id, reaction_type)
        )
      `),
      db.prepare(`
        CREATE TABLE IF NOT EXISTS padlet_comments (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          post_id INTEGER NOT NULL,
          board_id INTEGER NOT NULL,
          author_login_id TEXT NOT NULL,
          author_display_name TEXT NOT NULL,
          body_text TEXT NOT NULL,
          status TEXT NOT NULL DEFAULT 'pending',
          created_ms INTEGER NOT NULL
        )
      `),
      db.prepare(`
        CREATE TABLE IF NOT EXISTS padlet_templates (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          name TEXT NOT NULL,
          prompt_text TEXT NOT NULL DEFAULT '',
          theme_id TEXT NOT NULL DEFAULT 'cork_studio',
          layout_type TEXT NOT NULL DEFAULT 'wall',
          columns_json TEXT NOT NULL DEFAULT '[]',
          starters_json TEXT NOT NULL DEFAULT '[]',
          vocab_json TEXT NOT NULL DEFAULT '[]',
          settings_json TEXT NOT NULL DEFAULT '{}',
          created_by TEXT NOT NULL,
          created_ms INTEGER NOT NULL
        )
      `),
      db.prepare(`
        CREATE TABLE IF NOT EXISTS pinboard_sessions (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          class_name TEXT NOT NULL,
          board_id INTEGER NOT NULL,
          theme_id TEXT NOT NULL DEFAULT 'cork_studio',
          spotlight_post_id INTEGER NOT NULL DEFAULT 0,
          status TEXT NOT NULL DEFAULT 'active',
          started_by TEXT NOT NULL,
          started_ms INTEGER NOT NULL,
          ended_ms INTEGER NOT NULL DEFAULT 0
        )
      `),
      db.prepare("CREATE INDEX IF NOT EXISTS idx_padlet_boards_class_status ON padlet_boards (class_name, status, updated_ms DESC)"),
      db.prepare("CREATE INDEX IF NOT EXISTS idx_padlet_comments_board_status ON padlet_comments (board_id, status, created_ms ASC)"),
      db.prepare("CREATE INDEX IF NOT EXISTS idx_padlet_posts_board_status ON padlet_posts (board_id, status, created_ms DESC)"),
      db.prepare("CREATE INDEX IF NOT EXISTS idx_padlet_posts_hof ON padlet_posts (is_hall_of_fame, status, created_ms DESC)"),
      db.prepare("CREATE INDEX IF NOT EXISTS idx_padlet_reactions_post ON padlet_reactions (post_id, reaction_type)"),
      db.prepare("CREATE INDEX IF NOT EXISTS idx_pinboard_sessions_class_status ON pinboard_sessions (class_name, status, started_ms DESC)")
    ]);
  }

  // Safely migrate existing production padlet_boards and padlet_posts columns if missing
  try {
    const [boardCols, postCols] = await db.batch([
      db.prepare("PRAGMA table_info(padlet_boards)"),
      db.prepare("PRAGMA table_info(padlet_posts)")
    ]);
    const bNames = new Set((boardCols?.results || []).map((c) => c.name));
    const pNames = new Set((postCols?.results || []).map((c) => c.name));
    const alters = [];
    if (!bNames.has("comic_rows")) {
      alters.push(db.prepare("ALTER TABLE padlet_boards ADD COLUMN comic_rows INTEGER NOT NULL DEFAULT 1"));
    }
    if (!bNames.has("spotlight_post_id")) {
      alters.push(db.prepare("ALTER TABLE padlet_boards ADD COLUMN spotlight_post_id INTEGER NOT NULL DEFAULT 0"));
    }
    if (!pNames.has("note_format")) {
      alters.push(db.prepare("ALTER TABLE padlet_posts ADD COLUMN note_format TEXT NOT NULL DEFAULT 'classic_sticky'"));
    }
    if (!pNames.has("fastener_type")) {
      alters.push(db.prepare("ALTER TABLE padlet_posts ADD COLUMN fastener_type TEXT NOT NULL DEFAULT 'pin_ruby'"));
    }
    if (!pNames.has("pos_x")) {
      alters.push(db.prepare("ALTER TABLE padlet_posts ADD COLUMN pos_x REAL NOT NULL DEFAULT 0"));
    }
    if (!pNames.has("pos_y")) {
      alters.push(db.prepare("ALTER TABLE padlet_posts ADD COLUMN pos_y REAL NOT NULL DEFAULT 0"));
    }
    if (!pNames.has("rotation")) {
      alters.push(db.prepare("ALTER TABLE padlet_posts ADD COLUMN rotation REAL NOT NULL DEFAULT 0"));
    }
    if (alters.length > 0) {
      await db.batch(alters);
    }
  } catch {
    // Ignore concurrent isolate migration race
  }
}

function formatBoardRow(row) {
  if (!row) return null;
  const layoutType = PADLET_LAYOUTS.includes(row.layout_type) ? row.layout_type : "wall";
  const columns = defaultColumnsForLayout(layoutType, safeParseJsonArray(row.columns_json, []));
  return {
    id: Number(row.id),
    class_name: row.class_name,
    title: row.title,
    prompt_text: row.prompt_text || "",
    theme_id: normalizePinboardTheme(row.theme_id, "cork_studio"),
    layout_type: layoutType,
    columns,
    starters: safeParseJsonArray(row.starters_json, []),
    vocab: safeParseJsonArray(row.vocab_json, []),
    mystery_reveal: Number(row.mystery_reveal) === 1 ? 1 : 0,
    max_posts_per_student: Math.max(0, Number(row.max_posts_per_student) || 0),
    status: PADLET_STATUSES.includes(row.status) ? row.status : "open",
    require_post_approval: Number(row.require_post_approval) === 0 ? 0 : 1,
    allow_likes: Number(row.allow_likes) === 0 ? 0 : 1,
    allow_comments: Number(row.allow_comments) === 0 ? 0 : 1,
    require_comment_approval: Number(row.require_comment_approval) === 0 ? 0 : 1,
    reward_coins: clampInt(row.reward_coins, 0, 50, 10),
    comic_rows: Math.max(1, Number(row.comic_rows) || 1),
    spotlight_post_id: Math.max(0, Number(row.spotlight_post_id) || 0),
    created_by: row.created_by || "",
    created_ms: Number(row.created_ms) || 0,
    updated_ms: Number(row.updated_ms) || 0,
    ...(row.approved_count !== undefined ? { approved_count: Number(row.approved_count) || 0 } : {}),
    ...(row.pending_count !== undefined ? { pending_count: Number(row.pending_count) || 0 } : {})
  };
}

async function applyStudentProfanityOrEmojiPenalty(db, user, nowMs = Date.now()) {
  if (isStaffUser(user)) {
    return {
      status: 400,
      body: {
        ok: false,
        penalized: false,
        error: KIND_LANGUAGE_WARNING
      }
    };
  }

  const runId = `padlet-penalty-${nowMs}-${Math.random().toString(36).slice(2, 8)}`;
  const [, , userRowRes] = await db.batch([
    db
      .prepare("UPDATE users SET points = MAX(0, COALESCE(points, 0) - ?) WHERE LOWER(login_id) = LOWER(?)")
      .bind(PADLET_PENALTY_FINE, user.login_id),
    db
      .prepare("INSERT INTO score_logs (login_id, game, score, points_awarded, run_id) VALUES (?, 'padlet_penalty', 0, ?, ?)")
      .bind(user.login_id, -PADLET_PENALTY_FINE, runId),
    db.prepare("SELECT points FROM users WHERE LOWER(login_id) = LOWER(?)").bind(user.login_id)
  ]);

  const updatedPoints = Math.max(0, Number(userRowRes?.results?.[0]?.points ?? 0));
  return {
    status: 400,
    body: {
      ok: false,
      penalized: true,
      fine: PADLET_PENALTY_FINE,
      points: updatedPoints,
      error: PENALTY_ERROR_MESSAGE
    }
  };
}

async function grantPadletRewardByLoginId(
  db,
  loginId,
  { runId, gameKey = "padlet_wall", coins = 0, bonds = 0, label = "Class Pinboard" } = {},
  nowMs = Date.now()
) {
  const safeCoins = Math.max(0, Math.round(Number(coins) || 0));
  const safeBonds = Math.max(0, Math.round(Number(bonds) || 0));
  if (safeCoins <= 0 && safeBonds <= 0) {
    return { awarded: false, coinsAwarded: 0, bondsAwarded: 0, bondClass: null, points: null };
  }

  const targetUser = await db
    .prepare("SELECT login_id, display_name, class, class_number, role, points FROM users WHERE LOWER(login_id) = LOWER(?)")
    .bind(loginId)
    .first();
  if (!targetUser || isStaffUser(targetUser)) {
    return { awarded: false, coinsAwarded: 0, bondsAwarded: 0, bondClass: null, points: targetUser?.points ?? null };
  }

  const guard = await db
    .prepare("INSERT OR IGNORE INTO score_logs (login_id, game, score, points_awarded, run_id) VALUES (?, ?, ?, ?, ?)")
    .bind(targetUser.login_id, gameKey, safeCoins, safeCoins, runId)
    .run();

  if (!guard.meta || guard.meta.changes === 0) {
    return { awarded: false, coinsAwarded: 0, bondsAwarded: 0, bondClass: null, points: targetUser.points ?? 0 };
  }

  let updatedPoints = targetUser.points ?? 0;
  if (safeCoins > 0) {
    const [, ptRes] = await db.batch([
      db.prepare("UPDATE users SET points = COALESCE(points, 0) + ? WHERE LOWER(login_id) = LOWER(?)").bind(safeCoins, targetUser.login_id),
      db.prepare("SELECT points FROM users WHERE LOWER(login_id) = LOWER(?)").bind(targetUser.login_id)
    ]);
    updatedPoints = Number(ptRes?.results?.[0]?.points ?? updatedPoints + safeCoins);
  }

  let bondInfo = null;
  if (safeBonds > 0) {
    try {
      bondInfo = await depositExactClassBonds(
        db,
        targetUser,
        { game: gameKey, bondsAwarded: safeBonds, label },
        nowMs
      );
    } catch {
      bondInfo = null;
    }
  }

  return {
    awarded: true,
    coinsAwarded: safeCoins,
    bondsAwarded: bondInfo?.bondsAwarded ?? 0,
    bondClass: bondInfo?.bondClass || null,
    points: updatedPoints
  };
}

async function grantApprovedPostRewards(db, board, post, { includeGolden = false } = {}, nowMs = Date.now()) {
  let totalCoins = 0;
  let totalBonds = 0;
  let bondClass = null;
  let latestPoints = null;

  const baseCoins = clampInt(board.reward_coins, 0, 50, 10);
  if (baseCoins > 0) {
    const r = await grantPadletRewardByLoginId(
      db,
      post.author_login_id,
      {
        runId: `padlet-post-${post.id}`,
        gameKey: "padlet_post",
        coins: baseCoins,
        bonds: baseCoins,
        label: `Pinboard Note (${board.title})`
      },
      nowMs
    );
    totalCoins += r.coinsAwarded;
    totalBonds += r.bondsAwarded;
    if (r.bondClass) bondClass = r.bondClass;
    if (r.points !== null) latestPoints = r.points;
  }

  if (Number(post.vocab_matched) === 1) {
    const r = await grantPadletRewardByLoginId(
      db,
      post.author_login_id,
      {
        runId: `padlet-vocab-${post.id}`,
        gameKey: "padlet_vocab_star",
        coins: VOCAB_STAR_REWARD,
        bonds: VOCAB_STAR_REWARD,
        label: "Pinboard Vocab Star"
      },
      nowMs
    );
    totalCoins += r.coinsAwarded;
    totalBonds += r.bondsAwarded;
    if (r.bondClass) bondClass = r.bondClass;
    if (r.points !== null) latestPoints = r.points;
  }

  if (Number(post.word_wizard) === 1) {
    const r = await grantPadletRewardByLoginId(
      db,
      post.author_login_id,
      {
        runId: `padlet-wizard-${post.id}`,
        gameKey: "padlet_word_wizard",
        coins: WORD_WIZARD_REWARD,
        bonds: WORD_WIZARD_REWARD,
        label: "Pinboard Word Wizard"
      },
      nowMs
    );
    totalCoins += r.coinsAwarded;
    totalBonds += r.bondsAwarded;
    if (r.bondClass) bondClass = r.bondClass;
    if (r.points !== null) latestPoints = r.points;
  }

  if (includeGolden || Number(post.is_golden_pin) === 1) {
    const r = await grantPadletRewardByLoginId(
      db,
      post.author_login_id,
      {
        runId: `padlet-golden-${post.id}`,
        gameKey: "padlet_golden_pin",
        coins: GOLDEN_PIN_REWARD,
        bonds: GOLDEN_PIN_REWARD,
        label: "Pinboard Golden Pin"
      },
      nowMs
    );
    totalCoins += r.coinsAwarded;
    totalBonds += r.bondsAwarded;
    if (r.bondClass) bondClass = r.bondClass;
    if (r.points !== null) latestPoints = r.points;
  }

  return { totalCoins, totalBonds, bondClass, latestPoints };
}

export async function listPadletBoards(db, user, { className = "", status = "" } = {}) {
  await ensurePadletReady(db);
  const staff = isStaffUser(user);

  if (!staff) {
    const studentClass = normalizeClassName(user.class, "4A");
    const { results } = await db
      .prepare(
        `SELECT b.*,
                (SELECT COUNT(*) FROM padlet_posts p WHERE p.board_id = b.id AND p.status = 'approved') AS approved_count
         FROM padlet_boards b
         WHERE b.class_name = ? AND b.status IN ('open', 'locked')
         ORDER BY CASE WHEN b.status = 'open' THEN 0 ELSE 1 END ASC, b.updated_ms DESC
         LIMIT 40`
      )
      .bind(studentClass)
      .all();
    return {
      status: 200,
      body: {
        ok: true,
        className: studentClass,
        isAdmin: false,
        boards: (results || []).map(formatBoardRow)
      }
    };
  }

  const reqCls = String(className || "").trim().toUpperCase();
  const filterAllClasses = reqCls === "ALL" || !reqCls;
  const targetCls = filterAllClasses ? "ALL" : normalizeClassName(reqCls, "4A");
  const reqStatus = String(status || "all").trim().toLowerCase();
  const validStatus = PADLET_STATUSES.includes(reqStatus) ? reqStatus : "all";

  let sql = `
    SELECT b.*,
           (SELECT COUNT(*) FROM padlet_posts p WHERE p.board_id = b.id AND p.status = 'approved') AS approved_count,
           (SELECT COUNT(*) FROM padlet_posts p WHERE p.board_id = b.id AND p.status = 'pending')
             + (SELECT COUNT(*) FROM padlet_comments c WHERE c.board_id = b.id AND c.status = 'pending') AS pending_count
    FROM padlet_boards b
    WHERE 1 = 1`;
  const binds = [];
  if (!filterAllClasses) {
    sql += " AND b.class_name = ?";
    binds.push(targetCls);
  }
  if (validStatus !== "all") {
    sql += " AND b.status = ?";
    binds.push(validStatus);
  }
  sql += " ORDER BY CASE b.status WHEN 'open' THEN 0 WHEN 'locked' THEN 1 ELSE 2 END ASC, b.updated_ms DESC LIMIT 120";

  const stmt = binds.length > 0 ? db.prepare(sql).bind(...binds) : db.prepare(sql);
  const { results } = await stmt.all();

  return {
    status: 200,
    body: {
      ok: true,
      className: targetCls,
      isAdmin: true,
      boards: (results || []).map(formatBoardRow)
    }
  };
}

function resolveTargetClasses(payload) {
  if (payload?.allClasses === true || String(payload?.className || "").trim().toUpperCase() === "ALL") {
    return [...PADLET_CLASSES];
  }
  if (Array.isArray(payload?.classes) && payload.classes.length > 0) {
    const valid = Array.from(
      new Set(
        payload.classes
          .map((c) => String(c || "").trim().toUpperCase())
          .filter((c) => PADLET_ADMIN_CLASSES.includes(c))
      )
    );
    if (valid.length === 1 && valid[0] === "4D") {
      return ["4D"];
    }
    const regularOnly = valid.filter((c) => c !== "4D");
    if (regularOnly.length > 0) return regularOnly;
  }
  return [normalizeClassName(payload?.className, "4A")];
}

export async function createPadletBoards(db, adminUser, payload = {}, nowMs = Date.now()) {
  await ensurePadletReady(db);

  let baseSpec = {
    title: typeof payload.title === "string" ? payload.title.trim().slice(0, 90) : "",
    promptText: typeof payload.promptText === "string" ? payload.promptText.trim().slice(0, 280) : "",
    themeId: normalizePinboardTheme(payload.themeId, "cork_studio"),
    layoutType: PADLET_LAYOUTS.includes(payload.layoutType) ? payload.layoutType : "wall",
    columns: payload.columns,
    starters: payload.starters,
    vocab: payload.vocab,
    mysteryReveal: Boolean(payload.mysteryReveal) ? 1 : 0,
    maxPostsPerStudent: clampInt(payload.maxPostsPerStudent, 0, 20, 0),
    requirePostApproval: payload.requirePostApproval === false || Number(payload.requirePostApproval) === 0 ? 0 : 1,
    allowLikes: payload.allowLikes === false || Number(payload.allowLikes) === 0 ? 0 : 1,
    allowComments: payload.allowComments === false || Number(payload.allowComments) === 0 ? 0 : 1,
    requireCommentApproval:
      payload.requireCommentApproval === false || Number(payload.requireCommentApproval) === 0 ? 0 : 1,
    rewardCoins: clampInt(payload.rewardCoins, 0, 50, 10)
  };

  if (payload.templateId) {
    const tpl = await db
      .prepare("SELECT * FROM padlet_templates WHERE id = ?")
      .bind(Number(payload.templateId))
      .first();
    if (!tpl) {
      return { status: 404, body: { ok: false, error: "Template not found." } };
    }
    const settings = safeParseJsonObject(tpl.settings_json, {});
    baseSpec = {
      title: baseSpec.title || tpl.name,
      promptText: baseSpec.promptText || tpl.prompt_text || "",
      themeId: normalizePinboardTheme(payload.themeId || tpl.theme_id, "cork_studio"),
      layoutType: PADLET_LAYOUTS.includes(tpl.layout_type) ? tpl.layout_type : "wall",
      columns: safeParseJsonArray(tpl.columns_json, []),
      starters: safeParseJsonArray(tpl.starters_json, []),
      vocab: safeParseJsonArray(tpl.vocab_json, []),
      mysteryReveal: settings.mystery_reveal ? 1 : 0,
      maxPostsPerStudent: clampInt(settings.max_posts_per_student, 0, 20, 0),
      requirePostApproval: settings.require_post_approval === 0 ? 0 : 1,
      allowLikes: settings.allow_likes === 0 ? 0 : 1,
      allowComments: settings.allow_comments === 0 ? 0 : 1,
      requireCommentApproval: settings.require_comment_approval === 0 ? 0 : 1,
      rewardCoins: clampInt(settings.reward_coins, 0, 50, 10)
    };
  }

  if (!baseSpec.title) {
    return { status: 400, body: { ok: false, error: "Board title is required." } };
  }

  const titleCheck = checkPadletContent(baseSpec.title, { checkEmoji: true });
  const promptCheck = checkPadletContent(baseSpec.promptText, { checkEmoji: true });
  if (!titleCheck.ok || !promptCheck.ok) {
    return { status: 400, body: { ok: false, error: KIND_LANGUAGE_WARNING } };
  }

  const columns = defaultColumnsForLayout(baseSpec.layoutType, baseSpec.columns);
  const starters = sanitizeStringList(baseSpec.starters, 10, 80);
  const vocab = sanitizeStringList(baseSpec.vocab, 16, 40);
  const targetClasses = resolveTargetClasses(payload);

  const createdBoards = [];
  for (const cls of targetClasses) {
    const ins = await db
      .prepare(
        `INSERT INTO padlet_boards (
          class_name, title, prompt_text, theme_id, layout_type,
          columns_json, starters_json, vocab_json, mystery_reveal,
          max_posts_per_student, status, require_post_approval,
          allow_likes, allow_comments, require_comment_approval,
          reward_coins, comic_rows, created_by, created_ms, updated_ms
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'open', ?, ?, ?, ?, ?, 1, ?, ?, ?)`
      )
      .bind(
        cls,
        baseSpec.title,
        baseSpec.promptText,
        baseSpec.themeId,
        baseSpec.layoutType,
        JSON.stringify(columns),
        JSON.stringify(starters),
        JSON.stringify(vocab),
        baseSpec.mysteryReveal,
        baseSpec.maxPostsPerStudent,
        baseSpec.requirePostApproval,
        baseSpec.allowLikes,
        baseSpec.allowComments,
        baseSpec.requireCommentApproval,
        baseSpec.rewardCoins,
        adminUser.login_id,
        nowMs,
        nowMs
      )
      .run();

    const newId = Number(ins?.meta?.last_row_id || 0);
    if (newId > 0) {
      const row = await db.prepare("SELECT * FROM padlet_boards WHERE id = ?").bind(newId).first();
      if (row) createdBoards.push(formatBoardRow(row));
    }
  }

  return {
    status: 201,
    body: {
      ok: true,
      board: createdBoards[0] || null,
      boards: createdBoards
    }
  };
}

export async function updatePadletBoard(db, adminUser, boardId, payload = {}, nowMs = Date.now()) {
  await ensurePadletReady(db);
  const id = Number(boardId);
  if (!Number.isInteger(id) || id <= 0) {
    return { status: 400, body: { ok: false, error: "Invalid board ID." } };
  }

  // Support multi-class template or board clone launch via PATCH /api/padlet/boards/:id
  if (payload.launchToClasses || payload.launchAllClasses) {
    const srcBoard = await db.prepare("SELECT * FROM padlet_boards WHERE id = ?").bind(id).first();
    if (!srcBoard) {
      return { status: 404, body: { ok: false, error: "Board not found." } };
    }
    const formatted = formatBoardRow(srcBoard);
    return createPadletBoards(
      db,
      adminUser,
      {
        title: formatted.title,
        promptText: formatted.prompt_text,
        themeId: formatted.theme_id,
        layoutType: formatted.layout_type,
        columns: formatted.columns,
        starters: formatted.starters,
        vocab: formatted.vocab,
        mysteryReveal: formatted.mystery_reveal === 1,
        maxPostsPerStudent: formatted.max_posts_per_student,
        requirePostApproval: formatted.require_post_approval,
        allowLikes: formatted.allow_likes,
        allowComments: formatted.allow_comments,
        requireCommentApproval: formatted.require_comment_approval,
        rewardCoins: formatted.reward_coins,
        classes: payload.launchToClasses,
        allClasses: Boolean(payload.launchAllClasses)
      },
      nowMs
    );
  }

  const existing = await db.prepare("SELECT * FROM padlet_boards WHERE id = ?").bind(id).first();
  if (!existing) {
    return { status: 404, body: { ok: false, error: "Board not found." } };
  }

  const cur = formatBoardRow(existing);
  const nextTitle = typeof payload.title === "string" && payload.title.trim() ? payload.title.trim().slice(0, 90) : cur.title;
  const nextPrompt =
    typeof payload.promptText === "string" ? payload.promptText.trim().slice(0, 280) : cur.prompt_text;

  if (!checkPadletContent(nextTitle, { checkEmoji: true }).ok || !checkPadletContent(nextPrompt, { checkEmoji: true }).ok) {
    return { status: 400, body: { ok: false, error: KIND_LANGUAGE_WARNING } };
  }

  const nextTheme = payload.themeId ? normalizePinboardTheme(payload.themeId, cur.theme_id) : cur.theme_id;
  const nextLayout = PADLET_LAYOUTS.includes(payload.layoutType) ? payload.layoutType : cur.layout_type;
  const nextColumns =
    payload.columns !== undefined ? defaultColumnsForLayout(nextLayout, payload.columns) : defaultColumnsForLayout(nextLayout, cur.columns);
  const nextStarters = payload.starters !== undefined ? sanitizeStringList(payload.starters, 10, 80) : cur.starters;
  const nextVocab = payload.vocab !== undefined ? sanitizeStringList(payload.vocab, 16, 40) : cur.vocab;
  const nextStatus = PADLET_STATUSES.includes(payload.status) ? payload.status : cur.status;

  let nextMystery = cur.mystery_reveal;
  if (payload.revealAll === true) {
    nextMystery = 0;
  } else if (payload.mysteryReveal !== undefined) {
    nextMystery = Boolean(payload.mysteryReveal) && Number(payload.mysteryReveal) !== 0 ? 1 : 0;
  }

  const nextMaxPosts =
    payload.maxPostsPerStudent !== undefined ? clampInt(payload.maxPostsPerStudent, 0, 20, 0) : cur.max_posts_per_student;
  const nextReqApproval =
    payload.requirePostApproval !== undefined ? (payload.requirePostApproval ? 1 : 0) : cur.require_post_approval;
  const nextAllowLikes = payload.allowLikes !== undefined ? (payload.allowLikes ? 1 : 0) : cur.allow_likes;
  const nextAllowComments =
    payload.allowComments !== undefined ? (payload.allowComments ? 1 : 0) : cur.allow_comments;
  const nextReqCommentApproval =
    payload.requireCommentApproval !== undefined
      ? (payload.requireCommentApproval ? 1 : 0)
      : cur.require_comment_approval;
  const nextRewardCoins =
    payload.rewardCoins !== undefined ? clampInt(payload.rewardCoins, 0, 50, 10) : cur.reward_coins;

  let nextComicRows = cur.comic_rows;
  if (payload.addComicRow === true) {
    nextComicRows = Math.min(20, cur.comic_rows + 1);
  } else if (payload.comicRows !== undefined) {
    nextComicRows = clampInt(payload.comicRows, 1, 20, cur.comic_rows);
  }

  await db
    .prepare(
      `UPDATE padlet_boards
       SET title = ?, prompt_text = ?, theme_id = ?, layout_type = ?,
           columns_json = ?, starters_json = ?, vocab_json = ?,
           mystery_reveal = ?, max_posts_per_student = ?, status = ?,
           require_post_approval = ?, allow_likes = ?, allow_comments = ?,
           require_comment_approval = ?, reward_coins = ?, comic_rows = ?,
           updated_ms = ?
       WHERE id = ?`
    )
    .bind(
      nextTitle,
      nextPrompt,
      nextTheme,
      nextLayout,
      JSON.stringify(nextColumns),
      JSON.stringify(nextStarters),
      JSON.stringify(nextVocab),
      nextMystery,
      nextMaxPosts,
      nextStatus,
      nextReqApproval,
      nextAllowLikes,
      nextAllowComments,
      nextReqCommentApproval,
      nextRewardCoins,
      nextComicRows,
      nowMs,
      id
    )
    .run();

  const updated = await db.prepare("SELECT * FROM padlet_boards WHERE id = ?").bind(id).first();
  return {
    status: 200,
    body: {
      ok: true,
      revealedAll: payload.revealAll === true,
      board: formatBoardRow(updated)
    }
  };
}

/**
 * Single batched D1 read for 6-second shared edge caching across 30 classroom iPads.
 */
export async function getSharedPadletBoardSnapshot(db, boardId) {
  await ensurePadletReady(db);
  const id = Number(boardId);
  if (!Number.isInteger(id) || id <= 0) {
    return { ok: false, status: 400, error: "Invalid board ID." };
  }

  const boardRow = await db.prepare("SELECT * FROM padlet_boards WHERE id = ?").bind(id).first();
  if (!boardRow) {
    return { ok: false, status: 404, error: "Board not found." };
  }
  const board = formatBoardRow(boardRow);

  const [postsRes, commentsRes, likesRes, reactionsRes, sessionRes, rosterRes] = await db.batch([
    db
      .prepare(
        `SELECT p.*, u.class_number AS author_class_number, u.role AS author_role
         FROM padlet_posts p
         LEFT JOIN users u ON LOWER(u.login_id) = LOWER(p.author_login_id)
         WHERE p.board_id = ?
         ORDER BY p.is_golden_pin DESC, p.created_ms DESC, p.id DESC
         LIMIT 250`
      )
      .bind(id),
    db
      .prepare(
        `SELECT c.*, u.class_number AS author_class_number, u.role AS author_role, u.class AS author_class
         FROM padlet_comments c
         LEFT JOIN users u ON LOWER(u.login_id) = LOWER(c.author_login_id)
         WHERE c.board_id = ?
         ORDER BY c.created_ms ASC, c.id ASC
         LIMIT 500`
      )
      .bind(id),
    db
      .prepare(
        `SELECT l.post_id, LOWER(l.login_id) AS lower_login_id
         FROM padlet_likes l
         INNER JOIN padlet_posts p ON p.id = l.post_id
         WHERE p.board_id = ?`
      )
      .bind(id),
    db
      .prepare(
        `SELECT r.post_id, r.reaction_type, LOWER(r.login_id) AS lower_login_id
         FROM padlet_reactions r
         INNER JOIN padlet_posts p ON p.id = r.post_id
         WHERE p.board_id = ?`
      )
      .bind(id),
    db
      .prepare(
        `SELECT * FROM pinboard_sessions
         WHERE board_id = ? AND status = 'active'
         ORDER BY started_ms DESC LIMIT 1`
      )
      .bind(id),
    db
      .prepare(
        `SELECT login_id, display_name, class_number
         FROM users
         WHERE UPPER(class) = UPPER(?)
           AND COALESCE(LOWER(role), 'student') NOT IN ('admin', 'teacher')
         ORDER BY CAST(class_number AS INTEGER) ASC, display_name ASC`
      )
      .bind(board.class_name)
  ]);

  const likesByPost = {};
  for (const row of likesRes?.results || []) {
    const pid = Number(row.post_id);
    if (!likesByPost[pid]) likesByPost[pid] = [];
    likesByPost[pid].push(String(row.lower_login_id || ""));
  }

  const reactionsByPost = {};
  for (const row of reactionsRes?.results || []) {
    const pid = Number(row.post_id);
    const rType = String(row.reaction_type || "");
    if (!PINBOARD_REACTION_TYPES.includes(rType)) continue;
    if (!reactionsByPost[pid]) {
      reactionsByPost[pid] = { star: [], applause: [], lightbulb: [], heart: [] };
    }
    reactionsByPost[pid][rType].push(String(row.lower_login_id || ""));
  }

  const activeSessionRow = sessionRes?.results?.[0] || null;
  const activeSession = activeSessionRow
    ? {
        id: Number(activeSessionRow.id),
        class_name: activeSessionRow.class_name,
        board_id: Number(activeSessionRow.board_id),
        theme_id: normalizePinboardTheme(activeSessionRow.theme_id, board.theme_id),
        spotlight_post_id: Math.max(0, Number(activeSessionRow.spotlight_post_id) || 0),
        status: activeSessionRow.status,
        started_by: activeSessionRow.started_by || "",
        started_ms: Number(activeSessionRow.started_ms) || 0
      }
    : null;

  const posts = (postsRes?.results || []).map((r) => ({
    id: Number(r.id),
    board_id: Number(r.board_id),
    comic_row: Number(r.comic_row) || 0,
    column_index: Number(r.column_index) || 0,
    author_login_id: r.author_login_id,
    author_display_name: r.author_display_name,
    author_class: r.author_class,
    author_class_number: r.author_class_number ?? null,
    author_role: r.author_role || "student",
    author_pet: r.author_pet || "",
    author_note_style: r.author_note_style || DEFAULT_NOTE_STYLE,
    note_format: PINBOARD_NOTE_FORMATS.includes(r.note_format) ? r.note_format : "classic_sticky",
    fastener_type: PINBOARD_FASTENERS.includes(r.fastener_type) ? r.fastener_type : "pin_ruby",
    card_color: r.card_color || "#fff9c4",
    body_text: r.body_text || "",
    image_url: r.image_url || "",
    image_thumb_url: r.image_thumb_url || "",
    pos_x: Number.isFinite(Number(r.pos_x)) ? Number(r.pos_x) : 0,
    pos_y: Number.isFinite(Number(r.pos_y)) ? Number(r.pos_y) : 0,
    rotation: Number.isFinite(Number(r.rotation)) ? Number(r.rotation) : 0,
    is_golden_pin: Number(r.is_golden_pin) === 1 ? 1 : 0,
    is_hall_of_fame: Number(r.is_hall_of_fame) === 1 ? 1 : 0,
    vocab_matched: Number(r.vocab_matched) === 1 ? 1 : 0,
    word_wizard: Number(r.word_wizard) === 1 ? 1 : 0,
    status: r.status || "pending",
    likes_count: Number(r.likes_count) || 0,
    created_ms: Number(r.created_ms) || 0
  }));

  const comments = (commentsRes?.results || []).map((c) => ({
    id: Number(c.id),
    post_id: Number(c.post_id),
    board_id: Number(c.board_id),
    author_login_id: c.author_login_id,
    author_display_name: c.author_display_name,
    author_class_number: c.author_class_number ?? null,
    author_role: c.author_role || "student",
    author_class: c.author_class || "",
    body_text: c.body_text || "",
    status: c.status || "pending",
    created_ms: Number(c.created_ms) || 0
  }));

  const roster = (rosterRes?.results || []).map((u) => ({
    login_id: u.login_id,
    display_name: u.display_name,
    class_number: u.class_number
  }));

  return {
    ok: true,
    status: 200,
    fetched_ms: Date.now(),
    board,
    activeSession,
    posts,
    comments,
    likesByPost,
    reactionsByPost,
    roster
  };
}

/**
 * Personalizes a 6s edge-cached board snapshot in memory (0 extra D1 reads).
 */
export function personalizePadletBoardPayload(snapshot, user, { minigameClaimed = false } = {}) {
  if (!snapshot || !snapshot.ok) {
    return {
      status: snapshot?.status || 404,
      body: { ok: false, error: snapshot?.error || "Board not found." }
    };
  }

  const staff = isStaffUser(user);
  const viewerLoginLower = String(user.login_id || "").toLowerCase();
  const board = snapshot.board;

  if (!staff) {
    const studentCls = normalizeClassName(user.class, "4A");
    if (board.class_name.toUpperCase() !== studentCls || board.status === "saved") {
      return {
        status: 403,
        body: { ok: false, error: "This pinboard is not open for your class." }
      };
    }
  }

  const commentsByPost = new Map();
  const pendingComments = [];
  for (const c of snapshot.comments || []) {
    const isOwnComment = String(c.author_login_id || "").toLowerCase() === viewerLoginLower;
    if (c.status === "approved" || isOwnComment) {
      if (!commentsByPost.has(c.post_id)) commentsByPost.set(c.post_id, []);
      commentsByPost.get(c.post_id).push({
        id: c.id,
        post_id: c.post_id,
        author_display_name: c.author_display_name,
        author_class_number: c.author_class_number,
        author_tag: formatPinboardAuthorTag({
          displayName: c.author_display_name,
          classNumber: c.author_class_number,
          role: c.author_role,
          authorClass: c.author_class
        }),
        body_text: c.body_text,
        status: c.status,
        isOwn: isOwnComment,
        created_ms: c.created_ms
      });
    }
    if (staff && c.status === "pending") {
      pendingComments.push(c);
    }
  }

  const visiblePosts = [];
  const pendingPosts = [];
  let myPostCount = 0;
  let approvedCount = 0;
  let maxComicRowUsed = 0;
  const postedStudentSet = new Set();

  for (const p of snapshot.posts || []) {
    const authorLower = String(p.author_login_id || "").toLowerCase();
    const isOwn = authorLower === viewerLoginLower;
    if (p.status === "approved" || p.status === "pending") {
      postedStudentSet.add(authorLower);
      if (isOwn) myPostCount += 1;
      if (p.comic_row > maxComicRowUsed) maxComicRowUsed = p.comic_row;
    }
    if (p.status === "approved") {
      approvedCount += 1;
    }
    if (staff && p.status === "pending") {
      pendingPosts.push({
        ...p,
        analysis: analyzePostVocabulary(p.body_text, board.vocab)
      });
    }

    const canSeeOnBoard = p.status === "approved" || (isOwn && p.status === "pending");
    if (!canSeeOnBoard) continue;

    const likers = snapshot.likesByPost?.[p.id] || [];
    const likedByMe = likers.includes(viewerLoginLower);
    const isSealedForStudent = !staff && board.mystery_reveal === 1 && !isOwn;
    const rawReactions = snapshot.reactionsByPost?.[p.id] || { star: [], applause: [], lightbulb: [], heart: [] };
    const reactions = {
      star: rawReactions.star?.length || 0,
      applause: rawReactions.applause?.length || 0,
      lightbulb: rawReactions.lightbulb?.length || 0,
      heart: rawReactions.heart?.length || 0
    };
    const myReactions = PINBOARD_REACTION_TYPES.filter((rt) => rawReactions[rt]?.includes(viewerLoginLower));

    visiblePosts.push({
      id: p.id,
      board_id: p.board_id,
      comic_row: p.comic_row,
      column_index: p.column_index,
      author_display_name: isSealedForStudent ? "" : p.author_display_name,
      author_class: p.author_class,
      author_class_number: p.author_class_number,
      author_role: p.author_role,
      author_tag: isSealedForStudent
        ? ""
        : formatPinboardAuthorTag({
            displayName: p.author_display_name,
            classNumber: p.author_class_number,
            role: p.author_role,
            authorClass: p.author_class
          }),
      author_pet: p.author_pet,
      author_note_style: p.author_note_style,
      note_format: p.note_format,
      fastener_type: p.fastener_type,
      card_color: p.card_color,
      body_text: isSealedForStudent ? "" : p.body_text,
      image_url: isSealedForStudent ? "" : p.image_url,
      image_thumb_url: isSealedForStudent ? "" : p.image_thumb_url,
      pos_x: p.pos_x,
      pos_y: p.pos_y,
      rotation: p.rotation,
      is_golden_pin: p.is_golden_pin,
      is_hall_of_fame: p.is_hall_of_fame,
      vocab_matched: isSealedForStudent ? 0 : p.vocab_matched,
      word_wizard: isSealedForStudent ? 0 : p.word_wizard,
      status: p.status,
      likes_count: p.likes_count,
      likedByMe,
      reactions,
      myReactions,
      isOwn,
      sealed: isSealedForStudent,
      created_ms: p.created_ms,
      comments: isSealedForStudent ? [] : commentsByPost.get(p.id) || []
    });
  }

  const activeSession = snapshot.activeSession || null;
  const effectiveThemeId = activeSession ? activeSession.theme_id : board.theme_id;
  const effectiveSpotlightId = activeSession?.spotlight_post_id || board.spotlight_post_id || 0;

  const effectiveBoard = {
    ...board,
    theme_id: effectiveThemeId,
    spotlight_post_id: effectiveSpotlightId,
    comic_rows: Math.max(board.comic_rows || 1, maxComicRowUsed + 1)
  };

  let checklist = null;
  if (staff) {
    const roster = snapshot.roster || [];
    const missingStudents = [];
    const postedStudents = [];
    for (const st of roster) {
      const hasPosted = postedStudentSet.has(String(st.login_id || "").toLowerCase());
      const entry = {
        class_number: st.class_number,
        display_name: st.display_name
      };
      if (hasPosted) postedStudents.push(entry);
      else missingStudents.push(entry);
    }
    checklist = {
      postedCount: postedStudents.length,
      totalStudents: roster.length,
      missingStudents,
      postedStudents
    };
  }

  return {
    status: 200,
    body: {
      ok: true,
      isAdmin: staff,
      board: effectiveBoard,
      activeSession,
      posts: visiblePosts,
      approvedCount,
      myPostCount,
      minigameReady: approvedCount >= 4,
      minigameClaimed,
      ...(staff
        ? {
            pendingPosts,
            pendingComments,
            queueCount: pendingPosts.length + pendingComments.length,
            checklist
          }
        : {})
    }
  };
}

export async function hasClaimedPadletMinigame(db, loginId, boardId) {
  const row = await db
    .prepare("SELECT 1 FROM score_logs WHERE LOWER(login_id) = LOWER(?) AND run_id = ? LIMIT 1")
    .bind(loginId, `padlet-minigame-${Number(boardId)}`)
    .first();
  return Boolean(row);
}

export async function getHallOfFameSnapshot(db) {
  await ensurePadletReady(db);
  const [postsRes, likesRes] = await db.batch([
    db.prepare(
      `SELECT p.*, b.title AS board_title, u.class_number AS author_class_number
       FROM padlet_posts p
       LEFT JOIN padlet_boards b ON b.id = p.board_id
       LEFT JOIN users u ON LOWER(u.login_id) = LOWER(p.author_login_id)
       WHERE p.is_hall_of_fame = 1 AND p.status = 'approved'
       ORDER BY p.is_golden_pin DESC, p.created_ms DESC
       LIMIT 60`
    ),
    db.prepare(
      `SELECT l.post_id, LOWER(l.login_id) AS lower_login_id
       FROM padlet_likes l
       INNER JOIN padlet_posts p ON p.id = l.post_id
       WHERE p.is_hall_of_fame = 1 AND p.status = 'approved'`
    )
  ]);

  const likesByPost = {};
  for (const row of likesRes?.results || []) {
    const pid = Number(row.post_id);
    if (!likesByPost[pid]) likesByPost[pid] = [];
    likesByPost[pid].push(String(row.lower_login_id || ""));
  }

  const posts = (postsRes?.results || []).map((r) => ({
    id: Number(r.id),
    board_id: Number(r.board_id),
    board_title: r.board_title || "Class Pinboard",
    author_display_name: r.author_display_name,
    author_class: r.author_class,
    author_class_number: r.author_class_number ?? null,
    author_pet: r.author_pet || "",
    author_note_style: r.author_note_style || DEFAULT_NOTE_STYLE,
    card_color: r.card_color || "#fff9c4",
    body_text: r.body_text || "",
    image_url: r.image_url || "",
    image_thumb_url: r.image_thumb_url || "",
    is_golden_pin: Number(r.is_golden_pin) === 1 ? 1 : 0,
    is_hall_of_fame: 1,
    vocab_matched: Number(r.vocab_matched) === 1 ? 1 : 0,
    word_wizard: Number(r.word_wizard) === 1 ? 1 : 0,
    likes_count: Number(r.likes_count) || 0,
    created_ms: Number(r.created_ms) || 0
  }));

  return { ok: true, posts, likesByPost };
}

export function personalizeHallOfFamePayload(snapshot, user) {
  const viewerLower = String(user.login_id || "").toLowerCase();
  const staff = isStaffUser(user);
  const viewerCls = String(user.class || "").trim().toUpperCase();
  const posts = (snapshot?.posts || [])
    .filter((p) => {
      const postCls = String(p.author_class || "").trim().toUpperCase();
      if (postCls === "4D") return staff || viewerCls === "4D";
      return true;
    })
    .map((p) => ({
      ...p,
      likedByMe: Boolean(snapshot?.likesByPost?.[p.id]?.includes(viewerLower))
    }));
  return { ok: true, posts };
}

export async function listPadletTemplates(db) {
  await ensurePadletReady(db);
  const { results } = await db
    .prepare("SELECT * FROM padlet_templates ORDER BY created_ms DESC, id DESC LIMIT 60")
    .all();

  const templates = (results || []).map((t) => ({
    id: Number(t.id),
    name: t.name,
    prompt_text: t.prompt_text || "",
    theme_id: t.theme_id || "corkboard",
    layout_type: t.layout_type || "wall",
    columns: safeParseJsonArray(t.columns_json, []),
    starters: safeParseJsonArray(t.starters_json, []),
    vocab: safeParseJsonArray(t.vocab_json, []),
    settings: safeParseJsonObject(t.settings_json, {}),
    created_by: t.created_by || "",
    created_ms: Number(t.created_ms) || 0
  }));

  return { status: 200, body: { ok: true, templates } };
}

export async function saveOrLaunchPadletTemplate(db, adminUser, payload = {}, nowMs = Date.now()) {
  await ensurePadletReady(db);

  const action = typeof payload.action === "string" ? payload.action.trim().toLowerCase() : "save";
  if (action === "delete") {
    const tplId = Number(payload.templateId);
    if (!Number.isInteger(tplId) || tplId <= 0) {
      return { status: 400, body: { ok: false, error: "Invalid template ID." } };
    }
    await db.prepare("DELETE FROM padlet_templates WHERE id = ?").bind(tplId).run();
    return { status: 200, body: { ok: true, deletedId: tplId } };
  }

  if (action === "launch") {
    const tplId = Number(payload.templateId);
    if (!Number.isInteger(tplId) || tplId <= 0) {
      return { status: 400, body: { ok: false, error: "Invalid template ID." } };
    }
    return createPadletBoards(
      db,
      adminUser,
      {
        templateId: tplId,
        className: payload.className,
        classes: payload.classes,
        allClasses: Boolean(payload.allClasses),
        title: payload.title
      },
      nowMs
    );
  }

  let name = typeof payload.name === "string" ? payload.name.trim().slice(0, 90) : "";
  let promptText = typeof payload.promptText === "string" ? payload.promptText.trim().slice(0, 280) : "";
  let themeId = PADLET_THEMES.includes(payload.themeId) ? payload.themeId : "corkboard";
  let layoutType = PADLET_LAYOUTS.includes(payload.layoutType) ? payload.layoutType : "wall";
  let columns = defaultColumnsForLayout(layoutType, payload.columns || []);
  let starters = sanitizeStringList(payload.starters, 10, 80);
  let vocab = sanitizeStringList(payload.vocab, 16, 40);
  let settings = {
    mystery_reveal: payload.mysteryReveal ? 1 : 0,
    max_posts_per_student: clampInt(payload.maxPostsPerStudent, 0, 20, 0),
    require_post_approval: payload.requirePostApproval === false || Number(payload.requirePostApproval) === 0 ? 0 : 1,
    allow_likes: payload.allowLikes === false || Number(payload.allowLikes) === 0 ? 0 : 1,
    allow_comments: payload.allowComments === false || Number(payload.allowComments) === 0 ? 0 : 1,
    require_comment_approval:
      payload.requireCommentApproval === false || Number(payload.requireCommentApproval) === 0 ? 0 : 1,
    reward_coins: clampInt(payload.rewardCoins, 0, 50, 10)
  };

  if (payload.boardId) {
    const src = await db.prepare("SELECT * FROM padlet_boards WHERE id = ?").bind(Number(payload.boardId)).first();
    if (!src) {
      return { status: 404, body: { ok: false, error: "Source board not found." } };
    }
    const b = formatBoardRow(src);
    name = name || b.title;
    promptText = b.prompt_text;
    themeId = b.theme_id;
    layoutType = b.layout_type;
    columns = b.columns;
    starters = b.starters;
    vocab = b.vocab;
    settings = {
      mystery_reveal: b.mystery_reveal,
      max_posts_per_student: b.max_posts_per_student,
      require_post_approval: b.require_post_approval,
      allow_likes: b.allow_likes,
      allow_comments: b.allow_comments,
      require_comment_approval: b.require_comment_approval,
      reward_coins: b.reward_coins
    };
  }

  if (!name) {
    return { status: 400, body: { ok: false, error: "Template name is required." } };
  }
  if (!checkPadletContent(name, { checkEmoji: true }).ok || !checkPadletContent(promptText, { checkEmoji: true }).ok) {
    return { status: 400, body: { ok: false, error: KIND_LANGUAGE_WARNING } };
  }

  const ins = await db
    .prepare(
      `INSERT INTO padlet_templates (
        name, prompt_text, theme_id, layout_type,
        columns_json, starters_json, vocab_json, settings_json,
        created_by, created_ms
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    )
    .bind(
      name,
      promptText,
      themeId,
      layoutType,
      JSON.stringify(columns),
      JSON.stringify(starters),
      JSON.stringify(vocab),
      JSON.stringify(settings),
      adminUser.login_id,
      nowMs
    )
    .run();

  const newId = Number(ins?.meta?.last_row_id || 0);
  return {
    status: 201,
    body: {
      ok: true,
      template: {
        id: newId,
        name,
        prompt_text: promptText,
        theme_id: themeId,
        layout_type: layoutType,
        columns,
        starters,
        vocab,
        settings,
        created_by: adminUser.login_id,
        created_ms: nowMs
      }
    }
  };
}

export async function createPadletPost(db, user, payload = {}, nowMs = Date.now()) {
  await ensurePadletReady(db);

  const boardId = Number(payload.boardId);
  if (!Number.isInteger(boardId) || boardId <= 0) {
    return { status: 400, body: { ok: false, error: "Invalid board ID." } };
  }

  const bodyText = typeof payload.bodyText === "string" ? payload.bodyText.trim() : "";
  if (!bodyText) {
    return { status: 400, body: { ok: false, error: "Please write your sentence before posting." } };
  }
  if (bodyText.length > 600) {
    return { status: 400, body: { ok: false, error: "Notes must be 600 characters or fewer." } };
  }

  // CRITICAL: Run trilingual profanity & emoji check FIRST and apply 50-coin student penalty if triggered
  const contentCheck = checkPadletContent(bodyText, { checkEmoji: true });
  if (!contentCheck.ok) {
    return applyStudentProfanityOrEmojiPenalty(db, user, nowMs);
  }

  const boardRow = await db.prepare("SELECT * FROM padlet_boards WHERE id = ?").bind(boardId).first();
  if (!boardRow) {
    return { status: 404, body: { ok: false, error: "Board not found." } };
  }
  const board = formatBoardRow(boardRow);
  const staff = isStaffUser(user);

  if (!staff) {
    const studentCls = normalizeClassName(user.class, "4A");
    if (board.class_name.toUpperCase() !== studentCls) {
      return { status: 403, body: { ok: false, error: "You can only post to your own class pinboard." } };
    }
    if (board.status !== "open") {
      return { status: 403, body: { ok: false, error: "This pinboard is currently locked by your teacher." } };
    }
  }

  if (!staff && board.max_posts_per_student > 0) {
    const existingCountRow = await db
      .prepare(
        "SELECT COUNT(*) AS cnt FROM padlet_posts WHERE board_id = ? AND LOWER(author_login_id) = LOWER(?) AND status IN ('approved', 'pending')"
      )
      .bind(boardId, user.login_id)
      .first();
    const myCnt = Number(existingCountRow?.cnt || 0);
    if (myCnt >= board.max_posts_per_student) {
      return {
        status: 409,
        body: {
          ok: false,
          error: `Post limit reached (${board.max_posts_per_student} per student on this board).`
        }
      };
    }
  }

  let comicRow = 0;
  let columnIndex = 0;
  if (board.layout_type === "split_2") {
    columnIndex = clampInt(payload.columnIndex, 0, 1, 0);
  } else if (board.layout_type === "columns") {
    const maxCol = Math.max(0, board.columns.length - 1);
    columnIndex = clampInt(payload.columnIndex, 0, maxCol, 0);
  } else if (board.layout_type === "comic_4") {
    comicRow = clampInt(payload.comicRow, 0, 25, 0);
    columnIndex = clampInt(payload.columnIndex, 0, 3, 0);
    const slotTaken = await db
      .prepare(
        "SELECT id FROM padlet_posts WHERE board_id = ? AND comic_row = ? AND column_index = ? AND status IN ('approved', 'pending') LIMIT 1"
      )
      .bind(boardId, comicRow, columnIndex)
      .first();
    if (slotTaken) {
      return {
        status: 409,
        body: { ok: false, error: "Another classmate just claimed that comic panel! Try an open panel." }
      };
    }
  }

  const [profile, ownedIds] = await Promise.all([
    getUserProfile(db, user.login_id),
    getUserOwnedIds(db, user.login_id)
  ]);

  let noteStyle = profile.equipped_note_style || DEFAULT_NOTE_STYLE;
  if (typeof payload.noteStyle === "string" && payload.noteStyle.trim()) {
    const reqStyle = payload.noteStyle.trim();
    if (reqStyle === DEFAULT_NOTE_STYLE || (NOTE_STYLE_BY_ID[reqStyle] && ownedIds.includes(reqStyle))) {
      noteStyle = reqStyle;
    }
  }

  const cardColor = PADLET_CARD_COLORS.includes(payload.cardColor) ? payload.cardColor : PADLET_CARD_COLORS[0];
  const imageUrl = sanitizeImageUrl(payload.imageUrl);
  const imageThumbUrl = sanitizeImageUrl(payload.imageThumbUrl) || imageUrl;

  const defaultFormat = imageUrl ? "polaroid_frame" : staff ? "holo_vip" : "classic_sticky";
  const reqFormat = typeof payload.noteFormat === "string" ? payload.noteFormat.trim().toLowerCase() : "";
  const noteFormat = PINBOARD_NOTE_FORMATS.includes(reqFormat) ? reqFormat : defaultFormat;

  const reqFastener = typeof payload.fastenerType === "string" ? payload.fastenerType.trim().toLowerCase() : "";
  const fastenerType = PINBOARD_FASTENERS.includes(reqFastener)
    ? reqFastener
    : PINBOARD_FASTENERS[Math.floor((nowMs + boardId) % PINBOARD_FASTENERS.length)];

  const posX = Number.isFinite(Number(payload.posX)) ? Math.max(-2400, Math.min(2400, Number(payload.posX))) : 0;
  const posY = Number.isFinite(Number(payload.posY)) ? Math.max(-1800, Math.min(1800, Number(payload.posY))) : 0;
  const rotation = Number.isFinite(Number(payload.rotation))
    ? Math.max(-12, Math.min(12, Number(payload.rotation)))
    : Number((((((nowMs % 61) / 60) * 6) - 3)).toFixed(2));

  const analysis = analyzePostVocabulary(bodyText, board.vocab);
  const postStatus = !board.require_post_approval || staff ? "approved" : "pending";
  const authorClass = staff ? board.class_name : normalizeClassName(user.class, board.class_name);
  const authorPet = profile.equipped_pet || "";

  const ins = await db
    .prepare(
      `INSERT INTO padlet_posts (
        board_id, comic_row, column_index,
        author_login_id, author_display_name, author_class,
        author_pet, author_note_style, note_format, fastener_type, card_color,
        body_text, image_url, image_thumb_url,
        pos_x, pos_y, rotation,
        is_golden_pin, is_hall_of_fame, vocab_matched, word_wizard,
        status, likes_count, created_ms
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, 0, ?, ?, ?, 0, ?)`
    )
    .bind(
      boardId,
      comicRow,
      columnIndex,
      user.login_id,
      user.display_name || user.login_id,
      authorClass,
      authorPet,
      noteStyle,
      noteFormat,
      fastenerType,
      cardColor,
      bodyText,
      imageUrl,
      imageThumbUrl,
      posX,
      posY,
      rotation,
      analysis.vocabMatched,
      analysis.wordWizard,
      postStatus,
      nowMs
    )
    .run();

  const postId = Number(ins?.meta?.last_row_id || 0);
  if (comicRow + 1 > board.comic_rows) {
    await db
      .prepare("UPDATE padlet_boards SET comic_rows = MAX(comic_rows, ?), updated_ms = ? WHERE id = ?")
      .bind(comicRow + 1, nowMs, boardId)
      .run();
  }

  const createdPost = {
    id: postId,
    board_id: boardId,
    comic_row: comicRow,
    column_index: columnIndex,
    author_login_id: user.login_id,
    author_display_name: user.display_name || user.login_id,
    author_class: authorClass,
    author_class_number: user.class_number ?? null,
    author_role: user.role || "student",
    author_tag: formatPinboardAuthorTag({
      displayName: user.display_name || user.login_id,
      classNumber: user.class_number,
      role: user.role,
      authorClass: user.class
    }),
    author_pet: authorPet,
    author_note_style: noteStyle,
    note_format: noteFormat,
    fastener_type: fastenerType,
    card_color: cardColor,
    body_text: bodyText,
    image_url: imageUrl,
    image_thumb_url: imageThumbUrl,
    pos_x: posX,
    pos_y: posY,
    rotation,
    is_golden_pin: 0,
    is_hall_of_fame: 0,
    vocab_matched: analysis.vocabMatched,
    word_wizard: analysis.wordWizard,
    status: postStatus,
    likes_count: 0,
    likedByMe: false,
    reactions: { star: 0, applause: 0, lightbulb: 0, heart: 0 },
    myReactions: [],
    isOwn: true,
    sealed: false,
    created_ms: nowMs,
    comments: []
  };

  let reward = { totalCoins: 0, totalBonds: 0, bondClass: null, latestPoints: user.points ?? 0 };
  if (postStatus === "approved" && !staff) {
    reward = await grantApprovedPostRewards(db, board, createdPost, { includeGolden: false }, nowMs);
  }

  return {
    status: 201,
    body: {
      ok: true,
      boardId,
      post: createdPost,
      analysis,
      coinsAwarded: reward.totalCoins,
      bondsAwarded: reward.totalBonds,
      bondClass: reward.bondClass,
      points: reward.latestPoints ?? (user.points ?? 0)
    }
  };
}

export async function moderatePadletItem(db, adminUser, payload = {}, nowMs = Date.now()) {
  await ensurePadletReady(db);
  const action = typeof payload.action === "string" ? payload.action.trim().toLowerCase() : "";

  if (action === "approve_comment" || action === "reject_comment" || action === "delete_comment") {
    const commentId = Number(payload.commentId);
    if (!Number.isInteger(commentId) || commentId <= 0) {
      return { status: 400, body: { ok: false, error: "Invalid comment ID." } };
    }
    const cRow = await db.prepare("SELECT * FROM padlet_comments WHERE id = ?").bind(commentId).first();
    if (!cRow) {
      return { status: 404, body: { ok: false, error: "Comment not found." } };
    }
    if (action === "approve_comment") {
      await db.prepare("UPDATE padlet_comments SET status = 'approved' WHERE id = ?").bind(commentId).run();
    } else {
      await db.prepare("DELETE FROM padlet_comments WHERE id = ?").bind(commentId).run();
    }
    return {
      status: 200,
      body: { ok: true, action, commentId, boardId: Number(cRow.board_id) }
    };
  }

  if (action === "approve_all") {
    const boardId = Number(payload.boardId);
    if (!Number.isInteger(boardId) || boardId <= 0) {
      return { status: 400, body: { ok: false, error: "Invalid board ID." } };
    }
    const boardRow = await db.prepare("SELECT * FROM padlet_boards WHERE id = ?").bind(boardId).first();
    if (!boardRow) {
      return { status: 404, body: { ok: false, error: "Board not found." } };
    }
    const board = formatBoardRow(boardRow);
    const { results: pendingRows } = await db
      .prepare("SELECT * FROM padlet_posts WHERE board_id = ? AND status = 'pending'")
      .bind(boardId)
      .all();

    await db.batch([
      db.prepare("UPDATE padlet_posts SET status = 'approved' WHERE board_id = ? AND status = 'pending'").bind(boardId),
      db.prepare("UPDATE padlet_comments SET status = 'approved' WHERE board_id = ? AND status = 'pending'").bind(boardId),
      db.prepare("UPDATE padlet_boards SET updated_ms = ? WHERE id = ?").bind(nowMs, boardId)
    ]);

    const bondClasses = new Set();
    for (const p of pendingRows || []) {
      const r = await grantApprovedPostRewards(db, board, p, { includeGolden: false }, nowMs);
      if (r.bondClass) bondClasses.add(r.bondClass);
    }

    return {
      status: 200,
      body: {
        ok: true,
        action: "approve_all",
        boardId,
        approvedPostsCount: (pendingRows || []).length,
        bondClasses: Array.from(bondClasses)
      }
    };
  }

  const postId = Number(payload.postId);
  if (!Number.isInteger(postId) || postId <= 0) {
    return { status: 400, body: { ok: false, error: "Invalid post ID." } };
  }

  const postRow = await db.prepare("SELECT * FROM padlet_posts WHERE id = ?").bind(postId).first();
  if (!postRow) {
    return { status: 404, body: { ok: false, error: "Post not found." } };
  }
  const boardId = Number(postRow.board_id);
  const boardRow = await db.prepare("SELECT * FROM padlet_boards WHERE id = ?").bind(boardId).first();
  const board = boardRow ? formatBoardRow(boardRow) : { id: boardId, title: "Class Pinboard", reward_coins: 10 };

  if (action === "approve" || action === "approve_golden") {
    const makeGolden = action === "approve_golden" ? 1 : Number(postRow.is_golden_pin) === 1 ? 1 : 0;
    await db
      .prepare("UPDATE padlet_posts SET status = 'approved', is_golden_pin = ? WHERE id = ?")
      .bind(makeGolden, postId)
      .run();
    const reward = await grantApprovedPostRewards(
      db,
      board,
      { ...postRow, is_golden_pin: makeGolden },
      { includeGolden: makeGolden === 1 },
      nowMs
    );
    return {
      status: 200,
      body: {
        ok: true,
        action,
        postId,
        boardId,
        isGoldenPin: makeGolden,
        coinsAwarded: reward.totalCoins,
        bondsAwarded: reward.totalBonds,
        bondClass: reward.bondClass
      }
    };
  }

  if (action === "reject" || action === "delete_post") {
    const wasHof = Number(postRow.is_hall_of_fame) === 1;
    await db.batch([
      db.prepare("DELETE FROM padlet_likes WHERE post_id = ?").bind(postId),
      db.prepare("DELETE FROM padlet_reactions WHERE post_id = ?").bind(postId),
      db.prepare("DELETE FROM padlet_comments WHERE post_id = ?").bind(postId),
      db.prepare("DELETE FROM padlet_posts WHERE id = ?").bind(postId)
    ]);
    return {
      status: 200,
      body: { ok: true, action, postId, boardId, purgeHof: wasHof }
    };
  }

  if (action === "golden_pin") {
    const nextVal =
      payload.value !== undefined ? (payload.value ? 1 : 0) : Number(postRow.is_golden_pin) === 1 ? 0 : 1;
    await db
      .prepare("UPDATE padlet_posts SET is_golden_pin = ?, status = 'approved' WHERE id = ?")
      .bind(nextVal, postId)
      .run();
    let reward = { totalCoins: 0, totalBonds: 0, bondClass: null };
    if (nextVal === 1) {
      reward = await grantApprovedPostRewards(
        db,
        board,
        { ...postRow, is_golden_pin: 1 },
        { includeGolden: true },
        nowMs
      );
    }
    return {
      status: 200,
      body: {
        ok: true,
        action,
        postId,
        boardId,
        isGoldenPin: nextVal,
        purgeHof: Number(postRow.is_hall_of_fame) === 1,
        coinsAwarded: reward.totalCoins,
        bondsAwarded: reward.totalBonds,
        bondClass: reward.bondClass
      }
    };
  }

  if (action === "hall_of_fame") {
    const nextVal =
      payload.value !== undefined ? (payload.value ? 1 : 0) : Number(postRow.is_hall_of_fame) === 1 ? 0 : 1;
    await db
      .prepare("UPDATE padlet_posts SET is_hall_of_fame = ?, status = 'approved' WHERE id = ?")
      .bind(nextVal, postId)
      .run();
    return {
      status: 200,
      body: {
        ok: true,
        action,
        postId,
        boardId,
        isHallOfFame: nextVal,
        purgeHof: true
      }
    };
  }

  return { status: 400, body: { ok: false, error: "Unsupported moderation action." } };
}

export async function togglePadletLike(db, user, payload = {}) {
  await ensurePadletReady(db);
  const postId = Number(payload.postId);
  if (!Number.isInteger(postId) || postId <= 0) {
    return { status: 400, body: { ok: false, error: "Invalid post ID." } };
  }

  const postRow = await db
    .prepare(
      `SELECT p.id, p.board_id, p.status, p.is_hall_of_fame, b.allow_likes, b.class_name
       FROM padlet_posts p
       LEFT JOIN padlet_boards b ON b.id = p.board_id
       WHERE p.id = ?`
    )
    .bind(postId)
    .first();

  if (!postRow || postRow.status !== "approved") {
    return { status: 404, body: { ok: false, error: "Approved note not found." } };
  }
  if (Number(postRow.allow_likes) === 0 && !isStaffUser(user)) {
    return { status: 403, body: { ok: false, error: "Likes are turned off on this board." } };
  }

  const existing = await db
    .prepare("SELECT 1 FROM padlet_likes WHERE post_id = ? AND LOWER(login_id) = LOWER(?)")
    .bind(postId, user.login_id)
    .first();

  let liked = false;
  if (existing) {
    await db
      .prepare("DELETE FROM padlet_likes WHERE post_id = ? AND LOWER(login_id) = LOWER(?)")
      .bind(postId, user.login_id)
      .run();
    liked = false;
  } else {
    await db
      .prepare("INSERT OR IGNORE INTO padlet_likes (post_id, login_id) VALUES (?, ?)")
      .bind(postId, user.login_id)
      .run();
    liked = true;
  }

  const cntRow = await db
    .prepare("SELECT COUNT(*) AS cnt FROM padlet_likes WHERE post_id = ?")
    .bind(postId)
    .first();
  const likesCount = Number(cntRow?.cnt || 0);

  await db.prepare("UPDATE padlet_posts SET likes_count = ? WHERE id = ?").bind(likesCount, postId).run();

  return {
    status: 200,
    body: {
      ok: true,
      postId,
      boardId: Number(postRow.board_id),
      purgeHof: Number(postRow.is_hall_of_fame) === 1,
      liked,
      likesCount
    }
  };
}

export async function createPadletComment(db, user, payload = {}, nowMs = Date.now()) {
  await ensurePadletReady(db);
  const postId = Number(payload.postId);
  if (!Number.isInteger(postId) || postId <= 0) {
    return { status: 400, body: { ok: false, error: "Invalid post ID." } };
  }

  const bodyText = typeof payload.bodyText === "string" ? payload.bodyText.trim() : "";
  if (!bodyText) {
    return { status: 400, body: { ok: false, error: "Please write a kind comment or choose a praise chip." } };
  }
  if (bodyText.length > 160) {
    return { status: 400, body: { ok: false, error: "Comments must be 160 characters or fewer." } };
  }

  // CRITICAL: Run trilingual profanity & emoji check FIRST and apply 50-coin student penalty if triggered
  const contentCheck = checkPadletContent(bodyText, { checkEmoji: true });
  if (!contentCheck.ok) {
    return applyStudentProfanityOrEmojiPenalty(db, user, nowMs);
  }

  const postRow = await db
    .prepare(
      `SELECT p.id, p.board_id, p.status, b.allow_comments, b.require_comment_approval, b.class_name, b.status AS board_status
       FROM padlet_posts p
       INNER JOIN padlet_boards b ON b.id = p.board_id
       WHERE p.id = ?`
    )
    .bind(postId)
    .first();

  if (!postRow || postRow.status !== "approved") {
    return { status: 404, body: { ok: false, error: "Approved note not found." } };
  }

  const staff = isStaffUser(user);
  if (!staff) {
    if (Number(postRow.allow_comments) === 0) {
      return { status: 403, body: { ok: false, error: "Comments are turned off on this board." } };
    }
    const studentCls = normalizeClassName(user.class, "4A");
    if (String(postRow.class_name || "").toUpperCase() !== studentCls) {
      return { status: 403, body: { ok: false, error: "You can only comment on your own class pinboard." } };
    }
    if (postRow.board_status === "saved") {
      return { status: 403, body: { ok: false, error: "This pinboard is archived." } };
    }
  }

  const isGuidedChip = GUIDED_PRAISE_SET.has(bodyText);
  const commentStatus =
    staff || isGuidedChip || Number(postRow.require_comment_approval) === 0 ? "approved" : "pending";
  const boardId = Number(postRow.board_id);

  const ins = await db
    .prepare(
      `INSERT INTO padlet_comments (
        post_id, board_id, author_login_id, author_display_name, body_text, status, created_ms
      ) VALUES (?, ?, ?, ?, ?, ?, ?)`
    )
    .bind(postId, boardId, user.login_id, user.display_name || user.login_id, bodyText, commentStatus, nowMs)
    .run();

  const commentId = Number(ins?.meta?.last_row_id || 0);
  return {
    status: 201,
    body: {
      ok: true,
      boardId,
      postId,
      comment: {
        id: commentId,
        post_id: postId,
        author_display_name: user.display_name || user.login_id,
        author_class_number: user.class_number ?? null,
        body_text: bodyText,
        status: commentStatus,
        isOwn: true,
        created_ms: nowMs
      }
    }
  };
}

export async function claimPadletMinigameReward(db, user, payload = {}, nowMs = Date.now()) {
  await ensurePadletReady(db);
  const boardId = Number(payload.boardId);
  if (!Number.isInteger(boardId) || boardId <= 0) {
    return { status: 400, body: { ok: false, error: "Invalid board ID." } };
  }

  const boardRow = await db.prepare("SELECT id, title, class_name FROM padlet_boards WHERE id = ?").bind(boardId).first();
  if (!boardRow) {
    return { status: 404, body: { ok: false, error: "Board not found." } };
  }

  const cntRow = await db
    .prepare("SELECT COUNT(*) AS cnt FROM padlet_posts WHERE board_id = ? AND status = 'approved'")
    .bind(boardId)
    .first();
  if (Number(cntRow?.cnt || 0) < 4) {
    return {
      status: 400,
      body: { ok: false, error: "At least 4 approved notes are needed to play the board review game." }
    };
  }

  if (isStaffUser(user)) {
    return {
      status: 200,
      body: {
        ok: true,
        alreadyClaimed: false,
        coinsAwarded: 0,
        bondsAwarded: 0,
        points: user.points ?? 0,
        message: "Teacher preview complete!"
      }
    };
  }

  const reward = await grantPadletRewardByLoginId(
    db,
    user.login_id,
    {
      runId: `padlet-minigame-${boardId}`,
      gameKey: "padlet_minigame",
      coins: MINIGAME_REWARD,
      bonds: MINIGAME_REWARD,
      label: `Pinboard Review Game (${boardRow.title})`
    },
    nowMs
  );

  if (!reward.awarded) {
    return {
      status: 200,
      body: {
        ok: true,
        alreadyClaimed: true,
        coinsAwarded: 0,
        bondsAwarded: 0,
        points: reward.points ?? (user.points ?? 0),
        message: "Board game reward already claimed for this pinboard. Great practice!"
      }
    };
  }

  return {
    status: 200,
    body: {
      ok: true,
      alreadyClaimed: false,
      coinsAwarded: reward.coinsAwarded,
      bondsAwarded: reward.bondsAwarded,
      bondClass: reward.bondClass,
      points: reward.points ?? (user.points ?? 0),
      message: `+${reward.coinsAwarded} Coins and +${reward.bondsAwarded} DEFEND! Bonds earned!`
    }
  };
}

export function validateKidSafeImageQuery(rawQuery) {
  const q = typeof rawQuery === "string" ? rawQuery.trim() : "";
  if (!q || q.length < 2) {
    return { ok: false, error: "Enter at least 2 letters to search for a picture." };
  }
  if (q.length > 60) {
    return { ok: false, error: "Search query is too long." };
  }

  const check = checkPadletContent(q, { checkEmoji: true });
  if (!check.ok) {
    return { ok: false, blocked: true, error: "Please use kind, classroom-appropriate words." };
  }

  const lower = q.toLowerCase();
  for (const term of IMAGE_SAFETY_BLOCK_TERMS) {
    const rx = new RegExp(`\\b${escapeRegex(term)}s?\\b`, "i");
    if (rx.test(lower)) {
      return { ok: false, blocked: true, error: "Please use kind, classroom-appropriate words." };
    }
  }

  return { ok: true, normalizedQuery: q.replace(/\s+/g, " ") };
}

function isResultTitleSafe(title) {
  const t = String(title || "");
  if (!checkPadletContent(t, { checkEmoji: false }).ok) return false;
  const lower = t.toLowerCase();
  for (const term of IMAGE_SAFETY_BLOCK_TERMS) {
    if (new RegExp(`\\b${escapeRegex(term)}s?\\b`, "i").test(lower)) return false;
  }
  return true;
}

export async function fetchKidSafeImages(normalizedQuery, env) {
  const cseKey = typeof env?.GOOGLE_CSE_KEY === "string" ? env.GOOGLE_CSE_KEY.trim() : "";
  const cseCx = typeof env?.GOOGLE_CSE_CX === "string" ? env.GOOGLE_CSE_CX.trim() : "";

  if (cseKey && cseCx) {
    try {
      const cseUrl = new URL("https://www.googleapis.com/customsearch/v1");
      cseUrl.searchParams.set("key", cseKey);
      cseUrl.searchParams.set("cx", cseCx);
      cseUrl.searchParams.set("searchType", "image");
      cseUrl.searchParams.set("safe", "active");
      cseUrl.searchParams.set("num", "10");
      cseUrl.searchParams.set("q", `${normalizedQuery} clipart OR photo`);

      const res = await fetch(cseUrl.toString(), {
        headers: { Accept: "application/json" }
      });
      if (res.ok) {
        const data = await res.json();
        const results = [];
        for (const item of data?.items || []) {
          const imageUrl = sanitizeImageUrl(item?.link);
          const thumbUrl = sanitizeImageUrl(item?.image?.thumbnailLink) || imageUrl;
          const title = String(item?.title || normalizedQuery).replace(/<[^>]*>/g, "").trim().slice(0, 80);
          if (!imageUrl || !isResultTitleSafe(title)) continue;
          results.push({
            title,
            imageUrl,
            thumbUrl,
            width: Number(item?.image?.width) || 320,
            height: Number(item?.image?.height) || 240
          });
        }
        if (results.length > 0) {
          return { ok: true, source: "google_cse", query: normalizedQuery, results };
        }
      }
    } catch {
      // Fall through to Wikimedia Commons safe educational fallback
    }
  }

  // Automatic Wikimedia Commons safe educational fallback
  try {
    const wikiUrl = new URL("https://commons.wikimedia.org/w/api.php");
    wikiUrl.searchParams.set("action", "query");
    wikiUrl.searchParams.set("generator", "search");
    wikiUrl.searchParams.set("gsrnamespace", "6");
    wikiUrl.searchParams.set("gsrsearch", `${normalizedQuery} filetype:bitmap`);
    wikiUrl.searchParams.set("gsrlimit", "18");
    wikiUrl.searchParams.set("prop", "imageinfo");
    wikiUrl.searchParams.set("iiprop", "url|mime|dimensions");
    wikiUrl.searchParams.set("iiurlwidth", "420");
    wikiUrl.searchParams.set("format", "json");
    wikiUrl.searchParams.set("origin", "*");

    const res = await fetch(wikiUrl.toString(), {
      headers: {
        Accept: "application/json",
        "User-Agent": "FunEngGamesPrimaryClassroomHub/1.0 (https://funenggames.uk)"
      }
    });
    if (res.ok) {
      const data = await res.json();
      const pages = Object.values(data?.query?.pages || {});
      const allowedMimes = new Set(["image/jpeg", "image/png", "image/webp", "image/gif"]);
      const results = [];
      for (const p of pages) {
        const info = p?.imageinfo?.[0];
        if (!info || !allowedMimes.has(String(info.mime || "").toLowerCase())) continue;
        const rawTitle = String(p.title || "")
          .replace(/^File:/i, "")
          .replace(/\.[a-z0-9]{2,5}$/i, "")
          .replace(/[_-]+/g, " ")
          .trim()
          .slice(0, 80);
        if (!isResultTitleSafe(rawTitle)) continue;
        const thumbUrl = sanitizeImageUrl(info.thumburl) || sanitizeImageUrl(info.url);
        const imageUrl = sanitizeImageUrl(info.thumburl) || sanitizeImageUrl(info.url);
        if (!imageUrl || !thumbUrl) continue;
        results.push({
          title: rawTitle || normalizedQuery,
          imageUrl,
          thumbUrl,
          width: Number(info.thumbwidth || info.width) || 320,
          height: Number(info.thumbheight || info.height) || 240
        });
        if (results.length >= 12) break;
      }
      return { ok: true, source: "wikimedia", query: normalizedQuery, results };
    }
  } catch {
    // Ignore external network errors and return clean empty array
  }

  return { ok: true, source: "fallback", query: normalizedQuery, results: [] };
}

/* =========================================================
   STANDALONE /PINBOARD CLASS SESSIONS, SPOTLIGHT & REACTIONS
   ========================================================= */

const STALE_PINBOARD_SESSION_TTL_MS = 6 * 3600 * 1000;

export async function startPinboardSession(db, adminUser, payload = {}, nowMs = Date.now()) {
  await ensurePadletReady(db);
  if (!isStaffUser(adminUser)) {
    return { status: 403, body: { ok: false, error: "Only teachers can start a Pinboard session." } };
  }

  const targetClasses = resolveTargetClasses(payload);
  const themeId = normalizePinboardTheme(payload.themeId, "cork_studio");
  const requestedBoardId = Number(payload.boardId || 0);
  const rawTitle = typeof payload.title === "string" ? payload.title.trim().slice(0, 90) : "";
  const rawPrompt = typeof payload.promptText === "string" ? payload.promptText.trim().slice(0, 280) : "";

  if (rawTitle && !checkPadletContent(rawTitle, { checkEmoji: true }).ok) {
    return { status: 400, body: { ok: false, error: KIND_LANGUAGE_WARNING } };
  }
  if (rawPrompt && !checkPadletContent(rawPrompt, { checkEmoji: true }).ok) {
    return { status: 400, body: { ok: false, error: KIND_LANGUAGE_WARNING } };
  }

  const requirePostApproval =
    payload.requirePostApproval === undefined
      ? 0
      : payload.requirePostApproval === false || Number(payload.requirePostApproval) === 0
        ? 0
        : 1;

  const sessions = [];
  const boards = [];

  for (const cls of targetClasses) {
    let boardRow = null;

    if (targetClasses.length === 1 && Number.isInteger(requestedBoardId) && requestedBoardId > 0) {
      const candidate = await db.prepare("SELECT * FROM padlet_boards WHERE id = ?").bind(requestedBoardId).first();
      if (candidate && String(candidate.class_name || "").toUpperCase() === cls) {
        boardRow = candidate;
      }
    }

    if (!boardRow && !payload.createNew) {
      boardRow = await db
        .prepare(
          "SELECT * FROM padlet_boards WHERE class_name = ? AND status = 'open' ORDER BY updated_ms DESC LIMIT 1"
        )
        .bind(cls)
        .first();
    }

    if (boardRow) {
      const nextTitle = rawTitle || boardRow.title;
      const nextPrompt = rawPrompt || boardRow.prompt_text || "";
      await db
        .prepare(
          "UPDATE padlet_boards SET title = ?, prompt_text = ?, theme_id = ?, status = 'open', updated_ms = ? WHERE id = ?"
        )
        .bind(nextTitle, nextPrompt, themeId, nowMs, boardRow.id)
        .run();
      boardRow = await db.prepare("SELECT * FROM padlet_boards WHERE id = ?").bind(boardRow.id).first();
    } else {
      const title = rawTitle || `${cls} Class Pinboard`;
      const insBoard = await db
        .prepare(
          `INSERT INTO padlet_boards (
            class_name, title, prompt_text, theme_id, layout_type,
            columns_json, starters_json, vocab_json, mystery_reveal,
            max_posts_per_student, status, require_post_approval,
            allow_likes, allow_comments, require_comment_approval,
            reward_coins, comic_rows, spotlight_post_id, created_by, created_ms, updated_ms
          ) VALUES (?, ?, ?, ?, 'wall', '[]', '[]', '[]', 0, 0, 'open', ?, 1, 1, 0, 10, 1, 0, ?, ?, ?)`
        )
        .bind(cls, title, rawPrompt, themeId, requirePostApproval, adminUser.login_id, nowMs, nowMs)
        .run();
      const newBoardId = Number(insBoard?.meta?.last_row_id || 0);
      boardRow = await db.prepare("SELECT * FROM padlet_boards WHERE id = ?").bind(newBoardId).first();
    }

    const formattedBoard = formatBoardRow(boardRow);
    boards.push(formattedBoard);

    await db
      .prepare("UPDATE pinboard_sessions SET status = 'ended', ended_ms = ? WHERE class_name = ? AND status = 'active'")
      .bind(nowMs, cls)
      .run();

    const insSess = await db
      .prepare(
        `INSERT INTO pinboard_sessions (
          class_name, board_id, theme_id, spotlight_post_id, status, started_by, started_ms, ended_ms
        ) VALUES (?, ?, ?, ?, 'active', ?, ?, 0)`
      )
      .bind(cls, formattedBoard.id, themeId, formattedBoard.spotlight_post_id || 0, adminUser.login_id, nowMs)
      .run();

    sessions.push({
      id: Number(insSess?.meta?.last_row_id || 0),
      class_name: cls,
      board_id: formattedBoard.id,
      board_title: formattedBoard.title,
      theme_id: themeId,
      spotlight_post_id: formattedBoard.spotlight_post_id || 0,
      status: "active",
      started_by: adminUser.login_id,
      started_ms: nowMs
    });
  }

  return {
    status: 200,
    body: {
      ok: true,
      classes: targetClasses,
      session: sessions[0] || null,
      sessions,
      board: boards[0] || null,
      boards
    }
  };
}

export async function endPinboardSession(db, adminUser, payload = {}, nowMs = Date.now()) {
  await ensurePadletReady(db);
  if (!isStaffUser(adminUser)) {
    return { status: 403, body: { ok: false, error: "Only teachers can end a Pinboard session." } };
  }

  const boardId = Number(payload.boardId || 0);
  const sessionId = Number(payload.sessionId || 0);
  const endAll = payload.all === true;

  let affectedRows = [];
  if (sessionId > 0) {
    const row = await db.prepare("SELECT * FROM pinboard_sessions WHERE id = ? AND status = 'active'").bind(sessionId).first();
    if (row) affectedRows = [row];
    await db.prepare("UPDATE pinboard_sessions SET status = 'ended', ended_ms = ? WHERE id = ?").bind(nowMs, sessionId).run();
  } else if (boardId > 0 && !Array.isArray(payload.classes)) {
    const { results } = await db
      .prepare("SELECT * FROM pinboard_sessions WHERE board_id = ? AND status = 'active'")
      .bind(boardId)
      .all();
    affectedRows = results || [];
    await db
      .prepare("UPDATE pinboard_sessions SET status = 'ended', ended_ms = ? WHERE board_id = ? AND status = 'active'")
      .bind(nowMs, boardId)
      .run();
  } else if (endAll) {
    const { results } = await db.prepare("SELECT * FROM pinboard_sessions WHERE status = 'active'").all();
    affectedRows = results || [];
    await db.prepare("UPDATE pinboard_sessions SET status = 'ended', ended_ms = ? WHERE status = 'active'").bind(nowMs).run();
  } else {
    const targetClasses = resolveTargetClasses(payload);
    for (const cls of targetClasses) {
      const { results } = await db
        .prepare("SELECT * FROM pinboard_sessions WHERE class_name = ? AND status = 'active'")
        .bind(cls)
        .all();
      affectedRows.push(...(results || []));
      await db
        .prepare("UPDATE pinboard_sessions SET status = 'ended', ended_ms = ? WHERE class_name = ? AND status = 'active'")
        .bind(nowMs, cls)
        .run();
    }
  }

  const endedClasses = Array.from(new Set(affectedRows.map((r) => String(r.class_name || "").toUpperCase()).filter(Boolean)));
  const endedBoardIds = Array.from(new Set(affectedRows.map((r) => Number(r.board_id)).filter((n) => n > 0)));

  return {
    status: 200,
    body: {
      ok: true,
      endedCount: affectedRows.length,
      endedClasses,
      endedBoardIds
    }
  };
}

export async function getActivePinboardSessionSnapshot(db, classKey = "", nowMs = Date.now()) {
  await ensurePadletReady(db);
  const cutoffMs = nowMs - STALE_PINBOARD_SESSION_TTL_MS;
  await db
    .prepare("UPDATE pinboard_sessions SET status = 'ended', ended_ms = ? WHERE status = 'active' AND started_ms < ?")
    .bind(nowMs, cutoffMs)
    .run();

  const key = String(classKey || "").trim().toUpperCase();
  if (!key || key === "ALL") {
    return { active: false, session: null, sessions: [] };
  }

  if (key === "STAFF") {
    const { results } = await db
      .prepare(
        `SELECT s.*, b.title AS board_title, b.prompt_text AS board_prompt
         FROM pinboard_sessions s
         LEFT JOIN padlet_boards b ON b.id = s.board_id
         WHERE s.status = 'active'
         ORDER BY s.started_ms DESC`
      )
      .all();
    const sessions = (results || []).map((r) => ({
      id: Number(r.id),
      class_name: r.class_name,
      board_id: Number(r.board_id),
      board_title: r.board_title || `${r.class_name} Class Pinboard`,
      board_prompt: r.board_prompt || "",
      theme_id: normalizePinboardTheme(r.theme_id, "cork_studio"),
      spotlight_post_id: Math.max(0, Number(r.spotlight_post_id) || 0),
      started_by: r.started_by || "",
      started_ms: Number(r.started_ms) || 0
    }));
    return {
      active: sessions.length > 0,
      session: sessions[0] || null,
      sessions
    };
  }

  if (!PADLET_ADMIN_CLASSES.includes(key)) {
    return { active: false, session: null, sessions: [] };
  }

  const row = await db
    .prepare(
      `SELECT s.*, b.title AS board_title, b.prompt_text AS board_prompt
       FROM pinboard_sessions s
       LEFT JOIN padlet_boards b ON b.id = s.board_id
       WHERE s.class_name = ? AND s.status = 'active'
       ORDER BY s.started_ms DESC LIMIT 1`
    )
    .bind(key)
    .first();

  if (!row) {
    return { active: false, session: null, sessions: [] };
  }

  const session = {
    id: Number(row.id),
    class_name: row.class_name,
    board_id: Number(row.board_id),
    board_title: row.board_title || `${row.class_name} Class Pinboard`,
    board_prompt: row.board_prompt || "",
    theme_id: normalizePinboardTheme(row.theme_id, "cork_studio"),
    spotlight_post_id: Math.max(0, Number(row.spotlight_post_id) || 0),
    started_by: row.started_by || "",
    started_ms: Number(row.started_ms) || 0
  };

  return {
    active: true,
    session,
    sessions: [session]
  };
}

export async function setPinboardSpotlight(db, adminUser, payload = {}, nowMs = Date.now()) {
  await ensurePadletReady(db);
  if (!isStaffUser(adminUser)) {
    return { status: 403, body: { ok: false, error: "Only teachers can spotlight notes or change class themes." } };
  }

  const boardId = Number(payload.boardId || 0);
  if (!Number.isInteger(boardId) || boardId <= 0) {
    return { status: 400, body: { ok: false, error: "Invalid board ID." } };
  }

  const boardRow = await db.prepare("SELECT * FROM padlet_boards WHERE id = ?").bind(boardId).first();
  if (!boardRow) {
    return { status: 404, body: { ok: false, error: "Board not found." } };
  }

  let nextSpotlight = Number(boardRow.spotlight_post_id) || 0;
  if (payload.postId !== undefined) {
    const reqPostId = Math.max(0, Number(payload.postId) || 0);
    if (reqPostId > 0) {
      const pRow = await db
        .prepare("SELECT id FROM padlet_posts WHERE id = ? AND board_id = ?")
        .bind(reqPostId, boardId)
        .first();
      if (!pRow) {
        return { status: 404, body: { ok: false, error: "Note not found on this board." } };
      }
    }
    nextSpotlight = reqPostId;
  }

  const nextTheme = payload.themeId
    ? normalizePinboardTheme(payload.themeId, boardRow.theme_id)
    : normalizePinboardTheme(boardRow.theme_id, "cork_studio");

  await db.batch([
    db
      .prepare("UPDATE padlet_boards SET spotlight_post_id = ?, theme_id = ?, updated_ms = ? WHERE id = ?")
      .bind(nextSpotlight, nextTheme, nowMs, boardId),
    db
      .prepare(
        "UPDATE pinboard_sessions SET spotlight_post_id = ?, theme_id = ? WHERE board_id = ? AND status = 'active'"
      )
      .bind(nextSpotlight, nextTheme, boardId)
  ]);

  return {
    status: 200,
    body: {
      ok: true,
      boardId,
      className: String(boardRow.class_name || "").toUpperCase(),
      spotlightPostId: nextSpotlight,
      themeId: nextTheme
    }
  };
}

export async function togglePadletReaction(db, user, payload = {}, nowMs = Date.now()) {
  await ensurePadletReady(db);
  const postId = Number(payload.postId || 0);
  const reactionType = String(payload.reactionType || "").trim().toLowerCase();

  if (!Number.isInteger(postId) || postId <= 0) {
    return { status: 400, body: { ok: false, error: "Invalid post ID." } };
  }
  if (!PINBOARD_REACTION_TYPES.includes(reactionType)) {
    return { status: 400, body: { ok: false, error: "Invalid stamp reaction." } };
  }

  const postRow = await db
    .prepare(
      `SELECT p.id, p.board_id, p.status, b.allow_likes, b.class_name
       FROM padlet_posts p
       INNER JOIN padlet_boards b ON b.id = p.board_id
       WHERE p.id = ?`
    )
    .bind(postId)
    .first();

  if (!postRow || postRow.status !== "approved") {
    return { status: 404, body: { ok: false, error: "Approved note not found." } };
  }

  const staff = isStaffUser(user);
  if (!staff) {
    const studentCls = normalizeClassName(user.class, "4A");
    if (String(postRow.class_name || "").toUpperCase() !== studentCls) {
      return { status: 403, body: { ok: false, error: "You can only react on your own class pinboard." } };
    }
    if (Number(postRow.allow_likes) === 0) {
      return { status: 403, body: { ok: false, error: "Stamp reactions are turned off on this board." } };
    }
  }

  const existing = await db
    .prepare(
      "SELECT 1 FROM padlet_reactions WHERE post_id = ? AND LOWER(login_id) = LOWER(?) AND reaction_type = ?"
    )
    .bind(postId, user.login_id, reactionType)
    .first();

  let active = false;
  if (existing) {
    await db
      .prepare(
        "DELETE FROM padlet_reactions WHERE post_id = ? AND LOWER(login_id) = LOWER(?) AND reaction_type = ?"
      )
      .bind(postId, user.login_id, reactionType)
      .run();
    active = false;
  } else {
    await db
      .prepare(
        "INSERT OR IGNORE INTO padlet_reactions (post_id, login_id, reaction_type, created_ms) VALUES (?, ?, ?, ?)"
      )
      .bind(postId, user.login_id, reactionType, nowMs)
      .run();
    active = true;
  }

  const { results } = await db
    .prepare("SELECT reaction_type, LOWER(login_id) AS lower_login_id FROM padlet_reactions WHERE post_id = ?")
    .bind(postId)
    .all();

  const viewerLower = String(user.login_id || "").toLowerCase();
  const reactions = { star: 0, applause: 0, lightbulb: 0, heart: 0 };
  const myReactions = [];
  for (const r of results || []) {
    const rt = String(r.reaction_type || "");
    if (!PINBOARD_REACTION_TYPES.includes(rt)) continue;
    reactions[rt] += 1;
    if (r.lower_login_id === viewerLower && !myReactions.includes(rt)) {
      myReactions.push(rt);
    }
  }

  const totalReactions = reactions.star + reactions.applause + reactions.lightbulb + reactions.heart;
  await db.prepare("UPDATE padlet_posts SET likes_count = ? WHERE id = ?").bind(totalReactions, postId).run();

  return {
    status: 200,
    body: {
      ok: true,
      postId,
      boardId: Number(postRow.board_id),
      reactionType,
      active,
      reactions,
      myReactions,
      likesCount: totalReactions
    }
  };
}

export async function updatePadletPostLayout(db, user, payload = {}, nowMs = Date.now()) {
  await ensurePadletReady(db);
  const postId = Number(payload.postId || 0);
  if (!Number.isInteger(postId) || postId <= 0) {
    return { status: 400, body: { ok: false, error: "Invalid post ID." } };
  }

  const postRow = await db
    .prepare(
      `SELECT p.id, p.board_id, p.author_login_id, p.rotation, b.status AS board_status
       FROM padlet_posts p
       INNER JOIN padlet_boards b ON b.id = p.board_id
       WHERE p.id = ?`
    )
    .bind(postId)
    .first();

  if (!postRow) {
    return { status: 404, body: { ok: false, error: "Note not found." } };
  }

  const staff = isStaffUser(user);
  const isOwn = String(postRow.author_login_id || "").toLowerCase() === String(user.login_id || "").toLowerCase();
  if (!staff && (!isOwn || postRow.board_status !== "open")) {
    return { status: 403, body: { ok: false, error: "You can only move your own notes on an open board." } };
  }

  const posX = Math.max(-2400, Math.min(2400, Number(payload.posX) || 0));
  const posY = Math.max(-1800, Math.min(1800, Number(payload.posY) || 0));
  const rotation =
    payload.rotation !== undefined
      ? Math.max(-12, Math.min(12, Number(payload.rotation) || 0))
      : Number(postRow.rotation) || 0;

  await db
    .prepare("UPDATE padlet_posts SET pos_x = ?, pos_y = ?, rotation = ? WHERE id = ?")
    .bind(posX, posY, rotation, postId)
    .run();
  await db.prepare("UPDATE padlet_boards SET updated_ms = ? WHERE id = ?").bind(nowMs, postRow.board_id).run();

  return {
    status: 200,
    body: {
      ok: true,
      postId,
      boardId: Number(postRow.board_id),
      posX,
      posY,
      rotation
    }
  };
}
