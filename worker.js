import { canUserAccessGame, COMING_SOON_GAMES, GAMES_BY_FOLDER, SHOP_ITEMS, SHOP_TIERS } from "./lib/catalog.js";
import {
  adminAdjustPoints,
  awardGamePoints,
  buyShopItem,
  ensureHubTables,
  equipShopItem,
  getHubBootstrap,
  getLeaderboardData,
  getStudentDirectory,
  getStudentShowroomProfile,
  getUserProfile,
  getAdminOverview,
  isGameLockedForUser,
  setGameSetting
} from "./lib/db.js";
import {
  buildSessionCookie,
  createSessionToken,
  getCookieValue,
  hasSessionSecret,
  SESSION_COOKIE_NAME,
  SESSION_TTL_SECONDS,
  verifySessionToken
} from "./lib/session.js";

export { createSessionToken, verifySessionToken };

const PUBLIC_ASSET_PATHS = new Set(["/", "/index.html", "/favicon.ico"]);

function isPublicAssetPath(pathname) {
  if (PUBLIC_ASSET_PATHS.has(pathname)) return true;
  return pathname.startsWith("/hub/") && !pathname.includes("..");
}
const USER_SELECT_SQL =
  "SELECT login_id, display_name, full_name, class, class_number, role, points FROM users";

function jsonResponse(body, status = 200, extraHeaders = {}) {
  const headers = new Headers({
    "Cache-Control": "no-store",
    ...extraHeaders
  });
  return Response.json(body, { status, headers });
}

async function parseJsonBody(request) {
  try {
    const data = await request.json();
    return data && typeof data === "object" ? data : null;
  } catch {
    return null;
  }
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

async function requireAdminUser(request, env, url) {
  const { user, errorResponse } = await requireAuthenticatedUser(request, env, url);
  if (errorResponse) {
    return { errorResponse };
  }
  if ((user.role || "").toLowerCase() !== "admin") {
    return { errorResponse: jsonResponse({ ok: false, error: "Teacher admin access required." }, 403) };
  }
  return { user };
}

async function handleLogin(request, env, url) {
  if (request.method !== "POST") {
    return jsonResponse({ ok: false, error: "Method not allowed." }, 405, { Allow: "POST" });
  }
  if (!hasSessionSecret(env)) {
    console.error(JSON.stringify({ event: "config_error", message: "SESSION_SECRET is not configured" }));
    return jsonResponse({ ok: false, error: "Server authentication is not configured." }, 500);
  }

  const body = await parseJsonBody(request);
  if (!body) {
    return jsonResponse({ ok: false, error: "Invalid request payload." }, 400);
  }

  const loginId = typeof body.loginId === "string" ? body.loginId.trim() : "";
  const password = typeof body.password === "string" ? body.password.trim() : "";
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

async function handleMe(request, env, url) {
  if (request.method !== "GET") {
    return jsonResponse({ ok: false, error: "Method not allowed." }, 405, { Allow: "GET" });
  }
  const { user, errorResponse } = await requireAuthenticatedUser(request, env, url);
  if (errorResponse) {
    return errorResponse;
  }
  await ensureHubTables(env.DB);
  const profile = await getUserProfile(env.DB, user.login_id);
  return jsonResponse(
    {
      ok: true,
      user: {
        ...user,
        streak_days: profile.streak_days,
        equipped_avatar: profile.equipped_avatar,
        equipped_frame: profile.equipped_frame,
        equipped_title: profile.equipped_title
      }
    },
    200
  );
}

async function handleHub(request, env, url) {
  if (request.method !== "GET") {
    return jsonResponse({ ok: false, error: "Method not allowed." }, 405, { Allow: "GET" });
  }
  const { user, errorResponse } = await requireAuthenticatedUser(request, env, url);
  if (errorResponse) {
    return errorResponse;
  }
  const bootstrap = await getHubBootstrap(env.DB, user);
  return jsonResponse({
    ok: true,
    ...bootstrap,
    comingSoon: COMING_SOON_GAMES,
    shopItems: SHOP_ITEMS,
    shopTiers: SHOP_TIERS
  });
}

async function handlePoints(request, env, url) {
  if (request.method !== "POST") {
    return jsonResponse({ ok: false, error: "Method not allowed." }, 405, { Allow: "POST" });
  }
  const { user, errorResponse } = await requireAuthenticatedUser(request, env, url);
  if (errorResponse) {
    return errorResponse;
  }

  const body = await parseJsonBody(request);
  if (!body) {
    return jsonResponse({ ok: false, error: "Invalid request payload." }, 400);
  }

  const game = typeof body.game === "string" ? body.game.trim() : "";
  if (!/^[a-zA-Z0-9_-]{1,64}$/.test(game)) {
    return jsonResponse({ ok: false, error: "Invalid game identifier." }, 400);
  }

  const points = Number(body.points);
  if (!Number.isInteger(points) || points < 1 || points > 100) {
    return jsonResponse({ ok: false, error: "Points must be an integer between 1 and 100." }, 400);
  }

  const rawScore = body.score === undefined ? 0 : Number(body.score);
  if (!Number.isFinite(rawScore) || rawScore < 0) {
    return jsonResponse({ ok: false, error: "Invalid score." }, 400);
  }
  const score = Math.round(rawScore);

  let runId = null;
  if (body.runId !== undefined && body.runId !== null) {
    if (typeof body.runId !== "string" || body.runId.trim().length === 0 || body.runId.trim().length > 128) {
      return jsonResponse({ ok: false, error: "Invalid runId." }, 400);
    }
    runId = body.runId.trim();
  }

  const kind = body.kind === "practice" ? "practice" : "complete";
  const result = await awardGamePoints(env.DB, user, { game, points, score, runId, kind });
  if (result.body?.ok && result.body.pointsAwarded > 0) {
    console.log(
      JSON.stringify({
        event: "points_awarded",
        loginId: user.login_id,
        game,
        points: result.body.pointsAwarded,
        total: result.body.points,
        dailyQuestBonus: Boolean(result.body.dailyQuestBonus)
      })
    );
  }
  return jsonResponse(result.body, result.status);
}

async function handleLeaderboard(request, env, url) {
  if (request.method !== "GET") {
    return jsonResponse({ ok: false, error: "Method not allowed." }, 405, { Allow: "GET" });
  }
  const { user, errorResponse } = await requireAuthenticatedUser(request, env, url);
  if (errorResponse) {
    return errorResponse;
  }
  const data = await getLeaderboardData(env.DB, user);
  return jsonResponse(data, 200);
}

async function handleShopBuy(request, env, url) {
  if (request.method !== "POST") {
    return jsonResponse({ ok: false, error: "Method not allowed." }, 405, { Allow: "POST" });
  }
  const { user, errorResponse } = await requireAuthenticatedUser(request, env, url);
  if (errorResponse) {
    return errorResponse;
  }
  const body = await parseJsonBody(request);
  const itemId = typeof body?.itemId === "string" ? body.itemId.trim() : "";
  if (!itemId) {
    return jsonResponse({ ok: false, error: "Missing itemId." }, 400);
  }
  const result = await buyShopItem(env.DB, user, itemId);
  return jsonResponse(result.body, result.status);
}

async function handleShopEquip(request, env, url) {
  if (request.method !== "POST") {
    return jsonResponse({ ok: false, error: "Method not allowed." }, 405, { Allow: "POST" });
  }
  const { user, errorResponse } = await requireAuthenticatedUser(request, env, url);
  if (errorResponse) {
    return errorResponse;
  }
  const body = await parseJsonBody(request);
  const itemId = typeof body?.itemId === "string" ? body.itemId.trim() : null;
  const slot = typeof body?.slot === "string" ? body.slot.trim() : null;
  if (!itemId && !slot) {
    return jsonResponse({ ok: false, error: "Missing itemId or slot." }, 400);
  }
  const result = await equipShopItem(env.DB, user, { itemId, slot });
  return jsonResponse(result.body, result.status);
}

async function handleProfilesDirectory(request, env, url) {
  if (request.method !== "GET") {
    return jsonResponse({ ok: false, error: "Method not allowed." }, 405, { Allow: "GET" });
  }
  const { user, errorResponse } = await requireAuthenticatedUser(request, env, url);
  if (errorResponse) {
    return errorResponse;
  }
  const data = await getStudentDirectory(env.DB, user);
  return jsonResponse(data, 200);
}

async function handleProfileShowroom(request, env, url) {
  if (request.method !== "GET") {
    return jsonResponse({ ok: false, error: "Method not allowed." }, 405, { Allow: "GET" });
  }
  const { user, errorResponse } = await requireAuthenticatedUser(request, env, url);
  if (errorResponse) {
    return errorResponse;
  }
  const targetClass = url.searchParams.get("class") || "";
  const targetNum = url.searchParams.get("num") || "";
  const result = await getStudentShowroomProfile(env.DB, user, targetClass, targetNum);
  return jsonResponse(result.body, result.status);
}

async function handleAdminOverview(request, env, url) {
  if (request.method !== "GET") {
    return jsonResponse({ ok: false, error: "Method not allowed." }, 405, { Allow: "GET" });
  }
  const { errorResponse } = await requireAdminUser(request, env, url);
  if (errorResponse) {
    return errorResponse;
  }
  const overview = await getAdminOverview(env.DB);
  return jsonResponse(overview, 200);
}

async function handleAdminGameSetting(request, env, url) {
  if (request.method !== "POST") {
    return jsonResponse({ ok: false, error: "Method not allowed." }, 405, { Allow: "POST" });
  }
  const { errorResponse } = await requireAdminUser(request, env, url);
  if (errorResponse) {
    return errorResponse;
  }
  const body = await parseJsonBody(request);
  const game = typeof body?.game === "string" ? body.game.trim() : "";
  const result = await setGameSetting(env.DB, game, { pinned: body?.pinned, locked: body?.locked });
  return jsonResponse(result.body, result.status);
}

async function handleAdminPoints(request, env, url) {
  if (request.method !== "POST") {
    return jsonResponse({ ok: false, error: "Method not allowed." }, 405, { Allow: "POST" });
  }
  const { errorResponse } = await requireAdminUser(request, env, url);
  if (errorResponse) {
    return errorResponse;
  }
  const body = await parseJsonBody(request);
  if (!body) {
    return jsonResponse({ ok: false, error: "Invalid request payload." }, 400);
  }
  const result = await adminAdjustPoints(env.DB, body);
  return jsonResponse(result.body, result.status);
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
  const isPublic = isPublicAssetPath(url.pathname);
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

    const firstSegment = url.pathname.split("/").filter(Boolean)[0];
    const targetGame = firstSegment ? GAMES_BY_FOLDER[firstSegment] : null;
    if (targetGame) {
      const userRow = await env.DB.prepare("SELECT role, class FROM users WHERE LOWER(login_id) = LOWER(?)")
        .bind(session.sub)
        .first();
      if (!canUserAccessGame(userRow, targetGame)) {
        if (isPageNavigation(request, url.pathname)) {
          const restrictedUrl = new URL("/", url.origin);
          restrictedUrl.searchParams.set("restricted", firstSegment);
          return new Response(null, {
            status: 302,
            headers: { Location: restrictedUrl.toString(), "Cache-Control": "no-store" }
          });
        }
        return jsonResponse({ ok: false, error: "Class 3A can only play 3A games." }, 403);
      }

      let gameRow = null;
      try {
        gameRow = await env.DB.prepare("SELECT locked FROM game_settings WHERE game = ?")
          .bind(firstSegment)
          .first();
      } catch {
        // Table may not exist yet before first hub/admin call; treat as unlocked
      }
      if (gameRow && gameRow.locked) {
        const locked = await isGameLockedForUser(env.DB, firstSegment, userRow?.role);
        if (locked) {
          if (isPageNavigation(request, url.pathname)) {
            const lockedUrl = new URL("/", url.origin);
            lockedUrl.searchParams.set("locked", firstSegment);
            return new Response(null, {
              status: 302,
              headers: { Location: lockedUrl.toString(), "Cache-Control": "no-store" }
            });
          }
          return jsonResponse({ ok: false, error: "Game is locked by teacher." }, 403);
        }
      }
    }
  }

  const assetResponse = await env.ASSETS.fetch(request);
  const headers = new Headers(assetResponse.headers);
  const contentType = headers.get("Content-Type") || "";
  const isGameHtml =
    !isPublic && assetResponse.status === 200 && request.method === "GET" && contentType.includes("text/html");

  if (!isPublic) {
    headers.set("Cache-Control", contentType.includes("text/html") ? "private, no-store" : "private, no-cache");
  } else if (url.pathname.startsWith("/hub/assets/")) {
    headers.set("Cache-Control", "public, max-age=604800");
  } else if (contentType.includes("text/html") || url.pathname.startsWith("/hub/")) {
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

const API_ROUTES = {
  "/api/login": handleLogin,
  "/api/logout": handleLogout,
  "/api/me": handleMe,
  "/api/hub": handleHub,
  "/api/points": handlePoints,
  "/api/leaderboard": handleLeaderboard,
  "/api/profiles": handleProfilesDirectory,
  "/api/profile": handleProfileShowroom,
  "/api/shop/buy": handleShopBuy,
  "/api/shop/equip": handleShopEquip,
  "/api/admin/overview": handleAdminOverview,
  "/api/admin/game-setting": handleAdminGameSetting,
  "/api/admin/points": handleAdminPoints
};

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    try {
      const apiHandler = API_ROUTES[url.pathname];
      if (apiHandler) {
        return await apiHandler(request, env, url);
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
