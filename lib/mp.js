// Cloudflare D1 Engine for Mode B: Self-Paced Multiplayer Game Room
// Strictly ZERO Unicode emojis and ZERO SVG elements anywhere in this module.

import { GAMES_BY_FOLDER, GAMES_CATALOG } from "./catalog.js";
import { getUserProfile } from "./db.js";
import {
  LIVE_ADMIN_CLASSES,
  LIVE_CLASSES,
  SCORED_ITEM_TYPES,
  deterministicShufflePuzzle,
  doesRoomTargetClass,
  ensureLiveTables,
  formatCorrectAnswerDisplay,
  getActiveLiveRoomSnapshot,
  gradeScoredLiveItem,
  isStaffUser,
  normalizeClassFilter,
  parseClassFilterList,
  sanitizeLiveItem,
  stripEmojiChars
} from "./live.js";
import { depositExactClassBonds } from "./warfare.js";
import { safeRollSeedDrop } from "./greenhouse.js";
import { SEED_PACKETS } from "../public/greenhouse/gh-species.js";
import { checkPadletContent, PENALTY_ERROR_MESSAGE } from "../public/padlet/padlet-profanity.js";

export const MP_ANTI_SPAM_MS = 1200;
export const MP_MIN_PLAYERS = 2;
export const MP_MAX_PLAYERS_MIN = 2;
export const MP_MAX_PLAYERS_MAX = 50;
export const MP_TIMED_PRESETS = Object.freeze([180, 300, 480]);
export const MP_TARGET_PRESETS = Object.freeze([15, 25]);
const STALE_MP_ROOM_TTL_MS = 6 * 3600 * 1000;
const PIN_CHARS = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

export const MP_ARENA_GAMES = Object.freeze([
  {
    id: "mp_boss_raid",
    title: "OSRS Dragon & Titan Raid",
    subtitle: "Charge timing-arc strikes against Elvarg, Jad & King Black Dragon",
    phase2Ms: 2500,
    accent: "#ef4444"
  },
  {
    id: "mp_grand_prix",
    title: "Skyway & Circuit Grand Prix",
    subtitle: "Steer 3 lanes, hit turbo pads & overtake classmates in nitro bursts",
    phase2Ms: 3000,
    accent: "#38bdf8"
  },
  {
    id: "mp_gold_rush",
    title: "Crystal Cavern Gold Rush",
    subtitle: "Crack iron-bound chests for coin showers, multipliers & minecart steals",
    phase2Ms: 3000,
    accent: "#facc15"
  },
  {
    id: "mp_territory",
    title: "Four-Banner Kingdom Siege",
    subtitle: "Deploy Action Points on the hex map to claim tiles, towers & shrines",
    phase2Ms: 3500,
    accent: "#22c55e"
  },
  {
    id: "mp_pet_arena",
    title: "Safari Companion Showdown",
    subtitle: "Command your equipped Safari Pokemon or Shop Pet in elemental duels",
    phase2Ms: 2500,
    accent: "#c084fc"
  }
]);

export const MP_ARENA_BY_ID = Object.freeze(Object.fromEntries(MP_ARENA_GAMES.map((g) => [g.id, g])));
const SCORED_TYPE_SET = new Set(SCORED_ITEM_TYPES);
const SQUAD_ORDER = Object.freeze(["crimson", "cobalt", "gold", "emerald"]);

let _mpTablesReadyByDb = new WeakMap();

export function resetMpTablesCache() {
  _mpTablesReadyByDb = new WeakMap();
}

function clampInt(val, min, max, fallback) {
  const n = Math.round(Number(val));
  if (!Number.isFinite(n)) return fallback;
  return Math.max(min, Math.min(max, n));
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

function isHiddenClass(cls) {
  return String(cls || "").trim().toUpperCase() === "4D";
}

function isConfigVisibleToClass(classFilter, targetClass) {
  const cls = String(targetClass || "").trim().toUpperCase();
  const list = parseClassFilterList(classFilter);
  if (cls === "4D") return list.includes("4D");
  if (list.includes("4D") && list.length === 1) return false;
  if (!cls || cls === "ALL") return !list.includes("4D") || list.length === 0;
  return doesRoomTargetClass(classFilter, cls);
}

function resolveRoomVisibleToStudent(room, studentClass) {
  const cls = String(studentClass || "").trim().toUpperCase();
  if (!cls || cls === "STAFF") return false;
  const roomCls = String(room?.class_name || "").trim().toUpperCase();
  if (isHiddenClass(roomCls) || parseClassFilterList(room?.class_filter).includes("4D")) {
    return cls === "4D" && (roomCls === "4D" || doesRoomTargetClass(room?.class_filter, "4D"));
  }
  if (cls === "4D") return false;
  return roomCls === cls || doesRoomTargetClass(room?.class_filter, cls);
}

function hashSeed(str) {
  let h = 2166136261;
  const s = String(str || "");
  for (let i = 0; i < s.length; i += 1) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function buildDeterministicOrder(length, seedStr) {
  const arr = [];
  for (let i = 0; i < length; i += 1) arr.push(i);
  if (length <= 1) return arr;
  let h = hashSeed(seedStr) || 1337;
  for (let i = arr.length - 1; i > 0; i -= 1) {
    h ^= h << 13;
    h ^= h >>> 17;
    h ^= h << 5;
    const j = (h >>> 0) % (i + 1);
    const tmp = arr[i];
    arr[i] = arr[j];
    arr[j] = tmp;
  }
  return arr;
}

/* =========================================================================
   D1 SCHEMA INITIALIZATION & SAFE LEGACY MIGRATION
   ========================================================================= */

export async function ensureMpTables(db) {
  if (_mpTablesReadyByDb.get(db) === true) return;
  await _runEnsureMpTables(db);
  _mpTablesReadyByDb.set(db, true);
}

async function _runEnsureMpTables(db) {
  await ensureLiveTables(db);

  // Safely archive legacy room_code-based mp_rooms / mp_players tables if present
  try {
    const info = await db.prepare("PRAGMA table_info(mp_rooms)").all();
    const cols = new Set((info?.results || []).map((c) => String(c.name || "").toLowerCase()));
    if (cols.size > 0 && !cols.has("pin") && cols.has("room_code")) {
      await db.prepare("ALTER TABLE mp_rooms RENAME TO mp_rooms_legacy").run();
      try {
        const pInfo = await db.prepare("PRAGMA table_info(mp_players)").all();
        const pCols = new Set((pInfo?.results || []).map((c) => String(c.name || "").toLowerCase()));
        if (pCols.size > 0 && !pCols.has("pin") && pCols.has("room_code")) {
          await db.prepare("ALTER TABLE mp_players RENAME TO mp_players_legacy").run();
        }
      } catch {
        // Ignore if legacy mp_players did not exist
      }
    }
  } catch {
    // Ignore if mp_rooms does not exist yet
  }

  // Drop or archive stale Mode B v1 prototype tables that lack current required columns
  const v2RequiredCols = [
    ["mp_open_configs", "updated_ms"],
    ["mp_rooms", "arena_state_json"],
    ["mp_players", "meta_json"],
    ["mp_answers", "set_id"]
  ];
  for (const [tbl, reqCol] of v2RequiredCols) {
    try {
      const tInfo = await db.prepare(`PRAGMA table_info(${tbl})`).all();
      const tCols = new Set((tInfo?.results || []).map((c) => String(c.name || "").toLowerCase()));
      if (tCols.size > 0 && !tCols.has(reqCol)) {
        const cntRow = await db.prepare(`SELECT COUNT(*) AS cnt FROM ${tbl}`).first();
        if ((cntRow?.cnt ?? 0) === 0) {
          await db.prepare(`DROP TABLE ${tbl}`).run();
        } else {
          await db.prepare(`ALTER TABLE ${tbl} RENAME TO ${tbl}_v1_${Date.now()}`).run();
        }
      }
    } catch {
      // Ignore if table does not exist yet
    }
  }

  await db.batch([
    db.prepare(`
      CREATE TABLE IF NOT EXISTS mp_rooms_legacy (
        room_code TEXT PRIMARY KEY,
        game TEXT NOT NULL,
        host_id TEXT NOT NULL,
        status TEXT NOT NULL DEFAULT 'lobby',
        question_index INTEGER NOT NULL DEFAULT 0,
        updated_at INTEGER NOT NULL
      )
    `),
    db.prepare(`
      CREATE TABLE IF NOT EXISTS mp_players_legacy (
        room_code TEXT NOT NULL,
        player_id TEXT NOT NULL,
        player_name TEXT NOT NULL,
        class_name TEXT DEFAULT '',
        attorney_class TEXT DEFAULT 'literalist',
        score INTEGER NOT NULL DEFAULT 0,
        streak INTEGER NOT NULL DEFAULT 0,
        hp INTEGER NOT NULL DEFAULT 100,
        round_status TEXT NOT NULL DEFAULT 'ready',
        meta_json TEXT DEFAULT '{}',
        updated_at INTEGER NOT NULL,
        PRIMARY KEY (room_code, player_id)
      )
    `),
    db.prepare(`
      CREATE TABLE IF NOT EXISTS mp_open_configs (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        set_id INTEGER NOT NULL,
        track TEXT NOT NULL,
        game_id TEXT NOT NULL,
        title TEXT NOT NULL,
        class_filter TEXT NOT NULL DEFAULT '',
        win_mode TEXT NOT NULL DEFAULT 'timed',
        win_value INTEGER NOT NULL DEFAULT 300,
        max_players INTEGER NOT NULL DEFAULT 30,
        allow_student_create INTEGER NOT NULL DEFAULT 1,
        is_open INTEGER NOT NULL DEFAULT 1,
        opened_by TEXT NOT NULL,
        created_ms INTEGER NOT NULL,
        updated_ms INTEGER NOT NULL
      )
    `),
    db.prepare(`
      CREATE TABLE IF NOT EXISTS mp_rooms (
        pin TEXT PRIMARY KEY,
        config_id INTEGER NOT NULL,
        set_id INTEGER NOT NULL,
        track TEXT NOT NULL,
        game_id TEXT NOT NULL,
        title TEXT NOT NULL DEFAULT '',
        class_name TEXT NOT NULL,
        class_filter TEXT NOT NULL DEFAULT '',
        host_login_id TEXT NOT NULL,
        status TEXT NOT NULL DEFAULT 'lobby',
        win_mode TEXT NOT NULL DEFAULT 'timed',
        win_value INTEGER NOT NULL DEFAULT 300,
        max_players INTEGER NOT NULL DEFAULT 30,
        state_version INTEGER NOT NULL DEFAULT 1,
        started_ms INTEGER NOT NULL DEFAULT 0,
        ended_ms INTEGER NOT NULL DEFAULT 0,
        arena_state_json TEXT NOT NULL DEFAULT '{}',
        rewards_paid INTEGER NOT NULL DEFAULT 0,
        created_ms INTEGER NOT NULL,
        updated_ms INTEGER NOT NULL
      )
    `),
    db.prepare(`
      CREATE TABLE IF NOT EXISTS mp_players (
        pin TEXT NOT NULL,
        login_id TEXT NOT NULL,
        display_name TEXT NOT NULL,
        class_name TEXT NOT NULL DEFAULT '',
        class_number INTEGER NOT NULL DEFAULT 0,
        pet_id TEXT NOT NULL DEFAULT '',
        vehicle_id TEXT NOT NULL DEFAULT '',
        team_id TEXT NOT NULL DEFAULT '',
        score INTEGER NOT NULL DEFAULT 0,
        correct_count INTEGER NOT NULL DEFAULT 0,
        answered_count INTEGER NOT NULL DEFAULT 0,
        streak INTEGER NOT NULL DEFAULT 0,
        best_streak INTEGER NOT NULL DEFAULT 0,
        total_time_ms INTEGER NOT NULL DEFAULT 0,
        avg_time_ms INTEGER NOT NULL DEFAULT 0,
        progress_value REAL NOT NULL DEFAULT 0,
        meta_json TEXT NOT NULL DEFAULT '{}',
        coins_awarded INTEGER NOT NULL DEFAULT 0,
        bonds_awarded INTEGER NOT NULL DEFAULT 0,
        joined_ms INTEGER NOT NULL,
        last_seen_ms INTEGER NOT NULL,
        PRIMARY KEY (pin, login_id)
      )
    `),
    db.prepare(`
      CREATE TABLE IF NOT EXISTS mp_answers (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        pin TEXT NOT NULL,
        config_id INTEGER NOT NULL,
        set_id INTEGER NOT NULL,
        item_index INTEGER NOT NULL,
        item_id TEXT NOT NULL DEFAULT '',
        login_id TEXT NOT NULL,
        class_name TEXT NOT NULL DEFAULT '',
        answer_json TEXT NOT NULL DEFAULT '{}',
        answer_text TEXT NOT NULL DEFAULT '',
        is_correct INTEGER NOT NULL DEFAULT 0,
        response_ms INTEGER NOT NULL DEFAULT 0,
        points_awarded INTEGER NOT NULL DEFAULT 0,
        answered_ms INTEGER NOT NULL
      )
    `)
  ]);

  // Additive migration guards
  try {
    await db.prepare("ALTER TABLE mp_players_legacy ADD COLUMN meta_json TEXT DEFAULT '{}'").run();
  } catch {
    // Column already exists
  }
  try {
    const cfgInfo = await db.prepare("PRAGMA table_info(mp_open_configs)").all();
    const cfgCols = new Set((cfgInfo?.results || []).map((c) => String(c.name || "").toLowerCase()));
    if (!cfgCols.has("allow_student_create")) {
      await db.prepare("ALTER TABLE mp_open_configs ADD COLUMN allow_student_create INTEGER NOT NULL DEFAULT 1").run();
    }
  } catch {
    // Ignore
  }

  try {
    await db.batch([
      db.prepare("CREATE INDEX IF NOT EXISTS idx_mp_configs_open ON mp_open_configs (is_open, updated_ms DESC)"),
      db.prepare("CREATE INDEX IF NOT EXISTS idx_mp_rooms_class_status ON mp_rooms (class_name, status)"),
      db.prepare("CREATE INDEX IF NOT EXISTS idx_mp_rooms_config ON mp_rooms (config_id, status)"),
      db.prepare("CREATE INDEX IF NOT EXISTS idx_mp_answers_pin_login ON mp_answers (pin, login_id)"),
      db.prepare("CREATE INDEX IF NOT EXISTS idx_mp_answers_config_item ON mp_answers (config_id, item_index)")
    ]);
  } catch {
    // Ignore concurrent index creation
  }
}

/* =========================================================================
   LEGACY 4-CHAR ROOM CODE HANDLERS (PRESERVED FOR BACKWARD COMPATIBILITY)
   ========================================================================= */

function generateLegacyRoomCode() {
  let code = "";
  for (let i = 0; i < 4; i += 1) code += PIN_CHARS[Math.floor(Math.random() * PIN_CHARS.length)];
  return code;
}

function parseLegacyMetaJson(raw) {
  if (!raw || typeof raw !== "string") return {};
  try {
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === "object" && !Array.isArray(parsed) ? parsed : {};
  } catch {
    return {};
  }
}

function sanitizeLegacyMetaJson(meta) {
  if (!meta || typeof meta !== "object" || Array.isArray(meta)) return "{}";
  try {
    const serialized = JSON.stringify(meta);
    return serialized.length <= 2048 ? serialized : "{}";
  } catch {
    return "{}";
  }
}

async function loadLegacyRoomState(db, roomCode) {
  const room = await db
    .prepare("SELECT room_code, game, host_id, status, question_index FROM mp_rooms_legacy WHERE room_code = ?")
    .bind(roomCode)
    .first();
  if (!room) return null;
  const { results } = await db
    .prepare(
      "SELECT player_id, player_name, class_name, attorney_class, score, streak, hp, round_status, meta_json FROM mp_players_legacy WHERE room_code = ? ORDER BY score DESC, updated_at ASC"
    )
    .bind(roomCode)
    .all();
  return {
    roomCode: room.room_code,
    game: room.game,
    hostId: room.host_id,
    status: room.status,
    questionIndex: room.question_index,
    players: (results || []).map((p) => ({
      id: p.player_id,
      name: p.player_name,
      className: p.class_name,
      attorneyClass: p.attorney_class,
      score: p.score,
      streak: p.streak,
      hp: p.hp,
      roundStatus: p.round_status,
      meta: parseLegacyMetaJson(p.meta_json)
    }))
  };
}

export async function mpPing() {
  return { status: 200, body: { ok: true, engine: "funeng-d1-mp-v2" } };
}

export async function mpCreateRoom(db, user, { game = "cross-exam-chronicles", attorneyClass = "literalist", meta = null } = {}) {
  await ensureMpTables(db);
  const now = Date.now();
  const cutoff = now - STALE_MP_ROOM_TTL_MS;
  await db.batch([
    db.prepare("DELETE FROM mp_players_legacy WHERE room_code IN (SELECT room_code FROM mp_rooms_legacy WHERE updated_at < ?)").bind(cutoff),
    db.prepare("DELETE FROM mp_rooms_legacy WHERE updated_at < ?").bind(cutoff)
  ]);
  let roomCode = generateLegacyRoomCode();
  for (let attempt = 0; attempt < 5; attempt += 1) {
    const exists = await db.prepare("SELECT 1 FROM mp_rooms_legacy WHERE room_code = ?").bind(roomCode).first();
    if (!exists) break;
    roomCode = generateLegacyRoomCode();
  }
  const name = user.display_name || user.full_name || user.login_id;
  const metaJson = sanitizeLegacyMetaJson(meta);
  await db.batch([
    db
      .prepare("INSERT INTO mp_rooms_legacy (room_code, game, host_id, status, question_index, updated_at) VALUES (?, ?, ?, 'lobby', 0, ?)")
      .bind(roomCode, game, user.login_id, now),
    db
      .prepare(
        "INSERT INTO mp_players_legacy (room_code, player_id, player_name, class_name, attorney_class, score, streak, hp, round_status, meta_json, updated_at) VALUES (?, ?, ?, ?, ?, 0, 0, 100, 'ready', ?, ?)"
      )
      .bind(roomCode, user.login_id, name, user.class || "", attorneyClass, metaJson, now)
  ]);
  return { status: 200, body: { ok: true, room: await loadLegacyRoomState(db, roomCode) } };
}

export async function mpJoinRoom(db, user, { roomCode = "", attorneyClass = "literalist", meta = null } = {}) {
  await ensureMpTables(db);
  const code = String(roomCode).trim().toUpperCase();
  const room = await db.prepare("SELECT room_code, game, status FROM mp_rooms_legacy WHERE room_code = ?").bind(code).first();
  if (!room) return { status: 404, body: { ok: false, error: `Room "${code}" not found.` } };

  if (room.game === "4au6-monster-museum") {
    const existing = await db
      .prepare("SELECT 1 FROM mp_players_legacy WHERE room_code = ? AND player_id = ?")
      .bind(code, user.login_id)
      .first();
    if (!existing) {
      const countRow = await db
        .prepare("SELECT COUNT(*) AS cnt FROM mp_players_legacy WHERE room_code = ?")
        .bind(code)
        .first();
      if ((countRow?.cnt ?? 0) >= 6) {
        return { status: 409, body: { ok: false, error: "Showcase room is full (max 6 players)." } };
      }
    }
  }

  const now = Date.now();
  const name = user.display_name || user.full_name || user.login_id;
  const initStatus = room.status === "playing" ? "hunting" : "ready";
  const hasMeta = meta && typeof meta === "object" && !Array.isArray(meta);
  const metaJson = hasMeta ? sanitizeLegacyMetaJson(meta) : "{}";

  if (hasMeta) {
    await db
      .prepare(
        `INSERT INTO mp_players_legacy (room_code, player_id, player_name, class_name, attorney_class, score, streak, hp, round_status, meta_json, updated_at)
         VALUES (?, ?, ?, ?, ?, 0, 0, 100, ?, ?, ?)
         ON CONFLICT(room_code, player_id) DO UPDATE SET attorney_class = excluded.attorney_class, meta_json = excluded.meta_json, updated_at = excluded.updated_at`
      )
      .bind(code, user.login_id, name, user.class || "", attorneyClass, initStatus, metaJson, now)
      .run();
  } else {
    await db
      .prepare(
        `INSERT INTO mp_players_legacy (room_code, player_id, player_name, class_name, attorney_class, score, streak, hp, round_status, meta_json, updated_at)
         VALUES (?, ?, ?, ?, ?, 0, 0, 100, ?, '{}', ?)
         ON CONFLICT(room_code, player_id) DO UPDATE SET attorney_class = excluded.attorney_class, updated_at = excluded.updated_at`
      )
      .bind(code, user.login_id, name, user.class || "", attorneyClass, initStatus, now)
      .run();
  }
  await db.prepare("UPDATE mp_rooms_legacy SET updated_at = ? WHERE room_code = ?").bind(now, code).run();
  return { status: 200, body: { ok: true, room: await loadLegacyRoomState(db, code) } };
}

export async function mpStartRoom(db, user, { roomCode = "" } = {}) {
  await ensureMpTables(db);
  const code = String(roomCode).trim().toUpperCase();
  const room = await db.prepare("SELECT host_id FROM mp_rooms_legacy WHERE room_code = ?").bind(code).first();
  if (!room) return { status: 404, body: { ok: false, error: "Room not found." } };
  if (room.host_id !== user.login_id) return { status: 403, body: { ok: false, error: "Only the room host can start." } };
  const now = Date.now();
  const { results: existingPlayers } = await db
    .prepare("SELECT player_id, meta_json FROM mp_players_legacy WHERE room_code = ?")
    .bind(code)
    .all();
  const statements = [
    db.prepare("UPDATE mp_rooms_legacy SET status = 'playing', question_index = 0, updated_at = ? WHERE room_code = ?").bind(now, code),
    db.prepare("UPDATE mp_players_legacy SET score = 0, streak = 0, hp = 100, round_status = 'hunting', updated_at = ? WHERE room_code = ?").bind(now, code)
  ];
  for (const row of existingPlayers || []) {
    const prev = parseLegacyMetaJson(row.meta_json);
    const resetMeta = {};
    if (typeof prev.avatarId === "string") resetMeta.avatarId = prev.avatarId;
    if (typeof prev.exhibitId === "string") resetMeta.exhibitId = prev.exhibitId;
    if (Object.keys(prev).length > 0) {
      resetMeta.goofyParts = [];
      resetMeta.mountedCount = 0;
      resetMeta.vipDonors = 0;
      resetMeta.lastOutcome = null;
      resetMeta.lastGoofyPart = null;
      statements.push(
        db
          .prepare("UPDATE mp_players_legacy SET meta_json = ? WHERE room_code = ? AND player_id = ?")
          .bind(sanitizeLegacyMetaJson(resetMeta), code, row.player_id)
      );
    }
  }
  await db.batch(statements);
  return { status: 200, body: { ok: true, room: await loadLegacyRoomState(db, code) } };
}

export async function mpGetState(db, roomCode = "") {
  await ensureMpTables(db);
  const code = String(roomCode).trim().toUpperCase();
  const full = await loadLegacyRoomState(db, code);
  if (!full) return { status: 404, body: { ok: false, error: "Room not found." } };
  return { status: 200, body: { ok: true, room: full } };
}

export async function mpAction(db, user, body = {}) {
  await ensureMpTables(db);
  const code = String(body.roomCode || "").trim().toUpperCase();
  const room = await db.prepare("SELECT host_id, question_index FROM mp_rooms_legacy WHERE room_code = ?").bind(code).first();
  if (!room) return { status: 404, body: { ok: false, error: "Room not found." } };
  const now = Date.now();
  if (body.advanceQuestion) {
    if (room.host_id !== user.login_id) return { status: 403, body: { ok: false, error: "Only host can advance the room." } };
    const nextIdx = room.question_index + 1;
    const total = Math.max(1, Math.min(50, Number(body.totalQuestions) || 13));
    if (nextIdx >= total) {
      await db.prepare("UPDATE mp_rooms_legacy SET status = 'finished', updated_at = ? WHERE room_code = ?").bind(now, code).run();
    } else {
      await db.batch([
        db.prepare("UPDATE mp_rooms_legacy SET question_index = ?, updated_at = ? WHERE room_code = ?").bind(nextIdx, now, code),
        db.prepare("UPDATE mp_players_legacy SET round_status = 'hunting', updated_at = ? WHERE room_code = ? AND round_status != 'mistrial'").bind(now, code)
      ]);
    }
  } else {
    const scoreDelta = clampInt(body.scoreDelta, 0, 1200, 0);
    const streak = clampInt(body.streak, 0, 50, 0);
    const hp = clampInt(body.hp === undefined ? 100 : body.hp, 0, 100, 100);
    const allowedStatuses = ["hunting", "unlocked", "solved", "mistrial", "missed", "mounted"];
    const roundStatus = allowedStatuses.includes(body.roundStatus) ? body.roundStatus : "hunting";
    const hasMeta = body.meta && typeof body.meta === "object" && !Array.isArray(body.meta);
    const playerStmt = hasMeta
      ? db
          .prepare("UPDATE mp_players_legacy SET score = score + ?, streak = ?, hp = ?, round_status = ?, meta_json = ?, updated_at = ? WHERE room_code = ? AND player_id = ?")
          .bind(scoreDelta, streak, hp, roundStatus, sanitizeLegacyMetaJson(body.meta), now, code, user.login_id)
      : db
          .prepare("UPDATE mp_players_legacy SET score = score + ?, streak = ?, hp = ?, round_status = ?, updated_at = ? WHERE room_code = ? AND player_id = ?")
          .bind(scoreDelta, streak, hp, roundStatus, now, code, user.login_id);
    await db.batch([
      playerStmt,
      db.prepare("UPDATE mp_rooms_legacy SET updated_at = ? WHERE room_code = ?").bind(now, code)
    ]);
  }
  return { status: 200, body: { ok: true, room: await loadLegacyRoomState(db, code) } };
}

/* =========================================================================
   MODE B: DECK & GAME VALIDATION HELPERS
   ========================================================================= */

export function extractScoredItemsFromSetRow(setRow) {
  if (!setRow) return [];
  const rawList = safeParseJson(setRow.items_json, []);
  if (!Array.isArray(rawList)) return [];
  return rawList
    .map((raw, idx) => sanitizeLiveItem(raw, idx))
    .filter((it) => it && SCORED_TYPE_SET.has(it.type));
}

function getGameTitle(track, gameId) {
  if (track === "arena") {
    return MP_ARENA_BY_ID[gameId]?.title || gameId;
  }
  return GAMES_BY_FOLDER[gameId]?.title || gameId;
}

function sanitizeClientDeckItem(item, itemIndex, pin, loginId) {
  const base = {
    item_index: itemIndex,
    id: item.id,
    type: item.type,
    prompt: item.prompt,
    image_url: item.image_url || "",
    time_limit: item.time_limit || 20
  };
  if (item.type === "quiz") {
    return {
      ...base,
      options: item.options || [],
      multi_select: Boolean(item.multi_select)
    };
  }
  if (item.type === "true_false") {
    return { ...base, options: ["True", "False"] };
  }
  if (item.type === "puzzle") {
    return {
      ...base,
      scrambled_items: deterministicShufflePuzzle(item.items || [], `${pin}:${loginId}:${itemIndex}`)
    };
  }
  if (item.type === "slider") {
    return { ...base, min: item.min, max: item.max, step: item.step, unit: item.unit || "" };
  }
  return base;
}

function summarizeAnswerText(item, rawAnswer, gradeRes) {
  if (!item || !gradeRes?.normalizedAnswer) return "";
  const na = gradeRes.normalizedAnswer;
  if (item.type === "quiz") {
    const opts = Array.isArray(item.options) ? item.options : [];
    const letters = "ABCDEF";
    const sel = Array.isArray(na.selected) ? na.selected : [];
    return sel.map((i) => `${letters[i] || i}: ${opts[i] ?? ""}`).join(", ").slice(0, 120);
  }
  if (item.type === "true_false") {
    return Number(na.index) === 1 ? "FALSE" : "TRUE";
  }
  if (item.type === "type_answer") {
    return String(na.text || "").slice(0, 60);
  }
  if (item.type === "puzzle") {
    return (Array.isArray(na.order) ? na.order : []).join(" -> ").slice(0, 120);
  }
  if (item.type === "slider") {
    return `${na.value}${item.unit ? " " + item.unit : ""}`;
  }
  if (item.type === "pin_answer") {
    return `(${Math.round(Number(na.x) * 100)}%, ${Math.round(Number(na.y) * 100)}%)`;
  }
  return String(rawAnswer?.text || "").slice(0, 80);
}

function buildInitialArenaState(gameId, playerCount = 2) {
  const scaled = Math.max(2, Math.min(50, Number(playerCount) || 2));
  if (gameId === "mp_boss_raid") {
    const maxHp = Math.max(1200, scaled * 550);
    return {
      wave: 1,
      boss_id: "elvarg",
      boss_name: "Elvarg the Green Dragon",
      boss_hp: maxHp,
      boss_max_hp: maxHp,
      bosses_slain: 0,
      recent_events: []
    };
  }
  if (gameId === "mp_grand_prix") {
    return {
      track_zone: "skyway",
      lap_distance: 1000,
      recent_events: []
    };
  }
  if (gameId === "mp_gold_rush") {
    return {
      cavern_jackpot: 500,
      recent_events: []
    };
  }
  if (gameId === "mp_territory") {
    // 5x5 tactical war-table hex map (25 tiles)
    const shrineIds = new Set([6, 12, 18]);
    const hqMap = { 0: "crimson", 4: "cobalt", 20: "gold", 24: "emerald" };
    const tiles = [];
    for (let i = 0; i < 25; i += 1) {
      const owner = hqMap[i] || "";
      const kind = owner ? "hq" : shrineIds.has(i) ? "shrine" : "plain";
      tiles.push({ id: i, owner, kind, shield: owner ? 2 : 0 });
    }
    return {
      tiles,
      team_scores: { crimson: 1, cobalt: 1, gold: 1, emerald: 1 },
      recent_events: []
    };
  }
  if (gameId === "mp_pet_arena") {
    const maxHp = Math.max(900, scaled * 420);
    return {
      wave: 1,
      rival_id: "tztok_jad",
      rival_name: "Volcanic Arena Titan",
      rival_hp: maxHp,
      rival_max_hp: maxHp,
      waves_cleared: 0,
      recent_events: []
    };
  }
  return { recent_events: [] };
}

function pushArenaEvent(arena, text, kind = "info", nowMs = Date.now()) {
  const list = Array.isArray(arena.recent_events) ? arena.recent_events.slice(0, 7) : [];
  list.unshift({ text: String(text || "").slice(0, 96), kind, ms: nowMs });
  arena.recent_events = list;
}

async function generateUniqueMpPin(db) {
  for (let attempt = 0; attempt < 20; attempt += 1) {
    let pin = "";
    for (let i = 0; i < 6; i += 1) {
      pin += PIN_CHARS[Math.floor(Math.random() * PIN_CHARS.length)];
    }
    const exists = await db.prepare("SELECT pin FROM mp_rooms WHERE pin = ?").bind(pin).first();
    if (!exists) return pin;
  }
  return `MP${String(Date.now()).slice(-4)}`;
}

/* =========================================================================
   TEACHER GATEKEEPER CONFIGS (/api/mp/config)
   ========================================================================= */

function formatConfigRow(row, setMeta = null) {
  const track = String(row.track || "arena");
  const gameId = String(row.game_id || "");
  return {
    id: Number(row.id),
    set_id: Number(row.set_id),
    deck_title: setMeta ? setMeta.title : String(row.title || "LIVE Deck"),
    scored_count: setMeta ? setMeta.scoredCount : undefined,
    track,
    game_id: gameId,
    game_title: getGameTitle(track, gameId),
    title: String(row.title || getGameTitle(track, gameId)),
    class_filter: normalizeClassFilter(row.class_filter),
    target_classes: parseClassFilterList(row.class_filter),
    win_mode: row.win_mode === "target" ? "target" : "timed",
    win_value: Number(row.win_value) || 300,
    max_players: clampInt(row.max_players, MP_MAX_PLAYERS_MIN, MP_MAX_PLAYERS_MAX, 30),
    allow_student_create: Number(row.allow_student_create) === 1,
    is_open: Number(row.is_open) === 1,
    opened_by: String(row.opened_by || ""),
    created_ms: Number(row.created_ms) || 0,
    updated_ms: Number(row.updated_ms) || 0
  };
}

export async function listMpConfigs(db, user) {
  await ensureMpTables(db);
  if (!isStaffUser(user)) {
    return { status: 403, body: { ok: false, error: "Teacher admin access required." } };
  }

  const [cfgRes, setRes, lockRes] = await Promise.all([
    db.prepare("SELECT * FROM mp_open_configs ORDER BY is_open DESC, updated_ms DESC, id DESC LIMIT 100").all(),
    db.prepare("SELECT id, title, items_json FROM live_question_sets ORDER BY created_ms DESC LIMIT 150").all(),
    db.prepare("SELECT game, locked FROM game_settings").all().catch(() => ({ results: [] }))
  ]);

  const setMetaMap = new Map();
  for (const s of setRes?.results || []) {
    const scored = extractScoredItemsFromSetRow(s);
    setMetaMap.set(Number(s.id), {
      id: Number(s.id),
      title: String(s.title || "Untitled Deck"),
      scoredCount: scored.length
    });
  }

  const lockedGames = new Set(
    (lockRes?.results || []).filter((r) => Number(r.locked) === 1).map((r) => String(r.game || ""))
  );
  const hubGames = GAMES_CATALOG.filter(
    (g) => g.folder && !g.externalUrl && !String(g.folder).startsWith("wordwall_") && g.folder !== "countdown"
  )
    .map((g) => ({
      id: g.folder,
      title: g.title,
      tag: g.tag,
      subject: g.subject,
      track: g.track,
      locked: lockedGames.has(g.folder)
    }))
    .sort((a, b) => Number(a.locked) - Number(b.locked));

  const configs = (cfgRes?.results || []).map((r) => formatConfigRow(r, setMetaMap.get(Number(r.set_id)) || null));
  return {
    status: 200,
    body: {
      ok: true,
      configs,
      arena_games: MP_ARENA_GAMES,
      hub_games: hubGames,
      sets: [...setMetaMap.values()]
    }
  };
}

export async function saveMpConfig(db, user, payload = {}, nowMs = Date.now()) {
  await ensureMpTables(db);
  if (!isStaffUser(user)) {
    return { status: 403, body: { ok: false, error: "Teacher admin access required." } };
  }

  const editId = Number(payload.id ?? payload.config_id ?? 0);
  const existing = Number.isInteger(editId) && editId > 0
    ? await db.prepare("SELECT * FROM mp_open_configs WHERE id = ?").bind(editId).first()
    : null;

  // Quick toggle path (e.g. toggling OPEN/CLOSED or allow_student_create on an existing config)
  if (existing && payload.set_id === undefined && payload.game_id === undefined) {
    const nextOpen = payload.is_open !== undefined ? (payload.is_open ? 1 : 0) : Number(existing.is_open);
    const nextAllowCreate = payload.allow_student_create !== undefined
      ? (payload.allow_student_create ? 1 : 0)
      : Number(existing.allow_student_create);
    const nextMax = payload.max_players !== undefined
      ? clampInt(payload.max_players, MP_MAX_PLAYERS_MIN, MP_MAX_PLAYERS_MAX, Number(existing.max_players) || 30)
      : Number(existing.max_players) || 30;
    const nextClassFilter = payload.class_filter !== undefined
      ? normalizeClassFilter(payload.class_filter)
      : existing.class_filter;

    await db
      .prepare(
        "UPDATE mp_open_configs SET is_open = ?, allow_student_create = ?, max_players = ?, class_filter = ?, updated_ms = ? WHERE id = ?"
      )
      .bind(nextOpen, nextAllowCreate, nextMax, nextClassFilter, nowMs, editId)
      .run();

    let closedPins = [];
    if (nextOpen === 0) {
      closedPins = await closeRoomsForConfig(db, editId, nowMs);
    }

    const updated = await db.prepare("SELECT * FROM mp_open_configs WHERE id = ?").bind(editId).first();
    return {
      status: 200,
      body: {
        ok: true,
        config: formatConfigRow(updated),
        closedPins
      }
    };
  }

  const setId = Number(payload.set_id ?? existing?.set_id ?? 0);
  if (!Number.isInteger(setId) || setId <= 0) {
    return { status: 400, body: { ok: false, error: "Please select a Saved LIVE Deck first." } };
  }
  const setRow = await db.prepare("SELECT * FROM live_question_sets WHERE id = ?").bind(setId).first();
  if (!setRow) {
    return { status: 404, body: { ok: false, error: "Selected LIVE Deck was not found." } };
  }
  const scoredItems = extractScoredItemsFromSetRow(setRow);
  if (scoredItems.length === 0) {
    return {
      status: 400,
      body: {
        ok: false,
        error: "Selected deck has no auto-gradable Test Knowledge items (Quiz, True/False, Type Answer, Puzzle, Slider, or Pin)."
      }
    };
  }

  const track = String(payload.track ?? existing?.track ?? "arena").trim().toLowerCase();
  if (track !== "arena" && track !== "hub_game") {
    return { status: 400, body: { ok: false, error: "Track must be 'arena' or 'hub_game'." } };
  }

  const gameId = String(payload.game_id ?? existing?.game_id ?? "").trim();
  if (track === "arena") {
    if (!MP_ARENA_BY_ID[gameId]) {
      return { status: 400, body: { ok: false, error: "Please choose one of the 5 Arena games." } };
    }
  } else {
    if (!GAMES_BY_FOLDER[gameId]) {
      return { status: 400, body: { ok: false, error: "Selected Hub Game was not found in the catalog." } };
    }
  }

  const classFilter = normalizeClassFilter(payload.class_filter ?? payload.classes ?? existing?.class_filter ?? "");
  const winMode = String(payload.win_mode ?? existing?.win_mode ?? "timed").trim().toLowerCase() === "target" ? "target" : "timed";
  const defaultWinVal = winMode === "target" ? 15 : 300;
  const winValue = winMode === "target"
    ? clampInt(payload.win_value ?? existing?.win_value, 5, 100, defaultWinVal)
    : clampInt(payload.win_value ?? existing?.win_value, 60, 900, defaultWinVal);
  const maxPlayers = clampInt(payload.max_players ?? existing?.max_players, MP_MAX_PLAYERS_MIN, MP_MAX_PLAYERS_MAX, 30);
  const allowStudentCreate = payload.allow_student_create === undefined
    ? (existing ? Number(existing.allow_student_create) : 1)
    : (payload.allow_student_create ? 1 : 0);
  const isOpen = payload.is_open === undefined
    ? (existing ? Number(existing.is_open) : 1)
    : (payload.is_open ? 1 : 0);

  const gameTitle = getGameTitle(track, gameId);
  const cleanTitle = stripEmojiChars(payload.title || "").slice(0, 100) || `${gameTitle} — ${setRow.title}`;

  if (existing) {
    await db
      .prepare(
        `UPDATE mp_open_configs
         SET set_id = ?, track = ?, game_id = ?, title = ?, class_filter = ?, win_mode = ?, win_value = ?, max_players = ?, allow_student_create = ?, is_open = ?, updated_ms = ?
         WHERE id = ?`
      )
      .bind(setId, track, gameId, cleanTitle, classFilter, winMode, winValue, maxPlayers, allowStudentCreate, isOpen, nowMs, editId)
      .run();
    let closedPins = [];
    if (isOpen === 0) closedPins = await closeRoomsForConfig(db, editId, nowMs);
    const updated = await db.prepare("SELECT * FROM mp_open_configs WHERE id = ?").bind(editId).first();
    return {
      status: 200,
      body: {
        ok: true,
        config: formatConfigRow(updated, { title: setRow.title, scoredCount: scoredItems.length }),
        closedPins
      }
    };
  }

  const ins = await db
    .prepare(
      `INSERT INTO mp_open_configs (set_id, track, game_id, title, class_filter, win_mode, win_value, max_players, allow_student_create, is_open, opened_by, created_ms, updated_ms)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    )
    .bind(setId, track, gameId, cleanTitle, classFilter, winMode, winValue, maxPlayers, allowStudentCreate, isOpen, user.login_id, nowMs, nowMs)
    .run();

  const newId = Number(ins?.meta?.last_row_id || 0);
  const created = await db.prepare("SELECT * FROM mp_open_configs WHERE id = ?").bind(newId).first();
  return {
    status: 200,
    body: {
      ok: true,
      config: formatConfigRow(created, { title: setRow.title, scoredCount: scoredItems.length }),
      closedPins: []
    }
  };
}

async function closeRoomsForConfig(db, configId, nowMs) {
  const { results } = await db
    .prepare("SELECT pin, status FROM mp_rooms WHERE config_id = ? AND status IN ('lobby', 'playing')")
    .bind(configId)
    .all();
  const closedPins = [];
  for (const r of results || []) {
    closedPins.push(r.pin);
    if (r.status === "playing") {
      await settleMpRoomRewards(db, r.pin, nowMs, { finalStatus: "closed" });
    } else {
      await db
        .prepare("UPDATE mp_rooms SET status = 'closed', ended_ms = ?, state_version = state_version + 1, updated_ms = ? WHERE pin = ?")
        .bind(nowMs, nowMs, r.pin)
        .run();
    }
  }
  return closedPins;
}

/* =========================================================================
   CLASS LOBBY, ROOM CREATION & JOINING
   ========================================================================= */

export async function listMpLobby(db, user, requestedClass = "", nowMs = Date.now()) {
  await ensureMpTables(db);
  const staff = isStaffUser(user);
  const userClass = String(user?.class || "").trim().toUpperCase();
  const reqClass = String(requestedClass || "").trim().toUpperCase();

  // Strict 4D isolation: students can NEVER query another class or 4D
  const effectiveClass = staff
    ? (LIVE_ADMIN_CLASSES.includes(reqClass) ? reqClass : "ALL")
    : userClass;

  if (!staff && (!effectiveClass || effectiveClass === "STAFF")) {
    return { status: 403, body: { ok: false, error: "Invalid student class." } };
  }

  const cutoff = nowMs - STALE_MP_ROOM_TTL_MS;
  const [cfgRes, roomRes, playerRes] = await Promise.all([
    db
      .prepare(
        `SELECT c.*, s.title AS set_title, s.items_json
         FROM mp_open_configs c
         LEFT JOIN live_question_sets s ON s.id = c.set_id
         WHERE c.is_open = 1
         ORDER BY c.updated_ms DESC, c.id DESC
         LIMIT 40`
      )
      .all(),
    db
      .prepare(
        `SELECT r.*, u.display_name AS host_name
         FROM mp_rooms r
         LEFT JOIN users u ON LOWER(u.login_id) = LOWER(r.host_login_id)
         WHERE r.status IN ('lobby', 'playing') AND r.created_ms >= ?
         ORDER BY r.created_ms DESC
         LIMIT 60`
      )
      .bind(cutoff)
      .all(),
    db
      .prepare("SELECT pin, COUNT(*) AS cnt FROM mp_players GROUP BY pin")
      .all()
  ]);

  const countByPin = new Map((playerRes?.results || []).map((p) => [String(p.pin), Number(p.cnt) || 0]));

  const visibleConfigs = (cfgRes?.results || [])
    .filter((c) => {
      if (staff && effectiveClass === "ALL") return true;
      return isConfigVisibleToClass(c.class_filter, effectiveClass);
    })
    .map((c) => {
      const scored = extractScoredItemsFromSetRow({ items_json: c.items_json });
      return formatConfigRow(c, { title: c.set_title || c.title, scoredCount: scored.length });
    });

  const visibleRooms = (roomRes?.results || [])
    .filter((r) => {
      if (staff) {
        if (effectiveClass === "ALL") return !isHiddenClass(r.class_name);
        return String(r.class_name || "").toUpperCase() === effectiveClass || doesRoomTargetClass(r.class_filter, effectiveClass);
      }
      return resolveRoomVisibleToStudent(r, effectiveClass);
    })
    .map((r) => ({
      pin: String(r.pin),
      config_id: Number(r.config_id),
      track: String(r.track),
      game_id: String(r.game_id),
      game_title: getGameTitle(r.track, r.game_id),
      title: String(r.title || getGameTitle(r.track, r.game_id)),
      class_name: String(r.class_name || ""),
      host_login_id: String(r.host_login_id || ""),
      host_name: String(r.host_name || r.host_login_id || "Host"),
      status: String(r.status),
      win_mode: String(r.win_mode || "timed"),
      win_value: Number(r.win_value) || 300,
      max_players: clampInt(r.max_players, MP_MAX_PLAYERS_MIN, MP_MAX_PLAYERS_MAX, 30),
      player_count: countByPin.get(String(r.pin)) || 0,
      created_ms: Number(r.created_ms) || 0
    }));

  return {
    status: 200,
    body: {
      ok: true,
      role: staff ? "admin" : "student",
      class_name: effectiveClass,
      configs: visibleConfigs,
      rooms: visibleRooms
    }
  };
}

export async function createMpRoom(db, user, payload = {}, nowMs = Date.now()) {
  await ensureMpTables(db);
  const staff = isStaffUser(user);

  // Strictly teacher-whitelisted: ignore any client-supplied game_id, set_id, track, max_players, or win_mode
  const configId = Number(payload.config_id ?? payload.configId ?? 0);
  if (!Number.isInteger(configId) || configId <= 0) {
    return { status: 400, body: { ok: false, error: "Please select a teacher-approved game configuration." } };
  }

  const config = await db.prepare("SELECT * FROM mp_open_configs WHERE id = ?").bind(configId).first();
  if (!config) {
    return { status: 404, body: { ok: false, error: "Game configuration not found." } };
  }
  if (Number(config.is_open) !== 1) {
    return { status: 403, body: { ok: false, error: "This multiplayer game has been closed by your teacher." } };
  }
  if (!staff && Number(config.allow_student_create) !== 1) {
    return { status: 403, body: { ok: false, error: "Your teacher has not enabled student room creation for this game." } };
  }

  const userClass = String(user?.class || "").trim().toUpperCase();
  if (!staff && !isConfigVisibleToClass(config.class_filter, userClass)) {
    return { status: 403, body: { ok: false, error: "This multiplayer game is not open for your class." } };
  }

  if (!staff) {
    const liveSnap = await getActiveLiveRoomSnapshot(db, userClass, nowMs);
    if (liveSnap?.active) {
      return { status: 409, body: { ok: false, live_active: true, error: "A whole-class LIVE session is active right now." } };
    }
  }

  const setRow = await db.prepare("SELECT * FROM live_question_sets WHERE id = ?").bind(config.set_id).first();
  const scoredItems = extractScoredItemsFromSetRow(setRow);
  if (scoredItems.length === 0) {
    return { status: 400, body: { ok: false, error: "Configured LIVE deck has no scorable items." } };
  }

  const reqClass = String(payload.class_name || "").trim().toUpperCase();
  const cfgClasses = parseClassFilterList(config.class_filter);
  const roomClass = staff
    ? (LIVE_ADMIN_CLASSES.includes(reqClass) ? reqClass : cfgClasses.includes("4D") ? "4D" : cfgClasses[0] || "4A")
    : userClass;

  const pin = await generateUniqueMpPin(db);
  const profile = await getUserProfile(db, user.login_id);
  const petId = String(profile?.equipped_pet || "");
  const vehicleId = String(profile?.equipped_vehicle || "");
  const displayName = String(user.display_name || user.full_name || user.login_id);
  const maxPlayers = clampInt(config.max_players, MP_MAX_PLAYERS_MIN, MP_MAX_PLAYERS_MAX, 30);
  const initialArena = buildInitialArenaState(config.game_id, 2);

  await db.batch([
    db
      .prepare(
        `INSERT INTO mp_rooms (
           pin, config_id, set_id, track, game_id, title, class_name, class_filter,
           host_login_id, status, win_mode, win_value, max_players, state_version,
           started_ms, ended_ms, arena_state_json, rewards_paid, created_ms, updated_ms
         ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'lobby', ?, ?, ?, 1, 0, 0, ?, 0, ?, ?)`
      )
      .bind(
        pin,
        config.id,
        config.set_id,
        config.track,
        config.game_id,
        config.title,
        roomClass,
        config.class_filter,
        user.login_id,
        config.win_mode,
        Number(config.win_value) || 300,
        maxPlayers,
        JSON.stringify(initialArena),
        nowMs,
        nowMs
      ),
    db
      .prepare(
        `INSERT INTO mp_players (
           pin, login_id, display_name, class_name, class_number, pet_id, vehicle_id, team_id,
           score, correct_count, answered_count, streak, best_streak, total_time_ms, avg_time_ms,
           progress_value, meta_json, coins_awarded, bonds_awarded, joined_ms, last_seen_ms
         ) VALUES (?, ?, ?, ?, ?, ?, ?, 'crimson', 0, 0, 0, 0, 0, 0, 0, 0, '{}', 0, 0, ?, ?)`
      )
      .bind(
        pin,
        user.login_id,
        displayName,
        roomClass,
        Number(user.class_number) || 0,
        petId,
        vehicleId,
        nowMs,
        nowMs
      )
  ]);

  const snap = await getSharedMpStateSnapshot(db, pin, nowMs);
  return {
    status: 200,
    body: {
      ok: true,
      pin,
      room: snap?.room || null,
      state: personalizeMpState(snap, user).body
    }
  };
}

export async function joinMpRoom(db, user, { pin: rawPin = "" } = {}, nowMs = Date.now()) {
  await ensureMpTables(db);
  const pin = String(rawPin || "").trim().toUpperCase();
  if (!/^[A-Z0-9]{6}$/.test(pin)) {
    return { status: 400, body: { ok: false, error: "Please enter a valid 6-character Room PIN." } };
  }

  const room = await db.prepare("SELECT * FROM mp_rooms WHERE pin = ?").bind(pin).first();
  if (!room) {
    return { status: 404, body: { ok: false, error: `Room "${pin}" was not found.` } };
  }

  const staff = isStaffUser(user);
  const userClass = String(user?.class || "").trim().toUpperCase();
  if (!staff && !resolveRoomVisibleToStudent(room, userClass)) {
    return { status: 403, body: { ok: false, wrongClass: true, error: `Room ${pin} is reserved for Class ${room.class_name}.` } };
  }

  if (room.status === "closed") {
    return { status: 403, body: { ok: false, closed: true, error: "This multiplayer room has been locked or closed by your teacher." } };
  }

  const config = await db.prepare("SELECT is_open FROM mp_open_configs WHERE id = ?").bind(room.config_id).first();
  if (config && Number(config.is_open) !== 1 && room.status !== "finished") {
    return { status: 403, body: { ok: false, closed: true, error: "Your teacher closed this multiplayer game." } };
  }

  if (!staff && room.status !== "finished") {
    const liveSnap = await getActiveLiveRoomSnapshot(db, userClass, nowMs);
    if (liveSnap?.active) {
      return { status: 409, body: { ok: false, live_active: true, error: "A whole-class LIVE session has started!" } };
    }
  }

  const existingPlayer = await db
    .prepare("SELECT * FROM mp_players WHERE pin = ? AND LOWER(login_id) = LOWER(?)")
    .bind(pin, user.login_id)
    .first();

  if (!existingPlayer && room.status !== "finished") {
    const { results: currentPlayers } = await db
      .prepare("SELECT login_id, team_id FROM mp_players WHERE pin = ?")
      .bind(pin)
      .all();
    const list = currentPlayers || [];
    const maxP = clampInt(room.max_players, MP_MAX_PLAYERS_MIN, MP_MAX_PLAYERS_MAX, 30);
    if (list.length >= maxP) {
      return { status: 403, body: { ok: false, full: true, error: `Room ${pin} is full (${maxP}/${maxP} players).` } };
    }

    // Balance 4 squads smoothly up to 50 players
    const squadCounts = { crimson: 0, cobalt: 0, gold: 0, emerald: 0 };
    for (const p of list) {
      if (squadCounts[p.team_id] !== undefined) squadCounts[p.team_id] += 1;
    }
    let assignedTeam = SQUAD_ORDER[0];
    let minCnt = Infinity;
    for (const sq of SQUAD_ORDER) {
      if (squadCounts[sq] < minCnt) {
        minCnt = squadCounts[sq];
        assignedTeam = sq;
      }
    }

    const profile = await getUserProfile(db, user.login_id);
    const petId = String(profile?.equipped_pet || "");
    const vehicleId = String(profile?.equipped_vehicle || "");
    const displayName = String(user.display_name || user.full_name || user.login_id);

    await db.batch([
      db
        .prepare(
          `INSERT INTO mp_players (
             pin, login_id, display_name, class_name, class_number, pet_id, vehicle_id, team_id,
             score, correct_count, answered_count, streak, best_streak, total_time_ms, avg_time_ms,
             progress_value, meta_json, coins_awarded, bonds_awarded, joined_ms, last_seen_ms
           ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 0, 0, 0, 0, 0, 0, 0, 0, '{}', 0, 0, ?, ?)`
        )
        .bind(
          pin,
          user.login_id,
          displayName,
          userClass || room.class_name,
          Number(user.class_number) || 0,
          petId,
          vehicleId,
          assignedTeam,
          nowMs,
          nowMs
        ),
      db
        .prepare("UPDATE mp_rooms SET state_version = state_version + 1, updated_ms = ? WHERE pin = ?")
        .bind(nowMs, pin)
    ]);
  } else if (existingPlayer) {
    await db
      .prepare("UPDATE mp_players SET last_seen_ms = ? WHERE pin = ? AND login_id = ?")
      .bind(nowMs, pin, existingPlayer.login_id)
      .run();
  }

  const setRow = await db.prepare("SELECT * FROM live_question_sets WHERE id = ?").bind(room.set_id).first();
  const scoredItems = extractScoredItemsFromSetRow(setRow);
  const clientItems = scoredItems.map((it, idx) => sanitizeClientDeckItem(it, idx, pin, user.login_id));
  const questionOrder = buildDeterministicOrder(clientItems.length, `${pin}:${user.login_id}`);

  const snap = await getSharedMpStateSnapshot(db, pin, nowMs);
  const personalized = personalizeMpState(snap, user).body;

  return {
    status: 200,
    body: {
      ok: true,
      pin,
      deck: {
        set_id: Number(room.set_id),
        title: String(setRow?.title || room.title || "LIVE Deck"),
        items: clientItems,
        question_order: questionOrder
      },
      state: personalized
    }
  };
}

export async function startMpRoom(db, user, { pin: rawPin = "" } = {}, nowMs = Date.now()) {
  await ensureMpTables(db);
  const pin = String(rawPin || "").trim().toUpperCase();
  const room = await db.prepare("SELECT * FROM mp_rooms WHERE pin = ?").bind(pin).first();
  if (!room) {
    return { status: 404, body: { ok: false, error: "Room not found." } };
  }

  const staff = isStaffUser(user);
  const isHost = String(room.host_login_id || "").toLowerCase() === String(user.login_id || "").toLowerCase();
  if (!isHost && !staff) {
    return { status: 403, body: { ok: false, error: "Only the room host can start the match." } };
  }
  if (room.status !== "lobby") {
    return { status: 400, body: { ok: false, error: "Match has already started or ended." } };
  }

  const { results: players } = await db.prepare("SELECT login_id FROM mp_players WHERE pin = ?").bind(pin).all();
  const playerCount = (players || []).length;
  if (playerCount < MP_MIN_PLAYERS && !staff) {
    return {
      status: 400,
      body: { ok: false, error: `Waiting for classmates! At least ${MP_MIN_PLAYERS} players must join before starting.` }
    };
  }

  const scaledArena = buildInitialArenaState(room.game_id, playerCount);

  await db
    .prepare(
      "UPDATE mp_rooms SET status = 'playing', started_ms = ?, arena_state_json = ?, state_version = state_version + 1, updated_ms = ? WHERE pin = ?"
    )
    .bind(nowMs, JSON.stringify(scaledArena), nowMs, pin)
    .run();

  const snap = await getSharedMpStateSnapshot(db, pin, nowMs);
  return { status: 200, body: { ok: true, pin, state: personalizeMpState(snap, user).body } };
}

/* =========================================================================
   QUESTION-FIRST PROGRESS, PHASE 2 ACTIONS & IDEMPOTENT REWARD SETTLEMENT
   ========================================================================= */

function applyPhase2ArenaAction(room, player, playerMeta, playersList, payload, nowMs) {
  const arena = safeParseJson(room.arena_state_json, buildInitialArenaState(room.game_id, playersList.length));
  const gameId = String(room.game_id || "");
  const track = String(room.track || "arena");
  let scoreDelta = 0;
  let progressDelta = 0;
  let stealVictimUpdate = null;
  let summary = "";
  const extra = {};

  if (track === "hub_game") {
    const bonus = clampInt(payload.bonus_points ?? payload.score_delta, 40, 140, 80);
    scoreDelta = bonus;
    progressDelta = 1;
    summary = `${player.display_name} scored +${bonus} in Arcade Play!`;
    pushArenaEvent(arena, summary, "arcade", nowMs);
  } else if (gameId === "mp_boss_raid") {
    const quality = Math.max(0, Math.min(1, Number(payload.timing_quality ?? 0.6)));
    const weaponId = String(payload.weapon_id || "rune_scim");
    const isCrit = quality >= 0.82;
    const baseDmg = 135 + Math.round(quality * 165) + Math.min(player.streak, 10) * 14;
    const damage = isCrit ? Math.round(baseDmg * 1.35) : baseDmg;

    arena.boss_hp = Math.max(0, (Number(arena.boss_hp) || 0) - damage);
    scoreDelta = Math.round(damage * 0.6);
    progressDelta = damage;
    extra.damage = damage;
    extra.is_crit = isCrit;
    extra.weapon_id = weaponId;

    if (arena.boss_hp <= 0) {
      const nextWave = (Number(arena.wave) || 1) + 1;
      arena.wave = nextWave;
      arena.bosses_slain = (Number(arena.bosses_slain) || 0) + 1;
      const bossPool = [
        { id: "elvarg", name: "Elvarg the Green Dragon" },
        { id: "tztok_jad", name: "TzTok-Jad" },
        { id: "kbd", name: "King Black Dragon" },
        { id: "graardor", name: "General Graardor" }
      ];
      const nextBoss = bossPool[(nextWave - 1) % bossPool.length];
      arena.boss_id = nextBoss.id;
      arena.boss_name = nextBoss.name;
      arena.boss_max_hp = Math.round((Number(arena.boss_max_hp) || 1500) * 1.15);
      arena.boss_hp = arena.boss_max_hp;
      scoreDelta += 180;
      extra.boss_slain = true;
      summary = `${player.display_name} landed the finishing ${damage} hit! ${nextBoss.name} appears!`;
      pushArenaEvent(arena, summary, "boss_slain", nowMs);
    } else {
      summary = `${player.display_name} struck for ${damage}${isCrit ? " CRIT!" : "!"}`;
      pushArenaEvent(arena, summary, isCrit ? "crit" : "hit", nowMs);
    }
  } else if (gameId === "mp_grand_prix") {
    const padsHit = clampInt(payload.pads_hit, 0, 5, 1);
    const nitroUsed = Boolean(payload.nitro_used);
    const cleanRun = payload.clean_run !== false;
    const distGain = 55 + padsHit * 22 + (nitroUsed ? 35 : 0) + (cleanRun ? 15 : 0);
    scoreDelta = 60 + padsHit * 25 + (nitroUsed ? 40 : 0);
    progressDelta = distGain;
    extra.distance_gained = distGain;
    extra.pads_hit = padsHit;
    summary = `${player.display_name} surged +${distGain}m${nitroUsed ? " with NITRO!" : "!"}`;
    pushArenaEvent(arena, summary, nitroUsed ? "nitro" : "race", nowMs);
  } else if (gameId === "mp_gold_rush") {
    const chestIdx = clampInt(payload.chest_index, 0, 2, 0);
    // Fair random-seeded roll per action
    const roll = ((hashSeed(`${room.pin}:${player.login_id}:${nowMs}:${chestIdx}`) % 100) + 100) % 100;
    extra.chest_index = chestIdx;

    if (roll < 44) {
      const gold = 130 + (roll % 5) * 30;
      scoreDelta = gold;
      progressDelta = gold;
      extra.reward_kind = "gold_shower";
      summary = `${player.display_name} cracked Chest #${chestIdx + 1} for +${gold} Gold!`;
    } else if (roll < 64) {
      playerMeta.multiplier = 2;
      scoreDelta = 90;
      progressDelta = 90;
      extra.reward_kind = "multiplier_2x";
      summary = `${player.display_name} found a 2x Multiplier Gem (+90 Gold)!`;
    } else if (roll < 74) {
      playerMeta.multiplier = 3;
      scoreDelta = 120;
      progressDelta = 120;
      extra.reward_kind = "multiplier_3x";
      summary = `${player.display_name} struck a 3x Crystal Jackpot (+120 Gold)!`;
    } else if (roll < 87) {
      playerMeta.ward = 1;
      scoreDelta = 95;
      progressDelta = 95;
      extra.reward_kind = "aegis_ward";
      summary = `${player.display_name} equipped an Aegis Minecart Ward!`;
    } else {
      // Minecart Steal 15% from top rival (excluding self)
      const rivals = playersList
        .filter((p) => String(p.login_id).toLowerCase() !== String(player.login_id).toLowerCase() && (Number(p.score) || 0) >= 80)
        .sort((a, b) => Number(b.score) - Number(a.score));
      const victim = rivals[0] || null;
      if (victim) {
        const victimMeta = safeParseJson(victim.meta_json, {});
        if (Number(victimMeta.ward) === 1) {
          victimMeta.ward = 0;
          stealVictimUpdate = { login_id: victim.login_id, scoreDelta: 0, meta_json: JSON.stringify(victimMeta) };
          scoreDelta = 100;
          progressDelta = 100;
          extra.reward_kind = "steal_blocked";
          extra.target_name = victim.display_name;
          summary = `${player.display_name} tried to raid ${victim.display_name}, blocked by Ward!`;
        } else {
          const stolen = clampInt(Math.round((Number(victim.score) || 0) * 0.15), 35, 320, 45);
          stealVictimUpdate = { login_id: victim.login_id, scoreDelta: -stolen, meta_json: null };
          scoreDelta = stolen + 40;
          progressDelta = stolen + 40;
          extra.reward_kind = "minecart_steal";
          extra.stolen = stolen;
          extra.target_name = victim.display_name;
          summary = `${player.display_name} raided ${stolen} Gold (15%) from ${victim.display_name}!`;
        }
      } else {
        scoreDelta = 175;
        progressDelta = 175;
        extra.reward_kind = "gold_shower";
        summary = `${player.display_name} unearthed a Crystal Vein (+175 Gold)!`;
      }
    }
    pushArenaEvent(arena, summary, extra.reward_kind, nowMs);
  } else if (gameId === "mp_territory") {
    const tileId = clampInt(payload.tile_id, 0, 24, 12);
    const reqAction = String(payload.action_type || "capture");
    const teamId = SQUAD_ORDER.includes(player.team_id) ? player.team_id : "crimson";
    const tiles = Array.isArray(arena.tiles) ? arena.tiles : buildInitialArenaState("mp_territory").tiles;
    const tile = tiles[tileId] || tiles[0];

    if (tile.owner === teamId) {
      tile.shield = Math.min(3, (Number(tile.shield) || 1) + 1);
      if (tile.kind === "plain" && reqAction === "watchtower") {
        tile.kind = "watchtower";
      }
      scoreDelta = 95;
      progressDelta = 1;
      extra.action = "fortify";
      summary = `${player.display_name} fortified a ${teamId.toUpperCase()} watchtower!`;
    } else if (Number(tile.shield) > 1) {
      tile.shield = Number(tile.shield) - 1;
      scoreDelta = 85;
      progressDelta = 1;
      extra.action = "siege";
      summary = `${player.display_name} cracked enemy defenses on Tile #${tileId + 1}!`;
    } else {
      tile.owner = teamId;
      tile.shield = 1;
      const isShrine = tile.kind === "shrine";
      scoreDelta = isShrine ? 165 : 110;
      progressDelta = isShrine ? 2 : 1;
      extra.action = isShrine ? "shrine" : "capture";
      summary = `${player.display_name} claimed ${isShrine ? "a Coin Shrine" : `Tile #${tileId + 1}`} for ${teamId.toUpperCase()}!`;
    }

    const counts = { crimson: 0, cobalt: 0, gold: 0, emerald: 0 };
    for (const t of tiles) {
      if (counts[t.owner] !== undefined) counts[t.owner] += t.kind === "shrine" ? 2 : 1;
    }
    arena.tiles = tiles;
    arena.team_scores = counts;
    extra.tile_id = tileId;
    extra.team_id = teamId;
    pushArenaEvent(arena, summary, "territory", nowMs);
  } else if (gameId === "mp_pet_arena") {
    const moveId = String(payload.move_id || "quick_strike");
    let dmg = 140;
    if (moveId === "aegis_guard") {
      dmg = 115;
      playerMeta.ward = 1;
      scoreDelta = 110;
    } else if (moveId === "elemental_ult") {
      dmg = 240 + Math.min(player.streak, 8) * 22;
      scoreDelta = 155;
    } else {
      const crit = (hashSeed(`${room.pin}:${nowMs}`) % 10) >= 6;
      dmg = crit ? 225 : 155;
      scoreDelta = crit ? 145 : 115;
      extra.is_crit = crit;
    }
    arena.rival_hp = Math.max(0, (Number(arena.rival_hp) || 0) - dmg);
    progressDelta = dmg;
    extra.damage = dmg;
    extra.move_id = moveId;

    if (arena.rival_hp <= 0) {
      arena.wave = (Number(arena.wave) || 1) + 1;
      arena.waves_cleared = (Number(arena.waves_cleared) || 0) + 1;
      arena.rival_max_hp = Math.round((Number(arena.rival_max_hp) || 1000) * 1.12);
      arena.rival_hp = arena.rival_max_hp;
      scoreDelta += 140;
      extra.wave_cleared = true;
      summary = `${player.display_name}'s companion defeated Wave ${arena.wave - 1} (${dmg} DMG)!`;
    } else {
      summary = `${player.display_name} used ${moveId.replace("_", " ").toUpperCase()} (${dmg} DMG)!`;
    }
    pushArenaEvent(arena, summary, "pet", nowMs);
  }

  return { arena, scoreDelta, progressDelta, stealVictimUpdate, summary, extra };
}

export async function submitMpProgress(db, user, payload = {}, nowMs = Date.now()) {
  await ensureMpTables(db);
  const pin = String(payload.pin || "").trim().toUpperCase();
  if (!pin) return { status: 400, body: { ok: false, error: "Missing Room PIN." } };

  const room = await db.prepare("SELECT * FROM mp_rooms WHERE pin = ?").bind(pin).first();
  if (!room) return { status: 404, body: { ok: false, error: "Room not found." } };
  if (room.status === "closed") {
    return { status: 403, body: { ok: false, closed: true, error: "Room has been closed by teacher." } };
  }

  // Check Timed Sprint expiry automatically
  if (room.status === "playing" && room.win_mode === "timed" && Number(room.started_ms) > 0) {
    const endMs = Number(room.started_ms) + Number(room.win_value || 300) * 1000;
    if (nowMs >= endMs) {
      const settled = await settleMpRoomRewards(db, pin, nowMs);
      const snap = await getSharedMpStateSnapshot(db, pin, nowMs);
      return {
        status: 200,
        body: {
          ok: true,
          finished: true,
          bondClasses: settled.bondClasses || [],
          state: personalizeMpState(snap, user).body
        }
      };
    }
  }

  if (room.status !== "playing") {
    return { status: 400, body: { ok: false, finished: room.status === "finished", error: "Match is not active." } };
  }

  const player = await db
    .prepare("SELECT * FROM mp_players WHERE pin = ? AND LOWER(login_id) = LOWER(?)")
    .bind(pin, user.login_id)
    .first();
  if (!player) {
    return { status: 403, body: { ok: false, error: "Join the room first." } };
  }

  const playerMeta = safeParseJson(player.meta_json, {});
  const phase = String(payload.phase || (payload.action_token ? "action" : "answer")).toLowerCase();

  // PHASE 2: Earned Action Window redemption
  if (phase === "action") {
    const token = String(payload.action_token || "");
    if (!token || token !== String(playerMeta.action_token || "")) {
      return { status: 403, body: { ok: false, error: "Answer a question correctly first to unlock an action!" } };
    }
    playerMeta.action_token = "";
    playerMeta.action_expires_ms = 0;

    const { results: allPlayers } = await db.prepare("SELECT * FROM mp_players WHERE pin = ?").bind(pin).all();
    const res = applyPhase2ArenaAction(room, player, playerMeta, allPlayers || [], payload, nowMs);

    const stmts = [
      db
        .prepare("UPDATE mp_rooms SET arena_state_json = ?, state_version = state_version + 1, updated_ms = ? WHERE pin = ?")
        .bind(JSON.stringify(res.arena), nowMs, pin),
      db
        .prepare(
          "UPDATE mp_players SET score = MAX(0, score + ?), progress_value = progress_value + ?, meta_json = ?, last_seen_ms = ? WHERE pin = ? AND login_id = ?"
        )
        .bind(res.scoreDelta, res.progressDelta, JSON.stringify(playerMeta), nowMs, pin, player.login_id)
    ];

    if (res.stealVictimUpdate) {
      if (res.stealVictimUpdate.meta_json !== null) {
        stmts.push(
          db
            .prepare("UPDATE mp_players SET meta_json = ? WHERE pin = ? AND login_id = ?")
            .bind(res.stealVictimUpdate.meta_json, pin, res.stealVictimUpdate.login_id)
        );
      }
      if (res.stealVictimUpdate.scoreDelta !== 0) {
        stmts.push(
          db
            .prepare("UPDATE mp_players SET score = MAX(0, score + ?) WHERE pin = ? AND login_id = ?")
            .bind(res.stealVictimUpdate.scoreDelta, pin, res.stealVictimUpdate.login_id)
        );
      }
    }

    await db.batch(stmts);
    const snap = await getSharedMpStateSnapshot(db, pin, nowMs);
    return {
      status: 200,
      body: {
        ok: true,
        phase: "action",
        action_result: {
          score_delta: res.scoreDelta,
          progress_delta: res.progressDelta,
          summary: res.summary,
          ...res.extra
        },
        state: personalizeMpState(snap, user).body
      }
    };
  }

  // PHASE 1: Calm Question-Answering Gate
  const responseMs = clampInt(payload.response_ms ?? payload.responseMs, 0, 300000, 3000);
  if (responseMs < MP_ANTI_SPAM_MS) {
    return {
      status: 200,
      body: {
        ok: true,
        anti_spam: true,
        retry_after_ms: MP_ANTI_SPAM_MS,
        message: "Read carefully!"
      }
    };
  }

  const setRow = await db.prepare("SELECT * FROM live_question_sets WHERE id = ?").bind(room.set_id).first();
  const scoredItems = extractScoredItemsFromSetRow(setRow);
  const itemIndex = Number(payload.item_index);
  const item = Number.isInteger(itemIndex) ? scoredItems[itemIndex] : null;
  if (!item) {
    return { status: 400, body: { ok: false, error: "Invalid deck question index." } };
  }

  const rawAnswer = payload.answer ?? payload;
  if (typeof rawAnswer?.text === "string" && rawAnswer.text.trim()) {
    const check = checkPadletContent(rawAnswer.text, { maxLen: 40 });
    if (!check.ok) {
      return { status: 400, body: { ok: false, error: PENALTY_ERROR_MESSAGE } };
    }
  }

  const gradeRes = gradeScoredLiveItem(item, rawAnswer);
  if (!gradeRes.valid) {
    return { status: 400, body: { ok: false, error: gradeRes.error || "Invalid answer." } };
  }

  const isCorrect = Boolean(gradeRes.isCorrect);
  const mult = isCorrect ? Math.max(1, Math.min(3, Number(playerMeta.multiplier) || 1)) : 1;
  if (isCorrect && Number(playerMeta.multiplier) > 1) {
    playerMeta.multiplier = 1;
  }

  const nextStreak = isCorrect ? (Number(player.streak) || 0) + 1 : 0;
  const nextBestStreak = Math.max(Number(player.best_streak) || 0, nextStreak);
  const nextCorrect = (Number(player.correct_count) || 0) + (isCorrect ? 1 : 0);
  const nextAnswered = (Number(player.answered_count) || 0) + 1;
  const nextTotalTime = (Number(player.total_time_ms) || 0) + responseMs;
  const nextAvgTime = Math.round(nextTotalTime / nextAnswered);

  let pointsAwarded = 0;
  let actionToken = null;
  if (isCorrect) {
    const rawPts = Math.round((100 + Math.min(nextStreak, 10) * 15) * (0.75 + 0.25 * (gradeRes.precisionFactor || 1)));
    pointsAwarded = rawPts * mult;
    actionToken = `act_${nowMs}_${Math.random().toString(36).slice(2, 10)}`;
    playerMeta.action_token = actionToken;
    playerMeta.action_expires_ms = nowMs + 15000;
  } else {
    playerMeta.action_token = "";
  }

  const answerText = summarizeAnswerText(item, rawAnswer, gradeRes);

  await db.batch([
    db
      .prepare(
        `INSERT INTO mp_answers (pin, config_id, set_id, item_index, item_id, login_id, class_name, answer_json, answer_text, is_correct, response_ms, points_awarded, answered_ms)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      )
      .bind(
        pin,
        room.config_id,
        room.set_id,
        itemIndex,
        String(item.id || `item_${itemIndex}`),
        player.login_id,
        player.class_name || room.class_name,
        JSON.stringify(gradeRes.normalizedAnswer || {}),
        answerText,
        isCorrect ? 1 : 0,
        responseMs,
        pointsAwarded,
        nowMs
      ),
    db
      .prepare(
        `UPDATE mp_players
         SET score = score + ?, correct_count = ?, answered_count = ?, streak = ?, best_streak = ?,
             total_time_ms = ?, avg_time_ms = ?, meta_json = ?, last_seen_ms = ?
         WHERE pin = ? AND login_id = ?`
      )
      .bind(
        pointsAwarded,
        nextCorrect,
        nextAnswered,
        nextStreak,
        nextBestStreak,
        nextTotalTime,
        nextAvgTime,
        JSON.stringify(playerMeta),
        nowMs,
        pin,
        player.login_id
      ),
    db
      .prepare("UPDATE mp_rooms SET state_version = state_version + 1, updated_ms = ? WHERE pin = ?")
      .bind(nowMs, pin)
  ]);

  let finished = false;
  let bondClasses = [];
  if (room.win_mode === "target" && nextCorrect >= (Number(room.win_value) || 15)) {
    const settled = await settleMpRoomRewards(db, pin, nowMs);
    finished = true;
    bondClasses = settled.bondClasses || [];
  }

  const snap = await getSharedMpStateSnapshot(db, pin, nowMs);
  return {
    status: 200,
    body: {
      ok: true,
      phase: "answer",
      is_correct: isCorrect,
      points_awarded: pointsAwarded,
      multiplier_used: mult,
      streak: nextStreak,
      best_streak: nextBestStreak,
      correct_display: formatCorrectAnswerDisplay(item),
      your_answer_display: answerText,
      action_token: actionToken,
      finished,
      bondClasses,
      state: personalizeMpState(snap, user).body
    }
  };
}

/* =========================================================================
   IDEMPOTENT REWARD SETTLEMENT (COINS + DEFEND! BONDS) & MODE A PREEMPTION
   ========================================================================= */

export async function settleMpRoomRewards(db, pin, nowMs = Date.now(), { finalStatus = "finished" } = {}) {
  await ensureMpTables(db);
  const room = await db.prepare("SELECT * FROM mp_rooms WHERE pin = ?").bind(pin).first();
  if (!room) return { newlyPaid: false, bondClasses: [] };

  const claim = await db
    .prepare(
      `UPDATE mp_rooms
       SET rewards_paid = 1,
           status = ?,
           ended_ms = CASE WHEN ended_ms > 0 THEN ended_ms ELSE ? END,
           state_version = state_version + 1,
           updated_ms = ?
       WHERE pin = ? AND COALESCE(rewards_paid, 0) = 0`
    )
    .bind(finalStatus, nowMs, nowMs, pin)
    .run();

  const newlyPaid = Boolean(claim?.meta?.changes > 0);
  const bondClasses = new Set();

  if (newlyPaid) {
    const { results: players } = await db
      .prepare(
        `SELECT p.*, u.role
         FROM mp_players p
         LEFT JOIN users u ON LOWER(u.login_id) = LOWER(p.login_id)
         WHERE p.pin = ?
         ORDER BY p.score DESC, p.correct_count DESC, p.avg_time_ms ASC, p.joined_ms ASC`
      )
      .bind(pin)
      .all();

    const list = players || [];
    for (let i = 0; i < list.length; i += 1) {
      const p = list[i];
      const answered = Number(p.answered_count) || 0;
      const correct = Number(p.correct_count) || 0;
      if (answered <= 0) continue;

      const acc = correct / Math.max(1, answered);
      // 2-30 performance base + 30/25/20 podium + 10 active participation
      const perfBase = clampInt(Math.round(2 + acc * 18 + Math.min(10, correct * 0.5)), 2, 30, 2);
      const podiumBonus = correct >= 1 ? (i === 0 ? 30 : i === 1 ? 25 : i === 2 ? 20 : 0) : 0;
      const participationBonus = 10;
      const totalReward = perfBase + podiumBonus + participationBonus;

      const runId = `mp-reward-${pin}-${String(p.login_id).toLowerCase()}`;
      const guard = await db
        .prepare(
          "INSERT OR IGNORE INTO score_logs (login_id, game, score, points_awarded, run_id) VALUES (?, ?, ?, ?, ?)"
        )
        .bind(p.login_id, `mp_${room.game_id}`, Number(p.score) || 0, totalReward, runId)
        .run();

      if (guard?.meta?.changes > 0) {
        await db.batch([
          db
            .prepare("UPDATE users SET points = COALESCE(points, 0) + ? WHERE LOWER(login_id) = LOWER(?)")
            .bind(totalReward, p.login_id),
          db
            .prepare("UPDATE mp_players SET coins_awarded = ?, bonds_awarded = ? WHERE pin = ? AND login_id = ?")
            .bind(totalReward, totalReward, pin, p.login_id)
        ]);

        try {
          const bondRes = await depositExactClassBonds(
            db,
            {
              login_id: p.login_id,
              display_name: p.display_name,
              class: p.class_name,
              class_number: p.class_number,
              role: String(p.role || "student")
            },
            {
              game: "mp_room",
              bondsAwarded: totalReward,
              label: `Multiplayer (${room.title || room.game_id})`
            },
            nowMs
          );
          if (bondRes?.bondClass) {
            bondClasses.add(bondRes.bondClass);
          }
        } catch {
          // Non-fatal if class warfare record is unavailable
        }

        // Skyline Greenhouse: variable Mode B seed drop for honest play (>= 50% accuracy)
        if (acc >= 0.5) {
          await safeRollSeedDrop(
            db,
            { login_id: p.login_id, display_name: p.display_name, class: p.class_name, class_number: p.class_number, role: String(p.role || "student") },
            { kind: "mp", topThree: i <= 2 && correct >= 1, sourceRef: `mp-${pin}-${String(p.login_id).toLowerCase()}` },
            { nowMs }
          );
        }
      }
    }
  }

  return { newlyPaid, bondClasses: [...bondClasses] };
}

export async function lockMpRoomsForLiveClasses(db, classFilter = "", nowMs = Date.now()) {
  await ensureMpTables(db);
  const { results } = await db
    .prepare("SELECT pin, class_name, class_filter, status FROM mp_rooms WHERE status IN ('lobby', 'playing')")
    .all();
  const closedPins = [];
  const bondClasses = new Set();

  for (const r of results || []) {
    // Never let non-4D Live rooms close 4D rooms unless 4D is explicitly targeted
    if (isHiddenClass(r.class_name) && !parseClassFilterList(classFilter).includes("4D")) {
      continue;
    }
    if (!doesRoomTargetClass(classFilter, r.class_name)) {
      continue;
    }
    closedPins.push(r.pin);
    if (r.status === "playing") {
      const settled = await settleMpRoomRewards(db, r.pin, nowMs, { finalStatus: "closed" });
      for (const bc of settled.bondClasses || []) bondClasses.add(bc);
    } else {
      await db
        .prepare("UPDATE mp_rooms SET status = 'closed', ended_ms = ?, state_version = state_version + 1, updated_ms = ? WHERE pin = ?")
        .bind(nowMs, nowMs, r.pin)
        .run();
    }
  }

  return { closedPins, bondClasses: [...bondClasses] };
}

/* =========================================================================
   EDGE-CACHEABLE SHARED ROOM STATE SNAPSHOT
   ========================================================================= */

export async function getSharedMpStateSnapshot(db, rawPin = "", nowMs = Date.now()) {
  await ensureMpTables(db);
  const pin = String(rawPin || "").trim().toUpperCase();
  if (!pin) return null;

  let room = await db.prepare("SELECT * FROM mp_rooms WHERE pin = ?").bind(pin).first();
  if (!room) return null;

  // Auto-finish Timed Sprint when clock expires
  if (room.status === "playing" && room.win_mode === "timed" && Number(room.started_ms) > 0) {
    const endMs = Number(room.started_ms) + Number(room.win_value || 300) * 1000;
    if (nowMs >= endMs) {
      await settleMpRoomRewards(db, pin, nowMs);
      room = await db.prepare("SELECT * FROM mp_rooms WHERE pin = ?").bind(pin).first();
    }
  }

  const { results: players } = await db
    .prepare(
      `SELECT login_id, display_name, class_name, class_number, pet_id, vehicle_id, team_id,
              score, correct_count, answered_count, streak, best_streak, avg_time_ms,
              progress_value, coins_awarded, bonds_awarded, meta_json, joined_ms
       FROM mp_players
       WHERE pin = ?
       ORDER BY score DESC, correct_count DESC, avg_time_ms ASC, joined_ms ASC`
    )
    .bind(pin)
    .all();

  const arena = safeParseJson(room.arena_state_json, buildInitialArenaState(room.game_id, (players || []).length));
  const seedDropsByLogin = new Map();
  if (Number(room.rewards_paid) === 1) {
    try {
      const { results: drops } = await db
        .prepare("SELECT source_ref, tier FROM greenhouse_drop_rolls WHERE source_ref LIKE ? AND hit = 1")
        .bind(`mp-${pin}-%`)
        .all();
      for (const d of drops || []) {
        const lid = String(d.source_ref).slice(`mp-${pin}-`.length);
        if (SEED_PACKETS[d.tier]) seedDropsByLogin.set(lid, { tier: d.tier, label: SEED_PACKETS[d.tier].label });
      }
    } catch {
      // Greenhouse tables not created yet
    }
  }
  const timeRemainingSec = room.status === "playing" && room.win_mode === "timed" && Number(room.started_ms) > 0
    ? Math.max(0, Math.ceil((Number(room.started_ms) + Number(room.win_value || 300) * 1000 - nowMs) / 1000))
    : Number(room.win_value || 300);

  return {
    ok: true,
    room: {
      pin: String(room.pin),
      config_id: Number(room.config_id),
      set_id: Number(room.set_id),
      track: String(room.track),
      game_id: String(room.game_id),
      game_title: getGameTitle(room.track, room.game_id),
      title: String(room.title || getGameTitle(room.track, room.game_id)),
      class_name: String(room.class_name || ""),
      class_filter: normalizeClassFilter(room.class_filter),
      host_login_id: String(room.host_login_id || ""),
      status: String(room.status),
      win_mode: String(room.win_mode || "timed"),
      win_value: Number(room.win_value) || 300,
      time_remaining_sec: timeRemainingSec,
      max_players: clampInt(room.max_players, MP_MAX_PLAYERS_MIN, MP_MAX_PLAYERS_MAX, 30),
      state_version: Number(room.state_version) || 1,
      started_ms: Number(room.started_ms) || 0,
      ended_ms: Number(room.ended_ms) || 0,
      rewards_paid: Number(room.rewards_paid) === 1
    },
    arena,
    players: (players || []).map((p, idx) => {
      const pMeta = safeParseJson(p.meta_json, {});
      return {
        rank: idx + 1,
        login_id: String(p.login_id),
        display_name: String(p.display_name || p.login_id),
        class_name: String(p.class_name || ""),
        class_number: Number(p.class_number) || 0,
        pet_id: String(p.pet_id || ""),
        vehicle_id: String(p.vehicle_id || ""),
        team_id: String(p.team_id || "crimson"),
        score: Number(p.score) || 0,
        correct_count: Number(p.correct_count) || 0,
        answered_count: Number(p.answered_count) || 0,
        streak: Number(p.streak) || 0,
        best_streak: Number(p.best_streak) || 0,
        avg_time_ms: Number(p.avg_time_ms) || 0,
        progress_value: Number(p.progress_value) || 0,
        has_ward: Number(pMeta.ward) === 1,
        multiplier: Number(pMeta.multiplier) || 1,
        coins_awarded: Number(p.coins_awarded) || 0,
        bonds_awarded: Number(p.bonds_awarded) || 0,
        seed_drop: seedDropsByLogin.get(String(p.login_id).toLowerCase()) || null
      };
    })
  };
}

export function personalizeMpState(snapshot, user) {
  if (!snapshot) {
    return { status: 404, body: { ok: false, error: "Room not found." } };
  }
  const staff = isStaffUser(user);
  const userClass = String(user?.class || "").trim().toUpperCase();
  if (!staff && !resolveRoomVisibleToStudent(snapshot.room, userClass)) {
    return { status: 403, body: { ok: false, error: "Access denied for this class room." } };
  }
  const meLogin = String(user?.login_id || "").toLowerCase();
  const me = (snapshot.players || []).find((p) => p.login_id.toLowerCase() === meLogin) || null;
  const isHost = String(snapshot.room.host_login_id || "").toLowerCase() === meLogin;

  return {
    status: 200,
    body: {
      ...snapshot,
      me,
      is_host: isHost
    }
  };
}
