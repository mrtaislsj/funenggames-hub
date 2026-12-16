// The SLSJ Past Tense Championship — Backend Persistence, Rewards & Leaderboards
// Strictly ZERO Unicode emojis and ZERO SVG elements anywhere in this module.

import { depositExactClassBonds } from "./warfare.js";

export const PAST_TRIAL_CAMPAIGN = Object.freeze({
  id: "greek_olympic_2026",
  title: "Campaign I: Greek Olympic Trial",
  theme: "Ancient Greek Colosseum & Olympic Amphitheater",
  startDate: "2026-12-16",
  endDate: "2027-01-11",
  endsLabel: "Campaign I: Active until 11 Jan 2027"
});

export const PAST_TRIAL_MODES = Object.freeze(["blitz_100", "sudden_death", "sprint_30"]);
export const P3_CLASSES = Object.freeze(["3A", "3B", "3C"]);
export const P4_CLASSES = Object.freeze(["4A", "4B", "4C"]);
export const PUBLIC_CLASSES = Object.freeze(["3A", "3B", "3C", "4A", "4B", "4C"]);
export const HIDDEN_CLASS = "4D";

export const CLASS_CAMPAIGN_MILESTONES = Object.freeze([
  { runs: 25, title: "Bronze Olive Wreath", tier: "bronze" },
  { runs: 75, title: "Silver Parthenon Banner", tier: "silver" },
  { runs: 150, title: "Golden Laurel Standard", tier: "gold" },
  { runs: 300, title: "Aegean Champion Crest", tier: "gold" },
  { runs: 500, title: "Olympic Torch Sovereign", tier: "champion" },
  { runs: 800, title: "Mount Olympus Legend", tier: "champion" }
]);

const SEED_TIER_LABELS = Object.freeze({
  meadow: "Meadow Seed Packet",
  cloudforest: "Cloudforest Seed Packet",
  celestial: "Celestial Seed Packet"
});

const TIER_CONFIG = Object.freeze({
  practice: {
    key: "practice",
    label: "Practice Attempt",
    coinsMin: 1,
    coinsMax: 2,
    bondsMin: 0,
    bondsMax: 1,
    seedChance: 0.05,
    seedWeights: { meadow: 1.0, cloudforest: 0, celestial: 0 }
  },
  bronze: {
    key: "bronze",
    label: "Bronze Laurel",
    coinsMin: 3,
    coinsMax: 6,
    bondsMin: 1,
    bondsMax: 2,
    seedChance: 0.15,
    seedWeights: { meadow: 0.8, cloudforest: 0.18, celestial: 0.02 }
  },
  silver: {
    key: "silver",
    label: "Silver Laurel",
    coinsMin: 7,
    coinsMax: 11,
    bondsMin: 3,
    bondsMax: 5,
    seedChance: 0.28,
    seedWeights: { meadow: 0.65, cloudforest: 0.28, celestial: 0.07 }
  },
  gold: {
    key: "gold",
    label: "Gold Laurel",
    coinsMin: 12,
    coinsMax: 16,
    bondsMin: 6,
    bondsMax: 9,
    seedChance: 0.42,
    seedWeights: { meadow: 0.5, cloudforest: 0.37, celestial: 0.13 }
  },
  champion_s: {
    key: "champion_s",
    label: "Champion S-Rank",
    coinsMin: 18,
    coinsMax: 25,
    bondsMin: 10,
    bondsMax: 15,
    seedChance: 0.55,
    seedWeights: { meadow: 0.38, cloudforest: 0.42, celestial: 0.2 }
  }
});

let _tablesReady = false;

export function isStaffOrAdmin(user) {
  if (!user) return false;
  const role = String(user.role || "").trim().toLowerCase();
  const cls = String(user.class || user.class_name || "").trim().toLowerCase();
  return role === "admin" || role === "teacher" || cls === "staff";
}

export function normalizeClassCode(raw) {
  const s = String(raw || "").trim().toUpperCase();
  if (!s) return "";
  if (s === "STAFF" || s === "ADMIN" || s === "TEACHER") return "STAFF";
  return s;
}

export function formatTrialNameplate(row) {
  const name = String(row?.display_name || row?.login_id || "Challenger").trim();
  const role = String(row?.role || "").trim().toLowerCase();
  const cls = normalizeClassCode(row?.class_name ?? row?.class);
  if (role === "admin" || role === "teacher" || cls === "STAFF") {
    return `${name} \u00b7 Staff`;
  }
  const numStr = String(row?.class_number ?? "").trim().replace(/^no\.?\s*/i, "");
  if (numStr) {
    return `${name} \u00b7 ${numStr}`;
  }
  return cls ? `${name} \u00b7 ${cls}` : name;
}

export function normalizeModeId(raw) {
  const m = String(raw || "blitz_100").trim().toLowerCase();
  return PAST_TRIAL_MODES.includes(m) ? m : "blitz_100";
}

export async function ensurePastTrialTables(db) {
  if (!db) return;
  if (_tablesReady) return;
  await db.batch([
    db.prepare(`CREATE TABLE IF NOT EXISTS past_trial_runs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      campaign_id TEXT NOT NULL DEFAULT 'greek_olympic_2026',
      login_id TEXT NOT NULL,
      display_name TEXT NOT NULL,
      class_name TEXT NOT NULL,
      class_number TEXT NOT NULL DEFAULT '',
      role TEXT NOT NULL DEFAULT 'student',
      mode_id TEXT NOT NULL,
      score INTEGER NOT NULL DEFAULT 0,
      streak INTEGER NOT NULL DEFAULT 0,
      correct_count INTEGER NOT NULL DEFAULT 0,
      total_answered INTEGER NOT NULL DEFAULT 0,
      accuracy_pct REAL NOT NULL DEFAULT 0,
      time_ms INTEGER NOT NULL DEFAULT 0,
      penalty_ms INTEGER NOT NULL DEFAULT 0,
      remaining_ms INTEGER NOT NULL DEFAULT 0,
      tier_key TEXT NOT NULL DEFAULT 'practice',
      coins_awarded INTEGER NOT NULL DEFAULT 0,
      bonds_awarded INTEGER NOT NULL DEFAULT 0,
      seed_tier TEXT,
      is_new_pb INTEGER NOT NULL DEFAULT 0,
      created_ms INTEGER NOT NULL
    )`),
    db.prepare("CREATE INDEX IF NOT EXISTS idx_pt_runs_class ON past_trial_runs (class_name, mode_id, created_ms DESC)"),
    db.prepare("CREATE INDEX IF NOT EXISTS idx_pt_runs_login ON past_trial_runs (login_id, mode_id, created_ms DESC)"),
    db.prepare(`CREATE TABLE IF NOT EXISTS past_trial_bests (
      login_id TEXT NOT NULL,
      mode_id TEXT NOT NULL,
      display_name TEXT NOT NULL,
      class_name TEXT NOT NULL,
      class_number TEXT NOT NULL DEFAULT '',
      role TEXT NOT NULL DEFAULT 'student',
      best_score INTEGER NOT NULL DEFAULT 0,
      best_streak INTEGER NOT NULL DEFAULT 0,
      best_time_ms INTEGER NOT NULL DEFAULT 0,
      best_accuracy REAL NOT NULL DEFAULT 0,
      best_remaining_ms INTEGER NOT NULL DEFAULT 0,
      best_medal INTEGER NOT NULL DEFAULT 0,
      runs_count INTEGER NOT NULL DEFAULT 0,
      updated_ms INTEGER NOT NULL,
      PRIMARY KEY (login_id, mode_id)
    )`),
    db.prepare("CREATE INDEX IF NOT EXISTS idx_pt_bests_mode_class ON past_trial_bests (mode_id, class_name)"),
    db.prepare(`CREATE TABLE IF NOT EXISTS past_trial_schools (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      school_name TEXT NOT NULL UNIQUE,
      short_code TEXT NOT NULL DEFAULT '',
      blitz_avg REAL NOT NULL DEFAULT 0,
      sudden_death_avg REAL NOT NULL DEFAULT 0,
      sprint_avg_ms INTEGER NOT NULL DEFAULT 0,
      top_score INTEGER NOT NULL DEFAULT 0,
      participants INTEGER NOT NULL DEFAULT 0,
      updated_ms INTEGER NOT NULL
    )`),
    db.prepare(`CREATE TABLE IF NOT EXISTS greenhouse_seeds (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      login_id TEXT NOT NULL,
      tier TEXT NOT NULL,
      species_id INTEGER,
      source TEXT NOT NULL,
      source_ref TEXT UNIQUE,
      opened INTEGER NOT NULL DEFAULT 0,
      created_ms INTEGER NOT NULL
    )`)
  ]);
  _tablesReady = true;
}

export function resetPastTrialTablesCache() {
  _tablesReady = false;
}

function randInt(min, max, rng = Math.random) {
  if (max <= min) return min;
  return min + Math.floor(rng() * (max - min + 1));
}

function pickSeedTier(weights, rng = Math.random) {
  const r = rng();
  if (r < weights.meadow) return "meadow";
  if (r < weights.meadow + weights.cloudforest) return "cloudforest";
  return "celestial";
}

export function evaluatePerformanceTier({ modeId, accuracyPct, streak, totalAnswered, timeMs }) {
  const mode = normalizeModeId(modeId);
  const acc = Number(accuracyPct) || 0;
  const st = Number(streak) || 0;
  const total = Number(totalAnswered) || 0;
  const elapsed = Number(timeMs) || 0;

  if (mode === "sudden_death") {
    if (st >= 25) return TIER_CONFIG.champion_s;
    if (st >= 15) return TIER_CONFIG.gold;
    if (st >= 8) return TIER_CONFIG.silver;
    if (st >= 3) return TIER_CONFIG.bronze;
    return TIER_CONFIG.practice;
  }

  const strongPace =
    mode === "blitz_100"
      ? total >= 15 || st >= 25
      : elapsed > 0 && elapsed <= 135000;

  if ((acc >= 95 && strongPace) || st >= 25) return TIER_CONFIG.champion_s;
  if (acc >= 85 || st >= 15) return TIER_CONFIG.gold;
  if (acc >= 70 || st >= 8) return TIER_CONFIG.silver;
  if (acc >= 50 || st >= 3) return TIER_CONFIG.bronze;
  return TIER_CONFIG.practice;
}

export function isBetterPersonalBest(modeId, prev, candidate) {
  if (!prev) return true;
  const mode = normalizeModeId(modeId);
  if (mode === "blitz_100") {
    if (candidate.score !== prev.best_score) return candidate.score > prev.best_score;
    if (candidate.accuracyPct !== prev.best_accuracy) return candidate.accuracyPct > prev.best_accuracy;
    return candidate.remainingMs > prev.best_remaining_ms;
  }
  if (mode === "sudden_death") {
    if (candidate.streak !== prev.best_streak) return candidate.streak > prev.best_streak;
    return candidate.score > prev.best_score;
  }
  // sprint_30: Championship Medal (>= 80% accuracy) outranks non-medal; among equal medal status, fastest time_ms wins
  const prevMedal = Number(prev.best_medal) || 0;
  const candMedal = candidate.medal ? 1 : 0;
  if (candMedal !== prevMedal) return candMedal > prevMedal;
  if (prev.best_time_ms <= 0) return candidate.timeMs > 0;
  if (candidate.timeMs !== prev.best_time_ms) return candidate.timeMs < prev.best_time_ms;
  return candidate.accuracyPct > prev.best_accuracy;
}

export async function submitPastTrialRun(db, user, payload = {}, { rng = Math.random, nowMs = Date.now() } = {}) {
  if (!user?.login_id) {
    return { status: 401, body: { ok: false, error: "Authentication required." } };
  }
  await ensurePastTrialTables(db);

  const modeId = normalizeModeId(payload.mode_id ?? payload.modeId);
  const score = Math.max(0, Math.min(250000, Math.round(Number(payload.score) || 0)));
  const streak = Math.max(0, Math.min(500, Math.round(Number(payload.streak) || 0)));
  const correctCount = Math.max(0, Math.min(500, Math.round(Number(payload.correct_count ?? payload.correctCount) || 0)));
  const totalAnswered = Math.max(correctCount, Math.min(500, Math.round(Number(payload.total_answered ?? payload.totalAnswered) || 0)));
  const timeMs = Math.max(0, Math.min(1800000, Math.round(Number(payload.time_ms ?? payload.timeMs) || 0)));
  const penaltyMs = Math.max(0, Math.min(600000, Math.round(Number(payload.penalty_ms ?? payload.penaltyMs) || 0)));
  const remainingMs = Math.max(0, Math.min(100000, Math.round(Number(payload.remaining_ms ?? payload.remainingMs) || 0)));
  const rawDurationMs = Math.max(0, Math.round(Number(payload.elapsed_ms ?? payload.elapsedMs ?? timeMs) || 0));

  // Effort floor enforcement
  const meetsEffortFloor =
    modeId === "sudden_death"
      ? streak >= 3
      : totalAnswered >= 5;

  if (!meetsEffortFloor) {
    return {
      status: 200,
      body: {
        ok: true,
        qualified: false,
        reason:
          modeId === "sudden_death"
            ? "Reach a streak of at least 3 to qualify for rewards and leaderboard ranking."
            : "Answer at least 5 questions to qualify for rewards and leaderboard ranking.",
        mode_id: modeId,
        tier: { key: "unqualified", label: "Warm-Up" },
        is_new_pb: false,
        rewards: { coins: 0, bonds: 0, seed: null, pb_bonus_applied: false }
      }
    };
  }

  // Realistic timing anti-tamper guard
  const minPlausibleMs = Math.max(900, totalAnswered * 180);
  if (rawDurationMs > 0 && rawDurationMs < minPlausibleMs) {
    return {
      status: 400,
      body: { ok: false, error: "Run timing failed realistic response validation." }
    };
  }
  if (modeId === "sprint_30" && totalAnswered < 30) {
    return {
      status: 400,
      body: { ok: false, error: "30-Question Sprint requires all 30 questions to be completed." }
    };
  }

  const accuracyPct = totalAnswered > 0 ? Math.round((correctCount / totalAnswered) * 1000) / 10 : 0;
  const medalEarned = modeId === "sprint_30" ? accuracyPct >= 80 : accuracyPct >= 50 || streak >= 3;
  const className = isStaffOrAdmin(user) ? "STAFF" : normalizeClassCode(user.class) || "4A";
  const classNum = isStaffOrAdmin(user) ? "" : String(user.class_number ?? "").trim().replace(/^no\.?\s*/i, "");
  const displayName = String(user.display_name || user.login_id).trim();
  const role = String(user.role || "student").trim().toLowerCase();

  const prevBest = await db
    .prepare("SELECT * FROM past_trial_bests WHERE LOWER(login_id) = LOWER(?) AND mode_id = ?")
    .bind(user.login_id, modeId)
    .first();

  const candidate = {
    score,
    streak,
    timeMs: modeId === "sprint_30" ? timeMs : rawDurationMs,
    accuracyPct,
    remainingMs,
    medal: medalEarned
  };
  const isNewPb = isBetterPersonalBest(modeId, prevBest, candidate);

  const tier = evaluatePerformanceTier({
    modeId,
    accuracyPct,
    streak,
    totalAnswered,
    timeMs: candidate.timeMs
  });

  let coinsAwarded = randInt(tier.coinsMin, tier.coinsMax, rng);
  let bondsAwarded = randInt(tier.bondsMin, tier.bondsMax, rng);
  let seedChance = tier.seedChance;

  if (isNewPb) {
    coinsAwarded += 5;
    bondsAwarded += 3;
    seedChance = Math.min(1, seedChance + 0.1);
  }

  let seedTier = null;
  if (rng() < seedChance) {
    seedTier = pickSeedTier(tier.seedWeights, rng);
  }

  const sourceRef = `past_trial:${user.login_id}:${modeId}:${nowMs}:${Math.floor(rng() * 1e6)}`;

  const statements = [
    db
      .prepare(
        `INSERT INTO past_trial_runs (
          campaign_id, login_id, display_name, class_name, class_number, role, mode_id,
          score, streak, correct_count, total_answered, accuracy_pct, time_ms, penalty_ms,
          remaining_ms, tier_key, coins_awarded, bonds_awarded, seed_tier, is_new_pb, created_ms
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      )
      .bind(
        PAST_TRIAL_CAMPAIGN.id,
        user.login_id,
        displayName,
        className,
        classNum,
        role,
        modeId,
        score,
        streak,
        correctCount,
        totalAnswered,
        accuracyPct,
        candidate.timeMs,
        penaltyMs,
        remainingMs,
        tier.key,
        coinsAwarded,
        bondsAwarded,
        seedTier,
        isNewPb ? 1 : 0,
        nowMs
      ),
    db
      .prepare("UPDATE users SET points = COALESCE(points, 0) + ? WHERE LOWER(login_id) = LOWER(?)")
      .bind(coinsAwarded, user.login_id)
  ];

  if (!prevBest) {
    statements.push(
      db
        .prepare(
          `INSERT INTO past_trial_bests (
            login_id, mode_id, display_name, class_name, class_number, role,
            best_score, best_streak, best_time_ms, best_accuracy, best_remaining_ms,
            best_medal, runs_count, updated_ms
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?)`
        )
        .bind(
          user.login_id,
          modeId,
          displayName,
          className,
          classNum,
          role,
          score,
          streak,
          candidate.timeMs,
          accuracyPct,
          remainingMs,
          medalEarned ? 1 : 0,
          nowMs
        )
    );
  } else if (isNewPb) {
    statements.push(
      db
        .prepare(
          `UPDATE past_trial_bests
           SET display_name = ?, class_name = ?, class_number = ?, role = ?,
               best_score = ?, best_streak = ?, best_time_ms = ?, best_accuracy = ?,
               best_remaining_ms = ?, best_medal = ?, runs_count = runs_count + 1, updated_ms = ?
           WHERE LOWER(login_id) = LOWER(?) AND mode_id = ?`
        )
        .bind(
          displayName,
          className,
          classNum,
          role,
          score,
          streak,
          candidate.timeMs,
          accuracyPct,
          remainingMs,
          medalEarned ? 1 : 0,
          nowMs,
          user.login_id,
          modeId
        )
    );
  } else {
    statements.push(
      db
        .prepare(
          `UPDATE past_trial_bests
           SET display_name = ?, class_name = ?, class_number = ?, role = ?,
               runs_count = runs_count + 1, updated_ms = ?
           WHERE LOWER(login_id) = LOWER(?) AND mode_id = ?`
        )
        .bind(displayName, className, classNum, role, nowMs, user.login_id, modeId)
    );
  }

  if (seedTier) {
    statements.push(
      db
        .prepare(
          `INSERT OR IGNORE INTO greenhouse_seeds (login_id, tier, species_id, source, source_ref, opened, created_ms)
           VALUES (?, ?, NULL, 'past_trial', ?, 0, ?)`
        )
        .bind(user.login_id, seedTier, sourceRef, nowMs)
    );
  }

  await db.batch(statements);

  let depositedBonds = 0;
  if (bondsAwarded > 0) {
    try {
      const dep = await depositExactClassBonds(
        db,
        user,
        { game: "past-trial", bondsAwarded, label: "SLSJ Past Tense Championship" },
        nowMs
      );
      depositedBonds = dep?.bondsAwarded ?? bondsAwarded;
    } catch {
      depositedBonds = 0;
    }
  }

  const updatedUser = await db
    .prepare("SELECT points FROM users WHERE LOWER(login_id) = LOWER(?)")
    .bind(user.login_id)
    .first();

  return {
    status: 200,
    body: {
      ok: true,
      qualified: true,
      mode_id: modeId,
      campaign: PAST_TRIAL_CAMPAIGN,
      tier: { key: tier.key, label: tier.label },
      is_new_pb: isNewPb,
      medal_earned: medalEarned,
      stats: {
        score,
        streak,
        correct_count: correctCount,
        total_answered: totalAnswered,
        accuracy_pct: accuracyPct,
        time_ms: candidate.timeMs,
        penalty_ms: penaltyMs,
        remaining_ms: remainingMs
      },
      rewards: {
        coins: coinsAwarded,
        bonds: depositedBonds,
        seed: seedTier ? { tier: seedTier, label: SEED_TIER_LABELS[seedTier] } : null,
        pb_bonus_applied: isNewPb
      },
      total_points: Number(updatedUser?.points) || 0
    }
  };
}

function orderBySqlForMode(modeId) {
  const mode = normalizeModeId(modeId);
  if (mode === "sudden_death") {
    return "best_streak DESC, best_score DESC, best_accuracy DESC, updated_ms ASC";
  }
  if (mode === "sprint_30") {
    return "best_medal DESC, CASE WHEN best_time_ms <= 0 THEN 999999999 ELSE best_time_ms END ASC, best_accuracy DESC, updated_ms ASC";
  }
  return "best_score DESC, best_accuracy DESC, best_remaining_ms DESC, updated_ms ASC";
}

function formatLeaderboardRow(row, rank) {
  return {
    rank,
    login_id: row.login_id,
    display_name: row.display_name,
    nameplate: formatTrialNameplate(row),
    class_name: row.class_name,
    class_number: row.class_number,
    role: row.role,
    best_score: Number(row.best_score) || 0,
    best_streak: Number(row.best_streak) || 0,
    best_time_ms: Number(row.best_time_ms) || 0,
    best_accuracy: Number(row.best_accuracy) || 0,
    best_remaining_ms: Number(row.best_remaining_ms) || 0,
    best_medal: Boolean(Number(row.best_medal)),
    runs_count: Number(row.runs_count) || 0,
    updated_ms: Number(row.updated_ms) || 0
  };
}

function computeTop15ClassCup(rows, modeId, allowedClasses) {
  const mode = normalizeModeId(modeId);
  const byClass = new Map();
  for (const cls of allowedClasses) {
    byClass.set(cls, []);
  }
  for (const r of rows) {
    const cls = normalizeClassCode(r.class_name);
    if (!byClass.has(cls)) continue;
    byClass.get(cls).push(r);
  }

  const standings = [];
  for (const [cls, list] of byClass.entries()) {
    const top15 = list.slice(0, 15);
    const count = top15.length;
    let avgMetric = 0;
    if (count > 0) {
      if (mode === "sudden_death") {
        avgMetric = Math.round((top15.reduce((s, r) => s + (Number(r.best_streak) || 0), 0) / count) * 10) / 10;
      } else if (mode === "sprint_30") {
        const valid = top15.filter((r) => Number(r.best_time_ms) > 0);
        avgMetric = valid.length > 0 ? Math.round(valid.reduce((s, r) => s + Number(r.best_time_ms), 0) / valid.length) : 0;
      } else {
        avgMetric = Math.round(top15.reduce((s, r) => s + (Number(r.best_score) || 0), 0) / count);
      }
    }
    standings.push({
      class_name: cls,
      participants: list.length,
      counted: count,
      avg_metric: avgMetric
    });
  }

  standings.sort((a, b) => {
    if (a.counted === 0 && b.counted === 0) return a.class_name.localeCompare(b.class_name);
    if (a.counted === 0) return 1;
    if (b.counted === 0) return -1;
    if (mode === "sprint_30") {
      return a.avg_metric - b.avg_metric;
    }
    return b.avg_metric - a.avg_metric;
  });

  return standings.map((s, idx) => ({ rank: idx + 1, ...s }));
}

function buildClassCampaignProgress(totalRuns) {
  const runs = Math.max(0, Number(totalRuns) || 0);
  const unlocked = CLASS_CAMPAIGN_MILESTONES.filter((m) => runs >= m.runs);
  const next = CLASS_CAMPAIGN_MILESTONES.find((m) => runs < m.runs) || CLASS_CAMPAIGN_MILESTONES[CLASS_CAMPAIGN_MILESTONES.length - 1];
  const prevTarget = unlocked.length > 0 ? unlocked[unlocked.length - 1].runs : 0;
  const pct = next.runs > prevTarget ? Math.min(100, Math.round(((runs - prevTarget) / (next.runs - prevTarget)) * 100)) : 100;
  return {
    total_runs: runs,
    unlocked_banners: unlocked,
    next_milestone: next,
    progress_pct: runs >= next.runs ? 100 : pct
  };
}

export async function getPastTrialLeaderboard(db, user, { modeId = "blitz_100", scope = "class", classFilter = "" } = {}) {
  await ensurePastTrialTables(db);
  const mode = normalizeModeId(modeId);
  const cleanScope = ["class", "p3", "p4", "interclass", "interschool"].includes(String(scope || "").toLowerCase())
    ? String(scope).toLowerCase()
    : "class";
  const isAdmin = String(user?.role || "").trim().toLowerCase() === "admin";
  const userClass = normalizeClassCode(user?.class);
  const orderSql = orderBySqlForMode(mode);

  const personalBestsRes = user?.login_id
    ? await db
        .prepare("SELECT * FROM past_trial_bests WHERE LOWER(login_id) = LOWER(?)")
        .bind(user.login_id)
        .all()
    : { results: [] };
  const myBests = {};
  for (const row of personalBestsRes.results || []) {
    myBests[row.mode_id] = formatLeaderboardRow(row, 0);
  }

  if (cleanScope === "class") {
    let targetClass = userClass;
    if (isAdmin && classFilter) {
      targetClass = normalizeClassCode(classFilter);
    } else if (userClass === HIDDEN_CLASS) {
      targetClass = HIDDEN_CLASS;
    } else if (!targetClass || targetClass === "STAFF") {
      targetClass = "4A";
    }

    const [rowsRes, runsCountRow] = await db.batch([
      db
        .prepare(`SELECT * FROM past_trial_bests WHERE mode_id = ? AND UPPER(TRIM(class_name)) = ? ORDER BY ${orderSql} LIMIT 60`)
        .bind(mode, targetClass),
      db
        .prepare("SELECT COUNT(*) AS cnt FROM past_trial_runs WHERE UPPER(TRIM(class_name)) = ?")
        .bind(targetClass)
    ]);

    const entries = (rowsRes.results || []).map((r, i) => formatLeaderboardRow(r, i + 1));
    const totalClassRuns = Number(runsCountRow.results?.[0]?.cnt) || 0;

    return {
      ok: true,
      campaign: PAST_TRIAL_CAMPAIGN,
      mode_id: mode,
      scope: cleanScope,
      target_class: targetClass,
      entries,
      class_campaign: buildClassCampaignProgress(totalClassRuns),
      my_bests: myBests,
      is_admin: isAdmin
    };
  }

  // Strict 4D isolation for P.3 / P.4 / Interclass / Inter-School
  // Hidden 4D never appears in 3A-4C Interclass or Inter-School boards.
  // Even for admin, Interclass P3/P4/Class Cup uses 3A-4C so Class Cup is accurate.
  if (cleanScope === "p3" || cleanScope === "p4" || cleanScope === "interclass") {
    const allowedClasses =
      cleanScope === "p3" ? P3_CLASSES : cleanScope === "p4" ? P4_CLASSES : PUBLIC_CLASSES;
    const placeholders = allowedClasses.map(() => "?").join(", ");
    const allRowsRes = await db
      .prepare(
        `SELECT * FROM past_trial_bests
         WHERE mode_id = ? AND UPPER(TRIM(class_name)) IN (${placeholders}) AND UPPER(TRIM(class_name)) != '4D'
         ORDER BY ${orderSql}`
      )
      .bind(mode, ...allowedClasses)
      .all();

    const allRows = allRowsRes.results || [];
    const entries = allRows.slice(0, 50).map((r, i) => formatLeaderboardRow(r, i + 1));
    const classCup = computeTop15ClassCup(allRows, mode, allowedClasses);

    return {
      ok: true,
      campaign: PAST_TRIAL_CAMPAIGN,
      mode_id: mode,
      scope: cleanScope,
      entries,
      class_cup: classCup,
      my_bests: myBests,
      is_admin: isAdmin
    };
  }

  // Inter-School scope
  const [schoolStudentsRes, partnerSchoolsRes] = await db.batch([
    db
      .prepare(
        `SELECT * FROM past_trial_bests
         WHERE mode_id = ? AND UPPER(TRIM(class_name)) != '4D'
         ORDER BY ${orderSql}`
      )
      .bind(mode),
    db.prepare("SELECT * FROM past_trial_schools ORDER BY school_name ASC")
  ]);

  const allStudents = schoolStudentsRes.results || [];
  const entries = allStudents.slice(0, 50).map((r, i) => formatLeaderboardRow(r, i + 1));

  // Compute Shek Lei St. John's live Top-15 average
  const top15 = allStudents.slice(0, 15);
  let slsjAvg = 0;
  let slsjTop = 0;
  if (top15.length > 0) {
    if (mode === "sudden_death") {
      slsjAvg = Math.round((top15.reduce((s, r) => s + (Number(r.best_streak) || 0), 0) / top15.length) * 10) / 10;
      slsjTop = Number(top15[0].best_streak) || 0;
    } else if (mode === "sprint_30") {
      const valid = top15.filter((r) => Number(r.best_time_ms) > 0);
      slsjAvg = valid.length > 0 ? Math.round(valid.reduce((s, r) => s + Number(r.best_time_ms), 0) / valid.length) : 0;
      slsjTop = valid.length > 0 ? Number(valid[0].best_time_ms) : 0;
    } else {
      slsjAvg = Math.round(top15.reduce((s, r) => s + (Number(r.best_score) || 0), 0) / top15.length);
      slsjTop = Number(top15[0].best_score) || 0;
    }
  }

  const schoolCup = [
    {
      id: 0,
      is_home_school: true,
      school_name: "Shek Lei St. John's",
      short_code: "SLSJ",
      avg_metric: slsjAvg,
      top_metric: slsjTop,
      participants: allStudents.length
    },
    ...(partnerSchoolsRes.results || []).map((s) => ({
      id: Number(s.id),
      is_home_school: false,
      school_name: s.school_name,
      short_code: s.short_code || "",
      avg_metric:
        mode === "sudden_death"
          ? Number(s.sudden_death_avg) || 0
          : mode === "sprint_30"
            ? Number(s.sprint_avg_ms) || 0
            : Number(s.blitz_avg) || 0,
      top_metric: Number(s.top_score) || 0,
      participants: Number(s.participants) || 0
    }))
  ];

  schoolCup.sort((a, b) => {
    if (a.avg_metric === 0 && b.avg_metric === 0) return a.is_home_school ? -1 : 1;
    if (a.avg_metric === 0) return 1;
    if (b.avg_metric === 0) return -1;
    return mode === "sprint_30" ? a.avg_metric - b.avg_metric : b.avg_metric - a.avg_metric;
  });

  return {
    ok: true,
    campaign: PAST_TRIAL_CAMPAIGN,
    mode_id: mode,
    scope: cleanScope,
    entries,
    school_cup: schoolCup.map((s, idx) => ({ rank: idx + 1, ...s })),
    partner_schools: partnerSchoolsRes.results || [],
    my_bests: myBests,
    is_admin: isAdmin
  };
}

export async function getPastTrialHubSummary(db, user) {
  await ensurePastTrialTables(db);
  const userClass = normalizeClassCode(user?.class);
  const is4D = userClass === HIDDEN_CLASS;
  const orderSql = orderBySqlForMode("blitz_100");

  const sql = is4D
    ? `SELECT * FROM past_trial_bests WHERE mode_id = 'blitz_100' AND UPPER(TRIM(class_name)) = '4D' ORDER BY ${orderSql} LIMIT 3`
    : `SELECT * FROM past_trial_bests WHERE mode_id = 'blitz_100' AND UPPER(TRIM(class_name)) != '4D' ORDER BY ${orderSql} LIMIT 3`;

  const [topRes, totalRunsRes] = await db.batch([
    db.prepare(sql),
    is4D
      ? db.prepare("SELECT COUNT(*) AS cnt FROM past_trial_runs WHERE UPPER(TRIM(class_name)) = '4D'")
      : db.prepare("SELECT COUNT(*) AS cnt FROM past_trial_runs WHERE UPPER(TRIM(class_name)) != '4D'")
  ]);

  return {
    ok: true,
    campaign: PAST_TRIAL_CAMPAIGN,
    top3: (topRes.results || []).map((r, i) => formatLeaderboardRow(r, i + 1)),
    total_runs: Number(totalRunsRes.results?.[0]?.cnt) || 0
  };
}

export async function upsertPastTrialSchool(db, payload = {}, nowMs = Date.now()) {
  await ensurePastTrialTables(db);
  const schoolName = String(payload.school_name || "").trim().slice(0, 80);
  if (!schoolName) {
    return { status: 400, body: { ok: false, error: "School name is required." } };
  }
  const shortCode = String(payload.short_code || "").trim().toUpperCase().slice(0, 12);
  const blitzAvg = Math.max(0, Math.round(Number(payload.blitz_avg) || 0));
  const suddenDeathAvg = Math.max(0, Math.round((Number(payload.sudden_death_avg) || 0) * 10) / 10);
  const sprintAvgMs = Math.max(0, Math.round(Number(payload.sprint_avg_ms) || 0));
  const topScore = Math.max(0, Math.round(Number(payload.top_score) || 0));
  const participants = Math.max(0, Math.round(Number(payload.participants) || 0));

  await db
    .prepare(
      `INSERT INTO past_trial_schools (
        school_name, short_code, blitz_avg, sudden_death_avg, sprint_avg_ms, top_score, participants, updated_ms
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
      ON CONFLICT(school_name) DO UPDATE SET
        short_code = excluded.short_code,
        blitz_avg = excluded.blitz_avg,
        sudden_death_avg = excluded.sudden_death_avg,
        sprint_avg_ms = excluded.sprint_avg_ms,
        top_score = excluded.top_score,
        participants = excluded.participants,
        updated_ms = excluded.updated_ms`
    )
    .bind(schoolName, shortCode, blitzAvg, suddenDeathAvg, sprintAvgMs, topScore, participants, nowMs)
    .run();

  const list = await db.prepare("SELECT * FROM past_trial_schools ORDER BY school_name ASC").all();
  return { status: 200, body: { ok: true, schools: list.results || [] } };
}

export async function deletePastTrialSchool(db, id) {
  await ensurePastTrialTables(db);
  const schoolId = Number(id);
  if (!Number.isFinite(schoolId) || schoolId <= 0) {
    return { status: 400, body: { ok: false, error: "Valid school id is required." } };
  }
  await db.prepare("DELETE FROM past_trial_schools WHERE id = ?").bind(schoolId).run();
  const list = await db.prepare("SELECT * FROM past_trial_schools ORDER BY school_name ASC").all();
  return { status: 200, body: { ok: true, schools: list.results || [] } };
}

function csvEscape(val) {
  const s = String(val ?? "");
  if (/[",\r\n]/.test(s)) {
    return `"${s.replace(/"/g, '""')}"`;
  }
  return s;
}

export async function exportPastTrialCsv(db, { modeId = "blitz_100", include4D = false } = {}) {
  await ensurePastTrialTables(db);
  const mode = normalizeModeId(modeId);
  const orderSql = orderBySqlForMode(mode);
  const whereHidden = include4D ? "" : " AND UPPER(TRIM(class_name)) != '4D'";
  const res = await db
    .prepare(`SELECT * FROM past_trial_bests WHERE mode_id = ?${whereHidden} ORDER BY ${orderSql}`)
    .bind(mode)
    .all();

  const header = [
    "Rank",
    "Nameplate",
    "Class",
    "Class Number",
    "Mode",
    "Best Score",
    "Best Streak",
    "Best Time (ms)",
    "Best Accuracy (%)",
    "Runs"
  ].join(",");

  const lines = [header];
  (res.results || []).forEach((row, idx) => {
    lines.push(
      [
        idx + 1,
        formatTrialNameplate(row),
        row.class_name,
        row.class_number,
        mode,
        row.best_score,
        row.best_streak,
        row.best_time_ms,
        row.best_accuracy,
        row.runs_count
      ]
        .map(csvEscape)
        .join(",")
    );
  });
  return lines.join("\n");
}
