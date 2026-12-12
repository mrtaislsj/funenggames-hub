// Cloudflare D1 Engine for DEFEND! (Padless War Council Overhaul).
// - Synchronized Monday 00:00 HKT weekly map rotation across all 7 maps & enemy factions.
// - Padless War Council upgrades (OSRS Metals, OSRS Weapons, AoE2 Troop Rosters) persisted in grid_json.
// - Weekly Top-Contributor Hero Champion queried via idx_warfare_logs_class_ms (role = 'student').
// - 1-Hour Keep Rebuild -> 5-Minute Rally Grace Period -> Active invasion phase machine.
// - Idempotent Wave 15 Campaign Victory reward: +300 Coins per class student + +200 Extra Coins for Top Contributor.

import {
  AOE2_TROOP_CATEGORIES_BY_ID,
  AOE2_UNIT_LINES,
  BASE_CITADEL_HP,
  CITADEL_REPAIR_COST,
  CITADEL_REPAIR_PCT,
  computeBondsFromGameScore,
  computeWaveMilestoneBonds,
  createDefaultArmory,
  getMetal,
  getMetalUpgradeCost,
  getTroopCategoryUpgradeCost,
  getUnitDisplayName,
  getUnlockedLinesForCategory,
  getWeeklyMapWindow,
  GRACE_DURATION_MS,
  MAX_CAMPAIGN_WAVES,
  MAX_METAL_TIER,
  normalizeArmoryState,
  OSRS_WEAPONS_BY_ID,
  REBUILD_DURATION_MS,
  STARTER_BONDS_BY_CLASS,
  STUDENT_WARFARE_CLASSES,
  VICTORY_CHAMPION_BONUS_COINS,
  VICTORY_CLASS_COINS,
  WARFARE_CLASSES
} from "../public/defend/defend-units.js";
import { getMapById } from "../public/defend/defend-maps.js";

function isStaffUser(user) {
  const r = String(user?.role || "").toLowerCase();
  const c = String(user?.class || "").trim().toLowerCase();
  return r === "admin" || r === "teacher" || c === "staff";
}

function normalizeClassKey(raw) {
  const s = String(raw || "").trim();
  if (!s) return "";
  if (s.toLowerCase() === "staff") return "staff";
  const up = s.toUpperCase();
  return STUDENT_WARFARE_CLASSES.includes(up) ? up : "";
}

export function resolveWarfareClass(user, requestedClass = "") {
  const reqNorm = normalizeClassKey(requestedClass);
  if (isStaffUser(user)) return reqNorm || "staff";
  const userNorm = normalizeClassKey(user?.class);
  return userNorm && userNorm !== "staff" ? userNorm : "4A";
}

function formatActorLabel(user) {
  const name = String(user?.display_name || user?.login_id || "Defender").trim();
  if (isStaffUser(user)) return `Staff ${name}`;
  const cls = normalizeClassKey(user?.class) || "4A";
  const num = Number(user?.class_number);
  return Number.isFinite(num) && num > 0 ? `${cls} No. ${num}` : `${cls} ${name}`;
}

async function insertLog(db, className, actorLogin, actorName, actionType, detail, delta, nowMs) {
  await db
    .prepare(
      `INSERT INTO class_warfare_logs (class_name, actor_login_id, actor_display_name, action_type, detail_text, bonds_delta, created_ms)
       VALUES (?, ?, ?, ?, ?, ?, ?)`
    )
    .bind(className, actorLogin, actorName, actionType, detail, delta, nowMs)
    .run();
}

/* ------------------------------------------------------------------------- */
/* Tables & Safe Runtime Missing-Column Guards                               */
/* ------------------------------------------------------------------------- */

const REQUIRED_EXTENDED_COLUMNS = [
  ["status", "ALTER TABLE class_warfare ADD COLUMN status TEXT NOT NULL DEFAULT 'active'"],
  ["rebuild_end_ms", "ALTER TABLE class_warfare ADD COLUMN rebuild_end_ms INTEGER NOT NULL DEFAULT 0"],
  ["invasion_start_ms", "ALTER TABLE class_warfare ADD COLUMN invasion_start_ms INTEGER NOT NULL DEFAULT 0"],
  ["victory_week_index", "ALTER TABLE class_warfare ADD COLUMN victory_week_index INTEGER NOT NULL DEFAULT -1"]
];

export async function ensureWarfareTables(db, nowMs = Date.now()) {
  const check = await db
    .prepare(
      "SELECT COUNT(*) AS cnt FROM sqlite_master WHERE type = 'table' AND name IN ('class_warfare', 'class_warfare_logs', 'class_warfare_contributors', 'class_warfare_seasons')"
    )
    .first();
  if ((check?.cnt ?? 0) < 4) {
    await db.batch([
      db.prepare(`
        CREATE TABLE IF NOT EXISTS class_warfare (
          class_name TEXT PRIMARY KEY,
          map_id TEXT NOT NULL,
          wave_number INTEGER NOT NULL DEFAULT 1,
          highest_wave INTEGER NOT NULL DEFAULT 1,
          bond_pool INTEGER NOT NULL DEFAULT 150,
          citadel_hp INTEGER NOT NULL DEFAULT 100,
          max_citadel_hp INTEGER NOT NULL DEFAULT 100,
          grid_json TEXT NOT NULL DEFAULT '{}',
          relics_json TEXT NOT NULL DEFAULT '[]',
          campaign_key TEXT NOT NULL DEFAULT '',
          campaign_ends_ms INTEGER NOT NULL DEFAULT 0,
          wins_count INTEGER NOT NULL DEFAULT 0,
          losses_count INTEGER NOT NULL DEFAULT 0,
          seasons_won INTEGER NOT NULL DEFAULT 0,
          status TEXT NOT NULL DEFAULT 'active',
          rebuild_end_ms INTEGER NOT NULL DEFAULT 0,
          invasion_start_ms INTEGER NOT NULL DEFAULT 0,
          victory_week_index INTEGER NOT NULL DEFAULT -1,
          updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
        )
      `),
      db.prepare(`
        CREATE TABLE IF NOT EXISTS class_warfare_logs (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          class_name TEXT NOT NULL,
          actor_login_id TEXT NOT NULL,
          actor_display_name TEXT NOT NULL,
          action_type TEXT NOT NULL,
          detail_text TEXT NOT NULL,
          bonds_delta INTEGER NOT NULL DEFAULT 0,
          created_ms INTEGER NOT NULL
        )
      `),
      db.prepare("CREATE INDEX IF NOT EXISTS idx_warfare_logs_class_ms ON class_warfare_logs (class_name, created_ms DESC)"),
      db.prepare(`
        CREATE TABLE IF NOT EXISTS class_warfare_contributors (
          campaign_key TEXT NOT NULL,
          class_name TEXT NOT NULL,
          login_id TEXT NOT NULL,
          display_name TEXT NOT NULL,
          class_number INTEGER,
          bonds_contributed INTEGER NOT NULL DEFAULT 0,
          updated_ms INTEGER NOT NULL,
          PRIMARY KEY (campaign_key, class_name, login_id)
        )
      `),
      db.prepare("CREATE INDEX IF NOT EXISTS idx_warfare_contrib_rank ON class_warfare_contributors (campaign_key, class_name, bonds_contributed DESC)"),
      db.prepare(`
        CREATE TABLE IF NOT EXISTS class_warfare_seasons (
          campaign_key TEXT NOT NULL,
          class_name TEXT NOT NULL,
          map_id TEXT NOT NULL,
          final_wave INTEGER NOT NULL DEFAULT 1,
          highest_wave INTEGER NOT NULL DEFAULT 1,
          wins_count INTEGER NOT NULL DEFAULT 0,
          losses_count INTEGER NOT NULL DEFAULT 0,
          rank_tier TEXT NOT NULL DEFAULT 'Rally Squad',
          top_defenders_json TEXT NOT NULL DEFAULT '[]',
          concluded_ms INTEGER NOT NULL,
          PRIMARY KEY (campaign_key, class_name)
        )
      `),
      db.prepare("CREATE INDEX IF NOT EXISTS idx_warfare_seasons_class_ms ON class_warfare_seasons (class_name, concluded_ms DESC)")
    ]);
  }

  // Safely add any missing overhaul columns on pre-existing D1 databases
  try {
    const info = await db.prepare("PRAGMA table_info(class_warfare)").all();
    const existingCols = new Set((info?.results || []).map((c) => String(c.name || "").toLowerCase()));
    for (const [colName, ddl] of REQUIRED_EXTENDED_COLUMNS) {
      if (!existingCols.has(colName)) {
        try {
          await db.prepare(ddl).run();
        } catch {
          // Ignore if added concurrently by another isolate
        }
      }
    }
  } catch {
    // Defensive fallback if PRAGMA is unavailable
  }

  const countRow = await db.prepare("SELECT COUNT(*) AS cnt FROM class_warfare").first();
  if ((countRow?.cnt ?? 0) < WARFARE_CLASSES.length) {
    const win = getWeeklyMapWindow(nowMs);
    const defaultGrid = JSON.stringify(createDefaultArmory());
    await db.batch(
      WARFARE_CLASSES.map((cls) =>
        db
          .prepare(
            `INSERT OR IGNORE INTO class_warfare
             (class_name, map_id, wave_number, highest_wave, bond_pool, citadel_hp, max_citadel_hp, grid_json, relics_json, campaign_key, campaign_ends_ms, wins_count, losses_count, seasons_won)
             VALUES (?, ?, 1, 1, ?, 100, 100, ?, '[]', ?, ?, 0, 0, 0)`
          )
          .bind(cls, win.mapId, STARTER_BONDS_BY_CLASS[cls] ?? 150, defaultGrid, win.weekKey, win.endsAtMs)
      )
    );
  }
}

/* ------------------------------------------------------------------------- */
/* Monday 00:00 HKT Weekly Map Rotation & Rebuild/Grace Phase Auto-Sync      */
/* ------------------------------------------------------------------------- */

async function resetForWeek(db, row, win, nowMs, { actorLogin = "system", actorName = "Weekly Rotation", reason = "rotation" } = {}) {
  const maxHp = Math.max(BASE_CITADEL_HP, Number(row.max_citadel_hp) || BASE_CITADEL_HP);
  const map = getMapById(win.mapId);
  const defaultGrid = JSON.stringify(createDefaultArmory());
  const detail =
    reason === "teacher"
      ? `${actorName} reset ${row.class_name} for the week on ${map.name}. Armory reset; Bonds & records kept.`
      : `New Weekly Map: ${map.name} (${map.factionName})! Armory reset while Class Bonds & records carried over.`;
  const stmts = [];
  if (reason === "rotation" && row.campaign_key) {
    stmts.push(
      db
        .prepare(
          `INSERT OR IGNORE INTO class_warfare_seasons
           (campaign_key, class_name, map_id, final_wave, highest_wave, wins_count, losses_count, rank_tier, top_defenders_json, concluded_ms)
           VALUES (?, ?, ?, ?, ?, ?, ?, 'Weekly Map', '[]', ?)`
        )
        .bind(row.campaign_key, row.class_name, row.map_id, row.wave_number, row.highest_wave, row.wins_count, row.losses_count, nowMs)
    );
  }
  if (reason === "teacher") {
    stmts.push(
      db
        .prepare(
          `UPDATE class_warfare
           SET map_id = ?, campaign_key = ?, campaign_ends_ms = ?, grid_json = ?, relics_json = '[]',
               wave_number = 1, citadel_hp = ?, max_citadel_hp = ?, status = 'active',
               rebuild_end_ms = 0, invasion_start_ms = 0, victory_week_index = -1, updated_at = CURRENT_TIMESTAMP
           WHERE class_name = ?`
        )
        .bind(win.mapId, win.weekKey, win.endsAtMs, defaultGrid, maxHp, maxHp, row.class_name)
    );
  } else {
    stmts.push(
      db
        .prepare(
          `UPDATE class_warfare
           SET map_id = ?, campaign_key = ?, campaign_ends_ms = ?, grid_json = ?, relics_json = '[]',
               wave_number = 1, citadel_hp = ?, max_citadel_hp = ?, status = 'active',
               rebuild_end_ms = 0, invasion_start_ms = 0, updated_at = CURRENT_TIMESTAMP
           WHERE class_name = ? AND campaign_key = ?`
        )
        .bind(win.mapId, win.weekKey, win.endsAtMs, defaultGrid, maxHp, maxHp, row.class_name, row.campaign_key || "")
    );
  }
  stmts.push(
    db
      .prepare(
        `INSERT INTO class_warfare_logs (class_name, actor_login_id, actor_display_name, action_type, detail_text, bonds_delta, created_ms)
         VALUES (?, ?, ?, 'week', ?, 0, ?)`
      )
      .bind(row.class_name, actorLogin, actorName, detail, nowMs)
  );
  const results = await db.batch(stmts);
  const upd = results[results.length - 2];
  return Boolean(upd?.meta?.changes > 0);
}

async function syncWarfarePhase(db, row, nowMs = Date.now()) {
  if (!row) return null;
  const status = String(row.status || "active");
  const rebuildEnd = Number(row.rebuild_end_ms) || 0;
  const invasionStart = Number(row.invasion_start_ms) || 0;
  const maxHp = Math.max(BASE_CITADEL_HP, Number(row.max_citadel_hp) || BASE_CITADEL_HP);

  if (status === "rebuilding" && rebuildEnd > 0 && nowMs >= rebuildEnd) {
    const nextIntegrationStart = invasionStart > rebuildEnd ? invasionStart : rebuildEnd + GRACE_DURATION_MS;
    if (nowMs < nextIntegrationStart) {
      await db
        .prepare(
          `UPDATE class_warfare
           SET status = 'grace_period', citadel_hp = ?, invasion_start_ms = ?, updated_at = CURRENT_TIMESTAMP
           WHERE class_name = ? AND status = 'rebuilding'`
        )
        .bind(maxHp, nextIntegrationStart, row.class_name)
        .run();
    } else {
      await db
        .prepare(
          `UPDATE class_warfare
           SET status = 'active', citadel_hp = ?, rebuild_end_ms = 0, invasion_start_ms = 0, updated_at = CURRENT_TIMESTAMP
           WHERE class_name = ? AND status = 'rebuilding'`
        )
        .bind(maxHp, row.class_name)
        .run();
    }
    return await db.prepare("SELECT * FROM class_warfare WHERE class_name = ?").bind(row.class_name).first();
  }

  if (status === "grace_period" && invasionStart > 0 && nowMs >= invasionStart) {
    await db
      .prepare(
        `UPDATE class_warfare
         SET status = 'active', citadel_hp = ?, rebuild_end_ms = 0, invasion_start_ms = 0, updated_at = CURRENT_TIMESTAMP
         WHERE class_name = ? AND status = 'grace_period'`
      )
      .bind(maxHp, row.class_name)
      .run();
    return await db.prepare("SELECT * FROM class_warfare WHERE class_name = ?").bind(row.class_name).first();
  }

  return row;
}

export async function syncWeeklyMapRotation(db, className, nowMs = Date.now()) {
  const win = getWeeklyMapWindow(nowMs);
  let row = await db.prepare("SELECT * FROM class_warfare WHERE class_name = ?").bind(className).first();
  if (!row) return { row: null, win, rotated: false };
  let rotated = false;
  if (row.map_id !== win.mapId || row.campaign_key !== win.weekKey) {
    rotated = await resetForWeek(db, row, win, nowMs);
    row = await db.prepare("SELECT * FROM class_warfare WHERE class_name = ?").bind(className).first();
  }
  row = await syncWarfarePhase(db, row, nowMs);
  return { row, win, rotated };
}

export async function maybeRolloverCampaign(db, className, nowMs = Date.now()) {
  const res = await syncWeeklyMapRotation(db, className, nowMs);
  return { row: res.row, win: res.win, rolledOver: res.rotated };
}

/* ------------------------------------------------------------------------- */
/* Weekly Top-Contributor Hero Champion Query (Index-Safe)                   */
/* ------------------------------------------------------------------------- */

export async function getWeeklyChampion(db, className, weekStartsMs) {
  if (!className || !Number.isFinite(weekStartsMs)) return null;
  try {
    const row = await db
      .prepare(
        `SELECT l.actor_login_id AS login_id,
                u.display_name AS display_name,
                u.class AS user_class,
                u.class_number AS class_number,
                SUM(l.bonds_delta) AS total_bonds,
                MIN(l.created_ms) AS first_ms
         FROM class_warfare_logs l
         INNER JOIN users u ON LOWER(u.login_id) = LOWER(l.actor_login_id)
         WHERE l.class_name = ?
           AND l.created_ms >= ?
           AND l.bonds_delta > 0
           AND l.action_type = 'bonds'
           AND LOWER(u.role) = 'student'
         GROUP BY LOWER(l.actor_login_id)
         ORDER BY total_bonds DESC, first_ms ASC
         LIMIT 1`
      )
      .bind(className, weekStartsMs)
      .first();
    if (!row || !row.login_id) return null;
    const cls = normalizeClassKey(row.user_class) || String(className).toUpperCase();
    const num = Number(row.class_number);
    const who = Number.isFinite(num) && num > 0 ? `${cls} No. ${num}` : `${cls} ${row.display_name || row.login_id}`;
    return {
      loginId: row.login_id,
      displayName: row.display_name || row.login_id,
      classNumber: Number.isFinite(num) && num > 0 ? num : null,
      totalBonds: Number(row.total_bonds) || 0,
      label: `${who} — CHAMPION`
    };
  } catch {
    return null;
  }
}

/* ------------------------------------------------------------------------- */
/* Bond deposits from English games                                          */
/* ------------------------------------------------------------------------- */

export async function depositClassBondsFromScore(
  db,
  user,
  { game = "", score = 0, pointsAwarded = 20, kind = "complete" } = {},
  nowMs = Date.now()
) {
  const bondClass = isStaffUser(user) ? "staff" : normalizeClassKey(user?.class) || "4A";
  await ensureWarfareTables(db, nowMs);
  const { win } = await syncWeeklyMapRotation(db, bondClass, nowMs);
  const bondsAwarded = computeBondsFromGameScore({ score, pointsAwarded, kind });
  const actorTag = formatActorLabel(user);
  const detailText = `${actorTag} earned +${bondsAwarded} Bonds from ${game || "an English stage"}`;
  const classNum = Number.isFinite(Number(user?.class_number)) ? Number(user.class_number) : null;

  const [, , , poolRow, contribRow] = await db.batch([
    db
      .prepare("UPDATE class_warfare SET bond_pool = bond_pool + ?, updated_at = CURRENT_TIMESTAMP WHERE class_name = ?")
      .bind(bondsAwarded, bondClass),
    db
      .prepare(
        `INSERT INTO class_warfare_contributors (campaign_key, class_name, login_id, display_name, class_number, bonds_contributed, updated_ms)
         VALUES (?, ?, ?, ?, ?, ?, ?)
         ON CONFLICT(campaign_key, class_name, login_id) DO UPDATE SET
           display_name = excluded.display_name,
           class_number = excluded.class_number,
           bonds_contributed = class_warfare_contributors.bonds_contributed + excluded.bonds_contributed,
           updated_ms = excluded.updated_ms`
      )
      .bind(win.weekKey, bondClass, user.login_id, user.display_name || user.login_id, classNum, bondsAwarded, nowMs),
    db
      .prepare(
        `INSERT INTO class_warfare_logs (class_name, actor_login_id, actor_display_name, action_type, detail_text, bonds_delta, created_ms)
         VALUES (?, ?, ?, 'bonds', ?, ?, ?)`
      )
      .bind(bondClass, user.login_id, actorTag, detailText, bondsAwarded, nowMs),
    db.prepare("SELECT bond_pool FROM class_warfare WHERE class_name = ?").bind(bondClass),
    db
      .prepare("SELECT bonds_contributed FROM class_warfare_contributors WHERE campaign_key = ? AND class_name = ? AND LOWER(login_id) = LOWER(?)")
      .bind(win.weekKey, bondClass, user.login_id)
  ]);

  return {
    bondsAwarded,
    bondClass,
    classBondPool: poolRow?.results?.[0]?.bond_pool ?? 0,
    bondsContributed: contribRow?.results?.[0]?.bonds_contributed ?? bondsAwarded,
    finalStandBonus: false
  };
}

export async function depositExactClassBonds(
  db,
  user,
  { game = "", bondsAwarded = 0, label = "" } = {},
  nowMs = Date.now()
) {
  const bonds = Math.max(0, Math.round(Number(bondsAwarded) || 0));
  if (bonds <= 0) return null;

  const bondClass = isStaffUser(user) ? "staff" : normalizeClassKey(user?.class) || "4A";
  await ensureWarfareTables(db, nowMs);
  const { row, win } = await syncWeeklyMapRotation(db, bondClass, nowMs);
  if (!row || !win) return null;

  const actorTag = formatActorLabel(user);
  const sourceLabel = String(label || game || "Wordwall Arena").trim();
  const detailText = `${actorTag} earned +${bonds} Bonds from ${sourceLabel}`;
  const classNum = Number.isFinite(Number(user?.class_number)) ? Number(user.class_number) : null;

  const [, , , poolRow, contribRow] = await db.batch([
    db
      .prepare("UPDATE class_warfare SET bond_pool = bond_pool + ?, updated_at = CURRENT_TIMESTAMP WHERE class_name = ?")
      .bind(bonds, bondClass),
    db
      .prepare(
        `INSERT INTO class_warfare_contributors (campaign_key, class_name, login_id, display_name, class_number, bonds_contributed, updated_ms)
         VALUES (?, ?, ?, ?, ?, ?, ?)
         ON CONFLICT(campaign_key, class_name, login_id) DO UPDATE SET
           display_name = excluded.display_name,
           class_number = excluded.class_number,
           bonds_contributed = class_warfare_contributors.bonds_contributed + excluded.bonds_contributed,
           updated_ms = excluded.updated_ms`
      )
      .bind(win.weekKey, bondClass, user.login_id, user.display_name || user.login_id, classNum, bonds, nowMs),
    db
      .prepare(
        `INSERT INTO class_warfare_logs (class_name, actor_login_id, actor_display_name, action_type, detail_text, bonds_delta, created_ms)
         VALUES (?, ?, ?, 'bonds', ?, ?, ?)`
      )
      .bind(bondClass, user.login_id, actorTag, detailText, bonds, nowMs),
    db.prepare("SELECT bond_pool FROM class_warfare WHERE class_name = ?").bind(bondClass),
    db
      .prepare("SELECT bonds_contributed FROM class_warfare_contributors WHERE campaign_key = ? AND class_name = ? AND LOWER(login_id) = LOWER(?)")
      .bind(win.weekKey, bondClass, user.login_id)
  ]);

  return {
    bondsAwarded: bonds,
    bondClass,
    classBondPool: poolRow?.results?.[0]?.bond_pool ?? 0,
    bondsContributed: contribRow?.results?.[0]?.bonds_contributed ?? bonds
  };
}

/* ------------------------------------------------------------------------- */
/* State Formatting & Queries                                                */
/* ------------------------------------------------------------------------- */

function formatState(row, logs, topDefenders, champion, win) {
  const map = getMapById(row.map_id);
  const maxHp = Math.max(1, Number(row.max_citadel_hp) || BASE_CITADEL_HP);
  const status = String(row.status || "active");
  const armory = normalizeArmoryState(row.grid_json);
  const rawHp = Number(row.citadel_hp);
  const citadelHp =
    status === "rebuilding"
      ? 0
      : Math.max(1, Math.min(maxHp, Number.isFinite(rawHp) && rawHp > 0 ? rawHp : maxHp));

  return {
    ok: true,
    warfare: {
      className: row.class_name,
      mapId: row.map_id,
      mapName: map.name,
      factionName: map.factionName,
      finalBossName: map.finalBossName,
      bannerColor: map.bannerColor,
      modifier: map.modifier,
      status,
      rebuildEndMs: Number(row.rebuild_end_ms) || 0,
      invasionStartMs: Number(row.invasion_start_ms) || 0,
      victoryWeekIndex: Number(row.victory_week_index ?? -1),
      waveNumber: Math.max(1, Math.min(MAX_CAMPAIGN_WAVES, Number(row.wave_number) || 1)),
      maxWaves: MAX_CAMPAIGN_WAVES,
      highestWave: Number(row.highest_wave) || 1,
      bondPool: Number(row.bond_pool) || 0,
      citadelHp,
      maxCitadelHp: maxHp,
      armory,
      grid: armory,
      weekKey: row.campaign_key || win.weekKey,
      campaignKey: row.campaign_key || win.weekKey,
      weekStartsMs: win.startsAtMs,
      weekEndsMs: Number(row.campaign_ends_ms) || win.endsAtMs,
      dayNumber: win.dayNumber,
      winsCount: Number(row.wins_count) || 0,
      lossesCount: Number(row.losses_count) || 0,
      seasonsWon: Number(row.seasons_won) || 0
    },
    champion: champion || null,
    logs: logs || [],
    topDefenders: topDefenders || []
  };
}

export async function getClassWarfareState(db, user, requestedClass = "", nowMs = Date.now()) {
  await ensureWarfareTables(db, nowMs);
  const classKey = resolveWarfareClass(user, requestedClass);
  const { row, win } = await syncWeeklyMapRotation(db, classKey, nowMs);
  if (!row) return { ok: false, error: "Class battlefield not found." };
  const [logsRes, topRes, champion] = await Promise.all([
    db
      .prepare(
        `SELECT id, class_name, actor_login_id, actor_display_name, action_type, detail_text, bonds_delta, created_ms
         FROM class_warfare_logs WHERE class_name = ? ORDER BY created_ms DESC LIMIT 15`
      )
      .bind(classKey)
      .all(),
    db
      .prepare(
        `SELECT login_id, display_name, class_number, bonds_contributed
         FROM class_warfare_contributors WHERE campaign_key = ? AND class_name = ?
         ORDER BY bonds_contributed DESC LIMIT 5`
      )
      .bind(row.campaign_key || win.weekKey, classKey)
      .all(),
    getWeeklyChampion(db, classKey, win.startsAtMs)
  ]);
  return formatState(row, logsRes?.results || [], topRes?.results || [], champion, win);
}

export async function getUserWarfareContribution(db, campaignKey, className, loginId) {
  if (!campaignKey || !className || !loginId) return 0;
  const row = await db
    .prepare(
      "SELECT bonds_contributed FROM class_warfare_contributors WHERE campaign_key = ? AND class_name = ? AND LOWER(login_id) = LOWER(?)"
    )
    .bind(campaignKey, className, loginId)
    .first();
  return Number(row?.bonds_contributed) || 0;
}

export async function getAllClassesWarfareOverview(db, nowMs = Date.now()) {
  await ensureWarfareTables(db, nowMs);
  const win = getWeeklyMapWindow(nowMs);
  for (const cls of WARFARE_CLASSES) await syncWeeklyMapRotation(db, cls, nowMs);
  const { results } = await db.prepare("SELECT * FROM class_warfare ORDER BY class_name ASC").all();
  const map = getMapById(win.mapId);
  const classes = await Promise.all(
    (results || []).map(async (row) => {
      const armory = normalizeArmoryState(row.grid_json);
      const metal = getMetal(armory.metalTier);
      const champ = await getWeeklyChampion(db, row.class_name, win.startsAtMs);
      const status = String(row.status || "active");
      return {
        className: row.class_name,
        mapId: row.map_id,
        mapName: getMapById(row.map_id).name,
        status,
        rebuildEndMs: Number(row.rebuild_end_ms) || 0,
        invasionStartMs: Number(row.invasion_start_ms) || 0,
        waveNumber: Math.max(1, Math.min(MAX_CAMPAIGN_WAVES, Number(row.wave_number) || 1)),
        maxWaves: MAX_CAMPAIGN_WAVES,
        highestWave: Number(row.highest_wave) || 1,
        bondPool: Number(row.bond_pool) || 0,
        citadelHp: status === "rebuilding" ? 0 : Number(row.citadel_hp) || 0,
        maxCitadelHp: Number(row.max_citadel_hp) || BASE_CITADEL_HP,
        topMetalTier: metal.tier,
        topMetalName: metal.name,
        activeWeapon: armory.activeWeapon,
        championLabel: champ?.label || null,
        winsCount: Number(row.wins_count) || 0,
        lossesCount: Number(row.losses_count) || 0,
        seasonsWon: Number(row.seasons_won) || 0
      };
    })
  );
  return {
    ok: true,
    campaign: { ...win, campaignKey: win.weekKey, mapName: map.name, factionName: map.factionName },
    classes
  };
}

/* ------------------------------------------------------------------------- */
/* Padless War Council Armory Upgrades & Keep Repair                         */
/* ------------------------------------------------------------------------- */

const VALID_COUNCIL_ACTIONS = [
  "upgrade_metal",
  "unlock_weapon",
  "equip_weapon",
  "upgrade_troop_tier",
  "select_troop_line",
  "repair_citadel"
];

export async function buildOrUpgradeWarfareItem(db, user, payload = {}, nowMs = Date.now()) {
  await ensureWarfareTables(db, nowMs);
  const classKey = resolveWarfareClass(user, payload.className || "");
  const { row } = await syncWeeklyMapRotation(db, classKey, nowMs);
  if (!row) return { status: 404, body: { ok: false, error: "Class battlefield not found." } };

  const action = String(payload.action || "").trim().toLowerCase();
  if (!VALID_COUNCIL_ACTIONS.includes(action)) {
    return { status: 400, body: { ok: false, error: "Invalid War Council action." } };
  }

  const prevGridJson = row.grid_json || "{}";
  const armory = normalizeArmoryState(prevGridJson);
  const pool = Number(row.bond_pool) || 0;
  const maxHp = Math.max(1, Number(row.max_citadel_hp) || BASE_CITADEL_HP);
  const status = String(row.status || "active");
  const actorTag = formatActorLabel(user);

  let cost = 0;
  let detail = "";
  let nextHp = status === "rebuilding" ? 0 : Number(row.citadel_hp) || maxHp;

  if (action === "repair_citadel") {
    if (status !== "active") {
      return { status: 400, body: { ok: false, error: "The Keep can only be repaired during active battle." } };
    }
    const reported = Number(payload.citadelHp);
    const baseHp = Number.isFinite(reported) && reported > 0 ? Math.min(maxHp, Math.round(reported)) : nextHp;
    if (baseHp >= maxHp) {
      return { status: 400, body: { ok: false, error: "The Castle Keep is already at full strength." } };
    }
    cost = CITADEL_REPAIR_COST;
    if (pool < cost) {
      return { status: 400, body: { ok: false, error: `Need ${cost} Bonds to repair (class has ${pool}).` } };
    }
    nextHp = Math.min(maxHp, baseHp + Math.round(maxHp * CITADEL_REPAIR_PCT));
    detail = `${actorTag} repaired the Castle Keep to ${nextHp}/${maxHp} (-${cost} Bonds)`;
  } else if (action === "upgrade_metal") {
    if (armory.metalTier >= MAX_METAL_TIER) {
      return { status: 400, body: { ok: false, error: "Class metallurgy is already maxed at Dragon!" } };
    }
    const nextMetal = getMetal(armory.metalTier + 1);
    cost = getMetalUpgradeCost(nextMetal.tier);
    if (pool < cost) {
      return { status: 400, body: { ok: false, error: `Need ${cost} Bonds to forge ${nextMetal.name} (class has ${pool}).` } };
    }
    armory.metalTier = nextMetal.tier;
    detail = `${actorTag} forged class-wide ${nextMetal.name} metallurgy (-${cost} Bonds)`;
  } else if (action === "unlock_weapon") {
    const wpn = OSRS_WEAPONS_BY_ID[String(payload.weaponType || "").trim()];
    if (!wpn) return { status: 400, body: { ok: false, error: "Unknown OSRS weapon." } };
    if (armory.unlockedWeapons.includes(wpn.id)) {
      return { status: 400, body: { ok: false, error: `${wpn.name} is already unlocked.` } };
    }
    cost = wpn.unlockCost;
    if (pool < cost) {
      return { status: 400, body: { ok: false, error: `Need ${cost} Bonds to unlock ${wpn.name} (class has ${pool}).` } };
    }
    armory.unlockedWeapons.push(wpn.id);
    armory.activeWeapon = wpn.id;
    detail = `${actorTag} unlocked and equipped ${getMetal(armory.metalTier).name} ${wpn.name}s (-${cost} Bonds)`;
  } else if (action === "equip_weapon") {
    const wpn = OSRS_WEAPONS_BY_ID[String(payload.weaponType || "").trim()];
    if (!wpn || !armory.unlockedWeapons.includes(wpn.id)) {
      return { status: 400, body: { ok: false, error: "Unlock that weapon first." } };
    }
    if (armory.activeWeapon === wpn.id) {
      return { status: 400, body: { ok: false, error: `${wpn.name} is already equipped.` } };
    }
    armory.activeWeapon = wpn.id;
    detail = `${actorTag} switched class weapon loadout to ${getMetal(armory.metalTier).name} ${wpn.name}s`;
  } else if (action === "upgrade_troop_tier") {
    const cat = AOE2_TROOP_CATEGORIES_BY_ID[String(payload.category || "").trim()];
    if (!cat) return { status: 400, body: { ok: false, error: "Unknown AoE2 troop roster." } };
    const curTier = armory.troops[cat.id]?.tier || 0;
    if (curTier >= cat.maxTier) {
      return { status: 400, body: { ok: false, error: `${cat.name} is already at maximum tier.` } };
    }
    const nextTier = curTier + 1;
    cost = getTroopCategoryUpgradeCost(cat.id, nextTier);
    if (pool < cost) {
      return { status: 400, body: { ok: false, error: `Need ${cost} Bonds to upgrade ${cat.name} (class has ${pool}).` } };
    }
    const prevUnlocked = getUnlockedLinesForCategory(cat.id, curTier);
    const nextUnlocked = getUnlockedLinesForCategory(cat.id, nextTier);
    const newlyOpened = nextUnlocked.find((l) => !prevUnlocked.includes(l));
    armory.troops[cat.id] = {
      tier: nextTier,
      activeLine: newlyOpened || armory.troops[cat.id]?.activeLine || nextUnlocked[nextUnlocked.length - 1]
    };
    const leadName = getUnitDisplayName(armory.troops[cat.id].activeLine, armory.metalTier, nextTier);
    detail = `${actorTag} upgraded ${cat.name} to Tier ${nextTier}: rallying ${leadName} (-${cost} Bonds)`;
  } else if (action === "select_troop_line") {
    const cat = AOE2_TROOP_CATEGORIES_BY_ID[String(payload.category || "").trim()];
    if (!cat) return { status: 400, body: { ok: false, error: "Unknown AoE2 troop roster." } };
    const curTier = armory.troops[cat.id]?.tier || 0;
    const unlocked = getUnlockedLinesForCategory(cat.id, curTier);
    const lineId = String(payload.unitLine || "").trim();
    if (!unlocked.includes(lineId) || !AOE2_UNIT_LINES[lineId]) {
      return { status: 400, body: { ok: false, error: "Upgrade that troop roster to unlock this unit line first." } };
    }
    if (armory.troops[cat.id].activeLine === lineId) {
      return { status: 400, body: { ok: false, error: "That troop line is already prioritized." } };
    }
    armory.troops[cat.id].activeLine = lineId;
    detail = `${actorTag} set ${cat.name} vanguard to ${getUnitDisplayName(lineId, armory.metalTier, curTier)}`;
  }

  const nextGridJson = JSON.stringify(armory);
  const delta = -cost;
  const upd = await db
    .prepare(
      `UPDATE class_warfare
       SET bond_pool = bond_pool + ?, grid_json = ?, citadel_hp = ?, updated_at = CURRENT_TIMESTAMP
       WHERE class_name = ? AND bond_pool >= ? AND grid_json = ?`
    )
    .bind(delta, nextGridJson, nextHp, classKey, cost, prevGridJson)
    .run();

  if (!upd.meta || upd.meta.changes === 0) {
    return { status: 409, body: { ok: false, error: "A classmate just updated the War Council. Refreshing!" } };
  }
  await insertLog(db, classKey, user.login_id, actorTag, action, detail, delta, nowMs);
  const fresh = await getClassWarfareState(db, user, classKey, nowMs);
  return { status: 200, body: { ...fresh, actionMessage: detail } };
}

/* ------------------------------------------------------------------------- */
/* Wave Results, 1-Hour Rebuild + 5m Rally & 300 + 200 Coin Victory Payout   */
/* ------------------------------------------------------------------------- */

async function payoutCampaignVictoryCoins(db, classKey, win, nowMs) {
  // Atomic per-class-per-week idempotency guard
  const lockRes = await db
    .prepare(
      `UPDATE class_warfare
       SET victory_week_index = ?, updated_at = CURRENT_TIMESTAMP
       WHERE class_name = ? AND victory_week_index != ?`
    )
    .bind(win.weekIndex, classKey, win.weekIndex)
    .run();

  if (!lockRes.meta || lockRes.meta.changes === 0) {
    return { awarded: false, alreadyPaidThisWeek: true, classCoins: 0, championBonus: 0, champion: null, studentsRewarded: 0 };
  }

  const champion = await getWeeklyChampion(db, classKey, win.startsAtMs);

  if (classKey === "staff") {
    return {
      awarded: true,
      sandbox: true,
      classCoins: 0,
      championBonus: 0,
      champion,
      studentsRewarded: 0
    };
  }

  // 1. Award +300 Coins to every student in this class
  const studentsRes = await db
    .prepare("SELECT login_id FROM users WHERE class = ? AND role = 'student'")
    .bind(classKey)
    .all();
  const students = studentsRes?.results || [];

  await db
    .prepare("UPDATE users SET points = points + ? WHERE class = ? AND role = 'student'")
    .bind(VICTORY_CLASS_COINS, classKey)
    .run();

  if (students.length > 0) {
    await db.batch(
      students.map((st) =>
        db
          .prepare(
            `INSERT OR IGNORE INTO score_logs (login_id, game, score, points_awarded, run_id)
             VALUES (?, 'defend_victory', ?, ?, ?)`
          )
          .bind(st.login_id, MAX_CAMPAIGN_WAVES, VICTORY_CLASS_COINS, `defend-win-${win.weekKey}-${st.login_id}`)
      )
    );
  }

  // 2. Award extra +200 Coins (+500 total) to the Weekly Top-Contributor Hero Champion
  let champAwarded = false;
  if (champion && champion.loginId) {
    const champUpd = await db
      .prepare("UPDATE users SET points = points + ? WHERE LOWER(login_id) = LOWER(?) AND role = 'student'")
      .bind(VICTORY_CHAMPION_BONUS_COINS, champion.loginId)
      .run();
    if (champUpd?.meta?.changes > 0) {
      champAwarded = true;
      await db
        .prepare(
          `INSERT OR IGNORE INTO score_logs (login_id, game, score, points_awarded, run_id)
           VALUES (?, 'defend_champion', ?, ?, ?)`
        )
        .bind(
          champion.loginId,
          champion.totalBonds || 0,
          VICTORY_CHAMPION_BONUS_COINS,
          `defend-champ-${win.weekKey}-${champion.loginId}`
        )
        .run();
    }
  }

  const rewardSummary = champAwarded
    ? `CAMPAIGN VICTORY! Every ${classKey} student earned +${VICTORY_CLASS_COINS} Coins, and ${champion.label} earned +${VICTORY_CLASS_COINS + VICTORY_CHAMPION_BONUS_COINS} Coins total!`
    : `CAMPAIGN VICTORY! Every ${classKey} student earned +${VICTORY_CLASS_COINS} Coins!`;
  await insertLog(db, classKey, "system", "Royal Treasury", "campaign_reward", rewardSummary, 0, nowMs);

  return {
    awarded: true,
    classCoins: VICTORY_CLASS_COINS,
    championBonus: champAwarded ? VICTORY_CHAMPION_BONUS_COINS : 0,
    champion,
    studentsRewarded: students.length
  };
}

export async function recordWarfareWaveResult(db, user, payload = {}, nowMs = Date.now()) {
  await ensureWarfareTables(db, nowMs);
  const classKey = resolveWarfareClass(user, payload.className || "");
  const { row, win } = await syncWeeklyMapRotation(db, classKey, nowMs);
  if (!row) return { status: 404, body: { ok: false, error: "Class battlefield not found." } };
  if (payload.dryRun === true) {
    return { status: 200, body: { ...(await getClassWarfareState(db, user, classKey, nowMs)), dryRun: true } };
  }

  const outcome = String(payload.outcome || "").trim().toLowerCase();
  if (outcome !== "victory" && outcome !== "defeat") {
    return { status: 400, body: { ok: false, error: "Outcome must be victory or defeat." } };
  }

  const rowStatus = String(row.status || "active");
  if (rowStatus !== "active") {
    return { status: 200, body: { ...(await getClassWarfareState(db, user, classKey, nowMs)), alreadyRecorded: true } };
  }

  const currentWave = Math.max(1, Math.min(MAX_CAMPAIGN_WAVES, Number(row.wave_number) || 1));
  const reportedWave = Math.round(Number(payload.waveNumber) || 0);
  if (reportedWave !== currentWave) {
    return { status: 200, body: { ...(await getClassWarfareState(db, user, classKey, nowMs)), alreadyRecorded: true } };
  }

  const maxHp = Math.max(1, Number(row.max_citadel_hp) || BASE_CITADEL_HP);

  // Defeat -> 1-Hour Keep Rebuild + 5-Minute Rally Grace Period
  if (outcome === "defeat") {
    const nextWave = Math.max(1, currentWave - 1);
    const rebuildEndMs = nowMs + REBUILD_DURATION_MS;
    const invasionStartMs = rebuildEndMs + GRACE_DURATION_MS;
    const detail = `The ${classKey} Keep fell on Wave ${currentWave}! Rebuilding for 60m (+5m rally timer) before resuming at Wave ${nextWave}.`;

    const upd = await db
      .prepare(
        `UPDATE class_warfare
         SET wave_number = ?, citadel_hp = 0, status = 'rebuilding',
             rebuild_end_ms = ?, invasion_start_ms = ?, losses_count = losses_count + 1,
             updated_at = CURRENT_TIMESTAMP
         WHERE class_name = ? AND wave_number = ? AND status = 'active'`
      )
      .bind(nextWave, rebuildEndMs, invasionStartMs, classKey, currentWave)
      .run();

    if (!upd.meta || upd.meta.changes === 0) {
      return { status: 200, body: { ...(await getClassWarfareState(db, user, classKey, nowMs)), alreadyRecorded: true } };
    }
    await insertLog(db, classKey, user.login_id, formatActorLabel(user), "defeat", detail, 0, nowMs);
    const fresh = await getClassWarfareState(db, user, classKey, nowMs);
    return { status: 200, body: { ...fresh, alreadyRecorded: false, milestoneBonds: 0, outcome, message: detail } };
  }

  // Wave 15 Campaign Victory -> Fireworks + 300 Class Coins + 200 Top-Contributor Bonus
  const isCampaignVictory = currentWave >= MAX_CAMPAIGN_WAVES || Boolean(payload.campaignVictory && currentWave === MAX_CAMPAIGN_WAVES);
  const milestone = computeWaveMilestoneBonds(currentWave);
  const reportedHp = Number(payload.citadelHp);
  const baseHp = Number.isFinite(reportedHp) && reportedHp > 0 ? Math.min(maxHp, Math.round(reportedHp)) : Number(row.citadel_hp) || maxHp;
  const nextHp = Math.min(maxHp, baseHp + Math.round(maxHp * 0.08));

  if (isCampaignVictory) {
    const map = getMapById(row.map_id);
    const detail = `Wave ${MAX_CAMPAIGN_WAVES} Final Boss (${map.finalBossName}) defeated! ${classKey} won the weekly campaign (+${milestone} Bonds)!`;
    const upd = await db
      .prepare(
        `UPDATE class_warfare
         SET wave_number = ?, highest_wave = MAX(highest_wave, ?), bond_pool = bond_pool + ?, citadel_hp = ?,
             status = 'victory', rebuild_end_ms = 0, invasion_start_ms = 0,
             wins_count = wins_count + 1, seasons_won = seasons_won + 1, updated_at = CURRENT_TIMESTAMP
         WHERE class_name = ? AND wave_number = ? AND status = 'active'`
      )
      .bind(MAX_CAMPAIGN_WAVES, MAX_CAMPAIGN_WAVES, milestone, maxHp, classKey, currentWave)
      .run();

    if (!upd.meta || upd.meta.changes === 0) {
      return { status: 200, body: { ...(await getClassWarfareState(db, user, classKey, nowMs)), alreadyRecorded: true } };
    }

    await insertLog(db, classKey, user.login_id, formatActorLabel(user), "victory", detail, milestone, nowMs);
    const victoryReward = await payoutCampaignVictoryCoins(db, classKey, win, nowMs);
    const fresh = await getClassWarfareState(db, user, classKey, nowMs);
    return {
      status: 200,
      body: {
        ...fresh,
        alreadyRecorded: false,
        milestoneBonds: milestone,
        outcome: "victory",
        campaignVictory: true,
        victoryReward,
        message: detail
      }
    };
  }

  // Regular Wave 1..14 Victory
  const nextWave = Math.min(MAX_CAMPAIGN_WAVES, currentWave + 1);
  const detail = `Wave ${currentWave}/${MAX_CAMPAIGN_WAVES} cleared! ${classKey} earned +${milestone} milestone Bonds.`;
  const upd = await db
    .prepare(
      `UPDATE class_warfare
       SET wave_number = ?, highest_wave = MAX(highest_wave, ?), bond_pool = bond_pool + ?, citadel_hp = ?,
           wins_count = wins_count + 1, updated_at = CURRENT_TIMESTAMP
       WHERE class_name = ? AND wave_number = ? AND status = 'active'`
    )
    .bind(nextWave, nextWave, milestone, nextHp, classKey, currentWave)
    .run();

  if (!upd.meta || upd.meta.changes === 0) {
    return { status: 200, body: { ...(await getClassWarfareState(db, user, classKey, nowMs)), alreadyRecorded: true } };
  }
  await insertLog(db, classKey, user.login_id, formatActorLabel(user), "victory", detail, milestone, nowMs);
  const fresh = await getClassWarfareState(db, user, classKey, nowMs);
  return { status: 200, body: { ...fresh, alreadyRecorded: false, milestoneBonds: milestone, outcome, message: detail } };
}

/* ------------------------------------------------------------------------- */
/* Teacher commands                                                          */
/* ------------------------------------------------------------------------- */

export async function adminManageWarfare(db, user, payload = {}, nowMs = Date.now()) {
  if (!isStaffUser(user)) return { status: 403, body: { ok: false, error: "Teacher admin access required." } };
  await ensureWarfareTables(db, nowMs);
  const classKey = resolveWarfareClass(user, payload.className || "staff");
  const { row, win } = await syncWeeklyMapRotation(db, classKey, nowMs);
  if (!row) return { status: 404, body: { ok: false, error: "Class battlefield not found." } };
  const action = String(payload.action || "").trim().toLowerCase();
  const actorTag = formatActorLabel(user);
  const maxHp = Math.max(1, Number(row.max_citadel_hp) || BASE_CITADEL_HP);

  if (action === "grant_bonds") {
    const delta = Math.round(Number(payload.delta) || 0);
    if (!delta || delta < -5000 || delta > 9999) {
      return { status: 400, body: { ok: false, error: "Bond grant delta must be between -5000 and 9999." } };
    }
    const nextPool = Math.max(0, (Number(row.bond_pool) || 0) + delta);
    await db
      .prepare("UPDATE class_warfare SET bond_pool = ?, updated_at = CURRENT_TIMESTAMP WHERE class_name = ?")
      .bind(nextPool, classKey)
      .run();
    await insertLog(
      db,
      classKey,
      user.login_id,
      actorTag,
      "admin_bonds",
      `${actorTag} ${delta > 0 ? "granted" : "adjusted"} ${delta > 0 ? `+${delta}` : delta} Bonds`,
      delta,
      nowMs
    );
  } else if (action === "set_wave") {
    const wave = Math.max(1, Math.min(MAX_CAMPAIGN_WAVES, Math.round(Number(payload.waveNumber) || 1)));
    await db
      .prepare(
        `UPDATE class_warfare
         SET wave_number = ?, highest_wave = MAX(highest_wave, ?), status = 'active',
             citadel_hp = ?, rebuild_end_ms = 0, invasion_start_ms = 0, updated_at = CURRENT_TIMESTAMP
         WHERE class_name = ?`
      )
      .bind(wave, wave, maxHp, classKey)
      .run();
    await insertLog(db, classKey, user.login_id, actorTag, "admin_wave", `${actorTag} set ${classKey} to Wave ${wave}`, 0, nowMs);
  } else if (action === "clear_grid") {
    const defaultGrid = JSON.stringify(createDefaultArmory());
    await db
      .prepare("UPDATE class_warfare SET grid_json = ?, updated_at = CURRENT_TIMESTAMP WHERE class_name = ?")
      .bind(defaultGrid, classKey)
      .run();
    await insertLog(db, classKey, user.login_id, actorTag, "admin_clear", `${actorTag} reset the War Council armory on ${classKey}`, 0, nowMs);
  } else if (action === "restore_citadel" || action === "skip_rebuild") {
    await db
      .prepare(
        `UPDATE class_warfare
         SET citadel_hp = ?, status = 'active', rebuild_end_ms = 0, invasion_start_ms = 0, updated_at = CURRENT_TIMESTAMP
         WHERE class_name = ?`
      )
      .bind(maxHp, classKey)
      .run();
    await insertLog(db, classKey, user.login_id, actorTag, "admin_restore", `${actorTag} restored the ${classKey} Castle Keep to active battle`, 0, nowMs);
  } else if (action === "trigger_rebuild") {
    const rebuildEndMs = nowMs + REBUILD_DURATION_MS;
    const invasionStartMs = rebuildEndMs + GRACE_DURATION_MS;
    await db
      .prepare(
        `UPDATE class_warfare
         SET citadel_hp = 0, status = 'rebuilding', rebuild_end_ms = ?, invasion_start_ms = ?, updated_at = CURRENT_TIMESTAMP
         WHERE class_name = ?`
      )
      .bind(rebuildEndMs, invasionStartMs, classKey)
      .run();
    await insertLog(db, classKey, user.login_id, actorTag, "admin_rebuild", `${actorTag} triggered a test 1-hour Keep rebuild on ${classKey}`, 0, nowMs);
  } else if (action === "rotate_map" || action === "rollover_campaign") {
    await resetForWeek(db, row, win, nowMs, { actorLogin: user.login_id, actorName: actorTag, reason: "teacher" });
  } else {
    return { status: 400, body: { ok: false, error: "Unsupported warfare admin action." } };
  }
  const fresh = await getClassWarfareState(db, user, classKey, nowMs);
  return { status: 200, body: { ...fresh, className: classKey } };
}
