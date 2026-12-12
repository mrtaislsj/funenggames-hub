import { env, exports } from "cloudflare:workers";
import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import { GAMES_BY_FOLDER, GAMES_CATALOG } from "../lib/catalog.js";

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

describe("P.3 Dictation 5: Chronicle Crossing hub integration & asset constraints", () => {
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
      env.DB.prepare("DROP TABLE IF EXISTS login_attempts")
    ]);
    await env.DB.prepare("DELETE FROM users").run();
    await env.DB.prepare(
      `INSERT INTO users (login_id, password, display_name, full_name, class, class_number, role, points)
       VALUES
         ('slsj23003', '20160601', 'Bob', 'Bob Lee', '3A', 5, 'student', 80),
         ('slsj23002', '20160512', 'Alice', 'Alice Chan', '4A', 2, 'student', 120)`
    ).run();
  });

  it("registers p3-dictation-5 under P.3 English with track 'Dictation'", () => {
    const entry = GAMES_BY_FOLDER["p3-dictation-5"];
    expect(entry).toBeDefined();
    expect(entry).toMatchObject({
      folder: "p3-dictation-5",
      tag: "P.3",
      classLevel: "3A",
      subject: "English",
      track: "Dictation"
    });
    expect(GAMES_CATALOG.some((g) => g.folder === "p3-dictation-5" && g.track === "Dictation")).toBe(true);
  });

  it("exposes p3-dictation-5 to Class 3A students and credits performance coins to their account", async () => {
    const cookie = await loginAs("slsj23003", "20160601");

    const hubRes = await exports.default.fetch(
      new Request(`${ORIGIN}/api/hub`, { headers: { Cookie: cookie } })
    );
    expect(hubRes.status).toBe(200);
    const hubData = await hubRes.json();
    const gameCard = hubData.games.find((g) => g.folder === "p3-dictation-5");
    expect(gameCard).toBeDefined();
    expect(gameCard.accessible).toBe(true);
    expect(gameCard.track).toBe("Dictation");

    const beforePts = hubData.user.points;

    // Submit a 96% accuracy completion run requesting 30 performance coins
    const ptsRes = await exports.default.fetch(
      new Request(`${ORIGIN}/api/points`, {
        method: "POST",
        headers: {
          Cookie: cookie,
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          game: "p3-dictation-5",
          points: 30,
          score: 4850,
          runId: "p3-dictation-5-complete-test-1",
          kind: "complete"
        })
      })
    );
    expect(ptsRes.status).toBe(200);
    const ptsData = await ptsRes.json();
    expect(ptsData.ok).toBe(true);
    const expectedAward = ptsData.dailyQuestBonus ? 60 : 30;
    expect(ptsData.pointsAwarded).toBe(expectedAward);
    expect(ptsData.points).toBe(beforePts + expectedAward);

    // Verify completion progress is persisted for Bob
    const hubAfter = await (
      await exports.default.fetch(new Request(`${ORIGIN}/api/hub`, { headers: { Cookie: cookie } }))
    ).json();
    const updatedCard = hubAfter.games.find((g) => g.folder === "p3-dictation-5");
    expect(updatedCard.completed).toBe(true);
    expect(updatedCard.bestScore).toBe(4850);
  });

  it("serves /p3-dictation-5/index.html with zero SVGs, zero external images, zero emojis, and exact Stage 1 dictation content", async () => {
    const cookie = await loginAs("slsj23003", "20160601");
    const pageRes = await exports.default.fetch(
      new Request(`${ORIGIN}/p3-dictation-5/index.html`, {
        headers: { Cookie: cookie, Accept: "text/html" }
      })
    );
    expect(pageRes.status).toBe(200);
    const html = await pageRes.text();

    // Worker injects hub bar bridge cleanly
    expect(html).toContain('id="funeng-hub-bar" data-game="p3-dictation-5"');

    // 1. Zero SVGs
    expect(html.toLowerCase()).not.toContain("<svg");
    expect(html.toLowerCase()).not.toContain("image/svg");

    // 2. Zero External Images
    expect(html).not.toMatch(/\.(png|jpg|jpeg|gif|webp)\b/i);

    // 3. Zero Unicode Emojis (entire served HTML is strictly printable ASCII)
    expect(/[^\x09\x0A\x0D\x20-\x7E]/.test(html)).toBe(false);

    // 4. Required architecture classes
    for (const cls of [
      "class PixelArtAtlas",
      "class SoundEngine",
      "class SpeechController",
      "class StageParser",
      "class ParticleSystem",
      "class BridgeGame",
      "class UIManager"
    ]) {
      expect(html).toContain(cls);
    }

    // 5. Exact Stage 1 passage sentences & all required target words
    expect(html).toContain("Stage 1: Peter's Story");
    expect(html).toContain("This is Peter. He is in the Football Team.");
    expect(html).toContain("He learns to be hard-working. Thanks to the coach and the teachers!");
    expect(html).toContain("I was tired so I didn't study for the English test. I need to be hard-working too like Peter.");

    const requiredTargets = [
      "Football", "Team", "Weak", "lazy", "was", "weak", "fat", "short", "only",
      "drinks", "exercise", "every", "tall", "strong", "learns", "hard-working", "Thanks",
      "coach", "teachers", "did", "yesterday", "watched", "movie", "parents", "tired",
      "didn't", "study", "English", "test", "need"
    ];
    for (const word of requiredTargets) {
      expect(html).toContain(`"${word}"`);
    }
  });

  it("registers p4-dictation-5 under P.4 English with track 'Dictation', awards 4A coins, and enforces asset rules", async () => {
    const entry = GAMES_BY_FOLDER["p4-dictation-5"];
    expect(entry).toMatchObject({
      folder: "p4-dictation-5",
      tag: "P.4",
      classLevel: "4A",
      subject: "English",
      track: "Dictation"
    });

    const cookie = await loginAs("slsj23002", "20160512");
    const pageRes = await exports.default.fetch(
      new Request(`${ORIGIN}/p4-dictation-5/index.html`, {
        headers: { Cookie: cookie, Accept: "text/html" }
      })
    );
    expect(pageRes.status).toBe(200);
    const html = await pageRes.text();

    expect(html).toContain('id="funeng-hub-bar" data-game="p4-dictation-5"');
    expect(html.toLowerCase()).not.toContain("<svg");
    expect(html.toLowerCase()).not.toContain("image/svg");
    expect(html).not.toMatch(/\.(png|jpg|jpeg|gif|webp)\b/i);
    expect(/[^\x09\x0A\x0D\x20-\x7E]/.test(html)).toBe(false);

    expect(html).toContain("P.4 Dictation 5");
    expect(html).toContain("When I started school, I was six.");
    expect(html).toContain("When Jenny was three years old, she got dressed by herself for a party.");
    for (const phrase of [
      "by ourselves",
      "by themselves",
      "teddy bear",
      "found out",
      "years old",
      "got dressed",
      "by herself"
    ]) {
      expect(html).toContain(`"${phrase}"`);
    }

    const ptsRes = await exports.default.fetch(
      new Request(`${ORIGIN}/api/points`, {
        method: "POST",
        headers: { Cookie: cookie, "Content-Type": "application/json" },
        body: JSON.stringify({
          game: "p4-dictation-5",
          points: 30,
          score: 5120,
          runId: "p4-dictation-5-complete-test-1",
          kind: "complete"
        })
      })
    );
    expect(ptsRes.status).toBe(200);
    const ptsData = await ptsRes.json();
    expect(ptsData.ok).toBe(true);
    expect(ptsData.pointsAwarded).toBeGreaterThanOrEqual(30);
  });
});
