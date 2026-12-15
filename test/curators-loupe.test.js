import { env, exports } from "cloudflare:workers";
import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import { GAMES_BY_FOLDER } from "../lib/catalog.js";
import { LUCA_LOT } from "../public/curators-loupe/data/lot_luca_robot.js";
import { AppraisalFSM, STATES, isTrueFalseQuestion } from "../public/curators-loupe/js/core/AppraisalFSM.js";
import { applyUpgradePurchase, getUpgradeStats } from "../public/curators-loupe/js/core/ForensicMath.js";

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
  "css/curator-tokens.css",
  "css/appraisal-layout.css",
  "css/loupe-fx.css",
  "css/accessibility.css",
  "data/lot_luca_robot.js",
  "js/main.js",
  "js/core/AppraisalFSM.js",
  "js/core/CredibilityAntiSpam.js",
  "js/core/ForensicMath.js",
  "js/core/CuratorStore.js",
  "js/audio/CuratorAudio.js",
  "js/render/CuratorSpriteAtlas.js",
  "js/render/AppraisalStageCanvas.js",
  "js/render/LoupeScopeCanvas.js",
  "js/render/VfxEngine.js",
  "js/render/ManuscriptReader.js",
  "js/ui/AtelierBay.js",
  "js/ui/VelvetLockDeck.js",
  "js/ui/ForensicToolBar.js",
  "js/ui/AppraisalCertificate.js"
];

describe("The Curator's Loupe (P.3 32-Bit Art & Antiquities Forgery Detective Reading RPG)", () => {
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

  it("registers curators-loupe under P.3 (3A) English Reading and serves all 22 assets with ZERO SVG and ZERO Unicode emojis", async () => {
    const entry = GAMES_BY_FOLDER["curators-loupe"];
    expect(entry).toBeDefined();
    expect(entry.tag).toBe("P.3");
    expect(entry.classLevel).toBe("3A");
    expect(entry.subject).toBe("English");
    expect(entry.track).toBe("Reading");

    const cookie3A = await loginAs("slsj23003", "20160601");
    const cookie4A = await loginAs("slsj23002", "20160512");

    for (const cookie of [cookie3A, cookie4A]) {
      const pageRes = await exports.default.fetch(
        new Request(`${ORIGIN}/curators-loupe/`, {
          headers: { Cookie: cookie, Accept: "text/html" }
        })
      );
      expect(pageRes.status).toBe(200);
      const html = await pageRes.text();
      expect(html).toContain('data-game="curators-loupe"');
      expect(html).toContain("/hub-bridge.js");
    }

    const emojiRegex = /\p{Extended_Pictographic}/u;
    for (const relPath of GAME_ASSET_PATHS) {
      const res = await exports.default.fetch(
        new Request(`${ORIGIN}/curators-loupe/${relPath}`, {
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

  it("preserves the exact 'Luca the Robot' passage and all 10 curriculum questions verbatim", () => {
    expect(LUCA_LOT.title).toBe("Luca the Robot");
    const paragraphsText = LUCA_LOT.paragraphs.map((p) => p.sentences.map((s) => s.text).join(" "));
    expect(paragraphsText).toEqual([
      "Dad buys Jack a robot because he studies hard. Jack calls it Luca. Luca plays cards, chess and basketball with Jack, but not computer games. Jack feels happy to play with Luca.",
      "Jack likes many sports. He likes tennis, football and volleyball. One night, he wants to watch football on TV. But he has lots of homework. He asks Luca to help him. Luca finishes all the homework for him. Jack is excited.",
      "On another day, Luca does Jack's homework again. Jack just listens to music and goes to sleep. After one month, Jack takes his exam. He gets bad results. Dad feels disappointed and shakes his head. Jack is sad.",
      'The next day, Luca wants to do Jack\'s homework again. Jack says, "Stop! Let me do it! But Luca, you can teach me when I have questions."'
    ]);

    expect(LUCA_LOT.questions).toHaveLength(10);
    expect(LUCA_LOT.questions.map((q) => q.correctIndex)).toEqual([0, 3, 1, 1, 2, 0, 1, 3, 1, 3]);
  });

  it("enforces Velvet Display Lock on Q1-Q8, 2.5-second Recalibrating Magnifier cooldown on false clues, and auto-unlocks True/False Q9-Q10", () => {
    const fsm = new AppraisalFSM();
    let now = 10000;
    const startSnap = fsm.startAppraisal(LUCA_LOT, { uvLight: 1, xrayOverlay: 1, loupePrecision: 1 }, now);
    expect(startSnap.state).toBe(STATES.INSPECTING);

    // Q1: Selecting a verdict before tapping evidence is blocked by the Velvet Display Lock
    expect(fsm.attemptVerdict(0, now).blocked).toBe(true);

    // Misidentifying a clue drains Credibility (-15%) and forces a 2.5s (2500ms) cooldown
    now += 500;
    const falseTap = fsm.tapSentence("s5", now);
    expect(falseTap.valid).toBe(false);
    expect(falseTap.credibilityDrain).toBe(15);
    expect(falseTap.cooldownMs).toBe(2500);
    expect(falseTap.snapshot.credibility).toBe(85);

    // Rapid tapping during the 2.5s cooldown is locked out
    const blockedByCooldown = fsm.tapSentence("s1", now + 1800);
    expect(blockedByCooldown.cooldownLocked).toBe(true);
    expect(blockedByCooldown.remainingMs).toBe(700);

    // After 2.5s elapsed, tapping s1 unlatches Q1 verdicts
    now += 2600;
    const unlockQ1 = fsm.tapSentence("s1", now);
    expect(unlockQ1.valid).toBe(true);
    expect(unlockQ1.unlocked).toBe(true);
    expect(unlockQ1.snapshot.state).toBe(STATES.VERDICT_UNLOCKED);

    // Activate UV Light Filter & X-Ray Overlay during appraisal
    const uvRes = fsm.activateUvFilter(now + 20);
    expect(uvRes.ok).toBe(true);
    expect(uvRes.uvCharges).toBe(1);

    const ansQ1 = fsm.attemptVerdict(0, now + 100);
    expect(ansQ1.correct).toBe(true);

    // Complete Q2 through Q8 via required evidence taps
    const q2To8 = [
      ["s3", 3],
      ["s7", 1],
      ["s11", 1],
      ["s13", 2],
      ["s16", 0],
      ["s19", 1],
      ["s20", 3]
    ];
    for (const [sentId, optIdx] of q2To8) {
      now += 3000;
      expect(fsm.state).toBe(STATES.INSPECTING);
      expect(fsm.attemptVerdict(optIdx, now).blocked).toBe(true);
      const tapRes = fsm.tapSentence(sentId, now + 50);
      expect(tapRes.valid).toBe(true);
      expect(fsm.state).toBe(STATES.VERDICT_UNLOCKED);
      const verdictRes = fsm.attemptVerdict(optIdx, now + 120);
      expect(verdictRes.correct).toBe(true);
    }

    // Q9 ("Which of the following is true?") MUST auto-unlock without tapping evidence
    expect(isTrueFalseQuestion(fsm.currentQuestion)).toBe(true);
    expect(fsm.state).toBe(STATES.VERDICT_UNLOCKED);
    const credBeforeBookmark = fsm.antiSpam.credibility;
    const bmTap = fsm.tapSentence("s3", now + 500);
    expect(bmTap.referenceBookmark).toBe(true);
    expect(fsm.antiSpam.credibility).toBe(credBeforeBookmark);
    expect(fsm.antiSpam.isCooldownActive(now + 520)).toBe(false);
    expect(fsm.attemptVerdict(1, now + 600).correct).toBe(true);

    // Q10 ("Which of the following is NOT true?") MUST also auto-unlock without tapping evidence
    expect(isTrueFalseQuestion(fsm.currentQuestion)).toBe(true);
    expect(fsm.state).toBe(STATES.VERDICT_UNLOCKED);
    const finalAns = fsm.attemptVerdict(3, now + 800);
    expect(finalAns.correct).toBe(true);
    expect(finalAns.completedAppraisal).toBe(true);
    expect(fsm.state).toBe(STATES.CERTIFICATE);

    const cert = fsm.getCertificateReport();
    expect(cert.grade).toBe("S");
    expect(cert.firstTryCount).toBe(10);
    expect(cert.creditsEarned).toBeGreaterThanOrEqual(220);
  });

  it("levels up UV Light Filter, X-Ray Overlay, and Brass Loupe Optics and awards Hub points via /api/points", async () => {
    let upgrades = { uvLight: 1, xrayOverlay: 1, loupePrecision: 1 };
    let credits = 600;

    for (const track of ["uvLight", "xrayOverlay", "loupePrecision"]) {
      const r2 = applyUpgradePurchase(upgrades, credits, track);
      expect(r2.ok).toBe(true);
      upgrades = r2.upgrades;
      credits = r2.credits;

      const r3 = applyUpgradePurchase(upgrades, credits, track);
      expect(r3.ok).toBe(true);
      upgrades = r3.upgrades;
      credits = r3.credits;
    }

    const stats = getUpgradeStats(upgrades);
    expect(stats.uvCharges).toBe(6);
    expect(stats.uvDeep).toBe(true);
    expect(stats.xrayCharges).toBe(6);
    expect(stats.xrayDeep).toBe(true);
    expect(stats.tapDrain).toBe(8);
    expect(stats.cooldownMs).toBe(1800);
    expect(stats.affidavitShield).toBe(true);

    const cookie3A = await loginAs("slsj23003", "20160601");
    const ptsRes = await exports.default.fetch(
      new Request(`${ORIGIN}/api/points`, {
        method: "POST",
        headers: {
          Cookie: cookie3A,
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          game: "curators-loupe",
          points: 28,
          score: 1090,
          runId: "curators-loupe-test-run-1",
          kind: "complete"
        })
      })
    );
    expect(ptsRes.status).toBe(200);
    const ptsJson = await ptsRes.json();
    expect(ptsJson.ok).toBe(true);
  });
});
