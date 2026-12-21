import { env, exports } from "cloudflare:workers";
import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import { GAMES_BY_FOLDER, GAMES_CATALOG } from "../lib/catalog.js";
import { QUESTIONS, QUICK_SHOWCASE_INDICES, WINGS } from "../public/4au6-monster-museum/js/data/questions.js";
import { getFieldEventForQuestion } from "../public/4au6-monster-museum/js/data/showcaseCatalog.js";
import { GameState, computeMultiplayerRewards, computeSoloRewards, computeSpeedBonus } from "../public/4au6-monster-museum/js/core/GameState.js";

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

const GAME_ASSET_PATHS = [
  "index.html",
  "css/museum-theme.css",
  "css/animations.css",
  "js/main.js",
  "js/core/GameState.js",
  "js/data/questions.js",
  "js/data/showcaseCatalog.js",
  "js/net/HubAdapter.js",
  "js/net/MultiplayerClient.js",
  "js/audio/AudioEngine.js",
  "js/render/PixelAtlas.js",
  "js/render/MuseumStageCanvas.js",
  "js/render/XRayLoupeCanvas.js",
  "js/render/GalleryPanorama.js"
];

describe("Monster Museum: Fossil Restorers (4A Unit 6) Hub, Curriculum, Assets & 2-6P MP", () => {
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
    await env.DB.prepare("DELETE FROM users").run();
    await env.DB.prepare(
      `INSERT INTO users (login_id, password, display_name, full_name, class, class_number, role, points)
       VALUES
         ('slsj23003', '20160601', 'Bob', 'Bob Lee', '3A', 5, 'student', 80),
         ('slsj23002', '20160512', 'Alice', 'Alice Chan', '4A', 2, 'student', 120),
         ('slsj23004', '20160513', 'Chris', 'Chris Wong', '4A', 3, 'student', 100),
         ('slsj23005', '20160514', 'Daisy', 'Daisy Ho', '4A', 4, 'student', 100),
         ('slsj23006', '20160515', 'Ethan', 'Ethan Ng', '4A', 5, 'student', 100),
         ('slsj23007', '20160516', 'Fiona', 'Fiona Lam', '4A', 6, 'student', 100),
         ('slsj23008', '20160517', 'George', 'George Kwok', '4A', 7, 'student', 100),
         ('slsj23009', '20160518', 'Hannah', 'Hannah Lau', '4A', 8, 'student', 100)`
    ).run();

    for (const tbl of ["score_logs", "game_progress", "login_attempts", "mp_players", "mp_rooms"]) {
      try {
        await env.DB.prepare(`DELETE FROM ${tbl}`).run();
      } catch {
        // Table not initialized yet on first run
      }
    }
  });

  it("registers 4au6-monster-museum under P.4 4A English and restricts Class 3A access", async () => {
    const entry = GAMES_BY_FOLDER["4au6-monster-museum"];
    expect(entry).toBeDefined();
    expect(entry).toMatchObject({
      folder: "4au6-monster-museum",
      tag: "P.4",
      classLevel: "4A",
      subject: "English",
      track: "Grammar & Tenses"
    });
    expect(GAMES_CATALOG.slice(0, 9).map((g) => g.folder)).toEqual([
      "p4-writing3-proofreading",
      "4aexam2proofreading",
      "4aexam2tenses",
      "p4exam2qwords",
      "code-blue-xenomed",
      "cross-exam-chronicles",
      "4au6-monster-museum",
      "p4-dictation-5",
      "4au5"
    ]);

    const cookie4A = await loginAs("slsj23002", "20160512");
    const cookie3A = await loginAs("slsj23003", "20160601");

    const okRes = await exports.default.fetch(
      new Request(`${ORIGIN}/4au6-monster-museum/index.html`, {
        headers: { Cookie: cookie4A, Accept: "text/html" }
      })
    );
    expect(okRes.status).toBe(200);
    const html = await okRes.text();
    expect(html).toContain('id="funeng-hub-bar" data-game="4au6-monster-museum"');

    const blockedRes = await exports.default.fetch(
      new Request(`${ORIGIN}/4au6-monster-museum/`, {
        redirect: "manual",
        headers: { Cookie: cookie3A, Accept: "text/html" }
      })
    );
    expect(blockedRes.status).toBe(302);
    expect(blockedRes.headers.get("Location")).toBe(`${ORIGIN}/?restricted=4au6-monster-museum`);
  });

  it("enforces strictly printable ASCII, zero SVGs, and zero external images across all Monster Museum served files", async () => {
    const cookie4A = await loginAs("slsj23002", "20160512");

    for (const rel of GAME_ASSET_PATHS) {
      const res = await exports.default.fetch(
        new Request(`${ORIGIN}/4au6-monster-museum/${rel}`, {
          headers: { Cookie: cookie4A }
        })
      );
      expect(res.status, `${rel} should return 200`).toBe(200);
      const text = await res.text();
      expect(text.toLowerCase(), `${rel} must not contain <svg`).not.toContain("<svg");
      expect(text.toLowerCase(), `${rel} must not contain image/svg`).not.toContain("image/svg");
      expect(text, `${rel} must not contain external raster image paths`).not.toMatch(/\.(png|jpg|jpeg|gif|webp)\b/i);
      expect(/[^\x09\x0A\x0D\x20-\x7E]/.test(text), `${rel} must be strictly printable ASCII`).toBe(false);
    }
  });

  it("contains all 25 exact Unit 6 questions, 4 themed wings, rune links, and exact answer keys", () => {
    expect(WINGS.length).toBe(4);
    expect(QUESTIONS.length).toBe(25);
    expect(QUICK_SHOWCASE_INDICES.length).toBe(12);

    const keyString = QUESTIONS.map((q) => ["A", "B", "C", "D"][q.answerIndex]).join(",");
    expect(keyString).toBe("A,C,A,C,A,C,C,C,D,C,B,C,A,B,C,C,B,B,C,B,B,C,C,D,A");

    for (const q of QUESTIONS) {
      expect(q.options.length).toBe(4);
      expect(q.explanation.length).toBeGreaterThan(15);
      expect(Array.isArray(q.runeLinks) && q.runeLinks.length).toBeGreaterThan(0);
    }

    // Verify performance reward scales
    expect(computeSoloRewards({ correctCount: 25, totalCount: 25 }).baseCoins).toBe(30);
    expect(computeSoloRewards({ correctCount: 21, totalCount: 25 }).baseCoins).toBe(25);
    expect(computeSoloRewards({ correctCount: 17, totalCount: 25 }).baseCoins).toBe(20);
    expect(computeSoloRewards({ correctCount: 12, totalCount: 25 }).baseCoins).toBe(15);
    expect(computeSoloRewards({ correctCount: 6, totalCount: 25 }).baseCoins).toBe(10);
    expect(computeSoloRewards({ correctCount: 4, totalCount: 4, isReexcavation: true }).baseCoins).toBe(10);

    expect(computeMultiplayerRewards({ accuracy: 92, rank: 1 }).baseCoins).toBe(30);
    expect(computeMultiplayerRewards({ accuracy: 80, rank: 2 }).baseCoins).toBe(25);
    expect(computeMultiplayerRewards({ accuracy: 40, rank: 5 }).baseCoins).toBe(10);
  });

  it("awards performance-scaled Coins and DEFEND! Class Bonds via /api/points", async () => {
    const cookieAlice = await loginAs("slsj23002", "20160512");
    const cookieChris = await loginAs("slsj23004", "20160513");

    // High performance run (100% accuracy -> 30 base coins, 1000 normalizedScore -> 25 Bonds)
    const highRes = await exports.default.fetch(
      new Request(`${ORIGIN}/api/points`, {
        method: "POST",
        headers: { Cookie: cookieAlice, "Content-Type": "application/json" },
        body: JSON.stringify({
          game: "4au6-monster-museum",
          points: 30,
          score: 1000,
          runId: "mm-high-1",
          kind: "complete"
        })
      })
    );
    expect(highRes.status).toBe(200);
    const highBody = await highRes.json();
    expect(highBody.ok).toBe(true);
    expect(highBody.pointsAwarded).toBe(highBody.dailyQuestBonus ? 60 : 30);
    expect(highBody.bondsAwarded).toBe(25);
    expect(highBody.bondClass).toBe("4A");

    // Lower performance run (40% accuracy -> 10 base coins, 400 normalizedScore -> lower Class Bonds)
    const lowRes = await exports.default.fetch(
      new Request(`${ORIGIN}/api/points`, {
        method: "POST",
        headers: { Cookie: cookieChris, "Content-Type": "application/json" },
        body: JSON.stringify({
          game: "4au6-monster-museum",
          points: 10,
          score: 400,
          runId: "mm-low-1",
          kind: "complete"
        })
      })
    );
    expect(lowRes.status).toBe(200);
    const lowBody = await lowRes.json();
    expect(lowBody.ok).toBe(true);
    expect(lowBody.pointsAwarded).toBe(lowBody.dailyQuestBonus ? 20 : 10);
    expect(lowBody.bondsAwarded).toBeLessThan(20);
  });

  it("supports 2-6 player Curator's Showcase rooms with goofy parts & VIP donor meta sync and rejects 7th player", async () => {
    const cookies = await Promise.all([
      loginAs("slsj23002", "20160512"),
      loginAs("slsj23004", "20160513"),
      loginAs("slsj23005", "20160514"),
      loginAs("slsj23006", "20160515"),
      loginAs("slsj23007", "20160516"),
      loginAs("slsj23008", "20160517"),
      loginAs("slsj23009", "20160518")
    ]);

    const createRes = await exports.default.fetch(
      new Request(`${ORIGIN}/api/mp/create`, {
        method: "POST",
        headers: { Cookie: cookies[0], "Content-Type": "application/json" },
        body: JSON.stringify({
          game: "4au6-monster-museum",
          attorneyClass: "full",
          meta: { avatarId: "diggs", exhibitId: "clockwork_trex" }
        })
      })
    );
    expect(createRes.status).toBe(200);
    const { room } = await createRes.json();
    const roomCode = room.roomCode;

    // Join 5 more players (total 6)
    for (let i = 1; i <= 5; i++) {
      const joinRes = await exports.default.fetch(
        new Request(`${ORIGIN}/api/mp/join`, {
          method: "POST",
          headers: { Cookie: cookies[i], "Content-Type": "application/json" },
          body: JSON.stringify({ roomCode, meta: { avatarId: "amber" } })
        })
      );
      expect(joinRes.status).toBe(200);
    }

    // 7th player must be rejected with 409
    const overflowRes = await exports.default.fetch(
      new Request(`${ORIGIN}/api/mp/join`, {
        method: "POST",
        headers: { Cookie: cookies[6], "Content-Type": "application/json" },
        body: JSON.stringify({ roomCode })
      })
    );
    expect(overflowRes.status).toBe(409);

    // Host starts match
    const startRes = await exports.default.fetch(
      new Request(`${ORIGIN}/api/mp/start`, {
        method: "POST",
        headers: { Cookie: cookies[0], "Content-Type": "application/json" },
        body: JSON.stringify({ roomCode })
      })
    );
    expect(startRes.status).toBe(200);

    // Player 1 mounts with 24 streak + VIP donors; Player 2 misses with goofy rubber duck skull
    const act1 = await exports.default.fetch(
      new Request(`${ORIGIN}/api/mp/action`, {
        method: "POST",
        headers: { Cookie: cookies[0], "Content-Type": "application/json" },
        body: JSON.stringify({
          roomCode,
          scoreDelta: 450,
          streak: 24,
          roundStatus: "mounted",
          meta: { avatarId: "diggs", exhibitId: "clockwork_trex", mountedCount: 5, vipDonors: 3, goofyParts: [] }
        })
      })
    );
    expect(act1.status).toBe(200);

    const act2 = await exports.default.fetch(
      new Request(`${ORIGIN}/api/mp/action`, {
        method: "POST",
        headers: { Cookie: cookies[1], "Content-Type": "application/json" },
        body: JSON.stringify({
          roomCode,
          scoreDelta: 0,
          streak: 0,
          roundStatus: "missed",
          meta: { avatarId: "amber", exhibitId: "crystal_trilobite", mountedCount: 2, vipDonors: 0, goofyParts: ["rubber_duck_skull"] }
        })
      })
    );
    expect(act2.status).toBe(200);

    const stateRes = await exports.default.fetch(
      new Request(`${ORIGIN}/api/mp/state?roomCode=${roomCode}`, {
        headers: { Cookie: cookies[0] }
      })
    );
    expect(stateRes.status).toBe(200);
    const stateBody = await stateRes.json();
    expect(stateBody.room.players.length).toBe(6);
    const p1 = stateBody.room.players.find((p) => p.id === "slsj23002");
    const p2 = stateBody.room.players.find((p) => p.id === "slsj23004");
    expect(p1.streak).toBe(24);
    expect(p1.meta.vipDonors).toBe(3);
    expect(p2.roundStatus).toBe("missed");
    expect(p2.meta.goofyParts).toEqual(["rubber_duck_skull"]);

    // Host advances question with totalQuestions: 25
    const advRes = await exports.default.fetch(
      new Request(`${ORIGIN}/api/mp/action`, {
        method: "POST",
        headers: { Cookie: cookies[0], "Content-Type": "application/json" },
        body: JSON.stringify({ roomCode, advanceQuestion: true, totalQuestions: 25 })
      })
    );
    expect(advRes.status).toBe(200);
    const advBody = await advRes.json();
    expect(advBody.room.questionIndex).toBe(1);
  });

  it("supports non-punishing Speed Bonus, Combo Fever 2x, deterministic Field Events, and Solo Goofy Parts with re-excavation cleanup", () => {
    // Non-punishing Speed Excavation Bonus tiers
    expect(computeSpeedBonus(2.5).bonusPoints).toBe(75);
    expect(computeSpeedBonus(7.5).bonusPoints).toBe(45);
    expect(computeSpeedBonus(12).bonusPoints).toBe(20);
    expect(computeSpeedBonus(25).bonusPoints).toBe(0);
    expect(computeSpeedBonus(25).feverGain).toBe(20);

    // Deterministic Field Events across Solo & Multiplayer
    expect(getFieldEventForQuestion(4)?.id).toBe("amber_surge");
    expect(getFieldEventForQuestion(6)?.id).toBe("fossil_bandit");
    expect(getFieldEventForQuestion(9)?.id).toBe("critic_visit");
    expect(getFieldEventForQuestion(1)).toBeNull();

    // Combo Fever charges on fast answers and activates 2x multiplier
    const gs = new GameState();
    gs.startSolo({ preserveOutcomes: false });
    const q1 = gs.currentQuestion;
    const r1 = gs.evaluateSelection(q1.answerIndex, 0, 0, { elapsedSec: 3 });
    expect(r1.speedBonus).toBe(75);
    expect(gs.feverCharge).toBe(35);
    expect(gs.isFeverActive).toBe(false);

    gs.advanceDeck();
    const r2 = gs.evaluateSelection(gs.currentQuestion.answerIndex, 0, 0, { elapsedSec: 3 });
    expect(gs.feverCharge).toBe(70);

    gs.advanceDeck();
    const r3 = gs.evaluateSelection(gs.currentQuestion.answerIndex, 0, 0, { elapsedSec: 3 });
    expect(r3.feverActivated).toBe(true);
    expect(r3.feverMultiplier).toBe(2);
    expect(gs.isFeverActive).toBe(true);

    // Q4 is Golden Amber Surge + Fever 2x
    gs.advanceDeck();
    const q4 = gs.currentQuestion;
    expect(q4.id).toBe(4);
    const r4 = gs.evaluateSelection(q4.answerIndex, 0, 0, { elapsedSec: 4 });
    expect(r4.event?.id).toBe("amber_surge");
    expect(r4.eventBonus).toBe(150);
    expect(r4.feverMultiplier).toBe(2);

    // Solo miss resets Fever and glues a Goofy Part onto Wing 1
    gs.advanceDeck();
    const q5 = gs.currentQuestion;
    const wrongIdx = (q5.answerIndex + 1) % 4;
    const r5 = gs.evaluateSelection(wrongIdx, 0, 0, { elapsedSec: 8 });
    expect(r5.isCorrect).toBe(false);
    expect(r5.goofyPart).toBeTruthy();
    expect(gs.isFeverActive).toBe(false);
    expect(gs.feverCharge).toBe(0);
    expect(gs.getWingGoofyParts(WINGS[0])).toEqual([r5.goofyPart.id]);

    // Re-excavating Q5 and answering correctly removes the Goofy Part
    gs.startSolo({ preserveOutcomes: true, questionIdFilter: [q5.id] });
    gs.evaluateSelection(q5.answerIndex, 0, 0, { elapsedSec: 4 });
    expect(gs.getWingGoofyParts(WINGS[0])).toEqual([]);
    expect(gs.questionOutcomes[q5.id]).toBe("correct");
  });
});
