import { env, exports } from "cloudflare:workers";
import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import { GAMES_BY_FOLDER } from "../lib/catalog.js";
import { CHRONO_ITINERARIES, GRAMMAR_TAGS } from "../public/chrono-travel-agency/data/itineraries_p3.js";
import { AgencyFSM, STATES } from "../public/chrono-travel-agency/js/core/AgencyFSM.js";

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
  "manifest.json",
  "css/chrono-tokens.css",
  "css/chrono-layout.css",
  "css/chrono-fx.css",
  "css/accessibility.css",
  "data/itineraries_p3.js",
  "js/main.js",
  "js/core/AgencyFSM.js",
  "js/core/AgencyStore.js",
  "js/audio/ChronoAudio.js",
  "js/render/ChronoSpriteAtlas.js",
  "js/render/ChronoBgCanvas.js",
  "js/render/DeskStageCanvas.js",
  "js/render/ChronoVfxEngine.js",
  "js/ui/LobbyView.js",
  "js/ui/ItineraryPanel.js",
  "js/ui/ShiftDebriefView.js"
];

describe("Chrono-Travel Agency (P.3 32-Bit Customer Service Sim - Tenses & Recipe Steps)", () => {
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
         ('slsj23002', '20160512', 'Alice', 'Alice Chan', '4A', 2, 'student', 120)`
    ).run();

    for (const tbl of ["score_logs", "game_progress", "login_attempts"]) {
      try {
        await env.DB.prepare(`DELETE FROM ${tbl}`).run();
      } catch {
        // Ignore tables not yet initialized
      }
    }
  });

  it("registers chrono-travel-agency under P.3 (3A) English Grammar & Tenses and serves all 18 assets with ZERO SVG and ZERO Unicode emojis", async () => {
    const entry = GAMES_BY_FOLDER["chrono-travel-agency"];
    expect(entry).toBeDefined();
    expect(entry.title).toBe("P.3 Exam 2 Tenses");
    expect(entry.tag).toBe("P.3");
    expect(entry.classLevel).toBe("3A");
    expect(entry.subject).toBe("English");
    expect(entry.track).toBe("Grammar & Tenses");

    const cookie3A = await loginAs("slsj23003", "20160601");
    const cookie4A = await loginAs("slsj23002", "20160512");

    for (const cookie of [cookie3A, cookie4A]) {
      const pageRes = await exports.default.fetch(
        new Request(`${ORIGIN}/chrono-travel-agency/`, {
          headers: { Cookie: cookie, Accept: "text/html" }
        })
      );
      expect(pageRes.status).toBe(200);
      const html = await pageRes.text();
      expect(html).toContain('data-game="chrono-travel-agency"');
      expect(html).toContain("/hub-bridge.js");
    }

    const emojiRegex = /\p{Extended_Pictographic}/u;
    for (const relPath of GAME_ASSET_PATHS) {
      const res = await exports.default.fetch(
        new Request(`${ORIGIN}/chrono-travel-agency/${relPath}`, {
          headers: { Cookie: cookie3A }
        })
      );
      expect(res.status, `Asset failed: ${relPath}`).toBe(200);
      const text = await res.text();
      expect(text.toLowerCase(), `Forbidden SVG found in ${relPath}`).not.toContain("<svg");
      expect(text.toLowerCase(), `Forbidden SVG MIME found in ${relPath}`).not.toContain("image/svg");
      expect(text.toLowerCase(), `Forbidden SVG namespace in ${relPath}`).not.toContain("w3.org/2000/svg");
      expect(emojiRegex.test(text), `Forbidden Unicode emoji found in ${relPath}`).toBe(false);
    }
  });

  it("validates all 20 P.3 Tenses & Recipe Steps itineraries, exact answer keys (1B..20B), and explanations", () => {
    expect(CHRONO_ITINERARIES).toHaveLength(20);
    expect(CHRONO_ITINERARIES.map((item) => item.correctIndex)).toEqual([
      1, 2, 1, 2, 1,
      2, 2, 2, 3, 1,
      2, 2, 2, 1, 2,
      1, 2, 2, 3, 1
    ]);
    expect(CHRONO_ITINERARIES.map((item) => item.answer)).toEqual([
      "reads",
      "are playing",
      "does not",
      "is sleeping",
      "washes",
      "is baking",
      "Does",
      "cries",
      "is playing",
      "wash",
      "is swimming",
      "do not",
      "are",
      "goes",
      "is not raining",
      "likes",
      "am doing",
      "Do",
      "spread",
      "drinks"
    ]);

    for (const item of CHRONO_ITINERARIES) {
      expect(item.options).toHaveLength(4);
      expect(item.options[item.correctIndex]).toBe(item.answer);
      expect(item.sentence).toContain("______");
      expect(GRAMMAR_TAGS).toContain(item.grammarTag);
      expect(item.explanation.length).toBeGreaterThan(25);
      expect(item.explanation.toLowerCase()).toContain(item.answer.toLowerCase());
    }
  });

  it("handles client patience drain, paused explanations, CLEARED tip combos, PARADOX holds, and patience timeouts", () => {
    const fsm = new AgencyFSM();
    fsm.startShift({ difficultyId: "agent", filterId: "all" });
    expect(fsm.state).toBe(STATES.ACTIVE_CLIENT);
    expect(fsm.patienceSec).toBe(20);

    // Client 1 (correct is 1 'reads'): tick 3s -> clear pass -> combo 1 (1x)
    fsm.tick(3);
    expect(fsm.patienceSec).toBe(17);
    const clear1 = fsm.submitOption(1);
    expect(clear1.ok).toBe(true);
    expect(clear1.correct).toBe(true);
    expect(clear1.stampStatus).toBe("CLEARED");
    expect(clear1.tipCombo).toBe(1);
    expect(clear1.tipEarned).toBeGreaterThan(0);
    expect(fsm.state).toBe(STATES.EXPLANATION_PAUSE);
    expect(clear1.record.explanation).toContain("daily habit");

    // Patience timer MUST stay paused during EXPLANATION_PAUSE
    const paused = fsm.tick(15);
    expect(paused.ticked).toBe(false);
    expect(fsm.patienceSec).toBe(17);

    // Advance to Client 2 (correct is 2 'are playing') -> clear pass -> combo 2 (2x multiplier!)
    fsm.nextClient();
    expect(fsm.state).toBe(STATES.ACTIVE_CLIENT);
    expect(fsm.patienceSec).toBe(20);
    const clear2 = fsm.submitOption(2);
    expect(clear2.correct).toBe(true);
    expect(clear2.tipCombo).toBe(2);
    expect(clear2.comboMultiplier).toBe(2);

    // Advance to Client 3 (correct is 1 'does not'; pick wrong 0 'do not') -> PARADOX resets combo
    fsm.nextClient();
    const wrong3 = fsm.submitOption(0);
    expect(wrong3.correct).toBe(false);
    expect(wrong3.stampStatus).toBe("PARADOX");
    expect(wrong3.tipCombo).toBe(0);
    expect(fsm.missedItineraries).toHaveLength(1);

    // Advance to Client 4 -> burn all 20s patience -> EXPIRED timeout pauses for explanation
    fsm.nextClient();
    const timeout4 = fsm.tick(25);
    expect(timeout4.expired).toBe(true);
    expect(fsm.state).toBe(STATES.EXPLANATION_PAUSE);
    expect(timeout4.outcome.stampStatus).toBe("EXPIRED");
    expect(timeout4.outcome.record.explanation).toContain("Grandpa");
    expect(fsm.missedItineraries).toHaveLength(2);
  });

  it("completes all 20 client itineraries for S-grade debrief and awards Hub Coins via /api/points", async () => {
    const fsm = new AgencyFSM();
    fsm.startShift({ difficultyId: "agent", filterId: "all" });

    for (let i = 0; i < CHRONO_ITINERARIES.length; i++) {
      fsm.tick(1.5);
      const ansIdx = CHRONO_ITINERARIES[i].correctIndex;
      const res = fsm.submitOption(ansIdx);
      expect(res.correct).toBe(true);
      expect(res.stampStatus).toBe("CLEARED");
      const next = fsm.nextClient();
      if (i < CHRONO_ITINERARIES.length - 1) {
        expect(next.completed).toBe(false);
      } else {
        expect(next.completed).toBe(true);
      }
    }

    expect(fsm.state).toBe(STATES.SHIFT_COMPLETE);
    const report = fsm.getDebriefReport();
    expect(report.grade).toBe("S");
    expect(report.accuracyPct).toBe(100);
    expect(report.maxTipCombo).toBe(20);
    expect(report.missedItineraries).toHaveLength(0);
    expect(report.coinsEarned).toBeGreaterThanOrEqual(8);
    expect(report.coinsEarned).toBeLessThanOrEqual(65);

    const cookie3A = await loginAs("slsj23003", "20160601");
    const ptsRes = await exports.default.fetch(
      new Request(`${ORIGIN}/api/points`, {
        method: "POST",
        headers: {
          Cookie: cookie3A,
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          game: "chrono-travel-agency",
          points: report.coinsEarned,
          score: report.finalScore,
          runId: "chrono-travel-agency-test-run-001",
          kind: "complete"
        })
      })
    );
    expect(ptsRes.status).toBe(200);
    const ptsBody = await ptsRes.json();
    expect(ptsBody.ok).toBe(true);
    expect(ptsBody.points).toBeGreaterThan(80);
  });
});
