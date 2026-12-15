import { env, exports } from "cloudflare:workers";
import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import { GAMES_BY_FOLDER } from "../lib/catalog.js";
import { ZOO_DIVE } from "../public/abyssal-salvage/data/dive_zoo_expedition.js";
import { DiveFSM, STATES, isTrueFalseQuestion } from "../public/abyssal-salvage/js/core/DiveFSM.js";
import { applyUpgradePurchase, getUpgradeStats } from "../public/abyssal-salvage/js/core/SubmersibleMath.js";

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
  "css/abyssal-tokens.css",
  "css/dive-layout.css",
  "css/sonar-fx.css",
  "css/accessibility.css",
  "data/dive_zoo_expedition.js",
  "js/main.js",
  "js/core/DiveFSM.js",
  "js/core/OxygenAntiSpam.js",
  "js/core/SubmersibleMath.js",
  "js/core/SalvageStore.js",
  "js/audio/AbyssalAudio.js",
  "js/render/AbyssalSpriteAtlas.js",
  "js/render/BathysphereCanvas.js",
  "js/render/SonarScopeCanvas.js",
  "js/render/VfxEngine.js",
  "js/render/LogReader.js",
  "js/ui/DrydockBay.js",
  "js/ui/DepthLockDeck.js",
  "js/ui/ToolBar.js",
  "js/ui/SalvageDossier.js"
];

describe("Abyssal Salvage (P.3 32-Bit Deep-Sea Expedition Reading RPG)", () => {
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

  it("registers abyssal-salvage under P.3 (3A) English Reading and serves all assets with ZERO SVG and ZERO Unicode emojis", async () => {
    const entry = GAMES_BY_FOLDER["abyssal-salvage"];
    expect(entry).toBeDefined();
    expect(entry.tag).toBe("P.3");
    expect(entry.classLevel).toBe("3A");
    expect(entry.subject).toBe("English");
    expect(entry.track).toBe("Reading");

    const cookie3A = await loginAs("slsj23003", "20160601");
    const cookie4A = await loginAs("slsj23002", "20160512");

    // Both 3A and 4A students can access P.3 Abyssal Salvage
    for (const cookie of [cookie3A, cookie4A]) {
      const pageRes = await exports.default.fetch(
        new Request(`${ORIGIN}/abyssal-salvage/`, {
          headers: { Cookie: cookie, Accept: "text/html" }
        })
      );
      expect(pageRes.status).toBe(200);
      const html = await pageRes.text();
      expect(html).toContain('data-game="abyssal-salvage"');
      expect(html).toContain("/hub-bridge.js");
    }

    // Strict Zero-SVG & Zero-Unicode-Emoji check across all 22 game files
    const emojiRegex = /\p{Extended_Pictographic}/u;
    for (const relPath of GAME_ASSET_PATHS) {
      const res = await exports.default.fetch(
        new Request(`${ORIGIN}/abyssal-salvage/${relPath}`, {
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

  it("preserves the exact 'Let's Clean Up the Zoo!' passage and all 10 curriculum questions verbatim", () => {
    expect(ZOO_DIVE.title).toBe("Let's Clean Up the Zoo!");
    const allSentences = ZOO_DIVE.paragraphs.flatMap((p) => p.sentences.map((s) => s.text));
    expect(allSentences).toEqual([
      "Ken the monkey lives in a zoo.",
      "He does not like other animals to come near his home.",
      "Many people come to the zoo every day.",
      "They bring their lunchboxes and drinks, but they throw away their paper plates and paper spoons after lunch.",
      "They do not put them in the rubbish bins.",
      "Ken is sad.",
      "At night, Donna the bear walks near Ken's home with some bags.",
      "Ken is angry because Donna collects the rubbish near his home.",
      "Donna steps on a glass bottle and hurts her foot.",
      "She cannot walk.",
      "Ken tells other animals to help Donna.",
      "The horse, elephant and panda come, but Tom the tiger cannot.",
      "He is ill.",
      "Then, Sam the camel joins them.",
      "He has four long legs and a very long neck.",
      "He carries the rubbish on his back.",
      "Now the zoo is clean.",
      "Ken is happy."
    ]);

    expect(ZOO_DIVE.questions).toHaveLength(11);
    const expectedCorrectIndices = [1, 1, 0, 2, 3, 3, 0, 2, 2, 3, 0];
    expect(ZOO_DIVE.questions.map((q) => q.correctIndex)).toEqual(expectedCorrectIndices);
    expect(ZOO_DIVE.questions[2].subItems).toEqual(["paper plates", "paper spoons", "rubbish bins", "bags"]);
  });

  it("enforces brass depth-gauge locks on Q1-Q8, 2-second sonar static on irrelevant taps, and auto-unlocks True/False Q9-Q10", () => {
    const fsm = new DiveFSM();
    let now = 10000;
    const startSnap = fsm.startDive(ZOO_DIVE, { hull: 1, floodlights: 1, sonar: 1 });
    expect(startSnap.state).toBe(STATES.LOG_SCAN);

    // Q1: Attempting MC before tapping evidence is blocked by brass depth-gauge locks
    const blocked = fsm.attemptOption(1, now);
    expect(blocked.blocked).toBe(true);

    // Irrelevant line tap drains Oxygen & Battery and triggers a 2.0-second Sonar Interference Static lockout
    now += 1500;
    const wrongTap = fsm.tapSentence("s1", now);
    expect(wrongTap.valid).toBe(false);
    expect(wrongTap.o2Drain).toBe(14);
    expect(wrongTap.batDrain).toBe(12);
    expect(wrongTap.staticMs).toBe(2000);
    expect(wrongTap.snapshot.oxygen).toBe(86);
    expect(wrongTap.snapshot.battery).toBe(88);

    // Tapping during the 2-second static interference is blocked
    const duringStatic = fsm.tapSentence("s2", now + 900);
    expect(duringStatic.staticLocked).toBe(true);

    // After 2.0 seconds, tapping s2 unlocks Q1
    now += 2100;
    const unlockQ1 = fsm.tapSentence("s2", now);
    expect(unlockQ1.valid).toBe(true);
    expect(unlockQ1.allFound).toBe(true);
    expect(unlockQ1.snapshot.state).toBe(STATES.LOCKS_OPEN);

    const ansQ1 = fsm.attemptOption(1, now + 100);
    expect(ansQ1.correct).toBe(true);

    // Q2: Tapping s4 ('They bring...') gives gentle echo without 2s static; s3 unlocks
    now += 2000;
    const echoQ2 = fsm.tapSentence("s4", now);
    expect(echoQ2.gentleEcho).toBe(true);
    expect(fsm.antiSpam.isStaticActive(now + 50)).toBe(false);

    expect(fsm.tapSentence("s3", now + 200).allFound).toBe(true);
    expect(fsm.attemptOption(1, now + 300).correct).toBe(true);

    // Clear Q3 through Q8 via required evidence taps
    const q3To8 = [
      ["s4", 0],
      ["s8", 2],
      ["s9", 3],
      ["s12", 3],
      ["s14", 0],
      ["s18", 2]
    ];
    for (const [sentId, optIdx] of q3To8) {
      now += 2000;
      expect(fsm.state).toBe(STATES.LOG_SCAN);
      expect(fsm.tapSentence(sentId, now).allFound).toBe(true);
      expect(fsm.attemptOption(optIdx, now + 100).correct).toBe(true);
    }

    // Q9 ("Which of the following is true?") MUST start immediately unlocked without evidence tap!
    expect(isTrueFalseQuestion(fsm.currentQuestion)).toBe(true);
    expect(fsm.state).toBe(STATES.LOCKS_OPEN);
    const o2BeforeQ9Tap = fsm.antiSpam.oxygen;
    const bookmark = fsm.tapSentence("s13", now + 500);
    expect(bookmark.referenceBookmark).toBe(true);
    expect(fsm.antiSpam.oxygen).toBe(o2BeforeQ9Tap);
    expect(fsm.antiSpam.isStaticActive(now + 550)).toBe(false);
    expect(fsm.attemptOption(2, now + 600).correct).toBe(true);

    // Q10 ("Which of the following is NOT true?") MUST also start immediately unlocked!
    expect(isTrueFalseQuestion(fsm.currentQuestion)).toBe(true);
    expect(fsm.state).toBe(STATES.LOCKS_OPEN);
    expect(fsm.attemptOption(3, now + 800).correct).toBe(true);

    // Q11 Leviathan Boss requires linking TWO separate log entries (la_s9 + lb_s16)
    expect(fsm.state).toBe(STATES.LEVIATHAN_DUAL);
    expect(fsm.attemptOption(0, now + 900).blocked).toBe(true);

    now += 2500;
    const link1 = fsm.tapSentence("la_s9", now);
    expect(link1.valid).toBe(true);
    expect(link1.allFound).toBe(false);
    expect(fsm.attemptOption(0, now + 50).blocked).toBe(true);

    const link2 = fsm.tapSentence("lb_s16", now + 150);
    expect(link2.valid).toBe(true);
    expect(link2.allFound).toBe(true);
    expect(fsm.state).toBe(STATES.LOCKS_OPEN);

    const bossClear = fsm.attemptOption(0, now + 300);
    expect(bossClear.correct).toBe(true);
    expect(bossClear.isBossClear).toBe(true);
    expect(bossClear.completedDive).toBe(true);
    expect(fsm.state).toBe(STATES.SALVAGE_AUDIT);

    const audit = fsm.getAuditReport();
    expect(audit.grade).toBe("S");
    expect(audit.creditsEarned).toBeGreaterThanOrEqual(150);
  });

  it("applies Drydock Hull, Floodlight, and Sonar upgrades and syncs points via /api/points", async () => {
    let upgrades = { hull: 1, floodlights: 1, sonar: 1 };
    let credits = 600;

    const u1 = applyUpgradePurchase(upgrades, credits, "hull");
    expect(u1.ok).toBe(true);
    upgrades = u1.upgrades;
    credits = u1.credits;

    const u2 = applyUpgradePurchase(upgrades, credits, "hull");
    expect(u2.ok).toBe(true);
    expect(u2.newLevel).toBe(3);

    const s1 = applyUpgradePurchase(u2.upgrades, u2.credits, "sonar");
    const s2 = applyUpgradePurchase(s1.upgrades, s1.credits, "sonar");
    expect(s2.ok).toBe(true);

    const stats = getUpgradeStats(s2.upgrades);
    expect(stats.damageScale).toBe(0.55);
    expect(stats.emergencyBubble).toBe(true);
    expect(stats.staticMs).toBe(1400);
    expect(stats.rewardMult).toBe(1.5);

    // Verify authenticated 3A student earns Hub points for abyssal-salvage
    const cookie3A = await loginAs("slsj23003", "20160601");
    const ptsRes = await exports.default.fetch(
      new Request(`${ORIGIN}/api/points`, {
        method: "POST",
        headers: {
          Cookie: cookie3A,
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          game: "abyssal-salvage",
          points: 28,
          score: 420,
          runId: "abyssal-salvage-test-run-001",
          kind: "complete"
        })
      })
    );
    expect(ptsRes.status).toBe(200);
    const ptsBody = await ptsRes.json();
    expect(ptsBody.ok).toBe(true);
  });
});
