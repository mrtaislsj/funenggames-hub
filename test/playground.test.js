import { env, exports } from "cloudflare:workers";
import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import {
  PG_COIN_REWARDS,
  PG_DAILY_REWARD_CAP,
  PG_HIDE_PHASE_MS,
  PG_TAG_IMMUNITY_MS,
  PLAYGROUND_ARENAS,
  PLAYGROUND_MODES,
  formatPlaygroundLabel
} from "../public/playground/pg-modes.js";
import {
  ensurePlaygroundTables,
  finishPlaygroundMatch,
  resetPlaygroundRuntimeForTests,
  resolvePlaygroundClass,
  tickPlaygroundMatch
} from "../lib/playground.js";
import { ensureHubTables } from "../lib/db.js";
import { resetRateLimitStateForTests } from "../lib/rate-limit.js";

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

async function post(path, cookie, body = {}) {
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

describe("Class Playground catalog & pure rules", () => {
  it("defines 5 party game modes, 12 unique multi-level arenas (including Starlight Mushroom Glade), and minimal coin rewards", () => {
    expect(PLAYGROUND_MODES).toHaveLength(5);
    expect(PLAYGROUND_ARENAS).toHaveLength(12);
    expect(new Set(PLAYGROUND_ARENAS.map((a) => a.id)).size).toBe(12);
    expect(PLAYGROUND_ARENAS.some((a) => a.id === "starlight_glade")).toBe(true);
    expect(PLAYGROUND_ARENAS.every((a) => a.boundsHalf >= 55 && Boolean(a.defaultRenderer))).toBe(true);
    expect(PG_COIN_REWARDS).toEqual({ first: 3, podium: 2, complete: 1 });
    expect(PG_DAILY_REWARD_CAP).toBe(3);
  });

  it("formats nameplates strictly as [display name] · [class number] or · Staff", () => {
    expect(formatPlaygroundLabel("Chan Tai Man", 12, "student", "4A")).toBe("Chan Tai Man \u00b7 12");
    expect(formatPlaygroundLabel("Mr Tai", 0, "admin", "4A")).toBe("Mr Tai \u00b7 Staff");
    expect(formatPlaygroundLabel("Ms Lee", null, "teacher", "staff")).toBe("Ms Lee \u00b7 Staff");
    expect(formatPlaygroundLabel("Chan Tai Man", 12)).not.toContain("No.");
  });
});

describe("Class Playground D1, isolate tick sync & compliance", () => {
  beforeAll(async () => {
    await env.DB.prepare(
      `CREATE TABLE IF NOT EXISTS users (
        login_id TEXT PRIMARY KEY, password TEXT NOT NULL, display_name TEXT NOT NULL, full_name TEXT NOT NULL,
        class TEXT NOT NULL, class_number INTEGER NOT NULL, role TEXT NOT NULL, points INTEGER NOT NULL DEFAULT 0
      )`
    ).run();
    await ensurePlaygroundTables(env.DB);
  });

  beforeEach(async () => {
    resetRateLimitStateForTests();
    resetPlaygroundRuntimeForTests();
    await ensureHubTables(env.DB);
    await ensurePlaygroundTables(env.DB);
    await env.DB.prepare("DELETE FROM users").run();
    await env.DB.prepare(
      `INSERT INTO users (login_id, password, display_name, full_name, class, class_number, role, points) VALUES
       ('slsj23002', '20160512', 'Chan Tai Man', 'Chan Tai Man', '4A', 12, 'student', 100),
       ('slsj23004', '20160708', 'Chloe', 'Chloe Wong', '4A', 18, 'student', 50),
       ('slsj23006', '20160910', 'Leo', 'Leo Chan', '4A', 21, 'student', 40),
       ('slsj3a01', '20170101', 'Benny', 'Benny Lam', '3A', 5, 'student', 20),
       ('ts1', 'test4d', 'Tester One', 'Tester One', '4D', 1, 'student', 0),
       ('ts2', 'test4d2', 'Tester Two', 'Tester Two', '4D', 2, 'student', 0),
       ('teacher1', 'adminpass', 'Mr Tai', 'Michael Tai', '4A', 0, 'admin', 500)`
    ).run();
    for (const t of ["pg_parties", "pg_party_members", "pg_invites", "pg_daily_rewards", "pg_match_claims"]) {
      await env.DB.prepare(`DELETE FROM ${t}`).run();
    }
    const ghCheck = await env.DB.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name='greenhouse_seeds'").first();
    if (ghCheck) {
      await env.DB.prepare("DELETE FROM greenhouse_seeds").run();
      await env.DB.prepare("DELETE FROM greenhouse_drop_rolls").run();
    }
  });

  it("isolates 3A/4A classes and restricts hidden 4D strictly to ts1, ts2, and admin", async () => {
    expect(resolvePlaygroundClass({ login_id: "slsj23002", class: "4A", role: "student" }, "4D")).toBe("4A");
    expect(resolvePlaygroundClass({ login_id: "ts1", class: "4D", role: "student" }, "4A")).toBe("4D");
    expect(resolvePlaygroundClass({ login_id: "teacher1", class: "4A", role: "admin" }, "4D")).toBe("4D");

    const alice = await loginAs("slsj23002", "20160512");
    const benny3a = await loginAs("slsj3a01", "20170101");
    const ts1 = await loginAs("ts1", "test4d");
    const ts2 = await loginAs("ts2", "test4d2");
    const admin = await loginAs("teacher1", "adminpass");

    // 4A student cannot switch to 4D or 3A
    const aliceLobby = await (await get("/api/playground/lobby?class=4D", alice)).json();
    expect(aliceLobby.className).toBe("4A");
    expect(aliceLobby.availableClasses).toEqual(["4A"]);
    expect(aliceLobby.canSoloPreview).toBe(false);
    expect(aliceLobby.classmates.some((c) => c.loginId === "ts1")).toBe(false);

    // Admin sees 4D in availableClasses
    const adminLobby = await (await get("/api/playground/lobby?class=4D", admin)).json();
    expect(adminLobby.className).toBe("4D");
    expect(adminLobby.availableClasses).toContain("4D");
    expect(adminLobby.canSoloPreview).toBe(true);

    // ts1 creates a 4D party; 4A and 3A students get 403 trying to join or invite across classes
    const pRes = await post("/api/playground/party/create", ts1, { mode: "tag", arenaId: "cobblestone_square", maxPlayers: 4 });
    expect(pRes.status).toBe(201);
    const party4d = (await pRes.json()).party;
    expect(party4d.className).toBe("4D");

    const crossJoin = await post("/api/playground/party/join", benny3a, { code: party4d.code });
    expect(crossJoin.status).toBe(403);

    const crossInvite = await post("/api/playground/invite", ts1, { partyId: party4d.partyId, targetLoginId: "slsj23002" });
    expect(crossInvite.status).toBe(403);

    // ts2 in 4D can be invited and join
    const okInvite = await post("/api/playground/invite", ts1, { partyId: party4d.partyId, targetLoginId: "ts2" });
    expect(okInvite.status).toBe(201);
    const ts2Lobby = await (await get("/api/playground/lobby", ts2)).json();
    expect(ts2Lobby.invites).toHaveLength(1);
    const acc = await post("/api/playground/invite/respond", ts2, { inviteId: ts2Lobby.invites[0].id, action: "accept" });
    expect(acc.status).toBe(200);
    expect((await acc.json()).party.members).toHaveLength(2);
  });

  it("enforces >= 2 players for student matches, allows admin solo preview with 0 coins, and exempts ticks from rate limiting", async () => {
    const alice = await loginAs("slsj23002", "20160512");
    const chloe = await loginAs("slsj23004", "20160708");
    const admin = await loginAs("teacher1", "adminpass");

    // Student solo preview forbidden
    const badPrev = await post("/api/playground/start", alice, { soloPreview: true, mode: "tag", arenaId: "cobblestone_square" });
    expect(badPrev.status).toBe(403);

    // Admin solo preview succeeds with 0 coins & 0 seed drops
    const prevRes = await post("/api/playground/start", admin, { soloPreview: true, mode: "crown_keep", arenaId: "sunstone_oasis" });
    expect(prevRes.status).toBe(200);
    const prevPartyId = (await prevRes.json()).party.partyId;
    const prevFin = await post("/api/playground/finish", admin, { partyId: prevPartyId });
    expect(prevFin.status).toBe(200);
    expect(await prevFin.json()).toMatchObject({ isPreview: true, coinsAwarded: 0, seedDrop: null });

    // Create 4A party, try starting with 1 player -> 400
    const created = await (await post("/api/playground/party/create", alice, { mode: "tag", arenaId: "riverbank_pasture", maxPlayers: 6 })).json();
    const partyId = created.party.partyId;
    const soloStart = await post("/api/playground/start", alice, { partyId });
    expect(soloStart.status).toBe(400);

    // Join second player and start
    await post("/api/playground/party/join", chloe, { partyId });
    resetRateLimitStateForTests();
    const started = await post("/api/playground/start", alice, { partyId });
    expect(started.status).toBe(200);
    const startData = await started.json();
    expect(startData.match.status).toBe("playing");
    expect(startData.match.players).toHaveLength(2);

    // 15 rapid ticks from non-admin must all return 200 (rate-exempt)
    for (let i = 0; i < 15; i += 1) {
      const tRes = await post("/api/playground/tick", alice, {
        partyId,
        hasTransform: true,
        x: i * 0.2,
        y: 0,
        z: 0,
        yaw: 0,
        speed: 5
      });
      expect(tRes.status).toBe(200);
    }
  });

  it("simulates all 5 game modes authoritatively (Tag, Hide-and-Seek, Zombie Run, Freeze Tag, Crown Keep-Away)", async () => {
    const aliceUser = { login_id: "slsj23002", display_name: "Chan Tai Man", class_number: 12, role: "student", class: "4A", points: 100 };
    const chloeUser = { login_id: "slsj23004", display_name: "Chloe", class_number: 18, role: "student", class: "4A", points: 50 };
    const leoUser = { login_id: "slsj23006", display_name: "Leo", class_number: 21, role: "student", class: "4A", points: 40 };

    const makeMatch = async (mode, extraUser = false) => {
      resetRateLimitStateForTests();
      const aliceCookie = await loginAs("slsj23002", "20160512");
      const chloeCookie = await loginAs("slsj23004", "20160708");
      const created = await (await post("/api/playground/party/create", aliceCookie, { mode, arenaId: "cobblestone_square" })).json();
      const partyId = created.party.partyId;
      await post("/api/playground/party/join", chloeCookie, { partyId });
      if (extraUser) {
        const leoCookie = await loginAs("slsj23006", "20160910");
        await post("/api/playground/party/join", leoCookie, { partyId });
      }
      const started = await (await post("/api/playground/start", aliceCookie, { partyId })).json();
      return { partyId, started };
    };

    // 1. Tag: It transfers after 2s immunity when within 1.6m ON THE SAME FLOOR (and not across B1 vs 1F floors), across expanded >= 55m bounds
    {
      const { partyId, started } = await makeMatch("tag");
      const t0 = started.match.serverMs;
      const itP = started.match.players.find((p) => p.roleState === "it");
      const runnerP = started.match.players.find((p) => p.roleState !== "it");
      const itUser = itP.loginId === "slsj23002" ? aliceUser : chloeUser;
      const runUser = runnerP.loginId === "slsj23002" ? aliceUser : chloeUser;
      // Runner in B1 basement (-4.2m) at outer district x=52 cannot be tagged by It standing overhead on 1F (y=0)
      await tickPlaygroundMatch(env.DB, itUser, { partyId, hasTransform: true, x: 52, y: 0, z: 0 }, t0 + PG_TAG_IMMUNITY_MS + 50);
      const crossFloor = await tickPlaygroundMatch(env.DB, runUser, { partyId, hasTransform: true, x: 52.3, y: -4.2, z: 0 }, t0 + PG_TAG_IMMUNITY_MS + 100);
      expect(crossFloor.body.match.players.find((p) => p.loginId === runUser.login_id).x).toBeCloseTo(52.3, 1);
      expect(crossFloor.body.match.players.find((p) => p.roleState === "it").loginId).toBe(itP.loginId);
      // Once It descends to B1 (-4.2m), tag transfers cleanly!
      await tickPlaygroundMatch(env.DB, itUser, { partyId, hasTransform: true, x: 52, y: -4.2, z: 0 }, t0 + PG_TAG_IMMUNITY_MS + 150);
      const res = await tickPlaygroundMatch(env.DB, runUser, { partyId, hasTransform: true, x: 52.4, y: -4.2, z: 0 }, t0 + PG_TAG_IMMUNITY_MS + 200);
      const afterIt = res.body.match.players.find((p) => p.roleState === "it");
      expect(afterIt.loginId).toBe(runnerP.loginId);
    }

    // 2. Hide-and-Seek: 15s hide phase -> seek phase -> Lantern Pulse -> tag conversion
    {
      const { partyId, started } = await makeMatch("hide_seek");
      const t0 = started.match.serverMs;
      const seeker = started.match.players.find((p) => p.roleState === "seeker");
      const hider = started.match.players.find((p) => p.roleState === "hider");
      const seekerU = seeker.loginId === "slsj23002" ? aliceUser : chloeUser;
      const hiderU = hider.loginId === "slsj23002" ? aliceUser : chloeUser;

      const hideTick = await tickPlaygroundMatch(env.DB, hiderU, { partyId, hasTransform: true, x: 2, z: 0, crouching: true }, t0 + 5000);
      expect(hideTick.body.match.phase).toBe("hide");

      const pulseTick = await tickPlaygroundMatch(env.DB, seekerU, { partyId, hasTransform: true, x: 0, z: 0, action: "pulse" }, t0 + PG_HIDE_PHASE_MS + 200);
      expect(pulseTick.body.match.phase).toBe("seek");
      expect(pulseTick.body.match.pulses.length).toBeGreaterThanOrEqual(1);
      expect(pulseTick.body.match.players.find((p) => p.loginId === seeker.loginId).pulseCooldownMs).toBeGreaterThan(4000);

      const catchTick = await tickPlaygroundMatch(env.DB, seekerU, { partyId, hasTransform: true, x: 2.2, z: 0 }, t0 + PG_HIDE_PHASE_MS + 400);
      expect(catchTick.body.match.status).toBe("finished");
    }

    // 3. Zombie Run: survivor converts on touch & ends when all converted
    {
      const { partyId, started } = await makeMatch("zombie_run");
      const t0 = started.match.serverMs;
      const shadow = started.match.players.find((p) => p.roleState === "shadow");
      const surv = started.match.players.find((p) => p.roleState === "survivor");
      const shadowU = shadow.loginId === "slsj23002" ? aliceUser : chloeUser;
      const survU = surv.loginId === "slsj23002" ? aliceUser : chloeUser;

      await tickPlaygroundMatch(env.DB, survU, { partyId, hasTransform: true, x: 1, z: 0 }, t0 + 10_500);
      const hit = await tickPlaygroundMatch(env.DB, shadowU, { partyId, hasTransform: true, x: 1.2, z: 0 }, t0 + 10_700);
      expect(hit.body.match.status).toBe("finished");
      expect(hit.body.match.players.every((p) => p.roleState === "shadow")).toBe(true);
    }

    // 4. Freeze Tag: tagger freezes runner, teammate thaws in 1.2s
    {
      const { partyId, started } = await makeMatch("freeze_tag", true);
      const t0 = started.match.serverMs;
      const tagger = started.match.players.find((p) => p.roleState === "tagger");
      const runners = started.match.players.filter((p) => p.roleState === "runner");
      const mapU = { slsj23002: aliceUser, slsj23004: chloeUser, slsj23006: leoUser };

      await tickPlaygroundMatch(env.DB, mapU[runners[0].loginId], { partyId, hasTransform: true, x: 0, z: 0 }, t0 + 200);
      await tickPlaygroundMatch(env.DB, mapU[runners[1].loginId], { partyId, hasTransform: true, x: 10, z: 0 }, t0 + 250);
      const frz = await tickPlaygroundMatch(env.DB, mapU[tagger.loginId], { partyId, hasTransform: true, x: 0.4, z: 0 }, t0 + 350);
      expect(frz.body.match.players.find((p) => p.loginId === runners[0].loginId).frozen).toBe(true);

      // Move tagger away and bring second runner beside frozen runner for 1.3s
      await tickPlaygroundMatch(env.DB, mapU[tagger.loginId], { partyId, hasTransform: true, x: -12, z: 0 }, t0 + 500);
      await tickPlaygroundMatch(env.DB, mapU[runners[1].loginId], { partyId, hasTransform: true, x: 0.5, z: 0 }, t0 + 700);
      await tickPlaygroundMatch(env.DB, mapU[runners[1].loginId], { partyId, hasTransform: true, x: 0.5, z: 0 }, t0 + 1200);
      await tickPlaygroundMatch(env.DB, mapU[runners[1].loginId], { partyId, hasTransform: true, x: 0.5, z: 0 }, t0 + 1650);
      const thawed = await tickPlaygroundMatch(env.DB, mapU[runners[1].loginId], { partyId, hasTransform: true, x: 0.5, z: 0 }, t0 + 2100);
      expect(thawed.body.match.players.find((p) => p.loginId === runners[0].loginId).frozen).toBe(false);
    }

    // 5. Crown Keep-Away: pickup crown at center & knock loose on tag
    {
      const { partyId, started } = await makeMatch("crown_keep");
      const t0 = started.match.serverMs;
      const p1 = started.match.players[0];
      const p2 = started.match.players[1];
      const u1 = p1.loginId === "slsj23002" ? aliceUser : chloeUser;
      const u2 = p2.loginId === "slsj23002" ? aliceUser : chloeUser;

      await tickPlaygroundMatch(env.DB, u2, { partyId, hasTransform: true, x: 8, z: 0 }, t0 + 100);
      const grab = await tickPlaygroundMatch(env.DB, u1, { partyId, hasTransform: true, x: 0.2, z: 0 }, t0 + 200);
      expect(grab.body.match.crown.carrierId).toBe(p1.loginId);

      const knock = await tickPlaygroundMatch(env.DB, u2, { partyId, hasTransform: true, x: 0.4, z: 0 }, t0 + 1200);
      expect(knock.body.match.crown.carrierId).toBeNull();
    }
  });

  it("awards minimal coins (3/2/1), enforces idempotency and 3/day cap, and rolls Greenhouse seed drops", async () => {
    const aliceUser = { login_id: "slsj23002", display_name: "Chan Tai Man", class_number: 12, role: "student", class: "4A", points: 100 };
    const chloeUser = { login_id: "slsj23004", display_name: "Chloe", class_number: 18, role: "student", class: "4A", points: 50 };

    const playAndFinish = async (idx) => {
      resetRateLimitStateForTests();
      const aliceCookie = await loginAs("slsj23002", "20160512");
      const chloeCookie = await loginAs("slsj23004", "20160708");
      const created = await (await post("/api/playground/party/create", aliceCookie, { mode: "tag", arenaId: "cobblestone_square" })).json();
      const partyId = created.party.partyId;
      await post("/api/playground/party/join", chloeCookie, { partyId });
      const started = await (await post("/api/playground/start", aliceCookie, { partyId })).json();
      const t0 = started.match.serverMs;
      await tickPlaygroundMatch(env.DB, aliceUser, { partyId, hasTransform: true, x: -5, z: 0 }, t0 + 61_000);
      // Force deterministic seed roll hit on match 0, miss on others
      const fin1 = await finishPlaygroundMatch(env.DB, aliceUser, { partyId }, { nowMs: t0 + 61_100, rng: () => (idx === 0 ? 0.05 : 0.99) });
      const fin2 = await finishPlaygroundMatch(env.DB, chloeUser, { partyId }, { nowMs: t0 + 61_150, rng: () => 0.99 });
      return { partyId, fin1, fin2 };
    };

    const m0 = await playAndFinish(0);
    expect(m0.fin1.body.coinsAwarded + m0.fin2.body.coinsAwarded).toBe(5); // 1st (3) + 2nd (2)
    expect(m0.fin1.body.seedDrop || m0.fin2.body.seedDrop).toBeTruthy();

    // Idempotent duplicate claim grants 0 extra coins
    const dup = await finishPlaygroundMatch(env.DB, aliceUser, { partyId: m0.partyId }, { nowMs: Date.now() + 70_000 });
    expect(dup.body.alreadyClaimed).toBe(true);

    const seedRow = await env.DB.prepare("SELECT * FROM greenhouse_seeds WHERE LOWER(login_id) = 'slsj23002'").first();
    expect(seedRow).toBeTruthy();

    // Matches 1 & 2 succeed; Match 3 hits daily cap of 3
    await playAndFinish(1);
    await playAndFinish(2);
    const m3 = await playAndFinish(3);
    expect(m3.fin1.body.dailyCapReached).toBe(true);
    expect(m3.fin1.body.coinsAwarded).toBe(0);
  });

  it("auto-migrates legacy party_code D1 tables without 500 error and returns self identity on lobby-ping", async () => {
    for (const t of ["pg_invites", "pg_party_members", "pg_parties"]) {
      await env.DB.prepare(`DROP TABLE IF EXISTS ${t}`).run();
    }
    await env.DB.prepare("CREATE TABLE pg_parties (party_code TEXT PRIMARY KEY, class_name TEXT NOT NULL, host_login_id TEXT NOT NULL, mode_key TEXT NOT NULL, arena_key TEXT NOT NULL, status TEXT NOT NULL, created_ms INTEGER NOT NULL)").run();
    await env.DB.prepare("CREATE TABLE pg_party_members (party_code TEXT NOT NULL, login_id TEXT NOT NULL, display_name TEXT NOT NULL, is_ready INTEGER NOT NULL DEFAULT 1, PRIMARY KEY (party_code, login_id))").run();
    await env.DB.prepare("CREATE TABLE pg_invites (id INTEGER PRIMARY KEY AUTOINCREMENT, party_code TEXT NOT NULL, class_name TEXT NOT NULL, from_login_id TEXT NOT NULL, from_name TEXT NOT NULL, to_login_id TEXT NOT NULL, status TEXT NOT NULL, created_ms INTEGER NOT NULL)").run();
    resetPlaygroundRuntimeForTests();

    const admin = await loginAs("teacher1", "adminpass");
    const lobbyRes = await get("/api/playground/lobby", admin);
    expect(lobbyRes.status).toBe(200);
    const lobbyJson = await lobbyRes.json();
    expect(lobbyJson.ok).toBe(true);
    expect(lobbyJson.self.label).toBe("Mr Tai \u00b7 Staff");

    const pingRes = await post("/api/playground/lobby-ping", admin, { x: 1.5, y: 0, z: 4, yaw: 0.5, speed: 3 });
    expect(pingRes.status).toBe(200);
    const pingJson = await pingRes.json();
    expect(pingJson.self).toEqual({ loginId: "teacher1", label: "Mr Tai \u00b7 Staff" });
  });

  it("contains zero inline vector tags, zero Unicode emojis, and zero forbidden external game references across all Playground files", async () => {
    const cookie = await loginAs("slsj23002", "20160512");
    const paths = [
      "/playground.html",
      "/playground/playground.css",
      "/playground/pg-modes.js",
      "/playground/pg-audio.js",
      "/playground/pg-net.js",
      "/playground/pg-render-styles.js",
      "/playground/pg-interiors3d.js",
      "/playground/pg-world-assets.js",
      "/playground/pg-arenas-world-a.js",
      "/playground/pg-arenas-world-b.js",
      "/playground/pg-arenas3d.js",
      "/playground/pg-lobby3d.js",
      "/playground/pg-main.js"
    ];
    const forbidden = new RegExp(["os", "rs"].join("") + "|" + ["rune", "scape"].join(""), "i");
    const svgRe = new RegExp("<" + "svg", "i");
    const emojiRe = /\p{Extended_Pictographic}/u;

    for (const p of paths) {
      const res = await get(p, cookie);
      expect(res.status).toBe(200);
      const text = await res.text();
      expect(svgRe.test(text)).toBe(false);
      expect(emojiRe.test(text)).toBe(false);
      expect(forbidden.test(text)).toBe(false);
    }
  });
});
