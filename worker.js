const SESSION_COOKIE_NAME = "funenggames_session";
const SESSION_TTL_SECONDS = 43200; // 12 hours
const PUBLIC_ASSET_PATHS = new Set(["/", "/index.html", "/favicon.ico"]);
const USER_SELECT_SQL =
  "SELECT login_id, display_name, full_name, class, class_number, role, points FROM users";
const SCORE_LOGS_TABLE_SQL = `
  CREATE TABLE IF NOT EXISTS score_logs (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    login_id TEXT NOT NULL,
    game TEXT NOT NULL,
    score INTEGER NOT NULL DEFAULT 0,
    points_awarded INTEGER NOT NULL,
    run_id TEXT,
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(login_id, run_id)
  )
`;

const textEncoder = new TextEncoder();
const textDecoder = new TextDecoder();

function toBase64Url(bytes) {
  let binary = "";
  for (let i = 0; i < bytes.length; i += 1) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function fromBase64Url(str) {
  if (typeof str !== "string" || !/^[A-Za-z0-9_-]+$/.test(str)) {
    return null;
  }
  const padded = str.replace(/-/g, "+").replace(/_/g, "/") + "=".repeat((4 - (str.length % 4)) % 4);
  try {
    const binary = atob(padded);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i += 1) {
      bytes[i] = binary.charCodeAt(i);
    }
    return bytes;
  } catch {
    return null;
  }
}

function hasSessionSecret(env) {
  return typeof env.SESSION_SECRET === "string" && env.SESSION_SECRET.length > 0;
}

async function importSessionKey(secret, usages) {
  return crypto.subtle.importKey(
    "raw",
    textEncoder.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    usages
  );
}

/** Create an HMAC-SHA256 signed session token containing subject and expiry. */
export async function createSessionToken(loginId, secret, nowSeconds = Math.floor(Date.now() / 1000)) {
  const payload = {
    sub: loginId,
    iat: nowSeconds,
    exp: nowSeconds + SESSION_TTL_SECONDS
  };
  const encodedPayload = toBase64Url(textEncoder.encode(JSON.stringify(payload)));
  const key = await importSessionKey(secret, ["sign"]);
  const signature = await crypto.subtle.sign("HMAC", key, textEncoder.encode(encodedPayload));
  return `${encodedPayload}.${toBase64Url(new Uint8Array(signature))}`;
}

/** Verify an HMAC-SHA256 signed session token and check its expiration. */
export async function verifySessionToken(token, secret, nowSeconds = Math.floor(Date.now() / 1000)) {
  if (typeof token !== "string" || typeof secret !== "string" || secret.length === 0) {
    return null;
  }
  const dotIndex = token.indexOf(".");
  if (dotIndex <= 0 || dotIndex !== token.lastIndexOf(".")) {
    return null;
  }

  const encodedPayload = token.slice(0, dotIndex);
  const encodedSig = token.slice(dotIndex + 1);
  const sigBytes = fromBase64Url(encodedSig);
  if (!sigBytes || sigBytes.length !== 32) {
    return null;
  }

  const key = await importSessionKey(secret, ["verify"]);
  const valid = await crypto.subtle.verify("HMAC", key, sigBytes, textEncoder.encode(encodedPayload));
  if (!valid) {
    return null;
  }

  const payloadBytes = fromBase64Url(encodedPayload);
  if (!payloadBytes) {
    return null;
  }

  try {
    const payload = JSON.parse(textDecoder.decode(payloadBytes));
    if (
      !payload ||
      typeof payload.sub !== "string" ||
      payload.sub.length === 0 ||
      typeof payload.exp !== "number" ||
      !Number.isFinite(payload.exp) ||
      payload.exp <= nowSeconds
    ) {
      return null;
    }
    return payload;
  } catch {
    return null;
  }
}

function getCookieValue(request, name) {
  const header = request.headers.get("Cookie");
  if (!header) {
    return null;
  }
  const parts = header.split(";");
  for (const part of parts) {
    const eqIndex = part.indexOf("=");
    if (eqIndex <= 0) {
      continue;
    }
    const cookieName = part.slice(0, eqIndex).trim();
    if (cookieName !== name) {
      continue;
    }
    const rawValue = part.slice(eqIndex + 1).trim();
    try {
      return decodeURIComponent(rawValue);
    } catch {
      return rawValue;
    }
  }
  return null;
}

function buildSessionCookie(value, maxAge, isHttps) {
  const directives = [
    `${SESSION_COOKIE_NAME}=${value}`,
    "Path=/",
    "HttpOnly",
    "SameSite=Lax",
    `Max-Age=${maxAge}`
  ];
  if (isHttps) {
    directives.push("Secure");
  }
  return directives.join("; ");
}

function jsonResponse(body, status = 200, extraHeaders = {}) {
  const headers = new Headers({
    "Cache-Control": "no-store",
    ...extraHeaders
  });
  return Response.json(body, { status, headers });
}

function isPageNavigation(request, pathname) {
  if (request.method !== "GET" && request.method !== "HEAD") {
    return false;
  }
  if (request.headers.get("Sec-Fetch-Dest") === "document") {
    return true;
  }
  const accept = request.headers.get("Accept") || "";
  if (accept.includes("text/html")) {
    return true;
  }
  if (pathname.endsWith("/") || pathname.endsWith(".html")) {
    return true;
  }
  const lastSegment = pathname.slice(pathname.lastIndexOf("/") + 1);
  return !lastSegment.includes(".");
}

function buildLoginRedirect(url) {
  const target = `${url.pathname}${url.search}`;
  const loginUrl = new URL("/", url.origin);
  if (target && target !== "/" && target.startsWith("/") && !target.startsWith("//") && !target.startsWith("/\\")) {
    loginUrl.searchParams.set("next", target);
  }
  return new Response(null, {
    status: 302,
    headers: {
      Location: loginUrl.toString(),
      "Cache-Control": "no-store"
    }
  });
}

async function handleLogin(request, env, url) {
  if (request.method !== "POST") {
    return jsonResponse({ ok: false, error: "Method not allowed." }, 405, { Allow: "POST" });
  }
  if (!hasSessionSecret(env)) {
    console.error(JSON.stringify({ event: "config_error", message: "SESSION_SECRET is not configured" }));
    return jsonResponse({ ok: false, error: "Server authentication is not configured." }, 500);
  }

  let body;
  try {
    body = await request.json();
  } catch {
    return jsonResponse({ ok: false, error: "Invalid request payload." }, 400);
  }

  const loginId = typeof body?.loginId === "string" ? body.loginId.trim() : "";
  const password = typeof body?.password === "string" ? body.password.trim() : "";
  if (!loginId || !password) {
    return jsonResponse({ ok: false, error: "Please enter Login ID and Password." }, 400);
  }

  const user = await env.DB.prepare(`${USER_SELECT_SQL} WHERE LOWER(login_id) = LOWER(?) AND password = ?`)
    .bind(loginId, password)
    .first();

  if (!user) {
    console.log(JSON.stringify({ event: "login_failed", loginId }));
    return jsonResponse({ ok: false, error: "Invalid Login ID or Password." }, 401);
  }

  const token = await createSessionToken(user.login_id, env.SESSION_SECRET);
  console.log(JSON.stringify({ event: "login_success", loginId: user.login_id, role: user.role }));

  return jsonResponse({ ok: true, user }, 200, {
    "Set-Cookie": buildSessionCookie(token, SESSION_TTL_SECONDS, url.protocol === "https:")
  });
}

function handleLogout(request, url) {
  if (request.method !== "POST") {
    return jsonResponse({ ok: false, error: "Method not allowed." }, 405, { Allow: "POST" });
  }
  return jsonResponse({ ok: true }, 200, {
    "Set-Cookie": buildSessionCookie("", 0, url.protocol === "https:")
  });
}

async function requireAuthenticatedUser(request, env, url) {
  if (!hasSessionSecret(env)) {
    console.error(JSON.stringify({ event: "config_error", message: "SESSION_SECRET is not configured" }));
    return { errorResponse: jsonResponse({ ok: false, error: "Server authentication is not configured." }, 500) };
  }

  const token = getCookieValue(request, SESSION_COOKIE_NAME);
  if (!token) {
    return { errorResponse: jsonResponse({ ok: false, error: "Not authenticated." }, 401) };
  }

  const session = await verifySessionToken(token, env.SESSION_SECRET);
  const clearCookie = buildSessionCookie("", 0, url.protocol === "https:");
  if (!session) {
    return {
      errorResponse: jsonResponse({ ok: false, error: "Session invalid or expired." }, 401, {
        "Set-Cookie": clearCookie
      })
    };
  }

  const user = await env.DB.prepare(`${USER_SELECT_SQL} WHERE LOWER(login_id) = LOWER(?)`)
    .bind(session.sub)
    .first();

  if (!user) {
    return {
      errorResponse: jsonResponse({ ok: false, error: "Account not found." }, 401, {
        "Set-Cookie": clearCookie
      })
    };
  }

  return { user };
}

async function handleMe(request, env, url) {
  if (request.method !== "GET") {
    return jsonResponse({ ok: false, error: "Method not allowed." }, 405, { Allow: "GET" });
  }
  const { user, errorResponse } = await requireAuthenticatedUser(request, env, url);
  if (errorResponse) {
    return errorResponse;
  }
  return jsonResponse({ ok: true, user }, 200);
}

async function handlePoints(request, env, url) {
  if (request.method !== "POST") {
    return jsonResponse({ ok: false, error: "Method not allowed." }, 405, { Allow: "POST" });
  }
  const { user, errorResponse } = await requireAuthenticatedUser(request, env, url);
  if (errorResponse) {
    return errorResponse;
  }

  let body;
  try {
    body = await request.json();
  } catch {
    return jsonResponse({ ok: false, error: "Invalid request payload." }, 400);
  }

  const game = typeof body?.game === "string" ? body.game.trim() : "";
  if (!/^[a-zA-Z0-9_-]{1,64}$/.test(game)) {
    return jsonResponse({ ok: false, error: "Invalid game identifier." }, 400);
  }

  const points = Number(body?.points);
  if (!Number.isInteger(points) || points < 1 || points > 100) {
    return jsonResponse({ ok: false, error: "Points must be an integer between 1 and 100." }, 400);
  }

  const rawScore = body?.score === undefined ? 0 : Number(body.score);
  if (!Number.isFinite(rawScore) || rawScore < 0) {
    return jsonResponse({ ok: false, error: "Invalid score." }, 400);
  }
  const score = Math.round(rawScore);

  let runId = null;
  if (body?.runId !== undefined && body.runId !== null) {
    if (typeof body.runId !== "string" || body.runId.trim().length === 0 || body.runId.trim().length > 128) {
      return jsonResponse({ ok: false, error: "Invalid runId." }, 400);
    }
    runId = body.runId.trim();
  }

  await env.DB.prepare(SCORE_LOGS_TABLE_SQL).run();

  const insertResult = await env.DB.prepare(
    "INSERT OR IGNORE INTO score_logs (login_id, game, score, points_awarded, run_id) VALUES (?, ?, ?, ?, ?)"
  )
    .bind(user.login_id, game, score, points, runId)
    .run();

  if (runId && (!insertResult.meta || insertResult.meta.changes === 0)) {
    return jsonResponse({
      ok: true,
      duplicate: true,
      pointsAwarded: 0,
      points: user.points ?? 0
    });
  }

  const [, updatedUserResult] = await env.DB.batch([
    env.DB.prepare("UPDATE users SET points = COALESCE(points, 0) + ? WHERE LOWER(login_id) = LOWER(?)").bind(
      points,
      user.login_id
    ),
    env.DB.prepare("SELECT points FROM users WHERE LOWER(login_id) = LOWER(?)").bind(user.login_id)
  ]);

  const updatedPoints = updatedUserResult.results?.[0]?.points ?? (user.points ?? 0) + points;
  console.log(JSON.stringify({ event: "points_awarded", loginId: user.login_id, game, points, total: updatedPoints }));

  return jsonResponse({
    ok: true,
    duplicate: false,
    pointsAwarded: points,
    points: updatedPoints
  });
}

async function handleLeaderboard(request, env, url) {
  if (request.method !== "GET") {
    return jsonResponse({ ok: false, error: "Method not allowed." }, 405, { Allow: "GET" });
  }
  const { user, errorResponse } = await requireAuthenticatedUser(request, env, url);
  if (errorResponse) {
    return errorResponse;
  }

  await env.DB.prepare(SCORE_LOGS_TABLE_SQL).run();

  const [classRes, schoolRes, recentRes] = await env.DB.batch([
    env.DB.prepare(
      "SELECT login_id, display_name, class, class_number, COALESCE(points, 0) AS points FROM users WHERE class = ? AND LOWER(role) != 'admin' ORDER BY COALESCE(points, 0) DESC, display_name ASC LIMIT 15"
    ).bind(user.class),
    env.DB.prepare(
      "SELECT login_id, display_name, class, COALESCE(points, 0) AS points FROM users WHERE LOWER(role) != 'admin' ORDER BY COALESCE(points, 0) DESC, display_name ASC LIMIT 15"
    ),
    env.DB.prepare(
      "SELECT game, score, points_awarded, created_at FROM score_logs WHERE LOWER(login_id) = LOWER(?) ORDER BY id DESC LIMIT 10"
    ).bind(user.login_id)
  ]);

  const normalizeRow = (row) => ({
    display_name: row.display_name,
    class: row.class,
    class_number: row.class_number,
    points: row.points ?? 0,
    isSelf: row.login_id.toLowerCase() === user.login_id.toLowerCase()
  });

  return jsonResponse({
    ok: true,
    userPoints: user.points ?? 0,
    className: user.class,
    classLeaderboard: (classRes.results || []).map(normalizeRow),
    schoolLeaderboard: (schoolRes.results || []).map(normalizeRow),
    recentScores: recentRes.results || []
  });
}

function escapeHtmlAttr(str) {
  return str.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

class HubBarInjector {
  constructor(gameFolder) {
    this.gameFolder = gameFolder;
  }

  element(element) {
    const safeGame = escapeHtmlAttr(this.gameFolder);
    element.append(
      `<div id="funeng-hub-bar" data-game="${safeGame}"></div><script src="/hub-bridge.js" defer></script>`,
      { html: true }
    );
  }
}

async function serveProtectedOrPublicAsset(request, env, url) {
  const isPublic = PUBLIC_ASSET_PATHS.has(url.pathname);
  if (!isPublic) {
    if (!hasSessionSecret(env)) {
      console.error(JSON.stringify({ event: "config_error", message: "SESSION_SECRET is not configured" }));
      return isPageNavigation(request, url.pathname)
        ? buildLoginRedirect(url)
        : jsonResponse({ ok: false, error: "Server authentication is not configured." }, 500);
    }

    const token = getCookieValue(request, SESSION_COOKIE_NAME);
    const session = token ? await verifySessionToken(token, env.SESSION_SECRET) : null;
    if (!session) {
      if (isPageNavigation(request, url.pathname)) {
        return buildLoginRedirect(url);
      }
      return jsonResponse({ ok: false, error: "Authentication required." }, 401);
    }
  }

  const assetResponse = await env.ASSETS.fetch(request);
  const headers = new Headers(assetResponse.headers);
  const contentType = headers.get("Content-Type") || "";
  const isGameHtml = !isPublic && assetResponse.status === 200 && request.method === "GET" && contentType.includes("text/html");

  if (!isPublic) {
    headers.set("Cache-Control", contentType.includes("text/html") ? "private, no-store" : "private, no-cache");
  } else if (contentType.includes("text/html")) {
    headers.set("Cache-Control", "no-cache");
  }

  const isNullBodyStatus = assetResponse.status === 204 || assetResponse.status === 205 || assetResponse.status === 304;
  if (isNullBodyStatus && assetResponse.body) {
    await assetResponse.body.cancel();
  }

  if (isGameHtml) {
    headers.delete("Content-Length");
    const baseResponse = new Response(assetResponse.body, {
      status: assetResponse.status,
      statusText: assetResponse.statusText,
      headers
    });
    const gameFolder = url.pathname.split("/").filter(Boolean)[0] || "game";
    return new HTMLRewriter().on("body", new HubBarInjector(gameFolder)).transform(baseResponse);
  }

  return new Response(isNullBodyStatus ? null : assetResponse.body, {
    status: assetResponse.status,
    statusText: assetResponse.statusText,
    headers
  });
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    try {
      if (url.pathname === "/api/login") {
        return await handleLogin(request, env, url);
      }
      if (url.pathname === "/api/logout") {
        return handleLogout(request, url);
      }
      if (url.pathname === "/api/me") {
        return await handleMe(request, env, url);
      }
      if (url.pathname === "/api/points") {
        return await handlePoints(request, env, url);
      }
      if (url.pathname === "/api/leaderboard") {
        return await handleLeaderboard(request, env, url);
      }
      if (url.pathname.startsWith("/api/")) {
        return jsonResponse({ ok: false, error: "Not found." }, 404);
      }

      return await serveProtectedOrPublicAsset(request, env, url);
    } catch (err) {
      console.error(
        JSON.stringify({
          event: "unhandled_error",
          path: url.pathname,
          error: err instanceof Error ? err.message : String(err)
        })
      );
      return jsonResponse({ ok: false, error: "Internal server error." }, 500);
    }
  }
};
