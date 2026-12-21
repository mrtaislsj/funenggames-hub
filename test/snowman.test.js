import { env, exports } from "cloudflare:workers";
import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import {
  ALL_SNOWMAN_HUB_QUESTIONS,
  getDefaultQuestionModeForClass,
  P3_HUB_QUESTIONS,
  P4_HUB_QUESTIONS,
  SNOWMAN_QUESTION_SOURCES,
  SnowmanQuestionDeck
} from "../public/snowman/data/sm-hub-questions.js";
import {
  computeSnowmanStageIndex,
  formatSnowmanBuilderLabel,
  getSnowmanTrophyToken,
  parseSnowmanTrophyToken,
  SNOWMAN_THEMES
} from "../public/snowman/data/sm-themes.js";
import { contributeSnowman, resolveSnowmanClass } from "../lib/snowman.js";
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

async function get(path, cookie) {
  return exports.default.fetch(
    new Request(`${ORIGIN}${path}`, {
      headers: cookie ? { Cookie: cookie } : {}
    })
  );
}

async function post(path, cookie, body = {}) {
  return exports.default.fetch(
    new Request(`${ORIGIN}${path}`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Cookie: cookie,
        Origin: ORIGIN
      },
      body: JSON.stringify(body)
    })
  );
}

describe("Build a Snowman Together - Verbatim Hub Question Audit & Pure Rules", () => {
  it("extracts 120+ short, self-contained verbatim questions from 14 existing P.3 & P.4 Hub games", () => {
    expect(SNOWMAN_QUESTION_SOURCES.length).toBe(14);
    expect(P3_HUB_QUESTIONS.length).toBeGreaterThanOrEqual(60);
    expect(P4_HUB_QUESTIONS.length).toBeGreaterThanOrEqual(50);
    expect(ALL_SNOWMAN_HUB_QUESTIONS.length).toBe(P3_HUB_QUESTIONS.length + P4_HUB_QUESTIONS.length);

    const validSourceKeys = new Set(SNOWMAN_QUESTION_SOURCES.map((s) => s.key));
    const excludedReadingGames = new Set([
      "code-blue-xenomed",
      "cross-exam-chronicles",
      "halftime-tactician",
      "wasteland-botanist",
      "starport-tower-9",
      "curators-loupe",
      "abyssal-salvage",
      "p3-flyer-chronicles",
      "p3-dictation-5",
      "p4-dictation-5"
    ]);

    const seenIds = new Set();
    for (const q of ALL_SNOWMAN_HUB_QUESTIONS) {
      expect(seenIds.has(q.id)).toBe(false);
      seenIds.add(q.id);
      expect(validSourceKeys.has(q.sourceKey)).toBe(true);
      expect(excludedReadingGames.has(q.sourceKey)).toBe(false);
      expect(q.sourceBadge.startsWith("From: ")).toBe(true);
      expect(q.prompt.length).toBeGreaterThan(8);
      expect(q.prompt.length).toBeLessThan(140);
      expect(q.options.length).toBeGreaterThanOrEqual(3);
      expect(q.options.length).toBeLessThanOrEqual(4);
      expect(q.answerIndex).toBeGreaterThanOrEqual(0);
      expect(q.answerIndex).toBeLessThan(q.options.length);
      expect(q.explanation.length).toBeGreaterThan(12);
      expect(/\p{Extended_Pictographic}/u.test(q.prompt)).toBe(false);
      expect(/\p{Extended_Pictographic}/u.test(q.explanation)).toBe(false);
    }
  });

  it("defaults P.3 classes to Easy P.3 and P.4 classes to Mix, without repeating inside a 5-Action pass", () => {
    expect(getDefaultQuestionModeForClass("3A")).toBe("p3");
    expect(getDefaultQuestionModeForClass("3C")).toBe("p3");
    expect(getDefaultQuestionModeForClass("4A")).toBe("mix");
    expect(getDefaultQuestionModeForClass("4D")).toBe("mix");

    const deck = new SnowmanQuestionDeck("p3");
    const passIds = new Set();
    for (let i = 0; i < 15; i += 1) {
      const drawn = deck.drawNext();
      expect(drawn.grade).toBe("P.3");
      expect(drawn.options[drawn.answerIndex]).toBe(drawn.correctText);
      expect(passIds.has(drawn.id)).toBe(false);
      passIds.add(drawn.id);
    }
  });

  it("formats nameplates strictly as [display name] · [class number] or Mr Tai · Staff, and maps stages 1..7", () => {
    expect(formatSnowmanBuilderLabel("Chan Tai Man", 12, "student", "4A")).toBe("Chan Tai Man \u00b7 12");
    expect(formatSnowmanBuilderLabel("Teacher Admin", 0, "admin", "4A")).toBe("Mr Tai \u00b7 Staff");
    expect(formatSnowmanBuilderLabel("Mr Tai", 0, "admin", "staff")).toBe("Mr Tai \u00b7 Staff");
    expect(formatSnowmanBuilderLabel("Chan Tai Man", 12, "student", "4A")).not.toContain("No.");

    expect(SNOWMAN_THEMES.map((t) => t.id)).toEqual([
      "classic_tophat",
      "alpine_skier",
      "starlight_wizard",
      "samoyed_snowpup"
    ]);
    expect(parseSnowmanTrophyToken(getSnowmanTrophyToken("starlight_wizard"))?.id).toBe("starlight_wizard");
    expect(computeSnowmanStageIndex(0, 420)).toBe(1);
    expect(computeSnowmanStageIndex(70, 420)).toBe(2);
    expect(computeSnowmanStageIndex(200, 420)).toBe(4);
    expect(computeSnowmanStageIndex(360, 420)).toBe(6);
    expect(computeSnowmanStageIndex(420, 420)).toBe(7);

    expect(resolveSnowmanClass({ class: "4D", role: "student" }, "4A")).toBe("4D");
    expect(resolveSnowmanClass({ class: "4A", role: "student" }, "4D")).toBe("4A");
    expect(resolveSnowmanClass({ class: "4A", role: "admin" }, "4D")).toBe("4D");
  });
});

describe("Build a Snowman Together - Embedded Modal Compliance Scan (Zero SVG, Zero Emoji, Zero Separate Route)", () => {
  it("embeds inside public/index.html without /snowman webpage routes and passes strict Zero-SVG / Zero-Emoji / iPad-Compat scans", async () => {
    const noRoute1 = await get("/snowman");
    const noRoute2 = await get("/snowman.html");
    expect(noRoute1.status).toBe(404);
    expect(noRoute2.status).toBe(404);

    const indexRes = await get("/");
    expect(indexRes.status).toBe(200);
    const indexHtml = await indexRes.text();
    expect(indexHtml).toContain('id="snowmanModal"');
    expect(indexHtml).toContain('id="snowmanNavBtn"');
    expect(indexHtml).toContain('id="snowmanActivityNavBtn"');
    expect(indexHtml).toContain('id="snowmanHubPortal"');
    const svgTag = "<" + "svg";
    const svgMime = "image/" + "svg";
    const abortTimeoutToken = "AbortSignal." + "timeout";
    expect(indexHtml.toLowerCase()).not.toContain(svgTag);
    expect(/\p{Extended_Pictographic}/u.test(indexHtml)).toBe(false);

    const snowmanAssets = [
      "/snowman/snowman.css",
      "/snowman/snowman-modal.js",
      "/snowman/data/sm-themes.js",
      "/snowman/data/sm-hub-questions.js",
      "/snowman/engine/sm-palette.js",
      "/snowman/engine/sm-particles.js",
      "/snowman/engine/sm-pixel-engine.js",
      "/snowman/tiles/sm-plaza-tiles.js",
      "/snowman/sprites/sm-snowman-sprites.js",
      "/snowman/sprites/sm-builder-sprites.js",
      "/snowman/sprites/sm-village-sprites.js",
      "/snowman/sprites/sm-ui-icons.js",
      "/snowman/minigames/sm-minigames.js",
      "/snowman/audio/sm-audio-engine.js",
      "/snowman/ui/sm-ui-controller.js",
      "/snowman/ui/sm-gallery.js",
      "/hub/app.js",
      "/live/live-watchdog.js"
    ];

    for (const assetPath of snowmanAssets) {
      const res = await get(assetPath);
      expect(res.status, `Asset ${assetPath} should load`).toBe(200);
      const text = await res.text();
      expect(text.toLowerCase(), `Zero svg tags in ${assetPath}`).not.toContain(svgTag);
      expect(text.toLowerCase(), `Zero data svg URI in ${assetPath}`).not.toContain(svgMime);
      expect(/\p{Extended_Pictographic}/u.test(text), `Zero emoji in ${assetPath}`).toBe(false);
      expect(text, `Zero AbortSignal timeout in ${assetPath}`).not.toContain(abortTimeoutToken);
    }
  });
});

describe("Build a Snowman Together - D1 Cooperative API, 4D Isolation & Finale Rewards", () => {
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
       ('slsj23002', '20160512', 'Chan Tai Man', 'Chan Tai Man', '4A', 12, 'student', 40),
       ('slsj23004', '20160708', 'Chloe', 'Chloe Wong', '4A', 18, 'student', 6),
       ('ts1', 'test4d', 'Secret Builder', 'Secret Builder', '4D', 1, 'student', 50),
       ('teacher1', 'adminpass', 'Mr Tai', 'Michael Tai', '4A', 0, 'admin', 500)`
    ).run();

    const c = await loginAs("slsj23002", "20160512");
    await get("/api/snowman/state", c);
    for (const tbl of ["snowman_boards", "snowman_contributions", "snowman_passes", "user_inventory", "greenhouse_seeds"]) {
      try {
        await env.DB.prepare(`DELETE FROM ${tbl}`).run();
      } catch {
        // ignore if not yet created
      }
    }
  });

  it("charges 10 Coins atomically for 5 Builder Actions, prevents double-charge, rejects <10 Coins, and grants admin free entry", async () => {
    const cookie4A = await loginAs("slsj23002", "20160512");
    const cookiePoor = await loginAs("slsj23004", "20160708");
    const cookieAdmin = await loginAs("teacher1", "adminpass");

    // Low coin rejection
    const lowRes = await post("/api/snowman/admit", cookiePoor, {});
    expect(lowRes.status).toBe(400);
    const lowBody = await lowRes.json();
    expect(lowBody.ok).toBe(false);
    expect(lowBody.requiredCoins).toBe(10);

    // Atomic 10-Coin admission
    const admit1 = await post("/api/snowman/admit", cookie4A, {});
    expect(admit1.status).toBe(200);
    const d1 = await admit1.json();
    expect(d1.coinsCharged).toBe(10);
    expect(d1.user.coins).toBe(30);
    expect(d1.user.actionsRemaining).toBe(5);

    // Second admit call while actionsRemaining > 0 must NOT double-charge
    const admit2 = await post("/api/snowman/admit", cookie4A, {});
    const d2 = await admit2.json();
    expect(d2.alreadyAdmitted).toBe(true);
    expect(d2.coinsCharged).toBe(0);
    expect(d2.user.coins).toBe(30);
    expect(d2.user.actionsRemaining).toBe(5);

    // Admin free pass
    const adminAdmit = await post("/api/snowman/admit", cookieAdmin, { className: "4A" });
    const dAdmin = await adminAdmit.json();
    expect(dAdmin.coinsCharged).toBe(0);
    expect(dAdmin.user.coins).toBe(500);
    expect(dAdmin.user.actionsRemaining).toBe(5);
    expect(dAdmin.user.label).toBe("Mr Tai \u00b7 Staff");
  });

  it("supports partial-effort packs, +50% Co-Op Sync within 10s, Stage 7 Grand Awakening rewards, and House Trophy placement", async () => {
    await env.DB.prepare("UPDATE users SET points = 120 WHERE login_id = 'slsj23004'").run();
    const cookieA = await loginAs("slsj23002", "20160512");
    const cookieB = await loginAs("slsj23004", "20160708");

    await post("/api/snowman/admit", cookieA, {});
    await post("/api/snowman/admit", cookieB, {});

    // Student A contributes (normal answer)
    const c1Res = await post("/api/snowman/contribute", cookieA, {
      minigameId: "slope_roll",
      minigameScore: 0.9,
      questionId: "p4_qw_01",
      questionCorrect: true
    });
    expect(c1Res.status).toBe(200);
    const c1 = await c1Res.json();
    expect(c1.contribution.coopSync).toBe(false);
    expect(c1.contribution.pointsAdded).toBeGreaterThanOrEqual(22);
    expect(c1.user.actionsRemaining).toBe(4);

    // Student B contributes immediately (<10s) -> triggers +50% Co-Op Sync!
    const c2Res = await post("/api/snowman/contribute", cookieB, {
      minigameId: "craft_bench",
      minigameScore: 0.9,
      questionId: "p4_ten_01",
      questionCorrect: true
    });
    expect(c2Res.status).toBe(200);
    const c2 = await c2Res.json();
    expect(c2.contribution.coopSync).toBe(true);
    expect(c2.contribution.coopPartnerLabel).toBe("Chan Tai Man \u00b7 12");
    expect(c2.contribution.pointsAdded).toBeGreaterThan(c1.contribution.pointsAdded);

    // Supportive wrong-answer fallback (~50% partial effort snow-pack)
    const c3Res = await post("/api/snowman/contribute", cookieA, {
      minigameId: "snow_cannon",
      minigameScore: 0.8,
      questionId: "p4_u3_01",
      questionCorrect: false
    });
    const c3 = await c3Res.json();
    expect(c3.contribution.pointsAdded).toBeGreaterThanOrEqual(12);
    expect(c3.contribution.pointsAdded).toBeLessThanOrEqual(26);

    // Advance board near target_points and trigger 100% Grand Starlight Awakening with deterministic seed roll!
    await env.DB.prepare("UPDATE snowman_boards SET progress_points = target_points - 15 WHERE class_name = '4A'").run();
    const userA = await env.DB.prepare("SELECT * FROM users WHERE login_id = 'slsj23002'").first();
    const finale = await contributeSnowman(
      env.DB,
      userA,
      { minigameId: "slope_roll", minigameScore: 1, questionId: "p4_u4_01", questionCorrect: true },
      { nowMs: Date.now(), rng: () => 0.25 } // < 0.5 guarantees Skyline Greenhouse seed drop
    );

    expect(finale.status).toBe(200);
    expect(finale.body.contribution.triggeredFinale).toBe(true);
    expect(finale.body.board.isCompleted).toBe(true);
    expect(finale.body.board.stageIndex).toBe(7);
    expect(finale.body.gallery.length).toBe(1);

    const rew = finale.body.contribution.finaleReward;
    expect(rew.coins).toBeGreaterThanOrEqual(15);
    expect(rew.coins).toBeLessThanOrEqual(30);
    expect(rew.bonds).toBeGreaterThanOrEqual(5);
    expect(rew.bonds).toBeLessThanOrEqual(10);
    expect(rew.seedTier).toBeTruthy();
    expect(rew.trophyId).toBe("snowman_trophy_classic_tophat");

    // Also verify Student B sees finale rewards after completion and no double-payout occurs on GET state
    const stateB = await (await get("/api/snowman/state", cookieB)).json();
    expect(stateB.user.myFinaleReward.trophyId).toBe("snowman_trophy_classic_tophat");
    expect(stateB.contributors.some((c) => c.loginId === "slsj23002")).toBe(true);
    expect(stateB.contributors.some((c) => c.loginId === "slsj23004")).toBe(true);

    // Verify Snowman Trophy appears in student's House (POH) inventory and can be placed & saved!
    const pohGetRes = await get("/api/poh", cookieA);
    expect(pohGetRes.status).toBe(200);
    const pohData = await pohGetRes.json();
    expect(pohData.house.hostOwnedIds).toContain("snowman_trophy_classic_tophat");

    const nextLayout = structuredClone(pohData.house.layout);
    nextLayout.grid[4].items.slot_snowman_1 = {
      id: "snowman_trophy_classic_tophat",
      rot: 0,
      posX: 1.5,
      posY: 0,
      posZ: -1.5,
      surfaceSlot: "floor"
    };
    const pohSaveRes = await post("/api/poh/save", cookieA, { layout: nextLayout });
    expect(pohSaveRes.status).toBe(200);

    // Start next class snowman round with a new theme
    const newRoundRes = await post("/api/snowman/new-round", cookieA, { theme: "starlight_wizard" });
    expect(newRoundRes.status).toBe(200);
    const newRound = await newRoundRes.json();
    expect(newRound.board.isCompleted).toBe(false);
    expect(newRound.board.theme).toBe("starlight_wizard");
    expect(newRound.board.roundNumber).toBe(2);
    expect(newRound.gallery.length).toBe(1);
  });

  it("strictly isolates hidden class 4D from 3A-4C while allowing admin oversight", async () => {
    const cookie4D = await loginAs("ts1", "test4d");
    const cookie4A = await loginAs("slsj23002", "20160512");
    const cookieAdmin = await loginAs("teacher1", "adminpass");

    await post("/api/snowman/admit", cookie4D, {});
    await post("/api/snowman/contribute", cookie4D, {
      minigameId: "slope_roll",
      minigameScore: 1,
      questionId: "p3_qw_01",
      questionCorrect: true
    });

    // 4A student attempting to query ?class=4D is strictly pinned to 4A and never sees ts1
    const res4A = await get("/api/snowman/state?class=4D", cookie4A);
    const data4A = await res4A.json();
    expect(data4A.className).toBe("4A");
    expect(data4A.board.progressPoints).toBe(0);
    expect(data4A.contributors.some((c) => c.loginId === "ts1")).toBe(false);
    expect(data4A.activeBuilders.some((b) => b.loginId === "ts1")).toBe(false);

    // 4D student trying to query ?class=4A stays isolated in 4D
    const res4D = await get("/api/snowman/state?class=4A", cookie4D);
    const data4D = await res4D.json();
    expect(data4D.className).toBe("4D");
    expect(data4D.board.progressPoints).toBeGreaterThan(0);

    // Admin can inspect 4D explicitly
    const resAdmin = await get("/api/snowman/state?class=4D", cookieAdmin);
    const dataAdmin = await resAdmin.json();
    expect(dataAdmin.className).toBe("4D");
    expect(dataAdmin.contributors[0].label).toBe("Secret Builder \u00b7 1");
  });
});
