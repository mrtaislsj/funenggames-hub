import { env, exports } from "cloudflare:workers";
import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import { GAMES_BY_FOLDER } from "../lib/catalog.js";
import { CLEVER_MOUSE_MISSION } from "../public/starport-tower-9/data/mission_clever_mouse.js";
import { applyUpgradePurchase, getPromotionRank, getUpgradeStats } from "../public/starport-tower-9/js/core/PromotionMath.js";
import { STATES, TowerFSM, isTrueFalseQuestion } from "../public/starport-tower-9/js/core/TowerFSM.js";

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
  "css/starport-tokens.css",
  "css/dispatch-layout.css",
  "css/comms-fx.css",
  "css/accessibility.css",
  "data/mission_clever_mouse.js",
  "js/main.js",
  "js/core/TowerFSM.js",
  "js/core/AirspaceAntiSpam.js",
  "js/core/PromotionMath.js",
  "js/core/TowerStore.js",
  "js/audio/TowerAudio.js",
  "js/render/StarportSpriteAtlas.js",
  "js/render/OrbitalStageCanvas.js",
  "js/render/RadarScopeCanvas.js",
  "js/render/VfxEngine.js",
  "js/render/ManifestReader.js",
  "js/ui/TowerHubBay.js",
  "js/ui/CommsSwitchDeck.js",
  "js/ui/TowerToolBar.js",
  "js/ui/FlightAuditDossier.js"
];

describe("Starport Tower 9 (P.3 32-Bit Sci-Fi Air Traffic & Cargo Control Reading RPG)", () => {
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

  it("registers starport-tower-9 under P.3 (3A) English Reading and serves all 22 assets with ZERO SVG and ZERO Unicode emojis", async () => {
    const entry = GAMES_BY_FOLDER["starport-tower-9"];
    expect(entry).toBeDefined();
    expect(entry.tag).toBe("P.3");
    expect(entry.classLevel).toBe("3A");
    expect(entry.subject).toBe("English");
    expect(entry.track).toBe("Reading");

    const cookie3A = await loginAs("slsj23003", "20160601");
    const cookie4A = await loginAs("slsj23002", "20160512");

    for (const cookie of [cookie3A, cookie4A]) {
      const pageRes = await exports.default.fetch(
        new Request(`${ORIGIN}/starport-tower-9/`, {
          headers: { Cookie: cookie, Accept: "text/html" }
        })
      );
      expect(pageRes.status).toBe(200);
      const html = await pageRes.text();
      expect(html).toContain('data-game="starport-tower-9"');
      expect(html).toContain("/hub-bridge.js");
    }

    const emojiRegex = /\p{Extended_Pictographic}/u;
    for (const relPath of GAME_ASSET_PATHS) {
      const res = await exports.default.fetch(
        new Request(`${ORIGIN}/starport-tower-9/${relPath}`, {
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

  it("preserves the exact 'A Clever Mouse' passage and all 10 curriculum questions verbatim", () => {
    expect(CLEVER_MOUSE_MISSION.title).toBe("A Clever Mouse");
    const allSentences = CLEVER_MOUSE_MISSION.paragraphs.flatMap((p) => p.sentences.map((s) => s.text));
    expect(allSentences).toEqual([
      "In the forest, Leo the lion and Tim the tiger sometimes fight.",
      "They throw bananas and tomatoes near the river.",
      "They also break houses.",
      "Many animals are sad because they have no place to live.",
      "But no one can stop Leo and Tim.",
      "The elephant, bear and monkey are afraid to talk to them, but Mary the mouse is not.",
      "The animals ask Mary to help.",
      'Mary gives Leo chocolates and says, "Tim gives them to you. He wants to be friends with you. Please come to the party at the beach tomorrow."',
      "Then Mary gives Tim cookies and says the same thing.",
      "The next day, all the animals come to the party.",
      "When Leo meets Tim, they laugh and shake hands.",
      "They don't fight again.",
      "All animals smile and clap.",
      'They praise Mary for her good job and say, "You are clever!".'
    ]);

    expect(CLEVER_MOUSE_MISSION.questions).toHaveLength(11);
    const expectedPrompts = [
      "Leo and Tim break ______ when they fight.",
      "Why are many animals sad?",
      "Which animal is not afraid of Leo and Tim?",
      "The word 'them' refers to ______.",
      "Where is the party?",
      "What does Mary give Tim?",
      "When Leo and Tim meet at the party, they ______.",
      "The word 'praise' means ______.",
      "Which of the following is true?",
      "Which of the following is NOT true?"
    ];
    expect(CLEVER_MOUSE_MISSION.questions.slice(0, 10).map((q) => q.prompt)).toEqual(expectedPrompts);
    expect(CLEVER_MOUSE_MISSION.questions.map((q) => q.correctIndex)).toEqual([3, 2, 3, 0, 0, 1, 0, 2, 2, 3, 0]);
  });

  it("enforces Comms Switch locks on Q1-Q8, 2-second Radio Squelch on wrong taps, Ship Diversion on wrong MC, auto-unlocks True/False Q9-Q10, and runs Stage 11 Multi-Bay Rush Hour", () => {
    const fsm = new TowerFSM();
    let now = 20000;
    const startSnap = fsm.startShift(CLEVER_MOUSE_MISSION, { squelch: 1, radar: 1, clamps: 1 }, now);
    expect(startSnap.state).toBe(STATES.MANIFEST_SCAN);

    // Q1: Attempting MC before tapping evidence is blocked by the Comms Switch
    const blocked = fsm.attemptClearance(3, now + 50);
    expect(blocked.blocked).toBe(true);
    expect(blocked.reason).toBe("COMMS_SWITCH_LOCKED");

    // Wrong manifest line tap spikes Airspace Congestion and triggers a 2.0-second Radio Squelch Lockout
    now += 1000;
    const wrongTap = fsm.tapSentence("s10", now);
    expect(wrongTap.valid).toBe(false);
    expect(wrongTap.congestionSpike).toBe(18);
    expect(wrongTap.squelchMs).toBe(2000);
    expect(wrongTap.snapshot.congestion).toBe(18);

    // Tapping during the 2-second radio squelch lockout is blocked
    const duringSquelch = fsm.tapSentence("s3", now + 900);
    expect(duringSquelch.squelchLocked).toBe(true);

    // After 2.0 seconds, gentle nudge on s1 does NOT trigger squelch, and tapping s3 unlocks Q1
    now += 2100;
    const nudge = fsm.tapSentence("s1", now);
    expect(nudge.gentleNudge).toBe(true);
    expect(fsm.antiSpam.isSquelchActive(now + 50)).toBe(false);

    const unlockQ1 = fsm.tapSentence("s3", now + 100);
    expect(unlockQ1.valid).toBe(true);
    expect(unlockQ1.allFound).toBe(true);
    expect(unlockQ1.snapshot.state).toBe(STATES.COMMS_OPEN);

    // Rushing a wrong MC command diverts the ship and drops Safety Rating
    const diversion = fsm.attemptClearance(1, now + 150);
    expect(diversion.correct).toBe(false);
    expect(diversion.shipDiverted).toBe(true);
    expect(diversion.snapshot.safetyRating).toBeLessThan(100);

    // Correct MC command clears Q1
    const ansQ1 = fsm.attemptClearance(3, now + 800);
    expect(ansQ1.correct).toBe(true);

    // Clear Q2 through Q8 via exact evidence taps
    const q2To8 = [
      ["s4", 2],
      ["s6", 3],
      ["s8", 0],
      ["s8", 0],
      ["s9", 1],
      ["s11", 0],
      ["s14", 2]
    ];
    for (const [sentId, optIdx] of q2To8) {
      now += 2000;
      expect(fsm.state).toBe(STATES.MANIFEST_SCAN);
      expect(fsm.tapSentence(sentId, now).allFound).toBe(true);
      expect(fsm.attemptClearance(optIdx, now + 600).correct).toBe(true);
    }

    // Q9 ("Which of the following is true?") MUST start immediately unlocked with NO evidence tap needed!
    expect(isTrueFalseQuestion(fsm.currentQuestion)).toBe(true);
    expect(fsm.state).toBe(STATES.COMMS_OPEN);
    const congBeforeQ9Tap = fsm.antiSpam.congestion;
    const bookmark = fsm.tapSentence("s2", now + 700);
    expect(bookmark.referenceBookmark).toBe(true);
    expect(fsm.antiSpam.congestion).toBe(congBeforeQ9Tap);
    expect(fsm.antiSpam.isSquelchActive(now + 750)).toBe(false);
    expect(fsm.attemptClearance(2, now + 900).correct).toBe(true);

    // Q10 ("Which of the following is NOT true?") MUST also start immediately unlocked!
    expect(isTrueFalseQuestion(fsm.currentQuestion)).toBe(true);
    expect(fsm.state).toBe(STATES.COMMS_OPEN);
    expect(fsm.attemptClearance(3, now + 1500).correct).toBe(true);

    // Q11 Multi-Bay Rush Hour requires cross-checking TWO separate bay manifests (bayA_s8 + bayB_s9)
    expect(fsm.state).toBe(STATES.RUSH_HOUR_DUAL);
    expect(fsm.attemptClearance(0, now + 1700).blocked).toBe(true);

    now += 2500;
    const bayALink = fsm.tapSentence("bayA_s8", now);
    expect(bayALink.valid).toBe(true);
    expect(bayALink.allFound).toBe(false);
    expect(fsm.attemptClearance(0, now + 100).blocked).toBe(true);

    const bayBLink = fsm.tapSentence("bayB_s9", now + 200);
    expect(bayBLink.valid).toBe(true);
    expect(bayBLink.allFound).toBe(true);
    expect(fsm.state).toBe(STATES.COMMS_OPEN);

    const rushClear = fsm.attemptClearance(0, now + 800);
    expect(rushClear.correct).toBe(true);
    expect(rushClear.isRushHourClear).toBe(true);
    expect(rushClear.completedShift).toBe(true);
    expect(fsm.state).toBe(STATES.FLIGHT_AUDIT);

    const audit = fsm.getAuditReport();
    expect(["S", "A"]).toContain(audit.grade);
    expect(audit.creditsEarned).toBeGreaterThanOrEqual(200);
  });

  it("applies Promotion Stripes, Tower Upgrades, and syncs Hub points via /api/points", async () => {
    expect(getPromotionRank(0).stripes).toBe(1);
    expect(getPromotionRank(650).stripes).toBe(3);
    expect(getPromotionRank(1800).stripes).toBe(5);

    let upgrades = { squelch: 1, radar: 1, clamps: 1 };
    let credits = 900;

    const u1 = applyUpgradePurchase(upgrades, credits, "squelch");
    const u2 = applyUpgradePurchase(u1.upgrades, u1.credits, "squelch");
    expect(u2.ok).toBe(true);
    expect(u2.newLevel).toBe(3);

    const c1 = applyUpgradePurchase(u2.upgrades, u2.credits, "clamps");
    const c2 = applyUpgradePurchase(c1.upgrades, c1.credits, "clamps");
    expect(c2.ok).toBe(true);

    const stats = getUpgradeStats(c2.upgrades);
    expect(stats.squelchMs).toBe(1400);
    expect(stats.congestionScale).toBe(0.6);
    expect(stats.safetyScale).toBe(0.55);
    expect(stats.emergencyStabilizer).toBe(true);

    const cookie3A = await loginAs("slsj23003", "20160601");
    const ptsRes = await exports.default.fetch(
      new Request(`${ORIGIN}/api/points`, {
        method: "POST",
        headers: {
          Cookie: cookie3A,
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          game: "starport-tower-9",
          points: 30,
          score: 1250,
          runId: "starport-tower-9-test-run-001",
          kind: "complete"
        })
      })
    );
    expect(ptsRes.status).toBe(200);
    const ptsBody = await ptsRes.json();
    expect(ptsBody.ok).toBe(true);
  });
});
