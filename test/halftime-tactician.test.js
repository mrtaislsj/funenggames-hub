import { env, exports } from "cloudflare:workers";
import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import { GAMES_BY_FOLDER } from "../lib/catalog.js";
import { WENDY_MATCH } from "../public/halftime-tactician/data/match_wendy_letter.js";
import { MatchFSM, STATES, isTrueFalseQuestion } from "../public/halftime-tactician/js/core/MatchFSM.js";
import { applyRosterUpgrade, getRosterStats } from "../public/halftime-tactician/js/core/RosterMath.js";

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
  "css/stadium-tokens.css",
  "css/tactical-layout.css",
  "css/stadium-fx.css",
  "css/accessibility.css",
  "data/match_wendy_letter.js",
  "js/main.js",
  "js/core/RosterMath.js",
  "js/core/AntiSpamClock.js",
  "js/core/MatchFSM.js",
  "js/core/TacticianStore.js",
  "js/audio/StadiumAudio.js",
  "js/render/TacticianSpriteAtlas.js",
  "js/render/StadiumStageCanvas.js",
  "js/render/TacticalRadarCanvas.js",
  "js/render/VfxEngine.js",
  "js/render/ScoutingReportReader.js",
  "js/ui/LockerRoomBay.js",
  "js/ui/PlayCallClipboard.js",
  "js/ui/RosterStrip.js",
  "js/ui/PostMatchDossier.js"
];

describe("Halftime Tactician (P.3 32-Bit Sports & Esports Strategy Reading RPG)", () => {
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
        // Ignore tables not yet created
      }
    }
  });

  it("registers halftime-tactician under P.3 (3A) English Reading and serves all 22 assets with ZERO SVG and ZERO Unicode emojis", async () => {
    const entry = GAMES_BY_FOLDER["halftime-tactician"];
    expect(entry).toBeDefined();
    expect(entry.tag).toBe("P.3");
    expect(entry.classLevel).toBe("3A");
    expect(entry.subject).toBe("English");
    expect(entry.track).toBe("Reading");

    const cookie3A = await loginAs("slsj23003", "20160601");
    const cookie4A = await loginAs("slsj23002", "20160512");

    for (const cookie of [cookie3A, cookie4A]) {
      const pageRes = await exports.default.fetch(
        new Request(`${ORIGIN}/halftime-tactician/`, {
          headers: { Cookie: cookie, Accept: "text/html" }
        })
      );
      expect(pageRes.status).toBe(200);
      const html = await pageRes.text();
      expect(html).toContain('data-game="halftime-tactician"');
      expect(html).toContain("/hub-bridge.js");
    }

    const emojiRegex = /\p{Extended_Pictographic}/u;
    for (const relPath of GAME_ASSET_PATHS) {
      const res = await exports.default.fetch(
        new Request(`${ORIGIN}/halftime-tactician/${relPath}`, {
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

  it("preserves Wendy's letter verbatim and maps all 9 P.3 Reading MC questions accurately", () => {
    const allSentences = WENDY_MATCH.paragraphs.flatMap((p) => p.sentences.map((s) => s.text));
    expect(allSentences).toEqual([
      "Dear Aunt,",
      "My brother Alan has many toys, like balls, toy cars and teddy bears.",
      "Mum's friend gave him a robot yesterday.",
      "Alan loves eating cakes, bread and fruit, but not ice cream!",
      "He always makes funny noises because he is learning to speak.",
      "It makes me laugh.",
      "Mum cooked in the kitchen today.",
      "She told me to play with Alan.",
      "When I ate ice cream, Alan pulled my arm.",
      "I dropped my ice cream onto his coat.",
      "He got dirty, so Mum changed his coat, T-shirt and trousers.",
      "I had to clean the floor.",
      "Sometimes he wears Dad's shoes and walks around.",
      "He always falls because the shoes are too big, but he never cries.",
      "Alan is naughty, but I love him.",
      "Love,",
      "Wendy"
    ]);

    expect(WENDY_MATCH.questions).toHaveLength(9);
    expect(WENDY_MATCH.questions.map((q) => q.correctIndex)).toEqual([1, 1, 3, 0, 2, 0, 1, 2, 3]);
    expect(isTrueFalseQuestion(WENDY_MATCH.questions[7])).toBe(true);
    expect(isTrueFalseQuestion(WENDY_MATCH.questions[8])).toBe(true);
  });

  it("enforces Whistle Lock on Q1-Q7, triggers Playmaker 2-option elimination on 2 consecutive first-tap finds, and auto-unlocks True/False Q8-Q9", () => {
    const fsm = new MatchFSM();
    let now = 20000;
    const startSnap = fsm.startMatch(WENDY_MATCH, { playmaker: 1, striker: 1, captain: 0, analyst: 0 });
    expect(startSnap.state).toBe(STATES.WHISTLE_LOCKED);

    // Premature MC attempt on Q1 is blocked by Whistle Lock
    const blockedQ1 = fsm.attemptPlayCall(1, now);
    expect(blockedQ1.blocked).toBe(true);
    expect(blockedQ1.reason).toBe("whistle_locked");

    // Q1 first-tap evidence find ('s1' -> 'Dear Aunt,') charges Playmaker 1/2
    const tapQ1 = fsm.tapSentence("s1", now + 100);
    expect(tapQ1.valid).toBe(true);
    expect(tapQ1.wasFirstTap).toBe(true);
    expect(tapQ1.playmakerActivated).toBe(false);
    expect(tapQ1.snapshot.playmakerCharge).toBe(1);
    expect(fsm.attemptPlayCall(1, now + 200).correct).toBe(true);

    // Q2 consecutive first-tap evidence find ('s3') triggers Playmaker Vision Split -> eliminates 2 wrong options!
    now += 1500;
    const tapQ2 = fsm.tapSentence("s3", now);
    expect(tapQ2.valid).toBe(true);
    expect(tapQ2.wasFirstTap).toBe(true);
    expect(tapQ2.playmakerActivated).toBe(true);
    expect(tapQ2.eliminatedByPlaymaker).toHaveLength(2);
    expect(tapQ2.eliminatedByPlaymaker).not.toContain(1);
    expect(tapQ2.snapshot.eliminatedIndices).toHaveLength(2);
    expect(fsm.attemptPlayCall(1, now + 150).correct).toBe(true);

    // Q3: Wrong tap burns 1 Timeout + Play-Clock and locks clipboard for 2000ms while crowd boos
    now += 2000;
    const badTap = fsm.tapSentence("s15", now);
    expect(badTap.valid).toBe(false);
    expect(badTap.booTriggered).toBe(true);
    expect(badTap.timeoutBurned).toBe(1);
    expect(badTap.clockDrain).toBe(14);
    expect(badTap.booMs).toBe(2000);
    expect(badTap.snapshot.timeouts).toBe(2);
    expect(badTap.snapshot.playClock).toBe(86);

    // Tapping during the 2-second crowd-boo lockout is blocked
    expect(fsm.tapSentence("s4", now + 800).booLocked).toBe(true);

    // After 2.0 seconds, tapping s4 unlocks Q3 (and answerStreak hits 3 -> Striker Momentum Surge activates!)
    now += 2100;
    expect(fsm.tapSentence("s4", now).unlocked).toBe(true);
    const ansQ3 = fsm.attemptPlayCall(3, now + 100);
    expect(ansQ3.correct).toBe(true);
    expect(ansQ3.strikerActivated).toBe(true);

    // Clear Q4 ('s5' -> 0), Q5 ('s8' pronoun link highlights both s7 & s8 -> 2), Q6 ('s10' -> 0), Q7 ('s13' -> 1)
    now += 1500;
    expect(fsm.tapSentence("s5", now).unlocked).toBe(true);
    expect(fsm.attemptPlayCall(0, now + 100).correct).toBe(true);

    now += 1500;
    const tapQ5 = fsm.tapSentence("s8", now);
    expect(tapQ5.unlocked).toBe(true);
    expect(tapQ5.snapshot.foundSentenceIds).toEqual(["s7", "s8"]);
    expect(fsm.attemptPlayCall(2, now + 100).correct).toBe(true);

    now += 1500;
    expect(fsm.tapSentence("s10", now).unlocked).toBe(true);
    expect(fsm.attemptPlayCall(0, now + 100).correct).toBe(true);

    now += 1500;
    expect(fsm.tapSentence("s13", now).unlocked).toBe(true);
    expect(fsm.attemptPlayCall(1, now + 100).correct).toBe(true);

    // Q8 ("Which of the following is true?") MUST be auto-unlocked with NO evidence tap required!
    expect(isTrueFalseQuestion(fsm.currentQuestion)).toBe(true);
    expect(fsm.state).toBe(STATES.CLIPBOARD_OPEN);
    expect(fsm.getSnapshot().whistleLocked).toBe(false);

    // Tapping a sentence during Q8 is a zero-penalty reference bookmark
    const clockBeforeBookmark = fsm.antiSpam.playClock;
    const bm = fsm.tapSentence("s11", now + 300);
    expect(bm.referenceBookmark).toBe(true);
    expect(fsm.antiSpam.playClock).toBe(clockBeforeBookmark);
    expect(fsm.attemptPlayCall(2, now + 450).correct).toBe(true);

    // Q9 ("Which of the following is NOT true?") MUST also be auto-unlocked with NO evidence tap required!
    expect(isTrueFalseQuestion(fsm.currentQuestion)).toBe(true);
    expect(fsm.state).toBe(STATES.CLIPBOARD_OPEN);
    const finalPlay = fsm.attemptPlayCall(3, now + 600);
    expect(finalPlay.correct).toBe(true);
    expect(finalPlay.completedMatch).toBe(true);
    expect(fsm.state).toBe(STATES.POST_MATCH);

    const report = fsm.getBoxScoreReport();
    expect(report.comebackWon).toBe(true);
    expect(report.homeScore).toBeGreaterThan(report.awayScore);
    expect(report.grade).toBe("A");
  });

  it("recruits and upgrades squad athletes in RosterMath and awards Hub points via /api/points", async () => {
    let roster = { playmaker: 1, striker: 1, captain: 0, analyst: 0 };
    let credits = 900;

    // Recruit and max Captain Tariq (Lv 0 -> 3) and Analyst Sora (Lv 0 -> 2)
    for (let i = 0; i < 3; i += 1) {
      const r = applyRosterUpgrade(roster, credits, "captain");
      expect(r.ok).toBe(true);
      roster = r.roster;
      credits = r.credits;
    }
    for (let i = 0; i < 2; i += 1) {
      const r = applyRosterUpgrade(roster, credits, "analyst");
      expect(r.ok).toBe(true);
      roster = r.roster;
      credits = r.credits;
    }

    const stats = getRosterStats(roster);
    expect(stats.maxTimeouts).toBe(4);
    expect(stats.maxPlayClock).toBe(120);
    expect(stats.clockPenaltyScale).toBe(0.5);
    expect(stats.booDurationMs).toBe(1300);
    expect(stats.clutchSaveAvailable).toBe(true);
    expect(stats.scanCharges).toBe(3);
    expect(stats.cutCharges).toBe(2);
    expect(stats.breatherCharges).toBe(1);

    // Verify authenticated 3A student earns Hub points for halftime-tactician
    const cookie3A = await loginAs("slsj23003", "20160601");
    const ptsRes = await exports.default.fetch(
      new Request(`${ORIGIN}/api/points`, {
        method: "POST",
        headers: {
          Cookie: cookie3A,
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          game: "halftime-tactician",
          points: 32,
          score: 520,
          runId: "halftime-tactician-test-run-001",
          kind: "complete"
        })
      })
    );
    expect(ptsRes.status).toBe(200);
    const ptsBody = await ptsRes.json();
    expect(ptsBody.ok).toBe(true);
  });
});
