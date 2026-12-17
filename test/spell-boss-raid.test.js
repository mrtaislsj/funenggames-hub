import { env, exports } from "cloudflare:workers";
import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import { LiveVisualTokens } from "../public/live/live-canvas.js";
import {
  CAMPAIGN_PALETTES,
  HOST_H,
  HOST_W,
  IPAD_H,
  IPAD_W,
  POOL_CAPACITY,
  PREVIEW_H,
  PREVIEW_W,
  Pixel32Engine,
  PixelVFX,
  clampDisplayDpr,
  clampFrameDt,
  formatClassNameplate
} from "../public/shared/pixel32/index.js";
import {
  SoloRaidStateMachine,
  computeRaidPhase,
  evaluateSpellAttempt,
  normalizeSpellInput,
  validateIsolatedDeck
} from "../public/spell/spell-engine.js";
import { createSpellSceneMap } from "../public/spell/spell-scenes.js";
import { resetSpellTablesCache } from "../lib/spell.js";

const ORIGIN = "https://funenggames-hub.example.workers.dev";

function createMockCanvas(w = 480, h = 270, stats = { getImageDataCalls: 0, drawCalls: 0 }) {
  const ctx = {
    canvas: null,
    imageSmoothingEnabled: true,
    fillStyle: "#0d0b1c",
    strokeStyle: "#0d0b1c",
    lineWidth: 1,
    globalAlpha: 1,
    globalCompositeOperation: "source-over",
    font: "10px monospace",
    textAlign: "left",
    textBaseline: "alphabetic",
    filter: "none",
    save() {},
    restore() {},
    setTransform() {},
    translate() {},
    scale() {},
    clearRect() {},
    fillRect() {
      stats.drawCalls += 1;
    },
    strokeRect() {
      stats.drawCalls += 1;
    },
    fillText() {
      stats.drawCalls += 1;
    },
    measureText(str) {
      return { width: String(str || "").length * 5 };
    },
    drawImage() {
      stats.drawCalls += 1;
    },
    beginPath() {},
    arc() {},
    fill() {
      stats.drawCalls += 1;
    },
    stroke() {
      stats.drawCalls += 1;
    },
    createPattern() {
      return {};
    },
    createRadialGradient() {
      return { addColorStop() {} };
    },
    getImageData() {
      stats.getImageDataCalls += 1;
      return { data: new Uint8ClampedArray(4) };
    }
  };
  const cvs = {
    width: w,
    height: h,
    style: {},
    dataset: {},
    getBoundingClientRect: () => ({ width: w, height: h }),
    getContext: () => ctx
  };
  ctx.canvas = cvs;
  return { cvs, ctx, stats };
}

async function loginAs(loginId, password) {
  const res = await exports.default.fetch(
    new Request(`${ORIGIN}/api/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Origin: ORIGIN },
      body: JSON.stringify({ loginId, password })
    })
  );
  expect(res.status).toBe(200);
  return res.headers.get("Set-Cookie").split(";")[0];
}

async function apiJson(method, path, cookie, body = null) {
  const init = {
    method,
    headers: {
      Origin: ORIGIN,
      ...(cookie ? { Cookie: cookie } : {}),
      ...(body ? { "Content-Type": "application/json" } : {})
    }
  };
  if (body) init.body = JSON.stringify(body);
  return exports.default.fetch(new Request(`${ORIGIN}${path}`, init));
}

describe("Spelling Boss Raid (/spell) — Anti-Shortcut, Isolation, 32-Bit Engine & Sync Audits", () => {
  let adminCookie = "";
  let p3Cookie = "";
  let p4Cookie = "";
  let ts1Cookie = "";
  let p3Deck = null;
  let p4Deck = null;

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

    await env.DB.batch([
      env.DB.prepare("DELETE FROM users"),
      env.DB.prepare(
        "INSERT INTO users (login_id, password, display_name, full_name, class, class_number, role, points) VALUES (?, ?, ?, ?, ?, ?, ?, ?)"
      ).bind("admin1", "adminpass", "Mr Tai", "Mr Tai", "staff", 0, "admin", 500),
      env.DB.prepare(
        "INSERT INTO users (login_id, password, display_name, full_name, class, class_number, role, points) VALUES (?, ?, ?, ?, ?, ?, ?, ?)"
      ).bind("s3a07", "20170505", "Lam Siu Ming", "Lam Siu Ming", "3A", 7, "student", 120),
      env.DB.prepare(
        "INSERT INTO users (login_id, password, display_name, full_name, class, class_number, role, points) VALUES (?, ?, ?, ?, ?, ?, ?, ?)"
      ).bind("s4a12", "20160404", "Chan Tai Man", "Chan Tai Man", "4A", 12, "student", 140),
      env.DB.prepare(
        "INSERT INTO users (login_id, password, display_name, full_name, class, class_number, role, points) VALUES (?, ?, ?, ?, ?, ?, ?, ?)"
      ).bind("ts1", "20160101", "Hidden One", "Hidden One", "4D", 1, "student", 80)
    ]);

    adminCookie = await loginAs("admin1", "adminpass");
    p3Cookie = await loginAs("s3a07", "20170505");
    p4Cookie = await loginAs("s4a12", "20160404");
    ts1Cookie = await loginAs("ts1", "20160101");

    const p3Res = await exports.default.fetch(new Request(`${ORIGIN}/spell/decks/p3-deck.json`));
    expect(p3Res.status).toBe(200);
    p3Deck = await p3Res.json();

    const p4Res = await exports.default.fetch(new Request(`${ORIGIN}/spell/decks/p4-deck.json`));
    expect(p4Res.status).toBe(200);
    p4Deck = await p4Res.json();
  });

  beforeEach(async () => {
    resetSpellTablesCache();
    await env.DB.prepare("DROP TABLE IF EXISTS spell_rooms").run();
    await env.DB.prepare("DROP TABLE IF EXISTS spell_players").run();
  });

  it("enforces zero <svg> tags, zero SVG data URIs, zero emojis, and hue-shifted 48-64 color palettes across all /spell & pixel32 assets", async () => {
    const assetPaths = [
      "/spell/index.html",
      "/spell/spell.css",
      "/spell/spell-engine.js",
      "/spell/spell-scenes.js",
      "/spell/decks/p3-deck.json",
      "/spell/decks/p4-deck.json",
      "/shared/pixel32/PixelAtlas32.js",
      "/shared/pixel32/PixelVFX.js",
      "/shared/pixel32/LiveAudioEngine.js",
      "/shared/pixel32/Pixel32Engine.js",
      "/shared/pixel32/index.js"
    ];

    const emojiRegex = /\p{Extended_Pictographic}|\uFE0F/u;
    const pureBwHexRegex = /#(?:000000|ffffff)\b/i;

    for (const p of assetPaths) {
      const res = await exports.default.fetch(new Request(`${ORIGIN}${p}`, { headers: { Cookie: p3Cookie } }));
      expect(res.status, `Asset ${p} should load`).toBe(200);
      const text = await res.text();
      expect(text.toLowerCase()).not.toContain("<svg");
      expect(text.toLowerCase()).not.toContain("data:image/svg");
      expect(emojiRegex.test(text), `Zero Unicode emojis in ${p}`).toBe(false);
      expect(pureBwHexRegex.test(text), `Zero pure #000000/#ffffff ramps in ${p}`).toBe(false);
    }

    expect(CAMPAIGN_PALETTES.obsidian_banquet.colors.length).toBeGreaterThanOrEqual(48);
    expect(CAMPAIGN_PALETTES.obsidian_banquet.colors.length).toBeLessThanOrEqual(64);
    expect(CAMPAIGN_PALETTES.neon_nostalgia.colors.length).toBeGreaterThanOrEqual(48);
    expect(CAMPAIGN_PALETTES.neon_nostalgia.colors.length).toBeLessThanOrEqual(64);
  });

  it("enforces strict P.3 vs P.4 deck isolation and 100% curriculum coverage with valid Tier 1 & Tier 2 frames", () => {
    expect(validateIsolatedDeck(p3Deck, "p3")).toBe(p3Deck);
    expect(validateIsolatedDeck(p4Deck, "p4")).toBe(p4Deck);
    expect(() => validateIsolatedDeck(p3Deck, "p4")).toThrow(/isolation/i);
    expect(() => validateIsolatedDeck(p4Deck, "p3")).toThrow(/isolation/i);

    const p3Answers = new Set(p3Deck.items.map((i) => i.answer));
    const p4Answers = new Set(p4Deck.items.map((i) => i.answer));

    // P.3 required word bank checks
    const requiredP3 = [
      // Uncountable
      "bread", "ham", "cheese", "butter", "jam", "milk", "sugar", "salt", "rice", "congee", "soup", "juice",
      // Countable & plurals
      "an egg", "eggs", "a mushroom", "mushrooms", "an onion", "onions", "a tomato", "tomatoes",
      "vegetables", "noodles", "a sandwich", "sandwiches", "a sausage", "sausages",
      // All 31 ordinals
      "first", "second", "third", "fourth", "fifth", "sixth", "seventh", "eighth", "ninth", "tenth",
      "eleventh", "twelfth", "thirteenth", "fourteenth", "fifteenth", "sixteenth", "seventeenth", "eighteenth", "nineteenth", "twentieth",
      "twenty-first", "twenty-second", "twenty-third", "twenty-fourth", "twenty-fifth", "twenty-sixth",
      "twenty-seventh", "twenty-eighth", "twenty-ninth", "thirtieth", "thirty-first",
      // Months & standard abbreviations
      "January", "Jan", "February", "Feb", "March", "Mar", "April", "Apr", "May", "June", "Jun",
      "July", "Jul", "August", "Aug", "September", "Sept", "October", "Oct", "November", "Nov", "December", "Dec",
      // School events
      "sports day", "open day", "parents' day", "test week", "exam week", "school picnic", "English camp",
      // Date prepositions, recipe verbs, pronouns & portions
      "on", "from", "from ... to",
      "wash", "cut", "put", "mix", "fry", "pour", "slice", "bake", "it", "them",
      "pieces", "chunks", "slices", "into pieces", "into chunks", "into slices"
    ];
    for (const w of requiredP3) {
      expect(p3Answers.has(w), `P.3 deck missing "${w}"`).toBe(true);
    }

    // P.4 required word bank checks
    const requiredP4 = [
      // 12 Container pairings
      "a bunch of grapes", "a bunch of bananas", "a packet of sour plums", "a packet of potato chips",
      "a carton of soya milk", "a carton of blackcurrant juice", "a tin of nuts", "a tin of sausages",
      "a jar of peanut butter", "a jar of jam", "a bar of chocolate", "a loaf of bread",
      // HK prices (words & digits)
      "fourteen dollars sixty", "$14.60", "eighteen dollars twenty", "$18.20",
      // 8 Dishes
      "tuna salad", "prawn salad", "spaghetti with meat sauce", "macaroni with mushrooms",
      "soup noodles with dumplings", "soup noodles with pork chop", "chicken curry", "beef curry",
      // Preferences & comparisons
      "would like", "I'd like", "Which", "good", "better", "the best", "bad", "worse", "the worst",
      // 4 Town venues & 5 Electronics
      "a supermarket", "a shopping centre", "an airport", "a theme park",
      "electronic games", "a mobile phone", "a DVD player", "an MP3 player", "a digital camera",
      // Past existence & habits
      "Was there", "Were there any", "Yes, there was.", "No, there wasn't.",
      "Yes, there were.", "No, there weren't.", "there was", "there were", "there wasn't", "there weren't",
      "Everybody", "Nobody",
      // 7 Daily actions, past ability & 7 by reflexives
      "comb hair", "get dressed", "do up buttons", "tie shoelaces",
      "pack a school bag", "carry a school bag", "climb stairs",
      "could", "couldn't",
      "by myself", "by himself", "by herself", "by yourself", "by yourselves", "by ourselves", "by themselves"
    ];
    for (const w of requiredP4) {
      expect(p4Answers.has(w), `P.4 deck missing "${w}"`).toBe(true);
    }

    // Verify yourself = 1 sprite cue and yourselves = 3 sprite cues
    const yourselfItem = p4Deck.items.find((i) => i.answer === "by yourself");
    const yourselvesItem = p4Deck.items.find((i) => i.answer === "by yourselves");
    expect(yourselfItem.spriteCueCount).toBe(1);
    expect(yourselvesItem.spriteCueCount).toBeGreaterThanOrEqual(2);

    // Zero cross-grade leakage checks
    const p3Raw = JSON.stringify(p3Deck).toLowerCase();
    for (const p4Only of ["a bunch of", "a carton of", "spaghetti", "macaroni", "mp3 player", "shopping centre", "by yourself", "by yourselves", "fourteen dollars"]) {
      expect(p3Raw).not.toContain(p4Only);
    }
    const p4Raw = JSON.stringify(p4Deck).toLowerCase();
    for (const p3Only of ["twelfth", "twentieth", "thirtieth", "parents' day", "sports day", "english camp", "into chunks", "into pieces"]) {
      expect(p4Raw).not.toContain(p3Only);
    }

    // Every spell item's Tier 1 chunks and Tier 2 parts reconstruct the exact answer
    for (const deck of [p3Deck, p4Deck]) {
      for (const item of deck.items) {
        if (item.kind !== "spell") continue;
        expect(item.tier1.chunks.join("")).toBe(item.answer);
        const rebuilt = item.tier2.parts.map((p) => (typeof p === "string" ? p : p.slot)).join("");
        expect(rebuilt).toBe(item.answer);
      }
    }
  });

  it("normalizes curly apostrophes, trailing periods, possessives, HK centre nudge, Tier 1-3 scaling, and Co-Op roles", () => {
    expect(normalizeSpellInput("  parents\u2019   day. ")).toBe("parents' day");

    const parentsDay = p3Deck.items.find((i) => i.answer === "parents' day");
    expect(evaluateSpellAttempt(parentsDay, "Parents\u2019 Day").correct).toBe(true);

    // HK centre gentle nudge (no penalty, preserves streak)
    const shoppingCentre = p4Deck.items.find((i) => i.answer === "a shopping centre");
    const nudgeRes = evaluateSpellAttempt(shoppingCentre, "a shopping center", { streak: 4 });
    expect(nudgeRes.outcome).toBe("nudge");
    expect(nudgeRes.correct).toBe(false);
    expect(nudgeRes.preserveStreak).toBe(true);
    expect(nudgeRes.nextStreak).toBe(4);
    expect(nudgeRes.nudgeMessage).toBe("Try HK spelling: centre");

    // Price optional trailing period
    const priceWords = p4Deck.items.find((i) => i.answer === "fourteen dollars sixty");
    const priceDigits = p4Deck.items.find((i) => i.answer === "$14.60");
    expect(evaluateSpellAttempt(priceWords, "Fourteen dollars sixty.").correct).toBe(true);
    expect(evaluateSpellAttempt(priceDigits, "$14.60.").correct).toBe(true);

    // Daily actions natural possessives
    const tieItem = p4Deck.items.find((i) => i.answer === "tie shoelaces");
    const packItem = p4Deck.items.find((i) => i.answer === "pack a school bag");
    expect(evaluateSpellAttempt(tieItem, "tie his shoelaces").correct).toBe(true);
    expect(evaluateSpellAttempt(packItem, "pack my school bag").correct).toBe(true);

    // Tier 3 crit damage > Tier 2 > Tier 1, plus Striker/Medic/Tank & low-stress miss
    const t1 = evaluateSpellAttempt(parentsDay, "parents' day", { tier: 1, role: "striker", streak: 0 });
    const t2 = evaluateSpellAttempt(parentsDay, "parents' day", { tier: 2, role: "striker", streak: 0 });
    const t3 = evaluateSpellAttempt(parentsDay, "parents' day", { tier: 3, role: "striker", streak: 2 });
    expect(t3.damage).toBeGreaterThan(t2.damage);
    expect(t2.damage).toBeGreaterThan(t1.damage);
    expect(t3.crit).toBe(true);

    const medicHeal = evaluateSpellAttempt(parentsDay, "parents' day", { role: "medic", shieldDamaged: true });
    expect(medicHeal.heal).toBeGreaterThan(0);
    expect(medicHeal.callout).toBe("SHIELD UP!");

    const tankBlock = evaluateSpellAttempt(parentsDay, "parents' day", {
      role: "tank",
      telegraphActive: true,
      answerElapsedMs: 2100
    });
    expect(tankBlock.shieldBlock).toBeGreaterThanOrEqual(2);

    const miss = evaluateSpellAttempt(parentsDay, "parent day");
    expect(miss.correct).toBe(false);
    expect(miss.preserveElimination).toBe(true);
    expect(miss.shieldFlash).toBe(true);

    // Phase boundary checks & full Solo state machine run
    expect(computeRaidPhase("p3", 900, 900)).toBe(1);
    expect(computeRaidPhase("p3", 580, 900)).toBe(2);
    expect(computeRaidPhase("p3", 260, 900)).toBe(3);
    expect(computeRaidPhase("p4", 1200, 1200)).toBe(1);
    expect(computeRaidPhase("p4", 820, 1200)).toBe(2);
    expect(computeRaidPhase("p4", 520, 1200)).toBe(3);
    expect(computeRaidPhase("p4", 220, 1200)).toBe(4);

    const solo = new SoloRaidStateMachine(p3Deck, { tier: 3 });
    let safety = 0;
    while (solo.status !== "victory" && safety < 30) {
      const cur = solo.currentItem;
      solo.submit(cur.kind === "binary" ? cur.correctIndex : cur.answer);
      safety += 1;
    }
    expect(solo.status).toBe("victory");
    expect(solo.bossHp).toBe(0);
  });

  it("executes all 10 HD-2D compositing layers across all 7 campaign phases & 3 pixel buffers with 60 FPS pacing discipline", () => {
    expect(clampDisplayDpr(3)).toBe(2);
    expect(clampFrameDt(0.4)).toBe(0.05);
    expect(POOL_CAPACITY).toBeGreaterThanOrEqual(1500);

    const stats = { getImageDataCalls: 0, drawCalls: 0 };
    const bufferFactory = (w, h) => {
      const m = createMockCanvas(w, h, stats);
      return { cvs: m.cvs, ctx: m.ctx };
    };

    const configs = [
      { aspect: "16:9", isPreview: false, expW: HOST_W, expH: HOST_H },
      { aspect: "4:3", isPreview: false, expW: IPAD_W, expH: IPAD_H },
      { aspect: "16:9", isPreview: true, expW: PREVIEW_W, expH: PREVIEW_H }
    ];

    for (const cfg of configs) {
      const disp = createMockCanvas(cfg.expW, cfg.expH, stats);
      const engine = new Pixel32Engine(disp.cvs, {
        aspect: cfg.aspect,
        isPreview: cfg.isPreview,
        bufferFactory
      });
      expect(engine.bufW).toBe(cfg.expW);
      expect(engine.bufH).toBe(cfg.expH);
      expect(disp.ctx.imageSmoothingEnabled).toBe(false);

      engine.registerScenes(createSpellSceneMap());

      // P.3 Phases 1, 2, 3
      engine.setScene("obsidian_banquet");
      for (const phase of [1, 2, 3]) {
        engine.updateState({
          campaignId: "obsidian_banquet",
          grade: "p3",
          phase,
          bossHp: 900 - (phase - 1) * 320,
          bossMaxHp: 900,
          shieldHp: 90,
          shieldMaxHp: 100,
          telegraph: { active: phase === 2, remainingSec: 3.4, shieldReady: false }
        });
        engine.renderSingleFrame(0.016);
        expect(engine.lastLayerMask).toBe(0b1111111111); // All 10 layers L0..L9
      }

      // P.4 Phases 1, 2, 3, 4
      engine.setScene("neon_nostalgia");
      for (const phase of [1, 2, 3, 4]) {
        engine.updateState({
          campaignId: "neon_nostalgia",
          grade: "p4",
          phase,
          bossHp: 1200 - (phase - 1) * 310,
          bossMaxHp: 1200,
          shieldHp: 92,
          shieldMaxHp: 100,
          telegraph: { active: phase === 3, remainingSec: 2.5, shieldReady: true }
        });
        engine.renderSingleFrame(0.016);
        expect(engine.lastLayerMask).toBe(0b1111111111);
      }
    }

    // Zero per-frame getImageData calls
    expect(stats.getImageDataCalls).toBe(0);
    expect(stats.drawCalls).toBeGreaterThan(200);

    // Hit-stop (35-55ms) & 2-frame chromatic aberration verification
    const vfx = new PixelVFX();
    vfx.triggerPhaseBreak(240, 140);
    expect(vfx.hitStopSec).toBeGreaterThanOrEqual(0.035);
    expect(vfx.hitStopSec).toBeLessThanOrEqual(0.055);
    expect(vfx.step(0.016)).toBe(0); // World frozen during hit-stop
    expect(vfx.chromatic).toBeGreaterThan(0);
  });

  it("serves /spell cleanly, syncs Classroom Raid rooms, preserves LiveVisualTokens & live-watchdog, and enforces 4D isolation", async () => {
    // 1. Unauthenticated /spell redirects to login preserving ?grade & ?room
    const unauth = await exports.default.fetch(
      new Request(`${ORIGIN}/spell?grade=p4&room=AB12CD`, { headers: { Accept: "text/html" } })
    );
    expect(unauth.status).toBe(302);
    expect(unauth.headers.get("Location")).toContain("next=%2Fspell%3Fgrade%3Dp4%26room%3DAB12CD");

    // 2. Authenticated /spell serves HTML with live-watchdog.js & session-guard.js
    const authedHtml = await exports.default.fetch(
      new Request(`${ORIGIN}/spell?grade=p3`, { headers: { Accept: "text/html", Cookie: p3Cookie } })
    );
    expect(authedHtml.status).toBe(200);
    const html = await authedHtml.text();
    expect(html).toContain("/live/live-watchdog.js");
    expect(html).toContain("/session-guard.js");
    expect(html).toContain("The Obsidian Banquet");
    expect(html).toContain("The Neon Nostalgia Citadel");

    // 3. Preserved LiveVisualTokens compatibility
    const tickSlot = LiveVisualTokens.getChoiceStyle("arcade", "true_false", 0);
    const crossSlot = LiveVisualTokens.getChoiceStyle("arcade", "true_false", 1);
    expect(tickSlot.glyph).toBe("tick");
    expect(crossSlot.glyph).toBe("cross");

    // 4. [display name] · [class number] nameplate format
    expect(formatClassNameplate({ display_name: "Lam Siu Ming", class_name: "3A", class_number: 7 })).toBe(
      "Lam Siu Ming · 3A07"
    );

    // 5. Classroom Raid Room Sync & Strict Grade Lock
    const createRes = await apiJson("POST", "/api/spell/room/create", adminCookie, {
      grade: "p3",
      tier: 2,
      class_filter: ""
    });
    expect(createRes.status).toBe(200);
    const created = await createRes.json();
    const roomCode = created.room.code;
    expect(roomCode).toMatch(/^[A-Z0-9]{6}$/);

    // 3A and 4A students join and receive balanced Co-Op roles
    const j1 = await (await apiJson("POST", "/api/spell/room/join", p3Cookie, { code: roomCode })).json();
    const j2 = await (await apiJson("POST", "/api/spell/room/join", p4Cookie, { code: roomCode })).json();
    expect(j1.ok).toBe(true);
    expect(j2.ok).toBe(true);
    expect(j1.me.role).toBe("striker");
    expect(j2.me.role).toBe("tank");

    // Hidden class 4D student (ts1) is blocked from non-4D room
    const join4DBlocked = await apiJson("POST", "/api/spell/room/join", ts1Cookie, { code: roomCode });
    expect(join4DBlocked.status).toBe(403);

    // Cross-grade submission (p4 item into p3 room) is rejected
    const crossGrade = await apiJson("POST", "/api/spell/room/submit", p3Cookie, {
      code: roomCode,
      grade: "p4",
      itemId: "p4-ph1-001",
      correct: true,
      damage: 40
    });
    expect(crossGrade.status).toBe(400);

    // Valid P.3 strike damages boss and updates room state
    const strikeRes = await apiJson("POST", "/api/spell/room/submit", p3Cookie, {
      code: roomCode,
      grade: "p3",
      itemId: "p3-ph1-001",
      correct: true,
      crit: true,
      damage: 52,
      callout: "CRIT!"
    });
    expect(strikeRes.status).toBe(200);
    const afterStrike = await strikeRes.json();
    expect(afterStrike.snapshot.bossHp).toBe(created.snapshot.bossMaxHp - 52);

    // 6. Hidden Class 4D Exclusive Room Isolation (ts1 & admin allowed; 3A/4A blocked)
    const create4DRes = await apiJson("POST", "/api/spell/room/create", adminCookie, {
      grade: "p4",
      tier: 2,
      class_filter: "4D"
    });
    const room4D = (await create4DRes.json()).room.code;

    const p4BlockedFrom4D = await apiJson("POST", "/api/spell/room/join", p4Cookie, { code: room4D });
    expect(p4BlockedFrom4D.status).toBe(403);

    const stateBlockedFrom4D = await exports.default.fetch(
      new Request(`${ORIGIN}/api/spell/room/state?room=${room4D}`, { headers: { Cookie: p4Cookie } })
    );
    expect(stateBlockedFrom4D.status).toBe(403);

    const ts1Join4D = await apiJson("POST", "/api/spell/room/join", ts1Cookie, { code: room4D });
    expect(ts1Join4D.status).toBe(200);

    const adminState4D = await exports.default.fetch(
      new Request(`${ORIGIN}/api/spell/room/state?room=${room4D}`, { headers: { Cookie: adminCookie } })
    );
    expect(adminState4D.status).toBe(200);
  });
});
