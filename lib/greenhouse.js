// Skyline Greenhouse - Cloudflare D1 Engine
// Shared class conservatories (4 wings x 12 plots), free tools, earned-only seeds,
// server-validated random events, variable post-game seed drops with soft pity,
// HKO weather normalisation and House (POH) unlock lookups.
// Strictly ZERO emojis and ZERO SVG.

import {
  GREENHOUSE_HELP_DAILY_LIMIT,
  GREENHOUSE_POLLINATE_COST,
  GREENHOUSE_TOTAL_PLOTS,
  SEED_PACKETS,
  SPECIES_BY_ID,
  WING_BY_ID,
  formatOwnerLabel,
  getWingForPlot,
  isGrowthPaused,
  resolveCrossPollination,
  rollSpeciesFromPacket,
  stageForProgress,
  tickPlot
} from "../public/greenhouse/gh-species.js";
import { depositExactClassBonds } from "./warfare.js";

export const GREENHOUSE_PUBLIC_CLASSES = ["3A", "3B", "3C", "3D", "4A", "4B", "4C"];
export const GREENHOUSE_ALL_CLASSES = [...GREENHOUSE_PUBLIC_CLASSES, "4D", "staff"];
export const GREENHOUSE_MAX_PLOTS_PER_STUDENT = 4;
export const HKO_RHRREAD_URL = "https://data.weather.gov.hk/weatherAPI/opendata/weather.php?dataType=rhrread&lang=en";

const HELP_COINS = 5;
const RESCUE_COINS = 5;
const CROW_COINS = 10;
const CROW_BONDS = 10;
const CROW_WINDOW_MS = 15000;
const VISITOR_WINDOW_MS = 30 * 60 * 1000;

/* ------------------------------------------------------------------------- */
/* Helpers                                                                   */
/* ------------------------------------------------------------------------- */

function isStaffUser(user) {
  const r = String(user?.role || "").trim().toLowerCase();
  const c = String(user?.class || "").trim().toLowerCase();
  return r === "admin" || r === "teacher" || c === "staff";
}

function normalizeClassKey(raw) {
  const s = String(raw || "").trim();
  if (!s) return "";
  if (s.toLowerCase() === "staff") return "staff";
  const up = s.toUpperCase();
  return GREENHOUSE_ALL_CLASSES.includes(up) ? up : "";
}

/** Hidden 4D isolation: 4D students only see 4D; 3A-4C only their own class; staff can switch anywhere. */
export function resolveGreenhouseClass(user, requestedClass = "") {
  const req = normalizeClassKey(requestedClass);
  if (isStaffUser(user)) return req || "staff";
  const own = normalizeClassKey(user?.class);
  if (own === "4D") return "4D";
  return own && own !== "staff" ? own : "4A";
}

export function getAvailableGreenhouseClasses(user) {
  if (isStaffUser(user)) return GREENHOUSE_ALL_CLASSES.slice();
  return [resolveGreenhouseClass(user, "")];
}

export function getGreenhouseUserLabel(user) {
  return formatOwnerLabel(user?.display_name || user?.login_id, user?.class_number, user?.role, user?.class);
}

function hkDateKey(nowMs = Date.now()) {
  return new Date(nowMs + 8 * 3600 * 1000).toISOString().slice(0, 10);
}

function clamp(v, lo, hi) {
  return Math.max(lo, Math.min(hi, v));
}

function randomId(prefix = "ev") {
  const rand =
    typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
      ? crypto.randomUUID().slice(0, 8)
      : Math.random().toString(36).slice(2, 10);
  return `${prefix}_${Date.now().toString(36)}_${rand}`;
}

/* ------------------------------------------------------------------------- */
/* HKO weather                                                               */
/* ------------------------------------------------------------------------- */

const CONDITION_LABELS = {
  sunny: "Sunny",
  partly_cloudy: "Partly Cloudy",
  cloudy: "Cloudy",
  rain: "Rain",
  thunderstorm: "Thunderstorm",
  windy_dry: "Windy & Dry"
};

export function getHktTimeOfDay(nowMs = Date.now()) {
  const d = new Date(nowMs + 8 * 3600 * 1000);
  const hktHour = d.getUTCHours() + d.getUTCMinutes() / 60;
  let timeOfDay = "night";
  if (hktHour >= 5.5 && hktHour < 7) timeOfDay = "dawn";
  else if (hktHour >= 7 && hktHour < 17.5) timeOfDay = "day";
  else if (hktHour >= 17.5 && hktHour < 19) timeOfDay = "sunset";
  return { timeOfDay, hktHour: Math.round(hktHour * 100) / 100 };
}

export function mapHkoIconToCondition(iconCode) {
  const c = Number(iconCode);
  if (c === 65) return "thunderstorm";
  if ([53, 54, 62, 63, 64].includes(c)) return "rain";
  if ([51, 52].includes(c)) return "partly_cloudy";
  if ([60, 61, 83, 84, 85].includes(c)) return "cloudy";
  if ([80, 81].includes(c)) return "windy_dry";
  if (c === 82) return "partly_cloudy";
  if (c === 50 || (c >= 70 && c <= 77) || (c >= 90 && c <= 93)) return "sunny";
  return "partly_cloudy";
}

function pickPlaceValue(list, preferred) {
  if (!Array.isArray(list) || !list.length) return null;
  for (const name of preferred) {
    const hit = list.find((r) => String(r?.place || "").toLowerCase() === name.toLowerCase());
    if (hit && Number.isFinite(Number(hit.value))) return Number(hit.value);
  }
  const first = list.find((r) => Number.isFinite(Number(r?.value)));
  return first ? Number(first.value) : null;
}

export function fallbackWeather(nowMs = Date.now()) {
  return {
    condition: "partly_cloudy",
    conditionLabel: CONDITION_LABELS.partly_cloudy,
    tempC: 24,
    humidityPct: 70,
    rainfallMm: 0,
    uvIndex: null,
    warning: "",
    iconCode: 51,
    updatedAt: new Date(nowMs).toISOString(),
    fallback: true,
    ...getHktTimeOfDay(nowMs)
  };
}

/** Normalise an HKO rhrread payload into the clean greenhouse weather state. */
export function normalizeHkoWeather(raw, nowMs = Date.now()) {
  if (!raw || typeof raw !== "object") return fallbackWeather(nowMs);
  const iconCode = Array.isArray(raw.icon) && raw.icon.length ? Number(raw.icon[0]) : 51;
  const tempC = pickPlaceValue(raw.temperature?.data, ["Kowloon City", "Hong Kong Observatory", "Tsing Yi"]);
  const humidityPct = pickPlaceValue(raw.humidity?.data, ["Hong Kong Observatory"]);
  const rainRows = Array.isArray(raw.rainfall?.data) ? raw.rainfall.data : [];
  const kwaiTsing = rainRows.find((r) => String(r?.place || "").toLowerCase() === "kwai tsing");
  const rainfallMm = kwaiTsing
    ? Number(kwaiTsing.max) || 0
    : rainRows.reduce((m, r) => Math.max(m, Number(r?.max) || 0), 0);
  const uvRows = raw.uvindex && Array.isArray(raw.uvindex.data) ? raw.uvindex.data : [];
  const uvIndex = uvRows.length && Number.isFinite(Number(uvRows[0].value)) ? Number(uvRows[0].value) : null;
  const warningList = Array.isArray(raw.warningMessage) ? raw.warningMessage : raw.warningMessage ? [raw.warningMessage] : [];
  const warning = warningList.map((w) => String(w || "").trim()).filter(Boolean).join(" ").slice(0, 280);

  let condition = mapHkoIconToCondition(iconCode);
  if (/thunderstorm/i.test(warning)) condition = "thunderstorm";
  else if (rainfallMm > 0 && condition !== "thunderstorm") condition = "rain";

  return {
    condition,
    conditionLabel: CONDITION_LABELS[condition],
    tempC: Number.isFinite(tempC) ? tempC : null,
    humidityPct: Number.isFinite(humidityPct) ? humidityPct : null,
    rainfallMm,
    uvIndex,
    warning,
    iconCode,
    updatedAt: String(raw.updateTime || new Date(nowMs).toISOString()),
    fallback: false,
    ...getHktTimeOfDay(nowMs)
  };
}

/** Fetch HKO; returns { ok, weather }. ok:false (with fallback weather) is never edge-cached. */
export async function fetchHkoWeather(fetchImpl = fetch, nowMs = Date.now()) {
  try {
    const res = await fetchImpl(HKO_RHRREAD_URL, { headers: { Accept: "application/json" }, cf: { cacheTtl: 300 } });
    if (!res.ok) return { ok: false, weather: fallbackWeather(nowMs) };
    const raw = await res.json();
    return { ok: true, weather: normalizeHkoWeather(raw, nowMs) };
  } catch {
    return { ok: false, weather: fallbackWeather(nowMs) };
  }
}

/** Overlay live HKT time-of-day onto a (possibly cached) weather state. */
export function withLiveTimeOfDay(weather, nowMs = Date.now()) {
  return { ...(weather || fallbackWeather(nowMs)), ...getHktTimeOfDay(nowMs) };
}

/* ------------------------------------------------------------------------- */
/* Schema                                                                    */
/* ------------------------------------------------------------------------- */

const _tablesReady = new WeakMap();

export async function ensureGreenhouseTables(db) {
  if (_tablesReady.get(db) === true) return;
  await db.batch([
    db.prepare(`CREATE TABLE IF NOT EXISTS greenhouse_plots (
      class_name TEXT NOT NULL,
      plot_index INTEGER NOT NULL,
      wing_id INTEGER NOT NULL,
      owner_login_id TEXT NOT NULL,
      owner_name TEXT NOT NULL,
      owner_class_number INTEGER,
      owner_label TEXT NOT NULL,
      species_id INTEGER NOT NULL,
      stage INTEGER NOT NULL DEFAULT 0,
      growth_progress REAL NOT NULL DEFAULT 0,
      water_level REAL NOT NULL DEFAULT 70,
      health_level REAL NOT NULL DEFAULT 100,
      lamp_mode TEXT NOT NULL DEFAULT 'sun',
      vessel_type TEXT NOT NULL DEFAULT 'terracotta',
      pest_type TEXT,
      pollinated_until_ms INTEGER NOT NULL DEFAULT 0,
      planted_ms INTEGER NOT NULL,
      last_tick_ms INTEGER NOT NULL,
      updated_ms INTEGER NOT NULL,
      PRIMARY KEY (class_name, plot_index)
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
    )`),
    db.prepare("CREATE INDEX IF NOT EXISTS idx_gh_seeds_login ON greenhouse_seeds (login_id, opened)"),
    db.prepare(`CREATE TABLE IF NOT EXISTS greenhouse_gear (
      login_id TEXT PRIMARY KEY,
      pollen_dust INTEGER NOT NULL DEFAULT 0,
      miss_streak INTEGER NOT NULL DEFAULT 0,
      help_day_hk TEXT NOT NULL DEFAULT '',
      help_count_today INTEGER NOT NULL DEFAULT 0,
      total_harvests INTEGER NOT NULL DEFAULT 0,
      last_class TEXT NOT NULL DEFAULT '',
      last_label TEXT NOT NULL DEFAULT '',
      last_visit_ms INTEGER NOT NULL DEFAULT 0,
      updated_ms INTEGER NOT NULL DEFAULT 0
    )`),
    db.prepare(`CREATE TABLE IF NOT EXISTS greenhouse_herbarium (
      login_id TEXT NOT NULL,
      species_id INTEGER NOT NULL,
      discovered_ms INTEGER NOT NULL,
      harvest_count INTEGER NOT NULL DEFAULT 0,
      PRIMARY KEY (login_id, species_id)
    )`),
    db.prepare(`CREATE TABLE IF NOT EXISTS greenhouse_events (
      class_name TEXT PRIMARY KEY,
      event_id TEXT NOT NULL DEFAULT '',
      event_type TEXT NOT NULL DEFAULT '',
      rarity TEXT NOT NULL DEFAULT '',
      wing_id INTEGER NOT NULL DEFAULT 0,
      target_plot_index INTEGER NOT NULL DEFAULT -1,
      started_ms INTEGER NOT NULL DEFAULT 0,
      expires_ms INTEGER NOT NULL DEFAULT 0,
      active INTEGER NOT NULL DEFAULT 0,
      resolved_by TEXT NOT NULL DEFAULT '',
      next_roll_ms INTEGER NOT NULL DEFAULT 0,
      wing_boost_json TEXT NOT NULL DEFAULT '{}'
    )`),
    db.prepare(`CREATE TABLE IF NOT EXISTS greenhouse_drop_rolls (
      source_ref TEXT PRIMARY KEY,
      login_id TEXT NOT NULL,
      kind TEXT NOT NULL,
      hit INTEGER NOT NULL DEFAULT 0,
      tier TEXT,
      created_ms INTEGER NOT NULL
    )`),
    db.prepare(`CREATE TABLE IF NOT EXISTS greenhouse_logs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      class_name TEXT NOT NULL,
      actor_login_id TEXT NOT NULL,
      actor_label TEXT NOT NULL,
      action_type TEXT NOT NULL,
      detail_text TEXT NOT NULL,
      created_ms INTEGER NOT NULL
    )`),
    db.prepare("CREATE INDEX IF NOT EXISTS idx_gh_logs_class ON greenhouse_logs (class_name, created_ms)")
  ]);
  _tablesReady.set(db, true);
}

/* ------------------------------------------------------------------------- */
/* Low-level D1 helpers                                                      */
/* ------------------------------------------------------------------------- */

async function ensureGear(db, loginId, nowMs) {
  await db
    .prepare("INSERT OR IGNORE INTO greenhouse_gear (login_id, updated_ms) VALUES (?, ?)")
    .bind(loginId, nowMs)
    .run();
  return db.prepare("SELECT * FROM greenhouse_gear WHERE login_id = ?").bind(loginId).first();
}

async function getEventRow(db, className) {
  await db.prepare("INSERT OR IGNORE INTO greenhouse_events (class_name) VALUES (?)").bind(className).run();
  return db.prepare("SELECT * FROM greenhouse_events WHERE class_name = ?").bind(className).first();
}

function parseBoosts(row) {
  try {
    const obj = JSON.parse(row?.wing_boost_json || "{}");
    return obj && typeof obj === "object" ? obj : {};
  } catch {
    return {};
  }
}

function logStmt(db, className, user, actionType, detail, nowMs) {
  return db
    .prepare(
      "INSERT INTO greenhouse_logs (class_name, actor_login_id, actor_label, action_type, detail_text, created_ms) VALUES (?, ?, ?, ?, ?, ?)"
    )
    .bind(className, user?.login_id || "system", user ? getGreenhouseUserLabel(user) : "Greenhouse", actionType, String(detail).slice(0, 200), nowMs);
}

function writePlotStmt(db, p, nowMs) {
  return db
    .prepare(
      `UPDATE greenhouse_plots SET stage = ?, growth_progress = ?, water_level = ?, health_level = ?, lamp_mode = ?,
         pest_type = ?, pollinated_until_ms = ?, last_tick_ms = ?, updated_ms = ? WHERE class_name = ? AND plot_index = ?`
    )
    .bind(
      stageForProgress(p.growth_progress),
      p.growth_progress,
      p.water_level,
      p.health_level,
      p.lamp_mode,
      p.pest_type || null,
      Number(p.pollinated_until_ms) || 0,
      nowMs,
      nowMs,
      p.class_name,
      p.plot_index
    );
}

async function awardCoins(db, loginId, amount) {
  if (amount <= 0) return null;
  const [, row] = await db.batch([
    db.prepare("UPDATE users SET points = COALESCE(points, 0) + ? WHERE LOWER(login_id) = LOWER(?)").bind(amount, loginId),
    db.prepare("SELECT points FROM users WHERE LOWER(login_id) = LOWER(?)").bind(loginId)
  ]);
  return row?.results?.[0]?.points ?? null;
}

/** Advance a plot through time, honouring a wing 2x Growth Aura that may end mid-window. */
function tickWithBoost(plot, nowMs, weather, boosts) {
  const last = Number(plot.last_tick_ms) || nowMs;
  if (nowMs <= last) return { ...plot };
  const until = Number(boosts?.[String(plot.wing_id)]) || 0;
  if (until > last) {
    const mid = Math.min(until, nowMs);
    const a = tickPlot(plot, mid - last, weather, { wingBoostActive: true });
    return nowMs > mid ? tickPlot(a, nowMs - mid, weather) : a;
  }
  return tickPlot(plot, nowMs - last, weather);
}

async function loadTickedPlots(db, className, nowMs, weather, boosts, { persist = true } = {}) {
  const res = await db.prepare("SELECT * FROM greenhouse_plots WHERE class_name = ? ORDER BY plot_index ASC").bind(className).all();
  const rows = res.results || [];
  const ticked = rows.map((r) => tickWithBoost(r, nowMs, weather, boosts));
  if (persist) {
    const stale = ticked.filter((p, i) => nowMs - (Number(rows[i].last_tick_ms) || 0) >= 60000);
    if (stale.length) await db.batch(stale.map((p) => writePlotStmt(db, p, nowMs)));
  }
  return ticked;
}

/* ------------------------------------------------------------------------- */
/* Random events                                                             */
/* ------------------------------------------------------------------------- */

export const GREENHOUSE_EVENTS = {
  bee: { label: "Honeybee Visitation", rarity: "common", beneficial: true, durationMs: 90000 },
  aphids: { label: "Hungry Aphid & Leaf-Caterpillar Cluster", rarity: "common", beneficial: false, durationMs: 2 * 3600000 },
  butterfly: { label: "Swallowtail Butterfly", rarity: "uncommon", beneficial: true, durationMs: 120000 },
  crow: { label: "Mischievous Hong Kong Crow", rarity: "uncommon", beneficial: false, durationMs: CROW_WINDOW_MS },
  mantis: { label: "Praying Mantis & Ladybug Patrol", rarity: "rare", beneficial: true, durationMs: 60000 },
  blight: { label: "Humid Fungal Leaf-Blight", rarity: "rare", beneficial: false, durationMs: 2 * 3600000 },
  rainbow: { label: "Rainbow Sun-Shower", rarity: "rare", beneficial: true, durationMs: 60000 },
  fireflies: { label: "Bioluminescent Firefly Swarm", rarity: "epic", beneficial: true, durationMs: 75000 },
  drone: { label: "Clockwork Botanist Drone", rarity: "mystical", beneficial: true, durationMs: 60000 }
};

/** Rarity-weighted event table: ~50% common, ~30% uncommon, ~15% rare, ~5% epic/mystical. */
export function pickGreenhouseEventType(weather = {}, { hasPlants = true } = {}, rng = Math.random) {
  const humidWet =
    weather.condition === "rain" || weather.condition === "thunderstorm" || Number(weather.humidityPct) >= 85;
  const r = rng() * 100;
  let options;
  if (r < 50) options = [["bee", 1], ["aphids", hasPlants ? 1 : 0]];
  else if (r < 80) options = [["butterfly", 1], ["crow", hasPlants ? 1 : 0]];
  else if (r < 95) options = [["mantis", 1], ["blight", hasPlants ? (humidWet ? 2 : 1) : 0], ["rainbow", 1]];
  else options = [["fireflies", 0.6], ["drone", 0.4]];
  const total = options.reduce((s, o) => s + o[1], 0);
  let x = rng() * total;
  for (const [id, w] of options) {
    x -= w;
    if (x <= 0 && w > 0) return id;
  }
  return options.find((o) => o[1] > 0)?.[0] || "bee";
}

export function getEventTriggerChance(rng = Math.random) {
  return 0.15 + rng() * 0.05;
}

function formatEvent(row, nowMs) {
  if (!row || !Number(row.active) || !row.event_id) return null;
  if (Number(row.expires_ms) <= nowMs) return null;
  const meta = GREENHOUSE_EVENTS[row.event_type];
  if (!meta) return null;
  return {
    eventId: row.event_id,
    type: row.event_type,
    rarity: row.rarity || meta.rarity,
    beneficial: meta.beneficial,
    label: meta.label,
    wingId: Number(row.wing_id) || 0,
    targetPlotIndex: Number(row.target_plot_index),
    startedMs: Number(row.started_ms) || 0,
    expiresMs: Number(row.expires_ms) || 0
  };
}

/** Lazily settle expired events (unguarded crow penalty). Returns plots possibly mutated. */
async function settleExpiredEvent(db, className, evRow, plots, nowMs) {
  if (!evRow || !Number(evRow.active)) return { evRow, plots };
  if (Number(evRow.expires_ms) > nowMs) return { evRow, plots };
  const claim = await db
    .prepare("UPDATE greenhouse_events SET active = 0, resolved_by = 'expired' WHERE class_name = ? AND event_id = ? AND active = 1")
    .bind(className, evRow.event_id)
    .run();
  const next = { ...evRow, active: 0 };
  if (claim?.meta?.changes > 0 && evRow.event_type === "crow") {
    const idx = Number(evRow.target_plot_index);
    const target = plots.find((p) => Number(p.plot_index) === idx);
    if (target) {
      target.health_level = clamp(Number(target.health_level) - 20, 5, 100);
      target.water_level = clamp(Number(target.water_level) - 20, 0, 100);
      await db.batch([
        writePlotStmt(db, target, nowMs),
        logStmt(db, className, null, "event", `A crow pecked ${target.owner_label}'s plot while nobody was guarding it.`, nowMs)
      ]);
    }
  }
  return { evRow: next, plots };
}

/* ------------------------------------------------------------------------- */
/* Snapshot (shared per class, edge-cacheable)                               */
/* ------------------------------------------------------------------------- */

function formatPlot(p, nowMs) {
  const water = Number(p.water_level) || 0;
  const health = Number(p.health_level) || 0;
  return {
    plotIndex: Number(p.plot_index),
    wingId: Number(p.wing_id),
    speciesId: Number(p.species_id),
    stage: stageForProgress(p.growth_progress),
    growthProgress: Math.round((Number(p.growth_progress) || 0) * 10) / 10,
    waterLevel: Math.round(water),
    healthLevel: Math.round(health),
    lampMode: p.lamp_mode || "sun",
    vesselType: p.vessel_type || "terracotta",
    pestType: p.pest_type || null,
    paused: isGrowthPaused(p),
    needsHelp: water < 70 || health < 85 || Boolean(p.pest_type),
    ownerLoginId: p.owner_login_id,
    ownerLabel: p.owner_label,
    pollinatedUntilMs: Number(p.pollinated_until_ms) > nowMs ? Number(p.pollinated_until_ms) : 0
  };
}

function emptyPlot(i) {
  return {
    plotIndex: i,
    wingId: getWingForPlot(i),
    speciesId: null,
    stage: 0,
    growthProgress: 0,
    waterLevel: 0,
    healthLevel: 0,
    lampMode: WING_BY_ID[getWingForPlot(i)].lamp,
    vesselType: WING_BY_ID[getWingForPlot(i)].vessel,
    pestType: null,
    paused: false,
    needsHelp: false,
    ownerLoginId: null,
    ownerLabel: null,
    pollinatedUntilMs: 0
  };
}

export async function buildGreenhouseSharedSnapshot(db, className, weather, nowMs = Date.now()) {
  await ensureGreenhouseTables(db);
  let evRow = await getEventRow(db, className);
  const boosts = parseBoosts(evRow);
  let plots = await loadTickedPlots(db, className, nowMs, weather, boosts);
  ({ evRow, plots } = await settleExpiredEvent(db, className, evRow, plots, nowMs));

  const [lbRes, totalRow, visRes, logRes] = await db.batch([
    db
      .prepare(
        `SELECT actor_login_id, MAX(actor_label) AS label, COUNT(*) AS harvests FROM greenhouse_logs
         WHERE class_name = ? AND action_type = 'harvest' GROUP BY actor_login_id ORDER BY harvests DESC LIMIT 5`
      )
      .bind(className),
    db.prepare("SELECT COUNT(*) AS cnt FROM greenhouse_logs WHERE class_name = ? AND action_type = 'harvest'").bind(className),
    db
      .prepare(
        `SELECT g.login_id, g.last_label, p.equipped_pet FROM greenhouse_gear g
         LEFT JOIN user_profiles p ON LOWER(p.login_id) = LOWER(g.login_id)
         WHERE g.last_class = ? AND g.last_visit_ms >= ? ORDER BY g.last_visit_ms DESC LIMIT 12`
      )
      .bind(className, nowMs - VISITOR_WINDOW_MS),
    db
      .prepare("SELECT actor_label, detail_text, created_ms FROM greenhouse_logs WHERE class_name = ? ORDER BY id DESC LIMIT 8")
      .bind(className)
  ]);

  const byIndex = new Map(plots.map((p) => [Number(p.plot_index), p]));
  const totalHarvests = Number(totalRow?.results?.[0]?.cnt) || 0;
  const activeBoosts = {};
  for (const [k, v] of Object.entries(boosts)) if (Number(v) > nowMs) activeBoosts[k] = Number(v);

  return {
    ok: true,
    className,
    serverNowMs: nowMs,
    weather,
    plots: Array.from({ length: GREENHOUSE_TOTAL_PLOTS }, (_, i) => (byIndex.has(i) ? formatPlot(byIndex.get(i), nowMs) : emptyPlot(i))),
    event: formatEvent(evRow, nowMs),
    wingBoosts: activeBoosts,
    tree: { totalHarvests, level: Math.min(10, Math.floor(totalHarvests / 5)) },
    leaderboard: (lbRes?.results || []).map((r) => ({ label: r.label, harvests: Number(r.harvests) || 0 })),
    visitors: (visRes?.results || []).map((r) => ({ login_id: r.login_id, label: r.last_label, equippedPet: r.equipped_pet || null })),
    logs: (logRes?.results || []).map((r) => ({ text: `${r.actor_label}: ${r.detail_text}`, createdMs: Number(r.created_ms) || 0 }))
  };
}

export async function getGreenhousePrivateState(db, user, nowMs = Date.now()) {
  await ensureGreenhouseTables(db);
  const gear = await ensureGear(db, user.login_id, nowMs);
  const [seedRes, herbRes] = await db.batch([
    db
      .prepare("SELECT id, tier, species_id, source, created_ms FROM greenhouse_seeds WHERE login_id = ? AND opened = 0 ORDER BY id ASC LIMIT 60")
      .bind(user.login_id),
    db
      .prepare("SELECT species_id, discovered_ms, harvest_count FROM greenhouse_herbarium WHERE login_id = ? ORDER BY species_id ASC")
      .bind(user.login_id)
  ]);
  let equippedPet = null;
  try {
    const prof = await db.prepare("SELECT equipped_pet FROM user_profiles WHERE LOWER(login_id) = LOWER(?)").bind(user.login_id).first();
    equippedPet = prof?.equipped_pet || null;
  } catch {
    equippedPet = null;
  }
  const today = hkDateKey(nowMs);
  return {
    equippedPet,
    seeds: (seedRes?.results || []).map((s) => ({
      id: Number(s.id),
      tier: s.tier,
      label: SEED_PACKETS[s.tier]?.label || "Seed Packet",
      speciesId: s.species_id ? Number(s.species_id) : null,
      source: s.source,
      createdMs: Number(s.created_ms) || 0
    })),
    pollenDust: Number(gear?.pollen_dust) || 0,
    helpCountToday: gear?.help_day_hk === today ? Number(gear.help_count_today) || 0 : 0,
    helpLimit: GREENHOUSE_HELP_DAILY_LIMIT,
    herbarium: (herbRes?.results || []).map((h) => ({
      speciesId: Number(h.species_id),
      discoveredMs: Number(h.discovered_ms) || 0,
      harvestCount: Number(h.harvest_count) || 0
    }))
  };
}

/** Merge the shared class snapshot with the viewer's private state. */
export function composeGreenhouseState(shared, privateState, user, { points } = {}) {
  const meLower = String(user?.login_id || "").toLowerCase();
  const { equippedPet, ...priv } = privateState || {};
  return {
    ...shared,
    ok: true,
    isAdmin: isStaffUser(user),
    availableClasses: getAvailableGreenhouseClasses(user),
    me: {
      login_id: user?.login_id,
      display_name: user?.display_name,
      class: user?.class,
      class_number: user?.class_number,
      role: user?.role,
      points: points ?? user?.points ?? 0,
      label: getGreenhouseUserLabel(user),
      equipped_pet: equippedPet || null
    },
    plots: (shared?.plots || []).map((p) => ({
      ...p,
      isMine: Boolean(p.ownerLoginId) && String(p.ownerLoginId).toLowerCase() === meLower
    })),
    private: priv
  };
}

async function finishMutation(db, user, className, weather, nowMs, body) {
  const shared = await buildGreenhouseSharedSnapshot(db, className, weather, nowMs);
  const priv = await getGreenhousePrivateState(db, user, nowMs);
  let points = body.points;
  if (points === undefined || points === null) {
    const row = await db.prepare("SELECT points FROM users WHERE LOWER(login_id) = LOWER(?)").bind(user.login_id).first();
    points = row?.points ?? user.points ?? 0;
  }
  return {
    status: 200,
    shared,
    body: {
      ok: true,
      coinsAwarded: 0,
      pollenAwarded: 0,
      bondsAwarded: 0,
      ...body,
      points,
      state: composeGreenhouseState(shared, priv, user, { points })
    }
  };
}

function fail(status, error) {
  return { status, body: { ok: false, error } };
}

function parsePlotIndex(raw) {
  const n = Number(raw);
  return Number.isInteger(n) && n >= 0 && n < GREENHOUSE_TOTAL_PLOTS ? n : null;
}

/* ------------------------------------------------------------------------- */
/* Planting                                                                  */
/* ------------------------------------------------------------------------- */

export async function plantGreenhouseSeed(db, user, payload = {}, { weather, nowMs = Date.now(), rng = Math.random } = {}) {
  await ensureGreenhouseTables(db);
  const className = resolveGreenhouseClass(user, payload.className);
  const plotIndex = parsePlotIndex(payload.plotIndex);
  const seedId = Number(payload.seedId);
  if (plotIndex === null) return fail(400, "Choose a plot to plant in.");
  if (!Number.isInteger(seedId) || seedId <= 0) return fail(400, "Choose a seed packet from your Seed Satchel.");

  const seed = await db
    .prepare("SELECT * FROM greenhouse_seeds WHERE id = ? AND login_id = ? AND opened = 0")
    .bind(seedId, user.login_id)
    .first();
  if (!seed) return fail(404, "That seed packet is not in your Seed Satchel.");

  if (!isStaffUser(user)) {
    const mine = await db
      .prepare("SELECT COUNT(*) AS cnt FROM greenhouse_plots WHERE class_name = ? AND LOWER(owner_login_id) = LOWER(?)")
      .bind(className, user.login_id)
      .first();
    if ((Number(mine?.cnt) || 0) >= GREENHOUSE_MAX_PLOTS_PER_STUDENT) {
      return fail(400, `You are already caring for ${GREENHOUSE_MAX_PLOTS_PER_STUDENT} plants. Harvest a bloom to free a plot.`);
    }
  }

  const wingId = getWingForPlot(plotIndex);
  const species = seed.species_id && SPECIES_BY_ID[seed.species_id]
    ? SPECIES_BY_ID[seed.species_id]
    : rollSpeciesFromPacket(seed.tier, wingId, rng);
  const label = getGreenhouseUserLabel(user);
  const classNum = Number.isFinite(Number(user.class_number)) ? Number(user.class_number) : null;

  const ins = await db
    .prepare(
      `INSERT OR IGNORE INTO greenhouse_plots (class_name, plot_index, wing_id, owner_login_id, owner_name, owner_class_number, owner_label,
         species_id, stage, growth_progress, water_level, health_level, lamp_mode, vessel_type, pest_type, pollinated_until_ms, planted_ms, last_tick_ms, updated_ms)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, 0, 0, 70, 100, ?, ?, NULL, 0, ?, ?, ?)`
    )
    .bind(
      className, plotIndex, wingId, user.login_id, user.display_name || user.login_id, classNum, label,
      species.id, species.idealLamp, species.vessel, nowMs, nowMs, nowMs
    )
    .run();
  if (!ins?.meta?.changes) return fail(409, "Someone has already planted in that plot. Pick an empty one.");

  const opened = await db.prepare("UPDATE greenhouse_seeds SET opened = 1 WHERE id = ? AND opened = 0").bind(seedId).run();
  if (!opened?.meta?.changes) {
    await db.prepare("DELETE FROM greenhouse_plots WHERE class_name = ? AND plot_index = ?").bind(className, plotIndex).run();
    return fail(409, "That seed packet was already used.");
  }

  const herb = await db
    .prepare("INSERT OR IGNORE INTO greenhouse_herbarium (login_id, species_id, discovered_ms, harvest_count) VALUES (?, ?, ?, 0)")
    .bind(user.login_id, species.id, nowMs)
    .run();
  const discovered = Boolean(herb?.meta?.changes);
  await logStmt(db, className, user, "plant", `planted ${species.name} in ${WING_BY_ID[wingId].name}.`, nowMs).run();

  return finishMutation(db, user, className, weather, nowMs, {
    message: discovered
      ? `New Herbarium discovery: ${species.name}! It is now available as a potted plant in your House.`
      : `You planted ${species.name}.`,
    speciesId: species.id,
    tier: seed.tier,
    discovered
  });
}

/* ------------------------------------------------------------------------- */
/* Tending with the four FREE tools                                          */
/* ------------------------------------------------------------------------- */

const VALID_TOOLS = new Set(["water", "mist", "lamp", "care", "harvest"]);

async function consumeHelpSlot(db, loginId, nowMs) {
  const today = hkDateKey(nowMs);
  await ensureGear(db, loginId, nowMs);
  await db
    .prepare("UPDATE greenhouse_gear SET help_day_hk = ?, help_count_today = 0 WHERE login_id = ? AND help_day_hk != ?")
    .bind(today, loginId, today)
    .run();
  const res = await db
    .prepare(
      "UPDATE greenhouse_gear SET help_count_today = help_count_today + 1, pollen_dust = pollen_dust + 1, updated_ms = ? WHERE login_id = ? AND help_count_today < ?"
    )
    .bind(nowMs, loginId, GREENHOUSE_HELP_DAILY_LIMIT)
    .run();
  return Boolean(res?.meta?.changes);
}

export async function tendGreenhousePlot(db, user, payload = {}, { weather, nowMs = Date.now() } = {}) {
  await ensureGreenhouseTables(db);
  const className = resolveGreenhouseClass(user, payload.className);
  const plotIndex = parsePlotIndex(payload.plotIndex);
  const tool = String(payload.tool || "").trim().toLowerCase();
  if (plotIndex === null) return fail(400, "Choose a plot.");
  if (!VALID_TOOLS.has(tool)) return fail(400, "Unknown tool.");

  const evRow = await getEventRow(db, className);
  const boosts = parseBoosts(evRow);
  const row = await db
    .prepare("SELECT * FROM greenhouse_plots WHERE class_name = ? AND plot_index = ?")
    .bind(className, plotIndex)
    .first();
  if (!row) return fail(404, "This plot is empty. Plant a seed from your Seed Satchel first.");
  const plot = tickWithBoost(row, nowMs, weather, boosts);
  const species = SPECIES_BY_ID[plot.species_id];
  const isOwner = String(plot.owner_login_id).toLowerCase() === String(user.login_id).toLowerCase();
  const neededHelp = Number(plot.water_level) < 70 || Number(plot.health_level) < 85 || Boolean(plot.pest_type);

  const stmts = [];
  let coins = 0;
  let pollen = 0;
  let helped = false;
  let harvested = false;
  let pestCleared = false;
  let message = "";

  if (tool === "harvest") {
    if (!isOwner && !isStaffUser(user)) return fail(403, "Only the gardener who planted this bloom can harvest it.");
    if (stageForProgress(plot.growth_progress) < 3) return fail(400, "This plant is not a Mature Bloom yet.");
    await ensureGear(db, plot.owner_login_id, nowMs);
    stmts.push(
      db.prepare("DELETE FROM greenhouse_plots WHERE class_name = ? AND plot_index = ?").bind(className, plotIndex),
      db
        .prepare(
          `INSERT INTO greenhouse_herbarium (login_id, species_id, discovered_ms, harvest_count) VALUES (?, ?, ?, 1)
           ON CONFLICT(login_id, species_id) DO UPDATE SET harvest_count = greenhouse_herbarium.harvest_count + 1`
        )
        .bind(plot.owner_login_id, plot.species_id, nowMs),
      db
        .prepare("UPDATE greenhouse_gear SET pollen_dust = pollen_dust + 2, total_harvests = total_harvests + 1, updated_ms = ? WHERE login_id = ?")
        .bind(nowMs, plot.owner_login_id),
      logStmt(db, className, user, "harvest", `harvested a ${species?.name || "bloom"}.`, nowMs)
    );
    pollen = 2;
    harvested = true;
    message = `Harvested ${species?.name || "bloom"}! +2 Pollen Dust. The plot is ready for a new seed.`;
  } else {
    if (tool === "water") {
      plot.water_level = clamp(Number(plot.water_level) + 45, 0, 100);
      message = "Watered with the Copper Watering Can.";
    } else if (tool === "mist") {
      plot.water_level = clamp(Number(plot.water_level) + 20, 0, 100);
      plot.health_level = clamp(Number(plot.health_level) + 5, 0, 100);
      if (plot.pest_type === "aphids") {
        plot.pest_type = null;
        pestCleared = true;
      }
      message = "Misted with the Ultrasonic Misting Sprayer.";
    } else if (tool === "care") {
      plot.health_level = clamp(Number(plot.health_level) + 35, 0, 100);
      if (plot.pest_type) {
        plot.pest_type = null;
        pestCleared = true;
      }
      message = "Pruned and treated with Botanical Shears & Care Tonic.";
    } else if (tool === "lamp") {
      plot.lamp_mode = plot.lamp_mode === "moon" ? "sun" : "moon";
      message = `Grow-Lamp switched to ${plot.lamp_mode === "moon" ? "Moon" : "Sun"} mode.`;
    }
    stmts.push(writePlotStmt(db, plot, nowMs));

    if (pestCleared) {
      coins += RESCUE_COINS;
      message += ` Pests cleared! +${RESCUE_COINS} Coins rescue reward.`;
      stmts.push(
        db
          .prepare(
            "UPDATE greenhouse_events SET active = 0, resolved_by = ? WHERE class_name = ? AND active = 1 AND target_plot_index = ? AND event_type IN ('aphids', 'blight')"
          )
          .bind(user.login_id, className, plotIndex),
        logStmt(db, className, user, "rescue", `cleared pests from ${plot.owner_label}'s ${species?.name || "plant"}.`, nowMs)
      );
    }

    if (!isOwner && neededHelp && tool !== "lamp") {
      helped = await consumeHelpSlot(db, user.login_id, nowMs);
      if (helped) {
        coins += HELP_COINS;
        pollen += 1;
        message += ` Thanks for helping ${plot.owner_label}! +${HELP_COINS} Coins, +1 Pollen Dust.`;
        stmts.push(logStmt(db, className, user, "help", `helped ${plot.owner_label}'s ${species?.name || "plant"}.`, nowMs));
      } else {
        message += " (Daily helper rewards used up - your classmate still appreciates it!)";
      }
    }
  }

  if (stmts.length) await db.batch(stmts);
  const points = coins > 0 ? await awardCoins(db, user.login_id, coins) : undefined;

  return finishMutation(db, user, className, weather, nowMs, {
    message: message.trim(),
    coinsAwarded: coins,
    pollenAwarded: pollen,
    helped,
    harvested,
    speciesId: plot.species_id,
    ...(points !== undefined && points !== null ? { points } : {})
  });
}

/* ------------------------------------------------------------------------- */
/* Free cross-pollination (3 Pollen Dust, 0 Coins)                           */
/* ------------------------------------------------------------------------- */

export async function crossPollinateGreenhouse(db, user, payload = {}, { weather, nowMs = Date.now(), rng = Math.random } = {}) {
  await ensureGreenhouseTables(db);
  const className = resolveGreenhouseClass(user, payload.className);
  const a = parsePlotIndex(payload.plotIndexA);
  const b = parsePlotIndex(payload.plotIndexB);
  if (a === null || b === null || a === b) return fail(400, "Choose two different Mature Blooms.");

  const evRow = await getEventRow(db, className);
  const boosts = parseBoosts(evRow);
  const res = await db
    .prepare("SELECT * FROM greenhouse_plots WHERE class_name = ? AND plot_index IN (?, ?)")
    .bind(className, a, b)
    .all();
  const parents = (res.results || []).map((r) => tickWithBoost(r, nowMs, weather, boosts));
  if (parents.length !== 2) return fail(404, "Both parent plots need a plant.");
  for (const p of parents) {
    if (stageForProgress(p.growth_progress) < 3) return fail(400, "Both parents must be Mature Blooms.");
    if (Number(p.health_level) < 70) return fail(400, "Both parents must be healthy (Health 70+). Tend them first.");
  }

  await ensureGear(db, user.login_id, nowMs);
  const pay = await db
    .prepare("UPDATE greenhouse_gear SET pollen_dust = pollen_dust - ?, updated_ms = ? WHERE login_id = ? AND pollen_dust >= ?")
    .bind(GREENHOUSE_POLLINATE_COST, nowMs, user.login_id, GREENHOUSE_POLLINATE_COST)
    .run();
  if (!pay?.meta?.changes) return fail(400, `You need ${GREENHOUSE_POLLINATE_COST} Pollen Dust to cross-pollinate.`);

  const bonus = parents.some((p) => Number(p.pollinated_until_ms) > nowMs) ? 0.15 : 0;
  const child = resolveCrossPollination(parents[0].species_id, parents[1].species_id, { hybridBonus: bonus }, rng);
  await db.batch([
    db
      .prepare(
        "INSERT INTO greenhouse_seeds (login_id, tier, species_id, source, source_ref, opened, created_ms) VALUES (?, 'hybrid', ?, 'pollinate', ?, 0, ?)"
      )
      .bind(user.login_id, child.id, randomId("pol"), nowMs),
    logStmt(db, className, user, "pollinate", `cross-pollinated a new ${child.name} seed.`, nowMs)
  ]);

  return finishMutation(db, user, className, weather, nowMs, {
    message: `Cross-pollination success! A ${child.name} Hybrid Cultivar Seed was added to your Seed Satchel.`,
    speciesId: child.id,
    pollenAwarded: -GREENHOUSE_POLLINATE_COST
  });
}

/* ------------------------------------------------------------------------- */
/* Event roll & interaction                                                  */
/* ------------------------------------------------------------------------- */

export async function rollGreenhouseEvent(db, user, payload = {}, { weather = {}, nowMs = Date.now(), rng = Math.random, forceChance = null } = {}) {
  await ensureGreenhouseTables(db);
  const className = resolveGreenhouseClass(user, payload.className);
  await ensureGear(db, user.login_id, nowMs);
  await db
    .prepare("UPDATE greenhouse_gear SET last_class = ?, last_label = ?, last_visit_ms = ? WHERE login_id = ?")
    .bind(className, getGreenhouseUserLabel(user), nowMs, user.login_id)
    .run();

  let evRow = await getEventRow(db, className);
  const boosts = parseBoosts(evRow);
  let plots = await loadTickedPlots(db, className, nowMs, weather, boosts);
  ({ evRow, plots } = await settleExpiredEvent(db, className, evRow, plots, nowMs));

  let rolled = false;
  let event = null;
  const activeEvent = formatEvent(evRow, nowMs);
  if (!activeEvent && nowMs >= (Number(evRow.next_roll_ms) || 0)) {
    const nextRoll = nowMs + Math.round((3 + rng() * 2) * 60000);
    const claim = await db
      .prepare("UPDATE greenhouse_events SET next_roll_ms = ? WHERE class_name = ? AND next_roll_ms <= ? AND (active = 0 OR expires_ms <= ?)")
      .bind(nextRoll, className, nowMs, nowMs)
      .run();
    const chance = forceChance !== null ? forceChance : getEventTriggerChance(rng);
    if (claim?.meta?.changes && rng() < chance) {
      rolled = true;
      event = await startGreenhouseEvent(db, className, plots, boosts, weather, nowMs, rng);
    }
  }

  return finishMutation(db, user, className, weather, nowMs, {
    message: event ? `${event.label}!` : "",
    rolled,
    event
  });
}

async function startGreenhouseEvent(db, className, plots, boosts, weather, nowMs, rng) {
  const planted = plots.filter((p) => p.species_id);
  const type = pickGreenhouseEventType(weather, { hasPlants: planted.length > 0 }, rng);
  const meta = GREENHOUSE_EVENTS[type];
  let target = planted.length ? planted[Math.floor(rng() * planted.length) % planted.length] : null;
  let wingId = target ? Number(target.wing_id) : 1 + Math.floor(rng() * 4);
  if (type === "fireflies") {
    wingId = 4;
    const w4 = planted.filter((p) => Number(p.wing_id) === 4);
    target = w4.length ? w4[Math.floor(rng() * w4.length) % w4.length] : null;
  }
  if (type === "drone") {
    wingId = 0;
    target = null;
  }
  const stmts = [];
  const wingPlots = plots.filter((p) => p.species_id && Number(p.wing_id) === wingId);

  if (type === "aphids" && target) {
    target.pest_type = "aphids";
    target.health_level = clamp(Number(target.health_level) - 15, 5, 100);
    stmts.push(writePlotStmt(db, target, nowMs));
  } else if (type === "blight" && target) {
    target.pest_type = "blight";
    target.health_level = clamp(Number(target.health_level) - 25, 5, 100);
    stmts.push(writePlotStmt(db, target, nowMs));
  } else if (type === "mantis") {
    for (const p of wingPlots) {
      if (p.pest_type === "aphids") p.pest_type = null;
      p.health_level = clamp(Number(p.health_level) + 25, 0, 100);
      stmts.push(writePlotStmt(db, p, nowMs));
    }
    stmts.push(db.prepare("UPDATE greenhouse_events SET active = 0 WHERE class_name = ? AND event_type = 'aphids'").bind(className));
  } else if (type === "rainbow") {
    for (const p of wingPlots) {
      p.water_level = 100;
      p.health_level = clamp(Number(p.health_level) + 20, 0, 100);
      stmts.push(writePlotStmt(db, p, nowMs));
    }
  } else if (type === "fireflies") {
    for (const p of wingPlots) {
      p.growth_progress = clamp(Number(p.growth_progress) + 35, 0, 100);
      p.health_level = 100;
      stmts.push(writePlotStmt(db, p, nowMs));
    }
  }

  const eventId = randomId(type);
  stmts.push(
    db
      .prepare(
        `UPDATE greenhouse_events SET event_id = ?, event_type = ?, rarity = ?, wing_id = ?, target_plot_index = ?,
           started_ms = ?, expires_ms = ?, active = 1, resolved_by = '' WHERE class_name = ?`
      )
      .bind(eventId, type, meta.rarity, wingId, target ? Number(target.plot_index) : -1, nowMs, nowMs + meta.durationMs, className),
    logStmt(db, className, null, "event", `${meta.label} appeared${wingId ? ` in ${WING_BY_ID[wingId].name}` : " in the Central Rotunda"}.`, nowMs)
  );
  await db.batch(stmts);
  return {
    eventId,
    type,
    rarity: meta.rarity,
    beneficial: meta.beneficial,
    label: meta.label,
    wingId,
    targetPlotIndex: target ? Number(target.plot_index) : -1,
    startedMs: nowMs,
    expiresMs: nowMs + meta.durationMs
  };
}

export async function interactGreenhouseEvent(db, user, payload = {}, { weather = {}, nowMs = Date.now(), rng = Math.random } = {}) {
  await ensureGreenhouseTables(db);
  const className = resolveGreenhouseClass(user, payload.className);
  const eventId = String(payload.eventId || "").trim();
  const tool = String(payload.tool || "").trim().toLowerCase();
  const evRow = await getEventRow(db, className);
  const ev = formatEvent(evRow, nowMs);
  if (!ev || ev.eventId !== eventId) return fail(409, "That visitor has already left the greenhouse.");

  if (ev.type === "aphids" || ev.type === "blight") {
    const okTool = ev.type === "aphids" ? tool === "mist" || tool === "care" : tool === "care";
    if (!okTool) {
      return fail(400, ev.type === "aphids" ? "Use the Ultrasonic Mister or Botanical Shears & Care Tonic." : "Use Botanical Shears & Care Tonic to prune the blight.");
    }
    return tendGreenhousePlot(db, user, { className, plotIndex: ev.targetPlotIndex, tool }, { weather, nowMs });
  }
  if (["mantis", "rainbow", "fireflies"].includes(ev.type)) {
    return finishMutation(db, user, className, weather, nowMs, { message: `${ev.label} is already helping the greenhouse!` });
  }

  const claim = await db
    .prepare("UPDATE greenhouse_events SET active = 0, resolved_by = ? WHERE class_name = ? AND event_id = ? AND active = 1")
    .bind(user.login_id, className, eventId)
    .run();
  if (!claim?.meta?.changes) return fail(409, "A classmate got there first!");

  let coins = 0;
  let pollen = 0;
  let bonds = 0;
  let message = "";
  const stmts = [];
  await ensureGear(db, user.login_id, nowMs);

  if (ev.type === "bee") {
    pollen = 2;
    stmts.push(
      db.prepare("UPDATE greenhouse_gear SET pollen_dust = pollen_dust + 2, updated_ms = ? WHERE login_id = ?").bind(nowMs, user.login_id),
      db
        .prepare("UPDATE greenhouse_plots SET pollinated_until_ms = ? WHERE class_name = ? AND wing_id = ?")
        .bind(nowMs + 30 * 60000, className, ev.wingId)
    );
    message = `The honeybee pollinated ${WING_BY_ID[ev.wingId]?.name || "the wing"}! +2 Pollen Dust and +15% hybrid odds for 30 minutes.`;
  } else if (ev.type === "butterfly") {
    const boosts = parseBoosts(evRow);
    boosts[String(ev.wingId)] = nowMs + 30 * 60000;
    // Settle growth up to now before the aura starts so the boost is not applied retroactively.
    await loadTickedPlots(db, className, nowMs, weather, parseBoosts(evRow), { persist: true });
    await db.prepare("UPDATE greenhouse_plots SET last_tick_ms = ? WHERE class_name = ? AND wing_id = ?").bind(nowMs, className, ev.wingId).run();
    stmts.push(db.prepare("UPDATE greenhouse_events SET wing_boost_json = ? WHERE class_name = ?").bind(JSON.stringify(boosts), className));
    message = `The Swallowtail Butterfly blessed ${WING_BY_ID[ev.wingId]?.name || "the wing"} with a 30-minute 2x Growth Aura!`;
  } else if (ev.type === "crow") {
    if (nowMs - ev.startedMs > CROW_WINDOW_MS) return fail(409, "The crow already flew off.");
    coins = CROW_COINS;
    bonds = CROW_BONDS;
    message = `You shooed the crow away! +${CROW_COINS} Guardian Coins and +${CROW_BONDS} DEFEND! Bonds.`;
  } else if (ev.type === "drone") {
    const tier = rng() < 0.7 ? "cloudforest" : "celestial";
    stmts.push(
      db
        .prepare("INSERT INTO greenhouse_seeds (login_id, tier, species_id, source, source_ref, opened, created_ms) VALUES (?, ?, NULL, 'drone', ?, 0, ?)")
        .bind(user.login_id, tier, `drone-${eventId}`, nowMs)
    );
    message = `You caught the Clockwork Botanist Drone's Mystery Seed: ${SEED_PACKETS[tier].label}!`;
  }
  stmts.push(logStmt(db, className, user, "event", `responded to the ${ev.label}.`, nowMs));
  await db.batch(stmts);

  let points;
  if (coins > 0) points = await awardCoins(db, user.login_id, coins);
  let bondClass = null;
  if (bonds > 0) {
    try {
      const dep = await depositExactClassBonds(db, user, { game: "greenhouse", bondsAwarded: bonds, label: "Skyline Greenhouse Crow Guard" }, nowMs);
      bondClass = dep?.bondClass || null;
    } catch {
      bonds = 0;
    }
  }

  return finishMutation(db, user, className, weather, nowMs, {
    message,
    coinsAwarded: coins,
    pollenAwarded: pollen,
    bondsAwarded: bonds,
    bondClass,
    ...(points !== undefined && points !== null ? { points } : {})
  });
}

/* ------------------------------------------------------------------------- */
/* Variable post-game seed drops (earned-only, never sold)                   */
/* ------------------------------------------------------------------------- */

export const SEED_DROP_TABLES = {
  stage: { chance: 0.35, highAccuracyChance: 0.5, split: { meadow: 65, cloudforest: 28, celestial: 7 } },
  daily: { chance: 0.55, split: { meadow: 45, cloudforest: 40, celestial: 15 } },
  live: { chance: 0.65, topChance: 0.85, split: { meadow: 40, cloudforest: 42, celestial: 18 } },
  mp: { chance: 0.45, topChance: 0.65, split: { meadow: 50, cloudforest: 35, celestial: 15 } },
  playground: { chance: 0.3, split: { meadow: 60, cloudforest: 30, celestial: 10 } }
};
export const SEED_DROP_PITY_STEP = 0.08;

export function computeSeedDropChance(kind, { accuracy = null, topThree = false, missStreak = 0 } = {}) {
  const t = SEED_DROP_TABLES[kind] || SEED_DROP_TABLES.stage;
  let base = t.chance;
  if (kind === "stage" && Number(accuracy) >= 90) base = t.highAccuracyChance;
  if ((kind === "live" || kind === "mp") && topThree) base = t.topChance;
  return Math.min(0.95, base + SEED_DROP_PITY_STEP * Math.max(0, Number(missStreak) || 0));
}

export function pickSeedDropTier(kind, rng = Math.random) {
  const split = (SEED_DROP_TABLES[kind] || SEED_DROP_TABLES.stage).split;
  const total = split.meadow + split.cloudforest + split.celestial;
  let r = rng() * total;
  for (const tier of ["meadow", "cloudforest", "celestial"]) {
    r -= split[tier];
    if (r <= 0) return tier;
  }
  return "celestial";
}

/**
 * Roll a seed drop for an ELIGIBLE completed session (caller enforces the 50% rule; we re-check accuracy).
 * Idempotent per sourceRef. Returns { drop: {tier,label}|null, duplicate }.
 */
export async function rollSeedDrop(db, user, { kind = "stage", accuracy = null, topThree = false, sourceRef } = {}, { rng = Math.random, nowMs = Date.now() } = {}) {
  if (!user?.login_id || !sourceRef) return { drop: null, duplicate: false };
  if (accuracy !== null && accuracy !== undefined && Number(accuracy) < 50) return { drop: null, duplicate: false };
  await ensureGreenhouseTables(db);
  const ref = String(sourceRef).slice(0, 160);
  const ins = await db
    .prepare("INSERT OR IGNORE INTO greenhouse_drop_rolls (source_ref, login_id, kind, hit, tier, created_ms) VALUES (?, ?, ?, 0, NULL, ?)")
    .bind(ref, user.login_id, kind, nowMs)
    .run();
  if (!ins?.meta?.changes) {
    const prev = await db.prepare("SELECT hit, tier FROM greenhouse_drop_rolls WHERE source_ref = ?").bind(ref).first();
    const drop = prev && Number(prev.hit) && prev.tier ? { tier: prev.tier, label: SEED_PACKETS[prev.tier].label } : null;
    return { drop, duplicate: true };
  }
  const gear = await ensureGear(db, user.login_id, nowMs);
  const chance = computeSeedDropChance(kind, { accuracy, topThree, missStreak: gear?.miss_streak });
  if (rng() < chance) {
    const tier = pickSeedDropTier(kind, rng);
    await db.batch([
      db
        .prepare("INSERT OR IGNORE INTO greenhouse_seeds (login_id, tier, species_id, source, source_ref, opened, created_ms) VALUES (?, ?, NULL, ?, ?, 0, ?)")
        .bind(user.login_id, tier, kind, ref, nowMs),
      db.prepare("UPDATE greenhouse_gear SET miss_streak = 0, updated_ms = ? WHERE login_id = ?").bind(nowMs, user.login_id),
      db.prepare("UPDATE greenhouse_drop_rolls SET hit = 1, tier = ? WHERE source_ref = ?").bind(tier, ref)
    ]);
    return { drop: { tier, label: SEED_PACKETS[tier].label }, duplicate: false };
  }
  await db
    .prepare("UPDATE greenhouse_gear SET miss_streak = miss_streak + 1, updated_ms = ? WHERE login_id = ?")
    .bind(nowMs, user.login_id)
    .run();
  return { drop: null, duplicate: false };
}

/** Safe wrapper used by score/LIVE/MP hooks: never throws, returns {tier,label}|null. */
export async function safeRollSeedDrop(db, user, opts, extra) {
  try {
    const r = await rollSeedDrop(db, user, opts, extra);
    return r.drop;
  } catch (err) {
    console.error(JSON.stringify({ event: "greenhouse_seed_drop_error", error: String(err) }));
    return null;
  }
}

/** Seed drop for a completed hub stage, honouring the once-per-day Teacher's Pick / Daily 2x Quest table. */
export async function rollStageSeedDrop(db, user, { game, runId, accuracy = null, isPick = false, todayHk = hkDateKey() } = {}, extra = {}) {
  try {
    if (accuracy !== null && accuracy !== undefined && Number(accuracy) < 50) return null;
    if (isPick) {
      const r = await rollSeedDrop(db, user, { kind: "daily", accuracy, sourceRef: `pick-${todayHk}-${game}-${user.login_id}` }, extra);
      if (!r.duplicate) return r.drop;
    }
    const r2 = await rollSeedDrop(db, user, { kind: "stage", accuracy, sourceRef: `stage-${user.login_id}-${runId || `${game}-${Date.now()}`}` }, extra);
    return r2.drop;
  } catch (err) {
    console.error(JSON.stringify({ event: "greenhouse_stage_drop_error", error: String(err) }));
    return null;
  }
}

export async function getSeedDropByRef(db, sourceRef) {
  try {
    const row = await db.prepare("SELECT hit, tier FROM greenhouse_drop_rolls WHERE source_ref = ?").bind(String(sourceRef)).first();
    return row && Number(row.hit) && row.tier ? { tier: row.tier, label: SEED_PACKETS[row.tier].label } : null;
  } catch {
    return null;
  }
}

/* ------------------------------------------------------------------------- */
/* House (POH) unlocks                                                       */
/* ------------------------------------------------------------------------- */

export async function getGreenhouseHerbariumSpeciesIds(db, loginId) {
  try {
    const res = await db
      .prepare("SELECT species_id FROM greenhouse_herbarium WHERE LOWER(login_id) = LOWER(?) ORDER BY species_id ASC")
      .bind(loginId)
      .all();
    return (res.results || []).map((r) => Number(r.species_id)).filter((n) => SPECIES_BY_ID[n]);
  } catch {
    return [];
  }
}
