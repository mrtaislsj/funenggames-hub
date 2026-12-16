import { env, exports } from "cloudflare:workers";
import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import { ensureMessageTables } from "../lib/messages.js";
import { containsUnicodeEmoji, PENALTY_ERROR_MESSAGE } from "../public/padlet/padlet-profanity.js";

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

async function apiGet(path, cookie, extraHeaders = {}) {
  return exports.default.fetch(
    new Request(`${ORIGIN}${path}`, {
      method: "GET",
      headers: {
        ...(cookie ? { Cookie: cookie } : {}),
        ...extraHeaders
      }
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
      ...(body !== undefined ? { body: JSON.stringify(body) } : {})
    })
  );
}

describe("Teacher-Student Messaging & 80s Telex Reader", () => {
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
    await ensureMessageTables(env.DB);
  });

  beforeEach(async () => {
    await ensureMessageTables(env.DB);
    await env.DB.batch([
      env.DB.prepare("DELETE FROM teacher_message_replies"),
      env.DB.prepare("DELETE FROM teacher_message_reads"),
      env.DB.prepare("DELETE FROM teacher_messages"),
      env.DB.prepare("DELETE FROM score_logs"),
      env.DB.prepare("DELETE FROM login_attempts"),
      env.DB.prepare("DELETE FROM users")
    ]);

    await env.DB.prepare(
      `INSERT INTO users (login_id, password, display_name, full_name, class, class_number, role, points) VALUES
       ('slsj23002', '20160512', 'Alice', 'Alice Chan', '4A', 12, 'student', 200),
       ('slsj23004', '20160708', 'Chloe', 'Chloe Wong', '4A', 18, 'student', 30),
       ('slsj23003', '20160601', 'Bob', 'Bob Lee', '3A', 5, 'student', 150),
       ('teacher1', 'adminpass1', 'Mr Tai', 'Michael Tai', 'Staff', 0, 'admin', 500),
       ('teacher2', 'adminpass2', 'Ms Wong', 'Grace Wong', 'Staff', 0, 'admin', 500)`
    ).run();
  });

  it("serves inbox & telex assets with strictly ZERO Unicode emojis, ZERO SVG tags, and protects /telex.html", async () => {
    const publicPaths = ["/inbox/inbox.js", "/inbox/inbox.css", "/inbox/telex-reader.js"];
    for (const p of publicPaths) {
      const res = await apiGet(p);
      expect(res.status, `Expected 200 for ${p}`).toBe(200);
      const src = await res.text();
      expect(src.length).toBeGreaterThan(100);
      expect(containsUnicodeEmoji(src), `Emoji found in ${p}`).toBe(false);
      expect(/<\s*svg\b/i.test(src), `SVG tag found in ${p}`).toBe(false);
    }

    // Unauthenticated navigation to /telex.html redirects cleanly to /?next=...
    const unauthTelex = await apiGet("/telex.html?id=7", null, { Accept: "text/html" });
    expect(unauthTelex.status).toBe(302);
    expect(unauthTelex.headers.get("Location")).toContain("/?next=");

    // Authenticated navigation to /telex.html serves zero-emoji/zero-SVG page WITHOUT HubBarInjector
    const aliceCookie = await loginAs("slsj23002", "20160512");
    const authTelex = await apiGet("/telex.html?id=7", aliceCookie, { Accept: "text/html" });
    expect(authTelex.status).toBe(200);
    const html = await authTelex.text();
    expect(html).toContain("telexChassisCanvas");
    expect(html).not.toContain("funeng-hub-bar");
    expect(containsUnicodeEmoji(html)).toBe(false);
    expect(/<\s*svg\b/i.test(html)).toBe(false);
  });

  it("enforces full school-wide admin visibility across all teachers while scoping students strictly to their inbox", async () => {
    const t1 = await loginAs("teacher1", "adminpass1");
    const t2 = await loginAs("teacher2", "adminpass2");
    const alice = await loginAs("slsj23002", "20160512"); // 4A
    const bob = await loginAs("slsj23003", "20160601"); // 3A

    // Students cannot compose messages
    const stuCreate = await apiSend("POST", "/api/messages", alice, {
      target_type: "all",
      subject: "Student hack",
      body_text: "Hello everyone"
    });
    expect(stuCreate.status).toBe(403);

    // Teacher 1 sends Class 4A message + Personal message to Alice
    const m4A = await (
      await apiSend("POST", "/api/messages", t1, {
        target_type: "class",
        target_value: "4A",
        subject: "4A Friday Dictation",
        body_text: "Please revise Unit 4 vocabulary.",
        allow_replies: 1
      })
    ).json();
    expect(m4A.ok).toBe(true);

    const mAlice = await (
      await apiSend("POST", "/api/messages", t1, {
        target_type: "student",
        target_value: "slsj23002",
        subject: "Great Writing Work",
        body_text: "Well done on your composition today!",
        allow_replies: 1
      })
    ).json();
    expect(mAlice.ok).toBe(true);

    // Teacher 2 sends All Students message + Class 3A message
    const mAll = await (
      await apiSend("POST", "/api/messages", t2, {
        target_type: "all",
        subject: "School Assembly Notice",
        body_text: "Morning assembly starts at 08:15 HKT.",
        allow_replies: 0
      })
    ).json();
    expect(mAll.ok).toBe(true);

    const m3A = await (
      await apiSend("POST", "/api/messages", t2, {
        target_type: "class",
        target_value: "3A",
        subject: "3A Reading Book",
        body_text: "Bring your storybook tomorrow.",
        allow_replies: 1
      })
    ).json();
    expect(m3A.ok).toBe(true);

    // Both Teacher 1 AND Teacher 2 see ALL 4 messages sent across all teachers + student directory
    for (const adminCookie of [t1, t2]) {
      const adminList = await (await apiGet("/api/messages", adminCookie)).json();
      expect(adminList.ok).toBe(true);
      expect(adminList.viewerRole).toBe("admin");
      expect(adminList.messages.map((m) => m.subject).sort()).toEqual([
        "3A Reading Book",
        "4A Friday Dictation",
        "Great Writing Work",
        "School Assembly Notice"
      ]);
      expect(adminList.students.length).toBe(3);
    }

    // Alice (4A) sees All + 4A + Personal(Alice) = 3 messages, all initially unread
    const aliceList = await (await apiGet("/api/messages?login_id=slsj23002&class=4A", alice)).json();
    expect(aliceList.ok).toBe(true);
    expect(aliceList.unreadCount).toBe(3);
    expect(aliceList.messages.map((m) => m.subject).sort()).toEqual([
      "4A Friday Dictation",
      "Great Writing Work",
      "School Assembly Notice"
    ]);

    // Bob (3A) sees All + 3A = 2 messages, and gets 403 if trying to read Alice's personal or 4A thread
    const bobList = await (await apiGet("/api/messages", bob)).json();
    expect(bobList.messages.map((m) => m.subject).sort()).toEqual([
      "3A Reading Book",
      "School Assembly Notice"
    ]);
    const bobForbidden = await apiGet(`/api/messages/thread?message_id=${m4A.message.id}`, bob);
    expect(bobForbidden.status).toBe(403);
    const mismatchAttempt = await apiGet("/api/messages?login_id=slsj23002", bob);
    expect(mismatchAttempt.status).toBe(403);
  });

  it("keeps student reply threads strictly private between each student and all admins, and tracks read receipts", async () => {
    const t1 = await loginAs("teacher1", "adminpass1");
    const t2 = await loginAs("teacher2", "adminpass2");
    const alice = await loginAs("slsj23002", "20160512");
    const chloe = await loginAs("slsj23004", "20160708");

    const created = await (
      await apiSend("POST", "/api/messages", t1, {
        target_type: "class",
        target_value: "4A",
        subject: "Science Project Questions",
        body_text: "Reply here if you have questions about your plant log.",
        allow_replies: 1
      })
    ).json();
    const msgId = created.message.id;

    // Alice marks read & sends a reply
    expect((await apiSend("POST", "/api/messages/read", alice, { message_id: msgId })).status).toBe(200);
    const rAlice = await apiSend("POST", "/api/messages/reply", alice, {
      message_id: msgId,
      body_text: "Mr Tai, should we measure our bean plant on Saturday?"
    });
    expect(rAlice.status).toBe(201);

    // Chloe sends her own private reply
    const rChloe = await apiSend("POST", "/api/messages/reply", chloe, {
      message_id: msgId,
      body_text: "Can I draw my plant diagram with a pencil?"
    });
    expect(rChloe.status).toBe(201);

    // Teacher 2 (a different admin!) inspects inbox: sees read_count = 2 and 2 unread student replies
    const t2InboxBefore = await (await apiGet("/api/messages", t2)).json();
    expect(t2InboxBefore.unreadCount).toBe(2);
    expect(t2InboxBefore.messages[0].read_count).toBe(2);
    expect(t2InboxBefore.messages[0].unread_reply_count).toBe(2);

    // Teacher 2 opens thread -> sees BOTH Alice & Chloe threads, and marks is_read_by_admin = 1
    const t2Thread = await (await apiGet(`/api/messages/thread?message_id=${msgId}`, t2)).json();
    expect(t2Thread.ok).toBe(true);
    expect(t2Thread.threads.length).toBe(2);
    expect(t2Thread.replies.length).toBe(2);

    // Teacher 2 replies specifically to Alice's thread
    const t2Reply = await apiSend("POST", "/api/messages/reply", t2, {
      message_id: msgId,
      student_login_id: "slsj23002",
      body_text: "Yes Alice, please record Saturday height in cm."
    });
    expect(t2Reply.status).toBe(201);

    // Alice now has 1 unread teacher reply on the homepage inbox
    const aliceInbox = await (await apiGet("/api/messages", alice)).json();
    expect(aliceInbox.unreadCount).toBe(1);
    expect(aliceInbox.messages[0].unread_reply_count).toBe(1);

    // Alice opens her thread: sees ONLY her reply + Teacher 2's reply (NEVER Chloe's reply!)
    const aliceThread = await (await apiGet(`/api/messages/thread?message_id=${msgId}`, alice)).json();
    expect(aliceThread.replies.map((r) => r.body_text)).toEqual([
      "Mr Tai, should we measure our bean plant on Saturday?",
      "Yes Alice, please record Saturday height in cm."
    ]);

    // Chloe opens her thread: sees ONLY her own reply
    const chloeThread = await (await apiGet(`/api/messages/thread?message_id=${msgId}`, chloe)).json();
    expect(chloeThread.replies.map((r) => r.body_text)).toEqual([
      "Can I draw my plant diagram with a pencil?"
    ]);
  });

  it("enforces allow_replies toggling (preserving prior replies read-only when closed) and admin deletion", async () => {
    const t1 = await loginAs("teacher1", "adminpass1");
    const alice = await loginAs("slsj23002", "20160512");

    const created = await (
      await apiSend("POST", "/api/messages", t1, {
        target_type: "all",
        subject: "Sports Day Schedule",
        body_text: "Wear your PE uniform.",
        allow_replies: 1
      })
    ).json();
    const msgId = created.message.id;

    // Alice replies while open
    expect(
      (
        await apiSend("POST", "/api/messages/reply", alice, {
          message_id: msgId,
          body_text: "Thank you Mr Tai!"
        })
      ).status
    ).toBe(201);

    // Student cannot PATCH allow_replies
    expect((await apiSend("PATCH", `/api/messages/${msgId}`, alice, { allow_replies: 0 })).status).toBe(403);

    // Admin closes replies via PATCH /api/messages/:id
    const patchRes = await (await apiSend("PATCH", `/api/messages/${msgId}`, t1, { allow_replies: 0 })).json();
    expect(patchRes.ok).toBe(true);
    expect(patchRes.message.allow_replies).toBe(0);

    // New student reply is rejected with HTTP 403
    const blockedReply = await apiSend("POST", "/api/messages/reply", alice, {
      message_id: msgId,
      body_text: "One more question!"
    });
    expect(blockedReply.status).toBe(403);

    // Prior reply is still preserved read-only on thread fetch
    const threadAfterClose = await (await apiGet(`/api/messages/thread?message_id=${msgId}`, alice)).json();
    expect(threadAfterClose.message.allow_replies).toBe(0);
    expect(threadAfterClose.replies.length).toBe(1);

    // Student cannot DELETE; Admin DELETE removes message, reads, and replies cleanly
    expect((await apiSend("DELETE", `/api/messages/${msgId}`, alice)).status).toBe(403);
    expect((await apiSend("DELETE", `/api/messages/${msgId}`, t1)).status).toBe(200);
    expect((await apiGet(`/api/messages/thread?message_id=${msgId}`, t1)).status).toBe(404);
  });

  it("deducts 50 coins and logs message_penalty on English, Cantonese, Chinese profanity or Unicode emojis", async () => {
    const t1 = await loginAs("teacher1", "adminpass1");
    const alice = await loginAs("slsj23002", "20160512"); // 200 coins
    const chloe = await loginAs("slsj23004", "20160708"); // 30 coins

    const created = await (
      await apiSend("POST", "/api/messages", t1, {
        target_type: "class",
        target_value: "4A",
        subject: "Homework Check",
        body_text: "Let me know when you finish worksheet B.",
        allow_replies: 1
      })
    ).json();
    const msgId = created.message.id;

    // 1. Safe Primary 3-4 words & polite Chinese pass with zero penalty
    const safeRes = await apiSend("POST", "/api/messages/reply", alice, {
      message_id: msgId,
      body_text: "On Saturday our class used a pencil and saw a peacock and cockroach on the grass!"
    });
    expect(safeRes.status).toBe(201);

    // 2. English leetspeak profanity -> 50-coin fine (200 -> 150)
    const p1 = await apiSend("POST", "/api/messages/reply", alice, {
      message_id: msgId,
      body_text: "this homework is f@ck"
    });
    expect(p1.status).toBe(400);
    const p1Body = await p1.json();
    expect(p1Body).toEqual({
      ok: false,
      penalized: true,
      fine: 50,
      points: 150,
      error: PENALTY_ERROR_MESSAGE
    });

    // 3. Cantonese Jyutping shorthand ("dllm" / "on9") -> 50-coin fine (150 -> 100)
    const p2 = await apiSend("POST", "/api/messages/reply", alice, {
      message_id: msgId,
      body_text: "you are on9 dllm"
    });
    expect(p2.status).toBe(400);
    expect((await p2.json()).points).toBe(100);

    // 4. Vulgar emoji -> 50-coin fine (100 -> 50)
    const vulgar = String.fromCodePoint(0x1f595);
    const p3 = await apiSend("POST", "/api/messages/reply", alice, {
      message_id: msgId,
      body_text: `Finished worksheet ${vulgar}`
    });
    expect(p3.status).toBe(400);
    expect((await p3.json()).points).toBe(50);

    // 5. Chloe (30 coins) sends Cantonese mixed slang ("7頭") -> floors at 0 coins
    const cjkBad = "7" + String.fromCodePoint(0x982d);
    const p4 = await apiSend("POST", "/api/messages/reply", chloe, {
      message_id: msgId,
      body_text: cjkBad
    });
    expect(p4.status).toBe(400);
    const p4Body = await p4.json();
    expect(p4Body.penalized).toBe(true);
    expect(p4Body.points).toBe(0);

    // Confirm none of the 4 penalized attempts were inserted into teacher_message_replies (only the 1 safe reply exists)
    const repliesInDb = await env.DB.prepare(
      "SELECT COUNT(*) AS cnt FROM teacher_message_replies WHERE message_id = ?"
    )
      .bind(msgId)
      .first();
    expect(repliesInDb.cnt).toBe(1);

    // Confirm all 4 penalties were logged in score_logs with game = 'message_penalty' and points_awarded = -50
    const penaltyLogs = await env.DB.prepare(
      "SELECT login_id, game, points_awarded FROM score_logs WHERE game = 'message_penalty' ORDER BY id ASC"
    ).all();
    expect(penaltyLogs.results.length).toBe(4);
    expect(penaltyLogs.results.every((r) => r.points_awarded === -50)).toBe(true);
  });

  it("supports multi-class selection and cross-class multi-student selection in a single transmission", async () => {
    const t1 = await loginAs("teacher1", "adminpass1");
    const alice = await loginAs("slsj23002", "20160512"); // 4A
    const chloe = await loginAs("slsj23004", "20160708"); // 4A
    const bob = await loginAs("slsj23003", "20160601"); // 3A

    // 1. Multi-class send to 3A + 4A
    const multiCls = await (
      await apiSend("POST", "/api/messages", t1, {
        target_type: "class",
        target_values: ["3A", "4A"],
        subject: "P3 and P4 Library Notice",
        body_text: "Return library books by Friday.",
        allow_replies: 1
      })
    ).json();
    expect(multiCls.ok).toBe(true);
    expect(multiCls.count).toBe(2);

    // 2. Cross-class multi-student send to Alice (4A) and Bob (3A) -- NOT Chloe (4A)
    const crossStu = await (
      await apiSend("POST", "/api/messages", t1, {
        target_type: "student",
        target_values: ["slsj23002", "slsj23003"],
        subject: "Choir Rehearsal Team",
        body_text: "Meet in the Music Room at 15:30 HKT.",
        allow_replies: 1
      })
    ).json();
    expect(crossStu.ok).toBe(true);
    expect(crossStu.count).toBe(2);

    const aliceInbox = await (await apiGet("/api/messages", alice)).json();
    const bobInbox = await (await apiGet("/api/messages", bob)).json();
    const chloeInbox = await (await apiGet("/api/messages", chloe)).json();

    expect(aliceInbox.messages.map((m) => m.subject).sort()).toEqual([
      "Choir Rehearsal Team",
      "P3 and P4 Library Notice"
    ]);
    expect(bobInbox.messages.map((m) => m.subject).sort()).toEqual([
      "Choir Rehearsal Team",
      "P3 and P4 Library Notice"
    ]);
    expect(chloeInbox.messages.map((m) => m.subject)).toEqual([
      "P3 and P4 Library Notice"
    ]);
  });
});
