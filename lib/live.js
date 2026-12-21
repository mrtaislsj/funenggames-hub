// Backend D1 Engine for LIVE Whole-Class Interactive Quiz & Presentation System (Mode A)
// Strictly ZERO Unicode emojis and ZERO SVG elements anywhere in this module.

import { ensureHubTables, getUserProfile } from "./db.js";
import { depositExactClassBonds } from "./warfare.js";
import { safeRollSeedDrop } from "./greenhouse.js";
import {
  checkPadletContent,
  KIND_LANGUAGE_WARNING,
  PENALTY_ERROR_MESSAGE
} from "../public/padlet/padlet-profanity.js";
import {
  LIVE_BOSS_ROSTER,
  LIVE_GAME_MODES,
  LIVE_GAME_MODE_IDS,
  applyModeAction,
  applyModeAnswer,
  checkModePreAnswerGuard,
  chooseBalancedTeamId,
  finalizeBossTelegraphIfNeeded,
  getModeDefinition,
  initModeState,
  normalizeGameModeId,
  prepareModeRound,
  resolveClassicBountySteals,
  resolveModeRound,
  sanitizeModeStateForClient
} from "./live-modes.js";
import { activeRosterFromPlayers } from "./live-modes-batch-b.js";
import {
  applyBeatAction,
  applyPrechoiceScoring,
  computeMedallions,
  ensureBeatState,
  noteBeatRound,
  normalizeBeatConfig,
  recordBeatAnswer,
  resolveBeatRound,
  sanitizeBeatsForStudent
} from "./live-beats.js";

export {
  LIVE_BOSS_ROSTER,
  LIVE_GAME_MODES,
  LIVE_GAME_MODE_IDS,
  normalizeGameModeId
};

export const LIVE_CLASSES = Object.freeze(["3A", "3B", "3C", "3D", "4A", "4B", "4C"]);
export const LIVE_ADMIN_CLASSES = Object.freeze(["3A", "3B", "3C", "3D", "4A", "4B", "4C", "4D"]);

export const LIVE_THEMES = Object.freeze([
  "stadium",
  "synthwave",
  "castle",
  "arcade",
  "safari",
  "space",
  "gameshow",
  "classroom"
]);

export const SCORED_ITEM_TYPES = Object.freeze([
  "quiz",
  "true_false",
  "type_answer",
  "puzzle",
  "slider",
  "pin_answer"
]);

export const OPINION_ITEM_TYPES = Object.freeze([
  "poll",
  "word_cloud",
  "brainstorm",
  "drop_pin",
  "open_ended",
  "scale_nps"
]);

export const LIVE_ITEM_TYPES = Object.freeze([
  ...SCORED_ITEM_TYPES,
  ...OPINION_ITEM_TYPES,
  "slide"
]);

const SCORED_TYPE_SET = new Set(SCORED_ITEM_TYPES);
const OPINION_TYPE_SET = new Set(OPINION_ITEM_TYPES);
const VALID_TYPE_SET = new Set(LIVE_ITEM_TYPES);

export const LIVE_ANTI_MASH_MS = 1200;
export const LIVE_PENALTY_FINE = 50;
const STALE_ROOM_TTL_MS = 6 * 3600 * 1000; // 6 hours auto-expiry safety net

const _liveTablesReadyByDb = new WeakMap();

export function isStaffUser(user) {
  const r = String(user?.role || "").toLowerCase();
  const c = String(user?.class || "").trim().toLowerCase();
  return r === "admin" || r === "teacher" || c === "staff";
}

function clampNum(val, min, max, fallback) {
  const n = Number(val);
  if (!Number.isFinite(n)) return fallback;
  return Math.max(min, Math.min(max, n));
}

function clampInt(val, min, max, fallback) {
  return Math.round(clampNum(val, min, max, fallback));
}

function safeParseJson(raw, fallback) {
  if (raw !== null && typeof raw === "object") return raw;
  if (typeof raw !== "string" || !raw.trim()) return fallback;
  try {
    const parsed = JSON.parse(raw);
    return parsed ?? fallback;
  } catch {
    return fallback;
  }
}

function sanitizeHttpsOrLocalUrl(urlStr) {
  const raw = typeof urlStr === "string" ? urlStr.trim() : "";
  if (!raw || raw.length > 1024) return "";
  if (raw.startsWith("/") && !raw.startsWith("//") && !raw.includes("..")) {
    return raw;
  }
  try {
    const parsed = new URL(raw);
    if (parsed.protocol !== "https:") return "";
    return parsed.toString();
  } catch {
    return "";
  }
}

export function normalizeThemeId(raw) {
  const t = String(raw || "").trim().toLowerCase();
  return LIVE_THEMES.includes(t) ? t : "stadium";
}

export function normalizeClassFilter(input) {
  if (!input) return "";
  const rawList = Array.isArray(input)
    ? input
    : String(input)
        .split(",")
        .map((s) => s.trim());
  const picked = new Set();
  for (const token of rawList) {
    const up = String(token || "").trim().toUpperCase();
    if (!up || up === "ALL" || up === "ALL CLASSES") {
      if (rawList.length === 1) return "";
      continue;
    }
    if (LIVE_ADMIN_CLASSES.includes(up)) {
      picked.add(up);
    }
  }
  if (picked.size === 0 || (!picked.has("4D") && picked.size === LIVE_CLASSES.length)) {
    return "";
  }
  return LIVE_ADMIN_CLASSES.filter((c) => picked.has(c)).join(",");
}

export function parseClassFilterList(classFilter) {
  const norm = normalizeClassFilter(classFilter);
  return norm ? norm.split(",") : [];
}

export function doesRoomTargetClass(classFilter, studentClass) {
  const cls = String(studentClass || "").trim().toUpperCase();
  if (!cls || cls === "STAFF") return false;
  const list = parseClassFilterList(classFilter);
  if (cls === "4D") {
    return list.includes("4D");
  }
  if (list.length === 0) {
    return true;
  }
  return list.includes(cls);
}

/* =========================================================================
   D1 SCHEMA INITIALIZATION & SAFE ADDITIVE MIGRATIONS
   ========================================================================= */

export async function ensureLiveTables(db) {
  if (_liveTablesReadyByDb.get(db) === true) return;
  await _runEnsureLiveTables(db);
  _liveTablesReadyByDb.set(db, true);
}

async function _runEnsureLiveTables(db) {
  await ensureHubTables(db);

  const check = await db
    .prepare(
      "SELECT COUNT(*) AS cnt FROM sqlite_master WHERE type = 'table' AND name IN ('live_question_sets', 'live_rooms', 'live_players', 'live_answers', 'live_votes')"
    )
    .first();

  if ((check?.cnt ?? 0) < 5) {
    await db.batch([
      db.prepare(`
        CREATE TABLE IF NOT EXISTS live_question_sets (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          title TEXT NOT NULL,
          grade_tag TEXT NOT NULL DEFAULT 'P3-P4',
          items_json TEXT NOT NULL DEFAULT '[]',
          created_by TEXT NOT NULL,
          created_ms INTEGER NOT NULL
        )
      `),
      db.prepare(`
        CREATE TABLE IF NOT EXISTS live_rooms (
          pin TEXT PRIMARY KEY,
          mode TEXT NOT NULL DEFAULT 'live',
          visibility TEXT NOT NULL DEFAULT 'class',
          class_filter TEXT NOT NULL DEFAULT '',
          host_login_id TEXT NOT NULL,
          set_id INTEGER NOT NULL,
          mirror_on_ipad INTEGER NOT NULL DEFAULT 1,
          status TEXT NOT NULL DEFAULT 'lobby',
          phase TEXT NOT NULL DEFAULT 'lobby',
          state_version INTEGER NOT NULL DEFAULT 1,
          current_index INTEGER NOT NULL DEFAULT 0,
          phase_started_ms INTEGER NOT NULL DEFAULT 0,
          boss_hp INTEGER NOT NULL DEFAULT 0,
          boss_max_hp INTEGER NOT NULL DEFAULT 0,
          created_ms INTEGER NOT NULL,
          theme_id TEXT NOT NULL DEFAULT 'stadium',
          game_mode TEXT NOT NULL DEFAULT 'classic',
          rewards_paid INTEGER NOT NULL DEFAULT 0,
          phase_meta_json TEXT NOT NULL DEFAULT '{}'
        )
      `),
      db.prepare(`
        CREATE TABLE IF NOT EXISTS live_players (
          pin TEXT NOT NULL,
          login_id TEXT NOT NULL,
          display_name TEXT NOT NULL,
          class_name TEXT NOT NULL DEFAULT '',
          pet_id TEXT NOT NULL DEFAULT '',
          team_id TEXT NOT NULL DEFAULT '',
          role_meta_json TEXT NOT NULL DEFAULT '{}',
          score INTEGER NOT NULL DEFAULT 0,
          streak INTEGER NOT NULL DEFAULT 0,
          progress_step INTEGER NOT NULL DEFAULT 0,
          is_ready INTEGER NOT NULL DEFAULT 1,
          last_seen_ms INTEGER NOT NULL,
          PRIMARY KEY (pin, login_id)
        )
      `),
      db.prepare(`
        CREATE TABLE IF NOT EXISTS live_answers (
          pin TEXT NOT NULL,
          item_index INTEGER NOT NULL,
          login_id TEXT NOT NULL,
          answer_json TEXT NOT NULL DEFAULT '{}',
          is_correct INTEGER NOT NULL DEFAULT 0,
          points_awarded INTEGER NOT NULL DEFAULT 0,
          votes_count INTEGER NOT NULL DEFAULT 0,
          answered_ms INTEGER NOT NULL,
          PRIMARY KEY (pin, item_index, login_id)
        )
      `),
      db.prepare(`
        CREATE TABLE IF NOT EXISTS live_votes (
          pin TEXT NOT NULL,
          item_index INTEGER NOT NULL,
          voter_login_id TEXT NOT NULL,
          target_login_id TEXT NOT NULL,
          PRIMARY KEY (pin, item_index, voter_login_id, target_login_id)
        )
      `)
    ]);
  }

  try {
    const info = await db.prepare("PRAGMA table_info(live_rooms)").all();
    const cols = new Set((info?.results || []).map((c) => String(c.name || "").toLowerCase()));
    const additive = [
      ["theme_id", "ALTER TABLE live_rooms ADD COLUMN theme_id TEXT NOT NULL DEFAULT 'stadium'"],
      ["game_mode", "ALTER TABLE live_rooms ADD COLUMN game_mode TEXT NOT NULL DEFAULT 'classic'"],
      ["rewards_paid", "ALTER TABLE live_rooms ADD COLUMN rewards_paid INTEGER NOT NULL DEFAULT 0"],
      ["phase_meta_json", "ALTER TABLE live_rooms ADD COLUMN phase_meta_json TEXT NOT NULL DEFAULT '{}'"]
    ];
    for (const [col, ddl] of additive) {
      if (!cols.has(col)) {
        try {
          await db.prepare(ddl).run();
        } catch {
          // Ignore concurrent isolate migration race
        }
      }
    }

    const pInfo = await db.prepare("PRAGMA table_info(live_players)").all();
    const pCols = new Set((pInfo?.results || []).map((c) => String(c.name || "").toLowerCase()));
    const pAdditive = [
      ["team_id", "ALTER TABLE live_players ADD COLUMN team_id TEXT NOT NULL DEFAULT ''"],
      ["role_meta_json", "ALTER TABLE live_players ADD COLUMN role_meta_json TEXT NOT NULL DEFAULT '{}'"]
    ];
    for (const [col, ddl] of pAdditive) {
      if (!pCols.has(col)) {
        try {
          await db.prepare(ddl).run();
        } catch {
          // Ignore concurrent isolate migration race
        }
      }
    }
  } catch {
    // Defensive fallback if PRAGMA is unavailable
  }

  try {
    await db.batch([
      db.prepare("CREATE INDEX IF NOT EXISTS idx_live_rooms_status_created ON live_rooms (status, created_ms DESC)"),
      db.prepare("CREATE INDEX IF NOT EXISTS idx_live_answers_pin_item ON live_answers (pin, item_index)"),
      db.prepare("CREATE INDEX IF NOT EXISTS idx_live_votes_pin_item ON live_votes (pin, item_index)")
    ]);
  } catch {
    // Ignore concurrent index creation
  }
}

/* =========================================================================
   13-FORMAT ITEM SANITIZATION & DETERMINISTIC SHUFFLE
   ========================================================================= */

export function stripEmojiChars(str) {
  return String(str || "")
    .replace(/\p{Extended_Pictographic}|[\u{1F1E6}-\u{1F1FF}\u{2600}-\u{27BF}]/gu, "")
    .trim();
}

export function sanitizeLiveItem(raw, index = 0) {
  if (!raw || typeof raw !== "object") return null;
  const type = String(raw.type || "").trim().toLowerCase();
  if (!VALID_TYPE_SET.has(type)) return null;

  const id = String(raw.id || `item_${index + 1}`).trim().slice(0, 48) || `item_${index + 1}`;
  const prompt = stripEmojiChars(raw.prompt ?? raw.question ?? raw.title ?? "").slice(0, 220);
  const imageUrl = sanitizeHttpsOrLocalUrl(raw.image_url ?? raw.imageUrl ?? "");
  const defaultTime = SCORED_TYPE_SET.has(type)
    ? 20
    : type === "brainstorm" || type === "open_ended"
      ? 45
      : type === "slide"
        ? 0
        : 30;
  const timeLimit = type === "slide" ? 0 : clampInt(raw.time_limit ?? raw.timeLimit, 5, 180, defaultTime);
  const pointsBase = SCORED_TYPE_SET.has(type)
    ? clampInt(raw.points_base ?? raw.pointsBase, 500, 2000, 1000)
    : 0;

  const explanation = stripEmojiChars(raw.explanation ?? raw.tip ?? "").slice(0, 180);

  const base = {
    id,
    type,
    prompt: prompt || (type === "slide" ? "Lesson Slide" : `Question ${index + 1}`),
    image_url: imageUrl,
    time_limit: timeLimit,
    points_base: pointsBase,
    ...(explanation ? { explanation } : {})
  };

  if (type === "quiz") {
    const rawOpts = Array.isArray(raw.options) ? raw.options : [];
    const options = rawOpts
      .map((o) => stripEmojiChars(o).slice(0, 90))
      .filter(Boolean)
      .slice(0, 6);
    while (options.length < 2) {
      options.push(`Option ${options.length + 1}`);
    }
    const rawCorrect = Array.isArray(raw.correct_indices ?? raw.correctIndices)
      ? raw.correct_indices ?? raw.correctIndices
      : Number.isInteger(Number(raw.correct_index ?? raw.correctIndex))
        ? [Number(raw.correct_index ?? raw.correctIndex)]
        : [0];
    const validSet = new Set();
    for (const c of rawCorrect) {
      const idx = Number(c);
      if (Number.isInteger(idx) && idx >= 0 && idx < options.length) {
        validSet.add(idx);
      }
    }
    if (validSet.size === 0) validSet.add(0);
    const correctIndices = [...validSet].sort((a, b) => a - b);
    const multiSelect =
      raw.multi_select !== undefined
        ? Boolean(raw.multi_select)
        : raw.multiSelect !== undefined
          ? Boolean(raw.multiSelect)
          : correctIndices.length > 1;
    return {
      ...base,
      options,
      correct_indices: correctIndices,
      multi_select: multiSelect
    };
  }

  if (type === "true_false") {
    let correctIndex = 0;
    if (raw.correct_index !== undefined || raw.correctIndex !== undefined) {
      correctIndex = Number(raw.correct_index ?? raw.correctIndex) === 1 ? 1 : 0;
    } else if (typeof raw.correct_answer === "boolean") {
      correctIndex = raw.correct_answer ? 0 : 1;
    } else if (String(raw.correct_answer || "").toLowerCase() === "false") {
      correctIndex = 1;
    }
    return {
      ...base,
      options: ["True", "False"],
      correct_index: correctIndex
    };
  }

  if (type === "type_answer") {
    const rawAns = Array.isArray(raw.acceptable_answers ?? raw.acceptableAnswers)
      ? raw.acceptable_answers ?? raw.acceptableAnswers
      : typeof raw.acceptable_answers === "string"
        ? raw.acceptable_answers.split(",")
        : [];
    const acceptable = rawAns
      .map((a) => stripEmojiChars(a).slice(0, 20))
      .filter(Boolean)
      .slice(0, 4);
    if (acceptable.length === 0) acceptable.push("answer");
    return {
      ...base,
      acceptable_answers: acceptable
    };
  }

  if (type === "puzzle") {
    const rawItems = Array.isArray(raw.items) ? raw.items : [];
    const items = rawItems
      .map((x) => stripEmojiChars(x).slice(0, 80))
      .filter(Boolean)
      .slice(0, 4);
    while (items.length < 3) {
      items.push(`Step ${items.length + 1}`);
    }
    return {
      ...base,
      items
    };
  }

  if (type === "slider") {
    const min = clampNum(raw.min, -100000, 100000, 0);
    const max = Math.max(min + 1, clampNum(raw.max, min + 1, 100000, 100));
    const step = clampNum(raw.step, 0.1, Math.max(1, max - min), 1);
    const targetValue = clampNum(raw.target_value ?? raw.targetValue, min, max, Math.round((min + max) / 2));
    const margin = clampNum(raw.margin, 0, max - min, Math.round((max - min) * 0.05));
    const unit = stripEmojiChars(raw.unit || "").slice(0, 16);
    return {
      ...base,
      min,
      max,
      step,
      target_value: targetValue,
      margin,
      unit
    };
  }

  if (type === "pin_answer") {
    const t = raw.target && typeof raw.target === "object" ? raw.target : raw;
    const x = clampNum(t.x ?? t.target_x, 0, 1, 0.5);
    const y = clampNum(t.y ?? t.target_y, 0, 1, 0.5);
    const radius = clampNum(t.radius ?? t.target_radius, 0.03, 0.45, 0.12);
    return {
      ...base,
      target: {
        x: Number(x.toFixed(4)),
        y: Number(y.toFixed(4)),
        radius: Number(radius.toFixed(4))
      }
    };
  }

  if (type === "poll") {
    const rawOpts = Array.isArray(raw.options) ? raw.options : [];
    const options = rawOpts
      .map((o) => stripEmojiChars(o).slice(0, 90))
      .filter(Boolean)
      .slice(0, 6);
    while (options.length < 2) {
      options.push(`Choice ${options.length + 1}`);
    }
    return {
      ...base,
      options
    };
  }

  if (type === "word_cloud") {
    return {
      ...base,
      max_len: 25
    };
  }

  if (type === "brainstorm") {
    return {
      ...base,
      max_len: 120,
      max_votes: 2
    };
  }

  if (type === "drop_pin") {
    return {
      ...base
    };
  }

  if (type === "open_ended") {
    return {
      ...base,
      max_len: 200
    };
  }

  if (type === "scale_nps") {
    const scaleTypeRaw = String(raw.scale_type ?? raw.scaleType ?? "1_5").trim().toLowerCase();
    const scaleType = ["1_5", "1_10", "0_10_nps"].includes(scaleTypeRaw) ? scaleTypeRaw : "1_5";
    const min = scaleType === "0_10_nps" ? 0 : 1;
    const max = scaleType === "1_5" ? 5 : 10;
    const lowLabel = stripEmojiChars(raw.low_label ?? raw.lowLabel ?? "Low").slice(0, 32) || "Low";
    const highLabel = stripEmojiChars(raw.high_label ?? raw.highLabel ?? "High").slice(0, 32) || "High";
    return {
      ...base,
      scale_type: scaleType,
      min,
      max,
      low_label: lowLabel,
      high_label: highLabel
    };
  }

  // slide
  const title = stripEmojiChars(raw.title ?? raw.prompt ?? "Lesson Slide").slice(0, 140) || "Lesson Slide";
  const bodyText = stripEmojiChars(raw.body_text ?? raw.bodyText ?? "").slice(0, 800);
  const videoUrl = sanitizeHttpsOrLocalUrl(raw.video_url ?? raw.videoUrl ?? "");
  return {
    ...base,
    prompt: title,
    title,
    body_text: bodyText,
    video_url: videoUrl,
    time_limit: 0,
    points_base: 0
  };
}

export function deterministicShuffleIndices(length, seedStr) {
  const arr = Array.from({ length: Math.max(0, Number(length) || 0) }, (_, i) => i);
  if (arr.length <= 1) return arr;
  let hash = 2166136261;
  const seed = String(seedStr || "");
  for (let i = 0; i < seed.length; i += 1) {
    hash ^= seed.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  for (let i = arr.length - 1; i > 0; i -= 1) {
    hash ^= hash << 13;
    hash ^= hash >>> 17;
    hash ^= hash << 5;
    const j = Math.abs(hash) % (i + 1);
    const tmp = arr[i];
    arr[i] = arr[j];
    arr[j] = tmp;
  }
  return arr;
}

export function getEffectiveRoomItems(formattedSet, room, meta = {}) {
  const rawItems = Array.isArray(formattedSet?.items) ? formattedSet.items : [];
  if (rawItems.length === 0) return [];
  const pin = String(room?.pin || "000000");

  let orderedIndices;
  if (meta?.randomize_questions) {
    const saved = Array.isArray(meta.item_order) ? meta.item_order : null;
    if (
      saved &&
      saved.length === rawItems.length &&
      saved.every((idx) => Number.isInteger(idx) && idx >= 0 && idx < rawItems.length)
    ) {
      orderedIndices = saved;
    } else {
      orderedIndices = deterministicShuffleIndices(rawItems.length, `${pin}:qorder`);
    }
  } else {
    orderedIndices = rawItems.map((_, idx) => idx);
  }

  const shouldShuffleAns = Boolean(meta?.randomize_answers);
  return orderedIndices.map((origIdx) => {
    const baseItem = rawItems[origIdx];
    if (!shouldShuffleAns || !baseItem) return baseItem;
    if ((baseItem.type === "quiz" || baseItem.type === "poll") && Array.isArray(baseItem.options) && baseItem.options.length > 1) {
      const perm = deterministicShuffleIndices(baseItem.options.length, `${pin}:ans:${baseItem.id || origIdx}`);
      const nextOptions = perm.map((oldIdx) => baseItem.options[oldIdx]);
      if (baseItem.type === "quiz" && Array.isArray(baseItem.correct_indices)) {
        const nextCorrect = baseItem.correct_indices
          .map((oldC) => perm.indexOf(oldC))
          .filter((idx) => idx >= 0)
          .sort((a, b) => a - b);
        return {
          ...baseItem,
          options: nextOptions,
          correct_indices: nextCorrect.length > 0 ? nextCorrect : [0]
        };
      }
      return {
        ...baseItem,
        options: nextOptions
      };
    }
    return baseItem;
  });
}

export function deterministicShufflePuzzle(items, seedStr) {
  const arr = items.slice();
  if (arr.length <= 1) return arr;
  let hash = 2166136261;
  for (let i = 0; i < seedStr.length; i += 1) {
    hash ^= seedStr.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  for (let i = arr.length - 1; i > 0; i -= 1) {
    hash ^= hash << 13;
    hash ^= hash >>> 17;
    hash ^= hash << 5;
    const j = Math.abs(hash) % (i + 1);
    const tmp = arr[i];
    arr[i] = arr[j];
    arr[j] = tmp;
  }
  const identical = arr.every((v, idx) => v === items[idx]);
  if (identical && arr.length >= 2) {
    const first = arr[0];
    arr[0] = arr[1];
    arr[1] = first;
  }
  return arr;
}

/* =========================================================================
   QUESTION SETS CRUD
   ========================================================================= */

function formatQuestionSetRow(row, includeItems = true) {
  if (!row) return null;
  const parsedItems = safeParseJson(row.items_json, []);
  const items = Array.isArray(parsedItems)
    ? parsedItems.map((it, idx) => sanitizeLiveItem(it, idx)).filter(Boolean)
    : [];
  return {
    id: Number(row.id),
    title: String(row.title || "Untitled Deck"),
    grade_tag: String(row.grade_tag || "P3-P4"),
    item_count: items.length,
    scored_count: items.filter((it) => SCORED_TYPE_SET.has(it.type)).length,
    opinion_count: items.filter((it) => OPINION_TYPE_SET.has(it.type)).length,
    slide_count: items.filter((it) => it.type === "slide").length,
    created_by: String(row.created_by || ""),
    created_ms: Number(row.created_ms) || 0,
    ...(includeItems ? { items } : {})
  };
}

export async function listLiveQuestionSets(db, { setId = null } = {}) {
  await ensureLiveTables(db);
  if (setId !== null && Number.isInteger(Number(setId)) && Number(setId) > 0) {
    const row = await db
      .prepare("SELECT * FROM live_question_sets WHERE id = ?")
      .bind(Number(setId))
      .first();
    if (!row) return { status: 404, body: { ok: false, error: "Question set not found." } };
    return { status: 200, body: { ok: true, set: formatQuestionSetRow(row, true) } };
  }

  const { results } = await db
    .prepare("SELECT * FROM live_question_sets ORDER BY created_ms DESC, id DESC LIMIT 100")
    .all();
  const sets = (results || []).map((r) => formatQuestionSetRow(r, true));
  return { status: 200, body: { ok: true, sets } };
}

export async function saveLiveQuestionSet(db, user, payload = {}, nowMs = Date.now()) {
  await ensureLiveTables(db);
  if (!isStaffUser(user)) {
    return { status: 403, body: { ok: false, error: "Teacher admin access required." } };
  }

  const action = String(payload.action || "save").trim().toLowerCase();
  if (action === "delete") {
    const delId = Number(payload.id ?? payload.setId ?? 0);
    if (!Number.isInteger(delId) || delId <= 0) {
      return { status: 400, body: { ok: false, error: "Invalid set ID." } };
    }
    await db.prepare("DELETE FROM live_question_sets WHERE id = ?").bind(delId).run();
    return { status: 200, body: { ok: true, deletedId: delId } };
  }

  const title = stripEmojiChars(payload.title || "").slice(0, 120);
  if (!title) {
    return { status: 400, body: { ok: false, error: "Please enter a deck title." } };
  }
  const gradeTag = stripEmojiChars(payload.grade_tag ?? payload.gradeTag ?? "P3-P4").slice(0, 24) || "P3-P4";
  const rawItems = Array.isArray(payload.items) ? payload.items : [];
  const items = rawItems
    .slice(0, 60)
    .map((it, idx) => sanitizeLiveItem(it, idx))
    .filter(Boolean);

  if (items.length === 0) {
    return { status: 400, body: { ok: false, error: "Add at least one valid question, opinion, or slide item." } };
  }

  const itemsJson = JSON.stringify(items);
  const editId = Number(payload.id ?? payload.setId ?? 0);

  if (Number.isInteger(editId) && editId > 0) {
    const existing = await db.prepare("SELECT id FROM live_question_sets WHERE id = ?").bind(editId).first();
    if (!existing) {
      return { status: 404, body: { ok: false, error: "Question set to update was not found." } };
    }
    await db
      .prepare("UPDATE live_question_sets SET title = ?, grade_tag = ?, items_json = ? WHERE id = ?")
      .bind(title, gradeTag, itemsJson, editId)
      .run();
    const row = await db.prepare("SELECT * FROM live_question_sets WHERE id = ?").bind(editId).first();
    return { status: 200, body: { ok: true, set: formatQuestionSetRow(row, true) } };
  }

  const ins = await db
    .prepare(
      "INSERT INTO live_question_sets (title, grade_tag, items_json, created_by, created_ms) VALUES (?, ?, ?, ?, ?)"
    )
    .bind(title, gradeTag, itemsJson, user.login_id, nowMs)
    .run();

  const newId = Number(ins?.meta?.last_row_id || 0);
  const row = await db.prepare("SELECT * FROM live_question_sets WHERE id = ?").bind(newId).first();
  return { status: 200, body: { ok: true, set: formatQuestionSetRow(row, true) } };
}

/* =========================================================================
   ACTIVE SESSION LOOKUP (FOR WATCHDOG, HUB LOCKOUT & FLASHING LED)
   ========================================================================= */

function isRoomFresh(row, nowMs) {
  const lastTouch = Math.max(Number(row?.created_ms) || 0, Number(row?.phase_started_ms) || 0);
  return lastTouch <= 0 || nowMs - lastTouch <= STALE_ROOM_TTL_MS;
}

async function getMpOpenBeaconSnapshot(db, normKey) {
  try {
    const { results } = await db
      .prepare(
        `SELECT id, title, class_filter, track, game_id, allow_student_create
         FROM mp_open_configs
         WHERE is_open = 1
         ORDER BY updated_ms DESC, id DESC
         LIMIT 25`
      )
      .all();
    const rows = results || [];
    const matched = rows.filter((c) => {
      if (normKey === "STAFF") return true;
      if (!normKey || normKey === "ALL") {
        return !parseClassFilterList(c.class_filter).includes("4D");
      }
      return doesRoomTargetClass(c.class_filter, normKey);
    });
    return {
      open: matched.length > 0,
      count: matched.length,
      titles: matched.slice(0, 3).map((c) => String(c.title || "Multiplayer Room"))
    };
  } catch {
    return { open: false, count: 0, titles: [] };
  }
}

export async function getActiveLiveRoomSnapshot(db, classKey = "", nowMs = Date.now()) {
  await ensureLiveTables(db);
  const normKey = String(classKey || "").trim().toUpperCase();
  const mpOpen = await getMpOpenBeaconSnapshot(db, normKey);

  const { results } = await db
    .prepare(
      `SELECT r.pin, r.mode, r.visibility, r.class_filter, r.host_login_id, r.set_id,
              r.mirror_on_ipad, r.status, r.phase, r.state_version, r.current_index,
              r.phase_started_ms, r.created_ms, r.theme_id, r.game_mode, s.title AS set_title
       FROM live_rooms r
       LEFT JOIN live_question_sets s ON s.id = r.set_id
       WHERE r.mode = 'live' AND r.status IN ('lobby', 'active')
       ORDER BY r.created_ms DESC
       LIMIT 12`
    )
    .all();

  const freshRooms = (results || []).filter((r) => isRoomFresh(r, nowMs));
  let matched = null;

  if (!normKey || normKey === "STAFF" || normKey === "ALL") {
    matched = freshRooms[0] || null;
  } else {
    matched = freshRooms.find((r) => doesRoomTargetClass(r.class_filter, normKey)) || null;
  }

  if (!matched) {
    let mpRoom = null;
    try {
      const freshCutoffSec = Math.floor((nowMs - 20 * 60 * 1000) / 1000);
      const freshCutoffMs = nowMs - 20 * 60 * 1000;
      let mpRow = null;
      try {
        mpRow = await db
          .prepare(
            `SELECT m.room_code, m.game, m.status, m.updated_at
             FROM mp_rooms_legacy m
             INNER JOIN users u ON LOWER(u.login_id) = LOWER(m.host_id)
             WHERE LOWER(COALESCE(u.role, '')) IN ('admin', 'teacher')
               AND m.status IN ('lobby', 'playing', 'active')
               AND (m.updated_at >= ? OR (m.updated_at < 20000000000 AND m.updated_at >= ?))
             ORDER BY m.updated_at DESC
             LIMIT 1`
          )
          .bind(freshCutoffMs, freshCutoffSec)
          .first();
      } catch {
        mpRow = await db
          .prepare(
            `SELECT m.room_code, m.game, m.status, m.updated_at
             FROM mp_rooms m
             INNER JOIN users u ON LOWER(u.login_id) = LOWER(m.host_id)
             WHERE LOWER(COALESCE(u.role, '')) IN ('admin', 'teacher')
               AND m.status IN ('lobby', 'playing', 'active')
               AND (m.updated_at >= ? OR (m.updated_at < 20000000000 AND m.updated_at >= ?))
             ORDER BY m.updated_at DESC
             LIMIT 1`
          )
          .bind(freshCutoffMs, freshCutoffSec)
          .first();
      }
      if (mpRow?.room_code && mpRow?.game) {
        mpRoom = {
          room_code: String(mpRow.room_code),
          game: String(mpRow.game),
          status: String(mpRow.status || "lobby")
        };
      }
    } catch {
      // legacy mp_rooms table may not exist; ignore safely
    }
    return {
      ok: true,
      active: false,
      room: null,
      mp_room: mpRoom,
      mp_open: mpOpen
    };
  }

  return {
    ok: true,
    active: true,
    room: {
      pin: String(matched.pin),
      title: String(matched.set_title || "Live Classroom Session"),
      class_filter: normalizeClassFilter(matched.class_filter),
      target_classes: parseClassFilterList(matched.class_filter),
      status: String(matched.status),
      phase: String(matched.phase),
      theme_id: normalizeThemeId(matched.theme_id),
      game_mode: normalizeGameModeId(matched.game_mode),
      state_version: Number(matched.state_version) || 1
    },
    mp_open: { ...mpOpen, locked_by_live: true }
  };
}

/* =========================================================================
   CREATE ROOM & JOIN ROOM
   ========================================================================= */

async function generateUniquePin(db) {
  for (let attempt = 0; attempt < 12; attempt += 1) {
    const num = 100000 + Math.floor(Math.random() * 900000);
    const pin = String(num);
    const exists = await db.prepare("SELECT pin FROM live_rooms WHERE pin = ?").bind(pin).first();
    if (!exists) return pin;
  }
  return String(Date.now()).slice(-6);
}

export async function createLiveRoom(db, user, payload = {}, nowMs = Date.now()) {
  await ensureLiveTables(db);
  if (!isStaffUser(user)) {
    return { status: 403, body: { ok: false, error: "Teacher admin access required." } };
  }

  const setId = Number(payload.set_id ?? payload.setId ?? 0);
  if (!Number.isInteger(setId) || setId <= 0) {
    return { status: 400, body: { ok: false, error: "Please select a valid question set." } };
  }

  const setRow = await db.prepare("SELECT * FROM live_question_sets WHERE id = ?").bind(setId).first();
  if (!setRow) {
    return { status: 404, body: { ok: false, error: "Selected question set does not exist." } };
  }
  const formattedSet = formatQuestionSetRow(setRow, true);
  if (!formattedSet.items.length) {
    return { status: 400, body: { ok: false, error: "Question set has no items." } };
  }

  const themeId = normalizeThemeId(payload.theme_id ?? payload.themeId);
  const classFilter = normalizeClassFilter(payload.class_filter ?? payload.classFilter ?? payload.classes);
  const mirrorOnIpad =
    payload.mirror_on_ipad !== undefined
      ? (payload.mirror_on_ipad ? 1 : 0)
      : payload.mirrorOnIpad !== undefined
        ? (payload.mirrorOnIpad ? 1 : 0)
        : 1;

  // Automatically close any older open rooms created by this same host unless keepOpen is requested
  if (!payload.keepPreviousOpen) {
    await db
      .prepare(
        "UPDATE live_rooms SET status = 'ended', phase = 'ended', state_version = state_version + 1 WHERE LOWER(host_login_id) = LOWER(?) AND status IN ('lobby', 'active')"
      )
      .bind(user.login_id)
      .run();
  }

  const pin = await generateUniquePin(db);
  const gameMode = normalizeGameModeId(payload.game_mode ?? payload.gameMode);
  const randomizeQuestions = Boolean(payload.randomize_questions ?? payload.randomizeQuestions);
  const randomizeAnswers = Boolean(payload.randomize_answers ?? payload.randomizeAnswers);
  const itemOrder = randomizeQuestions
    ? deterministicShuffleIndices(formattedSet.items.length, `${pin}:qorder`)
    : formattedSet.items.map((_, idx) => idx);
  const modeState = initModeState(
    gameMode,
    {
      teamCount: payload.team_count ?? payload.teamCount,
      bossId: payload.boss_id ?? payload.bossId,
      targetTickets: payload.target_tickets ?? payload.targetTickets,
      totalItems: formattedSet.items.length
    },
    nowMs
  );
  const beatConfig = normalizeBeatConfig({
    pacing: payload.pacing_mode ?? payload.pacingMode ?? payload.pacing,
    warmup_demo: payload.warmup_demo ?? payload.warmupDemo,
    show_hint_pre_reveal: payload.show_hint_pre_reveal ?? payload.showHintPreReveal
  });
  ensureBeatState(modeState, beatConfig);
  const initialMeta = JSON.stringify({
    beat_config: beatConfig,
    kicked: [],
    groups: {},
    spotlight: null,
    max_reached_index: -1,
    randomize_questions: randomizeQuestions,
    randomize_answers: randomizeAnswers,
    item_order: itemOrder,
    mode_state: modeState
  });

  await db
    .prepare(
      `INSERT INTO live_rooms (
        pin, mode, visibility, class_filter, host_login_id, set_id, mirror_on_ipad,
        status, phase, state_version, current_index, phase_started_ms,
        boss_hp, boss_max_hp, created_ms, theme_id, game_mode, rewards_paid, phase_meta_json
      ) VALUES (?, 'live', ?, ?, ?, ?, ?, 'lobby', 'lobby', 1, 0, ?, ?, ?, ?, ?, ?, 0, ?)`
    )
    .bind(
      pin,
      classFilter ? "class" : "all",
      classFilter,
      user.login_id,
      setId,
      mirrorOnIpad,
      nowMs,
      Number(modeState.boss_hp) || 0,
      Number(modeState.boss_max_hp) || 0,
      nowMs,
      themeId,
      gameMode,
      initialMeta
    )
    .run();

  return {
    status: 200,
    body: {
      ok: true,
      pin,
      theme_id: themeId,
      game_mode: gameMode,
      randomize_questions: randomizeQuestions,
      randomize_answers: randomizeAnswers,
      beat_config: beatConfig,
      mode_state: modeState,
      class_filter: classFilter,
      target_classes: parseClassFilterList(classFilter),
      mirror_on_ipad: mirrorOnIpad,
      status: "lobby",
      phase: "lobby",
      state_version: 1
    }
  };
}

export async function joinLiveRoom(db, user, payload = {}, nowMs = Date.now()) {
  await ensureLiveTables(db);
  const pin = String(payload.pin || "").trim();
  if (!/^\d{6}$/.test(pin)) {
    return { status: 400, body: { ok: false, error: "Please enter a valid 6-digit Room PIN." } };
  }

  const room = await db.prepare("SELECT * FROM live_rooms WHERE pin = ?").bind(pin).first();
  if (!room) {
    return { status: 404, body: { ok: false, error: "Live room not found." } };
  }
  if (room.status === "ended") {
    return { status: 400, body: { ok: false, ended: true, error: "This Live session has already ended." } };
  }

  const staff = isStaffUser(user);
  if (!staff && !doesRoomTargetClass(room.class_filter, user.class)) {
    const allowedLabel = room.class_filter || "All Classes";
    return {
      status: 403,
      body: {
        ok: false,
        wrongClass: true,
        error: `This Live room is reserved for Class ${allowedLabel}.`
      }
    };
  }

  const meta = safeParseJson(room.phase_meta_json, {});
  const kickedList = Array.isArray(meta.kicked) ? meta.kicked : [];
  if (!staff && kickedList.some((id) => String(id).toLowerCase() === String(user.login_id).toLowerCase())) {
    return {
      status: 403,
      body: {
        ok: false,
        kicked: true,
        error: "You were removed from this Live room by your teacher."
      }
    };
  }

  // Host viewing room does not get added as a student competitor unless explicitly requested
  if (staff && !payload.joinAsPlayer) {
    return {
      status: 200,
      body: {
        ok: true,
        pin,
        isHost: true,
        theme_id: normalizeThemeId(room.theme_id),
        game_mode: normalizeGameModeId(room.game_mode)
      }
    };
  }

  const gameMode = normalizeGameModeId(room.game_mode);
  const modeState = meta.mode_state || initModeState(gameMode, {}, nowMs);
  let assignedTeam = "";
  if (getModeDefinition(gameMode).category === "team") {
    const existingRes = await db
      .prepare("SELECT login_id, team_id FROM live_players WHERE pin = ?")
      .bind(pin)
      .all();
    assignedTeam = chooseBalancedTeamId(modeState, existingRes?.results || [], user.login_id);
  }

  const profile = await getUserProfile(db, user.login_id);
  const petId = String(profile?.equipped_pet || "");
  const className = String(user.class || "").trim().toUpperCase();
  const displayName = String(user.display_name || user.login_id || "Student").trim();

  await db.batch([
    db
      .prepare(
        `INSERT INTO live_players (
          pin, login_id, display_name, class_name, pet_id, team_id, score, streak, progress_step, is_ready, last_seen_ms
        ) VALUES (?, ?, ?, ?, ?, ?, 0, 0, 0, 1, ?)
        ON CONFLICT(pin, login_id) DO UPDATE SET
          display_name = excluded.display_name,
          class_name = excluded.class_name,
          pet_id = excluded.pet_id,
          team_id = CASE WHEN live_players.team_id = '' THEN excluded.team_id ELSE live_players.team_id END,
          last_seen_ms = excluded.last_seen_ms`
      )
      .bind(pin, user.login_id, displayName, className, petId, assignedTeam, nowMs),
    db
      .prepare("UPDATE live_rooms SET state_version = state_version + 1 WHERE pin = ?")
      .bind(pin)
  ]);

  return {
    status: 200,
    body: {
      ok: true,
      pin,
      isHost: false,
      theme_id: normalizeThemeId(room.theme_id),
      game_mode: gameMode,
      team_id: assignedTeam
    }
  };
}

/* =========================================================================
   PROFANITY / EMOJI 50-COIN PENALTY & STUDENT ANSWERS / VOTES
   ========================================================================= */

async function applyLiveProfanityOrEmojiPenalty(db, user, nowMs = Date.now()) {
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

  const runId = `live-penalty-${nowMs}-${Math.random().toString(36).slice(2, 8)}`;
  const [, , userRowRes] = await db.batch([
    db
      .prepare("UPDATE users SET points = MAX(0, COALESCE(points, 0) - ?) WHERE LOWER(login_id) = LOWER(?)")
      .bind(LIVE_PENALTY_FINE, user.login_id),
    db
      .prepare(
        "INSERT INTO score_logs (login_id, game, score, points_awarded, run_id) VALUES (?, 'live_penalty', 0, ?, ?)"
      )
      .bind(user.login_id, -LIVE_PENALTY_FINE, runId),
    db.prepare("SELECT points FROM users WHERE LOWER(login_id) = LOWER(?)").bind(user.login_id)
  ]);

  const updatedPoints = Math.max(0, Number(userRowRes?.results?.[0]?.points ?? 0));
  return {
    status: 400,
    body: {
      ok: false,
      penalized: true,
      fine: LIVE_PENALTY_FINE,
      points: updatedPoints,
      error: PENALTY_ERROR_MESSAGE
    }
  };
}

export function formatCorrectAnswerDisplay(item) {
  if (!item) return "";
  if (item.type === "quiz") {
    const letters = "ABCDEF";
    const opts = Array.isArray(item.options) ? item.options : [];
    const indices = Array.isArray(item.correct_indices) ? item.correct_indices : [];
    return indices
      .map((idx) => {
        const lbl = letters[idx] || String(idx + 1);
        const text = opts[idx] !== undefined ? String(opts[idx]) : "";
        return text ? `${lbl}. ${text}` : lbl;
      })
      .join(" | ");
  }
  if (item.type === "true_false") {
    return Number(item.correct_index) === 1 ? "FALSE" : "TRUE";
  }
  if (item.type === "type_answer") {
    return (Array.isArray(item.acceptable_answers) ? item.acceptable_answers : []).join(" / ");
  }
  if (item.type === "puzzle") {
    return (Array.isArray(item.items) ? item.items : []).join(" -> ");
  }
  if (item.type === "slider") {
    const unit = item.unit ? ` ${item.unit}` : "";
    const margin = Number(item.margin) > 0 ? ` (+/- ${item.margin})` : "";
    return `${item.target_value}${unit}${margin}`;
  }
  if (item.type === "pin_answer") {
    return "Highlighted target area on image";
  }
  return "";
}

export function gradeScoredLiveItem(item, rawAnswer) {
  if (!item || !SCORED_TYPE_SET.has(item.type)) {
    return { valid: false, error: "This item type is not auto-gradable." };
  }
  return evaluateLiveSubmission(item, rawAnswer);
}

function evaluateLiveSubmission(item, rawAnswer) {
  const ans = rawAnswer && typeof rawAnswer === "object" ? rawAnswer : {};

  if (item.type === "quiz") {
    const rawSel = Array.isArray(ans.selected)
      ? ans.selected
      : ans.index !== undefined
        ? [ans.index]
        : [];
    const selected = [...new Set(rawSel.map((n) => Number(n)).filter((n) => Number.isInteger(n) && n >= 0 && n < item.options.length))].sort(
      (a, b) => a - b
    );
    if (selected.length === 0) {
      return { valid: false, error: "Please select an option." };
    }
    let isCorrect = false;
    if (item.multi_select) {
      isCorrect =
        selected.length === item.correct_indices.length &&
        selected.every((val, idx) => val === item.correct_indices[idx]);
    } else {
      isCorrect = selected.length === 1 && item.correct_indices.includes(selected[0]);
    }
    return {
      valid: true,
      isScored: true,
      isCorrect,
      precisionFactor: 1,
      normalizedAnswer: { selected }
    };
  }

  if (item.type === "true_false") {
    const idx = Number(ans.index ?? (Array.isArray(ans.selected) ? ans.selected[0] : -1));
    if (idx !== 0 && idx !== 1) {
      return { valid: false, error: "Please choose True or False." };
    }
    return {
      valid: true,
      isScored: true,
      isCorrect: idx === item.correct_index,
      precisionFactor: 1,
      normalizedAnswer: { index: idx }
    };
  }

  if (item.type === "type_answer") {
    const text = String(ans.text ?? "").trim();
    if (!text) return { valid: false, error: "Please type an answer." };
    if (text.length > 20) {
      return { valid: false, error: "Answer must be 20 characters or fewer." };
    }
    const normalizeShort = (s) =>
      String(s || "")
        .replace(/[\u2018\u2019]/g, "'")
        .replace(/[\u201C\u201D]/g, '"')
        .replace(/\s+/g, " ")
        .trim()
        .toLowerCase();
    const norm = normalizeShort(text);
    const isCorrect = item.acceptable_answers.some((acc) => normalizeShort(acc) === norm);
    return {
      valid: true,
      isScored: true,
      checkText: text,
      isCorrect,
      precisionFactor: 1,
      normalizedAnswer: { text }
    };
  }

  if (item.type === "puzzle") {
    const order = Array.isArray(ans.order)
      ? ans.order.map((x) => String(x || "").trim()).filter(Boolean)
      : [];
    if (order.length !== item.items.length) {
      return { valid: false, error: "Please arrange all tiles before submitting." };
    }
    const isCorrect = order.every((val, idx) => val === item.items[idx]);
    return {
      valid: true,
      isScored: true,
      isCorrect,
      precisionFactor: 1,
      normalizedAnswer: { order }
    };
  }

  if (item.type === "slider") {
    const num = Number(ans.value);
    if (!Number.isFinite(num)) {
      return { valid: false, error: "Please select a slider value." };
    }
    const value = clampNum(num, item.min, item.max, item.min);
    const diff = Math.abs(value - item.target_value);
    const isCorrect = diff <= item.margin + 1e-6;
    const precisionFactor =
      !isCorrect
        ? 0
        : item.margin <= 0
          ? 1
          : 1 - 0.25 * Math.min(1, diff / item.margin);
    return {
      valid: true,
      isScored: true,
      isCorrect,
      precisionFactor,
      normalizedAnswer: { value: Number(value.toFixed(4)) }
    };
  }

  if (item.type === "pin_answer") {
    const x = Number(ans.x);
    const y = Number(ans.y);
    if (!Number.isFinite(x) || !Number.isFinite(y)) {
      return { valid: false, error: "Tap the image to place your pin." };
    }
    const cx = clampNum(x, 0, 1, 0.5);
    const cy = clampNum(y, 0, 1, 0.5);
    const dist = Math.hypot(cx - item.target.x, cy - item.target.y);
    const isCorrect = dist <= item.target.radius + 1e-6;
    const precisionFactor = !isCorrect
      ? 0
      : 1 - 0.2 * Math.min(1, dist / Math.max(0.01, item.target.radius));
    return {
      valid: true,
      isScored: true,
      isCorrect,
      precisionFactor,
      normalizedAnswer: { x: Number(cx.toFixed(4)), y: Number(cy.toFixed(4)) }
    };
  }

  if (item.type === "poll") {
    const idx = Number(ans.index ?? (Array.isArray(ans.selected) ? ans.selected[0] : -1));
    if (!Number.isInteger(idx) || idx < 0 || idx >= item.options.length) {
      return { valid: false, error: "Please pick an option." };
    }
    return {
      valid: true,
      isScored: false,
      isCorrect: true,
      precisionFactor: 0,
      normalizedAnswer: { index: idx }
    };
  }

  if (item.type === "word_cloud") {
    const text = String(ans.text ?? "").trim();
    if (!text) return { valid: false, error: "Please enter a word or short phrase." };
    if (text.length > 25) return { valid: false, error: "Word cloud entries must be 25 characters or fewer." };
    return {
      valid: true,
      isScored: false,
      checkText: text,
      isCorrect: true,
      precisionFactor: 0,
      normalizedAnswer: { text }
    };
  }

  if (item.type === "brainstorm") {
    const text = String(ans.text ?? "").trim();
    if (!text) return { valid: false, error: "Please type your idea." };
    if (text.length > 120) return { valid: false, error: "Ideas must be 120 characters or fewer." };
    return {
      valid: true,
      isScored: false,
      checkText: text,
      isCorrect: true,
      precisionFactor: 0,
      normalizedAnswer: { text }
    };
  }

  if (item.type === "drop_pin") {
    const x = Number(ans.x);
    const y = Number(ans.y);
    if (!Number.isFinite(x) || !Number.isFinite(y)) {
      return { valid: false, error: "Tap anywhere on the image to drop your pin." };
    }
    return {
      valid: true,
      isScored: false,
      isCorrect: true,
      precisionFactor: 0,
      normalizedAnswer: {
        x: Number(clampNum(x, 0, 1, 0.5).toFixed(4)),
        y: Number(clampNum(y, 0, 1, 0.5).toFixed(4))
      }
    };
  }

  if (item.type === "open_ended") {
    const text = String(ans.text ?? "").trim();
    if (!text) return { valid: false, error: "Please write a response." };
    if (text.length > 200) return { valid: false, error: "Responses must be 200 characters or fewer." };
    return {
      valid: true,
      isScored: false,
      checkText: text,
      isCorrect: true,
      precisionFactor: 0,
      normalizedAnswer: { text }
    };
  }

  if (item.type === "scale_nps") {
    const val = Number(ans.value);
    if (!Number.isInteger(val) || val < item.min || val > item.max) {
      return { valid: false, error: `Please select a rating between ${item.min} and ${item.max}.` };
    }
    return {
      valid: true,
      isScored: false,
      isCorrect: true,
      precisionFactor: 0,
      normalizedAnswer: { value: val }
    };
  }

  return { valid: false, error: "Slides do not accept answers." };
}

export async function submitLiveAnswer(db, user, payload = {}, nowMs = Date.now()) {
  await ensureLiveTables(db);
  const pin = String(payload.pin || "").trim();
  if (!/^\d{6}$/.test(pin)) {
    return { status: 400, body: { ok: false, error: "Invalid Room PIN." } };
  }

  const room = await db.prepare("SELECT * FROM live_rooms WHERE pin = ?").bind(pin).first();
  if (!room || room.status !== "active") {
    return { status: 400, body: { ok: false, error: "This Live room is not currently accepting answers." } };
  }
  if (room.phase !== "question") {
    return { status: 400, body: { ok: false, closed: true, error: "Time is up for this item." } };
  }

  const setRow = await db.prepare("SELECT * FROM live_question_sets WHERE id = ?").bind(room.set_id).first();
  const formattedSet = formatQuestionSetRow(setRow, true);
  const gameMode = normalizeGameModeId(room.game_mode);
  const meta = safeParseJson(room.phase_meta_json, {});
  const effectiveItems = getEffectiveRoomItems(formattedSet, room, meta);
  const itemIndex = Number(room.current_index) || 0;
  const item = effectiveItems?.[itemIndex];
  if (!item || item.type === "slide") {
    return { status: 400, body: { ok: false, error: "Current item is not accepting responses." } };
  }

  if (payload.item_index !== undefined && Number(payload.item_index) !== itemIndex) {
    return { status: 409, body: { ok: false, staleItem: true, error: "The host moved to a different question." } };
  }

  // Always check profanity/emoji BEFORE anti-mash or duplicate checks so bad submissions are caught immediately
  const rawAnswer = payload.answer ?? payload;
  const candidateText = typeof rawAnswer?.text === "string" ? rawAnswer.text : "";
  if (
    ["type_answer", "word_cloud", "brainstorm", "open_ended"].includes(item.type) &&
    candidateText.length > 0
  ) {
    const contentCheck = checkPadletContent(candidateText, { checkEmoji: true });
    if (!contentCheck.ok) {
      return applyLiveProfanityOrEmojiPenalty(db, user, nowMs);
    }
  }

  const elapsedMs = Math.max(0, nowMs - (Number(room.phase_started_ms) || nowMs));
  if (!isStaffUser(user) && SCORED_TYPE_SET.has(item.type) && elapsedMs < LIVE_ANTI_MASH_MS) {
    return {
      status: 400,
      body: {
        ok: false,
        antiMash: true,
        retryAfterMs: LIVE_ANTI_MASH_MS - elapsedMs,
        error: "Read the question carefully before tapping! (1.2s guard)"
      }
    };
  }

  const limitMs = Math.max(5, Number(item.time_limit) || 20) * 1000;
  if (item.time_limit > 0 && elapsedMs > limitMs + 2500) {
    return { status: 400, body: { ok: false, closed: true, error: "Time has expired for this item." } };
  }

  const evaluation = evaluateLiveSubmission(item, rawAnswer);
  if (!evaluation.valid) {
    return { status: 400, body: { ok: false, error: evaluation.error } };
  }

  if (!meta.mode_state || meta.mode_state.mode_id !== gameMode) {
    meta.mode_state = initModeState(gameMode, { totalItems: effectiveItems.length }, nowMs);
  }

  ensureBeatState(meta.mode_state, meta.beat_config);

  const modeGuard = checkModePreAnswerGuard(meta.mode_state, {
    loginId: user.login_id,
    itemIndex,
    elapsedMs
  });
  if (!modeGuard.ok) {
    return {
      status: 400,
      body: {
        ok: false,
        sootLocked: Boolean(modeGuard.sootLocked),
        retryAfterMs: modeGuard.retryAfterMs || 1000,
        error: modeGuard.error
      }
    };
  }

  // Ensure student is registered in live_players (handles seamless force-redirect joins)
  let player = await db
    .prepare("SELECT * FROM live_players WHERE pin = ? AND LOWER(login_id) = LOWER(?)")
    .bind(pin, user.login_id)
    .first();

  if (!player) {
    if (!isStaffUser(user) && !doesRoomTargetClass(room.class_filter, user.class)) {
      return { status: 403, body: { ok: false, error: "You are not assigned to this Live room." } };
    }
    let autoTeam = "";
    if (getModeDefinition(gameMode).category === "team") {
      const existingRes = await db
        .prepare("SELECT login_id, team_id FROM live_players WHERE pin = ?")
        .bind(pin)
        .all();
      autoTeam = chooseBalancedTeamId(meta.mode_state, existingRes?.results || [], user.login_id);
    }
    const profile = await getUserProfile(db, user.login_id);
    await db
      .prepare(
        `INSERT OR IGNORE INTO live_players (
          pin, login_id, display_name, class_name, pet_id, team_id, score, streak, progress_step, is_ready, last_seen_ms
        ) VALUES (?, ?, ?, ?, ?, ?, 0, 0, 0, 1, ?)`
      )
      .bind(
        pin,
        user.login_id,
        String(user.display_name || user.login_id),
        String(user.class || "").trim().toUpperCase(),
        String(profile?.equipped_pet || ""),
        autoTeam,
        nowMs
      )
      .run();
    player = await db
      .prepare("SELECT * FROM live_players WHERE pin = ? AND LOWER(login_id) = LOWER(?)")
      .bind(pin, user.login_id)
      .first();
  } else if (!player.team_id && getModeDefinition(gameMode).category === "team") {
    const existingRes = await db
      .prepare("SELECT login_id, team_id FROM live_players WHERE pin = ?")
      .bind(pin)
      .all();
    const autoTeam = chooseBalancedTeamId(meta.mode_state, existingRes?.results || [], player.login_id);
    await db
      .prepare("UPDATE live_players SET team_id = ? WHERE pin = ? AND login_id = ?")
      .bind(autoTeam, pin, player.login_id)
      .run();
    player.team_id = autoTeam;
  }

  const existingAns = await db
    .prepare("SELECT login_id FROM live_answers WHERE pin = ? AND item_index = ? AND LOWER(login_id) = LOWER(?)")
    .bind(pin, itemIndex, player.login_id)
    .first();

  if (existingAns) {
    return { status: 400, body: { ok: false, alreadyAnswered: true, error: "Answer already locked in." } };
  }

  let pointsAwarded = 0;
  let nextStreak = Number(player?.streak) || 0;
  const isCorrectInt = evaluation.isCorrect ? 1 : 0;

  if (evaluation.isScored) {
    if (evaluation.isCorrect) {
      const ratio = Math.max(0, Math.min(1, (elapsedMs - LIVE_ANTI_MASH_MS) / Math.max(1000, limitMs - LIVE_ANTI_MASH_MS)));
      const speedFactor = 1 - 0.5 * ratio;
      nextStreak += 1;
      const streakBonus = Math.min(500, (nextStreak - 1) * 100);
      pointsAwarded = Math.round(item.points_base * speedFactor * evaluation.precisionFactor) + streakBonus;
    } else {
      nextStreak = 0;
      pointsAwarded = 0;
    }
  }

  // Beat 1 pre-choice stakes (Safe 1x / Bold 2x / Freeze Shield) for modes that offer them
  const playerKey = String(player.login_id || "").toLowerCase();
  const stakes = applyPrechoiceScoring(meta.mode_state, playerKey, {
    isScored: evaluation.isScored,
    isCorrect: evaluation.isCorrect,
    pointsAwarded,
    pointsBase: item.points_base,
    prevStreak: Number(player?.streak) || 0,
    nextStreak
  });
  pointsAwarded = stakes.pointsAwarded;
  nextStreak = stakes.nextStreak;
  const stakePenalty = stakes.penalty || 0;

  let modeFeedback = null;
  if (gameMode !== "classic") {
    const countsRow = await db
      .prepare(
        "SELECT COUNT(*) AS total_cnt, SUM(CASE WHEN team_id = ? THEN 1 ELSE 0 END) AS team_cnt FROM live_players WHERE pin = ?"
      )
      .bind(player.team_id || "A", pin)
      .first();
    const selectedIndex = Array.isArray(evaluation.normalizedAnswer?.selected)
      ? Number(evaluation.normalizedAnswer.selected[0] ?? 0)
      : Number(evaluation.normalizedAnswer?.index ?? 0);
    const modeOutcome = applyModeAnswer(
      meta.mode_state,
      {
        loginId: player.login_id,
        displayName: player.display_name,
        teamId: player.team_id || "A",
        isCorrect: Boolean(evaluation.isScored ? evaluation.isCorrect : true),
        nextStreak,
        itemIndex,
        elapsedMs,
        limitMs,
        teamPlayerCount: Number(countsRow?.team_cnt) || 1,
        totalPlayerCount: Number(countsRow?.total_cnt) || 1,
        selectedIndex,
        modePayload:
          payload.mode_payload && typeof payload.mode_payload === "object"
            ? payload.mode_payload
            : payload.answer?.mode_payload && typeof payload.answer.mode_payload === "object"
              ? payload.answer.mode_payload
              : null
      },
      nowMs
    );
    modeFeedback = modeOutcome.modeFeedback || null;
    if (evaluation.isScored && Number(modeOutcome.bonusPoints) > 0) {
      pointsAwarded += Number(modeOutcome.bonusPoints);
    }
  }

  const ins = await db
    .prepare(
      `INSERT OR IGNORE INTO live_answers (
        pin, item_index, login_id, answer_json, is_correct, points_awarded, votes_count, answered_ms
      ) VALUES (?, ?, ?, ?, ?, ?, 0, ?)`
    )
    .bind(
      pin,
      itemIndex,
      player.login_id,
      JSON.stringify(evaluation.normalizedAnswer),
      isCorrectInt,
      pointsAwarded,
      nowMs
    )
    .run();

  if (!ins?.meta || ins.meta.changes === 0) {
    return { status: 400, body: { ok: false, alreadyAnswered: true, error: "Answer already locked in." } };
  }

  // Beat 2: unlock the right-answer Action Toy or the wrong-answer Recovery Chore
  const beat2 = recordBeatAnswer(meta.mode_state, {
    loginKey: playerKey,
    itemIndex,
    isScored: evaluation.isScored,
    isCorrect: evaluation.isCorrect,
    pointsBase: item.points_base || 1000,
    elapsedMs,
    nowMs
  });

  const batchStmts = [
    db
      .prepare(
        `UPDATE live_players
         SET score = MAX(0, score + ?), streak = ?, progress_step = progress_step + 1, last_seen_ms = ?
         WHERE pin = ? AND login_id = ?`
      )
      .bind(pointsAwarded - stakePenalty, nextStreak, nowMs, pin, player.login_id),
    db
      .prepare("UPDATE live_rooms SET phase_meta_json = ?, boss_hp = ?, state_version = state_version + 1 WHERE pin = ?")
      .bind(JSON.stringify(meta), Number(meta.mode_state?.boss_hp) || 0, pin)
  ];
  await db.batch(batchStmts);

  // Immediately reveal answer once every joined participant has answered (except brainstorm which awaits teacher grouping)
  let autoRevealed = false;
  if (item.type !== "brainstorm") {
    const progressRow = await db
      .prepare(
        `SELECT
           (SELECT COUNT(*) FROM live_players WHERE pin = ?) AS player_cnt,
           (SELECT COUNT(*) FROM live_answers WHERE pin = ? AND item_index = ?) AS answered_cnt`
      )
      .bind(pin, pin, itemIndex)
      .first();
    const playerCnt = Number(progressRow?.player_cnt) || 0;
    const answeredCnt = Number(progressRow?.answered_cnt) || 0;
    let targetRosterCnt = 0;
    const targetClasses = parseClassFilterList(room.class_filter);
    if (targetClasses.length > 0) {
      const placeholders = targetClasses.map(() => "?").join(",");
      const rosterRow = await db
        .prepare(
          `SELECT COUNT(*) AS cnt FROM users
           WHERE LOWER(COALESCE(role, 'student')) NOT IN ('admin', 'teacher')
             AND UPPER(TRIM(COALESCE(class, ''))) IN (${placeholders})`
        )
        .bind(...targetClasses)
        .first();
      targetRosterCnt = Number(rosterRow?.cnt) || 0;
    }
    const expectedParticipantCnt = Math.max(playerCnt, targetRosterCnt);
    if (expectedParticipantCnt > 0 && answeredCnt >= expectedParticipantCnt) {
      await resolveCurrentRoundForRoom(db, room, effectiveItems, meta, nowMs);
      const revealUpd = await db
        .prepare(
          `UPDATE live_rooms
           SET phase = 'reveal', phase_started_ms = ?, boss_hp = ?, phase_meta_json = ?, state_version = state_version + 1
           WHERE pin = ? AND phase = 'question' AND current_index = ?`
        )
        .bind(nowMs, Number(meta.mode_state?.boss_hp) || 0, JSON.stringify(meta), pin, itemIndex)
        .run();
      autoRevealed = Boolean(revealUpd?.meta?.changes > 0);
    }
  }

  return {
    status: 200,
    body: {
      ok: true,
      lockedIn: true,
      auto_revealed: autoRevealed,
      item_index: itemIndex,
      answer: evaluation.normalizedAnswer,
      mode_feedback: modeFeedback,
      beat2_branch: beat2?.branch || "toy",
      beat2_window_ms: beat2?.windowMs || 0,
      is_correct: evaluation.isScored ? Boolean(evaluation.isCorrect) : null,
      points_awarded: pointsAwarded - stakePenalty,
      stake: stakes.choice,
      explanation:
        evaluation.isScored && !evaluation.isCorrect && normalizeBeatConfig(meta.beat_config).show_hint_pre_reveal
          ? item.explanation || ""
          : ""
    }
  };
}

export async function submitLiveVote(db, user, payload = {}, nowMs = Date.now()) {
  await ensureLiveTables(db);
  const pin = String(payload.pin || "").trim();
  const targetLoginId = String(payload.target_login_id ?? payload.targetLoginId ?? "").trim();
  if (!/^\d{6}$/.test(pin) || !targetLoginId) {
    return { status: 400, body: { ok: false, error: "Missing PIN or target idea." } };
  }

  const room = await db.prepare("SELECT * FROM live_rooms WHERE pin = ?").bind(pin).first();
  if (!room || room.status !== "active" || room.phase !== "voting") {
    return { status: 400, body: { ok: false, error: "Brainstorm voting is not active right now." } };
  }

  const itemIndex = Number(room.current_index) || 0;
  const targetAns = await db
    .prepare("SELECT login_id FROM live_answers WHERE pin = ? AND item_index = ? AND LOWER(login_id) = LOWER(?)")
    .bind(pin, itemIndex, targetLoginId)
    .first();
  if (!targetAns) {
    return { status: 404, body: { ok: false, error: "Idea card not found." } };
  }

  const canonicalTarget = targetAns.login_id;
  const existingVotesRes = await db
    .prepare("SELECT target_login_id FROM live_votes WHERE pin = ? AND item_index = ? AND LOWER(voter_login_id) = LOWER(?)")
    .bind(pin, itemIndex, user.login_id)
    .all();
  const myTargets = (existingVotesRes?.results || []).map((r) => String(r.target_login_id));

  // Toggle off if already voted on this card
  if (myTargets.some((t) => t.toLowerCase() === canonicalTarget.toLowerCase())) {
    await db.batch([
      db
        .prepare(
          "DELETE FROM live_votes WHERE pin = ? AND item_index = ? AND LOWER(voter_login_id) = LOWER(?) AND LOWER(target_login_id) = LOWER(?)"
        )
        .bind(pin, itemIndex, user.login_id, canonicalTarget),
      db
        .prepare(
          "UPDATE live_answers SET votes_count = MAX(0, votes_count - 1) WHERE pin = ? AND item_index = ? AND login_id = ?"
        )
        .bind(pin, itemIndex, canonicalTarget),
      db.prepare("UPDATE live_rooms SET state_version = state_version + 1 WHERE pin = ?").bind(pin)
    ]);
    const nextVotes = myTargets.filter((t) => t.toLowerCase() !== canonicalTarget.toLowerCase());
    return {
      status: 200,
      body: { ok: true, voted: false, votesRemaining: Math.max(0, 2 - nextVotes.length), myVotes: nextVotes }
    };
  }

  if (myTargets.length >= 2) {
    return { status: 400, body: { ok: false, maxVotesReached: true, error: "You have already used both of your 2 votes." } };
  }

  const totalAnswersRow = await db
    .prepare("SELECT COUNT(*) AS cnt FROM live_answers WHERE pin = ? AND item_index = ?")
    .bind(pin, itemIndex)
    .first();
  if (
    (Number(totalAnswersRow?.cnt) || 0) >= 3 &&
    canonicalTarget.toLowerCase() === String(user.login_id).toLowerCase()
  ) {
    return { status: 400, body: { ok: false, error: "Vote for a classmate's idea!" } };
  }

  const ins = await db
    .prepare("INSERT OR IGNORE INTO live_votes (pin, item_index, voter_login_id, target_login_id) VALUES (?, ?, ?, ?)")
    .bind(pin, itemIndex, user.login_id, canonicalTarget)
    .run();

  if (ins?.meta?.changes > 0) {
    await db.batch([
      db
        .prepare("UPDATE live_answers SET votes_count = votes_count + 1 WHERE pin = ? AND item_index = ? AND login_id = ?")
        .bind(pin, itemIndex, canonicalTarget),
      db.prepare("UPDATE live_rooms SET state_version = state_version + 1 WHERE pin = ?").bind(pin)
    ]);
  }

  const nextVotes = [...myTargets, canonicalTarget];
  return {
    status: 200,
    body: {
      ok: true,
      voted: true,
      votesRemaining: Math.max(0, 2 - nextVotes.length),
      myVotes: nextVotes,
      updated_ms: nowMs
    }
  };
}

/* =========================================================================
   PERFORMANCE-SCALED COINS & DEFEND! BONDS PAYOUT + TOP-3 MISSED REVIEW
   ========================================================================= */

function summarizeCorrectAnswer(item) {
  if (item.type === "quiz") {
    return item.correct_indices.map((i) => item.options[i]).filter(Boolean).join(", ");
  }
  if (item.type === "true_false") {
    return item.options[item.correct_index] || "True";
  }
  if (item.type === "type_answer") {
    return item.acceptable_answers.join(" / ");
  }
  if (item.type === "puzzle") {
    return item.items.join(" -> ");
  }
  if (item.type === "slider") {
    const unit = item.unit ? ` ${item.unit}` : "";
    return item.margin > 0 ? `${item.target_value}${unit} (+/-${item.margin})` : `${item.target_value}${unit}`;
  }
  if (item.type === "pin_answer") {
    return `Target Zone (${Math.round(item.target.x * 100)}%, ${Math.round(item.target.y * 100)}%)`;
  }
  return "";
}

async function computeFinishSummaryAndPayouts(db, room, formattedSet, meta, nowMs) {
  const pin = String(room.pin);
  const items = getEffectiveRoomItems(formattedSet, room, meta);
  const scoredIndices = [];
  const interactiveIndices = [];
  items.forEach((it, idx) => {
    if (it.type !== "slide") interactiveIndices.push(idx);
    if (SCORED_TYPE_SET.has(it.type)) scoredIndices.push(idx);
  });

  const scoredItemsCount = scoredIndices.length;
  const interactiveItemsCount = interactiveIndices.length;

  const [playersRes, answersRes] = await Promise.all([
    db
      .prepare(
        `SELECT p.*, u.role AS user_role, u.class AS user_class, u.class_number AS user_class_number, u.display_name AS user_display_name
         FROM live_players p
         LEFT JOIN users u ON LOWER(u.login_id) = LOWER(p.login_id)
         WHERE p.pin = ?`
      )
      .bind(pin)
      .all(),
    db
      .prepare("SELECT item_index, login_id, is_correct, points_awarded, answered_ms FROM live_answers WHERE pin = ?")
      .bind(pin)
      .all()
  ]);

  const players = playersRes?.results || [];
  const answers = answersRes?.results || [];

  const ansByLogin = new Map();
  const ansByItem = new Map();
  for (const a of answers) {
    const lid = String(a.login_id).toLowerCase();
    if (!ansByLogin.has(lid)) ansByLogin.set(lid, []);
    ansByLogin.get(lid).push(a);

    const idx = Number(a.item_index);
    if (!ansByItem.has(idx)) ansByItem.set(idx, []);
    ansByItem.get(idx).push(a);
  }

  // Filter out staff test players from student reward rankings
  const studentRows = players.filter((p) => {
    const role = String(p.user_role || "student").toLowerCase();
    const cls = String(p.user_class || p.class_name || "").toLowerCase();
    return role !== "admin" && role !== "teacher" && cls !== "staff";
  });

  const ranked = studentRows
    .map((p) => {
      const lid = String(p.login_id).toLowerCase();
      const myAns = ansByLogin.get(lid) || [];
      const answeredSet = new Set();
      let correctCount = 0;
      let totalTimeMs = 0;
      for (const a of myAns) {
        const idx = Number(a.item_index);
        if (items[idx] && items[idx].type !== "slide") {
          answeredSet.add(idx);
        }
        if (items[idx] && SCORED_TYPE_SET.has(items[idx].type) && Number(a.is_correct) === 1) {
          correctCount += 1;
        }
        totalTimeMs += Number(a.answered_ms) || 0;
      }
      return {
        login_id: p.login_id,
        display_name: p.user_display_name || p.display_name || p.login_id,
        class_name: String(p.user_class || p.class_name || "4A").trim().toUpperCase(),
        class_number: p.user_class_number ?? null,
        pet_id: p.pet_id || "",
        score: Number(p.score) || 0,
        streak: Number(p.streak) || 0,
        answeredCount: answeredSet.size,
        correctCount,
        totalTimeMs
      };
    })
    .sort((a, b) => {
      if (b.score !== a.score) return b.score - a.score;
      if (b.correctCount !== a.correctCount) return b.correctCount - a.correctCount;
      if (b.answeredCount !== a.answeredCount) return b.answeredCount - a.answeredCount;
      return a.totalTimeMs - b.totalTimeMs;
    });

  // Compute Top 3 Most-Missed Scored Questions
  const maxReached = Math.max(Number(meta?.max_reached_index ?? -1), Number(room.current_index) || 0);
  const participantDenom = Math.max(1, ranked.filter((r) => r.answeredCount > 0).length || ranked.length || 1);
  const missedCandidates = [];
  for (const idx of scoredIndices) {
    const itemAns = ansByItem.get(idx) || [];
    if (idx > maxReached && itemAns.length === 0) continue;
    const correctHits = itemAns.filter((a) => Number(a.is_correct) === 1).length;
    const denom = Math.max(participantDenom, itemAns.length, 1);
    const accuracyPct = Math.round((correctHits / denom) * 100);
    missedCandidates.push({
      item_index: idx,
      type: items[idx].type,
      prompt: items[idx].prompt,
      accuracy_pct: accuracyPct,
      correct_count: correctHits,
      total_count: denom,
      correct_summary: summarizeCorrectAnswer(items[idx])
    });
  }
  missedCandidates.sort((a, b) => a.accuracy_pct - b.accuracy_pct || a.item_index - b.item_index);
  const topMissed = missedCandidates.slice(0, 3);

  // Compute personalized reward breakdowns
  const rewardsByLogin = {};
  let podiumRankCounter = 0;

  for (let i = 0; i < ranked.length; i += 1) {
    const st = ranked[i];
    const participated = interactiveItemsCount === 0 ? true : st.answeredCount > 0;
    const active50 =
      interactiveItemsCount > 0 ? st.answeredCount * 2 >= interactiveItemsCount : true;

    let rank = 0;
    if (participated) {
      podiumRankCounter += 1;
      rank = podiumRankCounter;
    }

    let perfReward = 0;
    let bonusReward = 0;
    let bonusLabel = "";

    if (scoredItemsCount > 0) {
      if (participated) {
        perfReward = Math.max(
          2,
          Math.round((st.correctCount / Math.max(1, scoredItemsCount)) * 20) +
            Math.min(10, Math.floor(st.score / 1000))
        );
        if (rank === 1) {
          bonusReward = 30;
          bonusLabel = "1st Place Podium";
        } else if (rank === 2) {
          bonusReward = 25;
          bonusLabel = "2nd Place Podium";
        } else if (rank === 3) {
          bonusReward = 20;
          bonusLabel = "3rd Place Podium";
        } else if (rank >= 4 && active50) {
          bonusReward = 10;
          bonusLabel = "Active Participant (50%+)";
        }
      }
    } else if (active50) {
      // Opinion / slide-only deck with 0 scored items
      perfReward = 10;
      bonusReward = 0;
      bonusLabel = "Opinion Deck Participation (50%+)";
    }

    const totalReward = perfReward + bonusReward;
    rewardsByLogin[st.login_id.toLowerCase()] = {
      login_id: st.login_id,
      display_name: st.display_name,
      class_name: st.class_name,
      class_number: st.class_number,
      pet_id: st.pet_id,
      rank: rank || i + 1,
      score: st.score,
      correct_count: st.correctCount,
      scored_items_count: scoredItemsCount,
      answered_count: st.answeredCount,
      interactive_items_count: interactiveItemsCount,
      perf_coins: perfReward,
      bonus_coins: bonusReward,
      bonus_label: bonusLabel,
      total_coins: totalReward,
      total_bonds: totalReward
    };
  }

  // Atomic idempotent payout claim on live_rooms
  const claim = await db
    .prepare("UPDATE live_rooms SET rewards_paid = 1 WHERE pin = ? AND COALESCE(rewards_paid, 0) = 0")
    .bind(pin)
    .run();

  const bondClasses = new Set();
  const newlyPaid = Boolean(claim?.meta?.changes > 0);

  if (newlyPaid) {
    for (const entry of Object.values(rewardsByLogin)) {
      if (entry.total_coins <= 0) continue;
      const runId = `live-reward-${pin}-${entry.login_id.toLowerCase()}`;
      const guard = await db
        .prepare(
          "INSERT OR IGNORE INTO score_logs (login_id, game, score, points_awarded, run_id) VALUES (?, 'live_reward', ?, ?, ?)"
        )
        .bind(entry.login_id, entry.score, entry.total_coins, runId)
        .run();

      if (guard?.meta?.changes > 0) {
        await db
          .prepare("UPDATE users SET points = COALESCE(points, 0) + ? WHERE LOWER(login_id) = LOWER(?)")
          .bind(entry.total_coins, entry.login_id)
          .run();

        try {
          const bondRes = await depositExactClassBonds(
            db,
            {
              login_id: entry.login_id,
              display_name: entry.display_name,
              class: entry.class_name,
              class_number: entry.class_number,
              role: "student"
            },
            {
              game: "live_quiz",
              bondsAwarded: entry.total_bonds,
              label: `Live Session (${formattedSet.title})`
            },
            nowMs
          );
          if (bondRes?.bondClass) {
            bondClasses.add(bondRes.bondClass);
          }
        } catch {
          // Non-fatal if warfare deposit fails for an invalid class
        }

        // Skyline Greenhouse: variable LIVE seed drop for students who answered >= 50% of interactive items
        const interactive = Number(entry.interactive_items_count) || 0;
        const answeredPct = interactive > 0 ? (Number(entry.answered_count) || 0) / interactive : 0;
        if (answeredPct >= 0.5) {
          entry.seed_drop = await safeRollSeedDrop(
            db,
            { login_id: entry.login_id, display_name: entry.display_name, class: entry.class_name, class_number: entry.class_number, role: "student" },
            { kind: "live", topThree: Number(entry.rank) > 0 && Number(entry.rank) <= 3, sourceRef: `live-${pin}-${entry.login_id.toLowerCase()}` },
            { nowMs }
          );
        } else {
          entry.seed_drop = null;
        }
      }
    }
  }

  return {
    newlyPaid,
    bondClasses: [...bondClasses],
    rewardsByLogin,
    topMissed
  };
}

/* =========================================================================
   MODE-SPECIFIC MID-ROUND PLAYER ACTIONS (MEGA YANK, BOSS CLASS, SHIELD TAP)
   ========================================================================= */

export async function submitLiveModeAction(db, user, payload = {}, nowMs = Date.now()) {
  await ensureLiveTables(db);
  const pin = String(payload.pin || "").trim();
  if (!/^\d{6}$/.test(pin)) {
    return { status: 400, body: { ok: false, error: "Invalid Room PIN." } };
  }

  const room = await db.prepare("SELECT * FROM live_rooms WHERE pin = ?").bind(pin).first();
  if (!room || room.status === "ended") {
    return { status: 400, body: { ok: false, error: "Live room is not active." } };
  }

  const gameMode = normalizeGameModeId(room.game_mode);
  const actionKey = String(payload.action || "").trim().toLowerCase();
  const isBeatAction = actionKey === "beat2_toy" || actionKey === "recovery_chore" || actionKey === "prechoice";
  if (gameMode === "classic" && !isBeatAction) {
    return { status: 400, body: { ok: false, error: "Classic mode has no special player actions." } };
  }

  const meta = safeParseJson(room.phase_meta_json, {});
  if (!meta.mode_state || meta.mode_state.mode_id !== gameMode) {
    meta.mode_state = initModeState(gameMode, {}, nowMs);
  }
  ensureBeatState(meta.mode_state, meta.beat_config);

  let player = await db
    .prepare("SELECT * FROM live_players WHERE pin = ? AND LOWER(login_id) = LOWER(?)")
    .bind(pin, user.login_id)
    .first();

  if (!player) {
    if (!isStaffUser(user) && !doesRoomTargetClass(room.class_filter, user.class)) {
      return { status: 403, body: { ok: false, error: "You are not assigned to this Live room." } };
    }
    let autoTeam = "";
    if (getModeDefinition(gameMode).category === "team") {
      const existingRes = await db
        .prepare("SELECT login_id, team_id FROM live_players WHERE pin = ?")
        .bind(pin)
        .all();
      autoTeam = chooseBalancedTeamId(meta.mode_state, existingRes?.results || [], user.login_id);
    }
    const profile = await getUserProfile(db, user.login_id);
    await db
      .prepare(
        `INSERT OR IGNORE INTO live_players (
          pin, login_id, display_name, class_name, pet_id, team_id, score, streak, progress_step, is_ready, last_seen_ms
        ) VALUES (?, ?, ?, ?, ?, ?, 0, 0, 0, 1, ?)`
      )
      .bind(
        pin,
        user.login_id,
        String(user.display_name || user.login_id),
        String(user.class || "").trim().toUpperCase(),
        String(profile?.equipped_pet || ""),
        autoTeam,
        nowMs
      )
      .run();
    player = await db
      .prepare("SELECT * FROM live_players WHERE pin = ? AND LOWER(login_id) = LOWER(?)")
      .bind(pin, user.login_id)
      .first();
  }

  // Hot Potato active-player safeguard: refresh compact roster of connected, recently-active classmates
  if (gameMode === "hot_potato" && meta.mode_state) {
    const rosterRes = await db
      .prepare("SELECT login_id, display_name, last_seen_ms FROM live_players WHERE pin = ?")
      .bind(pin)
      .all();
    meta.mode_state.active_roster = activeRosterFromPlayers(rosterRes?.results || [], nowMs);
  }

  const outcome = isBeatAction
    ? applyBeatAction(meta.mode_state, player, payload, room, nowMs)
    : applyModeAction(meta.mode_state, player, payload, nowMs);
  if (!outcome || !outcome.ok) {
    return { status: outcome?.status || 400, body: { ok: false, error: outcome?.error || "Action rejected." } };
  }

  const roomUpd = db
    .prepare("UPDATE live_rooms SET phase_meta_json = ?, boss_hp = ?, state_version = state_version + 1 WHERE pin = ?")
    .bind(JSON.stringify(meta), Number(meta.mode_state?.boss_hp) || 0, pin);
  const scoreDelta = Math.max(0, Math.round(Number(outcome.scoreDelta) || 0));
  if (scoreDelta > 0) {
    await db.batch([
      roomUpd,
      db
        .prepare("UPDATE live_players SET score = score + ?, last_seen_ms = ? WHERE pin = ? AND login_id = ?")
        .bind(scoreDelta, nowMs, pin, player.login_id)
    ]);
  } else {
    await roomUpd.run();
  }

  return {
    status: outcome.status || 200,
    body: {
      ...outcome.body,
      pin,
      game_mode: gameMode
    }
  };
}

async function rebalanceTeamsIfNeeded(db, pin, modeState) {
  const def = getModeDefinition(modeState?.mode_id);
  if (def.category !== "team") return [];
  const res = await db
    .prepare("SELECT login_id, display_name, team_id FROM live_players WHERE pin = ? ORDER BY last_seen_ms ASC")
    .bind(pin)
    .all();
  const rows = res?.results || [];
  const teamCount = Math.max(def.minTeams || 2, Math.min(def.maxTeams || 4, Number(modeState?.team_count) || def.defaultTeams || 2));
  const validTeams = ["A", "B", "C", "D"].slice(0, teamCount);
  const stmts = [];
  const assigned = [];
  for (const r of rows) {
    let tid = r.team_id;
    if (!validTeams.includes(tid)) {
      tid = chooseBalancedTeamId(modeState, assigned, r.login_id);
      stmts.push(
        db.prepare("UPDATE live_players SET team_id = ? WHERE pin = ? AND login_id = ?").bind(tid, pin, r.login_id)
      );
    }
    assigned.push({ ...r, team_id: tid });
  }
  if (stmts.length > 0) {
    await db.batch(stmts);
  }
  return assigned;
}

async function resolveCurrentRoundForRoom(db, room, items, meta, nowMs) {
  const gameMode = normalizeGameModeId(room.game_mode);
  if (!meta.mode_state || meta.mode_state.mode_id !== gameMode) {
    meta.mode_state = initModeState(gameMode, { totalItems: items.length }, nowMs);
  }
  ensureBeatState(meta.mode_state, meta.beat_config);
  const itemIndex = Number(room.current_index) || 0;
  const curItem = items[itemIndex] || null;
  if (!curItem || curItem.type === "slide") return;
  if (gameMode === "classic") {
    const [playersRes, answersRes] = await Promise.all([
      db.prepare("SELECT login_id, display_name, score, streak FROM live_players WHERE pin = ?").bind(room.pin).all(),
      db
        .prepare("SELECT login_id, is_correct, points_awarded, answered_ms FROM live_answers WHERE pin = ? AND item_index = ?")
        .bind(room.pin, itemIndex)
        .all()
    ]);
    const players = playersRes?.results || [];
    const answers = answersRes?.results || [];
    const steals = resolveClassicBountySteals(meta.mode_state, {
      itemIndex,
      players,
      answers,
      swing: Boolean(meta.mode_state?.beats?.swing_active),
      nowMs
    });
    if (steals.length > 0) {
      await db.batch(
        steals.map((s) =>
          db
            .prepare("UPDATE live_players SET score = score + ? WHERE pin = ? AND LOWER(login_id) = LOWER(?)")
            .bind(Number(s.bonus) || 0, room.pin, s.login_id)
        )
      );
      for (const s of steals) {
        const p = players.find((x) => String(x.login_id || "").toLowerCase() === String(s.login_id || "").toLowerCase());
        if (p) p.score = (Number(p.score) || 0) + (Number(s.bonus) || 0);
      }
    }
    resolveBeatRound(meta.mode_state, { itemIndex, players, totalItems: items.length, nowMs });
    return;
  }
  const [playersRes, answersRes] = await Promise.all([
    db.prepare("SELECT login_id, display_name, team_id, score, streak, last_seen_ms FROM live_players WHERE pin = ?").bind(room.pin).all(),
    db
      .prepare("SELECT login_id, answer_json, is_correct, points_awarded FROM live_answers WHERE pin = ? AND item_index = ?")
      .bind(room.pin, itemIndex)
      .all()
  ]);
  resolveModeRound(
    meta.mode_state,
    {
      pin: room.pin,
      itemIndex,
      item: curItem,
      isFinalItem: itemIndex >= items.length - 1,
      players: playersRes?.results || [],
      answers: answersRes?.results || []
    },
    nowMs
  );
  resolveBeatRound(meta.mode_state, {
    itemIndex,
    players: playersRes?.results || [],
    totalItems: items.length,
    nowMs
  });
}

/* =========================================================================
   HOST CONTROLS (STATE TRANSITIONS)
   ========================================================================= */

export async function controlLiveRoom(db, user, payload = {}, nowMs = Date.now()) {
  await ensureLiveTables(db);
  if (!isStaffUser(user)) {
    return { status: 403, body: { ok: false, error: "Teacher admin access required." } };
  }

  const pin = String(payload.pin || "").trim();
  const action = String(payload.action || "").trim().toLowerCase();
  if (!/^\d{6}$/.test(pin) || !action) {
    return { status: 400, body: { ok: false, error: "Missing PIN or control action." } };
  }

  const room = await db.prepare("SELECT * FROM live_rooms WHERE pin = ?").bind(pin).first();
  if (!room) {
    return { status: 404, body: { ok: false, error: "Live room not found." } };
  }

  const setRow = await db.prepare("SELECT * FROM live_question_sets WHERE id = ?").bind(room.set_id).first();
  const formattedSet = formatQuestionSetRow(setRow, true);
  const meta = safeParseJson(room.phase_meta_json, {});
  const items = getEffectiveRoomItems(formattedSet, room, meta);

  const gameMode = normalizeGameModeId(room.game_mode);
  if (!meta.mode_state || meta.mode_state.mode_id !== gameMode) {
    meta.mode_state = initModeState(gameMode, { totalItems: items.length }, nowMs);
  }
  ensureBeatState(meta.mode_state, meta.beat_config);

  if (action === "set_pacing") {
    // Merge: any field omitted from the payload keeps its current value (never silently reset).
    const prevCfg = normalizeBeatConfig(meta.beat_config || {});
    meta.beat_config = normalizeBeatConfig({
      pacing: payload.pacing_mode ?? payload.pacing ?? prevCfg.pacing,
      warmup_demo: payload.warmup_demo !== undefined ? payload.warmup_demo : prevCfg.warmup_demo,
      show_hint_pre_reveal:
        payload.show_hint_pre_reveal !== undefined ? payload.show_hint_pre_reveal : prevCfg.show_hint_pre_reveal
    });
    ensureBeatState(meta.mode_state, meta.beat_config);
    await db
      .prepare("UPDATE live_rooms SET phase_meta_json = ?, state_version = state_version + 1 WHERE pin = ?")
      .bind(JSON.stringify(meta), pin)
      .run();
    return { status: 200, body: { ok: true, pin, beat_config: meta.beat_config } };
  }

  if (action === "set_options") {
    if (room.status !== "lobby") {
      return { status: 400, body: { ok: false, error: "Randomization options can only be changed while in the Lobby." } };
    }
    if (payload.randomize_questions !== undefined || payload.randomizeQuestions !== undefined) {
      const rq = Boolean(payload.randomize_questions ?? payload.randomizeQuestions);
      meta.randomize_questions = rq;
      meta.item_order = rq
        ? deterministicShuffleIndices(formattedSet.items.length, `${pin}:qorder`)
        : formattedSet.items.map((_, idx) => idx);
    }
    if (payload.randomize_answers !== undefined || payload.randomizeAnswers !== undefined) {
      meta.randomize_answers = Boolean(payload.randomize_answers ?? payload.randomizeAnswers);
    }
    await db
      .prepare("UPDATE live_rooms SET phase_meta_json = ?, state_version = state_version + 1 WHERE pin = ?")
      .bind(JSON.stringify(meta), pin)
      .run();
    return {
      status: 200,
      body: {
        ok: true,
        pin,
        randomize_questions: Boolean(meta.randomize_questions),
        randomize_answers: Boolean(meta.randomize_answers)
      }
    };
  }

  if (action === "set_game_mode") {
    if (room.status !== "lobby") {
      return { status: 400, body: { ok: false, error: "Game mode can only be changed while in the Lobby." } };
    }
    const nextMode = normalizeGameModeId(payload.game_mode ?? payload.gameMode);
    const nextModeState = initModeState(
      nextMode,
      {
        teamCount: payload.team_count ?? payload.teamCount,
        bossId: payload.boss_id ?? payload.bossId,
        targetTickets: payload.target_tickets ?? payload.targetTickets,
        totalItems: items.length
      },
      nowMs
    );
    ensureBeatState(nextModeState, meta.beat_config);
    meta.mode_state = nextModeState;
    // Clear existing team assignments so rebalance spreads players cleanly across new team count
    await db.prepare("UPDATE live_players SET team_id = '' WHERE pin = ?").bind(pin).run();
    await rebalanceTeamsIfNeeded(db, pin, nextModeState);
    await db
      .prepare(
        `UPDATE live_rooms
         SET game_mode = ?, boss_hp = ?, boss_max_hp = ?, phase_meta_json = ?, state_version = state_version + 1
         WHERE pin = ?`
      )
      .bind(
        nextMode,
        Number(nextModeState.boss_hp) || 0,
        Number(nextModeState.boss_max_hp) || 0,
        JSON.stringify(meta),
        pin
      )
      .run();
    return { status: 200, body: { ok: true, pin, game_mode: nextMode, mode_state: nextModeState } };
  }

  if (action === "set_theme") {
    const nextTheme = normalizeThemeId(payload.theme_id ?? payload.themeId);
    await db
      .prepare("UPDATE live_rooms SET theme_id = ?, state_version = state_version + 1 WHERE pin = ?")
      .bind(nextTheme, pin)
      .run();
    return { status: 200, body: { ok: true, pin, theme_id: nextTheme } };
  }

  if (action === "toggle_mirror" || action === "set_mirror") {
    const nextMirror =
      payload.mirror_on_ipad !== undefined
        ? (payload.mirror_on_ipad ? 1 : 0)
        : Number(room.mirror_on_ipad) === 1
          ? 0
          : 1;
    await db
      .prepare("UPDATE live_rooms SET mirror_on_ipad = ?, state_version = state_version + 1 WHERE pin = ?")
      .bind(nextMirror, pin)
      .run();
    return { status: 200, body: { ok: true, pin, mirror_on_ipad: nextMirror } };
  }

  if (action === "set_classes" || action === "set_class_filter") {
    const nextFilter = normalizeClassFilter(payload.class_filter ?? payload.classes ?? "");
    await db
      .prepare("UPDATE live_rooms SET class_filter = ?, state_version = state_version + 1 WHERE pin = ?")
      .bind(nextFilter, pin)
      .run();
    return { status: 200, body: { ok: true, pin, class_filter: nextFilter } };
  }

  if (action === "kick") {
    const targetId = String(payload.login_id ?? payload.loginId ?? "").trim();
    if (!targetId) return { status: 400, body: { ok: false, error: "Missing student login_id to kick." } };
    const kicked = Array.isArray(meta.kicked) ? meta.kicked : [];
    if (!kicked.some((k) => String(k).toLowerCase() === targetId.toLowerCase())) {
      kicked.push(targetId);
    }
    meta.kicked = kicked;
    await db.batch([
      db.prepare("DELETE FROM live_players WHERE pin = ? AND LOWER(login_id) = LOWER(?)").bind(pin, targetId),
      db
        .prepare("UPDATE live_rooms SET phase_meta_json = ?, state_version = state_version + 1 WHERE pin = ?")
        .bind(JSON.stringify(meta), pin)
    ]);
    return { status: 200, body: { ok: true, pin, kicked: targetId } };
  }

  if (action === "start") {
    if (items.length === 0) {
      return { status: 400, body: { ok: false, error: "Deck has no items." } };
    }
    const firstPhase = items[0].type === "slide" ? "slide" : "question";
    meta.spotlight = null;
    meta.max_reached_index = Math.max(Number(meta.max_reached_index ?? -1), 0);
    if (gameMode !== "classic") {
      const assigned = await rebalanceTeamsIfNeeded(db, pin, meta.mode_state);
      const cntRow =
        assigned.length > 0
          ? { cnt: assigned.length }
          : await db.prepare("SELECT COUNT(*) AS cnt FROM live_players WHERE pin = ?").bind(pin).first();
      prepareModeRound(meta.mode_state, { itemIndex: 0, playerCount: Number(cntRow?.cnt) || 1 }, nowMs);
    }
    noteBeatRound(meta.mode_state, {
      itemIndex: 0,
      totalItems: items.length,
      isScored: SCORED_TYPE_SET.has(items[0].type),
      nowMs
    });
    await db
      .prepare(
        `UPDATE live_rooms
         SET status = 'active', phase = ?, current_index = 0, phase_started_ms = ?,
             phase_meta_json = ?, state_version = state_version + 1
         WHERE pin = ?`
      )
      .bind(firstPhase, nowMs, JSON.stringify(meta), pin)
      .run();
    return { status: 200, body: { ok: true, pin, status: "active", phase: firstPhase, current_index: 0 } };
  }

  if (action === "next" || action === "goto") {
    const targetIdx =
      action === "goto" && Number.isInteger(Number(payload.index))
        ? clampInt(payload.index, 0, Math.max(0, items.length - 1), 0)
        : room.status === "lobby"
          ? 0
          : (Number(room.current_index) || 0) + 1;

    if (targetIdx >= items.length) {
      // Automatically finish if advancing past final item
      return controlLiveRoom(db, user, { pin, action: "finish" }, nowMs);
    }

    const nextItem = items[targetIdx];
    const nextPhase = nextItem.type === "slide" ? "slide" : "question";
    meta.spotlight = null;
    meta.max_reached_index = Math.max(Number(meta.max_reached_index ?? -1), targetIdx);
    if (gameMode !== "classic") {
      const cntRow = await db.prepare("SELECT COUNT(*) AS cnt FROM live_players WHERE pin = ?").bind(pin).first();
      prepareModeRound(meta.mode_state, { itemIndex: targetIdx, playerCount: Number(cntRow?.cnt) || 1 }, nowMs);
    }
    noteBeatRound(meta.mode_state, {
      itemIndex: targetIdx,
      totalItems: items.length,
      isScored: SCORED_TYPE_SET.has(nextItem.type),
      nowMs
    });
    await db
      .prepare(
        `UPDATE live_rooms
         SET status = 'active', phase = ?, current_index = ?, phase_started_ms = ?,
             boss_hp = ?, phase_meta_json = ?, state_version = state_version + 1
         WHERE pin = ?`
      )
      .bind(
        nextPhase,
        targetIdx,
        nowMs,
        Number(meta.mode_state?.boss_hp) || 0,
        JSON.stringify(meta),
        pin
      )
      .run();
    return { status: 200, body: { ok: true, pin, status: "active", phase: nextPhase, current_index: targetIdx } };
  }

  if (action === "skip_timer") {
    const curItem = items[Number(room.current_index) || 0];
    const nextPhase = curItem?.type === "brainstorm" ? "voting" : "reveal";
    if (nextPhase === "reveal") {
      await resolveCurrentRoundForRoom(db, room, items, meta, nowMs);
    }
    await db
      .prepare(
        "UPDATE live_rooms SET phase = ?, phase_started_ms = ?, boss_hp = ?, phase_meta_json = ?, state_version = state_version + 1 WHERE pin = ?"
      )
      .bind(nextPhase, nowMs, Number(meta.mode_state?.boss_hp) || 0, JSON.stringify(meta), pin)
      .run();
    return { status: 200, body: { ok: true, pin, phase: nextPhase } };
  }

  if (action === "start_voting") {
    await db
      .prepare(
        "UPDATE live_rooms SET phase = 'voting', phase_started_ms = ?, state_version = state_version + 1 WHERE pin = ?"
      )
      .bind(nowMs, pin)
      .run();
    return { status: 200, body: { ok: true, pin, phase: "voting" } };
  }

  if (action === "group_ideas") {
    const idx = Number(room.current_index) || 0;
    const groupsByItem = meta.groups && typeof meta.groups === "object" ? meta.groups : {};
    const incoming = payload.groups && typeof payload.groups === "object" ? payload.groups : {};
    const cleanMap = {};
    for (const [lid, grp] of Object.entries(incoming)) {
      cleanMap[String(lid).slice(0, 64)] = stripEmojiChars(grp).slice(0, 32);
    }
    groupsByItem[String(idx)] = cleanMap;
    meta.groups = groupsByItem;
    await db
      .prepare("UPDATE live_rooms SET phase_meta_json = ?, state_version = state_version + 1 WHERE pin = ?")
      .bind(JSON.stringify(meta), pin)
      .run();
    return { status: 200, body: { ok: true, pin, groups: cleanMap } };
  }

  if (action === "spotlight") {
    const target = payload.login_id ?? payload.loginId ?? null;
    meta.spotlight = target ? String(target).slice(0, 64) : null;
    await db
      .prepare("UPDATE live_rooms SET phase_meta_json = ?, state_version = state_version + 1 WHERE pin = ?")
      .bind(JSON.stringify(meta), pin)
      .run();
    return { status: 200, body: { ok: true, pin, spotlight: meta.spotlight } };
  }

  if (action === "reveal") {
    await resolveCurrentRoundForRoom(db, room, items, meta, nowMs);
    await db
      .prepare(
        "UPDATE live_rooms SET phase = 'reveal', phase_started_ms = ?, boss_hp = ?, phase_meta_json = ?, state_version = state_version + 1 WHERE pin = ?"
      )
      .bind(nowMs, Number(meta.mode_state?.boss_hp) || 0, JSON.stringify(meta), pin)
      .run();
    return { status: 200, body: { ok: true, pin, phase: "reveal" } };
  }

  if (action === "leaderboard") {
    await db
      .prepare(
        "UPDATE live_rooms SET phase = 'leaderboard', phase_started_ms = ?, state_version = state_version + 1 WHERE pin = ?"
      )
      .bind(nowMs, pin)
      .run();
    return { status: 200, body: { ok: true, pin, phase: "leaderboard" } };
  }

  if (action === "finish") {
    await resolveCurrentRoundForRoom(db, room, items, meta, nowMs);
    if (gameMode !== "classic") {
      finalizeBossTelegraphIfNeeded(meta.mode_state, nowMs);
    }
    // Beat 4: procedural Post-Match Medallions from tracked Beat 1-3 stats
    const medalPlayers = await db
      .prepare("SELECT login_id, display_name, score FROM live_players WHERE pin = ?")
      .bind(pin)
      .all();
    computeMedallions(meta.mode_state, medalPlayers?.results || []);
    const finishSummary = await computeFinishSummaryAndPayouts(db, room, formattedSet, meta, nowMs);
    meta.rewards = finishSummary.rewardsByLogin;
    meta.top_missed = finishSummary.topMissed;
    await db
      .prepare(
        `UPDATE live_rooms
         SET status = 'active', phase = 'podium', phase_started_ms = ?,
             phase_meta_json = ?, state_version = state_version + 1
         WHERE pin = ?`
      )
      .bind(nowMs, JSON.stringify(meta), pin)
      .run();
    return {
      status: 200,
      body: {
        ok: true,
        pin,
        phase: "podium",
        rewardsPaid: true,
        newlyPaid: finishSummary.newlyPaid,
        bondClasses: finishSummary.bondClasses,
        topMissed: finishSummary.topMissed
      }
    };
  }

  if (action === "end") {
    // If teacher clicks End directly without having clicked Finish first, still keep ended state clean
    await db
      .prepare(
        "UPDATE live_rooms SET status = 'ended', phase = 'ended', phase_started_ms = ?, state_version = state_version + 1 WHERE pin = ?"
      )
      .bind(nowMs, pin)
      .run();
    return {
      status: 200,
      body: {
        ok: true,
        pin,
        status: "ended",
        phase: "ended",
        ended: true
      }
    };
  }

  return { status: 400, body: { ok: false, error: `Unknown control action: ${action}` } };
}

/* =========================================================================
   EDGE-CACHED SHARED ROOM STATE SNAPSHOT & PERSONALIZATION
   ========================================================================= */

function formatPinLabel(className, classNumber, displayName) {
  const cls = String(className || "").trim().toUpperCase();
  const num = Number(classNumber);
  if (cls && Number.isFinite(num) && num > 0) {
    return `${cls} No. ${num}`;
  }
  if (cls && displayName) {
    return `${cls} ${displayName}`;
  }
  return String(displayName || "Student");
}

function buildItemAggregates(item, answers, playersMap, groupsMap) {
  if (!item) return {};

  if (item.type === "quiz" || item.type === "true_false" || item.type === "poll") {
    const counts = new Array(item.options.length).fill(0);
    for (const row of answers) {
      const a = row.parsed;
      const sel = Array.isArray(a.selected)
        ? a.selected
        : Number.isInteger(Number(a.index))
          ? [Number(a.index)]
          : [];
      for (const idx of sel) {
        if (idx >= 0 && idx < counts.length) counts[idx] += 1;
      }
    }
    return { option_counts: counts };
  }

  if (item.type === "word_cloud") {
    const freq = new Map();
    for (const row of answers) {
      const raw = String(row.parsed?.text || "").trim();
      if (!raw) continue;
      const key = raw.toLowerCase();
      const cur = freq.get(key);
      if (cur) {
        cur.count += 1;
      } else {
        freq.set(key, { text: raw, count: 1 });
      }
    }
    const words = [...freq.values()].sort((a, b) => b.count - a.count || a.text.localeCompare(b.text)).slice(0, 60);
    return { words };
  }

  if (item.type === "brainstorm") {
    const ideas = answers
      .map((row) => {
        const p = playersMap.get(row.login_id.toLowerCase());
        return {
          id: row.login_id,
          author_label: p?.pin_label || row.login_id,
          display_name: p?.display_name || row.login_id,
          text: String(row.parsed?.text || ""),
          votes_count: Number(row.votes_count) || 0,
          group: groupsMap?.[row.login_id] || groupsMap?.[row.login_id.toLowerCase()] || ""
        };
      })
      .sort((a, b) => b.votes_count - a.votes_count || a.author_label.localeCompare(b.author_label));
    return { ideas };
  }

  if (item.type === "drop_pin" || item.type === "pin_answer") {
    const pins = answers.map((row) => {
      const p = playersMap.get(row.login_id.toLowerCase());
      return {
        label: p?.pin_label || row.login_id,
        display_name: p?.display_name || row.login_id,
        x: Number(row.parsed?.x ?? 0.5),
        y: Number(row.parsed?.y ?? 0.5),
        is_correct: Number(row.is_correct) === 1
      };
    });
    return { pins };
  }

  if (item.type === "open_ended") {
    const responses = answers.map((row) => {
      const p = playersMap.get(row.login_id.toLowerCase());
      return {
        id: row.login_id,
        author_label: p?.pin_label || row.login_id,
        display_name: p?.display_name || row.login_id,
        pet_id: p?.pet_id || "",
        text: String(row.parsed?.text || "")
      };
    });
    return { responses };
  }

  if (item.type === "scale_nps") {
    const buckets = {};
    for (let v = item.min; v <= item.max; v += 1) buckets[v] = 0;
    let sum = 0;
    let count = 0;
    let promoters = 0;
    let detractors = 0;
    for (const row of answers) {
      const val = Number(row.parsed?.value);
      if (Number.isInteger(val) && val >= item.min && val <= item.max) {
        buckets[val] = (buckets[val] || 0) + 1;
        sum += val;
        count += 1;
        if (item.scale_type === "0_10_nps") {
          if (val >= 9) promoters += 1;
          else if (val <= 6) detractors += 1;
        }
      }
    }
    const mean = count > 0 ? Number((sum / count).toFixed(2)) : 0;
    const nps =
      item.scale_type === "0_10_nps" && count > 0
        ? Math.round(((promoters - detractors) / count) * 100)
        : null;
    return { buckets, mean, nps, total_ratings: count };
  }

  if (item.type === "slider") {
    const values = answers
      .map((row) => {
        const p = playersMap.get(row.login_id.toLowerCase());
        return {
          label: p?.pin_label || row.login_id,
          value: Number(row.parsed?.value ?? item.min),
          is_correct: Number(row.is_correct) === 1
        };
      });
    return { slider_values: values };
  }

  if (item.type === "type_answer") {
    const freq = new Map();
    for (const row of answers) {
      const raw = String(row.parsed?.text || "").trim();
      if (!raw) continue;
      const key = raw.toLowerCase();
      const cur = freq.get(key);
      if (cur) cur.count += 1;
      else freq.set(key, { text: raw, count: 1, is_correct: Number(row.is_correct) === 1 });
    }
    return { typed_groups: [...freq.values()].sort((a, b) => b.count - a.count) };
  }

  if (item.type === "puzzle") {
    const correctHits = answers.filter((r) => Number(r.is_correct) === 1).length;
    return { correct_count: correctHits, total_count: answers.length };
  }

  return {};
}

export async function getSharedLiveStateSnapshot(db, pinInput, nowMs = Date.now()) {
  await ensureLiveTables(db);
  const pin = String(pinInput || "").trim();
  if (!/^\d{6}$/.test(pin)) {
    return { ok: false, status: 400, error: "Invalid Room PIN." };
  }

  const room = await db.prepare("SELECT * FROM live_rooms WHERE pin = ?").bind(pin).first();
  if (!room) {
    return { ok: false, status: 404, error: "Live room not found." };
  }

  const itemIndex = Number(room.current_index) || 0;
  const [setRow, playersRes, answersRes, votesRes] = await Promise.all([
    db.prepare("SELECT * FROM live_question_sets WHERE id = ?").bind(room.set_id).first(),
    db
      .prepare(
        `SELECT p.*, u.class_number AS user_class_number, u.role AS user_role
         FROM live_players p
         LEFT JOIN users u ON LOWER(u.login_id) = LOWER(p.login_id)
         WHERE p.pin = ?
         ORDER BY p.score DESC, p.streak DESC, p.last_seen_ms ASC`
      )
      .bind(pin)
      .all(),
    db
      .prepare(
        "SELECT item_index, login_id, answer_json, is_correct, points_awarded, votes_count, answered_ms FROM live_answers WHERE pin = ? AND item_index = ?"
      )
      .bind(pin, itemIndex)
      .all(),
    db
      .prepare("SELECT voter_login_id, target_login_id FROM live_votes WHERE pin = ? AND item_index = ?")
      .bind(pin, itemIndex)
      .all()
  ]);

  const formattedSet = formatQuestionSetRow(setRow, true);
  const meta = safeParseJson(room.phase_meta_json, {});
  const items = getEffectiveRoomItems(formattedSet, room, meta);
  const currentItem = items[itemIndex] || null;
  const gameMode = normalizeGameModeId(room.game_mode);
  if (!meta.mode_state || meta.mode_state.mode_id !== gameMode) {
    meta.mode_state = initModeState(gameMode, { totalItems: items.length }, nowMs);
  }
  ensureBeatState(meta.mode_state, meta.beat_config);

  // Automatically finalize Boss Raid 5-second telegraph once window elapses
  if (
    gameMode === "boss_raid" &&
    meta.mode_state?.telegraph?.active &&
    !meta.mode_state.telegraph.resolved &&
    nowMs > Number(meta.mode_state.telegraph.ends_ms || 0) + 350
  ) {
    if (finalizeBossTelegraphIfNeeded(meta.mode_state, nowMs)) {
      await db
        .prepare("UPDATE live_rooms SET phase_meta_json = ?, state_version = state_version + 1 WHERE pin = ?")
        .bind(JSON.stringify(meta), pin)
        .run();
      room.state_version = (Number(room.state_version) || 1) + 1;
    }
  }

  const playersMap = new Map();
  const players = (playersRes?.results || []).map((p, idx) => {
    const pinLabel = formatPinLabel(p.class_name, p.user_class_number, p.display_name);
    const lkey = String(p.login_id).toLowerCase();
    const entry = {
      login_id: p.login_id,
      display_name: p.display_name,
      class_name: p.class_name,
      class_number: p.user_class_number ?? null,
      pin_label: pinLabel,
      pet_id: p.pet_id || "",
      team_id: p.team_id || "",
      role_class: meta.mode_state?.player_classes?.[lkey] || "",
      score: Number(p.score) || 0,
      streak: Number(p.streak) || 0,
      rank: idx + 1,
      is_staff: String(p.user_role || "").toLowerCase() === "admin" || String(p.user_role || "").toLowerCase() === "teacher"
    };
    playersMap.set(lkey, entry);
    return entry;
  });

  const parsedAnswers = (answersRes?.results || []).map((a) => ({
    login_id: a.login_id,
    parsed: safeParseJson(a.answer_json, {}),
    is_correct: Number(a.is_correct) === 1 ? 1 : 0,
    points_awarded: Number(a.points_awarded) || 0,
    votes_count: Number(a.votes_count) || 0,
    answered_ms: Number(a.answered_ms) || 0
  }));

  const groupsForCurrent = meta.groups?.[String(itemIndex)] || {};
  const aggregates = buildItemAggregates(currentItem, parsedAnswers, playersMap, groupsForCurrent);

  const votesByVoter = {};
  for (const v of votesRes?.results || []) {
    const key = String(v.voter_login_id).toLowerCase();
    if (!votesByVoter[key]) votesByVoter[key] = [];
    votesByVoter[key].push(v.target_login_id);
  }

  let shuffledPuzzle = null;
  if (currentItem?.type === "puzzle") {
    shuffledPuzzle = deterministicShufflePuzzle(currentItem.items, `${pin}:${itemIndex}`);
  }

  return {
    ok: true,
    status: 200,
    server_now_ms: nowMs,
    room: {
      pin: String(room.pin),
      set_id: Number(room.set_id),
      set_title: formattedSet?.title || "Live Session",
      total_items: items.length,
      class_filter: normalizeClassFilter(room.class_filter),
      target_classes: parseClassFilterList(room.class_filter),
      host_login_id: room.host_login_id,
      mirror_on_ipad: Number(room.mirror_on_ipad) === 1 ? 1 : 0,
      status: String(room.status),
      phase: String(room.phase),
      state_version: Number(room.state_version) || 1,
      current_index: itemIndex,
      phase_started_ms: Number(room.phase_started_ms) || 0,
      theme_id: normalizeThemeId(room.theme_id),
      game_mode: gameMode,
      randomize_questions: Boolean(meta.randomize_questions),
      randomize_answers: Boolean(meta.randomize_answers),
      beat_config: normalizeBeatConfig(meta.beat_config),
      mode_state: meta.mode_state,
      rewards_paid: Number(room.rewards_paid) === 1 ? 1 : 0,
      spotlight: meta.spotlight || null
    },
    currentItem,
    shuffledPuzzle,
    aggregates,
    answered_count: parsedAnswers.length,
    player_count: players.length,
    players,
    top_missed: Array.isArray(meta.top_missed) ? meta.top_missed : [],
    _internal: {
      kicked: Array.isArray(meta.kicked) ? meta.kicked : [],
      answers: parsedAnswers,
      votesByVoter,
      rewards: meta.rewards || {}
    }
  };
}

export function personalizeLiveState(snapshot, user) {
  if (!snapshot || !snapshot.ok) {
    return {
      status: snapshot?.status || 404,
      body: { ok: false, error: snapshot?.error || "Live state unavailable." }
    };
  }

  const staff = isStaffUser(user);
  const myKey = String(user?.login_id || "").toLowerCase();
  const internal = snapshot._internal || {};
  const phase = snapshot.room.phase;
  const revealReady = staff || phase === "reveal" || phase === "leaderboard" || phase === "podium" || phase === "ended";

  // Strip answer key fields for students while a scored question is live
  let clientItem = snapshot.currentItem ? { ...snapshot.currentItem } : null;
  if (clientItem) {
    if (clientItem.type === "puzzle" && snapshot.shuffledPuzzle) {
      clientItem.shuffled_items = snapshot.shuffledPuzzle;
    }
    if (!revealReady && SCORED_TYPE_SET.has(clientItem.type)) {
      delete clientItem.correct_indices;
      delete clientItem.correct_index;
      delete clientItem.acceptable_answers;
      delete clientItem.explanation;
      if (clientItem.type === "puzzle") {
        delete clientItem.items;
      }
      if (clientItem.type === "slider") {
        delete clientItem.target_value;
        delete clientItem.margin;
      }
      if (clientItem.type === "pin_answer") {
        delete clientItem.target;
      }
    }
    // If mirror_on_ipad is OFF and caller is a student during active question, hide prompt text on iPad
    if (!staff && snapshot.room.mirror_on_ipad === 0 && phase === "question" && clientItem.type !== "slide") {
      clientItem.mirrored = false;
      clientItem.prompt = "";
    } else {
      clientItem.mirrored = true;
    }
  }

  // Hide live aggregates from students on scored questions until reveal
  let clientAggregates = snapshot.aggregates;
  if (!staff && !revealReady && clientItem && SCORED_TYPE_SET.has(clientItem.type)) {
    clientAggregates = {};
  }

  const myPlayer = snapshot.players.find((p) => String(p.login_id).toLowerCase() === myKey) || null;
  const rawMyAns = (internal.answers || []).find((a) => String(a.login_id).toLowerCase() === myKey) || null;
  // Beat 2 needs the student's OWN correctness immediately after lock-in (answer keys stay stripped).
  const isScoredItem = Boolean(clientItem && SCORED_TYPE_SET.has(clientItem.type));
  const myOk = rawMyAns ? rawMyAns.is_correct === 1 : false;
  const myAnswer = rawMyAns
    ? {
        locked_in: true,
        answer: rawMyAns.parsed,
        beat2_branch: !isScoredItem || myOk ? "toy" : "recovery",
        is_correct: myOk,
        points_awarded: rawMyAns.points_awarded,
        // Spoiler guard: wrong-answer explanation only once revealed, or pre-reveal when the host opts in.
        explanation:
          isScoredItem && !myOk && (revealReady || snapshot.room?.beat_config?.show_hint_pre_reveal)
            ? String(snapshot.currentItem?.explanation || "")
            : ""
      }
    : null;

  const myVotes = internal.votesByVoter?.[myKey] || [];
  const isKicked = !staff && (internal.kicked || []).some((k) => String(k).toLowerCase() === myKey);
  const myReward = internal.rewards?.[myKey] || null;

  // Sanitize player list for students (keep login_id only for staff kick controls & brainstorm IDs)
  const publicPlayers = staff
    ? snapshot.players
    : snapshot.players.map((p) => ({
        display_name: p.display_name,
        class_name: p.class_name,
        class_number: p.class_number,
        pin_label: p.pin_label,
        pet_id: p.pet_id,
        team_id: p.team_id,
        role_class: p.role_class,
        score: p.score,
        streak: p.streak,
        rank: p.rank
      }));

  const sanitizedMs = sanitizeModeStateForClient(snapshot.room.mode_state, {
    isHost: staff,
    revealReady,
    myLoginId: myKey
  });
  const clientRoom = {
    ...snapshot.room,
    mode_state:
      !staff && sanitizedMs && sanitizedMs.beats
        ? { ...sanitizedMs, beats: sanitizeBeatsForStudent(sanitizedMs.beats, myKey) }
        : sanitizedMs
  };

  const podiumRewards =
    phase === "podium" || phase === "ended"
      ? Object.values(internal.rewards || {}).sort((a, b) => a.rank - b.rank)
      : [];

  return {
    status: 200,
    body: {
      ok: true,
      is_host: staff,
      is_kicked: isKicked,
      server_now_ms: snapshot.server_now_ms,
      room: clientRoom,
      item: clientItem,
      aggregates: clientAggregates,
      answered_count: snapshot.answered_count,
      player_count: snapshot.player_count,
      players: publicPlayers,
      my_player: myPlayer,
      my_answer: myAnswer,
      my_votes: myVotes,
      my_reward: myReward,
      podium_rewards: staff ? podiumRewards : podiumRewards.slice(0, 10),
      top_missed: revealReady ? snapshot.top_missed : []
    }
  };
}
