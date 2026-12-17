// Class Playground - Cloudflare D1 Party/Invite/Reward Engine + Lean In-Memory Isolate Tick Sync
// Strictly isolated by class_name (3A-4C, plus hidden 4D strictly visible to ts1, ts2, and role === 'admin').
// Minimal coin economy (3 / 2 / 1 Coins, 3 rewarded matches/day) + 30% Skyline Greenhouse seed drop roll.
// Strictly ZERO emojis and ZERO SVG.

import {
  PG_ARENA_HALF,
  PG_COIN_REWARDS,
  PG_CROWN_DROP_IMMUNITY_MS,
  PG_CROWN_PICKUP_RADIUS,
  PG_DAILY_REWARD_CAP,
  PG_HIDE_PHASE_MS,
  PG_MAX_PLAYERS,
  PG_MIN_PLAYERS,
  PG_PULSE_COOLDOWN_MS,
  PG_PULSE_RADIUS,
  PG_PULSE_REVEAL_MS,
  PG_TAG_IMMUNITY_MS,
  PG_TAG_NETWORK_RADIUS,
  PG_TAG_RADIUS,
  PG_THAW_DURATION_MS,
  PG_THAW_RADIUS,
  PG_VERTICAL_TAG_LIMIT,
  PLAYGROUND_ALL_CLASSES,
  PLAYGROUND_ARENAS,
  PLAYGROUND_ARENA_BY_ID,
  PLAYGROUND_MODES,
  PLAYGROUND_MODE_BY_ID,
  PLAYGROUND_PUBLIC_CLASSES,
  formatPlaygroundLabel,
  pickResolvedArena,
  pickResolvedMode
} from "../public/playground/pg-modes.js";
import { safeRollSeedDrop } from "./greenhouse.js";

const LOBBY_PRESENCE_TTL_MS = 15_000;
const MATCH_RUNTIME_TTL_MS = 180_000;
const INVITE_TTL_MS = 90_000;
const CODE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

let _tablesReady = new WeakMap();
const lobbyPresenceByClass = new Map(); // className -> Map<loginLower, peer>
const activeMatches = new Map(); // partyId -> MatchRuntime

export function resetPlaygroundRuntimeForTests() {
  _tablesReady = new WeakMap();
  lobbyPresenceByClass.clear();
  activeMatches.clear();
}

function isAdminRole(user) {
  return String(user?.role || "").trim().toLowerCase() === "admin";
}

function isStaffRole(user) {
  const r = String(user?.role || "").trim().toLowerCase();
  const c = String(user?.class || "").trim().toLowerCase();
  return r === "admin" || r === "teacher" || c === "staff";
}

function canAccessHidden4D(user) {
  if (isAdminRole(user)) return true;
  const loginLower = String(user?.login_id || "").trim().toLowerCase();
  return loginLower === "ts1" || loginLower === "ts2";
}

function normalizeClassKey(raw) {
  const s = String(raw || "").trim();
  if (!s) return "";
  if (s.toLowerCase() === "staff") return "staff";
  const up = s.toUpperCase();
  return PLAYGROUND_ALL_CLASSES.includes(up) ? up : "";
}

/**
 * Strict class isolation:
 * - 3A-4C students stay strictly in their own class (never 4D or other classes).
 * - ts1 / ts2 stay strictly in hidden 4D.
 * - admin can inspect/switch to any class including 4D & staff; non-admin teachers see public classes + staff.
 */
export function resolvePlaygroundClass(user, requestedClass = "") {
  const req = normalizeClassKey(requestedClass);
  const loginLower = String(user?.login_id || "").trim().toLowerCase();
  if (isAdminRole(user)) {
    return req || "4A";
  }
  if (isStaffRole(user)) {
    if (req && req !== "4D") return req;
    return "staff";
  }
  if (loginLower === "ts1" || loginLower === "ts2") {
    return "4D";
  }
  const own = normalizeClassKey(user?.class);
  if (own === "4D") return "4A";
  return own && own !== "staff" ? own : "4A";
}

export function getAvailablePlaygroundClasses(user) {
  if (isAdminRole(user)) return PLAYGROUND_ALL_CLASSES.slice();
  if (isStaffRole(user)) return [...PLAYGROUND_PUBLIC_CLASSES, "staff"];
  return [resolvePlaygroundClass(user, "")];
}

function hkDateKey(nowMs = Date.now()) {
  return new Date(nowMs + 8 * 3600 * 1000).toISOString().slice(0, 10);
}

function clamp(v, lo, hi) {
  return v < lo ? lo : v > hi ? hi : v;
}

function distXZ(a, b) {
  const dx = (Number(a.x) || 0) - (Number(b.x) || 0);
  const dz = (Number(a.z) || 0) - (Number(b.z) || 0);
  return Math.hypot(dx, dz);
}

function sameFloor(a, b, maxVertical = PG_VERTICAL_TAG_LIMIT) {
  return Math.abs((Number(a?.y) || 0) - (Number(b?.y) || 0)) <= maxVertical;
}

function randomId(prefix = "pg") {
  const rand =
    typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
      ? crypto.randomUUID().slice(0, 8)
      : Math.random().toString(36).slice(2, 10);
  return `${prefix}_${Date.now().toString(36)}_${rand}`;
}

function generatePartyCode(rng = Math.random) {
  let code = "";
  for (let i = 0; i < 4; i += 1) {
    code += CODE_ALPHABET.charAt(Math.floor(rng() * CODE_ALPHABET.length) % CODE_ALPHABET.length);
  }
  return code;
}

function ok(body, status = 200) {
  return { status, body: { ok: true, ...body } };
}

function fail(status, error, extra = {}) {
  return { status, body: { ok: false, error, ...extra } };
}

/* ------------------------------------------------------------------------- */
/* D1 Schema                                                                 */
/* ------------------------------------------------------------------------- */

export async function ensurePlaygroundTables(db) {
  if (_tablesReady.get(db) === true) return;
  const [partyCols, memberCols, inviteCols] = await Promise.all([
    db.prepare("PRAGMA table_info(pg_parties)").all().catch(() => ({ results: [] })),
    db.prepare("PRAGMA table_info(pg_party_members)").all().catch(() => ({ results: [] })),
    db.prepare("PRAGMA table_info(pg_invites)").all().catch(() => ({ results: [] }))
  ]);
  const hasCols = (res, required) => {
    const list = res?.results || [];
    if (list.length === 0) return true;
    const set = new Set(list.map((c) => String(c.name || "").toLowerCase()));
    return required.every((col) => set.has(col));
  };
  if (
    !hasCols(partyCols, ["party_id", "code", "resolved_mode", "resolved_arena"]) ||
    !hasCols(memberCols, ["party_id", "ready", "label", "joined_ms"]) ||
    !hasCols(inviteCols, ["party_id", "from_label", "expires_ms"])
  ) {
    await db.batch([
      db.prepare("DROP TABLE IF EXISTS pg_invites"),
      db.prepare("DROP TABLE IF EXISTS pg_party_members"),
      db.prepare("DROP TABLE IF EXISTS pg_parties")
    ]);
  }
  await db.batch([
    db.prepare(`CREATE TABLE IF NOT EXISTS pg_parties (
      party_id TEXT PRIMARY KEY,
      code TEXT NOT NULL,
      class_name TEXT NOT NULL,
      host_login_id TEXT NOT NULL,
      mode TEXT NOT NULL,
      arena_id TEXT NOT NULL,
      resolved_mode TEXT NOT NULL,
      resolved_arena TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'lobby',
      max_players INTEGER NOT NULL DEFAULT 8,
      is_preview INTEGER NOT NULL DEFAULT 0,
      created_ms INTEGER NOT NULL,
      started_ms INTEGER NOT NULL DEFAULT 0,
      finished_ms INTEGER NOT NULL DEFAULT 0,
      summary_json TEXT
    )`),
    db.prepare("CREATE INDEX IF NOT EXISTS idx_pg_parties_class ON pg_parties (class_name, status, created_ms)"),
    db.prepare("CREATE INDEX IF NOT EXISTS idx_pg_parties_code ON pg_parties (code, status)"),
    db.prepare(`CREATE TABLE IF NOT EXISTS pg_party_members (
      party_id TEXT NOT NULL,
      login_id TEXT NOT NULL,
      display_name TEXT NOT NULL,
      class_number INTEGER,
      role TEXT NOT NULL DEFAULT 'student',
      class_name TEXT NOT NULL,
      label TEXT NOT NULL,
      ready INTEGER NOT NULL DEFAULT 1,
      joined_ms INTEGER NOT NULL,
      score INTEGER NOT NULL DEFAULT 0,
      placement INTEGER NOT NULL DEFAULT 0,
      coins_awarded INTEGER NOT NULL DEFAULT 0,
      seed_tier TEXT,
      PRIMARY KEY (party_id, login_id)
    )`),
    db.prepare(`CREATE TABLE IF NOT EXISTS pg_invites (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      party_id TEXT NOT NULL,
      class_name TEXT NOT NULL,
      from_login_id TEXT NOT NULL,
      from_label TEXT NOT NULL,
      to_login_id TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'pending',
      created_ms INTEGER NOT NULL,
      expires_ms INTEGER NOT NULL
    )`),
    db.prepare("CREATE INDEX IF NOT EXISTS idx_pg_invites_target ON pg_invites (to_login_id, status, expires_ms)"),
    db.prepare(`CREATE TABLE IF NOT EXISTS pg_daily_rewards (
      login_id TEXT NOT NULL,
      day_hk TEXT NOT NULL,
      rewarded_count INTEGER NOT NULL DEFAULT 0,
      updated_ms INTEGER NOT NULL,
      PRIMARY KEY (login_id, day_hk)
    )`),
    db.prepare(`CREATE TABLE IF NOT EXISTS pg_match_claims (
      claim_ref TEXT PRIMARY KEY,
      party_id TEXT NOT NULL,
      login_id TEXT NOT NULL,
      coins INTEGER NOT NULL DEFAULT 0,
      seed_tier TEXT,
      created_ms INTEGER NOT NULL
    )`)
  ]);
  _tablesReady.set(db, true);
}

/* ------------------------------------------------------------------------- */
/* In-memory lobby presence                                                  */
/* ------------------------------------------------------------------------- */

function prunePresence(classMap, nowMs) {
  for (const [k, v] of classMap) {
    if (nowMs - v.seenMs > LOBBY_PRESENCE_TTL_MS) {
      classMap.delete(k);
    }
  }
  while (classMap.size > 64) {
    const oldest = classMap.keys().next().value;
    if (oldest === undefined) break;
    classMap.delete(oldest);
  }
}

function touchPresence(className, user, coords = {}, nowMs = Date.now()) {
  const loginLower = String(user?.login_id || "").trim().toLowerCase();
  if (!loginLower || !className) return;
  let classMap = lobbyPresenceByClass.get(className);
  if (!classMap) {
    classMap = new Map();
    lobbyPresenceByClass.set(className, classMap);
  }
  prunePresence(classMap, nowMs);
  const prev = classMap.get(loginLower);
  const label = formatPlaygroundLabel(user.display_name || user.login_id, user.class_number, user.role, user.class);
  classMap.delete(loginLower);
  classMap.set(loginLower, {
    loginId: user.login_id,
    displayName: user.display_name || user.login_id,
    classNumber: Number(user.class_number) || 0,
    role: user.role || "student",
    className: String(user.class || className),
    label,
    x: clamp(Number.isFinite(Number(coords.x)) ? Number(coords.x) : (prev?.x ?? 0), -18, 18),
    y: clamp(Number.isFinite(Number(coords.y)) ? Number(coords.y) : (prev?.y ?? 0), -2, 6),
    z: clamp(Number.isFinite(Number(coords.z)) ? Number(coords.z) : (prev?.z ?? 6), -18, 18),
    yaw: Number.isFinite(Number(coords.yaw)) ? Number(coords.yaw) : (prev?.yaw ?? 0),
    speed: clamp(Number(coords.speed) || 0, 0, 10),
    crouching: Boolean(coords.crouching),
    seenMs: nowMs
  });
}

function listPresencePeers(className, nowMs = Date.now()) {
  const classMap = lobbyPresenceByClass.get(className);
  if (!classMap) return [];
  prunePresence(classMap, nowMs);
  return Array.from(classMap.values()).map((p) => ({ ...p }));
}

/* ------------------------------------------------------------------------- */
/* Party DB helpers                                                          */
/* ------------------------------------------------------------------------- */

async function hydratePartyObject(db, partyRow) {
  if (!partyRow) return null;
  const res = await db
    .prepare(
      "SELECT party_id, login_id, display_name, class_number, role, class_name, label, ready, joined_ms, score, placement, coins_awarded, seed_tier FROM pg_party_members WHERE party_id = ? ORDER BY joined_ms ASC"
    )
    .bind(partyRow.party_id)
    .all();
  const members = (res.results || []).map((m) => ({
    loginId: m.login_id,
    displayName: m.display_name,
    classNumber: m.class_number,
    role: m.role,
    className: m.class_name,
    label: m.label,
    ready: Boolean(Number(m.ready)),
    joinedMs: Number(m.joined_ms),
    score: Number(m.score) || 0,
    placement: Number(m.placement) || 0,
    coinsAwarded: Number(m.coins_awarded) || 0,
    seedTier: m.seed_tier || null,
    isHost: String(m.login_id).toLowerCase() === String(partyRow.host_login_id).toLowerCase()
  }));
  return {
    partyId: partyRow.party_id,
    code: partyRow.code,
    className: partyRow.class_name,
    hostLoginId: partyRow.host_login_id,
    mode: partyRow.mode,
    arenaId: partyRow.arena_id,
    resolvedMode: partyRow.resolved_mode,
    resolvedArena: partyRow.resolved_arena,
    status: partyRow.status,
    maxPlayers: Number(partyRow.max_players) || PG_MAX_PLAYERS,
    isPreview: Boolean(Number(partyRow.is_preview)),
    createdMs: Number(partyRow.created_ms),
    startedMs: Number(partyRow.started_ms) || 0,
    finishedMs: Number(partyRow.finished_ms) || 0,
    members
  };
}

async function getUserActivePartyRow(db, loginId) {
  return db
    .prepare(
      `SELECT p.* FROM pg_parties p
       JOIN pg_party_members m ON m.party_id = p.party_id
       WHERE LOWER(m.login_id) = LOWER(?) AND p.status IN ('lobby', 'playing')
       ORDER BY p.created_ms DESC LIMIT 1`
    )
    .bind(loginId)
    .first();
}

async function removeMemberFromOtherLobbyParties(db, loginId, keepPartyId = "") {
  const rows = await db
    .prepare(
      `SELECT p.party_id, p.host_login_id FROM pg_parties p
       JOIN pg_party_members m ON m.party_id = p.party_id
       WHERE LOWER(m.login_id) = LOWER(?) AND p.status = 'lobby'`
    )
    .bind(loginId)
    .all();
  for (const r of rows.results || []) {
    if (keepPartyId && r.party_id === keepPartyId) continue;
    await db
      .prepare("DELETE FROM pg_party_members WHERE party_id = ? AND LOWER(login_id) = LOWER(?)")
      .bind(r.party_id, loginId)
      .run();
    const rem = await db
      .prepare("SELECT login_id FROM pg_party_members WHERE party_id = ? ORDER BY joined_ms ASC")
      .bind(r.party_id)
      .all();
    const list = rem.results || [];
    if (list.length === 0) {
      await db.prepare("UPDATE pg_parties SET status = 'closed' WHERE party_id = ?").bind(r.party_id).run();
    } else if (String(r.host_login_id).toLowerCase() === String(loginId).toLowerCase()) {
      await db.prepare("UPDATE pg_parties SET host_login_id = ? WHERE party_id = ?").bind(list[0].login_id, r.party_id).run();
    }
  }
}

/* ------------------------------------------------------------------------- */
/* Lobby & Presence Handlers                                                 */
/* ------------------------------------------------------------------------- */

export async function getPlaygroundLobby(db, user, { className = "", nowMs = Date.now() } = {}) {
  await ensurePlaygroundTables(db);
  const resolvedClass = resolvePlaygroundClass(user, className);
  if (resolvedClass === "4D" && !canAccessHidden4D(user)) {
    return fail(403, "Class 4D playground is restricted.");
  }

  touchPresence(resolvedClass, user, {}, nowMs);
  const presencePeers = listPresencePeers(resolvedClass, nowMs);
  const presenceByLogin = new Map(presencePeers.map((p) => [p.loginId.toLowerCase(), p]));

  // Include active roster in the same class so hosts can always invite classmates
  let rosterRows = [];
  if (resolvedClass === "staff") {
    const res = await db
      .prepare("SELECT login_id, display_name, class_number, role, class FROM users WHERE LOWER(role) IN ('admin', 'teacher') OR LOWER(class) = 'staff' ORDER BY display_name ASC LIMIT 40")
      .all();
    rosterRows = res.results || [];
  } else {
    const res = await db
      .prepare("SELECT login_id, display_name, class_number, role, class FROM users WHERE UPPER(TRIM(COALESCE(class, ''))) = ? ORDER BY COALESCE(CAST(NULLIF(TRIM(CAST(class_number AS TEXT)), '') AS INTEGER), 999) ASC, display_name ASC LIMIT 48")
      .bind(resolvedClass)
      .all();
    rosterRows = res.results || [];
  }

  const classmates = rosterRows.map((r) => {
    const p = presenceByLogin.get(String(r.login_id).toLowerCase());
    return {
      loginId: r.login_id,
      displayName: r.display_name || r.login_id,
      classNumber: Number(r.class_number) || 0,
      role: r.role || "student",
      className: r.class || resolvedClass,
      label: formatPlaygroundLabel(r.display_name || r.login_id, r.class_number, r.role, r.class),
      onlineInLobby: Boolean(p)
    };
  });

  const openRes = await db
    .prepare(
      `SELECT p.*, (SELECT COUNT(*) FROM pg_party_members m WHERE m.party_id = p.party_id) AS member_count
       FROM pg_parties p
       WHERE p.class_name = ? AND p.status = 'lobby' AND p.is_preview = 0 AND p.created_ms > ?
       ORDER BY p.created_ms DESC LIMIT 12`
    )
    .bind(resolvedClass, nowMs - 3600_000)
    .all();

  const openParties = (openRes.results || []).map((p) => ({
    partyId: p.party_id,
    code: p.code,
    hostLoginId: p.host_login_id,
    mode: p.mode,
    arenaId: p.arena_id,
    maxPlayers: Number(p.max_players) || PG_MAX_PLAYERS,
    memberCount: Number(p.member_count) || 0
  }));

  const currentRow = await getUserActivePartyRow(db, user.login_id);
  let currentParty = null;
  if (currentRow) {
    if (currentRow.class_name === resolvedClass || isAdminRole(user)) {
      currentParty = await hydratePartyObject(db, currentRow);
      // Sync live match finish status if in-memory match already concluded
      if (currentParty && currentParty.status === "playing") {
        const rt = activeMatches.get(currentParty.partyId);
        if (rt && rt.status === "finished") {
          currentParty.status = "finished";
        }
      }
    }
  }

  const invRes = await db
    .prepare(
      `SELECT i.id, i.party_id, i.class_name, i.from_login_id, i.from_label, i.created_ms, i.expires_ms,
              p.code, p.mode, p.arena_id, p.status AS party_status
       FROM pg_invites i
       JOIN pg_parties p ON p.party_id = i.party_id
       WHERE LOWER(i.to_login_id) = LOWER(?) AND i.class_name = ? AND i.status = 'pending' AND i.expires_ms > ? AND p.status = 'lobby'
       ORDER BY i.created_ms DESC LIMIT 8`
    )
    .bind(user.login_id, resolvedClass, nowMs)
    .all();

  const invites = (invRes.results || []).map((i) => ({
    id: Number(i.id),
    partyId: i.party_id,
    code: i.code,
    mode: i.mode,
    arenaId: i.arena_id,
    fromLoginId: i.from_login_id,
    fromLabel: i.from_label,
    expiresMs: Number(i.expires_ms)
  }));

  const todayHk = hkDateKey(nowMs);
  const rewRow = await db
    .prepare("SELECT rewarded_count FROM pg_daily_rewards WHERE LOWER(login_id) = LOWER(?) AND day_hk = ?")
    .bind(user.login_id, todayHk)
    .first();

  return ok({
    className: resolvedClass,
    availableClasses: getAvailablePlaygroundClasses(user),
    canSoloPreview: isAdminRole(user),
    self: {
      loginId: user.login_id,
      displayName: user.display_name || user.login_id,
      classNumber: Number(user.class_number) || 0,
      role: user.role || "student",
      className: user.class || resolvedClass,
      label: formatPlaygroundLabel(user.display_name || user.login_id, user.class_number, user.role, user.class),
      points: Number(user.points) || 0
    },
    peers: presencePeers,
    classmates,
    openParties,
    currentParty,
    invites,
    dailyRewardedCount: Number(rewRow?.rewarded_count) || 0,
    dailyRewardCap: PG_DAILY_REWARD_CAP
  });
}

export async function pingPlaygroundLobby(db, user, body = {}, nowMs = Date.now()) {
  const resolvedClass = resolvePlaygroundClass(user, body.className || "");
  if (resolvedClass === "4D" && !canAccessHidden4D(user)) {
    return fail(403, "Class 4D playground is restricted.");
  }
  touchPresence(resolvedClass, user, body, nowMs);
  const selfLabel = formatPlaygroundLabel(user.display_name || user.login_id, user.class_number, user.role, user.class);
  return ok({
    className: resolvedClass,
    self: {
      loginId: user.login_id,
      label: selfLabel
    },
    peers: listPresencePeers(resolvedClass, nowMs)
  });
}

/* ------------------------------------------------------------------------- */
/* Party & Invite Mutations (D1-backed)                                      */
/* ------------------------------------------------------------------------- */

export async function createPlaygroundParty(db, user, body = {}, { nowMs = Date.now(), rng = Math.random } = {}) {
  await ensurePlaygroundTables(db);
  const resolvedClass = resolvePlaygroundClass(user, body.className || "");
  if (resolvedClass === "4D" && !canAccessHidden4D(user)) {
    return fail(403, "Class 4D playground is restricted.");
  }

  const rawMode = String(body.mode || "tag").trim();
  const mode = rawMode === "random" || PLAYGROUND_MODE_BY_ID[rawMode] ? rawMode : "tag";
  const rawArena = String(body.arenaId || "random").trim();
  const arenaId = rawArena === "random" || PLAYGROUND_ARENA_BY_ID[rawArena] ? rawArena : "random";
  const maxPlayers = Math.round(clamp(Number(body.maxPlayers) || PG_MAX_PLAYERS, PG_MIN_PLAYERS, PG_MAX_PLAYERS));

  await removeMemberFromOtherLobbyParties(db, user.login_id);

  let code = generatePartyCode(rng);
  for (let attempt = 0; attempt < 5; attempt += 1) {
    const dup = await db
      .prepare("SELECT party_id FROM pg_parties WHERE code = ? AND status IN ('lobby', 'playing')")
      .bind(code)
      .first();
    if (!dup) break;
    code = generatePartyCode(rng);
  }

  const partyId = randomId("pgp");
  const label = formatPlaygroundLabel(user.display_name || user.login_id, user.class_number, user.role, user.class);

  await db.batch([
    db
      .prepare(
        `INSERT INTO pg_parties (party_id, code, class_name, host_login_id, mode, arena_id, resolved_mode, resolved_arena, status, max_players, is_preview, created_ms)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'lobby', ?, 0, ?)`
      )
      .bind(partyId, code, resolvedClass, user.login_id, mode, arenaId, mode, arenaId, maxPlayers, nowMs),
    db
      .prepare(
        `INSERT INTO pg_party_members (party_id, login_id, display_name, class_number, role, class_name, label, ready, joined_ms)
         VALUES (?, ?, ?, ?, ?, ?, ?, 1, ?)`
      )
      .bind(partyId, user.login_id, user.display_name || user.login_id, Number(user.class_number) || null, user.role || "student", user.class || resolvedClass, label, nowMs)
  ]);

  const row = await db.prepare("SELECT * FROM pg_parties WHERE party_id = ?").bind(partyId).first();
  return ok({ party: await hydratePartyObject(db, row) }, 201);
}

export async function joinPlaygroundParty(db, user, body = {}, nowMs = Date.now()) {
  await ensurePlaygroundTables(db);
  const partyId = String(body.partyId || "").trim();
  const code = String(body.code || "").trim().toUpperCase();
  if (!partyId && !code) {
    return fail(400, "Party ID or 4-character Party Code is required.");
  }

  const partyRow = partyId
    ? await db.prepare("SELECT * FROM pg_parties WHERE party_id = ?").bind(partyId).first()
    : await db.prepare("SELECT * FROM pg_parties WHERE code = ? AND status = 'lobby' ORDER BY created_ms DESC LIMIT 1").bind(code).first();

  if (!partyRow) {
    return fail(404, "Party not found.");
  }

  // Strict class isolation check
  const userClass = resolvePlaygroundClass(user, partyRow.class_name);
  if (partyRow.class_name !== userClass) {
    return fail(403, "You can only join parties in your own class.");
  }
  if (partyRow.class_name === "4D" && !canAccessHidden4D(user)) {
    return fail(403, "Class 4D playground is restricted.");
  }

  const existingMember = await db
    .prepare("SELECT login_id FROM pg_party_members WHERE party_id = ? AND LOWER(login_id) = LOWER(?)")
    .bind(partyRow.party_id, user.login_id)
    .first();

  if (!existingMember) {
    if (partyRow.status !== "lobby") {
      return fail(409, "That party match has already started.");
    }
    const cntRow = await db
      .prepare("SELECT COUNT(*) AS cnt FROM pg_party_members WHERE party_id = ?")
      .bind(partyRow.party_id)
      .first();
    if (Number(cntRow?.cnt || 0) >= Number(partyRow.max_players || PG_MAX_PLAYERS)) {
      return fail(409, "This party is full.");
    }
    await removeMemberFromOtherLobbyParties(db, user.login_id, partyRow.party_id);
    const label = formatPlaygroundLabel(user.display_name || user.login_id, user.class_number, user.role, user.class);
    await db
      .prepare(
        `INSERT OR IGNORE INTO pg_party_members (party_id, login_id, display_name, class_number, role, class_name, label, ready, joined_ms)
         VALUES (?, ?, ?, ?, ?, ?, ?, 1, ?)`
      )
      .bind(partyRow.party_id, user.login_id, user.display_name || user.login_id, Number(user.class_number) || null, user.role || "student", user.class || userClass, label, nowMs)
      .run();
  }

  return ok({ party: await hydratePartyObject(db, partyRow) });
}

export async function leavePlaygroundParty(db, user, body = {}) {
  await ensurePlaygroundTables(db);
  const partyId = String(body.partyId || "").trim();
  if (!partyId) {
    await removeMemberFromOtherLobbyParties(db, user.login_id);
    return ok({ left: true });
  }
  const row = await db.prepare("SELECT * FROM pg_parties WHERE party_id = ?").bind(partyId).first();
  if (!row) return ok({ left: true });

  await db
    .prepare("DELETE FROM pg_party_members WHERE party_id = ? AND LOWER(login_id) = LOWER(?)")
    .bind(partyId, user.login_id)
    .run();

  const rem = await db
    .prepare("SELECT login_id FROM pg_party_members WHERE party_id = ? ORDER BY joined_ms ASC")
    .bind(partyId)
    .all();
  const list = rem.results || [];
  if (list.length === 0) {
    await db.prepare("UPDATE pg_parties SET status = 'closed' WHERE party_id = ? AND status != 'finished'").bind(partyId).run();
    activeMatches.delete(partyId);
  } else if (String(row.host_login_id).toLowerCase() === String(user.login_id).toLowerCase()) {
    await db.prepare("UPDATE pg_parties SET host_login_id = ? WHERE party_id = ?").bind(list[0].login_id, partyId).run();
  }
  return ok({ left: true });
}

export async function updatePlaygroundPartyReady(db, user, body = {}) {
  await ensurePlaygroundTables(db);
  const partyId = String(body.partyId || "").trim();
  if (!partyId) return fail(400, "partyId is required.");
  const row = await db.prepare("SELECT * FROM pg_parties WHERE party_id = ?").bind(partyId).first();
  if (!row) return fail(404, "Party not found.");
  if (row.status !== "lobby") return fail(409, "Match already started.");

  const mem = await db
    .prepare("SELECT login_id FROM pg_party_members WHERE party_id = ? AND LOWER(login_id) = LOWER(?)")
    .bind(partyId, user.login_id)
    .first();
  if (!mem) return fail(403, "You are not in this party.");

  const stmts = [];
  if (typeof body.ready === "boolean") {
    stmts.push(
      db
        .prepare("UPDATE pg_party_members SET ready = ? WHERE party_id = ? AND LOWER(login_id) = LOWER(?)")
        .bind(body.ready ? 1 : 0, partyId, user.login_id)
    );
  }

  const isHost = String(row.host_login_id).toLowerCase() === String(user.login_id).toLowerCase();
  if (isHost) {
    const nextMode = body.mode && (body.mode === "random" || PLAYGROUND_MODE_BY_ID[body.mode]) ? body.mode : row.mode;
    const nextArena = body.arenaId && (body.arenaId === "random" || PLAYGROUND_ARENA_BY_ID[body.arenaId]) ? body.arenaId : row.arena_id;
    const nextMax = body.maxPlayers !== undefined
      ? Math.round(clamp(Number(body.maxPlayers) || PG_MAX_PLAYERS, PG_MIN_PLAYERS, PG_MAX_PLAYERS))
      : Number(row.max_players);
    stmts.push(
      db
        .prepare("UPDATE pg_parties SET mode = ?, arena_id = ?, max_players = ? WHERE party_id = ?")
        .bind(nextMode, nextArena, nextMax, partyId)
    );
  }

  if (stmts.length) await db.batch(stmts);
  const updated = await db.prepare("SELECT * FROM pg_parties WHERE party_id = ?").bind(partyId).first();
  return ok({ party: await hydratePartyObject(db, updated) });
}

export async function sendPlaygroundInvite(db, user, body = {}, nowMs = Date.now()) {
  await ensurePlaygroundTables(db);
  const partyId = String(body.partyId || "").trim();
  const targetLoginId = String(body.targetLoginId || "").trim();
  if (!partyId || !targetLoginId) return fail(400, "partyId and targetLoginId are required.");
  if (targetLoginId.toLowerCase() === String(user.login_id || "").toLowerCase()) {
    return fail(400, "You are already in your own party.");
  }

  const partyRow = await db.prepare("SELECT * FROM pg_parties WHERE party_id = ?").bind(partyId).first();
  if (!partyRow || partyRow.status !== "lobby") return fail(404, "Open lobby party not found.");

  const senderMember = await db
    .prepare("SELECT login_id FROM pg_party_members WHERE party_id = ? AND LOWER(login_id) = LOWER(?)")
    .bind(partyId, user.login_id)
    .first();
  if (!senderMember) return fail(403, "Only party members can send invites.");

  const targetUser = await db
    .prepare("SELECT login_id, display_name, class, role FROM users WHERE LOWER(login_id) = LOWER(?)")
    .bind(targetLoginId)
    .first();
  if (!targetUser) return fail(404, "Classmate not found.");

  const targetClass = resolvePlaygroundClass(targetUser, partyRow.class_name);
  if (targetClass !== partyRow.class_name) {
    return fail(403, "You can only invite classmates from the same class.");
  }

  const fromLabel = formatPlaygroundLabel(user.display_name || user.login_id, user.class_number, user.role, user.class);

  await db
    .prepare("UPDATE pg_invites SET status = 'superseded' WHERE party_id = ? AND LOWER(to_login_id) = LOWER(?) AND status = 'pending'")
    .bind(partyId, targetUser.login_id)
    .run();

  const ins = await db
    .prepare(
      `INSERT INTO pg_invites (party_id, class_name, from_login_id, from_label, to_login_id, status, created_ms, expires_ms)
       VALUES (?, ?, ?, ?, ?, 'pending', ?, ?)`
    )
    .bind(partyId, partyRow.class_name, user.login_id, fromLabel, targetUser.login_id, nowMs, nowMs + INVITE_TTL_MS)
    .run();

  return ok({
    inviteId: Number(ins?.meta?.last_row_id || 0),
    toLoginId: targetUser.login_id,
    expiresMs: nowMs + INVITE_TTL_MS
  }, 201);
}

export async function respondPlaygroundInvite(db, user, body = {}, nowMs = Date.now()) {
  await ensurePlaygroundTables(db);
  const inviteId = Number(body.inviteId);
  const action = String(body.action || "accept").trim().toLowerCase();
  if (!Number.isFinite(inviteId) || inviteId <= 0) return fail(400, "Valid inviteId is required.");

  const inv = await db.prepare("SELECT * FROM pg_invites WHERE id = ?").bind(inviteId).first();
  if (!inv) return fail(404, "Invite not found.");
  if (String(inv.to_login_id).toLowerCase() !== String(user.login_id).toLowerCase()) {
    return fail(403, "This invite belongs to another player.");
  }

  if (action === "decline") {
    await db.prepare("UPDATE pg_invites SET status = 'declined' WHERE id = ?").bind(inviteId).run();
    return ok({ declined: true });
  }

  if (inv.status !== "pending" || Number(inv.expires_ms) <= nowMs) {
    return fail(409, "Invite has expired.");
  }

  const joined = await joinPlaygroundParty(db, user, { partyId: inv.party_id }, nowMs);
  if (!joined.body.ok) return joined;

  await db.prepare("UPDATE pg_invites SET status = 'accepted' WHERE id = ?").bind(inviteId).run();
  return joined;
}

/* ------------------------------------------------------------------------- */
/* Match Runtime Initialization & Authoritative Tick Simulation              */
/* ------------------------------------------------------------------------- */

function createInitialMatchRuntime({ partyId, className, modeId, arenaId, members, startedMs, isPreview = false, rng = Math.random }) {
  const modeDef = PLAYGROUND_MODE_BY_ID[modeId] || PLAYGROUND_MODES[0];
  const arenaDef = PLAYGROUND_ARENA_BY_ID[arenaId] || PLAYGROUND_ARENAS[0];
  const durationMs = modeDef.durationSec * 1000;
  const spawns = arenaDef.spawns || [];
  const count = members.length;

  const starterIdx = Math.floor(rng() * count) % Math.max(1, count);
  const secondStarterIdx = count >= 6 ? (starterIdx + Math.floor(count / 2)) % count : -1;

  const players = new Map();
  members.forEach((m, i) => {
    const sp = spawns[i % spawns.length] || { x: 0, y: 0, z: 0, yaw: 0 };
    let roleState = "runner";
    if (modeId === "tag") roleState = i === starterIdx ? "it" : "runner";
    else if (modeId === "hide_seek") roleState = i === starterIdx ? "seeker" : "hider";
    else if (modeId === "zombie_run") roleState = i === starterIdx ? "shadow" : "survivor";
    else if (modeId === "freeze_tag") roleState = i === starterIdx || i === secondStarterIdx ? "tagger" : "runner";
    else if (modeId === "crown_keep") roleState = "contender";

    players.set(String(m.loginId || m.login_id).toLowerCase(), {
      loginId: m.loginId || m.login_id,
      displayName: m.displayName || m.display_name,
      classNumber: m.classNumber ?? m.class_number ?? 0,
      role: m.role || "student",
      className: m.className || m.class_name || className,
      label: m.label,
      joinedMs: Number(m.joinedMs || m.joined_ms) || i,
      x: sp.x,
      y: sp.y || 0,
      z: sp.z,
      vx: 0,
      vz: 0,
      yaw: sp.yaw || 0,
      speed: 0,
      sprinting: false,
      crouching: false,
      roleState,
      frozen: false,
      thawMs: 0,
      immuneUntilMs: 0,
      pulseReadyMs: startedMs + (modeId === "hide_seek" ? PG_HIDE_PHASE_MS : 0),
      revealedUntilMs: 0,
      scoreAccum: 0,
      score: 0,
      lastSurviveBucket: 0,
      tagsMade: 0,
      thawsMade: 0,
      lastSeenMs: startedMs
    });
  });

  const crown = modeId === "crown_keep"
    ? {
        x: arenaDef.crownSpawn?.x ?? 0,
        y: arenaDef.crownSpawn?.y ?? 1.0,
        z: arenaDef.crownSpawn?.z ?? 0,
        carrierId: null,
        dropImmuneId: null,
        dropImmuneUntilMs: 0
      }
    : null;

  return {
    partyId,
    className,
    mode: modeId,
    arenaId,
    isPreview,
    status: "playing",
    startedMs,
    durationMs,
    lastSimMs: startedMs,
    tagImmuneUntilMs: startedMs + PG_TAG_IMMUNITY_MS,
    crown,
    pulses: [],
    events: [],
    persistedFinish: false,
    standings: null,
    players
  };
}

function serializeMatchState(rt, nowMs) {
  const elapsedMs = Math.max(0, nowMs - rt.startedMs);
  const remainingMs = rt.status === "finished" ? 0 : Math.max(0, rt.durationMs - elapsedMs);
  let phase = "active";
  if (rt.status === "finished") phase = "finished";
  else if (rt.mode === "hide_seek" && elapsedMs < PG_HIDE_PHASE_MS) phase = "hide";
  else if (rt.mode === "hide_seek") phase = "seek";

  const players = [];
  for (const p of rt.players.values()) {
    players.push({
      loginId: p.loginId,
      label: p.label,
      role: p.role,
      x: Math.round(p.x * 100) / 100,
      y: Math.round(p.y * 100) / 100,
      z: Math.round(p.z * 100) / 100,
      vx: Math.round(p.vx * 100) / 100,
      vz: Math.round(p.vz * 100) / 100,
      yaw: Math.round(p.yaw * 1000) / 1000,
      speed: Math.round(p.speed * 100) / 100,
      sprinting: p.sprinting,
      crouching: p.crouching,
      roleState: p.roleState,
      frozen: p.frozen,
      thawProgress: p.frozen ? Math.min(1, Math.round((p.thawMs / PG_THAW_DURATION_MS) * 100) / 100) : 0,
      immune: nowMs < Math.max(rt.mode === "tag" && p.roleState === "it" ? rt.tagImmuneUntilMs : 0, p.immuneUntilMs),
      pulseCooldownMs: Math.max(0, p.pulseReadyMs - nowMs),
      revealed: nowMs < p.revealedUntilMs,
      hasCrown: Boolean(rt.crown && rt.crown.carrierId && rt.crown.carrierId.toLowerCase() === p.loginId.toLowerCase()),
      score: Math.round(p.score)
    });
  }

  return {
    partyId: rt.partyId,
    className: rt.className,
    status: rt.status,
    mode: rt.mode,
    arenaId: rt.arenaId,
    isPreview: rt.isPreview,
    phase,
    hideRemainingMs: rt.mode === "hide_seek" ? Math.max(0, PG_HIDE_PHASE_MS - elapsedMs) : 0,
    remainingMs,
    durationMs: rt.durationMs,
    serverMs: nowMs,
    crown: rt.crown
      ? {
          x: Math.round(rt.crown.x * 100) / 100,
          y: Math.round(rt.crown.y * 100) / 100,
          z: Math.round(rt.crown.z * 100) / 100,
          carrierId: rt.crown.carrierId
        }
      : null,
    pulses: rt.pulses.filter((pl) => nowMs - pl.atMs < PG_PULSE_REVEAL_MS),
    events: rt.events.filter((ev) => nowMs - ev.atMs < 4000).slice(-8),
    players,
    standings: rt.standings
  };
}

function finalizeMatchStandings(rt, nowMs) {
  if (rt.status === "finished" && rt.standings) return rt.standings;
  // End-of-match survival bonuses
  if (rt.mode === "hide_seek") {
    for (const p of rt.players.values()) {
      if (p.roleState === "hider") p.score += 40;
    }
  } else if (rt.mode === "zombie_run") {
    for (const p of rt.players.values()) {
      if (p.roleState === "survivor") p.score += 25;
    }
  } else if (rt.mode === "freeze_tag") {
    for (const p of rt.players.values()) {
      if (p.roleState === "runner" && !p.frozen) p.score += 20;
    }
  }

  const list = Array.from(rt.players.values()).sort((a, b) => {
    const diff = Math.round(b.score) - Math.round(a.score);
    if (diff !== 0) return diff;
    return a.joinedMs - b.joinedMs;
  });

  rt.standings = list.map((p, idx) => ({
    placement: idx + 1,
    loginId: p.loginId,
    label: p.label,
    roleState: p.roleState,
    score: Math.round(p.score),
    tagsMade: p.tagsMade,
    thawsMade: p.thawsMade
  }));
  rt.status = "finished";
  rt.finishedMs = nowMs;
  return rt.standings;
}

async function persistMatchFinish(db, rt, nowMs) {
  if (rt.persistedFinish) return;
  rt.persistedFinish = true;
  const standings = finalizeMatchStandings(rt, nowMs);
  const stmts = [
    db
      .prepare("UPDATE pg_parties SET status = 'finished', finished_ms = ?, summary_json = ? WHERE party_id = ?")
      .bind(nowMs, JSON.stringify({ standings }), rt.partyId)
  ];
  for (const s of standings) {
    stmts.push(
      db
        .prepare("UPDATE pg_party_members SET score = ?, placement = ? WHERE party_id = ? AND LOWER(login_id) = LOWER(?)")
        .bind(s.score, s.placement, rt.partyId, s.loginId)
    );
  }
  await db.batch(stmts);
}

function pushMatchEvent(rt, type, text, atMs, extra = {}) {
  rt.events.push({ id: `${atMs}_${rt.events.length}`, type, text, atMs, ...extra });
  if (rt.events.length > 24) rt.events.splice(0, rt.events.length - 24);
}

function stepMatchSimulation(rt, callerPlayer, actionBody, nowMs) {
  if (rt.status === "finished") return;

  const elapsedMs = Math.max(0, nowMs - rt.startedMs);
  const dtMs = clamp(nowMs - rt.lastSimMs, 0, 500);
  const dtSec = dtMs / 1000;
  rt.lastSimMs = nowMs;

  if (rt.isPreview) {
    if (elapsedMs >= rt.durationMs) {
      finalizeMatchStandings(rt, nowMs);
    }
    return;
  }

  const allPlayers = Array.from(rt.players.values());
  const hidePhaseActive = rt.mode === "hide_seek" && elapsedMs < PG_HIDE_PHASE_MS;

  // Handle explicit caller actions (pulse / tag)
  const action = String(actionBody?.action || "").trim().toLowerCase();
  if (callerPlayer && action === "pulse" && rt.mode === "hide_seek" && !hidePhaseActive && callerPlayer.roleState === "seeker") {
    if (nowMs >= callerPlayer.pulseReadyMs) {
      callerPlayer.pulseReadyMs = nowMs + PG_PULSE_COOLDOWN_MS;
      const pinged = [];
      for (const other of allPlayers) {
        if (other.roleState === "hider" && distXZ(callerPlayer, other) <= PG_PULSE_RADIUS) {
          other.revealedUntilMs = nowMs + PG_PULSE_REVEAL_MS;
          pinged.push({ loginId: other.loginId, x: other.x, z: other.z });
        }
      }
      rt.pulses.push({
        fromLoginId: callerPlayer.loginId,
        x: callerPlayer.x,
        z: callerPlayer.z,
        radius: PG_PULSE_RADIUS,
        atMs: nowMs,
        pinged
      });
      if (rt.pulses.length > 10) rt.pulses.splice(0, rt.pulses.length - 10);
      if (pinged.length > 0) callerPlayer.score += pinged.length * 4;
      pushMatchEvent(rt, "pulse", `${callerPlayer.label} triggered Lantern Pulse (${pinged.length} pinged)`, nowMs);
    }
  }

  // Mode-specific tick & proximity checks
  if (rt.mode === "tag") {
    for (const p of allPlayers) {
      if (p.roleState !== "it") {
        p.scoreAccum += dtSec * 10;
        p.score = Math.round(p.scoreAccum);
      }
    }
    const itPlayer = allPlayers.find((p) => p.roleState === "it");
    if (itPlayer && nowMs >= rt.tagImmuneUntilMs) {
      const explicitTarget = action === "tag" && callerPlayer === itPlayer ? String(actionBody?.targetId || "").toLowerCase() : "";
      for (const other of allPlayers) {
        if (other === itPlayer) continue;
        const maxR = explicitTarget && other.loginId.toLowerCase() === explicitTarget ? PG_TAG_NETWORK_RADIUS : PG_TAG_RADIUS;
        if (sameFloor(itPlayer, other) && distXZ(itPlayer, other) <= maxR) {
          itPlayer.roleState = "runner";
          itPlayer.tagsMade += 1;
          other.roleState = "it";
          rt.tagImmuneUntilMs = nowMs + PG_TAG_IMMUNITY_MS;
          pushMatchEvent(rt, "tag", `${itPlayer.label} tagged ${other.label}!`, nowMs, { targetId: other.loginId });
          break;
        }
      }
    }
  } else if (rt.mode === "hide_seek") {
    for (const p of allPlayers) {
      if (p.roleState === "hider") {
        p.scoreAccum += dtSec * (p.crouching ? 11 : 8);
        p.score = Math.round(p.scoreAccum);
      }
    }
    if (!hidePhaseActive) {
      for (const seeker of allPlayers) {
        if (seeker.roleState !== "seeker") continue;
        const explicitTarget = action === "tag" && callerPlayer === seeker ? String(actionBody?.targetId || "").toLowerCase() : "";
        for (const hider of allPlayers) {
          if (hider.roleState !== "hider") continue;
          const maxR = explicitTarget && hider.loginId.toLowerCase() === explicitTarget ? PG_TAG_NETWORK_RADIUS : PG_TAG_RADIUS;
          if (sameFloor(seeker, hider) && distXZ(seeker, hider) <= maxR) {
            hider.roleState = "seeker";
            hider.crouching = false;
            hider.pulseReadyMs = nowMs + 1500;
            seeker.tagsMade += 1;
            seeker.score += 25;
            seeker.scoreAccum += 25;
            pushMatchEvent(rt, "found", `${seeker.label} found ${hider.label}!`, nowMs, { targetId: hider.loginId });
          }
        }
      }
      const remainingHiders = allPlayers.filter((p) => p.roleState === "hider").length;
      if (remainingHiders === 0) {
        pushMatchEvent(rt, "all_found", "All Hiders found!", nowMs);
        finalizeMatchStandings(rt, nowMs);
        return;
      }
    }
  } else if (rt.mode === "zombie_run") {
    const bucket10s = Math.floor(elapsedMs / 10_000);
    for (const p of allPlayers) {
      if (p.roleState === "survivor") {
        if (bucket10s > p.lastSurviveBucket) {
          p.score += (bucket10s - p.lastSurviveBucket) * 10;
          p.lastSurviveBucket = bucket10s;
        }
      }
    }
    for (const shadow of allPlayers) {
      if (shadow.roleState !== "shadow") continue;
      const explicitTarget = action === "tag" && callerPlayer === shadow ? String(actionBody?.targetId || "").toLowerCase() : "";
      for (const surv of allPlayers) {
        if (surv.roleState !== "survivor") continue;
        const maxR = explicitTarget && surv.loginId.toLowerCase() === explicitTarget ? PG_TAG_NETWORK_RADIUS : PG_TAG_RADIUS;
        if (sameFloor(shadow, surv) && distXZ(shadow, surv) <= maxR) {
          surv.roleState = "shadow";
          shadow.tagsMade += 1;
          shadow.score += 15;
          pushMatchEvent(rt, "infect", `${surv.label} became a Shadow Runner!`, nowMs, { targetId: surv.loginId });
        }
      }
    }
    if (allPlayers.filter((p) => p.roleState === "survivor").length === 0) {
      pushMatchEvent(rt, "all_shadow", "Shadow Runners swept the arena!", nowMs);
      finalizeMatchStandings(rt, nowMs);
      return;
    }
  } else if (rt.mode === "freeze_tag") {
    for (const p of allPlayers) {
      if (p.roleState === "runner" && !p.frozen) {
        p.scoreAccum += dtSec * 3;
        p.score = Math.round(p.scoreAccum);
      }
    }
    // Taggers freeze unfrozen runners
    for (const tagger of allPlayers) {
      if (tagger.roleState !== "tagger") continue;
      const explicitTarget = action === "tag" && callerPlayer === tagger ? String(actionBody?.targetId || "").toLowerCase() : "";
      for (const runner of allPlayers) {
        if (runner.roleState !== "runner" || runner.frozen || nowMs < runner.immuneUntilMs) continue;
        const maxR = explicitTarget && runner.loginId.toLowerCase() === explicitTarget ? PG_TAG_NETWORK_RADIUS : PG_TAG_RADIUS;
        if (sameFloor(tagger, runner) && distXZ(tagger, runner) <= maxR) {
          runner.frozen = true;
          runner.thawMs = 0;
          runner.speed = 0;
          tagger.tagsMade += 1;
          tagger.score += 12;
          tagger.scoreAccum += 12;
          pushMatchEvent(rt, "freeze", `${tagger.label} froze ${runner.label}!`, nowMs, { targetId: runner.loginId });
        }
      }
    }
    // Unfrozen runners thaw adjacent frozen teammates (1.2s)
    for (const frozenRunner of allPlayers) {
      if (frozenRunner.roleState !== "runner" || !frozenRunner.frozen) continue;
      const rescuer = allPlayers.find((r) => r !== frozenRunner && r.roleState === "runner" && !r.frozen && sameFloor(r, frozenRunner) && distXZ(r, frozenRunner) <= PG_THAW_RADIUS);
      if (rescuer) {
        frozenRunner.thawMs += dtMs;
        if (frozenRunner.thawMs >= PG_THAW_DURATION_MS) {
          frozenRunner.frozen = false;
          frozenRunner.thawMs = 0;
          frozenRunner.immuneUntilMs = nowMs + PG_TAG_IMMUNITY_MS;
          rescuer.thawsMade += 1;
          rescuer.score += 15;
          rescuer.scoreAccum += 15;
          pushMatchEvent(rt, "thaw", `${rescuer.label} thawed ${frozenRunner.label}!`, nowMs, { targetId: frozenRunner.loginId });
        }
      } else {
        frozenRunner.thawMs = Math.max(0, frozenRunner.thawMs - dtMs * 0.4);
      }
    }
    const unfrozenRunners = allPlayers.filter((p) => p.roleState === "runner" && !p.frozen).length;
    if (allPlayers.some((p) => p.roleState === "runner") && unfrozenRunners === 0) {
      pushMatchEvent(rt, "all_frozen", "All Runners are frozen!", nowMs);
      finalizeMatchStandings(rt, nowMs);
      return;
    }
  } else if (rt.mode === "crown_keep" && rt.crown) {
    if (rt.crown.carrierId) {
      const carrier = rt.players.get(rt.crown.carrierId.toLowerCase());
      if (carrier) {
        rt.crown.x = carrier.x;
        rt.crown.y = carrier.y + 2.25;
        rt.crown.z = carrier.z;
        carrier.scoreAccum += dtSec * 10;
        carrier.score = Math.round(carrier.scoreAccum);
        if (nowMs >= rt.tagImmuneUntilMs) {
          const explicitCaller = action === "tag" && callerPlayer && callerPlayer !== carrier ? callerPlayer : null;
          const arenaHalf = PLAYGROUND_ARENA_BY_ID[rt.arenaId]?.boundsHalf || PG_ARENA_HALF;
          for (const chaser of allPlayers) {
            if (chaser === carrier) continue;
            const maxR = explicitCaller === chaser ? PG_TAG_NETWORK_RADIUS : PG_TAG_RADIUS;
            if (sameFloor(chaser, carrier) && distXZ(chaser, carrier) <= maxR) {
              const ang = Math.atan2(chaser.z - carrier.z, chaser.x - carrier.x) + Math.PI;
              rt.crown.carrierId = null;
              rt.crown.x = clamp(carrier.x + Math.cos(ang) * 2.2, -arenaHalf + 2, arenaHalf - 2);
              rt.crown.y = (Number(carrier.y) || 0) + 1.0;
              rt.crown.z = clamp(carrier.z + Math.sin(ang) * 2.2, -arenaHalf + 2, arenaHalf - 2);
              rt.crown.dropImmuneId = carrier.loginId.toLowerCase();
              rt.crown.dropImmuneUntilMs = nowMs + PG_CROWN_DROP_IMMUNITY_MS;
              rt.tagImmuneUntilMs = nowMs + 800;
              chaser.tagsMade += 1;
              chaser.score += 12;
              chaser.scoreAccum += 12;
              pushMatchEvent(rt, "crown_drop", `${chaser.label} knocked the Crown loose from ${carrier.label}!`, nowMs);
              break;
            }
          }
        }
      } else {
        rt.crown.carrierId = null;
      }
    } else {
      for (const p of allPlayers) {
        const immune = rt.crown.dropImmuneId === p.loginId.toLowerCase() && nowMs < rt.crown.dropImmuneUntilMs;
        const crownGroundY = (Number(rt.crown.y) || 1.0) - 1.0;
        if (!immune && sameFloor(p, { y: crownGroundY }, 2.6) && distXZ(p, rt.crown) <= PG_CROWN_PICKUP_RADIUS) {
          rt.crown.carrierId = p.loginId;
          rt.tagImmuneUntilMs = nowMs + 900;
          pushMatchEvent(rt, "crown_grab", `${p.label} claimed the Golden Crown!`, nowMs);
          break;
        }
      }
    }
  }

  if (elapsedMs >= rt.durationMs) {
    finalizeMatchStandings(rt, nowMs);
  }
}

export async function startPlaygroundMatch(db, user, body = {}, { nowMs = Date.now(), rng = Math.random } = {}) {
  await ensurePlaygroundTables(db);
  const soloPreview = Boolean(body.soloPreview);

  if (soloPreview) {
    if (!isAdminRole(user)) {
      return fail(403, "Solo preview is reserved for teachers/admins.");
    }
    const resolvedClass = resolvePlaygroundClass(user, body.className || "");
    const resolvedMode = pickResolvedMode(body.mode || "tag", rng);
    const resolvedArena = pickResolvedArena(body.arenaId || "cobblestone_square", rng);
    const partyId = randomId("pgprev");
    const code = generatePartyCode(rng);
    const label = formatPlaygroundLabel(user.display_name || user.login_id, user.class_number, user.role, user.class);

    await removeMemberFromOtherLobbyParties(db, user.login_id);
    await db.batch([
      db
        .prepare(
          `INSERT INTO pg_parties (party_id, code, class_name, host_login_id, mode, arena_id, resolved_mode, resolved_arena, status, max_players, is_preview, created_ms, started_ms)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'playing', 1, 1, ?, ?)`
        )
        .bind(partyId, code, resolvedClass, user.login_id, resolvedMode, resolvedArena, resolvedMode, resolvedArena, nowMs, nowMs),
      db
        .prepare(
          `INSERT INTO pg_party_members (party_id, login_id, display_name, class_number, role, class_name, label, ready, joined_ms)
           VALUES (?, ?, ?, ?, ?, ?, ?, 1, ?)`
        )
        .bind(partyId, user.login_id, user.display_name || user.login_id, Number(user.class_number) || null, user.role || "admin", user.class || "staff", label, nowMs)
    ]);

    const partyRow = await db.prepare("SELECT * FROM pg_parties WHERE party_id = ?").bind(partyId).first();
    const party = await hydratePartyObject(db, partyRow);
    const rt = createInitialMatchRuntime({
      partyId,
      className: resolvedClass,
      modeId: resolvedMode,
      arenaId: resolvedArena,
      members: party.members,
      startedMs: nowMs,
      isPreview: true,
      rng
    });
    activeMatches.set(partyId, rt);
    return ok({ party, match: serializeMatchState(rt, nowMs) });
  }

  const partyId = String(body.partyId || "").trim();
  if (!partyId) return fail(400, "partyId is required.");

  const partyRow = await db.prepare("SELECT * FROM pg_parties WHERE party_id = ?").bind(partyId).first();
  if (!partyRow) return fail(404, "Party not found.");
  if (partyRow.status !== "lobby") return fail(409, "Match has already started.");
  if (String(partyRow.host_login_id).toLowerCase() !== String(user.login_id).toLowerCase()) {
    return fail(403, "Only the party host can start the match.");
  }

  const party = await hydratePartyObject(db, partyRow);
  const readyCount = party.members.filter((m) => m.ready).length;
  if (party.members.length < PG_MIN_PLAYERS || readyCount < PG_MIN_PLAYERS) {
    return fail(400, `At least ${PG_MIN_PLAYERS} ready classmates are required to start.`);
  }

  const resolvedMode = pickResolvedMode(partyRow.mode, rng);
  const resolvedArena = pickResolvedArena(partyRow.arena_id, rng);

  await db
    .prepare("UPDATE pg_parties SET status = 'playing', resolved_mode = ?, resolved_arena = ?, started_ms = ? WHERE party_id = ?")
    .bind(resolvedMode, resolvedArena, nowMs, partyId)
    .run();

  const rt = createInitialMatchRuntime({
    partyId,
    className: partyRow.class_name,
    modeId: resolvedMode,
    arenaId: resolvedArena,
    members: party.members,
    startedMs: nowMs,
    isPreview: false,
    rng
  });
  activeMatches.set(partyId, rt);

  const updatedRow = await db.prepare("SELECT * FROM pg_parties WHERE party_id = ?").bind(partyId).first();
  return ok({
    party: await hydratePartyObject(db, updatedRow),
    match: serializeMatchState(rt, nowMs)
  });
}

async function getOrHydrateMatchRuntime(db, partyId, nowMs) {
  let rt = activeMatches.get(partyId);
  if (rt) return rt;
  const row = await db.prepare("SELECT * FROM pg_parties WHERE party_id = ?").bind(partyId).first();
  if (!row || (row.status !== "playing" && row.status !== "finished")) return null;
  const party = await hydratePartyObject(db, row);
  rt = createInitialMatchRuntime({
    partyId: row.party_id,
    className: row.class_name,
    modeId: row.resolved_mode,
    arenaId: row.resolved_arena,
    members: party.members,
    startedMs: Number(row.started_ms) || nowMs,
    isPreview: Boolean(Number(row.is_preview))
  });
  if (row.status === "finished") {
    rt.status = "finished";
    rt.persistedFinish = true;
    try {
      const parsed = JSON.parse(row.summary_json || "{}");
      if (Array.isArray(parsed.standings)) rt.standings = parsed.standings;
    } catch {
      finalizeMatchStandings(rt, nowMs);
    }
  }
  // Prune stale finished runtimes when map gets large
  if (activeMatches.size > 128) {
    for (const [k, v] of activeMatches) {
      if (nowMs - v.lastSimMs > MATCH_RUNTIME_TTL_MS) activeMatches.delete(k);
    }
  }
  activeMatches.set(partyId, rt);
  return rt;
}

export async function tickPlaygroundMatch(db, user, body = {}, nowMs = Date.now()) {
  const partyId = String(body.partyId || "").trim();
  if (!partyId) return fail(400, "partyId is required.");

  const rt = await getOrHydrateMatchRuntime(db, partyId, nowMs);
  if (!rt) return fail(404, "Active match not found.");

  const loginLower = String(user?.login_id || "").trim().toLowerCase();
  const caller = rt.players.get(loginLower);
  if (!caller) {
    return fail(403, "You are not a participant in this match.");
  }
  if (rt.className === "4D" && !canAccessHidden4D(user)) {
    return fail(403, "Class 4D playground is restricted.");
  }

  // Update caller position unless frozen or blindfolded during Hide Phase
  const elapsedMs = Math.max(0, nowMs - rt.startedMs);
  const isHideSeeker = rt.mode === "hide_seek" && elapsedMs < PG_HIDE_PHASE_MS && caller.roleState === "seeker";
  if (body.hasTransform && !caller.frozen && !isHideSeeker && rt.status === "playing") {
    const arenaHalf = PLAYGROUND_ARENA_BY_ID[rt.arenaId]?.boundsHalf || PG_ARENA_HALF;
    const bound = arenaHalf + 2;
    if (Number.isFinite(Number(body.x))) caller.x = clamp(Number(body.x), -bound, bound);
    if (Number.isFinite(Number(body.y))) caller.y = clamp(Number(body.y), -12, 24);
    if (Number.isFinite(Number(body.z))) caller.z = clamp(Number(body.z), -bound, bound);
    if (Number.isFinite(Number(body.vx))) caller.vx = clamp(Number(body.vx), -22, 22);
    if (Number.isFinite(Number(body.vz))) caller.vz = clamp(Number(body.vz), -22, 22);
    if (Number.isFinite(Number(body.yaw))) caller.yaw = Number(body.yaw);
    if (Number.isFinite(Number(body.speed))) caller.speed = clamp(Number(body.speed), 0, 22);
    caller.sprinting = Boolean(body.sprinting);
    caller.crouching = Boolean(body.crouching);
    caller.lastSeenMs = nowMs;
  }

  // Allow fast-forward / test clock checks or natural simulation
  stepMatchSimulation(rt, caller, body, nowMs);

  if (rt.status === "finished" && !rt.persistedFinish) {
    await persistMatchFinish(db, rt, nowMs);
  }

  return ok({ match: serializeMatchState(rt, nowMs) });
}

/* ------------------------------------------------------------------------- */
/* Idempotent Minimal Rewards & Greenhouse Seed Drop                         */
/* ------------------------------------------------------------------------- */

export async function finishPlaygroundMatch(db, user, body = {}, { nowMs = Date.now(), rng = Math.random } = {}) {
  await ensurePlaygroundTables(db);
  const partyId = String(body.partyId || "").trim();
  if (!partyId) return fail(400, "partyId is required.");

  const partyRow = await db.prepare("SELECT * FROM pg_parties WHERE party_id = ?").bind(partyId).first();
  if (!partyRow) return fail(404, "Party not found.");

  const memberRow = await db
    .prepare("SELECT * FROM pg_party_members WHERE party_id = ? AND LOWER(login_id) = LOWER(?)")
    .bind(partyId, user.login_id)
    .first();
  if (!memberRow) return fail(403, "You were not in this match.");

  const rt = await getOrHydrateMatchRuntime(db, partyId, nowMs);
  if (rt) {
    if (rt.status !== "finished") {
      // Allow host/early-leave finish only if timer expired or preview exited
      const elapsedMs = nowMs - rt.startedMs;
      if (rt.isPreview) {
        finalizeMatchStandings(rt, nowMs);
        await persistMatchFinish(db, rt, nowMs);
        return ok({
          isPreview: true,
          coinsAwarded: 0,
          seedDrop: null,
          placement: 1,
          standings: rt.standings
        });
      }
      if (elapsedMs < rt.durationMs) {
        return fail(409, "Match is still in progress.");
      }
      finalizeMatchStandings(rt, nowMs);
    }
    await persistMatchFinish(db, rt, nowMs);
  }

  const freshParty = await db.prepare("SELECT * FROM pg_parties WHERE party_id = ?").bind(partyId).first();
  const hydrated = await hydratePartyObject(db, freshParty);
  const standings = rt?.standings || hydrated.members
    .slice()
    .sort((a, b) => b.score - a.score || a.joinedMs - b.joinedMs)
    .map((m, idx) => ({ placement: idx + 1, loginId: m.loginId, label: m.label, score: m.score }));

  const myStanding = standings.find((s) => s.loginId.toLowerCase() === user.login_id.toLowerCase()) || { placement: hydrated.members.length, score: 0 };
  const placement = Number(myStanding.placement) || 1;

  if (hydrated.isPreview || hydrated.members.length < PG_MIN_PLAYERS) {
    return ok({
      isPreview: true,
      coinsAwarded: 0,
      seedDrop: null,
      placement,
      standings
    });
  }

  const claimRef = `pg-claim-${partyId}-${user.login_id.toLowerCase()}`;
  const insClaim = await db
    .prepare("INSERT OR IGNORE INTO pg_match_claims (claim_ref, party_id, login_id, coins, seed_tier, created_ms) VALUES (?, ?, ?, 0, NULL, ?)")
    .bind(claimRef, partyId, user.login_id, nowMs)
    .run();

  const todayHk = hkDateKey(nowMs);
  if (!insClaim?.meta?.changes) {
    const prev = await db.prepare("SELECT coins, seed_tier FROM pg_match_claims WHERE claim_ref = ?").bind(claimRef).first();
    const rewRow = await db
      .prepare("SELECT rewarded_count FROM pg_daily_rewards WHERE LOWER(login_id) = LOWER(?) AND day_hk = ?")
      .bind(user.login_id, todayHk)
      .first();
    return ok({
      alreadyClaimed: true,
      coinsAwarded: Number(prev?.coins) || 0,
      seedDrop: prev?.seed_tier ? { tier: prev.seed_tier, label: `${prev.seed_tier} Seed` } : null,
      dailyRewardedCount: Number(rewRow?.rewarded_count) || 0,
      dailyRewardCap: PG_DAILY_REWARD_CAP,
      placement,
      standings
    });
  }

  const rewRow = await db
    .prepare("SELECT rewarded_count FROM pg_daily_rewards WHERE LOWER(login_id) = LOWER(?) AND day_hk = ?")
    .bind(user.login_id, todayHk)
    .first();
  const prevCount = Number(rewRow?.rewarded_count) || 0;
  let coinsAwarded = 0;
  let seedDrop = null;
  let dailyCapReached = prevCount >= PG_DAILY_REWARD_CAP;
  let nextCount = prevCount;
  let updatedPoints = Number(user.points) || 0;

  if (!dailyCapReached) {
    coinsAwarded = placement === 1
      ? PG_COIN_REWARDS.first
      : placement <= 3
        ? PG_COIN_REWARDS.podium
        : PG_COIN_REWARDS.complete;
    nextCount = prevCount + 1;

    seedDrop = await safeRollSeedDrop(
      db,
      user,
      {
        kind: "playground",
        topThree: false,
        sourceRef: `pg-seed-${partyId}-${user.login_id.toLowerCase()}`
      },
      { rng, nowMs }
    );

    await db.batch([
      db
        .prepare(
          `INSERT INTO pg_daily_rewards (login_id, day_hk, rewarded_count, updated_ms)
           VALUES (?, ?, 1, ?)
           ON CONFLICT(login_id, day_hk) DO UPDATE SET rewarded_count = rewarded_count + 1, updated_ms = excluded.updated_ms`
        )
        .bind(user.login_id, todayHk, nowMs),
      db
        .prepare("UPDATE users SET points = COALESCE(points, 0) + ? WHERE LOWER(login_id) = LOWER(?)")
        .bind(coinsAwarded, user.login_id),
      db
        .prepare("UPDATE pg_match_claims SET coins = ?, seed_tier = ? WHERE claim_ref = ?")
        .bind(coinsAwarded, seedDrop?.tier || null, claimRef),
      db
        .prepare("UPDATE pg_party_members SET coins_awarded = ?, seed_tier = ? WHERE party_id = ? AND LOWER(login_id) = LOWER(?)")
        .bind(coinsAwarded, seedDrop?.tier || null, partyId, user.login_id)
    ]);

    const uRow = await db
      .prepare("SELECT points FROM users WHERE LOWER(login_id) = LOWER(?)")
      .bind(user.login_id)
      .first();
    updatedPoints = Number(uRow?.points) ?? (updatedPoints + coinsAwarded);
  }

  return ok({
    coinsAwarded,
    points: updatedPoints,
    seedDrop,
    dailyCapReached,
    dailyRewardedCount: nextCount,
    dailyRewardCap: PG_DAILY_REWARD_CAP,
    placement,
    standings
  });
}
