import { env, exports } from "cloudflare:workers";
import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import { GAMES_BY_FOLDER } from "../lib/catalog.js";
import { BIOME_PLOTS, HEIRLOOM_CATALOG, MAY_ALICE_EXPEDITION } from "../public/wasteland-botanist/data/passage_may_alice.js";
import { BotanistFSM, STATES, isTrueFalseQuestion } from "../public/wasteland-botanist/js/core/BotanistFSM.js";
import { applyUpgradePurchase, getUpgradeStats } from "../public/wasteland-botanist/js/core/BotanistMath.js";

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
  "css/botanist-tokens.css",
  "css/outpost-layout.css",
  "css/botanical-fx.css",
  "css/accessibility.css",
  "data/passage_may_alice.js",
  "js/main.js",
  "js/core/BotanistFSM.js",
  "js/core/RationAntiSpam.js",
  "js/core/BotanistMath.js",
  "js/core/BotanistStore.js",
  "js/audio/BotanistAudio.js",
  "js/render/BotanistSpriteAtlas.js",
  "js/render/OutpostCanvas.js",
  "js/render/BioScannerCanvas.js",
  "js/render/VfxEngine.js",
  "js/render/JournalReader.js",
  "js/ui/OutpostHub.js",
  "js/ui/VaultLatchDeck.js",
  "js/ui/BotanistToolBar.js",
  "js/ui/HarvestDossier.js"
];

describe("Wasteland Botanist (P.3 32-Bit Post-Apocalyptic Eco-Builder Reading RPG)", () => {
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

  it("registers wasteland-botanist under P.3 (3A) English Reading and serves all 22 assets with ZERO SVG and ZERO Unicode emojis", async () => {
    const entry = GAMES_BY_FOLDER["wasteland-botanist"];
    expect(entry).toBeDefined();
    expect(entry.tag).toBe("P.3");
    expect(entry.classLevel).toBe("3A");
    expect(entry.subject).toBe("English");
    expect(entry.track).toBe("Reading");

    const cookie3A = await loginAs("slsj23003", "20160601");
    const cookie4A = await loginAs("slsj23002", "20160512");

    for (const cookie of [cookie3A, cookie4A]) {
      const pageRes = await exports.default.fetch(
        new Request(`${ORIGIN}/wasteland-botanist/`, {
          headers: { Cookie: cookie, Accept: "text/html" }
        })
      );
      expect(pageRes.status).toBe(200);
      const html = await pageRes.text();
      expect(html).toContain('data-game="wasteland-botanist"');
      expect(html).toContain("/hub-bridge.js");
    }

    const emojiRegex = /\p{Extended_Pictographic}/u;
    for (const relPath of GAME_ASSET_PATHS) {
      const res = await exports.default.fetch(
        new Request(`${ORIGIN}/wasteland-botanist/${relPath}`, {
          headers: { Cookie: cookie3A }
        })
      );
      expect(res.status, `Asset failed: ${relPath}`).toBe(200);
      const text = await res.text();
      expect(text.toLowerCase(), `Forbidden SVG tag in ${relPath}`).not.toContain("<svg");
      expect(text.toLowerCase(), `Forbidden SVG MIME in ${relPath}`).not.toContain("image/svg");
      expect(text.toLowerCase(), `Forbidden SVG namespace in ${relPath}`).not.toContain("w3.org/2000/svg");
      expect(emojiRegex.test(text), `Forbidden Unicode emoji in ${relPath}`).toBe(false);
    }
  });

  it("preserves the exact 'May and Alice' passage (13 sentences) and all 10 verbatim questions", () => {
    expect(MAY_ALICE_EXPEDITION.title).toBe("May and Alice");
    const allSentences = MAY_ALICE_EXPEDITION.paragraphs.flatMap((p) => p.sentences.map((s) => s.text));
    expect(allSentences).toEqual([
      "May and Alice are in the same class.",
      "Alice always has a lot of fun ideas and makes her classmates happy.",
      "She teaches them how to use pencils and rulers to draw pictures on their erasers.",
      "They all have fun.",
      "May tells Alice to draw on notebooks, but she does not listen.",
      "May knows Alice's birthday is next week.",
      "Today, she prepares a pink paper flower and a yellow birthday card.",
      "Then, she puts them in a big green box.",
      "She hides the box behind her blue school bag because she does not want Alice to know.",
      "At recess, Alice sees the box.",
      "She asks May to open it.",
      "May says, \"This is my birthday gift for you. I plan to give it to you tomorrow.\"",
      "Alice is pleased and says, \"Thank you! You are my good friend.\""
    ]);

    expect(MAY_ALICE_EXPEDITION.questions).toHaveLength(10);
    expect(MAY_ALICE_EXPEDITION.questions.map((q) => q.correctIndex)).toEqual([
      1, 0, 3, 0, 2, 3, 1, 0, 0, 3
    ]);
    expect(BIOME_PLOTS).toHaveLength(10);
    expect(HEIRLOOM_CATALOG).toHaveLength(5);
  });

  it("enforces Seed-Vault Latches on Q1-Q8, 2-second Soil Contamination lockout on careless taps, progressive biomes & heirloom passive hints, and auto-unlocks True/False Q9-Q10", () => {
    const fsm = new BotanistFSM();
    let now = 10000;
    const startSnap = fsm.startExpedition(MAY_ALICE_EXPEDITION, { cistern: 1, mycelium: 1, purifier: 1 }, []);
    expect(startSnap.state).toBe(STATES.EVIDENCE_SCAN);
    expect(startSnap.restoredBiomes).toHaveLength(0);

    // Q1: Choice is locked behind Seed-Vault Latches before tapping evidence
    expect(fsm.attemptOption(1, now).blocked).toBe(true);

    // Careless tap drains Freshwater Rations & triggers 2.0-second Soil Contamination Warning lockout
    now += 1000;
    const wrongTap = fsm.tapSentence("s1", now);
    expect(wrongTap.valid).toBe(false);
    expect(wrongTap.waterDrain).toBe(15);
    expect(wrongTap.soilDrain).toBe(12);
    expect(wrongTap.lockoutMs).toBe(2000);
    expect(wrongTap.snapshot.freshwater).toBe(85);
    expect(wrongTap.snapshot.soilVitality).toBe(88);

    // Tapping during the 2-second Soil Contamination lockout is blocked
    const lockedTap = fsm.tapSentence("s2", now + 950);
    expect(lockedTap.contaminationLocked).toBe(true);

    // After 2.0 seconds, tapping s2 (or s3) unlocks Q1 Seed-Vault Latches
    now += 2100;
    const unlockQ1 = fsm.tapSentence("s2", now);
    expect(unlockQ1.valid).toBe(true);
    expect(unlockQ1.allFound).toBe(true);
    expect(unlockQ1.snapshot.state).toBe(STATES.VAULT_OPEN);

    const ansQ1 = fsm.attemptOption(1, now + 100);
    expect(ansQ1.correct).toBe(true);
    expect(ansQ1.grownBiome.id).toBe("plot_moss_nursery");
    expect(ansQ1.snapshot.restoredBiomes).toHaveLength(1);

    // Q2..Q6 unlock biomes & rare Heirloom Seeds
    const q2To6 = [
      ["s3", 0], // Q2 unlocks Sun-Glass Clover heirloom seed
      ["s5", 3], // Q3
      ["s6", 0], // Q4 unlocks Amber Dew-Fern heirloom seed
      ["s7", 2], // Q5 unlocks Pink Paper-Rosehip heirloom seed
      ["s9", 3]  // Q6
    ];
    for (const [sentId, optIdx] of q2To6) {
      now += 1500;
      expect(fsm.state).toBe(STATES.EVIDENCE_SCAN);
      expect(fsm.tapSentence(sentId, now).allFound).toBe(true);
      expect(fsm.attemptOption(optIdx, now + 100).correct).toBe(true);
    }

    // Q7 ("Why does May hide the box?") is an inference stage -> unlocked Heirloom Seeds MUST grant a passive hint!
    const snapQ7 = fsm.getSnapshot(now + 200);
    expect(snapQ7.question.id).toBe("q7");
    expect(snapQ7.unlockedHeirloomIds.length).toBeGreaterThanOrEqual(3);
    expect(snapQ7.activePassiveHint).not.toBeNull();
    expect(snapQ7.activePassiveHint.paragraphId).toBe("p2");

    now += 1500;
    expect(fsm.tapSentence("s9", now).allFound).toBe(true);
    expect(fsm.attemptOption(1, now + 100).correct).toBe(true);

    // Q8 ("Alice is pleased. How does she feel?") also receives a passive Heirloom Seed resonance hint on Entry 03
    const snapQ8 = fsm.getSnapshot(now + 200);
    expect(snapQ8.question.id).toBe("q8");
    expect(snapQ8.activePassiveHint).not.toBeNull();
    expect(snapQ8.activePassiveHint.paragraphId).toBe("p3");

    now += 1500;
    expect(fsm.tapSentence("s13", now).allFound).toBe(true);
    expect(fsm.attemptOption(0, now + 100).correct).toBe(true);

    // Q9 ("Which of the following is true?") MUST auto-unlock without requiring any evidence tap!
    expect(fsm.currentQuestion.id).toBe("q9");
    expect(isTrueFalseQuestion(fsm.currentQuestion)).toBe(true);
    expect(fsm.state).toBe(STATES.VAULT_OPEN);
    const waterBeforeBookmark = fsm.antiSpam.freshwater;
    const bookmark = fsm.tapSentence("s1", now + 400);
    expect(bookmark.referenceBookmark).toBe(true);
    expect(fsm.antiSpam.freshwater).toBe(waterBeforeBookmark);
    expect(fsm.attemptOption(0, now + 500).correct).toBe(true);

    // Q10 ("Which of the following is NOT true?") MUST also auto-unlock without requiring any evidence tap!
    expect(fsm.currentQuestion.id).toBe("q10");
    expect(isTrueFalseQuestion(fsm.currentQuestion)).toBe(true);
    expect(fsm.state).toBe(STATES.VAULT_OPEN);
    const finishRes = fsm.attemptOption(3, now + 800);
    expect(finishRes.correct).toBe(true);
    expect(finishRes.expeditionComplete).toBe(true);
    expect(fsm.state).toBe(STATES.HARVEST_AUDIT);

    const harvest = fsm.getHarvestSummary();
    expect(harvest.grade).toBe("S");
    expect(harvest.biomesRestored).toHaveLength(10);
    expect(harvest.restorationPct).toBe(100);
    expect(harvest.unlockedHeirlooms).toHaveLength(5);
  });

  it("applies Cistern, Mycelium, and Purifier upgrades and syncs points via /api/points", async () => {
    let upgrades = { cistern: 1, mycelium: 1, purifier: 1 };
    let credits = 900;

    const c1 = applyUpgradePurchase(upgrades, credits, "cistern");
    expect(c1.ok).toBe(true);
    const c2 = applyUpgradePurchase(c1.upgrades, c1.credits, "cistern");
    expect(c2.ok).toBe(true);
    expect(c2.newLevel).toBe(3);

    const p1 = applyUpgradePurchase(c2.upgrades, c2.credits, "purifier");
    const p2 = applyUpgradePurchase(p1.upgrades, p1.credits, "purifier");
    expect(p2.ok).toBe(true);

    const stats = getUpgradeStats(p2.upgrades);
    expect(stats.damageScale).toBe(0.65);
    expect(stats.dewShield).toBe(true);
    expect(stats.filterCharges).toBe(3);
    expect(stats.creditMultiplier).toBe(1.3);

    const cookie3A = await loginAs("slsj23003", "20160601");
    const ptsRes = await exports.default.fetch(
      new Request(`${ORIGIN}/api/points`, {
        method: "POST",
        headers: {
          Cookie: cookie3A,
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          game: "wasteland-botanist",
          points: 32,
          score: 580,
          runId: "wasteland-botanist-test-run-001",
          kind: "complete"
        })
      })
    );
    expect(ptsRes.status).toBe(200);
    const ptsBody = await ptsRes.json();
    expect(ptsBody.ok).toBe(true);
  });
});
