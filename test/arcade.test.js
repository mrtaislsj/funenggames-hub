import { env, exports } from "cloudflare:workers";
import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import {
  FISHING_CONFIG,
  FISHING_FISH,
  FISHING_FISH_BY_LOCATION,
  FISHING_LOCATIONS,
  FISHING_RODS,
  getStudentGender,
  pickDailyQuestFolder,
  SAFARI_BIOMES,
  SAFARI_BY_BIOME,
  SAFARI_CONFIG,
  SAFARI_ROSTER,
  SHOP_ITEMS
} from "../lib/catalog.js";
import {
  awardGamePoints,
  DAILY_CHECKIN_POINTS,
  DAILY_STREAK_MILESTONE_POINTS,
  ensureHubTables,
  getHkDateInfo,
  MAX_DAILY_POINTS_PER_GAME,
  recordDailyCheckIn
} from "../lib/db.js";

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

describe("arcade streaks, shop, anti-farming, battle & teacher admin", () => {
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
      env.DB.prepare("DROP TABLE IF EXISTS city_plots"),
      env.DB.prepare("DROP TABLE IF EXISTS fishing_sessions"),
      env.DB.prepare("DROP TABLE IF EXISTS fishing_catches"),
      env.DB.prepare("DROP TABLE IF EXISTS safari_sessions"),
      env.DB.prepare("DROP TABLE IF EXISTS safari_dex"),
      env.DB.prepare("DROP TABLE IF EXISTS class_pets"),
      env.DB.prepare("DROP TABLE IF EXISTS class_pet_logs")
    ]);
    await env.DB.prepare("DELETE FROM users").run();
    await env.DB.prepare(
      `INSERT INTO users (login_id, password, display_name, full_name, class, class_number, role, points)
       VALUES
         ('slsj23002', '20160512', 'Alice', 'Alice Chan', '4A', 2, 'student', 120),
         ('slsj23003', '20160601', 'Bob', 'Bob Lee', '3A', 5, 'student', 80),
         ('teacher1', 'adminpass', 'Mr Tai', 'Michael Tai', '4A', 0, 'admin', 500)`
    ).run();
  });

  it("bootstraps /api/hub with daily login streak, tracks, daily quest, and prevents double check-in", async () => {
    const cookie = await loginAs("slsj23002", "20160512");

    const hub1 = await exports.default.fetch(new Request(`${ORIGIN}/api/hub`, { headers: { Cookie: cookie } }));
    expect(hub1.status).toBe(200);
    const data1 = await hub1.json();
    expect(data1.ok).toBe(true);
    expect(data1.streakAwardedToday).toBe(DAILY_CHECKIN_POINTS);
    expect(data1.user.streak_days).toBe(1);
    expect(data1.user.points).toBe(125);
    expect(data1.games).toHaveLength(24);
    expect(data1.games.filter((g) => g.isDailyQuest)).toHaveLength(1);
    expect(data1.comingSoon.length).toBeGreaterThan(0);

    // Second /api/hub load same day must not double-award daily check-in
    const hub2 = await exports.default.fetch(new Request(`${ORIGIN}/api/hub`, { headers: { Cookie: cookie } }));
    const data2 = await hub2.json();
    expect(data2.streakAwardedToday).toBe(0);
    expect(data2.user.points).toBe(125);
  });

  it("increments consecutive HK-timezone streaks and awards 7-day milestone bonus", async () => {
    await ensureHubTables(env.DB);
    const day1 = Date.parse("2026-12-01T01:00:00+08:00");
    let user = await env.DB.prepare("SELECT * FROM users WHERE login_id = 'slsj23002'").first();

    for (let d = 0; d < 6; d += 1) {
      const res = await recordDailyCheckIn(env.DB, user, day1 + d * 86400 * 1000);
      expect(res.profile.streak_days).toBe(d + 1);
      expect(res.streakAwardedToday).toBe(DAILY_CHECKIN_POINTS);
      user = await env.DB.prepare("SELECT * FROM users WHERE login_id = 'slsj23002'").first();
    }

    const day7 = await recordDailyCheckIn(env.DB, user, day1 + 6 * 86400 * 1000);
    expect(day7.profile.streak_days).toBe(7);
    expect(day7.streakAwardedToday).toBe(DAILY_STREAK_MILESTONE_POINTS);

    // Skipping a day resets streak back to 1
    user = await env.DB.prepare("SELECT * FROM users WHERE login_id = 'slsj23002'").first();
    const day9 = await recordDailyCheckIn(env.DB, user, day1 + 8 * 86400 * 1000);
    expect(day9.profile.streak_days).toBe(1);
  });

  it("enforces anti-farming cooldown, daily cap, and 2x Daily Quest once per day", async () => {
    const cookie = await loginAs("slsj23002", "20160512");
    const { todayHk } = getHkDateInfo(Date.now());
    const dailyGame = pickDailyQuestFolder(todayHk);
    const otherGame = dailyGame === "3au2" ? "4au3" : "3au2";

    // First completion on Daily Quest grants 2x (25 * 2 = 50)
    const dqRes = await exports.default.fetch(
      new Request(`${ORIGIN}/api/points`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Cookie: cookie },
        body: JSON.stringify({ game: dailyGame, points: 25, score: 900, runId: "dq-run-1" })
      })
    );
    expect(dqRes.status).toBe(200);
    const dqBody = await dqRes.json();
    expect(dqBody).toMatchObject({ ok: true, dailyQuestBonus: true, pointsAwarded: 50, points: 170 });

    // Immediate second submission with a different runId hits 30s cooldown (429)
    const fastRes = await exports.default.fetch(
      new Request(`${ORIGIN}/api/points`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Cookie: cookie },
        body: JSON.stringify({ game: dailyGame, points: 25, score: 950, runId: "dq-run-2" })
      })
    );
    expect(fastRes.status).toBe(429);
    const fastBody = await fastRes.json();
    expect(fastBody.cooldown).toBe(true);

    // Direct unit check with future timestamps verifies 2nd Daily Quest completion is 1x and daily cap stops at 120
    let user = await env.DB.prepare("SELECT * FROM users WHERE login_id = 'slsj23002'").first();
    const now = Date.now();
    const dq2 = await awardGamePoints(
      env.DB,
      user,
      { game: dailyGame, points: 30, score: 1100, runId: "dq-run-3", kind: "complete" },
      now + 35_000
    );
    expect(dq2.status).toBe(200);
    expect(dq2.body).toMatchObject({ dailyQuestBonus: false, pointsAwarded: 30, points: 200 });

    // Fill remaining daily allowance on otherGame up to MAX_DAILY_POINTS_PER_GAME (120)
    let ts = now;
    for (let i = 1; i <= 5; i += 1) {
      user = await env.DB.prepare("SELECT * FROM users WHERE login_id = 'slsj23002'").first();
      ts += 35_000;
      const r = await awardGamePoints(
        env.DB,
        user,
        { game: otherGame, points: 30, score: 500 + i, runId: `cap-${i}`, kind: "complete" },
        ts
      );
      if (i <= 4) {
        expect(r.body.pointsAwarded).toBe(30);
      } else {
        expect(r.body).toMatchObject({ ok: true, capped: true, pointsAwarded: 0 });
      }
    }

    const prog = await env.DB.prepare("SELECT best_score, completed_count FROM game_progress WHERE login_id = 'slsj23002' AND game = ?")
      .bind(otherGame)
      .first();
    expect(prog.best_score).toBe(505);
    expect(prog.completed_count).toBe(5);
    expect(MAX_DAILY_POINTS_PER_GAME).toBe(120);
  });

  it("handles 125-item reward shop purchases, 3-slot showroom equip/unequip, read-only classmate profiles, and gender rules", async () => {
    const aliceCookie = await loginAs("slsj23002", "20160512"); // 4A #2 -> girl
    const bobCookie = await loginAs("slsj23003", "20160601"); // 3A #5 -> girl

    // Verify 125-item catalog (Pokémon removed from Mega Store while sprites stay intact) & boy/girl gender mapping
    expect(SHOP_ITEMS).toHaveLength(125);
    expect(SHOP_ITEMS.some((it) => ["magikarp", "pikachu", "charizard", "mewtwo", "shiny_mew"].includes(it.id))).toBe(false);
    expect(getStudentGender("3A", 2)).toBe("boy");
    expect(getStudentGender("3A", 5)).toBe("girl");
    expect(getStudentGender("3A", 23)).toBe("boy");
    expect(getStudentGender("4A", 2)).toBe("girl");
    expect(getStudentGender("4A", 3)).toBe("boy");
    expect(getStudentGender("4A", 25)).toBe("boy");

    // Attempting to buy a removed Pokémon from Mega Store returns 400
    const buyRemovedPokemon = await exports.default.fetch(
      new Request(`${ORIGIN}/api/shop/buy`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Cookie: aliceCookie },
        body: JSON.stringify({ itemId: "pikachu" })
      })
    );
    expect(buyRemovedPokemon.status).toBe(400);

    // Try buying expensive item (250,000 coins) with only 120 coins
    const tooExpensive = await exports.default.fetch(
      new Request(`${ORIGIN}/api/shop/buy`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Cookie: aliceCookie },
        body: JSON.stringify({ itemId: "emperor_crown" })
      })
    );
    expect(tooExpensive.status).toBe(400);

    // Buy 3 items across the 3 showroom slots: vehicle (cardboard_fort=32), pet (bag_goldfish=15), gadget (siumai=10)
    const buyCar = await exports.default.fetch(
      new Request(`${ORIGIN}/api/shop/buy`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Cookie: aliceCookie },
        body: JSON.stringify({ itemId: "cardboard_fort" })
      })
    );
    expect(buyCar.status).toBe(200);
    expect((await buyCar.json()).equipped.equipped_vehicle).toBe("cardboard_fort");

    const buyPet = await exports.default.fetch(
      new Request(`${ORIGIN}/api/shop/buy`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Cookie: aliceCookie },
        body: JSON.stringify({ itemId: "bag_goldfish" })
      })
    );
    expect(buyPet.status).toBe(200);
    expect((await buyPet.json()).equipped.equipped_pet).toBe("bag_goldfish");

    const buyGadget = await exports.default.fetch(
      new Request(`${ORIGIN}/api/shop/buy`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Cookie: aliceCookie },
        body: JSON.stringify({ itemId: "siumai" })
      })
    );
    expect(buyGadget.status).toBe(200);
    const gadgetData = await buyGadget.json();
    expect(gadgetData.points).toBe(63); // 120 - 32 - 15 - 10
    expect(gadgetData.equipped).toMatchObject({
      equipped_vehicle: "cardboard_fort",
      equipped_pet: "bag_goldfish",
      equipped_gadget: "siumai"
    });

    // Re-buying same item returns 409 without charging
    const dupBuy = await exports.default.fetch(
      new Request(`${ORIGIN}/api/shop/buy`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Cookie: aliceCookie },
        body: JSON.stringify({ itemId: "siumai" })
      })
    );
    expect(dupBuy.status).toBe(409);

    // Cannot equip unowned item
    const unownedEquip = await exports.default.fetch(
      new Request(`${ORIGIN}/api/shop/equip`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Cookie: aliceCookie },
        body: JSON.stringify({ itemId: "clownfish" })
      })
    );
    expect(unownedEquip.status).toBe(403);

    // Unequip pet slot
    const unequipPet = await exports.default.fetch(
      new Request(`${ORIGIN}/api/shop/equip`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Cookie: aliceCookie },
        body: JSON.stringify({ slot: "pet", itemId: null })
      })
    );
    expect(unequipPet.status).toBe(200);
    expect((await unequipPet.json()).equipped.equipped_pet).toBeNull();

    // Re-equip owned pet
    const reEquipPet = await exports.default.fetch(
      new Request(`${ORIGIN}/api/shop/equip`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Cookie: aliceCookie },
        body: JSON.stringify({ itemId: "bag_goldfish" })
      })
    );
    expect(reEquipPet.status).toBe(200);
    expect((await reEquipPet.json()).equipped.equipped_pet).toBe("bag_goldfish");

    // Classmate (Bob) visits Alice's profile in read-only mode (privacy check: no login_id/full_name/password/points)
    const visitRes = await exports.default.fetch(
      new Request(`${ORIGIN}/api/profile?class=4A&num=2`, { headers: { Cookie: bobCookie } })
    );
    expect(visitRes.status).toBe(200);
    const visitData = await visitRes.json();
    expect(visitData.profile).toMatchObject({
      display_name: "Alice",
      class: "4A",
      class_number: 2,
      gender: "girl",
      equipped_vehicle: "cardboard_fort",
      equipped_pet: "bag_goldfish",
      equipped_gadget: "siumai",
      isSelf: false,
      readOnly: true
    });
    expect(visitData.profile.login_id).toBeUndefined();
    expect(visitData.profile.full_name).toBeUndefined();
    expect(visitData.profile.password).toBeUndefined();
    expect(visitData.profile.points).toBeUndefined();

    // Directory excludes admins and never exposes login_id
    const dirRes = await exports.default.fetch(
      new Request(`${ORIGIN}/api/profiles`, { headers: { Cookie: bobCookie } })
    );
    expect(dirRes.status).toBe(200);
    const dir = await dirRes.json();
    expect(dir.students).toHaveLength(2);
    expect(dir.students[0].login_id).toBeUndefined();

    // 3A vs 4A Battle totals exclude admin (teacher1=500)
    const boardRes = await exports.default.fetch(
      new Request(`${ORIGIN}/api/leaderboard`, { headers: { Cookie: aliceCookie } })
    );
    const board = await boardRes.json();
    expect(board.classBattle).toEqual({ total3A: 80, count3A: 1, avg3A: 80, total4A: 58, count4A: 1, avg4A: 58 });
    expect(board.class3ATop).toHaveLength(1);
    expect(board.class4ATop).toHaveLength(1);
  });

  it("enforces admin-only teacher controls, locks games for students, and manages points", async () => {
    const studentCookie = await loginAs("slsj23002", "20160512");
    const adminCookie = await loginAs("teacher1", "adminpass");

    // Student blocked from admin APIs
    const studentAdminRes = await exports.default.fetch(
      new Request(`${ORIGIN}/api/admin/overview`, { headers: { Cookie: studentCookie } })
    );
    expect(studentAdminRes.status).toBe(403);

    // Admin pins & locks 3au2
    const lockRes = await exports.default.fetch(
      new Request(`${ORIGIN}/api/admin/game-setting`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Cookie: adminCookie },
        body: JSON.stringify({ game: "3au2", pinned: true, locked: true })
      })
    );
    expect(lockRes.status).toBe(200);
    expect(await lockRes.json()).toEqual({ ok: true, game: "3au2", pinned: true, locked: true });

    // Student redirected away from locked game & blocked from earning points on it
    const studentGameNav = await exports.default.fetch(
      new Request(`${ORIGIN}/3au2/`, { redirect: "manual", headers: { Cookie: studentCookie } })
    );
    expect(studentGameNav.status).toBe(302);
    expect(studentGameNav.headers.get("Location")).toBe(`${ORIGIN}/?locked=3au2`);

    const studentLockedPts = await exports.default.fetch(
      new Request(`${ORIGIN}/api/points`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Cookie: studentCookie },
        body: JSON.stringify({ game: "3au2", points: 25, runId: "locked-try" })
      })
    );
    expect(studentLockedPts.status).toBe(403);

    // Admin can still access locked game
    const adminGameNav = await exports.default.fetch(
      new Request(`${ORIGIN}/3au2/`, { redirect: "manual", headers: { Cookie: adminCookie } })
    );
    expect(adminGameNav.status).toBe(200);

    // Admin awards bonus points and views student overview
    const awardRes = await exports.default.fetch(
      new Request(`${ORIGIN}/api/admin/points`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Cookie: adminCookie },
        body: JSON.stringify({ action: "award", loginId: "slsj23002", delta: 30, reason: "Class star" })
      })
    );
    expect(awardRes.status).toBe(200);
    expect((await awardRes.json()).points).toBe(150);

    const overviewRes = await exports.default.fetch(
      new Request(`${ORIGIN}/api/admin/overview`, { headers: { Cookie: adminCookie } })
    );
    expect(overviewRes.status).toBe(200);
    const overview = await overviewRes.json();
    expect(overview.students.find((s) => s.login_id === "slsj23002").points).toBe(150);
    expect(overview.games.find((g) => g.folder === "3au2")).toMatchObject({ pinned: true, locked: true });

    // Reset all students leaves admin points intact
    const resetAllRes = await exports.default.fetch(
      new Request(`${ORIGIN}/api/admin/points`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Cookie: adminCookie },
        body: JSON.stringify({ action: "reset_all" })
      })
    );
    expect(resetAllRes.status).toBe(200);

    const afterReset = await env.DB.prepare("SELECT login_id, points FROM users").all();
    const map = Object.fromEntries(afterReset.results.map((r) => [r.login_id, r.points]));
    expect(map.slsj23002).toBe(0);
    expect(map.slsj23003).toBe(0);
    expect(map.teacher1).toBe(500);
  });

  it("supports admin account login and hub bootstrap when class, class_number, or points are null", async () => {
    await env.DB.prepare(
      `CREATE TABLE IF NOT EXISTS users_nullable (
        login_id TEXT PRIMARY KEY,
        password TEXT NOT NULL,
        display_name TEXT,
        full_name TEXT,
        class TEXT,
        class_number INTEGER,
        role TEXT,
        points INTEGER
      )`
    ).run();
    await env.DB.prepare("DROP TABLE users").run();
    await env.DB.prepare("ALTER TABLE users_nullable RENAME TO users").run();
    await env.DB.prepare(
      `INSERT INTO users (login_id, password, display_name, full_name, class, class_number, role, points)
       VALUES
         ('admin', 'jasonissmall', 'Master', NULL, NULL, NULL, 'admin', NULL),
         ('slsj23002', '20160512', 'Alice', 'Alice Chan', '4A', 2, NULL, 120)`
    ).run();

    const adminCookie = await loginAs("admin", "jasonissmall");
    const hubRes = await exports.default.fetch(new Request(`${ORIGIN}/api/hub`, { headers: { Cookie: adminCookie } }));
    expect(hubRes.status).toBe(200);
    const hubData = await hubRes.json();
    expect(hubData.ok).toBe(true);
    expect(hubData.user.role).toBe("admin");
    expect(hubData.user.points).toBe(5);

    const overviewRes = await exports.default.fetch(
      new Request(`${ORIGIN}/api/admin/overview`, { headers: { Cookie: adminCookie } })
    );
    expect(overviewRes.status).toBe(200);
    const overview = await overviewRes.json();
    expect(overview.students.map((s) => s.login_id)).toEqual(["slsj23002"]);

    const boardRes = await exports.default.fetch(
      new Request(`${ORIGIN}/api/leaderboard`, { headers: { Cookie: adminCookie } })
    );
    expect(boardRes.status).toBe(200);
    const board = await boardRes.json();
    expect(board.classBattle).toEqual({ total3A: 0, count3A: 0, avg3A: 0, total4A: 120, count4A: 1, avg4A: 120 });
  });

  it("enforces curriculum order, Chinese labels, subject buttons, and 3A vs 4A access rules", async () => {
    const cookie3A = await loginAs("slsj23003", "20160601"); // Class 3A
    const cookie4A = await loginAs("slsj23002", "20160512"); // Class 4A
    const adminCookie = await loginAs("teacher1", "adminpass");

    // Check public hub HTML includes the two subject buttons and updated labels
    const rootHtml = await (await exports.default.fetch(new Request(`${ORIGIN}/`))).text();
    expect(rootHtml).toContain('data-subject="English"');
    expect(rootHtml).toContain('data-subject="人文科學"');

    // Verify exact ordering in /api/hub
    const hub3Res = await exports.default.fetch(new Request(`${ORIGIN}/api/hub`, { headers: { Cookie: cookie3A } }));
    const hub3 = await hub3Res.json();

    const eng3AOrder = hub3.games.filter((g) => g.subject === "English" && g.tag === "3A").map((g) => g.folder);
    expect(eng3AOrder).toEqual([
      "p3exam2qwords",
      "3au5days",
      "3au2",
      "3aexam1proofreading",
      "3aspacetownu13",
      "3au6andorbut"
    ]);

    const eng4AOrder = hub3.games.filter((g) => g.subject === "English" && g.tag === "4A").map((g) => g.folder);
    expect(eng4AOrder).toEqual([
      "4aexam2proofreading",
      "4aexam2tenses",
      "p4exam2qwords",
      "4au5",
      "4au5-body",
      "4au4",
      "4au3",
      "4aexam1proofreading",
      "4au2-3",
      "4au2comparatives",
      "p4presenttense"
    ]);

    const sciHumOrder = hub3.games.filter((g) => g.subject === "人文科學").map((g) => g.folder);
    expect(sciHumOrder).toEqual(["hu4au6", "sci4au6", "sci4au4v2", "sci4au4", "hu4au4", "HU4AU1"]);

    // Verify 人文 & 科學 tags and grammar-item descriptions
    expect(hub3.games.find((g) => g.folder === "hu4au6").tag).toBe("人文");
    expect(hub3.games.find((g) => g.folder === "sci4au6").tag).toBe("科學");
    expect(hub3.games.find((g) => g.folder === "4au5-body").desc).toContain("Everybody / Nobody");

    // Class 3A Daily Quest must be the latest unlocked P.3 game (p3exam2qwords)
    expect(hub3.dailyQuestFolder).toBe("p3exam2qwords");
    const dq3Game = hub3.games.find((g) => g.folder === hub3.dailyQuestFolder);
    expect(dq3Game.classLevel).toBe("3A");

    // Class 4A Daily Quest must be the latest unlocked 4A game (p4-writing3-proofreading)
    const hub4Res = await exports.default.fetch(new Request(`${ORIGIN}/api/hub`, { headers: { Cookie: cookie4A } }));
    const hub4 = await hub4Res.json();
    expect(hub4.dailyQuestFolder).toBe("p4-writing3-proofreading");
    expect(hub4.games.find((g) => g.folder === hub4.dailyQuestFolder).classLevel).toBe("4A");

    // If admin locks the latest 4A game, Daily Quest automatically shifts to the next latest unlocked 4A game (4aexam2proofreading)
    await exports.default.fetch(
      new Request(`${ORIGIN}/api/admin/game-setting`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Cookie: adminCookie },
        body: JSON.stringify({ game: "p4-writing3-proofreading", locked: true })
      })
    );
    const hub4AfterLock = await (await exports.default.fetch(new Request(`${ORIGIN}/api/hub`, { headers: { Cookie: cookie4A } }))).json();
    expect(hub4AfterLock.dailyQuestFolder).toBe("4aexam2proofreading");

    // Unlock p4-writing3-proofreading again for the rest of the test
    await exports.default.fetch(
      new Request(`${ORIGIN}/api/admin/game-setting`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Cookie: adminCookie },
        body: JSON.stringify({ game: "p4-writing3-proofreading", locked: false })
      })
    );

    // Class 3A can open 3A games, but is blocked from 4A English & 人文科學
    const ok3A = await exports.default.fetch(
      new Request(`${ORIGIN}/3au2/`, { redirect: "manual", headers: { Cookie: cookie3A } })
    );
    expect(ok3A.status).toBe(200);

    const blocked4A = await exports.default.fetch(
      new Request(`${ORIGIN}/4aexam2proofreading/`, { redirect: "manual", headers: { Cookie: cookie3A } })
    );
    expect(blocked4A.status).toBe(302);
    expect(blocked4A.headers.get("Location")).toBe(`${ORIGIN}/?restricted=4aexam2proofreading`);

    const blockedAsset = await exports.default.fetch(
      new Request(`${ORIGIN}/4aexam2proofreading/data/questions.js`, { headers: { Cookie: cookie3A } })
    );
    expect(blockedAsset.status).toBe(403);

    const blockedSci = await exports.default.fetch(
      new Request(`${ORIGIN}/sci4au6/`, { redirect: "manual", headers: { Cookie: cookie3A } })
    );
    expect(blockedSci.status).toBe(302);
    expect(blockedSci.headers.get("Location")).toBe(`${ORIGIN}/?restricted=sci4au6`);

    const blockedPoints = await exports.default.fetch(
      new Request(`${ORIGIN}/api/points`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Cookie: cookie3A },
        body: JSON.stringify({ game: "4au5", points: 25, runId: "try-4a" })
      })
    );
    expect(blockedPoints.status).toBe(403);

    // Class 4A can play 3A, 4A English, and 人文科學
    for (const path of ["/3au2/", "/4aexam2proofreading/", "/hu4au6/", "/sci4au6/"]) {
      const res4A = await exports.default.fetch(
        new Request(`${ORIGIN}${path}`, { redirect: "manual", headers: { Cookie: cookie4A } })
      );
      expect(res4A.status).toBe(200);
    }

    // Admin can play all games
    const resAdmin = await exports.default.fetch(
      new Request(`${ORIGIN}/sci4au6/`, { redirect: "manual", headers: { Cookie: adminCookie } })
    );
    expect(resAdmin.status).toBe(200);
  });

  it("sorts classlist numerically by class_number even when stored as TEXT", async () => {
    await env.DB.prepare(
      `CREATE TABLE IF NOT EXISTS users_text_num (
        login_id TEXT PRIMARY KEY,
        password TEXT NOT NULL,
        display_name TEXT,
        full_name TEXT,
        class TEXT,
        class_number TEXT,
        role TEXT,
        points INTEGER
      )`
    ).run();
    await env.DB.prepare("DROP TABLE users").run();
    await env.DB.prepare("ALTER TABLE users_text_num RENAME TO users").run();
    await env.DB.prepare(
      `INSERT INTO users (login_id, password, display_name, full_name, class, class_number, role, points)
       VALUES
         ('admin', 'jasonissmall', 'Master', NULL, NULL, NULL, 'admin', 0),
         ('s11', 'p', 'S11', 'S11', '4A', '11', 'student', 0),
         ('s2', 'p', 'S2', 'S2', '4A', '2', 'student', 0),
         ('s20', 'p', 'S20', 'S20', '4A', '20', 'student', 0),
         ('s1', 'p', 'S1', 'S1', '4A', '1', 'student', 0),
         ('s10', 'p', 'S10', 'S10', '4A', '10', 'student', 0),
         ('s3', 'p', 'S3', 'S3', '4A', '3', 'student', 0)`
    ).run();

    const adminCookie = await loginAs("admin", "jasonissmall");
    const overviewRes = await exports.default.fetch(
      new Request(`${ORIGIN}/api/admin/overview`, { headers: { Cookie: adminCookie } })
    );
    expect(overviewRes.status).toBe(200);
    const overview = await overviewRes.json();
    expect(overview.students.map((s) => s.class_number)).toEqual(["1", "2", "3", "10", "11", "20"]);
  });

  it("supports buying, equipping, resetting, and viewing 16-bit student wardrobe customization (hair, clothes, accessories)", async () => {
    const aliceCookie = await loginAs("slsj23002", "20160512"); // 4A #2, starts with 120 coins
    const bobCookie = await loginAs("slsj23003", "20160601");

    const hubRes = await exports.default.fetch(new Request(`${ORIGIN}/api/hub`, { headers: { Cookie: aliceCookie } }));
    expect(hubRes.status).toBe(200);
    const hub = await hubRes.json();
    expect(hub.wardrobeItems).toHaveLength(41);
    expect(hub.user).toMatchObject({
      equipped_hair: "hair_classic",
      equipped_outfit: "outfit_uniform",
      equipped_accessory: "acc_none"
    });
    // Alice now has 125 coins (120 + 5 daily check-in)

    // Cannot equip unowned hairstyle
    const unownedHair = await exports.default.fetch(
      new Request(`${ORIGIN}/api/shop/equip`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Cookie: aliceCookie },
        body: JSON.stringify({ itemId: "hair_spiky" })
      })
    );
    expect(unownedHair.status).toBe(403);

    // Buy hairstyle (30), outfit (40), accessory (45) = 115 coins total -> 10 coins remaining
    for (const id of ["hair_spiky", "outfit_hoodie", "acc_cat_ears"]) {
      const res = await exports.default.fetch(
        new Request(`${ORIGIN}/api/shop/buy`, {
          method: "POST",
          headers: { "Content-Type": "application/json", Cookie: aliceCookie },
          body: JSON.stringify({ itemId: id })
        })
      );
      expect(res.status).toBe(200);
    }

    // Classmate Bob visits Alice's profile and sees her customized 16-bit look
    const visitRes = await exports.default.fetch(
      new Request(`${ORIGIN}/api/profile?class=4A&num=2`, { headers: { Cookie: bobCookie } })
    );
    expect(visitRes.status).toBe(200);
    const visit = await visitRes.json();
    expect(visit.profile).toMatchObject({
      equipped_hair: "hair_spiky",
      equipped_outfit: "outfit_hoodie",
      equipped_accessory: "acc_cat_ears",
      readOnly: true
    });
    expect(visit.profile.points).toBeUndefined();

    // Resetting accessory slot restores default 'acc_none'
    const resetAcc = await exports.default.fetch(
      new Request(`${ORIGIN}/api/shop/equip`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Cookie: aliceCookie },
        body: JSON.stringify({ slot: "accessory", itemId: null })
      })
    );
    expect(resetAcc.status).toBe(200);
    expect((await resetAcc.json()).equipped.equipped_accessory).toBe("acc_none");

    // Equipping all free SLSJ uniforms (Summer, Winter, and all 4 House PE uniforms) works anytime at 0 coins
    for (const freeUniform of [
      "outfit_winter",
      "outfit_pe_green",
      "outfit_pe_yellow",
      "outfit_pe_red",
      "outfit_pe_blue",
      "outfit_uniform"
    ]) {
      const equipRes = await exports.default.fetch(
        new Request(`${ORIGIN}/api/shop/equip`, {
          method: "POST",
          headers: { "Content-Type": "application/json", Cookie: aliceCookie },
          body: JSON.stringify({ itemId: freeUniform })
        })
      );
      expect(equipRes.status).toBe(200);
      expect((await equipRes.json()).equipped.equipped_outfit).toBe(freeUniform);
    }
  });

  it("supports 3 free default 32-bit backgrounds, tiered background purchases, and enforces strict 15-piece stock limit on Christmas background", async () => {
    const aliceCookie = await loginAs("slsj23002", "20160512");

    // Hub returns all 24 backgrounds, default bg_slsj_school, and 15/15 Christmas stock
    const hubRes = await exports.default.fetch(new Request(`${ORIGIN}/api/hub`, { headers: { Cookie: aliceCookie } }));
    expect(hubRes.status).toBe(200);
    const hub = await hubRes.json();
    expect(hub.backgroundItems).toHaveLength(24);
    expect(hub.furnitureItems).toHaveLength(56);
    expect(hub.user.equipped_background).toBe("bg_slsj_school");
    expect(hub.limitedStock.bg_christmas_limited).toEqual({ total: 15, remaining: 15, soldOut: false });

    // Free defaults (meadow, classroom, SLSJ school) can be equipped without buying
    for (const freeBg of ["bg_meadow", "bg_classroom", "bg_slsj_school"]) {
      const res = await exports.default.fetch(
        new Request(`${ORIGIN}/api/shop/equip`, {
          method: "POST",
          headers: { "Content-Type": "application/json", Cookie: aliceCookie },
          body: JSON.stringify({ itemId: freeBg })
        })
      );
      expect(res.status).toBe(200);
      expect((await res.json()).equipped.equipped_background).toBe(freeBg);
    }

    // Buy cheap generic sunset background (40 coins)
    const buySunset = await exports.default.fetch(
      new Request(`${ORIGIN}/api/shop/buy`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Cookie: aliceCookie },
        body: JSON.stringify({ itemId: "bg_sunset_hill" })
      })
    );
    expect(buySunset.status).toBe(200);
    expect((await buySunset.json()).equipped.equipped_background).toBe("bg_sunset_hill");

    // Failed Christmas purchase due to insufficient coins must NOT consume limited stock
    const brokeXmas = await exports.default.fetch(
      new Request(`${ORIGIN}/api/shop/buy`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Cookie: aliceCookie },
        body: JSON.stringify({ itemId: "bg_christmas_limited" })
      })
    );
    expect(brokeXmas.status).toBe(400);
    const stockAfterFail = await env.DB.prepare("SELECT remaining FROM item_stock WHERE item_id = 'bg_christmas_limited'").first();
    expect(stockAfterFail.remaining).toBe(15);

    // 15 different students buy all 15 limited Christmas backgrounds
    for (let i = 1; i <= 16; i += 1) {
      await env.DB.prepare(
        "INSERT INTO users (login_id, password, display_name, full_name, class, class_number, role, points) VALUES (?, 'pw', ?, ?, '4A', ?, 'student', 1000)"
      )
        .bind(`xmas_${i}`, `Kid ${i}`, `Kid ${i}`, 30 + i)
        .run();
    }

    for (let i = 1; i <= 15; i += 1) {
      const c = await loginAs(`xmas_${i}`, "pw");
      const buyRes = await exports.default.fetch(
        new Request(`${ORIGIN}/api/shop/buy`, {
          method: "POST",
          headers: { "Content-Type": "application/json", Cookie: c },
          body: JSON.stringify({ itemId: "bg_christmas_limited" })
        })
      );
      expect(buyRes.status).toBe(200);
      const body = await buyRes.json();
      expect(body.limitedStock.bg_christmas_limited.remaining).toBe(15 - i);
    }

    // 16th student is blocked with 410 Sold Out!
    const sixteenthCookie = await loginAs("xmas_16", "pw");
    const soldOutRes = await exports.default.fetch(
      new Request(`${ORIGIN}/api/shop/buy`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Cookie: sixteenthCookie },
        body: JSON.stringify({ itemId: "bg_christmas_limited" })
      })
    );
    expect(soldOutRes.status).toBe(410);
    const soldOutBody = await soldOutRes.json();
    expect(soldOutBody.soldOut).toBe(true);
    expect(soldOutBody.limitedStock.bg_christmas_limited).toEqual({ total: 15, remaining: 0, soldOut: true });
  });

  it("supports Arcade City 10 limited land plots, 2-plot max per student, 24h house building, furnishing, and read-only outside visits", async () => {
    // Give Alice and Bob enough coins to buy land, houses, and furniture
    await env.DB.prepare("UPDATE users SET points = 5000 WHERE login_id IN ('slsj23002', 'slsj23003')").run();
    const aliceCookie = await loginAs("slsj23002", "20160512");
    const bobCookie = await loginAs("slsj23003", "20160601");

    // 1. Initial city state has 10 available plots
    const city0 = await (await exports.default.fetch(new Request(`${ORIGIN}/api/city`, { headers: { Cookie: aliceCookie } }))).json();
    expect(city0.totalPlots).toBe(10);
    expect(city0.remainingPlots).toBe(10);
    expect(city0.allSoldOut).toBe(false);

    // 2. Alice buys 2 plots (max allowed)
    const buy1 = await exports.default.fetch(
      new Request(`${ORIGIN}/api/city/buy-plot`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Cookie: aliceCookie },
        body: JSON.stringify({ plotId: "plot_01" })
      })
    );
    expect(buy1.status).toBe(200);

    const buy2 = await exports.default.fetch(
      new Request(`${ORIGIN}/api/city/buy-plot`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Cookie: aliceCookie },
        body: JSON.stringify({ plotId: "plot_05" })
      })
    );
    expect(buy2.status).toBe(200);

    // 3rd plot for Alice must be rejected (2 plots maximum!)
    const buy3 = await exports.default.fetch(
      new Request(`${ORIGIN}/api/city/buy-plot`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Cookie: aliceCookie },
        body: JSON.stringify({ plotId: "plot_02" })
      })
    );
    expect(buy3.status).toBe(400);

    // Bob cannot buy Alice's already-sold plot_01 (409)
    const bobSteal = await exports.default.fetch(
      new Request(`${ORIGIN}/api/city/buy-plot`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Cookie: bobCookie },
        body: JSON.stringify({ plotId: "plot_01" })
      })
    );
    expect(bobSteal.status).toBe(409);

    // 3. Oversized house (mansion castle) rejected on small plot_01
    const tooBigHouse = await exports.default.fetch(
      new Request(`${ORIGIN}/api/city/build-house`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Cookie: aliceCookie },
        body: JSON.stringify({ plotId: "plot_01", blueprintId: "house_castle_xl" })
      })
    );
    expect(tooBigHouse.status).toBe(400);

    // 4. Alice builds Cozy Cottage on plot_01 (takes 1 full day / 24h)
    const buildRes = await exports.default.fetch(
      new Request(`${ORIGIN}/api/city/build-house`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Cookie: aliceCookie },
        body: JSON.stringify({ plotId: "plot_01", blueprintId: "house_cottage_s" })
      })
    );
    expect(buildRes.status).toBe(200);
    const buildBody = await buildRes.json();
    expect(buildBody.buildCompleteMs - buildBody.buildStartedMs).toBe(24 * 60 * 60 * 1000);
    expect(buildBody.city.plots[0].house.status).toBe("building");

    // Cannot furnish while construction is still in progress (409)
    await exports.default.fetch(
      new Request(`${ORIGIN}/api/shop/buy`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Cookie: aliceCookie },
        body: JSON.stringify({ itemId: "furn_bed" })
      })
    );
    await exports.default.fetch(
      new Request(`${ORIGIN}/api/shop/buy`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Cookie: aliceCookie },
        body: JSON.stringify({ itemId: "siumai" })
      })
    );
    const earlyFurnish = await exports.default.fetch(
      new Request(`${ORIGIN}/api/city/furnish`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Cookie: aliceCookie },
        body: JSON.stringify({ plotId: "plot_01", placedItems: [{ slotIndex: 0, itemId: "furn_bed" }] })
      })
    );
    expect(earlyFurnish.status).toBe(409);

    // Simulate 24 hours elapsed -> house completes and Alice places both furniture & shop collectible inside!
    await env.DB.prepare("UPDATE city_plots SET build_complete_ms = ? WHERE plot_id = 'plot_01'")
      .bind(Date.now() - 1000)
      .run();

    const furnishOk = await exports.default.fetch(
      new Request(`${ORIGIN}/api/city/furnish`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Cookie: aliceCookie },
        body: JSON.stringify({
          plotId: "plot_01",
          placedItems: [
            { slotIndex: 0, itemId: "furn_bed" },
            { slotIndex: 1, itemId: "siumai" }
          ]
        })
      })
    );
    expect(furnishOk.status).toBe(200);
    const furnishBody = await furnishOk.json();
    expect(furnishBody.placedItems).toHaveLength(2);

    // 5. Bob views Arcade City: sees Alice's house from outside (read-only), interior placedItems hidden (null) & no login_id
    const bobCity = await (await exports.default.fetch(new Request(`${ORIGIN}/api/city`, { headers: { Cookie: bobCookie } }))).json();
    const alicePlotFromBob = bobCity.plots.find((p) => p.id === "plot_01");
    expect(alicePlotFromBob.claimed).toBe(true);
    expect(alicePlotFromBob.owner.display_name).toBe("Alice");
    expect(alicePlotFromBob.owner.login_id).toBeUndefined();
    expect(alicePlotFromBob.house.status).toBe("complete");
    expect(alicePlotFromBob.house.placedItems).toBeNull();
  });

  it("supports Teacher Console student activity popup, individual lock/unlock, and class bulk timeout/lock", async () => {
    await env.DB.prepare("UPDATE users SET points = 2000 WHERE login_id = 'slsj23002'").run();
    const aliceCookie = await loginAs("slsj23002", "20160512"); // Class 4A
    const bobCookie = await loginAs("slsj23003", "20160601"); // Class 3A
    const adminCookie = await loginAs("teacher1", "adminpass"); // Admin

    // Alice performs real website activity: plays a game, buys an item, buys a city plot & builds a cottage
    await exports.default.fetch(
      new Request(`${ORIGIN}/api/points`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Cookie: aliceCookie },
        body: JSON.stringify({ game: "4au3", points: 30, score: 950, runId: "act-run-1" })
      })
    );
    await exports.default.fetch(
      new Request(`${ORIGIN}/api/shop/buy`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Cookie: aliceCookie },
        body: JSON.stringify({ itemId: "furn_bed" })
      })
    );
    await exports.default.fetch(
      new Request(`${ORIGIN}/api/city/buy-plot`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Cookie: aliceCookie },
        body: JSON.stringify({ plotId: "plot_01" })
      })
    );
    await exports.default.fetch(
      new Request(`${ORIGIN}/api/city/build-house`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Cookie: aliceCookie },
        body: JSON.stringify({ plotId: "plot_01", blueprintId: "house_cottage_s" })
      })
    );

    // 1. Non-admin cannot view student activity or lock accounts (403)
    const studentActBlock = await exports.default.fetch(
      new Request(`${ORIGIN}/api/admin/student-activity?loginId=slsj23002`, { headers: { Cookie: bobCookie } })
    );
    expect(studentActBlock.status).toBe(403);

    const studentLockBlock = await exports.default.fetch(
      new Request(`${ORIGIN}/api/admin/account-lock`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Cookie: bobCookie },
        body: JSON.stringify({ loginId: "slsj23002", locked: true })
      })
    );
    expect(studentLockBlock.status).toBe(403);

    // 2. Admin fetches Alice's full activity popup log
    const actRes = await exports.default.fetch(
      new Request(`${ORIGIN}/api/admin/student-activity?loginId=slsj23002`, { headers: { Cookie: adminCookie } })
    );
    expect(actRes.status).toBe(200);
    const actBody = await actRes.json();
    expect(actBody.ok).toBe(true);
    expect(actBody.student.login_id).toBe("slsj23002");
    expect(actBody.student.account_locked).toBe(false);
    expect(actBody.gameProgress.some((g) => g.game === "4au3" && g.best_score === 950)).toBe(true);
    expect(actBody.scoreLogs.length).toBeGreaterThanOrEqual(1);
    expect(actBody.purchases.some((p) => p.itemId === "furn_bed")).toBe(true);
    expect(actBody.cityPlots).toHaveLength(1);
    expect(actBody.cityPlots[0].plotId).toBe("plot_01");
    expect(actBody.cityPlots[0].house.blueprintId).toBe("house_cottage_s");

    // 3. Admin locks Alice's account individually -> active cookie immediately blocked (403) + fresh login blocked (403)
    const lockAlice = await exports.default.fetch(
      new Request(`${ORIGIN}/api/admin/account-lock`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Cookie: adminCookie },
        body: JSON.stringify({ loginId: "slsj23002", locked: true })
      })
    );
    expect(lockAlice.status).toBe(200);
    expect((await lockAlice.json()).locked).toBe(true);

    const aliceMeLocked = await exports.default.fetch(new Request(`${ORIGIN}/api/me`, { headers: { Cookie: aliceCookie } }));
    expect(aliceMeLocked.status).toBe(403);
    expect((await aliceMeLocked.json()).accountLocked).toBe(true);
    expect(aliceMeLocked.headers.get("Set-Cookie")).toContain("Max-Age=0");

    const aliceReloginLocked = await exports.default.fetch(
      new Request(`${ORIGIN}/api/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ loginId: "slsj23002", password: "20160512" })
      })
    );
    expect(aliceReloginLocked.status).toBe(403);
    expect((await aliceReloginLocked.json()).accountLocked).toBe(true);

    // Admin overview reflects account_locked = true for Alice and false for Bob
    const ov1 = await (await exports.default.fetch(new Request(`${ORIGIN}/api/admin/overview`, { headers: { Cookie: adminCookie } }))).json();
    expect(ov1.students.find((s) => s.login_id === "slsj23002").account_locked).toBe(true);
    expect(ov1.students.find((s) => s.login_id === "slsj23003").account_locked).toBe(false);

    // Admin cannot accidentally lock teacher admin account
    const lockAdmin = await exports.default.fetch(
      new Request(`${ORIGIN}/api/admin/account-lock`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Cookie: adminCookie },
        body: JSON.stringify({ loginId: "teacher1", locked: true })
      })
    );
    expect(lockAdmin.status).toBe(400);

    // Unlock Alice -> she can log back in cleanly
    const unlockAlice = await exports.default.fetch(
      new Request(`${ORIGIN}/api/admin/account-lock`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Cookie: adminCookie },
        body: JSON.stringify({ loginId: "slsj23002", locked: false })
      })
    );
    expect(unlockAlice.status).toBe(200);
    const aliceCookie2 = await loginAs("slsj23002", "20160512");

    // 4. Bulk Class 3A Force Timeout -> logs out Bob (3A) while Alice (4A) & teacher stay signed in!
    const bulkTimeout3A = await exports.default.fetch(
      new Request(`${ORIGIN}/api/admin/force-logout`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Cookie: adminCookie },
        body: JSON.stringify({ classPrefix: "3" })
      })
    );
    expect(bulkTimeout3A.status).toBe(200);
    expect((await bulkTimeout3A.json()).affectedCount).toBe(1);

    expect((await exports.default.fetch(new Request(`${ORIGIN}/api/me`, { headers: { Cookie: bobCookie } }))).status).toBe(401);
    expect((await exports.default.fetch(new Request(`${ORIGIN}/api/me`, { headers: { Cookie: aliceCookie2 } }))).status).toBe(200);
    expect((await exports.default.fetch(new Request(`${ORIGIN}/api/me`, { headers: { Cookie: adminCookie } }))).status).toBe(200);

    // 5. Bulk Class 4A Lock -> locks Alice (4A), leaves Bob (3A) & teacher1 untouched; Bulk 4A Unlock restores Alice!
    const bulkLock4A = await exports.default.fetch(
      new Request(`${ORIGIN}/api/admin/account-lock`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Cookie: adminCookie },
        body: JSON.stringify({ classPrefix: "4", locked: true })
      })
    );
    expect(bulkLock4A.status).toBe(200);
    expect((await bulkLock4A.json()).affectedCount).toBe(1);

    expect((await exports.default.fetch(new Request(`${ORIGIN}/api/me`, { headers: { Cookie: aliceCookie2 } }))).status).toBe(403);
    expect((await exports.default.fetch(new Request(`${ORIGIN}/api/me`, { headers: { Cookie: adminCookie } }))).status).toBe(200);
    // Bob (3A) can still log in cleanly!
    await loginAs("slsj23003", "20160601");

    // Bulk Class 4A Unlock restores Alice
    const bulkUnlock4A = await exports.default.fetch(
      new Request(`${ORIGIN}/api/admin/account-lock`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Cookie: adminCookie },
        body: JSON.stringify({ classPrefix: "4", locked: false })
      })
    );
    expect(bulkUnlock4A.status).toBe(200);
    await loginAs("slsj23002", "20160512");
  });

  it("supports expanded niche, luxury, Tier 7 mythical collectibles, and new appliances placed inside houses", async () => {
    await env.DB.prepare("UPDATE users SET points = 2500000 WHERE login_id = 'slsj23002'").run();
    const aliceCookie = await loginAs("slsj23002", "20160512");

    // Buy niche item (lucky_cat = 16), luxury item (delorean_dmc = 4400), mythical Tier 7 (kitsune_nine = 300000, philosopher_gem = 1000000),
    // and new smart appliances/furniture (furn_robot_vacuum = 98, furn_boba_bar = 230, furn_hologram_table = 650)
    for (const itemId of [
      "lucky_cat",
      "delorean_dmc",
      "kitsune_nine",
      "philosopher_gem",
      "furn_robot_vacuum",
      "furn_boba_bar",
      "furn_hologram_table"
    ]) {
      const res = await exports.default.fetch(
        new Request(`${ORIGIN}/api/shop/buy`, {
          method: "POST",
          headers: { "Content-Type": "application/json", Cookie: aliceCookie },
          body: JSON.stringify({ itemId })
        })
      );
      expect(res.status).toBe(200);
    }

    // Buy plot_01, build & fast-forward 24h completion, and place both new appliances + mythical relic inside!
    await exports.default.fetch(
      new Request(`${ORIGIN}/api/city/buy-plot`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Cookie: aliceCookie },
        body: JSON.stringify({ plotId: "plot_01" })
      })
    );
    await exports.default.fetch(
      new Request(`${ORIGIN}/api/city/build-house`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Cookie: aliceCookie },
        body: JSON.stringify({ plotId: "plot_01", blueprintId: "house_cottage_s" })
      })
    );
    await env.DB.prepare("UPDATE city_plots SET build_complete_ms = ? WHERE plot_id = 'plot_01'")
      .bind(Date.now() - 1000)
      .run();

    const furnishNew = await exports.default.fetch(
      new Request(`${ORIGIN}/api/city/furnish`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Cookie: aliceCookie },
        body: JSON.stringify({
          plotId: "plot_01",
          placedItems: [
            { slotIndex: 0, itemId: "furn_robot_vacuum" },
            { slotIndex: 1, itemId: "furn_boba_bar" },
            { slotIndex: 2, itemId: "furn_hologram_table" },
            { slotIndex: 3, itemId: "philosopher_gem" }
          ]
        })
      })
    );
    expect(furnishNew.status).toBe(200);
    const body = await furnishNew.json();
    expect(body.placedItems).toHaveLength(4);
  });

  it("supports Fishing Zone: 3 Mega Store Rod Tiers, 40-coin 1.5-minute admission, 5 locations / 70 exclusive fish, and public Profile Fish Display", async () => {
    expect(FISHING_CONFIG.admissionCoins).toBe(40);
    expect(FISHING_CONFIG.durationMs).toBe(90_000);
    expect(FISHING_LOCATIONS).toHaveLength(5);
    expect(FISHING_RODS).toHaveLength(3);
    expect(FISHING_RODS.map((r) => r.rodTier)).toEqual([1, 2, 3]);
    expect(FISHING_FISH).toHaveLength(70);
    for (const loc of FISHING_LOCATIONS) {
      expect(FISHING_FISH_BY_LOCATION[loc.id]).toHaveLength(14);
    }

    await env.DB.prepare("UPDATE users SET points = 1200 WHERE login_id = 'slsj23002'").run();
    const aliceCookie = await loginAs("slsj23002", "20160512");
    const bobCookie = await loginAs("slsj23003", "20160601");

    // 1. Entering Fishing Zone without owning any Mega Store rod returns 403
    const noRodRes = await exports.default.fetch(
      new Request(`${ORIGIN}/api/fishing/enter`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Cookie: aliceCookie },
        body: JSON.stringify({ locationId: "loc_emerald_creek" })
      })
    );
    expect(noRodRes.status).toBe(403);

    // 2. Buy Tier 1 Bamboo Rod (40 coins) and Tier 2 Iso Carbon Rod (220 coins) from Mega Store (/api/shop/buy)
    const buyT1 = await exports.default.fetch(
      new Request(`${ORIGIN}/api/shop/buy`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Cookie: aliceCookie },
        body: JSON.stringify({ itemId: "rod_bamboo" })
      })
    );
    expect(buyT1.status).toBe(200);

    // Selecting unowned Tier 2 rod during entry returns 403
    const tryT2 = await exports.default.fetch(
      new Request(`${ORIGIN}/api/fishing/enter`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Cookie: aliceCookie },
        body: JSON.stringify({ locationId: "loc_emerald_creek", rodId: "rod_carbon" })
      })
    );
    expect(tryT2.status).toBe(403);

    const buyT2 = await exports.default.fetch(
      new Request(`${ORIGIN}/api/shop/buy`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Cookie: aliceCookie },
        body: JSON.stringify({ itemId: "rod_carbon" })
      })
    );
    expect(buyT2.status).toBe(200);

    // 3. Pay 40 coins for 1.5-minute admission with Tier 2 rod at Sakura Lantern Sanctuary
    const enterRes = await exports.default.fetch(
      new Request(`${ORIGIN}/api/fishing/enter`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Cookie: aliceCookie },
        body: JSON.stringify({ locationId: "loc_sakura_koipond", rodId: "rod_carbon" })
      })
    );
    expect(enterRes.status).toBe(200);
    const enterBody = await enterRes.json();
    expect(enterBody.chargedCoins).toBe(40);
    expect(enterBody.activeSession.locationId).toBe("loc_sakura_koipond");
    expect(enterBody.activeSession.expiresMs - enterBody.activeSession.startedMs).toBe(FISHING_CONFIG.durationMs);

    // Re-entering while active does NOT double-charge
    const resumeRes = await exports.default.fetch(
      new Request(`${ORIGIN}/api/fishing/enter`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Cookie: aliceCookie },
        body: JSON.stringify({ locationId: "loc_moonlit_breakwater", rodId: "rod_carbon" })
      })
    );
    const resumeBody = await resumeRes.json();
    expect(resumeBody.resumed).toBe(true);
    expect(resumeBody.chargedCoins).toBe(0);
    expect(resumeBody.activeSession.locationId).toBe("loc_moonlit_breakwater");

    // 4. Roll bite -> exclusively returns a Sai Kung Night Breakwater fish; catch it into Fish Display!
    const biteRes = await exports.default.fetch(
      new Request(`${ORIGIN}/api/fishing/bite`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Cookie: aliceCookie },
        body: JSON.stringify({})
      })
    );
    expect(biteRes.status).toBe(200);
    const biteBody = await biteRes.json();
    expect(biteBody.bite.fish.locationId).toBe("loc_moonlit_breakwater");

    const catchRes = await exports.default.fetch(
      new Request(`${ORIGIN}/api/fishing/catch`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Cookie: aliceCookie },
        body: JSON.stringify({ escaped: false })
      })
    );
    expect(catchRes.status).toBe(200);
    const catchBody = await catchRes.json();
    expect(catchBody.caught.id).toBe(biteBody.bite.fish.id);
    expect(catchBody.isNewSpecies).toBe(true);
    expect(catchBody.fishDisplay.uniqueCount).toBe(1);
    expect(catchBody.fishDisplay.totalCaught).toBe(1);

    // 5. Simulate 1.5 minutes elapsed -> biting fails with 409 expired, and classmate read-only profile displays caught fish with zero PII
    await env.DB.prepare("UPDATE fishing_sessions SET expires_ms = ? WHERE login_id = 'slsj23002'")
      .bind(Date.now() - 5000)
      .run();

    const expiredBite = await exports.default.fetch(
      new Request(`${ORIGIN}/api/fishing/bite`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Cookie: aliceCookie },
        body: JSON.stringify({})
      })
    );
    expect(expiredBite.status).toBe(409);
    expect((await expiredBite.json()).expired).toBe(true);

    const bobVisitsAlice = await exports.default.fetch(
      new Request(`${ORIGIN}/api/profile?class=4A&num=2`, { headers: { Cookie: bobCookie } })
    );
    expect(bobVisitsAlice.status).toBe(200);
    const aliceProfile = (await bobVisitsAlice.json()).profile;
    expect(aliceProfile.readOnly).toBe(true);
    expect(aliceProfile.fishDisplay.uniqueCount).toBe(1);
    expect(aliceProfile.fishDisplay.catches[0].fishId).toBe(catchBody.caught.id);
    expect(aliceProfile.login_id).toBeUndefined();
    expect(aliceProfile.points).toBeUndefined();
  });

  it("supports shared Class Pet Tamagotchi with FREE water, reasonably priced feeds/toys, evolution, and class isolation", async () => {
    const aliceCookie = await loginAs("slsj23002", "20160512"); // 4A (120 coins)
    const bobCookie = await loginAs("slsj23003", "20160601"); // 3A (80 coins)
    const adminCookie = await loginAs("teacher1", "adminpass");

    // 1. Alice (4A) views Class 4A pet -> free water costs 0 coins and boosts thirst & XP
    const init4A = await (await exports.default.fetch(new Request(`${ORIGIN}/api/pet`, { headers: { Cookie: aliceCookie } }))).json();
    expect(init4A.ok).toBe(true);
    expect(init4A.className).toBe("4A");
    expect(init4A.pet.stage.id).toBe("egg");

    const waterRes = await exports.default.fetch(
      new Request(`${ORIGIN}/api/pet/care`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Cookie: aliceCookie },
        body: JSON.stringify({ itemId: "pet_water" })
      })
    );
    expect(waterRes.status).toBe(200);
    const waterBody = await waterRes.json();
    expect(waterBody.points).toBe(120); // Water is 100% FREE!
    expect(waterBody.pet.xp).toBeGreaterThan(0);
    expect(waterBody.recentLogs[0].actor_display_name).toBe("Alice");
    expect(waterBody.recentLogs[0].actor_login_id).toBeUndefined();

    // 2. Alice feeds Rainbow Berry Shortcake (35 coins) & plays Starlight Music Box (40 coins) -> levels up & hatches into Baby!
    const cakeRes = await exports.default.fetch(
      new Request(`${ORIGIN}/api/pet/care`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Cookie: aliceCookie },
        body: JSON.stringify({ itemId: "pet_cake" })
      })
    );
    expect(cakeRes.status).toBe(200);
    const cakeBody = await cakeRes.json();
    expect(cakeBody.points).toBe(85);
    expect(cakeBody.leveledUp).toBe(true);

    // 3. Bob (3A) has Class 3A's separate pet (isolated from 4A's XP)
    const init3A = await (await exports.default.fetch(new Request(`${ORIGIN}/api/pet`, { headers: { Cookie: bobCookie } }))).json();
    expect(init3A.className).toBe("3A");
    expect(init3A.pet.xp).toBe(0);

    // 4. Teacher Admin can rename Class 4A's pet
    const renameRes = await exports.default.fetch(
      new Request(`${ORIGIN}/api/admin/pet-rename`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Cookie: adminCookie },
        body: JSON.stringify({ className: "4A", petName: "Starry Mochi" })
      })
    );
    expect(renameRes.status).toBe(200);
    expect((await renameRes.json()).petName).toBe("Starry Mochi");
  });

  it("supports Limited Christmas Jumbled Words (15 words, 2 coins per word, available until 1 Jan 2027)", async () => {
    const aliceCookie = await loginAs("slsj23002", "20160512"); // 120 coins
    const hub = await (await exports.default.fetch(new Request(`${ORIGIN}/api/hub`, { headers: { Cookie: aliceCookie } }))).json();
    expect(hub.xmasJumble.active).toBe(true);
    expect(hub.xmasJumble.coinsPerWord).toBe(2);
    expect(hub.xmasJumble.words).toHaveLength(15);

    // Wrong spelling returns 400
    const badRes = await exports.default.fetch(
      new Request(`${ORIGIN}/api/xmas-jumble/solve`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Cookie: aliceCookie },
        body: JSON.stringify({ wordId: "candy_cane", attempt: "candycna", roundId: "r1" })
      })
    );
    expect(badRes.status).toBe(400);

    // Correct spelling awards 2 coins (even case-insensitive for Santa's hat / Christmas tree / Jesus)
    const okRes = await exports.default.fetch(
      new Request(`${ORIGIN}/api/xmas-jumble/solve`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Cookie: aliceCookie },
        body: JSON.stringify({ wordId: "santas_hat", attempt: "SANTASHAT", roundId: "r1" })
      })
    );
    expect(okRes.status).toBe(200);
    const okBody = await okRes.json();
    expect(okBody.coinsAwarded).toBe(2);
    expect(okBody.points).toBe(127); // 120 + 5 daily check-in + 2 xmas word

    // Re-submitting same roundId + wordId does not double-award
    const dupRes = await exports.default.fetch(
      new Request(`${ORIGIN}/api/xmas-jumble/solve`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Cookie: aliceCookie },
        body: JSON.stringify({ wordId: "santas_hat", attempt: "Santa's hat", roundId: "r1" })
      })
    );
    expect(dupRes.status).toBe(200);
    expect((await dupRes.json()).coinsAwarded).toBe(0);
  });

  it("supports 3D Emerald Safari Zone: 275 Gen 1-4 multi-biome roster, 40-coin entry, catch_count & shiny upsert, profile-picture pet equip validation, public caught-only dex, and POH Menagerie", async () => {
    expect(SAFARI_ROSTER).toHaveLength(275);
    expect(new Set(SAFARI_ROSTER.map((p) => p.dexId)).size).toBe(275);
    const validBiomeIds = new Set(SAFARI_BIOMES.map((b) => b.id));
    for (const p of SAFARI_ROSTER) {
      expect(Array.isArray(p.biomes) && p.biomes.length >= 1).toBe(true);
      for (const bId of p.biomes) {
        expect(validBiomeIds.has(bId)).toBe(true);
      }
    }
    for (const b of SAFARI_BIOMES) {
      expect(SAFARI_BY_BIOME[b.id].length).toBeGreaterThan(0);
    }
    // Wailord (#321) must only appear in Lagoon, never Savanna
    const wailord = SAFARI_ROSTER.find((p) => p.dexId === 321);
    expect(wailord?.biomes).toEqual(["lagoon"]);
    expect(SAFARI_BY_BIOME.savanna.some((p) => p.dexId === 321)).toBe(false);
    // Multi-biome species appear in all of their assigned biomes
    expect(SAFARI_BY_BIOME.savanna.some((p) => p.dexId === 1)).toBe(true);
    expect(SAFARI_BY_BIOME.wetlands.some((p) => p.dexId === 1)).toBe(true);
    expect(SAFARI_CONFIG.admissionCoins).toBe(40);
    expect(SAFARI_CONFIG.durationMs).toBe(120_000);
    expect(SAFARI_CONFIG.initialBalls).toBe(30);
    expect(SAFARI_CONFIG.initialSteps).toBe(500);

    const aliceCookie = await loginAs("slsj23002", "20160512"); // 120 coins
    const bobCookie = await loginAs("slsj23003", "20160601"); // 80 coins

    // 1. Cannot equip uncaught Safari Pokemon onto Profile Picture
    const unownedPokeEquip = await exports.default.fetch(
      new Request(`${ORIGIN}/api/shop/equip`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Cookie: aliceCookie },
        body: JSON.stringify({ itemId: "pokemon_25" })
      })
    );
    expect(unownedPokeEquip.status).toBe(403);

    // 2. Enter 3D Safari Zone (40 coins -> 30 Safari Balls, 500 Steps)
    const enterRes = await exports.default.fetch(
      new Request(`${ORIGIN}/api/safari/enter`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Cookie: aliceCookie },
        body: JSON.stringify({})
      })
    );
    expect(enterRes.status).toBe(200);
    const enterBody = await enterRes.json();
    expect(enterBody.chargedCoins).toBe(40);
    expect(enterBody.session.ballsLeft).toBe(30);
    expect(enterBody.session.stepsLeft).toBe(500);
    expect(enterBody.session.remainingMs).toBe(120_000);

    // 3. Catch Pikachu (#25, Uncommon -> +10 firstCatchCoins), then catch Shiny Pikachu (+25 Shiny bonus, catch_count = 2, is_shiny = 1)
    const catch1 = await exports.default.fetch(
      new Request(`${ORIGIN}/api/safari/catch`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Cookie: aliceCookie },
        body: JSON.stringify({ dexId: 25, isShiny: false, ballsUsed: 1, stepsRemaining: 485 })
      })
    );
    expect(catch1.status).toBe(200);
    const catch1Body = await catch1.json();
    expect(catch1Body.isNewSpecies).toBe(true);
    expect(catch1Body.coinsAwarded).toBe(10);
    expect(catch1Body.caught.catchCount).toBe(1);

    // Shiny form cannot be equipped before catching Shiny
    const prematureShinyEquip = await exports.default.fetch(
      new Request(`${ORIGIN}/api/shop/equip`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Cookie: aliceCookie },
        body: JSON.stringify({ itemId: "pokemon_shiny_25" })
      })
    );
    expect(prematureShinyEquip.status).toBe(403);

    const catch2Shiny = await exports.default.fetch(
      new Request(`${ORIGIN}/api/safari/catch`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Cookie: aliceCookie },
        body: JSON.stringify({ dexId: 25, isShiny: true, ballsUsed: 2, stepsRemaining: 460 })
      })
    );
    expect(catch2Shiny.status).toBe(200);
    const catch2Body = await catch2Shiny.json();
    expect(catch2Body.isNewSpecies).toBe(false);
    expect(catch2Body.shinyBonusCoins).toBe(25);
    expect(catch2Body.caught.catchCount).toBe(2);
    expect(catch2Body.caught.storedShiny).toBe(true);

    // 4. Equip Shiny Pikachu onto Profile Picture (user_profiles.equipped_pet = "pokemon_shiny_25")
    const equipShinyRes = await exports.default.fetch(
      new Request(`${ORIGIN}/api/shop/equip`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Cookie: aliceCookie },
        body: JSON.stringify({ itemId: "pokemon_shiny_25" })
      })
    );
    expect(equipShinyRes.status).toBe(200);
    expect((await equipShinyRes.json()).equipped.equipped_pet).toBe("pokemon_shiny_25");

    // 5. Public GET /api/safari/dex?login_id=slsj23002 & GET /api/profile?class=4A&num=2 return caught-only rows with catch_count = 2 & zero PII
    const publicDexRes = await exports.default.fetch(
      new Request(`${ORIGIN}/api/safari/dex?login_id=slsj23002`, { headers: { Cookie: bobCookie } })
    );
    expect(publicDexRes.status).toBe(200);
    const publicDex = await publicDexRes.json();
    expect(publicDex.uniqueCount).toBe(1);
    expect(publicDex.totalCaught).toBe(2);
    expect(publicDex.entries).toEqual([
      { dex_id: 25, biome_id: "savanna", is_shiny: 1, catch_count: 2 }
    ]);

    const publicProfRes = await exports.default.fetch(
      new Request(`${ORIGIN}/api/profile?class=4A&num=2`, { headers: { Cookie: bobCookie } })
    );
    expect(publicProfRes.status).toBe(200);
    const publicProf = (await publicProfRes.json()).profile;
    expect(publicProf.equipped_pet).toBe("pokemon_shiny_25");
    expect(publicProf.safariDex.uniqueCount).toBe(1);
    expect(publicProf.safariDex.totalCaught).toBe(2);
    expect(publicProf.login_id).toBeUndefined();

    // 6. Add caught Shiny Pikachu to POH Menagerie Courtyard
    const menagerieRes = await exports.default.fetch(
      new Request(`${ORIGIN}/api/poh/menagerie`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Cookie: aliceCookie },
        body: JSON.stringify({ itemId: "pokemon_shiny_25" })
      })
    );
    expect(menagerieRes.status).toBe(200);
    const menagerieBody = await menagerieRes.json();
    expect(menagerieBody.placedToken).toBe("pokemon_shiny_25");
    expect(menagerieBody.layout.grid[menagerieBody.activeCell].type).toBe("menagerie_courtyard");
  });

  it("excludes 4D and #99 teacher demo accounts for all viewers, computes per-player averages, and returns per-class Top 10", async () => {
    await env.DB.prepare(
      `INSERT INTO users (login_id, password, display_name, full_name, class, class_number, role, points)
       VALUES
         ('p3b_1', '20160101', 'Cheng Chi Shing', 'Cheng Chi Shing', '3B', 3, 'student', 160),
         ('p4b_1', '20160102', 'Ken', 'Ken Wong', '4B', 1, 'student', 30),
         ('p4b_2', '20160103', 'Ray', 'Ray Lam', '4B', 2, 'student', 0),
         ('demo_tai', '20160104', 'Mr Tai', 'Mr Tai Demo', '4A', 99, 'student', 999),
         ('ts1', '20160101', 'Test Student 1', 'Test Student 1', '4D', 1, 'student', 557),
         ('ts2', '20160102', 'Test Student 2', 'Test Student 2', '4D', 2, 'student', 537)`
    ).run();

    const aliceCookie = await loginAs("slsj23002", "20160512");
    const adminCookie = await loginAs("teacher1", "adminpass");

    // Record a score for Alice so we can verify recentScores never leak across shared edge cache hits
    const ptsRes = await exports.default.fetch(
      new Request(`${ORIGIN}/api/points`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Cookie: aliceCookie },
        body: JSON.stringify({ game: "3au2", points: 30, score: 888, runId: "lb-check-1" })
      })
    );
    expect(ptsRes.status).toBe(200);
    const aliceNewPoints = (await ptsRes.json()).points;

    const aliceBoardRes = await exports.default.fetch(
      new Request(`${ORIGIN}/api/leaderboard`, { headers: { Cookie: aliceCookie } })
    );
    expect(aliceBoardRes.status).toBe(200);
    const aliceBoard = await aliceBoardRes.json();

    // P.3 has Bob (3A: 80) + Cheng Chi Shing (3B: 160) => total 240, count 2, avg 120
    // P.4 has Alice (4A: aliceNewPoints) + Ken (4B: 30) + Ray (4B: 0) => count 3
    // Excluded: teacher1 (admin), demo_tai (4A #99 / Mr Tai), ts1 & ts2 (4D)
    const expectedTotal4A = aliceNewPoints + 30;
    const expectedAvg4A = Math.round((expectedTotal4A / 3) * 10) / 10;
    expect(aliceBoard.classBattle).toEqual({
      total3A: 240,
      count3A: 2,
      avg3A: 120,
      total4A: expectedTotal4A,
      count4A: 3,
      avg4A: expectedAvg4A
    });

    // Class standings ordered by avgPoints DESC — no 4D!
    expect(aliceBoard.classStandings).toEqual(
      [
        { className: "3B", totalPoints: 160, studentCount: 1, avgPoints: 160 },
        { className: "4A", totalPoints: aliceNewPoints, studentCount: 1, avgPoints: aliceNewPoints },
        { className: "3A", totalPoints: 80, studentCount: 1, avgPoints: 80 },
        { className: "4B", totalPoints: 30, studentCount: 2, avgPoints: 15 }
      ].sort((a, b) => b.avgPoints - a.avgPoints)
    );

    // Per-class Top 10 slices exist for all 7 classes and exclude 4D & #99
    expect(Object.keys(aliceBoard.classTopByClass)).toEqual(["3A", "3B", "3C", "3D", "4A", "4B", "4C"]);
    expect(aliceBoard.classTopByClass["3B"].map((r) => r.display_name)).toEqual(["Cheng Chi Shing"]);
    expect(aliceBoard.classTopByClass["4A"].map((r) => r.display_name)).toEqual(["Alice"]);
    expect(aliceBoard.classTopByClass["4B"].map((r) => r.display_name)).toEqual(["Ken", "Ray"]);
    expect(aliceBoard.class3ATop.map((r) => r.display_name)).toEqual(["Cheng Chi Shing", "Bob"]);
    expect(aliceBoard.class4ATop.map((r) => r.display_name)).toEqual(["Alice", "Ken", "Ray"]);
    expect(aliceBoard.class4ATop[0].isSelf).toBe(true);
    expect(aliceBoard.recentScores).toHaveLength(1);

    // Admin viewer hits the same student-only leaderboard (no 4D, no #99, no Alice isSelf or recentScores leak)
    const adminBoardRes = await exports.default.fetch(
      new Request(`${ORIGIN}/api/leaderboard`, { headers: { Cookie: adminCookie } })
    );
    expect(adminBoardRes.status).toBe(200);
    const adminBoard = await adminBoardRes.json();
    expect(adminBoard.classBattle).toEqual(aliceBoard.classBattle);
    expect(adminBoard.classStandings).toEqual(aliceBoard.classStandings);
    expect(adminBoard.class4ATop.some((r) => r.isSelf)).toBe(false);
    expect(adminBoard.recentScores).toEqual([]);
  });
});
