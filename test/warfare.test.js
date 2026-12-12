import { env, exports } from "cloudflare:workers";
import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import {
  AOE2_TROOP_CATEGORIES,
  AOE2_UNIT_LINES,
  computeBondsFromGameScore,
  computeChampionStats,
  computeUnitStats,
  createDefaultArmory,
  getFactionEnemySpec,
  getKeepGarrisonConfig,
  getMetalUpgradeCost,
  getUnitDisplayName,
  getWeeklyMapWindow,
  GRACE_DURATION_MS,
  MAP_ENEMY_FACTIONS,
  MAX_CAMPAIGN_WAVES,
  OSRS_METALS,
  OSRS_WEAPONS,
  REBUILD_DURATION_MS,
  WARFARE_CLASSES,
  WEEKLY_MAP_ROTATION
} from "../public/defend/defend-units.js";
import { DEFEND_MAPS, generateMapProps, getMapHeight, getMapSplatWeights, MAP_HALF_X, MAP_HALF_Z } from "../public/defend/defend-maps.js";
import { DefendBattleSim } from "../public/defend/defend-sim.js";
import { GAMES_BY_FOLDER } from "../lib/catalog.js";
import { recordWarfareWaveResult, syncWeeklyMapRotation } from "../lib/warfare.js";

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

describe("DEFEND! Padless War Council, 7 Factions, Hero Champion & Garrison Sim", () => {
  it("defines 7 OSRS metals, 5 OSRS weapons, 4 AoE2 troop rosters and 7 map factions", () => {
    expect(OSRS_METALS.map((m) => m.name)).toEqual(["Bronze", "Iron", "Steel", "Mithril", "Adamant", "Rune", "Dragon"]);
    expect(OSRS_METALS.map((m) => m.hex)).toEqual(["#9c643b", "#7a7e85", "#b8c0c8", "#3b5ba5", "#387c54", "#38b6d8", "#c81d25"]);
    for (let t = 2; t <= 7; t += 1) expect(getMetalUpgradeCost(t)).toBeGreaterThan(getMetalUpgradeCost(t - 1));
    expect(OSRS_WEAPONS.map((w) => w.id)).toEqual(["scimitar", "dagger", "longsword", "mace", "battleaxe"]);
    expect(AOE2_TROOP_CATEGORIES.map((c) => c.id)).toEqual(["infantry", "cavalry", "archers", "siege"]);
    expect(MAX_CAMPAIGN_WAVES).toBe(15);

    expect(getUnitDisplayName("swordsman", 1, 1)).toBe("Militia");
    expect(getUnitDisplayName("swordsman", 4, 2)).toBe("Man-at-Arms");
    expect(getUnitDisplayName("swordsman", 7, 5)).toBe("Champion");
    expect(getUnitDisplayName("knight", 7, 5)).toBe("Paladin");

    const bronze = computeUnitStats("knight", 1, "scimitar", 2);
    const dragon = computeUnitStats("knight", 7, "scimitar", 5);
    const champ = computeChampionStats(7, "longsword");
    expect(dragon.hp).toBeGreaterThan(bronze.hp * 3);
    expect(champ.hp).toBeGreaterThan(dragon.hp * 2);
    expect(computeUnitStats("swordsman", 3, "mace", 2).armorPierce).toBe(1);
    expect(computeUnitStats("swordsman", 3, "dagger", 2).crit).toBeGreaterThan(0.25);
    expect(AOE2_UNIT_LINES.trebuchet.stationary).toBe(true);
    expect(computeBondsFromGameScore({ score: 1000, pointsAwarded: 30 })).toBe(25);

    const expectedBosses = {
      river_valley: "Leviathan Dread-Walker",
      ember_pass: "Vulcan Colossus",
      bamboo_grove: "Shogun Cyber-Mantis",
      crystal_cavern: "Aether Prism Overlord",
      windmill_highlands: "Sky-Galleon Flagship",
      clockwork_ruins: "Chronos Prime Titan",
      starlight_ridge: "Astral Mothership Omega"
    };
    for (const [mapId, bossName] of Object.entries(expectedBosses)) {
      expect(MAP_ENEMY_FACTIONS[mapId]).toBeTruthy();
      const spec = getFactionEnemySpec(mapId, "megabot", 15);
      expect(spec.name).toBe(bossName);
      expect(spec.isFinalBoss).toBe(true);
    }
  });

  it("rotates the shared weekly map exactly at Monday 00:00:00 HKT", () => {
    const sun = getWeeklyMapWindow(Date.parse("2026-12-13T23:59:59+08:00"));
    const mon = getWeeklyMapWindow(Date.parse("2026-12-14T00:00:00+08:00"));
    expect(mon.weekIndex).toBe(sun.weekIndex + 1);
    expect(mon.mapId).toBe(WEEKLY_MAP_ROTATION[(sun.mapIndex + 1) % 7]);
    expect(mon.startsAtMs).toBe(Date.parse("2026-12-14T00:00:00+08:00"));
    expect(sun.remainingMs).toBe(1000);
  });

  it("builds 7 enlarged 62x44 padless maps with Keep rally & Trebuchet anchors", () => {
    expect(MAP_HALF_X * 2).toBe(62);
    expect(MAP_HALF_Z * 2).toBe(44);
    expect(Object.keys(DEFEND_MAPS).sort()).toEqual([...WEEKLY_MAP_ROTATION].sort());
    for (const map of Object.values(DEFEND_MAPS)) {
      expect(map.pads).toBeUndefined();
      expect(map.keepGate).toBeTruthy();
      expect(map.keepTrebuchetSpots.length).toBeGreaterThanOrEqual(2);
      expect(map.lanes.length).toBeGreaterThanOrEqual(2);
      expect(Number.isFinite(getMapHeight(map.id, 0, 0))).toBe(true);
      const sw = getMapSplatWeights(map.id, 5, 5);
      expect(sw.reduce((a, b) => a + b, 0)).toBeCloseTo(1, 3);
      expect(generateMapProps(map.id).boulders.length).toBeGreaterThan(0);
    }
  });

  it("rallies troops & Royal Paladin Champion from the Keep Gatehouse, fires garrison artillery, and clears Wave 15", () => {
    const armory = {
      v: 3,
      metalTier: 6,
      unlockedWeapons: ["scimitar", "longsword"],
      activeWeapon: "longsword",
      troops: {
        infantry: { tier: 4, activeLine: "swordsman" },
        cavalry: { tier: 5, activeLine: "knight" },
        archers: { tier: 4, activeLine: "skirmisher" },
        siege: { tier: 5, activeLine: "trebuchet" }
      }
    };
    const gar = getKeepGarrisonConfig(armory);
    expect(gar.watchtowerArchers).toBe(4);
    expect(gar.rooftopScorpions).toBe(2);
    expect(gar.courtyardTrebuchet).toBe(true);

    const sim = new DefendBattleSim({
      mapId: "bamboo_grove",
      waveNumber: 14,
      seed: 42,
      armory,
      champion: { loginId: "slsj23002", label: "4A No. 12 — CHAMPION", totalBonds: 95 }
    });
    const seen = {};
    for (let i = 0; i < 65 * 20; i += 1) {
      sim.step(0.05);
      for (const e of sim.consumeEvents()) seen[e.type] = (seen[e.type] || 0) + 1;
      if (sim.phase === "victory") break;
    }
    expect(seen.champion_rally).toBeGreaterThanOrEqual(1);
    expect(seen.keep_trebuchet_fire).toBeGreaterThan(0);
    expect(seen.boss_arrival).toBeGreaterThanOrEqual(1);
    expect(seen.campaign_victory).toBe(1);
    expect(sim.phase).toBe("victory");
  });
});

describe("DEFEND! D1 API: War Council, Top-Contributor Champion, 1h Rebuild + 5m Rally & 300+200 Coin Payout", () => {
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
        "score_logs",
        "user_profiles",
        "user_inventory",
        "game_progress",
        "game_settings",
        "login_attempts",
        "item_stock",
        "class_feature_locks",
        "class_warfare",
        "class_warfare_logs",
        "class_warfare_contributors",
        "class_warfare_seasons"
      ].map((t) => env.DB.prepare(`DROP TABLE IF EXISTS ${t}`))
    );
    await env.DB.prepare("DELETE FROM users").run();
    await env.DB.prepare(
      `INSERT INTO users (login_id, password, display_name, full_name, class, class_number, role, points) VALUES
       ('slsj23002', '20160512', 'Alice', 'Alice Chan', '4A', 12, 'student', 100),
       ('slsj23004', '20160708', 'Chloe', 'Chloe Wong', '4A', 18, 'student', 50),
       ('slsj23003', '20160601', 'Bob', 'Bob Lee', '3A', 5, 'student', 80),
       ('teacher1', 'adminpass', 'Mr Tai', 'Michael Tai', '4A', 0, 'admin', 500)`
    ).run();
    const cache = typeof caches !== "undefined" ? caches.default : null;
    if (cache) {
      for (const cls of WARFARE_CLASSES) {
        await cache.delete(new Request(`https://edge-cache.funenggames.uk/shared/warfare?class=${encodeURIComponent(cls)}`));
      }
    }
  });

  it("upgrades War Council metals, weapons & troop tiers, tracks Champion, runs 1h rebuild -> 5m grace, and pays 300+200 Coins once", async () => {
    const alice = await loginAs("slsj23002", "20160512");
    const chloe = await loginAs("slsj23004", "20160708");
    const teacher = await loginAs("teacher1", "adminpass");

    // 1. Alice & Chloe earn Bonds from English stages; Alice leads 4A
    const game = Object.keys(GAMES_BY_FOLDER).find((k) => GAMES_BY_FOLDER[k].classLevel !== "P.3") || Object.keys(GAMES_BY_FOLDER)[0];
    await post("/api/score", alice, { game, points: 25, score: 950, runId: "run-a1" });
    await post("/api/score", alice, { game, points: 25, score: 920, runId: "run-a2" });
    await post("/api/score", chloe, { game, points: 15, score: 400, runId: "run-c1" });

    const wf1 = await (await exports.default.fetch(new Request(`${ORIGIN}/api/warfare`, { headers: { Cookie: alice } }))).json();
    expect(wf1.champion.loginId).toBe("slsj23002");
    expect(wf1.champion.label).toBe("4A No. 12 — CHAMPION");

    // 2. Padless War Council upgrades: Forge Iron, Unlock Mace, Upgrade Archers Tier 1
    const mUp = await (await post("/api/warfare/build", alice, { action: "upgrade_metal" })).json();
    expect(mUp.ok).toBe(true);
    expect(mUp.warfare.armory.metalTier).toBe(2);

    const wUnl = await (await post("/api/warfare/build", alice, { action: "unlock_weapon", weaponType: "mace" })).json();
    expect(wUnl.ok).toBe(true);
    expect(wUnl.warfare.armory.activeWeapon).toBe("mace");

    const wEq = await (await post("/api/warfare/build", alice, { action: "equip_weapon", weaponType: "scimitar" })).json();
    expect(wEq.ok).toBe(true);
    expect(wEq.warfare.armory.activeWeapon).toBe("scimitar");

    const tUp = await (await post("/api/warfare/build", alice, { action: "upgrade_troop_tier", category: "archers" })).json();
    expect(tUp.ok).toBe(true);
    expect(tUp.warfare.armory.troops.archers.tier).toBe(1);

    // 3. Keep Fallen -> 1h Rebuilding -> 5m Rally Grace -> Active
    const t0 = Date.now();
    const aliceUser = await env.DB.prepare("SELECT * FROM users WHERE login_id = 'slsj23002'").first();
    const defRes = await recordWarfareWaveResult(env.DB, aliceUser, { waveNumber: 1, outcome: "defeat" }, t0);
    expect(defRes.body.warfare.status).toBe("rebuilding");
    expect(defRes.body.warfare.citadelHp).toBe(0);
    expect(defRes.body.warfare.rebuildEndMs).toBe(t0 + REBUILD_DURATION_MS);

    const graceSync = await syncWeeklyMapRotation(env.DB, "4A", t0 + REBUILD_DURATION_MS + 1000);
    expect(graceSync.row.status).toBe("grace_period");
    expect(graceSync.row.citadel_hp).toBe(100);

    const activeSync = await syncWeeklyMapRotation(env.DB, "4A", t0 + REBUILD_DURATION_MS + GRACE_DURATION_MS + 2000);
    expect(activeSync.row.status).toBe("active");

    // 4. Wave 15 Campaign Victory -> +300 Coins to 4A students + +200 Bonus to Alice (once per week)
    await post("/api/warfare/admin", teacher, { className: "4A", action: "set_wave", waveNumber: 15 });
    const aliceBefore = (await env.DB.prepare("SELECT points FROM users WHERE login_id = 'slsj23002'").first()).points;
    const chloeBefore = (await env.DB.prepare("SELECT points FROM users WHERE login_id = 'slsj23004'").first()).points;
    const bobBefore = (await env.DB.prepare("SELECT points FROM users WHERE login_id = 'slsj23003'").first()).points;

    const winRes = await (
      await post("/api/warfare/wave-result", alice, { waveNumber: 15, outcome: "victory", campaignVictory: true, citadelHp: 90 })
    ).json();
    expect(winRes.campaignVictory).toBe(true);
    expect(winRes.warfare.status).toBe("victory");
    expect(winRes.victoryReward.awarded).toBe(true);
    expect(winRes.victoryReward.classCoins).toBe(300);
    expect(winRes.victoryReward.championBonus).toBe(200);

    const aliceAfter = (await env.DB.prepare("SELECT points FROM users WHERE login_id = 'slsj23002'").first()).points;
    const chloeAfter = (await env.DB.prepare("SELECT points FROM users WHERE login_id = 'slsj23004'").first()).points;
    const bobAfter = (await env.DB.prepare("SELECT points FROM users WHERE login_id = 'slsj23003'").first()).points;
    expect(aliceAfter - aliceBefore).toBe(500);
    expect(chloeAfter - chloeBefore).toBe(300);
    expect(bobAfter - bobBefore).toBe(0);

    // Duplicate Wave 15 victory report in same week must NOT double-pay Coins
    await post("/api/warfare/admin", teacher, { className: "4A", action: "set_wave", waveNumber: 15 });
    const dupWin = await (
      await post("/api/warfare/wave-result", alice, { waveNumber: 15, outcome: "victory", campaignVictory: true })
    ).json();
    expect(dupWin.victoryReward.awarded).toBe(false);
    const aliceFinal = (await env.DB.prepare("SELECT points FROM users WHERE login_id = 'slsj23002'").first()).points;
    expect(aliceFinal).toBe(aliceAfter);

    // Monday 00:00 HKT rotation resets armory & wave while keeping Bonds
    const nextWeekTs = t0 + 7 * 86400 * 1000;
    const rot = await syncWeeklyMapRotation(env.DB, "4A", nextWeekTs);
    expect(rot.rotated).toBe(true);
    expect(rot.row.status).toBe("active");
    expect(rot.row.wave_number).toBe(1);
    expect(JSON.parse(rot.row.grid_json)).toEqual(createDefaultArmory());
  });

  it("keeps strictly ZERO <svg> and ZERO Unicode emojis across public/defend/*", async () => {
    for (const file of [
      "defend-units.js",
      "defend-maps.js",
      "defend-sim.js",
      "defend-textures.js",
      "defend-models.js",
      "defend-3d-world.js",
      "defend-audio.js",
      "defend-ui.js",
      "defend.css"
    ]) {
      const r = await env.ASSETS.fetch(new Request(`${ORIGIN}/defend/${file}`));
      expect(r.status, file).toBe(200);
      const text = await r.text();
      expect(text, file).not.toMatch(/<svg\b/i);
      expect(text, file).not.toMatch(/\p{Extended_Pictographic}/u);
    }
  });
});
