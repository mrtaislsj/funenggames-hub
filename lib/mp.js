// Drop-in Cloudflare Worker + D1 Multiplayer Room Module for funenggames-hub
// Copy this file to: funenggames-hub/lib/mp.js
// Works on Cloudflare Workers + D1 (enggames-db) with ZERO Durable Objects or external services.

let mpTablesReady = false;

function parseMetaJson(raw) {
  if (!raw || typeof raw !== "string") return {};
  try {
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === "object" && !Array.isArray(parsed) ? parsed : {};
  } catch {
    return {};
  }
}

function sanitizeMetaJson(meta) {
  if (!meta || typeof meta !== "object" || Array.isArray(meta)) return "{}";
  try {
    const serialized = JSON.stringify(meta);
    return serialized.length <= 2048 ? serialized : "{}";
  } catch {
    return "{}";
  }
}

async function ensureMpTables(db) {
  if (mpTablesReady) return;
  await db.batch([
    db.prepare(`
      CREATE TABLE IF NOT EXISTS mp_rooms (
        room_code TEXT PRIMARY KEY,
        game TEXT NOT NULL,
        host_id TEXT NOT NULL,
        status TEXT NOT NULL DEFAULT 'lobby',
        question_index INTEGER NOT NULL DEFAULT 0,
        updated_at INTEGER NOT NULL
      )
    `),
    db.prepare(`
      CREATE TABLE IF NOT EXISTS mp_players (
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
    `)
  ]);
  try {
    await db.prepare("ALTER TABLE mp_players ADD COLUMN meta_json TEXT DEFAULT '{}'").run();
  } catch {
    // Column already exists
  }
  mpTablesReady = true;
}

function generateRoomCode() {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let code = "";
  for (let i = 0; i < 4; i++) code += chars[Math.floor(Math.random() * chars.length)];
  return code;
}

async function loadRoomState(db, roomCode) {
  const room = await db
    .prepare("SELECT room_code, game, host_id, status, question_index FROM mp_rooms WHERE room_code = ?")
    .bind(roomCode)
    .first();
  if (!room) return null;

  const { results } = await db
    .prepare(
      "SELECT player_id, player_name, class_name, attorney_class, score, streak, hp, round_status, meta_json FROM mp_players WHERE room_code = ? ORDER BY score DESC, updated_at ASC"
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
      meta: parseMetaJson(p.meta_json)
    }))
  };
}

export async function mpPing() {
  return { status: 200, body: { ok: true, engine: "funeng-d1-mp-v1" } };
}

export async function mpCreateRoom(db, user, { game = "cross-exam-chronicles", attorneyClass = "literalist", meta = null } = {}) {
  await ensureMpTables(db);
  const now = Date.now();
  // Clean up stale rooms older than 6 hours
  const cutoff = now - 6 * 3600 * 1000;
  await db.batch([
    db.prepare("DELETE FROM mp_players WHERE room_code IN (SELECT room_code FROM mp_rooms WHERE updated_at < ?)").bind(cutoff),
    db.prepare("DELETE FROM mp_rooms WHERE updated_at < ?").bind(cutoff)
  ]);

  let roomCode = generateRoomCode();
  for (let attempt = 0; attempt < 5; attempt++) {
    const exists = await db.prepare("SELECT 1 FROM mp_rooms WHERE room_code = ?").bind(roomCode).first();
    if (!exists) break;
    roomCode = generateRoomCode();
  }

  const name = user.display_name || user.full_name || user.login_id;
  const metaJson = sanitizeMetaJson(meta);
  await db.batch([
    db
      .prepare("INSERT INTO mp_rooms (room_code, game, host_id, status, question_index, updated_at) VALUES (?, ?, ?, 'lobby', 0, ?)")
      .bind(roomCode, game, user.login_id, now),
    db
      .prepare(
        "INSERT INTO mp_players (room_code, player_id, player_name, class_name, attorney_class, score, streak, hp, round_status, meta_json, updated_at) VALUES (?, ?, ?, ?, ?, 0, 0, 100, 'ready', ?, ?)"
      )
      .bind(roomCode, user.login_id, name, user.class || "", attorneyClass, metaJson, now)
  ]);

  const room = await loadRoomState(db, roomCode);
  return { status: 200, body: { ok: true, room } };
}

export async function mpJoinRoom(db, user, { roomCode = "", attorneyClass = "literalist", meta = null } = {}) {
  await ensureMpTables(db);
  const code = String(roomCode).trim().toUpperCase();
  const room = await db.prepare("SELECT room_code, game, status FROM mp_rooms WHERE room_code = ?").bind(code).first();
  if (!room) {
    return { status: 404, body: { ok: false, error: `Room "${code}" not found.` } };
  }

  if (room.game === "4au6-monster-museum") {
    const existing = await db
      .prepare("SELECT 1 FROM mp_players WHERE room_code = ? AND player_id = ?")
      .bind(code, user.login_id)
      .first();
    if (!existing) {
      const countRow = await db
        .prepare("SELECT COUNT(*) AS cnt FROM mp_players WHERE room_code = ?")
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
  const metaJson = hasMeta ? sanitizeMetaJson(meta) : "{}";

  if (hasMeta) {
    await db
      .prepare(
        `INSERT INTO mp_players (room_code, player_id, player_name, class_name, attorney_class, score, streak, hp, round_status, meta_json, updated_at)
         VALUES (?, ?, ?, ?, ?, 0, 0, 100, ?, ?, ?)
         ON CONFLICT(room_code, player_id) DO UPDATE SET attorney_class = excluded.attorney_class, meta_json = excluded.meta_json, updated_at = excluded.updated_at`
      )
      .bind(code, user.login_id, name, user.class || "", attorneyClass, initStatus, metaJson, now)
      .run();
  } else {
    await db
      .prepare(
        `INSERT INTO mp_players (room_code, player_id, player_name, class_name, attorney_class, score, streak, hp, round_status, meta_json, updated_at)
         VALUES (?, ?, ?, ?, ?, 0, 0, 100, ?, '{}', ?)
         ON CONFLICT(room_code, player_id) DO UPDATE SET attorney_class = excluded.attorney_class, updated_at = excluded.updated_at`
      )
      .bind(code, user.login_id, name, user.class || "", attorneyClass, initStatus, now)
      .run();
  }

  await db.prepare("UPDATE mp_rooms SET updated_at = ? WHERE room_code = ?").bind(now, code).run();
  const full = await loadRoomState(db, code);
  return { status: 200, body: { ok: true, room: full } };
}

export async function mpStartRoom(db, user, { roomCode = "" } = {}) {
  await ensureMpTables(db);
  const code = String(roomCode).trim().toUpperCase();
  const room = await db.prepare("SELECT host_id FROM mp_rooms WHERE room_code = ?").bind(code).first();
  if (!room) return { status: 404, body: { ok: false, error: "Room not found." } };
  if (room.host_id !== user.login_id) return { status: 403, body: { ok: false, error: "Only the room host can start." } };

  const now = Date.now();
  const { results: existingPlayers } = await db
    .prepare("SELECT player_id, meta_json FROM mp_players WHERE room_code = ?")
    .bind(code)
    .all();

  const statements = [
    db.prepare("UPDATE mp_rooms SET status = 'playing', question_index = 0, updated_at = ? WHERE room_code = ?").bind(now, code),
    db.prepare("UPDATE mp_players SET score = 0, streak = 0, hp = 100, round_status = 'hunting', updated_at = ? WHERE room_code = ?").bind(now, code)
  ];

  for (const row of existingPlayers || []) {
    const prev = parseMetaJson(row.meta_json);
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
          .prepare("UPDATE mp_players SET meta_json = ? WHERE room_code = ? AND player_id = ?")
          .bind(sanitizeMetaJson(resetMeta), code, row.player_id)
      );
    }
  }

  await db.batch(statements);

  const full = await loadRoomState(db, code);
  return { status: 200, body: { ok: true, room: full } };
}

export async function mpGetState(db, roomCode = "") {
  await ensureMpTables(db);
  const code = String(roomCode).trim().toUpperCase();
  const full = await loadRoomState(db, code);
  if (!full) return { status: 404, body: { ok: false, error: "Room not found." } };
  return { status: 200, body: { ok: true, room: full } };
}

export async function mpAction(db, user, body = {}) {
  await ensureMpTables(db);
  const code = String(body.roomCode || "").trim().toUpperCase();
  const room = await db.prepare("SELECT host_id, question_index FROM mp_rooms WHERE room_code = ?").bind(code).first();
  if (!room) return { status: 404, body: { ok: false, error: "Room not found." } };

  const now = Date.now();

  if (body.advanceQuestion) {
    if (room.host_id !== user.login_id) {
      return { status: 403, body: { ok: false, error: "Only host can advance the room." } };
    }
    const nextIdx = room.question_index + 1;
    const total = Math.max(1, Math.min(50, Number(body.totalQuestions) || 13));
    if (nextIdx >= total) {
      await db.prepare("UPDATE mp_rooms SET status = 'finished', updated_at = ? WHERE room_code = ?").bind(now, code).run();
    } else {
      await db.batch([
        db.prepare("UPDATE mp_rooms SET question_index = ?, updated_at = ? WHERE room_code = ?").bind(nextIdx, now, code),
        db.prepare("UPDATE mp_players SET round_status = 'hunting', updated_at = ? WHERE room_code = ? AND round_status != 'mistrial'").bind(now, code)
      ]);
    }
  } else {
    const scoreDelta = Math.max(0, Math.min(1200, Math.round(Number(body.scoreDelta) || 0)));
    const streak = Math.max(0, Math.min(50, Math.round(Number(body.streak) || 0)));
    const hp = Math.max(0, Math.min(100, Math.round(body.hp === undefined ? 100 : Number(body.hp))));
    const allowedStatuses = ["hunting", "unlocked", "solved", "mistrial", "missed", "mounted"];
    const roundStatus = allowedStatuses.includes(body.roundStatus) ? body.roundStatus : "hunting";
    const hasMeta = body.meta && typeof body.meta === "object" && !Array.isArray(body.meta);

    const playerStmt = hasMeta
      ? db
          .prepare("UPDATE mp_players SET score = score + ?, streak = ?, hp = ?, round_status = ?, meta_json = ?, updated_at = ? WHERE room_code = ? AND player_id = ?")
          .bind(scoreDelta, streak, hp, roundStatus, sanitizeMetaJson(body.meta), now, code, user.login_id)
      : db
          .prepare("UPDATE mp_players SET score = score + ?, streak = ?, hp = ?, round_status = ?, updated_at = ? WHERE room_code = ? AND player_id = ?")
          .bind(scoreDelta, streak, hp, roundStatus, now, code, user.login_id);

    await db.batch([
      playerStmt,
      db.prepare("UPDATE mp_rooms SET updated_at = ? WHERE room_code = ?").bind(now, code)
    ]);
  }

  const full = await loadRoomState(db, code);
  return { status: 200, body: { ok: true, room: full } };
}
