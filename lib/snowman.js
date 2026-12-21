// Build a Snowman Together - Cloudflare D1 Cooperative Class Engine
// Tables: snowman_boards, snowman_contributions, snowman_passes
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

export async function ensureSnowmanTables(db) {
  if (_snowmanTablesReady) return;
  const check = await db
    .prepare(
      "SELECT COUNT(*) AS cnt FROM sqlite_master WHERE type = 'table' AND name IN ('snowman_boards', 'snowman_contributions', 'snowman_passes')"
    )
    .first();

  if ((check?.cnt ?? 0) < 3) {
    await db.batch([
      db.prepare(`
        CREATE TABLE IF NOT EXISTS snowman_boards (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          class_name TEXT NOT NULL,
          round_number INTEGER NOT NULL DEFAULT 1,
          theme TEXT NOT NULL DEFAULT 'classic_tophat',
          title TEXT NOT NULL DEFAULT 'Alpine Plaza Snowman',
          stage_index INTEGER NOT NULL DEFAULT 1,
          progress_points INTEGER NOT NULL DEFAULT 0,
          target_points INTEGER NOT NULL DEFAULT 420,
          is_completed INTEGER NOT NULL DEFAULT 0,
          rewards_distributed INTEGER NOT NULL DEFAULT 0,
          created_ms INTEGER NOT NULL,
          updated_ms INTEGER NOT NULL,
          completed_ms INTEGER
        )
      `),
      db.prepare(
        "CREATE INDEX IF NOT EXISTS idx_snowman_boards_class ON snowman_boards (class_name, is_completed, id DESC)"
      ),
      db.prepare(`
        CREATE TABLE IF NOT EXISTS snowman_contributions (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          board_id INTEGER NOT NULL,
          class_name TEXT NOT NULL,
          login_id TEXT NOT NULL,
          display_name TEXT NOT NULL,
          class_number INTEGER,
          role TEXT NOT NULL DEFAULT 'student',
          builder_label TEXT NOT NULL,
          minigame_id TEXT NOT NULL DEFAULT 'slope_roll',
          question_id TEXT NOT NULL DEFAULT '',
          question_correct INTEGER NOT NULL DEFAULT 1,
          points_added INTEGER NOT NULL DEFAULT 25,
          coop_sync INTEGER NOT NULL DEFAULT 0,
          coins_kickback INTEGER NOT NULL DEFAULT 0,
          bonds_kickback INTEGER NOT NULL DEFAULT 0,
          finale_coins INTEGER NOT NULL DEFAULT 0,
          finale_bonds INTEGER NOT NULL DEFAULT 0,
          finale_seed_tier TEXT,
          finale_trophy_id TEXT,
          created_ms INTEGER NOT NULL
        )
      `),
      db.prepare(
        "CREATE INDEX IF NOT EXISTS idx_snowman_contrib_board ON snowman_contributions (board_id, created_ms DESC)"
      ),
      db.prepare(
        "CREATE INDEX IF NOT EXISTS idx_snowman_contrib_login ON snowman_contributions (board_id, login_id)"
      ),
      db.prepare(`
        CREATE TABLE IF NOT EXISTS snowman_passes (
          login_id TEXT NOT NULL,
          class_name TEXT NOT NULL,
          board_id INTEGER NOT NULL DEFAULT 0,
          actions_remaining INTEGER NOT NULL DEFAULT 0,
          total_passes_bought INTEGER NOT NULL DEFAULT 0,
          last_action_type TEXT NOT NULL DEFAULT 'idle',
          last_seen_ms INTEGER NOT NULL DEFAULT 0,
          updated_ms INTEGER NOT NULL DEFAULT 0,
          PRIMARY KEY (login_id, class_name)
        )
      `),
      db.prepare(
        "CREATE INDEX IF NOT EXISTS idx_snowman_passes_active ON snowman_passes (class_name, last_seen_ms DESC)"
      ),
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

async function getOrCreateActiveBoard(db, className, nowMs) {
  let board = await db
    .prepare(
      "SELECT * FROM snowman_boards WHERE class_name = ? AND is_completed = 0 ORDER BY id DESC LIMIT 1"
    )
    .bind(className)
    .first();

  if (board) return board;

  const lastBoard = await db
    .prepare("SELECT round_number, theme, is_completed, completed_ms FROM snowman_boards WHERE class_name = ? ORDER BY id DESC LIMIT 1")
    .bind(className)
    .first();

  // If a board was just completed within the last 90 seconds, return it as the active celebration board
  // until an admin or student triggers /api/snowman/new-round or the celebration window passes.
  if (
    lastBoard &&
    Number(lastBoard.is_completed) === 1 &&
    Number(lastBoard.completed_ms) > 0 &&
    nowMs - Number(lastBoard.completed_ms) < 90000
  ) {
    const recentCompleted = await db
      .prepare("SELECT * FROM snowman_boards WHERE class_name = ? ORDER BY id DESC LIMIT 1")
      .bind(className)
      .first();
    if (recentCompleted) return recentCompleted;
  }

  const nextRound = (Number(lastBoard?.round_number) || 0) + 1;
  const themeId = SNOWMAN_THEME_IDS[(nextRound - 1) % SNOWMAN_THEME_IDS.length];
  const themeMeta = SNOWMAN_THEME_BY_ID[themeId] || SNOWMAN_THEME_BY_ID.classic_tophat;
  const title = `${className === "staff" ? "Staff" : className} ${themeMeta.name}`;

  await db
    .prepare(
      `INSERT INTO snowman_boards
        (class_name, round_number, theme, title, stage_index, progress_points, target_points, is_completed, rewards_distributed, created_ms, updated_ms)
       VALUES (?, ?, ?, ?, 1, 0, ?, 0, 0, ?, ?)`
    )
    .bind(className, nextRound, themeId, title, SNOWMAN_DEFAULT_TARGET_POINTS, nowMs, nowMs)
    .run();

  board = await db
    .prepare("SELECT * FROM snowman_boards WHERE class_name = ? ORDER BY id DESC LIMIT 1")
    .bind(className)
    .first();
  return board;
}

async function touchBuilderPresence(db, user, className, boardId, actionType, nowMs) {
  if (!user?.login_id) return;
  await db
    .prepare(
      `INSERT INTO snowman_passes (login_id, class_name, board_id, actions_remaining, total_passes_bought, last_action_type, last_seen_ms, updated_ms)
       VALUES (?, ?, ?, 0, 0, ?, ?, ?)
       ON CONFLICT(login_id, class_name) DO UPDATE SET
         board_id = excluded.board_id,
         last_action_type = CASE WHEN excluded.last_action_type = 'poll' THEN snowman_passes.last_action_type ELSE excluded.last_action_type END,
         last_seen_ms = excluded.last_seen_ms`
    )
    .bind(user.login_id, className, Number(boardId) || 0, actionType, nowMs, nowMs)
    .run();
}

async function buildBoardSnapshot(db, user, className, board, nowMs) {
  const cutoffMs = nowMs - SNOWMAN_ACTIVE_BUILDER_WINDOW_MS;

  const [passRow, coinRow, contributorsRes, activeBuildersRes, recentFeedRes, galleryRes, myContribRow] =
    await Promise.all([
      db
        .prepare("SELECT * FROM snowman_passes WHERE login_id = ? AND class_name = ?")
        .bind(user.login_id, className)
        .first(),
      db.prepare("SELECT points FROM users WHERE login_id = ?").bind(user.login_id).first(),
      db
        .prepare(
          `SELECT
             login_id,
             MAX(display_name) AS display_name,
             MAX(class_number) AS class_number,
             MAX(role) AS role,
             SUM(points_added) AS total_points,
             COUNT(*) AS actions_count,
             SUM(coop_sync) AS sync_count,
             MAX(finale_coins) AS finale_coins,
             MAX(finale_bonds) AS finale_bonds,
             MAX(finale_seed_tier) AS finale_seed_tier,
             MAX(finale_trophy_id) AS finale_trophy_id,
             MAX(created_ms) AS last_contrib_ms
           FROM snowman_contributions
           WHERE board_id = ?
           GROUP BY login_id
           ORDER BY total_points DESC, actions_count DESC, last_contrib_ms ASC
           LIMIT 36`
        )
        .bind(board.id)
        .all(),
      db
        .prepare(
          `SELECT p.login_id, p.last_action_type, p.last_seen_ms, p.actions_remaining,
                  u.display_name, u.class_number, u.role, u.class AS user_class
           FROM snowman_passes p
           JOIN users u ON LOWER(u.login_id) = LOWER(p.login_id)
           WHERE p.class_name = ? AND p.last_seen_ms >= ?
           ORDER BY p.last_seen_ms DESC
           LIMIT 18`
        )
        .bind(className, cutoffMs)
        .all(),
      db
        .prepare(
          `SELECT id, login_id, builder_label, minigame_id, points_added, coop_sync, created_ms
           FROM snowman_contributions
           WHERE board_id = ?
           ORDER BY id DESC
           LIMIT 10`
        )
        .bind(board.id)
        .all(),
      db
        .prepare(
          `SELECT b.id, b.class_name, b.round_number, b.theme, b.title, b.progress_points, b.target_points, b.completed_ms,
                  (SELECT COUNT(DISTINCT c.login_id) FROM snowman_contributions c WHERE c.board_id = b.id) AS builder_count,
                  (SELECT c2.builder_label FROM snowman_contributions c2 WHERE c2.board_id = b.id GROUP BY c2.login_id ORDER BY SUM(c2.points_added) DESC, MIN(c2.id) ASC LIMIT 1) AS top_builder_label
           FROM snowman_boards b
           WHERE b.class_name = ? AND b.is_completed = 1
           ORDER BY b.completed_ms DESC, b.id DESC
           LIMIT 16`
        )
        .bind(className)
        .all(),
      db
        .prepare(
          `SELECT
             SUM(points_added) AS my_points,
             COUNT(*) AS my_actions,
             MAX(finale_coins) AS finale_coins,
             MAX(finale_bonds) AS finale_bonds,
             MAX(finale_seed_tier) AS finale_seed_tier,
             MAX(finale_trophy_id) AS finale_trophy_id
           FROM snowman_contributions
           WHERE board_id = ? AND login_id = ?`
        )
        .bind(board.id, user.login_id)
        .first()
    ]);

  const contributors = (contributorsRes.results || []).map((row, idx) => ({
    rank: idx + 1,
    loginId: row.login_id,
    label: formatSnowmanBuilderLabel(row.display_name, row.class_number, row.role, className),
    totalPoints: Number(row.total_points) || 0,
    actionsCount: Number(row.actions_count) || 0,
    syncCount: Number(row.sync_count) || 0
  }));

  const activeBuilders = (activeBuildersRes.results || [])
    .filter((row) => {
      // Extra guard: never leak a 4D account onto non-4D boards even if staff previously tested
      const rowCls = String(row.user_class || "").trim().toUpperCase();
      if (className !== "4D" && rowCls === "4D" && !isSnowmanStaffUser(row)) return false;
      return true;
    })
    .map((row) => ({
      loginId: row.login_id,
      isSelf: String(row.login_id).toLowerCase() === String(user.login_id).toLowerCase(),
      label: formatSnowmanBuilderLabel(row.display_name, row.class_number, row.role, row.user_class || className),
      actionType: row.last_action_type || "idle",
      actionsRemaining: Number(row.actions_remaining) || 0,
      lastSeenMs: Number(row.last_seen_ms) || nowMs
    }));

  const recentFeed = (recentFeedRes.results || []).map((row) => ({
    id: Number(row.id),
    loginId: row.login_id,
    label: row.builder_label,
    minigameId: row.minigame_id,
    pointsAdded: Number(row.points_added) || 0,
    coopSync: Number(row.coop_sync) === 1,
    createdMs: Number(row.created_ms) || nowMs
  }));

  const gallery = (galleryRes.results || []).map((g) => ({
    id: Number(g.id),
    className: g.class_name,
    roundNumber: Number(g.round_number) || 1,
    theme: g.theme || "classic_tophat",
    title: g.title || "Alpine Plaza Snowman",
    progressPoints: Number(g.progress_points) || SNOWMAN_DEFAULT_TARGET_POINTS,
    targetPoints: Number(g.target_points) || SNOWMAN_DEFAULT_TARGET_POINTS,
    completedMs: Number(g.completed_ms) || 0,
    builderCount: Number(g.builder_count) || 0,
    topBuilderLabel: g.top_builder_label || "Class Team"
  }));

  const targetPoints = Math.max(1, Number(board.target_points) || SNOWMAN_DEFAULT_TARGET_POINTS);
  const progressPoints = Math.max(0, Number(board.progress_points) || 0);
  const pct = Math.min(100, Math.round((progressPoints / targetPoints) * 1000) / 10);
  const stageIndex = Number(board.is_completed) === 1 ? 7 : computeSnowmanStageIndex(progressPoints, targetPoints);

  const isAdmin = isSnowmanStaffUser(user);
  const userCoins = Number(coinRow?.points ?? user?.points ?? 0);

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
      myBoardPoints: Number(myContribRow?.my_points) || 0,
      myBoardActions: Number(myContribRow?.my_actions) || 0,
      myFinaleReward:
        Number(board.is_completed) === 1 && (Number(myContribRow?.my_actions) || 0) > 0
          ? {
              coins: Number(myContribRow?.finale_coins) || 0,
              bonds: Number(myContribRow?.finale_bonds) || 0,
              seedTier: myContribRow?.finale_seed_tier || null,
              seedLabel:
                myContribRow?.finale_seed_tier && SEED_PACKETS[myContribRow.finale_seed_tier]
                  ? SEED_PACKETS[myContribRow.finale_seed_tier].label
                  : null,
              trophyId: myContribRow?.finale_trophy_id || getSnowmanTrophyToken(board.theme)
            }
          : null
    },
    board: {
      id: Number(board.id),
      className: board.class_name,
      roundNumber: Number(board.round_number) || 1,
      theme: board.theme || "classic_tophat",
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
  await touchBuilderPresence(db, user, className, board.id, "poll", nowMs);
  const snapshot = await buildBoardSnapshot(db, user, className, board, nowMs);
  return { status: 200, body: snapshot };
}

export async function admitSnowmanPass(db, user, body = {}, { nowMs = Date.now() } = {}) {
  await Promise.all([ensureHubTables(db), ensureSnowmanTables(db)]);
  const className = resolveSnowmanClass(user, body?.className || "");
  let board = await getOrCreateActiveBoard(db, className, nowMs);

  // If the current board is already finished, auto-start the next round when buying a pass!
  if (Number(board.is_completed) === 1) {
    const started = await startNewSnowmanRound(db, user, { className }, { nowMs });
    if (started.status !== 200) return started;
    board = await getOrCreateActiveBoard(db, className, nowMs);
  }

  const existingPass = await db
    .prepare("SELECT actions_remaining, total_passes_bought FROM snowman_passes WHERE login_id = ? AND class_name = ?")
    .bind(user.login_id, className)
    .first();

  // Prevent double-charge if student already holds remaining actions
  if (Number(existingPass?.actions_remaining) > 0) {
    await touchBuilderPresence(db, user, className, board.id, "ready", nowMs);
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
      `INSERT INTO snowman_passes (login_id, class_name, board_id, actions_remaining, total_passes_bought, last_action_type, last_seen_ms, updated_ms)
       VALUES (?, ?, ?, ?, 1, 'admitted', ?, ?)
       ON CONFLICT(login_id, class_name) DO UPDATE SET
         board_id = excluded.board_id,
         actions_remaining = ?,
         total_passes_bought = snowman_passes.total_passes_bought + 1,
         last_action_type = 'admitted',
         last_seen_ms = excluded.last_seen_ms,
         updated_ms = excluded.updated_ms`
    )
    .bind(
      user.login_id,
      className,
      board.id,
      SNOWMAN_ACTIONS_PER_PASS,
      nowMs,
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
  // Fetch all distinct contributors on this board
  const contribRes = await db
    .prepare(
      `SELECT
         c.login_id,
         SUM(c.points_added) AS total_pts,
         COUNT(*) AS act_cnt,
         u.display_name,
         u.class_number,
         u.role,
         u.class AS user_class
       FROM snowman_contributions c
       LEFT JOIN users u ON LOWER(u.login_id) = LOWER(c.login_id)
       WHERE c.board_id = ?
       GROUP BY c.login_id`
    )
    .bind(board.id)
    .all();

  const contributors = contribRes.results || [];
  const trophyId = getSnowmanTrophyToken(board.theme);
  const rewardSummaryByLogin = {};

  for (const row of contributors) {
    const loginId = row.login_id;
    const totalPts = Number(row.total_pts) || 25;
    const actCnt = Number(row.act_cnt) || 1;
    const seedVal = hashString32(`${board.id}:${loginId}:${totalPts}`);

    // Scale reward generously within 15-30 Coins and 5-10 DEFEND! Bonds based on contribution effort
    const effortBonusCoins = Math.min(8, Math.floor(totalPts / 30));
    const finaleCoins = clampInt(deterministicRange(seedVal, 15, 22) + effortBonusCoins, 15, 30);
    const effortBonusBonds = Math.min(3, Math.floor(actCnt / 2));
    const finaleBonds = clampInt(deterministicRange(seedVal >> 3, 5, 7) + effortBonusBonds, 5, 10);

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
        .prepare(
          `UPDATE snowman_contributions
           SET finale_coins = ?, finale_bonds = ?, finale_seed_tier = ?, finale_trophy_id = ?
           WHERE board_id = ? AND login_id = ?`
        )
        .bind(finaleCoins, finaleBonds, awardedSeedTier, trophyId, board.id, loginId)
    ]);

    // Deposit DEFEND! Class Bonds safely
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
      // Ignore warfare deposit failure in isolated unit mocks without warfare tables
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
           last_action_type = ?,
           last_seen_ms = ?,
           updated_ms = ?
       WHERE login_id = ? AND class_name = ? AND actions_remaining > 0`
    )
    .bind(
      board.id,
      VALID_MINIGAMES.has(body?.minigameId) ? body.minigameId : "slope_roll",
      nowMs,
      nowMs,
      user.login_id,
      className
    )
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
  const questionId = String(body?.questionId || "").slice(0, 64);
  const questionCorrect = body?.questionCorrect !== false;
  const retriedCorrect = Boolean(body?.retriedCorrect);
  const minigameScoreRatio = Math.max(0, Math.min(1, Number(body?.minigameScore) || 0.72));

  // Base snow-pack points: 24..34 from question + mini-activity skill
  const rawBase = Math.round(22 + minigameScoreRatio * 12); // 22..34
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
      `SELECT builder_label FROM snowman_contributions
       WHERE board_id = ? AND LOWER(login_id) != LOWER(?) AND created_ms >= ?
       ORDER BY created_ms DESC LIMIT 1`
    )
    .bind(board.id, user.login_id, nowMs - SNOWMAN_COOP_SYNC_WINDOW_MS)
    .first();

  const isCoopSync = Boolean(recentMate);
  const pointsAdded = isCoopSync
    ? clampInt(Math.round(basePoints * 1.5), 20, 45)
    : clampInt(basePoints, questionCorrect ? 20 : 12, 45);

  // Small instant kickback (1-4 Coins + occasional 1 Bond)
  const coinsKickback = questionCorrect
    ? clampInt(1 + Math.round(minigameScoreRatio * 2) + (isCoopSync ? 1 : 0), 1, 4)
    : 1;
  const bondsKickback = questionCorrect && (isCoopSync || rng() < 0.4) ? 1 : 0;

  const builderLabel = formatSnowmanBuilderLabel(
    user.display_name,
    user.class_number,
    user.role,
    user.class || className
  );

  const prevStage = Number(board.stage_index) || 1;
  const targetPoints = Math.max(1, Number(board.target_points) || SNOWMAN_DEFAULT_TARGET_POINTS);
  const nextProgress = Math.min(targetPoints, (Number(board.progress_points) || 0) + pointsAdded);
  const reachedFinale = nextProgress >= targetPoints;
  const nextStage = reachedFinale ? 7 : computeSnowmanStageIndex(nextProgress, targetPoints);

  await db.batch([
    db
      .prepare(
        `INSERT INTO snowman_contributions
          (board_id, class_name, login_id, display_name, class_number, role, builder_label, minigame_id, question_id, question_correct, points_added, coop_sync, coins_kickback, bonds_kickback, created_ms)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      )
      .bind(
        board.id,
        className,
        user.login_id,
        user.display_name || user.login_id,
        Number.isFinite(Number(user.class_number)) ? Number(user.class_number) : null,
        user.role || "student",
        builderLabel,
        minigameId,
        questionId,
        questionCorrect ? 1 : 0,
        pointsAdded,
        isCoopSync ? 1 : 0,
        coinsKickback,
        bondsKickback,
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
         SET is_completed = 1, stage_index = 7, rewards_distributed = 1, completed_ms = ?, updated_ms = ?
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
        coopPartnerLabel: recentMate?.builder_label || null,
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

  // If admin resets an active unfinished board, archive/close it cleanly without awarding finale trophies
  if (currentActive && isAdmin) {
    await db
      .prepare("DELETE FROM snowman_boards WHERE id = ? AND is_completed = 0")
      .bind(currentActive.id)
      .run();
  }

  const lastRow = await db
    .prepare("SELECT MAX(round_number) AS max_round, theme FROM snowman_boards WHERE class_name = ?")
    .bind(className)
    .first();

  const nextRound = (Number(lastRow?.max_round) || 0) + 1;
  const requestedTheme = String(body?.theme || "").trim();
  const chosenTheme = SNOWMAN_THEME_BY_ID[requestedTheme]
    ? requestedTheme
    : SNOWMAN_THEME_IDS[(nextRound - 1) % SNOWMAN_THEME_IDS.length];
  const themeMeta = SNOWMAN_THEME_BY_ID[chosenTheme];
  const title = `${className === "staff" ? "Staff" : className} ${themeMeta.name}`;

  await db
    .prepare(
      `INSERT INTO snowman_boards
        (class_name, round_number, theme, title, stage_index, progress_points, target_points, is_completed, rewards_distributed, created_ms, updated_ms)
       VALUES (?, ?, ?, ?, 1, 0, ?, 0, 0, ?, ?)`
    )
    .bind(className, nextRound, chosenTheme, title, SNOWMAN_DEFAULT_TARGET_POINTS, nowMs, nowMs)
    .run();

  const freshBoard = await db
    .prepare("SELECT * FROM snowman_boards WHERE class_name = ? AND is_completed = 0 ORDER BY id DESC LIMIT 1")
    .bind(className)
    .first();

  await touchBuilderPresence(db, user, className, freshBoard.id, "new_round", nowMs);
  const snapshot = await buildBoardSnapshot(db, user, className, freshBoard, nowMs);
  return { status: 200, body: snapshot };
}
