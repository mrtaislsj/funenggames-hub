import { env, exports } from "cloudflare:workers";
import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import {
  checkPadletContent,
  containsUnicodeEmoji,
  PENALTY_ERROR_MESSAGE,
  PRIMARY_SAFE_ALLOWLIST
} from "../public/padlet/padlet-profanity.js";
import { NOTE_STYLE_ITEMS } from "../lib/catalog.js";
import { PINBOARD_THEME_CATALOG } from "../public/pinboard/pb-themes.js";
import { NOTE_FORMAT_CATALOG, REACTION_STAMPS } from "../public/pinboard/pb-notes.js";
import { PINBOARD_MODE_CATALOG } from "../public/pinboard/pb-modes.js";
import { MAX_POOLED_PARTICLES } from "../public/pinboard/pb-vfx.js";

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

async function apiGet(path, cookie) {
  return exports.default.fetch(
    new Request(`${ORIGIN}${path}`, {
      method: "GET",
      headers: cookie ? { Cookie: cookie } : {}
    })
  );
}

async function apiSend(method, path, cookie, body) {
  return exports.default.fetch(
    new Request(`${ORIGIN}${path}`, {
      method,
      headers: {
        "Content-Type": "application/json",
        Origin: ORIGIN,
        ...(cookie ? { Cookie: cookie } : {})
      },
      body: JSON.stringify(body)
    })
  );
}

describe("Class Pinboard: Zero-Emoji / Zero-SVG Audit & Trilingual Profanity Engine", () => {
  it("serves all public/padlet/* assets with strictly ZERO Unicode emojis and ZERO <svg> tags", async () => {
    const assetPaths = [
      "/padlet/padlet-board.js",
      "/padlet/padlet-icons.js",
      "/padlet/padlet-image-picker.js",
      "/padlet/padlet-minigame.js",
      "/padlet/padlet-export.js",
      "/padlet/padlet-profanity.js",
      "/padlet/padlet.css",
      "/pinboard/pb-main.js",
      "/pinboard/pb-stage.js",
      "/pinboard/pb-vfx.js",
      "/pinboard/pb-notes.js",
      "/pinboard/pb-modes.js",
      "/pinboard/pb-themes.js",
      "/pinboard/pb-audio.js",
      "/pinboard/pinboard.css",
      "/live/live-watchdog.js"
    ];
    for (const p of assetPaths) {
      const res = await exports.default.fetch(new Request(`${ORIGIN}${p}`));
      expect(res.status, `Expected 200 for ${p}`).toBe(200);
      const src = await res.text();
      expect(src.length).toBeGreaterThan(100);
      expect(containsUnicodeEmoji(src), `Emoji found in ${p}`).toBe(false);
      expect(/<\s*svg\b/i.test(src), `<svg> found in ${p}`).toBe(false);
      expect(/data:image\/svg/i.test(src), `SVG data URI found in ${p}`).toBe(false);
      expect(src.includes("Add Kid-Safe Picture"), `Legacy button label found in ${p}`).toBe(false);
    }
  });

  it("defines the 5 Mega Shop sticky-note cosmetics at the exact requested prices", () => {
    expect(NOTE_STYLE_ITEMS.map((i) => [i.id, i.price])).toEqual([
      ["pixel_notebook", 120],
      ["rune_parchment", 180],
      ["neon_arcade", 220],
      ["safari_grass", 260],
      ["royal_scroll", 350]
    ]);
  });

  it("blocks English, Cantonese, and Chinese profanity, evasions, and Unicode emojis while allowing all P.3/P.4 safe words", () => {
    // Primary School Safe-Word Allowlist must NEVER false-positive
    const requiredSafe = [
      "class",
      "glass",
      "grass",
      "pass",
      "hello",
      "shell",
      "grape",
      "cockroach",
      "peacock",
      "pencil",
      "button",
      "butter",
      "Saturday",
      "title",
      "assess"
    ];
    for (const word of [...requiredSafe, ...PRIMARY_SAFE_ALLOWLIST.slice(0, 40)]) {
      const r = checkPadletContent(`On Saturday our ${word} lesson was wonderful and exciting!`);
      expect(r.ok, `False positive on safe word: ${word}`).toBe(true);
    }
    expect(checkPadletContent("我們今天去香港公園野餐，食物十分美味！").ok).toBe(true);

    // Regression tests: previously false-positive everyday student phrases must pass
    const falsePositiveSafeSamples = [
      "I am in Class 2B and I have 2 books and a 2B pencil.",
      "Let's read Lesson 9 and Question 9 on 9 May!",
      "At 9 upstairs we met our teacher.",
      "That is very good 你好!",
      "我媽媽的禮物和爸媽的車很漂亮！",
      "這個故事包含家人、老母雞和古老味道。",
      "我明白目前需要用硬膠尺，國王八歲了。",
      "He'll bring his lunchbox tomorrow.",
      "Ha! Let's chat and open your SB p.12!",
      "Use a hoe in the garden, he sniggered.",
      "Wing Lun and Mei Lan played together."
    ];
    for (const safeSample of falsePositiveSafeSamples) {
      expect(checkPadletContent(safeSample).ok, `False positive on: ${safeSample}`).toBe(true);
    }

    // Benign emojis (lollipop, smiley, heart, flag) are allowed (constructed via code points so test file stays emoji-free)
    const lollipopEmoji = String.fromCodePoint(0x1f36d);
    const grinEmoji = String.fromCodePoint(0x1f600);
    const heartDingbat = String.fromCodePoint(0x2764);
    const hkFlag = String.fromCodePoint(0x1f1ed) + String.fromCodePoint(0x1f1f0);
    expect(checkPadletContent(`Yummy ${lollipopEmoji}`).ok).toBe(true);
    expect(checkPadletContent(`Good morning ${grinEmoji}`).ok).toBe(true);
    expect(checkPadletContent(`I love school ${heartDingbat}`).ok).toBe(true);
    expect(checkPadletContent(`Hong Kong ${hkFlag}`).ok).toBe(true);

    // Explicitly vulgar emojis are blocked with reason "emoji"
    const middleFinger = String.fromCodePoint(0x1f595);
    const swearingFace = String.fromCodePoint(0x1f92c);
    const adult18 = String.fromCodePoint(0x1f51e);
    const poopEmoji = String.fromCodePoint(0x1f4a9);
    expect(checkPadletContent(`Look ${middleFinger}`).reason).toBe("emoji");
    expect(checkPadletContent(`No ${swearingFace}`).reason).toBe("emoji");
    expect(checkPadletContent(`Watch ${adult18}`).reason).toBe("emoji");
    expect(checkPadletContent(`Haha ${poopEmoji}`).reason).toBe("emoji");

    // English + leetspeak + spacing + repeat-collapse evasions
    const badSamples = [
      "f u c k this",
      "fuuuuck",
      "f@ck",
      "s h 1 t",
      "b!tch",
      "you are an a$$",
      // Cantonese Traditional + homophones + Jyutping / HK shorthand
      "屌你",
      "仆 街",
      "含撚",
      "食屎",
      "死全家",
      "冚家剷",
      "痴線",
      "白痴",
      "蠢豬",
      "死開",
      "d.i.u",
      "dllm",
      "on9",
      "pokgai",
      "you are pk",
      "hamkachan",
      "7頭",
      "7 頭",
      "9up",
      "叼你",
      // Mandarin Traditional & Simplified
      "他媽的",
      "他妈的",
      "操你",
      "草泥馬",
      "草.泥.马",
      "傻.逼",
      "傻 B",
      "shabi",
      "媽的",
      "d你",
      "尼瑪",
      "滾蛋",
      "滚蛋",
      "去死",
      "王八蛋",
      "混蛋",
      "神經病",
      "神经病",
      "白目"
    ];
    for (const sample of badSamples) {
      const res = checkPadletContent(sample);
      expect(res.ok, `Failed to catch: ${sample}`).toBe(false);
      expect(res.reason).toBe("profanity");
    }
  });
});

describe("Class Pinboard D1 Endpoints, 50-Coin Penalty, Mystery Reveal, Moderation & Rewards", () => {
  beforeAll(async () => {
    await env.DB.prepare(
      `CREATE TABLE IF NOT EXISTS users (
        login_id TEXT PRIMARY KEY, password TEXT NOT NULL, display_name TEXT NOT NULL, full_name TEXT NOT NULL,
        class TEXT NOT NULL, class_number INTEGER NOT NULL, role TEXT NOT NULL, points INTEGER NOT NULL DEFAULT 0
      )`
    ).run();
  });

  beforeEach(async () => {
    await env.DB.batch(
      [
        "score_logs",
        "user_profiles",
        "user_inventory",
        "game_progress",
        "game_settings",
        "login_attempts",
        "item_stock",
        "class_feature_locks",
        "class_warfare",
        "class_warfare_logs",
        "class_warfare_contributors",
        "class_warfare_seasons",
        "padlet_boards",
        "padlet_posts",
        "padlet_likes",
        "padlet_reactions",
        "padlet_dot_votes",
        "padlet_proofread_slips",
        "padlet_comments",
        "padlet_templates",
        "pinboard_sessions",
        "greenhouse_seeds",
        "live_question_sets",
        "live_rooms"
      ].map((t) => env.DB.prepare(`DROP TABLE IF EXISTS ${t}`))
    );
    await env.DB.prepare("DELETE FROM users").run();
    await env.DB.prepare(
      `INSERT INTO users (login_id, password, display_name, full_name, class, class_number, role, points) VALUES
       ('slsj23002', '20160512', 'Alice', 'Alice Chan', '4A', 12, 'student', 200),
       ('slsj23004', '20160708', 'Chloe', 'Chloe Wong', '4A', 18, 'student', 30),
       ('slsj23005', '20160809', 'Derek', 'Derek Lam', '4A', 20, 'student', 100),
       ('slsj23006', '20160910', 'Emma', 'Emma Ho', '4A', 22, 'student', 100),
       ('slsj23003', '20160601', 'Bob', 'Bob Lee', '3A', 5, 'student', 150),
       ('ts1', '20160101', 'Test Hidden One', 'Test Hidden One', '4D', 1, 'student', 180),
       ('ts2', '20160102', 'Test Hidden Two', 'Test Hidden Two', '4D', 2, 'student', 180),
       ('teacher1', 'adminpass', 'Mr Tai', 'Michael Tai', '4A', 0, 'admin', 500)`
    ).run();
  });

  it("enforces the 50-Coin Fine & score_logs audit on profanity or emoji posts and comments (flooring at 0 coins)", async () => {
    const teacher = await loginAs("teacher1", "adminpass");
    const alice = await loginAs("slsj23002", "20160512"); // 200 coins
    const chloe = await loginAs("slsj23004", "20160708"); // 30 coins

    const bRes = await (
      await apiSend("POST", "/api/padlet/boards", teacher, {
        className: "4A",
        title: "Weekend Story Wall",
        promptText: "Write about your weekend!",
        requirePostApproval: false
      })
    ).json();
    expect(bRes.ok).toBe(true);
    const boardId = bRes.board.id;

    // 1. Alice tries to post Cantonese profanity -> rejected, 200 -> 150 coins, logged in score_logs
    const badPostRes = await apiSend("POST", "/api/padlet/post", alice, {
      boardId,
      bodyText: "This homework is 仆 街"
    });
    expect(badPostRes.status).toBe(400);
    const badPost = await badPostRes.json();
    expect(badPost.ok).toBe(false);
    expect(badPost.penalized).toBe(true);
    expect(badPost.fine).toBe(50);
    expect(badPost.points).toBe(150);
    expect(badPost.error).toBe(PENALTY_ERROR_MESSAGE);

    // Verify 0 posts were inserted
    const postCnt = await env.DB.prepare("SELECT COUNT(*) AS cnt FROM padlet_posts").first();
    expect(postCnt.cnt).toBe(0);

    // Verify score_logs audit row
    const logRow = await env.DB.prepare(
      "SELECT game, score, points_awarded FROM score_logs WHERE login_id = 'slsj23002' AND game = 'padlet_penalty'"
    ).first();
    expect(logRow).toEqual({ game: "padlet_penalty", score: 0, points_awarded: -50 });

    // 2. Alice posts a clean sentence -> succeeds
    const cleanPost = await (
      await apiSend("POST", "/api/padlet/post", alice, {
        boardId,
        bodyText: "Last Saturday our class visited a fascinating museum!"
      })
    ).json();
    expect(cleanPost.ok).toBe(true);

    // 3. Chloe (30 coins) tries to post a comment containing a vulgar emoji -> rejected, 30 -> 0 coins (floored at 0)
    const vulgarEmoji = String.fromCodePoint(0x1f595);
    const badCommentRes = await apiSend("POST", "/api/padlet/comment", chloe, {
      postId: cleanPost.post.id,
      bodyText: `Great story ${vulgarEmoji}`
    });
    expect(badCommentRes.status).toBe(400);
    const badComment = await badCommentRes.json();
    expect(badComment.penalized).toBe(true);
    expect(badComment.points).toBe(0);
    expect(badComment.error).toBe(PENALTY_ERROR_MESSAGE);

    const commentCnt = await env.DB.prepare("SELECT COUNT(*) AS cnt FROM padlet_comments").first();
    expect(commentCnt.cnt).toBe(0);

    // 4. Image search rejects profanity / unsafe terms with HTTP 400
    const badImg = await apiGet("/api/padlet/image-search?q=d.i.u", alice);
    expect(badImg.status).toBe(400);
  });

  it("supports Mega Shop note styles, Mystery Reveal redaction, Teacher Moderation, Coins/Bonds payouts, Templates, Comic Relay & Mini-Games", async () => {
    const teacher = await loginAs("teacher1", "adminpass");
    const alice = await loginAs("slsj23002", "20160512");
    const chloe = await loginAs("slsj23004", "20160708");
    const derek = await loginAs("slsj23005", "20160809");
    const emma = await loginAs("slsj23006", "20160910");

    // 1. Alice buys & equips pixel_notebook (120 Coins) in Mega Shop
    const buyRes = await (await apiSend("POST", "/api/shop/buy", alice, { itemId: "pixel_notebook" })).json();
    expect(buyRes.ok).toBe(true);
    expect(buyRes.points).toBe(80);
    expect(buyRes.equipped.equipped_note_style).toBe("pixel_notebook");

    // 2. Teacher creates a Mystery Reveal board with Target Vocab & Approval Queue
    const createRes = await (
      await apiSend("POST", "/api/padlet/boards", teacher, {
        className: "4A",
        title: "Hong Kong Food Wall",
        promptText: "Describe your favourite HK dish!",
        layoutType: "comic_4",
        vocab: ["harbour", "noodles"],
        starters: ["Yesterday I tasted..."],
        mysteryReveal: true,
        maxPostsPerStudent: 1,
        requirePostApproval: true,
        rewardCoins: 10
      })
    ).json();
    expect(createRes.ok).toBe(true);
    const boardId = createRes.board.id;

    // 3. Alice claims Comic Panel (row 0, col 0) using BOTH target vocab ("noodles") AND Word Wizard ("delicious")
    const alicePost = await (
      await apiSend("POST", "/api/padlet/post", alice, {
        boardId,
        comicRow: 0,
        columnIndex: 0,
        bodyText: "Yesterday I tasted delicious beef noodles near the harbour!"
      })
    ).json();
    expect(alicePost.ok).toBe(true);
    expect(alicePost.post.status).toBe("pending");
    expect(alicePost.post.author_note_style).toBe("pixel_notebook");
    expect(alicePost.post.vocab_matched).toBe(1);
    expect(alicePost.post.word_wizard).toBe(1);

    // Duplicate comic panel claim on (row 0, col 0) is blocked; maxPostsPerStudent = 1 is also enforced
    const dupPanel = await apiSend("POST", "/api/padlet/post", chloe, {
      boardId,
      comicRow: 0,
      columnIndex: 0,
      bodyText: "I liked egg waffles at school."
    });
    expect(dupPanel.status).toBe(409);

    // Chloe, Derek, Emma claim panels 1, 2, 3
    expect(
      (await apiSend("POST", "/api/padlet/post", chloe, { boardId, comicRow: 0, columnIndex: 1, bodyText: "Next we shared warm egg waffles." })).status
    ).toBe(201);
    expect(
      (await apiSend("POST", "/api/padlet/post", derek, { boardId, comicRow: 0, columnIndex: 2, bodyText: "Suddenly the crowded cafe ran out of tea!" })).status
    ).toBe(201);
    expect(
      (await apiSend("POST", "/api/padlet/post", emma, { boardId, comicRow: 0, columnIndex: 3, bodyText: "Finally the cheerful chef baked fresh tarts." })).status
    ).toBe(201);

    // 4. Teacher approves Alice with Approve + Golden Pin (+10 base + 5 Vocab Star + 5 Word Wizard + 15 Golden Pin = +35 Coins & Bonds)
    const modAlice = await (
      await apiSend("POST", "/api/padlet/moderate", teacher, {
        action: "approve_golden",
        postId: alicePost.post.id
      })
    ).json();
    expect(modAlice.ok).toBe(true);
    expect(modAlice.coinsAwarded).toBe(35);
    expect(modAlice.bondsAwarded).toBe(35);

    // Teacher approves all remaining pending posts
    const modAll = await (
      await apiSend("POST", "/api/padlet/moderate", teacher, {
        action: "approve_all",
        boardId
      })
    ).json();
    expect(modAll.ok).toBe(true);
    expect(modAll.approvedPostsCount).toBe(3);

    // 5. While Mystery Reveal is active, Chloe sees her own post unsealed, but Alice's post is sealed on the server!
    const chloeBoardSealed = await (await apiGet(`/api/padlet/board?boardId=${boardId}`, chloe)).json();
    expect(chloeBoardSealed.ok).toBe(true);
    const aliceAsSeenByChloe = chloeBoardSealed.posts.find((p) => p.id === alicePost.post.id);
    expect(aliceAsSeenByChloe.sealed).toBe(true);
    expect(aliceAsSeenByChloe.body_text).toBe("");

    // 6. Teacher clicks Reveal All + adds Comic Row #2
    const revealRes = await (
      await apiSend("PATCH", `/api/padlet/boards/${boardId}`, teacher, {
        revealAll: true,
        addComicRow: true
      })
    ).json();
    expect(revealRes.ok).toBe(true);
    expect(revealRes.board.mystery_reveal).toBe(0);
    expect(revealRes.board.comic_rows).toBe(2);

    // Now Chloe sees Alice's full sentence unsealed immediately (edge cache invalidated!)
    const chloeBoardOpen = await (await apiGet(`/api/padlet/board?boardId=${boardId}`, chloe)).json();
    const aliceUnsealed = chloeBoardOpen.posts.find((p) => p.id === alicePost.post.id);
    expect(aliceUnsealed.sealed).toBe(false);
    expect(aliceUnsealed.body_text).toContain("delicious beef noodles");

    // 7. Likes, Guided Praise, Hall of Fame & Mini-Game Claim (+10 Coins & Bonds once per board)
    const likeRes = await (await apiSend("POST", "/api/padlet/like", chloe, { postId: alicePost.post.id })).json();
    expect(likeRes.likesCount).toBe(1);

    const praiseRes = await (
      await apiSend("POST", "/api/padlet/comment", chloe, {
        postId: alicePost.post.id,
        bodyText: "Good sentence!"
      })
    ).json();
    expect(praiseRes.ok).toBe(true);
    expect(praiseRes.comment.status).toBe("approved");

    await apiSend("POST", "/api/padlet/moderate", teacher, {
      action: "hall_of_fame",
      postId: alicePost.post.id
    });
    const hofRes = await (await apiGet("/api/padlet/hall-of-fame", chloe)).json();
    expect(hofRes.posts.length).toBe(1);
    expect(hofRes.posts[0].id).toBe(alicePost.post.id);

    const mg1 = await (
      await apiSend("POST", "/api/padlet/minigame-claim", chloe, { boardId, gameMode: "vocab", score: 4 })
    ).json();
    expect(mg1.ok).toBe(true);
    expect(mg1.alreadyClaimed).toBe(false);
    expect(mg1.coinsAwarded).toBe(10);
    expect(mg1.bondsAwarded).toBe(10);

    const mg2 = await (
      await apiSend("POST", "/api/padlet/minigame-claim", chloe, { boardId, gameMode: "author", score: 4 })
    ).json();
    expect(mg2.alreadyClaimed).toBe(true);
    expect(mg2.coinsAwarded).toBe(0);

    // 8. Save as Template & Launch across ALL 7 classes (3A - 4C)
    const saveTpl = await (
      await apiSend("POST", "/api/padlet/templates", teacher, { boardId, name: "HK Food Comic Template" })
    ).json();
    expect(saveTpl.ok).toBe(true);

    const launchTpl = await (
      await apiSend("POST", "/api/padlet/templates", teacher, {
        action: "launch",
        templateId: saveTpl.template.id,
        allClasses: true
      })
    ).json();
    expect(launchTpl.ok).toBe(true);
    expect(launchTpl.boards.length).toBe(7);
  });

  it("serves standalone /pinboard cleanly, enforces Add Picture label, 14 themes, 12 note styles, 600+ pool, 4D isolation & forced redirects", async () => {
    // 1. Verify catalog requirements (14 themes: 7 static + 7 animated, 12 note styles, 600+ particle pool)
    expect(PINBOARD_THEME_CATALOG.length).toBe(14);
    expect(PINBOARD_THEME_CATALOG.filter((t) => t.category === "static").length).toBe(7);
    expect(PINBOARD_THEME_CATALOG.filter((t) => t.category === "animated").length).toBe(7);
    expect(NOTE_FORMAT_CATALOG.length).toBe(12);
    expect(REACTION_STAMPS.map((r) => r.id)).toEqual(["star", "applause", "lightbulb", "heart"]);
    expect(MAX_POOLED_PARTICLES).toBeGreaterThanOrEqual(600);

    // 2. Unauthenticated GET /pinboard redirects to login
    const unauthRes = await apiGet("/pinboard", "");
    expect(unauthRes.status).toBe(302);
    expect(unauthRes.headers.get("Location")).toContain("next=%2Fpinboard");

    const teacher = await loginAs("teacher1", "adminpass");
    const alice = await loginAs("slsj23002", "20160512"); // 4A, class_number 12
    const bob = await loginAs("slsj23003", "20160601"); // 3A, class_number 5
    const ts1 = await loginAs("ts1", "20160101"); // 4D, class_number 1

    // 3. Authenticated GET /pinboard, /pinboard.html, and /pinboard/ serve HTML (200, zero redirect loop) with zero SVGs/emojis and exact "Add Picture" label
    for (const route of ["/pinboard", "/pinboard.html", "/pinboard/"]) {
      const pageRes = await apiGet(route, alice);
      expect(pageRes.status).toBe(200);
      expect(pageRes.headers.get("Location")).toBeNull();
      const html = await pageRes.text();
      expect(containsUnicodeEmoji(html)).toBe(false);
      expect(/<\s*svg\b/i.test(html)).toBe(false);
      expect(html).toContain("<span>Add Picture</span>");
      expect(html).not.toContain("Add Kid-Safe Picture");
    }

    // 4. Teacher starts Class Pinboard session for 4A with animated theme anim_sakura
    const startRes = await (
      await apiSend("POST", "/api/pinboard/session/start", teacher, {
        classes: ["4A"],
        title: "4A Kyoto Poetry Wall",
        promptText: "Describe spring in Hong Kong!",
        themeId: "anim_sakura",
        requirePostApproval: false
      })
    ).json();
    expect(startRes.ok).toBe(true);
    const board4AId = startRes.board.id;

    // 4A student polling /api/live/active sees pinboard_session.active === true; 3A & 4D do not
    const aliceWatch = await (await apiGet("/api/live/active", alice)).json();
    expect(aliceWatch.pinboard_session.active).toBe(true);
    expect(aliceWatch.pinboard_session.session.board_id).toBe(board4AId);
    expect(aliceWatch.pinboard_session.session.theme_id).toBe("anim_sakura");

    const bobWatch = await (await apiGet("/api/live/active", bob)).json();
    expect(bobWatch.pinboard_session.active).toBe(false);

    // Navigating to /greenhouse.html as 4A student during active Pinboard session force-redirects to /pinboard
    const ghRedirect = await apiGet("/greenhouse.html", alice);
    expect(ghRedirect.status).toBe(302);
    expect(ghRedirect.headers.get("Location")).toContain(`/pinboard?boardId=${board4AId}`);

    // Admin is exempt from forced redirects
    const adminGh = await apiGet("/greenhouse.html", teacher);
    expect(adminGh.status).toBe(200);

    // 5. Author format ([display name] · [class number] without "No.", and "Mr Tai · Staff") + Add Picture Polaroid default
    const tinyJpegDataUrl = "data:image/jpeg;base64,/9j/4AAQSkZJRgABAQEASABIAAD/2wBDAP//////////////////////////////////////////////////////////////////////////////////////wgALCAABAAEBAREA/8QAFBABAAAAAAAAAAAAAAAAAAAAAP/aAAgBAQABPxA=";
    const alicePicPost = await (
      await apiSend("POST", "/api/padlet/post", alice, {
        boardId: board4AId,
        bodyText: "Victoria Harbour looks wonderful at sunset!",
        imageUrl: tinyJpegDataUrl,
        posX: 120,
        posY: -80
      })
    ).json();
    expect(alicePicPost.ok).toBe(true);
    expect(alicePicPost.post.note_format).toBe("polaroid_frame");
    expect(alicePicPost.post.author_tag).toBe("Alice \u00b7 12");
    expect(alicePicPost.post.author_tag.includes("No.")).toBe(false);

    // SVG data URIs are strictly stripped
    const teacherPost = await (
      await apiSend("POST", "/api/padlet/post", teacher, {
        boardId: board4AId,
        bodyText: "Remember to use rich adjectives!",
        noteFormat: "ribbon_banner",
        imageUrl: "data:image/svg+xml;base64,PHN2Zz48L3N2Zz4="
      })
    ).json();
    expect(teacherPost.ok).toBe(true);
    expect(teacherPost.post.image_url).toBe("");
    expect(teacherPost.post.author_tag).toBe("Mr Tai \u00b7 Staff");

    // 6. Stamp reactions, Spotlight & Note drag layout persistence
    const reactRes = await (
      await apiSend("POST", "/api/pinboard/react", alice, {
        postId: alicePicPost.post.id,
        reactionType: "star"
      })
    ).json();
    expect(reactRes.ok).toBe(true);
    expect(reactRes.reactions.star).toBe(1);

    const spotRes = await (
      await apiSend("POST", "/api/pinboard/session/spotlight", teacher, {
        boardId: board4AId,
        postId: alicePicPost.post.id,
        themeId: "anim_starlight"
      })
    ).json();
    expect(spotRes.ok).toBe(true);
    expect(spotRes.spotlightPostId).toBe(alicePicPost.post.id);
    expect(spotRes.themeId).toBe("anim_starlight");

    const moveRes = await (
      await apiSend("POST", "/api/pinboard/note-layout", alice, {
        postId: alicePicPost.post.id,
        posX: 245,
        posY: 110
      })
    ).json();
    expect(moveRes.ok).toBe(true);

    // End 4A Pinboard session -> releases class redirect lock
    const end4A = await (
      await apiSend("POST", "/api/pinboard/session/end", teacher, { classes: ["4A"] })
    ).json();
    expect(end4A.ok).toBe(true);
    const aliceAfterEnd = await (await apiGet("/api/live/active", alice)).json();
    expect(aliceAfterEnd.pinboard_session.active).toBe(false);

    // 7. Strict Hidden Class 4D Isolation (ts1, ts2 & admin ONLY)
    const start4D = await (
      await apiSend("POST", "/api/pinboard/session/start", teacher, {
        classes: ["4D"],
        title: "4D Isolated Sandbox Board",
        themeId: "anim_aurora_night",
        requirePostApproval: false
      })
    ).json();
    expect(start4D.ok).toBe(true);
    const board4DId = start4D.board.id;

    const ts1Watch = await (await apiGet("/api/live/active", ts1)).json();
    expect(ts1Watch.pinboard_session.active).toBe(true);
    expect(ts1Watch.pinboard_session.session.board_id).toBe(board4DId);

    const aliceDuring4D = await (await apiGet("/api/live/active", alice)).json();
    expect(aliceDuring4D.pinboard_session.active).toBe(false);

    // 4A student cannot view or post to 4D board
    const aliceRead4D = await apiGet(`/api/padlet/board?boardId=${board4DId}`, alice);
    expect(aliceRead4D.status).toBe(403);

    // 4D student posts & gets Hall of Fame -> visible to ts1 and admin, hidden from 4A
    const ts1Post = await (
      await apiSend("POST", "/api/padlet/post", ts1, {
        boardId: board4DId,
        bodyText: "Aurora borealis over the snowy pine forest."
      })
    ).json();
    expect(ts1Post.ok).toBe(true);
    expect(ts1Post.post.author_tag).toBe("Test Hidden One \u00b7 1");

    await apiSend("POST", "/api/padlet/moderate", teacher, {
      action: "hall_of_fame",
      postId: ts1Post.post.id
    });

    const aliceHof = await (await apiGet("/api/padlet/hall-of-fame", alice)).json();
    expect(aliceHof.posts.some((p) => p.author_class === "4D")).toBe(false);

    const ts1Hof = await (await apiGet("/api/padlet/hall-of-fame", ts1)).json();
    expect(ts1Hof.posts.some((p) => p.id === ts1Post.post.id)).toBe(true);

    const adminHof = await (await apiGet("/api/padlet/hall-of-fame", teacher)).json();
    expect(adminHof.posts.some((p) => p.id === ts1Post.post.id)).toBe(true);
  });

  it("migrates pre-existing legacy 5-table production D1 schema cleanly without 500 Internal server error", async () => {
    // Seed the exact legacy 5-table schema from v1 (missing sections_json, post_reveal_mode, media_type, audio_url, map_x, etc.)
    await env.DB.batch([
      env.DB.prepare(`
        CREATE TABLE padlet_boards (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          class_name TEXT NOT NULL,
          title TEXT NOT NULL,
          prompt_text TEXT NOT NULL DEFAULT '',
          theme_id TEXT NOT NULL DEFAULT 'corkboard',
          layout_type TEXT NOT NULL DEFAULT 'wall',
          columns_json TEXT NOT NULL DEFAULT '[]',
          starters_json TEXT NOT NULL DEFAULT '[]',
          vocab_json TEXT NOT NULL DEFAULT '[]',
          mystery_reveal INTEGER NOT NULL DEFAULT 0,
          max_posts_per_student INTEGER NOT NULL DEFAULT 0,
          status TEXT NOT NULL DEFAULT 'open',
          require_post_approval INTEGER NOT NULL DEFAULT 1,
          allow_likes INTEGER NOT NULL DEFAULT 1,
          allow_comments INTEGER NOT NULL DEFAULT 1,
          require_comment_approval INTEGER NOT NULL DEFAULT 1,
          reward_coins INTEGER NOT NULL DEFAULT 10,
          created_by TEXT NOT NULL,
          created_ms INTEGER NOT NULL,
          updated_ms INTEGER NOT NULL
        )
      `),
      env.DB.prepare(`
        CREATE TABLE padlet_posts (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          board_id INTEGER NOT NULL,
          comic_row INTEGER NOT NULL DEFAULT 0,
          column_index INTEGER NOT NULL DEFAULT 0,
          author_login_id TEXT NOT NULL,
          author_display_name TEXT NOT NULL,
          author_class TEXT NOT NULL,
          author_pet TEXT NOT NULL DEFAULT '',
          author_note_style TEXT NOT NULL DEFAULT 'pastel',
          card_color TEXT NOT NULL DEFAULT '#fff9c4',
          body_text TEXT NOT NULL,
          image_url TEXT NOT NULL DEFAULT '',
          image_thumb_url TEXT NOT NULL DEFAULT '',
          is_golden_pin INTEGER NOT NULL DEFAULT 0,
          is_hall_of_fame INTEGER NOT NULL DEFAULT 0,
          vocab_matched INTEGER NOT NULL DEFAULT 0,
          word_wizard INTEGER NOT NULL DEFAULT 0,
          status TEXT NOT NULL DEFAULT 'approved',
          likes_count INTEGER NOT NULL DEFAULT 0,
          created_ms INTEGER NOT NULL
        )
      `),
      env.DB.prepare("CREATE TABLE padlet_likes (post_id INTEGER NOT NULL, login_id TEXT NOT NULL, PRIMARY KEY (post_id, login_id))"),
      env.DB.prepare("CREATE TABLE padlet_comments (id INTEGER PRIMARY KEY AUTOINCREMENT, post_id INTEGER NOT NULL, board_id INTEGER NOT NULL, author_login_id TEXT NOT NULL, author_display_name TEXT NOT NULL, body_text TEXT NOT NULL, status TEXT NOT NULL DEFAULT 'approved', created_ms INTEGER NOT NULL)"),
      env.DB.prepare("CREATE TABLE padlet_templates (id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT NOT NULL, prompt_text TEXT NOT NULL DEFAULT '', theme_id TEXT NOT NULL DEFAULT 'corkboard', layout_type TEXT NOT NULL DEFAULT 'wall', columns_json TEXT NOT NULL DEFAULT '[]', starters_json TEXT NOT NULL DEFAULT '[]', vocab_json TEXT NOT NULL DEFAULT '[]', settings_json TEXT NOT NULL DEFAULT '{}', created_by TEXT NOT NULL, created_ms INTEGER NOT NULL)"),
      env.DB.prepare(
        "CREATE TABLE pinboard_sessions (class_name TEXT PRIMARY KEY, is_active INTEGER NOT NULL DEFAULT 0, theme_id TEXT NOT NULL DEFAULT 'cork', allow_student_posts INTEGER NOT NULL DEFAULT 1, spotlight_post_id INTEGER NOT NULL DEFAULT 0, started_by TEXT NOT NULL DEFAULT '', updated_ms INTEGER NOT NULL DEFAULT 0)"
      ),
      env.DB.prepare(
        "INSERT INTO padlet_boards (class_name, title, prompt_text, theme_id, layout_type, require_post_approval, created_by, created_ms, updated_ms) VALUES ('4A', 'Legacy Production Wall', 'Legacy prompt', 'corkboard', 'wall', 0, 'teacher1', 1700000000000, 1700000000000)"
      )
    ]);

    const teacher = await loginAs("teacher1", "adminpass");
    const alice = await loginAs("slsj23002", "20160512");

    // 1. Listing & loading legacy board upgrades schema cleanly with 200 OK (no 500 Internal server error)
    const listRes = await apiGet("/api/pinboard/boards", alice);
    expect(listRes.status).toBe(200);
    const listData = await listRes.json();
    expect(listData.ok).toBe(true);
    expect(listData.boards.length).toBe(1);

    const legacyId = listData.boards[0].id;
    const snapRes = await apiGet(`/api/pinboard/board?boardId=${legacyId}`, alice);
    expect(snapRes.status).toBe(200);

    // 2. Starting a live session & posting a voice cassette note onto the migrated legacy board succeeds cleanly
    const startRes = await apiSend("POST", "/api/pinboard/session/start", teacher, {
      classes: ["4A"],
      boardId: legacyId,
      layoutType: "columns",
      sections: ["Past", "Present", "Future"]
    });
    expect(startRes.status).toBe(200);

    const postRes = await apiSend("POST", "/api/padlet/post", alice, {
      boardId: legacyId,
      sectionIndex: 1,
      titleText: "My English Progress",
      bodyText: "Today I can read English storybooks by myself!",
      audioUrl: "data:audio/webm;base64,GkXfo59ChoEBQveBAULygQRC84EIQoKEd2VibUKHgQRChYECGFOAZwH/////////",
      audioPeaks: [0.2, 0.55, 0.82, 0.44, 0.68]
    });
    expect(postRes.status).toBe(201);
  });

  it("supports all 9 Pinboard modes, Cassette Voice & Sketch media, Post Reveals, Comment Presets, Peer Proofreading (+3), 3-Sticker Dot Voting, Mastery Seal (+10 + Seed), Duplication & Quiz Deck Export", async () => {
    expect(PINBOARD_MODE_CATALOG.map((m) => m.id)).toEqual([
      "wall",
      "columns",
      "grid",
      "table",
      "freeform",
      "rows",
      "timeline",
      "stream",
      "map"
    ]);

    const teacher = await loginAs("teacher1", "adminpass");
    const alice = await loginAs("slsj23002", "20160512"); // 4A, 200 coins
    const chloe = await loginAs("slsj23004", "20160708"); // 4A, 30 coins

    // 1. Create a board in Columns mode (sections forced ON), Post Reveal ON, Dot Voting ON, Comment Mode = presets_only
    const createRes = await (
      await apiSend("POST", "/api/pinboard/boards", teacher, {
        classes: ["4A"],
        title: "Unit 5 Grammar & Adventure",
        promptText: "Use target vocabulary in your sentence!",
        themeId: "anim_lantern_sky",
        layoutType: "columns",
        sections: ["Morning", "Afternoon", "Evening"],
        sentenceStarters: ["Yesterday, I ___ because ___."],
        targetVocab: ["carefully", "harbour", "lantern"],
        postRevealMode: true,
        requireApproval: false,
        dotVotingEnabled: true,
        allowLikes: true,
        allowComments: true,
        commentMode: "presets_only",
        commentPresets: ["Great use of target vocabulary!", "Check your past-tense verb!"]
      })
    ).json();
    expect(createRes.ok).toBe(true);
    expect(createRes.board.layout_type).toBe("columns");
    expect(createRes.board.sections_enabled).toBe(1);
    expect(createRes.board.sections).toEqual(["Morning", "Afternoon", "Evening"]);
    const boardId = createRes.board.id;

    // 2. Cycle through all 9 Pinboard modes via PATCH /api/pinboard/boards/:id
    for (const modeId of ["wall", "grid", "table", "freeform", "rows", "timeline", "stream", "map", "columns"]) {
      const patchRes = await (
        await apiSend("PATCH", `/api/pinboard/boards/${boardId}`, teacher, {
          layoutType: modeId,
          sectionsEnabled: true,
          mapPreset: "hk_kowloon"
        })
      ).json();
      expect(patchRes.ok).toBe(true);
      expect(patchRes.board.layout_type).toBe(modeId);
      if (modeId === "wall" || modeId === "freeform") {
        expect(patchRes.board.sections_enabled).toBe(0);
      } else if (modeId === "columns") {
        expect(patchRes.board.sections_enabled).toBe(1);
      }
    }

    // 3. Alice posts a Cassette Voice + Map coordinate note with typo "goed" & target vocab "lantern"
    const sampleWebm = "data:audio/webm;base64,GkXfo59ChoEBQveBAULygQRC84EIQoKEd2VibUKHgQRChYECGFOAZwH/////////";
    const alicePostRes = await (
      await apiSend("POST", "/api/padlet/post", alice, {
        boardId,
        sectionIndex: 2,
        titleText: "Mid-Autumn Night",
        bodyText: "Yesterday, I goed to the harbour and carried a glowing lantern carefully.",
        audioUrl: sampleWebm,
        audioPeaks: [0.25, 0.65, 0.91, 0.5, 0.72, 0.35],
        mapX: 0.64,
        mapY: 0.42,
        mapLabel: "Victoria Harbour"
      })
    ).json();
    expect(alicePostRes.ok).toBe(true);
    const alicePostId = alicePostRes.post.id;
    expect(alicePostRes.post.media_type).toBe("voice");

    // 4. Post Reveal Mode: Chloe sees Alice's card sealed face-down; Teacher flips single card face-up!
    const chloeBeforeReveal = await (await apiGet(`/api/pinboard/board?boardId=${boardId}`, chloe)).json();
    const sealedCard = chloeBeforeReveal.posts.find((p) => p.id === alicePostId);
    expect(sealedCard.sealed).toBe(true);
    expect(sealedCard.body_text).toBe("");
    expect(sealedCard.audio_url).toBe("");

    const flipOne = await (
      await apiSend("POST", "/api/pinboard/reveal", teacher, {
        boardId,
        postId: alicePostId
      })
    ).json();
    expect(flipOne.ok).toBe(true);
    expect(flipOne.isRevealed).toBe(1);

    const chloeAfterReveal = await (await apiGet(`/api/pinboard/board?boardId=${boardId}`, chloe)).json();
    const revealedCard = chloeAfterReveal.posts.find((p) => p.id === alicePostId);
    expect(revealedCard.sealed).toBe(false);
    expect(revealedCard.body_text).toContain("glowing lantern");
    expect(revealedCard.audio_url).toBe(sampleWebm);
    expect(revealedCard.matched_vocab).toEqual(expect.arrayContaining(["carefully", "harbour", "lantern"]));
    expect(chloeAfterReveal.vocabCoverage.usedCount).toBe(3);

    // 5. Comment Mode presets_only blocks non-preset student text; allows exact Teacher Comment Preset
    const freeTextBlocked = await apiSend("POST", "/api/padlet/comment", chloe, {
      postId: alicePostId,
      bodyText: "Random custom comment not in presets"
    });
    expect(freeTextBlocked.status).toBe(403);

    const presetOk = await apiSend("POST", "/api/padlet/comment", chloe, {
      postId: alicePostId,
      bodyText: "Great use of target vocabulary!"
    });
    expect(presetOk.status).toBe(201);

    // Switching to presets_plus_text enforces -50 Coins profanity fine on bad comment
    await apiSend("PATCH", `/api/pinboard/boards/${boardId}`, teacher, { commentMode: "presets_plus_text" });
    const badTextComment = await (
      await apiSend("POST", "/api/padlet/comment", alice, {
        postId: alicePostId,
        bodyText: "this is stupid crap shit"
      })
    ).json();
    expect(badTextComment.ok).toBe(false);
    expect(badTextComment.penalized).toBe(true);

    // 6. Peer Proofreading Slip: Chloe attaches "goed -> went"; Alice accepts -> Chloe earns +3 Coins & note text updates!
    const chloePtsBeforeRow = await env.DB.prepare("SELECT points FROM users WHERE login_id = 'slsj23004'").first();
    const slipCreate = await (
      await apiSend("POST", "/api/pinboard/proofread", chloe, {
        action: "create",
        postId: alicePostId,
        originalText: "goed",
        suggestedText: "went"
      })
    ).json();
    expect(slipCreate.ok).toBe(true);

    const slipAccept = await (
      await apiSend("POST", "/api/pinboard/proofread", alice, {
        action: "accept",
        slipId: slipCreate.slip.id
      })
    ).json();
    expect(slipAccept.ok).toBe(true);
    expect(slipAccept.coinsAwarded).toBe(3);
    expect(slipAccept.updatedBody).toContain("Yesterday, I went to the harbour");

    const chloePtsAfterRow = await env.DB.prepare("SELECT points FROM users WHERE login_id = 'slsj23004'").first();
    expect(chloePtsAfterRow.points).toBe(chloePtsBeforeRow.points + 3);

    // 7. Sketch post + Freeform directional connectors + 3-Sticker Gold Foil Dot Voting limit
    const sketchJpeg = "data:image/jpeg;base64,/9j/4AAQSkZJRgABAQEASABIAAD/2wBDAP//////////////////////////////////////////////////////////////////////////////////////wgALCAABAAEBAREA/8QAFBABAAAAAAAAAAAAAAAAAAAAAP/aAAgBAQABPxA=";
    const p2 = await (await apiSend("POST", "/api/padlet/post", chloe, { boardId, bodyText: "Sketch one at the harbour.", mediaType: "sketch", imageUrl: sketchJpeg })).json();
    const p3 = await (await apiSend("POST", "/api/padlet/post", teacher, { boardId, bodyText: "Teacher prompt anchor." })).json();
    const p4 = await (await apiSend("POST", "/api/padlet/post", teacher, { boardId, bodyText: "Fourth card for dot limit test." })).json();
    expect(p2.post.note_format).toBe("torn_notebook");

    await apiSend("PATCH", `/api/pinboard/boards/${boardId}`, teacher, { layoutType: "freeform" });
    const connRes = await (
      await apiSend("POST", "/api/pinboard/connectors", alice, {
        boardId,
        action: "toggle",
        fromId: alicePostId,
        toId: p2.post.id,
        style: "brass"
      })
    ).json();
    expect(connRes.ok).toBe(true);
    expect(connRes.connectors.length).toBe(1);
    expect(connRes.connectors[0].style).toBe("brass");

    // Place 3 Gold Foil Stickers across 3 distinct notes; 4th is capped with HTTP 409
    expect((await apiSend("POST", "/api/pinboard/dot-vote", chloe, { postId: alicePostId })).status).toBe(200);
    expect((await apiSend("POST", "/api/pinboard/dot-vote", chloe, { postId: p2.post.id })).status).toBe(200);
    const vote3 = await (await apiSend("POST", "/api/pinboard/dot-vote", chloe, { postId: p3.post.id })).json();
    expect(vote3.remainingDots).toBe(0);
    const vote4 = await apiSend("POST", "/api/pinboard/dot-vote", chloe, { postId: p4.post.id });
    expect(vote4.status).toBe(409);

    // 8. Teacher Mastery Seal awards +10 Coins & rolls Skyline Greenhouse seed drop
    const alicePtsBeforeSeal = (await env.DB.prepare("SELECT points FROM users WHERE login_id = 'slsj23002'").first()).points;
    const sealRes = await (
      await apiSend("POST", "/api/pinboard/mastery-seal", teacher, { postId: alicePostId })
    ).json();
    expect(sealRes.ok).toBe(true);
    expect(sealRes.isMasterySeal).toBe(1);
    expect(sealRes.coinsAwarded).toBe(10);
    const alicePtsAfterSeal = (await env.DB.prepare("SELECT points FROM users WHERE login_id = 'slsj23002'").first()).points;
    expect(alicePtsAfterSeal).toBe(alicePtsBeforeSeal + 10);

    // 9. Duplicate Board & Turn Notes into LIVE Quiz Deck
    const dupRes = await (
      await apiSend("POST", "/api/pinboard/boards/duplicate", teacher, {
        boardId,
        targetClass: "4B"
      })
    ).json();
    expect(dupRes.ok).toBe(true);
    expect(dupRes.board.class_name).toBe("4B");

    const quizRes = await (
      await apiSend("POST", "/api/pinboard/export-quiz", teacher, { boardId })
    ).json();
    expect(quizRes.ok).toBe(true);
    expect(quizRes.set.items.length).toBeGreaterThanOrEqual(3);

    // 10. Admin-only permanent Delete Board (students get 403; admin gets 200 and board + dependents are removed)
    const studentDel = await apiSend("DELETE", `/api/pinboard/boards/${dupRes.board.id}`, alice, {});
    expect(studentDel.status).toBe(403);

    const adminDel = await apiSend("DELETE", `/api/pinboard/boards/${dupRes.board.id}`, teacher, {});
    expect(adminDel.status).toBe(200);
    const adminDelData = await adminDel.json();
    expect(adminDelData.ok).toBe(true);
    expect(adminDelData.deletedId).toBe(dupRes.board.id);

    const afterDelGet = await apiGet(`/api/pinboard/board?boardId=${dupRes.board.id}`, teacher);
    expect(afterDelGet.status).toBe(404);
  });
});
