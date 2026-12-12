// Cloudflare D1 Engine for DEFEND! Cooperative Multi-Day Class Auto-Battler.
import {
  computeBondsFromGameScore,
  computeEffectiveMaxCitadelHp,
  computeWaveMilestoneBonds,
  DEFEND_ITEMS_BY_ID,
  getCampaignRankTier,
  getCampaignWindow,
  getDemolishRefund,
  getItemCost,
  STARTER_BONDS_BY_CLASS,
  STUDENT_WARFARE_CLASSES,
  WARFARE_CLASSES
} from "../public/defend/defend-units.js";
import { CLASS_TO_MAP_ID, getMapById } from "../public/defend/defend-maps.js";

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
  const staff = isStaffUser(user);
  const reqNorm = normalizeClassKey(requestedClass);
  if (staff) {
    return reqNorm || "staff";
  }
  const userNorm = normalizeClassKey(user?.class);
  return userNorm && userNorm !== "staff" ? userNorm : "4A";
}

function formatActorLabel(user) {
  const cls = normalizeClassKey(user?.class) || (isStaffUser(user) ? "staff" : "4A");
  const name = String(user?.display_name || user?.login_id || "Defender").trim();
  const num = Number(user?.class_number);
  if (isStaffUser(user)) {
    return `Staff ${name}`;
  }
  if (Number.isFinite(num) && num > 0) {
    return `${cls} No. ${num}`;
  }
  return `${cls} ${name}`;
}

function parseJsonArray(raw) {
  try {
    const parsed = JSON.parse(raw || "[]");
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export async function ensureWarfareTables(db, nowMs = Date.now()) {
  const check = await db
    .prepare(
      "SELECT COUNT(*) AS cnt FROM sqlite_master WHERE type = 'table' AND name IN ('class_warfare', 'class_warfare_logs', 'class_warfare_contributors', 'class_warfare_seasons')"
    )
    .first();

  const win = getCampaignWindow(nowMs);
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
      db.prepare(
        "CREATE INDEX IF NOT EXISTS idx_warfare_contrib_rank ON class_warfare_contributors (campaign_key, class_name, bonds_contributed DESC)"
      ),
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

  // Ensure all 8 class rows exist (cheap single count query)
  const countRow = await db.prepare("SELECT COUNT(*) AS cnt FROM class_warfare").first();
  if ((countRow?.cnt ?? 0) < WARFARE_CLASSES.length) {
    await db.batch(
      WARFARE_CLASSES.map((cls) =>
        db
          .prepare(
            `INSERT OR IGNORE INTO class_warfare
             (class_name, map_id, wave_number, highest_wave, bond_pool, citadel_hp, max_citadel_hp, grid_json, relics_json, campaign_key, campaign_ends_ms, wins_count, losses_count, seasons_won)
             VALUES (?, ?, 1, 1, ?, 100, 100, '[]', '[]', ?, ?, 0, 0, 0)`
          )
          .bind(cls, CLASS_TO_MAP_ID[cls], STARTER_BONDS_BY_CLASS[cls] ?? 150, win.campaignKey, win.endsAtMs)
      )
    );
  }
}

async function performCampaignArchiveAndReset(db, row, win, nowMs, { reason = "Friday 12:30 HKT Conclusion", actorLogin = "system", actorName = "Campaign Clock" } = {}) {
  const prevKey = row.campaign_key || win.campaignKey;
  const { results: topRows } = await db
    .prepare(
      `SELECT login_id, display_name, class_number, bonds_contributed
       FROM class_warfare_contributors
       WHERE campaign_key = ? AND class_name = ?
       ORDER BY bonds_contributed DESC
       LIMIT 3`
    )
    .bind(prevKey, row.class_name)
    .all();

  const rankTier = getCampaignRankTier(row.highest_wave, row.wins_count);
  const wonDelta = Number(row.highest_wave) >= 3 || Number(row.wins_count) >= 2 ? 1 : 0;
  const starterBonds = STARTER_BONDS_BY_CLASS[row.class_name] ?? 150;
  const topJson = JSON.stringify(topRows || []);
  const summaryText = `${row.class_name} ${reason}: ${rankTier} (Wave ${row.wave_number}, Best ${row.highest_wave}). New campaign started!`;

  const [, resetRes] = await db.batch([
    db
      .prepare(
        `INSERT OR REPLACE INTO class_warfare_seasons
         (campaign_key, class_name, map_id, final_wave, highest_wave, wins_count, losses_count, rank_tier, top_defenders_json, concluded_ms)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      )
      .bind(
        prevKey,
        row.class_name,
        row.map_id,
        row.wave_number,
        row.highest_wave,
        row.wins_count,
        row.losses_count,
        rankTier,
        topJson,
        nowMs
      ),
    db
      .prepare(
        `UPDATE class_warfare
         SET wave_number = 1,
             bond_pool = ?,
             citadel_hp = 100,
             max_citadel_hp = 100,
             grid_json = '[]',
             relics_json = '[]',
             campaign_key = ?,
             campaign_ends_ms = ?,
             wins_count = 0,
             losses_count = 0,
             seasons_won = seasons_won + ?,
             updated_at = CURRENT_TIMESTAMP
         WHERE class_name = ? AND campaign_key = ?`
      )
      .bind(starterBonds, win.campaignKey, win.endsAtMs, wonDelta, row.class_name, row.campaign_key || ""),
    db
      .prepare(
        `INSERT INTO class_warfare_logs (class_name, actor_login_id, actor_display_name, action_type, detail_text, bonds_delta, created_ms)
         VALUES (?, ?, ?, 'season', ?, 0, ?)`
      )
      .bind(row.class_name, actorLogin, actorName, summaryText, nowMs)
  ]);

  return { rolledOver: Boolean(resetRes?.meta?.changes > 0), rankTier, summaryText };
}

export async function maybeRolloverCampaign(db, className, nowMs = Date.now()) {
  const win = getCampaignWindow(nowMs);
  const row = await db.prepare("SELECT * FROM class_warfare WHERE class_name = ?").bind(className).first();
  if (!row) return { row: null, win, rolledOver: false };

  if (!row.campaign_key || !row.campaign_ends_ms || Number(row.campaign_ends_ms) <= 0) {
    await db
      .prepare("UPDATE class_warfare SET campaign_key = ?, campaign_ends_ms = ? WHERE class_name = ?")
      .bind(win.campaignKey, win.endsAtMs, className)
      .run();
    return {
      row: { ...row, campaign_key: win.campaignKey, campaign_ends_ms: win.endsAtMs },
      win,
      rolledOver: false
    };
  }

  if (nowMs >= Number(row.campaign_ends_ms) && row.campaign_key !== win.campaignKey) {
    const res = await performCampaignArchiveAndReset(db, row, win, nowMs);
    const fresh = await db.prepare("SELECT * FROM class_warfare WHERE class_name = ?").bind(className).first();
    return { row: fresh, win, rolledOver: res.rolledOver };
  }

  return { row, win, rolledOver: false };
}

export async function depositClassBondsFromScore(db, user, { game = "", score = 0, pointsAwarded = 20, kind = "complete" } = {}, nowMs = Date.now()) {
  const bondClass = isStaffUser(user) ? "staff" : normalizeClassKey(user?.class) || "4A";
  await ensureWarfareTables(db, nowMs);
  const { win } = await maybeRolloverCampaign(db, bondClass, nowMs);

  const bondsAwarded = computeBondsFromGameScore({
    score,
    pointsAwarded,
    kind,
    isFinalStand: win.isFinalStand
  });
  const actorTag = formatActorLabel(user);
  const detailText = `${actorTag} earned +${bondsAwarded} Bonds from ${game || "English stage"}${win.isFinalStand ? " (Final Stand!)" : ""}`;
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
      .bind(win.campaignKey, bondClass, user.login_id, user.display_name || user.login_id, classNum, bondsAwarded, nowMs),
    db
      .prepare(
        `INSERT INTO class_warfare_logs (class_name, actor_login_id, actor_display_name, action_type, detail_text, bonds_delta, created_ms)
         VALUES (?, ?, ?, 'bonds', ?, ?, ?)`
      )
      .bind(bondClass, user.login_id, actorTag, detailText, bondsAwarded, nowMs),
    db.prepare("SELECT bond_pool FROM class_warfare WHERE class_name = ?").bind(bondClass),
    db
      .prepare("SELECT bonds_contributed FROM class_warfare_contributors WHERE campaign_key = ? AND class_name = ? AND LOWER(login_id) = LOWER(?)")
      .bind(win.campaignKey, bondClass, user.login_id)
  ]);

  return {
    bondsAwarded,
    bondClass,
    classBondPool: poolRow?.results?.[0]?.bond_pool ?? 0,
    bondsContributed: contribRow?.results?.[0]?.bonds_contributed ?? bondsAwarded,
    finalStandBonus: win.isFinalStand
  };
}

function formatWarfareStatePayload(row, logs, topDefenders, lastSeason, win) {
  const grid = parseJsonArray(row.grid_json);
  const relics = parseJsonArray(row.relics_json);
  const effectiveMaxHp = computeEffectiveMaxCitadelHp(100, relics);
  const map = getMapById(row.map_id);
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
      citadelHp: Math.min(effectiveMaxHp, Number(row.citadel_hp) || 0),
      maxCitadelHp: effectiveMaxHp,
      grid,
      relics,
      campaignKey: row.campaign_key || win.campaignKey,
      campaignEndsMs: Number(row.campaign_ends_ms) || win.endsAtMs,
      campaignStartsMs: win.startsAtMs,
      dayNumber: win.dayNumber,
      isFinalStand: win.isFinalStand,
      winsCount: Number(row.wins_count) || 0,
      lossesCount: Number(row.losses_count) || 0,
      seasonsWon: Number(row.seasons_won) || 0
    },
    logs: logs || [],
    topDefenders: topDefenders || [],
    lastSeason: lastSeason
      ? {
          campaignKey: lastSeason.campaign_key,
          className: lastSeason.class_name,
          mapId: lastSeason.map_id,
          finalWave: lastSeason.final_wave,
          highestWave: lastSeason.highest_wave,
          winsCount: lastSeason.wins_count,
          lossesCount: lastSeason.losses_count,
          rankTier: lastSeason.rank_tier,
          topDefenders: parseJsonArray(lastSeason.top_defenders_json),
          concludedMs: lastSeason.concluded_ms
        }
      : null
  };
}

export async function getClassWarfareState(db, user, requestedClass = "", nowMs = Date.now()) {
  await ensureWarfareTables(db, nowMs);
  const classKey = resolveWarfareClass(user, requestedClass);
  const { row, win } = await maybeRolloverCampaign(db, classKey, nowMs);
  if (!row) {
    return { ok: false, error: "Class battlefield not found." };
  }

  const [logsRes, topRes, seasonRes] = await db.batch([
    db
      .prepare(
        `SELECT id, class_name, actor_login_id, actor_display_name, action_type, detail_text, bonds_delta, created_ms
         FROM class_warfare_logs
         WHERE class_name = ?
         ORDER BY created_ms DESC
         LIMIT 15`
      )
      .bind(classKey),
    db
      .prepare(
        `SELECT login_id, display_name, class_number, bonds_contributed
         FROM class_warfare_contributors
         WHERE campaign_key = ? AND class_name = ?
         ORDER BY bonds_contributed DESC
         LIMIT 5`
      )
      .bind(row.campaign_key || win.campaignKey, classKey),
    db
      .prepare(
        `SELECT * FROM class_warfare_seasons
         WHERE class_name = ?
         ORDER BY concluded_ms DESC
         LIMIT 1`
      )
      .bind(classKey)
  ]);

  return formatWarfareStatePayload(
    row,
    logsRes?.results || [],
    topRes?.results || [],
    seasonRes?.results?.[0] || null,
    win
  );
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
  const win = getCampaignWindow(nowMs);
  for (const cls of WARFARE_CLASSES) {
    await maybeRolloverCampaign(db, cls, nowMs);
  }
  const { results } = await db.prepare("SELECT * FROM class_warfare ORDER BY class_name ASC").all();
  const classes = (results || []).map((row) => {
    const grid = parseJsonArray(row.grid_json);
    const relics = parseJsonArray(row.relics_json);
    const map = getMapById(row.map_id);
    return {
      className: row.class_name,
      mapId: row.map_id,
      mapName: map.name,
      bannerColor: map.bannerColor,
      waveNumber: Number(row.wave_number) || 1,
      highestWave: Number(row.highest_wave) || 1,
      bondPool: Number(row.bond_pool) || 0,
      citadelHp: Number(row.citadel_hp) || 100,
      maxCitadelHp: computeEffectiveMaxCitadelHp(100, relics),
      towerCount: grid.length,
      relicCount: relics.length,
      winsCount: Number(row.wins_count) || 0,
      lossesCount: Number(row.losses_count) || 0,
      seasonsWon: Number(row.seasons_won) || 0,
      campaignKey: row.campaign_key || win.campaignKey,
      campaignEndsMs: Number(row.campaign_ends_ms) || win.endsAtMs
    };
  });
  return {
    ok: true,
    campaign: win,
    classes
  };
}

export async function buildOrUpgradeWarfareItem(db, user, payload = {}, nowMs = Date.now()) {
  await ensureWarfareTables(db, nowMs);
  const classKey = resolveWarfareClass(user, payload.className || "");
  const { row } = await maybeRolloverCampaign(db, classKey, nowMs);
  if (!row) {
    return { status: 404, body: { ok: false, error: "Class battlefield not found." } };
  }

  const action = String(payload.action || "build").trim().toLowerCase();
  if (!["build", "upgrade", "demolish"].includes(action)) {
    return { status: 400, body: { ok: false, error: "Invalid build action." } };
  }

  const map = getMapById(row.map_id);
  const slotId = String(payload.padId || payload.pedestalId || "").trim();
  const pad = map.padsById[slotId] || null;
  const pedestal = map.pedestalsById[slotId] || null;
  if (!pad && !pedestal) {
    return { status: 400, body: { ok: false, error: "Invalid pad or relic pedestal." } };
  }

  const grid = parseJsonArray(row.grid_json);
  const relics = parseJsonArray(row.relics_json);
  const prevGridJson = row.grid_json || "[]";
  const prevRelicsJson = row.relics_json || "[]";
  const isRelicSlot = Boolean(pedestal);

  let cost = 0;
  let refund = 0;
  let detailText = "";
  const actorTag = formatActorLabel(user);

  if (isRelicSlot) {
    const existingIdx = relics.findIndex((r) => r.pedestalId === slotId);
    const existing = existingIdx >= 0 ? relics[existingIdx] : null;
    if (action === "build") {
      if (existing) {
        return { status: 400, body: { ok: false, error: "This pedestal already holds a forged relic." } };
      }
      const itemId = String(payload.itemId || payload.towerType || "").trim();
      const item = DEFEND_ITEMS_BY_ID[itemId];
      if (!item || item.category !== "relic") {
        return { status: 400, body: { ok: false, error: "Only SMITE-1 Citadel Relics can be forged on relic pedestals." } };
      }
      if (relics.some((r) => r.itemId === itemId)) {
        return { status: 400, body: { ok: false, error: `${item.name} is already forged on another Citadel pedestal.` } };
      }
      cost = getItemCost(itemId, 1);
      if (Number(row.bond_pool) < cost) {
        return { status: 400, body: { ok: false, error: `Need ${cost} Bonds (class has ${row.bond_pool}).` } };
      }
      relics.push({ pedestalId: slotId, itemId, level: 1, stacks: itemId === "thebes" ? 0 : undefined });
      detailText = `${actorTag} forged ${item.name} (-${cost} Bonds)`;
    } else if (action === "upgrade") {
      if (!existing) {
        return { status: 400, body: { ok: false, error: "No relic on this pedestal to upgrade." } };
      }
      if ((existing.level || 1) >= 3) {
        return { status: 400, body: { ok: false, error: "Relic is already Lv. 3." } };
      }
      const item = DEFEND_ITEMS_BY_ID[existing.itemId];
      const nextLv = (existing.level || 1) + 1;
      cost = getItemCost(existing.itemId, nextLv);
      if (Number(row.bond_pool) < cost) {
        return { status: 400, body: { ok: false, error: `Need ${cost} Bonds to upgrade (class has ${row.bond_pool}).` } };
      }
      relics[existingIdx] = { ...existing, level: nextLv };
      detailText = `${actorTag} upgraded ${item?.name || existing.itemId} to Lv.${nextLv} (-${cost} Bonds)`;
    } else {
      if (!existing) {
        return { status: 400, body: { ok: false, error: "Nothing to dismantle on this pedestal." } };
      }
      const item = DEFEND_ITEMS_BY_ID[existing.itemId];
      refund = getDemolishRefund(existing.itemId, existing.level || 1);
      relics.splice(existingIdx, 1);
      detailText = `${actorTag} dismantled ${item?.name || existing.itemId} (+${refund} Bonds)`;
    }
  } else {
    const existingIdx = grid.findIndex((g) => g.padId === slotId);
    const existing = existingIdx >= 0 ? grid[existingIdx] : null;
    if (action === "build") {
      if (existing) {
        return { status: 400, body: { ok: false, error: "This pad already has a defense built." } };
      }
      const towerType = String(payload.towerType || payload.itemId || "").trim();
      const item = DEFEND_ITEMS_BY_ID[towerType];
      if (!item || item.category !== "defense") {
        return { status: 400, body: { ok: false, error: "Invalid defense type." } };
      }
      if (pad.kind === "road" && item.slotKind !== "road") {
        return { status: 400, body: { ok: false, error: "Road choke pads only accept Brick Walls." } };
      }
      if (pad.kind === "tower" && item.slotKind !== "tower") {
        return { status: 400, body: { ok: false, error: "Brick Walls must be placed on road choke pads." } };
      }
      cost = getItemCost(towerType, 1);
      if (Number(row.bond_pool) < cost) {
        return { status: 400, body: { ok: false, error: `Need ${cost} Bonds (class has ${row.bond_pool}).` } };
      }
      grid.push({ padId: slotId, towerType, level: 1 });
      detailText = `${actorTag} built a ${item.name} (-${cost} Bonds)`;
    } else if (action === "upgrade") {
      if (!existing) {
        return { status: 400, body: { ok: false, error: "No defense on this pad to upgrade." } };
      }
      if ((existing.level || 1) >= 3) {
        return { status: 400, body: { ok: false, error: "Defense is already Lv. 3." } };
      }
      const item = DEFEND_ITEMS_BY_ID[existing.towerType];
      const nextLv = (existing.level || 1) + 1;
      cost = getItemCost(existing.towerType, nextLv);
      if (Number(row.bond_pool) < cost) {
        return { status: 400, body: { ok: false, error: `Need ${cost} Bonds to upgrade (class has ${row.bond_pool}).` } };
      }
      grid[existingIdx] = { ...existing, level: nextLv };
      detailText = `${actorTag} upgraded ${item?.name || existing.towerType} to Lv.${nextLv} (-${cost} Bonds)`;
    } else {
      if (!existing) {
        return { status: 400, body: { ok: false, error: "Nothing to demolish on this pad." } };
      }
      const item = DEFEND_ITEMS_BY_ID[existing.towerType];
      refund = getDemolishRefund(existing.towerType, existing.level || 1);
      grid.splice(existingIdx, 1);
      detailText = `${actorTag} dismantled ${item?.name || existing.towerType} (+${refund} Bonds)`;
    }
  }

  const nextGridJson = JSON.stringify(grid);
  const nextRelicsJson = JSON.stringify(relics);
  const nextMaxHp = computeEffectiveMaxCitadelHp(100, relics);
  const hpBonus = Math.max(0, nextMaxHp - (Number(row.max_citadel_hp) || 100));
  const bondsDelta = refund - cost;

  const upd = await db
    .prepare(
      `UPDATE class_warfare
       SET bond_pool = bond_pool + ?,
           grid_json = ?,
           relics_json = ?,
           max_citadel_hp = ?,
           citadel_hp = MIN(?, citadel_hp + ?),
           updated_at = CURRENT_TIMESTAMP
       WHERE class_name = ? AND bond_pool >= ? AND grid_json = ? AND relics_json = ?`
    )
    .bind(
      bondsDelta,
      nextGridJson,
      nextRelicsJson,
      nextMaxHp,
      nextMaxHp,
      hpBonus,
      classKey,
      cost,
      prevGridJson,
      prevRelicsJson
    )
    .run();

  if (!upd.meta || upd.meta.changes === 0) {
    return { status: 409, body: { ok: false, error: "A classmate just updated the battlefield. Refreshing state!" } };
  }

  await db
    .prepare(
      `INSERT INTO class_warfare_logs (class_name, actor_login_id, actor_display_name, action_type, detail_text, bonds_delta, created_ms)
       VALUES (?, ?, ?, ?, ?, ?, ?)`
    )
    .bind(classKey, user.login_id, actorTag, action, detailText, bondsDelta, nowMs)
    .run();

  const fresh = await getClassWarfareState(db, user, classKey, nowMs);
  return {
    status: 200,
    body: {
      ...fresh,
      actionMessage: detailText
    }
  };
}

export async function recordWarfareWaveResult(db, user, payload = {}, nowMs = Date.now()) {
  await ensureWarfareTables(db, nowMs);
  const classKey = resolveWarfareClass(user, payload.className || "");
  const { row } = await maybeRolloverCampaign(db, classKey, nowMs);
  if (!row) {
    return { status: 404, body: { ok: false, error: "Class battlefield not found." } };
  }

  if (payload.dryRun === true) {
    const fresh = await getClassWarfareState(db, user, classKey, nowMs);
    return { status: 200, body: { ...fresh, dryRun: true } };
  }

  const outcome = String(payload.outcome || "").trim().toLowerCase();
  if (outcome !== "victory" && outcome !== "defeat") {
    return { status: 400, body: { ok: false, error: "Outcome must be victory or defeat." } };
  }

  const reportedWave = Math.round(Number(payload.waveNumber) || 0);
  const currentWave = Number(row.wave_number) || 1;
  if (reportedWave !== currentWave) {
    const fresh = await getClassWarfareState(db, user, classKey, nowMs);
    return { status: 200, body: { ...fresh, alreadyRecorded: true } };
  }

  const actorTag = formatActorLabel(user);
  const relics = parseJsonArray(row.relics_json);
  let nextWave = currentWave;
  let milestoneBonds = 0;
  let detailText = "";
  let winsDelta = 0;
  let lossesDelta = 0;

  if (outcome === "victory") {
    nextWave = currentWave + 1;
    milestoneBonds = computeWaveMilestoneBonds(currentWave);
    winsDelta = 1;
    // Stack Gauntlet of Thebes Vault if forged (+1 per wave cleared, max 10)
    const thebesIdx = relics.findIndex((r) => r.itemId === "thebes");
    if (thebesIdx >= 0) {
      relics[thebesIdx] = {
        ...relics[thebesIdx],
        stacks: Math.min(10, (Number(relics[thebesIdx].stacks) || 0) + 1)
      };
    }
    detailText = `Wave ${currentWave} cleared! ${classKey} earned +${milestoneBonds} milestone Bonds.`;
  } else {
    nextWave = Math.max(1, currentWave - 1);
    lossesDelta = 1;
    detailText = `Citadel breached on Wave ${currentWave}. ${classKey} falls back to Wave ${nextWave} and rebuilds!`;
  }

  const nextRelicsJson = JSON.stringify(relics);
  const nextMaxHp = computeEffectiveMaxCitadelHp(100, relics);

  const upd = await db
    .prepare(
      `UPDATE class_warfare
       SET wave_number = ?,
           highest_wave = MAX(highest_wave, ?),
           bond_pool = bond_pool + ?,
           citadel_hp = ?,
           max_citadel_hp = ?,
           relics_json = ?,
           wins_count = wins_count + ?,
           losses_count = losses_count + ?,
           updated_at = CURRENT_TIMESTAMP
       WHERE class_name = ? AND wave_number = ?`
    )
    .bind(
      nextWave,
      nextWave,
      milestoneBonds,
      nextMaxHp,
      nextMaxHp,
      nextRelicsJson,
      winsDelta,
      lossesDelta,
      classKey,
      currentWave
    )
    .run();

  if (!upd.meta || upd.meta.changes === 0) {
    const fresh = await getClassWarfareState(db, user, classKey, nowMs);
    return { status: 200, body: { ...fresh, alreadyRecorded: true } };
  }

  await db
    .prepare(
      `INSERT INTO class_warfare_logs (class_name, actor_login_id, actor_display_name, action_type, detail_text, bonds_delta, created_ms)
       VALUES (?, ?, ?, ?, ?, ?, ?)`
    )
    .bind(classKey, user.login_id, actorTag, outcome, detailText, milestoneBonds, nowMs)
    .run();

  const fresh = await getClassWarfareState(db, user, classKey, nowMs);
  return {
    status: 200,
    body: {
      ...fresh,
      alreadyRecorded: false,
      milestoneBonds,
      outcome,
      message: detailText
    }
  };
}

export async function adminManageWarfare(db, user, payload = {}, nowMs = Date.now()) {
  if (!isStaffUser(user)) {
    return { status: 403, body: { ok: false, error: "Teacher admin access required." } };
  }
  await ensureWarfareTables(db, nowMs);
  const classKey = resolveWarfareClass(user, payload.className || "staff");
  const { row, win } = await maybeRolloverCampaign(db, classKey, nowMs);
  if (!row) {
    return { status: 404, body: { ok: false, error: "Class battlefield not found." } };
  }

  const action = String(payload.action || "").trim().toLowerCase();
  const actorTag = formatActorLabel(user);

  if (action === "grant_bonds") {
    const delta = Math.round(Number(payload.delta) || 0);
    if (!Number.isFinite(delta) || delta < -5000 || delta > 9999 || delta === 0) {
      return { status: 400, body: { ok: false, error: "Bond grant delta must be between -5000 and 9999." } };
    }
    const nextPool = Math.max(0, (Number(row.bond_pool) || 0) + delta);
    const detail = `${actorTag} ${delta > 0 ? "granted" : "adjusted"} ${delta > 0 ? `+${delta}` : delta} Bonds for ${classKey}`;
    await db.batch([
      db
        .prepare("UPDATE class_warfare SET bond_pool = ?, updated_at = CURRENT_TIMESTAMP WHERE class_name = ?")
        .bind(nextPool, classKey),
      db
        .prepare(
          `INSERT INTO class_warfare_logs (class_name, actor_login_id, actor_display_name, action_type, detail_text, bonds_delta, created_ms)
           VALUES (?, ?, ?, 'admin_bonds', ?, ?, ?)`
        )
        .bind(classKey, user.login_id, actorTag, detail, delta, nowMs)
    ]);
  } else if (action === "set_wave") {
    const wave = Math.max(1, Math.min(99, Math.round(Number(payload.waveNumber) || 1)));
    const detail = `${actorTag} set ${classKey} to Wave ${wave}`;
    await db.batch([
      db
        .prepare(
          "UPDATE class_warfare SET wave_number = ?, highest_wave = MAX(highest_wave, ?), updated_at = CURRENT_TIMESTAMP WHERE class_name = ?"
        )
        .bind(wave, wave, classKey),
      db
        .prepare(
          `INSERT INTO class_warfare_logs (class_name, actor_login_id, actor_display_name, action_type, detail_text, bonds_delta, created_ms)
           VALUES (?, ?, ?, 'admin_wave', ?, 0, ?)`
        )
        .bind(classKey, user.login_id, actorTag, detail, nowMs)
    ]);
  } else if (action === "clear_grid") {
    const detail = `${actorTag} cleared all towers and relics on ${classKey}`;
    await db.batch([
      db
        .prepare(
          "UPDATE class_warfare SET grid_json = '[]', relics_json = '[]', max_citadel_hp = 100, citadel_hp = 100, updated_at = CURRENT_TIMESTAMP WHERE class_name = ?"
        )
        .bind(classKey),
      db
        .prepare(
          `INSERT INTO class_warfare_logs (class_name, actor_login_id, actor_display_name, action_type, detail_text, bonds_delta, created_ms)
           VALUES (?, ?, ?, 'admin_clear', ?, 0, ?)`
        )
        .bind(classKey, user.login_id, actorTag, detail, nowMs)
    ]);
  } else if (action === "restore_citadel") {
    const relics = parseJsonArray(row.relics_json);
    const maxHp = computeEffectiveMaxCitadelHp(100, relics);
    await db
      .prepare("UPDATE class_warfare SET citadel_hp = ?, max_citadel_hp = ?, updated_at = CURRENT_TIMESTAMP WHERE class_name = ?")
      .bind(maxHp, maxHp, classKey)
      .run();
  } else if (action === "rollover_campaign") {
    await performCampaignArchiveAndReset(db, row, win, nowMs, {
      reason: "Teacher Concluded Campaign",
      actorLogin: user.login_id,
      actorName: actorTag
    });
  } else {
    return { status: 400, body: { ok: false, error: "Unsupported warfare admin action." } };
  }

  const fresh = await getClassWarfareState(db, user, classKey, nowMs);
  return { status: 200, body: { ...fresh, className: classKey } };
}
