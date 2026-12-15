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

    // Emojis blocked (constructed via code points so test file itself stays emoji-free)
    const grinEmoji = String.fromCodePoint(0x1f600);
    const heartDingbat = String.fromCodePoint(0x2764);
    const hkFlag = String.fromCodePoint(0x1f1ed) + String.fromCodePoint(0x1f1f0);
    expect(checkPadletContent(`Good morning ${grinEmoji}`).reason).toBe("emoji");
    expect(checkPadletContent(`I love school ${heartDingbat}`).reason).toBe("emoji");
    expect(checkPadletContent(`Hong Kong ${hkFlag}`).reason).toBe("emoji");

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
      "you are SB",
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
        "padlet_comments",
        "padlet_templates",
        "pinboard_sessions",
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

    // 3. Chloe (30 coins) tries to post a comment containing a Unicode emoji -> rejected, 30 -> 0 coins (floored at 0)
    const emojiChar = String.fromCodePoint(0x1f604);
    const badCommentRes = await apiSend("POST", "/api/padlet/comment", chloe, {
      postId: cleanPost.post.id,
      bodyText: `Great story ${emojiChar}`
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
});
