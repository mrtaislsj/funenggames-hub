import { env, exports } from "cloudflare:workers";
import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import { containsUnicodeEmoji } from "../public/padlet/padlet-profanity.js";
import { ensureMpTables, resetMpTablesCache, settleMpRoomRewards } from "../lib/mp.js";
import { MP_PRESET_CATALOG } from "../public/mp/mp-reports.js";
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

async function apiGet(path, cookie) {
  return exports.default.fetch(
    new Request(`${ORIGIN}${path}`, {
      method: "GET",
      headers: cookie ? { Cookie: cookie } : {}
    })
  );
}

async function apiSend(method, path, cookie, body) {
  return exports.default.fetch(
    new Request(`${ORIGIN}${path}`, {
      method,
      headers: {
        "Content-Type": "application/json",
        Origin: ORIGIN,
        ...(cookie ? { Cookie: cookie } : {})
      },
      body: JSON.stringify(body)
    })
  );
}

async function createSampleDeck(teacherCookie, title = "Mode B Test Deck") {
  const res = await apiSend("POST", "/api/live/sets", teacherCookie, {
    title,
    grade_tag: "P4",
    items: [
      {
        type: "quiz",
        prompt: "Choose the correct past tense verb:",
        options: ["go", "went", "gone", "going"],
        correct_indices: [1]
      },
      {
        type: "true_false",
        prompt: "We use 'an' before a vowel sound.",
        correct_index: 0
      },
      {
        type: "type_answer",
        prompt: "Plural of 'child':",
        acceptable_answers: ["children"]
      },
      {
        type: "puzzle",
        prompt: "Order the sentence:",
        items: ["Yesterday", "we", "visited", "the museum."]
      },
      {
        type: "slider",
        prompt: "Minutes in 2 hours?",
        min: 0,
        max: 200,
        step: 5,
        target_value: 120,
        margin: 5
      }
    ]
  });
  expect(res.status).toBe(200);
  const data = await res.json();
  return data.set;
}

describe("Mode B: Self-Paced Multiplayer Game Room", () => {
  beforeAll(async () => {
    await env.DB.prepare(
      `CREATE TABLE IF NOT EXISTS users (
        login_id TEXT PRIMARY KEY, password TEXT NOT NULL, display_name TEXT NOT NULL, full_name TEXT NOT NULL,
        class TEXT NOT NULL, class_number INTEGER NOT NULL, role TEXT NOT NULL, points INTEGER NOT NULL DEFAULT 0
      )`
    ).run();
    await ensureMpTables(env.DB);
  });

  beforeEach(async () => {
    resetRateLimitStateForTests();
    await ensureMpTables(env.DB);
    for (const tbl of [
      "score_logs",
      "login_attempts",
      "game_settings",
      "class_warfare",
      "class_warfare_logs",
      "class_warfare_contributors",
      "class_warfare_seasons",
      "live_question_sets",
      "live_rooms",
      "live_players",
      "live_answers",
      "live_votes",
      "mp_open_configs",
      "mp_rooms",
      "mp_players",
      "mp_answers",
      "mp_rooms_legacy",
      "mp_players_legacy"
    ]) {
      try {
        await env.DB.prepare(`DELETE FROM ${tbl}`).run();
      } catch {
        // Ignore if not yet initialized
      }
    }
    await env.DB.prepare("DELETE FROM users").run();
    await env.DB.prepare(
      `INSERT INTO users (login_id, password, display_name, full_name, class, class_number, role, points) VALUES
       ('teacher1', 'adminpass', 'Mr Tai', 'Michael Tai', '4A', 0, 'admin', 500),
       ('s4a_1', '20160101', 'Alice', 'Alice Chan', '4A', 12, 'student', 100),
       ('s4a_2', '20160102', 'Ben', 'Ben Wong', '4A', 15, 'student', 50),
       ('s4a_3', '20160103', 'Derek', 'Derek Ho', '4A', 16, 'student', 100),
       ('s4a_4', '20160104', 'Emma', 'Emma Lau', '4A', 17, 'student', 100),
       ('s4a_5', '20160105', 'Felix', 'Felix Ng', '4A', 18, 'student', 100),
       ('s4a_6', '20160106', 'Grace', 'Grace Tam', '4A', 19, 'student', 100),
       ('s4b_1', '20160201', 'Chloe', 'Chloe Lam', '4B', 8, 'student', 100),
       ('ts1', '20169901', 'Test One', 'Test One', '4D', 1, 'student', 100),
       ('ts2', '20169902', 'Test Two', 'Test Two', '4D', 2, 'student', 100)`
    ).run();
  });

  it("serves /mp.html and all /mp/* assets with strictly ZERO Unicode emojis and ZERO <svg> tags", async () => {
    expect(MP_PRESET_CATALOG.length).toBe(5);
    expect(containsUnicodeEmoji(JSON.stringify(MP_PRESET_CATALOG))).toBe(false);

    const teacher = await loginAs("teacher1", "adminpass");
    const assetPaths = [
      "/mp/mp.css",
      "/mp/mp-pixel-art.js",
      "/mp/mp-sprites.js",
      "/mp/mp-audio.js",
      "/mp/mp-canvas.js",
      "/mp/mp-deck-adapter.js",
      "/mp/mp-wrapper.js",
      "/mp/mp-arenas.js",
      "/mp/arenas/arena-boss-raid.js",
      "/mp/arenas/arena-grand-prix.js",
      "/mp/arenas/arena-gold-rush.js",
      "/mp/arenas/arena-territory.js",
      "/mp/arenas/arena-pet-arena.js",
      "/mp/mp-lobby.js",
      "/mp/mp-reports.js",
      "/live/live-builder.js",
      "/live/live-watchdog.js"
    ];

    for (const p of assetPaths) {
      const res = await exports.default.fetch(new Request(`${ORIGIN}${p}`));
      expect(res.status, `Expected 200 for ${p}`).toBe(200);
      const src = await res.text();
      expect(src.length).toBeGreaterThan(100);
      expect(containsUnicodeEmoji(src), `Emoji found in ${p}`).toBe(false);
      expect(/<\s*svg\b/i.test(src), `<svg> found in ${p}`).toBe(false);
    }

    const htmlRes = await apiGet("/mp.html", teacher);
    expect(htmlRes.status).toBe(200);
    const htmlSrc = await htmlRes.text();
    expect(containsUnicodeEmoji(htmlSrc), "Emoji found in /mp.html").toBe(false);
    expect(/<\s*svg\b/i.test(htmlSrc), "<svg> found in /mp.html").toBe(false);
  });

  it("safely archives legacy room_code mp_rooms/mp_players tables before booting Mode B schema", async () => {
    await env.DB.batch([
      env.DB.prepare("DROP TABLE IF EXISTS mp_rooms"),
      env.DB.prepare("DROP TABLE IF EXISTS mp_players"),
      env.DB.prepare("DROP TABLE IF EXISTS mp_rooms_legacy"),
      env.DB.prepare("DROP TABLE IF EXISTS mp_players_legacy"),
      env.DB.prepare("CREATE TABLE mp_rooms (room_code TEXT PRIMARY KEY, game TEXT NOT NULL, host_id TEXT NOT NULL, status TEXT NOT NULL, question_index INTEGER NOT NULL, updated_at INTEGER NOT NULL)"),
      env.DB.prepare("CREATE TABLE mp_players (room_code TEXT NOT NULL, player_id TEXT NOT NULL, player_name TEXT NOT NULL, updated_at INTEGER NOT NULL, PRIMARY KEY (room_code, player_id))"),
      env.DB.prepare("INSERT INTO mp_rooms (room_code, game, host_id, status, question_index, updated_at) VALUES ('ABCD', 'cross-exam-chronicles', 'teacher1', 'lobby', 0, 1000)")
    ]);

    resetMpTablesCache();
    await ensureMpTables(env.DB);
    const legacyRow = await env.DB.prepare("SELECT room_code FROM mp_rooms_legacy WHERE room_code = 'ABCD'").first();
    expect(legacyRow?.room_code).toBe("ABCD");

    const info = await env.DB.prepare("PRAGMA table_info(mp_rooms)").all();
    const cols = new Set((info.results || []).map((c) => c.name));
    expect(cols.has("pin")).toBe(true);
    expect(cols.has("config_id")).toBe(true);
  });

  it("enforces teacher gatekeeper, allow_student_create, max_players up to 50, and strict 4D isolation", async () => {
    const teacher = await loginAs("teacher1", "adminpass");
    const s4a = await loginAs("s4a_1", "20160101");
    const ts1 = await loginAs("ts1", "20169901");

    const deck = await createSampleDeck(teacher);

    // Students blocked from publishing configs or reading reports
    const stuPub = await apiSend("POST", "/api/mp/config", s4a, { set_id: deck.id, track: "arena", game_id: "mp_boss_raid" });
    expect(stuPub.status).toBe(403);
    const stuRep = await apiGet("/api/mp/reports", s4a);
    expect(stuRep.status).toBe(403);

    // Teacher cannot publish a deck with 0 scored items (slide-only deck)
    const slideRes = await apiSend("POST", "/api/live/sets", teacher, {
      title: "Slides Only",
      items: [{ type: "slide", title: "Hi", body_text: "Note" }]
    });
    const slideDeck = (await slideRes.json()).set;
    const badCfg = await apiSend("POST", "/api/mp/config", teacher, {
      set_id: slideDeck.id,
      track: "arena",
      game_id: "mp_boss_raid"
    });
    expect(badCfg.status).toBe(400);

    // Verify GET /api/mp/config always returns local hub_games & 5 arena_games (even if games are locked in solo)
    await env.DB.prepare("INSERT OR REPLACE INTO game_settings (game, pinned, locked) VALUES ('4au5', 0, 1)").run();
    const cfgListRes = await (await apiGet("/api/mp/config", teacher)).json();
    expect(cfgListRes.ok).toBe(true);
    expect(cfgListRes.arena_games.length).toBe(5);
    expect(cfgListRes.hub_games.length).toBeGreaterThan(10);
    expect(cfgListRes.hub_games.some((g) => g.id === "4au5" && g.locked === true)).toBe(true);

    // Teacher opens 4D-only config with allow_student_create = 0 and max_players = 50
    const cfg4dRes = await apiSend("POST", "/api/mp/config", teacher, {
      set_id: deck.id,
      track: "arena",
      game_id: "mp_boss_raid",
      class_filter: "4D",
      win_mode: "target",
      win_value: 15,
      max_players: 50,
      allow_student_create: 0,
      is_open: 1
    });
    expect(cfg4dRes.status).toBe(200);
    const cfg4d = (await cfg4dRes.json()).config;
    expect(cfg4d.max_players).toBe(50);
    expect(cfg4d.allow_student_create).toBe(false);

    // 4A student cannot see 4D config
    const lobby4a = await (await apiGet("/api/mp/rooms", s4a)).json();
    expect(lobby4a.configs.length).toBe(0);

    // 4D student sees 4D config, but cannot create room while allow_student_create = 0
    const lobby4d = await (await apiGet("/api/mp/rooms", ts1)).json();
    expect(lobby4d.configs.length).toBe(1);
    const deniedCreate = await apiSend("POST", "/api/mp/room/create", ts1, { config_id: cfg4d.id });
    expect(deniedCreate.status).toBe(403);

    // Enable allow_student_create = 1 -> 4D student can create room, 4A still blocked
    await apiSend("POST", "/api/mp/config", teacher, { id: cfg4d.id, allow_student_create: 1 });
    const deniedCrossClass = await apiSend("POST", "/api/mp/room/create", s4a, { config_id: cfg4d.id });
    expect(deniedCrossClass.status).toBe(403);

    const okCreate = await apiSend("POST", "/api/mp/room/create", ts1, {
      config_id: cfg4d.id,
      // Attempted client spoof must be ignored in favor of teacher config
      game_id: "mp_gold_rush",
      max_players: 2
    });
    expect(okCreate.status).toBe(200);
    const created = await okCreate.json();
    expect(created.pin).toMatch(/^[A-Z0-9]{6}$/);
    expect(created.room.game_id).toBe("mp_boss_raid");
    expect(created.room.max_players).toBe(50);

    // 4A student cannot join 4D room
    const join4dDenied = await apiGet(`/api/mp/join?pin=${created.pin}`, s4a);
    expect(join4dDenied.status).toBe(403);

    // Closing config immediately locks active rooms
    await apiSend("POST", "/api/mp/config", teacher, { id: cfg4d.id, is_open: 0 });
    const stateAfterClose = await (await apiGet(`/api/mp/state?pin=${created.pin}`, ts1)).json();
    expect(stateAfterClose.room.status).toBe("closed");
  });

  it("runs Question-First gameplay (anti-spam <1.2s, Study Card, action token), 5 arenas, Track 1, payouts & reports", async () => {
    const teacher = await loginAs("teacher1", "adminpass");
    const alice = await loginAs("s4a_1", "20160101");
    const ben = await loginAs("s4a_2", "20160102");
    const deck = await createSampleDeck(teacher, "Unit 5 Grammar");

    // Test Boss Raid match with Target Sprint = 2
    const cfgRes = await apiSend("POST", "/api/mp/config", teacher, {
      set_id: deck.id,
      track: "arena",
      game_id: "mp_boss_raid",
      class_filter: "4A",
      win_mode: "target",
      win_value: 5,
      max_players: 30,
      allow_student_create: 1,
      is_open: 1
    });
    const cfg = (await cfgRes.json()).config;

    // Hub /api/live/active beacon sees open Mode B game
    const activeBeacon = await (await apiGet("/api/live/active?class=4A", alice)).json();
    expect(activeBeacon.mp_open.open).toBe(true);
    expect(activeBeacon.mp_open.count).toBe(1);

    const createRes = await apiSend("POST", "/api/mp/room/create", alice, { config_id: cfg.id });
    expect(createRes.status).toBe(200);
    const pin = (await createRes.json()).pin;

    // Cannot start with only 1 player
    const soloStart = await apiSend("POST", "/api/mp/room/start", alice, { pin });
    expect(soloStart.status).toBe(400);

    // Ben joins -> receives sanitized deck without answer keys
    const benJoin = await (await apiGet(`/api/mp/join?pin=${pin}`, ben)).json();
    expect(benJoin.ok).toBe(true);
    expect(benJoin.deck.items.length).toBe(5);
    expect(benJoin.deck.items[0].correct_indices).toBeUndefined();

    // Host starts match
    const startRes = await apiSend("POST", "/api/mp/room/start", alice, { pin, attempt: 2 });
    expect(startRes.status).toBe(200);

    // Anti-spam check (<1200ms) using Ben (keeps Alice under 6-burst limit)
    const fastHttp = await apiSend("POST", "/api/mp/progress", ben, {
      pin,
      phase: "answer",
      item_index: 0,
      response_ms: 500,
      answer: { selected: [1] }
    });
    const fastBody = await fastHttp.json();
    expect(fastHttp.status, JSON.stringify(fastBody)).toBe(200);
    const fastRes = fastBody;
    expect(fastRes.anti_spam).toBe(true);
    expect(fastRes.action_token).toBeUndefined();

    // Wrong answer -> returns correct_display for 3.0s Study Card and NO action token
    const wrongHttp = await apiSend("POST", "/api/mp/progress", ben, {
      pin,
      phase: "answer",
      item_index: 0,
      response_ms: 2100,
      answer: { selected: [0] }
    });
    const wrongRes = await wrongHttp.json();
    expect(wrongHttp.status, JSON.stringify(wrongRes)).toBe(200);
    expect(wrongRes.is_correct).toBe(false);
    expect(wrongRes.correct_display).toContain("went");
    expect(wrongRes.action_token).toBeNull();

    // Cannot redeem Phase 2 action without a valid token
    const forgedAct = await apiSend("POST", "/api/mp/progress", ben, {
      pin,
      phase: "action",
      action_token: "fake_token",
      timing_quality: 0.9
    });
    expect(forgedAct.status).toBe(403);

    // Alice answers Q0 correctly and redeems Phase 2 Boss Raid strike
    const ans1Http = await apiSend("POST", "/api/mp/progress", alice, {
      pin,
      phase: "answer",
      item_index: 0,
      response_ms: 2400,
      answer: { selected: [1] }
    });
    expect(ans1Http.status).toBe(200);
    const ans1 = await ans1Http.json();
    expect(ans1.is_correct).toBe(true);
    expect(ans1.action_token).toBeTruthy();

    const act1Http = await apiSend("POST", "/api/mp/progress", alice, {
      pin,
      phase: "action",
      action_token: ans1.action_token,
      timing_quality: 0.95,
      weapon_id: "ags"
    });
    expect(act1Http.status).toBe(200);
    const act1 = await act1Http.json();
    expect(act1.ok).toBe(true);
    expect(act1.action_result.is_crit).toBe(true);

    // Re-using same action token is rejected
    const replayAct = await apiSend("POST", "/api/mp/progress", ben, {
      pin,
      phase: "action",
      action_token: ans1.action_token
    });
    expect(replayAct.status).toBe(403);

    // Alice answers remaining 4 items (true_false, type_answer, puzzle, slider) -> Target Sprint (5) settles match!
    resetRateLimitStateForTests();
    const remainingAnswers = [
      { item_index: 1, answer: { index: 0 } },
      { item_index: 2, answer: { text: "children" } },
      { item_index: 3, answer: { order: ["Yesterday", "we", "visited", "the museum."] } },
      { item_index: 4, answer: { value: 120 } }
    ];
    let finalAns = null;
    for (const q of remainingAnswers) {
      const rHttp = await apiSend("POST", "/api/mp/progress", alice, {
        pin,
        phase: "answer",
        item_index: q.item_index,
        response_ms: 2000,
        answer: q.answer
      });
      expect(rHttp.status).toBe(200);
      finalAns = await rHttp.json();
      expect(finalAns.is_correct).toBe(true);
    }
    expect(finalAns.finished).toBe(true);
    expect(finalAns.state.room.status).toBe("finished");

    // Verify idempotent Coins + DEFEND! Bonds payout (Alice 1st, Ben active participation)
    const aliceRow = await env.DB.prepare("SELECT points FROM users WHERE login_id = 's4a_1'").first();
    const benRow = await env.DB.prepare("SELECT points FROM users WHERE login_id = 's4a_2'").first();
    expect(aliceRow.points).toBeGreaterThan(140); // 100 + perf + 30 podium + 10 participation
    expect(benRow.points).toBeGreaterThan(50);

    // Repeat settlement call does not double-pay
    const ptsBefore = aliceRow.points;
    const secondSettle = await settleMpRoomRewards(env.DB, pin);
    expect(secondSettle.newlyPaid).toBe(false);
    const aliceAfter = await env.DB.prepare("SELECT points FROM users WHERE login_id = 's4a_1'").first();
    expect(aliceAfter.points).toBe(ptsBefore);

    // Teacher Reports + Review Deck (<70% missed items -> Item 0 had 1/2 = 50%)
    const repRes = await (await apiGet("/api/mp/reports?class=4A", teacher)).json();
    expect(repRes.ok).toBe(true);
    expect(repRes.overview.total_rooms).toBe(1);
    expect(repRes.overview.participating_students).toBe(2);
    expect(repRes.items[0].item_index).toBe(0);
    expect(repRes.items[0].accuracy_pct).toBe(50);
    expect(repRes.items[0].below_70).toBe(true);
    expect(repRes.students.find((s) => s.login_id === "s4a_2").mastery_tier).toBe("needs_support");

    const revRes = await (await apiSend("POST", "/api/mp/reports/review-deck", teacher, { class_filter: "4A" })).json();
    expect(revRes.ok).toBe(true);
    expect(revRes.item_count).toBe(1);
  });

  it("supports all remaining Track 2 arenas (Grand Prix, Gold Rush, Territory, Pet Arena), Track 1 wrapper & Mode A preemption", async () => {
    const teacher = await loginAs("teacher1", "adminpass");
    const cookies4a = await Promise.all([
      loginAs("s4a_3", "20160103"),
      loginAs("s4a_4", "20160104"),
      loginAs("s4a_5", "20160105"),
      loginAs("s4a_6", "20160106"),
      loginAs("s4a_2", "20160102")
    ]);
    const alice = await loginAs("s4a_1", "20160101");
    const chloe = await loginAs("s4b_1", "20160201");
    const deck = await createSampleDeck(teacher);

    const gamesToTest = [
      { track: "arena", game_id: "mp_grand_prix", action: { pads_hit: 2, nitro_used: true, clean_run: true } },
      { track: "arena", game_id: "mp_gold_rush", action: { chest_index: 1 } },
      { track: "arena", game_id: "mp_territory", action: { tile_id: 12, action_type: "capture" } },
      { track: "arena", game_id: "mp_pet_arena", action: { move_id: "elemental_ult" } },
      { track: "hub_game", game_id: "4au5", action: { bonus_points: 90 } }
    ];

    for (let idx = 0; idx < gamesToTest.length; idx += 1) {
      const g = gamesToTest[idx];
      const hostCookie = cookies4a[idx];
      const peerCookie = cookies4a[(idx + 1) % cookies4a.length];

      const cfg = (await (await apiSend("POST", "/api/mp/config", teacher, {
        set_id: deck.id,
        track: g.track,
        game_id: g.game_id,
        class_filter: "4A",
        win_mode: "timed",
        win_value: 300,
        max_players: 50,
        allow_student_create: 1
      })).json()).config;

      const pin = (await (await apiSend("POST", "/api/mp/room/create", hostCookie, { config_id: cfg.id })).json()).pin;
      await apiGet(`/api/mp/join?pin=${pin}`, peerCookie);
      await apiSend("POST", "/api/mp/room/start", hostCookie, { pin });

      const ans = (await (await apiSend("POST", "/api/mp/progress", hostCookie, {
        pin,
        phase: "answer",
        item_index: 0,
        response_ms: 1900,
        answer: { selected: [1] }
      })).json());
      const act = (await (await apiSend("POST", "/api/mp/progress", hostCookie, {
        pin,
        phase: "action",
        action_token: ans.action_token,
        ...g.action
      })).json());
      expect(act.ok, `Action failed for ${g.game_id}: ${act.error || ""}`).toBe(true);
      expect(act.state.room.state_version).toBeGreaterThanOrEqual(4);
    }

    // Also open a 4B room to verify Mode A targeting 4A only locks 4A Mode B rooms
    const cfg4b = (await (await apiSend("POST", "/api/mp/config", teacher, {
      set_id: deck.id,
      track: "arena",
      game_id: "mp_boss_raid",
      class_filter: "4B",
      allow_student_create: 1
    })).json()).config;
    const pin4b = (await (await apiSend("POST", "/api/mp/room/create", chloe, { config_id: cfg4b.id })).json()).pin;

    // Launch Mode A LIVE for 4A -> locks 4A Mode B rooms, spares 4B
    const liveRes = await apiSend("POST", "/api/live/create", teacher, {
      set_id: deck.id,
      class_filter: "4A"
    });
    expect(liveRes.status).toBe(200);

    const open4aRooms = await env.DB.prepare("SELECT COUNT(*) AS cnt FROM mp_rooms WHERE class_name = '4A' AND status IN ('lobby', 'playing')").first();
    expect(open4aRooms.cnt).toBe(0);

    const state4b = (await (await apiGet(`/api/mp/state?pin=${pin4b}`, chloe)).json());
    expect(state4b.room.status).toBe("lobby");

    // Active Mode A redirects 4A student navigating to /mp.html
    const mpRedirect = await exports.default.fetch(
      new Request(`${ORIGIN}/mp.html`, {
        method: "GET",
        redirect: "manual",
        headers: { Cookie: alice, Accept: "text/html" }
      })
    );
    expect(mpRedirect.status).toBe(302);
    expect(mpRedirect.headers.get("Location")).toContain("/live.html?pin=");

    // Verify Track 1 framing header using unaffected 4B student: SAMEORIGIN only when ?mp_pin= is present
    const normalGame = await apiGet("/4au5/", chloe);
    expect(normalGame.headers.get("X-Frame-Options")).toBe("DENY");
    const framedGame = await apiGet("/4au5/?mp_pin=ABC123", chloe);
    expect(framedGame.headers.get("X-Frame-Options")).toBe("SAMEORIGIN");
  });
});
