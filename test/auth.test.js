import { env, exports } from "cloudflare:workers";
import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import worker, { createSessionToken, verifySessionToken } from "../worker.js";

const ORIGIN = "https://funenggames-hub.example.workers.dev";
const TEST_SECRET = "test-session-secret-for-vitest-at-least-32-bytes";

function extractCookiePair(setCookieHeader) {
  expect(setCookieHeader).toBeTruthy();
  return setCookieHeader.split(";")[0];
}

describe("session token crypto", () => {
  it("creates and verifies a valid signed token", async () => {
    const now = 1_700_000_000;
    const token = await createSessionToken("slsj23002", TEST_SECRET, now);
    const payload = await verifySessionToken(token, TEST_SECRET, now + 60);
    expect(payload).toMatchObject({ sub: "slsj23002", iat: now, exp: now + 43200 });
  });

  it("rejects tampered, malformed, or expired tokens", async () => {
    const now = 1_700_000_000;
    const token = await createSessionToken("slsj23002", TEST_SECRET, now);
    const [payloadPart, sigPart] = token.split(".");
    const tamperedSig = `${sigPart.slice(0, -1)}${sigPart.endsWith("A") ? "B" : "A"}`;

    expect(await verifySessionToken(`${payloadPart}.${tamperedSig}`, TEST_SECRET, now + 60)).toBeNull();
    expect(await verifySessionToken(token, "wrong-secret", now + 60)).toBeNull();
    expect(await verifySessionToken(token, TEST_SECRET, now + 43201)).toBeNull();
    expect(await verifySessionToken("not-a-valid-token", TEST_SECRET, now)).toBeNull();
    expect(await verifySessionToken("", TEST_SECRET, now)).toBeNull();
  });
});

describe("worker auth and route protection", () => {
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
    await env.DB.batch([
      env.DB.prepare("DROP TABLE IF EXISTS score_logs"),
      env.DB.prepare("DROP TABLE IF EXISTS user_profiles"),
      env.DB.prepare("DROP TABLE IF EXISTS user_inventory"),
      env.DB.prepare("DROP TABLE IF EXISTS game_progress"),
      env.DB.prepare("DROP TABLE IF EXISTS game_settings"),
      env.DB.prepare("DROP TABLE IF EXISTS login_attempts"),
      env.DB.prepare("DROP TABLE IF EXISTS item_stock"),
      env.DB.prepare("DROP TABLE IF EXISTS city_plots")
    ]);
    await env.DB.prepare("DELETE FROM users").run();
    await env.DB.prepare(
      "INSERT INTO users (login_id, password, display_name, full_name, class, class_number, role, points) VALUES (?, ?, ?, ?, ?, ?, ?, ?)"
    )
      .bind("slsj23002", "20160512", "Alice", "Alice Chan", "4A", 2, "student", 120)
      .run();
  });

  it("serves the public hub login shell and rejects unauthenticated /api/me", async () => {
    const rootRes = await exports.default.fetch(new Request(`${ORIGIN}/`));
    expect(rootRes.status).toBe(200);
    const html = await rootRes.text();
    expect(html).toContain("Shek Lei St. John's Catholic Primary School");
    expect(html).toContain('/hub/neon.css');
    expect(html).toContain('/hub/app.js');
    expect(html).not.toContain('sessionStorage.getItem("currentUser")');
    expect(html).not.toContain('g.tag.startsWith("4A")');
    expect(html).not.toContain("funeng-hub-bar");

    for (const hubAsset of [
      "/hub/neon.css",
      "/hub/showroom.css",
      "/hub/app.js",
      "/hub/bg-canvas.js",
      "/hub/audio-fx.js",
      "/hub/sprites.js",
      "/hub/sprites-student.js",
      "/hub/item-manifest.js"
    ]) {
      const hubRes = await exports.default.fetch(new Request(`${ORIGIN}${hubAsset}`));
      expect(hubRes.status).toBe(200);
      expect(hubRes.headers.get("Cache-Control")).toBe("no-cache");
      const assetText = await hubRes.text();
      expect(assetText).not.toContain("funeng-hub-bar");
    }

    const spriteAssetRes = await exports.default.fetch(new Request(`${ORIGIN}/hub/assets/items/pikachu.gif`));
    expect(spriteAssetRes.status).toBe(200);
    expect(spriteAssetRes.headers.get("Cache-Control")).toBe("public, max-age=604800");

    const unauthBridge = await exports.default.fetch(new Request(`${ORIGIN}/hub-bridge.js`, { redirect: "manual" }));
    expect(unauthBridge.status).toBe(401);

    const meRes = await exports.default.fetch(new Request(`${ORIGIN}/api/me`));
    expect(meRes.status).toBe(401);
    expect(meRes.headers.get("Cache-Control")).toBe("no-store");
  });

  it("redirects unauthenticated game page requests to login and blocks game assets", async () => {
    const pageRes = await exports.default.fetch(new Request(`${ORIGIN}/3au2/`, { redirect: "manual" }));
    expect(pageRes.status).toBe(302);
    expect(pageRes.headers.get("Location")).toBe(`${ORIGIN}/?next=%2F3au2%2F`);

    const noSlashRes = await exports.default.fetch(new Request(`${ORIGIN}/3au2`, { redirect: "manual" }));
    expect(noSlashRes.status).toBe(302);
    expect(noSlashRes.headers.get("Location")).toBe(`${ORIGIN}/?next=%2F3au2`);

    const assetRes = await exports.default.fetch(new Request(`${ORIGIN}/p3exam2qwords/js/game.js`, { redirect: "manual" }));
    expect(assetRes.status).toBe(401);
    expect(await assetRes.json()).toEqual({ ok: false, error: "Authentication required." });
  });

  it("prevents open redirects in next parameter", async () => {
    const res = await exports.default.fetch(new Request(`${ORIGIN}//evil.com/`, { redirect: "manual" }));
    expect(res.status).toBe(302);
    expect(res.headers.get("Location")).toBe(`${ORIGIN}/`);
  });

  it("rejects forged or tampered cookies on protected routes", async () => {
    const res = await exports.default.fetch(
      new Request(`${ORIGIN}/3au2/`, {
        redirect: "manual",
        headers: { Cookie: "funenggames_session=forged.cookie" }
      })
    );
    expect(res.status).toBe(302);
    expect(res.headers.get("Location")).toBe(`${ORIGIN}/?next=%2F3au2%2F`);
  });

  it("issues an HttpOnly signed cookie on login and unlocks protected games and /api/me", async () => {
    const badLogin = await exports.default.fetch(
      new Request(`${ORIGIN}/api/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ loginId: "slsj23002", password: "wrong" })
      })
    );
    expect(badLogin.status).toBe(401);
    expect(badLogin.headers.get("Set-Cookie")).toBeNull();

    const loginRes = await exports.default.fetch(
      new Request(`${ORIGIN}/api/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ loginId: "SLSJ23002", password: "20160512" })
      })
    );
    expect(loginRes.status).toBe(200);
    const loginData = await loginRes.json();
    expect(loginData.ok).toBe(true);
    expect(loginData.user).toMatchObject({
      login_id: "slsj23002",
      display_name: "Alice",
      class: "4A",
      role: "student",
      points: 120
    });
    expect(loginData.user.password).toBeUndefined();

    const setCookie = loginRes.headers.get("Set-Cookie");
    expect(setCookie).toContain("HttpOnly");
    expect(setCookie).toContain("SameSite=Lax");
    expect(setCookie).toContain("Secure");
    const cookiePair = extractCookiePair(setCookie);

    // Update points in D1 and confirm /api/me returns fresh DB data
    await env.DB.prepare("UPDATE users SET points = 250 WHERE login_id = ?").bind("slsj23002").run();
    const meRes = await exports.default.fetch(
      new Request(`${ORIGIN}/api/me`, {
        headers: { Cookie: cookiePair }
      })
    );
    expect(meRes.status).toBe(200);
    const meData = await meRes.json();
    expect(meData.user.points).toBe(250);

    // Protected game HTML & JS are now accessible with strict cache headers and Back-to-Hub widget
    const gameRes = await exports.default.fetch(
      new Request(`${ORIGIN}/3au2/`, {
        headers: { Cookie: cookiePair }
      })
    );
    expect(gameRes.status).toBe(200);
    expect(gameRes.headers.get("Cache-Control")).toBe("private, no-store");
    const gameHtml = await gameRes.text();
    expect(gameHtml).toContain("Who Wants to Be a Millionaire");
    expect(gameHtml).toContain('id="funeng-hub-bar" data-game="3au2"');
    expect(gameHtml).toContain('/hub-bridge.js');

    const bridgeRes = await exports.default.fetch(
      new Request(`${ORIGIN}/hub-bridge.js`, {
        headers: { Cookie: cookiePair }
      })
    );
    expect(bridgeRes.status).toBe(200);
    expect(await bridgeRes.text()).toContain("FunEngHub");

    const jsRes = await exports.default.fetch(
      new Request(`${ORIGIN}/p3exam2qwords/js/game.js`, {
        headers: { Cookie: cookiePair }
      })
    );
    expect(jsRes.status).toBe(200);
    expect(jsRes.headers.get("Cache-Control")).toBe("private, no-cache");
  });

  it("omits Secure attribute on local http dev requests", async () => {
    const loginRes = await exports.default.fetch(
      new Request("http://localhost:8787/api/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ loginId: "slsj23002", password: "20160512" })
      })
    );
    expect(loginRes.status).toBe(200);
    const setCookie = loginRes.headers.get("Set-Cookie");
    expect(setCookie).toContain("HttpOnly");
    expect(setCookie).not.toContain("Secure");
  });

  it("clears the session cookie on logout and invalidates /api/me if user is removed", async () => {
    const loginRes = await exports.default.fetch(
      new Request(`${ORIGIN}/api/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ loginId: "slsj23002", password: "20160512" })
      })
    );
    const cookiePair = extractCookiePair(loginRes.headers.get("Set-Cookie"));

    const logoutRes = await exports.default.fetch(
      new Request(`${ORIGIN}/api/logout`, {
        method: "POST",
        headers: { Cookie: cookiePair }
      })
    );
    expect(logoutRes.status).toBe(200);
    expect(logoutRes.headers.get("Set-Cookie")).toContain("Max-Age=0");

    // Even with an old cookie, deleting user from D1 causes /api/me to reject and clear cookie
    await env.DB.prepare("DELETE FROM users WHERE login_id = ?").bind("slsj23002").run();
    const meAfterDelete = await exports.default.fetch(
      new Request(`${ORIGIN}/api/me`, {
        headers: { Cookie: cookiePair }
      })
    );
    expect(meAfterDelete.status).toBe(401);
    expect(meAfterDelete.headers.get("Set-Cookie")).toContain("Max-Age=0");
  });

  it("fails closed when SESSION_SECRET is not configured", async () => {
    const envWithoutSecret = { DB: env.DB, ASSETS: env.ASSETS };
    const loginRes = await worker.fetch(
      new Request(`${ORIGIN}/api/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ loginId: "slsj23002", password: "20160512" })
      }),
      envWithoutSecret
    );
    expect(loginRes.status).toBe(500);

    const protectedAsset = await worker.fetch(new Request(`${ORIGIN}/p3exam2qwords/js/game.js`), envWithoutSecret);
    expect(protectedAsset.status).toBe(500);

    const protectedPage = await worker.fetch(new Request(`${ORIGIN}/3au2/`), envWithoutSecret);
    expect(protectedPage.status).toBe(302);
    expect(protectedPage.headers.get("Location")).toBe(`${ORIGIN}/?next=%2F3au2%2F`);
  });

  it("handles malformed requests and unsupported methods cleanly", async () => {
    const badJson = await exports.default.fetch(
      new Request(`${ORIGIN}/api/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: "{bad-json"
      })
    );
    expect(badJson.status).toBe(400);

    const emptyCreds = await exports.default.fetch(
      new Request(`${ORIGIN}/api/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ loginId: "   ", password: "" })
      })
    );
    expect(emptyCreds.status).toBe(400);

    const wrongMethodLogin = await exports.default.fetch(new Request(`${ORIGIN}/api/login`, { method: "GET" }));
    expect(wrongMethodLogin.status).toBe(405);

    const wrongMethodMe = await exports.default.fetch(new Request(`${ORIGIN}/api/me`, { method: "POST" }));
    expect(wrongMethodMe.status).toBe(405);

    const unknownApi = await exports.default.fetch(new Request(`${ORIGIN}/api/unknown`));
    expect(unknownApi.status).toBe(404);
  });

  it("saves D1 points idempotently and serves class/school leaderboard", async () => {
    await env.DB.prepare(
      "INSERT INTO users (login_id, password, display_name, full_name, class, class_number, role, points) VALUES (?, ?, ?, ?, ?, ?, ?, ?), (?, ?, ?, ?, ?, ?, ?, ?)"
    )
      .bind("slsj23003", "20160101", "Bob", "Bob Lee", "4A", 3, "student", 200, "teacher1", "secret", "Mr Tai", "Teacher", "4A", 0, "admin", 999)
      .run();

    const unauthPoints = await exports.default.fetch(
      new Request(`${ORIGIN}/api/points`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ game: "3au2", points: 25 })
      })
    );
    expect(unauthPoints.status).toBe(401);

    const loginRes = await exports.default.fetch(
      new Request(`${ORIGIN}/api/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ loginId: "slsj23002", password: "20160512" })
      })
    );
    const cookiePair = extractCookiePair(loginRes.headers.get("Set-Cookie"));

    // Validation bounds
    const badGame = await exports.default.fetch(
      new Request(`${ORIGIN}/api/points`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Cookie: cookiePair },
        body: JSON.stringify({ game: "../etc", points: 10 })
      })
    );
    expect(badGame.status).toBe(400);

    const badPoints = await exports.default.fetch(
      new Request(`${ORIGIN}/api/points`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Cookie: cookiePair },
        body: JSON.stringify({ game: "3au2", points: 500 })
      })
    );
    expect(badPoints.status).toBe(400);

    // Award points with runId
    const awardRes = await exports.default.fetch(
      new Request(`${ORIGIN}/api/points`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Cookie: cookiePair },
        body: JSON.stringify({ game: "3au2", points: 25, score: 1000, runId: "run-123" })
      })
    );
    expect(awardRes.status).toBe(200);
    const awardBody = await awardRes.json();
    const expectedAward = awardBody.dailyQuestBonus ? 50 : 25;
    expect(awardBody).toEqual({
      ok: true,
      duplicate: false,
      dailyQuestBonus: awardBody.dailyQuestBonus,
      pointsAwarded: expectedAward,
      points: 120 + expectedAward
    });

    // Duplicate runId must not double-award
    const dupRes = await exports.default.fetch(
      new Request(`${ORIGIN}/api/points`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Cookie: cookiePair },
        body: JSON.stringify({ game: "3au2", points: 25, score: 1000, runId: "run-123" })
      })
    );
    expect(dupRes.status).toBe(200);
    expect(await dupRes.json()).toEqual({ ok: true, duplicate: true, pointsAwarded: 0, points: 120 + expectedAward });

    // Leaderboard reflects updated points, excludes admins, and hides login_id/password
    const boardRes = await exports.default.fetch(
      new Request(`${ORIGIN}/api/leaderboard`, { headers: { Cookie: cookiePair } })
    );
    expect(boardRes.status).toBe(200);
    const board = await boardRes.json();
    expect(board.ok).toBe(true);
    expect(board.userPoints).toBe(120 + expectedAward);
    expect(board.classLeaderboard).toHaveLength(2);
    expect(board.classLeaderboard[0]).toMatchObject({ display_name: "Bob", points: 200, isSelf: false });
    expect(board.classLeaderboard[1]).toMatchObject({ display_name: "Alice", points: 120 + expectedAward, isSelf: true });
    expect(board.classLeaderboard[0].login_id).toBeUndefined();
    expect(board.classLeaderboard[0].password).toBeUndefined();
    expect(board.recentScores).toHaveLength(1);
    expect(board.recentScores[0]).toMatchObject({ game: "3au2", score: 1000, points_awarded: expectedAward });
  });

  it("auto-upgrades plaintext passwords to PBKDF2-SHA256 on login and verifies hashed passwords", async () => {
    const login1 = await exports.default.fetch(
      new Request(`${ORIGIN}/api/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ loginId: "slsj23002", password: "20160512" })
      })
    );
    expect(login1.status).toBe(200);

    const stored = await env.DB.prepare("SELECT password FROM users WHERE login_id = 'slsj23002'").first();
    expect(stored.password).toMatch(/^pbkdf2_sha256\$100000\$/);

    // Subsequent login verifies against PBKDF2 hash
    const login2 = await exports.default.fetch(
      new Request(`${ORIGIN}/api/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ loginId: "slsj23002", password: "20160512" })
      })
    );
    expect(login2.status).toBe(200);

    // Wrong password still fails against PBKDF2 hash
    const bad = await exports.default.fetch(
      new Request(`${ORIGIN}/api/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ loginId: "slsj23002", password: "wrongpassword" })
      })
    );
    expect(bad.status).toBe(401);
  });

  it("locks an account for 15 minutes after 5 wrong password attempts and throttles an IP after 25 wrong attempts", async () => {
    for (let i = 1; i <= 4; i += 1) {
      const res = await exports.default.fetch(
        new Request(`${ORIGIN}/api/login`, {
          method: "POST",
          headers: { "Content-Type": "application/json", "CF-Connecting-IP": "203.0.113.10" },
          body: JSON.stringify({ loginId: "slsj23002", password: `wrong-${i}` })
        })
      );
      expect(res.status).toBe(401);
    }

    // 5th wrong attempt triggers 429 lockout
    const fifth = await exports.default.fetch(
      new Request(`${ORIGIN}/api/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json", "CF-Connecting-IP": "203.0.113.10" },
        body: JSON.stringify({ loginId: "slsj23002", password: "wrong-5" })
      })
    );
    expect(fifth.status).toBe(429);
    expect(Number(fifth.headers.get("Retry-After"))).toBeGreaterThan(800);

    // Even the correct password is blocked while locked
    const duringLock = await exports.default.fetch(
      new Request(`${ORIGIN}/api/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json", "CF-Connecting-IP": "203.0.113.10" },
        body: JSON.stringify({ loginId: "slsj23002", password: "20160512" })
      })
    );
    expect(duringLock.status).toBe(429);

    // 25 failed attempts across different accounts from one IP triggers IP cooldown
    for (let i = 1; i <= 24; i += 1) {
      const res = await exports.default.fetch(
        new Request(`${ORIGIN}/api/login`, {
          method: "POST",
          headers: { "Content-Type": "application/json", "CF-Connecting-IP": "203.0.113.99" },
          body: JSON.stringify({ loginId: `ghost_${i}`, password: "nope" })
        })
      );
      expect(res.status).toBe(401);
    }
    const ipLock = await exports.default.fetch(
      new Request(`${ORIGIN}/api/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json", "CF-Connecting-IP": "203.0.113.99" },
        body: JSON.stringify({ loginId: "ghost_25", password: "nope" })
      })
    );
    expect(ipLock.status).toBe(429);
    expect(Number(ipLock.headers.get("Retry-After"))).toBeGreaterThan(500);
  });

  it("supports remote sign-out via /api/logout-all and teacher /api/admin/force-logout", async () => {
    await env.DB.prepare(
      "INSERT INTO users (login_id, password, display_name, full_name, class, class_number, role, points) VALUES (?, ?, ?, ?, ?, ?, ?, ?)"
    )
      .bind("teacher1", "adminpass", "Mr Tai", "Michael Tai", "4A", 0, "admin", 500)
      .run();

    // Two separate logins for Alice (e.g., two school iPads)
    const ipad1 = extractCookiePair(
      (
        await exports.default.fetch(
          new Request(`${ORIGIN}/api/login`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ loginId: "slsj23002", password: "20160512" })
          })
        )
      ).headers.get("Set-Cookie")
    );
    const ipad2 = extractCookiePair(
      (
        await exports.default.fetch(
          new Request(`${ORIGIN}/api/login`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ loginId: "slsj23002", password: "20160512" })
          })
        )
      ).headers.get("Set-Cookie")
    );

    // Alice signs out all devices from iPad 1
    const logoutAllRes = await exports.default.fetch(
      new Request(`${ORIGIN}/api/logout-all`, { method: "POST", headers: { Cookie: ipad1 } })
    );
    expect(logoutAllRes.status).toBe(200);

    // iPad 2 is now immediately rejected on both API and protected game pages
    const ipad2Me = await exports.default.fetch(new Request(`${ORIGIN}/api/me`, { headers: { Cookie: ipad2 } }));
    expect(ipad2Me.status).toBe(401);
    const ipad2Game = await exports.default.fetch(
      new Request(`${ORIGIN}/3au2/`, { redirect: "manual", headers: { Cookie: ipad2 } })
    );
    expect(ipad2Game.status).toBe(302);

    // Alice logs back in, then teacher uses /api/admin/force-logout
    const ipad3 = extractCookiePair(
      (
        await exports.default.fetch(
          new Request(`${ORIGIN}/api/login`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ loginId: "slsj23002", password: "20160512" })
          })
        )
      ).headers.get("Set-Cookie")
    );
    const adminCookie = extractCookiePair(
      (
        await exports.default.fetch(
          new Request(`${ORIGIN}/api/login`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ loginId: "teacher1", password: "adminpass" })
          })
        )
      ).headers.get("Set-Cookie")
    );

    const forceRes = await exports.default.fetch(
      new Request(`${ORIGIN}/api/admin/force-logout`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Cookie: adminCookie },
        body: JSON.stringify({ loginId: "slsj23002" })
      })
    );
    expect(forceRes.status).toBe(200);

    const ipad3Me = await exports.default.fetch(new Request(`${ORIGIN}/api/me`, { headers: { Cookie: ipad3 } }));
    expect(ipad3Me.status).toBe(401);
  });

  it("attaches security headers and blocks cross-site POST API requests", async () => {
    const res = await exports.default.fetch(new Request(`${ORIGIN}/`));
    expect(res.headers.get("X-Frame-Options")).toBe("DENY");
    expect(res.headers.get("X-Content-Type-Options")).toBe("nosniff");
    expect(res.headers.get("Referrer-Policy")).toBe("strict-origin-when-cross-origin");
    expect(res.headers.get("Permissions-Policy")).toContain("camera=()");
    expect(res.headers.get("Strict-Transport-Security")).toContain("max-age=31536000");

    const csrfRes = await exports.default.fetch(
      new Request(`${ORIGIN}/api/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Origin: "https://evil.example" },
        body: JSON.stringify({ loginId: "slsj23002", password: "20160512" })
      })
    );
    expect(csrfRes.status).toBe(403);
  });
});
