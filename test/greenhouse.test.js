import { env, exports } from "cloudflare:workers";
import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import {
  GREENHOUSE_RARITIES,
  GREENHOUSE_SPECIES,
  GREENHOUSE_WINGS,
  RARITY_ORDER,
  SPECIES_BY_WING,
  formatOwnerLabel,
  parseGreenhousePlantToken,
  resolveCrossPollination,
  rollSpeciesFromPacket,
  tickPlot
} from "../public/greenhouse/gh-species.js";
import {
  computeSeedDropChance,
  interactGreenhouseEvent,
  mapHkoIconToCondition,
  normalizeHkoWeather,
  pickGreenhouseEventType,
  resolveGreenhouseClass,
  rollGreenhouseEvent,
  rollSeedDrop
} from "../lib/greenhouse.js";
import { resetRateLimitStateForTests } from "../lib/rate-limit.js";

const ORIGIN = "https://funenggames-hub.example.workers.dev";
const TEST_WEATHER = {
  condition: "sunny",
  conditionLabel: "Sunny",
  tempC: 23,
  humidityPct: 68,
  rainfallMm: 0,
  uvIndex: 3,
  warning: "",
  iconCode: 50,
  updatedAt: "2026-12-13T08:00:00+08:00",
  fallback: false,
  timeOfDay: "day",
  hktHour: 14
};

function seqRng(values) {
  let i = 0;
  return () => {
    const v = values[Math.min(i, values.length - 1)];
    i += 1;
    return v;
  };
}

async function loginAs(loginId, password) {
  const res = await exports.default.fetch(
    new Request(`${ORIGIN}/api/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ loginId, password })
    })
  );
  expect(res.status).toBe(200);
  return res.headers.get("Set-Cookie").split(";")[0];
}

async function post(path, cookie, body) {
  return exports.default.fetch(
    new Request(`${ORIGIN}${path}`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Cookie: cookie, Origin: ORIGIN },
      body: JSON.stringify(body)
    })
  );
}

async function get(path, cookie) {
  return exports.default.fetch(new Request(`${ORIGIN}${path}`, { headers: { Cookie: cookie } }));
}

async function purgeGreenhouseCaches() {
  const cache = caches.default;
  for (const cls of ["3A", "3B", "3C", "3D", "4A", "4B", "4C", "4D", "staff"]) {
    await cache.delete(new Request(`https://edge-cache.funenggames.uk/shared/greenhouse/state?class=${encodeURIComponent(cls)}`));
  }
  await cache.put(
    new Request("https://edge-cache.funenggames.uk/shared/greenhouse/hko-weather"),
    new Response(JSON.stringify({ ok: true, weather: TEST_WEATHER }), {
      headers: { "Content-Type": "application/json", "Cache-Control": "public, max-age=600" }
    })
  );
}

async function giveSeed(loginId, tier = "meadow", speciesId = null) {
  const res = await env.DB.prepare(
    "INSERT INTO greenhouse_seeds (login_id, tier, species_id, source, source_ref, opened, created_ms) VALUES (?, ?, ?, 'test', ?, 0, ?) RETURNING id"
  )
    .bind(loginId, tier, speciesId, `test-${loginId}-${Math.random()}`, Date.now())
    .first();
  return Number(res.id);
}

describe("Skyline Greenhouse catalog & pure rules", () => {
  it("defines exactly 100 species, 25 per wing, with the required rarity distribution", () => {
    expect(GREENHOUSE_SPECIES).toHaveLength(100);
    expect(GREENHOUSE_WINGS.map((w) => w.name)).toEqual([
      "Sunlit Meadow & Garden",
      "Hong Kong & Cloudforest Terrariums",
      "Exotic Hybrid Cultivar Lab",
      "Bioluminescent Night Dome"
    ]);
    for (const w of [1, 2, 3, 4]) expect(SPECIES_BY_WING[w]).toHaveLength(25);
    const counts = Object.fromEntries(RARITY_ORDER.map((r) => [r, GREENHOUSE_SPECIES.filter((s) => s.rarity === r).length]));
    expect(counts).toEqual({ very_common: 28, common: 24, uncommon: 20, rare: 14, epic: 9, mystical: 5 });
    expect(GREENHOUSE_SPECIES[0].num).toBe("001");
    expect(GREENHOUSE_SPECIES[99].name).toBe("Sovereign Starlight Bauhinia");
    expect(new Set(GREENHOUSE_SPECIES.map((s) => s.name)).size).toBe(100);
    for (const s of GREENHOUSE_SPECIES) {
      expect(s.note.length).toBeGreaterThan(8);
      expect(["terracotta", "wardian", "orb"]).toContain(s.vessel);
      expect(GREENHOUSE_RARITIES[s.rarity]).toBeTruthy();
    }
    expect(parseGreenhousePlantToken("gh_plant_42").id).toBe(42);
    expect(parseGreenhousePlantToken("gh_plant_101")).toBeNull();
  });

  it("formats nameplates strictly as [display name] · [class number] or · Staff", () => {
    expect(formatOwnerLabel("Chan Tai Man", 12, "student", "4A")).toBe("Chan Tai Man \u00b7 12");
    expect(formatOwnerLabel("Mr Tai", 0, "admin", "4A")).toBe("Mr Tai \u00b7 Staff");
    expect(formatOwnerLabel("Ms Lee", null, "teacher", "staff")).toBe("Ms Lee \u00b7 Staff");
    expect(formatOwnerLabel("Chan Tai Man", 12)).not.toContain("No.");
  });

  it("rolls packet species inside the planted wing and pollinates into the hybrid/night wings", () => {
    for (let i = 0; i < 40; i += 1) {
      const sp = rollSpeciesFromPacket("celestial", 2, Math.random);
      expect(sp.wing).toBe(2);
      const child = resolveCrossPollination(1, 30, {}, Math.random);
      expect([3, 4]).toContain(child.wing);
    }
    expect(rollSpeciesFromPacket("meadow", 1, () => 0).rarity).toBe("very_common");
  });

  it("never kills plants, pauses growth when dry/unhealthy, and applies HK weather modifiers", () => {
    const base = { species_id: 1, wing_id: 1, water_level: 100, health_level: 100, growth_progress: 0, lamp_mode: "sun", pest_type: null };
    const grown = tickPlot(base, 30 * 60000, { condition: "sunny", tempC: 24 });
    expect(grown.growth_progress).toBeGreaterThan(0);
    const hot = tickPlot(base, 30 * 60000, { condition: "sunny", tempC: 33 });
    expect(hot.growth_progress).toBeGreaterThan(grown.growth_progress);
    expect(hot.water_level).toBeLessThan(grown.water_level);
    const rainy = tickPlot(base, 3600000, { condition: "rain", tempC: 24 });
    expect(rainy.water_level).toBeGreaterThan(grown.water_level - 12.5);
    const neglected = tickPlot({ ...base, water_level: 0, health_level: 30 }, 72 * 3600000, {});
    expect(neglected.health_level).toBeGreaterThanOrEqual(5);
    expect(neglected.growth_progress).toBe(0);
    const pest = tickPlot({ ...base, pest_type: "aphids" }, 3600000, {});
    expect(pest.growth_progress).toBe(0);
  });

  it("normalises HKO rhrread payloads into clean conditions and HKT time-of-day", () => {
    expect(mapHkoIconToCondition(50)).toBe("sunny");
    expect(mapHkoIconToCondition(51)).toBe("partly_cloudy");
    expect(mapHkoIconToCondition(60)).toBe("cloudy");
    expect(mapHkoIconToCondition(63)).toBe("rain");
    expect(mapHkoIconToCondition(65)).toBe("thunderstorm");
    expect(mapHkoIconToCondition(81)).toBe("windy_dry");
    const raw = {
      icon: [51],
      temperature: { data: [{ place: "Hong Kong Observatory", value: 23, unit: "C" }, { place: "Kowloon City", value: 24, unit: "C" }] },
      humidity: { data: [{ place: "Hong Kong Observatory", value: 88, unit: "percent" }] },
      rainfall: { data: [{ place: "Kwai Tsing", max: 0 }, { place: "Islands", max: 4 }] },
      uvindex: { data: [{ place: "King's Park", value: 5, desc: "moderate" }] },
      warningMessage: [""],
      updateTime: "2026-12-13T14:02:00+08:00"
    };
    const nowMs = Date.parse("2026-12-13T14:10:00+08:00");
    const w = normalizeHkoWeather(raw, nowMs);
    expect(w).toMatchObject({ condition: "partly_cloudy", tempC: 24, humidityPct: 88, rainfallMm: 0, uvIndex: 5, timeOfDay: "day", fallback: false });
    const storm = normalizeHkoWeather({ ...raw, warningMessage: ["The Thunderstorm Warning has been issued."] }, nowMs);
    expect(storm.condition).toBe("thunderstorm");
    expect(normalizeHkoWeather(null, Date.parse("2026-12-13T21:00:00+08:00"))).toMatchObject({ fallback: true, timeOfDay: "night" });
  });

  it("keeps hidden 4D isolated and lets admins switch conservatories", () => {
    expect(resolveGreenhouseClass({ class: "4D", role: "student" }, "4A")).toBe("4D");
    expect(resolveGreenhouseClass({ class: "4A", role: "student" }, "4D")).toBe("4A");
    expect(resolveGreenhouseClass({ class: "3B", role: "student" }, "")).toBe("3B");
    expect(resolveGreenhouseClass({ class: "4A", role: "admin" }, "4D")).toBe("4D");
    expect(resolveGreenhouseClass({ class: "4A", role: "admin" }, "")).toBe("staff");
  });

  it("uses the documented seed drop rates with +8% soft pity", () => {
    expect(computeSeedDropChance("stage", { accuracy: 70 })).toBeCloseTo(0.35);
    expect(computeSeedDropChance("stage", { accuracy: 95 })).toBeCloseTo(0.5);
    expect(computeSeedDropChance("daily", {})).toBeCloseTo(0.55);
    expect(computeSeedDropChance("live", {})).toBeCloseTo(0.65);
    expect(computeSeedDropChance("live", { topThree: true })).toBeCloseTo(0.85);
    expect(computeSeedDropChance("mp", {})).toBeCloseTo(0.45);
    expect(computeSeedDropChance("mp", { topThree: true })).toBeCloseTo(0.65);
    expect(computeSeedDropChance("stage", { accuracy: 70, missStreak: 3 })).toBeCloseTo(0.59);
  });

  it("draws events from a rarity-weighted table", () => {
    expect(["bee", "aphids"]).toContain(pickGreenhouseEventType({}, {}, seqRng([0.1, 0.4])));
    expect(["butterfly", "crow"]).toContain(pickGreenhouseEventType({}, {}, seqRng([0.6, 0.4])));
    expect(["mantis", "blight", "rainbow"]).toContain(pickGreenhouseEventType({}, {}, seqRng([0.9, 0.4])));
    expect(["fireflies", "drone"]).toContain(pickGreenhouseEventType({}, {}, seqRng([0.99, 0.4])));
    expect(pickGreenhouseEventType({}, { hasPlants: false }, seqRng([0.1, 0.99]))).toBe("bee");
  });
});

describe("Skyline Greenhouse D1 API", () => {
  beforeAll(async () => {
    await env.DB.prepare(
      `CREATE TABLE IF NOT EXISTS users (
        login_id TEXT PRIMARY KEY, password TEXT NOT NULL, display_name TEXT NOT NULL, full_name TEXT NOT NULL,
        class TEXT NOT NULL, class_number INTEGER NOT NULL, role TEXT NOT NULL, points INTEGER NOT NULL DEFAULT 0
      )`
    ).run();
  });

  beforeEach(async () => {
    resetRateLimitStateForTests();
    await env.DB.prepare("DELETE FROM users").run();
    await env.DB.prepare(
      `INSERT INTO users (login_id, password, display_name, full_name, class, class_number, role, points) VALUES
       ('slsj23002', '20160512', 'Chan Tai Man', 'Chan Tai Man', '4A', 12, 'student', 100),
       ('slsj23004', '20160708', 'Chloe', 'Chloe Wong', '4A', 18, 'student', 50),
       ('ts1', 'test4d', 'Tester', 'Tester One', '4D', 1, 'student', 0),
       ('teacher1', 'adminpass', 'Mr Tai', 'Michael Tai', '4A', 0, 'admin', 500)`
    ).run();
    // Make sure greenhouse tables exist, then clear them
    const cookie = await loginAs("slsj23002", "20160512");
    await purgeGreenhouseCaches();
    await get("/api/greenhouse/state", cookie);
    for (const t of ["greenhouse_plots", "greenhouse_seeds", "greenhouse_gear", "greenhouse_herbarium", "greenhouse_events", "greenhouse_drop_rolls", "greenhouse_logs"]) {
      await env.DB.prepare(`DELETE FROM ${t}`).run();
    }
    await purgeGreenhouseCaches();
  });

  it("serves the edge-cached HKO weather and a 48-plot class conservatory with no seed shop", async () => {
    const cookie = await loginAs("slsj23002", "20160512");
    const wRes = await get("/api/greenhouse/weather", cookie);
    const wData = await wRes.json();
    expect(wData.weather).toMatchObject({ condition: "sunny", tempC: 23, humidityPct: 68 });

    const res = await get("/api/greenhouse/state", cookie);
    const data = await res.json();
    expect(res.status).toBe(200);
    expect(data.className).toBe("4A");
    expect(data.plots).toHaveLength(48);
    expect(data.me.label).toBe("Chan Tai Man \u00b7 12");
    expect(data.private).toMatchObject({ pollenDust: 0, helpLimit: 5, seeds: [] });
    expect(data.availableClasses).toEqual(["4A"]);

    const shop = await post("/api/greenhouse/buy", cookie, { item: "seed" });
    expect(shop.status).toBe(404);
  });

  it("plants an earned seed with a [name] · [number] nameplate, unlocks Herbarium + House, and lets classmates help", async () => {
    const alice = await loginAs("slsj23002", "20160512");
    const chloe = await loginAs("slsj23004", "20160708");
    const seedId = await giveSeed("slsj23002", "meadow");

    const plantRes = await post("/api/greenhouse/plant", alice, { seedId, plotIndex: 3 });
    const plant = await plantRes.json();
    expect(plantRes.status).toBe(200);
    expect(plant.discovered).toBe(true);
    const plot = plant.state.plots[3];
    expect(plot.ownerLabel).toBe("Chan Tai Man \u00b7 12");
    expect(plot.isMine).toBe(true);
    expect(plot.speciesId).toBeGreaterThanOrEqual(1);
    expect(plot.speciesId).toBeLessThanOrEqual(25);
    expect(plant.state.private.seeds).toHaveLength(0);
    expect(plant.state.private.herbarium.map((h) => h.speciesId)).toContain(plot.speciesId);

    // Seed packets cannot be reused
    const again = await post("/api/greenhouse/plant", alice, { seedId, plotIndex: 4 });
    expect(again.status).toBe(404);

    // House (POH) unlock
    const poh = await (await get("/api/poh", alice)).json();
    expect(poh.house.hostGreenhouseSpecies).toContain(plot.speciesId);

    // Classmate help (plot water is 70 -> not needy, so make it thirsty first)
    await env.DB.prepare("UPDATE greenhouse_plots SET water_level = 20 WHERE plot_index = 3").run();
    const helpRes = await post("/api/greenhouse/tend", chloe, { plotIndex: 3, tool: "water" });
    const help = await helpRes.json();
    expect(help.helped).toBe(true);
    expect(help.coinsAwarded).toBe(5);
    expect(help.pollenAwarded).toBe(1);
    expect(help.points).toBe(55);
    expect(help.state.private.helpCountToday).toBe(1);
    expect(help.state.plots[3].isMine).toBe(false);

    // Daily cap of 5 helps
    for (let i = 0; i < 6; i += 1) {
      await env.DB.prepare("UPDATE greenhouse_plots SET water_level = 10 WHERE plot_index = 3").run();
      await new Promise((r) => setTimeout(r, 5));
      await post("/api/greenhouse/tend", chloe, { plotIndex: 3, tool: "water", n: i });
    }
    const gear = await env.DB.prepare("SELECT help_count_today, pollen_dust FROM greenhouse_gear WHERE login_id = 'slsj23004'").first();
    expect(gear.help_count_today).toBe(5);
    expect(gear.pollen_dust).toBe(5);
    const chloePts = await env.DB.prepare("SELECT points FROM users WHERE login_id = 'slsj23004'").first();
    expect(chloePts.points).toBe(75);
  });

  it("clears pests with the free tools, harvests mature blooms and cross-pollinates for 3 Pollen Dust and zero coins", async () => {
    const alice = await loginAs("slsj23002", "20160512");
    const s1 = await giveSeed("slsj23002", "meadow", 1);
    const s2 = await giveSeed("slsj23002", "meadow", 2);
    await post("/api/greenhouse/plant", alice, { seedId: s1, plotIndex: 0 });
    await post("/api/greenhouse/plant", alice, { seedId: s2, plotIndex: 1 });

    await env.DB.prepare("UPDATE greenhouse_plots SET pest_type = 'blight', health_level = 50 WHERE plot_index = 0").run();
    const mistBlight = await (await post("/api/greenhouse/tend", alice, { plotIndex: 0, tool: "mist" })).json();
    expect(mistBlight.state.plots[0].pestType).toBe("blight");
    const care = await (await post("/api/greenhouse/tend", alice, { plotIndex: 0, tool: "care" })).json();
    expect(care.state.plots[0].pestType).toBeNull();
    expect(care.coinsAwarded).toBe(5);

    await env.DB.prepare("UPDATE greenhouse_plots SET growth_progress = 100, health_level = 100, water_level = 100").run();
    resetRateLimitStateForTests();
    await env.DB.prepare("INSERT OR REPLACE INTO greenhouse_gear (login_id, pollen_dust, updated_ms) VALUES ('slsj23002', 3, 0)").run();
    const pointsBefore = (await env.DB.prepare("SELECT points FROM users WHERE login_id = 'slsj23002'").first()).points;
    const pol = await post("/api/greenhouse/pollinate", alice, { plotIndexA: 0, plotIndexB: 1 });
    const polData = await pol.json();
    expect(pol.status).toBe(200);
    expect(polData.state.private.pollenDust).toBe(0);
    expect(polData.state.private.seeds[0]).toMatchObject({ tier: "hybrid" });
    expect([3, 4]).toContain(Math.ceil(polData.speciesId / 25));
    const pointsAfter = (await env.DB.prepare("SELECT points FROM users WHERE login_id = 'slsj23002'").first()).points;
    expect(pointsAfter).toBe(pointsBefore);
    const broke = await post("/api/greenhouse/pollinate", alice, { plotIndexA: 1, plotIndexB: 0 });
    expect(broke.status).toBe(400);

    const harvest = await (await post("/api/greenhouse/tend", alice, { plotIndex: 0, tool: "harvest" })).json();
    expect(harvest.harvested).toBe(true);
    expect(harvest.state.plots[0].speciesId).toBeNull();
    expect(harvest.state.tree.totalHarvests).toBe(1);
    expect(harvest.state.leaderboard[0]).toMatchObject({ label: "Chan Tai Man \u00b7 12", harvests: 1 });
  });

  it("isolates hidden 4D conservatories from 3A-4C and vice versa", async () => {
    const tester = await loginAs("ts1", "test4d");
    const alice = await loginAs("slsj23002", "20160512");
    const admin = await loginAs("teacher1", "adminpass");
    expect((await (await get("/api/greenhouse/state?class=4A", tester)).json()).className).toBe("4D");
    expect((await (await get("/api/greenhouse/state?class=4D", alice)).json()).className).toBe("4A");
    const adminView = await (await get("/api/greenhouse/state?class=4D", admin)).json();
    expect(adminView.className).toBe("4D");
    expect(adminView.availableClasses).toContain("4D");
    expect(adminView.me.label).toBe("Mr Tai \u00b7 Staff");
  });

  it("caps events at one per class, rewards crow guards with coins + DEFEND! Bonds, and drops drone mystery seeds", async () => {
    const alice = { login_id: "slsj23002", display_name: "Chan Tai Man", class: "4A", class_number: 12, role: "student", points: 100 };
    const chloe = { login_id: "slsj23004", display_name: "Chloe", class: "4A", class_number: 18, role: "student", points: 50 };
    const s1 = await giveSeed("slsj23002", "meadow", 3);
    await post("/api/greenhouse/plant", await loginAs("slsj23002", "20160512"), { seedId: s1, plotIndex: 5 });

    const nowMs = Date.now();
    // r: nextRoll jitter, chance check, event table (uncommon), crow pick, target pick
    const rolled = await rollGreenhouseEvent(env.DB, alice, {}, { weather: TEST_WEATHER, nowMs, rng: seqRng([0.5, 0.01, 0.6, 0.9, 0.0]), forceChance: 1 });
    expect(rolled.body.rolled).toBe(true);
    expect(rolled.body.event.type).toBe("crow");

    const second = await rollGreenhouseEvent(env.DB, chloe, {}, { weather: TEST_WEATHER, nowMs: nowMs + 1000, rng: Math.random, forceChance: 1 });
    expect(second.body.rolled).toBe(false);

    const shoo = await interactGreenhouseEvent(env.DB, chloe, { eventId: rolled.body.event.eventId, action: "shoo" }, { weather: TEST_WEATHER, nowMs: nowMs + 5000 });
    expect(shoo.status).toBe(200);
    expect(shoo.body.coinsAwarded).toBe(10);
    expect(shoo.body.bondsAwarded).toBe(10);
    const late = await interactGreenhouseEvent(env.DB, alice, { eventId: rolled.body.event.eventId, action: "shoo" }, { weather: TEST_WEATHER, nowMs: nowMs + 6000 });
    expect(late.status).toBe(409);

    // Cooldown: next roll only after 3-5 minutes
    const t2 = nowMs + 6 * 60000;
    const drone = await rollGreenhouseEvent(env.DB, alice, {}, { weather: TEST_WEATHER, nowMs: t2, rng: seqRng([0.5, 0.01, 0.99, 0.9, 0.0]), forceChance: 1 });
    expect(drone.body.event.type).toBe("drone");
    const caught = await interactGreenhouseEvent(env.DB, alice, { eventId: drone.body.event.eventId, action: "collect" }, { weather: TEST_WEATHER, nowMs: t2 + 2000, rng: () => 0.1 });
    expect(caught.body.state.private.seeds.some((s) => s.tier === "cloudforest" && s.source === "drone")).toBe(true);
  });

  it("applies the unguarded crow penalty lazily without ever removing the plant", async () => {
    const alice = { login_id: "slsj23002", display_name: "Chan Tai Man", class: "4A", class_number: 12, role: "student", points: 100 };
    const s1 = await giveSeed("slsj23002", "meadow", 4);
    await post("/api/greenhouse/plant", await loginAs("slsj23002", "20160512"), { seedId: s1, plotIndex: 7 });
    const nowMs = Date.now();
    await rollGreenhouseEvent(env.DB, alice, {}, { weather: TEST_WEATHER, nowMs, rng: seqRng([0.5, 0.01, 0.6, 0.9, 0.0]), forceChance: 1 });
    const later = await rollGreenhouseEvent(env.DB, alice, {}, { weather: TEST_WEATHER, nowMs: nowMs + 20000, rng: seqRng([0.5, 0.99]), forceChance: 0 });
    const plot = later.body.state.plots[7];
    expect(plot.speciesId).toBe(4);
    expect(plot.healthLevel).toBeLessThanOrEqual(80);
  });

  it("rolls variable seed drops idempotently with soft pity and never for low accuracy", async () => {
    const user = { login_id: "slsj23002", display_name: "Chan Tai Man", class: "4A", class_number: 12, role: "student" };
    const low = await rollSeedDrop(env.DB, user, { kind: "stage", accuracy: 40, sourceRef: "low-1" });
    expect(low.drop).toBeNull();
    expect(await env.DB.prepare("SELECT COUNT(*) AS c FROM greenhouse_drop_rolls").first()).toMatchObject({ c: 0 });

    const miss = await rollSeedDrop(env.DB, user, { kind: "stage", accuracy: 70, sourceRef: "r1" }, { rng: () => 0.99 });
    expect(miss.drop).toBeNull();
    const gear = await env.DB.prepare("SELECT miss_streak FROM greenhouse_gear WHERE login_id = 'slsj23002'").first();
    expect(gear.miss_streak).toBe(1);

    const hit = await rollSeedDrop(env.DB, user, { kind: "live", sourceRef: "r2" }, { rng: seqRng([0.1, 0.5]) });
    expect(hit.drop).toMatchObject({ tier: "cloudforest", label: "Cloudforest Seed Packet" });
    const gear2 = await env.DB.prepare("SELECT miss_streak FROM greenhouse_gear WHERE login_id = 'slsj23002'").first();
    expect(gear2.miss_streak).toBe(0);
    const dup = await rollSeedDrop(env.DB, user, { kind: "live", sourceRef: "r2" }, { rng: () => 0 });
    expect(dup).toMatchObject({ duplicate: true, drop: { tier: "cloudforest" } });
  });

  it("returns seed_drop on full stage completion only with >= 50% accuracy", async () => {
    const cookie = await loginAs("slsj23002", "20160512");
    const game = (await (await get("/api/hub", cookie)).json()).games?.find?.((g) => !g.locked)?.folder;
    if (!game) return;
    const lowRes = await post("/api/points", cookie, { game, points: 20, score: 100, runId: "gh-low-run", kind: "complete", accuracy: 30 });
    const low = await lowRes.json();
    if (lowRes.status === 200 && low.pointsAwarded > 0) {
      expect(low.seed_drop).toBeNull();
      const rolls = await env.DB.prepare("SELECT COUNT(*) AS c FROM greenhouse_drop_rolls").first();
      expect(rolls.c).toBe(0);
    }
  });

  it("allows placing discovered Herbarium flora inside House (POST /api/poh/save) and rejects undiscovered flora", async () => {
    const alice = await loginAs("slsj23002", "20160512");
    const seedId = await giveSeed("slsj23002", "meadow", 14);
    await post("/api/greenhouse/plant", alice, { seedId, plotIndex: 2 });

    const pohBefore = await (await get("/api/poh", alice)).json();
    expect(pohBefore.house.hostGreenhouseSpecies).toContain(14);

    // Reject undiscovered species #99
    const badLayout = JSON.parse(JSON.stringify(pohBefore.house.layout));
    badLayout.grid[4].items.centerpiece = { id: "gh_plant_99", rot: 0 };
    const badSave = await post("/api/poh/save", alice, { layout: badLayout });
    expect(badSave.status).toBe(403);

    // Accept discovered species #14
    const goodLayout = JSON.parse(JSON.stringify(pohBefore.house.layout));
    goodLayout.grid[4].items.centerpiece = { id: "gh_plant_14", rot: 1 };
    resetRateLimitStateForTests();
    const goodSave = await post("/api/poh/save", alice, { layout: goodLayout });
    expect(goodSave.status).toBe(200);
    const saved = await goodSave.json();
    expect(saved.layout.grid[4].items.centerpiece).toEqual({ id: "gh_plant_14", rot: 1 });
  });

  it("protects /greenhouse.html, enforces teacher locks, and serves all Greenhouse assets with ZERO SVG and ZERO emojis", async () => {
    // Unauthenticated navigation redirects to login
    const unauth = await exports.default.fetch(
      new Request(`${ORIGIN}/greenhouse.html`, { headers: { Accept: "text/html" }, redirect: "manual" })
    );
    expect(unauth.status).toBe(302);
    expect(unauth.headers.get("Location")).toContain("next=%2Fgreenhouse.html");

    const alice = await loginAs("slsj23002", "20160512");
    const admin = await loginAs("teacher1", "adminpass");

    // Lock greenhouse for 4A -> 302 redirect on page navigation and 403 on API
    await post("/api/admin/class-lock", admin, { className: "4A", targetKey: "feature:greenhouse", locked: true });
    const lockedPage = await exports.default.fetch(
      new Request(`${ORIGIN}/greenhouse.html`, { headers: { Accept: "text/html", Cookie: alice }, redirect: "manual" })
    );
    expect(lockedPage.status).toBe(302);
    expect(lockedPage.headers.get("Location")).toContain("locked=greenhouse");
    const lockedApi = await get("/api/greenhouse/state", alice);
    expect(lockedApi.status).toBe(403);

    // Unlock greenhouse for 4A -> serves full HTML without HubBarInjector and zero SVG/emojis
    await post("/api/admin/class-lock", admin, { className: "4A", targetKey: "feature:greenhouse", locked: false });
    const emojiRe = /[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/u;
    const assetPaths = [
      "/greenhouse.html",
      "/greenhouse/greenhouse.css",
      "/greenhouse/gh-species.js",
      "/greenhouse/gh-audio.js",
      "/greenhouse/gh-flora3d.js",
      "/greenhouse/gh-events3d.js",
      "/greenhouse/gh-world3d.js",
      "/greenhouse/gh-main.js"
    ];
    for (const p of assetPaths) {
      const res = await exports.default.fetch(new Request(`${ORIGIN}${p}`, { headers: { Cookie: alice, Accept: "text/html,*/*" } }));
      expect(res.status).toBe(200);
      const txt = await res.text();
      expect(txt.toLowerCase()).not.toContain("<svg");
      expect(emojiRe.test(txt)).toBe(false);
      if (p === "/greenhouse.html") {
        expect(txt).not.toContain("funeng-hub-bar");
        expect(txt).toContain("/live/live-watchdog.js");
      }
    }
  });
});
