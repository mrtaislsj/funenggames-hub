import { env, exports } from "cloudflare:workers";
import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import "../public/hub/compat.js";

const ORIGIN = "https://funenggames-hub.example.workers.dev";

async function readAssetText(path) {
  const res = await env.ASSETS.fetch(new Request(`${ORIGIN}${path}`));
  expect(res.status, `expected asset ${path} to exist`).toBe(200);
  return res.text();
}

describe("older iPadOS Safari compatibility & /api/login resilience", () => {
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
      env.DB.prepare("DROP TABLE IF EXISTS login_attempts"),
      env.DB.prepare("DROP TABLE IF EXISTS user_profiles"),
      env.DB.prepare("DROP TABLE IF EXISTS user_presence"),
      env.DB.prepare("DROP TABLE IF EXISTS student_login_events"),
      env.DB.prepare("DELETE FROM users")
    ]);
    await env.DB.prepare(
      `INSERT INTO users (login_id, password, display_name, full_name, class, class_number, role, points)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
    )
      .bind("slsj23002", "20160512", "Ian", "CHIU IAN", "4A", 2, "student", 120)
      .run();
  });

  it("polyfills missing iPadOS 14/15/16 APIs and completes /api/login cleanly when AbortSignal.timeout, crypto.randomUUID, and Object.hasOwn are undefined", async () => {
    const origAbortTimeout = AbortSignal.timeout;
    const origHasOwn = Object.hasOwn;
    const origStructuredClone = globalThis.structuredClone;
    const origArrayAt = Array.prototype.at;
    const origRandomUUIDDesc = Object.getOwnPropertyDescriptor(crypto, "randomUUID") ||
      Object.getOwnPropertyDescriptor(Object.getPrototypeOf(crypto), "randomUUID");

    // Simulate an older iPadOS 14/15 environment where modern APIs are undefined
    const legacyCrypto = {
      getRandomValues: (arr) => crypto.getRandomValues(arr),
      randomUUID: undefined
    };
    function MockCtx2D() {
      this.ops = [];
    }
    MockCtx2D.prototype.moveTo = function (x, y) { this.ops.push(["moveTo", x, y]); };
    MockCtx2D.prototype.lineTo = function (x, y) { this.ops.push(["lineTo", x, y]); };
    MockCtx2D.prototype.quadraticCurveTo = function (a, b, c, d) { this.ops.push(["q", a, b, c, d]); };
    MockCtx2D.prototype.closePath = function () { this.ops.push(["close"]); };

    const legacyObject = {};
    function LegacyArray() {}
    LegacyArray.prototype = {};
    function LegacyString() {}
    LegacyString.prototype = {};

    const legacyWindow = {
      Object: legacyObject,
      Array: LegacyArray,
      String: LegacyString,
      crypto: legacyCrypto,
      structuredClone: undefined,
      CanvasRenderingContext2D: MockCtx2D,
      AbortController,
      navigator: { onLine: true },
      visualViewport: undefined,
      caches: undefined,
      AudioContext: undefined,
      webkitAudioContext: undefined
    };

    try {
      // Also temporarily remove globals on the real runtime to prove zero reliance on them
      try {
        Object.defineProperty(AbortSignal, "timeout", { value: undefined, configurable: true, writable: true });
      } catch {
        // non-configurable in some runtimes
      }
      Object.hasOwn = undefined;
      globalThis.structuredClone = undefined;
      Array.prototype.at = undefined;

      const compat = globalThis.FunEngCompat.installOn(legacyWindow);
      // Re-install polyfills onto globalThis too
      globalThis.FunEngCompat.installOn(globalThis);

      // Verify every polyfill works on the legacy iPad environment
      expect(typeof legacyObject.hasOwn).toBe("function");
      expect(legacyObject.hasOwn({ a: 1 }, "a")).toBe(true);
      expect(legacyObject.hasOwn({ a: 1 }, "toString")).toBe(false);

      expect(typeof LegacyArray.prototype.at).toBe("function");
      expect(LegacyArray.prototype.at.call(["x", "y", "z"], -1)).toBe("z");
      expect(LegacyArray.prototype.at.call(["x", "y", "z"], 0)).toBe("x");

      expect(typeof legacyCrypto.randomUUID).toBe("function");
      const uuid = legacyCrypto.randomUUID();
      expect(uuid).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);

      expect(typeof legacyWindow.structuredClone).toBe("function");
      const cloned = legacyWindow.structuredClone({ nested: [1, { ok: true }], when: new Date(1700000000000) });
      expect(cloned).toEqual({ nested: [1, { ok: true }], when: new Date(1700000000000) });

      expect(typeof MockCtx2D.prototype.roundRect).toBe("function");
      const ctx = new MockCtx2D();
      ctx.roundRect(0, 0, 40, 20, [4, 4, 2, 2]);
      expect(ctx.ops.length).toBeGreaterThan(5);

      // Verify optional API guards return null safely when missing
      expect(compat.getAudioContextCtor()).toBeNull();
      expect(compat.getCaches()).toBeNull();
      expect(compat.getVisualViewport()).toBeNull();
      expect(compat.getNavigatorLocks()).toBeNull();

      // Verify /api/login succeeds cleanly through FunEngCompat.fetchJsonWithRetry with real Worker
      let seenInit = null;
      const loginResult = await compat.fetchJsonWithRetry(
        `${ORIGIN}/api/login`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ loginId: "slsj23002", password: "20160512" })
        },
        {
          timeoutMs: 22000,
          retries: 1,
          backoffMs: 20,
          phase: "ipad_legacy_login",
          fetchImpl: (url, init) => {
            seenInit = init;
            return exports.default.fetch(new Request(url, init));
          }
        }
      );

      expect(seenInit.credentials).toBe("same-origin");
      expect(seenInit.cache).toBe("no-store");
      expect(seenInit.signal).toBeInstanceOf(AbortSignal);
      expect(loginResult.ok).toBe(true);
      expect(loginResult.status).toBe(200);
      expect(loginResult.diagTag).toBe("");
      expect(loginResult.data?.ok).toBe(true);
      expect(loginResult.data?.user?.login_id).toBe("slsj23002");
      expect(loginResult.res.headers.get("Set-Cookie")).toContain("arcade_session=");
      expect(loginResult.res.headers.get("Cache-Control")).toContain("no-store");
      expect(loginResult.res.headers.get("Pragma")).toBe("no-cache");
      expect(legacyWindow.__arcadeBootError).toBeUndefined();
    } finally {
      try {
        Object.defineProperty(AbortSignal, "timeout", { value: origAbortTimeout, configurable: true, writable: true });
      } catch {
        // ignore
      }
      Object.hasOwn = origHasOwn;
      globalThis.structuredClone = origStructuredClone;
      Array.prototype.at = origArrayAt;
      if (origRandomUUIDDesc) {
        try {
          Object.defineProperty(crypto, "randomUUID", origRandomUUIDDesc);
        } catch {
          // ignore
        }
      }
    }
  });

  it("retries once with backoff + cache-busting _rt param on transient timeout, supports external abort, and emits endpoint/ms/retry diagnostic tags", async () => {
    const compat = globalThis.FunEngCompat;
    let calls = 0;
    const seenUrls = [];

    // 1) Transient timeout on attempt 1, succeeds on attempt 2 with _rt=<timestamp>
    const recovered = await compat.fetchJsonWithRetry(
      `${ORIGIN}/api/me`,
      { method: "GET" },
      {
        timeoutMs: 35,
        retries: 1,
        backoffMs: 15,
        phase: "retry_test",
        fetchImpl: (url, init) => {
          calls += 1;
          seenUrls.push(String(url));
          if (calls === 1) {
            return new Promise((_resolve, reject) => {
              init.signal?.addEventListener("abort", () => {
                const err = new Error("Aborted");
                err.name = "AbortError";
                reject(err);
              });
            });
          }
          return Promise.resolve(Response.json({ ok: true, user: { login_id: "slsj23002" } }, { status: 200 }));
        }
      }
    );
    expect(calls).toBe(2);
    expect(seenUrls[0]).toBe(`${ORIGIN}/api/me`);
    expect(seenUrls[1]).toMatch(/\/api\/me\?_rt=\d+$/);
    expect(recovered.ok).toBe(true);
    expect(recovered.attempts).toBe(2);
    expect(recovered.elapsedMs).toBeGreaterThanOrEqual(30);

    // 2) Persistent timeout returns detailed diagTag "timeout: /api/me <ms>ms r1"
    const timedOut = await compat.fetchJsonWithRetry(
      `${ORIGIN}/api/me`,
      { method: "GET" },
      {
        timeoutMs: 25,
        retries: 1,
        backoffMs: 10,
        phase: "timeout_test",
        fetchImpl: (_url, init) =>
          new Promise((_resolve, reject) => {
            init.signal?.addEventListener("abort", () => {
              const err = new Error("Aborted");
              err.name = "AbortError";
              reject(err);
            });
          })
      }
    );
    expect(timedOut.ok).toBe(false);
    expect(timedOut.diagTag).toMatch(/^timeout: \/api\/me \d+ms r1$/);
    expect(compat.isTimeoutDiagTag(timedOut.diagTag)).toBe(true);
    expect(timedOut.attempts).toBe(2);
    expect(compat.formatErrorWithDiag("Still connecting.", timedOut.diagTag)).toMatch(/\[timeout: \/api\/me \d+ms r1\]$/);

    // 2b) External AbortController cancels a stalled boot check immediately without retrying
    const extCtrl = new AbortController();
    let abortedCalls = 0;
    const stalledPromise = compat.fetchJsonWithRetry(
      `${ORIGIN}/api/me`,
      { method: "GET" },
      {
        timeoutMs: 10000,
        retries: 1,
        backoffMs: 10,
        phase: "abort_test",
        signal: extCtrl.signal,
        fetchImpl: (_url, init) => {
          abortedCalls += 1;
          return new Promise((_resolve, reject) => {
            init.signal?.addEventListener("abort", () => {
              const err = new Error("Aborted");
              err.name = "AbortError";
              reject(err);
            });
          });
        }
      }
    );
    extCtrl.abort();
    const abortedRes = await stalledPromise;
    expect(abortedCalls).toBe(1);
    expect(abortedRes.aborted).toBe(true);
    expect(abortedRes.diagTag).toBe("aborted");

    // 3) HTTP 502 produces "http_502" without unnecessary retry
    let badGwCalls = 0;
    const badGw = await compat.fetchJsonWithRetry(
      `${ORIGIN}/api/login`,
      { method: "POST" },
      {
        timeoutMs: 1000,
        retries: 1,
        backoffMs: 10,
        phase: "http502_test",
        fetchImpl: () => {
          badGwCalls += 1;
          return Promise.resolve(new Response("Bad Gateway", { status: 502 }));
        }
      }
    );
    expect(badGwCalls).toBe(1);
    expect(badGw.ok).toBe(false);
    expect(badGw.diagTag).toBe("http_502");

    // 4) Safari network TypeError produces "network", unexpected error produces "js_error: <Name>"
    expect(compat.classifyError(new TypeError("Load failed"))).toBe("network");
    expect(compat.classifyError(new ReferenceError("missingVar"))).toBe("js_error: ReferenceError");
  });

  it("keeps static assets free of Safari < 16.4 login blockers, AbortSignal.timeout, SVGs, and Unicode emojis", async () => {
    const [indexHtml, compatJs, appJs, profanityJs, defendUiJs, safariUiJs, midiJs, guardJs, watchdogJs] =
      await Promise.all([
        readAssetText("/index.html"),
        readAssetText("/hub/compat.js"),
        readAssetText("/hub/app.js"),
        readAssetText("/padlet/padlet-profanity.js"),
        readAssetText("/defend/defend-ui.js"),
        readAssetText("/safari/safari-ui.js"),
        readAssetText("/hub/rs-midi-player.js"),
        readAssetText("/session-guard.js"),
        readAssetText("/live/live-watchdog.js")
      ]);

    // Zero regex lookbehinds in padlet-profanity.js (Safari < 16.4 parse-time SyntaxError)
    expect(profanityJs).not.toMatch(/\(\?<[=!]/);

    // Zero top-level static "three" / 3D City / House / 90+ live mode diorama imports in defend-ui / safari-ui / rs-midi-player / app
    expect(defendUiJs).not.toMatch(/^import\s+.*defend-3d-world/m);
    expect(safariUiJs).not.toMatch(/^import\s+.*safari-3d-world/m);
    expect(safariUiJs).not.toMatch(/^import\s+.*safari-3d-battle/m);
    expect(midiJs).not.toMatch(/^import\s+.*spessasynth_lib/m);
    expect(appJs).not.toMatch(/^import\s+.*mp-reports/m);
    expect(appJs).not.toMatch(/^import\s+.*city-house-host/m);
    expect(appJs).not.toMatch(/^import\s+.*city3d-scene/m);
    expect(appJs).not.toMatch(/^import\s+.*house3d-scene/m);

    // Calm Wi-Fi-neutral classroom copy (no "Mobile connection took too long") + Retry button
    expect(indexHtml).not.toContain("Mobile connection took too long");
    expect(indexHtml).toContain("Still connecting. You can log in below or tap Retry.");
    expect(appJs).toContain("Still connecting. You can log in below or tap Retry.");
    expect(appJs).toContain('"/api/me"');

    // /api/me returns fast uncached JSON with Server-Timing even when logged out
    const meUnauth = await exports.default.fetch(new Request(`${ORIGIN}/api/me`, { method: "GET" }));
    expect(meUnauth.status).toBe(401);
    expect(meUnauth.headers.get("Cache-Control")).toContain("no-store");
    expect(meUnauth.headers.get("Server-Timing")).toMatch(/^total;dur=\d+/);

    // Zero AbortSignal.timeout across auth/login/guard files
    for (const src of [indexHtml, compatJs, appJs, guardJs, watchdogJs]) {
      expect(src).not.toContain("AbortSignal.timeout");
    }

    // Index loads compat.js, handles pageshow bfcache, and uses no-store/same-origin
    expect(indexHtml).toContain('/hub/compat.js');
    expect(indexHtml).toContain('pageshow');
    expect(indexHtml).toContain('cache: "no-store"');
    expect(indexHtml).toContain('credentials: "same-origin"');

    // Zero SVG tags and zero Unicode emojis in compat.js, session-guard.js, live-watchdog.js
    const emojiPattern = /\p{Extended_Pictographic}/u;
    for (const src of [compatJs, guardJs, watchdogJs]) {
      expect(src).not.toMatch(/<svg\b/i);
      expect(src).not.toMatch(emojiPattern);
    }
  });
});
