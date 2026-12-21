// Build a Snowman Together - Cloudflare D1 Cooperative Class Engine
// Reuses the EXISTING live D1 tables with ZERO schema changes:
//   - snowman_boards (id, class_name, theme_id, title, progress_points, target_points, stage_index, is_completed, completed_ms, created_ms, updated_ms)
//   - snowman_contributions (id, board_id, class_name, login_id, display_name, class_number, action_type, points_added, actions_count, reward_claimed, updated_ms, UNIQUE(board_id, login_id))
//   - snowman_passes (login_id PK, board_id, actions_remaining, total_admissions, updated_ms)
// Strict 4D isolation, atomic 10-Coin admission (5 Builder Actions), +50% Co-Op Sync bonus,
// instant coin/bond kickbacks, and Stage 7 Grand Starlight Awakening rewards
// (15-30 Coins, 5-10 DEFEND! Bonds, 50% Skyline Greenhouse seed roll, House Snowman Trophy).
// Strictly ZERO emojis and ZERO SVG.

import {
  computeSnowmanStageIndex,
  formatSnowmanBuilderLabel,
  getSnowmanTrophyToken,
  SNOWMAN_ACTIONS_PER_PASS,
  SNOWMAN_ACTIVE_BUILDER_WINDOW_MS,
  SNOWMAN_ADMISSION_COST,
  SNOWMAN_ALL_CLASSES,
  SNOWMAN_COOP_SYNC_WINDOW_MS,
  SNOWMAN_DEFAULT_TARGET_POINTS,
  SNOWMAN_THEME_BY_ID,
  SNOWMAN_THEME_IDS
} from "../public/snowman/data/sm-themes.js";
import { SEED_PACKETS } from "../public/greenhouse/gh-species.js";
import { ensureHubTables } from "./db.js";
import { depositExactClassBonds } from "./warfare.js";

const VALID_MINIGAMES = new Set(["slope_roll", "craft_bench", "snow_cannon"]);
const SEED_TIERS = ["meadow", "cloudforest", "celestial"];

let _snowmanTablesReady = false;

export function isSnowmanStaffUser(user) {
  const r = String(user?.role || "").trim().toLowerCase();
  const c = String(user?.class || "").trim().toLowerCase();
  return r === "admin" || r === "teacher" || c === "staff";
}

function normalizeSnowmanClassKey(raw) {
  const s = String(raw || "").trim();
  if (!s) return "";
  if (s.toLowerCase() === "staff") return "staff";
  const up = s.toUpperCase();
  return SNOWMAN_ALL_CLASSES.includes(up) ? up : "";
}

/**
 * Strict Hidden 4D Isolation:
 * - 4D students (ts1, ts2) ONLY see/access "4D".
 * - Regular students (3A-4C) ONLY see/access their own class (never "4D").
 * - Admin / teacher accounts can switch across any class including "4D" and "staff".
 */
export function resolveSnowmanClass(user, requestedClass = "") {
  const req = normalizeSnowmanClassKey(requestedClass);
  if (isSnowmanStaffUser(user)) {
    return req || "4A";
  }
  const own = normalizeSnowmanClassKey(user?.class);
  if (own === "4D") return "4D";
  return own && own !== "staff" ? own : "4A";
}

export function getAvailableSnowmanClasses(user) {
  if (isSnowmanStaffUser(user)) return SNOWMAN_ALL_CLASSES.slice();
  return [resolveSnowmanClass(user, "")];
}

function clampInt(val, lo, hi) {
  const n = Math.round(Number(val) || 0);
  return Math.max(lo, Math.min(hi, n));
}

function deterministicRange(seedNum, minVal, maxVal) {
  const span = maxVal - minVal + 1;
  const h = Math.abs(Math.imul(seedNum ^ 0x9e3779b9, 16777619));
  return minVal + (h % span);
}

function hashString32(str) {
  let h = 2166136261;
  const s = String(str || "");
  for (let i = 0; i < s.length; i += 1) {
    h = Math.imul(h ^ s.charCodeAt(i), 16777619) >>> 0;
  }
  return h;
}

function computeFinaleRewardNumbers(boardId, loginId, totalPts, actCnt) {
  const seedVal = hashString32(`${boardId}:${loginId}:${totalPts}`);
  const effortBonusCoins = Math.min(8, Math.floor((Number(totalPts) || 25) / 30));
  const finaleCoins = clampInt(deterministicRange(seedVal, 15, 22) + effortBonusCoins, 15, 30);
  const effortBonusBonds = Math.min(3, Math.floor((Number(actCnt) || 1) / 2));
  const finaleBonds = clampInt(deterministicRange(seedVal >> 3, 5, 7) + effortBonusBonds, 5, 10);
  return { finaleCoins, finaleBonds };
}

function encodeActionType(minigameId, isCoopSync) {
  const cleanMg = VALID_MINIGAMES.has(minigameId) ? minigameId : "slope_roll";
  return isCoopSync ? `${cleanMg}_sync` : cleanMg;
}

function decodeActionType(rawAction) {
  const s = String(rawAction || "slope_roll");
  const isCoopSync = s.endsWith("_sync");
  const base = isCoopSync ? s.slice(0, -5) : s;
  return {
    minigameId: VALID_MINIGAMES.has(base) ? base : "slope_roll",
    coopSync: isCoopSync
  };
}

export async function ensureSnowmanTables(db) {
  if (_snowmanTablesReady) return;
  const check = await db
    .prepare(
      "SELECT COUNT(*) AS cnt FROM sqlite_master WHERE type = 'table' AND name IN ('snowman_boards', 'snowman_contributions', 'snowman_passes')"
    )
    .first();

  if ((check?.cnt ?? 0) < 3) {
    // Match the exact live production D1 schema so fresh test DBs and prod behave identically.
    await db.batch([
      db.prepare(`
        CREATE TABLE IF NOT EXISTS snowman_boards (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          class_name TEXT NOT NULL,
          theme_id TEXT NOT NULL DEFAULT 'classic_tophat',
          title TEXT NOT NULL DEFAULT 'Class Winter Snowman',
          progress_points INTEGER NOT NULL DEFAULT 0,
          target_points INTEGER NOT NULL DEFAULT 1000,
          stage_index INTEGER NOT NULL DEFAULT 1,
          is_completed INTEGER NOT NULL DEFAULT 0,
          completed_ms INTEGER NOT NULL DEFAULT 0,
          created_ms INTEGER NOT NULL DEFAULT 0,
          updated_ms INTEGER NOT NULL DEFAULT 0
        )
      `),
      db.prepare(`
        CREATE TABLE IF NOT EXISTS snowman_contributions (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          board_id INTEGER NOT NULL,
          class_name TEXT NOT NULL,
          login_id TEXT NOT NULL,
          display_name TEXT NOT NULL,
          class_number TEXT NOT NULL DEFAULT '',
          action_type TEXT NOT NULL DEFAULT 'roll',
          points_added INTEGER NOT NULL DEFAULT 0,
          actions_count INTEGER NOT NULL DEFAULT 1,
          reward_claimed INTEGER NOT NULL DEFAULT 0,
          updated_ms INTEGER NOT NULL DEFAULT 0,
          UNIQUE(board_id, login_id)
        )
      `),
      db.prepare(`
        CREATE TABLE IF NOT EXISTS snowman_passes (
          login_id TEXT PRIMARY KEY,
          board_id INTEGER NOT NULL DEFAULT 0,
          actions_remaining INTEGER NOT NULL DEFAULT 0,
          total_admissions INTEGER NOT NULL DEFAULT 0,
          updated_ms INTEGER NOT NULL DEFAULT 0
        )
      `),
      db.prepare(`
        CREATE TABLE IF NOT EXISTS greenhouse_seeds (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          login_id TEXT NOT NULL,
          tier TEXT NOT NULL,
          species_id INTEGER,
          source TEXT NOT NULL,
          source_ref TEXT UNIQUE,
          opened INTEGER NOT NULL DEFAULT 0,
          created_ms INTEGER NOT NULL
        )
      `)
    ]);
  }
  _snowmanTablesReady = true;
}

async function countClassBoards(db, className, maxBoardId = null) {
  const row = maxBoardId
    ? await db
        .prepare("SELECT COUNT(*) AS cnt FROM snowman_boards WHERE class_name = ? AND id <= ?")
        .bind(className, maxBoardId)
        .first()
    : await db
        .prepare("SELECT COUNT(*) AS cnt FROM snowman_boards WHERE class_name = ?")
        .bind(className)
        .first();
  return Number(row?.cnt) || 0;
}

async function getOrCreateActiveBoard(db, className, nowMs) {
  let board = await db
    .prepare(
      "SELECT * FROM snowman_boards WHERE class_name = ? AND is_completed = 0 ORDER BY id DESC LIMIT 1"
    )
    .bind(className)
    .first();

  if (board) return board;

  const lastBoard = await db
    .prepare("SELECT * FROM snowman_boards WHERE class_name = ? ORDER BY id DESC LIMIT 1")
    .bind(className)
    .first();

  // Keep a freshly completed snowman visible as the active celebration board for 90s
  // until a student/admin starts a new round.
  if (
    lastBoard &&
    Number(lastBoard.is_completed) === 1 &&
    Number(lastBoard.completed_ms) > 0 &&
    nowMs - Number(lastBoard.completed_ms) < 90000
  ) {
    return lastBoard;
  }

  const nextRound = (await countClassBoards(db, className)) + 1;
  const themeId = SNOWMAN_THEME_IDS[(nextRound - 1) % SNOWMAN_THEME_IDS.length];
  const themeMeta = SNOWMAN_THEME_BY_ID[themeId] || SNOWMAN_THEME_BY_ID.classic_tophat;
  const title = `${className === "staff" ? "Staff" : className} ${themeMeta.name}`;

  await db
    .prepare(
      `INSERT INTO snowman_boards
        (class_name, theme_id, title, progress_points, target_points, stage_index, is_completed, completed_ms, created_ms, updated_ms)
       VALUES (?, ?, ?, 0, ?, 1, 0, 0, ?, ?)`
    )
    .bind(className, themeId, title, SNOWMAN_DEFAULT_TARGET_POINTS, nowMs, nowMs)
    .run();

  board = await db
    .prepare("SELECT * FROM snowman_boards WHERE class_name = ? ORDER BY id DESC LIMIT 1")
    .bind(className)
    .first();
  return board;
}

async function touchBuilderPresence(db, user, boardId, nowMs) {
  if (!user?.login_id) return;
  await db
    .prepare(
      `INSERT INTO snowman_passes (login_id, board_id, actions_remaining, total_admissions, updated_ms)
       VALUES (?, ?, 0, 0, ?)
       ON CONFLICT(login_id) DO UPDATE SET
         board_id = excluded.board_id,
         updated_ms = excluded.updated_ms`
    )
    .bind(user.login_id, Number(boardId) || 0, nowMs)
    .run();
}

async function buildBoardSnapshot(db, user, className, board, nowMs) {
  const cutoffMs = nowMs - SNOWMAN_ACTIVE_BUILDER_WINDOW_MS;
  const boardThemeId = SNOWMAN_THEME_BY_ID[board.theme_id] ? board.theme_id : "classic_tophat";
  const seedRef = `snowman_board_${board.id}_${user.login_id}`;

  const [
    roundNumber,
    passRow,
    coinRow,
    contributorsRes,
    activeBuildersRes,
    galleryRes,
    myContribRow,
    mySeedRow
  ] = await Promise.all([
    countClassBoards(db, className, board.id),
    db
      .prepare("SELECT * FROM snowman_passes WHERE login_id = ?")
      .bind(user.login_id)
      .first(),
    db.prepare("SELECT points FROM users WHERE login_id = ?").bind(user.login_id).first(),
    db
      .prepare(
        `SELECT
           c.login_id,
           c.display_name,
           c.class_number,
           c.action_type,
           c.points_added,
           c.actions_count,
           c.reward_claimed,
           c.updated_ms,
           u.role AS user_role,
           u.class AS user_class
         FROM snowman_contributions c
         LEFT JOIN users u ON LOWER(u.login_id) = LOWER(c.login_id)
         WHERE c.board_id = ?
         ORDER BY c.points_added DESC, c.actions_count DESC, c.updated_ms ASC
         LIMIT 36`
      )
      .bind(board.id)
      .all(),
    db
      .prepare(
        `SELECT p.login_id, p.actions_remaining, p.updated_ms,
                u.display_name, u.class_number, u.role, u.class AS user_class
         FROM snowman_passes p
         JOIN users u ON LOWER(u.login_id) = LOWER(p.login_id)
         WHERE p.board_id = ? AND p.updated_ms >= ?
         ORDER BY p.updated_ms DESC
         LIMIT 18`
      )
      .bind(board.id, cutoffMs)
      .all(),
    db
      .prepare(
        `SELECT b.id, b.class_name, b.theme_id, b.title, b.progress_points, b.target_points, b.completed_ms,
                (SELECT COUNT(*) FROM snowman_contributions c WHERE c.board_id = b.id) AS builder_count,
                (SELECT c2.display_name FROM snowman_contributions c2 WHERE c2.board_id = b.id ORDER BY c2.points_added DESC, c2.id ASC LIMIT 1) AS top_name,
                (SELECT c2.class_number FROM snowman_contributions c2 WHERE c2.board_id = b.id ORDER BY c2.points_added DESC, c2.id ASC LIMIT 1) AS top_num,
                (SELECT u2.role FROM snowman_contributions c2 LEFT JOIN users u2 ON LOWER(u2.login_id) = LOWER(c2.login_id) WHERE c2.board_id = b.id ORDER BY c2.points_added DESC, c2.id ASC LIMIT 1) AS top_role
         FROM snowman_boards b
         WHERE b.class_name = ? AND b.is_completed = 1
         ORDER BY b.completed_ms DESC, b.id DESC
         LIMIT 16`
      )
      .bind(className)
      .all(),
    db
      .prepare(
        `SELECT points_added, actions_count, reward_claimed
         FROM snowman_contributions
         WHERE board_id = ? AND login_id = ?`
      )
      .bind(board.id, user.login_id)
      .first(),
    Number(board.is_completed) === 1
      ? db
          .prepare("SELECT tier FROM greenhouse_seeds WHERE source_ref = ? LIMIT 1")
          .bind(seedRef)
          .first()
          .catch(() => null)
      : Promise.resolve(null)
  ]);

  const contribRows = contributorsRes.results || [];
  const contributors = contribRows.map((row, idx) => {
    const decoded = decodeActionType(row.action_type);
    return {
      rank: idx + 1,
      loginId: row.login_id,
      label: formatSnowmanBuilderLabel(
        row.display_name,
        row.class_number,
        row.user_role || "student",
        row.user_class || className
      ),
      totalPoints: Number(row.points_added) || 0,
      actionsCount: Number(row.actions_count) || 0,
      syncCount: decoded.coopSync ? 1 : 0
    };
  });

  const activeBuilders = (activeBuildersRes.results || [])
    .filter((row) => {
      const rowCls = String(row.user_class || "").trim().toUpperCase();
      if (isSnowmanStaffUser(row)) return true;
      if (className === "4D") return rowCls === "4D";
      return rowCls !== "4D" && (!rowCls || rowCls === className);
    })
    .map((row) => ({
      loginId: row.login_id,
      isSelf: String(row.login_id).toLowerCase() === String(user.login_id).toLowerCase(),
      label: formatSnowmanBuilderLabel(
        row.display_name,
        row.class_number,
        row.role,
        row.user_class || className
      ),
      actionType: "active",
      actionsRemaining: Number(row.actions_remaining) || 0,
      lastSeenMs: Number(row.updated_ms) || nowMs
    }));

  const recentFeed = contribRows
    .slice()
    .sort((a, b) => (Number(b.updated_ms) || 0) - (Number(a.updated_ms) || 0))
    .slice(0, 10)
    .map((row) => {
      const decoded = decodeActionType(row.action_type);
      return {
        id: `${board.id}:${row.login_id}`,
        loginId: row.login_id,
        label: formatSnowmanBuilderLabel(
          row.display_name,
          row.class_number,
          row.user_role || "student",
          row.user_class || className
        ),
        minigameId: decoded.minigameId,
        pointsAdded: Number(row.points_added) || 0,
        coopSync: decoded.coopSync,
        createdMs: Number(row.updated_ms) || nowMs
      };
    });

  const galleryRaw = galleryRes.results || [];
  const totalGallery = galleryRaw.length;
  const gallery = galleryRaw.map((g, idx) => ({
    id: Number(g.id),
    className: g.class_name,
    roundNumber: Math.max(1, totalGallery - idx),
    theme: SNOWMAN_THEME_BY_ID[g.theme_id] ? g.theme_id : "classic_tophat",
    title: g.title || "Alpine Plaza Snowman",
    progressPoints: Number(g.progress_points) || SNOWMAN_DEFAULT_TARGET_POINTS,
    targetPoints: Number(g.target_points) || SNOWMAN_DEFAULT_TARGET_POINTS,
    completedMs: Number(g.completed_ms) || 0,
    builderCount: Number(g.builder_count) || 0,
    topBuilderLabel: g.top_name
      ? formatSnowmanBuilderLabel(g.top_name, g.top_num, g.top_role || "student", g.class_name)
      : "Class Team"
  }));

  const targetPoints = Math.max(1, Number(board.target_points) || SNOWMAN_DEFAULT_TARGET_POINTS);
  const progressPoints = Math.max(0, Number(board.progress_points) || 0);
  const pct = Math.min(100, Math.round((progressPoints / targetPoints) * 1000) / 10);
  const stageIndex =
    Number(board.is_completed) === 1 ? 7 : computeSnowmanStageIndex(progressPoints, targetPoints);

  const isAdmin = isSnowmanStaffUser(user);
  const userCoins = Number(coinRow?.points ?? user?.points ?? 0);

  let myFinaleReward = null;
  if (Number(board.is_completed) === 1 && myContribRow && (Number(myContribRow.actions_count) || 0) > 0) {
    const { finaleCoins, finaleBonds } = computeFinaleRewardNumbers(
      board.id,
      user.login_id,
      myContribRow.points_added,
      myContribRow.actions_count
    );
    const seedTier = mySeedRow?.tier || null;
    myFinaleReward = {
      coins: finaleCoins,
      bonds: finaleBonds,
      seedTier,
      seedLabel: seedTier && SEED_PACKETS[seedTier] ? SEED_PACKETS[seedTier].label : null,
      trophyId: getSnowmanTrophyToken(boardThemeId)
    };
  }

  return {
    ok: true,
    serverNowMs: nowMs,
    className,
    availableClasses: getAvailableSnowmanClasses(user),
    user: {
      loginId: user.login_id,
      label: formatSnowmanBuilderLabel(user.display_name, user.class_number, user.role, user.class),
      className: user.class || className,
      role: user.role || "student",
      isAdmin,
      coins: userCoins,
      admissionCost: isAdmin ? 0 : SNOWMAN_ADMISSION_COST,
      actionsRemaining: Number(passRow?.actions_remaining) || 0,
      myBoardPoints: Number(myContribRow?.points_added) || 0,
      myBoardActions: Number(myContribRow?.actions_count) || 0,
      myFinaleReward
    },
    board: {
      id: Number(board.id),
      className: board.class_name,
      roundNumber: Math.max(1, roundNumber),
      theme: boardThemeId,
      title: board.title || "Alpine Plaza Snowman",
      stageIndex,
      progressPoints,
      targetPoints,
      progressPct: pct,
      isCompleted: Number(board.is_completed) === 1,
      completedMs: Number(board.completed_ms) || null
    },
    contributors,
    activeBuilders,
    recentFeed,
    gallery
  };
}

/* ------------------------------------------------------------------------- */
/* Public Endpoint Engines                                                   */
/* ------------------------------------------------------------------------- */

export async function getSnowmanState(db, user, { className: requestedClass = "" } = {}, { nowMs = Date.now() } = {}) {
  await Promise.all([ensureHubTables(db), ensureSnowmanTables(db)]);
  const className = resolveSnowmanClass(user, requestedClass);
  const board = await getOrCreateActiveBoard(db, className, nowMs);
  await touchBuilderPresence(db, user, board.id, nowMs);
  const snapshot = await buildBoardSnapshot(db, user, className, board, nowMs);
  return { status: 200, body: snapshot };
}

export async function admitSnowmanPass(db, user, body = {}, { nowMs = Date.now() } = {}) {
  await Promise.all([ensureHubTables(db), ensureSnowmanTables(db)]);
  const className = resolveSnowmanClass(user, body?.className || "");
  let board = await getOrCreateActiveBoard(db, className, nowMs);

  // If the current board is already finished, start the next round automatically.
  if (Number(board.is_completed) === 1) {
    const started = await startNewSnowmanRound(db, user, { className }, { nowMs });
    if (started.status !== 200) return started;
    board = await getOrCreateActiveBoard(db, className, nowMs);
  }

  const existingPass = await db
    .prepare("SELECT actions_remaining, total_admissions FROM snowman_passes WHERE login_id = ?")
    .bind(user.login_id)
    .first();

  // Prevent double-charge if student already holds remaining actions.
  if (Number(existingPass?.actions_remaining) > 0) {
    await touchBuilderPresence(db, user, board.id, nowMs);
    const snapshot = await buildBoardSnapshot(db, user, className, board, nowMs);
    return {
      status: 200,
      body: {
        ...snapshot,
        alreadyAdmitted: true,
        coinsCharged: 0
      }
    };
  }

  const isAdmin = isSnowmanStaffUser(user);
  let coinsCharged = 0;

  if (!isAdmin) {
    const deduct = await db
      .prepare("UPDATE users SET points = points - ? WHERE login_id = ? AND points >= ?")
      .bind(SNOWMAN_ADMISSION_COST, user.login_id, SNOWMAN_ADMISSION_COST)
      .run();

    if (!deduct?.meta?.changes) {
      const coinRow = await db.prepare("SELECT points FROM users WHERE login_id = ?").bind(user.login_id).first();
      const currentCoins = Number(coinRow?.points ?? 0);
      return {
        status: 400,
        body: {
          ok: false,
          error: `You need ${SNOWMAN_ADMISSION_COST} Coins for a Builder Pass (you have ${currentCoins} Coins). Play an English stage to earn more Coins!`,
          coins: currentCoins,
          requiredCoins: SNOWMAN_ADMISSION_COST
        }
      };
    }
    coinsCharged = SNOWMAN_ADMISSION_COST;
  }

  await db
    .prepare(
      `INSERT INTO snowman_passes (login_id, board_id, actions_remaining, total_admissions, updated_ms)
       VALUES (?, ?, ?, 1, ?)
       ON CONFLICT(login_id) DO UPDATE SET
         board_id = excluded.board_id,
         actions_remaining = ?,
         total_admissions = snowman_passes.total_admissions + 1,
         updated_ms = excluded.updated_ms`
    )
    .bind(
      user.login_id,
      board.id,
      SNOWMAN_ACTIONS_PER_PASS,
      nowMs,
      SNOWMAN_ACTIONS_PER_PASS
    )
    .run();

  const snapshot = await buildBoardSnapshot(db, user, className, board, nowMs);
  return {
    status: 200,
    body: {
      ...snapshot,
      alreadyAdmitted: false,
      coinsCharged
    }
  };
}

async function distributeGrandAwakeningRewards(db, board, className, nowMs, rng = Math.random) {
  const contribRes = await db
    .prepare(
      `SELECT
         c.login_id,
         c.display_name,
         c.class_number,
         c.points_added,
         c.actions_count,
         u.role,
         u.class AS user_class
       FROM snowman_contributions c
       LEFT JOIN users u ON LOWER(u.login_id) = LOWER(c.login_id)
       WHERE c.board_id = ? AND c.reward_claimed = 0`
    )
    .bind(board.id)
    .all();

  const contributors = contribRes.results || [];
  const trophyId = getSnowmanTrophyToken(board.theme_id);
  const rewardSummaryByLogin = {};

  for (const row of contributors) {
    const loginId = row.login_id;
    const { finaleCoins, finaleBonds } = computeFinaleRewardNumbers(
      board.id,
      loginId,
      row.points_added,
      row.actions_count
    );

    // 50% Skyline Greenhouse seed roll (idempotent per board_id + login_id)
    let awardedSeedTier = null;
    if (rng() < 0.5) {
      const r = rng();
      awardedSeedTier = r < 0.62 ? SEED_TIERS[0] : r < 0.9 ? SEED_TIERS[1] : SEED_TIERS[2];
      const sourceRef = `snowman_board_${board.id}_${loginId}`;
      await db
        .prepare(
          "INSERT OR IGNORE INTO greenhouse_seeds (login_id, tier, species_id, source, source_ref, opened, created_ms) VALUES (?, ?, NULL, 'snowman', ?, 0, ?)"
        )
        .bind(loginId, awardedSeedTier, sourceRef, nowMs)
        .run();
    }

    await db.batch([
      db.prepare("UPDATE users SET points = points + ? WHERE login_id = ?").bind(finaleCoins, loginId),
      db
        .prepare("INSERT OR IGNORE INTO user_inventory (login_id, item_id) VALUES (?, ?)")
        .bind(loginId, trophyId),
      db
        .prepare("UPDATE snowman_contributions SET reward_claimed = 1 WHERE board_id = ? AND login_id = ?")
        .bind(board.id, loginId)
    ]);

    try {
      await depositExactClassBonds(
        db,
        {
          login_id: loginId,
          display_name: row.display_name || loginId,
          class: row.user_class || className,
          class_number: row.class_number,
          role: row.role || "student"
        },
        {
          game: "snowman",
          bondsAwarded: finaleBonds,
          label: "Build a Snowman Together Finale"
        },
        nowMs
      );
    } catch {
      // Ignore if warfare tables are absent in minimal unit tests
    }

    rewardSummaryByLogin[String(loginId).toLowerCase()] = {
      coins: finaleCoins,
      bonds: finaleBonds,
      seedTier: awardedSeedTier,
      seedLabel: awardedSeedTier && SEED_PACKETS[awardedSeedTier] ? SEED_PACKETS[awardedSeedTier].label : null,
      trophyId
    };
  }

  return rewardSummaryByLogin;
}

export async function contributeSnowman(db, user, body = {}, { nowMs = Date.now(), rng = Math.random } = {}) {
  await Promise.all([ensureHubTables(db), ensureSnowmanTables(db)]);
  const className = resolveSnowmanClass(user, body?.className || "");
  const board = await getOrCreateActiveBoard(db, className, nowMs);

  if (Number(board.is_completed) === 1) {
    const snapshot = await buildBoardSnapshot(db, user, className, board, nowMs);
    return {
      status: 409,
      body: {
        ...snapshot,
        ok: false,
        error: "This class snowman has already reached 100%! Start a new snowman round to keep building."
      }
    };
  }

  // Atomically consume 1 Builder Action
  const consume = await db
    .prepare(
      `UPDATE snowman_passes
       SET actions_remaining = actions_remaining - 1,
           board_id = ?,
           updated_ms = ?
       WHERE login_id = ? AND actions_remaining > 0`
    )
    .bind(board.id, nowMs, user.login_id)
    .run();

  if (!consume?.meta?.changes) {
    return {
      status: 400,
      body: {
        ok: false,
        error: "No Builder Actions remaining. Get a 10-Coin Admission Ticket to receive 5 Builder Actions!"
      }
    };
  }

  const minigameId = VALID_MINIGAMES.has(body?.minigameId) ? body.minigameId : "slope_roll";
  const questionCorrect = body?.questionCorrect !== false;
  const retriedCorrect = Boolean(body?.retriedCorrect);
  const minigameScoreRatio = Math.max(0, Math.min(1, Number(body?.minigameScore) || 0.72));

  // Base snow-pack points: 22..34 from question + mini-activity skill
  const rawBase = Math.round(22 + minigameScoreRatio * 12);
  let basePoints = rawBase;
  if (!questionCorrect) {
    // Supportive partial-effort snow-pack (~50% of base points, minimum 12 pts)
    basePoints = Math.max(12, Math.round(rawBase * 0.52));
  } else if (retriedCorrect) {
    // Answered after 1 supportive hint retry (~85% of base points)
    basePoints = Math.max(20, Math.round(rawBase * 0.85));
  } else {
    basePoints = clampInt(rawBase, 22, 34);
  }

  // Check for classmate contribution on the same board within 10s for +50% Co-Op Sync!
  const recentMate = await db
    .prepare(
      `SELECT c.display_name, c.class_number, u.role AS user_role, u.class AS user_class
       FROM snowman_contributions c
       LEFT JOIN users u ON LOWER(u.login_id) = LOWER(c.login_id)
       WHERE c.board_id = ? AND LOWER(c.login_id) != LOWER(?) AND c.updated_ms >= ?
       ORDER BY c.updated_ms DESC LIMIT 1`
    )
    .bind(board.id, user.login_id, nowMs - SNOWMAN_COOP_SYNC_WINDOW_MS)
    .first();

  const isCoopSync = Boolean(recentMate);
  const coopPartnerLabel = recentMate
    ? formatSnowmanBuilderLabel(
        recentMate.display_name,
        recentMate.class_number,
        recentMate.user_role || "student",
        recentMate.user_class || className
      )
    : null;

  const pointsAdded = isCoopSync
    ? clampInt(Math.round(basePoints * 1.5), 20, 45)
    : clampInt(basePoints, questionCorrect ? 20 : 12, 45);

  // Small instant kickback (1-4 Coins + occasional 1 Bond)
  const coinsKickback = questionCorrect
    ? clampInt(1 + Math.round(minigameScoreRatio * 2) + (isCoopSync ? 1 : 0), 1, 4)
    : 1;
  const bondsKickback = questionCorrect && (isCoopSync || rng() < 0.4) ? 1 : 0;

  const prevStage = Number(board.stage_index) || 1;
  const targetPoints = Math.max(1, Number(board.target_points) || SNOWMAN_DEFAULT_TARGET_POINTS);
  const nextProgress = Math.min(targetPoints, (Number(board.progress_points) || 0) + pointsAdded);
  const reachedFinale = nextProgress >= targetPoints;
  const nextStage = reachedFinale ? 7 : computeSnowmanStageIndex(nextProgress, targetPoints);
  const encodedAction = encodeActionType(minigameId, isCoopSync);
  const classNumStr =
    user.class_number !== null && user.class_number !== undefined ? String(user.class_number) : "";

  await db.batch([
    db
      .prepare(
        `INSERT INTO snowman_contributions
          (board_id, class_name, login_id, display_name, class_number, action_type, points_added, actions_count, reward_claimed, updated_ms)
         VALUES (?, ?, ?, ?, ?, ?, ?, 1, 0, ?)
         ON CONFLICT(board_id, login_id) DO UPDATE SET
           display_name = excluded.display_name,
           class_number = excluded.class_number,
           action_type = excluded.action_type,
           points_added = snowman_contributions.points_added + excluded.points_added,
           actions_count = snowman_contributions.actions_count + 1,
           updated_ms = excluded.updated_ms`
      )
      .bind(
        board.id,
        className,
        user.login_id,
        user.display_name || user.login_id,
        classNumStr,
        encodedAction,
        pointsAdded,
        nowMs
      ),
    db
      .prepare(
        `UPDATE snowman_boards
         SET progress_points = MIN(target_points, progress_points + ?),
             stage_index = ?,
             updated_ms = ?
         WHERE id = ?`
      )
      .bind(pointsAdded, nextStage, nowMs, board.id),
    db.prepare("UPDATE users SET points = points + ? WHERE login_id = ?").bind(coinsKickback, user.login_id)
  ]);

  if (bondsKickback > 0) {
    try {
      await depositExactClassBonds(
        db,
        user,
        { game: "snowman", bondsAwarded: bondsKickback, label: "Build a Snowman Action" },
        nowMs
      );
    } catch {
      // Ignore if warfare tables disabled in minimal unit test
    }
  }

  let updatedBoard = await db.prepare("SELECT * FROM snowman_boards WHERE id = ?").bind(board.id).first();
  let triggeredFinale = false;
  let finaleRewardForCaller = null;

  if (Number(updatedBoard.progress_points) >= targetPoints && Number(updatedBoard.is_completed) === 0) {
    const claimFinale = await db
      .prepare(
        `UPDATE snowman_boards
         SET is_completed = 1, stage_index = 7, completed_ms = ?, updated_ms = ?
         WHERE id = ? AND is_completed = 0`
      )
      .bind(nowMs, nowMs, board.id)
      .run();

    if (claimFinale?.meta?.changes) {
      triggeredFinale = true;
      updatedBoard = await db.prepare("SELECT * FROM snowman_boards WHERE id = ?").bind(board.id).first();
      const rewardsMap = await distributeGrandAwakeningRewards(db, updatedBoard, className, nowMs, rng);
      finaleRewardForCaller = rewardsMap[String(user.login_id).toLowerCase()] || null;
    } else {
      updatedBoard = await db.prepare("SELECT * FROM snowman_boards WHERE id = ?").bind(board.id).first();
    }
  }

  const snapshot = await buildBoardSnapshot(db, user, className, updatedBoard, nowMs);
  return {
    status: 200,
    body: {
      ...snapshot,
      contribution: {
        pointsAdded,
        questionCorrect,
        coopSync: isCoopSync,
        coopPartnerLabel,
        coinsKickback,
        bondsKickback,
        stageAdvanced: nextStage > prevStage,
        previousStage: prevStage,
        newStage: nextStage,
        triggeredFinale,
        finaleReward: finaleRewardForCaller || snapshot.user.myFinaleReward
      }
    }
  };
}

export async function startNewSnowmanRound(db, user, body = {}, { nowMs = Date.now() } = {}) {
  await Promise.all([ensureHubTables(db), ensureSnowmanTables(db)]);
  const className = resolveSnowmanClass(user, body?.className || "");
  const isAdmin = isSnowmanStaffUser(user);

  const currentActive = await db
    .prepare("SELECT * FROM snowman_boards WHERE class_name = ? AND is_completed = 0 ORDER BY id DESC LIMIT 1")
    .bind(className)
    .first();

  if (currentActive && !isAdmin) {
    return {
      status: 403,
      body: {
        ok: false,
        error: "Only teachers can reset an unfinished snowman. Reach 100% together first!"
      }
    };
  }

  if (currentActive && isAdmin) {
    await db
      .prepare("DELETE FROM snowman_boards WHERE id = ? AND is_completed = 0")
      .bind(currentActive.id)
      .run();
  }

  const nextRound = (await countClassBoards(db, className)) + 1;
  const requestedTheme = String(body?.theme || "").trim();
  const chosenTheme = SNOWMAN_THEME_BY_ID[requestedTheme]
    ? requestedTheme
    : SNOWMAN_THEME_IDS[(nextRound - 1) % SNOWMAN_THEME_IDS.length];
  const themeMeta = SNOWMAN_THEME_BY_ID[chosenTheme];
  const title = `${className === "staff" ? "Staff" : className} ${themeMeta.name}`;

  await db
    .prepare(
      `INSERT INTO snowman_boards
        (class_name, theme_id, title, progress_points, target_points, stage_index, is_completed, completed_ms, created_ms, updated_ms)
       VALUES (?, ?, ?, 0, ?, 1, 0, 0, ?, ?)`
    )
    .bind(className, chosenTheme, title, SNOWMAN_DEFAULT_TARGET_POINTS, nowMs, nowMs)
    .run();

  const freshBoard = await db
    .prepare("SELECT * FROM snowman_boards WHERE class_name = ? AND is_completed = 0 ORDER BY id DESC LIMIT 1")
    .bind(className)
    .first();

  await touchBuilderPresence(db, user, freshBoard.id, nowMs);
  const snapshot = await buildBoardSnapshot(db, user, className, freshBoard, nowMs);
  return { status: 200, body: snapshot };
}
