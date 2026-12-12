// Cloudflare D1 Engine for DEFEND! (AoE2 Troops x OSRS Metals, Monday 00:00 HKT weekly map rotation).
// Schema-compatible with the existing class_warfare / class_warfare_logs / class_warfare_contributors /
// class_warfare_seasons tables: no columns are added or removed.
//   grid_json  -> [{ padId, buildingType, unitLine, weaponType, metalTier }]
//   campaign_key / campaign_ends_ms -> current Monday-anchored week key & rotation time
import {
  AOE2_BUILDINGS_BY_ID,
  AOE2_UNIT_LINES,
  BASE_CITADEL_HP,
  CITADEL_REPAIR_COST,
  CITADEL_REPAIR_PCT,
  computeBondsFromGameScore,
  computeWaveMilestoneBonds,
  getBuildingRefund,
  getMetal,
  getMetalUpgradeCost,
  getUnitDisplayName,
  getWeeklyMapWindow,
  LOADOUT_SWAP_COST,
  MAX_METAL_TIER,
  OSRS_WEAPONS_BY_ID,
  STARTER_BONDS_BY_CLASS,
  STUDENT_WARFARE_CLASSES,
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

function parseJsonArray(raw) {
  try {
    const parsed = JSON.parse(raw || "[]");
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function sanitizeGrid(grid, map) {
  return (grid || []).filter((g) => g && map.padsById[g.padId] && AOE2_BUILDINGS_BY_ID[g.buildingType]);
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
/* Tables                                                                    */
/* ------------------------------------------------------------------------- */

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
          grid_json TEXT NOT NULL DEFAULT '[]',
          relics_json TEXT NOT NULL DEFAULT '[]',
          campaign_key TEXT NOT NULL DEFAULT '',
          campaign_ends_ms INTEGER NOT NULL DEFAULT 0,
          wins_count INTEGER NOT NULL DEFAULT 0,
          losses_count INTEGER NOT NULL DEFAULT 0,
          seasons_won INTEGER NOT NULL DEFAULT 0,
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
  const countRow = await db.prepare("SELECT COUNT(*) AS cnt FROM class_warfare").first();
  if ((countRow?.cnt ?? 0) < WARFARE_CLASSES.length) {
    const win = getWeeklyMapWindow(nowMs);
    await db.batch(
      WARFARE_CLASSES.map((cls) =>
        db
          .prepare(
            `INSERT OR IGNORE INTO class_warfare
             (class_name, map_id, wave_number, highest_wave, bond_pool, citadel_hp, max_citadel_hp, grid_json, relics_json, campaign_key, campaign_ends_ms, wins_count, losses_count, seasons_won)
             VALUES (?, ?, 1, 1, ?, 100, 100, '[]', '[]', ?, ?, 0, 0, 0)`
          )
          .bind(cls, win.mapId, STARTER_BONDS_BY_CLASS[cls] ?? 150, win.weekKey, win.endsAtMs)
      )
    );
  }
}

/* ------------------------------------------------------------------------- */
/* Monday 00:00 HKT synchronized weekly map rotation                          */
/* ------------------------------------------------------------------------- */

async function resetForWeek(db, row, win, nowMs, { actorLogin = "system", actorName = "Weekly Rotation", reason = "rotation" } = {}) {
  const maxHp = Math.max(BASE_CITADEL_HP, Number(row.max_citadel_hp) || BASE_CITADEL_HP);
  const map = getMapById(win.mapId);
  const detail =
    reason === "teacher"
      ? `${actorName} reset ${row.class_name} for the week on ${map.name}. Buildings cleared; Bonds & records kept.`
      : `New Weekly Map: ${map.name}! Buildings cleared while Class Bonds & records carried over.`;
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
  stmts.push(
    db
      .prepare(
        `UPDATE class_warfare
         SET map_id = ?, campaign_key = ?, campaign_ends_ms = ?, grid_json = '[]', relics_json = '[]',
             wave_number = 1, citadel_hp = ?, max_citadel_hp = ?, updated_at = CURRENT_TIMESTAMP
         WHERE class_name = ? AND campaign_key = ?`
      )
      .bind(win.mapId, win.weekKey, win.endsAtMs, maxHp, maxHp, row.class_name, row.campaign_key || ""),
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

export async function syncWeeklyMapRotation(db, className, nowMs = Date.now()) {
  const win = getWeeklyMapWindow(nowMs);
  const row = await db.prepare("SELECT * FROM class_warfare WHERE class_name = ?").bind(className).first();
  if (!row) return { row: null, win, rotated: false };
  if (row.map_id === win.mapId && row.campaign_key === win.weekKey) return { row, win, rotated: false };
  const rotated = await resetForWeek(db, row, win, nowMs);
  const fresh = await db.prepare("SELECT * FROM class_warfare WHERE class_name = ?").bind(className).first();
  return { row: fresh, win, rotated };
}

// Backwards-compatible alias (older callers / tests)
export async function maybeRolloverCampaign(db, className, nowMs = Date.now()) {
  const res = await syncWeeklyMapRotation(db, className, nowMs);
  return { row: res.row, win: res.win, rolledOver: res.rotated };
}

/* ------------------------------------------------------------------------- */
/* Bond deposits from English games                                          */
/* ------------------------------------------------------------------------- */

export async function depositClassBondsFromScore(db, user, { game = "", score = 0, pointsAwarded = 20, kind = "complete" } = {}, nowMs = Date.now()) {
  const bondClass = isStaffUser(user) ? "staff" : normalizeClassKey(user?.class) || "4A";
  await ensureWarfareTables(db, nowMs);
  const { win } = await syncWeeklyMapRotation(db, bondClass, nowMs);
  const bondsAwarded = computeBondsFromGameScore({ score, pointsAwarded, kind });
  const actorTag = formatActorLabel(user);
  const detailText = `${actorTag} earned +${bondsAwarded} Bonds from ${game || "an English stage"}`;
  const classNum = Number.isFinite(Number(user?.class_number)) ? Number(user.class_number) : null;

  const [, , , poolRow, contribRow] = await db.batch([
    db.prepare("UPDATE class_warfare SET bond_pool = bond_pool + ?, updated_at = CURRENT_TIMESTAMP WHERE class_name = ?").bind(bondsAwarded, bondClass),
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

/* ------------------------------------------------------------------------- */
/* State                                                                     */
/* ------------------------------------------------------------------------- */

function formatState(row, logs, topDefenders, win) {
  const map = getMapById(row.map_id);
  const maxHp = Math.max(1, Number(row.max_citadel_hp) || BASE_CITADEL_HP);
  return {
    ok: true,
    warfare: {
      className: row.class_name,
      mapId: row.map_id,
      mapName: map.name,
      bannerColor: map.bannerColor,
      modifier: map.modifier,
      waveNumber: Number(row.wave_number) || 1,
      highestWave: Number(row.highest_wave) || 1,
      bondPool: Number(row.bond_pool) || 0,
      citadelHp: Math.max(1, Math.min(maxHp, Number(row.citadel_hp) || maxHp)),
      maxCitadelHp: maxHp,
      grid: sanitizeGrid(parseJsonArray(row.grid_json), map),
      weekKey: row.campaign_key || win.weekKey,
      campaignKey: row.campaign_key || win.weekKey,
      weekStartsMs: win.startsAtMs,
      weekEndsMs: Number(row.campaign_ends_ms) || win.endsAtMs,
      dayNumber: win.dayNumber,
      winsCount: Number(row.wins_count) || 0,
      lossesCount: Number(row.losses_count) || 0
    },
    logs: logs || [],
    topDefenders: topDefenders || []
  };
}

export async function getClassWarfareState(db, user, requestedClass = "", nowMs = Date.now()) {
  await ensureWarfareTables(db, nowMs);
  const classKey = resolveWarfareClass(user, requestedClass);
  const { row, win } = await syncWeeklyMapRotation(db, classKey, nowMs);
  if (!row) return { ok: false, error: "Class battlefield not found." };
  const [logsRes, topRes] = await db.batch([
    db
      .prepare(
        `SELECT id, class_name, actor_login_id, actor_display_name, action_type, detail_text, bonds_delta, created_ms
         FROM class_warfare_logs WHERE class_name = ? ORDER BY created_ms DESC LIMIT 15`
      )
      .bind(classKey),
    db
      .prepare(
        `SELECT login_id, display_name, class_number, bonds_contributed
         FROM class_warfare_contributors WHERE campaign_key = ? AND class_name = ?
         ORDER BY bonds_contributed DESC LIMIT 5`
      )
      .bind(row.campaign_key || win.weekKey, classKey)
  ]);
  return formatState(row, logsRes?.results || [], topRes?.results || [], win);
}

export async function getUserWarfareContribution(db, campaignKey, className, loginId) {
  if (!campaignKey || !className || !loginId) return 0;
  const row = await db
    .prepare("SELECT bonds_contributed FROM class_warfare_contributors WHERE campaign_key = ? AND class_name = ? AND LOWER(login_id) = LOWER(?)")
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
  const classes = (results || []).map((row) => {
    const grid = sanitizeGrid(parseJsonArray(row.grid_json), getMapById(row.map_id));
    const topTier = grid.reduce((m, g) => Math.max(m, Number(g.metalTier) || 1), 0);
    return {
      className: row.class_name,
      mapId: row.map_id,
      mapName: getMapById(row.map_id).name,
      waveNumber: Number(row.wave_number) || 1,
      highestWave: Number(row.highest_wave) || 1,
      bondPool: Number(row.bond_pool) || 0,
      citadelHp: Number(row.citadel_hp) || 0,
      maxCitadelHp: Number(row.max_citadel_hp) || BASE_CITADEL_HP,
      buildingCount: grid.length,
      topMetalTier: topTier,
      topMetalName: topTier ? getMetal(topTier).name : "None",
      winsCount: Number(row.wins_count) || 0,
      lossesCount: Number(row.losses_count) || 0
    };
  });
  return {
    ok: true,
    campaign: { ...win, campaignKey: win.weekKey, mapName: map.name },
    classes
  };
}

/* ------------------------------------------------------------------------- */
/* Build / Forge / Loadout / Demolish / Repair                               */
/* ------------------------------------------------------------------------- */

export async function buildOrUpgradeWarfareItem(db, user, payload = {}, nowMs = Date.now()) {
  await ensureWarfareTables(db, nowMs);
  const classKey = resolveWarfareClass(user, payload.className || "");
  const { row } = await syncWeeklyMapRotation(db, classKey, nowMs);
  if (!row) return { status: 404, body: { ok: false, error: "Class battlefield not found." } };

  const action = String(payload.action || "build").trim().toLowerCase();
  if (!["build", "upgrade_metal", "set_loadout", "demolish", "repair_citadel"].includes(action)) {
    return { status: 400, body: { ok: false, error: "Invalid build action." } };
  }

  const map = getMapById(row.map_id);
  const prevGridJson = row.grid_json || "[]";
  const grid = sanitizeGrid(parseJsonArray(prevGridJson), map);
  const pool = Number(row.bond_pool) || 0;
  const maxHp = Math.max(1, Number(row.max_citadel_hp) || BASE_CITADEL_HP);
  const actorTag = formatActorLabel(user);
  let cost = 0;
  let refund = 0;
  let detail = "";
  let nextHp = Number(row.citadel_hp) || maxHp;

  if (action === "repair_citadel") {
    const reported = Number(payload.citadelHp);
    const baseHp = Number.isFinite(reported) && reported > 0 ? Math.min(maxHp, Math.round(reported)) : nextHp;
    if (baseHp >= maxHp) return { status: 400, body: { ok: false, error: "The Castle Keep is already at full strength." } };
    cost = CITADEL_REPAIR_COST;
    if (pool < cost) return { status: 400, body: { ok: false, error: `Need ${cost} Bonds to repair (class has ${pool}).` } };
    nextHp = Math.min(maxHp, baseHp + Math.round(maxHp * CITADEL_REPAIR_PCT));
    detail = `${actorTag} repaired the Castle Keep to ${nextHp}/${maxHp} (-${cost} Bonds)`;
  } else {
    const padId = String(payload.padId || "").trim();
    if (!map.padsById[padId]) return { status: 400, body: { ok: false, error: "Invalid build pad." } };
    const idx = grid.findIndex((g) => g.padId === padId);
    const existing = idx >= 0 ? grid[idx] : null;

    if (action === "build") {
      if (existing) return { status: 400, body: { ok: false, error: "This pad already has a building." } };
      const def = AOE2_BUILDINGS_BY_ID[String(payload.buildingType || "").trim()];
      if (!def) return { status: 400, body: { ok: false, error: "Invalid AoE2 building type." } };
      const unitLine = def.lines.includes(payload.unitLine) ? payload.unitLine : def.lines[0];
      const weaponType = OSRS_WEAPONS_BY_ID[payload.weaponType] ? payload.weaponType : "scimitar";
      cost = def.cost;
      if (pool < cost) return { status: 400, body: { ok: false, error: `Need ${cost} Bonds (class has ${pool}).` } };
      grid.push({ padId, buildingType: def.id, unitLine, weaponType, metalTier: 1 });
      detail = `${actorTag} built a Bronze ${def.name} (-${cost} Bonds)`;
    } else if (!existing) {
      return { status: 400, body: { ok: false, error: "No building on this pad." } };
    } else if (action === "upgrade_metal") {
      const tier = Number(existing.metalTier) || 1;
      if (tier >= MAX_METAL_TIER) return { status: 400, body: { ok: false, error: "Already forged in Dragon metal." } };
      const next = getMetal(tier + 1);
      cost = getMetalUpgradeCost(next.tier);
      if (pool < cost) return { status: 400, body: { ok: false, error: `Need ${cost} Bonds to forge ${next.name} (class has ${pool}).` } };
      grid[idx] = { ...existing, metalTier: next.tier };
      const def = AOE2_BUILDINGS_BY_ID[existing.buildingType];
      detail = `${actorTag} forged ${next.name} for the ${def.name}: now training ${getUnitDisplayName(existing.unitLine, next.tier)} (-${cost} Bonds)`;
    } else if (action === "set_loadout") {
      const def = AOE2_BUILDINGS_BY_ID[existing.buildingType];
      const nextLine = payload.unitLine && def.lines.includes(payload.unitLine) ? payload.unitLine : existing.unitLine;
      const nextWeapon = payload.weaponType && OSRS_WEAPONS_BY_ID[payload.weaponType] ? payload.weaponType : existing.weaponType || "scimitar";
      if (nextLine === existing.unitLine && nextWeapon === (existing.weaponType || "scimitar")) {
        return { status: 400, body: { ok: false, error: "That loadout is already equipped." } };
      }
      if (payload.unitLine && !def.lines.includes(payload.unitLine)) return { status: 400, body: { ok: false, error: "That troop line is not trained here." } };
      if (payload.weaponType && !AOE2_UNIT_LINES[nextLine]?.usesWeapon) return { status: 400, body: { ok: false, error: "This troop line does not wield OSRS melee weapons." } };
      cost = LOADOUT_SWAP_COST;
      if (pool < cost) return { status: 400, body: { ok: false, error: `Need ${cost} Bonds to switch loadout (class has ${pool}).` } };
      grid[idx] = { ...existing, unitLine: nextLine, weaponType: nextWeapon };
      const metal = getMetal(existing.metalTier || 1);
      detail =
        nextLine !== existing.unitLine
          ? `${actorTag} retrained the ${def.name} to ${getUnitDisplayName(nextLine, metal.tier)} (-${cost} Bonds)`
          : `${actorTag} armed the ${def.name} with ${metal.name} ${OSRS_WEAPONS_BY_ID[nextWeapon].name}s (-${cost} Bonds)`;
    } else {
      const def = AOE2_BUILDINGS_BY_ID[existing.buildingType];
      refund = getBuildingRefund(existing);
      grid.splice(idx, 1);
      detail = `${actorTag} demolished the ${getMetal(existing.metalTier || 1).name} ${def.name} (+${refund} Bonds)`;
    }
  }

  const nextGridJson = JSON.stringify(grid);
  const delta = refund - cost;
  const upd = await db
    .prepare(
      `UPDATE class_warfare SET bond_pool = bond_pool + ?, grid_json = ?, citadel_hp = ?, updated_at = CURRENT_TIMESTAMP
       WHERE class_name = ? AND bond_pool >= ? AND grid_json = ?`
    )
    .bind(delta, nextGridJson, nextHp, classKey, cost, prevGridJson)
    .run();
  if (!upd.meta || upd.meta.changes === 0) {
    return { status: 409, body: { ok: false, error: "A classmate just changed the battlefield. Refreshing!" } };
  }
  await insertLog(db, classKey, user.login_id, actorTag, action, detail, delta, nowMs);
  const fresh = await getClassWarfareState(db, user, classKey, nowMs);
  return { status: 200, body: { ...fresh, actionMessage: detail } };
}

/* ------------------------------------------------------------------------- */
/* Constant-wave results                                                     */
/* ------------------------------------------------------------------------- */

export async function recordWarfareWaveResult(db, user, payload = {}, nowMs = Date.now()) {
  await ensureWarfareTables(db, nowMs);
  const classKey = resolveWarfareClass(user, payload.className || "");
  const { row } = await syncWeeklyMapRotation(db, classKey, nowMs);
  if (!row) return { status: 404, body: { ok: false, error: "Class battlefield not found." } };
  if (payload.dryRun === true) {
    return { status: 200, body: { ...(await getClassWarfareState(db, user, classKey, nowMs)), dryRun: true } };
  }
  const outcome = String(payload.outcome || "").trim().toLowerCase();
  if (outcome !== "victory" && outcome !== "defeat") {
    return { status: 400, body: { ok: false, error: "Outcome must be victory or defeat." } };
  }
  const currentWave = Number(row.wave_number) || 1;
  const reportedWave = Math.round(Number(payload.waveNumber) || 0);
  if (reportedWave !== currentWave) {
    return { status: 200, body: { ...(await getClassWarfareState(db, user, classKey, nowMs)), alreadyRecorded: true } };
  }

  const maxHp = Math.max(1, Number(row.max_citadel_hp) || BASE_CITADEL_HP);
  let nextWave;
  let milestone = 0;
  let nextHp;
  let detail;
  if (outcome === "victory") {
    nextWave = currentWave + 1;
    milestone = computeWaveMilestoneBonds(currentWave);
    const reportedHp = Number(payload.citadelHp);
    const baseHp = Number.isFinite(reportedHp) && reportedHp > 0 ? Math.min(maxHp, Math.round(reportedHp)) : Number(row.citadel_hp) || maxHp;
    nextHp = Math.min(maxHp, baseHp + Math.round(maxHp * 0.08));
    detail = `Wave ${currentWave} cleared! ${classKey} earned +${milestone} milestone Bonds.`;
  } else {
    nextWave = Math.max(1, currentWave - 1);
    nextHp = maxHp;
    detail = `The ${classKey} Keep fell on Wave ${currentWave}. Rebuilt and regrouping at Wave ${nextWave}!`;
  }

  const upd = await db
    .prepare(
      `UPDATE class_warfare
       SET wave_number = ?, highest_wave = MAX(highest_wave, ?), bond_pool = bond_pool + ?, citadel_hp = ?,
           wins_count = wins_count + ?, losses_count = losses_count + ?, updated_at = CURRENT_TIMESTAMP
       WHERE class_name = ? AND wave_number = ?`
    )
    .bind(nextWave, nextWave, milestone, nextHp, outcome === "victory" ? 1 : 0, outcome === "defeat" ? 1 : 0, classKey, currentWave)
    .run();
  if (!upd.meta || upd.meta.changes === 0) {
    return { status: 200, body: { ...(await getClassWarfareState(db, user, classKey, nowMs)), alreadyRecorded: true } };
  }
  await insertLog(db, classKey, user.login_id, formatActorLabel(user), outcome, detail, milestone, nowMs);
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
    if (!delta || delta < -5000 || delta > 9999) return { status: 400, body: { ok: false, error: "Bond grant delta must be between -5000 and 9999." } };
    const nextPool = Math.max(0, (Number(row.bond_pool) || 0) + delta);
    await db.prepare("UPDATE class_warfare SET bond_pool = ?, updated_at = CURRENT_TIMESTAMP WHERE class_name = ?").bind(nextPool, classKey).run();
    await insertLog(db, classKey, user.login_id, actorTag, "admin_bonds", `${actorTag} ${delta > 0 ? "granted" : "adjusted"} ${delta > 0 ? `+${delta}` : delta} Bonds`, delta, nowMs);
  } else if (action === "set_wave") {
    const wave = Math.max(1, Math.min(99, Math.round(Number(payload.waveNumber) || 1)));
    await db.prepare("UPDATE class_warfare SET wave_number = ?, highest_wave = MAX(highest_wave, ?), updated_at = CURRENT_TIMESTAMP WHERE class_name = ?").bind(wave, wave, classKey).run();
    await insertLog(db, classKey, user.login_id, actorTag, "admin_wave", `${actorTag} set ${classKey} to Wave ${wave}`, 0, nowMs);
  } else if (action === "clear_grid") {
    await db.prepare("UPDATE class_warfare SET grid_json = '[]', updated_at = CURRENT_TIMESTAMP WHERE class_name = ?").bind(classKey).run();
    await insertLog(db, classKey, user.login_id, actorTag, "admin_clear", `${actorTag} cleared all buildings on ${classKey}`, 0, nowMs);
  } else if (action === "restore_citadel") {
    await db.prepare("UPDATE class_warfare SET citadel_hp = ?, updated_at = CURRENT_TIMESTAMP WHERE class_name = ?").bind(maxHp, classKey).run();
    await insertLog(db, classKey, user.login_id, actorTag, "admin_restore", `${actorTag} fully restored the ${classKey} Castle Keep`, 0, nowMs);
  } else if (action === "rotate_map" || action === "rollover_campaign") {
    await resetForWeek(db, row, win, nowMs, { actorLogin: user.login_id, actorName: actorTag, reason: "teacher" });
  } else {
    return { status: 400, body: { ok: false, error: "Unsupported warfare admin action." } };
  }
  const fresh = await getClassWarfareState(db, user, classKey, nowMs);
  return { status: 200, body: { ...fresh, className: classKey } };
}
