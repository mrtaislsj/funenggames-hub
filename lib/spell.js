// Cloudflare D1 Room-Sync Engine for Spelling Boss Raid (/spell)
// Isolated tables (spell_rooms, spell_players) so existing LIVE and Multiplayer Mode B stay untouched.
// Preserves strict P.3 vs P.4 grade isolation, [display name] · [class number] nameplates,
// and strict hidden class 4D isolation (ts1, ts2, role === "admin").
// Strictly ZERO SVG elements and ZERO Unicode emojis.

import { ensureHubTables } from "./db.js";
import {
  doesRoomTargetClass,
  isStaffUser,
  normalizeClassFilter,
  parseClassFilterList
} from "./live.js";

const ROOM_CODE_CHARS = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
const COOP_ROLES = Object.freeze(["striker", "tank", "medic"]);
const STALE_SPELL_ROOM_TTL_MS = 6 * 3600 * 1000;

const CAMPAIGN_META = Object.freeze({
  p3: Object.freeze({
    grade: "p3",
    campaignId: "obsidian_banquet",
    title: "The Obsidian Banquet",
    bossName: "Arch-Warden Malakor",
    baseBossHp: 1080,
    phases: Object.freeze([
      { phase: 1, name: "The Pantry Gate", focus: "Countability (C/U), a/an & -s/-es Plurals" },
      { phase: 2, name: "The Clockwork Calendar", focus: "Ordinals 1st-31st, Months, School Events & Date Prepositions" },
      { phase: 3, name: "The Recipe Forge", focus: "Cooking Verbs, it/them Pronouns & into Portions" }
    ])
  }),
  p4: Object.freeze({
    grade: "p4",
    campaignId: "neon_nostalgia",
    title: "The Neon Nostalgia Citadel",
    bossName: "Grand Curator Chronos",
    baseBossHp: 1440,
    phases: Object.freeze([
      { phase: 1, name: "Harbour Market", focus: "Container Quantities & HK Dollar/Cent Pricing" },
      { phase: 2, name: "Imperial Kitchen", focus: "Dishes, Polite Ordering & Irregular good/bad Ratings" },
      { phase: 3, name: "Retro-Future Gallery", focus: "Town Venues, Electronics (a/an) & Past Existence" },
      { phase: 4, name: "Mirror Stairwell", focus: "Daily Self-Reliance, could/couldn't & by Reflexives" }
    ])
  })
});

let _spellTablesReadyByDb = new WeakMap();

export function resetSpellTablesCache() {
  _spellTablesReadyByDb = new WeakMap();
}

export async function ensureSpellTables(db) {
  if (_spellTablesReadyByDb.get(db) === true) return;
  await ensureHubTables(db);
  await db.batch([
    db.prepare(`
      CREATE TABLE IF NOT EXISTS spell_rooms (
        code TEXT PRIMARY KEY,
        grade TEXT NOT NULL DEFAULT 'p3',
        tier INTEGER NOT NULL DEFAULT 2,
        class_filter TEXT NOT NULL DEFAULT '',
        host_login_id TEXT NOT NULL,
        status TEXT NOT NULL DEFAULT 'playing',
        phase INTEGER NOT NULL DEFAULT 1,
        boss_hp INTEGER NOT NULL DEFAULT 1080,
        boss_max_hp INTEGER NOT NULL DEFAULT 1080,
        shield_hp INTEGER NOT NULL DEFAULT 100,
        shield_max_hp INTEGER NOT NULL DEFAULT 100,
        telegraph_json TEXT NOT NULL DEFAULT '{}',
        events_json TEXT NOT NULL DEFAULT '[]',
        event_seq INTEGER NOT NULL DEFAULT 0,
        created_ms INTEGER NOT NULL,
        updated_ms INTEGER NOT NULL
      )
    `),
    db.prepare(`
      CREATE TABLE IF NOT EXISTS spell_players (
        code TEXT NOT NULL,
        login_id TEXT NOT NULL,
        display_name TEXT NOT NULL,
        class_name TEXT NOT NULL DEFAULT '',
        class_number INTEGER NOT NULL DEFAULT 0,
        role TEXT NOT NULL DEFAULT 'striker',
        score INTEGER NOT NULL DEFAULT 0,
        streak INTEGER NOT NULL DEFAULT 0,
        max_streak INTEGER NOT NULL DEFAULT 0,
        hits INTEGER NOT NULL DEFAULT 0,
        last_seen_ms INTEGER NOT NULL,
        PRIMARY KEY (code, login_id)
      )
    `)
  ]);
  _spellTablesReadyByDb.set(db, true);
}

function safeParseJson(raw, fallback) {
  if (raw && typeof raw === "object") return raw;
  if (typeof raw !== "string" || !raw.trim()) return fallback;
  try {
    return JSON.parse(raw) ?? fallback;
  } catch {
    return fallback;
  }
}

function normalizeGrade(raw) {
  const g = String(raw || "").trim().toLowerCase();
  return g === "p4" ? "p4" : g === "p3" ? "p3" : "";
}

function clampTier(raw) {
  const n = Math.round(Number(raw) || 2);
  return Math.max(1, Math.min(3, n));
}

function computePhaseForRoom(grade, bossHp, bossMaxHp) {
  const maxHp = Math.max(1, Number(bossMaxHp) || 1080);
  const pct = (Math.max(0, Number(bossHp) ?? maxHp) / maxHp) * 100;
  if (grade === "p4") {
    if (pct > 70) return 1;
    if (pct > 45) return 2;
    if (pct > 20) return 3;
    return 4;
  }
  if (pct > 65) return 1;
  if (pct > 30) return 2;
  return 3;
}

function generateRoomCode() {
  let code = "";
  for (let i = 0; i < 6; i += 1) {
    code += ROOM_CODE_CHARS[Math.floor(Math.random() * ROOM_CODE_CHARS.length)];
  }
  return code;
}

/**
 * Enforces strict hidden class 4D isolation:
 * - Admin / teacher / staff can access any room.
 * - Class 4D students (e.g. ts1, ts2) can ONLY access rooms explicitly targeting 4D.
 * - Non-4D students (3A-4C) can NEVER access a 4D-only room, and must match class_filter if set.
 */
export function canUserAccessSpellRoom(user, roomRow) {
  if (!user || !roomRow) return false;
  if (isStaffUser(user)) return true;

  const studentCls = String(user.class || "").trim().toUpperCase();
  if (!studentCls) return false;

  const filterList = parseClassFilterList(roomRow.class_filter);
  const targets4D = filterList.includes("4D");

  if (studentCls === "4D") {
    return targets4D;
  }
  if (targets4D && filterList.length === 1) {
    return false;
  }
  return doesRoomTargetClass(roomRow.class_filter, studentCls);
}

function appendRoomEvent(events, nextSeq, ev, nowMs) {
  const list = Array.isArray(events) ? events.slice(-18) : [];
  list.push({ ...ev, seq: nextSeq, ts: nowMs });
  return list;
}

async function resolveExpiredTelegraph(db, roomRow, nowMs = Date.now()) {
  const tel = safeParseJson(roomRow.telegraph_json, {});
  if (!tel?.active || !tel.endsAtMs || nowMs < Number(tel.endsAtMs)) {
    return { roomRow, tel };
  }

  const blocked = Boolean(tel.shieldReady) || Number(tel.power || 0) >= Number(tel.requiredPower || 2);
  let nextShield = Number(roomRow.shield_hp) || 100;
  let nextSeq = (Number(roomRow.event_seq) || 0) + 1;
  let events = safeParseJson(roomRow.events_json, []);

  if (blocked) {
    events = appendRoomEvent(events, nextSeq, { type: "charge_blocked", callout: "SHIELD UP!" }, nowMs);
  } else {
    nextShield = Math.max(15, nextShield - 24);
    events = appendRoomEvent(events, nextSeq, { type: "boss_blast", callout: "TRAP HIT!" }, nowMs);
  }

  const resolvedTel = { active: false, endsAtMs: 0, power: 0, requiredPower: 2, shieldReady: false };
  await db
    .prepare(
      "UPDATE spell_rooms SET shield_hp = ?, telegraph_json = ?, events_json = ?, event_seq = ?, updated_ms = ? WHERE code = ?"
    )
    .bind(nextShield, JSON.stringify(resolvedTel), JSON.stringify(events), nextSeq, nowMs, roomRow.code)
    .run();

  return {
    roomRow: {
      ...roomRow,
      shield_hp: nextShield,
      telegraph_json: JSON.stringify(resolvedTel),
      events_json: JSON.stringify(events),
      event_seq: nextSeq,
      updated_ms: nowMs
    },
    tel: resolvedTel
  };
}

function buildRoomSnapshotObject(roomRow, playerRows, nowMs = Date.now()) {
  const meta = CAMPAIGN_META[roomRow.grade] || CAMPAIGN_META.p3;
  const phase = Number(roomRow.phase) || 1;
  const phaseInfo = meta.phases.find((p) => p.phase === phase) || meta.phases[0];
  const telRaw = safeParseJson(roomRow.telegraph_json, {});
  const telActive = Boolean(telRaw?.active && Number(telRaw.endsAtMs) > nowMs);
  const remSec = telActive ? Math.max(0, (Number(telRaw.endsAtMs) - nowMs) / 1000) : 0;

  let maxStreak = 0;
  const players = (playerRows || []).map((p) => {
    const st = Number(p.streak) || 0;
    if (st > maxStreak) maxStreak = st;
    return {
      login_id: p.login_id,
      display_name: p.display_name,
      class_name: p.class_name,
      class_number: Number(p.class_number) || 0,
      role: p.role || "striker",
      score: Number(p.score) || 0,
      streak: st,
      max_streak: Number(p.max_streak) || 0,
      hits: Number(p.hits) || 0
    };
  });

  return {
    mode: "raid",
    code: roomRow.code,
    grade: meta.grade,
    campaignId: meta.campaignId,
    title: meta.title,
    bossName: meta.bossName,
    bossHp: Number(roomRow.boss_hp) || 0,
    bossMaxHp: Number(roomRow.boss_max_hp) || meta.baseBossHp,
    shieldHp: Number(roomRow.shield_hp) || 100,
    shieldMaxHp: Number(roomRow.shield_max_hp) || 100,
    phase,
    maxPhases: meta.phases.length,
    phaseName: phaseInfo.name,
    phaseFocus: phaseInfo.focus,
    tier: clampTier(roomRow.tier),
    classFilter: roomRow.class_filter || "",
    hostLoginId: roomRow.host_login_id,
    status: roomRow.status || "playing",
    maxStreak,
    telegraph: {
      active: telActive,
      remainingSec: Number(remSec.toFixed(2)),
      power: Number(telRaw?.power) || 0,
      requiredPower: Number(telRaw?.requiredPower) || 2,
      shieldReady: Boolean(telRaw?.shieldReady)
    },
    players,
    events: safeParseJson(roomRow.events_json, []),
    serverNowMs: nowMs
  };
}

export async function createSpellRoom(db, user, body = {}, nowMs = Date.now()) {
  await ensureSpellTables(db);
  if (!isStaffUser(user)) {
    return { status: 403, body: { ok: false, error: "Teacher or Admin access required to host a Classroom Raid." } };
  }

  const grade = normalizeGrade(body.grade) || "p3";
  const tier = clampTier(body.tier);
  const rawFilter = String(body.class_filter ?? body.classFilter ?? "").trim();
  const classFilter = normalizeClassFilter(rawFilter);
  const meta = CAMPAIGN_META[grade];

  //Opportunistically prune stale rooms (>6h)
  await db
    .prepare("DELETE FROM spell_rooms WHERE updated_ms < ?")
    .bind(nowMs - STALE_SPELL_ROOM_TTL_MS)
    .run()
    .catch(() => {});

  let code = "";
  for (let attempt = 0; attempt < 8; attempt += 1) {
    const candidate = generateRoomCode();
    const exists = await db.prepare("SELECT code FROM spell_rooms WHERE code = ?").bind(candidate).first();
    if (!exists) {
      code = candidate;
      break;
    }
  }
  if (!code) {
    return { status: 500, body: { ok: false, error: "Could not allocate a unique Room Code." } };
  }

  await db
    .prepare(
      `INSERT INTO spell_rooms
        (code, grade, tier, class_filter, host_login_id, status, phase, boss_hp, boss_max_hp, shield_hp, shield_max_hp, telegraph_json, events_json, event_seq, created_ms, updated_ms)
       VALUES (?, ?, ?, ?, ?, 'playing', 1, ?, ?, 100, 100, '{}', '[]', 0, ?, ?)`
    )
    .bind(code, grade, tier, classFilter, user.login_id, meta.baseBossHp, meta.baseBossHp, nowMs, nowMs)
    .run();

  const row = await db.prepare("SELECT * FROM spell_rooms WHERE code = ?").bind(code).first();
  const snapshot = buildRoomSnapshotObject(row, [], nowMs);

  return {
    status: 200,
    body: {
      ok: true,
      room: { code, grade, tier, phase: 1, class_filter: classFilter },
      isHost: true,
      snapshot
    }
  };
}

export async function joinSpellRoom(db, user, body = {}, nowMs = Date.now()) {
  await ensureSpellTables(db);
  const code = String(body.code || body.room || "")
    .trim()
    .toUpperCase();
  if (!/^[A-Z0-9]{6}$/.test(code)) {
    return { status: 400, body: { ok: false, error: "Invalid 6-character Room Code." } };
  }

  const roomRow = await db.prepare("SELECT * FROM spell_rooms WHERE code = ?").bind(code).first();
  if (!roomRow || roomRow.status === "ended") {
    return { status: 404, body: { ok: false, error: "Raid room not found or has ended." } };
  }

  if (!canUserAccessSpellRoom(user, roomRow)) {
    return { status: 403, body: { ok: false, error: "This Raid room is not open to your class." } };
  }

  const isHost =
    isStaffUser(user) &&
    String(roomRow.host_login_id || "").toLowerCase() === String(user.login_id || "").toLowerCase();

  let meRecord = null;
  if (!isHost) {
    const existing = await db
      .prepare("SELECT * FROM spell_players WHERE code = ? AND LOWER(login_id) = LOWER(?)")
      .bind(code, user.login_id)
      .first();

    if (existing) {
      await db
        .prepare("UPDATE spell_players SET last_seen_ms = ?, display_name = ?, class_name = ?, class_number = ? WHERE code = ? AND login_id = ?")
        .bind(
          nowMs,
          user.display_name || user.login_id,
          String(user.class || "").trim().toUpperCase(),
          Number(user.class_number) || 0,
          code,
          existing.login_id
        )
        .run();
      meRecord = existing;
    } else {
      const cntRow = await db
        .prepare("SELECT COUNT(*) AS cnt FROM spell_players WHERE code = ?")
        .bind(code)
        .first();
      const assignedRole = COOP_ROLES[(Number(cntRow?.cnt) || 0) % COOP_ROLES.length];
      const cls = String(user.class || "").trim().toUpperCase();
      const clsNum = Number(user.class_number) || 0;
      const disp = user.display_name || user.login_id;
      await db
        .prepare(
          `INSERT INTO spell_players
            (code, login_id, display_name, class_name, class_number, role, score, streak, max_streak, hits, last_seen_ms)
           VALUES (?, ?, ?, ?, ?, ?, 0, 0, 0, 0, ?)`
        )
        .bind(code, user.login_id, disp, cls, clsNum, assignedRole, nowMs)
        .run();
      meRecord = {
        login_id: user.login_id,
        display_name: disp,
        class_name: cls,
        class_number: clsNum,
        role: assignedRole,
        score: 0,
        streak: 0
      };
    }
  }

  const shared = await getSharedSpellRoomSnapshot(db, code, nowMs);
  const personalized = personalizeSpellRoomState(shared, user);
  return {
    status: 200,
    body: {
      ok: true,
      isHost,
      room: {
        code: roomRow.code,
        grade: roomRow.grade,
        tier: clampTier(roomRow.tier),
        phase: Number(roomRow.phase) || 1
      },
      me: meRecord,
      snapshot: personalized.body.snapshot
    }
  };
}

export async function getSharedSpellRoomSnapshot(db, code, nowMs = Date.now()) {
  await ensureSpellTables(db);
  const normCode = String(code || "").trim().toUpperCase();
  const rawRoom = await db.prepare("SELECT * FROM spell_rooms WHERE code = ?").bind(normCode).first();
  if (!rawRoom) {
    return { ok: false, status: 404, error: "Raid room not found." };
  }
  const { roomRow } = await resolveExpiredTelegraph(db, rawRoom, nowMs);
  const playersRes = await db
    .prepare("SELECT * FROM spell_players WHERE code = ? ORDER BY score DESC, class_number ASC")
    .bind(normCode)
    .all();

  return {
    ok: true,
    status: 200,
    roomRow: {
      code: roomRow.code,
      class_filter: roomRow.class_filter,
      host_login_id: roomRow.host_login_id
    },
    snapshot: buildRoomSnapshotObject(roomRow, playersRes?.results || [], nowMs)
  };
}

export function personalizeSpellRoomState(sharedPayload, user) {
  if (!sharedPayload || !sharedPayload.ok) {
    return {
      status: sharedPayload?.status || 404,
      body: { ok: false, error: sharedPayload?.error || "Raid room not found." }
    };
  }
  if (!canUserAccessSpellRoom(user, sharedPayload.roomRow)) {
    return {
      status: 403,
      body: { ok: false, error: "This Raid room is not open to your class." }
    };
  }
  const myLoginLower = String(user?.login_id || "").toLowerCase();
  const me = (sharedPayload.snapshot.players || []).find(
    (p) => String(p.login_id || "").toLowerCase() === myLoginLower
  );
  return {
    status: 200,
    body: {
      ok: true,
      snapshot: {
        ...sharedPayload.snapshot,
        myRole: me?.role || "striker"
      }
    }
  };
}

export async function submitSpellRoomAttempt(db, user, body = {}, nowMs = Date.now()) {
  await ensureSpellTables(db);
  const code = String(body.code || body.room || "")
    .trim()
    .toUpperCase();
  if (!/^[A-Z0-9]{6}$/.test(code)) {
    return { status: 400, body: { ok: false, error: "Invalid Room Code." } };
  }

  const rawRoom = await db.prepare("SELECT * FROM spell_rooms WHERE code = ?").bind(code).first();
  if (!rawRoom || rawRoom.status === "ended") {
    return { status: 404, body: { ok: false, error: "Raid room not found." } };
  }
  if (!canUserAccessSpellRoom(user, rawRoom)) {
    return { status: 403, body: { ok: false, error: "This Raid room is not open to your class." } };
  }

  // Enforce strict server-side P.3 vs P.4 grade isolation
  const suppliedGrade = normalizeGrade(body.grade || rawRoom.grade);
  const itemId = String(body.itemId || "").trim().toLowerCase();
  if (
    suppliedGrade !== rawRoom.grade ||
    (itemId && !itemId.startsWith(`${rawRoom.grade}-`))
  ) {
    return {
      status: 400,
      body: { ok: false, error: `Strict grade isolation error: room is locked to ${rawRoom.grade.toUpperCase()}.` }
    };
  }

  const { roomRow } = await resolveExpiredTelegraph(db, rawRoom, nowMs);
  if (roomRow.status === "victory") {
    const shared = await getSharedSpellRoomSnapshot(db, code, nowMs);
    return personalizeSpellRoomState(shared, user);
  }

  let playerRow = await db
    .prepare("SELECT * FROM spell_players WHERE code = ? AND LOWER(login_id) = LOWER(?)")
    .bind(code, user.login_id)
    .first();

  if (!playerRow) {
    await joinSpellRoom(db, user, { code }, nowMs);
    playerRow = await db
      .prepare("SELECT * FROM spell_players WHERE code = ? AND LOWER(login_id) = LOWER(?)")
      .bind(code, user.login_id)
      .first();
  }

  const role = playerRow?.role || "striker";
  const isCorrect = Boolean(body.correct);
  let nextSeq = (Number(roomRow.event_seq) || 0) + 1;
  let events = safeParseJson(roomRow.events_json, []);
  let bossHp = Number(roomRow.boss_hp) || 0;
  const bossMaxHp = Number(roomRow.boss_max_hp) || 1080;
  let shieldHp = Number(roomRow.shield_hp) || 100;
  const shieldMaxHp = Number(roomRow.shield_max_hp) || 100;
  let status = roomRow.status || "playing";
  let tel = safeParseJson(roomRow.telegraph_json, {});

  if (!isCorrect) {
    shieldHp = Math.max(20, shieldHp - 5);
    events = appendRoomEvent(events, nextSeq, { type: "shield_flash", role, callout: "SHIELD FLASH" }, nowMs);
    if (playerRow) {
      await db
        .prepare("UPDATE spell_players SET streak = 0, last_seen_ms = ? WHERE code = ? AND login_id = ?")
        .bind(nowMs, code, playerRow.login_id)
        .run();
    }
  } else {
    const dmg = Math.max(8, Math.min(110, Math.round(Number(body.damage) || 36)));
    const heal = Math.max(0, Math.min(28, Math.round(Number(body.heal) || 0)));
    const shieldBlock = Math.max(0, Math.min(3, Math.round(Number(body.shieldBlock) || 0)));
    const crit = Boolean(body.crit);
    const nextStreak = (Number(playerRow?.streak) || 0) + 1;
    const nextMaxStreak = Math.max(Number(playerRow?.max_streak) || 0, nextStreak);
    const nextScore = (Number(playerRow?.score) || 0) + dmg * 10;

    if (playerRow) {
      await db
        .prepare(
          "UPDATE spell_players SET score = ?, streak = ?, max_streak = ?, hits = hits + 1, last_seen_ms = ? WHERE code = ? AND login_id = ?"
        )
        .bind(nextScore, nextStreak, nextMaxStreak, nowMs, code, playerRow.login_id)
        .run();
    }

    if (heal > 0 && shieldHp < shieldMaxHp) {
      shieldHp = Math.min(shieldMaxHp, shieldHp + heal);
      events = appendRoomEvent(events, nextSeq, { type: "medic_heal", role, heal, callout: "SHIELD UP!" }, nowMs);
      nextSeq += 1;
    }

    if (tel?.active && shieldBlock > 0) {
      tel.power = (Number(tel.power) || 0) + shieldBlock;
      if (tel.power >= (Number(tel.requiredPower) || 2)) {
        tel = { active: false, endsAtMs: 0, power: 0, requiredPower: 2, shieldReady: true };
        events = appendRoomEvent(events, nextSeq, { type: "charge_blocked", role: "tank", callout: "SHIELD UP!" }, nowMs);
        nextSeq += 1;
      }
    }

    const prevPhase = Number(roomRow.phase) || 1;
    bossHp = Math.max(0, bossHp - dmg);
    const nextPhase = computePhaseForRoom(roomRow.grade, bossHp, bossMaxHp);

    events = appendRoomEvent(
      events,
      nextSeq,
      {
        type: crit ? "crit_hit" : "player_hit",
        role,
        crit,
        dmg,
        callout: String(body.callout || (crit ? "CRIT!" : `-${dmg}`)).slice(0, 22)
      },
      nowMs
    );

    if (bossHp <= 0) {
      status = "victory";
      tel = { active: false, endsAtMs: 0, power: 0, requiredPower: 2, shieldReady: false };
      nextSeq += 1;
      events = appendRoomEvent(
        events,
        nextSeq,
        {
          type: "boss_defeated",
          campaignId: CAMPAIGN_META[roomRow.grade]?.campaignId,
          callout: "PHASE BREAK!"
        },
        nowMs
      );
    } else if (nextPhase !== prevPhase) {
      nextSeq += 1;
      events = appendRoomEvent(
        events,
        nextSeq,
        {
          type: "phase_break",
          campaignId: CAMPAIGN_META[roomRow.grade]?.campaignId,
          phase: nextPhase,
          callout: "PHASE BREAK!"
        },
        nowMs
      );
      // Automatically open a 5-second telegraphed charge interrupt on Phase 2 (P.3) or Phase 3 (P.4)
      const chargeTargetPhase = roomRow.grade === "p4" ? 3 : 2;
      if (nextPhase === chargeTargetPhase) {
        const playerCnt = await db
          .prepare("SELECT COUNT(*) AS cnt FROM spell_players WHERE code = ?")
          .bind(code)
          .first();
        const reqPower = Math.max(1, Math.min(4, Math.ceil((Number(playerCnt?.cnt) || 1) * 0.4)));
        tel = {
          active: true,
          endsAtMs: nowMs + 5000,
          power: 0,
          requiredPower: reqPower,
          shieldReady: false
        };
        nextSeq += 1;
        events = appendRoomEvent(events, nextSeq, { type: "telegraph_start", callout: "BOSS CHARGE!" }, nowMs);
      }
    }

    await db
      .prepare(
        `UPDATE spell_rooms
         SET boss_hp = ?, shield_hp = ?, phase = ?, status = ?, telegraph_json = ?, events_json = ?, event_seq = ?, updated_ms = ?
         WHERE code = ?`
      )
      .bind(bossHp, shieldHp, nextPhase, status, JSON.stringify(tel), JSON.stringify(events), nextSeq, nowMs, code)
      .run();

    const shared = await getSharedSpellRoomSnapshot(db, code, nowMs);
    return personalizeSpellRoomState(shared, user);
  }

  await db
    .prepare(
      "UPDATE spell_rooms SET shield_hp = ?, events_json = ?, event_seq = ?, updated_ms = ? WHERE code = ?"
    )
    .bind(shieldHp, JSON.stringify(events), nextSeq, nowMs, code)
    .run();

  const shared = await getSharedSpellRoomSnapshot(db, code, nowMs);
  return personalizeSpellRoomState(shared, user);
}

export async function controlSpellRoom(db, user, body = {}, nowMs = Date.now()) {
  await ensureSpellTables(db);
  if (!isStaffUser(user)) {
    return { status: 403, body: { ok: false, error: "Teacher or Admin access required." } };
  }
  const code = String(body.code || body.room || "")
    .trim()
    .toUpperCase();
  const roomRow = await db.prepare("SELECT * FROM spell_rooms WHERE code = ?").bind(code).first();
  if (!roomRow) {
    return { status: 404, body: { ok: false, error: "Raid room not found." } };
  }

  const action = String(body.action || "").trim().toLowerCase();
  let nextSeq = (Number(roomRow.event_seq) || 0) + 1;
  let events = safeParseJson(roomRow.events_json, []);

  if (action === "set_tier") {
    const tier = clampTier(body.tier);
    await db
      .prepare("UPDATE spell_rooms SET tier = ?, updated_ms = ? WHERE code = ?")
      .bind(tier, nowMs, code)
      .run();
  } else if (action === "trigger_telegraph") {
    const tel = {
      active: true,
      endsAtMs: nowMs + 5000,
      power: 0,
      requiredPower: 2,
      shieldReady: false
    };
    events = appendRoomEvent(events, nextSeq, { type: "telegraph_start", callout: "BOSS CHARGE!" }, nowMs);
    await db
      .prepare("UPDATE spell_rooms SET telegraph_json = ?, events_json = ?, event_seq = ?, updated_ms = ? WHERE code = ?")
      .bind(JSON.stringify(tel), JSON.stringify(events), nextSeq, nowMs, code)
      .run();
  } else if (action === "reset") {
    const meta = CAMPAIGN_META[roomRow.grade] || CAMPAIGN_META.p3;
    await db
      .prepare(
        "UPDATE spell_rooms SET status = 'playing', phase = 1, boss_hp = ?, boss_max_hp = ?, shield_hp = 100, telegraph_json = '{}', events_json = '[]', event_seq = 0, updated_ms = ? WHERE code = ?"
      )
      .bind(meta.baseBossHp, meta.baseBossHp, nowMs, code)
      .run();
  }

  const shared = await getSharedSpellRoomSnapshot(db, code, nowMs);
  return personalizeSpellRoomState(shared, user);
}
