import { env, exports } from "cloudflare:workers";
import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import {
  computeBondsFromGameScore,
  DEFEND_ITEMS,
  DEFEND_ITEMS_BY_ID,
  DEFENSE_ITEMS,
  generateWaveRoster,
  getCampaignRankTier,
  getCampaignWindow,
  getItemCost,
  RELIC_ITEMS,
  WARFARE_CLASSES
} from "../public/defend/defend-units.js";
import {
  CLASS_TO_MAP_ID,
  generateMapProps,
  getMapById,
  getMapForClass,
  getMapHeight,
  getMapSplatWeights
} from "../public/defend/defend-maps.js";
import { DefendBattleSim } from "../public/defend/defend-sim.js";
import { GAMES_BY_FOLDER } from "../lib/catalog.js";
import { maybeRolloverCampaign } from "../lib/warfare.js";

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

describe("DEFEND! 15-item catalog, Friday 12:30 HKT clock, 8 maps & battle sim", () => {
  it("defines 15 total items (6 core defenses + 9 SMITE-1 relics) with Lv 1-3 scaling", () => {
    expect(DEFEND_ITEMS).toHaveLength(15);
    expect(DEFENSE_ITEMS).toHaveLength(6);
    expect(RELIC_ITEMS).toHaveLength(9);
    for (const item of DEFEND_ITEMS) {
      expect(getItemCost(item.id, 1)).toBe(item.cost);
      expect(getItemCost(item.id, 2)).toBeGreaterThan(item.cost);
      expect(getItemCost(item.id, 3)).toBeGreaterThan(getItemCost(item.id, 2));
    }
    expect(DEFEND_ITEMS_BY_ID.thebes.smiteRef).toBe("Gauntlet of Thebes");
    expect(DEFEND_ITEMS_BY_ID.mantle_discord.smiteRef).toBe("Mantle of Discord");
  });

  it("concludes multi-day campaigns exactly at Friday 12:30:00 HKT (04:30:00 UTC)", () => {
    // 2026-12-18 is a Friday. 12:29:59 HKT = 04:29:59 UTC
    const beforeCutoff = Date.parse("2026-12-18T12:29:59+08:00");
    const winBefore = getCampaignWindow(beforeCutoff);
    expect(winBefore.campaignKey).toBe("2026-12-18");
    expect(winBefore.isFinalStand).toBe(true);
    expect(winBefore.dayNumber).toBe(7);

    // 1 second later: 12:30:00 HKT = 04:30:00 UTC -> rolls into next week (2026-12-25)
    const atCutoff = Date.parse("2026-12-18T12:30:00+08:00");
    const winAfter = getCampaignWindow(atCutoff);
    expect(winAfter.campaignKey).toBe("2026-12-25");
    expect(winAfter.isFinalStand).toBe(false);
    expect(winAfter.dayNumber).toBe(1);

    expect(computeBondsFromGameScore({ score: 1000, pointsAwarded: 30, kind: "complete", isFinalStand: false })).toBe(25);
    expect(computeBondsFromGameScore({ score: 1000, pointsAwarded: 30, kind: "complete", isFinalStand: true })).toBe(31);
    expect(getCampaignRankTier(15, 10)).toBe("Mythic Citadel");
  });

  it("validates all 8 class battlefields, heightfields, splats, pads & 9 relic pedestals", () => {
    for (const cls of WARFARE_CLASSES) {
      const map = getMapForClass(cls);
      expect(map.id).toBe(CLASS_TO_MAP_ID[cls]);
      expect(map.lanes.length).toBeGreaterThanOrEqual(1);
      expect(map.pads.filter((p) => p.kind === "road").length).toBeGreaterThanOrEqual(2);
      expect(map.pads.filter((p) => p.kind === "tower").length).toBeGreaterThanOrEqual(7);
      expect(map.relicPedestals).toHaveLength(9);

      const h = getMapHeight(map.id, 0, 0);
      expect(Number.isFinite(h)).toBe(true);
      const sw = getMapSplatWeights(map.id, 0, 0);
      expect(sw).toHaveLength(8);
      expect(sw.reduce((a, b) => a + b, 0)).toBeCloseTo(1, 3);

      const props = generateMapProps(map.id);
      expect(props.trees.length + props.crystals.length + props.bamboos.length).toBeGreaterThan(0);
    }
  });

  it("runs autonomous combat, SMITE-1 relic passives, 7 map modifiers & Wave 5 Boss", () => {
    const bossRoster = generateWaveRoster(5);
    expect(bossRoster.isBossWave).toBe(true);
    expect(bossRoster.spawns.some((s) => s.type === "megabot")).toBe(true);

    // Test 3D Crystal Cavern with Magic Rune + Bubble + Wall + Barracks + Aegis + SMITE-1 Relics
    const map3D = getMapById("crystal_cavern");
    const roadPad = map3D.pads.find((p) => p.kind === "road");
    const towerPads = map3D.pads.filter((p) => p.kind === "tower");
    const sim = new DefendBattleSim({
      mapId: "crystal_cavern",
      waveNumber: 5,
      grid: [
        { padId: roadPad.id, towerType: "wall", level: 2 },
        { padId: towerPads[0].id, towerType: "rune", level: 2 },
        { padId: towerPads[1].id, towerType: "bubble", level: 2 },
        { padId: towerPads[2].id, towerType: "barracks", level: 2 },
        { padId: towerPads[3].id, towerType: "catapult", level: 1 },
        { padId: towerPads[4].id, towerType: "aegis", level: 1 }
      ],
      relics: [
        { pedestalId: "relic_1", itemId: "thebes", level: 2, stacks: 5 },
        { pedestalId: "relic_2", itemId: "odysseus_bow", level: 2 },
        { pedestalId: "relic_3", itemId: "rod_tahuti", level: 2 },
        { pedestalId: "relic_4", itemId: "qins_sais", level: 2 },
        { pedestalId: "relic_5", itemId: "chronos_pendant", level: 2 },
        { pedestalId: "relic_6", itemId: "mystical_mail", level: 2 },
        { pedestalId: "relic_7", itemId: "sovereignty", level: 2 },
        { pedestalId: "relic_8", itemId: "gem_isolation", level: 2 },
        { pedestalId: "relic_9", itemId: "mantle_discord", level: 2 }
      ]
    });

    expect(sim.maxCitadelHp).toBeGreaterThan(100); // Thebes stacks boost max HP
    let sawBoss = false;
    let sawBurst = false;
    for (let i = 0; i < 360; i += 1) {
      sim.step(0.05);
      for (const ev of sim.consumeEvents()) {
        if (ev.type === "boss_arrival") sawBoss = true;
        if (ev.type === "bot_gear_burst") sawBurst = true;
      }
      if (sim.status !== "running") break;
    }
    expect(sawBoss).toBe(true);
    expect(sawBurst).toBe(true);
  });
});

describe("DEFEND! Cloudflare D1 API, Bond deposits & Friday 12:30 HKT rollover", () => {
  beforeAll(async () => {
    await env.DB.prepare(
      `CREATE TABLE IF NOT EXISTS users (
        login_id TEXT PRIMARY KEY,
        password TEXT NOT NULL,
        display_name TEXT NOT NULL,
        full_name TEXT NOT NULL,
        class TEXT NOT NULL,
        class_number INTEGER NOT NULL,
        role TEXT NOT NULL,
        points INTEGER NOT NULL DEFAULT 0
      )`
    ).run();
  });

  beforeEach(async () => {
    await env.DB.batch([
      env.DB.prepare("DROP TABLE IF EXISTS score_logs"),
      env.DB.prepare("DROP TABLE IF EXISTS user_profiles"),
      env.DB.prepare("DROP TABLE IF EXISTS user_inventory"),
      env.DB.prepare("DROP TABLE IF EXISTS game_progress"),
      env.DB.prepare("DROP TABLE IF EXISTS game_settings"),
      env.DB.prepare("DROP TABLE IF EXISTS login_attempts"),
      env.DB.prepare("DROP TABLE IF EXISTS item_stock"),
      env.DB.prepare("DROP TABLE IF EXISTS class_feature_locks"),
      env.DB.prepare("DROP TABLE IF EXISTS class_warfare"),
      env.DB.prepare("DROP TABLE IF EXISTS class_warfare_logs"),
      env.DB.prepare("DROP TABLE IF EXISTS class_warfare_contributors"),
      env.DB.prepare("DROP TABLE IF EXISTS class_warfare_seasons")
    ]);
    await env.DB.prepare("DELETE FROM users").run();
    await env.DB.prepare(
      `INSERT INTO users (login_id, password, display_name, full_name, class, class_number, role, points)
       VALUES
         ('slsj23002', '20160512', 'Alice', 'Alice Chan', '4A', 12, 'student', 100),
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

  it("deposits 10-25 Bonds via /api/score and /api/points without spending personal Coins", async () => {
    const cookie = await loginAs("slsj23002", "20160512");
    const validGame = Object.keys(GAMES_BY_FOLDER).find((k) => GAMES_BY_FOLDER[k].classLevel !== "P.3") || Object.keys(GAMES_BY_FOLDER)[0];
    const res = await exports.default.fetch(
      new Request(`${ORIGIN}/api/score`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Cookie: cookie },
        body: JSON.stringify({ game: validGame, points: 25, score: 900, runId: "run-bond-1" })
      })
    );
    expect(res.status).toBe(200);
    const data = await res.json();
    expect(data.ok).toBe(true);
    expect(data.points).toBeGreaterThanOrEqual(125); // 100 + 25 (or 50 if Daily Quest) personal coins intact
    expect(data.bondsAwarded).toBeGreaterThanOrEqual(10);
    expect(data.bondsAwarded).toBeLessThanOrEqual(32);
    expect(data.bondClass).toBe("4A");
    expect(data.classBondPool).toBe(150 + data.bondsAwarded);

    const wfRes = await exports.default.fetch(new Request(`${ORIGIN}/api/warfare`, { headers: { Cookie: cookie } }));
    expect(wfRes.status).toBe(200);
    const wfData = await wfRes.json();
    expect(wfData.warfare.className).toBe("4A");
    expect(wfData.warfare.bondPool).toBe(150 + data.bondsAwarded);
    expect(wfData.topDefenders[0].bonds_contributed).toBe(data.bondsAwarded);
    expect(wfData.logs.length).toBeGreaterThanOrEqual(1);
  });

  it("builds defenses & SMITE-1 relics, enforces pad rules & wave results, and rolls over on Friday 12:30 HKT", async () => {
    const studentCookie = await loginAs("slsj23002", "20160512");
    const teacherCookie = await loginAs("teacher1", "adminpass");

    // Student cannot switch to 3A; always resolves to 4A
    const stuWf = await (
      await exports.default.fetch(new Request(`${ORIGIN}/api/warfare?class=3A`, { headers: { Cookie: studentCookie } }))
    ).json();
    expect(stuWf.warfare.className).toBe("4A");
    expect(stuWf.canSwitchClass).toBe(false);

    // Invalid placement: Brick Wall on tower pad rejected
    const badBuild = await exports.default.fetch(
      new Request(`${ORIGIN}/api/warfare/build`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Cookie: studentCookie },
        body: JSON.stringify({ action: "build", padId: "pad_4", towerType: "wall" })
      })
    );
    expect(badBuild.status).toBe(400);

    // Valid build: Magic Rune (-65 Bonds) + Brick Wall (-30 Bonds) -> 150 - 95 = 55 Bonds left
    const buildRune = await exports.default.fetch(
      new Request(`${ORIGIN}/api/warfare/build`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Cookie: studentCookie },
        body: JSON.stringify({ action: "build", padId: "pad_4", towerType: "rune" })
      })
    );
    expect(buildRune.status).toBe(200);
    const b1 = await buildRune.json();
    expect(b1.warfare.bondPool).toBe(85);

    // Teacher grants +150 Bonds to 4A so student can forge Gauntlet of Thebes Vault (-75 Bonds)
    const grantRes = await exports.default.fetch(
      new Request(`${ORIGIN}/api/warfare/admin`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Cookie: teacherCookie },
        body: JSON.stringify({ className: "4A", action: "grant_bonds", delta: 150 })
      })
    );
    expect(grantRes.status).toBe(200);

    const forgeRelic = await exports.default.fetch(
      new Request(`${ORIGIN}/api/warfare/build`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Cookie: studentCookie },
        body: JSON.stringify({ action: "build", padId: "relic_1", itemId: "thebes" })
      })
    );
    expect(forgeRelic.status).toBe(200);
    const f1 = await forgeRelic.json();
    expect(f1.warfare.relics).toHaveLength(1);
    expect(f1.warfare.relics[0].itemId).toBe("thebes");

    // Wave 1 victory advances wave to 2, stacks Gauntlet of Thebes to 1, and awards milestone Bonds
    const winRes = await exports.default.fetch(
      new Request(`${ORIGIN}/api/warfare/wave-result`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Cookie: studentCookie },
        body: JSON.stringify({ waveNumber: 1, outcome: "victory" })
      })
    );
    expect(winRes.status).toBe(200);
    const w1 = await winRes.json();
    expect(w1.warfare.waveNumber).toBe(2);
    expect(w1.warfare.highestWave).toBe(2);
    expect(w1.warfare.relics[0].stacks).toBe(1);
    expect(w1.warfare.maxCitadelHp).toBeGreaterThan(100);

    // Duplicate Wave 1 submission is ignored idempotently
    const dupRes = await (
      await exports.default.fetch(
        new Request(`${ORIGIN}/api/warfare/wave-result`, {
          method: "POST",
          headers: { "Content-Type": "application/json", Cookie: studentCookie },
          body: JSON.stringify({ waveNumber: 1, outcome: "victory" })
        })
      )
    ).json();
    expect(dupRes.alreadyRecorded).toBe(true);
    expect(dupRes.warfare.waveNumber).toBe(2);

    // Wave 2 defeat falls back to Wave 1 and restores Citadel HP
    const defRes = await (
      await exports.default.fetch(
        new Request(`${ORIGIN}/api/warfare/wave-result`, {
          method: "POST",
          headers: { "Content-Type": "application/json", Cookie: studentCookie },
          body: JSON.stringify({ waveNumber: 2, outcome: "defeat" })
        })
      )
    ).json();
    expect(defRes.warfare.waveNumber).toBe(1);
    expect(defRes.warfare.lossesCount).toBe(1);
    expect(defRes.warfare.citadelHp).toBe(defRes.warfare.maxCitadelHp);

    // Automatic Friday 12:30 HKT rollover when clock crosses campaign_ends_ms
    const futureAfterFriday = Date.now() + 14 * 86400 * 1000;
    const rollover = await maybeRolloverCampaign(env.DB, "4A", futureAfterFriday);
    expect(rollover.rolledOver).toBe(true);
    expect(rollover.row.wave_number).toBe(1);
    expect(rollover.row.grid_json).toBe("[]");
    expect(rollover.row.relics_json).toBe("[]");
    const seasonRow = await env.DB.prepare("SELECT * FROM class_warfare_seasons WHERE class_name = '4A'").first();
    expect(seasonRow).toBeTruthy();
    expect(seasonRow.highest_wave).toBe(2);

    // Student blocked from admin endpoint
    const stuAdmin = await exports.default.fetch(
      new Request(`${ORIGIN}/api/warfare/admin`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Cookie: studentCookie },
        body: JSON.stringify({ action: "grant_bonds", delta: 999 })
      })
    );
    expect(stuAdmin.status).toBe(403);
  });

  it("enforces strictly ZERO <svg> and ZERO Unicode emojis across all public/defend/* files", async () => {
    const files = [
      "defend-units.js",
      "defend-maps.js",
      "defend-sim.js",
      "defend-textures.js",
      "defend-models.js",
      "defend-3d-world.js",
      "defend-audio.js",
      "defend-ui.js",
      "defend.css"
    ];
    for (const file of files) {
      const assetRes = await env.ASSETS.fetch(new Request(`${ORIGIN}/defend/${file}`));
      expect(assetRes.status, `Missing /defend/${file}`).toBe(200);
      const text = await assetRes.text();
      expect(text, `<svg> forbidden in ${file}`).not.toMatch(/<svg\b/i);
      expect(text, `Unicode emoji forbidden in ${file}`).not.toMatch(/\p{Extended_Pictographic}/u);
    }
  });
});
