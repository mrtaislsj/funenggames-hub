import { env, exports } from "cloudflare:workers";
import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import { ensureHubTables } from "../lib/db.js";

const ORIGIN = "https://funenggames-hub.example.workers.dev";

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

describe("Main Hub 2-column refactor, /english & /humanities stage pages, and upgraded Activity Logs", () => {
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
    await ensureHubTables(env.DB);
  });

  beforeEach(async () => {
    await ensureHubTables(env.DB);
    await env.DB.batch([
      env.DB.prepare("DELETE FROM score_logs"),
      env.DB.prepare("DELETE FROM user_profiles"),
      env.DB.prepare("DELETE FROM user_inventory"),
      env.DB.prepare("DELETE FROM game_progress"),
      env.DB.prepare("DELETE FROM game_settings"),
      env.DB.prepare("DELETE FROM login_attempts"),
      env.DB.prepare("DELETE FROM users")
    ]);
    await env.DB.prepare(
      `INSERT INTO users (login_id, password, display_name, full_name, class, class_number, role, points)
       VALUES
         ('slsj23003', '20160601', 'Bob', 'Bob Lee', '3A', 5, 'student', 80),
         ('slsj23002', '20160512', 'Alice', 'Alice Chan', '4A', 2, 'student', 160),
         ('ts1', '20160101', 'TestFourD', 'Test FourD', '4D', 1, 'student', 40),
         ('teacher1', 'teacherpw', 'Mr Tai', 'Mr Tai', 'staff', 0, 'admin', 500)`
    ).run();
  });

  it("redirects unauthenticated page requests for /english, /humanities, and /stages.html to /", async () => {
    for (const path of ["/english", "/humanities", "/stages.html"]) {
      const res = await exports.default.fetch(
        new Request(`${ORIGIN}${path}`, {
          headers: { Accept: "text/html" },
          redirect: "manual"
        })
      );
      expect(res.status).toBe(302);
      const loc = res.headers.get("Location") || "";
      expect(loc).toContain(`${ORIGIN}/`);
      expect(loc).toContain(`next=${encodeURIComponent(path)}`);
    }
  });

  it("serves stages.html cleanly at /english, /humanities, and /stages.html for authenticated users without game overlay injection", async () => {
    const cookie = await loginAs("slsj23002", "20160512");

    for (const path of ["/english", "/humanities", "/stages.html"]) {
      const res = await exports.default.fetch(
        new Request(`${ORIGIN}${path}`, {
          headers: { Cookie: cookie, Accept: "text/html" },
          redirect: "manual"
        })
      );
      expect(res.status).toBe(200);
      expect(res.headers.get("Cache-Control")).toContain("no-store");
      const html = await res.text();
      expect(html).toContain('id="backToHubBtn"');
      expect(html).toContain('id="stagesBrowserArea"');
      expect(html).toContain('id="gameGrid"');
      expect(html).toContain('id="wordwallModal"');
      expect(html).toContain("/live/live-watchdog.js");
      // Must NOT inject standalone game bar onto stages.html
      expect(html).not.toContain('id="funeng-hub-bar"');
    }
  });

  it("enforces Mode A Live session lockout redirect on /english and /humanities for students while allowing teacher admins", async () => {
    const adminCookie = await loginAs("teacher1", "teacherpw");
    const studentCookie = await loginAs("slsj23002", "20160512");

    const setRes = await (
      await apiSend("POST", "/api/live/sets", adminCookie, {
        title: "4A Grammar Live",
        grade_tag: "P4",
        items: [
          {
            type: "quiz",
            prompt: "Past tense of go?",
            options: ["went", "goed", "gone", "goes"],
            correct_indices: [0]
          }
        ]
      })
    ).json();
    expect(setRes.ok).toBe(true);

    const createRes = await (
      await apiSend("POST", "/api/live/create", adminCookie, {
        set_id: setRes.set.id,
        class_filter: "4A",
        theme_id: "arcade",
        mirror_on_ipad: 0
      })
    ).json();
    expect(createRes.ok).toBe(true);
    const pin = createRes.pin;

    for (const path of ["/english", "/humanities"]) {
      const studentRes = await exports.default.fetch(
        new Request(`${ORIGIN}${path}`, {
          headers: { Cookie: studentCookie, Accept: "text/html" },
          redirect: "manual"
        })
      );
      expect(studentRes.status).toBe(302);
      expect(studentRes.headers.get("Location")).toBe(`${ORIGIN}/live.html?pin=${pin}`);
    }

    const adminRes = await exports.default.fetch(
      new Request(`${ORIGIN}/english`, {
        headers: { Cookie: adminCookie, Accept: "text/html" },
        redirect: "manual"
      })
    );
    expect(adminRes.status).toBe(200);

    // End the live room cleanly after testing lockout
    await apiSend("POST", "/api/live/control", adminCookie, { pin, action: "end" });
  });

  it("enforces zero SVGs, zero emojis, 2-column Main Hub layout, and removal of inline stage list across served assets", async () => {
    const assetsToCheck = [
      "/",
      "/hub/stages.js",
      "/hub/stages.css",
      "/hub/neon.css",
      "/inbox/inbox.js",
      "/inbox/inbox.css"
    ];
    for (const path of assetsToCheck) {
      const res = await exports.default.fetch(new Request(`${ORIGIN}${path}`));
      expect(res.status).toBe(200);
      const body = await res.text();
      expect(body.toLowerCase()).not.toContain("<svg");
      expect(body.toLowerCase()).not.toContain("image/svg");
      expect(/\p{Extended_Pictographic}/u.test(body)).toBe(false);
    }

    const indexRes = await exports.default.fetch(new Request(`${ORIGIN}/`));
    const indexHtml = await indexRes.text();
    expect(indexHtml).toContain('id="hubHomeGrid"');
    expect(indexHtml).toContain('href="/english"');
    expect(indexHtml).toContain('href="/humanities"');
    expect(indexHtml).toContain('id="spellRaidPortal"');
    expect(indexHtml).toContain('href="/spell"');
    expect(indexHtml).toContain('id="pastTrialPortal"');
    expect(indexHtml).toContain('id="mpLobbyEntryBar"');
    expect(indexHtml).toContain('id="homeInboxModal"');
    expect(indexHtml).toContain('id="homeInboxAlertBar"');
    expect(indexHtml).toContain('id="homeInboxSection"');
    expect(indexHtml).toContain('id="dailyQuestCard"');
    expect(indexHtml).toContain('id="teacherPickCard"');
    expect(indexHtml).not.toContain('id="quickStatusCard"');
    expect(indexHtml).not.toContain('id="subjectGamesArea"');

    const cookie = await loginAs("slsj23002", "20160512");
    const stagesRes = await exports.default.fetch(
      new Request(`${ORIGIN}/english`, {
        headers: { Cookie: cookie, Accept: "text/html" }
      })
    );
    const stagesHtml = await stagesRes.text();
    expect(stagesHtml.toLowerCase()).not.toContain("<svg");
    expect(stagesHtml.toLowerCase()).not.toContain("image/svg");
    expect(/\p{Extended_Pictographic}/u.test(stagesHtml)).toBe(false);
  });

  it("supports upgraded General, Class, and Individual Student Activity Logs with category/timeframe/search filters", async () => {
    const aliceCookie = await loginAs("slsj23002", "20160512");
    await loginAs("slsj23003", "20160601");
    const adminCookie = await loginAs("teacher1", "teacherpw");

    // Record a stage completion for Alice (4A)
    const ptsRes = await apiSend("POST", "/api/points", aliceCookie, {
      game: "p4-dictation-5",
      score: 3200,
      points: 20,
      completed: true,
      runId: "run-act-test-1"
    });
    expect(ptsRes.status).toBe(200);

    // Award teacher bonus coins to Alice
    const awardRes = await apiSend("POST", "/api/admin/points", adminCookie, {
      action: "award",
      loginId: "slsj23002",
      delta: 15,
      reason: "Great effort"
    });
    expect(awardRes.status).toBe(200);

    // Non-admin student cannot access admin activity logs
    const forbiddenRes = await exports.default.fetch(
      new Request(`${ORIGIN}/api/admin/class-activity?class=All`, {
        headers: { Cookie: aliceCookie }
      })
    );
    expect(forbiddenRes.status).toBe(403);

    // General activity log (All Classes)
    const genRes = await exports.default.fetch(
      new Request(`${ORIGIN}/api/admin/class-activity?class=All&days=7&type=all`, {
        headers: { Cookie: adminCookie }
      })
    );
    expect(genRes.status).toBe(200);
    const genData = await genRes.json();
    expect(genData.ok).toBe(true);
    expect(genData.summary.activeStudents).toBeGreaterThanOrEqual(2);
    expect(genData.summary.gameEvents).toBeGreaterThanOrEqual(1);
    expect(genData.summary.loginEvents).toBeGreaterThanOrEqual(2);
    expect(genData.summary.rewardEvents).toBeGreaterThanOrEqual(1);

    // Class-filtered & type-filtered activity log (4A, type=reward)
    const rewardRes = await exports.default.fetch(
      new Request(`${ORIGIN}/api/admin/class-activity?class=4A&type=reward&search=Alice`, {
        headers: { Cookie: adminCookie }
      })
    );
    expect(rewardRes.status).toBe(200);
    const rewardData = await rewardRes.json();
    expect(rewardData.items.length).toBeGreaterThanOrEqual(1);
    expect(rewardData.items.every((ev) => ev.kind === "reward" && ev.student_class === "4A")).toBe(true);

    // Individual student activity log (timeline + 7-day metrics + subject breakdown)
    const indivRes = await exports.default.fetch(
      new Request(`${ORIGIN}/api/admin/student-activity?loginId=slsj23002`, {
        headers: { Cookie: adminCookie }
      })
    );
    expect(indivRes.status).toBe(200);
    const indivData = await indivRes.json();
    expect(indivData.ok).toBe(true);
    expect(Array.isArray(indivData.timeline)).toBe(true);
    expect(indivData.timeline.some((t) => t.kind === "game")).toBe(true);
    expect(indivData.timeline.some((t) => t.kind === "reward")).toBe(true);
    expect(indivData.summary.playsLast7Days).toBeGreaterThanOrEqual(1);
    expect(indivData.summary.englishClearedCount).toBe(1);
    expect(indivData.summary.englishTotalCount).toBeGreaterThan(10);
    expect(indivData.summary.humanitiesTotalCount).toBeGreaterThan(0);
  });
});
