// Backend D1 & Kid-Safe Classroom Service for Class Pinboard (Padlet-style Collaborative Wall)
// Strictly ZERO Unicode emojis and ZERO SVG elements anywhere in this module.

import { DEFAULT_NOTE_STYLE, NOTE_STYLE_BY_ID } from "./catalog.js";
import { ensureHubTables, getUserOwnedIds, getUserProfile } from "./db.js";
import { safeRollSeedDrop } from "./greenhouse.js";
import { saveLiveQuestionSet } from "./live.js";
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

export const PINBOARD_MODES = Object.freeze([
  "wall",
  "columns",
  "grid",
  "table",
  "freeform",
  "rows",
  "timeline",
  "stream",
  "map"
]);

export const PADLET_LAYOUTS = Object.freeze([
  ...PINBOARD_MODES,
  "split_2",
  "comic_4"
]);

export const PINBOARD_MAP_PRESETS = Object.freeze([
  "hk_kowloon",
  "world_explorer",
  "school_campus",
  "custom"
]);

export const PINBOARD_CONNECTOR_STYLES = Object.freeze([
  "string",
  "ink",
  "brass"
]);

export const PINBOARD_COMMENT_MODES = Object.freeze([
  "presets_only",
  "presets_plus_text"
]);

export const DEFAULT_COMMENT_PRESETS = Object.freeze([
  "Great use of target vocabulary!",
  "Clear and well-organized idea!",
  "Check your past-tense verb!",
  "I agree because...",
  "Interesting detail!",
  "Good sentence!",
  "Nice picture!",
  "Great idea!",
  "Well written!"
]);

export const PADLET_STATUSES = Object.freeze(["open", "locked", "saved"]);

export const GUIDED_PRAISE_CHIPS = Object.freeze([
  "Good sentence!",
  "Nice picture!",
  "Great idea!",
  "Well written!"
]);
const GUIDED_PRAISE_SET = new Set([...DEFAULT_COMMENT_PRESETS, ...GUIDED_PRAISE_CHIPS]);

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
const MASTERY_SEAL_REWARD = 10;
const PROOFREAD_SLIP_REWARD = 3;
const MAX_DOT_VOTES_PER_BOARD = 3;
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

function defaultColumnsForLayout(layoutType, existingCols = [], sectionsEnabled = false) {
  const cols = sanitizeStringList(existingCols, 8, 48);
  if (layoutType === "split_2") {
    return cols.length >= 2 ? cols.slice(0, 2) : ["50 Years Ago", "Today"];
  }
  if (layoutType === "columns") {
    return cols.length >= 2 ? cols.slice(0, 6) : cols.length === 1 ? [...cols, "Group 2"] : ["What", "Where", "When", "Why"];
  }
  if (layoutType === "comic_4") {
    return cols.length === 4 ? cols : ["Beginning", "Next", "Problem", "Ending"];
  }
  if (sectionsEnabled && ["grid", "table", "rows", "timeline", "stream", "map"].includes(layoutType)) {
    return cols.length >= 1 ? cols.slice(0, 6) : ["Section 1", "Section 2"];
  }
  return cols;
}

function sanitizeImageUrl(urlStr) {
  const raw = typeof urlStr === "string" ? urlStr.trim() : "";
  if (!raw) return "";
  if (/^data:image\/(?:jpeg|jpg|png|webp);base64,[A-Za-z0-9+/=]+$/i.test(raw)) {
    if (raw.length > 220000) return "";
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

function sanitizeAudioDataUrl(urlStr) {
  const raw = typeof urlStr === "string" ? urlStr.trim() : "";
  if (!raw) return "";
  if (/^data:audio\/(?:webm|mp4|mpeg|ogg|wav|x-m4a|aac)(?:;codecs=[^;,]+)?;base64,[A-Za-z0-9+/=]+$/i.test(raw)) {
    if (raw.length > 195000) return "";
    return raw;
  }
  return "";
}

function sanitizeAudioPeaks(raw) {
  const arr = Array.isArray(raw) ? raw : typeof raw === "string" ? safeParseJsonArray(raw, []) : [];
  const out = [];
  for (let i = 0; i < Math.min(36, arr.length); i += 1) {
    const n = Number(arr[i]);
    out.push(Number.isFinite(n) ? Number(Math.max(0.05, Math.min(1, n)).toFixed(3)) : 0.25);
  }
  return out;
}

function sanitizeConnectorsList(raw) {
  let arr = Array.isArray(raw) ? raw : [];
  if (typeof raw === "string" && raw.trim()) {
    try {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) arr = parsed;
    } catch {
      arr = [];
    }
  }
  const out = [];
  const seen = new Set();
  for (const item of arr) {
    const fromId = Number(item?.fromId || 0);
    const toId = Number(item?.toId || 0);
    if (!Number.isInteger(fromId) || !Number.isInteger(toId) || fromId <= 0 || toId <= 0 || fromId === toId) continue;
    const key = `${fromId}->${toId}`;
    if (seen.has(key)) continue;
    seen.add(key);
    const styleRaw = String(item?.style || "string").trim().toLowerCase();
    const style = PINBOARD_CONNECTOR_STYLES.includes(styleRaw) ? styleRaw : "string";
    const rawLabel = String(item?.label || "").trim().slice(0, 36);
    const label = rawLabel && checkPadletContent(rawLabel, { checkEmoji: true }).ok ? rawLabel : "";
    out.push({ id: `${fromId}_${toId}`, fromId, toId, style, label });
    if (out.length >= 120) break;
  }
  return out;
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

const REQUIRED_BOARD_MIGRATION_COLUMNS = [
  ["comic_rows", "INTEGER NOT NULL DEFAULT 1"],
  ["spotlight_post_id", "INTEGER NOT NULL DEFAULT 0"],
  ["sections_enabled", "INTEGER NOT NULL DEFAULT 0"],
  ["sections_json", "TEXT NOT NULL DEFAULT '[]'"],
  ["connectors_json", "TEXT NOT NULL DEFAULT '[]'"],
  ["map_preset", "TEXT NOT NULL DEFAULT 'hk_kowloon'"],
  ["map_image_url", "TEXT NOT NULL DEFAULT ''"],
  ["post_reveal_mode", "INTEGER NOT NULL DEFAULT 0"],
  ["comment_mode", "TEXT NOT NULL DEFAULT 'presets_only'"],
  ["comment_presets_json", "TEXT NOT NULL DEFAULT '[]'"],
  ["is_frozen", "INTEGER NOT NULL DEFAULT 0"],
  ["anonymous_mode", "INTEGER NOT NULL DEFAULT 0"],
  ["dot_voting_enabled", "INTEGER NOT NULL DEFAULT 0"]
];

const REQUIRED_POST_MIGRATION_COLUMNS = [
  ["title_text", "TEXT NOT NULL DEFAULT ''"],
  ["section_index", "INTEGER NOT NULL DEFAULT 0"],
  ["note_format", "TEXT NOT NULL DEFAULT 'classic_sticky'"],
  ["fastener_type", "TEXT NOT NULL DEFAULT 'pin_ruby'"],
  ["pos_x", "REAL NOT NULL DEFAULT 0"],
  ["pos_y", "REAL NOT NULL DEFAULT 0"],
  ["rotation", "REAL NOT NULL DEFAULT 0"],
  ["is_revealed", "INTEGER NOT NULL DEFAULT 1"],
  ["is_mastery_seal", "INTEGER NOT NULL DEFAULT 0"],
  ["proofread_accepted_count", "INTEGER NOT NULL DEFAULT 0"],
  ["media_type", "TEXT NOT NULL DEFAULT 'none'"],
  ["audio_url", "TEXT NOT NULL DEFAULT ''"],
  ["audio_peaks_json", "TEXT NOT NULL DEFAULT '[]'"],
  ["map_x", "REAL NOT NULL DEFAULT 0.5"],
  ["map_y", "REAL NOT NULL DEFAULT 0.5"],
  ["map_label", "TEXT NOT NULL DEFAULT ''"]
];

async function ensureTableColumnsIndividually(db, tableName, columnDefs) {
  let existingCols = null;
  try {
    // CRITICAL: Run PRAGMA individually outside db.batch (Cloudflare D1 disallows PRAGMA inside db.batch)
    const info = await db.prepare(`PRAGMA table_info(${tableName})`).all();
    if (Array.isArray(info?.results) && info.results.length > 0) {
      existingCols = new Set(info.results.map((c) => String(c.name || "").toLowerCase()));
    }
  } catch {
    existingCols = null;
  }

  for (const [colName, colDef] of columnDefs) {
    if (existingCols && existingCols.has(colName.toLowerCase())) continue;
    try {
      await db.prepare(`ALTER TABLE ${tableName} ADD COLUMN ${colName} ${colDef}`).run();
    } catch {
      // Ignore duplicate column error on concurrent isolate races
    }
  }
}

async function _runEnsurePadletReady(db) {
  await ensureHubTables(db);

  // Detect & replace incompatible legacy prototype pinboard_sessions table (which lacked id/board_id/status/started_ms)
  let needsSessionsRecreate = false;
  try {
    const sessInfo = await db.prepare("PRAGMA table_info(pinboard_sessions)").all();
    const sessCols = new Set((sessInfo?.results || []).map((c) => String(c.name || "").toLowerCase()));
    if (sessCols.size > 0 && (!sessCols.has("board_id") || !sessCols.has("status") || !sessCols.has("started_ms"))) {
      await db.prepare("DROP TABLE IF EXISTS pinboard_sessions").run();
      needsSessionsRecreate = true;
    }
  } catch {
    // Table does not exist yet; will be created below
  }

  const check = await db
    .prepare(
      "SELECT COUNT(*) AS cnt FROM sqlite_master WHERE type = 'table' AND name IN ('padlet_boards', 'padlet_posts', 'padlet_likes', 'padlet_comments', 'padlet_templates', 'pinboard_sessions', 'padlet_reactions', 'padlet_dot_votes', 'padlet_proofread_slips')"
    )
    .first();

  if (needsSessionsRecreate || (check?.cnt ?? 0) < 9) {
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
          sections_enabled INTEGER NOT NULL DEFAULT 0,
          sections_json TEXT NOT NULL DEFAULT '[]',
          connectors_json TEXT NOT NULL DEFAULT '[]',
          map_preset TEXT NOT NULL DEFAULT 'hk_kowloon',
          map_image_url TEXT NOT NULL DEFAULT '',
          starters_json TEXT NOT NULL DEFAULT '[]',
          vocab_json TEXT NOT NULL DEFAULT '[]',
          mystery_reveal INTEGER NOT NULL DEFAULT 0,
          post_reveal_mode INTEGER NOT NULL DEFAULT 0,
          max_posts_per_student INTEGER NOT NULL DEFAULT 0,
          status TEXT NOT NULL DEFAULT 'open',
          require_post_approval INTEGER NOT NULL DEFAULT 1,
          allow_likes INTEGER NOT NULL DEFAULT 1,
          allow_comments INTEGER NOT NULL DEFAULT 1,
          comment_mode TEXT NOT NULL DEFAULT 'presets_only',
          comment_presets_json TEXT NOT NULL DEFAULT '[]',
          require_comment_approval INTEGER NOT NULL DEFAULT 1,
          is_frozen INTEGER NOT NULL DEFAULT 0,
          anonymous_mode INTEGER NOT NULL DEFAULT 0,
          dot_voting_enabled INTEGER NOT NULL DEFAULT 0,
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
          section_index INTEGER NOT NULL DEFAULT 0,
          author_login_id TEXT NOT NULL,
          author_display_name TEXT NOT NULL,
          author_class TEXT NOT NULL,
          author_pet TEXT NOT NULL DEFAULT '',
          author_note_style TEXT NOT NULL DEFAULT 'pastel',
          note_format TEXT NOT NULL DEFAULT 'classic_sticky',
          fastener_type TEXT NOT NULL DEFAULT 'pin_ruby',
          card_color TEXT NOT NULL DEFAULT '#fff9c4',
          title_text TEXT NOT NULL DEFAULT '',
          body_text TEXT NOT NULL,
          media_type TEXT NOT NULL DEFAULT 'none',
          image_url TEXT NOT NULL DEFAULT '',
          image_thumb_url TEXT NOT NULL DEFAULT '',
          audio_url TEXT NOT NULL DEFAULT '',
          audio_peaks_json TEXT NOT NULL DEFAULT '[]',
          pos_x REAL NOT NULL DEFAULT 0,
          pos_y REAL NOT NULL DEFAULT 0,
          rotation REAL NOT NULL DEFAULT 0,
          map_x REAL NOT NULL DEFAULT 0.5,
          map_y REAL NOT NULL DEFAULT 0.5,
          map_label TEXT NOT NULL DEFAULT '',
          is_revealed INTEGER NOT NULL DEFAULT 1,
          is_golden_pin INTEGER NOT NULL DEFAULT 0,
          is_mastery_seal INTEGER NOT NULL DEFAULT 0,
          is_hall_of_fame INTEGER NOT NULL DEFAULT 0,
          proofread_accepted_count INTEGER NOT NULL DEFAULT 0,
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
        CREATE TABLE IF NOT EXISTS padlet_dot_votes (
          board_id INTEGER NOT NULL,
          post_id INTEGER NOT NULL,
          login_id TEXT NOT NULL,
          sticker_slot INTEGER NOT NULL,
          created_ms INTEGER NOT NULL,
          PRIMARY KEY (board_id, login_id, sticker_slot)
        )
      `),
      db.prepare(`
        CREATE TABLE IF NOT EXISTS padlet_proofread_slips (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          board_id INTEGER NOT NULL,
          post_id INTEGER NOT NULL,
          author_login_id TEXT NOT NULL,
          author_display_name TEXT NOT NULL,
          original_text TEXT NOT NULL DEFAULT '',
          suggested_text TEXT NOT NULL,
          status TEXT NOT NULL DEFAULT 'open',
          created_ms INTEGER NOT NULL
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
      `)
    ]);
  }

  // Always run individual, non-batched column migrations BEFORE creating indexes
  await ensureTableColumnsIndividually(db, "padlet_boards", REQUIRED_BOARD_MIGRATION_COLUMNS);
  await ensureTableColumnsIndividually(db, "padlet_posts", REQUIRED_POST_MIGRATION_COLUMNS);

  if (needsSessionsRecreate || (check?.cnt ?? 0) < 9) {
    await db.batch([
      db.prepare("CREATE INDEX IF NOT EXISTS idx_padlet_boards_class_status ON padlet_boards (class_name, status, updated_ms DESC)"),
      db.prepare("CREATE INDEX IF NOT EXISTS idx_padlet_comments_board_status ON padlet_comments (board_id, status, created_ms ASC)"),
      db.prepare("CREATE INDEX IF NOT EXISTS idx_padlet_posts_board_status ON padlet_posts (board_id, status, created_ms DESC)"),
      db.prepare("CREATE INDEX IF NOT EXISTS idx_padlet_posts_hof ON padlet_posts (is_hall_of_fame, status, created_ms DESC)"),
      db.prepare("CREATE INDEX IF NOT EXISTS idx_padlet_reactions_post ON padlet_reactions (post_id, reaction_type)"),
      db.prepare("CREATE INDEX IF NOT EXISTS idx_padlet_dot_votes_board ON padlet_dot_votes (board_id, post_id)"),
      db.prepare("CREATE INDEX IF NOT EXISTS idx_padlet_proofread_board ON padlet_proofread_slips (board_id, post_id, status)"),
      db.prepare("CREATE INDEX IF NOT EXISTS idx_pinboard_sessions_class_status ON pinboard_sessions (class_name, status, started_ms DESC)")
    ]);
  }
}

function formatBoardRow(row) {
  if (!row) return null;
  const layoutType = PADLET_LAYOUTS.includes(row.layout_type) ? row.layout_type : "wall";
  const sectionsForced = layoutType === "columns" || layoutType === "split_2";
  const sectionsForbidden = layoutType === "wall" || layoutType === "freeform";
  const sectionsEnabled = sectionsForbidden
    ? 0
    : sectionsForced
      ? 1
      : Number(row.sections_enabled) === 1
        ? 1
        : 0;

  const rawSections = safeParseJsonArray(row.sections_json, []);
  const rawCols = safeParseJsonArray(row.columns_json, []);
  const mergedCols = rawSections.length > 0 ? rawSections : rawCols;
  const columns = defaultColumnsForLayout(layoutType, mergedCols, sectionsEnabled === 1);
  const sections = sectionsEnabled === 1 ? columns : [];

  const parsedPresets = sanitizeStringList(safeParseJsonArray(row.comment_presets_json, []), 12, 90);
  const commentPresets = parsedPresets.length > 0 ? parsedPresets : [...DEFAULT_COMMENT_PRESETS.slice(0, 5)];
  const commentMode = PINBOARD_COMMENT_MODES.includes(row.comment_mode) ? row.comment_mode : "presets_only";
  const mapPreset = PINBOARD_MAP_PRESETS.includes(row.map_preset) ? row.map_preset : "hk_kowloon";
  const mysteryReveal = Number(row.mystery_reveal) === 1 ? 1 : 0;
  const postRevealMode = Number(row.post_reveal_mode) === 1 || mysteryReveal === 1 ? 1 : 0;

  return {
    id: Number(row.id),
    class_name: row.class_name,
    title: row.title,
    prompt_text: row.prompt_text || "",
    theme_id: normalizePinboardTheme(row.theme_id, "cork_studio"),
    layout_type: layoutType,
    columns,
    sections_enabled: sectionsEnabled,
    sections,
    connectors: sanitizeConnectorsList(row.connectors_json),
    map_preset: mapPreset,
    map_image_url: sanitizeImageUrl(row.map_image_url),
    starters: safeParseJsonArray(row.starters_json, []),
    vocab: safeParseJsonArray(row.vocab_json, []),
    mystery_reveal: mysteryReveal,
    post_reveal_mode: postRevealMode,
    max_posts_per_student: Math.max(0, Number(row.max_posts_per_student) || 0),
    status: PADLET_STATUSES.includes(row.status) ? row.status : "open",
    require_post_approval: Number(row.require_post_approval) === 0 ? 0 : 1,
    allow_likes: Number(row.allow_likes) === 0 ? 0 : 1,
    allow_comments: Number(row.allow_comments) === 0 ? 0 : 1,
    comment_mode: commentMode,
    comment_presets: commentPresets,
    require_comment_approval: Number(row.require_comment_approval) === 0 ? 0 : 1,
    is_frozen: Number(row.is_frozen) === 1 ? 1 : 0,
    anonymous_mode: Number(row.anonymous_mode) === 1 ? 1 : 0,
    dot_voting_enabled: Number(row.dot_voting_enabled) === 1 ? 1 : 0,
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

  if (payload?.action === "duplicate" && payload?.sourceBoardId) {
    return duplicatePinboardBoard(db, adminUser, payload, nowMs);
  }

  let baseSpec = {
    title: typeof payload.title === "string" ? payload.title.trim().slice(0, 90) : "",
    promptText: typeof payload.promptText === "string" ? payload.promptText.trim().slice(0, 280) : "",
    themeId: normalizePinboardTheme(payload.themeId, "cork_studio"),
    layoutType: PADLET_LAYOUTS.includes(payload.layoutType) ? payload.layoutType : "wall",
    columns: payload.sections ?? payload.columns,
    sectionsEnabled: Boolean(payload.sectionsEnabled),
    mapPreset: PINBOARD_MAP_PRESETS.includes(payload.mapPreset) ? payload.mapPreset : "hk_kowloon",
    mapImageUrl: sanitizeImageUrl(payload.mapImageUrl),
    starters: payload.sentenceStarters ?? payload.starters,
    vocab: payload.targetVocab ?? payload.vocab,
    mysteryReveal: Boolean(payload.mysteryReveal || payload.postRevealMode) ? 1 : 0,
    postRevealMode: Boolean(payload.postRevealMode || payload.mysteryReveal) ? 1 : 0,
    maxPostsPerStudent: clampInt(payload.maxPostsPerStudent, 0, 20, 0),
    requirePostApproval:
      payload.requireApproval !== undefined
        ? payload.requireApproval
          ? 1
          : 0
        : payload.requirePostApproval === false || Number(payload.requirePostApproval) === 0
          ? 0
          : 1,
    allowLikes: payload.allowLikes === false || Number(payload.allowLikes) === 0 ? 0 : 1,
    allowComments: payload.allowComments === false || Number(payload.allowComments) === 0 ? 0 : 1,
    commentMode: PINBOARD_COMMENT_MODES.includes(payload.commentMode) ? payload.commentMode : "presets_only",
    commentPresets: payload.commentPresets,
    requireCommentApproval:
      payload.requireCommentApproval === false || Number(payload.requireCommentApproval) === 0 ? 0 : 1,
    isFrozen: Boolean(payload.isFrozen) ? 1 : 0,
    anonymousMode: Boolean(payload.anonymousMode) ? 1 : 0,
    dotVotingEnabled: Boolean(payload.dotVotingEnabled) ? 1 : 0,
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
      ...baseSpec,
      title: baseSpec.title || tpl.name,
      promptText: baseSpec.promptText || tpl.prompt_text || "",
      themeId: normalizePinboardTheme(payload.themeId || tpl.theme_id, "cork_studio"),
      layoutType: PADLET_LAYOUTS.includes(tpl.layout_type) ? tpl.layout_type : "wall",
      columns: safeParseJsonArray(tpl.columns_json, []),
      starters: safeParseJsonArray(tpl.starters_json, []),
      vocab: safeParseJsonArray(tpl.vocab_json, []),
      mysteryReveal: settings.mystery_reveal ? 1 : 0,
      postRevealMode: settings.mystery_reveal ? 1 : 0,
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

  const sectionsForced = baseSpec.layoutType === "columns" || baseSpec.layoutType === "split_2";
  const sectionsForbidden = baseSpec.layoutType === "wall" || baseSpec.layoutType === "freeform";
  const sectionsEnabled = sectionsForbidden ? 0 : sectionsForced || baseSpec.sectionsEnabled ? 1 : 0;
  const columns = defaultColumnsForLayout(baseSpec.layoutType, baseSpec.columns, sectionsEnabled === 1);
  const starters = sanitizeStringList(baseSpec.starters, 10, 90);
  const vocab = sanitizeStringList(baseSpec.vocab, 16, 40);
  const presetsClean = sanitizeStringList(baseSpec.commentPresets, 12, 90);
  const commentPresets = presetsClean.length > 0 ? presetsClean : [...DEFAULT_COMMENT_PRESETS.slice(0, 5)];
  const targetClasses = resolveTargetClasses(payload);

  const createdBoards = [];
  for (const cls of targetClasses) {
    const ins = await db
      .prepare(
        `INSERT INTO padlet_boards (
          class_name, title, prompt_text, theme_id, layout_type,
          columns_json, sections_enabled, sections_json, connectors_json,
          map_preset, map_image_url, starters_json, vocab_json,
          mystery_reveal, post_reveal_mode, max_posts_per_student, status,
          require_post_approval, allow_likes, allow_comments,
          comment_mode, comment_presets_json, require_comment_approval,
          is_frozen, anonymous_mode, dot_voting_enabled,
          reward_coins, comic_rows, spotlight_post_id, created_by, created_ms, updated_ms
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, '[]', ?, ?, ?, ?, ?, ?, ?, 'open', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, 0, ?, ?, ?)`
      )
      .bind(
        cls,
        baseSpec.title,
        baseSpec.promptText,
        baseSpec.themeId,
        baseSpec.layoutType,
        JSON.stringify(columns),
        sectionsEnabled,
        JSON.stringify(sectionsEnabled ? columns : []),
        baseSpec.mapPreset,
        baseSpec.mapImageUrl,
        JSON.stringify(starters),
        JSON.stringify(vocab),
        baseSpec.mysteryReveal,
        baseSpec.postRevealMode,
        baseSpec.maxPostsPerStudent,
        baseSpec.requirePostApproval,
        baseSpec.allowLikes,
        baseSpec.allowComments,
        baseSpec.commentMode,
        JSON.stringify(commentPresets),
        baseSpec.requireCommentApproval,
        baseSpec.isFrozen,
        baseSpec.anonymousMode,
        baseSpec.dotVotingEnabled,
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
  const sectionsForced = nextLayout === "columns" || nextLayout === "split_2";
  const sectionsForbidden = nextLayout === "wall" || nextLayout === "freeform";
  const rawSecToggle =
    payload.sectionsEnabled !== undefined ? (payload.sectionsEnabled ? 1 : 0) : cur.sections_enabled;
  const nextSectionsEnabled = sectionsForbidden ? 0 : sectionsForced ? 1 : rawSecToggle;

  const incomingCols = payload.sections !== undefined ? payload.sections : payload.columns;
  const nextColumns =
    incomingCols !== undefined
      ? defaultColumnsForLayout(nextLayout, incomingCols, nextSectionsEnabled === 1)
      : defaultColumnsForLayout(nextLayout, cur.columns, nextSectionsEnabled === 1);

  const incomingStarters = payload.sentenceStarters !== undefined ? payload.sentenceStarters : payload.starters;
  const nextStarters = incomingStarters !== undefined ? sanitizeStringList(incomingStarters, 10, 90) : cur.starters;

  const incomingVocab = payload.targetVocab !== undefined ? payload.targetVocab : payload.vocab;
  const nextVocab = incomingVocab !== undefined ? sanitizeStringList(incomingVocab, 16, 40) : cur.vocab;
  const nextStatus = PADLET_STATUSES.includes(payload.status) ? payload.status : cur.status;

  let nextMystery = cur.mystery_reveal;
  let nextPostRevealMode = cur.post_reveal_mode;
  if (payload.revealAll === true) {
    nextMystery = 0;
    nextPostRevealMode = 0;
  } else {
    if (payload.mysteryReveal !== undefined) {
      nextMystery = Boolean(payload.mysteryReveal) && Number(payload.mysteryReveal) !== 0 ? 1 : 0;
      if (payload.postRevealMode === undefined) nextPostRevealMode = nextMystery;
    }
    if (payload.postRevealMode !== undefined) {
      nextPostRevealMode = Boolean(payload.postRevealMode) && Number(payload.postRevealMode) !== 0 ? 1 : 0;
      nextMystery = nextPostRevealMode;
    }
  }

  const nextMaxPosts =
    payload.maxPostsPerStudent !== undefined ? clampInt(payload.maxPostsPerStudent, 0, 20, 0) : cur.max_posts_per_student;
  const reqAppInput = payload.requireApproval !== undefined ? payload.requireApproval : payload.requirePostApproval;
  const nextReqApproval = reqAppInput !== undefined ? (reqAppInput ? 1 : 0) : cur.require_post_approval;
  const nextAllowLikes = payload.allowLikes !== undefined ? (payload.allowLikes ? 1 : 0) : cur.allow_likes;
  const nextAllowComments =
    payload.allowComments !== undefined ? (payload.allowComments ? 1 : 0) : cur.allow_comments;
  const nextCommentMode = PINBOARD_COMMENT_MODES.includes(payload.commentMode)
    ? payload.commentMode
    : cur.comment_mode;
  let nextCommentPresets = cur.comment_presets;
  if (payload.commentPresets !== undefined) {
    const cleaned = sanitizeStringList(payload.commentPresets, 12, 90);
    nextCommentPresets = cleaned.length > 0 ? cleaned : [...DEFAULT_COMMENT_PRESETS.slice(0, 5)];
  }
  const nextReqCommentApproval =
    payload.requireCommentApproval !== undefined
      ? (payload.requireCommentApproval ? 1 : 0)
      : cur.require_comment_approval;
  const nextIsFrozen = payload.isFrozen !== undefined ? (payload.isFrozen ? 1 : 0) : cur.is_frozen;
  const nextAnonymous = payload.anonymousMode !== undefined ? (payload.anonymousMode ? 1 : 0) : cur.anonymous_mode;
  const nextDotVoting =
    payload.dotVotingEnabled !== undefined ? (payload.dotVotingEnabled ? 1 : 0) : cur.dot_voting_enabled;
  const nextMapPreset = PINBOARD_MAP_PRESETS.includes(payload.mapPreset) ? payload.mapPreset : cur.map_preset;
  const nextMapImage =
    payload.mapImageUrl !== undefined ? sanitizeImageUrl(payload.mapImageUrl) : cur.map_image_url;
  const nextConnectors =
    payload.connectors !== undefined ? sanitizeConnectorsList(payload.connectors) : cur.connectors;
  const nextRewardCoins =
    payload.rewardCoins !== undefined ? clampInt(payload.rewardCoins, 0, 50, 10) : cur.reward_coins;

  let nextComicRows = cur.comic_rows;
  if (payload.addComicRow === true) {
    nextComicRows = Math.min(20, cur.comic_rows + 1);
  } else if (payload.comicRows !== undefined) {
    nextComicRows = clampInt(payload.comicRows, 1, 20, cur.comic_rows);
  }

  const batchStmts = [
    db
      .prepare(
        `UPDATE padlet_boards
         SET title = ?, prompt_text = ?, theme_id = ?, layout_type = ?,
             columns_json = ?, sections_enabled = ?, sections_json = ?,
             connectors_json = ?, map_preset = ?, map_image_url = ?,
             starters_json = ?, vocab_json = ?,
             mystery_reveal = ?, post_reveal_mode = ?, max_posts_per_student = ?, status = ?,
             require_post_approval = ?, allow_likes = ?, allow_comments = ?,
             comment_mode = ?, comment_presets_json = ?,
             require_comment_approval = ?, is_frozen = ?, anonymous_mode = ?, dot_voting_enabled = ?,
             reward_coins = ?, comic_rows = ?, updated_ms = ?
         WHERE id = ?`
      )
      .bind(
        nextTitle,
        nextPrompt,
        nextTheme,
        nextLayout,
        JSON.stringify(nextColumns),
        nextSectionsEnabled,
        JSON.stringify(nextSectionsEnabled ? nextColumns : []),
        JSON.stringify(nextConnectors),
        nextMapPreset,
        nextMapImage,
        JSON.stringify(nextStarters),
        JSON.stringify(nextVocab),
        nextMystery,
        nextPostRevealMode,
        nextMaxPosts,
        nextStatus,
        nextReqApproval,
        nextAllowLikes,
        nextAllowComments,
        nextCommentMode,
        JSON.stringify(nextCommentPresets),
        nextReqCommentApproval,
        nextIsFrozen,
        nextAnonymous,
        nextDotVoting,
        nextRewardCoins,
        nextComicRows,
        nowMs,
        id
      )
  ];

  if (payload.revealAll === true) {
    batchStmts.push(db.prepare("UPDATE padlet_posts SET is_revealed = 1 WHERE board_id = ?").bind(id));
  }
  await db.batch(batchStmts);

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

export async function deletePadletBoard(db, adminUser, boardId) {
  await ensurePadletReady(db);
  if (!isStaffUser(adminUser)) {
    return { status: 403, body: { ok: false, error: "Teacher access required." } };
  }
  const id = Number(boardId);
  if (!Number.isInteger(id) || id <= 0) {
    return { status: 400, body: { ok: false, error: "Invalid board ID." } };
  }
  const existing = await db.prepare("SELECT id, class_name, title FROM padlet_boards WHERE id = ?").bind(id).first();
  if (!existing) {
    return { status: 404, body: { ok: false, error: "Board not found." } };
  }

  await db.batch([
    db.prepare("DELETE FROM padlet_likes WHERE post_id IN (SELECT id FROM padlet_posts WHERE board_id = ?)").bind(id),
    db.prepare("DELETE FROM padlet_reactions WHERE post_id IN (SELECT id FROM padlet_posts WHERE board_id = ?)").bind(id),
    db.prepare("DELETE FROM padlet_dot_votes WHERE board_id = ?").bind(id),
    db.prepare("DELETE FROM padlet_proofread_slips WHERE board_id = ?").bind(id),
    db.prepare("DELETE FROM padlet_comments WHERE board_id = ?").bind(id),
    db.prepare("DELETE FROM padlet_posts WHERE board_id = ?").bind(id),
    db.prepare("DELETE FROM pinboard_sessions WHERE board_id = ?").bind(id),
    db.prepare("DELETE FROM padlet_boards WHERE id = ?").bind(id)
  ]);

  return {
    status: 200,
    body: {
      ok: true,
      deletedId: id,
      className: existing.class_name,
      title: existing.title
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

  const [postsRes, commentsRes, likesRes, reactionsRes, dotVotesRes, slipsRes, sessionRes, rosterRes] = await db.batch([
    db
      .prepare(
        `SELECT p.*, u.class_number AS author_class_number, u.role AS author_role
         FROM padlet_posts p
         LEFT JOIN users u ON LOWER(u.login_id) = LOWER(p.author_login_id)
         WHERE p.board_id = ?
         ORDER BY p.is_mastery_seal DESC, p.is_golden_pin DESC, p.created_ms DESC, p.id DESC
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
        `SELECT post_id, LOWER(login_id) AS lower_login_id, sticker_slot
         FROM padlet_dot_votes
         WHERE board_id = ?`
      )
      .bind(id),
    db
      .prepare(
        `SELECT s.*, u.class_number AS author_class_number, u.role AS author_role, u.class AS author_class
         FROM padlet_proofread_slips s
         LEFT JOIN users u ON LOWER(u.login_id) = LOWER(s.author_login_id)
         WHERE s.board_id = ?
         ORDER BY s.created_ms ASC, s.id ASC
         LIMIT 300`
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

  const dotVotes = (dotVotesRes?.results || []).map((dv) => ({
    post_id: Number(dv.post_id),
    lower_login_id: String(dv.lower_login_id || ""),
    sticker_slot: Number(dv.sticker_slot) || 1
  }));

  const slips = (slipsRes?.results || []).map((s) => ({
    id: Number(s.id),
    board_id: Number(s.board_id),
    post_id: Number(s.post_id),
    author_login_id: s.author_login_id,
    author_display_name: s.author_display_name,
    author_class_number: s.author_class_number ?? null,
    author_role: s.author_role || "student",
    author_class: s.author_class || "",
    original_text: s.original_text || "",
    suggested_text: s.suggested_text || "",
    status: s.status || "open",
    created_ms: Number(s.created_ms) || 0
  }));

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
    section_index: Number.isFinite(Number(r.section_index)) ? Number(r.section_index) : Number(r.column_index) || 0,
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
    title_text: r.title_text || "",
    body_text: r.body_text || "",
    media_type: r.media_type || (r.audio_url ? "voice" : r.image_url ? "picture" : "none"),
    image_url: r.image_url || "",
    image_thumb_url: r.image_thumb_url || "",
    audio_url: r.audio_url || "",
    audio_peaks: sanitizeAudioPeaks(r.audio_peaks_json),
    pos_x: Number.isFinite(Number(r.pos_x)) ? Number(r.pos_x) : 0,
    pos_y: Number.isFinite(Number(r.pos_y)) ? Number(r.pos_y) : 0,
    rotation: Number.isFinite(Number(r.rotation)) ? Number(r.rotation) : 0,
    map_x: Number.isFinite(Number(r.map_x)) ? Math.max(0.03, Math.min(0.97, Number(r.map_x))) : 0.5,
    map_y: Number.isFinite(Number(r.map_y)) ? Math.max(0.05, Math.min(0.95, Number(r.map_y))) : 0.5,
    map_label: r.map_label || "",
    is_revealed: r.is_revealed === undefined || r.is_revealed === null ? 1 : Number(r.is_revealed) === 0 ? 0 : 1,
    is_golden_pin: Number(r.is_golden_pin) === 1 ? 1 : 0,
    is_mastery_seal: Number(r.is_mastery_seal) === 1 ? 1 : 0,
    is_hall_of_fame: Number(r.is_hall_of_fame) === 1 ? 1 : 0,
    proofread_accepted_count: Math.max(0, Number(r.proofread_accepted_count) || 0),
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
    dotVotes,
    slips,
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
  const maskAnonymous = !staff && board.anonymous_mode === 1;
  for (const c of snapshot.comments || []) {
    const isOwnComment = String(c.author_login_id || "").toLowerCase() === viewerLoginLower;
    const isCommentAuthorStaff = ["admin", "teacher"].includes(String(c.author_role || "").toLowerCase());
    if (c.status === "approved" || isOwnComment) {
      if (!commentsByPost.has(c.post_id)) commentsByPost.set(c.post_id, []);
      const hideAuthor = maskAnonymous && !isOwnComment && !isCommentAuthorStaff;
      commentsByPost.get(c.post_id).push({
        id: c.id,
        post_id: c.post_id,
        author_display_name: hideAuthor ? "Classmate" : c.author_display_name,
        author_class_number: hideAuthor ? null : c.author_class_number,
        author_tag: hideAuthor
          ? "Anonymous Classmate"
          : formatPinboardAuthorTag({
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

  const dotCountsByPost = new Map();
  const myDotSlotsByPost = new Map();
  let myDotsUsed = 0;
  for (const dv of snapshot.dotVotes || []) {
    dotCountsByPost.set(dv.post_id, (dotCountsByPost.get(dv.post_id) || 0) + 1);
    if (dv.lower_login_id === viewerLoginLower) {
      myDotsUsed += 1;
      myDotSlotsByPost.set(dv.post_id, (myDotSlotsByPost.get(dv.post_id) || 0) + 1);
    }
  }

  const slipsByPost = new Map();
  for (const s of snapshot.slips || []) {
    if (!slipsByPost.has(s.post_id)) slipsByPost.set(s.post_id, []);
    const isOwnSlip = String(s.author_login_id || "").toLowerCase() === viewerLoginLower;
    const isSlipStaff = ["admin", "teacher"].includes(String(s.author_role || "").toLowerCase());
    const hideSlipAuthor = maskAnonymous && !isOwnSlip && !isSlipStaff;
    slipsByPost.get(s.post_id).push({
      id: s.id,
      post_id: s.post_id,
      author_tag: hideSlipAuthor
        ? "Classmate Proofreader"
        : formatPinboardAuthorTag({
            displayName: s.author_display_name,
            classNumber: s.author_class_number,
            role: s.author_role,
            authorClass: s.author_class
          }),
      original_text: s.original_text,
      suggested_text: s.suggested_text,
      status: s.status,
      isOwn: isOwnSlip,
      created_ms: s.created_ms
    });
  }

  const visiblePosts = [];
  const pendingPosts = [];
  let myPostCount = 0;
  let approvedCount = 0;
  let unrevealedCount = 0;
  let maxComicRowUsed = 0;
  const postedStudentSet = new Set();
  const classVocabUsedSet = new Set();

  for (const p of snapshot.posts || []) {
    const authorLower = String(p.author_login_id || "").toLowerCase();
    const isOwn = authorLower === viewerLoginLower;
    if (p.status === "approved" || p.status === "pending") {
      postedStudentSet.add(authorLower);
      if (isOwn) myPostCount += 1;
      if (p.comic_row > maxComicRowUsed) maxComicRowUsed = p.comic_row;
    }
    const postAnalysis = analyzePostVocabulary(`${p.title_text || ""} ${p.body_text || ""}`, board.vocab);
    if (p.status === "approved") {
      approvedCount += 1;
      for (const mw of postAnalysis.matchedVocab) {
        classVocabUsedSet.add(mw.toLowerCase());
      }
    }
    if (staff && p.status === "pending") {
      pendingPosts.push({
        ...p,
        analysis: postAnalysis
      });
    }

    const canSeeOnBoard = p.status === "approved" || (isOwn && p.status === "pending");
    if (!canSeeOnBoard) continue;

    const likers = snapshot.likesByPost?.[p.id] || [];
    const likedByMe = likers.includes(viewerLoginLower);
    const isFaceDown = (board.post_reveal_mode === 1 || board.mystery_reveal === 1) && Number(p.is_revealed) === 0;
    if (isFaceDown && p.status === "approved") {
      unrevealedCount += 1;
    }
    const isSealedForStudent = !staff && isFaceDown && !isOwn;
    const isPostAuthorStaff = ["admin", "teacher"].includes(String(p.author_role || "").toLowerCase());
    const hidePostAuthor = maskAnonymous && !isOwn && !isPostAuthorStaff;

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
      section_index: p.section_index,
      author_display_name: isSealedForStudent ? "" : hidePostAuthor ? "Classmate" : p.author_display_name,
      author_class: p.author_class,
      author_class_number: isSealedForStudent || hidePostAuthor ? null : p.author_class_number,
      author_role: p.author_role,
      author_tag: isSealedForStudent
        ? ""
        : hidePostAuthor
          ? "Classmate Note"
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
      title_text: isSealedForStudent ? "" : p.title_text,
      body_text: isSealedForStudent ? "" : p.body_text,
      matched_vocab: isSealedForStudent ? [] : postAnalysis.matchedVocab,
      media_type: isSealedForStudent ? "none" : p.media_type,
      image_url: isSealedForStudent ? "" : p.image_url,
      image_thumb_url: isSealedForStudent ? "" : p.image_thumb_url,
      audio_url: isSealedForStudent ? "" : p.audio_url,
      audio_peaks: isSealedForStudent ? [] : p.audio_peaks,
      pos_x: p.pos_x,
      pos_y: p.pos_y,
      rotation: p.rotation,
      map_x: p.map_x,
      map_y: p.map_y,
      map_label: isSealedForStudent ? "" : p.map_label,
      is_revealed: isFaceDown ? 0 : 1,
      face_down: isFaceDown,
      is_golden_pin: p.is_golden_pin,
      is_mastery_seal: p.is_mastery_seal,
      is_hall_of_fame: p.is_hall_of_fame,
      proofread_accepted_count: p.proofread_accepted_count,
      vocab_matched: isSealedForStudent ? 0 : p.vocab_matched,
      word_wizard: isSealedForStudent ? 0 : p.word_wizard,
      status: p.status,
      likes_count: p.likes_count,
      likedByMe,
      dot_votes_count: dotCountsByPost.get(p.id) || 0,
      my_dot_votes: myDotSlotsByPost.get(p.id) || 0,
      reactions,
      myReactions,
      slips: isSealedForStudent ? [] : slipsByPost.get(p.id) || [],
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
      unrevealedCount,
      myPostCount,
      remainingDots: Math.max(0, MAX_DOT_VOTES_PER_BOARD - myDotsUsed),
      vocabCoverage: {
        usedCount: classVocabUsedSet.size,
        totalCount: (board.vocab || []).length,
        usedWords: Array.from(classVocabUsedSet)
      },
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

  const titleText = typeof payload.titleText === "string" ? payload.titleText.trim().slice(0, 90) : "";
  const mapLabel = typeof payload.mapLabel === "string" ? payload.mapLabel.trim().slice(0, 60) : "";
  const bodyText = typeof payload.bodyText === "string" ? payload.bodyText.trim() : "";
  if (!bodyText) {
    return { status: 400, body: { ok: false, error: "Please write your sentence before posting." } };
  }
  if (bodyText.length > 600) {
    return { status: 400, body: { ok: false, error: "Notes must be 600 characters or fewer." } };
  }

  // CRITICAL: Run trilingual profanity & emoji check FIRST across title, body & map caption and apply 50-coin student penalty if triggered
  if (
    !checkPadletContent(bodyText, { checkEmoji: true }).ok ||
    (titleText && !checkPadletContent(titleText, { checkEmoji: true }).ok) ||
    (mapLabel && !checkPadletContent(mapLabel, { checkEmoji: true }).ok)
  ) {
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
    if (board.status !== "open" || board.is_frozen === 1) {
      return { status: 403, body: { ok: false, error: "This pinboard is currently frozen or locked by your teacher." } };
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
  const rawSecIdx = payload.sectionIndex !== undefined ? payload.sectionIndex : payload.columnIndex;
  if (board.layout_type === "split_2") {
    columnIndex = clampInt(rawSecIdx, 0, 1, 0);
  } else if (board.layout_type === "columns" || board.sections_enabled === 1) {
    const maxCol = Math.max(0, board.columns.length - 1);
    columnIndex = clampInt(rawSecIdx, 0, maxCol, 0);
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
  const audioUrl = sanitizeAudioDataUrl(payload.audioUrl);
  const audioPeaks = sanitizeAudioPeaks(payload.audioPeaks);
  const reqMediaType = String(payload.mediaType || "").trim().toLowerCase();
  const mediaType = audioUrl
    ? "voice"
    : imageUrl
      ? reqMediaType === "sketch"
        ? "sketch"
        : "picture"
      : "none";

  const defaultFormat =
    mediaType === "picture"
      ? "polaroid_frame"
      : mediaType === "sketch"
        ? "torn_notebook"
        : staff
          ? "holo_vip"
          : "classic_sticky";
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
  const mapX = Number.isFinite(Number(payload.mapX)) ? Math.max(0.04, Math.min(0.96, Number(payload.mapX))) : 0.5;
  const mapY = Number.isFinite(Number(payload.mapY)) ? Math.max(0.06, Math.min(0.94, Number(payload.mapY))) : 0.5;

  const analysis = analyzePostVocabulary(`${titleText} ${bodyText}`, board.vocab);
  const postStatus = !board.require_post_approval || staff ? "approved" : "pending";
  const isRevealed = !staff && (board.post_reveal_mode === 1 || board.mystery_reveal === 1) ? 0 : 1;
  const authorClass = staff ? board.class_name : normalizeClassName(user.class, board.class_name);
  const authorPet = profile.equipped_pet || "";

  const ins = await db
    .prepare(
      `INSERT INTO padlet_posts (
        board_id, comic_row, column_index, section_index,
        author_login_id, author_display_name, author_class,
        author_pet, author_note_style, note_format, fastener_type, card_color,
        title_text, body_text, media_type, image_url, image_thumb_url,
        audio_url, audio_peaks_json,
        pos_x, pos_y, rotation, map_x, map_y, map_label,
        is_revealed, is_golden_pin, is_mastery_seal, is_hall_of_fame,
        proofread_accepted_count, vocab_matched, word_wizard,
        status, likes_count, created_ms
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, 0, 0, 0, ?, ?, ?, 0, ?)`
    )
    .bind(
      boardId,
      comicRow,
      columnIndex,
      columnIndex,
      user.login_id,
      user.display_name || user.login_id,
      authorClass,
      authorPet,
      noteStyle,
      noteFormat,
      fastenerType,
      cardColor,
      titleText,
      bodyText,
      mediaType,
      imageUrl,
      imageThumbUrl,
      audioUrl,
      JSON.stringify(audioPeaks),
      posX,
      posY,
      rotation,
      mapX,
      mapY,
      mapLabel,
      isRevealed,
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
    section_index: columnIndex,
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
    title_text: titleText,
    body_text: bodyText,
    matched_vocab: analysis.matchedVocab,
    media_type: mediaType,
    image_url: imageUrl,
    image_thumb_url: imageThumbUrl,
    audio_url: audioUrl,
    audio_peaks: audioPeaks,
    pos_x: posX,
    pos_y: posY,
    rotation,
    map_x: mapX,
    map_y: mapY,
    map_label: mapLabel,
    is_revealed: isRevealed,
    face_down: isRevealed === 0,
    is_golden_pin: 0,
    is_mastery_seal: 0,
    is_hall_of_fame: 0,
    proofread_accepted_count: 0,
    vocab_matched: analysis.vocabMatched,
    word_wizard: analysis.wordWizard,
    status: postStatus,
    likes_count: 0,
    likedByMe: false,
    dot_votes_count: 0,
    my_dot_votes: 0,
    reactions: { star: 0, applause: 0, lightbulb: 0, heart: 0 },
    myReactions: [],
    slips: [],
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

export async function updatePadletPost(db, user, payload = {}, nowMs = Date.now()) {
  await ensurePadletReady(db);

  const postId = Number(payload.postId);
  if (!Number.isInteger(postId) || postId <= 0) {
    return { status: 400, body: { ok: false, error: "Invalid post ID." } };
  }

  const postRow = await db.prepare("SELECT * FROM padlet_posts WHERE id = ?").bind(postId).first();
  if (!postRow) {
    return { status: 404, body: { ok: false, error: "Sticky note not found." } };
  }

  const boardId = Number(postRow.board_id);
  const boardRow = await db.prepare("SELECT * FROM padlet_boards WHERE id = ?").bind(boardId).first();
  if (!boardRow) {
    return { status: 404, body: { ok: false, error: "Board not found." } };
  }
  const board = formatBoardRow(boardRow);
  const staff = isStaffUser(user);
  const isOwn =
    String(postRow.author_login_id || "").trim().toLowerCase() ===
    String(user?.login_id || "").trim().toLowerCase();

  if (!staff) {
    if (!isOwn) {
      return { status: 403, body: { ok: false, error: "You can only edit your own sticky note." } };
    }
    if (board.status !== "open" || board.is_frozen === 1) {
      return { status: 403, body: { ok: false, error: "This pinboard is currently frozen or locked by your teacher." } };
    }
  }

  const titleText =
    payload.titleText !== undefined
      ? typeof payload.titleText === "string"
        ? payload.titleText.trim().slice(0, 90)
        : ""
      : String(postRow.title_text || "");
  const mapLabel =
    payload.mapLabel !== undefined
      ? typeof payload.mapLabel === "string"
        ? payload.mapLabel.trim().slice(0, 60)
        : ""
      : String(postRow.map_label || "");
  const bodyText =
    payload.bodyText !== undefined
      ? typeof payload.bodyText === "string"
        ? payload.bodyText.trim()
        : ""
      : String(postRow.body_text || "").trim();

  if (!bodyText) {
    return { status: 400, body: { ok: false, error: "Please write your sentence before saving." } };
  }
  if (bodyText.length > 600) {
    return { status: 400, body: { ok: false, error: "Notes must be 600 characters or fewer." } };
  }

  if (
    !checkPadletContent(bodyText, { checkEmoji: true }).ok ||
    (titleText && !checkPadletContent(titleText, { checkEmoji: true }).ok) ||
    (mapLabel && !checkPadletContent(mapLabel, { checkEmoji: true }).ok)
  ) {
    return applyStudentProfanityOrEmojiPenalty(db, user, nowMs);
  }

  let columnIndex = Number(postRow.section_index ?? postRow.column_index) || 0;
  const rawSecIdx = payload.sectionIndex !== undefined ? payload.sectionIndex : payload.columnIndex;
  if (rawSecIdx !== undefined) {
    if (board.layout_type === "split_2") {
      columnIndex = clampInt(rawSecIdx, 0, 1, columnIndex);
    } else if (board.layout_type === "columns" || board.sections_enabled === 1) {
      const maxCol = Math.max(0, board.columns.length - 1);
      columnIndex = clampInt(rawSecIdx, 0, maxCol, columnIndex);
    }
  }

  const cardColor =
    payload.cardColor !== undefined && PADLET_CARD_COLORS.includes(payload.cardColor)
      ? payload.cardColor
      : postRow.card_color || PADLET_CARD_COLORS[0];

  const reqFormat = typeof payload.noteFormat === "string" ? payload.noteFormat.trim().toLowerCase() : "";
  const noteFormat =
    reqFormat && PINBOARD_NOTE_FORMATS.includes(reqFormat) ? reqFormat : postRow.note_format || "classic_sticky";

  const reqFastener = typeof payload.fastenerType === "string" ? payload.fastenerType.trim().toLowerCase() : "";
  const fastenerType =
    reqFastener && PINBOARD_FASTENERS.includes(reqFastener)
      ? reqFastener
      : postRow.fastener_type || PINBOARD_FASTENERS[0];

  const imageUrl =
    payload.imageUrl !== undefined ? sanitizeImageUrl(payload.imageUrl) : String(postRow.image_url || "");
  const imageThumbUrl =
    payload.imageThumbUrl !== undefined
      ? sanitizeImageUrl(payload.imageThumbUrl) || imageUrl
      : payload.imageUrl !== undefined
        ? imageUrl
        : String(postRow.image_thumb_url || imageUrl);
  const audioUrl =
    payload.audioUrl !== undefined ? sanitizeAudioDataUrl(payload.audioUrl) : String(postRow.audio_url || "");
  const audioPeaksJson =
    payload.audioPeaks !== undefined
      ? JSON.stringify(sanitizeAudioPeaks(payload.audioPeaks))
      : String(postRow.audio_peaks_json || "[]");
  const reqMediaType =
    payload.mediaType !== undefined
      ? String(payload.mediaType || "").trim().toLowerCase()
      : String(postRow.media_type || "").trim().toLowerCase();
  const mediaType = audioUrl
    ? "voice"
    : imageUrl
      ? reqMediaType === "sketch"
        ? "sketch"
        : "picture"
      : "none";

  const mapX = Number.isFinite(Number(payload.mapX))
    ? Math.max(0.04, Math.min(0.96, Number(payload.mapX)))
    : Number(postRow.map_x ?? 0.5);
  const mapY = Number.isFinite(Number(payload.mapY))
    ? Math.max(0.06, Math.min(0.94, Number(payload.mapY)))
    : Number(postRow.map_y ?? 0.5);

  const analysis = analyzePostVocabulary(`${titleText} ${bodyText}`, board.vocab);
  const nextStatus = !staff ? "pending" : postRow.status || "approved";

  await db.batch([
    db
      .prepare(
        `UPDATE padlet_posts
         SET column_index = ?, section_index = ?, note_format = ?, fastener_type = ?, card_color = ?,
             title_text = ?, body_text = ?, media_type = ?, image_url = ?, image_thumb_url = ?,
             audio_url = ?, audio_peaks_json = ?, map_x = ?, map_y = ?, map_label = ?,
             vocab_matched = ?, word_wizard = ?, status = ?
         WHERE id = ?`
      )
      .bind(
        columnIndex,
        columnIndex,
        noteFormat,
        fastenerType,
        cardColor,
        titleText,
        bodyText,
        mediaType,
        imageUrl,
        imageThumbUrl,
        audioUrl,
        audioPeaksJson,
        mapX,
        mapY,
        mapLabel,
        analysis.vocabMatched,
        analysis.wordWizard,
        nextStatus,
        postId
      ),
    db.prepare("UPDATE padlet_boards SET updated_ms = ? WHERE id = ?").bind(nowMs, boardId)
  ]);

  return {
    status: 200,
    body: {
      ok: true,
      boardId,
      postId,
      requiresApproval: nextStatus === "pending",
      analysis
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

  if (action === "approve" || action === "approve_post" || action === "approve_golden") {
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

  if (action === "reject" || action === "reject_post" || action === "delete_post") {
    const wasHof = Number(postRow.is_hall_of_fame) === 1;
    await db.batch([
      db.prepare("DELETE FROM padlet_likes WHERE post_id = ?").bind(postId),
      db.prepare("DELETE FROM padlet_reactions WHERE post_id = ?").bind(postId),
      db.prepare("DELETE FROM padlet_dot_votes WHERE post_id = ?").bind(postId),
      db.prepare("DELETE FROM padlet_proofread_slips WHERE post_id = ?").bind(postId),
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
      `SELECT p.id, p.board_id, p.status, b.allow_comments, b.comment_mode, b.comment_presets_json, b.is_frozen, b.require_comment_approval, b.class_name, b.status AS board_status
       FROM padlet_posts p
       INNER JOIN padlet_boards b ON b.id = p.board_id
       WHERE p.id = ?`
    )
    .bind(postId)
    .first();

  if (!postRow || postRow.status !== "approved") {
    return { status: 404, body: { ok: false, error: "Approved note not found." } };
  }

  const boardPresets = sanitizeStringList(safeParseJsonArray(postRow.comment_presets_json, []), 12, 90);
  const allowedPresetSet = new Set([
    ...(boardPresets.length > 0 ? boardPresets : DEFAULT_COMMENT_PRESETS),
    ...GUIDED_PRAISE_CHIPS
  ]);
  const isGuidedChip = allowedPresetSet.has(bodyText) || GUIDED_PRAISE_SET.has(bodyText);

  const staff = isStaffUser(user);
  if (!staff) {
    if (Number(postRow.is_frozen) === 1) {
      return { status: 403, body: { ok: false, error: "This pinboard is currently frozen by your teacher." } };
    }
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
    const commentMode = PINBOARD_COMMENT_MODES.includes(postRow.comment_mode)
      ? postRow.comment_mode
      : "presets_only";
    if (commentMode === "presets_only" && !isGuidedChip) {
      return {
        status: 403,
        body: { ok: false, error: "Please choose one of your teacher's comment presets on this board." }
      };
    }
  }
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
      `SELECT p.id, p.board_id, p.author_login_id, p.rotation, p.section_index, p.column_index, p.map_x, p.map_y,
              b.status AS board_status, b.is_frozen, b.columns_json, b.sections_json, b.sections_enabled, b.layout_type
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
  if (!staff && (!isOwn || postRow.board_status !== "open" || Number(postRow.is_frozen) === 1)) {
    return { status: 403, body: { ok: false, error: "You can only move your own notes on an unfrozen open board." } };
  }

  const posX = payload.posX !== undefined ? Math.max(-2400, Math.min(2400, Number(payload.posX) || 0)) : Number(postRow.pos_x) || 0;
  const posY = payload.posY !== undefined ? Math.max(-1800, Math.min(1800, Number(payload.posY) || 0)) : Number(postRow.pos_y) || 0;
  const rotation =
    payload.rotation !== undefined
      ? Math.max(-12, Math.min(12, Number(payload.rotation) || 0))
      : Number(postRow.rotation) || 0;
  const mapX =
    payload.mapX !== undefined
      ? Math.max(0.03, Math.min(0.97, Number(payload.mapX) || 0.5))
      : Number(postRow.map_x) || 0.5;
  const mapY =
    payload.mapY !== undefined
      ? Math.max(0.05, Math.min(0.95, Number(payload.mapY) || 0.5))
      : Number(postRow.map_y) || 0.5;

  const formattedBoard = formatBoardRow(postRow);
  const maxSec = Math.max(0, (formattedBoard.columns?.length || 1) - 1);
  const nextSecIdx =
    payload.sectionIndex !== undefined
      ? clampInt(payload.sectionIndex, 0, maxSec, Number(postRow.section_index) || 0)
      : Number(postRow.section_index) || 0;

  await db
    .prepare(
      "UPDATE padlet_posts SET pos_x = ?, pos_y = ?, rotation = ?, section_index = ?, column_index = ?, map_x = ?, map_y = ? WHERE id = ?"
    )
    .bind(posX, posY, rotation, nextSecIdx, nextSecIdx, mapX, mapY, postId)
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
      rotation,
      sectionIndex: nextSecIdx,
      mapX,
      mapY
    }
  };
}

export async function duplicatePinboardBoard(db, adminUser, payload = {}, nowMs = Date.now()) {
  await ensurePadletReady(db);
  if (!isStaffUser(adminUser)) {
    return { status: 403, body: { ok: false, error: "Teacher access required." } };
  }
  const sourceId = Number(payload.sourceBoardId || payload.boardId || 0);
  if (!Number.isInteger(sourceId) || sourceId <= 0) {
    return { status: 400, body: { ok: false, error: "Invalid source board ID." } };
  }
  const srcRow = await db.prepare("SELECT * FROM padlet_boards WHERE id = ?").bind(sourceId).first();
  if (!srcRow) {
    return { status: 404, body: { ok: false, error: "Source board not found." } };
  }
  const src = formatBoardRow(srcRow);
  const targetClass = payload.className ? normalizeClassName(payload.className, src.class_name) : src.class_name;
  const newTitle =
    typeof payload.title === "string" && payload.title.trim()
      ? payload.title.trim().slice(0, 90)
      : `${src.title} (Copy)`.slice(0, 90);
  if (!checkPadletContent(newTitle, { checkEmoji: true }).ok) {
    return { status: 400, body: { ok: false, error: KIND_LANGUAGE_WARNING } };
  }

  const ins = await db
    .prepare(
      `INSERT INTO padlet_boards (
        class_name, title, prompt_text, theme_id, layout_type,
        columns_json, sections_enabled, sections_json, connectors_json,
        map_preset, map_image_url, starters_json, vocab_json,
        mystery_reveal, post_reveal_mode, max_posts_per_student, status,
        require_post_approval, allow_likes, allow_comments,
        comment_mode, comment_presets_json, require_comment_approval,
        is_frozen, anonymous_mode, dot_voting_enabled,
        reward_coins, comic_rows, spotlight_post_id, created_by, created_ms, updated_ms
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, '[]', ?, ?, ?, ?, ?, ?, ?, 'open', ?, ?, ?, ?, ?, ?, 0, ?, ?, ?, ?, 0, ?, ?, ?)`
    )
    .bind(
      targetClass,
      newTitle,
      src.prompt_text,
      src.theme_id,
      src.layout_type,
      JSON.stringify(src.columns),
      src.sections_enabled,
      JSON.stringify(src.sections),
      src.map_preset,
      src.map_image_url,
      JSON.stringify(src.starters),
      JSON.stringify(src.vocab),
      src.mystery_reveal,
      src.post_reveal_mode,
      src.max_posts_per_student,
      src.require_post_approval,
      src.allow_likes,
      src.allow_comments,
      src.comment_mode,
      JSON.stringify(src.comment_presets),
      src.require_comment_approval,
      src.anonymous_mode,
      src.dot_voting_enabled,
      src.reward_coins,
      src.comic_rows,
      adminUser.login_id,
      nowMs,
      nowMs
    )
    .run();

  const newId = Number(ins?.meta?.last_row_id || 0);
  const createdRow = await db.prepare("SELECT * FROM padlet_boards WHERE id = ?").bind(newId).first();
  const createdBoard = formatBoardRow(createdRow);
  return {
    status: 201,
    body: {
      ok: true,
      board: createdBoard,
      boards: [createdBoard]
    }
  };
}

export async function revealPinboardPosts(db, adminUser, payload = {}, nowMs = Date.now()) {
  await ensurePadletReady(db);
  if (!isStaffUser(adminUser)) {
    return { status: 403, body: { ok: false, error: "Only teachers can reveal face-down cards." } };
  }
  const boardId = Number(payload.boardId || 0);
  const postId = Number(payload.postId || 0);
  const revealAll = payload.revealAll === true;

  if (revealAll) {
    if (!Number.isInteger(boardId) || boardId <= 0) {
      return { status: 400, body: { ok: false, error: "Invalid board ID." } };
    }
    await db.batch([
      db.prepare("UPDATE padlet_posts SET is_revealed = 1 WHERE board_id = ?").bind(boardId),
      db.prepare("UPDATE padlet_boards SET updated_ms = ? WHERE id = ?").bind(nowMs, boardId)
    ]);
    return {
      status: 200,
      body: { ok: true, boardId, revealedAll: true }
    };
  }

  if (!Number.isInteger(postId) || postId <= 0) {
    return { status: 400, body: { ok: false, error: "Invalid post ID." } };
  }
  const pRow = await db.prepare("SELECT id, board_id, is_revealed FROM padlet_posts WHERE id = ?").bind(postId).first();
  if (!pRow) {
    return { status: 404, body: { ok: false, error: "Note not found." } };
  }
  const nextVal = payload.revealed !== undefined ? (payload.revealed ? 1 : 0) : 1;
  await db.batch([
    db.prepare("UPDATE padlet_posts SET is_revealed = ? WHERE id = ?").bind(nextVal, postId),
    db.prepare("UPDATE padlet_boards SET updated_ms = ? WHERE id = ?").bind(nowMs, pRow.board_id)
  ]);
  return {
    status: 200,
    body: {
      ok: true,
      boardId: Number(pRow.board_id),
      postId,
      isRevealed: nextVal
    }
  };
}

export async function handlePinboardProofreadSlip(db, user, payload = {}, nowMs = Date.now()) {
  await ensurePadletReady(db);
  const action = String(payload.action || "create").trim().toLowerCase();
  const staff = isStaffUser(user);

  if (action === "accept" || action === "dismiss") {
    const slipId = Number(payload.slipId || 0);
    if (!Number.isInteger(slipId) || slipId <= 0) {
      return { status: 400, body: { ok: false, error: "Invalid proofreading slip ID." } };
    }
    const slip = await db.prepare("SELECT * FROM padlet_proofread_slips WHERE id = ?").bind(slipId).first();
    if (!slip) {
      return { status: 404, body: { ok: false, error: "Proofreading slip not found." } };
    }
    const postRow = await db
      .prepare(
        `SELECT p.*, b.is_frozen, b.class_name
         FROM padlet_posts p
         INNER JOIN padlet_boards b ON b.id = p.board_id
         WHERE p.id = ?`
      )
      .bind(slip.post_id)
      .first();
    if (!postRow) {
      return { status: 404, body: { ok: false, error: "Target note not found." } };
    }
    const isPostOwner = String(postRow.author_login_id || "").toLowerCase() === String(user.login_id || "").toLowerCase();
    if (!staff && (!isPostOwner || Number(postRow.is_frozen) === 1)) {
      return { status: 403, body: { ok: false, error: "Only the note's author or teacher can accept or dismiss slips." } };
    }
    if (slip.status !== "open") {
      return { status: 200, body: { ok: true, boardId: Number(slip.board_id), postId: Number(slip.post_id), alreadyResolved: true } };
    }

    if (action === "dismiss") {
      await db.prepare("UPDATE padlet_proofread_slips SET status = 'dismissed' WHERE id = ?").bind(slipId).run();
      return { status: 200, body: { ok: true, action: "dismiss", boardId: Number(slip.board_id), postId: Number(slip.post_id), slipId } };
    }

    // Accept correction slip: update note body_text cleanly and grant +3 Coins to peer proofreader
    let updatedBody = String(postRow.body_text || "");
    const orig = String(slip.original_text || "").trim();
    const sugg = String(slip.suggested_text || "").trim();
    if (orig && updatedBody.toLowerCase().includes(orig.toLowerCase())) {
      const rx = new RegExp(escapeRegex(orig), "i");
      updatedBody = updatedBody.replace(rx, sugg).slice(0, 600);
    } else if (sugg && !updatedBody.includes(sugg)) {
      updatedBody = `${updatedBody} (${sugg})`.slice(0, 600);
    }

    await db.batch([
      db.prepare("UPDATE padlet_proofread_slips SET status = 'accepted' WHERE id = ?").bind(slipId),
      db
        .prepare("UPDATE padlet_posts SET body_text = ?, proofread_accepted_count = COALESCE(proofread_accepted_count, 0) + 1 WHERE id = ?")
        .bind(updatedBody, postRow.id),
      db.prepare("UPDATE padlet_boards SET updated_ms = ? WHERE id = ?").bind(nowMs, postRow.board_id)
    ]);

    let reward = { awarded: false, coinsAwarded: 0, bondsAwarded: 0, bondClass: null };
    if (String(slip.author_login_id || "").toLowerCase() !== String(postRow.author_login_id || "").toLowerCase()) {
      reward = await grantPadletRewardByLoginId(
        db,
        slip.author_login_id,
        {
          runId: `pinboard-slip-${slipId}`,
          gameKey: "pinboard_proofread",
          coins: PROOFREAD_SLIP_REWARD,
          bonds: PROOFREAD_SLIP_REWARD,
          label: "Pinboard Peer Proofreading"
        },
        nowMs
      );
    }

    return {
      status: 200,
      body: {
        ok: true,
        action: "accept",
        boardId: Number(postRow.board_id),
        postId: Number(postRow.id),
        slipId,
        updatedBody,
        coinsAwarded: reward.coinsAwarded || 0,
        bondClass: reward.bondClass
      }
    };
  }

  // Create new Peer Proofreading Slip
  const postId = Number(payload.postId || 0);
  if (!Number.isInteger(postId) || postId <= 0) {
    return { status: 400, body: { ok: false, error: "Invalid post ID." } };
  }
  const originalText = typeof payload.originalText === "string" ? payload.originalText.trim().slice(0, 80) : "";
  const suggestedText = typeof payload.suggestedText === "string" ? payload.suggestedText.trim().slice(0, 120) : "";
  if (!suggestedText) {
    return { status: 400, body: { ok: false, error: "Please enter a suggested correction." } };
  }

  // Enforce -50 Coins profanity & emoji check on both fields
  if (
    !checkPadletContent(suggestedText, { checkEmoji: true }).ok ||
    (originalText && !checkPadletContent(originalText, { checkEmoji: true }).ok)
  ) {
    return applyStudentProfanityOrEmojiPenalty(db, user, nowMs);
  }

  const postRow = await db
    .prepare(
      `SELECT p.id, p.board_id, p.status, b.class_name, b.status AS board_status, b.is_frozen
       FROM padlet_posts p
       INNER JOIN padlet_boards b ON b.id = p.board_id
       WHERE p.id = ?`
    )
    .bind(postId)
    .first();
  if (!postRow || postRow.status !== "approved") {
    return { status: 404, body: { ok: false, error: "Approved note not found." } };
  }
  if (!staff) {
    const studentCls = normalizeClassName(user.class, "4A");
    if (String(postRow.class_name || "").toUpperCase() !== studentCls) {
      return { status: 403, body: { ok: false, error: "You can only proofread notes on your own class board." } };
    }
    if (postRow.board_status !== "open" || Number(postRow.is_frozen) === 1) {
      return { status: 403, body: { ok: false, error: "This pinboard is currently frozen or locked." } };
    }
  }

  const ins = await db
    .prepare(
      `INSERT INTO padlet_proofread_slips (
        board_id, post_id, author_login_id, author_display_name, original_text, suggested_text, status, created_ms
      ) VALUES (?, ?, ?, ?, ?, ?, 'open', ?)`
    )
    .bind(
      postRow.board_id,
      postId,
      user.login_id,
      user.display_name || user.login_id,
      originalText,
      suggestedText,
      nowMs
    )
    .run();

  return {
    status: 201,
    body: {
      ok: true,
      boardId: Number(postRow.board_id),
      postId,
      slip: {
        id: Number(ins?.meta?.last_row_id || 0),
        post_id: postId,
        author_tag: formatPinboardAuthorTag({
          displayName: user.display_name || user.login_id,
          classNumber: user.class_number,
          role: user.role,
          authorClass: user.class
        }),
        original_text: originalText,
        suggested_text: suggestedText,
        status: "open",
        isOwn: true,
        created_ms: nowMs
      }
    }
  };
}

export async function togglePinboardDotVote(db, user, payload = {}, nowMs = Date.now()) {
  await ensurePadletReady(db);
  const postId = Number(payload.postId || 0);
  if (!Number.isInteger(postId) || postId <= 0) {
    return { status: 400, body: { ok: false, error: "Invalid post ID." } };
  }
  const postRow = await db
    .prepare(
      `SELECT p.id, p.board_id, p.status, b.class_name, b.dot_voting_enabled, b.is_frozen, b.status AS board_status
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
      return { status: 403, body: { ok: false, error: "You can only vote on your own class pinboard." } };
    }
    if (Number(postRow.dot_voting_enabled) !== 1) {
      return { status: 403, body: { ok: false, error: "3-Sticker Dot Voting is not open on this board." } };
    }
    if (Number(postRow.is_frozen) === 1 || postRow.board_status !== "open") {
      return { status: 403, body: { ok: false, error: "This pinboard is currently frozen or locked." } };
    }
  }

  const boardId = Number(postRow.board_id);
  const { results: myRows } = await db
    .prepare("SELECT post_id, sticker_slot FROM padlet_dot_votes WHERE board_id = ? AND LOWER(login_id) = LOWER(?) ORDER BY sticker_slot ASC")
    .bind(boardId, user.login_id)
    .all();

  const existingOnPost = (myRows || []).find((r) => Number(r.post_id) === postId);
  const forceAdd = payload.mode === "add";
  if (existingOnPost && !forceAdd) {
    await db
      .prepare("DELETE FROM padlet_dot_votes WHERE board_id = ? AND LOWER(login_id) = LOWER(?) AND sticker_slot = ?")
      .bind(boardId, user.login_id, existingOnPost.sticker_slot)
      .run();
  } else {
    if ((myRows || []).length >= MAX_DOT_VOTES_PER_BOARD) {
      return {
        status: 409,
        body: { ok: false, error: "All 3 Gold Foil Stickers placed! Tap one of your voted notes to peel a sticker back." }
      };
    }
    const usedSlots = new Set((myRows || []).map((r) => Number(r.sticker_slot)));
    let freeSlot = 1;
    while (usedSlots.has(freeSlot) && freeSlot <= MAX_DOT_VOTES_PER_BOARD) freeSlot += 1;
    await db
      .prepare("INSERT INTO padlet_dot_votes (board_id, post_id, login_id, sticker_slot, created_ms) VALUES (?, ?, ?, ?, ?)")
      .bind(boardId, postId, user.login_id, freeSlot, nowMs)
      .run();
  }

  const [postCntRow, myCntRow] = await db.batch([
    db.prepare("SELECT COUNT(*) AS cnt FROM padlet_dot_votes WHERE board_id = ? AND post_id = ?").bind(boardId, postId),
    db.prepare("SELECT COUNT(*) AS cnt FROM padlet_dot_votes WHERE board_id = ? AND LOWER(login_id) = LOWER(?)").bind(boardId, user.login_id)
  ]);

  const dotVotesCount = Number(postCntRow?.results?.[0]?.cnt || 0);
  const myUsed = Number(myCntRow?.results?.[0]?.cnt || 0);
  return {
    status: 200,
    body: {
      ok: true,
      boardId,
      postId,
      dotVotesCount,
      remainingDots: Math.max(0, MAX_DOT_VOTES_PER_BOARD - myUsed)
    }
  };
}

export async function togglePinboardMasterySeal(db, adminUser, payload = {}, nowMs = Date.now()) {
  await ensurePadletReady(db);
  if (!isStaffUser(adminUser)) {
    return { status: 403, body: { ok: false, error: "Only teachers can award the Mastery Seal." } };
  }
  const postId = Number(payload.postId || 0);
  if (!Number.isInteger(postId) || postId <= 0) {
    return { status: 400, body: { ok: false, error: "Invalid post ID." } };
  }
  const postRow = await db.prepare("SELECT * FROM padlet_posts WHERE id = ?").bind(postId).first();
  if (!postRow) {
    return { status: 404, body: { ok: false, error: "Note not found." } };
  }
  const nextVal = payload.value !== undefined ? (payload.value ? 1 : 0) : Number(postRow.is_mastery_seal) === 1 ? 0 : 1;
  await db.batch([
    db.prepare("UPDATE padlet_posts SET is_mastery_seal = ?, status = 'approved', is_revealed = 1 WHERE id = ?").bind(nextVal, postId),
    db.prepare("UPDATE padlet_boards SET updated_ms = ? WHERE id = ?").bind(nowMs, postRow.board_id)
  ]);

  let coinsAwarded = 0;
  let bondClass = null;
  let seedDrop = null;
  if (nextVal === 1) {
    const r = await grantPadletRewardByLoginId(
      db,
      postRow.author_login_id,
      {
        runId: `pinboard-mastery-${postId}`,
        gameKey: "pinboard_mastery",
        coins: MASTERY_SEAL_REWARD,
        bonds: MASTERY_SEAL_REWARD,
        label: "Pinboard Mastery Seal"
      },
      nowMs
    );
    coinsAwarded = r.coinsAwarded || 0;
    bondClass = r.bondClass || null;
    seedDrop = await safeRollSeedDrop(
      db,
      { login_id: postRow.author_login_id },
      {
        kind: "daily",
        accuracy: 100,
        topThree: true,
        sourceRef: `pinboard-mastery-seed-${postId}`
      },
      { nowMs }
    );
  }

  return {
    status: 200,
    body: {
      ok: true,
      boardId: Number(postRow.board_id),
      postId,
      isMasterySeal: nextVal,
      coinsAwarded,
      bondClass,
      seedDrop
    }
  };
}

export async function updatePinboardConnectors(db, user, payload = {}, nowMs = Date.now()) {
  await ensurePadletReady(db);
  const boardId = Number(payload.boardId || 0);
  if (!Number.isInteger(boardId) || boardId <= 0) {
    return { status: 400, body: { ok: false, error: "Invalid board ID." } };
  }
  const boardRow = await db.prepare("SELECT * FROM padlet_boards WHERE id = ?").bind(boardId).first();
  if (!boardRow) {
    return { status: 404, body: { ok: false, error: "Board not found." } };
  }
  const board = formatBoardRow(boardRow);
  const staff = isStaffUser(user);
  if (!staff) {
    const studentCls = normalizeClassName(user.class, "4A");
    if (board.class_name.toUpperCase() !== studentCls || board.status !== "open" || board.is_frozen === 1) {
      return { status: 403, body: { ok: false, error: "Board connectors cannot be edited right now." } };
    }
  }

  let list = [...board.connectors];
  const action = String(payload.action || "toggle").trim().toLowerCase();
  if (action === "clear" && staff) {
    list = [];
  } else {
    const fromId = Number(payload.fromId || 0);
    const toId = Number(payload.toId || 0);
    if (!Number.isInteger(fromId) || !Number.isInteger(toId) || fromId <= 0 || toId <= 0 || fromId === toId) {
      return { status: 400, body: { ok: false, error: "Select two distinct notes to connect." } };
    }
    const existingIdx = list.findIndex(
      (c) => (c.fromId === fromId && c.toId === toId) || (action === "remove" && c.fromId === toId && c.toId === fromId)
    );
    if (existingIdx >= 0 && (action === "toggle" || action === "remove")) {
      list.splice(existingIdx, 1);
    } else if (action !== "remove") {
      const style = PINBOARD_CONNECTOR_STYLES.includes(payload.style) ? payload.style : "string";
      const rawLabel = typeof payload.label === "string" ? payload.label.trim().slice(0, 36) : "";
      if (rawLabel && !checkPadletContent(rawLabel, { checkEmoji: true }).ok) {
        return applyStudentProfanityOrEmojiPenalty(db, user, nowMs);
      }
      list.push({ id: `${fromId}_${toId}`, fromId, toId, style, label: rawLabel });
    }
  }

  const sanitized = sanitizeConnectorsList(list);
  await db
    .prepare("UPDATE padlet_boards SET connectors_json = ?, updated_ms = ? WHERE id = ?")
    .bind(JSON.stringify(sanitized), nowMs, boardId)
    .run();

  return {
    status: 200,
    body: {
      ok: true,
      boardId,
      connectors: sanitized
    }
  };
}

export async function exportPinboardToQuizDeck(db, adminUser, payload = {}, nowMs = Date.now()) {
  await ensurePadletReady(db);
  if (!isStaffUser(adminUser)) {
    return { status: 403, body: { ok: false, error: "Teacher access required." } };
  }
  const boardId = Number(payload.boardId || 0);
  if (!Number.isInteger(boardId) || boardId <= 0) {
    return { status: 400, body: { ok: false, error: "Invalid board ID." } };
  }
  const boardRow = await db.prepare("SELECT * FROM padlet_boards WHERE id = ?").bind(boardId).first();
  if (!boardRow) {
    return { status: 404, body: { ok: false, error: "Board not found." } };
  }
  const board = formatBoardRow(boardRow);
  const { results: postRows } = await db
    .prepare(
      `SELECT p.*, u.class_number AS author_class_number, u.role AS author_role
       FROM padlet_posts p
       LEFT JOIN users u ON LOWER(u.login_id) = LOWER(p.author_login_id)
       WHERE p.board_id = ? AND p.status = 'approved'
       ORDER BY p.is_mastery_seal DESC, p.is_golden_pin DESC, p.likes_count DESC, p.created_ms ASC
       LIMIT 30`
    )
    .bind(boardId)
    .all();

  const approved = postRows || [];
  if (approved.length === 0) {
    return { status: 400, body: { ok: false, error: "Approve at least one note on this board before building a Quiz Deck." } };
  }

  const vocabPool = board.vocab.length >= 4
    ? [...board.vocab]
    : ["wonderful", "exciting", "cheerful", "carefully", "together", "yesterday"];

  const items = [];
  for (let i = 0; i < approved.length && items.length < 20; i += 1) {
    const p = approved[i];
    const cleanSentence = String(p.body_text || "").replace(/\s+/g, " ").trim();
    if (!cleanSentence) continue;
    const analysis = analyzePostVocabulary(cleanSentence, board.vocab);

    if (analysis.matchedVocab.length > 0) {
      const targetWord = analysis.matchedVocab[0];
      const blanked = cleanSentence.replace(new RegExp(escapeRegex(targetWord), "i"), "______").slice(0, 140);
      const distractors = vocabPool
        .filter((w) => w.toLowerCase() !== targetWord.toLowerCase())
        .slice(0, 3);
      while (distractors.length < 3) {
        distractors.push(`Word ${distractors.length + 1}`);
      }
      const correctIdx = i % 4;
      const opts = [...distractors];
      opts.splice(correctIdx, 0, targetWord);
      items.push({
        type: "quiz",
        prompt: `Fill in the missing target vocabulary word: "${blanked}"`,
        options: opts.slice(0, 4),
        correct_indices: [correctIdx],
        time_limit: 20
      });
    } else {
      const authorTag = formatPinboardAuthorTag({
        displayName: p.author_display_name,
        classNumber: p.author_class_number,
        role: p.author_role,
        authorClass: p.author_class
      });
      const otherAuthors = Array.from(
        new Set(
          approved
            .filter((o) => o.id !== p.id)
            .map((o) =>
              formatPinboardAuthorTag({
                displayName: o.author_display_name,
                classNumber: o.author_class_number,
                role: o.author_role,
                authorClass: o.author_class
              })
            )
            .filter((a) => a !== authorTag)
        )
      ).slice(0, 3);
      while (otherAuthors.length < 3) {
        otherAuthors.push(`Classmate ${otherAuthors.length + 1}`);
      }
      const correctIdx = i % 4;
      const opts = [...otherAuthors];
      opts.splice(correctIdx, 0, authorTag);
      items.push({
        type: "quiz",
        prompt: `Which classmate pinned: "${cleanSentence.slice(0, 115)}"?`,
        options: opts.slice(0, 4),
        correct_indices: [correctIdx],
        time_limit: 20
      });
    }
  }

  const deckTitle = `${board.class_name} Pinboard Quiz: ${board.title}`.slice(0, 115);
  return saveLiveQuestionSet(
    db,
    adminUser,
    {
      title: deckTitle,
      grade_tag: board.class_name,
      items
    },
    nowMs
  );
}
