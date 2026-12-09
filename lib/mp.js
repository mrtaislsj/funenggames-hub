// Drop-in Cloudflare Worker + D1 Multiplayer Room Module for funenggames-hub
// Copy this file to: funenggames-hub/lib/mp.js
// Works on Cloudflare Workers + D1 (enggames-db) with ZERO Durable Objects or external services.

let mpTablesReady = false;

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
        updated_at INTEGER NOT NULL,
        PRIMARY KEY (room_code, player_id)
      )
    `)
  ]);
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
      "SELECT player_id, player_name, class_name, attorney_class, score, streak, hp, round_status FROM mp_players WHERE room_code = ? ORDER BY score DESC, updated_at ASC"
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
      roundStatus: p.round_status
    }))
  };
}

export async function mpPing() {
  return { status: 200, body: { ok: true, engine: "funeng-d1-mp-v1" } };
}

export async function mpCreateRoom(db, user, { game = "cross-exam-chronicles", attorneyClass = "literalist" } = {}) {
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
  await db.batch([
    db
      .prepare("INSERT INTO mp_rooms (room_code, game, host_id, status, question_index, updated_at) VALUES (?, ?, ?, 'lobby', 0, ?)")
      .bind(roomCode, game, user.login_id, now),
    db
      .prepare(
        "INSERT INTO mp_players (room_code, player_id, player_name, class_name, attorney_class, score, streak, hp, round_status, updated_at) VALUES (?, ?, ?, ?, ?, 0, 0, 100, 'ready', ?)"
      )
      .bind(roomCode, user.login_id, name, user.class || "", attorneyClass, now)
  ]);

  const room = await loadRoomState(db, roomCode);
  return { status: 200, body: { ok: true, room } };
}

export async function mpJoinRoom(db, user, { roomCode = "", attorneyClass = "literalist" } = {}) {
  await ensureMpTables(db);
  const code = String(roomCode).trim().toUpperCase();
  const room = await db.prepare("SELECT room_code, status FROM mp_rooms WHERE room_code = ?").bind(code).first();
  if (!room) {
    return { status: 404, body: { ok: false, error: `Room "${code}" not found.` } };
  }

  const now = Date.now();
  const name = user.display_name || user.full_name || user.login_id;
  const initStatus = room.status === "playing" ? "hunting" : "ready";

  await db
    .prepare(
      `INSERT INTO mp_players (room_code, player_id, player_name, class_name, attorney_class, score, streak, hp, round_status, updated_at)
       VALUES (?, ?, ?, ?, ?, 0, 0, 100, ?, ?)
       ON CONFLICT(room_code, player_id) DO UPDATE SET attorney_class = excluded.attorney_class, updated_at = excluded.updated_at`
    )
    .bind(code, user.login_id, name, user.class || "", attorneyClass, initStatus, now)
    .run();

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
  await db.batch([
    db.prepare("UPDATE mp_rooms SET status = 'playing', question_index = 0, updated_at = ? WHERE room_code = ?").bind(now, code),
    db.prepare("UPDATE mp_players SET score = 0, streak = 0, hp = 100, round_status = 'hunting', updated_at = ? WHERE room_code = ?").bind(now, code)
  ]);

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
    const total = Number(body.totalQuestions) || 13;
    if (nextIdx >= total) {
      await db.prepare("UPDATE mp_rooms SET status = 'finished', updated_at = ? WHERE room_code = ?").bind(now, code).run();
    } else {
      await db.batch([
        db.prepare("UPDATE mp_rooms SET question_index = ?, updated_at = ? WHERE room_code = ?").bind(nextIdx, now, code),
        db.prepare("UPDATE mp_players SET round_status = 'hunting', updated_at = ? WHERE room_code = ? AND round_status != 'mistrial'").bind(now, code)
      ]);
    }
  } else {
    const scoreDelta = Math.max(0, Math.min(800, Math.round(Number(body.scoreDelta) || 0)));
    const streak = Math.max(0, Math.min(20, Math.round(Number(body.streak) || 0)));
    const hp = Math.max(0, Math.min(100, Math.round(Number(body.hp) || 100)));
    const roundStatus = ["hunting", "unlocked", "solved", "mistrial"].includes(body.roundStatus)
      ? body.roundStatus
      : "hunting";

    await db.batch([
      db
        .prepare("UPDATE mp_players SET score = score + ?, streak = ?, hp = ?, round_status = ?, updated_at = ? WHERE room_code = ? AND player_id = ?")
        .bind(scoreDelta, streak, hp, roundStatus, now, code, user.login_id),
      db.prepare("UPDATE mp_rooms SET updated_at = ? WHERE room_code = ?").bind(now, code)
    ]);
  }

  const full = await loadRoomState(db, code);
  return { status: 200, body: { ok: true, room: full } };
}
