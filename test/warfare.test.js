import { env, exports } from "cloudflare:workers";
import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import {
  AOE2_BUILDINGS,
  AOE2_UNIT_LINES,
  computeBondsFromGameScore,
  computeUnitStats,
  getMetalUpgradeCost,
  getUnitDisplayName,
  getWeeklyMapWindow,
  OSRS_METALS,
  OSRS_WEAPONS,
  WARFARE_CLASSES,
  WEEKLY_MAP_ROTATION
} from "../public/defend/defend-units.js";
import { DEFEND_MAPS, generateMapProps, getMapHeight, getMapSplatWeights, MAP_HALF_X, MAP_HALF_Z } from "../public/defend/defend-maps.js";
import { DefendBattleSim } from "../public/defend/defend-sim.js";
import { GAMES_BY_FOLDER } from "../lib/catalog.js";
import { syncWeeklyMapRotation } from "../lib/warfare.js";

const ORIGIN = "https://funenggames-hub.example.workers.dev";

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
      headers: { "Content-Type": "application/json", Cookie: cookie },
      body: JSON.stringify(body)
    })
  );
}

describe("DEFEND! AoE2 x OSRS data, Monday rotation, enlarged maps & constant waves", () => {
  it("defines 7 OSRS metals, 5 OSRS weapons and 4 AoE2 buildings with promotions", () => {
    expect(OSRS_METALS.map((m) => m.name)).toEqual(["Bronze", "Iron", "Steel", "Mithril", "Adamant", "Rune", "Dragon"]);
    expect(OSRS_METALS.map((m) => m.hex)).toEqual(["#9c643b", "#7a7e85", "#b8c0c8", "#3b5ba5", "#387c54", "#38b6d8", "#c81d25"]);
    for (let t = 2; t <= 7; t += 1) expect(getMetalUpgradeCost(t)).toBeGreaterThan(getMetalUpgradeCost(t - 1));
    expect(OSRS_WEAPONS.map((w) => w.id)).toEqual(["dagger", "scimitar", "longsword", "mace", "battleaxe"]);
    expect(AOE2_BUILDINGS.map((b) => b.id)).toEqual(["barracks", "stable", "archery_range", "siege_workshop"]);
    expect(getUnitDisplayName("swordsman", 1)).toBe("Militia");
    expect(getUnitDisplayName("swordsman", 4)).toBe("Man-at-Arms");
    expect(getUnitDisplayName("swordsman", 7)).toBe("Champion");
    expect(getUnitDisplayName("knight", 7)).toBe("Paladin");
    const bronze = computeUnitStats("knight", 1, "scimitar");
    const dragon = computeUnitStats("knight", 7, "scimitar");
    expect(dragon.hp).toBeGreaterThan(bronze.hp * 3);
    expect(computeUnitStats("swordsman", 3, "mace").armorPierce).toBe(1);
    expect(computeUnitStats("swordsman", 3, "dagger").crit).toBeGreaterThan(0.2);
    expect(AOE2_UNIT_LINES.trebuchet.stationary).toBe(true);
    expect(computeBondsFromGameScore({ score: 1000, pointsAwarded: 30 })).toBe(25);
  });

  it("rotates the shared weekly map exactly at Monday 00:00:00 HKT", () => {
    const sun = getWeeklyMapWindow(Date.parse("2026-12-13T23:59:59+08:00"));
    const mon = getWeeklyMapWindow(Date.parse("2026-12-14T00:00:00+08:00"));
    expect(mon.weekIndex).toBe(sun.weekIndex + 1);
    expect(mon.mapId).toBe(WEEKLY_MAP_ROTATION[(sun.mapIndex + 1) % 7]);
    expect(mon.startsAtMs).toBe(Date.parse("2026-12-14T00:00:00+08:00"));
    expect(sun.remainingMs).toBe(1000);
    const epoch = getWeeklyMapWindow(Date.parse("2026-01-05T00:00:00+08:00"));
    expect(epoch.weekIndex).toBe(0);
    expect(epoch.mapId).toBe("river_valley");
  });

  it("builds 7 enlarged 62x44 maps with 16 pads, cliffs and valid terrain", () => {
    expect(MAP_HALF_X * 2).toBe(62);
    expect(MAP_HALF_Z * 2).toBe(44);
    expect(Object.keys(DEFEND_MAPS).sort()).toEqual([...WEEKLY_MAP_ROTATION].sort());
    for (const map of Object.values(DEFEND_MAPS)) {
      expect(map.pads).toHaveLength(16);
      expect(map.lanes.length).toBeGreaterThanOrEqual(2);
      expect(map.pads.some((p) => p.highGround)).toBe(true);
      expect(Number.isFinite(getMapHeight(map.id, 0, 0))).toBe(true);
      const sw = getMapSplatWeights(map.id, 5, 5);
      expect(sw.reduce((a, b) => a + b, 0)).toBeCloseTo(1, 3);
      expect(generateMapProps(map.id).boulders.length).toBeGreaterThan(0);
    }
  });

  it("streams constant waves with garrisons, siege, Trebuchets and a Wave 5 Megabot", () => {
    const map = DEFEND_MAPS.river_valley;
    const p = map.pads;
    const sim = new DefendBattleSim({
      mapId: map.id,
      waveNumber: 4,
      seed: 42,
      grid: [
        { padId: p[0].id, buildingType: "siege_workshop", unitLine: "trebuchet", metalTier: 3 },
        { padId: p[3].id, buildingType: "barracks", unitLine: "swordsman", weaponType: "mace", metalTier: 5 },
        { padId: p[5].id, buildingType: "barracks", unitLine: "spearman", metalTier: 4 },
        { padId: p[7].id, buildingType: "stable", unitLine: "elephant", metalTier: 4 },
        { padId: p[9].id, buildingType: "archery_range", unitLine: "skirmisher", metalTier: 4 },
        { padId: p[11].id, buildingType: "siege_workshop", unitLine: "battering_ram", metalTier: 4 },
        { padId: p[13].id, buildingType: "archery_range", unitLine: "archer", metalTier: 5 },
        { padId: p[15].id, buildingType: "stable", unitLine: "knight", weaponType: "longsword", metalTier: 5 }
      ]
    });
    const seen = {};
    let ramGarrison = 0;
    for (let i = 0; i < 20 * 200; i += 1) {
      sim.step(0.05);
      for (const e of sim.consumeEvents()) seen[e.type] = (seen[e.type] || 0) + 1;
      for (const a of sim.allies) ramGarrison = Math.max(ramGarrison, a.garrison.length);
      if (sim.status !== "running") break;
    }
    expect(seen.wave_cleared).toBeGreaterThanOrEqual(2);
    expect(seen.boss_arrival).toBeGreaterThanOrEqual(1);
    expect(seen.trebuchet_launch).toBeGreaterThan(0);
    expect(seen.garrison).toBeGreaterThan(0);
    expect(ramGarrison).toBeGreaterThan(0);
    expect(seen.bot_gear_burst).toBeGreaterThan(10);
    expect(sim.getWaveProgress().quota).toBeGreaterThan(0);
  });
});

describe("DEFEND! D1 API: Bonds, AoE2 builds, OSRS forging, constant waves & Monday rotation", () => {
  beforeAll(async () => {
    await env.DB.prepare(
      `CREATE TABLE IF NOT EXISTS users (
        login_id TEXT PRIMARY KEY, password TEXT NOT NULL, display_name TEXT NOT NULL, full_name TEXT NOT NULL,
        class TEXT NOT NULL, class_number INTEGER NOT NULL, role TEXT NOT NULL, points INTEGER NOT NULL DEFAULT 0
      )`
    ).run();
  });

  beforeEach(async () => {
    await env.DB.batch(
      [
        "score_logs", "user_profiles", "user_inventory", "game_progress", "game_settings", "login_attempts", "item_stock",
        "class_feature_locks", "class_warfare", "class_warfare_logs", "class_warfare_contributors", "class_warfare_seasons"
      ].map((t) => env.DB.prepare(`DROP TABLE IF EXISTS ${t}`))
    );
    await env.DB.prepare("DELETE FROM users").run();
    await env.DB.prepare(
      `INSERT INTO users (login_id, password, display_name, full_name, class, class_number, role, points) VALUES
       ('slsj23002', '20160512', 'Alice', 'Alice Chan', '4A', 12, 'student', 100),
       ('slsj23003', '20160601', 'Bob', 'Bob Lee', '3A', 5, 'student', 80),
       ('teacher1', 'adminpass', 'Mr Tai', 'Michael Tai', '4A', 0, 'admin', 500)`
    ).run();
    const cache = typeof caches !== "undefined" ? caches.default : null;
    if (cache) {
      for (const cls of WARFARE_CLASSES) await cache.delete(new Request(`https://edge-cache.funenggames.uk/shared/warfare?class=${encodeURIComponent(cls)}`));
    }
  });

  it("deposits Bonds via /api/score without spending Coins, and all classes share the weekly map", async () => {
    const cookie = await loginAs("slsj23002", "20160512");
    const game = Object.keys(GAMES_BY_FOLDER).find((k) => GAMES_BY_FOLDER[k].classLevel !== "P.3") || Object.keys(GAMES_BY_FOLDER)[0];
    const res = await post("/api/score", cookie, { game, points: 25, score: 900, runId: "run-bond-1" });
    expect(res.status).toBe(200);
    const data = await res.json();
    expect(data.points).toBeGreaterThanOrEqual(125);
    expect(data.bondsAwarded).toBeGreaterThanOrEqual(10);
    expect(data.bondsAwarded).toBeLessThanOrEqual(25);
    expect(data.bondClass).toBe("4A");

    const wf = await (await exports.default.fetch(new Request(`${ORIGIN}/api/warfare`, { headers: { Cookie: cookie } }))).json();
    expect(wf.warfare.bondPool).toBe(150 + data.bondsAwarded);
    expect(wf.warfare.mapId).toBe(getWeeklyMapWindow().mapId);
    const bob = await loginAs("slsj23003", "20160601");
    const wf3 = await (await exports.default.fetch(new Request(`${ORIGIN}/api/warfare`, { headers: { Cookie: bob } }))).json();
    expect(wf3.warfare.className).toBe("3A");
    expect(wf3.warfare.mapId).toBe(wf.warfare.mapId);
  });

  it("builds, forges Bronze to Iron, switches loadouts, repairs, reports waves and rotates on Monday", async () => {
    const cookie = await loginAs("slsj23002", "20160512");
    const teacher = await loginAs("teacher1", "adminpass");
    const wf0 = await (await exports.default.fetch(new Request(`${ORIGIN}/api/warfare`, { headers: { Cookie: cookie } }))).json();
    const padId = DEFEND_MAPS[wf0.warfare.mapId].pads[4].id;

    const bad = await post("/api/warfare/build", cookie, { action: "build", padId, buildingType: "castle_of_doom" });
    expect(bad.status).toBe(400);

    const b1 = await (await post("/api/warfare/build", cookie, { action: "build", padId, buildingType: "barracks", unitLine: "swordsman", weaponType: "scimitar" })).json();
    expect(b1.ok).toBe(true);
    expect(b1.warfare.bondPool).toBe(110);
    expect(b1.warfare.grid[0]).toMatchObject({ buildingType: "barracks", metalTier: 1 });

    const f1 = await (await post("/api/warfare/build", cookie, { action: "upgrade_metal", padId })).json();
    expect(f1.warfare.grid[0].metalTier).toBe(2);
    expect(f1.warfare.bondPool).toBe(65);

    const l1 = await (await post("/api/warfare/build", cookie, { action: "set_loadout", padId, weaponType: "mace" })).json();
    expect(l1.warfare.grid[0].weaponType).toBe("mace");
    expect(l1.warfare.bondPool).toBe(50);

    const w1 = await (await post("/api/warfare/wave-result", cookie, { waveNumber: 1, outcome: "victory", citadelHp: 60 })).json();
    expect(w1.warfare.waveNumber).toBe(2);
    expect(w1.milestoneBonds).toBeGreaterThan(0);
    expect(w1.warfare.citadelHp).toBe(68);
    const dup = await (await post("/api/warfare/wave-result", cookie, { waveNumber: 1, outcome: "victory", citadelHp: 60 })).json();
    expect(dup.alreadyRecorded).toBe(true);

    const r1 = await (await post("/api/warfare/build", cookie, { action: "repair_citadel", citadelHp: 50 })).json();
    expect(r1.warfare.citadelHp).toBe(80);

    const d1 = await (await post("/api/warfare/wave-result", cookie, { waveNumber: 2, outcome: "defeat" })).json();
    expect(d1.warfare.waveNumber).toBe(1);
    expect(d1.warfare.citadelHp).toBe(d1.warfare.maxCitadelHp);
    expect(d1.warfare.lossesCount).toBe(1);

    const grant = await post("/api/warfare/admin", teacher, { className: "4A", action: "grant_bonds", delta: 100 });
    expect(grant.status).toBe(200);
    const denied = await post("/api/warfare/admin", cookie, { action: "grant_bonds", delta: 999 });
    expect(denied.status).toBe(403);

    const before = await env.DB.prepare("SELECT * FROM class_warfare WHERE class_name = '4A'").first();
    const nextWeek = getWeeklyMapWindow(Date.now() + 7 * 86400 * 1000);
    const rot = await syncWeeklyMapRotation(env.DB, "4A", Date.now() + 7 * 86400 * 1000);
    expect(rot.rotated).toBe(true);
    expect(rot.row.map_id).toBe(nextWeek.mapId);
    expect(rot.row.grid_json).toBe("[]");
    expect(rot.row.wave_number).toBe(1);
    expect(rot.row.highest_wave).toBe(before.highest_wave);
    expect(rot.row.wins_count).toBe(before.wins_count);
    expect(rot.row.losses_count).toBe(before.losses_count);
    expect(rot.row.bond_pool).toBe(before.bond_pool);
  });

  it("keeps strictly ZERO <svg> and ZERO Unicode emojis across public/defend/*", async () => {
    for (const file of ["defend-units.js", "defend-maps.js", "defend-sim.js", "defend-textures.js", "defend-models.js", "defend-3d-world.js", "defend-audio.js", "defend-ui.js", "defend.css"]) {
      const r = await env.ASSETS.fetch(new Request(`${ORIGIN}/defend/${file}`));
      expect(r.status, file).toBe(200);
      const text = await r.text();
      expect(text, file).not.toMatch(/<svg\b/i);
      expect(text, file).not.toMatch(/\p{Extended_Pictographic}/u);
    }
  });
});
