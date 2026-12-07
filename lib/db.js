import {
  canUserAccessGame,
  GAMES_BY_FOLDER,
  GAMES_CATALOG,
  getStudentGender,
  SHOP_BY_ID,
  pickDailyQuestFolder
} from "./catalog.js";

export const COOLDOWN_SECONDS = 30;
export const MAX_DAILY_POINTS_PER_GAME = 120;
export const DAILY_CHECKIN_POINTS = 5;
export const DAILY_STREAK_MILESTONE_POINTS = 15;

export function getHkDateInfo(nowMs = Date.now()) {
  const hkMs = nowMs + 8 * 3600 * 1000;
  const todayHk = new Date(hkMs).toISOString().slice(0, 10);
  const yesterdayHk = new Date(hkMs - 86400 * 1000).toISOString().slice(0, 10);
  const hkMidnightUtcMs = Date.parse(`${todayHk}T00:00:00+08:00`);
  const hkDayStartUtc = new Date(hkMidnightUtcMs).toISOString().slice(0, 19).replace("T", " ");
  return { todayHk, yesterdayHk, hkDayStartUtc };
}

export async function ensureHubTables(db) {
  const check = await db
    .prepare(
      "SELECT COUNT(*) AS cnt FROM sqlite_master WHERE type = 'table' AND name IN ('score_logs', 'user_profiles', 'user_inventory', 'game_progress', 'game_settings')"
    )
    .first();

  if ((check?.cnt ?? 0) < 5) {
    await db.batch([
      db.prepare(`
        CREATE TABLE IF NOT EXISTS score_logs (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          login_id TEXT NOT NULL,
          game TEXT NOT NULL,
          score INTEGER NOT NULL DEFAULT 0,
          points_awarded INTEGER NOT NULL,
          run_id TEXT,
          created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
          UNIQUE(login_id, run_id)
        )
      `),
      db.prepare(`
        CREATE TABLE IF NOT EXISTS user_profiles (
          login_id TEXT PRIMARY KEY,
          streak_days INTEGER NOT NULL DEFAULT 0,
          last_login_date TEXT,
          equipped_avatar TEXT NOT NULL DEFAULT 'rookie',
          equipped_frame TEXT NOT NULL DEFAULT 'none',
          equipped_title TEXT NOT NULL DEFAULT 'title_none',
          equipped_vehicle TEXT,
          equipped_pet TEXT,
          equipped_gadget TEXT,
          updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
        )
      `),
      db.prepare(`
        CREATE TABLE IF NOT EXISTS user_inventory (
          login_id TEXT NOT NULL,
          item_id TEXT NOT NULL,
          purchased_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
          PRIMARY KEY (login_id, item_id)
        )
      `),
      db.prepare(`
        CREATE TABLE IF NOT EXISTS game_progress (
          login_id TEXT NOT NULL,
          game TEXT NOT NULL,
          best_score INTEGER NOT NULL DEFAULT 0,
          play_count INTEGER NOT NULL DEFAULT 0,
          completed_count INTEGER NOT NULL DEFAULT 0,
          last_played_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
          PRIMARY KEY (login_id, game)
        )
      `),
      db.prepare(`
        CREATE TABLE IF NOT EXISTS game_settings (
          game TEXT PRIMARY KEY,
          pinned INTEGER NOT NULL DEFAULT 0,
          locked INTEGER NOT NULL DEFAULT 0,
          updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
        )
      `)
    ]);
  }

  // Safely migrate existing production user_profiles tables to add 3 showroom display slots
  const colsRes = await db.prepare("PRAGMA table_info(user_profiles)").all();
  const colNames = new Set((colsRes.results || []).map((c) => c.name));
  for (const col of ["equipped_vehicle", "equipped_pet", "equipped_gadget"]) {
    if (!colNames.has(col)) {
      try {
        await db.prepare(`ALTER TABLE user_profiles ADD COLUMN ${col} TEXT`).run();
      } catch {
        // Ignore concurrent migration race
      }
    }
  }
}

export async function getUserProfile(db, loginId) {
  await db.prepare("INSERT OR IGNORE INTO user_profiles (login_id) VALUES (?)").bind(loginId).run();
  const profile = await db
    .prepare(
      `SELECT login_id, streak_days, last_login_date,
              equipped_avatar, equipped_frame, equipped_title,
              equipped_vehicle, equipped_pet, equipped_gadget
       FROM user_profiles WHERE LOWER(login_id) = LOWER(?)`
    )
    .bind(loginId)
    .first();
  return (
    profile || {
      login_id: loginId,
      streak_days: 0,
      last_login_date: null,
      equipped_avatar: "rookie",
      equipped_frame: "none",
      equipped_title: "title_none",
      equipped_vehicle: null,
      equipped_pet: null,
      equipped_gadget: null
    }
  );
}

export async function recordDailyCheckIn(db, user, nowMs = Date.now()) {
  const { todayHk, yesterdayHk } = getHkDateInfo(nowMs);
  const profile = await getUserProfile(db, user.login_id);

  if (profile.last_login_date === todayHk) {
    return { profile, streakAwardedToday: 0, points: user.points ?? 0 };
  }

  const nextStreak = profile.last_login_date === yesterdayHk ? (profile.streak_days || 0) + 1 : 1;
  const bonus = nextStreak % 7 === 0 ? DAILY_STREAK_MILESTONE_POINTS : DAILY_CHECKIN_POINTS;
  const checkInRunId = `daily-checkin-${todayHk}`;

  const guard = await db
    .prepare("INSERT OR IGNORE INTO score_logs (login_id, game, score, points_awarded, run_id) VALUES (?, '_daily_checkin', 0, ?, ?)")
    .bind(user.login_id, bonus, checkInRunId)
    .run();

  if (!guard.meta || guard.meta.changes === 0) {
    const refreshed = await getUserProfile(db, user.login_id);
    const freshUser = await db.prepare("SELECT points FROM users WHERE LOWER(login_id) = LOWER(?)").bind(user.login_id).first();
    return { profile: refreshed, streakAwardedToday: 0, points: freshUser?.points ?? user.points ?? 0 };
  }

  const [, , updatedUser] = await db.batch([
    db
      .prepare(
        "UPDATE user_profiles SET streak_days = ?, last_login_date = ?, updated_at = CURRENT_TIMESTAMP WHERE LOWER(login_id) = LOWER(?)"
      )
      .bind(nextStreak, todayHk, user.login_id),
    db.prepare("UPDATE users SET points = COALESCE(points, 0) + ? WHERE LOWER(login_id) = LOWER(?)").bind(bonus, user.login_id),
    db.prepare("SELECT points FROM users WHERE LOWER(login_id) = LOWER(?)").bind(user.login_id)
  ]);

  const updatedProfile = { ...profile, streak_days: nextStreak, last_login_date: todayHk };
  return {
    profile: updatedProfile,
    streakAwardedToday: bonus,
    points: updatedUser.results?.[0]?.points ?? (user.points ?? 0) + bonus
  };
}

export async function getGameSettingsMap(db) {
  const { results } = await db.prepare("SELECT game, pinned, locked FROM game_settings").all();
  const map = new Map();
  const lockedSet = new Set();
  for (const row of results || []) {
    const pinned = Boolean(row.pinned);
    const locked = Boolean(row.locked);
    map.set(row.game, { pinned, locked });
    if (locked) {
      lockedSet.add(row.game);
    }
  }
  return { map, lockedSet };
}

export async function isGameLockedForUser(db, gameFolder, userRole) {
  if ((userRole || "").toLowerCase() === "admin") {
    return false;
  }
  const row = await db.prepare("SELECT locked FROM game_settings WHERE game = ?").bind(gameFolder).first();
  return Boolean(row && row.locked);
}

export async function getUserOwnedIds(db, loginId) {
  const { results } = await db
    .prepare("SELECT item_id FROM user_inventory WHERE LOWER(login_id) = LOWER(?)")
    .bind(loginId)
    .all();
  const set = new Set();
  for (const row of results || []) {
    set.add(row.item_id);
  }
  return Array.from(set);
}

export async function getHubBootstrap(db, user, nowMs = Date.now()) {
  await ensureHubTables(db);
  const { todayHk } = getHkDateInfo(nowMs);
  const { profile, streakAwardedToday, points } = await recordDailyCheckIn(db, user, nowMs);
  const [{ map: settingsMap, lockedSet }, progressRes, ownedIds] = await Promise.all([
    getGameSettingsMap(db),
    db
      .prepare("SELECT game, best_score, play_count, completed_count FROM game_progress WHERE LOWER(login_id) = LOWER(?)")
      .bind(user.login_id)
      .all(),
    getUserOwnedIds(db, user.login_id)
  ]);

  const progressMap = new Map();
  for (const row of progressRes.results || []) {
    progressMap.set(row.game, row);
  }

  const dailyQuestFolder = pickDailyQuestFolder(todayHk, lockedSet, user);
  const games = GAMES_CATALOG.map((g) => {
    const settings = settingsMap.get(g.folder) || { pinned: false, locked: false };
    const prog = progressMap.get(g.folder);
    return {
      ...g,
      pinned: settings.pinned,
      locked: settings.locked,
      accessible: canUserAccessGame(user, g),
      isDailyQuest: g.folder === dailyQuestFolder,
      completed: Boolean(prog && prog.completed_count > 0),
      bestScore: prog?.best_score ?? 0,
      plays: prog?.play_count ?? 0
    };
  });

  return {
    user: {
      ...user,
      points,
      gender: getStudentGender(user.class, user.class_number, user.role),
      streak_days: profile.streak_days,
      equipped_vehicle: profile.equipped_vehicle || null,
      equipped_pet: profile.equipped_pet || null,
      equipped_gadget: profile.equipped_gadget || null,
      hasEmperorCrown: ownedIds.includes("emperor_crown")
    },
    streakAwardedToday,
    todayHk,
    dailyQuestFolder,
    games,
    ownedIds
  };
}

export async function awardGamePoints(db, user, payload, nowMs = Date.now()) {
  await ensureHubTables(db);
  const { game, points, score, runId, kind } = payload;

  const gameDef = GAMES_BY_FOLDER[game];
  if (!gameDef) {
    return { status: 400, body: { ok: false, error: "Unknown game." } };
  }
  if (!canUserAccessGame(user, gameDef)) {
    return { status: 403, body: { ok: false, error: "Class 3A can only play 3A games." } };
  }

  const { map: settingsMap, lockedSet } = await getGameSettingsMap(db);
  const isAdmin = (user.role || "").toLowerCase() === "admin";
  if (settingsMap.get(game)?.locked && !isAdmin) {
    return { status: 403, body: { ok: false, error: "This game is currently locked by your teacher." } };
  }

  if (runId) {
    const existing = await db
      .prepare("SELECT points_awarded FROM score_logs WHERE LOWER(login_id) = LOWER(?) AND run_id = ?")
      .bind(user.login_id, runId)
      .first();
    if (existing) {
      return {
        status: 200,
        body: { ok: true, duplicate: true, pointsAwarded: 0, points: user.points ?? 0 }
      };
    }
  }

  const completedDelta = kind === "practice" ? 0 : 1;
  await db
    .prepare(
      `INSERT INTO game_progress (login_id, game, best_score, play_count, completed_count, last_played_at)
       VALUES (?, ?, ?, 1, ?, CURRENT_TIMESTAMP)
       ON CONFLICT(login_id, game) DO UPDATE SET
         best_score = MAX(game_progress.best_score, excluded.best_score),
         play_count = game_progress.play_count + 1,
         completed_count = game_progress.completed_count + excluded.completed_count,
         last_played_at = CURRENT_TIMESTAMP`
    )
    .bind(user.login_id, game, score, completedDelta)
    .run();

  const { todayHk, hkDayStartUtc } = getHkDateInfo(nowMs);

  const lastSubmission = await db
    .prepare(
      "SELECT created_at FROM score_logs WHERE LOWER(login_id) = LOWER(?) AND game = ? AND points_awarded > 0 ORDER BY id DESC LIMIT 1"
    )
    .bind(user.login_id, game)
    .first();

  if (lastSubmission?.created_at) {
    const lastMs = Date.parse(`${lastSubmission.created_at.replace(" ", "T")}Z`);
    const elapsedMs = nowMs - lastMs;
    if (Number.isFinite(lastMs) && elapsedMs >= 0 && elapsedMs < COOLDOWN_SECONDS * 1000) {
      const retryAfterSeconds = Math.max(1, Math.ceil((COOLDOWN_SECONDS * 1000 - elapsedMs) / 1000));
      return {
        status: 429,
        body: {
          ok: false,
          cooldown: true,
          retryAfterSeconds,
          points: user.points ?? 0,
          error: `Please wait ${retryAfterSeconds}s before submitting another score for this game.`
        }
      };
    }
  }

  const earnedTodayRow = await db
    .prepare(
      "SELECT COALESCE(SUM(points_awarded), 0) AS total FROM score_logs WHERE LOWER(login_id) = LOWER(?) AND game = ? AND created_at >= ?"
    )
    .bind(user.login_id, game, hkDayStartUtc)
    .first();

  const earnedToday = earnedTodayRow?.total ?? 0;
  const remainingDaily = Math.max(0, MAX_DAILY_POINTS_PER_GAME - earnedToday);

  if (remainingDaily === 0) {
    return {
      status: 200,
      body: {
        ok: true,
        capped: true,
        pointsAwarded: 0,
        points: user.points ?? 0,
        message: "Daily coin limit reached for this game — try another game!"
      }
    };
  }

  if (kind === "practice") {
    const practiceTodayRow = await db
      .prepare(
        "SELECT COUNT(*) AS cnt FROM score_logs WHERE LOWER(login_id) = LOWER(?) AND created_at >= ? AND run_id LIKE '%-practice-%'"
      )
      .bind(user.login_id, hkDayStartUtc)
      .first();
    if ((practiceTodayRow?.cnt ?? 0) >= 5) {
      return {
        status: 200,
        body: {
          ok: true,
          capped: true,
          pointsAwarded: 0,
          points: user.points ?? 0,
          message: "Daily practice bonus limit reached — finish games for full rewards!"
        }
      };
    }
  }

  const baseCap = kind === "practice" ? 10 : 30;
  let awarded = Math.min(points, baseCap);
  let dailyQuestBonus = false;

  const dailyQuestFolder = pickDailyQuestFolder(todayHk, lockedSet, user);
  if (kind !== "practice" && game === dailyQuestFolder) {
    const dqMarkerRunId = `dq-${todayHk}-${game}`;
    const dqInsert = await db
      .prepare("INSERT OR IGNORE INTO score_logs (login_id, game, score, points_awarded, run_id) VALUES (?, ?, 0, 0, ?)")
      .bind(user.login_id, `_dq_${game}`, dqMarkerRunId)
      .run();
    if (dqInsert.meta && dqInsert.meta.changes > 0) {
      awarded *= 2;
      dailyQuestBonus = true;
    }
  }

  awarded = Math.min(awarded, remainingDaily);

  const insertResult = await db
    .prepare("INSERT OR IGNORE INTO score_logs (login_id, game, score, points_awarded, run_id) VALUES (?, ?, ?, ?, ?)")
    .bind(user.login_id, game, score, awarded, runId)
    .run();

  if (runId && (!insertResult.meta || insertResult.meta.changes === 0)) {
    return {
      status: 200,
      body: { ok: true, duplicate: true, pointsAwarded: 0, points: user.points ?? 0 }
    };
  }

  const [, updatedUserResult] = await db.batch([
    db.prepare("UPDATE users SET points = COALESCE(points, 0) + ? WHERE LOWER(login_id) = LOWER(?)").bind(
      awarded,
      user.login_id
    ),
    db.prepare("SELECT points FROM users WHERE LOWER(login_id) = LOWER(?)").bind(user.login_id)
  ]);

  const updatedPoints = updatedUserResult.results?.[0]?.points ?? (user.points ?? 0) + awarded;
  return {
    status: 200,
    body: {
      ok: true,
      duplicate: false,
      dailyQuestBonus,
      pointsAwarded: awarded,
      points: updatedPoints
    }
  };
}

const SLOT_COLUMN_MAP = {
  vehicle: "equipped_vehicle",
  pet: "equipped_pet",
  gadget: "equipped_gadget"
};

export async function buyShopItem(db, user, itemId) {
  await ensureHubTables(db);
  const item = SHOP_BY_ID[itemId];
  if (!item || item.price <= 0) {
    return { status: 400, body: { ok: false, error: "Invalid shop item." } };
  }

  const existing = await db
    .prepare("SELECT 1 FROM user_inventory WHERE LOWER(login_id) = LOWER(?) AND item_id = ?")
    .bind(user.login_id, itemId)
    .first();
  if (existing) {
    return { status: 409, body: { ok: false, error: "You already own this item!" } };
  }

  const deduct = await db
    .prepare("UPDATE users SET points = COALESCE(points, 0) - ? WHERE LOWER(login_id) = LOWER(?) AND COALESCE(points, 0) >= ?")
    .bind(item.price, user.login_id, item.price)
    .run();

  if (!deduct.meta || deduct.meta.changes === 0) {
    return { status: 400, body: { ok: false, error: "Not enough coins yet!" } };
  }

  await db
    .prepare("INSERT OR IGNORE INTO user_inventory (login_id, item_id) VALUES (?, ?)")
    .bind(user.login_id, itemId)
    .run();

  await getUserProfile(db, user.login_id);
  const col = SLOT_COLUMN_MAP[item.slot];
  if (col) {
    await db
      .prepare(`UPDATE user_profiles SET ${col} = ?, updated_at = CURRENT_TIMESTAMP WHERE LOWER(login_id) = LOWER(?)`)
      .bind(item.id, user.login_id)
      .run();
  }

  const [updatedUser, ownedIds, profile] = await Promise.all([
    db.prepare("SELECT points FROM users WHERE LOWER(login_id) = LOWER(?)").bind(user.login_id).first(),
    getUserOwnedIds(db, user.login_id),
    getUserProfile(db, user.login_id)
  ]);

  return {
    status: 200,
    body: {
      ok: true,
      purchased: item,
      points: updatedUser?.points ?? 0,
      ownedIds,
      equipped: {
        equipped_vehicle: profile.equipped_vehicle || null,
        equipped_pet: profile.equipped_pet || null,
        equipped_gadget: profile.equipped_gadget || null,
        hasEmperorCrown: ownedIds.includes("emperor_crown")
      }
    }
  };
}

export async function equipShopItem(db, user, { itemId, slot }) {
  await ensureHubTables(db);
  await getUserProfile(db, user.login_id);

  // Allow unequipping a slot by passing { slot: "vehicle"|"pet"|"gadget", itemId: null }
  if (!itemId && slot && SLOT_COLUMN_MAP[slot]) {
    const col = SLOT_COLUMN_MAP[slot];
    await db
      .prepare(`UPDATE user_profiles SET ${col} = NULL, updated_at = CURRENT_TIMESTAMP WHERE LOWER(login_id) = LOWER(?)`)
      .bind(user.login_id)
      .run();
    const [profile, ownedIds] = await Promise.all([
      getUserProfile(db, user.login_id),
      getUserOwnedIds(db, user.login_id)
    ]);
    return {
      status: 200,
      body: {
        ok: true,
        equipped: {
          equipped_vehicle: profile.equipped_vehicle || null,
          equipped_pet: profile.equipped_pet || null,
          equipped_gadget: profile.equipped_gadget || null,
          hasEmperorCrown: ownedIds.includes("emperor_crown")
        }
      }
    };
  }

  const item = SHOP_BY_ID[itemId];
  if (!item || !SLOT_COLUMN_MAP[item.slot]) {
    return { status: 400, body: { ok: false, error: "Item cannot be displayed." } };
  }

  const ownedIds = await getUserOwnedIds(db, user.login_id);
  if (!ownedIds.includes(itemId)) {
    return { status: 403, body: { ok: false, error: "Buy this item in the shop first!" } };
  }

  const col = SLOT_COLUMN_MAP[item.slot];
  await db
    .prepare(`UPDATE user_profiles SET ${col} = ?, updated_at = CURRENT_TIMESTAMP WHERE LOWER(login_id) = LOWER(?)`)
    .bind(itemId, user.login_id)
    .run();

  const profile = await getUserProfile(db, user.login_id);
  return {
    status: 200,
    body: {
      ok: true,
      equipped: {
        equipped_vehicle: profile.equipped_vehicle || null,
        equipped_pet: profile.equipped_pet || null,
        equipped_gadget: profile.equipped_gadget || null,
        hasEmperorCrown: ownedIds.includes("emperor_crown")
      }
    }
  };
}

/** Public student directory (privacy-safe: only display_name, class, class_number, gender, and display slots). */
export async function getStudentDirectory(db, viewerUser) {
  await ensureHubTables(db);
  const { results } = await db
    .prepare(
      `SELECT u.login_id, u.display_name, u.class, u.class_number,
              p.equipped_vehicle, p.equipped_pet, p.equipped_gadget,
              (SELECT COUNT(*) FROM user_inventory inv WHERE LOWER(inv.login_id) = LOWER(u.login_id)) AS owned_count,
              EXISTS(SELECT 1 FROM user_inventory inv WHERE LOWER(inv.login_id) = LOWER(u.login_id) AND inv.item_id = 'emperor_crown') AS has_crown
       FROM users u
       LEFT JOIN user_profiles p ON LOWER(p.login_id) = LOWER(u.login_id)
       WHERE COALESCE(LOWER(u.role), 'student') != 'admin'
       ORDER BY u.class ASC,
         CASE WHEN u.class_number IS NULL OR TRIM(CAST(u.class_number AS TEXT)) = '' THEN 1 ELSE 0 END ASC,
         CAST(u.class_number AS INTEGER) ASC,
         u.class_number ASC,
         u.display_name ASC`
    )
    .all();

  const students = (results || []).map((row) => ({
    display_name: row.display_name,
    class: row.class,
    class_number: row.class_number,
    gender: getStudentGender(row.class, row.class_number, "student"),
    equipped_vehicle: row.equipped_vehicle || null,
    equipped_pet: row.equipped_pet || null,
    equipped_gadget: row.equipped_gadget || null,
    ownedCount: row.owned_count ?? 0,
    hasEmperorCrown: Boolean(row.has_crown),
    isSelf: row.login_id.toLowerCase() === viewerUser.login_id.toLowerCase()
  }));

  return { ok: true, students };
}

/** Read-only showroom profile for any student (strictly exposes only display_name, class, class_number, gender, and equipped/owned items). */
export async function getStudentShowroomProfile(db, viewerUser, targetClass, targetNumber) {
  await ensureHubTables(db);
  const cls = String(targetClass || "").trim();
  const numStr = String(targetNumber ?? "").trim();
  if (!cls || !numStr) {
    return { status: 400, body: { ok: false, error: "Class and class number are required." } };
  }

  const student = await db
    .prepare(
      `SELECT login_id, display_name, class, class_number, role
       FROM users
       WHERE UPPER(class) = UPPER(?)
         AND CAST(class_number AS INTEGER) = CAST(? AS INTEGER)
         AND COALESCE(LOWER(role), 'student') != 'admin'
       LIMIT 1`
    )
    .bind(cls, numStr)
    .first();

  if (!student) {
    return { status: 404, body: { ok: false, error: "Student profile not found." } };
  }

  const [profile, ownedIds] = await Promise.all([
    getUserProfile(db, student.login_id),
    getUserOwnedIds(db, student.login_id)
  ]);

  const isSelf = student.login_id.toLowerCase() === viewerUser.login_id.toLowerCase();
  return {
    status: 200,
    body: {
      ok: true,
      profile: {
        display_name: student.display_name,
        class: student.class,
        class_number: student.class_number,
        gender: getStudentGender(student.class, student.class_number, student.role),
        equipped_vehicle: profile.equipped_vehicle || null,
        equipped_pet: profile.equipped_pet || null,
        equipped_gadget: profile.equipped_gadget || null,
        ownedIds,
        hasEmperorCrown: ownedIds.includes("emperor_crown"),
        isSelf,
        readOnly: !isSelf
      }
    }
  };
}

export async function getLeaderboardData(db, user) {
  await ensureHubTables(db);
  const [class3ARes, class4ARes, battleRes, recentRes] = await db.batch([
    db.prepare(
      `SELECT u.login_id, u.display_name, u.class, u.class_number, COALESCE(u.points, 0) AS points,
              p.equipped_vehicle, p.equipped_pet, p.equipped_gadget,
              EXISTS(SELECT 1 FROM user_inventory inv WHERE LOWER(inv.login_id) = LOWER(u.login_id) AND inv.item_id = 'emperor_crown') AS has_crown
       FROM users u
       LEFT JOIN user_profiles p ON LOWER(p.login_id) = LOWER(u.login_id)
       WHERE UPPER(u.class) LIKE '3%' AND COALESCE(LOWER(u.role), 'student') != 'admin'
       ORDER BY COALESCE(u.points, 0) DESC, u.display_name ASC
       LIMIT 10`
    ),
    db.prepare(
      `SELECT u.login_id, u.display_name, u.class, u.class_number, COALESCE(u.points, 0) AS points,
              p.equipped_vehicle, p.equipped_pet, p.equipped_gadget,
              EXISTS(SELECT 1 FROM user_inventory inv WHERE LOWER(inv.login_id) = LOWER(u.login_id) AND inv.item_id = 'emperor_crown') AS has_crown
       FROM users u
       LEFT JOIN user_profiles p ON LOWER(p.login_id) = LOWER(u.login_id)
       WHERE UPPER(u.class) LIKE '4%' AND COALESCE(LOWER(u.role), 'student') != 'admin'
       ORDER BY COALESCE(u.points, 0) DESC, u.display_name ASC
       LIMIT 10`
    ),
    db.prepare(
      `SELECT
         COALESCE(SUM(CASE WHEN UPPER(class) LIKE '3%' THEN COALESCE(points, 0) ELSE 0 END), 0) AS total3A,
         SUM(CASE WHEN UPPER(class) LIKE '3%' THEN 1 ELSE 0 END) AS count3A,
         COALESCE(SUM(CASE WHEN UPPER(class) LIKE '4%' THEN COALESCE(points, 0) ELSE 0 END), 0) AS total4A,
         SUM(CASE WHEN UPPER(class) LIKE '4%' THEN 1 ELSE 0 END) AS count4A
       FROM users
       WHERE COALESCE(LOWER(role), 'student') != 'admin'`
    ),
    db
      .prepare(
        `SELECT game, score, points_awarded, created_at
         FROM score_logs
         WHERE LOWER(login_id) = LOWER(?) AND game NOT LIKE '\\_%' ESCAPE '\\'
         ORDER BY id DESC
         LIMIT 15`
      )
      .bind(user.login_id)
  ]);

  const normalizeRow = (row) => ({
    display_name: row.display_name,
    class: row.class,
    class_number: row.class_number,
    gender: getStudentGender(row.class, row.class_number, "student"),
    points: row.points ?? 0,
    equipped_vehicle: row.equipped_vehicle || null,
    equipped_pet: row.equipped_pet || null,
    equipped_gadget: row.equipped_gadget || null,
    hasEmperorCrown: Boolean(row.has_crown),
    isSelf: row.login_id.toLowerCase() === user.login_id.toLowerCase()
  });

  const battleRow = battleRes.results?.[0] || {};
  const class3ATop = (class3ARes.results || []).map(normalizeRow);
  const class4ATop = (class4ARes.results || []).map(normalizeRow);
  const isClass3 = /^3/i.test(user.class || "");

  return {
    ok: true,
    userPoints: user.points ?? 0,
    className: user.class,
    classLeaderboard: isClass3 ? class3ATop : class4ATop,
    class3ATop,
    class4ATop,
    classBattle: {
      total3A: battleRow.total3A ?? 0,
      count3A: battleRow.count3A ?? 0,
      total4A: battleRow.total4A ?? 0,
      count4A: battleRow.count4A ?? 0
    },
    recentScores: recentRes.results || []
  };
}

export async function getAdminOverview(db) {
  await ensureHubTables(db);
  const [studentsRes, progressRes, settingsMapRes] = await Promise.all([
    db
      .prepare(
        `SELECT u.login_id, u.display_name, u.full_name, u.class, u.class_number, COALESCE(u.points, 0) AS points,
                COALESCE(p.streak_days, 0) AS streak_days
         FROM users u
         LEFT JOIN user_profiles p ON LOWER(p.login_id) = LOWER(u.login_id)
         WHERE COALESCE(LOWER(u.role), 'student') != 'admin'
         ORDER BY u.class ASC,
           CASE WHEN u.class_number IS NULL OR TRIM(CAST(u.class_number AS TEXT)) = '' THEN 1 ELSE 0 END ASC,
           CAST(u.class_number AS INTEGER) ASC,
           u.class_number ASC,
           u.display_name ASC`
      )
      .all(),
    db
      .prepare(
        "SELECT login_id, game, best_score, play_count, completed_count, last_played_at FROM game_progress"
      )
      .all(),
    getGameSettingsMap(db)
  ]);

  const games = GAMES_CATALOG.map((g) => {
    const s = settingsMapRes.map.get(g.folder) || { pinned: false, locked: false };
    return {
      folder: g.folder,
      title: g.title,
      tag: g.tag,
      track: g.track,
      pinned: s.pinned,
      locked: s.locked
    };
  });

  return {
    ok: true,
    students: studentsRes.results || [],
    progress: progressRes.results || [],
    games
  };
}

export async function setGameSetting(db, game, { pinned, locked }) {
  await ensureHubTables(db);
  if (!GAMES_BY_FOLDER[game]) {
    return { status: 400, body: { ok: false, error: "Unknown game." } };
  }

  const existing = await db.prepare("SELECT pinned, locked FROM game_settings WHERE game = ?").bind(game).first();
  const nextPinned = typeof pinned === "boolean" ? (pinned ? 1 : 0) : existing?.pinned ?? 0;
  const nextLocked = typeof locked === "boolean" ? (locked ? 1 : 0) : existing?.locked ?? 0;

  await db
    .prepare(
      `INSERT INTO game_settings (game, pinned, locked, updated_at)
       VALUES (?, ?, ?, CURRENT_TIMESTAMP)
       ON CONFLICT(game) DO UPDATE SET
         pinned = excluded.pinned,
         locked = excluded.locked,
         updated_at = CURRENT_TIMESTAMP`
    )
    .bind(game, nextPinned, nextLocked)
    .run();

  return {
    status: 200,
    body: {
      ok: true,
      game,
      pinned: Boolean(nextPinned),
      locked: Boolean(nextLocked)
    }
  };
}

export async function adminAdjustPoints(db, { action, loginId, delta, reason }) {
  await ensureHubTables(db);

  if (action === "reset_all") {
    await db.prepare("UPDATE users SET points = 0 WHERE COALESCE(LOWER(role), 'student') != 'admin'").run();
    return { status: 200, body: { ok: true, action: "reset_all" } };
  }

  const targetId = typeof loginId === "string" ? loginId.trim() : "";
  if (!targetId) {
    return { status: 400, body: { ok: false, error: "Student loginId is required." } };
  }

  const student = await db
    .prepare("SELECT login_id, points, role FROM users WHERE LOWER(login_id) = LOWER(?)")
    .bind(targetId)
    .first();
  if (!student) {
    return { status: 404, body: { ok: false, error: "Student not found." } };
  }

  if (action === "reset_student") {
    await db.prepare("UPDATE users SET points = 0 WHERE LOWER(login_id) = LOWER(?)").bind(student.login_id).run();
    return { status: 200, body: { ok: true, action: "reset_student", loginId: student.login_id, points: 0 } };
  }

  if (action === "award") {
    const amount = Number(delta);
    if (!Number.isInteger(amount) || amount === 0 || amount < -1000 || amount > 1000) {
      return { status: 400, body: { ok: false, error: "Delta must be a non-zero integer between -1000 and 1000." } };
    }
    await db.batch([
      db
        .prepare("UPDATE users SET points = MAX(0, COALESCE(points, 0) + ?) WHERE LOWER(login_id) = LOWER(?)")
        .bind(amount, student.login_id),
      db
        .prepare("INSERT INTO score_logs (login_id, game, score, points_awarded, run_id) VALUES (?, ?, 0, ?, NULL)")
        .bind(student.login_id, typeof reason === "string" && reason.trim() ? reason.trim().slice(0, 64) : "teacher_bonus", amount)
    ]);
    const updated = await db
      .prepare("SELECT points FROM users WHERE LOWER(login_id) = LOWER(?)")
      .bind(student.login_id)
      .first();
    return {
      status: 200,
      body: { ok: true, action: "award", loginId: student.login_id, points: updated?.points ?? 0 }
    };
  }

  return { status: 400, body: { ok: false, error: "Unsupported admin action." } };
}
