import { env, exports } from "cloudflare:workers";
import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import { GAMES_BY_FOLDER } from "../lib/catalog.js";
import { PREPOSITION_CIRCUITS, PREPOSITION_TAGS } from "../public/syntax-wire/data/prepositions_p3.js";
import { DefusalFSM, STATES } from "../public/syntax-wire/js/core/DefusalFSM.js";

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
  "css/vault-tokens.css",
  "css/vault-layout.css",
  "css/vault-fx.css",
  "css/accessibility.css",
  "data/prepositions_p3.js",
  "js/main.js",
  "js/core/DefusalFSM.js",
  "js/core/VaultStore.js",
  "js/audio/VaultAudio.js",
  "js/render/VaultSpriteAtlas.js",
  "js/render/VaultBgCanvas.js",
  "js/render/CircuitBoardCanvas.js",
  "js/render/VfxEngine.js",
  "js/ui/BriefingView.js",
  "js/ui/ConsolePanel.js",
  "js/ui/DebriefView.js"
];

describe("Syntax Wire: Bomb Defusal (P.3 32-Bit Espionage Prepositions Game)", () => {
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

  it("registers syntax-wire under P.3 (3A) English Grammar & Tenses and serves all 18 assets with ZERO SVG and ZERO Unicode emojis", async () => {
    const entry = GAMES_BY_FOLDER["syntax-wire"];
    expect(entry).toBeDefined();
    expect(entry.tag).toBe("P.3");
    expect(entry.classLevel).toBe("3A");
    expect(entry.subject).toBe("English");
    expect(entry.track).toBe("Grammar & Tenses");

    const cookie3A = await loginAs("slsj23003", "20160601");
    const cookie4A = await loginAs("slsj23002", "20160512");

    for (const cookie of [cookie3A, cookie4A]) {
      const pageRes = await exports.default.fetch(
        new Request(`${ORIGIN}/syntax-wire/`, {
          headers: { Cookie: cookie, Accept: "text/html" }
        })
      );
      expect(pageRes.status).toBe(200);
      const html = await pageRes.text();
      expect(html).toContain('data-game="syntax-wire"');
      expect(html).toContain("/hub-bridge.js");
    }

    const emojiRegex = /\p{Extended_Pictographic}/u;
    for (const relPath of GAME_ASSET_PATHS) {
      const res = await exports.default.fetch(
        new Request(`${ORIGIN}/syntax-wire/${relPath}`, {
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

  it("validates all 20 P.3 Prepositions questions, answer keys (1A..20C), and explanations", () => {
    expect(PREPOSITION_CIRCUITS).toHaveLength(20);
    expect(PREPOSITION_CIRCUITS.map((c) => c.correctIndex)).toEqual([
      0, 1, 2, 0, 2,
      1, 2, 3, 1, 2,
      1, 0, 2, 3, 2,
      1, 2, 2, 3, 2
    ]);
    expect(PREPOSITION_CIRCUITS.map((c) => c.answer)).toEqual([
      "in", "on", "at", "under", "to",
      "from", "into", "in", "on", "at",
      "under", "into", "from", "in", "at",
      "on", "to", "into", "from", "under"
    ]);

    for (const c of PREPOSITION_CIRCUITS) {
      expect(c.options).toHaveLength(4);
      expect(c.options[c.correctIndex]).toBe(c.answer);
      expect(PREPOSITION_TAGS).toContain(c.prepositionTag);
      expect(c.explanation.length).toBeGreaterThan(20);
      expect(c.explanation.toLowerCase()).toContain(c.answer);
    }
  });

  it("doubles clock speed on wrong wire snips, pauses timer during explanations, cools speed on safe snips, and handles overtime reboot", () => {
    const fsm = new DefusalFSM();
    fsm.startOperation({ difficultyId: "operative", sectorFilter: "all" });
    expect(fsm.state).toBe(STATES.ACTIVE_WIRE);
    expect(fsm.remainingSec).toBe(180);
    expect(fsm.clockMultiplier).toBe(1);

    // 1. Snip wrong wire on Q1 (correct is 0 'in'; snip 1 'on') -> speed doubles 1X -> 2X
    const wrong1 = fsm.snipWire(1);
    expect(wrong1.ok).toBe(true);
    expect(wrong1.correct).toBe(false);
    expect(wrong1.speedDoubled).toBe(true);
    expect(wrong1.clockMultiplier).toBe(2);
    expect(fsm.state).toBe(STATES.EXPLANATION_PAUSE);
    expect(wrong1.record.explanation).toContain("pencil case");

    // Timer must pause completely during EXPLANATION_PAUSE
    const pausedTick = fsm.tick(10);
    expect(pausedTick.ticked).toBe(false);
    expect(fsm.remainingSec).toBe(180);

    // Advance to Q2 and tick 5s at 2X -> burns 10s (180 -> 170)
    fsm.advanceCircuit();
    expect(fsm.state).toBe(STATES.ACTIVE_WIRE);
    fsm.tick(5);
    expect(fsm.remainingSec).toBe(170);

    // Snip wrong wire on Q2 (correct is 1 'on'; snip 0 'into') -> speed doubles 2X -> 4X
    const wrong2 = fsm.snipWire(0);
    expect(wrong2.correct).toBe(false);
    expect(wrong2.clockMultiplier).toBe(4);
    fsm.advanceCircuit();

    // Snip right wire on Q3 (correct is 2 'at') -> cools speed 4X -> 2X and awards points
    const right3 = fsm.snipWire(2);
    expect(right3.correct).toBe(true);
    expect(right3.clockMultiplier).toBe(2);
    expect(right3.pointsAwarded).toBeGreaterThan(100);
    fsm.advanceCircuit();

    // Burn remaining 170s at 2X (85 real seconds) -> triggers OVERTIME_REBOOT
    const exp = fsm.tick(90);
    expect(exp.expired).toBe(true);
    expect(fsm.state).toBe(STATES.OVERTIME_REBOOT);

    const reboot = fsm.rebootClock();
    expect(reboot.ok).toBe(true);
    expect(fsm.state).toBe(STATES.ACTIVE_WIRE);
    expect(fsm.clockMultiplier).toBe(1);
    expect(fsm.remainingSec).toBe(45);
  });

  it("completes all 20 circuits for S-grade debrief and awards Hub Coins via /api/points", async () => {
    const fsm = new DefusalFSM();
    fsm.startOperation({ difficultyId: "operative", sectorFilter: "all" });

    for (let i = 0; i < PREPOSITION_CIRCUITS.length; i++) {
      fsm.tick(1.5);
      const ans = PREPOSITION_CIRCUITS[i].correctIndex;
      const snip = fsm.snipWire(ans);
      expect(snip.correct).toBe(true);
      const adv = fsm.advanceCircuit();
      if (i < PREPOSITION_CIRCUITS.length - 1) {
        expect(adv.completed).toBe(false);
      } else {
        expect(adv.completed).toBe(true);
      }
    }

    expect(fsm.state).toBe(STATES.DEBRIEF);
    const report = fsm.getDebriefReport();
    expect(report.grade).toBe("S");
    expect(report.accuracyPct).toBe(100);
    expect(report.missedCircuits).toHaveLength(0);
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
          game: "syntax-wire",
          points: report.coinsEarned,
          score: report.finalScore,
          runId: "syntax-wire-test-run-001",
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
