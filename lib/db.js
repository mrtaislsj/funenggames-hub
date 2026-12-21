import {
  BACKGROUND_BY_ID,
  BACKGROUND_ITEMS,
  canUserAccessGame,
  CITY_PLOT_BY_ID,
  CITY_PLOTS,
  CLASS_PET_CONFIG,
  CLASS_PET_COSTUME_BY_ID,
  CLASS_PET_COSTUMES,
  CLASS_PET_CURRICULUM,
  CLASS_PET_DEFAULTS,
  CLASS_PET_HABITAT_BY_ID,
  CLASS_PET_HABITATS,
  CLASS_PET_ITEM_BY_ID,
  CLASS_PET_ITEMS,
  CLASS_PET_STAGES,
  DEFAULT_NOTE_STYLE,
  DEFAULT_WARDROBE,
  FISHING_CONFIG,
  FISHING_FISH,
  FISHING_FISH_BY_ID,
  FISHING_LOCATION_BY_ID,
  FISHING_LOCATIONS,
  FISHING_RARITIES,
  FISHING_RARITY_ORDER,
  FISHING_ROD_BY_ID,
  FISHING_RODS,
  FURNITURE_BY_ID,
  FURNITURE_ITEMS,
  GAMES_BY_FOLDER,
  GAMES_CATALOG,
  getHktIsoWeekKey,
  getPetStageForXp,
  getRivalClassKey,
  getStudentGender,
  HOUSE_BLUEPRINT_BY_ID,
  HOUSE_BLUEPRINTS,
  HOUSE_BUILD_DURATION_MS,
  HOUSE_SIZE_RANK,
  isXmasJumbleActive,
  MAX_PLOTS_PER_STUDENT,
  NOTE_STYLE_BY_ID,
  NOTE_STYLE_ITEMS,
  normalizeJumbleLetters,
  normalizePetClassKey,
  parseEquippedPokemonId,
  rollExclusiveFishForLocation,
  SAFARI_BIOMES,
  SAFARI_BY_BIOME,
  SAFARI_BY_DEX_ID,
  SAFARI_CONFIG,
  SAFARI_RARITIES,
  getWeeklySafariBiome,
  getNextSafariRotationMs,
  SHOP_BY_ID,
  SHOP_ITEMS,
  WARDROBE_BY_ID,
  WORDWALL_GAMES_BY_ID,
  WORDWALL_REWARD_TIERS,
  XMAS_JUMBLE_CONFIG,
  XMAS_JUMBLE_WORD_BY_ID,
  pickDailyQuestFolder,
  resolveWardrobeItemId
} from "./catalog.js";
import { depositClassBondsFromScore, depositExactClassBonds } from "./warfare.js";
import { rollStageSeedDrop } from "./greenhouse.js";
import { hashPassword } from "./session.js";

const HIDDEN_TEST_CLASS = "4D";
function isStaffViewer(user) {
  const role = String(user?.role || "").trim().toLowerCase();
  const cls = String(user?.class || "").trim().toLowerCase();
  return role === "admin" || role === "teacher" || cls === "staff";
}
function isHiddenClassName(cls) {
  return String(cls || "").trim().toUpperCase() === HIDDEN_TEST_CLASS;
}

export const COOLDOWN_SECONDS = 30;
export const MAX_DAILY_POINTS_PER_GAME = 120;
export const DAILY_CHECKIN_POINTS = 5;
export const DAILY_STREAK_MILESTONE_POINTS = 15;
export const ACCOUNT_LOCKOUT_MAX_ATTEMPTS = 10;
export const ACCOUNT_LOCKOUT_WINDOW_MS = 2 * 60 * 1000; // 2 minutes (120000ms)

export function getHkDateInfo(nowMs = Date.now()) {
  const hkMs = nowMs + 8 * 3600 * 1000;
  const todayHk = new Date(hkMs).toISOString().slice(0, 10);
  const yesterdayHk = new Date(hkMs - 86400 * 1000).toISOString().slice(0, 10);
  const hkMidnightUtcMs = Date.parse(`${todayHk}T00:00:00+08:00`);
  const hkDayStartUtc = new Date(hkMidnightUtcMs).toISOString().slice(0, 19).replace("T", " ");
  return { todayHk, yesterdayHk, hkDayStartUtc };
}

const _hubTablesReadyByDb = new WeakMap();

export async function ensureHubTables(db) {
  if (_hubTablesReadyByDb.get(db) === true) {
    return;
  }
  await _runEnsureHubTables(db);
  _hubTablesReadyByDb.set(db, true);
}

async function _runEnsureHubTables(db) {
  const check = await db
    .prepare(
      "SELECT COUNT(*) AS cnt FROM sqlite_master WHERE type = 'table' AND name IN ('score_logs', 'user_profiles', 'user_inventory', 'game_progress', 'game_settings', 'login_attempts', 'item_stock', 'city_plots', 'fishing_sessions', 'fishing_catches', 'class_pets', 'class_pet_logs', 'class_pet_unlocks', 'pet_weekly_care', 'pet_weekly_winners', 'class_feature_locks', 'safari_dex', 'safari_sessions')"
    )
    .first();

  if ((check?.cnt ?? 0) < 18) {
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
          equipped_hair TEXT NOT NULL DEFAULT 'hair_classic',
          equipped_head TEXT NOT NULL DEFAULT 'head_none',
          equipped_torso TEXT NOT NULL DEFAULT 'torso_tee_arcade',
          equipped_legs TEXT NOT NULL DEFAULT 'legs_uniform_shorts',
          equipped_shoes TEXT NOT NULL DEFAULT 'shoes_school_classic',
          equipped_waist TEXT NOT NULL DEFAULT 'waist_none',
          equipped_outfit TEXT NOT NULL DEFAULT 'outfit_uniform',
          equipped_gloves TEXT NOT NULL DEFAULT 'gloves_none',
          equipped_neck TEXT NOT NULL DEFAULT 'neck_none',
          equipped_eyewear TEXT NOT NULL DEFAULT 'eye_none',
          equipped_facewear TEXT NOT NULL DEFAULT 'face_none',
          equipped_rings TEXT NOT NULL DEFAULT 'ring_none',
          equipped_accessory TEXT NOT NULL DEFAULT 'cape_none',
          equipped_handheld TEXT NOT NULL DEFAULT 'hand_none',
          equipped_shoulder TEXT NOT NULL DEFAULT 'shoulder_none',
          equipped_aura TEXT NOT NULL DEFAULT 'aura_none',
          equipped_background TEXT NOT NULL DEFAULT 'bg_slsj_school',
          equipped_note_style TEXT NOT NULL DEFAULT 'pastel',
          session_version INTEGER NOT NULL DEFAULT 1,
          account_locked INTEGER NOT NULL DEFAULT 0,
          timeout_until_ms INTEGER NOT NULL DEFAULT 0,
          wardrobe_styles_json TEXT DEFAULT '{}',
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
      `),
      db.prepare(`
        CREATE TABLE IF NOT EXISTS login_attempts (
          key TEXT PRIMARY KEY,
          attempts INTEGER NOT NULL DEFAULT 0,
          first_attempt_ms INTEGER NOT NULL,
          locked_until_ms INTEGER NOT NULL DEFAULT 0,
          updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
        )
      `),
      db.prepare(`
        CREATE TABLE IF NOT EXISTS item_stock (
          item_id TEXT PRIMARY KEY,
          total_stock INTEGER NOT NULL,
          remaining INTEGER NOT NULL,
          updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
        )
      `),
      db.prepare(`
        CREATE TABLE IF NOT EXISTS city_plots (
          plot_id TEXT PRIMARY KEY,
          owner_login_id TEXT NOT NULL,
          purchased_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
          house_blueprint TEXT,
          build_started_ms INTEGER,
          build_complete_ms INTEGER,
          placed_items_json TEXT NOT NULL DEFAULT '[]',
          updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
        )
      `),
      db.prepare(`
        CREATE TABLE IF NOT EXISTS fishing_sessions (
          login_id TEXT PRIMARY KEY,
          session_id TEXT NOT NULL,
          location_id TEXT NOT NULL,
          rod_id TEXT NOT NULL,
          started_ms INTEGER NOT NULL,
          expires_ms INTEGER NOT NULL,
          pending_fish_id TEXT,
          pending_length_cm REAL,
          catches_count INTEGER NOT NULL DEFAULT 0,
          ended_early INTEGER NOT NULL DEFAULT 0,
          updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
        )
      `),
      db.prepare(`
        CREATE TABLE IF NOT EXISTS fishing_catches (
          login_id TEXT NOT NULL,
          fish_id TEXT NOT NULL,
          location_id TEXT NOT NULL,
          catch_count INTEGER NOT NULL DEFAULT 0,
          best_cm REAL NOT NULL DEFAULT 0,
          first_caught_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
          last_caught_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
          PRIMARY KEY (login_id, fish_id)
        )
      `),
      db.prepare(`
        CREATE TABLE IF NOT EXISTS class_pets (
          class_name TEXT PRIMARY KEY,
          pet_name TEXT NOT NULL,
          stage INTEGER NOT NULL DEFAULT 1,
          xp INTEGER NOT NULL DEFAULT 0,
          hunger REAL NOT NULL DEFAULT 80,
          thirst REAL NOT NULL DEFAULT 80,
          happiness REAL NOT NULL DEFAULT 80,
          energy REAL NOT NULL DEFAULT 80,
          cleanliness REAL NOT NULL DEFAULT 80,
          piggy_bank INTEGER NOT NULL DEFAULT 0,
          equipped_habitat TEXT NOT NULL DEFAULT 'box_fort',
          equipped_costume TEXT NOT NULL DEFAULT 'none',
          total_cares INTEGER NOT NULL DEFAULT 0,
          last_decay_ms INTEGER NOT NULL,
          updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
        )
      `),
      db.prepare(`
        CREATE TABLE IF NOT EXISTS class_pet_logs (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          class_name TEXT NOT NULL,
          actor_login_id TEXT NOT NULL,
          actor_display_name TEXT NOT NULL,
          actor_class_number INTEGER,
          item_id TEXT NOT NULL,
          item_name TEXT NOT NULL,
          coins_spent INTEGER NOT NULL DEFAULT 0,
          xp_gained INTEGER NOT NULL DEFAULT 0,
          created_ms INTEGER NOT NULL,
          created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
        )
      `),
      db.prepare(`
        CREATE TABLE IF NOT EXISTS class_pet_unlocks (
          class_name TEXT NOT NULL,
          item_id TEXT NOT NULL,
          unlocked_at INTEGER NOT NULL,
          PRIMARY KEY (class_name, item_id)
        )
      `),
      db.prepare(`
        CREATE TABLE IF NOT EXISTS pet_weekly_care (
          week_key TEXT NOT NULL,
          class_name TEXT NOT NULL,
          login_id TEXT NOT NULL,
          display_name TEXT NOT NULL,
          care_points INTEGER NOT NULL DEFAULT 0,
          awarded INTEGER NOT NULL DEFAULT 0,
          PRIMARY KEY (week_key, class_name, login_id)
        )
      `),
      db.prepare(`
        CREATE TABLE IF NOT EXISTS pet_weekly_winners (
          week_key TEXT NOT NULL,
          class_name TEXT NOT NULL,
          login_id TEXT NOT NULL,
          display_name TEXT NOT NULL,
          care_points INTEGER NOT NULL DEFAULT 0,
          bonus_coins INTEGER NOT NULL DEFAULT 20,
          crowned_at INTEGER NOT NULL,
          PRIMARY KEY (week_key, class_name)
        )
      `),
      db.prepare(`
        CREATE TABLE IF NOT EXISTS class_feature_locks (
          class_name TEXT NOT NULL,
          target_key TEXT NOT NULL,
          locked INTEGER NOT NULL DEFAULT 0,
          updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
          PRIMARY KEY (class_name, target_key)
        )
      `),
      db.prepare(`
        CREATE TABLE IF NOT EXISTS safari_dex (
          login_id TEXT NOT NULL,
          dex_id INTEGER NOT NULL,
          biome_id TEXT NOT NULL,
          is_shiny INTEGER NOT NULL DEFAULT 0,
          catch_count INTEGER NOT NULL DEFAULT 1,
          first_caught_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
          PRIMARY KEY (login_id, dex_id)
        )
      `),
      db.prepare(`
        CREATE TABLE IF NOT EXISTS safari_sessions (
          login_id TEXT PRIMARY KEY,
          session_id TEXT NOT NULL,
          balls_left INTEGER NOT NULL DEFAULT 30,
          steps_left INTEGER NOT NULL DEFAULT 500,
          active INTEGER NOT NULL DEFAULT 1,
          started_ms INTEGER NOT NULL,
          updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
        )
      `)
    ]);
  }

  // Ensure limited-stock items (Tier 5-7 Mega Shop, Furniture & Limited Backgrounds) are initialized in a single batch
  const limitedItems = [...BACKGROUND_ITEMS, ...SHOP_ITEMS, ...FURNITURE_ITEMS].filter(
    (item) => Number.isInteger(item.limitedStock) && item.limitedStock > 0
  );
  if (limitedItems.length > 0) {
    const stockCheck = await db.prepare("SELECT COUNT(*) AS cnt FROM item_stock").first();
    if ((stockCheck?.cnt ?? 0) < limitedItems.length) {
      await db.batch(
        limitedItems.map((item) =>
          db
            .prepare("INSERT OR IGNORE INTO item_stock (item_id, total_stock, remaining) VALUES (?, ?, ?)")
            .bind(item.id, item.limitedStock, item.limitedStock)
        )
      );
    }
  }

  // Safely migrate existing production user_profiles tables to add showroom, wardrobe, background & session_version columns
  const colsRes = await db.prepare("PRAGMA table_info(user_profiles)").all();
  const colNames = new Set((colsRes.results || []).map((c) => c.name));
  const extraCols = [
    ["equipped_vehicle", "TEXT"],
    ["equipped_pet", "TEXT"],
    ["equipped_gadget", "TEXT"],
    ["equipped_hair", "TEXT"],
    ["equipped_head", "TEXT"],
    ["equipped_torso", "TEXT"],
    ["equipped_legs", "TEXT"],
    ["equipped_shoes", "TEXT"],
    ["equipped_waist", "TEXT"],
    ["equipped_outfit", "TEXT"],
    ["equipped_gloves", "TEXT"],
    ["equipped_neck", "TEXT"],
    ["equipped_eyewear", "TEXT"],
    ["equipped_facewear", "TEXT"],
    ["equipped_rings", "TEXT"],
    ["equipped_accessory", "TEXT"],
    ["equipped_handheld", "TEXT"],
    ["equipped_shoulder", "TEXT"],
    ["equipped_aura", "TEXT"],
    ["equipped_background", "TEXT"],
    ["equipped_note_style", "TEXT NOT NULL DEFAULT 'pastel'"],
    ["session_version", "INTEGER NOT NULL DEFAULT 1"],
    ["account_locked", "INTEGER NOT NULL DEFAULT 0"],
    ["timeout_until_ms", "INTEGER NOT NULL DEFAULT 0"],
    ["last_seen_ms", "INTEGER NOT NULL DEFAULT 0"],
    ["wardrobe_styles_json", "TEXT DEFAULT '{}'"]
  ];
  for (const [col, typeDef] of extraCols) {
    if (!colNames.has(col)) {
      try {
        await db.prepare(`ALTER TABLE user_profiles ADD COLUMN ${col} ${typeDef}`).run();
      } catch {
        // Ignore concurrent migration race
      }
    }
  }

  // Safely migrate users table to add force_logout_ms for strict server-side revocation
  // and ensure dummy 4D test accounts (ts1, ts2) have PBKDF2-SHA256 hashed passwords
  try {
    const userColsRes = await db.prepare("PRAGMA table_info(users)").all();
    const userColNames = new Set((userColsRes.results || []).map((c) => c.name));
    if (!userColNames.has("force_logout_ms")) {
      await db.prepare("ALTER TABLE users ADD COLUMN force_logout_ms INTEGER NOT NULL DEFAULT 0").run();
    }
    const dummySpecs = {
      ts1: { className: "4D", classNumber: "1", dob: "2016-01-01" },
      ts2: { className: "4D", classNumber: "2", dob: "2016-01-02" }
    };
    const dummyRows = await db
      .prepare("SELECT login_id, password, class, class_number FROM users WHERE LOWER(login_id) IN ('ts1', 'ts2')")
      .all();
    for (const row of dummyRows.results || []) {
      const key = String(row.login_id || "").trim().toLowerCase();
      const spec = dummySpecs[key];
      if (!spec) continue;
      const storedPwd = String(row.password || "");
      const needsHash = !storedPwd.startsWith("pbkdf2_sha256$");
      const needsMeta =
        String(row.class || "").trim().toUpperCase() !== spec.className ||
        String(row.class_number ?? "").trim() !== spec.classNumber;
      if (needsHash || needsMeta) {
        const nextPwd = needsHash ? await hashPassword("qwerty111") : storedPwd;
        if (userColNames.has("dob")) {
          await db
            .prepare("UPDATE users SET password = ?, class = ?, class_number = ?, dob = ? WHERE LOWER(login_id) = ?")
            .bind(nextPwd, spec.className, spec.classNumber, spec.dob, key)
            .run();
        } else {
          await db
            .prepare("UPDATE users SET password = ?, class = ?, class_number = ? WHERE LOWER(login_id) = ?")
            .bind(nextPwd, spec.className, spec.classNumber, key)
            .run();
        }
      }
    }
  } catch {
    // Ignore concurrent migration race
  }

  // Safely migrate existing production class_pets tables to add Sanctuary columns
  const petColsRes = await db.prepare("PRAGMA table_info(class_pets)").all();
  const petColNames = new Set((petColsRes.results || []).map((c) => c.name));
  const extraPetCols = [
    ["stage", "INTEGER NOT NULL DEFAULT 1"],
    ["energy", "REAL NOT NULL DEFAULT 80"],
    ["piggy_bank", "INTEGER NOT NULL DEFAULT 0"],
    ["equipped_habitat", "TEXT NOT NULL DEFAULT 'box_fort'"],
    ["equipped_costume", "TEXT NOT NULL DEFAULT 'none'"]
  ];
  for (const [col, typeDef] of extraPetCols) {
    if (!petColNames.has(col)) {
      try {
        await db.prepare(`ALTER TABLE class_pets ADD COLUMN ${col} ${typeDef}`).run();
      } catch {
        // Ignore concurrent migration race
      }
    }
  }

  // Add case-insensitive expression indexes on LOWER(login_id) so D1 never full-scans tables
  try {
    await db.batch([
      db.prepare("CREATE INDEX IF NOT EXISTS idx_users_lower_login ON users(LOWER(login_id))"),
      db.prepare("CREATE INDEX IF NOT EXISTS idx_profiles_lower_login ON user_profiles(LOWER(login_id))"),
      db.prepare("CREATE INDEX IF NOT EXISTS idx_scores_lower_login ON score_logs(LOWER(login_id))"),
      db.prepare("CREATE INDEX IF NOT EXISTS idx_inventory_lower_login ON user_inventory(LOWER(login_id))"),
      db.prepare("CREATE INDEX IF NOT EXISTS idx_progress_lower_login ON game_progress(LOWER(login_id))"),
      db.prepare("CREATE INDEX IF NOT EXISTS idx_fishing_lower_login ON fishing_catches(LOWER(login_id))"),
      db.prepare("CREATE INDEX IF NOT EXISTS idx_plots_lower_owner ON city_plots(LOWER(owner_login_id))")
    ]);
  } catch {
    // Ignore if index already exists or concurrent isolate created it
  }
}

export async function getLimitedStockMap(db) {
  await ensureHubTables(db);
  const { results } = await db.prepare("SELECT item_id, total_stock, remaining FROM item_stock").all();
  const map = {};
  for (const row of results || []) {
    const remaining = Math.max(0, Number(row.remaining ?? 0));
    const total = Math.max(0, Number(row.total_stock ?? 0));
    map[row.item_id] = { total, remaining, soldOut: remaining <= 0 };
  }
  return map;
}

export async function getUserProfile(db, loginId) {
  await db.prepare("INSERT OR IGNORE INTO user_profiles (login_id) VALUES (?)").bind(loginId).run();
  const profile = await db
    .prepare(
      `SELECT login_id, streak_days, last_login_date,
              equipped_avatar, equipped_frame, equipped_title,
              equipped_vehicle, equipped_pet, equipped_gadget,
              equipped_hair, equipped_head, equipped_torso, equipped_legs, equipped_shoes, equipped_waist,
              equipped_outfit, equipped_gloves, equipped_neck, equipped_eyewear, equipped_facewear, equipped_rings,
              equipped_accessory, equipped_handheld, equipped_shoulder, equipped_aura,
              equipped_background, equipped_note_style,
              wardrobe_styles_json
       FROM user_profiles WHERE LOWER(login_id) = LOWER(?)`
    )
    .bind(loginId)
    .first();
  let wardrobeStyles = {};
  try {
    const parsed = JSON.parse(profile?.wardrobe_styles_json || "{}");
    if (parsed && typeof parsed === "object") wardrobeStyles = parsed;
  } catch {
    wardrobeStyles = {};
  }
  return {
    login_id: loginId,
    streak_days: profile?.streak_days ?? 0,
    last_login_date: profile?.last_login_date ?? null,
    equipped_avatar: profile?.equipped_avatar || "rookie",
    equipped_frame: profile?.equipped_frame || "none",
    equipped_title: profile?.equipped_title || "title_none",
    equipped_vehicle: profile?.equipped_vehicle || null,
    equipped_pet: profile?.equipped_pet || null,
    equipped_gadget: profile?.equipped_gadget || null,
    equipped_hair: resolveWardrobeItemId(profile?.equipped_hair) || DEFAULT_WARDROBE.hair,
    equipped_head: resolveWardrobeItemId(profile?.equipped_head) || DEFAULT_WARDROBE.head,
    equipped_torso: resolveWardrobeItemId(profile?.equipped_torso) || DEFAULT_WARDROBE.torso,
    equipped_legs: resolveWardrobeItemId(profile?.equipped_legs) || DEFAULT_WARDROBE.legs,
    equipped_shoes: resolveWardrobeItemId(profile?.equipped_shoes) || DEFAULT_WARDROBE.shoes,
    equipped_waist: resolveWardrobeItemId(profile?.equipped_waist) || DEFAULT_WARDROBE.waist,
    equipped_outfit: resolveWardrobeItemId(profile?.equipped_outfit) || DEFAULT_WARDROBE.full_outfit,
    equipped_gloves: resolveWardrobeItemId(profile?.equipped_gloves) || DEFAULT_WARDROBE.gloves,
    equipped_neck: resolveWardrobeItemId(profile?.equipped_neck) || DEFAULT_WARDROBE.neck,
    equipped_eyewear: resolveWardrobeItemId(profile?.equipped_eyewear) || DEFAULT_WARDROBE.eyewear,
    equipped_facewear: resolveWardrobeItemId(profile?.equipped_facewear) || DEFAULT_WARDROBE.facewear,
    equipped_rings: resolveWardrobeItemId(profile?.equipped_rings) || DEFAULT_WARDROBE.rings,
    equipped_accessory: resolveWardrobeItemId(profile?.equipped_accessory) || DEFAULT_WARDROBE.cape,
    equipped_handheld: resolveWardrobeItemId(profile?.equipped_handheld) || DEFAULT_WARDROBE.handheld,
    equipped_shoulder: resolveWardrobeItemId(profile?.equipped_shoulder) || DEFAULT_WARDROBE.shoulder,
    equipped_aura: resolveWardrobeItemId(profile?.equipped_aura) || DEFAULT_WARDROBE.aura,
    equipped_background: profile?.equipped_background || DEFAULT_WARDROBE.background,
    equipped_note_style: profile?.equipped_note_style || DEFAULT_NOTE_STYLE,
    wardrobe_styles: wardrobeStyles
  };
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

const _classLocksCache = { map: null, expiresAt: 0 };
const CLASS_LOCKS_TTL_MS = 10000;
const VALID_LOCK_CLASSES = ["3A", "3B", "3C", "3D", "4A", "4B", "4C", "4D"];
const VALID_FEATURE_KEYS = new Set([
  "feature:games",
  "feature:padlet",
  "feature:safari",
  "feature:fishing",
  "feature:pet",
  "feature:poh",
  "feature:city",
  "feature:defend",
  "feature:greenhouse",
  "feature:playground",
  "feature:snowman"
]);

export function invalidateClassLocksCache() {
  _classLocksCache.map = null;
  _classLocksCache.expiresAt = 0;
}

export async function getAllClassLocks(db, { bypassCache = false } = {}) {
  await ensureHubTables(db);
  const now = Date.now();
  if (!bypassCache && _classLocksCache.map && _classLocksCache.expiresAt > now) {
    return _classLocksCache.map;
  }
  const { results } = await db
    .prepare("SELECT class_name, target_key, locked FROM class_feature_locks WHERE locked = 1")
    .all();
  const map = {};
  for (const row of results || []) {
    const cls = String(row.class_name || "").trim().toUpperCase();
    const key = String(row.target_key || "").trim();
    if (!cls || !key) continue;
    if (!map[cls]) map[cls] = {};
    map[cls][key] = true;
  }
  _classLocksCache.map = map;
  _classLocksCache.expiresAt = now + CLASS_LOCKS_TTL_MS;
  return map;
}

export async function getClassLocksForUser(db, user) {
  const role = String(user?.role || "").toLowerCase();
  const empty = {
    features: { games: false, padlet: false, safari: false, fishing: false, pet: false, poh: false, city: false, defend: false, greenhouse: false, playground: false, snowman: false },
    lockedGames: []
  };
  if (role === "admin" || role === "teacher") {
    return empty;
  }
  const cls = String(user?.class || "").trim().toUpperCase();
  if (!cls) return empty;
  const all = await getAllClassLocks(db);
  const clsMap = all[cls] || {};
  const lockedGames = [];
  for (const [k, v] of Object.entries(clsMap)) {
    if (v && k.startsWith("game:")) {
      lockedGames.push(k.slice(5));
    }
  }
  return {
    features: {
      games: Boolean(clsMap["feature:games"]),
      padlet: Boolean(clsMap["feature:padlet"]),
      safari: Boolean(clsMap["feature:safari"]),
      fishing: Boolean(clsMap["feature:fishing"]),
      pet: Boolean(clsMap["feature:pet"]),
      poh: Boolean(clsMap["feature:poh"]),
      city: Boolean(clsMap["feature:city"]),
      defend: Boolean(clsMap["feature:defend"]),
      greenhouse: Boolean(clsMap["feature:greenhouse"]),
      playground: Boolean(clsMap["feature:playground"]),
      snowman: Boolean(clsMap["feature:snowman"])
    },
    lockedGames
  };
}

export async function isFeatureLockedForUser(db, user, featureId) {
  const locks = await getClassLocksForUser(db, user);
  return Boolean(locks.features[featureId]);
}

export async function setClassFeatureLock(db, { className, targetKey, locked } = {}) {
  await ensureHubTables(db);
  if (typeof locked !== "boolean") {
    return { status: 400, body: { ok: false, error: "Boolean 'locked' field is required." } };
  }
  const key = String(targetKey || "").trim();
  const isValidFeature = VALID_FEATURE_KEYS.has(key);
  const isValidGame = key.startsWith("game:") && Boolean(GAMES_BY_FOLDER[key.slice(5)]);
  if (!isValidFeature && !isValidGame) {
    return { status: 400, body: { ok: false, error: "Invalid lock target." } };
  }

  const rawClass = String(className || "").trim().toUpperCase();
  const classesToUpdate = rawClass === "ALL" ? VALID_LOCK_CLASSES : VALID_LOCK_CLASSES.includes(rawClass) ? [rawClass] : [];
  if (classesToUpdate.length === 0) {
    return { status: 400, body: { ok: false, error: "Invalid class name." } };
  }

  const val = locked ? 1 : 0;
  await db.batch(
    classesToUpdate.map((cls) =>
      db
        .prepare(
          `INSERT INTO class_feature_locks (class_name, target_key, locked, updated_at)
           VALUES (?, ?, ?, CURRENT_TIMESTAMP)
           ON CONFLICT(class_name, target_key) DO UPDATE SET
             locked = excluded.locked,
             updated_at = CURRENT_TIMESTAMP`
        )
        .bind(cls, key, val)
    )
  );
  invalidateClassLocksCache();
  const classLocks = await getAllClassLocks(db, { bypassCache: true });
  return {
    status: 200,
    body: { ok: true, className: rawClass, targetKey: key, locked, classLocks }
  };
}

export async function isGameLockedForUser(db, gameFolder, userRole, userClass = "") {
  const role = (userRole || "").toLowerCase();
  if (role === "admin" || role === "teacher") {
    return false;
  }
  const row = await db.prepare("SELECT locked FROM game_settings WHERE game = ?").bind(gameFolder).first();
  if (row && row.locked) return true;
  if (userClass) {
    const cls = String(userClass).trim().toUpperCase();
    const all = await getAllClassLocks(db);
    const clsMap = all[cls] || {};
    if (clsMap["feature:games"] || clsMap[`game:${gameFolder}`]) return true;
  }
  return false;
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
  const { todayHk, hkDayStartUtc } = getHkDateInfo(nowMs);
  const { profile, streakAwardedToday, points } = await recordDailyCheckIn(db, user, nowMs);
  const [{ map: settingsMap, lockedSet }, progressRes, wordwallTodayRes, ownedIds, limitedStock, fishDisplay, safariDex, classLocks] = await Promise.all([
    getGameSettingsMap(db),
    db
      .prepare("SELECT game, best_score, play_count, completed_count FROM game_progress WHERE LOWER(login_id) = LOWER(?)")
      .bind(user.login_id)
      .all(),
    db
      .prepare(
        "SELECT DISTINCT game FROM score_logs WHERE LOWER(login_id) = LOWER(?) AND game IN ('wordwall_3a_uc', 'wordwall_3a_months', 'wordwall_3a_unit5') AND created_at >= ?"
      )
      .bind(user.login_id, hkDayStartUtc)
      .all(),
    getUserOwnedIds(db, user.login_id),
    getLimitedStockMap(db),
    getStudentFishDisplay(db, user.login_id),
    getStudentSafariDex(db, user.login_id),
    getClassLocksForUser(db, user)
  ]);

  const classLockedGameSet = new Set(classLocks.lockedGames || []);
  const allGamesLockedForClass = Boolean(classLocks.features?.games);
  const effectiveLockedSet = new Set(lockedSet);
  for (const f of classLockedGameSet) effectiveLockedSet.add(f);

  const pinnedSet = new Set();
  for (const [folder, cfg] of settingsMap.entries()) {
    if (cfg?.pinned) pinnedSet.add(folder);
  }
  const completedFoldersSet = new Set();
  const progressMap = new Map();
  for (const row of progressRes.results || []) {
    progressMap.set(row.game, row);
    if (Number(row.completed_count || 0) > 0) {
      completedFoldersSet.add(row.game);
    }
  }
  const wordwallClaimedTodaySet = new Set((wordwallTodayRes?.results || []).map((r) => r.game));

  const dailyQuestFolder = pickDailyQuestFolder(todayHk, effectiveLockedSet, user, {
    pinnedFoldersSet: pinnedSet,
    completedFoldersSet
  });
  const games = GAMES_CATALOG.map((g) => {
    const settings = settingsMap.get(g.folder) || { pinned: false, locked: false };
    const prog = progressMap.get(g.folder);
    const isLockedForClass = allGamesLockedForClass || classLockedGameSet.has(g.folder);
    return {
      ...g,
      pinned: settings.pinned,
      locked: Boolean(settings.locked || isLockedForClass),
      accessible: canUserAccessGame(user, g),
      isDailyQuest: g.folder === dailyQuestFolder,
      wordwallClaimedToday: Boolean(g.isWordwall && wordwallClaimedTodaySet.has(g.folder)),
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
      equipped_hair: profile.equipped_hair || DEFAULT_WARDROBE.hair,
      equipped_head: profile.equipped_head || DEFAULT_WARDROBE.head,
      equipped_torso: profile.equipped_torso || DEFAULT_WARDROBE.torso,
      equipped_legs: profile.equipped_legs || DEFAULT_WARDROBE.legs,
      equipped_shoes: profile.equipped_shoes || DEFAULT_WARDROBE.shoes,
      equipped_waist: profile.equipped_waist || DEFAULT_WARDROBE.waist,
      equipped_outfit: profile.equipped_outfit || DEFAULT_WARDROBE.full_outfit,
      equipped_gloves: profile.equipped_gloves || DEFAULT_WARDROBE.gloves,
      equipped_neck: profile.equipped_neck || DEFAULT_WARDROBE.neck,
      equipped_eyewear: profile.equipped_eyewear || DEFAULT_WARDROBE.eyewear,
      equipped_facewear: profile.equipped_facewear || DEFAULT_WARDROBE.facewear,
      equipped_rings: profile.equipped_rings || DEFAULT_WARDROBE.rings,
      equipped_accessory: profile.equipped_accessory || DEFAULT_WARDROBE.cape,
      equipped_handheld: profile.equipped_handheld || DEFAULT_WARDROBE.handheld,
      equipped_shoulder: profile.equipped_shoulder || DEFAULT_WARDROBE.shoulder,
      equipped_aura: profile.equipped_aura || DEFAULT_WARDROBE.aura,
      equipped_background: profile.equipped_background || DEFAULT_WARDROBE.background,
      equipped_note_style: profile.equipped_note_style || DEFAULT_NOTE_STYLE,
      wardrobe_styles: profile.wardrobe_styles || {},
      hasEmperorCrown: ownedIds.includes("emperor_crown")
    },
    streakAwardedToday,
    todayHk,
    dailyQuestFolder,
    games,
    ownedIds,
    limitedStock,
    fishDisplay,
    safariDex,
    classLocks
  };
}

export async function awardGamePoints(db, user, payload, nowMs = Date.now()) {
  await ensureHubTables(db);
  const { game, points, score, runId, kind } = payload;
  const accuracy = payload.accuracy === undefined || payload.accuracy === null ? null : Number(payload.accuracy);

  const gameDef = GAMES_BY_FOLDER[game];
  if (!gameDef) {
    return { status: 400, body: { ok: false, error: "Unknown game." } };
  }
  if (!canUserAccessGame(user, gameDef)) {
    return { status: 403, body: { ok: false, error: "Class 3A can only play 3A games." } };
  }

  const { map: settingsMap, lockedSet } = await getGameSettingsMap(db);
  const isAdmin = ["admin", "teacher"].includes((user.role || "").toLowerCase());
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

  // Capture pre-completion mastery & class locks before incrementing game_progress so Daily Neon Quest 2x payout matches Hub bootstrap
  const [preProgRes, classLocksForDq] = await Promise.all([
    kind !== "practice"
      ? db
          .prepare("SELECT game FROM game_progress WHERE LOWER(login_id) = LOWER(?) AND completed_count > 0")
          .bind(user.login_id)
          .all()
      : Promise.resolve({ results: [] }),
    kind !== "practice" ? getClassLocksForUser(db, user) : Promise.resolve({ lockedGames: [] })
  ]);
  const preCompletedSet = new Set((preProgRes?.results || []).map((r) => r.game));
  const effectiveLockedForDq = new Set(lockedSet);
  for (const f of classLocksForDq?.lockedGames || []) effectiveLockedForDq.add(f);
  const pinnedForDq = new Set();
  for (const [folder, cfg] of settingsMap.entries()) {
    if (cfg?.pinned) pinnedForDq.add(folder);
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

  if (!isStaffViewer(user) && lastSubmission?.created_at) {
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

  const dailyQuestFolder = pickDailyQuestFolder(todayHk, effectiveLockedForDq, user, {
    pinnedFoldersSet: pinnedForDq,
    completedFoldersSet: preCompletedSet
  });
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
  // Skyline Greenhouse: variable, non-guaranteed seed drop for full, honest stage completions (>= 50% accuracy)
  let seedDrop = null;
  const dropEligible =
    kind !== "practice" &&
    awarded > 0 &&
    (Number.isFinite(accuracy) ? accuracy >= 50 : true);
  if (dropEligible) {
    seedDrop = await rollStageSeedDrop(db, user, {
      game,
      runId,
      accuracy: Number.isFinite(accuracy) ? accuracy : null,
      isPick: dailyQuestBonus || Boolean(settingsMap.get(game)?.pinned),
      todayHk
    }, { nowMs });
  }
  let bondInfo = null;
  if (awarded > 0) {
    try {
      bondInfo = await depositClassBondsFromScore(
        db,
        user,
        { game, score, pointsAwarded: awarded, kind },
        nowMs
      );
    } catch {
      bondInfo = null;
    }
  }
  return {
    status: 200,
    body: {
      ok: true,
      duplicate: false,
      dailyQuestBonus,
      pointsAwarded: awarded,
      points: updatedPoints,
      seed_drop: seedDrop,
      ...(bondInfo
        ? {
            bondsAwarded: bondInfo.bondsAwarded,
            bondClass: bondInfo.bondClass,
            classBondPool: bondInfo.classBondPool,
            bondsContributed: bondInfo.bondsContributed,
            finalStandBonus: bondInfo.finalStandBonus
          }
        : {})
    }
  };
}

export async function claimWordwallReward(db, user, payload = {}, nowMs = Date.now()) {
  await ensureHubTables(db);

  const gameId = typeof payload.gameId === "string" ? payload.gameId.trim() : "";
  const gameDef = WORDWALL_GAMES_BY_ID[gameId];
  if (!gameDef) {
    return { status: 400, body: { ok: false, error: "Invalid Wordwall game ID." } };
  }
  if (!canUserAccessGame(user, gameDef)) {
    return { status: 403, body: { ok: false, error: "You do not have access to this Wordwall stage." } };
  }

  const locked = await isGameLockedForUser(db, gameId, user.role, user.class);
  if (locked) {
    return { status: 403, body: { ok: false, error: "This Wordwall game is currently locked by your teacher." } };
  }

  const tierKey = typeof payload.tier === "string" ? payload.tier.trim().toLowerCase() : "";
  const tierDef = WORDWALL_REWARD_TIERS[tierKey];
  if (!tierDef) {
    return { status: 400, body: { ok: false, error: "Invalid performance tier. Use bronze, silver, or gold." } };
  }

  const activeSeconds = Number(payload.activeSeconds);
  if (!Number.isFinite(activeSeconds) || activeSeconds < 0) {
    return { status: 400, body: { ok: false, error: "Invalid active_seconds value." } };
  }
  if (activeSeconds < tierDef.minSeconds) {
    return {
      status: 400,
      body: {
        ok: false,
        error: `Requires at least ${tierDef.minSeconds}s of active play to claim ${tierDef.label} rewards.`
      }
    };
  }

  // Strictly server-clamped Coin & Bond payouts (10 / 15 / 25)
  const rewardCoins = tierDef.coins;
  const rewardBonds = tierDef.bonds;
  const { todayHk, hkDayStartUtc } = getHkDateInfo(nowMs);

  const existingToday = await db
    .prepare(
      "SELECT id FROM score_logs WHERE LOWER(login_id) = LOWER(?) AND game = ? AND created_at >= ? LIMIT 1"
    )
    .bind(user.login_id, gameId, hkDayStartUtc)
    .first();

  if (existingToday) {
    return {
      status: 200,
      body: {
        ok: true,
        alreadyClaimed: true,
        gameId,
        tier: tierDef.id,
        pointsAwarded: 0,
        bondsAwarded: 0,
        points: user.points ?? 0,
        message: "Practice complete! Daily reward already claimed today."
      }
    };
  }

  // Atomic daily cap guard using UNIQUE(login_id, run_id)
  const dailyRunId = `wordwall-${gameId}-${todayHk}`;
  const insertResult = await db
    .prepare("INSERT OR IGNORE INTO score_logs (login_id, game, score, points_awarded, run_id) VALUES (?, ?, ?, ?, ?)")
    .bind(user.login_id, gameId, rewardCoins, rewardCoins, dailyRunId)
    .run();

  if (!insertResult.meta || insertResult.meta.changes === 0) {
    return {
      status: 200,
      body: {
        ok: true,
        alreadyClaimed: true,
        gameId,
        tier: tierDef.id,
        pointsAwarded: 0,
        bondsAwarded: 0,
        points: user.points ?? 0,
        message: "Practice complete! Daily reward already claimed today."
      }
    };
  }

  const [, , updatedUserResult, progressRowResult] = await db.batch([
    db
      .prepare("UPDATE users SET points = COALESCE(points, 0) + ? WHERE LOWER(login_id) = LOWER(?)")
      .bind(rewardCoins, user.login_id),
    db
      .prepare(
        `INSERT INTO game_progress (login_id, game, best_score, play_count, completed_count, last_played_at)
         VALUES (?, ?, ?, 1, 1, CURRENT_TIMESTAMP)
         ON CONFLICT(login_id, game) DO UPDATE SET
           best_score = MAX(game_progress.best_score, excluded.best_score),
           play_count = game_progress.play_count + 1,
           completed_count = game_progress.completed_count + 1,
           last_played_at = CURRENT_TIMESTAMP`
      )
      .bind(user.login_id, gameId, rewardCoins),
    db.prepare("SELECT points FROM users WHERE LOWER(login_id) = LOWER(?)").bind(user.login_id),
    db
      .prepare("SELECT best_score, play_count, completed_count FROM game_progress WHERE LOWER(login_id) = LOWER(?) AND game = ?")
      .bind(user.login_id, gameId)
  ]);

  const updatedPoints = updatedUserResult?.results?.[0]?.points ?? (user.points ?? 0) + rewardCoins;
  const progRow = progressRowResult?.results?.[0] || null;

  let bondInfo = null;
  try {
    bondInfo = await depositExactClassBonds(
      db,
      user,
      { game: gameId, bondsAwarded: rewardBonds, label: `${gameDef.title} (${tierDef.label})` },
      nowMs
    );
  } catch {
    bondInfo = null;
  }

  const creditedBonds = bondInfo?.bondsAwarded ?? 0;
  return {
    status: 200,
    body: {
      ok: true,
      alreadyClaimed: false,
      gameId,
      tier: tierDef.id,
      tierLabel: tierDef.label,
      pointsAwarded: rewardCoins,
      coinsAwarded: rewardCoins,
      bondsAwarded: creditedBonds,
      points: updatedPoints,
      bestScore: progRow?.best_score ?? rewardCoins,
      plays: progRow?.play_count ?? 1,
      message:
        creditedBonds > 0
          ? `${tierDef.label} reward claimed! +${rewardCoins} Coins and +${creditedBonds} DEFEND! Bonds.`
          : `${tierDef.label} reward claimed! +${rewardCoins} Coins.`,
      ...(bondInfo
        ? {
            bondClass: bondInfo.bondClass,
            classBondPool: bondInfo.classBondPool,
            bondsContributed: bondInfo.bondsContributed
          }
        : {})
    }
  };
}

const SLOT_COLUMN_MAP = {
  vehicle: "equipped_vehicle",
  pet: "equipped_pet",
  gadget: "equipped_gadget",
  hair: "equipped_hair",
  head: "equipped_head",
  torso: "equipped_torso",
  legs: "equipped_legs",
  shoes: "equipped_shoes",
  waist: "equipped_waist",
  full_outfit: "equipped_outfit",
  outfit: "equipped_outfit",
  gloves: "equipped_gloves",
  neck: "equipped_neck",
  eyewear: "equipped_eyewear",
  facewear: "equipped_facewear",
  rings: "equipped_rings",
  cape: "equipped_accessory",
  accessory: "equipped_accessory",
  handheld: "equipped_handheld",
  shoulder: "equipped_shoulder",
  aura: "equipped_aura",
  background: "equipped_background",
  note_style: "equipped_note_style"
};

function formatEquippedResponse(profile, ownedIds) {
  return {
    equipped_vehicle: profile.equipped_vehicle || null,
    equipped_pet: profile.equipped_pet || null,
    equipped_gadget: profile.equipped_gadget || null,
    equipped_hair: profile.equipped_hair || DEFAULT_WARDROBE.hair,
    equipped_head: profile.equipped_head || DEFAULT_WARDROBE.head,
    equipped_torso: profile.equipped_torso || DEFAULT_WARDROBE.torso,
    equipped_legs: profile.equipped_legs || DEFAULT_WARDROBE.legs,
    equipped_shoes: profile.equipped_shoes || DEFAULT_WARDROBE.shoes,
    equipped_waist: profile.equipped_waist || DEFAULT_WARDROBE.waist,
    equipped_outfit: profile.equipped_outfit || DEFAULT_WARDROBE.full_outfit,
    equipped_gloves: profile.equipped_gloves || DEFAULT_WARDROBE.gloves,
    equipped_neck: profile.equipped_neck || DEFAULT_WARDROBE.neck,
    equipped_eyewear: profile.equipped_eyewear || DEFAULT_WARDROBE.eyewear,
    equipped_facewear: profile.equipped_facewear || DEFAULT_WARDROBE.facewear,
    equipped_rings: profile.equipped_rings || DEFAULT_WARDROBE.rings,
    equipped_accessory: profile.equipped_accessory || DEFAULT_WARDROBE.cape,
    equipped_handheld: profile.equipped_handheld || DEFAULT_WARDROBE.handheld,
    equipped_shoulder: profile.equipped_shoulder || DEFAULT_WARDROBE.shoulder,
    equipped_aura: profile.equipped_aura || DEFAULT_WARDROBE.aura,
    equipped_background: profile.equipped_background || DEFAULT_WARDROBE.background,
    equipped_note_style: profile.equipped_note_style || DEFAULT_NOTE_STYLE,
    hasEmperorCrown: ownedIds.includes("emperor_crown")
  };
}

export async function buyShopItem(db, user, itemId) {
  await ensureHubTables(db);
  const item =
    SHOP_BY_ID[itemId] ||
    WARDROBE_BY_ID[itemId] ||
    BACKGROUND_BY_ID[itemId] ||
    FURNITURE_BY_ID[itemId] ||
    FISHING_ROD_BY_ID[itemId] ||
    NOTE_STYLE_BY_ID[itemId];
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

  const isLimited = Number.isInteger(item.limitedStock) && item.limitedStock > 0;
  if (isLimited) {
    // Atomically reserve 1 piece of limited stock (15 max for Christmas background!)
    const reserve = await db
      .prepare("UPDATE item_stock SET remaining = remaining - 1, updated_at = CURRENT_TIMESTAMP WHERE item_id = ? AND remaining > 0")
      .bind(itemId)
      .run();
    if (!reserve.meta || reserve.meta.changes === 0) {
      const limitedStock = await getLimitedStockMap(db);
      return {
        status: 410,
        body: {
          ok: false,
          soldOut: true,
          limitedStock,
          error: `Sold out! All ${item.limitedStock} limited pieces of "${item.name}" are gone forever.`
        }
      };
    }
  }

  const deduct = await db
    .prepare("UPDATE users SET points = COALESCE(points, 0) - ? WHERE LOWER(login_id) = LOWER(?) AND COALESCE(points, 0) >= ?")
    .bind(item.price, user.login_id, item.price)
    .run();

  if (!deduct.meta || deduct.meta.changes === 0) {
    if (isLimited) {
      await db
        .prepare("UPDATE item_stock SET remaining = MIN(total_stock, remaining + 1), updated_at = CURRENT_TIMESTAMP WHERE item_id = ?")
        .bind(itemId)
        .run();
    }
    return { status: 400, body: { ok: false, error: "Not enough coins yet!" } };
  }

  const invInsert = await db
    .prepare("INSERT OR IGNORE INTO user_inventory (login_id, item_id) VALUES (?, ?)")
    .bind(user.login_id, itemId)
    .run();

  if (!invInsert.meta || invInsert.meta.changes === 0) {
    // Roll back on concurrent duplicate buy race
    await db
      .prepare("UPDATE users SET points = COALESCE(points, 0) + ? WHERE LOWER(login_id) = LOWER(?)")
      .bind(item.price, user.login_id)
      .run();
    if (isLimited) {
      await db
        .prepare("UPDATE item_stock SET remaining = MIN(total_stock, remaining + 1), updated_at = CURRENT_TIMESTAMP WHERE item_id = ?")
        .bind(itemId)
        .run();
    }
    return { status: 409, body: { ok: false, error: "You already own this item!" } };
  }

  await getUserProfile(db, user.login_id);
  const col = SLOT_COLUMN_MAP[item.slot];
  if (col) {
    const autoCustom = item.slot === "torso" || item.slot === "legs" || item.slot === "shoes";
    await db
      .prepare(
        `UPDATE user_profiles SET ${col} = ?${autoCustom ? ", equipped_outfit = 'outfit_custom'" : ""}, updated_at = CURRENT_TIMESTAMP WHERE LOWER(login_id) = LOWER(?)`
      )
      .bind(item.id, user.login_id)
      .run();
  }

  const [updatedUser, ownedIds, profile, limitedStock] = await Promise.all([
    db.prepare("SELECT points FROM users WHERE LOWER(login_id) = LOWER(?)").bind(user.login_id).first(),
    getUserOwnedIds(db, user.login_id),
    getUserProfile(db, user.login_id),
    getLimitedStockMap(db)
  ]);

  return {
    status: 200,
    body: {
      ok: true,
      purchased: item,
      points: updatedUser?.points ?? 0,
      ownedIds,
      limitedStock,
      equipped: formatEquippedResponse(profile, ownedIds)
    }
  };
}

export async function equipShopItem(db, user, { itemId, slot }) {
  await ensureHubTables(db);
  await getUserProfile(db, user.login_id);

  // Allow unequipping/resetting a slot by passing { slot, itemId: null }
  if (!itemId && slot && SLOT_COLUMN_MAP[slot]) {
    const col = SLOT_COLUMN_MAP[slot];
    const resetVal = slot === "note_style" ? DEFAULT_NOTE_STYLE : DEFAULT_WARDROBE[slot] || null;
    await db
      .prepare(`UPDATE user_profiles SET ${col} = ?, updated_at = CURRENT_TIMESTAMP WHERE LOWER(login_id) = LOWER(?)`)
      .bind(resetVal, user.login_id)
      .run();
    const [profile, ownedIds] = await Promise.all([
      getUserProfile(db, user.login_id),
      getUserOwnedIds(db, user.login_id)
    ]);
    return {
      status: 200,
      body: {
        ok: true,
        equipped: formatEquippedResponse(profile, ownedIds)
      }
    };
  }

  // Safari Zone caught Pokemon profile-picture pet equip (pokemon_${dexId} or pokemon_shiny_${dexId})
  if (typeof itemId === "string" && itemId.startsWith("pokemon_")) {
    const parsed = parseEquippedPokemonId(itemId);
    if (!parsed) {
      return { status: 400, body: { ok: false, error: "Invalid Safari Pokemon selection." } };
    }
    const dexRow = await db
      .prepare("SELECT dex_id, is_shiny, catch_count FROM safari_dex WHERE login_id = ? AND dex_id = ?")
      .bind(user.login_id, parsed.dexId)
      .first();
    if (!dexRow) {
      return {
        status: 403,
        body: { ok: false, error: `Catch ${parsed.species.name} in the Safari Zone before putting it on your Profile Picture!` }
      };
    }
    if (parsed.isShiny && Number(dexRow.is_shiny) !== 1) {
      return {
        status: 403,
        body: { ok: false, error: `Catch Shiny ${parsed.species.name} in the Safari Zone first!` }
      };
    }
    await db
      .prepare("UPDATE user_profiles SET equipped_pet = ?, updated_at = CURRENT_TIMESTAMP WHERE LOWER(login_id) = LOWER(?)")
      .bind(parsed.token, user.login_id)
      .run();
    const [profile, ownedIds] = await Promise.all([
      getUserProfile(db, user.login_id),
      getUserOwnedIds(db, user.login_id)
    ]);
    return {
      status: 200,
      body: {
        ok: true,
        equipped: formatEquippedResponse(profile, ownedIds)
      }
    };
  }

  const item = SHOP_BY_ID[itemId] || WARDROBE_BY_ID[itemId] || BACKGROUND_BY_ID[itemId] || NOTE_STYLE_BY_ID[itemId];
  if (!item || !SLOT_COLUMN_MAP[item.slot]) {
    return { status: 400, body: { ok: false, error: "Item cannot be equipped." } };
  }

  const ownedIds = await getUserOwnedIds(db, user.login_id);
  if (!item.isDefault && !ownedIds.includes(itemId)) {
    return { status: 403, body: { ok: false, error: "Buy this item with coins first!" } };
  }

  const col = SLOT_COLUMN_MAP[item.slot];
  const autoCustom = item.slot === "torso" || item.slot === "legs" || item.slot === "shoes";
  await db
    .prepare(
      `UPDATE user_profiles SET ${col} = ?${autoCustom ? ", equipped_outfit = 'outfit_custom'" : ""}, updated_at = CURRENT_TIMESTAMP WHERE LOWER(login_id) = LOWER(?)`
    )
    .bind(itemId, user.login_id)
    .run();

  const profile = await getUserProfile(db, user.login_id);
  return {
    status: 200,
    body: {
      ok: true,
      equipped: formatEquippedResponse(profile, ownedIds)
    }
  };
}

/** Public student directory (privacy-safe: only display_name, class, class_number, gender, and display slots). */
export async function getStudentDirectory(db, viewerUser) {
  await ensureHubTables(db);
  const includeHidden = isStaffViewer(viewerUser);
  const hiddenClause = includeHidden ? "" : " AND UPPER(TRIM(COALESCE(u.class, ''))) != '4D'";
  const { results } = await db
    .prepare(
      `SELECT u.login_id, u.display_name, u.class, u.class_number,
              p.equipped_vehicle, p.equipped_pet, p.equipped_gadget,
              p.equipped_hair, p.equipped_head, p.equipped_torso, p.equipped_legs, p.equipped_shoes, p.equipped_waist,
              p.equipped_outfit, p.equipped_gloves, p.equipped_neck, p.equipped_eyewear, p.equipped_facewear, p.equipped_rings,
              p.equipped_accessory, p.equipped_handheld, p.equipped_shoulder, p.equipped_aura, p.equipped_background,
              (SELECT COUNT(*) FROM user_inventory inv WHERE LOWER(inv.login_id) = LOWER(u.login_id)) AS owned_count,
              (SELECT COUNT(*) FROM fishing_catches fc WHERE LOWER(fc.login_id) = LOWER(u.login_id)) AS fish_unique_count,
              (SELECT COALESCE(SUM(fc.catch_count), 0) FROM fishing_catches fc WHERE LOWER(fc.login_id) = LOWER(u.login_id)) AS fish_total_caught,
              EXISTS(SELECT 1 FROM user_inventory inv WHERE LOWER(inv.login_id) = LOWER(u.login_id) AND inv.item_id = 'emperor_crown') AS has_crown
       FROM users u
       LEFT JOIN user_profiles p ON LOWER(p.login_id) = LOWER(u.login_id)
       WHERE COALESCE(LOWER(u.role), 'student') NOT IN ('admin', 'teacher') AND LOWER(COALESCE(u.class, '')) != 'staff'${hiddenClause}
       ORDER BY u.class ASC,
         CASE WHEN u.class_number IS NULL OR TRIM(CAST(u.class_number AS TEXT)) = '' THEN 1 ELSE 0 END ASC,
         CAST(u.class_number AS INTEGER) ASC,
         u.class_number ASC,
         u.display_name ASC
       LIMIT 250`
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
    equipped_hair: resolveWardrobeItemId(row.equipped_hair) || DEFAULT_WARDROBE.hair,
    equipped_head: resolveWardrobeItemId(row.equipped_head) || DEFAULT_WARDROBE.head,
    equipped_torso: resolveWardrobeItemId(row.equipped_torso) || DEFAULT_WARDROBE.torso,
    equipped_legs: resolveWardrobeItemId(row.equipped_legs) || DEFAULT_WARDROBE.legs,
    equipped_shoes: resolveWardrobeItemId(row.equipped_shoes) || DEFAULT_WARDROBE.shoes,
    equipped_waist: resolveWardrobeItemId(row.equipped_waist) || DEFAULT_WARDROBE.waist,
    equipped_outfit: resolveWardrobeItemId(row.equipped_outfit) || DEFAULT_WARDROBE.full_outfit,
    equipped_gloves: resolveWardrobeItemId(row.equipped_gloves) || DEFAULT_WARDROBE.gloves,
    equipped_neck: resolveWardrobeItemId(row.equipped_neck) || DEFAULT_WARDROBE.neck,
    equipped_eyewear: resolveWardrobeItemId(row.equipped_eyewear) || DEFAULT_WARDROBE.eyewear,
    equipped_facewear: resolveWardrobeItemId(row.equipped_facewear) || DEFAULT_WARDROBE.facewear,
    equipped_rings: resolveWardrobeItemId(row.equipped_rings) || DEFAULT_WARDROBE.rings,
    equipped_accessory: resolveWardrobeItemId(row.equipped_accessory) || DEFAULT_WARDROBE.cape,
    equipped_handheld: resolveWardrobeItemId(row.equipped_handheld) || DEFAULT_WARDROBE.handheld,
    equipped_shoulder: resolveWardrobeItemId(row.equipped_shoulder) || DEFAULT_WARDROBE.shoulder,
    equipped_aura: resolveWardrobeItemId(row.equipped_aura) || DEFAULT_WARDROBE.aura,
    equipped_background: row.equipped_background || DEFAULT_WARDROBE.background,
    ownedCount: row.owned_count ?? 0,
    fishUniqueCount: row.fish_unique_count ?? 0,
    fishTotalCaught: row.fish_total_caught ?? 0,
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
  if (isHiddenClassName(cls) && !isStaffViewer(viewerUser) && !isHiddenClassName(viewerUser?.class)) {
    return { status: 404, body: { ok: false, error: "Student profile not found." } };
  }

  const student = await db
    .prepare(
      `SELECT login_id, display_name, class, class_number, role
       FROM users
       WHERE UPPER(class) = UPPER(?)
         AND CAST(class_number AS INTEGER) = CAST(? AS INTEGER)
         AND COALESCE(LOWER(role), 'student') NOT IN ('admin', 'teacher') AND LOWER(COALESCE(class, '')) != 'staff'
       LIMIT 1`
    )
    .bind(cls, numStr)
    .first();

  if (!student) {
    return { status: 404, body: { ok: false, error: "Student profile not found." } };
  }

  const [profile, ownedIds, fishDisplay, safariDex] = await Promise.all([
    getUserProfile(db, student.login_id),
    getUserOwnedIds(db, student.login_id),
    getStudentFishDisplay(db, student.login_id),
    getStudentSafariDex(db, student.login_id)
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
        equipped_hair: profile.equipped_hair || DEFAULT_WARDROBE.hair,
        equipped_head: profile.equipped_head || DEFAULT_WARDROBE.head,
        equipped_torso: profile.equipped_torso || DEFAULT_WARDROBE.torso,
        equipped_legs: profile.equipped_legs || DEFAULT_WARDROBE.legs,
        equipped_shoes: profile.equipped_shoes || DEFAULT_WARDROBE.shoes,
        equipped_waist: profile.equipped_waist || DEFAULT_WARDROBE.waist,
        equipped_outfit: profile.equipped_outfit || DEFAULT_WARDROBE.full_outfit,
        equipped_gloves: profile.equipped_gloves || DEFAULT_WARDROBE.gloves,
        equipped_neck: profile.equipped_neck || DEFAULT_WARDROBE.neck,
        equipped_eyewear: profile.equipped_eyewear || DEFAULT_WARDROBE.eyewear,
        equipped_facewear: profile.equipped_facewear || DEFAULT_WARDROBE.facewear,
        equipped_rings: profile.equipped_rings || DEFAULT_WARDROBE.rings,
        equipped_accessory: profile.equipped_accessory || DEFAULT_WARDROBE.cape,
        equipped_handheld: profile.equipped_handheld || DEFAULT_WARDROBE.handheld,
        equipped_shoulder: profile.equipped_shoulder || DEFAULT_WARDROBE.shoulder,
        equipped_aura: profile.equipped_aura || DEFAULT_WARDROBE.aura,
        equipped_background: profile.equipped_background || DEFAULT_WARDROBE.background,
        wardrobe_styles: profile.wardrobe_styles || {},
        ownedIds,
        hasEmperorCrown: ownedIds.includes("emperor_crown"),
        fishDisplay,
        safariDex,
        isSelf,
        readOnly: !isSelf
      }
    }
  };
}

const LEADERBOARD_P3_CLASSES = ["3A", "3B", "3C", "3D"];
const LEADERBOARD_P4_CLASSES = ["4A", "4B", "4C"];
const LEADERBOARD_ALL_CLASSES = [...LEADERBOARD_P3_CLASSES, ...LEADERBOARD_P4_CLASSES];
const LEADERBOARD_CLASSES_SQL = "'3A', '3B', '3C', '3D', '4A', '4B', '4C'";

function buildLeaderboardStudentWhere(prefix = "") {
  return (
    `COALESCE(LOWER(${prefix}role), 'student') NOT IN ('admin', 'teacher', 'staff')` +
    ` AND UPPER(TRIM(COALESCE(${prefix}class, ''))) IN (${LEADERBOARD_CLASSES_SQL})` +
    ` AND CAST(COALESCE(${prefix}class_number, 0) AS INTEGER) < 90` +
    ` AND LOWER(TRIM(COALESCE(${prefix}display_name, ''))) NOT LIKE 'test %'` +
    ` AND LOWER(TRIM(COALESCE(${prefix}display_name, ''))) NOT LIKE 'mr %'` +
    ` AND LOWER(TRIM(COALESCE(${prefix}display_name, ''))) NOT LIKE 'mr.%'`
  );
}

export async function getUserRecentScores(db, loginId) {
  await ensureHubTables(db);
  const res = await db
    .prepare(
      `SELECT game, score, points_awarded, created_at
       FROM score_logs
       WHERE LOWER(login_id) = LOWER(?) AND game NOT LIKE '\\_%' ESCAPE '\\'
       ORDER BY id DESC
       LIMIT 15`
    )
    .bind(loginId)
    .all();
  return res.results || [];
}

export async function getLeaderboardData(db, user, { includeRecent = true } = {}) {
  await ensureHubTables(db);
  const studentWhereU = buildLeaderboardStudentWhere("u.");
  const studentWhere = buildLeaderboardStudentWhere("");
  const statements = [
    db.prepare(
      `WITH ranked_students AS (
         SELECT u.login_id, u.display_name, UPPER(TRIM(u.class)) AS norm_class, u.class, u.class_number,
                COALESCE(u.points, 0) AS points,
                ROW_NUMBER() OVER (
                  PARTITION BY UPPER(TRIM(u.class))
                  ORDER BY COALESCE(u.points, 0) DESC, u.display_name ASC
                ) AS class_rank
         FROM users u
         WHERE ${studentWhereU}
       )
       SELECT r.login_id, r.display_name, r.norm_class, r.class, r.class_number, r.points,
              p.equipped_vehicle, p.equipped_pet, p.equipped_gadget,
              p.equipped_hair, p.equipped_head, p.equipped_torso, p.equipped_legs, p.equipped_shoes, p.equipped_waist,
              p.equipped_outfit, p.equipped_gloves, p.equipped_neck, p.equipped_eyewear, p.equipped_facewear, p.equipped_rings,
              p.equipped_accessory, p.equipped_handheld, p.equipped_shoulder, p.equipped_aura,
              EXISTS(SELECT 1 FROM user_inventory inv WHERE LOWER(inv.login_id) = LOWER(r.login_id) AND inv.item_id = 'emperor_crown') AS has_crown
       FROM ranked_students r
       LEFT JOIN user_profiles p ON LOWER(p.login_id) = LOWER(r.login_id)
       WHERE r.class_rank <= 10
       ORDER BY r.norm_class ASC, r.class_rank ASC`
    ),
    db.prepare(
      `SELECT
         COALESCE(SUM(CASE WHEN UPPER(TRIM(class)) IN ('3A', '3B', '3C', '3D') THEN COALESCE(points, 0) ELSE 0 END), 0) AS total3A,
         COALESCE(SUM(CASE WHEN UPPER(TRIM(class)) IN ('3A', '3B', '3C', '3D') THEN 1 ELSE 0 END), 0) AS count3A,
         COALESCE(SUM(CASE WHEN UPPER(TRIM(class)) IN ('4A', '4B', '4C') THEN COALESCE(points, 0) ELSE 0 END), 0) AS total4A,
         COALESCE(SUM(CASE WHEN UPPER(TRIM(class)) IN ('4A', '4B', '4C') THEN 1 ELSE 0 END), 0) AS count4A
       FROM users
       WHERE ${studentWhere}`
    ),
    db.prepare(
      `SELECT UPPER(TRIM(class)) AS className,
              COALESCE(SUM(COALESCE(points, 0)), 0) AS totalPoints,
              COUNT(*) AS studentCount
       FROM users
       WHERE ${studentWhere}
       GROUP BY UPPER(TRIM(class))`
    )
  ];
  if (includeRecent) {
    statements.push(
      db
        .prepare(
          `SELECT game, score, points_awarded, created_at
           FROM score_logs
           WHERE LOWER(login_id) = LOWER(?) AND game NOT LIKE '\\_%' ESCAPE '\\'
           ORDER BY id DESC
           LIMIT 15`
        )
        .bind(user.login_id)
    );
  }
  const [topByClassRes, battleRes, standingsRes, recentRes] = await db.batch(statements);

  const normalizeRow = (row) => ({
    display_name: row.display_name,
    class: row.norm_class || row.class,
    class_number: row.class_number,
    gender: getStudentGender(row.norm_class || row.class, row.class_number, "student"),
    points: row.points ?? 0,
    equipped_vehicle: row.equipped_vehicle || null,
    equipped_pet: row.equipped_pet || null,
    equipped_gadget: row.equipped_gadget || null,
    equipped_hair: resolveWardrobeItemId(row.equipped_hair) || DEFAULT_WARDROBE.hair,
    equipped_head: resolveWardrobeItemId(row.equipped_head) || DEFAULT_WARDROBE.head,
    equipped_torso: resolveWardrobeItemId(row.equipped_torso) || DEFAULT_WARDROBE.torso,
    equipped_legs: resolveWardrobeItemId(row.equipped_legs) || DEFAULT_WARDROBE.legs,
    equipped_shoes: resolveWardrobeItemId(row.equipped_shoes) || DEFAULT_WARDROBE.shoes,
    equipped_waist: resolveWardrobeItemId(row.equipped_waist) || DEFAULT_WARDROBE.waist,
    equipped_outfit: resolveWardrobeItemId(row.equipped_outfit) || DEFAULT_WARDROBE.full_outfit,
    equipped_gloves: resolveWardrobeItemId(row.equipped_gloves) || DEFAULT_WARDROBE.gloves,
    equipped_neck: resolveWardrobeItemId(row.equipped_neck) || DEFAULT_WARDROBE.neck,
    equipped_eyewear: resolveWardrobeItemId(row.equipped_eyewear) || DEFAULT_WARDROBE.eyewear,
    equipped_facewear: resolveWardrobeItemId(row.equipped_facewear) || DEFAULT_WARDROBE.facewear,
    equipped_rings: resolveWardrobeItemId(row.equipped_rings) || DEFAULT_WARDROBE.rings,
    equipped_accessory: resolveWardrobeItemId(row.equipped_accessory) || DEFAULT_WARDROBE.cape,
    equipped_handheld: resolveWardrobeItemId(row.equipped_handheld) || DEFAULT_WARDROBE.handheld,
    equipped_shoulder: resolveWardrobeItemId(row.equipped_shoulder) || DEFAULT_WARDROBE.shoulder,
    equipped_aura: resolveWardrobeItemId(row.equipped_aura) || DEFAULT_WARDROBE.aura,
    hasEmperorCrown: Boolean(row.has_crown),
    isSelf: row.login_id.toLowerCase() === user.login_id.toLowerCase()
  });

  const roundAvg = (total, count) => (count > 0 ? Math.round((total / count) * 10) / 10 : 0);
  const compareRows = (a, b) =>
    (b.points - a.points) || (a.display_name < b.display_name ? -1 : a.display_name > b.display_name ? 1 : 0);

  const classTopByClass = Object.fromEntries(LEADERBOARD_ALL_CLASSES.map((cls) => [cls, []]));
  for (const row of topByClassRes.results || []) {
    const cls = String(row.norm_class || row.class || "").trim().toUpperCase();
    if (classTopByClass[cls]) {
      classTopByClass[cls].push(normalizeRow(row));
    }
  }

  const class3ATop = LEADERBOARD_P3_CLASSES.flatMap((cls) => classTopByClass[cls] || [])
    .sort(compareRows)
    .slice(0, 10);
  const class4ATop = LEADERBOARD_P4_CLASSES.flatMap((cls) => classTopByClass[cls] || [])
    .sort(compareRows)
    .slice(0, 10);

  const battleRow = battleRes.results?.[0] || {};
  const total3A = Number(battleRow.total3A ?? 0);
  const count3A = Number(battleRow.count3A ?? 0);
  const total4A = Number(battleRow.total4A ?? 0);
  const count4A = Number(battleRow.count4A ?? 0);
  const isClass3 = /^3/i.test(user.class || "");

  const classStandings = (standingsRes.results || [])
    .map((r) => {
      const totalPoints = Number(r.totalPoints || 0);
      const studentCount = Number(r.studentCount || 0);
      return {
        className: r.className,
        totalPoints,
        studentCount,
        avgPoints: roundAvg(totalPoints, studentCount)
      };
    })
    .sort(
      (a, b) =>
        (b.avgPoints - a.avgPoints) ||
        (b.totalPoints - a.totalPoints) ||
        (a.className < b.className ? -1 : a.className > b.className ? 1 : 0)
    );

  return {
    ok: true,
    userPoints: user.points ?? 0,
    className: user.class,
    classLeaderboard: isClass3 ? class3ATop : class4ATop,
    class3ATop,
    class4ATop,
    classTopByClass,
    classBattle: {
      total3A,
      count3A,
      avg3A: roundAvg(total3A, count3A),
      total4A,
      count4A,
      avg4A: roundAvg(total4A, count4A)
    },
    classStandings,
    recentScores: recentRes?.results || []
  };
}

export const ONLINE_PRESENCE_WINDOW_MS = 45_000;
const PRESENCE_DB_WRITE_INTERVAL_MS = 20_000;
const _memPresenceMsByLogin = new Map();
const _memPresenceDbWriteMsByLogin = new Map();

export async function touchUserPresence(db, loginId, nowMs = Date.now(), { force = false } = {}) {
  const key = String(loginId || "").trim().toLowerCase();
  if (!key) return;
  _memPresenceMsByLogin.set(key, nowMs);
  const lastWrite = _memPresenceDbWriteMsByLogin.get(key) || 0;
  if (!force && nowMs - lastWrite < PRESENCE_DB_WRITE_INTERVAL_MS) {
    return;
  }
  _memPresenceDbWriteMsByLogin.set(key, nowMs);
  const upsertPresence = () =>
    db
      .prepare(
        `INSERT INTO user_profiles (login_id, session_version, last_seen_ms)
         VALUES (?, 1, ?)
         ON CONFLICT(login_id) DO UPDATE SET last_seen_ms = excluded.last_seen_ms`
      )
      .bind(loginId, nowMs)
      .run();
  try {
    await upsertPresence();
  } catch (err) {
    const msg = String(err?.message || err || "").toLowerCase();
    if (msg.includes("no such table") || msg.includes("no such column")) {
      try {
        await ensureHubTables(db);
        await upsertPresence();
      } catch {
        // Best-effort presence update
      }
    }
  }
}

export async function recordStudentLoginEvent(db, loginId, nowMs = Date.now()) {
  try {
    await ensureHubTables(db);
    const runId = `login-${nowMs}-${Math.random().toString(36).slice(2, 8)}`;
    await db
      .prepare("INSERT OR IGNORE INTO score_logs (login_id, game, score, points_awarded, run_id) VALUES (?, '_login', 0, 0, ?)")
      .bind(loginId, runId)
      .run();
  } catch {
    // Best-effort login activity logging
  }
}

export async function clearUserPresence(db, loginId) {
  const key = String(loginId || "").trim().toLowerCase();
  if (!key) return;
  _memPresenceMsByLogin.delete(key);
  _memPresenceDbWriteMsByLogin.delete(key);
  try {
    await ensureHubTables(db);
    await db
      .prepare("UPDATE user_profiles SET last_seen_ms = 0 WHERE LOWER(login_id) = LOWER(?)")
      .bind(loginId)
      .run();
  } catch {
    // Best-effort presence clear
  }
}

export async function getAdminOverview(db) {
  await ensureHubTables(db);
  const nowMs = Date.now();
  const [studentsRes, progressRes, settingsMapRes, classLocks, loginAttemptsRes] = await Promise.all([
    db
      .prepare(
        `SELECT u.login_id, u.display_name, u.full_name, u.class, u.class_number, COALESCE(u.points, 0) AS points,
                COALESCE(p.streak_days, 0) AS streak_days,
                COALESCE(p.account_locked, 0) AS account_locked,
                COALESCE(p.last_seen_ms, 0) AS last_seen_ms,
                (SELECT COUNT(*) FROM user_inventory inv WHERE LOWER(inv.login_id) = LOWER(u.login_id)) AS owned_count,
                (SELECT COUNT(*) FROM city_plots cp WHERE LOWER(cp.owner_login_id) = LOWER(u.login_id)) AS plot_count
         FROM users u
         LEFT JOIN user_profiles p ON LOWER(p.login_id) = LOWER(u.login_id)
         WHERE COALESCE(LOWER(u.role), 'student') NOT IN ('admin', 'teacher') AND LOWER(COALESCE(u.class, '')) != 'staff'
         ORDER BY u.class ASC,
           CASE WHEN u.class_number IS NULL OR TRIM(CAST(u.class_number AS TEXT)) = '' THEN 1 ELSE 0 END ASC,
           CAST(u.class_number AS INTEGER) ASC,
           u.class_number ASC,
           u.display_name ASC`
      )
      .all(),
    db
      .prepare(
        "SELECT login_id, game, best_score, play_count, completed_count, last_played_at FROM game_progress ORDER BY best_score DESC LIMIT 5000"
      )
      .all(),
    getGameSettingsMap(db),
    getAllClassLocks(db, { bypassCache: true }),
    db.prepare("SELECT key, attempts, locked_until_ms FROM login_attempts").all()
  ]);

  const loginLockByKey = new Map();
  let lockedLoginsCount = 0;
  for (const row of loginAttemptsRes.results || []) {
    const rawKey = String(row.key || "").trim().toLowerCase();
    if (!rawKey || rawKey.startsWith("ip:")) continue;
    const normalizedKey = rawKey.startsWith("acct:") ? rawKey.slice(5) : rawKey;
    const lockedUntilMs = Number(row.locked_until_ms || 0);
    const attempts = Number(row.attempts || 0);
    const prev = loginLockByKey.get(normalizedKey);
    if (!prev || lockedUntilMs > prev.lockedUntilMs || attempts > prev.attempts) {
      loginLockByKey.set(normalizedKey, { attempts, lockedUntilMs });
    }
  }

  const students = (studentsRes.results || []).map((row) => {
    const key = String(row.login_id || "").trim().toLowerCase();
    const dbSeen = Number(row.last_seen_ms || 0);
    const memSeen = _memPresenceMsByLogin.get(key) || 0;
    const lastSeenMs = Math.max(dbSeen, memSeen);
    const isOnline = lastSeenMs > 0 && nowMs - lastSeenMs <= ONLINE_PRESENCE_WINDOW_MS;
    const attemptInfo = loginLockByKey.get(key);
    const loginLocked = Boolean(attemptInfo && attemptInfo.lockedUntilMs > nowMs);
    if (loginLocked) lockedLoginsCount += 1;
    const loginLockRetrySeconds = loginLocked
      ? Math.max(1, Math.ceil((attemptInfo.lockedUntilMs - nowMs) / 1000))
      : 0;
    return {
      ...row,
      account_locked: Boolean(row.account_locked),
      login_locked: loginLocked,
      login_attempts: attemptInfo ? attemptInfo.attempts : 0,
      login_lock_retry_seconds: loginLockRetrySeconds,
      owned_count: Number(row.owned_count ?? 0),
      plot_count: Number(row.plot_count ?? 0),
      last_seen_ms: lastSeenMs,
      is_online: isOnline
    };
  });

  const games = GAMES_CATALOG.map((g) => {
    const s = settingsMapRes.map.get(g.folder) || { pinned: false, locked: false };
    return {
      folder: g.folder,
      title: g.title,
      tag: g.tag,
      classLevel: g.classLevel || "",
      track: g.track,
      pinned: s.pinned,
      locked: s.locked
    };
  });

  return {
    ok: true,
    students,
    progress: progressRes.results || [],
    games,
    classLocks,
    lockedLoginsCount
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
    await db.prepare("UPDATE users SET points = 0 WHERE COALESCE(LOWER(role), 'student') NOT IN ('admin', 'teacher') AND LOWER(COALESCE(class, '')) != 'staff'").run();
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

/* =========================================================
   SECURITY: SESSION VERSION, ACCOUNT LOCK & LOGIN LOCKOUT
   ========================================================= */

export async function saveWardrobeStyles(db, user, styles = {}) {
  await ensureHubTables(db);
  await getUserProfile(db, user.login_id);
  const allowedSlots = [
    "hair", "head", "torso", "legs", "shoes", "waist", "full_outfit", "outfit",
    "gloves", "neck", "eyewear", "facewear", "rings", "cape", "accessory",
    "handheld", "shoulder", "aura"
  ];
  const safe = {};
  if (styles && typeof styles === "object") {
    for (const slot of allowedSlots) {
      const entry = styles[slot];
      if (entry && typeof entry === "object") {
        const color = typeof entry.color === "string" ? entry.color.slice(0, 24) : "default";
        const pattern = typeof entry.pattern === "string" ? entry.pattern.slice(0, 24) : "solid";
        safe[slot] = { color, pattern };
      }
    }
  }
  await db
    .prepare("UPDATE user_profiles SET wardrobe_styles_json = ?, updated_at = CURRENT_TIMESTAMP WHERE LOWER(login_id) = LOWER(?)")
    .bind(JSON.stringify(safe), user.login_id)
    .run();
  return { status: 200, body: { ok: true, wardrobe_styles: safe } };
}

export function invalidateAuthStateCache() {
  // No-op: auth revocation state is always read directly from D1 so cross-isolate
  // Force Timeout and account lock actions take effect immediately.
}

export async function getUserAuthState(db, loginId) {
  await ensureHubTables(db);
  const now = Date.now();
  const row = await db
    .prepare(
      `SELECT
         COALESCE(up.session_version, 1) AS session_version,
         COALESCE(up.account_locked, 0) AS account_locked,
         COALESCE(up.timeout_until_ms, 0) AS timeout_until_ms,
         COALESCE(u.force_logout_ms, 0) AS force_logout_ms
       FROM users u
       LEFT JOIN user_profiles up ON LOWER(up.login_id) = LOWER(u.login_id)
       WHERE LOWER(u.login_id) = LOWER(?)`
    )
    .bind(loginId)
    .first();
  const sv = Number(row?.session_version);
  const sessionVersion = Number.isInteger(sv) && sv >= 1 ? sv : 1;
  const accountLocked = Boolean(row?.account_locked);
  const timeoutUntilMs = Number(row?.timeout_until_ms || 0);
  const forceLogoutMs = Number(row?.force_logout_ms || 0);
  return {
    sessionVersion,
    accountLocked,
    timeoutUntilMs,
    forceLogoutMs,
    isTimedOut: timeoutUntilMs > now,
    timeoutRemainingSeconds: timeoutUntilMs > now ? Math.ceil((timeoutUntilMs - now) / 1000) : 0
  };
}

export async function triggerAntiSpamTimeout(db, loginId, durationMs = 1500) {
  await ensureHubTables(db);
  // Non-destructive helper retained for legacy imports: never revokes sessions or mutates force_logout_ms.
  const retryAfterMs = Math.max(500, Math.min(15000, Number(durationMs) || 1500));
  return {
    ok: false,
    rate_limited: true,
    loginId,
    retry_after_ms: retryAfterMs,
    durationSeconds: Math.ceil(retryAfterMs / 1000)
  };
}

export async function getUserSessionVersion(db, loginId) {
  const state = await getUserAuthState(db, loginId);
  return state.sessionVersion;
}

export async function bumpUserSessionVersion(db, loginId) {
  await ensureHubTables(db);
  const now = Date.now();
  await db.prepare("INSERT OR IGNORE INTO user_profiles (login_id, session_version) VALUES (?, 1)").bind(loginId).run();
  await db
    .prepare(
      "UPDATE user_profiles SET session_version = COALESCE(session_version, 1) + 1, last_seen_ms = 0, updated_at = CURRENT_TIMESTAMP WHERE LOWER(login_id) = LOWER(?)"
    )
    .bind(loginId)
    .run();
  const key = String(loginId || "").trim().toLowerCase();
  _memPresenceMsByLogin.delete(key);
  _memPresenceDbWriteMsByLogin.delete(key);
  await db
    .prepare("UPDATE users SET force_logout_ms = ? WHERE LOWER(login_id) = LOWER(?)")
    .bind(now, loginId)
    .run();
  return getUserSessionVersion(db, loginId);
}

function buildClassStudentFilter(classPrefix) {
  const raw = typeof classPrefix === "string" ? classPrefix.trim() : "";
  if (!raw) {
    return null;
  }
  if (raw.toLowerCase() === "all") {
    return {
      whereSql: "COALESCE(LOWER(role), 'student') NOT IN ('admin', 'teacher') AND LOWER(COALESCE(class, '')) != 'staff'",
      binds: [],
      normalized: "All"
    };
  }
  const clean = raw.toUpperCase().replace(/[^A-Z0-9]/g, "");
  if (!clean) {
    return null;
  }
  return {
    whereSql: "COALESCE(LOWER(role), 'student') NOT IN ('admin', 'teacher') AND LOWER(COALESCE(class, '')) != 'staff' AND UPPER(class) LIKE ?",
    binds: [`${clean}%`],
    normalized: clean
  };
}

export async function adminForceLogout(db, { loginId, classPrefix } = {}) {
  await ensureHubTables(db);
  const targetId = typeof loginId === "string" ? loginId.trim() : "";
  if (targetId) {
    const target = await db
      .prepare("SELECT login_id FROM users WHERE LOWER(login_id) = LOWER(?)")
      .bind(targetId)
      .first();
    if (!target) {
      return { status: 404, body: { ok: false, error: "Account not found." } };
    }
    const sessionVersion = await bumpUserSessionVersion(db, target.login_id);
    return {
      status: 200,
      body: {
        ok: true,
        scope: "student",
        loginId: target.login_id,
        sessionVersion,
        affectedCount: 1
      }
    };
  }

  const filter = buildClassStudentFilter(classPrefix);
  if (!filter) {
    return { status: 400, body: { ok: false, error: "Provide a valid loginId or classPrefix." } };
  }

  const matching = await db
    .prepare(`SELECT login_id FROM users WHERE ${filter.whereSql}`)
    .bind(...filter.binds)
    .all();
  const rows = matching.results || [];
  const forceLogoutMs = Date.now();
  if (rows.length > 0) {
    await db
      .prepare(`INSERT OR IGNORE INTO user_profiles (login_id, session_version) SELECT login_id, 1 FROM users WHERE ${filter.whereSql}`)
      .bind(...filter.binds)
      .run();
    await db
      .prepare(
        `UPDATE user_profiles
         SET session_version = COALESCE(session_version, 1) + 1, last_seen_ms = 0, updated_at = CURRENT_TIMESTAMP
         WHERE LOWER(login_id) IN (SELECT LOWER(login_id) FROM users WHERE ${filter.whereSql})`
      )
      .bind(...filter.binds)
      .run();
    for (const r of rows) {
      const k = String(r.login_id || "").trim().toLowerCase();
      _memPresenceMsByLogin.delete(k);
      _memPresenceDbWriteMsByLogin.delete(k);
    }
    await db
      .prepare(`UPDATE users SET force_logout_ms = ? WHERE ${filter.whereSql}`)
      .bind(forceLogoutMs, ...filter.binds)
      .run();
  }

  return {
    status: 200,
    body: {
      ok: true,
      scope: "class",
      classPrefix: filter.normalized,
      force_logout_ms: forceLogoutMs,
      affectedCount: rows.length
    }
  };
}

export async function adminSetAccountLock(db, { loginId, classPrefix, locked } = {}) {
  await ensureHubTables(db);
  if (typeof locked !== "boolean") {
    return { status: 400, body: { ok: false, error: "Boolean 'locked' field is required." } };
  }
  const targetId = typeof loginId === "string" ? loginId.trim() : "";

  if (targetId) {
    const target = await db
      .prepare("SELECT login_id, role FROM users WHERE LOWER(login_id) = LOWER(?)")
      .bind(targetId)
      .first();
    if (!target) {
      return { status: 404, body: { ok: false, error: "Student account not found." } };
    }
    if (["admin", "teacher"].includes((target.role || "").toLowerCase()) || (target.class || "").toLowerCase() === "staff") {
      return { status: 400, body: { ok: false, error: "Teacher admin accounts cannot be locked." } };
    }
    await db.prepare("INSERT OR IGNORE INTO user_profiles (login_id, session_version, account_locked) VALUES (?, 1, 0)")
      .bind(target.login_id)
      .run();
    if (locked) {
      const nowMs = Date.now();
      await db
        .prepare(
          `UPDATE user_profiles
           SET account_locked = 1, session_version = COALESCE(session_version, 1) + 1, updated_at = CURRENT_TIMESTAMP
           WHERE LOWER(login_id) = LOWER(?)`
        )
        .bind(target.login_id)
        .run();
      await db
        .prepare("UPDATE users SET force_logout_ms = ? WHERE LOWER(login_id) = LOWER(?)")
        .bind(nowMs, target.login_id)
        .run();
    } else {
      await db
        .prepare("UPDATE user_profiles SET account_locked = 0, updated_at = CURRENT_TIMESTAMP WHERE LOWER(login_id) = LOWER(?)")
        .bind(target.login_id)
        .run();
      await clearAccountLoginFailures(db, target.login_id);
    }
    invalidateAuthStateCache(target.login_id);
    return {
      status: 200,
      body: {
        ok: true,
        scope: "student",
        loginId: target.login_id,
        locked,
        affectedCount: 1
      }
    };
  }

  const filter = buildClassStudentFilter(classPrefix);
  if (!filter) {
    return { status: 400, body: { ok: false, error: "Provide a valid loginId or classPrefix." } };
  }

  const matching = await db
    .prepare(`SELECT login_id FROM users WHERE ${filter.whereSql}`)
    .bind(...filter.binds)
    .all();
  const rows = matching.results || [];
  if (rows.length > 0) {
    await db
      .prepare(
        `INSERT OR IGNORE INTO user_profiles (login_id, session_version, account_locked)
         SELECT login_id, 1, 0 FROM users WHERE ${filter.whereSql}`
      )
      .bind(...filter.binds)
      .run();
    if (locked) {
      const nowMs = Date.now();
      await db
        .prepare(
          `UPDATE user_profiles
           SET account_locked = 1, session_version = COALESCE(session_version, 1) + 1, updated_at = CURRENT_TIMESTAMP
           WHERE LOWER(login_id) IN (SELECT LOWER(login_id) FROM users WHERE ${filter.whereSql})`
        )
        .bind(...filter.binds)
        .run();
      await db
        .prepare(`UPDATE users SET force_logout_ms = ? WHERE ${filter.whereSql}`)
        .bind(nowMs, ...filter.binds)
        .run();
    } else {
      await db
        .prepare(
          `UPDATE user_profiles
           SET account_locked = 0, updated_at = CURRENT_TIMESTAMP
           WHERE LOWER(login_id) IN (SELECT LOWER(login_id) FROM users WHERE ${filter.whereSql})`
        )
        .bind(...filter.binds)
        .run();
      await db
        .prepare(
          `DELETE FROM login_attempts
           WHERE key IN (SELECT LOWER(login_id) FROM users WHERE ${filter.whereSql})
              OR key IN (SELECT 'acct:' || LOWER(login_id) FROM users WHERE ${filter.whereSql})`
        )
        .bind(...filter.binds, ...filter.binds)
        .run();
    }
    invalidateAuthStateCache();
  }

  return {
    status: 200,
    body: {
      ok: true,
      scope: "class",
      classPrefix: filter.normalized,
      locked,
      affectedCount: rows.length
    }
  };
}

function resolveCatalogItemMeta(itemId) {
  if (SHOP_BY_ID[itemId]) {
    const it = SHOP_BY_ID[itemId];
    return { itemId, name: it.name, category: it.category || it.slot || "shop", price: it.price };
  }
  if (FURNITURE_BY_ID[itemId]) {
    const it = FURNITURE_BY_ID[itemId];
    return { itemId, name: it.name, category: "furniture", price: it.price };
  }
  if (WARDROBE_BY_ID[itemId]) {
    const it = WARDROBE_BY_ID[itemId];
    return { itemId, name: it.name, category: `wardrobe (${it.slot})`, price: it.price };
  }
  if (BACKGROUND_BY_ID[itemId]) {
    const it = BACKGROUND_BY_ID[itemId];
    return { itemId, name: it.name, category: "background", price: it.price };
  }
  if (FISHING_ROD_BY_ID[itemId]) {
    const it = FISHING_ROD_BY_ID[itemId];
    return { itemId, name: it.name, category: `fishing_rod (Tier ${it.rodTier})`, price: it.price };
  }
  if (NOTE_STYLE_BY_ID[itemId]) {
    const it = NOTE_STYLE_BY_ID[itemId];
    return { itemId, name: it.name, category: "pinboard_note", price: it.price };
  }
  const parsedPoke = parseEquippedPokemonId(itemId);
  if (parsedPoke) {
    return {
      itemId: parsedPoke.token,
      name: `${parsedPoke.displayName} (Safari #${parsedPoke.dexId})`,
      category: "safari_pokemon",
      price: 0
    };
  }
  return { itemId, name: itemId, category: "item", price: 0 };
}

const SPECIAL_GAME_LOG_KEYS = new Set([
  "xmas_jumble",
  "safari_zone",
  "fishing_zone",
  "fishing",
  "past_trial",
  "past-trial"
]);

function classifyScoreLogKind(gameKey) {
  const key = String(gameKey || "").trim();
  if (key === "_login") return "login";
  if (GAMES_BY_FOLDER[key] || SPECIAL_GAME_LOG_KEYS.has(key)) {
    return "game";
  }
  return "reward";
}

function formatScoreLogLabel(gameKey) {
  const key = String(gameKey || "").trim();
  if (key === "_login") return "Signed in to Arcade";
  if (key === "_daily_checkin") return "Daily Login Check-In Bonus";
  if (key === "_daily_streak_7") return "7-Day Streak Milestone Bonus";
  if (key === "class_pet_weekly") return "Class Pet Weekly Care Bonus";
  if (key === "xmas_jumble") return "Christmas Jumbled Words";
  if (key === "safari_zone") return "3D Emerald Safari Zone";
  if (key === "fishing_zone" || key === "fishing") return "Arcade Fishing Zone";
  if (key === "past_trial" || key === "past-trial") return "SLSJ Past Tense Championship";
  if (key === "teacher_bonus") return "Teacher Points Adjustment";
  if (key.startsWith("teacher_bonus:")) {
    const reason = key.slice("teacher_bonus:".length).trim();
    return reason ? `Teacher Points Adjustment (${reason})` : "Teacher Points Adjustment";
  }
  if (key.startsWith("padlet_")) return "Pinboard Activity Bonus";
  if (GAMES_BY_FOLDER[key]) return GAMES_BY_FOLDER[key].title;
  return key ? `Teacher Points (${key})` : "Activity";
}

function parseSqliteEpochMs(ts) {
  if (!ts) return 0;
  const str = String(ts).trim();
  const norm = str.includes("T") ? str : `${str.replace(" ", "T")}Z`;
  const ms = Date.parse(norm);
  return Number.isFinite(ms) ? ms : 0;
}

export async function getStudentActivityLog(db, loginId, nowMs = Date.now()) {
  await ensureHubTables(db);
  const targetId = typeof loginId === "string" ? loginId.trim() : "";
  if (!targetId) {
    return { status: 400, body: { ok: false, error: "Student loginId is required." } };
  }

  const student = await db
    .prepare(
      "SELECT login_id, display_name, full_name, class, class_number, role, COALESCE(points, 0) AS points FROM users WHERE LOWER(login_id) = LOWER(?)"
    )
    .bind(targetId)
    .first();
  if (!student) {
    return { status: 404, body: { ok: false, error: "Student not found." } };
  }

  const [profile, authState, progressRes, logsRes, invRes, plotsRes] = await Promise.all([
    getUserProfile(db, student.login_id),
    getUserAuthState(db, student.login_id),
    db
      .prepare(
        `SELECT game, best_score, play_count, completed_count, last_played_at
         FROM game_progress
         WHERE LOWER(login_id) = LOWER(?)
         ORDER BY last_played_at DESC, best_score DESC`
      )
      .bind(student.login_id)
      .all(),
    db
      .prepare(
        `SELECT id, game, score, points_awarded, created_at
         FROM score_logs
         WHERE LOWER(login_id) = LOWER(?)
         ORDER BY id DESC
         LIMIT 80`
      )
      .bind(student.login_id)
      .all(),
    db
      .prepare(
        `SELECT item_id, purchased_at
         FROM user_inventory
         WHERE LOWER(login_id) = LOWER(?)
         ORDER BY purchased_at DESC`
      )
      .bind(student.login_id)
      .all(),
    db
      .prepare(
        `SELECT plot_id, purchased_at, house_blueprint, build_started_ms, build_complete_ms, placed_items_json
         FROM city_plots
         WHERE LOWER(owner_login_id) = LOWER(?)
         ORDER BY purchased_at DESC`
      )
      .bind(student.login_id)
      .all()
  ]);

  const gameProgress = (progressRes.results || []).map((p) => {
    const meta = GAMES_BY_FOLDER[p.game];
    return {
      game: p.game,
      title: meta?.title || p.game,
      subject: meta?.subject || "English",
      tag: meta?.tag || "",
      track: meta?.track || "",
      best_score: Number(p.best_score ?? 0),
      play_count: Number(p.play_count ?? 0),
      completed_count: Number(p.completed_count ?? 0),
      last_played_at: p.last_played_at
    };
  });

  const scoreLogs = (logsRes.results || []).map((l) => ({
    id: l.id,
    game: l.game,
    kind: classifyScoreLogKind(l.game),
    label: formatScoreLogLabel(l.game),
    score: Number(l.score ?? 0),
    points_awarded: Number(l.points_awarded ?? 0),
    created_at: l.created_at
  }));

  const purchases = (invRes.results || []).map((row) => ({
    ...resolveCatalogItemMeta(row.item_id),
    purchased_at: row.purchased_at
  }));

  const cityPlots = (plotsRes.results || []).map((row) => {
    const plotDef = CITY_PLOT_BY_ID[row.plot_id] || { id: row.plot_id, address: row.plot_id, size: "small", dims: "", price: 0 };
    const bp = row.house_blueprint ? HOUSE_BLUEPRINT_BY_ID[row.house_blueprint] || null : null;
    const placed = bp ? parsePlacedItems(row.placed_items_json, bp.slots) : [];
    let house = null;
    if (bp) {
      const completeMs = Number(row.build_complete_ms || 0);
      const isComplete = nowMs >= completeMs;
      house = {
        blueprintId: bp.id,
        name: bp.name,
        style: bp.style,
        size: bp.size,
        status: isComplete ? "complete" : "building",
        remainingMs: isComplete ? 0 : Math.max(0, completeMs - nowMs),
        placedItems: placed.map((entry) => ({
          slotIndex: entry.slotIndex,
          ...resolveCatalogItemMeta(entry.itemId)
        }))
      };
    }
    return {
      plotId: plotDef.id,
      address: plotDef.address,
      size: plotDef.size,
      dims: plotDef.dims,
      price: plotDef.price,
      purchased_at: row.purchased_at,
      house
    };
  });

  const timelineRaw = [];
  const sevenDaysAgoMs = nowMs - 7 * 86400000;
  let playsLast7Days = 0;
  let loginsLast7Days = 0;
  let coinsLast7Days = 0;

  for (const entry of scoreLogs) {
    const tsMs = parseSqliteEpochMs(entry.created_at);
    if (tsMs >= sevenDaysAgoMs) {
      if (entry.kind === "game") playsLast7Days += 1;
      if (entry.kind === "login") loginsLast7Days += 1;
      if (entry.points_awarded > 0) coinsLast7Days += entry.points_awarded;
    }
    const detail =
      entry.kind === "login"
        ? "Signed in"
        : entry.score > 0
          ? `Score ${entry.score.toLocaleString()}`
          : entry.kind === "reward"
            ? "Bonus / Adjustment"
            : "Completed session";
    timelineRaw.push({
      kind: entry.kind,
      title: entry.label,
      detail,
      score: entry.score,
      points_delta: entry.points_awarded,
      timestamp: entry.created_at || "",
      _ts: tsMs
    });
  }

  for (const p of purchases) {
    const tsMs = parseSqliteEpochMs(p.purchased_at);
    timelineRaw.push({
      kind: "shop",
      title: p.name || p.itemId,
      detail: `Purchased (${p.category || "shop"})`,
      score: 0,
      points_delta: p.price > 0 ? -Number(p.price) : 0,
      timestamp: p.purchased_at || "",
      _ts: tsMs
    });
  }

  timelineRaw.sort((a, b) => b._ts - a._ts);
  const timeline = timelineRaw.map(({ _ts, ...rest }) => rest);

  const clearedFolders = new Set(gameProgress.filter((g) => g.completed_count > 0).map((g) => g.game));
  const englishCatalog = GAMES_CATALOG.filter((g) => g.subject === "English" && canUserAccessGame(student, g));
  const humanitiesCatalog = GAMES_CATALOG.filter((g) => g.subject === "人文科學" && canUserAccessGame(student, g));
  const englishClearedCount = englishCatalog.filter((g) => clearedFolders.has(g.folder)).length;
  const humanitiesClearedCount = humanitiesCatalog.filter((g) => clearedFolders.has(g.folder)).length;

  const totalPlays = gameProgress.reduce((sum, g) => sum + g.play_count, 0);
  const totalCompletions = gameProgress.reduce((sum, g) => sum + g.completed_count, 0);
  const gamesClearedCount = gameProgress.filter((g) => g.completed_count > 0).length;

  return {
    status: 200,
    body: {
      ok: true,
      student: {
        login_id: student.login_id,
        display_name: student.display_name,
        full_name: student.full_name,
        class: student.class,
        class_number: student.class_number,
        points: student.points ?? 0,
        streak_days: profile.streak_days ?? 0,
        last_login_date: profile.last_login_date || null,
        account_locked: authState.accountLocked,
        equipped_hair: resolveCatalogItemMeta(profile.equipped_hair || DEFAULT_WARDROBE.hair).name,
        equipped_outfit: resolveCatalogItemMeta(profile.equipped_outfit || DEFAULT_WARDROBE.outfit).name,
        equipped_accessory: resolveCatalogItemMeta(profile.equipped_accessory || DEFAULT_WARDROBE.accessory).name,
        equipped_background: resolveCatalogItemMeta(profile.equipped_background || DEFAULT_WARDROBE.background).name,
        equipped_vehicle: profile.equipped_vehicle ? resolveCatalogItemMeta(profile.equipped_vehicle).name : null,
        equipped_pet: profile.equipped_pet ? resolveCatalogItemMeta(profile.equipped_pet).name : null,
        equipped_gadget: profile.equipped_gadget ? resolveCatalogItemMeta(profile.equipped_gadget).name : null
      },
      summary: {
        gamesPlayedCount: gameProgress.length,
        gamesClearedCount,
        totalGames: GAMES_CATALOG.length,
        totalPlays,
        totalCompletions,
        purchasesCount: purchases.length,
        plotsOwnedCount: cityPlots.length,
        housesBuiltCount: cityPlots.filter((p) => p.house).length,
        lastActiveAt: timeline[0]?.timestamp || profile.last_login_date || null,
        playsLast7Days,
        loginsLast7Days,
        coinsLast7Days,
        englishClearedCount,
        englishTotalCount: englishCatalog.length,
        humanitiesClearedCount,
        humanitiesTotalCount: humanitiesCatalog.length
      },
      timeline,
      gameProgress,
      scoreLogs,
      purchases,
      cityPlots
    }
  };
}

export async function getClassActivityLog(db, classFilter = "All", limitOrOptions = 50) {
  await ensureHubTables(db);
  const raw = String(classFilter || "All").trim().toUpperCase();
  const opts =
    typeof limitOrOptions === "object" && limitOrOptions !== null
      ? limitOrOptions
      : { limit: limitOrOptions };
  const safeLimit = Math.min(120, Math.max(5, Number(opts.limit) || 50));
  const rawType = String(opts.type || "all").trim().toLowerCase();
  const activeType = ["all", "game", "login", "shop", "reward"].includes(rawType) ? rawType : "all";
  const daysNum = Math.max(0, Number(opts.days) || 0);
  const searchQuery = String(opts.search || "").trim().toLowerCase();
  const nowMs = Number.isFinite(Number(opts.nowMs)) ? Number(opts.nowMs) : Date.now();
  const cutoffMs = daysNum > 0 ? nowMs - daysNum * 86400000 : 0;
  const fetchCap = Math.max(safeLimit * 3, 180);

  let classClause = "COALESCE(LOWER(u.role), 'student') NOT IN ('admin', 'teacher') AND LOWER(COALESCE(u.class, '')) != 'staff'";
  const binds = [];
  const cleanClass = raw.replace(/[^A-Z0-9]/g, "");
  if (cleanClass && cleanClass !== "ALL") {
    classClause += " AND UPPER(COALESCE(u.class, '')) LIKE ?";
    binds.push(`${cleanClass}%`);
  }

  const [scoresRes, buysRes] = await Promise.all([
    db
      .prepare(
        `SELECT s.id, s.login_id, s.game, s.score, s.points_awarded, s.created_at,
                u.display_name, u.full_name, u.class AS student_class, u.class_number
         FROM score_logs s
         JOIN users u ON LOWER(u.login_id) = LOWER(s.login_id)
         WHERE ${classClause}
         ORDER BY s.id DESC
         LIMIT ?`
      )
      .bind(...binds, fetchCap)
      .all(),
    db
      .prepare(
        `SELECT inv.login_id, inv.item_id, inv.purchased_at,
                u.display_name, u.full_name, u.class AS student_class, u.class_number
         FROM user_inventory inv
         JOIN users u ON LOWER(u.login_id) = LOWER(inv.login_id)
         WHERE ${classClause}
         ORDER BY inv.purchased_at DESC
         LIMIT ?`
      )
      .bind(...binds, fetchCap)
      .all()
  ]);

  const events = [];
  for (const row of scoresRes.results || []) {
    const studentName = row.display_name || row.full_name || row.login_id;
    const kind = classifyScoreLogKind(row.game);
    const tsMs = parseSqliteEpochMs(row.created_at);
    if (cutoffMs > 0 && tsMs > 0 && tsMs < cutoffMs) continue;

    if (kind === "login") {
      events.push({
        kind: "login",
        login_id: row.login_id,
        student_name: studentName,
        student_class: row.student_class || "",
        class_number: row.class_number ?? "",
        title: `${studentName} logged in`,
        detail: "Signed in",
        score: 0,
        points_delta: 0,
        timestamp: row.created_at || "",
        _ts: tsMs
      });
      continue;
    }

    const pts = Number(row.points_awarded ?? 0);
    const score = Number(row.score ?? 0);
    const label = formatScoreLogLabel(row.game);
    const ptsText = pts !== 0 ? `${pts > 0 ? "+" : ""}${pts} coins` : "";
    const detail =
      kind === "reward"
        ? ptsText || "Coin adjustment"
        : score > 0
          ? `Score ${score.toLocaleString()}${ptsText ? ` · ${ptsText}` : ""}`
          : ptsText || "Completed stage";

    events.push({
      kind,
      login_id: row.login_id,
      student_name: studentName,
      student_class: row.student_class || "",
      class_number: row.class_number ?? "",
      title: label,
      detail,
      score,
      points_delta: pts,
      timestamp: row.created_at || "",
      _ts: tsMs
    });
  }

  for (const row of buysRes.results || []) {
    const tsMs = parseSqliteEpochMs(row.purchased_at);
    if (cutoffMs > 0 && tsMs > 0 && tsMs < cutoffMs) continue;
    const item = resolveCatalogItemMeta(row.item_id);
    const price = Number(item?.price ?? 0);
    events.push({
      kind: "shop",
      login_id: row.login_id,
      student_name: row.display_name || row.full_name || row.login_id,
      student_class: row.student_class || "",
      class_number: row.class_number ?? "",
      title: item?.name || row.item_id,
      detail: price > 0 ? `Purchased (${price.toLocaleString()} coins)` : "Purchased item",
      score: 0,
      points_delta: price > 0 ? -price : 0,
      timestamp: row.purchased_at || "",
      _ts: tsMs
    });
  }

  events.sort((a, b) => b._ts - a._ts);

  const searchFiltered = searchQuery
    ? events.filter((ev) => {
        const hay = `${ev.student_name} ${ev.login_id} ${ev.student_class} ${ev.class_number} ${ev.title} ${ev.detail}`.toLowerCase();
        return hay.includes(searchQuery);
      })
    : events;

  const activeStudentsSet = new Set();
  let gameEvents = 0;
  let loginEvents = 0;
  let shopEvents = 0;
  let rewardEvents = 0;
  let coinsAwarded = 0;

  for (const ev of searchFiltered) {
    if (ev.login_id) activeStudentsSet.add(String(ev.login_id).toLowerCase());
    if (ev.kind === "game") gameEvents += 1;
    else if (ev.kind === "login") loginEvents += 1;
    else if (ev.kind === "shop") shopEvents += 1;
    else if (ev.kind === "reward") rewardEvents += 1;
    if (ev.points_delta > 0) coinsAwarded += ev.points_delta;
  }

  const typeFiltered =
    activeType === "all" ? searchFiltered : searchFiltered.filter((ev) => ev.kind === activeType);
  const items = typeFiltered.slice(0, safeLimit).map(({ _ts, ...rest }) => rest);

  return {
    status: 200,
    body: {
      ok: true,
      classFilter: raw,
      filters: {
        type: activeType,
        days: daysNum,
        search: searchQuery,
        limit: safeLimit
      },
      summary: {
        totalEvents: searchFiltered.length,
        activeStudents: activeStudentsSet.size,
        gameEvents,
        loginEvents,
        shopEvents,
        rewardEvents,
        coinsAwarded
      },
      items
    }
  };
}

const VALID_WEEKLY_EXPORT_CLASSES = new Set(["3A", "3B", "3C", "3D", "4A", "4B", "4C", "4D", "STAFF", "ALL"]);

function toHktIsoString(rawTs, fallbackMs = 0) {
  let ms = Number(fallbackMs || 0);
  if (rawTs && !ms) {
    const str = String(rawTs).trim();
    const norm = str.includes("T") ? str : `${str.replace(" ", "T")}Z`;
    const parsed = Date.parse(norm);
    if (Number.isFinite(parsed)) ms = parsed;
  }
  if (!Number.isFinite(ms) || ms <= 0) return rawTs ? String(rawTs) : "";
  const hk = new Date(ms + 8 * 3600 * 1000);
  return `${hk.toISOString().slice(0, 19).replace("T", " ")} HKT`;
}

export async function getWeeklyClassExport(db, classParam = "4A", daysParam = 7, nowMs = Date.now()) {
  await ensureHubTables(db);
  // Ensure player_houses table exists so LEFT JOIN never fails before POH is visited
  await db
    .prepare(
      `CREATE TABLE IF NOT EXISTS player_houses (
         login_id TEXT PRIMARY KEY,
         plot_name TEXT NOT NULL DEFAULT 'Starter Flat',
         luxury_score INTEGER NOT NULL DEFAULT 150,
         likes_count INTEGER NOT NULL DEFAULT 0,
         layout_json TEXT NOT NULL,
         updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
       )`
    )
    .run();

  const rawClass = String(classParam || "4A").trim().toUpperCase();
  const normalizedClass = rawClass === "ALL CLASSES" ? "ALL" : rawClass;
  if (!VALID_WEEKLY_EXPORT_CLASSES.has(normalizedClass)) {
    return { status: 400, body: { ok: false, error: "Invalid class parameter (3A-3D, 4A-4C, staff, or All)." } };
  }

  const parsedDays = Number.parseInt(daysParam, 10);
  const days = Number.isFinite(parsedDays) ? Math.max(1, Math.min(31, parsedDays)) : 7;
  const cutoffMs = nowMs - days * 86400 * 1000;
  const cutoffUtcSql = new Date(cutoffMs).toISOString().slice(0, 19).replace("T", " ");

  let userWhere = "1 = 1";
  const userBinds = [];
  if (normalizedClass === "ALL") {
    userWhere = "COALESCE(LOWER(u.role), 'student') NOT IN ('admin', 'teacher') AND LOWER(COALESCE(u.class, '')) != 'staff'";
  } else if (normalizedClass === "STAFF") {
    userWhere = "(LOWER(COALESCE(u.class, '')) IN ('staff', 'admin') OR COALESCE(LOWER(u.role), 'student') IN ('admin', 'teacher'))";
  } else {
    userWhere = "UPPER(TRIM(COALESCE(u.class, ''))) = ?";
    userBinds.push(normalizedClass);
  }

  const [
    studentsRes,
    scoreAggRes,
    invAggRes,
    gamesRes,
    purchasesRes,
    petLogsRes,
    fishingCatchesRes,
    fishingSessionsRes,
    safariCatchesRes,
    safariSessionsRes,
    cityPlotsRes,
    houseUpdatesRes
  ] = await Promise.all([
    db
      .prepare(
        `SELECT u.class, u.class_number, u.login_id, u.display_name, u.full_name, u.role,
                COALESCE(u.points, 0) AS current_coins,
                COALESCE(p.streak_days, 0) AS streak_days, p.last_login_date,
                p.equipped_avatar, p.equipped_title, p.equipped_frame, p.equipped_background,
                p.equipped_hair, p.equipped_head, p.equipped_torso, p.equipped_legs, p.equipped_shoes, p.equipped_waist,
                p.equipped_gloves, p.equipped_neck, p.equipped_eyewear, p.equipped_facewear, p.equipped_rings,
                p.equipped_outfit, p.equipped_accessory, p.equipped_handheld, p.equipped_shoulder, p.equipped_aura,
                p.equipped_pet, p.equipped_vehicle, p.equipped_gadget,
                h.plot_name, h.luxury_score, h.likes_count
         FROM users u
         LEFT JOIN user_profiles p ON LOWER(p.login_id) = LOWER(u.login_id)
         LEFT JOIN player_houses h ON LOWER(h.login_id) = LOWER(u.login_id)
         WHERE ${userWhere}
         ORDER BY u.class ASC,
           CASE WHEN u.class_number IS NULL OR TRIM(CAST(u.class_number AS TEXT)) = '' THEN 1 ELSE 0 END ASC,
           CAST(u.class_number AS INTEGER) ASC,
           u.login_id ASC`
      )
      .bind(...userBinds)
      .all(),
    db
      .prepare(
        `SELECT LOWER(s.login_id) AS lid,
                COALESCE(SUM(s.points_awarded), 0) AS weekly_coins_earned,
                SUM(CASE WHEN s.game = '_login' THEN 1 ELSE 0 END) AS weekly_logins,
                SUM(CASE WHEN s.game != '_login' THEN 1 ELSE 0 END) AS weekly_games_played
         FROM score_logs s
         JOIN users u ON LOWER(u.login_id) = LOWER(s.login_id)
         WHERE ${userWhere} AND s.created_at >= ?
         GROUP BY LOWER(s.login_id)`
      )
      .bind(...userBinds, cutoffUtcSql)
      .all(),
    db
      .prepare(
        `SELECT LOWER(inv.login_id) AS lid,
                COUNT(*) AS weekly_items_bought
         FROM user_inventory inv
         JOIN users u ON LOWER(u.login_id) = LOWER(inv.login_id)
         WHERE ${userWhere} AND inv.purchased_at >= ?
         GROUP BY LOWER(inv.login_id)`
      )
      .bind(...userBinds, cutoffUtcSql)
      .all(),
    db
      .prepare(
        `SELECT s.created_at, u.class, u.class_number, u.display_name, u.login_id, s.game, s.score, s.points_awarded
         FROM score_logs s
         JOIN users u ON LOWER(u.login_id) = LOWER(s.login_id)
         WHERE ${userWhere} AND s.created_at >= ?
         ORDER BY s.created_at DESC, s.id DESC
         LIMIT 5000`
      )
      .bind(...userBinds, cutoffUtcSql)
      .all(),
    db
      .prepare(
        `SELECT inv.purchased_at, u.class, u.class_number, u.display_name, u.login_id, inv.item_id
         FROM user_inventory inv
         JOIN users u ON LOWER(u.login_id) = LOWER(inv.login_id)
         WHERE ${userWhere} AND inv.purchased_at >= ?
         ORDER BY inv.purchased_at DESC
         LIMIT 2000`
      )
      .bind(...userBinds, cutoffUtcSql)
      .all(),
    db
      .prepare(
        `SELECT l.created_ms, l.created_at, l.class_name, l.actor_login_id, l.actor_class_number,
                l.actor_display_name, l.item_id, l.item_name, l.coins_spent, l.xp_gained, u.class
         FROM class_pet_logs l
         JOIN users u ON LOWER(u.login_id) = LOWER(l.actor_login_id)
         WHERE ${userWhere} AND l.created_ms >= ?
         ORDER BY l.created_ms DESC, l.id DESC
         LIMIT 2000`
      )
      .bind(...userBinds, cutoffMs)
      .all(),
    db
      .prepare(
        `SELECT fc.last_caught_at, fc.fish_id, fc.location_id, fc.catch_count, fc.best_cm,
                u.class, u.class_number, u.display_name, u.login_id
         FROM fishing_catches fc
         JOIN users u ON LOWER(u.login_id) = LOWER(fc.login_id)
         WHERE ${userWhere} AND fc.last_caught_at >= ?
         ORDER BY fc.last_caught_at DESC
         LIMIT 1000`
      )
      .bind(...userBinds, cutoffUtcSql)
      .all(),
    db
      .prepare(
        `SELECT fs.updated_at, fs.started_ms, fs.location_id, fs.rod_id, fs.catches_count, fs.ended_early,
                u.class, u.class_number, u.display_name, u.login_id
         FROM fishing_sessions fs
         JOIN users u ON LOWER(u.login_id) = LOWER(fs.login_id)
         WHERE ${userWhere} AND fs.updated_at >= ?
         ORDER BY fs.updated_at DESC
         LIMIT 1000`
      )
      .bind(...userBinds, cutoffUtcSql)
      .all(),
    db
      .prepare(
        `SELECT sd.first_caught_at, sd.dex_id, sd.biome_id, sd.is_shiny, sd.catch_count,
                u.class, u.class_number, u.display_name, u.login_id
         FROM safari_dex sd
         JOIN users u ON LOWER(u.login_id) = LOWER(sd.login_id)
         WHERE ${userWhere} AND sd.first_caught_at >= ?
         ORDER BY sd.first_caught_at DESC
         LIMIT 1000`
      )
      .bind(...userBinds, cutoffUtcSql)
      .all(),
    db
      .prepare(
        `SELECT ss.updated_at, ss.started_ms, ss.balls_left, ss.steps_left, ss.active,
                u.class, u.class_number, u.display_name, u.login_id
         FROM safari_sessions ss
         JOIN users u ON LOWER(u.login_id) = LOWER(ss.login_id)
         WHERE ${userWhere} AND ss.updated_at >= ?
         ORDER BY ss.updated_at DESC
         LIMIT 1000`
      )
      .bind(...userBinds, cutoffUtcSql)
      .all(),
    db
      .prepare(
        `SELECT cp.plot_id, cp.purchased_at, cp.updated_at, cp.house_blueprint,
                u.class, u.class_number, u.display_name, u.login_id
         FROM city_plots cp
         JOIN users u ON LOWER(u.login_id) = LOWER(cp.owner_login_id)
         WHERE ${userWhere} AND (cp.purchased_at >= ? OR cp.updated_at >= ?)
         ORDER BY cp.updated_at DESC
         LIMIT 1000`
      )
      .bind(...userBinds, cutoffUtcSql, cutoffUtcSql)
      .all(),
    db
      .prepare(
        `SELECT h.updated_at, h.plot_name, h.luxury_score, h.likes_count,
                u.class, u.class_number, u.display_name, u.login_id
         FROM player_houses h
         JOIN users u ON LOWER(u.login_id) = LOWER(h.login_id)
         WHERE ${userWhere} AND h.updated_at >= ?
         ORDER BY h.updated_at DESC
         LIMIT 1000`
      )
      .bind(...userBinds, cutoffUtcSql)
      .all()
  ]);

  const scoreAggMap = new Map();
  for (const r of scoreAggRes.results || []) {
    scoreAggMap.set(r.lid, {
      weekly_coins_earned: Number(r.weekly_coins_earned || 0),
      weekly_logins: Number(r.weekly_logins || 0),
      weekly_games_played: Number(r.weekly_games_played || 0)
    });
  }
  const invAggMap = new Map();
  for (const r of invAggRes.results || []) {
    invAggMap.set(r.lid, Number(r.weekly_items_bought || 0));
  }

  const labelFor = (id, fallback = "") => (id ? resolveCatalogItemMeta(id)?.name || id : fallback);

  const activityCountByLogin = new Map();
  const bumpActivityCount = (loginId) => {
    const lid = String(loginId || "").toLowerCase();
    if (!lid) return;
    activityCountByLogin.set(lid, (activityCountByLogin.get(lid) || 0) + 1);
  };

  const rawActivity = [];

  for (const r of gamesRes.results || []) {
    const kind = classifyScoreLogKind(r.game);
    const category = kind === "login" ? "Login" : kind === "game" ? "Game" : "Reward";
    const title = formatScoreLogLabel(r.game);
    const score = Number(r.score ?? 0);
    const pts = Number(r.points_awarded ?? 0);
    const details =
      kind === "login"
        ? "Signed in to Arcade"
        : kind === "reward"
          ? pts !== 0
            ? `${pts > 0 ? "+" : ""}${pts} coins`
            : "Reward / adjustment"
          : score > 0
            ? `Score: ${score}`
            : "Completed session";
    bumpActivityCount(r.login_id);
    rawActivity.push({
      _ts: parseSqliteEpochMs(r.created_at),
      timestamp_hkt: toHktIsoString(r.created_at),
      class: r.class || "",
      class_number: r.class_number ?? null,
      display_name: r.display_name || "",
      login_id: r.login_id,
      category,
      action: title,
      details,
      coins_delta: pts,
      score_or_xp: score > 0 ? score : "",
      raw_id: r.game || ""
    });
  }

  for (const r of purchasesRes.results || []) {
    const meta = resolveCatalogItemMeta(r.item_id);
    const itemName = meta?.name || r.item_id;
    const price = Number(meta?.price ?? 0);
    bumpActivityCount(r.login_id);
    rawActivity.push({
      _ts: parseSqliteEpochMs(r.purchased_at),
      timestamp_hkt: toHktIsoString(r.purchased_at),
      class: r.class || "",
      class_number: r.class_number ?? null,
      display_name: r.display_name || "",
      login_id: r.login_id,
      category: "Shop",
      action: `Bought ${itemName}`,
      details: meta?.category ? `Category: ${meta.category}` : "Shop purchase",
      coins_delta: price > 0 ? -price : 0,
      score_or_xp: "",
      raw_id: r.item_id || ""
    });
  }

  for (const r of petLogsRes.results || []) {
    const coinsSpent = Number(r.coins_spent ?? 0);
    const xpGained = Number(r.xp_gained ?? 0);
    bumpActivityCount(r.actor_login_id);
    rawActivity.push({
      _ts: Number(r.created_ms || 0) || parseSqliteEpochMs(r.created_at),
      timestamp_hkt: toHktIsoString(r.created_at, r.created_ms),
      class: r.class || r.class_name || "",
      class_number: r.actor_class_number ?? null,
      display_name: r.actor_display_name || "",
      login_id: r.actor_login_id || "",
      category: "Class Pet",
      action: r.item_name || "Class Pet Care",
      details: `Pet class: ${r.class_name || ""}${xpGained ? ` · +${xpGained} XP` : ""}`,
      coins_delta: coinsSpent > 0 ? -coinsSpent : 0,
      score_or_xp: xpGained > 0 ? xpGained : "",
      raw_id: r.item_id || ""
    });
  }

  for (const r of fishingCatchesRes.results || []) {
    const fish = FISHING_FISH_BY_ID?.[r.fish_id];
    const loc = FISHING_LOCATION_BY_ID?.[r.location_id];
    const fishName = fish?.name || r.fish_id;
    const locName = loc?.name || r.location_id;
    bumpActivityCount(r.login_id);
    rawActivity.push({
      _ts: parseSqliteEpochMs(r.last_caught_at),
      timestamp_hkt: toHktIsoString(r.last_caught_at),
      class: r.class || "",
      class_number: r.class_number ?? null,
      display_name: r.display_name || "",
      login_id: r.login_id,
      category: "Fishing",
      action: `Caught ${fishName}`,
      details: `${locName} · Best: ${Number(r.best_cm || 0).toFixed(1)}cm · Total caught: ${Number(r.catch_count || 0)}`,
      coins_delta: 0,
      score_or_xp: "",
      raw_id: r.fish_id || ""
    });
  }

  for (const r of fishingSessionsRes.results || []) {
    const loc = FISHING_LOCATION_BY_ID?.[r.location_id];
    const rod = FISHING_ROD_BY_ID?.[r.rod_id];
    const locName = loc?.name || r.location_id;
    const rodName = rod?.name || r.rod_id;
    bumpActivityCount(r.login_id);
    rawActivity.push({
      _ts: parseSqliteEpochMs(r.updated_at) || Number(r.started_ms || 0),
      timestamp_hkt: toHktIsoString(r.updated_at, r.started_ms),
      class: r.class || "",
      class_number: r.class_number ?? null,
      display_name: r.display_name || "",
      login_id: r.login_id,
      category: "Fishing",
      action: `Fishing Session (${locName})`,
      details: `Rod: ${rodName} · Catches: ${Number(r.catches_count || 0)}${r.ended_early ? " · Ended early" : ""}`,
      coins_delta: 0,
      score_or_xp: Number(r.catches_count || 0) || "",
      raw_id: r.location_id || ""
    });
  }

  for (const r of safariCatchesRes.results || []) {
    const mon = SAFARI_BY_DEX_ID?.[r.dex_id];
    const monName = mon?.name || `Dex #${r.dex_id}`;
    bumpActivityCount(r.login_id);
    rawActivity.push({
      _ts: parseSqliteEpochMs(r.first_caught_at),
      timestamp_hkt: toHktIsoString(r.first_caught_at),
      class: r.class || "",
      class_number: r.class_number ?? null,
      display_name: r.display_name || "",
      login_id: r.login_id,
      category: "Safari",
      action: `Caught ${monName}${r.is_shiny ? " (Shiny)" : ""}`,
      details: `Biome: ${r.biome_id || ""} · Count: ${Number(r.catch_count || 1)}`,
      coins_delta: 0,
      score_or_xp: "",
      raw_id: String(r.dex_id ?? "")
    });
  }

  for (const r of safariSessionsRes.results || []) {
    bumpActivityCount(r.login_id);
    rawActivity.push({
      _ts: parseSqliteEpochMs(r.updated_at) || Number(r.started_ms || 0),
      timestamp_hkt: toHktIsoString(r.updated_at, r.started_ms),
      class: r.class || "",
      class_number: r.class_number ?? null,
      display_name: r.display_name || "",
      login_id: r.login_id,
      category: "Safari",
      action: "Safari Expedition",
      details: `Balls left: ${Number(r.balls_left ?? 0)} · Steps left: ${Number(r.steps_left ?? 0)} · ${r.active ? "Active" : "Finished"}`,
      coins_delta: 0,
      score_or_xp: "",
      raw_id: "safari_session"
    });
  }

  for (const r of cityPlotsRes.results || []) {
    const plot = CITY_PLOT_BY_ID?.[r.plot_id];
    const blueprint = r.house_blueprint ? HOUSE_BLUEPRINT_BY_ID?.[r.house_blueprint] : null;
    const tsStr = r.updated_at || r.purchased_at;
    bumpActivityCount(r.login_id);
    rawActivity.push({
      _ts: parseSqliteEpochMs(tsStr),
      timestamp_hkt: toHktIsoString(tsStr),
      class: r.class || "",
      class_number: r.class_number ?? null,
      display_name: r.display_name || "",
      login_id: r.login_id,
      category: "House & City",
      action: blueprint ? `Built ${blueprint.name}` : `Plot Activity (${plot?.name || r.plot_id})`,
      details: `Plot: ${plot?.name || r.plot_id}`,
      coins_delta: 0,
      score_or_xp: "",
      raw_id: r.house_blueprint || r.plot_id || ""
    });
  }

  for (const r of houseUpdatesRes.results || []) {
    bumpActivityCount(r.login_id);
    rawActivity.push({
      _ts: parseSqliteEpochMs(r.updated_at),
      timestamp_hkt: toHktIsoString(r.updated_at),
      class: r.class || "",
      class_number: r.class_number ?? null,
      display_name: r.display_name || "",
      login_id: r.login_id,
      category: "House & City",
      action: `Updated House (${r.plot_name || "Starter Flat"})`,
      details: `Luxury: ${Number(r.luxury_score || 0)} · Likes: ${Number(r.likes_count || 0)}`,
      coins_delta: 0,
      score_or_xp: Number(r.luxury_score || 0) || "",
      raw_id: "player_house"
    });
  }

  rawActivity.sort((a, b) => (b._ts || 0) - (a._ts || 0));
  const activityLog = rawActivity.map(({ _ts, ...rest }) => rest);

  const studentsSummary = (studentsRes.results || []).map((row) => {
    const lid = String(row.login_id || "").toLowerCase();
    const sAgg = scoreAggMap.get(lid) || { weekly_coins_earned: 0, weekly_logins: 0, weekly_games_played: 0 };
    return {
      class: row.class || "",
      class_number: row.class_number ?? null,
      role: row.role || "student",
      login_id: row.login_id,
      display_name: row.display_name || "",
      full_name: row.full_name || "",
      current_coins: Number(row.current_coins ?? 0),
      weekly_coins_earned: sAgg.weekly_coins_earned,
      weekly_logins: sAgg.weekly_logins,
      weekly_games_played: sAgg.weekly_games_played,
      weekly_items_bought: invAggMap.get(lid) || 0,
      weekly_total_activities: activityCountByLogin.get(lid) || 0,
      streak_days: Number(row.streak_days ?? 0),
      last_login_date: row.last_login_date || null,
      equipped_avatar: row.equipped_avatar || "rookie",
      equipped_title: row.equipped_title && row.equipped_title !== "title_none" ? labelFor(row.equipped_title, "None") : "None",
      equipped_frame: row.equipped_frame || "none",
      equipped_background: labelFor(row.equipped_background || DEFAULT_WARDROBE.background),
      equipped_hair: labelFor(row.equipped_hair || DEFAULT_WARDROBE.hair),
      equipped_head: labelFor(row.equipped_head || DEFAULT_WARDROBE.head),
      equipped_torso: labelFor(row.equipped_torso || DEFAULT_WARDROBE.torso),
      equipped_legs: labelFor(row.equipped_legs || DEFAULT_WARDROBE.legs),
      equipped_shoes: labelFor(row.equipped_shoes || DEFAULT_WARDROBE.shoes),
      equipped_waist: labelFor(row.equipped_waist || DEFAULT_WARDROBE.waist),
      equipped_gloves: labelFor(row.equipped_gloves || DEFAULT_WARDROBE.gloves),
      equipped_neck: labelFor(row.equipped_neck || DEFAULT_WARDROBE.neck),
      equipped_eyewear: labelFor(row.equipped_eyewear || DEFAULT_WARDROBE.eyewear),
      equipped_facewear: labelFor(row.equipped_facewear || DEFAULT_WARDROBE.facewear),
      equipped_rings: labelFor(row.equipped_rings || DEFAULT_WARDROBE.rings),
      equipped_outfit: labelFor(row.equipped_outfit || DEFAULT_WARDROBE.full_outfit),
      equipped_accessory: labelFor(row.equipped_accessory || DEFAULT_WARDROBE.cape),
      equipped_handheld: labelFor(row.equipped_handheld || DEFAULT_WARDROBE.handheld),
      equipped_shoulder: labelFor(row.equipped_shoulder || DEFAULT_WARDROBE.shoulder),
      equipped_aura: labelFor(row.equipped_aura || DEFAULT_WARDROBE.aura),
      equipped_pet: row.equipped_pet ? labelFor(row.equipped_pet) : null,
      equipped_vehicle: row.equipped_vehicle ? labelFor(row.equipped_vehicle) : null,
      equipped_gadget: row.equipped_gadget ? labelFor(row.equipped_gadget) : null,
      plot_name: row.plot_name || null,
      luxury_score: row.luxury_score != null ? Number(row.luxury_score) : null,
      likes_count: row.likes_count != null ? Number(row.likes_count) : null
    };
  });

  const gamesAndCoins = (gamesRes.results || []).map((r) => ({
    created_at: toHktIsoString(r.created_at),
    class_number: r.class_number ?? null,
    display_name: r.display_name || "",
    login_id: r.login_id,
    game: r.game,
    game_title: formatScoreLogLabel(r.game),
    score: Number(r.score ?? 0),
    points_awarded: Number(r.points_awarded ?? 0)
  }));

  const shopPurchases = (purchasesRes.results || []).map((r) => ({
    purchased_at: toHktIsoString(r.purchased_at),
    class_number: r.class_number ?? null,
    display_name: r.display_name || "",
    login_id: r.login_id,
    item_id: r.item_id,
    item_name: resolveCatalogItemMeta(r.item_id)?.name || r.item_id
  }));

  const petAndHouseActivity = (petLogsRes.results || []).map((r) => ({
    created_at: toHktIsoString(r.created_at, r.created_ms),
    actor_class_number: r.actor_class_number ?? null,
    actor_display_name: r.actor_display_name || "",
    item_name: r.item_name || "",
    coins_spent: Number(r.coins_spent ?? 0),
    xp_gained: Number(r.xp_gained ?? 0)
  }));

  return {
    status: 200,
    body: {
      ok: true,
      class: normalizedClass === "STAFF" ? "staff" : normalizedClass,
      days,
      generatedAtHkt: toHktIsoString(null, nowMs),
      studentsSummary,
      activityLog,
      gamesAndCoins,
      shopPurchases,
      petAndHouseActivity
    }
  };
}

function normalizeLoginAttemptKey(loginId) {
  return String(loginId || "").trim().toLowerCase();
}

export function isLoginLockoutExempt(loginId, role = "") {
  return (
    normalizeLoginAttemptKey(loginId) === "teacher" ||
    String(role || "").trim().toLowerCase() === "admin"
  );
}

async function checkAttemptBucket(db, key, nowMs) {
  const row = await db
    .prepare("SELECT attempts, first_attempt_ms, locked_until_ms FROM login_attempts WHERE key = ?")
    .bind(key)
    .first();
  if (!row) return { locked: false, retryAfterSeconds: 0 };
  if (row.locked_until_ms && row.locked_until_ms > nowMs) {
    return {
      locked: true,
      retryAfterSeconds: Math.max(1, Math.ceil((row.locked_until_ms - nowMs) / 1000))
    };
  }
  return { locked: false, retryAfterSeconds: 0 };
}

async function incrementAttemptBucket(db, key, maxAttempts, windowMs, nowMs) {
  const row = await db
    .prepare("SELECT attempts, first_attempt_ms, locked_until_ms FROM login_attempts WHERE key = ?")
    .bind(key)
    .first();

  let attempts = 1;
  let firstAttemptMs = nowMs;
  let lockedUntilMs = 0;

  if (row) {
    const windowExpired = nowMs - row.first_attempt_ms > windowMs;
    const previousLockExpired = row.locked_until_ms > 0 && row.locked_until_ms <= nowMs;
    if (!windowExpired && !previousLockExpired) {
      attempts = (row.attempts || 0) + 1;
      firstAttemptMs = row.first_attempt_ms;
    }
  }

  if (attempts >= maxAttempts) {
    lockedUntilMs = nowMs + windowMs;
  }

  await db
    .prepare(
      `INSERT INTO login_attempts (key, attempts, first_attempt_ms, locked_until_ms, updated_at)
       VALUES (?, ?, ?, ?, CURRENT_TIMESTAMP)
       ON CONFLICT(key) DO UPDATE SET
         attempts = excluded.attempts,
         first_attempt_ms = excluded.first_attempt_ms,
         locked_until_ms = excluded.locked_until_ms,
         updated_at = CURRENT_TIMESTAMP`
    )
    .bind(key, attempts, firstAttemptMs, lockedUntilMs)
    .run();

  return {
    attempts,
    locked: lockedUntilMs > nowMs,
    retryAfterSeconds: lockedUntilMs > nowMs ? Math.max(1, Math.ceil((lockedUntilMs - nowMs) / 1000)) : 0
  };
}

export async function checkLoginLockout(db, loginId, nowMsOrIgnored = Date.now(), maybeNowMs) {
  await ensureHubTables(db);
  const nowMs =
    typeof nowMsOrIgnored === "number"
      ? nowMsOrIgnored
      : typeof maybeNowMs === "number"
        ? maybeNowMs
        : Date.now();
  const key = normalizeLoginAttemptKey(loginId);
  if (!key || isLoginLockoutExempt(key)) {
    return { locked: false, scope: null, retryAfterSeconds: 0 };
  }
  const acctStatus = await checkAttemptBucket(db, key, nowMs);
  if (acctStatus.locked) {
    return { locked: true, scope: "account", retryAfterSeconds: acctStatus.retryAfterSeconds };
  }

  return { locked: false, scope: null, retryAfterSeconds: 0 };
}

export async function recordFailedLogin(db, loginId, nowMsOrIgnored = Date.now(), maybeNowMs) {
  await ensureHubTables(db);
  const nowMs =
    typeof nowMsOrIgnored === "number"
      ? nowMsOrIgnored
      : typeof maybeNowMs === "number"
        ? maybeNowMs
        : Date.now();
  const key = normalizeLoginAttemptKey(loginId);
  if (!key || isLoginLockoutExempt(key)) {
    return {
      locked: false,
      scope: null,
      retryAfterSeconds: 0,
      accountAttempts: 0
    };
  }
  const acctRes = await incrementAttemptBucket(
    db,
    key,
    ACCOUNT_LOCKOUT_MAX_ATTEMPTS,
    ACCOUNT_LOCKOUT_WINDOW_MS,
    nowMs
  );

  if (acctRes.locked) {
    return {
      locked: true,
      scope: "account",
      retryAfterSeconds: acctRes.retryAfterSeconds,
      accountAttempts: acctRes.attempts
    };
  }
  return {
    locked: false,
    scope: null,
    retryAfterSeconds: 0,
    accountAttempts: acctRes.attempts
  };
}

export async function clearAccountLoginFailures(db, loginId) {
  await ensureHubTables(db);
  const key = normalizeLoginAttemptKey(loginId);
  if (!key) return 0;
  const res = await db
    .prepare("DELETE FROM login_attempts WHERE key = ? OR key = ?")
    .bind(key, `acct:${key}`)
    .run();
  return Number(res?.meta?.changes ?? 0);
}

export async function adminUnlockLogins(db, { loginId, unlockAll } = {}) {
  await ensureHubTables(db);
  if (unlockAll === true) {
    const res = await db.prepare("DELETE FROM login_attempts").run();
    return {
      status: 200,
      body: {
        ok: true,
        scope: "all",
        clearedCount: Number(res?.meta?.changes ?? 0)
      }
    };
  }
  const key = normalizeLoginAttemptKey(loginId);
  if (!key) {
    return {
      status: 400,
      body: { ok: false, error: "Provide login_id or unlock_all: true." }
    };
  }
  const res = await db
    .prepare("DELETE FROM login_attempts WHERE key = ? OR key = ?")
    .bind(key, `acct:${key}`)
    .run();
  return {
    status: 200,
    body: {
      ok: true,
      scope: "user",
      login_id: key,
      clearedCount: Number(res?.meta?.changes ?? 0)
    }
  };
}

/* =========================================================
   ARCADE CITY: 10 LIMITED PLOTS, 24-HOUR POH & FURNISHING
   ========================================================= */

function parsePlacedItems(jsonStr, maxSlots = 12) {
  try {
    const arr = JSON.parse(jsonStr || "[]");
    if (!Array.isArray(arr)) return [];
    const seen = new Set();
    const out = [];
    for (const entry of arr) {
      const idx = Number(entry?.slotIndex);
      const id = typeof entry?.itemId === "string" ? entry.itemId.trim() : "";
      if (!Number.isInteger(idx) || idx < 0 || idx >= maxSlots || seen.has(idx)) continue;
      if (!SHOP_BY_ID[id] && !FURNITURE_BY_ID[id]) continue;
      seen.add(idx);
      out.push({ slotIndex: idx, itemId: id });
    }
    return out;
  } catch {
    return [];
  }
}

export async function getCityState(db, viewerUser, nowMs = Date.now()) {
  await ensureHubTables(db);
  const viewerRole = String(viewerUser?.role || "").trim().toLowerCase();
  const viewerCls = String(viewerUser?.class || "").trim().toUpperCase();
  const isViewerStaff = viewerRole === "admin" || viewerRole === "teacher" || viewerCls === "STAFF";
  const canSee4D = isViewerStaff || viewerCls === "4D";

  const { results } = await db
    .prepare(
      `SELECT c.plot_id, c.owner_login_id, c.purchased_at, c.house_blueprint,
              c.build_started_ms, c.build_complete_ms, c.placed_items_json,
              u.display_name, u.class, u.class_number, u.role,
              p.equipped_hair, p.equipped_head, p.equipped_torso, p.equipped_legs, p.equipped_shoes,
              p.equipped_outfit, p.equipped_accessory, p.equipped_pet, p.equipped_aura,
              EXISTS(SELECT 1 FROM user_inventory inv WHERE LOWER(inv.login_id) = LOWER(c.owner_login_id) AND inv.item_id = 'emperor_crown') AS has_crown
       FROM city_plots c
       LEFT JOIN users u ON LOWER(u.login_id) = LOWER(c.owner_login_id)
       LEFT JOIN user_profiles p ON LOWER(p.login_id) = LOWER(c.owner_login_id)`
    )
    .all();

  const pohFloraByLogin = new Map();
  if ((results || []).length > 0) {
    try {
      const pohRes = await db
        .prepare("SELECT LOWER(login_id) AS lid, layout_json FROM player_houses")
        .all();
      for (const pr of pohRes.results || []) {
        if (!pr?.lid || !pr?.layout_json) continue;
        const parsed = JSON.parse(pr.layout_json);
        const floraIds = [];
        for (const cell of parsed?.grid || []) {
          for (const placed of Object.values(cell?.items || {})) {
            const idStr = String(placed?.id || "");
            if (idStr.startsWith("gh_plant_")) {
              const num = Number(idStr.slice("gh_plant_".length));
              if (Number.isInteger(num) && num >= 1 && num <= 100 && !floraIds.includes(num)) {
                floraIds.push(num);
              }
            }
          }
        }
        if (floraIds.length > 0) pohFloraByLogin.set(pr.lid, floraIds.slice(0, 4));
      }
    } catch {
      // player_houses table may not be initialized yet
    }
  }

  const rowByPlotId = new Map();
  let myPlotCount = 0;
  for (const row of results || []) {
    const ownerCls = String(row.class || "").trim().toUpperCase();
    if (ownerCls === "4D" && !canSee4D) {
      continue;
    }
    rowByPlotId.set(row.plot_id, row);
    if (viewerUser && row.owner_login_id.toLowerCase() === viewerUser.login_id.toLowerCase()) {
      myPlotCount += 1;
    }
  }

  const plots = CITY_PLOTS.map((plotDef) => {
    const row = rowByPlotId.get(plotDef.id);
    if (!row) {
      return {
        ...plotDef,
        claimed: false,
        owner: null,
        house: null
      };
    }

    const isSelf = Boolean(viewerUser && row.owner_login_id.toLowerCase() === viewerUser.login_id.toLowerCase());
    const bp = row.house_blueprint ? HOUSE_BLUEPRINT_BY_ID[row.house_blueprint] || null : null;
    let house = null;
    if (bp) {
      const completeMs = Number(row.build_complete_ms || 0);
      const isComplete = nowMs >= completeMs;
      house = {
        blueprintId: bp.id,
        name: bp.name,
        style: bp.style,
        size: bp.size,
        slots: bp.slots,
        status: isComplete ? "complete" : "building",
        buildStartedMs: Number(row.build_started_ms || 0),
        buildCompleteMs: completeMs,
        remainingMs: isComplete ? 0 : Math.max(0, completeMs - nowMs),
        outdoorFloraIds: pohFloraByLogin.get(String(row.owner_login_id || "").toLowerCase()) || [],
        // Other users can ONLY view houses from the outside (read-only); interior items are private to the owner
        placedItems: isSelf ? parsePlacedItems(row.placed_items_json, bp.slots) : null
      };
    }

    const rawOwnerRole = String(row.role || "").trim().toLowerCase();
    const rawOwnerClass = String(row.class || "").trim();
    const isOwnerStaff = rawOwnerRole === "admin" || rawOwnerRole === "teacher" || rawOwnerClass.toUpperCase() === "STAFF";

    return {
      ...plotDef,
      claimed: true,
      owner: {
        display_name: row.display_name || "Resident",
        class: row.class || "Staff",
        class_number: row.class_number,
        role: isOwnerStaff ? "staff" : "student",
        gender: getStudentGender(row.class, row.class_number, row.role || "student"),
        equipped_hair: row.equipped_hair || DEFAULT_WARDROBE.hair,
        equipped_head: row.equipped_head || DEFAULT_WARDROBE.head,
        equipped_torso: row.equipped_torso || DEFAULT_WARDROBE.torso,
        equipped_legs: row.equipped_legs || DEFAULT_WARDROBE.legs,
        equipped_shoes: row.equipped_shoes || DEFAULT_WARDROBE.shoes,
        equipped_outfit: row.equipped_outfit || DEFAULT_WARDROBE.outfit,
        equipped_accessory: row.equipped_accessory || DEFAULT_WARDROBE.accessory,
        equipped_pet: row.equipped_pet || null,
        equipped_aura: row.equipped_aura || DEFAULT_WARDROBE.aura,
        hasEmperorCrown: Boolean(row.has_crown),
        isSelf
      },
      house
    };
  });

  const claimedCount = plots.filter((p) => p.claimed).length;
  return {
    ok: true,
    districtName: "District 1: Sunny Harbour Quarter",
    totalPlots: CITY_PLOTS.length,
    claimedCount,
    remainingPlots: Math.max(0, CITY_PLOTS.length - claimedCount),
    allSoldOut: claimedCount >= CITY_PLOTS.length,
    myPlotCount,
    maxPlotsPerStudent: MAX_PLOTS_PER_STUDENT,
    buildDurationMs: HOUSE_BUILD_DURATION_MS,
    plots,
    blueprints: HOUSE_BLUEPRINTS
  };
}

export async function buyCityPlot(db, user, plotId, nowMs = Date.now()) {
  await ensureHubTables(db);
  const plot = CITY_PLOT_BY_ID[plotId];
  if (!plot) {
    return { status: 400, body: { ok: false, error: "Invalid land plot." } };
  }

  const ownedCountRow = await db
    .prepare("SELECT COUNT(*) AS cnt FROM city_plots WHERE LOWER(owner_login_id) = LOWER(?)")
    .bind(user.login_id)
    .first();
  if ((ownedCountRow?.cnt ?? 0) >= MAX_PLOTS_PER_STUDENT) {
    return {
      status: 400,
      body: { ok: false, error: `You can own a maximum of ${MAX_PLOTS_PER_STUDENT} land plots in the city!` }
    };
  }

  // Atomically claim plot first (unique primary key prevents double-sale)
  const claim = await db
    .prepare("INSERT OR IGNORE INTO city_plots (plot_id, owner_login_id) VALUES (?, ?)")
    .bind(plot.id, user.login_id)
    .run();

  if (!claim.meta || claim.meta.changes === 0) {
    return { status: 409, body: { ok: false, error: "This land plot has already been sold!" } };
  }

  const deduct = await db
    .prepare("UPDATE users SET points = COALESCE(points, 0) - ? WHERE LOWER(login_id) = LOWER(?) AND COALESCE(points, 0) >= ?")
    .bind(plot.price, user.login_id, plot.price)
    .run();

  if (!deduct.meta || deduct.meta.changes === 0) {
    await db
      .prepare("DELETE FROM city_plots WHERE plot_id = ? AND LOWER(owner_login_id) = LOWER(?)")
      .bind(plot.id, user.login_id)
      .run();
    return { status: 400, body: { ok: false, error: "Not enough coins to buy this land plot!" } };
  }

  const [updatedUser, city] = await Promise.all([
    db.prepare("SELECT points FROM users WHERE LOWER(login_id) = LOWER(?)").bind(user.login_id).first(),
    getCityState(db, user, nowMs)
  ]);

  return {
    status: 200,
    body: {
      ok: true,
      plot,
      points: updatedUser?.points ?? 0,
      city
    }
  };
}

export async function buildHouseOnPlot(db, user, { plotId, blueprintId }, nowMs = Date.now()) {
  await ensureHubTables(db);
  const plot = CITY_PLOT_BY_ID[plotId];
  const bp = HOUSE_BLUEPRINT_BY_ID[blueprintId];
  if (!plot || !bp) {
    return { status: 400, body: { ok: false, error: "Invalid land plot or house style." } };
  }

  const row = await db
    .prepare("SELECT plot_id, owner_login_id, house_blueprint, build_started_ms, build_complete_ms, placed_items_json FROM city_plots WHERE plot_id = ? AND LOWER(owner_login_id) = LOWER(?)")
    .bind(plot.id, user.login_id)
    .first();
  if (!row) {
    return { status: 403, body: { ok: false, error: "You do not own this land plot." } };
  }

  if (HOUSE_SIZE_RANK[bp.size] > HOUSE_SIZE_RANK[plot.size]) {
    return {
      status: 400,
      body: { ok: false, error: `A ${bp.size} house does not fit on a ${plot.size} land plot.` }
    };
  }

  if (row.house_blueprint && row.build_complete_ms && nowMs < Number(row.build_complete_ms)) {
    return { status: 409, body: { ok: false, error: "A house is already under construction on this plot!" } };
  }

  const deduct = await db
    .prepare("UPDATE users SET points = COALESCE(points, 0) - ? WHERE LOWER(login_id) = LOWER(?) AND COALESCE(points, 0) >= ?")
    .bind(bp.price, user.login_id, bp.price)
    .run();

  if (!deduct.meta || deduct.meta.changes === 0) {
    return { status: 400, body: { ok: false, error: "Not enough coins to build this house!" } };
  }

  const buildCompleteMs = nowMs + HOUSE_BUILD_DURATION_MS;
  const trimmedPlaced = parsePlacedItems(row.placed_items_json, bp.slots);

  await db
    .prepare(
      `UPDATE city_plots
       SET house_blueprint = ?, build_started_ms = ?, build_complete_ms = ?,
           placed_items_json = ?, updated_at = CURRENT_TIMESTAMP
       WHERE plot_id = ? AND LOWER(owner_login_id) = LOWER(?)`
    )
    .bind(bp.id, nowMs, buildCompleteMs, JSON.stringify(trimmedPlaced), plot.id, user.login_id)
    .run();

  const [updatedUser, city] = await Promise.all([
    db.prepare("SELECT points FROM users WHERE LOWER(login_id) = LOWER(?)").bind(user.login_id).first(),
    getCityState(db, user, nowMs)
  ]);

  return {
    status: 200,
    body: {
      ok: true,
      plotId: plot.id,
      blueprint: bp,
      buildStartedMs: nowMs,
      buildCompleteMs,
      points: updatedUser?.points ?? 0,
      city
    }
  };
}

export async function updateHouseInterior(db, user, { plotId, placedItems }, nowMs = Date.now()) {
  await ensureHubTables(db);
  const plot = CITY_PLOT_BY_ID[plotId];
  if (!plot) {
    return { status: 400, body: { ok: false, error: "Invalid land plot." } };
  }

  const row = await db
    .prepare("SELECT plot_id, owner_login_id, house_blueprint, build_started_ms, build_complete_ms, placed_items_json FROM city_plots WHERE plot_id = ? AND LOWER(owner_login_id) = LOWER(?)")
    .bind(plot.id, user.login_id)
    .first();
  if (!row) {
    return { status: 403, body: { ok: false, error: "Only the house owner can furnish inside!" } };
  }

  const bp = row.house_blueprint ? HOUSE_BLUEPRINT_BY_ID[row.house_blueprint] : null;
  if (!bp) {
    return { status: 400, body: { ok: false, error: "Build a house on this plot first!" } };
  }
  if (nowMs < Number(row.build_complete_ms || 0)) {
    return { status: 409, body: { ok: false, error: "Construction takes 1 day — wait until your house finishes!" } };
  }
  if (!Array.isArray(placedItems)) {
    return { status: 400, body: { ok: false, error: "placedItems must be an array." } };
  }

  const ownedSet = new Set(await getUserOwnedIds(db, user.login_id));
  const seenSlots = new Set();
  const sanitized = [];

  for (const entry of placedItems) {
    const slotIndex = Number(entry?.slotIndex);
    const itemId = typeof entry?.itemId === "string" ? entry.itemId.trim() : "";
    if (!Number.isInteger(slotIndex) || slotIndex < 0 || slotIndex >= bp.slots || seenSlots.has(slotIndex)) {
      return { status: 400, body: { ok: false, error: "Invalid furniture slot index." } };
    }
    if (!FURNITURE_BY_ID[itemId]) {
      return { status: 400, body: { ok: false, error: "Only furniture and household appliances can be placed inside your house!" } };
    }
    if (!ownedSet.has(itemId)) {
      return { status: 403, body: { ok: false, error: "Buy this item in the shop before placing it inside!" } };
    }
    seenSlots.add(slotIndex);
    sanitized.push({ slotIndex, itemId });
  }

  await db
    .prepare("UPDATE city_plots SET placed_items_json = ?, updated_at = CURRENT_TIMESTAMP WHERE plot_id = ?")
    .bind(JSON.stringify(sanitized), plot.id)
    .run();

  const city = await getCityState(db, user, nowMs);
  return {
    status: 200,
    body: {
      ok: true,
      plotId: plot.id,
      placedItems: sanitized,
      city
    }
  };
}

/* =========================================================
   FISHING ZONE (40 Coins / 1.5 Min, 5 Locations, 3 Rods, 70 Fish)
   ========================================================= */

export async function getStudentFishDisplay(db, loginId) {
  await ensureHubTables(db);
  const { results } = await db
    .prepare(
      `SELECT fish_id, location_id, catch_count, best_cm, first_caught_at, last_caught_at
       FROM fishing_catches
       WHERE LOWER(login_id) = LOWER(?)`
    )
    .bind(loginId)
    .all();

  const byLocation = {};
  for (const loc of FISHING_LOCATIONS) {
    byLocation[loc.id] = {
      locationId: loc.id,
      name: loc.name,
      caughtUnique: 0,
      totalSpecies: FISHING_CONFIG.speciesPerLocation
    };
  }

  const rarityCounts = {};
  for (const rKey of FISHING_RARITY_ORDER) {
    rarityCounts[rKey] = { unique: 0, total: 0 };
  }

  let totalCaught = 0;
  let trophyScore = 0;
  const catches = [];

  for (const row of results || []) {
    const fishDef = FISHING_FISH_BY_ID[row.fish_id];
    if (!fishDef) continue;
    const rarityMeta = FISHING_RARITIES[fishDef.rarity] || FISHING_RARITIES.very_common;
    const locMeta = FISHING_LOCATION_BY_ID[fishDef.locationId];
    const count = Math.max(1, Number(row.catch_count || 1));
    const bestCm = Number(row.best_cm || fishDef.minCm);

    totalCaught += count;
    trophyScore += fishDef.scoreValue * count;
    if (byLocation[fishDef.locationId]) {
      byLocation[fishDef.locationId].caughtUnique += 1;
    }
    if (rarityCounts[fishDef.rarity]) {
      rarityCounts[fishDef.rarity].unique += 1;
      rarityCounts[fishDef.rarity].total += count;
    }

    catches.push({
      fishId: fishDef.id,
      name: fishDef.name,
      rarity: fishDef.rarity,
      rarityLabel: rarityMeta.label,
      rarityOrder: rarityMeta.order,
      rarityColor: rarityMeta.color,
      locationId: fishDef.locationId,
      locationName: locMeta?.name || fishDef.locationId,
      image: fishDef.image,
      fact: fishDef.fact,
      scoreValue: fishDef.scoreValue,
      catchCount: count,
      bestCm: Math.round(bestCm * 10) / 10,
      firstCaughtAt: row.first_caught_at,
      lastCaughtAt: row.last_caught_at
    });
  }

  catches.sort((a, b) => b.rarityOrder - a.rarityOrder || b.bestCm - a.bestCm || a.name.localeCompare(b.name));

  return {
    totalSpecies: FISHING_CONFIG.totalSpecies,
    uniqueCount: catches.length,
    totalCaught,
    trophyScore,
    byLocation,
    rarityCounts,
    trophies: catches.slice(0, 8),
    catches
  };
}

function formatFishingSessionRow(row, nowMs) {
  if (!row || Number(row.ended_early) === 1) return null;
  const expiresMs = Number(row.expires_ms || 0);
  if (nowMs >= expiresMs) return null;
  const pendingFish = row.pending_fish_id ? FISHING_FISH_BY_ID[row.pending_fish_id] || null : null;
  return {
    active: true,
    sessionId: row.session_id,
    locationId: row.location_id,
    rodId: row.rod_id,
    startedMs: Number(row.started_ms || 0),
    expiresMs,
    remainingMs: Math.max(0, expiresMs - nowMs),
    catchesCount: Number(row.catches_count || 0),
    pendingBite: pendingFish
      ? {
          fish: pendingFish,
          lengthCm: Number(row.pending_length_cm || pendingFish.minCm),
          rarity: FISHING_RARITIES[pendingFish.rarity] || FISHING_RARITIES.very_common
        }
      : null
  };
}

const FISHING_SESSION_COLS = "login_id, session_id, location_id, rod_id, started_ms, expires_ms, pending_fish_id, pending_length_cm, catches_count, ended_early";

export async function getFishingState(db, user, nowMs = Date.now()) {
  await ensureHubTables(db);
  const [sessionRow, ownedIds, fishDisplay] = await Promise.all([
    db.prepare(`SELECT ${FISHING_SESSION_COLS} FROM fishing_sessions WHERE LOWER(login_id) = LOWER(?)`).bind(user.login_id).first(),
    getUserOwnedIds(db, user.login_id),
    getStudentFishDisplay(db, user.login_id)
  ]);

  const ownedRodIds = FISHING_RODS.filter((r) => ownedIds.includes(r.id)).map((r) => r.id);
  const activeSession = formatFishingSessionRow(sessionRow, nowMs);

  return {
    ok: true,
    config: FISHING_CONFIG,
    activeSession,
    ownedRodIds,
    locations: FISHING_LOCATIONS,
    rods: FISHING_RODS,
    rarities: FISHING_RARITIES,
    fishCatalog: FISHING_FISH,
    fishDisplay
  };
}

export async function startFishingAdmission(db, user, { locationId, rodId } = {}, nowMs = Date.now()) {
  await ensureHubTables(db);
  const loc = FISHING_LOCATION_BY_ID[locationId] || FISHING_LOCATIONS[0];
  const ownedIds = await getUserOwnedIds(db, user.login_id);
  const ownedRods = FISHING_RODS.filter((r) => ownedIds.includes(r.id));

  if (ownedRods.length === 0) {
    return {
      status: 403,
      body: {
        ok: false,
        needsRod: true,
        error: "Buy at least one Fishing Rod (Tier 1, 2, or 3) from Mega Store before entering the Fishing Zone!"
      }
    };
  }

  let rod = rodId ? FISHING_ROD_BY_ID[rodId] : ownedRods[ownedRods.length - 1];
  if (!rod) {
    return { status: 400, body: { ok: false, error: "Invalid fishing rod selected." } };
  }
  if (!ownedIds.includes(rod.id)) {
    return {
      status: 403,
      body: {
        ok: false,
        needsRod: true,
        rodId: rod.id,
        error: `Buy "${rod.name}" from Mega Store (Tier ${rod.rodTier}) first!`
      }
    };
  }

  // If the student already has an active unexpired 1.5-minute pass, resume cleanly without double-charging!
  const existingRow = await db
    .prepare(`SELECT ${FISHING_SESSION_COLS} FROM fishing_sessions WHERE LOWER(login_id) = LOWER(?)`)
    .bind(user.login_id)
    .first();

  if (existingRow && Number(existingRow.ended_early) === 0 && nowMs < Number(existingRow.expires_ms || 0)) {
    if (locationId || rodId) {
      await db
        .prepare(
          `UPDATE fishing_sessions
           SET location_id = ?, rod_id = ?, pending_fish_id = NULL, pending_length_cm = NULL, updated_at = CURRENT_TIMESTAMP
           WHERE LOWER(login_id) = LOWER(?)`
        )
        .bind(loc.id, rod.id, user.login_id)
        .run();
    }
    const [freshUser, state] = await Promise.all([
      db.prepare("SELECT points FROM users WHERE LOWER(login_id) = LOWER(?)").bind(user.login_id).first(),
      getFishingState(db, user, nowMs)
    ]);
    return {
      status: 200,
      body: {
        ok: true,
        resumed: true,
        chargedCoins: 0,
        points: freshUser?.points ?? user.points ?? 0,
        ...state
      }
    };
  }

  const fee = FISHING_CONFIG.admissionCoins;
  const deduct = await db
    .prepare("UPDATE users SET points = COALESCE(points, 0) - ? WHERE LOWER(login_id) = LOWER(?) AND COALESCE(points, 0) >= ?")
    .bind(fee, user.login_id, fee)
    .run();

  if (!deduct.meta || deduct.meta.changes === 0) {
    return {
      status: 400,
      body: { ok: false, error: `Need ${fee} coins to buy a 1.5-minute Fishing Zone admission ticket!` }
    };
  }

  const sessionId = crypto.randomUUID();
  const expiresMs = nowMs + FISHING_CONFIG.durationMs;

  await db
    .prepare(
      `INSERT INTO fishing_sessions (
         login_id, session_id, location_id, rod_id, started_ms, expires_ms,
         pending_fish_id, pending_length_cm, catches_count, ended_early, updated_at
       ) VALUES (?, ?, ?, ?, ?, ?, NULL, NULL, 0, 0, CURRENT_TIMESTAMP)
       ON CONFLICT(login_id) DO UPDATE SET
         session_id = excluded.session_id,
         location_id = excluded.location_id,
         rod_id = excluded.rod_id,
         started_ms = excluded.started_ms,
         expires_ms = excluded.expires_ms,
         pending_fish_id = NULL,
         pending_length_cm = NULL,
         catches_count = 0,
         ended_early = 0,
         updated_at = CURRENT_TIMESTAMP`
    )
    .bind(user.login_id, sessionId, loc.id, rod.id, nowMs, expiresMs)
    .run();

  const [freshUser, state] = await Promise.all([
    db.prepare("SELECT points FROM users WHERE LOWER(login_id) = LOWER(?)").bind(user.login_id).first(),
    getFishingState(db, user, nowMs)
  ]);

  return {
    status: 200,
    body: {
      ok: true,
      resumed: false,
      chargedCoins: fee,
      points: freshUser?.points ?? 0,
      ...state
    }
  };
}

export async function selectFishingLoadout(db, user, { locationId, rodId } = {}, nowMs = Date.now()) {
  await ensureHubTables(db);
  const row = await db
    .prepare(`SELECT ${FISHING_SESSION_COLS} FROM fishing_sessions WHERE LOWER(login_id) = LOWER(?)`)
    .bind(user.login_id)
    .first();

  if (!row || Number(row.ended_early) === 1 || nowMs >= Number(row.expires_ms || 0)) {
    return { status: 409, body: { ok: false, expired: true, error: "Your 1.5-minute Fishing Zone pass has ended!" } };
  }

  let nextLocId = row.location_id;
  if (locationId) {
    if (!FISHING_LOCATION_BY_ID[locationId]) {
      return { status: 400, body: { ok: false, error: "Invalid fishing location." } };
    }
    nextLocId = locationId;
  }

  let nextRodId = row.rod_id;
  if (rodId) {
    const rod = FISHING_ROD_BY_ID[rodId];
    if (!rod) {
      return { status: 400, body: { ok: false, error: "Invalid fishing rod." } };
    }
    const ownedIds = await getUserOwnedIds(db, user.login_id);
    if (!ownedIds.includes(rod.id)) {
      return {
        status: 403,
        body: { ok: false, needsRod: true, rodId: rod.id, error: `Buy "${rod.name}" from Mega Store first!` }
      };
    }
    nextRodId = rod.id;
  }

  await db
    .prepare(
      `UPDATE fishing_sessions
       SET location_id = ?, rod_id = ?, pending_fish_id = NULL, pending_length_cm = NULL, updated_at = CURRENT_TIMESTAMP
       WHERE LOWER(login_id) = LOWER(?)`
    )
    .bind(nextLocId, nextRodId, user.login_id)
    .run();

  return { status: 200, body: await getFishingState(db, user, nowMs) };
}

export async function rollFishingBite(db, user, nowMs = Date.now()) {
  await ensureHubTables(db);
  const [row, ownedIds] = await Promise.all([
    db.prepare(`SELECT ${FISHING_SESSION_COLS} FROM fishing_sessions WHERE LOWER(login_id) = LOWER(?)`).bind(user.login_id).first(),
    getUserOwnedIds(db, user.login_id)
  ]);

  if (!row || Number(row.ended_early) === 1 || nowMs >= Number(row.expires_ms || 0)) {
    return { status: 409, body: { ok: false, expired: true, error: "Time's up! Returning to your Profile Fish Display." } };
  }

  const ownedRods = FISHING_RODS.filter((r) => ownedIds.includes(r.id));
  if (ownedRods.length === 0) {
    return { status: 403, body: { ok: false, needsRod: true, error: "Own a Fishing Rod from Mega Store to cast!" } };
  }
  const activeRod = ownedIds.includes(row.rod_id) ? FISHING_ROD_BY_ID[row.rod_id] : ownedRods[0];

  const picked = rollExclusiveFishForLocation(row.location_id, activeRod.id);
  if (!picked || !picked.fish || picked.fish.locationId !== row.location_id) {
    return { status: 500, body: { ok: false, error: "Failed to roll fish for location." } };
  }

  await db
    .prepare(
      `UPDATE fishing_sessions
       SET rod_id = ?, pending_fish_id = ?, pending_length_cm = ?, updated_at = CURRENT_TIMESTAMP
       WHERE LOWER(login_id) = LOWER(?)`
    )
    .bind(activeRod.id, picked.fish.id, picked.lengthCm, user.login_id)
    .run();

  const rarity = FISHING_RARITIES[picked.fish.rarity] || FISHING_RARITIES.very_common;
  return {
    status: 200,
    body: {
      ok: true,
      bite: {
        fish: picked.fish,
        lengthCm: picked.lengthCm,
        rarity,
        rod: activeRod
      },
      remainingMs: Math.max(0, Number(row.expires_ms) - nowMs)
    }
  };
}

export async function catchFishingBite(db, user, { escaped = false } = {}, nowMs = Date.now()) {
  await ensureHubTables(db);
  const row = await db
    .prepare(`SELECT ${FISHING_SESSION_COLS} FROM fishing_sessions WHERE LOWER(login_id) = LOWER(?)`)
    .bind(user.login_id)
    .first();

  if (!row || Number(row.ended_early) === 1 || nowMs > Number(row.expires_ms || 0) + FISHING_CONFIG.catchGraceMs) {
    return { status: 409, body: { ok: false, expired: true, error: "Session expired! Returning to your Profile Fish Display." } };
  }

  if (!row.pending_fish_id) {
    return { status: 409, body: { ok: false, error: "No fish currently hooked." } };
  }

  const fishId = row.pending_fish_id;
  const lengthCm = Number(row.pending_length_cm || 10);

  // Atomically clear pending hook so the same bite cannot be double-claimed
  const cleared = await db
    .prepare(
      `UPDATE fishing_sessions
       SET pending_fish_id = NULL, pending_length_cm = NULL, updated_at = CURRENT_TIMESTAMP
       WHERE LOWER(login_id) = LOWER(?) AND pending_fish_id = ?`
    )
    .bind(user.login_id, fishId)
    .run();

  if (!cleared.meta || cleared.meta.changes === 0) {
    return { status: 409, body: { ok: false, error: "Bite already resolved." } };
  }

  const remainingMs = Math.max(0, Number(row.expires_ms) - nowMs);
  if (escaped) {
    return { status: 200, body: { ok: true, escaped: true, remainingMs } };
  }

  const fishDef = FISHING_FISH_BY_ID[fishId];
  if (!fishDef || fishDef.locationId !== row.location_id) {
    return { status: 400, body: { ok: false, error: "Fish does not match active location." } };
  }

  const prevCatch = await db
    .prepare("SELECT catch_count, best_cm FROM fishing_catches WHERE LOWER(login_id) = LOWER(?) AND fish_id = ?")
    .bind(user.login_id, fishDef.id)
    .first();

  const isNewSpecies = !prevCatch;
  const isNewRecord = !prevCatch || lengthCm > Number(prevCatch.best_cm || 0);

  await db.batch([
    db
      .prepare(
        `INSERT INTO fishing_catches (login_id, fish_id, location_id, catch_count, best_cm, first_caught_at, last_caught_at)
         VALUES (?, ?, ?, 1, ?, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
         ON CONFLICT(login_id, fish_id) DO UPDATE SET
           catch_count = fishing_catches.catch_count + 1,
           best_cm = MAX(fishing_catches.best_cm, excluded.best_cm),
           last_caught_at = CURRENT_TIMESTAMP`
      )
      .bind(user.login_id, fishDef.id, fishDef.locationId, lengthCm),
    db
      .prepare(
        `UPDATE fishing_sessions
         SET catches_count = catches_count + 1, updated_at = CURRENT_TIMESTAMP
         WHERE LOWER(login_id) = LOWER(?)`
      )
      .bind(user.login_id)
  ]);

  const fishDisplay = await getStudentFishDisplay(db, user.login_id);
  return {
    status: 200,
    body: {
      ok: true,
      escaped: false,
      caught: {
        ...fishDef,
        rarityLabel: FISHING_RARITIES[fishDef.rarity]?.label || fishDef.rarity,
        rarityColor: FISHING_RARITIES[fishDef.rarity]?.color || "#38bdf8",
        locationName: FISHING_LOCATION_BY_ID[fishDef.locationId]?.name || fishDef.locationId,
        lengthCm
      },
      isNewSpecies,
      isNewRecord,
      catchesCount: Number(row.catches_count || 0) + 1,
      remainingMs,
      fishDisplay
    }
  };
}

export async function finishFishingSession(db, user) {
  await ensureHubTables(db);
  await db
    .prepare(
      `UPDATE fishing_sessions
       SET ended_early = 1, pending_fish_id = NULL, pending_length_cm = NULL, updated_at = CURRENT_TIMESTAMP
       WHERE LOWER(login_id) = LOWER(?)`
    )
    .bind(user.login_id)
    .run();

  const fishDisplay = await getStudentFishDisplay(db, user.login_id);
  return { status: 200, body: { ok: true, fishDisplay } };
}

/* =========================================================
   SHARED CLASS PET (TAMAGOTCHI) — WHOLE CLASS CARES TOGETHER
   ========================================================= */

function clampVital(val) {
  return Math.round(Math.max(0, Math.min(100, Number(val) || 0)) * 10) / 10;
}

function derivePetMood(row) {
  const hunger = Number(row.hunger ?? 80);
  const happiness = Number(row.happiness ?? 80);
  const energy = Number(row.energy ?? 80);
  const minVal = Math.min(hunger, happiness, energy);
  const avgVal = (hunger + happiness + energy) / 3;
  if (avgVal >= 82 && minVal >= 65) return { id: "ecstatic", label: "Radiant & Thriving!", icon: "sparkle", emoji: "" };
  if (hunger < 40) return { id: "hungry", label: "Hungry — Craving Siu Mai!", icon: "hunger", emoji: "" };
  if (energy < 40) return { id: "sleepy", label: "Low Energy — Needs Bubble Tea!", icon: "energy", emoji: "" };
  if (happiness < 40) return { id: "lonely", label: "Bored — Wants Rubber Chicken!", icon: "lonely", emoji: "" };
  return { id: "happy", label: "Cozy & Happy", icon: "happiness", emoji: "" };
}

async function autoUnlockPiggyMilestones(db, className, piggyBank, nowMs) {
  const unlockable = [
    ...CLASS_PET_HABITATS.filter((h) => h.cost > 0 && piggyBank >= h.cost),
    ...CLASS_PET_COSTUMES.filter((c) => c.cost > 0 && piggyBank >= c.cost)
  ];
  const existingRes = await db
    .prepare("SELECT item_id FROM class_pet_unlocks WHERE class_name = ?")
    .bind(className)
    .all();
  const existing = new Set((existingRes.results || []).map((r) => r.item_id));
  const newlyUnlocked = [];

  for (const item of unlockable) {
    if (!existing.has(item.id)) {
      await db
        .prepare("INSERT OR IGNORE INTO class_pet_unlocks (class_name, item_id, unlocked_at) VALUES (?, ?, ?)")
        .bind(className, item.id, nowMs)
        .run();
      newlyUnlocked.push(item);
    }
  }
  return newlyUnlocked;
}

async function awardWeeklyBestCarer(db, className, targetWeekKey, nowMs) {
  const top = await db
    .prepare(
      `SELECT login_id, display_name, care_points
       FROM pet_weekly_care
       WHERE week_key = ? AND class_name = ? AND awarded = 0 AND care_points > 0
       ORDER BY care_points DESC, login_id ASC
       LIMIT 1`
    )
    .bind(targetWeekKey, className)
    .first();

  if (!top) return null;

  const bonus = CLASS_PET_CONFIG.weeklyWinnerBonusCoins || 20;
  await db.batch([
    db
      .prepare("UPDATE pet_weekly_care SET awarded = 1 WHERE week_key = ? AND class_name = ?")
      .bind(targetWeekKey, className),
    db
      .prepare("UPDATE users SET points = COALESCE(points, 0) + ? WHERE LOWER(login_id) = LOWER(?)")
      .bind(bonus, top.login_id),
    db
      .prepare(
        `INSERT OR REPLACE INTO pet_weekly_winners (week_key, class_name, login_id, display_name, care_points, bonus_coins, crowned_at)
         VALUES (?, ?, ?, ?, ?, ?, ?)`
      )
      .bind(targetWeekKey, className, top.login_id, top.display_name, Number(top.care_points || 0), bonus, nowMs),
    db
      .prepare("INSERT OR IGNORE INTO score_logs (login_id, game, score, points_awarded, run_id) VALUES (?, 'class_pet_weekly', ?, ?, ?)")
      .bind(top.login_id, Number(top.care_points || 0), bonus, `pet-weekly-${className}-${targetWeekKey}`),
    db
      .prepare(
        `INSERT INTO class_pet_logs (
           class_name, actor_login_id, actor_display_name, actor_class_number,
           item_id, item_name, coins_spent, xp_gained, created_ms
         ) VALUES (?, ?, ?, NULL, 'weekly_crown', ?, 0, 0, ?)`
      )
      .bind(
        className,
        top.login_id,
        top.display_name,
        `Best Carer of the Week (${top.care_points} Care Pts, +${bonus} Coins!)`,
        nowMs
      )
  ]);

  return {
    weekKey: targetWeekKey,
    loginId: top.login_id,
    displayName: top.display_name,
    carePoints: Number(top.care_points || 0),
    bonusCoins: bonus
  };
}

async function settlePreviousWeekIfNeeded(db, className, nowMs) {
  const currentWeek = getHktIsoWeekKey(nowMs);
  const pendingWeeks = await db
    .prepare(
      `SELECT DISTINCT week_key
       FROM pet_weekly_care
       WHERE class_name = ? AND awarded = 0 AND week_key < ?
       ORDER BY week_key ASC`
    )
    .bind(className, currentWeek)
    .all();

  for (const row of pendingWeeks.results || []) {
    await awardWeeklyBestCarer(db, className, row.week_key, nowMs);
  }
}

async function incrementWeeklyCarePoints(db, { className, user, coins, nowMs }) {
  const delta = Math.max(0, Math.floor(Number(coins) || 0));
  if (delta <= 0) return;
  const weekKey = getHktIsoWeekKey(nowMs);
  await db
    .prepare(
      `INSERT INTO pet_weekly_care (week_key, class_name, login_id, display_name, care_points, awarded)
       VALUES (?, ?, ?, ?, ?, 0)
       ON CONFLICT(week_key, class_name, login_id) DO UPDATE SET
         display_name = excluded.display_name,
         care_points = pet_weekly_care.care_points + excluded.care_points`
    )
    .bind(weekKey, className, user.login_id, user.display_name || user.login_id, delta)
    .run();
}

async function ensureAndDecayClassPet(db, className, nowMs) {
  const def = CLASS_PET_DEFAULTS[className] || CLASS_PET_DEFAULTS["4A"];
  await db
    .prepare(
      `INSERT OR IGNORE INTO class_pets (
         class_name, pet_name, stage, xp, hunger, thirst, happiness, energy, cleanliness,
         piggy_bank, equipped_habitat, equipped_costume, total_cares, last_decay_ms
       ) VALUES (?, ?, 1, 0, 80, 80, 80, 80, 80, 0, 'box_fort', 'none', 0, ?)`
    )
    .bind(className, def.petName, nowMs)
    .run();

  const row = await db
    .prepare(
      `SELECT class_name, pet_name, stage, xp, hunger, thirst, happiness, energy, cleanliness,
              piggy_bank, equipped_habitat, equipped_costume, total_cares, last_decay_ms
       FROM class_pets WHERE class_name = ?`
    )
    .bind(className)
    .first();
  const elapsedHours = Math.max(0, (nowMs - Number(row.last_decay_ms || nowMs)) / 3_600_000);
  const decay = CLASS_PET_CONFIG.decayPerHour;

  const hunger = clampVital(Number(row.hunger ?? 80) - elapsedHours * decay.hunger);
  const happiness = clampVital(Number(row.happiness ?? 80) - elapsedHours * decay.happiness);
  const energy = clampVital(Number(row.energy ?? 80) - elapsedHours * decay.energy);
  const stageInfo = getPetStageForXp(row.xp);

  if (elapsedHours >= 0.02 || Number(row.stage || 1) !== stageInfo.stage) {
    await db
      .prepare(
        `UPDATE class_pets
         SET stage = ?, hunger = ?, happiness = ?, energy = ?, last_decay_ms = ?, updated_at = CURRENT_TIMESTAMP
         WHERE class_name = ?`
      )
      .bind(stageInfo.stage, hunger, happiness, energy, nowMs, className)
      .run();
  }

  return {
    ...row,
    stage: stageInfo.stage,
    hunger,
    happiness,
    energy,
    piggy_bank: Number(row.piggy_bank || 0),
    equipped_habitat: CLASS_PET_HABITAT_BY_ID[row.equipped_habitat] ? row.equipped_habitat : "box_fort",
    equipped_costume: CLASS_PET_COSTUME_BY_ID[row.equipped_costume] ? row.equipped_costume : "none",
    last_decay_ms: elapsedHours >= 0.02 ? nowMs : Number(row.last_decay_ms || nowMs)
  };
}

export async function getClassPetState(db, user, requestedClass = null, nowMs = Date.now()) {
  await ensureHubTables(db);
  const isAdmin = ["admin", "teacher"].includes((user.role || "").toLowerCase());
  const className = isAdmin && requestedClass ? normalizePetClassKey(requestedClass) : normalizePetClassKey(user.class);
  const rivalClass = getRivalClassKey(className);
  const weekKey = getHktIsoWeekKey(nowMs);

  await settlePreviousWeekIfNeeded(db, className, nowMs);
  const [petRow, rivalRow] = await Promise.all([
    ensureAndDecayClassPet(db, className, nowMs),
    ensureAndDecayClassPet(db, rivalClass, nowMs)
  ]);

  await autoUnlockPiggyMilestones(db, className, petRow.piggy_bank, nowMs);

  const [logsRes, unlocksRes, weeklyBoardRes, lastWinnerRes, lastFreeRes] = await Promise.all([
    db
      .prepare(
        `SELECT l.id, l.actor_display_name, l.actor_class_number, l.item_id, l.item_name, l.coins_spent, l.xp_gained, l.created_at,
                u.class AS actor_class, p.equipped_pet, p.equipped_hair, p.equipped_outfit, p.equipped_accessory,
                EXISTS(SELECT 1 FROM user_inventory inv WHERE LOWER(inv.login_id) = LOWER(l.actor_login_id) AND inv.item_id = 'emperor_crown') AS has_crown
         FROM class_pet_logs l
         LEFT JOIN users u ON LOWER(u.login_id) = LOWER(l.actor_login_id)
         LEFT JOIN user_profiles p ON LOWER(p.login_id) = LOWER(l.actor_login_id)
         WHERE l.class_name = ?
         ORDER BY l.created_ms DESC, l.id DESC
         LIMIT 20`
      )
      .bind(className)
      .all(),
    db.prepare("SELECT item_id FROM class_pet_unlocks WHERE class_name = ?").bind(className).all(),
    db
      .prepare(
        `SELECT w.login_id, w.display_name, w.care_points, w.awarded,
                u.class AS student_class, u.class_number, p.equipped_pet, p.equipped_hair, p.equipped_outfit, p.equipped_accessory,
                EXISTS(SELECT 1 FROM user_inventory inv WHERE LOWER(inv.login_id) = LOWER(w.login_id) AND inv.item_id = 'emperor_crown') AS has_crown
         FROM pet_weekly_care w
         LEFT JOIN users u ON LOWER(u.login_id) = LOWER(w.login_id)
         LEFT JOIN user_profiles p ON LOWER(p.login_id) = LOWER(w.login_id)
         WHERE w.week_key = ? AND w.class_name = ? AND w.care_points > 0
         ORDER BY w.care_points DESC, w.login_id ASC
         LIMIT 6`
      )
      .bind(weekKey, className)
      .all(),
    db
      .prepare(
        `SELECT week_key, login_id, display_name, care_points, bonus_coins, crowned_at
         FROM pet_weekly_winners
         WHERE class_name = ?
         ORDER BY crowned_at DESC
         LIMIT 1`
      )
      .bind(className)
      .first(),
    db
      .prepare(
        `SELECT created_ms FROM class_pet_logs
         WHERE LOWER(actor_login_id) = LOWER(?) AND coins_spent = 0 AND item_id IN ('pet_water', 'pet_pat')
         ORDER BY id DESC LIMIT 1`
      )
      .bind(user.login_id)
      .first()
  ]);

  const unlockedSet = new Set(["box_fort", "none"]);
  for (const r of unlocksRes.results || []) {
    unlockedSet.add(r.item_id);
  }

  const stageInfo = getPetStageForXp(petRow.xp);
  const rivalStageInfo = getPetStageForXp(rivalRow.xp);
  const secretStageSprite = "/hub/assets/pet/stage_secret.png?v=4";
  const publicStageInfo = {
    ...stageInfo,
    nextStage: stageInfo.nextStage
      ? {
          stage: stageInfo.nextStage.stage,
          minXp: stageInfo.nextStage.minXp,
          title: "???",
          isSecret: true
        }
      : null
  };
  const publicRivalStageInfo =
    rivalStageInfo.stage > stageInfo.stage
      ? {
          stage: rivalStageInfo.stage,
          id: `secret_${rivalStageInfo.stage}`,
          title: "???",
          minXp: rivalStageInfo.minXp,
          idleSprite: secretStageSprite,
          happySprite: secretStageSprite,
          spriteSheet: "",
          isSecret: true,
          xp: rivalStageInfo.xp,
          progressPct: rivalStageInfo.progressPct
        }
      : {
          ...rivalStageInfo,
          nextStage: null
        };
  const publicStages = CLASS_PET_STAGES.map((st) =>
    st.stage > stageInfo.stage
      ? {
          stage: st.stage,
          id: `secret_${st.stage}`,
          title: "???",
          minXp: st.minXp,
          idleSprite: secretStageSprite,
          happySprite: secretStageSprite,
          spriteSheet: "",
          isSecret: true,
          desc: "Secret evolution — keep caring together to discover!"
        }
      : st
  );
  const mood = derivePetMood(petRow);
  const rivalMood = derivePetMood(rivalRow);
  const isSoggy =
    petRow.equipped_habitat === "box_fort" &&
    Math.min(petRow.hunger, petRow.happiness, petRow.energy) < 40;

  const lastFreeMs = Number(lastFreeRes?.created_ms || 0);
  const freeCooldownMs = lastFreeMs > 0 ? Math.max(0, CLASS_PET_CONFIG.freeActionCooldownMs - (nowMs - lastFreeMs)) : 0;
  const topWeeklyCarers = (weeklyBoardRes.results || []).map((r) => ({
    display_name: r.display_name,
    care_points: Number(r.care_points || 0),
    awarded: Number(r.awarded || 0),
    class: r.student_class || className,
    class_number: r.class_number ?? null,
    gender: getStudentGender(r.student_class || className, r.class_number, "student"),
    equipped_pet: r.equipped_pet || null,
    equipped_hair: resolveWardrobeItemId(r.equipped_hair) || DEFAULT_WARDROBE.hair,
    equipped_outfit: resolveWardrobeItemId(r.equipped_outfit) || DEFAULT_WARDROBE.full_outfit,
    equipped_accessory: resolveWardrobeItemId(r.equipped_accessory) || DEFAULT_WARDROBE.cape,
    hasEmperorCrown: Boolean(r.has_crown)
  }));
  const weeklyLeader = topWeeklyCarers[0] || null;

  return {
    ok: true,
    className,
    weekKey,
    canSwitchClass: isAdmin,
    isAdmin,
    pet: {
      className,
      petName: petRow.pet_name,
      speciesTitle: (CLASS_PET_DEFAULTS[className] || CLASS_PET_DEFAULTS["4A"]).speciesTitle,
      xp: Number(petRow.xp || 0),
      stage: publicStageInfo,
      mood,
      isSoggy,
      piggyBank: Number(petRow.piggy_bank || 0),
      equippedHabitat: petRow.equipped_habitat,
      equippedCostume: petRow.equipped_costume,
      vitals: {
        hunger: Math.round(petRow.hunger),
        happiness: Math.round(petRow.happiness),
        energy: Math.round(petRow.energy)
      },
      totalCares: Number(petRow.total_cares || 0)
    },
    rivalPet: {
      className: rivalClass,
      petName: rivalRow.pet_name,
      xp: Number(rivalRow.xp || 0),
      stage: publicRivalStageInfo,
      mood: rivalMood,
      piggyBank: Number(rivalRow.piggy_bank || 0),
      equippedHabitat: rivalRow.equipped_habitat,
      equippedCostume: rivalRow.equipped_costume
    },
    unlockedIds: Array.from(unlockedSet),
    weeklyLeader,
    topWeeklyCarers,
    lastWeekWinner: lastWinnerRes
      ? {
          weekKey: lastWinnerRes.week_key,
          loginId: lastWinnerRes.login_id,
          displayName: lastWinnerRes.display_name,
          carePoints: Number(lastWinnerRes.care_points || 0),
          bonusCoins: Number(lastWinnerRes.bonus_coins || 20)
        }
      : null,
    freeCooldownMs,
    items: CLASS_PET_ITEMS,
    habitats: CLASS_PET_HABITATS,
    costumes: CLASS_PET_COSTUMES,
    stages: publicStages,
    curriculum: CLASS_PET_CURRICULUM[className] || CLASS_PET_CURRICULUM["4A"],
    recentLogs: (logsRes.results || []).map((r) => ({
      id: r.id,
      actor_display_name: r.actor_display_name,
      actor_class: r.actor_class || className,
      actor_class_number: r.actor_class_number ?? null,
      gender: getStudentGender(r.actor_class || className, r.actor_class_number, "student"),
      equipped_pet: r.equipped_pet || null,
      equipped_hair: resolveWardrobeItemId(r.equipped_hair) || DEFAULT_WARDROBE.hair,
      equipped_outfit: resolveWardrobeItemId(r.equipped_outfit) || DEFAULT_WARDROBE.full_outfit,
      equipped_accessory: resolveWardrobeItemId(r.equipped_accessory) || DEFAULT_WARDROBE.cape,
      hasEmperorCrown: Boolean(r.has_crown),
      item_id: r.item_id,
      item_name: r.item_name,
      coins_spent: Number(r.coins_spent || 0),
      xp_gained: Number(r.xp_gained || 0),
      created_at: r.created_at
    }))
  };
}

export async function careForClassPet(db, user, { itemId, className: reqClass } = {}, nowMs = Date.now()) {
  await ensureHubTables(db);
  const item = CLASS_PET_ITEM_BY_ID[itemId];
  if (!item) {
    return { status: 400, body: { ok: false, error: "Invalid pet care item." } };
  }

  const isAdmin = ["admin", "teacher"].includes((user.role || "").toLowerCase());
  const className = isAdmin && reqClass ? normalizePetClassKey(reqClass) : normalizePetClassKey(user.class);

  if (item.isFree) {
    const lastFree = await db
      .prepare(
        `SELECT created_ms FROM class_pet_logs
         WHERE LOWER(actor_login_id) = LOWER(?) AND coins_spent = 0 AND item_id IN ('pet_water', 'pet_pat')
         ORDER BY id DESC LIMIT 1`
      )
      .bind(user.login_id)
      .first();
    const elapsed = nowMs - Number(lastFree?.created_ms || 0);
    if (!isStaffViewer(user) && lastFree && elapsed < CLASS_PET_CONFIG.freeActionCooldownMs) {
      const retryAfterSeconds = Math.max(1, Math.ceil((CLASS_PET_CONFIG.freeActionCooldownMs - elapsed) / 1000));
      return {
        status: 429,
        body: {
          ok: false,
          cooldown: true,
          retryAfterSeconds,
          error: `Wait ${retryAfterSeconds}s before giving another free water/pat action!`
        }
      };
    }
  } else {
    const deduct = await db
      .prepare("UPDATE users SET points = COALESCE(points, 0) - ? WHERE LOWER(login_id) = LOWER(?) AND COALESCE(points, 0) >= ?")
      .bind(item.price, user.login_id, item.price)
      .run();
    if (!deduct.meta || deduct.meta.changes === 0) {
      return { status: 400, body: { ok: false, error: `Need ${item.price} coins for ${item.name}! (Water & Head Pat are FREE!)` } };
    }
  }

  const before = await ensureAndDecayClassPet(db, className, nowMs);
  const beforeStage = getPetStageForXp(before.xp).stage;

  const eff = item.effects || {};
  const nextHunger = item.maxAll ? 100 : clampVital(before.hunger + (eff.hunger || 0));
  const nextHappiness = item.maxAll ? 100 : clampVital(before.happiness + (eff.happiness || 0));
  const nextEnergy = item.maxAll ? 100 : clampVital(before.energy + (eff.energy || 0));
  const nextXp = Number(before.xp || 0) + Number(item.xp || 5);
  const afterStage = getPetStageForXp(nextXp).stage;

  await db.batch([
    db
      .prepare(
        `UPDATE class_pets
         SET stage = ?, xp = ?, hunger = ?, happiness = ?, energy = ?,
             total_cares = total_cares + 1, last_decay_ms = ?, updated_at = CURRENT_TIMESTAMP
         WHERE class_name = ?`
      )
      .bind(afterStage, nextXp, nextHunger, nextHappiness, nextEnergy, nowMs, className),
    db
      .prepare(
        `INSERT INTO class_pet_logs (
           class_name, actor_login_id, actor_display_name, actor_class_number,
           item_id, item_name, coins_spent, xp_gained, created_ms
         ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
      )
      .bind(
        className,
        user.login_id,
        user.display_name || user.login_id,
        user.class_number ?? null,
        item.id,
        item.name,
        item.price,
        item.xp,
        nowMs
      )
  ]);

  if (!item.isFree && item.price > 0) {
    await incrementWeeklyCarePoints(db, { className, user, coins: item.price, nowMs });
  }

  const [freshUser, state] = await Promise.all([
    db.prepare("SELECT points FROM users WHERE LOWER(login_id) = LOWER(?)").bind(user.login_id).first(),
    getClassPetState(db, user, className, nowMs)
  ]);

  return {
    status: 200,
    body: {
      ok: true,
      item,
      points: freshUser?.points ?? user.points ?? 0,
      evolved: afterStage > beforeStage,
      ...state
    }
  };
}

export async function donateToClassPetPiggyBank(db, user, { amount, className: reqClass } = {}, nowMs = Date.now()) {
  await ensureHubTables(db);
  const coins = Math.floor(Number(amount));
  if (!Number.isFinite(coins) || coins < 1 || coins > 5000) {
    return { status: 400, body: { ok: false, error: "Donate between 1 and 5,000 coins." } };
  }

  const isAdmin = ["admin", "teacher"].includes((user.role || "").toLowerCase());
  const className = isAdmin && reqClass ? normalizePetClassKey(reqClass) : normalizePetClassKey(user.class);

  const deduct = await db
    .prepare("UPDATE users SET points = COALESCE(points, 0) - ? WHERE LOWER(login_id) = LOWER(?) AND COALESCE(points, 0) >= ?")
    .bind(coins, user.login_id, coins)
    .run();
  if (!deduct.meta || deduct.meta.changes === 0) {
    return { status: 400, body: { ok: false, error: `Not enough coins to donate ${coins} coins.` } };
  }

  const before = await ensureAndDecayClassPet(db, className, nowMs);
  const nextPiggy = Number(before.piggy_bank || 0) + coins;

  await db.batch([
    db
      .prepare("UPDATE class_pets SET piggy_bank = ?, updated_at = CURRENT_TIMESTAMP WHERE class_name = ?")
      .bind(nextPiggy, className),
    db
      .prepare(
        `INSERT INTO class_pet_logs (
           class_name, actor_login_id, actor_display_name, actor_class_number,
           item_id, item_name, coins_spent, xp_gained, created_ms
         ) VALUES (?, ?, ?, ?, 'piggy_donate', ?, ?, 0, ?)`
      )
      .bind(
        className,
        user.login_id,
        user.display_name || user.login_id,
        user.class_number ?? null,
        `Donated ${coins} coins to the Class Piggy Bank!`,
        coins,
        nowMs
      )
  ]);

  await incrementWeeklyCarePoints(db, { className, user, coins, nowMs });
  const newlyUnlocked = await autoUnlockPiggyMilestones(db, className, nextPiggy, nowMs);

  for (const u of newlyUnlocked) {
    await db
      .prepare(
        `INSERT INTO class_pet_logs (
           class_name, actor_login_id, actor_display_name, actor_class_number,
           item_id, item_name, coins_spent, xp_gained, created_ms
         ) VALUES (?, ?, ?, ?, 'unlock', ?, 0, 0, ?)`
      )
      .bind(
        className,
        user.login_id,
        user.display_name || user.login_id,
        user.class_number ?? null,
        `Unlocked ${u.name}!`,
        nowMs
      )
      .run();
  }

  const [freshUser, state] = await Promise.all([
    db.prepare("SELECT points FROM users WHERE LOWER(login_id) = LOWER(?)").bind(user.login_id).first(),
    getClassPetState(db, user, className, nowMs)
  ]);

  return {
    status: 200,
    body: {
      ok: true,
      donated: coins,
      newlyUnlocked,
      points: freshUser?.points ?? user.points ?? 0,
      ...state
    }
  };
}

export async function equipClassPetCosmetic(db, user, { habitatId, costumeId, className: reqClass } = {}, nowMs = Date.now()) {
  await ensureHubTables(db);
  const isAdmin = ["admin", "teacher"].includes((user.role || "").toLowerCase());
  const className = isAdmin && reqClass ? normalizePetClassKey(reqClass) : normalizePetClassKey(user.class);
  const current = await ensureAndDecayClassPet(db, className, nowMs);
  await autoUnlockPiggyMilestones(db, className, current.piggy_bank, nowMs);

  const unlocksRes = await db
    .prepare("SELECT item_id FROM class_pet_unlocks WHERE class_name = ?")
    .bind(className)
    .all();
  const unlocked = new Set(["box_fort", "none", ...(unlocksRes.results || []).map((r) => r.item_id)]);

  let nextHabitat = current.equipped_habitat;
  let nextCostume = current.equipped_costume;
  let label = "";

  if (habitatId !== undefined && habitatId !== null && habitatId !== "") {
    const hab = CLASS_PET_HABITAT_BY_ID[habitatId];
    if (!hab) return { status: 400, body: { ok: false, error: "Invalid habitat." } };
    if (!isAdmin && !unlocked.has(hab.id)) {
      return { status: 400, body: { ok: false, error: `Save ${hab.cost} coins in the Piggy Bank to unlock ${hab.name}!` } };
    }
    nextHabitat = hab.id;
    label = `Switched habitat to ${hab.name}`;
  }

  if (costumeId !== undefined && costumeId !== null && costumeId !== "") {
    const cos = CLASS_PET_COSTUME_BY_ID[costumeId];
    if (!cos) return { status: 400, body: { ok: false, error: "Invalid costume." } };
    if (!isAdmin && !unlocked.has(cos.id)) {
      return { status: 400, body: { ok: false, error: `Save ${cos.cost} coins in the Piggy Bank to unlock ${cos.name}!` } };
    }
    nextCostume = cos.id;
    label = label ? `${label} & ${cos.name}` : `Equipped ${cos.name}`;
  }

  await db.batch([
    db
      .prepare(
        "UPDATE class_pets SET equipped_habitat = ?, equipped_costume = ?, updated_at = CURRENT_TIMESTAMP WHERE class_name = ?"
      )
      .bind(nextHabitat, nextCostume, className),
    db
      .prepare(
        `INSERT INTO class_pet_logs (
           class_name, actor_login_id, actor_display_name, actor_class_number,
           item_id, item_name, coins_spent, xp_gained, created_ms
         ) VALUES (?, ?, ?, ?, 'equip', ?, 0, 0, ?)`
      )
      .bind(
        className,
        user.login_id,
        user.display_name || user.login_id,
        user.class_number ?? null,
        label || "Updated Sanctuary look",
        nowMs
      )
  ]);

  const state = await getClassPetState(db, user, className, nowMs);
  return { status: 200, body: { ok: true, ...state } };
}

export async function adminManageClassPet(
  db,
  adminUser,
  { action, className: reqClass, amount, petName, habitatId, costumeId } = {},
  nowMs = Date.now()
) {
  await ensureHubTables(db);
  const className = normalizePetClassKey(reqClass);
  const petRow = await ensureAndDecayClassPet(db, className, nowMs);

  if (action === "rename") {
    const cleanName = String(petName || "").trim().slice(0, 20);
    if (cleanName.length < 2) {
      return { status: 400, body: { ok: false, error: "Pet name must be at least 2 characters." } };
    }
    await db
      .prepare("UPDATE class_pets SET pet_name = ?, updated_at = CURRENT_TIMESTAMP WHERE class_name = ?")
      .bind(cleanName, className)
      .run();
  } else if (action === "boost_xp") {
    const xpAdd = Math.max(1, Math.min(5000, Math.floor(Number(amount) || 50)));
    const nextXp = Number(petRow.xp || 0) + xpAdd;
    const nextStage = getPetStageForXp(nextXp).stage;
    await db.batch([
      db
        .prepare("UPDATE class_pets SET xp = ?, stage = ?, updated_at = CURRENT_TIMESTAMP WHERE class_name = ?")
        .bind(nextXp, nextStage, className),
      db
        .prepare(
          `INSERT INTO class_pet_logs (
             class_name, actor_login_id, actor_display_name, actor_class_number,
             item_id, item_name, coins_spent, xp_gained, created_ms
           ) VALUES (?, ?, 'Teacher', NULL, 'admin_xp', ?, 0, ?, ?)`
        )
        .bind(className, adminUser.login_id, `Classroom Behavior Reward (+${xpAdd} Pet XP!)`, xpAdd, nowMs)
    ]);
  } else if (action === "boost_piggy") {
    const coinsAdd = Math.max(1, Math.min(10000, Math.floor(Number(amount) || 100)));
    const nextPiggy = Number(petRow.piggy_bank || 0) + coinsAdd;
    await db.batch([
      db
        .prepare("UPDATE class_pets SET piggy_bank = ?, updated_at = CURRENT_TIMESTAMP WHERE class_name = ?")
        .bind(nextPiggy, className),
      db
        .prepare(
          `INSERT INTO class_pet_logs (
             class_name, actor_login_id, actor_display_name, actor_class_number,
             item_id, item_name, coins_spent, xp_gained, created_ms
           ) VALUES (?, ?, 'Teacher', NULL, 'admin_piggy', ?, 0, 0, ?)`
        )
        .bind(className, adminUser.login_id, `Teacher Bonus (+${coinsAdd} Piggy Bank Coins!)`, nowMs)
    ]);
    await autoUnlockPiggyMilestones(db, className, nextPiggy, nowMs);
  } else if (action === "crown_now") {
    const weekKey = getHktIsoWeekKey(nowMs);
    const winner = await awardWeeklyBestCarer(db, className, weekKey, nowMs);
    if (!winner) {
      return {
        status: 400,
        body: { ok: false, error: `No uncrowned weekly carers with Care Points yet in Class ${className} this week.` }
      };
    }
    const state = await getClassPetState(db, adminUser, className, nowMs);
    return { status: 200, body: { ok: true, crownedWinner: winner, ...state } };
  } else if (action === "override_wardrobe") {
    if (habitatId && CLASS_PET_HABITAT_BY_ID[habitatId]) {
      await db
        .prepare("INSERT OR IGNORE INTO class_pet_unlocks (class_name, item_id, unlocked_at) VALUES (?, ?, ?)")
        .bind(className, habitatId, nowMs)
        .run();
    }
    if (costumeId && CLASS_PET_COSTUME_BY_ID[costumeId]) {
      await db
        .prepare("INSERT OR IGNORE INTO class_pet_unlocks (class_name, item_id, unlocked_at) VALUES (?, ?, ?)")
        .bind(className, costumeId, nowMs)
        .run();
    }
    return equipClassPetCosmetic(db, adminUser, { habitatId, costumeId, className }, nowMs);
  } else if (action === "reset_term") {
    await db.batch([
      db
        .prepare(
          `UPDATE class_pets
           SET stage = 1, xp = 0, hunger = 80, happiness = 80, energy = 80,
               piggy_bank = 0, equipped_habitat = 'box_fort', equipped_costume = 'none',
               total_cares = 0, last_decay_ms = ?, updated_at = CURRENT_TIMESTAMP
           WHERE class_name = ?`
        )
        .bind(nowMs, className),
      db.prepare("DELETE FROM class_pet_unlocks WHERE class_name = ?").bind(className),
      db
        .prepare(
          `INSERT INTO class_pet_logs (
             class_name, actor_login_id, actor_display_name, actor_class_number,
             item_id, item_name, coins_spent, xp_gained, created_ms
           ) VALUES (?, ?, 'Teacher', NULL, 'admin_reset', 'New Term Reset — Mystery Egg Ready!', 0, 0, ?)`
        )
        .bind(className, adminUser.login_id, nowMs)
    ]);
  } else {
    return { status: 400, body: { ok: false, error: "Unknown teacher pet action." } };
  }

  const state = await getClassPetState(db, adminUser, className, nowMs);
  return { status: 200, body: { ok: true, ...state } };
}

export async function renameClassPet(db, { className, petName }) {
  await ensureHubTables(db);
  const targetClass = normalizePetClassKey(className);
  const cleanName = String(petName || "").trim().slice(0, 20);
  if (cleanName.length < 2) {
    return { status: 400, body: { ok: false, error: "Pet name must be at least 2 characters." } };
  }
  await ensureAndDecayClassPet(db, targetClass, Date.now());
  await db
    .prepare("UPDATE class_pets SET pet_name = ?, updated_at = CURRENT_TIMESTAMP WHERE class_name = ?")
    .bind(cleanName, targetClass)
    .run();
  return { status: 200, body: { ok: true, className: targetClass, petName: cleanName } };
}

/* =========================================================
   LIMITED EXCLUSIVE CHRISTMAS JUMBLED WORDS (2 COINS / WORD)
   Available immediately until 1 Jan 2027 (HK Time)
   ========================================================= */

export async function solveXmasJumbleWord(db, user, { wordId, attempt, roundId } = {}, nowMs = Date.now()) {
  await ensureHubTables(db);
  if (!isXmasJumbleActive(nowMs)) {
    return { status: 410, body: { ok: false, expired: true, error: "This limited Christmas event ended on 1 Jan 2027!" } };
  }

  const wordDef = XMAS_JUMBLE_WORD_BY_ID[wordId];
  if (!wordDef) {
    return { status: 400, body: { ok: false, error: "Invalid Christmas word." } };
  }

  const expected = normalizeJumbleLetters(wordDef.word);
  const actual = normalizeJumbleLetters(attempt);
  if (!actual || actual !== expected) {
    return { status: 400, body: { ok: false, correct: false, error: "Not quite spelled right yet — move the letters and try again!" } };
  }

  const safeRound = String(roundId || "default")
    .replace(/[^a-zA-Z0-9_-]/g, "")
    .slice(0, 48);
  const runId = `xmas-jumble-${safeRound}-${wordDef.id}`;
  const { hkDayStartUtc } = getHkDateInfo(nowMs);

  const earnedTodayRow = await db
    .prepare(
      "SELECT COALESCE(SUM(points_awarded), 0) AS total FROM score_logs WHERE LOWER(login_id) = LOWER(?) AND game = 'xmas_jumble' AND created_at >= ?"
    )
    .bind(user.login_id, hkDayStartUtc)
    .first();

  const earnedToday = Number(earnedTodayRow?.total || 0);
  const reward = Math.max(0, Math.min(XMAS_JUMBLE_CONFIG.coinsPerWord, XMAS_JUMBLE_CONFIG.dailyCoinCap - earnedToday));

  const insertRes = await db
    .prepare("INSERT OR IGNORE INTO score_logs (login_id, game, score, points_awarded, run_id) VALUES (?, 'xmas_jumble', 1, ?, ?)")
    .bind(user.login_id, reward, runId)
    .run();

  if (!insertRes.meta || insertRes.meta.changes === 0) {
    const freshUser = await db.prepare("SELECT points FROM users WHERE LOWER(login_id) = LOWER(?)").bind(user.login_id).first();
    return {
      status: 200,
      body: {
        ok: true,
        correct: true,
        duplicate: true,
        coinsAwarded: 0,
        points: freshUser?.points ?? user.points ?? 0,
        word: wordDef.word
      }
    };
  }

  let updatedPoints = user.points ?? 0;
  if (reward > 0) {
    const [, userRow] = await db.batch([
      db.prepare("UPDATE users SET points = COALESCE(points, 0) + ? WHERE LOWER(login_id) = LOWER(?)").bind(reward, user.login_id),
      db.prepare("SELECT points FROM users WHERE LOWER(login_id) = LOWER(?)").bind(user.login_id)
    ]);
    updatedPoints = userRow.results?.[0]?.points ?? updatedPoints + reward;
  } else {
    const freshUser = await db.prepare("SELECT points FROM users WHERE LOWER(login_id) = LOWER(?)").bind(user.login_id).first();
    updatedPoints = freshUser?.points ?? updatedPoints;
  }

  return {
    status: 200,
    body: {
      ok: true,
      correct: true,
      duplicate: false,
      coinsAwarded: reward,
      capped: reward === 0,
      points: updatedPoints,
      word: wordDef.word
    }
  };
}

/* =========================================================
   3D EMERALD SAFARI ZONE & LIVING POKEDEX (200 GEN 1-4 SPECIES)
   (Strict Primary-Key Lookups on safari_dex: PRIMARY KEY (login_id, dex_id))
   ========================================================= */

export async function resolveSafariTargetUser(db, { loginId = "", className = "", classNumber = "" } = {}, fallbackUser = null) {
  await ensureHubTables(db);
  const cleanLogin = String(loginId || "").trim();
  const cleanClass = String(className || "").trim();
  const cleanNum = classNumber === null || classNumber === undefined ? "" : String(classNumber).trim();

  if (cleanLogin) {
    // Primary-key lookup first, fallback to case-insensitive users lookup if typed manually
    let row = await db
      .prepare("SELECT login_id, display_name, class, class_number, role FROM users WHERE login_id = ?")
      .bind(cleanLogin)
      .first();
    if (!row) {
      row = await db
        .prepare("SELECT login_id, display_name, class, class_number, role FROM users WHERE LOWER(login_id) = LOWER(?)")
        .bind(cleanLogin)
        .first();
    }
    return row || null;
  }

  if (cleanClass && cleanNum) {
    return await db
      .prepare(
        `SELECT login_id, display_name, class, class_number, role
         FROM users
         WHERE UPPER(class) = UPPER(?)
           AND CAST(class_number AS INTEGER) = CAST(? AS INTEGER)
         LIMIT 1`
      )
      .bind(cleanClass, cleanNum)
      .first();
  }

  return fallbackUser || null;
}

/**
 * Queries safari_dex strictly via primary-key index:
 * PRIMARY KEY (login_id, dex_id) -> WHERE login_id = ?
 */
export async function getStudentSafariDex(db, canonicalLoginId) {
  await ensureHubTables(db);
  const { results } = await db
    .prepare(
      `SELECT dex_id, biome_id, is_shiny, catch_count
       FROM safari_dex
       WHERE login_id = ?
       ORDER BY dex_id ASC`
    )
    .bind(canonicalLoginId)
    .all();

  const entries = [];
  let totalCaught = 0;
  let shinyCount = 0;
  const byBiome = Object.fromEntries(
    SAFARI_BIOMES.map((b) => [b.id, { caughtUnique: 0, totalSpecies: SAFARI_BY_BIOME[b.id]?.length ?? 0 }])
  );

  for (const row of results || []) {
    const dexId = Number(row.dex_id);
    const spDef = SAFARI_BY_DEX_ID[dexId];
    if (!spDef) continue;
    const catchCount = Math.max(1, Number(row.catch_count || 1));
    const isShiny = Number(row.is_shiny) === 1 ? 1 : 0;
    const biomeId = row.biome_id || spDef.biome;

    totalCaught += catchCount;
    if (isShiny) shinyCount += 1;
    const speciesBiomes = Array.isArray(spDef.biomes) ? spDef.biomes : [spDef.biome];
    for (const bId of speciesBiomes) {
      if (byBiome[bId]) {
        byBiome[bId].caughtUnique += 1;
      }
    }

    entries.push({
      dex_id: dexId,
      biome_id: biomeId,
      is_shiny: isShiny,
      catch_count: catchCount
    });
  }

  return {
    totalSpecies: SAFARI_CONFIG.totalSpecies,
    uniqueCount: entries.length,
    totalCaught,
    shinyCount,
    byBiome,
    entries
  };
}

export async function getActiveSafariSession(db, canonicalLoginId, nowMs = Date.now()) {
  await ensureHubTables(db);
  const row = await db
    .prepare("SELECT session_id, balls_left, steps_left, active, started_ms FROM safari_sessions WHERE login_id = ?")
    .bind(canonicalLoginId)
    .first();
  if (!row || Number(row.active) !== 1 || Number(row.balls_left) <= 0 || Number(row.steps_left) <= 0) {
    return null;
  }
  const startedMs = Number(row.started_ms || 0);
  const expiresMs = startedMs + SAFARI_CONFIG.durationMs;
  if (nowMs >= expiresMs) {
    return null;
  }
  return {
    sessionId: row.session_id,
    ballsLeft: Number(row.balls_left),
    stepsLeft: Number(row.steps_left),
    active: true,
    startedMs,
    expiresMs,
    remainingMs: Math.max(0, expiresMs - nowMs)
  };
}

export async function startSafariExpedition(db, user, { resume = false } = {}, nowMs = Date.now()) {
  await ensureHubTables(db);
  if (resume) {
    const existing = await getActiveSafariSession(db, user.login_id, nowMs);
    if (existing) {
      const [freshUser, safariDex] = await Promise.all([
        db.prepare("SELECT points FROM users WHERE login_id = ?").bind(user.login_id).first(),
        getStudentSafariDex(db, user.login_id)
      ]);
      return {
        status: 200,
        body: {
          ok: true,
          resumed: true,
          chargedCoins: 0,
          points: freshUser?.points ?? user.points ?? 0,
          session: existing,
          safariDex
        }
      };
    }
  }

  const fee = SAFARI_CONFIG.admissionCoins;
  const deduct = await db
    .prepare("UPDATE users SET points = COALESCE(points, 0) - ? WHERE login_id = ? AND COALESCE(points, 0) >= ?")
    .bind(fee, user.login_id, fee)
    .run();

  if (!deduct.meta || deduct.meta.changes === 0) {
    return {
      status: 400,
      body: { ok: false, error: `Need ${fee} coins to enter the Safari Zone (2 minutes / 30 Safari Balls)!` }
    };
  }

  const sessionId = crypto.randomUUID();
  const ballsLeft = SAFARI_CONFIG.initialBalls;
  const stepsLeft = SAFARI_CONFIG.initialSteps;
  const expiresMs = nowMs + SAFARI_CONFIG.durationMs;

  await db
    .prepare(
      `INSERT INTO safari_sessions (login_id, session_id, balls_left, steps_left, active, started_ms, updated_at)
       VALUES (?, ?, ?, ?, 1, ?, CURRENT_TIMESTAMP)
       ON CONFLICT(login_id) DO UPDATE SET
         session_id = excluded.session_id,
         balls_left = excluded.balls_left,
         steps_left = excluded.steps_left,
         active = 1,
         started_ms = excluded.started_ms,
         updated_at = CURRENT_TIMESTAMP`
    )
    .bind(user.login_id, sessionId, ballsLeft, stepsLeft, nowMs)
    .run();

  const [freshUser, safariDex] = await Promise.all([
    db.prepare("SELECT points FROM users WHERE login_id = ?").bind(user.login_id).first(),
    getStudentSafariDex(db, user.login_id)
  ]);

  return {
    status: 200,
    body: {
      ok: true,
      resumed: false,
      chargedCoins: fee,
      points: freshUser?.points ?? 0,
      session: {
        sessionId,
        ballsLeft,
        stepsLeft,
        active: true,
        startedMs: nowMs,
        expiresMs,
        remainingMs: SAFARI_CONFIG.durationMs,
        weeklyBiome: getWeeklySafariBiome(nowMs),
        nextRotationMs: getNextSafariRotationMs(nowMs)
      },
      safariDex
    }
  };
}

export async function recordSafariCatch(db, user, { dexId, isShiny = false, ballsUsed = 1, stepsRemaining = null } = {}, nowMs = Date.now()) {
  await ensureHubTables(db);
  const numericDex = Number(dexId);
  const species = Number.isInteger(numericDex) ? SAFARI_BY_DEX_ID[numericDex] : null;
  if (!species) {
    return { status: 400, body: { ok: false, error: "Invalid Gen 1-4 Safari Pokemon species." } };
  }

  const sessionRow = await db
    .prepare("SELECT session_id, balls_left, steps_left, active, started_ms FROM safari_sessions WHERE login_id = ?")
    .bind(user.login_id)
    .first();

  if (!sessionRow || Number(sessionRow.active) !== 1 || Number(sessionRow.balls_left) <= 0) {
    return {
      status: 409,
      body: { ok: false, expired: true, error: "No active Safari expedition with Safari Balls remaining! Start an expedition first." }
    };
  }

  const startedMs = Number(sessionRow.started_ms || 0);
  const expiresMs = startedMs + SAFARI_CONFIG.durationMs;

  // Weekly rotation: only this week's biome is open. Accept the biome active when the pass
  // started too, so a 2-minute pass that crosses Monday 00:00 SGT is never penalised.
  const openBiomes = new Set([getWeeklySafariBiome(nowMs), getWeeklySafariBiome(startedMs || nowMs)]);
  const speciesBiomes = Array.isArray(species.biomes) ? species.biomes : [species.biome];
  const matchedBiome = speciesBiomes.find((b) => openBiomes.has(b)) || null;
  if (!matchedBiome) {
    return {
      status: 400,
      body: { ok: false, error: "That Pokemon is not in this week's Safari biome.", weeklyBiome: getWeeklySafariBiome(nowMs) }
    };
  }
  if (nowMs > expiresMs + SAFARI_CONFIG.catchGraceMs) {
    await db
      .prepare("UPDATE safari_sessions SET active = 0, updated_at = CURRENT_TIMESTAMP WHERE login_id = ?")
      .bind(user.login_id)
      .run();
    return {
      status: 409,
      body: { ok: false, expired: true, error: "Your 2-minute Safari Zone pass has ended!" }
    };
  }

  const used = Math.max(1, Math.min(30, Number.isInteger(Number(ballsUsed)) ? Number(ballsUsed) : 1));
  const nextBalls = Math.max(0, Number(sessionRow.balls_left) - used);
  const nextSteps =
    stepsRemaining !== null && Number.isFinite(Number(stepsRemaining))
      ? Math.max(0, Math.min(Number(sessionRow.steps_left), Math.floor(Number(stepsRemaining))))
      : Number(sessionRow.steps_left);
  const remainingMs = Math.max(0, expiresMs - nowMs);
  const nextActive = nextBalls > 0 && nextSteps > 0 && remainingMs > 0 ? 1 : 0;

  // Primary-key lookup on safari_dex (PRIMARY KEY (login_id, dex_id))
  const prevRow = await db
    .prepare("SELECT dex_id, is_shiny, catch_count FROM safari_dex WHERE login_id = ? AND dex_id = ?")
    .bind(user.login_id, species.dexId)
    .first();

  const isNewSpecies = !prevRow;
  const shinyFlag = isShiny ? 1 : 0;
  const isNewShiny = Boolean(shinyFlag && (!prevRow || Number(prevRow.is_shiny) === 0));
  const rarityMeta = SAFARI_RARITIES[species.rarity] || SAFARI_RARITIES.common;
  const firstCatchCoinsAwarded = isNewSpecies ? species.firstCatchCoins || rarityMeta.firstCatchCoins : 0;
  const shinyBonusCoins = shinyFlag ? SAFARI_CONFIG.shinyBonusCoins : 0;
  const coinsAwarded = firstCatchCoinsAwarded + shinyBonusCoins;

  const stmts = [
    db
      .prepare(
        `INSERT INTO safari_dex (login_id, dex_id, biome_id, is_shiny, catch_count, first_caught_at)
         VALUES (?, ?, ?, ?, 1, CURRENT_TIMESTAMP)
         ON CONFLICT(login_id, dex_id) DO UPDATE SET
           catch_count = safari_dex.catch_count + 1,
           is_shiny = MAX(safari_dex.is_shiny, excluded.is_shiny)`
      )
      .bind(user.login_id, species.dexId, matchedBiome, shinyFlag),
    db
      .prepare(
        `UPDATE safari_sessions
         SET balls_left = ?, steps_left = ?, active = ?, updated_at = CURRENT_TIMESTAMP
         WHERE login_id = ?`
      )
      .bind(nextBalls, nextSteps, nextActive, user.login_id)
  ];

  if (coinsAwarded > 0) {
    stmts.push(
      db.prepare("UPDATE users SET points = COALESCE(points, 0) + ? WHERE login_id = ?").bind(coinsAwarded, user.login_id),
      db
        .prepare("INSERT INTO score_logs (login_id, game, score, points_awarded, run_id) VALUES (?, 'safari_zone', ?, ?, ?)")
        .bind(user.login_id, species.dexId, coinsAwarded, `safari:${crypto.randomUUID()}`)
    );
  }

  await db.batch(stmts);

  const [updatedDexRow, freshUser, safariDex] = await Promise.all([
    db
      .prepare("SELECT dex_id, biome_id, is_shiny, catch_count FROM safari_dex WHERE login_id = ? AND dex_id = ?")
      .bind(user.login_id, species.dexId)
      .first(),
    db.prepare("SELECT points FROM users WHERE login_id = ?").bind(user.login_id).first(),
    getStudentSafariDex(db, user.login_id)
  ]);

  return {
    status: 200,
    body: {
      ok: true,
      caught: {
        ...species,
        isShiny: Boolean(shinyFlag),
        storedShiny: Number(updatedDexRow?.is_shiny || shinyFlag) === 1,
        catchCount: Number(updatedDexRow?.catch_count || 1)
      },
      isNewSpecies,
      isNewShiny,
      coinsAwarded,
      firstCatchCoinsAwarded,
      shinyBonusCoins,
      points: freshUser?.points ?? user.points ?? 0,
      session: {
        sessionId: sessionRow.session_id,
        ballsLeft: nextBalls,
        stepsLeft: nextSteps,
        active: Boolean(nextActive),
        startedMs,
        expiresMs,
        remainingMs
      },
      safariDex
    }
  };
}
