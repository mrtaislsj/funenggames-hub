import { env, exports } from "cloudflare:workers";
import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import { resetRateLimitStateForTests } from "../lib/rate-limit.js";
import {
  containsUnicodeEmoji,
  PENALTY_ERROR_MESSAGE
} from "../public/padlet/padlet-profanity.js";
import {
  LIVE_ITEM_TYPES,
  LIVE_THEMES,
  controlLiveRoom,
  submitLiveAnswer
} from "../lib/live.js";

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

describe("LIVE Whole-Class Quiz & Presentation System (Mode A)", () => {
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
    for (const t of [
      "score_logs",
      "login_attempts",
      "user_profiles",
      "class_warfare",
      "class_warfare_logs",
      "class_warfare_contributors",
      "class_warfare_seasons",
      "live_question_sets",
      "live_rooms",
      "live_players",
      "live_answers",
      "live_votes"
    ]) {
      try {
        await env.DB.prepare(`DELETE FROM ${t}`).run();
      } catch {
        // Table not created yet
      }
    }
    await env.DB.prepare("DELETE FROM users").run();
    await env.DB.prepare(
      `INSERT INTO users (login_id, password, display_name, full_name, class, class_number, role, points) VALUES
       ('teacher1', 'adminpass', 'Mr Tai', 'Michael Tai', '4A', 0, 'admin', 500),
       ('s4a_1', '20160101', 'Alice', 'Alice Chan', '4A', 12, 'student', 100),
       ('s4a_2', '20160102', 'Ben', 'Ben Wong', '4A', 15, 'student', 35),
       ('s4b_1', '20160201', 'Chloe', 'Chloe Lam', '4B', 8, 'student', 100),
       ('s4a_3', '20160103', 'Derek', 'Derek Ho', '4A', 20, 'student', 100),
       ('s4a_4', '20160104', 'Emma', 'Emma Lau', '4A', 22, 'student', 100),
       ('s3a_1', '20170301', 'Frank', 'Frank Lee', '3A', 5, 'student', 120)`
    ).run();
  });

  it("serves public/live/* and /live.html with strictly ZERO Unicode emojis and ZERO <svg> tags", async () => {
    const teacher = await loginAs("teacher1", "adminpass");
    const publicPaths = [
      "/live/live.css",
      "/live/live-canvas.js",
      "/live/live-builder.js",
      "/live/live-host.js",
      "/live/live-player.js",
      "/live/live-watchdog.js"
    ];

    for (const p of publicPaths) {
      const res = await exports.default.fetch(new Request(`${ORIGIN}${p}`));
      expect(res.status, `Expected 200 for ${p}`).toBe(200);
      const src = await res.text();
      expect(src.length).toBeGreaterThan(100);
      expect(containsUnicodeEmoji(src), `Emoji found in ${p}`).toBe(false);
      expect(/<\s*svg\b/i.test(src), `<svg> found in ${p}`).toBe(false);
    }

    const htmlRes = await apiGet("/live.html", teacher);
    expect(htmlRes.status).toBe(200);
    const htmlSrc = await htmlRes.text();
    expect(containsUnicodeEmoji(htmlSrc), "Emoji found in /live.html").toBe(false);
    expect(/<\s*svg\b/i.test(htmlSrc), "<svg> found in /live.html").toBe(false);
  });

  it("supports multi-class targeting (4A,4B), isolates untargeted classes (3A), switches all 8 themes, and unlocks on End", async () => {
    expect(LIVE_THEMES).toEqual([
      "stadium",
      "synthwave",
      "castle",
      "arcade",
      "safari",
      "space",
      "gameshow",
      "classroom"
    ]);
    expect(LIVE_ITEM_TYPES.length).toBe(13);

    const teacher = await loginAs("teacher1", "adminpass");
    const alice4A = await loginAs("s4a_1", "20160101");
    const chloe4B = await loginAs("s4b_1", "20160201");
    const frank3A = await loginAs("s3a_1", "20170301");

    const setRes = await (
      await apiSend("POST", "/api/live/sets", teacher, {
        title: "P4 Grammar Multi-Class Test",
        grade_tag: "P4",
        items: [
          {
            type: "quiz",
            prompt: "Choose the past tense of 'buy':",
            options: ["buyed", "bought", "brought", "buying"],
            correct_indices: [1]
          }
        ]
      })
    ).json();
    expect(setRes.ok).toBe(true);

    const createRes = await (
      await apiSend("POST", "/api/live/create", teacher, {
        set_id: setRes.set.id,
        class_filter: "4A,4B",
        theme_id: "synthwave",
        mirror_on_ipad: 0
      })
    ).json();
    expect(createRes.ok).toBe(true);
    expect(createRes.class_filter).toBe("4A,4B");
    expect(createRes.theme_id).toBe("synthwave");
    const pin = createRes.pin;

    // 4A and 4B see active session; 3A is completely unaffected
    const active4A = await (await apiGet("/api/live/active?class=4A", alice4A)).json();
    const active4B = await (await apiGet("/api/live/active?class=4B", chloe4B)).json();
    const active3A = await (await apiGet("/api/live/active?class=3A", frank3A)).json();
    expect(active4A.active).toBe(true);
    expect(active4A.room.pin).toBe(pin);
    expect(active4B.active).toBe(true);
    expect(active3A.active).toBe(false);

    // 3A cannot join a 4A,4B room even with the PIN
    const blockedJoin = await apiSend("POST", "/api/live/join", frank3A, { pin });
    expect(blockedJoin.status).toBe(403);

    // 4A joins and sees mid-session theme changes & mirror_on_ipad = 0 hiding question prompt
    const okJoin = await (await apiSend("POST", "/api/live/join", alice4A, { pin })).json();
    expect(okJoin.ok).toBe(true);

    for (const thm of LIVE_THEMES) {
      const tRes = await (
        await apiSend("POST", "/api/live/control", teacher, { pin, action: "set_theme", theme_id: thm })
      ).json();
      expect(tRes.ok).toBe(true);
      expect(tRes.theme_id).toBe(thm);
    }

    await apiSend("POST", "/api/live/control", teacher, { pin, action: "start" });
    const studentState = await (await apiGet(`/api/live/state?pin=${pin}`, alice4A)).json();
    expect(studentState.room.theme_id).toBe("classroom");
    expect(studentState.item.mirrored).toBe(false);
    expect(studentState.item.prompt).toBe("");
    expect(studentState.item.correct_indices).toBeUndefined();

    // End session unlocks targeted classes immediately
    await apiSend("POST", "/api/live/control", teacher, { pin, action: "end" });
    const afterEnd4A = await (await apiGet("/api/live/active?class=4A", alice4A)).json();
    expect(afterEnd4A.active).toBe(false);
  });

  it("evaluates all 13 question, opinion & slide formats, enforces 1.2s anti-mash guard, and caps brainstorm votes at 2", async () => {
    const teacher = await loginAs("teacher1", "adminpass");
    const alice = await loginAs("s4a_1", "20160101");
    const ben = await loginAs("s4a_2", "20160102");
    const derek = await loginAs("s4a_3", "20160103");

    const items = [
      { type: "quiz", prompt: "Select vowels", options: ["A", "B", "E", "C"], correct_indices: [0, 2], multi_select: true },
      { type: "true_false", prompt: "Hong Kong has 18 districts.", correct_index: 0 },
      { type: "type_answer", prompt: "Past tense of eat", acceptable_answers: ["ate"] },
      { type: "puzzle", prompt: "Order sentence", items: ["She", "is reading", "a book"] },
      { type: "slider", prompt: "Boiling point C", min: 0, max: 150, step: 5, target_value: 100, margin: 5 },
      { type: "pin_answer", prompt: "Pin center", image_url: "https://example.com/map.png", target: { x: 0.5, y: 0.5, radius: 0.15 } },
      { type: "poll", prompt: "Favorite fruit", options: ["Apple", "Mango", "Grape"] },
      { type: "word_cloud", prompt: "Festival adjective" },
      { type: "brainstorm", prompt: "Green school idea" },
      { type: "drop_pin", prompt: "Drop pin", image_url: "https://example.com/hk.png" },
      { type: "open_ended", prompt: "Sentence with because" },
      { type: "scale_nps", prompt: "Rate lesson", scale_type: "0_10_nps", low_label: "Low", high_label: "High" },
      { type: "slide", title: "Great job!", body_text: "Summary slide", video_url: "https://www.youtube.com/watch?v=dQw4w9WgXcQ" }
    ];

    const setRes = await (
      await apiSend("POST", "/api/live/sets", teacher, { title: "All 13 Formats Deck", items })
    ).json();
    expect(setRes.ok).toBe(true);
    expect(setRes.set.item_count).toBe(13);

    const roomRes = await (
      await apiSend("POST", "/api/live/create", teacher, { set_id: setRes.set.id, class_filter: "" })
    ).json();
    const pin = roomRes.pin;

    await apiSend("POST", "/api/live/join", alice, { pin });
    await apiSend("POST", "/api/live/join", ben, { pin });
    await apiSend("POST", "/api/live/join", derek, { pin });

    const teacherUser = { login_id: "teacher1", role: "admin", class: "4A" };
    const aliceUser = { login_id: "s4a_1", display_name: "Alice", role: "student", class: "4A", class_number: 12 };
    const benUser = { login_id: "s4a_2", display_name: "Ben", role: "student", class: "4A", class_number: 15 };
    const derekUser = { login_id: "s4a_3", display_name: "Derek", role: "student", class: "4A", class_number: 20 };

    let t0 = 1_700_000_000_000;

    // 1. quiz (multi-select) + 1.2s anti-mash check
    await controlLiveRoom(env.DB, teacherUser, { pin, action: "start" }, t0);
    const tooFast = await submitLiveAnswer(env.DB, aliceUser, { pin, answer: { selected: [0, 2] } }, t0 + 400);
    expect(tooFast.status).toBe(400);
    expect(tooFast.body.antiMash).toBe(true);

    const okQuiz = await submitLiveAnswer(env.DB, aliceUser, { pin, answer: { selected: [0, 2] } }, t0 + 1500);
    expect(okQuiz.status).toBe(200);

    // 2. true_false
    t0 += 10000;
    await controlLiveRoom(env.DB, teacherUser, { pin, action: "next" }, t0);
    expect((await submitLiveAnswer(env.DB, aliceUser, { pin, answer: { index: 0 } }, t0 + 1500)).status).toBe(200);

    // 3. type_answer (case-insensitive trimmed)
    t0 += 10000;
    await controlLiveRoom(env.DB, teacherUser, { pin, action: "next" }, t0);
    expect((await submitLiveAnswer(env.DB, aliceUser, { pin, answer: { text: "  ATE " } }, t0 + 1500)).status).toBe(200);

    // 4. puzzle
    t0 += 10000;
    await controlLiveRoom(env.DB, teacherUser, { pin, action: "next" }, t0);
    expect(
      (await submitLiveAnswer(env.DB, aliceUser, { pin, answer: { order: ["She", "is reading", "a book"] } }, t0 + 1600)).status
    ).toBe(200);

    // 5. slider (within +/- 5 of 100)
    t0 += 10000;
    await controlLiveRoom(env.DB, teacherUser, { pin, action: "next" }, t0);
    expect((await submitLiveAnswer(env.DB, aliceUser, { pin, answer: { value: 105 } }, t0 + 1500)).status).toBe(200);

    // 6. pin_answer (within radius 0.15 of 0.5, 0.5)
    t0 += 10000;
    await controlLiveRoom(env.DB, teacherUser, { pin, action: "next" }, t0);
    expect((await submitLiveAnswer(env.DB, aliceUser, { pin, answer: { x: 0.55, y: 0.48 } }, t0 + 1500)).status).toBe(200);

    // 7. poll
    t0 += 10000;
    await controlLiveRoom(env.DB, teacherUser, { pin, action: "next" }, t0);
    expect((await submitLiveAnswer(env.DB, aliceUser, { pin, answer: { index: 1 } }, t0 + 300)).status).toBe(200);

    // 8. word_cloud
    t0 += 10000;
    await controlLiveRoom(env.DB, teacherUser, { pin, action: "next" }, t0);
    expect((await submitLiveAnswer(env.DB, aliceUser, { pin, answer: { text: "Joyful" } }, t0 + 300)).status).toBe(200);
    expect((await submitLiveAnswer(env.DB, benUser, { pin, answer: { text: "joyful" } }, t0 + 400)).status).toBe(200);

    // 9. brainstorm (submit ideas -> teacher group -> start_voting -> max 2 votes)
    t0 += 10000;
    await controlLiveRoom(env.DB, teacherUser, { pin, action: "next" }, t0);
    await submitLiveAnswer(env.DB, aliceUser, { pin, answer: { text: "Use reusable water bottles" } }, t0 + 300);
    await submitLiveAnswer(env.DB, benUser, { pin, answer: { text: "Turn off classroom lights" } }, t0 + 400);
    await submitLiveAnswer(env.DB, derekUser, { pin, answer: { text: "Recycle paper boxes" } }, t0 + 500);

    await apiSend("POST", "/api/live/control", teacher, {
      pin,
      action: "group_ideas",
      groups: { s4a_1: "Group A", s4a_3: "Group A" }
    });
    await apiSend("POST", "/api/live/control", teacher, { pin, action: "start_voting" });

    // Alice votes for Ben and Derek (2 votes allowed), then cannot cast a 3rd vote
    const v1 = await apiSend("POST", "/api/live/vote", alice, { pin, target_login_id: "s4a_2" });
    const v2 = await apiSend("POST", "/api/live/vote", alice, { pin, target_login_id: "s4a_3" });
    const v3 = await apiSend("POST", "/api/live/vote", alice, { pin, target_login_id: "s4a_1" });
    expect(v1.status).toBe(200);
    expect(v2.status).toBe(200);
    expect(v3.status).toBe(400);

    // 10. drop_pin (plots "4A No. 12")
    t0 += 10000;
    await controlLiveRoom(env.DB, teacherUser, { pin, action: "next" }, t0);
    await submitLiveAnswer(env.DB, aliceUser, { pin, answer: { x: 0.25, y: 0.75 } }, t0 + 300);
    const pinState = await (await apiGet(`/api/live/state?pin=${pin}&sync=1`, teacher)).json();
    expect(pinState.aggregates.pins[0].label).toBe("4A No. 12");

    // 11. open_ended + spotlight
    t0 += 10000;
    await controlLiveRoom(env.DB, teacherUser, { pin, action: "next" }, t0);
    await submitLiveAnswer(env.DB, aliceUser, { pin, answer: { text: "I stayed indoors because it rained." } }, t0 + 300);
    const spotRes = await (
      await apiSend("POST", "/api/live/control", teacher, { pin, action: "spotlight", login_id: "s4a_1" })
    ).json();
    expect(spotRes.spotlight).toBe("s4a_1");

    // 12. scale_nps (0-10 NPS)
    t0 += 10000;
    await controlLiveRoom(env.DB, teacherUser, { pin, action: "next" }, t0);
    await submitLiveAnswer(env.DB, aliceUser, { pin, answer: { value: 10 } }, t0 + 300);
    await submitLiveAnswer(env.DB, benUser, { pin, answer: { value: 5 } }, t0 + 400);
    const npsState = await (await apiGet(`/api/live/state?pin=${pin}&sync=1`, teacher)).json();
    expect(npsState.aggregates.mean).toBe(7.5);
    expect(npsState.aggregates.nps).toBe(0); // 1 promoter (10), 1 detractor (5) -> 0

    // 13. slide
    t0 += 10000;
    await apiSend("POST", "/api/live/control", teacher, { pin, action: "next" });
    const slideState = await (await apiGet(`/api/live/state?pin=${pin}&sync=1`, alice)).json();
    expect(slideState.room.phase).toBe("slide");
    expect(slideState.item.type).toBe("slide");
    // Alice scored 6/6 with streak bonuses -> > 5500 pts
    expect(slideState.my_player.score).toBeGreaterThan(5500);
  });

  it("enforces the Emoji & Trilingual Profanity Filter + 50-Coin Fine (live_penalty) flooring at 0 coins", async () => {
    const teacher = await loginAs("teacher1", "adminpass");
    const alice = await loginAs("s4a_1", "20160101"); // 100 coins
    const ben = await loginAs("s4a_2", "20160102"); // 35 coins

    const setRes = await (
      await apiSend("POST", "/api/live/sets", teacher, {
        title: "Word Cloud Safety Test",
        items: [{ type: "word_cloud", prompt: "Share a word!" }]
      })
    ).json();
    const roomRes = await (
      await apiSend("POST", "/api/live/create", teacher, { set_id: setRes.set.id })
    ).json();
    const pin = roomRes.pin;
    await apiSend("POST", "/api/live/control", teacher, { pin, action: "start" });

    // 1. Alice submits Cantonese profanity -> HTTP 400, -50 coins (100 -> 50), logged in score_logs as live_penalty
    const bad1 = await apiSend("POST", "/api/live/answer", alice, {
      pin,
      answer: { text: "on9 answer" }
    });
    expect(bad1.status).toBe(400);
    const bad1Body = await bad1.json();
    expect(bad1Body.penalized).toBe(true);
    expect(bad1Body.fine).toBe(50);
    expect(bad1Body.points).toBe(50);
    expect(bad1Body.error).toBe(PENALTY_ERROR_MESSAGE);

    // 2. Ben (35 coins) submits vulgar emoji -> HTTP 400, floored at 0 coins
    const bad2 = await apiSend("POST", "/api/live/answer", ben, {
      pin,
      answer: { text: "hello \u{1F595}" }
    });
    expect(bad2.status).toBe(400);
    const bad2Body = await bad2.json();
    expect(bad2Body.penalized).toBe(true);
    expect(bad2Body.points).toBe(0);

    const logs = await env.DB.prepare(
      "SELECT login_id, game, points_awarded FROM score_logs WHERE game = 'live_penalty' ORDER BY id ASC"
    ).all();
    expect(logs.results).toEqual([
      { login_id: "s4a_1", game: "live_penalty", points_awarded: -50 },
      { login_id: "s4a_2", game: "live_penalty", points_awarded: -50 }
    ]);
  });

  it("pays idempotent performance-scaled Coins & DEFEND! Bonds + Podium (+30/+25/+20) & Active (+10) bonuses and computes Top 3 Missed", async () => {
    const teacherUser = { login_id: "teacher1", role: "admin", class: "4A" };
    const teacher = await loginAs("teacher1", "adminpass");

    const setRes = await (
      await apiSend("POST", "/api/live/sets", teacher, {
        title: "Rewards Verification Quiz",
        items: [
          { type: "true_false", prompt: "Q1 Easy", correct_index: 0 },
          { type: "true_false", prompt: "Q2 Trick", correct_index: 1 }
        ]
      })
    ).json();
    const roomRes = await (
      await apiSend("POST", "/api/live/create", teacher, { set_id: setRes.set.id, class_filter: "4A" })
    ).json();
    const pin = roomRes.pin;

    const p1 = { login_id: "s4a_1", display_name: "Alice", role: "student", class: "4A", class_number: 12 };
    const p2 = { login_id: "s4a_2", display_name: "Ben", role: "student", class: "4A", class_number: 15 };
    const p3 = { login_id: "s4a_3", display_name: "Derek", role: "student", class: "4A", class_number: 20 };
    const p4 = { login_id: "s4a_4", display_name: "Emma", role: "student", class: "4A", class_number: 22 };

    // Q1: all 4 answer (p1, p2, p3 correct; p4 wrong -> still answered 50% of 2 items!)
    const t1 = 1_700_000_100_000;
    await controlLiveRoom(env.DB, teacherUser, { pin, action: "start" }, t1);
    await submitLiveAnswer(env.DB, p1, { pin, answer: { index: 0 } }, t1 + 1300);
    await submitLiveAnswer(env.DB, p2, { pin, answer: { index: 0 } }, t1 + 2500);
    await submitLiveAnswer(env.DB, p3, { pin, answer: { index: 0 } }, t1 + 4500);
    await submitLiveAnswer(env.DB, p4, { pin, answer: { index: 1 } }, t1 + 5000); // wrong, 0 pts, 1/2 = 50% active

    // Q2: only p1 gets it right; p2, p3 wrong -> Q2 is most missed!
    const t2 = t1 + 25000;
    await controlLiveRoom(env.DB, teacherUser, { pin, action: "next" }, t2);
    await submitLiveAnswer(env.DB, p1, { pin, answer: { index: 1 } }, t2 + 1400);
    await submitLiveAnswer(env.DB, p2, { pin, answer: { index: 0 } }, t2 + 2000);
    await submitLiveAnswer(env.DB, p3, { pin, answer: { index: 0 } }, t2 + 3000);

    // Baseline warfare pool before finish
    const wfBefore = await (await apiGet("/api/warfare?class=4A", teacher)).json();
    const poolBefore = wfBefore.warfare.bondPool;

    // Finish session #1
    const fin1 = await (await apiSend("POST", "/api/live/control", teacher, { pin, action: "finish" })).json();
    expect(fin1.ok).toBe(true);
    expect(fin1.newlyPaid).toBe(true);
    expect(fin1.topMissed[0].prompt).toBe("Q2 Trick");

    const stateAfter = await (await apiGet(`/api/live/state?pin=${pin}&sync=1`, teacher)).json();
    const byId = Object.fromEntries(stateAfter.podium_rewards.map((r) => [r.login_id, r]));

    // Verify Podium + Active 50% bonuses
    expect(byId.s4a_1.rank).toBe(1);
    expect(byId.s4a_1.bonus_coins).toBe(30); // 1st place
    expect(byId.s4a_2.rank).toBe(2);
    expect(byId.s4a_2.bonus_coins).toBe(25); // 2nd place
    expect(byId.s4a_3.rank).toBe(3);
    expect(byId.s4a_3.bonus_coins).toBe(20); // 3rd place
    expect(byId.s4a_4.rank).toBe(4);
    expect(byId.s4a_4.perf_coins).toBe(2); // min 2 perf reward
    expect(byId.s4a_4.bonus_coins).toBe(10); // Active >= 50% (1/2 answered)

    const expectedTotalBondsAdded =
      byId.s4a_1.total_bonds + byId.s4a_2.total_bonds + byId.s4a_3.total_bonds + byId.s4a_4.total_bonds;

    const aliceRow = await env.DB.prepare("SELECT points FROM users WHERE login_id = 's4a_1'").first();
    expect(aliceRow.points).toBe(100 + byId.s4a_1.total_coins);

    const wfAfter = await (await apiGet("/api/warfare?class=4A", teacher)).json();
    expect(wfAfter.warfare.bondPool).toBe(poolBefore + expectedTotalBondsAdded);

    // Finish session #2 (double-click idempotency guard: MUST NOT double-pay!)
    const fin2 = await (await apiSend("POST", "/api/live/control", teacher, { pin, action: "finish" })).json();
    expect(fin2.ok).toBe(true);
    expect(fin2.newlyPaid).toBe(false);

    const aliceRowAgain = await env.DB.prepare("SELECT points FROM users WHERE login_id = 's4a_1'").first();
    expect(aliceRowAgain.points).toBe(100 + byId.s4a_1.total_coins);
  });
});
